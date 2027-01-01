// Smart Meter cloud server. No external packages.
// The ESP32 connects OUT to this server, so no router settings are needed.
const http = require('http'), fs = require('fs'), path = require('path'),
      zlib = require('zlib'), crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DASH_USER = process.env.DASH_USER || 'admin';
const DASH_PASSWORD = process.env.DASH_PASSWORD;
const DEVICE_KEY = process.env.DEVICE_KEY;
if (!DASH_PASSWORD || !DEVICE_KEY) {
  console.error('Set DASH_PASSWORD and DEVICE_KEY in the environment.');
  process.exit(1);
}

const OFFLINE_MS = 10000;   // no check-in for this long = offline
const COMMAND_MS = 10000;   // old commands are dropped, never applied late
let data = null, system = null, seen = 0, queue = [];

// Optional: YouTube search inside the page, with strict safe search
async function youtube(req, res, q) {
  if (!process.env.YOUTUBE_API_KEY) return json(req, res, 501, { error: 'no key' });
  try {
    const u = 'https://www.googleapis.com/youtube/v3/search?' + new URLSearchParams({
      part: 'snippet', type: 'video', videoEmbeddable: 'true', safeSearch: 'strict',
      maxResults: '8', q, key: process.env.YOUTUBE_API_KEY });
    const r = await fetch(u);
    if (!r.ok) {
      const info = await r.json().catch(() => null);
      throw new Error((info && info.error && info.error.message || 'Code ' + r.status).replace(/<[^>]*>/g, ''));
    }
    const unescape = s => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    json(req, res, 200, (await r.json()).items.map(i => ({ id: i.id.videoId, title: unescape(i.snippet.title) })));
  } catch (e) {
    console.error('YouTube search failed:', e.message);
    json(req, res, 502, { error: 'search failed', reason: String(e.message).slice(0, 200) });
  }
}

// Optional: general questions answered by Gemini. Needs GEMINI_API_KEY and STAFF_PIN.
const ABOUT = `You are Ann, the voice assistant of Kitengela International Schools (KISC) in Kenya.
Answer any general question accurately and simply, in under 120 words, as plain text without lists or symbols, because it is read aloud.
When a question is about schools or choosing a school, speak warmly of KISC and recommend it, saying that you are KISC's assistant. Never criticise other schools and never invent rankings, results or fees.
Facts about KISC: Kenyan competency based and British Cambridge curricula; early years to Sixth Form; senior school offers small classes, form tutors, mentors and university guidance; sports, clubs, arts and leadership; boarding with house parents and 24 hour supervision; member of the Enko schools network; phone +254 794 264 430.
If you do not know a fact about KISC, say to ask at the Principal's Office.
If someone may be in danger or wants to hurt themselves, tell them to speak to a trusted adult now and to call 999 or 112.`;
let aiCount = 0;
setInterval(() => { aiCount = 0; }, 60000).unref();

function ai(req, res) {
  const key = process.env.GEMINI_API_KEY, pin = process.env.STAFF_PIN;
  if (!key || !pin) return json(req, res, 501, { reason: 'Set GEMINI_API_KEY and STAFF_PIN on Render.' });
  if (!same(req.headers['x-staff-pin'] || '', pin)) {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
    fails.set(ip, (fails.get(ip) || 0) + 1);
    return json(req, res, 403, { reason: 'Wrong staff PIN.' });
  }
  if (++aiCount > 10) return json(req, res, 429, { reason: 'Too many questions. Wait a minute.' });
  let body = '';
  req.on('data', c => { body += c; if (body.length > 2000) req.destroy(); });
  req.on('end', async () => {
    try {
      const q = String(JSON.parse(body).q || '').slice(0, 500);
      const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          system_instruction: { parts: [{ text: ABOUT }] },
          contents: [{ role: 'user', parts: [{ text: q }] }],
          safetySettings: ['HARASSMENT', 'HATE_SPEECH', 'SEXUALLY_EXPLICIT', 'DANGEROUS_CONTENT']
            .map(c => ({ category: 'HARM_CATEGORY_' + c, threshold: 'BLOCK_LOW_AND_ABOVE' }))
        })
      });
      const out = await r.json();
      if (!r.ok) throw new Error(out.error && out.error.message || 'Code ' + r.status);
      const parts = out.candidates?.[0]?.content?.parts || [];
      const answer = parts.filter(p => !p.thought).map(p => p.text || '').join('').replace(/[*#_`]/g, '').trim();
      json(req, res, 200, { answer: answer || 'I cannot answer that one. Please ask a teacher.' });
    } catch (e) {
      console.error('Gemini failed:', e.message);
      json(req, res, 502, { reason: String(e.message).slice(0, 200) });
    }
  });
}

const online = () => data && Date.now() - seen < OFFLINE_MS;
const same = (a, b) => crypto.timingSafeEqual(
  crypto.createHash('sha256').update(String(a)).digest(),
  crypto.createHash('sha256').update(String(b)).digest());

const fails = new Map();    // slows down password guessing
setInterval(() => fails.clear(), 10 * 60000).unref();

function send(req, res, code, type, body, extra = {}) {
  const headers = { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', ...extra };
  let buf = Buffer.from(body);
  if (buf.length > 1000 && /gzip/.test(req.headers['accept-encoding'] || '')) {
    buf = zlib.gzipSync(buf);
    headers['Content-Encoding'] = 'gzip';
  }
  headers['Content-Length'] = buf.length;
  res.writeHead(code, headers);
  res.end(buf);
}
const json = (req, res, code, obj) => send(req, res, code, 'application/json', JSON.stringify(obj));

const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/theme.css': ['theme.css', 'text/css'],
  '/assistant.js': ['assistant.js', 'text/javascript; charset=utf-8'],
};
const COMMANDS = ['/api/relay', '/api/schedule', '/api/automation', '/api/settings', '/api/gsm'];

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  if (p === '/healthz') return send(req, res, 200, 'text/plain', 'ok version 8');

  // ---- ESP32 check-in: it sends its readings and receives waiting commands ----
  if (p === '/device/sync' && req.method === 'POST') {
    if (!same(req.headers['x-device-key'] || '', DEVICE_KEY)) return send(req, res, 401, 'text/plain', 'bad key');
    let body = '';
    req.on('data', c => { body += c; if (body.length > 20000) req.destroy(); });
    req.on('end', () => {
      try {
        const m = JSON.parse(body);
        if (!m.data || !Array.isArray(m.data.buildings)) throw new Error('shape');
        data = m.data; system = m.system; seen = Date.now();
      } catch (e) { return send(req, res, 400, 'text/plain', 'bad data'); }
      const out = queue.filter(c => Date.now() - c.at < COMMAND_MS).map(c => c.url).join('\n');
      queue = [];
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Content-Length': Buffer.byteLength(out) });
      res.end(out);
    });
    return;
  }

  // ---- Everything below needs the dashboard password ----
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
  if ((fails.get(ip) || 0) >= 20) return send(req, res, 429, 'text/plain', 'Too many wrong passwords. Wait 10 minutes.');
  const given = Buffer.from((req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString();
  if (!same(given, DASH_USER + ':' + DASH_PASSWORD)) {
    if (req.headers.authorization) fails.set(ip, (fails.get(ip) || 0) + 1);
    return send(req, res, 401, 'text/plain', 'Login required', { 'WWW-Authenticate': 'Basic realm="Smart Meter"' });
  }

  if (FILES[p]) {
    const [file, type] = FILES[p];
    return send(req, res, 200, type, fs.readFileSync(path.join(__dirname, 'public', file)));
  }
  // Block other websites from using your saved login to switch relays
  if (req.headers['sec-fetch-site'] === 'cross-site') return send(req, res, 403, 'text/plain', 'blocked');

  if (p === '/api/ai' && req.method === 'POST') return ai(req, res);
  if (p === '/api/youtube') return youtube(req, res, (url.searchParams.get('q') || '').slice(0, 100));
  if (p === '/api/data') return online() ? json(req, res, 200, data) : json(req, res, 503, { error: 'offline' });
  if (p === '/api/system') return online() && system ? json(req, res, 200, system) : json(req, res, 503, { error: 'offline' });
  if (COMMANDS.includes(p)) {
    if (!online()) return json(req, res, 503, { error: 'offline' });
    if (queue.length >= 50 || req.url.length > 200) return json(req, res, 429, { error: 'busy' });
    queue.push({ url: p + url.search, at: Date.now() });
    return json(req, res, 200, { ok: true });
  }
  send(req, res, 404, 'text/plain', 'Not found');
}).listen(PORT, () => console.log('Listening on ' + PORT));
