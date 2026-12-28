// Ed Debevic’s in Chicago (kit/eddebevics.js): was drinnen steht und leuchtet, die Schrift und das Personal. Wunsch des
// Eigentümers, 28.12.2026. Alles hier gehört nur zu diesem einen Lokal und lebt: Die Kellnerin wartet an der Tür und schüttelt
// den Kopf, eine Kollegin tanzt auf der Theke (das tut das Personal dort wirklich), die Discokugel dreht sich. Beim Besuch
// (scenes/eddebevics.js) spielen dieselben Leute mit.
//
// Der Innenraum hat eigene Kopien der gemeinsamen Materialien (dieselben Programme): Er ist beleuchtet, auch wenn draußen die
// Sonne nicht hineinscheint, und beim lauten Lied wird es bunt.
import * as THREE from 'three';
import { STREET } from '../kit/layout.js';
import { Bau, compose, soften, textMaterial } from '../kit/citycore.js';
import { ED, ED_FARBEN, discokugel, drinnen } from '../kit/eddebevics.js';
import { einzelnerRaten } from '../kit/leben.js';
import * as HA from '../kit/haltung.js';
import { sunUniforms, weich } from '../../curve.js';
import { css } from '../../models/piktogramme.js';
import { SCHRIFTEN, setze } from '../../schriftsatz.js';
import { ohneWurf, smoothstep } from '../../util.js';

const { H } = HA;
const C = ED_FARBEN;
const TAU = Math.PI * 2;

/** So hell ist es: drinnen und die Schilder draußen, bei Tag und dazu bei Nacht (Faktor auf die Farben). */
const LICHT = { innen: [1.95, 3.3], aussen: [1.05, 3.1] };
const WARM = [1.09, 1, 0.84];
const FARBE = new THREE.Color();

// --- Schrift ---------------------------------------------------------------------------------------------------------------
// Alle Tafeln liegen auf einer Leinwand, so kostet das ganze Lokal zwei Zeichenaufrufe für Schrift. Felder in Bildpunkten.
const BLATT = [2048, 1024];
const FELDER = {
  fahne: [0, 0, 232, 1024], warnung: [240, 0, 460, 620], legende: [240, 628, 220, 396], hut: [468, 628, 232, 58],
  karte: [468, 694, 232, 330], neon: [708, 0, 640, 330], raus: [708, 338, 640, 300], wand: [708, 646, 1340, 378], bild: [1356, 0, 692, 638],
};

function malen(ctx) {
  const feld = (name, grund, fn) => {
    const [x, y, w, h] = FELDER[name];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x, y);
    ctx.fillStyle = css(grund);
    ctx.fillRect(0, 0, w, h);
    fn(w, h);
    ctx.restore();
  };
  const linie = (pts, farbe, dick) => {
    ctx.strokeStyle = farbe;
    ctx.lineWidth = dick;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  /** Text wie aus Neonröhren: ein Schein, die farbige Röhre, der helle Kern. */
  const neon = (text, kasten, farbe, schrift) => {
    ctx.save();
    ctx.shadowColor = css(farbe);
    ctx.shadowBlur = 26;
    for (let i = 0; i < 2; i++) setze(ctx, text, kasten, { schrift, farbe: css(farbe), max: 400 });
    ctx.restore();
    setze(ctx, text, kasten, { schrift, farbe: css(farbe), max: 400 });
  };
  // die Fahne: weiße Buchstaben untereinander
  feld('fahne', C.rot, (w, h) => {
    ctx.strokeStyle = css(C.weiss);
    ctx.lineWidth = 7;
    ctx.strokeRect(13, 13, w - 26, h - 26);
    const s = [...'ED DEBEVIC’S'];
    const zeile = (h - 92) / (s.length - 1.45);
    ctx.fillStyle = css(C.weiss);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = SCHRIFTEN.fett(zeile * 1.12);
    let y = 46 + zeile / 2;
    for (const c of s) {
      if (c === ' ') y -= zeile * 0.55;
      // (das Auslassungszeichen steht neben dem C, nicht in einer eigenen Zeile)
      else if (c === '’') {
        ctx.fillText(c, w * 0.8, y - zeile + zeile * 0.12);
        y -= zeile;
      } else ctx.fillText(c, w / 2, y + zeile * 0.05);
      y += zeile;
    }
  });
  // das Warnschild (0:00 im Video): oben gezackt
  feld('warnung', C.rot, (w, h) => {
    ctx.fillStyle = css(C.gelb);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 0; i <= 12; i++) ctx.lineTo((i * w) / 12, i % 2 ? 58 : 24);
    ctx.lineTo(w, 0);
    ctx.fill();
    ctx.strokeStyle = css(C.weiss);
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 74, w - 24, h - 86);
    const k = (text, y, hh, farbe, schrift = SCHRIFTEN.fett) => setze(ctx, text, [26, y, w - 52, hh], { schrift, farbe: css(farbe), max: hh });
    k('WARNING:', 90, 104, C.gelb);
    k('This establishment is', 200, 48, C.weiss, SCHRIFTEN.klar);
    k('NOT', 250, 112, C.weiss);
    k('recommended for those who', 366, 44, C.weiss, SCHRIFTEN.klar);
    k('CAN’T TAKE', 414, 92, C.gelb);
    k('A JOKE!', 506, 96, C.gelb);
  });
  // die Legende neben der Tür: Überschrift und Zeilen, die man nicht lesen kann
  feld('legende', C.gelb, (w, h) => {
    ctx.strokeStyle = css(C.rot);
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    setze(ctx, 'The Legend of|Ed Debevic', [20, 22, w - 40, 84], { schrift: SCHRIFTEN.rund, farbe: css(C.rot), max: 40, zeilen: 2 });
    ctx.fillStyle = css(C.schwarz);
    for (let i = 0; i < 15; i++) ctx.fillRect(24, 124 + i * 16, (w - 48) * (i % 5 === 4 ? 0.55 : 0.92 + 0.08 * ((i * 7) % 3) / 2), 5);
  });
  // der Papierhut
  feld('hut', C.weiss, (w, h) => {
    ctx.fillStyle = css(C.rot);
    ctx.fillRect(0, h - 9, w, 5);
    setze(ctx, 'Ed Debevic’s', [14, 4, w - 28, h - 18], { schrift: SCHRIFTEN.comic, farbe: css(C.rot), max: 40 });
  });
  // die Speisekarte: eine Jukebox in Türkis und Rot
  feld('karte', C.tuerkis, (w, h) => {
    ctx.fillStyle = css(C.rot);
    ctx.beginPath();
    ctx.arc(w / 2, 130, 84, Math.PI, 0);
    ctx.lineTo(w / 2 + 84, 296);
    ctx.lineTo(w / 2 - 84, 296);
    ctx.fill();
    for (const [r, f] of [[68, C.gelb], [58, C.weiss], [48, C.blau]]) {
      ctx.fillStyle = css(f);
      ctx.beginPath();
      ctx.arc(w / 2, 130, r, Math.PI, 0);
      ctx.lineTo(w / 2 + r, 180);
      ctx.lineTo(w / 2 - r, 180);
      ctx.fill();
    }
    ctx.fillStyle = css(C.weiss);
    for (let i = 0; i < 7; i++) ctx.fillRect(w / 2 - 66 + i * 20, 206, 11, 76);
    setze(ctx, 'Ed Debevic’s', [18, 6, w - 36, 40], { schrift: SCHRIFTEN.comic, farbe: css(C.weiss), max: 36 });
  });
  // der Schriftzug mit der Fliege vor dem Rautenblech
  feld('neon', C.schwarz, (w, h) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(210,218,226,0.28)';
    ctx.lineWidth = 3;
    for (let i = -h; i < w + h; i += 44) for (const s of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(i, s ? h : 0);
      ctx.lineTo(i + h, s ? 0 : h);
      ctx.stroke();
    }
    ctx.restore();
    // Fliege als Rahmen
    const [m, a, b] = [h / 2, 26, 70];
    const fliege = [[a, 22], [w / 2 - 44, b], [w / 2 + 44, b], [w - a, 22], [w - a, h - 22], [w / 2 + 44, h - b], [w / 2 - 44, h - b], [a, h - 22], [a, 22]];
    ctx.save();
    ctx.shadowColor = css(C.neonTuerkis);
    ctx.shadowBlur = 24;
    linie(fliege, css(C.neonTuerkis), 7);
    ctx.restore();
    neon('Ed Debevic’s', [48, m - 84, w - 96, 112], C.neonRot, SCHRIFTEN.comic);
    neon('Famous since 1984', [130, m + 34, w - 260, 44], C.neonGelb, SCHRIFTEN.comic);
  });
  feld('raus', C.tuerkis, (w, h) => {
    neon('Eat &', [40, 20, w - 80, 128], C.neonGelb, SCHRIFTEN.comic);
    neon('Get Out', [40, 146, w - 80, 136], C.neonGelb, SCHRIFTEN.comic);
  });
  // „EAT AT ED’S“: rosa Buchstaben mit blauer Kante auf der gelben Wand
  feld('wand', C.gelb, (w, h) => {
    const k = [30, 34, w - 60, h - 70];
    for (let i = 14; i > 0; i--) setze(ctx, 'EAT AT ED’S', [k[0] + i, k[1] + i, k[2], k[3]], { schrift: SCHRIFTEN.fett, farbe: css(C.blau), max: 320 });
    setze(ctx, 'EAT AT ED’S', k, { schrift: SCHRIFTEN.fett, farbe: css(C.rosa), max: 320 });
  });
  // das Wandbild: drei Wörter mit langen Schatten
  feld('bild', C.neonOrange, (w, h) => {
    [['EAT', C.gelb], ['DRINK', C.weiss], ['LEAVE', C.gelb]].forEach(([t, f], i) => {
      const k = [40, 26 + i * 200, w - 130, 180];
      for (let s = 60; s > 0; s -= 3) setze(ctx, t, [k[0] + s, k[1] + s * 0.6, k[2], k[3]], { schrift: SCHRIFTEN.fett, farbe: css(C.blau), max: 190 });
      setze(ctx, t, k, { schrift: SCHRIFTEN.fett, farbe: css(f), max: 190 });
    });
  });
}

/** Tafeln als ein Netz: liste = [Feld, w, h, x, y, z, ry]. */
function tafeln(liste, material) {
  const P = [];
  const N = [];
  const UV = [];
  const I = [];
  for (const [name, w, h, x, y, z, ry] of liste) {
    const [fx, fy, fw, fh] = FELDER[name];
    const [c, s] = [Math.cos(ry), Math.sin(ry)];
    const o = P.length / 3;
    for (const [px, py] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      P.push(x + (px * w * c) / 2, y + (py * h) / 2, z - (px * w * s) / 2);
      N.push(s, 0, c);
      UV.push((fx + 1 + ((px + 1) / 2) * (fw - 2)) / BLATT[0], 1 - (fy + 1 + ((1 - py) / 2) * (fh - 2)) / BLATT[1]);
    }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.userData.merged = true;
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = true;
  return m;
}
const HX = ED.w / 2;
const HZ = ED.d / 2;
const AUSSEN = (() => {
  const A = ED.fahne;
  const [b, h, m] = [A.w - 0.2, A.y1 - A.y0 - 0.2, (A.y0 + A.y1) / 2];
  return [
    ['fahne', b, h, A.x, m, A.z + A.dick / 2 + 0.012, 0], ['fahne', b, h, A.x, m, A.z - A.dick / 2 - 0.012, Math.PI],
    ['warnung', 1.5, 2.02, 3.6, 1.62, HZ + 0.02, 0], ['legende', 0.42, 0.76, 0.87, 1.7, HZ + 0.02, 0],
    ['warnung', 1.36, 1.83, -HX - 0.02, 1.62, -2.34, -Math.PI / 2],
  ];
})();
const zk = -HZ + ED.wand + 0.05;
const INNEN = [
  ['raus', 2.7, 1.27, -5.2, 2.35, zk, 0], ['neon', 2.6, 1.34, -1.95, 2.45, zk, 0], ['wand', 5.4, 1.52, 3.1, 2.66, zk, 0],
  ['bild', 2.5, 2.3, HX - ED.wand - 0.05, 2.35, -0.2, -Math.PI / 2],
];

// --- Personal ----------------------------------------------------------------------------------------------------------------
// Nach dem Video und den Fotos, ohne jemanden abzubilden: lila Kopftuch und Glitzerweste, das Kleid in Rot und Weiß, das
// Hemd mit Schürze. Namen haben sie keine.
const HAUT = [0xf2c9a0, 0xc98b62, 0xe0ac7e];
export const PERSONAL = {
  kellnerin: {
    s: 0.98, statur: 0.98, art: 'f', haar: 'wellen', hut: 'muetze', bommel: false, oben: 'weste', aermel: 'kurz', unten: 'rock', rockLang: 0.8, schuh: 'sneaker', schuerze: true,
    farben: { oben: 0xb9bcc8, zweit: 0x2c2c33, haut: HAUT[0], haar: 0x4a3324, hut: 0x7d4bb0, hut2: 0x9a6bcb, hose: 0x33343c, schuh: 0xf6f4ee, schuerze: 0xe85a9c },
  },
  taenzerin: {
    s: 0.97, statur: 0.97, art: 'f', haar: 'dutt', oben: 'kleid', aermel: 'kurz', rockLang: 0.8, schuh: 'sneaker',
    farben: { oben: 0xd9433a, zweit: 0xfbf8f0, haut: HAUT[1], haar: 0x2f2a28, schuh: 0xf6f4ee },
  },
  kollege: {
    s: 1.02, statur: 1.04, art: 'm', haar: 'tolle', oben: 'hemd', aermel: 'kurz', unten: 'hose', schuh: 'schuh', schuerze: true,
    farben: { oben: 0xfbf8f0, zweit: 0x35b6b0, haut: HAUT[2], haar: 0x2f2a28, hose: 0x33343c, schuh: 0x3a3f47, schuerze: 0xd8262c },
  },
};
const HALBSTARK = { // Hände in den Hüften
  l: [0.2, -0.52, 0.16, 1, 0.1, -0.5], r: [0.2, -0.52, 0.16, 1, 0.1, -0.5],
};

/** Hand in der Hüfte, die andere zeigt oder hängt; Kopf schüttelt sich langsam. */
function genervt(h, t, w = 1) {
  HA.hand(h, 1, ...HALBSTARK.l, w);
  HA.hand(h, -1, ...HALBSTARK.r, w * 0.9);
  h[H.bz] += 0.07 * w;
  h[H.rz] -= 0.05 * w;
  h[H.kz] += 0.08 * w;
  h[H.ky] += 0.32 * Math.sin(t * 2.6) * smoothstep(0.15, 0.6, Math.sin(t * 0.55)) * w;
  return h;
}
/** Tanzen zur Musik (halbe Schläge je Sekunde: takt): Hüfte, Arme oben, die Knie federn. */
export function tanzen(h, t, w, takt = 2.5, seed = 1) {
  if (w <= 0) return h;
  const p = t * takt * Math.PI + seed;
  const s = Math.sin(p);
  const c = Math.cos(p);
  h[H.px] += 0.05 * s * w;
  h[H.py] -= (0.045 + 0.03 * Math.cos(2 * p)) * w;
  h[H.bz] += 0.16 * s * w;
  h[H.by] += 0.35 * Math.sin(p / 2) * w;
  h[H.rz] -= 0.12 * s * w;
  h[H.ry] += 0.25 * Math.sin(p / 2) * w;
  h[H.kz] += 0.13 * c * w;
  h[H.kx] += 0.06 * Math.cos(2 * p) * w;
  HA.hand(h, 1, 0.42 + 0.14 * s, 0.62 + 0.24 * c, 0.24, 1, -0.6, -0.1, w);
  HA.hand(h, -1, 0.42 - 0.14 * s, 0.62 - 0.24 * c, 0.24, 1, -0.6, -0.1, w);
  return h;
}

/** Wo sie stehen, wenn kein Besuch da ist: x, y (Boden oder Theke), z, Blick. */
const STEHT = {
  kellnerin: [ED.tuer.x - 0.1, 0, HZ - 0.72, 0.05],
  taenzerin: [5.05, ED.theke.h, ED.theke.z, 0.1],
  kollege: [1.3, 0, ED.theke.z - 0.72, 0.1],
};

/**
 * Baut Innenraum, Schrift und Personal für das Lokal bei haus (plan.markt.huetten[0]), in Teilen: { group (im Rahmen des
 * Orts), haus, leute: { kellnerin … } je { group, stelle(x, y, z, ry), spiele(fn) – fn(h, t) stellt die Haltung, null: wieder
 * wie sonst }, bunt(k) – Discolicht 0 … 1, update(t, u des Wagens) }. ohneWurf: Der Verkehr würfelt in Chicago weiter wie
 * ohne das Lokal.
 */
export function* edDebevicsRaten(kit, haus, y = STREET.top) {
  const { core } = kit;
  const leute = {};
  for (const [name, look] of Object.entries(PERSONAL)) {
    leute[name] = yield* einzelnerRaten(core, look);
    leute[name].name = 'Ed Debevic’s: ' + name;
  }
  return yield* ohneWurfRaten(bauen(core, haus, y, leute));
}
/** Ein Bau in Teilen, jeder in ohneWurf (util.js). */
function* ohneWurfRaten(gen) {
  for (;;) {
    const { done, value } = ohneWurf(() => gen.next());
    if (done) return value;
    yield;
  }
}

function* bauen(core, haus, y, figuren) {
  const F = core.F;
  const bau = (fn) => {
    const b = new Bau({ fade: 1, low: 0.88 });
    fn(b);
    return b.done({});
  };
  // Kopien der gemeinsamen Materialien: gleiche Programme, eigene Helligkeit
  const matt = weich(soften(Object.assign(F.lambert({ vertexColors: true }), { shadowSide: THREE.FrontSide })), { aussen: true });
  const licht = F.basic({ vertexColors: true });
  const schild = textMaterial(core, 'eddebevics', ...BLATT, malen);
  const schrift = soften(F.lambert({ map: schild.map, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }));
  yield;
  const eigen = (g) => {
    const teil = compose(core, [{ g }]);
    for (const m of teil.children) m.material = m.material === core.glow ? licht : matt;
    // (Schatten wirft schon die Hülle)
    teil.traverse((m) => {
      m.castShadow = false;
      if (m.isMesh) m.layers.disableAll(), m.layers.enable(0);
    });
    return teil;
  };
  const raum = eigen(bau(drinnen));
  yield;
  const kugel = eigen(bau(discokugel));
  kugel.position.set(...ED.kugel);
  const group = new THREE.Group();
  group.name = 'Ed Debevic’s';
  group.position.set(haus.x, y, haus.z);
  group.rotation.y = haus.ry;
  const aussen = tafeln(AUSSEN, schild);
  const innen = tafeln(INNEN, schrift);
  group.add(raum, kugel, aussen, innen);

  // Helligkeit: je Material setzt sie das erste Netz, das es zeichnet
  let bunt = 0;
  let zeit = 0;
  const hell = ([tag, nacht]) => tag + (nacht - tag) * sunUniforms.uLampe.value;
  aussen.onBeforeRender = () => schild.color.setScalar(hell(LICHT.aussen));
  const raumlicht = () => {
    const h = hell(LICHT.innen);
    // (drinnen brennen warme Lampen, das Himmelslicht allein machte das Gelb oliv)
    matt.color.setRGB(h * WARM[0], h * WARM[1], h * WARM[2]);
    schrift.color.copy(matt.color);
    licht.color.setScalar(1);
    if (bunt <= 0) return;
    // laute Musik: Die Lampen wandern durch die Farben
    FARBE.setHSL((zeit * 0.42) % 1, 0.85, 0.56);
    const k = 0.62 * bunt;
    matt.color.lerp(FARBE.multiplyScalar(h * 1.5), k);
    schrift.color.lerp(FARBE, k * 0.5);
    licht.color.setScalar(1 - 0.25 * bunt + 0.25 * bunt * Math.sin(zeit * 15));
  };
  for (const m of [...raum.children, ...kugel.children, innen]) m.onBeforeRender = raumlicht;

  const h = HA.neueHaltung();
  const leute = {};
  let k = 0;
  for (const [name, fig] of Object.entries(figuren)) {
    const seed = 3 + 4 * k++;
    const w = {
      group: fig, seed, spiel: null,
      stelle(x, yy, z, ry) {
        fig.position.set(x, yy + ED.boden, z);
        fig.rotation.y = ry;
      },
      spiele(fn) {
        w.spiel = fn;
        if (!fn) w.stelle(...STEHT[name]);
      },
    };
    w.spiele(null);
    group.add(fig);
    leute[name] = w;
  }
  const sonst = {
    kellnerin: (q, t) => genervt(q, t),
    taenzerin: (q, t) => tanzen(q, t, 1, 2.1),
    kollege: (q, t) => HA.klatschen(q, t * 0.62, 0.5 + 0.5 * smoothstep(-0.2, 0.3, Math.sin(t * 0.4)), 5),
  };
  /** t: Spielzeit, u: Meter des Wagens ab Ortsbeginn. */
  const update = (t, u, nah = false) => {
    zeit = t;
    kugel.rotation.y = (t * 0.7) % TAU;
    const weg = Math.abs(-haus.z - u);
    for (const [name, w] of Object.entries(leute)) {
      w.group.visible = weg < 170;
      if (!w.group.visible) continue;
      HA.stehen(h, t, w.seed, { neugier: 0.35 });
      (w.spiel ?? sonst[name])(h, t);
      w.group.userData.zeige(h, nah || w.spiel ? 0 : Math.max(0, weg - 8), 0);
    }
  };
  update(0, -1e4);
  return {
    group, haus, leute, update,
    bunt: (x) => void (bunt = x),
    /** Eigene Materialien freigeben (der Baukasten kennt sie nicht); die Leinwand gehört textMaterial. */
    dispose: () => [matt, licht, schrift].forEach((m) => m.dispose()),
    malen, FELDER, blatt: schild,
  };
}
