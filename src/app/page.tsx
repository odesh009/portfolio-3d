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
      <div className="relative min-h-screen bg-[#F2EFE9] text-[#101214]">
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

          <footer className="border-t border-[#d8d2c7] bg-[#F2EFE9] py-8">
            <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#6f6a63]">
              <span>© {new Date().getFullYear()} {worldContent.meta.name}</span>
              <span>{worldContent.meta.location} · {worldContent.meta.tagline}</span>
            </div>
          </footer>
        </div>
      </div>
    </SceneProvider>
  );
}
