// ===== CHARACTER TYPES =====
export type CharacterOutfit = 'hardware' | 'java' | 'cloud' | 'farmer';

export interface CharacterState {
  outfit: CharacterOutfit;
  isWalking: boolean;
  direction: 'left' | 'right';
  position: { x: number; y: number };
}

// ===== CHAPTER TYPES =====
export interface Chapter {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  themeColor: 'blue' | 'emerald' | 'gradient';
  outfit: CharacterOutfit;
  backgroundPattern: 'circuit' | 'leaf' | 'hybrid';
  skills: string[];
  timeline: string;
}

// ===== BLOG TYPES =====
export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: 'tech' | 'farming' | 'personal';
  tags: string[];
  coverImage: string;
  publishedAt: Date;
  updatedAt: Date;
  isPublished: boolean;
  readTime: number;
}

// ===== PHOTOGRAPHY TYPES =====
export interface Photo {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  thumbnailUrl: string;
  category: 'nature' | 'tech' | 'travel' | 'farming';
  capturedAt: Date;
  uploadedAt: Date;
  metadata: {
    camera?: string;
    location?: string;
    settings?: string;
  };
}

// ===== PROJECT TYPES =====
export interface Project {
  id: string;
  title: string;
  description: string;
  category: 'it' | 'agriculture' | 'hybrid';
  technologies: string[];
  imageUrl: string;
  liveUrl?: string;
  githubUrl?: string;
  featured: boolean;
}

// ===== NAVIGATION TYPES =====
export interface NavItem {
  label: string;
  href: string;
  icon?: string;
  heroLink?: string;
}

// ===== ANIMATION TYPES =====
export interface ScrollProgress {
  progress: number;
  direction: 'up' | 'down';
  velocity: number;
}
