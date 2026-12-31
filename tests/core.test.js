const test = require('node:test');
const assert = require('node:assert/strict');
const { calc, press, bal, withBalance, byCat, shift, pretty, clock, when, MAX } = require('../src/core');
const type = (keys) => keys.reduce(press, '');
const person = (...e) => ({ entries: e.map(([kind, amount, date = '2026-12-01'], i) => ({ id: i + 1, kind, amount, date })) });

test('calculator order, trailing operator, divide by zero and no negatives', () => {
  assert.equal(calc('100+50×2'), 200);
  assert.equal(calc('100-20÷4'), 95);
  assert.equal(calc('100+'), 100);
  assert.equal(calc('5÷0'), 0);
  assert.equal(calc('5-9'), 0);
  assert.equal(calc(''), 0);
  assert.equal(calc('10÷3'), 3.33);
});
test('keypad', () => {
  assert.equal(type(['0', '5']), '5');
  assert.equal(type(['5', '00']), '500');
  assert.equal(type(['00']), '');
  assert.equal(type(['.', '5', '0', '9']), '0.50');
  assert.equal(type(['1', '.', '5', '00']), '1.50');
  assert.equal(type(['5', '+', '×', '2', '=']), '10');
  assert.equal(type(['1', '2', 'del']), '1');
  assert.equal(type('1234567890'.split('')), '123456789');
  assert.equal(type('12345678'.split('').concat('00')), '12345678');
  assert.ok(calc('999999999×999999999') > MAX);
  assert.equal(press('999999999×999999999', '='), '999999999×999999999');
});
test('balances settle exactly', () => {
  assert.equal(bal(person(['gave', 0.1], ['gave', 0.2], ['took', 0.3])), 0);
  assert.equal(bal(person(['gave', 10000], ['gave', 6500], ['took', 2000])), 14500);
});
test('running balance follows the date, not the order of entry', () => {
  const rows = withBalance(person(['took', 50, '2026-12-20'], ['gave', 200, '2026-12-01']));
  assert.deepEqual(rows.map((r) => r.run), [150, 200]);
});
test('categories, months and display', () => {
  assert.deepEqual(byCat([{ cat: 'Food', amount: 1 }, { cat: 'Bills', amount: 5 }, { cat: 'Food', amount: 2 }]), [['Bills', 5], ['Food', 3]]);
  assert.equal(shift('2026-12', 1), '2027-01');
  assert.equal(shift('2026-01', -1), '2025-12');
  assert.equal(pretty('12500-3.5'), '12,500 − 3.5');
});
test('time decides the order within a day and shows as AM or PM', () => {
  const at = (id, time) => ({ id, kind: 'gave', amount: id, date: '2026-12-01', time });
  assert.deepEqual(withBalance({ entries: [at(1, '18:30'), at(2, '09:05')] }).map((e) => e.id), [1, 2]);
  assert.deepEqual(['00:05', '12:00', '14:30'].map(clock), ['12:05 AM', '12:00 PM', '2:30 PM']);
  assert.equal(when(at(1, '14:30')), '1 Dec 2026, 2:30 PM');
  assert.equal(when({ date: '2026-12-01' }), '1 Dec 2026');
});
