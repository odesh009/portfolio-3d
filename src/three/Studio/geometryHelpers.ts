import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface ColoredGeometryPart {
  geometry: THREE.BufferGeometry;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

const _pos = new THREE.Vector3();
const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _color = new THREE.Color();

/**
 * Transforms, strips incompatible attributes, bakes linear vertex colors,
 * and merges an array of procedural BufferGeometries into a single draw call.
 * Always disposes the temporary source geometries.
 */
export function mergeColoredParts(parts: ColoredGeometryPart[]): THREE.BufferGeometry {
  const prepared: THREE.BufferGeometry[] = [];

  for (const part of parts) {
    const src = part.geometry;
    const nonIndexed = src.index ? src.toNonIndexed() : src.clone();
    src.dispose();

    _pos.set(...(part.position ?? [0, 0, 0]));
    _euler.set(...(part.rotation ?? [0, 0, 0]));
    _quat.setFromEuler(_euler);
    _scale.set(...(part.scale ?? [1, 1, 1]));
    _mat.compose(_pos, _quat, _scale);
    nonIndexed.applyMatrix4(_mat);

    for (const attrName of Object.keys(nonIndexed.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal') {
        nonIndexed.deleteAttribute(attrName);
      }
    }

    if (!nonIndexed.attributes.normal) {
      nonIndexed.computeVertexNormals();
    }

    const vertCount = nonIndexed.attributes.position.count;
    const colors = new Float32Array(vertCount * 3);
    _color.set(part.color);
    for (let i = 0; i < vertCount; i++) {
      const i3 = i * 3;
      colors[i3] = _color.r;
      colors[i3 + 1] = _color.g;
      colors[i3 + 2] = _color.b;
    }
    nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    prepared.push(nonIndexed);
  }

  const merged = mergeGeometries(prepared, false);
  for (const g of prepared) {
    g.dispose();
  }

  if (!merged) {
    return new THREE.BufferGeometry();
  }
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Creates a rounded-rectangle frame geometry (outer rounded rect minus inner cutout)
 * for stylised eyeglasses without extra textures or draw calls.
 */
export function createRoundedRectFrameGeometry(
  outerW: number,
  outerH: number,
  thickness: number,
  outerRadius: number,
  depth: number
): THREE.BufferGeometry {
  const hw = outerW / 2;
  const hh = outerH / 2;
  const r = Math.min(outerRadius, hw, hh);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const ihw = Math.max(0.004, hw - thickness);
  const ihh = Math.max(0.004, hh - thickness);
  const ir = Math.max(0.002, r - thickness * 0.7);

  const hole = new THREE.Path();
  hole.moveTo(-ihw + ir, -ihh);
  hole.lineTo(-ihw, -ihh + ir);
  hole.lineTo(-ihw, ihh - ir);
  hole.quadraticCurveTo(-ihw, ihh, -ihw + ir, ihh);
  hole.lineTo(ihw - ir, ihh);
  hole.quadraticCurveTo(ihw, ihh, ihw, ihh - ir);
  hole.lineTo(ihw, -ihh + ir);
  hole.quadraticCurveTo(ihw, -ihh, ihw - ir, -ihh);
  hole.lineTo(-ihw + ir, -ihh);

  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0018,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}
