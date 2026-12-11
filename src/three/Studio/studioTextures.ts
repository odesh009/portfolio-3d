import * as THREE from 'three';
import { StationScreen } from '@/lib/worldContent';
import { STUDIO_PALETTE } from './palette';

/**
 * Generates a radial-faded floor texture (#E6DFD3) with a subtle architectural plank pattern.
 * Fades cleanly to alpha 0 at the edges so the studio floats over #F2EFE9.
 */
export function createFloorTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;

    // Warm floor base (wall token)
    ctx.fillStyle = STUDIO_PALETTE.wall;
    ctx.fillRect(0, 0, size, size);

    // Subtle architectural plank rows with gentle tonal variation
    const plankRows = 16;
    const rowH = size / plankRows;
    const plankW = size / 4;
    for (let r = 0; r < plankRows; r++) {
      const y = r * rowH;
      const stagger = (r % 2) * (plankW * 0.5);
      for (let c = -1; c <= 4; c++) {
        const x = c * plankW + stagger;
        if ((r + c) % 3 === 0) {
          ctx.fillStyle = 'rgba(196, 184, 166, 0.16)';
          ctx.fillRect(x, y, plankW, rowH);
        } else if ((r + c) % 3 === 1) {
          ctx.fillStyle = 'rgba(242, 237, 228, 0.14)';
          ctx.fillRect(x, y, plankW, rowH);
        }
        // Staggered cross-joint
        ctx.strokeStyle = 'rgba(16, 18, 20, 0.045)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
      // Horizontal plank seam
      ctx.strokeStyle = 'rgba(16, 18, 20, 0.06)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    // Soft radial vignette mask into transparency
    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createRadialGradient(half, half, size * 0.16, half, half, size * 0.49);
    mask.addColorStop(0.0, 'rgba(0, 0, 0, 1)');
    mask.addColorStop(0.55, 'rgba(0, 0, 0, 0.92)');
    mask.addColorStop(0.82, 'rgba(0, 0, 0, 0.35)');
    mask.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a small botanical leaf alpha texture for the potted room plant.
 */
export function createLeafTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Leaf silhouette (graphite monochrome to keep green strictly on LEDs, sprout, and monitor accent)
    ctx.fillStyle = STUDIO_PALETTE.graphite;
    ctx.beginPath();
    ctx.moveTo(64, 118);
    ctx.bezierCurveTo(22, 92, 18, 44, 64, 10);
    ctx.bezierCurveTo(110, 44, 106, 92, 64, 118);
    ctx.closePath();
    ctx.fill();

    // Subtle midrib + side veins
    ctx.strokeStyle = STUDIO_PALETTE.metal;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(64, 114);
    ctx.lineTo(64, 22);
    ctx.stroke();

    ctx.lineWidth = 1.5;
    for (const y of [44, 64, 84]) {
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.lineTo(42, y - 12);
      ctx.moveTo(64, y);
      ctx.lineTo(86, y - 12);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a small sticky-note canvas texture (tinted per instance via instanceColor).
 */
export function createStickyNoteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Subtle top adhesive band
    ctx.fillStyle = 'rgba(16, 18, 20, 0.08)';
    ctx.fillRect(0, 0, size, 18);

    // Handwritten-style note bars
    ctx.fillStyle = 'rgba(16, 18, 20, 0.55)';
    ctx.fillRect(16, 36, 78, 6);
    ctx.fillStyle = 'rgba(16, 18, 20, 0.35)';
    ctx.fillRect(16, 54, 92, 5);
    ctx.fillRect(16, 70, 64, 5);
    ctx.fillRect(16, 86, 84, 5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a small whiteboard / architectural sketch texture for the studio back wall.
 */
export function createWhiteboardTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = STUDIO_PALETTE.paper;
    ctx.fillRect(0, 0, width, height);

    // Subtle grid dots
    ctx.fillStyle = 'rgba(20, 22, 26, 0.08)';
    for (let y = 24; y < height; y += 24) {
      for (let x = 24; x < width; x += 24) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Header rule
    ctx.fillStyle = STUDIO_PALETTE.graphite;
    ctx.fillRect(22, 26, 92, 6);
    ctx.fillStyle = STUDIO_PALETTE.metal;
    ctx.fillRect(22, 38, 46, 3);

    // Architecture boxes + flow lines
    ctx.strokeStyle = STUDIO_PALETTE.graphite;
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 68, 74, 44);
    ctx.strokeRect(156, 68, 74, 44);
    ctx.strokeRect(90, 152, 76, 46);

    ctx.strokeStyle = STUDIO_PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(98, 90);
    ctx.lineTo(156, 90);
    ctx.moveTo(61, 112);
    ctx.lineTo(116, 152);
    ctx.moveTo(193, 112);
    ctx.lineTo(140, 152);
    ctx.stroke();

    // Small status dot
    ctx.fillStyle = STUDIO_PALETTE.green;
    ctx.beginPath();
    ctx.arc(216, 32, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a crisp monitor screen texture from content/world.json stations[0].screens.
 * Near-black surface with monospace typography so screens glow from afar and read up close.
 */
export function createScreenTexture(screen: StationScreen): THREE.CanvasTexture {
  const width = 512;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Near-black screen background
    ctx.fillStyle = STUDIO_PALETTE.ink;
    ctx.fillRect(0, 0, width, height);

    // Subtle top window chrome
    ctx.fillStyle = STUDIO_PALETTE.graphite;
    ctx.fillRect(0, 0, width, 42);
    ctx.strokeStyle = 'rgba(242, 239, 233, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(width, 42);
    ctx.stroke();

    // Window dots
    const dotColors = [STUDIO_PALETTE.metal, STUDIO_PALETTE.paper, STUDIO_PALETTE.green];
    dotColors.forEach((color, idx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(24 + idx * 18, 21, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Title
    ctx.fillStyle = STUDIO_PALETTE.metal;
    ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(screen.title, 86, 21);

    if (screen.id === 'salesforce') {
      // Single blue screen accent on Sales Cloud node; rest in palette paper/metal/green
      const nodes = [
        { x: 135, y: 112, label: screen.lines[0] ?? 'Sales Cloud', color: STUDIO_PALETTE.blue },
        { x: 375, y: 112, label: screen.lines[1] ?? 'Service Cloud', color: STUDIO_PALETTE.metal },
        { x: 135, y: 238, label: screen.lines[2] ?? 'Data Cloud', color: STUDIO_PALETTE.paper },
        { x: 375, y: 238, label: screen.lines[3] ?? 'Agentforce', color: STUDIO_PALETTE.green },
      ];

      // Graph edges
      ctx.strokeStyle = 'rgba(138, 143, 152, 0.5)';
      ctx.lineWidth = 2.5;
      const edges: Array<[number, number]> = [
        [0, 1],
        [0, 2],
        [1, 3],
        [2, 3],
        [0, 3],
      ];
      for (const [a, b] of edges) {
        ctx.beginPath();
        ctx.moveTo(nodes[a].x, nodes[a].y);
        ctx.lineTo(nodes[b].x, nodes[b].y);
        ctx.stroke();
      }

      // Hub center
      ctx.fillStyle = STUDIO_PALETTE.ink;
      ctx.strokeStyle = STUDIO_PALETTE.green;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(255, 175, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = STUDIO_PALETTE.green;
      ctx.beginPath();
      ctx.arc(255, 175, 6, 0, Math.PI * 2);
      ctx.fill();

      // Node pills
      for (const node of nodes) {
        const boxW = 166;
        const boxH = 44;
        ctx.fillStyle = STUDIO_PALETTE.graphite;
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(node.x - boxW / 2, node.y - boxH / 2, boxW, boxH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = STUDIO_PALETTE.paper;
        ctx.font = '600 16px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(node.label, node.x, node.y);
      }
      ctx.textAlign = 'left';
    } else {
      // Log / terminal lines
      ctx.font = '500 19px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textBaseline = 'top';
      screen.lines.forEach((line, idx) => {
        const y = 68 + idx * 44;
        if (idx === screen.lines.length - 1) {
          ctx.fillStyle = 'rgba(61, 220, 132, 0.12)';
          ctx.fillRect(18, y - 6, width - 36, 34);
        }

        const isCmd = line.startsWith('$');
        const isOk = line.includes('ok') || line.includes('retained') || line.includes('live');
        ctx.fillStyle = isCmd || isOk ? STUDIO_PALETTE.green : STUDIO_PALETTE.paper;
        ctx.fillText(line, 26, y);
      });

      // Accent bottom bar (green monitor accent + metal secondary)
      ctx.fillStyle = STUDIO_PALETTE.green;
      ctx.fillRect(26, height - 24, 110, 4);
      ctx.fillStyle = STUDIO_PALETTE.metal;
      ctx.fillRect(144, height - 24, 48, 4);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates procedural polaroid snapshot artwork for the wall board.
 */
export function createPolaroidTexture(
  variant: 'ndvi' | 'circuit' | 'rack'
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    if (variant === 'ndvi') {
      ctx.fillStyle = STUDIO_PALETTE.ink;
      ctx.fillRect(0, 0, size, size);
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const shades = [
            STUDIO_PALETTE.graphite,
            STUDIO_PALETTE.green,
            STUDIO_PALETTE.ink,
            STUDIO_PALETTE.metal,
          ];
          ctx.fillStyle = shades[(r * 3 + c) % shades.length];
          ctx.fillRect(16 + c * 38, 16 + r * 38, 32, 32);
        }
      }
      ctx.strokeStyle = STUDIO_PALETTE.paper;
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, size - 48, size - 48);
    } else if (variant === 'circuit') {
      ctx.fillStyle = STUDIO_PALETTE.ink;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = STUDIO_PALETTE.metal;
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const y = 32 + i * 38;
        ctx.beginPath();
        ctx.moveTo(18, y);
        ctx.lineTo(120, y);
        ctx.lineTo(148, y + 18);
        ctx.lineTo(238, y + 18);
        ctx.stroke();
      }
      ctx.fillStyle = STUDIO_PALETTE.graphite;
      ctx.fillRect(86, 86, 84, 84);
      ctx.strokeStyle = STUDIO_PALETTE.green;
      ctx.lineWidth = 3;
      ctx.strokeRect(86, 86, 84, 84);
    } else {
      ctx.fillStyle = STUDIO_PALETTE.ink;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = STUDIO_PALETTE.graphite;
        ctx.fillRect(24, 24 + i * 36, size - 48, 24);
        ctx.fillStyle = i % 2 === 0 ? STUDIO_PALETTE.green : STUDIO_PALETTE.paper;
        ctx.fillRect(36, 32 + i * 36, 12, 8);
        ctx.fillStyle = STUDIO_PALETTE.metal;
        ctx.fillRect(56, 32 + i * 36, 8, 8);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a framed 2D stylised cartoon portrait of Om (maroon shirt, beard, tortoiseshell glasses)
 * matching the procedural 3D character and public/images/portrait/om-portrait.jpg.
 */
export function createCartoonPortraitTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Neutral light grey studio backdrop
    ctx.fillStyle = '#DEDAD3';
    ctx.fillRect(0, 0, size, size);

    // Subtle radial highlight behind head
    const bgGrad = ctx.createRadialGradient(256, 210, 40, 256, 230, 260);
    bgGrad.addColorStop(0, 'rgba(255, 252, 246, 0.35)');
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0.04)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Maroon shirt shoulders & torso
    ctx.fillStyle = '#6B1D2C';
    ctx.beginPath();
    ctx.moveTo(46, size);
    ctx.quadraticCurveTo(64, 378, 178, 360);
    ctx.lineTo(334, 360);
    ctx.quadraticCurveTo(448, 378, 466, size);
    ctx.closePath();
    ctx.fill();

    // Shirt placket & two cream buttons
    ctx.fillStyle = '#551522';
    ctx.fillRect(246, 374, 20, size - 374);
    for (const by of [424, 480]) {
      ctx.fillStyle = '#EAE3D6';
      ctx.beginPath();
      ctx.arc(256, by, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neck
    ctx.fillStyle = '#A86D47';
    ctx.beginPath();
    ctx.roundRect(216, 298, 80, 88, 28);
    ctx.fill();

    // Shirt collar flaps
    ctx.fillStyle = '#5B1826';
    ctx.beginPath();
    ctx.moveTo(212, 344);
    ctx.lineTo(254, 386);
    ctx.lineTo(186, 404);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(300, 344);
    ctx.lineTo(258, 386);
    ctx.lineTo(326, 404);
    ctx.closePath();
    ctx.fill();

    // Ears
    ctx.fillStyle = '#A86D47';
    for (const ex of [150, 362]) {
      ctx.beginPath();
      ctx.ellipse(ex, 224, 18, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head base (rounded cartoon silhouette)
    ctx.fillStyle = '#B67B52';
    ctx.beginPath();
    ctx.roundRect(156, 114, 200, 226, 94);
    ctx.fill();

    // Swept dark hair + front-right quiff
    ctx.fillStyle = '#17181C';
    ctx.beginPath();
    ctx.moveTo(154, 206);
    ctx.quadraticCurveTo(146, 106, 220, 74);
    ctx.quadraticCurveTo(298, 52, 348, 102);
    ctx.quadraticCurveTo(372, 134, 358, 208);
    ctx.quadraticCurveTo(346, 152, 316, 138);
    ctx.quadraticCurveTo(254, 118, 190, 146);
    ctx.quadraticCurveTo(164, 164, 154, 206);
    ctx.closePath();
    ctx.fill();

    // Full dark beard following jaw & chin
    ctx.fillStyle = '#191A1E';
    ctx.beginPath();
    ctx.moveTo(156, 234);
    ctx.quadraticCurveTo(156, 346, 256, 348);
    ctx.quadraticCurveTo(356, 346, 356, 234);
    ctx.quadraticCurveTo(344, 266, 314, 276);
    ctx.quadraticCurveTo(256, 268, 198, 276);
    ctx.quadraticCurveTo(168, 266, 156, 234);
    ctx.closePath();
    ctx.fill();

    // Cheek opening so beard frames mouth cleanly
    ctx.fillStyle = '#B67B52';
    ctx.beginPath();
    ctx.ellipse(256, 274, 52, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Moustache
    ctx.fillStyle = '#17181C';
    ctx.beginPath();
    ctx.moveTo(210, 268);
    ctx.quadraticCurveTo(234, 250, 256, 258);
    ctx.quadraticCurveTo(278, 250, 302, 268);
    ctx.quadraticCurveTo(282, 278, 256, 270);
    ctx.quadraticCurveTo(230, 278, 210, 268);
    ctx.closePath();
    ctx.fill();

    // Gentle smile
    ctx.strokeStyle = '#6A382C';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(256, 280, 22, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();

    // Nose
    ctx.fillStyle = '#A06640';
    ctx.beginPath();
    ctx.roundRect(245, 208, 22, 34, 11);
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = '#17181C';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(184, 184);
    ctx.quadraticCurveTo(208, 174, 232, 182);
    ctx.moveTo(280, 182);
    ctx.quadraticCurveTo(304, 174, 328, 184);
    ctx.stroke();

    // Eyes (sclera + dark iris + highlight)
    for (const ex of [209, 303]) {
      ctx.fillStyle = '#F7F4ED';
      ctx.beginPath();
      ctx.ellipse(ex, 212, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#191412';
      ctx.beginPath();
      ctx.arc(ex, 212, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 4, 208, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tortoiseshell glasses frames + bridge + temples
    ctx.strokeStyle = '#6E3E22';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(172, 188, 72, 52, 14);
    ctx.roundRect(268, 188, 72, 52, 14);
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(244, 204);
    ctx.lineTo(268, 204);
    ctx.moveTo(156, 204);
    ctx.lineTo(172, 204);
    ctx.moveTo(340, 204);
    ctx.lineTo(356, 204);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a minimalist wall clock face texture with hands baked in (saves 2 draw calls).
 */
export function createClockFaceTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const c = size / 2;
    ctx.fillStyle = STUDIO_PALETTE.paper;
    ctx.fillRect(0, 0, size, size);

    // Subtle 12/3/6/9 ticks
    ctx.fillStyle = STUDIO_PALETTE.metal;
    ctx.fillRect(c - 2, 14, 4, 12);
    ctx.fillRect(c - 2, size - 26, 4, 12);
    ctx.fillRect(14, c - 2, 12, 4);
    ctx.fillRect(size - 26, c - 2, 12, 4);

    // Hands (~10:08)
    ctx.strokeStyle = STUDIO_PALETTE.ink;
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c - 44, c - 36);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + 34, c - 68);
    ctx.stroke();

    ctx.fillStyle = STUDIO_PALETTE.ink;
    ctx.beginPath();
    ctx.arc(c, c, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
