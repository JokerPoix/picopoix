export const catalog = {
  audit: { id: "audit", title: "Audit & conseil informatique" },
  materiel: { id: "materiel", title: "Matériel & maintenance" },
  developpement: { id: "developpement", title: "Développement web & logiciel" },
  automatisation: { id: "automatisation", title: "IA & automatisation" },
  infrastructure: { id: "infrastructure", title: "Infrastructure & cloud" },
  securite: { id: "securite", title: "Sécurité & sauvegardes" },
} as const;

export const contactReasons = [
  ...Object.values(catalog),
  { id: "donnees", title: "Mes données chez PicoPoix" },
  { id: "autre", title: "Autre demande" },
] as const;
