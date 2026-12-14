export type WorldSide = 'day' | 'night';

export interface RouterNode {
  id: string;
  side: WorldSide;
  label: string;
  sublabel: string;
  kind: 'input' | 'hub' | 'output';
  /** Coordinates in the side graph's 560x360 viewBox */
  x: number;
  y: number;
  metric: string;
  summary: string;
  ctaLabel: string;
  href: string;
  /** Edges highlighted when this node is selected */
  highlightEdges: string[];
}

export interface RouterEdge {
  id: string;
  side: WorldSide;
  from: string;
  to: string;
  /** SVG cubic bezier path in 560x360 viewBox */
  d: string;
  label?: string;
}

export interface LandingScenario {
  id: string;
  index: string;
  shortLabel: string;
  title: string;
  world: WorldSide | 'both';
  /** Target split percentage (0..100, where higher = more Day world visible) */
  targetSplit: number;
  activeNodeId: string;
  traceLabel: string;
  summary: string;
  ctaLabel: string;
  href: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export const DAY_NODES: RouterNode[] = [
  {
    id: 'legacy',
    side: 'day',
    label: 'Legacy CRM & ERP',
    sublabel: 'MULTI-ORG INGEST',
    kind: 'input',
    x: 92,
    y: 180,
    metric: '11.5 YRS',
    summary: 'Untangling decade-old Salesforce orgs, monoliths, and compliance-heavy enterprise data flows.',
    ctaLabel: 'Explore Dossier',
    href: '/about',
    highlightEdges: ['d-legacy-arch', 'd-arch-cpq', 'd-arch-aws'],
  },
  {
    id: 'architect',
    side: 'day',
    label: 'Solution Architect',
    sublabel: 'SYNECHRON · 13 SF CERTS',
    kind: 'hub',
    x: 266,
    y: 180,
    metric: '13 CERTS',
    summary: 'Principal-level design across Salesforce Cloud, CPQ, OAuth2 security boundaries, and enterprise delivery.',
    ctaLabel: 'Read Full Dossier',
    href: '/about',
    highlightEdges: ['d-legacy-arch', 'd-arch-cpq', 'd-arch-aws', 'd-arch-delivery'],
  },
  {
    id: 'cpq',
    side: 'day',
    label: 'Salesforce CPQ',
    sublabel: 'REVENUE & CRM',
    kind: 'output',
    x: 454,
    y: 78,
    metric: 'ENTERPRISE',
    summary: 'Quote-to-cash architecture, Apex service layers, and zero-downtime CRM modernisation at scale.',
    ctaLabel: 'Inspect Enterprise Work',
    href: '/projects',
    highlightEdges: ['d-legacy-arch', 'd-arch-cpq'],
  },
  {
    id: 'aws',
    side: 'day',
    label: 'AWS Cloud & Auth',
    sublabel: 'MULTI-AZ · OAUTH2',
    kind: 'output',
    x: 454,
    y: 180,
    metric: 'CLOUD',
    summary: 'Event-driven AWS integrations, API gateways, and federated identity pipelines bridging Salesforce & cloud.',
    ctaLabel: 'Inspect Cloud Systems',
    href: '/projects',
    highlightEdges: ['d-legacy-arch', 'd-arch-aws'],
  },
  {
    id: 'delivery',
    side: 'day',
    label: 'Pune → Melbourne',
    sublabel: '11.5 YR TRACK RECORD',
    kind: 'output',
    x: 454,
    y: 282,
    metric: 'JOURNEY',
    summary: 'From hardware engineering roots to leading cross-border architecture programmes across India and Australia.',
    ctaLabel: 'Walk the Journey',
    href: '/journey',
    highlightEdges: ['d-legacy-arch', 'd-arch-delivery'],
  },
];

export const DAY_EDGES: RouterEdge[] = [
  {
    id: 'd-legacy-arch',
    side: 'day',
    from: 'legacy',
    to: 'architect',
    d: 'M 156 180 C 185 180, 185 180, 200 180',
  },
  {
    id: 'd-arch-cpq',
    side: 'day',
    from: 'architect',
    to: 'cpq',
    d: 'M 332 162 C 368 162, 360 78, 390 78',
  },
  {
    id: 'd-arch-aws',
    side: 'day',
    from: 'architect',
    to: 'aws',
    d: 'M 332 180 C 362 180, 362 180, 390 180',
  },
  {
    id: 'd-arch-delivery',
    side: 'day',
    from: 'architect',
    to: 'delivery',
    d: 'M 332 198 C 368 198, 360 282, 390 282',
  },
];

export const NIGHT_NODES: RouterNode[] = [
  {
    id: 'intent',
    side: 'night',
    label: 'User Intent / CLI',
    sublabel: 'ASYNC DISPATCH',
    kind: 'input',
    x: 468,
    y: 180,
    metric: 'LIVE',
    summary: 'Natural-language engineering intent routed into isolated, verifiable autonomous agent runs.',
    ctaLabel: 'Read Agent Notes',
    href: '/blog',
    highlightEdges: ['n-intent-hermes', 'n-hermes-mcp', 'n-hermes-hindsight'],
  },
  {
    id: 'hermes',
    side: 'night',
    label: 'Hermes Control',
    sublabel: 'AGENT ORCHESTRATOR',
    kind: 'hub',
    x: 294,
    y: 180,
    metric: 'AGENTS',
    summary: 'Control-plane orchestrator separating planning from execution via clean git-diff contracts.',
    ctaLabel: 'Inspect AI Stack',
    href: '/projects',
    highlightEdges: ['n-intent-hermes', 'n-hermes-mcp', 'n-hermes-hindsight', 'n-hermes-worktree'],
  },
  {
    id: 'mcp',
    side: 'night',
    label: 'MCP Tool Servers',
    sublabel: 'BITBUCKET · JIRA',
    kind: 'output',
    x: 106,
    y: 78,
    metric: '3 REPOS',
    summary: 'Production Model Context Protocol servers giving AI coding agents safe, scoped access to repos and tickets.',
    ctaLabel: 'Explore Shipped Work',
    href: '/projects',
    highlightEdges: ['n-intent-hermes', 'n-hermes-mcp'],
  },
  {
    id: 'hindsight',
    side: 'night',
    label: 'Hindsight Memory',
    sublabel: 'GRAPH + OBSIDIAN WIKI',
    kind: 'output',
    x: 106,
    y: 180,
    metric: '8 ESSAYS',
    summary: 'Persistent graph memory + living engineering wiki so autonomous agents remember architecture decisions.',
    ctaLabel: 'Read Engineering Writing',
    href: '/blog',
    highlightEdges: ['n-intent-hermes', 'n-hermes-hindsight'],
  },
  {
    id: 'worktree',
    side: 'night',
    label: 'Worktree Sandboxes',
    sublabel: 'CLAUDE CODE · VERIFY',
    kind: 'output',
    x: 106,
    y: 282,
    metric: 'ISOLATED',
    summary: 'Ephemeral git worktrees where agents edit, run tests, and return auditable diffs before merge.',
    ctaLabel: 'Start a Conversation',
    href: '/contact',
    highlightEdges: ['n-intent-hermes', 'n-hermes-worktree'],
  },
];

export const NIGHT_EDGES: RouterEdge[] = [
  {
    id: 'n-intent-hermes',
    side: 'night',
    from: 'intent',
    to: 'hermes',
    d: 'M 404 180 C 376 180, 376 180, 360 180',
  },
  {
    id: 'n-hermes-mcp',
    side: 'night',
    from: 'hermes',
    to: 'mcp',
    d: 'M 228 162 C 192 162, 200 78, 170 78',
  },
  {
    id: 'n-hermes-hindsight',
    side: 'night',
    from: 'hermes',
    to: 'hindsight',
    d: 'M 228 180 C 198 180, 198 180, 170 180',
  },
  {
    id: 'n-hermes-worktree',
    side: 'night',
    from: 'hermes',
    to: 'worktree',
    d: 'M 228 198 C 192 198, 200 282, 170 282',
  },
];

export const ALL_NODES: Record<string, RouterNode> = [...DAY_NODES, ...NIGHT_NODES].reduce(
  (acc, node) => {
    acc[node.id] = node;
    return acc;
  },
  {} as Record<string, RouterNode>,
);

export const LANDING_SCENARIOS: LandingScenario[] = [
  {
    id: 'dossier',
    index: '01',
    shortLabel: 'Dossier',
    title: 'Full Architect Profile',
    world: 'both',
    targetSplit: 50,
    activeNodeId: 'architect',
    traceLabel: 'SYNC · ENTERPRISE CLOUD ⇄ AGENTIC AI',
    summary: '11.5 years in Salesforce & cloud architecture by day; autonomous AI agents & MCP servers by night.',
    ctaLabel: 'Open Full Dossier',
    href: '/about',
    secondaryLabel: 'Inspect Work',
    secondaryHref: '/projects',
  },
  {
    id: 'enterprise',
    index: '02',
    shortLabel: 'Work',
    title: 'Enterprise Cloud & AI Systems',
    world: 'day',
    targetSplit: 68,
    activeNodeId: 'cpq',
    traceLabel: 'DAY ROUTE · LEGACY CRM → 13 SF CERTS → CPQ & AWS',
    summary: '12 shipped systems spanning Salesforce CPQ, AWS serverless migrations, MCP servers, and AgriTech.',
    ctaLabel: 'Inspect 12 Systems',
    href: '/projects',
  },
  {
    id: 'writing',
    index: '03',
    shortLabel: 'Writing',
    title: 'Agent Memory & Architecture Notes',
    world: 'night',
    targetSplit: 32,
    activeNodeId: 'hindsight',
    traceLabel: 'NIGHT ROUTE · INTENT → HERMES → HINDSIGHT + WIKI',
    summary: '8 deep-dive essays on agent stacks, graph memory, MCP boundaries, and real-world failure modes.',
    ctaLabel: 'Read 8 Essays',
    href: '/blog',
  },
  {
    id: 'journey',
    index: '04',
    shortLabel: 'Journey',
    title: '11.5-Year Career Corridor',
    world: 'day',
    targetSplit: 66,
    activeNodeId: 'delivery',
    traceLabel: 'DAY ROUTE · PUNE → MELBOURNE → SYNECHRON ARCHITECT',
    summary: 'Interactive 3D timeline from embedded circuits and farm telemetry to enterprise cloud leadership.',
    ctaLabel: 'Walk the Journey',
    href: '/journey',
  },
  {
    id: 'contact',
    index: '05',
    shortLabel: 'Contact',
    title: 'Architecture & AI Roles',
    world: 'night',
    targetSplit: 34,
    activeNodeId: 'worktree',
    traceLabel: 'DIRECT LINE · PUNE 18.52°N · OPEN TO ARCHITECTURE & AI ROLES',
    summary: 'Available for principal Salesforce/cloud architecture roles and high-leverage agentic AI builds.',
    ctaLabel: 'Open Signal Console',
    href: '/contact',
  },
];
