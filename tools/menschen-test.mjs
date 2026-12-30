// Menschen (kit/figur.js Körper, kit/garderobe.js Kleidung, kit/haltung.js Haltungen, kit/people.js Bausteine):
// node tools/menschen-test.mjs
//
// Michael 23.12.2026: „Versuche auch die NPCs optisch zu verbessern, ohne dass die Leistung darunter leidet.“ Geprüft:
//  1. Was sie kosten: Dreiecke und Ecken je Form (rund, voll, sparsam, einfach), im Mittel und höchstens, über alle, die ein
//     Ort kennt, in Kleidung für Sommer, Übergang und Winter. Die Bausteine haben dieselben Attribute wie alle anderen (keine
//     neue Textur, kein neues Programm);
//  2. die Proportionen (Michael, Gate 4 am 13.12.2026, seit „mehr nach Plüsch“ am 23.12.2026 Kopf 1 : 4 statt 1 : 4,5, seit
//     „knuffiger“ am 29.12.2026 1 : 3,5): Kinder kleiner und mit größerem Kopf, runde Schultern über dem Gelenk, die Arme hängen im
//     Stand nah am Körper, der Kopf ist breiter als hoch, und das Gesicht hat große, tief sitzende Knopfaugen mit zwei Lichtern;
//  3. niemand ist durchsichtig: Rundum, aus Augenhöhe, aus dem Wagen und aus der Drohne sieht man in keine offene Stelle
//     (Strohhut, Schürze und Rock waren von unten und hinten offen, 23.12.2026);
//  4. Haare stehen nicht durch Hut oder Mütze, reichen hinten bis in den Nacken und lassen keine Haut durchschauen, die Hose
//     steht nicht durch den Saum;
//  5. alle stehen, sitzen und gehen auf dem Boden, in jeder Haltung;
//  6. die Bausteine (people.js) bauen in allen Haltungen und halten die Maße, mit denen ein Ortsplan rechnet;
//  7. Vielfalt: In einem Ort sehen Leute, die nah beieinander sind, nie gleich aus;
//  8. wer näher kommt, bleibt derselbe: Wechselt eine Figur die Form, ändern sich Umriss und Farben kaum (gestreifte Hemden
//     hatten fern den Streifen am Bauch oder gar keinen, 23.12.2026);
//  9. der Stoff (pluesch.js): Jede Ecke weiß, wie er liegt. Glattes (Augen, Brille, Telefon) hat keinen Flor, Stiche laufen nur
//     neben einer Naht, und an jedem Saum gibt es welche.
// 10. Schürzen: Was darunter getragen wird, schaut nirgends durch. Ihr Band läuft ohne Lücke um die Taille, die beiden vom Latz
//     verschwinden einmal unter dem Kragen und blitzen darüber nicht wieder auf (23.12.2026: grüne Splitter auf Jacken). Trägt
//     jemand einen Schal, laufen sie bis unter ihn (24.12.2026: Sie endeten ausgefranst mitten auf dem Mantel). Und sie hebt
//     sich in der Farbe vom Oberteil ab.
// 11. Gürtel, Riemen und Kragen liegen auf dem Stoff, auch auf der dicken Winterjacke: Der Gürtel läuft rundherum, der Riemen
//     einer Tasche bis zu ihr, die Gurte eines Rucksacks bis unter die Arme und nach hinten. Ein Kragen ist gesäumt, durch den
//     Schal schaut er nicht, und Mantel und Kleid sind ein Stück: Wer sich dreht, dessen Knopfleiste hat an der Taille keine Stufe
//     (23.12.2026: Im Winter war von manchem Gürtel nur noch die Schnalle zu sehen).
// 12. Ärmel, Hosenbeine und Hände: Jeder Ärmel ist unten zu, ebenso jedes Hosenbein, ein langes aus der Nähe (neben der Hand und
//     über dem Fuß, den jemand beim Gehen hebt, sah man hindurch). Wer sitzt, dessen Hände liegen vor der Jacke auf den Knien
//     statt halb in ihrem Saum, und wer Gitarre spielt, greift um ihren Hals (24.12.2026). Das Handy in der Hand steckt im Sitzen,
//     Stehen und Gehen weder in Mantel noch Bein (29.12.2026).
// 13. Sitzen: Die Knie liegen vor der Bank, ihr vorderstes Brett schneidet nicht durch die Beine, und im Café steckt kein Bauch im
//     Tisch (30.12.2026).
// 14. Kopf und Weg: So breit, wie die Köpfe am Netz sind, rechnet auch die Planung der Gehwege (stadtleben.js WEG), und zwei, die
//     zusammen gehen, haben nebeneinander Platz. Wer die Figuren ändert, merkt hier, dass die Wege nicht mehr passen (30.12.2026:
//     Mit den größeren Köpfen stießen Paare bis 12 cm ineinander). Ob sich im Ort Köpfe berühren, prüft schirm-test, Punkt 1.
// Walte und den Hausmeister der Großfamilie zeichnet das Spiel für sich: einzelne-test.
import { installDom } from './lib/fakedom.mjs';

installDom();

const { Box3, Triangle } = await import('three');
const { W } = await import('../src/curve.js');
const { masse, FORM } = await import('../src/world/kit/mensch.js');
const { figurNetz, koerper, FACH, FRISUREN, GELENK, GITARRE, BREIT: KOPFBREIT } = await import('../src/world/kit/figur.js');
const HA = await import('../src/world/kit/haltung.js');
const { HAUSMEISTER } = await import('../src/world/kit/people.js');
const { teilung } = await import('../src/world/kit/citycore.js');
const { NAHT, WEITE } = await import('../src/world/kit/pluesch.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { blick } = await import('./lib/ebenen.mjs');
const { ARTEN, stelle, ecken, flaechenVon } = await import('./lib/figuren.mjs');

let fails = 0;
const ok = (c, msg) => {
  if (!c) {
    fails++;
    if (fails <= 40) console.error('FEHLER: ' + msg);
  }
};
const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const vek = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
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
// 29.12.2026 („der knuffige Plüschstil“): In der runden Form kamen das gestickte Lächeln, zwei Lichter je Auge, rundere Backen und
// ein runderer Hund dazu, man sieht sie bis 11 m, also an einer Handvoll Leute.
const KOSTEN = [['voll', 820, 1600, 620], ['sparsam', 330, 660, 270], ['rund', 3200, 5900, 1950], ['einfach', 170, 460, 150]];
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
  // (bis 29.12.2026 war er 1 : 4. „Bei den Figuren soll der knuffige Plüschstil optimiert werden“: großer Kopf, kurze Beine)
  ok(Math.abs(M.H / M.Dh - FORM.kopf) < 1e-9 && FORM.kopf === 3.5, `Kopf ${M.H / M.Dh} statt 1 : 3,5`);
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
  // (mit den Ohren)
  ok(breit > (hoch - Math.min(...kopf.map((p) => p[1]))) * 0.97, `${name}: Der Kopf ist höher als breit`);
  ok(breit / K.H > 0.3 && breit / K.H < (K.kind ? 0.42 : 0.36), `${name}: Der Kopf ist ${(breit / K.H).toFixed(3)} der Größe breit`);
  // Das Gesicht (29.12.2026): große Knopfaugen unter der Mitte des Kopfs, weit auseinander, mit zwei Lichtern, darunter die Backen
  const ganzNah = ecken({ w: { look: voll }, B: G }, 2).flatMap(({ t, P, gelenk }) => [...t.f].flatMap((f, e) => (gelenk[e] === GELENK.kopf ? [{ f, x: P[e * 3], y: P[e * 3 + 1] }] : [])));
  const mitte = G[GELENK.kopf * 12 + 10] + K.kopfY;
  const lage = (f, sx) => {
    const L = ganzNah.filter((q) => q.f === f && q.x * sx > 0);
    const [x, y] = [L.map((q) => q.x * sx), L.map((q) => q.y)];
    return { n: L.length, breit: Math.max(...x) - Math.min(...x), x: (Math.max(...x) + Math.min(...x)) / 2, y: (Math.max(...y) + Math.min(...y)) / 2, hoch: Math.max(...y) - Math.min(...y) };
  };
  for (const sx of [-1, 1]) {
    const [auge, licht, wange] = [FACH.auge, FACH.glanz, FACH.wange].map((f) => lage(f, sx));
    ok(auge.hoch > 0.36 * K.hr && auge.breit > 0.27 * K.hr, `${name}: Knopfauge nur ${(auge.breit * 100).toFixed(1)} × ${(auge.hoch * 100).toFixed(1)} cm groß`);
    ok(auge.y < mitte && auge.y > mitte - 0.2 * K.hr && auge.x > 0.32 * K.hr, `${name}: Das Auge sitzt ${((auge.y - mitte) * 100).toFixed(1)} cm über der Mitte des Kopfs und ${(auge.x * 100).toFixed(1)} cm neben ihr`);
    ok(licht.n >= 12 && licht.hoch > 0.1 * K.hr, `${name}: im Auge fehlt der zweite Lichtpunkt`);
    ok(wange.n > 0 && wange.y < auge.y - 0.15 * K.hr && wange.x > auge.x, `${name}: keine Backe unter dem Auge`);
  }
  // Schultern: Der Ring des Rumpfs reicht fast bis ans Gelenk (die Kuppe des Ärmels liegt darüber), darüber fällt er rund ab
  ok(K.R.schulter[0] > K.schulterX * 0.84 && K.R.kragen[0] < K.R.schulter[0] * 0.7, `${name}: eckige Schulter (Ring ${K.R.schulter[0].toFixed(3)}, Gelenk ${K.schulterX.toFixed(3)}, Kragen ${K.R.kragen[0].toFixed(3)})`);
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
    const ohr = (p) => Math.hypot(Math.abs(p[0] - mitte[0]) / (K.hr * KOPFBREIT[0]) - 1, (p[1] - mitte[1]) / K.hr + 0.07, (p[2] - mitte[2]) / K.hr + 0.05) < 0.24;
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
    const [BREIT, HOCH] = [90, 43]; // Strahlen rundum und von unten nach oben
    const haarBei = new Float64Array(BREIT * HOCH);
    const strahl = (k) => {
      const [az, la] = [-178 + (k % BREIT) * 4, -50 + Math.floor(k / BREIT) * 3];
      return { az, la, i: Math.floor((az + 180) / 10), d: [Math.sin(az * D) * Math.cos(la * D), Math.sin(la * D), Math.cos(az * D) * Math.cos(la * D)] };
    };
    for (let k = 0; k < BREIT * HOCH; k++) {
      const { az, la, i, d } = strahl(k);
      haarBei[k] = weitAussen(schopf[i], mitte, d);
      strahlen++;
      if (haarBei[k] && Math.abs(az) > 160) nacken = Math.min(nacken, la);
    }
    // (langes Haar fällt neben dem Gesicht frei herab; am Ansatz legt sich der Rand des Haars an die Haut: Es zählt, wo rundum
    // Haar ist)
    if (!LANGE.includes(haar)) for (let k = BREIT; k < BREIT * (HOCH - 1); k++) {
      const reihe = Math.floor(k / BREIT) * BREIT;
      if (!haarBei[k] || [k - BREIT, k + BREIT, reihe + ((k + 1) % BREIT), reihe + ((k + BREIT - 1) % BREIT)].some((q) => !haarBei[q])) continue;
      const { i, d } = strahl(k);
      durch = Math.max(durch, weitAussen(kopf[i], mitte, d) - haarBei[k]);
    }
    const wo = `Frisur „${haar}“${hut ? ` unter „${hut}“` : ''} (Form „${KOSTEN[lod][0]}“)`;
    ok(nacken <= -35, `${wo}: Von hinten endet das Haar ${nacken}° über der Kopfmitte, nicht im Nacken`);
    ok(durch < (lod === 1 ? 0.012 : 0.001), `${wo}: Die Haut schaut ${(durch * 100).toFixed(1)} cm durch das Haar`);
  }
  console.log(`${strahlen} Strahlen durch Haar und Haut`);
}
{
  // Schnitte knapp über dem Saum (er steht im Gehen bis 2,1 cm schief): Dort liegt die Hose ganz im Oberteil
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
      for (const dy of [0.025, 0.055]) {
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
const namen = [...kit.list('person'), ...kit.list('advent'), 'walte'];
ok(kit.list('person').length === 44 && kit.list('advent').length === 8, `${kit.list('person').length} Bausteine statt 44, ${kit.list('advent').length} für den Weihnachtsmarkt statt 8`);
/** So viel Fläche (m²) einer Geometrie schaut anders herum als ihre Normalen. */
const gewendet = ({ index: I, attributes: { position: P, normal: N } }) => {
  let m2 = 0;
  for (let i = 0; i < (I ?? P).count; i += 3) {
    const e = [i, i + 1, i + 2].map((k) => (I ? I.getX(k) : k));
    const p = e.map((k) => [P.getX(k), P.getY(k), P.getZ(k)]);
    const n = kreuz(vek(p[1], p[0]), vek(p[2], p[0]));
    const l = Math.hypot(...n);
    if (l > 2e-7 && e.reduce((a, k) => a + mal([N.getX(k), N.getY(k), N.getZ(k)], n), 0) / l < -0.3) m2 += l / 2;
  }
  return m2;
};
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
    // Jede Fläche zeigt ihre Vorderseite (die Enden der Ärmel und die Pfoten der Hunde kehrten den Rücken heraus, 24.12.2026)
    const kehrt = TOEPFE.reduce((a, k) => a + (g[k] ? gewendet(g[k]) : 0), 0);
    ok(kehrt < 0.004, `${nm}${fern ? ' (fern)' : ''}: ${(kehrt * 1e4).toFixed(0)} cm² zeigen ihre Rückseite`);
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

// --- 8. Wer näher kommt, bleibt derselbe ------------------------------------------------------------------------------
{
  const FEIN = 3; // Punkte je Bildpunkt und Richtung
  /** Bild der Figur aus der Richtung az (gerade Sicht, Bildpunkte px m groß): je Bildpunkt Farbe (0 … 1, wie auf dem Schirm) und Deckung. */
  const bild = (tris, az, px, farben) => {
    const h = px / FEIN;
    const [B, H] = [Math.ceil(1.6 / px) * FEIN, Math.ceil(2.7 / px) * FEIN];
    const tief = new Float64Array(B * H).fill(-Infinity);
    const licht = new Float64Array(B * H * 3);
    const [c, s] = [Math.cos(az), Math.sin(az)];
    for (const { p, ecken: e } of tris) {
      const [q0, q1, q2] = p.map(([x, y, z]) => [(x * c - z * s + 0.8) / h, (y + 0.1) / h, x * s + z * c]);
      const A = (q1[0] - q0[0]) * (q2[1] - q0[1]) - (q2[0] - q0[0]) * (q1[1] - q0[1]);
      if (A <= 1e-12) continue;
      const von = (k) => Math.max(0, Math.floor(Math.min(q0[k], q1[k], q2[k])));
      const bis = (k, n) => Math.min(n - 1, Math.ceil(Math.max(q0[k], q1[k], q2[k])));
      for (let y = von(1); y <= bis(1, H); y++) for (let x = von(0); x <= bis(0, B); x++) {
        const [X, Y] = [x + 0.5, y + 0.5];
        const g = ((q1[0] - X) * (q2[1] - Y) - (q2[0] - X) * (q1[1] - Y)) / A;
        const k = ((q2[0] - X) * (q0[1] - Y) - (q0[0] - X) * (q2[1] - Y)) / A;
        const z = g * q0[2] + k * q1[2] + (1 - g - k) * q2[2];
        if (g < 0 || k < 0 || g + k > 1 || z <= tief[y * B + x]) continue;
        tief[y * B + x] = z;
        // (die Farbe läuft wie auf der Grafikkarte von Ecke zu Ecke)
        for (let a = 0; a < 3; a++) licht[(y * B + x) * 3 + a] = [g, k, 1 - g - k].reduce((v, w, i) => v + w * farben[e[i][0] * 3 + a] * e[i][1], 0);
      }
    }
    const out = new Float64Array((B / FEIN) * (H / FEIN) * 4);
    for (let k = 0; k < tief.length; k++) {
      if (tief[k] === -Infinity) continue;
      const o = (Math.floor(k / B / FEIN) * (B / FEIN) + Math.floor((k % B) / FEIN)) * 4;
      for (let a = 0; a < 3; a++) out[o + a] += Math.sqrt(licht[k * 3 + a]) / FEIN ** 2;
      out[o + 3] += 1 / FEIN ** 2;
    }
    return out;
  };
  // von Form zu Form: ein Bildpunkt (m) in dem Abstand, in dem sie wechseln (leben.js NETZE), so viel vom Umriss und so viele
  // Farbstufen (von 255, im Mittel über die Figur vor hellem Grau) dürfen anders sein; zuletzt die Farbstufen in einem Streifen
  // von 12 cm Höhe: Im Mittel über alles fällt ein Stiefel, der die Farbe der Hose annimmt, nicht auf
  // (29.12.2026: Mit den großen Augen und Köpfen macht ein Bildpunkt Unterschied etwas mehr aus)
  const WECHSEL = [[2, 0, 0.012, 0.08, 11, 24], [0, 1, 0.036, 0.17, 22, 48], [1, 3, 0.064, 0.29, 28, 66]];
  const groesste = WECHSEL.map(() => [0, 0, 0]);
  for (const wer of jede(1, [3, 14, 24])) {
    const figur = stelle(wer.art, wer.tut, wer);
    const formen = [0, 1, 2, 3].map((lod) => flaechenVon(figur, lod));
    WECHSEL.forEach(([a, b, px, umriss, farbe, streifen], nr) => {
      for (const az of [0.2, 3.3]) {
        const [P, Q] = [a, b].map((lod) => bild(formen[lod], az, px, figur.w.farben));
        let [voll, rand, bunt] = [0, 0, 0];
        for (let o = 0; o < P.length; o += 4) {
          voll += Math.max(P[o + 3], Q[o + 3]);
          rand += Math.abs(P[o + 3] - Q[o + 3]);
          for (let k = 0; k < 3; k++) bunt += (Math.abs(P[o + k] - Q[o + k] + (Q[o + 3] - P[o + 3]) * 0.62) * 255) / 3;
        }
        const g = groesste[nr];
        [g[0], g[1]] = [Math.max(g[0], rand / voll), Math.max(g[1], bunt / voll)];
        const zeile = Math.ceil(1.6 / px) * 4;
        const hoch = Math.max(1, Math.round(0.12 / px));
        for (let y = 0; y * zeile < P.length; y += hoch) {
          const [p, q] = [P, Q].map((bild_) => {
            const s = [0, 0, 0, 0];
            for (let o = y * zeile; o < Math.min(P.length, (y + hoch) * zeile); o++) s[o % 4] += bild_[o];
            return s;
          });
          if (Math.min(p[3], q[3]) * px * px < 0.012) continue; // (kaum etwas da)
          const d = ([0, 1, 2].reduce((v, k) => v + Math.abs(p[k] / p[3] - q[k] / q[3]), 0) * 255) / 3;
          g[2] = Math.max(g[2], d);
          ok(d < streifen, `${wer.art} (${wer.tut}; ${kleidung(figur.w)}): Von „${KOSTEN[a][0]}“ zu „${KOSTEN[b][0]}“ ändert sich die Farbe in ${(y * px - 0.1).toFixed(2)} m Höhe um ${d.toFixed(0)} Stufen`);
        }
        ok(rand / voll < umriss && bunt / voll < farbe, `${wer.art} (${wer.tut}; ${kleidung(figur.w)}): Von „${KOSTEN[a][0]}“ zu „${KOSTEN[b][0]}“ springen ${((100 * rand) / voll).toFixed(0)} % des Umrisses und ${(bunt / voll).toFixed(0)} Farbstufen`);
      }
    });
  }
  console.log(`Wechsel der Form: ${WECHSEL.map(([a, b], nr) => `${KOSTEN[a][0]} zu ${KOSTEN[b][0]} höchstens ${(groesste[nr][0] * 100).toFixed(0)} % des Umrisses, ${groesste[nr][1].toFixed(0)} Farbstufen im Mittel und ${groesste[nr][2].toFixed(0)} in einem Streifen`).join('; ')}`);
}

// --- 9. Der Stoff (pluesch.js) ----------------------------------------------------------------------------------------
{
  const GLATT = ['auge', 'glanz', 'nacht', 'metall', 'holz', 'gold', 'ballon'].map((k) => FACH[k]);
  const NAME = Object.fromEntries(Object.entries(FACH).map(([k, v]) => [v, k]));
  let kanten = 0;
  for (const wer of jede(2, [3, 14, 24])) {
    const { w } = stelle(wer.art, wer.tut, wer);
    for (const lod of [0, 1, 2, 3]) {
      const mitNaht = new Set();
      for (const t of figurNetz(w.look, lod).teile) {
        const ort = (e) => [0, 1, 2].map((a) => (t.stoff[e * 4 + a] / 32767) * WEITE);
        const naht = (e, a) => (t.naht[e * 4 + a] / 32767) * NAHT.weite;
        for (let e = 0; e < t.n; e++) {
          const flor = t.stoff[e * 4 + 3];
          if (GLATT.includes(t.f[e]) !== (flor === 0)) ok(false, `${wer.art}: Das Fach „${NAME[t.f[e]]}“ hat den Flor ${(flor / 32767).toFixed(2)}`);
          if (naht(e, 1) < 0.004) mitNaht.add(t.f[e]);
        }
        // Stiche: der Lauf rundum ist überall so lang wie der Stoff darunter (am engen Kragen bis zum Doppelten), auch hinten, wo
        // er von einem Ende zum anderen springen müsste
        for (let q = 0; q < t.i.length; q++) {
          const [a, b] = [t.i[q], t.i[q % 3 === 2 ? q - 2 : q + 1]];
          if (Math.max(naht(a, 1), naht(b, 1)) > 0.1) continue;
          kanten++;
          const d = Math.hypot(...ort(a).map((v, k) => v - ort(b)[k]));
          ok(Math.abs(naht(a, 0) - naht(b, 0)) < 2.6 * d + 0.01, `${wer.art} (${kleidung(w)}), Form „${KOSTEN[lod][0]}“, Fach „${NAME[t.f[a]]}“: ${Math.abs(naht(a, 0) - naht(b, 0)).toFixed(2)} m Stiche auf ${d.toFixed(2)} m Stoff`);
        }
      }
      // (von weitem sieht man sie nicht mehr)
      if (lod === 0 || lod === 2) {
        ok(mitNaht.has(FACH.oben) || mitNaht.has(FACH.zweit), `${wer.art} (${kleidung(w)}): kein Stich am Oberteil`);
        if (/^(hose|shorts)$/.test(w.look.unten) && !w.look.stiefel && w.look.schuh !== 'stiefel') ok(mitNaht.has(FACH.hose), `${wer.art} (${kleidung(w)}): kein Stich an der Hose`);
      } else ok(lod === 1 || !mitNaht.size, `${wer.art}: Nähte in der Form „${KOSTEN[lod][0]}“`);
    }
  }
  console.log(`${kanten} Kanten an Nähten`);
}

// --- 10. und 11. Was über der Kleidung liegt --------------------------------------------------------------------------
/** Die erste der Flächen, die der Strahl ab o in Richtung d nach mehr als 0,3 mm und höchstens weit m trifft. */
const erste = (o, d, flaechen_, weit) => {
  let wer = null;
  for (const f of flaechen_) {
    const k = mal(f.n, d);
    if (Math.abs(k) < 1e-9) continue;
    const t = mal(f.n, vek(f.p[0], o)) / k;
    if (t < 0.0003 || t >= weit) continue;
    const q = o.map((v, a) => v + d[a] * t);
    if ([0, 1, 2].some((a) => mal(kreuz(vek(f.p[(a + 1) % 3], f.p[a]), vek(q, f.p[a])), f.n) < 0)) continue;
    [wer, weit] = [f, t];
  }
  return wer;
};
/** Was hängt zusammen? Flächen mit gemeinsamen Ecken sind ein Stück. */
const stuecke = (flaechen_) => {
  const von = new Map();
  const wurzel = (k) => {
    while (von.get(k) !== k) k = von.get(k);
    return k;
  };
  const ort = (q) => q.map((v) => Math.round(v * 1e5)).join();
  for (const f of flaechen_) {
    const ks = f.p.map(ort);
    for (const k of ks) if (!von.has(k)) von.set(k, k);
    for (const k of ks) von.set(wurzel(k), wurzel(ks[0]));
  }
  const out = new Map();
  for (const f of flaechen_) {
    const k = wurzel(ort(f.p[0]));
    if (!out.has(k)) out.set(k, []);
    out.get(k).push(f);
  }
  return [...out.values()];
};
/** Punkte einer Fläche, an denen gemessen wird. */
const PROBE = [[0.33, 0.33], [0.06, 0.06], [0.88, 0.06], [0.06, 0.88], [0.47, 0.47], [0.06, 0.47], [0.47, 0.06]];
const punkteAuf = (f) => PROBE.map(([g, h]) => f.p[0].map((v, a) => v + (f.p[1][a] - v) * g + (f.p[2][a] - v) * h));

// --- 10. Schürzen -----------------------------------------------------------------------------------------------------
{
  const RUMPF = new Set([GELENK.becken, GELENK.brust, GELENK.rock]);
  // je Schnitt einer: Statur, Bauch und was er trägt
  const leute = new Map();
  for (const [art, grade] of [['markt', [-3, 8, 17, 25]], ['adventwirt', [-3, 2, 8]]]) for (const grad of grade) for (let seed = 1; seed <= 60; seed++) {
    const figur = stelle(art, seed % 2 ? 'steht' : 'winkt', { grad, seed });
    const { look } = figur.w;
    if (!look.schuerze) continue;
    leute.set([look.art, look.statur, look.bauch, look.oben, look.schal, seed % 2].join(), figur);
    // (und sie hebt sich vom Oberteil ab)
    const [a, b] = [look.farben.schuerze, look.farben.oben].map((c) => [c >> 16, (c >> 8) & 255, c & 255]);
    ok(vek(a, b).reduce((u, v) => u + Math.abs(v), 0) >= 90, `${art} (${grad} °C, ${seed}): Schürze (${a}) und Oberteil (${b}) haben fast dieselbe Farbe`);
  }
  {
    // … und der Hausmeister der Großfamilie
    const figur = { w: { look: HAUSMEISTER, art: 'hausmeister' }, B: HA.neueGelenke() };
    HA.gelenke(koerper(HAUSMEISTER), HA.stehen(HA.neueHaltung(), 1.3), figur.B);
    leute.set('hausmeister', figur);
  }
  ok(leute.size > 40, `nur ${leute.size} verschiedene Leute mit Schürze`);
  let punkte = 0;
  for (const figur of leute.values()) {
    const { look } = figur.w;
    const K = koerper(look);
    const wer = `${figur.w.art} (${kleidung(figur.w)})`;
    for (const lod of [2, 0, 1]) {
      const da = `${wer}, Form „${KOSTEN[lod][0]}“`;
      const mitSchal = flaechenVon(figur, lod).filter((f) => RUMPF.has(f.gelenk));
      const rumpf = mitSchal.filter((f) => f.fach !== FACH.schal);
      const [tuch, stoff] = [true, false].map((s) => rumpf.filter((f) => (f.fach === FACH.schuerze) === s));
      // (die Brust hängt am Gelenk an der Taille, ihr Kasten B: drei Zeilen Drehung, dann der Ort)
      const B = figur.B.subarray(GELENK.brust * 12);
      const dreh = (v) => [0, 1, 2].map((a) => mal(B.subarray(a * 3, a * 3 + 3), v));
      // (4 mm über dem Ring an der Taille und nicht genau von vorn, sonst liefe der Strahl auf einer Kante)
      const taille = dreh([0, 0.004, 0]).map((v, k) => v + B[9 + k]);
      const latz = B[10] + K.yBrust - K.yTaille;
      // Steckt ein Punkt der Schürze unter Stoff, so trifft er ihn auf dem Weg nach vorn von hinten. (Die Bänder über dem Latz
      // sollen unter den Kragen.)
      let drunter = 0;
      let wo = '';
      for (const f of tuch) {
        if (f.n[2] < 0.15 || f.p.some((q) => q[1] > latz + 0.004)) continue;
        for (const o of punkteAuf(f)) {
          punkte++;
          const vorn = erste(o, f.n, stoff, 0.06);
          if (vorn && mal(vorn.n, f.n) > 0) [drunter, wo] = [drunter + 1, o.map((v) => v.toFixed(2)).join(' / ')];
        }
      }
      ok(!drunter, `${da}: An ${drunter} Punkten schaut Stoff durch die Schürze, zuletzt bei ${wo}`);
      // rund um die Taille: vorn die Schürze, dahinter ihr Band (ab 34 m hat sie keins)
      for (let a = lod === 1 ? -43 : 2; a < (lod === 1 ? 45 : 360); a += 5) {
        const r = dreh([Math.sin((a * Math.PI) / 180), 0, Math.cos((a * Math.PI) / 180)]);
        const f = erste(taille.map((v, k) => v + r[k] * 0.8), r.map((v) => -v), rumpf, 0.8);
        ok(f?.fach === FACH.schuerze, `${da}: An der Taille ist bei ${a}° keine Schürze zu sehen`);
      }
      if (lod === 1) continue;
      // die Bänder vom Latz hinauf: zu sehen, bis sie unter dem Kragen verschwinden (ohne ihn bis zum Hals), nie wieder darüber.
      // Mit Schal bis unter ihn (S; links hängt sein Ende davor). Auf seinem Rand (b) liegen sie aus der Nähe höchstens 4 mm, ab
      // 11 m höchstens 8 mm: weniger als ein Bildpunkt
      const mitKragen = /^(jacke|mantel|weste|hemd|uniform)$/.test(look.oben);
      const baender = tuch.filter((f) => f.p.some((q) => q[1] > latz + 0.004));
      const ohneTuch = mitSchal.filter((f) => f.fach !== FACH.schuerze);
      for (const seite of [-1, 1]) {
        const band = baender.filter((f) => f.p.every((q) => q[0] * seite > 0));
        const oben = Math.max(...band.flatMap((f) => f.p.map((q) => q[1])));
        ok((mitKragen && !look.schal) || oben > figur.B[GELENK.kopf * 12 + 10] - 0.05, `${da}: Ein Band endet ${((figur.B[GELENK.kopf * 12 + 10] - oben) * 100).toFixed(0)} cm unter dem Kragen`);
        let bild = '';
        for (let y = latz + 0.012; y < oben - 0.004; y += 0.004) {
          // die Mitte des Bands in dieser Höhe
          const xs = band.flatMap((f) => [0, 1, 2].flatMap((a) => {
            const [p, q] = [f.p[a], f.p[(a + 1) % 3]];
            return p[1] > y !== q[1] > y ? [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])] : [];
          }));
          const vorn = (l) => (xs.length ? erste([(Math.min(...xs) + Math.max(...xs)) / 2, y, 1], [0, 0, -1], l, 1)?.fach : null);
          const f = vorn(look.schal ? mitSchal : rumpf);
          bild += f === FACH.schal ? 'S' : f !== FACH.schuerze ? '-' : look.schal && vorn(ohneTuch) === FACH.schal ? 'b' : 'B';
        }
        const soll = look.schal ? (seite > 0 ? /^B*S*B*b*S+$/ : /^B{5,}b*S+$/) : mitKragen ? /^B{5,}-+$/ : /^B{5,}-*$/;
        ok(soll.test(bild) && bild.split('b').length - 1 <= (lod === 2 ? 1 : 2), `${da}: Das Band ${seite > 0 ? 'links' : 'rechts'} ist vom Latz zum ${look.schal ? 'Schal' : 'Kragen'} so zu sehen: ${bild}`);
      }
    }
  }
  console.log(`Schürzen: ${leute.size} verschiedene Leute, ${punkte} Punkte`);
}

// --- 11. Gürtel, Riemen, Kragen und Mantel ----------------------------------------------------------------------------
{
  const RUMPF = new Set([GELENK.becken, GELENK.brust, GELENK.rock, GELENK.schoss]);
  // je Schnitt und Gepäck einer, die Haltungen gehen reihum
  const leute = new Map();
  let nr = 0;
  for (const [art, tuts] of Object.entries(ARTEN)) for (const grad of [2, 12, 24]) for (let seed = 1; seed <= 40; seed++) {
    const figur = stelle(art, tuts[nr++ % tuts.length], { grad, seed, t: 1.3 + seed * 0.37 });
    const { look } = figur.w;
    const dran = ['guertel', 'umhaenge', 'rucksack', 'schal'].filter((k) => look[k]);
    if (dran.length || look.oben === 'mantel' || look.oben === 'kleid') leute.set([look.art, look.s, look.statur, look.oben, look.unten, dran, seed % 2].join(), figur);
  }
  const zahl = { guertel: 0, umhaenge: 0, knopf: 0, rucksack: 0, schal: 0, stueck: 0 };
  let [punkte, stufe] = [0, 0];
  for (const figur of leute.values()) {
    const { look } = figur.w;
    const K = koerper(look);
    const wer = `${figur.w.art} (${figur.w.tut}; ${kleidung(figur.w)})`;
    const B = figur.B.subarray(GELENK.brust * 12);
    const dreh = (v) => [0, 1, 2].map((a) => mal(B.subarray(a * 3, a * 3 + 3), v));
    /** Ein Ort auf der Brust: x, Höhe über dem Boden im Stand, z. */
    const ort = (x, y, z) => dreh([x, y - K.yTaille, z]).map((v, k) => v + B[9 + k]);
    /** Was sieht man aus der Richtung a (°, 0 = vorn) in der Höhe y? */
    const rundum = (a, y, flaechen_) => {
      const r = [Math.sin((a * Math.PI) / 180), 0, Math.cos((a * Math.PI) / 180)];
      return erste(ort(r[0] * 0.8, y, r[2] * 0.8), dreh(r).map((v) => -v), flaechen_, 0.8);
    };
    for (const lod of [2, 0]) {
      const da = `${wer}, Form „${KOSTEN[lod][0]}“`;
      const rumpf = flaechenVon(figur, lod).filter((f) => RUMPF.has(f.gelenk));
      const stoff = rumpf.filter((f) => f.fach === FACH.oben || f.fach === FACH.zweit || f.fach === FACH.hose);
      if (look.guertel) {
        if (lod === 2) zahl.guertel++;
        let weg = '';
        for (let a = 1; a < 360; a += 4) {
          const f = rundum(a, K.yTaille + 0.015 * K.s, rumpf);
          punkte++;
          if (f?.fach !== FACH.dunkel && f?.fach !== FACH.gold) weg += ` ${a}°`;
        }
        ok(!weg, `${da}: Der Gürtel ist nicht zu sehen bei${weg}`);
        // (der Stern hat fünf Zacken, und keine steckt in der Jacke)
        const stern = rumpf.filter((f) => f.fach === FACH.gold && f.p.every((q) => q[1] > ort(0, K.yBrust - 0.05 * K.s, 0)[1]) && mal(f.n, dreh([0, 0, 1])) > 0.5);
        const tief = stern.flatMap(punkteAuf).filter((o) => mal(erste(o, dreh([0, 0, 1]), stoff, 0.06)?.n ?? [0, 0, 0], dreh([0, 0, 1])) > 0).length;
        ok(stern.length >= 10 && !tief, `${da}: Der Stern hat ${stern.length} Flächen, ${tief} Punkte stecken in der Jacke`);
      }
      if (look.umhaenge || look.rucksack) {
        if (lod === 2) zahl[look.umhaenge ? 'umhaenge' : 'rucksack']++;
        // Riemen: flach auf dem Stoff. Steckt ein Punkt darunter, so trifft er ihn auf dem Weg nach außen von hinten. (Am Hals
        // laufen sie unter den Kragen, die Tasche und der Rucksack selbst dürfen im Stoff liegen.)
        const kragen = K.yN - (/^(jacke|mantel|weste)$/.test(look.oben) ? 0.15 : 0.08) * K.s;
        const oben = ort(0, kragen, 0)[1];
        const riemen = rumpf.filter((f) => f.fach === FACH.tasche && f.gelenk === GELENK.brust && f.p.some((q) => q[1] < oben) && (look.umhaenge || f.p.every((q) => mal(vek(q, B.subarray(9, 12)), dreh([0, 0, 1])) > 0)));
        let drunter = 0;
        let wo = '';
        for (const f of riemen) for (const o of punkteAuf(f)) {
          if (o[1] > oben) continue;
          punkte++;
          const g = erste(o, f.n, stoff, 0.05);
          if (g && mal(g.n, f.n) > 0) [drunter, wo] = [drunter + 1, o.map((v) => v.toFixed(2)).join(' / ')];
        }
        ok(!drunter, `${da}: An ${drunter} Punkten liegt Stoff über dem Riemen, zuletzt bei ${wo}`);
        // (der Riemen einer Tasche liegt auf den Knöpfen, die es nur in der runden Form gibt)
        if (look.umhaenge && lod === 2) {
          const klein = (f) => f.p.every((q, i) => Math.hypot(...vek(q, f.p[(i + 1) % 3])) < 0.03);
          const knoepfe = rumpf.filter((f) => f.gelenk === GELENK.brust && [FACH.dunkel, FACH.gold, FACH.zweit].includes(f.fach) && klein(f));
          if (knoepfe.length) zahl.knopf++;
          const durch = knoepfe.flatMap(punkteAuf).filter((o) => erste(o, dreh([0, 0, -1]), riemen, 0.02)).length;
          ok(!durch, `${da}: An ${durch} Punkten schaut ein Knopf durch den Riemen`);
        }
        // Von vorn ist er in jeder Höhe zu sehen (nur ein Schal hängt darüber): der Riemen der Tasche bis zu ihr, der Gurt des
        // Rucksacks bis unter die Brust
        const ohneSchal = rumpf.filter((f) => f.fach !== FACH.schal);
        for (const sx of look.umhaenge ? [1] : [-1, 1]) {
          let weg = '';
          for (let y = kragen - 0.01; y > (look.umhaenge ? K.hipY + 0.09 * K.s : K.yBrust - 0.05 * K.s); y -= 0.02) {
            let da_ = false;
            for (let a = look.umhaenge ? -60 : 6; a <= 88 && !da_; a += 3) da_ = rundum(sx * a, y, ohneSchal)?.fach === FACH.tasche;
            punkte++;
            if (!da_) weg += ` ${y.toFixed(2)}`;
          }
          ok(!weg, `${da}: Der Riemen ist vorn nicht zu sehen bei y =${weg}`);
        }
        // (die Gurte des Rucksacks laufen unter den Armen nach hinten: Sie enden nicht vorn auf der Brust)
        if (look.rucksack) for (const sx of [-1, 1]) {
          const unten = K.yBrust - 0.13 * K.s;
          let bis = 0;
          for (let a = 20; a <= 120; a += 4) for (let y = unten; y > K.yTaille - 0.05 * K.s; y -= 0.012) if (rundum(sx * a, y, rumpf)?.fach === FACH.tasche) bis = a;
          ok(bis >= 88, `${da}: Der Gurt ${sx > 0 ? 'links' : 'rechts'} endet bei ${bis}° auf der Brust`);
        }
      }
      if (look.schal && look.oben !== 'hoodie') {
        // (über dem Schal liegt höchstens eine Kapuze, unter ihm kommen die Riemen hervor)
        if (lod === 2) zahl.schal++;
        const ohne = rumpf.filter((f) => f.fach !== FACH.tasche);
        let blitzt = '';
        for (let a = 1; a < 360; a += 5) for (const y of [-0.04, -0.025, -0.01, 0.005]) {
          const f = rundum(a, K.yN + y * K.s, ohne);
          punkte++;
          if (f && f.fach !== FACH.schal) blitzt += ` ${a}°`;
        }
        ok(!blitzt, `${da}: Durch den Schal schaut Stoff bei${blitzt}`);
      }
      if (look.oben === 'mantel' || look.oben === 'kleid') {
        // Die Kante der Knopfleiste (beim Kleid sein Umriss) läuft über die Taille hinweg, ohne zu springen
        if (lod === 2) zahl.stueck++;
        const rand = (y) => {
          for (let a = -30; a < 30; a += 0.5) if (rundum(a, y, stoff)?.fach === FACH.zweit) return a;
          return null;
        };
        const weit = (a, y) => {
          const r = [Math.sin((a * Math.PI) / 180), 0, Math.cos((a * Math.PI) / 180)];
          const o = ort(r[0] * 0.8, y, r[2] * 0.8);
          const f = rundum(a, y, stoff);
          return f ? Math.abs(mal(f.n, vek(f.p[0], o)) / mal(f.n, dreh(r))) : null;
        };
        const messen = look.oben === 'mantel' ? [(y) => rand(y) * 0.003] : [40, 140, 220, 320].map((a) => (y) => weit(a, y));
        for (const mass of messen) {
          let vor = null;
          for (let y = K.yTaille - 0.05 * K.s; y < K.yTaille + 0.05 * K.s; y += 0.004) {
            const v = mass(y);
            punkte++;
            if (vor !== null && v !== null) {
              stufe = Math.max(stufe, Math.abs(v - vor));
              ok(Math.abs(v - vor) < 0.0045, `${da}: An der Taille springt ${look.oben === 'mantel' ? 'die Knopfleiste' : 'das Kleid'} um ${(Math.abs(v - vor) * 1000).toFixed(0)} mm`);
            }
            vor = v;
          }
        }
      }
    }
  }
  // Der umgelegte Kragen liegt überall über dem Stoff, auch wo er über die Rundung der Schulter zur Spitze läuft
  let knapp = 1;
  const kragen = new Map();
  for (const art of Object.keys(ARTEN)) for (const grad of [2, 12, 24]) for (let seed = 1; seed <= 40; seed++) {
    const figur = stelle(art, 'steht', { grad, seed });
    const { look } = figur.w;
    if (/^(jacke|mantel|weste|hemd|uniform)$/.test(look.oben)) kragen.set([look.art, look.s, look.statur, look.bauch, look.oben].join(), figur);
  }
  for (const figur of kragen.values()) for (const lod of [2, 0]) {
    const K = koerper(figur.w.look);
    const da = `${figur.w.art} (${kleidung(figur.w)}), Form „${KOSTEN[lod][0]}“`;
    const tief = figur.B[GELENK.brust * 12 + 10] + K.yN - K.yTaille - 0.15 * K.s;
    const teile = stuecke(flaechenVon(figur, lod).filter((f) => f.gelenk === GELENK.brust && (f.fach === FACH.oben || f.fach === FACH.zweit)));
    const [hemd, ...rest] = teile.sort((a, b) => b.length - a.length);
    const um = rest.filter((q) => q.every((f) => f.p.every((v) => v[1] > tief)) && q.some((f) => f.p[0][2] < -0.02));
    ok(um.length === 1, `${da}: ${um.length} Kragen gefunden`);
    let drunter = 0;
    for (const f of um.flat()) for (let g = 1; g < 11; g++) for (let h = 1; h < 11 - g; h++) {
      const o = f.p[0].map((v, a) => v + ((f.p[1][a] - v) * g + (f.p[2][a] - v) * h) / 11);
      punkte++;
      const drauf = erste(o, f.n, hemd, 0.04);
      if (drauf && mal(drauf.n, f.n) > 0) drunter++;
      const darunter = erste(o, f.n.map((v) => -v), hemd, knapp);
      if (darunter) knapp = -mal(darunter.n, vek(o, darunter.p[0])) / mal(darunter.n, f.n.map((v) => -v));
    }
    ok(!drunter, `${da}: An ${drunter} Punkten schaut der Stoff durch den Kragen`);
    // (sein Rand ist gesäumt: Er hat die Farbe der Jacke, ohne Naht sähe man nicht, wo er aufhört)
    const saum = new Map(ecken(figur, lod).flatMap(({ t, P }) => Array.from({ length: t.n }, (_, e) => [P.subarray(e * 3, e * 3 + 3).join(), (t.naht[e * 4 + 1] / 32767) * NAHT.weite])));
    const eckig = [...new Map(um.flat().flatMap((f) => f.p.map((q) => [q.join(), q]))).values()].sort((a, b) => a[1] - b[1]);
    const spitzen = [-1, 1].map((sx) => eckig.find((q) => q[0] * sx > 0));
    ok(spitzen.every((q) => q[2] > 0 && saum.get(q.join()) < 0.001) && saum.get(eckig.at(-1).join()) > NAHT.reihe + 0.01, `${da}: Der Kragen hat keinen Saum`);
  }
  zahl.kragen = kragen.size;
  for (const [k, n] of Object.entries(zahl)) ok(n > 8, `nur ${n} Leute: ${k}`);
  console.log(`Gürtel, Riemen, Kragen, Mantel: ${Object.entries(zahl).map(([k, n]) => `${k} ${n}`).join(', ')}, ${punkte} Punkte, größte Stufe an der Taille ${(stufe * 1000).toFixed(1)} mm, Kragen mindestens ${(knapp * 1000).toFixed(1)} mm über dem Stoff`);
}

// --- 12. Ärmel, Hosenbeine und Hände ----------------------------------------------------------------------------------
{
  const ARM = new Set([GELENK.oaL, GELENK.ebL, GELENK.uaL, GELENK.oaR, GELENK.ebR, GELENK.uaR]);
  const RUMPF = new Set([GELENK.becken, GELENK.brust, GELENK.rock, GELENK.schoss]);
  const BEIN = new Set([GELENK.osL, GELENK.knL, GELENK.usL, GELENK.osR, GELENK.knR, GELENK.usR]);
  const schnitte = new Map();
  const hosen = new Map();
  const sitzend = [];
  for (const [art, tuts] of Object.entries(ARTEN)) for (const grad of [2, 12, 24]) for (let seed = 1; seed <= 12; seed++) {
    const figur = stelle(art, tuts[0], { grad, seed });
    const { look } = figur.w;
    schnitte.set([look.art, look.oben, look.aermel, look.handschuh].join(), figur);
    // (in einem Stiefel steckt das Hosenbein)
    if (/^(hose|shorts)$/.test(look.unten) && look.schuh !== 'stiefel') hosen.set([look.art, look.s, look.statur, look.unten, look.oben === 'mantel'].join(), figur);
    if (tuts.includes('sitzt')) sitzend.push(stelle(art, 'sitzt', { grad, seed, t: 1.3 + seed * 1.37 }));
  }
  /** Alle Kanten dieser Flächen: wie viele es sind, und wie viele davon frei stehen (nur an einer Fläche). */
  const freie = (flaechen_) => {
    const kanten = new Map();
    const ort = (q) => q.map((v) => Math.round(v * 1e5)).join();
    for (const f of flaechen_) f.p.forEach((q, i) => {
      const key = [ort(q), ort(f.p[(i + 1) % 3])].sort().join('|');
      kanten.set(key, (kanten.get(key) ?? 0) + 1);
    });
    return [kanten.size, [...kanten.values()].filter((n) => n !== 2).length];
  };
  // An einem Ärmel steht keine Kante frei: Er ist an der Schulter zu und unten auch
  for (const figur of schnitte.values()) for (const lod of [2, 0]) {
    const { look } = figur.w;
    const [alle, frei] = freie(flaechenVon(figur, lod).filter((f) => ARM.has(f.gelenk) && f.fach === (/^(weste|latz)$/.test(look.oben) ? FACH.zweit : FACH.oben)));
    ok(alle > 60 && !frei, `${figur.w.art} (${kleidung(figur.w)}), Form „${KOSTEN[lod][0]}“: An den Ärmeln stehen ${frei} von ${alle} Kanten frei`);
  }
  // Ein Hosenbein ist unten zu, ein langes nur in der runden Form. Oben steckt es offen im Becken: zwei Ringe zu je 10 oder 6 Kanten
  for (const figur of hosen.values()) for (const [lod, oben] of figur.w.look.unten === 'shorts' ? [[2, 20], [0, 12]] : [[2, 20]]) {
    const [alle, frei] = freie(flaechenVon(figur, lod).filter((f) => BEIN.has(f.gelenk) && f.fach === FACH.hose));
    ok(alle > 30 && frei === oben, `${figur.w.art} (${kleidung(figur.w)}), Form „${KOSTEN[lod][0]}“: Unten an den Hosenbeinen stehen ${frei - oben} von ${alle} Kanten frei`);
  }
  // Im Sitzen liegen die Hände auf den Knien oder vorn am Stoff und stecken nicht darin: Nach oben trifft ein Punkt der Hand
  // den Stoff dann von innen
  const abstand = (o, d, flaechen_) => {
    const f = erste(o, d, flaechen_, 1);
    return f ? mal(f.n, vek(f.p[0], o)) / mal(f.n, d) : 1;
  };
  let [haende, tief, davor] = [0, 0, 0];
  for (const figur of sitzend) {
    const { look } = figur.w;
    const K = koerper(look);
    const alle = flaechenVon(figur, 0);
    const stoff = alle.filter((f) => RUMPF.has(f.gelenk) && f.fach !== FACH.haut && f.fach !== FACH.tasche);
    const koerper_ = alle.filter((f) => !ARM.has(f.gelenk));
    for (const [sx, ua] of [[1, GELENK.uaL], [-1, GELENK.uaR]]) {
      const mitte = HA.handOrt(K, figur.B, sx);
      // (wer telefoniert, trinkt, redet oder zeigt, hebt sie gerade)
      if (mitte[1] > figur.B[GELENK.osL * 12 + 10] + 0.12) continue;
      const hand = alle.filter((f) => f.gelenk === ua && f.fach === (look.handschuh ? FACH.schal : FACH.haut));
      const punkte = [...new Map(hand.flatMap((f) => f.p).map((q) => [q.join(), q])).values()].filter((q) => Math.hypot(...vek(q, mitte)) < K.hand * 1.35);
      const auf = [0.02, 1, 0.03];
      const drin = punkte.filter((o) => mal(erste(o, auf, stoff, 2)?.n ?? [0, 0, 0], auf) > 0).length / punkte.length;
      const luft = drin ? 0 : Math.min(...punkte.flatMap((o) => [[0, -1, 0], [0, -0.3, -1]].map((d) => abstand(o, d, koerper_))));
      haende++;
      [tief, davor] = [Math.max(tief, drin), Math.max(davor, luft)];
      ok(drin <= 0.35 && luft < 0.06, `${figur.w.art} (sitzt; ${kleidung(figur.w)}): Eine Hand steckt zu ${(drin * 100).toFixed(0)} % im Stoff, ${(luft * 100).toFixed(0)} cm davor`);
    }
  }
  // An der Gitarre schließt sich die linke Hand um den Hals, die rechte schlägt vor dem Holz über dem Schallloch. (Bis zum
  // 24.12.2026 hing die linke 10 cm daneben in der Luft, und die rechte steckte im Bauch der Gitarre.)
  let daneben = 0;
  for (const grad of [2, 12, 24]) for (let seed = 1; seed <= 24; seed++) {
    const figur = stelle('musik', 'spielt', { grad, seed, t: seed * 1.37 });
    const K = koerper(figur.w.look);
    const B = figur.B.subarray(GELENK.brust * 12, GELENK.brust * 12 + 12);
    const [links, rechts] = [1, -1].map((sx) => {
      const v = vek(HA.handOrt(K, figur.B, sx), B.subarray(9, 12));
      const [x, y, z] = [0, 1, 2].map((a) => (v[0] * B[a] + v[1] * B[3 + a] + v[2] * B[6 + a] - (a === 2 ? K.R.taille[1] : 0)) / K.s - [GITARRE.x, GITARRE.y, GITARRE.z][a]);
      return { l: x * GITARRE.dx + y * GITARRE.dy, q: y * GITARRE.dx - x * GITARRE.dy, vor: z };
    });
    daneben = Math.max(daneben, Math.hypot(links.q, links.vor - 0.025));
    ok(Math.hypot(links.q, links.vor - 0.025) < 0.04 && links.l > 0.36 && links.l < 0.62, `musik (${kleidung(figur.w)}): Die linke Hand greift neben den Hals (${Object.values(links).map((v) => (v * 100).toFixed(0)).join(' / ')} cm)`);
    ok(Math.abs(rechts.l - 0.08) < 0.1 && Math.abs(rechts.q) < 0.08 && rechts.vor > 0.075 && rechts.vor < 0.15, `musik (${kleidung(figur.w)}): Die rechte Hand schlägt nicht über dem Schallloch (${Object.values(rechts).map((v) => (v * 100).toFixed(0)).join(' / ')} cm)`);
  }
  // Das Handy in der Hand: Kein Dreieck von Rumpf, Kleidung, Bein oder Kopf reicht in seinen Kasten, 5 mm nach innen gerückt.
  // (Bis zum 29.12.2026 hing es im Sitzen mit der Kante nach unten und steckte bei jedem dritten im Mantel oder im Schoß.)
  const AM_HANDY = new Set([GELENK.oaR, GELENK.ebR, GELENK.uaR, GELENK.telefon]);
  const [kasten, dreieck] = [new Box3(), new Triangle()];
  const [handys, treffer] = [{}, {}];
  const amHandy = (figur) => {
    const o = GELENK.telefon * 12;
    const B = figur.B;
    const lokal = (ziel, P, i) => {
      const v = [P[i * 3] - B[o + 9], P[i * 3 + 1] - B[o + 10], P[i * 3 + 2] - B[o + 11]];
      return ziel.set(...[0, 1, 2].map((a) => v[0] * B[o + a] + v[1] * B[o + 3 + a] + v[2] * B[o + 6 + a]));
    };
    for (const lod of [2, 0, 1]) {
      const teile = ecken(figur, lod);
      kasten.makeEmpty();
      for (const { P, gelenk } of teile) for (let i = 0; i < gelenk.length; i++) if (gelenk[i] === GELENK.telefon) kasten.expandByPoint(lokal(dreieck.a, P, i));
      if (kasten.isEmpty()) continue;
      kasten.expandByScalar(-0.005);
      const { art, tut } = figur.w;
      let drin = 0;
      for (const { t, P, gelenk } of teile) for (let e = 0; e < t.i.length; e += 3) {
        if (AM_HANDY.has(gelenk[t.i[e]])) continue;
        lokal(dreieck.a, P, t.i[e]);
        lokal(dreieck.b, P, t.i[e + 1]);
        lokal(dreieck.c, P, t.i[e + 2]);
        if (kasten.intersectsTriangle(dreieck)) drin++;
      }
      handys[tut] = (handys[tut] ?? 0) + 1;
      if (drin) treffer[tut] = (treffer[tut] ?? 0) + 1;
      ok(!drin, `${art} (${tut}; ${kleidung(figur.w)}), Form „${KOSTEN[lod][0]}“: Das Handy steckt im Körper oder in der Kleidung (${drin} Dreiecke)`);
    }
  };
  // (dabei der Mann im Mantel und der Fan, an denen es aufgefallen ist)
  for (const [art, seed, t] of [['mann', 58, 7], ['fan', 112, 0]]) amHandy(stelle(art, 'sitzt', { seed, grad: -2, t }));
  for (const [art, tuts] of Object.entries(ARTEN)) for (const tut of tuts) {
    if (!/^(sitzt|steht|geht)$/.test(tut)) continue;
    for (let seed = 2; seed < 200; seed += 7) {
      const grad = [-2, 14, 25][seed % 3];
      if (stelle(art, tut, { seed, grad }).w.look.telefon) for (const t of [1, 7, 16]) amHandy(stelle(art, tut, { seed, grad, t }));
    }
  }
  ok(['sitzt', 'steht', 'geht'].every((tut) => handys[tut] > 300), `zu wenige Handys geprüft: ${JSON.stringify(handys)}`);
  console.log(`Handys: ${Object.entries(handys).map(([tut, n]) => `${tut} ${n}, davon im Stoff ${treffer[tut] ?? 0}`).join('; ')}`);
  ok(haende > 200 && schnitte.size > 20 && hosen.size > 12, `nur ${haende} Hände, ${schnitte.size} Schnitte, ${hosen.size} Hosen`);
  console.log(`Ärmel: ${schnitte.size} Schnitte ohne offene Kante, Hosenbeine: ${hosen.size}, ${haende} Hände im Sitzen höchstens zu ${(tief * 100).toFixed(0)} % im Stoff, höchstens ${(davor * 100).toFixed(1)} cm davor, an der Gitarre höchstens ${(daneben * 100).toFixed(1)} cm neben dem Hals`);
}

// --- 13. Bank und Tisch -----------------------------------------------------------------------------------------------
{
  // Das vorderste Brett der Bank (parts.js bench: 25 cm vor der Mitte, 42 bis 47,5 cm hoch, die Leute stehen 3 cm höher als sie),
  // von vorn: In der Breite beider Beine liegt überall Stoff davor. Im Café (street.js cafeSet) beginnt der Tisch 30 cm vor der
  // Mitte des Stuhls, ein Kreis von 38 cm Radius; auf der Höhe seiner Platte reicht niemand hinein.
  const VORN = [0, 0, -1];
  let [leute, stellen, knapp, luft] = [0, 0, Infinity, Infinity];
  for (const [art, tuts] of Object.entries(ARTEN)) if (tuts.includes('sitzt')) for (const grad of [2, 24]) for (let seed = 1; seed <= 16; seed++) for (const tisch of [false, true]) {
    const figur = stelle(art, 'sitzt', { grad, seed, t: 3 + seed, tisch });
    const { w, B } = figur;
    const g = w.gross;
    const rumpf = flaechenVon(figur, 0).filter((f) => ![GELENK.oaL, GELENK.ebL, GELENK.uaL, GELENK.oaR, GELENK.ebR, GELENK.uaR, GELENK.telefon].includes(f.gelenk));
    leute++;
    if (!tisch) {
      const beine = rumpf.filter((f) => f.p.some((q) => q[1] < 0.6));
      for (const [os, us] of [[GELENK.osL, GELENK.usL], [GELENK.osR, GELENK.usR]]) for (const quer of [-0.5, 0, 0.5]) for (const y of [0.395, 0.43, 0.47]) {
        const x = (B[os * 12 + 9] + B[us * 12 + 9]) / 2 + quer * koerper(w.look).oberschenkel;
        const f = erste([x, y / g, 2], VORN, beine, 2);
        const z = f ? 2 + mal(vek(f.p[0], [x, y / g, 2]), f.n) / f.n[2] : 0;
        stellen++;
        knapp = Math.min(knapp, z * g - 0.25);
        ok(z * g > 0.25, `${art} (sitzt; ${kleidung(w)}): Das vorderste Brett der Bank schneidet ${((0.25 - z * g) * 100).toFixed(1)} cm tief durch das Bein`);
      }
      continue;
    }
    // (wo eine Kante die Höhe der Platte kreuzt)
    let vor = Infinity;
    for (const f of rumpf) for (let i = 0; i < 3; i++) for (const y of [0.705, 0.73, 0.755]) {
      const [p, q] = [f.p[i], f.p[(i + 1) % 3]];
      const k = (y / g - p[1]) / (q[1] - p[1]);
      if (!(k >= 0 && k <= 1)) continue;
      const [x, z] = [0, 2].map((a) => (p[a] + (q[a] - p[a]) * k) * g);
      vor = Math.min(vor, Math.hypot(x, z - 0.68) - 0.38);
    }
    luft = Math.min(luft, vor);
    ok(vor > 0.005, `${art} (sitzt im Café; ${kleidung(w)}): Der Bauch steckt ${(-vor * 100).toFixed(1)} cm im Tisch`);
  }
  ok(leute > 300 && stellen > 2500, `nur ${leute} Sitzende, ${stellen} Stellen an der Bank`);
  console.log(`Sitzen: ${leute} Leute, die Beine mindestens ${(knapp * 100).toFixed(1)} cm vor der Bank, der Bauch mindestens ${(luft * 100).toFixed(1)} cm vor dem Tisch`);
}

// --- 14. Kopf und Weg -------------------------------------------------------------------------------------------------
{
  const { WEG, gemeinsam } = await import('../src/world/kit/stadtleben.js');
  /** Halbe Breite des Kopfs samt Haar und Hut, gemessen am Netz (m). */
  const halb = ({ w, B }) => {
    const m = B[GELENK.kopf * 12 + 9];
    let h = 0;
    for (const { P, gelenk } of ecken({ w, B }, 0)) for (let i = 0; i < gelenk.length; i++) if (gelenk[i] === GELENK.kopf) h = Math.max(h, Math.abs(P[i * 3] - m) * w.gross);
    return h;
  };
  const teil = (l, q) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * q)];
  const jede = {};
  for (const [art, tuts] of Object.entries(ARTEN)) if (tuts.includes('geht')) jede[art] = [-2, 2, 12, 25].flatMap((grad) => Array.from({ length: 24 }, (_, i) => halb(stelle(art, 'geht', { grad, seed: i + 1, t: i }))));
  // (die breitesten sind Strohhüte: Ihre Krempe darf streifen, der Kopf nicht)
  const breit = teil(Object.values(jede).flat(), 0.95);
  ok(breit <= WEG.halb + 1e-9, `Der Kopf ist ${breit.toFixed(3)} m halb so breit, die Gehwege rechnen mit ${WEG.halb} (stadtleben.js WEG.halb)`);
  ok(2 * breit <= WEG.vorbei + 1e-9, `Zwei Köpfe brauchen ${(2 * breit).toFixed(3)} m, zwei Leute gehen mit ${WEG.vorbei} m aneinander vorbei (WEG.vorbei)`);
  const r = (() => {
    let q = 0.5;
    return () => (q = (q * 9301 + 0.49297) % 1);
  })();
  const paare = new Map();
  for (let i = 0; i < 4000; i++) {
    const [a, b] = gemeinsam(r, { spaet: i % 4 === 0, gross: true });
    if (b && !b.hand) paare.set(`${a.art} und ${b.art}`, [a, b]);
  }
  let luft = Infinity;
  for (const [name, [a, b]] of paare) {
    const d = Math.hypot(a.quer - b.quer, a.laengs - b.laengs);
    const braucht = teil(jede[a.art], 0.5) + teil(jede[b.art], 0.5);
    luft = Math.min(luft, d - braucht);
    ok(d >= braucht, `${name} gehen ${d.toFixed(2)} m nebeneinander, ihre Köpfe sind zusammen ${braucht.toFixed(2)} m breit`);
  }
  ok(paare.size > 15 && paare.has('polizei und polizei'), `nur ${paare.size} verschiedene Paare`);
  console.log(`Kopf und Weg: halbe Breite ${breit.toFixed(3)} m (Weg ${WEG.halb}), ${paare.size} verschiedene Paare mit mindestens ${(luft * 100).toFixed(1)} cm Luft zwischen den Köpfen`);
}

if (fails) {
  console.error(`menschen-test: ${fails} Fehler`);
  process.exit(1);
}
console.log('menschen-test: alles in Ordnung');
