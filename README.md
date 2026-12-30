# Auto Brazza

Plateforme automobile immersive, sans 3D : accueil photographique cinématographique, catalogue intelligent, assistant commercial IA connecté au stock réel, comparateur et contact direct (WhatsApp / appel), avec panneau d'administration complet.

> Le showroom 3D est retiré temporairement. Il pourra revenir plus tard, avec des modèles 3D réalistes. Le site garde son expérience premium grâce à de vraies photographies, des transitions au défilement et une navigation mobile soignée.

## Architecture

| Rôle | Technologie |
|---|---|
| Site (React, TypeScript, catalogue, assistant) | React 19 + Vite + Tailwind v4 |
| Backend (API, administration, recherche, contrôle des données) | Bun + Hono (`server/`) |
| Base de données (véhicules, FAQ, demandes, réglages, admins) | PostgreSQL — Supabase en production, PGlite en développement local |
| Photos et galeries | Supabase Storage (bucket public `vehicles`) ; dossier local `server/uploads` en développement seulement |
| Intelligence artificielle | Cloudflare Workers AI (optionnel) + règles déterministes sur la base |
| Contact commercial | WhatsApp `https://wa.me/242067811462`, appel `tel:+242067811462` |

Aucune base SQLite n'est utilisée. Un seul PostgreSQL sert de source de vérité.

## Direction visuelle (sans 3D)

- Accueil cinématographique : grande photographie d'ouverture, texte éditorial, transitions au défilement (révélation progressive, parallaxe légère).
- Animations désactivées automatiquement si le visiteur préfère réduire les mouvements (`prefers-reduced-motion`) et parallaxe coupée sur petit écran pour rester fluide.
- Les véhicules du catalogue sont toujours présentés avec leurs **photos réelles**. Aucune image générée ne représente un véhicule en vente.
- Les photographies d'ambiance (`public/images/ambiance-*.jpg`, `hero-porsche.jpg`) servent uniquement au décor et sont légendées « Visuel d'ambiance ». Elles viennent d'Unsplash (licence Unsplash, usage commercial autorisé).
- Les visuels 3D, les modèles `.glb` et les dépendances Three.js ont été retirés. Le dossier `public/models` n'existe plus.

## Démarrage en local (sans Supabase)

Prérequis : Bun et Node.js.

1. Installer les dépendances : `npm install`
2. Copier `.env.example` vers `.env` et renseigner :
   - `JWT_SECRET` (chaîne aléatoire de 32 caractères minimum) ;
   - `ADMIN_EMAIL` et `ADMIN_PASSWORD` (mot de passe fort de 12 caractères minimum) pour créer le premier administrateur ;
   - `DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55432/postgres`.
3. Lancer la base PostgreSQL locale (PGlite, données dans `server/.pgdata`) : `npm run db:local`
4. Dans un autre terminal, lancer le backend : `npm run server` (http://127.0.0.1:3001). Les migrations SQL sont appliquées automatiquement au démarrage.
5. Lancer le frontend : `npm run dev` (http://127.0.0.1:5173).

Sans `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY`, les photos sont stockées dans `server/uploads` (développement uniquement ; le backend refuse ce mode si `NODE_ENV=production`).

## Production (Supabase + Cloudflare)

1. Créer un projet Supabase nommé `autobrazza`.
2. Dans `.env` (jamais dans Git) :
   - `DATABASE_URL` : chaîne PostgreSQL du projet (Project Settings > Database), avec `?sslmode=require` ;
   - `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` (Project Settings > API). La clé `service_role` reste côté serveur uniquement ;
   - `SUPABASE_BUCKET=vehicles` ;
   - `JWT_SECRET`, `CORS_ORIGIN` (domaine public du site, ex. `https://autobrazza.com`).
3. Créer dans Supabase Storage un bucket **public en lecture** nommé `vehicles`. Les écritures passent uniquement par le backend.
4. Créer le premier administrateur : définir `ADMIN_EMAIL` et `ADMIN_PASSWORD` (12 caractères minimum), démarrer une fois le backend, puis retirer ces deux variables de `.env`. Aucun mot de passe par défaut n'existe.
5. Appliquer les migrations : `npm run db:migrate` (ou simplement démarrer le backend, qui les applique).
6. Frontend : déployer le dossier `dist` (`npm run build`) sur Cloudflare Pages ou tout hébergement statique. Le backend (`server/`) tourne sur un serveur Node/Bun ; il ne doit pas être migré vers Workers sans étude préalable (Hyperdrive serait alors nécessaire pour PostgreSQL).

### Coûts et limites

- Supabase Free : 500 Mo de base, 1 Go de stockage, 5 Go de transfert ; 2 projets actifs ; un projet peu actif peut être mis en pause après environ une semaine. Supabase Pro (à partir de 25 $/mois) supprime la pause pour un lancement commercial.
- Cloudflare Workers AI : 10 000 Neurons/jour sur le plan gratuit. Au-delà, l'assistant repasse automatiquement sur les réponses construites depuis la base. Aucun service payant n'est activé sans accord.
- Cloudflare R2 (10 Go gratuits) pourra remplacer Supabase Storage quand les galeries grandiront, sans changer le schéma.

## Base de données et migrations

- Schéma versionné dans `server/migrations/*.sql`, appliqué dans l'ordre et suivi dans la table `schema_migrations`.
- `npm run db:migrate` applique les migrations ; le backend le fait aussi à chaque démarrage.
- Tables : `admin_users`, `vehicles`, `vehicle_images`, `vehicle_features`, `vehicle_price_history`, `assistant_faq`, `site_settings`, `assistant_leads`.
- Champs inconnus = `NULL` (jamais de valeur inventée) : version, couleur, origine, transmission, carburant, kilométrage, cylindrée, puissance, portes, places, traction, état moteur/carrosserie, entretien, documents, date de disponibilité.
- Statuts véhicule : `draft` (brouillon), `published` (publié), `reserved` (réservé), `sold` (vendu). Seuls les véhicules `published` sont visibles publiquement.
- Référence véhicule générée automatiquement (`AB-ANNÉE-NNNN`) si elle est laissée vide.
- Photos : bucket public pour la lecture, écriture réservée au backend, validation JPEG/PNG/WebP et 5 Mo maximum. Catégories : extérieur, intérieur, moteur, autre ; photo principale unique ; légende, texte alternatif, ordre, remplacement et suppression.
- Prix : chaque changement de prix crée une ligne dans `vehicle_price_history` (ancien prix, nouveau prix, date, auteur, note).

## Sécurité

- Row Level Security activée sur toutes les tables, sans politique pour `anon`/`authenticated` : la Data API Supabase n'expose aucune donnée. Les droits par défaut de `anon` et `authenticated` sont retirés.
- Le navigateur n'a aucune clé Supabase. Le backend utilise `DATABASE_URL` et, pour Storage, `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement).
- Toutes les routes d'écriture (véhicules, photos, FAQ, demandes, réglages, utilisateurs) exigent un jeton admin. Le mot de passe est stocké en PBKDF2-SHA256 (210 000 itérations).
- `JWT_SECRET` est obligatoire (32 caractères minimum), `.env` est ignoré par Git.
- Les demandes (prospects) et notes commerciales internes ne sont accessibles qu'à l'administration. L'assistant IA ne consulte que les véhicules publiés et les informations publiques (liste blanche de réglages, FAQ publiées). Aucune note interne, aucun prospect, aucune donnée personnelle ne lui est transmis.
- Un visiteur ne voit son nom/téléphone enregistrés que s'il les communique lui-même ; l'assistant ne les collecte pas automatiquement.

## Sauvegarde et restauration PostgreSQL

- Sauvegarde manuelle (à faire avant toute opération risquée et régulièrement) :

```
pg_dump "$DATABASE_URL" --format=custom --no-owner --file=backups/autobrazza-$(date +%F).dump
```

- Restauration :

```
pg_restore --clean --if-exists --no-owner --dbname "$DATABASE_URL" backups/autobrazza-AAAA-MM-JJ.dump
```

- Conserver les sauvegardes hors du dépôt et hors de `server/` (le dossier `backups/` est ignoré par Git).
- Supabase : les sauvegardes automatiques quotidiennes et la restauration à un instant donné dépendent du plan souscrit. Sur le plan gratuit, prévoir des exports `pg_dump` réguliers et vérifier la restauration sur un projet de test.
- Les fichiers photos vivent dans Supabase Storage : une sauvegarde complète comprend le dump PostgreSQL **et** une copie du bucket `vehicles`.
- Procédure de restauration vérifiée : charger le dump dans une base vide, lancer `npm run db:migrate`, démarrer le backend, vérifier `/api/health`, le catalogue et l'administration.

## Administration

- Un seul site, un seul domaine : le public et l'administration vivent dans la même application.
- Accès administrateur : double-clic sur le logo (ou double-tap mobile, deux clics en moins de 300 ms) pour ouvrir uniquement la fenêtre de connexion. Un simple clic mène à l'accueil. Aucune connexion automatique : si un jeton existe, `/admin` vérifie la session auprès du backend avant d'afficher le tableau de bord. Accès direct possible via `/admin` ou `/admin/login`.
- Cette porte d'entrée n'est pas une sécurité : `/admin` reste protégé par la session, et chaque route API d'administration vérifie le jeton côté serveur (401 sinon). Un jeton expiré ou invalide est supprimé et la fenêtre de connexion s'ouvre.
- Accès direct possible : http://127.0.0.1:5173/admin — identifiants : ceux définis dans `ADMIN_EMAIL` / `ADMIN_PASSWORD` (aucun identifiant par défaut dans le code ou la documentation).
- Depuis le tableau de bord : lien « Voir le site public » et bouton « Déconnexion » (retour au site public).
- Gestion des véhicules : identification, prix et prix négociable, caractéristiques, couleur, origine, état moteur et carrosserie, entretien, documents, date de disponibilité, équipements/options, statut, galerie photos (catégories, légende, texte alternatif, photo principale, ordre, remplacement, suppression), historique des prix.
- FAQ de l'assistant (`/admin/faq`), demandes reçues depuis l'assistant (`/admin/demandes`) avec nom, téléphone, budget, véhicule recherché, source, statut et notes internes, paramètres du site dont les informations utilisées par l'IA, utilisateurs.

## Assistant commercial IA (Auto Brazza AI)

- Widget présent sur toutes les pages publiques, section sur l'accueil, accès depuis chaque fiche véhicule et depuis le catalogue.
- `POST /api/assistant/chat` : le backend lit la demande, appelle les fonctions de lecture dédiées (`server/catalog.ts` : `searchAvailableVehicles`, `getVehicleDetails`, `compareVehicles`, `getBusinessInformation`, `getAssistantFAQ`), puis renvoie une réponse avec les cartes des véhicules réellement publiés (photo, prix, référence, fiche, WhatsApp prérempli avec la référence).
- L'IA ne modifie jamais la base. Un véhicule `reserved` ou `sold` n'est jamais proposé comme disponible. Une information absente est présentée comme non renseignée.
- Cloudflare Workers AI est optionnel (`CF_ACCOUNT_ID`, `CF_AI_TOKEN`, `CF_AI_MODEL`, défaut `@cf/meta/llama-3.1-8b-instruct`). Sans clé, les réponses sont construites par les règles à partir des mêmes données (source `rules`).
- Limites : 25 messages par IP toutes les 10 minutes, message de 700 caractères maximum, 10 messages d'historique, 400 appels IA par jour maximum.
- Si le visiteur demande à négocier, réserver, acheter ou parler à un conseiller, une demande est enregistrée dans `assistant_leads` (message, véhicule concerné, budget annoncé, source `assistant`).

## Vérification

- Backend démarré et `.env` chargé : `npm run test:api` exécute `server/test-migration.ts` (52 contrôles réels : permissions, FAQ, création/modification/suppression de véhicule, photos, historique des prix, statuts, assistant, confidentialité des notes internes, nettoyage). Le script supprime toutes les données de test à la fin.
- `npm run build` vérifie TypeScript et produit le frontend.
