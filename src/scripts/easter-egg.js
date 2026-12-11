/**
 * Easter Egg Controller:
 * - Empty area click tracker across all 5 sections (hero, about, skills, projects, contact)
 * - Navigation bar bubbles reveal (in-memory per page session)
 * - Modal management: Pac-Man Game Modal & Scoreboard Modal
 * - Victory prompt & Cookie identity persistence
 */

import { PacmanGame } from './pacman-game.js';
import { fetchScoreboard, renderScoreboard, submitScore, getPlayerName, setPlayerName, formatTime, getPlayerId } from './scoreboard.js';
import { showToast } from './contact.js';
import { t } from './i18n.js';
import { SECTION_IDS, detectCurrentSectionIndex, getElementDocumentTop, updateStackingEffect } from './navigation.js';

let easterEggUnlocked = false;
let pacmanInstance = null;
const clickedSections = new Set();

export function initEasterEgg() {
  const easterNavGroup = document.getElementById('nav-easter-group');
  const pacmanBubble = document.getElementById('btn-pacman-bubble');
  const scoreboardBubble = document.getElementById('btn-scoreboard-bubble');

  const pacModal = document.getElementById('pacman-modal');
  const pacClose = document.getElementById('btn-pacman-close');
  const scoreModal = document.getElementById('scoreboard-modal');
  const scoreClose = document.getElementById('btn-scoreboard-close');

  const canvas = document.getElementById('pacman-canvas');
  const btnStart = document.getElementById('btn-pacman-start');
  const btnRestart = document.getElementById('btn-pacman-restart');
  const btnSoundToggle = document.getElementById('btn-pacman-sound');
  const btnViewScoresFromGame = document.getElementById('btn-view-scores-from-game');
  const btnPlayFromScores = document.getElementById('btn-play-from-scores');

  // Start & Countdown Overlay Elements
  const pacmanStartOverlay = document.getElementById('pacman-start-overlay');
  const btnPacmanPlay = document.getElementById('btn-pacman-play');
  const countdownOverlay = document.getElementById('pacman-countdown-overlay');
  const countdownDisplay = document.getElementById('pacman-countdown-display');

  // Victory Dialog Elements
  const victoryCard = document.getElementById('pacman-victory-card');
  const victoryTimeEl = document.getElementById('victory-time-val');
  const victoryForm = document.getElementById('pacman-victory-form');
  const victoryNameInput = document.getElementById('pacman-player-name');
  const victoryExistingNameBadge = document.getElementById('pacman-existing-player-badge');
  const victorySubmitBtn = document.getElementById('btn-victory-submit');

  // HUD Elements
  const hudScore = document.getElementById('pacman-hud-score');
  const hudTime = document.getElementById('pacman-hud-time');
  const hudLives = document.getElementById('pacman-hud-lives');

  // Mobile D-Pad Buttons
  const dpadUp = document.getElementById('dpad-up');
  const dpadDown = document.getElementById('dpad-down');
  const dpadLeft = document.getElementById('dpad-left');
  const dpadRight = document.getElementById('dpad-right');

  let lastCompletedTime = 0;

  // Initialize Game Instance
  if (canvas) {
    pacmanInstance = new PacmanGame(canvas, {
      onScoreUpdate: (score) => {
        if (hudScore) hudScore.textContent = score;
      },
      onLivesUpdate: (lives) => {
        if (hudLives) {
          hudLives.innerHTML = '❤️'.repeat(Math.max(0, lives));
        }
      },
      onTimeUpdate: (formatted) => {
        if (hudTime) hudTime.textContent = formatted;
      },
      onVictory: ({ score, time }) => {
        lastCompletedTime = time;
        handleVictory(time);
      },
      onGameOver: () => {
        showToast(t('pacman.gameOver') || 'Oyun Bitti! Yeniden Deneyin.', false);
      }
    });
  }

  // 1. Detect Clicks on Empty Areas in Each Section
  function handleEmptyAreaClick(e) {
    if (easterEggUnlocked) return;

    // Check if clicked element or its parent is interactive
    const interactive = e.target.closest(
      'button, a, input, textarea, select, [role="button"], [role="tab"], .nav-item, .nav-indicator, .ctrl-btn, .project-card, .portrait-card, .season-option, .about-topic-item, .contact-card, .skill-node, .nav-easter-bubble, #pacman-modal, #scoreboard-modal'
    );
    if (interactive) return;

    // Identify which section was clicked
    let sectionId = null;
    const sectionEl = e.target.closest('section');
    if (sectionEl && SECTION_IDS.includes(sectionEl.id)) {
      sectionId = sectionEl.id;
    } else {
      // Background click (e.g. on canvas or wrapper): detect by scroll position / click coordinates
      const clickY = e.pageY || (e.clientY + (window.pageYOffset || document.documentElement.scrollTop));
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) {
          const top = getElementDocumentTop(el);
          const height = el.offsetHeight;
          if (clickY >= top && clickY <= top + height) {
            sectionId = id;
            break;
          }
        }
      }
    }

    if (!sectionId) {
      // Fallback: use currently active section
      const activeIdx = detectCurrentSectionIndex(false);
      sectionId = SECTION_IDS[activeIdx] || 'hero';
    }

    clickedSections.add(sectionId);

    // When all 5 sections have had an empty area clicked: UNLOCK!
    if (clickedSections.size >= SECTION_IDS.length) {
      unlockEasterEgg();
    }
  }

  document.addEventListener('click', handleEmptyAreaClick, { passive: true });

  // 2. Unlock the Easter Egg
  function unlockEasterEgg() {
    if (easterEggUnlocked) return;
    easterEggUnlocked = true;

    if (easterNavGroup) {
      easterNavGroup.style.display = 'flex';
      easterNavGroup.classList.add('unlocked-pop');
    }

    // Play subtle 8-bit unlock jingle
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.12, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.12);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.12);
        });
      }
    } catch (e) {}

    showToast(t('pacman.unlockedToast') || '👾 Gizli Pac-Man oyunu açıldı! Navigasyon barından oynayabilirsiniz.', true);
  }

  // 3. Victory Handler (Record Achievement)
  function handleVictory(time) {
    if (!victoryCard) return;

    if (victoryTimeEl) {
      victoryTimeEl.textContent = formatTime(time);
    }

    const savedName = getPlayerName();
    if (savedName) {
      // Player already has saved name from cookies/localStorage!
      // Reuse the existing name and inform user it will update their entry
      if (victoryNameInput) {
        victoryNameInput.value = savedName;
        victoryNameInput.readOnly = true;
        victoryNameInput.classList.add('locked-input');
      }
      if (victoryExistingNameBadge) {
        victoryExistingNameBadge.style.display = 'block';
        victoryExistingNameBadge.textContent = `${t('pacman.welcomeBackPlayer') || 'Kayıtlı Oyuncu'}: ${savedName}`;
      }
      if (victorySubmitBtn) {
        victorySubmitBtn.textContent = t('pacman.updateScore') || 'Skorunuzu Güncelleyin';
      }
    } else {
      if (victoryNameInput) {
        victoryNameInput.value = '';
        victoryNameInput.readOnly = false;
        victoryNameInput.classList.remove('locked-input');
        setTimeout(() => victoryNameInput.focus(), 150);
      }
      if (victoryExistingNameBadge) {
        victoryExistingNameBadge.style.display = 'none';
      }
      if (victorySubmitBtn) {
        victorySubmitBtn.textContent = t('pacman.saveScore') || 'Başarınızı Kaydedin';
      }
    }

    victoryCard.classList.add('active');
  }

  // Handle Victory Form Submission
  if (victoryForm) {
    victoryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const enteredName = victoryNameInput ? victoryNameInput.value.trim() : '';
      if (!enteredName && !getPlayerName()) {
        if (victoryNameInput) victoryNameInput.focus();
        return;
      }

      const nameToSave = enteredName || getPlayerName();
      setPlayerName(nameToSave);

      if (victorySubmitBtn) {
        victorySubmitBtn.disabled = true;
        victorySubmitBtn.textContent = t('pacman.saving') || 'Kaydediliyor...';
      }

      try {
        const result = await submitScore(lastCompletedTime, nameToSave);
        showToast(t('pacman.savedSuccess') || 'Skorunuz başarıyla kaydedildi!', true);

        if (victoryCard) {
          victoryCard.classList.remove('active');
        }

        // Open scoreboard view
        setTimeout(() => {
          closePacmanModal();
          openScoreboardModal();
        }, 500);
      } catch (err) {
        showToast(t('pacman.savedSuccess') || 'Skorunuz kaydedildi.', true);
        if (victoryCard) victoryCard.classList.remove('active');
        closePacmanModal();
        openScoreboardModal();
      } finally {
        if (victorySubmitBtn) {
          victorySubmitBtn.disabled = false;
        }
      }
    });
  }

  // 4. Modal Open / Close Handlers & Countdown Sequence
  let countdownTimer = null;
  let countdownHideTimeout = null;

  function resetToStartOverlay() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    if (countdownHideTimeout) {
      clearTimeout(countdownHideTimeout);
      countdownHideTimeout = null;
    }
    if (countdownOverlay) {
      countdownOverlay.classList.remove('active');
      countdownOverlay.style.display = 'none';
    }
    if (pacmanStartOverlay) {
      pacmanStartOverlay.classList.remove('fading-out');
      pacmanStartOverlay.style.display = 'flex';
    }
  }

  function startCountdownAndPlay(skipBlur = false) {
    if (!pacmanInstance) return;
    pacmanInstance.audio.init();

    // 1. Immediately fade out the blurred overlay in 0.5 seconds
    if (!skipBlur && pacmanStartOverlay) {
      pacmanStartOverlay.classList.add('fading-out');
      setTimeout(() => {
        if (pacmanStartOverlay.classList.contains('fading-out')) {
          pacmanStartOverlay.style.display = 'none';
        }
      }, 500);
    } else if (pacmanStartOverlay) {
      pacmanStartOverlay.style.display = 'none';
    }

    // 2. AT THE EXACT SAME TIME, start the 3-second countdown
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    if (countdownHideTimeout) {
      clearTimeout(countdownHideTimeout);
      countdownHideTimeout = null;
    }

    if (countdownOverlay && countdownDisplay) {
      countdownOverlay.style.display = 'flex';
      countdownOverlay.classList.add('active');

      let currentCount = 3;
      countdownDisplay.textContent = '3';
      countdownDisplay.classList.remove('go');
      countdownDisplay.style.animation = 'none';
      void countdownDisplay.offsetWidth;
      countdownDisplay.style.animation = '';
      pacmanInstance.audio.playCountdownBeep(false);

      countdownTimer = setInterval(() => {
        currentCount--;
        if (currentCount > 0) {
          countdownDisplay.textContent = String(currentCount);
          countdownDisplay.style.animation = 'none';
          void countdownDisplay.offsetWidth;
          countdownDisplay.style.animation = '';
          pacmanInstance.audio.playCountdownBeep(false);
        } else if (currentCount === 0) {
          // Exactly 3.0s elapsed: display GO!, play start sound, and start game!
          countdownDisplay.textContent = t('pacman.countdownGo') || 'BAŞLA!';
          countdownDisplay.classList.add('go');
          countdownDisplay.style.animation = 'none';
          void countdownDisplay.offsetWidth;
          countdownDisplay.style.animation = '';
          pacmanInstance.audio.playCountdownBeep(true);

          pacmanInstance.start();

          countdownHideTimeout = setTimeout(() => {
            if (countdownOverlay) {
              countdownOverlay.classList.remove('active');
              setTimeout(() => {
                if (!countdownOverlay.classList.contains('active')) {
                  countdownOverlay.style.display = 'none';
                }
              }, 250);
            }
          }, 450);

          clearInterval(countdownTimer);
          countdownTimer = null;
        }
      }, 1000);
    } else {
      pacmanInstance.start();
    }
  }

  function openPacmanModal() {
    if (scoreModal) scoreModal.classList.remove('active');
    if (pacModal) {
      pacModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      if (pacmanInstance) {
        pacmanInstance.resetState();
      }
      if (victoryCard) {
        victoryCard.classList.remove('active');
      }
      resetToStartOverlay();
    }
  }

  function closePacmanModal() {
    if (pacModal) {
      pacModal.classList.remove('active');
      document.body.style.overflow = '';
      if (pacmanInstance) {
        pacmanInstance.stop();
      }
      if (victoryCard) {
        victoryCard.classList.remove('active');
      }
      resetToStartOverlay();
      if (typeof updateStackingEffect === 'function') {
        updateStackingEffect();
      }
    }
  }

  async function openScoreboardModal() {
    if (pacModal) closePacmanModal();
    if (scoreModal) {
      scoreModal.classList.add('active');
      document.body.style.overflow = 'hidden';

      const tableContainer = document.getElementById('scoreboard-table-container');
      if (tableContainer) {
        tableContainer.innerHTML = `<div class="scoreboard-loading"><span class="spin-icon">⏳</span> Skorlar yükleniyor...</div>`;
        const scores = await fetchScoreboard();
        renderScoreboard(tableContainer, scores);
      }
    }
  }

  function closeScoreboardModal() {
    if (scoreModal) {
      scoreModal.classList.remove('active');
      document.body.style.overflow = '';
      if (typeof updateStackingEffect === 'function') {
        updateStackingEffect();
      }
    }
  }

  // Bubble Click Handlers
  if (pacmanBubble) {
    pacmanBubble.addEventListener('click', () => {
      openPacmanModal();
    });
  }

  if (scoreboardBubble) {
    scoreboardBubble.addEventListener('click', () => {
      openScoreboardModal();
    });
  }

  // Close buttons
  if (pacClose) pacClose.addEventListener('click', closePacmanModal);
  if (scoreClose) scoreClose.addEventListener('click', closeScoreboardModal);

  // Switch between Game and Scoreboard
  if (btnViewScoresFromGame) {
    btnViewScoresFromGame.addEventListener('click', () => {
      closePacmanModal();
      openScoreboardModal();
    });
  }

  if (btnPlayFromScores) {
    btnPlayFromScores.addEventListener('click', () => {
      closeScoreboardModal();
      openPacmanModal();
    });
  }

  // Backdrop clicks
  if (pacModal) {
    pacModal.addEventListener('click', (e) => {
      if (e.target === pacModal) closePacmanModal();
    });
  }
  if (scoreModal) {
    scoreModal.addEventListener('click', (e) => {
      if (e.target === scoreModal) closeScoreboardModal();
    });
  }

  // Escape key closes modals
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (pacModal && pacModal.classList.contains('active')) closePacmanModal();
      if (scoreModal && scoreModal.classList.contains('active')) closeScoreboardModal();
    }
  });

  // Play Button (Triggers 0.5s blur fade + 3s countdown simultaneously)
  if (btnPacmanPlay) {
    btnPacmanPlay.addEventListener('click', () => {
      startCountdownAndPlay(false);
    });
  }

  // Game Controls
  if (btnRestart && pacmanInstance) {
    btnRestart.addEventListener('click', () => {
      if (victoryCard) victoryCard.classList.remove('active');
      pacmanInstance.resetState();
      startCountdownAndPlay(true);
    });
  }

  if (btnSoundToggle && pacmanInstance) {
    btnSoundToggle.addEventListener('click', () => {
      pacmanInstance.audio.muted = !pacmanInstance.audio.muted;
      btnSoundToggle.textContent = pacmanInstance.audio.muted ? '🔇' : '🔊';
      btnSoundToggle.setAttribute('title', pacmanInstance.audio.muted ? 'Sesi Aç' : 'Sesi Kapat');
    });
  }

  // Virtual D-pad for mobile (with immediate touch & mouse response)
  const setupDpadBtn = (btn, dx, dy) => {
    if (!btn) return;
    let pressStartTime = 0;

    const handlePressStart = (e) => {
      e.preventDefault();
      e.stopPropagation();
      pressStartTime = performance.now();
      pacmanInstance?.audio.init();
      pacmanInstance?.setDpadDirection({ dx, dy });
    };

    const handlePressEnd = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const pressDuration = performance.now() - pressStartTime;
      const isQuickTap = pressDuration < 250;
      pacmanInstance?.setDpadDirection(null, isQuickTap);
    };

    btn.addEventListener('touchstart', handlePressStart, { passive: false });
    btn.addEventListener('touchend', handlePressEnd, { passive: false });
    btn.addEventListener('touchcancel', handlePressEnd, { passive: false });
    btn.addEventListener('mousedown', handlePressStart);
    btn.addEventListener('mouseup', handlePressEnd);
    btn.addEventListener('mouseleave', handlePressEnd);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  };

  setupDpadBtn(dpadUp, 0, -1);
  setupDpadBtn(dpadDown, 0, 1);
  setupDpadBtn(dpadLeft, -1, 0);
  setupDpadBtn(dpadRight, 1, 0);
}
