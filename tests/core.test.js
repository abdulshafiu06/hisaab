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

test('budgets carry on to later months, and accounts can go below zero', () => {
  const { budgetOf, usedFrom, accBal, money, typed } = require('../src/core');
  const b = { '2026-11': 20000, '2027-01': 0 };
  assert.deepEqual(['2026-10', '2026-11', '2026-12', '2027-01', '2027-02'].map((m) => budgetOf(b, m)), [0, 20000, 20000, 0, 0]);
  const spends = [{ acc: 1, amount: 0.1, date: '2026-12-01' }, { acc: 1, amount: 700.2, date: '2026-11-01' }, { acc: 2, amount: 5, date: '2026-12-01' }, { amount: 9, date: '2026-12-01' }];
  assert.equal(usedFrom(spends, 1, '2026-12'), 0.1);
  assert.equal(accBal(spends, { id: 1, base: 500 }), -200.3);
  assert.equal(accBal(spends, { id: 1, base: null }), null);
  assert.deepEqual([money(-800), money(0), money(1500)], ['Rs -800', 'Rs 0', 'Rs 1,500']);
  assert.deepEqual(['', '1,500', '-20.5', 'abc', '1-2'].map(typed), [null, 1500, -20.5, NaN, NaN]);
});

test('the person changed last moves to the top and nobody is lost', () => {
  const { editPerson } = require('../src/core');
  const list = [{ id: 1, name: 'Shaharyar' }, { id: 2, name: 'Home' }, { id: 3, name: 'Ali' }];
  assert.deepEqual(editPerson(list, 2, () => ({ name: 'House' })), [{ id: 2, name: 'House' }, list[0], list[2]]);
  assert.equal(editPerson(list, 9, () => ({})), list);
  assert.equal(list[1].name, 'Home');
});
