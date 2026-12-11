/** Progressive reveal observer following Scrolltide's reveal pattern. */

export function watchReveals(root: Document | HTMLElement = document): () => void {
  const showAll = () => {
    root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)').forEach((el) => {
      el.classList.add('is-in');
    });
  };

  if (
    !('IntersectionObserver' in window) ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    showAll();
    return () => {};
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );

  const watch = () => {
    root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)').forEach((el) => {
      // Stagger index comes from data-i: a style attribute would be blocked by the page's CSP.
      if (el.dataset.i) el.style.setProperty('--i', el.dataset.i);
      io.observe(el);
    });
  };
  watch();

  const observeTarget = root instanceof Document ? document.body : root;
  const mo = new MutationObserver(watch);
  mo.observe(observeTarget, { childList: true, subtree: true });

  // Safety net: ensure no revealed section can stay hidden if observer callbacks are delayed.
  const safetyTimer = window.setTimeout(showAll, 2000);

  return () => {
    window.clearTimeout(safetyTimer);
    mo.disconnect();
    io.disconnect();
  };
}
