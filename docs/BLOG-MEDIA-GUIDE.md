# Blog Media & Animation Guide

Future blog posts in `content/blog/*.md` should explain multi-step flows, comparisons, tradeoffs, and architecture transitions using **animated diagrams** (`.png` APNG or `.gif`) stored in `public/blog/images/` rather than static text or static boxes alone.

## Why Animated PNG (`*-animated.png`)
- **24-bit crisp text & zero dithering**: Animated PNGs render sharp technical labels and dark-mode UI without 256-color GIF grain.
- **Native Markdown compatibility**: Embed directly via standard Markdown syntax (`![Alt description](/blog/images/<name>-animated.png)`). No custom React embeds are required inside `.md` files.
- **Theme cohesion**: `BlogPostClient.tsx` frames `.png`/`.gif` assets directly on the dark editorial card (`bg-[var(--surface)]`) with a mono `<figcaption>` underneath.

## Visual Tokens
Match the site's obsidian/copper editorial palette:
- Background canvas: `#0B0D11` (subtle dot grid)
- Card surface: `#12151B` / `#13161D`, hairline border `#22262E`
- Active / primary highlight: `#C97A46` (copper)
- Data / control plane: `#6B8CFF` (cobalt)
- Pass / verified state: `#4ADE80` (emerald)
- Blocked / error state: `#F87171` (coral red)

## How to Add Animations for a New Blog Post
1. Add a new scene entry in `scripts/generate-blog-animations.mjs` (`WIDTH = 880`, `HEIGHT = 430`, 4–6 clear keyframes showing each step in the system or decision flow).
2. Keep **Frame 0** meaningful on first load (show the first concrete example or active gate immediately instead of an empty blank placeholder).
3. Run the generator:
   ```bash
   node scripts/generate-blog-animations.mjs
   ```
   This outputs `public/blog/images/<name>-animated.png` (compact APNG with infinite loop).
4. Embed in `content/blog/<slug>.md`:
   ```markdown
   ![Clear sentence describing what the animation demonstrates](/blog/images/<name>-animated.png)
   ```
5. Check blog post frontmatter so `/blog` stays sorted newest-first (`date: "YYYY-MM-DD"`):
   ```yaml
   ---
   title: "..."
   date: "2026-12-18"
   excerpt: "..."
   author: "Om Deshmukh"
   tags: ["AI Agents", "Architecture"]
   featured: false
   ---
   ```
6. Run `npm run build` and verify in browser on `/blog/<slug>` that the animation plays smoothly across keyframes with zero broken assets or clipping.
