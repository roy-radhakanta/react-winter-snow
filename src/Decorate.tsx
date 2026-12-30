'use client';
import type { CSSProperties, ReactNode } from 'react';
import { SantaCap } from './SantaCap';
import { FairyLights } from './FairyLights';
import type { BeardOptions, CapOptions, LightsOptions } from './types';
import { SantaBeard } from './SantaBeard';

export interface DecorateProps {
  children: ReactNode;
  /** true for defaults, an object to configure, an array for several caps */
  cap?: boolean | CapOptions | CapOptions[];
  lights?: boolean | LightsOptions | LightsOptions[];

  /** Let snow settle on this component */
  snow?: boolean;
  /** Stretch to the parent's width instead of hugging the child */
  block?: boolean;
  className?: string;
  style?: CSSProperties;
  beard?: boolean | BeardOptions;

}

export function Decorate({ children, cap, beard, lights, snow, block, className, style }: DecorateProps) {
  const caps = !cap ? [] : cap === true ? [{}] : Array.isArray(cap) ? cap : [cap];
  const strands = !lights ? [] : lights === true ? [{}] : Array.isArray(lights) ? lights : [lights];

  return (
    <div
      className={className}
      data-snow={snow ? '' : undefined}
      style={{ position: 'relative', display: block ? 'block' : 'inline-block', maxWidth: '100%', ...style }}
    >
      {children}
      {strands.map((l, i) => <FairyLights key={i} {...l} />)}
      {caps.map((c, i) => <SantaCap key={i} {...c} />)}
      {beard && <SantaBeard {...(beard === true ? {} : beard)} />}
    </div>
  );
}
