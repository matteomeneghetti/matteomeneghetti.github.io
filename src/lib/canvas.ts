/**
 * Shared HiDPI Retina canvas setup, live CSS theme palette reader, and
 * visibility-aware animation loop helper used by all interactive demos.
 */

export const MONO_FONT = '"JetBrains Mono Variable", "SF Mono", ui-monospace, monospace';

export interface ThemePalette {
  isDark: boolean;
  ink: string;
  ink2: string;
  ink3: string;
  surface: string;
  gold: string;
  arc: string;
  red: string;
  rule: string;
}

const FALLBACK: ThemePalette = {
  isDark: false,
  ink: '#121316',
  ink2: '#4b4d54',
  ink3: '#7d8088',
  surface: '#fdfcf9',
  gold: '#9a7635',
  arc: '#0d7a98',
  red: '#bf2424',
  rule: 'rgba(18, 19, 22, 0.22)',
};

/** Bind a canvas to devicePixelRatio with automatic ResizeObserver updates. */
export function bindHiDPI(
  canvas: HTMLCanvasElement,
  fallbackW: number,
  fallbackH: number,
): { ctx: CanvasRenderingContext2D; getSize: () => { w: number; h: number } } {
  const ctx = canvas.getContext('2d')!;
  let w = fallbackW;
  let h = fallbackH;

  const sync = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    w = rect.width;
    h = rect.height;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  sync();
  new ResizeObserver(sync).observe(canvas);
  return { ctx, getSize: () => ({ w, h }) };
}

/** Read current CSS theme custom properties and keep them synced when Daylight/Obsidian toggles. */
export function createPaletteObserver(onChange?: () => void): () => ThemePalette {
  let pal: ThemePalette = { ...FALLBACK };

  const read = (notify: boolean) => {
    const s = getComputedStyle(document.documentElement);
    pal = {
      isDark: document.documentElement.dataset.theme === 'dark',
      ink: s.getPropertyValue('--text').trim() || FALLBACK.ink,
      ink2: s.getPropertyValue('--muted').trim() || FALLBACK.ink2,
      ink3: s.getPropertyValue('--subtle').trim() || FALLBACK.ink3,
      surface: s.getPropertyValue('--surface').trim() || FALLBACK.surface,
      gold: s.getPropertyValue('--gold').trim() || FALLBACK.gold,
      arc: s.getPropertyValue('--arc').trim() || FALLBACK.arc,
      red: s.getPropertyValue('--accent').trim() || FALLBACK.red,
      rule: s.getPropertyValue('--border-strong').trim() || FALLBACK.rule,
    };
    if (notify) onChange?.();
  };

  read(false);
  window.addEventListener('site:themechange', () => read(true));
  new MutationObserver(() => read(true)).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  return () => pal;
}

/**
 * Run a requestAnimationFrame loop that automatically pauses while `target` is
 * scrolled offscreen, and renders a single clean frame when reduced motion is enabled.
 */
export function startVisibleLoop(
  target: Element,
  drawFrame: (advance: boolean) => void,
  onReducedMotion?: () => void,
): { reducedMotion: boolean } {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let inView = true;

  new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.05 },
  ).observe(target);

  if (reducedMotion) {
    onReducedMotion?.();
    drawFrame(false);
  } else {
    const tick = () => {
      if (inView) drawFrame(true);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return { reducedMotion };
}
