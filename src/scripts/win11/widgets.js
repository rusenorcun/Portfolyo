/**
 * Desktop widgets: a clock that follows the real sun over Denizli, live answers
 * from my own server, a project browser and a small request trace.
 * They sit under the icons and windows, and pause while nobody can see them.
 */

import { icon } from './icons.js';
import { playClick } from './sounds.js';
import { getCookie, setCookie, deleteCookie } from './cookies.js';
import { HOME, skyState, moonPhase } from './sky-clock.js';
import { watchServices, renderServiceRows } from './service-status.js';
import { FLOWS, renderFlowSvg, animateHop } from './request-flows.js';

const HIDDEN_COOKIE = 'rorcun_win11_widgets_hidden_v1';

const hhmm = d => d.toLocaleTimeString('tr-TR', { timeZone: HOME.zone, hour: '2-digit', minute: '2-digit', hour12: false });

function moonPath(phase, r) {
  // Lit half plus the terminator, drawn as an ellipse arc
  const waxing = phase < 0.5;
  const k = Math.cos(phase * Math.PI * 2);
  const side = waxing ? 1 : 0;
  const bulge = k > 0 ? 1 - side : side;
  return `M0 ${-r}A${r} ${r} 0 0 ${side} 0 ${r}A${Math.abs(k) * r} ${r} 0 0 ${bulge} 0 ${-r}Z`;
}

function moonName(phase, isEn) {
  const names = isEn
    ? ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent']
    : ['Yeni ay', 'Hilal', 'İlk dördün', 'Şişkin ay', 'Dolunay', 'Küçülen ay', 'Son dördün', 'Son hilal'];
  return names[Math.round(phase * 8) % 8];
}

function skyHtml(lang) {
  const isEn = lang === 'en';
  const now = new Date();
  const sky = skyState(now);
  const phase = moonPhase(now);
  const a = Math.PI * (1 - sky.progress);
  const x = 120 + Math.cos(a) * 96, y = 84 - Math.sin(a) * 66;
  const body = sky.isDay
    ? `<circle cx="${x}" cy="${y}" r="9" fill="#F7C63F"/>`
    : `<g transform="translate(${x} ${y})"><circle r="9" fill="#31485A"/><path d="${moonPath(phase, 9)}" fill="#F6E3A1"/></g>`;
  const date = now.toLocaleDateString(isEn ? 'en-GB' : 'tr-TR', { timeZone: HOME.zone, weekday: 'long', day: 'numeric', month: 'long' });
  return `
    <h4>Denizli<span>${moonName(phase, isEn)}</span></h4>
    <div class="wx-clock"><strong>${hhmm(now)}</strong><span>${date}</span></div>
    <svg class="wx-arc" viewBox="0 0 240 92" aria-hidden="true">
      <path d="M24 84A96 66 0 0 1 216 84" class="wx-arc-line"/><path d="M8 84H232" class="wx-arc-ground"/>${body}
    </svg>
    <div class="wx-sun">
      <span>${isEn ? 'Sunrise' : 'Gün doğumu'} <b>${hhmm(sky.rise)}</b></span>
      <span>${isEn ? 'Sunset' : 'Gün batımı'} <b>${hhmm(sky.set)}</b></span>
    </div>`;
}

/** Runs `cb(true|false)` whenever the laptop screen becomes watchable or not. */
export function watchAwake(stage, cb) {
  let last = null;
  const check = () => {
    const awake = stage.classList.contains('is-ready') && !document.hidden;
    if (awake !== last) cb(last = awake);
  };
  new MutationObserver(check).observe(stage, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', check);
  check();
}

/** Fills `root` with the widgets. Used on the desktop and in the widgets window. */
export function mountWidgets(root, { getLang, repos, localize, iconHtml, onOpenApp }) {
  let pick = 0;
  let clockTimer = 0;
  let unwatch = null;
  let cancelHop = () => {};
  let hopTimer = 0;
  let hop = 0;
  let running = false;
  const flow = FLOWS[0];

  function renderProject() {
    const el = root.querySelector('[data-wx-project]');
    const isEn = getLang() === 'en';
    const repo = localize(repos[pick]);
    el.innerHTML = `
      <div class="wx-project">
        ${iconHtml(repo, 46, 11)}
        <div>
          <strong>${repo.title}</strong><em>${repo.lang}</em>
          <p>${repo.desc}</p>
        </div>
      </div>
      <div class="wx-foot">
        <button type="button" class="win11-link-btn" data-wx-open>${isEn ? 'Open' : 'Aç'}</button>
        <a class="win11-link-btn ghost" href="${repo.github}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <span class="wx-count">${pick + 1} / ${repos.length}</span>
        <button type="button" class="wx-step" data-wx-go="-1" aria-label="${isEn ? 'Previous project' : 'Önceki proje'}">‹</button>
        <button type="button" class="wx-step" data-wx-go="1" aria-label="${isEn ? 'Next project' : 'Sonraki proje'}">›</button>
      </div>`;
    el.querySelector('[data-wx-open]').addEventListener('click', () => onOpenApp(repo.id));
    el.querySelectorAll('[data-wx-go]').forEach(btn => btn.addEventListener('click', () => {
      const dir = btn.dataset.wxGo;
      pick = (pick + Number(dir) + repos.length) % repos.length;
      playClick();
      renderProject();
      el.querySelector(`[data-wx-go="${dir}"]`).focus({ preventScroll: true });
    }));
  }

  const renderSky = () => { root.querySelector('[data-wx-sky]').innerHTML = skyHtml(getLang()); };
  const renderStatus = () => { root.querySelector('[data-wx-status]').innerHTML = renderServiceRows(getLang()); };

  function trace() {
    const svg = root.querySelector('.fl-svg');
    if (!running || !svg) return;
    cancelHop = animateHop(svg, flow, hop, {
      duration: 1300,
      onDone: () => {
        hopTimer = setTimeout(() => {
          hop = (hop + 1) % flow.steps.length;
          trace();
        }, 500);
      }
    });
  }

  function pause() {
    running = false;
    clearInterval(clockTimer);
    clearTimeout(hopTimer);
    cancelHop();
    if (unwatch) unwatch();
    unwatch = null;
  }

  function resume() {
    if (running) return;
    running = true;
    renderSky();
    clockTimer = setInterval(renderSky, 10000);
    unwatch = watchServices(renderStatus);
    trace();
  }

  function render() {
    const lang = getLang();
    const isEn = lang === 'en';
    const wasRunning = running;
    pause();
    root.innerHTML = `
      <section class="wx-card wx-sky"><div data-wx-sky></div></section>
      <section class="wx-card wx-status">
        <h4>${isEn ? 'My server, from your browser' : 'Sunucum, sizin tarayıcınızdan'}</h4>
        <div data-wx-status></div>
      </section>
      <section class="wx-card wx-spot"><h4>${isEn ? 'Projects' : 'Projeler'}</h4><div data-wx-project></div></section>
      <button type="button" class="wx-card wx-flow" data-wx-flow>
        <h4>${isEn ? 'The path of a chat message' : 'Bir sohbet mesajının yolu'}</h4>
        ${renderFlowSvg(flow, lang)}
      </button>`;
    root.querySelector('[data-wx-flow]').addEventListener('click', () => onOpenApp('flow', flow.id));
    renderSky();
    renderStatus();
    renderProject();
    if (wasRunning) resume();
  }

  render();
  return { relang: render, pause, resume, cleanup: pause };
}

/** The board on the first desktop. */
export function initWidgetBoard({ desk, stage, ...deps }) {
  const layer = document.createElement('div');
  layer.className = 'wx-layer';
  layer.innerHTML = '<div class="wx-board"></div>';
  desk.prepend(layer);
  const board = mountWidgets(layer.firstElementChild, deps);

  let hidden = getCookie(HIDDEN_COOKIE) === '1';
  let awake = false;
  let onDesk = true;
  let cramped = false;
  let changed = () => {};
  const small = window.matchMedia('(max-width: 768px)');

  function sync() {
    layer.hidden = hidden || cramped;
    if (awake && onDesk && !hidden && !cramped && !small.matches) board.resume();
    else board.pause();
  }

  watchAwake(stage, (on) => { awake = on; sync(); });
  document.addEventListener('win11DeskChanged', (e) => { onDesk = e.detail.desk === 1; sync(); });
  document.addEventListener('languageChanged', () => board.relang());
  small.addEventListener('change', sync);
  sync();

  return {
    isHidden: () => hidden,
    toggle() {
      hidden = !hidden;
      setCookie(HIDDEN_COOKIE, hidden ? '1' : '0');
      sync();
      changed();
    },
    /** Rectangles the icons have to stay out of, relative to the desk */
    getCardRects() {
      const el = layer.firstElementChild;
      return [...el.children].filter(c => c.offsetWidth).map(c => (
        { x: el.offsetLeft + c.offsetLeft, y: el.offsetTop + c.offsetTop, w: c.offsetWidth, h: c.offsetHeight }));
    },
    /** No room for widgets next to the icons */
    setCramped(on) {
      if (on === cramped) return;
      cramped = on;
      sync();
    },
    onChange(cb) { changed = cb; },
    reset() {
      hidden = false;
      deleteCookie(HIDDEN_COOKIE);
      sync();
    }
  };
}

export function createWidgetsItem(lang) {
  const isEn = lang === 'en';
  return {
    id: 'widgets',
    title: isEn ? 'Widgets' : 'Pencere Öğeleri',
    short: isEn ? 'Widgets' : 'Öğeler',
    icon: icon('widgets', '1.3em'),
    bg: '#1D4ED8',
    lang: isEn ? 'Live' : 'Canlı',
    type: 'app-widgets',
    github: '',
    live: '',
    desc: isEn ? 'Clock, live server status and projects in one window.' : 'Saat, canlı sunucu durumu ve projeler tek pencerede.'
  };
}
