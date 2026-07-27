import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import type { LexyMood } from './LexyCharacter';
import { DARK_SECTIONS, type LexyPalette } from './lexyPalettes';
import {
  LANDING_SECTION_IDS,
  PAGE_CONFIG,
  getSectionConfig,
  resolveBubbleLayout,
  resolveCompanionAnchor,
} from './lexySectionConfig';
import {
  computeLexyPlacement,
  lerp,
  LEXY_MAX_DRIFT,
  LEXY_MAX_DRIFT_Y,
  clampGutterDrag,
  clampGutterDrift,
  sidePeekHideOffset,
  sidePeekRevealOffset,
} from './lexyMotion';
import {
  computeLookFromMouse,
  createKonamiListener,
  createTypedNameListener,
  getLexyAnchorCenter,
  isDragCornerEasterEgg,
} from './lexyLookAt';
import { useContent } from '@/hooks/useContent';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type LexyPhase = 'embedded' | 'handoff' | 'tour' | 'hidden';

const DISMISS_KEY = 'lexy-dismissed-until';
const HANDOFF_SCROLL_THRESHOLD = 120;
const DESKTOP_COMPANION_MQ = '(min-width: 640px)';
const SCROLL_WALK_DELTA = 24;
const SECTION_REACTION_COOLDOWN_MS = 18000;
const LONG_IDLE_MS = 55000;
const EASTER_EGG_CLICKS = 5;
const SUPER_FAN_CLICKS = 3;
const EASTER_EGG_WINDOW_MS = 2500;
const DOUBLE_CLICK_MS = 350;
const LONG_PRESS_MS = 800;
const IDLE_BEHAVIOR_MIN_MS = 9000;
const IDLE_BEHAVIOR_MAX_MS = 16000;
const BEHAVIOR_MOOD_MS = 4000;
const SECTION_FOLLOWUP_MS = 42000;
const CHATTER_INTERVAL_MS = 75000;

/** Reazioni contestuali per sezione — niente excited ovunque */
const SECTION_MOODS: Partial<Record<string, LexyMood>> = {
  prodotto: 'wave',
  'demo-teaser': 'point',
  'come-funziona': 'point',
  prezzi: 'point',
  faq: 'reading',
  contatti: 'wave',
  'come-iniziare': 'wave',
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** Prevent drag/drift from pushing Lexy off-screen */
function clampHorizontalMotion(
  anchor: 'left' | 'right' | 'center-bottom',
  x: number,
  mode: 'drift' | 'drag',
): number {
  return mode === 'drag' ? clampGutterDrag(anchor, x) : clampGutterDrift(anchor, x);
}

function resolveIdleAnchor(
  sectionId: string,
  sectionAnchor: 'left' | 'right' | 'center-bottom',
  isDesktop: boolean,
): 'left' | 'right' | 'center-bottom' {
  return resolveCompanionAnchor(sectionAnchor, {
    tourMode: true,
    desktopLayout: isDesktop,
    sectionId,
  });
}

/** Peso maggiore su peek e wander per una Lexy più viva */
function pickIdleBehavior(): LexyMood {
  const roll = Math.random();
  if (roll < 0.28) return 'peek';
  if (roll < 0.48) return 'wander-left';
  if (roll < 0.68) return 'wander-right';
  if (roll < 0.82) return 'curious';
  return 'idle';
}

function resolvePageConfig(pathname: string) {
  if (PAGE_CONFIG[pathname]) return PAGE_CONFIG[pathname];
  if (pathname !== '/') return { ...PAGE_CONFIG['/privacy'], sectionId: 'page-other' };
  return undefined;
}

export interface LexyPosition {
  topVh: number;
  anchor: 'left' | 'right' | 'center-bottom';
  offsetX: number;
  driftX: number;
  driftY: number;
  dragX: number;
  dragY: number;
  /** Extra slide offset for side-peek exit/entry sequence */
  peekSlideX: number;
  /** Snap Lexy to viewport edge during side-peek */
  edgePeekActive: boolean;
  peekEdgeSide: 'left' | 'right' | null;
}

export interface LexyCompanionState {
  phase: LexyPhase;
  mood: LexyMood;
  facing: number;
  lookTilt: number;
  lookY: number;
  palette: LexyPalette;
  activeSection: string;
  activeHint: string;
  hintStableKey: string;
  showHint: boolean;
  showResumeChip: boolean;
  pokeCount: number;
  position: LexyPosition;
  size: number;
  presentationScale: number;
  onDarkSection: boolean;
  bubbleSide: 'left' | 'right' | 'top';
  bubbleCompact: boolean;
  mobileCorner: 'bottom-left' | 'bottom-right';
  lookAt: { x: number; y: number } | null;
  isDragging: boolean;
  reduced: boolean;
  isLanding: boolean;
  heroHidden: boolean;
  layoutId: string;
  triggerHandoff: () => void;
  handleLexyClick: () => void;
  handleLexyPointerDown: () => void;
  handleLexyPointerUp: () => void;
  onDragStart: () => void;
  onDragEnd: (offsetX: number, offsetY: number) => void;
  dismissHint: () => void;
  resumeTour: () => void;
  setHeroRef: (ref: RefObject<HTMLElement | null>) => void;
  emitEvent: (event: { type: string; id?: string; watchId?: string }) => void;
}

function isDismissed(): boolean {
  try {
    const until = localStorage.getItem(DISMISS_KEY);
    if (!until) return false;
    return Date.now() < Number(until);
  } catch {
    return false;
  }
}

function dismissFor24h() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + 24 * 60 * 60 * 1000));
  } catch {
    /* ignore */
  }
}

export function useLexyCompanion(): LexyCompanionState {
  const location = useLocation();
  const t = useContent();
  const reduced = useReducedMotion();

  const pathname = location.pathname;
  const isLanding = pathname === '/';
  const pageConfig = resolvePageConfig(pathname);

  const [phase, setPhase] = useState<LexyPhase>(isLanding ? 'embedded' : 'tour');
  const [mood, setMood] = useState<LexyMood>('idle');
  const [activeSection, setActiveSection] = useState<string>(
    pageConfig?.sectionId ?? 'prodotto',
  );
  const [showHint, setShowHint] = useState(!isDismissed());
  const [showResumeChip, setShowResumeChip] = useState(isDismissed());
  const [pokeCount, setPokeCount] = useState(0);
  const [facing, setFacing] = useState(1);
  const [lookTilt, setLookTilt] = useState(0);
  const [lookY, setLookY] = useState(0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [draggedSinceClick, setDraggedSinceClick] = useState(false);
  const [driftX, setDriftX] = useState(0);
  const [driftY, setDriftY] = useState(0);
  const [peekSlideX, setPeekSlideX] = useState(0);
  const [edgePeekActive, setEdgePeekActive] = useState(false);
  const [peekEdgeSide, setPeekEdgeSide] = useState<'left' | 'right' | null>(null);
  const [sectionHintIndex, setSectionHintIndex] = useState(0);
  const [transientHint, setTransientHint] = useState<string | null>(null);
  const [topVh, setTopVh] = useState(() =>
    typeof window !== 'undefined'
      ? computeLexyPlacement('prodotto', 'right').topVh
      : 36,
  );
  const [presentationScale, setPresentationScale] = useState(1);
  const [preferBubbleTop, setPreferBubbleTop] = useState(false);
  const topVhTarget = useRef(38);
  const topVhCurrent = useRef(38);
  const rafId = useRef<number | undefined>(undefined);
  const [lookAt, setLookAt] = useState<{ x: number; y: number } | null>(null);
  const [hoverHint, setHoverHint] = useState<string | null>(null);

  const walkTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const moodTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const longIdleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clickTimes = useRef<number[]>([]);
  const lastClickTime = useRef(0);
  const pointerDownTime = useRef(0);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const triggeredEggs = useRef<Set<string>>(new Set());
  const heroRef = useRef<RefObject<HTMLElement | null> | null>(null);
  const lastScrollY = useRef(0);
  const lastSectionExcited = useRef(0);
  const scheduleIdleRef = useRef<() => void>(() => {});
  const peekSequenceTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const peekSequenceActive = useRef(false);
  const sectionFollowUpTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const handoffLock = useRef(false);
  const handoffTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isDraggingRef = useRef(isDragging);
  const mouseLookPending = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const lastNearCurious = useRef(0);
  const edgePeekActiveRef = useRef(false);
  const anchorRef = useRef<'left' | 'right' | 'center-bottom'>('right');
  const activeSectionRef = useRef(activeSection);
  isDraggingRef.current = isDragging;

  const phaseRef = useRef(phase);
  const isLandingRef = useRef(isLanding);
  const reducedRef = useRef(reduced);
  phaseRef.current = phase;
  isLandingRef.current = isLanding;
  reducedRef.current = reduced;
  activeSectionRef.current = activeSection;

  const sectionConfig = getSectionConfig(activeSection);
  const palette = pageConfig?.palette ?? sectionConfig.palette;
  const size = pageConfig?.size ?? sectionConfig.size;
  const onDarkSection = DARK_SECTIONS.has(activeSection);

  const [isDesktopCompanion, setIsDesktopCompanion] = useState(
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_COMPANION_MQ).matches : true,
  );

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_COMPANION_MQ);
    const onChange = (e: MediaQueryListEvent) => setIsDesktopCompanion(e.matches);
    setIsDesktopCompanion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const rawAnchor = pageConfig?.anchor ?? sectionConfig.anchor;
  const rawBubbleSide = pageConfig?.bubbleSide ?? sectionConfig.bubbleSide;
  const tourGuideDesktop = phase === 'tour' && isDesktopCompanion;
  const anchor = resolveCompanionAnchor(rawAnchor, {
    tourMode: phase === 'tour',
    desktopLayout: isDesktopCompanion,
    sectionId: activeSection,
  });
  edgePeekActiveRef.current = edgePeekActive;
  anchorRef.current = anchor;

  const bubbleLayout = tourGuideDesktop
    ? resolveBubbleLayout(anchor, activeSection, rawBubbleSide)
    : { side: rawBubbleSide, compact: false };
  const bubbleSide = preferBubbleTop ? 'top' : bubbleLayout.side;
  const bubbleCompact = preferBubbleTop || bubbleLayout.compact;
  const mobileCorner = pageConfig?.mobileCorner ?? sectionConfig.mobileCorner;
  /** Hero resta visibile durante handoff; companion prende il posto solo in tour */
  const heroHidden = phase === 'tour' || phase === 'hidden';

  useEffect(() => {
    if (phase === 'embedded' || phase === 'handoff') {
      setFacing(-1);
      return;
    }
    if (phase === 'tour' && isDesktopCompanion) {
      setFacing(anchor === 'left' ? 1 : anchor === 'right' ? -1 : 1);
    }
  }, [phase, isDesktopCompanion, anchor, activeSection]);

  const applyPlacement = useCallback((sectionId: string, resolved: typeof anchor) => {
    const placement = computeLexyPlacement(sectionId, resolved);
    topVhCurrent.current = placement.topVh;
    topVhTarget.current = placement.topVh;
    setTopVh(placement.topVh);
    setPresentationScale(placement.presentationScale);
    setPreferBubbleTop(placement.preferBubbleTop);
  }, []);

  const snapTopToSection = useCallback(
    (sectionId: string) => {
      const sectionAnchor = pageConfig?.anchor ?? getSectionConfig(sectionId).anchor;
      const resolved = resolveCompanionAnchor(sectionAnchor, {
        tourMode: phaseRef.current === 'tour',
        desktopLayout: isDesktopCompanion,
        sectionId,
      });
      applyPlacement(sectionId, resolved);
    },
    [pageConfig?.anchor, isDesktopCompanion, applyPlacement],
  );

  const resetLongIdle = useCallback(() => {
    clearTimeout(longIdleTimer.current);
    if (reduced || phase !== 'tour') return;
    longIdleTimer.current = setTimeout(() => {
      setMood('sleepy');
      setShowHint(true);
    }, LONG_IDLE_MS);
  }, [reduced, phase]);

  const clearPeekSequence = useCallback(() => {
    peekSequenceTimers.current.forEach(clearTimeout);
    peekSequenceTimers.current = [];
    peekSequenceActive.current = false;
    setEdgePeekActive(false);
    setPeekEdgeSide(null);
    setPeekSlideX(0);
  }, []);

  const queuePeekStep = useCallback((fn: () => void, delayMs: number) => {
    const id = setTimeout(fn, delayMs);
    peekSequenceTimers.current.push(id);
  }, []);

  const runSidePeekSequence = useCallback(
    (peekAnchor: 'left' | 'right') => {
      if (reduced || peekSequenceActive.current) return;
      peekSequenceActive.current = true;
      clearTimeout(idleTimer.current);
      clearTimeout(moodTimeout.current);

      const hideDistance = sidePeekHideOffset(peekAnchor, size);
      const revealOffset = sidePeekRevealOffset(peekAnchor, size);

      setDragOffset({ x: 0, y: 0 });
      setDriftX(0);
      setDriftY(0);
      setEdgePeekActive(true);
      setPeekEdgeSide(peekAnchor);
      setFacing(peekAnchor === 'left' ? 1 : -1);
      setLookTilt(0);
      setLookY(0);
      setMood('walk');
      setPeekSlideX(hideDistance);

      queuePeekStep(() => {
        setMood('side-peek');
        setShowHint(true);
        setTransientHint(null);
        setPeekSlideX(revealOffset);
      }, 900);

      queuePeekStep(() => {
        setPeekSlideX(hideDistance);
      }, 6200);

      queuePeekStep(() => {
        setPeekSlideX(0);
        setMood('idle');
        setEdgePeekActive(false);
        setPeekEdgeSide(null);
        peekSequenceActive.current = false;
        scheduleIdleRef.current();
      }, 7000);
    },
    [reduced, size, queuePeekStep],
  );

  const scheduleIdleBehavior = useCallback(() => {
    clearTimeout(idleTimer.current);
    if (reduced || phase !== 'tour') return;

    idleTimer.current = setTimeout(() => {
      setMood((current) => {
        if (current !== 'idle' || peekSequenceActive.current) {
          scheduleIdleRef.current();
          return current;
        }
        const behavior = pickIdleBehavior();
        const idleAnchor = resolveIdleAnchor(
          activeSection,
          pageConfig?.anchor ?? sectionConfig.anchor,
          isDesktopCompanion,
        );
        const wanderStep = 12 + Math.floor(Math.random() * 10);

        if (behavior === 'wander-left') {
          setFacing(1);
          setDriftX((x) =>
            clamp(
              clampHorizontalMotion(idleAnchor, x - wanderStep, 'drift'),
              -LEXY_MAX_DRIFT,
              LEXY_MAX_DRIFT,
            ),
          );
          setDriftY((y) =>
            clamp(y + (Math.random() - 0.5) * 10, -LEXY_MAX_DRIFT_Y, LEXY_MAX_DRIFT_Y),
          );
        } else if (behavior === 'wander-right') {
          setFacing(-1);
          setDriftX((x) =>
            clamp(
              clampHorizontalMotion(idleAnchor, x + wanderStep, 'drift'),
              -LEXY_MAX_DRIFT,
              LEXY_MAX_DRIFT,
            ),
          );
          setDriftY((y) =>
            clamp(y + (Math.random() - 0.5) * 10, -LEXY_MAX_DRIFT_Y, LEXY_MAX_DRIFT_Y),
          );
        } else if (behavior === 'curious') {
          setFacing(Math.random() > 0.5 ? -1 : 1);
        } else if (behavior === 'peek') {
          if (idleAnchor === 'left' || idleAnchor === 'right') {
            runSidePeekSequence(idleAnchor);
            return current;
          }
        }

        if (behavior !== 'idle' && behavior !== 'peek') {
          clearTimeout(moodTimeout.current);
          moodTimeout.current = setTimeout(() => {
            setMood('idle');
            scheduleIdleRef.current();
          }, BEHAVIOR_MOOD_MS);
          return behavior;
        }
        scheduleIdleRef.current();
        return current;
      });
    }, IDLE_BEHAVIOR_MIN_MS + Math.random() * (IDLE_BEHAVIOR_MAX_MS - IDLE_BEHAVIOR_MIN_MS));
  }, [reduced, phase, activeSection, pageConfig?.anchor, sectionConfig.anchor, runSidePeekSequence, isDesktopCompanion]);

  useEffect(() => {
    scheduleIdleRef.current = scheduleIdleBehavior;
  }, [scheduleIdleBehavior]);

  const scheduleSectionFollowUp = useCallback(
    (sectionId: string) => {
      clearTimeout(sectionFollowUpTimer.current);
      if (reduced || phase !== 'tour' || isDismissed()) return;

      sectionFollowUpTimer.current = setTimeout(() => {
        setSectionHintIndex((idx) => {
          const hints = t.mascot.hints[sectionId as keyof typeof t.mascot.hints];
          const count = Array.isArray(hints) ? hints.length : 1;
          if (count <= 1) return idx;
          return (idx + 1) % count;
        });
        setShowHint(true);
        scheduleSectionFollowUp(sectionId);
      }, SECTION_FOLLOWUP_MS);
    },
    [reduced, phase, t.mascot.hints],
  );

  const setMoodTemporary = useCallback((next: LexyMood, ms: number) => {
    if (peekSequenceActive.current) clearPeekSequence();
    else setPeekSlideX(0);
    setMood(next);
    clearTimeout(moodTimeout.current);
    moodTimeout.current = setTimeout(() => {
      setMood('idle');
      scheduleIdleRef.current();
    }, ms);
    resetLongIdle();
  }, [resetLongIdle, clearPeekSequence]);

  const triggerEasterEgg = useCallback(
    (key: keyof typeof t.mascot.easterEggs, moodOverride: LexyMood = 'omg') => {
      if (triggeredEggs.current.has(key)) return;
      triggeredEggs.current.add(key);
      setMoodTemporary(moodOverride, 3800);
      setShowHint(true);
      setTransientHint(t.mascot.easterEggs[key]);
      setPokeCount((c) => c + 1);
    },
    [setMoodTemporary, t.mascot.easterEggs],
  );

  const triggerHandoff = useCallback(() => {
    if (phaseRef.current !== 'embedded') return;
    if (handoffLock.current) return;
    handoffLock.current = true;

    clearTimeout(handoffTimer.current);
    snapTopToSection('prodotto');
    setDragOffset({ x: 0, y: 0 });
    setDriftX(0);
    setDriftY(0);
    setPeekSlideX(0);
    clearPeekSequence();

    if (reduced) {
      setPhase('tour');
      setShowHint(true);
      handoffLock.current = false;
      return;
    }

    setPhase('handoff');
    setMoodTemporary('wave', 2200);
    setShowHint(true);

    handoffTimer.current = setTimeout(() => {
      snapTopToSection(activeSection);
      setPhase('tour');
      handoffLock.current = false;
    }, 900);
  }, [reduced, activeSection, setMoodTemporary, snapTopToSection, clearPeekSequence]);

  const setHeroRef = useCallback((ref: RefObject<HTMLElement | null>) => {
    heroRef.current = ref;
  }, []);

  const emitEvent = useCallback(
    (event: { type: string; id?: string; watchId?: string }) => {
      if (event.type === 'faq-open' && event.id) {
        setShowHint(true);
        setMoodTemporary('reading', 5000);
      }
    },
    [setMoodTemporary],
  );

  const onDragStart = useCallback(() => {
    setIsDragging(true);
    setDraggedSinceClick(false);
    clearTimeout(idleTimer.current);
    clearTimeout(longPressTimer.current);
  }, []);

  const onDragEnd = useCallback(
    (offsetX: number, offsetY: number) => {
      setIsDragging(false);
      setDragOffset({
        x: clampHorizontalMotion(anchor, offsetX, 'drag'),
        y: offsetY,
      });
      if (Math.abs(offsetX) > 8 || Math.abs(offsetY) > 8) {
        setDraggedSinceClick(true);
      }

      const el = document.querySelector('[data-lexy-anchor]');
      if (el && isDragCornerEasterEgg(offsetX, offsetY, el.getBoundingClientRect())) {
        triggerEasterEgg('dragCorner', 'side-peek');
      }
    },
    [triggerEasterEgg, anchor],
  );

  const handleLexyPointerDown = useCallback(() => {
    pointerDownTime.current = Date.now();
    clearTimeout(longPressTimer.current);
    longPressTimer.current = setTimeout(() => {
      if (!isDraggingRef.current) {
        triggerEasterEgg('longPress', 'sleepy');
      }
    }, LONG_PRESS_MS);
  }, [triggerEasterEgg]);

  const handleLexyPointerUp = useCallback(() => {
    clearTimeout(longPressTimer.current);
  }, []);

  const handleLexyClick = useCallback(() => {
    if (draggedSinceClick) {
      setDraggedSinceClick(false);
      return;
    }

    const now = Date.now();
    const isDoubleClick = now - lastClickTime.current < DOUBLE_CLICK_MS;
    lastClickTime.current = isDoubleClick ? 0 : now;

    const currentPhase = phaseRef.current;
    if (currentPhase === 'embedded' || currentPhase === 'handoff') {
      if (isDoubleClick) {
        triggerHandoff();
        return;
      }
      setPokeCount((c) => c + 1);
      setShowHint(true);
      setTransientHint(null);
      setMoodTemporary('wave', 3200);
      return;
    }

    if (isDoubleClick) {
      triggerEasterEgg('doubleClick', 'omg');
      return;
    }

    clickTimes.current = clickTimes.current.filter((t) => now - t < EASTER_EGG_WINDOW_MS);
    clickTimes.current.push(now);

    if (clickTimes.current.length >= EASTER_EGG_CLICKS) {
      clickTimes.current = [];
      triggerEasterEgg('rapidClick', 'omg');
      return;
    }

    if (clickTimes.current.length >= SUPER_FAN_CLICKS) {
      setPokeCount((c) => c + 1);
      setShowHint(true);
      setTransientHint(t.mascot.easterEggs.rapidClick);
      setMoodTemporary('omg', 4500);
      resetLongIdle();
      return;
    }

    setPokeCount((c) => c + 1);
    setShowHint(true);
    setTransientHint(null);
    setMoodTemporary('wave', 2800);
    setSectionHintIndex((idx) => {
      const hints = t.mascot.hints[activeSection as keyof typeof t.mascot.hints];
      const count = Array.isArray(hints) ? hints.length : 1;
      if (count <= 1) return idx;
      return (idx + 1) % count;
    });
    resetLongIdle();
  }, [
    phase,
    draggedSinceClick,
    triggerHandoff,
    triggerEasterEgg,
    setMoodTemporary,
    resetLongIdle,
    activeSection,
    t.mascot.easterEggs.rapidClick,
    t.mascot.hints,
  ]);

  const dismissHint = useCallback(() => {
    setShowHint(false);
    dismissFor24h();
    setShowResumeChip(true);
  }, []);

  const resumeTour = useCallback(() => {
    try {
      localStorage.removeItem(DISMISS_KEY);
    } catch {
      /* ignore */
    }
    setShowResumeChip(false);
    setShowHint(true);
    setMoodTemporary('wave', 2800);
  }, [setMoodTemporary]);

  // Route change
  useEffect(() => {
    clearTimeout(handoffTimer.current);
    if (isLanding) {
      setActiveSection('prodotto');
      if (window.scrollY < HANDOFF_SCROLL_THRESHOLD) {
        handoffLock.current = false;
        setPhase('embedded');
      } else {
        handoffLock.current = true;
        snapTopToSection('prodotto');
        setPhase('tour');
      }
    } else if (pageConfig) {
      setPhase('tour');
      setActiveSection(pageConfig.sectionId);
      setShowHint(!isDismissed());
      setMoodTemporary('wave', 2800);
    }
  }, [pathname, isLanding, pageConfig, setMoodTemporary, snapTopToSection]);

  // Handoff, walk mood, and smooth Y — single scroll listener (RAF-throttled for position)
  useEffect(() => {
    const scheduleTopUpdate = () => {
      if (phaseRef.current !== 'tour') return;
      if (rafId.current) return;
      rafId.current = requestAnimationFrame(() => {
        const placement = computeLexyPlacement(activeSectionRef.current, anchorRef.current);
        topVhTarget.current = placement.topVh;
        topVhCurrent.current = lerp(topVhCurrent.current, topVhTarget.current, 0.14);
        setTopVh(topVhCurrent.current);
        setPresentationScale(placement.presentationScale);
        setPreferBubbleTop(placement.preferBubbleTop);
        rafId.current = undefined;
      });
    };

    const onScroll = () => {
      const latest = window.scrollY;
      if (
        phaseRef.current === 'embedded' &&
        isLandingRef.current &&
        latest > HANDOFF_SCROLL_THRESHOLD
      ) {
        triggerHandoff();
      }
      if (reducedRef.current) {
        scheduleTopUpdate();
        return;
      }

      const prevScrollY = lastScrollY.current;
      const delta = Math.abs(latest - prevScrollY);
      const scrollingDown = latest > prevScrollY;
      lastScrollY.current = latest;

      if (phaseRef.current === 'tour' && delta > SCROLL_WALK_DELTA) {
        setMood((m) => (m === 'idle' || m === 'walk' ? 'walk' : m));
        const side = anchorRef.current;
        if (side === 'left') setFacing(scrollingDown ? 1 : -1);
        else if (side === 'right') setFacing(scrollingDown ? -1 : 1);
        clearTimeout(walkTimeout.current);
        walkTimeout.current = setTimeout(() => setMood('idle'), 1400);
        resetLongIdle();
      }

      scheduleTopUpdate();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, [triggerHandoff, resetLongIdle]);

  // Initial Y placement when entering tour or changing section
  useEffect(() => {
    if (phase !== 'tour') return;

    const placement = computeLexyPlacement(activeSection, anchor);
    topVhTarget.current = placement.topVh;
    topVhCurrent.current = placement.topVh;
    setTopVh(placement.topVh);
    setPresentationScale(placement.presentationScale);
    setPreferBubbleTop(placement.preferBubbleTop);
  }, [activeSection, phase, anchor]);

  // Snap Y when entering tour / changing section — avoids Lexy off-screen on load
  useEffect(() => {
    if (phase !== 'tour') return;
    snapTopToSection(activeSection);
    const timer = window.setTimeout(() => snapTopToSection(activeSection), 120);
    const timer2 = window.setTimeout(() => snapTopToSection(activeSection), 400);
    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
    };
  }, [phase, activeSection, snapTopToSection]);

  // Section observers (landing)
  useEffect(() => {
    if (!isLanding || phase !== 'tour') return;

    const observers: IntersectionObserver[] = [];
    for (const id of LANDING_SECTION_IDS) {
      const el = document.getElementById(id);
      if (!el) continue;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveSection(id);
            setSectionHintIndex(0);
            setDriftX(0);
            setDriftY(0);
            setPeekSlideX(0);
            clearPeekSequence();
            setDragOffset({ x: 0, y: 0 });
            setHoverHint(null);
            setTransientHint(null);
            if (!isDismissed()) setShowHint(true);
            scheduleSectionFollowUp(id);
            const now = Date.now();
            if (!reduced && now - lastSectionExcited.current > SECTION_REACTION_COOLDOWN_MS) {
              lastSectionExcited.current = now;
              const reaction = SECTION_MOODS[id] ?? 'curious';
              setMoodTemporary(reaction, BEHAVIOR_MOOD_MS);
            }
            resetLongIdle();
          }
        },
        { threshold: 0.28, rootMargin: '-64px 0px -40% 0px' },
      );
      obs.observe(el);
      observers.push(obs);
    }
    return () => observers.forEach((o) => o.disconnect());
  }, [isLanding, phase, reduced, setMoodTemporary, resetLongIdle, clearPeekSequence, scheduleSectionFollowUp]);

  // Idle scheduler
  useEffect(() => {
    if (phase === 'tour') {
      scheduleIdleBehavior();
      resetLongIdle();
    }
    return () => {
      clearTimeout(walkTimeout.current);
      clearTimeout(moodTimeout.current);
      clearTimeout(idleTimer.current);
      clearTimeout(longIdleTimer.current);
      clearTimeout(sectionFollowUpTimer.current);
      clearTimeout(handoffTimer.current);
      clearPeekSequence();
    };
  }, [phase, scheduleIdleBehavior, resetLongIdle, clearPeekSequence]);

  // Occasional ambient chatter when user is idle in tour
  useEffect(() => {
    if (phase !== 'tour' || reduced || showResumeChip) return;

    const tick = () => {
      if (
        peekSequenceActive.current ||
        edgePeekActiveRef.current ||
        isDraggingRef.current ||
        hoverHint
      ) {
        return;
      }
      setMood((current) => {
        if (current !== 'idle') return current;
        const lines = t.mascot.chatter;
        const line = lines[Math.floor(Math.random() * lines.length)] ?? lines[0];
        setTransientHint(line);
        setShowHint(true);
        clearTimeout(moodTimeout.current);
        moodTimeout.current = setTimeout(() => {
          setMood('idle');
          setTransientHint(null);
          scheduleIdleRef.current();
        }, 5200);
        return 'talk';
      });
    };

    const id = window.setInterval(tick, CHATTER_INTERVAL_MS);
    return () => clearInterval(id);
  }, [phase, reduced, showResumeChip, hoverHint, t.mascot.chatter]);

  // Mouse look — throttled; frozen during side-peek
  useEffect(() => {
    if (reduced || (phase !== 'tour' && phase !== 'embedded' && phase !== 'handoff')) return;

    const applyLook = () => {
      mouseLookPending.current = false;
      if (peekSequenceActive.current || edgePeekActiveRef.current) return;

      const { x: mouseX, y: mouseY } = lastMouse.current;
      setLookAt({ x: mouseX, y: mouseY });
      const center = getLexyAnchorCenter();
      if (!center) return;

      const dist = Math.hypot(mouseX - center.x, mouseY - center.y);
      const { facing: nextFacing, tilt, lookY: nextLookY } = computeLookFromMouse(
        mouseX,
        mouseY,
        center.x,
        center.y,
      );

      const moodBlocksFacing = ['wave', 'celebrate', 'excited', 'side-peek', 'sleepy', 'omg'].includes(mood);
      if (!moodBlocksFacing && !isDraggingRef.current) {
        setFacing(nextFacing);
        setLookTilt(tilt);
        setLookY(nextLookY);
      }

      if (
        phaseRef.current === 'tour' &&
        mood === 'idle' &&
        dist < 140 &&
        !peekSequenceActive.current
      ) {
        const now = Date.now();
        if (now - lastNearCurious.current > 14000) {
          lastNearCurious.current = now;
          setMood('curious');
          clearTimeout(moodTimeout.current);
          moodTimeout.current = setTimeout(() => {
            setMood('idle');
            scheduleIdleRef.current();
          }, 2200);
        }
      }
    };

    const onMove = (e: MouseEvent) => {
      lastMouse.current = { x: e.clientX, y: e.clientY };
      if (mouseLookPending.current) return;
      mouseLookPending.current = true;
      requestAnimationFrame(applyLook);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [reduced, phase, mood]);

  // Keyboard easter eggs
  useEffect(() => {
    if (phase !== 'tour' && phase !== 'embedded') return;
    const cleanupKonami = createKonamiListener(() => triggerEasterEgg('konami'));
    const cleanupTyped = createTypedNameListener(() => triggerEasterEgg('typedName', 'curious'));
    return () => {
      cleanupKonami();
      cleanupTyped();
    };
  }, [phase, triggerEasterEgg]);

  // data-lexy-watch hover delegation (mouseenter/leave — no flicker on children)
  useEffect(() => {
    if (phase !== 'tour' && phase !== 'embedded' && phase !== 'handoff') return;

    const activeWatch = { id: null as string | null };

    const onEnter = (e: Event) => {
      const me = e as MouseEvent;
      const target = (me.target as HTMLElement).closest('[data-lexy-watch]') as HTMLElement | null;
      if (!target) return;
      const watchId = target.dataset.lexyWatch ?? '';
      if (!watchId || activeWatch.id === watchId) return;
      activeWatch.id = watchId;
      const hint = t.mascot.hoverHints[watchId as keyof typeof t.mascot.hoverHints];
      if (hint) {
        setHoverHint(hint);
        setShowHint(true);
        if (phaseRef.current === 'tour') {
          setMoodTemporary('point', BEHAVIOR_MOOD_MS);
        } else {
          setMoodTemporary('curious', 2800);
        }
      }
    };

    const onLeave = (e: Event) => {
      const me = e as MouseEvent;
      const from = (me.target as HTMLElement).closest('[data-lexy-watch]');
      const to = (me.relatedTarget as HTMLElement | null)?.closest('[data-lexy-watch]');
      if (!from || from === to) return;
      activeWatch.id = null;
      setHoverHint(null);
    };

    document.addEventListener('mouseover', onEnter);
    document.addEventListener('mouseout', onLeave);
    return () => {
      document.removeEventListener('mouseover', onEnter);
      document.removeEventListener('mouseout', onLeave);
    };
  }, [phase, t.mascot.hoverHints, setMoodTemporary]);

  // Resolve hint text
  const resolveSectionHint = (sectionId: string, index: number): string => {
    const hints = t.mascot.hints[sectionId as keyof typeof t.mascot.hints];
    if (Array.isArray(hints)) return hints[index % hints.length] ?? hints[0] ?? '';
    if (typeof hints === 'string') return hints;
    const fallback = t.mascot.hints.default;
    if (Array.isArray(fallback)) return fallback[index % fallback.length] ?? fallback[0] ?? '';
    return '';
  };

  let activeHint = resolveSectionHint(activeSection, sectionHintIndex);
  let hintStableKey = `${activeSection}-${sectionHintIndex}`;

  if (phase === 'embedded' || phase === 'handoff') {
    if (hoverHint) {
      activeHint = hoverHint;
      hintStableKey = `hover-${hoverHint.slice(0, 20)}`;
    } else if (pokeCount > 0 && (mood === 'wave' || mood === 'omg')) {
      activeHint = t.mascot.pokes[pokeCount % t.mascot.pokes.length];
      hintStableKey = `embedded-poke-${pokeCount % t.mascot.pokes.length}`;
    } else if (phase === 'handoff') {
      activeHint = t.mascot.handoffStart;
      hintStableKey = 'handoff';
    } else {
      activeHint = t.mascot.tourInvite;
      hintStableKey = 'embedded';
    }
  } else if (mood === 'side-peek') {
    const peekIdx = sectionHintIndex % t.mascot.peekLines.length;
    activeHint = t.mascot.peekLines[peekIdx];
    hintStableKey = `peek-${peekIdx}`;
  } else if (transientHint) {
    activeHint = transientHint;
    hintStableKey = `transient-${transientHint.slice(0, 20)}`;
  } else if (hoverHint) {
    activeHint = hoverHint;
    hintStableKey = `hover-${hoverHint.slice(0, 20)}`;
  } else if (mood === 'sleepy') {
    activeHint = t.mascot.idleNudges[sectionHintIndex % t.mascot.idleNudges.length];
    hintStableKey = `sleepy-${sectionHintIndex}`;
  } else if (pageConfig && !isLanding) {
    activeHint =
      t.mascot.pageHints[pathname as keyof typeof t.mascot.pageHints] ??
      t.mascot.pageHints['/404'];
    hintStableKey = `page-${pathname}`;
  } else if (pokeCount > 0 && (mood === 'wave' || mood === 'omg')) {
    activeHint = t.mascot.pokes[pokeCount % t.mascot.pokes.length];
    hintStableKey = `poke-${pokeCount % t.mascot.pokes.length}`;
  }

  const position: LexyPosition = {
    topVh: phase === 'embedded' ? 30 : topVh,
    anchor,
    offsetX: pageConfig?.offsetX ?? sectionConfig.offsetX,
    driftX: clampHorizontalMotion(anchor, driftX, 'drift'),
    driftY,
    dragX: clampHorizontalMotion(anchor, dragOffset.x, 'drag'),
    dragY: dragOffset.y,
    peekSlideX,
    edgePeekActive,
    peekEdgeSide,
  };

  return {
    phase,
    mood,
    facing,
    lookTilt,
    lookY,
    palette,
    activeSection,
    activeHint,
    hintStableKey,
    showHint: showHint && !showResumeChip,
    showResumeChip,
    pokeCount,
    position,
    size,
    presentationScale,
    onDarkSection,
    bubbleSide,
    bubbleCompact,
    mobileCorner,
    lookAt,
    isDragging,
    reduced,
    isLanding,
    heroHidden,
    layoutId: 'lexy-main',
    triggerHandoff,
    handleLexyClick,
    handleLexyPointerDown,
    handleLexyPointerUp,
    onDragStart,
    onDragEnd,
    dismissHint,
    resumeTour,
    setHeroRef,
    emitEvent,
  };
}
