/**
 * Live reachability of my own sites, measured from the visitor's browser.
 *
 * The requests are opaque (no-cors), so this can only tell that a server
 * answered and how long it took, not what it said. Nothing is shown before the
 * first real answer. One monitor is shared by the widget, the Skills desktop
 * and the terminal; it only polls while somebody is watching.
 */

export const SERVICES = [
  { id: 'localagent', name: 'LocalAgent', host: 'agent.rorcun.com' },
  { id: 'kitappla', name: 'kitappla', host: 'kitap.rorcun.com' },
  { id: 'solovix', name: 'Solovix', host: 'solovix.rorcun.com' },
  { id: 'pollingrate', name: 'PollingRateTest', host: 'polling.rorcun.com' }
];

const HISTORY = 18;
const EVERY_MS = 20000;
const TIMEOUT_MS = 8000;

const state = new Map(SERVICES.map(s => [s.id, { samples: [], up: null, ms: null }]));
const watchers = new Set();
let timer = null;

export async function measure(service) {
  const abort = new AbortController();
  const limit = setTimeout(() => abort.abort(), TIMEOUT_MS);
  const start = performance.now();
  try {
    await fetch(`https://${service.host}/`, {
      mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: abort.signal
    });
    return { up: true, ms: Math.round(performance.now() - start) };
  } catch {
    return { up: false, ms: null };
  } finally {
    clearTimeout(limit);
  }
}

async function poll() {
  await Promise.all(SERVICES.map(async (service) => {
    const result = await measure(service);
    const s = state.get(service.id);
    s.up = result.up;
    s.ms = result.ms;
    s.samples = [...s.samples, result.ms].slice(-HISTORY);
    watchers.forEach(cb => cb(state));
  }));
}

/** Calls `cb` with every new sample until the returned function is called. */
export function watchServices(cb) {
  watchers.add(cb);
  cb(state);
  if (!timer) {
    poll();
    timer = setInterval(poll, EVERY_MS);
  }
  return () => {
    watchers.delete(cb);
    if (!watchers.size) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function sparkline(samples) {
  const w = 92, h = 22;
  const values = samples.filter(v => v !== null);
  if (values.length < 2) return `<svg class="st-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"></svg>`;
  const max = Math.max(...values), min = Math.min(...values);
  // The line always fills the width, so two samples are readable too
  const step = (w - 4) / (samples.length - 1);
  const points = samples.map((v, i) => (v === null ? null
    : `${(2 + i * step).toFixed(1)},${(h - 3 - ((v - min) / Math.max(1, max - min)) * (h - 6)).toFixed(1)}`)).filter(Boolean);
  return `<svg class="st-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${points.join(' ')}"/></svg>`;
}

export function renderServiceRows(lang) {
  const isEn = lang === 'en';
  return SERVICES.map((service) => {
    const s = state.get(service.id);
    const label = s.up === null
      ? (isEn ? 'measuring' : 'ölçülüyor')
      : s.up ? `${s.ms} ms` : (isEn ? 'no answer' : 'yanıt yok');
    return `
      <a class="st-row" href="https://${service.host}" target="_blank" rel="noopener noreferrer">
        <i class="st-dot ${s.up === null ? '' : s.up ? 'up' : 'down'}"></i>
        <span class="st-name">${service.name}<small>${service.host}</small></span>
        ${sparkline(s.samples)}
        <b class="st-ms">${label}</b>
      </a>`;
  }).join('');
}
