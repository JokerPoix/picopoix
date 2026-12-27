import { useEffect, useRef, useState } from "react";
import {
  getAnalyticsConfig,
  type Preference,
  preferenceKey,
  readPreference,
  recordVisit,
} from "../lib/analytics";

const config = getAnalyticsConfig(
  import.meta.env.VITE_UMAMI_URL,
  import.meta.env.VITE_UMAMI_WEBSITE_ID,
);

export function AnalyticsConsent() {
  const [choice, setChoice] = useState<Preference | null>();
  const [editing, setEditing] = useState(false);
  const action = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  useEffect(() => {
    if (restore.current) action.current?.focus();
    restore.current = false;
  });
  const recorded = useRef(false);

  useEffect(() => {
    if (!config) return;
    function loadChoice() {
      try {
        setChoice(readPreference(localStorage.getItem(preferenceKey)));
      } catch {
        setChoice(null);
      }
    }
    loadChoice();
    window.addEventListener("storage", loadChoice);
    return () => window.removeEventListener("storage", loadChoice);
  }, []);

  useEffect(() => {
    if (choice !== "accepted" || recorded.current) return;
    recorded.current = true;
    // Un bloqueur de contenu ou un arrêt d’Umami ne doit pas perturber le site.
    void recordVisit(config, choice, new URL(location.href), document.referrer).catch(() => {});
  }, [choice]);

  function choose(next: Preference) {
    try {
      const expires = Date.now() + 180 * 24 * 60 * 60 * 1000;
      localStorage.setItem(preferenceKey, JSON.stringify({ choice: next, expires }));
    } catch {
      // Si le stockage est bloqué, le choix reste valable pour cette page.
    }
    restore.current = true;
    setChoice(next);
    setEditing(false);
  }

  if (!config || choice === undefined) return null;
  if (choice && !editing) {
    return (
      <button
        type="button"
        ref={action}
        className="privacy"
        onClick={() => {
          restore.current = true;
          setEditing(true);
        }}
      >
        Mes choix de confidentialité
      </button>
    );
  }
  return (
    <aside className="consent" aria-label="Mesure d’audience">
      <div>
        <strong>Mesure d’audience</strong>
        <p>
          Avec votre accord, PicoPoix utilise Umami pour compter les visites et connaître leur
          provenance. Vous pouvez changer d’avis à tout moment.
        </p>
        {choice && <p>Choix actuel : {choice === "accepted" ? "accepté" : "refusé"}.</p>}
      </div>
      <div className="consent-actions">
        <button type="button" ref={action} onClick={() => choose("declined")}>
          Refuser
        </button>
        <button type="button" onClick={() => choose("accepted")}>
          Accepter
        </button>
      </div>
    </aside>
  );
}
