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
    label: 'Enterprise CRM',
    sublabel: 'LEGACY → MODERN',
    kind: 'input',
    x: 92,
    y: 180,
    metric: '11.5 YRS',
    summary: 'Modernising complex multi-org Salesforce & financial-services CRM estates with zero downtime.',
    ctaLabel: 'Explore Dossier',
    href: '/about',
    highlightEdges: ['d-legacy-arch', 'd-arch-cpq', 'd-arch-aws'],
  },
  {
    id: 'architect',
    side: 'day',
    label: 'Solution Architect',
    sublabel: 'SYNECHRON · 17 CERTS',
    kind: 'hub',
    x: 266,
    y: 180,
    metric: '17 CERTS',
    summary: 'Associate Specialist at Synechron leading enterprise Salesforce, Data Cloud, and cloud architecture.',
    ctaLabel: 'Read Full Dossier',
    href: '/about',
    highlightEdges: ['d-legacy-arch', 'd-arch-cpq', 'd-arch-aws', 'd-arch-delivery'],
  },
  {
    id: 'cpq',
    side: 'day',
    label: 'Salesforce CPQ',
    sublabel: '1000+ PRODUCTS · APEX',
    kind: 'output',
    x: 454,
    y: 78,
    metric: 'ENTERPRISE',
    summary: 'Configure-price-quote engine for 1,000+ products with layered pricing rules and LWC automation.',
    ctaLabel: 'Inspect Enterprise Work',
    href: '/projects',
    highlightEdges: ['d-legacy-arch', 'd-arch-cpq'],
  },
  {
    id: 'aws',
    side: 'day',
    label: 'AWS Cloud Estate',
    sublabel: '40% COST CUT · 99.9%',
    kind: 'output',
    x: 454,
    y: 180,
    metric: 'CLOUD',
    summary: 'Legacy on-prem estate migrated to AWS with Terraform and Docker — 40% lower infra cost at 99.9% uptime.',
    ctaLabel: 'Inspect Cloud Work',
    href: '/projects',
    highlightEdges: ['d-legacy-arch', 'd-arch-aws'],
  },
  {
    id: 'delivery',
    side: 'day',
    label: 'OAuth2 & APIs',
    sublabel: 'DATA CLOUD · MULESOFT',
    kind: 'output',
    x: 454,
    y: 282,
    metric: '1K+ / DAY',
    summary: 'Federated OAuth2 security boundaries, Razorpay payment rails (1k+/day), and enterprise APIs.',
    ctaLabel: 'See Shipped Systems',
    href: '/projects',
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
    label: 'Agent Stack',
    sublabel: 'HERMES + CLAUDE CODE',
    kind: 'input',
    x: 468,
    y: 180,
    metric: '2026',
    summary: 'Two-process control/data architecture splitting planning from isolated worktree code execution.',
    ctaLabel: 'Read Stack Essay',
    href: '/blog/personal-ai-agent-stack',
    highlightEdges: ['n-intent-hermes', 'n-hermes-mcp', 'n-hermes-hindsight'],
  },
  {
    id: 'hermes',
    side: 'night',
    label: 'Agentic AI Systems',
    sublabel: 'LANGGRAPH · ORCHESTRATOR',
    kind: 'hub',
    x: 294,
    y: 180,
    metric: 'LIVE',
    summary: 'Production multi-agent workflows, deterministic evaluation loops, and grounded tool contracts.',
    ctaLabel: 'Inspect AI Projects',
    href: '/projects',
    highlightEdges: ['n-intent-hermes', 'n-hermes-mcp', 'n-hermes-hindsight', 'n-hermes-worktree'],
  },
  {
    id: 'mcp',
    side: 'night',
    label: 'Bitbucket & Jira MCP',
    sublabel: 'PRODUCTION TOOLING',
    kind: 'output',
    x: 106,
    y: 78,
    metric: 'MCP SERVERS',
    summary: 'Model Context Protocol servers letting AI coding agents read repos, inspect PR diffs, and review tickets.',
    ctaLabel: 'Explore MCP Work',
    href: '/projects',
    highlightEdges: ['n-intent-hermes', 'n-hermes-mcp'],
  },
  {
    id: 'hindsight',
    side: 'night',
    label: 'Hindsight Memory',
    sublabel: 'RECALL · REPAIR · WIKI',
    kind: 'output',
    x: 106,
    y: 180,
    metric: '8 ESSAYS',
    summary: 'Graph memory & Obsidian wiki giving agents persistent recall, contradiction repair, and long-term state.',
    ctaLabel: 'Read Writing',
    href: '/blog',
    highlightEdges: ['n-intent-hermes', 'n-hermes-hindsight'],
  },
  {
    id: 'worktree',
    side: 'night',
    label: 'Jugaad & AgriTech',
    sublabel: 'AI GAME · IOT SOIL',
    kind: 'output',
    x: 106,
    y: 282,
    metric: 'SHIPPED',
    summary: 'Jugaad multi-character AI reasoning game alongside IoT soil moisture & weather smart-irrigation prototypes.',
    ctaLabel: 'See Live Projects',
    href: '/projects',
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
    title: 'Enterprise Cloud & Agentic AI Profile',
    world: 'both',
    targetSplit: 50,
    activeNodeId: 'architect',
    traceLabel: 'ENTERPRISE CLOUD (LEFT) ⇄ AGENTIC AI (RIGHT)',
    summary: 'By day: Synechron Solution Architect modernising Salesforce & AWS (17 certs). By night: Jugaad, MCP servers, Hindsight memory & AgriTech.',
    ctaLabel: 'Open Full Dossier',
    href: '/about',
    secondaryLabel: 'Inspect Work',
    secondaryHref: '/projects',
  },
  {
    id: 'enterprise',
    index: '02',
    shortLabel: 'Work',
    title: '12 Shipped Cloud & AI Systems',
    world: 'day',
    targetSplit: 68,
    activeNodeId: 'cpq',
    traceLabel: 'BY DAY · ENTERPRISE CRM → 17 CERTS → CPQ · AWS · OAUTH2',
    summary: '12 shipped systems: Salesforce CPQ (1,000+ products), AWS migrations (40% cost cut), Bitbucket/Jira MCP servers, Hindsight & Jugaad.',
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
    traceLabel: 'BY NIGHT · HERMES + CLAUDE CODE → MCP → HINDSIGHT WIKI',
    summary: '8 long-form engineering essays on agent stacks, graph memory, MCP pull-request reviews, and why agents fail in production.',
    ctaLabel: 'Read 8 Essays',
    href: '/blog',
  },
  {
    id: 'journey',
    index: '04',
    shortLabel: 'Journey',
    title: 'Interactive 3D Career Corridor',
    world: 'day',
    targetSplit: 66,
    activeNodeId: 'aws',
    traceLabel: 'CORRIDOR · CIRCUITS → SOFTWARE → ENTERPRISE CLOUD → AI & SOIL',
    summary: 'Walk my interactive 3D life corridor with an animated guide — from hardware roots through cloud architecture, AI, and smart farming.',
    ctaLabel: 'Walk Journey in 3D',
    href: '/journey',
  },
  {
    id: 'contact',
    index: '05',
    shortLabel: 'Contact',
    title: 'Direct Line & Dispatch Console',
    world: 'night',
    targetSplit: 34,
    activeNodeId: 'worktree',
    traceLabel: 'PUNE IST · OPEN TO ARCHITECTURE ROLES & FREELANCE AGENT WORK',
    summary: 'Building enterprise cloud platforms or production AI agents with a real deadline? Reach me directly with context.',
    ctaLabel: 'Open Dispatch Console',
    href: '/contact',
  },
];
