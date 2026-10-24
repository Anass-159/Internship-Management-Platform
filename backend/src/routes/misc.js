import { Router } from 'express';
import { Notification, User, Task } from '../models/index.js';
import { auth, allow, wrap } from '../middleware/index.js';

export const notifications = Router();
notifications.use(auth);
notifications.get('/', wrap(async (req, res) => {
  res.json(await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30));
}));
notifications.patch('/read-all', wrap(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ ok: true });
}));

export const stats = Router();
stats.use(auth, allow('admin', 'encadrant'));
stats.get('/overview', wrap(async (req, res) => {
  const f = { role: 'stagiaire' };
  if (req.user.role === 'encadrant') f.supervisor = req.user._id;
  const interns = await User.find(f);
  const ids = interns.map((i) => i._id);
  const tasks = await Task.find({ assignee: { $in: ids } });
  const count = (s) => tasks.filter((t) => t.status === s).length;
  const months = {};
  interns.forEach((i) => {
    const k = i.createdAt.toISOString().slice(0, 7);
    months[k] = (months[k] || 0) + 1;
  });
  const skills = {};
  interns.forEach((i) => i.skills.forEach((s) => { skills[s] = (skills[s] || 0) + 1; }));
  res.json({
    interns: interns.length,
    avgProgress: interns.length ? Math.round(interns.reduce((a, i) => a + i.progress, 0) / interns.length) : 0,
    byStatus: ['En cours', 'Terminé', 'Retard'].map((s) => ({ name: s, value: interns.filter((i) => i.status === s).length })),
    tasks: { todo: count('todo'), doing: count('doing'), done: count('done') },
    monthly: Object.keys(months).sort().map((k) => ({ month: k, count: months[k] })),
    topSkills: Object.entries(skills).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value })),
  });
}));
