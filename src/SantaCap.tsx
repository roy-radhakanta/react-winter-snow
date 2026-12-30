'use client'
import type { CapOptions } from './types';

export function SantaCap({ position = 'left', size = 48, color = '#c8102e', offsetX = 0, offsetY = 0 }: CapOptions) {
  const place = {
    left: { left: -size * 0.35 + offsetX },
    center: { left: `calc(50% - ${size / 2 - offsetX}px)` },
    right: { right: -size * 0.35 - offsetX },
  }[position];
  const tilt = { left: -18, center: 0, right: 18 }[position];

  return (
    <svg
      aria-hidden="true" viewBox="0 0 100 80" width={size} height={size * 0.8}
      style={{
        position: 'absolute', top: -size * 0.62 + offsetY, ...place, zIndex: 10000, pointerEvents: 'none',
        // mirror on the right so the tip hangs outward
        transform: `rotate(${tilt}deg) scaleX(${position === 'right' ? -1 : 1})`,
      }}
    >
      <path d="M18 64 C22 28 45 6 66 12 C82 17 90 32 88 48 C80 34 72 32 66 34 C76 44 80 54 82 64 Z" fill={color} />
      <path d="M46 20 C36 32 32 46 32 62" stroke="#000" strokeOpacity=".15" strokeWidth="4" fill="none" />
      <circle cx="88" cy="50" r="10" fill="#fff" stroke="#dbe3ec" />
      <rect x="10" y="59" width="80" height="17" rx="8.5" fill="#fff" stroke="#dbe3ec" />
    </svg>
  );
}
