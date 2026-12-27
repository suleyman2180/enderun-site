(() => {
  const finder = document.querySelector('.club-finder');
  const options = finder.querySelector('.interest-options');
  const summary = finder.querySelector('[role=status]');
  const reset = finder.querySelector('.finder-summary button');
  const results = finder.querySelector('.club-results');
  const clubs = Array.from(document.querySelectorAll('section[id] .spotlight-grid'), grid => {
    const buttons = Array.from(grid.querySelectorAll('.hardware-item strong'), title => {
      const button = document.createElement('button');
      button.textContent = title.textContent;
      button.setAttribute('aria-pressed','false');
      button.onclick = () => {
        button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed') !== 'true'));
        render();
      };
      options.append(button);
      return button;
    });
    return { id:grid.closest('section').id, buttons, name:grid.querySelector('h2').textContent.trim() };
  });
  function render() {
    results.replaceChildren();
    const matches = clubs.map(c => ({ ...c, count:c.buttons.filter(b => b.getAttribute('aria-pressed') === 'true').length }))
      .filter(c => c.count).sort((a,b) => b.count - a.count);
    reset.disabled = !matches.length;
    summary.textContent = matches.length ? matches.length + ' kulüp eşleşti' : 'Birden fazla etkinlik seçebilirsin.';
    for (const c of matches) {
      const a = document.createElement('a');
      a.href = '#' + c.id;
      a.textContent = c.name + ' · ' + c.count + ' seçim →';
      results.append(a);
    }
  }
  reset.onclick = () => {
    options.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));
    render();
    options.firstElementChild.focus();
  };
  render();
  finder.hidden = false;
})();
