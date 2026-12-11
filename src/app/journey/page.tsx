import type { Metadata } from 'next';
import { journeyContent } from '@/lib/journeyContent';
import { siteContent } from '@/lib/siteContent';
import { JourneyExperience } from '@/components/journey/JourneyExperience';

export const metadata: Metadata = {
  title: 'The Journey | Om Deshmukh',
  description: journeyContent.meta.standfirst,
};

export default function JourneyPage() {
  const { meta } = siteContent;
  const footerLabel = `${meta.name} · ${meta.location} · 2026 · built with a lot of intent`;

  return <JourneyExperience content={journeyContent} footerLabel={footerLabel} />;
}
