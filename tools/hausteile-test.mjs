// Teile an Häusern und Läden, die im Spiel falsch aussahen (Durchsicht aller Städte, zweite Runde, 30.12.2026, „Suche nach
// Fehlern und Optimierungspotenzial“). Gebaut wie im Spiel, ohne Grafikkarte:
//  1. Das Ladenzeichen hängt an jedem Haus der Großstädte und in den kleinen Orten frei, nicht in Vordach, Balkon oder Erker.
//  2. Das Gesims der Zeilen mit Satteldach bleibt unter der Dachhaut, nah und fern (weißer Strich über dem Dach).
//  3. Die Schattenlinien der Schindeln haben die Farbe der Wand (graue Striche quer über Backstein).
//  4. Hochhaus: Die Drehtür ist in der Mitte offen, ihr Glas endet unter dem Vordach, Pfeiler teilen das Band der Büros.
//  5. Rückseiten der Zeilen haben einzelne Fenster, eiserne Balkone einen Handlauf auch an den Seiten und Stäbe von beiden Seiten.
//  6. Weiße Balkone stehen auf Streben, die unten an der Wand enden, und Fachwerk im Erdgeschoss auf dem Steinband.
//  7. Kein Alpenbalkon in der Levante und den Tropen, kein New Yorker Haus mit hoher Treppe in jeder amerikanischen Stadt.
//  8. Tore: am Speicher auf Höhe des Gehwegs, am Bauernhof nach innen offen, nah und fern.
//  9. Die Laternen im Bogengang hängen an der Decke.
// 10. Nicht an jedem Giebel hängt dieselbe Sonne, und auch Häuser mit flachem Dach und Plattenbauten haben Fenster an der Seite.
// 11. Farben: Klinker und Schiefer sind im Schatten nicht schwarz, das Traufbrett leuchtet nicht, Fahnen enden nicht weiß.
//   node tools/hausteile-test.mjs
import { Color, Matrix4, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau, CITY, PAL } = await import('../src/world/kit/citycore.js');
const { FLAG, house } = await import('../src/world/kit/haus-bau.js');
const { DRESS, REGIONS } = await import('../src/world/kit/haus-regionen.js');
const { HOCHHAUS_DEFS } = await import('../src/world/kit/hochhaus.js');
const { FASSADE } = await import('../src/world/kit/palette.js');
const { SIEDLUNGSHAEUSER } = await import('../src/world/kit/siedlung-haus.js');
const { STADTHAEUSER } = await import('../src/world/kit/stadthaus.js');
const { WALLS } = await import('../src/world/kit/steckbrief.js');

let fails = 0;
let checks = 0;
const gemeldet = {};
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  const art = msg.split(': ').at(-1).replace(/[\d.,-]+/g, '#'); // (derselbe Fehler an hundert Häusern: drei Zeilen genügen)
  gemeldet[art] = (gemeldet[art] ?? 0) + 1;
  if (gemeldet[art] <= 3) console.error('FEHLER: ' + msg);
}
const kit = createCityKit(W);
const geo = (name, fern = false) => kit.kitOf(name).geo(name, fern);
/** Dreiecke eines Bauteils: { e: Eimer, p: Ecken, n: Normale, c: Farbe }. */
function dreiecke(g) {
  const out = [];
  for (const e of ['tint', 'fixed', 'gloss', 'roof', 'light']) {
    if (!g[e]) continue;
    const [P, C, I] = [g[e].attributes.position, g[e].attributes.color, g[e].index];
    for (let i = 0; i < (I ? I.count : P.count); i += 3) {
      const k = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j));
      const p = k.map((j) => [P.getX(j), P.getY(j), P.getZ(j)]);
      const [u, v] = [1, 2].map((j) => p[j].map((x, a) => x - p[0][a]));
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1;
      out.push({ e, p, n: n.map((x) => x / l), c: [C.getX(k[0]), C.getY(k[0]), C.getZ(k[0])] });
    }
  }
  return out;
}
const baue = (p, lod = 0) => {
  const b = new Bau({ lod });
  house(b, p);
  return dreiecke(b.done({ name: 'haus' }));
};
const spanne = (d, a) => [Math.min(...d.p.map((q) => q[a])), Math.max(...d.p.map((q) => q[a]))];
/** Wo die Gerade entlang der Achse a das Dreieck trifft, bei (s, t) auf den beiden anderen Achsen; sonst null. */
function schnitt({ p: [a, b, c] }, achse, s, t) {
  const [i, j] = [0, 1, 2].filter((k) => k !== achse);
  const det = (b[j] - c[j]) * (a[i] - c[i]) + (c[i] - b[i]) * (a[j] - c[j]);
  if (Math.abs(det) < 1e-9) return null;
  const l1 = ((b[j] - c[j]) * (s - c[i]) + (c[i] - b[i]) * (t - c[j])) / det;
  const l2 = ((c[j] - a[j]) * (s - c[i]) + (a[i] - c[i]) * (t - c[j])) / det;
  return l1 < -1e-5 || l2 < -1e-5 || 1 - l1 - l2 < -1e-5 ? null : l1 * a[achse] + l2 * b[achse] + (1 - l1 - l2) * c[achse];
}
/** Gleicher Farbton wie hex, gleich wie hell (Schattierung am Bauteil). */
const farbe = (d, hex) => {
  const f = new Color(hex);
  const v = [f.r, f.g, f.b];
  const k = d.c.reduce((s, x) => s + x, 0) / (v[0] + v[1] + v[2]);
  return k > 0.3 && k < 1.6 && v.every((x, a) => Math.abs(d.c[a] - x * k) < 0.012);
};

// --- 1. Ladenzeichen ------------------------------------------------------------------------------------------------------
// Jede Figur hängt an ihrem kurzen Stab, der im Maß der Figur durch deren Ursprung läuft: Dort liegt ihr eigener Platz
{
  const teil = Object.getPrototypeOf(new Bau({ lod: 0 }).F);
  const { rod } = teil;
  const { done } = Bau.prototype;
  let lagen = [];
  let teile = [];
  teil.rod = function (a, c, r, ...rest) {
    if (r === 0.015 && a[0] === 0 && c[0] === 0) lagen.push(this.bau.m.clone());
    return rod.call(this, a, c, r, ...rest);
  };
  Bau.prototype.done = function (...a) {
    teile = [this.T, this.F, this.G, this.R].map((t) => Float32Array.from(t.p));
    return done.apply(this, a);
  };
  const steckt = (M) => {
    const inv = new Matrix4().copy(M).invert();
    const v = new Vector3();
    for (const P of teile) for (let i = 0; i < P.length; i += 9) {
      const q = [0, 3, 6].map((k) => v.set(P[i + k], P[i + k + 1], P[i + k + 2]).applyMatrix4(inv).toArray());
      if (q.every(([x, y, z]) => Math.abs(x) < 0.42 && Math.abs(z) < 0.36 && y > -0.8 && y < 0.25)) continue; // die Figur selbst
      if ([0, 2].some((a) => q.every((e) => e[a] > 0.3) || q.every((e) => e[a] < -0.3))) continue;
      for (let s = 0; s <= 40; s++) for (let t = 0; t <= 40 - s; t++) {
        const p = [0, 1, 2].map((a) => (q[0][a] * (40 - s - t) + q[1][a] * s + q[2][a] * t) / 40);
        if (Math.abs(p[0]) < 0.24 && Math.abs(p[2]) < 0.07 && p[1] < -0.08 && p[1] > -0.62) return true;
      }
    }
    return false;
  };
  const LAEDEN = ['Bakery', 'Ice', 'Kiosk', 'Doner', 'Pharmacy', 'Books', 'Bank', 'Flowers', 'Veg', 'Cafe', 'Hair', 'Toys', 'Electro', 'Driving', 'Pizza', 'Travel'];
  // Nur die Seitenwand ändert sich bei -hof. Erst die Grundformen bauen (geo
  // lädt sie sonst beim ersten Hof mit), dann die Zeichen einzeln vergleichen.
  const grundform = new Map();
  const stadt = Object.keys(STADTHAEUSER).filter((n) => !/-platz|-kai|-stufe/.test(n));
  const gruppen = {
    großstadt: [stadt.filter((n) => !n.endsWith('-hof')), 663], // (für 20 Zeichen ist nirgends Platz, ohne vor einem Ladenschild zu hängen)
    hof: [stadt.filter((n) => n.endsWith('-hof')), 23],
    kleinstadt: [LAEDEN.flatMap((s) => ['shop' + s, ...REGIONS.map((r) => `shop${s}@${r}`)]), 384],
  };
  ok(gruppen.hof[0].length === 13, `${gruppen.hof[0].length} Hofvarianten statt 13`);
  for (const [wo, [namen, soll]] of Object.entries(gruppen)) {
    let n = 0;
    for (const name of namen) {
      lagen = [];
      geo(name);
      n += lagen.length;
      if (wo === 'großstadt') grundform.set(name, lagen);
      if (wo === 'hof') {
        const alt = grundform.get(STADTHAEUSER[name].statt);
        ok(alt?.length === lagen.length && lagen.every((M, i) => M.equals(alt[i])), `${name}: Ladenzeichen anders als an der Grundform`);
      }
      for (const M of lagen) ok(!steckt(M), `${name}: das Ladenzeichen steckt in einem Bauteil`);
    }
    ok(n === soll, `${wo}: ${n} Ladenzeichen statt ${soll}`);
  }
  teil.rod = rod;
  Bau.prototype.done = done;
}

// --- 2. und 5. Zeilen der Vorstadt ----------------------------------------------------------------------------------------
for (const name of ['zeileSattel3', 'zeileSattel4']) for (const fern of [false, true]) {
  const t = dreiecke(geo(name, fern));
  const dach = t.filter((d) => d.e === 'roof' && d.n[1] > 0.15);
  let hoch = -Infinity;
  for (const d of t) if (d.e === 'fixed' && d.n[1] > 0.9 && spanne(d, 2)[0] > -0.05 && spanne(d, 0)[1] - spanne(d, 0)[0] > 20) for (const [x, y, z] of d.p) for (const r of dach) {
    const h = schnitt(r, 1, x * 0.98, z);
    if (h !== null && h > 5) hoch = Math.max(hoch, y - h);
  }
  ok(hoch > -9 && hoch < 0, `${name}${fern ? ' fern' : ''}: das Gesims stößt ${(hoch * 100).toFixed(0)} cm durch das Dach`);
  // Rückseite in der Höhe der Fenster im ersten Stock: abwechselnd Wand und Glas, kein Glas breiter als 2,2 m (fern, ab 260 m, zwei statt drei Fenster je Feld: 2,7 m)
  const [x0, x1] = [Math.min(...t.map((d) => spanne(d, 0)[0])) + 2, Math.max(...t.map((d) => spanne(d, 0)[1])) - 2];
  const wand = t.filter((d) => d.n[2] < -0.9);
  const y = [4.2, 4.6, 5].find((h) => wand.some((d) => d.e === 'gloss' && schnitt(d, 2, 0.13, h) !== null)) ?? 4.6;
  let [glas, breit] = [0, 0];
  for (let x = x0; x < x1; x += 0.1) {
    let vorn = null;
    for (const d of wand) {
      const z = schnitt(d, 2, x, y);
      if (z !== null && (!vorn || z < vorn.z)) vorn = { z, e: d.e };
    }
    glas = vorn?.e === 'gloss' ? glas + 0.1 : 0;
    breit = Math.max(breit, glas);
  }
  ok(breit > 0.4 && breit < (fern ? 2.7 : 2.2), `${name}${fern ? ' fern' : ''}: hinten ${breit.toFixed(1)} m Glas am Stück`);
}
{
  const t = dreiecke(geo('zeileSattel4'));
  // (die Stäbe an den Seiten sieht man von innen wie von außen, die vorn nur von der Straße)
  const stab = (a, s) => t.filter((d) => d.e === 'gloss' && d.n[a] * s > 0.9 && spanne(d, 2)[0] > (a ? 1.1 : 0.05) && spanne(d, 2)[1] < 1.2 && spanne(d, a ? 0 : 2)[1] - spanne(d, a ? 0 : 2)[0] < 0.06).length;
  ok(stab(2, 1) > 0 && stab(0, 1) > 0 && stab(0, -1) === stab(0, 1), `zeileSattel4: ${stab(2, 1)} Dreiecke der Balkonstäbe vorn, an den Seiten ${stab(0, 1)} nach rechts und ${stab(0, -1)} nach links`);
  ok(t.some((d) => d.e === 'fixed' && Math.abs(d.n[0]) > 0.9 && spanne(d, 2)[1] - spanne(d, 2)[0] > 1 && spanne(d, 1)[1] - spanne(d, 1)[0] < 0.1 && spanne(d, 2)[0] > -0.05), 'zeileSattel4: kein Handlauf an der Seite der Balkone');
}

// --- 3. Schindeln ---------------------------------------------------------------------------------------------------------
{
  let haeuser = 0;
  for (const name of Object.keys(SIEDLUNGSHAEUSER).filter((n) => /^haus(Bungalow|Veranda)/.test(n))) {
    const linien = dreiecke(geo(name)).filter((d) => d.n[2] > 0.99 && spanne(d, 1)[1] - spanne(d, 1)[0] < 0.05 && spanne(d, 0)[1] - spanne(d, 0)[0] > 7);
    if (!linien.length) continue;
    haeuser++;
    ok(linien.every((d) => d.e === 'tint'), `${name}: die Schattenlinien der Schindeln haben nicht die Farbe der Wand`);
  }
  ok(haeuser >= 2, `nur ${haeuser} Häuser mit Schindeln gefunden`);
}

// --- 4. Sockel der Hochhäuser ---------------------------------------------------------------------------------------------
{
  let [tueren, baender] = [0, 0];
  for (const name of Object.keys(HOCHHAUS_DEFS)) for (const fern of [false, true]) {
    const t = dreiecke(geo(name, fern));
    const wo = `${name}${fern ? ' fern' : ''}`;
    // das Vordach (3,1 bis 2,65 m vor der Wand) gehört zum Eingang mit Drehtür
    if (!t.some((d) => d.e === 'fixed' && spanne(d, 1)[0] > 4 && spanne(d, 1)[1] < 4.5 && Math.abs(spanne(d, 2)[1] - 2.65) < 0.02)) continue;
    tueren++;
    const mitte = t.filter((d) => { const z = schnitt(d, 2, 0.3, 1.3); return z !== null && z > 0.9 && z < 2; });
    ok(!mitte.length, `${wo}: die Drehtür ist vorn zu`);
    const glas = t.filter((d) => d.e === 'light' || d.e === 'gloss').filter((d) => d.n[2] > 0.99 && Math.abs(spanne(d, 2)[1] - 0.03) < 0.002 && Math.abs(spanne(d, 0)[0] + spanne(d, 0)[1]) < 0.01 && spanne(d, 1)[0] < 0.2);
    ok(glas.length > 0 && glas.every((d) => spanne(d, 1)[1] < 4.2), `${wo}: das Glas des Eingangs läuft über das Vordach hinaus`);
    // Band der Büros über den Läden: breites Glas in 5,6 m Höhe
    const band = t.filter((d) => d.n[2] > 0.99 && d.e === 'gloss' && Math.abs(spanne(d, 1)[0] - 5.6) < 0.01 && Math.abs(spanne(d, 2)[0] - 0.03) < 0.002);
    if (!band.length) continue;
    baender++;
    const [x0, x1] = [Math.min(...band.map((d) => spanne(d, 0)[0])), Math.max(...band.map((d) => spanne(d, 0)[1]))];
    let [stein, n] = [0, 0];
    for (let x = x0 + 0.5; x < x1 - 0.5; x += 0.13) {
      n++;
      const vorn = (glas) => Math.max(...t.filter((d) => (d.e === 'gloss') === glas && d.n[2] > 0.9).map((d) => schnitt(d, 2, x, 6) ?? -9));
      if (vorn(false) > vorn(true)) stein++;
    }
    ok(stein / n > 0.06 && stein / n < 0.5, `${wo}: ${((100 * stein) / n).toFixed(0)} % Pfeiler im Band der Büros`);
  }
  ok(tueren >= 4 && baender >= 2, `nur ${tueren} Drehtüren und ${baender} Bänder über Läden gefunden`);
}

// --- 6. Streben der Balkone, Fachwerk auf dem Steinband ---------------------------------------------------------------------
{
  const [weiss, base, gh] = [0xfaf6ee, 0.4, 3.2];
  const t = baue({ w: 9, d: 9, floors: 2, base, gh, roof: 'flat', terrace: true, dormers: 0, chimney: false, balcony: { col: weiss } });
  const yB = base + gh;
  const unter = t.filter((d) => d.e === 'fixed' && spanne(d, 1)[1] < yB - 0.1 && spanne(d, 1)[0] > yB - 0.9 && farbe(d, weiss) && spanne(d, 0)[1] - spanne(d, 0)[0] < 0.2);
  const fuss = unter.flatMap((d) => d.p).filter((q) => q[1] < yB - 0.7).map((q) => q[2]);
  ok(unter.length > 0 && fuss.length > 0 && Math.max(...fuss) < 0.2, `Balkon: Streben unten ${fuss.length ? Math.max(...fuss).toFixed(2) : '?'} m vor der Wand`);
  for (const lod of [0]) {
    const f = baue({ w: 9, d: 9, floors: 2, base, gh, style: 'timber', timberFrom: 0, roof: 'side', rh: 3, dormers: 0, chimney: false }, lod).filter((d) => d.e === 'gloss' && farbe(d, PAL.timber) && d.n[2] > 0.9);
    ok(f.length > 10 && f.every((d) => spanne(d, 1)[0] > base + 0.5), 'Fachwerk im Erdgeschoss läuft über das Steinband bis zum Boden');
  }
}

// --- 7. Bauweisen ---------------------------------------------------------------------------------------------------------
for (let h = 0; h < 24; h++) for (const ground of ['shop', 'door']) {
  const p = { w: 9, d: 9, floors: 3, ground };
  const hell = (b) => b && new Color(b.col).getHSL({}).l > 0.6 && !b.flowers;
  ok(!DRESS.levante('town', p, h).p.balcony, 'Levante: Balkon aus Holz über die ganze Front');
  const k = DRESS.kolonial('town', p, h).p.balcony;
  ok(!k || hell(k), 'Kolonialstil: dunkler Balkon mit Geranien');
  const a = DRESS.american('town', p, h).p;
  ok(!a.stoop && a.base < 1 && a.floors <= 2, 'amerikanisches Stadthaus: Brownstone mit hoher Treppe');
}

// --- 8. Tore --------------------------------------------------------------------------------------------------------------
for (const fern of [false, true]) {
  const wo = fern ? ' fern' : '';
  for (const name of ['speicher1', 'speicher2']) {
    const tor = dreiecke(geo(name, fern)).filter((d) => d.e === 'gloss' && d.n[2] > 0.99 && spanne(d, 0)[1] - spanne(d, 0)[0] > 2 && spanne(d, 1)[1] - spanne(d, 1)[0] > 2.5 && spanne(d, 1)[0] < 2);
    ok(tor.length > 0 && tor.every((d) => spanne(d, 1)[0] < 0.3), `${name}${wo}: das Tor sitzt über dem Gehweg in der Wand`);
  }
  // Torflügel am Hof: die hohen Bretter im Tor zwischen Haus und Scheune, Wand von 0,75 bis 0,25 m hinter der Kante
  const fluegel = dreiecke(geo('farm', fern)).filter((d) => d.e === 'gloss' && farbe(d, PAL.door[0]) && spanne(d, 0)[0] > -3.4 && spanne(d, 0)[1] < 0.8 && spanne(d, 1)[1] > 2.5);
  ok(fluegel.length > 0 && fluegel.every((d) => spanne(d, 2)[1] < -0.55), `farm${wo}: die Torflügel stehen nach vorn auf dem Gehweg`);
}

// --- 9. Laternen im Bogengang ---------------------------------------------------------------------------------------------
{
  let laternen = 0;
  for (const name of Object.keys(STADTHAEUSER).filter((n) => /@laube-gross/.test(n) && !/-platz|-kai|-stufe/.test(n))) {
    const t = dreiecke(geo(name));
    const lampen = new Set();
    for (const d of t) if (d.e === 'light' || (d.e === 'gloss' && farbe(d, FASSADE.licht))) if (d.n[2] > 0.99 && spanne(d, 2)[1] < -0.5 && Math.abs(spanne(d, 0)[1] - spanne(d, 0)[0] - 0.34) < 0.01) lampen.add([...spanne(d, 0), spanne(d, 1)[1], spanne(d, 2)[1]].map((x) => x.toFixed(3)).join());
    for (const l of lampen) {
      laternen++;
      const [x0, x1, y] = l.split(',').map(Number);
      const oben = t.filter((d) => d.e === 'fixed' && spanne(d, 0)[0] > x0 - 0.1 && spanne(d, 0)[1] < x1 + 0.1 && spanne(d, 1)[0] > y - 0.02 && spanne(d, 1)[1] < y + 0.9);
      ok(oben.length > 0 && Math.max(...oben.map((d) => spanne(d, 1)[1])) > y + 0.7, `${name}: eine Laterne im Bogengang schwebt`);
    }
  }
  ok(laternen > 0, 'kein Bogengang mit Laternen gefunden');
}

// --- 10. Bilder am Giebel, Seitenwände --------------------------------------------------------------------------------------
{
  const teil = Object.getPrototypeOf(new Bau({ lod: 0 }).G);
  const { sign } = teil;
  let sonnen = 0;
  teil.sign = function (x, y, z, w, key, ...rest) {
    if (key === 'sonne') sonnen++;
    return sign.call(this, x, y, z, w, key, ...rest);
  };
  let n = 0;
  for (const r of REGIONS) for (const doorLeft of [true, false]) for (const shop of ['bakery', 'books', 'cafe', 'flowers', 'toys']) {
    n++;
    baue({ w: 8, d: 9, floors: 3, ground: 'shop', shop, doorLeft, gegend: r, roof: 'side', rh: 4, terrace: true, dormers: 0, chimney: false });
  }
  teil.sign = sign;
  ok(sonnen > 0.1 * n && sonnen < 0.45 * n, `an ${sonnen} von ${n} Giebeln hängt die Sonne`);
}
for (const [was, p] of [['flaches Dach', { roof: 'flat' }], ['Plattenbau', { roof: 'flat', style: 'panel' }], ['Laube', { roof: 'side', rh: 4, arcade: true }]]) for (const ground of ['shop', 'door']) {
  for (const s of [-1, 1]) {
    const t = baue({ w: 8, d: 9, floors: 4, ground, shop: 'bakery', terrace: true, dormers: 0, chimney: false, ...p });
    const drauf = t.filter((d) => d.n[0] * s > 0.95 && spanne(d, 0)[s > 0 ? 0 : 1] * s > 4 && d.e === 'gloss' && spanne(d, 1)[0] > 0.9);
    ok(drauf.length >= 4, `${was}, ${ground}: Seitenwand mit ${drauf.length} Dreiecken kahl`);
  }
}

// --- 11. Farben -----------------------------------------------------------------------------------------------------------
{
  const hell = (hex) => { const [r, g, b] = [hex >> 16, (hex >> 8) & 255, hex & 255]; return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
  for (const hex of WALLS.klinker) ok(hell(hex) > 0.36, `Klinker ${hex.toString(16)} zu dunkel`);
  for (const hex of [...WALLS.schiefer, ...DRESS.schiefer('town', { w: 9, d: 9, floors: 3 }, 1).tints]) ok(hell(hex) > 0.42, `Schiefer ${hex.toString(16)} zu dunkel`);
  for (const [k, cols] of Object.entries(FLAG)) ok(cols.at(-1) === cols[0] && cols[0] !== PAL.frame, `Fahne ${k} endet weiß`);
  const b = new Bau({ lod: 0 });
  b.gable(0, 5, 0, 8, 8, 3, 0x6b7580, { axis: 'x', part: b.R, oe: 0.4, og: 0.2 });
  const holz = new Color(CITY.woodDark);
  const brett = dreiecke(b.done({ name: 'dach' })).filter((d) => d.e === 'fixed' && Math.abs(d.n[2]) > 0.95 && spanne(d, 0)[1] - spanne(d, 0)[0] > 6 && spanne(d, 1)[1] - spanne(d, 1)[0] < 0.5);
  ok(brett.length > 0 && brett.every((d) => d.c[0] < holz.r * 0.75), 'das Traufbrett leuchtet rostrot unter dem Dach');
}

console.log(fails ? `hausteile-test: ${fails} Fehler in ${checks} Prüfungen` : `hausteile-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
