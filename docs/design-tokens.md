# Design Tokens

Single coherent warm-paper, graphite, and copper token system shared across the Next.js UI layer and the 3D studio scene.

## Surfaces

| Token | Value | When to use |
| --- | --- | --- |
| `--paper` | `#F4F0E8` | Default page canvas and base warm off-white substrate. |
| `--wall` | `#EDE7DB` | Secondary inset surfaces, table headers, subtle pills, and hover fills. |
| `--card` | `#FBF9F4` | Raised solid cards, panels, inputs, and elevated containers. |
| `--card-veil` | `rgba(251, 249, 244, 0.86)` | Translucent floating cards and sticky overlays positioned over the 3D canvas. |

## Text and Hairlines

| Token | Value | When to use |
| --- | --- | --- |
| `--ink` | `#14161A` | Primary headings, body text on cards, and high-emphasis controls. |
| `--graphite` | `#232629` | Secondary dark text, long-form prose copy, and strong borders. |
| `--muted` | `#6B6F76` | Captions, metadata, timestamps, and secondary UI labels. |
| `--hairline` | `#E3DCCD` | 1px card borders, section dividers, and table rules. |

## Accent and Status

| Token | Value | When to use |
| --- | --- | --- |
| `--copper` | `#B7743B` | Sole brand accent for active nav, links, focus rings, and a single key rule per viewport. |
| `--copper-soft` | `#E8D3C0` | Soft accent background tint paired with `--ink` or `--graphite` text. |
| `--success` | `#2E8B57` | Live/positive status indicators and confirmation feedback only (never decorative). |
| `--warning` | `#B4761F` | Caution or pending status indicators only. |
| `--danger` | `#A33A2B` | Error messages and destructive/failure status only. |

## 3D Material Tokens

Defined in `src/three/Studio/palette.ts` (`STUDIO_PALETTE`) and kept in sync with CSS without duplicating material-only tokens in `globals.css`.

| Token | Value | When to use |
| --- | --- | --- |
| `wood` | `#C8A57B` | Warm studio desk, shelves, and timber props in the 3D scene. |
| `metal` | `#9AA0A8` | Brushed hardware, rack rails, and metallic accents in the 3D scene. |
| `ink` | `#14161A` | Dark chassis, monitor bezels, and high-contrast 3D surfaces. |
| `paper` | `#F4F0E8` | Studio floor fade and architectural light walls in the 3D scene. |
| `copper` | `#B7743B` | Studio chair, lamp accents, and warm metallic highlights in the 3D scene. |

## Usage Rules

1. Cards and panels use `--card` or `--card-veil` with a `1px solid var(--hairline)` border, no gradients, no coloured left borders, and at most a soft 8px ambient shadow.
2. Never use pure white (`#fff`) or pure black (`#000`).
3. Body copy maintains at least 4.5:1 contrast (`--ink` or `--graphite` on `--paper`/`--card`; `--muted` on `--card` for secondary text).
4. `--copper` appears in at most one focal role per viewport; status colours (`--success`, `--warning`, `--danger`) never appear as decoration.
