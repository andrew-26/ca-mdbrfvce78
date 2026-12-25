/* Desenlace del combate: victoria o derrota a pantalla completa, y el gesto del rival cuando ataca.
 * Usa las piezas de presenta.js. Sin animaciones (SIN_PRE) queda la pantalla sencilla de siempre. */
(function () {
  /* [si ganas, si pierdes] */
  const FRASE = {
    inspc: ['Bien leído. El Código ya no tiene secretos para ti.', 'Te falta leer la letra pequeña. Vuelve cuando la tengas.'],
    consti: ['Conoces la Constitución como si la hubieras escrito.', 'Artículo a artículo. Así se hizo y así se aprende.'],
    defen: ['Has defendido bien cada respuesta. Tuyo es el combate.', 'Tienes derecho a la revancha. Ejércelo.'],
    magis: ['Visto para sentencia: el combate es tuyo.', 'Recurso desestimado. Prepara mejor la defensa.'],
    rey: ['Enhorabuena. Se nota el trabajo que hay detrás.', 'Con calma. Este tema también se estudia por partes.'],
    letrado: ['Conste en acta: me has ganado.', 'Se levanta la sesión. Repasa y pide otra vez la palabra.'],
    cgpj: ['La balanza cae de tu lado. Bien ganado.', 'Esta vez la balanza cae del mío. Repasa y vuelve.'],
    dir: ['Resolución favorable: la victoria es tuya.', 'Solicitud denegada. Puedes volver a presentarla.'],
    afil: ['Alta tramitada: ya eres de los que ganan.', 'Este combate causa baja. El alta, cuando repases.'],
    jefa: ['En tiempo y forma. Así da gusto.', 'Fuera de plazo. Mira bien el calendario y vuelve.'],
    inspe: ['Lo he mirado con lupa y no encuentro pegas.', 'Con la lupa se ven los fallos. Míralos y vuelve.'],
    recau: ['Deuda saldada. No tengo nada que embargarte.', 'Te cobro el combate, con recargo. Vuelve a por él.'],
    dani: ['¡Qué nivel! Luego me pasas los apuntes.', '¡Te pillé! Repasamos un rato y echamos otra.'],
    llanos: ['Me has dejado sin tarjetas. ¡Muy bien!', 'Las tarjetas no fallan. ¿Otra ronda?'],
    controlador: ['Visto bueno. Sellado y firmado.', 'Sin mi sello no pasas. Repasa y vuelve.'],
    fran: ['Muy bien. Esto cae, y te lo sabes.', 'No pasa nada. Repasa lo de la pizarra y volvemos.'],
    paco: ['Eso es. Así se contesta en el examen.', 'Otra vuelta a los plazos y lo tienes.'],
    magistrado: ['Fallo a tu favor.', 'Fallo en tu contra. Cabe la revancha.'],
    leonor: ['Ha sido un honor. Enhorabuena.', 'Volveremos a vernos. Te espero.'],
    defensor: ['Queja atendida: tenías razón.', 'Tu queja no prospera. Repasa y vuelve a presentarla.']
  };
  const ESTR = 'M12 1.6l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.5l-6.3 3.5L7 13.9 1.8 9l7.1-.9z';
  const COL = ['#ffd84a', '#ff5d5d', '#4bb8ff', '#6be07a', '#fff'];
  let viva = null;
  function suelta(c) { c.style.cssText = ''; c.remove(); }
  function fondo(ar, tk) {
    let a = ar; if (!a) { a = document.createElement('div'); a.className = 'arena arena-' + tk; a.style.cssText = 'position:absolute;visibility:hidden'; document.body.appendChild(a); }
    const u = /url\([^)]*\)/.exec(getComputedStyle(a).backgroundImage); if (!ar) a.remove(); return u ? u[0] : 'none';
  }
  /* Retrato del rival para su bocadillo: se recorta alrededor de los ojos */
  function cara(r, caja) {
    const P = presenta.piezas, cu = r.R.cab && r.R.cab.piv, oj = r.R.ojos && r.R.ojos.length ? r.R.ojos : cu && [[cu[0] - 4, cu[1] - 40, 8]]; if (!oj) return;
    r.pinta(9999, 0, 0); const z = r.cv.width / (r.w + P.MX * 2), x = oj.reduce((s, o) => s + o[0] + o[2] / 2, 0) / oj.length, y = oj[0][1], L = 84, c = document.createElement('canvas');
    c.width = c.height = L * z; c.className = 'fin-ca'; c.getContext('2d').drawImage(r.cv, (P.MX + x - L / 2) * z, (P.MT + y - L * .5) * z, L * z, L * z, 0, 0, L * z, L * z); caja.classList.add('con'); caja.appendChild(c);
  }

  window.desenlace = function (o) {
    if (viva) viva();
    const P = window.presenta && presenta.piezas, u = window.presenta && presenta.ultimo;
    if (window.SIN_PRE || !P || matchMedia('(prefers-reduced-motion:reduce)').matches) return false;
    const bot = document.querySelector('.battle-bottom .battle-actions-2'), ar = document.querySelector('.arena'); if (!o.boton && (!bot || !ar)) return false;
    const tono = P.TONO[o.tk[0]] || P.TONO.g, son = P.sonido(), win = o.win, W = innerWidth, H = innerHeight, f = FRASE[o.foe] || ['Bien peleado.', 'Repasa y vuelve.'];
    const m = document.createElement('div'); m.className = 'dsn ' + (win ? 'gana' : 'pierde'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', win ? 'Victoria' : 'Derrota');
    m.style.setProperty('--c1', win ? tono[0] : '26,14,24'); m.style.setProperty('--c2', win ? tono[1] : '232,112,98');
    const tit = win ? '¡VICTORIA!' : o.empate ? '¡POR POCO!' : 'DERROTA';
    m.innerHTML = `<div class="fin-bg"></div><div class="fin-velo"></div><canvas class="fin-cv"></canvas>
      <div class="fin-top"><h2>${[...tit].map((c, i) => `<b style="--n:${i}">${c === ' ' ? '&nbsp;' : c}</b>`).join('')}</h2>
      ${win ? `<div class="fin-st">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= o.st ? 'si' : ''}" style="--n:${i - 1}"><path d="${ESTR}"/></svg>`).join('')}</div>` : ''}</div>
      <div class="fin-esc"><i class="fin-pl"></i></div>
      <div class="fin-pie"><div class="fin-di"><em>${esc(o.rival)}</em><p></p></div>
      <div class="fin-da"><div><small>Aciertos</small><b>${o.ok}<u>/${o.n}</u></b></div><div><small>Mejor racha</small><b>${o.maxc}</b></div>${win ? `<div class="x"><small>Experiencia</small><b><span id="finxp">0</span><u> XP</u></b></div>` : `<div class="x"><small>PS del rival</small><b>${o.foePS}<u>/100</u></b></div>`}</div>
      ${o.malas.length ? `<button class="fin-vf">${o.malas.length === 1 ? 'Ver la que he fallado' : `Ver las ${o.malas.length} que he fallado`}</button>` : ''}
      <div class="fin-bo">${o.boton ? `<button class="btn-responder full">${o.boton}</button>` : bot.innerHTML}</div></div>`;
    m.querySelector('.fin-bg').style.backgroundImage = fondo(ar, o.tk);
    document.body.appendChild(m); document.body.classList.add('fin-on');
    const relojes = [], luego = (g, t) => relojes.push(setTimeout(g, t)); let raf = 0;
    const quita = viva = () => { if (viva === quita) viva = null; cancelAnimationFrame(raf); relojes.forEach(clearTimeout); document.body.classList.remove('fin-on'); m.remove(); };
    const vf = m.querySelector('.fin-vf'); if (vf) vf.onclick = () => fallos(m, o.malas);
    m.querySelector('.fin-bo').addEventListener('click', e => { if (e.target.closest('button')) { son && son.calla(); quita(); } });

    /* Texto del rival: ocupa su sitio desde el principio y se va descubriendo por tiempo */
    const pe = m.querySelector('.fin-di p'), tx = o.frase || f[win ? 0 : 1]; pe.innerHTML = `<span></span><s>${esc(tx)}</s>`;
    const pz = u && u.k === o.foe + o.tk ? u.riv : null; if (pz) suelta(pz.cv);
    if (win && pz) cara(pz, m.querySelector('.fin-di'));

    /* Quien sale: si ganas, tú de frente; si pierdes, el rival con su gesto */
    const es = m.querySelector('.fin-esc'), alto = es.clientHeight, pl = m.querySelector('.fin-pl');
    let per = null;
    if (win) {
      const i = document.createElement('img'); i.className = 'fin-yo'; i.alt = ''; i.onerror = () => { i.onerror = null; i.src = heroSrc(); }; i.src = heroHD(); i.style.height = alto + 8 + 'px'; es.appendChild(i);
    } else if (pz) {
      const k = Math.min(alto * .96 / 380, W * .8 / pz.w); per = pz.cv; per.className = 'fin-ri'; per.style.cssText = `width:${(pz.w + P.MX * 2) * k}px;height:${per.height / per.width * (pz.w + P.MX * 2) * k}px;left:${W / 2 - (pz.w / 2 + P.MX) * k}px;top:${alto * .97 - (380 + P.MT) * k}px`; pz.pinta(9999, 0, 0); es.appendChild(per);
    } else { const i = document.createElement('img'); i.className = 'fin-yo'; i.alt = ''; i.src = sprSrc(o.foe); i.style.height = alto * .9 + 'px'; es.appendChild(i); }

    const cv = m.querySelector('.fin-cv'), g = cv.getContext('2d'), e = Math.max(2, Math.round(W / 185)), cw = cv.width = Math.ceil(W / e), ch = cv.height = Math.ceil(H / e);
    const par = win ? Array.from({ length: 74 }, (_, i) => ({ x: Math.random() * cw, y: -Math.random() * ch * 1.1, v: 26 + Math.random() * 34, a: Math.random() * 6, w: 2 + (i % 2), c: COL[i % 5] })) : Array.from({ length: 26 }, () => ({ x: Math.random() * cw, y: Math.random() * ch, v: 5 + Math.random() * 9, a: Math.random() * 6 }));
    const xp = m.querySelector('#finxp'), ev = per ? pz.G.ev : [], hechos = new Set(), t0 = performance.now(); let ant = t0;
    (function paso(n) {
      const t = n - t0, dt = Math.min(50, n - ant) / 1000; ant = n;
      if (!m.isConnected) return;
      if (t > 0) {
        const k = Math.max(0, Math.min(tx.length, Math.round((t - 900) / 14))); if (pe._k !== k) { pe._k = k; pe.firstChild.textContent = tx.slice(0, k); pe.lastChild.textContent = tx.slice(k); }
        if (xp) { const q = Math.max(0, Math.min(1, (t - 1000) / 800)); const v = '+' + nf(o.xp * (1 - (1 - q) ** 3)); if (xp.textContent !== v) xp.textContent = v; }
        if (per && t < 2600) { const q = t - 620; pz.pinta(q < 0 ? 0 : q, t < 260 ? 1 - t / 260 : 0, 0); ev.forEach((x, i) => { if (x[4] && q >= x[0] && !hechos.has(i)) { hechos.add(i); son && son.toca(x[4]); } }); }
        g.clearRect(0, 0, cw, ch);
        if (win) {   /* rayos: en el lienzo pequeño, que en el móvil no pesan */
          const x = cw / 2, y = ch * .42, R = cw + ch, a0 = t / 7000; g.globalAlpha = Math.min(1, t / 500) * .17; g.fillStyle = `rgb(${tono[1]})`; g.beginPath();
          for (let i = 0; i < 16; i++) { const a = a0 + i * Math.PI / 8; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.lineTo(x + Math.cos(a + .19) * R, y + Math.sin(a + .19) * R); g.closePath(); }
          g.fill();
        }
        for (const p of par) {
          p.y += p.v * dt; if (p.y > ch + 4) { p.y = -4; p.x = Math.random() * cw; }
          if (win) { const s = Math.sin(t / 190 + p.a), x = p.x + Math.sin(t / 700 + p.a) * 5; g.globalAlpha = t < 6500 ? .95 : .55; g.fillStyle = p.c; g.fillRect(x | 0, p.y | 0, p.w, Math.max(1, Math.abs(s) * 4 | 0)); }
          else { g.globalAlpha = .3; g.fillStyle = '#c9b7c4'; g.fillRect(p.x + Math.sin(t / 900 + p.a) * 4 | 0, p.y | 0, 1, 1); }
        }
      }
      raf = requestAnimationFrame(paso);
    })(t0);
    if (son) {
      if (win) { if (!o.mudo) luego(() => son.toca('gloria'), 60); for (let i = 0; i < o.st; i++) luego(() => son.toca('estrella', i), 760 + i * 230); }
      else luego(() => son.toca('caida'), 60);
    }
    return true;
  };

  /* Lo fallado en el combate, con la correcta, la explicación y el apartado de los apuntes */
  function fallos(m, malas) {
    const d = document.createElement('div'); d.className = 'fin-fa';
    d.innerHTML = `<h3>Lo que has fallado</h3><div class="fin-li">${malas.map(({ x, mine }) => { const s = secById(secOf(x)), inc = /INCORRECTA|FALSA/.test(qTx(x)); return `<div class="rfq"><div class="rq">${qTx(x)}</div>${mine ? `<div class="rm">✕ ${inc ? 'Marcaste una cierta: ' : ''}${mine}</div>` : '<div class="rm">✕ Se acabó el tiempo</div>'}<div class="rk1">✔ ${inc ? 'La incorrecta era: ' : ''}${optT(x, x.a)}</div>${x.e ? `<div class="fin-ex">${expTx(x)}</div>` : ''}${s ? `<button class="apbtn" onclick="apSec('${s.s.id}')">📖 Leer: ${s.s.t}</button>` : ''}</div>`; }).join('')}</div><button class="btn-responder">Volver al resultado</button>`;
    d.lastChild.onclick = () => d.remove(); m.appendChild(d);
  }
  const _bp = bPick;
  bPick = function (j) {
    const x = B && B.phase === 'q' && B.list[B.i], mine = x && j >= 0 ? optT(x, B.ord[j]) : '', r = _bp.apply(this, arguments);
    if (x && B && B.last === false) (B.malas = B.malas || []).push({ x, mine });
    return r;
  };

  /* En el combate, cuando el rival te pega hace su gesto: el golpe del mazo o del sello cae justo con el impacto */
  window.rivalPega = function (sf, foe, tk, imp) {
    const P = window.presenta && presenta.piezas, u = window.presenta && presenta.ultimo, im = sf && sf.querySelector('img');
    if (window.SIN_PRE || !im || !u || u.k !== foe + tk || !im.offsetHeight) return;
    const r = u.riv, k = im.offsetHeight / 380, e0 = (r.G.ev[0] || [380])[0], v = 1.25, dur = 900 / v, c = r.cv;
    suelta(c); c.className = 'pega'; c.style.cssText = `width:${(r.w + P.MX * 2) * k}px;height:${c.height / c.width * (r.w + P.MX * 2) * k}px;left:${im.offsetLeft - P.MX * k}px;top:${im.offsetTop - P.MT * k}px`;
    const ini = Math.max(0, e0 - imp * v), t0 = performance.now(); r.pinta(ini, 0, 0); sf.appendChild(c); im.style.opacity = '0';
    (function paso(n) { if (!c.isConnected || c.parentNode !== sf) { im.style.opacity = ''; return; } const t = n - t0; if (t > dur) { c.remove(); im.style.opacity = ''; return; } r.pinta(ini + Math.max(0, t) * v, 0, 0); requestAnimationFrame(paso); })(t0);
  };

  /* Al terminar un combate: se deja ver la pantalla y entra el desenlace */
  const _be = bEnd;
  bEnd = function () {
    const r = _be.apply(this, arguments); if (!B || !B.l) return r;
    const win = B.foe <= 0 && B.me > 0, foe = B.l.foe || TT[B.l.tk][2], g = GIROS[B.l.tk];
    desenlace({ win, empate: !win && B.me > 0, tk: B.l.tk, foe, rival: B.l.rival || TT[B.l.tk][3], st: B.me >= 75 ? 3 : B.me >= 50 ? 2 : 1, xp: B.xp || 0, ok: B.ok || 0, n: Math.max(B.i, B.ok || 0), maxc: B.maxc || 0, foePS: B.foe, malas: B.malas || [], frase: win && B.l.giro && g && g.fin ? g.fin.replace(/^[^«]*«|»$/g, '') : '' });
    return r;
  };

  /* Examen final de tema: la misma escena, y al continuar aparece el resultado con lo fallado */
  const _fl = finishL;
  finishL = function () {
    const l = L && L.l, tk = l && (l.id || '').split('_')[0], b = l && l.type === 'boss' && TT[tk] && { win: L.hp <= 10, foePS: L.hp, ok: L.ok || 0, n: L.list.length, maxc: L.maxc || 0 }, x0 = S.xp, r = _fl.apply(this, arguments);
    if (b) desenlace(Object.assign(b, { tk, foe: l.foe, rival: l.name, st: 3, xp: S.xp - x0, malas: [], mudo: true, boton: 'Ver el resultado' }));
    return r;
  };
})();
