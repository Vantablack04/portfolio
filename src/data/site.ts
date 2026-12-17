// ─────────────────────────────────────────────────────────────
//  Informations personnelles : c'est ici que tout se modifie.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: "Fortune NGOMA",
  firstName: "Fortune",
  role: "Élève-ingénieur Robotique & Cobotique",
  school: "UEMF – EIDIA",
  location: "Fès, Maroc",
  origin: "Kinshasa, RD Congo",
  timezone: "Africa/Casablanca",
  // Statut affiché dans le hero et le contact.
  availability: "Disponible pour un stage PFE de 4 à 6 mois · dès février 2027",
  shortAvailability: "Stage PFE · février 2027",
  links: {
    github: "https://github.com/Vantablack04",
    linkedin: "https://www.linkedin.com/in/fortune-ngoma-292124363",
    email: "fobangoma72@gmail.com",
    phone: "+212 6 53 73 37 13",
    // CV général (généré depuis cv/cv.html avec `npm run cv`) ; vide = bouton masqué.
    cv: "cv-fortune-ngoma.pdf",
  },
  // Photo de profil : dépose l'image dans /public (ex. "photo.jpg") puis renseigne-la ici.
  photo: "fortune-ngoma.webp",
  languages: [
    { name: "Français", level: "C2", pct: 100 },
    { name: "Anglais", level: "B2", pct: 70 },
    { name: "Espagnol", level: "A2", pct: 35 },
  ],
};

export const navItems = [
  { id: "about", label: "Profil" },
  { id: "journey", label: "Parcours" },
  { id: "flagship", label: "Projet phare" },
  { id: "projects", label: "Projets" },
  { id: "skills", label: "Compétences" },
  { id: "awards", label: "Distinctions" },
  { id: "contact", label: "Contact" },
] as const;
