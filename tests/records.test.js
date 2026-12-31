const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const records = require('../src/records');
const { open, make } = require('./disk');
const file = () => path.join(mkdtempSync(path.join(require('node:os').tmpdir(), 'hisaab-')), 'db');

test('first start is empty', async () => assert.deepEqual(await records(open(file())).load(), { people: [], spends: [], accounts: [], budgets: {}, next: 1 }));
test('records survive the app being killed right after each save', async () => {
  const f = file();
  for (const n of [1, 2, 50, 40000]) {
    assert.equal(spawnSync(process.execPath, [path.join(__dirname, 'disk.js'), f, String(n)]).signal, 'SIGKILL');
    assert.deepEqual(await records(open(f)).load(), { accounts: [], budgets: {}, ...make(n) });
  }
});
test('the newest save wins even when an older write is slow', async () => {
  let value, wait = 30;
  const r = records({ getItem: async () => value, setItem: async (_, v) => { await new Promise((ok) => setTimeout(ok, wait)); wait = 0; value = v; } });
  await Promise.all([r.save(make(1)), r.save(make(2))]);
  assert.equal((await r.load()).next, 4);
});
test('unreadable records raise an error and are left as they were', async () => {
  const s = open(file());
  await s.setItem('hisaab.v1', '{"people":[');
  await assert.rejects(records(s).load());
  assert.equal(await s.getItem('hisaab.v1'), '{"people":[');
});
test('accounts and budgets are kept, and damaged ones are refused', () => {
  const d = { ...make(1), accounts: [{ id: 9, name: 'Cash', base: 500 }, { id: 10, name: 'Bank', base: null }], budgets: { '2026-12': 25000 } };
  assert.deepEqual(records.check(JSON.parse(JSON.stringify(d))), d);
  assert.throws(() => records.check({ ...d, accounts: [{ id: 9, name: '', base: 1 }] }));
  assert.throws(() => records.check({ ...d, budgets: { '2026-12': 'x' } }));
});
