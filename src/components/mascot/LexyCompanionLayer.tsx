import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LexyCharacter } from './LexyCharacter';
import { LexySpeechBubble } from './LexySpeechBubble';
import { LexyAmbientEffects } from './LexyAmbientEffects';
import { useLexy } from './LexyProvider';
import { useContent } from '@/hooks/useContent';
import {
  LEXY_SPRING,
  marginInsetPercent,
  companionAnchorLeftCss,
} from './lexyMotion';
import { getLexySpriteDimensions } from './lexySprites';
import type { LexyMood } from './LexyCharacter';

const DESKTOP_MQ = '(min-width: 640px)';

function resolveDisplayMood(
  mood: LexyMood,
  showHint: boolean,
  activeSection: string,
  edgePeekActive: boolean,
): LexyMood {
  if (edgePeekActive || mood === 'side-peek' || mood === 'walk' || mood === 'peek') return mood;
  if (mood === 'talk' || mood === 'point' || mood === 'omg') return mood;
  if (showHint && mood === 'idle') return 'talk';
  if (activeSection === 'faq' && mood === 'idle') return 'reading';
  return mood;
}

export function LexyCompanionLayer() {
  const lexy = useLexy();
  const t = useContent();
  const containerRef = useRef<HTMLDivElement>(null);
  const [trailPos, setTrailPos] = useState({ x: 0, y: 0 });
  const dragMoved = useRef(false);
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MQ).matches : true,
  );

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MQ);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const showCompanion = lexy.phase === 'tour';
  const isPeekAnimating =
    lexy.position.edgePeekActive ||
    lexy.mood === 'side-peek' ||
    (lexy.mood === 'walk' && lexy.position.peekSlideX !== 0);

  const { position, size, bubbleSide, mobileCorner } = lexy;
  const anchor = position.anchor;
  const tourGuideDesktop = lexy.phase === 'tour' && isDesktop;
  const inset = marginInsetPercent(anchor) + position.offsetX;
  const edgeSide = position.peekEdgeSide ?? anchor;

  const leftCss = companionAnchorLeftCss(anchor, size, {
    tourGuide: tourGuideDesktop,
    insetPercent: inset,
    edgePeek: position.edgePeekActive,
    edgeSide: edgeSide === 'center-bottom' ? null : edgeSide,
  });

  const desktopX = position.edgePeekActive
    ? position.peekSlideX
    : position.dragX + position.driftX;

  const { width: charWidth, height: charHeight } = getLexySpriteDimensions(
    lexy.mood === 'side-peek' ? 'side-peek' : 'idle',
    size,
  );

  const bubbleKey = `${lexy.hintStableKey}-${anchor}-${bubbleSide}`;

  const mobilePositionClass =
    mobileCorner === 'bottom-left' ? 'bottom-5 left-3' : 'bottom-5 right-3';

  const displayMood = resolveDisplayMood(
    lexy.mood,
    lexy.showHint,
    lexy.activeSection,
    position.edgePeekActive,
  );

  const hideEmbeddedReduced =
    lexy.reduced && lexy.isLanding && lexy.phase === 'embedded';

  return (
    <>
      {!hideEmbeddedReduced && (
        <>
          {lexy.showResumeChip && (
            <button
              type="button"
              onClick={lexy.resumeTour}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-cyan-600 text-white text-xs font-semibold shadow-lg hover:bg-cyan-500 transition-colors pointer-events-auto"
            >
              {t.mascot.resumeTour}
            </button>
          )}

          {showCompanion && isDesktop && (
            <>
              <LexyAmbientEffects
                active={lexy.isDragging}
                x={trailPos.x}
                y={trailPos.y}
              />
              <div className="fixed inset-0 z-30 pointer-events-none lexy-companion-layer overflow-visible">
                <motion.div
                  ref={containerRef}
                  data-lexy-anchor
                  drag
                  dragMomentum={false}
                  dragElastic={0.12}
                  dragTransition={{ bounceStiffness: 120, bounceDamping: 18 }}
                  onDragStart={() => {
                    if (position.edgePeekActive) return;
                    dragMoved.current = false;
                    lexy.onDragStart();
                  }}
                  onDrag={(_, info) => {
                    if (Math.abs(info.offset.x) > 6 || Math.abs(info.offset.y) > 6) {
                      dragMoved.current = true;
                    }
                  }}
                  onDragEnd={(_, info) => {
                    lexy.onDragEnd(info.offset.x, info.offset.y);
                    const el = containerRef.current;
                    if (el) {
                      const r = el.getBoundingClientRect();
                      setTrailPos({ x: r.left + r.width / 2, y: r.top + r.height * 0.4 });
                    }
                  }}
                  className={`absolute will-change-transform ${
                    position.edgePeekActive
                      ? 'pointer-events-none lexy-edge-peek'
                      : lexy.isDragging
                        ? 'cursor-grabbing pointer-events-auto'
                        : 'cursor-grab pointer-events-auto'
                  }`}
                  initial={false}
                  animate={{
                    top: `${position.topVh}vh`,
                    left: leftCss,
                    x: desktopX,
                    y: position.dragY + position.driftY * 0.5,
                    scale: lexy.presentationScale,
                  }}
                  transition={
                    lexy.isDragging
                      ? { duration: 0 }
                      : isPeekAnimating
                        ? { type: 'spring', stiffness: 28, damping: 24, mass: 1.45 }
                        : LEXY_SPRING
                  }
                >
                  <div
                    className="relative overflow-visible"
                    style={{ width: Math.round(charWidth), height: Math.round(charHeight) }}
                  >
                    <LexyCharacter
                      size={size}
                      mood={displayMood}
                      facing={lexy.facing}
                      lookTilt={lexy.lookTilt}
                      lookY={lexy.lookY}
                      palette={lexy.palette}
                      peekEdgeSide={position.edgePeekActive ? edgeSide : null}
                      lookAt={position.edgePeekActive ? null : lexy.lookAt}
                      interactive
                      draggable={lexy.isDragging}
                      onPointerDown={lexy.handleLexyPointerDown}
                      onPointerUp={lexy.handleLexyPointerUp}
                      onClick={lexy.handleLexyClick}
                    />
                    <AnimatePresence mode="wait">
                      {lexy.showHint && (
                        <LexySpeechBubble
                          key={bubbleKey}
                          text={lexy.activeHint}
                          side={bubbleSide}
                          onDark={lexy.onDarkSection}
                          onDismiss={lexy.dismissHint}
                          compact={lexy.bubbleCompact}
                        />
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              </div>
            </>
          )}

          {showCompanion && !isDesktop && (
            <motion.div
              data-lexy-anchor
              drag
              dragMomentum={false}
              dragElastic={0.15}
              onDragStart={() => {
                dragMoved.current = false;
                lexy.onDragStart();
              }}
              onDrag={(_, info) => {
                if (Math.abs(info.offset.x) > 6 || Math.abs(info.offset.y) > 6) dragMoved.current = true;
              }}
              onDragEnd={(_, info) => lexy.onDragEnd(info.offset.x, info.offset.y)}
              className={`fixed z-40 pointer-events-auto ${mobilePositionClass} ${lexy.isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
              style={{ x: position.dragX, y: position.dragY }}
            >
              <div className="relative">
                <AnimatePresence mode="wait">
                  {lexy.showHint && (
                    <LexySpeechBubble
                      key={bubbleKey}
                      text={lexy.activeHint}
                      side="top"
                      onDark={lexy.onDarkSection}
                      compact
                      className={
                        mobileCorner === 'bottom-left'
                          ? '!w-52 !bottom-full !mb-3 !left-0 !right-auto !translate-x-0'
                          : '!w-52 !bottom-full !mb-3 !right-0 !left-auto !translate-x-0'
                      }
                    />
                  )}
                </AnimatePresence>
                <LexyCharacter
                  size={Math.min(size, 72)}
                  mood={displayMood}
                  facing={lexy.facing}
                  lookTilt={lexy.lookTilt}
                  lookY={lexy.lookY}
                  palette={lexy.palette}
                  lookAt={lexy.lookAt}
                  interactive
                  draggable={lexy.isDragging}
                  onPointerDown={lexy.handleLexyPointerDown}
                  onPointerUp={lexy.handleLexyPointerUp}
                  onClick={lexy.handleLexyClick}
                />
              </div>
            </motion.div>
          )}

          {lexy.reduced && showCompanion && (
            <div className="fixed bottom-6 right-4 z-30 pointer-events-auto max-w-xs">
              <LexySpeechBubble
                text={lexy.activeHint}
                side="top"
                onDark={false}
                compact
                className="!relative !w-full"
              />
            </div>
          )}
        </>
      )}
    </>
  );
}
