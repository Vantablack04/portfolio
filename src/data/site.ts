// ─────────────────────────────────────────────────────────────
//  Informations personnelles : c'est ici que tout se modifie.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: "Fortune NGOMA",
  firstName: "Fortune",
  role: "Élève-ingénieur Robotique & Cobotique",
  school: "UEMF – EIDIA",
  location: "Fès, Maroc",
  // Statut affiché dans le hero et le contact : à ajuster selon ta recherche.
  availability: "Ouvert aux opportunités · stage de fin d'études (PFE)",
  links: {
    github: "https://github.com/Vantablack04",
    linkedin: "https://linkedin.com/in/fortune-ngoma",
    // Laisse vide pour masquer le bouton e-mail (ex. "prenom.nom@domaine.com").
    email: "",
    // Chemin d'un CV dans /public (ex. "cv-fortune-ngoma.pdf") ; vide = bouton masqué.
    cv: "",
  },
};

export const navItems = [
  { id: "about", label: "Profil" },
  { id: "journey", label: "Parcours" },
  { id: "flagship", label: "Projet phare" },
  { id: "projects", label: "Projets" },
  { id: "skills", label: "Compétences" },
  { id: "contact", label: "Contact" },
] as const;
