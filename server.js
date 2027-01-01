'use strict';
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes, randomUUID, timingSafeEqual, createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const seed = require('./server/seed.json');
const { privateDataDir } = require('./server/private-data-path');

const app = express();
const production = process.env.NODE_ENV === 'production';
const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 16) throw Error('ADMIN_PASSWORD en az 16 karakter olmalı.');
const dir = privateDataDir(__dirname, process.env.DATA_DIR || path.join(__dirname,'private-data'));
fs.mkdirSync(dir,{recursive:true,mode:0o700});
// Revalidate after creation so a pre-existing alias cannot expose the DB.
if (privateDataDir(__dirname,dir)!==dir) throw Error('DATA_DIR konumu değişti.');
const db = new DatabaseSync(path.join(dir, 'enderun.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS clubs (id TEXT PRIMARY KEY, name TEXT, description TEXT);
  CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, data TEXT, poster BLOB);
  CREATE TABLE IF NOT EXISTS period (id INTEGER PRIMARY KEY, data TEXT);
  CREATE TABLE IF NOT EXISTS applications (ref TEXT PRIMARY KEY, created TEXT, period TEXT, data TEXT);
`);
if (!db.prepare('SELECT id FROM period').get()) {
  db.exec('BEGIN');
  for (const c of seed.clubs) db.prepare('INSERT INTO clubs VALUES (?,?,?)').run(c.id, c.name, c.description);
  for (const e of seed.events) db.prepare('INSERT INTO events VALUES (?,?,NULL)').run(randomUUID(), JSON.stringify(e));
  db.prepare('INSERT INTO period VALUES (1,?)').run(JSON.stringify({
    label: '2026 - 2027', enabled: false, start: '', end: '', notice: 'Yeni başvuru tarihleri bu sayfadan duyurulacaktır.'
  }));
  db.exec('COMMIT');
}

const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
function field(value, max = 100, required = true) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    fail('Eksik veya çok uzun bir alan var.');
  }
  return value.trim();
}
function choice(value, choices) {
  if (!choices.includes(value)) fail('Geçersiz seçim.');
  return value;
}
function date(value) {
  if (!value) return '';
  const d = new Date(value + ':00Z');
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value) ||
      !Number.isFinite(+d) || d.toISOString().slice(0, 16) !== value) fail('Tarih geçersiz.');
  return value;
}
function period() {
  const p = JSON.parse(db.prepare('SELECT data FROM period').get().data);
  const now = Date.now();
  p.open = p.enabled && now >= Date.parse(p.start + ':00+03:00') && now < Date.parse(p.end + ':00+03:00');
  return p;
}
function content(admin = false) {
  const events = db.prepare('SELECT id,data,poster IS NOT NULL AS uploaded FROM events').all()
    .map(({ id, data, uploaded }) => ({ id, ...JSON.parse(data), uploaded }))
    .filter(e => admin || e.published)
    .sort((a,b) => (a.date || 'z').localeCompare(b.date || 'z'));
  for (const e of events) {
    e.image = e.uploaded ? '/api/posters/' + e.id :
      '/assets/images/logo.svg';
  }
  return { events, clubs: db.prepare('SELECT * FROM clubs').all(), period: period() };
}

app.disable('x-powered-by');
if (process.env.PROXY_HOPS) app.set('trust proxy', Number(process.env.PROXY_HOPS));
app.use((req,res,next) => {
  res.set('X-Content-Type-Options','nosniff');
  res.set('X-Frame-Options','DENY');
  res.set('Referrer-Policy','same-origin');
  if (req.path.toLowerCase().startsWith('/api/')) {
    res.set('Cache-Control','no-store');
    if (req.method !== 'GET' && (req.get('X-Enderun') !== '1' || !req.is('application/json'))) {
      return res.sendStatus(403);
    }
  }
  next();
});
const limit = max => rateLimit({ windowMs: 15 * 60 * 1000, limit: max,
  message: { error: 'Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin.' } });
const small = express.json({ limit: '16kb' });
const sessions = new Map();
const cookie = { httpOnly: true, sameSite: 'strict', secure: production, path: '/api' };
const sessionId = req => req.headers.cookie?.match(/(?:^|; *)enderun=([a-f0-9]{64})(?:;|$)/)?.[1];
const digest = s => createHash('sha256').update(s).digest();
function loggedIn(req) {
  return sessions.get(sessionId(req)) > Date.now();
}
app.post('/api/login', limit(12), small, (req,res) => {
  const input = req.body?.password;
  if (typeof input !== 'string' || !timingSafeEqual(digest(input), digest(password))) fail('Parola hatalı.',401);
  for (const [key, expiry] of sessions) if (expiry <= Date.now()) sessions.delete(key);
  sessions.delete(sessionId(req));
  const token = randomBytes(32).toString('hex');
  const maxAge = 4 * 3600000;
  sessions.set(token, Date.now() + maxAge);
  res.cookie('enderun', token, { ...cookie, maxAge }).json({ ok: true });
});
app.post('/api/logout', (req,res) => {
  sessions.delete(sessionId(req));
  res.clearCookie('enderun',cookie).json({ ok: true });
});
app.get('/api/content', (req,res) => res.json(content()));
app.get('/api/posters/:id', (req,res) => {
  const row = db.prepare("SELECT poster FROM events WHERE id=? AND (json_extract(data,'$.published')=1 OR ?=1)")
    .get(req.params.id, Number(loggedIn(req)));
  if (!row?.poster) return res.sendStatus(404);
  res.type('webp').send(Buffer.from(row.poster));
});
app.post('/api/applications', limit(10), small, (req,res) => {
  const p = period();
  if (!p.open) fail('Başvuru dönemi kapalı.', 403);
  const a = req.body || {};
  if (a.onayKural !== true || a.onayKvkk !== true) fail('Her iki onay da gerekli.');
  const data = {
    ogrenciAdSoyad: field(a.ogrenciAdSoyad), ogrenciOkul: choice(a.ogrenciOkul,['aol','diger']),
    ogrenciSinif: choice(a.ogrenciSinif,['1-2','3-4','5-6']),
    ogrenciTelefon: field(a.ogrenciTelefon,24,false), ogrenciEposta: field(a.ogrenciEposta,150,false),
    veliAdSoyad: field(a.veliAdSoyad), veliYakinlik: choice(a.veliYakinlik,['anne','baba','vasi']),
    veliTelefon: field(a.veliTelefon,24), veliAdres: field(a.veliAdres,150),
    onayKural: true, onayKvkk: true
  };
  if (![data.veliTelefon,data.ogrenciTelefon].every(t => !t || /^\+?[0-9 ()-]+$/.test(t) && t.replace(/\D/g,'').length >= 10)) {
    fail('Telefon numarasını kontrol edin.');
  }
  const ref = 'END-' + randomBytes(6).toString('hex').toUpperCase();
  db.prepare('INSERT INTO applications VALUES (?,?,?,?)').run(ref, new Date().toISOString(), p.label, JSON.stringify(data));
  res.status(201).json({ ref });
});

app.use('/api/admin', (req,res,next) => {
  if (!loggedIn(req)) return res.status(401).json({error:'Yeniden giriş yapın.'});
  next();
});
app.get('/api/admin/content', (req,res) => res.json(content(true)));
app.get('/api/admin/applications', (req,res) => {
  const rows = db.prepare('SELECT * FROM applications ORDER BY created DESC').all();
  res.json(rows.map(r => ({...r, data: JSON.parse(r.data)})));
});
app.delete('/api/admin/applications/:ref', (req,res) => {
  db.prepare('DELETE FROM applications WHERE ref=?').run(req.params.ref);
  res.json({ok:true});
});
app.put('/api/admin/period', small, (req,res) => {
  const b = req.body || {};
  const p = { label:field(b.label,60), enabled:choice(b.enabled,[true,false]),
    start:date(b.start), end:date(b.end), notice:field(b.notice,500,false) };
  if (p.enabled && (!p.start || !p.end) || p.start && p.end && p.start >= p.end) fail('Başlangıç ve bitiş tarihlerini kontrol edin.');
  db.prepare('UPDATE period SET data=?').run(JSON.stringify(p));
  res.json(period());
});
app.put('/api/admin/clubs/:id', small, (req,res) => {
  const result = db.prepare('UPDATE clubs SET description=? WHERE id=?').run(field(req.body.description,1500), req.params.id);
  if (!result.changes) fail('Kulüp bulunamadı.',404);
  res.json({ok:true});
});
async function poster(raw) {
  if (typeof raw !== 'string') fail('Geçersiz afiş.');
  const bytes = Buffer.from(raw,'base64');
  if (bytes.length > 5 * 1024 * 1024) fail('Afiş en fazla 5 MB olabilir.');
  try {
    const image = sharp(bytes, { limitInputPixels: 25000000 });
    const meta = await image.metadata();
    if (!['png','jpeg','webp'].includes(meta.format) || meta.pages > 1) throw Error();
    return await image.rotate().resize(1800,1800,{fit:'inside',withoutEnlargement:true}).webp({quality:88}).toBuffer();
  } catch {
    fail('Geçerli bir JPG, PNG veya WebP seçin (en fazla 25 megapiksel).');
  }
}
app.post('/api/admin/events', express.json({ limit:'7mb' }), async (req,res) => {
  const b = req.body || {};
  const event = {
    title:field(b.title,120), description:field(b.description,1500), location:field(b.location,150),
    club:choice(b.club,['',...seed.clubs.map(c=>c.id)]),
    kind:choice(b.kind,['Büyük etkinlik','İkram','Atölye','Diğer']),
    date:date(b.date), schedule:b.date ? '' : field(b.schedule,120), published:choice(b.published,[true,false])
  };
  const image = b.poster ? await poster(b.poster) : null;
  event.updated = Date.now();
  const data = JSON.stringify(event);
  if (b.id) {
    const result = db.prepare('UPDATE events SET data=?,poster=CASE WHEN ? THEN ? ELSE poster END WHERE id=?')
      .run(data, Number(Boolean(image || b.removePoster)), image, field(b.id));
    if (!result.changes) fail('Etkinlik bulunamadı.',404);
  } else {
    db.prepare('INSERT INTO events VALUES (?,?,?)').run(randomUUID(),data,image);
  }
  res.json({ok:true});
});
app.delete('/api/admin/events/:id', (req,res) => {
  db.prepare('DELETE FROM events WHERE id=?').run(req.params.id);
  res.json({ok:true});
});

app.use('/admin.html', (req,res,next) => {
  res.set('Content-Security-Policy', "default-src 'self'; img-src 'self' blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.set('Cache-Control','no-store');
  next();
});
app.get('/admin', (req,res) => res.redirect('/admin.html'));
app.get('/', (req,res) => res.sendFile(path.join(__dirname,'index.html')));
app.get(/^\/[a-z-]+\.html$/, (req,res) => res.sendFile(path.join(__dirname,req.path)));
for (const folder of ['assets','images','css','js']) {
  app.use('/'+folder, express.static(path.join(__dirname,folder)));
}
app.use((err,req,res,next) => {
  const status = err.status || 500;
  const error = err.type === 'entity.too.large' ? 'Dosya çok büyük.' :
    err.type || status >= 500 || status === 404 ? 'İşlem tamamlanamadı.' : err.message;
  res.status(status).json({error});
});
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, process.env.HOST || '127.0.0.1', () => console.log('Enderun • Port ' + port));
}
module.exports = app;
