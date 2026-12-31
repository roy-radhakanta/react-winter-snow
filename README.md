# react-winter-snow

A React snowfall effect with snow, snowflakes, rain and Christmas decorations. Snow piles up on your UI components, slides off in small avalanches and can be brushed away with the pointer. Includes New Year effects with a snow-playing mascot, crackers and balloon text. Written in TypeScript.

- [Install](#install)
- [Quick start](#quick-start)
- [Weather](#weather)
- [Decorate](#decorate)
- [XmasTree](#xmastree)
- [New Year effects](#new-year-effects)
- [Types](#types)
- [Troubleshooting](#troubleshooting)

## Features

- Soft snow, six-arm snowflakes, rain, or a weighted mix
- Snow that piles up on components, melts, and breaks off when brushed
- Santa hat, beard, mustache and fairy lights for any component
- Christmas trees with blinking lights
- New Year mascot, fireworks and balloon greetings, added with data attributes
- Light and dark themes with custom colours
- Effects let clicks and text selection pass through

## Install

```bash
npm install react-winter-snow
```

Requires React 18 or later.

## Quick start

```tsx
import { Weather, Decorate, XmasTree } from 'react-winter-snow';

export default function App() {
  return (
    <>
      <Weather type="snow" theme="light" />

      <Decorate snow cap={{ position: 'right' }} lights>
        <button>Shop the holiday sale</button>
      </Decorate>

      <XmasTree corner="right" />
    </>
  );
}
```

Render `<Weather />` once, near the root of your app.

## Weather

Draws the falling snow or rain and the snow that settles on your components.

### What falls

| Prop | Type | Description |
|---|---|---|
| `type` | `'snow' \| 'flakes' \| 'rain' \| 'mix'` | `snow` is soft and round, `flakes` are six-arm crystals, `mix` blends types |
| `mix` | `{ snow?, flakes?, rain? }` | Weights used when `type` is `'mix'` |
| `speed` | `number` | Fall speed multiplier; `1` is natural |
| `intensity` | `number` | Particle count on a 1920 × 1080 screen; fewer on small screens |
| `wind` | `number` | Sideways drift in px/s; negative blows left |
| `size` | `number` | Particle size multiplier |
| `paused` | `boolean` | Pauses the effect |
| `zIndex` | `number` | Layer of the effect canvas. Default `9999` |
| `respectReducedMotion` | `boolean` | Hides the effect for visitors who prefer reduced motion. Default `true` |

```tsx
<Weather type="mix" mix={{ snow: 7, flakes: 3 }} speed={1.2} wind={-20} />
```

### Colours

| Prop | Type | Description |
|---|---|---|
| `theme` | `'light' \| 'dark'` | Match your page background. Default `'dark'` |
| `snowColor` | `string` | Snow fill colour; the theme picks one if omitted |
| `snowEdgeColor` | `string` | Snow outline colour; the theme picks one if omitted |
| `rainColor` | `string` | Rain colour |

```tsx
<Weather theme="light" snowColor="#e8f4ff" snowEdgeColor="#5b8fc9" />
```

### Piling up and brushing

| Prop | Type | Description |
|---|---|---|
| `collideSelector` | `string` | CSS selector for elements that snow lands on and rain splashes off |
| `accumulate` | `boolean` | Whether snow builds up |
| `pileRate` | `number` | Build-up speed. Default `1` |
| `maxDepth` | `number` | Maximum depth on an element in px. Default `40` |
| `meltRate` | `number` | Depth lost per second in px. Default `0.05` |
| `brush` | `boolean` | Moving the pointer over settled snow brushes it off |
| `avalancheDepth` | `number` | Depth in px at which snow slides off by itself. Default `32`; `0` turns it off |

Snow lands on elements wrapped in `<Decorate snow>` or marked `data-snow`:

```tsx
<Weather pileRate={3} maxDepth={60} />
<div data-snow>Snow settles here</div>
```

### Avalanche

When a pile reaches `avalancheDepth`, it gives way at its deepest point and falls. Set it for one element with `data-avalanche-depth`:

```tsx
<Weather avalancheDepth={28} maxDepth={40} />
<div data-snow data-avalanche-depth="18">Slides sooner</div>
<div data-snow data-avalanche-depth="0">Never slides</div>
```

A depth above `maxDepth` is treated as just under `maxDepth`. Small elements hold less snow, so give them a lower value.

## Decorate

Wraps a component and adds decorations that move and resize with it.

| Prop | Type | Description |
|---|---|---|
| `snow` | `boolean` | Lets snow collect on the component |
| `cap` | `boolean \| CapOptions \| CapOptions[]` | One or more Santa hats |
| `beard` | `boolean \| BeardOptions` | Santa beard and mustache |
| `lights` | `boolean \| LightsOptions \| LightsOptions[]` | One or more strands of fairy lights |
| `block` | `boolean` | Makes the wrapper a block element |
| `className`, `style` | | Applied to the wrapper |

### Santa hat (`cap`)

| Option | Description |
|---|---|
| `position` | `'left'`, `'center'` or `'right'` |
| `size` | Hat size in px |
| `color` | Hat colour |
| `offsetX`, `offsetY` | Fine adjustment in px |

### Beard and mustache (`beard`)

| Option | Default | Description |
|---|---|---|
| `position` | `'center'` | `'left'`, `'center'` or `'right'` |
| `size` | `60` | Width in px |
| `color` | `'#fff'` | Fill colour |
| `outline` | `'#cbd5e1'` | Outline colour |
| `mustache` | `true` | Shows the mustache |
| `beard` | `true` | Shows the beard |
| `offsetX`, `offsetY` | `0` | Move right and down in px |

```tsx
<Decorate beard={{ beard: false, size: 50, offsetY: -30 }}>
  <img src="/avatar.png" alt="Profile" />
</Decorate>
```

### Fairy lights (`lights`)

| Option | Default | Description |
|---|---|---|
| `sides` | `['top']` | Any of `'top'`, `'right'`, `'bottom'`, `'left'` |
| `colors` | built-in palette | Bulb colours |
| `spacing` | `28` | Distance between bulbs in px |
| `twinkle` | `1.6` | Seconds per twinkle; `0` is steady |
| `offset` | `0` | Distance outside the component in px |
| `bulbSize` | `5` | Bulb size |

```tsx
<Decorate
  lights={[
    { sides: ['top', 'bottom'], colors: ['red', 'gold', 'lime'] },
    { sides: ['bottom'], offset: 16, colors: ['violet', 'cyan'] },
  ]}
>
  <div className="card">Happy holidays</div>
</Decorate>
```

## XmasTree

| Prop | Default | Description |
|---|---|---|
| `size` | `160` | Width in px; height is 1.3 × width |
| `corner` | none | `'left'` or `'right'` pins the tree to the bottom of the screen |
| `colors` | red, yellow, blue, pink | Bulb colours |
| `snow` | `true` | Snow drift at the base, where falling snow collects |
| `snowColor` | `'#fff'` | Drift fill colour |
| `snowEdgeColor` | `'#9cc3e8'` | Drift outline colour |
| `style` | none | Extra CSS |

## New Year effects

Add a data attribute to any element. `<Weather />` must be rendered for these to show.

### Mascot

`data-newyear-people` adds a mascot in a winter sweater that plays in the snow on the element, with crackers overhead and a "Happy New Year 2027" greeting.

```tsx
<div data-newyear-people data-mascot-size="150" data-mascot-actions="walk,wave,dance">
  Our team
</div>
```

| Attribute | Default | Description |
|---|---|---|
| `data-newyear-people` | `2027` | Give it a four-digit year to change the greeting |
| `data-mascot-size` | `110` | Height in px, from 40 to 400 |
| `data-mascot-actions` | all | Comma-separated: `walk`, `wave`, `dance`, `joy`, `throw`, `kick` |
| `data-mascot-text` | `true` | `false` hides the greeting |

Leave about 1.25 × the mascot size plus 110px above the element. Without that room, the greeting appears below it.

### Balloon greeting

`data-happynewyear` shows balloon lettering with fireworks bursting around the element.

```tsx
<button data-happynewyear data-balloon-position="top">
  Celebrate
</button>
```

| Attribute | Default | Description |
|---|---|---|
| `data-happynewyear` | `2027` | Give it a four-digit year to change the bottom line |
| `data-balloon-top` | `Happy New Year` | Top line |
| `data-balloon-bottom` | the year | Bottom line; `""` hides it |
| `data-balloon-size` | `24` | Top line size in px |
| `data-balloon-bottom-size` | `38` | Bottom line size in px |
| `data-balloon-position` | `bottom` | `top`, `bottom`, `left`, `right` or `center` |
| `data-balloon-x`, `data-balloon-y` | `0` | Move right and down in px |

Lines do not wrap, so use smaller sizes on phones:

```tsx
<button
  data-happynewyear
  data-balloon-size={isMobile ? 18 : 32}
  data-balloon-bottom-size={isMobile ? 30 : 56}
  data-balloon-position={isMobile ? 'bottom' : 'right'}
>
  Celebrate
</button>
```

## Types

```ts
type Precipitation = 'snow' | 'flakes' | 'rain';
type Position = 'left' | 'center' | 'right';
type Side = 'top' | 'right' | 'bottom' | 'left';
```

The option types are `WeatherOptions`, `CapOptions`, `BeardOptions` and `LightsOptions`.

## Troubleshooting

**No snow is showing.** The falling weather is hidden when "reduce motion" is on in your system settings. On a pale background, set `theme="light"`.

**Decorations show above a modal or menu.** The hat and beard use `z-index: 10000`. Give your overlay and panel higher values.

**Snow covers content above a component.** Lower `maxDepth` or `avalancheDepth`.

**Cleared snow comes back quickly.** Lower `pileRate` or `intensity`.

**Next.js App Router.** The build includes the `'use client'` directive.

## License

MIT