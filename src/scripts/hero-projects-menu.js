/**
 * Hero Expandable Projects Dropdown
 * Opens cleanly over the "İletişime Geç" button without shifting layout.
 */
export function initHeroProjectsMenu() {
  const wrap = document.getElementById('hero-projects-dropdown');
  const trigger = document.getElementById('btn-hero-projects-toggle');
  const menu = document.getElementById('hero-projects-menu');
  const allLink = document.getElementById('hpm-all-projects');

  if (!wrap || !trigger || !menu) return;

  function setOpen(open) {
    wrap.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
  }

  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const isOpen = wrap.classList.contains('open');
    setOpen(!isOpen);
  });

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) setOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && wrap.classList.contains('open')) {
      setOpen(false);
      trigger.focus();
    }
  });

  if (allLink) {
    allLink.addEventListener('click', () => {
      setOpen(false);
    });
  }
}
