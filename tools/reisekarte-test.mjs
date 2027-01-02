// Von den fünf Reisegebieten über die Überfahrt bis zur Bilderleiste im Abspann.
import assert from 'node:assert/strict';
import { calls, ctx2d, node, all, installDom } from './lib/fakedom.mjs';
import { places, findPlace, edges } from '../src/map/graph.js';
import { project, PLACE_BY_INDEX, THEMES, bucketOf, bucketScale, dotRadius, menuLayoutOf, worldBucket } from '../src/map/mapview.js';
import { travelAreas, drawMapLabels, tripLabels } from '../src/ui/maplabels.js';
import { MapScreen, automatSeite } from '../src/ui/mapscreen.js';
import { hatAutomat } from '../src/world/xxl/kaugummi.js';
import { Menus } from '../src/ui/menus.js';
import { NaviScreen } from '../src/map/navview.js';
import { drawCompactNavi } from '../src/ui/drone-hud.js';
import { fountainName } from '../src/world/kit/layout.js';
import { MapDemo } from './mapdemo.mjs';

installDom();
globalThis.window = { devicePixelRatio: 1 };
globalThis.requestAnimationFrame = () => 1;

const hanau = findPlace('Hanau');
const tokio = findPlace('Tokio');
const areas = travelAreas([hanau, tokio, hanau]);
assert.equal(areas.reduce((n, a) => n + a.count, 0), places.length);
assert.equal(areas.reduce((n, a) => n + a.flights.size, 0), edges.filter((e) => e.kind === 'flug').length);
assert.deepEqual(areas.filter((a) => a.active).map((a) => a.title), ['Europa', 'Japan']);
assert.equal(areas.reduce((n, a) => n + a.visited, 0), 2);
assert.equal(travelAreas(places.map((p) => p.i)).every((a) => a.count === a.visited), true);

const k = new MapScreen();
k.card = node('div');
k.placed = true;
for (const [width, height] of [[320, 568], [390, 844], [640, 360], [844, 390], [1920, 1080]]) {
  k.root = { getBoundingClientRect: () => ({ width, height }) };
  k.canvas = node('canvas');
  k.resize();
  k.zoomBy(0.001);
  const { x, y, s } = k.fly;
  assert.ok(worldBucket(bucketOf(s)));
  Object.assign(k, { x, y, scale: s, fly: null });
  const boxes = drawMapLabels(ctx2d(), k.viewNow(), areas, true);
  assert.equal(boxes.length, areas.length, width + ' px');
  k.regionHits = boxes;
  for (const q of boxes) {
    assert.ok(q.l >= 0 && q.t > 0 && q.r <= width && q.b <= height);
    for (const p of boxes) {
      if (p !== q) assert.ok(p.l >= q.r || p.r <= q.l || p.b <= q.t || p.t >= q.b);
    }
    k.tap((q.l + q.r) / 2, (q.t + q.b) / 2, 0);
    assert.equal(k.painter.flights, q.area.flights);
    assert.equal(k.fly.x, q.area.x);
    assert.equal(k.fly.y, q.area.y);
    assert.ok(!worldBucket(bucketOf(k.fly.s)));
  }
}

assert.deepEqual(tripLabels(null), []);
const nav = { trip: { target: hanau }, route: {}, pose: project(50, 9), instruction: () => ({ toTarget: '8,0 km' }) };
const labels = tripLabels(nav);
assert.equal(labels[0].title, 'Du bist hier');
assert.equal(labels[1].title, 'Hanau');
assert.equal(labels[1].sub, '8,0 km · ' + fountainName(places[hanau]));
assert.equal(labels[1].x, PLACE_BY_INDEX[hanau].x);

// Auf der geöffneten Pausenkarte müssen auch bei einer Fernreise beide Enden im Bild sein.
// Dazu bis zum ersten eigenen Zoom die Fahrt beschriften, selbst auf der Weltstufe.
const fenster = [
  [480, 270, 100], [533, 300, 115], [320, 568, 213], [390, 844, 180],
  [568, 320, 130], [640, 360, 130], [844, 390, 97], [1280, 720, 121],
];
const strecken = [
  ['Erlensee', 'Tokio'], ['Kapstadt', 'Erlensee'], ['Erlensee', 'Kapstadt'],
  ['Tokio', 'Vancouver'], ['Vancouver', 'Tokio'], ['Lappland', 'Kapstadt'],
  ['Erlensee', 'Amsterdam'], ['Dreieich', 'Eschborn'], ['Waldbreitbach', 'Bad Godesberg'],
  ['Jämsä', 'Krausnick (Tropical Islands)'],
];
for (const [width, height, kopf] of fenster) {
  const m = new MapScreen();
  m.canvas = node('canvas');
  m.root = { getBoundingClientRect: () => ({ width, height }) };
  m.chipsEl = node('div');
  m.top = { get offsetHeight() {
    // Mit drei Zeilen wären es bei 480 × 270 ohne Scrollbereich 163 Pixel.
    return width === 480 ? 70 + Math.min(93, parseFloat(m.chipsEl.style.maxHeight) || 93) : kopf;
  } };
  m.areas = areas;
  m.hint = node('div');
  m.painter.drawTiles = () => true;
  m.drawTrip = m.drawMarks = () => {};
  const stift = ctx2d();
  const texte = [];
  stift.fillText = (t) => texte.push(t);
  m.canvas.getContext = () => stift;
  for (const [von, nach] of strecken) {
    const fall = von + ' – ' + nach + ' bei ' + width + ' × ' + height;
    m.nav = { ...nav, pose: PLACE_BY_INDEX[findPlace(von)], trip: { target: findPlace(nach) } };
    m.updateTripLabels();
    m.placed = false;
    m.resize();
    if (width === 480) {
      assert.equal(m.chipsEl.style.overflowY, 'auto');
      assert.ok(m.topHeight <= kopf, fall + ' Zähler verdecken die Karte');
    }
    texte.length = 0;
    m.frame(100);
    for (const a of m.tripLabels) {
      const [x, y] = m.viewNow().toScreen(a.x, a.y, [0, 0]);
      assert.ok(x >= 18 && x <= width - 18 && y >= kopf + 30 && y <= height - 18, fall + ' ' + a.title + ' bei ' + [x, y]);
      const knoepfe = height <= 500 ? height - 84 : height / 2;
      assert.ok(x <= width - 80 || y < knoepfe - 96 || y > knoepfe + 108, fall + ' hinter den Zoomknöpfen');
      assert.ok(texte.includes(a.title), fall + ' ohne ' + a.title);
    }
    assert.equal(m.regionHits.length, 0, fall);
    // drawFlag mit Faktor 0,75 reicht vom Fußpunkt 17 px nach rechts und 28 nach oben.
    const [fx, fy] = m.viewNow().toScreen(m.tripLabels[1].x, m.tripLabels[1].y, [0, 0]);
    const schilder = drawMapLabels(stift, m.viewNow(), m.tripLabels, false, kopf);
    assert.ok(schilder.every((q) => q.r <= fx - 1 || q.l >= fx + 17 || q.t >= fy || q.b <= fy - 28), fall + ' Schild vor der Fahne');
    // Beim Aufsetzen zweier Finger ohne Bewegung bleibt auch ein sehr kleiner Maßstab stehen.
    const vorher = m.scale;
    m.setScale(vorher, width / 2, height / 2, m.x, m.y);
    assert.equal(m.scale, vorher, fall + ' Sprung beim ersten Zoom');
    m.zoomBy(0.001);
    Object.assign(m, { x: m.fly.x, y: m.fly.y, scale: m.fly.s, fly: null });
    m.draw();
    assert.equal(m.regionHits.length, areas.length, fall + ' ohne Reisegebiete nach Herauszoomen');
    assert.ok(m.regionHits.every((b) => b.t >= kopf && b.b <= height), fall + ' verdecktes Reisegebiet');
  }
}

// Läuft die Route durch den Namen einer großen Stadt, steht er noch einmal darüber, auch in der Übersicht, mit der die Karte
// aufgeht. Gesucht werden die Namen hier Punkt für Punkt entlang der Route, ohne die Felder, mit denen die Karte sie findet.
// Dasselbe gilt für die Schilder der Autobahnen, die mitten auf ihrer Straße sitzen, und wo nur der Rand der Route (samt Saum
// mindestens 6 Bildpunkte neben ihrer Mitte) einen Namen streift. (Code-Audit 11, R84-A235, 2.1.2027: Auf jedem zweiten Bild
// lag die Nummer der Autobahn, auf der man fährt, unter der Route.)
const SAUM = 6;
const schilder = new Set();
const gestreift = new Set();
globalThis.Path2D ||= class {
  moveTo() {}
  lineTo() {}
};
const durchquert = new Set();
for (const [von, nach] of [['Bingen am Rhein', 'Nürnberg'], ['Buxtehude', 'Gelbensande'], ['Netzschkau', 'Fulda'], ['Erlensee', 'Köln'], ['Wien', 'Graz'], ['Schlitz', 'Köln'], ['Göteborg', 'Oslo']]) {
  const fahrt = new MapDemo({ start: places[findPlace(von)].node });
  fahrt.target(nach);
  fahrt.tick(0.1);
  for (const [width, height, kopf] of [[1280, 720, 121], [844, 390, 97], [390, 844, 180]]) {
    const m = new MapScreen();
    m.canvas = node('canvas');
    m.root = { getBoundingClientRect: () => ({ width, height }) };
    m.top = { offsetHeight: kopf };
    m.nav = fahrt.model;
    m.updateTripLabels();
    m.resize();
    const v = m.viewNow();
    const b = bucketOf(v.scale);
    assert.ok(!worldBucket(b) && !m.painter.detailed(b), von + ' – ' + nach + ': keine Übersicht');
    const stift = ctx2d();
    const darueber = new Set();
    let route = false;
    stift.stroke = () => (route ||= stift.strokeStyle === THEMES.light.route);
    stift.fillText = (t) => route && darueber.add(t);
    m.drawTrip(stift, v, THEMES.light, false);
    const { line } = m.nav.route;
    const P = line.slice(Math.max(0, m.nav.routeA()), line.len);
    const f = v.scale / bucketScale(b);
    for (const l of menuLayoutOf(b).labels) {
      if ((l.kind !== 'place' && l.kind !== 'shield') || !m.painter.showLabel(l, b)) continue;
      const [lx, ly] = v.toScreen(l.x, l.y, [0, 0]);
      const x = lx + l.dx * f;
      const y = ly + l.dy * f;
      if (x < 0 || y < 0 || x + l.w * f > width || y + l.h * f > height) continue;
      let trifft = false;
      let streift = false;
      for (let i = 0; i + 3 < P.length && !trifft; i += 2) {
        const [ax, ay] = v.toScreen(P[i], P[i + 1], [0, 0]);
        const [bx, by] = v.toScreen(P[i + 2], P[i + 3], [0, 0]);
        const n = Math.ceil(Math.hypot(bx - ax, by - ay));
        for (let j = 0; j <= n && !trifft; j++) {
          const qx = ax + ((bx - ax) * j) / (n || 1);
          const qy = ay + ((by - ay) * j) / (n || 1);
          trifft = qx > x + 1 && qx < x + l.w * f - 1 && qy > y + 1 && qy < y + l.h * f - 1;
          streift ||= qx > x - SAUM && qx < x + l.w * f + SAUM && qy > y - SAUM && qy < y + l.h * f + SAUM;
        }
      }
      if (!trifft && !streift) continue;
      (l.kind === 'shield' ? schilder : trifft ? durchquert : gestreift).add(l.text);
      assert.ok(darueber.has(l.text), `${von} – ${nach} bei ${width} × ${height}: Die Route verdeckt „${l.text}“${trifft ? '' : ' am Rand'}`);
    }
  }
}
for (const [art, menge] of Object.entries({ 'Namen auf': durchquert, 'Schilder auf': schilder, 'Namen am Rand': gestreift })) {
  assert.ok(menge.size >= 3, `Nur ${menge.size} ${art} den Routen, die Strecken prüfen nichts mehr`);
}

// Der kleine Kaugummiautomat neben einem Ort steht auf keinem Namen und auf keinem Autobahnschild (auf dem Laptop gesehen,
// 2.1.2027: In Gifhorn, Potsdam, Aachen und Monheim stand er auf dem letzten Buchstaben)
{
  let automaten = 0;
  let linksOben = 0;
  for (let b = 8; b < 20; b++) {
    const { labels, shown } = menuLayoutOf(b);
    const bs = bucketScale(b);
    for (const i of shown) {
      if (!hatAutomat(places[i])) continue;
      const p = PLACE_BY_INDEX[i];
      const d = Math.max(4, dotRadius(p, bs)) + 4;
      const auf = ([sx, sy]) => labels.filter((l) => {
        if (l.kind !== 'place' && l.kind !== 'shield') return false;
        const [x, y] = [(l.x - p.x) * bs + l.dx - sx * d, (l.y - p.y) * bs + l.dy - sy * d];
        return x < 5.5 && x + l.w > -5.5 && y < 7 && y + l.h > -7;
      });
      automaten++;
      if (auf([-1, -1]).length) linksOben++;
      const jetzt = auf(automatSeite(b, i));
      assert.ok(!jetzt.length, `${p.name}, Stufe ${b}: Der Kaugummiautomat steht auf „${jetzt[0]?.text}“`);
    }
  }
  assert.ok(automaten > 300 && linksOben > 50, `Nur ${automaten} Automaten auf der Karte, ${linksOben} davon wären links oben im Weg`);
}

// Ganz nah herangezoomt ist ein einziges Stück der Route länger als der Bildschirm. Solche Stücke ließ die Suche weg, und die
// Nummer der Autobahn oder das Schiff einer Fähre lag unter der Linie. (Von Codex gefunden, 2.1.2027: 56 von 430 Zeichen)
{
  let lange = 0;
  let nah = 0;
  for (const [von, nach] of [['München', 'Nürnberg'], ['Erlensee', 'Köln'], ['Lübeck', 'Helsinki'], ['Brüssel', 'London']]) {
    const fahrt = new MapDemo({ start: places[findPlace(von)].node, rng: () => 0.42 });
    fahrt.target(nach);
    fahrt.tick(0.1);
    for (const scale of [512, 2048, 4500, 9000]) {
      const m = new MapScreen();
      m.canvas = node('canvas');
      m.root = { getBoundingClientRect: () => ({ width: 1280, height: 720 }) };
      m.top = { offsetHeight: 121 };
      m.nav = fahrt.model;
      m.updateTripLabels();
      m.resize();
      const { line } = m.nav.route;
      const P = line.slice(Math.max(0, m.nav.routeA()), line.len);
      const b = bucketOf(scale);
      const auf = menuLayoutOf(b).labels.filter((l) => {
        if (!['shield', 'faehre', 'zug', 'flug'].includes(l.kind) || !m.painter.showLabel(l, b)) return false;
        for (let i = 0; i + 3 < P.length; i += 2) {
          const [dx, dy] = [P[i + 2] - P[i], P[i + 3] - P[i + 1]];
          const t = Math.min(1, Math.max(0, ((l.x - P[i]) * dx + (l.y - P[i + 1]) * dy) / (dx * dx + dy * dy || 1)));
          if (Math.hypot(P[i] + t * dx - l.x, P[i + 1] + t * dy - l.y) * scale < 3) return true;
        }
        return false;
      });
      for (const l of auf.slice(0, 12)) {
        Object.assign(m, { x: l.x, y: l.y, scale, fly: null });
        const v = m.viewNow();
        const [x, y] = v.toScreen(l.x, l.y, [0, 0]);
        const f = v.scale / bucketScale(b);
        const stift = ctx2d();
        const gemalt = [];
        let route = false;
        stift.stroke = () => (route ||= stift.strokeStyle === THEMES.light.route);
        stift.setTransform = (a, _b, _c, _d, e, g) => route && gemalt.push([e / m.ps, g / m.ps]);
        m.drawTrip(stift, v, THEMES.light, false);
        // (an dieser Stelle: Es gibt mehrere Schilder mit derselben Nummer)
        assert.ok(gemalt.some(([gx, gy]) => Math.hypot(gx - x - l.dx * f, gy - y - l.dy * f) < 1), `${von} – ${nach} im Maßstab ${scale}: Die Route verdeckt „${l.text ?? l.kind}“`);
        nah++;
        if (m.segs.has('lang')) lange++;
      }
    }
  }
  assert.ok(nah > 60 && lange > 10, `Nur ${nah} Zeichen auf der Route geprüft, ${lange} davon auf einem langen Stück`);
}

// Zieht jemand das Fenster mit der offenen Karte auf einen schärferen Bildschirm, ändert sich nur die Punktdichte, keine
// Größe. Die Karte zeichnet trotzdem gleich schärfer (Audit 11, R84-A216, 2.1.2027: Sie blieb unscharf, bis man sie schloss).
{
  const m = new MapScreen();
  m.canvas = node('canvas');
  m.root = { getBoundingClientRect: () => ({ width: 1280, height: 720 }) };
  m.updateTripLabels();
  m.resize();
  m.draw = () => (m.need = false);
  const breit = [];
  for (const dpr of [1, 1.5, 2, 3, 1]) {
    window.devicePixelRatio = dpr;
    m.frame(0);
    breit.push(m.canvas.width);
  }
  assert.deepEqual(breit, [1280, 1920, 2560, 2560, 1280], 'Karte folgt der Punktdichte nicht');
}

// Dreht jemand das Handy, während die Karte noch zoomt oder fliegt, kommt sie trotzdem an, zeichnet danach nicht weiter und
// lässt sich mit den Pfeiltasten schieben. Das Ziel des Zooms lag sonst unter der letzten Stufe der neuen Größe, und sie
// zeichnete ohne Ende (gefunden von Codex, Audit 11, R84-A231, 2.1.2027). Ebenso, wenn sich nur die Punktdichte ändert.
{
  const karte = (width, height, weg) => {
    const m = new MapScreen();
    m.canvas = node('canvas');
    m.groesse = [width, height];
    m.root = { getBoundingClientRect: () => ({ width: m.groesse[0], height: m.groesse[1] }) };
    m.top = { offsetHeight: 97 };
    m.hint = node('div');
    if (weg) m.nav = { ...nav, pose: PLACE_BY_INDEX[findPlace(weg[0])], trip: { target: findPlace(weg[1]) } };
    window.devicePixelRatio = 1;
    m.updateTripLabels();
    m.resize();
    m.bilder = 0;
    m.draw = () => {
      m.bilder++;
      m.need = false;
    };
    return m;
  };
  let t = 0;
  const bilder = (m, n, hz) => {
    for (let i = 0; i < n; i++) m.frame((t += 1000 / hz));
  };
  let faelle = 0;
  let spruenge = 0;
  for (const [width, height] of [[360, 800], [390, 844], [320, 568], [800, 360], [480, 800], [768, 1024]]) {
    for (const weg of [null, ['Vancouver', 'Tokio'], ['Erlensee', 'Köln']]) {
      for (const [f, mal] of [[1.08, 1], [4, 1], [0.5, 1], [0.5, 3], [0.8, 10]]) {
        for (const [ax, ay] of [[0.5, 0.5], [0.2, 0.7]]) {
          for (const [nach, hz] of [[1, 60], [5, 60], [2, 20], [12, 144]]) {
            for (const wie of ['gedreht', 'schärfer']) {
              const m = karte(width, height, weg);
              const fall = `${width} × ${height}, ${weg?.join(' – ') ?? 'ohne Fahrt'}, ${mal}-mal × ${f}, nach ${nach} Bildern ${wie}`;
              if (!weg) m.scale = 12;
              bilder(m, 1, hz);
              for (let i = 0; i < mal; i++) m.zoomBy(f, ax * width, ay * height);
              bilder(m, nach, hz);
              const vorher = [m.x, m.y, m.scale];
              if (wie === 'gedreht') m.groesse = [height, width];
              else window.devicePixelRatio = 2;
              if (wie === 'gedreht') m.resize();
              m.frame(t);
              if (wie === 'schärfer') assert.equal(m.canvas.width, 2 * width, fall + ': Die Karte bleibt unscharf');
              // (am Rand der Welt hält die Karte an, je breiter das Bild, desto früher)
              const halb = Math.min(Math.max(width, height) / 2 / m.scale, 150);
              if (m.scale === vorher[2] && vorher[0] > -175 + halb && vorher[0] < 180 - halb) {
                const ruck = Math.hypot(m.x - vorher[0], m.y - vorher[1]) * m.scale;
                spruenge++;
                assert.ok(ruck < 1, `${fall}: Die Karte springt um ${ruck.toFixed(0)} Bildpunkte`);
              }
              bilder(m, 2 * hz, hz);
              assert.ok(!m.zoom && !m.fly, fall + ': Der Zoom kommt nicht an');
              assert.ok(m.scale >= m.minScale, fall + ': unter der letzten Stufe');
              const n = m.bilder;
              bilder(m, 60, hz);
              assert.equal(m.bilder, n, fall + ': Die Karte zeichnet in Ruhe weiter');
              const { x } = m;
              m.keys.add(x > 0 ? 'ArrowLeft' : 'ArrowRight'); // (weg vom Rand der Welt)
              bilder(m, 16, hz);
              assert.ok(Math.abs(m.x - x) * m.scale > 20, fall + ': Die Pfeiltaste wirkt nicht');
              faelle++;
            }
          }
        }
      }
    }
  }
  assert.equal(faelle, 1440);
  assert.ok(spruenge > 700, 'Nur an ' + spruenge + ' Fällen ist zu sehen, ob die Karte springt');
  // Steht die Karte auf der Weltansicht, zeigt sie nach dem Drehen wieder alle fünf Reisegebiete. Hat man sie selbst
  // verschoben oder im Flug angehalten, bleibt die Bildmitte, wo sie war.
  for (const [width, height] of [[360, 800], [844, 390], [320, 568], [568, 320]]) {
    for (const was of ['steht', 'fliegt', 'verschoben', 'angehalten']) {
      const m = karte(width, height, null);
      m.canvas.setPointerCapture = () => {};
      m.zoomBy(0.001);
      bilder(m, was === 'fliegt' || was === 'angehalten' ? 12 : 60, 60);
      m.local = () => [100, 200];
      if (was !== 'steht' && was !== 'fliegt') m.down({ pointerId: 1, preventDefault() {} });
      m.local = () => [130, 200];
      if (was === 'verschoben') m.move({ pointerId: 1, preventDefault() {} });
      const [x, y] = [m.x, m.y];
      m.groesse = [height, width];
      m.resize();
      bilder(m, 60, 60);
      const fall = `Weltansicht bei ${width} × ${height}, ${was}, gedreht`;
      if (was === 'verschoben' || was === 'angehalten') {
        assert.ok(Math.hypot(m.x - x, m.y - y) < 1e-9, fall + ': Die Bildmitte springt');
        continue;
      }
      const boxes = drawMapLabels(ctx2d(), m.viewNow(), areas, true, 97);
      assert.equal(boxes.length, areas.length, fall + ': Es fehlen Reisegebiete');
      for (const q of boxes) assert.ok(q.l >= 0 && q.t >= 97 && q.r <= height && q.b <= width, `${fall}: „${q.area.title}“ ist abgeschnitten`);
    }
  }
  window.devicePixelRatio = 1;
}

// Zwei Finger auf dem Touchpad: Der doppelte Abstand vergrößert die Karte aufs Doppelte, egal in wie vielen Schritten. So meldet
// es Chromium, als Rad mit Strg (Audit 11, R84-A217, 2.1.2027: Sie wuchs nur um ein Sechstel). Die Maus zoomt wie bisher.
{
  const rad = (folge, extra) => {
    const m = new MapScreen();
    m.canvas = node('canvas');
    m.root = { getBoundingClientRect: () => ({ width: 1280, height: 720 }) };
    m.updateTripLabels();
    m.resize();
    const vorher = m.scale;
    m.local = () => [640, 420];
    for (const deltaY of folge) m.wheel({ deltaY, deltaMode: 0, preventDefault() {}, ...extra });
    return m.zoom.target / vorher;
  };
  for (const schritte of [4, 15, 60]) {
    for (const k of [2, 0.7]) {
      const ist = rad(Array.from({ length: schritte }, () => (-100 * Math.log(k)) / schritte), { ctrlKey: true });
      assert.ok(Math.abs(ist / k - 1) < 1e-9, `Finger auf das ${k}-fache in ${schritte} Schritten: Karte × ${ist.toFixed(3)}`);
    }
  }
  assert.ok(Math.abs(rad([-100], {}) - Math.exp(0.22)) < 1e-9);
  assert.ok(rad([-120], { ctrlKey: true }) < 1.5, 'Maus mit Strg zoomt zu weit');
}

const navi = new NaviScreen();
const p = { x: 3, y: 1 };
assert.equal(navi.routeDistance2({ pts: [0, 0, 5, 0] }, p), 1);
assert.equal(navi.routeDistance2({ pts: [3, 5, 3, 6] }, p), 16);

const ctx = ctx2d();
const text = [];
ctx.fillText = (s) => text.push(s);
ctx.measureText = (s) => ({ width: String(s).length * Number(/(\d+)px/.exec(ctx.font)[1]) * 0.56 });
for (const [kind, name, label] of [['faehre', 'Fähre', 'Fähre'], ['zug', 'Autozug', 'Autozug'], ['zug', 'Eurotunnel', 'Eurotunnel'], ['flug', 'Luftfracht', 'Frachtflug']]) {
  for (const f of [0, 0.42, 1]) {
    text.length = 0;
    navi.drawBanner(ctx, {}, 652, 'dark', { kind, name, f }, 'Tokio');
    assert.ok(text.includes(Math.round(f * 100) + ' %'));
    assert.ok(text.some((t) => t.startsWith(label) && t.endsWith('Tokio')));
  }
}
for (const say of ['800 m', '6,8 km']) {
  text.length = 0;
  drawCompactNavi(ctx, 266, 138, { turn: 'exit', dist: 800, say, no: 7, head: 'Ausfahrt Hanau' });
  assert.deepEqual(text, [say, '7', 'Hanau']);
}

// Dieselbe Reihenfolge und dieselben Nummern wie auf der Karte, auch mit Ladestopp und fehlendem Bild.
const marks = [{ type: 'brunnen', n: 7, place: hanau }, { type: 'laden' }, { type: 'brunnen', n: 8, place: tokio, way: true }];
const card = node('div');
const menu = Object.create(Menus.prototype);
menu.routeBlock(card, { route: { marks }, pics: new Map([[7, 'standbild']]) });
const left = all(card).find((e) => e.className === 'route-left');
assert.deepEqual(left.kids.map((e) => e.className), ['route-map-wrap', 'over-eps', 'route-legend']);
const strip = all(left.kids[1]);
assert.deepEqual(strip.filter((e) => e.className === 'eps-n').map((e) => e.textContent), ['7', '8']);
assert.equal(strip.find((e) => e.tag === 'img').src, 'standbild');
assert.equal(strip.filter((e) => e.tag === 'canvas').length, 1);
assert.ok(left.textContent.includes('unterwegs'));
assert.equal(calls.bad, 0);
console.log(`Reisekarte: Regionen, Zoom, Ziel, ${durchquert.size} Städtenamen auf der Route, vier Überfahrten, Handy und Bilderleiste geprüft.`);
