'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { WorldProject } from '@/lib/worldContent';

interface ProjectsClientProps {
  projects: WorldProject[];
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
  'Hindsight memory': {
    src: '/blog/images/hermes-memory-layers.svg',
    alt: 'Three layers of memory architecture diagram',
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

function getCategoryDotColor(category: string): string {
  const cat = category.toLowerCase();
  if (cat === 'agritech') return 'bg-[var(--green)]';
  if (cat === 'enterprise' || cat === 'cloud') return 'bg-[var(--blue)]';
  return 'bg-[var(--copper)]';
}

function CategoryGeometryCover({ project }: { project: WorldProject }) {
  const cat = project.category.toLowerCase();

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
        <rect width="640" height="400" fill="var(--surface)" />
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
      </svg>
    );
  }

  const accentStroke =
    cat === 'agritech'
      ? 'var(--green)'
      : cat === 'enterprise' || cat === 'cloud'
        ? 'var(--blue)'
        : 'var(--copper)';

  return (
    <svg
      viewBox="0 0 640 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full object-cover"
      aria-hidden="true"
    >
      <rect width="640" height="400" fill="var(--surface)" />
      <path
        d="M0 100 H640 M0 200 H640 M0 300 H640 M160 0 V400 M320 0 V400 M480 0 V400"
        stroke="var(--line)"
        strokeWidth="1"
      />
      <rect
        x="110"
        y="120"
        width="160"
        height="160"
        fill="var(--surface-2)"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
      />
      <circle
        cx="320"
        cy="200"
        r="52"
        fill="var(--ground)"
        stroke={accentStroke}
        strokeWidth="1.5"
      />
      <rect
        x="370"
        y="120"
        width="160"
        height="160"
        fill="var(--surface-2)"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
      />
      <line
        x1="270"
        y1="200"
        x2="370"
        y2="200"
        stroke={accentStroke}
        strokeWidth="1.5"
      />
      <circle cx="320" cy="200" r="6" fill={accentStroke} />
    </svg>
  );
}

function FeaturedCover({ project }: { project: WorldProject }) {
  const mappedDiagram = PROJECT_DIAGRAM_MAP[project.title];

  if (mappedDiagram) {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden border border-[var(--line)] bg-[var(--paper)] p-4 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mappedDiagram.src}
          alt={mappedDiagram.alt}
          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden border border-[var(--line)] bg-[var(--surface)]">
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

export default function ProjectsClient({ projects }: ProjectsClientProps) {
  const searchParams = useSearchParams();
  const initialQuery = (searchParams.get('f') || 'all').toLowerCase();
  const [activeFilter, setActiveFilter] = useState<string>(initialQuery);
  const chipRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const syncFromLocation = () => {
      const params = new URLSearchParams(window.location.search);
      setActiveFilter((params.get('f') || 'all').toLowerCase());
    };
    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, []);

  const selectFilter = useCallback((key: FilterKey) => {
    setActiveFilter(key);
    const nextUrl = key === 'all' ? '/projects' : `/projects?f=${key}`;
    window.history.replaceState(null, '', nextUrl);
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
    }
  };

  const liveCount = projects.filter((p) => p.featured).length;
  const repoCount = projects.filter((p) => Boolean(p.githubUrl)).length;

  const filteredProjects = projects.filter((project) =>
    matchesFilter(project, activeFilter)
  );
  const featuredProjects = filteredProjects.filter((p) => p.featured);
  const compactProjects = filteredProjects.filter((p) => !p.featured);

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      <div className="dossier-container">
        {/* Header band */}
        <header className="pb-10 border-b border-[var(--line)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[66ch]">
            <p className="dossier-mono-label text-[var(--copper)]">WORK / 2026</p>
            <h1 className="dossier-display mt-4 text-[40px] sm:text-[54px] lg:text-[68px] leading-[1.03] font-semibold text-[var(--ink)]">
              Twelve systems. Four of them mine.
            </h1>
            <p className="mt-5 text-[17px] leading-[1.65] text-[var(--ink-70)] max-w-[58ch]">
              Enterprise architecture, agent tooling and AgriTech prototypes — live,
              shipped, or both.
            </p>
          </div>

          <p className="dossier-mono-label tabular-nums text-[var(--ink-50)] shrink-0">
            {projects.length} projects · {liveCount} live · {repoCount} repos
          </p>
        </header>

        {/* Filter chips */}
        <div
          role="group"
          aria-label="Filter projects by category"
          className="mt-8 flex flex-wrap items-center gap-6 border-b border-[var(--line)] pb-4"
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
                className={`relative pb-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)] ${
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
                    className="group md:col-span-6 border-t border-[var(--line)] pt-5 transition-all duration-200 hover:-translate-y-[2px] hover:border-[var(--copper)] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4 dossier-mono-label text-[var(--ink-50)]">
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full ${getCategoryDotColor(project.category)}`}
                          />
                          <span>{project.category}</span>
                        </span>
                        <span className="tabular-nums">{project.year}</span>
                      </div>

                      <div className="mt-4">
                        <FeaturedCover project={project} />
                      </div>

                      <h2 className="mt-5 text-[24px] leading-[1.2] font-medium tracking-[-0.02em] text-[var(--ink)]">
                        {project.title}
                      </h2>

                      <p className="mt-2 text-[15px] leading-[1.6] text-[var(--ink-70)]">
                        {project.blurb}
                      </p>
                    </div>

                    <div className="mt-5">
                      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-50)] truncate">
                        {project.tech.join(' · ')}
                      </p>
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
                    className="group md:col-span-6 lg:col-span-3 border-t border-[var(--line)] pt-5 transition-all duration-200 hover:-translate-y-[2px] hover:border-[var(--copper)] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 dossier-mono-label text-[var(--ink-50)]">
                        <span className="inline-flex items-center gap-2 min-w-0 truncate">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${getCategoryDotColor(project.category)}`}
                          />
                          <span className="truncate">{project.category}</span>
                        </span>
                        <span className="tabular-nums shrink-0">{project.year}</span>
                      </div>

                      <h2 className="mt-3.5 text-[20px] leading-[1.25] font-medium tracking-[-0.015em] text-[var(--ink)]">
                        {project.title}
                      </h2>

                      <p className="mt-2 text-[13px] leading-[1.55] text-[var(--ink-70)] line-clamp-2">
                        {project.blurb}
                      </p>
                    </div>

                    <div className="mt-4">
                      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-50)] truncate">
                        {project.tech.join(' · ')}
                      </p>
                      <ProjectLinks project={project} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* End strip linking to /journey */}
        <div className="mt-16 pt-8 border-t border-[var(--line)] flex items-center justify-between gap-4">
          <span className="dossier-mono-label text-[var(--ink-50)]">
            CHRONOLOGY / SEVEN TURNS
          </span>
          <Link
            href="/journey"
            className="group inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ground)]"
          >
            <span>Where this came from</span>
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
