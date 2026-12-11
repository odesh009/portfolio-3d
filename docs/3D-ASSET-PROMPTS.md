# 3D asset prompt pack

You are generating with Nano Banana (Gemini image). That gives you **images**, not meshes, so the pipeline
is: **Nano Banana → image-to-3D (Meshy / Tripo / Luma Genie) → GLB → `public/models/`**.

Good input images for image-to-3D have three properties: the object is isolated on a plain background, it
is lit softly from the front so the depth is unambiguous, and it has no cast shadow or ground plane. Every
prompt below ends with that instruction — do not drop it.

## Master style suffix (append to every prompt)

> Isolated single object, centred, three-quarter view, soft neutral studio lighting from the front-left,
> subtle ambient occlusion only, no cast shadow, no ground plane, no background colour beyond a flat
> light grey `#EDEDED`, no text, no logos, no watermark. Matte PBR materials with clean chamfered edges,
> game-ready silhouette, high detail, 1024x1024.

## 1. Gaming — your four

Keep these generic and unbranded: image-to-3D services and stock rules both choke on trademarks, and the
silhouette is what carries the recognition anyway.

**Counter-Strike — the bomb site prop**
> A tactical defuse kit: a worn olive-drab hard case with a black rubber handle, two latches, a coiled
> red wire visible through a small mesh window, and a stencil of three diagonal hazard stripes on the
> lid. Slightly scuffed corners, matte finish, realistic scale for a 40 cm case. + style suffix.

**Counter-Strike — the rifle silhouette (keep it abstract)**
> A stylised low-poly marksman rifle silhouette in dark graphite with copper accents, blocky receiver,
> straight magazine, skeleton stock, no manufacturer markings, no scope. Toy-like proportions, clean
> chamfers. + style suffix.

**FIFA — the ball, the boots, the gloves**
> A modern match football: 32-panel thermal-bonded surface, white with copper and deep-green curved
> accent lines, very slight wear on one panel, perfectly spherical, no brand marks. + style suffix.
> A pair of football boots, angular low-cut silhouette, matte black upper with a copper heel counter and
> six conical studs, laces loose. + style suffix.
> A pair of goalkeeper gloves, fingers slightly curled, latex palm with a fine grip texture, dark
> graphite backhand with copper knuckle band. + style suffix.

**GTA — the car**
> A low-poly 1980s-inspired muscle car, three-quarter front view, boxy proportions, wide rear haunches,
> matte deep-green paint with a copper pinstripe, chrome bumpers, five-spoke wheels, no badges, no
> licence plate text. Toy-scale die-cast feel. + style suffix.

**BGMI — the three props everybody recognises**
> A level-three tactical helmet: rounded composite shell with a clear wrap-around visor, side rails,
> chin strap, matte olive with copper buckle. + style suffix.
> A level-three tactical backpack: tall rectangular pack with two compression straps, side pouches and a
> top handle, matte graphite with an olive panel. + style suffix.
> A cast-iron frying pan used as a melee prop: heavy flat-bottom pan, short riveted handle, worn black
> seasoning on the cooking surface, no branding. + style suffix.

## 2. Photography, trekking, farming — the hobby objects

**Camera**
> A rangefinder-style mirrorless camera, compact body, silver top plate and black leatherette body,
> one 35 mm prime lens with a copper focus ring, aperture dial, hot shoe, strap lugs, no brand text.
> + style suffix.

**Trekking**
> A weathered trekking backpack with a top-lid, two side pockets, a rolled sleeping mat strapped
> underneath and a copper carabiner on the shoulder strap. + style suffix.
> A mountain ridge segment: a single stylised low-poly ridge with three peaks, stratified rock bands,
> sparse grass tufts, snow on the highest peak, presented as a diorama slab with clean vertical sides.
> + style suffix.

**Modern farming**
> A raised planting bed diorama: a rectangular weathered-timber planter with visible soil, five young
> chilli plants with broad leaves, a slim soil-moisture probe with a copper tip and a short cable running
> to a small grey sensor box clipped to the side. + style suffix.
> A small greenhouse: gabled aluminium frame, translucent polycarbonate panels, one open vent, two
> seedling trays inside, condensation on the glass. + style suffix.

**Controller**
> A modern game controller, matte graphite shell with copper thumbstick rings, two textured grips,
> D-pad on the left, four face buttons on the right, no brand marks. + style suffix.

**Desk objects (for the hero vignette)**
> A mechanical keyboard, 75% layout, dark keycaps with copper escape key, visible switch stems, aluminium
> case. + style suffix.
> A ceramic coffee mug with a thin copper rim, matte dark glaze, small handle, steam not included.
> + style suffix.

## 3. The character sheet (for image-to-3D of a person)

Image-to-3D on a human only works from a neutral pose on a plain background. Generate a **turnaround**:
front, three-quarter and side on one sheet, hands relaxed, A-pose, feet slightly apart.

> Character turnaround sheet of the same man in three views — front, three-quarter left, side left —
> standing in a relaxed A-pose with arms 20 degrees from the body, feet shoulder width. He is an Indian
> man in his early thirties: warm brown skin, short dark hair swept back with a slight quiff, full dark
> beard and moustache, brown tortoiseshell glasses, deep maroon short-sleeve shirt, dark trousers, plain
> dark sneakers. Proportions: slightly stylised, head 1.4x realistic, hands simplified but with five
> fingers, no exaggerated features. Flat light grey `#EDEDED` background, even soft studio light, no
> cast shadow, no props, no text. 1024x1024.

For the site's current sprite-based character that sheet is only needed if you want a real mesh; the
existing rendered sprite already works and costs 66 KB.

## 4. What to ask the converter for

When you feed these into Meshy or Tripo, pick:

- **Output**: GLB, PBR textures, single mesh where possible
- **Topology**: quad-dominant, target 15k-25k triangles per prop, 40k for the character
- **Scale**: real-world metres (a mug is 0.09 m tall, a football 0.22 m diameter), origin at the object's
  base centre, facing −Z
- **Textures**: 2048 max, baked ambient occlusion, no baked lighting
- **No rig** for props; for the character ask for a rig with at least an idle animation, or accept a
  static mesh and I will animate transforms only

## 5. Where they go

```
public/models/
  props/cs-defuse-kit.glb
  props/fifa-ball.glb
  props/bgmi-helmet.glb
  props/gta-car.glb
  props/camera.glb
  props/backpack.glb
  props/terrace-bed.glb
  props/greenhouse.glb
  props/controller.glb
  props/keyboard.glb
  character/om-turnaround.glb
```

Keep each file under 2 MB after conversion (Draco-compress if the tool offers it). Drop them in and tell
me which ones exist; I will place them in the ribbon nodes, the hero vignette and the hobbies grid, with
a procedural fallback for anything missing so the site never looks broken.
