import { createFileRoute } from "@tanstack/react-router";
import { Site } from "../components/Site";
import { Solutions } from "../components/Solutions";
import { services } from "../solutions";
import stylesheet from "../solutions.css?url";

const title = "Solutions informatiques pour PME à Montpellier | PicoPoix";
const description =
  "Audit informatique, maintenance, développement web, automatisation et IA pour les PME et indépendants à Montpellier. Découvrez les solutions PicoPoix.";
const url = "https://picopoix.fr/solutions";

export const Route = createFileRoute("/solutions")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { property: "og:locale", content: "fr_FR" },
    ],
    links: [
      { rel: "canonical", href: url },
      { rel: "stylesheet", href: stylesheet },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Les solutions PicoPoix",
          itemListElement: services.map(({ title, id }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: title,
            url: `${url}#${id}`,
          })),
        }),
      },
    ],
  }),
  component: () => (
    <Site>{(paused, contact) => <Solutions paused={paused} contact={contact} />}</Site>
  ),
});
