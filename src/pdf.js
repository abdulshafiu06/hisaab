// What each PDF report holds, and the page that is printed from it.
const { today, day, clock, monthName, num, rs, newestFirst, total, sum, bal, byCat, inMonth } = require('./core');

// A range is { from, to }, each like '2026-12-31 14:05'. Both ends count. The summary of everyone has no range.
const at = (e) => e.date + ' ' + (e.time || '00:00');

// The range a report starts with when the user chooses dates: whole days that cover everything it shows.
const firstRange = ({ report, people, openId, month }) => {
  const days = report === 'person' ? people.find((p) => p.id === openId).entries.map((e) => e.date).concat(today()).sort() : [];
  const [y, m] = month.split('-').map(Number);
  const [a, b] = report === 'month' ? [month + '-01', month + '-' + new Date(y, m, 0).getDate()] : [days[0] || today(), days[days.length - 1] || today()];
  return { from: a + ' 00:00', to: b + ' 23:59' };
};

// Rows come newest first, so the first row of each day carries the date that is printed above that day.
const byDay = (rows) => rows.map((r, i) => ({ ...r, head: i && rows[i - 1].date === r.date ? '' : day(r.date) }));
const time = (e) => (e.time ? clock(e.time) : '');

const makeReport = ({ report, people, spends, openId, month, range }) => {
  const made = 'Made on ' + day(today());
  const inside = (e) => !range || (at(e) >= range.from && at(e) <= range.to);
  if (report === 'month') {
    const list = range ? spends.filter(inside).sort(newestFirst) : inMonth(spends, month), all = total(list);
    return {
      title: range ? 'Expenses' : 'Expenses, ' + monthName(month), sub: made, h1: 'Details', h2: 'Category', h3: 'Amount', f2: '', f3: num(all),
      stats: [{ label: 'Total spent', value: rs(all) }, ...byCat(list).slice(0, 3).map(([label, n]) => ({ label, value: rs(n) }))],
      rows: byDay(list.map((x) => ({ id: x.id, date: x.date, a: x.note, small: time(x), b: x.cat, c: num(x.amount) }))),
    };
  }
  const me = people.find((p) => p.id === openId);
  if (report === 'person' && me) {
    // Only the chosen entries count, so a second PDF can follow one already sent without repeating its amounts.
    const shown = { entries: me.entries.filter(inside) }, b = bal(shown);
    const name = '\u2068' + me.name + '\u2069'; // keeps an Urdu name from reordering the English around it
    const count = (kind) => { const n = shown.entries.filter((e) => e.kind === kind).length; return `(${n} ${n === 1 ? 'Transaction' : 'Transactions'})`; };
    return {
      title: me.name, big: true, sub: 'Hisaab statement. ' + made, h1: 'Details', h2: 'Gave', h3: 'Took', f2: num(sum(shown, 'gave')), f3: num(sum(shown, 'took')),
      stats: [{ label: b > 0 ? 'Receivable' : b < 0 ? 'Payable' : 'All settled', value: rs(b) }],
      summary: [
        [`Total taken from ${name}:`, rs(sum(shown, 'took')), count('took')],
        [`Total given to ${name}:`, rs(sum(shown, 'gave')), count('gave')],
        ['Net balance:', b < 0 ? 'Rs -' + num(b) : rs(b), ''],
      ],
      rows: byDay([...shown.entries].sort(newestFirst).map((e) => ({
        id: e.id, date: e.date, a: e.note, small: time(e), b: e.kind === 'gave' ? num(e.amount) : '', c: e.kind === 'took' ? num(e.amount) : '',
      }))),
    };
  }
  const bals = people.map((p) => [p, bal(p)]);
  const rec = bals.reduce((t, [, b]) => t + Math.max(0, b), 0), pay = bals.reduce((t, [, b]) => t + Math.max(0, -b), 0);
  return {
    title: 'Hisaab summary', big: true, sub: made, h1: 'Person', h2: 'Receivable', h3: 'Payable', f2: num(rec), f3: num(pay),
    stats: [{ label: 'Total receivable', value: rs(rec) }, { label: 'Total payable', value: rs(pay) }],
    rows: bals.map(([p, b]) => ({ id: p.id, a: p.name, small: b ? '' : 'Settled', b: b > 0 ? num(b) : '', c: b < 0 ? num(b) : '' })),
  };
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

// Printed at the bottom of every page: an icon and the text beside it.
const CONTACT = [
  ['<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c6 6 6 14 0 20M12 2c-6 6-6 14 0 20"/>', 'abdulshafiu06.github.io/hisaab'],
  ['<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3.1-.3 6.4-1.5 6.4-7A5.4 5.4 0 0 0 20 4.8 5 5 0 0 0 19.9 1S18.7.6 16 2.5a13.400 13.400 0 0 0-7 0C6.300.6 5.100 1 5.100 1A5 5 0 0 0 5 4.800a5.400 5.400 0 0 0-1.500 3.700c0 5.400 3.300 6.600 6.400 7A3.400 3.400 0 0 0 9 18.100V22"/>', 'github.com/abdulshafiu06'],
  ['<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 7 10-7"/>', 'abdulshafiu28@gmail.com'],
];

const toHtml = (rep, color, margin) => `<!doctype html><html><head><meta charset="utf-8"><style>
@page{size:A4;margin:${margin}px ${margin}px ${margin && 24}px;@bottom-right{content:"Page " counter(page) " / " counter(pages);font:9px/12px system-ui,Roboto,sans-serif;color:#5a5f67;vertical-align:top;margin-top:-13px}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:14px/1.4 system-ui,-apple-system,Roboto,sans-serif;color:#1b1d21}
h1{margin:0;font-size:26px;line-height:1.2;overflow-wrap:anywhere}
p{margin:2px 0 16px;color:#5a5f67}
.box{background:${color};color:#fff;border-radius:10px;padding:12px 16px}
.box div{display:flex;justify-content:space-between;gap:12px;padding:2px 0}
.big{display:flex;gap:16px;padding:14px 18px}
.big div{display:block;flex:1;font-size:16px}
.big b{display:block;font-size:38px;line-height:1.15}
table{width:100%;margin-top:16px;border-collapse:collapse;table-layout:fixed}
th,td{padding:7px 0 7px 8px;text-align:right;vertical-align:top;border-bottom:1px solid #dfe2e6;overflow-wrap:anywhere}
th:first-child,td:first-child{width:50%;padding-left:0;text-align:left}
th{border-bottom:2px solid #1b1d21}
tr{break-inside:avoid}
small{display:block;font-size:12px;color:#5a5f67}
.sum{margin-top:18px}
.sum h2{margin:0 0 6px;font-size:18px}
.sum div{display:flex;padding:5px 0;color:#5a5f67}
.sum span{flex:1;min-width:0;padding-right:12px;overflow-wrap:anywhere}
.sum b{font-weight:500;color:#1b1d21}
footer{position:fixed;left:0;right:0;bottom:0;height:24px;padding-top:10px;border-top:1.5px solid #8b9098;display:flex;gap:18px;font-size:9px;line-height:12px;color:#3a3e45}
footer span{display:flex;align-items:center;gap:5px}
footer svg{display:block;flex:none;width:11px;height:11px;fill:none;stroke:#3a3e45;stroke-width:2}
tfoot td{height:40px;padding:0;border:0}
.day{break-after:avoid}
.day td{padding:9px 0 7px 8px;font-weight:700;background:#f3f4f6;border-bottom:1px solid #c9cdd3}
.day td:first-child,.in td:first-child{padding-left:8px}
.total td{font-weight:700;border:0}
</style></head><body>
<h1 dir="auto">${esc(rep.title)}</h1><p>${esc(rep.sub)}</p>
<div class="box${rep.big ? ' big' : ''}">${rep.stats.map((s) => `<div><span>${esc(s.label)}</span><b${rep.big && s.value.length > 13 ? ' style="font-size:24px"' : ''}>${esc(s.value)}</b></div>`).join('')}</div>
${rep.summary ? `<section class="sum"><h2>Summary</h2>${rep.summary.map(([a, v, n]) => `<div><span>${esc(a)}</span><span><b>${esc(v)}</b> ${n}</span></div>`).join('')}</section>` : ''}
<table><thead><tr><th>${rep.h1}</th><th>${rep.h2}</th><th>${rep.h3}</th></tr></thead><tbody>
${rep.rows.map((r) => `${r.head ? `<tr class="day"><td colspan="3">${r.head}</td></tr>` : ''}<tr${r.date ? ' class="in"' : ''}><td>${esc(r.a)}${r.small ? `<small>${esc(r.small)}</small>` : ''}</td><td>${esc(r.b)}</td><td>${esc(r.c)}</td></tr>`).join('\n')}
<tr class="total"><td>Total</td><td>${rep.f2}</td><td>${rep.f3}</td></tr>
</tbody><tfoot><tr><td colspan="3"></td></tr></tfoot></table>
<footer>${CONTACT.map(([icon, text]) => `<span><svg viewBox="0 0 24 24">${icon}</svg>${text}</span>`).join('')}</footer></body></html>`;

const fileName = (rep) => `${rep.title} - ${today()}`.replace(/[\\/:*?"<>|%#\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';

module.exports = { makeReport, firstRange, toHtml, fileName };
