import 'dotenv/config';
import http from 'http';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { setIO } from './notify.js';

if (!process.env.JWT_SECRET) { console.error('JWT_SECRET manquant dans .env'); process.exit(1); }

const server = http.createServer(createApp());
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173' } });

io.use((socket, next) => {
  try { socket.userId = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET).id; next(); }
  catch { next(new Error('unauthorized')); }
});
io.on('connection', (socket) => {
  socket.join(String(socket.userId));
  socket.on('typing', ({ to }) => { if (to) io.to(String(to)).emit('typing', { from: socket.userId }); });
});
setIO(io);

await connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ltic');
const port = process.env.PORT || 5000;
server.listen(port, () => console.log(`API LTIC sur http://localhost:${port}`));
