const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

for (const gallery of document.querySelectorAll('[data-course-gallery]')) {
  const strip = gallery.querySelector('.gallery-strip');
  const items = [...strip.querySelectorAll('.gallery-thumb')].map(tab => ({
    tab,
    panel: document.getElementById(tab.hash.slice(1)),
  }));
  let selected;

  function select(item) {
    if (selected === item) return;
    selected?.panel.querySelector('video')?.pause();
    for (const { tab, panel } of items) {
      const active = panel === item.panel;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panel.hidden = !active;
    }
    selected = item;
  }

  strip.setAttribute('role', 'tablist');
  for (const [index, item] of items.entries()) {
    const { tab, panel } = item;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;

    tab.addEventListener('click', event => {
      event.preventDefault();
      select(item);
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const video = panel.querySelector('video');
      if (video && !reducedMotion.matches) {
        video.muted = true;
        video.play().catch(() => {
          // The native controls remain available if playback is blocked.
        });
      }
    });
    tab.addEventListener('keydown', event => {
      if (event.key === ' ') {
        event.preventDefault();
        tab.click();
        return;
      }
      let nextIndex;
      switch (event.key) {
        case 'ArrowLeft': nextIndex = (index - 1 + items.length) % items.length; break;
        case 'ArrowRight': nextIndex = (index + 1) % items.length; break;
        case 'Home': nextIndex = 0; break;
        case 'End': nextIndex = items.length - 1; break;
        default: return;
      }
      event.preventDefault();
      const next = items[nextIndex];
      select(next);
      next.tab.focus();
    });
  }

  select(items.find(({ tab }) => tab.hash === location.hash) ?? items[0]);
}
