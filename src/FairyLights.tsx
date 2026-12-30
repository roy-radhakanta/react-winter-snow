'use client'
import { useEffect, useRef, useState } from 'react';
import type { LightsOptions, Side } from './types';

const PALETTE = ['#ff3b30', '#ffcc00', '#34c759', '#0a84ff', '#ff6ad5'];

export function FairyLights({ sides = ['top'], colors = PALETTE, spacing = 28, twinkle = 1.6, offset = 0, bulbSize = 5 }: LightsOptions) {

  const ref = useRef<HTMLSpanElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function strand(side: Side) {
    const flat = side === 'top' || side === 'bottom';
    const length = flat ? w : h;
    if (!length) return null;
    const n = Math.max(1, Math.round(length / spacing));
    const gap = length / n;
    const sag = 6;
    // (distance along the edge, distance away from it) -> screen coordinates
    const at = (a: number, d: number) =>
      side === 'top' ? [a, d - offset] : side === 'bottom' ? [a, h + d + offset]
  : side === 'left' ? [d - offset, a] : [w + d + offset, a];
    const wire = Array.from({ length: n }, (_, i) =>
      `Q ${at((i + 0.5) * gap, sag * 2)} ${at((i + 1) * gap, 0)}`).join(' ');

    return (
      <g key={side}>
        <path d={`M ${at(0, 0)} ${wire}`} fill="none" stroke="#1f4d35" strokeWidth="1.5" />
        {Array.from({ length: n }, (_, i) => {
          const [x, y] = at((i + 0.5) * gap, sag + 4);
          const c = colors[i % colors.length];
          return (
            <ellipse key={i} cx={x} cy={y} rx={bulbSize * 0.7} ry={bulbSize} fill={c}
              style={{
                filter: `drop-shadow(0 0 5px ${c})`,
                animation: twinkle ? `winter-twinkle ${twinkle}s ${(i % 3) * (twinkle / 3)}s infinite` : undefined,
              }} />
          );
        })}
      </g>
    );
  }

  return (
    <span ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
      <style>{`@keyframes winter-twinkle{50%{opacity:.3}}@media (prefers-reduced-motion:reduce){ellipse{animation:none!important}}`}</style>
      <svg width="100%" height="100%" style={{ overflow: 'visible' }}>{sides.map(strand)}</svg>
    </span>
  );
}
