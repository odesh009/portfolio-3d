import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { PROP_TOKENS, rbox } from './shared';

/** Room 01 (school): structured canvas school bag resting on floor */
export function getSchoolBagParts(): ColoredGeometryPart[] {
  return [
    // Main backpack body
    {
      geometry: rbox(0.30, 0.38, 0.16, 0.025),
      color: PROP_TOKENS.graphite,
      position: [0, 0.19, 0],
    },
    // Front zippered pocket
    {
      geometry: rbox(0.24, 0.20, 0.055, 0.015),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.13, 0.095],
    },
    // Copper zipper strip & buckle
    {
      geometry: rbox(0.18, 0.012, 0.012, 0.003),
      color: PROP_TOKENS.copper,
      position: [0, 0.21, 0.122],
    },
    // Top grab loop
    {
      geometry: new THREE.TorusGeometry(0.042, 0.008, 8, 14, Math.PI),
      color: PROP_TOKENS.chassis,
      position: [0, 0.385, -0.02],
    },
    // Left & right padded shoulder straps
    {
      geometry: rbox(0.045, 0.30, 0.022, 0.006),
      color: PROP_TOKENS.chassis,
      position: [-0.085, 0.20, -0.088],
      rotation: [0.06, 0, 0],
    },
    {
      geometry: rbox(0.045, 0.30, 0.022, 0.006),
      color: PROP_TOKENS.chassis,
      position: [0.085, 0.20, -0.088],
      rotation: [0.06, 0, 0],
    },
    // Side mesh pocket with notebook spine peeking out
    {
      geometry: rbox(0.026, 0.16, 0.10, 0.004),
      color: PROP_TOKENS.copperDark,
      position: [0.155, 0.12, 0],
    },
  ];
}

/** Room 01 (school): stainless sports water bottle on desk front */
export function getWaterBottleParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: new THREE.CylinderGeometry(0.036, 0.038, 0.17, 16),
      color: PROP_TOKENS.graphiteCool,
      position: [0, 0.085, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.028, 0.035, 0.026, 16),
      color: PROP_TOKENS.metal,
      position: [0, 0.182, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.026, 0.026, 0.028, 14),
      color: PROP_TOKENS.chassis,
      position: [0, 0.206, 0],
    },
    {
      geometry: new THREE.TorusGeometry(0.016, 0.004, 6, 12),
      color: PROP_TOKENS.copper,
      position: [0, 0.224, 0],
      rotation: [0, Math.PI / 2, 0],
    },
  ];
}

/** Room 02 (college): takeaway coffee cup with sleeve & lid */
export function getCoffeeCupParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: new THREE.CylinderGeometry(0.041, 0.031, 0.105, 16),
      color: PROP_TOKENS.paper,
      position: [0, 0.0525, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.039, 0.034, 0.048, 16),
      color: PROP_TOKENS.wood,
      position: [0, 0.054, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.044, 0.044, 0.014, 16),
      color: PROP_TOKENS.chassis,
      position: [0, 0.108, 0],
    },
  ];
}

/** Room 02 (college): stack of lab routing/subnet printouts with binder clip */
export function getPrintoutStackParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: rbox(0.22, 0.016, 0.28, 0.002),
      color: PROP_TOKENS.cream,
      position: [0, 0.008, 0],
    },
    {
      geometry: rbox(0.22, 0.016, 0.28, 0.002),
      color: PROP_TOKENS.paper,
      position: [0.008, 0.024, -0.006],
      rotation: [0, 0.07, 0],
    },
    {
      geometry: rbox(0.215, 0.014, 0.275, 0.002),
      color: PROP_TOKENS.paper,
      position: [-0.005, 0.039, 0.004],
      rotation: [0, -0.05, 0],
    },
    // Printed text bands & copper binder clip
    {
      geometry: rbox(0.15, 0.003, 0.016, 0.001),
      color: PROP_TOKENS.graphite,
      position: [-0.015, 0.048, -0.08],
      rotation: [0, -0.05, 0],
    },
    {
      geometry: rbox(0.12, 0.003, 0.012, 0.001),
      color: PROP_TOKENS.graphiteCool,
      position: [-0.025, 0.048, -0.03],
      rotation: [0, -0.05, 0],
    },
    {
      geometry: rbox(0.032, 0.016, 0.022, 0.003),
      color: PROP_TOKENS.copper,
      position: [0.06, 0.048, -0.12],
      rotation: [0, -0.05, 0],
    },
  ];
}

/** Room 03 (hardware): industrial floor fan in front of server rack / bench */
export function getFloorFanParts(): ColoredGeometryPart[] {
  const out: ColoredGeometryPart[] = [
    // Tubular U-base resting on floor
    {
      geometry: rbox(0.42, 0.022, 0.22, 0.006),
      color: PROP_TOKENS.chassis,
      position: [0, 0.011, 0],
    },
    // Side cradle arms
    {
      geometry: rbox(0.024, 0.24, 0.028, 0.004),
      color: PROP_TOKENS.metal,
      position: [-0.20, 0.13, 0],
    },
    {
      geometry: rbox(0.024, 0.24, 0.028, 0.004),
      color: PROP_TOKENS.metal,
      position: [0.20, 0.13, 0],
    },
    // Outer protective fan shroud ring
    {
      geometry: new THREE.TorusGeometry(0.185, 0.016, 10, 24),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.25, 0],
      rotation: [-0.18, 0, 0],
    },
    // Center motor hub
    {
      geometry: new THREE.CylinderGeometry(0.046, 0.046, 0.06, 14),
      color: PROP_TOKENS.copper,
      position: [0, 0.25, 0],
      rotation: [Math.PI / 2 - 0.18, 0, 0],
    },
  ];
  // 4 fan blades
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    out.push({
      geometry: rbox(0.048, 0.135, 0.008, 0.002),
      color: PROP_TOKENS.metal,
      position: [Math.cos(a) * 0.09, 0.25 + Math.sin(a) * 0.09, 0],
      rotation: [-0.18, 0.28, a + Math.PI / 2],
    });
  }
  return out;
}

/** Room 03 (hardware): open box of spare 3.5" server drives on workbench */
export function getSpareDrivesBoxParts(): ColoredGeometryPart[] {
  const out: ColoredGeometryPart[] = [
    // Carton walls
    { geometry: rbox(0.24, 0.014, 0.16, 0.003), color: PROP_TOKENS.woodDark, position: [0, 0.007, 0] },
    { geometry: rbox(0.24, 0.09, 0.014, 0.002), color: PROP_TOKENS.wood, position: [0, 0.045, -0.073] },
    { geometry: rbox(0.24, 0.09, 0.014, 0.002), color: PROP_TOKENS.wood, position: [0, 0.045, 0.073] },
    { geometry: rbox(0.014, 0.09, 0.14, 0.002), color: PROP_TOKENS.wood, position: [-0.113, 0.045, 0] },
    { geometry: rbox(0.014, 0.09, 0.14, 0.002), color: PROP_TOKENS.wood, position: [0.113, 0.045, 0] },
  ];
  // 3 vertical spare drives sticking out with metal top and copper/green caddy tabs
  for (let i = 0; i < 3; i++) {
    const dx = -0.065 + i * 0.065;
    out.push(
      {
        geometry: rbox(0.032, 0.13, 0.11, 0.003),
        color: PROP_TOKENS.metal,
        position: [dx, 0.072, 0],
        rotation: [0, 0, (i - 1) * 0.06],
      },
      {
        geometry: rbox(0.034, 0.022, 0.03, 0.002),
        color: i === 1 ? PROP_TOKENS.green : PROP_TOKENS.copper,
        position: [dx, 0.132, 0.04],
        rotation: [0, 0, (i - 1) * 0.06],
      }
    );
  }
  return out;
}

/** Room 04 & 05: task chair on 5-star caster base */
export function getTaskChairParts(accentColor: string = PROP_TOKENS.copper): ColoredGeometryPart[] {
  const out: ColoredGeometryPart[] = [
    {
      geometry: new THREE.CylinderGeometry(0.028, 0.028, 0.38, 10),
      color: PROP_TOKENS.metal,
      position: [0, 0.23, 0],
    },
    {
      geometry: rbox(0.44, 0.055, 0.42, 0.012),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.45, 0],
    },
    {
      geometry: rbox(0.045, 0.34, 0.035, 0.006),
      color: PROP_TOKENS.chassis,
      position: [0, 0.58, -0.20],
      rotation: [-0.14, 0, 0],
    },
    {
      geometry: rbox(0.40, 0.38, 0.05, 0.014),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.72, -0.22],
      rotation: [-0.1, 0, 0],
    },
    // Accent lumbar trim
    {
      geometry: rbox(0.32, 0.024, 0.014, 0.004),
      color: accentColor,
      position: [0, 0.60, -0.195],
    },
    // Armrests
    { geometry: rbox(0.04, 0.03, 0.24, 0.006), color: PROP_TOKENS.chassis, position: [-0.23, 0.62, 0.02] },
    { geometry: rbox(0.04, 0.03, 0.24, 0.006), color: PROP_TOKENS.chassis, position: [0.23, 0.62, 0.02] },
    { geometry: rbox(0.024, 0.16, 0.028, 0.004), color: PROP_TOKENS.metal, position: [-0.23, 0.53, 0.0] },
    { geometry: rbox(0.024, 0.16, 0.028, 0.004), color: PROP_TOKENS.metal, position: [0.23, 0.53, 0.0] },
  ];
  // 5-star legs
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    out.push({
      geometry: rbox(0.034, 0.028, 0.24, 0.005),
      color: PROP_TOKENS.chassis,
      position: [Math.sin(a) * 0.12, 0.035, Math.cos(a) * 0.12],
      rotation: [0, a, 0],
    });
  }
  return out;
}

/** Room 04 (coding): second ceramic mug with copper band on cork coaster */
export function getSecondMugParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: new THREE.CylinderGeometry(0.052, 0.052, 0.008, 16),
      color: PROP_TOKENS.wood,
      position: [0, 0.004, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.040, 0.038, 0.088, 16),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.052, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.041, 0.041, 0.016, 16),
      color: PROP_TOKENS.copper,
      position: [0, 0.082, 0],
    },
    {
      geometry: new THREE.TorusGeometry(0.024, 0.006, 8, 14, Math.PI),
      color: PROP_TOKENS.copper,
      position: [0.038, 0.054, 0],
      rotation: [0, 0, -Math.PI / 2],
    },
  ];
}

/** Room 05 (cloud) & Room 06 (agents): floor cable bridge + dual trunk cables */
export function getFloorCableRunParts(length = 1.25): ColoredGeometryPart[] {
  return [
    {
      geometry: rbox(length, 0.018, 0.16, 0.006),
      color: PROP_TOKENS.chassis,
      position: [0, 0.009, 0],
    },
    {
      geometry: rbox(length * 0.96, 0.008, 0.036, 0.002),
      color: PROP_TOKENS.copper,
      position: [0, 0.019, -0.032],
    },
    {
      geometry: rbox(length * 0.96, 0.008, 0.036, 0.002),
      color: PROP_TOKENS.teal,
      position: [0, 0.019, 0.032],
    },
  ];
}

/** Room 07 (farming): galvanized & copper watering can */
export function getWateringCanParts(): ColoredGeometryPart[] {
  return [
    // Main cylinder body
    {
      geometry: new THREE.CylinderGeometry(0.095, 0.105, 0.20, 16),
      color: PROP_TOKENS.metal,
      position: [0, 0.10, 0],
    },
    // Top partial rim
    {
      geometry: new THREE.CylinderGeometry(0.098, 0.098, 0.018, 16),
      color: PROP_TOKENS.copper,
      position: [0, 0.20, 0],
    },
    // Angled spout
    {
      geometry: new THREE.CylinderGeometry(0.012, 0.022, 0.22, 10),
      color: PROP_TOKENS.copper,
      position: [0.15, 0.15, 0],
      rotation: [0, 0, -0.78],
    },
    // Brass sprinkler rose
    {
      geometry: new THREE.CylinderGeometry(0.034, 0.014, 0.028, 12),
      color: PROP_TOKENS.brass,
      position: [0.23, 0.23, 0],
      rotation: [0, 0, -0.78],
    },
    // Top carry handle
    {
      geometry: new THREE.TorusGeometry(0.088, 0.011, 8, 16, Math.PI),
      color: PROP_TOKENS.chassisLight,
      position: [-0.02, 0.21, 0],
    },
    // Rear handle
    {
      geometry: new THREE.TorusGeometry(0.06, 0.01, 8, 14, Math.PI),
      color: PROP_TOKENS.chassisLight,
      position: [-0.105, 0.11, 0],
      rotation: [0, 0, Math.PI / 2],
    },
  ];
}

/** Room 07 (farming): burlap sack of potting soil + hand trowel */
export function getSoilSackParts(): ColoredGeometryPart[] {
  return [
    // Plump sack body
    {
      geometry: rbox(0.32, 0.36, 0.22, 0.05),
      color: PROP_TOKENS.woodDark,
      position: [0, 0.18, 0],
      rotation: [0.08, 0, -0.05],
    },
    // Label band on sack front
    {
      geometry: rbox(0.24, 0.13, 0.01, 0.003),
      color: PROP_TOKENS.cream,
      position: [0, 0.19, 0.112],
      rotation: [0.08, 0, -0.05],
    },
    {
      geometry: rbox(0.16, 0.024, 0.012, 0.002),
      color: PROP_TOKENS.greenDark,
      position: [0, 0.20, 0.116],
      rotation: [0.08, 0, -0.05],
    },
    // Gathered sack neck & twine tie
    {
      geometry: new THREE.CylinderGeometry(0.07, 0.095, 0.07, 12),
      color: PROP_TOKENS.wood,
      position: [-0.01, 0.37, -0.01],
    },
    {
      geometry: new THREE.TorusGeometry(0.075, 0.01, 6, 14),
      color: PROP_TOKENS.copper,
      position: [-0.01, 0.355, -0.01],
      rotation: [Math.PI / 2, 0, 0],
    },
    // Small hand trowel resting against sack
    {
      geometry: rbox(0.04, 0.008, 0.09, 0.003),
      color: PROP_TOKENS.metal,
      position: [0.18, 0.05, 0.08],
      rotation: [0.9, 0.2, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8),
      color: PROP_TOKENS.copper,
      position: [0.19, 0.11, 0.04],
      rotation: [0.9, 0.2, 0],
    },
  ];
}

/** Room 05 (cloud): suspended hanging pendant lamp housing */
export function getPendantLampParts(ceilingDrop = 1.05): ColoredGeometryPart[] {
  return [
    {
      geometry: new THREE.CylinderGeometry(0.06, 0.06, 0.025, 14),
      color: PROP_TOKENS.chassis,
      position: [0, ceilingDrop, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.008, 0.008, ceilingDrop, 8),
      color: PROP_TOKENS.metal,
      position: [0, ceilingDrop * 0.5, 0],
    },
    {
      geometry: new THREE.ConeGeometry(0.18, 0.14, 20, 1, false),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.04, 0],
    },
    {
      geometry: new THREE.TorusGeometry(0.176, 0.01, 8, 22),
      color: PROP_TOKENS.copper,
      position: [0, -0.028, 0],
      rotation: [Math.PI / 2, 0, 0],
    },
  ];
}

/** Room 02 (college): suspended fluorescent strip housing + hanger rods */
export function getStripLightFixtureParts(length = 1.65, drop = 0.72): ColoredGeometryPart[] {
  return [
    {
      geometry: rbox(length + 0.08, 0.045, 0.15, 0.006),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.025, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.008, 0.008, drop, 8),
      color: PROP_TOKENS.metal,
      position: [-length * 0.38, drop * 0.5 + 0.03, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.008, 0.008, drop, 8),
      color: PROP_TOKENS.metal,
      position: [length * 0.38, drop * 0.5 + 0.03, 0],
    },
  ];
}

/** Room 03 (hardware): rack LED wash bar housing + overhead patch cable loop */
export function getRackLedWashBarParts(width = 0.66): ColoredGeometryPart[] {
  return [
    {
      geometry: rbox(width, 0.032, 0.055, 0.004),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0, 0],
    },
  ];
}
