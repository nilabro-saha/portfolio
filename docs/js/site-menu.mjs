export function setupSiteMenu() {
  const menus = [...document.querySelectorAll('.site-menu')];
  if (!menus.length) return;

  for (const menu of menus) {
    menu.addEventListener('click', event => {
      if (event.target.closest('a')) menu.open = false;
    });
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const menu = menus.find(candidate => candidate.open);
    if (!menu) return;
    const restoreFocus = menu.contains(document.activeElement);
    menu.open = false;
    if (restoreFocus) {
      menu.querySelector('summary').focus({ preventScroll: true });
    }
  });
  document.addEventListener('pointerdown', event => {
    for (const menu of menus) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
  });
}
