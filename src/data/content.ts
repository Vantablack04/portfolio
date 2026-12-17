// Contenu du portfolio : parcours, projets, compétences.
// Pour remplacer une animation par une vraie vidéo de démo : dépose le fichier
// dans /public/videos puis renseigne `video: "videos/mon-fichier.mp4"` sur le projet.

export type ProjectId = "pso" | "hospibot" | "fleet" | "bumperbot";

export interface JourneyStep {
  id: string;
  index: string;
  period: string;
  phase: string;
  title: string;
  place: string;
  text: string;
  bridge: string; // ce que l'étape apporte à la suivante
  tags: string[];
  project?: ProjectId;
  accent: "cyan" | "violet" | "amber" | "emerald" | "pink";
}

export const journey: JourneyStep[] = [
  {
    id: "lab",
    index: "01",
    period: "Déc. 2025",
    phase: "Fondations",
    title: "Laboratoire ROS 2 : communication et flotte multi-robots",
    place: "Projet personnel · ros2_lab_fortune",
    text: "Maîtrise des briques de ROS 2 : topics, services, actions préemptibles, paramètres et interfaces sur mesure, jusqu'à un gestionnaire de flotte multi-robots avec tableau de bord et arrêt d'urgence.",
    bridge: "Ces briques de communication sont la base de toute architecture robotique : elles servent directement à HospiBot.",
    tags: ["ROS 2", "rclpy", "Services", "Actions", "Interfaces"],
    project: "fleet",
    accent: "cyan",
  },
  {
    id: "hospibot",
    index: "02",
    period: "Janv. 2026 · 8 semaines",
    phase: "Système complet",
    title: "HospiBot : navigation autonome en milieu hospitalier",
    place: "Projet d'équipe EIDIA · chef de projet",
    text: "À la tête d'une équipe de 4, intégration d'un système de bout en bout : simulation Gazebo d'un hôpital, cartographie SLAM, navigation Nav2 vers 8 services, puis pilotage par API REST Flask, interface web et application Android.",
    bridge: "Un robot qui navigue seul doit aussi interagir avec les personnes : d'où le suivi de personne.",
    tags: ["Nav2", "SLAM Toolbox", "Gazebo", "Flask", "Gestion de projet"],
    project: "hospibot",
    accent: "emerald",
  },
  {
    id: "eidia",
    index: "03",
    period: "2025 – 2026",
    phase: "Projet universitaire",
    title: "Suivi de personne par contrôleur flou de Mamdani",
    place: "Projet de groupe · EIDIA",
    text: "Une caméra monoculaire suffit : Depth Anything V2 estime la profondeur, YOLOv8-pose localise le torse, et un contrôleur de Mamdani 5×5 (25 règles) convertit distance et angle en vitesse et rotation. Les réglages étaient faits à la main.",
    bridge: "Le réglage manuel fonctionnait, sans garantie d'optimalité : c'est la question que reprend le stage.",
    tags: ["Logique floue", "YOLOv8-pose", "Depth Anything V2", "Python"],
    project: "pso",
    accent: "violet",
  },
  {
    id: "lmsd",
    index: "04",
    period: "30 juin – 30 août 2026",
    phase: "Stage de recherche (PFA)",
    title: "Optimisation par essaim particulaire (PSO) du contrôleur flou",
    place: "LMSD · Université Sidi Mohamed Ben Abdellah, Fès",
    text: "Suite directe du projet EIDIA : simulation réaliste en boucle fermée (FOV ±33°, latence 0,3 s, bruit, actionneurs), PSO sur 15 paramètres, résultats reproductibles. Coût de suivi −92 % et zéro collision.",
    bridge: "L'optimisation est validée en simulation. L'étape suivante : maîtriser la chaîne matérielle jusqu'aux roues.",
    tags: ["PSO", "Simulation", "Optimisation", "Recherche"],
    project: "pso",
    accent: "amber",
  },
  {
    id: "bumperbot",
    index: "05",
    period: "Nov. 2026",
    phase: "Approfondissement",
    title: "Bumperbot : du modèle URDF à la commande des roues",
    place: "Formation · training_udemy",
    text: "Modélisation complète d'un robot différentiel (URDF/Xacro, maillages STL), simulation Gazebo, ros2_control, cinématique différentielle et téléopération à la manette, en Python et en C++.",
    bridge: "Prochaine étape : déployer le contrôleur optimisé sur un robot réel.",
    tags: ["URDF / Xacro", "ros2_control", "C++", "Cinématique"],
    project: "bumperbot",
    accent: "pink",
  },
];

export interface Project {
  id: ProjectId;
  title: string;
  subtitle: string;
  period: string;
  role: string;
  summary: string;
  highlights: string[];
  stack: string[];
  metrics: { value: string; label: string }[];
  repo: string;
  extraLinks?: { label: string; href: string }[];
  video?: string; // ex. "videos/hospibot.mp4" : remplace l'animation
  poster?: string;
  accent: string; // couleur hex de la carte
}

export const projects: Project[] = [
  {
    id: "hospibot",
    title: "HospiBot",
    subtitle: "Navigation autonome en milieu hospitalier",
    period: "Janv. 2026 · 8 semaines",
    role: "Chef de projet · équipe de 4",
    summary:
      "Un robot mobile qui guide patients et visiteurs vers 8 services d'un hôpital simulé de 24 × 24 m. Il cartographie avec le SLAM, planifie et évite les obstacles avec Nav2, et se pilote depuis une API REST, une interface web ou une application Android.",
    highlights: [
      "Monde Gazebo hospitalier sur mesure, LiDAR 360° et TurtleBot3",
      "Cartographie en ligne (SLAM Toolbox) puis navigation Nav2 avec costmaps et comportements de récupération",
      "API Flask qui fait le pont avec ROS 2 (rclpy) : commande manuelle, envoi vers une destination, télémétrie",
      "Interfaces web et Android avec mode utilisateur et mode administrateur",
    ],
    stack: ["ROS 2 Humble", "Nav2", "SLAM Toolbox", "Gazebo 11", "RViz2", "Flask", "Python", "Android"],
    metrics: [
      { value: "8", label: "destinations" },
      { value: "4", label: "membres" },
      { value: "8 sem.", label: "de développement" },
    ],
    repo: "https://github.com/lacinasidibe114-sudo/hospibot",
    accent: "#34d399",
  },
  {
    id: "fleet",
    title: "ROS 2 Fleet Lab",
    subtitle: "Communication ROS 2 et gestion de flotte multi-robots",
    period: "Déc. 2025",
    role: "Projet personnel",
    summary:
      "Un espace de travail ROS 2 de 10 paquets qui va des bases (publishers, services, paramètres) jusqu'à un système de flotte : robots simulés de types différents, surveillance, tableau de bord et arrêt d'urgence.",
    highlights: [
      "Interfaces sur mesure : RobotStatus, FleetCommand, AssignTask et GetFleetStatus",
      "Serveur d'action « recharge batterie » en trois variantes : préemption, rejet et file d'attente",
      "Robots éclaireur, transporteur et nettoyeur configurés en YAML (profils développement, production et basse consommation)",
      "Tableau de bord de santé de la flotte et service d'arrêt d'urgence",
    ],
    stack: ["ROS 2", "rclpy", "Actions", "Services", "Launch", "YAML", "Python"],
    metrics: [
      { value: "10", label: "paquets ROS 2" },
      { value: "4", label: "interfaces custom" },
      { value: "3", label: "types de robots" },
    ],
    repo: "https://github.com/Vantablack04/ros2_lab_fortune",
    accent: "#22d3ee",
  },
  {
    id: "bumperbot",
    title: "Bumperbot",
    subtitle: "Robot différentiel, du modèle aux roues",
    period: "Nov. 2026",
    role: "Formation approfondie",
    summary:
      "Construction pas à pas d'un robot mobile à entraînement différentiel : description URDF/Xacro avec maillages, simulation Gazebo, ros2_control, contrôleur cinématique et téléopération à la manette.",
    highlights: [
      "Modèle URDF/Xacro avec maillages STL, IMU et roues folles",
      "Intégration ros2_control et Gazebo",
      "Contrôleur cinématique : passage de (v, ω) aux vitesses des roues par le modèle différentiel",
      "Exemples en Python et en C++, téléopération au joystick",
    ],
    stack: ["ROS 2", "URDF / Xacro", "ros2_control", "Gazebo", "C++", "Python", "NumPy"],
    metrics: [
      { value: "2", label: "langages (Py / C++)" },
      { value: "7", label: "maillages STL" },
      { value: "v, ω", label: "→ roues" },
    ],
    repo: "https://github.com/Vantablack04/training_udemy",
    accent: "#f472b6",
  },
];

export const pso = {
  repo: "https://github.com/Vantablack04/fuzzy-pso-person-following",
  report: "https://github.com/Vantablack04/fuzzy-pso-person-following/blob/main/docs/Rapport_de_stage_LMSD.pdf",
  video: "", // ex. "videos/suivi-personne.mp4"
  // Coûts par scénario (pso_best_params.json, approche mixte)
  scenarios: [
    { name: "Aller-retour", before: 22.4566, after: 1.2472, validation: false },
    { name: "Traversée latérale", before: 40.0962, after: 1.3361, validation: false },
    { name: "Virage en L", before: 4.0778, after: 1.5602, validation: false },
    { name: "Zigzag", before: 5.063, after: 1.8156, validation: false },
    { name: "Diagonale", before: 3.0006, after: 1.1798, validation: true },
    { name: "Traversée inverse", before: 50.5412, after: 1.2769, validation: true },
  ],
  figures: [
    { src: "projects/pso/architecture.webp", w: 1600, h: 754, title: "Architecture du système", caption: "Perception monoculaire → commande floue → action, avec l'optimisation PSO hors ligne." },
    { src: "projects/pso/trajectoires_mixte.webp", w: 1440, h: 1890, title: "Trajectoires avant / après PSO", caption: "Sur la traversée latérale, le contrôleur d'origine perd la cible ; le contrôleur optimisé la suit." },
    { src: "projects/pso/convergence_mixte.webp", w: 960, h: 540, title: "Convergence de l'essaim", caption: "Coût final de 1,490, soit −92 % par rapport au contrôleur réglé à la main." },
    { src: "projects/pso/surfaces_mixte.webp", w: 1500, h: 1110, title: "Surfaces de commande", caption: "Vitesse et rotation avant et après optimisation : des transitions plus franches et recentrées." },
    { src: "projects/pso/mfs_mixte.webp", w: 1500, h: 1575, title: "Fonctions d'appartenance", caption: "Les 15 nœuds recalés par le PSO. La base de 25 règles reste intacte." },
    { src: "projects/pso/simulation_mixte.webp", w: 1500, h: 2340, title: "Simulation en boucle fermée", caption: "Distance, angle et commandes au cours du temps sur les 6 scénarios." },
    { src: "projects/pso/convergence_trapeze.webp", w: 960, h: 540, title: "Convergence (trapézoïdale)", caption: "Approche entièrement trapézoïdale : −87 %, de 9 à 12 % moins bonne que l'approche mixte." },
    { src: "projects/pso/mfs_trapeze.webp", w: 1500, h: 1575, title: "Fonctions d'appartenance (trapézoïdale)", caption: "L'optimiseur réduit les plateaux vers des triangles, ce qui justifie l'approche mixte." },
  ],
};

export interface SkillGroup {
  title: string;
  icon: "bot" | "brain" | "eye" | "code" | "globe" | "wrench";
  items: { name: string; usedIn: string[] }[];
}

export const skills: SkillGroup[] = [
  {
    title: "Robotique & ROS 2",
    icon: "bot",
    items: [
      { name: "ROS 2 Humble (rclpy, rclcpp)", usedIn: ["HospiBot", "Fleet Lab", "Bumperbot"] },
      { name: "Nav2 · planification et costmaps", usedIn: ["HospiBot"] },
      { name: "SLAM Toolbox", usedIn: ["HospiBot"] },
      { name: "Gazebo · RViz2", usedIn: ["HospiBot", "Bumperbot"] },
      { name: "URDF / Xacro · TF2", usedIn: ["Bumperbot", "HospiBot"] },
      { name: "ros2_control", usedIn: ["Bumperbot"] },
    ],
  },
  {
    title: "Commande & optimisation",
    icon: "brain",
    items: [
      { name: "Logique floue (Mamdani)", usedIn: ["Stage LMSD", "Projet EIDIA"] },
      { name: "Optimisation par essaim particulaire", usedIn: ["Stage LMSD"] },
      { name: "Simulation en boucle fermée", usedIn: ["Stage LMSD"] },
      { name: "Cinématique différentielle", usedIn: ["Bumperbot"] },
      { name: "Méthodologie expérimentale (CRN, validation)", usedIn: ["Stage LMSD"] },
    ],
  },
  {
    title: "Vision par ordinateur",
    icon: "eye",
    items: [
      { name: "YOLOv8-pose (Ultralytics)", usedIn: ["Projet EIDIA", "Stage LMSD"] },
      { name: "Depth Anything V2", usedIn: ["Projet EIDIA", "Stage LMSD"] },
      { name: "OpenCV · modèle sténopé", usedIn: ["Stage LMSD"] },
    ],
  },
  {
    title: "Programmation",
    icon: "code",
    items: [
      { name: "Python · NumPy · scikit-fuzzy", usedIn: ["Stage LMSD", "Fleet Lab"] },
      { name: "C++", usedIn: ["Bumperbot"] },
      { name: "Flask · API REST", usedIn: ["HospiBot"] },
      { name: "HTML / JavaScript", usedIn: ["HospiBot"] },
    ],
  },
  {
    title: "Outils & méthodes",
    icon: "wrench",
    items: [
      { name: "Linux (Ubuntu) · colcon", usedIn: ["Tous les projets"] },
      { name: "Git · GitHub", usedIn: ["Tous les projets"] },
      { name: "Rédaction scientifique · LaTeX", usedIn: ["Stage LMSD"] },
      { name: "Conduite de projet en équipe", usedIn: ["HospiBot"] },
    ],
  },
];

export const marquee = [
  "ROS 2", "Nav2", "SLAM", "Gazebo", "RViz2", "URDF", "ros2_control", "Python", "C++",
  "PSO", "Logique floue", "YOLOv8", "Depth Anything V2", "OpenCV", "Flask", "Linux", "Git",
];
