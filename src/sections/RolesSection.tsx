import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { Section } from '@/components/ui/Section';
import { useContent } from '@/hooks/useContent';
import { roles } from '@/data/roles';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function RolesSection() {
  const t = useContent();
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const role = roles[active];

  return (
    <Section tone="elevated" size="lg" className="overflow-hidden">
      <div className="absolute inset-0 mesh-bg opacity-30 pointer-events-none" aria-hidden />
      <div className="relative max-w-4xl mx-auto">
        <ScrollReveal>
          <SectionHeading title={t.roles.title} subtitle={t.roles.subtitle} dark align="center" />
        </ScrollReveal>
        <ScrollReveal delay={0.08}>
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {roles.map((r, i) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActive(i)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                  active === i
                    ? 'bg-flexius-gradient text-white shadow-glow'
                    : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white border border-white/10'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={role.id}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="rounded-2xl border border-white/10 bg-slate-800/60 backdrop-blur p-8"
            >
              <h3 className="text-xl font-bold text-white mb-2">{role.label}</h3>
              <p className="text-slate-400 mb-6">{role.description}</p>
              <ul className="grid sm:grid-cols-2 gap-2.5">
                {role.modules.map((m) => (
                  <li key={m} className="flex items-center gap-2 text-sm text-slate-300">
                    <Check size={14} className="text-flexius-green shrink-0" />
                    {m}
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </ScrollReveal>
      </div>
    </Section>
  );
}
