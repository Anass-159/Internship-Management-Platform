# LTIC — Plateforme de gestion des stages

Application MERN (React, Node/Express, MongoDB) pour les stagiaires, encadrants et administrateurs d'ENTREPRISE :
tâches (kanban), documents avec retours, messagerie temps réel (Socket.io), idées de projets, statistiques, thème clair/sombre.
Palette : `#790D16` `#E5D3AF` `#F5EFE1` `#AEC4D4`.

## Aperçu
| Connexion | Tableau de bord |
|---|---|
| ![Connexion](docs/login.png) | ![Dashboard](docs/dashboard.png) |
| ![Tâches](docs/tasks.png) | ![Statistiques (sombre)](docs/stats-dark.png) |

![Messagerie (sombre)](docs/chat-dark.png)

## Essayer tout de suite (sans rien installer)
Ouvrez `LTIC.html` dans votre navigateur : c'est le **mode démo** (faux backend dans le navigateur).
Comptes : admin@ltic.tn, karim@ltic.tn, yasmine@ltic.tn — mot de passe `ltic1234` (ou cliquez un profil sur l'écran de connexion).

## Lancer la vraie application (Node 18+ et MongoDB requis)
```bash
# 1. Backend
cd backend
npm install
copy .env.example .env      # puis éditez JWT_SECRET (Windows ; sous Linux/Mac : cp)
npm run seed                # ATTENTION : vide les collections de la base ciblée → base de dev uniquement
npm test                    # test de bout en bout (MongoDB en mémoire, télécharge un binaire la 1re fois)
npm run dev                 # http://localhost:5000

# 2. Frontend (autre terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxy /api et /socket.io vers :5000)
```
Scripts frontend : `npm run dev:demo` (démo en local), `npm run build` (production), `npm run build:demo` (HTML unique autonome dans `dist-demo/`).

## Sécurité et droits
- JWT + mots de passe hachés (bcrypt) ; limitation de débit sur `/api/auth` ; helmet ; CORS restreint.
- Seul l'admin crée des comptes ; l'inscription publique crée toujours un stagiaire.
- Un encadrant ne voit que ses stagiaires ; un stagiaire ne voit que ses tâches et documents.
- Fichiers filtrés par extension, 10 Mo max. Progression = part des tâches terminées (calcul automatique).

## Limites connues
- Le module « idées de projets » est un catalogue noté selon les compétences, pas un LLM.
- Pas de réinitialisation de mot de passe ni d'analyse de fichier CV (texte collé uniquement).
