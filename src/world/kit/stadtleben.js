// Stadt-Baukasten, Teil Stadtleben: wer in einem Ort alles unterwegs ist, über die Menschen des Plans (layout.js) hinaus
// (23.12.2026, Michael: „Ja, die Welt im Spiel soll auch in den Städten lebendig werden“). Rein rechnerisch, ohne three.js.
//
// Auf den Gehwegen gehen Leute in beide Richtungen und rechts aneinander vorbei: allein, zu zweit, mit einem Kind an der
// Hand, mit Hund. Andere sitzen auf den Bänken und im Café, kaufen an den Ständen ein, schauen in Schaufenster, warten auf die
// Straßenbahn, reden miteinander oder hören dem Straßenmusiker zu, und Kinder rennen um den Baum auf dem Platz. Auf dem
// Weihnachtsmarkt stehen mehr Gäste vor den Hütten, und Familien schlendern um den Baum.
//
// Regeln: Niemand betritt die Fahrbahn. Auf dem Gehweg vor einem Brunnen am Straßenrand geht keiner (dort steht die Kamera von
// BrunnenTV), am Kaugummiautomaten, am Ladepark, in der freien Parklücke am Weihnachtsmarkt und vor dessen erster Hütte auch
// nicht (dort steigt Mini Adam aus). Niemand steht einem Brunnen im Weg (layout.js sightBlockers) oder in dem, was der Plan aufgestellt hat.
// Alles hängt nur am Ort: derselbe Plan, dieselben Leute (tools/gehende-test.mjs).
import { rng, stumm } from './citycore.js';
import { STREET, aabb, hashKey, sightBlockers, vorTiefe, vorbauHaus } from './layout.js';
import { shuffle } from '../../util.js';

const TAU = Math.PI * 2;

/** So viel ist los: Gruppen je 100 m Gehweg und Richtung, Gespräche auf dem Platz, je Größe des Orts (sizeOf). */
const LOS = {
  dorf: { gehen: 1.7, reden: 1, bank: 0.35, rand: 90, fenster: 0.2, musik: 0 },
  klein: { gehen: 3.3, reden: 2, bank: 0.45, rand: 60, fenster: 0.3, musik: 0.5 },
  stadt: { gehen: 4.6, reden: 4, bank: 0.55, rand: 45, fenster: 0.4, musik: 0.8 },
  gross: { gehen: 5.4, reden: 5, bank: 0.6, rand: 38, fenster: 0.45, musik: 1 },
};
/** So viele davon sind zur Uhrzeit (Minuten seit Mitternacht) unterwegs: tagsüber alle, nachts nur ein paar Erwachsene. */
export function tageszeit(uhr) {
  const h = ((((uhr ?? 840) / 60) % 24) + 24) % 24;
  if (h < 5.5 || h >= 23) return 0.25;
  if (h < 7 || h >= 21.5) return 0.55;
  return 1;
}

// --- Der freie Weg auf dem Gehweg ---------------------------------------------------------------------------------------
// Alles quer in Metern ab der Bordsteinkante (d), längs in u. Vorn liegt der Streifen mit Bäumen, Laternen und Autos, hinten
// stehen Bänke und Kleinkram an der Hauswand. Dazwischen gehen die Leute auf zwei Spuren.
export const WEG = {
  takt: 0.5, // Raster längs
  halb: 0.36, // halbe Breite eines Menschen, der geht: Am breitesten ist sein Kopf (figur.js)
  seit: 0.29, // so weit gehen zwei nebeneinander links und rechts der Spur
  schirm: 0.62, // … und seines Regenschirms
  vorbei: 0.72, // so nah kommen sich die Mitten zweier Leute, die aneinander vorbeigehen
  davor: 0.55, // so weit vor einem Hindernis (längs) ist man ihm schon ausgewichen
  rand: 2.46, // näher am Bordstein geht keiner
  spur: [2.76, 3.98], // hier gehen sie, wo Platz ist: straßenseitig, hausseitig
  steil: 0.34, // höchstens so weit zur Seite je Raster
  kurz: 15, // kürzere Stücke bleiben leer
  brunnen: 6.5, // so weit um das Becken eines Brunnens am Gehweg bleibt der Weg davor leer
};
// (m) so viel mehr Abstand halten Gehende von einem Menschen als von einem Ding: Beide Köpfe sind breit. Ein Händler beugt sich vor
const KOPF = { markt: 0.16, sonst: 0.06 };
const SCHIRM_AB = 1.6; // (m) so hoch hängt der Rand eines Regenschirms: Was niedriger ist, stört ihn nicht
const BODEN = /^(pavement|plaza|lawn)/;
const OHNE = /^(pigeon|lampBanner|xmasBogen|guitarCase)/;

// (Die Häuser der zweiten Reihe gibt es nur in der Fernform: Wer nach ihren Angaben fragt, baut die nahe umsonst)
const NUR_FERN = {};
/**
 * Was einem Gehenden im Weg ist, als Hüllen [x0, x1, z0, z1]: von Bäumen der Stamm, von Laternen der Mast, wer sitzt mit den Knien.
 * Nur, was höher ist als hoch (m).
 */
function hindernisse(plan, infoOf, hoch = 0.2) {
  const out = [];
  for (const it of plan.items) {
    if (it.external || !it.fp || it.fp.h <= hoch || BODEN.test(it.name) || OHNE.test(it.name)) continue;
    const info = it.tiefe ? NUR_FERN : infoOf(it.name);
    const fp = it.fp.thin ?? it.fp;
    const stamm = it.fp.thin ? Math.max(0.17, fp.hw, fp.hd) : 0.17;
    if (info.kind === 'tree') out.push([fp.cx - stamm, fp.cx + stamm, fp.cz - stamm, fp.cz + stamm]);
    else if (/^msWegweiser/.test(it.name)) out.push([fp.cx - 0.2, fp.cx + 0.2, fp.cz - 0.2, fp.cz + 0.2]);
    else if (info.sit) out.push(aabb({ ...fp, cx: it.x + Math.sin(it.ry) * 0.15, cz: it.z + Math.cos(it.ry) * 0.15, hd: 0.48 }));
    else if (info.person) out.push([...aabb(fp), KOPF[info.person] ?? KOPF.sonst]);
    else out.push(aabb(fp));
  }
  for (const m of plan.gehweg?.masten ?? []) out.push([m.x - 0.9, m.x + 0.9, -m.u - 1, -m.u + 1]);
  return out;
}

/** Bordsteinkante bei u: rechts gerade, links weitet sich die Straße an der Insel des Zielbrunnens. */
const kante = (plan, side) => (side > 0 ? () => STREET.curbR : (plan.gehweg?.kante ?? (() => STREET.curbL)));

/**
 * Der freie Weg auf der Seite side (1 rechts, −1 links): je Raster WEG.takt die Lage beider Spuren (c straßenseitig, h
 * hausseitig, in d), wie breit dort zwei nebeneinander gehen können (bc, bh: 0 hintereinander … 1), ob dort ein Regenschirm
 * aufgeht (rc, rh: 0 unter einer Markise), ob man durchkommt (ok) und von wo bis wo (in d) nichts steht, wenn beide Spuren
 * nebeneinander frei liegen (von, bis: Dort kann man umkehren).
 */
export function* gehweg(plan, infoOf, side, fest = hindernisse(plan, infoOf)) {
  const { takt, halb, vorbei, davor, rand, spur, steil } = WEG;
  const N = Math.floor(plan.len / takt) + 1;
  const kerb = kante(plan, side);
  const insel = plan.squares.find((q) => q.kind === 'island');
  // so tief ist der Gehweg: bis zur Häuserflucht, an der Insel bis zu den zurückgesetzten Häusern
  const tief = (u) => (side < 0 && insel && u > insel.u0 && u < insel.u1 ? kerb(u) - STREET.curbL + insel.d1 : STREET.pave);
  const spalte = new Array(N);
  const zu = new Uint8Array(N);
  const sperre = (u0, u1) => {
    for (let i = Math.max(0, Math.ceil(u0 / takt)); i <= Math.min(N - 1, Math.floor(u1 / takt)); i++) zu[i] = 1;
  };
  for (const [x0, x1, z0, z1, mehr = 0] of fest) {
    if (side > 0 ? x1 < STREET.curbR : x0 > STREET.curbL) continue;
    for (let i = Math.max(0, Math.ceil((-z1 - davor) / takt)); i <= Math.min(N - 1, Math.floor((-z0 + davor) / takt)); i++) {
      // (an der Insel läuft der Bordstein im Bogen)
      const k = kerb(i * takt);
      const [d0, d1] = side > 0 ? [x0 - k - mehr, x1 - k + mehr] : [k - x1 - mehr, k - x0 + mehr];
      if (d1 > 1.2 && d0 < 9) (spalte[i] ??= []).push(d0, d1);
    }
  }
  // Stufen, Auslagen, Kübel und Erker der Häuser an der Flucht (citycore.js Bau.vorbau), bis in Kopfhöhe, und ihre Markisen
  const markise = new Float32Array(N).fill(20);
  for (const it of plan.items) {
    if (it.tiefe) continue;
    const { vor, w } = infoOf(it.name);
    if (!vor || Math.sign(it.x - STREET.lane + 2) !== side) continue;
    const vorn = side > 0 ? it.x - STREET.curbR : 0;
    const s = Math.sin(it.ry);
    const oben = { ...vor, z: vor.dach };
    for (let i = Math.max(0, Math.ceil((-it.z - w / 2 - davor) / takt)); i <= Math.min(N - 1, Math.floor((-it.z + w / 2 + davor) / takt)); i++) {
      const u = i * takt;
      const x = (u + it.z) * s;
      const t = vorTiefe(vor, x - davor, x + davor, 1.75);
      const d = side > 0 ? vorn : kerb(u) - it.x;
      if (t > 0.02 && d < 12) (spalte[i] ??= []).push(d - t, 20);
      const m = vorTiefe(oben, x - WEG.schirm, x + WEG.schirm, 0);
      if (m > 0) markise[i] = Math.min(markise[i], d - m);
    }
  }
  sperre(0, 6);
  sperre(plan.len - 6, plan.len);
  for (const q of plan.gehweg?.sperren ?? []) if (q.side === side) sperre(q.u0 - 1, q.u1 + 1);
  for (const f of plan.fountains) if (!f.island && Math.sign(f.x - STREET.lane + 2) === side) sperre(f.u - f.r - WEG.brunnen, f.u + f.r + WEG.brunnen);

  const c = new Float32Array(N);
  const h = new Float32Array(N);
  const bc = new Float32Array(N);
  const bh = new Float32Array(N);
  const ok = new Uint8Array(N);
  const G = [c.slice(), c.slice(), c.slice(), c.slice()]; // Grenzen: c von, c bis, h von, h bis
  const frei = [];
  for (let i = 0; i < N; i++) {
    if (zu[i]) continue;
    // freie Stücke quer, für die Mitte eines Menschen
    frei.length = 0;
    frei.push(rand, Math.min(tief(i * takt), 5.4) - halb - 0.04);
    const q = spalte[i];
    for (let k = 0; q && k < q.length; k += 2) {
      const [a, b] = [q[k] - halb, q[k + 1] + halb];
      for (let e = frei.length - 2; e >= 0; e -= 2) {
        const [x, y] = [frei[e], frei[e + 1]];
        if (b <= x || a >= y) continue;
        frei.splice(e, 2);
        if (a > x) frei.push(x, a);
        if (b < y) frei.push(b, y);
      }
    }
    // die straßenseitige Spur ins erste Stück, die andere dorthin, wo sie ihrem Platz am nächsten kommt
    let best = Infinity;
    for (let e = 0; e < frei.length; e += 2) {
      for (let g = 0; g < frei.length; g += 2) {
        if (frei[g + 1] - frei[e] < vorbei) continue;
        const x = Math.min(Math.max(spur[0], frei[e]), frei[e + 1]);
        const y = Math.min(Math.max(spur[1], frei[g], frei[e] + vorbei), frei[g + 1]);
        const w = Math.abs(x - spur[0]) + Math.abs(y - spur[1]);
        if (w >= best) continue;
        best = w;
        [G[0][i], G[1][i], G[2][i], G[3][i]] = [frei[e], frei[e + 1], frei[g], frei[g + 1]];
      }
    }
    ok[i] = best < Infinity ? 1 : 0;
  }
  // beide Spuren als gespannte Bänder: Sie weichen einem Hindernis schon ein paar Meter vorher aus
  const band = (x, lo, hi, ziel) => {
    for (let i = 0; i < N; i++) x[i] = Math.min(Math.max(ziel, lo(i)), hi(i));
    const zug = (i) => {
      const l = i > 0 && ok[i - 1] ? x[i - 1] : x[i];
      const r = i < N - 1 && ok[i + 1] ? x[i + 1] : x[i];
      x[i] = Math.min(Math.max((l + r) * 0.485 + ziel * 0.03, lo(i)), hi(i));
    };
    for (let k = 0; k < 24; k++) {
      for (let i = 0; i < N; i++) if (ok[i]) zug(i);
      for (let i = N - 1; i >= 0; i--) if (ok[i]) zug(i);
    }
  };
  band(c, (i) => G[0][i], (i) => Math.min(G[1][i], G[3][i] - vorbei), spur[0]);
  // Auf langen Gehwegen kosten schon die 24 Durchgänge je Spur mehrere Millisekunden.
  yield;
  // (wo der Weg schräg läuft, liegen die Spuren quer zu ihm enger beieinander)
  const ort = (i) => kerb(i * takt) + side * c[i];
  const quer = c.map((_, i) => (ok[i - 1] && ok[i + 1] ? vorbei * Math.hypot(1, (ort(i + 1) - ort(i - 1)) / (2 * takt)) : vorbei));
  band(h, (i) => Math.max(G[2][i], c[i] + quer[i]), (i) => G[3][i], spur[1]);
  for (let i = 1; i < N; i++) if (ok[i] && ok[i - 1] && (Math.abs(c[i] - c[i - 1]) > steil || Math.abs(h[i] - h[i - 1]) > steil)) ok[i] = 0;
  const eins = (x) => Math.min(1, Math.max(0, x));
  for (let i = 0; i < N; i++) {
    if (!ok[i]) continue;
    // In der Kurve reichen 80 cm auf gleicher Höhe entlang der Straße allein nicht.
    // Quer zur Laufrichtung brauchen Paare zusätzlich 5 cm Spielraum über dem Spurabstand.
    const platz = h[i] - c[i];
    const abstand = platz * vorbei / quer[i];
    const m = eins(Math.min(platz - 0.8, abstand - (vorbei + 0.05)) / 0.4);
    bc[i] = Math.min(m, eins((c[i] - G[0][i]) / WEG.seit), eins((G[1][i] - c[i]) / WEG.seit));
    bh[i] = Math.min(m, eins((G[3][i] - h[i]) / WEG.seit), eins((h[i] - G[2][i]) / WEG.seit));
  }
  // (enger wird es schon ein Stück davor, und zwar weich)
  for (const b of [bc, bh]) {
    const m = b.map((_, i) => Math.min(...[-3, -2, -1, 0, 1, 2, 3].map((k) => (ok[i + k] ? b[i + k] : 1))));
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let k = -3; k <= 3; k++) s += m[Math.min(N - 1, Math.max(0, i + k))];
      b[i] = s / 7;
    }
  }
  const offen = (x) => x.map((d, i) => (markise[i] - d > WEG.schirm ? 1 : 0));
  const [von, bis] = [G[0].slice(), G[1].slice()];
  for (let i = 0; i < N; i++) if (!ok[i] || G[0][i] !== G[2][i]) [von[i], bis[i]] = [9, 0];
  return { N, c, h, bc, bh, rc: offen(c), rh: offen(h), ok, von, bis, kerb };
}

// --- Bahnen -------------------------------------------------------------------------------------------------------------
/**
 * Eine geschlossene Bahn aus Punkten [x, u, breit, breit für ein Kind an der Hand, Platz für einen Schirm], gleichmäßig neu
 * geteilt: { L, n, P (x, u je Punkt), W (Blick, fortlaufend), E (breit), H (dasselbe für Hand in Hand), R (Schirm), v (Tempo) }.
 * Wer darauf geht, ist zur Zeit t bei s = s0 + v · t (leben.js aufBahn).
 */
export function bahn(punkte, v) {
  const m = punkte.length;
  const weg = [0];
  for (let i = 0; i < m; i++) weg.push(weg[i] + Math.hypot(punkte[(i + 1) % m][0] - punkte[i][0], punkte[(i + 1) % m][1] - punkte[i][1]));
  const L = weg[m];
  const n = Math.max(16, Math.round(L / 0.2));
  let P = new Float32Array((n + 1) * 2);
  const E = new Float32Array(n + 1);
  const H = new Float32Array(n + 1);
  const R = new Float32Array(n + 1);
  for (let i = 0, k = 0; i <= n; i++) {
    const s = (L * (i % n)) / n;
    if (i === n) k = 0;
    while (k < m - 1 && weg[k + 1] < s) k++;
    const f = (s - weg[k]) / (weg[k + 1] - weg[k] || 1);
    const [a, b] = [punkte[k], punkte[(k + 1) % m]];
    P[i * 2] = a[0] + (b[0] - a[0]) * f;
    P[i * 2 + 1] = a[1] + (b[1] - a[1]) * f;
    E[i] = a[2] + (b[2] - a[2]) * f;
    H[i] = Math.min(1, 1.6 * ((a[3] ?? a[2]) + ((b[3] ?? b[2]) - (a[3] ?? a[2])) * f));
    R[i] = Math.min(a[4] ?? 1, b[4] ?? 1);
  }
  for (const A of [E, H, R]) sanft(A, n);
  // Ecken abrunden: So biegt jemand ab, statt zu knicken (in einer Kehre geht er dadurch auch etwas langsamer)
  for (let mal = 0; mal < 2; mal++) {
    P = P.map((p, i) => {
      const j = i % (n * 2);
      return (P[(j + n * 2 - 2) % (n * 2)] + 2 * P[j] + P[(j + 2) % (n * 2)]) / 4;
    });
  }
  // der Blick folgt der Bahn, in Kurven etwas voraus
  const W = new Float32Array(n + 1);
  let w = 0;
  for (let i = 0; i <= n; i++) {
    const a = (i - 1 + n) % n;
    const b = (i + 3) % n;
    const roh = Math.atan2(P[b * 2] - P[a * 2], -(P[b * 2 + 1] - P[a * 2 + 1]));
    w = i ? w + (roh - w) - TAU * Math.round((roh - w) / TAU) : roh;
    W[i] = w;
  }
  return { L, n, P, W, E, H, R, v };
}

/**
 * Die Breite A einer Bahn (n Punkte, der letzte ist wieder der erste) ändert sich nur allmählich: Zwei nebeneinander gehen schon
 * ein paar Schritte vor einer Engstelle hintereinander, statt dort zu springen. Breiter wird sie dadurch nirgends.
 */
function sanft(A, n) {
  const R = 8; // Punkte (alle 0,2 m)
  const an = (i) => (i + n) % n;
  const eng = Float32Array.from({ length: n }, (_, i) => {
    let m = 1;
    for (let k = -R; k <= R; k++) m = Math.min(m, A[an(i + k)]);
    return m;
  });
  for (let i = 0; i <= n; i++) {
    A[i] = 0;
    for (let k = -R; k <= R; k++) A[i] += eng[an(i + k)] / (2 * R + 1);
  }
}

/** Schnittstellen langer Wege: alle 70 bis 130 m, aber nicht, wo der Wagen gern steht (halt: [u0, u1]). */
export function stuecke(a, b, r, halt) {
  const n = Math.max(1, Math.round((b - a) / 100));
  const out = [a];
  for (let k = 1; k < n; k++) {
    let u = a + ((b - a) * (k + (r() - 0.5) * 0.3)) / n;
    for (const [p, q] of halt) if (u > p && u < q) u = u - p < q - u ? p : q;
    if (u - out[out.length - 1] > 30 && b - u > 30) out.push(u);
  }
  out.push(b);
  return out;
}

/** Die Bahnen eines Gehwegs G (gehweg): je freies Stück hin auf der einen und zurück auf der anderen Spur, rechts gehend. */
function gehwegBahnen(G, side, r, halt = []) {
  const { takt, kurz } = WEG;
  const out = [];
  /** Ist beim Raster j Platz, um in Richtung dir umzukehren? (Der Halbkreis reicht um den halben Abstand der Spuren hinaus) */
  const wendet = (j, dir) => {
    const [m, R] = [(G.h[j] + G.c[j]) / 2, (G.h[j] - G.c[j]) / 2];
    for (let q = 0; q <= Math.ceil(R / takt); q++) {
      const w = Math.sqrt(Math.max(0, R * R - (Math.max(0, q - 0.6) * takt) ** 2)) - 0.02;
      if (!(m - w >= G.von[j + dir * q] && m + w <= G.bis[j + dir * q])) return false;
    }
    return true;
  };
  for (let i = 0; i < G.N; i++) {
    if (!G.ok[i]) continue;
    let e = i;
    while (e + 1 < G.N && G.ok[e + 1]) e++;
    const schnitt = stuecke(i * takt, e * takt, r, halt);
    for (let k = 0; k + 1 < schnitt.length; k++) {
      let ia = Math.ceil((schnitt[k] + 0.9) / takt);
      let ib = Math.floor((schnitt[k + 1] - 0.9) / takt);
      while (ia < ib && !wendet(ia, -1)) ia++;
      while (ib > ia && !wendet(ib, 1)) ib--;
      if ((ib - ia) * takt < kurz) continue;
      const ort = (j, haus) => {
        const u = j * takt;
        return [G.kerb(u) + side * (haus ? G.h : G.c)[j], u, (haus ? G.bh : G.bc)[j], undefined, (haus ? G.rh : G.rc)[j]];
      };
      const pts = [];
      // (in Fahrtrichtung rechts gehen heißt auf der rechten Seite an den Häusern, auf der linken am Bordstein)
      const hin = side > 0;
      const bogen = (j, dir) => {
        const [p, q] = [ort(j, dir > 0 ? hin : !hin), ort(j, dir > 0 ? !hin : hin)];
        for (let a = 1; a < 6; a++) {
          const w = (Math.PI * a) / 6;
          pts.push([(p[0] + q[0]) / 2 + ((p[0] - q[0]) / 2) * Math.cos(w), p[1] + dir * (Math.abs(p[0] - q[0]) / 2) * Math.sin(w), 0, Math.min(p[2], q[2]), Math.min(p[4], q[4])]);
        }
      };
      for (let j = ia; j <= ib; j++) pts.push(ort(j, hin));
      bogen(ib, 1);
      for (let j = ib; j >= ia; j--) pts.push(ort(j, !hin));
      bogen(ia, -1);
      out.push({ ...bahn(pts, 0.98 + r() * 0.22), side, u0: ia * takt, u1: ib * takt });
    }
    i = e;
  }
  return out;
}

// --- Wer miteinander unterwegs ist ----------------------------------------------------------------------------------------
export const nimm = (r, liste) => liste[Math.floor(r() * liste.length)];
const ERWACHSEN = ['mann', 'frau', 'frau2', 'mann', 'frau', 'fan', 'fan2'];
const ADVENT = { mann: 'adventmann', frau: 'adventfrau', frau2: 'adventfrau', fan: 'adventmann', fan2: 'adventfrau', opa: 'adventmann', oma: 'adventfrau', kind: 'adventkind' };
/**
 * Eine Gruppe, die zusammen geht: [{ art, quer, laengs, hand }], quer und laengs in m (wer links geht, quer > 0, geht auch etwas
 * weiter vorn: So wechseln sie an Engstellen nicht die Reihenfolge, leben.js aufBahn), hand: führt ein Kind an der Hand.
 */
export function gemeinsam(r, { spaet, gross }) {
  const q = r();
  const neben = (a, b, breit = WEG.seit) => [{ art: a, quer: breit, laengs: 0.16 }, { art: b, quer: -breit, laengs: -0.16 }];
  if (spaet) return q < 0.62 ? [{ art: nimm(r, ERWACHSEN) }] : neben(nimm(r, ERWACHSEN), nimm(r, ERWACHSEN));
  if (q < 0.33) return [{ art: nimm(r, ERWACHSEN) }];
  if (q < 0.43) return [{ art: nimm(r, ['opa', 'oma']) }];
  if (q < 0.6) return neben(nimm(r, ['mann', 'fan', 'mann']), nimm(r, ['frau', 'frau2', 'fan2']));
  if (q < 0.66) return neben('opa', 'oma');
  if (q < 0.84) {
    const links = r() < 0.5 ? 1 : -1;
    const paar = [{ art: nimm(r, ['frau', 'mann', 'frau2', 'oma']), quer: 0.24 * links, laengs: 0.06 * links, hand: 1 }, { art: 'kind', quer: -0.24 * links, laengs: -0.06 * links, hand: 1 }];
    // (der Dritte geht so weit dahinter, dass Platz bleibt, wo die beiden vorn hintereinander gehen)
    return q < 0.8 ? paar : [...paar, { art: nimm(r, ['mann', 'frau2', 'opa']), quer: 0.02 * links, laengs: -1.46 }];
  }
  if (q < 0.93) return neben(nimm(r, ['fan2', 'frau2', 'frau']), nimm(r, ['fan2', 'frau', 'frau2']));
  if (q < 0.97 || !gross) return neben(nimm(r, ['fan', 'mann']), nimm(r, ['fan', 'mann']));
  return neben('polizei', 'polizei', WEG.seit + 0.02);
}

/**
 * Das Leben eines Orts: { leute, dinge, unter, leereSitze }. leute: alle Gehenden (auch die des Plans, plan.walkers, bekommen eine Bahn, wo es
 * eine gibt) und alle, die zu den Menschen des Plans dazukommen, für leben.js: { art, x, y, u, yaw, tut } und je nachdem weg
 * (hin und her, layout.js planWalkers), bahn mit s0, quer und laengs, mit (Gespräch), hand, hund, eile. dinge: was sie
 * mitbringen und was stehen bleibt (Gitarrenkoffer, Rad), Bausteine wie in plan.items. unter: die Menschen des Plans, die dort
 * keinen Regenschirm aufspannen können (bei leute: unter).
 * angaben: Angaben der Bausteine (city.js info) · uhr: Uhrzeit in Minuten · platz: [Hüllen], die frei bleiben (die Fangruppe am Brunnen) ·
 * fans: die Leute darin, wie leben.js darsteller sie bekommt; auch bei ihnen steht dann unter.
 */
export function* lebenPlanen(plan, angaben, { uhr = 840, platz = [], fans = [] } = {}) {
  // (Ein stumm gebauter Baustein, etwa vom Rand des Platzes, holt seine Würfe nicht hier nach: citycore.js stumm)
  const infoOf = (name) => stumm(() => angaben(name), true);
  const ort = plan.place.key ?? plan.place.name;
  const r = rng(hashKey('Stadtleben ' + ort));
  const los = LOS[plan.size] ?? LOS.klein;
  const teil = tageszeit(uhr);
  const spaet = teil < 0.5;
  const top = STREET.top;
  const leute = [];
  const dinge = [];
  const dazu = (art, x, u, yaw, tut, o = {}) => {
    leute.push({ art, x, y: top, u, yaw, tut, ...o });
    return leute[leute.length - 1];
  };
  // Auch leer bleibt die Terrasse für die Wege reserviert. Die Auswahl der beiden Gäste
  // verbraucht einen Zufallswert. Ohne ihn ändern sich die übrigen Passanten und ihre Wege.
  let leereSitze;
  let sitzplan = plan;
  if (plan.terrasse) {
    const items = plan.items.slice();
    items.splice(plan.terrasse.i, 0, plan.terrasse.tisch);
    sitzplan = { items, gehweg: plan.gehweg };
  }
  const fest = [...hindernisse(sitzplan, infoOf), ...platz];
  const markt = plan.markt ?? null;
  // Weihnachtsmarkt, oder nur ein Laden an der Parklücke (platzladen-plan.js)?
  const advent = !!markt && !markt.laden;
  // die freie Parklücke gehört Mini Adam
  if (markt?.bucht) fest.push([STREET.curbR, STREET.curbR + STREET.strip, -markt.bucht.u1, -markt.bucht.u0]);
  // Wie bei den Gästen an den Ständen entscheidet der Ort über Mütze und Schal.
  // „Warm“ im Namen einer Hütte heißt nur, dass kein Schnee auf ihrem Dach liegt.
  const winter = advent && !markt.warm;
  yield;

  // --- 1. Sitzende: Bänke, Café, Haltestelle. Auf dem Gehweg nur, wo daneben noch zwei aneinander vorbeikommen ---------
  const besetzt = plan.items.filter((it) => !it.tiefe && infoOf(it.name).sit).map((it) => [it.x, -it.z]);
  const amWeg = (x, u) => {
    const side = Math.sign(x - (STREET.curbL + STREET.curbR) / 2);
    const d = side * (x - (side > 0 ? STREET.curbR : STREET.curbL));
    return d < STREET.pave - 0.1 && u > 0 && u < plan.len ? side : 0;
  };
  const setzen = (x, u, yaw, arten, y = top + 0.03) => {
    if (besetzt.some(([a, b]) => Math.hypot(a - x, b - u) < 0.75)) return false;
    const kasten = aabb({ cx: x + Math.sin(yaw) * 0.15, cz: -u + Math.cos(yaw) * 0.15, hw: 0.31, hd: 0.48, ang: yaw });
    const side = amWeg(x, u);
    if (side) {
      // (Knie bis hierher: davor müssen zwei Leute aneinander vorbei, WEG)
      const k = kante(plan, side)(u);
      const d = side > 0 ? kasten[0] - k : k - kasten[1];
      if (d - WEG.halb < WEG.rand + WEG.vorbei) return false;
      for (const b of fest) {
        const [d0, d1] = side > 0 ? [b[0] - k, b[1] - k] : [k - b[1], k - b[0]];
        if (d1 > WEG.rand - WEG.halb && d0 < d - 0.05 && -b[3] < u + 1.2 && -b[2] > u - 1.2) return false;
      }
    }
    dazu(nimm(r, arten), x, u, yaw, 'sitzt', { y });
    besetzt.push([x, u]);
    fest.push(kasten);
    return true;
  };
  const SITZT = spaet ? ['mann', 'frau', 'fan'] : ['oma', 'opa', 'frau', 'mann', 'frau2', 'fan'];
  for (const it of sitzplan.items) {
    if (it.name === 'bench' || it.name === 'benchSofa' || it.name === 'benchPark') {
      if (r() > los.bank * teil) continue;
      const c = Math.cos(it.ry);
      const s = Math.sin(it.ry);
      const zwei = r() < 0.5;
      for (const q of zwei ? [-0.42, 0.42] : [r() < 0.5 ? -0.4 : 0.4]) setzen(it.x + q * c, -it.z + q * s, it.ry, SITZT, it.y + 0.03);
    } else if (it.name === 'cafeSet' && !spaet) {
      const arten = nimm(r, [['frau', 'frau2'], ['mann', 'frau'], ['opa', 'oma'], ['fan', 'fan2']]);
      for (const [k, sx] of [-1, 1].entries()) {
        const [x, u] = [it.x + sx * 0.68 * Math.cos(it.ry), -it.z + sx * 0.68 * Math.sin(it.ry)];
        if (it === plan.terrasse?.tisch) {
          // Nur für die Reihenfolge bei der Kleiderauswahl, keine Figur am leeren Tisch.
          (leereSitze ??= []).push({ art: arten[k], u, i: leute.length });
          continue;
        }
        dazu(arten[k], x, u, it.ry - (sx * Math.PI) / 2, 'sitzt', { y: it.y + 0.025, mit: { gruppe: `cafe${it.z}`, laut: k, blick: 0 } });
      }
    } else if (it.name === 'tramStop' || it.name === 'cityBusStop') {
      const c = Math.cos(it.ry);
      const s = Math.sin(it.ry);
      const an = (x, z) => [it.x + x * c + z * s, -(it.z - x * s + z * c)];
      const n = Math.round((1 + r() * 3) * teil);
      const orte = [[-0.95, -0.23, 1], [-0.1, -0.23, 1], [1.25, 0.1, 0], [-1.75, 0.15, 0]];
      for (let k = 0; k < n; k++) {
        const [x, z, sitz] = orte.splice(Math.floor(r() * orte.length), 1)[0];
        const [wx, wu] = an(x, z);
        dazu(nimm(r, SITZT), wx, wu, it.ry + (r() - 0.5) * 0.5, sitz ? 'sitzt' : 'steht', sitz ? { y: it.y + 0.03 } : {});
      }
    }
  }
  yield;

  // --- 2. Auf dem Brunnenplatz: erst, was seinen festen Platz hat, dann Runden um den Baum, zuletzt Gespräche ----------
  const kreise = plan.walte ? plan.walte.map(([x, , z]) => [x, -z, 0.45]) : []; // [x, u, Radius]: wo schon jemand steht oder geht
  /** Bleibt jeder Brunnen zu sehen, wenn bei (x, u) jemand steht (oder mehrere, bis R von dort)? */
  const sicht = (x, u, R = 0.31) => plan.fountains.every((f) => f.island || !sightBlockers({ items: [{ fp: { cx: x, cz: -u, hw: R, hd: R, ang: 0, h: 1.8 } }] }, f).length);
  // Stufen, Kübel und Auslagen vor den Häusern (unter Markise und Vordach darf man stehen)
  const haeuser = plan.items.filter((it) => !it.tiefe && infoOf(it.name).vor);
  const imVorbau = (x, u, q) => !!vorbauHaus(haeuser, infoOf, { x, y: top, z: -u, fp: { cx: x, cz: -u, hw: q, hd: q, ang: 0, h: 1.75 - top } });
  /** Abstand der Stelle zum nächsten, was dort steht (höchstens bis; negativ: darin, oder im Umkreis R im Vorbau eines Hauses). */
  const luft = (x, u, bis = 3, R = 0.28) => {
    let d = bis;
    for (const b of fest) {
      if (b[0] - d > x || b[1] + d < x || b[2] - d > -u || b[3] + d < -u) continue;
      const dx = Math.max(b[0] - x, 0, x - b[1]);
      const dz = Math.max(b[2] + u, 0, -u - b[3]);
      d = Math.min(d, Math.hypot(dx, dz) || -0.1);
    }
    for (const [a, b, q] of kreise) d = Math.min(d, Math.hypot(a - x, b - u) - q);
    return d > 0 && imVorbau(x, u, R) ? -0.1 : d;
  };
  /** So weit stehen n Leute, die miteinander reden, von ihrer Mitte weg. */
  const weite = (n) => (n < 3 ? 0.44 : 0.34 + 0.13 * n);
  /** n Leute im Kreis um (x, u), alle schauen zur Mitte. */
  let nummer = 0;
  const kreis = (x, u, n, arten, tut = 'steht') => {
    const R = weite(n);
    const a0 = r() * TAU;
    const gruppe = `kreis${nummer++}`;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k * TAU) / n + (r() - 0.5) * 0.25;
      const art = nimm(r, arten);
      dazu(art, x + Math.sin(a) * R, u - Math.cos(a) * R, a + Math.PI, typeof tut === 'function' ? tut(k) : tut, n > 1 ? { mit: { gruppe, laut: k, blick: 0, von: n } } : {});
    }
    kreise.push([x, u, R + 0.3]);
  };
  const vorm = (it, x, z) => {
    const c = Math.cos(it.ry);
    const s = Math.sin(it.ry);
    return [it.x + x * c + z * s, -(it.z - x * s + z * c)];
  };
  const steh = (art, x, u, yaw, tut = 'steht', o) => {
    kreise.push([x, u, 0.33]);
    return dazu(art, x, u, yaw, tut, o);
  };
  if (!spaet) {
    // Marktstände: jemand dahinter, Kundschaft davor
    for (const it of plan.items) {
      if (!/^stall/.test(it.name)) continue;
      const [vx, vu] = vorm(it, (r() - 0.5) * 0.8, -0.72);
      dazu('markt', vx, vu, it.ry, r() < 0.4 ? 'winkt' : 'steht');
      const n = 1 + Math.floor(r() * 2.4);
      for (const q of shuffle([-0.95, 0.05, 0.95], r).slice(0, n)) {
        const [x, u] = vorm(it, q + (r() - 0.5) * 0.2, 1.62 + r() * 0.3);
        if (luft(x, u) > 0.3) steh(nimm(r, ['frau', 'oma', 'opa', 'mann', 'frau2']), x, u, it.ry + Math.PI + (r() - 0.5) * 0.5);
      }
    }
  }
  const haupt = plan.squares.find((q) => q.kind === 'main');
  const lose = winter ? ['adventmann', 'adventfrau'] : ['mann', 'frau', 'frau2', 'fan', 'fan2', 'opa', 'oma'];
  const kinder = winter ? 'adventkind' : 'kind';
  if (haupt && !plan.modell) {
    const [x0, x1] = [STREET.curbR + haupt.d0 + 0.5, STREET.curbR + haupt.d1 - 0.5];
    const [u0, u1] = [haupt.u0 + 0.6, haupt.u1 - 0.6];
    const innen = (x, u, q = 0) => x > x0 + q && x < x1 - q && u > u0 + q && u < u1 - q;
    if (markt) {
      // Vor der ersten Hütte (oder dem Laden) steigt Mini Adam auf seine Kiste und kauft ein (scenes/marktkauf.js): Dort
      // bleibt es frei
      const [erste] = markt.huetten;
      if (erste) {
        const ecken = [[-3.2, 1], [3.2, 1], [-3.2, 8], [3.2, 8]].map(([x, z]) => vorm({ x: erste.x, z: erste.z, ry: erste.ry }, x, z));
        fest.push([Math.min(...ecken.map((e) => e[0])), Math.max(...ecken.map((e) => e[0])), -Math.max(...ecken.map((e) => e[1])), -Math.min(...ecken.map((e) => e[1]))]);
      }
      for (const [i, q] of markt.huetten.entries()) {
        if (!i || r() > 0.85 * teil) continue;
        // eine kurze Schlange am Tresen oder ein paar Leute nebeneinander
        const it = { x: q.x, z: q.z, ry: q.ry };
        const seite = r() < 0.5 ? -1 : 1;
        const n = 2 + Math.floor(r() * 2);
        const reihe = r() < 0.5;
        for (let k = 0; k < n; k++) {
          const [x, u] = reihe ? vorm(it, seite * (0.95 + k * 0.08), 2.0 + k * 0.72) : vorm(it, seite * (0.1 + k * 0.72), 2.05 + (k % 2) * 0.25);
          if (innen(x, u) && luft(x, u) > 0.3) steh(r() < 0.2 && !spaet ? kinder : nimm(r, lose), x, u, it.ry + Math.PI + (r() - 0.5) * 0.5, r() < 0.3 && !reihe ? 'trinkt' : 'steht');
        }
      }
      yield;
    }
    // Runden um den Baum in der Mitte: Kinder rennen, auf dem Weihnachtsmarkt schlendern Familien. (Steht dort der Brunnen,
    // läuft keiner herum: Die Kamera von BrunnenTV fährt um ihn)
    const amBrunnen = plan.fountains.some((f) => !f.island && f.x > x0 && f.x < x1 && f.u > u0 && f.u < u1);
    const mitte = markt?.baum ? { x: markt.baum.x, u: -markt.baum.z, r: 1.9 } : !amBrunnen ? { x: plan.gehweg?.mitte?.x ?? (x0 + x1) / 2, u: plan.gehweg?.mitte?.u ?? (u0 + u1) / 2, r: 0.95 } : null;
    if (mitte && !spaet) {
      const eng = yield* runde(mitte, mitte.r + 0.75, 0.32, (x, u) => innen(x, u, -0.1) && luft(x, u, 1));
      if (eng) {
        // Fangen: eins läuft weg, die anderen hinterher
        const b = bahn(eng, 1.9 + r() * 0.3);
        const n = b.L > 9 ? 3 : 2;
        for (let k = 0; k < n; k++) dazu(kinder, 0, 0, 0, 'geht', { bahn: b, s0: b.L - k * 2.1, quer: (k % 2) * 0.12 - 0.06, laengs: 0, eile: true, fang: k });
        for (let k = 0; k < eng.length; k += 3) kreise.push([eng[k][0], eng[k][1], 0.42]);
      }
      const weit = yield* runde(mitte, mitte.r + 3.4, 0.62, (x, u) => innen(x, u, 0.1) && luft(x, u, 1.4));
      if (weit) {
        const b = bahn(weit, 0.72 + r() * 0.12);
        const n = Math.max(1, Math.round((b.L / 7) * (advent ? 1 : 0.6) * teil));
        belege(b, n, r, () => gemeinsam(r, { spaet, gross: false }).map((p) => ({ ...p, art: winter ? ADVENT[p.art] ?? p.art : p.art })), dazu);
        for (let k = 0; k < weit.length; k += 2) kreise.push([weit[k][0], weit[k][1], 0.62]);
      }
    }
    yield;
    /** Die beste von einigen Stellen auf dem Platz mit mindestens R Metern Luft, wo niemand einen Brunnen verdeckt. */
    const stelle = (R, versuche, gut = () => 0) => {
      let best = null;
      for (let k = 0; k < versuche; k++) {
        const [x, u] = [x0 + R + r() * (x1 - x0 - 2 * R), u0 + R + r() * (u1 - u0 - 2 * R)];
        const d = luft(x, u, R + 0.8, R - 0.2);
        if (d < R) continue;
        const w = d + gut(x, u);
        if ((!best || w > best.w) && sicht(x, u, R - 0.2)) best = { x, u, w };
      }
      return best;
    };
    // Der Straßenmusiker schaut zur Straße, seine Zuhörer stehen im Halbkreis davor, vor ihm liegt der Koffer
    if (!spaet && r() < los.musik) {
      const m = stelle(1.75, 60, (x) => (x - x0) * 0.08);
      if (m) {
        const yaw = -Math.PI / 2 + (r() - 0.5) * 0.4;
        const [mx, mu] = [m.x + 0.95, m.u];
        steh('musik', mx, mu, yaw, 'spielt');
        dinge.push({ name: 'guitarCase', x: mx + Math.sin(yaw) * 0.8, y: top, z: -mu + Math.cos(yaw) * 0.8, ry: yaw });
        kreise.push([mx + Math.sin(yaw) * 0.8, mu - Math.cos(yaw) * 0.8, 0.5]);
        const n = 3 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const a = yaw + ((k + 0.5) / n - 0.5) * 2.7 + (r() - 0.5) * 0.15;
          const R = 1.75 + (k % 2) * 0.35 + r() * 0.15;
          const [x, u] = [mx + Math.sin(a) * R, mu - Math.cos(a) * R];
          if (luft(x, u) < 0.28 || !sicht(x, u)) continue;
          const kind = k === 1;
          steh(kind ? kinder : nimm(r, lose), x, u, a + Math.PI, kind ? 'jubelt' : r() < 0.2 && !winter ? 'filmt' : 'steht', { hoert: true });
        }
      }
    }
    // Gespräche, auf dem Weihnachtsmarkt mit dem Becher in der Hand
    const viele = Math.round(los.reden * (advent ? 1.8 : 1) * (spaet ? 0.4 : 1));
    for (let k = 0; k < viele; k++) {
      const n = 2 + Math.floor(r() * r() * 3);
      const p = stelle(0.75 + n * 0.12, 30);
      if (!p) break;
      kreis(p.x, p.u, n, r() < 0.3 && !spaet ? [...lose, kinder] : lose, advent && r() < 0.7 ? (i) => (i % 2 ? 'steht' : 'trinkt') : 'steht');
    }
  }
  yield;

  // --- 3. Rund um den Zielbrunnen auf der Insel stehen Leute am Bordstein gegenüber und schauen ihm zu -------------------
  const insel = plan.squares.find((q) => q.kind === 'island');
  const ziel = plan.fountains[0];
  if (insel && ziel?.island) {
    const kerb = kante(plan, -1);
    const n = Math.round((plan.size === 'dorf' ? 2 : plan.size === 'klein' ? 3 : 5) * teil);
    for (let k = 0; k < n; k++) {
      const u = ziel.u + (((k + 0.5) / n - 0.5) * 2 + (r() - 0.5) * 0.3) * (ziel.r + 5);
      const x = kerb(u) - 1.15 - r() * 0.5;
      if (luft(x, u) < 0.45 || !sicht(x, u)) continue;
      const yaw = Math.atan2(ziel.x - x, -(ziel.u - u));
      const zwei = r() < 0.45;
      const art = spaet ? nimm(r, ['mann', 'frau']) : nimm(r, ['frau', 'mann', 'opa', 'oma', 'frau2', 'fan']);
      steh(art, x, u, yaw, r() < 0.22 ? 'filmt' : 'steht');
      const [x2, u2] = [x - 0.05, u + 0.72];
      if (zwei && luft(x2, u2) > 0.3 && sicht(x2, u2)) steh(spaet ? 'frau' : nimm(r, ['kind', 'kind', 'frau2', 'oma']), x2, u2, yaw + 0.1);
    }
  }
  yield;

  // --- 4. Am Straßenrand: Gespräche im Streifen zwischen Bäumen und Autos, Leute vor den Schaufenstern -------------------
  for (const side of [1, -1]) {
    const kerb = kante(plan, side);
    const gesperrt = (u) => u < 14 || u > plan.len - 14 || (plan.gehweg?.sperren ?? []).some((q) => q.side === side && u > q.u0 - 2 && u < q.u1 + 2);
    for (let u = 20 + r() * los.rand; u < plan.len - 14; u += los.rand * (0.6 + r() * 0.8)) {
      const n = r() < 0.7 ? 2 : 3;
      const mal = r();
      if (gesperrt(u) || mal > teil || (insel && side < 0 && u > insel.u0 - 4 && u < insel.u1 + 4)) continue;
      // die freie Stelle in der Nähe
      for (const du of [0, 1.5, -1.5, 3, -3, 4.5]) {
        const x = kerb(u + du) + side * 1.32;
        if (luft(x, u + du, 2) < weite(n) + 0.3 || !sicht(x, u + du, weite(n) + 0.3)) continue;
        if (r() < 0.22 && !spaet) {
          // jemand hat gerade sein Rad abgestellt
          const w = side > 0 ? 0 : Math.PI;
          steh('radler', x, u + du, w);
          const rad = [x + 0.62 * Math.cos(w) + 0.1 * Math.sin(w), u + du + 0.62 * Math.sin(w) - 0.1 * Math.cos(w)];
          if (luft(rad[0], rad[1], 1) > -0.35) dinge.push({ name: 'bikeLean', x: rad[0], y: top, z: -rad[1], ry: w });
        } else kreis(x, u + du, n, spaet ? ['mann', 'frau', 'fan'] : ['mann', 'frau', 'frau2', 'fan', 'fan2', 'opa', 'oma']);
        break;
      }
    }
    yield;
    for (const it of plan.items) {
      if (it.tiefe) continue;
      const info = infoOf(it.name);
      if (info.kind !== 'shop' || Math.sign(it.x - STREET.lane + 2) !== side || r() > los.fenster * teil) continue;
      const u = -it.z + (r() - 0.5) * (info.w - 3);
      if (gesperrt(u)) continue;
      const s = Math.sin(it.ry);
      const vor = vorTiefe(info.vor, (u + it.z) * s - 0.5, (u + it.z) * s + 0.5, 1.75);
      const x = it.x - side * (vor + 0.5);
      if (vor > 0.35 || side * (x - kerb(u)) < 4 || luft(x, u) < 0.3 || !sicht(x, u)) continue;
      const yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      const gruppe = `fenster${it.z}`;
      const zwei = r() < 0.5 && luft(x, u + 0.66) > 0.28 && sicht(x, u + 0.66);
      steh(spaet ? 'fan' : nimm(r, ['frau', 'frau2', 'mann', 'opa', 'oma', 'fan2']), x, u, yaw + (r() - 0.5) * 0.3, 'steht', zwei ? { mit: { gruppe, laut: 0, blick: -side * 1.1 } } : { schaut: true });
      if (zwei) steh(spaet ? 'fan2' : nimm(r, ['kind', 'mann', 'frau', 'oma']), x, u + 0.66, yaw + (r() - 0.5) * 0.3, 'steht', { mit: { gruppe, laut: 1, blick: side * 1.1 } });
    }
    yield;
  }

  // --- 5. Der Strom auf den Gehwegen: um alles herum, was dort nun steht --------------------------------------------------
  for (const [x, u, q] of kreise) fest.push([x - q + 0.05, x + q - 0.05, -u - q + 0.05, -u + q - 0.05]);
  const halt = [];
  for (const q of plan.squares) if (q.kind !== 'extra') halt.push([q.u0 - 24, q.u1 + 24]);
  const uebrig = [];
  for (const side of [1, -1]) {
    const G = yield* gehweg(plan, infoOf, side, fest);
    yield;
    const bahnen = gehwegBahnen(G, side, r, halt);
    yield;
    // die Gehenden des Plans zuerst: jeder dorthin, wo er seinen Weg hatte
    const plaetze = bahnen.map((b) => plaetzeAuf(b, Math.round((b.L / 100) * los.gehen * teil), r));
    for (const p of plan.walkers ?? []) {
      if (Math.sign(p.x - (STREET.curbL + STREET.curbR) / 2) !== side) continue;
      let best = null;
      bahnen.forEach((b, i) => {
        if (p.dogCol && b.hund) return;
        for (const q of plaetze[i]) {
          if (q.wer) continue;
          const d = Math.abs(b.P[Math.round((q.s / b.L) * b.n) * 2 + 1] - p.u0);
          if (!best || d < best.d) best = { b, q, d };
        }
      });
      if (spaet && p.kind === 'kind') continue;
      if (!best || best.d > 45) {
        uebrig.push({ p, bahnen });
        continue;
      }
      if (p.dogCol) best.b.hund = true;
      best.q.wer = [{ art: p.kind, quer: 0, laengs: 0 }];
    }
    bahnen.forEach((b, i) => {
      // auf jeder längeren Runde geht höchstens einer mit dem Hund spazieren
      const frei = plaetze[i].filter((q) => !q.wer);
      if (!b.hund && b.L > 60 && frei.length > 2 && r() < 0.6 * teil) nimm(r, frei).wer = [{ art: 'gassi' }];
      for (const q of plaetze[i]) stelleAufBahn(b, q.s, q.wer ?? gemeinsam(r, { spaet, gross: plan.size === 'gross' || plan.size === 'stadt' }), dazu);
    });
    yield;
  }
  // Wer keine Bahn gefunden hat, geht wie bisher hin und her, aber keiner Bahn in den Weg
  for (const { p, bahnen } of uebrig) {
    let [a, b] = [p.a, p.b];
    for (const q of bahnen) {
      if (q.u1 + 1.2 < a || q.u0 - 1.2 > b) continue;
      if (q.u1 - p.u0 < p.u0 - q.u0) a = Math.max(a, q.u1 + 1.4);
      else b = Math.min(b, q.u0 - 1.4);
    }
    if (b - a < 4 || kreise.some(([x, u, q]) => Math.abs(x - p.x) < q + 0.3 && u > a - q && u < b + q)) continue;
    dazu(p.kind, p.x, Math.min(b, Math.max(a, p.u0)), 0, 'geht', { y: p.y, weg: { ...p, a, b } });
  }
  yield;

  // --- 6. Regenschirme: Wer an einer Wand, unter einem Vordach oder neben einem Stamm steht, lässt seinen zu ---------------
  const hoch = hindernisse(plan, infoOf, SCHIRM_AB);
  const eng = (x, u, yaw) => {
    // (der Schirm steht etwas vor ihm, haltung.js schirmen)
    const [a, b] = [x + Math.sin(yaw) * 0.26, u - Math.cos(yaw) * 0.26];
    return hoch.some((q) => a > q[0] - 0.6 && a < q[1] + 0.6 && -b > q[2] - 0.6 && -b < q[3] + 0.6) || !!vorbauHaus(haeuser, infoOf, { x: a, y: top, z: -b, fp: { cx: a, cz: -b, hw: 0.55, hd: 0.55, ang: 0, h: 2.05 - top } });
  };
  for (const w of leute) if (!w.bahn && !w.weg && eng(w.x, w.u, w.yaw)) w.unter = true;
  const unter = new Set(plan.items.filter((it) => !it.tiefe && infoOf(it.name).person && eng(it.x, -it.z, it.ry ?? 0)));
  // (Neben dem Laden an der Parklücke stach der Schirm eines Fans durch die Wand und hing drinnen in der Luft)
  for (const f of fans) if (eng(f.x, f.u, f.yaw)) f.unter = true;
  return { leute, dinge, unter, leereSitze };
}

/**
 * Eine Runde um die Mitte m im Abstand R (in jeder Richtung so nah daran, wie dort Platz ist, Luft mindestens halb): Punkte für
 * bahn() oder null, wenn der Weg irgendwo versperrt ist. In Teilen, je acht Richtungen: Jede fragt an bis zu dreißig Stellen nach
 * allem, was im Ort steht (Code-Audit 11, R84-A189, 1.1.2027: am Stück bis zu 20 ms, länger als ein Bild).
 */
function* runde(m, R, halb, luft) {
  const n = Math.max(24, Math.round((TAU * R) / 0.6));
  const G = [];
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    if (i % 8 === 7) yield;
    let best = null;
    // von R aus nach außen und innen: das nächste freie Stück
    for (let k = 0; k <= 14 && !best; k++) {
      for (const q of k ? [R + k * 0.2, R - k * 0.2] : [R]) {
        if (q < m.r + halb * 0.8 || best || luft(m.x + s * q, m.u + c * q) < halb) continue;
        let [lo, hi] = [q, q];
        while (lo - 0.2 > m.r + halb * 0.8 && lo > R - 1.2 && luft(m.x + s * (lo - 0.2), m.u + c * (lo - 0.2)) >= halb) lo -= 0.2;
        while (hi < R + 2.8 && luft(m.x + s * (hi + 0.2), m.u + c * (hi + 0.2)) >= halb) hi += 0.2;
        best = [lo, hi];
      }
    }
    if (!best) return null;
    G.push(best);
  }
  const x = G.map(([lo, hi]) => Math.min(Math.max(R, lo), hi));
  for (let k = 0; k < 40; k++) for (let i = 0; i < n; i++) x[i] = Math.min(Math.max((x[(i + n - 1) % n] + x[(i + 1) % n]) * 0.47 + R * 0.06, G[i][0]), G[i][1]);
  for (let i = 0; i < n; i++) if (Math.abs(x[i] - x[(i + 1) % n]) > 0.75) return null;
  return x.map((q, i) => [m.x + Math.sin((i * TAU) / n) * q, m.u + Math.cos((i * TAU) / n) * q, 1]);
}

/** n Plätze auf der Bahn b, unregelmäßig, aber nie dicht hintereinander: [{ s }]. */
export function plaetzeAuf(b, n, r) {
  n = Math.min(Math.max(n, 1), Math.floor(b.L / 4.6));
  return Array.from({ length: n }, (_, k) => ({ s: (b.L * (k + 0.5 + (r() - 0.5) * 0.5)) / n }));
}
export function stelleAufBahn(b, s0, wer, dazu) {
  const gruppe = `bahn${b.u0 ?? b.L}|${s0}`;
  // (eine Runde, auf der zwei nirgends nebeneinander passen, geht nur einer)
  if (wer.some((p) => Math.abs(p.quer) > 0.1 && !(p.hand ? b.H : b.E).some((e) => e >= 0.9))) wer = [{ art: wer[0].art, quer: 0, laengs: 0 }];
  for (const [k, p] of wer.entries()) {
    const mit = wer.length > 1 && Math.abs(p.quer) > 0.1 ? { gruppe, laut: k, blick: -Math.sign(p.quer) * 1.15 } : undefined;
    dazu(p.art, 0, 0, 0, 'geht', { bahn: b, s0, quer: p.quer ?? 0, laengs: p.laengs ?? 0, mit, hand: p.hand ? gruppe : undefined });
  }
}
function belege(b, n, r, wer, dazu) {
  for (const q of plaetzeAuf(b, n, r)) stelleAufBahn(b, q.s, wer(), dazu);
}
