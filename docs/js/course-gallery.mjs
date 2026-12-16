const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

for (const gallery of document.querySelectorAll('[data-course-gallery]')) {
  const strip = gallery.querySelector('.gallery-strip');
  const items = [...strip.querySelectorAll('.gallery-thumb')].map(tab => {
    const panel = document.getElementById(tab.hash.slice(1));
    const preview = panel.querySelector('[data-animation]');
    return {
      tab,
      panel,
      preview,
      poster: preview?.getAttribute('src'),
      toggle: panel.querySelector('.course-motion-toggle'),
      playing: false,
    };
  });
  let selected;

  function setPlaying(item, playing) {
    if (!item?.preview || item.playing === playing) return;
    item.playing = playing;
    if (playing) item.preview.loading = 'eager';
    item.preview.src = playing ? item.preview.dataset.animation : item.poster;
    item.toggle.textContent = playing ? 'Show still' : 'Play animation';
  }

  function select(item) {
    if (selected === item) return;
    setPlaying(selected, false);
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
    if (item.toggle) {
      item.toggle.hidden = false;
      item.toggle.addEventListener('click', () => setPlaying(item, !item.playing));
    }

    tab.addEventListener('click', event => {
      event.preventDefault();
      select(item);
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (!reducedMotion.matches) setPlaying(item, true);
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
  if (!reducedMotion.matches) setPlaying(selected, true);
  window.addEventListener('hashchange', () => {
    const item = items.find(({ tab }) => tab.hash === location.hash);
    if (!item || item === selected) return;
    select(item);
    item.panel.scrollIntoView();
    if (!reducedMotion.matches) setPlaying(item, true);
  });
  reducedMotion.addEventListener('change', event => {
    if (event.matches) setPlaying(selected, false);
  });
}
