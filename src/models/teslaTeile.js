// Anbauteile der Außenhaut des Tesla: Leuchten, Lufteinlass, Radhäuser, Leisten, Fugen, Griffe, Spiegel und Räder. Alles
// sitzt auf der Form aus teslaForm.js bzw. in den Öffnungen, die teslaAussen.js ins Blech schneidet. Rechte Hälfte.
import * as THREE from 'three';
import { ACHSE, ACHSE_Y, uToZ, spline, kamm, form, haus, normale } from './teslaForm.js';
import {
  P, lerp, stufe, misch, Netz, versetzt, hinaus, seite, senkrecht, laengs, LAMPE_V, LAMPE_H, NEBEL, NEBEL_R, MULDE, DIFFUSOR, EINLASS, BLECH_UNTEN,
  R_OBEN, R_LAMPE, R_ACHSE, R_LIPPE, R_UNTEN, K_BUG, K_TUER, K_HINTEN, K_HECK, K_ENDE,
} from './teslaAussen.js';
import { STOFF, LICHT } from './teslaStoff.js';

const { min, max, abs, sin, cos, PI, sign, hypot } = Math;
const N = new THREE.Vector3();
/** f(0) … f(n) als Liste. */
const bis = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i));

const rubin = (k) => [0.05, 0.0016, 0.0016, 0, 0, k, 0];

// --- Leuchten ------------------------------------------------------------------------------------------------------
/**
 * Mulde hinter einer Öffnung im Blech (Spalten k0 … k1, Reihen a … b), tief(k) in Metern unter der Außenhaut. Am Rand hat
 * sie genau die Ecken des Blechs: Sonst blitzten zwischen beiden helle Punkte durch. extra: Spalten dazwischen, sie
 * laufen oben und unten in der nächsten Ecke zusammen.
 */
function schale(R, net, k0, k1, a, b, tief, stoff, extra = []) {
  const ks = [...bis(k1 - k0, (i) => k0 + i), ...extra].sort((p, q) => p - q);
  const rand = (i, j) => i === 0 || i === ks.length - 1 || j === 0 || j === b - a;
  net.flaeche(bis(b - a, (j) => ks.map((k, i) => {
    const p = R.pkt[Math.ceil(k)][a + j];
    if (rand(i, j)) return p;
    return versetzt(form, k % 1 ? R.bei(k, R.reihe(k, a + j)) : p, -tief(k) * (1 - ((2 * j) / (b - a) - 1) ** 4));
  })), stoff, 1, rand);
}
const anKante = (i, j) => j === 0; // die erste Reihe liegt am Blech (Netz.flaeche)

/** Glas über einer Leuchte: genau die Felder, die im Blech fehlen (Spalten k0 … k1, ab Reihe oben). */
function abdeckung(R, G, k0, k1, oben, farbe) {
  G.gitter(bis(R_LAMPE - oben, (j) => bis(k1 - k0, (i) => {
    const p = R.pkt[k0 + i][oben + j];
    return G.ecke(p, normale(form, p.u, p.x, p.y, N), farbe);
  })));
}

function leuchten(R, T, H, G) {
  const [v0, v1] = LAMPE_V;
  const tiefV = (k) => 0.06 * stufe(v0, v0 + 2.5, k) * (1 - stufe(v1 - 5, v1, k));
  schale(R, T, v0, v1, 0, R_LAMPE, tiefV, STOFF.gehaeuse);
  // Projektoren: Linse in einem dunklen Rohr mit blankem Ring, nach vorn gerichtet
  for (const [k, v, r, ab] of [[10.1, 0.46, 0.025, 0.03], [13.1, 0.47, 0.028, 0.036], [16.2, 0.48, 0.022, 0.032]]) {
    const p = versetzt(form, R.auf(k, 0, R_LAMPE, v), -ab);
    const d = P(N.z * 0.35 - 0.8, N.x * 0.35, N.y * 0.35);
    T.dreh(p, d, [[r * 1.12, -0.035], [r * 1.12, 0.004], [r * 1.02, 0.006]], 16, STOFF.gehaeuse);
    T.dreh(p, d, [[r * 1.03, 0.0062], [r * 0.95, 0.0035], [r * 0.93, -0.004]], 16, STOFF.chrom);
    H.dreh(p, d, [[r * 0.93, -0.003], [r * 0.75, 0.0045], [r * 0.38, 0.0098], [0.0005, 0.011]], 16, LICHT.linse);
  }
  // Tagfahrlicht: ein schmales Band an der Unterkante, das außen in die Spitze hochzieht (dort wird die Mulde flach)
  const kT = bis(29, (i) => lerp(v0 + 0.8, v1 - 0.6, i / 29));
  H.streifen(form, kT.map((k) => R.auf(k, 0, R_LAMPE, 0.84)), 0.011, kT.map((k) => -0.16 * tiefV(k)), LICHT.tag);
  abdeckung(R, G, v0, v1, 0, [1, 1, 1, 0.3, 0]);

  // Nebelscheinwerfer: Tasche in der Ecke des Stoßfängers, darin eine schmale Linse
  {
    const [n0, n1] = NEBEL;
    schale(R, T, n0, n1, ...NEBEL_R, (k) => 0.04 * stufe(n0, n0 + 2, k), STOFF.gehaeuse, [n0 + 1.5, n1 - 0.25]);
    H.fleck(form, (a, b) => R.auf(lerp(n0 + 1.7, n1 - 0.6, a), ...NEBEL_R, 0.52 + (b - 0.5) * 0.4 * (1 - (2 * a - 1) ** 6) ** 0.5), 12, 4, (a, b) => -0.024 + 0.01 * (1 - (2 * b - 1) ** 2) * (1 - (2 * a - 1) ** 6), LICHT.nebel);
  }

  // Rückleuchten: flaches Gehäuse aus Rubinglas, darin ein heller Bogen, der um die Ecke läuft und zur Mitte offen ist
  const [h0, h1] = LAMPE_H;
  const tief = (k) => 0.024 * stufe(h0, h0 + 3, k) * (1 - stufe(h1 - 1.2, h1, k));
  schale(R, H, h0, h1, R_OBEN, R_LAMPE, tief, (a, b) => rubin(0.1 + 0.25 * abs(2 * b - 1)));
  const bogen = [];
  for (let i = 0; i <= 18; i++) bogen.push(R.auf(lerp(h1 - 0.5, h0 + 3, i / 18), R_OBEN, R_LAMPE, 0.2));
  for (let i = 1; i < 6; i++) bogen.push(R.auf(h0 + 3 - 0.8 * sin((PI * i) / 6), R_OBEN, R_LAMPE, 0.5 - 0.3 * cos((PI * i) / 6)));
  for (let i = 0; i <= 18; i++) bogen.push(R.auf(lerp(h0 + 3, h1 - 0.5, i / 18), R_OBEN, R_LAMPE, 0.8));
  H.streifen(form, bogen, 0.013, -0.008, LICHT.rot);
  // Rückfahrlicht innen auf dem Deckel
  H.fleck(form, (a, b) => R.auf(lerp(h1 - 3.1, h1 - 0.9, a), R_OBEN, R_LAMPE, lerp(0.4, 0.6, b)), 4, 1, -0.0095, LICHT.weiss);
  // Blinker: ein gelbes Feld mitten im Bogen
  H.fleck(form, (a, b) => R.auf(lerp(h0 + 4.2, h0 + 9.4, a), R_OBEN, R_LAMPE, lerp(0.41, 0.59, b)), 8, 1, -0.0085, LICHT.blinker);
  abdeckung(R, G, h0, h1, R_OBEN, [26, 0.5, 0.4, 0.4, 0]);
  // Blinker an der Seite: im Gehäuse der Kamera am Kotflügel (anbau)
  H.fleck(form, (a, b) => seite(form, lerp(1.202, 1.243, a), 0.7832 + lerp(0.004, -0.004, b) - 0.05 * (a - 0.5) * 0.04), 4, 1, 0.0062, [0.03, 0.014, 0.006, 0, 0, 0, -0.8]);
  // Rückstrahler unten außen im Stoßfänger
  H.fleck(form, (a, b) => R.bei(lerp(DIFFUSOR + 0.4, DIFFUSOR + 4.6, a), lerp(0.405, 0.378, b)), 8, 1, -0.012, [0.12, 0.002, 0.002, 0, 0, 0.1, 0]);
}

// --- Öffnungen unten, Radhäuser, Unterboden ------------------------------------------------------------------------
/** So weit reicht das Radhaus an Spalte k zur Mitte: Vorn lenken die Räder, hinten sitzt die Rückbank dazwischen. */
const tiefRad = (k) => (k < K_HINTEN ? 0.42 : 0.62);
/** Punkte der unteren Kante des Diffusors in Spalte k. */
const heckKante = (R, k) => {
  const p = R.bei(k, 0.2);
  return P(p.u - 0.03, p.x, 0.172);
};

function oeffnungen(R, T) {
  const { pkt } = R;
  // Lufteinlass: ein flacher Kasten, davor zwei Lamellen
  {
    const oben = pkt.slice(0, EINLASS + 1).map((sp) => sp[R_ACHSE]);
    const unten = pkt.slice(0, EINLASS + 1).map((sp) => sp[R_ACHSE + 2]);
    const hinten = (p) => P(p.u + 0.075, p.x * 0.985, lerp(p.y, 0.28, 0.12));
    const rand = [...oben, pkt[EINLASS][R_ACHSE + 1], ...unten.toReversed()];
    // (hinten eine gerade Kante wie an der Rückwand, sonst schien dort die Straße als heller Strich durch)
    const tief = rand.map(hinten);
    tief[EINLASS + 1] = misch(tief[EINLASS], tief[EINLASS + 2], 0.5);
    T.flaeche([rand, tief], STOFF.hohl, 1, anKante);
    T.flaeche([oben.map(hinten), unten.map(hinten)], STOFF.hohl, 1);
    for (const y of [0.262, 0.297]) {
      const p = (k, ab, dy) => {
        const q = R.bei(k, y);
        return P(q.u + ab, q.x, y + dy);
      };
      T.flaeche([[0.05, 0.004], [0.016, 0.0055], [0.013, 0], [0.016, -0.0055], [0.05, -0.004]].map(([ab, dy]) => oben.map((_, k) => p(k, ab, dy))), STOFF.matt, 1);
    }
  }
  // Lippe unter dem Blech: Bug, Schweller und Heckecken unten in schwarzem Kunststoff
  for (const [von, nach] of BLECH_UNTEN) {
    const ende = von === K_HECK ? DIFFUSOR : nach;
    T.gitter([R_LIPPE, R_UNTEN].map((j) => pkt.slice(von, ende + 1).map((sp) => T.ecke(sp[j], normale(form, sp[j].u, sp[j].x, sp[j].y, N), STOFF.kunststoff))));
  }
  // Halter des vorderen Kennzeichens: folgt der Rundung des Bugs, das Schild liegt darauf (tesla.js)
  {
    const p = (x, y, ab) => P(laengs(form, x, 0.43, -1).u - ab, x, y);
    const xs = [0, 0.05, 0.1, 0.15, 0.2, 0.24, 0.264];
    const [y0, y1] = [0.43 - 0.0605, 0.43 + 0.0605];
    const rand = [...xs.map((x) => p(x, y1, 0.007)), ...xs.toReversed().map((x) => p(x, y0, 0.007))];
    T.flaeche([rand.map((q) => P(q.u + 0.014, q.x, q.y)), rand], STOFF.matt, 1);
    T.flaeche([xs.map((x) => p(x, y1, 0.007)), xs.map((x) => p(x, y0, 0.007))], STOFF.matt, 1);
  }
  // Mulde des hinteren Kennzeichens. Ihre Wände sind matt: Sie sind nur 1 bis 2 cm tief und aus der Drohne haarfein. Glänzend
  // spiegelte jede vom Boden bis zum Himmel alles, und rund um das Kennzeichen standen einzelne helle Bildpunkte
  {
    const [o, u] = [R_LAMPE, R_LAMPE + 3];
    const oben = pkt.slice(MULDE).map((sp) => sp[o]);
    const unten = pkt.slice(MULDE).map((sp) => sp[u]);
    const seit = [pkt[MULDE][o + 1], pkt[MULDE][o + 2]];
    const innen = (p) => P(4.602, p.x * 0.97, lerp(p.y, 0.833, 0.07));
    const rand = [...oben.toReversed(), ...seit, ...unten];
    T.flaeche([rand, rand.map(innen)], STOFF.matt, -1, anKante);
    T.platte([innen(oben[0]), P(4.602, 0, innen(oben[0]).y), P(4.602, 0, innen(unten[0]).y), innen(unten[0])], N.set(0, 0, 1), STOFF.glanz);
  }
  // Diffusor: schwarzer Kunststoff mit senkrechten Finnen, ein Stück hinter dem Blech
  {
    // oben und an der Seite genau die Ecken des Blechs. Unten tritt es dort weiter zurück als die Kante daneben: Aus ihren
    // Nachbarn gerechnet schaute deren erste Ecke zur Seite nach oben, in der tiefen Sonne stand da ein heller Fleck
    const ks = bis(K_ENDE - DIFFUSOR, (i) => DIFFUSOR + i);
    const o = R_ACHSE - 1;
    T.flaeche([
      ks.map((k) => pkt[k][o]),
      ks.map((k, i) => (i ? versetzt(form, R.bei(k, R.reihe(k, o) - 0.007), -0.014) : pkt[k][o])),
      ...[R_ACHSE, R_ACHSE + 1, R_ACHSE + 2, R_LIPPE].map((j) => ks.map((k, i) => (i ? versetzt(form, pkt[k][j], -0.016) : pkt[k][j]))),
      ks.map((k, i) => (i ? heckKante(R, k) : pkt[k][R_UNTEN])),
    ], STOFF.kunststoff, 1, (i, j) => i === 0 || j === 0 || (i === 1 && j === 6));
    for (const x of [0.13, 0.36]) {
      const w = [0.38, 0.32, 0.26, 0.2, 0.175].map((y, i) => {
        const p = laengs(form, x, y, 1);
        return P(p.u - (i === 4 ? 0.02 : 0.016), x, y);
      });
      const kante = w.map((p, i) => P(p.u + [0, 0.012, 0.016, 0.018, 0.02][i], x, p.y));
      T.flaeche([w.map((p) => P(p.u, x - 0.009, p.y)), kante.map((p) => P(p.u, x - 0.003, p.y)), kante.map((p) => P(p.u, x + 0.003, p.y)), w.map((p) => P(p.u, x + 0.009, p.y))], STOFF.kunststoff, 1);
    }
  }
  // Radhäuser: Falz an der Kante des Radlaufs, Innenkotflügel, senkrechte Wände unter der Achse, Innenwand
  for (const [von, nach, a] of [[K_BUG, K_TUER, ACHSE[0]], [K_HINTEN, K_HECK, ACHSE[1]]]) {
    const wand = (k) => pkt[k].slice(R_ACHSE, R_UNTEN + 1);
    const weg = [...wand(von).toReversed(), ...pkt.slice(von + 1, nach).map((sp) => sp[R_ACHSE]), ...wand(nach)];
    // nach innen etwas weiter als der Radlauf, unten am Unterboden nicht
    const weiter = (p, x, k) => P(a + (p.u - a) * lerp(1, k, min(1, (p.y - 0.155) / (ACHSE_Y - 0.155))), x, p.y > ACHSE_Y ? ACHSE_Y + (p.y - ACHSE_Y) * k : p.y);
    const G = [weg, weg.map((p) => P(p.u, p.x - 0.016, p.y)), weg.map((p) => weiter(p, p.x - 0.022, 1.045)), weg.map((p) => weiter(p, tiefRad(von), 1.045))];
    T.flaeche(G, STOFF.hohl, 1, anKante);
    T.platte(G[3], N.set(1, 0, 0), STOFF.hohl);
  }
  // Unterboden
  const boden = pkt.map((sp, k) => (k > K_BUG && k < K_TUER) || (k > K_HINTEN && k < K_HECK) ? P(sp[R_ACHSE].u, tiefRad(k), 0.155) : k > DIFFUSOR ? heckKante(R, k) : sp[R_UNTEN]);
  const sprung = (k, r) => [K_BUG, K_HINTEN].includes(k) ? [r, P(r.u, tiefRad(k), r.y)] : [K_TUER, K_HECK].includes(k) ? [P(r.u, tiefRad(k), r.y), r] : [r];
  const aussen = boden.flatMap((r, k) => sprung(k, r));
  T.gitter([aussen, aussen.map((r) => P(r.u, 0, r.y))].map((z) => z.map((p) => T.ecke(p, N.set(0, -1, 0), STOFF.hohl))));
}

// --- Leisten, Fugen, Griffe ----------------------------------------------------------------------------------------
const hSaeule = (u, b, oben) => lerp(kamm(u) + 0.008, oben, b);
/** Höhe der Oberkante der Fenster bei u. */
function fensterOben(R, u) {
  const F = R.fenster;
  let i = 0;
  while (i < F.length - 2 && F[i + 1].u < u) i++;
  return lerp(F[i].y, F[i + 1].y, min(1, max(0, (u - F[i].u) / (F[i + 1].u - F[i].u))));
}

/** Von p aus d Meter auf der Form quer zum Wagen nach außen. */
function neben(p, d) {
  for (let i = 0; i < 3; i++) {
    normale(form, p.u, p.x, p.y, N);
    const w = d / 3 / hypot(N.x, N.y);
    const q = P(p.u, p.x + N.y * w, p.y - N.x * w);
    p = versetzt(form, q, -form(q.u, q.x, q.y));
  }
  return p;
}

function leisten(R, T) {
  const bugspitze = R.dachRand[R.saeule].u + 0.045;
  // Leiste unter den Fenstern: Sie liegt in der Falte zwischen Brüstung und Scheibe. Vorn kommt sie unter dem Fuß des Spiegels
  // hervor, hinten schneidet der Rahmen darüber sie schräg ab
  T.fleck(form, (a, b) => {
    const u = lerp(bugspitze, R.spitze.u, a);
    const p = R.sims(u);
    if (b < 1) return neben(p, (0.5 - b) * 0.018 * (1 - 0.8 * stufe(0.9, 1, a)));
    const hoch = p.y + 0.015 * stufe(bugspitze, bugspitze + 0.045, u);
    return seite(form, u, u < R.fensterVorn ? hoch : min(hoch, fensterOben(R, u) + 0.002));
  }, 56, 2, (a, b) => [0.0008, 0.003, 0.002][2 * b], STOFF.leiste);
  // Der Spalt darunter, zwischen Blech und Scheibe: Die Leiste deckt ihn nur von außen, durch das Glasdach sähe man sonst
  // neben dem Fenster gegenüber nach draußen. Oben hat er die Ecken des Blechs. (Im Netz des Glases läge er auf dem Dach:
  // Glas schreibt keine Tiefe, darin gewinnt, was später gezeichnet wird. Er stand dort als heller Strich)
  T.gitter([
    R.brust.map((p) => T.ecke(p, normale(form, p.u, p.x, p.y, N), STOFF.rand)),
    R.brust.map((p) => T.ecke(R.scheibe(p.u, 0.02), normale(haus, p.u, p.x, p.y, N), STOFF.rand)),
  ], null, -1);
  // Rahmen über den Fenstern
  const F = R.fenster;
  const feld = (u, x, y) => (u < 2.6 ? haus : form)(u, x, y);
  T.fleck(feld, (a, b) => {
    const t = a * (F.length - 1);
    const i = min(F.length - 2, Math.floor(t));
    const p = misch(F[i], F[i + 1], t - i);
    return seite(feld, p.u, p.y + lerp(0.004, -0.015, b) * (1 - 0.85 * stufe(0.92, 1, a)));
  }, 46, 1, 0.0022, STOFF.leiste);
  // Spalt zwischen Glas und Blech: rund um Frontscheibe, Glasdach und Heckscheibe
  T.streifen(haus, [...R.dachRand.slice(R.saeule), ...R.glasRand.slice(1)], 0.008, 0.0012, STOFF.fuge);
  // Windlauf: schwarzer Kunststoff am Fuß der Frontscheibe, darin sitzen die Wischer; hinten eine Dichtung
  T.fleck(haus, (a, b) => {
    const x = (R.dachRand[R.saeule].x + 0.004) * a;
    return senkrecht(haus, R.fussV(x) + lerp(-0.012, lerp(0.052, 0.02, a * a), b), x);
  }, 17, 2, 0.002, STOFF.matt);
  // (bis in die Ecke, wo sie die Fugen neben dem Glas und neben dem Deckel trifft. Auf dem letzten Stück hebt sich das Blech
  // zur Schulter von der Scheibe ab, dort steht sie auch senkrecht im Spalt)
  const dichtung = [...bis(11, (i) => senkrecht(haus, R.fussH(0.0442 * i) - 0.003, 0.0442 * i)), R.glasRand[R.glasRand.length - 1]];
  T.streifen(haus, dichtung, 0.012, 0.0015, STOFF.fuge);
  T.gitter([0, 0.015].map((tief) => dichtung.slice(-2).map((p) => T.ecke(P(p.u, p.x, p.y - tief), normale(form, p.u, p.x, p.y, N), STOFF.rand))), null, 1);
  // B-Säule, Steg vor dem hinteren Dreiecksfenster, Dreieck am Spiegel
  // (innen haben beide Säulen eine Verkleidung: Durch die Fenster gegenüber gesehen fehlten sie sonst)
  const steg = (u0, u1, o0, o1) => {
    const p = (a, b) => {
      const u = lerp(lerp(u0, u1, a), lerp(o0, o1, a), b);
      return seite(haus, u, hSaeule(u, b, fensterOben(R, u) - 0.006));
    };
    T.fleck(haus, p, 3, 7, 0.0012, STOFF.glanz);
    T.flaeche(bis(3, (j) => [-0.1, 1.1].map((a) => versetzt(haus, p(a, j / 3), -0.009))), STOFF.kunststoff);
  };
  steg(2.592, 2.69, 2.575, 2.668);
  steg(3.49, 3.53, 3.385, 3.42);
  T.fleck(haus, (a, b) => {
    const u = lerp(F[R.vorn].u + 0.012, 1.625, a);
    return seite(haus, u, hSaeule(u, b, max(kamm(u) + 0.01, fensterOben(R, u) - 0.004)));
  }, 8, 3, 0.0012, STOFF.glanz);
}

/** Punkte entlang einer Kurve durch [[u, y], …] auf der Flanke. */
const flanke = (w, n) => {
  const s = [0];
  for (let i = 1; i < w.length; i++) s.push(s[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]));
  const fu = spline(w.map(([u], i) => [s[i], u]));
  const fy = spline(w.map(([, y], i) => [s[i], y]));
  return bis(n, (i) => {
    const t = (s[s.length - 1] * i) / n;
    return seite(form, fu(t), fy(t));
  });
};

function fugen(R, T) {
  const fuge = (w, hub = 0.002) => T.streifen(form, w, 0.0055, hub, STOFF.fuge);
  // Vordertür, Mitte, Hintertür (um den Radlauf herum), Schweller; oben kreuzen sie die Brüstung bis an die Leiste
  const sims = (von, u, y) => {
    const [a, b] = [R.sims(von).x + 0.007, seite(form, u, y).x - 0.004];
    return bis(4, (i) => senkrecht(form, lerp(von, u, i / 5), lerp(a, b, i / 4)));
  };
  fuge([...sims(1.628, 1.62, 0.95), ...flanke([[1.62, 0.95], [1.56, 0.94], [1.495, 0.91], [1.45, 0.85], [1.427, 0.72], [1.435, 0.55], [1.465, 0.4], [1.5, 0.3], [1.545, 0.245]], 30)]);
  fuge(flanke([[2.635, 0.982], [2.64, 0.8], [2.655, 0.5], [2.67, 0.24]], 16));
  const lauf = (w, r) => [ACHSE[1] - r * cos(w), ACHSE_Y + r * sin(w)];
  fuge([...sims(3.586, 3.577, 1.035), ...flanke([[3.577, 1.035], [3.545, 0.93], [3.51, 0.85], lauf(1.02, 0.45), lauf(0.7, 0.43), lauf(0.4, 0.425), lauf(0.12, 0.425), [3.285, 0.285], [3.24, 0.24]], 40)], 0.003);
  fuge(flanke([[1.545, 0.24], [2.1, 0.238], [2.7, 0.237], [3.24, 0.238]], 24));
  // Stoßfänger vorn und hinten: von der Leuchte zum Radlauf
  fuge(bis(12, (i) => R.auf(21, R_LAMPE, R_ACHSE, lerp(0.004, 0.98, i / 12))));
  const leuchte = R.pkt[LAMPE_H[0] + 5][R_LAMPE];
  fuge(flanke([[leuchte.u, leuchte.y - 0.001], [4.318, 0.85], [4.275, 0.798], [4.21, 0.735], [4.13, 0.668], [4.05, 0.594], [4.012, 0.556]], 16));
  // Haube: vorn quer von Leuchte zu Leuchte, seitlich vom Ende der Leuchte innen am Kotflügel entlang
  fuge(bis(15, (i) => R.auf(lerp(0, LAMPE_V[0] + 0.1, i / 15), 0, R_OBEN, 0.05)));
  const kante = spline([[0.45, 0.713], [0.6, 0.73], [0.84, 0.74], [1.1, 0.745], [1.3, 0.748], [1.6, 0.75]]);
  fuge(bis(33, (i) => lerp(0.455, 1.6, i / 33)).map((u) => senkrecht(form, u, kante(u))));
  // Kofferraumdeckel, ein Zug: neben der Heckscheibe, über die Schulter (Fächer um einen Punkt innen im Deckel), durch die
  // Leuchte gerade herunter und mit runder Ecke unter der Mulde quer
  const E = R.glasRand[R.glasRand.length - 1];
  const X = spline([[E.u - 0.002, E.x + 0.002], [4.1, 0.566], [4.2, 0.584], [4.32, 0.597], [4.45, 0.602]]);
  const w = bis(8, (i) => lerp(E.u - 0.002, 4.2, i / 8)).map((u) => senkrecht(form, u, X(u)));
  for (let i = 1; i <= 26; i++) {
    const [s, c] = [sin((i / 26) * 1.72), cos((i / 26) * 1.72)];
    w.push(hinaus(form, P(4.2, X(c > 0.6 ? 4.2 + (0.25 * s) / c : 4.45), 0.82), P(s, 0, c), 0.6));
  }
  const [rx, ry, r] = [0.512, 0.76, 0.09];
  for (let i = 1; i <= 8; i++) w.push(laengs(form, rx + r * cos((PI * i) / 16), ry - r * sin((PI * i) / 16), 1));
  for (let i = 1; i <= 14; i++) w.push(laengs(form, lerp(rx, 0, i / 14), ry - r, 1));
  fuge(w);
}

/** Länglicher, an den Enden runder Fleck an der Flanke: Mitte (u, y), Länge, halbe Höhe vorn und hinten. */
function plakette(T, u, y, lang, h0, h1, lift, stoff, neig = 0) {
  T.fleck(form, (a, b) => {
    const x = 2 * a - 1;
    const r = (1 - abs(x) ** 8) ** 0.5 * lerp(h0, h1, a);
    return seite(form, u + (x * lang) / 2, y + (x * lang * neig) / 2 + (1 - 2 * b) * r);
  }, 13, 2, (a, b) => lift * (b === 0.5 ? 1 : 0.25), stoff);
}

function anbau(R, T) {
  // bündige Türgriffe in einer feinen Fuge
  for (const [u, y] of [[2.435, 0.868], [3.355, 0.897]]) {
    plakette(T, u, y, 0.226, 0.0125, 0.0165, 0.0006, STOFF.rand, 0.03);
    plakette(T, u, y, 0.216, 0.0085, 0.0125, 0.0028, STOFF.griff, 0.03);
  }
  // Kamera im Kotflügel
  plakette(T, 1.235, 0.782, 0.094, 0.0075, 0.011, 0.005, STOFF.glanz, -0.05);
  const p = seite(form, 1.262, 0.78);
  normale(form, p.u, p.x, p.y, N);
  T.dreh(P(p.u + N.z * 0.004, p.x + N.x * 0.004, p.y + N.y * 0.004), P(N.z + 0.5, N.x, N.y), [[0.0075, -0.003], [0.0075, 0.002], [0.005, 0.003]], 12, STOFF.kunststoff);
}

// --- Spiegel -------------------------------------------------------------------------------------------------------
/** Mitte des Spiegelglases (u, x, y) und Größe des Gehäuses. */
export const SPIEGEL = { u: 1.7, x: 0.928, y: 1.012, b: 0.105, h: 0.066, t: 0.1 };
/** Umriss: außen höher und rund, innen flacher. */
const umriss = (w) => {
  const [c, s] = [cos(w), sin(w)];
  const x = sign(c) * abs(c) ** 0.72;
  const y = sign(s) * abs(s) ** 0.8;
  return [x * SPIEGEL.b, y * SPIEGEL.h * lerp(0.86, 1.06, (x + 1) / 2) - 0.006 * x];
};
function spiegel(M, S) {
  const { u, x, y, t } = SPIEGEL;
  const n = 26;
  // Schale: vom Rand am Glas nach vorn gewölbt, die Nase sitzt weiter innen und tiefer
  M.flaeche([0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.96, 1].map((v) => bis(n, (i) => {
    const [ex, ey] = umriss((i / n) * 2 * PI);
    const r = v === 1 ? 0.001 : (1 - v ** 2.4) ** 0.52;
    return P(u - t * v, x + ex * r - 0.02 * v * v, y + ey * r - 0.004 * v * v);
  })), null, -1);
  // Rahmen und darin, ein paar Millimeter tiefer, das Glas
  const innen = (d, hinten) => (i) => {
    const [ex, ey] = umriss((i / n) * 2 * PI);
    const r = hypot(ex, ey);
    return P(u + hinten, x + ex * (1 - d / r), y + ey * (1 - d / r));
  };
  M.flaeche([[0, 0], [0.003, 0.003], [0.008, 0.003], [0.011, -0.004]].map((w) => bis(n, innen(...w))), null, 1);
  S.platte(Array.from({ length: n }, (_, i) => innen(0.0095, -0.001)(i)), N.set(0, 0, 1), null);
  // Fuß: flacher Arm aus der Tür zur Unterseite des Gehäuses, sein inneres Ende steckt im Wagen (im selben Netz: er hängt
  // mit, wenn der Spiegel nach einem Rempler hängt, damage-fx.js)
  M.flaeche(bis(12, (j) => {
    const w = (j / 12) * 2 * PI;
    return bis(5, (i) => {
      const a = i / 5;
      return P(u - lerp(0.028, 0.048, a) + cos(w) * lerp(0.056, 0.036, a), lerp(0.74, 0.878, a), lerp(0.948, 0.968, a) + sin(w) * lerp(0.022, 0.014, a) + 0.016 * a * a);
    });
  }), null, 1);
}

// --- Rad -----------------------------------------------------------------------------------------------------------
/** Rad um die x-Achse, Außenseite nach +x: Reifen, Felge mit fünf Doppelspeichen, Bremsscheibe. */
function rad(T, r = 0.335, breit = 0.235) {
  const O = P(-uToZ(0), 0, 0); // Radmitte im Ursprung (z = u − L / 2)
  const X = P(0, 1, 0);
  const b = breit / 2;
  const f = 0.235; // Radius der Felge
  T.dreh(O, X, [[f + 0.02, -b + 0.012], [r - 0.014, -b + 0.012], [r, -b + 0.05], [r, b - 0.05], [r - 0.007, b - 0.02],
    [r - 0.03, b - 0.004], [f + 0.032, b], [f + 0.012, b - 0.002], [f, b - 0.01]], 48, STOFF.gummi);
  // Felgenhorn, Bett, Rückwand, Bremsscheibe
  T.dreh(O, X, [[f + 0.001, b - 0.011], [f - 0.004, b - 0.005], [f - 0.012, b - 0.014]], 48, STOFF.horn);
  // (sie greifen ineinander: Horn und Bett haben verschieden viele Ecken, dazwischen blitzte sonst die Straße durch)
  T.dreh(O, X, [[f - 0.0075, b - 0.0125], [f - 0.03, -0.01], [0.08, -0.012]], 24, STOFF.hohl);
  T.dreh(O, X, [[0.168, 0.01], [0.166, 0.02], [0.066, 0.02]], 24, STOFF.scheibe);
  // Speichen: Vorderseite leicht gewölbt, Flanken nach hinten
  const h = spline([[0.03, 0.074], [0.08, 0.079], [0.14, 0.088], [0.2, 0.098], [f - 0.008, 0.103]]);
  const q = [0.052, 0.1, 0.16, f - 0.009];
  for (let k = 0; k < 5; k++) {
    for (const s of [-1, 1]) {
      const w = (qq) => ((k + 0.25) * 2 * PI) / 5 + s * lerp(0.2, 0.235, (qq - 0.05) / 0.17);
      // quer zur Speiche: e = −1 … 1, tief hinter der Vorderseite
      const punkt = (qq, e, tief) => {
        const halb = lerp(0.0185, 0.0125, (qq - 0.05) / 0.17);
        const [c, z] = [cos(w(qq)), sin(w(qq))];
        return P(O.u + c * qq - z * e * halb, h(qq) - tief, z * qq + c * e * halb);
      };
      T.flaeche([-1, -0.75, 0, 0.75, 1].map((e) => q.map((qq) => punkt(qq, e, abs(e) === 1 ? 0.005 : abs(e) * 0.0015))), STOFF.felge, -1);
      // (dunkel: Der Wagen empfängt keinen Schatten, und im Radkasten blitzten sie sonst weiß in der Sonne auf)
      for (const e of [-1, 1]) T.flaeche([[e, 0.005], [e * 0.86, 0.045]].map(([ee, t]) => q.map((qq) => punkt(qq, ee, t))), STOFF.flanke, -e);
    }
  }
  // Nabe mit Kappe
  T.dreh(O, X, [[0.072, 0.012], [0.07, 0.066], [0.06, 0.074], [0.034, 0.075], [0.03, 0.08], [0.0005, 0.082]], 24, (j) => (j < 2 ? STOFF.flanke : STOFF.felge));
}

/** Ladeklappe links hinten: Mitte (u, Höhe), halbe Breite und Höhe, Breite der Fuge. */
export const PORT = { u: 4.2, y: 0.872, hu: 0.062, hy: 0.046, fuge: 0.0045 };
/** Punkt auf ihrem Umriss (Rechteck mit runden Ecken), w Winkel, a Anteil von der Mitte (0) bis zum Rand (1). */
export function portUmriss(w, a, d = 0) {
  const ecke = (v) => sign(v) * abs(v) ** (1 / 3);
  return seite(form, PORT.u + a * (PORT.hu - d) * ecke(cos(w)), PORT.y + a * (PORT.hy - d) * ecke(sin(w)));
}

/** Netze aller Anbauteile. */
export function teile(R) {
  const T = new Netz({ color: 3, stoff: 3 });
  const H = new Netz({ color: 3, licht: 4 });
  const G = new Netz({ color: 4, tuer: 1 });
  const M = new Netz();
  const S = new Netz();
  leuchten(R, T, H, G);
  oeffnungen(R, T);
  leisten(R, T);
  fugen(R, T);
  anbau(R, T);
  spiegel(M, S);
  const W = new Netz({ color: 3, stoff: 3 });
  rad(W);
  // nur links: die Fuge der Ladeklappe
  const K = new Netz({ color: 3, stoff: 3 });
  K.streifen(form, bis(48, (i) => portUmriss((i / 24) * PI, 1)), 0.004, 0.0016, STOFF.fuge);
  return { T, H, G, M, S, W, K: K.kehren() };
}
