// Money, date and calculator rules. No screen code here, so the tests run it in Node.
module.exports = (() => {
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MAX = 999999999999;
  const two = (n) => String(n).padStart(2, '0');
  // Keep every total at whole paisa so 0.1 + 0.2 - 0.3 settles at exactly 0.
  const round = (n) => Math.round(n * 100) / 100;

  const isoDate = (d) => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  const isoTime = (d) => two(d.getHours()) + ':' + two(d.getMinutes());
  const now = () => isoTime(new Date());
  const today = () => isoDate(new Date());
  const day = (iso) => { const [y, m, d] = iso.split('-').map(Number); return d + ' ' + MONTHS[m - 1].slice(0, 3) + ' ' + y; };
  const clock = (time) => { const [h, m] = time.split(':').map(Number); return (h % 12 || 12) + ':' + two(m) + (h < 12 ? ' AM' : ' PM'); };
  const when = (e) => day(e.date) + (e.time ? ', ' + clock(e.time) : '');
  const monthName = (key) => { const [y, m] = key.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; };
  const shift = (key, by) => { const [y, m] = key.split('-').map(Number), n = y * 12 + m - 1 + by; return Math.floor(n / 12) + '-' + two(n % 12 + 1); };
  const commas = (whole) => whole.replace(/\B(?=(\d{3})+$)/g, ',');
  const num = (n) => { const [w, d] = String(round(Math.abs(n))).split('.'); return commas(w) + (d ? '.' + d : ''); };
  const rs = (n) => 'Rs ' + num(n);

  const stamp = (e) => e.date + (e.time || '');
  const newestFirst = (a, b) => stamp(a) < stamp(b) ? 1 : stamp(a) > stamp(b) ? -1 : b.id - a.id;
  const total = (list) => round(list.reduce((t, x) => t + x.amount, 0));
  const inMonth = (spends, key) => spends.filter((x) => x.date.slice(0, 7) === key).sort(newestFirst);
  const sum = (p, kind) => total(p.entries.filter((e) => e.kind === kind));
  const bal = (p) => round(sum(p, 'gave') - sum(p, 'took'));
  const byCat = (list) => {
    const t = {};
    list.forEach((x) => { t[x.cat] = round((t[x.cat] || 0) + x.amount); });
    return Object.entries(t).sort((a, b) => b[1] - a[1]);
  };
  // Newest first, each with the balance as it stood after that entry.
  const withBalance = (p) => {
    let run = 0;
    return [...p.entries].sort(newestFirst).reverse().map((e) => {
      run = round(run + (e.kind === 'gave' ? e.amount : -e.amount));
      return { ...e, run };
    }).reverse();
  };

  // × and ÷ before + and -, never below zero.
  const calc = (text) => {
    const parts = text.match(/\d+\.?\d*|[-+×÷]/g) || [];
    while (parts.length && /^[-+×÷]$/.test(parts[parts.length - 1])) parts.pop();
    if (!parts.length) return 0;
    const sums = [Number(parts[0])];
    for (let i = 1; i < parts.length; i += 2) {
      const n = Number(parts[i + 1]), at = sums.length - 1;
      if (parts[i] === '×') sums[at] *= n;
      else if (parts[i] === '÷') sums[at] = n ? sums[at] / n : 0;
      else sums.push(parts[i] === '-' ? -n : n);
    }
    return Math.max(0, round(sums.reduce((a, b) => a + b, 0)));
  };
  // What the amount becomes after one keypad press.
  const press = (x, key) => {
    const last = x.split(/[-+×÷]/).pop();
    let out;
    if (key === 'C') out = '';
    else if (key === 'del') out = x.slice(0, -1);
    else if (key === '=') { const n = calc(x); out = n > MAX ? x : n ? String(n) : ''; }
    else if (/^[-+×÷]$/.test(key)) out = !x ? '' : /[-+×÷]$/.test(x) ? x.slice(0, -1) + key : x + key;
    else if (key === '.') out = last.includes('.') ? x : last ? x + '.' : x + '0.';
    else if (/\.\d\d$/.test(last) || last.replace('.', '').length + key.length > 9) out = x;
    else if (key === '00') out = !last || last === '0' ? x : /\.\d$/.test(last) ? x + '0' : x + '00';
    else out = last === '0' ? x.slice(0, -1) + key : x + key;
    return out.length <= 40 ? out : x;
  };
  // Changes one person and moves them to the top, so the list runs from the latest change to the oldest.
  const editPerson = (people, id, change) => { const p = people.find((x) => x.id === id); return p ? [{ ...p, ...change(p) }, ...people.filter((x) => x !== p)] : people; };
  // A budget stays in use for later months until another one is set. 0 means no budget.
  const budgetOf = (budgets, month) => budgets[Object.keys(budgets).filter((m) => m <= month).sort().pop()] || 0;
  const usedFrom = (spends, acc, month = '') => total(spends.filter((x) => x.acc === acc && x.date.startsWith(month)));
  // base is what the account held before every expense recorded from it. null means the user tracks no balance.
  const accBal = (spends, a) => a.base === null ? null : round(a.base - usedFrom(spends, a.id));
  // An amount below zero keeps its minus sign.
  const money = (n) => n < 0 ? 'Rs -' + num(n) : rs(n);
  // Reads a typed amount: null when empty, NaN when it is not a number.
  const typed = (text) => { const t = text.replace(/[,\s]/g, ''); return !t ? null : /^-?(\d+\.?\d*|\.\d+)$/.test(t) && Math.abs(t) <= MAX ? round(Number(t)) : NaN; };
  const pretty = (x) => x
    .replace(/\d+(\.\d*)?/g, (m) => { const [w, d] = m.split('.'); return commas(w) + (d === undefined ? '' : '.' + d); })
    .replace(/[-+×÷]/g, (o) => ' ' + (o === '-' ? '−' : o) + ' ');

  return { MONTHS, MAX, isoDate, isoTime, today, now, day, clock, when, monthName, shift, num, rs, newestFirst, total, inMonth, sum, bal, byCat, withBalance, calc, press, pretty, budgetOf, usedFrom, accBal, money, typed, editPerson };
})();
