(() => {
  const $ = s => document.querySelector(s);
  const grid = $('.gallery-grid');
  const search = $('#gallerySearch');
  const filters = Array.from(document.querySelectorAll('.gallery-filter-btn'));
  const reset = $('.gallery-summary button');
  const dialog = $('#galleryLightbox');
  const url = new URL(location.href);
  let category = filters.find(b=>b.dataset.filter === url.searchParams.get('kategori'))?.dataset.filter || 'all';
  search.value = url.searchParams.get('q') || '';
  let items = [], visible = [], current = 0, signature;
  function filter() {
    const terms = normalizeSearch(search.value).trim().split(/\s+/);
    for (const b of filters) {
      const active = b.dataset.filter === category;
      b.classList.toggle('active',active);
      b.setAttribute('aria-pressed',String(active));
    }
    visible = items.filter(item => {
      item.button.hidden = !(category === 'all' || item.category === category) ||
        !terms.every(term=>item.text.includes(term));
      return !item.button.hidden;
    });
    $('.gallery-summary span').textContent = visible.length ? visible.length + ' görsel' : 'Eşleşen görsel bulunamadı.';
    reset.hidden = !search.value && category === 'all';
    if (category === 'all') url.searchParams.delete('kategori');
    else url.searchParams.set('kategori',category);
    if (search.value) url.searchParams.set('q',search.value);
    else url.searchParams.delete('q');
    if (location.protocol !== 'file:') history.replaceState(null,'',url);
  }
  function show(index) {
    current = (index + visible.length) % visible.length;
    const item = visible[current];
    $('#lightboxImg').src = item.button.querySelector('img').src;
    $('#lightboxCaption').textContent = item.title;
    $('#photoPosition').textContent = (current+1) + ' / ' + visible.length;
    $('#previousPhoto').disabled = $('#nextPhoto').disabled = visible.length < 2;
    if (!dialog.open) dialog.showModal();
  }
  function render(data) {
    if (!Array.isArray(data) || dialog.open || signature === JSON.stringify(data)) return;
    items = data.map(({title,src,category}) => {
      const button = document.createElement('button');
      button.className = 'gallery-item';
      const img = new Image();
      img.alt = '';
      img.loading = 'lazy';
      img.src = src;
      const caption = document.createElement('span');
      caption.className = 'gallery-item-overlay';
      caption.textContent = title;
      button.append(img,caption);
      const item = {button,title,category,text:normalizeSearch(title)};
      button.onclick = () => show(visible.indexOf(item));
      return item;
    });
    signature = JSON.stringify(data);
    grid.replaceChildren(...items.map(i=>i.button));
    $('.gallery-tools').hidden = $('.gallery-summary').hidden = false;
    filter();
  }
  search.oninput = filter;
  filters.forEach(b=>b.onclick = () => { category = b.dataset.filter; filter(); });
  reset.onclick = () => { search.value = ''; category = 'all'; filter(); search.focus(); };
  $('#previousPhoto').onclick = () => show(current-1);
  $('#nextPhoto').onclick = () => show(current+1);
  $('#lightboxClose').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dialog.onkeydown = e => {
    if (e.key === 'ArrowRight') show(current+1);
    if (e.key === 'ArrowLeft') show(current-1);
  };
  let start;
  dialog.ontouchstart = e => start = e.touches[0];
  dialog.ontouchend = e => {
    const dx = e.changedTouches[0].clientX - start.clientX;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - start.clientY)) {
      show(current + (dx < 0 ? 1 : -1));
    }
  };
  async function update() {
    if (document.hidden || dialog.open) return;
    try {
      const response = await fetch('assets/images/galeri.json',{cache:'no-cache'});
      if (response.ok) render(await response.json());
    } catch { /* Çevrimdışı durumda son listeyi koru. */ }
  }
  render(window.ENDERUN_GALLERY_ITEMS);
  update();
  setInterval(update,4000);
})();
