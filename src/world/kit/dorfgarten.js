// Was vor den Häusern eines Dorfs steht (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in das Spiel, damit
// es nicht langweilig wird.“): Hecken, Zäune und Mauern vor dem Garten, Hoftore zwischen zwei Häusern, dazu, woran man eine
// Gegend von weitem erkennt: die Bank um die Dorflinde, Bildstock, Wasserturm, Fahnenmast, Briefkasten. Ein Maibaum ist nicht
// dabei: Er stünde das ganze Jahr, und der Besitzer möchte Festschmuck nur zu seiner Zeit. Gesehen auf Fotos (die Quellen
// stehen in plan/GEGENDEN.md, „Die Dörfer“): gestutzte Hecken vor den Höfen in Drenthe, Staketenzäune vor dem Fachwerk in
// Klein Schneen, Scherengitter („Jägerzaun“) in deutschen Vorgärten, Feldsteinmauern in den Cotswolds. Welche Gegend was hat,
// sagt xxl/vorgarten.js.
//
// Gebaut wie die Häuser (dorfbau.js): eine Geometrie, die Farbe der Instanz streicht, was in b.T liegt. Zäune sind Stücke von
// STUECK Metern, Mitte im Ursprung, längs x, die Straße bei +z. Ihre Latten sind schmal: Damit sie nicht flimmern, haben sie eine
// Form mehr (stufe −1, bis 40 m); danach stehen halb so viele doppelt so breite, von weitem ist es ein Brett.
import {
  gemauert, mauer,
  DECKE, FASSADE, HOLZ, LACK, PAL, CITY, HELL, mix,
} from './dorfbau.js';

/** So lang (m) ist ein Stück Hecke, Zaun oder Mauer. Was dicht ist, ragt um UEBER in das nächste: In einer Kurve bleibt kein Spalt. */
export const STUECK = 2.5;
const UEBER = 0.14;
/** So breit (m) ist ein Hoftor samt Pfeilern. */
export const TOR = 3.6;

const L = STUECK / 2 + UEBER;
const WEISS = HELL;
const LAUB = [CITY.leaf, mix(CITY.leaf, CITY.leafDark, 0.45), mix(CITY.leaf, CITY.leafDark, 0.2)];
/** Was im Winterbeet grün bleibt und was vertrocknet steht: Stängel, Blütenbälle. */
const IMMERGRUEN = [PAL.fir, mix(PAL.fir, CITY.leaf, 0.3)];
const DUERR = [0x7d6547, 0xa5825a, 0x8d6d4b];

/** Latten von −STUECK/2 bis STUECK/2: je Form andere Teilung, damit keine schmaler wird als ein Bildpunkt. */
function latten(b, { h, y0 = 0.1, spitz = 0, nah = 12, breit = 0.1 }) {
  if (b.weit) {
    b.T.rect(0, y0, 0, STUECK, h - y0, WEISS, { k: 0.86, beide: true });
    return;
  }
  const n = b.fein ? nah : b.lod ? nah / 3 : nah / 2;
  const w = (breit * nah) / n / 2;
  for (let i = 0; i < n; i++) {
    const x = STUECK * ((i + 0.5) / n - 0.5);
    const k = 0.94 + 0.08 * ((i * 7) % 3) * 0.5;
    if (spitz && !b.lod) b.T.poly([[x - w, y0, 0], [x + w, y0, 0], [x + w, h - spitz, 0], [x, h, 0], [x - w, h - spitz, 0]], WEISS, { k, beide: true });
    else b.T.rect(x, y0, 0, 2 * w, h - spitz * 0.4 - y0, WEISS, { k, beide: true });
  }
}
/** Zwei Riegel hinter den Latten und ein Pfosten. */
function riegel(b, h, dick = 0.1) {
  if (b.weit) return;
  for (const y of [h * 0.3, h * 0.72]) b.T.box(0, y, -0.05, STUECK, 0.08, 0.05, WEISS, { k: 0.84, skip: 'rl' });
  b.T.box(STUECK / 2 - 0.2, 0, -0.09, dick, h + 0.04, dick, WEISS, { k: 0.9, skip: 'b' });
}
/**
 * Dasselbe Beet an einem kalten Ort: Die Kissen sind immergrün und niedriger, vom Strauch stehen die Ruten mit den braunen
 * Blütenbällen des Sommers, von den Stauden die trockenen Stängel (man schneidet sie erst im Frühjahr). Dazwischen blühen
 * Christrosen, wie in den Kübeln der Städte (winterblumen.js). Die Farbe der Instanz ist weiß.
 */
function winterstauden(b, { kissen, nah, f, g }) {
  if (b.weit) {
    b.organisch(() => b.F.rbox(0, -0.05, 0, 2.1, 0.4, 0.66, 0.14, IMMERGRUEN[0], { prof: [[0, 0], [0.12, 0.4]], ks: [0.66, 1], seg: 1 }), true);
    b.F.ball(-0.4, 0.62, -0.05, 0.2, DUERR[1], { ws: 4, hs: 2, sy: 0.8 });
    return;
  }
  kissen(-0.82, 0.26, -0.04, 0.33, 0.95, IMMERGRUEN[0], 0, 0);
  kissen(0.1, 0.1, 0.16, 0.25, 0.74, IMMERGRUEN[1], Math.round(6 * f), 0.055 * g);
  kissen(0.52, 0.13, 0.04, 0.28, 0.8, IMMERGRUEN[0], 0, 0);
  kissen(0.92, 0.09, 0.14, 0.21, 0.74, IMMERGRUEN[1], Math.round(5 * f), 0.05 * g);
  const ruten = b.fein ? 7 : nah ? 5 : 3;
  for (let i = 0; i < ruten; i++) {
    const w = i * 2.4 + 0.5;
    const r = 0.1 + (0.2 * i) / ruten;
    const oben = [-0.36 + Math.sin(w) * r, 0.7 - 0.26 * (i / ruten), -0.08 + Math.cos(w) * r];
    if (nah) b.F.rod([-0.36 + Math.sin(w) * 0.05, 0, -0.08 + Math.cos(w) * 0.05], oben, 0.014, DUERR[0], { seg: 3, caps: false });
    b.F.ball(oben[0], oben[1] + 0.03, oben[2], (nah ? 0.085 : 0.12), DUERR[1 + (i % 2)], { ...(b.fein ? { ws: 6, hs: 4 } : { ws: 4, hs: 2 }), sy: 0.75 });
  }
  if (!nah) return;
  for (const [x, z, h] of [[0.2, -0.24, 0.82], [0.44, -0.3, 0.94], [0.76, -0.26, 0.72]]) {
    b.F.rod([x, 0, z], [x + 0.07, h, z], 0.016, DUERR[0], { seg: 3, caps: false });
    b.F.ball(x + 0.07, h, z, 0.05, DUERR[2], b.fein ? { ws: 5, hs: 3 } : { ws: 4, hs: 2 });
  }
}
const zaun = (baue, dick = 0.2) => ({ dach: WEISS, mass: [STUECK, dick], fein: true, baue });

/** Mauer mit Abdeckung über die ganze Länge; pfeiler: am linken Ende steht einer, so viel höher. */
const steinmauer = (h, t, { art, deckel, pfeiler = 0, col } = {}) => ({
  dach: WEISS,
  mass: [STUECK, t + 0.24],
  baue(b) {
    b.at(0, 0, t / 2, 0, () => mauer(b, -L, L, h, { t, art, col, deckel }));
    if (!pfeiler || b.weit) return;
    const q = t + 0.12;
    gemauert(b, art, WEISS, () => b.T.box(-STUECK / 2, 0, 0, q, h + pfeiler, q, WEISS, { skip: 'tb', g: [0.9, 1] }));
    b.F.box(-STUECK / 2, h + pfeiler, 0, q + 0.14, 0.12, q + 0.14, deckel);
  },
});

/** Pfeiler eines Hoftors mit Kappe, Mitte x. */
const torpfeiler = (b, x, h, deckel) => {
  b.T.box(x, 0, 0, 0.5, h, 0.5, WEISS, { skip: 'tb', g: [0.88, 1.02] });
  b.F.box(x, h, 0, 0.66, 0.14, 0.66, deckel);
};

/** Fahnenmast mit Wimpel in zwei Farben (Dänemark, Schweden, Norwegen, Finnland): So weht er, wenn keine Fahne gehisst ist. */
const fahnenmast = (oben, unten) => ({
  dach: WEISS,
  mass: [1.2, 1.2],
  baue(b) {
    b.F.lathe(0, 0, 0, [[0.09, 0], [0.05, 9]], HOLZ.weiss, { seg: b.weit ? 4 : b.lod ? 5 : 8 });
    if (!b.weit) {
      b.F.lathe(0, 0, 0, [[0.32, 0], [0.32, 0.22], [0.12, 0.3]], PAL.stone, { seg: 8, top: true });
      b.F.ball(0, 9.08, 0, 0.12, PAL.brass, { ws: 6, hs: 4 });
    }
    // der Wimpel: schmal, vier Meter lang, hängt schräg
    const p = (u, q) => [0.06 + 1.9 * u, 8.7 - 3.1 * u + q * (0.32 - 0.26 * u), 0.25 * Math.sin(u * 5)];
    const n = b.lod ? 2 : 5;
    for (let i = 0; i < n; i++) {
      const [u, v] = [i / n, (i + 1) / n];
      b.F.quad(p(u, 0), p(v, 0), p(v, 1), p(u, 1), oben, { beide: true });
      b.F.quad(p(u, -1), p(v, -1), p(v, 0), p(u, 0), unten, { beide: true });
    }
  },
});

export const GARTEN = {
  // Gestutzte Hecke aus Hainbuche oder Liguster, oben schmaler; aus der Nähe drei Pflanzen, keine genau wie die andere
  hecke: {
    dach: WEISS,
    mass: [STUECK, 0.8],
    baue(b) {
      const n = b.lod ? 1 : 3;
      b.organisch(() => {
        for (let i = 0; i < n; i++) {
          const w = (2 * L) / n;
          const h = 1.16 + (n > 1 ? [0, 0.05, -0.03][i] : 0);
          b.T.rbox(-L + w * (i + 0.5), 0, 0, w + (n > 1 ? 0.08 : 0), h, 0.72 + [0, 0.05, 0.025][i], 0.12, LAUB[i], {
            prof: b.weit ? [[0, 0], [0.04, h]] : [[0.02, 0], [-0.02, h * 0.42], [0.03, h * 0.88], [0.13, h]], ks: b.weit ? [0.72, 1.04] : [0.6, 0.84, 1.02, 1.1], seg: 1,
          });
        }
      }, true);
    },
  },
  // Staketenzaun: gespitzte Latten, naturbraun, weiß oder bunt
  staketen: zaun((b) => {
    latten(b, { h: 1.02, spitz: 0.09 });
    riegel(b, 1);
  }),
  // „Jägerzaun“: gekreuzte halbrunde Hölzer
  jaegerzaun: zaun((b) => {
    if (b.weit) return void b.T.rect(0, 0.16, 0, STUECK, 0.72, WEISS, { k: 0.8, beide: true });
    const n = b.fein ? 8 : b.lod ? 3 : 5;
    const t = b.fein ? 0.036 : b.lod ? 0.1 : 0.06;
    const [u, o] = [0.14, 0.92];
    const lauf = 0.62;
    for (let i = 0; i < n; i++) {
      const x = STUECK * ((i + 0.5) / n - 0.5);
      for (const s of [-1, 1]) {
        const z = s * 0.018;
        const [p, q] = [x - (s * lauf) / 2, x + (s * lauf) / 2];
        b.T.quad([p - t, u, z], [p + t, u, z], [q + t, o, z], [q - t, o, z], WEISS, { k: s > 0 ? 1 : 0.86, beide: true });
      }
    }
    for (const y of [0.26, 0.76]) b.T.box(0, y, -0.05, STUECK, 0.07, 0.05, WEISS, { k: 0.84, skip: 'rl' });
    b.T.box(STUECK / 2 - 0.2, 0, -0.08, 0.1, 1.04, 0.1, WEISS, { k: 0.9, skip: 'b' });
  }),
  // Niedrige verputzte Mauer mit Pfeilern; Mauer aus Feldsteinen; Backstein mit heller Abdeckung
  gartenmauer: steinmauer(0.8, 0.24, { deckel: FASSADE.travertin, pfeiler: 0.32 }),
  feldsteinmauer: {
    dach: WEISS,
    mass: [STUECK, 0.6],
    baue: (b) => gemauert(b, 'bruch', WEISS, () => b.T.rbox(0, 0, 0, 2 * L, 0.92, 0.52, 0.02, WEISS, { prof: b.weit ? [[0, 0], [0.04, 0.92]] : [[0, 0], [0.03, 0.74], [0.09, 0.88], [0.2, 0.92]], ks: b.weit ? [0.86, 1] : [0.84, 1, 1.05, 1.06], seg: 1 })),
  },
  ziegelmauer: steinmauer(0.72, 0.24, { art: 'backstein', deckel: FASSADE.travertin, pfeiler: 0.3 }),
  // Übermannshohe Hofmauern: im Süden und Osten mit Ziegeln gedeckt, in Japan mit dunklen Pfannen über weißem Putz
  hofmauer: steinmauer(1.9, 0.34, { deckel: DECKE.terra }),
  japanmauer: steinmauer(1.55, 0.26, { deckel: DECKE.anthrazit }),
  // Hoftor: zwei Flügel zwischen Pfeilern
  hoftor: {
    dach: WEISS,
    mass: [TOR, 0.66],
    baue(b) {
      const q = TOR / 2 - 0.33;
      for (const s of [-1, 1]) torpfeiler(b, s * q, 2.5, DECKE.terra);
      const w = q * 2 - 0.5;
      const holz = HOLZ.braun;
      // Flügel, zur Mitte hin geschwungen höher
      const oben = (x) => 1.95 + 0.4 * (1 - Math.abs(x / (w / 2)) ** 1.6);
      const n = b.weit ? 2 : b.lod ? 4 : 10;
      for (let i = 0; i < n; i++) {
        const [a, c] = [i, i + 1].map((j) => -w / 2 + (w * j) / n);
        const h = (oben(a) + oben(c)) / 2;
        b.F.box((a + c) / 2, 0.08, 0, c - a - (b.lod ? 0 : 0.025), h, 0.07, i % 2 ? holz : mix(holz, HOLZ.dunkel, 0.22), { skip: 'rlb', g: [0.86, 1.04] });
      }
      if (!b.lod) for (const y of [0.5, 1.6]) for (const s of [-1, 1]) b.F.box(s * w * 0.25, y, 0.05, w / 2 - 0.1, 0.12, 0.04, HOLZ.dunkel);
    },
  },
  // Blumenbeet am Zaun und an der Hauswand: ein blühender Strauch, Polster davor, zwei hohe Stauden. Die Instanz färbt die Blüten
  beet: {
    dach: WEISS,
    mass: [2.2, 0.9],
    fein: true,
    baue(b) {
      const nah = !b.lod && !b.weit;
      const bluete = (x, y, z, r) => b.T.ball(x, y, z, r, WEISS, { ...(b.fein ? { ws: 5, hs: 3 } : { ws: 4, hs: 2 }), sy: 0.8, k: 0.94 + 0.1 * ((x * 7.3 + z * 5.1 + 9) % 1) });
      // Kissen aus Laub, die Blüten darüber verteilt, vom Scheitel bis zur Seite
      const kissen = (x, y, z, r, sy, col, zahl, gross) => {
        const [ws, hs] = b.fein ? [9, 6] : nah ? [6, 4] : [5, 3];
        b.organisch(() => b.F.ball(x, y, z, r, col, { laub: true, ws, hs, sy }), true);
        for (let i = 0; i < zahl; i++) {
          const oben = 1 - ((i + 0.5) / zahl) * 0.86;
          const [q, w] = [Math.sqrt(1 - oben * oben) * r * 0.96, i * 2.4 + x * 5];
          bluete(x + Math.sin(w) * q, y + oben * r * sy * 0.96, z + Math.cos(w) * q, gross);
        }
      };
      const f = b.fein ? 1 : nah ? 0.6 : 0.34;
      const g = b.fein ? 1 : nah ? 1.25 : 1.7;
      if (b.winter) return winterstauden(b, { kissen, nah, f, g });
      if (b.weit) {
        b.organisch(() => b.F.rbox(0, -0.05, 0, 2.1, 0.62, 0.7, 0.14, LAUB[1], { prof: [[0, 0], [0.12, 0.62]], ks: [0.66, 1], seg: 1 }), true);
        for (const x of [-0.6, 0.45]) bluete(x, 0.58, 0.05, 0.24);
        return;
      }
      kissen(-0.78, 0.34, -0.02, 0.36, 0.98, LAUB[1], Math.round(9 * f), 0.085 * g);
      kissen(-0.4, 0.44, -0.08, 0.38, 1, LAUB[2], Math.round(10 * f), 0.09 * g);
      kissen(0.1, 0.13, 0.16, 0.27, 0.86, LAUB[0], Math.round(8 * f), 0.055 * g);
      kissen(0.52, 0.16, 0.04, 0.31, 0.92, LAUB[2], Math.round(9 * f), 0.06 * g);
      kissen(0.92, 0.11, 0.14, 0.22, 0.84, LAUB[0], Math.round(7 * f), 0.05 * g);
      if (!nah) return;
      for (const [x, z, h] of [[0.2, -0.24, 0.96], [0.44, -0.3, 1.1], [0.76, -0.26, 0.84]]) {
        b.F.rod([x, 0, z], [x + 0.03, h, z], 0.018, CITY.leafDark, { seg: 3, caps: false });
        const n = b.fein ? 6 : 3;
        for (let i = 0; i < n; i++) bluete(x + 0.035 * ((i % 2) * 2 - 1), h - (i * 0.5) / n, z + 0.03 * ((i % 3) - 1), (0.042 + (0.034 * i) / n) * g);
      }
    },
  },
  // Rundbank unter der Dorflinde: Der Stamm steht in der Mitte (die Linde pflanzt xxl/dorf.js), acht Bretter ringsum
  rundbank: {
    dach: WEISS,
    mass: [3.2, 3.2],
    baue(b) {
      const [innen, aussen, H] = [1, 1.52, 0.46];
      const ring = (r0, r1, y0, y1, col) => b.F.lathe(0, 0, 0, [[r0, y0], [r1, y0], [r1, y1], [r0, y1], [r0, y0]], col, { seg: b.weit ? 6 : 8, facet: true });
      ring(innen, aussen, H - 0.07, H, HOLZ.braun);
      if (b.weit) return;
      ring(innen - 0.06, innen, H + 0.16, H + 0.5, mix(HOLZ.braun, HOLZ.dunkel, 0.3));
      for (let i = 0; i < 8; i++) {
        const w = ((i + 0.5) * Math.PI) / 4;
        b.at(0, 0, 0, w, () => {
          b.F.box(0, 0, 1.2, 0.12, H - 0.07, 0.4, HOLZ.dunkel, { skip: 'tb' });
          if (!b.lod) b.F.box(0, H, innen - 0.05, 0.08, 0.5, 0.06, HOLZ.dunkel, { skip: 'b' });
        });
      }
    },
  },
  // Bildstock an der Straße: Pfeiler, Nische, Dächlein (Franken, Bayern, Österreich, Böhmen, Polen)
  bildstock: {
    dach: WEISS,
    mass: [1, 1],
    baue(b) {
      b.F.box(0, 0, 0, 0.9, 0.3, 0.9, PAL.stone, { skip: 'b' });
      b.T.box(0, 0.3, 0, 0.46, 1.2, 0.46, WEISS, { skip: 'tb', g: [0.9, 1] });
      b.T.box(0, 1.5, 0, 0.74, 0.95, 0.6, WEISS, { skip: 'b' });
      if (!b.weit) {
        b.F.rect(0, 1.64, 0.306, 0.44, 0.62, 0x4a6076);
        b.F.rect(0, 1.7, 0.312, 0.2, 0.44, 0xe3b653);
      }
      // (die Giebel unter dem Dächlein)
      b.T.extrude([[-0.37, 2.45], [0.37, 2.45], [0, 2.95]], -0.3, 0.3, WEISS, { sides: false });
      b.gable(0, 2.45, 0, 0.74, 0.6, 0.5, DECKE.rot, { axis: 'z', part: b.F, oe: 0.14, og: 0.12, t: 0.08, ridge: false });
    },
  },
  // Wassertürme der USA: der alte auf vier Beinen mit spitzem Dach und der neue, eine Kugel auf schlankem Fuß
  wasserturm: {
    dach: WEISS,
    mass: [9, 9],
    baue(b) {
      const blech = FASSADE.alu;
      const seg = b.weit ? 8 : b.lod ? 12 : 20;
      // (die Beine enden an der Wand des Kessels: Sie gingen einen halben Meter an ihm vorbei, und der Ring schwebte um ihn, R84-A158)
      const [fuss, oben, H] = [4.1, 2.42, 20];
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.F.rod([sx * fuss, 0, sz * fuss], [sx * oben, H + 1.6, sz * oben], b.weit ? 0.24 : 0.17, blech, { seg: b.lod ? 4 : 6 });
      b.F.lathe(0, 0, 0, [[0.42, 0], [0.42, H - 0.6]], blech, { seg: b.lod ? 5 : 8 });
      if (!b.weit) {
        // Streben: zwei waagerechte Kränze, aus der Nähe dazu Kreuze
        for (const y of [6.8, 13.4]) {
          const q = fuss + ((oben - fuss) * y) / (H + 1.6);
          for (const s of [-1, 1]) {
            b.F.box(0, y, s * q, q * 2, 0.16, 0.16, blech);
            b.F.box(s * q, y, 0, 0.16, 0.16, q * 2, blech);
          }
        }
        // der Laufsteg rings um den Kessel, aus der Nähe mit Geländer
        b.F.lathe(0, H, 0, [[3.3, 1.5], [3.95, 1.5], [3.95, 1.62], [3.3, 1.62]], blech, { seg });
        if (!b.lod) {
          b.F.torus(0, H + 2.5, 0, 3.88, 0.05, blech, { seg, tube: 4 });
          for (let i = 0; i < 10; i++) { const w = (i * Math.PI) / 5; b.F.box(3.88 * Math.sin(w), H + 1.6, 3.88 * Math.cos(w), 0.07, 0.92, 0.07, blech, { skip: 'tb' }); }
        }
      }
      b.F.lathe(0, H, 0, [[0.4, -0.6], [2.1, 0], [3.2, 1.1], [3.4, 1.6], [3.4, 5.6], [3.7, 5.65], [0.15, 8.1], [0, 8.4]], blech, { seg });
      const r = b.weit ? 3.55 : 3.42; // (aus der Ferne trennt die Grafikkarte zwei Zentimeter nicht mehr)
      b.F.lathe(0, H, 0, [[r, 3.1], [r, 4.1]], DECKE.dunkelrot, { seg });
    },
  },
  wasserkugel: {
    dach: WEISS,
    mass: [7, 7],
    baue(b) {
      const seg = b.weit ? 8 : b.lod ? 12 : 20;
      const blech = FASSADE.frost;
      b.F.lathe(0, 0, 0, [[3.1, 0], [1.9, 2.2], [1.35, 5], [1.25, 17], [1.7, 19.4]], blech, { seg });
      const kugel = [];
      for (let i = 0, n = b.lod ? 6 : 10; i <= n; i++) {
        const w = -1.29 + ((1.29 + Math.PI / 2) * i) / n; // (unten schneidet die Kugel den Schaft)
        kugel.push([Math.max(0, 5.4 * Math.cos(w)), 22.6 + 3.9 * Math.sin(w)]);
      }
      b.F.lathe(0, 0, 0, kugel, blech, { seg });
      b.F.lathe(0, 0, 0, [[5.44, 22], [5.44, 23.2]], LACK.kornblume, { seg });
    },
  },
  mastdaenemark: fahnenmast(0xc8443c, HOLZ.weiss),
  mastschweden: fahnenmast(HOLZ.blau, 0xe8b93f),
  mastnorwegen: fahnenmast(0xc8443c, 0x3a5a86),
  mastfinnland: fahnenmast(HOLZ.weiss, 0x4a7fb0),
  // Amerikanischer Briefkasten an der Einfahrt, das Fähnchen oben: Es ist Post darin
  briefkasten: {
    dach: WEISS,
    mass: [0.4, 0.6],
    baue(b) {
      b.F.box(0, 0, 0, 0.11, 1.02, 0.11, HOLZ.braun, { skip: 'b' });
      const seg = b.lod ? 4 : 8;
      const halb = Array.from({ length: seg + 1 }, (_, i) => [0.14 * Math.cos((Math.PI * i) / seg), 1.18 + 0.14 * Math.sin((Math.PI * i) / seg)]);
      b.T.extrude([[-0.14, 1.02], [0.14, 1.02], ...halb], -0.28, 0.28, WEISS, { caps: 'fb', crease: 0.6 });
      if (b.lod) return;
      b.F.box(0.165, 1.12, 0.05, 0.03, 0.24, 0.04, LACK.geranie);
      b.F.box(0.165, 1.3, 0.1, 0.03, 0.09, 0.14, LACK.geranie);
    },
  },
};

/** Zäune, Hecken und Mauern (Stücke von STUECK Metern) und was an einer Gegend auffällt. */
export const ZAEUNE = ['hecke', 'staketen', 'jaegerzaun', 'gartenmauer', 'feldsteinmauer', 'ziegelmauer', 'hofmauer', 'japanmauer'];
