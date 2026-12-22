/**
 * "Live Valley" wallpaper: the page's own landscape on the laptop screen.
 * Follows the site theme, so the sun and moon turn here too. Draws only while
 * it is the chosen wallpaper and the screen is on.
 */

import { createLandscape } from '../landscape.js';
import { getWallpaper } from './wallpapers.js';
import { watchAwake } from './widgets.js';

export function initValleyWallpaper({ screen, stage }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'win11-valley';
  canvas.setAttribute('aria-hidden', 'true');
  screen.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = { x: -1000, y: -1000, active: false };
  let valley = null;
  let awake = false;
  let raf = 0;
  let last = 0;

  function resize() {
    const w = screen.clientWidth, h = screen.clientHeight;
    if (!valley || !w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    valley.resize(w, h, dpr);
  }

  function paint(now) {
    const dt = Math.max(0.1, Math.min((now - last) / 16.667, 2.5));
    last = now;
    ctx.clearRect(0, 0, screen.clientWidth, screen.clientHeight);
    valley.draw(ctx, {
      now, dt, mouse, scrollY: 0, energy: 0, clearing: 0, still: still.matches,
      isDay: document.documentElement.getAttribute('data-theme') === 'light'
    });
  }

  function loop(now) {
    paint(now);
    raf = requestAnimationFrame(loop);
  }

  function sync() {
    const on = getWallpaper() === 'valley';
    canvas.hidden = !on;
    cancelAnimationFrame(raf);
    raf = 0;
    if (!on) return;
    if (!valley) {
      valley = createLandscape();
      resize();
    }
    if (still.matches || !awake) paint(performance.now());
    else raf = requestAnimationFrame(loop);
  }

  new ResizeObserver(() => { resize(); if (valley && !canvas.hidden && !raf) paint(performance.now()); }).observe(screen);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('win11WallpaperChanged', sync);
  watchAwake(stage, (on) => { awake = on; sync(); });
}
