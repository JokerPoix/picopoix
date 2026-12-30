import { createFileRoute, Link } from "@tanstack/react-router";
import { OrbitDecor } from "../components/Orbit";
import { Site } from "../components/Site";
import { WinkingHead } from "../components/WinkingHead";
import profile from "../profile.css?url";
import layout from "../solutions.css?url";

const title = "Les coulisses | Raphaël Hauteville, fondateur de PicoPoix à Montpellier";
const description =
  "Découvrez le parcours de Raphaël Hauteville, fondateur de PicoPoix, du support informatique au développement d’applications métier à Montpellier.";
const url = "https://picopoix.fr/a-propos";

export const Route = createFileRoute("/a-propos")({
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
      { rel: "stylesheet", href: layout },
      { rel: "stylesheet", href: profile },
    ],
  }),
  component: Profile,
});

function CvLink() {
  return (
    <a
      className="cta cv-link"
      href="/documents/cv-raphael-hauteville.pdf"
      download="CV-Raphael-Hauteville.pdf"
    >
      Télécharger mon CV{" "}
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        aria-hidden="true"
      >
        <path d="M12 2v13m-6-6 6 6 6-6M3 16v5h18v-5" />
      </svg>
    </a>
  );
}

function Profile() {
  return (
    <Site>
      {(paused) => (
        <>
          <section className="overview profile">
            <div>
              <div className="overview-title">
                <p className="overline">Derrière PicoPoix</p>
                <h1>
                  Les <em>coulisses</em>
                </h1>
              </div>
              <p>
                Bonjour, moi c’est Raphaël Hauteville, fondateur de PicoPoix et développeur
                full-stack à Montpellier. Chez PicoPoix, vous travaillez directement avec moi, du
                premier échange à la prise en main de vos outils.
              </p>
              <div className="choices">
                <CvLink />
                <a href="#parcours">Mon parcours ↓</a>
              </div>
            </div>
            <div className="portrait">
              <svg className="orbit" viewBox="0 0 700 600" aria-hidden="true">
                <OrbitDecor />
              </svg>
              <img src="/raphael.png" alt="Raphaël Hauteville" width="377" height="377" />
              <svg className="portrait-head" viewBox="-122 -122 244 244" aria-hidden="true">
                <WinkingHead paused={paused} />
              </svg>
            </div>
          </section>
          <section className="projects">
            <h2>
              Du dépannage au <em>développement.</em>
            </h2>
            <div className="work">
              <article className="card">
                <small>Cabinet d’avocats</small>
                <h3>Gérer les dossiers au quotidien</h3>
                <p>
                  J’ai développé une application de gestion de dossiers, installé les postes et aidé
                  les associés à prendre en main leur logiciel de relation client.
                </p>
              </article>
              <article className="card">
                <small>Téléradiologie</small>
                <h3>Faire évoluer un logiciel de santé</h3>
                <p>
                  Pendant trois ans chez Médin+, j’ai travaillé sur une application Symfony utilisée
                  en téléradiologie, de la maintenance au développement de nouvelles
                  fonctionnalités.
                </p>
              </article>
              <article className="card">
                <small>Billetterie</small>
                <h3>Passer du web au mobile</h3>
                <p>
                  Chez Vega-CE, j’ai contribué à une plateforme de billetterie sur le web et sur
                  mobile. Je gérais aussi les équipements d’affichage publicitaire.
                </p>
              </article>
            </div>
          </section>
          <section className="questions career" id="parcours" tabIndex={-1}>
            <div>
              <h2>
                Mon <em>parcours.</em>
              </h2>
              <p>
                J’ai commencé par le support informatique. Aujourd’hui encore, je commence par vous
                demander de me montrer ce qui vous bloque.
              </p>
              <div className="study">
                <h3>Formations</h3>
                <p>
                  <strong>2026</strong> · Expert en informatique et systèmes d’exploitation, niveau
                  7
                </p>
                <p>
                  <strong>2024</strong> · Concepteur développeur applicatif, niveau 6
                </p>
                <p>
                  <strong>Licence AES</strong> · Administration économique et sociale
                </p>
              </div>
              <CvLink />
            </div>
            <div className="timeline">
              <h3>Expériences professionnelles</h3>
              <details>
                <summary>
                  <small>Depuis nov. 2026</small>PicoPoix
                </summary>
                <p>
                  Fondateur et développeur full-stack. J’accompagne les TPE et PME dans la
                  modernisation de leur parc, la création de logiciels et l’automatisation de tâches
                  avec ou sans IA.
                </p>
              </details>
              <details>
                <summary>
                  <small>Sept. 2023 – sept. 2026</small>Médin+
                </summary>
                <p>
                  Développeur web et technicien informatique en alternance avec l’EPSI.
                  Développement et maintenance d’une application de santé sous Symfony.
                </p>
              </details>
              <details>
                <summary>
                  <small>Juin 2022 – mars 2023</small>Cabinet d’avocats
                </summary>
                <p>
                  Développeur web et technicien informatique à Montpellier. Application métier,
                  matériel et accompagnement des utilisateurs sur le CRM Azko.
                </p>
              </details>
              <details>
                <summary>
                  <small>Août 2021 – mai 2022</small>Vega-CE
                </summary>
                <p>
                  Développeur web et mobile à Balaruc-les-Bains. Billetterie en React et React
                  Native, Symfony, Docker et SQL.
                </p>
              </details>
              <details>
                <summary>
                  <small>Avril – août 2021</small>Synerg-in
                </summary>
                <p>
                  Développeur Symfony à Montpellier. Création d’une application de gestion de
                  chantiers pour la filière bois et encadrement de stagiaires.
                </p>
              </details>
              <details>
                <summary>
                  <small>Avril 2018 – janv. 2020</small>Computacenter
                </summary>
                <p>
                  Analyste support de premier niveau à Montpellier. Diagnostic et dépannage à
                  distance pour des utilisateurs sous Windows.
                </p>
              </details>
            </div>
          </section>
          <section className="profile-contact">
            <h2>
              Un projet à Montpellier <em>ou à distance ?</em>
            </h2>
            <Link className="cta" to="/contact" search={{}}>
              Parlons de votre projet ↗
            </Link>
          </section>
        </>
      )}
    </Site>
  );
}
