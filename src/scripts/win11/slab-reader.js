/**
 * Slab number reader: a small, real recognition pipeline that runs on a canvas
 * in the visitor's browser. It draws a dirty steel slab with a random number,
 * then reads it back from the pixels alone:
 *   blur -> Otsu threshold -> connected components -> template matching
 * The internship system used YOLOv8s; the window says so.
 */

import { icon } from './icons.js';

const W = 520, H = 132;
const GW = 16, GH = 24;
const COUNT = 6;
const FONT = '700 78px Arial, "Liberation Sans", sans-serif';
export const ACCEPT = 0.72; // same limit as OcrService.java

let templates = null;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Resamples a box of the binary image to a small grid of coverage values
function toGrid(bin, stride, box) {
  const grid = new Float32Array(GW * GH);
  const bw = box.x1 - box.x0 + 1, bh = box.y1 - box.y0 + 1;
  for (let gy = 0; gy < GH; gy++) {
    for (let gx = 0; gx < GW; gx++) {
      const xa = box.x0 + (gx * bw) / GW, xb = box.x0 + ((gx + 1) * bw) / GW;
      const ya = box.y0 + (gy * bh) / GH, yb = box.y0 + ((gy + 1) * bh) / GH;
      let sum = 0, n = 0;
      for (let y = Math.floor(ya); y < Math.max(Math.ceil(yb), Math.floor(ya) + 1); y++) {
        for (let x = Math.floor(xa); x < Math.max(Math.ceil(xb), Math.floor(xa) + 1); x++) {
          sum += bin[y * stride + x];
          n++;
        }
      }
      grid[gy * GW + gx] = sum / n;
    }
  }
  return { grid, aspect: bw / bh };
}

function correlate(a, b) {
  let ma = 0, mb = 0;
  for (let i = 0; i < a.length; i++) { ma += a[i]; mb += b[i]; }
  ma /= a.length;
  mb /= b.length;
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) {
    const da = a[i] - ma, db = b[i] - mb;
    ab += da * db;
    aa += da * da;
    bb += db * db;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

function bounds(bin, w, h) {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!bin[y * w + x]) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1 };
}

function getTemplates() {
  if (templates) return templates;
  templates = Array.from({ length: 10 }, (_, digit) => {
    const c = makeCanvas(80, 110);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.font = FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(String(digit), 40, 55);
    const px = ctx.getImageData(0, 0, 80, 110).data;
    const bin = new Uint8Array(80 * 110);
    for (let i = 0; i < bin.length; i++) bin[i] = px[i * 4 + 3] > 127 ? 1 : 0;
    return toGrid(bin, 80, bounds(bin, 80, 110));
  });
  return templates;
}

export function paintSlab(canvas, number, dirt) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const plate = ctx.createLinearGradient(0, 0, W, H);
  plate.addColorStop(0, '#5E646B');
  plate.addColorStop(0.5, '#474C53');
  plate.addColorStop(1, '#565A5F');
  ctx.fillStyle = plate;
  ctx.fillRect(0, 0, W, H);
  // Rolling marks
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '20,22,25' : '150,155,160'},${Math.random() * 0.1})`;
    ctx.fillRect(0, Math.random() * H, W, Math.random() * 2 + 0.5);
  }
  // Painted digits, each a little off
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...number].forEach((digit, i) => {
    ctx.save();
    ctx.translate(62 + i * 79 + (Math.random() - 0.5) * 6, H / 2 + (Math.random() - 0.5) * 10);
    ctx.rotate((Math.random() - 0.5) * 0.14);
    ctx.fillStyle = `rgba(236,234,222,${0.86 + Math.random() * 0.1})`;
    ctx.fillText(digit, 0, 0);
    ctx.restore();
  });
  // Rust, scratches and grain grow with the dirt level
  for (let i = 0; i < dirt * 34; i++) {
    const x = Math.random() * W, y = Math.random() * H, r = 3 + Math.random() * 12;
    ctx.fillStyle = `rgba(${84 + Math.random() * 40},${52 + Math.random() * 20},34,${0.25 + Math.random() * 0.5 * dirt})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.3 + Math.random() * 0.6), Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < dirt * 12; i++) {
    ctx.strokeStyle = `rgba(48,50,54,${0.4 + Math.random() * 0.5})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.6;
    ctx.beginPath();
    const x = Math.random() * W, y = Math.random() * H;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 160, y + (Math.random() - 0.5) * 60);
    ctx.stroke();
  }
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * (22 + dirt * 95);
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

/** Reads the digits back from the pixels of `canvas`. */
export function readSlab(canvas) {
  const started = performance.now();
  const px = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const size = W * H;
  let gray = new Float32Array(size);
  for (let i = 0; i < size; i++) gray[i] = px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114;

  // Two passes of a 3x3 mean take the grain out before thresholding
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float32Array(size);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let sum = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy < 0 || xx < 0 || yy >= H || xx >= W) continue;
        sum += gray[yy * W + xx];
        n++;
      }
      next[y * W + x] = sum / n;
    }
    gray = next;
  }

  // Otsu: the cut that separates paint from steel best
  const hist = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < size; i++) {
    const v = Math.max(0, Math.min(255, Math.round(gray[i])));
    hist[v]++;
    total += v;
  }
  let cut = 128, best = -1, below = 0, sumBelow = 0;
  for (let t = 0; t < 256; t++) {
    below += hist[t];
    if (!below || below === size) continue;
    sumBelow += t * hist[t];
    const diff = sumBelow / below - (total - sumBelow) / (size - below);
    const between = below * (size - below) * diff * diff;
    if (between > best) { best = between; cut = t; }
  }
  const bin = new Uint8Array(size);
  for (let i = 0; i < size; i++) bin[i] = gray[i] > cut ? 1 : 0;

  // Connected components, keeping the ones about as tall as a digit
  const label = new Int32Array(size);
  const stack = [];
  const parts = [];
  for (let i = 0; i < size; i++) {
    if (!bin[i] || label[i]) continue;
    const id = parts.length + 1;
    const box = { x0: W, y0: H, x1: 0, y1: 0, area: 0 };
    label[i] = id;
    stack.push(i);
    while (stack.length) {
      const p = stack.pop();
      const x = p % W, y = (p / W) | 0;
      box.area++;
      box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
      if (x > 0 && bin[p - 1] && !label[p - 1]) { label[p - 1] = id; stack.push(p - 1); }
      if (x < W - 1 && bin[p + 1] && !label[p + 1]) { label[p + 1] = id; stack.push(p + 1); }
      if (y > 0 && bin[p - W] && !label[p - W]) { label[p - W] = id; stack.push(p - W); }
      if (y < H - 1 && bin[p + W] && !label[p + W]) { label[p + W] = id; stack.push(p + W); }
    }
    parts.push(box);
  }
  const boxes = parts
    .filter(b => b.area > 180 && b.y1 - b.y0 > 34 && b.x1 - b.x0 > 8)
    .sort((a, b) => a.x0 - b.x0);

  const digits = boxes.map((box) => {
    const sample = toGrid(bin, W, box);
    let digit = '?', score = -1;
    getTemplates().forEach((tpl, d) => {
      // The grid stretches every box to the same shape, so width counts separately
      const s = correlate(sample.grid, tpl.grid) - Math.abs(Math.log(sample.aspect / tpl.aspect)) * 0.25;
      if (s > score) { score = s; digit = String(d); }
    });
    return { box, digit, score: Math.max(0, score) };
  });
  const score = digits.length ? digits.reduce((sum, d) => sum + d.score, 0) / digits.length : 0;
  return { digits, text: digits.map(d => d.digit).join(''), score, bin, cut, ms: performance.now() - started };
}

export function randomSlab() {
  return Array.from({ length: COUNT }, () => Math.floor(Math.random() * 10)).join('');
}

export const SLAB_SIZE = { w: W, h: H };

export function createSlabItem(lang) {
  const isEn = lang === 'en';
  return {
    id: 'slab-lab',
    title: isEn ? 'Slab Reader' : 'Slab Okuyucu',
    short: isEn ? 'Slab Reader' : 'Slab Okuyucu',
    icon: icon('scan', '1.3em'),
    bg: '#B45309',
    lang: isEn ? 'Computer vision' : 'Görüntü işleme',
    type: 'app-slab',
    github: '',
    live: '',
    desc: isEn ? 'Reads the number on a dirty steel slab in your browser. OCR demo.' : 'Kirli bir çelik slabın numarasını tarayıcınızda okur. OCR demosu.'
  };
}

export function mountSlabApp(container, { getLang, onOpenApp }) {
  let number = randomSlab();
  let dirt = 0.35;
  let timers = [];

  const clear = () => { timers.forEach(clearTimeout); timers = []; };

  function render() {
    const isEn = getLang() === 'en';
    container.innerHTML = `
      <div class="sb-app">
        <div class="sb-view">
          <canvas class="sb-plate" width="${W}" height="${H}"></canvas>
          <canvas class="sb-marks" width="${W}" height="${H}"></canvas>
          <div class="sb-beam"></div>
        </div>
        <div class="sb-row">
          <figure><canvas class="sb-bin" width="${W}" height="${H}"></canvas><figcaption data-sb-cut></figcaption></figure>
          <div class="sb-digits" data-sb-digits></div>
        </div>
        <div class="sb-result" data-sb-result aria-live="polite"></div>
        <div class="sb-controls">
          <button type="button" class="win11-link-btn" data-sb-new>${isEn ? 'New slab' : 'Yeni slab'}</button>
          <label>${isEn ? 'Dirt' : 'Kir'}<input type="range" min="0" max="100" value="${Math.round(dirt * 100)}" data-sb-dirt></label>
          <button type="button" class="win11-link-btn ghost" data-sb-flow>${isEn ? 'See the real system' : 'Gerçek sistemi gör'}</button>
        </div>
        <p class="sb-note">${isEn
          ? 'This demo reads with Otsu thresholding and template matching. At İsdemir I used YOLOv8s on real line images.'
          : 'Bu demo Otsu eşikleme ve şablon eşleştirmeyle okur. İsdemir\'de gerçek hat görüntülerinde YOLOv8s kullandım.'}</p>
      </div>`;
    container.querySelector('[data-sb-new]').addEventListener('click', () => { number = randomSlab(); scan(); });
    container.querySelector('[data-sb-dirt]').addEventListener('input', (e) => { dirt = e.target.value / 100; scan(true); });
    container.querySelector('[data-sb-flow]').addEventListener('click', () => onOpenApp('flow', 'slab'));
    scan();
  }

  function scan(instant = false) {
    clear();
    const isEn = getLang() === 'en';
    const plate = container.querySelector('.sb-plate');
    const marks = container.querySelector('.sb-marks').getContext('2d');
    const view = container.querySelector('.sb-view');
    const digitsEl = container.querySelector('[data-sb-digits]');
    const resultEl = container.querySelector('[data-sb-result]');
    paintSlab(plate, number, dirt);
    const out = readSlab(plate);

    marks.clearRect(0, 0, W, H);
    digitsEl.innerHTML = '';
    resultEl.innerHTML = '';
    const binCtx = container.querySelector('.sb-bin').getContext('2d');
    const img = binCtx.createImageData(W, H);
    for (let i = 0; i < out.bin.length; i++) {
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = out.bin[i] ? 236 : 18;
      img.data[i * 4 + 3] = 255;
    }
    binCtx.putImageData(img, 0, 0);
    container.querySelector('[data-sb-cut]').textContent = isEn ? `Otsu threshold ${out.cut}` : `Otsu eşiği ${out.cut}`;

    const quick = instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    view.classList.remove('scanning');
    if (!quick) {
      void view.offsetWidth;
      view.classList.add('scanning');
    }
    out.digits.forEach((d, i) => {
      const reveal = () => {
        const { x0, y0, x1, y1 } = d.box;
        marks.strokeStyle = d.score >= ACCEPT ? '#4ADE80' : '#FBBF24';
        marks.lineWidth = 2.5;
        marks.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
        const cell = document.createElement('span');
        cell.className = d.score >= ACCEPT ? 'ok' : 'weak';
        cell.innerHTML = `<b>${d.digit}</b><small>${d.score.toFixed(2)}</small>`;
        digitsEl.appendChild(cell);
      };
      if (quick) reveal();
      else timers.push(setTimeout(reveal, 150 + (d.box.x1 / W) * 900));
    });
    const finish = () => {
      const right = out.text === number;
      const accepted = out.digits.length === COUNT && out.score >= ACCEPT;
      const verdict = right
        ? (isEn ? 'Correct' : 'Doğru')
        : (isEn ? `Wrong, the slab says ${number}` : `Yanlış, slabda ${number} yazıyor`);
      resultEl.innerHTML = `
        <strong>${out.text || (isEn ? 'Unreadable' : 'Okunamadı')}</strong>
        <span class="${right ? 'ok' : 'weak'}">${verdict}</span>
        <span>${isEn ? 'Confidence' : 'Güven'} ${out.score.toFixed(2)}, ${accepted ? (isEn ? 'would be saved' : 'kaydedilirdi') : (isEn ? 'would be rejected' : 'reddedilirdi')}</span>
        <span>${out.ms.toFixed(1)} ms</span>`;
    };
    if (quick) finish();
    else timers.push(setTimeout(finish, 1150));
  }

  render();
  return { relang: () => { clear(); render(); }, cleanup: clear };
}
