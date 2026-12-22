// Flimmer-Probe: Was ruhig stehen soll, flimmert nicht, wenn der Wagen langsam fährt. Entstanden aus Code-Audit 6
// (13.12.2026, Befund 7): Geprüft wurde Flimmern nur an einer Ursache, dem Raster der Sonnenschatten
// (schattenraster-test). Was sonst flimmern kann – zwei Flächen in derselben Ebene (Z-Fighting), Schattenakne,
// Formen, die an einer Schwelle hin und her springen, Zeilen, die an und aus gehen – sah keine Probe.
//
//   npm run flimmer                     (braucht docs/game.js: npm run build)
//   npm run flimmer -- --bilder ORDNER  legt je Stelle ein Bild ab, Flimmerpunkte rot
//   npm run flimmer -- --docs ../alt/docs  prüft einen anderen gebauten Stand
//
// So wird gemessen: An einigen Stellen der Reise (Ort, Brunnenplatz, Landstraße, Autobahn, Brücke) fährt der Wagen
// mit Schritttempo (3 m/s), Bild für Bild (1/60 s, also 5 cm je Bild), und die Probe sieht sich je drei aufeinander
// folgende Bilder an. Ein Bildpunkt flimmert, wenn er von Bild 1 zu Bild 2 deutlich heller (oder dunkler) wird und zu
// Bild 3 deutlich zurück, fast auf den alten Wert. Was sich nur bewegt (die Welt zieht vorbei, Autos fahren), ändert
// einen Bildpunkt in eine Richtung, nicht hin und zurück. Der Verkehr steht still und ist ausgeblendet; gezählt wird
// der Anteil der Bildpunkte, die flimmern, im Mittel über alle Bildtripel einer Stelle.
// Gegenprobe im Lauf: Eine Fläche in derselben Ebene wie die Fahrbahn, anders gefärbt (Z-Fighting, wie es ein doppelt
// gebautes Bauteil hätte), muss die Grenze reißen.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { oeffne, alsPng } from './lib/spielseite.mjs';
import { rundfahrt, ZIELE } from './lib/rundfahrt.mjs';

const arg = (name) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : null;
};
const BILDER = arg('bilder') || null;
const DOCS = arg('docs') || undefined; // ein anderer gebauter Stand (Gegenprobe am alten Stand)
if (BILDER) mkdirSync(BILDER, { recursive: true });

const SCHWELLE = 20; // so viel (0…255, Helligkeit) muss sich ein Bildpunkt hin und wieder zurück ändern
const ZURUECK = 8; // … und so nah liegt er danach wieder am alten Wert
const BILDER_JE_STELLE = 24;
const TEMPO = 3; // m/s
const GRENZE = Number(process.env.FLIMMER_GRENZE || 0.0005); // Anteil flimmernder Bildpunkte je Tripel, im Mittel
// die Stellen: die Rundfahrt der Welt-Probe (tools/lib/rundfahrt.mjs) über die ersten drei Ziele, je Art ein, zwei Halte
const ZIELE_HIER = ZIELE.slice(0, 3);
const QUOTE_HIER = { stadt: 1, platz: 1, land: 2, ab: 1, ausfahrt: 1, ramp: 1, 'bruecke-ab': 1 };
const MUSS_HIER = { stadt: 1, platz: 1, land: 1, ab: 1 };
// … und dort noch einmal bei Nacht (Lampenlicht, world/xxl/lichtkarte.js) und auf nasser Straße (Pfützen, Spiegelbilder und
// Lichtstreifen der Laternen, world/road.js und fx/spiegelung.js): Auch das liegt still. Die fallenden Tropfen selbst sind
// dafür ausgeblendet.
const LAGEN = { stadt: [{}, { nacht: true }, { nacht: true, regen: true }], platz: [{}, { nacht: true }], ab: [{}, { regen: true }] };
const NACHT = 23; // die Reiseuhr in Minuten: 0:23 Uhr

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

const hell = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

/** Flimmerpunkte in drei Bildern: Maske (1 = flimmert) und Anteil. */
function flimmern(a, b, c) {
  const n = a.w * a.h;
  const maske = new Uint8Array(n);
  let z = 0;
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    const x = hell(a.data, i);
    const y = hell(b.data, i);
    const w = hell(c.data, i);
    const d1 = y - x;
    const d2 = w - y;
    if (Math.abs(d1) > SCHWELLE && Math.abs(d2) > SCHWELLE && Math.sign(d1) !== Math.sign(d2) && Math.abs(w - x) < ZURUECK) {
      maske[p] = 1;
      z++;
    }
  }
  return { maske, anteil: z / n };
}

/**
 * Wagen langsam fahren lassen, Bild für Bild; der Verkehr steht und ist weg. Die Kamera schwebt 3 m vor dem Wagen in
 * 1,6 m Höhe und gleitet gleichmäßig mit ihm (Lage und Richtung vom ersten Bild an fest): Sie wackelt nicht mit der
 * Federung, sonst zitterte jede Kante im Bild hin und her und sähe aus wie Flimmern.
 */
async function fahrt(s, vorher) {
  await s.ev(() => {
    const T = __MA.THREE;
    const m = __MA.tesla.root.matrixWorld.elements;
    const fwd = new T.Vector3(m[8], 0, m[10]).normalize();
    window.__flimmerBahn = { p: new T.Vector3(m[12], m[13], m[14]), fwd, i: 0 };
    __MA.camHook = (c) => {
      const B = window.__flimmerBahn;
      const o = B.p.clone().addScaledVector(B.fwd, 3 + B.i * 0.05);
      c.position.set(o.x, o.y + 1.6, o.z);
      c.lookAt(o.x + B.fwd.x * 60, o.y + 0.6, o.z + B.fwd.z * 60);
      c.updateMatrixWorld();
    };
  });
  const bilder = [];
  for (let i = 0; i < BILDER_JE_STELLE; i++) {
    await s.ev(([v, f, i]) => {
      const p = __MA.game.player;
      p.speed = v;
      window.__flimmerBahn.i = i;
      if (f) new Function(f)();
      window.__UHR.vor(1000 / 60);
      __MA.step(1 / 60, 1 / 60);
      __MA.traffic.group.visible = false;
      __MA.scene.getObjectByName('Regen').visible = false;
    }, [TEMPO, vorher || null, i]);
    bilder.push(await s.bild(1));
  }
  await s.ev(() => {
    __MA.camHook = null;
  });
  return bilder;
}

function auswerten(bilder) {
  let summe = 0;
  let max = 0;
  const w = bilder[0].w;
  const h = bilder[0].h;
  const haeufig = new Uint16Array(w * h);
  for (let i = 0; i + 2 < bilder.length; i++) {
    const r = flimmern(bilder[i], bilder[i + 1], bilder[i + 2]);
    summe += r.anteil;
    max = Math.max(max, r.anteil);
    for (let p = 0; p < r.maske.length; p++) haeufig[p] += r.maske[p];
  }
  return { mittel: summe / (bilder.length - 2), max, haeufig };
}

/** Das mittlere Bild, flimmernde Punkte rot. */
function markiert(b, haeufig) {
  const data = Buffer.from(b.data);
  for (let p = 0; p < haeufig.length; p++) {
    if (!haeufig[p]) continue;
    data[p * 4] = 255;
    data[p * 4 + 1] = 0;
    data[p * 4 + 2] = 0;
  }
  return { w: b.w, h: b.h, data };
}

const t0 = Date.now();
const s = await oeffne({ keim: 5, docs: DOCS });
try {
  await s.ev(() => {
    __MA.game.endless = true;
    __MA.game.player.maxHits = 1e6;
    // (ohne Cockpit: Die Kamera der Probe schwebt vor dem Wagen, Innenraum und Hände gehören nicht ins Bild)
    __MA.view = 'drone';
  });
  const ergebnis = [];
  await rundfahrt(
    s,
    async (h) => {
      await s.ev(() => {
        __MA.traffic.reset();
        __MA.traffic.passive = true;
      });
      await s.setzen();
      const uhr = await s.ev(() => __MA.game.clock);
      for (const { nacht, regen } of LAGEN[h.art] ?? [{}]) {
        if (nacht || regen) {
          await s.ev(([u, r]) => {
            __MA.game.clock = u;
            __MA.rain(r);
          }, [nacht ? NACHT : uhr, regen ? 1 : 0]);
          await s.schritt(0.1);
        }
        const lage = `${nacht ? ' bei Nacht' : ''}${regen ? ' im Regen' : ''}`;
        const bilder = await fahrt(s);
        const r = auswerten(bilder);
        const name = `${h.nr} ${h.art}${h.name ? ' ' + h.name : ''}${lage} (vor ${h.ziel}, s = ${h.s})`;
        ergebnis.push({ name, ...r });
        console.log(`${name.padEnd(48)} flimmernd im Mittel ${(r.mittel * 100).toFixed(3)} %, höchstens ${(r.max * 100).toFixed(3)} %`);
        ok(r.mittel <= GRENZE, `${name}: ${(r.mittel * 100).toFixed(3)} % der Bildpunkte flimmern (Grenze ${(GRENZE * 100).toFixed(3)} %)`);
        if (BILDER) writeFileSync(join(BILDER, `flimmer-${String(h.nr).padStart(2, '0')}-${h.art}${lage.replace(/ bei | im /g, '-').toLowerCase()}.png`), alsPng(markiert(bilder[bilder.length >> 1], r.haeufig)));
      }
      await s.ev((u) => {
        __MA.traffic.passive = false;
        __MA.game.clock = u;
        __MA.rain(0);
      }, uhr);
    },
    { ziele: ZIELE_HIER, quote: QUOTE_HIER, muss: MUSS_HIER },
  );
  ok(ergebnis.length >= 7, `nur ${ergebnis.length} Stellen gemessen`);

  // Gegenprobe: zwei gleich große Wände 0,1 mm hintereinander, rot und blau, 40 m voraus schräg zur Fahrt (Z-Fighting,
  // wie es ein doppelt gebautes Bauteil hätte)
  {
    await s.ev(() => {
      const T = __MA.THREE;
      const m = __MA.tesla.root.matrixWorld.elements;
      const p = new T.Vector3(m[12], m[13], m[14]);
      const fwd = new T.Vector3(m[8], 0, m[10]).normalize();
      const g = new T.Group();
      g.name = 'Flimmer-Gegenprobe';
      for (const [farbe, z] of [[0xd02020, 0], [0x2040d0, 0.0001]]) {
        const w = new T.Mesh(new T.PlaneGeometry(12, 6), new T.MeshBasicMaterial({ color: farbe, side: T.DoubleSide }));
        w.position.set(0, 3, z);
        g.add(w);
      }
      const o = p.clone().addScaledVector(fwd, 43);
      g.position.copy(o);
      g.rotation.y = Math.atan2(fwd.x, fwd.z) + 0.5;
      __MA.scene.add(g);
      g.updateMatrixWorld(true);
      window.__flimmerGegen = g;
    });
    const bilder = await fahrt(s);
    const r = auswerten(bilder);
    console.log(`Gegenprobe    Z-Fighting: flimmernd im Mittel ${(r.mittel * 100).toFixed(3)} %`);
    ok(r.mittel > GRENZE * 4, `Gegenprobe: Z-Fighting zweier Wände flimmert nur ${(r.mittel * 100).toFixed(3)} % – die Probe sieht kein Flimmern`);
    if (BILDER) writeFileSync(join(BILDER, 'flimmer-gegenprobe.png'), alsPng(markiert(bilder[bilder.length >> 1], r.haeufig)));
    await s.ev(() => __MA.scene.remove(window.__flimmerGegen));
  }
  for (const f of s.fehler) ok(false, f);
} finally {
  await s.zu();
}
console.log(`${checks} Prüfungen, ${fails} Fehler (${Math.round((Date.now() - t0) / 1000)} s)`);
if (fails) process.exit(1);
console.log('Flimmer-Probe: in Ordnung');
