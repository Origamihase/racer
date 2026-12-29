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
// Bild 3 deutlich zurück, fast auf den alten Wert. Die Kamera blickt von einer festen Stelle der Straße voraus.
// Der Verkehr steht still und ist ausgeblendet. Gezählt wird der mittlere Anteil über alle Bildtripel einer Stelle.
// Gegenprobe im Lauf: Zwei fast deckungsgleiche, verschiedenfarbige Wände vor der Kamera müssen flimmern.
//
// Dazu die Schatten der Sonne aus dem Blick des Spielers (Testfahrt 23.12.2026: „jede Menge flimmernder Schatten“). In
// Schritttempo, vom festen Blickpunkt aus, war davon nichts zu sehen. Gemessen wird der Schatten allein,
// dasselbe Bild ohne die beiden Schattenkarten minus das Bild:
// - Fetzen (an jeder Stelle): der Schatten eines Bildpunkts gegen das Mittel aus vier Bildern, die um einen viertel Bildpunkt
//   versetzt sind. Weicht er ab, fragt der Bildpunkt die Karte nur an einem Fleck, obwohl er in der Ferne viele Texel
//   überdeckt. In jedem Bild der Fahrt trifft er einen anderen, und der Schatten zerreißt.
// - Striche (Autobahn, 120 km/h): zwölf Bilder hintereinander. Gezählt wird, wo der Schatten dreimal umkehrt, also hell,
//   dunkel, hell, dunkel: So huscht vorbei, was sich neben der Straße alle paar Meter wiederholt.
//   Es zählen nur Bilder, in denen der Bildpunkt die Fläche zeigt, auf der der Schatten liegt (Boden, Fahrbahn, Planken).
//   Zieht etwas Einzelnes davor vorbei, das in der Sonne steht (Pfosten, Stämme, Grasbüschel), dann wechselt der Bildpunkt
//   zwischen beiden, und der Schatten dahinter liegt still. Bis zum 24.12.2026 zählte das mit: Seit hohe Wälder bis an die
//   Autobahn reichen, liegt der Streifen hinter der Planke gegenüber im Schatten, und jeder ihrer Pfosten galt als Strich
//   (0,065 %, davon 0,009 % auf einer Fläche).
// Gegenproben im Lauf: dieselbe Stelle mit einer einzigen Abfrage je Bildpunkt und mit Pfosten, die Schatten werfen.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
// Die Grenzen der Schatten (Anteil der Bildpunkte). Fetzen, gemessen am 23.12.2026 vor und nach der Korrektur: auf der
// Autobahn 0,264 und 0,006 %, im Ort 0,127 und 0,019 %, auf der Landstraße 0,089 und 0,004 %. Striche, gemessen am 24.12.2026
// auf durchgehenden Flächen: 0,009 % neben den neuen Wäldern, 0,000 % neben den alten; werfen die Pfosten Schatten, 0,034
// und 0,026 %
const FETZEN_GRENZE = 0.0005;
const STRICHE_GRENZE = 0.00015;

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
 * Der Wagen fährt langsam auf die Kamera zu. Sie schaut voraus und bleibt 1,6 m über derselben Stelle der Straße,
 * bis der Wagen auf 3 m herangekommen ist. So zählt das Vorbeiziehen dünner Zweige und Gitter nicht als Flimmern.
 * Die Schattenproben laufen separat mit der bewegten Kamera des Spiels.
 */
async function fahrt(s) {
  await s.ev((abstand) => {
    const T = __MA.THREE;
    const m = __MA.tesla.root.matrixWorld.elements;
    // Der Wagen steht bei z = 0, mit der Nase Richtung −z. Die Straße rückt schon mit jedem Schritt nach.
    const fwd = new T.Vector3(-m[8], 0, -m[10]).normalize();
    window.__flimmerBahn = { p: new T.Vector3(m[12], m[13], m[14]), fwd, s: __MA.game.player.s, abstand, licht: __MA.scenery.bakenZeit?.value };
    __MA.camHook = (c) => {
      const B = window.__flimmerBahn;
      const strecke = __MA.game.player.s - B.s;
      const o = B.p.clone().addScaledVector(B.fwd, B.abstand - strecke);
      c.position.set(o.x, o.y + 1.6, o.z);
      c.lookAt(o.x + B.fwd.x * 60, o.y + 0.6, o.z + B.fwd.z * 60);
      c.updateMatrixWorld();
      if (c.getWorldDirection(new T.Vector3()).z >= 0) throw Error('Flimmer-Probe blickt hinter das Auto');
      if (B.abstand - strecke < 2.95) throw Error('Flimmerkamera zu nah am Wagen');
    };
  }, 3 + BILDER_JE_STELLE * TEMPO / 60);
  const bilder = [];
  for (let i = 0; i < BILDER_JE_STELLE; i++) {
    await s.ev((v) => {
      const p = __MA.game.player;
      p.speed = v;
      window.__UHR.vor(1000 / 60);
      // (ohne Bild: Gezeichnet wird erst gleich, ohne Verkehr und Tropfen)
      __MA.step(1 / 60, 1 / 60, false);
      // Nur den Takt der Warnleuchten anhalten. Die Baken und alle Bildpunkte daneben bleiben in der Probe.
      if (__MA.scenery.bakenZeit) __MA.scenery.bakenZeit.value = window.__flimmerBahn.licht;
      __MA.traffic.group.visible = false;
      __MA.scene.getObjectByName('Regen').visible = false;
    }, TEMPO);
    bilder.push(await s.bild(1));
  }
  await s.ev(() => {
    __MA.camHook = null;
    window.__flimmerBahn = null;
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

/** Läuft in der Seite: legt window.__schatten mit den beiden Messungen an, je Messung die Nummern der Bildpunkte. */
function schattenmesser() {
  const R = __MA.renderer;
  const W = R.domElement.width;
  const H = R.domElement.height;
  const N = W * H;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  // die weite Karte schaltet ein Wert, den sich alle Materialien teilen (curve.js, uFar)
  let fern = null;
  __MA.scene.traverse((o) => {
    for (const m of [o.material].flat()) fern ??= (m && R.properties.get(m).uniforms?.uFar) || null;
  });
  const farben = () => {
    __MA.redraw();
    cx.drawImage(R.domElement, 0, 0);
    return cx.getImageData(0, 0, W, H).data;
  };
  const helligkeit = (d) => {
    const h = new Uint8Array(N);
    for (let p = 0, i = 0; p < N; p++, i += 4) h[p] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
    return h;
  };
  const ohneSchatten = (zeichne) => {
    const sh = __MA.sky.sun.shadow;
    const vorher = [sh.intensity, fern.value.x];
    sh.intensity = fern.value.x = 0;
    const d = zeichne();
    [sh.intensity, fern.value.x] = vorher;
    return d;
  };
  /** Das Bild mit und ohne die beiden Schattenkarten der Sonne (Helligkeit), dazu die Farben ohne. */
  const paar = () => {
    const mit = farben();
    const ohne = ohneSchatten(farben);
    return [helligkeit(mit), helligkeit(ohne), ohne];
  };
  /**
   * 1, wo der Bildpunkt eine durchgehende Fläche zeigt (Boden, Fahrbahn, Planken): Dort bleibt er, wie er ist, wenn alles
   * verschwindet, was in Stücken steht (Bäume, Büsche, Gras, Blumen, Pfosten, Häuser, Baken). farbenOhne: dieses Bild ohne Schatten.
   */
  const flaeche = (farbenOhne) => {
    const weg = [];
    __MA.scene.traverse((o) => {
      // Auch Baken ziehen vor der Fahrbahn vorbei. Nur in diesem Hilfsbild ausblenden.
      if (o.visible && (o.isInstancedMesh || o.userData.type?.startsWith('baken:'))) weg.push(o);
    });
    for (const o of weg) o.visible = false;
    const leer = ohneSchatten(farben);
    for (const o of weg) o.visible = true;
    const f = new Uint8Array(N);
    for (let p = 0, i = 0; p < N; p++, i += 4) {
      f[p] = Math.max(Math.abs(farbenOhne[i] - leer[i]), Math.abs(farbenOhne[i + 1] - leer[i + 1]), Math.abs(farbenOhne[i + 2] - leer[i + 2])) <= 4;
    }
    return f;
  };
  window.__schatten = {
    fetzen(schwelle) {
      __MA.traffic.group.visible = false;
      const [mit, ohne] = paar();
      const summeMit = new Uint16Array(N);
      const summeOhne = new Uint16Array(N);
      for (const [x, y] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
        __MA.camera.setViewOffset(W, H, x, y, W, H);
        const [a, b] = paar();
        for (let p = 0; p < N; p++) {
          summeMit[p] += a[p];
          summeOhne[p] += b[p];
        }
      }
      __MA.camera.clearViewOffset();
      const falsch = [];
      for (let p = 0; p < N; p++) {
        // (nur wo das Bild ohne Schatten glatt ist: An der Kante eines Dings ändert der Versatz mehr als den Schatten)
        const glatt = Math.abs(ohne[p] - summeOhne[p] / 4) <= 5;
        if (glatt && Math.abs(ohne[p] - mit[p] - (summeOhne[p] - summeMit[p]) / 4) > schwelle) falsch.push(p);
      }
      return falsch;
    },
    striche(schwelle, tempo, bilder) {
      // je Bildpunkt: letzter Umkehrpunkt, Richtung seither, Umkehrungen
      const wert = new Int16Array(N);
      const richtung = new Int8Array(N);
      const kehren = new Uint8Array(N);
      const gesehen = new Uint8Array(N);
      for (let i = 0; i < bilder; i++) {
        __MA.game.player.speed = tempo;
        window.__UHR.vor(1000 / 60);
        __MA.step(1 / 60, 1 / 60, false);
        __MA.traffic.group.visible = false;
        const [mit, ohne, farbenOhne] = paar();
        const f = flaeche(farbenOhne);
        for (let p = 0; p < N; p++) {
          if (!f[p]) continue;
          const d = ohne[p] - mit[p] - wert[p];
          if (gesehen[p] && Math.abs(d) > schwelle) {
            if (richtung[p] && Math.sign(d) !== richtung[p]) kehren[p]++;
            richtung[p] = Math.sign(d);
          }
          // (weiter in dieselbe Richtung oder noch ohne: der Umkehrpunkt wandert mit)
          if (!gesehen[p] || Math.abs(d) > schwelle || Math.sign(d) === richtung[p]) wert[p] += d;
          gesehen[p] = 1;
        }
      }
      const falsch = [];
      for (let p = 0; p < N; p++) if (kehren[p] >= 3) falsch.push(p);
      return falsch;
    },
    /** Gegenprobe: Jeder Bildpunkt fragt beide Karten nur an einer Stelle (an), oder wieder wie im Spiel. */
    einzeln(an) {
      const C = __MA.THREE.ShaderChunk;
      this.chunk ??= C.shadowmap_pars_fragment;
      const einmal = this.chunk.replace(/(float cwShadow\([^{]*\{)[^}]*\}/, '$1 return cwTiefe( depthMap, coord ); }');
      C.shadowmap_pars_fragment = an ? einmal : this.chunk;
      __MA.scene.traverse((o) => {
        for (const m of o.receiveShadow ? [o.material].flat() : []) {
          if (Object.hasOwn(m, 'einzeln') === an) continue;
          if (an) {
            const key = (m.einzeln = m.customProgramCacheKey);
            m.customProgramCacheKey = () => key.call(m) + '|einzeln';
          } else {
            m.customProgramCacheKey = m.einzeln;
            delete m.einzeln;
          }
          m.needsUpdate = true;
        }
      });
      return einmal !== this.chunk;
    },
  };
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
  await s.ev(schattenmesser);
  const anteil = (punkte) => punkte.length / (s.breite * s.hoehe);
  /** Fetzen oder Striche an einer Stelle: messen, melden, auf Wunsch das Bild mit den Punkten. */
  const schatten = async (was, h, zusatz = '') => {
    const punkte = await s.ev(([w, ...a]) => window.__schatten[w](...a), was === 'fetzen' ? [was, SCHWELLE] : [was, SCHWELLE, 120 / 3.6, 12]);
    const r = anteil(punkte);
    console.log(`${`${h.nr} ${h.art}${h.name ? ' ' + h.name : ''}: Schatten, ${was}${zusatz}`.padEnd(48)} ${(r * 100).toFixed(3)} %`);
    if (BILDER) {
      const maske = new Uint8Array(s.breite * s.hoehe);
      for (const p of punkte) maske[p] = 1;
      writeFileSync(join(BILDER, `schatten-${String(h.nr).padStart(2, '0')}-${h.art}-${was}${zusatz ? '-gegenprobe' : ''}.png`), alsPng(markiert(await s.bild(1), maske)));
    }
    return r;
  };
  await rundfahrt(
    s,
    async (h) => {
      await s.ev(() => {
        __MA.traffic.reset();
        __MA.traffic.passive = true;
      });
      await s.setzen();
      const zerrissen = await schatten('fetzen', h);
      ok(zerrissen <= FETZEN_GRENZE, `${h.nr} ${h.art}: ${(zerrissen * 100).toFixed(3)} % der Bildpunkte sind falsch beschattet, Schatten zerreißen beim Fahren (Grenze ${FETZEN_GRENZE * 100} %)`);
      if (h.art === 'ab') {
        const striche = await schatten('striche', h);
        ok(striche <= STRICHE_GRENZE, `${h.nr} ${h.art}: ${(striche * 100).toFixed(3)} % der Bildpunkte wechseln bei Tempo 120 in 0,2 s dreimal zwischen Schatten und Sonne (Grenze ${STRICHE_GRENZE * 100} %)`);
        // Gegenproben: beide Fehler wieder eingebaut
        await s.ev(() => (__MA.xxl.world.road.posts.castShadow = true));
        const pfosten = await schatten('striche', h, ' mit Pfosten');
        ok(pfosten > STRICHE_GRENZE * 1.5, `Gegenprobe: Schatten der Pfosten huschen vorbei, die Probe zählt nur ${(pfosten * 100).toFixed(3)} %`);
        await s.ev(() => (__MA.xxl.world.road.posts.castShadow = false));
        ok(await s.ev(() => window.__schatten.einzeln(true)), 'Gegenprobe: cwShadow (curve.js) hat sich geändert');
        const einzeln = await schatten('fetzen', h, ' bei einer Abfrage');
        ok(einzeln > FETZEN_GRENZE * 2, `Gegenprobe: Mit einer Abfrage je Bildpunkt zerreißen die Schatten, die Probe zählt nur ${(einzeln * 100).toFixed(3)} %`);
        await s.ev(() => window.__schatten.einzeln(false));
      }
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

  // Gegenprobe: zwei gleich große Wände 0,1 mm hintereinander, gelb und blau, rund 40 m voraus schräg zur Fahrt (Z-Fighting,
  // wie es ein doppelt gebautes Bauteil hätte). Diese Wände stehen im Bezugssystem des Wagens, fahren also
  // auf die Kamera zu. Nur so ändern sich ihre Tiefenwerte zwischen den Bildern.
  {
    await s.ev(() => {
      const T = __MA.THREE;
      const m = __MA.tesla.root.matrixWorld.elements;
      const p = new T.Vector3(m[12], m[13], m[14]);
      const fwd = new T.Vector3(-m[8], 0, -m[10]).normalize();
      const g = new T.Group();
      g.name = 'Flimmer-Gegenprobe';
      for (const [farbe, z] of [[0xffce40, 0], [0x13245a, 0.0001]]) {
        const w = new T.Mesh(new T.PlaneGeometry(18, 8), new T.MeshBasicMaterial({ color: farbe, side: T.DoubleSide }));
        w.position.set(0, 4, z);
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
    await s.ev(() => {
      __MA.scene.remove(window.__flimmerGegen);
      window.__flimmerGegen = null;
    });
  }
  // Gegenprobe für den Bildvergleich am Gerät. 17 × 19 lässt rechts eine Spalte
  // und oben drei Zeilen übrig. WebGL zählt von unten, der Fundkasten von oben.
  await s.page.addScriptTag({ content: readFileSync(new URL('./aufblitzen-geraet.js', import.meta.url), 'utf8') });
  const rand = await s.ev(() => {
    const T = __MA.THREE;
    const B = window.__blitz;
    const renderer = new T.WebGLRenderer();
    const scene = new T.Scene();
    const camera = new T.Camera();
    const bild = B.farbprobe({ THREE: T, renderer, scene, camera }, window);
    const ziel = new T.WebGLRenderTarget(17, 19);
    const funde = [];
    B.fund = ({ z, bb }) => funde.push([z, ...bb]);
    try {
      renderer.setRenderTarget(ziel);
      renderer.render(scene, camera);
      bild.merken();
      bild.paar(0); // zweimal schwarz
      for (const [x, y, h] of [[16, 16, 3], [0, 0, 1]]) {
        renderer.setRenderTarget(ziel);
        renderer.setClearColor(0, 1);
        renderer.clear();
        renderer.setScissor(x, y, 1, h);
        renderer.setScissorTest(true);
        renderer.setClearColor(0xffffff, 1);
        renderer.clear();
        renderer.setScissorTest(false);
        bild.paar(0);
      }
    } finally {
      ziel.dispose();
      renderer.dispose();
    }
    return funde;
  });
  ok(JSON.stringify(rand) === '[[3,16,0,17,3],[1,0,11,8,19]]', `Bildvergleich am Gerät, Fundstellen am Rand: ${JSON.stringify(rand)}`);

  for (const f of s.fehler) ok(false, f);
} finally {
  await s.zu();
}
console.log(`${checks} Prüfungen, ${fails} Fehler (${Math.round((Date.now() - t0) / 1000)} s)`);
if (fails) process.exit(1);
console.log('Flimmer-Probe: in Ordnung');
