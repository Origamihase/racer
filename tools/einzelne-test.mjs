// Walte und der Hausmeister der Großfamilie: Eine Szene stellt sie, nicht der Ort, deshalb zeichnet das Spiel sie für sich
// (src/world/kit/leben.js einzelnerRaten). Als alle anderen aus Plüsch waren, standen die beiden noch als kantige Puppen mit
// steifen Armen da (Michael, 23.12.2026: „Menschliche und tierische NPCs sollen mehr nach Plüsch aussehen“).
//   node tools/einzelne-test.mjs   (Teil von npm test)
//
// Geprüft wird
//  1. sie sind aus demselben Stoff wie die Leute im Ort: dasselbe Material, dieselben Attribute, dieselben Formen in denselben
//     Abständen. Immer ist genau eine zu sehen, und wer genau an der Grenze steht, bei dem flattert sie nicht;
//  2. niemand ist durchsichtig: Rundum sieht man in keine offene Stelle, in jeder Form und Haltung;
//  3. Walte steht dort, wo der Plan ihn hinstellt, schaut zum Brunnen und hält das Handy vors Gesicht. Zu sehen ist er erst, wenn
//     BrunnenTV ihn zeigt, und nur dann rechnet er;
//  4. der Hausmeister steht auf dem Boden. Schimpft er, schüttelt er eine Faust über dem Kopf, zeigt mit der anderen Hand auf den
//     Wagen und hüpft; winkt er, ist die Hand neben dem Kopf; sonst hängen beide. Er geht weich von einem ins andere über und
//     schaut immer zum Wagen. Aus seiner Hülle ragt dabei nichts, sonst verschwände er am Bildrand;
//  5. der Bau zieht keine Zahl aus dem Zufall des Spiels und läuft in Teilen (raten.js), und je Bild entsteht kein neues Feld;
//  6. verlässt der Wagen den Ort, gibt der Baukasten alle ihre Netze wieder frei.
import { installDom } from './lib/fakedom.mjs';

installDom();

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { NETZE, einzelnerRaten } = await import('../src/world/kit/leben.js');
const { WALTE, HAUSMEISTER, filmt } = await import('../src/world/kit/people.js');
const { FACH, GELENK, figurNetz, koerper } = await import('../src/world/kit/figur.js');
const HA = await import('../src/world/kit/haltung.js');
const { buildLaFamila, laFamilaOf } = await import('../src/world/xxl/lafamila.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { amStueck } = await import('../src/util.js');
const { blick } = await import('./lib/ebenen.mjs');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};
const cm = (m) => (m * 100).toFixed(1).replace('.', ',') + ' cm';

const city = createCityKit(W);
const { core } = city;
const netze = (gruppe) => gruppe.children.filter((m) => m.name.startsWith('Menschen'));
const zuSehen = (gruppe) => netze(gruppe).filter((m) => m.visible);
/** Die Dreiecke des sichtbaren Netzes, wie sie gezeichnet werden. */
function dreiecke(gruppe) {
  const g = zuSehen(gruppe)[0].geometry;
  const [P, I] = [g.attributes.position.array, g.index.array];
  const out = [];
  for (let i = 0; i < I.length; i += 3) {
    const p = [0, 1, 2].map((k) => [...P.subarray(I[i + k] * 3, I[i + k] * 3 + 3)]);
    const [a, b] = [1, 2].map((k) => p[k].map((v, j) => v - p[0][j]));
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...n);
    if (l > 1e-12) out.push({ p, n: n.map((v) => v / l), c: new Array(9).fill(0.5), g: 0 });
  }
  return out;
}
/** Die Ecken des sichtbaren Netzes, die an einem der Gelenke (figur.js GELENK) hängen, auf Wunsch nur aus dem Farbfach fach. */
function orte(gruppe, look, gelenke, fach = -1) {
  const mesh = zuSehen(gruppe)[0];
  const P = mesh.geometry.attributes.position.array;
  const out = [];
  let v = 0;
  for (const t of figurNetz(look, NETZE.find((T) => T.name === mesh.name).lod).teile) {
    for (const [g, von, bis] of t.zuege) if (gelenke.includes(g)) for (let e = von; e < bis; e++) if (fach < 0 || t.f[e] === fach) out.push([0, 1, 2].map((k) => P[(v + e) * 3 + k]));
    v += t.n;
  }
  return out;
}
const [LINKS, RECHTS, FUESSE] = [[GELENK.uaL], [GELENK.uaR], [GELENK.fuL, GELENK.fuR]];
const mitte = (E) => [0, 1, 2].map((k) => E.reduce((s, p) => s + p[k], 0) / E.length);
/** Mitte der Hand: Sie ist am Unterarm alles, was nicht im Ärmel steckt. */
const hand = (gruppe, look, seite) => mitte(orte(gruppe, look, seite, FACH.haut));
const tiefst = (E) => E.reduce((m, p) => Math.min(m, p[1]), 9);

// --- 1. Derselbe Stoff, dieselben Formen ------------------------------------------------------------------------------
const FULDA = places.find((p) => p.name === 'Fulda');
const len = townLen(FULDA.pop);
const plan = city.planTown(FULDA, { len, goal: Math.round(len * 0.6) });
const ort = city.buildTown(plan, { grad: 12 });
const alle = new Map();
ort.leben.traverse((m) => m.isMesh && m.name.startsWith('Menschen') && alle.set(m.name, m));
ok(alle.size >= 4, `im Ort gibt es nur ${alle.size} Netze für Menschen`);
const beschreibe = (m) => Object.entries(m.geometry.attributes).map(([k, a]) => `${k} ${a.itemSize} ${a.array.constructor.name} ${a.normalized}`).sort().join(', ');
for (const [wer, look, haltung] of [['Walte', WALTE, filmt], ['der Hausmeister', HAUSMEISTER, (h, t) => HA.stehen(h, t, 1, { neugier: 0 })]]) {
  const gruppe = amStueck(einzelnerRaten(core, look));
  const h = HA.neueHaltung();
  const vorn = NETZE.filter((T) => !T.hinten);
  ok(netze(gruppe).length >= 3, `${wer} hat nur ${netze(gruppe).length} Formen`);
  for (const m of netze(gruppe)) {
    const da = alle.get(m.name);
    ok(da && m.material === da.material && m.material === core.pluesch, `${wer}, „${m.name}“: ein anderes Material als die Leute im Ort`);
    ok(da && beschreibe(m) === beschreibe(da), `${wer}, „${m.name}“: andere Attribute (${beschreibe(m)})`);
    ok(da && m.castShadow === da.castShadow && m.receiveShadow, `${wer}, „${m.name}“: ein anderer Schatten`);
  }
  // näher kommen und wieder weggehen, in Schritten von 10 cm: Form und Grenze wie im Ort (NETZE bis und bleibt)
  let sieht = null;
  let wechsel = 0;
  for (const d of [...Array.from({ length: 900 }, (_, i) => 90 - i / 10), ...Array.from({ length: 900 }, (_, i) => i / 10)]) {
    gruppe.userData.zeige(haltung(h, 1.3), d);
    const da = zuSehen(gruppe);
    const soll = vorn.find((T) => d < T.bis * (T.name === sieht ? T.bleibt : 1));
    ok(da.length === 1 && da[0].name === soll.name, `${wer} in ${d.toFixed(1)} m: zu sehen ${da.map((m) => m.name).join(', ') || 'nichts'} statt „${soll.name}“`);
    if (da[0].name !== sieht) wechsel++;
    sieht = da[0].name;
  }
  ok(wechsel === 7, `${wer}: ${wechsel - 1} Wechsel der Form auf dem Weg heran und wieder weg, erwartet 6`);
  for (const T of vorn.slice(0, 3)) {
    for (const x of [-0.05, 0.05, -0.05, 0.05]) gruppe.userData.zeige(haltung(h, 1.3), T.bis + x);
    const name = zuSehen(gruppe)[0].name;
    for (const x of [-0.05, 0.05, -0.05, 0.05]) {
      gruppe.userData.zeige(haltung(h, 1.3), T.bis + x);
      ok(zuSehen(gruppe)[0].name === name, `${wer}: An der Grenze bei ${T.bis} m flattert die Form`);
    }
  }
}

// --- 2. und 4. Der Hausmeister ----------------------------------------------------------------------------------------
const sek = { kind: 'stadt', place: places.find((p) => p.key === 'Gifhorn').i, s0: 0 };
sek.s1 = townLen(places[sek.place].pop);
sek.spotS = sek.s1 * 0.6;
const wurf = Math.random;
let gezogen = 0;
Math.random = () => (gezogen++, wurf());
const lage = laFamilaOf(sek);
const F = buildLaFamila(city, lage);
ok(gezogen === 0, `Die Großfamilie zieht beim Bau ${gezogen} Zahlen aus Math.random`);
Math.random = wurf;
const mann = F.group.children.find((c) => c.name.startsWith('Hausmeister'));
const K = koerper(HAUSMEISTER);
const kinn = K.yN;
const scheitel = K.H;
/** Der Hausmeister ein paar Sekunden lang in einer Haltung, vom Wagen aus m vor ihm: fn(t) je Bild. */
let zeit = 10;
function spiele(name, m, dauer, fn) {
  F.hausmeister(name);
  for (const bis = zeit + dauer; zeit < bis; zeit += 1 / 60) {
    F.update(zeit, lage.u - m);
    fn(zeit - (bis - dauer));
  }
}
F.update(zeit, lage.u - 4);
const mitteHand = (g) => hand(mann, HAUSMEISTER, g);
let weitest = 0;
let sprung = 0;
let sprungBei = '';
let vorher = null;
/** In jedem Bild: Nichts ragt aus der Hülle, und keine Ecke springt. */
const jedesBild = (was) => {
  const mesh = zuSehen(mann)[0];
  const P = mesh.geometry.attributes.position.array;
  const { boundingBox: B, boundingSphere: S } = mesh.geometry;
  let raus = 0;
  for (let e = 0; e < P.length; e += 3) {
    if (P[e] < B.min.x || P[e] > B.max.x || P[e + 1] < B.min.y - 0.05 || P[e + 1] > B.max.y || P[e + 2] < B.min.z || P[e + 2] > B.max.z) raus++;
    if (Math.hypot(P[e] - S.center.x, P[e + 1] - S.center.y, P[e + 2] - S.center.z) > S.radius) raus++;
  }
  ok(raus === 0, `${was}: ${raus} Ecken ragen aus der Hülle`);
  if (vorher?.name === mesh.name) {
    for (let e = 0; e < P.length; e += 3) {
      const d = Math.hypot(P[e] - vorher.P[e], P[e + 1] - vorher.P[e + 1], P[e + 2] - vorher.P[e + 2]);
      if (d > sprung) [sprung, sprungBei] = [d, was];
    }
  }
  vorher = { name: mesh.name, P: P.slice() };
};
for (const [m, form] of [[4, 'Menschen ganz nah'], [20, 'Menschen nah']]) {
  vorher = null;
  // Er steht nur da: Füße am Boden, beide Hände unten
  spiele('ruhe', m, 2, (t) => {
    jedesBild(`${m} m, steht`);
    if (t < 1) return;
    ok(zuSehen(mann)[0].name === form, `${m} m: „${zuSehen(mann)[0].name}“ statt „${form}“`);
    const y = tiefst(orte(mann, HAUSMEISTER, FUESSE));
    ok(Math.abs(y) < 0.022, `${m} m, steht: Die Sohlen sind ${cm(y)} über dem Boden`);
    for (const g of [LINKS, RECHTS]) ok(mitteHand(g)[1] < K.hipY + 0.05, `${m} m, steht: Eine Hand ist ${cm(mitteHand(g)[1])} hoch`);
  });
  // Er schimpft
  const [faust, zeigt, sohle] = [[], [], []];
  spiele('wild', m, 3, (t) => {
    jedesBild(`${m} m, schimpft`);
    if (t < 1) return;
    faust.push(mitteHand(LINKS));
    zeigt.push(mitteHand(RECHTS));
    sohle.push(tiefst(orte(mann, HAUSMEISTER, FUESSE)));
    ok(sohle.at(-1) > -0.022, `${m} m, schimpft: Die Sohlen sind ${cm(sohle.at(-1))} über dem Boden`);
  });
  const spanne = (L, k) => Math.max(...L.map((p) => p[k])) - Math.min(...L.map((p) => p[k]));
  ok(Math.max(...faust.map((p) => p[1])) > scheitel, `${m} m, schimpft: Die Faust kommt nur bis ${cm(Math.max(...faust.map((p) => p[1])))}, sein Scheitel ist ${cm(scheitel)} hoch`);
  ok(spanne(faust, 0) > 0.2, `${m} m, schimpft: Die Faust geht nur ${cm(spanne(faust, 0))} hin und her`);
  ok(zeigt.every((p) => p[2] > 0.45 && Math.abs(p[1] - K.yS) < 0.25 && Math.abs(p[0] + K.schulterX) < 0.12), `${m} m, schimpft: Die andere Hand zeigt nicht auf den Wagen (${zeigt[0].map((v) => v.toFixed(2))})`);
  ok(Math.max(...sohle) > 0.05 && Math.max(...sohle) < 0.1 && Math.min(...sohle) < 0.02, `${m} m, schimpft: Er hüpft von ${cm(Math.min(...sohle))} bis ${cm(Math.max(...sohle))}`);
  weitest = Math.max(weitest, ...faust.map((p) => p[1]));
  // Er winkt: die Hand oben neben dem Kopf, die andere hängt, die Füße am Boden
  const winkt = [];
  spiele('nett', m, 2.5, (t) => {
    jedesBild(`${m} m, winkt`);
    if (t < 1) return;
    winkt.push(mitteHand(LINKS));
    const y = tiefst(orte(mann, HAUSMEISTER, FUESSE));
    ok(Math.abs(y) < 0.022, `${m} m, winkt: Die Sohlen sind ${cm(y)} über dem Boden`);
    ok(mitteHand(RECHTS)[1] < K.hipY + 0.05, `${m} m, winkt: Auch die andere Hand ist oben`);
  });
  ok(winkt.every((p) => p[1] > kinn && Math.abs(p[0]) > K.hr * 0.9), `${m} m, winkt: Die Hand ist nicht neben dem Kopf (${winkt[0].map((v) => v.toFixed(2))})`);
  ok(spanne(winkt, 0) > 0.05, `${m} m, winkt: Die Hand bewegt sich nur ${cm(spanne(winkt, 0))}`);
  // … und rundum ist er in jeder Haltung zu
  for (const name of ['ruhe', 'wild', 'nett']) {
    spiele(name, m, 0.8, () => {});
    const tris = dreiecke(mann);
    for (let k = 0; k < 8; k++) for (const y of [1.1, 2.4]) {
      const a = (Math.PI * (k * 45 + 3)) / 180;
      const v = blick(tris, [Math.sin(a) * 3.5, y, Math.cos(a) * 3.5], [0, 0.95, 0], 36, 200);
      ok(v.kern / v.flaeche < 0.008, `${m} m, ${name}: aus ${k * 45}° zu ${((100 * v.kern) / v.flaeche).toFixed(1)} % durchsichtig bei ${v.wokern}`);
    }
  }
}
ok(sprung < 0.12, `${sprungBei}: Eine Ecke springt von einem Bild zum nächsten ${cm(sprung)}`);
// Er schaut zum Wagen, von wo er auch kommt, und dreht sich weich
for (const m of [40, 12, 4, 0.5, -8]) {
  spiele('ruhe', m, 2.5, () => {});
  const [dx, dz] = [STREET.lane - lage.x, m];
  const weg = Math.atan2(dx, dz) - mann.rotation.y;
  ok(Math.abs(Math.atan2(Math.sin(weg), Math.cos(weg))) < 0.02, `der Wagen ist ${m} m vor ihm: Er schaut ${((Math.atan2(Math.sin(weg), Math.cos(weg)) * 180) / Math.PI).toFixed(0)}° daneben`);
}

// --- 2. und 3. Walte --------------------------------------------------------------------------------------------------
{
  const it = plan.items.find((q) => q.name === 'walte');
  const w = ort.walte;
  ok(w && w.name === 'Walte' && !w.visible, 'Walte ist zu sehen, ohne dass BrunnenTV ihn zeigt');
  ok(Math.hypot(w.position.x - it.x, w.position.y - it.y, w.position.z - it.z) < 1e-6 && Math.abs(w.rotation.y - it.ry) < 1e-6, 'Walte steht nicht, wo der Plan ihn hinstellt');
  const figur = w.children[0];
  const version = () => netze(figur).reduce((s, m) => s + m.geometry.attributes.position.version, 0);
  const auge = { x: w.position.x + 8, u: -w.position.z - 6, rx: -8, ru: 6 };
  const v0 = version();
  for (let t = 0; t < 1; t += 0.1) ort.update(t, plan.goal, auge);
  ok(version() === v0, 'Walte rechnet, obwohl ihn niemand sieht');
  w.visible = true;
  const [felder, kopf] = [netze(figur).map((m) => m.geometry.attributes.position.array), koerper(WALTE)];
  for (let t = 1; t < 4; t += 0.05) {
    ort.update(t, plan.goal, auge);
    ok(version() > v0, 'Walte steht starr da');
    ok(zuSehen(figur).length === 1 && zuSehen(figur)[0].name === 'Menschen ganz nah', `Walte in 10 m: „${zuSehen(figur).map((m) => m.name)}“`);
    const y = tiefst(orte(figur, WALTE, FUESSE));
    ok(Math.abs(y) < 0.022, `Walte: Die Sohlen sind ${cm(y)} über dem Boden`);
    const handy = mitte(orte(figur, WALTE, [GELENK.telefon]));
    ok(handy[2] > kopf.hr && handy[2] < 0.75 && Math.abs(handy[0]) < 0.25 && handy[1] > kopf.yN - 0.1 && handy[1] < kopf.H, `Walte hält das Handy nicht vors Gesicht (${handy.map((v) => v.toFixed(2))})`);
  }
  ok(netze(figur).every((m, i) => m.geometry.attributes.position.array === felder[i]), 'je Bild entsteht ein neues Feld');
  for (const d of [5, 20, 45]) {
    figur.userData.zeige(filmt(HA.neueHaltung(), 1.3), d);
    const tris = dreiecke(figur);
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI * (k * 45 + 3)) / 180;
      const v = blick(tris, [Math.sin(a) * 3.5, 1.4, Math.cos(a) * 3.5], [0, 0.95, 0], 36, 200);
      ok(v.kern / v.flaeche < 0.012, `Walte (${zuSehen(figur)[0].name}): aus ${k * 45}° zu ${((100 * v.kern) / v.flaeche).toFixed(1)} % durchsichtig bei ${v.wokern}`);
    }
  }
}

// --- 5. In Teilen -----------------------------------------------------------------------------------------------------
{
  let teile = 0;
  for (const it = einzelnerRaten(core, { ...HAUSMEISTER, s: 1.0801 }); !it.next().done; ) teile++;
  ok(teile >= 4, `der Bau läuft nur in ${teile} Teilen`);
}

// --- 6. Der Ort ist vorbei --------------------------------------------------------------------------------------------
{
  const da = [];
  const frei = new Set();
  for (const [wer, gruppe] of [['Walte', ort.walte], ['der Hausmeister', mann]]) {
    gruppe.traverse((m) => {
      if (!m.isMesh) return;
      da.push([wer, m]);
      m.geometry.addEventListener('dispose', () => frei.add(m));
    });
  }
  city.release(ort);
  city.release(F.group);
  ok(da.length >= 8, `nur ${da.length} Netze für zwei Menschen`);
  for (const [wer, m] of da) ok(frei.has(m), `${wer}, „${m.name}“: Der Ort ist vorbei, das Netz liegt noch auf der Grafikkarte`);
}

console.log(`Einzelne: Walte und der Hausmeister in ${NETZE.filter((T) => !T.hinten).length - 1} Formen, die Faust kommt bis ${cm(weitest)} (Scheitel ${cm(scheitel)}), je Bild bewegt sich keine Ecke mehr als ${cm(sprung)}`);
if (fails) {
  console.error(`einzelne-test: ${fails} Fehler von ${checks} Prüfungen`);
  process.exit(1);
}
console.log(`einzelne-test: ${checks} Prüfungen bestanden`);
