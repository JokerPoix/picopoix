import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AnalyticsConsent } from "../components/AnalyticsConsent";
import { Orbit } from "../components/Orbit";
import { Welcome, welcomeScript } from "../components/Welcome";

const introduction =
  "De l’audit de vos besoins à l’installation de votre matériel, jusqu’à l’automatisation et l’IA, j’accompagne les TPE et PME de Montpellier.";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ name: "description", content: introduction }] }),
  scripts: () => [{ children: welcomeScript }],
  component: Home,
});

type Panel = "Services" | "Le studio" | "Votre projet";

function Home() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [paused, setPaused] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (panel) dialog.current?.showModal();
  }, [panel]);

  return (
    <>
      <main>
        <div className="hero" data-paused={paused}>
          <header>
            <Link to="/" className="logo" aria-label="Accueil PicoPoix">
              <svg viewBox="55 12 1680 728" aria-hidden="true">
                <path
                  className="sprout"
                  fill="#ffbd06"
                  d="M1378 396C1381 321 1358 299 1294 277C1160 233 1234 114 1330 171Q1381 201 1396 278C1440 106 1569 76 1617 124C1658 166 1596 217 1536 235C1455 259 1413 306 1404 396Z"
                />
                <g fill="#fff" fillRule="evenodd">
                  <path d="M164 390C99 459 34 395 116 320C198 246 397 224 419 341C443 468 338 580 219 570Q214 604 222 657C233 733 126 745 111 679Q89 607 164 390ZM268 349Q246 429 237 495C311 491 357 321 268 349Z" />
                  <path d="M433 344C456 269 558 296 526 369C500 430 415 409 433 344ZM425 443C443 398 522 405 497 466Q447 581 467 586C527 607 429 699 387 642Q353 603 425 443Z" />
                  <path d="M623 458C630 540 753 449 646 387C541 339 431 574 521 637C598 691 712 588 664 537C632 505 603 586 578 559C558 537 614 423 623 458Z" />
                  <path d="M800 378C923 379 888 650 746 647C621 645 668 378 800 378ZM791 447C764 445 734 554 763 559C796 565 825 448 791 447Z" />
                  <path d="M903 369C822 403 820 265 993 265C1246 265 1123 549 959 538L955 605C952 663 854 671 863 599Q875 494 903 369ZM992 347L970 464C1038 457 1069 326 992 347Z" />
                  <path d="M1227 379C1375 380 1307 659 1166 654C1012 649 1101 377 1227 379ZM1220 450C1189 444 1151 561 1182 565C1215 570 1257 456 1220 450Z" />
                  <path d="M1341 459C1291 412 1402 348 1431 408C1452 447 1380 564 1403 577C1445 599 1366 685 1320 643C1285 610 1310 550 1341 459Z" />
                  <path d="M1510 499L1472 435C1440 372 1530 336 1557 400L1578 443L1636 381C1684 334 1739 394 1691 431L1614 504Q1638 561 1668 549C1747 519 1719 654 1637 658Q1581 661 1549 568L1504 631C1458 685 1387 638 1436 578Z" />
                </g>
              </svg>
            </Link>
            <nav aria-label="Navigation principale">
              <button type="button" onClick={() => setPanel("Services")}>
                Services
              </button>
              <button type="button" onClick={() => setPanel("Le studio")}>
                Studio
              </button>
              <button type="button" className="cta" onClick={() => setPanel("Votre projet")}>
                Contact ↗
              </button>
            </nav>
          </header>

          <h1>
            Vos solutions <br />
            <em>digitales,</em>
          </h1>
          <Orbit paused={paused} />
          <p className="intro">{introduction}</p>
          <button type="button" className="cta project" onClick={() => setPanel("Votre projet")}>
            Parlons de votre projet ↗
          </button>
          <button
            type="button"
            className="pause"
            aria-label={paused ? "Reprendre les animations" : "Mettre en pause les animations"}
            onClick={() => setPaused(!paused)}
          >
            <svg
              aria-hidden="true"
              width="1em"
              height="1em"
              viewBox="0 0 12 12"
              fill="currentColor"
            >
              <path d={paused ? "M2 0L12 6L2 12Z" : "M2 0H4V12H2Z M8 0H10V12H8Z"} />
            </svg>
          </button>
        </div>
      </main>
      <Welcome />

      <dialog ref={dialog} aria-labelledby="panel-title" onClose={() => setPanel(null)}>
        <h2 id="panel-title">{panel}</h2>
        <form method="dialog">
          <button type="submit" aria-label="Fermer">
            ×
          </button>
        </form>
        {panel === "Services" && (
          <>
            <p>
              <strong>Développement web</strong>
              <br />
              Un site pour présenter votre activité ou un outil métier adapté à votre équipe.
            </p>
            <p>
              <strong>Automatisation</strong>
              <br />
              Classer vos pièces jointes, relier vos logiciels et éviter les doubles saisies.
            </p>
            <p>
              <strong>Intelligence artificielle</strong>
              <br />
              Retrouver une information dans vos documents et préparer des réponses à valider.
            </p>
          </>
        )}
        {panel === "Le studio" && (
          <>
            <p>
              Je suis Raphaël Hauteville, développeur full-stack à Montpellier et fondateur de
              PicoPoix.
            </p>
            <p>
              Je pars d’une tâche qui vous prend trop de temps. Ensemble, on teste une première
              solution avec les personnes qui l’utiliseront.
            </p>
          </>
        )}
        <div hidden={panel !== "Votre projet"}>
          <ProjectBrief />
        </div>
      </dialog>
      <footer>
        <AnalyticsConsent />
      </footer>
    </>
  );
}

function ProjectBrief() {
  const [brief, setBrief] = useState("");

  return (
    <>
      <label htmlFor="brief">Qu’aimeriez-vous simplifier ?</label>
      <textarea
        id="brief"
        rows={4}
        placeholder="Aujourd’hui, mon équipe passe du temps à…"
        value={brief}
        onChange={(event) => setBrief(event.target.value)}
      />
      <a
        className="cta"
        href={`mailto:?subject=Projet%20PicoPoix&body=${encodeURIComponent(brief)}`}
      >
        Préparer un e-mail ↗
      </a>
      <p>Vous pourrez ajouter le destinataire dans votre messagerie.</p>
    </>
  );
}
