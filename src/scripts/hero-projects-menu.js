/**
 * Hero Expandable Projects Dropdown
 * Opens cleanly over the "İletişime Geç" button without shifting layout.
 */
export function initHeroProjectsMenu() {
  const wrap = document.getElementById('hero-projects-dropdown');
  const trigger = document.getElementById('btn-hero-projects-toggle');
  const menu = document.getElementById('hero-projects-menu');

  if (!wrap || !trigger || !menu) return;

  // On phones the nav is a bar along the bottom edge and covers whatever opens
  // behind it. Pick the side with room for the whole menu and cap its height to
  // that room. Elsewhere the menu always drops down, sized by the stylesheet.
  function place() {
    const GAP = 14;
    const nav = document.getElementById('sticky-nav')?.getBoundingClientRect();
    const navIsBottomBar = nav && nav.width > nav.height && nav.top > window.innerHeight / 2;
    if (!navIsBottomBar) {
      wrap.classList.remove('opens-up');
      menu.style.removeProperty('--hpm-max');
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const below = nav.top - rect.bottom - GAP;
    const above = rect.top - GAP;
    const up = menu.scrollHeight > below && above > below;
    wrap.classList.toggle('opens-up', up);
    menu.style.setProperty('--hpm-max', `${Math.max(160, Math.round(up ? above : below))}px`);
  }

  function setOpen(open) {
    if (open) place();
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

  // Links that jump to a section on this page leave the menu behind.
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a[href^="#"]')) setOpen(false);
  });

  window.addEventListener('resize', () => {
    if (wrap.classList.contains('open')) place();
  });
}
