const replays = [
  'hop-scotch',
  'solar-system',
  'warehouse-path-search',
  'drone-pid-control',
  'stochastic-warehouse-policy',
  'indiana-drones-slam',
];

export function preloadCourseAnimations() {
  function preload() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const replay of replays) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.setAttribute('fetchpriority', 'low');
      link.href = new URL(`../assets/cs7638/${replay}-replay.gif?v=trimmed`, import.meta.url);
      document.head.append(link);
    }
  }

  if (document.readyState === 'complete') preload();
  else window.addEventListener('load', preload, { once: true });
}
