import { preferencesKey } from "./Preferences";
import { StarBurst } from "./StarBurst";

// Exécuté dès que le HTML est disponible, avant l’hydratation de React.
export const welcomeScript = `
(() => {
  const dialog = document.getElementById("welcome")
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  if (!dialog || motion.matches) return
  try {
    if (JSON.parse(localStorage.getItem("${preferencesKey}") ?? "null")?.static === true) return
    const key = "picopoix.welcome"
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, "seen")
  } catch { return }
  const close = () => dialog.close()
  const timer = setTimeout(close, 2900)
  motion.addEventListener("change", close)
  dialog.addEventListener("close", () => {
    clearTimeout(timer)
    motion.removeEventListener("change", close)
  }, {once: true})
  dialog.showModal()
})()
`;

export function Welcome() {
  return (
    <dialog id="welcome" aria-label="Bienvenue chez PicoPoix" suppressHydrationWarning>
      <svg className="arrival" viewBox="90 20 850 1030" aria-hidden="true">
        <g fill="#100e0b" strokeLinejoin="round">
          <use href="#mascot-head" />
          <g className="grin">
            <use href="#cheeks" />
            <use href="#smile" />
          </g>
          <ellipse
            className="gasp"
            cx="686"
            cy="749"
            rx="44"
            ry="62"
            fill="var(--gold)"
            stroke="#100e0b"
            strokeWidth="20"
          />
          <use className="eyelid" href="#left-lid" />
          <use x="18" y="-3" href="#left-pupil" />
          <g className="open-eye">
            <use className="eyelid" href="#right-lid" />
            <use x="18" y="-3" href="#right-pupil" />
          </g>
          <path
            className="wink"
            fill="none"
            stroke="#100e0b"
            strokeWidth="26"
            strokeLinecap="round"
            d="M674 549 Q708 451 777 505"
          />
        </g>
      </svg>
      <svg className="finale" viewBox="-160 -160 320 320" aria-hidden="true">
        <StarBurst />
      </svg>
    </dialog>
  );
}
