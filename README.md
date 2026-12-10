# portfolio-3d — omdeshmukh.com

The 3D rebuild of Om Deshmukh's portfolio. Replaces the older "chapters" site; that repo stays as an
archive. Same Firebase project (`circuits-to-soil-portfolio`), same domain, static export through
GitHub Actions.

## The idea

Scroll is the camera. The home page is one continuous 3D studio — desk with three monitors, server rack,
soldering bench with a terrarium, a wall of certifications, a bookcase of posts, a lit doorway. A
cartoon character of Om sits in the chair and works while you scroll. Typography sits behind the
furniture, so the desk clips into the headline.

Everything is procedural three.js (no GLB downloads, no CDN textures): the whole room, the props and the
character are built from rounded boxes, instanced details and canvas-generated textures. Page weight
stays low and the site still reads fully with WebGL off (static poster + DOM content).

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000
```

The app reads `NEXT_PUBLIC_FIREBASE_*` and `NEXT_PUBLIC_GA_MEASUREMENT_ID` at build time. For local work
any value works, e.g.:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=x NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=x \
NEXT_PUBLIC_FIREBASE_PROJECT_ID=x NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=x \
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=x NEXT_PUBLIC_FIREBASE_APP_ID=x \
NEXT_PUBLIC_GA_MEASUREMENT_ID=x npm run dev
```

Useful URL flags:

- `?debug` — dev perf HUD (fps, draw calls, triangles, device tier).

## Layout of the code

| path | what lives there |
|---|---|
| `content/world.json` | all home-page copy, stations, projects, certifications, testimonials, timeline |
| `content/blog/*.md` | posts, markdown with front-matter |
| `content/projects/projects.json` | project list used by `/projects` |
| `src/three/Studio/` | the studio scene: props, character, generated textures |
| `src/three/cameraKeyframes.ts` | one camera pose per scroll station |
| `src/three/SceneRoot.tsx` | canvas, lighting rig, post, perf probe |
| `src/components/three/SceneHost.tsx` | lazy mount, fade-in, static fallback |
| `src/hooks/useDeviceTier.ts` | `high` / `low` / `none` from capability + reduced-motion |
| `src/app/` | routes; the 3D canvas is mounted per route, content stays DOM |

## Performance rules

- First-load transfer ≤ 3 MB; three.js chunk is lazy, never in the LCP path.
- ≤ 60 draw calls per frame on `high`, ≤ 35 on `low`; DPR capped at 1.5 (1.0 on phones).
- Pause the render loop when the tab is hidden or the canvas is off-screen; dispose on route change.
- `prefers-reduced-motion` and no-WebGL both get a designed static fallback.

## Deploy

`main` → live channel on Firebase Hosting (`omdeshmukh.com`). Pull requests → preview channel.
Work happens on feature branches; never push to `main` directly.
