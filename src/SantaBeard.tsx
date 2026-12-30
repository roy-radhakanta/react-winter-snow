'use client'
import type { BeardOptions } from './types';

export function SantaBeard({
  position = 'center', size = 60, color = '#fff', outline = '#cbd5e1',
  mustache = true, beard = true, offsetX = 0, offsetY = 0,
}: BeardOptions) {
  const place = {
    left: { left: offsetX },
    center: { left: `calc(50% - ${size / 2 - offsetX}px)` },
    right: { right: -offsetX },
  }[position];

  return (
    <svg
      aria-hidden="true" viewBox="0 0 100 90" width={size} height={size * 0.9}
      style={{
        position: 'absolute', top: `calc(100% - ${size * 0.2 - offsetY}px)`, ...place,
        zIndex: 10000, pointerEvents: 'none', overflow: 'visible',
      }}
    >
      {beard && (
        <path
          d="M8 14 Q2 36 16 46 Q12 62 30 64 Q32 82 50 88 Q68 82 70 64 Q88 62 84 46 Q98 36 92 14 Q74 30 50 24 Q26 30 8 14 Z"
          fill={color} stroke={outline} strokeWidth="2"
        />
      )}
      {mustache && (
        <path
          d="M50 18 C40 6 24 10 20 22 C16 30 8 30 4 24 C6 42 30 46 50 30 C70 46 94 42 96 24 C92 30 84 30 80 22 C76 10 60 6 50 18 Z"
          fill={color} stroke={outline} strokeWidth="2"
        />
      )}
    </svg>
  );
}