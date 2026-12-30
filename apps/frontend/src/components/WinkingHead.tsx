import { useEffect, useState } from "react";
import { StarBurst } from "./StarBurst";

export function WinkingHead({ paused }: { paused: boolean }) {
  return (
    <ReactiveMascot paused={paused}>
      <image href="/mascottes/03-proposer.webp" x="-122" y="-122" width="244" height="244" />
    </ReactiveMascot>
  );
}

export function ReactiveMascot({
  paused,
  children,
}: {
  paused: boolean;
  children: React.ReactNode;
}) {
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (paused) {
      setBurst(0);
      return;
    }
    const play = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest(".privacy, dialog, [aria-haspopup]")
      )
        return;
      setBurst((count) => count + 1);
    };
    window.addEventListener("click", play, true);
    return () => window.removeEventListener("click", play, true);
  }, [paused]);

  return (
    <g key={burst} className="winking-head">
      {!paused && burst > 0 && <StarBurst />}
      {children}
    </g>
  );
}
