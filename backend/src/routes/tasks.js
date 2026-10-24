import { Router } from 'express';
import { Task, User } from '../models/index.js';
import { auth, allow, wrap } from '../middleware/index.js';
import { notify, getIO } from '../notify.js';

const r = Router();
r.use(auth);

export async function syncProgress(userId) {
  const tasks = await Task.find({ assignee: userId });
  const u = await User.findById(userId);
  if (!u) return;
  const done = tasks.filter((t) => t.status === 'done').length;
  u.progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  if (u.progress === 100) u.status = 'Terminé';
  else if (u.status === 'Terminé') u.status = 'En cours';
  await u.save();
}

const canSee = async (user, task) => {
  if (user.role === 'admin') return true;
  if (user.role === 'stagiaire') return String(task.assignee) === String(user._id);
  const a = await User.findById(task.assignee);
  return a && String(a.supervisor) === String(user._id);
};

r.get('/', wrap(async (req, res) => {
  const u = req.user;
  let f = {};
  if (u.role === 'stagiaire') f.assignee = u._id;
  else if (u.role === 'encadrant') {
    const ids = (await User.find({ supervisor: u._id }).select('_id')).map((x) => x._id);
    f.assignee = { $in: ids };
  }
  if (req.query.assignee && u.role !== 'stagiaire') f = { ...f, assignee: req.query.assignee };
  res.json(await Task.find(f).populate('assignee', 'name').sort({ createdAt: -1 }));
}));

r.post('/', allow('admin', 'encadrant'), wrap(async (req, res) => {
  const { title, description, assignee, priority, dueDate } = req.body;
  const target = await User.findById(assignee);
  if (!target || target.role !== 'stagiaire') return res.status(400).json({ message: 'Stagiaire invalide' });
  if (req.user.role === 'encadrant' && String(target.supervisor) !== String(req.user._id))
    return res.status(403).json({ message: "Ce stagiaire n'est pas dans votre équipe" });
  const t = await Task.create({ title, description, assignee, priority, dueDate, createdBy: req.user._id });
  await syncProgress(assignee);
  await notify(assignee, `Nouvelle tâche : ${title}`, 'info');
  getIO()?.to(String(assignee)).emit('task:new', t);
  res.status(201).json(await t.populate('assignee', 'name'));
}));

r.patch('/:id', wrap(async (req, res) => {
  const t = await Task.findById(req.params.id);
  if (!t) return res.status(404).json({ message: 'Introuvable' });
  if (!(await canSee(req.user, t))) return res.status(403).json({ message: 'Accès refusé' });
  const fields = req.user.role === 'stagiaire' ? ['status'] : ['title', 'description', 'priority', 'dueDate', 'status'];
  fields.forEach((k) => { if (req.body[k] !== undefined) t[k] = req.body[k]; });
  await t.save();
  await syncProgress(t.assignee);
  res.json(await t.populate('assignee', 'name'));
}));

r.delete('/:id', allow('admin', 'encadrant'), wrap(async (req, res) => {
  const t = await Task.findById(req.params.id);
  if (!t) return res.status(404).json({ message: 'Introuvable' });
  if (!(await canSee(req.user, t))) return res.status(403).json({ message: 'Accès refusé' });
  await t.deleteOne();
  await syncProgress(t.assignee);
  res.json({ ok: true });
}));

export default r;
