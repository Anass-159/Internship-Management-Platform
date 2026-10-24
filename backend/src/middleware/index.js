import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '7d' });

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const auth = wrap(async (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentification requise' });
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { return res.status(401).json({ message: 'Session expirée' }); }
  const user = await User.findById(payload.id);
  if (!user) return res.status(401).json({ message: 'Utilisateur introuvable' });
  req.user = user;
  next();
});

export const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Accès refusé' });

export const errorHandler = (err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Cet e-mail est déjà utilisé' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Identifiant invalide' });
  if (err.message === 'FILE_TYPE') return res.status(400).json({ message: 'Type de fichier non autorisé' });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Fichier trop volumineux (10 Mo max)' });
  console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Erreur serveur' });
};
