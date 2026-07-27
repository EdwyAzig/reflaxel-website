import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useContent } from '@/hooks/useContent';
import { marketingWorkflowSteps } from '@/data/workflow';

const workflowSteps = marketingWorkflowSteps;
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function WorkflowSection() {
  const t = useContent();
  const reduced = useReducedMotion();
  const [activeStep, setActiveStep] = useState(reduced ? workflowSteps.length - 1 : 0);

  useEffect(() => {
    if (reduced) return;
    const interval = setInterval(() => {
      setActiveStep((s) => (s + 1) % workflowSteps.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [reduced]);

  const progress = ((activeStep + 1) / workflowSteps.length) * 100;

  return (
    <section id="workflow" className="landing-section-lazy section-dark py-24 lg:py-32 relative overflow-hidden">
      <div className="absolute inset-0 mesh-bg opacity-40" aria-hidden="true" />
      <Container className="relative">
        <ScrollReveal>
          <SectionHeading
            eyebrow={t.workflow.eyebrow}
            title={t.workflow.title}
            subtitle={t.workflow.subtitle}
            dark
          />
        </ScrollReveal>
        <ScrollReveal delay={0.1}>
          <div className="relative">
            <div className="mb-6 h-1 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full bg-flexius-gradient rounded-full"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            </div>
            <div className="hidden lg:block absolute top-[52px] left-0 right-0 h-px bg-gradient-to-r from-transparent via-flexius-cyan/30 to-transparent" />
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {workflowSteps.map((step, i) => (
                <motion.div
                  key={step.id}
                  data-lexy-watch={i === activeStep ? 'workflow-step' : undefined}
                  animate={
                    reduced
                      ? {}
                      : {
                          scale: i === activeStep ? 1.02 : 1,
                          opacity: i <= activeStep ? 1 : 0.65,
                        }
                  }
                  transition={{ duration: 0.4 }}
                  className={`relative text-center p-4 rounded-xl transition-all duration-500 border ${
                    i <= activeStep
                      ? 'bg-flexius-gradient-subtle border-flexius-cyan/30 shadow-glow'
                      : 'card-dark border-white/5'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full mx-auto mb-3 flex items-center justify-center text-sm font-bold ${
                    i <= activeStep
                      ? 'bg-flexius-gradient text-white'
                      : 'bg-white/5 text-slate-500'
                  }`}>
                    {step.id}
                  </div>
                  <h3 className="text-sm font-semibold text-white mb-1">{step.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{step.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </Container>
    </section>
  );
}
