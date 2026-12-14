'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ArrowRight, GripVertical, Sparkles } from 'lucide-react';
import ArchitectureRouterGraph from './ArchitectureRouterGraph';
import {
  ALL_NODES,
  DAY_EDGES,
  LANDING_SCENARIOS,
  NIGHT_EDGES,
  type LandingScenario,
  type RouterNode,
} from './routerData';
import type { AvatarFocus } from './OmAvatarStage';

const OmAvatarStage = dynamic(() => import('./OmAvatarStage'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-end justify-center pb-12">
      <div className="h-44 w-px bg-gradient-to-t from-[#C97A46]/60 via-white/30 to-transparent animate-pulse" />
    </div>
  ),
});

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function LandingExperience() {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);

  // Split percentage: 50 = balanced; >54 = Day expanded; <46 = Night expanded
  const [split, setSplit] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragDirection, setDragDirection] = useState<number>(0);
  const lastDragXRef = useRef<number>(0);

  const [activeScenarioId, setActiveScenarioId] = useState<string>('dossier');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('architect');
  const [pulseKey, setPulseKey] = useState<number>(1);
  const [interactToken, setInteractToken] = useState<number>(0);

  // Smooth programmatic glide when clicking presets / scenarios (disabled during manual drag)
  const targetSplitRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const glideToSplit = useCallback((target: number) => {
    targetSplitRef.current = clamp(target, 24, 76);

    const step = () => {
      const tgt = targetSplitRef.current;
      if (tgt === null) return;
      setSplit((prev) => {
        const diff = tgt - prev;
        if (Math.abs(diff) < 0.35) {
          targetSplitRef.current = null;
          return tgt;
        }
        return prev + diff * 0.16;
      });
      if (targetSplitRef.current !== null) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const focusSide: AvatarFocus = useMemo(() => {
    if (split > 55) return 'day';
    if (split < 45) return 'night';
    if (selectedNodeId && ALL_NODES[selectedNodeId]) {
      return activeScenarioId === 'dossier' ? 'center' : ALL_NODES[selectedNodeId].side;
    }
    return 'center';
  }, [split, selectedNodeId, activeScenarioId]);

  const activeScenario: LandingScenario = useMemo(() => {
    return LANDING_SCENARIOS.find((s) => s.id === activeScenarioId) ?? LANDING_SCENARIOS[0];
  }, [activeScenarioId]);

  const selectedNode: RouterNode | null = selectedNodeId ? ALL_NODES[selectedNodeId] ?? null : null;

  // Compute highlighted edges across both graphs
  const highlightedEdges = useMemo(() => {
    const set = new Set<string>();
    if (activeScenarioId === 'dossier' && !isDragging && Math.abs(split - 50) <= 6) {
      // Balanced overview: pulse both worlds subtly along primary hubs
      set.add('d-legacy-arch');
      set.add('d-arch-cpq');
      set.add('n-intent-hermes');
      set.add('n-hermes-mcp');
      set.add('n-hermes-hindsight');
      return set;
    }
    if (selectedNode) {
      selectedNode.highlightEdges.forEach((id) => set.add(id));
    } else if (split > 55) {
      DAY_EDGES.forEach((e) => set.add(e.id));
    } else if (split < 45) {
      NIGHT_EDGES.forEach((e) => set.add(e.id));
    }
    return set;
  }, [selectedNode, activeScenarioId, isDragging, split]);

  const handleSelectNode = useCallback(
    (node: RouterNode) => {
      setSelectedNodeId(node.id);
      setActiveScenarioId(
        node.side === 'day'
          ? node.id === 'delivery'
            ? 'journey'
            : 'enterprise'
          : node.id === 'hindsight'
            ? 'writing'
            : node.id === 'worktree'
              ? 'contact'
              : 'writing',
      );
      setPulseKey((k) => k + 1);
      glideToSplit(node.side === 'day' ? 66 : 34);
    },
    [glideToSplit],
  );

  const handleSelectScenario = useCallback(
    (scenario: LandingScenario) => {
      if (activeScenarioId === scenario.id && Math.abs(split - scenario.targetSplit) < 4) {
        router.push(scenario.href);
        return;
      }
      setActiveScenarioId(scenario.id);
      setSelectedNodeId(scenario.activeNodeId);
      setPulseKey((k) => k + 1);
      glideToSplit(scenario.targetSplit);
    },
    [activeScenarioId, split, router, glideToSplit],
  );

  const handleModePreset = useCallback(
    (mode: 'day' | 'center' | 'night') => {
      setPulseKey((k) => k + 1);
      if (mode === 'day') {
        setActiveScenarioId('enterprise');
        setSelectedNodeId('architect');
        glideToSplit(68);
      } else if (mode === 'night') {
        setActiveScenarioId('writing');
        setSelectedNodeId('hermes');
        glideToSplit(32);
      } else {
        setActiveScenarioId('dossier');
        setSelectedNodeId('architect');
        glideToSplit(50);
      }
    },
    [glideToSplit],
  );

  const handleAvatarClick = useCallback(() => {
    setPulseKey((k) => k + 1);
    setInteractToken((t) => t + 1);
  }, []);

  // Seam drag handlers
  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = clamp(((clientX - rect.left) / rect.width) * 100, 24, 76);
    const dx = clientX - lastDragXRef.current;
    if (Math.abs(dx) > 1.2) {
      setDragDirection(dx > 0 ? 1 : -1);
      lastDragXRef.current = clientX;
    }
    setSplit(pct);
  }, []);

  const handleSeamPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    targetSplitRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setIsDragging(true);
    lastDragXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  };

  const handleSeamPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateSplitFromClientX(e.clientX);
  };

  const handleSeamPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    setDragDirection(0);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setPulseKey((k) => k + 1);
    // Sync active readout with whichever side the user pulled open
    if (split > 56) {
      setActiveScenarioId('enterprise');
      setSelectedNodeId('architect');
    } else if (split < 44) {
      setActiveScenarioId('writing');
      setSelectedNodeId('hermes');
    } else {
      setActiveScenarioId('dossier');
    }
  };

  // Current readout content (prioritize clicked node if not in balanced overview)
  const readout = useMemo(() => {
    const isBalanced = activeScenarioId === 'dossier' && Math.abs(split - 50) <= 6;
    if (!isBalanced && selectedNode) {
      return {
        accent: selectedNode.side === 'day' ? '#6B8CFF' : '#C97A46',
        trace: `${selectedNode.side === 'day' ? 'DAY ROUTE' : 'NIGHT ROUTE'} · ${selectedNode.label.toUpperCase()} (${selectedNode.sublabel})`,
        summary: selectedNode.summary,
        ctaLabel: selectedNode.ctaLabel,
        href: selectedNode.href,
        secondaryLabel: 'Full Dossier',
        secondaryHref: '/about',
      };
    }
    return {
      accent:
        activeScenario.world === 'day'
          ? '#6B8CFF'
          : activeScenario.world === 'night'
            ? '#C97A46'
            : '#43D98B',
      trace: activeScenario.traceLabel,
      summary: activeScenario.summary,
      ctaLabel: activeScenario.ctaLabel,
      href: activeScenario.href,
      secondaryLabel: activeScenario.secondaryLabel,
      secondaryHref: activeScenario.secondaryHref,
    };
  }, [activeScenario, activeScenarioId, selectedNode, split]);

  const avatarLeftPct = clamp(split, 30, 70);

  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] flex-col overflow-hidden bg-[#0B0C0E] text-[#F3F2EE] lg:h-[calc(100dvh-4rem)] lg:max-h-[calc(100dvh-4rem)]">
      {/* TOP EDITORIAL HEADER STRIP */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1440px] shrink-0 flex-col gap-2 border-b border-white/[0.06] px-6 py-2.5 sm:px-10 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C97A46]">
            Om Deshmukh · Solution Architect · Synechron · Pune
          </p>
          <h1 className="mt-0.5 text-[clamp(1.45rem,2.3vw,2.15rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#F3F2EE]">
            I architect cloud systems &amp;{' '}
            <span className="font-serif italic font-normal text-[#C97A46]">AI agents.</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Day / Center / Night Segmented Switch */}
          <div
            className="inline-flex items-center border border-white/[0.1] bg-[#111318]/90 p-0.5 font-mono text-[10px] uppercase tracking-[0.16em]"
            role="group"
            aria-label="Switch between Day Enterprise Cloud and Night Agentic AI worlds"
          >
            <button
              type="button"
              onClick={() => handleModePreset('day')}
              className={`px-3 py-1.5 transition-colors cursor-pointer ${
                split > 55
                  ? 'bg-[#6B8CFF]/20 text-[#93B4FF]'
                  : 'text-[#8C8F96] hover:text-[#F3F2EE]'
              }`}
            >
              By Day · Cloud
            </button>
            <button
              type="button"
              onClick={() => handleModePreset('center')}
              className={`px-2.5 py-1.5 transition-colors cursor-pointer ${
                split >= 45 && split <= 55
                  ? 'bg-white/[0.09] text-[#F3F2EE]'
                  : 'text-[#8C8F96] hover:text-[#F3F2EE]'
              }`}
            >
              50 / 50
            </button>
            <button
              type="button"
              onClick={() => handleModePreset('night')}
              className={`px-3 py-1.5 transition-colors cursor-pointer ${
                split < 45
                  ? 'bg-[#C97A46]/25 text-[#E59D6B]'
                  : 'text-[#8C8F96] hover:text-[#F3F2EE]'
              }`}
            >
              By Night · AI
            </button>
          </div>

          <div className="hidden items-center gap-2 border border-white/[0.08] bg-[#111318]/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A1A3AA] xl:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#43D98B]" />
            13 Salesforce Certs · Open to Roles
          </div>
        </div>
      </header>

      {/* INTERACTIVE DAY / NIGHT SPLIT STAGE + LIVE ARCHITECTURE ROUTER + 3D AVATURN AVATAR */}
      <section
        ref={stageRef}
        className="relative flex-1 min-h-0 w-full overflow-hidden border-b border-white/[0.06]"
        aria-label="Interactive Day and Night architecture workspace"
      >
        {/* LEFT WORLD: BY DAY — ENTERPRISE CLOUD */}
        <div
          className="absolute inset-0"
          style={{
            clipPath: `inset(0 ${100 - split}% 0 0)`,
            background:
              'radial-gradient(ellipse 65% 80% at 24% 48%, rgba(107, 140, 255, 0.14) 0%, rgba(11, 13, 19, 0.98) 72%)',
          }}
        >
          {/* Architectural blueprint grid */}
          <div
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(107,140,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(107,140,255,0.12) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />

          {/* World badge top-left */}
          <div className="pointer-events-none absolute left-6 top-5 z-10 sm:left-10">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#93B4FF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#6B8CFF]" />
              By Day · Enterprise Cloud
            </div>
            <p className="mt-1 font-mono text-[10px] tracking-[0.08em] text-[#7D859A]">
              CLICK ANY NODE TO ROUTE LIVE SIGNAL
            </p>
          </div>

          {/* Interactive Enterprise Cloud Graph */}
          <div className="absolute left-3 top-1/2 z-10 h-[78%] w-[39%] min-w-[280px] max-w-[540px] -translate-y-1/2 sm:left-8">
            <ArchitectureRouterGraph
              side="day"
              activeNodeId={selectedNodeId}
              highlightedEdges={highlightedEdges}
              pulseKey={pulseKey}
              isExpanded={split > 55}
              onSelectNode={handleSelectNode}
            />
          </div>

          {/* Revealed Day Spec Strip (visible when Day side is pulled past 58%) */}
          <div
            className={`pointer-events-none absolute right-[40%] top-16 hidden max-w-[215px] border border-[#6B8CFF]/25 bg-[#0D111B]/88 p-3 backdrop-blur-sm transition-opacity duration-300 xl:block ${
              split > 60 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#93B4FF]">
              Enterprise Baseline
            </div>
            <div className="mt-1.5 space-y-1 font-mono text-[10px] text-[#C8D1E6]">
              <div>· 11.5 yrs Salesforce &amp; Cloud</div>
              <div>· 13 Salesforce Certifications</div>
              <div>· CPQ · Apex · AWS · OAuth2</div>
            </div>
          </div>
        </div>

        {/* RIGHT WORLD: BY NIGHT — AGENTIC AI */}
        <div
          className="absolute inset-0"
          style={{
            clipPath: `inset(0 0 0 ${split}%)`,
            background:
              'radial-gradient(ellipse 65% 80% at 76% 48%, rgba(201, 122, 70, 0.14) 0%, rgba(12, 11, 12, 0.98) 72%)',
          }}
        >
          {/* Warm circuit dot matrix */}
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'radial-gradient(rgba(201, 122, 70, 0.34) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />

          {/* World badge top-right */}
          <div className="pointer-events-none absolute right-6 top-5 z-10 text-right sm:right-10">
            <div className="flex items-center justify-end gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#E59D6B]">
              By Night · Agentic AI
              <span className="h-1.5 w-1.5 rounded-full bg-[#C97A46]" />
            </div>
            <p className="mt-1 font-mono text-[10px] tracking-[0.08em] text-[#8E7D73]">
              HERMES · MCP · HINDSIGHT MEMORY
            </p>
          </div>

          {/* Interactive Agentic AI Graph */}
          <div className="absolute right-3 top-1/2 z-10 h-[78%] w-[39%] min-w-[280px] max-w-[540px] -translate-y-1/2 sm:right-8">
            <ArchitectureRouterGraph
              side="night"
              activeNodeId={selectedNodeId}
              highlightedEdges={highlightedEdges}
              pulseKey={pulseKey}
              isExpanded={split < 45}
              onSelectNode={handleSelectNode}
            />
          </div>

          {/* Revealed Night Spec Strip (visible when Night side is pulled past 58%) */}
          <div
            className={`pointer-events-none absolute left-[40%] top-16 hidden max-w-[220px] border border-[#C97A46]/30 bg-[#15110E]/88 p-3 backdrop-blur-sm transition-opacity duration-300 xl:block ${
              split < 40 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#E59D6B]">
              Agentic Build Stack
            </div>
            <div className="mt-1.5 space-y-1 font-mono text-[10px] text-[#E4D7CE]">
              <div>· Hermes + Claude Code Split</div>
              <div>· Bitbucket &amp; Jira MCP Servers</div>
              <div>· Hindsight Graph + Wiki Memory</div>
            </div>
          </div>
        </div>

        {/* SUBTLE HORIZON FLOOR LINE SO AVATAR FEELS PHYSICALLY GROUNDED */}
        <div className="pointer-events-none absolute inset-x-0 bottom-9 z-10 h-px bg-gradient-to-r from-[#6B8CFF]/20 via-white/15 to-[#C97A46]/20" />

        {/* GLOWING VERTICAL SEAM LINE BEHIND AVATAR (never cuts across Om's face) */}
        <div
          style={{ left: `${split}%` }}
          className="pointer-events-none absolute inset-y-0 z-[15] w-px -translate-x-1/2 bg-gradient-to-b from-[#6B8CFF]/85 via-white/40 to-[#C97A46]/85"
        />

        {/* FULL-HEIGHT SEAM DRAG ZONE (behind avatar body so clicking Om still triggers pulse) */}
        <div
          onPointerDown={handleSeamPointerDown}
          onPointerMove={handleSeamPointerMove}
          onPointerUp={handleSeamPointerUp}
          onPointerCancel={handleSeamPointerUp}
          style={{ left: `${split}%` }}
          className="absolute inset-y-0 z-[16] w-10 -translate-x-1/2 cursor-ew-resize touch-none select-none"
        />

        {/* TACTILE TOP DRAG SEAM PILL HANDLE (above avatar head) */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Drag to blend between Day Enterprise Cloud and Night Agentic AI"
          aria-valuemin={24}
          aria-valuemax={76}
          aria-valuenow={Math.round(split)}
          onPointerDown={handleSeamPointerDown}
          onPointerMove={handleSeamPointerMove}
          onPointerUp={handleSeamPointerUp}
          onPointerCancel={handleSeamPointerUp}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setSplit((s) => clamp(s - 4, 24, 76));
            if (e.key === 'ArrowRight') setSplit((s) => clamp(s + 4, 24, 76));
          }}
          style={{ left: `${split}%` }}
          className="group absolute top-2 z-30 -translate-x-1/2 cursor-ew-resize touch-none select-none outline-none"
        >
          <div className="flex items-center gap-1.5 whitespace-nowrap border border-white/20 bg-[#0F1116]/95 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[#E8E6E1] shadow-[0_6px_24px_rgba(0,0,0,0.65)] transition-colors group-hover:border-[#C97A46] group-focus-visible:border-[#C97A46]">
            <GripVertical className="h-3 w-3 text-[#C97A46]" />
            Drag Seam
          </div>
        </div>

        {/* OM'S REAL 3D AVATURN AVATAR STANDING ON THE SEAM (FITTED TO PANEL) */}
        <div
          style={{ left: `${avatarLeftPct}%` }}
          className="pointer-events-auto absolute bottom-2 top-8 z-20 w-[300px] -translate-x-1/2 sm:w-[350px] lg:w-[385px]"
        >
          <OmAvatarStage
            focusSide={focusSide}
            splitPercent={split}
            avatarLeftPercent={avatarLeftPct}
            isDragging={isDragging}
            dragDirection={dragDirection}
            interactToken={interactToken}
            onAvatarClick={handleAvatarClick}
          />

          {/* Subtle grounded caption right at feet */}
          <div
            className={`pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.18em] text-[#8C8F96] transition-opacity duration-200 ${
              isDragging ? 'opacity-100 text-[#E59D6B]' : 'opacity-75'
            }`}
          >
            {isDragging ? 'Walking Seam…' : 'Click Om to Greet · Drag Seam'}
          </div>
        </div>
      </section>

      {/* BOTTOM LIVE ROUTER TRACE BAR + 5-STATION SCENARIO DOCK */}
      <footer className="relative z-20 mx-auto w-full max-w-[1440px] shrink-0 px-6 py-2.5 sm:px-10">
        {/* Live Routed Trace Inspection Row */}
        <div className="mb-2 flex flex-col gap-2 border border-white/[0.08] bg-[#111318]/90 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em]">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: readout.accent }}
              />
              <span className="truncate" style={{ color: readout.accent }}>
                {readout.trace}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#C2C4CA] sm:text-[13px]">
              {readout.summary}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {readout.secondaryLabel && readout.secondaryHref && (
              <Link
                href={readout.secondaryHref}
                className="inline-flex items-center gap-1.5 border border-white/[0.12] px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#D7D8DC] transition-colors hover:border-white/30 hover:text-white"
              >
                {readout.secondaryLabel}
              </Link>
            )}
            <Link
              href={readout.href}
              className="inline-flex items-center gap-2 px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0B0C0E] transition-opacity hover:opacity-90"
              style={{ backgroundColor: readout.accent }}
            >
              <Sparkles className="h-3 w-3" />
              {readout.ctaLabel}
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* 5-Route Interactive Scenario Dock (No Gallery) */}
        <nav
          aria-label="Interactive architecture scenarios and portfolio sections"
          className="grid grid-cols-2 gap-2 sm:grid-cols-5"
        >
          {LANDING_SCENARIOS.map((scenario) => {
            const isActive = activeScenarioId === scenario.id;
            const activeBorder =
              scenario.world === 'day'
                ? 'border-[#6B8CFF]/60 bg-[#6B8CFF]/10'
                : scenario.world === 'night'
                  ? 'border-[#C97A46]/65 bg-[#C97A46]/12'
                  : 'border-[#43D98B]/55 bg-[#43D98B]/10';

            return (
              <div
                key={scenario.id}
                className={`group flex items-center justify-between border px-3 py-2.5 transition-colors ${
                  isActive
                    ? activeBorder
                    : 'border-white/[0.08] bg-[#101216]/75 hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectScenario(scenario)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                >
                  <span className="font-mono text-[10px] text-[#787B83]">{scenario.index}</span>
                  <span
                    className={`truncate font-mono text-[10px] uppercase tracking-[0.16em] ${
                      isActive ? 'text-[#F3F2EE]' : 'text-[#A6A8AF] group-hover:text-[#F3F2EE]'
                    }`}
                  >
                    {scenario.shortLabel}
                  </span>
                </button>
                <Link
                  href={scenario.href}
                  aria-label={`Open ${scenario.shortLabel}`}
                  className="ml-2 p-1 text-[#787B83] transition-colors hover:text-[#F3F2EE]"
                >
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            );
          })}
        </nav>
      </footer>
    </div>
  );
}

export default LandingExperience;
