import type { Metadata } from 'next';
import { journeyContent } from '@/lib/journeyContent';
import { JourneyExperience } from '@/components/journey/JourneyExperience';

export const metadata: Metadata = {
  title: 'The Journey | Om Deshmukh',
  description: journeyContent.meta.standfirst,
  alternates: { canonical: '/journey' },
};

export default function JourneyPage() {
  return <JourneyExperience content={journeyContent} />;
}
