/* Shivakumar S — portfolio interactions
   GSAP + ScrollTrigger + Lenis. Everything degrades to a readable static page. */
(() => {
  const doc = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  let closeMenu = () => {};

  /* ---------- fit the hero name to the full width ---------- */
  const heroName = $('.hero-name');
  const fitName = () => {
    const first = $('.line .scramble', heroName);
    heroName.style.fontSize = '100px';
    const w = first.scrollWidth || first.getBoundingClientRect().width;
    const size = Math.min(100 * (heroName.clientWidth / w) * 0.985, 230);
    heroName.style.fontSize = size + 'px';
  };
  fitName();
  document.fonts?.ready.then(fitName);
  let fitT; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fitName, 120); });

  /* ---------- footer year + live IST clock ---------- */
  $('#year').textContent = new Date().getFullYear();
  const clock = $('#clock');
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata'
    }).format(new Date());
  };
  tick(); setInterval(tick, 15000);

  /* ---------- email: assembled here so scrapers never see it in the HTML ---------- */
  const addr = el => `${el.dataset.u}@${el.dataset.d}`;
  $$('.js-mail').forEach(a => {
    a.href = 'mailto:' + addr(a);
    if (a.classList.contains('js-mail-text')) a.textContent = addr(a);
  });
  const copyBtn = $('.copy-btn');
  const copyStatus = $('.copy-status');
  let copyT;
  copyBtn?.addEventListener('click', async () => {
    const text = addr(copyBtn);
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove();
    }
    copyBtn.textContent = ok ? 'Copied!' : 'Copy failed';
    copyBtn.classList.toggle('is-done', ok);
    copyStatus.textContent = ok ? 'Email address copied to clipboard' : 'Could not copy. Select the address and copy it manually.';
    clearTimeout(copyT);
    copyT = setTimeout(() => { copyBtn.textContent = 'Copy email'; copyBtn.classList.remove('is-done'); copyStatus.textContent = ''; }, 2000);
  });

  /* ---------- no GSAP (CDN blocked): show everything, stop here ---------- */
  if (!hasGSAP) {
    $('.boot')?.remove();
    body.classList.remove('is-loading');
    setupMenu(null);
    return;
  }

  doc.classList.add('js');
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.stop();
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else (typeof target === 'number' ? window.scrollTo({ top: target }) : target.scrollIntoView());
  };
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const el = id === '#top' ? 0 : $(id);
      if (el === null) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(el);
      if (id !== '#top') history.replaceState(null, '', id);
    });
  });

  /* ---------- mobile menu ---------- */
  setupMenu(lenis);
  function setupMenu(l) {
    const btn = $('.nav-toggle');
    const menu = $('.menu');
    const set = open => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      if (l) open ? l.stop() : l.start();
      body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    closeMenu = () => set(false);
    if (!l) $$('.menu a').forEach(a => a.addEventListener('click', () => set(false)));
  }

  /* ---------- text scramble ---------- */
  const GLYPHS = '0123456789ABCDEF#$%&*<>/\\{}[]=+';
  function scramble(el, duration = 1.3, delay = 0) {
    const final = el.dataset.text;
    const state = { p: 0 };
    return gsap.to(state, {
      p: 1, duration, delay, ease: 'power2.out',
      onUpdate() {
        const reveal = Math.floor(state.p * final.length);
        let html = '';
        for (let i = 0; i < final.length; i++) {
          if (i < reveal || final[i] === ' ' || final[i] === '.') html += final[i];
          else html += `<span class="glyph">${GLYPHS[(Math.random() * GLYPHS.length) | 0]}</span>`;
        }
        el.innerHTML = html;
      },
      onComplete() { el.textContent = final; }
    });
  }

  /* ---------- boot → hero intro (the one orchestrated moment) ---------- */
  const boot = $('.boot');
  const intro = () => {
    body.classList.remove('is-loading');
    lenis?.start();
    const tl = gsap.timeline();
    if (!reduce) {
      tl.from('.hero-name .line > *', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .12 }, 0);
      $$('.scramble').forEach((el, i) => tl.add(scramble(el, i ? .6 : 1.3), .15 + i * .25));
      tl.from('.hero-meta p', { opacity: 0, y: -10, duration: .8, stagger: .08, ease: 'power3.out' }, .4);
    }
    tl.to('.reveal-up', { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .1 }, reduce ? 0 : .7);
    tl.from('.nav > *', { y: -24, opacity: 0, duration: .9, ease: 'expo.out', stagger: .06 }, reduce ? 0 : .6);
  };

  if (reduce || sessionStorageSafe('booted')) {
    boot.remove(); intro();
  } else {
    const num = $('#bootNum'), bar = $('#bootBar');
    const c = { v: 0 };
    gsap.timeline({ onComplete: () => { boot.remove(); } })
      .to(c, {
        v: 100, duration: .45, ease: 'power2.inOut',
        onUpdate() {
          const v = Math.round(c.v);
          num.textContent = String(v).padStart(2, '0');
          bar.style.width = v + '%';
        }
      })
      .to(boot, { clipPath: 'inset(0 0 100% 0)', duration: .3, ease: 'power3.in' }, '+=.02')
      .add(intro, '-=.15');
    try { sessionStorage.setItem('booted', '1'); } catch (e) {}
  }
  function sessionStorageSafe(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

  /* ---------- nav: hide on scroll down, solid after hero, active link ---------- */
  const nav = $('.nav');
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate(self) {
      const y = self.scroll();
      nav.classList.toggle('is-solid', y > 40);
      if (!$('.menu').classList.contains('is-open')) nav.classList.toggle('is-hidden', y > lastY && y > 400);
      lastY = y;
    }
  });
  $$('.nav-links a').forEach(a => {
    const sec = $(a.getAttribute('href'));
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: self => a.classList.toggle('is-active', self.isActive)
    });
  });

  if (reduce) return; // everything below is decorative motion

  /* ---------- section titles: masked line rise ---------- */
  $$('.sec-title').forEach(t => {
    t.innerHTML = `<span style="display:block;overflow:hidden;padding-bottom:.08em"><span style="display:block">${t.innerHTML}</span></span>`;
    gsap.from(t.firstChild.firstChild, {
      yPercent: 105, duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: t, start: 'top 85%' }
    });
  });

  /* ---------- manifesto: words light up as you read ---------- */
  const m = $('[data-split]');
  m.innerHTML = m.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  gsap.to($$('.w', m), {
    opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: m, start: 'top 78%', end: 'bottom 45%', scrub: true }
  });
  gsap.from('.facts > div', {
    y: 30, opacity: 0, duration: 1, stagger: .08, ease: 'expo.out',
    scrollTrigger: { trigger: '.facts', start: 'top 88%' }
  });

  /* ---------- counters ---------- */
  const fmt = new Intl.NumberFormat('en-IN');
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, pre = el.dataset.prefix || '';
    const o = { v: 0 };
    el.textContent = pre + '0';
    gsap.to(o, {
      v: end, duration: end > 100 ? 2 : 1.2, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: () => { el.textContent = pre + fmt.format(Math.round(o.v)).replace(/,/g, ',') ; }
    });
  });
  // en-IN groups as 39,045 / 8,478 / 34,300 — matches the profiles.

  /* ---------- selected work: pinned horizontal scroll (desktop) ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 821px)', () => {
    const track = $('.work-track');
    const cases = $$('.case', track);
    const idx = $('#workIdx');
    const dist = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.work', pin: '.work-pin', start: 'top top',
        end: () => '+=' + dist(), scrub: .8, invalidateOnRefresh: true,
        onUpdate(self) {
          gsap.set('.work-progress span', { scaleX: self.progress });
          idx.textContent = Math.min(cases.length, 1 + Math.round(self.progress * (cases.length - 1)));
        }
      }
    });
    // inner parallax on each terminal panel
    cases.forEach(c => {
      gsap.fromTo($('.case-code', c), { xPercent: 8 }, {
        xPercent: -4, ease: 'none',
        scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
      });
    });
  });
  mm.add('(max-width: 820px)', () => {
    $$('.case').forEach(c => gsap.from(c, {
      y: 50, opacity: 0, duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: c, start: 'top 85%' }
    }));
  });

  /* ---------- timeline: line draws, nodes switch on ---------- */
  const tl = $('.timeline');
  const fill = document.createElement('span');
  fill.className = 't-fill';
  tl.prepend(fill);
  gsap.to(fill, {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: tl, start: 'top 60%', end: 'bottom 60%', scrub: true }
  });
  $$('.t-item', tl).forEach(item => {
    ScrollTrigger.create({
      trigger: item, start: 'top 60%',
      onEnter: () => item.classList.add('is-on'),
      onLeaveBack: () => item.classList.remove('is-on')
    });
  });

  /* ---------- writeups: gentle stagger ---------- */
  gsap.from('.post', {
    y: 60, opacity: 0, duration: 1.1, stagger: .12, ease: 'expo.out',
    scrollTrigger: { trigger: '.posts', start: 'top 85%' }
  });

  /* ---------- contact: headline slides in with scroll ---------- */
  gsap.fromTo('.contact-big', { xPercent: -6 }, {
    xPercent: 0, ease: 'none',
    scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'center center', scrub: true }
  });

  /* ---------- custom cursor + magnetic buttons (mouse only) ---------- */
  if (fine) {
    body.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring');
    const dx = gsap.quickTo(dot, 'x', { duration: .08 }), dy = gsap.quickTo(dot, 'y', { duration: .08 });
    const rx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
    window.addEventListener('pointermove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('pointerover', e => cur.classList.toggle('is-hover', !!e.target.closest('a, button')));
    document.addEventListener('pointerleave', () => gsap.to(cur, { opacity: 0, duration: .2 }));
    document.addEventListener('pointerenter', () => gsap.to(cur, { opacity: 1, duration: .2 }));

    $$('.magnetic').forEach(el => {
      const xT = gsap.quickTo(el, 'x', { duration: .6, ease: 'elastic.out(1,.4)' });
      const yT = gsap.quickTo(el, 'y', { duration: .6, ease: 'elastic.out(1,.4)' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        xT((e.clientX - r.left - r.width / 2) * .3);
        yT((e.clientY - r.top - r.height / 2) * .4);
      });
      el.addEventListener('pointerleave', () => { xT(0); yT(0); });
    });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
