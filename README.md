# Portfolio : Fortune NGOMA

Portfolio d'élève-ingénieur en **Robotique & Cobotique** (UEMF – EIDIA) : ROS 2, navigation autonome,
commande floue optimisée par essaim particulaire et vision par ordinateur.

## Sections (fil conducteur)

1. **Hero** : essaim de particules 3D animé par une vraie dynamique PSO (Three.js / React Three Fiber) ; le curseur déplace l'optimum.
2. **Profil** : récit à la première personne (Kinshasa → Fès), portrait, carte « En ce moment » avec l'heure de Fès, terminal ROS 2 animé et principes de travail.
3. **Parcours** : frise dessinée au défilement. ROS 2 Lab → HospiBot → projet EIDIA → stage LMSD → PV-CLIP → Bumperbot → prochaine étape.
4. **Projet phare (stage PFA, LMSD)** : du projet EIDIA à la question de recherche, architecture animée et trois démos interactives :
   - simulation en boucle fermée **avant / après PSO** : portage TypeScript fidèle de `simulate()` (PSO.py), qui retrouve les coûts du rapport ;
   - contrôleur de Mamdani interactif (25 règles, fonctions d'appartenance d'origine et optimisées) ;
   - essaim PSO en 2D avec les réglages du stage.

   Viennent ensuite les résultats chiffrés, la galerie des figures du rapport (visionneuse), les limites et les perspectives.
5. **Projets** : PV-CLIP (détection de chute : squelette, CLIP zero-shot, décision sur 4 trames), HospiBot (A* + LiDAR + effet SLAM), ROS 2 Fleet Lab (flotte et arrêt d'urgence), Bumperbot (joystick et cinématique différentielle).
6. **Compétences** : chaque compétence renvoie au projet où elle a été mise en œuvre, plus les langues et le savoir-être.
7. **Distinctions & certifications** : prix d'excellence académique UESCOM 2026 (certificat en visionneuse) et les 7 formations Udemy en cours, avec leur avancement.
8. **Contact** : e-mail (copie en un clic), LinkedIn, GitHub et téléchargement du CV.

## Stack

Vite · React 19 · TypeScript · Tailwind CSS 4 · Motion (Framer Motion) · Three.js / React Three Fiber · Lenis (défilement fluide) ·
polices auto-hébergées (Space Grotesk, Inter, JetBrains Mono, Caveat pour les touches manuscrites). Respecte `prefers-reduced-motion`.

## Démarrer

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # génère dist/
npm run preview
```

## Personnaliser

- **Infos personnelles, e-mail, CV, statut** : `src/data/site.ts`
- **Textes, parcours, projets, compétences, chiffres** : `src/data/content.ts`
- **Formations / certificats** : dans `src/data/content.ts` (`selfDrivingTrack`, `otherCourses`), mettre à jour `progress` et renseigner `certificate` avec le lien du certificat une fois obtenu
- **Photo** : déposer l'image dans `public/` et renseigner `photo` dans `src/data/site.ts` (sinon un monogramme s'affiche)
- **CV** : modifier `cv/cv.html` puis `npm run cv` pour régénérer `public/cv-fortune-ngoma.pdf` (nécessite Playwright et Chromium)
- **Vidéos de démo** : voir `public/videos/README.md` (un champ `video` à renseigner par projet)

## Déploiement (GitHub Pages)

Le workflow `.github/workflows/deploy.yml` construit et publie le site à chaque push sur `main`.
Dans le dépôt GitHub : *Settings → Pages → Source : GitHub Actions*.
Le site utilise des chemins relatifs (`base: "./"`) : il fonctionne à la racine d'un domaine comme dans un sous-dossier.
