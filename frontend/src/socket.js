import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { DEMO } from './api.js';

let socket = null;
const handlers = {}; 
function fakeSocket() {
  return {
    on(ev, fn) { (handlers[ev] ||= new Set()).add(fn); },
    off(ev, fn) { handlers[ev]?.delete(fn); },
    emit() {},
    disconnect() { Object.keys(handlers).forEach((k) => delete handlers[k]); },
  };
}

export const _dispatch = (ev, payload) => handlers[ev]?.forEach((fn) => fn(payload));

export function connectSocket(token) {
  disconnectSocket();
  socket = DEMO ? fakeSocket() : io(import.meta.env.VITE_API_URL || undefined, { auth: { token } });
  return socket;
}
export function disconnectSocket() { socket?.disconnect(); socket = null; }
export const getSocket = () => socket;

export function useSocketEvent(event, handler, dep) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const s = getSocket();
    if (!s) return undefined;
    const fn = (p) => ref.current(p);
    s.on(event, fn);
    return () => s.off(event, fn);
  }, [event, dep]);
}
