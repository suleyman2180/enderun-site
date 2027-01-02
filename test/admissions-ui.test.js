'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.join(__dirname,'..');
const syntheticPeriod = {
  label:'Synthetic term', enabled:true, start:'2020-01-01T10:00',
  end:'2099-01-01T10:00', notice:'Test only.', open:true
};
const settle = () => new Promise(resolve => setImmediate(resolve));
async function fixture(t, page='basvuru.html', open=true) {
  const state = {period:{...syntheticPeriod,open}, contentStatus:200, status:201,
    body:{ref:'END-000000000001'}, posts:[], failContent:false, failPost:false, intervals:[]};
  const dom = new JSDOM(fs.readFileSync(path.join(root,page),'utf8'),{
    url:'http://local.test/' + page, runScripts:'outside-only'
  });
  t.after(() => dom.window.close());
  const { window:w } = dom, $ = s => w.document.querySelector(s);
  // DOM script execution is real; network and polling are replaced only at their boundary.
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.setInterval = callback => { state.intervals.push(callback); return state.intervals.length; };
  w.fetch = async (url, options={}) => {
    assert.equal(url.startsWith('http://local.test/api/'),true);
    if (url.endsWith('/content')) {
      if (state.failContent) throw new w.TypeError('offline');
      return {ok:state.contentStatus===200,status:state.contentStatus,
        json:async()=>({period:{...state.period},clubs:[],events:[]})};
    }
    assert.equal(url,'http://local.test/api/applications');
    assert.equal(options.method,'POST');
    assert.equal(options.headers['Content-Type'],'application/json');
    assert.equal(options.headers['X-Enderun'],'1');
    state.posts.push(JSON.parse(options.body));
    if (state.failPost) throw new w.TypeError('offline');
    return {ok:state.status>=200 && state.status<300,status:state.status,
      json:async()=>{if(typeof state.body==='string')throw new w.SyntaxError('bad JSON');return state.body;}};
  };
  for (const file of ['hosting.js', ...(page==='basvuru.html'?['basvuru.js']:[]),'site.js']) {
    w.eval(fs.readFileSync(path.join(root,'js',file),'utf8'));
  }
  if (w.document.readyState==='loading') await new Promise(resolve=>w.addEventListener('DOMContentLoaded',resolve,{once:true}));
  await settle();
  const form = $('#enderunAppForm'), submit = form?.querySelector('[type=submit]');
  function fill() {
    for (const [id,value] of Object.entries({ogrenciAdSoyad:'Sentetik Talebe',ogrenciSinif:'1-2',
      veliAdSoyad:'Sentetik Veli',veliYakinlik:'vasi',veliTelefon:'05000000000',veliAdres:'Test'})) {
      $('#' + id).value=value;
    }
    const next=w.document.querySelectorAll('.btn-wizard-next');
    next[0].click(); next[1].click();
    $('#onayKural').checked=true; $('#onayKvkk').checked=true;
  }
  function send() {form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));}
  async function poll() {for (const cb of state.intervals) await cb();await settle();}
  const closed = ()=>$('.app-form-wrapper').getAttribute('aria-hidden')==='true';
  const success = ()=>$('#successModal').classList.contains('active');
  return {state,w,$,fill,send,poll,closed,success,submit};
}

test('homepage CTA refreshes on a changed period',async t=>{
  const f=await fixture(t,'index.html');
  const cta=f.$('.hero-cta-group a[href="basvuru.html"]');
  assert.match(cta.textContent,/Ön Kayıt Yap/);
  f.state.period.open=false;
  await f.poll();
  assert.match(cta.textContent,/Başvuru Dönemini Gör/);
});

test('open form fails closed on refresh error and fields survive recovery',async t=>{
  const f=await fixture(t);
  assert.equal(f.closed(),false);
  f.$('#ogrenciAdSoyad').value='Sentetik Talebe';
  f.state.contentStatus=503;
  await f.poll();
  assert.equal(f.closed(),true);
  assert.match(f.$('#periodNotice').textContent,/doğrulanamadı/);
  assert.equal(f.$('#ogrenciAdSoyad').value,'Sentetik Talebe');
  f.state.contentStatus=200;
  await f.poll();
  assert.equal(f.closed(),false);
  assert.equal(f.$('#ogrenciAdSoyad').value,'Sentetik Talebe');
});

test('closed period at submit recheck produces zero POST requests',async t=>{
  const f=await fixture(t); f.fill();
  f.state.period.open=false;
  f.send(); await settle();
  assert.equal(f.closed(),true);
  assert.equal(f.state.posts.length,0);
  assert.equal(f.$('#veliTelefon').value,'05000000000');
  assert.equal(f.success(),false);
});

test('content network failure at submit recheck produces zero POST requests',async t=>{
  const f=await fixture(t); f.fill();
  f.state.failContent=true;
  f.send(); await settle();
  assert.equal(f.closed(),true);
  assert.equal(f.state.posts.length,0);
  assert.equal(f.$('#veliTelefon').value,'05000000000');
});

test('closed form cannot submit even if an event is triggered directly',async t=>{
  const f=await fixture(t,'basvuru.html',false);
  f.fill(); f.send(); await settle();
  assert.equal(f.closed(),true);
  assert.equal(f.state.posts.length,0);
  assert.equal(f.success(),false);
});

test('a confirmed 201 response creates one POST despite a double submit',async t=>{
  const f=await fixture(t); f.fill();
  f.send(); f.send(); await settle();
  assert.equal(f.state.posts.length,1);
  assert.equal(f.state.posts[0].ogrenciAdSoyad,'Sentetik Talebe');
  assert.equal(f.success(),true);
  assert.equal(f.$('#modalRefCode').textContent,'END-000000000001');
});

for(const [name,status,body] of [
  ['validation',400,{error:'Test doğrulama hatası'}], ['forbidden',403,{error:'Test kapalı dönem'}],
  ['rate-limit',429,{error:'Test kota hatası'}], ['server HTML',500,'<html>error</html>'],
  ['unconfirmed success',200,{ref:'NOT-CONFIRMED'}], ['missing ref',201,{}],
  ['non-string ref',201,{ref:123}]
]) test(name+' preserves input and restores submit',async t=>{
  const f=await fixture(t);f.fill();
  f.state.status=status;f.state.body=body;
  f.send();await settle();
  assert.equal(f.state.posts.length,1);assert.equal(f.success(),false);
  assert.equal(f.$('#ogrenciAdSoyad').value,'Sentetik Talebe');
  assert.equal(f.$('#veliTelefon').value,'05000000000');
  assert.equal(f.$('#onayKvkk').checked,true);
  assert.equal(f.submit.disabled,false);
  assert.notEqual(f.$('#applicationError').textContent,'');
});

test('network failure on POST preserves inputs and never auto retries',async t=>{
  const f=await fixture(t);f.fill();f.state.failPost=true;
  f.send();await settle();
  assert.equal(f.state.posts.length,1);
  assert.equal(f.success(),false);
  assert.match(f.$('#applicationError').textContent,/Sunucuya ulaşılamadı/);
  assert.equal(f.$('#veliTelefon').value,'05000000000');
  assert.equal(f.submit.disabled,false);
});

test('gradient text has a non-transparent system color fallback for forced colors', t=>{
  const css=fs.readFileSync(path.join(root,'css/style.css'),'utf8');
  const dom=new JSDOM('<!doctype html><style></style>');
  t.after(()=>dom.window.close());
  const sheet=dom.window.document.querySelector('style');
  // Isolate the rules, avoiding external font imports.
  sheet.textContent=css.replace(/^@import.*$/gm,'');
  const media=[...sheet.sheet.cssRules].find(rule=>rule.conditionText==='(forced-colors: active)');
  assert.ok(media,'Forced colors media query missing');
  const gradients=[...media.cssRules].find(rule=>rule.selectorText.includes('.gold-gradient') &&
    rule.selectorText.includes('.cyan-gradient'));
  assert.ok(gradients,'Both gradient classes must have a fallback');
  assert.equal(gradients.style.getPropertyValue('background-image'),'none');
  assert.equal(gradients.style.getPropertyValue('-webkit-text-fill-color').toLowerCase(),'canvastext');
});

test('wizard back navigation clears stale completion and focuses the current heading',async t=>{
  const f=await fixture(t);const bars=[...f.w.document.querySelectorAll('.wizard-step-indicator')];
  assert.equal(bars[0].getAttribute('aria-current'),'step');
  f.$('#ogrenciAdSoyad').value='Sentetik Talebe'; f.$('#ogrenciSinif').value='1-2';
  f.$('.btn-wizard-next').click();
  assert.equal(bars[0].classList.contains('completed'),true);
  assert.equal(bars[1].getAttribute('aria-current'),'step');
  assert.match(f.w.document.activeElement.textContent,/2\. Adım/);
  f.$('.btn-wizard-prev').click();
  assert.equal(bars[0].classList.contains('completed'),false);
  assert.equal(bars[0].getAttribute('aria-current'),'step');
  assert.equal(bars[1].hasAttribute('aria-current'),false);
  assert.match(f.w.document.activeElement.textContent,/1\. Adım/);
});

test('invalid wizard step stays in place and focuses first invalid input',async t=>{
  const f=await fixture(t);f.$('#ogrenciAdSoyad').value='';
  f.$('.btn-wizard-next').click();
  assert.equal(f.$('#ogrenciAdSoyad'),f.w.document.activeElement);
  assert.equal(f.$('.wizard-step-indicator').getAttribute('aria-current'),'step');
  assert.equal(f.state.posts.length,0);
});

test('wizard progress communicates current and completed state in visible text without color',async t=>{
  const f=await fixture(t);
  const statuses=()=>[...f.w.document.querySelectorAll('.wizard-step-indicator .step-status')].map(x=>x.textContent.trim());
  assert.deepEqual(statuses(),['Şu an','Bekliyor','Bekliyor']);
  f.$('#ogrenciAdSoyad').value='Sentetik Talebe';f.$('#ogrenciSinif').value='1-2';
  f.$('.btn-wizard-next').click();
  assert.deepEqual(statuses(),['Tamamlandı','Şu an','Bekliyor']);
  for (const [id,value] of Object.entries({veliAdSoyad:'Sentetik Veli',veliYakinlik:'vasi',veliTelefon:'05000000000',veliAdres:'Test'})) f.$('#'+id).value=value;
  f.w.document.querySelectorAll('.btn-wizard-next')[1].click();
  assert.deepEqual(statuses(),['Tamamlandı','Tamamlandı','Şu an']);
  f.w.document.querySelectorAll('.btn-wizard-prev')[1].click();
  assert.deepEqual(statuses(),['Tamamlandı','Şu an','Bekliyor']);
  f.$('.btn-wizard-prev').click();
  assert.deepEqual(statuses(),['Şu an','Bekliyor','Bekliyor']);
});
