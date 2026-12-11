/**
 * Section 3: Skills, Infrastructure & Interactive Tech Showcase Controller
 * - Viewport trigger: VS Code terminal typing Java imports
 * - Simulated Enter keystroke
 * - Smooth dissolve transition into the two-column showcase
 * - Instantiates 3D Fibonacci Sphere Globe and Expandable Skill Stacks
 */

import { Globe3D } from './globe-3d.js';
import { SKILLS_CONFIG, renderSkillStacksGrid } from './skill-stacks.js';

export function initSkillsAnimation() {
  const skillsSection = document.getElementById('skills');
  const introIde = document.getElementById('skills-intro-ide');
  const introCode = document.getElementById('skills-intro-code');
  const mainUi = document.getElementById('skills-main-ui');
  const btnModeSoftware = document.getElementById('btn-mode-software');
  const btnModeHardware = document.getElementById('btn-mode-hardware');
  const hardwareBento = document.getElementById('hardware-bento');
  const indicator = document.getElementById('skills-mode-indicator');
  const btnSwitchToHardware = document.getElementById('btn-switch-to-hardware');
  const btnSwitchToSoftware = document.getElementById('btn-switch-to-software');

  if (!skillsSection || !introIde || !mainUi) return;

  let currentMode = 'software';
  let hasStarted = false;
  let introAbortToken = 0;
  let globeInstance = null;
  let transitionTimeout = null;

  function updateModeIndicator(targetBtn) {
    if (!indicator || !targetBtn) return;
    indicator.style.transform = `translateX(${targetBtn.offsetLeft}px)`;
    indicator.style.width = `${targetBtn.offsetWidth}px`;
  }

  function refreshIndicator() {
    const activeBtn = currentMode === 'hardware' ? btnModeHardware : btnModeSoftware;
    if (activeBtn && activeBtn.offsetWidth > 0) {
      updateModeIndicator(activeBtn);
    }
  }

  window.addEventListener('resize', refreshIndicator, { passive: true });
  document.addEventListener('languageChanged', () => {
    requestAnimationFrame(refreshIndicator);
  });

  // Initial indicator positioning once font/styles are rendered
  requestAnimationFrame(refreshIndicator);
  setTimeout(refreshIndicator, 150);

  function ensureGlobe() {
    if (!globeInstance) {
      globeInstance = new Globe3D('skills-globe-canvas', SKILLS_CONFIG);
      renderSkillStacksGrid('skills-stacks-container', globeInstance);
    }
    return globeInstance;
  }

  async function typeIntroLine(text, parentEl = introCode, token) {
    const targetEl = parentEl || introCode;
    if (!targetEl) return;

    const lineEl = document.createElement('div');
    lineEl.className = 'ide-line';
    lineEl.innerHTML = `<span class="keyword">import</span> <span class="package"></span><span class="typewriter-cursor"></span>`;
    targetEl.appendChild(lineEl);

    const pkgSpan = lineEl.querySelector('.package');
    const importPackage = text.replace(/^import\s+/, '');

    for (let i = 0; i <= importPackage.length; i++) {
      if (token !== introAbortToken) return;
      pkgSpan.textContent = importPackage.slice(0, i);
      await new Promise(r => setTimeout(r, 22));
    }

    const cursor = lineEl.querySelector('.typewriter-cursor');
    if (cursor) cursor.remove();
    if (token !== introAbortToken) return;
    await new Promise(r => setTimeout(r, 80));
  }

  async function runIntroSequence() {
    if (hasStarted) return;
    hasStarted = true;
    const token = ++introAbortToken;

    // Reset code display
    introCode.innerHTML = '';

    // 1. Type Java imports
    await typeIntroLine('import java.util.skills.*;', introCode, token);
    if (token !== introAbortToken) return;
    await typeIntroLine('import tr.edu.atauni.engineering.*;', introCode, token);
    if (token !== introAbortToken) return;
    await typeIntroLine('import com.rorcun.api.*;', introCode, token);
    if (token !== introAbortToken) return;

    // 2. Pause before dissolving terminal
    await new Promise(r => setTimeout(r, 180));
    if (token !== introAbortToken) return;

    // 3. Dissolve IDE to reveal main two-column showcase
    await new Promise(r => setTimeout(r, 450));
    if (token !== introAbortToken) return;
    introIde.classList.add('dissolve');

    await new Promise(r => setTimeout(r, 220));
    if (token !== introAbortToken) return;

    introIde.style.display = 'none';

    // Only activate mainUi if user is still in software mode
    if (currentMode === 'software') {
      mainUi.style.display = 'grid';
      mainUi.classList.add('active');
      const globe = ensureGlobe();
      globe.startAnimation();
      refreshIndicator();
    }
  }

  function setSkillsMode(mode, immediate = false) {
    if (mode === currentMode && hasStarted) return;

    currentMode = mode;
    hasStarted = true;

    // Abort any ongoing intro typing animation immediately
    introAbortToken++;

    if (introIde) {
      introIde.classList.add('dissolve');
      introIde.style.display = 'none';
    }

    const isHardware = mode === 'hardware';
    const outgoing = isHardware ? mainUi : hardwareBento;
    const incoming = isHardware ? hardwareBento : mainUi;
    const activeBtn = isHardware ? btnModeHardware : btnModeSoftware;
    const inactiveBtn = isHardware ? btnModeSoftware : btnModeHardware;

    // Update buttons & sliding indicator
    if (activeBtn) {
      activeBtn.classList.add('active');
      activeBtn.setAttribute('aria-selected', 'true');
    }
    if (inactiveBtn) {
      inactiveBtn.classList.remove('active');
      inactiveBtn.setAttribute('aria-selected', 'false');
    }
    updateModeIndicator(activeBtn);

    // Cancel any previous transition timeout
    if (transitionTimeout) {
      clearTimeout(transitionTimeout);
      transitionTimeout = null;
    }

    if (immediate) {
      if (outgoing) {
        outgoing.classList.remove('active', 'mode-exit-left', 'mode-exit-right');
        outgoing.style.display = 'none';
      }
      if (incoming) {
        incoming.style.display = (incoming === mainUi ? 'grid' : 'flex');
        incoming.classList.remove('mode-enter-left', 'mode-enter-right');
        incoming.classList.add('active');
      }
      if (isHardware) {
        if (globeInstance) globeInstance.stopAnimation();
      } else {
        const globe = ensureGlobe();
        globe.startAnimation();
      }
      return;
    }

    // Directional transition:
    // Software -> Hardware: exit left, enter right
    // Hardware -> Software: exit right, enter left
    const exitClass = isHardware ? 'mode-exit-left' : 'mode-exit-right';
    const enterClass = isHardware ? 'mode-enter-right' : 'mode-enter-left';

    // Set up incoming panel in initial offset state
    incoming.classList.remove('mode-exit-left', 'mode-exit-right', 'active');
    incoming.classList.add(enterClass);
    incoming.style.display = (incoming === mainUi ? 'grid' : 'flex');

    if (!isHardware) {
      const globe = ensureGlobe();
      globe.startAnimation();
    }

    // Set outgoing to exit
    if (outgoing && outgoing.classList.contains('active')) {
      outgoing.classList.remove('active', 'mode-enter-left', 'mode-enter-right');
      outgoing.classList.add(exitClass);
    }

    // Force reflow
    void incoming.offsetWidth;

    // Animate incoming to active
    requestAnimationFrame(() => {
      incoming.classList.remove(enterClass);
      incoming.classList.add('active');
    });

    // Mobile scroll assist
    if (window.innerWidth <= 768 && skillsSection) {
      const rect = skillsSection.getBoundingClientRect();
      if (rect.top < -60) {
        skillsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    // Finalize transition after CSS duration
    transitionTimeout = setTimeout(() => {
      if (outgoing) {
        outgoing.style.display = 'none';
        outgoing.classList.remove(exitClass, 'active');
      }
      if (isHardware && globeInstance) {
        globeInstance.stopAnimation();
      }
      transitionTimeout = null;
    }, 400);
  }

  if (btnModeSoftware) btnModeSoftware.addEventListener('click', () => setSkillsMode('software'));
  if (btnModeHardware) btnModeHardware.addEventListener('click', () => setSkillsMode('hardware'));
  if (btnSwitchToHardware) btnSwitchToHardware.addEventListener('click', () => setSkillsMode('hardware'));
  if (btnSwitchToSoftware) btnSwitchToSoftware.addEventListener('click', () => setSkillsMode('software'));

  // IntersectionObserver: Crucial - ONLY animates when scrolled into view
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !hasStarted) {
        runIntroSequence();
      }
    });
  }, {
    root: null,
    threshold: 0.25
  });

  observer.observe(skillsSection);
}
