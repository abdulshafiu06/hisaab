const test = require('node:test');
const assert = require('node:assert/strict');
const makeBackup = require('../src/backup');
const makeDrive = require('./drive');
const sample = require('./sample');

const rec = (...names) => ({ people: names.map((name, i) => ({ id: i + 1, name, phone: '', entries: [] })), spends: [], next: names.length + 1 });
const phone = (drive, data = rec(), store = new Map()) => {
  const p = { data, store, state: {}, tokens: ['old'], email: 'a@example.com' };
  p.open = () => (p.b = makeBackup({
    storage: { getItem: async (k) => store.get(k) ?? null, setItem: async (k, v) => { store.set(k, v); } },
    auth: { signIn: async () => p.email, token: async () => p.tokens[0], forget: async () => { p.tokens = ['new']; }, signOut: async () => {} },
    fetch: drive.fetch, getData: () => p.data, onChange: (s) => { p.state = s; }, delay: 1e8, retry: 1e8,
  }));
  p.open();
  p.edit = async (d) => { p.data = d; p.b.changed(); await p.b.run(); };
  return p;
};
const names = (f) => JSON.parse(f.content).people.map((x) => x.name);

test('sign in backs up at once, and later changes update the same day\'s file', async () => {
  const d = makeDrive(), p = phone(d, sample);
  await p.b.signIn();
  assert.deepEqual(JSON.parse(d.backups()[0].content), sample);
  await p.edit(rec('Ali'));
  assert.equal(d.backups().length, 1);
  assert.deepEqual(names(d.backups()[0]), ['Ali']);
  assert.equal(p.state.waiting, false); assert.ok(p.state.lastAt);
  await p.b.run();
  assert.equal(d.puts, 2, 'nothing new, nothing sent');
});
test('a new phone never overwrites the old backup, and can restore it', async () => {
  const d = makeDrive(), old = phone(d, rec('Ali', 'Sana'));
  await old.b.signIn();
  const p = phone(d);
  await p.b.signIn(); await p.edit(rec('New'));
  assert.equal(p.state.status, 'choose'); assert.equal(p.state.pending.people, 2);
  assert.deepEqual(d.backups().map(names), [['Ali', 'Sana']]);
  p.data = await p.b.fetchCopy(p.state.pending); await p.b.accepted();
  assert.deepEqual(p.data, { ...rec('Ali', 'Sana'), accounts: [], budgets: {} });
  await p.edit(rec('Ali', 'Sana', 'Omar'));
  assert.equal(p.state.status, 'idle'); assert.equal(d.backups().length, 2);
  await old.edit(rec('Ali'));
  assert.equal(old.state.status, 'choose', 'the old phone now has to choose');
});
test('keeping this phone\'s records leaves the other copy on Drive', async () => {
  const d = makeDrive();
  await phone(d, rec('Ali')).b.signIn();
  const p = phone(d, rec('Mine'));
  await p.b.signIn(); await p.b.keepPhone();
  assert.deepEqual(d.backups().map(names), [['Ali'], ['Mine']]);
  assert.equal(p.state.status, 'idle');
});
test('changes made offline are sent later, even after the app was closed', async () => {
  const d = makeDrive(), p = phone(d, rec('Ali'));
  await p.b.signIn(); d.online = false; await p.edit(rec('Ali', 'Sana'));
  assert.equal(p.state.status, 'offline'); assert.equal(p.state.waiting, true);
  d.online = true; p.open(); await p.b.start();
  assert.deepEqual(names(d.backups()[0]), ['Ali', 'Sana']); assert.equal(p.state.waiting, false);
});
test('an upload whose answer was lost is recognised as our own', async () => {
  const d = makeDrive(), p = phone(d, rec('Ali'));
  d.loseAnswer = true; await p.b.signIn(); assert.equal(p.state.status, 'offline');
  d.loseAnswer = false; p.open(); await p.b.start();
  assert.equal(p.state.status, 'idle'); assert.equal(d.backups().length, 1);
});
test('a change during an upload is not marked as backed up', async () => {
  const d = makeDrive(), p = phone(d, rec('Ali'));
  await p.b.signIn();
  d.during = () => { d.during = null; p.data = rec('Ali', 'B', 'C'); p.b.changed(); };
  await p.edit(rec('Ali', 'B'));
  assert.equal(p.state.waiting, true); assert.deepEqual(names(d.backups()[0]), ['Ali', 'B']);
  await p.b.run(); assert.deepEqual(names(d.backups()[0]), ['Ali', 'B', 'C']);
});
test('expired sign-in renews itself; full Drive and bad files are reported', async () => {
  const d = makeDrive(), p = phone(d, rec('Ali'));
  d.expired = true; await p.b.signIn(); assert.equal(p.state.status, 'idle');
  d.full = true; await p.edit(rec('Ali', 'B')); assert.equal(p.state.status, 'full'); assert.equal(p.state.waiting, true);
  d.backups()[0].content = '{"people":[{}],"spends":[],"next":2}';
  await assert.rejects(p.b.fetchCopy(p.state.files[0]));
});
test('only the newest 20 days are kept, and signing out stops backups', async () => {
  const d = makeDrive(), p = phone(d, rec('Ali'));
  await p.b.signIn();
  for (let i = 0; i < 24; i++) { d.backups().forEach((f) => { f.name = 'Hisaab earlier day.json'; }); await p.edit(rec('Ali', 'Day ' + i)); }
  assert.equal(d.backups().length, 20);
  assert.deepEqual(names(d.backups().at(-1)), ['Ali', 'Day 23']);
  const puts = d.puts; await p.b.signOut(); await p.edit(rec('Z')); assert.equal(d.puts, puts); assert.equal(p.state.email, '');
});
test('restoring an older copy never writes over today\'s copy', async () => {
  const d = makeDrive(), p = phone(d, rec('Old'));
  await p.b.signIn(); d.backups()[0].name = 'Hisaab earlier day.json';
  await p.edit(rec('Good', 'Records'));
  p.data = await p.b.fetchCopy(p.state.files[1]); await p.b.accepted(); await p.edit(p.data);
  assert.equal(p.state.status, 'idle');
  assert.deepEqual(d.backups().map(names), [['Old'], ['Good', 'Records'], ['Old']]);
});
test('accounts, budgets and the account of each expense come back on a new phone', async () => {
  const d = makeDrive(), all = {
    ...sample, next: 400,
    accounts: [{ id: 301, name: 'Cash', base: 15000 }, { id: 302, name: 'میزان Bank', base: null }], budgets: { '2026-12': 25000 },
    spends: [...sample.spends, { id: 303, cat: 'Food', amount: 3000, note: 'Dinner', date: '2026-12-31', time: '18:30', acc: 301 }],
  };
  await phone(d, all).b.signIn();
  const p = phone(d);
  await p.b.signIn();
  assert.deepEqual(await p.b.fetchCopy(p.state.files[0]), all);
});
test('accounts alone are backed up on sign in', async () => {
  const d = makeDrive();
  await phone(d, { ...rec(), accounts: [{ id: 1, name: 'Cash', base: 0 }], budgets: {}, next: 2 }).b.signIn();
  assert.equal(d.backups().length, 1);
});
