// Reads and writes all records as one unit, so a save is either complete or did not happen.
const KEY = 'hisaab.v1';

const text = (v) => typeof v === 'string';
const entry = (e) => e && e.id > 0 && Number.isFinite(e.amount) && text(e.note) && /^\d{4}-\d\d-\d\d$/.test(e.date);
const account = (a) => a && a.id > 0 && a.name && text(a.name) && (a.base === null || Number.isFinite(a.base));
// Accounts and budgets came in version 1.5, so older records and backups do not have them.
const check = (d) => {
  const ok = d && d.next > 0 && Array.isArray(d.people) && Array.isArray(d.spends) && d.spends.every((e) => entry(e) && text(e.cat))
    && (d.accounts === undefined || (Array.isArray(d.accounts) && d.accounts.every(account)))
    && (d.budgets === undefined || (d.budgets && typeof d.budgets === 'object' && Object.values(d.budgets).every(Number.isFinite)))
    && d.people.every((p) => p && p.id > 0 && p.name && text(p.name) && Array.isArray(p.entries) && p.entries.every(entry));
  if (!ok) throw new Error('These records are not readable');
  return { people: d.people, spends: d.spends, accounts: d.accounts || [], budgets: d.budgets || {}, next: d.next };
};

module.exports = (storage) => {
  let queue = Promise.resolve();
  return {
    async load() {
      const text = await storage.getItem(KEY);
      if (!text) return { people: [], spends: [], accounts: [], budgets: {}, next: 1 };
      return check(JSON.parse(text));
    },
    // One write at a time, so an older save can never land on top of a newer one.
    save: (data) => (queue = queue.catch(() => {}).then(() => storage.setItem(KEY, JSON.stringify(data)))),
  };
};
module.exports.check = check;
