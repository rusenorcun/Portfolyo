/**
 * Navigation Handler
 * - Sticky Desktop Right Bar with Progressive Disclosure & Fluid Sliding Indicator (Akış Efekti)
 * - Mobile bottom floating pill menu
 * - Fast, non-blocking section transitions (rapid successive scrolling supported)
 * - 3D Card-Stacking Overlap Effect:
 *   When scrolling to the next section, the previous section smoothly remains underneath,
 *   sinking back with subtle 3D perspective scale and dimming, while the incoming
 *   section slides up as an elevated sheet with backdrop blur and top shadow over it.
 * - Persistent section detection across page reloads via sessionStorage (keeps clean URL without hash extensions like #hero)
 */

// Smooth, snappy cubic-bezier(0.22, 1.0, 0.36, 1.0) solver with Newton-Raphson
function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  function sampleCurveX(t) {
    return ((ax * t + bx) * t + cx) * t;
  }

  function sampleCurveY(t) {
    return ((ay * t + by) * t + cy) * t;
  }

  function sampleCurveDerivativeX(t) {
    return (3 * ax * t + 2 * bx) * t + cx;
  }

  function solveCurveX(x) {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const currentX = sampleCurveX(t) - x;
      if (Math.abs(currentX) < 1e-6) return t;
      const d2 = sampleCurveDerivativeX(t);
      if (Math.abs(d2) < 1e-6) break;
      t -= currentX / d2;
    }
    return t;
  }

  return function (x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return sampleCurveY(solveCurveX(x));
  };
}

const customEasing = cubicBezier(0.22, 1.0, 0.36, 1.0);

export const SECTION_IDS = ['hero', 'projects', 'contact'];
let currentIndex = 0;
let isAnimating = false;
let scrollAnimFrameId = null;
let lastWheelTime = 0;
const WHEEL_DEBOUNCE = 160; // ms: fast responsive interval for rapid successive wheel flicks

const STORAGE_KEY = 'portfolio_active_section';

export function getSavedSection() {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch (e) {
    return null;
  }
}

export function saveActiveSection(sectionId) {
  try {
    sessionStorage.setItem(STORAGE_KEY, sectionId);
  } catch (e) {
    // Storage might be unavailable in restricted contexts
  }
}

export function cleanUrlHash() {
  if (window.location.hash) {
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch (e) {
      // Ignore
    }
  }
}

/**
 * Calculates absolute document top coordinate ignoring CSS transforms
 */
export function getElementDocumentTop(el) {
  if (!el) return 0;
  let top = 0;
  let curr = el;
  while (curr) {
    top += curr.offsetTop;
    curr = curr.offsetParent;
  }
  return top;
}

// Detect active section index based on URL hash (if directly supplied), saved session state, or actual scroll offset
export function detectCurrentSectionIndex(useSavedState = false) {
  if (useSavedState) {
    // 1. URL hash takes priority if explicitly supplied (e.g. initial direct link)
    if (window.location.hash) {
      const hash = window.location.hash.replace('#', '');
      const hashIndex = SECTION_IDS.indexOf(hash);
      if (hashIndex !== -1) {
        return hashIndex;
      }
    }

    // 2. Saved session section persists across page reloads without showing hash in URL
    const saved = getSavedSection();
    if (saved) {
      const savedIndex = SECTION_IDS.indexOf(saved);
      if (savedIndex !== -1) {
        return savedIndex;
      }
    }
  }

  const currentScrollY = window.pageYOffset || document.documentElement.scrollTop;
  const isMobile = window.innerWidth <= 768;
  const focusLine = currentScrollY + (isMobile ? window.innerHeight * 0.35 : window.innerHeight * 0.28);

  let closestIndex = 0;
  let minDifference = Infinity;

  SECTION_IDS.forEach((id, index) => {
    const el = document.getElementById(id);
    if (el) {
      const top = getElementDocumentTop(el);
      const height = el.offsetHeight;
      if (focusLine >= top && focusLine <= top + height) {
        closestIndex = index;
        minDifference = -1;
      } else if (minDifference !== -1) {
        const difference = Math.abs(top - focusLine);
        if (difference < minDifference) {
          minDifference = difference;
          closestIndex = index;
        }
      }
    }
  });

  return closestIndex;
}

export function updateNavIndicator(index) {
  const nav = document.getElementById('sticky-nav');
  const indicator = document.getElementById('nav-indicator');
  const items = document.querySelectorAll('.nav-item');
  // Map compact SECTION_IDS indices (['hero','projects','contact']) onto the 5 visual nav icons:
  // 0: hero, 1: projects (desk 1), 2: skills (desk 2), 3: about (desk 3), 4: contact
  let visualIndex = index;
  if (items.length === 5 && SECTION_IDS.length === 3) {
    if (index === 0) visualIndex = 0;
    else if (index === 1) visualIndex = (window.__win11Desktop && window.__win11Desktop.getActiveDesk) ? window.__win11Desktop.getActiveDesk() : 1;
    else if (index === 2) visualIndex = 4;
  }
  if (!nav || !indicator || !items[visualIndex]) return;

  const targetItem = items[visualIndex];
  const isMobile = window.innerWidth <= 768;

  if (isMobile) {
    const leftOffset = targetItem.offsetLeft;
    indicator.style.transform = `translateX(${leftOffset}px)`;
  } else {
    const topOffset = targetItem.offsetTop;
    indicator.style.transform = `translateY(${topOffset}px)`;
  }

  items.forEach((item, i) => {
    if (i === visualIndex) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

/**
 * 3D Parallax Stacking Transition:
 * As the user scrolls to the next section, the previous section stays underneath,
 * counter-translating with 70% parallax retention, scaling to 0.95 and gently dimming,
 * while the next section rises smoothly over it with elevation shadow.
 * All sections remain 100% visible and robust without DOM breakage.
 */
/**
 * Departure curve for the outgoing section: slow to let go, then quick to
 * clear, then settling. Not the same shape as the incoming motion - a
 * transition where both halves share one curve always looks like a crossfade
 * rather than like one thing passing behind another.
 */
function departureCurve(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c) * (0.82 + 0.18 * c);
}

export function updateStackingEffect() {
  if (window.innerWidth <= 768) {
    SECTION_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.style.transform = '';
        el.style.opacity = '';
        el.style.visibility = '';
        el.style.pointerEvents = '';
        el.style.transformOrigin = '';
        el.style.willChange = 'auto';
      }
    });
    return;
  }

  const scrollY = window.pageYOffset || document.documentElement.scrollTop;
  const vh = window.innerHeight;

  SECTION_IDS.forEach((id, index) => {
    const el = document.getElementById(id);
    if (!el) return;

    const nextId = SECTION_IDS[index + 1];
    if (nextId) {
      const nextEl = document.getElementById(nextId);
      if (nextEl) {
        const elTop = getElementDocumentTop(el);
        const nextTop = getElementDocumentTop(nextEl);
        const range = nextTop - elTop;

        if (range > 0) {
          const isLight = document.documentElement.getAttribute('data-theme') === 'light';
          const REST_OPACITY = isLight ? 0.025 : 0.06;

          if (scrollY >= elTop && scrollY < nextTop) {
            // Transition in progress between section index and index + 1
            const linear = (scrollY - elTop) / range; // 0 to 1

            if (linear <= 0.002) {
              el.style.transform = '';
              el.style.opacity = '';
              el.style.visibility = '';
              el.style.transformOrigin = '';
              el.style.pointerEvents = '';
              el.style.willChange = 'auto';
              return;
            }

            // Shaped departure curve for clean unpinning
            const progress = departureCurve(linear);

            // Parallax counter-translation: previous section stays underneath
            const translateY = progress * (vh * 0.62);
            const scale = 1 - 0.035 * progress;
            // Smoothly transitions from 1.0 down to REST_OPACITY
            const opacity = 1 - (1 - REST_OPACITY) * Math.pow(linear, 0.72);

            el.style.transform = `translateY(${translateY.toFixed(1)}px) scale(${scale.toFixed(4)})`;
            el.style.opacity = opacity.toFixed(3);
            el.style.visibility = 'visible';
            el.style.transformOrigin = 'center 32%';
            el.style.pointerEvents = progress > 0.4 ? 'none' : '';
            el.style.willChange = 'transform, opacity';
            return;
          } else if (scrollY >= nextTop) {
            // Behind the page that was entered (nextEl).
            const nextNextId = SECTION_IDS[index + 2];
            const nextNextEl = nextNextId ? document.getElementById(nextNextId) : null;

            if (nextNextEl) {
              const nextNextTop = getElementDocumentTop(nextNextEl);
              const nextRange = nextNextTop - nextTop;

              if (nextRange > 0 && scrollY < nextNextTop) {
                // Active page is nextEl (or in transition towards nextNextEl).
                const subLinear = Math.max(0, Math.min(1, (scrollY - nextTop) / nextRange));
                const subOpacity = REST_OPACITY * (1 - Math.pow(subLinear, 0.75));

                if (subOpacity > 0.005) {
                  el.style.transform = `translateY(${(vh * 0.62).toFixed(1)}px) scale(0.965)`;
                  el.style.opacity = subOpacity.toFixed(3);
                  el.style.visibility = 'visible';
                  el.style.transformOrigin = 'center 32%';
                  el.style.pointerEvents = 'none';
                  el.style.willChange = 'auto';
                  return;
                }
              }
            } else {
              // nextEl is the last section (Contact). Section remains subtly visible under it as ambient depth.
              el.style.transform = `translateY(${(vh * 0.62).toFixed(1)}px) scale(0.965)`;
              el.style.opacity = REST_OPACITY.toFixed(3);
              el.style.visibility = 'visible';
              el.style.transformOrigin = 'center 32%';
              el.style.pointerEvents = 'none';
              el.style.willChange = 'auto';
              return;
            }

            // More than 1 section behind: hide to avoid multi-layer clutter
            el.style.transform = `translateY(${(vh * 0.62).toFixed(1)}px) scale(0.965)`;
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
            el.style.transformOrigin = 'center 32%';
            el.style.pointerEvents = 'none';
            el.style.willChange = 'auto';
            return;
          }
        }
      }
    }

    // Default rest state (foreground / active / upcoming)
    el.style.transform = '';
    el.style.opacity = '';
    el.style.visibility = '';
    el.style.transformOrigin = '';
    el.style.pointerEvents = '';
    el.style.willChange = 'auto';
  });
}

export function smoothScrollToTarget(targetY, duration = 360, onComplete = null) {
  if (scrollAnimFrameId) {
    cancelAnimationFrame(scrollAnimFrameId);
  }

  const startY = window.pageYOffset || document.documentElement.scrollTop;
  const distance = targetY - startY;

  if (Math.abs(distance) < 2) {
    window.scrollTo(0, targetY);
    updateStackingEffect();
    if (onComplete) onComplete();
    return;
  }

  const startTime = performance.now();

  function step(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = customEasing(progress);

    window.scrollTo(0, startY + distance * easedProgress);
    updateStackingEffect();

    if (progress < 1) {
      scrollAnimFrameId = requestAnimationFrame(step);
    } else {
      window.scrollTo(0, targetY);
      updateStackingEffect();
      if (onComplete) onComplete();
    }
  }

  scrollAnimFrameId = requestAnimationFrame(step);
}

export function goToSection(targetIndex) {
  if (targetIndex < 0 || targetIndex >= SECTION_IDS.length) return;

  currentIndex = targetIndex;
  isAnimating = true;

  // Instantly glide nav indicator (fluid flow effect)
  updateNavIndicator(currentIndex);

  // Persist active section in session storage and keep address bar clean
  saveActiveSection(SECTION_IDS[currentIndex]);
  cleanUrlHash();
  document.dispatchEvent(new CustomEvent('sectionChanged', { detail: { id: SECTION_IDS[currentIndex] } }));

  const targetEl = document.getElementById(SECTION_IDS[currentIndex]);
  if (!targetEl) {
    isAnimating = false;
    return;
  }

  const targetY = targetIndex === 0 ? 0 : getElementDocumentTop(targetEl);

  smoothScrollToTarget(targetY, 360, () => {
    isAnimating = false;
    updateStackingEffect();
  });
}

export function initNavigation() {
  if (typeof history !== 'undefined' && 'scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  const navItems = document.querySelectorAll('.nav-item');

  // 1. Initial State Detection on Page Load / Refresh
  function syncToCurrentSection(instant = true) {
    const detectedIdx = detectCurrentSectionIndex(true);
    currentIndex = detectedIdx;

    const targetEl = document.getElementById(SECTION_IDS[currentIndex]);
    if (targetEl && instant) {
      window.scrollTo({
        top: currentIndex === 0 ? 0 : getElementDocumentTop(targetEl),
        behavior: 'instant'
      });
    }

    updateNavIndicator(currentIndex);
    updateStackingEffect();
    saveActiveSection(SECTION_IDS[currentIndex]);
    cleanUrlHash();
    document.dispatchEvent(new CustomEvent('sectionChanged', { detail: { id: SECTION_IDS[currentIndex] } }));
  }

  syncToCurrentSection(true);

  setTimeout(() => {
    syncToCurrentSection(true);
  }, 100);

  window.addEventListener('load', () => {
    syncToCurrentSection(true);
  });

  window.addEventListener('resize', () => {
    updateNavIndicator(currentIndex);
    updateStackingEffect();
  });

  // 2. Click Navigation on Navbar Items (mapped by data-target so all 5 icons work with 3 sections + 3 Win11 desktops)
  navItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const target = item.getAttribute('data-target');
      if (target === 'hero') {
        goToSection(0);
      } else if (target === 'projects') {
        if (window.__win11Desktop) window.__win11Desktop.switchDesk(1);
        goToSection(1);
        updateNavIndicator(1);
      } else if (target === 'skills') {
        if (window.__win11Desktop) window.__win11Desktop.switchDesk(2);
        goToSection(1);
        updateNavIndicator(1);
      } else if (target === 'about') {
        if (window.__win11Desktop) window.__win11Desktop.switchDesk(3);
        goToSection(1);
        updateNavIndicator(1);
      } else if (target === 'contact') {
        goToSection(2);
      }
    });
    const link = item.querySelector('a');
    if (link) {
      link.addEventListener('click', (e) => {
        e.preventDefault();
      });
    }
  });

  // Always keep sticky nav indicator synced when Win11 virtual desktop switches
  // (via Task View, Start Menu Settings, scroll, or nav click)
  document.addEventListener('win11DeskChanged', () => {
    if (SECTION_IDS[currentIndex] === 'projects') {
      updateNavIndicator(1);
    }
  });

  // 3. CTA and In-Page Anchor Links Smooth Transition
  const ctaLinks = document.querySelectorAll('a[href^="#"]');
  ctaLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (link.classList.contains('nav-link')) return;
      const href = link.getAttribute('href');
      if (!href) return;
      const targetId = href.substring(1);
      const targetIndex = SECTION_IDS.indexOf(targetId);
      if (targetIndex !== -1) {
        goToSection(targetIndex);
      }
    });
  });

  // Helper to check if any modal dialog is currently active
  function isModalOpen() {
    const cvModal = document.getElementById('cv-modal');
    if (cvModal && cvModal.classList.contains('active')) return true;
    const skillModal = document.getElementById('skill-modal-overlay');
    if (skillModal && skillModal.classList.contains('active')) return true;
    const pacModal = document.getElementById('pacman-modal');
    if (pacModal && pacModal.classList.contains('active')) return true;
    const scoreModal = document.getElementById('scoreboard-modal');
    if (scoreModal && scoreModal.classList.contains('active')) return true;
    return false;
  }

  // Helper to check if an element is an interactive control or form input
  function isInteractiveElement(el) {
    if (!el) return false;
    const tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tag)) return true;
    if (el.isContentEditable) return true;
    if (typeof el.closest === 'function') {
      return Boolean(el.closest('input, textarea, select, button, a, [role="button"], [role="tab"], [contenteditable="true"], [contenteditable=""]'));
    }
    return false;
  }

  // 4. Section-by-Section Fast Wheel Scroll (Non-blocking: supports rapid successive flicks)
  window.addEventListener('wheel', (e) => {
    // If CV modal or skill modal is open, let the user scroll the modal naturally
    if (isModalOpen()) {
      return;
    }

    // If mouse is over the interactive Win11 laptop screen, keep scrolling inside the laptop ONLY
    if (e.target && typeof e.target.closest === 'function' && e.target.closest('#win11-screen')) {
      return;
    }

    // Also allow fullscreen Win11 desktop to own scrolling completely
    if (document.body.classList.contains('win11-fullscreen-active')) {
      return;
    }

    // Allow natural wheel scrolling inside textarea or scrollable inputs
    if (e.target && typeof e.target.closest === 'function') {
      const scrollableField = e.target.closest('textarea, input, select');
      if (scrollableField && scrollableField.scrollHeight > scrollableField.clientHeight) {
        return;
      }
    }

    // Keep single-flick section jumping reliable across all 5 sections.
    // Only allow internal scroll if a section is significantly taller (>180px) than the viewport.
    const currentEl = document.getElementById(SECTION_IDS[currentIndex]);
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
    const vh = window.innerHeight;

    if (!isAnimating && currentEl && currentEl.offsetHeight > vh + 180) {
      const elTop = getElementDocumentTop(currentEl);
      const elBottom = elTop + currentEl.offsetHeight;

      if (e.deltaY > 0 && scrollY + vh < elBottom - 15) {
        return; // Allow natural internal scrolling down
      }
      if (e.deltaY < 0 && scrollY > elTop + 15) {
        return; // Allow natural internal scrolling up
      }
    }

    e.preventDefault();

    // Noise filter for micro-jitter
    if (Math.abs(e.deltaY) < 10) return;

    const now = performance.now();
    if (now - lastWheelTime < WHEEL_DEBOUNCE) return;

    if (e.deltaY > 0) {
      // Scroll Down -> Walk through Win11 virtual desktops: 1 (Projelerim) -> 2 (Yeteneklerim) -> 3 (Hakkımda)
      if (SECTION_IDS[currentIndex] === 'projects' && window.__win11Desktop) {
        const curDesk = window.__win11Desktop.getActiveDesk();
        if (curDesk < 3) {
          lastWheelTime = now;
          window.__win11Desktop.switchDesk(curDesk + 1);
          updateNavIndicator(1); // Automatically maps to active desktop icon (2=Yeteneklerim, 3=Hakkımda)
          return;
        }
      }
      if (currentIndex < SECTION_IDS.length - 1) {
        lastWheelTime = now;
        const nextIdx = currentIndex + 1;
        if (nextIdx === 1 && window.__win11Desktop) {
          window.__win11Desktop.switchDesk(1);
        }
        goToSection(nextIdx);
      }
    } else if (e.deltaY < 0) {
      // Scroll Up -> Walk back through Win11 virtual desktops: 3 -> 2 -> 1 -> #hero
      if (SECTION_IDS[currentIndex] === 'projects' && window.__win11Desktop) {
        const curDesk = window.__win11Desktop.getActiveDesk();
        if (curDesk > 1) {
          lastWheelTime = now;
          window.__win11Desktop.switchDesk(curDesk - 1);
          updateNavIndicator(1);
          return;
        }
      }
      if (currentIndex > 0) {
        lastWheelTime = now;
        const prevIdx = currentIndex - 1;
        if (prevIdx === 1 && window.__win11Desktop) {
          window.__win11Desktop.switchDesk(3);
        }
        goToSection(prevIdx);
      }
    }
  }, { passive: false });

  // 5. Keyboard Navigation (Arrow keys, PageUp/Down, Space, Home, End)
  window.addEventListener('keydown', (e) => {
    // Never hijack keyboard input when typing in forms (textarea, input, etc.)
    if (isInteractiveElement(e.target) || isInteractiveElement(document.activeElement)) {
      return;
    }

    if (isModalOpen()) {
      return;
    }

    if (['ArrowDown', 'PageDown', ' '].includes(e.key)) {
      e.preventDefault();
      if (SECTION_IDS[currentIndex] === 'projects' && window.__win11Desktop) {
        const curDesk = window.__win11Desktop.getActiveDesk();
        if (curDesk < 3) {
          window.__win11Desktop.switchDesk(curDesk + 1);
          updateNavIndicator(1);
          return;
        }
      }
      if (currentIndex < SECTION_IDS.length - 1) {
        const nextIdx = currentIndex + 1;
        if (nextIdx === 1 && window.__win11Desktop) {
          window.__win11Desktop.switchDesk(1);
        }
        goToSection(nextIdx);
      }
    } else if (['ArrowUp', 'PageUp'].includes(e.key)) {
      e.preventDefault();
      if (SECTION_IDS[currentIndex] === 'projects' && window.__win11Desktop) {
        const curDesk = window.__win11Desktop.getActiveDesk();
        if (curDesk > 1) {
          window.__win11Desktop.switchDesk(curDesk - 1);
          updateNavIndicator(1);
          return;
        }
      }
      if (currentIndex > 0) {
        const prevIdx = currentIndex - 1;
        if (prevIdx === 1 && window.__win11Desktop) {
          window.__win11Desktop.switchDesk(3);
        }
        goToSection(prevIdx);
      }
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToSection(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToSection(SECTION_IDS.length - 1);
    }
  });

  // 6. Touch Gestures (Allow natural touch scrolling on mobile devices)
  let touchStartY = 0;

  window.addEventListener('touchstart', (e) => {
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (isModalOpen()) {
      return;
    }
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (isModalOpen()) {
      return;
    }

    // On mobile devices, allow natural vertical scrolling without gesture hijacking
    if (window.innerWidth <= 768) {
      return;
    }

    const touchEndY = e.changedTouches[0].clientY;
    const diffY = touchStartY - touchEndY;

    if (Math.abs(diffY) > 38) {
      if (diffY > 0 && currentIndex < SECTION_IDS.length - 1) {
        const nextIdx = currentIndex + 1;
        if (nextIdx === 1 && window.__win11Desktop) {
          window.__win11Desktop.switchDesk(1);
        }
        goToSection(nextIdx);
      } else if (diffY < 0 && currentIndex > 0) {
        const prevIdx = currentIndex - 1;
        if (prevIdx === 1 && window.__win11Desktop) {
          window.__win11Desktop.switchDesk(3);
        }
        goToSection(prevIdx);
      }
    }
  }, { passive: true });

  // 7. Passive Scroll Sync Backup
  window.addEventListener('scroll', () => {
    if (!isAnimating) {
      updateStackingEffect();
      const activeIdx = detectCurrentSectionIndex(false);
      if (activeIdx !== currentIndex) {
        const prevIdx = currentIndex;
        currentIndex = activeIdx;
        if (currentIndex === 1 && window.__win11Desktop) {
          if (prevIdx === 2) window.__win11Desktop.switchDesk(3);
          else if (prevIdx === 0) window.__win11Desktop.switchDesk(1);
        }
        updateNavIndicator(currentIndex);
        saveActiveSection(SECTION_IDS[currentIndex]);
        cleanUrlHash();
      }
    }
  }, { passive: true });

  // 8. Handle external hash changes (e.g. manual hash entry or external link)
  window.addEventListener('hashchange', () => {
    if (window.location.hash) {
      const hash = window.location.hash.replace('#', '');
      const hashIndex = SECTION_IDS.indexOf(hash);
      if (hashIndex !== -1) {
        goToSection(hashIndex);
      }
      cleanUrlHash();
    }
  });
}
