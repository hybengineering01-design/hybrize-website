/* Hybrize Design: menu, scroll motion, project filters, form. No libraries. */
(() => {
  const $ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Header: slimmer once you scroll, full-screen menu on small screens */
  const top = document.querySelector('.top'), menu = document.querySelector('.menu');
  const nav = document.querySelector('.nav');
  const slim = () => top.classList.toggle('slim', scrollY > 40);
  if (top) { slim(); addEventListener('scroll', slim, { passive: true }); }
  if (menu) {
    const set = open => {
      top.classList.toggle('open', open);
      root.classList.toggle('locked', open);
      menu.setAttribute('aria-expanded', open);
      menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      $('main, footer').forEach(el => el.inert = open);
    };
    menu.addEventListener('click', () => set(menu.getAttribute('aria-expanded') !== 'true'));
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && top.classList.contains('open')) { set(false); menu.focus(); }
    });
    nav.addEventListener('click', e => e.target.closest('a') && set(false));
    matchMedia('(min-width: 961px)').addEventListener('change', () => set(false));
    addEventListener('pageshow', () => set(false));
  }

  /* Process: the line fills as you read down the steps */
  const steps = document.querySelector('.steps');
  if (steps && !calm.matches) {
    const items = $('.step', steps);
    let queued = false;
    const draw = () => {
      queued = false;
      const r = steps.getBoundingClientRect(), y = innerHeight * .62;
      steps.style.setProperty('--p', Math.min(1, Math.max(0, (y - r.top) / r.height)).toFixed(4));
      items.forEach(s => s.classList.toggle('on', s.querySelector('.no').getBoundingClientRect().top < y));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    steps.classList.add('run'); draw();
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  } else if (steps) $('.step', steps).forEach(s => s.classList.add('on'));

  /* Project filters */
  const filters = $('.filters button');
  filters.forEach(b => b.addEventListener('click', () => {
    const t = b.dataset.f, apply = () => {
      filters.forEach(x => x.setAttribute('aria-pressed', x === b));
      $('[data-type]').forEach(el => el.hidden = t !== 'all' && el.dataset.type !== t);
      document.querySelector('.work').classList.toggle('filtered', t !== 'all');
      $('.grid-p, .index').forEach(g => g.hidden = !$('[data-type]:not([hidden])', g).length);
    };
    finish();
    document.startViewTransition && !calm.matches ? document.startViewTransition(apply) : apply();
  }));

  /* Stormwater animation: pause and play */
  $('[data-still]').forEach(btn => {
    btn.hidden = false;
    const img = btn.closest('figure').querySelector('img'), src = img.getAttribute('src');
    let on = !calm.matches;
    const show = () => {
      img.closest('picture').querySelectorAll('source').forEach(s => s.remove());
      img.src = on ? src : btn.dataset.still;
      btn.textContent = on ? 'Pause animation' : 'Play animation';
    };
    btn.textContent = on ? 'Pause animation' : 'Play animation';
    btn.addEventListener('click', () => { on = !on; show(); });
  });

  /* Form: clear messages, and no double sending */
  const form = document.querySelector('form');
  if (form) {
    const send = form.querySelector('[type=submit]'), text = send.textContent;
    const check = el => {
      const bad = !el.validity.valid, id = el.id + '-err';
      let m = document.getElementById(id);
      if (bad && !m) {
        m = Object.assign(document.createElement('span'), { id, className: 'err' });
        el.after(m); el.setAttribute('aria-describedby', id);
      }
      if (m) m.textContent = bad ? el.dataset.err : '';
      el.setAttribute('aria-invalid', bad);
      return !bad;
    };
    const need = $('[required]', form);
    form.noValidate = true;
    need.forEach(el => {
      el.addEventListener('blur', () => el.value && check(el));
      el.addEventListener('input', () => el.getAttribute('aria-invalid') === 'true' && check(el));
    });
    form.addEventListener('submit', e => {
      const bad = need.filter(el => !check(el));
      if (bad.length) { e.preventDefault(); bad[0].focus(); return; }
      const files = $('[type=file]', form), size = files.reduce((n, f) => n + (f.files[0] ? f.files[0].size : 0), 0);
      const note = document.getElementById('files-err');
      note.textContent = size > 9.5e6 ? 'These files are over 10 MB in total. Please remove one, or email them to us instead.' : '';
      if (note.textContent) { e.preventDefault(); files[0].focus(); return; }
      send.disabled = true; send.textContent = 'Sending…';
    });
    addEventListener('pageshow', () => { send.disabled = false; send.textContent = text; });
  }

  /* Scroll motion. Each element moves once. Only items fully below the
     screen at load are armed, so nothing visible ever disappears. */
  let finish = () => {};
  if (calm.matches || !('IntersectionObserver' in window)) return;
  const items = $('[data-m]').map(el => ({ el, k: el.dataset.m, watch: el.dataset.m.startsWith('door') ? el.parentElement : el }));
  const byWatch = new Map();
  const done = it => { it.over = true; clearTimeout(it.t); it.el.classList.remove('m-wait', 'm-go'); };
  finish = () => items.forEach(it => it.over || done(it));
  const ready = el => {
    const i = el.matches('img') ? el : el.querySelector('img');
    if (!i || i.complete) return Promise.resolve();
    return Promise.race([i.decode().catch(() => {}), new Promise(r => setTimeout(r, 700))]);
  };
  const go = (it, n) => ready(it.el).then(() => {
    if (it.over) return;
    it.el.style.setProperty('--d', Math.min(n, 3) * 90 + 'ms');
    it.el.classList.replace('m-wait', 'm-go');
    it.t = setTimeout(done, 2400, it);
  });
  const vh = innerHeight, last = root.scrollHeight - vh * .15;
  items.forEach(it => {
    const t = it.watch.getBoundingClientRect().top;
    it.over = t < vh + 80 || t + scrollY > last;
  });
  const io = new IntersectionObserver(es => {
    es.filter(e => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach((e, n) => {
        io.unobserve(e.target);
        const jumped = e.boundingClientRect.top < innerHeight * .35;
        byWatch.get(e.target).forEach(it => it.over || (jumped ? done(it) : go(it, it.watch === it.el ? n : 0)));
      });
  }, { rootMargin: '200% 0px -12% 0px' });
  try {
    items.filter(it => !it.over).forEach(it => {
      it.el.classList.add('m-wait');
      byWatch.set(it.watch, [...(byWatch.get(it.watch) || []), it]);
    });
    byWatch.forEach((_, w) => io.observe(w));
  } catch (e) { finish(); }
  document.addEventListener('focusin', e => items.forEach(it =>
    it.over || (it.el.contains(e.target) || e.target.contains(it.el)) && done(it)));
  addEventListener('beforeprint', finish);
  calm.addEventListener('change', finish);
})();
