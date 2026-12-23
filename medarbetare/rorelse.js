/* v5: ett rörelsesystem (GSAP + ScrollTrigger + Lenis) som berättar i läsordning. Texterna är orörda; ord delas bara visuellt. */
(function () {
  var D = document, H = D.documentElement;
  function klar() { H.classList.remove('rm'); }
  if (!window.gsap || !window.ScrollTrigger || !window.Lenis || matchMedia('(prefers-reduced-motion: reduce)').matches) { klar(); return; }
  gsap.registerPlugin(ScrollTrigger);
  H.classList.add('gs');

  /* en mjuk skrollmotor, synkad med tidslinjerna */
  var lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1, anchors: { offset: -72 } });
  window.__lenis = lenis; lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
  gsap.ticker.lagSmoothing(0);
  addEventListener('load', function () { ScrollTrigger.refresh(); });

  var pb = D.createElement('div'); pb.className = 'pblur'; pb.setAttribute('aria-hidden', 'true'); pb.innerHTML = '<div></div><div></div><div></div>'; D.body.appendChild(pb);

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function dela(el) {
    if (!el || el.children.length) return [];
    var t = el.textContent.trim(); el.setAttribute('aria-label', t);
    el.innerHTML = t.split(/\s+/).map(function (w) { return '<span class="m" aria-hidden="true"><span class="w">' + esc(w) + '</span></span>'; }).join(' ');
    return el.querySelectorAll('.w');
  }
  function visa(el) { if (el) { el.classList.remove('in'); el.classList.add('syns'); } }

  /* toppen: rubriken reser sig ord för ord, telefonen glider upp ur horisonten */
  var hv = D.querySelector('.hero .hv');
  if (hv) {
    visa(hv);
    var ord = dela(hv.querySelector('h1'));
    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.fromTo('.hero .horisont', { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: 2.2, ease: 'power2.out' }, 0)
      .fromTo('.hero .vem', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .8 }, .1)
      .fromTo(ord, { yPercent: 110 }, { yPercent: 0, duration: 1.15, stagger: .045 }, .2)
      .fromTo('.hero .hk, .hero .demo', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1, stagger: .12 }, .75)
      .fromTo('.hero .scen', { opacity: 0, y: 140 }, { opacity: 1, y: 0, duration: 1.8, ease: 'expo.out' }, .35);
    klar();
    /* när man skrollar vidare: telefonen ligger kvar lite längre än texten (djup) */
    gsap.to('.hero .scen', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } });
    gsap.to('.hero .horisont', { yPercent: 18, opacity: .35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } });
  } else klar();

  /* rubrikerna reser sig genom en mask när de kommer in */
  D.querySelectorAll('main h2').forEach(function (h) {
    if (h.closest('.hero')) return;
    var p = h.closest('.in'); visa(h); if (p && p !== h) visa(p);
    var w = dela(h); if (!w.length) return;
    gsap.fromTo(w, { yPercent: 110 }, { yPercent: 0, duration: 1.05, stagger: .04, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 86%', once: true } });
  });

  /* ingressen tänds ord för ord, i takt med skrollningen */
  var ing = D.querySelector('.intro .ing');
  if (ing) {
    visa(ing);
    var o = ing.querySelectorAll('.ord');
    gsap.fromTo(o, { opacity: .16, filter: 'blur(5px)' }, { opacity: 1, filter: 'blur(0px)', ease: 'none', stagger: .1, scrollTrigger: { trigger: ing, start: 'top 82%', end: 'bottom 42%', scrub: 1 } });
  }

  /* mejlet öppnas uppifrån och ner när det kommer in */
  var mejl = D.querySelector('.mejl');
  if (mejl) {
    visa(mejl);
    gsap.fromTo(mejl, { clipPath: 'inset(14% 10% 30% 10% round 20px)', y: 80 }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', y: 0, ease: 'none', scrollTrigger: { trigger: mejl, start: 'top 98%', end: 'top 30%', scrub: 1 } });
  }

  /* flödesbilden ritas i takt med skrollningen (pulserna går sedan längs linjerna) */
  D.querySelectorAll('.diagram svg').forEach(function (svg) {
    var g = svg.querySelector('g[stroke="#14506E"]'); if (!g) return;
    var ps = [].filter.call(g.querySelectorAll('path'), function (p) { return !p.classList.contains('puls') && p.getTotalLength; });
    ps.forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    gsap.to(ps, { strokeDashoffset: 0, ease: 'none', stagger: .05, scrollTrigger: { trigger: svg, start: 'top 85%', end: 'center 50%', scrub: 1 } });
  });

  /* listor och frågor kommer in i läsordning */
  ['.two > div', '.slipper li', '.faq details'].forEach(function (sel) {
    var els = D.querySelectorAll(sel); if (!els.length) return;
    els.forEach(function (e) { var p = e.closest('.in'); if (p) visa(p); });
    gsap.set(els, { opacity: 0, y: 26 });
    ScrollTrigger.batch(els, { start: 'top 90%', once: true, onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: .9, stagger: .08, ease: 'power3.out', overwrite: true }); } });
  });
})();
