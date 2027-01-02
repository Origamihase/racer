// #541. Wo hinter der Ausfahrt die Gegenspur endet, fuhr der Gegenverkehr
// geradeaus über den Asphaltrand und verschwand im Bild. Die Begegnung auf
// der Landstraße davor soll dieselbe bleiben.
//   node tools/gegenabbiegen-test.mjs
import assert from 'node:assert/strict';
import { DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { kalender } from '../src/world/jahreszeit.js';
import { STRIDE, TYPES } from '../src/world/xxl/forest.js';
import { pflanzGeo } from '../src/world/xxl/pflanzen.js';
import { XxlWorld } from '../src/world/xxl/world.js';
import { Player } from '../src/game/player.js';
import { SteerKeys } from '../src/input.js';
import { Trip } from '../src/game/trip.js';
import { findPlace } from '../src/map/graph.js';
import { secLinks } from '../src/map/linksverkehr.js';
import { CAR_TYPES } from '../src/models/vehicles.js';
import { hashString, mulberry32 } from '../src/util.js';
import { backFog } from '../src/world/sky.js';
import { makeStream } from './stream-sim.mjs';
import { gegenRempler } from '../src/game/game.js';
import { frontalCost, REPARATUR } from '../src/data.js';
import { bogenKontakt } from '../src/world/xxl/gegenbogen.js';
import { Gegenverkehr, GEGEN, oncomingX } from '../src/world/xxl/gegenverkehr.js';
import { autoTarget, limitsFor } from '../src/world/xxl/plan.js';
import { stubOf, VIS } from '../src/world/xxl/roadkit.js';
import { zufallKeim } from '../src/zufall.js';

const orte = ['Hanau', 'Leuna', 'Frankfurt am Main', 'Kassel', 'Fulda', 'Eisenach', 'Berlin', 'München'];
const make = (k) => ({
  group: new Group(), length: CAR_TYPES[k].L, width: 2 * CAR_TYPES[k].half + 0.12,
  setBlink(dir) { this.blink = dir; },
});

function ausfahrt(name, ab, tempo, keim) {
  const t = new Trip({ rng: mulberry32(44) });
  const ziel = findPlace(name);
  assert.notEqual(ziel, -1);
  t.setTarget(ziel);
  for (let i = 0; i < 80000; i++) {
    const l = t.cur.sections;
    const rampe = l.find((q, j) => q.kind === 'ramp' && l[j + 1]?.kind === 'zub' && l[j + 1].place === ziel);
    if (rampe && t.s >= rampe.s0) {
      const start = rampe.s1 + ab;
      while (t.s + 10 < start) t.update(t.s + 10, 9);
      t.update(start, 9);
      const land = t.section;
      assert.equal(land.s0, rampe.s1);
      const p = { s: t.s, x: 9, len: 4.69, w: 1.85, v: tempo / 3.6, speed: tempo / 3.6 };
      // Die Zeitmessung vergleicht dieselben Fahrer wie auf 282837f6.
      // Bei den Sichtproben würfelt die Rüttel-Probe den Gegenverkehr neu.
      zufallKeim(keim ?? 23);
      const rnd = keim === undefined ? undefined : mulberry32(hashString('gegenverkehr') ^ keim);
      return { t, p, land, g: new Gegenverkehr(null, { make, rnd }), st: stubOf(land, rampe, null) };
    }
    t.update(t.s + 20, autoTarget(t));
  }
  assert.fail('Keine Ausfahrt vor ' + name);
}

// --- Unveränderte Begegnungen -----------------------------------------------------------------------------------------
// Bild bei gleicher Höhe und wenn auch die Heckstoßstangen aneinander vorbei sind, bei 20 Hz.
// Je eine Zeile für 30, 50 und 80 km/h, Spalten nach den sechs Keimen. In Kassel hat der
// Zubringer 820 statt 450 m, der erste Wagen kommt dort schon mit Landstraßentempo entgegen.
const kurz = [
  '494/497 431/434 480/483 391/393 447/450 359/361',
  '411/414 367/370 403/405 332/334 373/376 302/305',
  '327/329 299/301 322/324 269/271 298/300 244/246',
];
const lang = [
  '406/409 342/345 390/393 322/324 374/377 313/316',
  '339/342 293/295 328/330 274/276 313/315 264/267',
  '272/274 240/242 264/267 225/226 251/253 214/216',
];

function begegnung(name, tempo, keim) {
  const { p, t, g } = ausfahrt(name, 1, tempo, keim);
  const stadt = t.cur.sections.find((q) => q.kind === 'stadt' && q.s1 > p.s);
  const dt = 1 / 20;
  let erster, mitte, vorbei;
  for (let i = 1; i <= 2000; i++) {
    if (stadt) p.v = Math.min(p.v, Math.sqrt((50 / 3.6) ** 2 + 5 * Math.max(0, stadt.s0 - p.s - 10)));
    p.speed = p.v;
    p.s += p.v * dt;
    t.update(p.s, p.x, p.speed);
    assert.equal(g.update(dt, t, p, t.shears(), (i - 1) * dt).length, 0);
    erster ??= g.cars[0];
    if (!erster) continue;
    if (!g.cars.includes(erster)) {
      assert.ok(vorbei, name + ' vor der Begegnung verschwunden');
      return mitte + '/' + vorbei;
    }
    // Bei dieser Fahrt ist die Einmündung längst außer Sicht, bis der
    // Wagen dort ankäme. Auch hinter uns soll er nicht dafür blinken.
    assert.ok(!erster.v.blink, name + ' blinkt auf freier Strecke');
    if (erster.s <= p.s) mitte ??= i;
    if (erster.s <= p.s - (p.len + erster.len) / 2) vorbei ??= i;
  }
  assert.fail('Keine Begegnung vor ' + name);
}

for (const name of orte) {
  for (const [j, tempo] of [30, 50, 80].entries()) {
    const ist = [1, 3, 7, 23, 87, 97].map((k) => begegnung(name, tempo, k));
    assert.equal(ist.join(' '), (name === 'Kassel' ? lang : kurz)[j], name + ' bei ' + tempo + ' km/h');
  }
}
console.log('144 Begegnungen auf das Bild genau.');

// Vor der Einmündung kann der Bug des entgegenkommenden Wagens noch frei sein,
// obwohl sich die Rechtecke schon im vorigen Bild überdeckten. Die Zeit pro
// Schritt entspricht dem längsten Teilschritt in main.js, auch bei einem Ruckler.
function rempler(keim, start, abstand, { boost = 0, lenken = abstand, wertung = true, frontal = true } = {}) {
  const { t, g } = ausfahrt('Hanau', start, 0, keim);
  const p = new Player(), lim = {}, dt = 1 / 20;
  p.reset({ boost });
  p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: false });
  p.s = p.sFar = t.s;
  p.x = 9;
  p.speed = 0;
  limitsFor(t, lim);
  p.setLimits(lim);
  g.update(dt, t, p, t.shears(), 0);
  const c = g.cars[0];
  let stoss = 0;
  for (let i = 1; i < 45 / dt; i++) {
    const d = c.s - p.s;
    const steer = !stoss && d <= lenken ? -1 : 0;
    const throttle = !stoss && d <= abstand ? 1 : 0;
    p.update(dt, { steer, throttle, brake: 0 }, { wet: 0, reverse: true });
    t.update(p.s, p.x, p.speed);
    limitsFor(t, lim);
    p.setLimits(lim);
    for (const e of g.update(dt, t, p, t.shears(), i * dt)) {
      assert(!stoss, 'Derselbe Stoß zählt mehrfach');
      assert(c.bogen?.weg < 0 && c.m);
      assert.equal(e.headOn, frontal, 'Stoß beim Ausholen falsch zugeordnet');
      assert.equal(p.collide(e, wertung), wertung);
      if (!frontal) {
        assert.equal(e.zone, 'left', 'Spätes Einscheren bleibt ein Streifer');
        assert(p.speed > 0);
        return;
      }
      assert.equal(p.speed, 0);
      stoss = i;
    }
    if (!stoss) continue;
    assert(p.x >= lim.left, 'Der Stoß schiebt den Spieler über den linken Rand');
    assert(c.s - p.s >= (c.len + p.len) / 2, 'Die Wagen schieben sich ineinander');
    if ((i - stoss) * dt >= 1.4) return;
  }
  assert.fail('Rempler ausgeblieben');
}
rempler(23, 1, 90);
rempler(1, 1, 88, { boost: 2, wertung: false });
rempler(23, 14, 42, { boost: 2, lenken: 28 });
rempler(1, 14, 13, { frontal: false });

// Auf der Geraden 182 m hinter der Rampe. Der Spieler lenkt nach links,
// beim Gegenlenken wieder nach rechts. Abstand der Mitten in m.
function knappVorbei(lenken, wertung, keim = 1, ab = 90, gegenlenken = -Infinity, gang = 'D') {
  const { t, g } = ausfahrt('Hanau', 182, 0, keim);
  const p = new Player(), lim = {}, dt = 1 / 20;
  p.reset({ boost: 0 });
  p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: false });
  p.s = p.sFar = t.s;
  p.x = 9;
  p.speed = 0;
  limitsFor(t, lim);
  p.setLimits(lim);
  g.update(dt, t, p, t.shears(), 0);
  const c = g.cars[0];
  g.next = Infinity;
  for (let i = 1; i < 50 / dt; i++) {
    const d = c.s - p.s;
    if (d < -8) return 'frei';
    const steer = d <= gegenlenken ? 1 : d <= lenken ? -1 : 0;
    const pedal = d <= ab ? 1 : 0;
    p.update(dt, { steer, throttle: gang === 'D' ? pedal : 0, brake: gang === 'R' ? pedal : 0 }, { wet: 0, reverse: true });
    t.update(p.s, p.x, p.speed);
    limitsFor(t, lim);
    p.setLimits(lim);
    const [e] = g.update(dt, t, p, t.shears(), i * dt);
    if (!e) continue;
    assert.equal(p.gear, gang);
    const vorher = p.speed;
    assert.equal(p.collide(e, wertung), wertung);
    assert(p.speed <= vorher, 'Der Gegenverkehr gibt dem Spieler Schub');
    return e.zone;
  }
  assert.fail('Keine Begegnung');
}
for (const wertung of [true, false]) {
  assert.equal(knappVorbei(13.6, wertung), 'frei');
  assert.equal(knappVorbei(16, wertung), 'left');
  assert.equal(knappVorbei(26, wertung), 'front');
  assert.equal(knappVorbei(28.8, wertung, 3, 60, 12.8), 'frei');
  assert.equal(knappVorbei(17.4, wertung, 28, 40, 2.8), 'left');
  // Beim Zurücksetzen übersah die gerade Box den SUV und meldete beim
  // Kompaktwagen einen Frontalstoß drei Schritte vor dem echten Streifer.
  assert.equal(knappVorbei(23.4, wertung, 28, 60, -3.1, 'R'), 'left');
  assert.equal(knappVorbei(21, wertung, 7, 90, -4.5, 'R'), 'left');
}

// --- Aus dem Stand, vorwärts und rückwärts ----------------------------------------------------------------------------
function abgang(name, ab, tempo, zurueck = false) {
  const { p, t, land, g, st } = ausfahrt(name, ab, tempo);
  const dt = 1 / 15;
  let erster, sichtbar;
  for (let i = 0; i < 90 / dt; i++) {
    if (zurueck) p.v = Math.max(-4.2, p.v - 2 * dt);
    p.s = Math.max(land.s0 + Math.max(1, ab - 200), p.s + p.v * dt);
    p.speed = Math.abs(p.v);
    t.update(p.s, p.x, p.speed);
    assert.equal(g.update(dt, t, p, t.shears(), i * dt).length, 0);
    erster ??= g.cars[0];
    if (!erster) continue;
    if (!g.cars.includes(erster)) return sichtbar;
    sichtbar = erster.v.group.visible && backFog(p.s - erster.s) < 0.9 && erster.x + erster.len / 2 > st.x1;
  }
  assert.fail('Kein Abgang in ' + name + ' bei ' + ab + ' m');
}

const fehler = [];
for (const name of orte) {
  for (const probe of [[15, 0], [15, 5], [15, 30], [15, 80], [90, 0], [170, 0], [170, 0, true], [250, 0, true], [360, 0], [385, 0, true], [420, 60]]) {
    if (abgang(name, ...probe)) fehler.push(name + ' ' + probe.join('/'));
  }
}
assert.equal(fehler.length, 0, fehler.length + ' sichtbare Abgänge in 88 Versuchen, darunter ' + fehler.slice(0, 3).join(', '));

// --- Stehender Tesla in der Mündung und knapp daneben ---------------------------------------------------------------
// Vor allem das Heck des Wohnmobils braucht Platz. Stellte man in Hanau
// den Tesla bei x = 7,75 m ab, war die gerade Fahrspur frei, am Bogen
// schrammte das Wohnmobil beim Ausschwenken trotzdem an der Fahrertür.
function hindernis(name, ab, x, art) {
  const { t, p, g, land, st } = ausfahrt(name, ab, 0);
  p.x = x;
  t.update(p.s, x, 0);
  const zufall = g.rnd;
  let erster = true;
  g.rnd = () => {
    if (!erster) return zufall();
    erster = false;
    return art === 'wohnmobil' ? 0.999 : 0;
  };
  const auto = g.spawn(t.cur, land.s0 + 155, land);
  assert.equal(auto.kind, art);
  g.rnd = zufall;
  g.next = Infinity;
  const dt = 1 / 20;
  const sch = t.shears();
  let halt, gesperrt, blinkt = false, quer = false;
  const mussWarten = x < 8;
  const wo = [name, ab, x, art].join(' ');
  for (let i = 0; i < 50 / dt; i++) {
    if (halt && i > halt + 5 / dt) p.x = Math.min(9, p.x + 1.5 * dt);
    const vorher = [p.s, p.speed, p.v, p.x];
    assert.equal(g.update(dt, t, p, sch, i * dt).length, 0, 'Rempler ' + wo);
    assert.deepEqual([p.s, p.speed, p.v, p.x], vorher, 'Spieler bewegt ' + wo);
    if (!g.cars.includes(auto)) {
      assert.equal(!!halt, mussWarten, 'Warten ' + wo);
      assert.ok(blinkt && quer && auto.x + auto.len / 2 <= st.x1, 'Abbiegen ' + wo);
      return;
    }
    assert.ok(auto.v.group.visible, 'Nicht mehr zu sehen ' + wo);
    if (auto.speed === 0 && !halt) {
      halt = i;
      gesperrt = auto.s;
      assert.ok(auto.s > p.s + (p.len + auto.len) / 2, 'Kein Platz ' + wo);
    }
    if (halt && i <= halt + 5 / dt) assert.equal(auto.s, gesperrt, 'Kriecht weiter ' + wo);
    if (auto.v.blink === 1 && auto.s > st.b) blinkt = true;
    if (auto.x < 0) {
      assert.ok(auto.s > st.s && auto.s < st.s + st.w / 2, 'Neben der Spur ' + wo);
      quer = true;
    }
  }
  assert.fail('Wagen bleibt stehen ' + wo);
}

for (const name of orte) {
  for (const typ of ['klein', 'wohnmobil']) {
    hindernis(name, 15, 5.5, typ);
    hindernis(name, 15, 7.25, typ);
    hindernis(name, 15, 9, typ);
  }
  hindernis(name, 16, 7.75, 'wohnmobil');
}
console.log('56 Fahrten an der Mündung, davon 40 mit belegter Spur.');

// Alle acht Grundrisse, einschließlich der Mitte der inneren Längsseite.
// Die vier Ecken allein könnten auf der Straße stehen und das Hinterrad im Gras.
// In London spiegelt der Renderer Fahrbahn, Wagen und Blinker gemeinsam.
function fahrweg(name, art, los) {
  const { t, p, g, land, st } = ausfahrt(name, 15, 0, 7);
  assert.equal(secLinks(land), name === 'London');
  const rnd = g.rnd;
  let zuege = 0;
  g.rnd = () => zuege++ ? rnd() : los;
  const c = g.spawn(t.cur, land.s0 + 155, land);
  assert.equal(c.kind, art);
  g.next = Infinity;
  const dt = 1 / 30;
  const sch = t.shears();
  const anfang = zuege;
  const mid = VIS.land.mid;
  let blinkt = false;
  let heck, mitte;
  for (let i = 1; i <= 40 / dt; i++) {
    assert.equal(g.update(dt, t, p, sch, i * dt).length, 0);
    // Ein Los für den üblichen Blick nach dem nächsten Wagen je Bild.
    assert.equal(zuege, anfang + i);
    if (!g.cars.includes(c)) {
      assert.ok(blinkt && c.x + c.len / 2 <= st.x1);
      assert.equal(c.v.blink, 0);
      return { t, land, st, heck, mitte };
    }
    heck = c.x + c.len / 2;
    mitte = c.s;
    if (c.v.blink === 1 && c.s > st.b) blinkt = true;
    if (c.x < 4) assert.ok(c.speed < 4, 'Zu schnell um die Ecke');
    const winkel = Math.atan(c.m);
    const sin = Math.sin(winkel), cos = Math.cos(winkel);
    assert.ok(c.x + (c.w * cos + c.len * Math.abs(sin)) / 2 < mid.x - mid.w / 2, 'Schwenkt über die Mittellinie');
    assert.ok(c.s - (c.len * cos + c.w * Math.abs(sin)) / 2 > st.s, 'Schneidet die Gegenfahrbahn');
    // Nächster Punkt der rechten Flanke zum Mittelpunkt der Eckausrundung.
    const dx = c.x - c.w / 2 * cos - (st.far - st.R);
    const ds = st.b - (c.s + c.w / 2 * sin);
    const u = Math.max(-c.len / 2, Math.min(c.len / 2, dx * sin - ds * cos));
    const abstand = Math.hypot(Math.max(0, dx - u * sin), Math.max(0, ds + u * cos));
    assert.ok(abstand >= st.R, art + ' schneidet die Innenecke');
  }
  assert.fail('Einmündung nicht verlassen ' + art);
}

const summe = GEGEN.kinds.land.reduce((s, [, w]) => s + w, 0);
{
  let gewicht = 0;
  for (const [art, w] of GEGEN.kinds.land) {
    for (const name of ['Hanau', 'London']) fahrweg(name, art, (gewicht + w / 2) / summe);
    gewicht += w;
  }
}

// Am Straßenende bleiben die Büsche niedrig. Auch bei kahlen Laubbäumen
// müssen die Fichten und das Unterholz das letzte Bild des Wohnmobils decken.
{
  const { t, land, st, heck, mitte } = fahrweg('Kassel', 'wohnmobil', 0.9999);
  const i = t.cur.sections.indexOf(land);
  const welt = Object.create(XxlWorld.prototype);
  welt.towns = { kalender: kalender(new Date(2027, 0, 14)) };
  const args = [land, t.cur.sections[i - 1], t.cur.sections[i + 1], { a: land.s0, b: land.s0 + 55, curve: false }, []];
  const ctx = welt.randVon(t.cur, ...args);
  const pflanzen = [];
  welt.planProps(pflanzen, mulberry32(7), ctx, ...args);
  const stoff = new MeshBasicMaterial({ side: DoubleSide });
  const wald = [];
  for (let j = 0; j < pflanzen.length; j += STRIDE) {
    const [typ, x, y, s, b, h, d, r] = pflanzen.slice(j, j + STRIDE);
    if (Math.abs(x - st.x1) > 8 || Math.abs(s - st.s) > 8) continue;
    const art = TYPES[typ];
    if (art !== 'bush' && art !== 'conifer') continue;
    if (art === 'bush') assert.ok(h <= Math.min(b, d) * 4 / 3, 'Langgezogener Busch');
    const geo = pflanzGeo(art).clone();
    const nah = geo.userData.formen[0];
    geo.setDrawRange(nah.start, nah.count);
    const m = new Mesh(geo, stoff);
    m.position.set(x, y, st.s - s);
    m.scale.set(b, h, d);
    m.rotation.y = r;
    m.updateMatrixWorld();
    wald.push(m);
  }
  const blick = new Raycaster();
  const { H, half } = CAR_TYPES.wohnmobil;
  for (const ab of [1, 5, 10, 15, 20, 35, 60, 90]) for (const hoehe of [1.3, 3.3, 5.1]) {
    const von = new Vector3(9, hoehe, st.s - land.s0 - ab);
    for (const seite of [-half, 0, half]) for (const y of [0.4, H / 2, H]) {
      const bis = new Vector3(heck, y, st.s - mitte + seite);
      blick.far = von.distanceTo(bis);
      blick.set(von, bis.sub(von).normalize());
      assert.ok(blick.intersectObjects(wald, false).length, 'Wohnmobil sichtbar bei ' + [ab, hoehe, seite, y]);
    }
  }
}

// Bremst der Spieler noch vor dem Ende der Sichtweite, bleibt die Einmündung
// im Rückspiegel. Mit gleichbleibendem Spielertempo gerechnet begann das
// Wohnmobil viel zu spät zu bremsen.
{
  const { g, t, p, land } = ausfahrt('Hanau', 5, 80);
  g.rnd = () => 0.999;
  const c = g.spawn(t.cur, land.s0 + 155, land);
  assert.equal(c.kind, 'wohnmobil');
  g.next = Infinity;
  const dt = 1 / 30;
  for (let i = 0; i < 15 / dt; i++) {
    const v = p.v;
    if (i * dt >= 3.3) p.v = Math.max(0, v - 7 * dt);
    p.lonAcc = (p.v - v) / dt;
    p.speed = p.v;
    p.s += p.v * dt;
    t.update(p.s, p.x, p.speed);
    g.update(dt, t, p, t.shears(), i * dt);
    if (c.x < 5.5) break;
  }
  assert.ok(c.x < 5.5 && c.speed < 4, 'Wohnmobil lenkt mit ' + (3.6 * c.speed).toFixed(1) + ' km/h ein');
}

// Die Vorschau für die Kamera des Abspanns darf einen abgebogenen Wagen
// nicht zurück auf die Hauptstraße versetzen. Die Blickprobe bewegt ihn
// in der Seitenstraße noch eine halbe Sekunde weiter.
{
  const { g, t, p } = ausfahrt('Hanau', 15, 0);
  const dt = 1 / 30;
  let c;
  const sch = t.shears();
  for (let i = 0; i < 90 / dt; i++) {
    g.update(dt, t, p, sch, i * dt);
    c ??= g.cars[0];
    if (c?.x < -7) break;
  }
  assert.ok(c?.x < -7);
  const bild = g.fuerKamera(t.cur).find((q) => q.v === c.v);
  assert.ok(Math.abs(bild.querIn(0) - c.x) < 0.001, 'Die Kamera sieht den Abbieger in der alten Spur');
  const ziel = bild.querIn(0.5);
  for (let i = 0; i < 15; i++) g.update(dt, t, p, sch);
  assert.ok(Math.abs(ziel - c.x) < 0.01 && Math.abs(bild.speed) < 0.01, 'Kamera schätzt den Fahrweg falsch');
  assert.ok(Math.abs(bild.w - c.len) < 0.01 && Math.abs(bild.len - c.w) < 0.01, 'Heck in der Kamera fehlt');
}

// #541. Echte Anfahrt mit abklingendem Lenkeinschlag in Hanau und gerade
// mit Tempomat in Kassel. Ein tieferer Schritt darf aus einem Streifer
// keinen Frontalunfall machen oder umgekehrt.
function schadenswertung(hz, { ab, lenk, breite, rest = 0, frontal, zaehlt = true }) {
  const tempo = breite === undefined ? 0 : 100;
  const { t, g, land } = ausfahrt(tempo ? 'Kassel' : 'Hanau', 182, tempo, 23);
  const { game } = makeStream({ seed: 4, endless: true });
  const p = game.player, lim = {}, dt = 1 / hz;
  p.reset({ boost: 0 });
  p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: true });
  p.s = p.sFar = t.s;
  p.x = 9;
  p.speed = p.cruiseSet = tempo / 3.6;
  limitsFor(t, lim);
  p.setLimits(lim);
  g.update(dt, t, p, t.shears(), 0);
  const c = g.cars[0];
  g.next = Infinity;
  if (tempo) {
    p.x = oncomingX(land) + (p.w + c.w) / 2 - breite;
    p.yaw = p.yaw1 = rest;
  }
  const start = p.x;
  let gas = 0;
  for (let i = 1; i <= 45 * hz; i++) {
    if (!tempo && c.s - p.s <= ab) gas++;
    const steer = gas && gas <= Math.round(lenk * hz) ? -1 : 0;
    p.update(dt, { steer, throttle: gas ? 1 : 0, brake: 0 }, { wet: 0, reverse: true });
    t.update(p.s, p.x, p.speed);
    limitsFor(t, lim);
    p.setLimits(lim);
    const [e] = g.update(dt, t, p, t.shears(), i * dt);
    if (tempo) assert.equal(p.x, start);
    if (!e) {
      if (c.s - p.s < -9) break;
      continue;
    }
    assert.ok(e.closing * 3.6 >= 90 && Math.abs(p.yaw) * p.len < 0.01);
    assert.ok(bogenKontakt(p, c, e.dx, e.ds), 'Die Ecken sind noch frei');
    assert.equal(e.headOn, frontal, `${t.section.kind} bei ${hz} Hz, ${lenk ?? breite}`);
    const vorher = game.interim().money;
    gegenRempler(game, p, [e], zaehlt);
    const preis = frontal ? frontalCost(e.closing * 3.6) : REPARATUR.bump;
    assert.equal(vorher - game.interim().money, zaehlt ? preis : 0);
    assert.equal(e.zone, frontal ? 'front' : 'left');
    assert.equal(p.hits, zaehlt ? (frontal ? 2 : 1) : 0);
    assert.equal(p.speed === 0, frontal);
    return;
  }
  assert.ok(breite === 0.07 && c.s < p.s - 9 && p.hits === 0, 'Kontakt fehlt');
}
for (const hz of [20, 40, 60, 120]) {
  for (const zaehlt of [false, true]) {
    for (const [ab, lenk, frontal] of [[185, 0.95, false], [175, 1, false], [175, 1.05, true], [175, 1.2, true]]) {
      schadenswertung(hz, { ab, lenk, frontal, zaehlt });
    }
  }
  for (const rest of [0, 1e-8]) for (const breite of [0.07, 0.085, 0.25, 0.8, 1.05]) {
    schadenswertung(hz, { breite, rest, frontal: breite >= 0.8 });
  }
}
console.log('72 Begegnungen mit Werkstattrechnung in Hanau und Kassel geprüft.');

// Auch während noch gelenkt wird, muss derselbe Tastendruck bei 20, 30,
// 60 und 120 Bildern pro Sekunde gleich gewertet werden. Das spätere,
// kürzere Lenken streift nur den Kotflügel.
function lenktreffer(hz, von, bis, frontal, zaehlt) {
  const { t, g } = ausfahrt('Kassel', 182, 85, 23);
  const { game } = makeStream({ seed: 4, endless: true });
  const p = game.player, lim = {}, dt = 1 / hz;
  p.reset({ boost: 0 });
  p.configure({ laneAssist: 'aus', curveAssist: 'aus', cruise: true });
  p.s = p.sFar = t.s;
  p.x = 9;
  p.speed = p.cruiseSet = 85 / 3.6;
  limitsFor(t, lim);
  p.setLimits(lim);
  g.update(0, t, p, t.shears(), 0);
  assert.equal(g.cars[0].kind, 'klein');
  g.next = Infinity;
  const keys = new SteerKeys(), steerLog = [];
  keys.press('ArrowLeft', -1, von);
  keys.release('ArrowLeft', bis);
  const lage = hz + ' Hz, Pfeil links von ' + von + ' bis ' + bis + ' ms';
  for (let i = 1; i <= 20 * hz; i++) {
    keys.take((i - 1) * 1000 / hz, i * 1000 / hz, steerLog);
    p.update(dt, { steer: keys.taken, steerKey: keys.taken, steerLog, throttle: 0, brake: 0 }, { wet: 0, reverse: true });
    assert.ok(!p.events.some((e) => e.type === 'rail'), lage);
    t.update(p.s, p.x, p.speed);
    limitsFor(t, lim);
    p.setLimits(lim);
    const [e] = g.update(dt, t, p, t.shears(), i * dt);
    if (!e) continue;
    assert.ok(Math.abs(p.yaw) * p.len >= 0.01 && e.closing * 3.6 >= 90, lage);
    assert.ok(bogenKontakt(p, g.cars[0], e.dx, e.ds), lage);
    assert.equal(e.headOn, frontal, lage);
    const vorher = game.interim().money;
    gegenRempler(game, p, [e], zaehlt);
    const preis = frontal ? frontalCost(e.closing * 3.6) : REPARATUR.bump;
    assert.equal(vorher - game.interim().money, zaehlt ? preis : 0, lage);
    assert.equal(e.zone, frontal ? 'front' : 'left', lage);
    assert.equal(p.hits, zaehlt ? (frontal ? 2 : 1) : 0, lage);
    assert.equal(p.speed === 0, frontal, lage);
    return;
  }
  assert.fail('Kein Kontakt bei ' + lage);
}
for (const hz of [20, 30, 60, 120]) for (const zaehlt of [true, false]) {
  lenktreffer(hz, 10000, 10600, true, zaehlt);
  lenktreffer(hz, 10050, 10500, false, zaehlt);
}
console.log('16 Begegnungen beim Lenken in den Gegenverkehr mit und ohne Wertung geprüft.');
