import type { Metadata } from 'next';
import Link from 'next/link';
import { journeyContent } from '@/lib/journeyContent';
import { JourneyV2Experience } from '@/components/journey/JourneyV2Experience';

export const metadata: Metadata = {
  title: 'The Journey (v2) | Om Deshmukh',
  description: journeyContent.meta.standfirst,
  robots: { index: false },
};

export default function JourneyV2Page() {
  return (
    <div>
      <div className="border-b border-[var(--line)] bg-[var(--ground)] px-4 py-1.5">
        <div className="dossier-container flex flex-wrap items-center justify-between gap-2">
          <p className="dossier-mono-label text-[var(--ink-50)]">
            JOURNEY V2 — ROOM WALK-THROUGH
          </p>
          <Link
            href="/journey"
            className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--copper)] hover:text-[var(--ink)] transition-colors"
          >
            Back to gallery wall →
          </Link>
        </div>
      </div>
      <JourneyV2Experience content={journeyContent} />
    </div>
  );
}
