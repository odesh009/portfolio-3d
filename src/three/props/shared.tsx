'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';

export const PROP_TOKENS = {
  ground: '#0B0C0E',
  surface: '#121417',
  surface2: '#171A1E',
  chassis: '#242A34',
  chassisLight: '#343C4A',
  graphite: '#6C798E',
  graphiteCool: '#95A7C4',
  metal: '#8A8F98',
  paper: '#F2EFE9',
  cream: '#DFDBD2',
  copper: '#C97A46',
  copperBright: '#E59C68',
  copperDark: '#8A4A24',
  brass: '#C29B56',
  green: '#43D98B',
  greenDark: '#267E53',
  teal: '#3AA6A0',
  blue: '#6B8CFF',
  wood: '#B88D63',
  woodDark: '#6B4C32',
  soil: '#3B2C20',
  rubber: '#15181D',
} as const;

export function rbox(w: number, h: number, d: number, radius = 0.008, segments = 1): THREE.BufferGeometry {
  return new RoundedBoxGeometry(w, h, d, segments, radius);
}

const _groupMat = new THREE.Matrix4();
const _localMat = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();

export function transformParts(
  parts: ColoredGeometryPart[],
  position: [number, number, number] = [0, 0, 0],
  rotation: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1]
): ColoredGeometryPart[] {
  _groupMat.compose(
    _pos.set(...position),
    _quat.setFromEuler(_euler.set(...rotation)),
    _scale.set(...scale)
  );

  return parts.map((part) => {
    _localMat.compose(
      _pos.set(...(part.position ?? [0, 0, 0])),
      _quat.setFromEuler(_euler.set(...(part.rotation ?? [0, 0, 0]))),
      _scale.set(...(part.scale ?? [1, 1, 1]))
    );
    _localMat.premultiply(_groupMat);
    const outPos = new THREE.Vector3();
    const outQuat = new THREE.Quaternion();
    const outScale = new THREE.Vector3();
    const outEuler = new THREE.Euler();
    _localMat.decompose(outPos, outQuat, outScale);
    outEuler.setFromQuaternion(outQuat);

    return {
      geometry: part.geometry,
      color: part.color,
      position: [outPos.x, outPos.y, outPos.z],
      rotation: [outEuler.x, outEuler.y, outEuler.z],
      scale: [outScale.x, outScale.y, outScale.z],
    };
  });
}

export interface MergedPartsProps {
  parts: ColoredGeometryPart[];
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  roughness?: number;
  metalness?: number;
}

export function MergedPartsMesh({
  parts,
  position,
  rotation,
  scale,
  roughness = 0.56,
  metalness = 0.16,
}: MergedPartsProps) {
  const geometry = useMemo(() => mergeColoredParts(parts), [parts]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh geometry={geometry} position={position} rotation={rotation} scale={scale}>
      <meshStandardMaterial vertexColors roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

export function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
