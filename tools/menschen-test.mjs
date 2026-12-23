// Menschen (kit/figur.js Körper, kit/garderobe.js Kleidung, kit/haltung.js Haltungen, kit/people.js Bausteine):
// node tools/menschen-test.mjs
//
// Michael 23.12.2026: „Versuche auch die NPCs optisch zu verbessern, ohne dass die Leistung darunter leidet.“ Geprüft:
//  1. Was sie kosten: Dreiecke und Ecken je Form (rund, voll, sparsam, einfach), im Mittel und höchstens, über alle, die ein
//     Ort kennt, in Kleidung für Sommer, Übergang und Winter. Die Bausteine haben dieselben Attribute wie alle anderen (keine
//     neue Textur, kein neues Programm);
//  2. die Proportionen (Michael, Gate 4 am 13.12.2026): Kopf 1 : 4,5, Kinder kleiner und mit größerem Kopf, runde Schultern
//     über dem Gelenk, die Arme hängen im Stand nah am Körper;
//  3. niemand ist durchsichtig: Rundum, aus Augenhöhe, aus dem Wagen und aus der Drohne sieht man in keine offene Stelle
//     (Strohhut, Schürze und Rock waren von unten und hinten offen, 23.12.2026);
//  4. Haare stehen nicht durch Hut oder Mütze, reichen hinten bis in den Nacken und lassen keine Haut durchschauen, die Hose
//     steht nicht durch den Saum;
//  5. alle stehen, sitzen und gehen auf dem Boden, in jeder Haltung;
//  6. die Bausteine (people.js) bauen in allen Haltungen und halten die Maße, mit denen ein Ortsplan rechnet;
//  7. Vielfalt: In einem Ort sehen Leute, die nah beieinander sind, nie gleich aus.
import { installDom } from './lib/fakedom.mjs';

installDom();

const { W } = await import('../src/curve.js');
const { masse, FORM } = await import('../src/world/kit/mensch.js');
const { figurNetz, koerper, FACH, FRISUREN, GELENK } = await import('../src/world/kit/figur.js');
const HA = await import('../src/world/kit/haltung.js');
const { teilung } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { flaechen, blick } = await import('./lib/ebenen.mjs');
const { ARTEN, stelle, ecken, flaechenVon } = await import('./lib/figuren.mjs');

let fails = 0;
const ok = (c, msg) => {
  if (!c) {
    fails++;
    if (fails <= 40) console.error('FEHLER: ' + msg);
  }
};
const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const kleidung = ({ look }) => Object.entries(look).filter(([k]) => !/farben|gross/.test(k)).map(([k, v]) => `${k} ${v}`).join(', ');
const jede = function* (zahl, grade) {
  let nr = 0;
  for (const [art, tuts] of Object.entries(ARTEN)) for (const tut of tuts) for (let i = 0; i < zahl; i++) {
    nr++;
    yield { art, tut, grad: grade[nr % grade.length], seed: nr * 7919 + 13, t: 1.3 + nr * 0.37, regen: nr % 3 ? 0 : 1 };
  }
};

// --- 1. Was sie kosten ------------------------------------------------------------------------------------------------
// je Form [Name, Dreiecke im Mittel, Dreiecke höchstens, Ecken im Mittel] (Mitte Dezember 2026 hatte jeder Mensch nah rund
// 480 und fern 200 Dreiecke; dafür zeichnet das Spiel jetzt ab 60 m die einfache Form, LEBEN in leben.js)
const KOSTEN = [['voll', 740, 1250, 580], ['sparsam', 290, 560, 240], ['rund', 2950, 5000, 1850], ['einfach', 135, 330, 130]];
{
  const summe = KOSTEN.map(() => ({ d: [], e: [] }));
  for (const wer of jede(20, [2, 13, 25])) {
    const { w } = stelle(wer.art, wer.tut, wer);
    KOSTEN.forEach(([name, , hoechstens], lod) => {
      const g = figurNetz(w.look, lod);
      const d = g.teile.reduce((a, t) => a + t.i.length / 3, 0);
      summe[lod].d.push(d);
      summe[lod].e.push(g.teile.reduce((a, t) => a + t.n, 0));
      ok(d <= hoechstens, `${wer.art} (${kleidung(w)}): ${d} Dreiecke in der Form „${name}“, höchstens ${hoechstens}`);
    });
  }
  KOSTEN.forEach(([name, d, , e], lod) => ok(mittel(summe[lod].d) <= d && mittel(summe[lod].e) <= e, `Form „${name}“: im Mittel ${mittel(summe[lod].d).toFixed(0)} Dreiecke und ${mittel(summe[lod].e).toFixed(0)} Ecken, höchstens ${d} und ${e}`));
  console.log(`Dreiecke im Mittel (höchstens), ${summe[0].d.length} Leute: ${KOSTEN.map(([name], lod) => `${name} ${mittel(summe[lod].d).toFixed(0)} (${Math.max(...summe[lod].d)})`).join(', ')}`);
}

// --- 2. Proportionen --------------------------------------------------------------------------------------------------
{
  const M = masse();
  ok(Math.abs(M.H / M.Dh - FORM.kopf) < 1e-9 && FORM.kopf === 4.5, `Kopf ${M.H / M.Dh} statt 1 : 4,5`);
  const K = masse(0.7);
  ok(K.H < M.H * 0.75 && K.H / K.Dh < M.H / M.Dh, 'Kinder kleiner und mit größerem Kopf');
  ok(M.hipY > 0.3 * M.H && M.yS > M.hipY && M.yN > M.yS, 'Hüfte, Schulter, Hals in der Reihenfolge');
}
for (const [name, look] of Object.entries({ Mann: { art: 'm' }, Frau: { art: 'f', s: 0.97, statur: 0.92 }, Kind: { art: 'm', s: 0.7 }, Opa: { art: 'm', s: 0.95, statur: 1.1, bauch: 0.8 } })) {
  const voll = { ...look, haar: 'kurz', oben: 'pulli', unten: 'hose', schuh: 'schuh' };
  const K = koerper(voll);
  const G = HA.neueGelenke();
  HA.gelenke(K, HA.ruhe(HA.neueHaltung()), G);
  HA.anhang(K, HA.ruhe(HA.neueHaltung()), G);
  const E = ecken({ w: { look: voll }, B: G }, 0);
  // Körper ohne Haar: Scheitel über der Sohle, Kopf ohne Haar
  const kopf = E.flatMap(({ t, P, gelenk }) => [...t.f].flatMap((f, e) => (gelenk[e] === GELENK.kopf && f === FACH.haut ? [[P[e * 3], P[e * 3 + 1], P[e * 3 + 2]]] : [])));
  const hoch = Math.max(...kopf.map((p) => p[1]));
  const breit = Math.max(...kopf.map((p) => p[0])) * 2;
  ok(Math.abs(hoch / K.H - 1) < 0.03, `${name}: ${hoch.toFixed(2)} m hoch statt ${K.H.toFixed(2)}`);
  ok(breit / K.H > 0.17 && breit / K.H < (K.kind ? 0.29 : 0.25), `${name}: Der Kopf ist ${(breit / K.H).toFixed(3)} der Größe breit`);
  // Schultern: Der Ring des Rumpfs reicht bis ans Gelenk, darüber fällt er rund ab
  ok(K.R.schulter[0] > K.schulterX * 0.88 && K.R.kragen[0] < K.R.schulter[0] * 0.7, `${name}: eckige Schulter (Ring ${K.R.schulter[0].toFixed(3)}, Gelenk ${K.schulterX.toFixed(3)}, Kragen ${K.R.kragen[0].toFixed(3)})`);
  // Arme im Stand: Die Hand hängt höchstens so weit neben der Hüfte
  for (const sx of [1, -1]) {
    const hand = HA.handOrt(K, G, sx);
    const luft = Math.abs(hand[0]) - K.R.huefte[0];
    ok(luft > 0 && luft < 0.13 * K.s, `${name}: Die Hand hängt ${(luft * 100).toFixed(0)} cm neben der Hüfte`);
  }
}

// --- 3. Niemand ist durchsichtig --------------------------------------------------------------------------------------
// je Form der Abstand und Bildwinkel, aus dem man sie sieht, die Augenhöhen und der Anteil der Figur, der offen sein darf
const SICHT = [[3.5, 34, [0.9, 2.9], 0.007], [40, 3.1, [1.2, 6], 0.012], [2.4, 48, [1.1, 2.6], 0.006], [40, 3.1, [1.2, 6], 0.017]];
{
  const schlimm = SICHT.map(() => ({ q: 0 }));
  let nr = 0;
  for (const wer of jede(1, [3, 14, 24])) {
    const figur = stelle(wer.art, wer.tut, wer);
    SICHT.forEach(([weit, fov, hoch, darf], lod) => {
      const tris = flaechenVon(figur, lod);
      nr++;
      for (const y of hoch) for (let k = 0; k < 4; k++) {
        const a = (Math.PI * (k * 90 + 3 + (nr % 4) * 22.5)) / 180;
        const v = blick(tris, [Math.sin(a) * weit, y, Math.cos(a) * weit], [0, 0.85, 0], fov, 180);
        const q = v.kern / v.flaeche;
        if (q > schlimm[lod].q) schlimm[lod] = { q, art: wer.art };
        ok(q < darf, `${wer.art} (${wer.tut}; ${kleidung(figur.w)}), Form „${KOSTEN[lod][0]}“: aus ${((a * 180) / Math.PI).toFixed(0)}° und ${y} m Höhe zu ${(q * 100).toFixed(1)} % durchsichtig bei ${v.wokern}`);
      }
    });
  }
  console.log(`Offene Stellen höchstens: ${SICHT.map((_, lod) => `${KOSTEN[lod][0]} ${(schlimm[lod].q * 100).toFixed(2)} %`).join(', ')}`);
}

// --- 4. Haare und Hut, Hose und Saum ----------------------------------------------------------------------------------
const HUETE = ['muetze', 'kappe', 'stroh', 'schieber', 'polizei', 'helm', 'zipfel'];
{
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Wie weit reicht vom Punkt o aus in Richtung d die äußerste dieser Flächen? 0: keine. */
  const weitAussen = (tris, o, d) => {
    let weit = 0;
    for (const { p: [a, b, c] } of tris) {
      const u = b.map((v, k) => v - a[k]);
      const v = c.map((q, k) => q - a[k]);
      const h = kreuz(d, v);
      const det = punkt(u, h);
      if (Math.abs(det) < 1e-12) continue;
      const s = o.map((q, k) => q - a[k]);
      const x = punkt(s, h) / det;
      const q = kreuz(s, u);
      const y = punkt(d, q) / det;
      if (x < -1e-6 || y < -1e-6 || x + y > 1 + 1e-6) continue;
      weit = Math.max(weit, punkt(v, q) / det);
    }
    return weit;
  };
  let geprueft = 0;
  for (const hut of HUETE) for (const haar of FRISUREN) for (const lod of [0, 1]) {
    const look = { art: 'f', haar, hut, oben: 'pulli', unten: 'hose', schuh: 'schuh' };
    const K = koerper(look);
    const G = HA.neueGelenke();
    HA.gelenke(K, HA.ruhe(HA.neueHaltung()), G);
    HA.anhang(K, HA.ruhe(HA.neueHaltung()), G);
    const tris = flaechenVon({ w: { look }, B: G }, lod).filter((t) => t.gelenk === GELENK.kopf);
    const drauf = tris.filter((t) => t.fach === FACH.hut || t.fach === FACH.hut2);
    ok(drauf.length > 5, `Hut „${hut}“ gibt es nicht`);
    const ob = Math.max(...drauf.flatMap((t) => t.p.map((q) => q[1])));
    let raus = 0;
    for (const t of tris.filter((q) => q.fach === FACH.haar)) for (const p of t.p) {
      if (p[1] > ob + 0.001) raus = Math.max(raus, p[1] - ob);
      const d = [p[0], 0, p[2]];
      const r = Math.hypot(d[0], d[2]);
      if (r < 0.02) continue;
      const rand = weitAussen(drauf, [0, p[1], 0], d.map((v) => v / r));
      if (rand > 0) raus = Math.max(raus, r - rand);
    }
    geprueft++;
    ok(raus < 0.012, `Frisur „${haar}“ steht ${(raus * 100).toFixed(1)} cm durch „${hut}“ (Form „${KOSTEN[lod][0]}“)`);
  }
  console.log(`${geprueft} Frisuren unter Hüten`);

  // Das Haar bedeckt den Hinterkopf bis in den Nacken: Endete es höher, sähe es unter einer Mütze von hinten aus wie eine
  // Augenbinde um ein leeres Gesicht. Und wo Haar ist, schaut keine Haut hindurch (Strahlen aus der Kopfmitte).
  const D = Math.PI / 180;
  const LANGE = ['lang', 'wellen', 'bob'];
  let strahlen = 0;
  for (const hut of [null, 'muetze', 'kappe']) for (const haar of FRISUREN) for (const lod of [0, 1, 2]) {
    if (haar === 'kahl') continue;
    const look = { art: 'f', haar, hut, oben: 'pulli', unten: 'hose', schuh: 'schuh' };
    const K = koerper(look);
    const G = HA.neueGelenke();
    HA.gelenke(K, HA.ruhe(HA.neueHaltung()), G);
    HA.anhang(K, HA.ruhe(HA.neueHaltung()), G);
    const k = GELENK.kopf * 12;
    const mitte = [0, 3, 6].map((i, q) => G[k + i + 1] * K.kopfY + G[k + 9 + q]);
    const tris = flaechenVon({ w: { look }, B: G }, lod).filter((t) => t.gelenk === GELENK.kopf);
    // (die Ohren stehen durch das Haar, das sollen sie)
    const ohr = (p) => Math.hypot(Math.abs(p[0] - mitte[0]) / K.hr - 1, (p[1] - mitte[1]) / K.hr + 0.07, (p[2] - mitte[2]) / K.hr + 0.05) < 0.24;
    /** Flächen nach ihrer Richtung um die Hochachse sortiert (Fächer zu 10°): Jeder Strahl prüft nur, was dort liegt. */
    const faecher = (l) => {
      const f = Array.from({ length: 36 }, () => []);
      for (const t of l) {
        const w = t.p.map((p) => Math.atan2(p[0] - mitte[0], p[2] - mitte[2]) / D);
        const achse = t.p.some((p) => Math.hypot(p[0] - mitte[0], p[2] - mitte[2]) < 0.03);
        const [a, b] = [Math.min(...w), Math.max(...w)];
        for (let i = 0; i < 36; i++) {
          const [u, o] = [i * 10 - 180, i * 10 - 170];
          if (achse || (b - a > 180 ? w.some((x) => (x > 0 ? x <= o + 60 : x >= u - 60)) : a <= o && b >= u)) f[i].push(t);
        }
      }
      return f;
    };
    const kopf = faecher(tris.filter((t) => t.fach === FACH.haut && !t.p.every(ohr)));
    const schopf = faecher(tris.filter((t) => t.fach === FACH.haar));
    let durch = 0;
    let nacken = 90;
    for (let az = -178; az < 180; az += 4) for (let la = -50; la <= 76; la += 3) {
      const d = [Math.sin(az * D) * Math.cos(la * D), Math.sin(la * D), Math.cos(az * D) * Math.cos(la * D)];
      const i = Math.floor((az + 180) / 10);
      const h = weitAussen(schopf[i], mitte, d);
      strahlen++;
      if (!h) continue;
      if (Math.abs(az) > 160) nacken = Math.min(nacken, la);
      // (langes Haar fällt neben dem Gesicht frei herab)
      if (!LANGE.includes(haar)) durch = Math.max(durch, weitAussen(kopf[i], mitte, d) - h);
    }
    const wo = `Frisur „${haar}“${hut ? ` unter „${hut}“` : ''} (Form „${KOSTEN[lod][0]}“)`;
    ok(nacken <= -35, `${wo}: Von hinten endet das Haar ${nacken}° über der Kopfmitte, nicht im Nacken`);
    ok(durch < (lod === 1 ? 0.012 : 0.001), `${wo}: Die Haut schaut ${(durch * 100).toFixed(1)} cm durch das Haar`);
  }
  console.log(`${strahlen} Strahlen durch Haar und Haut`);
}
{
  // Schnitte knapp über dem Saum: Dort liegt die Hose ganz im Oberteil
  const schnitt = (P, idx, y) => {
    const s = [];
    for (let e = 0; e < idx.length; e += 3) {
      const v = [idx[e], idx[e + 1], idx[e + 2]].map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]);
      const q = [];
      for (let k = 0; k < 3; k++) {
        const [a, b] = [v[k], v[(k + 1) % 3]];
        if ((a[1] < y) !== (b[1] < y)) q.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), a[2] + ((y - a[1]) / (b[1] - a[1])) * (b[2] - a[2])]);
      }
      if (q.length === 2) s.push(q);
    }
    return s;
  };
  const innen = (p, s) => s.filter(([a, b]) => (a[1] < p[1]) !== (b[1] < p[1]) && a[0] + ((p[1] - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) > p[0]).length % 2 === 1;
  const abstand = (p, s) => Math.min(...s.map(([a, b]) => {
    const [ux, uz] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uz) / (ux * ux + uz * uz || 1e-12)));
    return Math.hypot(p[0] - a[0] - ux * t, p[1] - a[1] - uz * t);
  }));
  const KOERPER = { Mann: { art: 'm' }, 'Mann mit Bauch': { art: 'm', statur: 1.12, bauch: 0.55 }, Frau: { art: 'f', statur: 0.92, s: 0.97 }, Kind: { art: 'm', s: 0.66 }, Opa: { art: 'm', s: 0.95, statur: 1.1, bauch: 0.8 } };
  const POSEN = [...Array.from({ length: 10 }, (_, i) => (h) => HA.gehen(HA.ruhe(h), i / 10)), ...[0, 1, 2].map((i) => (h) => HA.jubeln(HA.stehen(h, i * 1.7, i), i * 0.31, 1, i)), (h) => HA.stehen(h, 4.6, 3)];
  // (die sparsame Form sieht man erst ab 34 m, dort sind zwei Zentimeter weniger als ein Bildpunkt)
  const DARF = [0.004, 0.021, 0.004];
  const groesster = [0, 0, 0];
  for (const [name, k] of Object.entries(KOERPER)) for (const oben of ['tshirt', 'hemd', 'pulli', 'hoodie', 'jacke', 'weste', 'uniform']) for (const lod of [0, 1, 2]) {
    const look = { ...k, oben, unten: 'hose' };
    const { K, teile } = figurNetz(look, lod);
    const wahl = (t, gut) => {
      const out = [];
      for (let e = 0; e < t.i.length; e += 3) if (gut(t.i[e])) out.push(t.i[e], t.i[e + 1], t.i[e + 2]);
      return out;
    };
    const hose = wahl(teile[0], (e) => teile[0].f[e] === FACH.hose);
    let top = null;
    for (const pose of POSEN) {
      const [h, B] = [HA.neueHaltung(), HA.neueGelenke()];
      pose(h);
      HA.gelenke(K, h, B);
      HA.anhang(K, h, B);
      const [{ P: P1 }, { t: rumpf, P: P2, gelenk }] = ecken({ w: { look }, B }, lod);
      top ??= wahl(rumpf, (e) => (gelenk[e] <= GELENK.brust || gelenk[e] === GELENK.rock) && rumpf.f[e] !== FACH.haut);
      const saum = Math.min(...top.map((e) => P2[e * 3 + 1]));
      for (const dy of [0.02, 0.05]) {
        const s2 = schnitt(P2, top, saum + dy);
        for (const p of schnitt(P1, hose, saum + dy).flat()) {
          if (innen(p, s2)) continue;
          const d = abstand(p, s2);
          groesster[lod] = Math.max(groesster[lod], d);
          ok(d < DARF[lod], `${name}: Die Hose steht ${(d * 1000).toFixed(0)} mm durch den Saum (${oben}, Form „${KOSTEN[lod][0]}“)`);
        }
      }
    }
  }
  console.log(`Hose durch den Saum: höchstens ${groesster.map((d, lod) => `${KOSTEN[lod][0]} ${(d * 1000).toFixed(1)}`).join(', ')} mm`);
}

// --- 5. Auf dem Boden -------------------------------------------------------------------------------------------------
{
  let [tief, hoch] = [0, 0];
  for (const wer of jede(3, [3, 14, 24])) {
    for (const t of [wer.t, wer.t + 0.31, wer.t + 0.62]) {
      const figur = stelle(wer.art, wer.tut, { ...wer, t });
      for (const lod of [0, 1, 3]) {
        const E = ecken(figur, lod);
        const y = Math.min(...E.map(({ P }) => P.reduce((m, v, i) => (i % 3 === 1 ? Math.min(m, v) : m), 9)));
        tief = Math.min(tief, y);
        hoch = Math.max(hoch, y);
        ok(y > -0.022 && y < 0.03, `${wer.art} (${wer.tut}; ${kleidung(figur.w)}), Form „${KOSTEN[lod][0]}“: tiefster Punkt ${(y * 100).toFixed(1)} cm über dem Boden`);
      }
    }
  }
  console.log(`Sohlen von ${(tief * 100).toFixed(1)} bis ${(hoch * 100).toFixed(1)} cm über dem Boden`);
}

// --- 6. Bausteine -----------------------------------------------------------------------------------------------------
const city = createCityKit(W);
const kit = city.people;
const TOEPFE = ['tint', 'fixed', 'gloss'];
const ATTR = { tint: 'color,cwForm,normal,position', fixed: 'color,cwForm,normal,position', gloss: 'color,normal,position,uv' };
const namen = [...kit.list('person'), ...kit.list('advent'), 'walte', 'hausmeister'];
ok(kit.list('person').length === 44 && kit.list('advent').length === 8, `${kit.list('person').length} Bausteine statt 44, ${kit.list('advent').length} für den Weihnachtsmarkt statt 8`);
for (const nm of namen) {
  for (const fern of [false, true]) {
    const g = kit.geo(nm, fern);
    ok(g.info.tris > (fern ? 90 : 350) && g.info.tris <= (fern ? 560 : 1250), `${nm}${fern ? ' (fern)' : ''}: ${g.info.tris} Dreiecke`);
    for (const k of Object.keys(g)) if (k !== 'info' && g[k]?.isBufferGeometry) ok(TOEPFE.includes(k) && Object.keys(g[k].attributes).sort().join() === ATTR[k], `${nm} ${k}: andere Attribute (${Object.keys(g[k].attributes).sort()})`);
    // (geteilte Ecken: Der Adreno rechnet jede, Michaels Regel vom 12.12.2026)
    const [geteilt, roh] = [0, 1].map((r) => TOEPFE.reduce((a, k) => a + (g[k] ? (r ? g[k].attributes.position.count : teilung(g[k]).uniq.length) : 0), 0));
    ok(geteilt <= 0.4 * roh, `${nm}: zu wenig geteilte Ecken (${geteilt} von ${roh})`);
    // Grundfläche und Höhe, mit denen ein Ortsplan rechnet, bevor es die Figur gibt
    let [y0, y1, breit] = [9, 0, 0];
    for (const k of TOEPFE) {
      const p = g[k]?.attributes.position;
      if (p) for (let i = 0; i < p.count; i++) [y0, y1, breit] = [Math.min(y0, p.getY(i)), Math.max(y1, p.getY(i)), Math.max(breit, Math.abs(p.getX(i)))];
    }
    ok(y0 > -0.035 && y0 < 0.05, `${nm}: steht nicht auf dem Boden (tiefster Punkt ${y0.toFixed(3)} m)`);
    ok(y1 < g.info.h + 0.08 && y1 > g.info.h - 0.35, `${nm}: ${y1.toFixed(2)} m hoch, der Plan rechnet mit ${g.info.h.toFixed(2)}`);
    ok(breit < g.info.w / 2 + 0.3, `${nm}: reicht ${breit.toFixed(2)} m zur Seite, der Plan rechnet mit ${(g.info.w / 2).toFixed(2)}`);
  }
}
for (const nm of ['walte', 'hausmeister']) {
  const tris = flaechen(kit.geo(nm));
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI * (k * 45 + 3)) / 180;
    // (dem Hausmeister setzt die Welt die Arme an, world/xxl/lafamila.js: dort ist er allein offen)
    const v = blick(tris, [Math.sin(a) * 1.9, 1.5, Math.cos(a) * 1.9], [0, 1.5, 0], 22, 200);
    ok(v.kern / v.flaeche < 0.01, `${nm}: Kopf aus ${k * 45}° zu ${((100 * v.kern) / v.flaeche).toFixed(1)} % durchsichtig`);
  }
}

// --- 7. Vielfalt ------------------------------------------------------------------------------------------------------
for (const name of ['Hanau', 'Fulda']) {
  const p = places.find((q) => q.name === name);
  const len = townLen(p.pop);
  const plan = city.planTown(p, { len, goal: Math.round(len * 0.6) });
  const ort = city.buildTown(plan, { grad: 17 });
  const leute = ort.leben.userData.leute;
  ok(leute.length > 100, `${name}: nur ${leute.length} Menschen`);
  ok(ort.leben.userData.info.figuren > 45, `${name}: nur ${ort.leben.userData.info.figuren} verschiedene Leute`);
  const da = leute.map((w) => {
    const i = w.bahn && Math.floor((w.s0 / w.bahn.L) * w.bahn.n) * 2;
    return w.bahn ? { w, x: w.bahn.P[i], u: w.bahn.P[i + 1] } : { w, x: w.x, u: w.u };
  });
  let gleich = 0;
  for (const [i, a] of da.entries()) for (const b of da.slice(i + 1)) if (a.w.fig === b.w.fig && Math.abs(a.u - b.u) < 12 && Math.abs(a.x - b.x) < 12) gleich++;
  ok(gleich === 0, `${name}: ${gleich} Paare, die gleich aussehen, stehen keine 12 m auseinander`);
  console.log(`${name}: ${leute.length} Menschen, ${ort.leben.userData.info.figuren} verschiedene`);
}

if (fails) {
  console.error(`menschen-test: ${fails} Fehler`);
  process.exit(1);
}
console.log('menschen-test: alles in Ordnung');
