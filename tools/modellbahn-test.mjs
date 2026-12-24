// Prüft, was sich in der SkylineTV-LIVE-Stadt bewegt und was darauf geschrieben steht (src/world/kit/modellstadt-*.js),
// ohne Grafikkarte; den Lageplan prüft modellstadt-test.mjs, die Chatzeilen modellstadtchat-test.mjs.
//  1. Beschriftung: Alle Felder liegen im Bild, ohne sich zu berühren, ihre Zeichnung kommt ohne ungültige Zahl aus, und
//     auf jeder Tafel der gebauten Stadt steht die Schrift aufrecht und richtig herum. Jedes Straßenschild zeigt sie dem
//     Wagen, der kommt.
//  2. Durchfahrt: Über Fahrbahn und Gehwegen hängt nichts tiefer als erlaubt, der Zug passt durch Tunnel und Bahnhof, und
//     durch die zusammengesetzte Hochbahn sieht man nirgends hindurch.
//     Aus dem Wagen flimmert nichts: An keiner Szene, keinem Laden und keinem Berg liegen zwei Flächen in einer Ebene.
//  3. Fahrplan der Hochbahn: Bei jedem Tempo des Wagens fährt der Zug ohne Sprung und nie rückwärts, seine Wagen bleiben
//     gekuppelt auf dem Gleis, im Ort ist er vor dem Wagen zu sehen, und danach kommt er zur nächsten Durchfahrt wieder.
//  4. Angler: Er zieht den Stöpsel nur, wenn der See voll ist, und wer vorbeifährt, sieht das Wasser ablaufen.
//  5. Mini Adam als Modellbauer: seine feinen Arme sind dieselben wie die des Kleinen, das Haus hängt in seiner Hand,
//     er winkt, und nichts wird ungültig, wo immer der Wagen ist. Nachts strahlt ihn seine Lampe an, und nur ihn.
//  6. Nichts davon zieht eine Zahl aus der Zufallsfolge des Spiels, und beim Abräumen gehen auch seine Knochen mit.
//   node tools/modellbahn-test.mjs
import { installDom, calls } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { W, sunUniforms } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { MODELLSTADT } = await import('../src/world/kit/ortsprofil.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen } = await import('../src/map/graph.js');
const { postAt } = await import('../src/map/parks.js');
const { buildAdamGeometry } = await import('../src/models/adamSculpt.js');
const { buildMiniAdam } = await import('../src/models/miniAdam.js');
const P = await import('../src/world/kit/modellstadt-plan.js');
const S = await import('../src/world/kit/modellstadt-schrift.js');
const { modellstadtLeben, anglerStand, anglerUhr } = await import('../src/world/kit/modellstadt-leben.js');
const { feinerArm } = await import('../src/world/kit/modellstadt-arm.js');
const { amStueck } = await import('../src/util.js');
const { schildSchrift } = await import('../src/world/kit/modellstadt-bauten.js');
const { dreieckeVon, nahDurchsicht } = await import('./lib/durchsicht.mjs');
const { flaechen, gesetzt, blick } = await import('./lib/ebenen.mjs');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};
const t0 = Date.now();
const f1 = (x) => x.toFixed(1);
const f2 = (x) => x.toFixed(2);

const city = createCityKit(W);
const core = city.fountains.core;
const kit = city.modellstadt;
const ort = places.find((p) => p.key === MODELLSTADT);
const LEN = townLen(ort.pop);
// der Plan wie im Spiel (Ziel im Ort bei 720 m, mit seiner Ladesäule)
const plan = townPlan(city, { kind: 'stadt', place: ort.i, s0: 5000, s1: 5000 + LEN, spotS: 5720, postAt: postAt(ort.i, LEN, 720) });
// Eine Szene, die es nur zu ihrer Zeit gibt (modellstadt-plan.js ohne: hier ist kein Tag gestellt), steht für alle
// Prüfungen am selben Platz wie die, mit der sie sich abwechselt
const wechsel = P.SZENEN.filter((s) => s.zeit).map((s) => ({ ...plan.items.find((it) => it.name === P.SZENEN.find((q) => q.ohne === s.zeit && q.u === s.u && q.side === s.side)?.name), name: s.name }));
ok(wechsel.length > 0 && wechsel.every((it) => it.x > 0 && plan.items.some((q) => q.x === it.x && q.z === it.z)), 'keine Szene wechselt mit der Zeit, oder ihr Platz ist leer');
/** Netze einer Gruppe als Dreiecke in Weltkoordinaten, ohne Schrift und Bodenflecken. */
const tris = (obj) => dreieckeVon(obj, (o) => o.name === 'Beschriftung' || /Bodenfleck/.test(o.name));
/** Gesetzte Stücke als eine Gruppe. */
const setze = (items) => {
  const g = new THREE.Group();
  for (const it of items) {
    const o = city.kitOf(it.name).build(it.name, {});
    o.position.set(it.x, it.y ?? 0, it.z);
    o.rotation.y = it.ry ?? 0;
    g.add(o);
  }
  return g;
};

// --- 1. Beschriftung ------------------------------------------------------------------------------------------------
const [BILD, HOCH] = S.SCHRIFTBILD;
const felder = S.schriftFelder();
{
  ok(felder.length > 100 && S.schriftHoehe() <= HOCH, `${felder.length} Felder, das Bild ist bis ${S.schriftHoehe()} von ${HOCH} belegt`);
  let nah = Infinity;
  felder.forEach((a, i) => {
    ok(a.x >= 2 && a.y >= 2 && a.x + a.w <= BILD - 2 && a.y + a.h <= HOCH - 2, `Feld ${a.key} ragt aus dem Bild`);
    for (const b of felder.slice(i + 1)) {
      // Abstand zweier Felder (negativ: sie überlappen sich)
      const d = Math.max(b.x - a.x - a.w, a.x - b.x - b.w, b.y - a.y - a.h, a.y - b.y - b.h);
      nah = Math.min(nah, d);
      ok(d >= 4, `Felder ${a.key} und ${b.key} liegen ${f1(d)} Bildpunkte auseinander, sie laufen in der Ferne ineinander`);
    }
  });
  const vorher = { ...calls };
  S.schriftMaterial(core);
  ok(calls.bad === vorher.bad && calls.text - vorher.text > 100, `Zeichnung der Beschriftung: ${calls.bad - vorher.bad} ungültige Zahlen, ${calls.text - vorher.text} Texte`);
  const da = new Set(felder.map((f) => f.key));
  for (const n of kit.list()) for (const f of kit.info(n).schrift ?? []) ok(da.has(f.key), `${n}: Feld ${f.key} fehlt im Bild`);
  for (let k = 0; k < S.NAMEN; k++) ok(schildSchrift(k).every((f) => da.has(f.key)), `Straßenschild ${k} hat kein Feld im Bild`);
  console.log(`Beschriftung: ${felder.length} Felder, mindestens ${nah} Bildpunkte auseinander`);
}

// gezogen: so viele Zahlen zieht, was die Stadt selbst baut und bewegt (eigen), aus der Zufallsfolge des Spiels
let wuerfe = 0;
let gezogen = 0;
const echt = Math.random;
Math.random = () => {
  wuerfe++;
  return echt();
};
const eigen = (fn) => {
  const vorher = wuerfe;
  const out = fn();
  gezogen += wuerfe - vorher;
  return out;
};
// (Aufträge in Teilen, xxl/raten.js; hier jeder am Stück)
const auftraege = () => amStueck(modellstadtLeben(core, plan, { geo: (n, far) => city.kitOf(n).geo(n, far), info: city.info }, () => {})).map((job) => () => amStueck(job()));
const jobs = auftraege();
const [schrift, zug, bauer, see, farm] = eigen(() => jobs.map((j) => j()));
ok(jobs.length === 5 && schrift.name === 'Beschriftung' && zug.name === 'Hochbahn' && bauer.name === 'Modellbauer' && see.name === 'Anglersee' && farm.name === 'Server-Farm', `Aufträge der Stadt: ${jobs.length}`);
{
  // jedes Dreieck der Schrift: im Bild nach rechts heißt auf der Tafel nach rechts (von vorn gesehen), nach oben nach oben
  const g = schrift.geometry;
  const [pos, uv, ix] = [g.attributes.position, g.attributes.uv, g.index.array];
  const [a, b, c, n] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  let falsch = 0;
  let zumWagen = 0;
  for (let t = 0; t < ix.length; t += 3) {
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(pos, ix[t + k]));
    n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    const rechts = new THREE.Vector3(n.z, 0, -n.x);
    const [u, v] = [0, 1].map((k) => [1, 2].map((e) => (k ? uv.getY(ix[t + e]) - uv.getY(ix[t]) : uv.getX(ix[t + e]) - uv.getX(ix[t]))));
    const det = u[0] * v[1] - u[1] * v[0];
    const [ab, ac] = [b.clone().sub(a), c.clone().sub(a)];
    // Richtung, in der u bzw. v auf der Tafel wächst
    const du = ab.clone().multiplyScalar(v[1] / det).addScaledVector(ac, -v[0] / det).normalize();
    const dv = ac.clone().multiplyScalar(u[0] / det).addScaledVector(ab, -u[1] / det).normalize();
    if (!(du.dot(rechts) > 0.99 && dv.y > 0.99)) falsch++;
    if (n.z > 0.99) zumWagen++;
  }
  ok(!falsch, `${falsch} Schriftflächen stehen kopf oder in Spiegelschrift`);
  // jedes Straßenschild zeigt Name und Nummer dem Wagen (er kommt von +z)
  const schilder = plan.modell.bauten.filter((it) => it.name === 'msSchild');
  for (const it of schilder) {
    const vorn = schildSchrift(it.strasse).filter((f) => Math.cos(f.ry + it.ry) > 0.99).map((f) => f.key);
    ok(vorn.length === 2 && vorn.includes('strasse' + it.strasse) && vorn.includes('nummer' + it.strasse), `Straßenschild ${it.strasse}: dem Wagen zugewandt ${vorn.join(', ') || 'nichts'}`);
  }
  ok(schilder.length > 40 && zumWagen >= schilder.length * 4, `${schilder.length} Straßenschilder, ${zumWagen} Schriftflächen zum Wagen`);
}

// --- 2. Durchfahrt --------------------------------------------------------------------------------------------------
{
  const [links, rechts] = [STREET.curbL - STREET.pave, STREET.curbR + STREET.pave];
  /** Tiefster Punkt der Dreiecke über dem Streifen x0 … x1 (an den Rändern abgeschnitten). */
  const tiefster = (T, x0, x1) => {
    let y = Infinity;
    for (const t of T) {
      const p = [t[0], t[1], t[2]];
      if (p.every((q) => q[0] <= x0) || p.every((q) => q[0] >= x1)) continue;
      for (let i = 0; i < 3; i++) {
        const [a, b] = [p[i], p[(i + 1) % 3]];
        if (a[0] > x0 && a[0] < x1) y = Math.min(y, a[1]);
        for (const x of [x0, x1]) if ((a[0] - x) * (b[0] - x) < 0) y = Math.min(y, a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]));
      }
    }
    return y;
  };
  const bahn = plan.modell.bauten.filter((it) => /^ms(Bruecke|Bogen|Feld|Joch|Tafel)/.test(it.name));
  const ueber = tiefster(tris(setze(bahn)), links, rechts);
  ok(ueber >= P.BAHN.frei - 0.05, `Hochbahn und Tafeln hängen bis auf ${f2(ueber)} m über die Straße, frei sein sollen ${P.BAHN.frei} m`);
  const schild = tiefster(tris(setze([{ name: 'msSchild', x: 0, y: STREET.top, z: 0, ry: -Math.PI / 2 }])), -10, -0.2);
  ok(schild - STREET.top >= 2.2, `Straßenschild: nur ${f2(schild - STREET.top)} m über dem Gehweg frei`);
  // keine Szene ragt auf die Fahrbahn
  const szenen = [...plan.items.filter((it) => P.SZENEN.some((s) => s.name === it.name)), ...wechsel];
  ok(szenen.length === P.SZENEN.length, `nur ${szenen.length} Szenen im Plan`);
  for (const it of szenen) {
    const y = tiefster(tris(setze([it])), STREET.curbL, STREET.curbR);
    ok(y === Infinity, `${it.name} ragt auf die Fahrbahn (${f2(y)} m hoch)`);
  }

  // der Zug (Umriss seiner Wagen quer zum Gleis, dazu 5 cm Luft) passt durch den Tunnelmund und an allem vorbei, was am
  // Gleis steht: Bahnhof, Geländer, Häuser, Bäume
  const wagen = zug.children.map((g) => {
    const b = new THREE.Box3();
    g.traverse((o) => {
      if (!o.isMesh || o.name === 'Beschriftung' || /Bodenfleck/.test(o.name)) return;
      o.geometry.computeBoundingBox();
      b.union(o.geometry.boundingBox);
    });
    return b;
  });
  const quer = Math.max(...wagen.map((b) => Math.max(b.max.z, -b.min.z))) + 0.05;
  const hoch = Math.max(...wagen.map((b) => b.max.y)) + 0.05;
  const fuss = Math.min(...wagen.map((b) => b.min.y));
  ok(fuss > -0.03 && fuss < 0.1, `Räder des Zugs ${f2(fuss)} m über der Schiene`);
  /** Dreiecke, die in den Kasten [x0, x1, y0, y1, z0, z1] ragen (mit Trennachsen, also auch große, die ihn nur schneiden). */
  const imKasten = (T, [x0, x1, y0, y1, z0, z1]) => {
    const m = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
    const d = new THREE.Triangle();
    return T.filter((t) => m.intersectsTriangle(d.set(...[0, 1, 2].map((k) => new THREE.Vector3(...t[k])))));
  };
  const { x, r, u, tunnel, y } = P.BAHN;
  const lang = [x - quer, x + quer, y + 0.03, y + hoch, -(LEN - u - r), -(u + r)];
  const amGleis = plan.items.filter((it) => !it.external && it.x < x + 40 && city.kitOf(it.name).geo(it.name));
  const stoert = new Map();
  for (const it of [...amGleis, ...plan.modell.bauten.filter((q) => /^ms(Feld|Joch)/.test(q.name))]) {
    const inf = city.info(it.name);
    if (Math.abs(it.x - x) > Math.hypot(inf.w, inf.d) + quer + 2 || it.y + inf.h + 6 < y) continue;
    const n = imKasten(tris(setze([it])), lang).length;
    if (n) stoert.set(`${it.name} bei ${Math.round(-it.z)} m`, n);
  }
  ok(!stoert.size, `im Lichtraum des Zugs stehen ${[...stoert].map(([n, k]) => `${n} (${k} Flächen)`).slice(0, 5).join(', ')}`);
  for (const [name, at] of [['msBerg', u], ['msBergEnde', LEN - u]]) {
    const berg = tris(setze([{ name, x: tunnel + 1, z: -at }]));
    const n = imKasten(berg, [tunnel - 1, tunnel + 12, y + 0.03, y + hoch, -at - quer, -at + quer]).length;
    ok(!n, `${name}: Der Zug streift den Tunnel (${n} Flächen im Lichtraum)`);
    ok(imKasten(berg, [tunnel - 1, tunnel + 12, y + 0.03, y + hoch + 1.6, -at - quer, -at + quer]).length > 0, `Gegenprobe: ${name} hat 1,6 m höher keine Decke mehr`);
  }

  // Durchsicht: eine kurze Bahn, wie sie im Ort zusammenstößt, rundum aus der Nähe und aus dem Wagen darunter
  const kurz = P.modellBauten(2 * (u + r) + 3 * P.BAHN.feld).filter((it) => /^ms(Bruecke|Bogen|Feld|Joch|Tafel)/.test(it.name));
  const T = tris(setze(kurz));
  const loch = (d) => d.anteil > 0.004 && d.loch >= 8;
  // (die Enden der Brücken stecken im Spiel im Tunnel, hier sind sie zu)
  const zu = [];
  for (const it of kurz.filter((q) => q.name === 'msBruecke')) {
    const xe = tunnel + 2.2;
    const eck = [[xe, 5, it.z - 2.4], [xe, 5, it.z + 2.4], [xe, 7.4, it.z + 2.4], [xe, 7.4, it.z - 2.4]];
    zu.push([eck[0], eck[1], eck[2], true], [eck[0], eck[2], eck[3], true]);
  }
  const blicke = nahDurchsicht([...T, ...zu], { step: 12, bahn: [-(2 * (u + r) + 3 * P.BAHN.feld) - 20, 20] }, 128, 96);
  const auf = blicke.filter(loch).sort((a, b) => b.loch - a.loch);
  ok(blicke.length > 120 && !auf.length, `Hochbahn: ${auf.length} von ${blicke.length} Blicken sehen hindurch, am meisten ${auf[0] ? `${auf[0].loch} Bildpunkte von [${auf[0].o.map(f1)}] nach [${auf[0].fw.map(f2)}]` : '–'}`);
  console.log(`Durchfahrt: ${f2(ueber)} m unter der Hochbahn, ${f2(schild - STREET.top)} m unter den Straßenschildern; ${blicke.length} Blicke auf ${T.length} Dreiecke der Bahn ohne Loch`);
}

// Zwei Flächen in derselben Ebene flimmern: Welche gewinnt, entscheidet die Rundung, und die ändert sich mit jedem Meter.
// Code-Audit 11, R60-D1: die Anlagenplatte und die Mauer des Schattenbahnhofs, die Auslagen der drei Läden und ihre
// Dächer untereinander, die Rahmen im Sprachstudio. Jedes Stück mit allem, was die Stadt im Umkreis neben es stellt, aus
// dem Wagen beim Heranfahren und Vorbeifahren
{
  const stuecke = [...plan.items, ...plan.modell.bauten].filter((it) => it.name.startsWith('ms'));
  const ziele = [...stuecke.filter((it) => !/^ms(Schild|Wegweiser|Feld|Joch)/.test(it.name)), ...wechsel];
  let blicke = 0;
  for (const fern of [false, true]) {
    const flaeche = new Map();
    const teil = (it) => {
      if (!flaeche.has(it)) flaeche.set(it, gesetzt(flaechen(kit.geo(it.name, fern)), it));
      return flaeche.get(it);
    };
    for (const it of ziele) {
      const inf = city.info(it.name);
      const [c, s] = [Math.cos(it.ry ?? 0), Math.sin(it.ry ?? 0)];
      // Mitte des Stücks: die Szenen beginnen an der Häuserflucht und reichen nach hinten
      const tief = P.SZENEN.some((q) => q.name === it.name) ? -Math.min(inf.d, 12) / 2 : 0;
      const ziel = [it.x + tief * s, Math.min(inf.h * 0.4, 6), it.z + tief * c];
      const umkreis = [it, ...stuecke.filter((q) => (q.x !== it.x || q.z !== it.z) && Math.hypot(q.x - it.x, q.z - it.z) < 60)].flatMap(teil);
      let schlimm = { flimmert: 0 };
      for (const vor of [41.3, 25.7, 13.9, 4.1]) {
        const b = blick(umkreis, [STREET.eye + 0.013, STREET.eyeY + 0.01, it.z + vor], ziel, 62, 300);
        if (b.flimmert > schlimm.flimmert) schlimm = { ...b, vor };
        blicke++;
      }
      ok(schlimm.flimmert <= 80, `${it.name} (${fern ? 'Fernform' : 'Nahform'}): ${Math.round(schlimm.flimmert)} Bildpunkte flimmern ${schlimm.vor} m davor, um ${schlimm.wo}`);
    }
  }
  console.log(`Aus dem Wagen: ${blicke} Blicke auf ${ziele.length} Stücke`);
}

// --- 3. Fahrplan der Hochbahn ---------------------------------------------------------------------------------------
const weg = P.bahnWeg(LEN);
{
  const zeilen = [];
  for (const kmh of [30, 50, 80, 110]) {
    const v = kmh / 3.6;
    const neu = auftraege()[1]();
    const { update, stand } = neu.userData;
    const dt = 1 / 60;
    let vorher = null;
    let fahrten = 0;
    let minVor = Infinity;
    let maxVor = -Infinity;
    let sprung = 0;
    let gleis = 0;
    let kupplung = 0;
    let zurueck = 0;
    // zwei Durchfahrten hintereinander, dazwischen eine Minute draußen
    for (let t = 0; t < 2 * ((LEN + 900) / v + 60); t += dt) {
      const u = -300 + (t % ((LEN + 900) / v + 60)) * v;
      const drin = u < LEN + 600;
      eigen(() => update(t, drin ? u : null));
      const { s } = stand();
      const p = neu.children.map((g) => g.position.clone());
      if (vorher) {
        const neuer = s < vorher.s - 50; // im Schattenbahnhof, von vorn
        if (neuer) fahrten++;
        else {
          if (s < vorher.s - 1e-9) zurueck++;
          p.forEach((q, i) => (sprung = Math.max(sprung, q.distanceTo(vorher.p[i]))));
        }
      }
      for (let i = 0; i < p.length; i++) {
        if (!neu.children[i].visible) continue;
        if (i) {
          const soll = (([12, 12, 12, 10, 12][i] + [12, 12, 12, 10, 12][i - 1]) / 2) + 0.7;
          kupplung = Math.max(kupplung, Math.abs(p[i].distanceTo(p[i - 1]) - soll));
        }
        // Abstand vom Gleis: nächster Punkt des Wegs
        const mitte = s - [6, 18.7, 31.4, 43.1, 54.8][i];
        const q = weg.at(mitte);
        gleis = Math.max(gleis, Math.hypot(p[i].x - q.x, -p[i].z - q.u));
      }
      vorher = { s, p };
      if (drin && u > 200 && u < LEN - 220) {
        const spitze = weg.at(s).u - u;
        minVor = Math.min(minVor, spitze);
        maxVor = Math.max(maxVor, spitze);
      }
    }
    ok(!zurueck, `${kmh} km/h: Der Zug fährt ${zurueck} Bilder lang rückwärts`);
    ok(sprung <= 31 * dt * 1.35 + 0.01, `${kmh} km/h: Ein Wagen springt ${f2(sprung)} m in einem Bild`);
    ok(gleis < 0.5, `${kmh} km/h: Ein Wagen steht ${f2(gleis)} m neben dem Gleis`);
    ok(kupplung < 0.6, `${kmh} km/h: Zwei Wagen stehen ${f2(kupplung)} m zu nah oder zu weit auseinander`);
    ok(fahrten >= 2, `${kmh} km/h: Der Zug kam in zwei Durchfahrten ${fahrten}× zurück in den Schattenbahnhof`);
    ok(minVor > 12 && maxVor < 80, `${kmh} km/h: Die Spitze des Zugs ist ${f1(minVor)} bis ${f1(maxVor)} m vor dem Wagen, zu sehen ist sie zwischen 12 und 80 m`);
    zeilen.push(`${kmh} km/h ${f1(minVor)} … ${f1(maxVor)} m`);
  }
  // Hält der Wagen (Folge am Zielbrunnen, Laden), fährt der Zug gemächlich weiter und kommt wieder vorbei
  {
    const { update, stand } = auftraege()[1]().userData;
    let runden = 0;
    let schnell = 0;
    let vorS = 0;
    for (let t = 0, u = -300; t < 400; t += 1 / 60) {
      if (u < 700) u += 13.9 / 60;
      eigen(() => update(t, u));
      const { s, v } = stand();
      if (s < vorS - 50) runden++;
      if (t > 100) schnell = Math.max(schnell, v);
      vorS = s;
    }
    ok(runden >= 2 && schnell > 12 && schnell < 14, `Wagen steht bei 700 m: Der Zug kam in 5 Minuten ${runden}× wieder, höchstens ${f1(schnell)} m/s schnell`);
  }
  // ohne Wagen (Titelbild, Prüfansicht) wartet er im Berg, die Nase im Tunnelmund; eine Uhr, die zurückspringt, schadet nicht
  zug.userData.update(5, undefined);
  zug.userData.update(3, null);
  ok(zug.userData.stand().v === 0 && zug.children.every((g, i) => g.visible === (i === 0)) && zug.children[0].position.x - 6 > P.BAHN.tunnel, 'ohne Wagen in der Nähe steht der Zug nicht im Schattenbahnhof');
  console.log(`Hochbahn: Spitze vor dem Wagen ${zeilen.join(', ')}`);
}

// --- 4. Angler ------------------------------------------------------------------------------------------------------
{
  const [a, e] = [anglerStand(0), anglerStand(1e6)];
  ok(a.stand === 1 && a.zug === 0 && e.stand === 1 && e.zug === 0, 'Angler: vor dem Knopfdruck und lange danach ist der See nicht voll oder der Stöpsel nicht drin');
  let vor = a;
  for (let t = 0; t < 40; t += 1 / 60) {
    const q = anglerStand(t);
    ok(Math.abs(q.stand - vor.stand) < 0.02 && Math.abs(q.zug - vor.zug) < 0.04, `Angler: Sprung ${f1(t)} s nach dem Knopfdruck`);
    vor = q;
  }
  const at = -plan.items.find((it) => it.name === 'msAngler').z;
  for (const kmh of [15, 30, 50, 80, 110]) {
    const uhr = anglerUhr();
    let gedrueckt = 0;
    let tief = 1;
    let e0 = Infinity;
    // (vorher schaut niemand zu, dann drückt immer wieder jemand; wann, hängt davon ab, wie lange die Stadt schon steht)
    for (let t = 0, u = at - 900; u < at + 200; t += 1 / 60, u += kmh / 3.6 / 60) {
      const s = uhr(t, at - u);
      if (s < e0) {
        gedrueckt++;
        const voll = e0 === Infinity ? 1 : anglerStand(e0).stand;
        ok(voll > 0.995 && s < 0.05, `Angler bei ${kmh} km/h: gedrückt bei ${Math.round(at - u)} m, da ist der See erst zu ${Math.round(voll * 100)} % voll und die Uhr steht auf ${f2(s)} s`);
      }
      e0 = s;
      if (at - u < 84 && at - u > 0) tief = Math.min(tief, anglerStand(s).stand);
    }
    ok(gedrueckt >= 2, `Angler bei ${kmh} km/h: nur ${gedrueckt}× gedrückt`);
    // bis Tempo 50 läuft er leer, solange man hinfährt
    if (kmh <= 50) ok(tief < 0.05, `Angler bei ${kmh} km/h: Der See ist beim Vorbeifahren noch zu ${Math.round(tief * 100)} % voll`);
  }
  for (let t = 0, u = -100; u < LEN; t += 0.05, u += 0.7) {
    eigen(() => see.userData.update(t, u));
    const [wasser, enten, stopfen, schnur] = see.children;
    ok([wasser.scale.y, enten.position.y, stopfen.position.y, schnur.scale.y].every(Number.isFinite) && wasser.scale.y > 0 && schnur.scale.y > 0, `Anglersee: ungültige Lage bei ${Math.round(u)} m`);
  }
}

// --- 5. Mini Adam als Modellbauer -----------------------------------------------------------------------------------
{
  // seine Arme: dasselbe Netz in mehr Ringen, gleich groß und gleich gewunden, jede Ecke mit Gewichten, die 1 ergeben
  const G = buildAdamGeometry();
  const flaeche = (g) => {
    const p = g.attributes.position;
    const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
    let sum = 0;
    let volumen = 0;
    for (let t = 0; t < g.index.count; t += 3) {
      [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, g.index.getX(t + k)));
      volumen += a.dot(b.clone().cross(c)) / 6;
      sum += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
    }
    return [sum, volumen];
  };
  for (const n of ['armL', 'armR', 'armOpenL', 'armOpenR']) {
    const alt = G[n];
    const neu = feinerArm(alt);
    const [fa, va] = flaeche(alt);
    const [fn, vn] = flaeche(neu);
    ok(Math.abs(fn / fa - 1) < 1e-3 && Math.abs(vn / va - 1) < 1e-3, `${n}: feine Haut ${f2(fn / fa)} der Fläche, ${f2(vn / va)} des Rauminhalts`);
    const { skinIndex: I, skinWeight: Q } = neu.attributes;
    let schief = 0;
    for (let v = 0; v < Q.count; v++) {
      const w = [Q.getX(v), Q.getY(v), Q.getZ(v), Q.getW(v)];
      if (Math.abs(w[0] + w[1] + w[2] + w[3] - 1) > 1e-5 || w.some((x) => x < -1e-6) || Math.max(I.getX(v), I.getY(v), I.getZ(v)) > 12) schief++;
    }
    ok(!schief, `${n}: ${schief} Ecken mit falschen Gewichten`);
    ok(Object.values(neu.attributes).every((at) => at.array.every(Number.isFinite)), `${n}: ungültige Werte`);
  }
  const { adam, haus } = bauer.userData;
  const { root } = adam;
  const knochen = [];
  root.traverse((o) => o.isSkinnedMesh && / fein$/.test(o.name) && knochen.push(o.skeleton.bones.at(-1)));
  ok(knochen.length === 2, `${knochen.length} feine Arme`);
  const [halt, frei] = [new THREE.Vector3(), new THREE.Vector3()];
  const sitz = (k, v) => v.setFromMatrixPosition(k.matrixWorld);
  let fern = 0;
  let hoch = -Infinity;
  let ruhe = Infinity;
  const abstand = [];
  for (let t = 0, u = -200; u < LEN + 150; t += 1 / 30, u += 13.9 / 30) {
    eigen(() => bauer.userData.update(t, u));
    bauer.updateMatrixWorld(true);
    // die Hand am Haus (die nähere) und die, die winkt
    const [a, b] = knochen.map((k) => sitz(k, new THREE.Vector3())).sort((p, q) => p.distanceTo(haus.position) - q.distanceTo(haus.position));
    halt.copy(a);
    frei.copy(b);
    const d = halt.distanceTo(haus.position) / P.RIESE.s;
    if (t > 1) abstand.push(d);
    fern = Math.max(fern, d);
    if (t > 1) {
      hoch = Math.max(hoch, frei.y);
      ruhe = Math.min(ruhe, frei.y);
    }
    if (![a, b, haus.position].every((v) => Number.isFinite(v.x + v.y + v.z))) {
      ok(false, `Modellbauer: ungültige Lage bei ${Math.round(u)} m`);
      break;
    }
  }
  const [lo, hi] = [Math.min(...abstand), Math.max(...abstand)];
  ok(hi < 0.075 && hi - lo < 0.02, `das Haus hängt ${(lo * 100).toFixed(1)} bis ${(hi * 100).toFixed(1)} cm (in seinen Maßen) von seinem Handgelenk entfernt`);
  ok((hoch - ruhe) / P.RIESE.s > 0.25, `Modellbauer: Die freie Hand geht nur ${((hoch - ruhe) / P.RIESE.s * 100).toFixed(0)} cm (in seinen Maßen) hoch, er winkt nicht`);
  // über den Dächern: Augen höher als die höchsten Häuser davor (niedrig bis 11 m, layout.js), aber im Bild
  const kopf = new THREE.Vector3(0, 0.72, 0).applyMatrix4(root.matrixWorld);
  ok(kopf.y > 40 && kopf.y < 75, `Modellbauer: Kopf ${f1(kopf.y)} m hoch`);
  console.log(`Modellbauer: Haus ${(lo * 100).toFixed(1)} … ${(hi * 100).toFixed(1)} cm von der Hand, Kopf in ${f1(kopf.y)} m Höhe`);

  // nachts strahlt ihn seine Lampe an: warm und deutlich heller. Am Tag bleibt er, wie er ist, und der Mini Adam im Wagen
  // merkt nie etwas davon
  const kleiner = buildMiniAdam({ curved: true, seed: 7 });
  const stoff = (figur, name) => figur.root.getObjectByName(name).material.color.toArray();
  const mitLampe = (hell) => {
    sunUniforms.uLampe.value = hell;
    bauer.userData.update(200, P.RIESE.u - 100);
    return ['headMesh', 'torso', 'armL fein'].map((n) => stoff(adam, n));
  };
  const [tag, nacht] = [mitLampe(0), mitLampe(1)];
  ok(tag.flat().every((x) => x === 1), `Modellbauer: am Tag eingefärbt (${tag.flat().map(f1).join(' ')})`);
  ok(nacht.every(([r, g, b]) => r > 2 && r > g && g > b && b > 1), `Modellbauer: nachts kein warmes Licht (${nacht.flat().map(f1).join(' ')})`);
  ok(stoff(kleiner, 'headMesh').every((x) => x === 1), 'Die Lampe des Modellbauers strahlt auch den Mini Adam im Wagen an');
  sunUniforms.uLampe.value = 0;

  // --- 6. Zufall und Abräumen --------------------------------------------------------------------------------------
  ok(gezogen === 0 && wuerfe > 0, `Bau und Bewegung der Stadt ziehen ${gezogen} Zahlen aus der Zufallsfolge des Spiels`);
  let frei2 = 0;
  root.traverse((o) => {
    if (o.isSkinnedMesh && / fein$/.test(o.name)) o.skeleton.boneTexture = { dispose: () => frei2++ };
  });
  city.release(bauer);
  ok(frei2 === 2, `nach dem Abräumen ${frei2} von 2 Knochentexturen frei`);
}
Math.random = echt;

console.log(`modellbahn-test: ${checks} Prüfungen, ${fails} Fehler, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(fails ? 1 : 0);
