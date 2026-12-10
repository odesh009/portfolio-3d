'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { db } from '@/lib/firebase.config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await addDoc(collection(db, 'contacts'), {
        ...formData,
        timestamp: serverTimestamp(),
      });
      console.log('Form submitted:', formData);
      alert('Thanks for reaching out! I\'ll get back to you soon.');
      
      // Reset form
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: '',
      });
    } catch (error) {
      console.error('Error adding document: ', error);
      alert('Something went wrong. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-16 relative overflow-hidden" style={{ backgroundColor: '#f0fdf9' }}>
      {/* Beautiful Contact Background - Tech + Farming fusion */}
      <div className="fixed inset-0 pointer-events-none">
        {/* Soft gradient base */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, #f0fdf9 0%, #ecfdf5 30%, #f0fdfa 60%, #f5f3ff 100%)',
          }}
        />
        
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
          {/* Dot pattern */}
          <defs>
            <pattern id="contact-dots" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
              <circle cx="25" cy="25" r="1.5" fill="#14b8a6" opacity="0.15" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#contact-dots)" />
          
          {/* ========== TECHNOLOGY ELEMENTS ========== */}
          
          {/* Circuit traces - top right */}
          <g stroke="#0ea5e9" strokeWidth="1.5" fill="none" opacity="0.12">
            <path d="M1920 0 H1750 V60 H1650 V120" />
            <path d="M1850 0 V50 H1700 V100" />
            <circle cx="1750" cy="60" r="5" fill="#0ea5e9" />
            <circle cx="1650" cy="120" r="4" fill="#0ea5e9" />
            <circle cx="1700" cy="100" r="4" fill="#0ea5e9" />
          </g>
          
          {/* Circuit traces - bottom left */}
          <g stroke="#0ea5e9" strokeWidth="1.5" fill="none" opacity="0.1">
            <path d="M0 900 H120 V850 H200" />
            <path d="M0 950 H80 V880" />
            <circle cx="120" cy="850" r="4" fill="#0ea5e9" />
            <circle cx="200" cy="850" r="3" fill="#0ea5e9" />
          </g>
          
          {/* Email envelope icons */}
          <g stroke="#14b8a6" strokeWidth="2" fill="none" opacity="0.12">
            <g transform="translate(100, 200)">
              <rect width="70" height="50" rx="5" />
              <path d="M0 0 L35 30 L70 0" />
            </g>
            <g transform="translate(1750, 800)">
              <rect width="60" height="45" rx="4" />
              <path d="M0 0 L30 25 L60 0" />
            </g>
          </g>
          
          {/* Chat bubbles */}
          <g stroke="#0ea5e9" strokeWidth="1.5" fill="none" opacity="0.1">
            <g transform="translate(1800, 300)">
              <rect x="0" y="0" width="80" height="50" rx="8" />
              <path d="M20 50 L10 65 L30 50" />
              <line x1="15" y1="18" x2="65" y2="18" />
              <line x1="15" y1="30" x2="55" y2="30" />
            </g>
            <g transform="translate(50, 500)">
              <rect x="0" y="0" width="70" height="45" rx="7" />
              <path d="M50 45 L60 58 L40 45" />
              <line x1="12" y1="15" x2="58" y2="15" />
              <line x1="12" y1="26" x2="48" y2="26" />
            </g>
          </g>
          
          {/* Cloud icons */}
          <g stroke="#0ea5e9" strokeWidth="1.5" fill="none" opacity="0.1">
            <path transform="translate(300, 150)" d="M0 25 Q-15 25 -15 12 Q-15 -3 5 -3 Q12 -20 30 -10 Q50 -25 65 -5 Q85 -5 85 15 Q85 25 70 25 Z" />
            <path transform="translate(1600, 600)" d="M0 20 Q-12 20 -12 10 Q-12 -2 4 -2 Q10 -16 24 -8 Q40 -20 52 -4 Q68 -4 68 12 Q68 20 56 20 Z" />
          </g>
          
          {/* Wifi/Connection symbols */}
          <g stroke="#0ea5e9" strokeWidth="1.5" fill="none" opacity="0.1">
            <g transform="translate(1850, 500)">
              <path d="M-18 0 Q0 -18 18 0" />
              <path d="M-11 4 Q0 -7 11 4" />
              <circle cx="0" cy="9" r="3" fill="#0ea5e9" />
            </g>
            <g transform="translate(150, 700)">
              <path d="M-15 0 Q0 -15 15 0" />
              <path d="M-9 3 Q0 -6 9 3" />
              <circle cx="0" cy="7" r="2" fill="#0ea5e9" />
            </g>
          </g>
          
          {/* Binary scattered */}
          <g fill="#0ea5e9" fontFamily="monospace" opacity="0.06" fontSize="12">
            <text x="1800" y="150">10101</text>
            <text x="1820" y="170">01010</text>
            <text x="80" y="850">11001</text>
            <text x="60" y="870">00110</text>
          </g>
          
          {/* @ symbol for contact */}
          <g fill="#14b8a6" fontFamily="sans-serif" opacity="0.06">
            <text x="1700" y="450" fontSize="80">@</text>
            <text x="100" y="400" fontSize="60">@</text>
          </g>
          
          {/* ========== FARMING ELEMENTS ========== */}
          
          {/* Leaves scattered */}
          <g stroke="#16a34a" strokeWidth="1.5" fill="none" opacity="0.12">
            <path d="M1850 80 Q1900 120 1860 170 Q1810 130 1850 80" />
            <path d="M1850 80 L1855 125" strokeWidth="1" />
            
            <path d="M100 950 Q140 980 110 1020 Q70 990 100 950" />
            <path d="M100 950 L105 985" strokeWidth="1" />
            
            <path d="M1750 950 Q1790 980 1760 1020 Q1720 990 1750 950" />
            <path d="M1750 950 L1755 985" strokeWidth="1" />
          </g>
          
          {/* Wheat stalks */}
          <g stroke="#65a30d" strokeWidth="2" fill="none" opacity="0.1">
            <g transform="translate(1850, 250)">
              <path d="M0 80 V0" />
              <ellipse cy="-12" rx="6" ry="16" />
              <ellipse cx="-8" cy="5" rx="5" ry="12" />
              <ellipse cx="8" cy="5" rx="5" ry="12" />
            </g>
            <g transform="translate(80, 650)">
              <path d="M0 70 V0" />
              <ellipse cy="-10" rx="5" ry="14" />
              <ellipse cx="-7" cy="5" rx="4" ry="10" />
              <ellipse cx="7" cy="5" rx="4" ry="10" />
            </g>
          </g>
          
          {/* Flowers */}
          <g stroke="#ec4899" strokeWidth="1.5" fill="none" opacity="0.1">
            <g transform="translate(1780, 700)">
              <circle r="6" />
              <circle cx="-5" cy="-8" r="4" />
              <circle cx="5" cy="-8" r="4" />
              <circle cx="-6" cy="2" r="4" />
              <circle cx="6" cy="2" r="4" />
              <line x1="0" y1="6" x2="0" y2="30" stroke="#22c55e" />
            </g>
            <g transform="translate(120, 300)">
              <circle r="5" />
              <circle cx="-4" cy="-6" r="3" />
              <circle cx="4" cy="-6" r="3" />
              <circle cx="-5" cy="2" r="3" />
              <circle cx="5" cy="2" r="3" />
              <line x1="0" y1="5" x2="0" y2="25" stroke="#22c55e" />
            </g>
          </g>
          
          {/* Sun */}
          <g stroke="#f59e0b" strokeWidth="2" fill="none" opacity="0.08">
            <circle cx="1800" cy="100" r="25" />
            <line x1="1800" y1="60" x2="1800" y2="45" />
            <line x1="1825" y1="75" x2="1838" y2="62" />
            <line x1="1840" y1="100" x2="1855" y2="100" />
            <line x1="1825" y1="125" x2="1838" y2="138" />
            <line x1="1775" y1="75" x2="1762" y2="62" />
            <line x1="1760" y1="100" x2="1745" y2="100" />
            <line x1="1775" y1="125" x2="1762" y2="138" />
          </g>
          
          {/* Birds */}
          <g stroke="#64748b" strokeWidth="1.5" fill="none" opacity="0.08">
            <path d="M600 100 Q610 90 620 100 Q630 90 640 100" />
            <path d="M660 80 Q670 70 680 80 Q690 70 700 80" />
            <path d="M1200 120 Q1210 110 1220 120" />
          </g>
          
          {/* Water drops */}
          <g stroke="#0ea5e9" strokeWidth="1.5" fill="none" opacity="0.08">
            <path d="M200 800 Q208 815 200 830 Q192 815 200 800" />
            <path d="M1700" cy="650 Q1708 665 1700 680 Q1692 665 1700 650" />
          </g>
          
          {/* Grass at bottom */}
          <g stroke="#22c55e" strokeWidth="1.5" fill="none" opacity="0.1">
            <path d="M400 1080 Q410 1050 420 1080" />
            <path d="M430 1080 Q445 1040 460 1080" />
            <path d="M1500 1080 Q1510 1055 1520 1080" />
            <path d="M1530 1080 Q1545 1045 1560 1080" />
          </g>
          
          {/* ========== CONNECTION/HANDSHAKE ELEMENTS ========== */}
          
          {/* Network connecting tech and nature */}
          <g stroke="#14b8a6" strokeWidth="1" fill="none" opacity="0.08" strokeDasharray="5,5">
            <path d="M960 200 Q800 400 960 600 Q1120 800 960 900" />
            <circle cx="960" cy="200" r="8" fill="#14b8a6" />
            <circle cx="960" cy="600" r="6" fill="#14b8a6" />
            <circle cx="960" cy="900" r="8" fill="#14b8a6" />
          </g>
          
          {/* Heart for warmth */}
          <g stroke="#ec4899" strokeWidth="1.5" fill="none" opacity="0.06">
            <path transform="translate(960, 540)" d="M0 10 C-10 -5 -25 0 -25 15 C-25 30 0 45 0 45 C0 45 25 30 25 15 C25 0 10 -5 0 10" />
          </g>
        </svg>
        
        {/* Subtle vignette */}
        <div 
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at center, transparent 50%, rgba(20, 184, 166, 0.03) 100%)',
          }}
        />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* Header */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <motion.div 
            className="flex items-center justify-center gap-4 mb-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <span className="text-teal-600/60 text-sm tracking-widest uppercase">Open Frequency</span>
          </motion.div>
          
          <h1 className="text-4xl lg:text-5xl font-bold mb-4">
            <span className="text-slate-800">Send a </span>
            <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">Signal</span>
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Have a project in mind? Whether it&apos;s cloud architecture or AgriTech innovation, let&apos;s talk.
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-12">
          {/* Contact Info */}
          <motion.div
            className="space-y-8"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div>
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">Let&apos;s Connect</h2>
              <p className="text-slate-600">
                Whether you&apos;re interested in cloud architecture, AgriTech innovations, 
                or just want to say hello, I&apos;d love to hear from you.
              </p>
            </div>

            {/* Contact Methods */}
            <div className="space-y-4">
              <motion.a
                href="mailto:odesh009@gmail.com"
                className="flex items-center gap-4 p-4 rounded-xl bg-white/80 backdrop-blur-sm border border-teal-100 hover:border-teal-300 hover:shadow-lg hover:shadow-teal-100/50 transition-all"
                whileHover={{ x: 5 }}
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-100 to-emerald-100 flex items-center justify-center text-xl">
                  ✉️
                </div>
                <div>
                  <p className="text-sm text-slate-500">Email</p>
                  <p className="text-slate-800 font-medium">odesh009@gmail.com</p>
                </div>
              </motion.a>

              <motion.a
                href="https://www.linkedin.com/in/odesh009/"
                target="_blank"
                className="flex items-center gap-4 p-4 rounded-xl bg-white/80 backdrop-blur-sm border border-teal-100 hover:border-teal-300 hover:shadow-lg hover:shadow-teal-100/50 transition-all"
                whileHover={{ x: 5 }}
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-100 to-tech-blue-100 flex items-center justify-center text-xl">
                  💼
                </div>
                <div>
                  <p className="text-sm text-slate-500">LinkedIn</p>
                  <p className="text-slate-800 font-medium">Connect with me</p>
                </div>
              </motion.a>

              <motion.a
                href="https://github.com/odesh009"
                target="_blank"
                className="flex items-center gap-4 p-4 rounded-xl bg-white/80 backdrop-blur-sm border border-teal-100 hover:border-teal-300 hover:shadow-lg hover:shadow-teal-100/50 transition-all"
                whileHover={{ x: 5 }}
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-xl">
                  🐙
                </div>
                <div>
                  <p className="text-sm text-slate-500">GitHub</p>
                  <p className="text-slate-800 font-medium">View my code</p>
                </div>
              </motion.a>
            </div>
          </motion.div>

          {/* Contact Form */}
          <motion.form
            onSubmit={handleSubmit}
            className="space-y-6 bg-white/60 backdrop-blur-sm p-8 rounded-2xl border border-teal-100 shadow-xl shadow-teal-100/20"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div>
              <label className="block text-sm text-slate-600 mb-2 font-medium">Name</label>
              <input
                type="text"
                required
                className="w-full px-4 py-3 rounded-xl bg-white/90 border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all"
                placeholder="Your name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm text-slate-600 mb-2 font-medium">Email</label>
              <input
                type="email"
                required
                className="w-full px-4 py-3 rounded-xl bg-white/90 border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all"
                placeholder="your@email.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm text-slate-600 mb-2 font-medium">Subject</label>
              <select
                className="w-full px-4 py-3 rounded-xl bg-white/90 border border-slate-200 text-slate-800 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              >
                <option value="">Select a topic</option>
                <option value="project">Project Inquiry</option>
                <option value="consulting">Consulting</option>
                <option value="collaboration">Collaboration</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-slate-600 mb-2 font-medium">Message</label>
              <textarea
                required
                rows={5}
                className="w-full px-4 py-3 rounded-xl bg-white/90 border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all resize-none"
                placeholder="Your message..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              />
            </div>

            <motion.button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-4 rounded-xl text-white font-semibold shadow-lg transition-all ${
                isSubmitting 
                  ? 'bg-slate-400 shadow-none cursor-not-allowed'
                  : 'bg-gradient-to-r from-teal-500 to-emerald-500 shadow-teal-200 hover:shadow-xl hover:shadow-teal-300'
              }`}
              whileHover={!isSubmitting ? { scale: 1.02 } : {}}
              whileTap={!isSubmitting ? { scale: 0.98 } : {}}
            >
              {isSubmitting ? 'Sending...' : 'Send Message ✨'}
            </motion.button>
          </motion.form>
        </div>
      </div>
    </div>
  );
}
