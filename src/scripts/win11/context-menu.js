/**
 * Right-Click & Mobile Long-Press Context Menu (Feature 1)
 * - Desktop empty area menu:
 *   Reset layout, Change wallpaper, Switch theme (Silver / Midnight Blue),
 *   New sticky note, Properties -> Settings
 * - Icon menu:
 *   Open, Open in new tab (if live URL), GitHub (if repo URL)
 * - Strictly clamped inside #win11-screen bounds
 * - Closes on outside click, Escape, or opening another popover
 */

import { playClick } from './sounds.js';
import { icon } from './icons.js';

export function initContextMenu({
  screen,
  desk1El,
  getLang,
  getRepoById,
  onOpenApp,
  onResetLayout,
  onOpenWallpaperSettings,
  onOpenSettings,
  onToggleTheme,
  onNewNote,
  widgetsHidden,
  onToggleWidgets,
  onCloseOtherPopovers
}) {
  let menuEl = screen.querySelector('#win11-context-menu');
  if (!menuEl) {
    menuEl = document.createElement('div');
    menuEl.id = 'win11-context-menu';
    menuEl.className = 'win11-ctx-menu';
    menuEl.setAttribute('role', 'menu');
    menuEl.setAttribute('aria-hidden', 'true');
    screen.appendChild(menuEl);
  }

  function hide() {
    menuEl.classList.remove('open');
    menuEl.setAttribute('aria-hidden', 'true');
  }

  function showAt(clientX, clientY, items) {
    onCloseOtherPopovers();
    menuEl.innerHTML = items.map((item, idx) => {
      if (item.sep) return `<div class="win11-ctx-sep" role="separator"></div>`;
      if (item.href) {
        return `<a class="win11-ctx-item" role="menuitem" href="${item.href}" target="_blank" rel="noopener noreferrer" data-ctx-idx="${idx}">
          <span class="win11-ctx-ic">${item.icon || ''}</span>
          <span class="win11-ctx-lbl">${item.label}</span>
        </a>`;
      }
      return `<button type="button" class="win11-ctx-item" role="menuitem" data-ctx-idx="${idx}">
        <span class="win11-ctx-ic">${item.icon || ''}</span>
        <span class="win11-ctx-lbl">${item.label}</span>
      </button>`;
    }).join('');

    menuEl.querySelectorAll('[data-ctx-idx]').forEach(el => {
      const idx = Number(el.dataset.ctxIdx);
      const item = items[idx];
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        playClick();
        hide();
        if (item && typeof item.action === 'function') item.action();
      });
    });

    // Show briefly off-opacity to measure real dimensions, then clamp inside #win11-screen
    menuEl.style.left = '0px';
    menuEl.style.top = '0px';
    menuEl.classList.add('open');
    menuEl.setAttribute('aria-hidden', 'false');

    const sRect = screen.getBoundingClientRect();
    const mRect = menuEl.getBoundingClientRect();
    const pad = 8;
    const taskbarH = 38;
    const relX = clientX - sRect.left;
    const relY = clientY - sRect.top;
    const left = Math.max(pad, Math.min(sRect.width - mRect.width - pad, relX));
    const top = Math.max(pad, Math.min(sRect.height - taskbarH - mRect.height - pad, relY));

    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${top}px`;
  }

  function buildDesktopItems() {
    const isEn = getLang() === 'en';
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const themeSwitchLabel = isLight
      ? (isEn ? 'Switch to dark theme' : 'Koyu temaya geç')
      : (isEn ? 'Switch to light theme' : 'Açık temaya geç');

    return [
      { icon: icon('refresh', 14), label: isEn ? 'Reset layout' : 'Düzeni sıfırla', action: onResetLayout },
      { icon: icon('image', 14), label: isEn ? 'Change wallpaper' : 'Duvar kâğıdını değiştir', action: onOpenWallpaperSettings },
      { icon: icon(isLight ? 'moon' : 'sun', 14), label: themeSwitchLabel, action: onToggleTheme },
      { sep: true },
      { icon: icon('note', 14), label: isEn ? 'New sticky note' : 'Yeni hızlı not', action: onNewNote },
      { icon: icon('widgets', 14), label: widgetsHidden() || window.innerWidth <= 768 ? (isEn ? 'Show widgets' : 'Öğeleri göster') : (isEn ? 'Hide widgets' : 'Öğeleri gizle'), action: onToggleWidgets },
      { sep: true },
      { icon: icon('settings', 14), label: isEn ? 'Settings' : 'Ayarlar', action: onOpenSettings }
    ];
  }

  function buildIconItems(id) {
    const isEn = getLang() === 'en';
    const repo = getRepoById(id);
    if (!repo) return buildDesktopItems();

    const items = [
      { icon: icon('open', 14), label: isEn ? 'Open' : 'Aç', action: () => onOpenApp(id) }
    ];
    if (repo.live) {
      items.push({ icon: icon('external', 14), label: isEn ? 'Open in new tab' : 'Yeni sekmede aç', href: repo.live });
    }
    if (repo.github && repo.github !== repo.live) {
      items.push({ icon: icon('code', 14), label: 'GitHub', href: repo.github });
    } else if (repo.github && !repo.live) {
      items.push({ icon: icon('code', 14), label: 'GitHub', href: repo.github });
    }
    return items;
  }

  function openForTarget(target, clientX, clientY) {
    const shortcut = target && target.closest ? target.closest('.win11-shortcut') : null;
    if (shortcut && shortcut.dataset.openId) {
      showAt(clientX, clientY, buildIconItems(shortcut.dataset.openId));
      return true;
    }
    // Only open desktop menu when clicking empty desktop area (not inside app windows, taskbar, start menu, etc.)
    const blocked = target && target.closest && target.closest(
      '.win11-window, .win11-taskbar, .win11-start-menu, .win11-notif-panel, .win11-taskview-bar, .win11-tv-windows, .win11-ctx-menu, .win11-dialog-backdrop, .win11-skills-host, .win11-about-host, .win11-sleep-overlay'
    );
    if (blocked) return false;

    const insideDesk = !desk1El || desk1El.contains(target) || target === screen;
    if (!insideDesk) return false;

    showAt(clientX, clientY, buildDesktopItems());
    return true;
  }

  screen.addEventListener('contextmenu', (e) => {
    const opened = openForTarget(e.target, e.clientX, e.clientY);
    if (opened) {
      e.preventDefault();
      e.stopPropagation();
    }
  });

  // Mobile long-press (~500ms) support for desktop & icons
  let lpTimer = null;
  let lpStartX = 0, lpStartY = 0;

  screen.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    lpStartX = t.clientX;
    lpStartY = t.clientY;
    const target = e.target;
    clearTimeout(lpTimer);
    lpTimer = setTimeout(() => {
      openForTarget(target, t.clientX, t.clientY);
    }, 520);
  }, { passive: true });

  screen.addEventListener('touchmove', (e) => {
    if (!lpTimer || !e.touches.length) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - lpStartX, t.clientY - lpStartY) > 10) {
      clearTimeout(lpTimer);
      lpTimer = null;
    }
  }, { passive: true });

  const cancelLp = () => {
    clearTimeout(lpTimer);
    lpTimer = null;
  };
  screen.addEventListener('touchend', cancelLp, { passive: true });
  screen.addEventListener('touchcancel', cancelLp, { passive: true });

  menuEl.addEventListener('click', (e) => e.stopPropagation());

  document.addEventListener('click', (e) => {
    if (menuEl.classList.contains('open') && !menuEl.contains(e.target)) {
      hide();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuEl.classList.contains('open')) {
      hide();
    }
  });

  return { hide };
}
