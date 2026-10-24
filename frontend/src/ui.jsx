import { useCallback, useEffect, useRef, useState } from 'react';
import { Inbox, AlertTriangle } from 'lucide-react';
import { api } from './api.js';

export function useLoad(path, deps = []) {
  const [state, set] = useState({ data: null, loading: true, error: null });
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const load = useCallback(async () => {
    try {
      const data = await api(path);
      if (alive.current) set({ data, loading: false, error: null });
    } catch (e) {
      if (alive.current) set({ data: null, loading: false, error: e.message });
    }
  }, [path]);
  useEffect(() => { set((s) => ({ ...s, loading: true })); load(); }, [load, ...deps]); 
  return { ...state, reload: load, setData: (fn) => set((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })) };
}

export function Count({ to = 0, suffix = '' }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf; const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 700);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{v}{suffix}</>;
}

export const Skeleton = ({ h = 90, n = 1 }) => (
  <div className="stack">{Array.from({ length: n }, (_, i) => <div key={i} className="skel" style={{ height: h }} />)}</div>
);
export const Empty = ({ text = 'Rien à afficher pour le moment.' }) => (
  <div className="empty"><Inbox size={30} /><div>{text}</div></div>
);
export const Failure = ({ message, onRetry }) => (
  <div className="err row"><AlertTriangle size={18} /><span className="sp">{message}</span>{onRetry && <button className="btn sm" onClick={onRetry}>Réessayer</button>}</div>
);

export const initials = (n = '') => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
export const Avatar = ({ name, wine, sm }) => <div className={`avatar${wine ? ' wine' : ''}${sm ? ' sm' : ''}`}>{initials(name)}</div>;
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : '—');
export const fmtTime = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
export const fmtSize = (b = 0) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(b / 1024))} Ko`);
export const fmtMonth = (k) => new Date(k + '-01').toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
