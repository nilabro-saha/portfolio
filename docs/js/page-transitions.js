(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'portfolio-page-slide';
  let finishNavigation;
  let exitTimer;

  // Read the destination marker in the head, before the incoming page paints.
  try {
    const arrival = JSON.parse(sessionStorage.getItem(storageKey));
    sessionStorage.removeItem(storageKey);
    if (!reducedMotion.matches && arrival?.url === location.href && arrival.expires > Date.now()) {
      root.classList.add('page-slide-in');
    }
  } catch {
    // The page can still open normally when session storage is unavailable.
  }

  document.addEventListener('animationend', event => {
    if (event.target !== document.body) return;
    if (event.animationName === 'page-slide-in') root.classList.remove('page-slide-in');
    if (event.animationName === 'page-slide-out') finishNavigation?.();
  });

  window.addEventListener('pagehide', () => {
    clearTimeout(exitTimer);
    finishNavigation = undefined;
    root.classList.remove('page-slide-in', 'page-slide-out');
  });

  const pagePath = url => url.pathname.replace(/\/index\.html$/, '/');

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || reducedMotion.matches) return;

    const link = event.target.closest('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    const destination = new URL(link.href);
    if (destination.origin !== location.origin || pagePath(destination) === pagePath(location)) return;

    const otherPage = root.classList.contains('portfolio-page') ? '.omscs-link' : '.portfolio-link';
    if (pagePath(destination) !== pagePath(new URL(document.querySelector(otherPage).href))) return;

    event.preventDefault();
    if (finishNavigation) return;

    finishNavigation = () => {
      clearTimeout(exitTimer);
      finishNavigation = undefined;
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({
          url: destination.href,
          expires: Date.now() + 15000,
        }));
      } catch {
        // Continue navigating even if the arrival animation cannot be shared.
      }
      location.assign(destination.href);
    };

    root.classList.remove('page-slide-in');
    root.classList.add('page-slide-out');
    // Complete navigation if the browser cancels or suppresses the animation.
    exitTimer = window.setTimeout(finishNavigation, 260);
  });
})();
