/**
 * AHMEDİYE ENDERUN — APPLICATION WIZARD (3 ADIMLI ÖN KAYIT)
 * (Kulüp seçimi kayıt esnasında yapılmaz, kabul ve mülakat sonrası belirlenir)
 */

document.addEventListener('DOMContentLoaded', () => {
  initApplicationWizard();
});

function initApplicationWizard() {
  const form = document.getElementById('enderunAppForm');
  const steps = document.querySelectorAll('.wizard-step-panel');
  const progressBars = document.querySelectorAll('.wizard-step-indicator');
  const nextBtns = document.querySelectorAll('.btn-wizard-next');
  const prevBtns = document.querySelectorAll('.btn-wizard-prev');
  let currentStep = 0;

  function showStep(index, navigate = true) {
    steps.forEach((s, idx) => {
      s.style.display = idx === index ? 'block' : 'none';
      if (idx === index) {
        s.style.animation = 'fadeInDown 0.35s ease forwards';
      }
    });

    progressBars.forEach((bar, idx) => {
      bar.classList.toggle('active', idx <= index);
      bar.classList.toggle('completed', idx < index);
      if (idx === index) bar.setAttribute('aria-current','step');
      else bar.removeAttribute('aria-current');
      const status = bar.querySelector('.step-status');
      if (status) status.textContent = idx < index ? 'Tamamlandı' : idx === index ? 'Şu an' : 'Bekliyor';
    });

    if (navigate) {
      const heading=steps[index].querySelector('h3');
      if (heading) {
        heading.setAttribute('tabindex','-1');
        heading.focus({preventScroll:true});
      }
      const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      form.scrollIntoView({behavior: reduced ? 'auto' : 'smooth'});
    }
  }
  showStep(0,false);

  nextBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const currentPanel = steps[currentStep];
      const requiredInputs = currentPanel.querySelectorAll('input, select');
      let isValid = true;
      let firstInvalid = null;

      requiredInputs.forEach(input => {
        if ((input.required && !input.value.trim()) || !input.reportValidity()) {
          isValid = false;
          if (!firstInvalid) firstInvalid=input;
          input.style.borderColor = '#ef4444';
          input.addEventListener('input', () => {
            input.style.borderColor = '';
          }, { once: true });
        }
      });

      if (!isValid) {
        firstInvalid?.focus();
        if (window.showToast) {
          window.showToast('Lütfen zorunlu alanları doldurunuz.', 'warning');
        }
        return;
      }

      if (currentStep < steps.length - 1) {
        currentStep++;
        showStep(currentStep);
      }
    });
  });

  prevBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (currentStep > 0) {
        currentStep--;
        showStep(currentStep);
      }
    });
  });

  const submit = form.querySelector('[type=submit]');
  const error = document.querySelector('#applicationError');
  const wrapper = form.closest('.app-form-wrapper');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (currentStep !== steps.length - 1 || submit.disabled || wrapper.hasAttribute('inert')) return;
    submit.disabled = true;
    error.textContent = '';
    const data = {};
    for (const field of form.querySelectorAll('input,select')) {
      data[field.id] = field.type === 'checkbox' ? field.checked : field.value;
    }
    let confirmed = false;
    let timer;
    try {
      // Never depend on the 30-second poll alone at the opening/closing boundary.
      if (!window.enderunRefreshRegistration || !await window.enderunRefreshRegistration()) return;
      const controller = new AbortController();
      timer = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(window.enderunOrigin + '/api/applications', {
        method:'POST', headers:{'Content-Type':'application/json','X-Enderun':'1'},
        body:JSON.stringify(data), signal:controller.signal
      });
      const result = await response.json();
      if (response.status === 403) await window.enderunRefreshRegistration();
      if (response.status !== 201 || typeof result?.ref !== 'string' || !result.ref.trim()) {
        throw Error(typeof result?.error === 'string' && result.error ? result.error : 'Başvuru kaydedilemedi.');
      }
      document.querySelector('#modalRefCode').textContent = result.ref;
      document.querySelector('#modalStudentName').textContent = data.ogrenciAdSoyad;
      document.querySelector('#successModal').classList.add('active');
      confirmed = true;
      form.reset();
    } catch (err) {
      error.textContent = err instanceof TypeError || err instanceof SyntaxError || err?.name === 'AbortError'
        ? 'Sunucuya ulaşılamadı. Başvurunuzu kontrol etmek için idareyle iletişime geçin.' : err.message;
    } finally {
      clearTimeout(timer);
      if (!confirmed) submit.disabled = false;
    }
  });
}
