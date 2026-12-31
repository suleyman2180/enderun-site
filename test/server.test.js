const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sharp = require('sharp');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(),'enderun-'));
process.env.ADMIN_PASSWORD = require('node:crypto').randomUUID();
const app = require('../server');
let server, base, cookie;
const request = (url, method = 'GET', data, auth = false) => fetch(base + url, {
  method,
  headers: { 'Content-Type':'application/json', 'X-Enderun':'1', cookie:auth ? cookie : '' },
  body: JSON.stringify(data)
});
const admin = (url, method, body) => request('/api/admin/' + url, method, body, true);
const content = async () => (await request('/api/content')).json();

before(async () => {
  server = app.listen(0,'127.0.0.1');
  await new Promise(resolve => server.once('listening',resolve));
  base = 'http://127.0.0.1:' + server.address().port;
  const res = await request('/api/login','POST',{password:process.env.ADMIN_PASSWORD});
  assert.equal(res.status,200);
  const header = res.headers.get('set-cookie');
  assert.match(header,/HttpOnly/);
  assert.match(header,/SameSite=Strict/);
  cookie = header.split(';')[0];
});
after(() => {
  server.close();
  fs.rmSync(process.env.DATA_DIR,{ recursive:true });
});

test('Yönetici verileri ve dosyalar herkese kapalı',async () => {
  for (const route of ['applications','content']) {
    assert.equal((await request('/api/admin/' + route)).status,401);
  }
  assert.equal((await request('/api/login','POST',{password:'wrong'})).status,401);
  assert.equal((await request('/api/admin/events','POST',{})).status,401);
  assert.equal((await fetch(base + '/api/admin/events',{method:'POST',headers:{cookie}})).status,403);
  for (const file of ['/server.js','/private-data/enderun.sqlite','/.env','/.git/config']) {
    assert.equal((await request(file)).status,404);
  }
});

test('Taslak ve afiş gizliliği, yayımlama, afiş kaldırma ve silme',async () => {
  const data = {...(await content()).events[0], title:'Yeni', published:false};
  delete data.id;
  data.poster = Buffer.from('<svg/>').toString('base64');
  assert.equal((await admin('events','POST',data)).status,400);
  data.poster = (await sharp({create:{width:12,height:12,channels:3,background:'red'}}).png().toBuffer()).toString('base64');
  assert.ok((await admin('events','POST',data)).ok);
  const draft = (await (await admin('content')).json()).events.find(e=>e.title==='Yeni');
  assert.ok(!(await content()).events.some(e=>e.id===draft.id));
  assert.equal((await request(draft.image)).status,404);
  assert.ok((await request(draft.image,'GET',undefined,true)).ok);
  assert.ok((await admin('events','POST',{...draft,published:true})).ok);
  assert.equal((await request(draft.image)).headers.get('content-type'),'image/webp');
  assert.ok((await content()).events.some(e=>e.id===draft.id));
  assert.ok((await admin('events','POST',{...draft,published:true,removePoster:true})).ok);
  assert.equal((await request(draft.image)).status,404);
  assert.ok((await admin('events/' + draft.id,'DELETE',{})).ok);
  assert.ok(!(await content()).events.some(e=>e.id===draft.id));
});

test('Kulüp açıklamasının güncellenmesi',async () => {
  assert.ok((await admin('clubs/ahsan','PUT',{description:'Bir açıklama'})).ok);
  assert.equal((await content()).clubs.find(c=>c.id==='ahsan').description,'Bir açıklama');
});

test('Dönem, onay ve başvuru kayıt kuralları',async () => {
  const period = {label:'Test',notice:'',enabled:true,start:'2020-01-01T10:00',end:'2099-01-01T10:00'};
  const apply = data => request('/api/applications','POST',data);
  const save = data => admin('period','PUT',data);
  assert.equal((await apply({})).status,403);
  assert.equal((await save({...period,start:period.end})).status,400);
  assert.equal((await save({...period,start:'2025-02-30T10:00'})).status,400);
  assert.ok((await save({...period,end:'2021-01-01T10:00'})).ok);
  assert.equal((await apply({})).status,403);
  assert.ok((await save(period)).ok);
  const data = {
    ogrenciAdSoyad:'Örnek Öğrenci',ogrenciOkul:'aol',ogrenciSinif:'1-2',ogrenciTelefon:'',ogrenciEposta:'',
    veliAdSoyad:'Örnek Veli',veliYakinlik:'vasi',veliTelefon:'05000000000',veliAdres:'İzmir',
    onayKural:true,onayKvkk:true
  };
  assert.equal((await apply({...data,onayKvkk:false})).status,400);
  const saved = await apply({...data,ogrenciTc:'saklanmaz'});
  assert.equal(saved.status,201);
  const {ref} = await saved.json();
  const rows = await (await admin('applications')).json();
  assert.equal(rows[0].ref,ref);
  assert.deepEqual(rows[0].data,data);
  assert.ok(!JSON.stringify(await content()).includes(data.veliTelefon));
  assert.ok((await save({...period,enabled:false})).ok);
  assert.equal((await apply(data)).status,403);
  assert.ok((await admin('applications/' + ref,'DELETE',{})).ok);
  assert.deepEqual(await (await admin('applications')).json(),[]);
});

test('Türkiye saati başlangıç dahil, bitiş hariç; kapalı dönemde kayıt oluşmaz', async t => {
  const start = Math.floor(Date.now() / 60000) * 60000;
  const end = start + 60000;
  const local = ms => new Date(ms + 3 * 3600000).toISOString().slice(0,16);
  const tick = t.mock.method(Date,'now',() => start - 1);
  const p = {label:'Sınır testi',enabled:true,start:local(start),end:local(end),notice:''};
  const data = {
    ogrenciAdSoyad:'Sentetik Talebe',ogrenciOkul:'aol',ogrenciSinif:'1-2',ogrenciTelefon:'',ogrenciEposta:'',
    veliAdSoyad:'Sentetik Veli',veliYakinlik:'vasi',veliTelefon:'05000000000',veliAdres:'Test',
    onayKural:true,onayKvkk:true
  };
  assert.ok((await admin('period','PUT',p)).ok);
  for (const [instant,open] of [[start-1,false],[start,true],[end-1,true],[end,false]]) {
    tick.mock.mockImplementation(() => instant);
    assert.equal((await content()).period.open,open);
    if (!open) assert.equal((await request('/api/applications','POST',data)).status,403);
  }
  tick.mock.mockImplementation(() => start);
  const accepted = await request('/api/applications','POST',data);
  assert.equal(accepted.status,201);
  const {ref} = await accepted.json();
  const rows = await (await admin('applications')).json();
  assert.equal(rows.length,1);
  assert.equal(rows[0].ref,ref);
  assert.ok((await admin('applications/' + ref,'DELETE',{})).ok);
  assert.ok((await admin('period','PUT',{...p,enabled:false})).ok);
});

test('Çıkış oturumu sonlandırır',async () => {
  assert.ok((await request('/api/logout','POST',{},true)).ok);
  assert.equal((await admin('content')).status,401);
});
