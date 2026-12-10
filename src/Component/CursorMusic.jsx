import { useEffect, useRef } from "react";

const SYMBOLS = ["♪", "♫", "♩", "♬"];
const COLORS = ["#ff4fa3", "#8b5cf6", "#38bdf8", "#facc15", "#fb7185"];

const css = `
.mnc-note {
  position: fixed; left: 0; top: 0;
  pointer-events: none; user-select: none;
  font-size: var(--size, 22px);
  color: var(--c);
  text-shadow: 0 0 8px var(--c);
  will-change: transform, opacity;
  animation: mnc-float 1.1s ease-out forwards;
  z-index: 9999;
}
@keyframes mnc-float {
  0%   { opacity: 1; transform: translate(var(--x), var(--y)) rotate(0deg) scale(.6); }
  100% { opacity: 0; transform: translate(calc(var(--x) + var(--dx)), calc(var(--y) - 90px)) rotate(var(--r)) scale(1.1); }
}
@media (prefers-reduced-motion: reduce) { .mnc-note { display: none; } }
`;

export default function CursorMusic({
  throttle = 60,      
  minDistance = 12,   
  colors = COLORS,
  symbols = SYMBOLS,
}) {
  const layerRef = useRef(null);
  const last = useRef({ t: 0, x: 0, y: 0 });

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    const spawn = (x, y) => {
      const now = Date.now();
      const l = last.current;
      if (now - l.t < throttle) return;
      if (Math.hypot(x - l.x, y - l.y) < minDistance) return;
      last.current = { t: now, x, y };

      const el = document.createElement("span");
      el.className = "mnc-note";
      el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      el.style.setProperty("--x", `${x}px`);
      el.style.setProperty("--y", `${y}px`);
      el.style.setProperty("--dx", `${Math.random() * 60 - 30}px`);
      el.style.setProperty("--r", `${Math.random() * 60 - 30}deg`);
      el.style.setProperty("--size", `${16 + Math.random() * 16}px`);
      el.style.setProperty("--c", colors[Math.floor(Math.random() * colors.length)]);
      layer.appendChild(el);
      el.addEventListener("animationend", () => el.remove());
    };

    const onMouse = (e) => spawn(e.clientX, e.clientY);
    const onTouch = (e) => {
      const t = e.touches[0];
      if (t) spawn(t.clientX, t.clientY);
    };

    window.addEventListener("mousemove", onMouse);
    window.addEventListener("touchmove", onTouch, { passive: true });

    return () => {
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("touchmove", onTouch);
      layer.innerHTML = "";
    };
  }, [throttle, minDistance, colors, symbols]);

  return (
    <>
      <style>{css}</style>
      <div ref={layerRef} aria-hidden="true" />
    </>
  );
}

