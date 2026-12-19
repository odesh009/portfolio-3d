'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ArrowRight, Cpu, Cloud, Code2, Radio, Sparkles } from 'lucide-react';
import {
  DOMAIN_ORDER,
  getCommandSectors,
  getHoloDomains,
  type CommandSector,
  type HoloDomainId,
} from './holoCommandData';

const HoloCommandScene = dynamic(() => import('./HoloCommandScene'), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-label="Loading interactive portrait of Om Deshmukh"
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#030712]"
    >
      {/* Static poster so first paint is never an empty initializing panel */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/portrait/om-2026-cut.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[86%] max-h-[560px] -translate-x-1/2 -translate-y-1/2 object-contain opacity-80"
      />
      <span className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap border border-cyan-400/30 bg-[#030712]/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-200">
        Initializing Holo-Core…
      </span>
    </div>
  ),
});

function HudCornerBrackets({ color = '#22D3EE' }: { color?: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -left-px h-2.5 w-2.5 border-t-2 border-l-2"
        style={{ borderColor: color }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -right-px h-2.5 w-2.5 border-t-2 border-r-2"
        style={{ borderColor: color }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2"
        style={{ borderColor: color }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2"
        style={{ borderColor: color }}
      />
    </>
  );
}

function DomainIcon({ id, className }: { id: HoloDomainId; className?: string }) {
  if (id === 'code') return <Code2 className={className} />;
  if (id === 'cloud') return <Cloud className={className} />;
  if (id === 'ai') return <Cpu className={className} />;
  return <Radio className={className} />;
}

export function LandingExperience({ essayCount }: { essayCount: number }) {
  const router = useRouter();
  const [activeDomain, setActiveDomain] = useState<HoloDomainId>('all');
  const [activeSectorId, setActiveSectorId] = useState<string>('about');
  const [pulseToken, setPulseToken] = useState<number>(1);
  const [interactToken, setInteractToken] = useState<number>(0);

  const holoDomains = useMemo(() => getHoloDomains(essayCount), [essayCount]);
  const commandSectors = useMemo(
    () => getCommandSectors(essayCount),
    [essayCount],
  );
  const domainCfg = holoDomains[activeDomain];

  const activeSectorIndex = useMemo(() => {
    const idx = commandSectors.findIndex((s) => s.id === activeSectorId);
    return idx >= 0 ? idx : 0;
  }, [activeSectorId, commandSectors]);

  const activeSector: CommandSector =
    commandSectors[activeSectorIndex] ?? commandSectors[0];

  const handleSelectDomain = useCallback(
    (domain: HoloDomainId) => {
      setActiveDomain(domain);
      setActiveSectorId(holoDomains[domain].targetSectorId);
      setPulseToken((t) => t + 1);
    },
    [holoDomains],
  );

  const handleSelectSector = useCallback(
    (sector: CommandSector) => {
      if (activeSectorId === sector.id) {
        router.push(sector.href);
        return;
      }
      setActiveSectorId(sector.id);
      setActiveDomain(sector.domain);
      setPulseToken((t) => t + 1);
    },
    [activeSectorId, router],
  );

  const handleAvatarClick = useCallback(() => {
    setPulseToken((t) => t + 1);
    setInteractToken((t) => t + 1);
  }, []);

  return (
    <div className="relative flex min-h-[calc(100dvh-4rem)] flex-col bg-[#030712] text-[#E6F4FF] lg:[@media(min-height:760px)]:h-[calc(100dvh-4rem)] lg:[@media(min-height:760px)]:max-h-[calc(100dvh-4rem)] lg:[@media(min-height:760px)]:overflow-hidden">
      {/* FULL-BLEED 3D HOLOGRAPHIC COMMAND STAGE (Desktop background layer) */}
      <div className="pointer-events-none fixed inset-0 z-0 hidden lg:block">
        <div className="pointer-events-auto h-full w-full pt-16">
          <HoloCommandScene
            essayCount={essayCount}
            activeDomain={activeDomain}
            activeSectorIndex={activeSectorIndex}
            pulseToken={pulseToken}
            interactToken={interactToken}
            onAvatarClick={handleAvatarClick}
            onSelectDomain={handleSelectDomain}
          />
        </div>
        {/* Subtle edge vignette + ultra-faint holo scanlines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 64% 66% at 50% 48%, transparent 32%, rgba(3, 7, 18, 0.72) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 holo-scanlines opacity-50"
        />
      </div>

      {/* TOP HOLOGRAPHIC COMMAND HEADER */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1520px] shrink-0 flex-col gap-3 border-b border-cyan-400/15 bg-[#030712]/65 px-4 py-3 backdrop-blur-md sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:bg-transparent lg:px-10 lg:py-3 lg:backdrop-blur-none">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.2em] text-cyan-300 sm:text-[10px]">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]" />
              SYS.ID // OM DESHMUKH · SOLUTION ARCHITECT · SYNECHRON
            </span>
            <span className="inline-flex items-center gap-1.5 border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-cyan-200 lg:hidden">
              17 CERTS · 11.5 YRS
            </span>
          </div>
          <h1 className="dossier-display mt-1 text-[clamp(1.35rem,3.1vw,2.2rem)] font-semibold leading-[1.08] text-[#E6F4FF]">
            Architecting{' '}
            <span className="text-cyan-300 holo-glow-text">Code</span>,{' '}
            <span className="text-sky-400">Cloud</span> &amp;{' '}
            <span className="text-indigo-300">Agentic AI</span>.
          </h1>
        </div>

        {/* Interactive Telemetry Channel Selector */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div
            className="grid w-full grid-cols-4 border border-cyan-400/25 bg-[#060E1F]/85 p-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] backdrop-blur-md sm:inline-flex sm:w-auto sm:text-[10px]"
            role="group"
            aria-label="Filter holographic telemetry by Code, Cloud, or Agentic AI"
          >
            {DOMAIN_ORDER.map((id) => {
              const cfg = holoDomains[id];
              const isSelected = activeDomain === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectDomain(id)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 transition-all cursor-pointer sm:px-3.5 ${
                    isSelected
                      ? 'bg-cyan-400/20 text-cyan-200 shadow-[inset_0_0_12px_rgba(34,211,238,0.22)]'
                      : 'text-[#7A9AB8] hover:text-cyan-100'
                  }`}
                >
                  <DomainIcon id={id} className="hidden h-3 w-3 sm:block" />
                  <span>{cfg.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-2 border border-cyan-400/20 bg-[#060E1F]/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BC1E2] backdrop-blur-md lg:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
            17 Certs · Open to Roles
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* DESKTOP FLOATING HUD WINGS OVER FULL-BLEED 3D HOLOGRAPHIC STAGE       */}
      {/* ===================================================================== */}
      <section
        className="pointer-events-none relative z-20 mx-auto hidden w-full max-w-[1520px] flex-1 items-center justify-between px-10 py-4 lg:flex"
        aria-label="Interactive Holographic Command Telemetry"
      >
        {/* LEFT WING: CODE / CLOUD / AI IDENTITY MATRIX */}
        <aside className="pointer-events-auto relative w-[305px] xl:w-[345px] holo-panel p-4 xl:p-5">
          <HudCornerBrackets color={domainCfg.accent} />

          <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.18em]">
            <span className="flex items-center gap-2" style={{ color: domainCfg.accent }}>
              <DomainIcon id={activeDomain} className="h-3.5 w-3.5" />
              {domainCfg.code}
            </span>
            <span className="text-[#7A9AB8]">PUNE · IST</span>
          </div>

          <h2 className="dossier-display mt-2.5 text-xl font-semibold text-[#E6F4FF]">
            {domainCfg.label}
          </h2>
          <p className="mt-1 font-mono text-[10px] tracking-[0.08em] text-cyan-300/75">
            {domainCfg.tagline}
          </p>

          <p className="mt-3 text-[13px] leading-[1.6] text-[#9CC0DE]">
            {domainCfg.summary}
          </p>

          {/* 3-Column Live Metrics */}
          <div className="mt-4 grid grid-cols-3 gap-2 border-y border-cyan-400/15 py-3">
            {domainCfg.metrics.map((m) => (
              <div key={m.label}>
                <div
                  className="hud-display text-sm font-semibold tabular-nums xl:text-[15px]"
                  style={{ color: domainCfg.accent }}
                >
                  {m.value}
                </div>
                <div className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#8FB0CC]">
                  {m.label}
                </div>
              </div>
            ))}
          </div>

          {/* Tech Stack Telemetry Chips */}
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {domainCfg.stack.map((tech) => (
              <span
                key={tech}
                className="border border-cyan-400/20 bg-cyan-400/[0.06] px-2 py-0.5 font-mono text-[9.5px] tracking-[0.06em] text-[#CFE9FF]"
              >
                {tech}
              </span>
            ))}
          </div>
        </aside>

        {/* CENTER AVATAR INTERACTION PROMPT (Unobstructed 3D Om Stage) */}
        <div className="mt-auto pb-1 text-center">
          <div className="inline-flex items-center gap-2 border border-cyan-400/20 bg-[#030712]/70 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-200/80 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
            Drag Avatar to Orbit · Click for Action · Click 3D Modules to Switch Channel
          </div>
        </div>

        {/* RIGHT WING: ACTIVE SECTOR BRIEFING */}
        <aside className="pointer-events-auto relative w-[305px] xl:w-[345px] holo-panel p-4 xl:p-5">
          <HudCornerBrackets color={activeSector.accent} />

          <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.18em]">
            <span className="flex items-center gap-2" style={{ color: activeSector.accent }}>
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: activeSector.accent,
                  boxShadow: `0 0 10px ${activeSector.accent}`,
                }}
              />
              {activeSector.code}
            </span>
            <span className="text-[#7A9AB8]">READY</span>
          </div>

          <h2 className="dossier-display mt-2.5 text-xl font-semibold text-[#E6F4FF]">
            {activeSector.title}
          </h2>
          <p className="mt-1 font-mono text-[9.5px] tracking-[0.08em] text-[#8FB0CC]">
            {activeSector.traceLabel}
          </p>

          <p className="mt-3 text-[13px] leading-[1.6] text-[#9CC0DE]">
            {activeSector.summary}
          </p>

          {/* Sector Highlights */}
          <ul className="mt-3.5 space-y-1.5 border-t border-cyan-400/15 pt-3">
            {activeSector.highlights.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 font-mono text-[10px] tracking-[0.06em] text-[#CFE9FF]"
              >
                <span
                  className="h-1 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: activeSector.accent }}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Action Buttons */}
          <div className="mt-4 flex items-center gap-2">
            <Link
              href={activeSector.href}
              className="inline-flex flex-1 items-center justify-center gap-2 px-3.5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#030712] transition-opacity hover:opacity-90"
              style={{
                backgroundColor: activeSector.accent,
                boxShadow: `0 0 20px ${activeSector.accent}44`,
              }}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              {activeSector.ctaLabel}
              <ArrowRight className="h-3 w-3 shrink-0" />
            </Link>

            {activeSector.secondaryLabel && activeSector.secondaryHref && (
              <Link
                href={activeSector.secondaryHref}
                className="inline-flex items-center justify-center border border-cyan-400/25 bg-cyan-400/[0.06] px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-cyan-100 transition-colors hover:border-cyan-300/60"
              >
                {activeSector.secondaryLabel}
              </Link>
            )}
          </div>
        </aside>
      </section>

      {/* ===================================================================== */}
      {/* MOBILE & TABLET VIEW (< lg: < 1024px)                                 */}
      {/* ===================================================================== */}
      <section
        className="relative z-10 flex flex-col lg:hidden"
        aria-label="Mobile Holographic Command Stage"
      >
        {/* Full-width 3D Holo Stage */}
        <div className="relative h-[340px] w-full overflow-hidden border-b border-cyan-400/15 sm:h-[400px]">
          <HoloCommandScene
            essayCount={essayCount}
            activeDomain={activeDomain}
            activeSectorIndex={activeSectorIndex}
            pulseToken={pulseToken}
            interactToken={interactToken}
            onAvatarClick={handleAvatarClick}
            onSelectDomain={handleSelectDomain}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 holo-scanlines opacity-40"
          />
          <div className="pointer-events-none absolute bottom-2 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap border border-cyan-400/20 bg-[#030712]/75 px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-cyan-200/80">
            Drag Om to Orbit · Tap for Action
          </div>
        </div>

        {/* Compact Mobile Identity & Active Sector Briefing */}
        <div className="space-y-3 px-4 pt-4 sm:px-8">
          <div className="relative holo-panel p-4">
            <HudCornerBrackets color={domainCfg.accent} />
            <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.16em]">
              <span style={{ color: domainCfg.accent }}>{domainCfg.code}</span>
              <span className="text-[#7A9AB8]">{domainCfg.tagline.split('·')[0]}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#9CC0DE] sm:text-[13px]">
              {domainCfg.summary}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-cyan-400/15 pt-2.5">
              {domainCfg.metrics.map((m) => (
                <div key={m.label}>
                  <div
                    className="hud-display text-xs font-semibold tabular-nums sm:text-sm"
                    style={{ color: domainCfg.accent }}
                  >
                    {m.value}
                  </div>
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#8FB0CC]">
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative holo-panel p-4">
            <HudCornerBrackets color={activeSector.accent} />
            <div className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.16em]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: activeSector.accent }}
              />
              <span style={{ color: activeSector.accent }}>{activeSector.code}</span>
            </div>
            <h2 className="dossier-display mt-1.5 text-lg font-semibold text-[#E6F4FF]">
              {activeSector.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9CC0DE] sm:text-[13px]">
              {activeSector.summary}
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <Link
                href={activeSector.href}
                className="inline-flex flex-1 items-center justify-center gap-2 px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#030712]"
                style={{ backgroundColor: activeSector.accent }}
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                {activeSector.ctaLabel}
                <ArrowRight className="h-3 w-3 shrink-0" />
              </Link>
              {activeSector.secondaryLabel && activeSector.secondaryHref && (
                <Link
                  href={activeSector.secondaryHref}
                  className="inline-flex items-center justify-center border border-cyan-400/25 px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-cyan-100"
                >
                  {activeSector.secondaryLabel}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BOTTOM 4-SECTOR HOLOGRAPHIC COMMAND DOCK (NO JOURNEY)                 */}
      {/* ===================================================================== */}
      <footer className="relative z-20 mx-auto w-full max-w-[1520px] shrink-0 px-4 py-4 sm:px-8 lg:px-10 lg:py-3.5">
        <nav
          aria-label="Holographic Command Sectors"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3"
        >
          {commandSectors.map((sector) => {
            const isActive = activeSectorId === sector.id;
            return (
              <div
                key={sector.id}
                className={`group relative flex items-center justify-between border px-3.5 py-3 transition-all backdrop-blur-md ${
                  isActive
                    ? 'border-cyan-400/65 bg-cyan-400/[0.12] shadow-[0_0_24px_rgba(34,211,238,0.14)]'
                    : 'border-cyan-400/15 bg-[#060E1F]/80 hover:border-cyan-400/40 hover:bg-[#08152D]/85'
                }`}
              >
                {/* Top active holo accent line */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] transition-opacity"
                  style={{
                    backgroundColor: sector.accent,
                    opacity: isActive ? 1 : 0,
                  }}
                />

                <button
                  type="button"
                  onClick={() => handleSelectSector(sector)}
                  className="flex min-w-0 flex-1 flex-col text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="hud-display text-[10px] font-semibold"
                      style={{ color: isActive ? sector.accent : '#7A9AB8' }}
                    >
                      {sector.index}
                    </span>
                    <span
                      className={`truncate font-mono text-[11px] uppercase tracking-[0.16em] ${
                        isActive ? 'text-[#E6F4FF]' : 'text-[#95B6D6] group-hover:text-[#E6F4FF]'
                      }`}
                    >
                      {sector.shortLabel}
                    </span>
                  </div>
                  <span className="mt-1 hidden truncate font-mono text-[9px] tracking-[0.06em] text-[#7A9AB8] sm:block">
                    {sector.highlights[0]}
                  </span>
                </button>

                <Link
                  href={sector.href}
                  aria-label={`Open ${sector.shortLabel}`}
                  className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center border border-cyan-400/20 text-[#7A9AB8] transition-colors hover:border-cyan-300 hover:bg-cyan-400/15 hover:text-cyan-200"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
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
