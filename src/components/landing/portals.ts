export interface LandingStation {
  id: 'dossier' | 'journey' | 'work' | 'writing' | 'contact';
  index: string;
  label: string;
  href: string;
  eyebrow: string;
  caption: string;
  accent: string;
  /** Camera position when focusing this grounded station on the plinth */
  camPos: [number, number, number];
  /** Camera look-at target when focusing this station */
  camTarget: [number, number, number];
  /** World-space position of the station on the plinth (for Scout look-at & highlight) */
  stationPos: [number, number, number];
}

export const LANDING_STATIONS: LandingStation[] = [
  {
    id: 'dossier',
    index: '01',
    label: 'Dossier',
    href: '/about',
    eyebrow: 'WHO I AM RIGHT NOW',
    caption: 'Associate Specialist at Synechron · 13 Salesforce certs · full profile & stack.',
    accent: '#C97A46',
    camPos: [0.35, 1.85, 3.25],
    camTarget: [0.05, 0.72, 0.0],
    stationPos: [0.0, 0.5, 0.0],
  },
  {
    id: 'work',
    index: '02',
    label: 'Work',
    href: '/projects',
    eyebrow: '12 SHIPPED SYSTEMS',
    caption: 'Agentic AI, MCP servers, Salesforce CPQ, AWS migrations & AgriTech.',
    accent: '#6B8CFF',
    camPos: [-2.15, 1.95, 3.1],
    camTarget: [-1.45, 0.85, -0.35],
    stationPos: [-1.55, 0.5, -0.35],
  },
  {
    id: 'writing',
    index: '03',
    label: 'Writing',
    href: '/blog',
    eyebrow: 'TECHNICAL ESSAYS',
    caption: 'Notes on agent memory, MCP code reviews & production boundaries.',
    accent: '#C97A46',
    camPos: [2.15, 1.8, 3.0],
    camTarget: [1.35, 0.68, 0.25],
    stationPos: [1.35, 0.5, 0.25],
  },
  {
    id: 'journey',
    index: '04',
    label: 'Journey',
    href: '/journey',
    eyebrow: '3D CORRIDOR · 7 CHAPTERS',
    caption: 'From hardware & networking to enterprise cloud, AI agents & soil.',
    accent: '#43D98B',
    camPos: [-1.7, 1.55, 3.55],
    camTarget: [-1.15, 0.56, 0.68],
    stationPos: [-1.15, 0.5, 0.68],
  },
  {
    id: 'contact',
    index: '05',
    label: 'Contact',
    href: '/contact',
    eyebrow: 'DIRECT CHANNEL · PUNE',
    caption: 'Open to solution architecture roles & production AI agent work.',
    accent: '#43D98B',
    camPos: [2.4, 2.05, 2.85],
    camTarget: [1.7, 0.95, -0.45],
    stationPos: [1.7, 0.5, -0.45],
  },
];

export const OVERVIEW_CAMERA: {
  pos: [number, number, number];
  target: [number, number, number];
} = {
  pos: [0.35, 2.55, 5.55],
  target: [0.0, 0.68, 0.05],
};
