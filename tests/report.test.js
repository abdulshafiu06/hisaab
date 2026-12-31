const test = require('node:test');
const assert = require('node:assert/strict');
const { people, spends } = require('./sample');
const { makeReport, firstRange, toHtml, fileName } = require('../src/pdf');
const { total, inMonth } = require('../src/core');
const make = (report, openId) => makeReport({ report, people, spends, openId, month: '2026-12' });

test('figures match the spec', () => {
  assert.deepEqual(make('all').stats.map((s) => s.value), ['Rs 34,500', 'Rs 8,850']);
  assert.equal(make('person', 1).stats[0].value, 'Rs 14,500');
  assert.equal(make('month').stats[0].value, 'Rs 22,800');
  assert.equal(total(inMonth(spends, '2026-11')) - total(inMonth(spends, '2026-12')), 1400);
});
test('person statement runs newest to oldest', () => {
  assert.deepEqual(make('person', 1).rows.map((r) => r.id), [13, 12, 11]);
});
test('names cannot break the page or the file name', () => {
  const rep = makeReport({ report: 'person', openId: 1, spends: [], people: [{ id: 1, name: 'A/B <b>& Co', entries: [] }] });
  assert.ok(!toHtml(rep, '#000').includes('<b>& Co'));
  assert.match(fileName(rep), /^A B b & Co - \d{4}-\d\d-\d\d\.pdf$/);
});
test('chosen dates: only those entries count, and the dates are not printed', () => {
  const e = (id, kind, amount, d, time) => ({ id, kind, amount, note: 'n', date: '2026-12-' + d, time });
  const ali = { id: 1, name: 'Ali', entries: [e(1, 'gave', 300, '25', '10:00'), e(2, 'gave', 400, '29', '23:59'), e(3, 'took', 350, '30', '00:00'), e(4, 'gave', 150, '31', '18:00')] };
  const make = (range) => makeReport({ report: 'person', people: [ali], spends: [], openId: 1, month: '2026-12', range });
  assert.deepEqual(make(null).stats, [{ label: 'Receivable', value: 'Rs 500' }]);
  const rep = make({ from: '2026-12-30 00:00', to: '2026-12-31 23:59' });
  assert.deepEqual(rep.rows.map((r) => r.id), [4, 3]);
  assert.deepEqual(rep.summary.map((x) => x.slice(1)), [['Rs 350', '(1 Transaction)'], ['Rs 150', '(1 Transaction)'], ['Rs -200', '']]);
  assert.deepEqual(rep.stats, [{ label: 'Payable', value: 'Rs 200' }]);
  assert.deepEqual([rep.f2, rep.f3], ['150', '350']);
  assert.ok(!/12:00 AM to|11:59 PM|Before/.test(toHtml(rep, '#000', 0)));
  const first = make({ from: '2026-12-25 00:00', to: '2026-12-29 23:59' });
  assert.deepEqual(first.stats, [{ label: 'Receivable', value: 'Rs 700' }]);
});
test('chosen times count to the minute, both ends included', () => {
  const x = (id, time) => ({ id, cat: 'Food', amount: id, note: 'n', date: '2026-12-31', time });
  const rep = makeReport({ report: 'month', people: [], spends: [x(1, '09:59'), x(2, '10:00'), x(3, '18:30'), x(4, '18:31')], month: '2026-12', range: { from: '2026-12-31 10:00', to: '2026-12-31 18:30' } });
  assert.deepEqual(rep.rows.map((r) => r.id), [3, 2]);
  assert.equal(rep.f3, '5');
});
test('starting ranges cover everything', () => {
  assert.deepEqual(firstRange({ report: 'month', people, month: '2027-02' }), { from: '2027-02-01 00:00', to: '2027-02-28 23:59' });
  const all = { report: 'person', people, spends, openId: 1, month: '2026-12' };
  assert.equal(makeReport({ ...all, range: firstRange(all) }).rows.length, 3);
});
test('every PDF carries the footer; only a person has the Summary', () => {
  for (const rep of [make('all'), make('month'), make('person', 1)]) {
    const html = toHtml(rep, '#000', 40);
    assert.ok(html.includes('github.com/abdulshafiu06') && html.includes('counter(pages)'));
    assert.equal(html.includes('<h2>Summary</h2>'), rep.title === 'Bilal Ahmed');
  }
});
test('entries of one day share one date, newest day first', () => {
  const e = (id, d, time) => ({ id, kind: 'gave', amount: id, note: 'n' + id, date: '2026-12-' + d, time });
  const rep = makeReport({ report: 'person', openId: 1, spends: [], month: '2026-12', people: [{ id: 1, name: 'Ali', entries: [e(1, '05', '09:00'), e(2, '07', '10:00'), e(3, '05', '18:30'), e(4, '07'), e(5, '05', '12:00')] }] });
  assert.deepEqual(rep.rows.map((r) => [r.id, r.head, r.small]), [[2, '7 Dec 2026', '10:00 AM'], [4, '', ''], [3, '5 Dec 2026', '6:30 PM'], [5, '', '12:00 PM'], [1, '', '9:00 AM']]);
  assert.equal(toHtml(rep, '#000', 40).match(/5 Dec 2026/g).length, 1);
  assert.ok(!toHtml(make('all'), '#000', 40).includes('class="day"'));
});
