'use client';

import { HeroBackdrop } from '@/components/Hero/HeroBackdrop';
import { HeroSection } from '@/components/Hero/HeroSection';
import {
  StationBeatSection,
  StationFlowSection,
} from '@/components/Home/StationSection';
import { SceneHost } from '@/components/three/SceneHost';
import { SceneProvider } from '@/context/SceneContext';
import { worldContent } from '@/lib/worldContent';

export default function Home() {
  const beatStations = worldContent.stations.slice(0, 3);
  const belowStations = worldContent.stations.slice(3);

  return (
    <SceneProvider>
      <div className="relative min-h-screen bg-[#F2EFE9] text-[#14161A]">
        {/* z-index: 0 — Light ground + giant OM DESHMUKH typography behind the 3D canvas */}
        <HeroBackdrop />

        {/* z-index: 1 — Transparent WebGL studio canvas */}
        <SceneHost />

        {/* z-index: 2 — Content panels and scroll beats */}
        <div className="relative z-[2]">
          <HeroSection />

          {beatStations.map((station) => (
            <StationBeatSection key={station.id} station={station} />
          ))}

          {belowStations.map((station) => (
            <StationFlowSection key={station.id} station={station} />
          ))}

          <footer className="border-t border-[#D8D2C7] bg-[#F2EFE9] py-8">
            <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#14161A]/60">
              <span>© {new Date().getFullYear()} {worldContent.meta.name}</span>
              <span>{worldContent.meta.location} · {worldContent.meta.tagline}</span>
            </div>
          </footer>
        </div>

        {/* z-index: 3 — Filmic finish: 3.5% paper grain + very subtle edge vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[3]"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at center, transparent 58%, rgba(22, 19, 17, 0.08) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[3] opacity-[0.035]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>
    </SceneProvider>
  );
}
