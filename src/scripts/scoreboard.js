/**
 * Pac-Man Scoreboard (Başarı Listesi) Manager
 * - Cookie & LocalStorage persistent player identity
 * - API integration with /api/scoreboard
 * - Leaderboard rendering with (Sen / You) highlights
 */

import { getLanguage, t } from './i18n.js';

const COOKIE_MAX_AGE = 315360000; // 10 years in seconds
const STORAGE_PREFIX = 'portfolio_pacman_';

// Cookie helpers
export function getCookie(name) {
  try {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
      return decodeURIComponent(parts.pop().split(';').shift().trim());
    }
  } catch (e) {
    // Cookie read failed
  }
  return null;
}

export function setCookie(name, value, maxAge = COOKIE_MAX_AGE) {
  try {
    const isSecure = location.protocol === 'https:';
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${isSecure ? '; Secure' : ''}`;
  } catch (e) {
    // Cookie write failed
  }
}

// Generate or get unique player ID
export function getPlayerId() {
  let id = getCookie('pacman_player_id') || localStorage.getItem(`${STORAGE_PREFIX}player_id`);
  if (!id) {
    id = `p_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
    setPlayerId(id);
  }
  return id;
}

export function setPlayerId(id) {
  setCookie('pacman_player_id', id);
  try {
    localStorage.setItem(`${STORAGE_PREFIX}player_id`, id);
  } catch (e) {}
}

// Get saved player name from cookie / localStorage
export function getPlayerName() {
  const name = getCookie('pacman_player_name') || localStorage.getItem(`${STORAGE_PREFIX}player_name`);
  return name ? name.trim() : '';
}

export function setPlayerName(name) {
  if (!name) return;
  const clean = name.trim();
  setCookie('pacman_player_name', clean);
  try {
    localStorage.setItem(`${STORAGE_PREFIX}player_name`, clean);
  } catch (e) {}
}

// Format seconds to mm:ss.xx
export function formatTime(seconds) {
  const num = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(num / 60);
  const secs = Math.floor(num % 60);
  const ms = Math.floor((num % 1) * 100);

  const minStr = String(mins).padStart(2, '0');
  const secStr = String(secs).padStart(2, '0');
  const msStr = String(ms).padStart(2, '0');

  return `${minStr}:${secStr}.${msStr}`;
}

// Fallback seed scores if backend is completely unavailable
const FALLBACK_SEEDS = [
  { player_id: 'seed_orcun', name: 'Orçun', time_seconds: 38.65, date: '2026-09-28T14:30:00Z' },
  { player_id: 'seed_pacmaster', name: 'PacMaster', time_seconds: 47.12, date: '2026-09-29T18:15:00Z' },
  { player_id: 'seed_ghosthunter', name: 'GhostHunter', time_seconds: 56.40, date: '2026-09-30T21:05:00Z' },
  { player_id: 'seed_retro88', name: 'RetroGamer88', time_seconds: 69.80, date: '2026-10-01T00:10:00Z' }
];

export async function fetchScoreboard() {
  try {
    const res = await fetch('/api/scoreboard', {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.scores)) {
        return data.scores;
      }
    }
  } catch (err) {
    // API unavailable, try localStorage cache
  }

  try {
    const local = localStorage.getItem(`${STORAGE_PREFIX}cached_scores`);
    if (local) {
      return JSON.parse(local);
    }
  } catch (e) {}

  return FALLBACK_SEEDS;
}

export async function submitScore(timeSeconds, name = '') {
  const pid = getPlayerId();
  const finalName = (name || getPlayerName() || 'Anonim Pac').trim();

  // Save name in cookie/local immediately
  setPlayerName(finalName);
  setPlayerId(pid);

  let result = null;

  try {
    const res = await fetch('/api/scoreboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player_id: pid,
        name: finalName,
        time_seconds: Number(timeSeconds)
      })
    });
    if (res.ok) {
      result = await res.json();
      if (result && Array.isArray(result.scores)) {
        try {
          localStorage.setItem(`${STORAGE_PREFIX}cached_scores`, JSON.stringify(result.scores));
        } catch (e) {}
      }
    }
  } catch (err) {
    // Backend fetch failed
  }

  // Fallback local update if network failed
  if (!result) {
    let scores = await fetchScoreboard();
    let existing = scores.find(s => s.player_id === pid || s.name.toLowerCase() === finalName.toLowerCase());
    let isImproved = false;

    if (existing) {
      existing.name = finalName;
      existing.player_id = pid;
      if (timeSeconds < existing.time_seconds) {
        existing.time_seconds = timeSeconds;
        existing.date = new Date().toISOString();
        isImproved = true;
      }
    } else {
      scores.push({
        player_id: pid,
        name: finalName,
        time_seconds: timeSeconds,
        date: new Date().toISOString()
      });
      isImproved = true;
    }

    scores.sort((a, b) => a.time_seconds - b.time_seconds);
    try {
      localStorage.setItem(`${STORAGE_PREFIX}cached_scores`, JSON.stringify(scores));
    } catch (e) {}

    const rank = scores.findIndex(s => s.player_id === pid || s.name === finalName) + 1;
    result = {
      ok: true,
      player_id: pid,
      name: finalName,
      time_seconds: timeSeconds,
      best_time: existing ? existing.time_seconds : timeSeconds,
      rank: rank > 0 ? rank : 1,
      is_improved: isImproved,
      scores: scores
    };
  }

  return result;
}

/**
 * Render the Scoreboard list into containerEl
 */
export function renderScoreboard(containerEl, scores = []) {
  if (!containerEl) return;

  const currentPid = getPlayerId();
  const currentName = getPlayerName().toLowerCase();
  const lang = getLanguage();
  const youText = lang === 'en' ? 'You' : 'Sen';

  if (!scores || scores.length === 0) {
    containerEl.innerHTML = `
      <div class="scoreboard-empty">
        <p>${t('pacman.noScoresYet')}</p>
      </div>
    `;
    return;
  }

  let html = `
    <div class="scoreboard-table-wrap">
      <table class="scoreboard-table">
        <thead>
          <tr>
            <th class="col-rank">${t('pacman.rank')}</th>
            <th class="col-player">${t('pacman.player')}</th>
            <th class="col-time">${t('pacman.completionTime')}</th>
          </tr>
        </thead>
        <tbody>
  `;

  scores.forEach((entry, index) => {
    const rank = index + 1;
    const isCurrentUser = (entry.player_id && entry.player_id === currentPid) ||
      (currentName && entry.name.toLowerCase() === currentName);

    let rankBadge = `${rank}`;
    if (rank === 1) rankBadge = '🥇 1';
    else if (rank === 2) rankBadge = '🥈 2';
    else if (rank === 3) rankBadge = '🥉 3';

    const rowClass = isCurrentUser ? 'scoreboard-row current-user-row' : 'scoreboard-row';

    html += `
      <tr class="${rowClass}">
        <td class="col-rank">
          <span class="rank-badge rank-${rank <= 3 ? rank : 'other'}">${rankBadge}</span>
        </td>
        <td class="col-player">
          <div class="player-name-wrap">
            <span class="player-name">${escapeHtml(entry.name)}</span>
            ${isCurrentUser ? `<span class="you-badge">${youText}</span>` : ''}
          </div>
        </td>
        <td class="col-time">
          <span class="time-val">${formatTime(entry.time_seconds)}</span>
        </td>
      </tr>
    `;
  });

  html += `
        </tbody>
      </table>
    </div>
  `;

  containerEl.innerHTML = html;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}
