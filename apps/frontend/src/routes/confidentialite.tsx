import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Site } from "../components/Site";
import { ReactiveMascot } from "../components/WinkingHead";
import styles from "../confidentialite.css?url";

export const Route = createFileRoute("/confidentialite")({
  head: () => ({
    meta: [
      { title: "Confidentialité | PicoPoix" },
      {
        name: "description",
        content:
          "Navigation, formulaire de contact, préférences et droits sur vos données chez PicoPoix.",
      },
    ],
    links: [
      { rel: "canonical", href: "https://picopoix.fr/confidentialite" },
      { rel: "stylesheet", href: styles },
    ],
  }),
  component: Confidentialite,
});

const contactLink = (
  <Link to="/contact" search={{ service: "donnees" }}>
    contact@picopoix.fr
  </Link>
);

const sections = [
  {
    title: "Quand vous naviguez",
    icon: "M3 3v18h18M8 16v-5m5 5V5m5 11V8",
    text: "PicoPoix compte les vues de l’accueil et certains clics sur la page Solutions pour savoir quelles prestations vous intéressent.",
    detail:
      "Ces statistiques sont envoyées à Umami sans cookie ni identifiant visiteur. Umami ne reçoit pas votre adresse IP.",
  },
  {
    title: "Quand vous nous écrivez",
    icon: "M3 4h18v16H3z M3 5l9 8 9-8",
    text: (
      <>
        Le formulaire envoie votre message et vos coordonnées à {contactLink} via OVHcloud. Nous les
        utilisons pour vous répondre.
      </>
    ),
    detail: "Ces informations ne sont pas transmises à Umami.",
  },
  {
    title: "Vos préférences sur ce site",
    icon: "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
    text: "Vos réglages d’accessibilité et d’animation restent sur votre appareil.",
    detail:
      "Pour que vos visites ne soient pas comptées, activez Global Privacy Control ou Do Not Track dans votre navigateur, si cette option est disponible.",
  },
  {
    title: "Comment exercer vos droits ?",
    icon: "M12 2l9 4v5q0 7-9 11Q3 18 3 11V6z M8 12l3 3 5-6",
    text: "Vous souhaitez consulter, corriger ou faire supprimer des données vous concernant ?",
    detail: <>Écrivez-nous à {contactLink} en précisant votre demande.</>,
  },
];

function Confidentialite() {
  const list = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);

  function toggleAll() {
    for (const item of list.current?.querySelectorAll("details") ?? []) item.open = !expanded;
  }

  return (
    <Site privacyPage>
      {(paused) => (
        <>
          <div>
            <h1>
              Vos données,
              <br />
              <em>en clair.</em>
            </h1>
            <p>
              Que se passe-t-il quand vous visitez le site ou que vous nous envoyez un message ?
            </p>
            <svg className="judge" viewBox="0 0 440 275" aria-hidden="true">
              <defs>
                <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse">
                  <circle cx="3" cy="3" r="1.3" fill="var(--cream)" />
                </pattern>
                <path
                  id="spark"
                  d="M0 -19 Q1 -2 16 0 Q1 2 0 19 Q-2 2 -16 0 Q-1 -2 0 -19"
                  fill="var(--gold)"
                />
              </defs>
              <ellipse
                cx="228"
                cy="150"
                rx="206"
                ry="58"
                fill="none"
                stroke="#827965"
                transform="rotate(-16 228 150)"
              />
              <ellipse cx="221" cy="242" rx="151" ry="17" opacity=".35" fill="url(#dots)" />
              <use href="#spark" x="77" y="106" />
              <use href="#spark" x="374" y="62" />
              <use href="#spark" transform="translate(390 195) scale(.6)" />
              <circle cx="34" cy="193" r="6" fill="var(--gold)" />
              <g transform="translate(286 57)">
                <ReactiveMascot paused={paused}>
                  <image href="/mascottes/juge.webp" x="-166" y="-57" width="200" height="258" />
                </ReactiveMascot>
              </g>
            </svg>
          </div>
          <section ref={list} aria-labelledby="policy-title">
            <div className="policy-heading">
              <h2 id="policy-title">Confidentialité</h2>
              <button type="button" onClick={toggleAll}>
                {expanded ? "Tout replier" : "Tout déplier"}
              </button>
            </div>
            {sections.map(({ title, icon, text, detail }, index) => (
              <details
                key={title}
                open={index === 0}
                onToggle={() => setExpanded(!list.current?.querySelector("details:not([open])"))}
              >
                <summary>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={icon} />
                  </svg>
                  {title}
                  <span aria-hidden="true" />
                </summary>
                <div>
                  <p>{text}</p>
                  <p>{detail}</p>
                </div>
              </details>
            ))}
            <p className="policy-question">Une question sur vos données ? {contactLink}</p>
          </section>
        </>
      )}
    </Site>
  );
}
