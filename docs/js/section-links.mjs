const linkIcon = new URL('../assets/icons.svg?v=section-link#link', import.meta.url);

export function setupSectionLinks() {
  for (const link of document.querySelectorAll('.section-permalink')) {
    const control = document.createElement('span');
    control.className = 'section-copy-control';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'section-copy-button';
    button.setAttribute('aria-label', `Copy link to ${link.textContent.trim()}`);
    button.title = 'Copy section link';
    button.innerHTML = `<svg class="icon" aria-hidden="true"><use href="${linkIcon}"/></svg>`;

    const status = document.createElement('span');
    status.className = 'section-copy-status';
    status.setAttribute('role', 'status');
    control.append(button, status);
    link.closest('.section-heading-line').append(control);

    let clearStatus;
    button.addEventListener('click', async () => {
      clearTimeout(clearStatus);
      status.textContent = '';
      const url = new URL(link.href);
      url.search = '';
      try {
        await navigator.clipboard.writeText(url.href);
        status.textContent = 'Link copied';
      } catch {
        status.textContent = 'Copy unavailable';
      }
      clearStatus = window.setTimeout(() => { status.textContent = ''; }, 3000);
    });
  }
}
