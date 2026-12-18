# Direction v3 — two doors

Rejected so far: the dark "Seed" monolith, then the light studio room with a sprite character. Both were
one-scene ideas carried by a single hero. What the owner asked for on 11 Dec:

- a home page with **many sections** and more content types (reference: himabuilds.in),
- his **hobbies** in the story (photography, video games, trekking),
- the **complete journey** as its own 3D landing page, main life events shown in 3D,
- a finish level closer to a real product site (reference: rasa.com),
- nothing copied; concept from scratch.

## The two doors

**Door 1 — `/` : the dossier.** A dense, well-made editorial page. Not a 3D playground with text on top;
a personal site that reads like a company site with taste. Sections, in order:

1. Hero — name, one line, one portrait, three live numbers, two ways in ("the work", "the journey").
2. Now — what he is doing this quarter (agent systems, Salesforce architecture, AgriTech prototypes),
   with a small live-ish status strip.
3. Selected work — 6 cards, featured first, each with a diagram or cover, category, year, one-line result.
4. Numbers — 4-6 metrics with sources in mono captions (500+ hours, 13 certs, 10+ systems, 40% cost).
5. How I work — four numbered steps (frame the constraint, build the boundary, test the failure, ship and
   explain), each with a small technical diagram. This is the Rasa-style rhythm, personal.
6. Stack — grouped mono chips, no logos wall.
7. Writing — 3 posts with their SVG covers.
8. Off the clock — hobbies: photography (a strip of 4 images), video games (a list of what he plays and
   what he is playing now), trekking (a small map/trail strip).
9. Recommendations — 3 quotes, names, roles.
10. Contact — email as the largest element, availability, socials.

3D is punctuation here, not the floor: one small persistent isometric object (a desk block or a floating
grid) that swaps per section, plus a shader-ish paper texture. Fast, cheap, never in the way.

**Door 2 — `/journey` : the ribbon.** The big 3D piece, and the reason the site is not just another
portfolio. A single continuous ribbon of light through a dark field; each main event is a marker with a
small object, a year, a title and two lines. The camera travels the ribbon as you scroll; side trails
branch off for the hobbies (a camera trail, a controller trail, a mountain trail). It ends at "now" with
a doorway into the work.

The ribbon is the story: 2009 → now, with the pivots as bends in the path. Everything factual comes from
`content/journey.json`, which the owner fills (years, titles, places, one-line notes, optional photos).

## Design language (ours, not theirs)
Paper `#F7F5F1`, ink `#14161A`, one accent (copper `#A5643A`), technical mono annotations, hairline rules,
photography treated as evidence with mono captions, and animated explainers (APNG `.png` / `.gif` under `public/blog/images/`) paired with SVG diagrams rather than stock art. The 3D in "the ribbon" is the only place that goes dark, so the two doors feel different on purpose.

## What is kept from earlier work
The tokens, the type system, the asset pipeline (character artwork), the camera/keyframe machinery, and
the scene kit (props, materials, instanced details) become the toolkit. The studio *room* stops being the
home page; parts of it move into `/journey` as small dioramas at each event.

## What I need from the owner (things I cannot generate well myself)
1. **The journey facts**: 8-12 events with year, place, what happened, one line each. Without these the
   ribbon is fiction.
2. **Hobby material**: 4-6 photographs he took, the games he actually plays (2-4 titles + what he is on
   now), 2-3 trekking photos or trail names.
3. **A real portrait**: the current one is a generated headshot; a photo he likes, landscape or square.
4. **Optional 3D**: if he wants a proper modelled character or objects (camera, controller, mountain),
   generate them as GLB (Blender export or any image-to-3D tool) and drop them in `public/models/`. I can
   build the whole journey with procedural geometry, but a real GLB character would lift it.
