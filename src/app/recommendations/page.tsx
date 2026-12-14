import type { Metadata } from 'next';
import { getAllTestimonials } from '@/lib/testimonials';
import { RecommendationsClient } from '@/components/recommendations/RecommendationsClient';

export const metadata: Metadata = {
  title: 'Echoes | Om Deshmukh',
  description: 'Testimonials and recommendations from colleagues and mentors.',
  alternates: { canonical: '/recommendations' },
};

export default function RecommendationsPage() {
  const testimonials = getAllTestimonials();
  return <RecommendationsClient testimonials={testimonials} />;
}
