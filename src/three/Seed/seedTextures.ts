import * as THREE from 'three';

export interface SeedPcbTextures {
  emissiveMap: THREE.CanvasTexture;
  etchAlphaMap: THREE.CanvasTexture;
  pulseMap: THREE.CanvasTexture;
  glassRoughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/** Deterministic PRNG (Mulberry32) so the PCB layout is identical across renders. */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface TracePath {
  points: Array<[number, number]>;
  width: number;
  strength: number;
  isPulse: boolean;
}

interface PadNode {
  x: number;
  y: number;
  radius: number;
  hollow: boolean;
  isPulse: boolean;
}

function drawPolyline(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  width: number,
  strokeStyle: string
): void {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = strokeStyle;
  ctx.stroke();
}

function drawPad(
  ctx: CanvasRenderingContext2D,
  pad: PadNode,
  fillStyle: string,
  holeColor: string
): void {
  ctx.beginPath();
  ctx.arc(pad.x, pad.y, pad.radius, 0, Math.PI * 2);
  ctx.fillStyle = fillStyle;
  ctx.fill();

  if (pad.hollow) {
    ctx.beginPath();
    ctx.arc(pad.x, pad.y, Math.max(1.2, pad.radius * 0.44), 0, Math.PI * 2);
    ctx.fillStyle = holeColor;
    ctx.fill();
  }
}

/**
 * Generates deterministic, face-aligned PCB textures across 6 equal horizontal panels
 * matching the 6 vertical faces of the hexagonal Seed prism, plus a subtle micro-roughness
 * map for the outer smoked-glass shell (values >= 0.22 so it never reads like a flat decal).
 */
export function createSeedPcbTextures(highQuality: boolean): SeedPcbTextures {
  const width = highQuality ? 1536 : 1024;
  const height = highQuality ? 512 : 384;
  const faces = 6;
  const panelW = width / faces;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = width;
  emissiveCanvas.height = height;
  const emissiveCtx = emissiveCanvas.getContext('2d');

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = width;
  alphaCanvas.height = height;
  const alphaCtx = alphaCanvas.getContext('2d');

  const pulseCanvas = document.createElement('canvas');
  pulseCanvas.width = width;
  pulseCanvas.height = height;
  const pulseCtx = pulseCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const roughCtx = roughCanvas.getContext('2d');

  if (!emissiveCtx || !alphaCtx || !pulseCtx || !roughCtx) {
    const fallback = new THREE.CanvasTexture(emissiveCanvas);
    return {
      emissiveMap: fallback,
      etchAlphaMap: fallback,
      pulseMap: fallback,
      glassRoughnessMap: fallback,
      dispose: () => fallback.dispose(),
    };
  }

  emissiveCtx.fillStyle = '#000000';
  emissiveCtx.fillRect(0, 0, width, height);

  alphaCtx.fillStyle = '#000000';
  alphaCtx.fillRect(0, 0, width, height);

  pulseCtx.fillStyle = '#000000';
  pulseCtx.fillRect(0, 0, width, height);

  // Outer smoked glass micro-finish: base roughness ~0.92 of material roughness (0.24 * 0.92..1.08 => >= 0.22)
  roughCtx.fillStyle = 'rgb(235, 235, 235)';
  roughCtx.fillRect(0, 0, 512, 512);
  const grainRng = createRng(0x474c4153);
  for (let i = 0; i < 4200; i++) {
    const gx = grainRng() * 512;
    const gy = grainRng() * 512;
    const gw = 1 + grainRng() * 3;
    const gh = 1 + grainRng() * 2;
    const v = 216 + Math.floor(grainRng() * 38);
    roughCtx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    roughCtx.fillRect(gx, gy, gw, gh);
  }

  const rng = createRng(0x53454544);
  const scale = width / 1536;

  // Vertical UV band [0.14 .. 0.86] sits strictly on the flat face walls (leaving bevels clean)
  const bandTop = height * 0.14;
  const bandBottom = height * 0.86;
  const bandH = bandBottom - bandTop;

  for (let face = 0; face < faces; face++) {
    const panelX = face * panelW;
    const marginX = panelW * 0.16;
    const usableW = panelW - marginX * 2;
    const minX = panelX + marginX;
    const maxX = panelX + panelW - marginX;
    const centerX = panelX + panelW * 0.5;

    const traces: TracePath[] = [];
    const pads: PadNode[] = [];

    // 2-3 vertical bus rails per face; only 1 segment pulses softly on alternate faces
    const busCount = 2 + Math.floor(rng() * 2);
    for (let b = 0; b < busCount; b++) {
      const bx = minX + ((b + 0.5 + (rng() - 0.5) * 0.35) / busCount) * usableW;
      const yStart = bandTop + bandH * (0.05 + rng() * 0.14);
      const yMid = bandTop + bandH * (0.35 + rng() * 0.3);
      const yEnd = bandTop + bandH * (0.81 + rng() * 0.14);
      const jog = (rng() > 0.5 ? 1 : -1) * usableW * (0.06 + rng() * 0.09);
      const x2 = Math.max(minX, Math.min(maxX, bx + jog));
      const diagH = Math.abs(jog) * 0.9;

      const isPulse = face % 2 === 0 && b === 0;

      traces.push({
        points: [
          [bx, yStart],
          [bx, yMid - diagH * 0.5],
          [x2, yMid + diagH * 0.5],
          [x2, yEnd],
        ],
        width: (1.7 + rng() * 0.7) * scale,
        strength: isPulse ? 0.72 : 0.45 + rng() * 0.2,
        isPulse,
      });

      pads.push({ x: bx, y: yStart, radius: 3.1 * scale, hollow: true, isPulse });
      pads.push({ x: x2, y: yEnd, radius: 3.1 * scale, hollow: true, isPulse });
    }

    // Fine 45-degree Manhattan signal traces + via clusters (keep only 1 segment pulsing per face)
    const traceCount = 10 + Math.floor(rng() * 4);
    for (let t = 0; t < traceCount; t++) {
      const x1 = minX + rng() * usableW;
      const y1 = bandTop + (0.08 + rng() * 0.84) * bandH;
      const dirY = rng() > 0.5 ? 1 : -1;
      const seg1 = (0.08 + rng() * 0.18) * bandH * dirY;
      const y2 = Math.max(bandTop + 10 * scale, Math.min(bandBottom - 10 * scale, y1 + seg1));

      const shiftX = (rng() > 0.5 ? 1 : -1) * (0.12 + rng() * 0.26) * usableW;
      const x2 = Math.max(minX, Math.min(maxX, x1 + shiftX));
      const diag = Math.min(Math.abs(x2 - x1), bandH * 0.09) * Math.sign(y2 - y1 || 1);
      const y3 = Math.max(
        bandTop + 8 * scale,
        Math.min(bandBottom - 8 * scale, y2 + diag * (0.8 + rng() * 1.1))
      );

      const isPulse = face % 2 === 1 && t === 3;

      traces.push({
        points: [
          [x1, y1],
          [x1, y2],
          [x2, y2 + Math.abs(x2 - x1) * 0.45 * Math.sign(y3 - y2 || 1)],
          [x2, y3],
        ],
        width: (1.05 + rng() * 0.7) * scale,
        strength: isPulse ? 0.78 : 0.36 + rng() * 0.28,
        isPulse,
      });

      if (rng() > 0.35) {
        pads.push({
          x: x1,
          y: y1,
          radius: (2.2 + rng() * 1.2) * scale,
          hollow: rng() > 0.35,
          isPulse,
        });
      }
      if (rng() > 0.3) {
        pads.push({
          x: x2,
          y: y3,
          radius: (2.0 + rng() * 1.2) * scale,
          hollow: rng() > 0.4,
          isPulse,
        });
      }
    }

    // Small IC pad array near the center of alternate faces
    if (face % 2 === 1) {
      const chipY = bandTop + bandH * (0.42 + (rng() - 0.5) * 0.12);
      const cols = 3;
      const rows = 4;
      const pitchX = 8 * scale;
      const pitchY = 9 * scale;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = centerX + (c - (cols - 1) / 2) * pitchX;
          const py = chipY + (r - (rows - 1) / 2) * pitchY;
          pads.push({
            x: px,
            y: py,
            radius: 1.7 * scale,
            hollow: false,
            isPulse: false,
          });
        }
      }
    }

    for (const trace of traces) {
      const lum = Math.round(trace.strength * 200);
      drawPolyline(emissiveCtx, trace.points, trace.width, `rgb(${lum}, ${lum}, ${lum})`);
      drawPolyline(alphaCtx, trace.points, trace.width * 1.15, '#FFFFFF');

      if (trace.isPulse) {
        drawPolyline(pulseCtx, trace.points, trace.width * 1.1, '#FFFFFF');
      }
    }

    for (const pad of pads) {
      const lum = pad.isPulse ? 210 : 165;
      drawPad(emissiveCtx, pad, `rgb(${lum}, ${lum}, ${lum})`, '#000000');
      drawPad(alphaCtx, pad, '#FFFFFF', '#000000');
      if (pad.isPulse) {
        drawPad(pulseCtx, pad, '#FFFFFF', '#000000');
      }
    }
  }

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.ClampToEdgeWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.anisotropy = highQuality ? 8 : 4;
  emissiveMap.needsUpdate = true;

  const etchAlphaMap = new THREE.CanvasTexture(alphaCanvas);
  etchAlphaMap.colorSpace = THREE.NoColorSpace;
  etchAlphaMap.wrapS = THREE.ClampToEdgeWrapping;
  etchAlphaMap.wrapT = THREE.ClampToEdgeWrapping;
  etchAlphaMap.anisotropy = highQuality ? 8 : 4;
  etchAlphaMap.needsUpdate = true;

  const pulseMap = new THREE.CanvasTexture(pulseCanvas);
  pulseMap.colorSpace = THREE.NoColorSpace;
  pulseMap.wrapS = THREE.ClampToEdgeWrapping;
  pulseMap.wrapT = THREE.ClampToEdgeWrapping;
  pulseMap.anisotropy = highQuality ? 4 : 2;
  pulseMap.needsUpdate = true;

  const glassRoughnessMap = new THREE.CanvasTexture(roughCanvas);
  glassRoughnessMap.colorSpace = THREE.NoColorSpace;
  glassRoughnessMap.wrapS = THREE.RepeatWrapping;
  glassRoughnessMap.wrapT = THREE.RepeatWrapping;
  glassRoughnessMap.repeat.set(2, 2);
  glassRoughnessMap.needsUpdate = true;

  return {
    emissiveMap,
    etchAlphaMap,
    pulseMap,
    glassRoughnessMap,
    dispose: () => {
      emissiveMap.dispose();
      etchAlphaMap.dispose();
      pulseMap.dispose();
      glassRoughnessMap.dispose();
    },
  };
}
