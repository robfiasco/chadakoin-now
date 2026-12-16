import { createElement, useEffect, useState } from 'react';
import { FLAKES } from './flakes';

// Web version of the snowfall: plain CSS keyframes, no JS per frame. Each
// flake is a full-height column (so translateY % is the screen's height) with
// the dot at its bottom edge. Sits behind the content, pointer-events off,
// paused while the Home tab is hidden or the browser tab is in the
// background, and gone entirely under prefers-reduced-motion.
const CSS = `
.cn-snow{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.cn-flake{position:absolute;top:0;height:100%;will-change:transform;
  animation:cn-fall var(--d) linear infinite;animation-delay:var(--delay)}
.cn-flake>i{position:absolute;left:0;bottom:0;width:100%;aspect-ratio:1;border-radius:50%;background:#fff;
  animation:cn-sway var(--d) ease-in-out infinite;animation-delay:var(--delay)}
.cn-snow.cn-paused .cn-flake,.cn-snow.cn-paused .cn-flake>i{animation-play-state:paused}
@keyframes cn-fall{from{transform:translateY(-100%)}to{transform:translateY(8px)}}
@keyframes cn-sway{0%,50%,100%{transform:translateX(0)}25%{transform:translateX(var(--s))}75%{transform:translateX(calc(var(--s) * -1))}}
@media (prefers-reduced-motion: reduce){.cn-snow{display:none}}
`;

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReduce(mq.matches);
    const on = (e: MediaQueryListEvent) => setReduce(e.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduce;
}

function usePageVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const on = () => setVisible(document.visibilityState !== 'hidden');
    on();
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}

export function Snowfall({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  const visible = usePageVisible();
  if (reduce) return null;

  return createElement(
    'div',
    { className: `cn-snow${active && visible ? '' : ' cn-paused'}`, 'aria-hidden': true },
    createElement('style', null, CSS),
    ...FLAKES.map((f, i) => createElement(
      'span',
      {
        key: i,
        className: 'cn-flake',
        style: {
          left: `${(f.x * 100).toFixed(2)}%`,
          width: f.size,
          opacity: f.opacity,
          '--d': `${f.duration}ms`,
          // Negative delay = start mid-fall, so flakes are spread out on load.
          '--delay': `${-Math.round(f.phase * f.duration)}ms`,
          '--s': `${f.sway}px`,
        } as any,
      },
      createElement('i'),
    )),
  );
}
