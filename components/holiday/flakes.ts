// 28 fixed snowflakes shared by the native and web snowfall. Fixed rather
// than random so the layout is identical on every render and platform.
// x: 0–1 across the screen; size px; opacity 0.5–0.8; duration ms per fall;
// phase: 0–1 head start so they don't all begin at the top; sway px.
export const FLAKES = Array.from({ length: 28 }, (_, i) => {
  const r = (n: number) => ((Math.sin((i + 1) * n) * 10000) % 1 + 1) % 1;
  return {
    x: (i + r(1.7)) / 28,
    size: 2 + Math.round(r(2.3) * 2),
    opacity: 0.5 + r(3.1) * 0.3,
    duration: 14000 + Math.round(r(4.9) * 10000),
    phase: r(5.3),
    sway: 6 + Math.round(r(6.7) * 12),
  };
});
