"use client";

import { cn } from "@/lib/utils"
import { TestimonialCard, TestimonialAuthor } from "@/components/ui/testimonial-card"
import { motion } from 'framer-motion';

interface TestimonialsSectionProps {
  title: string
  description: string
  testimonials: Array<{
    author: TestimonialAuthor
    text: string
    href?: string
  }>
  className?: string
}

export function TestimonialsSection({ 
  title,
  description,
  testimonials,
  className 
}: TestimonialsSectionProps) {
  return (
    <section className={cn(
      "relative flex flex-col items-center justify-center min-h-screen py-20 px-4",
      className
    )}>
      {/* Background with Gradient and Network Pattern */}
      <div className="absolute inset-0 bg-slate-950 z-0">
         <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--color-emerald-900)_0%,_transparent_70%)] opacity-30" />
         {/* Circuit/Network Pattern Overlay */}
         <div className="absolute inset-0 opacity-[0.03] circuit-pattern" />
      </div>
      
      <div className="container mx-auto relative z-10 flex flex-col items-center gap-12 sm:gap-16">
        
        {/* Header content */}
        <div className="flex flex-col items-center gap-4 text-center">
            <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-4xl sm:text-6xl font-bold leading-tight tracking-tight"
            >
                <span className="text-slate-100">The Network </span>
                <span className="gradient-text">Echoes</span>
            </motion.h2>
          <motion.p 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg sm:text-xl text-slate-400 max-w-2xl font-medium"
          >
            {description}
          </motion.p>
        </div>

        {/* Masonry Grid Container */}
        <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-7xl"
        >
            {testimonials.map((testimonial, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                whileHover={{ y: -5, transition: { duration: 0.2 } }}
              >
                <TestimonialCard {...testimonial} />
              </motion.div>
            ))}
        </motion.div>
      </div>
    </section>
  )
}
