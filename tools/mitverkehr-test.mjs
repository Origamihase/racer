// Prüfstand „Mitverkehr“: Wer am Ende einer Autobahn mit Mini Adam hinausfährt, fährt auf unserer Straße weiter
// (world/traffic.js weg, world/xxl/mitverkehr.js, main/fahrt.js).
//
// Der Eigentümer, 24.12.2026, nach einer Testfahrt: „Wenn die Autobahn endet und der Verkehr auf die Landstraße kommt,
// verschwinden die anderen Autos vor einem plötzlich.“ Dazu zwei Bilder vom Ende der A7 bei Füssen: Im ersten fährt ein
// Wagen voraus, im zweiten nicht mehr („und weg war er“). Nachgestellt am alten Stand: 450 m hinter der letzten Ausfahrt
// verschwindet die Autobahn im Wald (trip.js J.hide), und mit ihr räumte xxlStep in einem Bild alle zehn Wagen ab, die
// gerade vor und hinter ihm fuhren, den nächsten 35 m voraus. Und solange er selbst noch auf der Autobahn war, nahm der
// Verkehr jeden Wagen 160 m hinter der Ausfahrt weg.
//
// Gefahren wird mit der ganzen Welt ohne Grafik (tools/lib/xxlwelt.mjs) und dem echten xxlStep (main/fahrt.js). Jede
// Lage ist gebaut statt gesucht (tools/PRUEFEN.md, „Zufall“): Die Autobahn, die endet, ist leer bis auf die Wagen, die
// der Prüfstand hinstellt, und kein Nachschub kommt dazu. Was für Fahrer darin sitzen, würfelt der Keim.
//   node tools/mitverkehr-test.mjs
import { makeWorld, THREE, G } from './lib/xxlwelt.mjs';

const { zufallKeim } = await import('../src/zufall.js');
const { setSceneContext } = await import('../src/scenes/context.js');
const { xxlStart, xxlStep } = await import('../src/main/fahrt.js');
const { stopRun } = await import('../src/scenes/stop.js');
const { MUSTER, Verkehrsmuster } = await import('../src/game/muster.js');
const { CenterScreen } = await import('../src/cockpit/screen.js');
const { StreamPart } = await import('../src/game/parts/stream.js');
const { Traffic, WEG } = await import('../src/world/traffic.js');
const { UNSERE, UnsereStrasse } = await import('../src/world/xxl/mitverkehr.js');
const { AB_RAIL } = await import('../src/world/xxl/roadkit.js');
const { autoTarget } = await import('../src/world/xxl/world.js');
const { J, PROFILES } = await import('../src/game/trip.js');
const { squareOf } = await import('../src/world/xxl/plan.js');
const { schrankeOf } = await import('../src/world/xxl/schranke.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { ROAD } = await import('../src/textures.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
};
const f1 = (v, k = 1) => v.toFixed(k).replace('.', ',');
const KMH = 1 / 3.6;
const DT = 1 / 30;
const ORT = (name) => G.places.findIndex((p) => p.name === name);

// --- die Fahrt -------------------------------------------------------------------------------------------------------
const W = makeWorld({ traffic: false, gegen: false });

{
  // Der lange Lkw macht kurz vor dem Brunnen Platz. Dort rückt auch die Spur nach rechts.
  // Es müssen beim Einscheren die vordere und beim Zurücklenken die hintere Ecke auf der Straße bleiben.
  const sec = { kind: 'stadt', place: ORT('Wolfsburg'), spotS: 200 };
  const q = squareOf(sec);
  const tr = new Traffic(W.scene, null);
  tr.strasse = new UnsereStrasse();
  tr.strasse.abschnitt = () => sec;
  for (const hz of [30, 120]) for (const dauer of WEG.platz.dauer) {
    const weg = 40 * KMH / hz;
    const c = { s: q.s - 125, w: 2.55, len: 16.5, quer: 0, x: J.L0, platzBis: dauer };
    let aussen = 0, rechts = 0, innen = Infinity, frei = 0;
    for (tr.t = 0; c.s < q.s + 90; tr.t += 1 / hz) {
      c.s += weg;
      tr.lenken(c, weg);
      const winkel = Math.atan(c.steig);
      const breit = c.w / 2 * Math.cos(winkel) + c.len / 2 * Math.abs(Math.sin(winkel));
      aussen = Math.max(aussen, c.x + breit);
      rechts = Math.max(rechts, c.x + c.w / 2);
      if (Math.abs(c.s - q.s) <= q.r + c.len / 2) innen = Math.min(innen, c.x - breit - q.x - q.r);
      frei = Math.max(frei, c.quer);
    }
    ok(rechts <= WEG.platz.rand + 1e-6 && aussen < STREET.curbR && innen > 0 && frei > 0.4 && c.quer < 0.1,
      `Megafon am Brunnen bei ${hz} Hz, ${dauer} s: rechte Seite ${f1(rechts, 3)}, Ecke ${f1(aussen, 3)}, links ${f1(innen, 3)} m Luft, Versatz ${f1(frei, 2)} m, zuletzt ${f1(c.quer, 2)} m`);
  }
}

{
  // Am Ende der Auffahrt darf unterwegsZu den Wagen nicht seitlich versetzen.
  // Auf dem Weg nach Lübeck sprang der Kombi nach dem Megafonruf in einem Bild 57 cm nach links.
  const auf = { kind: 'auf', s0: -J.auf, s1: 0 };
  const ab = { kind: 'ab', s0: 0, s1: J.accel };
  const tr = new Traffic(W.scene, null);
  tr.strasse = new UnsereStrasse();
  tr.strasse.abschnitt = (s) => s < 0 ? auf : ab;
  for (const [w, len] of [[2.55, 16.5], [1.94, 5]]) for (const hz of [30, 120]) {
    const weg = 80 * KMH / hz;
    const c = { s: -95, x: J.L0, w, len, weg: true, quer: 0, platzBis: WEG.platz.dauer[0] };
    let versatz = 0, seitlich = 0;
    for (tr.t = 0; c.s < weg; tr.t += 1 / hz) {
      const x = c.x;
      tr.unterwegsZu(c);
      c.s += weg;
      if (c.weg) tr.lenken(c, weg);
      versatz = Math.max(versatz, c.quer);
      seitlich = Math.max(seitlich, Math.abs(x - c.x) / weg);
    }
    tr.unterwegsZu(c);
    ok(versatz > 0.25 && seitlich < 0.05 && !c.weg && c.auf === J.accel && c.x === ROAD.laneCenter(4),
      `Auffahrt nach dem Megafonruf bei ${hz} Hz, ${len} m lang: bis ${f1(versatz, 2)} m rechts, ${f1(seitlich, 3)} m seitlich pro Meter`);
  }
}
const { xxl } = W;
const nichts = () => {};
// (vom Wagen braucht xxlStart nur, was eine laufende Szene an ihm verstellt hätte)
const tesla = { adam: { root: new THREE.Group() }, cabinLight: { userData: {}, target: { userData: {} } }, setWindow: nichts, seatMegaphone: nichts };
const m = {
  xxl, traffic: null, gegen: { reset: nichts, update: () => [] }, pickups: { reset: nichts, applyShear: nichts, group: { visible: false } }, popStand: { reset: nichts },
  scenery: { reset: nichts, wechsel: nichts, invalidate: nichts }, sky: { setSkyline: nichts }, camera: new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 3000), tesla,
  game: { player: null, policeCar: null, clock: 600, streamT: 0, aussen: 15, running: true, dropRoadside: nichts }, state: 'drive', shownInside: true, startId: null, DEBUG: false, worldT: 0,
};
setSceneContext(m);

const ray = new THREE.Raycaster();
const auge = new THREE.Vector3();
const HINAB = new THREE.Vector3(0, -1, 0);
/** Liegt der Wagen c mit beiden Seiten auf der gezeichneten Fahrbahn (Asphalt oder Pflaster eines Brunnenplatzes, roadkit.js)? */
function aufDerStrasse(c) {
  const netze = [];
  for (const q of xxl.pieces.values()) if (c.s > q.a - 2 && c.s < q.b + 2 && q.group.parent) for (const o of q.group.children) if (o.material === xxl.mats.asphalt || o.material === xxl.mats.cobble) netze.push(o);
  const P = c.v.group.position;
  // (drei Strahlen je Seite: Einer an der Naht zweier Stücke trifft manchmal keines)
  return [-1, 1].every((k) => [0, 0.3, -0.3].some((dz) => {
    auge.set(P.x + (k * c.w) / 2, 5, P.z + dz);
    ray.set(auge, HINAB);
    return ray.intersectObjects(netze, false).length > 0;
  }));
}

/**
 * Eine Fahrt aus der Autobahn heraus, die auf dem Weg nach ziel endet. wagen: [Meter vor Mini Adam, Art, Wunschtempo
 * km/h, Rolle] auf der Ausfahrt, wenn er 150 m vor ihrer Gabelung ist. tempo(u, sec): so schnell (km/h) möchte er u Meter
 * hinter ihr fahren, jedesBild(F) läuft nach jedem Bild, bis die Fahrt bei u = bis endet oder true zurückkommt.
 * Ergebnis: F mit allem, was unterwegs auffiel.
 */
function fahre({ ziel, keim = 1, wagen, tempo, bis, jedesBild = null, Verkehr = Traffic, strasse = undefined }) {
  zufallKeim(keim);
  const tr = new Verkehr(W.scene, null);
  tr.nachschub = nichts;
  const p = { s: 0, x: 0, speed: 0, v: 0, len: 4.69, w: 1.85, setLimits: nichts };
  Object.assign(m, { traffic: tr, worldT: 0 });
  m.game.player = p;
  xxlStart(false);
  if (strasse !== undefined) tr.strasse = strasse;
  const T = xxl.trip;
  T.setTarget(ORT(ziel));
  const gabel = () => T.cur.sections.map((c) => c.fork).find((f) => f && f.forced && !f.taken);
  for (let i = 0; i < 400 && !gabel(); i++) xxl.advance(p, 1000, 40);
  const fs = gabel().s;
  xxl.advance(p, fs - 150 - p.s, 10);
  p.speed = p.v = 80 * KMH;
  xxlStep(p, 0, DT);
  tr.reset();
  for (const [d, kind, kmh, behavior] of wagen) tr.spawn(p.s + d, 4, { kind, speed: 80 * KMH, v0: kmh * KMH, careless: false, behavior });
  const F = { tr, p, T, fs, t: 0, u: -150, weg: [], neben: [], geprueft: 0, zuSchnell: [], ineinander: 0, crash: 0, eng: Infinity, hart: 0, namen: new Map(tr.cars.map((c) => [c.id, c])), stopp: null, sec: T.section };
  const env = { difficulty: 0.2, leftOpen: false, rain: 0 };
  let vor = new Map();
  for (let i = 0; i < 30 * 400; i++) {
    // Mini Adam: hinter dem Vordermann auf seiner Spur bleiben
    let soll = (F.stopp !== null ? Math.min(tempo(F.u, F.sec), Math.sqrt(Math.max(0, 2 * 2.5 * (F.stopp - p.s))) / KMH) : tempo(F.u, F.sec)) * KMH;
    for (const c of tr.cars) {
      const luft = c.s - p.s - (c.len + p.len) / 2;
      if (c.s > p.s && Math.abs(c.x - p.x) < 1.9 && luft < 8 + p.speed * 1.4) soll = Math.min(soll, Math.max(0, c.speed + (luft - 3 - p.speed * 1.1) * 0.3));
    }
    p.speed += Math.max(-6 * DT, Math.min(2.5 * DT, soll - p.speed));
    p.speed = p.v = F.stopp !== null && p.s >= F.stopp - 0.3 ? 0 : Math.max(0, p.speed);
    p.s += p.speed * DT;
    p.x = autoTarget(T, null);
    F.t += DT;
    m.worldT = F.t;
    F.crash += tr.update(DT, F.t, p, env).filter((e) => e.type === 'crash').length;
    xxlStep(p, 0, DT);
    F.u = p.s - fs;
    F.sec = T.section;
    // wer eben noch da war (240 m hinter ihm bis 1.250 m vor ihm, traffic.js), ist es noch
    const da = new Map();
    for (const c of tr.cars) if (c.v.group.visible) da.set(c.id, c.s);
    for (const [id, s] of vor) if (!da.has(id) && s - p.s > -235 && s - p.s < 1240 && !F.raeumt) F.weg.push({ u: F.u, d: s - p.s });
    vor = da;
    const reihe = tr.cars.filter((c) => c.weg).sort((a, b) => b.s - a.s);
    for (let k = 0; k < reihe.length; k++) {
      const c = reihe[k];
      const sec = tr.strasse && tr.strasse.abschnitt(c.s);
      const { limit } = PROFILES[sec ? sec.profile : 'rampe'];
      // (30 m hinter dem Schild: Bis dorthin bremst er noch aus)
      if (sec && c.s - sec.s0 > 30 && c.speed > limit * WEG.eile[1] * KMH + 0.5) F.zuSchnell.push(`${c.kind} ${f1(c.speed / KMH, 0)} bei ${limit}`);
      if (k) {
        const luft = reihe[k - 1].s - c.s - (reihe[k - 1].len + c.len) / 2;
        F.eng = Math.min(F.eng, luft);
        if (luft < 0) F.ineinander++;
      }
      if (c.acc < -5) F.hart++;
    }
    // (wo die Rampen an der Autobahn liegen, ist es deren Asphalt: dort nicht)
    if (i % 15 === 0 && tr.strasse) {
      W.scene.updateMatrixWorld(true);
      for (const c of reihe) {
        const sec = tr.strasse.abschnitt(c.s);
        if (!c.v.group.visible || (sec.kind === 'ramp' && c.s < sec.s0 + 130) || (sec.kind === 'auf' && c.s > sec.s1 - 130) || sec.kind === 'ab') continue;
        F.geprueft++;
        if (!aufDerStrasse(c)) F.neben.push(`${c.kind} ${f1(c.s - fs, 0)} m hinter der Gabelung (${sec.kind}, x ${f1(c.x, 2)})`);
      }
    }
    if ((jedesBild && jedesBild(F)) || F.u >= bis) break;
  }
  return F;
}
/** Die Regeln, die auf jeder Fahrt gelten (lagen: so viele Lagen muss die Probe auf der Fahrbahn gesehen haben). */
function regeln(name, F, lagen = 100) {
  ok(F.weg.length === 0, `${name}: ${F.weg.length} Wagen verschwinden im Blick (${F.weg.slice(0, 5).map((q) => `${f1(q.d, 0)} m voraus, als er ${f1(q.u, 0)} m hinter der Gabelung war`).join('; ')})`);
  ok(F.geprueft >= lagen && F.neben.length === 0, `${name}: von ${F.geprueft} Lagen liegen ${F.neben.length} neben der gezeichneten Straße (${F.neben.slice(0, 4).join('; ')})`);
  ok(F.zuSchnell.length === 0, `${name}: zu schnell (${[...new Set(F.zuSchnell)].slice(0, 4).join('; ')})`);
  ok(F.ineinander === 0 && F.eng > 1, `${name}: zwei Wagen auf ${f1(F.eng)} m, ${F.ineinander} Bilder ineinander`);
  ok(F.crash === 0, `${name}: ${F.crash} Rempler`);
  ok(F.hart === 0, `${name}: ${F.hart}-mal bremst einer mit mehr als 5 m/s²`);
}
const limit = (sec) => PROFILES[sec.profile].limit;
const SCHLANGE = [[-120, 'lkw', 86], [-75, 'kompakt', 140], [-35, 'limo', 130], [42, 'kombi', 135], [90, 'lkw', 84], [150, 'klein', 115], [205, 'suv', 150], [270, 'transporter', 125], [330, 'sport', 190]];
const bericht = [];
const dauer = (name, t0) => bericht.push(`${name} ${f1((performance.now() - t0) / 1000)} s`);

// --- 1. Die Lage des Eigentümers: Ende der A7 bei Füssen, dahinter 1,9 km Verbindung und die Landstraße -----------------
{
  let t0 = performance.now();
  const nah = { vorher: 0, nachher: 0 };
  let folger = null;
  let megafon = null;
  const F = fahre({
    ziel: 'Schwangau', wagen: SCHLANGE, tempo: (u, sec) => (u < 0 ? 78 : Math.min(100, limit(sec) || 100)), bis: 1950,
    jedesBild({ u, tr, p, t }) {
      const vorn = tr.cars.filter((c) => c.s > p.s && c.s < p.s + 1200).length;
      if (u < J.hide) nah.vorher = vorn;
      else if (!nah.nachher) Object.assign(nah, { nachher: vorn, sicht: tr.group.visible, verdeckt: tr.verdeckt, autobahn: !!xxl.view, sammel: m.pickups.group.visible });
      if (u > 900 && !folger) folger = tr.cars.filter((c) => c.s < p.s && c.s > p.s - 200).map((c) => p.s - c.s);
      // das Megafon auf der Straße mit zwei Spuren
      if (u > 1000 && !megafon) {
        const vor = tr.cars.filter((c) => c.weg && c.s > p.s && c.s - p.s < WEG.platz.weit);
        megafon = { t, vor: vor.map((c) => ({ c, v: c.speed, x: c.x, rechts: 0, langsam: Infinity, blink: 0, rand: 0 })), n: tr.megafon(p), fertig: false };
      }
      if (megafon) for (const q of megafon.vor) {
        if (t < megafon.t + WEG.platz.dauer[0]) {
          q.rechts = Math.max(q.rechts, q.c.x - q.x);
          q.rand = Math.max(q.rand, q.c.x + q.c.w / 2);
          q.langsam = Math.min(q.langsam, q.c.speed / q.v);
          if (q.c.blink === 1) q.blink++;
        } else if (t > megafon.t + WEG.platz.dauer[1] + 6) Object.assign(q, { ende: Math.abs(q.c.x - q.x), aus: q.c.blink === 0 });
      }
    },
  });
  regeln('Ende der A7 bei Füssen', F);
  ok(nah.vorher >= 5 && nah.nachher === nah.vorher && nah.sicht, `Füssen: In dem Bild, in dem die Autobahn im Wald verschwindet, sind aus ${nah.vorher} Wagen vor ihm ${nah.nachher} geworden (Verkehr ${nah.sicht ? 'sichtbar' : 'unsichtbar'})`);
  ok(nah.verdeckt && !nah.autobahn && !nah.sammel, `Füssen: Die verschwundene Autobahn ist noch da (${JSON.stringify(nah)})`);
  ok(folger && folger.length === 3 && Math.min(...folger) < 90, `Füssen: Auf der freien Strecke folgen ihm nicht die drei Wagen von hinten (${folger && folger.map((d) => f1(d, 0)).join(', ')} m hinter ihm)`);
  ok(megafon && megafon.vor.length > 0 && megafon.n === megafon.vor.length, `Füssen: Das Megafon meldet ${megafon && megafon.n} Wagen, voraus fahren ${megafon && megafon.vor.length}`);
  for (const q of megafon ? megafon.vor : []) ok(q.rechts > 0.4 && q.rand <= WEG.platz.rand + 0.01 && q.langsam < 0.9 && q.blink > 100 && q.ende < 0.05 && q.aus, `Füssen: ${q.c.kind} macht nach dem Megafon keinen Platz (${f1(q.rechts, 2)} m nach rechts, rechte Seite bei ${f1(q.rand, 2)}, ${f1(q.langsam * 100, 0)} % des Tempos, Blinker ${q.blink} Bilder, danach ${f1(q.ende ?? 9, 2)} m daneben, Blinker ${q.aus ? 'aus' : 'an'})`);
  dauer('Füssen', t0);

  // Gegenproben: der alte Stand. Mit der Autobahn wird ihr ganzer Verkehr abgeräumt …
  t0 = performance.now();
  class Abgeraeumt extends Traffic {
    wechsel() {
      this.reset();
    }
  }
  const a = fahre({ ziel: 'Schwangau', wagen: SCHLANGE, tempo: () => 90, bis: 470, Verkehr: Abgeraeumt });
  ok(a.weg.length >= 5 && a.weg.every((q) => Math.abs(q.u - J.hide) < 2), `Gegenprobe (alter Stand, Verkehr abgeräumt): ${a.weg.length} Wagen verschwinden, bei ${[...new Set(a.weg.map((q) => f1(q.u, 0)))].join(', ')} m – die Prüfung oben sieht den Fehler nicht`);
  // … und wer 160 m hinter der Ausfahrt war, sofort
  const b = fahre({ ziel: 'Schwangau', wagen: SCHLANGE, tempo: () => 78, bis: -10, strasse: null });
  ok(b.weg.length >= 2 && b.weg.every((q) => q.u < 0 && q.u + q.d > 150 && q.u + q.d < 180), `Gegenprobe (alter Stand, 160 m hinter der Ausfahrt weg): ${b.weg.length} Wagen verschwinden (${b.weg.map((q) => f1(q.u + q.d, 0)).join(', ')} m hinter der Ausfahrt)`);
  dauer('Gegenproben', t0);
}

// --- 2. Durch den Ort gleich hinter der Ausfahrt (A39, Wolfsburg): Tempo 50, die Insel des Brunnens, der erste Halt ------
{
  let t0 = performance.now();
  const stadt = (T) => T.cur.sections.find((c) => c.kind === 'stadt');
  const enge = { links: Infinity, rechts: Infinity, lkw: 0 };
  /** Am Brunnenplatz q vorbei: So viel Luft hat jeder zur runden Insel und zum Bordstein rechts. */
  const insel = (tr, q) => {
    for (const c of tr.cars) {
      const l = Math.max(0, Math.abs(c.s - q.s) - c.len / 2);
      if (!c.weg || l > q.r) continue;
      enge.links = Math.min(enge.links, Math.hypot(c.x - c.w / 2 - q.x, l) - q.r);
      enge.rechts = Math.min(enge.rechts, STREET.curbR - c.x - c.w / 2);
      if (c.truck) enge.lkw++;
    }
  };
  /** Bis hinter den Brunnen, mit einem Halt daneben. amHalt(F, n): im n-ten Bild, in dem er dort steht. */
  const durch = (mehr, jedesBild, amHalt) => {
    let steht = 0;
    const F = fahre({
      ziel: 'Wolfsburg', wagen: SCHLANGE, tempo: (u, sec) => (u < 0 ? 78 : limit(sec)), bis: 1450, ...mehr,
      jedesBild(F) {
        const sec = stadt(F.T);
        const q = sec && squareOf(sec);
        if (q) insel(F.tr, q);
        if (q && !steht && F.u > 0) F.stopp = q.stop;
        if (jedesBild && jedesBild(F, sec)) return true;
        if (F.stopp === null || F.p.s < F.stopp - 0.3) return false;
        steht++;
        if (steht === 1) F.hinter = F.tr.cars.filter((c) => c.s < F.p.s).map((c) => F.p.s - c.s);
        if (amHalt) amHalt(F, steht);
        if (steht > 60) F.stopp = null;
        return false;
      },
    });
    return F;
  };
  const allein = (name, F) => ok(F.hinter && F.hinter.length === 0, `${name}: Am ersten Brunnen stehen noch welche hinter ihm (${F.hinter ? F.hinter.map((d) => f1(d, 0) + ' m').join(', ') : 'er hat nicht gehalten'})`);

  // Läuft an einem Halt eine Szene von außen, ist fort, wen ihre Kamera hinter seinem Wagen nicht sieht – und wer in ihr
  // steht. Dafür stellt der Prüfstand zwei hinter ihn: 14 und 30 m
  const szene = {};
  const kamera = (x, y, z, nach) => {
    m.camera.position.set(x, y, z);
    m.camera.lookAt(9, 1, z + nach);
  };
  const F = durch({}, null, (F, n) => {
    const da = szene.c && szene.c.map((c) => F.tr.cars.includes(c));
    if (n === 5) {
      F.raeumt = true;
      szene.c = [14, 30].map((d) => {
        const c = F.tr.spawn(F.p.s - d, 4, { kind: 'kombi', speed: 0, careless: false });
        F.tr.hinaus(c);
        return c;
      });
      Object.assign(stopRun, { on: true, inside: true });
      kamera(9, 3, 6, -40);
    } else if (n === 6) {
      szene.innen = da;
      stopRun.inside = false;
      kamera(9, 3, 6, 60);
    } else if (n === 7) {
      szene.gesehen = da;
      kamera(9, 1, 14, 60);
    } else if (n === 8) {
      szene.mitten = da;
      kamera(9, 3, 6, -40);
    } else if (n === 9) {
      szene.ungesehen = da;
      Object.assign(stopRun, { on: false, inside: false });
    }
  });
  regeln('durch Wolfsburg', F);
  allein('durch Wolfsburg', F);
  ok(JSON.stringify([szene.innen, szene.gesehen, szene.mitten, szene.ungesehen]) === '[[true,true],[true,true],[false,true],[false,false]]', `Szene am Brunnen: Aus dem Cockpit bleiben beide hinter ihm (${szene.innen}), von außen, solange die Kamera sie sieht (${szene.gesehen}), wer in ihr steht, ist fort (${szene.mitten}), wen sie nicht sieht, auch (${szene.ungesehen})`);
  dauer('Wolfsburg', t0);

  // Die Bezahlschranke hinter der Ortstafel ist zu, bis Mini Adam auf 170 m heran ist (game/gags.js GATE). Er lässt sich
  // Zeit, damit sich davor eine Schlange bildet
  t0 = performance.now();
  const schranke = (offen) => {
    const S = { zu: 0, durch: 0, stand: null, wartet: 0 };
    const G = durch(offen ? { wagen: SCHLANGE.slice(3, 4), tempo: () => 60 } : { tempo: (u) => (u < 0 ? 78 : 50) }, ({ tr, p }, sec) => {
      const g = sec && schrankeOf(sec);
      if (!g || ![...xxl.towns.items.values()].some((q) => q.sec === sec && q.gate)) return false;
      if (offen) tr.strasse.schranke = () => Infinity;
      const zu = g.s - p.s > 170;
      xxl.towns.gate(sec, zu ? 0 : 1);
      if (!zu) return false;
      S.zu++;
      const davor = tr.cars.filter((c) => c.weg && c.s > p.s && c.s < g.s);
      if (tr.cars.some((c) => Math.abs(c.s - g.s) < c.len / 2)) S.durch++;
      S.stand = g.s - Math.max(...davor.map((c) => c.s + c.len / 2));
      S.wartet = Math.max(S.wartet, davor.filter((c) => c.speed < 0.3).length);
      return offen && S.durch > 0;
    });
    return { S, F: G };
  };
  const { S, F: G2 } = schranke(false);
  regeln('vor der geschlossenen Schranke', G2);
  allein('vor der geschlossenen Schranke', G2);
  ok(S.zu > 100 && S.durch === 0 && S.stand > 1 && S.stand < 6 && S.wartet >= 4, `Schranke: zu ${S.zu} Bilder lang, in ${S.durch} davon steckt einer darunter, der Erste hält ${f1(S.stand)} m davor, es warten ${S.wartet}`);
  ok(schranke(true).S.durch > 0, 'Gegenprobe (niemand achtet auf die Schranke): Keiner fährt unter ihr durch – die Prüfung oben sieht den Fehler nicht');
  ok(enge.lkw > 0 && enge.links > 0.3 && enge.rechts > 0.3, `Brunnenplatz in Wolfsburg: ${f1(enge.links, 2)} m Luft zur Insel, ${f1(enge.rechts, 2)} m zum Bordstein (${enge.lkw} Bilder mit Lkw)`);
  dauer('Schranke', t0);
}

// --- 3. Hinter der Verbindung gleich wieder auf die Autobahn (Puttgarden) ----------------------------------------------
{
  const t0 = performance.now();
  const auf = new Map();
  let blinkt = 0;
  let stumm = 0;
  const F = fahre({
    ziel: 'Lübeck', wagen: SCHLANGE, tempo: (u, sec) => Math.min(100, limit(sec) || 100), bis: 2600,
    jedesBild({ tr }) {
      for (const c of tr.cars) {
        if (c.weg) {
          if (!auf.has(c.id)) auf.set(c.id, { kind: c.kind, ende: null, s: null, steht: 0 });
          if (tr.strasse.biegtEin(c.s) && tr.strasse.abschnitt(c.s).s1 - c.s < UNSERE.einbiegen - 10) c.blink === -1 ? blinkt++ : stumm++;
          continue;
        }
        const a = auf.get(c.id);
        if (!a || a.s !== null) continue;
        if (c.auf !== null) {
          a.ende = c.auf;
          // Auch im ersten Bild auf der Autobahn und bis er die Spur gewechselt hat.
          if (c.lane === 4) c.v.blinkDir === -1 ? blinkt++ : stumm++;
        } else a.s = c.s;
        if (c.speed < 5) a.steht++;
      }
    },
  });
  regeln('wieder auf die Autobahn', F);
  const drauf = [...auf.values()].filter((a) => a.ende !== null);
  ok(drauf.length >= 6 && drauf.every((a) => a.s !== null && a.s < a.ende && !a.steht), `Auffahrt: Nicht alle fädeln auf dem Beschleunigungsstreifen ein (${drauf.map((a) => `${a.kind} ${a.s === null ? 'gar nicht' : f1(a.ende - a.s, 0) + ' m vor seinem Ende'}${a.steht ? ', steht' : ''}`).join('; ')})`);
  ok(blinkt > 100 && stumm === 0, `Auffahrt: in ${stumm} von ${blinkt + stumm} Bildern ohne Blinker nach links`);
  dauer('Auffahrt', t0);
}

// Die rechte Spur steht bis hinter das Ende des Beschleunigungsstreifens. Sobald der Stau
// abfließt, darf beim Anfahren weder das Heck in die Planke noch der Zug über das Ende geraten.
for (const kind of ['lkw', 'schwer']) for (const hz of [30, 120]) {
  zufallKeim(1);
  const tr = new Traffic(W.scene, null);
  tr.passive = true;
  const p = { s: -35, x: ROAD.laneCenter(1), speed: 0, v: 0, len: 4.7, w: 1.9 };
  const c = tr.spawn(0, 4, { kind, speed: 70 * KMH, v0: 86 * KMH, careless: false });
  c.auf = J.accel;
  const stau = [];
  for (let s = 40; s <= J.accel + 30; s += 20) {
    const lkw = tr.spawn(s, 3, { kind: 'lkw', behavior: 'kolonne', speed: 0, v0: 82 * KMH });
    lkw.halt = true;
    stau.push(lkw);
  }
  let stand = false, rand = 0, luft = Infinity;
  for (let i = 1; i <= 80 * hz && c.auf !== null; i++) {
    if (i === 30 * hz) {
      stand = c.lane === 4 && c.speed < 0.1;
      for (const lkw of stau) lkw.halt = false;
    }
    tr.update(1 / hz, i / hz, p, { difficulty: 0, leftOpen: false, rain: 0 });
    const a = c.v.group.rotation.y;
    rand = Math.max(rand, c.x + c.w / 2 * Math.cos(a) + c.len / 2 * Math.abs(Math.sin(a)));
    for (const lkw of stau) {
      if (Math.abs(lkw.x - c.x) < (lkw.w + c.w) / 2) luft = Math.min(luft, Math.abs(lkw.s - c.s) - (lkw.len + c.len) / 2);
    }
  }
  const lage = `Auffahrt im Stau, ${kind} bei ${hz} Hz`;
  ok(stand && c.auf === null && c.lane === 3 && c.s < J.accel, `${lage}: gewartet ${stand}, zuletzt Spur ${c.lane} bei ${f1(c.s)} m`);
  ok(rand < AB_RAIL && luft > 0, `${lage}: ${f1(AB_RAIL - rand, 3)} m zur Planke, ${f1(luft)} m zum Nachbarn`);
  tr.reset();
  W.scene.remove(tr.group);
}

// Wer im Zubringer vor der Schranke wartet, ist nicht mehr auf der
// Autobahn, auch wenn Mini Adam selbst noch auf der Rampe steht.
{
  const tr = new Traffic(W.scene, null);
  tr.passive = true;
  const letzte = { weg: true, s: 100 };
  for (const rampe of [true, false]) for (const kind of ['ramp', 'zub', 'stadt']) {
    tr.rampe = rampe;
    tr.strasse = { abschnitt: (s) => s === letzte.s ? { kind } : null };
    ok(tr.warntHier(letzte) === (kind === 'ramp'), 'Warnblinker bei ' + kind + ', Mini Adam noch auf der Rampe: ' + rampe);
    ok(tr.warntHier({ weg: false }), 'Warnblinker am Stauende auf der Autobahn fehlen');
  }
  tr.reset();
  W.scene.remove(tr.group);
}

// Eine Pkw-Kolonne rollt mit 5 km/h. Der wartende Lkw muss vor dem
// Ende der Kolonne in die Lücke kommen, auch wenn sie erst neben ihm aufgeht.
{
  const { buehne } = await import('./lib/verkehrslabor.mjs');
  for (const kind of ['lkw', 'schwer']) {
    const { tr, auto, P } = buehne({ keim: 1 });
    const c = auto(0, 4, 70, { kind, wunsch: 86 });
    c.auf = J.accel;
    for (let i = 0; i < 26; i++) {
      const o = tr.spawn(240 - 9.6 * i, 3, { kind: 'kompakt', speed: 5 * KMH, v0: (i ? 108 : 5) * KMH, careless: false });
      o.decideIn = Infinity; // Nur längs reagieren, niemand wechselt nach links.
    }
    let platz = Infinity;
    for (let i = 1; i <= 120 / DT && c.auf !== null; i++) {
      P.s = c.s - 48;
      tr.update(DT, i * DT, P, { difficulty: 0, leftOpen: false, rain: 0 });
      for (const o of tr.cars) {
        if (o !== c && Math.abs(o.x - c.x) < (o.w + c.w) / 2) platz = Math.min(platz, Math.abs(o.s - c.s) - (o.len + c.len) / 2);
      }
    }
    ok(c.lane === 3 && c.auf === null && c.s < J.accel && tr.cars.some((o) => o.s < c.s),
      kind + ' kommt nicht in die rollende Kolonne');
    ok(platz > 0, kind + ' zu nah am Nachbarn beim Einfädeln: ' + platz);
  }
}

// --- 4. Auf der Rampe: Das Megafon macht niemanden langsamer (überholen geht dort nicht; wer Platz macht, führe sonst
// mit 64 statt 80), und die Polizei hat Feierabend ---
{
  const t0 = performance.now();
  let ruf = null;
  let blau = 0;
  let laut = false;
  const F = fahre({
    ziel: 'Schwangau', wagen: [[-60, 'limo', 130], [45, 'polizei', 200, 'polizei'], [100, 'lkw', 86], [150, 'kombi', 130]], tempo: () => 78, bis: 240,
    jedesBild({ u, fs, tr, p }) {
      const pol = tr.cars.find((c) => c.kind === 'polizei');
      if (pol && !pol.weg && pol.sirens) {
        // (so ruft sie das Spiel, ereignisse.js callPolice; solange es sie kennt, klingt das Martinshorn)
        if (!blau++) m.game.policeCar = pol;
        laut = m.game.policeCar === pol;
      }
      if (!ruf && u > -30 && pol && pol.weg) ruf = { sirene: pol.sirens, horn: m.game.policeCar !== null, vor: tr.cars.filter((c) => c.weg && c.s > p.s).map((c) => ({ c, x: 0, langsam: 0 })), n: tr.megafon(p) };
      if (ruf) for (const q of ruf.vor) if (q.c.s < fs + J.ramp - 5) Object.assign(q, { x: Math.max(q.x, q.c.x), langsam: Math.max(q.langsam, 80 * KMH - q.c.speed) });
    },
  });
  regeln('auf der Rampe', F, 40);
  ok(blau > 10 && ruf && ruf.sirene === false, `Polizei: vor der Ausfahrt ${blau} Bilder mit Blaulicht, dahinter ${ruf && ruf.sirene ? 'immer noch' : 'aus'}`);
  ok(laut && ruf && !ruf.horn, `Polizei: Das Martinshorn ist vor der Ausfahrt ${laut ? 'an' : 'aus'}, dahinter ${ruf && ruf.horn ? 'immer noch an' : 'aus'}`);
  ok(ruf && ruf.n === ruf.vor.length && ruf.n >= 2 && ruf.vor.every((q) => q.langsam < 10 * KMH && q.x > ROAD.laneCenter(4) + 0.1), `Rampe: Nach dem Megafon rücken nicht alle nach rechts, ohne zu bremsen (${ruf && ruf.vor.map((q) => `${q.c.kind} ${f1((80 * KMH - q.langsam) / KMH, 0)} km/h, x ${f1(q.x, 2)}`).join('; ')}, gemeldet ${ruf && ruf.n})`);
  dauer('Rampe', t0);
}

// --- 5. Was sonst noch annahm, abseits der Autobahn sei niemand von ihr -------------------------------------------------
// Die Spuransicht im Mittelbildschirm zeigt die Wagen auch hier, den Verkehr einer Autobahn, die er verlassen hat, weiter
// nicht. Den Brunnen auf dem Tieflader kann er hier noch grüßen (muster.js). Überholt er die Polizei ohne Blaulicht,
// schreibt der Chat nichts über „den Wagen mit Blaulicht“ (passPolice); rammt er sie, hält sie mit Blaulicht (game.js arrest).
{
  const t0 = performance.now();
  const F = fahre({ ziel: 'Schwangau', wagen: [[-40, 'limo', 130], [35, 'polizei', 200, 'polizei'], [70, 'kombi', 130], [105, 'schwer', 60, 'schwer']], tempo: () => 78, bis: J.hide + 40 });
  regeln('hinter dem Schwertransport', F, 40);
  const { tr, p, T } = F;
  const [pol, schwer] = ['polizei', 'schwer'].map((art) => tr.cars.find((c) => c.kind === art));
  const daneben = (c, q) => tr.update(DT, F.t, { ...p, s: c.s + q, x: J.L0 - 3.5 }, { difficulty: 0.2, leftOpen: false, rain: 0 }).map((e) => e.type);

  /** So viele andere Wagen malt die Spuransicht (screen.js: grau, die Polizei blau). */
  const gemalt = (cars, sec) => {
    let n = 0;
    let farbe = '';
    const ctx = new Proxy({}, {
      get: (o, k) => (k === 'fill' ? () => void (n += ['#9aa0a8', '#5c7ed6'].includes(farbe) ? 1 : 0) : k === 'measureText' ? (text) => ({ width: String(text).length * 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop: nichts }) : k in o ? o[k] : nichts),
      set: (o, k, v) => ((k === 'fillStyle' ? (farbe = v) : (o[k] = v)), true),
    });
    const scr = Object.assign(Object.create(CenterScreen.prototype), { ctx, live: true, hudOut: false, spin: 0, step: 1 / 15, edges: [], navi: { draw: nichts } });
    const { lanes } = PROFILES[sec.profile];
    scr.draw({ dark: false, battery: 64, gear: 'D', speedKmh: 78, limit: 0, playerX: p.x, leftLane: 0, cars, s: p.s, clock: '12:00', temp: 17, funkloch: 0, wiperOn: false, navi: {}, road: { lanes, extraLane: null, autobahn: sec.kind === 'ab' } });
    return n;
  };
  const voraus = tr.cars.filter((c) => c.weg && c.s - p.s > -18 && c.s - p.s < 120);
  const sieht = gemalt(tr.nearby(p, 125), T.section);
  ok(tr.passive && voraus.length >= 3 && sieht === voraus.length, `Spuransicht: ${voraus.length} Wagen fahren hier um ihn, sie zeigt ${sieht}`);
  // (eine gewöhnliche Ausfahrt: dieselben Wagen, aber sie blieben auf ihrer Autobahn)
  for (const c of tr.cars) c.weg = false;
  const nebenan = gemalt(tr.nearby(p, 125), T.section);
  for (const c of tr.cars) c.weg = true;
  ok(nebenan === 0, `Spuransicht: Sie zeigt ${nebenan} Wagen einer Autobahn, die er verlassen hat`);

  // Der Chat freut sich auch hier über jedes Überholen, und wer hinter einem Langsamen festhängt, trödelt nicht – fährt er,
  // was man hier darf, hängt er nicht fest. Den Verkehr der Autobahn nebenan gibt es für ihn nicht (stream.js watchTraffic)
  const chat = (weg, darf) => {
    const vorn = voraus.filter((c) => c.s > p.s).sort((a, b) => a.s - b.s)[0];
    const g = Object.assign(Object.create(StreamPart.prototype), {
      offAutobahn: true, traffic: tr, seenAhead: new WeakSet(), seenBehind: new WeakSet(), stats: { overtakes: 0 }, stuck: false, haeltLimit: () => darf,
      eco: { stuckT: 0, cheer: () => void froh++ }, player: { ...p, s: vorn.s - 20, speed: vorn.speed, kmh: vorn.speed / KMH },
    });
    let froh = 0;
    for (const c of tr.cars) c.weg = weg;
    g.trafficT = 0;
    g.watchTraffic(0);
    const haengt = g.stuck;
    Object.assign(g.player, { s: vorn.s + 1, speed: vorn.speed + 5 });
    g.trafficT = 0;
    g.watchTraffic(0);
    for (const c of tr.cars) c.weg = true;
    return { haengt, froh, zahl: g.stats.overtakes };
  };
  const [langsam, flott, vorbei] = [chat(true, false), chat(true, true), chat(false, false)];
  ok(langsam.haengt && !flott.haengt && !vorbei.haengt, `Hinter einem Langsamen: festgehangen ${langsam.haengt}, mit dem erlaubten Tempo ${flott.haengt}, hinter einem der Autobahn nebenan ${vorbei.haengt}`);
  ok(langsam.froh === 1 && langsam.zahl === 1 && vorbei.froh === 0, `Überholt: Der Chat freut sich ${langsam.froh}-mal, über einen auf der Autobahn nebenan ${vorbei.froh}-mal`);

  let rufe = 0; // „Hupen! Der Brunnen will gegrüßt werden“ (muster.js ruf)
  const muster = new Verkehrsmuster({ player: p, traffic: tr, offAutobahn: true, world: { trip: () => T }, chatLine: (zeilen) => zeilen[0], chat: () => void rufe++, later: () => {} });
  const gruss = (weg) => {
    muster.schwer = { car: schwer, greeted: false, ruf: false };
    rufe = 0;
    schwer.weg = weg;
    muster.update();
    schwer.weg = true;
    return muster.grussOffen(true) && rufe === 1 ? 'offen' : muster.grussOffen(true) || rufe ? 'halb' : '';
  };
  ok(gruss(true) === 'offen' && gruss(false) === '', 'Schwertransport: Vor ihm auf der Landstraße lässt sich der Brunnen nicht grüßen, der Chat ruft nicht dazu auf (oder beides noch von der Autobahn nebenan)');

  // (Kolonne: Wer abgefahren ist, sieht die Wohnmobile auf der Autobahn nebenan nicht mehr. Fund von Codex, #541)
  const urlaub = (weg, rest = weg) => {
    let gemeldet = 0;
    const gruppe = Array.from({ length: 4 }, (_, i) => ({ s: p.s + MUSTER.sicht + 1 + i * 28, weg: i ? rest : weg }));
    const g = { player: p, traffic: { cars: gruppe }, offAutobahn: true, world: { trip: () => T }, later: () => void gemeldet++ };
    const M = new Verkehrsmuster(g);
    M.kolonne = gruppe;
    for (let i = 0; i < 3; i++) {
      M.update();
      gruppe[0].s--;
    }
    return gemeldet;
  };
  ok(!urlaub(true, false) && !urlaub(false, true), 'Kolonne nach der Ausfahrt gemeldet, obwohl sich die Gruppe geteilt hat');
  ok(urlaub(true) === 1 && urlaub(false) === 0, `Kolonne nach der Ausfahrt: Der Chat meldet sie ${urlaub(true)}-mal, wenn sie mit hinausfährt, und ${urlaub(false)}-mal, wenn sie auf der Autobahn bleibt`);

  let blau = null;
  pol.v.updateLights = (t, an) => void (blau = an);
  daneben(pol, -20);
  const still = !blau && !daneben(pol, 20).includes('passPolice');
  pol.sirens = true;
  daneben(pol, -20);
  const laut = blau && daneben(pol, 20).includes('passPolice');
  pol.sirens = false;
  pol.halt = true;
  daneben(pol, -20);
  ok(still && laut, `Polizei überholt: ohne Blaulicht ${still ? 'kein' : 'trotzdem ein'} Satz über ihr Blaulicht, mit Blaulicht ${laut ? 'einer' : 'keiner'}`);
  ok(blau === true, 'Polizei gerammt: Sie hält ohne Blaulicht an');
  dauer('Rand', t0);
}

console.log(`Mitverkehr: ${bericht.join(', ')}`);
console.log(fails ? `${fails} FEHLER (${checks} Prüfungen)` : `mitverkehr-test: alles grün (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
