/* CliprAuto startsida (v4, ägaren 21 dec: "Godkänt. Sätt live"). Ingen skrollyssnare: allt går via IntersectionObserver och CSS. */
(function () {
  var D = document, EN = D.documentElement.lang === 'en', MINDRE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  D.documentElement.classList.add('js');
  var IO = 'IntersectionObserver' in window;

  /* toppraden får en linje när man skrollat; varje del glider fram en gång */
  var top = D.querySelector('.top');
  if (IO) {
    var vakt = D.createElement('div'); vakt.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none'; D.body.prepend(vakt);
    new IntersectionObserver(function (e) { if (top) top.classList.toggle('fast', !e[0].isIntersecting); }).observe(vakt);
    var io = new IntersectionObserver(function (e) { e.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('syns'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -10% 0px' });
    D.querySelectorAll('.in').forEach(function (e) { io.observe(e); });
  } else D.querySelectorAll('.in').forEach(function (e) { e.classList.add('syns'); });

  /* samtalsfilmen börjar där samtalet syns (aldrig en tom chatt), även efter flikbyte och varje varv */
  function fran8(f) {
    function hopp() { if (f.duration > 10 && f.currentTime < 7.5 && !f.seeking) { try { f.currentTime = 8; } catch (e) {} } }
    f.addEventListener('loadedmetadata', hopp); f.addEventListener('timeupdate', hopp); f.addEventListener('play', hopp);
  }

  /* toppen: förfrågan landar när kunden har sagt orten i samtalet (samma tjänst och ort som i filmen) */
  var film = D.getElementById('film'), n = D.querySelector('.notis');
  var DATA = EN
    ? { floor: ['Floor refinishing', 'Where: 78701', 9], joiner: ['Deck building', 'Where: 78664', 12], roof: ['Roof replacement', 'Where: 78701', 14] }
    : { golv: ['Parkettslipning', 'Ort: Knivsta', 11], snickare: ['Altanbygge', 'Ort: Uppsala', 13], tak: ['Takläggning', 'Ort: Knivsta', 12] };
  var yrke = EN ? 'floor' : 'golv';
  if (film) {
    fran8(film);
    if (n) {
      var t = n.querySelector('.n-titel'), o = n.querySelector('.n-ort');
      D.querySelectorAll('[data-film]').forEach(function (b) { b.addEventListener('change', function () { if (!DATA[b.dataset.film]) return; yrke = b.dataset.film; n.classList.remove('syns'); t.textContent = DATA[yrke][0]; o.textContent = DATA[yrke][1]; }); });
      film.addEventListener('timeupdate', function () { var d = DATA[yrke]; if (d) n.classList.toggle('syns', film.currentTime > d[2]); });
    }
  }

  /* dygnet: vilket steg som är i bild styr scenen (klocka, ljus, telefon); filmen spelar bara när scenen syns */
  var b = D.querySelector('.berattelse');
  if (b && IO) {
    b.querySelectorAll('.steg-mark').forEach(function (m) {
      new IntersectionObserver(function (e) { if (e[0].isIntersecting) b.dataset.steg = m.dataset.s; }, { rootMargin: '-45% 0px -45% 0px' }).observe(m);
    });
    var sf = b.querySelector('.fs-film');
    if (sf) {
      fran8(sf);
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { sf.preload = 'auto'; var p = sf.play(); if (p) p.catch(function () {}); } else sf.pause();
      }).observe(b.querySelector('.fri-scen'));
    }
  }

  /* flödesbilden: en ljuspuls går längs varje linje, från sökningen till mejlen */
  if (!MINDRE) D.querySelectorAll('.diagram svg').forEach(function (svg) {
    var g = svg.querySelector('g[stroke="#14506E"]'); if (!g) return;
    [].slice.call(g.querySelectorAll('path')).forEach(function (p, i) {
      var L = p.getTotalLength ? p.getTotalLength() : 0; if (L < 24) return;
      var c = p.cloneNode(); c.setAttribute('class', 'puls'); c.style.setProperty('--L', L + 24);
      c.style.strokeDasharray = '22 ' + (L + 60); c.style.animationDelay = (/C/.test(p.getAttribute('d')) ? i * 0.35 : 1.6 + i * 0.2) + 's';
      g.appendChild(c);
    });
  });

  /* ingressen tänds ord för ord när man skrollar (CSS sköter tändningen) */
  var ing = D.querySelector('.intro .ing');
  if (ing) {
    var txt = ing.textContent, i = 0;
    ing.innerHTML = txt.split(/(\s+)/).map(function (w) { return /^\s+$/.test(w) ? w : '<span class="ord" style="--i:' + (i++) + '">' + w + '</span>'; }).join('');
  }

  /* vår egen chattknapp göms när formuläret är i bild, så att den aldrig täcker knappen */
  var k = D.getElementById('kontakt');
  if (k && IO) new IntersectionObserver(function (e) { D.documentElement.classList.toggle('formular-syns', e[0].isIntersecting); }, { threshold: .15 }).observe(k);
})();
