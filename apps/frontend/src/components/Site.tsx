import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Orbit } from "./Orbit";
import { Preferences, usePreferences } from "./Preferences";
import { Wake } from "./Wake";
import { Welcome } from "./Welcome";

export const introduction =
  "De l’audit de vos besoins à l’installation de votre matériel, jusqu’à l’automatisation et l’IA, j’accompagne les TPE et PME de Montpellier.";

type Panel = "Confidentialité" | "Accessibilité" | "Services" | "Le studio" | "Votre projet";

export function Site({ missing = false }: { missing?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const preferences = usePreferences();
  const { settings, paused } = preferences;

  useEffect(() => {
    const modal = dialog.current;
    if (!panel || !modal) return;
    modal.showModal();
    if (typeof modal.closedBy === "string") return;

    // Compatibilité avec les navigateurs sans fermeture native au clic extérieur.
    function outside(event: MouseEvent) {
      if (!modal || event.target !== modal) return false;
      const { left, right, top, bottom } = modal.getBoundingClientRect();
      return (
        event.clientX < left ||
        event.clientX > right ||
        event.clientY < top ||
        event.clientY > bottom
      );
    }
    let startedOutside = false;
    const start = (event: PointerEvent) => {
      startedOutside = outside(event);
    };
    const dismiss = (event: MouseEvent) => {
      if (startedOutside && outside(event)) modal.close();
    };
    modal.addEventListener("pointerdown", start);
    modal.addEventListener("click", dismiss);
    return () => {
      modal.removeEventListener("pointerdown", start);
      modal.removeEventListener("click", dismiss);
    };
  }, [panel]);

  return (
    <div
      className="site"
      data-simple={settings.simple}
      data-spacing={settings.spacing}
      data-underline={settings.underline}
      data-contrast={settings.contrast || preferences.system.contrast}
      style={{ "--zoom": settings.size / 100 } as React.CSSProperties}
    >
      {missing && <title>Page introuvable — PicoPoix</title>}
      {!missing && <Welcome />}
      {!missing && !paused && !panel && !settings.contrast && !preferences.system.contrast && (
        <Wake />
      )}
      <a className="skip" href="#contenu">
        Aller au contenu principal
      </a>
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
            <button type="button" aria-haspopup="dialog" onClick={() => setPanel("Services")}>
              Services
            </button>
            <button type="button" aria-haspopup="dialog" onClick={() => setPanel("Le studio")}>
              Studio
            </button>
            <button
              type="button"
              className="cta"
              aria-haspopup="dialog"
              onClick={() => setPanel("Accessibilité")}
            >
              Accessibilité
            </button>
          </nav>
        </header>

        <main id="contenu" tabIndex={-1}>
          {missing ? (
            <>
              <h1>Page introuvable</h1>
              <Link to="/" className="cta project">
                Retour à l’accueil
              </Link>
            </>
          ) : (
            <>
              <h1>
                Vos solutions <br />
                <em>digitales,</em>
              </h1>
              <Orbit paused={paused} />
              <p className="intro">{introduction}</p>
              <button
                type="button"
                className="cta project"
                aria-haspopup="dialog"
                onClick={() => setPanel("Votre projet")}
              >
                Parlons de votre projet ↗
              </button>
            </>
          )}
        </main>
      </div>

      <dialog
        ref={dialog}
        closedby="any"
        aria-labelledby="panel-title"
        onClose={() => setPanel(null)}
      >
        <h2 id="panel-title">{panel}</h2>
        <form method="dialog">
          <button className="close" type="submit" aria-label="Fermer">
            ×
          </button>
        </form>
        {panel === "Accessibilité" && <Preferences {...preferences} />}
        {panel === "Confidentialité" && (
          <>
            <p>
              PicoPoix compte les vues de l’accueil sans cookie de suivi ni identifiant. Umami ne
              reçoit pas votre adresse IP.
            </p>
            <p>Pour ne pas être compté, activez Global Privacy Control ou Do Not Track.</p>
            <p>Vos réglages d’accessibilité et d’animation restent sur votre appareil.</p>
          </>
        )}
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
        <button
          className="privacy"
          type="button"
          aria-haspopup="dialog"
          onClick={() => setPanel("Confidentialité")}
        >
          Confidentialité
        </button>
      </footer>
    </div>
  );
}

function ProjectBrief() {
  const [brief, setBrief] = useState("");

  const [error, setError] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!brief.trim() || brief.length > 1000) {
          setError(
            !brief.trim()
              ? "Décrivez votre projet en quelques mots."
              : "Réduisez votre texte à 1 000 caractères maximum.",
          );
          input.current?.focus();
          return;
        }
        window.location.href = `mailto:?subject=Projet%20PicoPoix&body=${encodeURIComponent(brief)}`;
      }}
    >
      <label htmlFor="brief">Qu’aimeriez-vous simplifier ? (obligatoire)</label>
      <p id="hint">
        1 000 caractères maximum. Vous ajouterez le destinataire dans votre messagerie.
      </p>
      <textarea
        id="brief"
        ref={input}
        rows={4}
        required
        aria-invalid={!!error}
        aria-describedby="hint error"
        placeholder="Aujourd’hui, mon équipe passe du temps à…"
        value={brief}
        onChange={(event) => {
          setBrief(event.target.value);
          setError("");
        }}
      />
      <div id="error" role="alert">
        {error}
      </div>
      <button type="submit" className="cta">
        Préparer un e-mail ↗
      </button>
    </form>
  );
}
