/* CliprAuto – scenen bakom startsidan (förhandsvisning 23 dec, version 2).
   Ett rum med loggans öppna ring i glas och metall. Riktiga kundfrågor kommer in
   huller om buller från vänster, går genom ringen och lämnar den som färdiga
   förfrågningar i raka rader. Ren WebGL2, inga bibliotek. */
(function () {
  'use strict';
  var duk = document.getElementById('scen');
  if (!duk) return;
  var gl = duk.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]bild=1/.test(location.search) });
  if (!gl) { document.documentElement.classList.add('ingen-scen'); return; }
  var stilla = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var smal = function () { return window.innerWidth < 820; };

  /* ---------- matriser ---------- */
  function persp(fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
    return o;
  }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function kors(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function pkt(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function kamera(e, m) {
    var z = norm([e[0] - m[0], e[1] - m[1], e[2] - m[2]]), x = norm(kors([0, 1, 0], z)), y = kors(z, x);
    return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -pkt(x, e), -pkt(y, e), -pkt(z, e), 1]), h: x, upp: y, fram: [-z[0], -z[1], -z[2]] };
  }
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }

  /* ---------- shaders ---------- */
  function prog(vs, fs) {
    function s(t, k) {
      var o = gl.createShader(t); gl.shaderSource(o, k); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      return o;
    }
    var p = gl.createProgram();
    gl.attachShader(p, s(gl.VERTEX_SHADER, vs)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; return { p: p, u: function (n) { return n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)); } };
  }
  var H = '#version 300 es\nprecision highp float;\n';
  /* studion som speglas i ringen: mjuk ljuslåda uppifrån, varm list från sidan där frågorna kommer in, sval list från sidan där svaren går ut */
  var OMG = 'uniform vec3 uTopp,uBotten,uVarm;uniform float uLjus;' +
    'vec3 omg(vec3 r){float y=r.y;vec3 c=mix(uBotten*1.3,uTopp*1.1,smoothstep(-1.,1.,y));' +
    'c+=vec3(1.,.97,.93)*smoothstep(.5,.92,y)*2.4*uLjus;' +
    'c+=uVarm*pow(max(dot(r,normalize(vec3(-.85,.15,.5))),0.),22.)*3.2;' +
    'c+=vec3(.72,.9,1.)*pow(max(dot(r,normalize(vec3(.9,.1,.42))),0.),36.)*3.6;' +
    'c+=vec3(.55,.78,.9)*smoothstep(.05,0.,abs(y+.18))*.55;' +
    'c+=vec3(.9,.95,1.)*smoothstep(.985,1.,abs(r.z))*1.2;return c;}' +
    'vec3 ton(vec3 c){return 1.-exp(-c*1.15);}';

  var pBak, pRing, pDamm, pSkylt;
  try {
    pBak = prog(H + 'out vec2 v;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));v=p;gl_Position=vec4(p*2.-1.,0.,1.);}',
      H + 'in vec2 v;out vec4 o;uniform vec3 uTopp,uBotten,uSken;uniform vec2 uSkenPos;uniform float uAsp,uTid;' +
      'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
      'void main(){vec3 c=mix(uBotten,uTopp,smoothstep(0.,1.,v.y));' +
      'vec2 d=(v-uSkenPos)*vec2(uAsp,1.);c+=uSken*exp(-dot(d,d)*2.6);' +
      'vec2 q=v-.5;c*=1.-dot(q,q)*.6;c+=(h(gl_FragCoord.xy+uTid)-.5)/255.*2.;o=vec4(c,1.);}');

    pRing = prog(H + 'layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNor;uniform mat4 uVP;uniform float uRot,uLut;uniform vec2 uFlytt;out vec3 vN,vP;' +
      'vec3 r(vec3 p){float c=cos(uRot),s=sin(uRot);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);c=cos(uLut);s=sin(uLut);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}' +
      'void main(){vP=r(aPos);vN=r(aNor);gl_Position=uVP*vec4(vP,1.);gl_Position.xy+=uFlytt*gl_Position.w;}',
      H + 'in vec3 vN,vP;out vec4 o;uniform vec3 uOga;uniform float uGlas;' + OMG +
      'void main(){vec3 N=normalize(vN),V=normalize(uOga-vP);if(!gl_FrontFacing)N=-N;' +
      'float fr=pow(1.-max(dot(N,V),0.),uGlas>.5?2.2:4.);vec3 sp=omg(reflect(-V,N));' +
      'if(uGlas>.5){vec3 c=ton(sp*(.07+.95*fr))+vec3(.078,.314,.431)*.10;float a=clamp(.05+fr*.8,0.,1.);o=vec4(c*(.3+.7*a),a*.5);}' +
      'else{vec3 F=mix(vec3(.62,.74,.8),vec3(1.),fr);o=vec4(ton(sp*F*1.25),1.);}}');

    pDamm = prog(H + 'layout(location=0)in vec4 aFro;uniform mat4 uVP;uniform float uTid,uPx,uFokus;uniform vec2 uFlytt;out float vX,vA;' +
      'void main(){float t=fract(aFro.x+uTid*.012*(.5+aFro.y));float x=mix(-9.,9.,t);' +
      'float vin=aFro.z*6.2832+uTid*.05*(aFro.y-.5);float rad=.6+4.2*aFro.w;' +
      'vec4 p=uVP*vec4(x,cos(vin)*rad*.7,sin(vin)*rad,1.);p.xy+=uFlytt*p.w;gl_Position=p;' +
      'float osk=abs(p.w-uFokus);gl_PointSize=uPx*(.5+aFro.y)*(1.+osk*.5)/p.w;' +
      'vA=smoothstep(0.,.1,t)*smoothstep(1.,.9,t)/(1.+osk*osk*.6);vX=x;}',
      H + 'in float vX,vA;out vec4 o;uniform vec3 uVarm,uSval;uniform float uStyrka;' +
      'void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.05,length(d));' +
      'o=vec4(mix(uVarm,uSval,smoothstep(-.6,1.2,vX))*a*vA*uStyrka,1.);}');

    /* skyltarna: en fyrkant per fråga eller förfrågan, vänd mot kameran */
    pSkylt = prog(H + 'layout(location=0)in vec3 iPos;layout(location=1)in vec4 iMatt;layout(location=2)in vec4 iUv;layout(location=3)in float iOsk;' +
      'uniform mat4 uVP;uniform vec3 uH,uUpp;uniform vec2 uFlytt;out vec2 vUv;out float vA,vOsk;' +
      'void main(){vec2 k=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));vec2 l=(k-.5)*iMatt.xy;float c=cos(iMatt.z),s=sin(iMatt.z);l=vec2(l.x*c-l.y*s,l.x*s+l.y*c);' +
      'vec4 p=uVP*vec4(iPos+uH*l.x+uUpp*l.y,1.);p.xy+=uFlytt*p.w;gl_Position=p;vUv=mix(iUv.xy,iUv.zw,vec2(k.x,1.-k.y));vA=iMatt.w;vOsk=iOsk;}',
      H + 'in vec2 vUv;in float vA,vOsk;out vec4 o;uniform sampler2D uAtlas;void main(){o=texture(uAtlas,vUv,vOsk)*vA;}');
  } catch (fel) { if (window.console) console.error(fel); document.documentElement.classList.add('ingen-scen'); return; }

  /* ---------- ringar ---------- */
  function buf(d, plats, n, inst) {
    var bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(plats); gl.vertexAttribPointer(plats, n, gl.FLOAT, false, 0, 0);
    if (inst) gl.vertexAttribDivisor(plats, 1);
    return bb;
  }
  function ring(R, r0, andel, NU, NV) {
    var pos = [], nor = [], idx = [], bage = Math.PI * 2 * andel, u0 = Math.PI * 2 * (1 - andel) / 2, hel = andel >= 1, i, j;
    for (i = 0; i <= NU; i++) {
      var fu = i / NU, u = u0 + fu * bage, k = Math.min(fu, 1 - fu) * bage * R / r0;
      var rr = hel ? r0 : r0 * (k < 1 ? Math.sqrt(Math.max(1 - (1 - k) * (1 - k), 0)) : 1);
      var cy = Math.cos(u), cz = Math.sin(u);
      for (j = 0; j <= NV; j++) {
        var w = j / NV * Math.PI * 2, cw = Math.cos(w), sw = Math.sin(w);
        pos.push(sw * rr, (R + cw * rr) * cy, (R + cw * rr) * cz); nor.push(sw, cw * cy, cw * cz);
      }
    }
    for (i = 0; i < NU; i++) for (j = 0; j < NV; j++) { var a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    buf(new Float32Array(pos), 0, 3); buf(new Float32Array(nor), 1, 3);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vao: vao, n: idx.length };
  }
  var RR = 1.55;
  var rGlas = ring(RR, 0.15, 0.84, 240, 26);     /* loggans öppna C, i glas */
  var rKarna = ring(RR, 0.042, 0.84, 240, 14);   /* metalltråden inuti glaset */
  var rYttre = ring(1.9, 0.016, 1, 240, 10);    /* tunn metallring runt om, lutad */
  var rYttre2 = ring(2.07, 0.012, 1, 240, 8);

  /* ---------- damm ---------- */
  var z = 20261223;
  function slump() { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }
  var ANTD = smal() ? 500 : 1100, fro = new Float32Array(ANTD * 4), i;
  for (i = 0; i < ANTD * 4; i++) fro[i] = slump();
  var vaoD = gl.createVertexArray(); gl.bindVertexArray(vaoD); buf(fro, 0, 4);
  var vaoB = gl.createVertexArray();

  /* ---------- skyltarnas texter ---------- */
  var FRAGOR = ['Vad kostar det att slipa parkett?', 'Har ni tid i mars?', 'Gör ni jobb i Knivsta?', 'Kan ni komma och titta?', 'Vad ingår i priset?', 'Har ni öppet på lördag?',
    'Hur bokar jag en tid?', 'Lagar ni AC på bilen?', 'Tar ni emot nya kunder?', 'Hur lång väntetid har ni?', 'Kan jag få en offert?', 'Flyttstädar ni villor?'];
  var KLARA = [['Parkettslipning', 'Knivsta', 'mars'], ['Altanbygge', 'Uppsala', 'våren'], ['Flyttstädning', 'Västerås', '28 februari'],
    ['AC-service', 'Kalmar', 'nästa vecka'], ['Klippning', 'Lund', 'lördag'], ['Takbyte', 'Gävle', 'sommaren']];
  var CW = 640, CH = 112, GAP = 24, AW = 2048, AH = 1024, rutor = [], atlas = null;
  function rund(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function byggAtlas() {
    var k = document.createElement('canvas'); k.width = AW; k.height = AH; var c = k.getContext('2d'), n = 0;
    var typ = '"Familjen Grotesk",system-ui,sans-serif';
    function plats() { var kol = n % 3, rad = (n / 3) | 0; n++; return [GAP + kol * (CW + GAP), GAP + rad * (CH + GAP)]; }
    rutor = [];
    FRAGOR.forEach(function (t) {
      var p = plats(); c.font = '500 40px ' + typ; var w = Math.min(Math.ceil(c.measureText(t).width) + 84, CW);
      rund(c, p[0] + 2, p[1] + 2, w - 4, CH - 4, 54); c.fillStyle = 'rgba(5,28,40,.78)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(240,181,106,.95)'; c.stroke();
      c.fillStyle = '#F3F8FA'; c.textBaseline = 'middle'; c.fillText(t, p[0] + 42, p[1] + CH / 2 + 2);
      rutor.push({ uv: [p[0] / AW, p[1] / AH, (p[0] + w) / AW, (p[1] + CH) / AH], b: w / CW });
    });
    KLARA.forEach(function (t) {
      var p = plats(); rund(c, p[0], p[1], CW, CH, 24); c.fillStyle = '#F2F7F9'; c.fill();
      c.textBaseline = 'alphabetic';
      [['Jobb', 30], ['Ort', 318], ['När', 478]].forEach(function (e, j) {
        c.font = '500 21px ' + typ; c.fillStyle = 'rgba(10,34,48,.6)'; c.fillText(e[0], p[0] + e[1], p[1] + 40);
        c.font = '600 31px ' + typ; c.fillStyle = '#0A2230'; c.fillText(t[j], p[0] + e[1], p[1] + 82);
      });
      c.fillStyle = 'rgba(10,34,48,.12)'; c.fillRect(p[0] + 296, p[1] + 22, 2, CH - 44); c.fillRect(p[0] + 456, p[1] + 22, 2, CH - 44);
      rutor.push({ uv: [p[0] / AW, p[1] / AH, (p[0] + CW) / AW, (p[1] + CH) / AH], b: 1 });
    });
    if (!atlas) atlas = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (stilla && window.__scenRita) requestAnimationFrame(window.__scenRita);
  }
  byggAtlas();
  if (document.fonts && document.fonts.load) document.fonts.load('600 31px "Familjen Grotesk"').then(function () { return document.fonts.load('500 40px "Familjen Grotesk"'); }).then(byggAtlas, function () {});

  /* frågorna (in) och förfrågningarna (ut) */
  var NQ = smal() ? 10 : 17, RADER = 3, PER = 3, skyltar = [];
  for (i = 0; i < NQ; i++) skyltar.push({ in_: true, fas: (i + slump() * 0.6) / NQ, a: slump(), b: slump(), c: slump(), d: slump(), ruta: i % FRAGOR.length });
  for (i = 0; i < RADER * PER; i++) skyltar.push({ in_: false, rad: i % RADER, fas: (((i / RADER) | 0) + (i % RADER) * 0.37) / PER, ruta: FRAGOR.length + (i * 5 + 1) % KLARA.length });
  var SL = 13, inst = new Float32Array(skyltar.length * SL);
  var vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS);
  var bS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bS); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  [[0, 3, 0], [1, 4, 3], [2, 4, 7], [3, 1, 11]].forEach(function (e) {
    gl.enableVertexAttribArray(e[0]); gl.vertexAttribPointer(e[0], e[1], gl.FLOAT, false, SL * 4, e[2] * 4); gl.vertexAttribDivisor(e[0], 1);
  });
  function mjuk(a, b, x) { x = Math.min(Math.max((x - a) / (b - a), 0), 1); return x * x * (3 - 2 * x); }

  /* ---------- lägen som rullningen rör sig mellan ---------- */
  function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
  var N1 = hex('#020D14'), N2 = hex('#082838'), N3 = hex('#0C3A52');
  var LAGEN = {
    start: { oga: [3.1, 1.1, 7.9], flytt: [0.4, 0.02], topp: N1, botten: N2, sken: N3, skenPos: [0.72, 0.5], ljus: 0.85, styrka: 1, skylt: 1 },
    dag: { oga: [2.0, 0.6, 8.2], flytt: [0.37, 0], topp: hex('#0A3A52'), botten: hex('#17566F'), sken: hex('#1F6A86'), skenPos: [0.7, 0.62], ljus: 1.3, styrka: 1, skylt: 1 },
    kvall: { oga: [3.4, 1.0, 7.5], flytt: [0.37, 0], topp: hex('#01070B'), botten: hex('#041721'), sken: hex('#082636'), skenPos: [0.7, 0.5], ljus: 0.4, styrka: 1, skylt: 1 },
    morgon: { oga: [4.8, 0.4, 6.9], flytt: [0.37, 0], topp: hex('#092636'), botten: hex('#33505F'), sken: hex('#A86E45'), skenPos: [0.7, 0.14], ljus: 1.05, styrka: 1, skylt: 1 },
    prova: { oga: [-3.6, 2.6, 10.5], flytt: [-0.34, 0.06], topp: N1, botten: N2, sken: N3, skenPos: [0.3, 0.5], ljus: 0.7, styrka: 0.9, skylt: 0.22 },
    rum: { oga: [-6.2, 0.9, 8.2], flytt: [0.52, 0.0], topp: hex('#01090E'), botten: hex('#062230'), sken: hex('#0A3044'), skenPos: [0.78, 0.5], ljus: 0.65, styrka: 0.85, skylt: 0.14 },
    rum2: { oga: [-2.4, -1.4, 9.4], flytt: [-0.5, 0.0], topp: hex('#01090E'), botten: hex('#062230'), sken: hex('#0A3044'), skenPos: [0.24, 0.5], ljus: 0.65, styrka: 0.85, skylt: 0.14 },
    brev: { oga: [4.6, 1.8, 8.6], flytt: [-0.42, 0.04], topp: N1, botten: N2, sken: N3, skenPos: [0.3, 0.5], ljus: 0.8, styrka: 0.9, skylt: 0.28 },
    lugn: { oga: [2.2, 3.4, 11.5], flytt: [0.5, 0.1], topp: hex('#01090E'), botten: hex('#062230'), sken: hex('#0A3044'), skenPos: [0.75, 0.5], ljus: 0.6, styrka: 0.6, skylt: 0.18 },
    slut: { oga: [7.6, 0.5, 2.4], flytt: [0.46, 0], topp: N1, botten: N2, sken: N3, skenPos: [0.74, 0.5], ljus: 0.9, styrka: 1, skylt: 0.6 }
  };
  var ankare = [];
  function matAnkare() {
    var vh = window.innerHeight, topp = function (el) { return el.getBoundingClientRect().top + window.scrollY; };
    ankare = [{ y: 0, l: LAGEN.start }];
    Array.prototype.forEach.call(document.querySelectorAll('[data-lage]'), function (el) {
      var t = topp(el), namn = el.getAttribute('data-lage').split(' ');
      if (namn[0] === 'dygn') {
        var langd = Math.max(el.offsetHeight - vh, 1);
        ankare.push({ y: t + langd * 0.1, l: LAGEN.dag }, { y: t + langd * 0.5, l: LAGEN.kvall }, { y: t + langd * 0.9, l: LAGEN.morgon });
      } else if (namn.length > 1) {
        ankare.push({ y: t - vh * 0.2, l: LAGEN[namn[0]] }, { y: t + el.offsetHeight - vh * 0.8, l: LAGEN[namn[1]] });
      } else ankare.push({ y: t + el.offsetHeight / 2 - vh / 2, l: LAGEN[namn[0]] });
    });
    for (var n = 1; n < ankare.length; n++) if (ankare[n].y <= ankare[n - 1].y) ankare[n].y = ankare[n - 1].y + 1;
  }
  function bl(a, b, t) { return a + (b - a) * t; }
  function lageVid(y) {
    var n = 0;
    while (n < ankare.length - 2 && y > ankare[n + 1].y) n++;
    var A = ankare[n], B = ankare[Math.min(n + 1, ankare.length - 1)];
    var t = B.y > A.y ? Math.min(Math.max((y - A.y) / (B.y - A.y), 0), 1) : 0;
    t = t * t * (3 - 2 * t);
    var o = {};
    for (var key in A.l) o[key] = typeof A.l[key] === 'number' ? bl(A.l[key], B.l[key], t) : A.l[key].map(function (v, k) { return bl(v, B.l[key][k], t); });
    return o;
  }

  /* ---------- storlek, mus, rullning ---------- */
  var W = 0, Hh = 0, dpr = 1;
  function storlek() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(duk.clientWidth * dpr); Hh = Math.round(duk.clientHeight * dpr);
    if (duk.width !== W || duk.height !== Hh) { duk.width = W; duk.height = Hh; }
    matAnkare();
    if (stilla && window.__scenRita) requestAnimationFrame(window.__scenRita);
  }
  var mus = [0, 0], musMjuk = [0, 0], rullMjuk = window.scrollY, forra = 0;
  window.addEventListener('pointermove', function (e) { mus = [e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5]; }, { passive: true });
  window.addEventListener('resize', storlek);
  window.addEventListener('load', storlek);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(storlek);
  storlek();

  var VARM = hex('#F0B56A'), SVAL = hex('#D9E8EE');
  var start = performance.now(), synlig = true;
  document.addEventListener('visibilitychange', function () { synlig = !document.hidden; if (synlig) requestAnimationFrame(rita); });

  function ritaRing(r, VP, oga, L, flytt, rot, lut, glas) {
    gl.bindVertexArray(r.vao);
    gl.uniform1f(pRing.u('uRot'), rot); gl.uniform1f(pRing.u('uLut'), lut); gl.uniform1f(pRing.u('uGlas'), glas);
    gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_SHORT, 0);
  }

  function rita(nu) {
    if (!synlig) return;
    var tid = stilla ? 40 : (nu - start) / 1000 + 40;
    var dt = Math.min((nu - forra) / 1000 || 0.016, 0.1); forra = nu;
    var kR = stilla ? 1 : 1 - Math.exp(-dt * 5.5), kM = 1 - Math.exp(-dt * 3);
    rullMjuk += (window.scrollY - rullMjuk) * kR;
    musMjuk[0] += (mus[0] - musMjuk[0]) * kM; musMjuk[1] += (mus[1] - musMjuk[1]) * kM;
    var L = lageVid(rullMjuk), asp = W / Hh, sm = smal();
    var oga = [L.oga[0] + musMjuk[0] * 0.9, L.oga[1] - musMjuk[1] * 0.6, L.oga[2] * (sm ? 1.5 : 1)];
    var flytt = sm ? [0, 0.4] : L.flytt;
    var kam = kamera(oga, [0, 0, 0]), VP = mul(persp(sm ? 0.75 : 0.6, asp, 0.1, 60), kam.m);
    var fokus = Math.hypot(oga[0], oga[1], oga[2]);

    gl.viewport(0, 0, W, Hh);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(pBak.p); gl.bindVertexArray(vaoB);
    gl.uniform3fv(pBak.u('uTopp'), L.topp); gl.uniform3fv(pBak.u('uBotten'), L.botten); gl.uniform3fv(pBak.u('uSken'), L.sken);
    gl.uniform2fv(pBak.u('uSkenPos'), sm ? [0.5, 0.72] : L.skenPos); gl.uniform1f(pBak.u('uAsp'), asp); gl.uniform1f(pBak.u('uTid'), tid % 10);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    /* metallen: skriver djup */
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(true);
    gl.useProgram(pRing.p);
    gl.uniformMatrix4fv(pRing.u('uVP'), false, VP); gl.uniform2fv(pRing.u('uFlytt'), flytt); gl.uniform3fv(pRing.u('uOga'), oga);
    gl.uniform3fv(pRing.u('uTopp'), L.topp); gl.uniform3fv(pRing.u('uBotten'), L.botten); gl.uniform3fv(pRing.u('uVarm'), VARM); gl.uniform1f(pRing.u('uLjus'), L.ljus);
    var rot = tid * 0.07 + rullMjuk * 0.0005;
    ritaRing(rKarna, VP, oga, L, flytt, rot, 0, 0);
    ritaRing(rYttre, VP, oga, L, flytt, -tid * 0.05, 0.42 + Math.sin(tid * 0.11) * 0.1, 0);
    ritaRing(rYttre2, VP, oga, L, flytt, tid * 0.035 + 1.3, -0.3 + Math.cos(tid * 0.09) * 0.12, 0);

    /* damm */
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pDamm.p); gl.bindVertexArray(vaoD);
    gl.uniformMatrix4fv(pDamm.u('uVP'), false, VP); gl.uniform1f(pDamm.u('uTid'), tid); gl.uniform1f(pDamm.u('uPx'), 15 * dpr * (Hh / dpr / 800));
    gl.uniform1f(pDamm.u('uFokus'), fokus); gl.uniform2fv(pDamm.u('uFlytt'), flytt);
    gl.uniform3fv(pDamm.u('uVarm'), VARM); gl.uniform3fv(pDamm.u('uSval'), SVAL); gl.uniform1f(pDamm.u('uStyrka'), 0.3 * L.styrka);
    gl.drawArrays(gl.POINTS, 0, ANTD);

    /* skyltarna: räknas ut här, sorteras bakifrån och fram */
    var skala = sm ? 1.55 : 1, lista = [], s, n;
    for (n = 0; n < skyltar.length; n++) {
      s = skyltar[n]; var ru = rutor[s.ruta], t = (s.fas + tid * 0.021) % 1, x, y, zz, rull = 0, st, al;
      if (s.in_) {
        x = -6.4 + t * 6.25; var fj = -x / 6.4;
        var vin = s.a * 6.2832 + Math.sin(tid * 0.17 + s.b * 30) * 0.7 * fj, rad = (0.05 + 2.1 * Math.pow(fj, 0.85)) * (0.35 + 0.65 * s.c);
        y = Math.cos(vin) * rad * 0.82 + Math.sin(tid * 0.31 + s.d * 40) * 0.12 * fj; zz = Math.sin(vin) * rad * 1.1;
        rull = ((s.d - 0.5) * 0.85 + Math.sin(tid * 0.23 + s.a * 50) * 0.1) * mjuk(0.02, 0.5, fj);
        st = bl(0.12, 1, mjuk(0.0, 0.3, fj)); al = mjuk(0, 0.1, t) * mjuk(0.0, 0.07, fj);
      } else {
        x = 0.1 + t * 6.6; var ut = mjuk(0, 1.7, x);
        y = (1 - s.rad) * 0.5 * ut; zz = 0; st = bl(0.1, 1, mjuk(0, 1.3, x)); al = mjuk(0, 0.05, t) * mjuk(1, 0.86, t);
      }
      var rel = [x - oga[0], y - oga[1], zz - oga[2]], djup = pkt(rel, kam.fram);
      al *= mjuk(1.8, 4.4, djup) * L.skylt * (sm && L.skylt < 0.99 ? 0.5 : 1);
      if (al < 0.01) continue;
      var stor = (s.in_ ? 1.8 : 1.5) * st * skala, bredd = stor * ru.b, hojd = stor * (CH / CW);
      lista.push([djup, x, y, zz, bredd, hojd, rull, al, ru.uv[0], ru.uv[1], ru.uv[2], ru.uv[3], Math.min(Math.abs(djup - fokus) * 0.55, 3.2)]);
    }
    lista.sort(function (a, b) { return b[0] - a[0]; });
    for (n = 0; n < lista.length; n++) for (var k = 0; k < SL - 1; k++) inst[n * SL + k] = lista[n][k + 1];
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (lista.length && atlas) {
      gl.useProgram(pSkylt.p); gl.bindVertexArray(vaoS); gl.bindBuffer(gl.ARRAY_BUFFER, bS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.subarray(0, lista.length * SL));
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, SL * 4, 0);
      gl.uniformMatrix4fv(pSkylt.u('uVP'), false, VP); gl.uniform3fv(pSkylt.u('uH'), kam.h); gl.uniform3fv(pSkylt.u('uUpp'), kam.upp); gl.uniform2fv(pSkylt.u('uFlytt'), flytt);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(pSkylt.u('uAtlas'), 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lista.length);
    }

    /* glaset sist */
    gl.useProgram(pRing.p);
    ritaRing(rGlas, VP, oga, L, flytt, rot, 0, 1);
    gl.depthMask(true); gl.disable(gl.BLEND);

    if (!stilla) requestAnimationFrame(rita);
  }
  window.__scenRita = rita;
  requestAnimationFrame(rita);
  if (stilla) window.addEventListener('scroll', function () { requestAnimationFrame(rita); }, { passive: true });
  window.__scen = { matAnkare: matAnkare };
})();
