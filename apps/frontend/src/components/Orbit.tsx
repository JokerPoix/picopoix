import { useEffect, useRef } from "react";
import { Mascot } from "./Mascot";
import { ReactiveMascot } from "./StarBurst";

export function Orbit({ paused }: { paused: boolean }) {
  const scene = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = scene.current;
    const pupils = svg?.querySelector<SVGGElement>(".pupils");
    if (!svg || !pupils || paused) return;

    let frame = 0;
    let clientX = 0;
    let clientY = 0;
    const updateEyes = () => {
      frame = 0;
      const bounds = svg.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      // Coordonnées du pointeur par rapport au milieu des yeux, dans le repère du SVG.
      const x = ((clientX - bounds.left) * 700) / bounds.width - 381;
      const y = ((clientY - bounds.top) * 600) / bounds.height - 226;
      const distance = Math.hypot(x, y, 105);
      pupils.style.translate = `${(x * 19) / distance}px ${(y * 23) / distance}px`;
    };

    const follow = (event: PointerEvent) => {
      clientX = event.clientX;
      clientY = event.clientY;
      if (!frame) frame = requestAnimationFrame(updateEyes);
    };

    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerdown", follow);
    return () => {
      cancelAnimationFrame(frame);
      pupils.style.removeProperty("translate");
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerdown", follow);
    };
  }, [paused]);

  return (
    <svg ref={scene} className="orbit" viewBox="0 0 700 600" aria-hidden="true">
      <OrbitDecor />
      <g transform="translate(350 300)">
        <circle r="244" fill="white" />
        <Mascot />
        <g transform="translate(131 -132)">
          <ReactiveMascot paused={paused} />
        </g>
      </g>
    </svg>
  );
}

export function OrbitDecor() {
  return (
    <>
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse" x="2" y="15">
          <circle cx="8" cy="8" r="1.3" fill="currentColor" opacity=".47" />
        </pattern>
        <path id="star" d="M0 -1 Q.06 -.06 1 0 Q.06 .06 0 1 Q-.06 .06 -1 0 Q-.06 -.06 0 -1" />
      </defs>
      <g fill="url(#dots)">
        <rect x="34" y="15" width="144" height="64" />
        <rect x="34" y="15" width="144" height="64" transform="translate(484 514)" />
      </g>
      <g>
        <use href="#star" transform="translate(605 72) scale(17)" fill="currentColor" />
        <use href="#star" transform="translate(94 514) scale(11)" />
        <use href="#star" transform="translate(75 172) scale(7)" />
        <use href="#star" transform="translate(638 402) scale(9)" />
      </g>
      <g transform="translate(350 300)">
        <g transform="rotate(-26.36)">
          <ellipse rx="339" ry="119" strokeOpacity=".73" />
          <g className="planet">
            <circle r="16" />
            <circle cx="-4" cy="-4" r="2.7" fill="#fffa" />
          </g>
        </g>
        <g transform="rotate(30.37)">
          <ellipse rx="310" ry="128" strokeOpacity=".51" strokeDasharray="2 6" />
          <g className="planet moon">
            <circle r="11" />
            <circle cx="-4" cy="-4" r="2.7" fill="#fffa" />
          </g>
        </g>
      </g>
    </>
  );
}
