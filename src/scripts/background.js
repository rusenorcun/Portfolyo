/**
 * Page background: drives the landscape for the current theme and owns what
 * both share (pointer, scroll energy, click ripples, the frame loop).
 */

import { createLandscape } from './landscape.js';

export function initBackgroundAnimation() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const landscape = createLandscape();
  const contact = document.getElementById('contact');

  let width = 0;
  let height = 0;
  let dpr = window.devicePixelRatio || 1;

  let lastScrollY = window.scrollY;
  // Energy injected by scrolling. Decays every frame, so a fast flick stirs
  // the field and it settles again over about a second and a half.
  let scrollEnergy = 0;

  const mouse = { x: -1000, y: -1000, targetX: -1000, targetY: -1000, active: false };

  const ripples = [];
  const MAX_RIPPLES = 6;
  let lastRippleTime = 0;
  const RIPPLE_LIFETIME = 800; // ms
  const RIPPLE_RADIUS = 120;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    landscape.resize(width, height, dpr);
  }

  function onScroll() {
    const delta = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    // Saturating, so a violent flick does not fling the whole field off screen.
    scrollEnergy = Math.min(1, scrollEnergy + Math.abs(delta) * 0.0022);
  }

  window.addEventListener('resize', () => {
    resize();
  });

  window.addEventListener('scroll', onScroll, { passive: true });

  window.addEventListener('mousemove', (e) => {
    mouse.targetX = e.clientX;
    mouse.targetY = e.clientY;
    mouse.active = true;
    if (mouse.x < -500) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    mouse.active = false;
    mouse.targetX = -1000;
    mouse.targetY = -1000;
  });

  // Ambient Ripple on click/tap
  function createRipple(x, y) {
    const now = performance.now();
    if (now - lastRippleTime < 120) return;
    lastRippleTime = now;

    if (ripples.length >= MAX_RIPPLES) {
      ripples.shift();
    }

    const rootStyle = getComputedStyle(document.documentElement);
    const accentRgb = parseColor(rootStyle.getPropertyValue('--accent').trim()) || [246, 203, 82];

    ripples.push({
      x, y,
      birth: now,
      life: RIPPLE_LIFETIME,
      maxRadius: RIPPLE_RADIUS,
      color: accentRgb
    });
  }

  // The accent is a registered colour, so browsers report it as rgb()
  function parseColor(value) {
    const rgb = value.match(/^rgba?\(([^)]+)\)/);
    if (rgb) return rgb[1].split(/[\s,/]+/).slice(0, 3).map(Number);
    const hex = value;
    const clean = hex.replace('#', '');
    if (clean.length === 3) {
      return clean.split('').map(c => parseInt(c + c, 16));
    }
    if (clean.length === 6) {
      return [parseInt(clean.substr(0, 2), 16), parseInt(clean.substr(2, 2), 16), parseInt(clean.substr(4, 2), 16)];
    }
    return null;
  }

  // Click/tap handler for subtle ambient ripples
  window.addEventListener('click', (e) => {
    if (prefersReduced) return;
    if (document.querySelector('.easter-modal-overlay.active, .modal-overlay.active, #skill-modal-overlay.active')) {
      return;
    }
    const target = e.target;
    if (!target || target.closest('button, a, .header-controls, .sticky-nav, .skill-list-item, .project-topic-item, .about-topic-item, .ctrl-btn, .theme-btn, .season-trigger, .season-option, .easter-modal-overlay, .modal-overlay')) {
      return;
    }
    createRipple(e.clientX, e.clientY);
  }, { passive: true });

  // Touch support for mobile
  window.addEventListener('touchstart', (e) => {
    if (prefersReduced) return;
    if (document.querySelector('.easter-modal-overlay.active, .modal-overlay.active, #skill-modal-overlay.active')) {
      return;
    }
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const target = document.elementFromPoint(touch.clientX, touch.clientY);
      if (target && !target.closest('button, a, .header-controls, .sticky-nav, .skill-list-item, .project-topic-item, .about-topic-item, .ctrl-btn, .theme-btn, .season-trigger, .season-option, .easter-modal-overlay, .modal-overlay')) {
        createRipple(touch.clientX, touch.clientY);
      }
    }
  }, { passive: true });

  resize();
  onScroll();

  let animationFrameId = null;
  let running = false;
  let lastTime = performance.now();

  function render(now) {
    if (!running) return;
    paint(now);
    animationFrameId = requestAnimationFrame(render);
  }

  function paint(now) {
    try {
      // Normalised against 60fps so the field moves at the same rate on a 144Hz
      // display as on a 60Hz one, and clamped so a backgrounded tab returning
      // does not advance the simulation by half a minute in one step.
      const dt = Math.max(0.1, Math.min(Number.isFinite(now - lastTime) ? (now - lastTime) / 16.667 : 1, 2.5));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Snappy, immediate mouse tracking with smooth responsiveness (no lag)
      mouse.x += (mouse.targetX - mouse.x) * Math.min(1, 0.22 * dt);
      mouse.y += (mouse.targetY - mouse.y) * Math.min(1, 0.22 * dt);

      scrollEnergy *= Math.pow(0.965, dt);

      const isLight = document.documentElement.getAttribute('data-theme') === 'light';

      // 0 until the contact section scrolls in, 1 once it fills the screen
      const clearing = contact ? Math.max(0, Math.min(1, 1 - contact.getBoundingClientRect().top / height)) : 0;
      landscape.draw(ctx, { now, dt, isDay: isLight, mouse, scrollY: window.scrollY, energy: scrollEnergy, still: prefersReduced, clearing });

      // ---- Ambient Click Ripples --------------------------------------------
      for (let i = ripples.length - 1; i >= 0; i--) {
        const ripple = ripples[i];
        const age = Math.max(0, now - ripple.birth);
        const progress = Math.max(0, Math.min(1, age / ripple.life));

        if (progress >= 1) {
          ripples.splice(i, 1);
          continue;
        }

        const currentRadius = Math.max(1, ripple.maxRadius * Math.sin(progress * Math.PI * 0.5));
        const [rr, rg, rb] = ripple.color;
        const alpha = (1 - progress) * 0.22;

        ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, (1 - progress) * 1.8);
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, currentRadius, 0, Math.PI * 2);
        ctx.stroke();
      }
    } catch (err) {
      console.error('Background render error:', err);
    }
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    animationFrameId = requestAnimationFrame(render);
  }

  function stop() {
    running = false;
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  // Nothing here is worth a frame while the tab is in the background.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (!prefersReduced) start();
  });

  if (prefersReduced) {
    // No loop: repaint only when the size, the theme or the scroll position
    // changes what the still picture should show.
    const repaint = () => requestAnimationFrame(paint);
    repaint();
    window.addEventListener('resize', repaint);
    window.addEventListener('scroll', repaint, { passive: true });
    new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  } else {
    start();
  }

  return stop;
}
