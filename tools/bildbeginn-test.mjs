// Prüfstand Bildbeginn (#680, 02.01.2027): Beim Fahren beginnt das Bild so weit vorn, wie neben dem Wagen Platz ist (camera/bildbeginn.js). Weit vorn
// trennt die Grafikkarte die Tiefe in der Ferne besser, und Häuser flackern nicht. Zu weit vorn fehlt am Rand ein Stück von dem, was dicht daneben ist.
// Gemessen in Chrome: Mit festem 1 m hatte die Mittelleitplanke in 332 von 333 Bildern ein Loch, und auf 32:9 waren neben einem Lkw schon 0,5 m zu viel.
// Geprüft mit der echten Lenkung, der Kamera des Cockpits und der Verfolgerdrohne, ohne Bild:
//   1. In 16:9, 21:9 und 32:9 liegt nichts zwischen Auge und Bildbeginn: kein Fahrzeug samt Spiegeln, keine Leitplanke, keine Bake. Auch nicht beim
//      Spurwechsel mit 20 Bildern je Sekunde, bei einer Berührung, im größten Bildwinkel und auf beiden Seiten (im Linksverkehr ist es die andere).
//      Der Zeuge ist ein eigener Schnitt der Pyramide vom Auge zur nahen Ebene mit der Hüllbox, nicht die Rechnung aus dem Spiel.
//   2. Zur Seite bleiben dabei 20 % Reserve.
//   3. Hinunter geht es im selben Bild, hinauf höchstens 0,5 m je Sekunde. Bei Regen und Schnee sind es nie mehr als 0,5 m.
//   4. Bei freier Fahrt ist es auf jeder Spur jeder Straße 1 m, sonst hilft es nicht gegen das Flackern.
//   5. Szenen behalten 0,25 m, der Abspann 0,5 m. Die Drohne geht nie unter 0,5 m.
//   6. main.js fragt zuletzt, wenn Kamera, Verkehr und Gegenverkehr dieses Bilds stehen.
//   node tools/bildbeginn-test.mjs [weite: der Bildbeginn bei freier Fahrt, je Format und Spur]
import { readFileSync } from 'node:fs';
import { Box3, Group, PerspectiveCamera, Triangle, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
globalThis.window ??= {};
const { masse } = await import('./lib/verkehrslabor.mjs');
const { Player } = await import('../src/game/player.js');
const { PROFILES } = await import('../src/game/trip.js');
const { CHASSIS } = await import('../src/game/chassis.js');
const { Cockpit } = await import('../src/cockpit/cockpit.js');
const { BEGINN, gleite } = await import('../src/camera/bildbeginn.js');
const { MEDIAN_X } = await import('../src/world/road.js');
const { AB_RAIL } = await import('../src/world/xxl/roadkit.js');
const { BAU_LEN, bakenBetween, bauGasse } = await import('../src/world/baustelle-plan.js');
const { BAUSTELLE } = await import('../src/game/baustelle.js');
const { Vehicle } = await import('../src/models/vehicles.js');
const { setSceneContext } = await import('../src/scenes/context.js');
const K = await import('../src/main/kameras.js');

let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 30) console.error('FEHLER: ' + text); } };
const FORMATE = { '16:9': [1920, 1080], '21:9': [2560, 1080], '32:9': [5120, 1440] };
const fenster = (f) => { [window.innerWidth, window.innerHeight] = FORMATE[f]; };
const ACHSE = new Vector3(0, 1, 0);
const QUER = new Vector3(1, 0, 0);

const camera = new PerspectiveCamera(58, 16 / 9, 0.25, 3200);
const kopf = { headOffset: { x: 0, z: 0 }, shake: 0 };
let p;
const kontext = { camera, tempoFeel: true, tesla: { root: new Group() }, cockpit: { root: new Group(), shake: 0 }, traffic: { cars: [] }, verfolger: true, stateT: 0 };
setSceneContext(kontext);
function fahrer(x, kmh, grenzen = {}) {
  p = new Player();
  p.reset({ vmax: 0, boost: 0, bremse: 0 });
  p.setLimits({ left: -1e3, right: 1e3, ...grenzen });
  Object.assign(p, { s: 8500, x, speed: kmh / 3.6 });
  kontext.game = { player: p };
  kopf.headOffset = { x: 0, z: 0 };
  K.resetKameras();
  K.chassis.reset?.();
  K.setFov(44);
  K.fahrtBeginn(0, { faehrt: false });
}
/** Ein Fahrzeug wie im Verkehr: quer ist Platz zwischen den Karosserien, seite −1 links. */
function wagen(kind, quer, seite, z, drehung = 0) {
  const m = masse(kind);
  const g = new Group();
  g.position.set(p.x + seite * (p.w / 2 + quer + m.width / 2), 0, z);
  g.rotation.y = drehung;
  return { kind, w: m.width, len: m.length, v: { group: g, height: m.height } };
}
let bilder = 0;
let t = 0;
/** Ein Bild: Blick wie main.js cockpitBlick, danach der Bildbeginn. */
function bild(dt, autos, { regen = false, drohne = false, faehrt = true } = {}) {
  bilder++;
  t += dt;
  K.chassis.update(dt, p.latAcc, p.firm, p.lonAcc);
  K.updateCarMatrix();
  K.updateLookAhead(dt, p);
  if (drohne) {
    kontext.traffic.cars = autos;
    K.placeDrone(dt, drohne);
  } else {
    Cockpit.prototype.placeCamera.call(kopf, camera, K.carMatrix, t, p.speed, K.chassis, dt, p.yaw * CHASSIS.gaze);
    camera.rotateOnWorldAxis(ACHSE, K.lookAhead.yaw * 0.5);
    camera.rotateOnAxis(QUER, K.lookAhead.pitch * 0.45);
    K.setFov(58 + K.speedFov(p.speed * 3.6, dt), undefined, K.NAH.fahrt);
  }
  const vorher = camera.near;
  K.fahrtBeginn(dt, { faehrt, platz: { links: p.limits.left - p.w / 2, rechts: p.limits.right + p.w / 2 }, wagen: [autos], regen, drohne: !!drohne });
  camera.updateMatrixWorld();
  return vorher;
}
/** Ragt die Hüllbox (halbe Breite hb, Höhe von … bis, halbe Länge hl) in die Pyramide vom Auge bis zur nahen Ebene, mal Faktor? */
function geschnitten(g, hb, von, bis, hl, mal = 1) {
  const kasten = new Box3(new Vector3(-hb, von, -hl), new Vector3(hb, bis, hl));
  const lokal = (v) => v.sub(g.position).applyAxisAngle(ACHSE, -g.rotation.y);
  const auge = camera.position.clone();
  const E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => lokal(new Vector3(x, y, -1).unproject(camera).sub(auge).multiplyScalar(mal).add(auge)));
  const o = lokal(auge.clone());
  if (kasten.containsPoint(o)) return true;
  return E.some((e, i) => kasten.intersectsTriangle(new Triangle(o, e, E[(i + 1) % 4]))) || kasten.intersectsTriangle(new Triangle(E[0], E[1], E[2])) || kasten.intersectsTriangle(new Triangle(E[0], E[2], E[3]));
}
/** Nichts zwischen Auge und Bildbeginn; die Karosserie auch mit Reserve nicht (bis herunter auf den kleinsten Wert). */
function frei(autos, wo, reserve = BEGINN.reserve) {
  for (const c of autos) {
    const g = c.v.group;
    ok(!geschnitten(g, c.w / 2, 0, c.v.height, c.len / 2), `${wo}: Der Bildbeginn ${camera.near.toFixed(3)} m schneidet ${c.kind} auf`);
    ok(!geschnitten(g, c.w / 2 + 0.125, 0.8, 1.9, c.len / 2), `${wo}: Der Bildbeginn ${camera.near.toFixed(3)} m schneidet den Spiegel von ${c.kind} ab`);
    if (camera.near > BEGINN.eng + 1e-9) ok(!geschnitten(g, c.w / 2, 0, c.v.height, c.len / 2, reserve - 1e-6), `${wo}: neben ${c.kind} bleiben bei ${camera.near.toFixed(3)} m keine 20 % Reserve`);
  }
}
/** Liegt die nahe Ebene ganz diesseits der Wand bei x (seite −1: links)? */
function wandFrei(x, seite, wo) {
  const E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new Vector3(a, b, -1).unproject(camera).x * seite);
  ok(Math.max(camera.position.x * seite, ...E) < x * seite, `${wo}: Der Bildbeginn ${camera.near.toFixed(3)} m liegt hinter der Wand bei ${x.toFixed(2)} m (bis ${(Math.max(...E) * seite).toFixed(2)} m)`);
}

// 0. Die echten Fahrzeuge: Auf Augenhöhe steht nichts weiter über die Breite hinaus, als die Rechnung annimmt
{
  const v = new Vector3();
  for (const kind of ['kombi', 'limo', 'kompakt', 'klein', 'suv', 'sport', 'transporter', 'wohnmobil', 'lkw']) {
    const { group } = new Vehicle(kind);
    group.updateMatrixWorld(true);
    let weit = 0;
    let punkte = 0;
    group.traverse((o) => {
      const P = o.isMesh && o.geometry?.attributes?.position;
      if (!P) return;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
        if (v.y > 0.6 && v.y < 2) { weit = Math.max(weit, Math.abs(v.x)); punkte++; }
      }
    });
    ok(punkte > 50, `Prüfstand: ${kind} hat nur ${punkte} Punkte auf Augenhöhe`);
    ok(weit - masse(kind).width / 2 <= BEGINN.spiegel, `${kind}: auf Augenhöhe ${(weit - masse(kind).width / 2).toFixed(3)} m breiter als seine Breite, gerechnet wird mit ${BEGINN.spiegel} m`);
  }
}

const ARTEN = ['lkw', 'transporter', 'kombi', 'klein'];
const bake = new Group();
let baken = 0;
const weite = [];
let engster = 9;
for (const f of Object.keys(FORMATE)) {
  fenster(f);
  // 1. Spurwechsel mit 20 und 60 Bildern je Sekunde, bis die Karosserien 5 cm auseinander sind oder sich berühren
  for (const hz of [20, 60]) for (const seite of [-1, 1]) for (const kind of ARTEN) for (const rest of [0.05, 0]) for (const kmh of [50, 130, 240]) {
    fahrer(1.875, kmh);
    for (let i = 0; i < hz * 3; i++) bild(1 / hz, []); // (das Tempo-Gefühl steht, der Blick ist weit)
    const c = wagen(kind, 1.9, seite, -1 + 2 * seite);
    const grenze = p.x + seite * (1.9 - rest);
    let nah = 9;
    for (let i = 1; i <= hz * 2.5; i++) {
      p.update(1 / hz, { steer: seite, lane: 0, throttle: 0, brake: 0, brakeKey: false }, { wet: 0 });
      if ((p.x - grenze) * seite > 0) p.x = grenze;
      c.v.group.rotation.y = 0.04 * Math.sin(i / hz);
      const wo = `${f}, ${hz} Bilder/s, ${kmh} km/h, ${seite < 0 ? 'links' : 'rechts'}, Bild ${i}`;
      // (die Drehung schiebt eine Ecke des Wagens noch näher: Was schon in Mini Adams Wagen steckt, zählt nicht)
      if (Math.abs(c.v.group.rotation.y) > 0.02 && rest === 0) c.v.group.rotation.y = 0;
      bild(1 / hz, [c]);
      frei([c], wo);
      nah = Math.min(nah, camera.near);
    }
    engster = Math.min(engster, nah);
    ok(Math.abs(p.x - grenze) < 1e-9, `Prüfstand: ${f}, ${kind}: Der Wagen kommt nicht an (${(Math.abs(p.x - grenze)).toFixed(2)} m fehlen)`);
  }
  // Ein Wagen kommt von vorn oder hinten vorbei: Er steht von einem Bild zum nächsten daneben
  for (const seite of [-1, 1]) for (const kind of ARTEN) for (const v of [-60, -12, 12]) {
    fahrer(1.875, 130);
    for (let i = 0; i < 80; i++) bild(0.05, []);
    ok(seite || camera.near === BEGINN.frei, 'Prüfstand');
    const c = wagen(kind, 0.1, seite, v < 0 ? 45 : -45);
    for (let i = 0; i < 150 && Math.abs(c.v.group.position.z) < 46; i++) {
      c.v.group.position.z += v * 0.05;
      bild(0.05, [c]);
      frei([c], `${f}, ${kind} zieht mit ${v} m/s ${seite < 0 ? 'links' : 'rechts'} vorbei, z ${c.v.group.position.z.toFixed(1)}`);
    }
  }
  // Die Ränder der Straßen: Der Wagen lehnt an der Grenze. Die Planken der Autobahn stehen dort, wo road.js sie zeichnet
  for (const [name, P] of Object.entries(PROFILES)) for (const seite of [-1, 1]) for (const kmh of [60, 240]) {
    fahrer(seite < 0 ? P.xmin + 1 : P.xmax - 1, kmh, { left: P.xmin, right: P.xmax });
    for (let i = 0; i < 60; i++) {
      p.update(0.05, { steer: i < 45 ? seite : -seite, lane: 0, throttle: 0, brake: 0, brakeKey: false }, { wet: 0 });
      bild(0.05, []);
      const wo = `${f}, ${name}, ${kmh} km/h, am ${seite < 0 ? 'linken' : 'rechten'} Rand, Bild ${i}`;
      wandFrei(seite < 0 ? P.xmin - p.w / 2 : P.xmax + p.w / 2, seite, wo);
      if (name === 'ab') wandFrei(seite < 0 ? MEDIAN_X + 0.16 : AB_RAIL, seite, wo + ', Planke');
    }
  }
  // Die Baken der Baustelle: Kein Leitgerät (Bake, Kegel, Fass) ragt über den Rand der Gasse, dort beginnt hier ihre Hüllbox
  for (const seite of [-1, 1]) {
    fahrer(5.6, 80);
    for (let u = 60; u < BAU_LEN - 30; u += 80 / 3.6 / 20) {
      const g = bauGasse(u);
      const halb = p.w / 2 + BAUSTELLE.pad;
      p.setLimits({ left: g.left + halb, right: g.right - halb });
      p.x = seite < 0 ? p.limits.left : p.limits.right;
      bild(0.05, []);
      for (const b of bakenBetween(u - 2, u + 2)) {
        const rand = bauGasse(b.u);
        bake.position.set((b.side < 0 ? rand.left : rand.right) + b.side * 0.3, 0, u - b.u);
        baken++;
        ok(!geschnitten(bake, 0.3, 0, 1.3, 0.3), `${f}, Baustelle bei ${u.toFixed(0)} m: Der Bildbeginn ${camera.near.toFixed(3)} m schneidet eine Bake ${b.side < 0 ? 'links' : 'rechts'}`);
      }
    }
  }
  // 4. Freie Fahrt: auf jeder eigenen Spur volle Weite, auch neben besetzten Nachbarspuren der Autobahn
  for (const [name, P] of Object.entries(PROFILES)) for (const L of P.lanes) {
    if (L.dir < 0) continue;
    fahrer(L.x, Math.min(130, P.limit || 130), { left: P.xmin, right: P.xmax });
    const autos = name === 'ab' ? [1, -1].flatMap((s) => [wagen('lkw', 3.75 - p.w / 2 - 2.55 / 2, s, -3), wagen('kombi', 3.75 - p.w / 2 - 1.95 / 2, s, 12)]) : [];
    for (let i = 0; i < 60; i++) bild(0.05, autos);
    // (auf 32:9 reicht das Bild bei 1 m schon 2 m weit zur Seite, und links auf der Verbindungsrampe ist die Planke nah)
    const nah = name === 'verbindung' && L.x < 7;
    const soll = { '16:9': BEGINN.frei, '21:9': nah ? 0.85 : BEGINN.frei, '32:9': nah ? 0.55 : 0.7 }[f];
    weite.push(`${f} ${name} ${L.x}: ${camera.near.toFixed(2)}`);
    ok(camera.near >= soll, `${f}, ${name}, Spur bei ${L.x}: freie Fahrt beginnt erst bei ${camera.near.toFixed(3)} statt ${soll} m`);
  }
}
ok(baken > 500, `Prüfstand: nur ${baken} Baken neben dem Wagen`);
ok(engster < 0.25 && engster > BEGINN.eng, `Der engste Bildbeginn ist ${engster.toFixed(3)} m: Der Grenzfall (32:9, Anschlag) ist nicht dabei oder läuft in die Untergrenze`);

// 3. Hinunter sofort, hinauf langsam, im Regen höchstens 0,5 m
fenster('16:9');
fahrer(1.875, 130);
{
  let alt = camera.near;
  for (let i = 0; i < 40; i++) {
    bild(0.05, []);
    ok(camera.near - alt <= BEGINN.hoch * 0.05 + 1e-9 || i === 0, `Hinauf um ${(camera.near - alt).toFixed(3)} m in einem Bild`);
    alt = camera.near;
  }
  ok(camera.near === BEGINN.frei, `Nach zwei Sekunden freier Fahrt beginnt das Bild bei ${camera.near.toFixed(3)} m`);
  const c = wagen('lkw', 0.05, -1, 0);
  bild(0.05, [c]);
  ok(camera.near < 0.5, `Im ersten Bild neben dem Lkw noch ${camera.near.toFixed(3)} m`);
  c.v.group.visible = false;
  for (let i = 0; i < 40; i++) bild(0.05, [c]);
  ok(camera.near === BEGINN.frei, 'Ein unsichtbarer Wagen zählt mit');
  bild(0.05, [], { regen: true });
  ok(camera.near === BEGINN.nass, `Im ersten Bild des Regens ${camera.near.toFixed(3)} m`);
  for (let i = 0; i < 40; i++) bild(0.05, [], { regen: true });
  ok(camera.near === BEGINN.nass, `Im Regen ${camera.near.toFixed(3)} m`);
  ok(gleite(0.4, 0.3, 0) === 0.3 && gleite(0.4, 1, 0) === 0.4, 'In der Pause gleitet der Bildbeginn weiter');
  ok(BEGINN.hoch === 0.5 && BEGINN.reserve === 1.2 && BEGINN.nass === 0.5 && BEGINN.frei === 1, 'Die Vorgaben aus #680 stehen anders im Code');
}

// 5. Szenen, Abspann, Drohne
{
  for (let i = 0; i < 40; i++) bild(0.05, []);
  K.setFov(44);
  K.fahrtBeginn(0.05, { faehrt: true });
  ok(camera.near === K.NAH.szene, `In einer Szene beginnt das Bild bei ${camera.near} m`);
  bild(0.05, []);
  ok(camera.near < 0.3, `Im ersten Bild nach einer Szene schon ${camera.near.toFixed(3)} m`);
  // Beim Wechsel aus der Szene oder aus dem engen Cockpit gilt die Grenze der Drohne sofort (Gegenprüfung von Codex, 2.1.2027: 29 und 31 Bilder darunter)
  K.setFov(44);
  K.fahrtBeginn(0.05, { faehrt: true });
  let tief = Infinity;
  for (let i = 0; i < 40; i++) { bild(0.05, [], { drohne: 'follow' }); tief = Math.min(tief, camera.near); }
  ok(tief >= BEGINN.drohne, `Aus der Szene in die Drohne: Bildbeginn ${tief.toFixed(3)} m`);
  for (const form of ['16:9', '21:9', '32:9']) for (const hz of [20, 60, 120]) for (const regen of [false, true]) {
    fenster(form);
    fahrer(1.875, 130);
    for (let i = 0; i < 2 * hz; i++) bild(1 / hz, [], { regen });
    bild(1 / hz, [wagen('lkw', 0.05, -1, 0)], { regen });
    const eng = camera.near;
    tief = Infinity;
    for (let i = 0; i < hz; i++) { bild(1 / hz, [], { regen, drohne: 'follow' }); tief = Math.min(tief, camera.near); }
    ok(eng < BEGINN.drohne && tief >= BEGINN.drohne, `${form} mit ${hz} Bildern${regen ? ' im Regen' : ''}, vom Cockpit neben dem Lkw (${eng.toFixed(3)} m) in die Drohne: Bildbeginn ${tief.toFixed(3)} m`);
  }
  fenster('16:9');
  fahrer(0, 130);
  for (let i = 0; i < 60; i++) bild(0.05, [], { drohne: 'follow' });
  ok(camera.near === BEGINN.frei, `In der Drohne beginnt das Bild bei freier Fahrt bei ${camera.near.toFixed(3)} m`);
  const c = wagen('lkw', -1.8, 1, 9 + 8.25);
  for (let i = 0; i < 40; i++) {
    bild(0.05, [c], { drohne: 'follow' });
    ok(camera.near >= BEGINN.drohne && !geschnitten(c.v.group, c.w / 2, 0, c.v.height, c.len / 2), `Drohne über dem Lkw: Bildbeginn ${camera.near.toFixed(3)} m`);
  }
  ok(camera.near < BEGINN.frei, 'Prüfstand: Der Lkw steht der Drohne nicht im Weg');
  ok(gleite(1, 0.2, 0.05, { drohne: true }) === 0.5 && gleite(1, 0.2, 0.05) === 0.2, 'Die Drohne geht unter 0,5 m');
  K.createOrbit({ cars: [], querIn: (a) => a.x });
  try {
    K.drone.init = false;
    K.placeDrone(0.05, 'orbit');
    K.fahrtBeginn(0.05, { faehrt: false });
    ok(camera.near === K.NAH.fahrt, `Im Abspann beginnt das Bild bei ${camera.near.toFixed(3)} m`);
  } catch (e) {
    ok(false, 'Abspann: ' + e.message);
  }
}

// 6. main.js
{
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const wo = (s) => { const i = main.indexOf(s); ok(i > 0 && main.indexOf(s, i + 1) < 0, `main.js: „${s}“ steht nicht genau einmal da`); return i; };
  const ruf = wo('  fahrtBeginn(');
  ok(wo('    xxlStep(p, w, dt, flocken);') < ruf && ruf < wo('if (render) renderFrame('), 'main.js: fahrtBeginn kommt nicht zwischen der Welt und dem Bild');
  ok(/fahrtBeginn\(paused \? 0 : dt, \{ faehrt: state === 'drive', platz, wagen: nachbarn, regen: w > 0, drohne: !cockpitOn \}\);/.test(main), 'main.js: fahrtBeginn bekommt etwas anderes');
  for (const liste of ['traffic.cars', 'traffic.oncoming', 'gegen.cars']) ok(main.includes(`= ${liste};`), `main.js: ${liste} zählt nicht zu den Nachbarn`);
}

if (process.argv.includes('weite')) console.log(weite.join('\n'));
console.log(`Bildbeginn: ${bilder} Bilder, ${geprueft} Prüfungen, engster Beginn ${engster.toFixed(3)} m, ${fehler} Fehler`);
if (fehler) process.exit(1);
