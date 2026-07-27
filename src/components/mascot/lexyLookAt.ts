/** Compute which way Lexy faces based on cursor position relative to her center */
export function computeLookFromMouse(
  mouseX: number,
  mouseY: number,
  centerX: number,
  centerY: number,
): { facing: 1 | -1; tilt: number; lookY: number } {
  const dx = mouseX - centerX;
  const dy = mouseY - centerY;

  // SVG default faces left — scaleX(-1) looks toward cursor left, scaleX(1) toward right
  const facing: 1 | -1 = dx < 0 ? -1 : 1;
  const tilt = Math.max(-10, Math.min(10, (Math.abs(dx) / 50) * (dx < 0 ? 1 : -1)));
  const lookY = Math.max(-6, Math.min(6, dy / 80));

  return { facing, tilt, lookY };
}

export function getLexyAnchorCenter(): { x: number; y: number } | null {
  const el =
    document.querySelector('[data-lexy-anchor]') ??
    document.getElementById('lexy-hero-anchor') ??
    document.getElementById('lexy-hero-anchor-mobile');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** True if dragged near top-left corner of viewport */
export function isDragCornerEasterEgg(offsetX: number, offsetY: number, anchorRect: DOMRect): boolean {
  const finalX = anchorRect.left + offsetX;
  const finalY = anchorRect.top + offsetY;
  return finalX < 100 && finalY < 120;
}

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

export function createKonamiListener(onMatch: () => void): () => void {
  let step = 0;
  const handler = (e: KeyboardEvent) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === KONAMI[step]) {
      step += 1;
      if (step >= KONAMI.length) {
        step = 0;
        onMatch();
      }
    } else {
      step = key === KONAMI[0] ? 1 : 0;
    }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}

const TYPED = 'lexy';

export function createTypedNameListener(onMatch: () => void): () => void {
  let buffer = '';
  const handler = (e: KeyboardEvent) => {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-TYPED.length);
    if (buffer === TYPED) {
      buffer = '';
      onMatch();
    }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
