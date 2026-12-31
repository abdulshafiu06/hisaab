// A pretend Google Drive with the same requests and answers the app uses.
module.exports = () => {
  const drive = { files: [], online: true, loseAnswer: false, expired: false, full: false, puts: 0 };
  let n = 0;
  const reply = (status, body) => ({ ok: status < 300, status, text: async () => (body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body)) });
  drive.fetch = async (url, { method = 'GET', headers, body } = {}) => {
    if (!drive.online) throw new TypeError('Network request failed');
    if (drive.expired && headers.Authorization === 'Bearer old') return reply(401, 'expired');
    const u = new URL(url), id = u.pathname.split('/files/')[1], stamp = () => new Date(Date.UTC(2027, 0, 1) + ++n * 1000).toISOString();
    if (method === 'DELETE') { drive.files = drive.files.filter((f) => f.id !== id); return reply(204); }
    if (method === 'GET' && id) return reply(200, drive.files.find((f) => f.id === id).content);
    if (method === 'GET') {
      const folders = u.searchParams.get('q').includes('mimeType=');
      return reply(200, { files: drive.files.filter((f) => !!f.folder === folders).sort((a, b) => (a.modifiedTime < b.modifiedTime ? 1 : -1)).slice(0, Number(u.searchParams.get('pageSize'))) });
    }
    if (!u.pathname.startsWith('/upload')) { const f = { id: 'f' + ++n, folder: true, modifiedTime: stamp() }; drive.files.push(f); return reply(200, f); }
    if (drive.full) return reply(403, { error: { errors: [{ reason: 'storageQuotaExceeded' }] } });
    const [, about, content] = body.split('--' + headers['Content-Type'].split('boundary=')[1]).map((p) => p.split('\r\n\r\n')[1]);
    let f = drive.files.find((x) => x.id === id);
    if (!f) drive.files.push((f = { id: 'f' + ++n }));
    Object.assign(f, JSON.parse(about), { content: content.trim(), modifiedTime: stamp() });
    drive.puts += 1;
    if (drive.during) drive.during();
    if (drive.loseAnswer) throw new TypeError('Network request failed');
    return reply(200, f);
  };
  drive.backups = () => drive.files.filter((f) => !f.folder);
  return drive;
};
