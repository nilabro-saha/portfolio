(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'portfolio-page-slide';
  let navigating = false;

  // Read the marker before the destination can paint.
  try {
    const arrival = JSON.parse(sessionStorage.getItem(storageKey));
    sessionStorage.removeItem(storageKey);
    if (arrival?.url === location.href && arrival.expires > Date.now()) {
      root.classList.add('page-loading', 'page-arriving');
      window.addEventListener('load', () => {
        if (!reducedMotion.matches) root.classList.add('page-slide-in');
        root.classList.remove('page-loading', 'page-arriving');
      }, { once: true });
    }
  } catch {
    // Use normal navigation if session storage is unavailable.
  }

  document.addEventListener('animationend', event => {
    if (event.target.id === 'main' && event.animationName === 'page-slide-in') {
      root.classList.remove('page-slide-in');
    }
  });

  window.addEventListener('pagehide', () => {
    navigating = false;
    root.classList.remove('page-loading', 'page-arriving', 'page-slide-in');
  });

  const pagePath = url => url.pathname.replace(/\/index\.html$/, '/');

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;

    const link = event.target.closest('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    const destination = new URL(link.href);
    if (destination.origin !== location.origin || pagePath(destination) === pagePath(location)) return;

    const otherPage = root.classList.contains('portfolio-page') ? '.omscs-link' : '.portfolio-link';
    if (pagePath(destination) !== pagePath(new URL(document.querySelector(otherPage).href))) return;

    event.preventDefault();
    if (navigating) return;
    navigating = true;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        url: destination.href,
        expires: Date.now() + 60000,
      }));
    } catch {
      // The current page can still show loading feedback until navigation commits.
    }
    root.classList.remove('page-slide-in');
    root.classList.add('page-loading');
    location.assign(destination.href);
  });
})();
