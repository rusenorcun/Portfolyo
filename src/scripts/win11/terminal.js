/**
 * Windows Terminal / PowerShell (Feature 3)
 * - Single-instance window opened via >_ taskbar icon, Start Menu, or Alt+T
 * - Commands: help, whoami, neofetch, projects, skills, about, contact, cv,
 *             open <project>, desk <1|2|3>, theme [dark|light], ping, ek <root>, clear
 * - Supports Up/Down command history, Tab autocomplete, partial match for open
 */

import { playClick } from './sounds.js';
import { SERVICES, measure } from './service-status.js';
import { ROOTS, inflect } from './turkish-suffixes.js';

const COMMANDS = [
  'help', 'whoami', 'neofetch', 'projects', 'skills',
  'about', 'contact', 'cv', 'open', 'desk', 'theme', 'ping', 'ek', 'clear'
];

export function createTerminalItem(lang) {
  const isEn = lang === 'en';
  return {
    id: 'terminal',
    title: 'Windows PowerShell',
    short: 'Terminal',
    icon: '>_',
    bg: 'linear-gradient(135deg, #1E293B, #0F172A)',
    lang: 'PowerShell',
    type: 'app-terminal',
    github: '',
    live: '',
    desc: isEn
      ? 'Interactive portfolio shell with autocomplete and history.'
      : 'Otomatik tamamlama ve komut geçmişli etkileşimli terminal.'
  };
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function mountTerminalApp(container, {
  getLang,
  repos,
  onOpenApp,
  onSwitchDesk,
  onToggleTheme,
  onSetTheme,
  onOpenNote,
  onScrollContact
}) {
  const history = [];
  let histIdx = 0;

  const extraTargets = [
    { id: 'flow', aliases: ['flow', 'istek', 'mimari', 'request', 'architecture'] },
    { id: 'slab-lab', aliases: ['slab', 'ocr-demo'] },
    { id: 'widgets', aliases: ['widgets', 'öğeler', 'ogeler'] },
    { id: 'taskmgr', aliases: ['taskmgr', 'task', 'gorev', 'görev', 'taskmanager'] },
    { id: 'recycle-bin', aliases: ['recycle', 'trash', 'cop', 'çöp', 'archive', 'arsiv'] },
    { id: 'cv-folder', aliases: ['cv', 'explorer', 'resume'] },
    { id: 'vscode', aliases: ['vscode', 'code', 'readme'] },
    { id: 'settings', aliases: ['settings', 'ayarlar', 'about', 'hakkimda'] },
    { id: 'note', aliases: ['note', 'not', 'sticky'] }
  ];

  function allOpenNames() {
    return [
      ...repos.map(r => r.id),
      'flow', 'slab-lab', 'widgets', 'taskmgr', 'recycle-bin', 'cv-folder', 'vscode', 'settings', 'note'
    ];
  }

  function welcomeBanner() {
    const isEn = getLang() === 'en';
    return `
      <div class="term-dim">Windows PowerShell</div>
      <div class="term-dim">${isEn ? 'Type' : 'Komutlar için'} <span class="term-accent">help</span> ${isEn ? 'for commands.' : 'yazın.'}</div>
    `;
  }

  container.innerHTML = `
    <div class="term-shell">
      <div class="term-output" id="term-output">${welcomeBanner()}</div>
      <form class="term-input-row" id="term-form" autocomplete="off">
        <span class="term-prompt">PS C:\\rorcun&gt;</span>
        <input type="text" class="term-input" id="term-input" spellcheck="false" autocomplete="off" aria-label="Terminal input" />
      </form>
    </div>
  `;

  const outEl = container.querySelector('#term-output');
  const formEl = container.querySelector('#term-form');
  const inputEl = container.querySelector('#term-input');

  function write(html, cls = 'term-line') {
    const div = document.createElement('div');
    div.className = cls;
    div.innerHTML = html;
    outEl.appendChild(div);
    outEl.scrollTop = outEl.scrollHeight;
  }

  function resolveOpenTarget(raw) {
    const q = raw.trim().toLocaleLowerCase('tr');
    if (!q) return null;

    for (const extra of extraTargets) {
      if (extra.aliases.some(a => a === q || a.startsWith(q))) {
        return { kind: 'extra', id: extra.id };
      }
    }

    const exact = repos.find(r => r.id.toLowerCase() === q || r.short.toLocaleLowerCase('tr') === q || r.title.toLocaleLowerCase('tr') === q);
    if (exact) return { kind: 'repo', repo: exact };

    const partial = repos.find(r =>
      r.id.toLowerCase().includes(q) ||
      r.short.toLocaleLowerCase('tr').includes(q) ||
      r.title.toLocaleLowerCase('tr').includes(q)
    );
    if (partial) return { kind: 'repo', repo: partial };

    return null;
  }

  function runCommand(line) {
    const trimmed = line.trim();
    const isEn = getLang() === 'en';
    write(`<span class="term-prompt">PS C:\\rorcun&gt;</span> ${esc(line)}`, 'term-line term-echo');
    if (!trimmed) return;

    history.push(trimmed);
    histIdx = history.length;
    playClick();

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    switch (cmd) {
      case 'help':
        write(
          `<div class="term-grid">
            <span><b class="term-accent">whoami</b></span><span>${isEn ? 'Developer summary' : 'Geliştirici özeti'}</span>
            <span><b class="term-accent">neofetch</b></span><span>${isEn ? 'System & server specs' : 'Sistem ve sunucu bilgileri'}</span>
            <span><b class="term-accent">projects</b></span><span>${isEn ? 'List all portfolio repos' : 'Tüm projeleri listele'}</span>
            <span><b class="term-accent">skills</b></span><span>${isEn ? 'Switch to Skills desktop' : 'Yetenekler masaüstüne geç'}</span>
            <span><b class="term-accent">about</b></span><span>${isEn ? 'Switch to Settings / About' : 'Hakkımda / Ayarlar aç'}</span>
            <span><b class="term-accent">contact</b></span><span>${isEn ? 'Jump to contact section' : 'İletişim bölümüne git'}</span>
            <span><b class="term-accent">cv</b></span><span>${isEn ? 'Open CV Explorer folder' : 'CV klasörünü aç'}</span>
            <span><b class="term-accent">open &lt;app&gt;</b></span><span>${isEn ? 'Open app or project' : 'Uygulama veya proje aç'}</span>
            <span><b class="term-accent">desk &lt;1|2|3&gt;</b></span><span>${isEn ? 'Switch virtual desktop' : 'Sanal masaüstü değiştir'}</span>
            <span><b class="term-accent">theme [dark|light]</b></span><span>${isEn ? 'Toggle or set theme' : 'Temayı değiştir'}</span>
            <span><b class="term-accent">ping</b></span><span>${isEn ? 'Time my sites from your browser' : 'Sitelerimin yanıt süresini ölç'}</span>
            <span><b class="term-accent">ek &lt;${isEn ? 'root' : 'kök'}&gt;</b></span><span>${isEn ? 'Inflect a Turkish noun' : 'Bir ismi çekimle'}</span>
            <span><b class="term-accent">clear</b></span><span>${isEn ? 'Clear terminal screen' : 'Ekranı temizle'}</span>
          </div>`
        );
        break;

      case 'whoami':
        write(isEn
          ? 'Ruşen Orçun Koçer, computer engineer'
          : 'Ruşen Orçun Koçer, bilgisayar mühendisi');
        break;

      case 'neofetch':
        write(`<pre class="term-ascii">   ____             _       OS:     Windows 11
  |  _ \\ ___  _ __ | |_     Host:   rorcun.com
  | |_) / _ \\| '_ \\| __|    CPU:    Intel Core i7-14700F
  |  _ &lt; (_) | | | | |_     GPU:    RTX 4070 Ti Super 16GB
  |_| \\_\\___/|_| |_|\\__|    VRAM:   16 GB
                            Memory: 80GB DDR5 RAM
                            Theme:  ${document.documentElement.getAttribute('data-theme') || 'dark'}</pre>`);
        break;

      case 'projects':
      case 'ls':
      case 'dir':
        write(repos.map(r =>
          `<div class="term-proj-row"><span class="term-accent">${esc(r.id)}</span> <span class="term-dim">[${esc(r.lang)}]</span> ${esc(r.title)}</div>`
        ).join(''));
        break;

      case 'skills':
        onSwitchDesk(2);
        write(isEn ? 'Switched to Skills.' : 'Yeteneklerim açıldı.');
        break;

      case 'about':
        onSwitchDesk(3);
        write(isEn ? 'Switched to About.' : 'Hakkımda açıldı.');
        break;

      case 'contact':
        onScrollContact();
        write(isEn ? 'Navigating to Contact section...' : 'İletişim bölümüne gidiliyor...');
        break;

      case 'cv':
        onOpenApp('cv-folder');
        write(isEn ? 'Opened CV folder.' : 'CV klasörü açıldı.');
        break;

      case 'desk': {
        const n = Number(arg);
        if (n === 1 || n === 2 || n === 3) {
          onSwitchDesk(n);
          write(isEn ? `Switched to Desktop ${n}.` : `Masaüstü ${n} açıldı.`);
        } else {
          write(isEn ? 'Usage: desk <1|2|3>' : 'Kullanım: desk <1|2|3>', 'term-line term-err');
        }
        break;
      }

      case 'theme': {
        const t = arg.toLowerCase();
        if (t === 'dark' || t === 'light') {
          onSetTheme(t);
          write(isEn
            ? (t === 'light' ? 'Light theme active.' : 'Dark theme active.')
            : (t === 'light' ? 'Açık tema aktif.' : 'Koyu tema aktif.'));
        } else {
          onToggleTheme();
          write(isEn ? 'Theme switched.' : 'Tema değiştirildi.');
        }
        break;
      }

      case 'open': {
        if (!arg) {
          write(isEn ? 'Usage: open <project|taskmgr|recycle|note|cv|vscode|settings>' : 'Kullanım: open <proje|taskmgr|recycle|note|cv|vscode|settings>', 'term-line term-err');
          break;
        }
        const match = resolveOpenTarget(arg);
        if (!match) {
          write(isEn ? `Not found: ${esc(arg)}` : `Bulunamadı: ${esc(arg)}`, 'term-line term-err');
          break;
        }
        if (match.kind === 'extra') {
          if (match.id === 'settings') {
            onSwitchDesk(3);
            write(isEn ? 'Opened Settings.' : 'Ayarlar açıldı.');
          } else if (match.id === 'note') {
            onOpenNote();
            write(isEn ? 'Opened sticky note.' : 'Hızlı not açıldı.');
          } else {
            onOpenApp(match.id);
            write(isEn ? `Launched ${match.id}.` : `${match.id} açıldı.`);
          }
        } else {
          onOpenApp(match.repo.id);
          write(isEn ? `Launched ${esc(match.repo.title)}.` : `${esc(match.repo.title)} açıldı.`);
        }
        break;
      }

      case 'ping':
        SERVICES.forEach(async (service) => {
          const r = await measure(service);
          write(`<span class="${r.up ? 'term-accent' : 'term-err'}">${service.host}</span> ${r.up ? `${r.ms} ms` : (isEn ? 'no answer' : 'yanıt yok')}`);
        });
        break;

      case 'ek': {
        const root = ROOTS.find(r => r.word === arg.toLocaleLowerCase('tr'));
        if (!root) {
          write(`${isEn ? 'Known roots' : 'Bildiğim kökler'}: ${ROOTS.map(r => r.word).join(', ')}`, 'term-line term-dim');
          break;
        }
        write([
          {}, { kase: 'i' }, { kase: 'e' }, { kase: 'de' }, { kase: 'den' }, { person: 'ben' }, { person: 'o', kase: 'de' },
          { plural: true }, { plural: true, person: 'biz', kase: 'den' }
        ].map(f => inflect(root.word, f).word).join(', '));
        break;
      }

      case 'clear':
      case 'cls':
        outEl.innerHTML = '';
        break;

      default:
        write(
          isEn
            ? `Unknown command: <span class="term-err">${esc(cmd)}</span>. Type <span class="term-accent">help</span>.`
            : `Bilinmeyen komut: <span class="term-err">${esc(cmd)}</span>. <span class="term-accent">help</span> yazın.`
        );
    }
  }

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputEl.value;
    inputEl.value = '';
    runCommand(val);
  });

  inputEl.addEventListener('keydown', (e) => {
    // Keep desktop navigation shortcuts from hijacking terminal keys
    e.stopPropagation();

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length && histIdx > 0) {
        histIdx--;
        inputEl.value = history[histIdx];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx < history.length - 1) {
        histIdx++;
        inputEl.value = history[histIdx];
      } else {
        histIdx = history.length;
        inputEl.value = '';
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const val = inputEl.value;
      const parts = val.split(/\s+/);
      if (parts.length === 1) {
        const prefix = parts[0].toLowerCase();
        const found = COMMANDS.find(c => c.startsWith(prefix));
        if (found) inputEl.value = found + (found === 'open' || found === 'desk' ? ' ' : '');
      } else if (parts[0].toLowerCase() === 'open') {
        const prefix = parts[1].toLowerCase();
        const found = allOpenNames().find(n => n.toLowerCase().startsWith(prefix));
        if (found) inputEl.value = `open ${found}`;
      }
    }
  });

  container.addEventListener('click', (e) => {
    if (!e.target.closest('a, button')) inputEl.focus();
  });

  setTimeout(() => inputEl.focus(), 60);

  return () => {};
}
