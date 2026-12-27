(() => {
  const $ = selector => document.querySelector(selector);
  const grid = $('.events-assignment-grid');
  const filter = $('#eventFilter');
  const slide = $('.k-slide-item')?.cloneNode(true);
  const form = $('#enderunAppForm');
  const dateTime = date => new Date(date + ':00+03:00');
  const format = value => dateTime(value).toLocaleString('tr-TR',{
    dateStyle:'long',timeStyle:'short',timeZone:'Europe/Istanbul'
  });
  const when = e => e.date ? format(e.date) : e.schedule;
  function element(tag, text, className) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function registration(p) {
    const cta = $('.hero-cta-group a[href="basvuru.html"]');
    if (cta) cta.textContent = p.open ? 'Ön Kayıt Yap →' : 'Başvuru Dönemini Gör →';
    if (!form) return;
    $('.page-banner .badge-1972').textContent = p.label;
    $('.container-narrow').classList.toggle('registration-closed', !p.open);
    $('.app-form-wrapper').inert = !p.open;
    $('.app-form-wrapper').setAttribute('aria-hidden',String(!p.open));
    $('.registration-closed-notice h2').textContent = p.open ? 'Başvurular açık' : 'Başvurular kapalı';
    $('#periodDates').textContent = p.enabled ? format(p.start) + ' – ' + format(p.end) + ' (Türkiye saati)' : '';
    $('#periodNotice').textContent = p.notice;
  }
  function calendarLink(e) {
    const text = v => v.replace(/([\\;,])/g,'\\$1').replace(/\r?\n/g,'\\n');
    const stamp = d => d.toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
    // RFC 5545: devam satırındaki boşluk dahil en çok 75 UTF-8 baytı.
    const encoder = new TextEncoder();
    function fold(line) {
      let size = 0, output = '';
      for (const ch of line) {
        const bytes = encoder.encode(ch).length;
        if (size + bytes > 75) {
          output += '\r\n ';
          size = 1;
        }
        output += ch;
        size += bytes;
      }
      return output;
    }
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Enderun//Takvim//TR','BEGIN:VEVENT',
      'UID:' + e.id + '@enderun','DTSTAMP:' + stamp(new Date()),'DTSTART:' + stamp(dateTime(e.date)),
      'SUMMARY:' + text(e.title),'LOCATION:' + text(e.location),'END:VEVENT','END:VCALENDAR',''];
    const a = element('a','Takvime ekle ↓','room-link');
    a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.map(fold).join('\r\n'));
    a.download = 'enderun-' + e.date.slice(0,10) + '.ics';
    return a;
  }
  function card(e) {
    const article = element('article','','event-card');
    const imageLink = element('a','');
    imageLink.href = e.image;
    imageLink.target = '_blank';
    imageLink.rel = 'noopener';
    const image = new Image();
    image.className = 'event-card-img';
    image.style.objectFit = 'contain';
    image.loading = 'lazy';
    image.alt = e.title + ' görselini aç';
    image.src = imageLink.href;
    imageLink.append(image);
    const body = element('div','','event-card-body');
    body.append(element('span',[e.clubName,e.kind].filter(Boolean).join(' · '),'event-badge badge-grand'),
      element('h3',e.title),element('p',e.description,'event-description'),
      element('strong',when(e),'event-date'),element('span',e.location));
    if (e.date) body.append(calendarLink(e));
    if (!e.uploaded) {
      image.alt = '';
      image.classList.add('event-cover');
    }
    article.append(e.uploaded ? imageLink : image,body);
    return article;
  }
  function board(events) {
    const type = e => !e.date ? 'weekly' : dateTime(e.date) < Date.now() ? 'past' : 'future';
    const ordered = ['future','weekly','past'].flatMap(key => {
      const group = events.filter(e => type(e) === key);
      return key === 'past' ? group.reverse() : group;
    });
    function draw() {
      const items = filter ? ordered.filter(e => filter.value === 'all' || type(e) === filter.value) : ordered.slice(0,3);
      grid.replaceChildren(...items.map(card));
      if (!items.length) grid.append(element('p','Gösterilecek etkinlik yok.'));
    }
    if (filter) {
      filter.hidden = false;
      filter.onchange = draw;
    }
    draw();
  }
  function kiosk(events) {
    const parent = $('.k-slide-item').parentNode;
    parent.querySelectorAll('.k-slide-item').forEach(el => el.remove());
    if (!events.length) events = [{title:'Yeni etkinlikler yakında duyurulacak.',location:'',description:'',kind:'Pano',schedule:''}];
    for (const event of events) {
      const el = slide.cloneNode(true);
      const img = el.querySelector('img');
      img.src = event.image || 'assets/images/logo.svg';
      img.style.objectFit = 'contain';
      img.alt = event.title;
      el.querySelector('.k-events-title').textContent = event.clubName || 'ENDERUN';
      el.querySelector('.k-events-month').textContent = when(event);
      el.querySelector('img + div span').textContent = event.kind;
      el.querySelector('h2').textContent = event.title;
      el.querySelector('p').textContent = event.description;
      el.querySelector('p + div').textContent = event.location;
      parent.append(el);
    }
    initKioskSlideRotation();
  }
  let lastEvents;
  async function refresh() {
    try {
      const response = await fetch(window.enderunOrigin + '/api/content',{cache:'no-store'});
      if (!response.ok) return;
      const { period, clubs, events } = await response.json();
      registration(period);
      for (const club of clubs) {
        const desc = $('#' + club.id + ' .spotlight-grid > div > p') ||
          $('.club-card a[href="kulupler.html#' + club.id + '"]')?.parentElement.querySelector('p');
        if (desc) desc.textContent = club.description;
      }
      for (const e of events) {
        e.clubName = clubs.find(c => c.id === e.club)?.name;
        e.image = new URL(e.image, window.enderunOrigin).href;
      }
      if (grid) board(events);
      if (slide && lastEvents !== JSON.stringify(events)) {
        kiosk(events);
        lastEvents = JSON.stringify(events);
      }
    } catch (error) {
      console.warn('İçerik yenilenemedi.',error);
    }
  }
  refresh();
  if (slide || form) setInterval(refresh, 30000);
})();
