/* Presentación del rival antes de cada combate: entra en silueta, hace su gesto (mazo, balanza, sello, lupa...) y os ponéis cara a cara.
   No usa imágenes nuevas: cada personaje se recorta en piezas (cabeza, brazo, objeto) de su propio dibujo y se mueve a fotogramas.
   presenta({tk, foe, rival, clave}, montar): montar() pinta la pantalla del combate cuando la escena ya la tapa. */
(function () {
  'use strict';

  /* ===== Piezas de cada personaje. Coordenadas sobre el dibujo a 380 px de alto =====
     g: gesto · brazo/obj: pol = contorno que se recorta, piv = punto de giro, r = radio que no se borra del cuerpo, tras = [contorno, color] de lo que hay detrás
     obj cuelga del brazo · cab: cabeza, cue = cuello que asoma · ojos: rectángulos para el parpadeo · pt: puntos donde salen los destellos */
  const PIEL = '#d99f7b';
  const RIG = {
    npc_inspector: { g: 'libro', brazo: { pol: [0, 114, 36, 114, 53, 128, 53, 200, 40, 200, 12, 182, 0, 160], piv: [48, 170], r: 0 }, cab: { pol: [66, 0, 122, 0, 121, 50, 112, 60, 104, 68, 92, 72, 82, 66, 72, 52, 67, 44], piv: [96, 70], cue: [80, 54, 112, 54, 110, 70, 84, 74] }, ojos: [[75, 37, 10, 6], [97, 37, 10, 6]], pt: [[28, 160], [90, 40]] },
    boss_g1: { g: 'pluma', brazo: { pol: [80, 138, 117, 138, 125, 152, 126, 176, 104, 179, 78, 177], piv: [118, 164], r: 0, tras: [[76, 134, 130, 134, 130, 182, 76, 182], '#262b39'] }, cab: { pol: [58, 0, 118, 0, 117, 54, 108, 60, 106, 68, 98, 76, 84, 78, 72, 66, 60, 52], piv: [90, 76], cue: [76, 60, 106, 60, 104, 74, 80, 80] }, ojos: [[71, 37, 10, 6], [94, 37, 11, 6]], pt: [[83, 172], [98, 42]] },
    boss_g2: { g: 'senala', brazo: { pol: [0, 50, 50, 66, 112, 77, 119, 121, 100, 123, 36, 110, 0, 100], piv: [112, 98], r: 13 }, cab: { pol: [108, 0, 190, 0, 190, 60, 182, 76, 168, 74, 160, 78, 148, 80, 138, 78, 124, 66, 110, 50], piv: [154, 80], cue: [138, 62, 170, 62, 168, 84, 142, 82] }, ojos: [[125, 46, 10, 7], [147, 46, 11, 7]], pt: [[2, 58]] },
    boss_g3: { g: 'mazo', brazo: { pol: [0, 18, 50, 18, 72, 77, 92, 84, 118, 82, 124, 130, 95, 131, 55, 128, 30, 95, 0, 68], piv: [118, 104], r: 13 }, cab: { pol: [134, 0, 210, 0, 210, 40, 196, 66, 186, 72, 182, 78, 172, 74, 160, 80, 150, 76, 140, 60, 134, 30], piv: [168, 80], cue: [150, 60, 184, 60, 184, 80, 156, 80] }, ojos: [[143, 44, 10, 7], [164, 44, 13, 7]], pt: [[14, 58]] },
    boss_g4: { g: 'porte', brazo: { pol: [0, 62, 32, 86, 62, 86, 62, 129, 35, 128, 10, 113, 0, 101], piv: [63, 106], r: 8 }, cab: { pol: [80, 0, 143, 0, 143, 56, 132, 64, 124, 62, 120, 70, 106, 73, 96, 70, 84, 52], piv: [110, 72], cue: [98, 54, 126, 54, 124, 74, 98, 76] }, ojos: [[87, 37, 12, 7], [109, 37, 12, 7]], pt: [[124, 112], [116, 138], [132, 138], [2, 68]] },
    boss_g4_felipe: { g: 'porte', cab: { pol: [34, 0, 98, 0, 97, 54, 86, 64, 80, 72, 66, 77, 54, 74, 42, 60, 36, 50], piv: [66, 76], cue: [52, 60, 86, 60, 84, 72, 56, 78] }, ojos: [[45, 37, 10, 6], [66, 37, 12, 6]], pt: [[80, 110], [79, 124], [50, 139]] },
    boss_g5: { g: 'reloj', brazo: { pol: [0, 88, 34, 88, 52, 112, 62, 126, 64, 168, 50, 171, 42, 178, 20, 180, 8, 160, 0, 130], piv: [58, 154], r: 14 }, cab: { pol: [74, 0, 140, 0, 138, 52, 126, 62, 122, 72, 110, 78, 98, 78, 86, 68, 76, 50], piv: [110, 76], cue: [96, 60, 126, 58, 126, 74, 98, 80] }, ojos: [[83, 40, 10, 7], [104, 40, 11, 7]], pt: [[20, 110], [42, 126]] },
    boss_g6: { g: 'balanza', obj: { pol: [0, 108, 42, 104, 42, 97, 54, 97, 58, 106, 98, 110, 98, 182, 0, 182], piv: [48, 92], r: 0, cond: (r, g, b, x, y) => y > 132 || x < 60 || (r - b > 26 && r < 252), tras: [[56, 96, 96, 96, 96, 127, 56, 127], '#cfc8da'] }, brazo: { pol: [0, 48, 60, 48, 70, 72, 94, 78, 126, 84, 128, 132, 60, 132, 60, 184, 0, 184], piv: [126, 106], r: 13 }, ojos: [[151, 40, 9, 7], [174, 40, 12, 7]], pt: [[48, 56], [18, 170], [77, 170]] },
    boss_e1: { g: 'senala', brazo: { pol: [0, 54, 40, 76, 72, 79, 78, 122, 25, 119, 0, 107], piv: [72, 100], r: 13 }, cab: { pol: [62, 0, 142, 0, 140, 40, 132, 72, 124, 76, 110, 78, 100, 81, 88, 76, 74, 62, 62, 34], piv: [108, 80], cue: [96, 62, 126, 62, 124, 82, 100, 82] }, ojos: [[80, 48, 11, 7], [103, 48, 11, 7]], pt: [[3, 62]] },
    boss_e2: { g: 'ensena', brazo: { pol: [0, 56, 58, 56, 58, 92, 36, 110, 42, 122, 58, 134, 62, 148, 50, 160, 34, 161, 18, 150, 0, 118], piv: [47, 144], r: 11 }, cab: { pol: [74, 0, 148, 0, 147, 54, 136, 64, 128, 76, 112, 84, 98, 84, 86, 74, 76, 54], piv: [112, 82], cue: [96, 66, 130, 62, 130, 78, 100, 86] }, ojos: [[87, 43, 9, 7], [111, 43, 11, 7]], pt: [[40, 72]] },
    boss_e3: { g: 'senala', brazo: { pol: [0, 74, 38, 92, 66, 88, 76, 134, 45, 135, 18, 121, 0, 114], piv: [68, 110], r: 13 }, cab: { pol: [58, 0, 132, 0, 132, 58, 124, 70, 116, 82, 104, 86, 92, 80, 84, 84, 74, 72, 62, 44], piv: [100, 84], cue: [88, 66, 114, 68, 112, 86, 92, 88] }, ojos: [[90, 49, 11, 7], [112, 49, 12, 7]], pt: [[2, 78], [186, 110]] },
    boss_e4: { g: 'lupa', brazo: { pol: [0, 53, 30, 53, 38, 92, 42, 112, 52, 122, 63, 128, 67, 146, 60, 157, 48, 159, 22, 140, 10, 105, 0, 86], piv: [57, 145], r: 14 }, cab: { pol: [66, 0, 144, 0, 144, 60, 134, 70, 120, 70, 112, 74, 104, 78, 92, 78, 80, 66, 66, 42], piv: [104, 76], cue: [92, 60, 120, 58, 118, 76, 96, 80] }, ojos: [[78, 44, 10, 9], [103, 44, 11, 9]], pt: [[14, 70]] },
    boss_e5: { g: 'sello', txt: 'APREMIO', brazo: { pol: [0, 75, 56, 75, 54, 112, 66, 118, 80, 126, 86, 142, 74, 158, 55, 158, 38, 147, 0, 132], piv: [72, 141], r: 17 }, cab: { pol: [92, 0, 154, 0, 153, 52, 142, 60, 138, 68, 124, 74, 112, 74, 102, 62, 94, 44], piv: [124, 74], cue: [110, 58, 142, 56, 142, 72, 114, 78] }, pt: [[20, 140], [128, 40]] },
    npc_magistrado: { g: 'mazo', brazo: { pol: [0, 62, 46, 62, 50, 100, 58, 126, 80, 128, 86, 165, 60, 167, 36, 152, 26, 118, 0, 102], piv: [73, 150], r: 16 }, cab: { pol: [96, 0, 156, 0, 155, 52, 146, 56, 142, 66, 128, 73, 114, 70, 104, 54, 98, 50], piv: [126, 70], cue: [110, 56, 146, 54, 142, 72, 114, 74] }, ojos: [[106, 36, 11, 7], [129, 36, 11, 7]], pt: [[10, 92]] },
    npc_controlador: { g: 'sello', txt: 'VISTO', brazo: { pol: [0, 66, 46, 66, 44, 112, 56, 122, 72, 132, 74, 150, 56, 165, 40, 163, 18, 133, 0, 119], piv: [60, 149], r: 17 }, cab: { pol: [80, 0, 142, 0, 141, 52, 132, 60, 130, 68, 118, 76, 104, 76, 92, 64, 82, 50], piv: [114, 74], cue: [98, 60, 132, 56, 130, 72, 102, 80] }, ojos: [[91, 38, 11, 7], [114, 38, 12, 7]], pt: [[14, 114], [98, 42]] },
    npc_dani: { g: 'agita', brazo: { pol: [0, 80, 34, 92, 40, 116, 58, 132, 72, 146, 74, 172, 60, 177, 46, 175, 26, 149, 6, 126], piv: [60, 160], r: 15 }, cab: { pol: [74, 0, 155, 0, 154, 62, 144, 72, 136, 80, 124, 90, 110, 92, 98, 84, 88, 66, 76, 40], piv: [118, 90], cue: [100, 74, 138, 70, 136, 92, 104, 96] }, ojos: [[91, 48, 12, 12], [119, 48, 13, 12]], pt: [[3, 84]] },
    npc_llanos: { g: 'ensena', brazo: { pol: [0, 58, 55, 58, 52, 102, 44, 118, 58, 130, 70, 150, 62, 167, 48, 165, 30, 141, 16, 108], piv: [58, 152], r: 14 }, ojos: [[73, 47, 11, 9], [98, 44, 13, 10]], pt: [[30, 74]] },
    prof_fran: { g: 'agita', ojos: [], pt: [[10, 84]] },
    prof_paco: { g: 'gafas', ojos: [], pt: [[88, 52]] },
    prof_fran_piz: { g: 'pizarra', brazo: { pol: [66, 76, 84, 76, 106, 96, 109, 126, 130, 139, 147, 134, 148, 166, 125, 171, 105, 161, 92, 134, 72, 123, 72, 98], piv: [134, 156], r: 10, tras: [[60, 70, 132, 70, 134, 176, 60, 176], '#e4eaef'] }, cab: { pol: [144, 0, 234, 0, 234, 64, 222, 74, 212, 82, 208, 92, 196, 100, 182, 100, 168, 90, 158, 74, 146, 64], piv: [190, 96], cue: [172, 80, 210, 78, 208, 104, 174, 106] }, ojos: [[164, 46, 11, 8], [189, 46, 12, 8]], pt: [[70, 80]] },
    prof_paco_piz: { g: 'gafas', brazo: { pol: [130, 42, 162, 42, 163, 54, 169, 56, 169, 67, 152, 80, 151, 92, 147, 96, 145, 118, 152, 150, 110, 151, 103, 128, 112, 98, 128, 82], piv: [140, 138], r: 12, tras: [[100, 80, 131, 80, 131, 152, 100, 152], '#dfe6ec'] }, ojos: [[171, 47, 11, 13], [198, 47, 11, 13]], pt: [[190, 50]] }
  };

  /* ===== Gestos. K(u, t0,v0, t1,v1...) = valor por tramos; u en ms desde que se descubre al rival (negativo mientras entra) ===== */
  function K(u, ...p) {
    if (u <= p[0]) return p[1];
    for (let i = 2; i < p.length; i += 2) if (u <= p[i]) { const q = (u - p[i - 2]) / (p[i] - p[i - 2]); return p[i - 1] + (p[i + 1] - p[i - 1]) * q; }
    return p[p.length - 1];
  }
  /* ev: [ms, efecto, punto, pieza, sonido] */
  const GES = {
    senala: { e: u => ({ brazo: K(u, 0, -48, 220, -60, 380, 9, 480, 0), cab: K(u, 0, 3, 220, 5, 380, -3, 620, 0), dy: K(u, 0, 2, 220, 5, 380, -3, 560, 0) }), ev: [[390, 'zas', 0, 'brazo', 'zas']] },
    mazo: { e: u => ({ brazo: K(u, 0, -6, 250, 16, 370, -38, 470, -20, 560, -14, 670, -38, 860, -38, 1060, 0), cab: K(u, 0, 0, 250, -3, 370, 4, 860, 3, 1060, 0), dy: K(u, 0, 0, 250, -4, 370, 5, 560, 0, 670, 5, 1060, 0) }), ev: [[380, 'pam', 0, 'brazo', 'mazo'], [680, 'pam', 0, 'brazo', 'mazo']] },
    balanza: { e: u => ({ brazo: K(u, 0, -26, 340, 9, 500, 0), obj: -K(u, 0, -26, 340, 9, 500, 0) + (u < 200 ? 0 : 13 * Math.exp(-(u - 200) / 620) * Math.sin((u - 200) / 125)), dy: K(u, 0, 3, 340, -3, 560, 0) }), ev: [[400, 'glint', 0, 'brazo', 'campana'], [640, 'glint', 1, 'brazo', ''], [820, 'glint', 2, 'brazo', '']] },
    reloj: { e: u => ({ brazo: K(u, 0, -30, 330, 9, 460, 3, 960, 3, 1120, 0), cab: K(u, 0, 2, 330, 0, 470, -6, 960, -6, 1120, 0), dy: K(u, 0, 2, 330, -3, 520, 0) }), ev: [[440, 'glint', 0, 'brazo', 'tic'], [640, '', 0, 'brazo', 'tac'], [840, 'glint', 1, 'brazo', 'tic']] },
    sello: { e: u => ({ brazo: K(u, 0, -4, 260, 20, 390, -36, 760, -34, 980, 0), cab: K(u, 0, 0, 260, -4, 390, 5, 760, 4, 980, 0), dy: K(u, 0, 0, 260, -4, 390, 6, 760, 3, 980, 0) }), ev: [[400, 'sello', 0, 'brazo', 'sello'], [1080, 'glint', 1, 'cab', 'brillo']] },
    ensena: { e: u => ({ brazo: K(u, 0, -36, 300, 11, 420, 0), cab: K(u, 0, 3, 300, -3, 560, 0), dy: K(u, 0, 3, 300, -4, 480, 0) }), ev: [[430, 'glint', 0, 'brazo', 'brillo']] },
    agita: { e: u => ({ brazo: K(u, 0, -32, 240, 13, 360, -9, 480, 12, 600, 0), cab: K(u, 0, 3, 240, -3, 480, 2, 640, 0), dy: K(u, 0, 3, 240, -4, 360, 0, 480, -3, 600, 0) }), ev: [[250, 'glint', 0, 'brazo', 'zas'], [600, 'glint', 0, 'brazo', 'brillo']] },
    lupa: { e: u => ({ brazo: K(u, 0, -24, 320, 27, 860, 27, 1060, 0), cab: K(u, 0, 0, 320, -4, 860, -4, 1060, 0), dy: K(u, 0, 2, 320, -3, 560, 0) }), ev: [[380, 'glint', 0, 'brazo', 'brillo'], [700, 'glint', 0, 'brazo', '']] },
    pluma: { e: u => ({ tx: u < 160 || u > 900 ? K(u, 0, 0, 160, -15, 900, -15, 1020, 0) : -15 + 8 * Math.sin(u / 48), ty: u < 160 || u > 900 ? 0 : -2 + 4 * Math.cos(u / 37), cab: K(u, 0, 7, 860, 7, 1020, -3, 1160, 0), dy: K(u, 0, 2, 860, 2, 1020, -3, 1160, 0) }), ev: [[200, '', 0, 'brazo', 'pluma'], [380, '', 0, 'brazo', 'pluma'], [560, '', 0, 'brazo', 'pluma'], [740, '', 0, 'brazo', 'pluma'], [1000, 'glint', 1, 'cab', 'brillo']] },
    libro: { e: u => ({ brazo: K(u, 0, 0, 260, 9, 420, 9, 500, -4, 600, 0), ty: K(u, 0, 0, 260, -18, 420, -18, 500, 4, 600, 0), cab: K(u, 0, 0, 260, -3, 500, 4, 760, 0), dy: K(u, 0, 0, 260, -4, 500, 6, 700, 0) }), ev: [[500, 'pam', 0, 'brazo', 'libro'], [980, 'glint', 1, 'cab', 'brillo']] },
    porte: { e: u => ({ brazo: K(u, 0, -44, 220, -54, 380, 8, 480, 0), cab: K(u, 0, 6, 260, 6, 480, -4, 760, 0), dy: K(u, 0, 5, 260, 6, 480, -4, 760, 0) }), rayos: 1, ev: [[420, 'glint', 0, '', 'trompeta'], [620, 'glint', 1, '', ''], [820, 'glint', 2, '', '']] },
    pizarra: { e: u => ({ brazo: u > 60 && u < 800 ? 6 * Math.sin(u / 52) : 0, cab: K(u, 0, 0, 760, 0, 940, -4, 1100, 0), dy: K(u, 0, 0, 760, 0, 940, -4, 1100, 0) }), ev: [[120, '', 0, 'brazo', 'tiza'], [320, '', 0, 'brazo', 'tiza'], [520, '', 0, 'brazo', 'tiza'], [900, 'glint', 0, 'brazo', 'brillo']] },
    gafas: { e: u => ({ brazo: K(u, 0, -9, 240, -9, 400, 4, 500, 0, 640, 3, 760, 0), dy: K(u, 0, 3, 240, 3, 420, -4, 620, 0) }), ev: [[420, 'glint', 0, '', 'brillo']] },
    salto: { e: u => ({ dy: K(u, 0, 4, 180, 8, 360, -5, 560, 0) }), ev: [[360, 'zas', 0, '', 'zas']] }
  };

  /* ===== Recorte en piezas ===== */
  function dentro(p, x, y) { let d = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) d = !d; return d; }
  function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const MX = 70, MT = 46, MB = 10;

  function crea(clave, im) {
    const R = RIG[clave] || { g: 'salto', pt: [[im.naturalWidth / 4, 90]] };
    const z = Math.max(1, Math.round(im.naturalHeight / 380)), W = im.naturalWidth, H = im.naturalHeight, w = W / z, h = H / z;
    const cu = lienzo(W, H), cg = cu.getContext('2d', { willReadFrequently: true });
    cg.drawImage(im, 0, 0);
    const pz = {};
    try {
      const d = cg.getImageData(0, 0, W, H), D = d.data;
      const corta = (id, p) => {
        if (!p) return;
        const o = new ImageData(W, H), O = o.data, xs = p.pol.filter((_, i) => !(i % 2)), ys = p.pol.filter((_, i) => i % 2);
        const x0 = Math.max(0, Math.min(...xs) * z | 0), x1 = Math.min(W, Math.max(...xs) * z), y0 = Math.max(0, Math.min(...ys) * z | 0), y1 = Math.min(H, Math.max(...ys) * z);
        const T = p.tras || (p.cue && [p.cue, PIEL]), c = T && rgb(T[1]);
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const i = (y * W + x) * 4, a = x / z + .5, b = y / z + .5;
          if (!D[i + 3] || !dentro(p.pol, a, b) || (p.cond && !p.cond(D[i], D[i + 1], D[i + 2], a, b))) continue;
          O[i] = D[i]; O[i + 1] = D[i + 1]; O[i + 2] = D[i + 2]; O[i + 3] = D[i + 3];
          if (p.r && Math.hypot(a - p.piv[0], b - p.piv[1]) < p.r) continue;
          if (c && dentro(T[0], a, b)) { D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; } else D[i + 3] = 0;
        }
        pz[id] = o;
      };
      /* Restos: trocitos del contorno que quedan sueltos en el aire al quitar el brazo. Se van con él.
         Solo se mira el rectángulo del brazo: lo que sale de ahí es cuerpo */
      const restos = (o, p) => {
        const xs = p.pol.filter((_, i) => !(i % 2)), ys = p.pol.filter((_, i) => i % 2), O = o.data;
        const x0 = Math.max(0, (Math.min(...xs) - 4) * z), x1 = Math.min(W - 1, (Math.max(...xs) + 4) * z), y0 = Math.max(0, (Math.min(...ys) - 4) * z), y1 = Math.min(H - 1, (Math.max(...ys) + 4) * z), v = new Uint8Array(W * H);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const k = y * W + x; if (v[k] || !D[k * 4 + 3]) continue;
          const n = [k]; let fuera = false; v[k] = 1;
          for (let c = 0; c < n.length; c++) {
            const q = n[c], a = q % W, b = (q - a) / W;
            if (a <= x0 && x0 > 0 || a >= x1 && x1 < W - 1 || b <= y0 && y0 > 0 || b >= y1 && y1 < H - 1) fuera = true;
            if (a > x0 && !v[q - 1] && D[q * 4 - 1]) { v[q - 1] = 1; n.push(q - 1); }
            if (a < x1 && !v[q + 1] && D[q * 4 + 7]) { v[q + 1] = 1; n.push(q + 1); }
            if (b > y0 && !v[q - W] && D[(q - W) * 4 + 3]) { v[q - W] = 1; n.push(q - W); }
            if (b < y1 && !v[q + W] && D[(q + W) * 4 + 3]) { v[q + W] = 1; n.push(q + W); }
          }
          if (!fuera && n.length < 260 * z * z) for (const q of n) { for (let c = 0; c < 4; c++) O[q * 4 + c] = D[q * 4 + c]; D[q * 4 + 3] = 0; }
        }
      };
      const piel = R.ojos && R.ojos.length ? R.ojos.map(o => { const i = ((o[1] + o[3] + 8) * z * W + (o[0] + (o[2] >> 1)) * z) * 4; return `rgb(${D[i]},${D[i + 1]},${D[i + 2]})`; }) : [];
      corta('obj', R.obj); corta('brazo', R.brazo); if (pz.brazo) restos(pz.brazo, R.brazo); corta('cab', R.cab);
      for (const id of ['obj', 'brazo', 'cab']) if (pz[id]) { const l = lienzo(W, H); l.getContext('2d').putImageData(pz[id], 0, 0); pz[id] = l; }
      cg.putImageData(d, 0, 0);
      pz.piel = piel;
    } catch (e) { /* sin permiso para leer los píxeles: sale entero, sin gesto */ }

    const cv = lienzo((w + MX * 2) * z, (h + MT + MB) * z), g = cv.getContext('2d'), wy = 205;
    const G = GES[R.g] || GES.salto;
    const sube = y => 1 - Math.min(1, y / wy);
    /* Coloca el pincel en el sistema de una pieza */
    function pon(id, e) {
      const dy = e.dy || 0, p = R[id === 'obj' ? 'brazo' : id];
      if (!p) return;
      const gira = (q, a) => { g.translate(q[0], q[1]); g.rotate(a * Math.PI / 180); g.translate(-q[0], -q[1]); };
      g.translate(id === 'cab' ? 0 : Math.round(e.tx || 0), Math.round(dy * sube(p.piv[1]) + (id === 'cab' ? 0 : e.ty || 0)));
      gira(p.piv, e[id === 'obj' ? 'brazo' : id] || 0);
      if (id === 'obj') gira(R.obj.piv, e.obj || 0);
    }
    const base = () => g.setTransform(z, 0, 0, z, MX * z, MT * z);
    return {
      cv, w, h, R, G,
      /* u: ms del gesto · sil: 0-1 silueta · luz: 0-1 fogonazo blanco */
      pinta(u, sil, luz) {
        const e = G.e(u), dy = Math.round(e.dy || 0);
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false; base();
        /* el tronco se estira o encoge un poco por la cintura; las piernas no se mueven */
        g.drawImage(cu, 0, 0, W, wy * z, 0, dy, w, wy - dy);
        g.drawImage(cu, 0, wy * z, W, H - wy * z, 0, wy, w, h - wy);
        for (const id of ['cab', 'brazo', 'obj']) {
          if (!pz[id]) { if (id !== 'cab') continue; }
          else { g.save(); pon(id, e); g.drawImage(pz[id], 0, 0, w, h); g.restore(); }
          if (id === 'cab' && pz.piel && pz.piel.length && ((u > 90 && u < 210) || (u > 1120 && u < 1230))) {
            g.save(); if (pz.cab) pon('cab', e); else g.translate(0, Math.round(dy * sube(50)));
            R.ojos.forEach((o, i) => { g.fillStyle = pz.piel[i]; g.fillRect(o[0], o[1], o[2], o[3]); g.fillStyle = '#3a2620'; g.fillRect(o[0], o[1] + o[3] - 2, o[2], 2); });
            g.restore();
          }
        }
        if (sil > 0 || luz > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = sil > 0 ? `rgba(9,13,24,${sil})` : `rgba(255,255,255,${luz})`; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
      },
      /* dónde está ahora un punto del dibujo, en coordenadas del lienzo a tamaño 1 */
      punto(n, id, u) {
        const p = (R.pt || [])[n] || [w / 2, 80], e = G.e(u);
        g.setTransform(1, 0, 0, 1, MX, MT); g.save(); if (id && R[id]) pon(id, e); else g.translate(0, (e.dy || 0) * sube(p[1]));
        const m = g.getTransform(); g.restore();
        return [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f];
      }
    };
  }

  /* ===== Sonido: un sintetizador pequeño, con todo programado sobre el reloj del audio ===== */
  function sonido() {
    let ac, out;
    try { if (!S.snd) return null; beep([]); ac = AC; if (!ac) return null; out = ac.createGain(); out.gain.value = 1; out.connect(ac.destination); } catch (e) { return null; }
    let ruido = null;
    const n = (t, f, d, tipo, v, f2) => { const a = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo || 'square'; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d); g.gain.setValueAtTime(v || .05, a); g.gain.exponentialRampToValueAtTime(.0008, a + d); o.connect(g).connect(out); o.start(a); o.stop(a + d); };
    const r = (t, d, f, v, f2) => { if (!ruido) { ruido = ac.createBuffer(1, ac.sampleRate * .7 | 0, ac.sampleRate); const D = ruido.getChannelData(0); for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1; } const a = ac.currentTime + t, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; q.type = 'bandpass'; q.frequency.setValueAtTime(f, a); if (f2) q.frequency.exponentialRampToValueAtTime(f2, a + d); q.Q.value = .8; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0008, a + d); s.connect(q).connect(g).connect(out); s.start(a); s.stop(a + d); };
    const F = {
      cierre() { [0, .105, .21, .315].forEach((t, i) => n(t, i % 2 ? 392 : 523, .1, 'square', .05, i % 2 ? 784 : 262)); r(.1, .34, 500, .1, 4200); },
      entra(d) { r(0, d, 3200, .1, 500); for (let t = 0, i = 0; t < d - .05; t += .09, i++) n(t, [82, 82, 98, 82, 117, 110, 98, 110][i % 8], .085, 'sawtooth', .05); },
      descubre() { [165, 247, 330, 494].forEach(f => n(0, f, .42, 'square', .03)); r(0, .32, 2600, .13, 700); },
      ritmo(d) { for (let t = .16, i = 0; t < d; t += .16, i++) n(t, [82, 82, 123, 82, 98, 98, 147, 98][i % 8], .12, 'triangle', .07); },
      vs() { n(0, 220, .3, 'sawtooth', .08, 55); n(0, 110, .4, 'square', .05, 41); r(0, .4, 900, .22, 160); [659, 784, 988].forEach((f, i) => n(.05 + i * .06, f, .16, 'square', .035)); },
      sale() { r(0, .34, 700, .1, 5000); [392, 523, 659, 784].forEach((f, i) => n(i * .055, f, .09, 'square', .035)); },
      zas() { n(0, 420, .12, 'square', .05, 1500); r(0, .14, 3500, .1, 900); }, mazo() { n(0, 210, .13, 'square', .09, 82); r(0, .09, 1300, .24, 400); }, campana() { [1319, 1976, 2637].forEach((f, i) => n(i * .012, f, .7, 'sine', .05)); },
      gloria() { [[0, 523], [.11, 523], [.22, 523], [.33, 698], [.55, 622], [.72, 784], [.88, 1047]].forEach(([t, f], i) => { const d = i === 6 ? .7 : i > 2 ? .18 : .09; n(t, f, d, 'square', .05); n(t, f / 2, d, 'triangle', .07); n(t, f * 1.26, d, 'square', .022); }); },
      estrella(i) { const f = [988, 1175, 1568][i || 0]; n(0, f, .1, 'square', .045); n(.07, f * 1.335, .34, 'square', .035); },
      caida() { [[0, 392], [.2, 370], [.4, 349], [.62, 262]].forEach(([t, f], i) => { n(t, f, i === 3 ? .8 : .19, 'triangle', .1); n(t, f / 2, i === 3 ? .8 : .19, 'square', .03); }); },
      tic() { n(0, 2100, .03, 'square', .045); r(0, .03, 5000, .08); }, tac() { n(0, 1500, .035, 'square', .045); r(0, .03, 3400, .08); }, sello() { n(0, 150, .2, 'square', .1, 52); r(0, .16, 700, .32, 180); }, brillo() { [2093, 3136, 4186].forEach((f, i) => n(i * .05, f, .2, 'sine', .035)); },
      pluma() { r(0, .06, 5200, .07, 3600); r(.08, .05, 4400, .06, 4500); }, tiza() { r(0, .07, 3000, .1, 4200); r(.09, .06, 3900, .08, 2700); }, libro() { n(0, 130, .2, 'triangle', .14, 50); r(0, .14, 480, .28, 160); }, trompeta() { [[0, 523], [.1, 523], [.2, 659], [.3, 784]].forEach(([t, f]) => n(t, f, t < .3 ? .11 : .4, 'square', .04)); }
    };
    return { toca(k, x) { try { F[k] && F[k](x); } catch (e) { } }, calla() { try { out.gain.setTargetAtTime(.0001, ac.currentTime, .05); } catch (e) { } } };
  }

  /* ===== Escena ===== */
  const TONO = { g: ['20,44,84', '236,190,84'], e: ['10,66,62', '240,190,96'], s: ['84,28,42', '243,196,92'] };
  const T = { cierra: 400, entra: 640, vs: 1480, plaza: 1560, fin: 2420, sale: 420 };
  const veces = {};
  let viva = null;

  function carga(u) { return new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }); }
  function cabe(el, max) { let f = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > max && f > 13) { f -= 1; el.style.setProperty('font-size', f + 'px', 'important'); } }

  /* Se pide todo mientras el rival habla, y así la presentación nunca llega tarde */
  function pide(foe, tk) {
    const prof = isProf(foe), u = prof ? 0 : sprSrc(foe);
    if (u) carga(u); else pizLista({ foe, tk });
    carga(espalda()); if (document.fonts && document.fonts.load) document.fonts.load('39px Jersey').catch(() => 0);
  }
  function espalda() { const d = document.createElement('div'); d.innerHTML = img('heroBack', 11); const i = d.querySelector('img'); return i ? i.getAttribute('src') : 'assets/back_1.png'; }

  window.presenta = function (o, montar) {
    if (window.SIN_PRE || window.POCO || viva) return montar();
    const n = veces[o.clave] = (veces[o.clave] || 0) + 1, vel = n > 1 ? 1.5 : 1;   /* la revancha va más rápida */
    const tt = TT[o.tk], tono = TONO[o.tk[0]] || TONO.g, W = innerWidth, H = innerHeight, son = sonido();
    const m = document.createElement('div'); m.className = 'pre'; m.style.setProperty('--c1', tono[0]); m.style.setProperty('--c2', tono[1]);
    m.innerHTML = `<div class="pre-es"><div class="pre-bg"></div><div class="pre-velo"></div><canvas class="pre-f"></canvas></div><div class="pre-ca">${Array.from({ length: 8 }, (_, i) => `<i style="--n:${i}"></i>`).join('')}</div><u class="pre-fl"></u>`;
    document.body.appendChild(m);
    const es = m.querySelector('.pre-es'), bg = m.querySelector('.pre-bg'), f1 = m.querySelector('.pre-f');
    let fuera = false, raf = 0, t0 = 0, saltar = false, listo = false; const relojes = [];
    const luego = (f, ms) => relojes.push(setTimeout(f, ms / vel));
    viva = { quita };
    son && son.toca('cierre');
    function quita() { if (!m.isConnected && fuera) return; fuera = true; viva = null; cancelAnimationFrame(raf); relojes.forEach(clearTimeout); document.body.classList.remove('pre-on', 'pre-pa'); if (riv) riv.cv.getAnimations().forEach(a => a.cancel()); m.remove(); }
    m.addEventListener('pointerdown', e => { e.preventDefault(); if (listo) sale(true); else saltar = true; });
    m.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });

    const foto = o.prof ? pizLista(o) : carga(sprSrc(o.foe));
    const clave = o.prof ? ASSET_BOSS[o.foe] : (ASSET_BOSS[o.foe] || 'npc_' + o.foe), letra = document.fonts && document.fonts.load ? document.fonts.load('39px Jersey').catch(() => 0) : 0;
    const espera = Promise.race([Promise.all([foto.then(i => i && crea(clave, i)), carga(espalda()), letra]), new Promise(k => setTimeout(() => k([null, null]), 4500))]);
    let nR, nP, vs, riv, img2, f2, k1 = 1, lx = 0, ly = 0, dado = {};
    luego(() => espera.then(([ir, ip]) => {
      if (fuera) return;
      document.body.classList.add('pre-on', 'pre-pa');
      try { montar(); } catch (e) { quita(); throw e; }
      if (!ir) { m.classList.add('abre'); setTimeout(quita, 420); return; }
      try { monta(ir, ip); } catch (e) { quita(); throw e; }   /* si algo falla, se juega igual */
    }), T.cierra);

    function fondo() { const a = document.createElement('div'); a.className = 'arena arena-' + o.tk; a.style.cssText = 'position:absolute;visibility:hidden'; document.body.appendChild(a); const u = getComputedStyle(a).backgroundImage; a.remove(); const k = /url\([^)]*\)/.exec(u); return k ? k[0] : 'none'; }

    function monta(ir, ip) {
      bg.style.backgroundImage = fondo();
      riv = ir; window.presenta.ultimo = { k: o.foe + o.tk, riv };   /* lo reutiliza final.js */
      const nv = o.nv || 50 + tt[0].replace(/\D/g, '') * 5, ran = rankOf(S.xp).r;
      const placa = (c, a, b, v) => { const d = document.createElement('div'); d.className = 'pre-n ' + c; d.innerHTML = `<em></em><b></b><i><small>Nv.</small>${v}</i>`; const [x, y] = d.children; x.textContent = a; y.textContent = b; m.appendChild(d); cabe(x, x.clientWidth); cabe(y, y.clientWidth); return d; };
      nR = placa('r', `${tt[0]} · ${tt[1]}`, o.rival || tt[3], nv);
      nP = placa('p', ran && ran[1] || 'Opositor', S.name || 'Andrés', heroNv());
      /* tamaño: entero, por debajo del rótulo y con aire por los lados */
      const suelo = H * .605; k1 = Math.min((suelo - nR.offsetTop - nR.offsetHeight - 12) / 380, W * .76 / riv.w, 1.15);
      const rw = riv.w * k1;
      lx = Math.min(W - 16 - rw, Math.max(16, W * .57 - rw / 2)); ly = suelo - 380 * k1;
      riv.cv.className = 'pre-r'; Object.assign(riv.cv.style, { left: lx - MX * k1 + 'px', top: ly - MT * k1 + 'px', width: (riv.w + MX * 2) * k1 + 'px', height: (riv.h + MT + MB) * k1 + 'px' });
      es.appendChild(riv.cv);
      img2 = ip || new Image(); img2.className = 'pre-p negro'; img2.alt = ''; const ph = Math.min(H * .365, 310); if (ip) Object.assign(img2.style, { height: ph + 'px', width: ip.naturalWidth * ph / ip.naturalHeight + 'px' }); es.appendChild(img2);
      f2 = lienzo(1, 1); f2.className = 'pre-f'; es.appendChild(f2);
      vs = document.createElement('div'); vs.className = 'pre-vs'; vs.innerHTML = '<b>VS</b>'; m.appendChild(vs);
      const px = 3, cw = Math.ceil(W / px), ch = Math.ceil(H / px);[f1, f2].forEach(c => { c.width = cw; c.height = ch; });
      listo = true; m.classList.add('abre', 'esc'); t0 = performance.now(); son && son.toca('entra', T.entra / 1000 / vel);
      raf = requestAnimationFrame(bucle);
      if (saltar) sale(true);
    }

    /* Píxeles sueltos para rayas, ondas y destellos */
    const chispas = []; let golpes = 0, tiembla = -1e9;
    function efecto(ev, u, t) {
      const [x, y] = riv.punto(ev[2], ev[3], u), X = lx + (x - MX) * k1, Y = ly + (y - MT) * k1;
      if (ev[4]) son && son.toca(ev[4]);
      if (ev[1] === 'glint') chispas.push({ k: 'g', x: X, y: Y, t });
      else if (ev[1]) { chispas.push({ k: 'z', x: X, y: Y, t }); if (ev[1] !== 'zas') tiembla = t; }
      if (ev[1] === 'sello') { const d = document.createElement('div'); d.className = 'pre-sello'; d.textContent = riv.R.txt; d.style.left = Math.max(12, Math.min(W - 190, X - 66)) + 'px'; d.style.top = Y + 6 + 'px'; es.insertBefore(d, img2); }
    }
    function bucle(now) {
      if (fuera) return; const t = (now - t0) * vel;
      const p = Math.min(1, t / T.entra), q = 1 - Math.pow(1 - p, 3), u = t - T.entra, paso = Math.floor(u / 55) * 55;
      riv.cv.style.transform = `translate3d(${((1 - q) * (W - lx + 80)).toFixed(1)}px,0,0)`;
      img2.style.transform = `translate3d(${((q - 1) * (img2.width + 60)).toFixed(1)}px,0,0)`;
      const tb = t - tiembla, sh = tb < 240 ? Math.ceil((1 - tb / 240) * 3) * 2 * (Math.floor(tb / 34) % 2 ? -1 : 1) : 0;
      es.style.transform = sh ? `translate3d(${sh}px,${-sh / 2}px,0)` : '';
      f1.style.transform = sh ? `translate3d(${-sh}px,${sh / 2}px,0)` : '';   /* los rayos no tiemblan: enseñarían el borde */
      bg.style.transform = `translate3d(${((1 - q) * -17 + 5 - Math.min(1, t / T.fin) * 3).toFixed(2)}%,0,0)`;
      if (u >= 0 && !dado.des) { dado.des = 1; img2.classList.remove('negro'); m.classList.add('des'); son && (son.toca('descubre'), son.toca('ritmo', (T.fin - T.entra) / 1000 / vel)); }
      const clave = u < 0 ? 'e' : u < 200 ? 'l' + Math.floor(u / 34) : paso > 1500 ? 'f' : paso;
      if (clave !== dado.cl) { dado.cl = clave; riv.pinta(u < 0 ? -1 : paso, u < 0 ? 1 : 0, u >= 0 && u < 200 ? 1 - u / 200 : 0); }
      if (u >= 0) riv.G.ev.forEach((ev, i) => { if (!dado[i] && u >= ev[0]) { dado[i] = 1; efecto(ev, ev[0], t); } });
      if (u >= T.vs - T.entra + 0 && !dado.vs) { dado.vs = 1; m.classList.add('duelo'); tiembla = t; son && son.toca('vs'); }
      dibuja(t, u, p);
      if (t >= T.fin) return sale(false);
      raf = requestAnimationFrame(bucle);
    }
    function dibuja(t, u, p) {
      const g = f1.getContext('2d'), h = f2.getContext('2d'), w = f1.width, a = f1.height, px = 3; g.clearRect(0, 0, w, a); h.clearRect(0, 0, w, a);
      /* rayos de los personajes reales */
      const cx = (lx + riv.w * k1 / 2) / px, cy = (ly + 130 * k1) / px;
      if (riv.G.rayos && u > 0) { const al = Math.min(1, u / 300) * .3, gi = Math.floor(u / 70) * .02; g.fillStyle = `rgba(255,214,110,${al})`; for (let i = 0; i < 12; i++) { const b = i * Math.PI / 6 + gi; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(b) * 190, cy + Math.sin(b) * 190); g.lineTo(cx + Math.cos(b + .22) * 190, cy + Math.sin(b + .22) * 190); g.fill(); } }
      /* rayas de velocidad mientras entran */
      const v = u < 0 ? 1 : Math.max(0, 1 - u / 420);
      if (v > 0) for (let i = 0; i < 34; i++) { const y = (i * 47 % 101) / 101 * a | 0, l = 16 + i * 31 % 46, s = .16 + (i * 17 % 10) / 28, x = ((i * 71 % 97) / 97 * (w + 80) - t * s * (i % 3 ? 1 : 1.6)) % (w + 80), X = (x < -80 ? x + w + 80 : x) | 0; g.fillStyle = i % 4 ? `rgba(255,255,255,${.34 * v})` : `rgba(255,214,110,${.55 * v})`; g.fillRect(X, y, l, i % 5 ? 1 : 2); }
      /* plataforma */
      const py = (ly + 380 * k1) / px - 1, R = Math.max(34, riv.w * k1 * .46 / px), ox = (lx + riv.w * k1 / 2) / px + Math.pow(1 - p, 3) * (w - lx / px + 27);
      for (let y = -8; y <= 9; y++) { const b = Math.sqrt(Math.max(0, 1 - y * y / 81)) * R | 0; if (y <= 7) { g.fillStyle = 'rgba(8,12,20,.55)'; g.fillRect(ox - b | 0, py + y | 0, b * 2, 1); } const c = Math.sqrt(Math.max(0, 1 - (y + 1) * (y + 1) / 81)) * R | 0; g.fillStyle = borde; g.fillRect(ox - b | 0, py + y | 0, Math.max(2, b - c + 1), 1); g.fillRect((ox + b | 0) - Math.max(2, b - c + 1), py + y | 0, Math.max(2, b - c + 1), 1); }
      /* polvo al frenar */
      if (u > 0 && u < 380) for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, s = 1 - u / 380; h.fillStyle = `rgba(245,236,214,${s * .8})`; const z = Math.ceil(4 * s) + 1; h.fillRect(ox + d * (R * .7 + i * 2 + u / 26) | 0, py + 3 - (i % 3) * u / 90 | 0, z, z); }
      chispas.forEach(c => { const q = t - c.t, x = c.x / px | 0, y = c.y / px | 0; if (c.k === 'g') brillo(h, x, y, q); else golpe(h, x, y, q); });
    }
    const borde = `rgb(${tono[1]})`;
    /* destello de cuatro puntas */
    function brillo(g, x, y, q) { if (q > 380) return; const f = Math.floor(q / 48), L = [3, 7, 11, 9, 6, 4, 2, 1][f] || 0, c = f < 3 ? 1 : 0; g.fillStyle = '#ffe9a0'; g.fillRect(x - L, y, L * 2 + 1, 1); g.fillRect(x, y - L, 1, L * 2 + 1); const l = L * .55 | 0; g.fillStyle = '#fff'; g.fillRect(x - l, y - c, l * 2 + 1, 1 + c * 2); g.fillRect(x - c, y - l, 1 + c * 2, l * 2 + 1); if (f > 0 && f < 4) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(x + a * (3 + f), y + b * (3 + f), 1, 1); }
    /* golpe seco: estrella, onda y rayas */
    function golpe(g, x, y, q) {
      if (q > 360) return; const f = q / 360, e = 1 - f, r = 6 + f * 26;
      g.fillStyle = `rgba(255,255,255,${e})`; for (let i = 0; i < 40; i++) { const b = i * Math.PI / 20; g.fillRect(x + Math.cos(b) * r | 0, y + Math.sin(b) * r | 0, f < .4 ? 2 : 1, f < .4 ? 2 : 1); }
      for (let i = 0; i < 8; i++) { const b = i * Math.PI / 4 + .2; for (let k = 0; k < 7 * e; k++) { const d = 8 + f * 22 + k; g.fillStyle = k % 3 ? '#ffd84a' : '#fff'; g.fillRect(x + Math.cos(b) * d | 0, y + Math.sin(b) * d | 0, 2, 2); } }
      if (q < 130) { const L = q < 60 ? 12 : 8; for (let k = -L; k <= L; k++) { const s = Math.max(0, (1 - Math.abs(k) / L) * 3 | 0); g.fillStyle = '#fff'; g.fillRect(x + k, y - s, 1, s * 2 + 1); g.fillRect(x - s, y + k, s * 2 + 1, 1); } }
    }

    /* Salida: cada uno se va a su sitio exacto en la pantalla del combate y el decorado se funde */
    function sale(ya) {
      if (dado.sale || fuera) return; dado.sale = 1; cancelAnimationFrame(raf); relojes.forEach(clearTimeout);
      const ms = ya ? 260 : T.sale / vel; if (son) { if (ya) son.calla(); else son.toca('sale'); }
      es.style.transform = f1.style.transform = ''; riv.pinta(9999, 0, 0); img2.classList.remove('negro'); m.style.setProperty('--ms', ms + 'ms'); m.classList.add('des', 'fin'); document.body.classList.remove('pre-pa');
      const va = (el, dst, x, y, w, h) => {
        const r = dst && dst.getBoundingClientRect(), de = el.style.transform || 'none', vis = r && r.height > 20 && getComputedStyle(dst).visibility !== 'hidden' && r.top < H;
        if (!vis) return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: 'both' });
        const k = r.height / h; el.style.transformOrigin = '0 0';
        return el.animate([{ transform: de === 'none' ? 'translate3d(0,0,0) scale(1)' : de + ' scale(1)' }, { transform: `translate3d(${r.left - el.offsetLeft - x * k}px,${r.top - el.offsetTop - y * k}px,0) scale(${k})` }], { duration: ms, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' });
      };
      const dR = document.querySelector('#sf img') || document.querySelector('#foe img') || document.querySelector('#foe'), dP = document.querySelector('#sm img');
      va(riv.cv, dR, MX * k1, MT * k1, riv.w * k1, 380 * k1); va(img2, dP, 0, 0, img2.offsetWidth, img2.offsetHeight);
      setTimeout(quita, ms + 20);
    }
    return m;
  };

  /* Fran y Paco llevan escrito el tema en la pizarra: se espera a que esté pintada */
  function pizLista(o) {
    const c = document.createElement('div'); c.innerHTML = `<img data-piz="${o.foe + o.tk}" src="${pizSrc(o.foe, o.tk)}">`; pizPaint(o.foe, o.tk, c);
    const t0 = performance.now();
    return new Promise(ok => (function mira() { const s = pizSrc(o.foe, o.tk); if (/^data:/.test(s)) return carga(s).then(ok); if (performance.now() - t0 > 1500) return carga(s).then(ok); setTimeout(mira, 40); })());
  }
  window.presenta.quita = () => viva && viva.quita();
  window.presenta.pide = (foe, tk) => { try { if (!window.SIN_PRE && !window.POCO) pide(foe, tk); } catch (e) { } };
  window.presenta.piezas = { RIG, GES, crea, MX, MT, TONO, sonido };
})();
