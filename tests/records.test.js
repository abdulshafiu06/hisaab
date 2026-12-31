const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const records = require('../src/records');
const { open, make } = require('./disk');
const file = () => path.join(mkdtempSync(path.join(require('node:os').tmpdir(), 'hisaab-')), 'db');

test('first start is empty', async () => assert.deepEqual(await records(open(file())).load(), { people: [], spends: [], next: 1 }));
test('records survive the app being killed right after each save', async () => {
  const f = file();
  for (const n of [1, 2, 50, 40000]) {
    assert.equal(spawnSync(process.execPath, [path.join(__dirname, 'disk.js'), f, String(n)]).signal, 'SIGKILL');
    assert.deepEqual(await records(open(f)).load(), make(n));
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
