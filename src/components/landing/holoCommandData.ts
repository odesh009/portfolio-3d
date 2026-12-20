export type HoloDomainId = 'all' | 'code' | 'cloud' | 'ai';

export interface HoloDomainConfig {
  id: HoloDomainId;
  code: string;
  label: string;
  shortLabel: string;
  accent: string;
  secondaryAccent: string;
  tagline: string;
  metrics: { label: string; value: string }[];
  stack: string[];
  summary: string;
  targetSectorId: string;
}

export interface CommandSector {
  id: string;
  index: string;
  code: string;
  shortLabel: string;
  title: string;
  domain: HoloDomainId;
  accent: string;
  traceLabel: string;
  summary: string;
  highlights: string[];
  ctaLabel: string;
  href: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export function getHoloDomains(essayCount: number): Record<HoloDomainId, HoloDomainConfig> {
  return {
  all: {
    id: 'all',
    code: 'SYS // ALL CHANNELS',
    label: 'Unified Core',
    shortLabel: 'All',
    accent: '#22D3EE',
    secondaryAccent: '#60A5FA',
    tagline: 'Code · Enterprise Cloud · Agentic AI',
    metrics: [
      { label: 'Production', value: '11.5 YRS' },
      { label: 'Certs Held', value: '17' },
      { label: 'Shipped', value: '12 SYS' },
    ],
    stack: ['Salesforce', 'AWS', 'Python', 'TypeScript', 'LangGraph', 'MCP'],
    summary:
      'Solution Architect at Synechron modernising enterprise Salesforce & AWS clouds by day, building autonomous AI agents, MCP tooling, and AgriTech prototypes by night.',
    targetSectorId: 'about',
  },
  code: {
    id: 'code',
    code: 'CH-01 // CODE KERNEL',
    label: 'Engineering & Code',
    shortLabel: 'Code',
    accent: '#22D3EE',
    secondaryAccent: '#34D399',
    tagline: 'Python · TypeScript · Apex · FastAPI · Next.js',
    metrics: [
      { label: 'Hours Saved', value: '500+' },
      { label: 'Turnaround', value: '3W → 1W' },
      { label: 'Live Builds', value: '4 OWN' },
    ],
    stack: ['Python', 'TypeScript', 'Apex / LWC', 'FastAPI', 'Terraform', 'Docker'],
    summary:
      'Started at bare-metal networking and Java; now shipping reusable enterprise assets, high-throughput APIs, interactive 3D web apps, and deterministic agent code.',
    targetSectorId: 'work',
  },
  cloud: {
    id: 'cloud',
    code: 'CH-02 // CLOUD CORE',
    label: 'Enterprise Cloud',
    shortLabel: 'Cloud',
    accent: '#60A5FA',
    secondaryAccent: '#22D3EE',
    tagline: 'Salesforce · CPQ · Data Cloud · AWS · OAuth2',
    metrics: [
      { label: 'SF Certs', value: '13' },
      { label: 'AWS Cost', value: '-40%' },
      { label: 'Uptime', value: '99.9%' },
    ],
    stack: ['Salesforce CPQ', 'Application Architect', 'AWS', 'Data Cloud', 'MuleSoft', 'OAuth2'],
    summary:
      '13 Salesforce certifications including Application & Data Architect. Migrated legacy estates to AWS (-40% infra cost), priced 1,000+ CPQ products, and secured 1k+ daily payment rails.',
    targetSectorId: 'about',
  },
  ai: {
    id: 'ai',
    code: 'CH-03 // AGENTIC AI',
    label: 'Agentic AI & MCP',
    shortLabel: 'Agentic AI',
    accent: '#38BDF8',
    secondaryAccent: '#818CF8',
    tagline: 'Hermes · MCP Servers · Hindsight Memory · Jugaad',
    metrics: [
      { label: 'MCP Servers', value: '2 LIVE' },
      { label: 'Essays', value: `${essayCount} PUB` },
      { label: 'AI Cert', value: 'CLAUDE' },
    ],
    stack: ['LangGraph', 'MCP', 'Claude Code', 'Hindsight Memory', 'Agentforce', 'IoT Soil'],
    summary:
      'Production multi-agent workflows with strict evaluation loops: Bitbucket & Jira MCP servers, Hindsight graph memory with decay/repair, Jugaad AI game, and smart irrigation.',
    targetSectorId: 'writing',
  },
  };
}

export const DOMAIN_ORDER: HoloDomainId[] = ['all', 'code', 'cloud', 'ai'];

export function getCommandSectors(essayCount: number): CommandSector[] {
  return [
  {
    id: 'about',
    index: '01',
    code: 'SEC-01 // IDENTITY',
    shortLabel: 'About',
    title: 'Architect Profile & Credentials',
    domain: 'cloud',
    accent: '#22D3EE',
    traceLabel: 'SYNECHRON · 11.5 YRS · 17 CERTIFICATIONS · PUNE IST',
    summary:
      'Complete architectural profile: 13 Salesforce certs, Claude Certified Architect, enterprise roles across Synechron, CloudSense, Accenture & Infosys, plus photography, books & farming.',
    highlights: ['17 Certifications', 'Enterprise Track Record', 'How I Architect'],
    ctaLabel: 'Open About',
    href: '/about',
    secondaryLabel: 'View Systems',
    secondaryHref: '/projects',
  },
  {
    id: 'work',
    index: '02',
    code: 'SEC-02 // SYSTEMS',
    shortLabel: 'Work',
    title: '12 Shipped Cloud & AI Systems',
    domain: 'code',
    accent: '#60A5FA',
    traceLabel: 'SALESFORCE CPQ · AWS · BITBUCKET/JIRA MCP · HINDSIGHT · JUGAAD',
    summary:
      'Production systems with real code behind them: Salesforce CPQ for 1,000+ SKUs, AWS migrations at 99.9% uptime, live MCP servers, graph memory infrastructure, and AgriTech IoT.',
    highlights: ['Jugaad AI & Hindsight', 'Bitbucket & Jira MCP', 'CPQ & AWS Cloud'],
    ctaLabel: 'Inspect 12 Systems',
    href: '/projects',
    secondaryLabel: 'Read Essays',
    secondaryHref: '/blog',
  },
  {
    id: 'writing',
    index: '03',
    code: 'SEC-03 // TRANSMISSIONS',
    shortLabel: 'Writing',
    title: 'Engineering & Agent Architecture Notes',
    domain: 'ai',
    accent: '#38BDF8',
    traceLabel: `${essayCount} LONG-FORM ESSAYS · AGENT STACKS · GRAPH MEMORY · MCP`,
    summary:
      'Field notes from production: anatomy of a personal AI agent stack, automating PR reviews with MCP, funding gates for real agents, scalable cloud design, and future AgriTech.',
    highlights: ['Personal AI Agent Stack', 'MCP Code Review', 'Agent Funding Gates'],
    ctaLabel: `Read ${essayCount} Essays`,
    href: '/blog',
    secondaryLabel: 'Inspect Systems',
    secondaryHref: '/projects',
  },
  {
    id: 'contact',
    index: '04',
    code: 'SEC-04 // COMMS',
    shortLabel: 'Contact',
    title: 'Direct Uplink & Availability',
    domain: 'all',
    accent: '#34D399',
    traceLabel: 'OPEN TO ARCHITECTURE ROLES & FREELANCE AGENTIC AI WORK',
    summary:
      'Have a real enterprise cloud challenge, Salesforce modernisation, or production agent system with a deadline? Open a direct line via email, phone, or WhatsApp — no forms.',
    highlights: ['odesh009@gmail.com', 'Direct Call & WhatsApp', 'Pune, India (IST)'],
    ctaLabel: 'Open Direct Comms',
    href: '/contact',
    secondaryLabel: 'About Om',
    secondaryHref: '/about',
  },
  ];
}
