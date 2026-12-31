export type Precipitation = 'snow' | 'flakes' | 'rain';

export interface WeatherOptions {
  /** 'snow' = soft round snow, 'flakes' = six-arm crystals, 'mix' = blend of all */
  type?: Precipitation | 'mix';
  /** Weights used when type is 'mix' */
  mix?: Partial<Record<Precipitation, number>>;
  /** Fall speed multiplier. 1 = natural */
  speed?: number;
  /** Particle count on a 1920x1080 screen; scales down on small screens */
  intensity?: number;
  /** Horizontal drift in px/s. Negative blows left */
  wind?: number;
  /** Size multiplier */
  size?: number;
  snowColor?: string;
  snowEdgeColor?: string;
  rainColor?: string;
  /** Elements that snow lands on and rain splashes off */
  collideSelector?: string;
  accumulate?: boolean;
  /** Maximum snow depth on an element, px */
  maxDepth?: number;
  /** Depth lost per second, px */
  meltRate?: number;
  /** Snow slides off by itself once a pile is this deep, px. 0 turns it off */
  avalancheDepth?: number;
  /** Moving the pointer over settled snow brushes it off */
  brush?: boolean;
  paused?: boolean;
  theme?: 'light' | 'dark';
  pileRate?: number;
}

export type Position = 'left' | 'center' | 'right';
export type Side = 'top' | 'right' | 'bottom' | 'left';

export interface CapOptions {
  position?: Position;
  size?: number;
  color?: string;
  offsetX?: number;
  offsetY?: number;
}

export interface LightsOptions {
  sides?: Side[];
  colors?: string[];
  /** Distance between bulbs, px */
  spacing?: number;
  /** Seconds per twinkle. 0 = steady */
  twinkle?: number;
  offset?: number;
  bulbSize?: number;
}


export interface BeardOptions {
  position?: Position;
  size?: number;
  color?: string;
  outline?: string;
  mustache?: boolean;
  beard?: boolean;
  offsetX?: number;
  offsetY?: number;
}