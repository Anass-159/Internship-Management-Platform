import { useEffect, useMemo, useRef, useState } from 'react';
import { Users, Gauge, CheckCircle2, FileClock, Plus, Trash2, Download, Upload, Send, Sparkles, Search, Check, X, ListTodo, Loader } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { api, download } from './api.js';
import { useSocketEvent, getSocket } from './socket.js';
import { SKILLS, STATUS_PILL, TASK_COLS, ROLE_LABEL } from './data.js';
import { useLoad, Count, Skeleton, Empty, Failure, Avatar, fmtDate, fmtTime, fmtSize, fmtMonth } from './ui.jsx';

const isStaff = (u) => u.role !== 'stagiaire';
const chartVars = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text)' };

const Kpi = ({ icon: I, c, value, suffix, label }) => (
  <div className="card kpi">
    <div className={`ic ${c}`}><I size={22} /></div>
    <div><b><Count to={value} suffix={suffix} /></b><span>{label}</span></div>
  </div>
);
const Progress = ({ v }) => <div className="bar"><i style={{ width: `${v}%` }} /></div>;

/* ------------------------------------------------ Dashboard */
export function Dashboard({ user, go }) {
  return isStaff(user) ? <StaffDash user={user} go={go} /> : <InternDash user={user} go={go} />;
}

function StaffDash({ user, go }) {
  const stats = useLoad('/stats/overview');
  const interns = useLoad('/users');
  const docs = useLoad('/documents');
  if (stats.error) return <Failure message={stats.error} onRetry={stats.reload} />;
  if (stats.loading || interns.loading || docs.loading) return <Skeleton n={3} h={110} />;
  const s = stats.data;
  const pending = (docs.data || []).filter((d) => d.status === 'En attente');
  return (
    <>
      <div className="hero">
        <div className="sp">
          <h2 className="serif">Bonjour {user.name.split(' ')[0]} 👋</h2>
          <p>{s.interns} stagiaire{s.interns > 1 ? 's' : ''} suivi{s.interns > 1 ? 's' : ''} · {pending.length} document{pending.length > 1 ? 's' : ''} en attente de relecture.</p>
        </div>
        <button className="btn w" onClick={() => go('docs')}>Relire les documents</button>
      </div>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi icon={Users} c="ic-1" value={s.interns} label="Stagiaires" />
        <Kpi icon={Gauge} c="ic-2" value={s.avgProgress} suffix=" %" label="Progression moyenne" />
        <Kpi icon={CheckCircle2} c="ic-3" value={s.tasks.done} label="Tâches terminées" />
        <Kpi icon={FileClock} c="ic-4" value={pending.length} label="Documents en attente" />
      </div>
      <div className="grid g2">
        <div className="card">
          <h3>Avancement des stagiaires</h3>
          {interns.data.length === 0 ? <Empty /> : <div className="list">
            {interns.data.map((i) => (
              <div className="li" key={i._id}>
                <Avatar name={i.name} />
                <div className="grow"><b>{i.name}</b><Progress v={i.progress} /></div>
                <span className={`pill ${STATUS_PILL[i.status]}`}>{i.status}</span>
              </div>))}
          </div>}
        </div>
        <div className="card">
          <h3>Documents à relire</h3>
          {pending.length === 0 ? <Empty text="Tout est à jour 🎉" /> : <div className="list">
            {pending.slice(0, 5).map((d) => (
              <div className="li" key={d._id}><Avatar sm name={d.owner?.name} />
                <div className="grow"><b>{d.name}</b><span className="muted small">{d.owner?.name} · {fmtDate(d.createdAt)}</span></div>
              </div>))}
          </div>}
        </div>
      </div>
    </>
  );
}

function InternDash({ user, go }) {
  const tasks = useLoad('/tasks');
  const notifs = useLoad('/notifications');
  if (tasks.loading) return <Skeleton n={3} h={110} />;
  if (tasks.error) return <Failure message={tasks.error} onRetry={tasks.reload} />;
  const t = tasks.data;
  const n = (s) => t.filter((x) => x.status === s).length;
  return (
    <>
      <div className="hero">
        <div className="sp">
          <h2 className="serif">Bonjour {user.name.split(' ')[0]} 👋</h2>
          <p>Votre stage « {user.topic || 'à définir'} » est avancé à {user.progress} %. Continuez comme ça !</p>
        </div>
        <button className="btn w" onClick={() => go('tasks')}>Voir mes tâches</button>
      </div>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi icon={Gauge} c="ic-1" value={user.progress} suffix=" %" label="Progression" />
        <Kpi icon={ListTodo} c="ic-3" value={n('todo')} label="À faire" />
        <Kpi icon={Loader} c="ic-2" value={n('doing')} label="En cours" />
        <Kpi icon={CheckCircle2} c="ic-4" value={n('done')} label="Terminées" />
      </div>
      <div className="grid g2">
        <div className="card"><h3>Mes prochaines tâches</h3>
          {t.filter((x) => x.status !== 'done').length === 0 ? <Empty text="Aucune tâche en cours." /> : <div className="list">
            {t.filter((x) => x.status !== 'done').slice(0, 5).map((x) => (
              <div className="li" key={x._id}><div className="grow"><b>{x.title}</b><span className="muted small">Échéance : {fmtDate(x.dueDate)}</span></div>
                <span className={`pill ${x.priority === 'Haute' ? 'bad' : 'info'}`}>{x.priority}</span></div>))}
          </div>}
        </div>
        <div className="card"><h3>Dernières notifications</h3>
          {!notifs.data?.length ? <Empty text="Aucune notification." /> : <div className="list">
            {notifs.data.slice(0, 5).map((x) => <div className="li" key={x._id}><div className="grow">{x.text}<br /><span className="muted small">{fmtDate(x.createdAt)}</span></div></div>)}
          </div>}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------ Interns */
export function Interns({ user, toast }) {
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [adding, setAdding] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDq(q), 250); return () => clearTimeout(t); }, [q]);
  const list = useLoad(`/users?q=${encodeURIComponent(dq)}`);
  const sups = useLoad(user.role === 'admin' ? '/users?role=encadrant' : '/auth/me');
  const [f, setF] = useState({ name: '', email: '', school: '', topic: '', skills: '', supervisor: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const add = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      await api('/users', { method: 'POST', body: { ...f, role: 'stagiaire', skills: f.skills.split(',').map((s) => s.trim()).filter(Boolean) } });
      toast('Stagiaire ajouté (mot de passe : ltic1234)');
      setAdding(false); setF({ name: '', email: '', school: '', topic: '', skills: '', supervisor: '' }); list.reload();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const del = async (i) => {
    if (!confirm(`Supprimer ${i.name} et toutes ses données ?`)) return;
    try { await api(`/users/${i._id}`, { method: 'DELETE' }); toast('Stagiaire supprimé'); list.reload(); } catch (x) { toast(x.message); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="stack">
      <div className="row">
        <div className="field sp" style={{ margin: 0, maxWidth: 360 }}>
          <Search size={16} style={{ top: 12 }} /><input placeholder="Rechercher un nom, une école, un sujet…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="sp" />
        {user.role === 'admin' && <button className="btn p" onClick={() => setAdding(!adding)}><Plus size={16} />Ajouter</button>}
      </div>
      {adding && (
        <form className="card grid g2" onSubmit={add}>
          <div><label className="f">Nom complet</label><input required value={f.name} onChange={set('name')} /></div>
          <div><label className="f">E-mail</label><input required type="email" value={f.email} onChange={set('email')} /></div>
          <div><label className="f">École</label><input value={f.school} onChange={set('school')} /></div>
          <div><label className="f">Sujet de stage</label><input value={f.topic} onChange={set('topic')} /></div>
          <div><label className="f">Compétences (séparées par des virgules)</label><input value={f.skills} onChange={set('skills')} /></div>
          <div><label className="f">Encadrant</label>
            <select value={f.supervisor} onChange={set('supervisor')}><option value="">— Aucun —</option>
              {(sups.data || []).map?.((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></div>
          {err && <div className="err" style={{ gridColumn: '1/-1' }}>{err}</div>}
          <div className="row" style={{ gridColumn: '1/-1' }}><button className="btn p" disabled={busy}>{busy ? 'Création…' : 'Créer le compte'}</button><button type="button" className="btn" onClick={() => setAdding(false)}>Annuler</button></div>
        </form>)}
      {list.error ? <Failure message={list.error} onRetry={list.reload} /> : list.loading && !list.data ? <Skeleton n={3} /> :
        !list.data.length ? <div className="card"><Empty text="Aucun stagiaire trouvé." /></div> :
          <div className="grid g2">
            {list.data.map((i) => (
              <div className="card" key={i._id}>
                <div className="row"><Avatar wine name={i.name} />
                  <div className="sp"><b>{i.name}</b><div className="muted small">{i.school || '—'} · {i.supervisor?.name || 'Sans encadrant'}</div></div>
                  <span className={`pill ${STATUS_PILL[i.status]}`}>{i.status}</span></div>
                <p style={{ margin: '12px 0 8px' }}>{i.topic || 'Sujet non défini'}</p>
                <div className="row"><div className="sp"><Progress v={i.progress} /></div><b>{i.progress} %</b></div>
                <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
                  {(i.skills || []).map((s) => <span className="pill info" key={s}>{s}</span>)}
                  <div className="sp" />
                  {user.role === 'admin' && <button className="btn sm ghost danger" onClick={() => del(i)} aria-label="Supprimer"><Trash2 size={14} /></button>}
                </div>
              </div>))}
          </div>}
    </div>
  );
}

/* ------------------------------------------------ Tasks */
export function Tasks({ user, toast }) {
  const tasks = useLoad('/tasks');
  const interns = useLoad(isStaff(user) ? '/users' : '/auth/me');
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: '', assignee: '', priority: 'Moyenne', dueDate: '' });
  const [err, setErr] = useState('');
  useSocketEvent('task:new', () => { tasks.reload(); toast('Nouvelle tâche reçue'); }, user._id);

  const advance = async (t) => {
    const next = { todo: 'doing', doing: 'done', done: 'todo' }[t.status];
    tasks.setData((d) => d.map((x) => (x._id === t._id ? { ...x, status: next } : x)));
    try { await api(`/tasks/${t._id}`, { method: 'PATCH', body: { status: next } }); }
    catch (e) { toast(e.message); tasks.reload(); }
  };
  const create = async (e) => {
    e.preventDefault(); setErr('');
    try { await api('/tasks', { method: 'POST', body: { ...f, dueDate: f.dueDate || undefined } }); setOpen(false); setF({ title: '', assignee: '', priority: 'Moyenne', dueDate: '' }); toast('Tâche créée'); tasks.reload(); }
    catch (x) { setErr(x.message); }
  };
  const del = async (e, t) => {
    e.stopPropagation();
    try { await api(`/tasks/${t._id}`, { method: 'DELETE' }); tasks.setData((d) => d.filter((x) => x._id !== t._id)); } catch (x) { toast(x.message); }
  };

  if (tasks.error) return <Failure message={tasks.error} onRetry={tasks.reload} />;
  return (
    <div className="stack">
      <div className="row"><span className="muted">Cliquez sur une carte pour la faire avancer.</span><div className="sp" />
        {isStaff(user) && <button className="btn p" onClick={() => setOpen(!open)}><Plus size={16} />Nouvelle tâche</button>}</div>
      {open && (
        <form className="card grid g4" onSubmit={create}>
          <div style={{ gridColumn: 'span 2' }}><label className="f">Titre</label><input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
          <div><label className="f">Stagiaire</label><select required value={f.assignee} onChange={(e) => setF({ ...f, assignee: e.target.value })}><option value="">Choisir…</option>
            {(Array.isArray(interns.data) ? interns.data : []).map((i) => <option key={i._id} value={i._id}>{i.name}</option>)}</select></div>
          <div><label className="f">Priorité</label><select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}><option>Haute</option><option>Moyenne</option><option>Basse</option></select></div>
          <div><label className="f">Échéance</label><input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></div>
          {err && <div className="err" style={{ gridColumn: '1/-1' }}>{err}</div>}
          <div className="row" style={{ gridColumn: '1/-1' }}><button className="btn p">Créer</button><button type="button" className="btn" onClick={() => setOpen(false)}>Annuler</button></div>
        </form>)}
      {tasks.loading && !tasks.data ? <Skeleton n={2} h={140} /> : (
        <div className="kan">
          {TASK_COLS.map((c) => {
            const items = tasks.data.filter((t) => t.status === c.id);
            return (
              <div className="col" key={c.id}>
                <h4>{c.label} <span className="pill">{items.length}</span></h4>
                {items.map((t) => (
                  <div key={t._id} className={`tk ${t.status}`} onClick={() => advance(t)}>
                    <b>{t.title}</b>
                    <div className="row small">
                      <span className={`pill ${t.priority === 'Haute' ? 'bad' : t.priority === 'Basse' ? '' : 'info'}`}>{t.priority}</span>
                      <span className="muted">{fmtDate(t.dueDate)}</span><div className="sp" />
                      {isStaff(user) && <span className="muted">{t.assignee?.name?.split(' ')[0]}</span>}
                      {isStaff(user) && <button className="btn sm ghost danger" onClick={(e) => del(e, t)} aria-label="Supprimer"><Trash2 size={13} /></button>}
                    </div>
                  </div>))}
                {!items.length && <div className="muted small" style={{ padding: 8 }}>Aucune tâche</div>}
              </div>);
          })}
        </div>)}
    </div>
  );
}

/* ------------------------------------------------ Documents */
export function Docs({ user, toast }) {
  const docs = useLoad('/documents');
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState({});
  const input = useRef();

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try { const form = new FormData(); form.append('file', file); await api('/documents', { method: 'POST', form }); toast('Document déposé'); docs.reload(); }
    catch (e) { toast(e.message); } finally { setBusy(false); }
  };
  const review = async (d, status) => {
    try { await api(`/documents/${d._id}/review`, { method: 'PATCH', body: { status, feedback: fb[d._id] || '' } }); toast(`Document ${status.toLowerCase()}`); docs.reload(); }
    catch (e) { toast(e.message); }
  };

  return (
    <div className="stack">
      {user.role === 'stagiaire' && (
        <div className={`drop${over ? ' over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files[0]); }}>
          <Upload size={26} /><div style={{ margin: '6px 0 12px' }}>{busy ? 'Envoi en cours…' : 'Glissez un fichier ici (PDF, Word, Excel… 10 Mo max)'}</div>
          <button className="btn" onClick={() => input.current.click()} disabled={busy}>Parcourir</button>
          <input ref={input} type="file" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = ''; }} />
        </div>)}
      {docs.error ? <Failure message={docs.error} onRetry={docs.reload} /> : docs.loading ? <Skeleton n={3} h={70} /> :
        !docs.data.length ? <div className="card"><Empty text="Aucun document pour le moment." /></div> :
          <div className="card list">
            {docs.data.map((d) => (
              <div className="li" key={d._id} style={{ alignItems: 'flex-start' }}>
                <Avatar sm name={d.owner?.name} />
                <div className="grow"><b>{d.name}</b>
                  <span className="muted small">{d.owner?.name} · {fmtDate(d.createdAt)} · {fmtSize(d.size)}</span>
                  {d.feedback && <div className="small" style={{ marginTop: 4 }}>💬 {d.feedback}</div>}
                  {isStaff(user) && (
                    <div className="row" style={{ marginTop: 8 }}>
                      <input style={{ maxWidth: 280 }} placeholder="Commentaire (optionnel)" value={fb[d._id] || ''} onChange={(e) => setFb({ ...fb, [d._id]: e.target.value })} />
                      <button className="btn sm" onClick={() => review(d, 'Validé')}><Check size={14} />Valider</button>
                      <button className="btn sm" onClick={() => review(d, 'À corriger')}><X size={14} />À corriger</button>
                    </div>)}
                </div>
                <span className={`pill ${STATUS_PILL[d.status]}`}>{d.status}</span>
                <button className="btn sm ghost" onClick={() => download(d).catch((e) => toast(e.message))} aria-label="Télécharger"><Download size={15} /></button>
              </div>))}
          </div>}
    </div>
  );
}

/* ------------------------------------------------ Chat */
export function Chat({ user, refreshUnread }) {
  const contacts = useLoad('/users/contacts');
  const conv = useLoad('/messages/conversations');
  const [cur, setCur] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const box = useRef();
  const unread = useMemo(() => Object.fromEntries((conv.data || []).map((c) => [c.user, c.unread])), [conv.data]);

  useEffect(() => { if (!cur && contacts.data?.length) setCur(contacts.data[0]); }, [contacts.data, cur]);
  useEffect(() => {
    if (!cur) return;
    api(`/messages/${cur._id}`).then((m) => { setMsgs(m); conv.reload(); refreshUnread?.(); }).catch(() => {});
  }, [cur?._id]); 
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [msgs, typing]);

  useSocketEvent('message', (m) => {
    if (cur && m.from === cur._id) { setMsgs((x) => [...x, m]); api(`/messages/${cur._id}`).catch(() => {}); setTyping(false); }
    else conv.reload();
    refreshUnread?.();
  }, cur?._id);
  useSocketEvent('typing', ({ from }) => {
    if (cur && from === cur._id) { setTyping(true); clearTimeout(box.timer); box.timer = setTimeout(() => setTyping(false), 3000); }
  }, cur?._id);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !cur) return;
    const t = text; setText('');
    try { const m = await api('/messages', { method: 'POST', body: { to: cur._id, text: t } }); setMsgs((x) => [...x, m]); } catch { setText(t); }
  };

  if (contacts.loading) return <Skeleton n={2} h={200} />;
  if (!contacts.data?.length) return <div className="card"><Empty text="Aucun contact disponible. Demandez à l'administrateur de vous affecter un encadrant." /></div>;
  return (
    <div className="chat">
      <div className="card contacts">
        {contacts.data.map((c) => (
          <button key={c._id} className={`contact${cur?._id === c._id ? ' on' : ''}`} onClick={() => setCur(c)}>
            <Avatar name={c.name} wine={c.role !== 'stagiaire'} /><div className="sp"><b>{c.name}</b><div className="muted small">{ROLE_LABEL[c.role]}</div></div>
            {unread[c._id] > 0 && cur?._id !== c._id && <span className="badge">{unread[c._id]}</span>}
          </button>))}
      </div>
      <div className="card">
        <div className="row" style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)' }}><Avatar sm name={cur?.name} /><b>{cur?.name}</b></div>
        <div className="msgs" ref={box}>
          {msgs.length === 0 && <Empty text="Commencez la conversation." />}
          {msgs.map((m) => <div key={m._id} className={`msg${m.from === user._id ? ' me' : ''}`}>{m.text}<small>{fmtTime(m.createdAt)}</small></div>)}
        </div>
        <div className="typing">{typing && `${cur?.name.split(' ')[0]} est en train d'écrire…`}</div>
        <form className="composer" onSubmit={send}>
          <input placeholder="Écrire un message…" value={text} maxLength={2000}
            onChange={(e) => { setText(e.target.value); getSocket()?.emit('typing', { to: cur?._id }); }} />
          <button className="btn p" disabled={!text.trim()}><Send size={16} /></button>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------ AI */
export function AI({ user }) {
  const [skills, setSkills] = useState(user.skills || []);
  const [cv, setCv] = useState('');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const toggle = (s) => setSkills((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]));
  const go = async () => {
    setBusy(true); setErr('');
    try { setRes(await api('/ai/suggest', { method: 'POST', body: { skills, cvText: cv } })); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="card stack">
        <h3><Sparkles size={17} />Votre profil</h3>
        <div><label className="f">Compétences</label><div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {SKILLS.map((s) => <button key={s} className={`chip${skills.includes(s) ? ' on' : ''}`} onClick={() => toggle(s)}>{s}</button>)}</div></div>
        <div><label className="f">Ou collez le texte de votre CV</label><textarea value={cv} onChange={(e) => setCv(e.target.value)} placeholder="Expériences, technologies, projets…" /></div>
        {err && <div className="err">{err}</div>}
        <button className="btn p" onClick={go} disabled={busy || (!skills.length && !cv.trim())}>{busy ? 'Analyse…' : 'Suggérer des projets'}</button>
        <p className="muted small">Les suggestions viennent d'un catalogue de projets classés selon vos compétences (pas d'IA générative).</p>
      </div>
      <div className="stack">
        {!res ? <div className="card"><Empty text="Choisissez vos compétences pour obtenir des idées de projets." /></div> :
          res.map((p) => (
            <div className="card" key={p.title}>
              <div className="row"><div className="sp"><b>{p.title}</b><div className="muted small">{p.level}</div></div><div className="score">{p.score}%</div></div>
              <p style={{ margin: '8px 0' }}>{p.desc}</p>
              <Progress v={p.score} />
              <div className="row" style={{ marginTop: 10, flexWrap: 'wrap', gap: 6 }}>{p.tags.map((t) => <span key={t} className={`pill ${p.matched?.includes(t) ? 'ok' : ''}`}>{t}</span>)}</div>
            </div>))}
      </div>
    </div>
  );
}

/* ------------------------------------------------ Stats */
export function Stats() {
  const s = useLoad('/stats/overview');
  if (s.error) return <Failure message={s.error} onRetry={s.reload} />;
  if (s.loading) return <Skeleton n={2} h={260} />;
  const d = s.data;
  const monthly = d.monthly.map((m) => ({ ...m, label: fmtMonth(m.month) }));
  return (
    <div className="stack">
      <div className="grid g4">
        <Kpi icon={ListTodo} c="ic-3" value={d.tasks.todo} label="Tâches à faire" />
        <Kpi icon={Loader} c="ic-2" value={d.tasks.doing} label="Tâches en cours" />
        <Kpi icon={CheckCircle2} c="ic-1" value={d.tasks.done} label="Tâches terminées" />
        <Kpi icon={Gauge} c="ic-4" value={d.avgProgress} suffix=" %" label="Progression moyenne" />
      </div>
      <div className="grid g2">
        <div className="card"><h3>Arrivées de stagiaires par mois</h3>
          <div style={{ height: 260 }}><ResponsiveContainer>
            <BarChart data={monthly}><CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} width={28} />
              <Tooltip contentStyle={tip} cursor={{ fill: 'var(--surface2)' }} />
              <Bar dataKey="count" name="Stagiaires" radius={[8, 8, 0, 0]} style={{ fill: 'var(--c1)' }} />
            </BarChart></ResponsiveContainer></div></div>
        <div className="card"><h3>Compétences les plus fréquentes</h3>
          {d.topSkills.length === 0 ? <Empty /> : <div className="row" style={{ height: 260 }}>
            <div style={{ flex: 1, height: '100%' }}><ResponsiveContainer>
              <PieChart><Pie data={d.topSkills} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={3} stroke="var(--surface)">
                {d.topSkills.map((_, i) => <Cell key={i} fill={chartVars[i % 6]} style={{ fill: chartVars[i % 6] }} />)}</Pie>
                <Tooltip contentStyle={tip} /></PieChart></ResponsiveContainer></div>
            <div className="stack" style={{ gap: 8 }}>{d.topSkills.map((x, i) => (
              <div key={x.name} className="row small"><i style={{ width: 10, height: 10, borderRadius: 3, background: chartVars[i % 6] }} />{x.name} <b>{x.value}</b></div>))}</div>
          </div>}</div>
      </div>
      <div className="card"><h3>Répartition par statut</h3>
        <div className="row" style={{ gap: 24, flexWrap: 'wrap' }}>
          {d.byStatus.map((x) => <div key={x.name}><span className={`pill ${STATUS_PILL[x.name]}`}>{x.name}</span> <b style={{ marginLeft: 6, fontSize: 18 }}>{x.value}</b></div>)}
        </div></div>
    </div>
  );
}
