'use client';

import React, { Component, ReactNode, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

useGLTF.setDecoderPath('/draco/');

export type PropName =
  | 'camera'
  | 'football'
  | 'helmet'
  | 'backpack'
  | 'mountain'
  | 'keyboard'
  | 'mug'
  | 'frying-pan';

export const PROP_PATHS: Record<PropName, string> = {
  camera: '/models/props/camera.glb',
  football: '/models/props/football.glb',
  helmet: '/models/props/helmet.glb',
  backpack: '/models/props/backpack.glb',
  mountain: '/models/props/mountain.glb',
  keyboard: '/models/props/keyboard.glb',
  mug: '/models/props/mug.glb',
  'frying-pan': '/models/props/frying-pan.glb',
};

export const PROP_BYTES: Record<PropName, number> = {
  camera: 1_588_164,
  football: 546_684,
  helmet: 30_780,
  backpack: 217_084,
  mountain: 442_564,
  keyboard: 140_100,
  mug: 421_376,
  'frying-pan': 14_064,
};

/** Preloads a single prop GLB. Call only for props rendered by the active route. */
export function preloadProp(name: PropName): void {
  useGLTF.preload(PROP_PATHS[name]);
}

const TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'bumpMap',
  'lightMap',
] as const;

interface DimUserData {
  baseColor: THREE.Color;
  baseEnvMapIntensity: number;
}

function applyDimToGroup(group: THREE.Object3D, mix: number): void {
  const colorScale = 1 - 0.68 * mix;
  const envScale = 1 - 0.65 * mix;
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      const dimData = mat?.userData?.dimData as DimUserData | undefined;
      if (!dimData) continue;
      if (
        mat instanceof THREE.MeshStandardMaterial ||
        mat instanceof THREE.MeshBasicMaterial
      ) {
        mat.color.copy(dimData.baseColor).multiplyScalar(colorScale);
      }
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.envMapIntensity = dimData.baseEnvMapIntensity * envScale;
      }
    }
  });
}

interface PropErrorBoundaryProps {
  onError?: () => void;
  fallback?: ReactNode;
  children: ReactNode;
}

class PropErrorBoundary extends Component<
  PropErrorBoundaryProps,
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(): void {
    this.props.onError?.();
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

export interface PropModelProps {
  name: PropName;
  /** Target largest bounding dimension after normalization (default 0.5). */
  size?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  /** Optional smooth dimming factor for hover focus states. */
  dimmed?: boolean;
  /** Optional override; defaults to true only if renderer shadowMap is enabled. */
  castShadow?: boolean;
  /** Rendered if the GLB fails to load; defaults to null so callers can keep procedural props. */
  errorFallback?: ReactNode;
  onError?: () => void;
}

function PropModelInner({
  name,
  size = 0.5,
  position,
  rotation,
  scale,
  dimmed = false,
  castShadow,
}: Omit<PropModelProps, 'errorFallback' | 'onError'>) {
  const url = PROP_PATHS[name];
  const gltf = useGLTF(url);
  const { gl } = useThree();
  const hasShadowMap = castShadow ?? Boolean(gl.shadowMap?.enabled);
  const groupRef = useRef<THREE.Group>(null);
  const dimMixRef = useRef(0);

  const prepared = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const cloneMaterial = (source: THREE.Material): THREE.Material => {
      const mat = source.clone();
      for (const key of TEXTURE_KEYS) {
        const candidate = (mat as unknown as Record<string, unknown>)[key];
        if (candidate instanceof THREE.Texture) {
          const clonedTex = candidate.clone();
          clonedTex.needsUpdate = true;
          (mat as unknown as Record<string, unknown>)[key] = clonedTex;
          textures.push(clonedTex);
        }
      }

      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.metalness = Math.min(mat.metalness ?? 0, 0.35);
        mat.envMapIntensity = 0.8;
        mat.userData.dimData = {
          baseColor: mat.color.clone(),
          baseEnvMapIntensity: 0.8,
        } satisfies DimUserData;
      } else if (mat instanceof THREE.MeshBasicMaterial) {
        mat.userData.dimData = {
          baseColor: mat.color.clone(),
          baseEnvMapIntensity: 0,
        } satisfies DimUserData;
      }

      materials.push(mat);
      return mat;
    };

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = hasShadowMap;
      obj.receiveShadow = hasShadowMap;

      if (obj.geometry) {
        const clonedGeo = obj.geometry.clone();
        obj.geometry = clonedGeo;
        geometries.push(clonedGeo);
      }

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(cloneMaterial);
      } else if (obj.material) {
        obj.material = cloneMaterial(obj.material);
      }
    });

    // Normalize against an isolated wrapper so source root transforms are preserved accurately.
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const boxSize = new THREE.Vector3();
    const boxCenter = new THREE.Vector3();
    box.getSize(boxSize);
    box.getCenter(boxCenter);

    const maxDim = Math.max(boxSize.x, boxSize.y, boxSize.z);
    const normScale = maxDim > 0 && Number.isFinite(maxDim) ? size / maxDim : 1;

    const root = new THREE.Group();
    root.name = `prop-${name}`;
    root.add(cloned);
    root.scale.setScalar(normScale);
    root.position.set(
      -boxCenter.x * normScale,
      -box.min.y * normScale,
      -boxCenter.z * normScale
    );

    return {
      root,
      geometries,
      materials,
      textures,
    };
  }, [gltf.scene, hasShadowMap, name, size]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const target = dimmed ? 1 : 0;
    if (Math.abs(dimMixRef.current - target) < 0.001) {
      if (dimMixRef.current === target) return;
      dimMixRef.current = target;
    } else {
      dimMixRef.current = THREE.MathUtils.damp(
        dimMixRef.current,
        target,
        10,
        Math.min(delta, 0.05)
      );
    }
    applyDimToGroup(groupRef.current, dimMixRef.current);
  });

  useEffect(() => {
    return () => {
      for (const geo of prepared.geometries) {
        geo.dispose();
      }
      for (const mat of prepared.materials) {
        mat.dispose();
      }
      for (const tex of prepared.textures) {
        tex.dispose();
      }
    };
  }, [prepared]);

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      <primitive object={prepared.root} />
    </group>
  );
}

/**
 * Loads, normalizes (centered X/Z, resting at Y=0, max dimension = size),
 * clamps materials, and disposes GPU resources on unmount.
 * Wrap in a <Suspense> boundary at the call site.
 */
export function PropModel({
  errorFallback = null,
  onError,
  ...rest
}: PropModelProps) {
  return (
    <PropErrorBoundary onError={onError} fallback={errorFallback}>
      <PropModelInner {...rest} />
    </PropErrorBoundary>
  );
}
