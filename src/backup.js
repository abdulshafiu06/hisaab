// Automatic backup to the user's own Google Drive.
// Every upload carries a random mark (rev). If the newest copy on Drive has a mark this phone does not know,
// it came from another phone or an earlier install, so nothing is uploaded until the user chooses.
const { check } = require('./records');
const { today } = require('./core');

const API = 'https://www.googleapis.com/drive/v3/files', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER = 'application/vnd.google-apps.folder', FIELDS = 'id,name,modifiedTime,appProperties';
const KEY = 'backup.v1', KEEP = 20;
const NONE = { email: '', rev: '', trying: '', accept: '', lastAt: '', dirty: false };
const fail = (code) => Object.assign(new Error(code), { code });

module.exports = ({ storage, auth, fetch, getData, onChange, delay = 4000, retry = 60000 }) => {
  let meta = NONE, files = [], pending = null, status = 'idle', running = false, again = false, edits = 0, session = 0, timer, opened;

  const show = (next = status) => {
    status = next;
    onChange({ email: meta.email, lastAt: meta.lastAt, waiting: meta.dirty, status, files, pending });
  };
  const keep = (patch) => { meta = { ...meta, ...patch }; return storage.setItem(KEY, JSON.stringify(meta)); };
  const later = (ms) => { clearTimeout(timer); timer = setTimeout(run, ms); };

  const call = async (url, options = {}, second) => {
    const token = await auth.token(), stop = new AbortController(), clock = setTimeout(() => stop.abort(), 30000);
    try {
      let res;
      try { res = await fetch(url, { ...options, signal: stop.signal, headers: { ...options.headers, Authorization: 'Bearer ' + token } }); } catch { throw fail('offline'); }
      if (res.status === 401 && !second) { await auth.forget(token); return await call(url, options, true); }
      if (res.status === 401) throw fail('signin');
      const body = await res.text().catch(() => { throw fail('offline'); });
      if (res.ok) return body ? JSON.parse(body) : null;
      if (body.includes('storageQuotaExceeded')) throw fail('full');
      if (/insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT/.test(body)) throw fail('permission');
      throw fail(res.status >= 500 || res.status === 429 ? 'offline' : 'error');
    } finally { clearTimeout(clock); }
  };
  const search = async (q, size) => (await call(`${API}?q=${encodeURIComponent(q + ' and trashed=false')}&orderBy=${encodeURIComponent('modifiedTime desc')}&pageSize=${size}&fields=${encodeURIComponent(`files(${FIELDS})`)}`)).files;
  const list = async () => (await search("appProperties has { key='hisaab' and value='backup' }", 100)).map((f) => ({ id: f.id, name: f.name, at: f.modifiedTime, rev: f.appProperties.rev, people: Number(f.appProperties.people), spends: Number(f.appProperties.spends) }));
  const folder = async () => {
    const [found] = await search(`name='Hisaab backup' and mimeType='${FOLDER}'`, 1);
    return (found || await call(API + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Hisaab backup', mimeType: FOLDER }) })).id;
  };
  const write = async (id, name, rev, data) => {
    const about = { name, mimeType: 'application/json', appProperties: { hisaab: 'backup', rev, people: String(data.people.length), spends: String(data.spends.length) } };
    if (!id) about.parents = [await folder()];
    const cut = 'cut' + rev;
    const body = `--${cut}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(about)}\r\n--${cut}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(data)}\r\n--${cut}--`;
    return call(`${UPLOAD}${id ? '/' + id : ''}?uploadType=multipart&fields=${FIELDS}`, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + cut }, body });
  };

  // One round: look at Drive, then upload if something changed. One file per day, so older days stay as they were.
  async function run() {
    clearTimeout(timer);
    if (!meta.email) return;
    if (running) { again = true; return; }
    running = true; again = false;
    const mine = session, gone = () => mine !== session;
    show('busy');
    let next = 'idle';
    try {
      const found = await list();
      if (gone()) return;
      files = found;
      const newest = files[0];
      if (newest && ![meta.rev, meta.trying, meta.accept].includes(newest.rev)) { pending = newest; next = 'choose'; return; }
      pending = null;
      // The last upload arrived even though its answer was lost on the way.
      if (newest && newest.rev === meta.trying && meta.rev !== meta.trying) await keep({ rev: meta.trying, lastAt: newest.at });
      if (!meta.dirty) return;
      const seen = edits, name = `Hisaab ${today()}.json`, rev = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const same = files.find((f) => f.name === name && f.rev === meta.rev);
      await keep({ trying: rev });
      const done = await write(same && same.id, name, rev, getData());
      if (gone()) return;
      await keep({ rev, lastAt: done.modifiedTime, dirty: edits !== seen });
      files = await list();
      for (const old of files.slice(KEEP)) await call(`${API}/${old.id}`, { method: 'DELETE' });
      files = files.slice(0, KEEP);
    } catch (e) {
      next = ['offline', 'signin', 'full', 'permission'].includes(e.code) ? e.code : 'error';
    } finally {
      running = false;
      if (!gone()) {
        show(next);
        if (next === 'idle' && (again || meta.dirty)) later(delay);
        else if (next === 'offline' || next === 'error') later(retry);
      } else if (meta.email) run();
    }
  }

  return {
    run,
    start: () => (opened ??= (async () => {
      const text = await storage.getItem(KEY);
      if (text) meta = { ...NONE, ...JSON.parse(text) };
      show(); await run();
    })().catch(() => show('error'))),
    // Call on every change to the records.
    changed: () => {
      edits += 1;
      if (!meta.email) return;
      if (!meta.dirty) keep({ dirty: true }).catch(() => {});
      if (status !== 'choose') later(delay);
      show();
    },
    signIn: async () => {
      const email = await auth.signIn();
      if (!email) return;
      session += 1; files = []; pending = null;
      const { people, spends, accounts = [], budgets = {} } = getData();
      await keep({ ...(email === meta.email ? {} : NONE), email, dirty: people.length + spends.length + accounts.length + Object.keys(budgets).length > 0 });
      await run();
    },
    signOut: async () => {
      session += 1; clearTimeout(timer); files = []; pending = null;
      await keep(NONE); show('idle');
      await auth.signOut().catch(() => {});
    },
    // Keeps this phone's records. The other copy stays on Drive as an older backup.
    keepPhone: async () => { await keep({ accept: files[0] ? files[0].rev : '', dirty: true }); pending = null; await run(); },
    // Returns the records in a copy. Nothing on the phone or on Drive changes here.
    fetchCopy: async (file) => check(await call(`${API}/${file.id}?alt=media`)),
    // The app calls this once the copy is in place. Forgetting rev makes the next backup a new file,
    // so what was on this phone before the restore stays on Drive.
    accepted: async () => { pending = null; await keep({ accept: files[0] ? files[0].rev : '', rev: '', trying: '' }); show('idle'); },
  };
};
