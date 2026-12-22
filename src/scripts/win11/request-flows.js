/**
 * Request tracer: follows one request through each of my systems, hop by hop.
 * Every step describes what the code in the linked repo or the Caddyfile does.
 */

import { icon } from './icons.js';

const T = (tr, en) => ({ tr, en });

// Node positions are in a 640 x 260 space
export const FLOWS = [
  {
    id: 'chat',
    name: T('LocalAgent sohbeti', 'LocalAgent chat'),
    open: 'localagent',
    nodes: {
      user: { x: 70, y: 130, icon: 'globe', label: T('Tarayıcı', 'Browser') },
      caddy: { x: 200, y: 130, icon: 'lock', label: T('Caddy', 'Caddy') },
      api: { x: 335, y: 130, icon: 'server', label: T('FastAPI', 'FastAPI') },
      llm: { x: 470, y: 60, icon: 'layers', label: T('Ollama', 'Ollama') },
      gpu: { x: 570, y: 195, icon: 'chip', label: T('RTX 4070 Ti S', 'RTX 4070 Ti S') }
    },
    steps: [
      ['user', 'caddy', 'HTTPS', T('Mesaj agent.rorcun.com adresine gider. Sertifikayı Caddy kendisi alıp yeniler.', 'The message goes to agent.rorcun.com. Caddy gets and renews the certificate itself.')],
      ['caddy', 'api', 'proxy', T('Caddy isteği arkadaki FastAPI servisine aktarır. Servis oturumu JWT ile doğrular.', 'Caddy passes the request to the FastAPI service, which checks the session with a JWT.')],
      ['api', 'gpu', 'Wake-on-LAN', T('Siteler küçük bir sunucuda durur, ekran kartı ayrı bir bilgisayardadır. O bilgisayar kapalıysa sunucu onu ağdan uyandırır.', 'The sites live on a small server and the graphics card is in another PC. If that PC is off, the server wakes it over the network.')],
      ['api', 'llm', '/api/chat', T('Sohbet geçmişi Ollama\'ya "stream" açık olarak gönderilir.', 'The chat history goes to Ollama with streaming turned on.')],
      ['llm', 'gpu', 'CUDA', T('Model kendi ekran kartımda çalışır. Metin dışarıdaki bir yapay zekâ servisine gitmez.', 'The model runs on my own graphics card. The text never goes to an outside AI service.')],
      ['llm', 'api', 'JSON', T('Üretilen her parça ayrı bir JSON satırı olarak geri okunur.', 'Each generated piece is read back as its own line of JSON.')],
      ['api', 'user', 'SSE', T('Parçalar SSE ile tarayıcıya akar. Yanıtın bitmesi beklenmez.', 'The pieces stream to the browser over SSE, without waiting for the full answer.')]
    ]
  },
  {
    id: 'books',
    name: T('kitappla araması', 'kitappla search'),
    open: 'kitappla',
    nodes: {
      web: { x: 80, y: 60, icon: 'globe', label: T('Web', 'Web') },
      app: { x: 80, y: 195, icon: 'phone', label: T('Android', 'Android') },
      caddy: { x: 235, y: 130, icon: 'lock', label: T('Caddy', 'Caddy') },
      api: { x: 400, y: 130, icon: 'server', label: T('Spring Boot', 'Spring Boot') },
      db: { x: 560, y: 130, icon: 'database', label: T('PostgreSQL', 'PostgreSQL') }
    },
    steps: [
      ['app', 'caddy', 'GET /books', T('Android uygulaması /api/v1/books adresine arama metnini gönderir.', 'The Android app sends the search text to /api/v1/books.')],
      ['caddy', 'api', 'proxy', T('Caddy tarayıcı botlarının yokladığı yolları 404 ile keser, kalanını konteynere aktarır.', 'Caddy answers scanner paths with 404 and passes the rest to the container.')],
      ['api', 'db', 'SELECT', T('Sonuç sayısı 1 ile 50 arasında tutulur, sonra sorgu çalışır. Şemayı Flyway yönetir.', 'The result count is kept between 1 and 50, then the query runs. Flyway manages the schema.')],
      ['db', 'api', 'Book', T('Kayıtlar entity olarak döner ve dışarıya açılacak alanlarla BookDto\'ya çevrilir.', 'Rows come back as entities and are mapped to a BookDto with only the public fields.')],
      ['api', 'app', 'JSON', T('Web sitesi ve Android uygulaması aynı arka uçtan beslenir.', 'The website and the Android app share the same backend.')]
    ]
  },
  {
    id: 'slab',
    name: T('Slab numarası okuma', 'Slab number reading'),
    open: 'slab-lab',
    nodes: {
      op: { x: 70, y: 130, icon: 'user', label: T('Operatör', 'Operator') },
      api: { x: 230, y: 130, icon: 'server', label: T('Spring Boot', 'Spring Boot') },
      ocr: { x: 400, y: 60, icon: 'server', label: T('FastAPI', 'FastAPI') },
      yolo: { x: 560, y: 60, icon: 'scan', label: T('YOLOv8s', 'YOLOv8s') },
      db: { x: 400, y: 205, icon: 'database', label: T('MySQL 8', 'MySQL 8') }
    },
    steps: [
      ['op', 'api', 'JPEG', T('Üretim hattından gelen görüntü panele yüklenir. Boş dosya daha burada reddedilir.', 'An image from the production line is uploaded to the panel. Empty files stop here.')],
      ['api', 'ocr', '/process', T('OcrService görüntüyü Python servisine yollar. 18 saniyede yanıt gelmezse isteği keser.', 'OcrService sends the image to the Python service and gives up after 18 seconds.')],
      ['ocr', 'yolo', 'tensor', T('Yalnızca JPEG, PNG ve WebP kabul edilir. YOLOv8s numaranın yerini bulur, ardından metin okunur.', 'Only JPEG, PNG and WebP are accepted. YOLOv8s finds the number, then the text is read.')],
      ['yolo', 'ocr', 'conf', T('Güven skoru en yüksek okuma seçilir.', 'The reading with the highest confidence is picked.')],
      ['ocr', 'api', 'JSON', T('Slab numarası ve güven skoru Spring Boot\'a döner.', 'The slab number and its confidence go back to Spring Boot.')],
      ['api', 'db', 'INSERT', T('Skor 0,72 ve üzerindeyse kayıt MySQL\'e yazılır.', 'The record is written to MySQL when the score is 0.72 or higher.')]
    ]
  },
  {
    id: 'form',
    name: T('Bu sitenin iletişim formu', 'This site\'s contact form'),
    open: null,
    nodes: {
      user: { x: 80, y: 130, icon: 'globe', label: T('Tarayıcı', 'Browser') },
      caddy: { x: 240, y: 130, icon: 'lock', label: T('Caddy', 'Caddy') },
      api: { x: 405, y: 130, icon: 'server', label: T('FastAPI', 'FastAPI') },
      db: { x: 560, y: 130, icon: 'database', label: T('SQLite', 'SQLite') }
    },
    steps: [
      ['user', 'caddy', 'POST', T('Form /api/messages adresine gider. Caddy 64 KB üstündeki istekleri geri çevirir.', 'The form posts to /api/messages. Caddy turns away anything over 64 KB.')],
      ['caddy', 'api', 'proxy', T('FastAPI alanları doğrular ve aynı kişiden gelen mesaj sayısını sınırlar.', 'FastAPI validates the fields and limits how many messages one person can send.')],
      ['api', 'db', 'INSERT', T('Mesaj, konteyner yenilense de silinmeyen bir Docker biriminde saklanır.', 'The message is stored on a Docker volume that survives container updates.')],
      ['api', 'user', '201', T('Tarayıcı kaydedildi yanıtını alır. Araya üçüncü taraf bir form servisi girmez.', 'The browser gets the saved response. No third-party form service is involved.')]
    ]
  }
];

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const NODE_R = 25;

function edgePath(flow, a, b) {
  const p = flow.nodes[a], q = flow.nodes[b];
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
  // Hops that skip a node bend around it
  const between = Object.entries(flow.nodes).some(([id, n]) => {
    if (id === a || id === b) return false;
    const t = ((n.x - p.x) * ux + (n.y - p.y) * uy);
    return t > 0 && t < len && Math.abs((n.x - p.x) * uy - (n.y - p.y) * ux) < NODE_R;
  });
  const sx = p.x + ux * NODE_R, sy = p.y + uy * NODE_R;
  const ex = q.x - ux * NODE_R, ey = q.y - uy * NODE_R;
  if (!between) return `M${sx} ${sy}L${ex} ${ey}`;
  const mx = (p.x + q.x) / 2, my = Math.max(p.y, q.y) + 118;
  return `M${p.x} ${p.y + NODE_R}Q${mx} ${my} ${q.x} ${q.y + NODE_R}`;
}

const edgeKey = (a, b) => [a, b].sort().join('-');

export function renderFlowSvg(flow, lang) {
  const seen = new Set();
  const edges = flow.steps.filter(([a, b]) => {
    const key = edgeKey(a, b);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(([a, b]) => `<path class="fl-edge" data-edge="${edgeKey(a, b)}" d="${edgePath(flow, a, b)}"/>`).join('');
  const nodes = Object.entries(flow.nodes).map(([id, n]) => `
    <g class="fl-node" data-node="${id}" transform="translate(${n.x} ${n.y})">
      <rect x="${-NODE_R}" y="${-NODE_R}" width="${NODE_R * 2}" height="${NODE_R * 2}" rx="13"/>
      <g transform="translate(-11 -11)">${icon(n.icon, 22)}</g>
      <text y="${NODE_R + 16}">${n.label[lang]}</text>
    </g>`).join('');
  // Crop to the nodes, their labels and the hop that bends below them
  const ys = Object.values(flow.nodes).map(n => n.y);
  const top = Math.min(...ys) - NODE_R - 22;
  const bottom = Math.max(Math.max(...ys) + NODE_R + 24, Math.min(...ys.filter(y => y >= 100)) + 82);
  return `<svg class="fl-svg" viewBox="10 ${top} 620 ${bottom - top}" role="img" aria-label="${flow.name[lang]}">
    ${edges}<path class="fl-live" d=""/>${nodes}
    <g class="fl-packet"><circle r="7"/></g><text class="fl-tag"></text>
  </svg>`;
}

/** Moves the packet over one hop. Returns a cancel function. */
export function animateHop(svg, flow, index, { duration = 1100, onDone } = {}) {
  const [a, b, label] = flow.steps[index];
  const live = svg.querySelector('.fl-live');
  const packet = svg.querySelector('.fl-packet');
  live.setAttribute('d', edgePath(flow, a, b));
  svg.querySelectorAll('.fl-node').forEach(n => {
    n.classList.toggle('from', n.dataset.node === a);
    n.classList.toggle('to', n.dataset.node === b);
  });
  const length = live.getTotalLength();
  const mid = live.getPointAtLength(length / 2);
  const tag = svg.querySelector('.fl-tag');
  tag.textContent = label;
  tag.setAttribute('x', mid.x);
  // Sloped hops need more room above the line
  tag.setAttribute('y', mid.y - 12 - Math.min(16, Math.abs(flow.nodes[a].y - flow.nodes[b].y) * 0.2));
  const put = (p) => {
    const pt = live.getPointAtLength(length * p);
    packet.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
  };
  if (reduced()) {
    put(0.5);
    return () => {};
  }
  let raf = 0;
  const start = performance.now();
  const tick = (now) => {
    const p = Math.max(0, Math.min(1, (now - start) / duration));
    put(p * p * (3 - 2 * p));
    if (p < 1) raf = requestAnimationFrame(tick);
    else if (onDone) onDone();
  };
  put(0);
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

export function createFlowItem(lang) {
  const isEn = lang === 'en';
  return {
    id: 'flow',
    title: isEn ? 'Request Tracer' : 'İstek Takibi',
    short: isEn ? 'Tracer' : 'İstek Takibi',
    icon: icon('route', '1.3em'),
    bg: '#0F766E',
    lang: isEn ? 'Architecture' : 'Mimari',
    type: 'app-flow',
    github: '',
    live: '',
    desc: isEn ? 'Follows a request through my systems step by step.' : 'Bir isteğin sistemlerimdeki yolunu adım adım gösterir.'
  };
}

export function mountFlowApp(container, { getLang, onOpenApp, initialFlow = 'chat' }) {
  let flow = FLOWS.find(f => f.id === initialFlow) || FLOWS[0];
  let step = 0;
  let playing = !reduced();
  let cancelHop = () => {};
  let pause = 0;

  function stop() {
    cancelHop();
    clearTimeout(pause);
  }

  function show(index) {
    stop();
    step = (index + flow.steps.length) % flow.steps.length;
    container.querySelectorAll('[data-fl-step]').forEach((el, i) => {
      el.classList.toggle('active', i === step);
      el.setAttribute('aria-current', i === step ? 'step' : 'false');
      if (i === step) {
        const list = el.closest('.fl-steps');
        list.scrollTo({ top: el.offsetTop - list.clientHeight / 2 + el.clientHeight / 2, behavior: 'smooth' });
      }
    });
    const run = () => {
      cancelHop = animateHop(container.querySelector('.fl-svg'), flow, step, {
        onDone: () => {
          pause = setTimeout(() => (playing ? show(step + 1) : run()), playing ? 1500 : 700);
        }
      });
    };
    run();
  }

  function render() {
    stop();
    const lang = getLang();
    const isEn = lang === 'en';
    container.innerHTML = `
      <div class="fl-app">
        <div class="fl-tabs" role="tablist">
          ${FLOWS.map(f => `<button type="button" role="tab" aria-selected="${f === flow}" class="fl-tab ${f === flow ? 'active' : ''}" data-fl-flow="${f.id}">${f.name[lang]}</button>`).join('')}
        </div>
        <div class="fl-stage">${renderFlowSvg(flow, lang)}</div>
        <ol class="fl-steps">
          ${flow.steps.map(([a, b, , text], i) => `
            <li><button type="button" data-fl-step="${i}">
              <b>${i + 1}</b>
              <span><strong>${flow.nodes[a].label[lang]} → ${flow.nodes[b].label[lang]}</strong>${text[lang]}</span>
            </button></li>`).join('')}
        </ol>
        <div class="fl-bar">
          <button type="button" class="win11-link-btn" data-fl-play>${playing ? (isEn ? 'Pause' : 'Duraklat') : (isEn ? 'Play' : 'Oynat')}</button>
          <button type="button" class="win11-link-btn ghost" data-fl-next>${isEn ? 'Next step' : 'Sonraki adım'}</button>
          ${flow.open ? `<button type="button" class="win11-link-btn ghost" data-fl-open>${flow.open === 'slab-lab' ? (isEn ? 'Try the reader' : 'Okuyucuyu dene') : (isEn ? 'Open the project' : 'Projeyi aç')}</button>` : ''}
        </div>
      </div>`;
    container.querySelectorAll('[data-fl-flow]').forEach(btn => btn.addEventListener('click', () => {
      flow = FLOWS.find(f => f.id === btn.dataset.flFlow);
      step = 0;
      render();
    }));
    // Picking a step holds the trace there
    const hold = (index) => {
      playing = false;
      container.querySelector('[data-fl-play]').textContent = isEn ? 'Play' : 'Oynat';
      show(index);
    };
    container.querySelectorAll('[data-fl-step]').forEach(btn => btn.addEventListener('click', () => hold(Number(btn.dataset.flStep))));
    container.querySelector('[data-fl-next]').addEventListener('click', () => hold(step + 1));
    container.querySelector('[data-fl-play]').addEventListener('click', (e) => {
      playing = !playing;
      e.currentTarget.textContent = playing ? (isEn ? 'Pause' : 'Duraklat') : (isEn ? 'Play' : 'Oynat');
      show(step);
    });
    container.querySelector('[data-fl-open]')?.addEventListener('click', () => onOpenApp(flow.open));
    show(step);
  }

  render();
  return { relang: render, cleanup: stop };
}
