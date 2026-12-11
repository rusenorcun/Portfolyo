/**
 * Global Ambient Background
 *
 * A sparse particle field drifting through a slow vector field, over two very
 * faint moving hazes. Everything here is deliberately underpowered: it is the
 * room the page sits in, not an effect.
 *
 * The physics matters more than the look. Particles with random constant
 * velocities and wrap-around edges - the default particle-web - move in
 * straight lines at a uniform speed, and a field of straight lines at uniform
 * speed is instantly readable as generated. These particles are pushed by a
 * smooth vector field built from a few slow sines, so their paths curve, they
 * bunch and thin out on their own, and no two cross the screen alike. Scroll
 * feeds energy into the field and the field bleeds it off again, so the
 * backdrop responds to how fast the page is being read.
 */

export function initBackgroundAnimation() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = window.devicePixelRatio || 1;

  let scrollProgress = 0;
  let lastScrollY = window.scrollY;
  // Energy injected by scrolling. Decays every frame, so a fast flick stirs
  // the field and it settles again over about a second and a half.
  let scrollEnergy = 0;

  const mouse = { x: -1000, y: -1000, targetX: -1000, targetY: -1000, active: false };

  const particles = [];
  const CONNECT_DISTANCE = 160;
  const MOUSE_CONNECT_DIST = 145;

  const ripples = [];
  const MAX_RIPPLES = 6;
  let lastRippleTime = 0;
  const RIPPLE_LIFETIME = 800; // ms
  const RIPPLE_RADIUS = 120;

  function getParticleCount() {
    // Dynamic based on viewport area:
    // ~75-85 on 1080p desktop, ~50 on tablet, ~35 on mobile
    const area = width * height;
    return Math.min(85, Math.max(35, Math.round(area / 24000)));
  }

  // Two hazes only, and both are faint. The static ground wash lives in CSS
  // (body::before); these exist purely so the backdrop is never completely
  // still, which is what keeps a dark page from looking like a flat panel.
  const hazes = [
    { baseX: 0.22, baseY: 0.28, radius: 340, color: [107, 154, 160], drift: 0.00042, phase: 0 },
    { baseX: 0.78, baseY: 0.66, radius: 300, color: [150, 112, 78], drift: 0.00031, phase: 2.4 }
  ];

  function createParticle(x, y) {
    return {
      x: x !== undefined ? x : Math.random() * width,
      y: y !== undefined ? y : Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      radius: Math.random() * 1.5 + 1.2,
      alpha: Math.random() * 0.42 + 0.38,
      seed: Math.random() * 1000,
      drag: 0.968 + Math.random() * 0.016,
      pull: 0.0018 + Math.random() * 0.0018
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Maintain existing particles smoothly without clearing the field
    const targetCount = getParticleCount();
    while (particles.length < targetCount) {
      particles.push(createParticle());
    }
    if (particles.length > targetCount) {
      particles.length = targetCount;
    }
    for (let i = 0; i < particles.length; i++) {
      if (particles[i].x > width) particles[i].x = Math.random() * width;
      if (particles[i].y > height) particles[i].y = Math.random() * height;
    }
  }

  function initParticles() {
    particles.length = 0;
    const count = getParticleCount();
    for (let i = 0; i < count; i++) {
      particles.push(createParticle());
    }
  }

  /**
   * A smooth divergence-light vector field from three slow sines per axis.
   * Cheap enough to sample per particle per frame, and because the terms are
   * at different frequencies the pattern never visibly repeats.
   */
  function fieldAt(x, y, t) {
    const nx = x * 0.0021;
    const ny = y * 0.0019;
    return {
      fx: Math.sin(ny * 1.7 + t * 0.21) + 0.55 * Math.cos(nx * 2.3 - t * 0.13),
      fy: Math.cos(nx * 1.9 - t * 0.17) + 0.55 * Math.sin(ny * 2.1 + t * 0.11)
    };
  }

  function onScroll() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress = maxScroll > 0 ? window.scrollY / maxScroll : 0;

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
    const accentColor = rootStyle.getPropertyValue('--accent').trim() || '#6B9AA0';
    const accentRgb = hexToRgb(accentColor) || [107, 154, 160];

    ripples.push({
      x, y,
      birth: now,
      life: RIPPLE_LIFETIME,
      maxRadius: RIPPLE_RADIUS,
      color: accentRgb
    });
  }

  function hexToRgb(hex) {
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
  initParticles();
  onScroll();

  let animationFrameId = null;
  let running = false;
  let lastTime = performance.now();

  function render(now) {
    if (!running) return;

    try {
      // Normalised against 60fps so the field moves at the same rate on a 144Hz
      // display as on a 60Hz one, and clamped so a backgrounded tab returning
      // does not advance the simulation by half a minute in one step.
      const dt = Math.max(0.1, Math.min(Number.isFinite(now - lastTime) ? (now - lastTime) / 16.667 : 1, 2.5));
      lastTime = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      // Snappy, immediate mouse tracking with smooth responsiveness (no lag)
      mouse.x += (mouse.targetX - mouse.x) * Math.min(1, 0.22 * dt);
      mouse.y += (mouse.targetY - mouse.y) * Math.min(1, 0.22 * dt);

      scrollEnergy *= Math.pow(0.965, dt);

      const isLight = document.documentElement.getAttribute('data-theme') === 'light';

      // ---- Moving hazes -----------------------------------------------------
      hazes.forEach((haze, index) => {
        haze.phase += haze.drift * dt * (1 + scrollEnergy * 1.4);

        const scrollShiftY = (scrollProgress * 2 - 1) * 150 * (index % 2 === 0 ? 1 : -1);
        const x = haze.baseX * width + Math.cos(haze.phase * 6.2) * 55;
        const y = haze.baseY * height + Math.sin(haze.phase * 4.4) * 48 + scrollShiftY;
        const r = Math.max(10, haze.radius + Math.sin(haze.phase * 9.1) * 40);

        const [cr, cg, cb] = haze.color;
        const peak = isLight ? 0.05 : 0.085;

        const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${peak})`);
        gradient.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${peak * 0.32})`);
        gradient.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });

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

      // ---- Particle field ---------------------------------------------------
      const dotColor = isLight ? '45, 95, 102' : '168, 212, 216';
      const lineColor = isLight ? '55, 105, 112' : '155, 192, 196';
      const speedScale = 1 + scrollEnergy * 2.2;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Sanity recovery if any numerical corruption ever occurred
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx) || !Number.isFinite(p.vy)) {
          p.x = Math.random() * width;
          p.y = Math.random() * height;
          p.vx = (Math.random() - 0.5) * 0.22;
          p.vy = (Math.random() - 0.5) * 0.22;
        }

        const { fx, fy } = fieldAt(p.x + p.seed, p.y - p.seed, t);
        p.vx += fx * p.pull * dt * speedScale;
        p.vy += fy * p.pull * dt * speedScale;

        let interactiveGlow = 0;

        // Immediate, smooth mouse interaction
        if (mouse.active) {
          const mdx = p.x - mouse.x;
          const mdy = p.y - mouse.y;
          const d2 = mdx * mdx + mdy * mdy;
          const maxRadius2 = 30000; // ~173px radius
          if (d2 < maxRadius2 && d2 > 1) {
            const push = 34 / (d2 + 650);
            p.vx += mdx * push * dt;
            p.vy += mdy * push * dt;
            interactiveGlow = Math.max(0, 1 - Math.sqrt(d2) / 173) * 0.4;
          }

          // Draw interactive connection line between mouse and particle
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < MOUSE_CONNECT_DIST) {
            const km = 1 - mDist / MOUSE_CONNECT_DIST;
            const mLineAlpha = km * km * (isLight ? 0.24 : 0.32);
            ctx.strokeStyle = `rgba(${lineColor}, ${mLineAlpha.toFixed(3)})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        }
        
        // Ambient ripple interaction: subtle wave impulse without clumping
        for (const ripple of ripples) {
          const age = Math.max(0, now - ripple.birth);
          const progress = Math.max(0, Math.min(1, age / ripple.life));
          if (progress >= 1) continue;

          const rdx = p.x - ripple.x;
          const rdy = p.y - ripple.y;
          const rDist = Math.hypot(rdx, rdy);
          const currentRadius = ripple.maxRadius * Math.sin(progress * Math.PI * 0.5);
          const waveDist = Math.abs(rDist - currentRadius);

          if (waveDist < 35 && rDist > 1) {
            const force = (1 - waveDist / 35) * (1 - progress) * 0.045;
            p.vx += (rdx / rDist) * force * dt;
            p.vy += (rdy / rDist) * force * dt;
            interactiveGlow = Math.max(interactiveGlow, (1 - progress) * 0.35);
          }
        }

        // Clamp velocity so particles never get flung at excessive speeds
        const MAX_SPEED = 3.5;
        if (Math.abs(p.vx) > MAX_SPEED) p.vx = Math.sign(p.vx) * MAX_SPEED;
        if (Math.abs(p.vy) > MAX_SPEED) p.vy = Math.sign(p.vy) * MAX_SPEED;

        p.vx *= Math.pow(p.drag, dt);
        p.vy *= Math.pow(p.drag, dt);

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Wrap with a margin so a particle never pops into existence exactly on
        // the edge where the eye is most likely to catch it.
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        // Visible, crisp dot with interactive hover brightening
        const baseAlpha = p.alpha * (isLight ? 0.62 : 0.78);
        const finalAlpha = Math.min(1, baseAlpha + interactiveGlow);
        const drawRadius = interactiveGlow > 0.05 ? p.radius * (1 + interactiveGlow * 0.4) : p.radius;

        ctx.fillStyle = `rgba(${dotColor}, ${finalAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, drawRadius), 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.hypot(dx, dy);

          if (dist < CONNECT_DISTANCE) {
            // Clear, elegant geometric web connections
            const k = 1 - dist / CONNECT_DISTANCE;
            const alpha = k * (isLight ? 0.16 : 0.24);
            ctx.strokeStyle = `rgba(${lineColor}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }
    } catch (err) {
      console.error('Background render error:', err);
    } finally {
      if (running) {
        animationFrameId = requestAnimationFrame(render);
      }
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
    else start();
  });

  if (prefersReduced) {
    // One static frame: the hazes and the field are still drawn, they just
    // never move.
    lastTime = performance.now();
    render(lastTime);
    stop();
  } else {
    start();
  }

  return stop;
}
