'use strict';
/* Muse hosts this page in a sandboxed iframe. When the host scrolls the
   iframe itself instead of the document inside it, position:sticky never
   pins: the badge stage and the works wall scroll away and their scroll
   runways are left as blank white space (the original site, opened
   top-level, pins both). Making <main> the scroll container restores the
   original behaviour in either host: sticky pins against main's scrollport,
   and the scroll-driven scripts keep working because their geometry is
   rect-based. This script forwards main's scrolling to the window listeners
   those scripts registered, keeps hash navigation inside main, and gives
   the keyboard the page-scroll keys the document used to provide. */
(() => {
  const scroller = document.querySelector('main');
  if (!scroller) return;
  window.__shellScroller = scroller;

  let queued = false;
  scroller.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      window.dispatchEvent(new Event('scroll'));
    });
  }, { passive: true });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function goToHash(hash, smooth) {
    if (!hash || hash === '#') return false;
    let target = null;
    try { target = document.querySelector(hash); } catch { return false; }
    if (!target) return false;
    const top = scroller.scrollTop + target.getBoundingClientRect().top
      - scroller.getBoundingClientRect().top
      - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
    scroller.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduced.matches ? 'smooth' : 'instant' });
    return true;
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (hash.length < 2) return;
    if (goToHash(hash, true)) {
      event.preventDefault();
      history.pushState(null, '', hash);
    }
  });

  addEventListener('hashchange', () => goToHash(location.hash, false));
  if (location.hash) requestAnimationFrame(() => goToHash(location.hash, false));

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    const t = event.target;
    if (t !== document.body && t !== scroller && t !== document.documentElement) return;
    const page = scroller.clientHeight * 0.9;
    const moves = {
      PageDown: page, PageUp: -page,
      ' ': event.shiftKey ? -page : page,
      Home: -Infinity, End: Infinity,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const top = moves[event.key] === -Infinity ? 0
      : moves[event.key] === Infinity ? scroller.scrollHeight
      : scroller.scrollTop + moves[event.key];
    scroller.scrollTo({ top, behavior: reduced.matches ? 'instant' : 'smooth' });
  });
})();
