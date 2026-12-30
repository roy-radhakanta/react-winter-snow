'use client'

import type { CSSProperties } from 'react';

export interface XmasTreeProps {
  size?: number;
  corner?: 'left' | 'right';
  colors?: string[];
  style?: CSSProperties;
  snow?: boolean;
  snowColor?: string;
  snowEdgeColor?: string;
}

const BULBS = [[50, 34], [42, 50], [61, 53], [33, 72], [52, 76], [70, 72], [26, 97], [46, 101], [64, 95], [78, 100]];

export function XmasTree({
  size = 160, corner, colors = ['#ff3b30', '#ffcc00', '#0a84ff', '#ff6ad5'], style,
  snow = true, snowColor = '#fff', snowEdgeColor = '#9cc3e8',
}: XmasTreeProps) {
  const pinned: CSSProperties = corner ? { position: 'fixed', bottom: 8, [corner]: 8, zIndex: 100 } : {};
  return (
    <svg aria-hidden="true" viewBox="0 0 100 130" width={size} height={size * 1.3}
      style={{ pointerEvents: 'none', overflow: 'visible', ...pinned, ...style }}>
      <style>{`@keyframes xmas-blink{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){circle{animation:none!important}}`}</style>
      <rect x="43" y="108" width="14" height="18" fill="#6b4226" />
      <path d="M50 58 L92 112 H8 Z" fill="#14532d" />
      <path d="M50 34 L82 84 H18 Z" fill="#166534" />
      <path d="M50 12 L72 56 H28 Z" fill="#15803d" />
      <path d="M50 2 l3 7 h8 l-6 5 2 8 -7-4 -7 4 2-8 -6-5 h8 Z" fill="#ffd43b" />
      {BULBS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill={colors[i % colors.length]}
          style={{ animation: `xmas-blink 1.5s ${(i % 3) * 0.5}s infinite` }} />
      ))}
      {snow && (
        <>
          {/* drift that is always there */}
          <path d="M-6 129 C4 120 18 122 30 118 C42 114 58 123 72 119 C86 116 98 122 106 129 Q50 134 -6 129 Z"
            fill={snowColor} stroke={snowEdgeColor} strokeWidth="1" />
          {/* invisible ledge where falling snow collects */}
          <rect data-snow x="0" y="126" width="100" height="4" fill="transparent" />
        </>
      )}
    </svg>
  );
}