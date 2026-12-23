/* Rent & EMI Diary: UI */
'use strict';
(function () {
  const KEY = 'rentdiary.v1';
  const PREV_KEY = 'rentdiary.beforeRestore';
  const APP_VERSION = '1.1.0';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const money = n => inr.format(Math.round(Number(n) || 0));
  const fmtDate = (s, o) => { if (!s) return ''; const { y, m, d } = RD.parse(s); return new Date(y, m - 1, d).toLocaleDateString('en-IN', o || { day: 'numeric', month: 'short', year: 'numeric' }); };
  const fmtShort = s => fmtDate(s, { day: 'numeric', month: 'short' });
  const fmtWeek = s => fmtDate(s, { weekday: 'short', day: 'numeric', month: 'short' });
  const monthName = m => { const [y, mm] = m.split('-').map(Number); return new Date(y, mm - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const today = () => RD.todayStr();
  const isStandalone = () => window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  const COMMERCIAL_TYPES = ['Bank', 'School', 'College', 'Shop', 'Office', 'Hospital / Clinic', 'Godown', 'Other'];
  const RESIDENTIAL_TYPES = ['House', 'Flat / Portion', 'Room', 'Other'];
  const CYCLES = [[1, 'Every month'], [2, 'Every 2 months'], [3, 'Every 3 months'], [4, 'Every 4 months'], [6, 'Every 6 months'], [12, 'Once a year']];
  const MODES = ['Cash', 'UPI', 'Bank transfer', 'Cheque'];
  const cycleText = c => (CYCLES.find(x => x[0] === Number(c)) || [0, `Every ${c} months`])[1];

  // ---------- storage ----------
  let db = load();
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return RD.normalize(JSON.parse(raw)); } catch (e) { console.error(e); }
    return RD.blank();
  }
  function save(changed = true) {
    if (changed) db.settings.lastChangeAt = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { alert('Could not save on this phone: ' + e.message); }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ---------- navigation ----------
  const state = { tab: 'home', detail: null, range: { preset: 'thisMonth' } };
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function go(tab, detail, anim) {
    state.tab = tab; state.detail = detail || null;
    render(anim || (detail ? 'push' : 'fade'));
    window.scrollTo(0, 0);
  }

  function render(anim) {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));
    const v = $('#view');
    let html = '';
    if (state.detail && state.detail.kind === 'tenant') html = viewTenant(state.detail.id);
    else if (state.detail && state.detail.kind === 'emi') html = viewEmi(state.detail.id);
    else if (state.tab === 'home') html = viewHome();
    else if (state.tab === 'rents') html = viewRents();
    else if (state.tab === 'emis') html = viewEmis();
    else if (state.tab === 'reports') html = viewReports();
    else html = viewMore();
    v.innerHTML = html;
    if (anim && !reduceMotion()) {
      v.classList.remove('anim-push', 'anim-pop', 'anim-fade');
      void v.offsetWidth;
      v.classList.add('anim-' + anim);
    }
  }

  function topbar(title, opts = {}) {
    if (opts.back) {
      return `<div class="navbar"><button class="back-btn" data-act="back" aria-label="Back to ${esc(opts.back)}">${icon('back')}<span>${esc(opts.back)}</span></button>
        <h1>${esc(title)}</h1><span></span></div>`;
    }
    return `<header class="pagehead"><div>${opts.sub ? `<p class="eyebrow">${esc(opts.sub)}</p>` : ''}<h1>${esc(title)}</h1></div>
      ${opts.add ? `<button class="round-btn" data-act="${opts.add}" aria-label="Add">${icon('plus')}</button>` : ''}</header>`;
  }
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 19 11h-1"/>',
    addbox: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
    dots: '<circle cx="12" cy="5.5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="18.5" r="1.3"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M9 5l7 7-7 7"/>'
  };
  const icon = (n, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
  const chip = (cls, text) => `<span class="chip ${cls}">${esc(text)}</span>`;
  function dueChip(d) {
    if (d.status === 'paid') return chip('green', 'Received');
    if (d.status === 'waived') return chip('grey', 'Waived');
    if (d.status === 'overdue') return chip('red', `${d.late} days late`);
    if (d.status === 'due') return chip('amber', d.late === 0 ? 'Due today' : `Due ${d.late} day${d.late > 1 ? 's' : ''} ago`);
    const n = -d.late; return chip('blue', n === 1 ? 'Tomorrow' : `In ${n} days`);
  }

  // ---------- Home ----------
  function viewHome() {
    const t0 = today();
    const h = RD.homeData(db, t0, 15);
    const mFrom = t0.slice(0, 8) + '01';
    const { y, m } = RD.parse(t0); const mTo = RD.toStr(y, m, RD.dim(y, m));
    const r = RD.report(db, mFrom, mTo, t0);
    let html = topbar('Rent & EMI Diary', { sub: fmtDate(t0, { weekday: 'long', day: 'numeric', month: 'long' }) });
    html += `<div data-install-slot>${installCard()}</div>`;
    html += backupBanner();
    if (!db.tenants.length && !db.emis.length) {
      html += `<div class="card empty"><h2>Welcome</h2><p>Start by adding the rents you receive and the EMIs that are debited from your bank.</p>
        <div class="btns row2"><button class="btn primary" data-act="add-tenant">${icon('plus')}Add a rent</button>
        <button class="btn" data-act="add-emi">${icon('plus')}Add an EMI</button></div></div>`;
      return html;
    }
    const pend = sumPending();
    html += `<div class="hero">
      <p class="hero-l">Rent received in ${esc(fmtDate(t0, { month: 'long' }))}</p>
      <p class="hero-big">${money(r.received)}</p>
      <div class="hero-row">
        <div><span>Rent pending</span><b>${money(pend)}</b></div>
        <div><span>EMIs this month</span><b>${money(r.emiTotal + r.emiFuture)}</b></div>
      </div></div>`;
    html += `<h2 class="sec">Needs attention</h2>`;
    if (!h.attention.length) html += `<div class="card muted-c ok-c">${icon('check')}No rent is late.</div>`;
    else html += `<div class="list">` + h.attention.map(x => `
      <div class="row" data-act="open-tenant" data-id="${x.t.id}">
        <div class="row-main"><b>${esc(x.t.name)}</b><small>Due ${esc(fmtDate(x.d.date))} · ${money(x.d.balance)}${x.d.partial ? ' left' : ''}</small></div>
        <div class="row-end">${dueChip(x.d)}<button class="btn small primary" data-act="receive" data-id="${x.t.id}" data-due="${x.d.key}">Received</button></div>
      </div>`).join('') + `</div>`;
    html += `<h2 class="sec">Next 15 days</h2>`;
    if (!h.upcoming.length) html += `<div class="card muted-c">Nothing due in the next 15 days.</div>`;
    else html += `<div class="list">` + h.upcoming.map(x => x.kind === 'rent' ? `
      <div class="row" data-act="open-tenant" data-id="${x.t.id}">
        <div class="row-main"><b>${esc(x.t.name)}</b><small>Rent ${money(x.d.expected)} · ${esc(fmtWeek(x.date))}</small></div>
        <div class="row-end">${chip('blue', 'Rent in')}<button class="btn small" data-act="receive" data-id="${x.t.id}" data-due="${x.d.key}">Received</button></div>
      </div>` : `
      <div class="row" data-act="open-emi" data-id="${x.e.id}">
        <div class="row-main"><b>${esc(x.e.name)}</b><small>EMI ${money(x.d.amount)} · ${esc(fmtWeek(x.date))}${x.e.account ? ' · ' + esc(x.e.account) : ''}</small></div>
        <div class="row-end">${x.checkNow ? chip('amber', 'Check balance') : chip('grey', 'EMI out')}</div>
      </div>`).join('') + `</div>`;
    return html;
  }
  function sumPending() { return db.tenants.reduce((s, t) => s + RD.tenantSummary(db, t).pending, 0); }
  // ---------- install ----------
  let deferredPrompt = null, installedHere = false;
  const ua = navigator.userAgent;
  const isAndroid = () => /Android/i.test(ua);
  const iosBrowser = () => /CriOS/.test(ua) ? 'chrome' : /FxiOS|EdgiOS|OPiOS/.test(ua) ? 'other' : 'safari';
  function installCard() {
    if (isStandalone()) return '';
    try { if (sessionStorage.getItem('rentdiary.hideInstall')) return ''; } catch (e) { /* ignore */ }
    const head = t => `<div class="install-head"><img src="icons/icon-192.png" alt="" width="44" height="44"><div><b>${t}</b><small>Works offline. Your entries stay on this phone.</small></div>
      <button class="x-btn" data-act="hide-install" aria-label="Hide">${icon('close')}</button></div>`;
    if (isIOS()) {
      const b = iosBrowser();
      const shareWhere = b === 'chrome' ? 'in the address bar at the top' : 'at the bottom of Safari';
      if (b === 'other') return `<div class="card install">${head('Install Rent Diary')}<p>Open this page in <b>Safari</b>, then tap Share and <b>Add to Home Screen</b>.</p></div>`;
      return `<div class="card install">${head('Install Rent Diary on your iPhone')}
        <ol class="steps">
          <li><span class="n">1</span><span>Tap the Share button ${icon('share', 'inl')} ${shareWhere}.</span></li>
          <li><span class="n">2</span><span>Scroll down and tap <b>Add to Home Screen</b> ${icon('addbox', 'inl')}.</span></li>
          <li><span class="n">3</span><span>Tap <b>Add</b>, then open Rent Diary from the new icon.</span></li>
        </ol>
        <p class="small">iPhones have no install button for web apps; these steps are the way to install. Entries made in the browser tab are kept separately from the installed app.</p></div>`;
    }
    if (deferredPrompt) {
      return `<div class="card install">${head('Install Rent Diary')}
        <button class="btn primary wide" data-act="install">${icon('download')}Install app</button></div>`;
    }
    if (installedHere) {
      return `<div class="card install">${head('Rent Diary is already installed')}
        <p>Open it from your home screen or app drawer. Your entries are shared with this browser on Android.</p></div>`;
    }
    return `<div class="card install">${head('Install Rent Diary')}
      <ol class="steps">
        <li><span class="n">1</span><span>Tap the browser menu ${icon('dots', 'inl')} at the top right.</span></li>
        <li><span class="n">2</span><span>Tap <b>Install app</b> or <b>Add to Home screen</b>.</span></li>
      </ol>
      <p class="small">If neither appears, the app may already be installed. Look for Rent Diary on your home screen.</p></div>`;
  }
  function refreshInstall() { document.querySelectorAll('[data-install-slot]').forEach(el => { el.innerHTML = installCard(); }); }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; refreshInstall(); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; installedHere = true; refreshInstall(); toast('Installed. Open Rent Diary from your home screen.'); });
  if (navigator.getInstalledRelatedApps && !isStandalone()) {
    navigator.getInstalledRelatedApps().then(list => { if (list && list.length) { installedHere = true; refreshInstall(); } }).catch(() => {});
  }
  async function doInstall() {
    if (!deferredPrompt) { refreshInstall(); return; }
    const p = deferredPrompt; deferredPrompt = null;
    try { await p.prompt(); const c = await p.userChoice; if (c && c.outcome === 'accepted') installedHere = true; else deferredPrompt = null; }
    catch (e) { console.warn(e); }
    refreshInstall();
  }
  function backupBanner() {
    const s = db.settings;
    if (!db.tenants.length && !db.emis.length) return '';
    const last = s.lastBackupAt ? new Date(s.lastBackupAt) : null;
    const changed = s.lastChangeAt && (!last || new Date(s.lastChangeAt) > last);
    const old = !last || (Date.now() - last.getTime()) > 7 * 86400000;
    if (!(changed && old)) return '';
    return `<div class="card warn"><b>${last ? 'Backup is over a week old' : 'No backup yet'}</b>
      <p>Save a copy to Google Drive or Files so your entries are safe if the app is removed.</p>
      <button class="btn small primary" data-act="backup">Save backup</button></div>`;
  }

  // ---------- Rents ----------
  function viewRents() {
    let html = topbar('Rents', { add: 'add-tenant' });
    if (!db.tenants.length) return html + `<div class="card empty"><p>No rents added yet.</p><button class="btn primary" data-act="add-tenant">${icon('plus')}Add a rent</button></div>`;
    const groups = [['commercial', 'Commercial'], ['residential', 'Residential']];
    groups.forEach(([cat, label]) => {
      const list = db.tenants.filter(t => (t.category || 'commercial') === cat).sort((a, b) => a.name.localeCompare(b.name));
      if (!list.length) return;
      const total = list.filter(t => !t.endDate || t.endDate >= today()).reduce((s, t) => s + RD.amountAt(t.rentHistory, today()), 0);
      html += `<h2 class="sec">${label} <small>${list.length} · ${money(total)}/month</small></h2><div class="list">`;
      list.forEach(t => {
        const s = RD.tenantSummary(db, t);
        const left = t.endDate && t.endDate < today();
        let status = s.worst === 'overdue' ? chip('red', `${money(s.pending)} late`) : s.worst === 'due' ? chip('amber', `${money(s.pending)} due`) : left ? chip('grey', 'Left') : chip('green', 'Up to date');
        html += `<div class="row" data-act="open-tenant" data-id="${t.id}">
          <div class="row-main"><b>${esc(t.name)}</b><small>${esc(t.type || '')}${t.place ? ' · ' + esc(t.place) : ''}</small>
          <small>${money(s.monthly)}/month · ${esc(cycleText(t.cycle))}${s.next && !left ? ' · next ' + esc(fmtShort(s.next.date)) : ''}</small></div>
          <div class="row-end">${status}</div></div>`;
      });
      html += `</div>`;
    });
    return html;
  }

  function viewTenant(id) {
    const t = db.tenants.find(x => x.id === id);
    if (!t) { state.detail = null; return viewRents(); }
    const s = RD.tenantSummary(db, t);
    const t0 = today();
    const shown = s.dues.filter(d => d.date <= t0 || d === s.next).slice(-24).reverse();
    let html = topbar(t.name, { back: 'Rents' });
    html += `<div class="card">
      <div class="kv"><span>Type</span><b>${esc(t.category === 'residential' ? 'Residential' : 'Commercial')} · ${esc(t.type || '')}</b></div>
      ${t.place ? `<div class="kv"><span>Details</span><b>${esc(t.place)}</b></div>` : ''}
      <div class="kv"><span>Rent</span><b>${money(s.monthly)}/month</b></div>
      <div class="kv"><span>Pays</span><b>${esc(cycleText(t.cycle))}${t.cycle > 1 ? ' (' + money(s.monthly * t.cycle) + ' each time)' : ''}</b></div>
      <div class="kv"><span>Expected on</span><b>${esc(ordinal(RD.parse(t.firstDue).d))} of the month</b></div>
      ${s.next ? `<div class="kv"><span>Next due</span><b>${esc(fmtDate(s.next.date))}</b></div>` : ''}
      <div class="kv"><span>Pending now</span><b class="${s.pending ? 'red-t' : 'green-t'}">${money(s.pending)}</b></div>
      ${t.phone ? `<div class="kv"><span>Phone</span><b><a href="tel:${esc(t.phone.replace(/[^0-9+]/g, ''))}">${esc(t.phone)}</a></b></div>` : ''}
      ${t.endDate ? `<div class="kv"><span>Left on</span><b>${esc(fmtDate(t.endDate))}</b></div>` : ''}
      ${t.notes ? `<p class="note">${esc(t.notes)}</p>` : ''}
      <div class="btns">
        <button class="btn primary" data-act="receive" data-id="${t.id}">Mark rent received</button>
        <button class="btn" data-act="cal-tenant" data-id="${t.id}">${icon('cal')}Add reminders to Calendar</button>
        <button class="btn" data-act="edit-tenant" data-id="${t.id}">Edit</button>
      </div></div>`;
    html += `<h2 class="sec">Rent dates <small>tap one for options</small></h2><div class="list">`;
    if (!shown.length) html += `<div class="row"><div class="row-main"><small>No dates yet.</small></div></div>`;
    shown.forEach(d => {
      html += `<div class="row" data-act="due-menu" data-id="${t.id}" data-due="${d.key}">
        <div class="row-main"><b>${esc(fmtDate(d.date))}</b><small>${money(d.expected)}${d.received ? ' · received ' + money(d.received) : ''}</small></div>
        <div class="row-end">${dueChip(d)}</div></div>`;
    });
    html += `</div>`;
    const pays = db.payments.filter(p => p.tenantId === t.id).sort((a, b) => (a.date < b.date ? 1 : -1));
    html += `<h2 class="sec">Payments received <small>${pays.length}</small></h2><div class="list">`;
    if (!pays.length) html += `<div class="row"><div class="row-main"><small>None recorded yet.</small></div></div>`;
    pays.forEach(p => {
      html += `<div class="row" data-act="pay-menu" data-id="${p.id}">
        <div class="row-main"><b>${money(p.amount)}</b><small>${esc(fmtDate(p.date))}${p.mode ? ' · ' + esc(p.mode) : ''} · for ${esc((p.dueKeys || []).map(fmtShort).join(', ') || '—')}</small>${p.note ? `<small>${esc(p.note)}</small>` : ''}</div>
        <div class="row-end">${icon('chev', 'chev')}</div></div>`;
    });
    html += `</div>`;
    html += `<button class="btn danger wide" data-act="del-tenant" data-id="${t.id}">Delete this rent</button>`;
    return html;
  }
  function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  // ---------- EMIs ----------
  function viewEmis() {
    let html = topbar('EMIs', { add: 'add-emi' });
    if (!db.emis.length) return html + `<div class="card empty"><p>No EMIs added yet.</p><button class="btn primary" data-act="add-emi">${icon('plus')}Add an EMI</button></div>`;
    const list = db.emis.map(e => ({ e, s: RD.emiSummary(e) }));
    const active = list.filter(x => !x.s.ended);
    const monthly = active.reduce((s, x) => s + x.s.current, 0);
    html += `<h2 class="sec">Active <small>${active.length} · ${money(monthly)}/month</small></h2><div class="list">`;
    list.sort((a, b) => ((a.s.next ? a.s.next.date : '9') < (b.s.next ? b.s.next.date : '9') ? -1 : 1)).forEach(({ e, s }) => {
      const days = s.next ? RD.daysBetween(today(), s.next.date) : null;
      const c = !s.next ? chip('grey', 'Finished') : days <= (Number(db.settings.emiAlertDays) || 3) ? chip('amber', days === 0 ? 'Today' : `In ${days} day${days > 1 ? 's' : ''}`) : chip('blue', fmtShort(s.next.date));
      html += `<div class="row" data-act="open-emi" data-id="${e.id}">
        <div class="row-main"><b>${esc(e.name)}</b><small>${money(s.current)} on the ${esc(ordinal(RD.parse(e.firstDebit).d))}${e.account ? ' · ' + esc(e.account) : ''}</small>
        ${s.remainingCount != null && s.next ? `<small>${s.remainingCount} left · ${money(s.remainingAmount)}</small>` : ''}</div>
        <div class="row-end">${c}</div></div>`;
    });
    html += `</div>`;
    return html;
  }
  function viewEmi(id) {
    const e = db.emis.find(x => x.id === id);
    if (!e) { state.detail = null; return viewEmis(); }
    const s = RD.emiSummary(e); const t0 = today();
    const all = RD.emiDebits(e, e.lastDebit || RD.addDays(t0, 200));
    const past = all.filter(d => d.date < t0).slice(-12).reverse();
    const next = all.filter(d => d.date >= t0).slice(0, 6);
    let html = topbar(e.name, { back: 'EMIs' });
    html += `<div class="card">
      ${e.lender ? `<div class="kv"><span>Lender</span><b>${esc(e.lender)}</b></div>` : ''}
      <div class="kv"><span>EMI</span><b>${money(s.current)}</b></div>
      <div class="kv"><span>Debited on</span><b>${esc(ordinal(RD.parse(e.firstDebit).d))} of the month</b></div>
      ${e.account ? `<div class="kv"><span>From account</span><b>${esc(e.account)}</b></div>` : ''}
      ${s.next ? `<div class="kv"><span>Next debit</span><b>${esc(fmtDate(s.next.date))}</b></div>` : ''}
      ${e.lastDebit ? `<div class="kv"><span>Last EMI</span><b>${esc(fmtDate(e.lastDebit))}</b></div>` : ''}
      ${s.remainingCount != null ? `<div class="kv"><span>Still to pay</span><b>${s.remainingCount} EMIs · ${money(s.remainingAmount)}</b></div>` : ''}
      ${e.notes ? `<p class="note">${esc(e.notes)}</p>` : ''}
      <div class="btns">
        <button class="btn primary" data-act="cal-emi" data-id="${e.id}">${icon('cal')}Add reminders to Calendar</button>
        <button class="btn" data-act="edit-emi" data-id="${e.id}">Edit</button>
      </div></div>`;
    if (next.length) {
      html += `<h2 class="sec">Coming debits</h2><div class="list">` + next.map(d => `<div class="row"><div class="row-main"><b>${esc(fmtDate(d.date))}</b><small>${money(d.amount)}</small></div><div class="row-end">${chip('blue', 'Upcoming')}</div></div>`).join('') + `</div>`;
    }
    html += `<h2 class="sec">Past debits <small>tap if one was not debited</small></h2><div class="list">`;
    if (!past.length) html += `<div class="row"><div class="row-main"><small>None yet.</small></div></div>`;
    past.forEach(d => {
      html += `<div class="row" data-act="emi-toggle" data-id="${e.id}" data-due="${d.key}"><div class="row-main"><b>${esc(fmtDate(d.date))}</b><small>${money(d.amount)}</small></div>
        <div class="row-end">${d.missed ? chip('red', 'Not debited') : chip('green', 'Debited')}</div></div>`;
    });
    html += `</div><button class="btn danger wide" data-act="del-emi" data-id="${e.id}">Delete this EMI</button>`;
    return html;
  }

  // ---------- Reports ----------
  function rangeFor(preset) {
    const t0 = today(); const { y, m } = RD.parse(t0);
    const monthEnd = (yy, mm) => RD.toStr(yy, mm, RD.dim(yy, mm));
    const fyStart = m >= 4 ? y : y - 1;
    switch (preset) {
      case 'thisMonth': return [RD.toStr(y, m, 1), monthEnd(y, m)];
      case 'lastMonth': { const yy = m === 1 ? y - 1 : y, mm = m === 1 ? 12 : m - 1; return [RD.toStr(yy, mm, 1), monthEnd(yy, mm)]; }
      case 'last3': { const s = RD.addMonthsAnchored(RD.toStr(y, m, 1), -2, 1); return [s, monthEnd(y, m)]; }
      case 'thisFY': return [RD.toStr(fyStart, 4, 1), RD.toStr(fyStart + 1, 3, 31)];
      case 'lastFY': return [RD.toStr(fyStart - 1, 4, 1), RD.toStr(fyStart, 3, 31)];
      case 'thisYear': return [RD.toStr(y, 1, 1), RD.toStr(y, 12, 31)];
      default: return [state.range.from || RD.toStr(y, m, 1), state.range.to || t0];
    }
  }
  function viewReports() {
    const presets = [['thisMonth', 'This month'], ['lastMonth', 'Last month'], ['last3', 'Last 3 months'], ['thisFY', 'This FY'], ['lastFY', 'Last FY'], ['thisYear', 'This year'], ['custom', 'Custom']];
    const [from, to] = rangeFor(state.range.preset);
    const r = RD.report(db, from, to);
    let html = topbar('Reports');
    html += `<div class="seg-scroll">` + presets.map(([k, l]) => `<button class="pill ${state.range.preset === k ? 'on' : ''}" data-act="range" data-k="${k}">${l}</button>`).join('') + `</div>`;
    html += `<div class="card range"><label>From<input type="date" id="r-from" value="${from}"></label><label>To<input type="date" id="r-to" value="${to}"></label></div>`;
    html += `<div class="stats two">
      <div class="stat"><span>Rent received</span><b class="green-t">${money(r.received)}</b></div>
      <div class="stat"><span>EMIs debited</span><b class="amber-t">${money(r.emiTotal)}</b></div>
      <div class="stat"><span>Net (rent − EMI)</span><b class="${r.net < 0 ? 'red-t' : 'green-t'}">${money(r.net)}</b></div>
      <div class="stat"><span>Rent still to receive</span><b class="${r.pendingPast ? 'red-t' : ''}">${money(r.pendingPast)}</b></div>
    </div>`;
    html += `<p class="small">Rent received counts money that came in between these dates, including old dues paid late.</p>`;
    html += `<div class="card">
      <div class="kv"><span>Rent expected in this period</span><b>${money(r.expected)}</b></div>
      ${r.pendingFuture ? `<div class="kv"><span>Due later in this period</span><b>${money(r.pendingFuture)}</b></div>` : ''}
      ${r.emiFuture ? `<div class="kv"><span>EMIs still to come in this period</span><b>${money(r.emiFuture)}</b></div>` : ''}
      <div class="kv"><span>Commercial received</span><b>${money(r.byCategory.commercial)}</b></div>
      <div class="kv"><span>Residential received</span><b>${money(r.byCategory.residential)}</b></div>
      <div class="kv"><span>Late rents (over ${esc(db.settings.graceDays)} days)</span><b>${r.overdueCount}</b></div>
    </div>`;
    const months = Object.keys(r.months);
    if (months.length > 1 && months.length <= 24) {
      const max = Math.max(1, ...months.map(m => Math.max(r.months[m].rent, r.months[m].emi)));
      html += `<h2 class="sec">Month by month <small><span class="dot green-b"></span>Rent <span class="dot amber-b"></span>EMI</small></h2><div class="card chart">`;
      html += months.map(m => `<div class="bar-row"><span class="bar-l">${esc(monthName(m))}</span><div class="bars">
        <div class="bar green-b" style="width:${(r.months[m].rent / max * 100).toFixed(1)}%"></div>
        <div class="bar amber-b" style="width:${(r.months[m].emi / max * 100).toFixed(1)}%"></div></div>
        <span class="bar-v">${money(r.months[m].rent)}<br><em>${money(r.months[m].emi)}</em></span></div>`).join('');
      html += `</div>`;
    }
    if (r.tenants.length) {
      html += `<h2 class="sec">By tenant</h2><div class="card table"><table><thead><tr><th>Name</th><th>Expected</th><th>Received</th><th>Pending</th></tr></thead><tbody>`;
      r.tenants.sort((a, b) => b.received - a.received).forEach(x => {
        html += `<tr data-act="open-tenant" data-id="${x.t.id}"><td>${esc(x.t.name)}</td><td>${money(x.expected)}</td><td>${money(x.received)}</td><td class="${x.pending ? 'red-t' : ''}">${money(x.pending)}</td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
    if (r.emis.length) {
      html += `<h2 class="sec">By EMI</h2><div class="card table"><table><thead><tr><th>Loan</th><th>Debits</th><th>Paid</th><th>To come</th></tr></thead><tbody>`;
      r.emis.forEach(x => { html += `<tr data-act="open-emi" data-id="${x.e.id}"><td>${esc(x.e.name)}</td><td>${x.count}${x.missed ? ` (+${x.missed} missed)` : ''}</td><td>${money(x.total)}</td><td>${money(x.futureTotal)}</td></tr>`; });
      html += `</tbody></table></div>`;
    }
    html += `<button class="btn wide" data-act="csv">Share this period as a spreadsheet (CSV)</button>`;
    return html;
  }

  // ---------- More ----------
  function viewMore() {
    const s = db.settings;
    let html = topbar('Backup & settings');
    html += `<div class="card"><h2>Backup</h2>
      <p>Last backup: <b>${s.lastBackupAt ? esc(new Date(s.lastBackupAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })) : 'never'}</b></p>
      <p class="small">Tap <b>Save backup</b>, then choose <b>Drive</b> (Google Drive app) or <b>Save to Files</b> in the menu that opens.</p>
      <div class="btns"><button class="btn primary" data-act="backup">Save backup</button>
      <button class="btn" data-act="restore">Restore from a backup file</button></div>
      <p class="small warn-t">Removing the app icon from the Home Screen deletes everything stored in it. Updates to the app keep your data.</p>
      <input type="file" id="restore-file" accept=".json,application/json" hidden></div>`;
    html += `<div class="card"><h2>Reminders</h2>
      <p class="small">An iPhone web app can't send its own alerts, so the app adds reminders to your iPhone Calendar instead. Each rent gets a "Rent due" reminder on its date and a "Rent check" reminder ${esc(Number(s.graceDays) + 1)} days later. Each EMI gets a reminder ${esc(s.emiAlertDays)} days before the debit and on the day.</p>
      <p class="small">Add them once for each new rent or EMI. If you change an amount or date, delete the old event in Calendar and add it again.</p>
      <div class="btns"><button class="btn primary" data-act="cal-all">${icon('cal')}Add all reminders to Calendar</button>
      <button class="btn" data-act="cal-file">Save reminders as a file</button></div></div>`;
    html += `<div class="card"><h2>Settings</h2>
      <label class="field">Rent is late after (days past the due date)<select id="set-grace">${[1, 2, 3, 4, 5, 6, 7, 10].map(n => `<option ${Number(s.graceDays) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field">Remind about EMIs this many days before<select id="set-emi">${[1, 2, 3, 4, 5, 7].map(n => `<option ${Number(s.emiAlertDays) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field">Reminder time<input type="time" id="set-time" value="${esc(s.alertTime)}"></label></div>`;
    html += `<div data-install-slot>${installCard()}</div>`;
    html += `<div class="card"><h2>About</h2><p class="small">Rent & EMI Diary ${APP_VERSION}. Everything you enter stays on this phone; nothing is sent anywhere unless you save a backup.</p>
      <button class="btn danger" data-act="wipe">Delete all data</button></div>`;
    return html;
  }

  // ---------- sheets ----------
  let sheetOnSubmit = null;
  function openSheet(title, body, onMount) {
    const sh = $('#sheet');
    sh.innerHTML = `<div class="grab"></div><div class="sheet-head"><button class="tb-btn" data-act="close-sheet">Cancel</button><h3>${esc(title)}</h3><span></span></div><div class="sheet-body">${body}</div>`;
    sh.hidden = false; $('#sheet-backdrop').hidden = false;
    requestAnimationFrame(() => { sh.classList.add('open'); $('#sheet-backdrop').classList.add('open'); });
    document.body.classList.add('noscroll');
    if (onMount) onMount(sh);
  }
  function closeSheet() {
    const sh = $('#sheet'); sh.classList.remove('open'); $('#sheet-backdrop').classList.remove('open');
    document.body.classList.remove('noscroll'); sheetOnSubmit = null;
    setTimeout(() => { if (sh.classList.contains('open')) return; sh.hidden = true; $('#sheet-backdrop').hidden = true; sh.innerHTML = ''; }, 380);
  }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.classList.remove('show'); setTimeout(() => { t.hidden = true; }, 250); }, 2200);
  }
  function confirmSheet(title, text, okLabel, danger, onOk) {
    openSheet(title, `<p>${esc(text)}</p><button class="btn ${danger ? 'danger' : 'primary'} wide" data-act="sheet-ok">${esc(okLabel)}</button>`);
    sheetOnSubmit = onOk;
  }

  // Tenant form
  function tenantForm(t) {
    const editing = !!t;
    t = t || { category: 'commercial', type: 'Bank', cycle: 1, firstDue: nextDateDefault(), rentHistory: [] };
    const rent = editing ? RD.amountAt(t.rentHistory, today()) : '';
    const types = t.category === 'residential' ? RESIDENTIAL_TYPES : COMMERCIAL_TYPES;
    const body = `<form id="f-tenant" class="form" autocomplete="off">
      <label class="field">Name<input name="name" required maxlength="60" value="${esc(t.name || '')}" placeholder="e.g. SBI Bank, Ravi (1st floor)"></label>
      <div class="field">Category<div class="seg">
        <label><input type="radio" name="category" value="commercial" ${t.category !== 'residential' ? 'checked' : ''}><span>Commercial</span></label>
        <label><input type="radio" name="category" value="residential" ${t.category === 'residential' ? 'checked' : ''}><span>Residential</span></label></div></div>
      <label class="field">Type<select name="type">${types.map(x => `<option ${x === t.type ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <label class="field">Details (optional)<input name="place" maxlength="80" value="${esc(t.place || '')}" placeholder="e.g. CCTV shop, ground floor"></label>
      <label class="field">Rent per month (₹)<input name="rent" type="number" inputmode="numeric" min="0" step="1" required value="${esc(rent)}"></label>
      ${editing ? `<label class="field hidden" id="rent-from-wrap">New rent applies from<input name="rentFrom" type="date" value="${esc(nextDueAfterToday(t) || today())}"></label>` : ''}
      <label class="field">Pays<select name="cycle">${CYCLES.map(([v, l]) => `<option value="${v}" ${Number(t.cycle) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="hint" id="cycle-hint"></p>
      <label class="field">${editing ? 'First due date tracked' : 'Next date the rent is expected'}<input name="firstDue" type="date" required value="${esc(t.firstDue)}"></label>
      <p class="hint">${editing ? 'Changing this moves all rent dates.' : 'Pick an earlier date if you also want to enter past payments.'} The rent is expected on the same day every time.</p>
      <label class="field">Phone (optional)<input name="phone" type="tel" maxlength="20" value="${esc(t.phone || '')}"></label>
      <label class="field">Notes (optional)<textarea name="notes" rows="2" maxlength="300">${esc(t.notes || '')}</textarea></label>
      ${editing ? `<label class="field">Tenant left on (optional)<input name="endDate" type="date" value="${esc(t.endDate || '')}"></label>` : ''}
      <button class="btn primary wide" type="submit">${editing ? 'Save changes' : 'Add rent'}</button></form>`;
    openSheet(editing ? 'Edit rent' : 'Add rent', body, sh => {
      const f = sh.querySelector('#f-tenant');
      const hint = () => { const c = Number(f.cycle.value), r = Number(f.rent.value) || 0; sh.querySelector('#cycle-hint').textContent = c > 1 && r ? `Collected each time: ${money(r * c)} (${c} months together)` : ''; };
      f.addEventListener('input', e => {
        if (e.target.name === 'category') {
          const list = e.target.value === 'residential' ? RESIDENTIAL_TYPES : COMMERCIAL_TYPES;
          f.type.innerHTML = list.map(x => `<option>${esc(x)}</option>`).join('');
        }
        if (editing && e.target.name === 'rent') sh.querySelector('#rent-from-wrap').classList.toggle('hidden', Number(f.rent.value) === Number(rent));
        hint();
      });
      f.addEventListener('change', hint);
      hint();
      f.addEventListener('submit', ev => {
        ev.preventDefault();
        const name = f.name.value.trim(); if (!name) return;
        const amount = Math.max(0, Math.round(Number(f.rent.value) || 0));
        const data = {
          name, category: f.category.value, type: f.type.value, place: f.place.value.trim(), cycle: Number(f.cycle.value),
          firstDue: f.firstDue.value, phone: f.phone.value.trim(), notes: f.notes.value.trim()
        };
        if (!data.firstDue) return;
        if (editing) {
          const scheduleChanged = data.firstDue !== t.firstDue || data.cycle !== Number(t.cycle);
          Object.assign(t, data);
          t.endDate = f.endDate.value || null;
          if (amount !== Number(rent)) t.rentHistory = RD.setAmountFrom(t.rentHistory, f.rentFrom.value || today(), amount);
          if (!t.rentHistory.length) t.rentHistory = [{ from: t.firstDue, amount }];
          fixHistoryStart(t);
          if (scheduleChanged) RD.remapPayments(db, t);
          save(); closeSheet(); toast('Saved'); render();
        } else {
          const nt = Object.assign({ id: uid(), createdAt: new Date().toISOString(), waived: {}, endDate: null, rentHistory: [{ from: data.firstDue, amount }] }, data);
          db.tenants.push(nt); save(); closeSheet(); toast('Rent added');
          go('rents', { kind: 'tenant', id: nt.id });
          offerCalendar('tenant', nt.id);
        }
      });
    });
  }
  // Make sure the earliest rent entry starts on or before the first due date.
  function fixHistoryStart(t) {
    t.rentHistory.sort((a, b) => (a.from < b.from ? -1 : 1));
    if (t.rentHistory.length && t.rentHistory[0].from > t.firstDue) t.rentHistory[0].from = t.firstDue;
  }
  function nextDateDefault() { const { y, m } = RD.parse(today()); return RD.addMonthsAnchored(RD.toStr(y, m, 1), 1, 1); }
  function nextDueAfterToday(t) { const d = RD.tenantDues(t, RD.addDays(today(), 400)).find(x => x.date >= today()); return d && d.date; }

  // Receive sheet
  function receiveForm(tid, dueKey) {
    const t = db.tenants.find(x => x.id === tid); if (!t) return;
    const t0 = today();
    const dues = RD.computeTenant(db, t, RD.addDays(t0, 31 * (Number(t.cycle) || 1) * 6), t0).filter(d => d.status !== 'paid' && d.status !== 'waived');
    const past = dues.filter(d => d.date <= t0); const fut = dues.filter(d => d.date > t0).slice(0, 3);
    const list = past.concat(fut);
    if (!list.length) { toast('No rent dates are open for this tenant.'); return; }
    const pre = dueKey && list.find(d => d.key === dueKey) ? dueKey : list[0].key;
    const body = `<form id="f-recv" class="form">
      <p class="sub">${esc(t.name)}</p>
      <div class="field">Which rent dates does this cover?<div class="checks">
      ${list.map(d => `<label class="check"><input type="checkbox" name="due" value="${d.key}" ${d.key === pre ? 'checked' : ''}>
        <span><b>${esc(fmtDate(d.date))}</b><small>${money(d.balance)}${d.partial ? ' left of ' + money(d.expected) : ''}</small></span>${dueChip(d)}</label>`).join('')}
      </div></div>
      <label class="field">Amount received (₹)<input name="amount" type="number" inputmode="numeric" min="1" step="1" required></label>
      <label class="field">Date received<input name="date" type="date" required value="${t0}"></label>
      <div class="field">Paid by<div class="seg four">${MODES.map((mo, i) => `<label><input type="radio" name="mode" value="${mo}" ${i === 0 ? 'checked' : ''}><span>${mo}</span></label>`).join('')}</div></div>
      <label class="field">Note (optional)<input name="note" maxlength="120"></label>
      <button class="btn primary wide" type="submit">Save</button></form>`;
    openSheet('Rent received', body, sh => {
      const f = sh.querySelector('#f-recv'); let dirty = false;
      const sumChecked = () => list.filter(d => [...f.querySelectorAll('input[name=due]:checked')].some(c => c.value === d.key)).reduce((s, d) => s + d.balance, 0);
      const refresh = () => { if (!dirty) f.amount.value = Math.round(sumChecked()) || ''; };
      refresh();
      f.amount.addEventListener('input', () => { dirty = true; });
      f.addEventListener('change', e => { if (e.target.name === 'due') refresh(); });
      f.addEventListener('submit', ev => {
        ev.preventDefault();
        const keys = [...f.querySelectorAll('input[name=due]:checked')].map(c => c.value).sort();
        if (!keys.length) { toast('Tick at least one rent date'); return; }
        const amount = Math.round(Number(f.amount.value) || 0); if (amount <= 0) return;
        db.payments.push({ id: uid(), tenantId: t.id, date: f.date.value || t0, amount, dueKeys: keys, mode: f.mode.value, note: f.note.value.trim() });
        save(); closeSheet(); toast('Marked as received'); render();
      });
    });
  }

  function dueMenu(tid, key) {
    const t = db.tenants.find(x => x.id === tid); if (!t) return;
    const d = RD.computeTenant(db, t, RD.addDays(today(), 800)).find(x => x.key === key); if (!d) return;
    const pays = db.payments.filter(p => p.tenantId === tid && (p.dueKeys || []).includes(key));
    let body = `<div class="card flat"><div class="kv"><span>Expected</span><b>${money(d.expected)}</b></div><div class="kv"><span>Received</span><b>${money(d.received)}</b></div><div class="kv"><span>Status</span><b>${dueChip(d)}</b></div></div>`;
    if (d.status !== 'paid' && d.status !== 'waived') body += `<button class="btn primary wide" data-act="receive" data-id="${tid}" data-due="${key}">Mark received</button>`;
    body += d.waived ? `<button class="btn wide" data-act="unwaive" data-id="${tid}" data-due="${key}">Expect this rent again</button>`
      : `<button class="btn wide" data-act="waive" data-id="${tid}" data-due="${key}">No rent this time (waive)</button>`;
    if (pays.length) body += `<p class="small">Payments for this date:</p>` + pays.map(p => `<button class="btn wide" data-act="pay-menu" data-id="${p.id}">${money(p.amount)} on ${esc(fmtDate(p.date))}</button>`).join('');
    openSheet(fmtDate(d.date), body);
  }
  function payMenu(pid) {
    const p = db.payments.find(x => x.id === pid); if (!p) return;
    const t = db.tenants.find(x => x.id === p.tenantId) || { name: '(deleted)' };
    openSheet('Payment', `<div class="card flat">
      <div class="kv"><span>From</span><b>${esc(t.name)}</b></div><div class="kv"><span>Amount</span><b>${money(p.amount)}</b></div>
      <div class="kv"><span>Date</span><b>${esc(fmtDate(p.date))}</b></div><div class="kv"><span>Paid by</span><b>${esc(p.mode || '')}</b></div>
      <div class="kv"><span>For</span><b>${esc((p.dueKeys || []).map(k => fmtDate(k)).join(', '))}</b></div>${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}</div>
      <button class="btn danger wide" data-act="del-pay" data-id="${p.id}">Delete this payment</button>`);
  }

  // EMI form
  function emiForm(e) {
    const editing = !!e;
    e = e || { firstDebit: nextDateDefault(), amountHistory: [] };
    const amt = editing ? RD.amountAt(e.amountHistory, today()) : '';
    const body = `<form id="f-emi" class="form" autocomplete="off">
      <label class="field">Loan name<input name="name" required maxlength="60" value="${esc(e.name || '')}" placeholder="e.g. Home loan, Car loan"></label>
      <label class="field">Bank / lender (optional)<input name="lender" maxlength="60" value="${esc(e.lender || '')}"></label>
      <label class="field">EMI amount (₹)<input name="amount" type="number" inputmode="numeric" min="0" step="1" required value="${esc(amt)}"></label>
      ${editing ? `<label class="field hidden" id="amt-from-wrap">New EMI applies from<input name="amtFrom" type="date" value="${esc((RD.emiSummary(e).next || {}).date || today())}"></label>` : ''}
      <label class="field">${editing ? 'First debit date tracked' : 'Next debit date'}<input name="firstDebit" type="date" required value="${esc(e.firstDebit)}"></label>
      <p class="hint">Debited on the same day every month. Pick an earlier date to count past EMIs in reports.</p>
      <label class="field">Last EMI date (optional)<input name="lastDebit" type="date" value="${esc(e.lastDebit || '')}"></label>
      <label class="field">Debited from account (optional)<input name="account" maxlength="40" value="${esc(e.account || '')}" placeholder="e.g. SBI savings"></label>
      <label class="field">Notes (optional)<textarea name="notes" rows="2" maxlength="300">${esc(e.notes || '')}</textarea></label>
      <button class="btn primary wide" type="submit">${editing ? 'Save changes' : 'Add EMI'}</button></form>`;
    openSheet(editing ? 'Edit EMI' : 'Add EMI', body, sh => {
      const f = sh.querySelector('#f-emi');
      if (editing) f.amount.addEventListener('input', () => sh.querySelector('#amt-from-wrap').classList.toggle('hidden', Number(f.amount.value) === Number(amt)));
      f.addEventListener('submit', ev => {
        ev.preventDefault();
        const amount = Math.max(0, Math.round(Number(f.amount.value) || 0));
        const data = { name: f.name.value.trim(), lender: f.lender.value.trim(), firstDebit: f.firstDebit.value, lastDebit: f.lastDebit.value || null, account: f.account.value.trim(), notes: f.notes.value.trim() };
        if (!data.name || !data.firstDebit) return;
        if (data.lastDebit && data.lastDebit < data.firstDebit) { toast('Last EMI date is before the first one'); return; }
        if (editing) {
          Object.assign(e, data);
          if (amount !== Number(amt)) e.amountHistory = RD.setAmountFrom(e.amountHistory, f.amtFrom.value || today(), amount);
          e.amountHistory.sort((a, b) => (a.from < b.from ? -1 : 1));
          if (e.amountHistory.length && e.amountHistory[0].from > e.firstDebit) e.amountHistory[0].from = e.firstDebit;
          save(); closeSheet(); toast('Saved'); render();
        } else {
          const ne = Object.assign({ id: uid(), createdAt: new Date().toISOString(), missed: {}, amountHistory: [{ from: data.firstDebit, amount }] }, data);
          db.emis.push(ne); save(); closeSheet(); toast('EMI added');
          go('emis', { kind: 'emi', id: ne.id });
          offerCalendar('emi', ne.id);
        }
      });
    });
  }

  // ---------- calendar ----------
  function offerCalendar(kind, id) {
    setTimeout(() => {
      openSheet('Add reminders?', `<p>Add ${kind === 'tenant' ? 'the rent due and rent check reminders' : 'the EMI reminders'} to your iPhone Calendar so you get an alert.</p>
        <button class="btn primary wide" data-act="${kind === 'tenant' ? 'cal-tenant' : 'cal-emi'}" data-id="${id}">${icon('cal')}Add to Calendar</button>
        <button class="btn wide" data-act="close-sheet">Not now</button>`);
    }, 300);
  }
  function calendarFor(kind, id) {
    let lines = [], name = 'reminders';
    if (kind === 'tenant') { const t = db.tenants.find(x => x.id === id); if (!t) return; lines = RD.tenantEvents(db, t); name = 'rent-' + slug(t.name); }
    else if (kind === 'emi') { const e = db.emis.find(x => x.id === id); if (!e) return; lines = RD.emiEvents(db, e); name = 'emi-' + slug(e.name); }
    else {
      db.tenants.forEach(t => { if (!t.endDate || t.endDate >= today()) lines.push(...RD.tenantEvents(db, t)); });
      db.emis.forEach(e => lines.push(...RD.emiEvents(db, e)));
      name = 'all-reminders';
    }
    if (!lines.length) { toast('No future dates to remind about'); return null; }
    return { text: RD.buildIcs(lines), filename: `${name}.ics` };
  }
  const slug = s => (s || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'item';
  async function openIcs(ics) {
    if (!ics) return;
    closeSheet();
    try {
      if ('caches' in window && navigator.serviceWorker && navigator.serviceWorker.controller) {
        const c = await caches.open('rentdiary-ics');
        const url = new URL('ics/' + ics.filename, location.href).href;
        await c.put(url, new Response(ics.text, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } }));
        location.href = url + '?t=' + Date.now();
        return;
      }
    } catch (e) { console.warn(e); }
    downloadBlob(new Blob([ics.text], { type: 'text/calendar' }), ics.filename);
  }
  async function shareIcs(ics) {
    if (!ics) return;
    const file = new File([ics.text], ics.filename, { type: 'text/calendar' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Rent & EMI reminders' }); } catch (e) { /* cancelled */ }
    } else downloadBlob(file, ics.filename);
  }
  function downloadBlob(blob, filename) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------- backup ----------
  async function doBackup() {
    const stampDate = today();
    const out = JSON.parse(JSON.stringify(db)); out.exportedAt = new Date().toISOString();
    const file = new File([JSON.stringify(out, null, 1)], `RentDiary-backup-${stampDate}.json`, { type: 'application/json' });
    let ok = false;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Rent Diary backup' }); ok = true; }
      catch (e) { if (e && e.name === 'AbortError') { toast('Backup not saved'); return; } }
    }
    if (!ok) { downloadBlob(file, file.name); ok = true; }
    db.settings.lastBackupAt = new Date().toISOString(); save(false); toast('Backup saved'); render();
  }
  function doRestore(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let data; try { data = JSON.parse(reader.result); } catch (e) { alert('This file is not a Rent Diary backup.'); return; }
      if (!RD.isValidBackup(data)) { alert('This file is not a Rent Diary backup.'); return; }
      const n = RD.normalize(data);
      confirmSheet('Restore backup?', `The backup has ${n.tenants.length} rents, ${n.payments.length} payments and ${n.emis.length} EMIs${data.exportedAt ? ', saved on ' + new Date(data.exportedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : ''}. It will replace what is in the app now.`, 'Replace with backup', true, () => {
        try { localStorage.setItem(PREV_KEY, JSON.stringify(db)); } catch (e) { /* ignore */ }
        db = n; db.settings.lastBackupAt = db.settings.lastBackupAt || new Date().toISOString(); save(false);
        closeSheet(); toast('Backup restored'); go('home');
      });
    };
    reader.readAsText(file);
  }
  async function shareCsv() {
    const [from, to] = rangeFor(state.range.preset);
    const file = new File([RD.csv(db, from, to)], `RentDiary-${from}-to-${to}.csv`, { type: 'text/csv' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { /* cancelled */ } }
    else downloadBlob(file, file.name);
  }

  // ---------- events ----------
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act, id = el.dataset.id, due = el.dataset.due;
    if (el.tagName === 'A') return;
    ev.stopPropagation();
    switch (act) {
      case 'back': go(state.tab, null, 'pop'); break;
      case 'tab': closeSheetNow(); go(el.dataset.tab); break;
      case 'add-tenant': tenantForm(); break;
      case 'edit-tenant': tenantForm(db.tenants.find(x => x.id === id)); break;
      case 'open-tenant': go('rents', { kind: 'tenant', id }); break;
      case 'add-emi': emiForm(); break;
      case 'edit-emi': emiForm(db.emis.find(x => x.id === id)); break;
      case 'open-emi': go('emis', { kind: 'emi', id }); break;
      case 'receive': closeSheetNow(); receiveForm(id, due); break;
      case 'due-menu': dueMenu(id, due); break;
      case 'pay-menu': closeSheetNow(); payMenu(id); break;
      case 'waive': { const t = db.tenants.find(x => x.id === id); t.waived[due] = true; save(); closeSheet(); toast('Marked as no rent'); render(); break; }
      case 'unwaive': { const t = db.tenants.find(x => x.id === id); delete t.waived[due]; save(); closeSheet(); render(); break; }
      case 'del-pay': confirmSheet('Delete payment?', 'This payment entry will be removed.', 'Delete', true, () => { db.payments = db.payments.filter(p => p.id !== id); save(); closeSheet(); toast('Deleted'); render(); }); break;
      case 'del-tenant': { const t = db.tenants.find(x => x.id === id); confirmSheet('Delete rent?', `${t.name} and all its payment entries will be removed.`, 'Delete', true, () => { db.tenants = db.tenants.filter(x => x.id !== id); db.payments = db.payments.filter(p => p.tenantId !== id); save(); closeSheet(); toast('Deleted'); go('rents'); }); break; }
      case 'del-emi': { const e = db.emis.find(x => x.id === id); confirmSheet('Delete EMI?', `${e.name} will be removed.`, 'Delete', true, () => { db.emis = db.emis.filter(x => x.id !== id); save(); closeSheet(); toast('Deleted'); go('emis'); }); break; }
      case 'emi-toggle': {
        const e = db.emis.find(x => x.id === id); const missed = !!e.missed[due];
        confirmSheet(fmtDate(due), missed ? 'Mark this EMI as debited?' : 'Mark this EMI as not debited (for example, it bounced)?', missed ? 'Mark debited' : 'Mark not debited', false, () => { if (missed) delete e.missed[due]; else e.missed[due] = true; save(); closeSheet(); render(); });
        break;
      }
      case 'cal-tenant': openIcs(calendarFor('tenant', id)); break;
      case 'cal-emi': openIcs(calendarFor('emi', id)); break;
      case 'cal-all': openIcs(calendarFor('all')); break;
      case 'cal-file': shareIcs(calendarFor('all')); break;
      case 'backup': doBackup(); break;
      case 'restore': $('#restore-file').click(); break;
      case 'csv': shareCsv(); break;
      case 'range': state.range.preset = el.dataset.k; if (el.dataset.k === 'custom') { const [f, t] = rangeFor('thisMonth'); state.range.from = state.range.from || f; state.range.to = state.range.to || t; } render(); break;
      case 'wipe': confirmSheet('Delete all data?', 'Every rent, payment and EMI will be removed from this phone. Save a backup first if you may need them.', 'Delete everything', true, () => {
        confirmSheet('Are you sure?', 'This cannot be undone.', 'Yes, delete everything', true, () => { db = RD.blank(); save(false); closeSheet(); go('home'); });
      }); break;
      case 'close-sheet': closeSheet(); break;
      case 'install': doInstall(); break;
      case 'hide-install': try { sessionStorage.setItem('rentdiary.hideInstall', '1'); } catch (e) { /* ignore */ } refreshInstall(); break;
      case 'sheet-ok': if (sheetOnSubmit) sheetOnSubmit(); break;
    }
  });
  function closeSheetNow() { const sh = $('#sheet'); sh.classList.remove('open'); $('#sheet-backdrop').classList.remove('open'); sh.hidden = true; $('#sheet-backdrop').hidden = true; sh.innerHTML = ''; document.body.classList.remove('noscroll'); }
  $('#sheet-backdrop').addEventListener('click', closeSheet);
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.id === 'restore-file' && el.files && el.files[0]) { doRestore(el.files[0]); el.value = ''; }
    if (el.id === 'r-from' || el.id === 'r-to') {
      const f = $('#r-from').value, t = $('#r-to').value;
      if (f && t && f <= t) { state.range = { preset: 'custom', from: f, to: t }; render(); }
    }
    if (el.id === 'set-grace') { db.settings.graceDays = Number(el.value); save(false); toast('Saved'); }
    if (el.id === 'set-emi') { db.settings.emiAlertDays = Number(el.value); save(false); toast('Saved'); }
    if (el.id === 'set-time' && el.value) { db.settings.alertTime = el.value; save(false); toast('Saved'); }
  });
  window.addEventListener('storage', e => { if (e.key === KEY) { db = load(); render(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
  render();
})();
