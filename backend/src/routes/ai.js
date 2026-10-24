import { Router } from 'express';
import { auth, wrap } from '../middleware/index.js';

export const CATALOGUE = [
  { title: 'Plateforme de suivi de stages', level: 'Intermédiaire', tags: ['react', 'node', 'mongodb', 'javascript'], desc: 'Application web complète de gestion de stages avec rôles et tableau de bord.' },
  { title: 'Chatbot de support interne', level: 'Intermédiaire', tags: ['python', 'nlp', 'api', 'node'], desc: 'Assistant conversationnel qui répond aux questions fréquentes des employés.' },
  { title: 'Tableau de bord RH analytique', level: 'Débutant', tags: ['sql', 'power bi', 'excel', 'data'], desc: 'Indicateurs RH (absences, recrutement) avec visualisations interactives.' },
  { title: 'Détection de fraude par ML', level: 'Avancé', tags: ['python', 'machine learning', 'pandas', 'data'], desc: "Modèle de classification pour repérer des transactions suspectes." },
  { title: 'Application mobile de pointage', level: 'Intermédiaire', tags: ['react', 'flutter', 'javascript', 'mobile'], desc: 'Pointage géolocalisé et rapports de présence pour les équipes terrain.' },
  { title: 'Pipeline CI/CD automatisé', level: 'Avancé', tags: ['docker', 'devops', 'linux', 'git'], desc: 'Chaîne de build, test et déploiement conteneurisée avec supervision.' },
  { title: 'Audit de sécurité applicative', level: 'Avancé', tags: ['sécurité', 'linux', 'réseau', 'python'], desc: 'Analyse de vulnérabilités et plan de remédiation sur une application web.' },
  { title: 'Entrepôt de données & ETL', level: 'Intermédiaire', tags: ['sql', 'python', 'data', 'etl'], desc: 'Collecte, transformation et stockage de données pour le reporting.' },
];

export function suggest(skills = [], cvText = '') {
  const hay = (skills.join(' ') + ' ' + cvText).toLowerCase();
  return CATALOGUE.map((p) => {
    const hits = p.tags.filter((t) => hay.includes(t));
    return { ...p, matched: hits, score: Math.min(98, 40 + Math.round((hits.length / p.tags.length) * 58)) };
  }).sort((a, b) => b.score - a.score).slice(0, 5);
}

const r = Router();
r.post('/suggest', auth, wrap(async (req, res) => {
  const { skills, cvText } = req.body;
  res.json(suggest(Array.isArray(skills) ? skills : [], String(cvText || '').slice(0, 20000)));
}));
export default r;
