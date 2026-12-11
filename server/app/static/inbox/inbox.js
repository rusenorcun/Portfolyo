/* msg.rorcun.com gelen kutusu.
 * Kullanıcıdan gelen hiçbir veri innerHTML ile basılmaz; her şey textContent. */
(function () {
  'use strict';

  const PAGE_SIZE = 50;
  const REFRESH_MS = 60_000;
  const LANG_LABEL = { tr: 'TR', en: 'EN' };
  const EMPTY_TEXT = {
    inbox: 'Gelen kutusu boş.',
    unread: 'Okunmamış mesaj yok.',
    starred: 'Yıldızlı mesaj yok.',
    archived: 'Arşiv boş.',
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    boot: $('boot'),
    login: $('view-login'),
    loginForm: $('login-form'),
    loginPassword: $('login-password'),
    loginError: $('login-error'),
    loginSubmit: $('login-submit'),
    app: $('view-app'),
    sync: $('sync-state'),
    refresh: $('btn-refresh'),
    logout: $('btn-logout'),
    search: $('search'),
    list: $('message-list'),
    listEmpty: $('list-empty'),
    more: $('btn-more'),
    readerEmpty: $('reader-empty'),
    reader: $('reader'),
    back: $('btn-back'),
    rName: $('r-name'),
    rEmail: $('r-email'),
    rDate: $('r-date'),
    rLang: $('r-lang'),
    rBody: $('r-body'),
    actStar: $('act-star'),
    actRead: $('act-read'),
    actArchive: $('act-archive'),
    actDelete: $('act-delete'),
    actReply: $('act-reply'),
    actCopy: $('act-copy'),
    confirm: $('confirm-delete'),
    toast: $('toast'),
  };

  const state = {
    view: 'inbox',
    q: '',
    items: [],
    total: 0,
    counts: { inbox: 0, unread: 0, starred: 0, archived: 0 },
    selectedId: null,
    detail: null,
    lastSync: null,
  };

  // ------------------------------------------------------------------ API
  class Unauthorized extends Error {}

  async function api(method, path, body) {
    const init = { method, headers: { 'X-Inbox-Request': '1' }, credentials: 'same-origin' };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const res = await fetch(path, init);
    if (res.status === 401 && path !== '/api/login') throw new Unauthorized();
    let data = null;
    try { data = await res.json(); } catch (_) { /* 204 */ }
    if (!res.ok) {
      const err = new Error((data && data.error) || `HTTP ${res.status}`);
      err.status = res.status;
      err.code = data && data.error;
      throw err;
    }
    return data;
  }

  // ------------------------------------------------------------------ Biçim
  const fullDate = new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Istanbul',
  });
  const shortDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' });
  const timeOnly = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  const relative = new Intl.RelativeTimeFormat('tr', { numeric: 'auto' });

  function listDate(iso) {
    const d = new Date(iso);
    const diffMin = (Date.now() - d.getTime()) / 60000;
    if (diffMin < 1) return 'şimdi';
    if (diffMin < 60) return relative.format(-Math.round(diffMin), 'minute');
    const sameDay = shortDate.format(d) === shortDate.format(new Date());
    return sameDay ? timeOnly.format(d) : shortDate.format(d);
  }

  // ------------------------------------------------------------------ Görünümler
  function show(view) {
    el.boot.hidden = true;
    el.login.hidden = view !== 'login';
    el.app.hidden = view !== 'app';
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { el.toast.hidden = true; }, 2600);
  }

  function renderCounts() {
    document.querySelectorAll('[data-count]').forEach((node) => {
      const value = state.counts[node.dataset.count] || 0;
      node.textContent = value ? String(value) : '';
    });
    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.setAttribute('aria-current', String(btn.dataset.view === state.view));
    });
    const unread = state.counts.unread;
    document.title = (unread ? `(${unread}) ` : '') + 'Gelen kutusu — rorcun.com';
  }

  function renderList() {
    el.list.replaceChildren();
    for (const item of state.items) {
      const li = document.createElement('li');
      li.className = 'message-item' + (item.is_read ? '' : ' unread');
      li.dataset.id = String(item.id);
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.setAttribute('aria-selected', String(item.id === state.selectedId));

      const name = document.createElement('span');
      name.className = 'mi-name';
      name.textContent = item.name;
      if (item.is_starred) {
        const star = document.createElement('span');
        star.className = 'mi-star';
        star.textContent = '★';
        star.setAttribute('aria-label', 'yıldızlı');
        name.append(star);
      }

      const date = document.createElement('time');
      date.className = 'mi-date';
      date.dateTime = item.created_at;
      date.title = fullDate.format(new Date(item.created_at));
      date.textContent = listDate(item.created_at);

      const preview = document.createElement('span');
      preview.className = 'mi-preview';
      preview.textContent = item.preview;

      li.append(name, date, preview);
      el.list.append(li);
    }

    const empty = state.items.length === 0;
    el.listEmpty.hidden = !empty;
    el.listEmpty.textContent = state.q ? `“${state.q}” için sonuç yok.` : EMPTY_TEXT[state.view];
    el.more.hidden = state.items.length >= state.total;
    renderCounts();
  }

  function renderReader() {
    const m = state.detail;
    el.readerEmpty.hidden = Boolean(m);
    el.reader.hidden = !m;
    el.app.classList.toggle('reading', Boolean(m));
    if (!m) return;

    el.rName.textContent = m.name;
    el.rEmail.textContent = m.email;
    el.rEmail.href = `mailto:${encodeURIComponent(m.email)}`;
    el.rDate.dateTime = m.created_at;
    el.rDate.textContent = fullDate.format(new Date(m.created_at));
    el.rLang.textContent = LANG_LABEL[m.lang] || m.lang;
    el.rBody.textContent = m.body;

    el.actStar.setAttribute('aria-pressed', String(m.is_starred));
    el.actStar.title = m.is_starred ? 'Yıldızı kaldır (S)' : 'Yıldızla (S)';
    el.actStar.setAttribute('aria-label', el.actStar.title);
    el.actRead.title = m.is_read ? 'Okunmadı yap (U)' : 'Okundu yap (U)';
    el.actRead.setAttribute('aria-label', el.actRead.title);
    el.actArchive.title = m.archived ? 'Gelen kutusuna taşı (E)' : 'Arşivle (E)';
    el.actArchive.setAttribute('aria-label', el.actArchive.title);

    const subject = m.lang === 'en' ? 'Re: your message via rorcun.com' : 'Re: rorcun.com üzerinden mesajınız';
    const quoted = m.body.slice(0, 1200).split('\n').map((line) => `> ${line}`).join('\n');
    el.actReply.href = `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(subject)}`
      + `&body=${encodeURIComponent(`\n\n${fullDate.format(new Date(m.created_at))}, ${m.name}:\n${quoted}`)}`;
  }

  function renderSync() {
    el.sync.textContent = state.lastSync ? `güncellendi ${timeOnly.format(state.lastSync)}` : '';
  }

  // ------------------------------------------------------------------ Veri
  async function loadList({ append = false, quiet = false } = {}) {
    const params = new URLSearchParams({
      view: state.view,
      q: state.q,
      offset: String(append ? state.items.length : 0),
      limit: String(PAGE_SIZE),
    });
    if (!quiet) el.refresh.classList.add('spinning');
    try {
      const data = await api('GET', `/api/messages?${params}`);
      state.items = append ? state.items.concat(data.items) : data.items;
      state.total = data.total;
      state.counts = data.counts;
      state.lastSync = new Date();
      renderList();
      renderSync();
    } finally {
      el.refresh.classList.remove('spinning');
    }
  }

  function replaceItem(item) {
    const idx = state.items.findIndex((it) => it.id === item.id);
    const stillVisible = {
      inbox: !item.archived,
      unread: !item.archived && !item.is_read,
      starred: item.is_starred,
      archived: item.archived,
    }[state.view];
    if (idx !== -1) {
      if (stillVisible) state.items[idx] = item;
      else { state.items.splice(idx, 1); state.total -= 1; }
    }
  }

  async function openMessage(id) {
    state.selectedId = id;
    renderList();
    const detail = await api('GET', `/api/messages/${id}`);
    if (state.selectedId !== id) return;
    state.detail = detail;
    renderReader();
    if (!detail.is_read) await patchMessage({ is_read: true }, { keepOpen: true });
  }

  function closeReader() {
    state.selectedId = null;
    state.detail = null;
    renderReader();
    renderList();
  }

  async function patchMessage(patch, { keepOpen = true } = {}) {
    const m = state.detail;
    if (!m) return;
    const data = await api('PATCH', `/api/messages/${m.id}`, patch);
    state.counts = data.counts;
    state.detail = { ...m, ...data.item };
    replaceItem(data.item);
    if (!keepOpen) closeReader();
    else { renderReader(); renderList(); }
  }

  function deleteMessage() {
    const m = state.detail;
    if (!m) return;
    el.confirm.returnValue = '';
    // Dinleyici ayrı bir görev olarak çalışır; hatası burada yakalanmazsa
    // "uncaught" olur ve okuyucu silinmiş mesajla asılı kalır.
    el.confirm.addEventListener('close', () => {
      if (el.confirm.returnValue === 'confirm') removeMessage(m.id).catch(handleError);
    }, { once: true });
    el.confirm.showModal();
  }

  async function removeMessage(id) {
    try {
      await api('DELETE', `/api/messages/${id}`);
    } catch (err) {
      if (err.status !== 404) throw err; // başka bir sekmede zaten silinmiş
    }
    closeReader();
    await loadList({ quiet: true });
    toast('Mesaj silindi.');
  }

  function moveSelection(step) {
    if (!state.items.length) return;
    const idx = state.items.findIndex((it) => it.id === state.selectedId);
    const next = Math.min(state.items.length - 1, Math.max(0, idx === -1 ? 0 : idx + step));
    const id = state.items[next].id;
    openMessage(id).then(() => {
      const node = el.list.querySelector(`[data-id="${id}"]`);
      if (node) node.scrollIntoView({ block: 'nearest' });
    }).catch(handleError);
  }

  function handleError(err) {
    if (err instanceof Unauthorized) {
      state.detail = null;
      state.selectedId = null;
      show('login');
      el.loginPassword.focus();
      return;
    }
    if (err.status === 404) {
      closeReader();
      loadList({ quiet: true }).catch(() => {});
      toast('Bu mesaj artık mevcut değil.');
      return;
    }
    console.error(err);
    toast(err.status === 0 || err instanceof TypeError ? 'Sunucuya ulaşılamadı.' : 'İşlem tamamlanamadı.');
  }

  // ------------------------------------------------------------------ Olaylar
  el.loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const password = el.loginPassword.value;
    if (!password) return;
    el.loginError.hidden = true;
    el.loginSubmit.disabled = true;
    try {
      await api('POST', '/api/login', { password });
      el.loginPassword.value = '';
      show('app');
      await loadList();
    } catch (err) {
      const text = {
        invalid_credentials: 'Parola hatalı.',
        rate_limited: 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.',
        not_configured: 'Gelen kutusu parolası sunucuda tanımlı değil (INBOX_PASSWORD_HASH).',
      }[err.code] || 'Giriş yapılamadı.';
      el.loginError.textContent = text;
      el.loginError.hidden = false;
      el.loginPassword.select();
    } finally {
      el.loginSubmit.disabled = false;
    }
  });

  el.logout.addEventListener('click', async () => {
    try { await api('POST', '/api/logout'); } catch (_) { /* oturum zaten düşmüş olabilir */ }
    state.items = [];
    state.detail = null;
    state.selectedId = null;
    show('login');
    el.loginPassword.focus();
  });

  el.refresh.addEventListener('click', () => loadList().catch(handleError));

  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.view === btn.dataset.view) return;
      state.view = btn.dataset.view;
      closeReader();
      loadList().catch(handleError);
    });
  });

  let searchTimer = null;
  el.search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = el.search.value.trim();
      loadList().catch(handleError);
    }, 250);
  });

  el.list.addEventListener('click', (event) => {
    const li = event.target.closest('.message-item');
    if (li) openMessage(Number(li.dataset.id)).catch(handleError);
  });
  el.list.addEventListener('keydown', (event) => {
    const li = event.target.closest('.message-item');
    if (li && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openMessage(Number(li.dataset.id)).catch(handleError);
    }
  });

  el.more.addEventListener('click', () => loadList({ append: true }).catch(handleError));
  el.back.addEventListener('click', closeReader);
  el.actStar.addEventListener('click', () => patchMessage({ is_starred: !state.detail.is_starred }).catch(handleError));
  el.actRead.addEventListener('click', () => patchMessage({ is_read: !state.detail.is_read }).catch(handleError));
  el.actArchive.addEventListener('click', () => {
    const archived = !state.detail.archived;
    patchMessage({ archived }, { keepOpen: false })
      .then(() => toast(archived ? 'Arşivlendi.' : 'Gelen kutusuna taşındı.'))
      .catch(handleError);
  });
  el.actDelete.addEventListener('click', deleteMessage);
  el.actCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(state.detail.email);
      toast('Adres kopyalandı.');
    } catch (_) {
      toast('Kopyalanamadı.');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (el.app.hidden || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.matches('input, textarea') || el.confirm.open) {
      if (event.key === 'Escape' && event.target === el.search) el.search.blur();
      return;
    }
    const key = event.key.toLowerCase();
    const actions = {
      j: () => moveSelection(1),
      k: () => moveSelection(-1),
      r: () => loadList().catch(handleError),
      '/': () => el.search.focus(),
      escape: () => closeReader(),
      s: () => state.detail && el.actStar.click(),
      u: () => state.detail && el.actRead.click(),
      e: () => state.detail && el.actArchive.click(),
    };
    if (actions[key]) {
      event.preventDefault();
      actions[key]();
    }
  });

  // Sekme görünürken dakikada bir, sekmeye dönüldüğünde hemen yenile.
  setInterval(() => {
    if (!el.app.hidden && document.visibilityState === 'visible') {
      loadList({ quiet: true }).catch(handleError);
    }
  }, REFRESH_MS);
  document.addEventListener('visibilitychange', () => {
    if (!el.app.hidden && document.visibilityState === 'visible') {
      loadList({ quiet: true }).catch(handleError);
    }
  });

  // ------------------------------------------------------------------ Açılış
  api('GET', '/api/session')
    .then(async (session) => {
      if (!session.authenticated) {
        show('login');
        if (!session.configured) {
          el.loginError.textContent = 'Gelen kutusu parolası sunucuda tanımlı değil (INBOX_PASSWORD_HASH).';
          el.loginError.hidden = false;
        }
        el.loginPassword.focus();
        return;
      }
      show('app');
      await loadList();
    })
    .catch((err) => {
      show('login');
      handleError(err);
    });
})();
