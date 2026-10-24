import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { Doc, User } from '../models/index.js';
import { auth, allow, wrap } from '../middleware/index.js';
import { notify } from '../notify.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
fs.mkdirSync(dir, { recursive: true });

const EXT = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.png', '.jpg', '.jpeg', '.zip'];
const upload = multer({
  storage: multer.diskStorage({
    destination: dir,
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(EXT.includes(path.extname(file.originalname).toLowerCase()) ? null : new Error('FILE_TYPE'), true),
});

const r = Router();
r.use(auth);

async function visibleOwners(u) {
  if (u.role === 'admin') return null;
  if (u.role === 'stagiaire') return [u._id];
  return (await User.find({ supervisor: u._id }).select('_id')).map((x) => x._id);
}

r.get('/', wrap(async (req, res) => {
  const ids = await visibleOwners(req.user);
  const f = ids ? { owner: { $in: ids } } : {};
  res.json(await Doc.find(f).populate('owner', 'name').sort({ createdAt: -1 }));
}));

r.post('/', allow('stagiaire'), upload.single('file'), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Fichier manquant' });
  const d = await Doc.create({
    name: Buffer.from(req.file.originalname, 'latin1').toString('utf8'),
    file: req.file.filename, size: req.file.size, mimetype: req.file.mimetype, owner: req.user._id,
  });
  if (req.user.supervisor) await notify(req.user.supervisor, `${req.user.name} a déposé « ${d.name} »`, 'info');
  res.status(201).json(await d.populate('owner', 'name'));
}));

r.patch('/:id/review', allow('admin', 'encadrant'), wrap(async (req, res) => {
  const { status, feedback } = req.body;
  if (!['Validé', 'À corriger'].includes(status)) return res.status(400).json({ message: 'Statut invalide' });
  const d = await Doc.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Introuvable' });
  const ids = await visibleOwners(req.user);
  if (ids && !ids.some((i) => String(i) === String(d.owner))) return res.status(403).json({ message: 'Accès refusé' });
  d.status = status; d.feedback = feedback; d.reviewedBy = req.user._id;
  await d.save();
  await notify(d.owner, `« ${d.name} » : ${status}`, status === 'Validé' ? 'ok' : 'warn');
  res.json(await d.populate('owner', 'name'));
}));

r.get('/:id/download', wrap(async (req, res) => {
  const d = await Doc.findById(req.params.id);
  if (!d) return res.status(404).json({ message: 'Introuvable' });
  const ids = await visibleOwners(req.user);
  if (ids && !ids.some((i) => String(i) === String(d.owner))) return res.status(403).json({ message: 'Accès refusé' });
  res.download(path.join(dir, d.file), d.name);
}));

export default r;
