'use client';
import { useEffect, useRef, useState } from 'react';
import { createWeather } from './engine';
import type { WeatherOptions } from './types';

export interface WeatherProps extends WeatherOptions {
  zIndex?: number;
  /** Hide the effect for users who ask for reduced motion */
  respectReducedMotion?: boolean;
}

export function Weather({ zIndex = 9999, respectReducedMotion = true, ...options }: WeatherProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createWeather> | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(q.matches);
    sync();
    q.addEventListener('change', sync);
    return () => q.removeEventListener('change', sync);
  }, []);

  const off = respectReducedMotion && reduced;

  useEffect(() => {
    if (off || !ref.current) return;
    engine.current = createWeather(ref.current, options);
    return () => { engine.current?.destroy(); engine.current = null; };
  }, [off]); // options are applied by the effect below

  useEffect(() => { engine.current?.update(options); });

  if (off) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', userSelect: 'none', zIndex }}
    />
  );
}
