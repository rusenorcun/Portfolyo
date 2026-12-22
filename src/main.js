/**
 * Application Entry Point
 * Initializes theme, language, navigation, animations, and interactions
 */

import './styles/main.css';
import './styles/redesign.css';
import './styles/win11-features.css';
import './styles/win11-apps.css';
import { initLanguage, setLanguage, getLanguage, t } from './scripts/i18n.js';
import { initBackgroundAnimation } from './scripts/background.js';
import { initNavigation, updateStackingEffect } from './scripts/navigation.js';
import { initSkillsAnimation } from './scripts/skills-animation.js';
import { initCvHandler } from './scripts/cv-handler.js';
import { initContactForm } from './scripts/contact.js';
import { initReveal } from './scripts/reveal.js';
import { initEasterEgg } from './scripts/easter-egg.js';
import { initHeroProjectsMenu } from './scripts/hero-projects-menu.js';
import { initWin11Desktop } from './scripts/win11-desktop.js';

// Theme Management
function initTheme() {
  const themeToggleBtn = document.getElementById('btn-theme-toggle');
  const sunIcon = document.getElementById('icon-sun');
  const moonIcon = document.getElementById('icon-moon');
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');

  let turningTimer = 0;

  const savedTheme = localStorage.getItem('portfolio_theme') || 'dark';
  applyTheme(savedTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const nextTheme = current === 'dark' ? 'light' : 'dark';
      // Lets the colour tokens fade along with the turning sky. Only on a
      // click: the saved theme must not fade in on every page load.
      document.documentElement.classList.add('theme-turning');
      clearTimeout(turningTimer);
      turningTimer = setTimeout(() => document.documentElement.classList.remove('theme-turning'), 1900);
      applyTheme(nextTheme);
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('portfolio_theme', theme);

    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', theme === 'light' ? '#E1E8DF' : '#03262A');
    }

    if (sunIcon && moonIcon) {
      if (theme === 'dark') {
        sunIcon.style.display = 'block';
        moonIcon.style.display = 'none';
      } else {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'block';
      }
    }

    // Refresh stacking effect with theme-appropriate opacity
    if (typeof updateStackingEffect === 'function') {
      updateStackingEffect();
    }
  }
}

// Season Management (4 Seasonal Color Palettes)
function initSeason() {
  const seasonSwitcher = document.getElementById('season-switcher');
  const seasonTrigger = document.getElementById('season-trigger');
  const seasonDropdown = document.getElementById('season-dropdown');
  const seasonLabel = document.getElementById('season-label');
  const seasonOptions = document.querySelectorAll('.season-option');
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');

  const seasons = {
    spring: { label: 'İlkbahar', labelEn: 'Spring' },
    summer: { label: 'Yaz', labelEn: 'Summer' },
    autumn: { label: 'Sonbahar', labelEn: 'Autumn' },
    winter: { label: 'Kış', labelEn: 'Winter' }
  };

  const savedSeason = localStorage.getItem('portfolio_season') || 'spring';
  applySeason(savedSeason);

  // Toggle dropdown
  if (seasonTrigger && seasonDropdown) {
    seasonTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = seasonSwitcher.classList.toggle('open');
      const expandedStr = isOpen ? 'true' : 'false';
      seasonTrigger.setAttribute('aria-expanded', expandedStr);
      seasonSwitcher.setAttribute('aria-expanded', expandedStr);
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!seasonSwitcher.contains(e.target)) {
        seasonSwitcher.classList.remove('open');
        seasonTrigger.setAttribute('aria-expanded', 'false');
        seasonSwitcher.setAttribute('aria-expanded', 'false');
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && seasonSwitcher.classList.contains('open')) {
        seasonSwitcher.classList.remove('open');
        seasonTrigger.setAttribute('aria-expanded', 'false');
        seasonSwitcher.setAttribute('aria-expanded', 'false');
        seasonTrigger.focus();
      }
    });
  }

  // Season option selection
  seasonOptions.forEach(option => {
    option.addEventListener('click', () => {
      const season = option.getAttribute('data-season');
      applySeason(season);
      seasonSwitcher.classList.remove('open');
      seasonTrigger.setAttribute('aria-expanded', 'false');
      seasonSwitcher.setAttribute('aria-expanded', 'false');
      seasonTrigger.focus();
    });

    option.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const season = option.getAttribute('data-season');
        applySeason(season);
        seasonSwitcher.classList.remove('open');
        seasonTrigger.setAttribute('aria-expanded', 'false');
        seasonSwitcher.setAttribute('aria-expanded', 'false');
        seasonTrigger.focus();
      }
    });
  });

  function applySeason(season) {
    document.documentElement.setAttribute('data-season', season);
    localStorage.setItem('portfolio_season', season);

    // Update season label
    const currentLang = document.documentElement.getAttribute('lang') || 'tr';
    if (seasonLabel && seasons[season]) {
      seasonLabel.textContent = currentLang === 'tr' ? seasons[season].label : seasons[season].labelEn;
    }

    // Update aria-selected on options
    seasonOptions.forEach(opt => {
      const isSelected = opt.getAttribute('data-season') === season;
      opt.setAttribute('aria-selected', isSelected);
    });

    // Update meta theme-color based on season + theme
    if (metaThemeColor) {
      const theme = document.documentElement.getAttribute('data-theme') || 'dark';
      const themeColors = {
        spring: { dark: '#03262A', light: '#E1E8DF' },
        summer: { dark: '#03262A', light: '#E1E8DF' },
        autumn: { dark: '#03262A', light: '#E1E8DF' },
        winter: { dark: '#03262A', light: '#E1E8DF' }
      };
      metaThemeColor.setAttribute('content', themeColors[season]?.[theme] || (theme === 'light' ? '#E1E8DF' : '#03262A'));
    }

    // Refresh stacking effect with season-appropriate colors
    if (typeof updateStackingEffect === 'function') {
      updateStackingEffect();
    }
  }

  // Listen for language changes to update season label
  document.addEventListener('languageChanged', () => {
    const currentSeason = document.documentElement.getAttribute('data-season') || 'spring';
    applySeason(currentSeason);
  });
}

// Hero Typewriter Animation for "Ruşen Orçun Koçer"
function initHeroTypewriter() {
  const typewriterTarget = document.getElementById('hero-typewriter');
  const subtitleEl = document.getElementById('hero-subtitle');
  if (!typewriterTarget) return;

  const fullName = "Ruşen Orçun Koçer";
  let charIdx = 0;

  typewriterTarget.textContent = "";

  // A fixed interval between keystrokes is a teleprinter. Real typing has a
  // base rhythm with jitter on top, and it pauses fractionally at word
  // boundaries - so the delay is sampled per character rather than fixed.
  function keystrokeDelay(nextChar) {
    const jitter = 0.62 + Math.random() * 0.8;
    const base = 74 * jitter;
    return nextChar === ' ' ? base + 95 : base;
  }

  function typeChar() {
    if (charIdx <= fullName.length) {
      typewriterTarget.textContent = fullName.slice(0, charIdx);
      charIdx++;
      setTimeout(typeChar, keystrokeDelay(fullName[charIdx - 1]));
    } else {
      // Once finished typing name, smoothly fade in the subtitle
      setTimeout(() => {
        if (subtitleEl) {
          subtitleEl.classList.add('visible');
        }
      }, 250);
    }
  }

  // Small initial pause
  setTimeout(typeChar, 400);
}

// Language Switcher Buttons
function setupLanguageSwitchers() {
  const btnTr = document.getElementById('btn-lang-tr');
  const btnEn = document.getElementById('btn-lang-en');

  if (btnTr) {
    btnTr.addEventListener('click', () => {
      setLanguage('tr');
    });
  }

  if (btnEn) {
    btnEn.addEventListener('click', () => {
      setLanguage('en');
    });
  }
}

// Interactive Topic Preview in About Section (Hover preview + Click lock)
function initAboutInteractivePreview() {
  const topicItems = document.querySelectorAll('.about-topic-item');
  const views = {
    default: document.getElementById('view-default'),
    edu: document.getElementById('view-edu'),
    biz: document.getElementById('view-biz'),
    exp: document.getElementById('view-exp')
  };

  if (!views.default) return;

  let selectedTopic = null; // Locked/persisted topic ('edu' | 'biz' | 'exp' | null)
  let hoveredTopic = null;  // Temporary hover preview ('edu' | 'biz' | 'exp' | null)
  let leaveTimeout = null;

  function renderView() {
    const activeKey = hoveredTopic || selectedTopic;

    // Toggle views visibility
    Object.keys(views).forEach(key => {
      if (views[key]) {
        views[key].classList.toggle('active', key === (activeKey || 'default'));
      }
    });

    // Update buttons state
    topicItems.forEach(item => {
      const topic = item.getAttribute('data-topic');
      const isSelected = selectedTopic === topic;
      const isHovered = hoveredTopic === topic;
      item.classList.toggle('selected', isSelected);
      item.classList.toggle('active', isSelected || isHovered);
      item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
  }

  function scheduleLeave() {
    if (leaveTimeout) clearTimeout(leaveTimeout);
    leaveTimeout = setTimeout(() => {
      hoveredTopic = null;
      renderView();
    }, 70);
  }

  const hasHover = window.matchMedia('(hover: hover)').matches;

  topicItems.forEach(item => {
    const topic = item.getAttribute('data-topic');

    if (hasHover) {
      item.addEventListener('mouseenter', () => {
        if (leaveTimeout) clearTimeout(leaveTimeout);
        hoveredTopic = topic;
        renderView();
      });

      item.addEventListener('focus', () => {
        if (leaveTimeout) clearTimeout(leaveTimeout);
        hoveredTopic = topic;
        renderView();
      });

      item.addEventListener('mouseleave', () => {
        scheduleLeave();
      });

      item.addEventListener('blur', () => {
        scheduleLeave();
      });
    }

    // Touch / Click toggle support
    item.addEventListener('click', (e) => {
      e.preventDefault();
      if (leaveTimeout) clearTimeout(leaveTimeout);

      if (selectedTopic === topic) {
        // Clicking already selected item deselects it and closes preview back to default personal profile
        selectedTopic = null;
        hoveredTopic = null;
      } else {
        // Locking this item, mutual exclusivity (at most 1 selected)
        selectedTopic = topic;
        hoveredTopic = topic;
      }
      renderView();
    });
  });

  const topicList = document.querySelector('.about-topic-list');
  if (topicList && hasHover) {
    topicList.addEventListener('mouseleave', () => {
      scheduleLeave();
    });
  }
}

// Global initialization on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLanguage();
  setupLanguageSwitchers();
  initBackgroundAnimation();
  initNavigation();
  initHeroTypewriter();
  initHeroProjectsMenu();
  initAboutInteractivePreview();
  initSkillsAnimation();
  initCvHandler();
  initContactForm();
  initWin11Desktop();
  initReveal();
  initEasterEgg();

  // Real-time 3D interactive tilt on the portrait card with dynamic specular glare
  const portraitCard = document.querySelector('.portrait-card');
  const prefersReducedTilt = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (portraitCard && !prefersReducedTilt && hasFinePointer) {
    const MAX_TILT = 2.8; // degrees, matching the balanced project card ratio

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

      // Real-time tracking: responsive, natural lerp
      const factor = isHovering ? Math.min(1, 0.32 * dt) : Math.min(1, 0.18 * dt);
      currentRotX += (targetRotX - currentRotX) * factor;
      currentRotY += (targetRotY - currentRotY) * factor;

      const lift = isHovering ? -2 : 0;
      portraitCard.style.transform =
        `perspective(1600px) rotateY(${currentRotY.toFixed(2)}deg) rotateX(${currentRotX.toFixed(2)}deg) translateY(${lift}px)`;

      const atRest = !isHovering &&
        Math.abs(currentRotX) < 0.02 &&
        Math.abs(currentRotY) < 0.02;

      if (!atRest) {
        animFrame = requestAnimationFrame(renderRealtimeTilt);
      } else {
        portraitCard.style.transform = '';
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
        portraitCard.style.transform = '';
        portraitCard.style.removeProperty('--mouse-x');
        portraitCard.style.removeProperty('--mouse-y');
      } else {
        ensureFrame();
      }
    }

    function updateRect() {
      cardRect = portraitCard.getBoundingClientRect();
    }

    portraitCard.addEventListener('mouseenter', () => {
      isHovering = true;
      updateRect();
      ensureFrame();
    });

    portraitCard.addEventListener('mousemove', (e) => {
      if (!cardRect) updateRect();
      if (!cardRect || cardRect.width === 0 || cardRect.height === 0) return;

      const relX = e.clientX - cardRect.left;
      const relY = e.clientY - cardRect.top;

      // Real-time dynamic specular glare reflection following cursor exactly (clamped within [0, 100%])
      const pctX = Math.max(0, Math.min(100, (relX / cardRect.width) * 100));
      const pctY = Math.max(0, Math.min(100, (relY / cardRect.height) * 100));
      portraitCard.style.setProperty('--mouse-x', `${pctX.toFixed(1)}%`);
      portraitCard.style.setProperty('--mouse-y', `${pctY.toFixed(1)}%`);

      // Real-time 3D tilt coordinates (-1 to 1 normalized)
      const normX = (relX - cardRect.width / 2) / (cardRect.width / 2);
      const normY = (relY - cardRect.height / 2) / (cardRect.height / 2);
      targetRotY = Math.max(-MAX_TILT, Math.min(MAX_TILT, normX * MAX_TILT));
      targetRotX = Math.max(-MAX_TILT, Math.min(MAX_TILT, -normY * MAX_TILT));

      isHovering = true;
      ensureFrame();
    }, { passive: true });

    portraitCard.addEventListener('mouseleave', () => {
      reset(false);
    });

    window.addEventListener('blur', () => reset(true));
    window.addEventListener('resize', () => {
      cardRect = null;
      reset(true);
    });
    window.addEventListener('scroll', () => {
      cardRect = null;
    }, { passive: true });
  }
});
