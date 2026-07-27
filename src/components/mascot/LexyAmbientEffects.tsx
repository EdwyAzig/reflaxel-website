import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface LexyAmbientEffectsProps {
  active: boolean;
  x: number;
  y: number;
}

const PARTICLE_COUNT = 6;

export function LexyAmbientEffects({ active, x, y }: LexyAmbientEffectsProps) {
  const reduced = useReducedMotion();
  if (!active || reduced) return null;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden" aria-hidden="true">
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <motion.span
          key={`${i}-${Math.round(x)}-${Math.round(y)}`}
          className="absolute w-1.5 h-1.5 rounded-full bg-cyan-400/70"
          style={{ left: x, top: y }}
          initial={{ opacity: 0.8, scale: 1, x: 0, y: 0 }}
          animate={{
            opacity: 0,
            scale: 0.2,
            x: (i - 2.5) * 14,
            y: 20 + i * 6,
          }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}
