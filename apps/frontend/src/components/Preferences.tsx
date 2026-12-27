import { useEffect, useState } from "react";

export const preferencesKey = "picopoix.accessibility.v1";
const labels = {
  static: "Désactiver les animations",
  contrast: "Contraste renforcé",
  underline: "Souligner les liens",
  spacing: "Espacer le texte",
  simple: "Police simplifiée",
};
type Option = keyof typeof labels;
const options = Object.keys(labels) as Option[];
type Settings = { size: number } & Partial<Record<Option, boolean>>;
const defaults: Settings = { size: 100 };

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(preferencesKey) ?? "null");
    if (!saved) return defaults;
    const next = { ...defaults };
    if (Number.isInteger(saved.size) && saved.size >= 100 && saved.size <= 200)
      next.size = saved.size;
    for (const key of options) if (saved[key] === true) next[key] = true;
    return next;
  } catch {
    return defaults;
  }
}

export function usePreferences() {
  const [settings, setSettings] = useState(defaults);
  const [system, setSystem] = useState({ static: true, contrast: false });
  useEffect(() => {
    setSettings(load());
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const contrast = matchMedia("(prefers-contrast: more)");
    const sync = () => setSystem({ static: motion.matches, contrast: contrast.matches });
    sync();
    motion.addEventListener("change", sync);
    contrast.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      contrast.removeEventListener("change", sync);
    };
  }, []);

  function update(next: Settings) {
    setSettings(next);
    try {
      if (next === defaults) localStorage.removeItem(preferencesKey);
      else localStorage.setItem(preferencesKey, JSON.stringify(next));
    } catch {
      // Réglage actif sur cette page si le stockage est bloqué.
    }
  }
  return { settings, system, update, paused: system.static || !!settings.static };
}

export function Preferences({ settings, system, update }: ReturnType<typeof usePreferences>) {
  const [message, setMessage] = useState("");
  return (
    <div className="preferences">
      <label htmlFor="size">Taille du texte · {settings.size} %</label>
      <input
        id="size"
        type="range"
        min="100"
        max="200"
        step="5"
        value={settings.size}
        aria-valuetext={`${settings.size} %`}
        onChange={(event) => {
          setMessage("");
          update({ ...settings, size: event.target.valueAsNumber });
        }}
      />
      {options.map((key) => {
        const enforced = (key === "static" || key === "contrast") && system[key];
        return (
          <label key={key} htmlFor={key}>
            <input
              type="checkbox"
              id={key}
              disabled={enforced}
              checked={enforced || !!settings[key]}
              onChange={(event) => {
                setMessage("");
                update({ ...settings, [key]: event.target.checked });
              }}
            />
            <span>
              {labels[key]}
              {enforced && " (réglage système)"}
            </span>
          </label>
        );
      })}
      <button
        type="button"
        className="cta"
        onClick={() => {
          update(defaults);
          setMessage("Préférences réinitialisées.");
        }}
      >
        Réinitialiser
      </button>
      <div role="status">{message}</div>
    </div>
  );
}
