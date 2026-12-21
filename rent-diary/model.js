/* Rent & EMI Diary: data model (no DOM). Dates are local 'YYYY-MM-DD' strings. */
'use strict';

const RD = (function () {
  const pad = n => String(n).padStart(2, '0');
  const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
  const toStr = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const dim = (y, m) => new Date(y, m, 0).getDate();
  function addMonthsAnchored(s, k, anchor) {
    const { y, m } = parse(s);
    const idx = (m - 1) + k;
    const yy = y + Math.floor(idx / 12);
    const mm = ((idx % 12) + 12) % 12 + 1;
    return toStr(yy, mm, Math.min(anchor, dim(yy, mm)));
  }
  function addDays(s, n) { const { y, m, d } = parse(s); const t = new Date(y, m - 1, d + n); return toStr(t.getFullYear(), t.getMonth() + 1, t.getDate()); }
  function daysBetween(a, b) { const A = parse(a), B = parse(b); return Math.round((Date.UTC(B.y, B.m - 1, B.d) - Date.UTC(A.y, A.m - 1, A.d)) / 86400000); }
  const ym = s => s.slice(0, 7);
  function monthsInRange(from, to) {
    const out = []; let { y, m } = parse(from); const T = parse(to);
    while (y < T.y || (y === T.y && m <= T.m)) { out.push(`${y}-${pad(m)}`); m++; if (m > 12) { m = 1; y++; } if (out.length > 240) break; }
    return out;
  }

  function blank() {
    return {
      app: 'rent-emi-diary', version: 1,
      settings: { graceDays: 4, emiAlertDays: 3, alertTime: '09:00', lastBackupAt: null, lastChangeAt: null },
      tenants: [], payments: [], emis: []
    };
  }
  function normalize(o) {
    const b = blank();
    const out = Object.assign(b, o || {});
    out.settings = Object.assign(blank().settings, (o && o.settings) || {});
    ['tenants', 'payments', 'emis'].forEach(k => { if (!Array.isArray(out[k])) out[k] = []; });
    out.tenants.forEach(t => { t.waived = t.waived || {}; t.rentHistory = t.rentHistory || []; t.cycle = Number(t.cycle) || 1; });
    out.emis.forEach(e => { e.missed = e.missed || {}; e.amountHistory = e.amountHistory || []; });
    out.payments.forEach(p => { p.amount = Number(p.amount) || 0; p.dueKeys = p.dueKeys || []; });
    return out;
  }
  function isValidBackup(o) {
    return o && typeof o === 'object' && Array.isArray(o.tenants) && Array.isArray(o.emis) && Array.isArray(o.payments);
  }

  // Amount in force on a date (history is [{from, amount}], carried forward until changed).
  function amountAt(hist, date) {
    if (!hist || !hist.length) return 0;
    const h = [...hist].sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
    let amt = h[0].amount;
    for (const r of h) if (r.from <= date) amt = r.amount;
    return Number(amt) || 0;
  }
  // Set a new amount from a date: drops later entries, keeps history before it.
  function setAmountFrom(hist, from, amount) {
    const h = (hist || []).filter(r => r.from < from);
    h.push({ from, amount: Number(amount) || 0 });
    return h.sort((a, b) => (a.from < b.from ? -1 : 1));
  }

  // ---------- Rents ----------
  function tenantDues(t, until) {
    const out = []; const cyc = Number(t.cycle) || 1; const anchor = parse(t.firstDue).d;
    for (let k = 0; k < 1200; k++) {
      const date = addMonthsAnchored(t.firstDue, k * cyc, anchor);
      if (date > until) break;
      if (t.endDate && date > t.endDate) break;
      out.push({ key: date, date, expected: amountAt(t.rentHistory, date) * cyc });
    }
    return out;
  }
  function computeTenant(db, t, until, today) {
    today = today || todayStr();
    const dues = tenantDues(t, until);
    const map = {}; dues.forEach(d => { d.received = 0; d.payIds = []; map[d.key] = d; });
    const pays = db.payments.filter(p => p.tenantId === t.id).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    for (const p of pays) {
      let rem = Number(p.amount) || 0;
      const keys = (p.dueKeys || []).filter(k => map[k]).sort();
      keys.forEach((k, i) => {
        const d = map[k];
        const need = Math.max(0, d.expected - d.received);
        const take = i === keys.length - 1 ? rem : Math.min(rem, need);
        d.received += take; rem -= take; d.payIds.push(p.id);
      });
    }
    const g = Number(db.settings.graceDays) || 0;
    dues.forEach(d => {
      d.waived = !!(t.waived && t.waived[d.key]);
      d.late = daysBetween(d.date, today);
      d.balance = Math.max(0, d.expected - d.received);
      if (d.waived) d.status = 'waived';
      else if (d.balance < 0.5) d.status = 'paid';
      else d.status = d.late > g ? 'overdue' : d.late >= 0 ? 'due' : 'upcoming';
      d.partial = d.status !== 'paid' && d.received > 0;
    });
    return dues;
  }
  function tenantSummary(db, t, today) {
    today = today || todayStr();
    const dues = computeTenant(db, t, addDays(today, 400), today);
    const open = dues.filter(d => d.status === 'overdue' || d.status === 'due');
    const next = dues.find(d => d.status === 'upcoming') || null;
    let paidTill = null; for (const d of dues) { if (d.status === 'paid' || d.status === 'waived') paidTill = d.date; else break; }
    const pending = open.reduce((s, d) => s + d.balance, 0);
    const worst = open.some(d => d.status === 'overdue') ? 'overdue' : open.length ? 'due' : 'ok';
    return { dues, open, next, paidTill, pending, worst, monthly: amountAt(t.rentHistory, today) };
  }
  // When the schedule (first date / cycle) changes, move each payment's due keys to the nearest new due date.
  function remapPayments(db, t) {
    const newKeys = tenantDues(t, addDays(todayStr(), 3650)).map(d => d.key);
    if (!newKeys.length) return;
    db.payments.filter(p => p.tenantId === t.id).forEach(p => {
      const mapped = [];
      (p.dueKeys || []).forEach(k => {
        if (newKeys.includes(k)) { mapped.push(k); return; }
        let best = newKeys[0], bd = Infinity;
        newKeys.forEach(n => { const dd = Math.abs(daysBetween(k, n)); if (dd < bd) { bd = dd; best = n; } });
        mapped.push(best);
      });
      p.dueKeys = [...new Set(mapped)].sort();
    });
    const w = {}; Object.keys(t.waived || {}).forEach(k => { if (newKeys.includes(k)) w[k] = t.waived[k]; }); t.waived = w;
  }

  // ---------- EMIs ----------
  function emiDebits(e, until) {
    const out = []; const anchor = parse(e.firstDebit).d;
    for (let k = 0; k < 1200; k++) {
      const date = addMonthsAnchored(e.firstDebit, k, anchor);
      if (date > until) break;
      if (e.lastDebit && date > e.lastDebit) break;
      out.push({ key: date, date, amount: amountAt(e.amountHistory, date), missed: !!(e.missed && e.missed[date]) });
    }
    return out;
  }
  function emiSummary(e, today) {
    today = today || todayStr();
    const far = e.lastDebit || addDays(today, 400);
    const all = emiDebits(e, far > today ? far : today);
    const past = all.filter(d => d.date < today);
    const next = all.find(d => d.date >= today) || null;
    const remaining = e.lastDebit ? all.filter(d => d.date >= today) : null;
    return {
      next, paidCount: past.filter(d => !d.missed).length,
      remainingCount: remaining ? remaining.length : null,
      remainingAmount: remaining ? remaining.reduce((s, d) => s + d.amount, 0) : null,
      current: amountAt(e.amountHistory, today), ended: !next
    };
  }

  // ---------- Home / reports ----------
  function homeData(db, today, ahead) {
    today = today || todayStr(); ahead = ahead || 15;
    const attention = [], upcoming = [];
    const until = addDays(today, ahead);
    db.tenants.forEach(t => {
      computeTenant(db, t, until, today).forEach(d => {
        if (d.status === 'overdue' || d.status === 'due') attention.push({ kind: 'rent', t, d });
        else if (d.status === 'upcoming') upcoming.push({ kind: 'rent', t, d, date: d.date });
      });
    });
    const alertDays = Number(db.settings.emiAlertDays) || 3;
    db.emis.forEach(e => {
      emiDebits(e, until).filter(d => d.date >= today).forEach(d => {
        upcoming.push({ kind: 'emi', e, d, date: d.date, checkNow: daysBetween(today, d.date) <= alertDays });
      });
    });
    attention.sort((a, b) => (a.d.date < b.d.date ? -1 : 1));
    upcoming.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    return { attention, upcoming };
  }

  function report(db, from, to, today) {
    today = today || todayStr();
    const r = {
      from, to, received: 0, expected: 0, pendingPast: 0, pendingFuture: 0, emiTotal: 0, emiCount: 0,
      byCategory: { commercial: 0, residential: 0 }, tenants: [], emis: [], months: {}, overdueCount: 0
    };
    monthsInRange(from, to).forEach(m => { r.months[m] = { rent: 0, emi: 0 }; });
    db.tenants.forEach(t => {
      const row = { t, expected: 0, received: 0, pending: 0, dues: 0 };
      const dues = computeTenant(db, t, to, today).filter(d => d.date >= from && !d.waived);
      dues.forEach(d => {
        row.expected += d.expected; row.dues++;
        if (d.date <= today) { row.pending += d.balance; r.pendingPast += d.balance; if (d.status === 'overdue') r.overdueCount++; }
        else r.pendingFuture += d.balance;
      });
      db.payments.filter(p => p.tenantId === t.id && p.date >= from && p.date <= to).forEach(p => {
        row.received += p.amount; r.received += p.amount;
        r.byCategory[t.category === 'residential' ? 'residential' : 'commercial'] += p.amount;
        if (r.months[ym(p.date)]) r.months[ym(p.date)].rent += p.amount;
      });
      r.expected += row.expected;
      if (row.expected || row.received) r.tenants.push(row);
    });
    db.emis.forEach(e => {
      const row = { e, count: 0, total: 0, missed: 0 };
      emiDebits(e, to).filter(d => d.date >= from && d.date <= today).forEach(d => {
        if (d.missed) { row.missed++; return; }
        row.count++; row.total += d.amount;
        if (r.months[ym(d.date)]) r.months[ym(d.date)].emi += d.amount;
      });
      const future = emiDebits(e, to).filter(d => d.date >= from && d.date > today && !d.missed);
      row.futureTotal = future.reduce((s, d) => s + d.amount, 0); row.futureCount = future.length;
      r.emiTotal += row.total; r.emiCount += row.count;
      if (row.count || row.missed || row.futureCount) r.emis.push(row);
    });
    r.emiFuture = r.emis.reduce((s, x) => s + x.futureTotal, 0);
    r.net = r.received - r.emiTotal;
    return r;
  }

  // ---------- Calendar (.ics) ----------
  function icsEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line) {
    const out = []; let cur = '';
    for (const ch of line) {
      if (new TextEncoder().encode(cur + ch).length > 74) { out.push(cur); cur = ' ' + ch; } else cur += ch;
    }
    out.push(cur); return out.join('\r\n');
  }
  function dur(min) {
    const neg = min < 0; let m = Math.abs(min);
    const d = Math.floor(m / 1440); m -= d * 1440; const h = Math.floor(m / 60); m -= h * 60;
    let s = (neg ? '-' : '') + 'P';
    if (d) s += d + 'D';
    if (h || m || !d) { s += 'T'; if (h) s += h + 'H'; if (m || !h) s += m + 'M'; }
    return s;
  }
  const icsDate = s => s.replace(/-/g, '');
  function stamp() { const d = new Date(); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`; }
  function event(o) {
    const L = ['BEGIN:VEVENT', `UID:${o.uid}`, `DTSTAMP:${stamp()}`, `DTSTART;VALUE=DATE:${icsDate(o.date)}`,
      `DTEND;VALUE=DATE:${icsDate(addDays(o.date, 1))}`, `SUMMARY:${icsEsc(o.summary)}`, `DESCRIPTION:${icsEsc(o.desc)}`, 'TRANSP:TRANSPARENT'];
    if (o.rrule) L.push('RRULE:' + o.rrule);
    o.alarms.forEach(a => L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(o.summary)}`, `TRIGGER:${dur(a)}`, 'END:VALARM'));
    L.push('END:VEVENT');
    return L;
  }
  function monthlyRule(date, interval, until, count) {
    let r = `FREQ=MONTHLY;INTERVAL=${interval}`;
    if (parse(date).d > 28) r += ';BYMONTHDAY=-1';
    if (count) r += `;COUNT=${count}`; else if (until) r += `;UNTIL=${icsDate(until)}`;
    return r;
  }
  const inrPlain = n => 'Rs ' + Math.round(n).toLocaleString('en-IN');
  function tenantEvents(db, t, today) {
    today = today || todayStr();
    const s = db.settings; const [hh, mi] = (s.alertTime || '09:00').split(':').map(Number); const at = hh * 60 + mi;
    const g = Number(s.graceDays) || 4;
    const dues = tenantDues(t, addDays(today, 800));
    const nextDue = (dues.find(d => d.date >= today) || {}).date;
    if (!nextDue) return [];
    const cyc = Number(t.cycle) || 1;
    const amt = amountAt(t.rentHistory, nextDue) * cyc;
    const every = cyc === 1 ? 'every month' : `every ${cyc} months`;
    const L = [];
    L.push(...event({
      uid: `rent-${t.id}-due@rent-emi-diary`, date: nextDue, rrule: monthlyRule(nextDue, cyc, t.endDate),
      summary: `Rent due: ${t.name} (${inrPlain(amt)})`,
      desc: `Rent of ${inrPlain(amt)} expected from ${t.name}, ${every}. When it comes, mark it as received in Rent Diary.`,
      alarms: [at]
    }));
    const check = addDays(nextDue, g + 1);
    L.push(...event({
      uid: `rent-${t.id}-check@rent-emi-diary`, date: check, rrule: monthlyRule(check, cyc, t.endDate ? addDays(t.endDate, g + 1) : null),
      summary: `Rent check: ${t.name}`,
      desc: `Rent from ${t.name} was due ${g + 1} days ago. If it has not come yet, follow up. If it has, mark it in Rent Diary.`,
      alarms: [at]
    }));
    return L;
  }
  function emiEvents(db, e, today) {
    today = today || todayStr();
    const s = db.settings; const [hh, mi] = (s.alertTime || '09:00').split(':').map(Number); const at = hh * 60 + mi;
    const n = Number(s.emiAlertDays) || 3;
    const sum = emiSummary(e, today);
    if (!sum.next) return [];
    const date = sum.next.date;
    return event({
      uid: `emi-${e.id}@rent-emi-diary`, date, rrule: monthlyRule(date, 1, null, sum.remainingCount),
      summary: `EMI debit: ${e.name} (${inrPlain(sum.next.amount)})`,
      desc: `EMI of ${inrPlain(sum.next.amount)} for ${e.name} is auto-debited today${e.account ? ' from ' + e.account : ''}. Check the balance in that account before this date.`,
      alarms: [at - n * 1440, at]
    });
  }
  function buildIcs(eventLines) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rent EMI Diary//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...eventLines, 'END:VCALENDAR'];
    return L.map(fold).join('\r\n') + '\r\n';
  }

  // ---------- CSV ----------
  function csv(db, from, to) {
    const q = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = [['Date', 'Kind', 'Name', 'Category', 'Type', 'Amount (Rs)', 'Mode', 'For due dates', 'Note']];
    const byId = {}; db.tenants.forEach(t => { byId[t.id] = t; });
    db.payments.filter(p => p.date >= from && p.date <= to).forEach(p => {
      const t = byId[p.tenantId] || {};
      rows.push([p.date, 'Rent received', t.name || '(deleted)', t.category || '', t.type || '', p.amount, p.mode || '', (p.dueKeys || []).join(' '), p.note || '']);
    });
    const today = todayStr();
    db.emis.forEach(e => emiDebits(e, to).filter(d => d.date >= from && d.date <= today).forEach(d => {
      rows.push([d.date, d.missed ? 'EMI not debited' : 'EMI debited', e.name, '', e.lender || '', d.missed ? 0 : d.amount, 'Auto-debit', '', e.account || '']);
    }));
    rows.sort((a, b) => (a[0] === 'Date' ? -1 : b[0] === 'Date' ? 1 : a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n');
  }

  return {
    pad, todayStr, parse, toStr, dim, addMonthsAnchored, addDays, daysBetween, ym, monthsInRange,
    blank, normalize, isValidBackup, amountAt, setAmountFrom, tenantDues, computeTenant, tenantSummary, remapPayments,
    emiDebits, emiSummary, homeData, report, tenantEvents, emiEvents, buildIcs, csv
  };
})();
if (typeof module !== 'undefined') module.exports = RD;
