// Welt-Probe: fährt das gebaute Spiel in Chromium über die feste Rundfahrt (tools/lib/rundfahrt.mjs: jede Art von
// Straße, Brücken über Flüsse, Orte, Brunnenplätze) und prüft an jedem Halt, was sich nur am fertigen Bild der Welt
// zeigt. Entstanden aus der Glitch-Suche vom 29.11.2026: 14 Glitches, und keiner hätte einen Prüfstand rot gemacht –
// die Prüfstände ohne Grafik kennen die Welt nur als Plan, und die Browser-Probe schaut nur an den Start.
//
//   npm run welt                          (braucht docs/game.js: npm run build)
//   npm run welt -- --bilder ORDNER       legt zusätzlich von jedem Halt ein Bild ab (vier Ansichten nebeneinander),
//                                         dazu vom Regenhalt am Ende (regen-1.png), und zufall.json: wie viele
//                                         Zahlen das Spiel bis zu jedem Halt aus seiner Zufallsfolge gezogen hat
//   npm run welt -- --docs ORDNER         ein anderer gebauter Stand (z. B. main, für tools/bilderbogen.mjs)
//   npm run welt -- --nur-bilder          nur fahren und Bilder ablegen, nichts prüfen
//   npm run welt -- --halte 8             nur die ersten 8 Halte (zum Ausprobieren)
//   npm run welt -- --facecam             nur das Cockpit-Bild mit Facecam: die Meldung ohne Grenze und Prüfung 11
//
// Geprüft wird:
// 1. Rundfahrt: Jedes Ziel wird erreicht, jede Art von Halt kommt vor, die Seite wirft unterwegs keinen Fehler.
// 2. Bild: Jede Ansicht jedes Halts zeigt etwas (kein schwarzes, weißes oder einfarbiges Bild), auch beim Regenhalt
//    am Ende der Rundfahrt (für die Stil-Kennzahlen im Bilderbogen, tools/lib/stilmass.mjs).
// 3. Stützpunkte: Kein Bauteil läuft in einer Kurve sichtbar gerade weiter (tools/lib/stuetzpunkte.mjs) – so standen
//    die Brücken über Flüsse neben ihrer Straße.
// 4. Last: Dreiecke und Zeichenaufrufe je Bild bleiben unter den Grenzen (GRENZEN). Die Zahlen hängen nicht vom
//    Rechner ab; wer die Welt mit Absicht reicher macht, hebt die Grenze im selben Pull Request an und sagt, warum.
//    Dazu als Meldung ohne Grenze, in einem eigenen Lauf (--facecam): das Cockpit-Bild mit Facecam und Seitenfenster.
// 5. Bestand: Geometrien, Texturen und Shader-Programme wachsen über die Rundfahrt nicht über ihre Grenzen (was je
//    Ort oder Abschnitt liegen bleibt, fanden die Audits jedes Mal erst beim Lesen des Codes). Und kein Programm zeichnet
//    erst unterwegs zum ersten Mal, auch nicht im Regen und in der Facecam (tools/lib/fassungen.mjs).
// 6. Freie Sicht: Keine Einblendung des HUD ragt in die Bildmitte oder über ein anderes Teil (tools/sicht-check.js,
//    die Regel des Eigentümers vom 19.11.2026, am 09.12.2026 bekräftigt: „Während der Fahrt soll nichts in die
//    Bildschirmmitte.“), im Cockpit und in der Drohnensicht, in sechs Fenstergrößen von 1920 × 1080 bis 667 × 375.
//    Ausnahmen gibt es nur mit Namen in sicht-check.js: die gekauften Abdeckungen und was nur im Stand zu sehen ist.
// 7. Verkehr in der Ferne: Nach jedem Bild trägt jedes Fahrzeug die Form seines Abstands zum Auge dieses Bilds (weiter
//    als FERN.ab die Fernform, src/models/vehicles.js und fernform.js), und genau eine der beiden ist sichtbar. Was die
//    Formen selbst taugen, rechnet tools/fernverkehr-test.mjs ohne Grafik; dass das Spiel sie je Bild auch wählt
//    (main/bild.js renderFrame), sieht nur der Browser.
// 8. Kantenglättung: Am Ende jedes Durchgangs fasst die Grafikkarte nur die Farbe der Teilpunkte zusammen, nicht Tiefe
//    und Schablone. Die Last zählt das nicht, und der Rechner der Probe zeigt es kaum: Unter Windows kostete es auf dem
//    Laptop des Eigentümers bis zu 60 der 70 ms eines Bilds (22.12.2026, src/farbpuffer.js bildZiel).
// 9. Kaputte Bildpunkte: In jeder Ansicht jedes Halts ist jeder Bildpunkt des Weltbilds eine Zahl
//    (tools/lib/bildpunkte.mjs). Und ein kaputter bleibt ein Punkt: Hinter der nassen Scheibe wird einer in die Welt
//    gesetzt, das Bild darf davon nicht großflächig schwarz werden (Code-Audit 11, R62-L16, 22.12.2026).
// 10. Rechenarbeit je Bild: Steht der Wagen, sucht three.js kein Shader-Programm neu (src/world/sparsam.js), und die
//    Lagen der Szene rechnet ein Bild nur einmal (main/bild.js renderFrame). Beides sieht man keinem Bild an: Bis zum
//    22.12.2026 suchte jedes Bild 11 bis 18 Programme neu und rechnete die Lagen in jedem Durchgang, und das kostete auf
//    dem Laptop des Eigentümers gut 0,8 ms je Bild.
// 11. Blickfeld (im Lauf mit --facecam): Was eine Kamera nicht sehen kann, zeichnet sie nicht (src/world/blickfeld.js), und
//    im Cockpit zeichnet sich das Weltbild nach dem Innenraum (main/bild.js renderCockpit). An jedem Halt derselbe Stand
//    mit allem und in der alten Reihenfolge: Jedes Bild muss Punkt für Punkt gleich sein, auch im Rückspiegel, im
//    Seitenfenster, in der Facecam und im Regen (tools/lib/blickfeld.mjs). Fehlt etwas, nennt die Probe das Netz.
// 12. Karge Grafik: Jedes Programm der Rundfahrt passt in seiner sparsamen Fassung (src/karg.js) in acht Übergabewerte und
//    acht Texturen, und der Browser bindet es. Mehr erlaubt Firefox mit strengem Schutz vor Fingerabdrücken nicht: Dort war
//    die Welt schwarz (Code-Audit 11, A204, 1.1.2027). Dass sie dasselbe rechnet, prüft tools/karg-test.mjs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { oeffne, alsPng, nebeneinander } from './lib/spielseite.mjs';
import { bedarf, grafikMitschreiben, grafikGrenzen } from './lib/grafikgrenzen.mjs';
import { rundfahrt, KAMERA } from './lib/rundfahrt.mjs';
import { stuetzFehler } from './lib/stuetzpunkte.mjs';
import { einrichten } from './lib/bildpunkte.mjs';
import { RANG_PUNKTE, blickVergleich, rangVergleich } from './lib/blickfeld.mjs';
import { schlank } from '../src/karg.js';

const arg = (name) => {
  const i = process.argv.indexOf('--' + name);
  return i < 0 ? null : process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true;
};
const BILDER = arg('bilder');
const NUR_BILDER = !!arg('nur-bilder');
const DOCS = arg('docs') || undefined;
const HALTE = Number(arg('halte')) || Infinity;
const FACECAM = !!arg('facecam');

// Last je Bild (alle Durchgänge zusammen: Schatten, Rückspiegel, Seitenfenster, Facecam) und Bestand über die Fahrt.
// Gemessen auf main: siehe die Zeile „Last“ und „Bestand“ am Ende jedes Laufs. Am 29.11.2026 rund ein Viertel Luft,
// am 08.12.2026 (main 6f59019) nur noch 3 bis 10 % bei Last: Zwei Pull Requests, die die Welt je etwas reicher
// machen, können sich hier gegenseitig rot machen. So ist es gewollt – wer die Grenze hebt, misst vorher die Bildzeit.
// Seit der Abnahme des Umbaus zu „Stylized 3D“ (Paket P10, 13.12.2026, plan/STIL.md §8) liegen die Grenzen rund 10 %
// über dem erreichten Stand: Fernformen für Pflanzen, Verkehr und Häuser (B1, B2, B5, B7), geteilte Ecken (B9) und die
// Menschen in den Ortsstücken (B11) haben die Last um ein Drittel gesenkt, und diese Luft soll nicht unbemerkt wieder
// aufgebraucht werden. Was die Grenze anhebt, sagt im Pull Request, warum, und misst auf dem Laptop.
export const GRENZEN = {
  // gemessen am 13.12. (main e94d905): 2.699.079 und 620 (08.12.: 3.804.069 und 727, Grenze damals 4.100.000 und 800;
  // am schwersten Halt, der Kinzig neben der Ausfahrt Wächtersbach, zeichnete main am 08.12. 856 Aufrufe)
  cockpit: { dreiecke: 3_000_000, aufrufe: 680 },
  // gemessen am 13.12.: 1.678.188 und 468 (08.12.: 3.212.084 und 579, Grenze damals 3.300.000 und 610)
  aussen: { dreiecke: 1_850_000, aufrufe: 520 },
  geometrien: 620, // gemessen am 13.12.: 562 (08.12.: 583, Grenze damals 700)
  texturen: 160, // gemessen am 13.12.: 144 (08.12.: 153, Grenze damals 180)
  // gemessen: 0 seit Audit 4 (Befund 5; vorher 14 bzw. 5: Innenraumleuchte, Schattenwerfer, Umgebungsbild), auch über
  // alle Pakete von „Stylized 3D“; bis P10 durfte es 2 sein. Jedes Programm, das erst unterwegs übersetzt wird, ruckelt.
  programmeNeu: 0,
  // gemessen: 0 seit dem 24.12.2026 (vorher 68). Auch dafür steht das Bild, auf dem Laptop des Eigentümers bis zu 2,1 s
  fassungenNeu: 0,
  // 52ebe22b: 141 einschließlich Aufwärmen und freigegebener Programme, dazu das Navi mit eigenem
  // WebGL-Kontext und die zwei Shader der Bildpunktprobe (Auslesen und absichtlich ungültige Farbe).
  // Uniforms: 123 gemessen, dazu seit dem 30.12.2026 die 35 Vektoren uCwFern und uCwKette (world/sky.js; WebGL2 gibt
  // jedem Grafikchip mindestens 224, noch nicht neu gemessen)
  // Programme: seit dem 30.12.2026 eins mehr für den Schneefall (fx/schneefall.js, Issue 673). Der Titel wärmt es auf
  // Seit dem 01.01.2027 zwei mehr (144 → 146 gemessen): Lack und Ladung des Hintermanns, durchscheinend beim Einscheren
  // (camera/verfolger.js, #541). Auch sie wärmt der Titel auf, sonst entstünden sie mitten im Spurwechsel
  grafik: { sampler: 12, varyings: 14, uniforms: 158, kante: 2048, feld: 2352, karte: 2560, programme: 146 },
};
// ab hier gilt ein Bauteil als „gerade in der Kurve“: Abweichung über 0,4 m und über 0,6 % der Entfernung
const STUETZ = { hinten: 100, vorn: 300, fehler: 0.4, winkel: 0.006 };
// Beide Durchgänge derselben flachen Bodenfläche tragen keine Bauteile, die sich an ihr ausrichten.
// stuetzFehler erkennt sie an Netz und Lage. Weitere Ausnahmen mit Grund:
const STUETZ_AUSSER = [
  [/^(Wasser|Böschung|Stirn) < Brücke/, 'Wasser und Böschung unter einer Brücke liegen flach und biegen sich gemeinsam grob (dieselben Stützpunkte)'],
];
// Freie Sicht: die Fenstergrößen ohne Touch – breit (Desktop), 4:3 und Netbook, wo der obere Streifen zweizeilig
// wird, und niedrig wie ein Handy quer. Bis zum 09.12.2026 waren es nur 1280 × 720 und 844 × 390: In den übrigen ragten
// der obere Streifen, lange Untertitel und das Info-Feld in die Mitte, ohne dass es jemand sah.
const GROESSEN = [[1920, 1080], [1280, 720], [1024, 768], [1024, 600], [844, 390], [667, 375]];
// Freie Sicht: in diesen Schriften gemessen, damit das Ergebnis nicht von den Schriften des Rechners abhängt. Beide
// bringt `npx playwright install --with-deps` mit. Liberation Sans hat die Maße von Arial (Windows), DejaVu Sans ist
// breit wie die Schrift vieler Linux-Rechner: Was dort umbricht, wird höher und rückt zur Mitte.
const SCHRIFTEN = ['Liberation Sans', 'DejaVu Sans'];
// Verkehr in der Ferne: Schwelle (m) und Band wie FERN in src/models/vehicles.js (unten gegen den Quelltext geprüft)
const FERN = { ab: 200, band: 0.05 };

let failed = 0;
const ok = (cond, msg) => {
  if (cond) return true;
  failed++;
  console.error('✗ ' + msg);
  return false;
};
const sek = (t) => `${((Date.now() - t) / 1000).toFixed(0)} s`;

// die Formel der Biegung steht in stuetzpunkte.mjs noch einmal (in der Seite gibt es curvePoint nicht): Die Konstante
// muss dieselbe sein
ok(/const U0 = 0\.7;/.test(readFileSync(new URL('../src/curve.js', import.meta.url), 'utf8')), 'src/curve.js: U0 ist nicht mehr 0,7 – tools/lib/stuetzpunkte.mjs (bieg) anpassen');
// ebenso Schwelle, Band und Zoom der Fernformen des Verkehrs (verkehrsFormen rechnet in der Seite nach, was das Spiel wählt)
{
  const q = readFileSync(new URL('../src/models/vehicles.js', import.meta.url), 'utf8');
  ok(q.includes(`export const FERN = { ab: ${FERN.ab}, band: ${FERN.band} };`) && q.includes('export const fernZoom = (camera) => Math.max(1, camera.projectionMatrix.elements[5] * TAN29);') && q.includes('const TAN29 = Math.tan((29 * Math.PI) / 180);'),
    'src/models/vehicles.js: FERN oder fernZoom haben sich geändert – tools/welt-probe.mjs (FERN, verkehrsFormen) anpassen');
}

/** Wie viele Farbtöne (je Kanal 16 Stufen) ein Bild hat: ein leeres hat eine Handvoll. */
function farben(b) {
  const s = new Set();
  for (let i = 0; i < b.data.length; i += 16) s.add((b.data[i] >> 4) * 256 + (b.data[i + 1] >> 4) * 16 + (b.data[i + 2] >> 4));
  return s.size;
}

/**
 * In der Seite, nach einem Bild: die Form jedes Fahrzeugs des Verkehrs gegen seinen Abstand zum Auge dieses Bilds
 * (lage false). Gibt zurück, wie viele in Nah- und Fernform stehen (je Quelle), wie viele keine Fernform haben
 * (Polizei, Schwertransport, Begleitfahrzeug) und was nicht stimmt (falsch).
 * lage true: die gebaute Lage (siehe unten, „eine gebaute Lage“) – setzt eigene Fahrzeuge in feste Abstände, zeichnet,
 * rückt sie, zeichnet wieder, räumt sie weg; gibt die Bilder (Zahl), die Fahrzeuge und was nicht stimmt zurück.
 */
function verkehrsFormen([ab, band, lage]) {
  const T = __MA.traffic;
  const G = __MA.gegen;
  const cam = __MA.camera;
  const e = cam.matrixWorld.elements;
  const zoom = Math.max(1, cam.projectionMatrix.elements[5] * Math.tan((29 * Math.PI) / 180));
  // (Ort in der Welt aus den Matrizen, nicht aus der Rechnung des Spiels)
  const abstand = (v) => Math.hypot(v.group.matrixWorld.elements[12] - e[12], v.group.matrixWorld.elements[14] - e[14]);
  /** 'nah' | 'fern', oder was an der Sichtbarkeit der beiden Formen nicht stimmt. */
  const form = (v) => {
    const fern = v.fern ? v.fern.filter((o) => o.visible).length : 0;
    const nah = v.nah.filter((o) => o.visible).length;
    if (fern === 0 && nah === v.nah.length) return 'nah';
    if (v.fern && fern === v.fern.length && nah === 0) return 'fern';
    return `${nah} von ${v.nah.length} Netzen der Nahform und ${fern} von ${v.fern ? v.fern.length : 0} der Fernform sichtbar`;
  };
  const wer = (name, v, d) => `${name} ${v.kind} in ${d.toFixed(1)} m${zoom > 1 ? ` (Zoom ${zoom.toFixed(2)})` : ''}`;

  if (!lage) {
    const out = { nah: 0, fern: 0, gegenNah: 0, gegenFern: 0, ohne: 0, falsch: [] };
    for (const [name, vor, liste] of [['Verkehr', '', [...T.cars, ...T.oncoming]], ['Gegenverkehr', 'gegen', G.cars]]) {
      for (const c of liste) {
        const v = c.v;
        if (!v.fern) {
          // (nur diese drei behalten immer die Nahform: selten, mit eigenen Lichtern)
          if (['polizei', 'schwer', 'begleit'].includes(v.kind)) out.ohne++;
          else out.falsch.push(`${name} ${v.kind}: hat keine Fernform`);
          continue;
        }
        const d = abstand(v);
        const f = form(v);
        const soll = d > ab * zoom * (1 + band) ? 'fern' : d < ab * zoom * (1 - band) ? 'nah' : null;
        if (f !== 'nah' && f !== 'fern') out.falsch.push(`${wer(name, v, d)}: ${f}`);
        else if (soll && soll !== f) out.falsch.push(`${wer(name, v, d)}: in der ${f === 'fern' ? 'Fern' : 'Nah'}form`);
        else out[f === 'fern' ? (vor ? 'gegenFern' : 'fern') : vor ? 'gegenNah' : 'nah']++;
      }
    }
    return out;
  }

  const P = __MA.game.player;
  const out = { bilder: 0, fahrzeuge: 0, zoom, falsch: [] };
  const eigene = [];
  const gegen = [];
  // Ein Fahrzeug ziel Meter (mal dem Zoom dieser Kamera) vor das Auge stellen, drei Meter neben die Achse; ziel < 0:
  // dahinter. Direkt in der Welt und nicht auf seiner Spur (Traffic.place): Auf Zubringern und in Orten liegt die
  // Autobahn des Verkehrs hunderte Meter neben dem Wagen, und wo die Probe am Ende steht, soll nichts ändern.
  const setze = (v, ziel) => {
    const d = Math.abs(ziel) * zoom;
    v.group.position.set(e[12] + 3, 0, e[14] - Math.sign(ziel) * Math.sqrt(d * d - 9));
    v.group.rotation.set(0, 0, 0);
    v.group.scale.setScalar(1);
    v.group.updateMatrixWorld(true);
  };
  const neu = (kind, ziel) => {
    const c = T.spawn(P.s + ziel, 2, { kind, speed: 30 });
    setze(c.v, ziel);
    eigene.push(c);
    out.fahrzeuge++;
    return c;
  };
  /** Zeichnen und nachsehen: erwartet je Fahrzeug [Name, Fahrzeug, Form, Zone], Zone = Abstand / (Schwelle × Zoom). */
  const bild = (erwartet) => {
    __MA.redraw();
    out.bilder++;
    for (const [name, v, soll, zone] of erwartet) {
      const d = abstand(v);
      const f = form(v);
      const z = d / (ab * zoom);
      if (z < zone[0] || z > zone[1]) out.falsch.push(`${wer(name, v, d)}: Die Lage kam nicht zustande (soll bei ${zone.map((x) => Math.round(x * ab * zoom)).join(' bis ')} m stehen)`);
      else if (f !== soll) out.falsch.push(`${wer(name, v, d)}: ${f === 'nah' || f === 'fern' ? `in der ${f === 'fern' ? 'Fern' : 'Nah'}form` : f}, soll ${soll}`);
    }
  };
  const NAH = [0, 1 - band];
  const FERN = [1 + band, 99];
  const BAND_UNTEN = [1 - band, 1];
  const BAND_OBEN = [1, 1 + band];
  try {
    // 1. frisch eingesetzt: Jedes nimmt die Form seiner Seite der Schwelle, auch im Band; hinter dem Wagen wie davor;
    //    das Begleitfahrzeug hat keine Fernform
    const a = [['kompakt', 60, 'nah', NAH], ['lkw', 150, 'nah', NAH], ['kombi', 197, 'nah', BAND_UNTEN], ['suv', 203, 'fern', BAND_OBEN], ['transporter', 260, 'fern', FERN], ['wohnmobil', 420, 'fern', FERN], ['klein', -150, 'nah', NAH], ['limo', -260, 'fern', FERN], ['begleit', 320, 'nah', FERN]]
      .map(([kind, ziel, soll, zone]) => [`Verkehr, frisch eingesetzt auf ${ziel} m,`, neu(kind, ziel).v, soll, zone]);
    bild(a);
    // 2. eins wandert: im Band bleibt die Form, wie sie ist, dahinter wechselt sie, und zurück ebenso
    const kombi = eigene[2];
    for (const [ziel, soll, zone] of [[205, 'nah', BAND_OBEN], [215, 'fern', FERN], [195, 'fern', BAND_UNTEN], [185, 'nah', NAH]]) {
      setze(kombi.v, ziel);
      bild([[`Verkehr, gerückt auf ${ziel} m,`, kombi.v, soll, zone]]);
    }
    // 3. Gegenverkehr der Landstraße (Gegenverkehr.formen): frisch weit weg, dann nah, im Band, weit
    const g = { v: G.acquire('kompakt') };
    G.cars.push(g);
    gegen.push(g);
    out.fahrzeuge++;
    let frisch = true;
    for (const [ziel, soll, zone] of [[260, 'fern', FERN], [150, 'nah', NAH], [205, 'nah', BAND_OBEN], [230, 'fern', FERN]]) {
      setze(g.v, ziel);
      bild([[`Gegenverkehr, ${frisch ? 'frisch eingesetzt' : 'gerückt'} auf ${ziel} m,`, g.v, soll, zone]]);
      frisch = false;
    }
  } finally {
    // wegräumen: Der Verkehr ist danach wieder, wie er war
    for (const c of eigene) {
      const i = T.cars.indexOf(c);
      if (i >= 0) T.cars.splice(i, 1);
      T.releaseVehicle(c.v);
    }
    for (const g of gegen) {
      const i = G.cars.indexOf(g);
      if (i >= 0) G.cars.splice(i, 1);
      G.release(g);
    }
  }
  return out;
}
const verkehr = { nah: 0, fern: 0, gegenNah: 0, gegenFern: 0, ohne: 0 };

// die vier Ansichten jedes Halts: Name, Sicht des Spiels, Kamera (null: die des Spiels)
const ANSICHTEN = [['cockpit', 'cockpit', null], ['drohne', 'drone', null], ['zurück', 'drone', KAMERA.zurueck], ['hoch', 'drone', KAMERA.hoch]];

// --- Meldung ohne Grenze: das Cockpit-Bild mit Facecam und Seitenfenster (--facecam) --------------------------------
// Entscheidung des Eigentümers vom 10.12.2026 (Stylized 3D, Ausbaustufe, E9). Im Fenster der Probe (640 × 360) hat die
// Facecam keinen Platz: Die Last mit Grenze zählt nie ihr Studio und nie das Seitenfenster, das die Welt ein weiteres
// Mal zeichnet. Beim Spielen im Cockpit ist jedes zweite oder dritte Bild so eins. Die Grenzen sind am Bild ohne
// Facecam gemessen und gelten weiter für dieses; hier steht, was das schwerere Bild kostet.
// Ein eigener Lauf und nicht ein Bild mehr an jedem Halt der Probe: Das Bild mit Facecam legt ihr Studio auf der
// Grafikkarte an und lädt, was nur das Seitenfenster sieht. In der Probe zählte beides beim Bestand mit, und was die
// Fahrt später ohnehin geladen hätte, ließe sich nicht wieder herausrechnen (der erste Versuch zog so eine Textur zu
// viel ab). So bleiben Bilder, Last und Bestand der Probe genau die Messung von zuvor. In der CI läuft die Meldung
// neben der Browser-Probe: Die Rundfahrt der Probe ist dort der längste Job und soll nicht länger werden.
// Gefahren wird dieselbe Rundfahrt mit denselben Schritten an jedem Halt (vier Ansichten); gezählt wird das Cockpit,
// einmal ohne und einmal mit Facecam (__MA.redraw(true), src/main/bild.js).
if (FACECAM) {
  const t0 = Date.now();
  const de = (n) => n.toLocaleString('de');
  const f = await oeffne({ keim: 3, docs: DOCS });
  console.log(`Spiel geladen und gestartet (${sek(t0)})`);
  const max = { dreiecke: 0, aufrufe: 0, haltDreiecke: '', haltAufrufe: '', ohneDreiecke: 0, ohneAufrufe: 0 };
  const mehr = { geometrien: 0, texturen: 0 };
  let halte = 0;
  let kann = true;
  // Prüfung 11: Cockpit an jedem Halt, von den Ansichten außen je eine reihum
  const blick = { bilder: 0, weg: 0, gefragt: 0, rang: 0, kante: 0, dauer: 0 };
  const pruefeBlick = async (wo, cockpit) => {
    const tb = Date.now();
    const B = await f.ev(blickVergleich, cockpit);
    blick.bilder += B.ziele.length;
    blick.weg += B.weg;
    blick.gefragt += B.gefragt;
    ok(B.ziele.length >= (cockpit ? 3 : 1), `Blickfeld, ${wo}: nur ${B.ziele.length} Bilder der Welt verglichen`);
    ok(!B.bruch, `Blickfeld, ${wo}: Mit und ohne Weglassen lässt sich nicht vergleichen, ${B.bruch}`);
    ok(!B.anders.length, B.anders.length && `Blickfeld, ${wo}: Es fehlt etwas (src/world/blickfeld.js): ${B.schuld.join(', ') || 'kein einzelnes Netz'}, in ${B.anders.map((a) => `${a.punkte} Bildpunkten von ${a.breite} × ${a.hoehe}, einer bei ${a.wo}`).join('; ')}`);
    if (cockpit) {
      const G = await f.ev(rangVergleich);
      blick.rang++;
      blick.kante += G.punkte;
      ok(!G.bruch, `Weltbild hinter dem Cockpit, ${wo}: Die beiden Reihenfolgen lassen sich nicht vergleichen, ${G.bruch}`);
      ok(G.mal === 1 && G.punkte <= RANG_PUNKTE, `Weltbild hinter dem Cockpit, ${wo}: ${G.punkte} Bildpunkte anders als mit dem Weltbild zuerst, einer bei ${G.wo} (main/bild.js renderCockpit, ${G.mal} Durchgänge)`);
    }
    blick.dauer += Date.now() - tb;
  };
  // Die Gegenprobe, am ersten Halt: Fehlt wirklich ein Netz oder deckt das Weltbild das Cockpit zu, muss die Probe es sagen
  const gegenprobe = async () => {
    const probe = await f.ev(() => {
      // (die Fahrbahn unter dem Wagen ist immer im Bild)
      const netz = __MA.road.road;
      window.__NETZ = [netz, netz.intersectsFrustum, netz.name];
      netz.name = 'Gegenprobe';
      netz.intersectsFrustum = () => !__MA.blickfeld;
      return netz.visible;
    });
    const B = await f.ev(blickVergleich, false);
    ok(probe && B.anders.length > 0 && B.schuld.some((x) => x.startsWith('Gegenprobe')), `Blickfeld, Gegenprobe: Die Fahrbahn fehlt, und die Probe sagt es nicht (sichtbar: ${probe}, ${B.anders.length} Bilder anders, Netz: ${B.schuld.join(', ')})`);
    await f.ev(() => {
      const [netz, frage, name] = window.__NETZ;
      netz.intersectsFrustum = frage;
      netz.name = name;
      __MA.cockpit.scene.getObjectByName('Weltbild').material.depthTest = false;
    });
    ok((await f.ev(rangVergleich)).punkte > 1000, 'Weltbild hinter dem Cockpit, Gegenprobe: Liegt es darüber, bleibt die Probe grün');
    await f.ev(() => {
      __MA.cockpit.scene.getObjectByName('Weltbild').material.depthTest = true;
    });
  };
  try {
    await rundfahrt(f, async (h) => {
      const th = Date.now();
      let F = null;
      for (const [name, sicht, kam] of ANSICHTEN) {
        await f.ev((v) => {
          __MA.view = v;
        }, sicht);
        await f.kamera(kam);
        await f.schritt(1 / 30);
        if (name === ANSICHTEN[1 + (h.nr % (ANSICHTEN.length - 1))][0]) await pruefeBlick(`Halt ${h.nr}, Ansicht ${name}`, false);
        if (name !== 'cockpit') continue;
        F = await f.ev(() => {
          const r = __MA.renderer.info;
          const bild = (mit) => {
            r.reset();
            __MA.redraw(mit);
            return { dreiecke: r.render.triangles, aufrufe: r.render.calls };
          };
          r.autoReset = false;
          const ohne = bild(false);
          // (was das Bild ohne Facecam braucht, liegt jetzt auf der Grafikkarte: Der Rest kommt von ihr)
          const vorher = { ...r.memory };
          const mit = bild(true);
          r.autoReset = true;
          return { ohne, mit, geometrien: r.memory.geometries - vorher.geometries, texturen: r.memory.textures - vorher.textures };
        });
        if (F.mit.aufrufe > F.ohne.aufrufe) await pruefeBlick(`Halt ${h.nr}, Cockpit`, true);
        if (h.nr === 1) await gegenprobe();
      }
      await f.kamera(null);
      // (ein gebauter Stand ohne __MA.redraw(true) zeichnet zweimal dasselbe Bild: Dann gibt es nichts zu melden)
      if (F.mit.aufrufe <= F.ohne.aufrufe) {
        kann = false;
        throw new Error('genug');
      }
      halte++;
      mehr.geometrien += F.geometrien;
      mehr.texturen += F.texturen;
      if (F.mit.dreiecke > max.dreiecke) Object.assign(max, { dreiecke: F.mit.dreiecke, ohneDreiecke: F.ohne.dreiecke, haltDreiecke: `Halt ${h.nr}` });
      if (F.mit.aufrufe > max.aufrufe) Object.assign(max, { aufrufe: F.mit.aufrufe, ohneAufrufe: F.ohne.aufrufe, haltAufrufe: `Halt ${h.nr}` });
      console.log(`✓ Halt ${h.nr} (${h.art}${h.name ? ' ' + h.name : ''}, auf dem Weg nach ${h.ziel}): mit Facecam ${de(F.mit.dreiecke)} Dreiecke und ${F.mit.aufrufe} Aufrufe, ohne ${de(F.ohne.dreiecke)} und ${F.ohne.aufrufe} (${sek(th)})`);
      if (h.nr >= HALTE) throw new Error('genug');
    }, HALTE < Infinity ? { muss: {} } : {});
  } catch (e) {
    if (e.message !== 'genug') ok(false, e.message);
  }
  if (kann && halte) {
    try {
      // dasselbe mit nasser Scheibe: Tropfen, Wasserfilm und Wischer liegen zwischen Weltbild und Cockpit
      await f.ev(() => {
        __MA.view = 'cockpit';
        __MA.rain(1);
      });
      await f.schritt(3);
      await pruefeBlick('Regen', true);
    } catch (e) {
      ok(false, `Blickfeld: ${e.message}`);
    }
    console.log(`Blickfeld: ${blick.bilder} Bilder der Welt mit und ohne Weglassen verglichen (${blick.weg} von ${blick.gefragt} gefragten Netzen weggelassen), ${blick.rang} Cockpit-Bilder in beiden Reihenfolgen, ${blick.kante} Bildpunkte darin anders (${Math.round(blick.dauer / 1000)} s)`);
  }
  ok(!f.fehler.length, `Die Seite meldet Fehler:\n    ${f.fehler.slice(0, 8).join('\n    ')}`);
  await f.zu();
  if (!kann) console.log('Meldung ohne Grenze: Das Cockpit-Bild mit Facecam ließ sich an diesem Stand nicht zeichnen (__MA.redraw(true) fehlt)');
  else if (halte) console.log(`Meldung ohne Grenze: Cockpit mit Facecam und Seitenfenster bis ${de(max.dreiecke)} Dreiecke (${max.haltDreiecke}, ohne Facecam dort ${de(max.ohneDreiecke)}) und ${max.aufrufe} Aufrufe (${max.haltAufrufe}, ohne ${max.ohneAufrufe}) je Bild. Die Bilder mit Facecam laden auf ${halte} Halten ${mehr.geometrien} Geometrien und ${mehr.texturen} Texturen, die das Bild ohne sie dort nicht braucht (${sek(t0)})`);
  process.exit(failed ? 1 : 0);
}

const t0 = Date.now();
if (BILDER) mkdirSync(BILDER, { recursive: true });
const s = await oeffne({ keim: 3, docs: DOCS, punkte: false, beimLaden: !NUR_BILDER && grafikMitschreiben });
console.log(`Spiel geladen und gestartet (${sek(t0)})`);
// Zahlen aus der Zufallsfolge des Spiels, gezählt beim Laden und nach jedem Halt (zufall.json neben den Bildern): Der
// Bilderbogen sagt, ob sie auf main ebenso läuft (tools/PRUEFEN.md, „Zufall“)
const zufall = { laden: await s.ev(() => window.__ZUFALL), halte: {} };
// (vor dem Bestand der Programme: Der Leser der Bildpunkte bringt ein eigenes mit)
if (!NUR_BILDER) await einrichten(s);
const start = await s.ev(() => ({ programme: __MA.renderer.info.programs.map((p) => p.cacheKey) }));
const bekannt = new Set(start.programme);
const last = { cockpit: { dreiecke: 0, aufrufe: 0 }, aussen: { dreiecke: 0, aufrufe: 0 } };
const bestand = { geometrien: 0, texturen: 0 };
const punkte = { bilder: 0, kaputt: 0 };

/** Die vier Ansichten des Stands (ANSICHTEN); mitLast: Dreiecke und Aufrufe je Bild gegen GRENZEN prüfen. */
async function ansichten(wo, mitLast) {
  const reihe = [];
  for (const [name, sicht, kam] of ANSICHTEN) {
    await s.ev((v) => {
      __MA.view = v;
    }, sicht);
    await s.kamera(kam);
    await s.schritt(1 / 30);
    const b = await s.bild(sicht === 'cockpit' ? 2 : 1);
    reihe.push(b);
    if (NUR_BILDER) continue;
    ok(farben(b) > 20, `${wo}, Ansicht ${name}: Das Bild wirkt leer (${farben(b)} Farbtöne)`);
    const K = await s.ev(() => window.__kaputtePunkte());
    punkte.bilder++;
    if (K.n) punkte.kaputt++;
    ok(!K.n, K.n && `${wo}, Ansicht ${name}: ${K.n} kaputte Bildpunkte im Weltbild (x, y, Farbe: ${K.orte[0].join(', ')}), gemalt von ${await s.ev(() => window.__werMaltSie())}`);
    const V = await s.ev(verkehrsFormen, [FERN.ab, FERN.band, false]);
    for (const k of Object.keys(verkehr)) verkehr[k] += V[k];
    ok(!V.falsch.length, `${wo}, Ansicht ${name}: Verkehr in der falschen Form –\n${V.falsch.slice(0, 6).map((x) => `    ${x}`).join('\n')}`);
    if (mitLast && (name === 'cockpit' || name === 'drohne')) {
      const L = await s.ev(() => {
        const r = __MA.renderer.info;
        r.autoReset = false;
        r.reset();
        // Beim Suchen eines Programms fragt three.js das Material jedes Mal nach seinem Schlüssel (world/sparsam.js)
        const R = __MA.renderer;
        const direkt = R.renderBufferDirect;
        const gefragt = new Map();
        const suche = [];
        R.renderBufferDirect = (cam, scene, geo, mat, o, group) => {
          if (!gefragt.has(mat)) {
            gefragt.set(mat, Object.getOwnPropertyDescriptor(mat, 'customProgramCacheKey'));
            const key = mat.customProgramCacheKey;
            mat.customProgramCacheKey = function () {
              suche.push(`${mat.type} an ${o.name || o.parent?.name || 'einem Netz ohne Namen'}`);
              return key.call(this);
            };
          }
          direkt(cam, scene, geo, mat, o, group);
        };
        // und die Lage jedes Teils der Szene rechnet ein Bild nur einmal (main/bild.js renderFrame)
        const lage = __MA.scene.updateMatrixWorld;
        let lagen = 0;
        __MA.scene.updateMatrixWorld = function (...a) {
          lagen++;
          return lage.apply(this, a);
        };
        try {
          __MA.redraw();
        } finally {
          delete __MA.scene.updateMatrixWorld;
          R.renderBufferDirect = direkt;
          for (const [mat, eigen] of gefragt) {
            if (eigen) Object.defineProperty(mat, 'customProgramCacheKey', eigen);
            else delete mat.customProgramCacheKey;
          }
        }
        const out = { dreiecke: r.render.triangles, aufrufe: r.render.calls, suche, lagen };
        r.autoReset = true;
        return out;
      });
      ok(!L.suche.length, `${wo}, Ansicht ${name}: Ein stehendes Bild sucht ${L.suche.length} Shader-Programme neu (world/sparsam.js) – ${[...new Set(L.suche)].slice(0, 6).join(', ')}`);
      ok(L.lagen === 1, `${wo}, Ansicht ${name}: Ein Bild rechnet die Lagen der Szene ${L.lagen}-mal statt einmal`);
      const art = name === 'cockpit' ? 'cockpit' : 'aussen';
      last[art].dreiecke = Math.max(last[art].dreiecke, L.dreiecke);
      last[art].aufrufe = Math.max(last[art].aufrufe, L.aufrufe);
      ok(L.dreiecke <= GRENZEN[art].dreiecke, `${wo}, Ansicht ${name}: ${L.dreiecke.toLocaleString('de')} Dreiecke je Bild (Grenze ${GRENZEN[art].dreiecke.toLocaleString('de')})`);
      ok(L.aufrufe <= GRENZEN[art].aufrufe, `${wo}, Ansicht ${name}: ${L.aufrufe} Zeichenaufrufe je Bild (Grenze ${GRENZEN[art].aufrufe})`);
    }
  }
  await s.kamera(null);
  return reihe;
}

let halte = [];
try {
  halte = await rundfahrt(s, async (h) => {
    const th = Date.now();
    const wo = `Halt ${h.nr} (${h.art}${h.name ? ' ' + h.name : ''}, auf dem Weg nach ${h.ziel})`;
    const reihe = await ansichten(wo, true);
    // der Name ohne laufende Nummer der Fahrt: Kommt ein Halt dazu oder fällt einer weg, bleiben die übrigen vergleichbar
    const datei = `${h.art}-${h.zahl}${h.name ? '-' + h.name.replace(/[^\wäöüÄÖÜß]+/g, '-').replace(/-$/, '') : ''}`;
    if (BILDER) writeFileSync(join(BILDER, `${datei}.png`), alsPng(nebeneinander(reihe)));
    zufall.halte[datei] = await s.ev(() => window.__ZUFALL);
    if (!NUR_BILDER) {
      // (die Grenze der Entfernung gilt schon beim Suchen der schlimmsten Kante eines Netzes: Bis Dezember 2026 galt sie
      // erst danach, und eine schlimmere Kante weiter weg verdeckte eine zu große in der Nähe)
      const st = (await s.ev(stuetzFehler, [STUETZ.hinten, STUETZ.vorn, null, STUETZ.vorn * 1.5])).filter((x) => !x.boden && x.fehler > STUETZ.fehler && x.winkel > STUETZ.winkel && !STUETZ_AUSSER.some(([re]) => re.test(x.name)));
      ok(!st.length, `${wo}: gerade in der Kurve –\n${st.slice(0, 6).map((x) => `    ${x.name}: Kante von ${x.lang} m weicht ${x.fehler} m ab, ${x.weit} m vor der Kamera (${x.stoff}, ${x.dreiecke} Dreiecke)`).join('\n')}`);
      const m = await s.ev(() => ({ ...__MA.renderer.info.memory }));
      bestand.geometrien = Math.max(bestand.geometrien, m.geometries);
      bestand.texturen = Math.max(bestand.texturen, m.textures);
    }
    console.log(`✓ ${wo} (${sek(th)})`);
    if (h.nr >= HALTE) throw new Error('genug');
  }, HALTE < Infinity ? { muss: {} } : {});
} catch (e) {
  if (e.message !== 'genug') ok(false, e.message);
}

if (!NUR_BILDER) {
  ok(bestand.geometrien <= GRENZEN.geometrien, `Bestand: bis zu ${bestand.geometrien} Geometrien auf der Rundfahrt (Grenze ${GRENZEN.geometrien})`);
  ok(bestand.texturen <= GRENZEN.texturen, `Bestand: bis zu ${bestand.texturen} Texturen auf der Rundfahrt (Grenze ${GRENZEN.texturen})`);
  const neu = (await s.ev(() => __MA.renderer.info.programs.map((p) => p.cacheKey))).filter((k) => !bekannt.has(k));
  ok(neu.length <= GRENZEN.programmeNeu, `${neu.length} Shader-Programme erst unterwegs übersetzt (Grenze ${GRENZEN.programmeNeu}): jedes ruckelt beim ersten Auftreten\n${neu.slice(0, 6).map((k) => `    ${k.slice(0, 80)} … ${k.slice(-160)}`).join('\n')}`);
  console.log(`Last: Cockpit bis ${last.cockpit.dreiecke.toLocaleString('de')} Dreiecke und ${last.cockpit.aufrufe} Aufrufe je Bild; außen bis ${last.aussen.dreiecke.toLocaleString('de')} und ${last.aussen.aufrufe}`);
  console.log(`Bestand: bis ${bestand.geometrien} Geometrien, ${bestand.texturen} Texturen; ${neu.length} Shader-Programme unterwegs neu (nach ${bekannt.size} beim Laden)`);
  // Nur auf der ganzen Rundfahrt verlangt (auf den ersten Halten allein muss kein Fahrzeug da sein), und nur die
  // Fernform: Nach jedem Sprung setzt das Spiel den Verkehr weit voraus, ein nahes Fahrzeug an einem Halt wäre Zufall.
  // Beide Formen und den Wechsel prüft die gebaute Lage unten.
  if (HALTE === Infinity) ok(verkehr.fern > 0, `Verkehr in der Ferne: auf der Rundfahrt kein Fahrzeug in der Fernform gesehen (${verkehr.nah} in der Nahform) – so prüft die Probe an den Halten nichts`);
  console.log(`Verkehr in der Ferne: ${verkehr.nah + verkehr.fern} Fahrzeuge in den Bildern der Rundfahrt, ${verkehr.fern} davon in der Fernform; Gegenverkehr der Landstraße ${verkehr.gegenNah + verkehr.gegenFern}, davon ${verkehr.gegenFern}; ohne Fernform (Polizei, Schwertransport, Begleitfahrzeug) ${verkehr.ohne}`);
}

// Regenhalt für die Stil-Kennzahlen des Bilderbogens (Paket P0 „Stylized 3D“, 09.12.2026: im Regen lief fast ein
// Fünftel des Cockpits schwarz zu): wo der Wagen am Ende der Rundfahrt im letzten Ort steht, voller Regen, dieselben
// vier Ansichten. Erst nach allen Halten und nach Last und Bestand: Tropfen auf der Scheibe und der Wischer sollen keinen
// anderen Halt verändern, und die Prüfungen messen weiter dieselbe Fahrt.
{
  const tr = Date.now();
  try {
    const z = await s.wo();
    if (z.state !== 'drive') throw new Error(`Die Fahrt ist zu Ende (${z.state})`);
    await s.ev(() => __MA.rain(1));
    // Licht und Wolken stehen sofort; nach drei Sekunden liegen Tropfen auf der Scheibe und der Wischer läuft
    await s.schritt(3);
    const reihe = await ansichten('Regenhalt', false);
    if (BILDER) writeFileSync(join(BILDER, 'regen-1.png'), alsPng(nebeneinander(reihe)));
    zufall.halte['regen-1'] = await s.ev(() => window.__ZUFALL);
    console.log(`✓ Regenhalt am Ende der Rundfahrt (${sek(tr)})`);
    if (!NUR_BILDER) {
      // ein Fleck von 2 × 2 Bildpunkten ohne gültige Farbe vor dem Himmel, durch die nasse Scheibe gesehen
      await s.ev(() => {
        __MA.view = 'cockpit';
      });
      await s.schritt(1 / 30);
      const ohne = await s.bild();
      await s.ev(() => {
        const T = __MA.THREE;
        const mat = new T.ShaderMaterial({
          uniforms: { uNull: { value: 0 } }, depthTest: false, depthWrite: false, transparent: true,
          vertexShader: 'void main() { gl_Position = vec4(position.xy * vec2(0.00625, 0.0111) + vec2(-0.1, 0.55), 0.0, 1.0); }',
          fragmentShader: 'uniform float uNull; void main() { gl_FragColor = vec4(vec3(uNull / uNull), 1.0); }',
        });
        const fleck = (window.__FLECK = new T.Mesh(new T.PlaneGeometry(1, 1), mat));
        fleck.frustumCulled = false;
        fleck.userData.probe = true; // (tools/lib/fassungen.mjs)
        fleck.renderOrder = 1e6;
        __MA.scene.add(fleck);
      });
      const mit = await s.bild();
      const da = await s.ev(() => {
        const { n } = window.__kaputtePunkte();
        __MA.scene.remove(window.__FLECK);
        return n;
      });
      let schwarz = 0;
      for (let i = 0; i < mit.data.length; i += 4) if (mit.data[i] + mit.data[i + 1] + mit.data[i + 2] < 24 && ohne.data[i] + ohne.data[i + 1] + ohne.data[i + 2] > 90) schwarz++;
      ok(da > 0, 'Kaputter Bildpunkt hinter der nassen Scheibe: Der gesetzte Fleck steht nicht im Weltbild, so prüft die Probe nichts');
      ok(schwarz < 150, `Kaputter Bildpunkt hinter der nassen Scheibe: Aus ${da} Bildpunkten werden ${schwarz} schwarze (src/fx/windshield.js, PREPASS)`);
      if (da > 0 && schwarz < 150) console.log(`✓ Kaputte Bildpunkte: in ${punkte.bilder - punkte.kaputt} von ${punkte.bilder} Bildern keiner, und aus ${da} gesetzten hinter der nassen Scheibe werden nur ${schwarz} schwarze`);
    }
  } catch (e) {
    // mit dem Stand von main (nur Bilder für den Bilderbogen) bloß ein Hinweis: Dann fehlt dort dieses eine Bild
    if (NUR_BILDER) console.log(`Regenhalt ausgelassen: ${e.message}`);
    else ok(false, `Regenhalt: ${e.message}`);
  }
}
if (BILDER) writeFileSync(join(BILDER, 'zufall.json'), JSON.stringify(zufall, null, 1) + '\n');

// --- 7. Verkehr in der Ferne: eine gebaute Lage ---------------------------------------------------------------------
// An den Halten der Rundfahrt steht der Verkehr weit voraus (nach jedem Sprung setzt ihn das Spiel neu): Ein nahes
// Fahrzeug kommt dort kaum je ins Bild, und keins wechselt die Form. Deshalb zum Schluss die Lage gebaut statt gesucht
// (tools/PRUEFEN.md, „Zufall“), dort, wo der Wagen gerade steht, und ohne dass die Welt weiterläuft: Fahrzeuge in
// festen Abständen vor und hinter dem Auge, eins wandert durch das Band und zurück, dazu eins des Gegenverkehrs der
// Landstraße und ein Begleitfahrzeug, das keine Fernform hat. Nach jedem Bild (__MA.redraw: derselbe Weg wie jedes
// Bild der Fahrt, main/bild.js renderFrame) muss jedes die Form tragen, die sein Abstand zum Auge verlangt.
if (!NUR_BILDER) {
  const tv = Date.now();
  try {
    // (ein Bild der Fahrt: Die letzte Ansicht hatte eine eigene Kamera, jetzt steht wieder die des Spiels)
    await s.ev(() => {
      __MA.view = 'drone';
    });
    await s.schritt(1 / 30);
    const L = await s.ev(verkehrsFormen, [FERN.ab, FERN.band, true]);
    ok(!L.falsch.length, `Verkehr in der Ferne, gebaute Lage –\n${L.falsch.slice(0, 8).map((x) => `    ${x}`).join('\n')}`);
    ok(L.bilder >= 9 && L.fahrzeuge >= 10, `Verkehr in der Ferne, gebaute Lage: nur ${L.fahrzeuge} Fahrzeuge in ${L.bilder} Bildern`);
    if (!L.falsch.length) console.log(`✓ Verkehr in der Ferne, gebaute Lage: ${L.fahrzeuge} Fahrzeuge in ${L.bilder} Bildern, jedes in der Form seines Abstands zum Auge (${sek(tv)})`);
  } catch (e) {
    ok(false, `Verkehr in der Ferne, gebaute Lage: ${e.message}`);
  }
}
// --- 8. Kantenglättung: nur die Farbe wird zusammengefasst -----------------------------------------------------------
// Gezählt wird, was wirklich an die Grafikkarte geht (blitFramebuffer), im Cockpit mit allem, was dort ein eigenes Bild
// hat: Welt, Rückspiegel und Facecam (__MA.redraw(true)). Erst hier am Ende, weil die Facecam ihr Studio anlegt.
if (!NUR_BILDER) {
  try {
    await s.ev(() => {
      __MA.view = 'cockpit';
    });
    await s.schritt(1 / 30);
    const B = await s.ev(() => {
      const gl = __MA.renderer.getContext();
      const echt = gl.blitFramebuffer;
      const out = { farbe: 0, mehr: 0 };
      gl.blitFramebuffer = (...a) => {
        if (a[8] & gl.COLOR_BUFFER_BIT) out.farbe++;
        if (a[8] & (gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)) out.mehr++;
        echt.apply(gl, a);
      };
      try {
        __MA.redraw(true);
      } finally {
        delete gl.blitFramebuffer;
      }
      return out;
    });
    ok(B.farbe >= 3, `Kantenglättung: nur ${B.farbe} Bilder zusammengefasst, erwartet Welt, Rückspiegel und Facecam`);
    ok(!B.mehr, `Kantenglättung: ${B.mehr} von ${B.farbe} Bildern fassen auch Tiefe oder Schablone zusammen – unter Windows sehr teuer, siehe bildZiel in src/farbpuffer.js`);
    if (B.farbe >= 3 && !B.mehr) console.log(`✓ Kantenglättung: ${B.farbe} Bilder je Cockpit-Bild zusammengefasst, überall nur die Farbe`);
  } catch (e) {
    ok(false, `Kantenglättung: ${e.message}`);
  }
}
// --- 10. Rechenarbeit je Bild: Durchsichtiges mit zwei Seiten --------------------------------------------------------
// three.js zeichnet es zweimal, erst die Rück-, dann die Vorderseiten, und sucht dafür in jedem Bild zwei Programme neu,
// solange sein Material nicht forceSinglePass trägt. An den Halten fällt das nur auf, wenn es gerade zu sehen ist (so
// der Koriander auf der Autobahn, 22.12.2026), die Schadensspuren des Wagens zum Beispiel nie. Darum hier jedes Material.
if (!NUR_BILDER) {
  const doppelt = await s.ev(() => {
    const aus = new Set();
    for (const szene of [__MA.scene, __MA.cockpit.scene, __MA.facecam.scene]) {
      szene.traverse((o) => {
        for (const mat of [o.material].flat()) if (mat?.transparent && mat.side === __MA.THREE.DoubleSide && !mat.forceSinglePass) aus.add(`${mat.type} an ${o.name || o.parent?.name || 'einem Netz ohne Namen'}`);
      });
    }
    return [...aus];
  });
  ok(!doppelt.length, `Durchsichtiges mit zwei Seiten ohne forceSinglePass: three.js zeichnet es in jedem Bild zweimal und sucht dafür zwei Programme neu – ${doppelt.join(', ')}`);
}
// --- 5. Erste Zeichnungen: über alles, was oben im Bild war ----------------------------------------------------------
if (!NUR_BILDER) {
  const erst = await s.neueFassungen();
  ok(erst.length <= GRENZEN.fassungenNeu, `${erst.length} Shader-Programme zeichnen erst unterwegs zum ersten Mal (Grenze ${GRENZEN.fassungenNeu}), beim Laden fehlen sie (main/aufwaermen.js):\n${erst.slice(0, 12).map((x) => `    ${x}`).join('\n')}`);
  console.log(`Erste Zeichnungen: ${erst.length} unterwegs`);
  const messung = await s.ev(() => window.__grafikLesen());
  const { hoch, fehler } = grafikGrenzen(messung, GRENZEN.grafik);
  for (const f of fehler) ok(false, f);
  console.log(`Grafik: ${messung.liste.length} Programme, bis ${hoch.sampler} Sampler, ${hoch.varyings} Varyings und ${hoch.uniforms} Uniform-Vektoren je Programm, Texturkante bis ${messung.kante} px, Texturfeld ${messung.feld} px, Navi ${messung.karte} px`);
  // --- 12. Karge Grafik: dieselben Programme, wie Firefox mit strengem Schutz vor Fingerabdrücken sie bekommt -------------
  const karg = messung.texte.map(({ name, ecke, text }) => {
    const punkt = schlank(text, { fragment: true, aussen: ecke.includes('#define CW_WEICH_AUSSEN') });
    return { name, paar: [schlank(ecke, { fragment: false }), punkt], ...bedarf(punkt) };
  });
  for (const { name, zeilen, texturen } of karg) ok(zeilen <= 8 && texturen <= 8, `Karge Grafik, ${name}: ${zeilen} Zeilen Übergabewerte und ${texturen} Texturen, erlaubt sind je acht (src/karg.js)`);
  for (let i = 0; i < karg.length; i += 10) {
    const teil = karg.slice(i, i + 10);
    const meldungen = await s.ev((paare) => window.__grafikBinden(paare), teil.map(({ paar }) => paar));
    meldungen.forEach((m, k) => ok(!m, `Karge Grafik, ${teil[k].name}: ${m.slice(0, 300)}`));
  }
  console.log(`Karge Grafik: ${karg.length} Programme, bis ${Math.max(...karg.map((k) => k.zeilen))} Zeilen Übergabewerte und ${Math.max(...karg.map((k) => k.texturen))} Texturen`);
}
ok(!s.fehler.length, `Die Seite meldet Fehler:\n    ${s.fehler.slice(0, 8).join('\n    ')}`);
await s.zu();

// --- 6. Freie Sicht: eigene Seite mit HUD ---------------------------------------------------------------------------
if (!NUR_BILDER && HALTE === Infinity) {
  const ts = Date.now();
  const h = await oeffne({ keim: 3, docs: DOCS, hud: true, breite: 1280, hoehe: 720 });
  // Die Testuhr steht nach dem Start bei 0,5 s. Erst bei 0,8 s verschwindet das durchsichtige Ladebild aus der Trefferprobe.
  await h.schritt(0.35);
  ok(await h.ev(() => !document.getElementById('loading')), 'Ladebild liegt noch über der Fahrt');
  await h.page.addScriptTag({ content: readFileSync(new URL('./sicht-check.js', import.meta.url), 'utf8') });
  let zeilen = 0;
  let stand = 0;
  for (const schrift of SCHRIFTEN) {
    const stil = await h.page.addStyleTag({ content: `:root { --font: "${schrift}" !important; }` });
    // fehlt die Schrift, nähme der Browser still eine andere: Dann wäre es nicht die Messung, die es sein soll
    const da = await h.ev((f) => {
      const c = document.createElement('canvas').getContext('2d');
      const breite = (ff) => ((c.font = `40px ${ff}`), c.measureText('Schöner Brunnen! Hin und her, Walte.').width);
      return breite(`"${f}", monospace`) !== breite('monospace');
    }, schrift);
    ok(da, `Freie Sicht: Die Schrift „${schrift}“ fehlt auf diesem Rechner (npx playwright install --with-deps chromium)`);
    for (const [w, hh] of GROESSEN) {
      await h.page.setViewportSize({ width: w, height: hh });
      for (const v of ['cockpit', 'drone']) {
        await h.ev((x) => {
          __MA.view = x;
        }, v);
        await h.schritt(1 / 30);
        const r = await h.ev(() => window.__sichtCheck());
        zeilen += r.rows.length;
        ok(r.rows.length > 30, `Freie Sicht ${schrift}, ${w} × ${hh}, ${v}: nur ${r.rows.length} Einblendungen gemessen`);
        stand += r.rows.filter((x) => x.frei === 'im Stand').length;
        for (const row of r.rows.filter((x) => !x.ok)) {
          ok(false, `Freie Sicht ${schrift}, ${w} × ${hh}, ${v}: „${row.szene} · ${row.was}“ (${row.platz}) liegt bei ${row.kasten}${row.frei === false ? ', ragt in die freie Bildmitte ' + r.free : ''}${row.andere && row.andere.length ? ', überdeckt ' + row.andere.join(', ') : ''}`);
        }
      }
    }
    await stil.evaluate((e) => e.remove());
  }
  ok(!h.fehler.length, `Freie Sicht: Die Seite meldet Fehler:\n    ${h.fehler.slice(0, 8).join('\n    ')}`);
  console.log(`${failed ? '–' : '✓'} Freie Sicht: ${zeilen} Einblendungen in ${GROESSEN.length} Fenstergrößen, zwei Ansichten und ${SCHRIFTEN.length} Schriften gemessen, ${stand} davon im Stand in der Mitte (BrunnenTV) (${sek(ts)})`);
  await h.zu();
}

console.log(failed ? `\nWelt-Probe: ${failed} Befunde (${sek(t0)})` : `\nWelt-Probe grün: ${halte.length || HALTE} Halte (${sek(t0)})`);
process.exit(failed ? 1 : 0);
