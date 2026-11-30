(() => {
  const header = document.querySelector('.atlas-nav-shell');
  const navigation = document.getElementById('section-navigation');
  const toggle = document.getElementById('nav-toggle');
  const links = [...navigation.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const readingLine = document.querySelector('.atlas-read-line');
  const compact = matchMedia('(max-width: 760px)');
  let scheduled = false;

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('open', open);
  }

  function syncLocation() {
    scheduled = false;
    const line = header.offsetHeight + Math.min(window.innerHeight * .3, 190);
    const remaining = document.documentElement.scrollHeight - window.innerHeight;
    const fraction = remaining > 0 ? Math.min(1, Math.max(0, window.scrollY / remaining)) : 0;
    const current = fraction > .997
      ? sections[sections.length - 1]
      : sections.findLast(section => section.getBoundingClientRect().top <= line) || sections[0];
    for (const link of links) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    readingLine.style.setProperty('--atlas-progress', String(fraction));
  }

  function requestSync() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(syncLocation);
  }

  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  navigation.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  compact.addEventListener('change', () => setMenu(false));
  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', requestSync);
  window.addEventListener('load', requestSync);
  syncLocation();
})();
