import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { Orbit } from "./Orbit";
import { Preferences, usePreferences } from "./Preferences";
import { StarBurst } from "./StarBurst";
import { Wake } from "./Wake";
import { Welcome } from "./Welcome";

export const introduction =
  "De l’audit de vos besoins à l’installation de votre matériel, jusqu’à l’automatisation et l’IA, PicoPoix accompagne les TPE et PME de Montpellier.";

type Content = (paused: boolean) => React.ReactNode;

export function Site({
  missing = false,
  privacyPage = false,
  children,
}: {
  missing?: boolean;
  privacyPage?: boolean;
  children?: Content;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState(false);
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
      id="top"
      className={privacyPage ? "site policy-page" : "site"}
      data-simple={settings.simple}
      data-spacing={settings.spacing}
      data-underline={settings.underline}
      data-contrast={settings.contrast || preferences.system.contrast}
      style={{ "--zoom": settings.size / 100 } as React.CSSProperties}
    >
      {missing && <title>Page introuvable — PicoPoix</title>}
      {!children && !missing && <Welcome />}
      {!children &&
        !missing &&
        !paused &&
        !panel &&
        !settings.contrast &&
        !preferences.system.contrast && <Wake />}
      <a className="skip" href="#contenu">
        Aller au contenu principal
      </a>
      <div className="hero" data-paused={paused}>
        <header>
          <Link to="/" className="logo" aria-label="Accueil PicoPoix">
            <svg viewBox="0 -25 2200 954" aria-hidden="true">
              <defs>
                <image id="picopoix-logo" href="/picopoix-pousse.png" width="2200" height="904" />
                <clipPath id="logo-text">
                  <path d="M0 0H1440V310L1640 360V445H1820V360H2200V904H0Z" />
                </clipPath>
                <clipPath id="logo-leaves">
                  <path d="M1440 0H2200V360H1820V445H1640V360L1440 310Z" />
                </clipPath>
              </defs>
              <use href="#picopoix-logo" clipPath="url(#logo-text)" />
              <use className="sprout" href="#picopoix-logo" clipPath="url(#logo-leaves)" />
            </svg>
          </Link>
          {privacyPage ? (
            <Link className="back-home" to="/">
              ← Retour à l&rsquo;accueil
            </Link>
          ) : (
            <nav aria-label="Navigation principale">
              <Link to="/" activeOptions={{ exact: true, includeSearch: false }}>
                Accueil
              </Link>
              <Link to="/solutions" activeOptions={{ includeSearch: false }}>
                Solutions
              </Link>
              <Link to="/a-propos">Les coulisses</Link>
              <Link to="/contact" search={{}} activeOptions={{ includeSearch: false }}>
                Contact
              </Link>
            </nav>
          )}
          <button
            type="button"
            className="cta access"
            aria-haspopup="dialog"
            aria-label="Accessibilité"
            title="Accessibilité"
            onClick={() => setPanel(true)}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="4" r="2.5" fill="currentColor" />
              <path
                d="M3 7l9 2 9-2M12 9v5m-4 7 4-7 4 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </header>

        <main
          className={privacyPage ? "policy" : children ? "solutions" : undefined}
          id="contenu"
          tabIndex={-1}
        >
          {children ? (
            children(paused)
          ) : missing ? (
            <>
              <h1>Page introuvable</h1>
              <Link to="/" className="cta project">
                Retour à l’accueil
              </Link>
            </>
          ) : (
            <>
              <div className="pitch">
                <h1>
                  Vos solutions <br />
                  <em>digitales,</em>
                </h1>
                <p className="intro">{introduction}</p>
                <Link className="cta project" to="/contact" search={{}}>
                  Parlons de votre projet ↗
                </Link>
              </div>
              <Orbit paused={paused} />
            </>
          )}
        </main>
      </div>

      <dialog
        ref={dialog}
        closedby="any"
        aria-labelledby="panel-title"
        onClose={() => setPanel(false)}
      >
        <h2 id="panel-title">Accessibilité</h2>
        <form method="dialog">
          <button className="close" type="submit" aria-label="Fermer">
            ×
          </button>
        </form>
        {panel && <Preferences {...preferences} />}
      </dialog>
      <footer>
        {privacyPage ? (
          <>
            <span>© PicoPoix</span>
            <BackToTop />
          </>
        ) : (
          <PrivacyLink paused={paused} />
        )}
      </footer>
    </div>
  );
}

function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () =>
      setVisible(document.documentElement.scrollHeight - window.innerHeight > 64);
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return visible ? <a href="#top">Haut de page ↑</a> : null;
}

function PrivacyLink({ paused }: { paused: boolean }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"idle" | "loading" | "playing">("idle");

  useEffect(() => {
    if (phase === "idle") return;
    const timer = window.setTimeout(
      () => void navigate({ to: "/confidentialite" }),
      paused ? 0 : phase === "playing" ? 1000 : 1500,
    );
    return () => window.clearTimeout(timer);
  }, [phase, paused, navigate]);

  return (
    <>
      <Link
        to="/confidentialite"
        className="privacy"
        onClick={(event) => {
          if (
            paused ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.altKey ||
            event.shiftKey
          )
            return;
          event.preventDefault();
          if (phase === "idle") setPhase("loading");
        }}
      >
        Confidentialité
      </Link>
      {phase !== "idle" && !paused && (
        <div className="judge-transition" aria-hidden="true">
          <img
            src="/mascottes/juge.webp"
            alt=""
            onLoad={() => setPhase("playing")}
            onError={() => void navigate({ to: "/confidentialite" })}
          />
          {phase === "playing" && (
            <svg aria-hidden="true" viewBox="-160 -160 320 320">
              <StarBurst />
            </svg>
          )}
        </div>
      )}
    </>
  );
}
