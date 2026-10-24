import { Notification } from './models/index.js';

let io = null;
export const setIO = (instance) => { io = instance; };
export const getIO = () => io;

export async function notify(userId, text, type = 'info') {
  const n = await Notification.create({ user: userId, text, type });
  io?.to(String(userId)).emit('notification', n);
  return n;
}
