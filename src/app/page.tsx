'use client';

import { HeroSection } from '@/components/Hero/HeroSection';
import { SpineSection } from '@/components/Home/SpineSection';
import { WorkTeaser } from '@/components/Home/WorkTeaser';
import { SceneProvider } from '@/context/SceneContext';
import { SceneHost } from '@/components/three/SceneHost';
import { homeContent } from '@/lib/homeContent';

export default function Home() {
  return (
    <SceneProvider>
      {/* Persistent full-viewport 3D canvas (home page only) */}
      <SceneHost />

      {/* Present-tense DOM spine over the 3D world */}
      <div className="relative z-10">
        <section className="relative">
          <HeroSection />
        </section>

        {homeContent.sections.map((section, index) => (
          <SpineSection key={section.id} section={section} index={index} />
        ))}

        <WorkTeaser work={homeContent.work} />
      </div>
    </SceneProvider>
  );
}
