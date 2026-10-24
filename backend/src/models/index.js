import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const { Schema, model } = mongoose;
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  role: { type: String, enum: ['admin', 'encadrant', 'stagiaire'], default: 'stagiaire' },
  school: String,
  topic: String,
  skills: [String],
  cvText: String,
  progress: { type: Number, min: 0, max: 100, default: 0 },
  status: { type: String, enum: ['En cours', 'Terminé', 'Retard'], default: 'En cours' },
  supervisor: ref('User'),
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
userSchema.methods.check = function (plain) { return bcrypt.compare(plain, this.password); };

const taskSchema = new Schema({
  title: { type: String, required: true, trim: true },
  description: String,
  assignee: { ...ref('User'), required: true },
  createdBy: ref('User'),
  status: { type: String, enum: ['todo', 'doing', 'done'], default: 'todo' },
  priority: { type: String, enum: ['Haute', 'Moyenne', 'Basse'], default: 'Moyenne' },
  dueDate: Date,
}, { timestamps: true });

const docSchema = new Schema({
  name: String, file: String, size: Number, mimetype: String,
  owner: { ...ref('User'), required: true },
  status: { type: String, enum: ['En attente', 'Validé', 'À corriger'], default: 'En attente' },
  feedback: String,
  reviewedBy: ref('User'),
}, { timestamps: true });

const messageSchema = new Schema({
  from: { ...ref('User'), required: true },
  to: { ...ref('User'), required: true },
  text: { type: String, required: true, maxlength: 2000 },
  read: { type: Boolean, default: false },
}, { timestamps: true });

const notifSchema = new Schema({
  user: { ...ref('User'), required: true },
  text: String,
  type: { type: String, enum: ['info', 'ok', 'warn'], default: 'info' },
  read: { type: Boolean, default: false },
}, { timestamps: true });

export const User = model('User', userSchema);
export const Task = model('Task', taskSchema);
export const Doc = model('Doc', docSchema);
export const Message = model('Message', messageSchema);
export const Notification = model('Notification', notifSchema);
