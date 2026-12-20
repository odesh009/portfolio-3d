'use client';

import { useCallback, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import type { WorldProject } from '@/lib/worldContent';
import type { GitHubContributionData } from '@/lib/githubContributions';
import { HoloGithubMatrix } from '@/components/projects/HoloGithubMatrix';

const FILTER_CHANGE_EVENT = 'projects:filterchange';

function subscribeFilter(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('popstate', cb);
  window.addEventListener(FILTER_CHANGE_EVENT, cb);
  return () => {
    window.removeEventListener('popstate', cb);
    window.removeEventListener(FILTER_CHANGE_EVENT, cb);
  };
}

function getFilterSnapshot(): string {
  if (typeof window === 'undefined') return 'all';
  return (new URLSearchParams(window.location.search).get('f') || 'all').toLowerCase();
}

function getServerFilterSnapshot(): string {
  return 'all';
}

const NUMBER_WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
  'Twenty',
];

function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

interface ProjectsClientProps {
  projects: WorldProject[];
  githubStats: GitHubContributionData;
}

type FilterKey = 'all' | 'ai' | 'enterprise' | 'cloud' | 'agritech';

interface FilterOption {
  key: FilterKey;
  label: string;
}

const FILTER_OPTIONS: FilterOption[] = [
  { key: 'all', label: 'All' },
  { key: 'ai', label: 'AI' },
  { key: 'enterprise', label: 'Enterprise' },
  { key: 'cloud', label: 'Cloud' },
  { key: 'agritech', label: 'AgriTech' },
];

const PROJECT_DIAGRAM_MAP: Record<string, { src: string; alt: string }> = {
  'Bitbucket MCP': {
    src: '/blog/images/bitbucket-mcp-diagram.svg',
    alt: 'Bitbucket MCP integration architecture diagram',
  },
  'JIRA MCP': {
    src: '/blog/images/jira-mcp-diagram.svg',
    alt: 'JIRA MCP automation flow diagram',
  },
  'Hermes': {
    src: '/blog/images/hermes-desk-overview.svg',
    alt: 'Hermes assistant diagram: planner hands a brief to a coder agent, reads the diff back, and keeps a memory bank, a wiki and a schedule',
  },
  'Hindsight memory': {
    src: '/blog/images/hermes-memory-layers.svg',
    alt: 'Three layers of memory architecture diagram',
  },
  'Personal agent stack': {
    src: '/blog/images/hermes-stack-architecture.svg',
    alt: 'Personal agent stack architecture diagram',
  },
};

function matchesFilter(project: WorldProject, filter: string): boolean {
  if (filter === 'all') return true;
  const cat = project.category.toLowerCase();
  if (filter === 'ai') {
    return cat === 'ai product' || cat === 'agent tooling' || cat === 'ai infrastructure';
  }
  if (filter === 'enterprise') return cat === 'enterprise';
  if (filter === 'cloud') return cat === 'cloud';
  if (filter === 'agritech') return cat === 'agritech';
  return false;
}

function getCategoryAccent(category: string): { dot: string; stroke: string } {
  const cat = category.toLowerCase();
  if (cat === 'agritech') return { dot: 'bg-[var(--green)]', stroke: 'var(--green)' };
  if (cat === 'enterprise' || cat === 'cloud') {
    return { dot: 'bg-[var(--blue)]', stroke: 'var(--blue)' };
  }
  return { dot: 'bg-[var(--copper)]', stroke: 'var(--copper)' };
}

function CategoryGeometryCover({ project }: { project: WorldProject }) {
  const cat = project.category.toLowerCase();
  const { stroke: accentStroke } = getCategoryAccent(project.category);
  const monoTag = `${project.category.toUpperCase()} · ${project.year}`;

  if (project.title === 'Jugaad') {
    const guards = [
      { x: 180, y: 112 },
      { x: 320, y: 92 },
      { x: 460, y: 112 },
      { x: 512, y: 208 },
      { x: 430, y: 294 },
      { x: 210, y: 294 },
      { x: 128, y: 208 },
    ];
    return (
      <svg
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        <path
          d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <rect
          x="72"
          y="56"
          width="496"
          height="288"
          stroke="var(--line-strong)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        {guards.map((node, i) => (
          <g key={i}>
            <line
              x1="320"
              y1="200"
              x2={node.x}
              y2={node.y}
              stroke="var(--line-strong)"
              strokeWidth="1.25"
            />
            <circle
              cx={node.x}
              cy={node.y}
              r="14"
              fill="var(--surface-2)"
              stroke={i === 0 ? 'var(--copper)' : 'var(--line-strong)'}
              strokeWidth="1.5"
            />
            <circle
              cx={node.x}
              cy={node.y}
              r="3.5"
              fill={
                i === 0
                  ? 'var(--copper)'
                  : i === 3
                    ? 'var(--green)'
                    : 'var(--ink-50)'
              }
            />
          </g>
        ))}
        <rect
          x="262"
          y="160"
          width="116"
          height="80"
          fill="var(--ground)"
          stroke="var(--copper)"
          strokeWidth="1.5"
        />
        <line
          x1="282"
          y1="190"
          x2="358"
          y2="190"
          stroke="var(--ink)"
          strokeWidth="2"
          strokeOpacity="0.85"
        />
        <line
          x1="282"
          y1="208"
          x2="334"
          y2="208"
          stroke="var(--green)"
          strokeWidth="2"
        />
        <circle cx="354" cy="208" r="3" fill="var(--green)" />
        <text
          x="84"
          y="330"
          fill="var(--ink-50)"
          fontSize="11"
          fontFamily="var(--font-geist-mono), ui-monospace, monospace"
          letterSpacing="2"
        >
          CIPHER VAULT · 7 GUARDS
        </text>
      </svg>
    );
  }

  if (cat === 'agritech') {
    const nodes = [
      { x: 140, y: 120 },
      { x: 260, y: 180 },
      { x: 380, y: 120 },
      { x: 500, y: 200 },
      { x: 320, y: 270 },
    ];
    return (
      <svg
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        <path
          d="M0 80 H640 M0 160 H640 M0 240 H640 M0 320 H640 M128 0 V400 M256 0 V400 M384 0 V400 M512 0 V400"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <path
          d="M64 260 Q 200 190 320 230 T 576 170"
          stroke="var(--line-strong)"
          strokeWidth="1.5"
        />
        <path
          d="M64 300 Q 220 240 340 275 T 576 225"
          stroke="var(--line-strong)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <polyline
          points="140,120 260,180 380,120 500,200 320,270 260,180"
          stroke={accentStroke}
          strokeWidth="1.5"
        />
        {nodes.map((pt, idx) => (
          <g key={idx}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r="10"
              fill="var(--surface-2)"
              stroke="var(--line-strong)"
              strokeWidth="1.25"
            />
            <circle cx={pt.x} cy={pt.y} r="3.5" fill={accentStroke} />
          </g>
        ))}
        <text
          x="36"
          y="366"
          fill="var(--ink-50)"
          fontSize="12"
          fontFamily="var(--font-geist-mono), ui-monospace, monospace"
          letterSpacing="2"
        >
          {monoTag}
        </text>
      </svg>
    );
  }

  if (cat === 'enterprise' || cat === 'cloud') {
    return (
      <svg
        viewBox="0 0 640 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        <path
          d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <rect
          x="96"
          y="88"
          width="140"
          height="196"
          fill="var(--surface-2)"
          stroke="var(--line-strong)"
          strokeWidth="1.5"
        />
        <rect
          x="256"
          y="124"
          width="128"
          height="124"
          fill="var(--ground)"
          stroke={accentStroke}
          strokeWidth="1.5"
        />
        <rect
          x="404"
          y="88"
          width="140"
          height="196"
          fill="var(--surface-2)"
          stroke="var(--line-strong)"
          strokeWidth="1.5"
        />
        <line
          x1="236"
          y1="156"
          x2="256"
          y2="156"
          stroke={accentStroke}
          strokeWidth="1.5"
        />
        <line
          x1="384"
          y1="186"
          x2="404"
          y2="186"
          stroke={accentStroke}
          strokeWidth="1.5"
        />
        <line
          x1="120"
          y1="140"
          x2="212"
          y2="140"
          stroke="var(--line-strong)"
          strokeWidth="2"
        />
        <line
          x1="120"
          y1="168"
          x2="196"
          y2="168"
          stroke="var(--line-strong)"
          strokeWidth="2"
        />
        <line
          x1="428"
          y1="140"
          x2="520"
          y2="140"
          stroke="var(--line-strong)"
          strokeWidth="2"
        />
        <line
          x1="428"
          y1="168"
          x2="504"
          y2="168"
          stroke="var(--line-strong)"
          strokeWidth="2"
        />
        <circle cx="288" cy="186" r="4" fill={accentStroke} />
        <circle cx="320" cy="186" r="4" fill="var(--line-strong)" />
        <circle cx="352" cy="186" r="4" fill={accentStroke} />
        <text
          x="36"
          y="366"
          fill="var(--ink-50)"
          fontSize="12"
          fontFamily="var(--font-geist-mono), ui-monospace, monospace"
          letterSpacing="2"
        >
          {monoTag}
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 640 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full object-cover"
      aria-hidden="true"
    >
      <path
        d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
        stroke="var(--line)"
        strokeWidth="1"
      />
      <rect
        x="110"
        y="112"
        width="156"
        height="156"
        fill="var(--surface-2)"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
      />
      <circle
        cx="320"
        cy="190"
        r="52"
        fill="var(--ground)"
        stroke={accentStroke}
        strokeWidth="1.5"
      />
      <rect
        x="374"
        y="112"
        width="156"
        height="156"
        fill="var(--surface-2)"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
      />
      <line
        x1="266"
        y1="190"
        x2="374"
        y2="190"
        stroke={accentStroke}
        strokeWidth="1.5"
      />
      <circle cx="188" cy="190" r="4" fill="var(--line-strong)" />
      <circle cx="320" cy="190" r="5" fill={accentStroke} />
      <circle cx="452" cy="190" r="4" fill="var(--line-strong)" />
      <text
        x="36"
        y="366"
        fill="var(--ink-50)"
        fontSize="12"
        fontFamily="var(--font-geist-mono), ui-monospace, monospace"
        letterSpacing="2"
      >
        {monoTag}
      </text>
    </svg>
  );
}

function ProjectCover({
  project,
}: {
  project: WorldProject;
}) {
  const mappedDiagram = PROJECT_DIAGRAM_MAP[project.title];

  if (mappedDiagram) {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-card)] flex items-center justify-center">
        {/* Recoloured CSS filter wrapper: shifts light-mode SVG diagrams onto the dark ground */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mappedDiagram.src}
          alt={mappedDiagram.alt}
          style={{
            filter: 'invert(0.92) hue-rotate(180deg) saturate(0.82) contrast(0.96)',
          }}
          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-card)]">
      <div className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]">
        <CategoryGeometryCover project={project} />
      </div>
    </div>
  );
}

function ProjectLinks({ project }: { project: WorldProject }) {
  if (!project.liveUrl && !project.githubUrl) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-5">
      {project.liveUrl && (
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--copper)] hover:text-[var(--ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
        >
          <span>Live ↗</span>
        </a>
      )}
      {project.githubUrl && (
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
        >
          <span>Repo ↗</span>
        </a>
      )}
    </div>
  );
}

export default function ProjectsClient({
  projects,
  githubStats,
}: ProjectsClientProps) {
  const activeFilter = useSyncExternalStore(
    subscribeFilter,
    getFilterSnapshot,
    getServerFilterSnapshot
  );
  const chipRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectFilter = useCallback((key: FilterKey) => {
    const nextUrl = key === 'all' ? '/projects' : `/projects?f=${key}`;
    window.history.replaceState(null, '', nextUrl);
    window.dispatchEvent(new Event(FILTER_CHANGE_EVENT));
  }, []);

  const handleChipKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % FILTER_OPTIONS.length;
      chipRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + FILTER_OPTIONS.length) % FILTER_OPTIONS.length;
      chipRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      chipRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      chipRefs.current[FILTER_OPTIONS.length - 1]?.focus();
    }
  };

  // "Live" means a public live URL in the data — not merely featured.
  const liveCount = projects.filter((p) => Boolean(p.liveUrl)).length;
  const featuredCount = projects.filter((p) => p.featured).length;
  const repoCount = projects.filter((p) => Boolean(p.githubUrl)).length;

  const filteredProjects = projects.filter((project) =>
    matchesFilter(project, activeFilter)
  );
  const featuredProjects = filteredProjects.filter((p) => p.featured);
  const compactProjects = filteredProjects.filter((p) => !p.featured);

  return (
    <div className="relative min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-6 sm:pt-10 pb-16 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 holo-grid-bg opacity-25"
      />
      <div className="dossier-container relative z-10">
        {/* Holographic Command Header + Compact Side-by-Side GitHub Matrix */}
        <header className="pb-7 border-b border-[var(--line)] grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8">
          <div className="lg:col-span-5">
            <p className="dossier-mono-label text-[var(--cyan)]">
              SEC-02 // SYSTEMS · 2026
            </p>
            <h1 className="dossier-display mt-2.5 text-[clamp(1.95rem,3vw,2.85rem)] leading-[1.06] font-semibold text-[var(--ink)]">
              {`${numberWord(projects.length)} ${projects.length === 1 ? 'system' : 'systems'}.`}{' '}
              <span className="text-cyan-300 holo-glow-text">
                {`${numberWord(featuredCount)} of them mine.`}
              </span>
            </h1>
            <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-70)] max-w-[46ch]">
              Enterprise cloud architecture, autonomous agent tooling, and AgriTech
              prototypes — live, shipped, or both.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums">
              <span className="border border-cyan-400/20 bg-cyan-400/[0.06] px-2.5 py-1 text-cyan-200">
                {projects.length} Systems
              </span>
              <span className="border border-cyan-400/20 bg-cyan-400/[0.06] px-2.5 py-1 text-[#34D399]">
                {liveCount} Live
              </span>
              <span className="border border-cyan-400/20 bg-cyan-400/[0.06] px-2.5 py-1 text-[var(--ink-70)]">
                {repoCount} Repos
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 min-w-0">
            <HoloGithubMatrix
              githubStats={githubStats}
              liveCount={liveCount}
              totalProjects={projects.length}
            />
          </div>
        </header>

        {/* Filter chips */}
        <div
          role="group"
          aria-label="Filter projects by category"
          className="mt-5 flex flex-wrap items-center gap-6 border-b border-[var(--line)] pb-3.5"
        >
          {FILTER_OPTIONS.map((option, idx) => {
            const isActive = activeFilter === option.key;
            return (
              <button
                key={option.key}
                ref={(el) => {
                  chipRefs.current[idx] = el;
                }}
                type="button"
                aria-pressed={isActive}
                onClick={() => selectFilter(option.key)}
                onKeyDown={(e) => handleChipKeyDown(e, idx)}
                className={`relative pb-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)] ${
                  isActive
                    ? 'text-[var(--copper)]'
                    : 'text-[var(--ink-70)] hover:text-[var(--ink)]'
                }`}
              >
                {option.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--copper)] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Projects grid */}
        {filteredProjects.length === 0 ? (
          <div className="py-20 border-b border-[var(--line)]">
            <p className="dossier-mono-label text-[var(--ink-50)]">
              Nothing in this category yet.
            </p>
          </div>
        ) : (
          <div className="mt-12 space-y-14">
            {featuredProjects.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-12">
                {featuredProjects.map((project) => (
                  <article
                    key={project.title}
                    className="group md:col-span-6 transition-transform duration-200 hover:-translate-y-[2px] flex flex-col justify-between"
                  >
                    <div>
                      <ProjectCover project={project} />

                      <div className="mt-4 pt-4 border-t border-[var(--line)] group-hover:border-[var(--line-strong)] transition-colors">
                        <div className="flex items-center justify-between gap-4 dossier-mono-label text-[var(--ink-50)]">
                          <span className="inline-flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full ${getCategoryAccent(project.category).dot}`}
                            />
                            <span>{project.category}</span>
                          </span>
                          <span className="tabular-nums">{project.year}</span>
                        </div>

                        <h2 className="mt-3 text-[24px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
                          {project.title}
                        </h2>

                        <p className="mt-2 text-[15px] leading-[1.6] text-[var(--ink-70)]">
                          {project.blurb}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5">
                      <div className="flex flex-wrap items-center">
                        {project.tech.map((tech, tIdx) => (
                          <span
                            key={tech}
                            className={`font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--ink-50)] ${
                              tIdx === 0 ? 'pr-2' : 'px-2 border-l border-[var(--line)]'
                            }`}
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      <ProjectLinks project={project} />
                    </div>
                  </article>
                ))}
              </div>
            )}

            {compactProjects.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-10">
                {compactProjects.map((project) => (
                  <article
                    key={project.title}
                    className="group md:col-span-6 lg:col-span-3 transition-transform duration-200 hover:-translate-y-[2px] flex flex-col justify-between"
                  >
                    <div>
                      <ProjectCover project={project} />

                      <div className="mt-4 pt-4 border-t border-[var(--line)] group-hover:border-[var(--line-strong)] transition-colors">
                        <div className="flex items-center justify-between gap-3 dossier-mono-label text-[var(--ink-50)]">
                          <span className="inline-flex items-center gap-2 min-w-0 truncate">
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${getCategoryAccent(project.category).dot}`}
                            />
                            <span className="truncate">{project.category}</span>
                          </span>
                          <span className="tabular-nums shrink-0">{project.year}</span>
                        </div>

                        <h2 className="mt-3 text-[20px] leading-[1.25] font-medium tracking-[-0.015em] text-[var(--ink)]">
                          {project.title}
                        </h2>

                        <p className="mt-2 text-[13px] leading-[1.55] text-[var(--ink-70)] line-clamp-2">
                          {project.blurb}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex flex-wrap items-center">
                        {project.tech.map((tech, tIdx) => (
                          <span
                            key={tech}
                            className={`font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--ink-50)] ${
                              tIdx === 0 ? 'pr-2' : 'px-2 border-l border-[var(--line)]'
                            }`}
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      <ProjectLinks project={project} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* End strip linking to /contact */}
        <div className="mt-16 pt-8 border-t border-[var(--line)] flex items-center justify-between gap-4">
          <span className="dossier-mono-label text-[var(--ink-50)]">
            DIRECT UPLINK // CODE · CLOUD · AI
          </span>
          <Link
            href="/contact"
            className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ground)]"
          >
            <span>Open direct comms</span>
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
