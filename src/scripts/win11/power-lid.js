/**
 * Power Menu & Closed-Lid Notch Opener (Feature 8)
 * - Replaces the removed top-right "Close/Open Lid" toolbar button
 * - Start Menu bottom-right ⏻ Power menu: Restart & Sleep
 * - Desktop: Sleep closes 3D lid & shows translucent "Açmak için dokun / Tap to open"
 *   bubble above the notch; clicking the notch opens the lid with boot animation.
 * - Mobile (<= 768px): Sleep dims screen with a full-screen tap-to-wake overlay.
 */

import { playClick, playBoot } from './sounds.js';
import { icon } from './icons.js';

export function initPowerControls({
  stage,
  screen,
  getLang,
  onRestart,
  onSleepLid,
  onWakeLid,
  onClosePopovers
}) {
  const powerBtn = document.getElementById('sm-power-btn');
  const powerMenu = document.getElementById('sm-power-menu');
  const restartBtn = document.getElementById('sm-restart-btn');
  const sleepBtn = document.getElementById('sm-sleep-btn');
  const lidOpener = document.getElementById('laptop-lid-opener');
  const lidBubble = document.getElementById('lid-open-bubble');
  const sleepOverlay = document.getElementById('win11-sleep-overlay');
  const sleepText = document.getElementById('win11-sleep-text');

  function syncLabels() {
    const isEn = getLang() === 'en';
    if (powerBtn) {
      powerBtn.title = isEn ? 'Power' : 'Güç';
      powerBtn.setAttribute('aria-label', isEn ? 'Power menu' : 'Güç menüsü');
    }
    if (restartBtn) restartBtn.innerHTML = `${icon('refresh', 14)} ${isEn ? 'Restart' : 'Yeniden Başlat'}`;
    if (sleepBtn) sleepBtn.innerHTML = `${icon('moon', 14)} ${isEn ? 'Sleep' : 'Uyku'}`;
    const wakeText = isEn ? 'Tap to open' : 'Açmak için dokun';
    if (lidBubble) lidBubble.textContent = wakeText;
    if (sleepText) sleepText.textContent = wakeText;
    if (lidOpener) lidOpener.setAttribute('aria-label', wakeText);
  }

  function closePowerMenu() {
    if (powerMenu) {
      powerMenu.classList.remove('open');
      powerMenu.setAttribute('aria-hidden', 'true');
    }
  }

  function showMobileSleep() {
    if (sleepOverlay) {
      sleepOverlay.classList.add('active');
      sleepOverlay.setAttribute('aria-hidden', 'false');
    }
  }

  function hideMobileSleep() {
    if (sleepOverlay) {
      sleepOverlay.classList.remove('active');
      sleepOverlay.setAttribute('aria-hidden', 'true');
    }
  }

  if (powerBtn && powerMenu) {
    powerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      playClick();
      const willOpen = !powerMenu.classList.contains('open');
      powerMenu.classList.toggle('open', willOpen);
      powerMenu.setAttribute('aria-hidden', willOpen ? 'false' : 'true');
    });
    powerMenu.addEventListener('click', (e) => e.stopPropagation());
  }

  if (restartBtn) {
    restartBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closePowerMenu();
      onClosePopovers();
      hideMobileSleep();
      playBoot();
      onRestart();
    });
  }

  if (sleepBtn) {
    sleepBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closePowerMenu();
      onClosePopovers();
      playClick();
      if (window.innerWidth <= 768 || (screen && screen.clientWidth <= 500)) {
        showMobileSleep();
      } else {
        onSleepLid();
      }
    });
  }

  if (lidOpener) {
    lidOpener.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!stage.classList.contains('is-closed')) return;
      playBoot();
      onWakeLid();
    });
  }

  if (sleepOverlay) {
    sleepOverlay.addEventListener('click', (e) => {
      e.stopPropagation();
      hideMobileSleep();
      playBoot();
      onRestart();
    });
  }

  document.addEventListener('languageChanged', syncLabels);
  syncLabels();

  return {
    closePowerMenu,
    hideMobileSleep
  };
}
