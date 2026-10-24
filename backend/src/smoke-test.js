import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import assert from 'assert';

process.env.JWT_SECRET = 'test-secret';
process.env.NODE_ENV = 'test';
const mongod = await MongoMemoryServer.create();
await mongoose.connect(mongod.getUri());

const { createApp } = await import('./app.js');
const { User } = await import('./models/index.js');
const server = createApp().listen(0);
const base = `http://localhost:${server.address().port}/api`;

const call = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
};
let n = 0; const ok = (c, m) => { assert(c, m); console.log(`✔ ${++n}. ${m}`); };

try {
  await User.create({ name: 'Admin', email: 'a@t.io', password: 'secret1', role: 'admin' });
  const k1 = await User.create({ name: 'K1', email: 'k1@t.io', password: 'secret1', role: 'encadrant' });
  const k2 = await User.create({ name: 'K2', email: 'k2@t.io', password: 'secret1', role: 'encadrant' });

  let r = await call('/auth/login', { method: 'POST', body: { email: 'a@t.io', password: 'bad' } });
  ok(r.status === 401, 'mauvais mot de passe refusé');
  r = await call('/auth/login', { method: 'POST', body: { email: 'a@t.io', password: 'secret1' } });
  const admin = r.data.token; ok(!!admin, 'connexion admin');
  ok(r.data.user.password === undefined, 'le hash du mot de passe n’est jamais renvoyé');

  r = await call('/auth/register', { method: 'POST', body: { name: 'Hack', email: 'h@t.io', password: 'secret1', role: 'admin' } });
  ok(r.data.user.role === 'stagiaire', 'inscription publique = stagiaire uniquement');
  const hack = r.data.token;
  r = await call('/users', { method: 'POST', token: hack, body: {} }); ok(r.status === 403, 'un stagiaire ne peut pas créer de compte');
  r = await call('/tasks'); ok(r.status === 401, 'route protégée sans jeton');

  r = await call('/users', { method: 'POST', token: admin, body: { name: 'I1', email: 'i1@t.io', password: 'secret1', role: 'stagiaire', supervisor: k1._id } });
  const i1 = r.data; ok(r.status === 201, 'admin crée un stagiaire');
  const k1t = (await call('/auth/login', { method: 'POST', body: { email: 'k1@t.io', password: 'secret1' } })).data.token;
  const k2t = (await call('/auth/login', { method: 'POST', body: { email: 'k2@t.io', password: 'secret1' } })).data.token;
  const i1t = (await call('/auth/login', { method: 'POST', body: { email: 'i1@t.io', password: 'secret1' } })).data.token;

  const ids = [];
  for (const title of ['A', 'B', 'C']) { r = await call('/tasks', { method: 'POST', token: k1t, body: { title, assignee: i1._id } }); ids.push(r.data._id); }
  ok(ids.length === 3, 'l’encadrant crée 3 tâches');
  r = await call('/tasks', { method: 'POST', token: k2t, body: { title: 'X', assignee: i1._id } });
  ok(r.status === 403, 'un encadrant ne peut pas assigner à un stagiaire d’une autre équipe');

  await call(`/tasks/${ids[0]}`, { method: 'PATCH', token: i1t, body: { status: 'done' } });
  r = await call('/auth/me', { token: i1t }); ok(r.data.user.progress === 33, 'progression automatique = 33 %');
  for (const id of ids.slice(1)) await call(`/tasks/${id}`, { method: 'PATCH', token: i1t, body: { status: 'done' } });
  r = await call('/auth/me', { token: i1t }); ok(r.data.user.progress === 100 && r.data.user.status === 'Terminé', '100 % ⇒ Terminé');

  r = await call('/users', { token: k2t }); ok(r.data.length === 0, 'un encadrant ne voit que ses stagiaires');
  r = await call('/tasks', { token: k2t }); ok(r.data.length === 0, 'tâches d’une autre équipe invisibles');
  r = await call('/messages/' + i1._id, { token: k2t }); ok(r.status === 403, 'messagerie limitée aux contacts autorisés');
  r = await call('/messages', { method: 'POST', token: i1t, body: { to: k1._id, text: 'Bonjour' } }); ok(r.status === 201, 'message envoyé à son encadrant');
  r = await call('/messages/conversations', { token: k1t }); ok(r.data[0].unread === 1, 'compteur de non-lus');
  r = await call('/stats/overview', { token: admin }); ok(r.data.interns === 2, 'statistiques admin');
  r = await call('/stats/overview', { token: i1t }); ok(r.status === 403, 'statistiques interdites aux stagiaires');
  r = await call('/ai/suggest', { method: 'POST', token: i1t, body: { skills: ['react', 'node', 'mongodb'] } });
  ok(r.data[0].title.includes('suivi de stages'), 'suggestions IA pertinentes');
  console.log(`\nTous les tests passent (${n}).`);
} catch (e) { console.error('\n✘ Échec :', e.message); process.exitCode = 1; }
finally { server.close(); await mongoose.disconnect(); await mongod.stop(); }
