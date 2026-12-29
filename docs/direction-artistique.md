# Auto Brazza — Nouvelle direction : « Le Pavillon »

## 1. Idée directrice

Le site n'est plus une suite de pages. C'est **un seul lieu** : un pavillon automobile blanc, lumineux, traversé par le scroll.
Le visiteur entre, contourne la voiture, avance dans l'allée, s'arrête devant chaque véhicule, puis ressort.
Une seule scène 3D persiste pendant tout le parcours d'accueil. Les textes et les images se posent par-dessus, comme dans un film.

Mots-clés : lumière du jour, blanc architectural, béton ciré, verre, bleu Auto Brazza en accent unique, silence visuel.

## 2. Le parcours (page d'accueil)

| Étape | Ce que voit le visiteur | Ce que fait la caméra |
| --- | --- | --- |
| 1. Arrivée | SUV plein écran, titre « La route vers votre prochaine voiture. » | Plan large, légère plongée, lente avancée |
| 2. Détails | Plan serré sur la carrosserie, les reflets, les roues | Orbite basse autour de la voiture |
| 3. L'allée | La caméra recule, le pavillon s'ouvre sur les véhicules disponibles | Travelling vers le fond de la salle |
| 4. Les véhicules | Grandes images en pleine largeur, une par véhicule | Défilement horizontal le long des baies |
| 5. Confiance | Texte seul, fond clair, respiration | Caméra immobile |
| 6. Sortie | Contact WhatsApp / téléphone | Plan sur la lumière de sortie |

Le scroll pilote la caméra, la position de la voiture et l'apparition des textes. Pas de scroll bloqué : le scroll natif reste la référence.

## 3. Le catalogue

Pas de grille de cartes. Une **allée de showroom** :
- chaque véhicule = une grande image (70 % de la largeur, ratio 3:2) ;
- alternance gauche/droite, numéro d'ordre, marque, modèle, année, prix ;
- survol : l'image s'agrandit légèrement, le bleu souligne le nom ;
- filtres discrets en haut, en une ligne, sans encadré.

Sur mobile : une colonne, images pleine largeur, texte dessous. Pas de 3D sur l'allée (performance).

## 4. La fiche véhicule

Une « salle d'exposition » :
- galerie plein écran en haut, vignettes en bas ;
- si le véhicule possède un modèle 3D : visionneuse 360° dans la même scène, rotation au doigt/souris ;
- sinon : galerie photo seule, comme aujourd'hui ;
- fiche technique en deux colonnes, sans cartes blanches ;
- bouton WhatsApp fixe en bas sur mobile.

## 5. Le showroom virtuel

Une salle dédiée, accessible depuis le menu. Un seul véhicule à la fois, rotation, zoom, changement de véhicule.
Le catalogue classique reste toujours à un clic. Le showroom ne bloque jamais rien.

## 6. Direction artistique

- Palette inchangée : #F7F8FA, #142D4E, #3478C7, #E9EDF2, #FFFFFF.
- Typographie : Manrope pour les titres, Inter pour le texte. Titres très grands, texte court.
- Pas de dégradés décoratifs, pas de cartes à ombre, pas de dashboard.
- Images : grandes, cadrées, peu nombreuses. Le vide fait partie du design.
- Accent bleu réservé aux actions et aux repères (numéros, liens, ligne active).
- Transitions entre sections : fondu de lumière + déplacement de caméra, pas d'effets gratuits.

## 7. La voiture : décision à prendre

Le modèle Toyota RAV4 2026 de CGTrader (hkv-studios) est régi par une licence « Royalty Free » qui **interdit de livrer le fichier GLB dans le navigateur**. Les **rendus** (images, séquences) sont autorisés.

Trois voies possibles pour le hero :

- **A. Cinématique RAV4 (recommandé)** : le RAV4 2026 est présenté par une séquence d'images pré-rendues (rotation 360°, 40–60 images WebP/AVIF), pilotée par le scroll. Rendu photoréaliste, licence respectée, léger sur mobile. La scène 3D interactive (pavillon, lumière, caméra) utilise le SUV CC0 actuel pour les parties interactives et le showroom.
- **B. 3D temps réel RAV4** : possible seulement avec une licence web écrite du vendeur ou un modèle RAV4 redistribuable, puis optimisation (≤ 60 000 faces, textures 1–2K, Draco, GLB ≤ 5 Mo).
- **C. Hybride** : cinématique RAV4 pour l'arrivée, puis passage fluide au SUV 3D interactif CC0 dans le pavillon.

## 8. Technique et performance

- **Une seule scène React Three Fiber** sur l'accueil, montée après le premier rendu, avec un écran de remplacement (image) avant chargement.
- **Scroll scénarisé** : GSAP ScrollTrigger pour la timeline, sans bloquer le scroll natif (pas de `scroll-jacking`).
- **Qualité adaptative** : `dpr` limité, détection de la puissance (nombre de cœurs, mémoire, largeur d'écran) → version « lite » sur mobile (ombres désactivées, textures 1K, pas de post-traitement).
- **Assets** : GLB compressé Draco, textures 1–2K WebP, chargement paresseux, préchargement des seuls éléments visibles.
- **Préférence de réduction des animations** : scène figée sur une image de remplacement.
- **Pas de WebGL** : image de remplacement.
- **Objectifs** : 60 FPS sur ordinateur récent, 30 FPS minimum sur mobile, LCP < 2,5 s, catalogue sans 3D.

## 9. Plan de réalisation

1. **Phase A** — Direction artistique, tokens, refonte du header, du footer et des pages texte.
2. **Phase B** — Le pavillon 3D et le hero cinématographique (scène unique + scroll scénarisé).
3. **Phase C** — Catalogue « allée » et fiche « salle d'exposition ».
4. **Phase D** — Showroom virtuel et finitions (transitions, mobile, accessibilité).
5. **Phase E** — Contrôle des performances et test sur mobile.

## 10. Ce qui reste inchangé

Le panneau d'administration, l'API et la base de données continuent de piloter les véhicules, les photos et les paramètres. Le site public lit les mêmes données.
