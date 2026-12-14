export interface DeskHotspot {
  id: string;
  label: string;
  detail: string;
  position: [number, number, number];
  size: [number, number, number];
}

export const DESK_HOTSPOTS: DeskHotspot[] = [
  {
    id: 'monitors',
    label: 'DUAL 27" MONITORS',
    detail: 'agent.log & Salesforce org.graph telemetry',
    position: [-0.05, 0.99, -0.18],
    size: [0.96, 0.32, 0.16],
  },
  {
    id: 'keyboard',
    label: 'MECH KEYBOARD',
    detail: 'Daily driver for Apex, Python & MCP servers',
    position: [-0.06, 0.72, 0.15],
    size: [0.44, 0.12, 0.2],
  },
  {
    id: 'camera',
    label: '35MM CAMERA',
    detail: 'Morning street light & Sahyadri ridges',
    position: [0.56, 0.93, -0.35],
    size: [0.28, 0.2, 0.22],
  },
  {
    id: 'mcp',
    label: 'MCP EDGE NODE',
    detail: 'Local Hindsight memory & tool boundary box',
    position: [0.36, 0.74, -0.22],
    size: [0.22, 0.12, 0.18],
  },
  {
    id: 'plant',
    label: 'BENCH PLANT',
    detail: 'Cheapest feedback loop in AgriTech engineering',
    position: [-0.58, 0.88, -0.3],
    size: [0.24, 0.34, 0.24],
  },
  {
    id: 'mug',
    label: 'FILTER COFFEE',
    detail: 'Copper mug · morning architecture sessions',
    position: [0.4, 0.76, 0.27],
    size: [0.22, 0.18, 0.22],
  },
];
