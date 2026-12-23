/* CliprAuto – sidans rörelse (förhandsvisning 23 dec, version 2): klockan som följer rullningen,
   glasskivorna som reser sig, brevet som lutar efter pekaren, chatten mot vår egen digitala medarbetare. */
(function () {
  'use strict';
  var stilla = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(function () { document.documentElement.classList.add('laddad'); });

  var dygn = document.getElementById('dygn'), tim = document.getElementById('tim'), min = document.getElementById('min');
  var stunder = dygn ? dygn.querySelectorAll('.stunder li') : [];
  var topp = document.querySelector('.topp'), skivor = document.querySelectorAll('.tjanst');
  function tva(n) { return (n < 10 ? '0' : '') + n; }
  function mjuk(a, b, t) { t = Math.min(Math.max((t - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); }
  var vantar = false;
  function rull() {
    vantar = false;
    var y = window.scrollY, vh = window.innerHeight, i;
    if (topp) topp.classList.toggle('tat', y > 40);
    if (dygn) {
      var r = dygn.getBoundingClientRect(), q = Math.min(Math.max(-r.top / Math.max(r.height - vh, 1), 0), 1);
      var m = 850 + 450 * mjuk(0.14, 0.46, q) + 555 * mjuk(0.54, 0.86, q);
      m = Math.round(m / 5) * 5;
      tim.textContent = tva(Math.floor(m / 60) % 24); min.textContent = tva(m % 60);
      var nu = q < 0.3 ? 0 : q < 0.7 ? 1 : 2;
      for (i = 0; i < stunder.length; i++) stunder[i].classList.toggle('pa', i === nu);
    }
    /* skivorna ligger bakåtlutade längre in i rummet och reser sig när de kommer upp i bild */
    if (!stilla && window.innerWidth >= 820) for (i = 0; i < skivor.length; i++) {
      var ft = skivor[i].parentNode.getBoundingClientRect().top + skivor[i].offsetTop;   /* läget utan lutning, annars låser lutningen sig själv */
      if (ft + skivor[i].offsetHeight < -200 || ft > vh + 600) continue;
      var in_ = 1 - mjuk(vh * 0.5, vh * 1.1, ft);
      skivor[i].style.setProperty('--luta', ((1 - in_) * 20).toFixed(2) + 'deg');
      skivor[i].style.setProperty('--bak', (-(1 - in_) * 160).toFixed(1) + 'px');
      skivor[i].style.opacity = (0.45 + 0.55 * in_).toFixed(3);
    }
  }
  function be() { if (!vantar) { vantar = true; requestAnimationFrame(rull); } }
  window.addEventListener('scroll', be, { passive: true });
  window.addEventListener('resize', be);
  rull();

  /* Brevet lutar efter pekaren */
  var rum = document.getElementById('scenrum'), brev = document.getElementById('brev');
  if (rum && brev && !stilla && window.matchMedia('(hover:hover)').matches) {
    rum.addEventListener('pointermove', function (e) {
      var r = rum.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      brev.style.setProperty('--lx', (-y * 14).toFixed(2) + 'deg');
      brev.style.setProperty('--ly', (x * 18 - 8).toFixed(2) + 'deg');
    });
    rum.addEventListener('pointerleave', function () { brev.style.removeProperty('--lx'); brev.style.removeProperty('--ly'); });
  }

  /* Chatten: samma mellanserver som chatten på cliprauto.com. Ingen hemlighet i sidan, inga kakor. */
  var API = 'https://cliprauto-mottagning.mottagning.workers.dev/chat/api/clipr';
  var logg = document.getElementById('logg'), cf = document.getElementById('chattform'), cin = document.getElementById('chattin');
  if (logg && cf) {
    var cid = null, upptagen = false;
    try { cid = sessionStorage.getItem('clip_chat_fv'); } catch (e) {}
    var rad = function (t, k) { var p = document.createElement('p'); p.className = k; p.textContent = t; logg.appendChild(p); logg.scrollTop = logg.scrollHeight; return p; };
    var val = function (lista) {
      var d = document.createElement('div'); d.className = 'chips';
      lista.slice(0, 4).forEach(function (v) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = v;
        b.addEventListener('click', function () { if (v === 'Annat') { d.remove(); cin.focus(); } else skicka(v); });
        d.appendChild(b);
      });
      logg.appendChild(d); logg.scrollTop = logg.scrollHeight;
    };
    var skicka = function (t) {
      if (!t || upptagen) return; upptagen = true;
      Array.prototype.forEach.call(logg.querySelectorAll('.chips'), function (c) { c.remove(); });
      rad(t, 'u'); var w = rad('Skriver…', 'a skriver');
      fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: t, conversation_id: cid, lang: 'sv' }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j || {} }; }); })
        .then(function (x) {
          w.remove();
          if (!x.ok && x.j.error === 'not_allowed') { rad('Förhandsvisning: medarbetaren svarar bara från cliprauto.com. Här visas rutan utan svar.', 'n'); return; }
          if (!x.ok) { rad((x.j.error === 'tak' || x.j.error === 'resting') ? 'Mejla oss gärna på info@cliprauto.com.' : 'Något gick fel. Försök igen eller mejla info@cliprauto.com.', 'n'); return; }
          if (x.j.conversation_id) { cid = x.j.conversation_id; try { sessionStorage.setItem('clip_chat_fv', cid); } catch (e) {} }
          if (x.j.reply) rad(x.j.reply, 'a');
          if (x.j.val && x.j.val.length) val(x.j.val);
          if (x.j.handed_off) rad('Vi hör av oss så snart vi kan.', 'n');
        })
        .catch(function () { w.remove(); rad(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'Förhandsvisning: medarbetaren svarar bara från cliprauto.com. Här visas rutan utan svar.' : 'Jag når inte den digitala medarbetaren just nu. Mejla gärna info@cliprauto.com.', 'n'); })
        .then(function () { upptagen = false; });
    };
    rad('Hej! Jag är den digitala medarbetaren hos CliprAuto. Fråga mig hur det fungerar, eller berätta om ditt företag så tar jag emot din förfrågan.', 'a');
    val(['Hur fungerar det?', 'Vad kostar det?']);
    cf.addEventListener('submit', function (e) { e.preventDefault(); var t = cin.value.trim(); if (!t) return; cin.value = ''; skicka(t); });
  }

  /* Formuläret: förfrågan om genomgång går till vår egen mottagare, som mejlar den till info@cliprauto.com (ägaren 23 dec).
     Mottagaren tar bara emot från cliprauto.com, så i förhandsvisningen skickas inget. */
  var form = document.getElementById('form'), svar = document.getElementById('formsvar');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var h = form.hemsida.value.trim(), p = form.epost.value.trim();
    if (!h) { svar.textContent = 'Skriv adressen till er hemsida.'; form.hemsida.focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p)) { svar.textContent = 'Skriv en mejladress vi kan skicka genomgången till.'; form.epost.focus(); return; }
    var knapp = form.querySelector('button'), fv = 'Förhandsvisning: formuläret skickar bara från cliprauto.com. Inget skickades.';
    knapp.disabled = true; svar.textContent = 'Skickar…';
    fetch('https://cliprauto-intresse.mottagning.workers.dev/api/intresse', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ site: h, email: p, typ: 'genomgang', lang: 'sv', website: form.website.value }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (x.s === 200 && x.j.ok) { form.reset(); svar.textContent = 'Tack. Vi går igenom ert företag och skickar genomgången till ' + p + '.'; }
        else if (x.s === 403) svar.textContent = fv;
        else if (x.s === 400) svar.textContent = 'Kontrollera adressen till hemsidan och mejladressen.';
        else if (x.s === 429) svar.textContent = 'Det har kommit många förfrågningar i dag. Mejla oss gärna på info@cliprauto.com.';
        else svar.textContent = 'Något gick fel. Mejla oss gärna på info@cliprauto.com.';
      })
      .catch(function () { svar.textContent = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? fv : 'Något gick fel. Mejla oss gärna på info@cliprauto.com.'; })
      .then(function () { knapp.disabled = false; });
  });
})();
