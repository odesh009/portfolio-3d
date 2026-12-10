import * as THREE from 'three';
import { StationScreen } from '@/lib/worldContent';

/**
 * Generates a radial-faded floor texture with a subtle architectural grid.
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

    // Base warm studio ground color
    ctx.fillStyle = '#EAE5DC';
    ctx.fillRect(0, 0, size, size);

    // Subtle 3D floor grid
    ctx.strokeStyle = 'rgba(16, 18, 20, 0.06)';
    ctx.lineWidth = 1.25;
    const step = size / 24;
    for (let i = 0; i <= 24; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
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
