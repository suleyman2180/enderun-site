// ═══ 0. AKILLI RESİM UZANTI ÇÖZÜCÜ (SVG, PNG, JPG, JPEG, WEBP OTOMATİK DESTEĞİ) ═══
// Kodda uzantıyı değiştirmeye gerek kalmadan, kullanıcı ahsan.png yüklediğinde otomatik bulur
window.addEventListener('error', (e) => {
  if (e.target && e.target.tagName === 'IMG') {
    const img = e.target;
    const src = img.getAttribute('src');
    if (!src || src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) return;

    const supportedExts = ['.png', '.jpg', '.jpeg', '.webp', '.svg'];
    const tried = (img.dataset.triedExts || '').split(',').filter(Boolean);
    const lastDot = src.lastIndexOf('.');
    if (lastDot === -1) return;

    const currentExt = src.substring(lastDot).toLowerCase();
    if (!tried.includes(currentExt)) tried.push(currentExt);

    const nextExt = supportedExts.find(ext => !tried.includes(ext));
    if (nextExt) {
      tried.push(nextExt);
      img.dataset.triedExts = tried.join(',');
      const basePath = src.substring(0, lastDot);
      img.src = basePath + nextExt;
    }
  }
}, true);

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initCounters();
  initFaqAccordion();
  initFaqSearch();
  initToasts();
});

/* ═══ 1. NAVBAR & MOBILE MENU ═══ */
function initNavbar() {
  const header = document.querySelector('.site-header');
  const mobileToggle = document.querySelector('.mobile-toggle');
  const navContainer = document.querySelector('.nav-pill-container');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header?.classList.add('scrolled');
    } else {
      header?.classList.remove('scrolled');
    }
  }, { passive: true });

  if (mobileToggle && navContainer) {
    navContainer.id ||= 'site-navigation';
    mobileToggle.setAttribute('aria-controls', navContainer.id);

    function setOpen(open) {
      navContainer.classList.toggle('open', open);
      mobileToggle.setAttribute('aria-expanded', String(open));
    }

    setOpen(false);
    mobileToggle.addEventListener('click', () => {
      const open = !navContainer.classList.contains('open');
      setOpen(open);
      if (open) navContainer.querySelector('a')?.focus();
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && navContainer.classList.contains('open')) {
        setOpen(false);
        mobileToggle.focus();
      }
    });

    function closeOutside(event) {
      if (!navContainer.contains(event.target) && !mobileToggle.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
    navContainer.addEventListener('click', event => {
      if (event.target.closest('a')) setOpen(false);
    });
    window.matchMedia('(max-width: 900px)').addEventListener('change', () => setOpen(false));
  }
}

/* ═══ 2. STATS NUMBER COUNTER ANIMATION ═══ */
function initCounters() {
  const counterElements = document.querySelectorAll('.stat-num[data-target]');
  if (!counterElements.length) return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.getAttribute('data-target'), 10);
        const prefix = el.getAttribute('data-prefix') || '';
        const suffix = el.getAttribute('data-suffix') || '';
        const duration = 1800;
        const start = 0;
        const startTime = performance.now();

        function updateCounter(currentTime) {
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const easeOut = 1 - Math.pow(1 - progress, 3);
          const current = Math.floor(start + (target - start) * easeOut);

          el.textContent = `${prefix}${current.toLocaleString('tr-TR')}${suffix}`;

          if (progress < 1) {
            requestAnimationFrame(updateCounter);
          } else {
            el.textContent = `${prefix}${target.toLocaleString('tr-TR')}${suffix}`;
          }
        }

        requestAnimationFrame(updateCounter);
        obs.unobserve(el);
      }
    });
  }, { threshold: 0.2 });

  counterElements.forEach(el => observer.observe(el));
}

function normalizeSearch(value) {
  return value.toLocaleLowerCase('tr').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}

/* ═══ 6. FAQ ACCORDION ═══ */
function initFaqAccordion() {
  const accordions = document.querySelectorAll('.faq-accordion-item');
  if (!accordions.length) return;

  function expand(item, open) {
    item.classList.toggle('active', open);
    item.querySelector('.faq-question-btn').setAttribute('aria-expanded', String(open));
  }

  accordions.forEach((item, index) => {
    const btn = item.querySelector('.faq-question-btn');
    const panel = item.querySelector('.faq-answer-panel');
    panel.id ||= `faq-answer-${index + 1}`;
    btn.setAttribute('aria-controls', panel.id);
    item.querySelector('.faq-icon-toggle')?.setAttribute('aria-hidden', 'true');
    expand(item, item.classList.contains('active'));
    btn.addEventListener('click', () => {
      const open = !item.classList.contains('active');
      item.closest('.faq-category-group')?.querySelectorAll('.faq-accordion-item.active')
        .forEach(sibling => expand(sibling, false));
      expand(item, open);
    });
  });
}

function initFaqSearch() {
  const input = document.getElementById('faqSearchInput');
  if (!input) return;
  const status = document.getElementById('faqStatus');
  const clear = document.getElementById('faqClear');
  const entries = Array.from(document.querySelectorAll('.faq-accordion-item'), item => ({
    item,
    text: normalizeSearch(item.textContent)
  }));

  function filter() {
    const terms = normalizeSearch(input.value).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const { item, text } of entries) {
      item.hidden = !terms.every(term => text.includes(term));
      if (!item.hidden) count++;
    }
    clear.hidden = !input.value;
    status.textContent = !terms.length ? '' : count
      ? `${count} soru bulundu.`
      : 'Eşleşen soru bulunamadı. Daha kısa bir ifadeyle tekrar deneyin.';
  }

  input.addEventListener('input', filter);
  clear.addEventListener('click', () => {
    input.value = '';
    filter();
    input.focus();
  });
  filter();
}

/* ═══ 8. TOAST NOTIFICATION UTILITY ═══ */
function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  
  let icon = 'ℹ️';
  if (type === 'success') icon = '✅';
  if (type === 'warning') icon = '⚠️';

  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function initToasts() {
  window.showToast = showToast;
}
