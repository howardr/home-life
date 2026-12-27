// Home-life: static files, the notes left on the map, and /rev so open pages reload after an edit.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const brotli = promisify(zlib.brotliCompress);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5008);
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC = path.join(ROOT, 'public');
const NOTES = process.env.NOTES || path.join(ROOT, 'data/notes.json');
const MOUNTS = [
  ['/vendor/three/', path.join(ROOT, 'node_modules/three')],
  ['/fonts/', path.join(ROOT, 'node_modules/@fontsource-variable/rubik/files')],
  ['/', PUBLIC],
];
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const TEXT = new Set(['.html', '.css', '.js', '.json', '.svg']);
const cache = new Map();

function resolve(urlPath) {
  const clean = urlPath === '/' ? '/index.html' : urlPath;
  const [prefix, dir] = MOUNTS.find(([p]) => clean.startsWith(p));
  const target = path.resolve(dir, './' + clean.slice(prefix.length));
  return target.startsWith(dir + path.sep) ? target : null;
}

async function revision() {
  const names = await fs.readdir(PUBLIC, { recursive: true });
  const times = await Promise.all(names.map(async (n) => (await fs.stat(path.join(PUBLIC, n))).mtimeMs));
  return String(Math.floor(Math.max(...times)));
}

function compressed(file, stat) {
  const key = `${file}|${stat.mtimeMs}`;
  if (!cache.has(key)) {
    cache.set(key, fs.readFile(file).then((d) => brotli(d, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } })));
  }
  return cache.get(key);
}

async function readNotes() {
  try { return JSON.parse(await fs.readFile(NOTES, 'utf8')); } catch (err) { if (err.code === 'ENOENT') return []; throw err; }
}
let queue = Promise.resolve(); // one write at a time
function addNote(input) {
  const run = queue.then(async () => {
    const notes = await readNotes();
    const note = {
      id: Math.max(0, ...notes.map((n) => n.id)) + 1, at: new Date().toISOString(), item: Number.isInteger(input.item) ? input.item : null,
      where: String(input.where || '').slice(0, 120), x: Number(input.x) || 0, y: Number(input.y) || 0, text: input.text.trim().slice(0, 2000), done: false,
    };
    await fs.mkdir(path.dirname(NOTES), { recursive: true });
    await fs.writeFile(NOTES + '.tmp', JSON.stringify([...notes, note], null, 2) + '\n');
    await fs.rename(NOTES + '.tmp', NOTES);
    return note;
  });
  queue = run.catch(() => {});
  return run;
}
async function body(req) {
  let text = '';
  for await (const chunk of req) { text += chunk; if (text.length > 20000) return null; }
  try { return JSON.parse(text); } catch { return null; }
}

http.createServer(async (req, res) => {
  const send = (code, body, headers = {}) => {
    res.writeHead(code, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store', ...headers });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  try {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const json = { 'Content-Type': MIME['.json'] };
    if (urlPath === '/api/notes' && req.method === 'POST') {
      // Only this page may write: another site open in the same browser must not be able to.
      let from = null; try { from = new URL(req.headers.origin).host; } catch { /* no or bad Origin */ }
      if (from !== req.headers.host || !/^application\/json\b/.test(req.headers['content-type'] || '')) return send(403, 'Forbidden');
      const input = await body(req);
      if (typeof input?.text !== 'string' || !input.text.trim()) return send(400, 'Bad Request');
      return send(201, JSON.stringify(await addNote(input)), json);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method Not Allowed');
    if (urlPath === '/api/notes') return send(200, JSON.stringify(await readNotes()), json);
    if (urlPath === '/rev') return send(200, await revision());
    const file = resolve(urlPath);
    if (!file) return send(403, 'Forbidden');
    const stat = await fs.stat(file);
    if (!stat.isFile()) return send(404, 'Not Found');
    const ext = path.extname(file);
    const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: etag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === etag) return send(304, undefined, headers);
    if (TEXT.has(ext) && /\bbr\b/.test(req.headers['accept-encoding'] || '')) {
      return send(200, await compressed(file, stat), { ...headers, 'Content-Encoding': 'br' });
    }
    send(200, await fs.readFile(file), headers);
  } catch (err) {
    if (err.code === 'ENOENT') return send(404, 'Not Found');
    if (err instanceof URIError) return send(400, 'Bad Request');
    console.error(err);
    send(500, 'Server error');
  }
}).listen(PORT, HOST, () => console.log(`home-life on http://${HOST}:${PORT}`));
