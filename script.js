(function () {
  "use strict";
  var EVENTO = new Date("2027-02-13T19:30:00-03:00");
  var quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var main = $(".invitacion");

  /* ---------- Entrada y música de fondo ---------- */
  var audio = $("#musica-fondo"), sonido = $("#sonido"), entrada = $("#entrada"), seguir = false;
  var hayMusica = !!audio.getAttribute("src");
  if (!hayMusica) { // todavía sin canción: un solo botón
    $("[data-entrar=con]").remove();
    $("[data-entrar=sin]").textContent = "Arrancar";
  }
  function verSonido() {
    var suena = !audio.paused;
    sonido.classList.toggle("sonando", suena);
    sonido.setAttribute("aria-label", suena ? "Pausar música" : "Activar música");
  }
  // la canción entra suave: arranca en silencio (dentro del toque, como piden los celulares) y sube después del motor
  function sonar(suave) {
    var VOL = .72; clearInterval(sonar.reloj);
    audio.volume = suave ? 0 : VOL;
    var p = audio.play(); if (p) p.catch(verSonido);
    if (!suave) return;
    var inicio = Date.now() + 1200;
    sonar.reloj = setInterval(function () {
      var k = (Date.now() - inicio) / 1800; if (k < 0) return;
      audio.volume = Math.min(VOL, VOL * k); if (k >= 1) clearInterval(sonar.reloj);
    }, 50);
  }
  // "Arrancar sin música" = silencio total: tampoco suenan motor, bocina ni radio
  var conSonido = !hayMusica;
  audio.addEventListener("play", verSonido);
  audio.addEventListener("pause", verSonido);
  main.inert = true;
  $$("[data-entrar]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (entrada.classList.contains("enciende")) return; // ya está arrancando
      if (b.dataset.entrar === "con") { conSonido = true; sonar(true); }
      motor(true); setTimeout(bocina, 1350); // burro de arranque, motor y después ¡mic mic!
      var salir = function () {
        entrada.classList.add("arranca"); // el escarabajito sale andando, largando humo
        if (!quieto) humoEntrada();
        setTimeout(function () {
          entrada.classList.add("lista");
          document.body.classList.remove("en-entrada");
          main.inert = false;
          if (hayMusica) sonido.hidden = false;
        }, quieto ? 0 : 520);
      };
      if (quieto) return salir();
      entrada.classList.add("enciende"); // mientras suena el burro, el auto tiembla
      setTimeout(salir, 800);
    });
  });
  sonido.addEventListener("click", function () { if (audio.paused) { conSonido = true; sonar(); } else audio.pause(); });
  document.addEventListener("visibilitychange", function () { // al salir (Maps, WhatsApp) se pausa y al volver sigue
    if (document.hidden) { seguir = !audio.paused; audio.pause(); } else if (seguir) { seguir = false; sonar(); }
  });

  // humo del escarabajito de la pantalla de entrada (sale del escape, abajo a la izquierda)
  function humoEntrada() {
    var img = $(".entrada__auto"), caja = $(".entrada__caja"), r = img.getBoundingClientRect(), rc = caja.getBoundingClientRect();
    for (var i = 0; i < 6; i++) (function (i) {
      setTimeout(function () {
        var el = document.createElement("span"), t = 26 + Math.random() * 14;
        el.className = "humo"; el.style.width = el.style.height = t + "px"; caja.appendChild(el);
        var x = r.left - rc.left + r.width * .14 - t / 2, y = r.top - rc.top + r.height * .86 - t / 2;
        el.animate([
          { transform: "translate(" + x + "px," + y + "px) scale(.4)", opacity: 1 },
          { transform: "translate(" + (x - 40 - Math.random() * 30) + "px," + (y - 25 - Math.random() * 20) + "px) scale(1.6)", opacity: 0 }
        ], { duration: 900, easing: "ease-out" }).onfinish = function () { el.remove(); };
      }, i * 70);
    })(i);
  }

  /* ---------- Sonidos del escarabajo, generados con Web Audio (sin archivos): motor y bocina ---------- */
  var actx = null;
  function audioListo() {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  // Motor: burro de arranque ("rrr-rrr"), arranca, "put-put-put" en ralentí y acelera al salir.
  // conBurro=false: solo ralentí y acelerada (cuando sale de donde está estacionado)
  function motor(conBurro) {
    if (!conSonido) return;
    try {
      audioListo();
      var t0 = actx.currentTime + .03, tE = t0 + (conBurro ? .75 : 0), fin = tE + 1.5, salida = actx.createGain();
      salida.gain.value = .9; salida.connect(actx.destination);
      // ruido base (para el burro y el ronquido)
      var largo = Math.ceil((fin - t0 + .3) * actx.sampleRate), buf = actx.createBuffer(1, largo, actx.sampleRate), dat = buf.getChannelData(0);
      for (var i = 0; i < largo; i++) dat[i] = Math.random() * 2 - 1;
      if (conBurro) { // burro de arranque: ruido grave que gira a ~9 vueltas por segundo
        var ruido = actx.createBufferSource(), bp = actx.createBiquadFilter(), g = actx.createGain(), lfo = actx.createOscillator(), lfoG = actx.createGain();
        ruido.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 260; bp.Q.value = 2.5;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.35, t0 + .05); g.gain.setValueAtTime(.35, tE - .08); g.gain.linearRampToValueAtTime(0, tE);
        lfo.frequency.value = 9; lfoG.gain.value = .28; lfo.connect(lfoG); lfoG.connect(g.gain);
        ruido.connect(bp); bp.connect(g); g.connect(salida); ruido.start(t0); ruido.stop(tE); lfo.start(t0); lfo.stop(tE);
      }
      // el motor: explosiones (diente de sierra grave) + ronquido filtrado, con "put-put" en el volumen
      var f = actx.createOscillator(), f2 = actx.createOscillator(), lp = actx.createBiquadFilter(), env = actx.createGain(), put = actx.createOscillator(), putG = actx.createGain();
      f.type = "sawtooth"; f2.type = "square"; lp.type = "lowpass"; lp.Q.value = 6;
      [[f, 1], [f2, .5]].forEach(function (o) {
        var k = o[1], fr = o[0].frequency;
        fr.setValueAtTime(14 * k, tE); fr.linearRampToValueAtTime(30 * k, tE + .18); fr.setValueAtTime(30 * k, tE + .7); fr.exponentialRampToValueAtTime(78 * k, tE + 1.25);
      });
      lp.frequency.setValueAtTime(260, tE); lp.frequency.linearRampToValueAtTime(380, tE + .7); lp.frequency.exponentialRampToValueAtTime(900, tE + 1.25);
      put.type = "square"; put.frequency.setValueAtTime(15, tE); put.frequency.setValueAtTime(15, tE + .7); put.frequency.exponentialRampToValueAtTime(39, tE + 1.25);
      putG.gain.value = .16; put.connect(putG); putG.connect(env.gain);
      env.gain.setValueAtTime(0, tE); env.gain.linearRampToValueAtTime(.32, tE + .06); env.gain.setValueAtTime(.32, fin - .35); env.gain.linearRampToValueAtTime(0, fin);
      var ron = actx.createBufferSource(), ronF = actx.createBiquadFilter(), ronG = actx.createGain();
      ron.buffer = buf; ronF.type = "lowpass"; ronF.frequency.value = 160; ronG.gain.value = .9;
      f.connect(lp); f2.connect(lp); ron.connect(ronF); ronF.connect(ronG); ronG.connect(lp); lp.connect(env); env.connect(salida);
      [f, f2, put].forEach(function (o) { o.start(tE); o.stop(fin + .05); }); ron.start(tE); ron.stop(fin + .05);
    } catch (_e) {}
  }
  // Radio: sintonizar. Estática que sube y baja mientras se mueve la aguja, con silbiditos entre estaciones (~3 s)
  function sintonizar() {
    if (!conSonido) return;
    try {
      audioListo();
      var t0 = actx.currentTime + .03, dur = 3, fin = t0 + dur, salida = actx.createGain();
      salida.gain.setValueAtTime(0, t0); salida.gain.linearRampToValueAtTime(.5, t0 + .15);
      salida.gain.setValueAtTime(.5, fin - .4); salida.gain.linearRampToValueAtTime(0, fin);
      salida.connect(actx.destination);
      var n = Math.ceil((dur + .2) * actx.sampleRate), buf = actx.createBuffer(1, n, actx.sampleRate), dat = buf.getChannelData(0);
      for (var i = 0; i < n; i++) dat[i] = Math.random() * 2 - 1;
      var ruido = actx.createBufferSource(), bp = actx.createBiquadFilter(), g = actx.createGain();
      ruido.buffer = buf; bp.type = "bandpass"; bp.Q.value = 1.4;
      // el filtro recorre el dial como la aguja: va, vuelve y se acomoda
      bp.frequency.setValueAtTime(900, t0); bp.frequency.exponentialRampToValueAtTime(3200, t0 + .9);
      bp.frequency.exponentialRampToValueAtTime(500, t0 + 2.1); bp.frequency.exponentialRampToValueAtTime(1400, fin);
      g.gain.value = .28;
      var chisporroteo = actx.createOscillator(), chG = actx.createGain(); // la estática "late"
      chisporroteo.type = "square"; chisporroteo.frequency.value = 7; chG.gain.value = .1; chisporroteo.connect(chG); chG.connect(g.gain);
      ruido.connect(bp); bp.connect(g); g.connect(salida);
      ruido.start(t0); ruido.stop(fin); chisporroteo.start(t0); chisporroteo.stop(fin);
      // silbidos al pasar cerca de una estación (el "uiiiu" de las radios viejas)
      [[.45, .5, 1800, 900], [1.35, .45, 700, 1500], [2.25, .4, 1300, 1050]].forEach(function (s) {
        var o = actx.createOscillator(), og = actx.createGain(), a = t0 + s[0], b = a + s[1];
        o.type = "sine"; o.frequency.setValueAtTime(s[2], a); o.frequency.exponentialRampToValueAtTime(s[3], b);
        og.gain.setValueAtTime(0, a); og.gain.linearRampToValueAtTime(.07, a + s[1] / 2); og.gain.linearRampToValueAtTime(0, b);
        o.connect(og); og.connect(salida); o.start(a); o.stop(b + .02);
      });
    } catch (_e) {}
  }
  function bocina() {
    if (!conSonido) return;
    try {
      audioListo();
      var t = actx.currentTime + .03, salida = actx.createGain();
      salida.gain.value = .55; salida.connect(actx.destination);
      [0, .21].forEach(function (d) { toque(t + d, .15, salida); });
    } catch (_e) {}
  }
  function toque(t, dur, salida) {
    var filtro = actx.createBiquadFilter(), env = actx.createGain();
    filtro.type = "lowpass"; filtro.frequency.value = 2300; filtro.Q.value = 1.2;
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(.22, t + .012);
    env.gain.setValueAtTime(.22, t + dur); env.gain.linearRampToValueAtTime(0, t + dur + .05);
    filtro.connect(env); env.connect(salida);
    [[420, "sawtooth"], [528, "square"]].forEach(function (o) { // dos tonos, como las bocinas de antes
      var osc = actx.createOscillator(); osc.type = o[1];
      osc.frequency.setValueAtTime(o[0], t); osc.frequency.exponentialRampToValueAtTime(o[0] * .96, t + dur);
      osc.connect(filtro); osc.start(t); osc.stop(t + dur + .08);
    });
  }

  /* ---------- Cuenta regresiva ---------- */
  function contar() {
    var s = Math.max(0, Math.floor((EVENTO - Date.now()) / 1000));
    var v = { dias: Math.floor(s / 86400), horas: Math.floor(s / 3600) % 24, minutos: Math.floor(s / 60) % 60, segundos: s % 60 };
    for (var k in v) {
      var el = document.getElementById(k), txt = String(v[k]).padStart(2, "0");
      if (el.textContent === txt) continue;
      var antes = el.textContent; el.textContent = txt;
      if (antes && !quieto) { el.classList.remove("gira"); void el.offsetWidth; el.classList.add("gira"); } // gira como un cartel
    }
  }
  contar();
  setInterval(contar, 1000);

  /* ---------- Avisos, copiar y modales ---------- */
  function avisar(el, texto) {
    el.textContent = texto;
    el.classList.add("ver");
    clearTimeout(el.reloj);
    el.reloj = setTimeout(function () { el.classList.remove("ver"); }, 2400);
  }
  function copiarViejo(texto, dentro) { // para navegadores sin portapapeles (o vista previa sin https)
    var t = document.createElement("textarea");
    t.value = texto; t.readOnly = true; t.style.cssText = "position:absolute;opacity:0;top:0;font-size:16px";
    dentro.appendChild(t); t.select(); t.setSelectionRange(0, texto.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (_e) {}
    t.remove();
    return ok;
  }
  $$("[data-copia]").forEach(function (b) {
    b.addEventListener("click", function () {
      var hoja = b.closest(".hoja"), aviso = hoja.querySelector(".aviso"), texto = b.dataset.copia;
      var bien = function () { avisar(aviso, b.dataset.aviso); };
      var plan = function () { if (copiarViejo(texto, hoja)) bien(); else avisar(aviso, texto); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(bien, plan); else plan();
    });
  });
  $$("[data-abre]").forEach(function (b) {
    b.addEventListener("click", function () {
      var abrir = function () { document.getElementById(b.dataset.abre).showModal(); document.body.classList.add("modal-abierto"); };
      var previo = b.dataset.previo && document.getElementById(b.dataset.previo);
      if (!previo || quieto) return abrir();
      previo.classList.remove("abre"); void previo.offsetWidth; previo.classList.add("abre"); // el sobre se sacude antes de abrirse
      setTimeout(function () { previo.classList.remove("abre"); abrir(); }, 480);
    });
  });
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-cerrar]")) d.close(); });
    d.addEventListener("close", function () { document.body.classList.remove("modal-abierto"); });
  });
  // Enlaces todavía sin completar: avisan en lugar de recargar la página
  $$("[data-falta]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (!a.getAttribute("href")) { e.preventDefault(); avisar($("#aviso"), a.dataset.falta); }
    });
  });

  /* ---------- Efectos que arrancan cuando cada sección está a la vista ---------- */
  if (!quieto && "IntersectionObserver" in window) {
    // las secciones aparecen suave al bajar (la portada ya está)
    var revelar = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visto"); revelar.unobserve(e.target); } });
    }, { threshold: .12 });
    // la portada ya está, y la de la fecha no (el escarabajo vive ahí y viaja por encima de las demás)
    $$(".pieza").slice(1).forEach(function (s) { if (s.dataset.pieza === "fecha") return; s.classList.add("revela"); revelar.observe(s); });

    var tira = $(".tira"), flash = $(".flash"), notas = null, ultimaRadio = 0;
    // tocar la radio: vuelve a sintonizar (suena y la aguja recorre el dial de nuevo)
    var radio = $("[data-sintoniza]");
    if (radio) radio.addEventListener("click", function () {
      ultimaRadio = Date.now(); sintonizar();
      var sec = radio.closest(".pieza"); sec.classList.remove("en-vista"); void sec.offsetWidth; sec.classList.add("en-vista");
    });
    if (tira) tira.classList.add("plegada");
    var vista = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var s = e.target, ve = e.isIntersecting;
        s.classList.toggle("en-vista", ve);
        if (s.dataset.fx === "musica") {
          clearInterval(notas);
          if (ve) {
            nota(s); notas = setInterval(function () { nota(s); }, 700);
            if (actx && Date.now() - ultimaRadio > 20000) { ultimaRadio = Date.now(); sintonizar(); } // suena la radio (no más de una vez cada 20 s)
          }
        }
        if (s.dataset.fx === "album" && tira) {
          if (ve && !tira.classList.contains("desenrolla")) {
            tira.classList.remove("plegada"); tira.classList.add("desenrolla");
            setTimeout(function () { flash.classList.remove("dispara"); void flash.offsetWidth; flash.classList.add("dispara"); }, 1500);
          } else if (!ve && e.boundingClientRect.top > 0) { tira.classList.remove("desenrolla"); tira.classList.add("plegada"); } // se vuelve a enrollar si subís
        }
      });
    }, { threshold: .35 });
    $$("[data-fx]").forEach(function (s) { vista.observe(s); });
  }
  // notitas musicales que salen del parlante de la radio
  function nota(sec) {
    var u = sec.clientWidth / 1122, el = document.createElement("span");
    el.className = "nota"; el.textContent = Math.random() < .5 ? "♪" : "♫"; sec.appendChild(el);
    var x = (460 + Math.random() * 250) * u, y = 880 * u, lado = (Math.random() - .5) * 120 * u;
    el.animate([
      { transform: "translate(" + x + "px," + y + "px) scale(.5) rotate(-10deg)", opacity: 0 },
      { opacity: 1, offset: .15 },
      { transform: "translate(" + (x + lado) + "px," + (y - 300 * u) + "px) scale(1) rotate(12deg)", opacity: 0 }
    ], { duration: 2400, easing: "ease-out" }).onfinish = function () { el.remove(); };
  }

  /* ---------- Galería: carrusel de fotos ----------
     Se desliza con el dedo (scroll-snap), con las flechas o con el teclado. Avanza solo cada 3,5 s mientras está
     a la vista, y se pausa un rato cuando alguien lo toca. */
  var carrusel = $("#carrusel");
  if (carrusel) {
    var fotos = $$("#carrusel .foto"), actual = $("#foto-actual"), idx = 0, pausa = 0, enVista = false;
    var centrar = function (i) {
      idx = (i + fotos.length) % fotos.length;
      var f = fotos[idx], x = f.offsetLeft - (carrusel.clientWidth - f.offsetWidth) / 2;
      carrusel.scrollTo({ left: x, behavior: quieto ? "auto" : "smooth" });
    };
    var cualEsta = function () { // la foto más cerca del centro
      var c = carrusel.scrollLeft + carrusel.clientWidth / 2, mejor = 0, dist = 1e9;
      fotos.forEach(function (f, i) { var d = Math.abs(f.offsetLeft + f.offsetWidth / 2 - c); if (d < dist) { dist = d; mejor = i; } });
      return mejor;
    };
    var tocar = function () { pausa = Date.now() + 9000; };
    $$(".galeria__flecha[data-paso]").forEach(function (b) {
      b.addEventListener("click", function () { tocar(); centrar(cualEsta() + (+b.dataset.paso)); });
    });
    carrusel.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); tocar(); centrar(cualEsta() + (e.key === "ArrowRight" ? 1 : -1)); }
    });
    ["pointerdown", "touchstart", "wheel"].forEach(function (t) { carrusel.addEventListener(t, tocar, { passive: true }); });
    var reloj;
    carrusel.addEventListener("scroll", function () {
      clearTimeout(reloj);
      reloj = setTimeout(function () { idx = cualEsta(); actual.textContent = idx + 1; }, 80);
    }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { enVista = es[es.length - 1].isIntersecting; }, { threshold: .5 }).observe(carrusel);
    if (!quieto) setInterval(function () { if (enVista && Date.now() > pausa && !document.hidden && !visor.open) centrar(cualEsta() + 1); }, 3500);

    // Visor: tocar una foto la abre en grande; se pasa con flechas, teclado o deslizando
    var visor = $("#visor"), vImg = $("#visor-img"), vAct = $("#visor-actual"), vIdx = 0;
    var mostrar = function (i, animar) {
      vIdx = (i + fotos.length) % fotos.length;
      var img = fotos[vIdx].querySelector("img");
      var poner = function () { vImg.src = img.currentSrc || img.src; vImg.alt = img.alt; vAct.textContent = vIdx + 1; vImg.classList.remove("cambia"); };
      if (animar && !quieto) { vImg.classList.add("cambia"); setTimeout(poner, 160); } else poner();
    };
    var abrirVisor = function (i) { tocar(); mostrar(i); visor.showModal(); document.body.classList.add("modal-abierto"); };
    fotos.forEach(function (f, i) {
      f.addEventListener("click", function () { abrirVisor(i); });
      f.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirVisor(i); } });
    });
    $$("[data-visor]").forEach(function (b) { b.addEventListener("click", function () { mostrar(vIdx + (+b.dataset.visor), true); }); });
    visor.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") mostrar(vIdx + 1, true); else if (e.key === "ArrowLeft") mostrar(vIdx - 1, true);
    });
    var x0 = null; // deslizar la foto con el dedo
    vImg.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    vImg.addEventListener("pointerup", function (e) {
      if (x0 === null) return; var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 45) mostrar(vIdx + (dx < 0 ? 1 : -1), true);
    });
    vImg.addEventListener("click", function (e) { e.stopPropagation(); });
    visor.addEventListener("close", function () { tocar(); centrar(vIdx); }); // el carrusel queda en la última foto vista
  }

  /* ---------- El escarabajo sale de donde está estacionado y recorre el camino punteado: fecha → cuenta → El Pinar ----------
     Como el avión de la invitación de Zaira: va centrado sobre la línea y la trompa apunta siempre hacia donde sigue.
     Cuando el camino va hacia la izquierda se espeja (para no quedar patas arriba) en la misma dirección, sin saltos. */
  var auto = $("#auto"), fecha = $("[data-pieza=fecha]");
  if (quieto || !window.RUTA || !auto) return;
  var ANCLA = [350, 1290]; // punto del auto (entre las ruedas) que va sobre la línea, en px de la pieza fecha
  var CHICO = .3, ACHICA = 260, VA = .62;
  var pts, largo, disparo, u, cur = 0, cara = 1, giro = 0, pendiente = false;

  function medir() {
    u = fecha.clientWidth / 1086; pts = [[ANCLA[0] * u, ANCLA[1] * u]]; largo = [0]; disparo = [];
    var base = fecha.offsetTop;
    window.RUTA.forEach(function (tramo) {
      var sec = $("[data-pieza=" + tramo.pieza + "]"), kx = sec.clientWidth / tramo.ancho, ky = sec.offsetHeight / tramo.alto, oy = sec.offsetTop - base;
      tramo.puntos.forEach(function (p, i) {
        if (tramo.pieza === "fecha" && p[0] < 690) return;                       // el tramo que queda debajo del auto estacionado
        if (tramo.pieza === "llegar" && i === tramo.puntos.length - 1) return;  // frena justo antes del pin
        pts.push([p[0] * kx, oy + p[1] * ky]);
      });
    });
    for (var i = 1; i < pts.length; i++) largo.push(largo[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    // a qué altura de pantalla "toca" cada punto: sigue al scroll, y en los tramos horizontales igual avanza
    disparo.push(pts[0][1]);
    for (i = 1; i < pts.length; i++) disparo.push(Math.max(pts[i][1], disparo[i - 1] + .55 * (largo[i] - largo[i - 1])));
  }
  function buscar(arr, v) { var a = 0, b = arr.length - 1; while (b - a > 1) { var m = (a + b) >> 1; if (arr[m] <= v) a = m; else b = m; } return a; }
  function objetivo() {
    var y = innerHeight * VA - fecha.getBoundingClientRect().top, n = disparo.length - 1;
    if (y <= disparo[0]) return 0;
    if (y >= disparo[n]) return largo[n];
    var i = buscar(disparo, y);
    return largo[i] + (y - disparo[i]) / (disparo[i + 1] - disparo[i] || 1) * (largo[i + 1] - largo[i]);
  }
  function punto(s) {
    var n = largo.length - 1; s = Math.max(0, Math.min(largo[n], s));
    var i = Math.min(n - 1, buscar(largo, s)), t = (s - largo[i]) / (largo[i + 1] - largo[i] || 1);
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
  }
  var suave = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  var corto = function (a) { return (a % 360 + 540) % 360 - 180; }; // ángulo en (-180, 180]

  var globo = $("#globo"), pulso = $("#pulso"), ESCAPE = [99 - 329, 305 - 273]; // caño de escape, respecto del ancla (px de la foto)
  var arrancado = false, tArranque = -1e9, llego = false, tLlegada = 0, ultimoHumo = 0, humos = 0;
  var latas = auto.querySelector(".latas"), traq = 0; // latitas: cuánto vienen sacudiéndose (0..1)

  // humito: nube blanca que sale del escape y se desvanece hacia atrás
  function humo(p, sc, fuerza) {
    if (humos > 24) return;
    var rad = giro * Math.PI / 180, ex = ESCAPE[0] * u * cara * sc, ey = ESCAPE[1] * u * sc;
    var x = p[0] + ex * Math.cos(rad) - ey * Math.sin(rad), y = p[1] + ex * Math.sin(rad) + ey * Math.cos(rad);
    var t = Math.max(24, 120 * u * sc) * (fuerza || 1), atras = -cara, el = document.createElement("span");
    el.className = "humo"; el.style.width = el.style.height = t + "px"; fecha.appendChild(el); humos++;
    var dx = atras * Math.cos(rad) * t * 1.6, dy = -t * (.6 + Math.random() * .5);
    el.animate([
      { transform: "translate(" + (x - t / 2) + "px," + (y - t / 2) + "px) scale(.35)", opacity: 1 },
      { transform: "translate(" + (x - t / 2 + dx) + "px," + (y - t / 2 + dy) + "px) scale(1.5)", opacity: 0 }
    ], { duration: 900 + Math.random() * 300, easing: "ease-out" }).onfinish = function () { el.remove(); humos--; };
  }

  function cuadro() {
    pendiente = false;
    var ahora = performance.now(), meta = objetivo(), seguir = false, jx = 0, jy = 0, n = largo.length - 1;
    // arranque: antes de salir, el motor tiembla y larga humo
    if (meta > 0 && cur === 0 && !arrancado) { arrancado = true; tArranque = ahora; if (actx) motor(false); } // put-put y acelera
    if (meta === 0 && cur === 0) arrancado = false;
    if (ahora - tArranque < 650) {
      meta = 0; seguir = true;
      jx = (Math.random() - .5) * 5 * u; jy = (Math.random() - .5) * 4 * u;
      if (ahora - ultimoHumo > 110) { ultimoHumo = ahora; humo(punto(0), 1, .8); }
    }
    var dif = meta - cur, antes = cur;
    cur = Math.abs(dif) < .3 * u ? meta : cur + dif * .14;
    var p = punto(cur), a = punto(cur - 20 * u), b = punto(cur + 20 * u);
    var rumbo = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; // hacia dónde va la línea
    // de qué lado mira la foto: a la derecha, o espejada si el camino va claramente a la izquierda
    var nueva = Math.abs(rumbo) > 100 ? -1 : (Math.abs(rumbo) < 80 ? 1 : cara);
    if (nueva !== cara) { cara = nueva; giro = corto(giro - 180); } // misma dirección de trompa, solo cambia el espejo
    var obj = corto(cara > 0 ? rumbo : rumbo - 180) * suave(cur / (80 * u)); // estacionado: derecho
    giro += corto(obj - giro) * .22;
    var sc = 1 - (1 - CHICO) * suave(cur / (ACHICA * u));
    // mientras anda, larga humito
    if (Math.abs(cur - antes) > .4 * u && ahora - ultimoHumo > 80) { ultimoHumo = ahora; humo(p, sc); }
    // llegada a El Pinar: saltito, el pin late y aparece el globito
    if (!llego && cur >= largo[n] - 2 * u) {
      llego = true; tLlegada = ahora;
      if (actx) bocina(); // ¡mic mic! llegamos
      if (pulso) { pulso.classList.remove("late"); void pulso.offsetWidth; pulso.classList.add("late"); }
    }
    if (llego && cur < largo[n] - 120 * u) { llego = false; globo.classList.remove("ver"); }
    var salto = 0, tl = ahora - tLlegada;
    if (llego && tl < 760) { salto = -Math.abs(Math.sin(tl / 380 * Math.PI)) * 34 * u; seguir = true; } // dos saltitos
    if (llego) {
      globo.classList.add("ver");
      var gw = globo.offsetWidth, gh = globo.offsetHeight, gx = Math.max(6, Math.min(fecha.clientWidth - gw - 6, p[0] - gw / 2)), gy = p[1] - 150 * u - gh;
      globo.style.transform = "translate(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px)";
    }
    // latitas: se sacuden y rebotan según la velocidad, y se calman de a poco cuando el auto frena
    var vel = Math.abs(cur - antes) / u; if (ahora - tArranque < 650) vel = Math.max(vel, 3);
    traq = Math.max(traq * .93, Math.min(1, vel / 8));
    if (latas) {
      if (traq > .01 || salto) {
        var t = ahora / 1000, rot = traq * (5 + Math.sin(t * 31) * 4 + Math.sin(t * 47) * 2.5) + (salto ? Math.sin(tl / 90) * 7 : 0);
        var bote = -Math.abs(Math.sin(t * 23)) * 3.5 * traq + (salto ? salto / u * .05 : 0);
        latas.style.transform = "rotate(" + rot.toFixed(2) + "deg) translateY(" + bote.toFixed(2) + "%)"; seguir = true;
      } else if (latas.style.transform) latas.style.transform = "";
    }
    auto.style.transform = "translate(" + (p[0] - ANCLA[0] * u + jx).toFixed(2) + "px," + (p[1] - ANCLA[1] * u + jy + salto).toFixed(2) + "px) rotate(" + giro.toFixed(2) + "deg) scale(" + (cara * sc).toFixed(4) + "," + sc.toFixed(4) + ")";
    if (seguir || cur !== meta || Math.abs(corto(obj - giro)) > .05) pedir();
  }  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(cuadro); } }
  medir();
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", function () { medir(); pedir(); });
  addEventListener("load", function () { medir(); pedir(); });
  pedir();
})();