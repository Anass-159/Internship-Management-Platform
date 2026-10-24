import { useCallback, useEffect, useState } from 'react';
import { Sun, Moon, Bell, LogOut, Mail, Lock, Eye, EyeOff, User as UserIcon, ListChecks, MessagesSquare, Sparkles, ShieldCheck } from 'lucide-react';
import { api, DEMO, getToken, setToken } from './api.js';
import { connectSocket, disconnectSocket, useSocketEvent } from './socket.js';
import { NAV, ROLE_LABEL, DEMO_ACCOUNTS, DEMO_PASSWORD } from './data.js';
import { Avatar, fmtDate } from './ui.jsx';
import { Dashboard, Interns, Tasks, Docs, Chat, AI, Stats } from './pages.jsx';

const useTheme = () => {
  const [t, setT] = useState(() => { try { return localStorage.getItem('ltic-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch { return 'light'; } });
  useEffect(() => { document.documentElement.dataset.theme = t; try { localStorage.setItem('ltic-theme', t); } catch { /* ignore */ } }, [t]);
  return [t, () => setT(t === 'dark' ? 'light' : 'dark')];
};

const ThemeBtn = ({ theme, toggle }) => (
  <button className="btn icon-btn" onClick={toggle} aria-label="Changer de thème">{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
);

function Login({ onAuth, theme, toggle }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const body = mode === 'login' ? { email: f.email, password: f.password } : f;
      const { token, user } = await api(`/auth/${mode}`, { method: 'POST', body });
      onAuth(token, user);
    } catch (x) { setErr(x.message); setBusy(false); }
  };
  const fill = (email) => { setF({ ...f, email, password: DEMO_PASSWORD }); setMode('login'); setErr(''); };
  const accounts = (
    <div className="chips">{DEMO_ACCOUNTS.map((a) => <button type="button" key={a.email} className="chip" onClick={() => fill(a.email)}>{a.label}</button>)}</div>
  );

  return (
    <div className="login">
      <aside className="login-art">
        <div className="row"><div className="logo" style={{ background: 'rgba(245,239,225,.16)', boxShadow: 'none' }}>L</div><b style={{ fontSize: 18, letterSpacing: '.03em' }}>LTIC</b></div>
        <div>
          <h1>Le suivi de stage,<br /><em>enfin centralisé.</em></h1>
          <p className="lead">Une seule plateforme pour les stagiaires, les encadrants et l'administration : tâches, documents, messagerie et statistiques.</p>
          <div className="feat">
            <div><span className="ic"><ListChecks size={18} /></span>Tâches et progression automatiques</div>
            <div><span className="ic"><MessagesSquare size={18} /></span>Messagerie en temps réel</div>
            <div><span className="ic"><Sparkles size={18} /></span>Idées de projets selon vos compétences</div>
            <div><span className="ic"><ShieldCheck size={18} /></span>Accès sécurisé par rôle</div>
          </div>
        </div>
        <small style={{ opacity: .7 }}>© ENTREPRISE — Plateforme de gestion des stages</small>
      </aside>
      <main className="login-form">
        <div className="corner"><ThemeBtn theme={theme} toggle={toggle} /></div>
        <div className="login-box">
          <h2>{mode === 'login' ? 'Bon retour 👋' : 'Créer un compte'}</h2>
          <p className="muted">{mode === 'login' ? 'Connectez-vous pour accéder à votre espace.' : 'Inscription réservée aux stagiaires.'}</p>
          <div className="seg" role="tablist">
            <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => { setMode('login'); setErr(''); }}>Connexion</button>
            <button type="button" className={mode === 'register' ? 'on' : ''} onClick={() => { setMode('register'); setErr(''); }}>Inscription</button>
          </div>
          <form onSubmit={submit}>
            {mode === 'register' && (
              <div className="field"><label className="f" htmlFor="nm">Nom complet</label><UserIcon size={16} /><input id="nm" required value={f.name} onChange={set('name')} autoComplete="name" /></div>)}
            <div className="field"><label className="f" htmlFor="em">Adresse e-mail</label><Mail size={16} /><input id="em" type="email" required value={f.email} onChange={set('email')} placeholder="prenom@entreprise.tn" autoComplete="email" /></div>
            <div className="field"><label className="f" htmlFor="pw">Mot de passe</label><Lock size={16} />
              <input id="pw" type={show ? 'text' : 'password'} required minLength={mode === 'register' ? 6 : undefined} value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
              <button type="button" className="eye" onClick={() => setShow(!show)} aria-label="Afficher le mot de passe">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
            {err && <div className="err" role="alert" style={{ marginBottom: 14 }}>{err}</div>}
            <button className="btn p" style={{ width: '100%', padding: 12 }} disabled={busy}>{busy ? 'Un instant…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button>
          </form>
          {DEMO ? (
            <div className="demo-box"><b style={{ fontSize: 13 }}>Mode démo — cliquez sur un profil</b>{accounts}<div className="muted small" style={{ marginTop: 8 }}>Mot de passe : {DEMO_PASSWORD}. Les données restent dans votre navigateur.</div></div>
          ) : (
            <details className="demo-box"><summary>Comptes de test (après npm run seed)</summary>{accounts}<div className="muted small" style={{ marginTop: 8 }}>Mot de passe : {DEMO_PASSWORD}</div></details>
          )}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const [theme, toggle] = useTheme();
  const [user, setUser] = useState(null);
  const [boot, setBoot] = useState(!!getToken());
  const [page, setPage] = useState('dashboard');
  const [notifs, setNotifs] = useState([]);
  const [bell, setBell] = useState(false);
  const [unread, setUnread] = useState(0);
  const [toastMsg, setToast] = useState('');

  const toast = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2600); }, []);
  const logout = useCallback(() => { setToken(null); disconnectSocket(); setUser(null); setPage('dashboard'); setNotifs([]); setBell(false); }, []);
  const onAuth = (token, u) => { setToken(token); connectSocket(token); setUser(u); setBoot(false); };

  useEffect(() => {
    const t = getToken();
    if (!t) return;
    api('/auth/me').then(({ user: u }) => { connectSocket(t); setUser(u); }).catch(() => setToken(null)).finally(() => setBoot(false));
  }, []);
  useEffect(() => { window.addEventListener('ltic:logout', logout); return () => window.removeEventListener('ltic:logout', logout); }, [logout]);

  const refreshUnread = useCallback(() => {
    api('/messages/conversations').then((c) => setUnread(c.reduce((a, x) => a + x.unread, 0))).catch(() => {});
  }, []);
  useEffect(() => {
    if (!user) return;
    api('/notifications').then(setNotifs).catch(() => {});
    refreshUnread();
  }, [user?._id]);
  useSocketEvent('notification', (n) => { setNotifs((x) => [n, ...x]); toast(n.text); }, user?._id);
  useSocketEvent('message', () => refreshUnread(), user?._id);

  const toggleBell = () => {
    if (bell && notifs.some((n) => !n.read)) { api('/notifications/read-all', { method: 'PATCH' }).catch(() => {}); setNotifs((x) => x.map((n) => ({ ...n, read: true }))); }
    setBell(!bell);
  };

  if (boot) return <div className="boot"><div className="logo">L</div></div>;
  if (!user) return <Login onAuth={onAuth} theme={theme} toggle={toggle} />;

  const nav = NAV.filter((n) => n.roles.includes(user.role));
  const cur = nav.find((n) => n.id === page) || nav[0];
  const props = { user, toast, go: setPage };
  const view = { dashboard: <Dashboard {...props} />, interns: <Interns {...props} />, tasks: <Tasks {...props} />, docs: <Docs {...props} />,
    chat: <Chat {...props} refreshUnread={refreshUnread} />, ai: <AI {...props} />, stats: <Stats /> }[cur.id];
  const hasNew = notifs.some((n) => !n.read);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><div className="logo">L</div><div><b>LTIC</b><small>Gestion des stages</small></div></div>
        <nav className="nav">
          {nav.map((n) => (
            <button key={n.id} className={cur.id === n.id ? 'on' : ''} onClick={() => setPage(n.id)} title={n.label}>
              <n.icon size={19} /><span>{n.label}</span>{n.id === 'chat' && unread > 0 && <em className="badge" style={{ fontStyle: 'normal' }}>{unread}</em>}
            </button>))}
        </nav>
        <div className="side-foot"><Avatar wine name={user.name} /><div className="who"><b>{user.name}</b><small>{ROLE_LABEL[user.role]}</small></div>
          <button className="btn icon-btn ghost" onClick={logout} aria-label="Déconnexion" title="Déconnexion"><LogOut size={17} /></button></div>
      </aside>
      <main className="main">
        <header className="topbar">
          <h1 className="serif">{cur.label}</h1>
          {DEMO && <span className="pill-demo">MODE DÉMO</span>}
          <ThemeBtn theme={theme} toggle={toggle} />
          <div style={{ position: 'relative' }}>
            <button className="btn icon-btn" onClick={toggleBell} aria-label="Notifications"><Bell size={17} />{hasNew && <i className="dot" />}</button>
            {bell && <div className="card pop">
              {notifs.length === 0 ? <div className="empty">Aucune notification</div> : notifs.slice(0, 12).map((n) => (
                <div className="li" key={n._id} style={{ alignItems: 'flex-start' }}><span className={`pill ${n.type === 'ok' ? 'ok' : n.type === 'warn' ? 'warn' : 'info'}`}>•</span>
                  <div className="grow">{n.text}<br /><span className="muted small">{fmtDate(n.createdAt)}</span></div></div>))}
            </div>}
          </div>
        </header>
        <div className="content" key={cur.id}>{view}</div>
      </main>
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  );
}
