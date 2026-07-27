import { motion, AnimatePresence } from 'framer-motion';
import { useContent } from '@/hooks/useContent';

interface LexySpeechBubbleProps {
  text: string;
  side: 'left' | 'right' | 'top';
  onDark: boolean;
  onDismiss?: () => void;
  compact?: boolean;
  className?: string;
  /** Vertical anchor when side is left/right — aligns tail with Lexy's face */
  anchor?: 'top' | 'face' | 'center';
}

const BUBBLE_EASE = [0.25, 0.1, 0.25, 1] as const;

function verticalClass(side: LexySpeechBubbleProps['side'], anchor: NonNullable<LexySpeechBubbleProps['anchor']>) {
  if (side === 'top') return '';
  if (anchor === 'center') return 'top-1/2 -translate-y-1/2';
  if (anchor === 'top') return 'top-0';
  return 'top-[20%] -translate-y-1/4';
}

function arrowVerticalClass(
  side: LexySpeechBubbleProps['side'],
  anchor: NonNullable<LexySpeechBubbleProps['anchor']>,
) {
  if (side === 'top') return 'left-1/2 -translate-x-1/2 -bottom-2';
  if (anchor === 'center') return 'top-1/2 -translate-y-1/2';
  if (anchor === 'top') return 'top-5';
  return 'top-[22%]';
}

export function LexySpeechBubble({
  text,
  side,
  onDark,
  onDismiss,
  compact = false,
  className = '',
  anchor = 'face',
}: LexySpeechBubbleProps) {
  const t = useContent();

  const bubbleClass = onDark
    ? 'bg-slate-800/95 border-slate-600 text-white shadow-xl shadow-black/20'
    : 'bg-white border-slate-200 text-slate-900 shadow-xl shadow-cyan-500/10';
  const bubbleTextClass = onDark ? 'text-slate-200' : 'text-slate-600';
  const bubbleArrowClass = onDark
    ? 'bg-slate-800/95 border-slate-600'
    : 'bg-white border-slate-200';

  const arrowLeft = side === 'right';
  const arrowRight = side === 'left';
  const arrowTop = side === 'top';
  const arrowPos = arrowVerticalClass(side, anchor);

  const positionClass =
    side === 'right'
      ? `left-full ml-2 md:ml-3 ${verticalClass(side, anchor)}`
      : side === 'left'
        ? `right-full mr-2 md:mr-3 ${verticalClass(side, anchor)}`
        : 'bottom-full mb-2 md:mb-3 left-1/2 -translate-x-1/2';

  const widthClass = compact ? 'w-44 sm:w-48' : 'w-52 md:w-56 lg:w-60';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.5, ease: BUBBLE_EASE }}
      className={`absolute z-40 ${widthClass} ${positionClass} ${className}`}
      aria-live="polite"
    >
      <div className={`relative rounded-2xl border ${compact ? 'px-3 py-2.5' : 'px-4 py-3'} ${bubbleClass}`}>
        {arrowLeft && (
          <div
            className={`absolute -left-2 ${arrowPos} w-3 h-3 rotate-45 border-l border-b ${bubbleArrowClass}`}
          />
        )}
        {arrowRight && (
          <div
            className={`absolute -right-2 ${arrowPos} w-3 h-3 rotate-45 border-r border-t ${bubbleArrowClass}`}
          />
        )}
        {arrowTop && (
          <div
            className={`absolute ${arrowPos} w-3 h-3 rotate-45 border-r border-b ${bubbleArrowClass}`}
          />
        )}
        {!compact && (
          <p className="text-xs font-bold mb-0.5 flex items-center gap-1.5">
            {t.mascot.name}
            <span className={`text-[10px] font-normal ${onDark ? 'text-cyan-300' : 'text-cyan-600'}`}>
              {t.mascot.role}
            </span>
          </p>
        )}
        <div className={`${compact ? 'text-xs' : 'text-xs'} leading-relaxed ${bubbleTextClass} min-h-[2.5rem]`}>
          <AnimatePresence mode="wait">
            <motion.p
              key={text}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.45, ease: BUBBLE_EASE }}
            >
              {compact && <span className="font-bold">{t.mascot.name}: </span>}
              {text}
            </motion.p>
          </AnimatePresence>
        </div>
        {onDismiss && !compact && (
          <button
            type="button"
            onClick={onDismiss}
            className={`mt-2 text-[10px] transition-colors ${onDark ? 'text-slate-400 hover:text-cyan-300' : 'text-slate-400 hover:text-cyan-600'}`}
          >
            {t.mascot.dismiss}
          </button>
        )}
      </div>
    </motion.div>
  );
}
