# Vidéos de démonstration

Dépose ici tes vidéos (MP4 H.264, idéalement < 10 Mo, 1280×720, sans son), puis :

| Démo | Fichier à modifier | Champ |
|---|---|---|
| Suivi de personne (stage LMSD) | `src/data/content.ts` → objet `pso` | `video: "videos/suivi-personne.mp4"` |
| HospiBot | `src/data/content.ts` → projet `hospibot` | `video: "videos/hospibot.mp4"` |
| ROS 2 Fleet Lab | `src/data/content.ts` → projet `fleet` | `video: "videos/fleet.mp4"` |
| Bumperbot | `src/data/content.ts` → projet `bumperbot` | `video: "videos/bumperbot.mp4"` |

Optionnel : `poster: "videos/hospibot.jpg"` affiche une image pendant le chargement.
Dès qu'un champ `video` est renseigné, la vidéo remplace automatiquement l'animation (composant `DemoFrame`).
