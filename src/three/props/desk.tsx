'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export type DeskVariant = 'school' | 'lab' | 'workbench' | 'studio' | 'console';

export interface DeskProps {
  variant?: DeskVariant;
  width?: number;
  height?: number;
  depth?: number;
  withLamp?: boolean;
  lampAccent?: string;
  withMat?: boolean;
  withNotebook?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getDeskParts({
  variant = 'studio',
  width = 1.5,
  height = 0.74,
  depth = 0.74,
  withLamp = false,
  lampAccent = PROP_TOKENS.copper,
  withMat = false,
  withNotebook = false,
}: Omit<DeskProps, 'position' | 'rotation'>): ColoredGeometryPart[] {
  const out: ColoredGeometryPart[] = [];
  const topThick = 0.042;
  const legH = height - topThick;
  const hw = width * 0.5 - 0.07;
  const hd = depth * 0.5 - 0.07;

  const topColor =
    variant === 'school'
      ? PROP_TOKENS.wood
      : variant === 'lab'
        ? PROP_TOKENS.chassisLight
        : variant === 'workbench'
          ? PROP_TOKENS.woodDark
          : PROP_TOKENS.surface2;

  const legColor =
    variant === 'school' || variant === 'lab'
      ? PROP_TOKENS.graphite
      : PROP_TOKENS.chassis;

  // Tabletop
  out.push({
    geometry: rbox(width, topThick, depth, 0.008),
    color: topColor,
    position: [0, height - topThick * 0.5, 0],
  });

  // Edge trim / power strip on lab & workbench
  if (variant === 'lab' || variant === 'workbench') {
    out.push({
      geometry: rbox(width * 0.9, 0.055, 0.05, 0.006),
      color: PROP_TOKENS.chassis,
      position: [0, height + 0.025, -depth * 0.42],
    });
    // Outlet sockets
    for (let i = -2; i <= 2; i++) {
      out.push({
        geometry: rbox(0.036, 0.026, 0.014, 0.003),
        color: i === 2 ? PROP_TOKENS.copper : PROP_TOKENS.paper,
        position: [i * (width * 0.16), height + 0.025, -depth * 0.39],
      });
    }
  }

  // 4 legs
  const legW = variant === 'lab' || variant === 'workbench' ? 0.048 : 0.038;
  const legPositions: Array<[number, number]> = [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ];
  for (const [lx, lz] of legPositions) {
    out.push({
      geometry: rbox(legW, legH, legW, 0.005),
      color: legColor,
      position: [lx, legH * 0.5, lz],
    });
  }

  // Crossbars / modesty panel
  out.push({
    geometry: rbox(width - 0.14, 0.028, 0.028, 0.004),
    color: legColor,
    position: [0, legH * 0.28, -hd],
  });
  if (variant === 'school') {
    out.push({
      geometry: rbox(width * 0.38, 0.12, depth * 0.72, 0.006),
      color: PROP_TOKENS.woodDark,
      position: [width * 0.24, height - topThick - 0.06, 0],
    });
    out.push({
      geometry: rbox(0.08, 0.014, 0.018, 0.003),
      color: PROP_TOKENS.brass,
      position: [width * 0.24, height - topThick - 0.06, depth * 0.365],
    });
  }

  // Anti-static mat on workbench
  if (withMat) {
    out.push({
      geometry: rbox(width * 0.58, 0.008, depth * 0.62, 0.003),
      color: PROP_TOKENS.teal,
      position: [-0.08, height + 0.004, 0.04],
    });
    // Wrist strap coil + copper snap
    out.push({
      geometry: new THREE.CylinderGeometry(0.016, 0.016, 0.006, 12),
      color: PROP_TOKENS.copper,
      position: [-width * 0.32, height + 0.01, 0.18],
    });
  }

  // Open notebook + pencil near front-right edge
  if (withNotebook) {
    out.push(
      {
        geometry: rbox(0.24, 0.014, 0.28, 0.003),
        color: PROP_TOKENS.graphite,
        position: [0.22, height + 0.007, 0.18],
        rotation: [0, -0.14, 0],
      },
      {
        geometry: rbox(0.21, 0.018, 0.26, 0.002),
        color: PROP_TOKENS.paper,
        position: [0.22, height + 0.011, 0.18],
        rotation: [0, -0.14, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.005, 0.005, 0.16, 8),
        color: PROP_TOKENS.copper,
        position: [0.35, height + 0.015, 0.2],
        rotation: [Math.PI / 2, 0, 0.25],
      }
    );
  }

  // Articulated desk lamp on back-left corner
  if (withLamp) {
    const lx = -width * 0.38;
    const lz = -depth * 0.26;
    out.push(
      {
        geometry: new THREE.CylinderGeometry(0.075, 0.085, 0.022, 16),
        color: PROP_TOKENS.chassis,
        position: [lx, height + 0.011, lz],
      },
      {
        geometry: new THREE.CylinderGeometry(0.011, 0.011, 0.28, 10),
        color: PROP_TOKENS.metal,
        position: [lx - 0.02, height + 0.14, lz - 0.02],
        rotation: [0.18, 0, 0.16],
      },
      {
        geometry: new THREE.CylinderGeometry(0.01, 0.01, 0.22, 10),
        color: PROP_TOKENS.metal,
        position: [lx + 0.03, height + 0.31, lz + 0.04],
        rotation: [-0.45, 0, -0.45],
      },
      {
        geometry: new THREE.ConeGeometry(0.075, 0.11, 16, 1, false),
        color: PROP_TOKENS.chassisLight,
        position: [lx + 0.11, height + 0.34, lz + 0.1],
        rotation: [0.42, 0, -0.48],
      },
      {
        geometry: new THREE.SphereGeometry(0.026, 10, 10),
        color: lampAccent,
        position: [lx + 0.12, height + 0.31, lz + 0.11],
      }
    );
  }

  return out;
}

export function Desk({
  variant = 'studio',
  width = 1.5,
  height = 0.74,
  depth = 0.74,
  withLamp = false,
  lampAccent = PROP_TOKENS.copper,
  withMat = false,
  withNotebook = false,
  position,
  rotation,
}: DeskProps) {
  const parts = useMemo(
    () =>
      getDeskParts({
        variant,
        width,
        height,
        depth,
        withLamp,
        lampAccent,
        withMat,
        withNotebook,
      }),
    [variant, width, height, depth, withLamp, lampAccent, withMat, withNotebook]
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.58} metalness={0.18} />;
}
