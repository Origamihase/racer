// Szenen-Probe: Was die Fahrt-Probes nie zu sehen bekommen – die Szenen des Spiels und die Brunnen aus der Nähe, in
// jedem Zustand, auch im Winter. Entstanden aus Code-Audit 6 (13.12.2026, Befund 1): Die Testfahrt in Wüstenrot fand
// einen Brunnen „aus Eis“ ohne Eis, und kein Prüfstand hätte es gemerkt – die Bild-Probes fuhren nur durch (der
// Brunnen aus 28 m), ihr Datum stand fest auf dem 29.11. (nie Winter), und BrunnenTV zeichnete keine einzige.
//
//   npm run szenen                       (braucht docs/game.js: npm run build)
//   npm run szenen -- --bilder ORDNER    legt die Bilder ab (Kontaktbögen je Szene und je Brunnenart)
//   npm run szenen -- --nur buehne       nur ein Teil: folge, buehne, laden, kaugummi, winter, nacht, markt, ed, gifhorn, massage, kasse,
//                                        baellebad, katzen, bulle, ballon, kekse (mit Komma mehrere); szenen: alles bis markt, erlebnisse: die Besuche danach
//
// Geprüft wird, im echten Spiel (Licht, Schatten, Shader, Kameras der Szenen):
// 1. BrunnenTV am Ziel (Gelnhausen, Regenbogen erzwungen): Die Folge beginnt, wenn der Wagen am Brunnen hält; der Brunnen
//    füllt das Bild, Mini Adam hebt das Megafon am offenen Fenster, der Regenbogen ist zu sehen, und nach der Folge
//    darf der Wagen weiter.
// 2. Brunnenbühne: Jede Brunnenart des Baukastens steht auf dem Brunnenplatz der Folge und wird aus Augenhöhe (1,75 m,
//    von vorn) in jedem Zustand gezeichnet, den sie zeigen kann (game/zustand.js ZUSTAENDE ohne UNSICHTBAR): Jeder
//    Zustand ändert das Bild gegenüber „an“, der Bauzaun deutlich, und gefroren liegt Eis im Bild (hell, bläulich,
//    mehr als in jedem anderen Zustand). Gegenprobe im Lauf: dasselbe Bild mit verstecktem Eis fällt durch.
// 3. Ladestopp: Einparken, Laden mit Popcorn und Bananensaft, Ausparken – die Szene läuft bis zum Ende, ihre Bilder
//    zeigen etwas, danach fährt der Wagen.
// 4. Kaugummiautomat: Die Runde läuft vom Aussteigen bis zum Einsteigen, ihre Bilder zeigen etwas, und sie klingt: Tür,
//    je Ziehung Münze, Drehgriff, Ding oder Scambetrug, Klappe.
// 5. Winter (Dezember, ein Tag mit Frost): Die Außentemperatur liegt bei 0 °C oder darunter, die Welt würfelt mit
//    Frost, und eine Folge an einem gefrorenen Brunnen zeigt mit der Kamera von BrunnenTV Eis. Im Schauer fallen dort
//    Flocken (Gegenprobe im Lauf: dasselbe Bild ohne sie), und die erste lässt keinen Shader entstehen.
// 6. Nacht (Hanau, 23 Uhr, dazu ein Auto an festen Stellen): dieselben Bilder mit und ohne Lampenlicht
//    (world/xxl/lichtkarte.js). Unter den Laternen wird die Straße heller, nirgends dunkler, der Lack des Tesla spiegelt
//    die Laternen, vor einem fremden Auto liegt weißes Licht auf der Straße, dahinter rotes. Mittags sind beide Bilder
//    gleich, Punkt für Punkt. (Ob es an den richtigen Stellen liegt, rechnet tools/lichtkarte-test.mjs für alle nach.)
// 7. Weihnachtsmarkt (20. Dezember, Frankfurt am Main): Nach BrunnenTV Sport läuft der Mitleidskauf vom
//    Einparken bis zum Ausparken. Seine Bilder zeigen etwas, und Mini Adam mit seinen Kisten ist in jeder Einstellung zu
//    sehen, beim Bezahlen und beim Zeigen groß. Gegenprobe im Lauf: dasselbe Bild ohne ihn. Danach darf der Wagen weiter.
// 8. Erlebnisse an der Parklücke (Ed Debbie’s in Chicago, das Kinderauto in Gifhorn, die Wassermassage in San Francisco, Kasse 2 in Königsbrunn, das
//    Bällebad in Leuna): je ein
//    ganzer Besuch, die Sätze vorgespult, vom Einparken bis zum Ausparken. Mini Adam und seine Sachen sind im Bild (Gegenprobe:
//    dasselbe Bild ohne sie), die Tafel steht nur bei der Entscheidung am Rand, und kein Shader entsteht erst dort.
// In jeder Szene darf das Bild beim Kameraschnitt dunkel werden, höchstens eine Sekunde am Stück.
// Und überall: Die Seite wirft keinen Fehler.
//
// Die Grenzen sind am 14.12.2026 eingemessen (Bühne 384 × 216): kleinster Unterschied eines Zustands 25 Bildpunkte
// (gotischer Brunnen, aus), kleinstes Eis 0,13 % des Bilds (Boss, aus 30 m), kleinster Bauzaun 0,72 %.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { oeffne, alsPng, nebeneinander } from './lib/spielseite.mjs';
import { ZUSTAENDE, UNSICHTBAR, aussenTemp } from '../src/game/zustand.js';

const arg = (name) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : null;
};
const BILDER = arg('bilder') || process.env.SZENEN_BILD || null;
const NUR = arg('nur') ? new Set(arg('nur').split(',')) : null;
// (in der CI drei Jobs: „szenen“ ist alles außer den Besuchen an der Parklücke, „erlebnisse1“ und „erlebnisse2“ sind je jeder zweite Besuch,
// „erlebnisse“ alle)
const haelfte = (n) => 'erlebnisse' + (1 + (Object.keys(BESUCHE).indexOf(n) % 2));
const teil = (n) => !NUR || NUR.has(n) || (n in BESUCHE ? NUR.has('erlebnisse') || NUR.has(haelfte(n)) : NUR.has('szenen'));
if (BILDER) mkdirSync(BILDER, { recursive: true });

// Grenzen (Anteile des Bilds, siehe oben)
const GRENZE = {
  brunnenImBild: 0.04, // der Brunnen der Bühne bedeckt mindestens so viel vom Bild
  zustandPunkte: 15, // so viele Bildpunkte ändert ein Zustand mindestens gegenüber „an“
  zaun: 0.005, // der Bauzaun
  eis: 0.001, // Eis (hell und bläulich) gegenüber „an“
  eisMehr: 0.0008, // … und gegenüber jedem anderen Zustand
  folgeBrunnen: 0.03, // der Zielbrunnen in der Folge
  bogen: 0.002, // der Regenbogen
  folgeEis: 0.001, // Eis in der Folge im Winter
  flocken: 0.001, // Schneefall in derselben Folge
  marktFern: 0.004, // Mini Adam und seine Kisten in der Totale vom Weihnachtsmarkt
  marktNah: 0.08, // … und beim Bezahlen und Zeigen
};

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
  return c;
};
const sek = (t0) => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
const pct = (x) => `${(x * 100).toFixed(2)} %`;
const t00 = Date.now();

/** Anteil der Bildpunkte, die sich zwischen a und b merklich unterscheiden (ein Kanal um mehr als 24). */
function anders(a, b) {
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) if (Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])) > 24) n++;
  return n / (a.w * a.h);
}
/** Anteil der Bildpunkte, die in z anders sind als in a und dort wie Eis aussehen: hell, bläulich, wenig bunt. */
function eis(z, a) {
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const r = z.data[i];
    const g = z.data[i + 1];
    const b = z.data[i + 2];
    if (Math.max(Math.abs(a.data[i] - r), Math.abs(a.data[i + 1] - g), Math.abs(a.data[i + 2] - b)) <= 24) continue;
    if (b >= r + 4 && Math.max(r, g, b) - Math.min(r, g, b) <= 80 && (r + g + b) / 3 >= 120) n++;
  }
  return n / (a.w * a.h);
}
/** Wie viele Farbtöne (je Kanal 16 Stufen) ein Bild hat: ein leeres hat eine Handvoll. */
function farben(b) {
  const s = new Set();
  for (let i = 0; i < b.data.length; i += 16) s.add((b.data[i] >> 4) * 256 + (b.data[i + 1] >> 4) * 16 + (b.data[i + 2] >> 4));
  return s.size;
}
function ablegen(name, bilder) {
  if (!BILDER || !bilder.length) return;
  const reihen = [];
  for (let i = 0; i < bilder.length; i += 4) reihen.push(nebeneinander(bilder.slice(i, i + 4)));
  const w = Math.max(...reihen.map((r) => r.w));
  const h = reihen.reduce((a, r) => a + r.h + 4, -4);
  const data = Buffer.alloc(w * h * 4, 255);
  let y0 = 0;
  for (const r of reihen) {
    for (let y = 0; y < r.h; y++) Buffer.from(r.data.buffer, r.data.byteOffset + y * r.w * 4, r.w * 4).copy(data, ((y0 + y) * w) * 4);
    y0 += r.h + 4;
  }
  writeFileSync(join(BILDER, name + '.png'), alsPng({ w, h, data }));
}

/**
 * Kein Shader-Programm entsteht erst in einer Szene, und keins zeichnet dort zum ersten Mal: Beide Male stockte dafür das
 * Bild (Code-Audit 11 R65-A6, A7; lib/fassungen.mjs).
 */
async function programme(s, wo) {
  const neu = await s.neueProgramme();
  ok(!neu.length, `${wo}: ${neu.length} Shader-Programme entstanden erst in der Szene: ${neu.join(' · ')}`);
  const erst = await s.neueFassungen();
  ok(!erst.length, `${wo}: ${erst.length} Shader-Programme zeichnen erst nach dem Laden zum ersten Mal:\n${erst.slice(0, 12).map((x) => `    ${x}`).join('\n')}`);
}

// --- in der Seite ---------------------------------------------------------------------------------------------
/**
 * In der Seite: Das Navi-Ziel der Probe setzen. Das Spiel versteigert unterwegs selbst Ziele – fahreBis setzt es
 * zurück, solange es nicht erreicht ist (wie tools/lib/rundfahrt.mjs). Und der Stream läuft durch, auch wenn niemand
 * bietet, Rempler beenden ihn nicht (wie die Dauerfahrt): Die Probe soll ihre Szenen zeigen, nicht vom Zufall der
 * Gebote abhängen.
 */
function ziel(name) {
  __MA.game.endless = true;
  __MA.game.player.maxHits = 1e6;
  __MA.xxl.target(name);
  window.__SZ_ZIEL = __MA.trip.target;
}

/** Die Helfer der Probe in der Seite anlegen (nach oeffne). */
async function einrichten(s) {
  await s.page.evaluate(`window.__szZiel = ${ziel.toString()}`);
  await s.ev(() => {
    // Noch im selben Schritt das gerade gezeichnete Spielbild lesen, bevor der Browser die Leinwand leert.
    // Ein kleines Abbild reicht und braucht weder einen weiteren Spielschritt noch ein zweites Zeichnen.
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 36;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    function helligkeit() {
      ctx.drawImage(__MA.renderer.domElement, 0, 0, c.width, c.height);
      const p = ctx.getImageData(0, 0, c.width, c.height).data;
      let summe = 0;
      for (let i = 0; i < p.length; i += 4) summe += p[i] + p[i + 1] + p[i + 2];
      return summe / (3 * c.width * c.height);
    }
    __MA.redraw();
    const licht = window.__szLicht = { fahrt: helligkeit(), bilder: [] };
    const step = __MA.step;
    __MA.step = (sek, dt, zeichnen = true) => {
      step(sek, dt, zeichnen);
      if (!zeichnen || __MA.camHook) return; // eigene Kamera der Brunnenbühne
      const szene = __MA.markt.on ? __MA.markt.run.phase : __MA.kaugummi.on ? 'Automat' : __MA.stop.on ? 'Ladestopp'
        : __MA.tvLauf.on ? (__MA.tvLauf.lauf ? 'Sport' : 'BrunnenTV') : null;
      licht.bilder.push({ szene, sek, hell: szene ? helligkeit() : null });
    };
  });
}

// In den Szenen auch zwischen den Standbildern mindestens einmal pro Sekunde nachsehen.
async function bisBild(s, rest) {
  while (rest > 1) {
    await s.schritt(1);
    rest--;
  }
  if (rest > 0) await s.schritt(rest);
}

async function blenden(s, erwartet) {
  const { fahrt, bilder } = await s.ev(() => window.__szLicht);
  ok(fahrt > 0, 'Kein Vergleichsbild der Fahrt');
  let dunkel = 0;
  let lang = 0;
  let wo = '';
  for (const { szene, sek, hell } of bilder) {
    dunkel = szene && hell < fahrt / 10 ? dunkel + sek : 0;
    if (dunkel > lang) {
      lang = dunkel;
      wo = szene;
    }
  }
  ok(lang <= 1, `${wo}: Bild ${lang.toFixed(2)} s lang dunkler als ein Zehntel der Fahrt (${fahrt.toFixed(1)} von 255)`);
  for (const name of erwartet) {
    const werte = bilder.filter((b) => b.szene === name).map((b) => b.hell);
    ok(werte.length, `${name}: kein Bild für die Blendenprobe`);
    if (werte.length && (name === 'einparken' || name === 'ausparken')) {
      console.log(`  ${name}: ${werte.length} Bilder, Helligkeit ${Math.min(...werte).toFixed(1)} bis ${Math.max(...werte).toFixed(1)} von 255`);
    }
  }
}

/** Navi-Ziel setzen (auch einen schon besuchten Ort) und bis kurz vor seinen Brunnenplatz springen, weit: höchstens so viele Meter. */
function zumZiel([name, davor, weit = 40000]) {
  const i = __MA.orte.findIndex((p) => p.name === name);
  const v = __MA.trip.visited;
  if (v.includes(i)) v.splice(v.indexOf(i), 1);
  window.__szZiel(name);
  // Auf dem Weg nach Gelnhausen liegen weitere Plätze. Vor jedem nächsten Sprung
  // den bisherigen Haltepunkt passieren und den tatsächlich erreichten Ort prüfen.
  let r = __MA.xxl.warpTo('spot', davor, weit);
  for (let k = 0; k < (weit > 40000 ? 60 : 8) && r && __MA.trip.section.place !== i; k++) {
    __MA.xxl.warp(2);
    r = __MA.xxl.warpTo('spot', davor, weit);
  }
  if (__MA.trip.section.place !== i || __MA.trip.section.kind !== 'stadt') return null;
  __MA.xxl.auto = true;
  return r ? r.at : null;
}

/** Fährt mit dem Autopiloten, bis wann() in der Seite wahr ist (höchstens max Sekunden Spielzeit); gibt die Zeit zurück. */
async function fahreBis(s, wann, max, dt = 1) {
  for (let t = 0; t <= max; t += dt) {
    if (await s.ev(wann)) return t;
    await s.ev(() => {
      __MA.xxl.auto = true;
      // die Gebote ruhen: Die Probe setzt ihr Ziel nur für die Fahrt, das Navi des Spiels hat keins und schlägt nie zu.
      // Kam ein Gebot kurz vor dem Brunnen, setzte das Zurücksetzen hier den Wagen zwar wieder auf das Ziel, aber er war
      // schon vorbei (so in der Klick-Probe gemessen, Code-Audit 9, 17.12.2026). Das Bieterfenster nach einer Folge
      // bietet trotzdem (ziel.js updateNavi setzt dort T.bid selbst auf 0).
      __MA.game.T.bid = Math.max(__MA.game.T.bid, 99);
      const T = __MA.trip;
      if (T.target >= 0 && window.__SZ_ZIEL >= 0 && T.target !== window.__SZ_ZIEL && !T.visited.includes(window.__SZ_ZIEL)) T.setTarget(window.__SZ_ZIEL);
    });
    await s.schritt(dt);
  }
  return null;
}

// --- 1. BrunnenTV am Ziel, 2. Brunnenbühne -------------------------------------------------------------------------
async function folgeUndBuehne(s) {
  const t0 = Date.now();
  await s.ev(() => {
    // Der Hanauer Ziehbrunnen hat keinen Sprühnebel. Für den Regenbogen
    // muss der Froschbrunnen in Gelnhausen in Betrieb sein.
    __MA.xxl.zustand({ force: 'an' });
    __MA.game.forceRegenbogen = true;
  });
  const at = await s.ev(zumZiel, ['Gelnhausen', 60]);
  if (!ok(at !== null, 'BrunnenTV: Der Brunnenplatz von Gelnhausen liegt nicht auf dem Weg')) return;
  await s.setzen();
  const nach = await fahreBis(s, () => __MA.tv.on, 60);
  if (!ok(nach !== null, 'BrunnenTV: Der Wagen kommt in Gelnhausen an, aber keine Folge beginnt (60 s)')) return;
  const bilder = [];
  const shots = new Set();
  let megafon = false;
  let brunnen = 0;
  let bogen = 0;
  for (const t of [1.2, 3.2, 6, 9, 12]) {
    const jetzt = await s.ev(() => __MA.tv.t);
    await bisBild(s, t - jetzt);
    const tv = await s.ev(() => __MA.tv);
    const b = await s.bild();
    bilder.push(b);
    shots.add(tv.shot);
    ok(tv.on, `BrunnenTV: Die Folge ist bei ${t} s schon vorbei`);
    ok(farben(b) > 20, `BrunnenTV bei ${t} s (${tv.shot}): Das Bild wirkt leer (${farben(b)} Farbtöne)`);
    if ((tv.shot === 'fenster' || tv.shot === 'profil') && tv.megafon) megafon = true;
    if (tv.shot !== 'fenster' && tv.shot !== 'profil') {
      // der Brunnen und der Regenbogen: dasselbe Bild ohne sie
      const ohne = await s.ev(() => {
        const R = __MA.tvLauf;
        const o = R.tv.fountain.object;
        o.visible = false;
        const url1 = (__MA.redraw(), __MA.redraw(), __MA.renderer.domElement.toDataURL('image/png'));
        o.visible = true;
        let url2 = null;
        if (R.bogen) {
          R.bogen.visible = false;
          __MA.redraw();
          __MA.redraw();
          url2 = __MA.renderer.domElement.toDataURL('image/png');
          R.bogen.visible = true;
        }
        return [url1, url2];
      });
      const { PNG } = await import('pngjs');
      const lies = (u) => {
        const p = PNG.sync.read(Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'));
        return { w: p.width, h: p.height, data: p.data };
      };
      brunnen = Math.max(brunnen, anders(b, lies(ohne[0])));
      if (ohne[1]) bogen = Math.max(bogen, anders(b, lies(ohne[1])));
    }
  }
  ok(megafon, `BrunnenTV: Mini Adam hält am Fenster kein Megafon (Einstellungen ${[...shots].join(', ')})`);
  ok(brunnen >= GRENZE.folgeBrunnen, `BrunnenTV: Der Zielbrunnen bedeckt nur ${pct(brunnen)} des Bilds (mindestens ${pct(GRENZE.folgeBrunnen)})`);
  ok(bogen >= GRENZE.bogen, `BrunnenTV: Der erzwungene Regenbogen ist nicht zu sehen (${pct(bogen)} des Bilds, mindestens ${pct(GRENZE.bogen)})`);
  ablegen('brunnentv', bilder);
  console.log(`✓ BrunnenTV in Gelnhausen: Einstellungen ${[...shots].join(', ')}, Brunnen ${pct(brunnen)}, Regenbogen ${pct(bogen)} des Bilds (${sek(t0)})`);

  if (teil('buehne')) await buehne(s);

  // die Folge geht zu Ende, der Wagen darf weiter
  const frei = await fahreBis(s, () => !__MA.tv.on && __MA.tv.released, 40);
  ok(frei !== null, 'BrunnenTV: Nach der Folge darf der Wagen nicht weiter (40 s)');
  await s.ev(() => {
    __MA.game.forceRegenbogen = null;
    __MA.xxl.zustand({ force: null });
  });
}

async function buehne(s) {
  const t0 = Date.now();
  const W0 = await s.ev(() => [innerWidth, innerHeight]);
  await s.page.setViewportSize({ width: 384, height: 216 });
  const arten = await s.ev(() => __MA.city.fountains.list().filter((n) => !n.includes('~') && !n.includes(':')));
  ok(arten.length >= 26, `Brunnenbühne: nur ${arten.length} Brunnenarten im Baukasten`);
  let gegenprobe = false;
  const zeile = [];
  for (const k of arten) {
    // Bühne: der Brunnen der Folge weg, die Art k an seine Stelle (auf eine Insel wie im Spiel), Kamera vor ihn
    await s.ev((k) => {
      const R = __MA.tvLauf;
      const q = R.tv.fountain;
      const alt = q.object;
      alt.visible = false;
      const K = __MA.city.fountains;
      const probe = K.build(k);
      const fi = probe.userData.info || {};
      __MA.city.release(probe);
      const T = __MA.THREE;
      // Vorderseite des Brunnens (+z seines Rahmens) im Rahmen des Wagens: Wandbrunnen zeigen nur dort etwas
      const wq = new T.Quaternion();
      alt.getWorldQuaternion(wq);
      const vorn = new T.Vector3(0, 0, 1).applyQuaternion(wq);
      const cq = new T.Quaternion();
      __MA.tesla.root.updateMatrixWorld();
      __MA.tesla.root.matrixWorld.decompose(new T.Vector3(), cq, new T.Vector3());
      vorn.applyQuaternion(cq.invert());
      const f = R.f;
      // so weit weg, dass er mit Rand ins Bild passt (40° Blickwinkel), auf Augenhöhe
      const D = Math.max((fi.r || 2) + 2, (Math.max(fi.h || 2, (fi.r || 2) * 1.2) * 1.45) / (2 * Math.tan((20 * Math.PI) / 180)));
      const H = Math.max(0.6, (fi.h || 2) * 0.4);
      window.__BUEHNE = {
        k, alt, isl: Math.max(q.r - 0.45, (fi.r || 2) + 1), obj: null,
        kamera(w) {
          const a = Math.atan2(vorn.x, vorn.z) + w;
          __MA.camHook = (c, m) => {
            c.position.set(f.x + Math.sin(a) * D, 1.75, f.z + Math.cos(a) * D).applyMatrix4(m);
            c.lookAt(new T.Vector3(f.x, H, f.z).applyMatrix4(m));
            c.fov = 40;
            c.updateProjectionMatrix();
            c.updateMatrixWorld();
          };
        },
        stelle(z) {
          const B = window.__BUEHNE;
          const K2 = __MA.city.fountains;
          if (B.obj) {
            B.obj.removeFromParent();
            __MA.city.release(B.obj);
            B.obj = null;
          }
          if (!z) return;
          const o = K2.onIsland(B.k, B.isl);
          __MA.applyZustand(o, z, K2.core, B.isl);
          o.position.copy(B.alt.position);
          o.quaternion.copy(B.alt.quaternion);
          o.scale.copy(B.alt.scale);
          B.alt.parent.add(o);
          B.obj = o;
        },
      };
    }, k);
    const stelle = (z) => s.ev((z) => window.__BUEHNE.stelle(z), z);
    // von vorn, schräg links oder schräg rechts: wo der Brunnen am meisten vom Bild bedeckt (ein Laternenpfahl, eine
    // Bank kann vor ihm stehen). Die Kamera setzt ein Schritt der Spielschleife (1/30 s), gezeichnet wird ohne Schritt.
    let best = null;
    for (const w of [0, 0.6, -0.6]) {
      await s.ev((w) => window.__BUEHNE.kamera(w), w);
      await s.schritt(1 / 30);
      await stelle(null);
      const leer = await s.bild(1);
      await stelle('an');
      const an = await s.bild(1);
      const v = anders(an, leer);
      if (!best || v > best.v) best = { v, w, leer, an };
    }
    await s.ev((w) => window.__BUEHNE.kamera(w), best.w);
    await s.schritt(1 / 30);
    const bz = { an: best.an };
    for (const z of ZUSTAENDE) {
      if (z === 'an' || UNSICHTBAR[k]?.includes(z)) continue;
      await stelle(z);
      bz[z] = await s.bild(1);
    }
    ok(best.v >= GRENZE.brunnenImBild, `Brunnenbühne ${k}: Der Brunnen bedeckt nur ${pct(best.v)} des Bilds (mindestens ${pct(GRENZE.brunnenImBild)})`);
    const px = best.an.w * best.an.h;
    const werte = [];
    for (const z of Object.keys(bz)) {
      if (z === 'an') continue;
      const d = anders(bz[z], bz.an);
      werte.push(`${z} ${pct(d)}`);
      ok(d * px >= GRENZE.zustandPunkte, `Brunnenbühne ${k}, ${z}: sieht aus wie „an“ (${Math.round(d * px)} Bildpunkte anders, mindestens ${GRENZE.zustandPunkte})`);
      if (z === 'zaun') ok(d >= GRENZE.zaun, `Brunnenbühne ${k}: Der Bauzaun ändert nur ${pct(d)} des Bilds (mindestens ${pct(GRENZE.zaun)})`);
    }
    if (bz.gefroren) {
      const e = eis(bz.gefroren, bz.an);
      ok(e >= GRENZE.eis, `Brunnenbühne ${k}, gefroren: kein Eis im Bild (${pct(e)} hell und bläulich, mindestens ${pct(GRENZE.eis)})`);
      for (const z of Object.keys(bz)) {
        if (z === 'an' || z === 'gefroren') continue;
        const m = eis(bz.gefroren, bz[z]);
        ok(m >= GRENZE.eisMehr, `Brunnenbühne ${k}, gefroren: nicht mehr Eis als „${z}“ (${pct(m)}, mindestens ${pct(GRENZE.eisMehr)})`);
      }
      werte.push(`Eis ${pct(e)}`);
      // Gegenprobe: dasselbe Bild, nur das Eis (die Teile des Zustands) versteckt – das muss durchfallen
      if (!gegenprobe) {
        await stelle('gefroren');
        await s.ev(() => window.__BUEHNE.obj.traverse((o) => {
          if (o.isMesh && o.userData.zustand) o.visible = false;
        }));
        const ohne = await s.bild(1);
        const e2 = eis(ohne, bz.an);
        gegenprobe = true;
        ok(e2 < GRENZE.eis, `Brunnenbühne, Gegenprobe ${k}: Ohne die Teile des Eises zählt die Probe noch ${pct(e2)} Eis – sie sähe ein fehlendes Eis nicht`);
      }
    }
    await stelle(null);
    await s.ev(() => {
      window.__BUEHNE.alt.visible = true;
      __MA.camHook = null;
    });
    zeile.push(`${k} ${pct(best.v)} (${werte.join(', ')})`);
    ablegen('buehne-' + k, [best.leer, ...Object.values(bz)]);
  }
  ok(gegenprobe, 'Brunnenbühne: keine Art friert zu – die Gegenprobe lief nicht');
  await s.page.setViewportSize({ width: W0[0], height: W0[1] });
  await s.schritt(1 / 30);
  console.log(`✓ Brunnenbühne: ${arten.length} Brunnenarten in jedem Zustand, den sie zeigen können, aus Augenhöhe (${sek(t0)})`);
  if (process.env.SZENEN_LAUT) for (const z of zeile) console.log('    ' + z);
}

// --- 3. Ladestopp --------------------------------------------------------------------------------------------------
async function ladestopp(s) {
  const t0 = Date.now();
  const plan = await s.ev(() => {
    window.__szZiel('Petersberg');
    __MA.game.akku.planStop();
    const T = __MA.trip;
    return T.post >= 0 || T.stop >= 0;
  });
  if (!ok(plan, 'Ladestopp: L plant keinen Ladestopp')) return;
  // bis kurz vor den nächsten Ort oder Park: Sprünge in Schritten, die Welt meldet den Halt nur beim Fahren
  const da = await fahreBis(s, () => __MA.stop.on, 240, 1);
  if (!ok(da !== null, 'Ladestopp: Der Wagen hält nicht zum Laden (240 s)')) return;
  const bilder = [];
  for (const t of [3, 6, 9, 12]) {
    const jetzt = await s.ev(() => __MA.game.akku.sceneT());
    await bisBild(s, t - jetzt);
    const b = await s.bild();
    bilder.push(b);
    ok(farben(b) > 20, `Ladestopp bei ${t} s: Das Bild wirkt leer (${farben(b)} Farbtöne)`);
    ok(await s.ev(() => __MA.stop.on), `Ladestopp: Die Szene ist bei ${t} s schon vorbei`);
  }
  const weiter = await fahreBis(s, () => !__MA.stop.on && !__MA.game.charging && __MA.game.player.speed > 3, 60);
  ok(weiter !== null, 'Ladestopp: Nach dem Laden fährt der Wagen nicht weiter (60 s)');
  ablegen('ladestopp', bilder);
  console.log(`✓ Ladestopp: Einparken, Laden, Ausparken; danach fährt der Wagen (${sek(t0)})`);
}

// --- 4. Kaugummiautomat ---------------------------------------------------------------------------------------------
async function kaugummi(s) {
  const t0 = Date.now();
  // der nächste Automat auf dem Weg nach Borken (Hessen), in einem Ort, der nicht das Ziel ist (zwischen Zielpunkt und
  // Brunnen des Ziels gibt es keinen Tipp und keine Runde: kaugummi.js free, navi.stopping)
  const at = await s.ev(() => {
    window.__szZiel('Borken (Hessen)');
    const r = __MA.xxl.warpTo('kaugummi', 90, 40000);
    return r ? r.at : null;
  });
  if (!ok(at !== null, 'Kaugummiautomat: keiner auf dem Weg nach Borken (Hessen)')) return;
  // der Wagen bremst nie von selbst für den Automaten (Besitzer, 14.12.2026): Hier steht er schon daneben, wie nach
  // dem eigenen Anhalten (world/xxl/kaugummi.js AUTOMAT.stop.at), und K beginnt die Runde
  await s.ev((at) => {
    __MA.xxl.auto = false;
    // Kleingeld für die Ziehungen (im Minus bleibt der Automat zu; am Anfang des Streams ist die Kasse leer)
    __MA.game.money = Math.max(__MA.game.money, 50);
    __MA.xxl.standAt(at - 1.2);
  }, at);
  await s.setzen();
  // was die Runde abspielt (scenes/kaugummi-ton.js): mitschreiben
  await s.ev(() => {
    const a = __MA.ton;
    window.__kgTon = [];
    for (const fn of ['kgAussteigen', 'kgEinsteigen', 'kgMuenze', 'kgRaste', 'kgFall', 'kgLeer', 'kgScam', 'kgJa', 'kgNein']) {
      const f = a[fn];
      a[fn] = function (...x) {
        window.__kgTon.push(fn);
        return f.apply(this, x);
      };
    }
  });
  const k = await s.ev(() => ({ p: __MA.game.kaugummi.press(), on: !!__MA.game.automat }));
  if (!ok(k.p && k.on, `Kaugummiautomat: K daneben beginnt keine Runde (${JSON.stringify(k)})`)) return;
  const da = await fahreBis(s, () => __MA.kaugummi.on, 10);
  if (!ok(da !== null, 'Kaugummiautomat: Die Szene beginnt nicht (10 s)')) return;
  const bilder = [];
  const phasen = new Set();
  // (die Tafel steht da, solange Mini Adam draußen ist, und Kugeln oder Schalen sind gemalt)
  const tafel = new Set();
  // in Vierteln einer Sekunde: Beim Einsteigen (ein, 1,1 s) blendet das Bild über Schwarz ins Cockpit; ein Bild mitten in
  // der Blende ist kein leeres Bild, dann zählt das nächste derselben Phase
  const blende = new Set(['fertig', 'ein']);
  let leer = null;
  for (let i = 0; i < 160 && (await s.ev(() => __MA.kaugummi.on)); i++) {
    const ph = await s.ev(() => (__MA.game.automat ? __MA.game.automat.phase : null));
    if (ph && !phasen.has(ph)) {
      const b = await s.bild();
      if (farben(b) > 20 || !blende.has(ph)) {
        phasen.add(ph);
        bilder.push(b);
        ok(farben(b) > 20, `Kaugummiautomat, ${ph}: Das Bild wirkt leer (${farben(b)} Farbtöne)`);
        if (await s.ev(() => {
          const c = document.querySelector('.kg-tafel:not(.hidden) canvas');
          if (!c || !c.width || !c.height) return false;
          // Der Mittelpunkt kann zwischen zwei Kugeln oder Plätzen liegen.
          const pix = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let deckt = 0;
          for (let j = 3; j < pix.length; j += 4) if (pix[j] > 128) deckt++;
          return deckt > c.width * c.height * 0.002;
        })) tafel.add(ph);
      } else leer = { ph, n: farben(b) };
    }
    await s.schritt(0.25);
  }
  if (leer && !phasen.has(leer.ph)) ok(false, `Kaugummiautomat, ${leer.ph}: Das Bild wirkt leer (${leer.n} Farbtöne)`);
  ok(!(await s.ev(() => __MA.kaugummi.on)), 'Kaugummiautomat: Die Runde endet nicht (40 s)');
  ok(phasen.size >= 3, `Kaugummiautomat: nur die Abschnitte ${[...phasen].join(', ')}`);
  ok([...tafel].sort().join() === 'angebot,fertig,ziehen', `Kaugummiautomat: Die Tafel mit Vorrat und Schale steht nur in ${[...tafel].join(', ') || 'keinem Abschnitt'}`);
  // zu hören (der Besitzer, 16.12.2026: „Es ist sehr still.“): Tür und Karton, je Ziehung Münze, Ratsche, Ding oder
  // Scambetrug, der Ausgang; Tür zu beim Einsteigen
  const ton = await s.ev(() => window.__kgTon);
  const n = (fn) => ton.filter((x) => x === fn).length;
  ok(n('kgAussteigen') === 1 && n('kgEinsteigen') === 1, `Kaugummiautomat: Tür beim Aus-/Einsteigen ${n('kgAussteigen')}/${n('kgEinsteigen')}× statt je 1×`);
  ok(n('kgMuenze') >= 1 && n('kgMuenze') === n('kgFall') + n('kgLeer'), `Kaugummiautomat: ${n('kgMuenze')} Münzen, aber ${n('kgFall')} Dinge und ${n('kgLeer')} Scambetrug`);
  ok(n('kgRaste') >= 2 * n('kgMuenze') && n('kgJa') + n('kgNein') === 1, `Kaugummiautomat: Der Griff rastet ${n('kgRaste')}-mal ein, der Ausgang klingt ${n('kgJa') + n('kgNein')}-mal`);
  ablegen('kaugummi', bilder);
  console.log(`✓ Kaugummiautomat: ${[...phasen].join(' → ')}, Ton: ${n('kgMuenze')} Ziehungen, ${n('kgLeer')} Scambetrug (${sek(t0)})`);
}

// --- 5. Winter -----------------------------------------------------------------------------------------------------
async function winter() {
  const t0 = Date.now();
  // ein Dezembertag mit Frost: Der Keim der Zustände hängt im Spiel an der Uhr (game.js: salt aus streamT)
  let datum = null;
  for (let d = 1; d <= 31 && datum === null; d++) {
    const t = Date.UTC(2026, 11, d, 12);
    if (aussenTemp(t, (t ^ 0x2b7e) >>> 0) <= -2) datum = t;
  }
  if (!ok(datum !== null, 'Winter: kein Dezembertag mit Frost')) return;
  const s = await oeffne({ keim: 3, datum });
  await einrichten(s);
  try {
    const w = await s.ev(() => ({ aussen: __MA.game.aussen, cfg: __MA.xxl.zustand() }));
    ok(w.aussen <= 0 && w.cfg && w.cfg.aussen === w.aussen, `Winter (${new Date(datum).toISOString().slice(0, 10)}): Außentemperatur ${w.aussen} °C, Brunnen würfeln bei ${w.cfg?.aussen} °C`);
    // (gewürfelt friert ein Brunnen nur bei Frost und selten: für das Bild wird es erzwungen)
    await s.ev(() => __MA.xxl.zustand({ force: 'gefroren' }));
    const at = await s.ev(zumZiel, ['Gelnhausen', 60]);
    if (!ok(at !== null, 'Winter: Der Brunnenplatz von Gelnhausen liegt nicht auf dem Weg')) return;
    await s.setzen();
    if (!ok((await fahreBis(s, () => __MA.tv.on, 60)) !== null, 'Winter: keine Folge in Gelnhausen')) return;
    const z = await s.ev(() => __MA.tv.zustand);
    ok(z === 'gefroren', `Winter: Die Folge in Gelnhausen spielt an einem Brunnen im Zustand ${z}, nicht gefroren`);
    // Bilder der echten Kameras von BrunnenTV, mit und ohne das Eis
    const bilder = [];
    let mehr = 0;
    for (const t of [6, 9, 12]) {
      const jetzt = await s.ev(() => __MA.tv.t);
      await bisBild(s, t - jetzt);
      const mit = await s.bild();
      await s.ev(() => __MA.tvLauf.tv.fountain.object.traverse((o) => {
        if (o.isMesh && o.userData.zustand) o.visible = false;
      }));
      const ohne = await s.bild();
      await s.ev(() => __MA.tvLauf.tv.fountain.object.traverse((o) => {
        if (o.isMesh && o.userData.zustand) o.visible = true;
      }));
      bilder.push(mit);
      mehr = Math.max(mehr, eis(mit, ohne));
    }
    ok(mehr >= GRENZE.folgeEis, `Winter: In der Folge am gefrorenen Brunnen ist kein Eis zu sehen (${pct(mehr)}, mindestens ${pct(GRENZE.folgeEis)})`);
    await blenden(s, ['BrunnenTV']);
    // Bei Frost ist jeder Schauer Schnee (Issue 673): Er ist im Bild, hell, und sein Programm hat der Titel schon gezeichnet
    // (unten programme). Sonst stünde das Bild bei der ersten Flocke
    // (um 0 °C fiele Schneeregen: für das Bild ist es kälter)
    await s.ev(() => {
      __MA.game.gradHier = () => -4;
      __MA.rain(1);
      __MA.step(1 / 30);
    });
    const schneit = await s.bild();
    const da = await s.ev(() => {
      const netz = __MA.scene.getObjectByName('Schneefall');
      const war = netz.visible;
      netz.visible = false;
      return war && __MA.game.schneit;
    });
    const kahl = await s.bild();
    let flocken = 0;
    for (let i = 0; i < kahl.data.length; i += 4) if (schneit.data[i] - kahl.data[i] > 12 && schneit.data[i + 2] - kahl.data[i + 2] > 12) flocken++;
    flocken /= kahl.w * kahl.h;
    ok(da && flocken >= GRENZE.flocken, `Winter: Im Schauer bei −4 °C sind keine Flocken zu sehen (${pct(flocken)}, mindestens ${pct(GRENZE.flocken)})`);
    bilder.push(schneit);
    ablegen('winter', bilder);
    ok(!s.fehler.length, `Winter: Die Seite wirft Fehler:\n  ${s.fehler.slice(0, 5).join('\n  ')}`);
    await programme(s, 'Winter');
    console.log(`✓ Winter (${new Date(datum).toISOString().slice(0, 10)}, ${w.aussen} °C): Folge am gefrorenen Brunnen zeigt Eis (${pct(mehr)} des Bilds), im Schauer fallen Flocken (${pct(flocken)}) (${sek(t0)})`);
  } finally {
    await s.zu();
  }
}

// --- 6. Nacht ------------------------------------------------------------------------------------------------------
/** In der Seite: Wo Punkte der Straße [x quer, z = −Meter voraus] im Bild liegen, [x, y] in 0 … 1. */
function imBild(punkte) {
  const { THREE, camera, course } = __MA;
  camera.updateMatrixWorld();
  return punkte.map(([x, z]) => {
    const c = course.at(-z);
    const p = new THREE.Vector3(c.x + x * Math.cos(c.th), c.y, c.z - x * Math.sin(c.th)).project(camera);
    return [(p.x + 1) / 2, (1 - p.y) / 2];
  });
}
/** In der Seite: ein Stück vor dem Fuß jeder Laterne der Orte, von bis Meter voraus. */
function laternenFuesse([von, bis]) {
  const { towns } = __MA.welt;
  const out = [];
  for (const it of towns.items.values()) for (const e of it.group?.visible ? it.plan.items : []) {
    if (towns.kit.info(e.name).kind !== 'lamp') continue;
    const p = new __MA.THREE.Vector3(e.x, 0, e.z + 1).applyMatrix4(it.group.matrixWorld);
    if (-p.z >= von && -p.z <= bis) out.push([p.x, p.z]);
  }
  return out;
}
/** In der Seite: ein Auto dx Meter neben den eigenen Wagen und d Meter voraus stellen (gegen: Es kommt entgegen). */
function autoHin([dx, d, gegen]) {
  const v = (window.__szAuto ??= __MA.fahrzeug('kombi'));
  const g = v.group;
  __MA.gegen.group.add(g);
  __MA.gegen.cars.length = 0;
  __MA.gegen.cars.push({ v });
  const x = __MA.game.player.x + dx;
  g.visible = true;
  g.position.set(x, 0, -d);
  g.rotation.y = gegen ? Math.PI : 0;
  const ri = gegen ? -1 : 1;
  return [[x, -d + ri * (v.length / 2 + 1.2)], [x, -d - ri * (v.length / 2 + 9)]]; // kurz hinter ihm, ein Stück vor ihm
}
async function nacht() {
  const t0 = Date.now();
  const ALLES = ['laternen', 'spiegelbild', 'autos'];
  const s = await oeffne({ keim: 3 });
  await einrichten(s);
  /** Dasselbe Bild mit und ohne (Teile des Lampenlichts, die dunkel bleiben). */
  const paar = async (aus) => {
    const mit = await s.bild();
    await s.ev((a) => __MA.xxl.licht(a), aus);
    const ohne = await s.bild();
    await s.ev(() => __MA.xxl.licht());
    return [mit, ohne];
  };
  const farbe = (b, [x, y]) => [...b.data.slice((Math.round(y * b.h) * b.w + Math.round(x * b.w)) * 4).slice(0, 3)];
  const heller = ([mit, ohne], p) => farbe(mit, p).map((v, k) => v - farbe(ohne, p)[k]);
  const zaehl = ([mit, ohne], gilt) => {
    let n = 0;
    for (let i = 0; i < mit.data.length; i += 4) if (gilt(mit.data[i] - ohne.data[i], mit.data[i + 1] - ohne.data[i + 1], mit.data[i + 2] - ohne.data[i + 2])) n++;
    return n;
  };
  const uhr = (h) => s.ev((u) => { __MA.game.clock = u * 60; }, h);
  try {
    if (!ok(await s.ev(() => typeof __MA.xxl.licht === 'function'), 'Nacht: Es gibt kein Lampenlicht (__MA.xxl.licht)')) return;
    await s.ev((n) => window.__szZiel(n), 'Hanau');
    const wo = await s.stelle({ zu: 'spot', davor: 130, max: 1500000, regen: 0, sicht: 'drone' });
    if (!ok(wo.sec === 'stadt', `Nacht: Der Wagen steht nicht in Hanau (${JSON.stringify(wo)})`)) return;
    await uhr(23);
    await s.schritt(0.2);
    const bilder = [];
    // unter den Laternen: neben dem Wagen, wo seine eigenen Scheinwerfer nicht hinkommen
    const mehr = [];
    let alles = null;
    for (let i = 0; i < 3; i++) {
      const [, z] = (await s.ev(laternenFuesse, [12, 80])).sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
      if (!ok(z < 0, 'Nacht: In Hanau stehen keine Laternen vor dem Wagen')) return;
      await s.ev((d) => __MA.xxl.standAt(__MA.trip.s + d), -z - 3);
      await s.schritt(0.1);
      const da = (await s.ev(imBild, await s.ev(laternenFuesse, [-2, 8]))).filter(([x, y]) => x > 0.02 && x < 0.98 && y > 0.02 && y < 0.98);
      alles = await paar(ALLES);
      bilder.push(...alles);
      for (const p of da) mehr.push(Math.min(...heller(alles, p)));
    }
    ok(mehr.length >= 3 && mehr.every((v) => v >= 12), `Nacht: Unter ${mehr.length} Laternen ist der Boden um ${mehr.join(', ')} von 255 heller als ohne ihr Licht`);
    const anteil = zaehl(alles, (r, g, b) => Math.max(r, g, b) > 24) / (alles[0].w * alles[0].h);
    ok(anteil > 0.08 && anteil < 0.6, `Nacht: Das Lampenlicht macht ${pct(anteil)} des Bilds heller`);
    // (warmes Licht nimmt über die Tonwertkurve ein wenig Blau weg)
    const dunkler = zaehl(alles, (r, g, b) => r + g + b < -6);
    ok(dunkler < 20, `Nacht: Mit Lampenlicht sind ${dunkler} Bildpunkte dunkler`);
    // im Lack des Tesla
    const lack = zaehl(await paar(['spiegelbild']), (r) => r > 24);
    ok(lack > 60, `Nacht: Im Lack spiegeln sich die Laternen nicht (${lack} Bildpunkte)`);
    // ein fremdes Auto neben dem Schein der eigenen Lampen: hinter ihm rot, vor ihm weiß, entgegen und voraus
    const autos = [];
    for (const lage of [[-5.5, 14, false], [-3.5, 46, true]]) {
      const [hinten, vorn] = await s.ev(imBild, await s.ev(autoHin, lage));
      const bild = await paar(['autos']);
      bilder.push(bild[0]);
      const w = heller(bild, vorn);
      ok(Math.min(...w) >= 12, `Nacht: Vor dem Auto (${lage}) liegt kein weißes Licht auf der Straße: ${w.join(' / ')}`);
      autos.push(w);
      if (lage[2]) continue; // (was hinter ihm liegt, verdeckt es)
      const r = heller(bild, hinten);
      ok(r[0] >= 8 && r[1] <= r[0] / 3, `Nacht: Hinter dem Auto (${lage}) liegt kein rotes Licht auf der Straße: ${r.join(' / ')}`);
      autos.push(r);
    }
    await s.ev(() => { __MA.gegen.cars.length = 0; });
    // mittags: dasselbe Bild
    await uhr(12);
    await s.schritt(0.2);
    const tag = await paar(ALLES);
    const anders2 = zaehl(tag, (r, g, b) => r !== 0 || g !== 0 || b !== 0);
    ok(anders2 === 0, `Mittags ändert das Lampenlicht ${anders2} Bildpunkte`);
    ablegen('nacht', bilder);
    ok(!s.fehler.length, `Nacht: Die Seite wirft Fehler:\n  ${s.fehler.slice(0, 5).join('\n  ')}`);
    await programme(s, 'Nacht');
    console.log(`✓ Nacht (Hanau, 23 Uhr): ${mehr.length} Laternen (${mehr.join(', ')} heller), ${pct(anteil)} des Bilds heller, ${lack} Bildpunkte Spiegelung, Autos ${autos.map((a) => a.join('/')).join(' ')}, mittags gleich (${sek(t0)})`);
  } finally {
    await s.zu();
  }
}

// --- 7. Weihnachtsmarkt ---------------------------------------------------------------------------------------------
async function markt() {
  const t0 = Date.now();
  const s = await oeffne({ keim: 3, datum: Date.UTC(2026, 11, 20, 12) });
  await einrichten(s);
  try {
    await s.ev(() => {
      __MA.game.forceRubrik = 'sport';
      __MA.xxl.zustand({ force: 'an' });
    });
    if (!ok((await s.ev(zumZiel, ['Frankfurt am Main', 60])) !== null, 'Weihnachtsmarkt: Der Brunnenplatz von Frankfurt liegt nicht auf dem Weg')) return;
    // Sport endet mit einem schwarzen Bild. Die Fahrt dazwischen zeigt es nicht, die nächste Szene früher schon.
    await s.setzen();
    if (!ok((await fahreBis(s, () => __MA.tv.on, 60)) !== null && await s.ev(() => !!__MA.tvLauf.lauf), 'Weihnachtsmarkt: keine Sportfolge in Frankfurt')) return;
    if (!ok((await fahreBis(s, () => !__MA.tv.on, 40)) !== null, 'Weihnachtsmarkt: Die Sportfolge endet nicht')) return;
    // Geld ist da und der Wagen steht neben der Lücke. Nur die Aktionstaste startet das Einparken.
    const bucht = await s.ev(() => {
      const sec = __MA.trip.section;
      const b = __MA.game.markt.bucht(sec);
      if (!b) return null;
      __MA.xxl.auto = false;
      __MA.game.money = Math.max(__MA.game.money, 100);
      __MA.xxl.standAt((b.s0 + b.s1) / 2);
      return b;
    });
    if (!ok(bucht, 'Weihnachtsmarkt: In Frankfurt fehlt die Parklücke')) return;
    await s.schritt(0.7);
    if (!ok(await s.ev(() => !__MA.markt.on && __MA.game.markt.bereit), 'Weihnachtsmarkt: Angebot neben der Lücke fehlt')) return;
    // Das Menü (ui/kauftafel.js): Beim Einparken und Aussteigen ist es noch nicht da (der Eigentümer, 26.12.2026: „Das Menü
    // beim Einparken möchte ich nicht“), am Tresen stimmt der Chat ab. Pfeil hinunter markiert eine andere Ware, die
    // Aktionstaste nimmt sie
    const menue = () => s.ev(() => {
      const R = __MA.game.markt.run;
      const w = R?.wahl;
      const an = !document.querySelector('.kauf-tafel').classList.contains('hidden');
      return w && { an, ph: R.phase, n: w.auswahl.length, stimmen: w.i, alle: w.stimmen.length, favorit: w.favorit, zeiger: w.zeiger, fest: w.fest, was: R.what?.t, unten: document.querySelector('.kauf-tafel .kg-los span').textContent, dinge: w.auswahl.map((e) => e.t) };
    });
    const bilder = [];
    const gross = {};
    let was = '';
    let leer = null;
    const messen = async () => {
      const R = await s.ev(() => {
        const r = __MA.game.automat;
        return r && { ph: r.phase, was: r.what?.t, offen: __MA.markt.rahmen.visible };
      });
      // (beim Aus- und Einsteigen liegt das Bild ein paar Zehntelsekunden im Dunkeln: dann zählt das nächste)
      if (!R?.offen || R.ph in gross) return;
      was = R.was;
      const mit = await s.bild(1);
      if (farben(mit) > 20) {
        await s.ev(() => (__MA.markt.rahmen.visible = false));
        gross[R.ph] = anders(mit, await s.bild(1));
        await s.ev(() => (__MA.markt.rahmen.visible = true));
        bilder.push(mit);
      } else leer = R.ph;
    };
    /** Einparken, aussteigen und warten, bis der Wunsch des Chats feststeht: das Menü von da, sonst null. */
    const zumTresen = async () => {
      await s.page.keyboard.press('e');
      await s.schritt(0.2);
      if (!ok(await s.ev(() => __MA.markt.on), 'Weihnachtsmarkt: In der Parklücke beginnt keine Szene (2 s)')) return null;
      let M = await menue();
      for (let i = 0; i < 40 && M && M.ph !== 'wahl'; i++) {
        if (!ok(!M.an && !M.stimmen, `Weihnachtsmarkt: Das Menü steht schon vor dem Tresen da (${JSON.stringify(M)})`)) return null;
        await messen();
        await s.schritt(0.5);
        M = await menue();
      }
      for (let i = 0; i < 20 && M && M.stimmen < M.alle; i++) {
        await messen();
        await s.schritt(0.3);
        M = await menue();
      }
      await s.schritt(0.7);
      return ok(M?.an && M.ph === 'wahl' && !M.was, `Weihnachtsmarkt: Am Tresen fehlt das Menü (${JSON.stringify(M)})`) ? M : null;
    };
    // Beim ersten Mal nimmt der Spieler nichts. Die Zeit läuft im Menü ab (hier vorgestellt), dann sagt Mini Adam, dass er sich nicht
    // entscheiden konnte, die Waren bleiben liegen, und er steigt ohne Einkauf wieder ein (der Eigentümer, 27.12.2026: „Wenn beim
    // Mitleidskauf nichts gewählt wird, wird auch nichts gekauft“)
    if (!(await zumTresen())) return;
    const kasse = () => s.ev(() => [__MA.game.gags.mitleid.n, __MA.game.breakdown['Mitleidskäufe'] || 0]);
    const vorherKasse = await kasse();
    await s.ev(() => (__MA.game.markt.run.wahl.ab -= 14));
    await s.schritt(0.2);
    const knapp = await menue();
    ok(knapp?.ph === 'wahl' && /^Noch [3-6] s, sonst kauft er nichts$/.test(knapp.unten), `Weihnachtsmarkt: Dass die Zeit abläuft, steht nicht im Menü (${JSON.stringify(knapp)})`);
    for (let i = 0; i < 80 && (await s.ev(() => __MA.markt.on)); i++) {
      await messen();
      await s.schritt(0.3);
    }
    const ohne = await s.ev(() => ({ laeuft: __MA.markt.on, tafel: !document.querySelector('.kauf-tafel').classList.contains('hidden') }));
    ok(!ohne.laeuft && !ohne.tafel && !was && String(await kasse()) === String(vorherKasse), `Weihnachtsmarkt: Ohne Wahl kein Ende ohne Einkauf (${JSON.stringify([ohne, was, await kasse(), vorherKasse])})`);
    // Danach darf er noch einmal einparken, wenn er ein Stück zurücksetzt
    await s.ev((b) => (__MA.game.player.s = (b.s0 + b.s1) / 2), bucht);
    await s.schritt(0.7);
    const vorher = await zumTresen();
    if (!vorher) return;
    // Von selbst ist nichts ausgesucht: Die Aktionstaste kauft noch nichts (der Eigentümer, 27.12.2026: „Beim Mitleidskauf sollte die
    // Wahl nicht automatisch auf das getroffen werden, was der Chat will“)
    await s.page.keyboard.press('e');
    await s.schritt(9);
    const wartet = await menue();
    ok(wartet?.an && wartet.ph === 'wahl' && wartet.zeiger === null && !wartet.fest && !wartet.was, `Weihnachtsmarkt: Ohne eigene Auswahl gilt schon etwas (${JSON.stringify(wartet)})`);
    await s.page.keyboard.press('ArrowDown');
    await s.schritt(0.1);
    const markiert = await menue();
    await s.page.keyboard.press('e');
    await s.schritt(0.2);
    const genommen = await menue();
    const soll = 0; // (der erste Druck hinunter markiert die oberste Ware)
    ok(markiert.ph === 'wahl' && markiert.zeiger === soll && !markiert.fest && genommen.ph === 'wahl' && genommen.was === vorher.dinge[soll], `Weihnachtsmarkt: Pfeil und Aktionstaste nehmen nicht „${vorher.dinge[soll]}“ (${JSON.stringify([markiert, genommen])})`);
    for (let i = 0; i < 100 && (await s.ev(() => __MA.markt.on)); i++) {
      await messen();
      await s.schritt(0.5);
    }
    ok(!(await s.ev(() => __MA.markt.on)), 'Weihnachtsmarkt: Der Einkauf endet nicht (50 s)');
    ok(!leer || leer in gross, `Weihnachtsmarkt, ${leer}: Das Bild wirkt leer`);
    for (const [ph, min] of [['aus', GRENZE.marktFern], ['wahl', GRENZE.marktFern], ['nichts', GRENZE.marktFern], ['rede', GRENZE.marktFern], ['gabe', GRENZE.marktNah], ['zeigen', GRENZE.marktNah]]) {
      ok(gross[ph] >= min, `Weihnachtsmarkt, ${ph}: Von Mini Adam sind ${pct(gross[ph] ?? 0)} des Bilds zu sehen, mindestens ${pct(min)}`);
    }
    await blenden(s, ['Sport', 'einparken', 'ausparken']);
    ablegen('markt', bilder);
    ok(!s.fehler.length, `Weihnachtsmarkt: Die Seite wirft Fehler:\n  ${s.fehler.slice(0, 5).join('\n  ')}`);
    await programme(s, 'Weihnachtsmarkt');
    console.log(`✓ Weihnachtsmarkt (Frankfurt am Main, ${was}): ${Object.entries(gross).map(([ph, g]) => `${ph} ${pct(g)}`).join(', ')} (${sek(t0)})`);
  } finally {
    await s.zu();
  }
}

// --- 8. Erlebnisse an der Parklücke ----------------------------------------------------------------------------------
/**
 * Je Teil eins: ort, laden (data-erlebnisse.js), rahmen – so heißt Mini Adam mit seinen Sachen in der Szene, tasten – so oft Pfeil nach
 * unten, posten und euro – was danach gebucht ist, folge – die Phasen der Reihe nach, groesse – je Bild (tut oder Phase) so viel davon müssen
 * er und seine Sachen füllen, lang – so lange steht ein Bild vorher (sonst eine Sekunde).
 */
const BESUCHE = {
  ed: {
    name: 'Ed Debbie’s', ort: 'Chicago', laden: 'edDebevics', rahmen: 'Besuch bei Ed Debbie’s', tasten: 3, posten: 'Ed Debbie’s', euro: -48,
    folge: 'einparken,aus,besuch,wahl,zahlt,danach,ein,ausparken', groesse: { hut: 0.12, burger: 0.018, party: 0.012, zeigt: 0.12, wahl: 0.006 }, lang: { party: 3 },
  },
  gifhorn: {
    name: 'Kinderauto', ort: 'Gifhorn', laden: 'kinderauto', rahmen: 'Bei der Großfamilie: Besuch', tasten: 1, posten: 'Kinderauto', euro: -2,
    folge: 'einparken,aus,besuch,wahl,danach,ein,ausparken', groesse: { zeigt: 0.008, muenzen: 0.05, wahl: 0.012 }, lang: {},
  },
  massage: {
    name: 'Wassermassage', ort: 'San Francisco', laden: 'wassermassage', rahmen: 'Die Wassermassage: Besuch', tasten: 2, posten: 'Wassermassage', euro: -30,
    folge: 'einparken,aus,besuch,wahl,danach,ein,ausparken', groesse: { zeigt: 0.015, stark: 0.08, kitzelt: 0.09, karte: 0.04, wahl: 0.015 }, lang: {},
  },
  // (die Kasse kostet nichts: Er arbeitet dort)
  kasse: {
    name: 'Kasse 2', ort: 'Königsbrunn', laden: 'kasse2', rahmen: 'Kasse 2: Besuch', tasten: 2, posten: 'Mitleidskäufe', euro: undefined,
    folge: 'einparken,aus,besuch,wahl,danach,ein,ausparken', groesse: { bereit: 0.004, pomelo: 0.08, rechnet: 0.05, treue: 0.08, wahl: 0.015 }, lang: {},
  },
  // (der Eintritt ist geschenkt)
  baellebad: {
    name: 'Bällebad', ort: 'Leuna', laden: 'baellebad', rahmen: 'Das Bällebad: Besuch', tasten: 2, posten: 'Mitleidskäufe', euro: undefined,
    folge: 'einparken,aus,besuch,wahl,danach,ein,ausparken', groesse: { begruesst: 0.006, wirft: 0.08, tastet: 0.02, umarmt: 0.04, wahl: 0.015 }, lang: {},
  },
  // (Kuchen und Schokolade waren geschenkt)
  katzen: {
    name: 'Katzencafé', ort: 'München', laden: 'katzencafe', rahmen: 'Das Katzencafé: Besuch', tasten: 1, posten: 'Mitleidskäufe', euro: undefined,
    folge: 'einparken,aus,besuch,wahl,danach,ein,ausparken', groesse: { bittet: 0.02, schnuppert: 0.03, gebueckt: 0.03, strahlt: 0.05, wahl: 0.015 }, lang: {},
  },
  // (den Hut haben die Zuschauer bezahlt, und was der Ritt gekostet hat, sagt das Video nicht)
  bulle: {
    name: 'Bullenreiten', ort: 'Fort Worth', laden: 'bulle', rahmen: 'Der Bulle: Besuch', tasten: 1, posten: 'Mitleidskäufe', euro: undefined,
    folge: 'einparken,aus,besuch,wahl,danach,ein,ausparken', groesse: { hut: 0.03, unterschreibt: 0.03, huepft: 0.03, sturz: 0.008, hand: 0.03, wahl: 0.015 }, lang: {},
  },
  // (was die Fahrt gekostet hat, sagt das Video nicht)
  ballon: {
    name: 'Ballonfahrt', ort: 'Warstein', laden: 'ballon', rahmen: 'Der Ballon: Besuch', tasten: 1, posten: 'Mitleidskäufe', euro: undefined,
    folge: 'einparken,aus,besuch,wahl,danach,ein,ausparken', groesse: { wartet: 0.03, eng: 0.01, ruhig: 0.01, haelt: 0.02, zeigtDose: 0.015, wahl: 0.01 }, lang: {},
  },
  // (die Kekse waren umsonst)
  kekse: {
    name: 'Glückskekse', ort: 'Speyer', laden: 'glueckskekse', rahmen: 'Die Glückskekse: Besuch', tasten: 1, posten: 'Mitleidskäufe', euro: undefined,
    folge: 'einparken,aus,besuch,wahl,danach,ein,ausparken', groesse: { zeigtKeks: 0.03, zeigtName: 0.03, gibtName: 0.01, liestVor: 0.01, fragtBild: 0.01, zeigtZettel: 0.03, wahl: 0.01, foto: 0.01 }, lang: {},
  },
};
async function besuch({ name: wer, ort, laden: soll, rahmen, tasten, posten, euro, folge, groesse, lang }) {
  const t0 = Date.now();
  const s = await oeffne({ keim: 5, datum: Date.UTC(2026, 9, 20, 12) });
  await einrichten(s);
  try {
    if (!ok((await s.ev(zumZiel, [ort, 45, 1500000])) !== null, `${wer}: Der Brunnenplatz von ${ort} liegt nicht auf dem Weg`)) return;
    await s.setzen();
    const laden = await s.ev(() => {
      const sec = __MA.trip.section;
      const b = __MA.game.markt.bucht(sec);
      __MA.xxl.auto = false;
      __MA.xxl.zustand({ force: 'an' });
      __MA.game.money = Math.max(__MA.game.money, 100);
      if (b) __MA.xxl.standAt((b.s0 + b.s1) / 2);
      return b && __MA.game.markt.laden(sec);
    });
    await s.schritt(0.7);
    if (!ok(laden === soll && await s.ev(() => __MA.game.markt.bereit), `${wer}: An der Parklücke von ${ort} steht ${laden}, oder sie bietet nichts an`)) return;
    await s.page.keyboard.press('e');
    await s.schritt(0.2);
    // Das Einparken und die langen Sätze sind vorgespult: Jeder Schritt steht eine Sekunde lang da
    await s.ev(() => (__MA.game.markt.run.phaseT = __MA.game.t - __MA.game.markt.run.fahrt.ein + 0.3));
    const lage = () => s.ev(() => {
      const R = __MA.game.markt.run;
      return R && { ph: R.phase, i: R.i, tut: R.schritt?.tut, tafel: !document.querySelector('.kauf-tafel').classList.contains('hidden') };
    });
    const adam = (an) => s.ev(([v, n]) => __MA.scene.traverse((o) => {
      // (in Gifhorn sitzt er im Kinderauto, das gehört zum Ort)
      if (o.name !== n && o.name !== 'MiniAdam') return;
      if (!v) o.userData.vorher = o.visible;
      o.visible = v && o.userData.vorher;
    }), [an, rahmen]);
    const bilder = [];
    const gross = {};
    const reihe = new Set();
    let L = await lage();
    for (let k = 0; k < 90 && L; k++) {
      if (!reihe.has(L.ph)) reihe.add(L.ph);
      ok(L.tafel === (L.ph === 'wahl'), `${wer}: Die Tafel am Rand steht in ${L.ph} ${L.tafel ? 'da' : 'nicht da'}`);
      const name = L.ph === 'besuch' || L.ph === 'danach' ? L.tut : L.ph;
      if (name in groesse && !(name in gross)) {
        await s.schritt(lang[name] ?? 1);
        const mit = await s.bild(1);
        await adam(false);
        gross[name] = anders(mit, await s.bild(1));
        await adam(true);
        ok(farben(mit) > 20, `${wer}, ${name}: Das Bild wirkt leer`);
        bilder.push(mit);
      }
      if (L.ph === 'wahl') {
        // (bei Ed das dritte Trinkgeld von oben)
        // (zwischen zwei Tastendrücken ein Schritt des Spiels, sonst zählen sie als einer)
        for (let i = 0; i < tasten; i++) {
          await s.page.keyboard.press('ArrowDown');
          await s.schritt(0.1);
        }
        await s.page.keyboard.press('e');
        for (let i = 0; i < 20 && (await lage()).ph === 'wahl'; i++) await s.schritt(0.2);
      } else {
        // (gesagt ist gesagt: gleich der nächste Schritt)
        await s.ev(() => {
          const R = __MA.game.markt.run;
          if (R?.phase !== 'besuch' && R?.phase !== 'danach') return;
          if (R.satz) R.satz.ende = true;
          R.seit -= 9;
          R.stille -= 9;
        });
        await s.schritt(L.ph === 'besuch' || L.ph === 'danach' ? 0.7 : 0.3);
      }
      L = await lage();
    }
    ok([...reihe].join() === folge && !L, `${wer}: Der Besuch läuft so ab: ${[...reihe]}${L ? ` und endet nicht (${JSON.stringify(L)})` : ''}`);
    const nachher = await s.ev((p) => [__MA.game.breakdown[p], __MA.markt.on], posten);
    ok(nachher[0] === euro && !nachher[1], `${wer}: gebucht sind ${nachher[0]} €, Szene ${nachher[1] ? 'läuft noch' : 'aus'}`);
    for (const [name, min] of Object.entries(groesse)) ok(gross[name] >= min, `${wer}, ${name}: Mini Adam und seine Sachen füllen ${pct(gross[name] ?? 0)} des Bilds, mindestens sollen es ${pct(min)} sein`);
    ablegen(soll, bilder);
    ok(!s.fehler.length, `${wer}: Die Seite wirft Fehler:\n  ${s.fehler.slice(0, 5).join('\n  ')}`);
    await programme(s, wer);
    console.log(`✓ ${wer} (${ort}): ${Object.entries(gross).map(([ph, g]) => `${ph} ${pct(g)}`).join(', ')} (${sek(t0)})`);
  } finally {
    await s.zu();
  }
}

// --- Lauf ----------------------------------------------------------------------------------------------------------
// (Mit einem Schreibfehler hinter --nur lief gar nichts, und am Ende stand „0/0 bestanden“ – gefunden von Codex, 28.12.2026)
const NAMEN = ['szenen', 'erlebnisse', 'erlebnisse1', 'erlebnisse2', 'folge', 'buehne', 'laden', 'kaugummi', 'winter', 'nacht', 'markt', ...Object.keys(BESUCHE)];
const fremd = [...(NUR ?? [])].filter((n) => !NAMEN.includes(n));
if (fremd.length) {
  console.log(`FEHLER: --nur kennt „${fremd.join('“ und „')}“ nicht. Es gibt: ${NAMEN.join(', ')}`);
  process.exit(1);
}
if (teil('folge') || teil('buehne') || teil('laden') || teil('kaugummi')) {
  const s = await oeffne({ keim: 3 });
  await einrichten(s);
  try {
    if (teil('folge') || teil('buehne')) await folgeUndBuehne(s);
    if (teil('laden')) await ladestopp(s);
    if (teil('kaugummi')) await kaugummi(s);
    ok(!s.fehler.length, `Die Seite wirft Fehler:\n  ${s.fehler.slice(0, 5).join('\n  ')}`);
    const erwartet = [];
    if (teil('folge') || teil('buehne')) erwartet.push('BrunnenTV');
    if (teil('laden')) erwartet.push('Ladestopp');
    if (teil('kaugummi')) erwartet.push('Automat');
    await blenden(s, erwartet);
    await programme(s, 'Folge, Bühne, Laden, Kaugummiautomat');
  } finally {
    await s.zu();
  }
}
if (teil('winter')) await winter();
if (teil('nacht')) await nacht();
if (teil('markt')) await markt();
for (const [name, B] of Object.entries(BESUCHE)) if (teil(name)) await besuch(B);

console.log(`${checks - fails}/${checks} Prüfungen bestanden (${sek(t00)})`);
if (fails) process.exit(1);
