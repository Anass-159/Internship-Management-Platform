
import { _dispatch } from './socket.js';
import { DEMO_PASSWORD } from './data.js';

const DAY = 86400000;
const err = (status, message) => Object.assign(new Error(message), { status });
let seq = 100;
const nid = (p) => `${p}${++seq}`;
const now = () => new Date().toISOString();
const ago = (days) => new Date(Date.now() - days * DAY).toISOString();
const ahead = (days) => new Date(Date.now() + days * DAY).toISOString();

const mkUser = (id, name, email, role, extra = {}) => ({ _id: id, name, email, role, password: DEMO_PASSWORD, school: '', topic: '', skills: [], progress: 0, status: 'En cours', supervisor: null, createdAt: ago(200), ...extra });
const db = {
  users: [
    mkUser('u-admin', 'Sarra Ben Ali', 'admin@ltic.tn', 'admin'),
    mkUser('u-karim', 'Karim Trabelsi', 'karim@ltic.tn', 'encadrant'),
    mkUser('u-nadia', 'Nadia Gharbi', 'nadia@ltic.tn', 'encadrant'),
    mkUser('u-yas', 'Yasmine Khelifi', 'yasmine@ltic.tn', 'stagiaire', { school: 'ISI Tunis', topic: 'Plateforme de suivi de stages', skills: ['React', 'Node', 'MongoDB'], supervisor: 'u-karim', createdAt: ago(95) }),
    mkUser('u-moh', 'Mohamed Jebali', 'mohamed@ltic.tn', 'stagiaire', { school: 'ENIT', topic: 'Tableau de bord RH', skills: ['SQL', 'Power BI', 'Python'], supervisor: 'u-karim', status: 'Retard', createdAt: ago(62) }),
    mkUser('u-ines', 'Ines Mansouri', 'ines@ltic.tn', 'stagiaire', { school: 'ESPRIT', topic: 'Chatbot de support', skills: ['Python', 'NLP'], supervisor: 'u-nadia', createdAt: ago(35) }),
    mkUser('u-aymen', 'Aymen Sassi', 'aymen@ltic.tn', 'stagiaire', { school: 'FST', topic: 'Pipeline CI/CD', skills: ['Docker', 'Linux', 'Git'], supervisor: 'u-nadia', createdAt: ago(8) }),
  ],
  tasks: [], docs: [], messages: [], notifs: [],
};
const T = (assignee, title, status, priority, due) => db.tasks.push({ _id: nid('t'), title, assignee, status, priority, dueDate: ahead(due), createdBy: db.users.find((u) => u._id === assignee).supervisor, createdAt: ago(10) });
T('u-yas', 'Maquette des écrans', 'done', 'Haute', 2); T('u-yas', 'API authentification', 'doing', 'Haute', 5); T('u-yas', 'Tests unitaires', 'todo', 'Moyenne', 9);
T('u-moh', 'Modélisation des données', 'done', 'Haute', -2); T('u-moh', 'Rapport mensuel', 'doing', 'Moyenne', 4);
T('u-ines', 'Collecte des FAQ', 'doing', 'Moyenne', 6); T('u-aymen', 'Dockerfile du service', 'todo', 'Haute', 7);
db.docs.push({ _id: 'd1', name: 'Rapport_intermediaire.pdf', size: 420000, owner: 'u-yas', status: 'En attente', feedback: '', createdAt: ago(2) },
  { _id: 'd2', name: 'Cahier_des_charges.docx', size: 180000, owner: 'u-moh', status: 'Validé', feedback: 'Très clair, bravo.', createdAt: ago(9) },
  { _id: 'd3', name: 'Planning_stage.xlsx', size: 56000, owner: 'u-ines', status: 'À corriger', feedback: 'Ajoutez les jalons de mai.', createdAt: ago(5) });
db.messages.push({ _id: 'm1', from: 'u-karim', to: 'u-yas', text: 'Bonjour Yasmine, peux-tu me montrer la maquette demain ?', read: false, createdAt: ago(0.1) });
db.notifs.push({ _id: 'n1', user: 'u-yas', text: 'Nouvelle tâche : API authentification', type: 'info', read: false, createdAt: ago(1) });

const byId = (id) => db.users.find((u) => u._id === id);
const mini = (id) => { const u = byId(id); return u && { _id: u._id, name: u.name }; };
const pub = (u) => { const { password, ...rest } = u; return { ...rest, supervisor: u.supervisor && (rest.populate ? mini(u.supervisor) : u.supervisor) }; };
const popUser = (u) => ({ ...pub(u), supervisor: u.supervisor ? mini(u.supervisor) : null });
const popTask = (t) => ({ ...t, assignee: mini(t.assignee) });
const popDoc = (d) => ({ ...d, owner: mini(d.owner) });

function syncProgress(id) {
  const u = byId(id); const ts = db.tasks.filter((t) => t.assignee === id);
  u.progress = ts.length ? Math.round((ts.filter((t) => t.status === 'done').length / ts.length) * 100) : 0;
  if (u.progress === 100) u.status = 'Terminé'; else if (u.status === 'Terminé') u.status = 'En cours';
}
syncProgress('u-yas'); syncProgress('u-moh'); syncProgress('u-ines'); syncProgress('u-aymen'); byId('u-moh').status = 'Retard';

const internsOf = (me) => db.users.filter((u) => u.role === 'stagiaire' && (me.role === 'admin' || (me.role === 'encadrant' && u.supervisor === me._id)));
const contactsOf = (me) => db.users.filter((u) => u._id !== me._id && (me.role === 'admin' || u.role === 'admin' || (me.role === 'encadrant' && u.supervisor === me._id) || (me.role === 'stagiaire' && u._id === me.supervisor)));
const notify = (user, text, type = 'info', current) => {
  const n = { _id: nid('n'), user, text, type, read: false, createdAt: now() };
  db.notifs.push(n);
  if (current?._id === user) _dispatch('notification', n);
};

const CATALOGUE = [
  { title: 'Plateforme de suivi de stages', level: 'Intermédiaire', tags: ['react', 'node', 'mongodb', 'javascript'], desc: 'Application web complète de gestion de stages avec rôles et tableau de bord.' },
  { title: 'Chatbot de support interne', level: 'Intermédiaire', tags: ['python', 'nlp', 'api', 'node'], desc: 'Assistant conversationnel qui répond aux questions fréquentes des employés.' },
  { title: 'Tableau de bord RH analytique', level: 'Débutant', tags: ['sql', 'power bi', 'excel', 'data'], desc: 'Indicateurs RH (absences, recrutement) avec visualisations interactives.' },
  { title: 'Détection de fraude par ML', level: 'Avancé', tags: ['python', 'machine learning', 'pandas', 'data'], desc: 'Modèle de classification pour repérer des transactions suspectes.' },
  { title: 'Application mobile de pointage', level: 'Intermédiaire', tags: ['react', 'flutter', 'javascript', 'mobile'], desc: 'Pointage géolocalisé et rapports de présence pour les équipes terrain.' },
  { title: 'Pipeline CI/CD automatisé', level: 'Avancé', tags: ['docker', 'devops', 'linux', 'git'], desc: 'Chaîne de build, test et déploiement conteneurisée avec supervision.' },
  { title: 'Audit de sécurité applicative', level: 'Avancé', tags: ['sécurité', 'linux', 'réseau', 'python'], desc: 'Analyse de vulnérabilités et plan de remédiation sur une application web.' },
  { title: 'Entrepôt de données & ETL', level: 'Intermédiaire', tags: ['sql', 'python', 'data', 'etl'], desc: 'Collecte, transformation et stockage de données pour le reporting.' },
];

export async function handle(method, rawPath, body = {}, form, token) {
  await new Promise((r) => setTimeout(r, 120));
  const [path, qs] = rawPath.split('?');
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  const [res, a, b] = path.split('/').filter(Boolean);

  if (res === 'auth' && a === 'login') {
    const u = db.users.find((x) => x.email === String(body.email).toLowerCase());
    if (!u || u.password !== body.password) throw err(401, 'Identifiants incorrects');
    return { token: u._id, user: pub(u) };
  }
  if (res === 'auth' && a === 'register') {
    if (!body.name || !body.email || !body.password) throw err(400, 'Nom, e-mail et mot de passe requis');
    if (db.users.some((x) => x.email === body.email.toLowerCase())) throw err(409, 'Cet e-mail est déjà utilisé');
    const u = mkUser(nid('u'), body.name, body.email.toLowerCase(), 'stagiaire', { password: body.password, school: body.school || '', createdAt: now() });
    db.users.push(u);
    return { token: u._id, user: pub(u) };
  }

  const me = byId(token);
  if (!me) throw err(401, 'Session expirée');
  const staff = me.role !== 'stagiaire';

  if (res === 'auth' && a === 'me') return { user: pub(me) };

  if (res === 'users') {
    if (a === 'contacts') return contactsOf(me).map(({ _id, name, role, email }) => ({ _id, name, role, email }));
    if (method === 'GET') {
      if (!staff) throw err(403, 'Accès refusé');
      if (q.role === 'encadrant') { if (me.role !== 'admin') throw err(403, 'Accès refusé'); return db.users.filter((u) => u.role === 'encadrant').map(popUser); }
      const s = (q.q || '').toLowerCase();
      return internsOf(me).filter((u) => !s || [u.name, u.topic, u.school].some((v) => (v || '').toLowerCase().includes(s))).sort((x, y) => x.name.localeCompare(y.name)).map(popUser);
    }
    if (me.role !== 'admin') throw err(403, 'Accès refusé');
    if (method === 'POST') {
      if (db.users.some((x) => x.email === (body.email || '').toLowerCase())) throw err(409, 'Cet e-mail est déjà utilisé');
      const u = mkUser(nid('u'), body.name, body.email.toLowerCase(), body.role || 'stagiaire', { password: body.password || DEMO_PASSWORD, school: body.school, topic: body.topic, skills: body.skills || [], supervisor: body.supervisor || null, createdAt: now() });
      db.users.push(u); return popUser(u);
    }
    if (method === 'DELETE') {
      if (a === me._id) throw err(400, 'Impossible de supprimer votre propre compte');
      db.users = db.users.filter((u) => u._id !== a); db.tasks = db.tasks.filter((t) => t.assignee !== a); db.docs = db.docs.filter((d) => d.owner !== a);
      return { ok: true };
    }
  }

  if (res === 'tasks') {
    const ids = internsOf(me).map((u) => u._id);
    const visible = (t) => (me.role === 'stagiaire' ? t.assignee === me._id : me.role === 'admin' || ids.includes(t.assignee));
    if (method === 'GET') return db.tasks.filter(visible).sort((x, y) => y.createdAt.localeCompare(x.createdAt)).map(popTask);
    if (method === 'POST') {
      if (!staff) throw err(403, 'Accès refusé');
      const target = byId(body.assignee);
      if (!target || target.role !== 'stagiaire') throw err(400, 'Stagiaire invalide');
      if (me.role === 'encadrant' && target.supervisor !== me._id) throw err(403, "Ce stagiaire n'est pas dans votre équipe");
      const t = { _id: nid('t'), title: body.title, assignee: target._id, priority: body.priority || 'Moyenne', dueDate: body.dueDate ? new Date(body.dueDate).toISOString() : null, status: 'todo', createdBy: me._id, createdAt: now() };
      db.tasks.push(t); syncProgress(target._id); notify(target._id, `Nouvelle tâche : ${t.title}`, 'info', me);
      return popTask(t);
    }
    const t = db.tasks.find((x) => x._id === a);
    if (!t) throw err(404, 'Introuvable');
    if (!visible(t)) throw err(403, 'Accès refusé');
    if (method === 'PATCH') {
      (me.role === 'stagiaire' ? ['status'] : ['title', 'priority', 'dueDate', 'status']).forEach((k) => { if (body[k] !== undefined) t[k] = body[k]; });
      syncProgress(t.assignee); return popTask(t);
    }
    if (method === 'DELETE') { if (!staff) throw err(403, 'Accès refusé'); db.tasks = db.tasks.filter((x) => x !== t); syncProgress(t.assignee); return { ok: true }; }
  }

  if (res === 'documents') {
    const ids = internsOf(me).map((u) => u._id);
    const visible = (d) => (me.role === 'stagiaire' ? d.owner === me._id : me.role === 'admin' || ids.includes(d.owner));
    if (method === 'GET') return db.docs.filter(visible).sort((x, y) => y.createdAt.localeCompare(x.createdAt)).map(popDoc);
    if (method === 'POST') {
      const file = form?.get('file');
      if (!file) throw err(400, 'Fichier manquant');
      if (file.size > 10 * 1024 * 1024) throw err(400, 'Fichier trop volumineux (10 Mo max)');
      const d = { _id: nid('d'), name: file.name, size: file.size, owner: me._id, status: 'En attente', feedback: '', createdAt: now() };
      db.docs.push(d); if (me.supervisor) notify(me.supervisor, `${me.name} a déposé « ${d.name} »`, 'info', me);
      return popDoc(d);
    }
    if (method === 'PATCH' && b === 'review') {
      if (!staff) throw err(403, 'Accès refusé');
      const d = db.docs.find((x) => x._id === a);
      if (!d) throw err(404, 'Introuvable');
      if (!visible(d)) throw err(403, 'Accès refusé');
      d.status = body.status; d.feedback = body.feedback;
      notify(d.owner, `« ${d.name} » : ${d.status}`, d.status === 'Validé' ? 'ok' : 'warn', me);
      return popDoc(d);
    }
  }

  if (res === 'messages') {
    const allowed = contactsOf(me).map((u) => u._id);
    if (a === 'conversations') {
      const c = {};
      db.messages.filter((m) => m.to === me._id && !m.read).forEach((m) => { c[m.from] = (c[m.from] || 0) + 1; });
      return Object.entries(c).map(([user, unread]) => ({ user, unread }));
    }
    if (method === 'GET') {
      if (!allowed.includes(a)) throw err(403, 'Accès refusé');
      db.messages.forEach((m) => { if (m.from === a && m.to === me._id) m.read = true; });
      return db.messages.filter((m) => (m.from === me._id && m.to === a) || (m.from === a && m.to === me._id));
    }
    if (method === 'POST') {
      if (!body.text?.trim()) throw err(400, 'Message vide');
      if (!allowed.includes(body.to)) throw err(403, 'Accès refusé');
      const m = { _id: nid('m'), from: me._id, to: body.to, text: body.text.trim(), read: false, createdAt: now() };
      db.messages.push(m);
      // réponse automatique simulée
      const replies = ['Bien reçu, merci !', "D'accord, je regarde ça et je reviens vers vous.", 'Parfait, on en discute lors du point de demain.', 'Super avancée, continuez ainsi 👍'];
      setTimeout(() => _dispatch('typing', { from: body.to }), 700);
      setTimeout(() => {
        const r = { _id: nid('m'), from: body.to, to: me._id, text: replies[seq % replies.length], read: false, createdAt: now() };
        db.messages.push(r); _dispatch('message', r);
      }, 2000);
      return m;
    }
  }

  if (res === 'notifications') {
    if (method === 'PATCH') { db.notifs.forEach((n) => { if (n.user === me._id) n.read = true; }); return { ok: true }; }
    return db.notifs.filter((n) => n.user === me._id).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  }

  if (res === 'stats') {
    if (!staff) throw err(403, 'Accès refusé');
    const interns = internsOf(me); const ids = interns.map((i) => i._id);
    const ts = db.tasks.filter((t) => ids.includes(t.assignee));
    const months = {}; const skills = {};
    interns.forEach((i) => { const k = i.createdAt.slice(0, 7); months[k] = (months[k] || 0) + 1; i.skills.forEach((s) => { skills[s] = (skills[s] || 0) + 1; }); });
    return {
      interns: interns.length,
      avgProgress: interns.length ? Math.round(interns.reduce((s, i) => s + i.progress, 0) / interns.length) : 0,
      byStatus: ['En cours', 'Terminé', 'Retard'].map((s) => ({ name: s, value: interns.filter((i) => i.status === s).length })),
      tasks: { todo: ts.filter((t) => t.status === 'todo').length, doing: ts.filter((t) => t.status === 'doing').length, done: ts.filter((t) => t.status === 'done').length },
      monthly: Object.keys(months).sort().map((k) => ({ month: k, count: months[k] })),
      topSkills: Object.entries(skills).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([name, value]) => ({ name, value })),
    };
  }

  if (res === 'ai') {
    const hay = ((body.skills || []).join(' ') + ' ' + (body.cvText || '')).toLowerCase();
    return CATALOGUE.map((p) => { const matched = p.tags.filter((t) => hay.includes(t)); return { ...p, matched, score: Math.min(98, 40 + Math.round((matched.length / p.tags.length) * 58)) }; })
      .sort((x, y) => y.score - x.score).slice(0, 5);
  }
  throw err(404, 'Route inconnue');
}
