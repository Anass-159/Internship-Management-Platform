import { Router } from 'express';
import { User, Task, Doc } from '../models/index.js';
import { auth, allow, wrap } from '../middleware/index.js';

const r = Router();
r.use(auth);

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

r.get('/', allow('admin', 'encadrant'), wrap(async (req, res) => {
  const { q, role } = req.query;
  const f = {};
  if (role === 'encadrant') {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Accès refusé' });
    f.role = 'encadrant';
  } else {
    f.role = 'stagiaire';
    if (req.user.role === 'encadrant') f.supervisor = req.user._id;
  }
  if (q) f.$or = [{ name: new RegExp(esc(q), 'i') }, { topic: new RegExp(esc(q), 'i') }, { school: new RegExp(esc(q), 'i') }];
  res.json(await User.find(f).populate('supervisor', 'name').sort({ name: 1 }));
}));

r.get('/contacts', wrap(async (req, res) => {
  const u = req.user;
  let f;
  if (u.role === 'admin') f = { _id: { $ne: u._id } };
  else if (u.role === 'encadrant') f = { $or: [{ supervisor: u._id }, { role: 'admin' }] };
  else f = { $or: [{ _id: u.supervisor }, { role: 'admin' }] };
  res.json(await User.find(f).select('name role email').sort({ name: 1 }));
}));

r.post('/', allow('admin'), wrap(async (req, res) => {
  const { name, email, password, role, school, topic, skills, supervisor } = req.body;
  const user = await User.create({ name, email, password: password || 'ltic1234', role, school, topic, skills, supervisor: supervisor || undefined });
  res.status(201).json(await User.findById(user._id).populate('supervisor', 'name'));
}));

r.patch('/:id', allow('admin'), wrap(async (req, res) => {
  const allowed = ['name', 'school', 'topic', 'skills', 'supervisor', 'status', 'role'];
  const u = await User.findById(req.params.id);
  if (!u) return res.status(404).json({ message: 'Introuvable' });
  allowed.forEach((k) => { if (req.body[k] !== undefined) u[k] = req.body[k]; });
  await u.save();
  res.json(u);
}));

r.delete('/:id', allow('admin'), wrap(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ message: 'Impossible de supprimer votre propre compte' });
  await Task.deleteMany({ assignee: req.params.id });
  await Doc.deleteMany({ owner: req.params.id });
  await User.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

export default r;
