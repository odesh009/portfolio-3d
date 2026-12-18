# portfolio-3d — omdeshmukh.com

The rebuild of Om Deshmukh's portfolio: two doors.

- **`/` — the dossier.** A dark, editorial home page with ten sections: hero, Now, the seven-beat arc
  (school → college → hardware → coding → cloud → agents → modern farming), six selected projects, a
  paper-proof numbers band, how I work in four moves, stack, writing, off the clock (photography, modern
  farming, video games, trekking), recommendations, contact.
- **`/journey` — the ribbon.** The 3D page: a single thin ribbon of light through a dark field, seven
  nodes with a small object each (book, gear, server, code brackets, cloud, chip, sprout), camera driven
  by scroll, graphite for the past, copper for now, green for the field. Four hobby trails branch off at
  the end. Reduced motion and no-WebGL users get a designed vertical timeline instead.

Plus `/projects` (twelve projects, filters, featured grid), `/blog` (index and long-form reading page),
`/photography` (masonry, designed placeholders until real frames arrive) and `/contact`.

Repo: this one (new). The old `circuits-to-soil-portfolio` repo is an archive. Same Firebase project,
same domain, static export through GitHub Actions.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000
```

The app reads `NEXT_PUBLIC_FIREBASE_*` and `NEXT_PUBLIC_GA_MEASUREMENT_ID` at build time. Locally any
value works:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=x NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=x \
NEXT_PUBLIC_FIREBASE_PROJECT_ID=x NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=x \
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=x NEXT_PUBLIC_FIREBASE_APP_ID=x \
NEXT_PUBLIC_GA_MEASUREMENT_ID=x npm run dev
```

`?debug` on the URL turns on the dev perf HUD (fps, draw calls, triangles, device tier).

## Content lives in JSON, not in components

| path | what it drives |
|---|---|
| `content/site.json` | every home-page section: hero, now, arc, numbers, work, process, stack, writing, off-clock hobbies, recommendations, contact |
| `content/journey.json` | the seven journey events and the four hobby trails |
| `content/world.json` | the twelve projects (also feeds `/projects`) |
| `content/projects/projects.json` | legacy project list, kept for compatibility |
| `content/blog/*.md` | posts, markdown with front-matter, latest-first index, and animated PNG/GIF explainers |

Editing copy means editing those files, not components.

## Writing & Blog Media Pattern

To keep technical concepts immediately scannable, new and flagship essays explain multi-step workflows, comparisons, and state transitions using **animated PNGs (APNG `.png`) or `.gif` visuals** stored under `public/blog/images/` (rather than static diagrams alone). See [docs/BLOG-MEDIA-GUIDE.md](./docs/BLOG-MEDIA-GUIDE.md) for the exact generator script, visual tokens, and markdown conventions.

## Code map

| path | what lives there |
|---|---|
| `src/styles/tokens.css` | colour, type, spacing, motion tokens — the only place hex lives |
| `src/components/dossier/` | home sections |
| `src/components/journey/` | the ribbon scene and its DOM overlay |
| `src/three/` | shared kit: props, materials, camera rigs, generated canvas textures |
| `src/hooks/useDeviceTier.ts` | `high` / `low` / `none` from capability + reduced motion |
| `src/app/` | routes; 3D mounts per route, content always stays in the DOM |
| `scripts/shots.mjs` | Playwright screenshot harness used to review every change |
| `scripts/generate-blog-animations.mjs` | Playwright + Node APNG generator for animated blog explainers (`public/blog/images/*.png`) |

## Performance rules

- three.js is lazy: it never sits in the LCP path, and only routes that use 3D load it.
- ≤ 60 draw calls per frame on `high`, ≤ 35 on `low`; DPR capped at 1.5 (1.0 on phones).
- Pause the render loop when the tab is hidden or the canvas is off screen; dispose on route change.
- `prefers-reduced-motion` and no-WebGL both get designed fallbacks, never a "your browser is old" note.

## Deploy

`main` → live channel on Firebase Hosting (`omdeshmukh.com`); pull requests → preview channel.
Work happens on feature branches, never directly on `main`. The repo needs eight Actions secrets
(`FIREBASE_SERVICE_ACCOUNT_CIRCUITS_TO_SOIL_PORTFOLIO` plus the six `NEXT_PUBLIC_FIREBASE_*` values and
`NEXT_PUBLIC_GA_MEASUREMENT_ID`) before CI can deploy.
