import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const testimonialsFile = path.join(process.cwd(), 'content/testimonials.md');

export interface Testimonial {
  name: string;
  handle: string;
  role?: string;
  avatar: string;
  text: string;
  featured?: boolean;
  linkedin?: string;
}

export function getAllTestimonials(): Testimonial[] {
  if (!fs.existsSync(testimonialsFile)) {
    return [];
  }

  const fileContents = fs.readFileSync(testimonialsFile, 'utf8');
  const { data } = matter(fileContents);
  
  return data.testimonials || [];
}
