import { useEffect, useRef } from "react";

export function Wake() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!matchMedia("(any-pointer: fine)").matches) return;
    const surface = canvas.current;
    const context = surface?.getContext("2d");
    if (!surface || !context) return;

    // Grille basse résolution, indépendante de la densité de pixels de l’écran.
    const cell = Math.max(4, innerWidth / 360, innerHeight / 220);
    const width = Math.ceil(innerWidth / cell);
    const height = Math.ceil(innerHeight / cell);
    surface.width = width;
    surface.height = height;
    const image = context.createImageData(width, height);
    let wave = new Float32Array(width * height);
    let previous = new Float32Array(width * height);
    let frame = 0;
    let lastStep = 0;
    let lastMove = -Infinity;
    let x = 0;
    let y = 0;
    let minX = width;
    let maxX = 0;
    let minY = height;
    let maxY = 0;

    function draw(time: number) {
      if (!context) return;
      const age = time - lastMove;
      if (age > 1400) {
        context.clearRect(0, 0, width, height);
        wave.fill(0);
        previous.fill(0);
        minX = width;
        minY = height;
        maxX = maxY = 0;
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(draw);
      if (time - lastStep < 15) return;
      lastStep = time;
      const fade = Math.min(1, (1400 - age) / 600);
      // Chaque pas ne peut atteindre que les cellules voisines de la zone active.
      minX = Math.max(1, minX - 1);
      maxX = Math.min(width - 2, maxX + 1);
      minY = Math.max(1, minY - 1);
      maxY = Math.min(height - 2, maxY + 1);
      for (let row = minY; row <= maxY; row++) {
        for (let i = row * width + minX; i <= row * width + maxX; i++) {
          const left = wave[i - 1] ?? 0;
          const right = wave[i + 1] ?? 0;
          const top = wave[i - width] ?? 0;
          const bottom = wave[i + width] ?? 0;
          // Propagation amortie et éclairage rasant selon la pente de l’eau.
          previous[i] = ((left + right + top + bottom) / 2 - (previous[i] ?? 0)) * 0.958;
          const slope = left - right + top - bottom;
          const pixel = i * 4;
          const shade = slope > 0 ? 150 : 94;
          image.data[pixel] = shade;
          image.data[pixel + 1] = shade;
          image.data[pixel + 2] = shade + 4;
          image.data[pixel + 3] = Math.min(56, Math.abs(slope) * 34) * fade * 0.5;
        }
      }
      [wave, previous] = [previous, wave];
      context.putImageData(image, 0, 0, minX, minY, maxX - minX + 1, maxY - minY + 1);
    }

    function move(event: PointerEvent) {
      if (
        event.pointerType !== "mouse" ||
        (event.target instanceof Element && event.target.closest("dialog"))
      )
        return;
      const nextX = (event.clientX * width) / innerWidth;
      const nextY = (event.clientY * height) / innerHeight;
      const now = performance.now();
      const distance = Math.hypot(nextX - x, nextY - y);
      if (now - lastMove < 120 && distance < 48) {
        if (distance < 1) return;
        const steps = Math.ceil(distance);
        for (let step = 1; step <= steps; step++) {
          const cx = Math.round(x + ((nextX - x) * step) / steps);
          const cy = Math.round(y + ((nextY - y) * step) / steps);
          if (cx < 4 || cy < 4 || cx >= width - 4 || cy >= height - 4) continue;
          minX = Math.min(minX, cx - 3);
          maxX = Math.max(maxX, cx + 3);
          minY = Math.min(minY, cy - 3);
          maxY = Math.max(maxY, cy + 3);
          for (let dy = -3; dy <= 3; dy++) {
            for (let dx = -3; dx <= 3; dx++) {
              const i = (cy + dy) * width + cx + dx;
              wave[i] = (wave[i] ?? 0) + Math.max(0, 1 - (dx * dx + dy * dy) / 12) * 0.22;
            }
          }
        }
        if (!frame && minX <= maxX) frame = requestAnimationFrame(draw);
      }
      lastMove = now;
      x = nextX;
      y = nextY;
    }
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas className="wake" ref={canvas} inert />;
}
