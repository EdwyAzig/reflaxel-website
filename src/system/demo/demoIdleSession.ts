/** Demo sandbox: reset mutable state after 15 minutes without user activity. */

export const DEMO_IDLE_RESET_MS = 15 * 60 * 1000;
export const DEMO_IDLE_RESET_EVENT = 'flexius-demo-idle-reset';

const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'touchstart', 'scroll', 'click'] as const;

let resetHandler: (() => void) | null = null;
let timeoutId: ReturnType<typeof setTimeout> | null = null;
let lastActivityAt = Date.now();
let hiddenAt: number | null = null;
let running = false;
let pinnedUntil = 0;

function readPinExpiry(): number {
  try {
    const raw = sessionStorage.getItem('flexius-demo-session-pinned-until');
    if (!raw) return 0;
    const ts = Number(raw);
    return Number.isFinite(ts) ? ts : 0;
  } catch {
    return 0;
  }
}

function isPinned(): boolean {
  pinnedUntil = Math.max(pinnedUntil, readPinExpiry());
  return pinnedUntil > Date.now();
}

/** Keep demo mutations across idle resets (e.g. explicit user export/save flow). */
export function pinDemoSession(durationMs = DEMO_IDLE_RESET_MS * 4): void {
  pinnedUntil = Date.now() + durationMs;
  try {
    sessionStorage.setItem('flexius-demo-session-pinned-until', String(pinnedUntil));
  } catch {
    // ignore
  }
  touchDemoActivity();
}

export function clearDemoSessionPin(): void {
  pinnedUntil = 0;
  try {
    sessionStorage.removeItem('flexius-demo-session-pinned-until');
  } catch {
    // ignore
  }
}

function scheduleIdleCheck() {
  if (!running || !resetHandler) return;
  if (timeoutId) clearTimeout(timeoutId);

  timeoutId = setTimeout(() => {
    if (!running || !resetHandler) return;

    if (isPinned()) {
      scheduleIdleCheck();
      return;
    }

    const idleMs = Date.now() - lastActivityAt;
    if (idleMs >= DEMO_IDLE_RESET_MS) {
      resetHandler();
      lastActivityAt = Date.now();
      scheduleIdleCheck();
      return;
    }

    scheduleIdleCheck();
  }, Math.min(DEMO_IDLE_RESET_MS, 30_000));
}

export function touchDemoActivity() {
  lastActivityAt = Date.now();
  hiddenAt = null;
  if (running) scheduleIdleCheck();
}

function onActivity() {
  touchDemoActivity();
}

function onVisibilityChange() {
  if (document.hidden) {
    hiddenAt = Date.now();
    return;
  }

  if (hiddenAt && Date.now() - hiddenAt >= DEMO_IDLE_RESET_MS && !isPinned()) {
    resetHandler?.();
    lastActivityAt = Date.now();
  } else {
    touchDemoActivity();
  }
}

export function startDemoIdleSession(onReset: () => void) {
  stopDemoIdleSession();
  resetHandler = onReset;
  running = true;
  lastActivityAt = Date.now();
  hiddenAt = null;
  pinnedUntil = readPinExpiry();

  for (const event of ACTIVITY_EVENTS) {
    window.addEventListener(event, onActivity, { passive: true, capture: true });
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  scheduleIdleCheck();
}

export function stopDemoIdleSession() {
  running = false;
  resetHandler = null;
  if (timeoutId) {
    clearTimeout(timeoutId);
    timeoutId = null;
  }
  for (const event of ACTIVITY_EVENTS) {
    window.removeEventListener(event, onActivity, true);
  }
  document.removeEventListener('visibilitychange', onVisibilityChange);
}
