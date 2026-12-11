import Lenis from 'lenis';
import { clamp, easeOutCubic, pinProgress, range } from './scroll-math';

type FrameCallback = (time: number) => void;

const subscribers = new Set<FrameCallback>();
let lenis: Lenis | null = null;

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Starts the single rAF loop + Lenis smoothing (disabled when reduced motion is active). */
export function startScroll(): () => void {
  const reduced = prefersReducedMotion();
  if (!reduced) {
    lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });
  }

  let raf = 0;
  const loop = (time: number) => {
    lenis?.raf(time);
    subscribers.forEach((fn) => fn(time));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    lenis?.destroy();
    lenis = null;
  };
}

export function onFrame(fn: FrameCallback): () => void {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

/**
 * Runs `render(p, rect, vh)` for a section only while visible and when progress changed.
 */
export function drive(
  section: HTMLElement,
  render: (p: number, rect: DOMRect, vh: number) => void,
): () => void {
  let last = -1;
  return onFrame(() => {
    const { p, rect, vh } = pinProgress(section);
    if (rect.bottom < 0 || rect.top > vh) return;
    if (Math.abs(p - last) < 0.00005) return;
    last = p;
    render(p, rect, vh);
  });
}

/** Glides in-page anchor links through Lenis when smooth scroll is active. */
export function scrollToTarget(hashOrY: string | number): void {
  const target = typeof hashOrY === 'number' ? hashOrY : document.querySelector<HTMLElement>(hashOrY);
  if (target == null) return;
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.2 });
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target });
  } else {
    target.scrollIntoView();
  }
}

/** Drives the 2px reading-progress hairline along the sticky header. */
export function watchScrollProgress(bar: HTMLElement): () => void {
  let last = -1;
  const update = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = clamp(window.scrollY / maxScroll);
    if (Math.abs(p - last) < 0.0005) return;
    last = p;
    bar.style.transform = `scaleX(${p})`;
  };
  update();
  return onFrame(update);
}

/**
 * Subtle scroll-driven parallax and image settle for the home hero showcase.
 * Skipped under `prefers-reduced-motion: reduce`.
 */
export function watchHeroShowcase(hero: HTMLElement): () => void {
  const showcase = hero.querySelector<HTMLElement>('[data-scroll-showcase]');
  const media = hero.querySelector<HTMLElement>('[data-scroll-showcase] img');
  if (!showcase || prefersReducedMotion()) return () => {};

  let last = -1;
  return onFrame(() => {
    const rect = hero.getBoundingClientRect();
    const vh = window.innerHeight;
    if (rect.bottom < 0 || rect.top > vh) return;

    const p = range(-rect.top, 0, Math.max(1, rect.height * 0.85));
    if (Math.abs(p - last) < 0.0002) return;
    last = p;

    const eased = easeOutCubic(p);
    showcase.style.transform = `translate3d(0, ${(-eased * 18).toFixed(2)}px, 0)`;
    if (media) {
      const scale = 1.035 - eased * 0.035;
      media.style.transform = `scale(${scale.toFixed(4)})`;
    }
  });
}
