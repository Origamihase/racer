// Prüfstand „Gegenverkehr“: Wer Mini Adam im Ort und auf der Landstraße entgegenkommt, verschwindet nicht vor seinen Augen
// und taucht auch nicht vor ihnen auf. Am Brunnenplatz fährt er links um die Insel (world/xxl/gegenverkehr.js).
//
// Der Eigentümer, 24.12.2026, nach einer Testfahrt: „In der Stadt ist beim Ausparken vom Weihnachtsmarkt einfach der
// Gegenverkehr verschwunden.“ Nachgestellt am alten Stand: Rund um jede Brunneninsel fuhr keiner. Wer ihr auf 28 m nahe
// kam, war in einem Bild weg, und die Parklücke liegt 10 bis 30 m hinter ihr. In 1.281 Fahrten (jeder der 427 Orte,
// dreimal geparkt) verschwand 1.276-mal einer höchstens 20 m vor der Haube, 1.283-mal einer im Innenspiegel, und beim
// Vorrollen tauchte jedes Mal rund 277 m voraus einer auf.
//
// Geparkt wird deshalb in jedem Ort und auch an jedem Startort, mit dem echten Weg in die Lücke (xxl/parkfahrt.js), ohne
// Bild und ohne Welt: Was zählt, ist, wo die Wagen sind. Jede Regel gilt für jeden Wagen in jedem Bild, wer da gerade
// kommt, würfelt der Keim. Zum Schluss eine Folge BrunnenTV in der ganzen Welt mit dem echten xxlStep (main/fahrt.js).
//   node tools/gegenverkehr-test.mjs
import { makeWorld, THREE, G } from './lib/xxlwelt.mjs';

const { zufallKeim } = await import('../src/zufall.js');
const { setSceneContext } = await import('../src/scenes/context.js');
const { xxlStart, xxlStep } = await import('../src/main/fahrt.js');
const { tvRun } = await import('../src/scenes/tv.js');
const { Trip, PROFILES } = await import('../src/game/trip.js');
const { startbar } = await import('../src/game/starts.js');
const { Traffic } = await import('../src/world/traffic.js');
const { Gegenverkehr, GEGEN, oncomingX, inselBahn } = await import('../src/world/xxl/gegenverkehr.js');
const { SQUARE, buchtOf, squareOf, squareXmin, startPlatz } = await import('../src/world/xxl/plan.js');
const { BUCHT } = await import('../src/world/xxl/marktbucht.js');
const { parkfahrt } = await import('../src/world/xxl/parkfahrt.js');
const { crossSection } = await import('../src/world/xxl/roadkit.js');
const { autoTarget } = await import('../src/world/xxl/world.js');
const { backFog } = await import('../src/world/sky.js');
const { CAR_TYPES } = await import('../src/models/vehicles.js');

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
const bericht = [];
const dauer = (name, t0) => bericht.push(`${name} ${f1((performance.now() - t0) / 1000)} s`);

// Wagen ohne Bild, mit den Maßen der echten
const breit = (kind) => CAR_TYPES[kind].half * 2 + 0.12;
const make = (kind) => ({ group: new THREE.Group(), length: CAR_TYPES[kind].L, width: breit(kind) });
/** So viele Bildpunkte breit ist etwas mit w Metern in d Metern Abstand (Cockpit in Full HD, main.js setFov 58°). */
const punkte = (w, d) => (w / d) * (540 / Math.tan((29 * Math.PI) / 180));
const PUNKTE = 5.5; // höchstens so breit ist er, wenn er auftaucht (auch das Wohnmobil)
const DUNST = 0.9; // so dicht ist der Dunst hinter dem Wagen, wenn er verschwindet (sky.js backFog)

// --- die Fahrt -------------------------------------------------------------------------------------------------------
/** Die Parklücke des Orts: wo sie liegt, und in einem Ort ohne, wo sie läge (gleich hinter der Insel, marktbucht.js). */
function lueckeVon(sec) {
  const b = buchtOf(sec, true);
  if (b) return b;
  const q = squareOf(sec);
  const s0 = sec.s0 + Math.round((q ? q.s : startPlatz(sec.place)) - sec.s0) + BUCHT.ab;
  return { s0, s1: s0 + BUCHT.lang };
}

/**
 * Hinfahren (oder, start, dort die Fahrt beginnen), neben der Lücke halten, einparken, 14 s stehen, ausparken, losrollen
 * und weiterfahren. Ergebnis: was dem Gegenverkehr dabei passiert ist.
 */
function parken(ort, { start = false, Verkehr = Gegenverkehr } = {}) {
  zufallKeim(1 + ort * 7 + (start ? 3 : 0));
  const T = new Trip();
  let S = T.s;
  let sec = null;
  if (start) {
    T.reset(G.places[ort].node, ort);
    S = T.s;
    sec = T.cur.sections.find((c) => c.start);
  } else {
    T.setTarget(ort);
    for (let i = 0; i < 90000; i++) {
      sec = T.cur.sections.find((c) => c.kind === 'stadt' && c.place === ort && !c.start);
      if (sec && sec.s0 - S < 1200) break;
      S += 20;
      T.update(S, autoTarget(T, null));
    }
  }
  if (!sec) return null;
  const b = lueckeVon(sec);
  const q = squareOf(sec);
  const g = new Verkehr(null, { make });
  const p = { s: S, x: 9, speed: 0, v: 0, len: 4.69, w: 1.85 };
  const F = { weg: [], auf: [], sprung: [], quer: 0, rempler: 0, am: new Set(), alle: 0, sec, path: T.cur, q };
  const platz = q ? q.s : b.s0 - BUCHT.ab;
  let phase = 'Fahrt';
  let vor = new Map();
  let t = 0;
  const bild = (v) => {
    p.v = v;
    p.speed = Math.abs(v);
    T.update(p.s, p.x);
    F.rempler += g.update(DT, T, p, T.shears(), t).length;
    t += DT;
    const da = new Map(g.cars.map((c) => [c, { s: c.s, x: c.x, v: c.speed, th: Math.atan(c.m) }]));
    for (const [c, a] of vor) {
      const d = a.s - p.s;
      if (!da.has(c)) {
        if (d > 0 || backFog(-d, g.platz) < DUNST) F.weg.push({ d, phase });
        continue;
      }
      const e = da.get(c);
      const weit = Math.hypot(e.s - a.s, e.x - a.x);
      if (weit > Math.max(a.v, e.v) * DT * 1.03 + 0.003) F.sprung.push({ weit, d, phase });
      if (weit > 0.03) F.quer = Math.max(F.quer, (Math.abs(e.th - a.th) / weit) * e.v * e.v);
      if (phase !== 'Fahrt' && Math.abs(e.s - platz) < 30) F.am.add(c);
    }
    for (const [c, e] of da) {
      if (vor.has(c)) continue;
      F.alle++;
      if (punkte(c.w, e.s - p.s) > PUNKTE) F.auf.push({ d: e.s - p.s, phase });
    }
    vor = da;
  };
  // hinfahren: 80 über Land, 50 im Ort, neben der Lücke anhalten
  const halt = (b.s0 + b.s1) / 2;
  let v = start ? 0 : 80 * KMH;
  while (p.s < halt - 0.2) {
    const soll = Math.min((p.s > sec.s0 - 5 ? 50 : 80) * KMH, Math.sqrt(4 * (halt - p.s)) + 0.04);
    v += Math.max(-3 * DT, Math.min(2 * DT, soll - v));
    p.s += v * DT;
    p.x = autoTarget(T, null);
    bild(v);
  }
  const W = parkfahrt(b, p.s, p.x);
  const weg = (name, dauer, pose) => {
    phase = name;
    for (let u = 0; u < dauer; u += DT) {
      const o = pose(u, {});
      p.s = o.u;
      p.x = o.x;
      bild(o.v);
    }
  };
  weg('Einparken', W.ein, W.rein);
  phase = 'in der Lücke';
  // Nach dem Schnitt zum Einkauf sieht die Kamera bis fast 300 m hinter den Wagen.
  g.platz = true;
  for (let i = 0; i < 14 / DT; i++) bild(0);
  g.platz = false;
  weg('Ausparken', W.aus, W.raus);
  // kurz stehen, im Schritt vorrollen, dann weiter
  phase = 'Losfahren';
  v = 0;
  for (let i = 0; i < 40 / DT; i++) {
    const soll = (i < 3 / DT ? 0 : i < 9 / DT ? 3 : 50) * KMH;
    v += Math.max(-3 * DT, Math.min(1.8 * DT, soll - v));
    p.s += v * DT;
    p.x = autoTarget(T, null);
    bild(v);
  }
  return F;
}

/** Alle Orte der Liste, die Ergebnisse zusammen. */
function runde(liste, opt) {
  const R = { orte: 0, ohne: [], weg: [], auf: [], sprung: [], quer: 0, rempler: 0, begegnung: 0, alle: 0, F: [] };
  for (const i of liste) {
    const F = parken(i, opt);
    if (!F) {
      R.ohne.push(G.places[i].name);
      continue;
    }
    R.orte++;
    for (const k of ['weg', 'auf', 'sprung']) for (const e of F[k]) R[k].push({ ...e, ort: G.places[i].name });
    R.quer = Math.max(R.quer, F.quer);
    R.rempler += F.rempler;
    R.alle += F.alle;
    if (F.am.size) R.begegnung++;
    R.F.push(F);
  }
  return R;
}
const wo = (e) => `${e.ort} (${e.phase}): ${f1(Math.abs(e.d), 0)} m ${e.d > 0 ? 'vor ihm' : 'hinter ihm'}`;
const einige = (l) => l.slice(0, 4).map(wo).join('; ');

// --- 1. Parken in jedem Ort und an jedem Startort ----------------------------------------------------------------------
let orte;
{
  const alle = G.places.map((_, i) => i);
  const regeln = (name, R, soll) => {
    ok(R.ohne.length === 0 && R.orte === soll, `${name}: nur ${R.orte} von ${soll} Orten erreicht (ohne ${R.ohne.slice(0, 5).join(', ')})`);
    ok(R.weg.length === 0, `${name}: ${R.weg.length}-mal verschwindet einer, wo man ihn sieht (${einige(R.weg)})`);
    ok(R.auf.length === 0, `${name}: ${R.auf.length}-mal taucht einer auf, der schon breiter als ${f1(PUNKTE)} Bildpunkte ist (${einige(R.auf)})`);
    ok(R.sprung.length === 0, `${name}: ${R.sprung.length}-mal springt einer, statt zu fahren (${einige(R.sprung)})`);
    ok(R.rempler === 0, `${name}: ${R.rempler} Rempler beim Parken`);
    // (er lenkt dort, wo er hinschaut, und so gemütlich wie in jeder Kurve: GEGEN.kurve)
    ok(R.quer <= GEGEN.kurve.lat * 1.05, `${name}: Um die Insel drückt es ihn mit ${f1(R.quer)} m/s² zur Seite (höchstens ${f1(GEGEN.kurve.lat)})`);
    // (sonst prüfte das alles eine leere Straße)
    ok(R.begegnung > R.orte * 0.75, `${name}: Nur in ${R.begegnung} von ${R.orte} Orten kommt am Platz überhaupt jemand vorbei`);
  };
  let t0 = performance.now();
  orte = runde(alle);
  regeln('Parken im Ort', orte, G.places.length);
  dauer(`${orte.orte} Orte`, t0);
  t0 = performance.now();
  const starts = alle.filter(startbar);
  const S = runde(starts, { start: true });
  regeln('Parken am Startort', S, starts.length);
  dauer(`${S.orte} Startorte`, t0);

  // Gegenprobe: der alte Stand. Rund um die Insel fährt keiner, und der nächste taucht 190 bis 280 m voraus auf
  t0 = performance.now();
  class Inselsperre extends Gegenverkehr {
    allowed(path, s) {
      const sec = super.allowed(path, s);
      const q = sec && squareOf(sec);
      return q && Math.abs(s - q.s) < q.r + 28 ? null : sec;
    }
  }
  const probe = alle.filter((i) => i % 10 === 0);
  const { spawn } = GEGEN;
  GEGEN.spawn = [190, 280];
  const A = runde(probe, { Verkehr: Inselsperre });
  GEGEN.spawn = spawn;
  const hier = (liste, wie) => new Set(liste.filter(wie).map((e) => e.ort)).size;
  const vorn = hier(A.weg, (e) => e.d > 0 && e.d < 60);
  const hinten = hier(A.weg, (e) => e.d < 0);
  const neu = hier(A.auf, (e) => e.phase === 'Losfahren');
  ok(Math.min(vorn, hinten, neu) > probe.length / 2, `Gegenprobe (alter Stand): Von ${probe.length} Orten verschwindet nur in ${vorn} einer vor ihm und in ${hinten} einer hinter ihm, in ${neu} taucht beim Losfahren einer auf – die Prüfungen oben sehen den Fehler nicht`);
  dauer('Gegenprobe', t0);
}

// --- 2. Die Bahn um die Insel: Luft auf beiden Seiten, für jede Art in jedem Ort ---------------------------------------
{
  const t0 = performance.now();
  const eng = { insel: { m: Infinity }, rand: { m: Infinity }, mitte: { m: -Infinity } };
  const merke = (k, m, was) => {
    if (k === 'mitte' ? m > eng[k].m : m < eng[k].m) eng[k] = { m, was };
  };
  const arten = [...new Set([...GEGEN.kinds.stadt, ...GEGEN.kinds.land].map(([k]) => k))];
  const B = { x: 0, m: 0 };
  const Q = {};
  let plaetze = 0;
  for (const { sec, path, q } of orte.F) {
    if (!q) continue;
    plaetze++;
    const { sections } = path;
    const i = sections.indexOf(sec);
    const L = q.r + SQUARE.run + 4;
    // linker Rand der gezeichneten Fahrbahn, je Meter
    const links = [];
    for (let k = 0; k <= 2 * L + 16; k++) links.push(crossSection(sec, sections[i - 1], sections[i + 1], q.s - L - 8 + k, Q).aL);
    for (const kind of arten) {
      const l = CAR_TYPES[kind].L / 2;
      const w = breit(kind) / 2;
      for (let ds = -L; ds <= L; ds += 1) {
        inselBahn(q, q.s + ds, oncomingX(sec), B);
        const n = Math.hypot(1, B.m);
        for (const [a, c] of [[l, w], [l, -w], [0, w], [0, -w], [-l, w], [-l, -w]]) {
          const x = B.x + (B.m * a + c) / n;
          const u = ds + (a - B.m * c) / n;
          merke('insel', Math.hypot(x - q.x, u) - q.r, `${kind} in ${G.places[sec.place].name}`);
          merke('rand', x - links[Math.round(u + L + 8)], `${kind} in ${G.places[sec.place].name}`);
          merke('mitte', x, `${kind} in ${G.places[sec.place].name}`);
        }
      }
    }
  }
  const eigene = PROFILES.stadt.lanes.find((l) => l.dir > 0);
  const linie = eigene.x - eigene.w / 2;
  ok(plaetze === G.places.length, `Bahn um die Insel: nur ${plaetze} Plätze geprüft`);
  ok(eng.insel.m > 0.3, `Bahn um die Insel: nur ${f1(eng.insel.m, 2)} m Luft zur Insel (${eng.insel.was})`);
  ok(eng.rand.m > 0.05, `Bahn um die Insel: nur ${f1(eng.rand.m, 2)} m Luft zum linken Bordstein (${eng.rand.was})`);
  ok(eng.mitte.m < linie, `Bahn um die Insel: Er ragt bis ${f1(eng.mitte.m, 2)} über die Mittellinie bei ${f1(linie, 2)} (${eng.mitte.was})`);
  bericht.push(`Luft zur Insel ${f1(eng.insel.m, 2)} m, zum Bordstein ${f1(eng.rand.m, 2)} m (${eng.rand.was})`);
  dauer(`${plaetze} Plätze × ${arten.length} Arten`, t0);
}

// --- 3. Mini Adam steht: Wer kommt, sieht ihn rechtzeitig und fährt dorthin, wohin er schaut ---------------------------
{
  const t0 = performance.now();
  const nach = [...orte.F].sort((a, b) => a.q.r - b.q.r);
  const klein = nach[0];
  const gross = nach[nach.length - 1];
  /**
   * Er steht bei s, x am Platz von F, einer der Art kind kommt von hinter der Insel. Ergebnis: wie nah der ihm kommt, wo
   * er am Ende steht und wie weit seine Front neben seinem Weg liegt.
   */
  const steht = (F, s, x, kind) => {
    const { sec, path, q } = F;
    zufallKeim(5);
    const T = new Trip();
    T.setTarget(sec.place);
    let S = T.s;
    while (T.section !== T.cur.sections.find((c) => c.kind === 'stadt' && c.place === sec.place && !c.start) && S < 4e6) {
      S += 20;
      T.update(S, autoTarget(T, null));
    }
    const hier = T.section;
    const d = hier.s0 - sec.s0;
    const g = new Gegenverkehr(null, { make });
    g.next = Infinity; // (niemand kommt nach)
    const p = { s: s + d, x, speed: 0, v: 0, len: 4.69, w: 1.85 };
    // zurück an seinen Platz (die Fahrt oben hielt am Ortsanfang)
    T.update(p.s, p.x);
    const c = g.spawn(T.cur, q.s + d + q.r + SQUARE.run + 60, hier);
    Object.assign(c, { v: make(kind), kind });
    c.len = c.v.length;
    c.w = c.v.width;
    const E = { rempler: 0, schief: 0, langsam: Infinity, c, p, q: q.s + d, path };
    const war = new THREE.Vector3();
    for (let i = 0; i < 40 / DT && g.cars.length; i++) {
      war.copy(c.v.group.position);
      const vorher = c.s;
      E.rempler += g.update(DT, T, p, T.shears(), i * DT).length;
      if (Math.abs(c.s - E.q) < q.r) E.langsam = Math.min(E.langsam, c.speed);
      if (i < 2 || vorher - c.s < 0.02) continue;
      // Mini Adam steht, also ist die Bewegung im Bild die über der Straße (−z ist voraus, 0 schaut nach voraus)
      const { x: dx, z: dz } = c.v.group.position.clone().sub(war);
      const daneben = Math.atan2(-dx, -dz) - c.v.group.rotation.y;
      E.schief = Math.max(E.schief, Math.abs(Math.atan2(Math.sin(daneben), Math.cos(daneben))));
    }
    E.luft = c.s - p.s - (c.len + p.len) / 2;
    return E;
  };
  for (const F of [klein, gross]) for (const kind of ['klein', 'transporter', 'wohnmobil']) {
    const name = `${G.places[F.sec.place].name} (Insel ${f1(F.q.r)} m), ${kind}`;
    // weit links in der Gegenspur, wo der Bogen um die Insel endet, davor so nah an der Insel, wie er dort links stehen kann
    for (const ds of [2, 10, 16, 24]) {
      const s = F.q.s - F.q.r - ds;
      const x = squareXmin(F.q, s, PROFILES.stadt.xmin);
      const E = steht(F, s, x, kind);
      const frei = E.luft < 0; // vorbeigefahren: Die Bahn war dort schon weit genug links
      ok(E.rempler === 0 && (frei || (E.luft > 0.5 && E.luft < 12)), `${name}: Er steht ${ds} m vor der Insel links (x ${f1(x)}), und der Entgegenkommende ${E.rempler ? 'fährt in ihn hinein' : `hält ${f1(E.luft)} m vor ihm`}`);
      if (ds === 24) ok(!frei, `${name}: Er steht am Ende des Bogens in der Gegenspur, und der andere fährt durch ihn hindurch`);
    }
    // rechts neben der Insel, auf seiner Spur: Da stört er niemanden
    const N = steht(F, F.q.stop, 9, kind);
    ok(N.rempler === 0 && N.luft < -100 && N.langsam > 15 * KMH, `${name}: Er hält rechts neben dem Brunnen, und der andere kommt nicht mehr links vorbei (${f1(N.luft, 0)} m, langsamstes Tempo ${f1(N.langsam / KMH, 0)} km/h)`);
    ok(N.schief < 0.03, `${name}: Um die Insel schaut er bis zu ${f1((N.schief * 180) / Math.PI)}° neben seinen Weg`);
  }
  dauer('Mini Adam steht', t0);
}

// Auch aus der Ankunftsstadt der Überfahrt führt die Gegenfahrbahn
// noch in den Dunst des Rückspiegels. Im Terminal selbst startet niemand.
for (const name of ['Helgoland', 'Sylt', 'London', 'Chicago']) {
  const T = new Trip();
  T.setTarget(ORT(name));
  const an = T.ueberfahrten()[0];
  const p = { s: an.s1 + 15, x: 9, speed: 0, v: 0, len: 4.69, w: 1.85 };
  for (let s = 0; s < an.s0; s += 10) T.update(s, autoTarget(T, null));
  zufallKeim(23);
  const g = new Gegenverkehr(null, { make });
  T.update(an.s1 - 2, 9);
  g.update(DT, T, { ...p, s: T.s }, T.shears());
  ok(!g.cars.length, name + ' Gegenverkehr schon im Terminal');
  T.update(p.s, 9);
  let c, ab, tempo = 0;
  for (let i = 0; i < 75 / DT; i++) {
    g.update(DT, T, p, T.shears(), i * DT);
    c ??= g.cars[0];
    if (!g.cars.includes(c)) break;
    if (c.sec.arrival) tempo = Math.max(tempo, c.speed * 3.6);
    if (c.v.group.visible) ab = p.s - c.s;
  }
  ok(c && !g.cars.includes(c) && ab > 0 && backFog(ab) >= DUNST, name + ' entfernt bei ' + ab + ' m');
  ok(tempo > 0 && tempo <= 50.01, name + ' Tempo im Terminal ' + tempo);
}

// --- 4. BrunnenTV: Während die Kamera außen filmt, ist der Platz leer (main/fahrt.js platzFrei) --------------------------
{
  const t0 = performance.now();
  const W = makeWorld({ traffic: false, gegen: false });
  const { xxl } = W;
  const nichts = () => {};
  const traffic = new Traffic(W.scene, null);
  traffic.nachschub = nichts;
  const gegen = new Gegenverkehr(W.scene, { make });
  const p = { s: 0, x: 9, speed: 0, v: 0, len: 4.69, w: 1.85, setLimits: nichts };
  const tesla = { adam: { root: new THREE.Group() }, cabinLight: { userData: {}, target: { userData: {} } }, setWindow: nichts, seatMegaphone: nichts };
  const m = {
    xxl, traffic, gegen, tesla, pickups: { reset: nichts, applyShear: nichts, group: { visible: false } }, popStand: { reset: nichts }, scenery: { reset: nichts, wechsel: nichts, invalidate: nichts },
    sky: { setSkyline: nichts }, camera: new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 3000), state: 'drive', view: 'cockpit', shownInside: true, startId: null, DEBUG: false, worldT: 0,
    game: { player: p, policeCar: null, clock: 600, streamT: 0, aussen: 15, running: true, dropRoadside: nichts },
  };
  setSceneContext(m);
  zufallKeim(9);
  xxlStart(false);
  const T = xxl.trip;
  const ziel = ORT('Hanau');
  T.setTarget(ziel);
  let q = null;
  for (let i = 0; i < 400 && !q; i++) {
    xxl.advance(p, 200, 20);
    const sec = T.cur.sections.find((c) => c.kind === 'stadt' && c.place === ziel && !c.start);
    if (sec && sec.s0 - p.s < 900) q = squareOf(sec);
  }
  xxl.advance(p, q.stop - p.s, 10);
  p.x = 9;
  const bilder = (n) => {
    for (let i = 0; i < n; i++) {
      m.worldT += DT;
      xxlStep(p, 0, DT);
    }
  };
  const sec = T.section;
  /** Vier Wagen: einer kommt weit vorn, zwei fahren gerade um die Insel, einer ist schon vorbei. */
  const stelle = () => {
    gegen.reset();
    gegen.next = 1e9;
    const l = [150, 14, -16, -60].map((d) => gegen.spawn(T.cur, q.s + d, sec));
    bilder(1);
    return l;
  };
  const da = (l) => l.map((c) => (gegen.cars.includes(c) ? 1 : 0)).join('');
  const blick = (x, y, z, nx, nz) => {
    m.camera.position.set(x, y, z);
    m.camera.lookAt(nx, 1, nz);
  };

  // im Cockpit: Solange das Bild noch dort ist, bleiben sie. Springt es hinaus, sind alle fort, auch die im neuen Bild
  m.view = 'cockpit';
  let l = stelle();
  blick(9, 1.2, 0, 9, -50);
  Object.assign(tvRun, { on: true, inside: true });
  bilder(5);
  ok(da(l) === '1111', `BrunnenTV aus dem Cockpit: Noch im Wagen sind schon welche verschwunden (${da(l)})`);
  blick(9, 3, 60, 6, -60);
  tvRun.inside = false;
  bilder(1);
  ok(gegen.platz, 'Am Platz reicht die Sicht nicht weiter als im Spiegel');
  ok(da(l) === '0000', `BrunnenTV aus dem Cockpit: Das Bild springt auf den Platz, und dort fahren noch welche (${da(l)})`);
  gegen.next = 0;
  bilder(8 / DT);
  ok(gegen.cars.length === 0, `BrunnenTV: Während der Folge kommen ${gegen.cars.length} neue auf den Platz`);
  // danach fährt er weiter, und es kommen wieder welche, von weit vorn
  Object.assign(tvRun, { on: false, inside: false });
  bilder(1);
  ok(!gegen.platz, 'Im Spiegel bleibt die Sichtweite der Außenkamera');
  ok(gegen.cars.length === 1 && gegen.cars[0].s - p.s >= GEGEN.spawn[0] - 1, `BrunnenTV: Nach der Folge kommt niemand mehr (${gegen.cars.length})`);

  // von der Drohne gleitet die Kamera: Wen sie sieht, der fährt weiter, wer aus dem Bild ist, ist fort
  m.view = 'drone';
  l = stelle();
  const z = (d) => p.s - (q.s + d);
  blick(9, 6, 40, 0, z(-10));
  Object.assign(tvRun, { on: true, inside: false });
  bilder(2);
  ok(da(l) === '1110', `BrunnenTV von der Drohne: Wen die Kamera sieht, der bleibt, wer hinter ihr ist, ist fort (${da(l)} statt 1110)`);
  blick(9, 1.5, 0, 60, 0);
  bilder(1);
  ok(da(l) === '0000', `BrunnenTV: Die Kamera dreht sich weg, und es sind noch welche da (${da(l)})`);
  Object.assign(tvRun, { on: false, inside: false });
  bilder(1);
  // BrunnenTV Sport schneidet auch von der Drohne aus hart auf den Platz, dorthin, wo sonst die Wagen fahren
  l = stelle();
  blick(9, 6, 40, 0, z(-10));
  Object.assign(tvRun, { on: true, inside: false, lauf: new THREE.Group() });
  bilder(1);
  ok(da(l) === '0000', `BrunnenTV Sport von der Drohne: Das Bild springt auf den Platz, und dort fahren noch welche (${da(l)})`);
  Object.assign(tvRun, { on: false, inside: false, lauf: null });
  bilder(1);
  dauer('BrunnenTV', t0);
}

// Vom Zubringer in den Startort. Der Nachschub kann wenige Meter vor dem Ortsschild einsetzen.
// Die erste Ziehung legt die Entfernung fest, danach kommt immer derselbe zügige Fahrer.
// Weiter draußen soll er sein Landstraßentempo behalten und erst vor dem Ort sanft bremsen.
{
  const ort = ORT('Teplice');
  const T = new Trip();
  T.reset(G.places[ort].node, ort);
  const schild = T.cur.sections.find((s) => s.start).s1;
  for (const hz of [30, 60, 120]) for (const ab of [1, 9, 55, 120]) {
    const [lo, hi] = GEGEN.spawn;
    const p = { s: schild + ab - 455, x: 9, speed: 0, v: 0, len: 4.69, w: 1.85 };
    T.update(p.s, p.x);
    const name = `Teplice (${hz} Hz, ${ab} m vor dem Ort)`;
    let erster = true;
    const g = new Gegenverkehr(null, { make, rnd: () => {
      if (!erster) return 0.9;
      erster = false;
      return (455 - lo) / (hi - lo);
    } });
    const sh = T.shears();
    g.update(1 / hz, T, p, sh);
    const c = g.cars[0];
    ok(c?.sec.kind === 'zub' && Math.abs(c.sPrev - schild - ab) < 1e-6, `${name}: Der Wagen fehlt am richtigen Startpunkt`);
    if (!c) continue;
    if (ab === 120) ok(c.speed > 90 * KMH, `${name}: Schon weit vor dem Ort nur ${f1(c.speed / KMH)} km/h`);
    let brems = -c.acc;
    for (let i = 1; i < 12 * hz && c.s >= schild; i++) {
      g.update(1 / hz, T, p, sh, i / hz);
      brems = Math.max(brems, -c.acc);
    }
    ok(g.cars.includes(c) && c.s < schild && c.speed <= 50 * KMH + 1e-6, `${name}: bei ${f1(c.s - schild)} m noch ${f1(c.speed / KMH)} km/h`);
    ok(brems <= GEGEN.ease + 0.1, `${name}: bremst mit ${f1(brems)} m/s²`);
  }

  // Spurwechsel am Ortsschild. Die Vorschau zum Bremsen darf den Wagen nicht
  // seitlich versetzen, besonders wenn er dicht vor dem Ort anhält.
  const stadt = oncomingX(T.cur.sections.find((s) => s.start));
  const land = oncomingX(T.cur.sections.find((s) => s.s0 === schild));
  const neigung = (land - stadt) / GEGEN.taper;
  for (const hz of [30, 60, 120]) for (const warten of [false, true]) {
    const p = { s: schild - (warten ? 6.6 : 34), x: warten ? 5.5 : 9, speed: 0, v: 0, len: 4.69, w: 1.85 };
    T.update(p.s, p.x);
    const g = new Gegenverkehr(null, { make, rnd: () => 0.71 });
    const sh = T.shears();
    const c = g.spawn(T.cur, schild + 60, g.allowed(T.cur, schild + 60));
    g.next = Infinity;
    let versatz = 0, rempler = 0;
    for (let i = 0; i < 12 * hz && c.speed > 0 && c.s > schild - 5; i++) {
      rempler += g.update(1 / hz, T, p, sh, i / hz).length;
      if (Math.abs(c.s - schild) > 2) continue;
      const mitte = (stadt + land) / 2 + (c.s - schild) * neigung;
      versatz = Math.max(versatz, Math.abs(c.x - mitte), Math.abs(c.x - g.fuerKamera(T.cur)[0].querIn(0)));
    }
    const name = `Teplice (${hz} Hz, ${warten ? 'anhalten' : 'durchfahren'})`;
    ok(!rempler && (warten ? !c.speed && Math.abs(c.s - schild) < 2 : c.s < schild), `${name}: Ortseinfahrt verfehlt`);
    ok(versatz < 1e-6, `${name}: versetzt um ${f1(1000 * versatz, 2)} mm`);
  }

  // Der Spieler steht über der Grenze. Die engste Stelle beim Vorbeifahren
  // kann auf der anderen Seite des Schilds liegen als seine Fahrzeugmitte.
  for (const ds of [-0.2, 0.2]) for (const zugabe of [-0.015, 0.032]) {
    const p = { s: schild + ds, x: 9, speed: 0, v: 0, len: 4.69, w: 1.85 };
    const g = new Gegenverkehr(null, { make, rnd: () => 0.71 });
    const c = g.spawn(T.cur, p.s + 60, g.allowed(T.cur, p.s + 60));
    g.next = Infinity;
    const halb = (c.len + p.len) / 2;
    const spur = (stadt + land) / 2 + ds * neigung + halb * Math.abs(neigung);
    p.x = spur + (c.w + p.w) / 2 + GEGEN.clear + zugabe;
    T.update(p.s, p.x);
    const sh = T.shears();
    let rempler = 0;
    for (let i = 0; i < 12 * 60 && c.speed > 0 && c.s > p.s - halb; i++) rempler += g.update(1 / 60, T, p, sh, i / 60).length;
    ok(!rempler && (zugabe < 0 ? !c.speed && c.s > p.s + halb : c.s <= p.s - halb),
      `Teplice bei ${f1(ds)} m und ${f1(100 * (GEGEN.clear + zugabe))} cm Luft: muss ${zugabe < 0 ? 'anhalten' : 'vorbeifahren'}`);
  }
}

if (fails) {
  console.error(`${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`Gegenverkehr ok: ${checks} Prüfungen (${bericht.join(' · ')})`);
