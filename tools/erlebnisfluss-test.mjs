// Die Erlebnisse an der Parklücke laufen weich: 60 Bilder je Sekunde und auf langsamen Geräten 30, jedes mit dem davor verglichen
// (scenes/erlebnis.js, hinueber.js, weich.js).
//
//   1. Gleich nach einem Schnitt stehen alle schon so da wie im nächsten Bild. Bis zum 30.12.2026 kamen die Leute dort ein Bild zu spät: Nach jedem
//      Schnitt blitzte kurz ihre Haltung von vorhin auf, in Speyer sogar der Gast von vorhin.
//   2. Ohne Schnitt springt nichts: nicht Mini Adam mit Kopf, Ellbogen und Händen, nicht die Leute dort und nicht, was sie in den Händen haben.
//      Bis dahin sprangen seine Hände bis zu 55 cm weit, sobald ein neuer Satz begann, und seine Ellbogen klappten um. Bei 30 Bildern blieb
//      ein Teil davon übrig: Dort sah ein Sprung aus wie eine zügige Bewegung (Codex, 30.12.2026, der Pilot in Warstein).
//   3. Beim Aussteigen warten schon die Leute auf ihn, mit denen der Besuch beginnt, und bei der Auswahl in Speyer ist zu sehen, wen er gerade
//      fragt. Vom dritten Besuch an waren es die Falschen.
//
// Ein Sprung ist, was sich in einem Bild weit bewegt und im Bild davor und danach kaum: Schnelle Bewegungen (Landen, Aufstampfen) sind keiner.
// node tools/erlebnisfluss-test.mjs [Schlüssel]   (ohne: alle)
import { abschnitt, city, druck, neben } from './lib/parkluecke.mjs';

const THREE = await import('three');
const { places } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buchtOf } = await import('../src/world/xxl/plan.js');
const { ERLEBNISSE, ERLEBNIS_ORTE } = await import('../src/data-erlebnisse.js');
const { waehle } = await import('../src/game/kaufwahl.js');
const { gradAmOrt } = await import('../src/world/temperatur.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { tafelFrei } = await import('../src/ui/sicht.js');
const { m } = await import('../src/scenes/context.js');
const { mkBegin, mkPlace, mkStop } = await import('../src/scenes/marktkauf.js');
const { SZENEN } = await import('../src/scenes/erlebnis.js');
const { ERLEBNIS_BAU } = await import('../src/world/xxl/erlebnisse.js');
const { DAUER, Sprung } = await import('../src/weich.js');

let fehler = 0;
let geprueft = 0;
const gemeldet = new Set();
/** art: So oft dasselbe vorkommt, gemeldet wird es einmal. */
const ok = (c, msg, art = msg) => {
  geprueft++;
  if (c) return;
  fehler++;
  if (gemeldet.has(art) || gemeldet.size >= 60) return;
  gemeldet.add(art);
  console.log('FEHLER: ' + msg);
};
const nur = process.argv[2];
if (nur && !SZENEN[nur]) {
  console.log(`FEHLER: Ein Erlebnis „${nur}“ gibt es hier nicht. Es gibt: ${Object.keys(SZENEN).join(', ')}`);
  process.exit(1);
}

// --- weich.js --------------------------------------------------------------------------------------------------------
{
  const s = new Sprung(9);
  const bild = 1 / 60;
  ok(!s.springt(5, 0) && s.k(0) === 0, 'Das erste Bild ist schon ein Sprung');
  ok(!s.springt(0.1, bild) && s.springt(0.4, 2 * bild), 'Ein Sprung wird nicht bemerkt');
  ok(s.k(2 * bild) === 1 && s.k(2 * bild + DAUER / 2) === 0.5 && s.k(2 * bild + DAUER) === 0, 'Er geht nicht in DAUER hinüber');
  const schnell = new Sprung(9);
  schnell.springt(0, 0);
  ok([0.05, 0.12, 0.24, 0.4].every((weit, i) => !schnell.springt(weit, (i + 1) * bild)), 'Eine Bewegung, die schneller wird, gilt als Sprung');
  ok(schnell.springt(0, 5 * bild, true), 'Ein neues Ziel beginnt keinen Übergang');
  // Bei 30 Bildern je Sekunde ist derselbe Sprung noch einer, und eine Bewegung, die schneller wird, noch keiner
  const langsam = new Sprung(9);
  langsam.springt(0, 0);
  ok(!langsam.springt(0.02, 2 * bild) && langsam.springt(0.243, 4 * bild), 'Bei 30 Bildern je Sekunde wird ein Sprung nicht bemerkt');
  langsam.vergiss();
  langsam.springt(0, 0);
  ok([0.1, 0.28, 0.5].every((weit, i) => !langsam.springt(weit, (i + 1) * 2 * bild)), 'Bei 30 Bildern je Sekunde gilt eine Bewegung, die schneller wird, als Sprung');
  schnell.vergiss();
  ok(schnell.k(5 * bild) === 0 && !schnell.springt(3, 6 * bild), 'Nach einem Schnitt geht noch etwas hinüber');
}

// --- Die Erlebnisse --------------------------------------------------------------------------------------------------
const RATEN = [60, 30];
/** Was von Natur aus springt: Wasser, Krümel, Münzen und Blätter, die neu fallen, blinzelnde Augen, eine Anzeige, das Muster des Laufbands. */
const SPRINGT = /Krümel|Tropfen|Rauch|Seite|Ziffer|Lid|Laufband|Ein Cent|Gischt|Spritzer|Strahl/;
/** So weit darf es in einem Bild (m), ohne dass es zählt. */
const ADAM = 0.1;
const LEUTE = 0.1;
const DING = 0.05;
const DREHT = 0.6;
/** So viele Punkte jeder Figur, über sie verteilt. */
const PUNKTE = 150;

const P = new THREE.Vector3();
const S3 = new THREE.Vector3();
const NACH_VORN = new THREE.Vector3();
globalThis.window = { innerWidth: 1920, innerHeight: 1080 };

/** Alles, was in diesem Bild zu sehen ist: Name → [Punkte (x, y, z …), Drehung, erlaubt (m)]. */
function aufnahme(ort, adam, leute) {
  const da = new Map();
  const punkte = (o) => new Float32Array([...o.getWorldPosition(P)]);
  for (const [name, o] of adam) da.set(name, [punkte(o), o.getWorldQuaternion(new THREE.Quaternion()), ADAM]);
  for (const [name, fig] of leute) {
    if (!fig.visible) continue;
    const netz = fig.children.find((c) => c.visible && c.name !== 'Bodenflecken' && c.geometry?.attributes.position.count > 200);
    if (!netz) continue;
    const { position } = netz.geometry.attributes;
    const q = new Float32Array(3 * PUNKTE);
    for (let i = 0; i < PUNKTE; i++) P.fromBufferAttribute(position, Math.floor((i * position.count) / PUNKTE)).applyMatrix4(netz.matrixWorld).toArray(q, i * 3);
    da.set(name, [q, null, LEUTE]);
  }
  const fest = new Set([...leute.map(([, fig]) => fig), adam[0][1]]);
  const besuch = (o, weg) => {
    if (!o.visible || fest.has(o)) return;
    const name = weg + (o.name ? ` ${o.name}` : '');
    if (o.name) {
      let n = name;
      for (let i = 2; da.has(n); i++) n = `${name} ${i}`;
      const d = new THREE.Quaternion();
      o.matrixWorld.decompose(P, d, S3);
      da.set(n, [new Float32Array([P.x, P.y, P.z]), S3.x > 0.05 ? d : null, DING]);
    }
    for (const c of o.children) besuch(c, name);
  };
  for (const c of ort.group.children) besuch(c, '');
  return da;
}
const weg = (a, b) => {
  let weit = 0;
  for (let i = 0; i < a.length; i += 3) weit = Math.max(weit, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]));
  return weit;
};

const TAG = new Date(2026, 9, 10, 12).getTime();
stelleTag(TAG, 'datum');
let bilder = 0;
for (const [key, E] of Object.entries(ERLEBNISSE).filter(([k]) => SZENEN[k] && (!nur || k === nur))) {
  const place = places.find((p) => ERLEBNIS_ORTE[p.key] === key);
  const sec = abschnitt(place, false);
  const tage = kalender(TAG, 'datum', 0);
  const plan = townPlan(city, sec, marktzeit(TAG, 'datum'), tage);
  const gruppe = new THREE.Group();
  gruppe.position.z = buchtOf(sec).s0 + 7.6 - sec.s0;
  let ort;
  for (const teil = ERLEBNIS_BAU[key](city, plan, plan.markt.huetten[0], gradAmOrt(tage, place), tage); !ort; ) {
    const { done, value } = teil.next();
    if (done) ort = value;
  }
  gruppe.add(ort.group);
  // Jeder Besuch einmal, jedes Mal mit der nächsten Entscheidung (die letzte: Er lässt den Chat entscheiden)
  const viele = Math.max(...Object.values(E.wahlen).map((w) => w.dinge.length));
  for (const [rate, lauf] of RATEN.flatMap((r) => Array.from({ length: E.besuche.length + 2 }, (_, i) => [r, i]))) {
    const takt = 1 / rate;
    const S = neben(sec, plan, buchtOf(sec).s0 + 7.6, 9, {});
    const { g } = S;
    g.save.erlebnisse = { [key]: lauf };
    g.audio = new Proxy(g.audio, { get: (t, k) => (k in t ? t[k] : () => {}) });
    Object.assign(m, { game: Object.assign(g, { over: null }), xxl: { town: () => ({ plan, group: gruppe }), towns: { erlebnis: () => ort } } });
    m.fxState.fade = 0;
    m.camera.aspect = 16 / 9;
    S.step(0.1);
    druck(S);
    const R = g.markt.run;
    ok(R && mkBegin(R), `${key}: Die Szene beginnt nicht`);
    const wurzel = ort.group.children.find((o) => o.name === SZENEN[key].name);
    const er = wurzel.children.find((o) => /adam/i.test(o.name)) ?? wurzel.children[0];
    const knochen = ['armL', 'armR'].flatMap((n, i) => er.getObjectByName(n).skeleton.bones.slice(1).map((b, j) => [`Mini Adams ${['rechte', 'linke'][i]}${j ? ' Hand' : 'r Ellbogen'}`, b]));
    const adam = [['Mini Adam', er], ['Mini Adams Kopf', er.getObjectByName('head')], ...knochen];
    const leute = [];
    ort.group.traverse((o) => {
      if (o.userData.zeige) leute.push([o.name || 'Jemand', o]);
    });
    const nimmt = lauf % (viele + 1);
    // die letzten beiden Bilder: was da war und wie weit es sich bewegt hat (null: nach einem Schnitt)
    let [vor, tempo, tempo2] = [null, null, null];
    let kam = null;
    let wartet = null;
    for (let k = 0; k < 30000 && g.markt.run === R && R.phase !== 'ausparken'; k++) {
      S.step(takt, null, takt);
      if (g.markt.run !== R) break;
      if (R.phase === 'wahl' && !R.gibt && nimmt < viele && g.t - R.phaseT > 1.5) waehle(R.wahl, { ding: nimmt });
      m.worldT = g.t;
      ort.update?.(g.t, -(ort.haus?.z ?? 0), true);
      mkPlace(takt);
      const erzaehlt = R.phase === 'besuch' || R.phase === 'danach';
      if (!erzaehlt && R.phase !== 'wahl' && R.phase !== 'zahlt' && R.phase !== 'aus') continue;
      ort.group.updateMatrixWorld(true);
      const jetzt = leute.filter(([, fig]) => fig.visible).map(([name]) => name);
      if (R.phase === 'aus') {
        // (solange es dunkel ist, wird die Szene erst fertig)
        wartet = m.fxState.fade < 0.5 && g.t - R.phaseT > 0.5 ? jetzt : null;
        vor = null;
        continue;
      }
      const s = R.schritt;
      const was = `${key}, Besuch ${lauf + 1} mit ${rate} Bildern je Sekunde, ${R.phase === 'wahl' ? 'Auswahl' : `„${s?.t ?? s?.tut}“ (${s?.bild})`} nach ${(g.t - (erzaehlt ? R.seit : R.phaseT)).toFixed(2)} s`;
      // (kurz danach: Früher kamen die Leute ein Bild zu spät)
      if (wartet && g.t - R.seit > 0.05) {
        ok(jetzt.every((name) => wartet.includes(name)), `${was}: Beim Aussteigen warten ${wartet.join(', ') || 'niemand'}, dann sind es ${jetzt.join(', ')}`);
        wartet = null;
      }
      if (key === 'glueckskekse' && R.phase === 'wahl') {
        m.camera.updateMatrixWorld(true);
        const { fig } = ort.leute.keksfrau;
        ok(fig.visible === R.besuch.besuche[lauf % R.besuch.besuche.length].some((b) => b.wahl === 'dame'), `${was}: Die Frau mit dem Hund ist ${fig.visible ? '' : 'nicht '}da`);
        if (fig.visible) {
          const q = NACH_VORN.set(0, 1.35, 0.08).applyMatrix4(fig.matrixWorld).project(m.camera);
          // (rechts liegt die Tafel mit der Auswahl)
          const x = ((q.x + 1) / 2) * 1920;
          ok(q.z < 1 && x > 40 && x < tafelFrei(1920, 1080).right - 40 && Math.abs(q.y) < 0.9, `${was}: Die Frau mit dem Hund ist nicht zu sehen (${x.toFixed(0)} von ${tafelFrei(1920, 1080).right.toFixed(0)})`, 'Frau bei der Auswahl');
        }
      }
      const da = aufnahme(ort, adam, leute);
      bilder++;
      const schnitt = !vor || kam.distanceTo(m.camera.position) > 0.12;
      kam = m.camera.position.clone();
      let neu = null;
      if (!schnitt) {
        neu = new Map();
        for (const [name, [p, d, darf]] of da) {
          const alt = vor.get(name);
          if (alt) neu.set(name, [weg(p, alt[0]), d && alt[1] ? d.angleTo(alt[1]) : 0, darf, was]);
        }
        if (!tempo) {
          // das zweite Bild nach dem Schnitt
          for (const [name] of leute) ok(da.has(name) === vor.has(name), `${was}: Gleich nach dem Schnitt ${da.has(name) ? 'taucht' : 'verschwindet'} ${name}${da.has(name) ? ' auf' : ''}`, `${key} ${s?.tut} ${name} da`);
        } else {
          for (const [name, [weit, dreht, darf, wo]] of tempo) {
            const nah = [tempo2?.get(name), neu.get(name)];
            const sprang = weit > darf && nah.every((n) => !n || weit > 3 * n[0]);
            const klappt = dreht > DREHT && nah.every((n) => !n || dreht > 3 * n[1]);
            if (!SPRINGT.test(name)) ok(!sprang && !klappt, `${wo}: ${name} ${sprang ? `springt ${(weit * 100).toFixed(0)} cm weit` : `dreht sich auf einmal um ${((dreht * 180) / Math.PI).toFixed(0)}°`}`, `${key} ${s?.tut} ${name}`);
          }
        }
      }
      [vor, tempo2, tempo] = [da, tempo, neu];
    }
    mkStop();
  }
}

console.log(`erlebnisfluss-test: ${bilder} Bilder verglichen, ${geprueft} Punkte geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
