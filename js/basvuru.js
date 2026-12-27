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

  function showStep(index) {
    steps.forEach((s, idx) => {
      s.style.display = idx === index ? 'block' : 'none';
      if (idx === index) {
        s.style.animation = 'fadeInDown 0.35s ease forwards';
      }
    });

    progressBars.forEach((bar, idx) => {
      if (idx <= index) {
        bar.classList.add('active');
        if (idx < index) bar.classList.add('completed');
      } else {
        bar.classList.remove('active', 'completed');
      }
    });

    form.scrollIntoView({ behavior:'smooth' });
  }

  nextBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const currentPanel = steps[currentStep];
      const requiredInputs = currentPanel.querySelectorAll('input, select');
      let isValid = true;

      requiredInputs.forEach(input => {
        if ((input.required && !input.value.trim()) || !input.reportValidity()) {
          isValid = false;
          input.style.borderColor = '#ef4444';
          input.addEventListener('input', () => {
            input.style.borderColor = '';
          }, { once: true });
        }
      });

      if (!isValid) {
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
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (currentStep !== steps.length - 1 || submit.disabled) return;
    submit.disabled = true;
    error.textContent = '';
    const data = {};
    for (const field of form.querySelectorAll('input,select')) {
      data[field.id] = field.type === 'checkbox' ? field.checked : field.value;
    }
    try {
      const response = await fetch(window.enderunOrigin + '/api/applications', {
        method:'POST', headers:{'Content-Type':'application/json','X-Enderun':'1'},
        body:JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok || !result.ref) throw Error(result.error || 'Başvuru kaydedilemedi.');
      document.querySelector('#modalRefCode').textContent = result.ref;
      document.querySelector('#modalStudentName').textContent = data.ogrenciAdSoyad;
      document.querySelector('#successModal').classList.add('active');
      form.reset();
    } catch (err) {
      error.textContent = err instanceof TypeError || err instanceof SyntaxError
        ? 'Sunucuya ulaşılamadı. Başvurunuzu kontrol etmek için idareyle iletişime geçin.' : err.message;
      submit.disabled = false;
    }
  });
}
