/**
 * Task Manager (Feature 2)
 * - Live simulated <canvas> line/area graphs (zero external API calls)
 * - CPU: Intel Core i7-14700F
 * - GPU: RTX 4070 Ti Super 16GB
 * - VRAM: 5.0 / 16.0 GB (aligned with real hardware & Solovix)
 * - Solovix Gateway (:11111) status & latency
 * - Open application process list (End Task closes the real window!)
 */

import { playClick } from './sounds.js';
import { icon } from './icons.js';

export function createTaskManagerItem(lang) {
  const isEn = lang === 'en';
  return {
    id: 'taskmgr',
    title: isEn ? 'Task Manager' : 'Görev Yöneticisi',
    short: isEn ? 'Task Mgr' : 'Görev Yön.',
    icon: icon('chart', '1.3em'),
    bg: 'linear-gradient(135deg, #0EA5E9, #2563EB)',
    lang: 'System',
    type: 'app-taskmgr',
    github: '',
    live: '',
    desc: isEn
      ? 'Sample hardware graphs and open windows.'
      : 'Örnek donanım grafikleri ve açık pencereler.'
  };
}

function drawSparkline(canvas, values, maxVal, color, fillRgba) {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(120, Math.round(rect.width || 220));
  const h = Math.max(46, Math.round(rect.height || 62));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Grid lines
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = (h / 4) * i;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  for (let i = 1; i < 6; i++) {
    const x = (w / 6) * i;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }

  if (values.length < 2) return;

  const stepX = w / (values.length - 1);
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = i * stepX;
    const y = h - Math.min(1, Math.max(0, v / maxVal)) * (h - 6) - 3;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = fillRgba;
  ctx.fill();
}

export function mountTaskManagerApp(container, { getLang, getOpenProcesses, closeWindowById }) {
  const HIST = 32;
  const cpuHist = Array.from({ length: HIST }, (_, i) => 14 + Math.sin(i * 0.4) * 6 + Math.random() * 5);
  const gpuHist = Array.from({ length: HIST }, (_, i) => 22 + Math.cos(i * 0.3) * 8 + Math.random() * 5);
  const vramHist = Array.from({ length: HIST }, () => 5.0 + (Math.random() - 0.5) * 0.2);
  const netHist = Array.from({ length: HIST }, () => 8 + Math.random() * 10);

  let activeTab = 'perf'; // 'perf' | 'proc'

  function render() {
    const isEn = getLang() === 'en';
    const procs = getOpenProcesses();

    container.innerHTML = `
      <div class="tm-shell">
        <div class="tm-tabs" role="tablist">
          <button type="button" class="tm-tab ${activeTab === 'perf' ? 'active' : ''}" data-tm-tab="perf" role="tab" aria-selected="${activeTab === 'perf'}">
            ${isEn ? 'Performance' : 'Performans'}
          </button>
          <button type="button" class="tm-tab ${activeTab === 'proc' ? 'active' : ''}" data-tm-tab="proc" role="tab" aria-selected="${activeTab === 'proc'}">
            ${isEn ? 'Processes' : 'Süreçler'}
          </button>
        </div>

        <div class="tm-body" ${activeTab === 'perf' ? '' : 'hidden'}>
          <div class="tm-grid">
            <div class="tm-card">
              <div class="tm-card-head">
                <div>
                  <div class="tm-label">CPU</div>
                  <div class="tm-sub">Intel Core i7-14700F</div>
                </div>
                <strong class="tm-val" id="tm-cpu-val">--%</strong>
              </div>
              <canvas class="tm-canvas" id="tm-cpu-canvas"></canvas>
            </div>

            <div class="tm-card">
              <div class="tm-card-head">
                <div>
                  <div class="tm-label">GPU</div>
                  <div class="tm-sub">RTX 4070 Ti Super 16GB</div>
                </div>
                <strong class="tm-val" id="tm-gpu-val">--%</strong>
              </div>
              <canvas class="tm-canvas" id="tm-gpu-canvas"></canvas>
            </div>

            <div class="tm-card">
              <div class="tm-card-head">
                <div>
                  <div class="tm-label">VRAM</div>
                  <div class="tm-sub">${isEn ? 'Local LLM Allocation' : 'Yerel LLM Kullanımı'}</div>
                </div>
                <strong class="tm-val" id="tm-vram-val">5.0 / 16.0 GB</strong>
              </div>
              <canvas class="tm-canvas" id="tm-vram-canvas"></canvas>
            </div>

            <div class="tm-card">
              <div class="tm-card-head">
                <div>
                  <div class="tm-label">Solovix Gateway</div>
                  <div class="tm-sub">127.0.0.1:11111</div>
                </div>
                <strong class="tm-val" id="tm-net-val">-- ms</strong>
              </div>
              <canvas class="tm-canvas" id="tm-net-canvas"></canvas>
            </div>
          </div>
          <p class="tm-note">${isEn ? 'The graphs show sample data.' : 'Grafikler örnek veri gösterir.'}</p>
        </div>

        <div class="tm-proc-wrap" ${activeTab === 'proc' ? '' : 'hidden'}>
          <div class="tm-proc-head">
            <span>${isEn ? 'Application' : 'Uygulama'}</span>
            <span>${isEn ? 'Status' : 'Durum'}</span>
            <span>${isEn ? 'Action' : 'İşlem'}</span>
          </div>
          <div class="tm-proc-list">
            ${procs.length ? procs.map(p => `
              <div class="tm-proc-row">
                <span class="tm-proc-name">${p.icon || '◻'} <strong>${p.title}</strong></span>
                <span class="tm-proc-state">${p.minimized ? (isEn ? 'Minimized' : 'Küçültüldü') : (isEn ? 'Running' : 'Çalışıyor')}</span>
                <button type="button" class="tm-end-btn" data-end-id="${p.id}">
                  ${isEn ? 'End Task' : 'Sonlandır'}
                </button>
              </div>
            `).join('') : `<div class="tm-empty">${isEn ? 'No active application windows.' : 'Açık uygulama penceresi yok.'}</div>`}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-tm-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tmTab;
        playClick();
        render();
        drawAll();
      });
    });

    container.querySelectorAll('[data-end-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.endId;
        playClick();
        closeWindowById(id);
      });
    });

    if (activeTab === 'perf') drawAll();
  }

  function drawAll() {
    const cpuC = container.querySelector('#tm-cpu-canvas');
    const gpuC = container.querySelector('#tm-gpu-canvas');
    const vramC = container.querySelector('#tm-vram-canvas');
    const netC = container.querySelector('#tm-net-canvas');
    const cpuV = container.querySelector('#tm-cpu-val');
    const gpuV = container.querySelector('#tm-gpu-val');
    const vramV = container.querySelector('#tm-vram-val');
    const netV = container.querySelector('#tm-net-val');

    const lastCpu = cpuHist[cpuHist.length - 1];
    const lastGpu = gpuHist[gpuHist.length - 1];
    const lastVram = vramHist[vramHist.length - 1];
    const lastNet = netHist[netHist.length - 1];

    if (cpuV) cpuV.textContent = `${Math.round(lastCpu)}%`;
    if (gpuV) gpuV.textContent = `${Math.round(lastGpu)}%`;
    if (vramV) vramV.textContent = `${lastVram.toFixed(1)} / 16.0 GB`;
    if (netV) netV.textContent = `${Math.round(lastNet)} ms`;

    drawSparkline(cpuC, cpuHist, 100, '#38BDF8', 'rgba(56,189,248,0.18)');
    drawSparkline(gpuC, gpuHist, 100, '#34D399', 'rgba(52,211,153,0.18)');
    drawSparkline(vramC, vramHist, 16, '#A78BFA', 'rgba(167,139,250,0.20)');
    drawSparkline(netC, netHist, 40, '#FBBF24', 'rgba(251,191,36,0.18)');
  }

  function tick() {
    const push = (arr, next) => { arr.push(next); if (arr.length > HIST) arr.shift(); };
    const prevCpu = cpuHist[cpuHist.length - 1];
    const prevGpu = gpuHist[gpuHist.length - 1];
    const prevVram = vramHist[vramHist.length - 1];

    push(cpuHist, Math.max(6, Math.min(82, prevCpu + (Math.random() - 0.48) * 11)));
    push(gpuHist, Math.max(10, Math.min(88, prevGpu + (Math.random() - 0.48) * 12)));
    push(vramHist, Math.max(4.4, Math.min(6.4, prevVram + (Math.random() - 0.5) * 0.16)));
    push(netHist, Math.max(4, Math.min(28, 10 + Math.random() * 11)));

    if (activeTab === 'perf') drawAll();
  }

  const onWindowsChanged = () => {
    if (activeTab === 'proc') {
      render();
    } else {
      const tabBtn = container.querySelector('[data-tm-tab="proc"]');
      if (tabBtn) {
        const isEn = getLang() === 'en';
        tabBtn.textContent = isEn ? 'Processes' : 'Süreçler';
      }
    }
  };
  const onLang = () => render();

  render();
  const intervalId = setInterval(tick, 800);
  document.addEventListener('win11WindowsChanged', onWindowsChanged);
  document.addEventListener('languageChanged', onLang);

  return () => {
    clearInterval(intervalId);
    document.removeEventListener('win11WindowsChanged', onWindowsChanged);
    document.removeEventListener('languageChanged', onLang);
  };
}
