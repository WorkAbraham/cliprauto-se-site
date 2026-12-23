/* Rörelse för den nya identiteten (förhandsvisning 21 dec). Ingen skrollyssnare: IntersectionObserver + CSS.
   Rubriker tonar fram ord för ord, block glider upp, fotot öppnas och lutar efter musen, panelen visar medarbetaren i arbete.
   Ber besökaren om mindre rörelse händer ingenting och allt syns direkt. */
(function () {
  var d = document.documentElement;
  // toppraden blir frostad när hjälten börjar lämna bilden
  var top = document.querySelector('header.top');
  if (top && 'IntersectionObserver' in window) { var vakt = document.createElement('div'); vakt.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none'; document.body.prepend(vakt);
    new IntersectionObserver(function (e) { top.classList.toggle('fast', !e[0].isIntersecting); }).observe(vakt); }

  if (!('IntersectionObserver' in window)) return;
  var prov = /[?&]rorelse=1/.test(location.search);   // bara för förhandsvisningen: visa rörelsen även när datorn bett om mindre rörelse
  if (!prov && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  return;   // version 7 (ägaren 21/12: för rörigt): ingen rörelse på sidan utöver telefonfilmen
  d.classList.add('rr');

  function delaOrd(el) {   // ord för ord, text och länkar behålls
    var i = 0;
    [].slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(w)); return; }
        var o = document.createElement('span'), oi = document.createElement('span');
        o.className = 'o'; oi.className = 'oi'; oi.textContent = w; oi.style.setProperty('--i', i++);
        o.appendChild(oi); f.appendChild(o);
      });
      n.parentNode.replaceChild(f, n);
    });
  }
  document.querySelectorAll('.hero h1, main h2').forEach(delaOrd);

  var upp = '.hero .vem,.hero .ing,.hero .prisrad,.hero .btn,.hero .not,#samtal .val,.fri-text .problem li,.grupp,#hittas .lede,#hittas .kort,#hittas .ej,#hittas .rad,.mg .not,.faq details,#kontakt .lede,#kontakt .fm,#kontakt .not';
  document.querySelectorAll(upp).forEach(function (el) {
    el.classList.add('upp');
    var syskon = [].slice.call(el.parentNode.children).filter(function (s) { return s.matches(upp); });
    el.style.setProperty('--d', Math.min(syskon.indexOf(el), 6) * 70 + 'ms');
  });

  // tagline: orden i "Först behöver kunden hitta dig ..." tänds ett i taget när de passerar en linje på skärmen
  var tag = document.querySelector('#hittas h2');
  if (tag) { tag.classList.add('tagline');
    var tio = new IntersectionObserver(function (e) { e.forEach(function (x) { x.target.classList.toggle('pa', x.boundingClientRect.top < innerHeight * 0.62); }); }, { rootMargin: '0px 0px -38% 0px', threshold: [0, 1] });
    tag.querySelectorAll('.oi').forEach(function (w) { tio.observe(w); }); }
  // flödesbilden ritas fram linje för linje
  document.querySelectorAll('.diagram path').forEach(function (p, i) { p.setAttribute('pathLength', '1'); p.style.setProperty('--i', i); });
  var bevaka = '.diagram, .hero h1, main h2, .upp, .foto, .agent, .fri-text .problem, .fri-text .problem li, .mejl';
  var io = new IntersectionObserver(function (e) {
    e.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('syns'); io.unobserve(x.target); if (x.target.classList.contains('agent')) spela(x.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  document.querySelectorAll(bevaka).forEach(function (el) { io.observe(el); });

  // panelen: kunden skriver, medarbetaren tänker, svarar och mejlar förfrågan; går om i lugn takt
  function spela(a) {
    var steg = [[1, 900], [2, 1700], [3, 1500], [4, 4200], [0, 700]], i = 0;
    a.dataset.steg = 0;
    (function nasta() {
      if (document.hidden) { setTimeout(nasta, 800); return; }
      a.dataset.steg = steg[i][0]; setTimeout(nasta, steg[i][1]); i = (i + 1) % steg.length;
    })();
  }


  // korten i "hitta dig" lutar lätt mot muspekaren (bara mus)
  if (matchMedia('(pointer:fine)').matches) document.querySelectorAll('#hittas .kort').forEach(function (el) {
    var raf = 0;
    el.addEventListener('pointermove', function (ev) { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; var r = el.getBoundingClientRect();
      var x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5;
      el.style.setProperty('--ry', (x * 4).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * 4).toFixed(2) + 'deg'); el.classList.add('pa'); }); });
    el.addEventListener('pointerleave', function () { el.classList.remove('pa'); });
  });
})();

/* VERSION 6: telefonfilmen, berättelsen och paketen i diagrammet */
(function () {
  var rorelse = /[?&]rorelse=1/.test(location.search) || !matchMedia('(prefers-reduced-motion: reduce)').matches;
  // telefonen i hjälten: filmen startar när den syns, stannar när den inte syns
  var tf = document.querySelector('.tel-film');
  // ägaren 21 dec: aldrig en tom vit skärm – filmen visar alltid ett pågående samtal (12–44 s), aldrig de tomma första sekunderna
  if (tf) { var START = 12; tf.addEventListener('loadedmetadata', function () { if (tf.currentTime < START) tf.currentTime = START; });
    tf.addEventListener('timeupdate', function () { if (tf.currentTime < START) tf.currentTime = START; }); }
  if (tf && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting && rorelse) { var p = tf.play(); if (p) p.catch(function () {}); } else tf.pause();
    }, { threshold: .2 }).observe(tf);
  }
  // telefonen lutar mot pekaren (bara mus)
  var ram = document.querySelector('.tel-ram'), hero = document.querySelector('.hero');
  if (false) {   // version 7: telefonen lutar inte längre
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      ram.style.setProperty('--ry', (-10 + x * 16).toFixed(1) + 'deg'); ram.style.setProperty('--rx', (4 - y * 10).toFixed(1) + 'deg');
    });
    hero.addEventListener('pointerleave', function () { ram.style.removeProperty('--ry'); ram.style.removeProperty('--rx'); });
  }
  // berättelsen: det steg som står mitt i bilden styr bild och händelse (innehåll, gäller alltid)
  var steg = [].slice.call(document.querySelectorAll('.skede li')),
      bild = [].slice.call(document.querySelectorAll('.ram img')),
      hand = [].slice.call(document.querySelectorAll('.hand p'));
  function visa(i) { [steg, bild, hand].forEach(function (l) { l.forEach(function (el, j) { el.classList.toggle('on', j === i); }); }); }
  if (steg.length && 'IntersectionObserver' in window) {
    bild.forEach(function (im) { im.loading = 'eager'; });
    var io = new IntersectionObserver(function (e) { e.forEach(function (x) { if (x.isIntersecting) visa(steg.indexOf(x.target)); }); },
      { rootMargin: '-45% 0px -45% 0px' });
    steg.forEach(function (li) { io.observe(li); });
  }
  // diagrammet: ett paket per linje som flyter mot hemsidan, medarbetaren och mejlen
  var svg = document.querySelector('.diagram svg');
  if (false) {   // version 7: inga paket i diagrammet
    [].slice.call(svg.querySelectorAll('g[stroke] path')).filter(function (p) { return /C|H/.test(p.getAttribute('d')); })
      .forEach(function (p, i) {
        var k = p.cloneNode(); k.setAttribute('class', 'puls'); k.setAttribute('pathLength', '1'); k.style.setProperty('--i', i);
        p.parentNode.appendChild(k);
      });
  }
})();
