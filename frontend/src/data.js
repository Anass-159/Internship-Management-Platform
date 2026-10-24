import { LayoutDashboard, Users, KanbanSquare, FileText, MessageSquare, Sparkles, BarChart3 } from 'lucide-react';

export const ROLE_LABEL = { admin: 'Administrateur', encadrant: 'Encadrant', stagiaire: 'Stagiaire' };
export const DEMO_PASSWORD = 'ltic1234';
export const DEMO_ACCOUNTS = [
  { email: 'admin@ltic.tn', label: 'Administrateur' },
  { email: 'karim@ltic.tn', label: 'Encadrant' },
  { email: 'yasmine@ltic.tn', label: 'Stagiaire' },
];

const ALL = ['admin', 'encadrant', 'stagiaire'];
export const NAV = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, roles: ALL },
  { id: 'interns', label: 'Stagiaires', icon: Users, roles: ['admin', 'encadrant'] },
  { id: 'tasks', label: 'Tâches', icon: KanbanSquare, roles: ALL },
  { id: 'docs', label: 'Documents', icon: FileText, roles: ALL },
  { id: 'chat', label: 'Messagerie', icon: MessageSquare, roles: ALL },
  { id: 'ai', label: 'Idées de projets', icon: Sparkles, roles: ALL },
  { id: 'stats', label: 'Statistiques', icon: BarChart3, roles: ['admin', 'encadrant'] },
];

export const SKILLS = ['React', 'Node', 'MongoDB', 'JavaScript', 'Python', 'SQL', 'Power BI', 'Docker', 'Linux', 'Git', 'NLP', 'Machine learning', 'Sécurité', 'Mobile'];

export const STATUS_PILL = { 'En cours': 'info', 'Terminé': 'ok', 'Retard': 'bad', 'En attente': 'warn', 'Validé': 'ok', 'À corriger': 'bad' };
export const TASK_COLS = [
  { id: 'todo', label: 'À faire' },
  { id: 'doing', label: 'En cours' },
  { id: 'done', label: 'Terminé' },
];
