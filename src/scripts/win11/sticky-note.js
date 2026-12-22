/**
 * Sticky Notes (Cookie Persisted, Max 3 Open Windows)
 * - Default first-visit note shows non-conflicting desktop shortcuts
 * - Persists in cookie: rorcun_win11_notes_v1 (until cookies are cleared)
 * - Supports drag + resize, color accents, edit, delete/close
 * - Max 3 simultaneously open notes
 */

import { getCookie, setCookie } from './cookies.js';
import { attachWindowDragAndSnap, attachWindowResize } from './window-snap.js';
import { playClick, playNotif } from './sounds.js';
import { icon } from './icons.js';

export const NOTES_COOKIE = 'rorcun_win11_notes_v1';
export const MAX_NOTES = 3;

const NOTE_COLORS = [
  { id: 'amber', labelTr: 'Sarı', labelEn: 'Amber' },
  { id: 'sky', labelTr: 'Mavi', labelEn: 'Sky' },
  { id: 'mint', labelTr: 'Yeşil', labelEn: 'Mint' },
  { id: 'rose', labelTr: 'Pembe', labelEn: 'Rose' }
];

function getDefaultNoteContent(lang) {
  if (lang === 'en') {
    return [
      'Shortcuts',
      'Alt + M  → Task Manager',
      'Alt + T  → Terminal',
      'Alt + G  → Task View',
      'Alt + 1/2/3 → Desktops',
      'Alt + N  → New Sticky Note',
      'Alt + K  → Quick Settings',
      'Esc      → Close Menus'
    ].join('\n');
  }
  return [
    'Kısayollar',
    'Alt + M  → Görev Yöneticisi',
    'Alt + T  → Terminal',
    'Alt + G  → Görev Görünümü',
    'Alt + 1/2/3 → Masaüstleri',
    'Alt + N  → Yeni Hızlı Not',
    'Alt + K  → Hızlı Ayarlar',
    'Esc      → Menüleri Kapat'
  ].join('\n');
}

function showToast(screen, text) {
  let toast = screen.querySelector('.win11-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'win11-toast';
    toast.setAttribute('role', 'status');
    screen.appendChild(toast);
  }
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2600);
}

function loadNotes(lang) {
  const raw = getCookie(NOTES_COOKIE);
  if (raw === null) {
    return [
      {
        id: 'note-shortcuts',
        text: getDefaultNoteContent(lang),
        color: 'amber',
        isDefault: true,
        open: true
      }
    ];
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_NOTES).map((n, idx) => {
      const rawText = typeof n.text === 'string' ? n.text : '';
      const isLegacyDefault = n.id === 'note-shortcuts' && (
        rawText.includes('Kısayollar (Çakışmasız)') ||
        rawText.includes('Shortcuts (Win11 Safe)')
      );
      const isDefault = Boolean(n.isDefault) || isLegacyDefault;
      return {
        id: typeof n.id === 'string' ? n.id : `note-${idx + 1}`,
        text: isDefault ? getDefaultNoteContent(lang) : rawText,
        color: NOTE_COLORS.some(c => c.id === n.color) ? n.color : 'amber',
        isDefault,
        open: n.open !== false
      };
    });
  } catch {
    return [];
  }
}

export function initStickyNotes({ screen, getLang, nextZIndex }) {
  const notesHost = document.getElementById('win11-desk-1') || screen;
  const isDesktop = () => window.innerWidth > 768;
  let notesData = loadNotes(getLang());
  const noteEls = new Map(); // id -> el
  let saveTimer = null;
  let mobileCardEl = null;
  let mobileSheetBackdrop = null;
  let mobileActiveId = notesData[0]?.id || null;
  let wasDesktop = isDesktop();

  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const compact = notesData.slice(0, MAX_NOTES).map(n => ({
        id: n.id,
        text: n.text.slice(0, 600),
        color: n.color,
        isDefault: Boolean(n.isDefault),
        open: Boolean(n.open)
      }));
      setCookie(NOTES_COOKIE, JSON.stringify(compact));
    }, 150);
  }

  function updateCountBadges() {
    const isEn = getLang() === 'en';
    noteEls.forEach((el) => {
      const badge = el.querySelector('.sn-title-text');
      if (badge) {
        badge.textContent = isEn ? 'Sticky Note' : 'Hızlı Not';
      }
    });
  }

  const placed = new WeakMap(); // note element -> { index, at }
  const boxOf = (el) => [el.style.left, el.style.top, el.style.width, el.style.height].join();

  function positionNewNote(el, index) {
    const sw = screen.clientWidth || 1080;
    const sh = screen.clientHeight || 600;
    const isNarrow = sw < 640;
    const w = isNarrow ? Math.min(250, sw - 24) : 258;
    const h = isNarrow ? 210 : 226;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;

    // Bottom left, below the widgets and clear of the icon columns
    const baseLeft = isNarrow
      ? Math.max(12, Math.round((sw - w) / 2))
      : Math.max(112, Math.round(sw * 0.1)) + index * 30;
    const baseTop = isNarrow
      ? Math.max(24, 34 + index * 22)
      : Math.max(18, sh - 36 - h - 14 - index * 26);

    el.style.left = `${baseLeft}px`;
    el.style.top = `${baseTop}px`;
    placed.set(el, { index, at: boxOf(el) });
  }

  // Notes nobody has moved stay in their corner when the desk changes size
  function relayout() {
    noteEls.forEach((el, id) => {
      const p = placed.get(el);
      const untouched = !!p && p.at === boxOf(el);
      if (untouched) positionNewNote(el, p.index);
      // On a tablet-size desk the welcome note would cover the icons
      const isWelcome = notesData.some(n => n.id === id && n.isDefault);
      el.style.display = untouched && isWelcome && screen.clientHeight < 460 ? 'none' : '';
    });
  }

  function mountNoteWindow(note, indexHint = 0) {
    if (noteEls.has(note.id)) {
      const existing = noteEls.get(note.id);
      existing.style.zIndex = nextZIndex();
      return existing;
    }

    const isEn = getLang() === 'en';
    const el = document.createElement('div');
    el.className = `win11-window win11-sticky-note no-snap sn-color-${note.color}`;
    el.dataset.noteId = note.id;
    el.style.zIndex = nextZIndex();

    el.innerHTML = `
      <div class="win11-titlebar sn-head">
        <div class="sn-head-left">
          <span class="sn-title-text">${isEn ? 'Sticky Note' : 'Hızlı Not'}</span>
        </div>
        <div class="sn-colors" role="group" aria-label="${isEn ? 'Note color' : 'Not rengi'}">
          ${NOTE_COLORS.map(c => `
            <button type="button" class="sn-dot sn-dot-${c.id} ${note.color === c.id ? 'active' : ''}" data-sn-color="${c.id}" title="${isEn ? c.labelEn : c.labelTr}" aria-label="${isEn ? c.labelEn : c.labelTr}"></button>
          `).join('')}
        </div>
        <div class="win11-win-controls">
          <button type="button" class="win11-ctrl-btn sn-add" title="${isEn ? 'New note' : 'Yeni not'}">+</button>
          <button type="button" class="win11-ctrl-btn close sn-close" title="${isEn ? 'Close' : 'Kapat'}">✕</button>
        </div>
      </div>
      <div class="sn-body">
        <textarea class="sn-textarea" spellcheck="false" placeholder="${isEn ? 'Write a quick note...' : 'Hızlı bir not yazın...'}"></textarea>
      </div>
    `;

    positionNewNote(el, indexHint);
    const textarea = el.querySelector('.sn-textarea');
    textarea.value = note.text;

    notesHost.appendChild(el);
    noteEls.set(note.id, el);

    el.addEventListener('pointerdown', () => {
      el.style.zIndex = nextZIndex();
    });

    const head = el.querySelector('.sn-head');
    attachWindowDragAndSnap(el, head, screen, () => {
      el.style.zIndex = nextZIndex();
    });
    attachWindowResize(el, screen, { minWidth: 210, minHeight: 160 });

    textarea.addEventListener('input', () => {
      note.text = textarea.value;
      note.isDefault = false;
      persist();
    });

    el.querySelectorAll('[data-sn-color]').forEach(dot => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        const col = dot.dataset.snColor;
        el.classList.remove(...NOTE_COLORS.map(c => `sn-color-${c.id}`));
        el.classList.add(`sn-color-${col}`);
        el.querySelectorAll('[data-sn-color]').forEach(d => d.classList.toggle('active', d.dataset.snColor === col));
        note.color = col;
        playClick();
        persist();
      });
    });

    el.querySelector('.sn-add').addEventListener('click', (e) => {
      e.stopPropagation();
      createNote();
    });

    el.querySelector('.sn-close').addEventListener('click', (e) => {
      e.stopPropagation();
      playClick();
      el.remove();
      noteEls.delete(note.id);
      notesData = notesData.filter(n => n.id !== note.id);
      persist();
      updateCountBadges();
    });

    updateCountBadges();
    return el;
  }

  function escapeAttr(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function ensureMobileActiveNote() {
    const openList = notesData.filter(n => n.open !== false);
    if (!openList.length) {
      mobileActiveId = null;
      return null;
    }
    let found = openList.find(n => n.id === mobileActiveId);
    if (!found) {
      found = openList[0];
      mobileActiveId = found.id;
    }
    return found;
  }

  function renderMobileCard() {
    if (isDesktop()) {
      if (mobileCardEl) { mobileCardEl.remove(); mobileCardEl = null; }
      return;
    }
    const isEn = getLang() === 'en';
    const openList = notesData.filter(n => n.open !== false);
    const active = ensureMobileActiveNote();

    if (!mobileCardEl) {
      mobileCardEl = document.createElement('button');
      mobileCardEl.type = 'button';
      mobileCardEl.className = 'sn-mobile-card';
      mobileCardEl.addEventListener('click', (e) => {
        e.stopPropagation();
        playClick();
        if (!ensureMobileActiveNote()) {
          createNote();
        } else {
          openMobileSheet();
        }
      });
      notesHost.appendChild(mobileCardEl);
    }

    const color = active ? active.color : 'amber';
    mobileCardEl.className = `sn-mobile-card sn-color-${color}`;
    mobileCardEl.setAttribute('aria-label', isEn ? 'Open sticky note' : 'Hızlı notu aç');

    const lines = active
      ? active.text.split('\n').map(l => l.trim()).filter(Boolean)
      : [];
    const preview = lines.length
      ? lines.slice(0, 3).map(l => `<div>${escapeAttr(l)}</div>`).join('')
      : `<div style="opacity:.6;">${isEn ? 'Tap to write...' : 'Yazmak için dokun...'}</div>`;

    const dots = openList.length > 1
      ? `<span class="sn-m-dots">${openList.map(n => `<i class="${n.id === mobileActiveId ? 'active' : ''}"></i>`).join('')}</span>`
      : '';

    mobileCardEl.innerHTML = `
      <div class="sn-m-head">
        <span>${isEn ? 'Note' : 'Not'}</span>
        ${dots}
      </div>
      <div class="sn-m-preview">${preview}</div>
      <span class="sn-m-fold" aria-hidden="true"></span>
    `;
  }

  function closeMobileSheet() {
    if (mobileSheetBackdrop) {
      mobileSheetBackdrop.remove();
      mobileSheetBackdrop = null;
    }
    renderMobileCard();
  }

  function openMobileSheet() {
    if (isDesktop()) return;
    const active = ensureMobileActiveNote();
    if (!active) return;

    if (!mobileSheetBackdrop) {
      mobileSheetBackdrop = document.createElement('div');
      mobileSheetBackdrop.className = 'sn-mobile-backdrop';
      mobileSheetBackdrop.addEventListener('click', (e) => {
        if (e.target === mobileSheetBackdrop) closeMobileSheet();
      });
      screen.appendChild(mobileSheetBackdrop);
    }

    const isEn = getLang() === 'en';
    const openList = notesData.filter(n => n.open !== false);

    mobileSheetBackdrop.innerHTML = `
      <div class="sn-mobile-sheet sn-color-${active.color}" role="dialog" aria-modal="true">
        <div class="sn-ms-head">
          <div class="sn-ms-tabs">
            ${openList.map((n, i) => `
              <button type="button" class="sn-ms-tab ${n.id === active.id ? 'active' : ''}" data-ms-tab="${n.id}">${i + 1}</button>
            `).join('')}
            <button type="button" class="sn-ms-add" id="sn-ms-add" title="${isEn ? 'New note' : 'Yeni not'}">+</button>
          </div>
          <div class="sn-colors">
            ${NOTE_COLORS.map(c => `
              <button type="button" class="sn-dot sn-dot-${c.id} ${active.color === c.id ? 'active' : ''}" data-ms-color="${c.id}" aria-label="${isEn ? c.labelEn : c.labelTr}"></button>
            `).join('')}
          </div>
          <button type="button" class="win11-ctrl-btn sn-ms-del" id="sn-ms-del" title="${isEn ? 'Delete note' : 'Notu sil'}">${icon('trash', 15)}</button>
          <button type="button" class="win11-ctrl-btn close" id="sn-ms-close" title="${isEn ? 'Close' : 'Kapat'}">✕</button>
        </div>
        <textarea class="sn-ms-textarea" id="sn-ms-ta" spellcheck="false" placeholder="${isEn ? 'Write a quick note...' : 'Hızlı bir not yazın...'}"></textarea>
      </div>
    `;

    const sheet = mobileSheetBackdrop.querySelector('.sn-mobile-sheet');
    const ta = mobileSheetBackdrop.querySelector('#sn-ms-ta');
    ta.value = active.text;

    ta.addEventListener('input', () => {
      active.text = ta.value;
      active.isDefault = false;
      persist();
      renderMobileCard();
    });

    mobileSheetBackdrop.querySelectorAll('[data-ms-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        mobileActiveId = btn.dataset.msTab;
        playClick();
        openMobileSheet();
        renderMobileCard();
      });
    });

    mobileSheetBackdrop.querySelectorAll('[data-ms-color]').forEach(dot => {
      dot.addEventListener('click', () => {
        const col = dot.dataset.msColor;
        active.color = col;
        sheet.classList.remove(...NOTE_COLORS.map(c => `sn-color-${c.id}`));
        sheet.classList.add(`sn-color-${col}`);
        mobileSheetBackdrop.querySelectorAll('[data-ms-color]').forEach(d => d.classList.toggle('active', d.dataset.msColor === col));
        playClick();
        persist();
        renderMobileCard();
      });
    });

    mobileSheetBackdrop.querySelector('#sn-ms-add').addEventListener('click', () => {
      createNote();
    });

    mobileSheetBackdrop.querySelector('#sn-ms-del').addEventListener('click', () => {
      playClick();
      notesData = notesData.filter(n => n.id !== active.id);
      persist();
      if (!ensureMobileActiveNote()) {
        closeMobileSheet();
      } else {
        openMobileSheet();
        renderMobileCard();
      }
    });

    mobileSheetBackdrop.querySelector('#sn-ms-close').addEventListener('click', closeMobileSheet);
  }

  function createNote(initialText = '') {
    if (!isDesktop()) {
      const openList = notesData.filter(n => n.open !== false);
      if (openList.length >= MAX_NOTES) {
        playNotif();
        const isEn = getLang() === 'en';
        showToast(
          screen,
          isEn
            ? `Up to ${MAX_NOTES} sticky notes can be open at once.`
            : `En fazla ${MAX_NOTES} hızlı not açık olabilir.`
        );
        openMobileSheet();
        return null;
      }
      const id = `note-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
      const color = NOTE_COLORS[notesData.length % NOTE_COLORS.length].id;
      const note = { id, text: initialText, color, isDefault: false, open: true };
      notesData.push(note);
      mobileActiveId = id;
      playClick();
      persist();
      renderMobileCard();
      openMobileSheet();
      return mobileSheetBackdrop;
    }

    if (noteEls.size >= MAX_NOTES) {
      playNotif();
      const isEn = getLang() === 'en';
      showToast(
        screen,
        isEn
          ? `Up to ${MAX_NOTES} sticky notes can be open at once.`
          : `En fazla ${MAX_NOTES} hızlı not açık olabilir.`
      );
      // Focus the last open note
      const last = Array.from(noteEls.values()).pop();
      if (last) last.style.zIndex = nextZIndex();
      return null;
    }

    const id = `note-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
    const color = NOTE_COLORS[notesData.length % NOTE_COLORS.length].id;
    const note = {
      id,
      text: initialText,
      color,
      isDefault: false,
      open: true
    };
    notesData.push(note);
    playClick();
    const el = mountNoteWindow(note, noteEls.size);
    const ta = el.querySelector('.sn-textarea');
    if (ta) ta.focus();
    persist();
    return el;
  }

  function syncViewportMode() {
    const desk = isDesktop();
    if (desk === wasDesktop) return;
    wasDesktop = desk;
    if (desk) {
      closeMobileSheet();
      if (mobileCardEl) { mobileCardEl.remove(); mobileCardEl = null; }
      notesData.filter(n => n.open !== false).slice(0, MAX_NOTES).forEach((note, idx) => {
        mountNoteWindow(note, idx);
      });
    } else {
      noteEls.forEach(el => el.remove());
      noteEls.clear();
      renderMobileCard();
    }
  }

  // Initial mount: floating windows on desktop, folded mini widget on mobile
  if (isDesktop()) {
    notesData.filter(n => n.open !== false).slice(0, MAX_NOTES).forEach((note, idx) => {
      mountNoteWindow(note, idx);
    });
  } else {
    renderMobileCard();
  }

  window.addEventListener('resize', syncViewportMode);

  // Update default unedited note text + labels when language changes
  function syncLanguage() {
    const lang = getLang();
    const isEn = lang === 'en';
    notesData.forEach(note => {
      if (note.isDefault) {
        note.text = getDefaultNoteContent(lang);
        const el = noteEls.get(note.id);
        const ta = el && el.querySelector('.sn-textarea');
        if (ta) ta.value = note.text;
      }
    });
    noteEls.forEach(el => {
      const ta = el.querySelector('.sn-textarea');
      if (ta) ta.placeholder = isEn ? 'Write a quick note...' : 'Hızlı bir not yazın...';
      const addBtn = el.querySelector('.sn-add');
      if (addBtn) addBtn.title = isEn ? 'New note' : 'Yeni not';
      const closeBtn = el.querySelector('.sn-close');
      if (closeBtn) closeBtn.title = isEn ? 'Close' : 'Kapat';
      NOTE_COLORS.forEach(c => {
        const dot = el.querySelector(`[data-sn-color="${c.id}"]`);
        if (dot) {
          dot.title = isEn ? c.labelEn : c.labelTr;
          dot.setAttribute('aria-label', isEn ? c.labelEn : c.labelTr);
        }
      });
    });
    updateCountBadges();
    if (!isDesktop()) {
      renderMobileCard();
      if (mobileSheetBackdrop) openMobileSheet();
    }
  }

  document.addEventListener('languageChanged', syncLanguage);
  const langObs = new MutationObserver(syncLanguage);
  langObs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  syncLanguage();

  // Persist initial default note on first visit so language/clear works predictably
  if (getCookie(NOTES_COOKIE) === null) {
    persist();
  }

  return {
    createNote,
    relayout,
    getOpenCount: () => noteEls.size,
    showToast: (msg) => showToast(screen, msg)
  };
}
