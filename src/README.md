# Winter effects

Copy the `winter` folder into `src/`. Needs React 17+ and TypeScript; no other dependencies.

```tsx
import { Weather, Decorate } from './winter';

<Weather type="mix" mix={{ snow: 7, flakes: 3 }} speed={1.2} wind={-20} intensity={200} />

<div data-snow>Snow settles here</div>

<Decorate snow cap={{ position: 'center' }} lights={{ sides: ['top', 'bottom'] }}>
  <YourCard />
</Decorate>
```

Render `<Weather />` once, near the root of the app. See `types.ts` for every option and `Demo.tsx` for a working page.

## Notes
- On light backgrounds, set `snowColor="#cfe3f7"` so snow is visible.
- `<Decorate>` adds a wrapper div. Use `block` for full-width children, and `style` to move margins or flex rules to the wrapper.
- A parent with `overflow: hidden` will clip caps and lights.
- Snow collides with an element's rectangular top edge (rounded corners are not followed), including elements hidden behind a sticky header or modal.

## Turning it into a package later
`index.ts` is the public API. Add a `package.json` with `react` as a peer dependency and build with tsup.
