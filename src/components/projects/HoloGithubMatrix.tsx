'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ContributionDay,
  GitHubContributionData,
} from '@/lib/githubContributions';

type MatrixLens = 'all' | 'peaks' | 'streak';

interface SonarState {
  originCol: number;
  originRow: number;
  radius: number;
  mode: 'radial' | 'sweep';
}

const HOLO_LEVEL_STYLES: ReadonlyArray<{ bg: string; glow?: string }> = [
  { bg: 'rgba(13, 31, 56, 0.72)' },
  { bg: '#0D4A6B' },
  { bg: '#0284C7' },
  { bg: '#22D3EE', glow: '0 0 8px rgba(34, 211, 238, 0.55)' },
  { bg: '#7DD3FC', glow: '0 0 11px rgba(125, 211, 252, 0.85)' },
];

function computeBestStreakDates(days: ContributionDay[]): Set<string> {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let bestStart = 0;
  let bestLen = 0;
  let curStart = 0;
  let curLen = 0;

  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].count > 0) {
      if (curLen === 0) curStart = i;
      curLen += 1;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
      }
    } else {
      curLen = 0;
    }
  }

  const set = new Set<string>();
  for (let i = bestStart; i < bestStart + bestLen; i++) {
    if (sorted[i]) set.add(sorted[i].date);
  }
  return set;
}

function formatReadableDate(iso: string): string {
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed
    .toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    })
    .toUpperCase();
}

export function HoloGithubMatrix({
  githubStats,
  liveCount,
  totalProjects,
}: {
  githubStats: GitHubContributionData;
  liveCount: number;
  totalProjects: number;
}) {
  const [lens, setLens] = useState<MatrixLens>('all');
  const [hoveredDay, setHoveredDay] = useState<ContributionDay | null>(null);
  const [pinnedDay, setPinnedDay] = useState<ContributionDay | null>(null);
  const [sonar, setSonar] = useState<SonarState | null>(null);
  const rafRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const userScrolledRef = useRef<boolean>(false);

  // On narrow/mobile screens, start scrolled to the right so the latest month is immediately visible
  useEffect(() => {
    const scrollToLatest = () => {
      const el = scrollContainerRef.current;
      if (!el || userScrolledRef.current) return;
      if (el.scrollWidth > el.clientWidth) {
        el.scrollLeft = el.scrollWidth - el.clientWidth;
      }
    };

    scrollToLatest();
    const frameId = requestAnimationFrame(scrollToLatest);
    window.addEventListener('resize', scrollToLatest);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', scrollToLatest);
    };
  }, []);

  const { maxCol, cellMap, monthTicks, bestStreakDates, activeDaysCount } = useMemo(() => {
    let maxC = 0;
    let activeCount = 0;
    const map = new Map<string, ContributionDay>();
    const monthByCol = new Map<number, string>();
    let lastMonth = '';

    const sorted = [...githubStats.days].sort((a, b) => a.date.localeCompare(b.date));
    for (const d of sorted) {
      if (d.col > maxC) maxC = d.col;
      if (d.count > 0) activeCount += 1;
      map.set(`${d.col}-${d.row}`, d);

      const parsed = new Date(`${d.date}T00:00:00Z`);
      if (!Number.isNaN(parsed.getTime()) && d.row === 0) {
        const m = parsed
          .toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
          .toUpperCase();
        if (m !== lastMonth) {
          monthByCol.set(d.col, m);
          lastMonth = m;
        }
      }
    }

    return {
      maxCol: Math.max(52, maxC),
      cellMap: map,
      monthTicks: Array.from(monthByCol.entries()),
      bestStreakDates: computeBestStreakDates(sorted),
      activeDaysCount: activeCount,
    };
  }, [githubStats.days]);

  const cols = useMemo(
    () => Array.from({ length: maxCol + 1 }, (_, idx) => idx),
    [maxCol]
  );

  const triggerSonar = (originCol: number, originRow: number, mode: 'radial' | 'sweep') => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const duration = mode === 'sweep' ? 950 : 780;
    const maxRadius = mode === 'sweep' ? maxCol + 4 : 18;

    const tick = (now: number) => {
      const t = (now - start) / duration;
      if (t >= 1) {
        setSonar(null);
        rafRef.current = null;
        return;
      }
      const ease = 1 - Math.pow(1 - t, 2);
      setSonar({
        originCol,
        originRow,
        radius: ease * maxRadius,
        mode,
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const inspected = hoveredDay ?? pinnedDay;

  return (
    <div className="relative holo-panel p-3.5 sm:p-4">
      {/* Corner HUD brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -left-px h-2 w-2 border-t-2 border-l-2 border-cyan-400"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -right-px h-2 w-2 border-t-2 border-r-2 border-cyan-400"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -left-px h-2 w-2 border-b-2 border-l-2 border-cyan-400"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b-2 border-r-2 border-cyan-400"
      />

      {/* Top HUD Telemetry Bar + Lens Switcher */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-2.5 border-b border-cyan-400/15">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em]">
            <span className="inline-flex items-center gap-1.5 text-cyan-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
              @{githubStats.username}
            </span>
            <span className="text-[var(--ink-50)]">·</span>
            <span className="tabular-nums text-[var(--ink)]">
              {inspected
                ? `${formatReadableDate(inspected.date)} · ${inspected.count} ${
                    inspected.count === 1 ? 'COMMIT' : 'COMMITS'
                  }`
                : `${githubStats.totalContributions} COMMITS · ${githubStats.bestStreak}D STREAK`}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[8.5px] uppercase tracking-[0.12em] text-[var(--ink-50)] truncate">
            {inspected
              ? `WK ${inspected.col + 1} · LVL ${inspected.level}/4 · SONAR ACTIVE`
              : `PEAK ${githubStats.peakDay.count} (${formatReadableDate(
                  githubStats.peakDay.date
                )}) · ${activeDaysCount} ACTIVE DAYS · ${liveCount}/${totalProjects} LIVE`}
          </p>
        </div>

        {/* Lens Mode Switcher + Radar Scan Trigger */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div
            role="group"
            aria-label="Contribution matrix filter lens"
            className="inline-flex border border-cyan-400/25 bg-[#030712]/80 p-0.5 font-mono text-[8.5px] uppercase tracking-[0.12em]"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'peaks', label: 'Peaks' },
                { id: 'streak', label: 'Streak' },
              ] as const
            ).map((opt) => {
              const active = lens === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setLens(opt.id);
                    triggerSonar(0, 3, 'sweep');
                  }}
                  className={`px-2 py-0.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-400/20 text-cyan-200'
                      : 'text-[var(--ink-50)] hover:text-cyan-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => triggerSonar(0, 3, 'sweep')}
            className="border border-cyan-400/30 bg-cyan-400/[0.08] px-2 py-1 font-mono text-[8.5px] uppercase tracking-[0.12em] text-cyan-300 hover:bg-cyan-400/20 transition-colors cursor-pointer"
          >
            Scan ↻
          </button>

          <a
            href={`https://github.com/${githubStats.username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-[var(--line)] px-2 py-1 font-mono text-[8.5px] uppercase tracking-[0.12em] text-[var(--ink-70)] hover:border-cyan-400/50 hover:text-cyan-300 transition-colors"
          >
            GH ↗
          </a>
        </div>
      </div>

      {/* 53x7 Compact Holographic Contribution Squares Matrix */}
      <div
        ref={scrollContainerRef}
        onTouchStart={() => {
          userScrolledRef.current = true;
        }}
        onWheel={() => {
          userScrolledRef.current = true;
        }}
        className="mt-3 overflow-x-auto pb-0.5 [scrollbar-width:thin]"
      >
        <div className="min-w-[460px]">
          {/* Month axis */}
          <div className="relative h-3.5 mb-1">
            {monthTicks.map(([col, label]) => (
              <span
                key={`${col}-${label}`}
                style={{ left: `${(col / (maxCol + 1)) * 100}%` }}
                className="absolute top-0 font-mono text-[8px] uppercase tracking-[0.1em] text-[var(--ink-50)]"
              >
                {label}
              </span>
            ))}
          </div>

          {/* Grid of real GitHub contribution squares */}
          <div
            className="grid gap-[2px]"
            style={{
              gridTemplateColumns: `repeat(${maxCol + 1}, minmax(0, 1fr))`,
            }}
            onMouseLeave={() => setHoveredDay(null)}
          >
            {cols.map((col) => (
              <div key={col} className="grid grid-rows-7 gap-[2px]">
                {[0, 1, 2, 3, 4, 5, 6].map((row) => {
                  const day = cellMap.get(`${col}-${row}`);
                  if (!day) {
                    return (
                      <div
                        key={row}
                        className="aspect-square rounded-[2px] bg-transparent"
                      />
                    );
                  }

                  const isHovered = hoveredDay?.date === day.date;
                  const isPinned = pinnedDay?.date === day.date;
                  const isCrosshair =
                    hoveredDay !== null &&
                    (hoveredDay.col === col || hoveredDay.row === row) &&
                    !isHovered;

                  // Check active sonar wave ring proximity
                  let isSonarLit = false;
                  if (sonar) {
                    const dist =
                      sonar.mode === 'sweep'
                        ? Math.abs(col - sonar.radius)
                        : Math.abs(
                            Math.hypot(col - sonar.originCol, row - sonar.originRow) -
                              sonar.radius
                          );
                    isSonarLit = dist < (sonar.mode === 'sweep' ? 2.1 : 1.45);
                  }

                  const isPeak = day.level >= 3 || day.count >= 4;
                  const isInBestStreak = bestStreakDates.has(day.date);

                  const lvl = Math.max(0, Math.min(4, day.level));
                  let bg = HOLO_LEVEL_STYLES[lvl].bg;
                  let boxShadow = HOLO_LEVEL_STYLES[lvl].glow;
                  let opacity = 1;

                  if (lens === 'peaks') {
                    if (isPeak) {
                      bg = day.level === 4 ? '#E0F2FE' : '#22D3EE';
                      boxShadow = '0 0 12px rgba(34, 211, 238, 0.85)';
                    } else {
                      opacity = 0.24;
                      boxShadow = undefined;
                    }
                  } else if (lens === 'streak') {
                    if (isInBestStreak) {
                      bg = '#34D399';
                      boxShadow = '0 0 11px rgba(52, 211, 153, 0.8)';
                    } else {
                      opacity = day.count > 0 ? 0.3 : 0.18;
                      boxShadow = undefined;
                    }
                  }

                  if (isSonarLit) {
                    bg = day.count > 0 ? '#E0F2FE' : 'rgba(34, 211, 238, 0.42)';
                    boxShadow = '0 0 12px rgba(34, 211, 238, 0.9)';
                    opacity = 1;
                  }

                  // Inactive days are decorative: rendering them as buttons
                  // would add hundreds of meaningless keyboard tab stops.
                  if (day.count === 0) {
                    return (
                      <div
                        key={row}
                        aria-hidden="true"
                        className="aspect-square rounded-[2px]"
                        style={{
                          backgroundColor: bg,
                          boxShadow,
                          opacity,
                        }}
                      />
                    );
                  }

                  return (
                    <button
                      key={row}
                      type="button"
                      onMouseEnter={() => setHoveredDay(day)}
                      onFocus={() => setHoveredDay(day)}
                      onClick={() => {
                        setPinnedDay(day);
                        triggerSonar(col, row, 'radial');
                      }}
                      aria-label={`${day.date}: ${day.count} contributions`}
                      className={`aspect-square rounded-[2px] transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-300 ${
                        isHovered || isPinned
                          ? 'scale-125 z-10 ring-1 ring-cyan-200'
                          : isCrosshair
                            ? 'ring-1 ring-cyan-400/20'
                            : ''
                      }`}
                      style={{
                        backgroundColor: bg,
                        boxShadow,
                        opacity,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Legend & Signal Key */}
      <div className="mt-2.5 pt-2 border-t border-cyan-400/15 flex flex-wrap items-center justify-between gap-2 font-mono text-[8.5px] uppercase tracking-[0.12em] text-[var(--ink-50)]">
        <span>Hover or tap an active square to inspect</span>
        <div className="inline-flex items-center gap-1">
          <span>Low</span>
          {HOLO_LEVEL_STYLES.map((st, idx) => (
            <span
              key={idx}
              className="h-2 w-2 rounded-[2px] border border-cyan-400/20"
              style={{ backgroundColor: st.bg, boxShadow: st.glow }}
            />
          ))}
          <span>Peak</span>
        </div>
      </div>
    </div>
  );
}
