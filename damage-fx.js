/*!
 * damage-fx.js · Animación genérica de «recibir daño» para combates RPG pixel art
 * Sin dependencias. No conoce personajes, fondos ni posiciones: todo sale de lo que se le pasa.
 *
 *   <script src="damage-fx.js"></script>            → window.triggerDamageEffect(config)
 *   import { triggerDamageEffect } from './damage-fx.mjs'
 *
 *   triggerDamageEffect({
 *     targetEl: document.querySelector('#rival'),   // quien recibe el golpe (o targetRect)
 *     side: 'enemy',                                // 'player' | 'enemy'
 *     hpBarEl: document.querySelector('#ps-rival'), // opcional: el relleno de la barra
 *     hpBefore: 80, hpAfter: 55,                    // opcionales (sobre hpMax, 100 por defecto)
 *     intensity: 'normal'                           // 'light' | 'normal' | 'heavy'
 *   }).then(() => turnoSiguiente());
 *
 * Otras opciones (todas opcionales):
 *   stageEl    contenedor que tiembla. Por defecto, el [data-dmg-stage] más cercano o el padre del objetivo.
 *   hpMax      PS máximos (100).
 *   hpTextEl   elemento con la cifra de PS; baja a la vez que la barra.
 *   hpText     (valor) => texto de esa cifra. Por defecto, el número.
 *   palette    colores del destello y las chispas, del más claro al más oscuro.
 *   trio       colores [claro, vivo] de las tres esquirlas: rayo, hielo y fuego por defecto.
 *   speed      velocidad (1 = normal, 0.25 = cámara lenta).
 *   zIndex     capa de las chispas dentro del contenedor (5).
 *   attackerEl quien pega: se lanza hacia el objetivo antes del impacto.
 *   reach      tamaño del impacto (1). Conviene 1.5-2 si el objetivo es pequeño.
 *   hold       pausa en ms con la estrella abierta, para que el golpe pese (0).
 *   ring, rays onda y rayos de píxel alrededor del impacto (no).
 *   label      texto que salta del objetivo, p. ej. '−15'; labelTop, una línea encima. Clase .dmgfx-label.
 *   labelMin   px libres por arriba, para no tapar un marcador (26).
 *   faint      true: al acabar, el objetivo cae y desaparece.
 *   onPhase    (fase) => {}   'attack' (solo con attackerEl) | 'impact' | 'recoil' | 'drain' | 'end'. Para sonidos o vibración.
 *   onHp       (valor, porcentaje) => {}   en cada paso de la bajada. Para cambiar el color de la barra.
 *   onFrame    ({ t, phase, knockX, shakeX, shakeY, tint }) => {}   para juegos que pintan en canvas.
 *
 * Devuelve una promesa que se cumple al acabar, con .cancel() para cortarla (la barra queda en su valor final).
 * Si la persona tiene activado «reducir movimiento», no hay sacudida, retroceso ni destellos: solo un tinte y la barra.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DamageFX = api;
  root.triggerDamageEffect = api.triggerDamageEffect;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* Tiempos en milisegundos */
  const TIME = {
    lead: 190,
    holdAt: 62,
    lungeBack: 240,
    impactEnd: 120,
    recoilEnd: 450,
    shakeEnd: 380,
    sparksEnd: 340,
    drainStart: 380,
    drainMin: 320,
    drainMax: 900
  };

  /* knock: parte del ancho del objetivo · shake: píxeles · star: tamaño del destello respecto al objetivo
     flash: opacidad del fogonazo sobre todo el escenario · tint: seis pasos entre 120 y 450 ms */
  const LEVELS = {
    light:  { knock: 0.07, shake: 2, star: 0.34, sparks: 8,  flash: 0,    tint: ['white', null, 'red', null, null, null] },
    normal: { knock: 0.13, shake: 4, star: 0.46, sparks: 14, flash: 0.14, tint: ['white', null, 'red', null, 'red', null] },
    heavy:  { knock: 0.20, shake: 7, star: 0.62, sparks: 24, flash: 0.34, tint: ['white', null, 'red', null, 'red', null] }
  };

  const PALETTE = ['#ffffff', '#fff3a6', '#ffd23f', '#ff9a2e'];
  /* Rayo, hielo y fuego: una pareja [claro, vivo] por esquirla */
  const TRIO = [['#fff3a6', '#ffd21f'], ['#d6f4ff', '#3fa9ff'], ['#ffc79a', '#ff4a26']];
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ───────── Línea de tiempo: funciones puras, sin DOM ───────── */

  /* Retroceso de 0 a 1: salida rápida, pausa y vuelta con un pequeño rebote */
  function knockAt(t) {
    const p = (t - TIME.impactEnd) / (TIME.recoilEnd - TIME.impactEnd);
    if (p <= 0 || p >= 1) return 0;
    if (p < 0.2) return 1 - Math.pow(1 - p / 0.2, 3);
    if (p < 0.45) return 1;
    const q = (p - 0.45) / 0.55;
    return Math.pow(1 - q, 2) * Math.cos(q * Math.PI * 1.4);
  }

  /* Embestida de quien pega: coge impulso hacia atrás, sale disparado y vuelve. t en ms; el impacto es t = 0 */
  function lungeAt(t) {
    const p = t / TIME.lead + 1;
    if (p <= 0) return 0;
    if (p < 0.5) return -0.3 * Math.sin(p * Math.PI);
    if (p < 1) return -0.3 + 1.3 * Math.pow((p - 0.5) / 0.5, 2);
    const q = t / TIME.lungeBack;
    return q >= 1 ? 0 : 1 - q * q * (3 - 2 * q);
  }

  /* Sacudida a saltos (sin suavizar), que se apaga en seis pasos */
  function shakeAt(t, amp) {
    const p = (t - TIME.impactEnd) / (TIME.shakeEnd - TIME.impactEnd);
    if (p < 0 || p >= 1) return [0, 0];
    const i = Math.floor(p * 6), fade = 1 - i / 6;
    return [Math.round((i % 2 ? -1 : 1) * amp * fade), Math.round((i % 3 - 1) * amp * 0.5 * fade)];
  }

  function tintAt(t, steps) {
    const p = (t - TIME.impactEnd) / (TIME.recoilEnd - TIME.impactEnd);
    return p < 0 || p >= 1 ? null : steps[Math.floor(p * steps.length)];
  }

  function sampleDamage(t, level, side, reduced) {
    const phase = t < TIME.impactEnd ? 'impact' : t < TIME.recoilEnd ? 'recoil' : 'drain';
    if (reduced) {
      return { t, phase, knock: 0, shakeX: 0, shakeY: 0, tint: t >= TIME.impactEnd && t < 330 ? 'red' : null };
    }
    const [shakeX, shakeY] = shakeAt(t, level.shake);
    return { t, phase, knock: knockAt(t) * (side === 'player' ? -1 : 1), shakeX, shakeY, tint: tintAt(t, level.tint) };
  }

  /* ───────── Tintes blanco y rojo: conservan el detalle y la transparencia del sprite ───────── */
  function ensureFilters() {
    if (document.getElementById('dmgfx-white')) return;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;pointer-events:none';
    const add = (id, matrix) => {
      const f = document.createElementNS(SVG_NS, 'filter'), m = document.createElementNS(SVG_NS, 'feColorMatrix');
      f.id = id;
      f.setAttribute('color-interpolation-filters', 'sRGB');
      m.setAttribute('type', 'matrix');
      m.setAttribute('values', matrix);
      f.appendChild(m);
      svg.appendChild(f);
    };
    add('dmgfx-white', '.1 .2 .05 0 .8  .1 .2 .05 0 .8  .1 .2 .05 0 .74  0 0 0 1 0');
    add('dmgfx-red', '.2 .35 .1 0 .5  .08 .16 .04 0 .06  .08 .16 .04 0 .08  0 0 0 1 0');
    document.body.appendChild(svg);
  }

  /* ───────── Chispas y destello: un canvas a baja resolución, ampliado sin suavizar ───────── */
  function createSparks(host, box, center, size, level, colors, trio, zIndex, extra) {
    const px = clamp(Math.round(size / 40), 2, 4);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(box.width / px));
    canvas.height = Math.max(1, Math.ceil(box.height / px));
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `position:${host === document.body ? 'fixed' : 'absolute'};left:0;top:0;margin:0;` +
      `width:${canvas.width * px}px;height:${canvas.height * px}px;max-width:none;max-height:none;` +
      `pointer-events:none;image-rendering:pixelated;border-radius:inherit;z-index:${zIndex}`;
    host.appendChild(canvas);

    const g = canvas.getContext('2d');
    const cx = Math.round(center.x / px), cy = Math.round(center.y / px);
    const radius = Math.max(4, size * level.star / px);
    const dot = (x, y, s, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), s, s); };
    /* Triángulo relleno que apunta hacia fuera */
    const shard = (x, y, angle, r, c) => {
      const v = [0, 2.5, -2.5].map(k => [x + Math.cos(angle + k) * r, y + Math.sin(angle + k) * r]);
      const side = (p, q, m, n) => (q[0] - p[0]) * (n - p[1]) - (q[1] - p[1]) * (m - p[0]);
      const R = Math.ceil(r);
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
        const e = [0, 1, 2].map(k => side(v[k], v[(k + 1) % 3], x + i, y + j));
        if (e.every(k => k >= 0) || e.every(k => k <= 0)) dot(x + i, y + j, 1, c);
      }
    };

    /* Las tres esquirlas salen a 120 grados. Cada chispa toma el color de la que le queda más cerca */
    const turn = Math.random() * 0.6 - 0.3, third = Math.PI * 2 / 3;
    const nearest = a => ((Math.round((a + Math.PI / 2 - turn) / third) % 3) + 3) % 3;
    const sparks = Array.from({ length: level.sparks }, (_, i) => (i + Math.random() * 0.8) / level.sparks * Math.PI * 2).map(angle => ({
      angle,
      hue: trio[nearest(angle) % trio.length],
      reach: radius * (0.9 + Math.random() * 1.1),
      born: Math.random() * 40,
      life: 180 + Math.random() * (TIME.sparksEnd - 220),
      big: Math.random() < 0.4
    }));

    /* Estrella de cuatro puntas largas y cuatro cortas */
    function star(r, grow) {
      const R = Math.ceil(r);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d = Math.hypot(x, y), a = Math.atan2(y, x);
        const long = Math.pow(Math.abs(Math.cos(2 * a)), 7), short = Math.pow(Math.abs(Math.sin(2 * a)), 7) * 0.6;
        const edge = r * (0.26 + 0.74 * Math.max(long, short));
        if (d > edge) continue;
        const k = d / edge;
        if (grow > 0.66 && k < 0.45) continue;
        dot(cx + x, cy + y, 1, colors[k < 0.55 ? 0 : k < 0.8 ? 1 : 2] || colors[0]);
      }
    }

    /* Tres esquirlas triangulares, cada una con su color y su estela */
    function shards(p) {
      const far = radius * (0.35 + 1.25 * (1 - Math.pow(1 - p, 2.4))), r = Math.max(1.5, radius * 0.34 * (1 - p * 0.75));
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + turn + i * third, [pale, vivid] = trio[i % trio.length];
        const at = d => [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
        const [x2, y2] = at(far - r * 1.7), [x1, y1] = at(far);
        if (p < 0.8) shard(x2, y2, a, r * 0.6, pale);
        shard(x1, y1, a, r, vivid);
        if (p < 0.75) shard(x1, y1, a, r * 0.45, p < 0.35 ? '#ffffff' : pale);
      }
    }

    /* Onda: un aro de píxeles que crece y se deshace */
    function ring(p) {
      const r = radius * (0.6 + 1.5 * (1 - Math.pow(1 - p, 2))), n = Math.ceil(r * 6.3), s = p < 0.45 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        if (p > 0.4 && i % 4 > (p > 0.7 ? 0 : 1)) continue;
        const a = i / n * Math.PI * 2;
        dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, s, colors[p < 0.35 ? 0 : p < 0.65 ? 1 : 2] || colors[0]);
      }
    }
    /* Rayos: líneas que salen disparadas hacia fuera */
    const beams = Array.from({ length: 12 }, (_, i) => [(i + Math.random() * 0.7) / 12 * Math.PI * 2, 0.8 + Math.random() * 0.7]);
    function rays(p) {
      for (const [a, k] of beams) {
        const d0 = radius * (1.05 + 1.5 * p), d1 = d0 + radius * k * (1 - p);
        for (let d = d0; d < d1; d++) dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, d < d0 + (d1 - d0) * 0.5 ? 2 : 1, colors[d < d0 + (d1 - d0) * 0.6 ? 0 : 1] || colors[0]);
      }
    }

    return {
      clear() { g.clearRect(0, 0, canvas.width, canvas.height); },
      draw(t) {
        g.clearRect(0, 0, canvas.width, canvas.height);
        if (t < TIME.impactEnd) {
          const p = t / TIME.impactEnd;
          if (level.flash) {
            g.globalAlpha = level.flash * (1 - p);
            g.fillStyle = colors[1] || colors[0];
            g.fillRect(0, 0, canvas.width, canvas.height);
            g.globalAlpha = 1;
          }
          star(radius * (p < 0.25 ? 0.55 : p < 0.66 ? 1 : 1.2), p);
        }
        if (extra.ring && t > 50 && t < 320) ring((t - 50) / 270);
        if (extra.rays && t > 20 && t < 210) rays((t - 20) / 190);
        if (t > 45 && t < 280) shards((t - 45) / 235);
        for (const s of sparks) {
          const p = (t - s.born) / s.life;
          if (p <= 0 || p >= 1) continue;
          const d = radius * 0.25 + s.reach * (1 - Math.pow(1 - p, 2.2));
          const x = cx + Math.cos(s.angle) * d, y = cy + Math.sin(s.angle) * d + p * p * radius * 0.35;
          const c = p < 0.2 ? colors[0] : p < 0.45 ? s.hue[0] : s.hue[1];
          if (s.big && p < 0.55) { dot(x - 1, y, 3, c); dot(x, y - 1, 1, c); dot(x, y + 3, 1, c); }
          else dot(x, y, p < 0.7 ? 2 : 1, c);
        }
      },
      /* Solo cuando no hay elemento que teñir (targetRect): trama de puntos sobre el recuadro */
      stipple(rect, tint) {
        const w = rect.width / px / 2, h = rect.height / px / 2;
        for (let y = -Math.floor(h); y < h; y++) for (let x = -Math.floor(w); x < w; x++) {
          if ((x + y) & 1 || (x * x) / (w * w) + (y * y) / (h * h) > 1) continue;
          dot(cx + x, cy + y, 1, tint === 'red' ? '#ff3b3b' : '#ffffff');
        }
      },
      remove() { canvas.remove(); }
    };
  }

  /* ───────── Contenedor: suma las sacudidas de los golpes que coincidan y lo deja como estaba ───────── */
  const stages = new Map();
  function holdStage(el) {
    let s = stages.get(el);
    if (!s) {
      const cs = getComputedStyle(el);
      s = {
        users: new Map(),
        inline: { translate: el.style.translate, scale: el.style.scale, position: el.style.position, transition: el.style.transition },
        framed: cs.overflowX !== 'visible'
      };
      if (cs.position === 'static') el.style.position = 'relative';
      stages.set(el, s);
    }
    return s;
  }
  function moveStage(el, s, key, x, y, amp) {
    s.users.set(key, [x, y, amp]);
    let X = 0, Y = 0, A = 0;
    s.users.forEach(u => { X += u[0]; Y += u[1]; if (u[0] || u[1]) A = Math.max(A, u[2]); });
    if (!A) { el.style.translate = s.inline.translate; el.style.scale = s.inline.scale; return; }
    el.style.transition = 'none';
    el.style.translate = `${X}px ${Y}px`;
    /* Si el contenedor recorta lo que sobresale, se amplía lo justo para que no asome el borde */
    if (s.framed) el.style.scale = (1 + 2 * A / Math.max(120, el.offsetWidth)).toFixed(4);
  }
  function releaseStage(el, s, key) {
    s.users.delete(key);
    if (s.users.size) return;
    Object.assign(el.style, s.inline);
    stages.delete(el);
  }

  /* ───────── Función principal ───────── */
  /* Un golpe nuevo sobre el mismo objetivo sustituye al anterior. Sin elemento, se distingue por contenedor y bando */
  const running = new Map(), byRect = { player: new Map(), enemy: new Map() };

  function triggerDamageEffect(config) {
    const c = Object.assign({ side: 'enemy', intensity: 'normal', hpMax: 100, speed: 1, reach: 1, hold: 0, labelMin: 26, zIndex: 5, palette: PALETTE, trio: TRIO }, config);
    const target = c.targetEl || null;
    if (!target && !c.targetRect) throw new TypeError('triggerDamageEffect: hace falta targetEl o targetRect');

    const key = target || c.stageEl || document.body;
    const pool = target ? running : byRect[c.side] || byRect.enemy;
    if (pool.has(key)) pool.get(key).cancel();

    const level = LEVELS[c.intensity] || LEVELS.normal;
    const reduced = typeof POCO === 'boolean' ? POCO : typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stage = c.stageEl || (target && (target.closest('[data-dmg-stage]') || target.parentElement)) || null;
    const host = stage || document.body;
    const id = {};
    ensureFilters();

    /* Medidas: siempre las reales en el momento del golpe, aunque el contenedor esté escalado */
    const rect = target ? target.getBoundingClientRect() : c.targetRect;
    const rx = rect.left !== undefined ? rect.left : rect.x, ry = rect.top !== undefined ? rect.top : rect.y;
    let box = { width: innerWidth, height: innerHeight }, ox = 0, oy = 0, zoom = 1, held = null;
    if (stage) {
      held = holdStage(stage);
      const sr = stage.getBoundingClientRect();
      zoom = sr.width / stage.offsetWidth || 1;
      box = { width: stage.clientWidth, height: stage.clientHeight };
      ox = sr.left + stage.clientLeft * zoom;
      oy = sr.top + stage.clientTop * zoom;
    }
    const w = rect.width / zoom, h = rect.height / zoom;
    const center = { x: (rx - ox) / zoom + w / 2, y: (ry - oy) / zoom + h / 2 };
    const size = (Math.min(w, h) || 48) * c.reach;
    const knockPx = clamp(size * level.knock, 3, 40);
    const fx = reduced ? null : createSparks(host, box, center, size, level, c.palette, c.trio, c.zIndex, { ring: c.ring, rays: c.rays });

    /* Objetivo: se guarda su estilo para devolverlo intacto */
    let saved = null, baseFilter = '', baseMove = ['0px', '0px'];
    if (target) {
      const cs = getComputedStyle(target);
      saved = { translate: target.style.translate, filter: target.style.filter, transition: target.style.transition };
      baseFilter = cs.filter && cs.filter !== 'none' ? cs.filter + ' ' : '';
      if (cs.translate && cs.translate !== 'none') { const m = cs.translate.split(' '); baseMove = [m[0], m[1] || '0px']; }
      target.style.transition = 'none';
    }

    /* Quien pega: dirección y distancia de la embestida, según dónde está el objetivo */
    const attacker = !reduced && c.attackerEl && c.attackerEl !== target ? c.attackerEl : null;
    const lead = attacker ? TIME.lead : 0, hold = reduced ? 0 : c.hold;
    let lunge = null;
    if (attacker) {
      const a = attacker.getBoundingClientRect(), dx = rx + rect.width / 2 - a.left - a.width / 2, dy = ry + rect.height / 2 - a.top - a.height / 2;
      const d = Math.hypot(dx, dy) || 1, far = clamp(d / zoom * 0.3, 26, 62);
      lunge = { x: dx / d * far, y: dy / d * far * (dy > 0 ? 0.6 : 0.1), translate: attacker.style.translate, transition: attacker.style.transition };
      attacker.style.transition = 'none';
    }
    function moveAttacker(t) {
      if (!attacker) return;
      const k = lungeAt(t);
      attacker.style.translate = k ? `${Math.round(lunge.x * k)}px ${Math.round(lunge.y * k)}px` : lunge.translate;
    }

    /* Número de daño: salta desde la cabeza del objetivo, bota y se va */
    function popLabel() {
      if (!c.label && !c.labelTop) return;
      const el = document.createElement('div');
      el.className = 'dmgfx-label ' + c.side + ' ' + c.intensity;
      el.setAttribute('aria-hidden', 'true');
      if (c.labelTop) { const b = document.createElement('b'); b.textContent = c.labelTop; el.appendChild(b); }
      if (c.label) { const n = document.createElement('span'); n.textContent = c.label; el.appendChild(n); }
      el.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;text-align:center;z-index:${c.zIndex + 1}`;
      host.appendChild(el);
      const W = el.offsetWidth, H = el.offsetHeight;
      let x = center.x - W / 2, y = center.y - h * 0.5 - H * 0.92;
      /* Sin sitio por encima de la cabeza, el número sale al lado para no taparle la cara */
      if (y < 26 && w < box.width * 0.4) { x = center.x + w / 2 - 4; if (x + W > box.width - 6) x = center.x - w / 2 - W + 4; y = center.y - h * 0.42; }
      x = clamp(x, 8, Math.max(8, box.width - W - 18));
      y = clamp(y, c.labelMin, Math.max(c.labelMin, box.height - H - 30));
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      /* Al crecer no se sale por el lado que tiene pegado */
      el.style.transformOrigin = x + W * 1.15 > box.width - 18 ? '100% 50%' : x - W * 0.15 < 8 ? '0 50%' : '50% 50%';
      const steps = reduced
        ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [{ opacity: 0, transform: 'translateY(16px) scale(.4)' }, { opacity: 1, transform: 'translateY(-16px) scale(1.3)', offset: 0.1 },
          { transform: 'translateY(0) scale(1)', offset: 0.2 }, { transform: 'translateY(-6px) scale(1)', offset: 0.27 }, { transform: 'translateY(0) scale(1)', offset: 0.34 },
          { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.82 }, { opacity: 0, transform: 'translateY(-14px) scale(1)' }];
      const a = el.animate(steps, { duration: 1150 / c.speed, easing: 'ease-out', fill: 'both' });
      a.onfinish = a.oncancel = () => el.remove();
    }

    /* Barra de PS */
    const bar = c.hpBarEl || null, max = c.hpMax || 100;
    const hasHp = Number.isFinite(c.hpAfter);
    const to = hasHp ? clamp(c.hpAfter, 0, max) : 0;
    let from = to;
    if (Number.isFinite(c.hpBefore)) from = clamp(c.hpBefore, 0, max);
    else if (hasHp && bar && bar.parentElement) from = clamp(bar.getBoundingClientRect().width / (bar.parentElement.clientWidth * zoom || 1) * max, 0, max);
    const drain = hasHp && from !== to ? clamp(Math.abs(from - to) / max * 1800, TIME.drainMin, TIME.drainMax) : 0;
    const barTransition = bar ? bar.style.transition : '';
    if (bar && hasHp) bar.style.transition = 'none';
    function setHp(v) {
      if (!hasHp) return;
      const pct = v / max * 100;
      if (bar) bar.style.width = pct.toFixed(2) + '%';
      if (c.hpTextEl) c.hpTextEl.textContent = c.hpText ? c.hpText(Math.round(v)) : String(Math.round(v));
      if (c.onHp) c.onHp(v, pct);
    }
    setHp(from);

    const total = Math.max(TIME.recoilEnd, drain ? TIME.drainStart + drain : 0);
    let raf = 0, timer = 0, t0 = null, phase = '', ended = false, resolve;
    const promise = new Promise(ok => { resolve = ok; });

    function setPhase(name) {
      if (name === phase) return;
      phase = name;
      if (name === 'impact') popLabel();
      if (c.onPhase) c.onPhase(name);
    }

    /* Tiempo real a tiempo del golpe: primero la embestida (negativo) y luego el impacto, que se detiene un momento */
    const hitTime = real => { const t = real - lead; return t < TIME.holdAt ? t : t < TIME.holdAt + hold ? TIME.holdAt : t - hold; };
    function attackFrame(t) {
      setPhase('attack');
      moveAttacker(t);
      if (fx) fx.clear();
      if (c.onFrame) c.onFrame({ t, phase: 'attack', knockX: 0, shakeX: 0, shakeY: 0, tint: null });
    }

    function frame(t, real) {
      const s = sampleDamage(t, level, c.side, reduced);
      const knockX = Math.round(s.knock * knockPx);
      if (hold && t === TIME.holdAt) { s.shakeX = Math.floor(real / 34) % 2 ? level.shake : -level.shake; s.shakeY = Math.floor(real / 34) % 3 - 1; }
      moveAttacker(real - lead);
      if (s.phase !== 'drain' || drain) setPhase(s.phase);
      if (target) {
        target.style.translate = knockX ? `calc(${baseMove[0]} + ${knockX}px) ${baseMove[1]}` : saved.translate;
        target.style.filter = s.tint ? `${baseFilter}url(#dmgfx-${s.tint})` : saved.filter;
      }
      if (stage) moveStage(stage, held, id, s.shakeX, s.shakeY, level.shake);
      if (fx) {
        fx.draw(t);
        if (!target && s.tint && !c.onFrame) fx.stipple({ width: w, height: h }, s.tint);
      }
      if (drain && t >= TIME.drainStart) {
        const p = clamp((t - TIME.drainStart) / drain, 0, 1);
        setHp(from + (to - from) * (1 - Math.pow(1 - p, 1.6)));
      }
      if (c.onFrame) c.onFrame({ t, phase: s.phase, knockX, shakeX: s.shakeX, shakeY: s.shakeY, tint: s.tint });
    }

    function end(cancelled) {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      if (pool.get(key) === handle) pool.delete(key);
      if (target) Object.assign(target.style, saved);
      if (attacker) { attacker.style.translate = lunge.translate; attacker.style.transition = lunge.transition; }
      if (stage) releaseStage(stage, held, id);
      if (fx) fx.remove();
      setHp(to);
      if (bar && hasHp) { void bar.offsetWidth; bar.style.transition = barTransition; }
      if (c.onFrame) c.onFrame({ t: total, phase: 'end', knockX: 0, shakeX: 0, shakeY: 0, tint: null });
      if (!cancelled && c.faint && target) {
        if (reduced) target.style.visibility = 'hidden';
        else target.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 6%', opacity: 1, offset: 0.3 }, { translate: '0 55%', opacity: 0 }], { duration: 520 / c.speed, easing: 'ease-in', fill: 'forwards' });
      }
      setPhase('end');
      resolve({ cancelled });
    }

    function tick(now) {
      if (ended) return;
      if (target && !target.isConnected) return end(true);
      if (t0 === null) t0 = now;
      const t = (now - t0) * c.speed;
      if (t >= total + lead + hold) return end(false);
      const u = hitTime(t);
      if (u < 0) attackFrame(u); else frame(u, t);
      raf = requestAnimationFrame(tick);
    }

    const handle = { cancel: () => end(true) };
    pool.set(key, handle);
    promise.cancel = handle.cancel;
    if (lead) attackFrame(-lead); else frame(0, 0);
    raf = requestAnimationFrame(tick);
    /* Con la pestaña oculta no hay fotogramas: esto asegura que la promesa se cumple igual */
    timer = setTimeout(() => end(false), (total + lead + hold) / c.speed + 1500);
    return promise;
  }

  return { triggerDamageEffect, sampleDamage, lungeAt, LEVELS, TIME, PALETTE, TRIO };
});
