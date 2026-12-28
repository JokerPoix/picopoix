export const services = [
  {
    id: "audit",
    contact: "Parlons de votre audit",
    title: "Audit & conseil informatique",
    headline: "Comprendre avant d’investir.",
    description:
      "Identifions ensemble vos besoins, les limites de vos équipements et les dépenses que vous pourriez éviter.",
    example:
      "Avant de renouveler un parc, nous comparons le coût des mises à niveau à celui du remplacement. Vous savez quels achats prévoir en premier.",
    details: [
      "Audit des besoins informatiques.",
      "Inventaire du matériel et des logiciels.",
      "Analyse des usages professionnels.",
      "Diagnostic des performances.",
      "Analyse des abonnements et licences.",
      "Identification des coûts évitables.",
      "Comparaison entre optimisation et remplacement.",
      "Plan de modernisation personnalisé.",
      "Priorisation des investissements.",
    ],
  },
  {
    id: "materiel",
    contact: "Parlons de votre matériel",
    title: "Matériel & maintenance",
    headline: "Donnez une seconde vie à votre informatique.",
    description:
      "Des équipements adaptés et entretenus pour travailler dans de bonnes conditions au quotidien.",
    example:
      "Un poste ralentit votre équipe ? Nous vérifions son état, puis nous préparons la remise en service et la reprise de vos fichiers pour limiter les interruptions.",
    details: [
      "Conseil à l’achat de matériel informatique.",
      "Sélection d’équipements neufs ou reconditionnés.",
      "Installation et configuration des postes.",
      "Optimisation des ordinateurs existants.",
      "Amélioration des performances.",
      "Migration et installation des logiciels.",
      "Diagnostic et dépannage.",
      "Maintenance préventive.",
      "Gestion et supervision du parc informatique.",
      "Assistance sur site et à distance.",
    ],
  },
  {
    id: "developpement",
    contact: "Parlons de votre application",
    title: "Développement web & logiciel",
    headline: "Des outils conçus autour de votre métier.",
    description:
      "De votre présence en ligne à vos applications internes, PicoPoix développe des solutions adaptées à votre activité.",
    example:
      "Pour un cabinet, un espace client peut réunir les demandes et les pièces à fournir. Chacun retrouve le fil du dossier sans fouiller dans ses e-mails.",
    details: [
      "Création et refonte de sites vitrines.",
      "Développement d’applications métier.",
      "Création de tableaux de bord.",
      "Espaces clients.",
      "Outils de gestion personnalisés.",
      "API et intégration de logiciels.",
      "Optimisation des performances.",
      "Référencement technique.",
      "Accessibilité numérique.",
      "Maintenance et évolution des applications.",
    ],
  },
  {
    id: "automatisation",
    contact: "Parlons de vos processus",
    title: "IA & automatisation",
    headline: "Moins de tâches répétitives, plus de temps pour votre métier.",
    description:
      "Identifions les tâches qui peuvent être automatisées pour simplifier votre quotidien.",
    example:
      "Nous pouvons relier votre boîte de réception à votre outil de gestion pour préclasser les factures. Vous gardez la main sur leur validation.",
    details: [
      "Analyse des processus métier.",
      "Automatisation des tâches répétitives.",
      "Classement de documents et d’e-mails.",
      "Traitement de pièces jointes.",
      "Génération de documents.",
      "Connexion entre différents logiciels.",
      "Intégration de solutions d’intelligence artificielle.",
      "Étude de solutions IA locales.",
      "Accompagnement et formation des utilisateurs.",
      "Prise en compte de la confidentialité des données.",
    ],
  },
  {
    id: "infrastructure",
    contact: "Parlons de votre infrastructure",
    title: "Infrastructure & cloud",
    headline: "Des fondations solides pour votre activité.",
    description:
      "Organisez vos outils, vos fichiers et vos ressources informatiques pour faciliter le travail de vos équipes.",
    example:
      "Si vos équipes travaillent sur plusieurs sites, nous pouvons organiser un accès commun aux dossiers pour que chacun dispose de la bonne version.",
    details: [
      "Installation et configuration de serveurs.",
      "Hébergement et déploiement d’applications.",
      "Réseaux locaux et Wi-Fi.",
      "Centralisation des fichiers.",
      "Solutions NAS.",
      "Solutions cloud.",
      "Accès à distance et VPN.",
      "Messagerie professionnelle.",
      "Gestion des comptes utilisateurs.",
      "Administration Linux et Windows.",
    ],
  },
  {
    id: "securite",
    contact: "Parlons de vos sauvegardes",
    title: "Sécurité & sauvegardes",
    headline: "Anticiper les incidents pour mieux protéger votre activité.",
    description:
      "Mettons en place des mesures de protection adaptées à votre organisation et à vos données.",
    example:
      "Nous simulons la perte d’un dossier et testons sa récupération. Vous disposez ainsi d’une procédure concrète à suivre en cas d’incident.",
    details: [
      "Évaluation des pratiques de sécurité.",
      "Gestion des comptes et des droits d’accès.",
      "Authentification multifacteur.",
      "Gestion sécurisée des mots de passe.",
      "Politique de mises à jour.",
      "Stratégie de sauvegarde.",
      "Vérification des restaurations.",
      "Protection des postes de travail.",
      "Sensibilisation des collaborateurs.",
      "Accompagnement aux bonnes pratiques numériques.",
    ],
  },
] as const;
export type Service = (typeof services)[number];

export const problems = [
  {
    id: "lenteur",
    question: "Nos ordinateurs sont de plus en plus lents.",
    answer:
      "Un diagnostic permet de déterminer si une optimisation, une évolution matérielle ou un remplacement est pertinent.",
    service: "materiel",
  },
  {
    id: "couts",
    question: "Nous dépensons trop en informatique.",
    answer:
      "L’analyse de votre matériel, de vos licences et de vos abonnements permet d’identifier les investissements utiles et les dépenses évitables.",
    service: "audit",
  },
  {
    id: "repetition",
    question: "Nous perdons du temps avec des tâches répétitives.",
    answer:
      "Certaines opérations de classement, de saisie et de traitement documentaire peuvent être automatisées.",
    service: "automatisation",
  },
  {
    id: "outils",
    question: "Nos outils ne sont pas adaptés à notre activité.",
    answer:
      "Un outil métier personnalisé peut simplifier vos processus et améliorer la circulation de l’information.",
    service: "developpement",
  },
  {
    id: "modernisation",
    question: "Nous souhaitons moderniser notre entreprise.",
    answer:
      "Un état des lieux et une feuille de route permettent de faire évoluer votre informatique progressivement.",
    service: "audit",
  },
  {
    id: "perte",
    question: "Nous craignons de perdre nos données.",
    answer:
      "Une stratégie de sauvegarde accompagnée de tests de restauration permet de mieux anticiper les incidents.",
    service: "securite",
  },
  {
    id: "visibilite",
    question: "Nous souhaitons améliorer notre visibilité sur Internet.",
    answer:
      "Un site professionnel, rapide et adapté à vos clients constitue une base pour développer votre présence en ligne.",
    service: "developpement",
  },
] as const satisfies readonly {
  id: string;
  question: string;
  answer: string;
  service: Service["id"];
}[];
export const steps = [
  {
    title: "Comprendre",
    image: "/mascottes/01-comprendre.webp",
    body: "Nous prenons le temps de comprendre votre activité, vos habitudes de travail et vos difficultés.",
  },
  {
    title: "Analyser",
    image: "/mascottes/02-analyser.webp",
    body: "Nous identifions les points d’amélioration et les solutions compatibles avec votre environnement.",
  },
  {
    title: "Proposer",
    image: "/mascottes/03-proposer.webp",
    body: "Nous vous présentons nos recommandations par ordre de priorité, en tenant compte de votre budget.",
  },
  {
    title: "Mettre en place",
    image: "/mascottes/04-mettre-en-place.webp",
    body: "Nous installons, développons ou configurons les solutions retenues en limitant les perturbations de votre activité.",
  },
  {
    title: "Accompagner",
    image: "/mascottes/04-mettre-en-place.webp",
    body: "Nous vous accompagnons dans la prise en main, la maintenance et l’évolution de vos outils.",
  },
];
