import * as THREE from 'three';
import { StationScreen } from '@/lib/worldContent';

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

    // Warm floor base (#e6dfd3)
    ctx.fillStyle = '#E6DFD3';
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

    // Leaf silhouette
    ctx.fillStyle = '#4A6B53';
    ctx.beginPath();
    ctx.moveTo(64, 118);
    ctx.bezierCurveTo(22, 92, 18, 44, 64, 10);
    ctx.bezierCurveTo(110, 44, 106, 92, 64, 118);
    ctx.closePath();
    ctx.fill();

    // Subtle midrib + side veins
    ctx.strokeStyle = '#6A8B71';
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
    ctx.fillStyle = '#F7F4EE';
    ctx.fillRect(0, 0, width, height);

    // Subtle grid dots
    ctx.fillStyle = 'rgba(16, 18, 20, 0.08)';
    for (let y = 24; y < height; y += 24) {
      for (let x = 24; x < width; x += 24) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Header rule
    ctx.fillStyle = '#2A2E34';
    ctx.fillRect(22, 26, 92, 6);
    ctx.fillStyle = '#2F5BFF';
    ctx.fillRect(22, 38, 46, 3);

    // Architecture boxes + flow lines
    ctx.strokeStyle = '#2A2E34';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 68, 74, 44);
    ctx.strokeRect(156, 68, 74, 44);
    ctx.strokeRect(90, 152, 76, 46);

    ctx.strokeStyle = '#B87333';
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
    ctx.fillStyle = '#3DDC84';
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
    ctx.fillStyle = '#0D1014';
    ctx.fillRect(0, 0, width, height);

    // Subtle top window chrome
    ctx.fillStyle = '#151A20';
    ctx.fillRect(0, 0, width, 42);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(width, 42);
    ctx.stroke();

    // Window dots
    const dotColors = ['#B87333', '#3DDC84', '#2F5BFF'];
    dotColors.forEach((color, idx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(24 + idx * 18, 21, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Title
    ctx.fillStyle = '#B7C0BA';
    ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(screen.title, 86, 21);

    if (screen.id === 'salesforce') {
      // Draw connected org architecture nodes using screen.lines
      const nodes = [
        { x: 135, y: 112, label: screen.lines[0] ?? 'Sales Cloud', color: '#2F5BFF' },
        { x: 375, y: 112, label: screen.lines[1] ?? 'Service Cloud', color: '#B87333' },
        { x: 135, y: 238, label: screen.lines[2] ?? 'Data Cloud', color: '#E0A46A' },
        { x: 375, y: 238, label: screen.lines[3] ?? 'Agentforce', color: '#3DDC84' },
      ];

      // Graph edges
      ctx.strokeStyle = 'rgba(61, 220, 132, 0.55)';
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
      ctx.fillStyle = '#0D1014';
      ctx.strokeStyle = '#3DDC84';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(255, 175, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3DDC84';
      ctx.beginPath();
      ctx.arc(255, 175, 6, 0, Math.PI * 2);
      ctx.fill();

      // Node pills
      for (const node of nodes) {
        const boxW = 166;
        const boxH = 44;
        ctx.fillStyle = '#151B22';
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(node.x - boxW / 2, node.y - boxH / 2, boxW, boxH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F2EFE9';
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
        // Subtle row highlight for active status
        if (idx === screen.lines.length - 1) {
          ctx.fillStyle = 'rgba(61, 220, 132, 0.12)';
          ctx.fillRect(18, y - 6, width - 36, 34);
        }

        const isCmd = line.startsWith('$');
        const isOk = line.includes('ok') || line.includes('retained') || line.includes('live');
        ctx.fillStyle = isCmd ? '#3DDC84' : isOk ? '#8EF0B8' : '#E7E4DC';
        ctx.fillText(line, 26, y);
      });

      // Accent bottom bar
      ctx.fillStyle = screen.id === 'terminal' ? '#2F5BFF' : '#3DDC84';
      ctx.fillRect(26, height - 24, 110, 4);
      ctx.fillStyle = '#B87333';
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
      ctx.fillStyle = '#143326';
      ctx.fillRect(0, 0, size, size);
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          const shades = ['#2E8B57', '#3DDC84', '#1F5C3F', '#B87333'];
          ctx.fillStyle = shades[(r * 3 + c) % shades.length];
          ctx.fillRect(16 + c * 38, 16 + r * 38, 32, 32);
        }
      }
      ctx.strokeStyle = '#F2EFE9';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, size - 48, size - 48);
    } else if (variant === 'circuit') {
      ctx.fillStyle = '#122E27';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#B87333';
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
      ctx.fillStyle = '#20242A';
      ctx.fillRect(86, 86, 84, 84);
      ctx.strokeStyle = '#3DDC84';
      ctx.lineWidth = 3;
      ctx.strokeRect(86, 86, 84, 84);
    } else {
      ctx.fillStyle = '#16191D';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = '#242930';
        ctx.fillRect(24, 24 + i * 36, size - 48, 24);
        ctx.fillStyle = i % 2 === 0 ? '#3DDC84' : '#B87333';
        ctx.fillRect(36, 32 + i * 36, 12, 8);
        ctx.fillStyle = '#2F5BFF';
        ctx.fillRect(56, 32 + i * 36, 8, 8);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
