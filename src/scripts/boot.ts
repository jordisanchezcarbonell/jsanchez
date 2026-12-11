import 'lenis/dist/lenis.css';
import {
  scrollToTarget,
  startScroll,
  watchHeroShowcase,
  watchScrollProgress,
} from './scroll-engine';
import { watchReveals } from './reveals';

startScroll();
watchReveals();

const bar = document.querySelector<HTMLElement>('[data-scroll-bar]');
if (bar) watchScrollProgress(bar);

const hero = document.querySelector<HTMLElement>('[data-scroll-hero]');
if (hero) watchHeroShowcase(hero);

document.addEventListener('click', (event) => {
  const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link) return;
  const hash = link.getAttribute('href');
  if (!hash || hash === '#') return;
  const target = document.querySelector(hash);
  if (!target) return;
  event.preventDefault();
  scrollToTarget(hash);
});
