(() => {
  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let preferred;
  try { preferred = localStorage.getItem('color-mode'); } catch {}
  function setMode() {
    root.dataset.theme = preferred || (dark.matches ? 'dark' : 'light');
    document.querySelector('.theme')?.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  }
  setMode();
  dark.addEventListener('change', setMode);

  document.addEventListener('DOMContentLoaded', () => {
    const mode = document.querySelector('.theme');
    mode.hidden = false;
    setMode();
    mode.addEventListener('click', () => {
      preferred = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('color-mode',preferred); } catch {}
      setMode();
    });

    const menu = document.querySelector('.menu');
    if (!menu) return;
    const nav = document.querySelector('#navigation');
    const header = document.querySelector('.masthead');
    const mobile = matchMedia('(max-width: 60rem)');
    menu.hidden = false;
    function openMenu(open) {
      menu.setAttribute('aria-expanded',String(open));
      nav.hidden = mobile.matches && !open;
      if (open) nav.querySelector('a').focus({preventScroll: true});
    }
    openMenu(false);
    mobile.addEventListener('change', () => openMenu(false));
    menu.addEventListener('click', () => openMenu(nav.hidden));
    document.addEventListener('click',e => {
      if (!header.contains(e.target) || e.target.closest('a')) openMenu(false);
    });
    header.addEventListener('focusout',e => {
      if (e.relatedTarget && !header.contains(e.relatedTarget)) openMenu(false);
    });
    document.addEventListener('keydown',e => {
      if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        openMenu(false);
        menu.focus();
      }
    });
    // Track only sections on this page. The example has its own active link.
    const items = [...nav.querySelectorAll('a[href^="#"]')];
    if (!items.length) return;
    const sections = items.map(link => document.querySelector(link.hash));
    let current;
    function trackSection() {
      const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight-2;
      const index = atEnd ? items.length - 1 :
        sections.reduce((last,s,i) => s.getBoundingClientRect().top <= header.offsetHeight + 38 ? i : last, -1);
      if (current === index) return;
      current = index;
      items.forEach((item,i) => {
        if (i === index) item.setAttribute('aria-current','location');
        else item.removeAttribute('aria-current');
      });
    }
    trackSection();
    window.addEventListener('scroll',trackSection,{passive:true});
    window.addEventListener('resize',trackSection);
    const controls = [...document.querySelectorAll('.summary-toggle')];
    const all = document.getElementById('expand-all');
    const panel = button => document.getElementById(button.getAttribute('aria-controls'));
    function setOpen(button, open) {
      button.setAttribute('aria-expanded',String(open));
      panel(button).hidden = !open;
    }
    function updateAll() {
      const expanded = controls.every(button => !panel(button).hidden);
      all.setAttribute('aria-expanded', String(expanded));
      all.querySelector('span').textContent = expanded ? 'Hide all summaries' : 'Show all summaries';
      trackSection();
    }
    controls.forEach(button => {
      button.hidden = false;
      setOpen(button,false);
      button.addEventListener('click', () => {
        setOpen(button,panel(button).hidden);
        updateAll();
      });
    });
    all.hidden = false;
    all.addEventListener('click',() => {
      const open = controls.some(button => panel(button).hidden);
      controls.forEach(button => setOpen(button,open));
      updateAll();
    });
    updateAll();

    const copy = document.getElementById('copy');
    const notice = document.getElementById('notice');
    const address = document.querySelector('.email a');
    let timeout;
    if (navigator.clipboard) copy.hidden = false;
    copy.addEventListener('click',async () => {
      try {
        await navigator.clipboard.writeText(address.textContent.trim());
        notice.textContent = 'Copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(address);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        notice.textContent = 'Selected for copying';
      }
      clearTimeout(timeout);
      timeout = setTimeout(() => {notice.textContent = '';},2100);
    });
  });
})();
