// Contenu du portfolio : parcours, projets, compétences.
// Pour remplacer une animation par une vraie vidéo de démo : dépose le fichier
// dans /public/videos puis renseigne `video: "videos/mon-fichier.mp4"` sur le projet.

export type ProjectId = "pso" | "hospibot" | "fleet" | "bumperbot" | "pvclip";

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
    period: "2026",
    phase: "Projet universitaire",
    title: "Suivi de personne par contrôleur flou de Mamdani",
    place: "Projet de groupe · EIDIA",
    text: "Un robot qui suit une personne grâce à la logique floue : détection YOLOv8, suivi ByteTrack, fusion LiDAR 2D + caméra RGB, sous ROS 2 et MATLAB/Simulink. Le contrôleur de Mamdani 5×5 (25 règles) convertit distance et angle en vitesse et rotation, avec des réglages faits à la main.",
    bridge: "Le réglage manuel fonctionnait, sans garantie d'optimalité : c'est la question que reprend le stage.",
    tags: ["Logique floue", "YOLOv8", "ByteTrack", "Fusion LiDAR-caméra", "Simulink"],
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
    bridge: "L'optimisation est validée en simulation. Il faut maintenant faire tourner l'intelligence sur le robot lui-même : direction l'embarqué.",
    tags: ["PSO", "Simulation", "Optimisation", "Recherche"],
    project: "pso",
    accent: "amber",
  },
  {
    id: "pvclip",
    index: "05",
    period: "2026",
    phase: "IA embarquée",
    title: "PV-CLIP : un robot qui détecte les chutes",
    place: "Projet d'équipe · 3 personnes",
    text: "Détecter une chute sans aucun jeu de données de chutes : YOLO11-Pose, DeepSORT et CLIP en zero-shot, puis une décision temporelle sur 4 trames. Le modèle est optimisé avec TensorRT sur Jetson Orin Nano, et le robot s'arrête dès qu'une chute est confirmée.",
    bridge: "L'IA tourne sur la carte embarquée. Pour aller jusqu'aux moteurs, il faut maîtriser la commande des roues.",
    tags: ["Jetson Orin Nano", "TensorRT", "CLIP", "YOLO11-Pose", "ROS 2"],
    project: "pvclip",
    accent: "cyan",
  },
  {
    id: "bumperbot",
    index: "06",
    period: "Nov. 2026",
    phase: "Approfondissement",
    title: "Bumperbot : du modèle URDF à la commande des roues",
    place: "Formation · training_udemy",
    text: "Modélisation complète d'un robot différentiel (URDF/Xacro, maillages STL), simulation Gazebo, ros2_control, cinématique différentielle et téléopération à la manette.",
    bridge: "Prochaine étape : déployer le contrôleur optimisé sur un robot réel.",
    tags: ["URDF / Xacro", "ros2_control", "Gazebo", "Cinématique"],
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
    id: "pvclip",
    title: "PV-CLIP",
    subtitle: "Robot mobile de détection de chutes, en IA embarquée",
    period: "2026",
    role: "Projet d'équipe · 3 personnes",
    summary:
      "Comment détecter une chute sans disposer d'un seul exemple de chute pour l'entraînement ? En combinant l'estimation de pose, le suivi multi-personnes et un modèle vision-langage interrogé en zero-shot. Le tout tourne sur une carte embarquée et arrête le robot dès qu'une chute est confirmée.",
    highlights: [
      "Chaîne YOLO11-Pose → DeepSORT → CLIP ViT-B/32 en zero-shot, sans dataset de chutes",
      "Décideur temporel sur 4 trames pour écarter les fausses alertes",
      "Déploiement TensorRT (INT8 / FP16) sur NVIDIA Jetson Orin Nano : latence estimée < 120 ms, contre < 300 ms en FP32",
      "Arrêt du robot sur chute confirmée, via ROS 2 et Arduino",
    ],
    stack: ["Jetson Orin Nano", "TensorRT", "YOLO11-Pose", "DeepSORT", "CLIP", "PyTorch", "ROS 2", "Arduino"],
    metrics: [
      { value: "< 120 ms", label: "latence estimée" },
      { value: "0", label: "image de chute à l'entraînement" },
      { value: "4", label: "trames pour décider" },
    ],
    repo: "",
    accent: "#22d3ee",
  },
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
      "Passerelle Flask–ROS 2 de 15 endpoints REST : commande manuelle, envoi vers une destination, télémétrie",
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
      "Modèle URDF/Xacro avec maillages STL : châssis, deux roues motrices et deux billes porteuses",
      "Intégration ros2_control et Gazebo",
      "Contrôleur cinématique : passage de (v, ω) aux vitesses des roues par le modèle différentiel",
      "Exemples en Python et téléopération à la manette ; la version C++ est en préparation",
    ],
    stack: ["ROS 2", "URDF / Xacro", "ros2_control", "Gazebo", "Python", "NumPy"],
    metrics: [
      { value: "4", label: "paquets ROS 2" },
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
  icon: "bot" | "brain" | "eye" | "code" | "cpu" | "wrench";
  items: { name: string; usedIn: string[] }[];
}

export const skills: SkillGroup[] = [
  {
    title: "Robotique & ROS 2",
    icon: "bot",
    items: [
      { name: "ROS 2 Humble (rclpy, rclcpp)", usedIn: ["HospiBot", "PV-CLIP", "Fleet Lab", "Bumperbot"] },
      { name: "Nav2 · SLAM Toolbox", usedIn: ["HospiBot"] },
      { name: "Gazebo · RViz2", usedIn: ["HospiBot", "Bumperbot"] },
      { name: "Fusion LiDAR 2D + caméra", usedIn: ["Projet EIDIA"] },
      { name: "URDF / Xacro · ros2_control", usedIn: ["Bumperbot"] },
    ],
  },
  {
    title: "Systèmes embarqués",
    icon: "cpu",
    items: [
      { name: "NVIDIA Jetson Orin Nano", usedIn: ["PV-CLIP"] },
      { name: "TensorRT (INT8 / FP16)", usedIn: ["PV-CLIP"] },
      { name: "Arduino · Raspberry Pi", usedIn: ["PV-CLIP"] },
    ],
  },
  {
    title: "Vision & IA",
    icon: "eye",
    items: [
      { name: "YOLO (v8, 11-Pose) · OpenCV", usedIn: ["PV-CLIP", "Projet EIDIA", "Stage LMSD"] },
      { name: "Suivi multi-objets : DeepSORT, ByteTrack", usedIn: ["PV-CLIP", "Projet EIDIA"] },
      { name: "CLIP en zero-shot · PyTorch", usedIn: ["PV-CLIP"] },
      { name: "Depth Anything V2", usedIn: ["Stage LMSD"] },
    ],
  },
  {
    title: "Commande & optimisation",
    icon: "brain",
    items: [
      { name: "Logique floue (Mamdani)", usedIn: ["Stage LMSD", "Projet EIDIA"] },
      { name: "Optimisation par essaim particulaire", usedIn: ["Stage LMSD"] },
      { name: "PID · cinématique différentielle", usedIn: ["Bumperbot"] },
      { name: "Simulation et validation par scénarios", usedIn: ["Stage LMSD"] },
    ],
  },
  {
    title: "Programmation & outils",
    icon: "code",
    items: [
      { name: "Python · C / C++", usedIn: ["Tous les projets"] },
      { name: "MATLAB / Simulink", usedIn: ["Projet EIDIA"] },
      { name: "Flask · API REST", usedIn: ["HospiBot"] },
      { name: "Linux · Git · LaTeX", usedIn: ["Tous les projets"] },
    ],
  },
];

export const marquee = [
  "ROS 2", "Nav2", "SLAM", "Gazebo", "Jetson Orin Nano", "TensorRT", "Python", "C++", "PSO",
  "Logique floue", "YOLO", "CLIP", "DeepSORT", "OpenCV", "PyTorch", "MATLAB / Simulink", "Arduino", "Flask",
];

// ─────────────────────────────────────────────────────────────
//  Distinctions et formations en ligne
// ─────────────────────────────────────────────────────────────

export const award = {
  title: "Meilleur étudiant congolais en sciences & techniques",
  certificate: "Certificat d'excellence académique",
  org: "UESCOM · Union des Étudiants & Stagiaires Congolais au Maroc",
  event: "UESCOM Mwana Mboka · Honoris Day, UMB Édition 3",
  patron: "Think Tank RDC Stratégie Maroc",
  venue: "Hôtel Ibis, Rabat",
  place: "Rabat",
  date: "12 décembre 2026",
  average: 17.77,
  /** Année académique prise en compte et seuil d'éligibilité. */
  academicYear: "2025-2026",
  threshold: 14,
  context: "2e année du cycle ingénieur Robotique & Cobotique, Université Euro-Méditerranéenne de Fès",
  quote:
    "Pour son parcours académique remarquable, son sérieux et sa persévérance, qui font honneur à la communauté estudiantine congolaise au Maroc.",
  trophy: "Prix décerné à NGOMA Fortune pour honorer la rigueur et la discipline académique dont il a fait preuve.",
  image: "awards/excellence-uescom-2026.webp",
  imageSize: { w: 1254, h: 904 },
  /** La cérémonie en images, dans l'ordre chronologique. */
  gallery: [
    {
      src: "awards/honoris-day-cadre.webp",
      w: 1280,
      h: 853,
      time: "17 h 00",
      title: "Le cadre",
      caption: "Honoris Day, 3e édition, sous le patronage du Think Tank RDC Stratégie Maroc.",
      credit: "AL & MBT Photographie",
    },
    {
      src: "awards/honoris-day-trophee.webp",
      w: 660,
      h: 880,
      time: "La remise",
      title: "Le trophée",
      caption: "« Pour honorer la rigueur et la discipline académique dont il a fait preuve. »",
    },
    {
      src: "awards/honoris-day-portrait.webp",
      w: 900,
      h: 1080,
      time: "Après",
      title: "Le souvenir",
      caption: "Trophée et certificat en main, à l'issue de la cérémonie.",
    },
  ],
};

export type Course = {
  title: string;
  /** Sous-titre court affiché en gros (module ou thème). */
  short: string;
  instructors: string;
  /** Avancement en %, 0 = inscrit, pas encore commencé. */
  progress: number;
  /** Lien vers le certificat une fois obtenu (vide en attendant). */
  certificate: string;
  topics: string[];
  related?: { label: string; target: string };
};

/** Parcours « Self Driving and ROS 2 – Learn by Doing! » (4 modules, dans l'ordre). */
export const selfDrivingTrack: Course[] = [
  {
    title: "Self Driving and ROS 2 – Learn by Doing! Odometry & Control",
    short: "Odometry & Control",
    instructors: "Antonio Brandi",
    progress: 44,
    certificate: "",
    topics: ["Odométrie", "Commande"],
    related: { label: "Bumperbot", target: "project-bumperbot" },
  },
  {
    title: "Self Driving and ROS 2 – Learn by Doing! Perception & Vision",
    short: "Perception & Vision",
    instructors: "Antonio Brandi",
    progress: 0,
    certificate: "",
    topics: ["Perception", "Vision"],
  },
  {
    title: "Self Driving and ROS 2 – Learn by Doing! Map & Localization",
    short: "Map & Localization",
    instructors: "Antonio Brandi",
    progress: 0,
    certificate: "",
    topics: ["Cartographie", "Localisation"],
  },
  {
    title: "Self Driving and ROS 2 – Learn by Doing! Plan & Navigation",
    short: "Plan & Navigation",
    instructors: "Antonio Brandi",
    progress: 0,
    certificate: "",
    topics: ["Planification", "Navigation"],
  },
];

export const otherCourses: (Course & { icon: "terminal" | "layers" | "arm" })[] = [
  {
    title: "Computer Science & Robotics – Learn by Doing! Linux to ROS 2",
    short: "De Linux à ROS 2",
    instructors: "Antonio Brandi, Jonathan Cacace",
    progress: 0,
    certificate: "",
    topics: ["Linux", "ROS 2"],
    icon: "terminal",
  },
  {
    title: "ROS 2 Jazzy: Complete Robotics Developer Course",
    short: "ROS 2 Jazzy",
    instructors: "Mohit Tripathi",
    progress: 0,
    certificate: "",
    topics: ["ROS 2 Jazzy", "Développement robotique"],
    icon: "layers",
  },
  {
    title: "Robotics and ROS 2 – Learn by Doing! Manipulators",
    short: "Manipulateurs",
    instructors: "Antonio Brandi",
    progress: 0,
    certificate: "",
    topics: ["Bras robotiques", "ROS 2"],
    icon: "arm",
  },
];
