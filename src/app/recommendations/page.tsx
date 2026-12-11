import { TestimonialsSection } from '@/components/Testimonials/TestimonialsSection';
import { Metadata } from 'next';
import { getAllTestimonials } from '@/lib/testimonials';

export const metadata: Metadata = {
  title: 'Echoes | Om Deshmukh',
  description: 'Testimonials and recommendations from colleagues and mentors.',
  alternates: { canonical: '/recommendations' },
};

export default function RecommendationsPage() {
  const testimonialData = getAllTestimonials();
  
  const testimonials = testimonialData.map(t => ({
    author: {
        name: t.name,
        handle: t.handle,
        avatar: t.avatar
    },
    text: t.text,
    href: t.linkedin || "#"
  }));

  return (
    <div className="min-h-screen bg-slate-950">
      <TestimonialsSection 
        title="The Network Echoes"
        description="Trusted by Peers, Leaders & Mentors"
        testimonials={testimonials}
        className=""
      />
    </div>
  );
}
