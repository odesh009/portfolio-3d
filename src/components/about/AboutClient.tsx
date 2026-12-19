'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Briefcase,
  Cpu,
  Cloud,
  Code2,
  Gauge,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { SiteContent } from '@/lib/siteContent';

interface AboutClientProps {
  site: SiteContent;
  portraitSrc: string;
}

type RecordTab = 'roles' | 'certs' | 'metrics';

const STAGE_INSIGHTS: Record<string, string> = {
  School: 'First desktop teardown and curiosity about how machines actually think.',
  College: 'Computer engineering fundamentals — algorithms, OS internals, and networks.',
  Hardware: 'Bare-metal servers, LAN topology, and troubleshooting where software meets silicon.',
  Coding: 'A decade of shipping production Java, TypeScript, Python, and enterprise APIs.',
  Cloud: 'Enterprise Salesforce Application Architecture, CPQ at scale, and AWS migrations.',
  Agents: 'Autonomous multi-agent stacks, MCP servers, Hindsight memory, and strict eval loops.',
  'Modern farming': 'Applying soil sensors, telemetry, and automation directly to terrace & greenhouse beds.',
};

function CornerBrackets({ color = '#22D3EE' }: { color?: string }) {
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

function ProtocolSchematic({ index }: { index: string }) {
  if (index === '01') {
    return (
      <svg width="76" height="76" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <rect x="14" y="14" width="92" height="92" stroke="#1E3A5F" strokeWidth="1.25" />
        <rect x="28" y="28" width="64" height="64" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="4 4" />
        <rect x="42" y="42" width="36" height="36" fill="#071022" stroke="#E6F4FF" strokeWidth="1.25" />
        <path d="M24 28 H32 M28 24 V32" stroke="#22D3EE" strokeWidth="1.75" />
        <path d="M88 92 H96 M92 88 V96" stroke="#22D3EE" strokeWidth="1.75" />
        <circle cx="60" cy="60" r="3.5" fill="#34D399" />
      </svg>
    );
  }
  if (index === '02') {
    return (
      <svg width="76" height="76" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <rect x="14" y="34" width="32" height="52" stroke="#1E3A5F" strokeWidth="1.25" />
        <rect x="74" y="34" width="32" height="52" stroke="#1E3A5F" strokeWidth="1.25" />
        <line x1="60" y1="14" x2="60" y2="106" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="46" y1="48" x2="74" y2="48" stroke="#60A5FA" strokeWidth="1.75" />
        <line x1="46" y1="72" x2="74" y2="72" stroke="#34D399" strokeWidth="1.75" />
        <circle cx="60" cy="48" r="4" fill="#030712" stroke="#60A5FA" strokeWidth="1.5" />
        <circle cx="60" cy="72" r="4" fill="#030712" stroke="#34D399" strokeWidth="1.5" />
      </svg>
    );
  }
  if (index === '03') {
    return (
      <svg width="76" height="76" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <line x1="16" y1="60" x2="52" y2="60" stroke="#E6F4FF" strokeWidth="1.5" />
        <path d="M52 60 L72 34 H100" stroke="#34D399" strokeWidth="1.75" />
        <path d="M52 60 L72 86 H100" stroke="#22D3EE" strokeWidth="1.75" strokeDasharray="3 3" />
        <circle cx="52" cy="60" r="4.5" fill="#030712" stroke="#E6F4FF" strokeWidth="1.5" />
        <circle cx="100" cy="34" r="4.5" fill="#34D399" />
        <rect x="96" y="82" width="8" height="8" fill="#22D3EE" />
        <path d="M78 86 V102 H34 V66" stroke="#1E3A5F" strokeWidth="1.25" />
      </svg>
    );
  }
  return (
    <svg width="76" height="76" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <rect x="16" y="42" width="32" height="36" stroke="#1E3A5F" strokeWidth="1.25" />
      <rect x="74" y="34" width="32" height="52" fill="#071022" stroke="#E6F4FF" strokeWidth="1.25" />
      <line x1="82" y1="48" x2="98" y2="48" stroke="#34D399" strokeWidth="1.75" />
      <line x1="82" y1="58" x2="98" y2="58" stroke="#5B7FA1" strokeWidth="1.5" />
      <line x1="82" y1="68" x2="92" y2="68" stroke="#5B7FA1" strokeWidth="1.5" />
      <line x1="48" y1="60" x2="68" y2="60" stroke="#22D3EE" strokeWidth="1.75" />
      <path d="M62 54 L69 60 L62 66" stroke="#22D3EE" strokeWidth="1.75" />
    </svg>
  );
}

const STACK_META: Record<string, { label: string; accent: string; code: string }> = {
  agents: { label: 'Agentic AI & Memory', accent: '#22D3EE', code: 'MOD-01' },
  enterprise: { label: 'Enterprise Cloud & CRM', accent: '#60A5FA', code: 'MOD-02' },
  cloud: { label: 'Infrastructure & DevOps', accent: '#818CF8', code: 'MOD-03' },
  surface: { label: 'Interfaces & 3D Web', accent: '#34D399', code: 'MOD-04' },
};

export function AboutClient({ site, portraitSrc }: AboutClientProps) {
  const [portraitFallback, setPortraitFallback] = useState(false);
  const [selectedStageIdx, setSelectedStageIdx] = useState<number>(
    Math.max(0, site.arc.stages.length - 2)
  );
  const [activeTab, setActiveTab] = useState<RecordTab>('roles');

  const totalCerts = site.credentials.certs.reduce((acc, g) => acc + g.items.length, 0);
  const selectedStage = site.arc.stages[selectedStageIdx] ?? site.arc.stages[0];

  return (
    <div className="relative">
      {/* ================================================================= */}
      {/* 1. HOLOGRAPHIC IDENTITY HERO                                      */}
      {/* ================================================================= */}
      <section
        id="profile"
        className="relative overflow-hidden border-b border-cyan-400/15 bg-[var(--ground)] pt-8 pb-12 sm:pt-12 sm:pb-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 holo-grid-bg opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-[8%] h-[420px] w-[420px] rounded-full opacity-20 blur-[120px]"
          style={{
            background: 'radial-gradient(circle, #22D3EE 0%, #3B82F6 45%, transparent 72%)',
          }}
        />

        <div className="dossier-container relative z-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left 7 columns: Operator Narrative & Direct Actions */}
            <div className="lg:col-span-7">
              <div className="inline-flex flex-wrap items-center gap-2.5 border border-cyan-400/25 bg-cyan-400/[0.06] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
                <span>ABOUT // OM DESHMUKH · SOLUTION ARCHITECT · PUNE, IST</span>
              </div>

              <h1 className="dossier-display mt-5 text-[clamp(2.2rem,4.5vw,3.9rem)] leading-[1.04] font-semibold text-[var(--ink)]">
                I make AI useful inside{' '}
                <span className="text-cyan-300 holo-glow-text">real companies.</span>
              </h1>

              <p className="mt-5 max-w-[58ch] text-[16.5px] leading-[1.68] text-[var(--ink-70)]">
                {site.hero.deck}
              </p>

              {/* 3 Identity Pillars */}
              <div className="mt-6 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-2 border border-cyan-400/25 bg-slate-950/70 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-200">
                  <Code2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  Code · Python / TS / Apex
                </span>
                <span className="inline-flex items-center gap-2 border border-sky-400/25 bg-slate-950/70 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-sky-200">
                  <Cloud className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  Cloud · Salesforce &amp; AWS
                </span>
                <span className="inline-flex items-center gap-2 border border-indigo-400/25 bg-slate-950/70 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-indigo-200">
                  <Cpu className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
                  Agentic AI · MCP &amp; Memory
                </span>
              </div>

              {/* Primary CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-2 bg-[var(--cyan)] px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#030712] shadow-[0_0_24px_rgba(34,211,238,0.3)] transition-opacity hover:opacity-90"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Inspect 12 Systems</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>

                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 border border-cyan-400/35 bg-cyan-400/[0.07] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-400/15"
                >
                  <span>Direct Comms</span>
                </Link>

                <a
                  href="#record"
                  className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-50)] transition-colors hover:text-cyan-300"
                >
                  17 Certs &amp; Roles ↓
                </a>
              </div>
            </div>

            {/* Right 5 columns: Biometric Hologram Identity Card */}
            <div className="lg:col-span-5">
              <div className="relative holo-panel overflow-hidden p-4 sm:p-5">
                <CornerBrackets color="#22D3EE" />

                <div className="flex items-center justify-between gap-2 pb-3 border-b border-cyan-400/15 font-mono text-[9.5px] uppercase tracking-[0.18em]">
                  <span className="inline-flex items-center gap-2 text-cyan-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]" />
                    IDENTITY // LIVE STATUS
                  </span>
                  <span className="text-[var(--ink-50)]">{site.now.portraitCaption}</span>
                </div>

                {/* Portrait Viewport — clean frame without extra hologram overlays */}
                <div className="mt-3.5 overflow-hidden border border-cyan-400/15 bg-black">
                  <div className="flex h-[320px] sm:h-[360px] items-center justify-center bg-black p-4 sm:p-5">
                    <div className="relative aspect-square h-full max-w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={portraitFallback ? '/images/portrait/om-2026.jpg' : portraitSrc}
                        alt="Om Deshmukh — Solution Architect"
                        width={2000}
                        height={2000}
                        onError={() => setPortraitFallback(true)}
                        className="h-full w-full object-contain object-center"
                      />
                      {/* Mask bottom-right corner badge cleanly into pure black */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 h-[12%] w-[12%] bg-black"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-cyan-400/15 bg-[#040914] px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.16em]">
                    <span className="text-cyan-200">ASSOCIATE SPECIALIST · SYNECHRON</span>
                    <span className="text-emerald-300">VERIFIED</span>
                  </div>
                </div>

                {/* Live Now Telemetry Rows */}
                <dl className="mt-3.5 divide-y divide-cyan-400/10 border-t border-cyan-400/15">
                  {site.now.status.map((row) => (
                    <div
                      key={row.key}
                      className="grid grid-cols-12 items-baseline gap-2 py-2.5 text-[13px]"
                    >
                      <dt className="col-span-4 font-mono text-[9.5px] uppercase tracking-[0.15em] text-cyan-300/80">
                        {row.key}
                      </dt>
                      <dd className="col-span-8 text-[var(--ink)]">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>

          {/* Bottom 4 Telemetry Tiles */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {site.hero.numbers.map((item) => (
              <div
                key={item.label}
                className="relative holo-panel px-4 py-4 sm:px-5 sm:py-5"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-cyan-400/70"
                />
                <div className="flex items-baseline gap-2">
                  <span className="hud-display text-[26px] sm:text-[32px] font-semibold leading-none text-cyan-300 tabular-nums holo-glow-text">
                    {item.value}
                  </span>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-sky-300">
                    {item.unit}
                  </span>
                </div>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-50)]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. TRAJECTORY RAIL + INTERACTIVE PROOF CONSOLE (ROLES/CERTS/KPI)  */}
      {/* ================================================================= */}
      <section
        id="record"
        className="relative border-b border-cyan-400/15 bg-[var(--surface)]/50 py-14 sm:py-20"
      >
        <div className="dossier-container">
          {/* Header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-[60ch]">
              <p className="dossier-mono-label text-[var(--cyan)]">
                TRAJECTORY &amp; RECORD // {totalCerts} CERTS · 11.5 YRS
              </p>
              <h2 className="dossier-display mt-2.5 text-[30px] sm:text-[42px] leading-[1.08] font-semibold text-[var(--ink)]">
                From bare metal to{' '}
                <span className="text-cyan-300">autonomous agents.</span>
              </h2>
              <p className="mt-3 text-[15.5px] leading-[1.65] text-[var(--ink-70)]">
                {site.now.body}
              </p>
            </div>

            <Link
              href="/projects"
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-300 hover:text-cyan-200 transition-colors shrink-0"
            >
              <span>Explore shipped work</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* Interactive 7-Stage Evolution Rail */}
          <div className="relative mt-8 holo-panel p-4 sm:p-5">
            <CornerBrackets color="#38BDF8" />
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-cyan-400/15 font-mono text-[9.5px] uppercase tracking-[0.18em]">
              <span className="text-cyan-300">EVOLUTION ARC // CLICK ANY STAGE</span>
              <span className="text-[var(--ink-50)]">
                STAGE {String(selectedStageIdx + 1).padStart(2, '0')} OF{' '}
                {String(site.arc.stages.length).padStart(2, '0')}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {site.arc.stages.map((stage, idx) => {
                const isSelected = idx === selectedStageIdx;
                return (
                  <button
                    key={stage.label}
                    type="button"
                    onClick={() => setSelectedStageIdx(idx)}
                    aria-pressed={isSelected}
                    className={`group relative flex flex-col items-start border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-400/15 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
                        : 'border-cyan-400/15 bg-slate-950/60 hover:border-cyan-400/45 hover:bg-cyan-400/[0.06]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[9px] tabular-nums tracking-[0.16em] ${
                        isSelected ? 'text-cyan-300' : 'text-[var(--ink-50)]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <span
                      className={`mt-1 text-[14px] font-medium leading-tight ${
                        isSelected ? 'text-cyan-100' : 'text-[var(--ink)]'
                      }`}
                    >
                      {stage.label}
                    </span>
                    <span className="mt-1 font-mono text-[9.5px] text-[var(--ink-50)] line-clamp-1">
                      {stage.detail}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedStage && (
              <div className="mt-4 flex flex-col gap-1.5 border-t border-cyan-400/15 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[14px] leading-[1.55] text-[var(--ink-70)]">
                  <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                    [{selectedStage.label}]
                  </span>
                  {STAGE_INSIGHTS[selectedStage.label] ?? selectedStage.detail}
                </p>
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300">
                  {selectedStage.detail}
                </span>
              </div>
            )}
          </div>

          {/* Interactive Proof Console: Roles / 17 Certs / Production Impact */}
          <div className="relative mt-6 holo-panel p-5 sm:p-6">
            <CornerBrackets color="#22D3EE" />

            {/* Console Tabs */}
            <div className="flex flex-col gap-3 border-b border-cyan-400/15 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Verified career record"
                className="flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'roles'}
                  onClick={() => setActiveTab('roles')}
                  className={`inline-flex items-center gap-2 border px-3.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] transition-all cursor-pointer ${
                    activeTab === 'roles'
                      ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                      : 'border-cyan-400/20 bg-slate-950/60 text-[var(--ink-70)] hover:border-cyan-400/45 hover:text-cyan-200'
                  }`}
                >
                  <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Career Timeline ({site.credentials.roles.length})</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'certs'}
                  onClick={() => setActiveTab('certs')}
                  className={`inline-flex items-center gap-2 border px-3.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] transition-all cursor-pointer ${
                    activeTab === 'certs'
                      ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                      : 'border-cyan-400/20 bg-slate-950/60 text-[var(--ink-70)] hover:border-cyan-400/45 hover:text-cyan-200'
                  }`}
                >
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Certifications ({totalCerts})</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'metrics'}
                  onClick={() => setActiveTab('metrics')}
                  className={`inline-flex items-center gap-2 border px-3.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] transition-all cursor-pointer ${
                    activeTab === 'metrics'
                      ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                      : 'border-cyan-400/20 bg-slate-950/60 text-[var(--ink-70)] hover:border-cyan-400/45 hover:text-cyan-200'
                  }`}
                >
                  <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Production Impact ({site.numbers.length})</span>
                </button>
              </div>

              <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
                VERIFIED RECORD · 2009–2026
              </span>
            </div>

            {/* Tab Panel 1: Career Timeline */}
            {activeTab === 'roles' && (
              <div role="tabpanel" className="mt-6 space-y-4">
                {site.credentials.roles.map((role, idx) => {
                  const isCurrent = idx === 0;
                  return (
                    <div
                      key={`${role.org}-${role.period}`}
                      className={`relative grid grid-cols-1 gap-3 border p-4 sm:grid-cols-12 sm:items-center sm:gap-5 ${
                        isCurrent
                          ? 'border-cyan-400/45 bg-cyan-400/[0.06]'
                          : 'border-cyan-400/15 bg-slate-950/55'
                      }`}
                    >
                      <div className="sm:col-span-3 flex items-center gap-2.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            isCurrent
                              ? 'bg-emerald-400 shadow-[0_0_10px_#34D399]'
                              : 'bg-cyan-400/60'
                          }`}
                        />
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-cyan-300 tabular-nums">
                          {role.period}
                        </span>
                      </div>

                      <div className="sm:col-span-4">
                        <p className="text-[16px] font-medium text-[var(--ink)]">
                          {role.role}
                        </p>
                        <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-sky-300">
                          {role.org}
                        </p>
                      </div>

                      <p className="sm:col-span-5 text-[14px] leading-[1.55] text-[var(--ink-70)]">
                        {role.note}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tab Panel 2: 17 Certifications Vault */}
            {activeTab === 'certs' && (
              <div
                role="tabpanel"
                className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
              >
                {site.credentials.certs.map((group) => (
                  <div
                    key={group.group}
                    className="border border-cyan-400/20 bg-slate-950/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-cyan-400/15 pb-2.5">
                      <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        {group.group}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--ink-50)] tabular-nums">
                        {String(group.items.length).padStart(2, '0')}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-2.5">
                      {group.items.map((certLine) => {
                        const [name, ...rest] = certLine.split(' — ');
                        const meta = rest.join(' — ');
                        return (
                          <li key={certLine} className="text-[13px] leading-[1.45]">
                            <p className="font-medium text-[var(--ink)]">{name}</p>
                            {meta && (
                              <p className="mt-0.5 font-mono text-[9.5px] tracking-[0.06em] text-[var(--ink-50)]">
                                {meta}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {/* Tab Panel 3: Production Impact Metrics */}
            {activeTab === 'metrics' && (
              <div
                role="tabpanel"
                className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {site.numbers.map((metric) => (
                  <div
                    key={metric.value + metric.source}
                    className="flex flex-col justify-between border border-cyan-400/20 bg-slate-950/60 p-5"
                  >
                    <div>
                      <p className="hud-display text-[30px] sm:text-[34px] font-semibold leading-none text-cyan-300 tabular-nums holo-glow-text">
                        {metric.value}
                      </p>
                      <p className="mt-3 text-[14.5px] leading-[1.55] text-[var(--ink-70)]">
                        {metric.label}
                      </p>
                    </div>
                    <p className="mt-4 border-t border-cyan-400/15 pt-2.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-sky-300/80">
                      {metric.source}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. STACK MATRIX & ARCHITECTURE PROTOCOL                           */}
      {/* ================================================================= */}
      <section
        id="protocol"
        className="relative border-b border-cyan-400/15 bg-[var(--ground)] py-14 sm:py-20"
      >
        <div className="dossier-container">
          {/* Tech Stack Quadrants */}
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="dossier-mono-label text-[var(--cyan)]">
                SYSTEMS STACK // {site.stack.kicker}
              </p>
              <h2 className="dossier-display mt-2.5 text-[30px] sm:text-[40px] leading-[1.08] font-semibold text-[var(--ink)]">
                Tools I ship in production.
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-50)]">
              <Layers className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              4 CORE LAYERS
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {site.stack.groups.map((group) => {
              const meta = STACK_META[group.name] ?? {
                label: group.name,
                accent: '#22D3EE',
                code: 'MOD',
              };
              return (
                <div
                  key={group.name}
                  className="relative holo-panel p-5 transition-colors hover:border-cyan-400/45"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t-2 border-l-2"
                    style={{ borderColor: meta.accent }}
                  />
                  <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.16em]">
                    <span style={{ color: meta.accent }}>{meta.code}</span>
                    <span className="text-[var(--ink-50)]">{group.items.length} TOOLS</span>
                  </div>
                  <h3 className="mt-2 text-[17px] font-medium text-[var(--ink)]">
                    {meta.label}
                  </h3>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {group.items.map((tech) => (
                      <span
                        key={tech}
                        className="border border-cyan-400/20 bg-slate-950/70 px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-[#CFE9FF]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* How I Work — 4 Operating Protocols */}
          <div className="mt-16">
            <p className="dossier-mono-label text-[var(--cyan)]">
              OPERATING PROTOCOL // {site.process.kicker}
            </p>
            <h2 className="dossier-display mt-2.5 text-[30px] sm:text-[40px] leading-[1.08] font-semibold text-[var(--ink)]">
              {site.process.title}
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {site.process.steps.map((step) => (
                <div
                  key={step.index}
                  className="relative holo-panel flex flex-col justify-between p-5"
                >
                  <CornerBrackets color="#22D3EE" />
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="hud-display text-[22px] font-semibold text-cyan-300">
                        {step.index}
                      </span>
                      <ProtocolSchematic index={step.index} />
                    </div>
                    <h3 className="mt-4 text-[18px] font-medium text-[var(--ink)]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-[1.62] text-[var(--ink-70)]">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
