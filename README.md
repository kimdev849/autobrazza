# Auto Brazza

Plateforme automobile interactive : showroom 3D immersif, assistant commercial IA connecté au stock réel, catalogue intelligent, comparateur et contact direct (WhatsApp / appel), avec panneau d'administration complet.

## Démarrage

1. Installer les dépendances :

```
npm install
```

2. Lancer le backend (API + base de données SQLite) :

```
npm run server
```

Le backend démarre sur http://127.0.0.1:3001. Un utilisateur admin est créé automatiquement :
- Email : admin@autobrazza.com
- Mot de passe : admin123

3. Lancer le frontend :

```
npm run dev
```

Le site est accessible sur http://127.0.0.1:5173.

## Administration

- Adresse : http://127.0.0.1:5173/admin
- Connexion avec les identifiants ci-dessus.
- Gestion des véhicules, photos, paramètres du site (dont les informations utilisées par l'assistant IA), FAQ de l'assistant, demandes reçues depuis l'assistant et utilisateurs.

## Comparateur et contact permanent

- Comparateur : `/comparateur`, jusqu'à 3 véhicules, bouton « Ajouter au comparateur » sur les cartes du catalogue, la fiche véhicule et la page comparateur. La sélection est conservée dans le navigateur (`localStorage`, clé `ab_compare_v1`).
- Contact permanent : barre fixe en bas sur mobile (WhatsApp, Appeler, Parler à l'IA) et dock en bas à gauche sur ordinateur/tablette. WhatsApp : `https://wa.me/242067811462`, appel : `tel:+242067811462`. Depuis une fiche ou une carte véhicule, le message WhatsApp est prérempli avec le nom et la référence du véhicule.

## Assistant commercial IA (Auto Brazza AI)

Un widget de discussion est disponible sur toutes les pages publiques (bouton flottant en bas à droite) et une section dédiée est présente sur l'accueil et dans le catalogue.

### Fonctionnement

- `POST /api/assistant/chat` : le backend lit la demande, interroge la base SQLite (`vehicles` + `vehicle_images`, **statut `published` uniquement**, lecture seule), construit une réponse et renvoie les véhicules correspondants (photo, prix, année, kilométrage, lien fiche, lien WhatsApp prérempli avec la référence).
- Un véhicule `sold` ou `reserved` n'est jamais proposé comme disponible ; s'il est nommé, l'assistant indique qu'il n'est plus proposé.
- Les prix et caractéristiques viennent toujours de la base : toute modification dans l'administration est prise en compte immédiatement.
- Cloudflare Workers AI est optionnel : sans clé, l'assistant répond avec des réponses construites à partir des données réelles (source `rules`). Avec clé, le modèle reformule la réponse à partir des mêmes données (source `cloudflare`).
- Limites intégrées : 25 messages par IP toutes les 10 minutes, message de 700 caractères maximum, 10 messages d'historique, plafond global de 400 appels IA par jour (protection du quota gratuit).
- Aucune conversation n'est stockée côté serveur : l'historique reste dans le navigateur du visiteur (localStorage, 20 messages).
- FAQ de l'assistant : gérées dans l'administration (`/admin/faq`), elles sont utilisées par les règles et le prompt IA. Le champ « Informations pour l'assistant IA » (`/admin/parametres`) ajoute des informations commerciales (horaires, services, conditions) aux réponses.
- Demandes IA : quand un visiteur demande à négocier, réserver, acheter ou parler à un conseiller, l'assistant enregistre sa demande (`assistant_leads`, message et véhicule concerné, sans donnée personnelle). Elle apparaît dans `/admin/demandes` (à traiter / traitée, suppression).

### Activer Cloudflare Workers AI (gratuit au départ)

1. Créer un compte Cloudflare et récupérer l'identifiant du compte (`CF_ACCOUNT_ID`).
2. Créer un jeton API avec la permission « Workers AI: Read » (`CF_AI_TOKEN`).
3. Copier `.env.example` vers `.env` et renseigner les variables. Choisir éventuellement un autre modèle avec `CF_AI_MODEL`.
4. Redémarrer le backend. `GET /api/assistant/status` indique `aiConfigured: true`.

Le quota gratuit Workers AI est de 10 000 neurons par jour (plan Workers Free). Au-delà, les appels IA sont ignorés et l'assistant repasse automatiquement sur les réponses issues de la base. Aucun service payant n'est requis.

### Vérifier

- `GET /api/assistant/status`
- Exemple : `curl -X POST http://127.0.0.1:3001/api/assistant/chat -H "Content-Type: application/json" -d '{"message":"Je cherche un SUV automatique à Brazzaville"}'`

## Production (Cloudflare)

- Frontend : Cloudflare Pages (build `npm run build`, dossier `dist`).
- Backend : à déployer sur Cloudflare Workers/Pages Functions ou un serveur Node.
- Remplacer SQLite par PostgreSQL et le stockage local par Cloudflare R2 selon l'architecture recommandée.
- Définir `JWT_SECRET` en variable d'environnement.