import 'dotenv/config';
import mongoose from 'mongoose';
import { User, Task, Doc, Message, Notification } from './models/index.js';
import { connectDB } from './config/db.js';
import { syncProgress } from './routes/tasks.js';

await connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ltic');
await Promise.all([User, Task, Doc, Message, Notification].map((m) => m.deleteMany({})));

const P = 'ltic1234';
const admin = await User.create({ name: 'Sarra Ben Ali', email: 'admin@ltic.tn', password: P, role: 'admin' });
const karim = await User.create({ name: 'Karim Trabelsi', email: 'karim@ltic.tn', password: P, role: 'encadrant' });
const nadia = await User.create({ name: 'Nadia Gharbi', email: 'nadia@ltic.tn', password: P, role: 'encadrant' });

const ago = (m) => new Date(Date.now() - m * 30 * 86400000);
const mk = async (name, email, school, topic, skills, sup, m) => {
  const u = await User.create({ name, email, password: P, school, topic, skills, supervisor: sup._id });
  await User.updateOne({ _id: u._id }, { createdAt: ago(m) });
  return u;
};
const yas = await mk('Yasmine Khelifi', 'yasmine@ltic.tn', 'ISI Tunis', 'Plateforme de suivi de stages', ['React', 'Node', 'MongoDB'], karim, 3);
const moh = await mk('Mohamed Jebali', 'mohamed@ltic.tn', 'ENIT', 'Tableau de bord RH', ['SQL', 'Power BI', 'Python'], karim, 2);
const ine = await mk('Ines Mansouri', 'ines@ltic.tn', 'ESPRIT', 'Chatbot de support', ['Python', 'NLP'], nadia, 1);
const aym = await mk('Aymen Sassi', 'aymen@ltic.tn', 'FST', 'Pipeline CI/CD', ['Docker', 'Linux', 'Git'], nadia, 0);

const d = (n) => new Date(Date.now() + n * 86400000);
const tasks = [
  [yas, 'Maquette des écrans', 'done', 'Haute', 2], [yas, 'API authentification', 'doing', 'Haute', 5], [yas, 'Tests unitaires', 'todo', 'Moyenne', 9],
  [moh, 'Modélisation des données', 'done', 'Haute', -2], [moh, 'Rapport mensuel', 'doing', 'Moyenne', 4],
  [ine, 'Collecte des FAQ', 'doing', 'Moyenne', 6], [aym, 'Dockerfile du service', 'todo', 'Haute', 7],
];
for (const [a, title, status, priority, due] of tasks) await Task.create({ title, assignee: a._id, status, priority, dueDate: d(due), createdBy: a.supervisor });
for (const u of [yas, moh, ine, aym]) await syncProgress(u._id);
await User.updateOne({ _id: moh._id }, { status: 'Retard' });

await Message.create({ from: karim._id, to: yas._id, text: 'Bonjour Yasmine, peux-tu me montrer la maquette demain ?' });
await Notification.create({ user: yas._id, text: 'Nouvelle tâche : API authentification', type: 'info' });

console.log('Base initialisée. Comptes (mot de passe ltic1234) : admin@ltic.tn, karim@ltic.tn, yasmine@ltic.tn …');
await mongoose.disconnect();
