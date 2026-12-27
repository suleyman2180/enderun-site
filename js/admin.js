'use strict';
const $ = selector => document.querySelector(selector);
const dialog = $('dialog');
const editor = $('#editor');
const fields = editor.elements;
const periodForm = $('#periodForm');
let serverAvailable = false;
let site, editing, removePoster, previewUrl, toastTimer;

function message(text) {
  if (dialog.open) {
    $('#editor [role=alert]').textContent = text;
    return;
  }
  $('#toast').textContent = text;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').hidden = true, 4500);
}
function node(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}
function action(label, style, handler) {
  const button = node('button',label,style);
  button.onclick = handler;
  return button;
}
function signOut() {
  dialog.close();
  $('#panel').hidden = true;
  $('.login').hidden = false;
  $('#records').replaceChildren();
  $('#query').value = '';
  $('#login').reset();
}
async function api(path, method = 'GET', body = {}) {
  const response = await fetch('/api/' + path, {
    method, headers: {'Content-Type':'application/json','X-Enderun':'1'},
    body: method === 'GET' ? undefined : JSON.stringify(body)
  });
  if (response.status === 401) { serverAvailable = true; signOut(); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(result.error || 'Sunucuya ulaşılamadı.');
  return result;
}
function submit(form, handler) {
  form.onsubmit = async e => {
    e.preventDefault();
    const button = form.querySelector('button:not([type=button])');
    if (button.disabled) return;
    button.disabled = true;
    try { await handler(); }
    catch (error) { message(error.message); }
    finally { button.disabled = false; }
  };
}
function page(id) {
  document.querySelectorAll('.workspace section').forEach(s => s.hidden = s.id !== id);
  document.querySelectorAll('nav button').forEach(b => {
    if (b.dataset.page === id) b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  if (id === 'applications') records();
  else $('#records').replaceChildren();
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => page(b.dataset.page));
submit($('#login'), async () => {
  await api('login','POST',{ password: $('#login input').value });
  await load();
});
$('#logout').onclick = async () => {
  try { await api('logout','POST'); signOut(); }
  catch { message('Çıkış yapılamadı. Tekrar deneyin.'); }
};

function renderEvents() {
  const cards = $('#cards');
  cards.replaceChildren();
  if (!site.events.length) cards.append(node('p','Henüz etkinlik yok.'));
  for (const event of site.events) {
    const card = document.createElement('article');
    const poster = new Image();
    poster.alt = '';
    poster.src = event.image;
    if (!event.uploaded) poster.className = 'event-cover ' + (event.club || 'all');
    const info = document.createElement('div');
    const date = event.date ? new Date(event.date + ':00+03:00').toLocaleString('tr-TR',{
      dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Istanbul'
    }) : event.schedule;
    info.append(node('span',event.published ? 'Yayında' : 'Taslak',event.published ? 'badge live' : 'badge'),
      node('h3',event.title),node('p',date),node('p',event.location));
    const actions = node('div','','actions');
    actions.append(action('Düzenle','secondary',()=>edit(event)),action('Sil','danger',async () => {
      if (!confirm(event.title + ' ve afişi silinsin mi?')) return;
      try {
        await api('admin/events/' + event.id,'DELETE');
        await reloadEvents();
      } catch (error) { message(error.message); }
    }));
    card.append(poster,info,actions);
    cards.append(card);
  }
}
async function reloadEvents() {
  site.events = (await api('admin/content')).events;
  renderEvents();
}
function updateEditor() {
  fields.schedule.disabled = Boolean(fields.date.value);
  fields.schedule.required = !fields.date.value;
  $('#save').textContent = fields.published.checked ? 'Kaydet ve yayımla' : 'Taslağı kaydet';
  $('#preview').src = previewUrl || (editing.uploaded && !removePoster ? editing.image : 'assets/images/logo.svg');
  $('#remove').hidden = !previewUrl && (!editing.uploaded || removePoster);
}
function edit(event = {}) {
  editing = event;
  removePoster = false;
  editor.reset();
  $('#editorTitle').textContent = event.id ? 'Etkinliği düzenle' : 'Yeni etkinlik';
  $('#editor [role=alert]').textContent = '';
  for (const key of ['title','description','location','date','schedule','club','kind']) {
    if (key in event) fields[key].value = event[key];
  }
  fields.published.checked = Boolean(event.published);
  updateEditor();
  dialog.showModal();
}
$('#add').onclick = () => edit();
$('#cancel').onclick = () => dialog.close();
function clearPreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
}
dialog.onclose = clearPreview;
$('#remove').onclick = () => {
  clearPreview();
  fields.file.value = '';
  removePoster = true;
  updateEditor();
};
fields.file.onchange = () => {
  clearPreview();
  const file = fields.file.files[0];
  if (file?.size > 5 * 1024 * 1024) {
    fields.file.value = '';
    message('Afiş en fazla 5 MB olabilir.');
  } else if (file) previewUrl = URL.createObjectURL(file);
  updateEditor();
};
fields.date.oninput = fields.published.onchange = updateEditor;
submit(editor, async () => {
  const data = Object.fromEntries(new FormData(editor));
  delete data.file;
  const file = fields.file.files[0];
  if (file) {
    data.poster = await new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(Error('Dosya okunamadı.'));
      reader.readAsDataURL(file);
    });
  }
  await api('admin/events','POST',{ ...data, id:editing.id, published:fields.published.checked, removePoster });
  dialog.close();
  message('Etkinlik kaydedildi.');
  await reloadEvents();
});

function renderClubs() {
  $('#clubForms').replaceChildren();
  fields.club.replaceChildren(new Option('Tüm kulüpler',''));
  for (const club of site.clubs) {
    fields.club.add(new Option(club.name,club.id));
    const form = node('form','','paper');
    const label = node('label',club.name);
    const description = document.createElement('textarea');
    description.rows = 5;
    description.maxLength = 1500;
    description.required = true;
    description.value = club.description;
    label.append(description);
    form.append(label,node('button','Açıklamayı kaydet'));
    submit(form, async () => {
      await api('admin/clubs/' + club.id,'PUT',{ description:description.value });
      message(club.name + ' güncellendi.');
    });
    $('#clubForms').append(form);
  }
}
function renderPeriod(p) {
  for (const key of ['label','start','end','notice']) periodForm.elements[key].value = p[key];
  periodForm.elements.enabled.checked = p.enabled;
  $('#state').textContent = p.open ? 'Başvuruya açık' : p.enabled && Date.parse(p.start+':00+03:00') > Date.now() ? 'Planlandı' : 'Kapalı';
  $('#state').classList.toggle('live',p.open);
}
submit(periodForm, async () => {
  const data = Object.fromEntries(new FormData(periodForm));
  data.enabled = periodForm.elements.enabled.checked;
  renderPeriod(await api('admin/period','PUT',data));
  message('Başvuru dönemi kaydedildi.');
});
function filterRecords() {
  const q = $('#query').value.trim().toLocaleLowerCase('tr');
  document.querySelectorAll('details').forEach(d => d.hidden = !d.textContent.toLocaleLowerCase('tr').includes(q));
}
$('#query').oninput = filterRecords;
$('#refresh').onclick = records;
async function records() {
  const list = $('#records');
  list.replaceChildren();
  try {
    const rows = await api('admin/applications');
    if ($('#panel').hidden || $('#applications').hidden) return;
    list.replaceChildren();
    if (!rows.length) list.append(node('p','Henüz başvuru yok.'));
    for (const {data:a, ref, period, created} of rows) {
      const row = document.createElement('details');
      const grade = {'1-2':9,'3-4':10,'5-6':11}[a.ogrenciSinif];
      row.append(node('summary',a.ogrenciAdSoyad + ' · ' + grade + '. sınıf · ' + period + ' · ' + ref),
        node('p',new Date(created).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})),
        node('p',[a.ogrenciOkul === 'aol' ? 'AÖL' : 'Geçiş adayı',a.ogrenciTelefon,a.ogrenciEposta].filter(Boolean).join(' · ')),
        node('p',[a.veliAdSoyad,a.veliYakinlik,a.veliTelefon,a.veliAdres].join(' · ')),
        action('Başvuruyu sil','danger',async () => {
          if (!confirm(ref + ' kalıcı olarak silinsin mi?')) return;
          try { await api('admin/applications/' + ref,'DELETE'); await records(); }
          catch (error) { message(error.message); }
        }));
      list.append(row);
    }
    filterRecords();
  } catch (error) { message(error.message); }
}
async function load() {
  site = await api('admin/content');
  serverAvailable = true;
  $('.login').hidden = true;
  $('#login').reset();
  $('#panel').hidden = false;
  renderClubs();
  renderEvents();
  renderPeriod(site.period);
  page('events');
}
if (window.enderunOrigin !== location.origin) {
  location.replace(window.enderunOrigin + '/admin');
} else load().catch(() => {
  signOut();
  if (!serverAvailable) {
    $('#login button').disabled = true;
    $('#login input').disabled = true;
    $('#login').append(node('p','Yönetim servisine erişilemiyor. Node.js sunucusunu başlatıp sayfayı yenileyin.'));
  }
});
