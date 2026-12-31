/** New Year effects, drawn on the weather canvas. */
const PARTY = '[data-newyear-people]';
const SIGN = '[data-happynewyear]';
const COLORS = ['#ff3b30', '#ffcc00', '#34c759', '#0a84ff', '#ff6ad5', '#ffffff'];

type Action = 'walk' | 'wave' | 'dance' | 'joy' | 'throw' | 'kick';
const ACTIONS: Action[] = ['walk', 'wave', 'walk', 'dance', 'throw', 'walk', 'joy', 'kick'];
const LASTS: Record<Action, number> = { walk: 3, wave: 2.6, dance: 4, joy: 2.4, throw: 1.4, kick: 1 };
const STRIDE = 24; // length of one step, in mascot units
const FONT = 'Inter, "Segoe UI", system-ui, -apple-system, sans-serif';

interface State { age: number; next: number; x: number; dir: number; y: number; i: number; time: number; done: boolean; walk: number; pose: number[] }
interface Rocket { x: number; y: number; top: number; color: string }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string }
interface Ball { x: number; y: number; vx: number; vy: number; life: number; r: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];

export function createNewYear(
  ctx: CanvasRenderingContext2D,
  surfaceAt: (el: Element, x: number) => number | null,
  kick: (el: Element, x: number, dir: number) => void,
  theme: () => 'light' | 'dark',
) {
  let elements: Element[] = [];
  let rockets: Rocket[] = [];
  let sparks: Spark[] = [];
  let balls: Ball[] = [];
  const states = new WeakMap<Element, State>();

  const line = (color: string, width: number, ...p: number[]) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.stroke();
  };
  const dot = (color: string, x: number, y: number, r: number) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  };
  const box = (color: string, x: number, y: number, w: number, h: number, r: number) => {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.fill();
  };
  const text = (value: string, x: number, y: number, size: number, weight: number, color: string, spacing = 0) => {
    ctx.save();
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.letterSpacing = `${spacing}px`;
    if (theme() === 'dark') { ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; }
    ctx.fillStyle = color; ctx.fillText(value, x + spacing / 2, y);
    ctx.restore();
  };

  type Point = [number, number];
  // angle 0 points down, +PI/2 right, PI up
  const joint = ([x, y]: Point, angle: number, length: number): Point =>
    [x + Math.sin(angle) * length, y + Math.cos(angle) * length];

  /** A jointed person, 100 units tall. (0, 0) is between the feet, +x is the way it faces. */
  function mascot(x: number, y: number, size: number, s: State, t: number, dt: number, action: Action, progress: number) {
    // Moving actions are seen from the side, celebrations face the viewer
    const side = action === 'walk' || action === 'throw' || action === 'kick';
    let lift = 0, sway = 0;
    let hips = [-0.08, 0.08], knees = [0, 0];     // thigh angle, extra angle of the shin
    let arms = [-0.2, 0.2], elbows = [-0.1, 0.1]; // upper arm and forearm angles

    if (action === 'walk') {
      const cycle = s.walk / (STRIDE * 2);
      lift = Math.abs(Math.sin(cycle * Math.PI * 2)) * 1.2;
      [0.5, 0].forEach((shift, i) => {
        const u = (cycle + shift) % 1, v = (u - 0.5) * 2;
        // first half: the foot stays planted while the body passes over it; second half: it swings forward
        const fx = u < 0.5 ? STRIDE / 2 - u * STRIDE * 2 : -STRIDE / 2 + STRIDE * (1 - Math.cos(v * Math.PI)) / 2;
        const fy = -5 + lift - (u < 0.5 ? 0 : Math.sin(v * Math.PI) * 7);
        // two-bone leg: find the thigh and shin angles that reach the foot, knee forward
        const dy = fy + 40, reach = Math.min(36.9, Math.hypot(fx, dy));
        const thigh = Math.atan2(fx, dy) + Math.acos((19 * 19 + reach * reach - 18 * 18) / (38 * reach));
        const shin = Math.atan2(fx - Math.sin(thigh) * 19, dy - Math.cos(thigh) * 19);
        hips[i] = thigh; knees[i] = shin - thigh;
      });
      const swing = Math.cos(cycle * Math.PI * 2);
      arms = [swing * 0.45, -swing * 0.45];
      elbows = [arms[0] + 0.35, arms[1] + 0.35];
    } else if (action === 'wave') {
      arms = [-0.2, 2.65];
      elbows = [-0.05, Math.PI + Math.sin(t * 9) * 0.6];
    } else if (action === 'joy') {
      const jump = Math.abs(Math.sin(t * 5.5));
      lift = jump * 18;
      arms = [-2.3, 2.3]; elbows = [-2.85, 2.85];
      hips = [-0.1 - jump * 0.35, 0.1 + jump * 0.35];
      knees = [jump * 0.6, -jump * 0.6];
    } else if (action === 'dance') {
      const beat = Math.sin(t * 6);
      sway = beat * 4;
      lift = Math.abs(Math.cos(t * 6)) * 3;
      arms = [-1.5 - beat * 0.6, 1.5 - beat * 0.6];
      elbows = [-2.6 - beat * 0.5, 2.6 - beat * 0.5];
      hips = [-0.1 - Math.max(0, beat) * 0.5, 0.1 + Math.max(0, -beat) * 0.5];
      knees = [Math.max(0, beat) * 0.9, -Math.max(0, -beat) * 0.9];
    } else if (action === 'throw') {
      const released = progress > 0.55;
      hips = [-0.3, 0.3]; knees = [-0.1, -0.15];
      arms = [0.9, released ? 1.6 : -1.9];
      elbows = [1.3, released ? 1.8 : -2.9];
    } else {
      const swing = Math.sin(progress * Math.PI);
      hips = [-0.1, swing * 1.25]; knees = [-0.1, -swing * 0.3];
      arms = [swing * 0.9, -swing * 0.9]; elbows = [swing * 1.3, -swing * 0.5];
    }

    // ease from the last pose so actions do not snap; walking legs stay exact to avoid sliding
    const target = [...arms, ...elbows, lift, sway, ...hips, ...knees];
    const ease = Math.min(1, dt * 14);
    s.pose = target.map((v, i) => (action === 'walk' && i > 5) || s.pose[i] === undefined ? v : s.pose[i] + (v - s.pose[i]) * ease);
    const p = s.pose;
    arms = [p[0], p[1]]; elbows = [p[2], p[3]]; lift = p[4]; sway = p[5];
    hips = [p[6], p[7]]; knees = [p[8], p[9]];

    const limb = (from: Point, a: number, b: number, l1: number, l2: number, width: number, color: string) => {
      const mid = joint(from, a, l1), end = joint(mid, b, l2);
      line(color, width, from[0], from[1], mid[0], mid[1], end[0], end[1]);
      return { mid, end };
    };
    const arm = (i: number) => {
      const shoulder: Point = [(side ? 0 : i ? 11 : -11) + sway, -66];
      const { mid, end } = limb(shoulder, arms[i], elbows[i], 18, 17, 8, i ? '#c92a2a' : '#8f171d');
      line('#f1f3f5', 8.5, end[0] - (end[0] - mid[0]) * 0.2, end[1] - (end[1] - mid[1]) * 0.2, end[0], end[1]); // cuff
      dot('#f0bd94', end[0], end[1], 4.2);
      return end;
    };
    const leg = (i: number) => {
      const hip: Point = [(side ? 0 : i ? 5.5 : -5.5) + sway, -40];
      const { end } = limb(hip, hips[i], hips[i] + knees[i], 19, 18, 9, i ? '#364a6b' : '#222f45');
      box('#5c3a21', end[0] - 6, end[1] - 3, 14, 8, 4);
      box('#e9dcc9', end[0] - 6, end[1] - 4, 10, 3.5, 1.7); // boot lining
    };

    ctx.save();
    ctx.translate(x, y); ctx.scale(size / 100, size / 100);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(0, 0, 18 - lift / 3, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, -lift); ctx.scale(s.dir, 1);

    arm(0); leg(0); leg(1);

    ctx.save();
    ctx.translate(sway, 0);
    // sweater, narrower from the side
    const half = side ? 0.72 : 1;
    ctx.save();
    ctx.scale(half, 1);
    const knit = ctx.createLinearGradient(-14, 0, 14, 0);
    knit.addColorStop(0, '#a61e24'); knit.addColorStop(0.5, '#d6333a'); knit.addColorStop(1, '#b4232a');
    ctx.fillStyle = knit;
    ctx.beginPath();
    ctx.moveTo(-6, -72); ctx.quadraticCurveTo(-15, -71, -14, -62); ctx.lineTo(-11, -39);
    ctx.quadraticCurveTo(0, -35, 11, -39); ctx.lineTo(14, -62);
    ctx.quadraticCurveTo(15, -71, 6, -72); ctx.fill();
    line('#f1f3f5', 1.6, -12, -58, -8, -54, -4, -58, 0, -54, 4, -58, 8, -54, 12, -58);
    line('#2f9e44', 2.4, -11.5, -49, 11.5, -49);
    line('#f1f3f5', 3, -10, -39, 10, -39);
    ctx.restore();
    box('#e5ab83', -3.5, -76, 7, 6, 2); // neck
    line('#f1f3f5', 3.5, -5 * half, -71, side ? 1 : 0, -69, 5 * half, -71); // collar

    const happy = action === 'joy' || action === 'dance';
    const oval = (color: string, cx: number, cy: number, rx: number, ry: number) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    };
    const eye = (ex: number) => {
      dot('#2b1d16', ex, -83, 1.4);
      line('#4a2f22', 1, ex - 2, -86.5, ex + 2, -87);
    };

    if (side) {
      // head in profile, looking where it is going
      dot('#33211a', -1.5, -84, 12);
      oval('#f7c9a1', 2, -82.5, 9, 10.5);
      dot('#f7c9a1', 11, -81.5, 2.4); // nose
      oval('#33211a', -5.5, -84, 5.5, 9);
      dot('#f0bd94', -2, -82, 2.8);   // ear
      eye(6.5);
      dot('rgba(235,100,100,0.35)', 5, -78.5, 2.4);
      line('#8a3b2a', 1.2, 6, -76.5, 8, -76, 10, -77);
    } else {
      dot('#33211a', 0, -85, 12);
      dot('#f0bd94', -10.5, -83, 2.6); dot('#f0bd94', 10.5, -83, 2.6);
      oval('#f7c9a1', 0.5, -83, 10, 11);
      ctx.fillStyle = '#33211a';
      ctx.beginPath(); ctx.moveTo(-10, -86); ctx.quadraticCurveTo(-3, -96, 10, -87); ctx.quadraticCurveTo(1, -90, -10, -86); ctx.fill();
      eye(-3.5); eye(4.5);
      line('#d99a72', 1, 1, -82, 2, -79.5, 0.5, -79);
      dot('rgba(235,100,100,0.35)', -5.5, -78.5, 2.4); dot('rgba(235,100,100,0.35)', 6.5, -78.5, 2.4);
      if (happy) {
        ctx.fillStyle = '#7a2b2b';
        ctx.beginPath(); ctx.arc(0.5, -77, 3.4, 0, Math.PI); ctx.fill();
      } else {
        ctx.strokeStyle = '#8a3b2a'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0.5, -78.5, 3.4, 0.3, Math.PI - 0.3); ctx.stroke();
      }
    }
    // bobble hat, with the bobble trailing behind from the side
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath(); ctx.moveTo(-11.5, -89); ctx.bezierCurveTo(-11, -106, 11, -106, 11.5, -89); ctx.fill();
    box('#f1f3f5', -12.5, -92, 25, 5.5, 2.7);
    dot('#f1f3f5', side ? -4 : 0, -102.5, 4);
    ctx.restore();

    const hand = arm(1);
    if (action === 'throw' && progress < 0.55) dot('#ffffff', hand[0], hand[1] - 5, 4.5);
    ctx.restore();
  }

  const sprites = new Map<string, HTMLCanvasElement>();

  /** One glossy, inflated letter, drawn once at double resolution and reused. */
  function balloon(letter: string, size: number, [light, base, dark]: string[]) {
    const key = letter + size + base;
    let sprite = sprites.get(key);
    if (sprite) return sprite;
    sprite = document.createElement('canvas');
    const side = size * 2;
    sprite.width = sprite.height = side * 2;
    const c = sprite.getContext('2d')!;
    c.scale(2, 2);
    c.font = `900 ${size}px "Arial Rounded MT Bold", Nunito, ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = c.lineCap = 'round';
    const mid = side / 2;
    const foil = c.createLinearGradient(0, mid - size / 2, 0, mid + size / 2);
    foil.addColorStop(0, light); foil.addColorStop(0.55, base); foil.addColorStop(1, dark);
    // soft shadow and a darker seam give the letter volume
    c.shadowColor = 'rgba(0,0,0,0.3)'; c.shadowBlur = 8; c.shadowOffsetY = 6;
    c.strokeStyle = dark; c.lineWidth = size * 0.2; c.strokeText(letter, mid, mid);
    c.shadowColor = 'transparent';
    c.strokeStyle = c.fillStyle = foil; c.lineWidth = size * 0.13;
    c.strokeText(letter, mid, mid); c.fillText(letter, mid, mid);
    // shine, painted only where the letter already is
    c.globalCompositeOperation = 'source-atop';
    c.filter = 'blur(1px)';
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = size * 0.07;
    c.strokeText(letter, mid - size * 0.04, mid - size * 0.06);
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.beginPath(); c.ellipse(mid - size * 0.2, mid - size * 0.28, size * 0.45, size * 0.2, -0.4, 0, Math.PI * 2); c.fill();
    sprites.set(key, sprite);
    return sprite;
  }

  /** A row of letter balloons centred on (x, y), each bobbing on its own. */
  function balloonText(value: string, x: number, y: number, size: number, colors: string[], t: number) {
    ctx.font = `900 ${size}px "Arial Rounded MT Bold", Nunito, ${FONT}`;
    const letters = Array.from(value);
    const widths = letters.map(l => ctx.measureText(l).width + size * 0.14);
    let left = x - widths.reduce((a, b) => a + b, 0) / 2;
    letters.forEach((letter, i) => {
      if (letter.trim()) {
        ctx.save();
        ctx.translate(left + widths[i] / 2, y + Math.sin(t * 2.2 + i * 0.6) * 2.5);
        ctx.rotate(Math.sin(t * 1.7 + i) * 0.07);
        ctx.drawImage(balloon(letter, size, colors), -size, -size, size * 2, size * 2);
        ctx.restore();
      }
      left += widths[i];
    });
  }

  const widthOf = (value: string, size: number) => {
    ctx.font = `900 ${size}px "Arial Rounded MT Bold", Nunito, ${FONT}`;
    return Array.from(value).reduce((sum, l) => sum + ctx.measureText(l).width + size * 0.14, 0);
  };

  /** Two lines of balloons beside or over an element, placed with data-balloon-* attributes. */
  function hanging(el: Element, rect: DOMRect, first: string, second: string, w: number, t: number) {
    const number = (name: string, fallback: number) => Number(el.getAttribute(name) ?? fallback) || 0;
    const size = number('data-balloon-size', 24) || 24;
    const bottomSize = number('data-balloon-bottom-size', 38) || 38;
    const position = el.getAttribute('data-balloon-position') || 'bottom';
    const width = Math.max(widthOf(first, size), widthOf(second, bottomSize));
    const height = second ? size + bottomSize + 17 : size;

    let x = rect.left + rect.width / 2;
    let top = rect.top + rect.height / 2 - height / 2; // left, right and center
    if (position === 'bottom') top = rect.bottom + 16;
    if (position === 'top') top = rect.top - 16 - height;
    if (position === 'left') x = rect.left - 16 - width / 2;
    if (position === 'right') x = rect.right + 16 + width / 2;
    x += number('data-balloon-x', 0);
    top += number('data-balloon-y', 0);
    if (width + 16 < w) x = Math.max(width / 2 + 8, Math.min(w - width / 2 - 8, x)); // stay on screen

    const sway = Math.sin(t * 1.4) * 4;
    const y = top + size / 2;
    balloonText(first, x + sway, y, size, ['#ff9aa8', '#e8334a', '#9c0f25'], t);
    balloonText(second, x + sway * 1.6, y + (size + bottomSize) / 2 + 17, bottomSize, ['#fff3b0', '#f2b824', '#a96b06'], t + 1);
  }

  function burst(x: number, y: number, color: string, speed = 1) {
    for (let i = 0; i < 30 && sparks.length < 700; i++) {
      const a = (i / 30) * Math.PI * 2, v = rand(45, 105) * speed;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.6, 1.2), color: i % 4 ? color : '#ffd43b' });
    }
  }

  function effects(dt: number) {
    ctx.lineCap = 'round';
    rockets = rockets.filter(r => {
      r.y -= 260 * dt;
      line(r.color, 3, r.x, r.y, r.x, r.y + 14);
      if (r.y > r.top) return true;
      burst(r.x, r.y, r.color);
      return false;
    });
    sparks = sparks.filter(p => {
      p.life -= dt; p.vy += 90 * dt; p.vx *= 1 - dt; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      line(p.color, 2.5, p.x, p.y, p.x - p.vx * 0.05, p.y - p.vy * 0.05);
      return p.life > 0;
    });
    ctx.globalAlpha = 1;
    balls = balls.filter(b => {
      b.life -= dt; b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      dot('#ffffff', b.x, b.y, b.r);
      return b.life > 0;
    });
  }

  return {
    scan() { elements = Array.from(document.querySelectorAll(`${PARTY},${SIGN}`)); },

    draw(dt: number, t: number, w: number, h: number) {
      effects(dt);
      const dark = theme() === 'dark';
      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (!rect.width || rect.bottom < 0 || rect.top > h) continue; // off screen
        let s = states.get(el);
        if (!s) states.set(el, s = { age: 0, next: 0, x: rect.width / 2, dir: 1, y: 0, i: 0, time: 0, done: false, walk: 0, pose: [] });
        s.age += dt;
        const party = el.matches(PARTY);
        const attr = el.getAttribute(party ? 'data-newyear-people' : 'data-happynewyear') || '';
        const year = /^\d{4}$/.test(attr) ? attr : '2027';

        if (!party) {
          // crackers burst in place, all around the element
          if ((s.next -= dt) <= 0) {
            s.next = rand(0.3, 0.7);
            const side = Math.floor(rand(0, 4)), gap = rand(18, 50);
            const x = side === 0 ? rect.left - gap : side === 1 ? rect.right + gap : rand(rect.left, rect.right);
            const y = side === 2 ? rect.top - gap : side === 3 ? rect.bottom + gap : rand(rect.top, rect.bottom);
            burst(x, y, pick(), 0.7);
          }
          const first = el.getAttribute('data-balloon-top') ?? 'Happy New Year';
          const second = el.getAttribute('data-balloon-bottom') ?? year;
          hanging(el, rect, first, second, w, t + rect.left);
          continue;
        }

        const size = Math.max(40, Math.min(400, Number(el.getAttribute('data-mascot-size')) || 110));
        const chosen = (el.getAttribute('data-mascot-actions') || '').split(',')
          .map(a => a.trim()).filter((a): a is Action => a in LASTS);
        const list = chosen.length ? chosen : ACTIONS;

        if ((s.next -= dt) <= 0) {
          s.next = rand(0.9, 1.8);
          if (rockets.length < 30) rockets.push({ x: rect.left + rand(0, rect.width), y: rect.top - 20, top: rect.top - rand(70, 160), color: pick() });
        }

        s.time += dt;
        let action = list[s.i % list.length];
        if (s.time > LASTS[action]) {
          s.i++; s.time = 0; s.done = false;
          action = list[s.i % list.length];
        }
        const progress = s.time / LASTS[action];
        const margin = Math.min(size * 0.22, rect.width / 2);
        if (action === 'walk') { s.x += s.dir * size * 0.4 * dt; s.walk += 40 * dt; } // same speed as the planted foot
        if (s.x >= rect.width - margin) { s.x = rect.width - margin; s.dir = -1; }
        if (s.x <= margin) { s.x = margin; s.dir = 1; }
        const x = rect.left + s.x;

        if (!s.done && action === 'kick' && progress > 0.4) { s.done = true; kick(el, x + s.dir * size * 0.2, s.dir); }
        if (!s.done && action === 'throw' && progress > 0.55) {
          s.done = true;
          balls.push({ x: x + s.dir * size * 0.3, y: rect.top - size * 0.7, vx: s.dir * 220, vy: -180, life: 0.9, r: size * 0.045 });
        }

        const offset = (surfaceAt(el, x) ?? rect.top) - rect.top;
        s.y = s.age < 0.1 ? offset : s.y + (offset - s.y) * Math.min(1, dt * 10);
        mascot(x, rect.top + s.y + 2, size, s, t, dt, action, progress);

        if (el.getAttribute('data-newyear-people-text') === 'false') continue; // no greeting

        // greeting fades in above the mascot, or below the element near the top of the page
        const fade = Math.min(1, Math.max(0, s.age - 0.6));
        const gap = size * 1.25 + 80;
        const y = rect.top < gap + 30 ? rect.bottom + 34 : rect.top - gap;
        const center = Math.max(140, Math.min(w - 140, rect.left + rect.width / 2));
        ctx.save();
        ctx.globalAlpha = fade;
        text('HAPPY NEW YEAR', center, y - 14 + (1 - fade) * 8, 15, 600, dark ? '#ffffff' : '#1f2a44', 5);
        text(year, center, y + 20 + (1 - fade) * 8, 40, 700, dark ? '#f6c85f' : '#a86f12', 3);
        ctx.restore();
      }
    },
  };
}