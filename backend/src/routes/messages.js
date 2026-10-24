import { Router } from 'express';
import { Message, User } from '../models/index.js';
import { auth, wrap } from '../middleware/index.js';
import { getIO } from '../notify.js';

const r = Router();
r.use(auth);

async function contactIds(u) {
  let f;
  if (u.role === 'admin') f = { _id: { $ne: u._id } };
  else if (u.role === 'encadrant') f = { $or: [{ supervisor: u._id }, { role: 'admin' }] };
  else f = { $or: [{ _id: u.supervisor }, { role: 'admin' }] };
  return (await User.find(f).select('_id')).map((x) => String(x._id));
}

r.get('/conversations', wrap(async (req, res) => {
  const unread = await Message.aggregate([
    { $match: { to: req.user._id, read: false } },
    { $group: { _id: '$from', count: { $sum: 1 } } },
  ]);
  res.json(unread.map((x) => ({ user: x._id, unread: x.count })));
}));

r.get('/:userId', wrap(async (req, res) => {
  if (!(await contactIds(req.user)).includes(req.params.userId)) return res.status(403).json({ message: 'Accès refusé' });
  const me = req.user._id; const other = req.params.userId;
  await Message.updateMany({ from: other, to: me, read: false }, { read: true });
  res.json(await Message.find({ $or: [{ from: me, to: other }, { from: other, to: me }] }).sort({ createdAt: 1 }).limit(200));
}));

r.post('/', wrap(async (req, res) => {
  const { to, text } = req.body;
  if (!text?.trim()) return res.status(400).json({ message: 'Message vide' });
  if (!(await contactIds(req.user)).includes(String(to))) return res.status(403).json({ message: 'Accès refusé' });
  const m = await Message.create({ from: req.user._id, to, text: text.trim() });
  getIO()?.to(String(to)).emit('message', m);
  res.status(201).json(m);
}));

export default r;
