/**
 * Mini System Sounds (Web Audio API)
 * - Zero external audio files
 * - Default OFF (cookie persisted: rorcun_win11_sound_v1)
 * - Very subtle, soft synthetic tones: boot, notif, click, error
 */

import { getCookie, setCookie } from './cookies.js';

export const SOUND_COOKIE = 'rorcun_win11_sound_v1';

let audioCtx = null;
let enabled = getCookie(SOUND_COOKIE) === '1';

function ensureCtx() {
  if (!enabled) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, gainPeak = 0.04, type = 'sine', endFreq = null) {
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(next) {
  enabled = Boolean(next);
  setCookie(SOUND_COOKIE, enabled ? '1' : '0');
  if (enabled) {
    ensureCtx();
    playClick();
  }
  document.dispatchEvent(new CustomEvent('win11SoundChanged', { detail: { enabled } }));
  return enabled;
}

export function toggleSound() {
  return setSoundEnabled(!enabled);
}

export function playBoot() {
  if (!enabled) return;
  // Soft ascending harmonic chime (C5 - E5 - G5 - B5)
  const notes = [523.25, 659.25, 783.99, 987.77];
  notes.forEach((f, i) => {
    playTone(f, i * 0.11, 0.55, 0.032, 'sine');
  });
}

export function playNotif() {
  if (!enabled) return;
  playTone(740, 0, 0.18, 0.028, 'sine');
  playTone(987.77, 0.09, 0.28, 0.025, 'sine');
}

export function playClick() {
  if (!enabled) return;
  playTone(620, 0, 0.055, 0.022, 'triangle', 420);
}

export function playError() {
  if (!enabled) return;
  playTone(220, 0, 0.14, 0.04, 'sawtooth', 180);
  playTone(170, 0.11, 0.24, 0.035, 'sawtooth', 135);
}

export function speakerSvg(on) {
  if (on) {
    return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
    </svg>`;
  }
  return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <line x1="23" y1="9" x2="17" y2="15"></line>
    <line x1="17" y1="9" x2="23" y2="15"></line>
  </svg>`;
}

export function initSoundControls(getLang) {
  const trayBtn = document.getElementById('win11-tray-sound');

  const syncBtn = () => {
    if (!trayBtn) return;
    const isEn = getLang() === 'en';
    trayBtn.innerHTML = speakerSvg(enabled);
    trayBtn.classList.toggle('is-on', enabled);
    trayBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    const label = enabled
      ? (isEn ? 'System sounds: On' : 'Sistem sesleri: Açık')
      : (isEn ? 'System sounds: Off' : 'Sistem sesleri: Kapalı');
    trayBtn.title = label;
    trayBtn.setAttribute('aria-label', label);
  };

  if (trayBtn) {
    trayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSound();
    });
  }

  // Unlock AudioContext on first gesture when already enabled from cookie
  const unlock = () => {
    if (enabled && audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    } else if (enabled && !audioCtx) {
      ensureCtx();
    }
    document.removeEventListener('pointerdown', unlock);
  };
  document.addEventListener('pointerdown', unlock, { once: true });

  document.addEventListener('win11SoundChanged', syncBtn);
  document.addEventListener('languageChanged', syncBtn);
  syncBtn();
}
