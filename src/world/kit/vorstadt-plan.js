// Stadt-Baukasten, Teil Vorstadt: was an den Zufahrten der Städte ab 300.000 Einwohnern steht (Eigentümer, 24.12.2026:
// „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt aussehen“). Vorher fuhr man bis zur ersten
// Häuserzeile durch Wald. Jetzt stehen dort die Häuser, die auf den Fotos ihrer Vorstädte zu sehen sind (vorstadt-bild.js):
// Scheiben und Türme zwischen Bäumen, Zeilen quer zur Straße, Reihenhäuser, Bungalows. Der Wald beginnt erst dahinter
// (xxl/vorstadt.js, xxl/forest.js).
//
// Rein rechnerisch, wie layout.js: derselbe Ort bekommt immer denselben Plan (eigener Zufall), Math.random kommt nicht vor.
// Koordinaten wie bei einem Ort: x seitlich, z = −u, u = Meter ab dem Anfang der Vorstadt. t zählt von der Stadt weg (0: der
// Rand der Stadt), v von der äußeren Kante des Straßenbands quer in die Häuser hinein.
import { aabb, footprint, hashKey, rng } from './layout.js';
import { ROOFS } from './steckbrief.js';
import { ANSCHLUSS, BUCHTEN, FUSSWEG, HINTER, VARIANTEN, VORN, WEGE, vorstadtbild } from './vorstadt-bild.js';

const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
/** Freier Platz neben einem Haus (m), je Art; quer: zwischen zwei Häusern quer zur Straße. */
const LUFT = { scheibe: 9, zeile: 8, turm: 11, reihe: 3.5, haus: 4.6, quer: 22 };
const BAUM = 3.6; // Straßenbäume hinter dem Fußweg
const LATERNE = 0.35;
const TAKT = 34; // Abstand der Laternen
const STRASSE = -4; // Asphaltkante
const HALT = 52; // Bushaltestelle
const WAGEN = ['carCompact', 'carEstate', 'carSedan', 'carSmall', 'carVan', 'carEstate', 'carCompact', 'carSedan'];
const WAGEN_MAX = 7; // höchstens so viele parken an einer Seite
const art = (bau) => Object.keys(LUFT).find((a) => bau.startsWith(a));
const ZUR_STRASSE = { 1: -Math.PI / 2, [-1]: Math.PI / 2 };

/**
 * Plant die Vorstadt einer Stadt. opts: infoOf · key, name (der Stadt) · seite: 'vor' (die Stadt folgt am Ende) oder 'nach' (sie
 * liegt davor) · len (m) · rand: { 1: x, [-1]: x } äußere Kanten des Straßenbands · tiefe(sg, t): so weit darf dort gebaut
 * werden (0: nichts) · frei: [[t0, t1, sg]] Stücke, die frei bleiben (Brücken, Flüsse; sg 0: beide Seiten).
 * Ergebnis wie planPark (layout.js) für ortsBau, dazu lose: die Grundstücke [{ sg, t0, t1, v0, v1, bau, quer }], zufahrten: wo
 * eine Einfahrt oder der Fußweg über den Grünstreifen führt [{ sg, u0, u1 }], und für die Leute (vorstadt-leben.js) fusswege: die Stücke ohne Lücke
 * [{ sg, x (Mitte), u0, u1 }] und halt: die Haltestelle { sg, u } oder null.
 */
export function planVorstadt({ infoOf, key, name = key, seite, len, rand, tiefe, frei = [] }) {
  const bild = vorstadtbild(key);
  // (alles, was in Frage kommt, zuerst: Fehlt ein Baustein, beginnt der Plan von vorn, sobald er gebaut ist, city.js nachMassen)
  for (const [b] of bild.bau) for (const n of VARIANTEN[b]) infoOf(b + n);
  const rnd = rng(hashKey(`Vorstadt ${seite} ${key}`));
  const items = [];
  const boxen = []; // Hüllen dessen, worauf kein Baum steht: [x0, x1, z0, z1]
  const lose = [];
  const zufahrten = [];
  const uVon = (t) => (seite === 'vor' ? len - t : t);
  const add = (n, x, z, ry, o = {}) => {
    const info = infoOf(n);
    const it = { name: n, x, y: 0, z, ry, ...o };
    if (o.tint === undefined && info.tints?.length > 1) it.tint = pick(rnd, info.tints);
    it.fp = footprint(it, info);
    items.push(it);
    return it;
  };
  const xVon = (sg, v) => rand[sg] + sg * v;
  /** Etwas mit der Vorderseite zur Straße, die Mitte bei t, die Vorderkante v hinter dem Grünstreifen; fest: Dort steht kein Baum. */
  const zurStrasse = (n, sg, t, v, o, fest = true) => {
    const it = add(n, xVon(sg, v), -uVon(t), ZUR_STRASSE[sg], o);
    if (fest) boxen.push(aabb(it.fp));
    return it;
  };
  // Eine Stelle x im Rahmen eines Hauses, das zur Straße schaut, als Weg von seiner Mitte nach t
  const alsT = (sg, x) => (seite === 'vor' ? sg * x : -sg * x);
  const platz = (sg, t0, t1, v) => {
    for (let t = t0; ; t = Math.min(t1, t + 4)) {
      if (tiefe(sg, t) < v) return false;
      if (t >= t1) return true;
    }
  };
  const besetzt = (sg, t0, t1) => frei.some(([a, b, q]) => (!q || q === sg) && a < t1 && b > t0);

  // --- Farben: je Grundstück eine Palette, die bunten Farben der Reihe nach -------------------------------------
  let nWand = Math.floor(rnd() * bild.wand.length);
  let nBunt = Math.floor(rnd() * bild.bunt.length);
  let nDach = Math.floor(rnd() * bild.dach.length);
  let nWagen = Math.floor(rnd() * WAGEN.length);
  const wand = () => pick(rnd, bild.wand[nWand++ % bild.wand.length]);
  const kleid = (n, tint = wand()) => ({ tint, roof: infoOf(n).glatt ? bild.bunt[nBunt++ % bild.bunt.length] : ROOFS[bild.dach[nDach++ % bild.dach.length]] });

  // --- Welche Bauart als Nächstes: die, von der noch am meisten fehlt ---------------------------------------------
  const steht = Object.fromEntries(bild.bau.map(([b]) => [b, 0]));
  let summe = 0;
  const reihenfolge = () => bild.bau.map(([b, p]) => [b, (p / 100) * (summe + 60) - steht[b] + rnd() * 14]).sort((a, b) => b[1] - a[1]).map(([b]) => b);
  const gezaehlt = (b, m) => {
    steht[b] += m;
    summe += m;
  };
  const zuletzt = new Map();
  /** Baustein einer Bauart, nicht zweimal hintereinander derselbe (bild.hoch: nur die höheren). */
  const baustein = (b) => {
    let l = VARIANTEN[b];
    if (bild.hoch && l.length > 1) l = l.slice(1);
    const neu = l.filter((n) => n !== zuletzt.get(b));
    const n = pick(rnd, neu.length ? neu : l);
    zuletzt.set(b, n);
    return b + n;
  };

  // --- Grundstücke ------------------------------------------------------------------------------------------------
  const geparkt = { 1: 0, [-1]: 0 };
  /** Ein Wagen, die Mitte bei t und v, die Nase zur Straße oder zum Haus; nie zweimal hintereinander derselbe. */
  const wagen = (sg, t, v) => {
    if (geparkt[sg] >= WAGEN_MAX) return;
    geparkt[sg]++;
    const n = WAGEN[nWagen++ % WAGEN.length];
    const { tints } = infoOf(n);
    add(n, xVon(sg, v), -uVon(t), ZUR_STRASSE[sg] + (rnd() < 0.7 ? 0 : Math.PI), { tint: tints[(nWagen * 3) % tints.length] });
  };
  /** Boden n über den Grünstreifen, die Mitte bei t: Dort wächst kein Gras. */
  const quert = (n, sg, t, v) => {
    const it = zurStrasse(n, sg, t, v, {}, false);
    zufahrten.push({ sg, u0: -it.z - it.fp.hw, u1: -it.z + it.fp.hw });
  };
  /** Asphalt von der Straße bis an den Fußweg bei t. */
  const zufahrt = (sg, t, n = 'zufahrt') => quert(n, sg, t, STRASSE);
  /** Parkplatz am Fußweg, die Mitte bei t, darauf ein paar Wagen. */
  const parken = (sg, t) => {
    zurStrasse('parkbucht', sg, t, HINTER);
    zufahrt(sg, t);
    const leer = Math.floor(rnd() * BUCHTEN.mitten.length);
    BUCHTEN.mitten.forEach((m, i) => {
      if (i !== leer && rnd() < 0.5) wagen(sg, t + m, HINTER + BUCHTEN.d / 2 + 0.1);
    });
  };
  /** Wege vom Fußweg zu den Haustüren eines Hauses der Art a, das bei t zur Straße schaut, und Einfahrten zu seinen Garagen. */
  const wege = (a, n, sg, t) => {
    const { tueren, tore } = infoOf(n);
    for (const [x, z] of tueren) {
      const m = t + alsT(sg, x);
      zurStrasse('weg_' + a, sg, m, HINTER);
      // (liegt die Tür weiter hinten, geht es bis zu ihr; vor den kleinen Häusern steht dort die Veranda)
      if (a !== 'haus') for (let v = 0; v < -z - 0.3; v += WEGE.vorn) zurStrasse('weg_vorn', sg, m, VORN[a] + v);
    }
    for (const [x, z] of tore) {
      const m = t + alsT(sg, x);
      zurStrasse('einfahrt_' + a, sg, m, HINTER);
      zufahrt(sg, m, 'zufahrtTor');
      if (z !== null && rnd() < 0.6) wagen(sg, m, VORN[a] - z);
    }
  };
  /** Zweite und dritte Reihe (nur in der Fernform: man sieht sie über und zwischen den vorderen Häusern) von t0 bis t1 ab der Tiefe v. */
  const dahinter = (sg, t0, t1, v, b) => {
    for (let r = 0; r < (/^(scheibe|turm)/.test(b) ? 1 : 2); r++) {
      let t = t0 + rnd() * 3 + r * 3;
      let tief = 0;
      for (let k = 0; k < 6; k++) {
        const n = baustein(k % 2 ? b : reihenfolge()[0]);
        const i = infoOf(n);
        if (t + i.w > t1 || !platz(sg, t, t + i.w, v + i.d + 2)) break;
        zurStrasse(n, sg, t + i.w / 2, v, { ...kleid(n), tiefe: true, fern: true });
        t += i.w + LUFT[art(n)] * 0.8;
        tief = Math.max(tief, i.d);
      }
      v += tief + 11;
    }
  };

  /** Zwei bis vier freistehende Häuser nebeneinander ab t, jedes in seinen Farben; dazwischen Hecken und Auffahrten. */
  const einzeln = (b, sg, t, passt) => {
    const namen = Array.from({ length: 4 }, () => baustein(b));
    const d = Math.max(...namen.map((n) => infoOf(n).d));
    let zahl = 4;
    const lang = () => namen.slice(0, zahl).reduce((s, q) => s + infoOf(q).w + LUFT.haus, 0);
    while (zahl > 1 && !passt(lang(), VORN.haus + d + 3)) zahl--;
    const L = lang();
    if (!passt(L, VORN.haus + d + 3)) return 0;
    let at = t + LUFT.haus / 2;
    namen.slice(0, zahl).forEach((q, k) => {
      const { w } = infoOf(q);
      const m = at + w / 2;
      zurStrasse(q, sg, m, VORN.haus, kleid(q));
      wege('haus', q, sg, m);
      if (bild.zaun) for (const s of [-1, 1]) zurStrasse('lattenzaun', sg, m + s * (w / 2 - 3 + LUFT.haus / 2 - 0.4), 4.9);
      at += w + LUFT.haus;
      // zwischen zwei Häusern eine Auffahrt mit einem Wagen, vor den nächsten beiden eine Hecke
      const luecke = at - LUFT.haus / 2;
      if (k + 1 === zahl || bild.eng) return;
      if (k % 2 === 0 && !infoOf(q).tore.length) {
        zurStrasse('auffahrt', sg, luecke, HINTER);
        zufahrt(sg, luecke);
        if (rnd() < 0.8) wagen(sg, luecke, HINTER + 6.2);
      } else if (!bild.zaun && !infoOf(q).tore.length) zurStrasse('gartenHecke', sg, luecke, 5.4);
    });
    dahinter(sg, t, t + L, VORN.haus + d + 11, b);
    lose.push({ sg, t0: t, t1: t + L, v0: VORN.haus, v1: VORN.haus + d, bau: b, hoch: Math.max(...namen.slice(0, zahl).map((n) => infoOf(n).eaves)) });
    return L;
  };

  /** Ein oder zwei Häuser quer zur Straße ab t: Ihre Vorderseite zeigt dem entgegen, der auf der Straße heranfährt. */
  const querhaeuser = (b, n, sg, t, passt) => {
    const i = infoOf(n);
    const luft = art(b) === 'scheibe' ? LUFT.quer + 5 : LUFT.quer;
    for (const zahl of [2, 1]) {
      const lang = 6 + zahl * i.d + (zahl - 1) * luft + 7;
      if (!passt(lang, VORN.quer + i.w + 2)) continue;
      const u0 = Math.min(uVon(t), uVon(t + lang)) + 6;
      const farbe = wand();
      const mx = VORN.quer + i.w / 2;
      for (let k = 0; k < zahl; k++) {
        const u = u0 + k * (i.d + luft);
        const it = add(n, xVon(sg, mx), -u, 0, kleid(n, farbe));
        boxen.push(aabb(it.fp));
        if (bild.bild && i.eaves > 22.6 && rnd() < bild.bild) add(`wandbild${1 + Math.floor(rnd() * 3)}`, xVon(sg, VORN.quer) - sg * 0.2, -(u + i.d / 2), ZUR_STRASSE[sg]).y = 2.1;
        // der Weg entlang der Front, von ihm kurze Stücke zu den Türen
        const weit = Math.max(...i.tueren.map(([x]) => mx + sg * x), VORN.quer) + 1;
        for (let v = HINTER; v < weit; v += 10) boxen.push(aabb(add('fussweg', xVon(sg, v + 5), -(u - 1.5 - FUSSWEG.w / 2), 0).fp));
        for (const [x, z] of i.tueren) for (let q = 0; q < 1.2 - z; q += WEGE.vorn) add('weg_vorn', xVon(sg, mx) + x, -(u - 1.5 + q), 0);
        if (!k) continue;
        // zwischen den Zeilen: Buchten an der Straße, dahinter Wäscheplatz oder Spielplatz
        const mitte = u - luft / 2 - 1.2;
        parken(sg, seite === 'vor' ? len - mitte : mitte);
        boxen.push(aabb(add(rnd() < 0.5 ? 'waescheplatz' : 'spielplatz', xVon(sg, 24 + rnd() * 10), -(mitte - 2.5), 0).fp));
      }
      lose.push({ sg, t0: t, t1: t + lang, v0: VORN.quer, v1: VORN.quer + i.w, bau: b, hoch: i.eaves, quer: true });
      return lang;
    }
    return 0;
  };

  /** Ein Haus n der Bauart b ab t, das zur Straße schaut, davor seine Wege und Parkplätze. */
  const laengs = (b, n, sg, t, passt) => {
    const a = art(b);
    const i = infoOf(n);
    const lang = i.w + LUFT[a];
    if (!passt(lang, VORN[a] + i.d + 2)) return 0;
    const m = t + lang / 2;
    zurStrasse(n, sg, m, VORN[a], kleid(n));
    wege(a, n, sg, m);
    if (a !== 'reihe') {
      // Parkplätze zwischen den Wegen zu seinen Türen
      const kanten = [-i.w / 2 - 1, ...i.tueren.map(([x]) => alsT(sg, x)).sort((p, q) => p - q), i.w / 2 + 1];
      const spiel = (p, q) => q - p - BUCHTEN.w - 1.6;
      const buchten = kanten.slice(1).map((e, k) => [kanten[k], e]).filter(([p, q]) => spiel(p, q) > 0).map(([p, q]) => (p + q) / 2 + (rnd() - 0.5) * Math.min(6, spiel(p, q)));
      const wie = i.w > 34 ? 2 : rnd() < 0.7 ? 1 : 0;
      for (let k = 0; k < wie && buchten.length; k++) parken(sg, m + buchten.splice(Math.floor(rnd() * buchten.length), 1)[0]);
    }
    dahinter(sg, t, t + lang, VORN[a] + i.d + (a === 'reihe' ? 12 : 14), b);
    lose.push({ sg, t0: t, t1: t + lang, v0: VORN[a], v1: VORN[a] + i.d, bau: b, hoch: i.eaves });
    return lang;
  };

  /** Versucht, ab t ein Grundstück der Bauart b zu bebauen; Ergebnis: seine Länge an der Straße oder 0. */
  const bebaue = (b, sg, t, reicht) => {
    const a = art(b);
    const passt = (lang, v) => t + lang <= reicht && platz(sg, t, t + lang, v) && !besetzt(sg, t - 2, t + lang + 2);
    if (a === 'haus') return einzeln(b, sg, t, passt);
    const n = baustein(b);
    const quer = (a === 'scheibe' || a === 'zeile') && bild.quer > 0;
    const querZuerst = quer && rnd() < bild.quer;
    // (wo der erste nicht mehr hinpasst, die anderen dieser Bauart, der schmalste zuerst, und jeder auch anders herum)
    const andere = VARIANTEN[b].map((v) => b + v).filter((q) => q !== n).sort((p, q) => infoOf(p).w - infoOf(q).w);
    for (const q of [n, ...andere]) {
      const lang = (querZuerst && querhaeuser(b, q, sg, t, passt)) || laengs(b, q, sg, t, passt) || (quer && !querZuerst && querhaeuser(b, q, sg, t, passt));
      if (lang) return lang;
    }
    return 0;
  };

  for (const sg of [1, -1]) {
    let reicht = 0;
    for (let t = 0; t <= len; t += 5) if (tiefe(sg, t) >= VORN.haus + 10) reicht = t;
    let t = 6;
    while (t < reicht - 10) {
      let lang = 0;
      for (const b of reihenfolge()) {
        lang = bebaue(b, sg, t, reicht);
        if (lang) {
          gezaehlt(b, lang);
          break;
        }
      }
      t += lang || 5;
    }
  }

  // --- An der Straße: Fußweg, Laternen, Bäume, Haltestelle, Strommasten -------------------------------------------
  const frech = (x, z, r) => boxen.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
  const baeume = [];
  const fusswege = [];
  let halt = null;
  const baum = (x, z, arten, ab, luft) => {
    if (frech(x, z, ab) || baeume.some(([a, b]) => Math.hypot(a - x, b - z) < luft)) return false;
    baeume.push([x, z]);
    add(pick(rnd, arten) + 'Wiese', x, z, rnd() * 6.28);
    return true;
  };
  for (const sg of [1, -1]) {
    const ende = Math.max(0, ...lose.filter((l) => l.sg === sg).map((l) => l.t1));
    if (!ende) continue;
    // der Fußweg schwenkt am Rand der Stadt auf ihren Gehweg ein
    const ab = ANSCHLUSS.lang - ANSCHLUSS.rein;
    if (!besetzt(sg, 0, ab)) quert(sg > 0 === (seite === 'vor') ? 'anschlussLinks' : 'anschlussRechts', sg, ab - ANSCHLUSS.lang / 2, FUSSWEG.v - ANSCHLUSS.quer / 2);
    const bis = Math.min(len, ende + 6);
    for (let t = ab, stueck = null; t + 5 <= bis; t += 10) {
      if (t + 10 > len || besetzt(sg, t, t + 10)) {
        stueck = null;
        continue;
      }
      zurStrasse('fussweg', sg, t + 5, FUSSWEG.v, {}, false);
      if (!stueck) fusswege.push((stueck = { sg, x: xVon(sg, FUSSWEG.v), u0: Infinity, u1: -Infinity }));
      stueck.u0 = Math.min(stueck.u0, uVon(t), uVon(t + 10));
      stueck.u1 = Math.max(stueck.u1, uVon(t), uVon(t + 10));
    }
    const leer = (t, r) => !besetzt(sg, t - r, t + r) && !zufahrten.some((q) => q.sg === sg && uVon(t) > q.u0 - r && uVon(t) < q.u1 + r);
    const takt = bild.mast && sg > 0 ? 32 : TAKT;
    for (let t = sg > 0 ? 16 : 16 + TAKT / 2; t < bis; t += takt) {
      const q = [t, t + 3, t - 3, t + 6].find((x) => leer(x, 0.5));
      if (q !== undefined) zurStrasse('lampModern', sg, q, LATERNE, {}, false);
    }
    if (bild.mast && sg > 0) {
      // von Mast zu Mast laufen die Drähte
      const us = [];
      for (let t = 32; t < bis; t += 32) if (!besetzt(sg, t - 33, t + 33)) us.push(uVon(t));
      us.sort((p, q) => p - q);
      us.forEach((u, k) => {
        add('strommast', xVon(sg, LATERNE), -u, ZUR_STRASSE[sg]);
        if (k + 1 < us.length && us[k + 1] - u < 33) add('stromleitung', xVon(sg, LATERNE), -(u + us[k + 1]) / 2, ZUR_STRASSE[sg]);
      });
    }
    if (bild.baum.arten.length) for (let t = 9 + rnd() * 4; t < bis; t += bild.baum.abstand * (0.94 + rnd() * 0.12)) {
      if (!besetzt(sg, t - 3, t + 3)) baum(xVon(sg, BAUM), -uVon(t), bild.baum.arten, 1.3, 5);
    }
    if (sg > 0 && HALT < bis) {
      const t = [HALT, HALT + 6, HALT - 6, HALT + 12].find((x) => leer(x, 1.5));
      if (t !== undefined) {
        zurStrasse('busStop', sg, t, 0.4, {}, false);
        halt = { sg, u: uVon(t) };
      }
    }
    // Bäume auf dem Rasen vor und zwischen den Häusern (hinter einem hohen Haus sieht sie von der Straße niemand)
    const hier = lose.filter((l) => l.sg === sg).sort((a, b) => a.t0 - b.t0);
    const verdeckt = (t, v) => hier.some((l) => !l.quer && l.hoch > 7 && v > l.v0 && t > l.t0 + 10 && t < l.t1 - 10);
    const pflanze = (t0, t1, dichte) => {
      const n = Math.round((t1 - t0) * dichte);
      for (let k = 0; k < n; k++) for (let q = 0; q < 6; q++) {
        const t = t0 + rnd() * (t1 - t0);
        const v = 6 + rnd() ** 1.4 * (tiefe(sg, t) - 9);
        if (v < 6 || verdeckt(t, v) || besetzt(sg, t - 3, t + 3)) continue;
        if (baum(xVon(sg, v), -uVon(t), bild.gruen.length ? bild.gruen : bild.baum.arten, 2.4, 6.5)) break;
      }
    };
    for (const l of hier) pflanze(l.t0, l.t1, bild.eng ? 0.05 : 0.1);
    // Wo kein Haus mehr hinpasste, steht ein Gehölz; am Ende geht es in den Wald über
    let bisher = 6;
    for (const l of [...hier, { t0: len, t1: len }]) {
      if (l.t0 - bisher > 9) pflanze(bisher, l.t0, 0.22);
      bisher = Math.max(bisher, l.t1);
    }
  }
  return {
    place: { key, name, cc: null }, size: 'vorstadt', region: 'default', seite, len, items, fountains: [], squares: [], texts: [], goal: null, landmarks: [], lose, zufahrten, fusswege, halt,
    layout: { name, len, squares: [], goal: null },
  };
}
