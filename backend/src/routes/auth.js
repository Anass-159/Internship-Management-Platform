import { Router } from 'express';
import { User } from '../models/index.js';
import { sign, auth, wrap } from '../middleware/index.js';

const r = Router();

r.post('/register', wrap(async (req, res) => {
  const { name, email, password, school } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Nom, e-mail et mot de passe requis' });
  const user = await User.create({ name, email, password, school, role: 'stagiaire' });
  res.status(201).json({ token: sign(user._id), user: await User.findById(user._id) });
}));

r.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'E-mail et mot de passe requis' });
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.check(password))) return res.status(401).json({ message: 'Identifiants incorrects' });
  res.json({ token: sign(user._id), user: await User.findById(user._id) });
}));

r.get('/me', auth, (req, res) => res.json({ user: req.user }));

export default r;
