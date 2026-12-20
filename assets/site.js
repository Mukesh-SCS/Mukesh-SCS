/* The content and all outbound links live in index.html. No network calls. */
(() => {
  'use strict';
  const select = (q, parent = document) => parent.querySelector(q);
  const all = (q, parent = document) => [...parent.querySelectorAll(q)];
  const root = document.documentElement;
  const menu = select('#menu');
  const nav = select('#nav');
  const theme = select('#theme');
  const modal = select('dialog');
  const content = select('#dialog-content');
  const msg = select('#notice');
  const copyStatus = select('#copy-status');

  function setIcon(button, name) {
    select('use', button).setAttribute('href', '#i-' + name);
  }
  function updateThemeButton() {
    const light = root.dataset.theme === 'light';
    theme.title = light ? 'Use dark theme' : 'Use light theme';
    theme.setAttribute('aria-label', theme.title);
    setIcon(theme, light ? 'moon' : 'sun');
  }
  updateThemeButton();
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('mmt-theme', root.dataset.theme); } catch {}
    updateThemeButton();
  });

  function navigation(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    setIcon(menu, open ? 'close' : 'menu');
  }
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    navigation(open);
    if (open) select('a', nav).focus();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && nav.classList.contains('open')) navigation(false);
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.bar') && nav.classList.contains('open')) navigation(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      navigation(false);
      menu.focus();
    }
  });
  matchMedia('(min-width:941px)').addEventListener('change', () => navigation(false));

  const anchors = all('a', nav);
  const sections = anchors.map(a => select(a.hash));
  let active = -1, scheduled = false;
  function highlight() {
    scheduled = false;
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= Math.max(130, innerHeight * .29)) index = i;
    });
    if (scrollY + innerHeight >= root.scrollHeight - 3) index = sections.length - 1;
    if (active === index) return;
    active = index;
    anchors.forEach((a,i) => {
      if (i === index) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  function updateNav() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(highlight); }
  }
  window.addEventListener('scroll', updateNav, {passive:true});
  window.addEventListener('resize', updateNav);
  window.addEventListener('load', updateNav);
  highlight();
  // Preserve section bookmarks from the original portfolio.
  function bookmarks() {
    if (location.hash === '#projects') select('#research').scrollIntoView();
    const detail = document.getElementById(location.hash.slice(1));
    if (detail && detail.tagName === 'DETAILS') detail.open = true;
  }
  window.addEventListener('hashchange', bookmarks);
  bookmarks();

  const articles = all('.paper');
  const filters = all('[data-filter]');
  filters.forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.filter;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    articles.forEach(p => {
      p.hidden = key !== 'all' && !p.dataset.kind.split(' ').includes(key);
    });
    const count = articles.filter(p => !p.hidden).length;
    select('#result-count').textContent = count + ' papers shown';
    updateNav();
  }));

  let dismiss;
  function notify(text) {
    clearTimeout(dismiss);
    msg.textContent = text;
    dismiss = setTimeout(() => { msg.textContent = ''; }, 2800);
  }
  async function copyText(element, dialogCopy) {
    const show = dialogCopy ? text => {copyStatus.textContent = text;} : notify;
    try {
      await navigator.clipboard.writeText(element.textContent);
      show(dialogCopy ? 'BibTeX copied.' : 'Email address copied.');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(element);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      show('Text selected. Use your device’s Copy command.');
    }
  }
  select('#copy-mail').addEventListener('click', () => copyText(select('.mail a'), false));

  function display(title, ...nodes) {
    select('#dialog-title').textContent = title;
    content.replaceChildren(...nodes);
    copyStatus.textContent = '';
    modal.showModal();
    modal.scrollTop = 0;
    select('#close').focus({preventScroll:true});
  }
  select('#close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.close();
  });
  all('.feature').forEach(card => {
    select('summary',card).addEventListener('click', e => {
      if (!modal.showModal) return;
      e.preventDefault();
      display(select('h3',card).textContent, select('.story',card).cloneNode(true));
    });
  });
  articles.forEach(article => {
    const button = select('.cite',article);
    button.setAttribute('aria-label', 'Cite ' + select('h3',article).textContent);
    button.addEventListener('click', () => {
      const pre = select('template',article).content.firstElementChild.cloneNode(true);
      const copy = document.createElement('button');
      copy.className = 'button primary';
      copy.textContent = 'Copy BibTeX';
      copy.addEventListener('click', () => copyText(pre, true));
      display('Cite this paper', pre, copy);
    });
  });
})();
