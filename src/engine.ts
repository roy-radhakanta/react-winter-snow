import type { Precipitation, WeatherOptions } from './types';
import { createNewYear } from './newyear';

export const defaults: Required<WeatherOptions> = {
  type: 'snow', mix: { snow: 6, flakes: 2, rain: 2 }, speed: 1, intensity: 250, wind: 15,
  size: 1, rainColor: 'rgba(130,165,210,0.7)',
  collideSelector: '[data-snow]', accumulate: true,
  brush: true, paused: false,
  theme: 'dark', pileRate: 1, snowColor: '', maxDepth: 40, meltRate: 0.05,
  avalancheDepth: 32,
  snowEdgeColor: '',
};

interface Particle { kind: Precipitation; x: number; y: number; z: number; r: number; phase: number; angle: number; spin: number }
interface Splash { x: number; y: number; vx: number; vy: number; life: number }
interface Surface { el: Element; rect: DOMRect; pile: Float32Array; rl: number; rr: number }

const BIN = 4; // px width of one pile column
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Framework-free canvas engine, so it can be reused outside React. */
export function createWeather(canvas: HTMLCanvasElement, initial: WeatherOptions = {}) {
  const ctx = canvas.getContext('2d')!;
  let o = { ...defaults, ...initial };
  let w = 0, h = 0, raf = 0, last = performance.now(), scanAt = 0;
  let parts: Particle[] = [];
  let splashes: Splash[] = [];
  let chunks: { x: number; y: number; vx: number; vy: number; r: number; angle: number; spin: number; from: Element }[] = [];
  let lastX = 0, lastY = 0;
  let surfaces: Surface[] = [];
  const piles = new WeakMap<Element, Float32Array>();
  let soft: HTMLCanvasElement, crystal: HTMLCanvasElement;

  const seeded = new WeakSet<Element>();

  // Height of the snow surface at a viewport x position, for the mascot to stand on
  function surfaceAt(el: Element, x: number) {
    const s = surfaces.find(s => s.el === el);
    if (!s) return null;
    return s.rect.top + dip(s, x - s.rect.left) - (s.pile[Math.floor((x - s.rect.left) / BIN)] || 0);
  }

  // The mascot kicks up half of the snow around its foot
  function kick(el: Element, x: number, dir: number) {
    const s = surfaces.find(s => s.el === el);
    if (!s) return;
    const i = Math.floor((x - s.rect.left) / BIN);
    for (let j = Math.max(0, i - 4); j <= i + 4 && j < s.pile.length; j++) {
      const removed = s.pile[j] / 2;
      if (removed < 1) continue;
      s.pile[j] -= removed;
      for (let n = 0; n < 2 && chunks.length < 600; n++) {
        chunks.push({
          x: s.rect.left + j * BIN, y: s.rect.top - s.pile[j] - rand(0, removed),
          vx: dir * rand(60, 200), vy: -rand(80, 240),
          r: rand(1.5, 4), angle: rand(0, 6.28), spin: rand(-8, 8), from: el,
        });
      }
    }
  }

  const slides = new Map<Element, { peak: number; reach: number }>();

  // A pile that gets too deep gives way at its highest point and the slide spreads outwards
  function avalanche(dt: number) {
    for (const s of surfaces) {
      const { el, rect, pile } = s;
      let slide = slides.get(el);
      if (!slide) {
        const own = el.getAttribute('data-avalanche-depth');
        const wanted = own === null ? o.avalancheDepth : Number(own);
        if (!(wanted > 0) || !o.accumulate) continue;
        const threshold = Math.min(wanted, o.maxDepth - 1); // piles never grow past maxDepth
        let peak = 0;
        for (let i = 1; i < pile.length; i++) if (pile[i] > pile[peak]) peak = i;
        if (!(pile[peak] >= threshold)) continue;
        slides.set(el, slide = { peak, reach: 0 });
      }
      const before = slide.reach;
      slide.reach += (220 / BIN) * dt;
      const radius = 80 / BIN; // the slide is up to 160px wide
      for (let j = Math.max(0, slide.peak - Math.ceil(radius)); j < pile.length && j <= slide.peak + radius; j++) {
        const distance = Math.abs(j - slide.peak);
        if (distance > slide.reach || (before > 0 && distance <= before)) continue;
        const removed = pile[j] * (1 - 0.7 * distance / radius); // tapers off at the edges
        pile[j] -= removed;
        const toEdge = j * BIN < rect.width / 2 ? -1 : 1;
        for (let left = removed; left > 2 && chunks.length < 600; left -= 9) {
          chunks.push({
            x: rect.left + j * BIN + rand(0, BIN),
            y: rect.top - pile[j] - rand(0, removed),
            vx: toEdge * rand(30, 120), vy: -rand(0, 50),
            r: rand(2, 5.5), angle: rand(0, 6.28), spin: rand(-6, 6), from: el,
          });
        }
      }
      if (slide.reach >= radius) slides.delete(el);
    }
  }

  const newYear = createNewYear(ctx, surfaceAt, kick, () => o.theme);

  function sprite(draw: (c: CanvasRenderingContext2D) => void) {
    const s = document.createElement('canvas');
    s.width = s.height = 64;
    const c = s.getContext('2d')!;
    c.translate(32, 32);
    draw(c);
    return s;
  }

  const fill = () => o.snowColor || (o.theme === 'light' ? '#c4ddf7' : '#ffffff');
  const edge = () => o.snowEdgeColor ||
    (o.theme === 'light' ? 'rgba(35,80,140,0.95)' : 'rgba(80,115,160,0.45)');

  function buildSprites() {
    soft = sprite(c => {
      c.fillStyle = fill();
      c.strokeStyle = edge();
      c.lineWidth = 4;
      c.beginPath(); c.arc(0, 0, 20, 0, Math.PI * 2); c.fill(); c.stroke();
    });
    crystal = sprite(c => {
      c.strokeStyle = o.theme === 'light' ? (o.snowEdgeColor || '#3d7cc0') : fill();
      c.lineWidth = o.theme === 'light' ? 5 : 3;
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.moveTo(0, 0); c.lineTo(0, -27);
        c.moveTo(0, -15); c.lineTo(-8, -23);
        c.moveTo(0, -15); c.lineTo(8, -23);
        c.stroke();
      }
    });
  }

  function pickKind(): Precipitation {
    if (o.type !== 'mix') return o.type;
    const entries = Object.entries(o.mix) as [Precipitation, number][];
    let n = Math.random() * entries.reduce((s, e) => s + e[1], 0);
    for (const [kind, weight] of entries) if ((n -= weight) <= 0) return kind;
    return 'snow';
  }

  function spawn(p: Particle, anywhere = false) {
    p.kind = pickKind();
    p.z = rand(0.3, 1); // depth: far particles are smaller, slower, fainter
    p.x = rand(-50, w + 50);
    p.y = anywhere ? rand(0, h) : rand(-80, -10);
    p.r = (p.kind === 'flakes' ? rand(4, 9) : rand(1.5, 4)) * p.z * o.size;
    p.phase = rand(0, 6.28);
    p.angle = rand(0, 6.28);
    p.spin = rand(-1, 1);
    return p;
  }

  function populate() {
    const scale = Math.min(1, Math.max(0.3, (w * h) / (1920 * 1080)));
    const count = Math.round(o.intensity * scale);
    parts.length = Math.min(parts.length, count);
    while (parts.length < count) parts.push(spawn({} as Particle, true));
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    populate();
  }

  function radius(el: Element, corner: 'borderTopLeftRadius' | 'borderTopRightRadius') {
    for (const node of [el, el.firstElementChild]) {
      if (!node) continue;
      const value = getComputedStyle(node)[corner];
      const n = parseFloat(value) || 0;
      if (n) {
        const box = node.getBoundingClientRect();
        return Math.min(value.includes('%') ? (n / 100) * box.width : n, box.width / 2, box.height / 2);
      }
    }
    return 0;
  }

  function scan() {
    newYear.scan();
    surfaces = Array.from(document.querySelectorAll(`${o.collideSelector},[data-newyear-people]`), el => ({
      el, rect: el.getBoundingClientRect(), pile: piles.get(el) ?? new Float32Array(0),
      rl: radius(el, 'borderTopLeftRadius'), rr: radius(el, 'borderTopRightRadius'),
    }));
  }

  function dip(s: Surface, x: number) {
    const fromRight = s.rect.width - x;
    const r = x < s.rl ? s.rl : fromRight < s.rr ? s.rr : 0;
    if (!r) return 0;
    const d = r - Math.max(0, Math.min(x, fromRight));
    return r - Math.sqrt(Math.max(0, r * r - d * d));
  }

  function limit(pile: Float32Array, i: number) {
    const fromEnd = (Math.min(i, pile.length - 1 - i) + 0.5) * BIN;
    const t = 1 - Math.min(1, fromEnd / (o.maxDepth * 1.2));
    return o.maxDepth * Math.sqrt(1 - t * t);
  }

  // Positions are read every frame so snow stays attached through scroll and layout changes.
  function measure() {
    for (const s of surfaces) {
      s.rect = s.el.getBoundingClientRect();
      const bins = Math.ceil(s.rect.width / BIN);
      if (s.pile.length !== bins) {
        const old = s.pile;
        s.pile = Float32Array.from({ length: bins }, (_, i) => old.length ? old[Math.floor((i * old.length) / bins)] : 0);
        piles.set(s.el, s.pile);
      }
      // New Year elements start with snow already stacked, so there is something to play with
      if (bins && o.accumulate && !seeded.has(s.el) && s.el.matches('[data-newyear-people]')) {
        seeded.add(s.el);
        for (let i = 0; i < bins; i++) s.pile[i] = Math.min(limit(s.pile, i), 14 + Math.sin(i / 3) * 3);
      }
    }
  }

  function deposit(pile: Float32Array, i: number, amount: number) {
    for (let d = -5; d <= 5; d++) {
      const j = i + d;
      if (j < 0 || j >= pile.length) continue;
      pile[j] = Math.min(limit(pile, j), pile[j] + amount * (1 - Math.abs(d) / 6));
    }
  }

  function step(dt: number, t: number) {
    for (const p of parts) {
      const rain = p.kind === 'rain';
      const prevY = p.y;
      p.y += (rain ? 750 : p.kind === 'flakes' ? 65 : 80) * (0.4 + p.z) * o.speed * dt;
      p.x += (o.wind * p.z * (rain ? 3 : 1) + (rain ? 0 : Math.sin(t + p.phase) * 18 * p.z)) * dt;
      p.angle += p.spin * dt;

      // Only near particles collide; far ones pass behind, which gives depth.
      if (p.z > 0.55) {
        for (const s of surfaces) {
          const { left, right, top, width } = s.rect;
          if (!width || p.x < left || p.x >= right) continue;
          const i = Math.floor((p.x - left) / BIN);
          const surfaceY = top + dip(s, p.x - left) - (s.pile[i] || 0);
          if (prevY <= surfaceY && p.y >= surfaceY) {
            if (rain) {
              for (const { pile } of surfaces) {
                for (let i = 0; i < pile.length; i++) {
                  const avg = ((pile[i - 1] ?? 0) + (pile[i + 1] ?? 0)) / 2;
                  const v = pile[i] + (avg - pile[i]) * Math.min(1, dt * 2) - o.meltRate * dt;
                  pile[i] = Math.max(0, Math.min(limit(pile, i), v));
                }
              }
            } else if (o.accumulate) deposit(s.pile, i, p.r * o.pileRate);
            spawn(p);
            break;
          }
        }
      }
      if (p.y > h + 20) spawn(p);
      if (p.x > w + 60) p.x = -50;
      if (p.x < -60) p.x = w + 50;
    }
    for (const s of surfaces) for (let i = 0; i < s.pile.length; i++) s.pile[i] = Math.max(0, s.pile[i] - o.meltRate * dt);
    for (const d of splashes) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 400 * dt; d.life -= dt; }
    splashes = splashes.filter(d => d.life > 0);
  }

  function stepChunks(dt: number) {
    chunks = chunks.filter(c => {
      const prevY = c.y;
      c.vy += 900 * dt; // gravity
      c.vx *= 1 - 1.5 * dt; // air drag
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.angle += c.spin * dt;
      for (const s of surfaces) {
        const { left, right, top, width } = s.rect;
        if (s.el === c.from || !width || c.x < left || c.x >= right) continue;
        const i = Math.floor((c.x - left) / BIN);
        const surfaceY = top + dip(s, c.x - left) - (s.pile[i] || 0);
        if (prevY <= surfaceY && c.y >= surfaceY) {
          if (o.accumulate) deposit(s.pile, i, c.r * 0.6);
          return false;
        }
      }
      return c.y < h + 20;
    });
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    ctx.strokeStyle = o.rainColor;
    for (const p of parts) {
      ctx.globalAlpha = 0.45 + p.z * 0.55;
      if (p.kind === 'rain') {
        const len = 22 * p.z * o.size;
        const slant = (o.wind * p.z * 3) / (750 * (0.4 + p.z) * (o.speed || 1));
        ctx.lineWidth = 1.6 * p.z * o.size;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - slant * len, p.y - len); ctx.stroke();
      } else if (p.kind === 'flakes') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.drawImage(crystal, -p.r, -p.r, p.r * 2, p.r * 2);
        ctx.restore();
      } else {
        ctx.drawImage(soft, p.x - p.r * 1.4, p.y - p.r * 1.4, p.r * 2.8, p.r * 2.8);
      }
    }
    ctx.globalAlpha = 1;
    for (const c of chunks) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle);
      ctx.drawImage(soft, -c.r * 1.6, -c.r * 1.6, c.r * 3.2, c.r * 3.2);
      ctx.drawImage(soft, 0, -c.r * 0.5, c.r * 2, c.r * 2);
      ctx.restore();
    }
    for (const d of splashes) { ctx.beginPath(); ctx.arc(d.x, d.y, 1, 0, 6.28); ctx.stroke(); }

    ctx.fillStyle = fill();
    ctx.strokeStyle = edge();
    ctx.lineWidth = o.theme === 'light' ? 1.5 : 0.5;
    ctx.lineJoin = 'round';
    for (const s of surfaces) {
      const { rect, pile } = s;
      const x = (i: number) => Math.min(rect.width, i * BIN + BIN / 2);
      const base = (px: number) => rect.top + dip(s, px) + 2;
      for (let i = 0; i < pile.length; i++) {
        if (pile[i] < 0.5) continue;
        const start = i;
        while (i < pile.length && pile[i] >= 0.5) i++;
        const a = start * BIN, b = Math.min(rect.width, i * BIN);
        ctx.beginPath();
        ctx.moveTo(rect.left + a, base(a));
        for (let j = start; j < i; j++) {
          const next = j + 1 < i ? j + 1 : j;
          const y = base(x(j)) - 2 - pile[j];
          const ny = base(x(next)) - 2 - pile[next];
          ctx.quadraticCurveTo(rect.left + x(j), y, rect.left + (x(j) + x(next)) / 2, (y + ny) / 2);
        }
        ctx.lineTo(rect.left + b, base(b));
        for (let px = b; px > a; px -= BIN) ctx.lineTo(rect.left + px, base(px));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  function frame(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!o.paused) {
      if (now > scanAt) { scan(); scanAt = now + 500; } // picks up newly mounted components
      measure();
      step(dt, now / 1000);
      avalanche(dt);
      stepChunks(dt);
      draw();
      newYear.draw(dt, now / 1000, w, h);
    }
    raf = requestAnimationFrame(frame);
  }

  // Passive window listener: the canvas never receives or blocks events.
    function onPointer(e: PointerEvent) {
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    const fromX = lastX, fromY = lastY;
    lastX = e.clientX; lastY = e.clientY;
    if (!o.brush || o.paused) return;
    // Check points along the path so a fast swipe leaves no gaps
    const jump = Math.hypot(dx, dy);
    const steps = jump > 250 ? 1 : Math.max(1, Math.ceil(jump / 8));
    const pushX = Math.max(-25, Math.min(25, dx));
    const pushY = Math.max(-25, Math.min(25, dy));
    for (let n = 1; n <= steps; n++) {
      const t = n / steps;
      sweep(jump > 250 ? e.clientX : fromX + dx * t, jump > 250 ? e.clientY : fromY + dy * t, pushX, pushY);
    }
  }

  function sweep(px: number, py: number, pushX: number, pushY: number) {
    for (const surface of surfaces) {
      const { el, rect, pile } = surface;
      const i = Math.floor((px - rect.left) / BIN);
      for (let j = Math.max(0, i - 6); j <= i + 6 && j < pile.length; j++) {
        const base = rect.top + dip(surface, j * BIN);
        if (pile[j] <= 0 || py < base - pile[j] - 12 || py > base + 16) continue;
        const removed = pile[j];
        pile[j] = 0; // clear the whole column
        for (let left = removed; left > 1 && chunks.length < 600; left -= 12) {
          chunks.push({
            x: rect.left + j * BIN + rand(0, BIN),
            y: base - rand(0, removed),
            vx: pushX * rand(4, 10) + rand(-40, 40),
            vy: Math.min(0, pushY * 6) - rand(20, 90),
            r: rand(2, 5), angle: rand(0, 6.28), spin: rand(-8, 8), from: el,
          });
        }
      }
    }
  }

  buildSprites();
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  window.addEventListener('pointermove', onPointer, { passive: true });
  raf = requestAnimationFrame(frame);

  return {
    update(next: WeatherOptions) {
      const prev = o;
      o = { ...defaults, ...next };
      if (prev.snowColor !== o.snowColor || prev.snowEdgeColor !== o.snowEdgeColor || prev.theme !== o.theme) buildSprites();
      if (prev.type !== o.type || prev.size !== o.size || JSON.stringify(prev.mix) !== JSON.stringify(o.mix)) parts = [];
      if (prev.collideSelector !== o.collideSelector) scanAt = 0;
      if (!o.accumulate) surfaces.forEach(s => s.pile.fill(0));
      populate();
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
    },
  };
}