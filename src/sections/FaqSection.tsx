import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useContent } from '@/hooks/useContent';
import { faqItems } from '@/data/faq';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useLexyOptional } from '@/components/mascot/LexyProvider';

export function FaqSection() {
  const t = useContent();
  const reduced = useReducedMotion();
  const lexy = useLexyOptional();
  const [openId, setOpenId] = useState<string | null>(null);

  const toggleItem = (id: string) => {
    const next = openId === id ? null : id;
    setOpenId(next);
    if (next) lexy?.emitEvent({ type: 'faq-open', id: next });
  };

  return (
    <section id="faq" className="landing-section-lazy section-muted py-20 lg:py-28">
      <Container className="max-w-3xl">
        <ScrollReveal>
          <SectionHeading title={t.faq.title} dark={false} />
        </ScrollReveal>
        <div className="space-y-3">
          {faqItems.map((item, i) => (
            <ScrollReveal key={item.id} delay={i * 0.03}>
              <div
                className="rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden"
                data-lexy-watch="faq-item"
              >
                <button
                  type="button"
                  className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-50 transition-colors"
                  aria-expanded={openId === item.id}
                  onClick={() => toggleItem(item.id)}
                >
                  <span className="font-medium text-slate-900 pr-4">{item.question}</span>
                  <ChevronDown
                    size={18}
                    className={`text-slate-400 shrink-0 transition-transform duration-300 ${openId === item.id ? 'rotate-180' : ''}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {openId === item.id && (
                    <motion.div
                      initial={reduced ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
