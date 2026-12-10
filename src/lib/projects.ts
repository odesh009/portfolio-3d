import fs from 'fs';
import path from 'path';

const projectsFile = path.join(process.cwd(), 'content/projects/projects.json');

export interface ProjectHighlight {
  value: string;
  label: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  tagline?: string;
  category: 'it' | 'agriculture' | 'hybrid';
  technologies: string[];
  featured: boolean;
  /** Renders above the grid as the large showcase card */
  spotlight?: boolean;
  link?: string;
  github?: string;
  image?: string;
  liveUrl?: string;
  blogSlug?: string;
  githubUrl?: string;
  highlights?: ProjectHighlight[];
}

/**
 * Get all projects
 */
export function getAllProjects(): Project[] {
  try {
    if (!fs.existsSync(projectsFile)) {
      console.warn('Projects file not found, returning empty array');
      return [];
    }
    
    const fileContents = fs.readFileSync(projectsFile, 'utf8');
    const projects = JSON.parse(fileContents);
    return projects;
  } catch (error) {
    console.error('Error reading projects:', error);
    return [];
  }
}

/**
 * Get projects by category
 */
export function getProjectsByCategory(category: string): Project[] {
  const allProjects = getAllProjects();
  
  if (category === 'all') {
    return allProjects;
  }
  
  return allProjects.filter(project => 
    project.category.toLowerCase() === category.toLowerCase()
  );
}

/**
 * Get featured projects
 */
export function getFeaturedProjects(): Project[] {
  const allProjects = getAllProjects();
  return allProjects.filter(project => project.featured);
}

/**
 * Get a single project by ID
 */
export function getProjectById(id: string): Project | null {
  const allProjects = getAllProjects();
  return allProjects.find(project => project.id === id) || null;
}
