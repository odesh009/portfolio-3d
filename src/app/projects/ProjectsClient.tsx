'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useState } from 'react';
import type { Project } from '@/lib/projects';

interface ProjectsClientProps {
  initialProjects: Project[];
}

const categoryLabels: Record<Project['category'], string> = {
  it: 'IT',
  agriculture: 'Agriculture',
  hybrid: 'Hybrid',
};

const categoryStyles: Record<Project['category'], string> = {
  it: 'bg-stone-100 text-stone-700',
  agriculture: 'bg-[var(--copper-soft)] text-[var(--copper)]',
  hybrid: 'bg-stone-200 text-stone-800',
};

export default function ProjectsClient({ initialProjects }: ProjectsClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // The spotlight project is showcased above the grid and is never listed twice
  const featuredProject = initialProjects.find((project) => project.spotlight);
  const gridProjects = initialProjects.filter((project) => !project.spotlight);

  // Filter projects based on selected category
  const filteredProjects = selectedCategory === 'all'
    ? gridProjects
    : gridProjects.filter(p => p.category === selectedCategory.toLowerCase());

  // The spotlight still respects the active filter
  const spotlightProject = featuredProject && (
    selectedCategory === 'all' || featuredProject.category === selectedCategory
  ) ? featuredProject : null;

  return (
    <div className="min-h-screen pt-24 pb-16 bg-stone-50 relative overflow-hidden">
      {/* Custom SVG Artwork Background */}
      <div className="fixed inset-0 pointer-events-none">
        <svg className="w-full h-full" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          {/* Blueprint grid */}
          <defs>
            <pattern id="projects-grid" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="var(--hairline)" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#projects-grid)" opacity="0.5" />
          
          {/* Circuit paths - left */}
          <g stroke="var(--hairline)" strokeWidth="1.5" fill="none" opacity="0.2">
            <path d="M0 150 H120 V280 H60 V400" />
            <path d="M120 150 V80 H250" />
            <circle cx="120" cy="150" r="5" fill="var(--muted)" />
            <circle cx="60" cy="400" r="4" fill="var(--muted)" />
            <rect x="100" y="260" width="40" height="40" rx="4" />
          </g>
          
          {/* Network nodes - center top */}
          <g opacity="0.15">
            <circle cx="960" cy="100" r="8" fill="var(--copper)" />
            <circle cx="860" cy="180" r="6" fill="var(--muted)" />
            <circle cx="1060" cy="180" r="6" fill="var(--muted)" />
            <line x1="960" y1="100" x2="860" y2="180" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="4,4" />
            <line x1="960" y1="100" x2="1060" y2="180" stroke="var(--hairline)" strokeWidth="1" strokeDasharray="4,4" />
          </g>
          
          {/* Green organic elements - right */}
          <g stroke="var(--hairline)" strokeWidth="1.5" fill="none" opacity="0.15">
            <path d="M1920 400 H1800 Q1750 450 1800 500 H1920" />
            <path d="M1850 600 Q1900 550 1920 600" />
            <circle cx="1800" cy="450" r="5" fill="var(--muted)" />
          </g>
          
          {/* Bottom decorative elements */}
          <g stroke="var(--hairline)" strokeWidth="1" fill="none" opacity="0.12">
            <path d="M200 1080 V950 H350 V1080" />
            <path d="M1600 1080 V900 Q1650 850 1700 900 V1080" />
            <circle cx="350" cy="950" r="4" fill="var(--muted)" />
          </g>
          
          {/* Floating particles */}
          <g fill="var(--muted)" opacity="0.2">
            <circle cx="400" cy="300" r="3" />
            <circle cx="1500" cy="250" r="2.5" />
            <circle cx="800" cy="600" r="2" />
            <circle cx="1200" cy="700" r="3" />
          </g>
        </svg>
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* Header */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl lg:text-5xl font-bold mb-4">
            <span className="text-[var(--copper)]">Creations</span>
          </h1>
          <p className="text-xl text-stone-600 max-w-2xl mx-auto">
            From enterprise cloud solutions to smart agriculture innovations
          </p>
        </motion.div>

        {/* Spotlight Project */}
        {spotlightProject && (
          <motion.article
            className="relative mb-14 bg-white/90 backdrop-blur-sm rounded-2xl border border-stone-200 overflow-hidden hover:border-[var(--copper)] hover:shadow-xl hover:shadow-[var(--copper-soft)]/50 transition-colors"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
          >
            <div className="grid lg:grid-cols-[1.15fr_1fr]">
              {/* Cover art */}
              <div className="relative aspect-[1200/630] lg:aspect-auto lg:min-h-[380px] bg-stone-950">
                {spotlightProject.image && (
                  <Image
                    src={spotlightProject.image}
                    alt={`${spotlightProject.title} cover art`}
                    fill
                    priority
                    sizes="(min-width: 1024px) 55vw, 100vw"
                    className="object-contain"
                  />
                )}
                {/* Blend the dark cover into the card edge */}
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-stone-950/20" />
                <div className="absolute inset-0 ring-1 ring-inset ring-white/10" />

                {/* Live link over the art */}
                {spotlightProject.liveUrl && (
                  <a
                    href={spotlightProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Play ${spotlightProject.title}`}
                    className="group/cover absolute inset-0 z-10 flex items-center justify-center bg-stone-950/0 hover:bg-stone-950/35 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/95 text-stone-900 text-sm font-semibold shadow-lg opacity-0 translate-y-2 hover:translate-y-0 transition-all group-hover/cover:opacity-100 group-hover/cover:translate-y-0">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                      Play now
                    </span>
                  </a>
                )}
              </div>

              {/* Details */}
              <div className="relative flex flex-col p-6 sm:p-8 lg:p-10">
                <div className="flex items-center gap-2 mb-4">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--copper)] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--copper)]" />
                  </span>
                  <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[var(--copper)]">
                    Latest Build
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--copper-soft)] text-[var(--copper)] text-[11px] font-medium">
                    Live
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-stone-800 mb-1">
                  {spotlightProject.title}
                </h2>
                {spotlightProject.tagline && (
                  <p className="text-base text-[var(--copper)] italic mb-4">
                    {spotlightProject.tagline}
                  </p>
                )}

                <p className="text-stone-600 mb-5">
                  {spotlightProject.description}
                </p>

                {/* Technologies */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {spotlightProject.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="px-2 py-1 rounded text-xs bg-stone-100 text-stone-600 border border-stone-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                {/* Stats */}
                {spotlightProject.highlights && spotlightProject.highlights.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mb-7">
                    {spotlightProject.highlights.map((highlight) => (
                      <div
                        key={highlight.label}
                        className="rounded-xl bg-stone-50 border border-stone-200 px-3 py-2"
                      >
                        <p className="text-lg font-bold text-[var(--copper)] leading-tight">
                          {highlight.value}
                        </p>
                        <p className="text-[11px] text-stone-500 leading-tight">
                          {highlight.label}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 mt-auto">
                  {spotlightProject.liveUrl && (
                    <a
                      href={spotlightProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--copper)] text-white text-sm font-semibold shadow-md shadow-[var(--copper)]/20 hover:shadow-lg hover:shadow-[var(--copper)]/30 transition-shadow"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                      Play the game
                    </a>
                  )}
                  {spotlightProject.githubUrl && (
                    <a
                      href={spotlightProject.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors text-sm font-medium"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12 .5a12 12 0 0 0-3.79 23.4c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.74.08-.74 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
                      </svg>
                      View source
                    </a>
                  )}
                </div>
              </div>
            </div>
          </motion.article>
        )}

        {/* Category Filter */}
        <motion.div
          className="flex flex-wrap justify-center gap-3 mb-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {['All', 'IT', 'Agriculture', 'Hybrid'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat.toLowerCase())}
              className={`px-6 py-2 rounded-full backdrop-blur-sm transition-all border shadow-sm ${
                selectedCategory === cat.toLowerCase()
                  ? 'bg-[var(--copper)] text-white border-[var(--copper)] shadow-[var(--copper-soft)]'
                  : 'bg-white/80 text-stone-600 hover:text-[var(--copper)] hover:bg-[var(--copper-soft)] border-stone-200 hover:border-[var(--copper)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </motion.div>

        {/* Projects Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <motion.div
              key={project.id}
              className="group relative bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-stone-200 hover:border-[var(--copper)] hover:shadow-xl hover:shadow-[var(--copper-soft)]/50"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              whileHover={{ y: -5, transition: { duration: 0.2 } }}
            >
              {/* Featured Badge */}
              {project.featured && (
                <div className="absolute -top-2 -right-2 px-3 py-1 rounded-full bg-[var(--copper)] text-xs font-semibold text-white shadow-lg">
                  Featured
                </div>
              )}

              {/* Category Badge */}
              <div
                className={`inline-flex px-3 py-1 rounded-full text-xs font-medium mb-4 ${categoryStyles[project.category]}`}
              >
                {categoryLabels[project.category]}
              </div>

              <h3 className="text-xl font-semibold text-stone-800 mb-2 group-hover:text-[var(--copper)] transition-colors">
                {project.title}
              </h3>

              <p className="text-stone-600 mb-4">{project.description}</p>

              {/* Technologies */}
              <div className="flex flex-wrap gap-2 mb-4">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="px-2 py-1 rounded text-xs bg-stone-100 text-stone-600 border border-stone-200"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              {/* Links */}
              {(project.blogSlug || project.githubUrl || project.liveUrl) && (
                <div className="flex gap-2 mt-4 pt-4 border-t border-stone-200">
                  {project.blogSlug && (
                    <a
                      href={`/blog/${project.blogSlug}`}
                      className="flex-1 text-center px-3 py-2 rounded-lg bg-[var(--copper-soft)] text-[var(--copper)] hover:bg-[var(--copper-soft)]/80 transition-colors text-sm font-medium"
                    >
                      📖 Read More
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center px-3 py-2 rounded-lg bg-[var(--copper-soft)] text-[var(--copper)] hover:bg-[var(--copper-soft)]/80 transition-colors text-sm font-medium"
                    >
                      ▶ Live
                    </a>
                  )}
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center px-3 py-2 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors text-sm font-medium"
                    >
                      💻 GitHub
                    </a>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
