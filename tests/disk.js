// A SQLite file standing in for the phone's database. Run directly, it saves n entries and then dies without closing.
const { DatabaseSync } = require('node:sqlite');
const open = (file) => {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS storage (key TEXT PRIMARY KEY, value TEXT)');
  return {
    getItem: async (k) => db.prepare('SELECT value FROM storage WHERE key=?').get(k)?.value ?? null,
    setItem: async (k, v) => { db.prepare('INSERT INTO storage VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, v); },
  };
};
const make = (n) => ({ people: [{ id: 1, name: 'علی', phone: '', entries: Array.from({ length: n }, (_, i) => ({ id: i + 2, kind: 'gave', amount: 10.5, note: 'Cash for the shop', date: '2026-12-31', time: '14:30' })) }], spends: [], next: n + 2 });
module.exports = { open, make };
if (require.main === module) {
  require('../src/records')(open(process.argv[2])).save(make(Number(process.argv[3]))).then(() => process.kill(process.pid, 'SIGKILL'));
}
