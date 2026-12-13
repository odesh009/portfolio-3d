import type { Metadata } from 'next';
import { journeyContent } from '@/lib/journeyContent';

export const metadata: Metadata = {
  title: 'The Journey | Om Deshmukh',
  description: journeyContent.meta.standfirst,
  alternates: { canonical: '/journey' },
};

export default function JourneyPage() {
  return (
    <div className="relative min-h-[100dvh] bg-[var(--ground)]">
      <iframe
        src="/journey-corridor.html"
        title="The journey — 3D corridor"
        scrolling="no"
        className="fixed inset-x-0 top-16 bottom-0 z-0 h-[calc(100dvh-4rem)] w-full border-0"
      />
      <noscript>
        <div className="fixed inset-x-0 bottom-4 z-[61] flex justify-center px-4">
          <a
            href="/journey/v2"
            className="rounded-full border border-white/20 bg-black/85 px-5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-white"
          >
            Open the room walk-through
          </a>
        </div>
      </noscript>
    </div>
  );
}
