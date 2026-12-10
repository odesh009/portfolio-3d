import { getAllProjects } from '@/lib/projects';
import ProjectsClient from './ProjectsClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Projects | Om Deshmukh',
  description: 'Explore my portfolio of cloud architecture, AgriTech innovations, full-stack development, and playable AI games.',
};

export default function ProjectsPage() {
  // Load projects on the server
  const projects = getAllProjects();

  return <ProjectsClient initialProjects={projects} />;
}
