/**
 * 3D Prism Projects Deck
 * Four project cards mounted onto the four vertical faces of a 3D 4-sided prism.
 * The prism structure genuinely exists in 3D coordinate space, with invisible surfaces.
 * Rotating around the vertical Y-axis brings each face smoothly into direct view.
 * Adjacent faces are visible in 3D perspective and can be clicked to rotate.
 * Synchronized with the 4-item navigation list on the left and standard deck controls.
 */

const DRAG_THRESHOLD = 45; // px of horizontal travel before release advances
const PITCH_X = -2.5; // subtle tilt-down angle in degrees for realistic 3D depth

let track = null;
let viewport = null;
let slides = [];
let topicItems = [];
let dots = [];
let prevBtn = null;
let nextBtn = null;
let counter = null;
let index = 0;
let currentRotationY = 0;

/**
 * Calculates the shortest angular distance from currentRotationY to target index.
 * Prevents awkward rewinding when wrapping between index 3 and 0.
 */
function getShortestAngle(currentAngle, targetIdx) {
  const targetBase = -targetIdx * 90;
  let diff = (targetBase - currentAngle) % 360;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return currentAngle + diff;
}

function render(animate = true) {
  if (!slides.length || !track) return;

  const total = slides.length;
  const isMobile = window.innerWidth <= 768;
  const isSmallMobile = window.innerWidth <= 480;
  const isTablet = window.innerWidth <= 992;

  const shiftX = isSmallMobile ? 115 : (isMobile ? 135 : (isTablet ? 210 : 250));
  const rotY = isSmallMobile ? 48 : (isMobile ? 44 : (isTablet ? 45 : 48));
  const scaleAdj = isSmallMobile ? 0.65 : (isMobile ? 0.70 : (isTablet ? 0.70 : 0.72));
  const zOffset = isSmallMobile ? -75 : (isMobile ? -65 : (isTablet ? -90 : -110));
  const activeZ = isMobile ? 0 : 15;

  // Rotate the central 3D prism wireframe structure
  currentRotationY = getShortestAngle(currentRotationY, index);
  const mesh = document.getElementById('pyramid-mesh');
  if (mesh) {
    if (!animate) {
      mesh.style.transition = 'none';
    } else {
      mesh.style.transition = 'transform 0.75s cubic-bezier(0.2, 0.85, 0.3, 1.02)';
    }
    mesh.style.transform = `rotateY(${currentRotationY.toFixed(2)}deg)`;
    if (!animate) {
      void mesh.offsetWidth;
      mesh.style.transition = '';
    }
  }
  track.style.transform = `rotateX(${PITCH_X}deg)`;

  // Update cards in 3D perspective space
  slides.forEach((slide, i) => {
    const diff = (i - index + total) % total;
    const isActive = diff === 0;
    const isNext = diff === 1;
    const isPrev = diff === total - 1;

    slide.setAttribute('data-active', String(isActive));
    slide.setAttribute('data-adjacent', String(isNext || isPrev));
    slide.setAttribute('aria-hidden', String(!isActive));

    if (!animate) {
      slide.style.transition = 'none';
    } else {
      slide.style.transition = 'transform 0.75s cubic-bezier(0.2, 0.85, 0.3, 1.02), opacity 0.55s cubic-bezier(0.2, 0.85, 0.3, 1), filter 0.55s cubic-bezier(0.2, 0.85, 0.3, 1)';
    }

    if (isActive) {
      slide.removeAttribute('inert');
      slide.querySelectorAll('a, button').forEach(el => el.tabIndex = 0);
      slide.style.transform = `translate3d(0, 0, ${activeZ}px) rotateY(var(--tilt-y, 0deg)) rotateX(var(--tilt-x, 0deg)) scale(1)`;
      slide.style.opacity = '1';
      slide.style.zIndex = '10';
      slide.style.filter = 'none';
      slide.style.cursor = 'default';
    } else if (isNext) {
      slide.removeAttribute('inert');
      slide.querySelectorAll('a, button').forEach(el => el.tabIndex = -1);
      slide.style.transform = `translate3d(${shiftX}px, 0, ${zOffset}px) rotateY(-${rotY}deg) scale(${scaleAdj})`;
      slide.style.opacity = isMobile ? '0.35' : '0.55';
      slide.style.zIndex = '5';
      slide.style.filter = 'brightness(0.85) saturate(0.9)';
      slide.style.cursor = 'pointer';
      slide.style.removeProperty('--tilt-x');
      slide.style.removeProperty('--tilt-y');
    } else if (isPrev) {
      slide.removeAttribute('inert');
      slide.querySelectorAll('a, button').forEach(el => el.tabIndex = -1);
      slide.style.transform = `translate3d(-${shiftX}px, 0, ${zOffset}px) rotateY(${rotY}deg) scale(${scaleAdj})`;
      slide.style.opacity = isMobile ? '0.35' : '0.55';
      slide.style.zIndex = '5';
      slide.style.filter = 'brightness(0.85) saturate(0.9)';
      slide.style.cursor = 'pointer';
      slide.style.removeProperty('--tilt-x');
      slide.style.removeProperty('--tilt-y');
    } else {
      slide.setAttribute('inert', '');
      slide.querySelectorAll('a, button').forEach(el => el.tabIndex = -1);
      slide.style.transform = `translate3d(0, 0, -320px) rotateY(180deg) scale(0.48)`;
      slide.style.opacity = '0.04';
      slide.style.zIndex = '1';
      slide.style.filter = 'blur(1px)';
      slide.style.cursor = 'default';
      slide.style.removeProperty('--tilt-x');
      slide.style.removeProperty('--tilt-y');
    }

    if (!animate) {
      void slide.offsetWidth;
      slide.style.transition = '';
    }
  });

  // Synchronize 4-item navigation list
  topicItems.forEach((btn, i) => {
    const isActive = i === index;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
    btn.tabIndex = isActive ? 0 : -1;
  });

  // Synchronize dots
  dots.forEach((dot, i) => {
    dot.setAttribute('aria-selected', String(i === index));
    dot.tabIndex = i === index ? 0 : -1;
  });

  // Synchronize arrows
  if (prevBtn) prevBtn.disabled = index === 0;
  if (nextBtn) nextBtn.disabled = index === slides.length - 1;

  // Synchronize counter
  if (counter) {
    const pad = (n) => String(n).padStart(2, '0');
    counter.innerHTML = `${pad(index + 1)} <i>/</i> ${pad(slides.length)}`;
  }
}

let tiltController = null;
let isTransitioning = false;
let transitionTimer = null;

function setTransitioning(duration = 750) {
  isTransitioning = true;
  if (transitionTimer) clearTimeout(transitionTimer);
  transitionTimer = setTimeout(() => {
    isTransitioning = false;
    if (tiltController) tiltController.onTransitionEnd();
  }, duration);
}

export function goToProject(i, animate = true) {
  const clamped = Math.max(0, Math.min(i, slides.length - 1));
  if (clamped === index && animate) {
    render(true);
    return;
  }
  if (tiltController) tiltController.reset(true);
  index = clamped;
  if (animate) {
    setTransitioning(750);
  } else {
    isTransitioning = false;
  }
  render(animate);
}

function buildDots(container) {
  container.innerHTML = '';
  dots = slides.map((slide, i) => {
    const title = slide.querySelector('.project-title');
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'deck-dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', title ? title.textContent.trim() : `Proje ${i + 1}`);
    const titleKey = title && title.getAttribute('data-i18n');
    if (titleKey) dot.setAttribute('data-i18n-aria', titleKey);
    dot.addEventListener('click', () => goToProject(i));
    container.appendChild(dot);
    return dot;
  });
}

/** Pointer drag with real-time 3D prism rotation */
function initDrag() {
  if (!viewport || !track) return;

  let startX = 0;
  let startY = 0;
  let delta = 0;
  let dragging = false;
  let decided = false;
  let pointerId = null;

  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('a, button')) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    delta = 0;
    dragging = true;
    decided = false;
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pointerId) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!decided) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        dragging = false;
        return;
      }
      decided = true;
      if (tiltController) tiltController.reset(true);
      viewport.setPointerCapture(pointerId);
      track.classList.add('is-dragging');
    }

    e.preventDefault();
    const atEdge = (dx > 0 && index === 0) || (dx < 0 && index === slides.length - 1);
    delta = atEdge ? dx * 0.35 : dx;

    // Real-time drag: update active card position and subtle mesh yaw
    const dragYaw = (delta / 4);
    const mesh = document.getElementById('pyramid-mesh');
    if (mesh) {
      mesh.style.transform = `rotateY(${(currentRotationY + dragYaw).toFixed(2)}deg)`;
    }

    const activeSlide = slides[index];
    if (activeSlide) {
      const activeZ = window.innerWidth <= 768 ? 0 : 15;
      activeSlide.style.transform = `translate3d(${delta * 0.8}px, 0, ${activeZ}px) rotateY(${(-delta * 0.08).toFixed(2)}deg) scale(1)`;
    }
  });

  function endDrag(e) {
    if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
    dragging = false;

    if (!decided) {
      pointerId = null;
      return;
    }

    if (viewport.hasPointerCapture(pointerId)) {
      viewport.releasePointerCapture(pointerId);
    }
    pointerId = null;
    track.classList.remove('is-dragging');

    if (delta <= -DRAG_THRESHOLD) {
      goToProject(index + 1);
    } else if (delta >= DRAG_THRESHOLD) {
      goToProject(index - 1);
    } else {
      setTransitioning(750);
      render(true);
    }
    delta = 0;
  }

  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
}

/** Mouse wheel interaction over the 3D prism stage */
function initWheel() {
  if (!viewport) return;

  let lastWheelTime = 0;
  viewport.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < 15) return;
    const now = performance.now();
    if (now - lastWheelTime < 320) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (e.deltaY > 0) {
      // Wheel down -> advance project
      if (index < slides.length - 1) {
        e.preventDefault();
        e.stopPropagation();
        lastWheelTime = now;
        goToProject(index + 1);
      }
      // If at last project, do not preventDefault: let page transition to next section
    } else if (e.deltaY < 0) {
      // Wheel up -> previous project
      if (index > 0) {
        e.preventDefault();
        e.stopPropagation();
        lastWheelTime = now;
        goToProject(index - 1);
      }
      // If at first project, do not preventDefault: let page transition to prev section
    }
  }, { passive: false });
}

/** True when the projects section is visible in screen viewport */
function deckIsOnScreen() {
  const section = document.getElementById('projects');
  if (!section) return false;
  const rect = section.getBoundingClientRect();
  return rect.top < window.innerHeight * 0.6 && rect.bottom > window.innerHeight * 0.4;
}

/**
 * Real-time 3D interactive tilt on the active card with dynamic specular glare
 * Uses CSS custom properties (--tilt-x, --tilt-y, --mouse-x, --mouse-y)
 * so it never conflicts with the pyramid face transforms.
 */
function initTilt() {
  const prefersReducedTilt = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (prefersReducedTilt || !hasFinePointer) return null;

  const MAX_TILT = 2.4; // degrees
  let targetRotX = 0;
  let targetRotY = 0;
  let currentRotX = 0;
  let currentRotY = 0;
  let isHovering = false;
  let animFrame = null;
  let lastFrame = performance.now();
  let cardRect = null;

  function renderRealtimeTilt(now) {
    const dt = Math.min((now - lastFrame) / 16.667, 2.5);
    lastFrame = now;

    const activeSlide = slides[index];
    if (!activeSlide || activeSlide.getAttribute('data-active') !== 'true' || isTransitioning || track.classList.contains('is-dragging')) {
      animFrame = null;
      return;
    }

    const factor = isHovering ? Math.min(1, 0.32 * dt) : Math.min(1, 0.18 * dt);
    currentRotX += (targetRotX - currentRotX) * factor;
    currentRotY += (targetRotY - currentRotY) * factor;

    activeSlide.style.setProperty('--tilt-x', `${currentRotX.toFixed(2)}deg`);
    activeSlide.style.setProperty('--tilt-y', `${currentRotY.toFixed(2)}deg`);

    const atRest = !isHovering &&
      Math.abs(currentRotX) < 0.02 &&
      Math.abs(currentRotY) < 0.02;

    if (!atRest) {
      animFrame = requestAnimationFrame(renderRealtimeTilt);
    } else {
      activeSlide.style.removeProperty('--tilt-x');
      activeSlide.style.removeProperty('--tilt-y');
      animFrame = null;
    }
  }

  function ensureFrame() {
    if (animFrame === null) {
      lastFrame = performance.now();
      animFrame = requestAnimationFrame(renderRealtimeTilt);
    }
  }

  function reset(immediate = false) {
    isHovering = false;
    targetRotX = 0;
    targetRotY = 0;
    cardRect = null;

    if (immediate) {
      if (animFrame !== null) {
        cancelAnimationFrame(animFrame);
        animFrame = null;
      }
      currentRotX = 0;
      currentRotY = 0;
      const activeSlide = slides[index];
      if (activeSlide) {
        activeSlide.style.removeProperty('--tilt-x');
        activeSlide.style.removeProperty('--tilt-y');
        activeSlide.style.removeProperty('--mouse-x');
        activeSlide.style.removeProperty('--mouse-y');
      }
    } else {
      ensureFrame();
    }
  }

  function onTransitionEnd() {
    cardRect = null;
    const activeSlide = slides[index];
    if (activeSlide && activeSlide.matches(':hover') && !track.classList.contains('is-dragging')) {
      isHovering = true;
      updateRect(activeSlide);
      ensureFrame();
    }
  }

  function updateRect(slide) {
    if (slide) {
      cardRect = slide.getBoundingClientRect();
    }
  }

  slides.forEach((slide, i) => {
    slide.addEventListener('mouseenter', () => {
      if (i !== index || isTransitioning || track.classList.contains('is-dragging')) return;
      isHovering = true;
      updateRect(slide);
      ensureFrame();
    });

    slide.addEventListener('mousemove', (e) => {
      if (i !== index || isTransitioning || track.classList.contains('is-dragging')) return;
      if (!cardRect) updateRect(slide);
      if (!cardRect || cardRect.width === 0 || cardRect.height === 0) return;

      const relX = e.clientX - cardRect.left;
      const relY = e.clientY - cardRect.top;

      const pctX = Math.max(0, Math.min(100, (relX / cardRect.width) * 100));
      const pctY = Math.max(0, Math.min(100, (relY / cardRect.height) * 100));
      slide.style.setProperty('--mouse-x', `${pctX.toFixed(1)}%`);
      slide.style.setProperty('--mouse-y', `${pctY.toFixed(1)}%`);

      const normX = (relX - cardRect.width / 2) / (cardRect.width / 2);
      const normY = (relY - cardRect.height / 2) / (cardRect.height / 2);
      targetRotY = Math.max(-MAX_TILT, Math.min(MAX_TILT, normX * MAX_TILT));
      targetRotX = Math.max(-MAX_TILT, Math.min(MAX_TILT, -normY * MAX_TILT));

      isHovering = true;
      ensureFrame();
    }, { passive: true });

    slide.addEventListener('mouseleave', () => {
      if (i !== index) return;
      reset(false);
    });
  });

  window.addEventListener('blur', () => reset(true));
  window.addEventListener('resize', () => {
    cardRect = null;
    reset(true);
  });
  window.addEventListener('scroll', () => {
    cardRect = null;
  }, { passive: true });

  return {
    reset,
    onTransitionEnd
  };
}

export function initProjectsDeck() {
  track = document.getElementById('projects-track');
  viewport = document.getElementById('projects-viewport');
  if (!track || !viewport) return;

  slides = Array.from(track.querySelectorAll('.project-slide'));
  if (slides.length === 0) return;

  prevBtn = document.getElementById('deck-prev');
  nextBtn = document.getElementById('deck-next');
  counter = document.getElementById('deck-counter');

  // Bind 4-item project list buttons
  topicItems = Array.from(document.querySelectorAll('.project-topic-item'));
  topicItems.forEach((item, i) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      goToProject(i);
    });
  });

  // Clicking an adjacent visible face smoothly rotates to it
  slides.forEach((slide, i) => {
    slide.addEventListener('click', (e) => {
      if (i !== index) {
        e.preventDefault();
        goToProject(i);
      }
    });
  });

  const dotsHost = document.getElementById('deck-dots');
  if (dotsHost) buildDots(dotsHost);

  if (prevBtn) prevBtn.addEventListener('click', () => goToProject(index - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goToProject(index + 1));

  initDrag();
  initWheel();
  tiltController = initTilt();

  // Left/right arrow keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;

    // Ignore when typing in form controls or editable elements
    const active = document.activeElement;
    if (active && (['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName) || active.isContentEditable)) return;
    if (e.target && typeof e.target.closest === 'function' && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;

    const cvModal = document.getElementById('cv-modal');
    if (cvModal && cvModal.classList.contains('active')) return;
    const skillModal = document.getElementById('skill-modal-overlay');
    if (skillModal && skillModal.classList.contains('active')) return;
    if (!deckIsOnScreen()) return;

    e.preventDefault();
    goToProject(index + (e.key === 'ArrowRight' ? 1 : -1));
  });

  // Responsive re-centring
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => render(false)).observe(viewport);
  } else {
    let resizeFrame = null;
    window.addEventListener('resize', () => {
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => render(false));
    });
  }

  render(false);

  document.addEventListener('languageChanged', () => {
    if (dotsHost) buildDots(dotsHost);
    render(false);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => render(false));
  }
}
