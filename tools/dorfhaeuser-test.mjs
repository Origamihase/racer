// Dorfhäuser, Dorfkirchen und Zäune, wie man sie vom Wagen aus sieht: node tools/dorfhaeuser-test.mjs [Name]
//
// Gefunden am 1.1.2027 (Code-Audit 11, Runde 84, A157 bis A166). Die 160 Bauten der Dörfer stehen zwei bis sieben Meter neben der
// Straße, auch quer, also sieht man jede ihrer vier Seiten. dorf-test zählt ihre Dreiecke und misst die Fenster, aber niemand hatte
// gefragt, ob man zur Haustür kommt und was durch das Dach schaut. Am alten Stand meldet die Prüfung 100 der 160 Bauten:
//
//  1. Weg: Vor jeder Tür und jedem Tor ist Platz zum Gehen (elf Verandapfosten, Geländer und Schornsteine standen davor).
//  2. Fenster: Keins steckt zum Teil in einem anderen Bauteil (Villa neben dem Flügel, Turmuhr halb im Kirchendach), und unter der
//     Traufe sieht man sie vom Wagen aus (Reetdächer hingen bis auf Brusthöhe).
//  3. Dach: Kein Pfosten und keine Mauer schaut oben heraus (Ranch House), und kein Dach ist ein Blatt ohne Dicke (Streckhof).
//  4. Erdgeschoss: Keine Tür steckt im Sockel, keine Wand endet über dem Boden, kein Teil hängt in der Luft.
//  5. Himmel: Man sieht nirgends durch das Haus, auch nicht dicht an der Wand entlang (rote Scheune, das Dach 36 cm über der Mauer).
//  6. Flimmern: In keiner der drei Formen liegen zwei Farben in einer Ebene oder so dicht, dass sie in der Ferne die Plätze tauschen.
//  7. Licht: In keinem Haus mit acht oder mehr Fenstern gehen nachts alle zusammen an oder aus (Ranch House, in drei von zehn Lagen).
import { installDom } from './lib/fakedom.mjs';
import { tauscht } from './lib/buendig.mjs';
import { flaechen, flimmern } from './lib/ebenen.mjs';
import { schwebendeWaende, versperrt } from './lib/erdgeschoss.mjs';
import { haltlos } from './lib/halt.mjs';
import { blattdach, halbZugebaut, netz, ragtHeraus, unterTraufe, wegfrei } from './lib/hausblick.mjs';
import { spalten, streifspalten } from './lib/spalten.mjs';
import { merken } from './lib/versteckt.mjs';

installDom();
await import('../src/curve.js');
const { DorfBau, DECKE, FASSADE, HOLZ, PAL, geschoss, hof, krueppelwalm } = await import('../src/world/kit/dorfbau.js');
const { BAUTEN } = await import('../src/world/kit/dorfbauten.js');
const { LICHT } = await import('../src/world/kit/dorfstoff.js');
const { GARTEN } = await import('../src/world/kit/dorfgarten.js');
const { KIRCHEN } = await import('../src/world/kit/dorfkirchen.js');
merken(DorfBau);

// Angesehen und in Ordnung: je Suche die Bauten mit der Zahl ihrer Funde (streif: Bildpunkte)
const BEKANNT = {
  weg: {},
  // Brüstungen und Blumenkästen der Lauben vor den Fenstern (Schwarzwaldhof bis Bernerhaus), Gauben, über die das Dach als Welle läuft (Chaumière,
  // Cottage, Friesenhaus), die Wange einer Gaube (Kossätenhaus), Tore innen in der Scheune (Backsteinhof), ein Fenster der Trommel hinter dem Giebel
  zu: { schwarzwaldhof: 10, einfirsthof: 7, waldlerhaus: 3, mesetahaus: 3, chaumiere: 3, cottage: 3, friesenhaus: 2, kossaetenhaus: 2, backsteinhof: 2, kuppelkirche: 1 },
  traufe: { schwarzwaldhof: 4 }, // (Seitenfenster unter dem weiten Dach, wie am echten Haus)
  ragt: { trulli: 4, streckhof: 1 }, // (Mauern zwischen den Kegeln; der Rahmen des Hoftors über der Hofmauer)
  blatt: { japanhaus: 1, karibik: 1, kaesbissen: 1, spitzturm: 2, semi: 1, chaumiere: 1, cottage: 1, friesenhaus: 1 }, // (von unten zu: Die Kante liegt auf der Mauer)
  tuer: { cascina: 2, heidehaus: 2, chaumiere: 1, minka: 1 }, // (Rahmen, die hinter dem Sockel weiterlaufen)
  halt: {},
  wand: {},
  himmel: {},
  streif: { schwarzwaldhof: 1226, bernerhaus: 642, gorskihaus: 553 }, // (zwischen den Stäben der Lauben hindurch)
  flimmern: {},
  tausch: {},
  licht: {},
};
// Bildpunkte eines Full-HD-Bilds, darunter fällt es nicht auf (himmel: neben dem Ende eines Balkens oder Sockels sieht man überall ein paar vorbei)
const GRENZE = { himmel: 125, streif: 250, flimmern: 20, tausch: 100 };

const nur = process.argv[2];
let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };
const r = (m) => m.map((v) => v.toFixed(1)).join('/');
const ring = (weit, hoch, n = 8) => Array.from({ length: n }, (_, i) => [weit * Math.sin((i * 2 * Math.PI) / n + 0.3), hoch, weit * Math.cos((i * 2 * Math.PI) / n + 0.3)]);
const RUNDUM = [0, 45, 90, 135, 180, 225, 270, 315].map((g) => [Math.sin((g * Math.PI) / 180), 0.02, Math.cos((g * Math.PI) / 180)]);
const FORM = ['nah', 'mittel', 'fern'];
const ABSTAND = [[20, 120], [120, 300], [300, 700]];
const puffer = (w) => ({ vorn: new Float32Array(w * w), rueck: new Float32Array(w * w), loch: new Uint8Array(w * w) });
const [gross, klein] = [puffer(350), puffer(360)];

/** In welchem Anteil aller Lagen brennt in einem Haus überall oder nirgends Licht? nr: die Nummern seiner Fenster (dorfstoff.js, drei von sieben hell). */
function einerlei(nr) {
  const p = nr.map((n) => (n * 0.618034) % 1).sort((x, y) => x - y);
  const luecken = p.map((v, i) => (p[i + 1] ?? p[0] + 1) - v);
  return luecken.reduce((s, l) => s + Math.max(0, l - LICHT), 0) + Math.max(0, LICHT - 1 + Math.max(...luecken));
}

/** Alles, was an einem Bau auffällt: [[Suche, Zahl (Bildpunkte oder 1), Text] …]. */
function suche(baue, [breit, tief], { garten = false, kirche = false } = {}) {
  const out = [];
  const halb = Math.hypot(breit, tief) / 2;
  for (const stufe of [0, 1, 2]) {
    const b = new DorfBau(stufe);
    baue(b);
    const { scheiben: bereiche, eingaenge } = b;
    const g = Object.fromEntries(Object.entries(b.done({ kind: 'dorf' })).filter(([, q]) => q?.attributes));
    const tris = flaechen(g);
    const augen = stufe ? ring(halb + [0, 110, 290][stufe], 1.4) : [...ring(halb + 4, 1.4), ...ring(halb + 14, 1.4), ...ring(halb + 9, 5, 4)];
    const f = flimmern(tris, augen, 0);
    if (f.px > 0) out.push(['flimmern', f.px, `${FORM[stufe]}: ${f.px.toFixed(0)} Bildpunkte flimmern bei ${f.wo}`]);
    for (const t of tris) t.g = 0; // (im Spiel ist es ein Netz: Glas hat hier keinen Vorzug)
    const t = tauscht(tris, { ab: ABSTAND[stufe][0], bis: ABSTAND[stufe][1], beginn: 0.5, blicke: RUNDUM });
    if (t.px > 0) out.push(['tausch', t.px, `${FORM[stufe]}: ${t.px.toFixed(0)} Bildpunkte tauschen die Plätze, am meisten bei ${t.wo}`]);
    if (stufe) continue;
    const nr = bereiche.map((q) => q[2]).filter((v) => v > 0);
    const gleich = nr.length < 8 || kirche ? 0 : einerlei(nr); // (in einer Kirche brennt überall Licht oder nirgends)
    if (gleich > 0.01) out.push(['licht', 1, `seine ${nr.length} Fenster sind in ${(gleich * 100).toFixed(0)} % aller Lagen alle dunkel oder alle hell`]);
    const n = netz(g);
    for (const e of eingaenge ?? []) {
      const weit = wegfrei(n, e);
      if (weit < (e[0] === 'tor' ? 0.75 * e[5] : Math.min(0.62, 0.7 * e[5]))) out.push(['weg', 1, `vor ${e[0] === 'tor' ? 'dem Tor' : 'der Tür'} bei ${r(e.slice(1, 3))} sind nur ${weit.toFixed(2)} m frei`]);
    }
    for (const q of halbZugebaut(n, { bereiche, von: 0.1 })) out.push(['zu', 1, `ein Fenster bei ${r(q.m)} steckt zu ${(q.teil * 100).toFixed(0)} % in ${q.hinter}`]);
    for (const q of unterTraufe(n, { bereiche })) out.push(['traufe', 1, `von einem Fenster bei ${r(q.m)} sieht man unter dem Dach nur ${(q.frei * 100).toFixed(0)} %`]);
    for (const q of ragtHeraus(n)) out.push(['ragt', 1, `bei ${r(q.m)} schaut ${q.wer} ${q.mm.toFixed(0)} mm aus dem Dach`]);
    for (const q of blattdach(n)) out.push(['blatt', 1, `bei ${r(q.m)} ist das Dach auf ${q.laenge.toFixed(1)} m ein Blatt ohne Dicke (${q.wer})`]);
    for (const q of versperrt(g, { gang: true })) out.push(['tuer', 1, `${q.was} ${q.wer}, ${q.breit.toFixed(1)} m breit ab y ${q.y0.toFixed(1)}`]);
    for (const q of schwebendeWaende(g)) out.push(['wand', 1, `${q.wer} endet bei y ${q.y0.toFixed(2)}`]);
    for (const q of haltlos(tris, { luft: 0.08 })) out.push(['halt', 1, `bei ${r(q.lo)} hängt ein Teil in der Luft, ${q.gross.toFixed(1)} m groß`]);
    if (garten) continue; // (durch Zäune und Lauben sieht man)
    for (const q of spalten(tris, { w: 350, puffer: gross, winkel: [-45, -20, 10, 45, 120, 180, 240] })) out.push(['himmel', q.px, `bei ${r(q.wo)} sieht man von ${r(q.auge)} auf ${q.px.toFixed(0)} Bildpunkten durch das Haus`]);
    for (const q of streifspalten(tris, [breit, tief], { w: 360, puffer: klein })) out.push(['streif', q.px, `bei ${r(q.wo)} sieht man von ${r(q.auge)} an der Wand entlang auf ${q.px.toFixed(0)} Bildpunkten den Himmel`]);
  }
  return out;
}

// ---------- Gegenprobe: ein schlichtes Haus, daran je ein Fehler, den die Suche finden muss ----------
const haus = (mehr) => (b) => hof(b, { w: 9, d: 8, h: [2.9], wand: [{ col: FASSADE.sand }], dach: { first: 'x', rh: 4 }, v: ['FTF'], s: ['F'], k: ['FF'], gs: ['F'], ...mehr });
const dazu = (fn, mehr) => (b) => { haus(mehr)(b); fn(b); };
const schlimm = (funde, art) => Math.max(0, ...funde.filter((f) => f[0] === art).map((f) => f[1])) > (GRENZE[art] ?? 0);
for (const [art, was, baue] of nur ? [] : [
  ['', 'ein Haus ohne Fehler', haus()],
  ['weg', 'ein Pfosten 75 cm vor der Haustür', dazu((b) => b.F.box(0, 0, 4.9, 0.3, 2.2, 0.3, PAL.timber))],
  ['zu', 'ein Fenster halb in einem Anbau', dazu((b) => b.F.box(3.3, 0, 4.25, 0.9, 2.6, 0.7, PAL.concrete))],
  ['traufe', 'eine Traufe, die bis auf Brusthöhe hängt', haus({ dach: { first: 'x', rh: 4, oe: 2.4 } })],
  ['ragt', 'ein Pfosten, der oben aus dem Dach schaut', dazu((b) => b.F.box(-3, 0, 4.25, 0.16, 3.05, 0.16, HOLZ.weiss))],
  ['blatt', 'ein Vordach aus einer einzigen Fläche', dazu((b) => b.dach(() => b.F.quad([-3, 2.1, 6.4], [3, 2.1, 6.4], [3, 2.6, 4.1], [-3, 2.6, 4.1], DECKE.rot)))],
  ['tuer', 'eine Stufe, die zur halben Tür hinaufreicht', dazu((b) => b.F.box(0, 0, 4.14, 2, 0.95, 0.2, PAL.stone))],
  ['halt', 'eine Kiste in der Luft', dazu((b) => b.F.box(6, 2, 0, 0.6, 0.6, 0.6, PAL.timber))],
  ['himmel', 'eine Lücke in der Vorderwand', (b) => { b.F.box(0, 0, 0, 9, 3, 8, FASSADE.sand, { skip: 'f' }); for (const s of [-1, 1]) b.F.rect(s * 2.35, 0, 4, 4.3, 3, FASSADE.sand); }],
  ['streif', 'ein Dach 40 cm über der Mauer, von unten gesehen', (b) => { geschoss(b, 9, 8, 0, 2.9, { col: FASSADE.sand }); b.at(0, 0, 0, Math.PI / 2, () => krueppelwalm(b, 8, 9, 0, 3.3, 4, { col: DECKE.rot })); }],
  ['flimmern', 'zwei Bretter in einer Ebene', dazu((b) => { b.F.box(0, 0, 6, 3, 1.4, 0.1, PAL.timber); b.F.rect(0, 0.2, 6.05, 1.5, 1, PAL.concrete); })],
  ['licht', 'zehn Fenster mit derselben Nummer', (b) => { haus({ v: ['FFTFF'], k: ['FFFFF'] })(b); for (const q of b.scheiben) q[2] = 5; }],
  ['tausch', 'eine Tafel 4 mm vor ihrer Platte', dazu((b) => { b.F.box(0, 0, 6, 3, 2, 0.1, PAL.timber); b.F.rect(0, 0.2, 6.054, 2.6, 1.6, PAL.concrete); })],
]) {
  const funde = suche(baue, [9.6, 9]);
  if (art) ok(schlimm(funde, art), `Gegenprobe: Die Suche „${art}“ übersieht ${was}`);
  else for (const a of Object.keys(BEKANNT)) ok(!schlimm(funde, a), `Gegenprobe: An einem Haus ohne Fehler meldet „${a}“: ${funde.filter((f) => f[0] === a).map((f) => f[2]).join('; ')}`);
}

// ---------- alle Bauten ----------
const arten = Object.keys(BEKANNT);
let bauten = 0;
for (const [name, m] of Object.entries(BAUTEN)) {
  if (nur && nur !== name) continue;
  bauten++;
  const funde = suche(m.baue, m.mass, { garten: name in GARTEN, kirche: name in KIRCHEN });
  for (const art of arten) {
    const hier = funde.filter((f) => f[0] === art).sort((a, b) => b[1] - a[1]);
    const bekannt = BEKANNT[art][name] ?? 0;
    const wert = art in GRENZE ? Math.ceil(hier[0]?.[1] ?? 0) : hier.length;
    ok(wert <= Math.max(bekannt, GRENZE[art] ?? 0), `${name} (${art}, ${wert} statt ${bekannt}): ${hier.slice(0, 3).map((f) => f[2]).join('; ')}`);
    // (eine Ausnahme, die zu viel erlaubt, verdeckte den nächsten Fehler)
    ok(!bekannt || wert >= bekannt * 0.8, `${name}: Die Ausnahme ${art} ist zu groß, es sind nur noch ${wert} statt ${bekannt}`);
    if (nur) for (const f of hier) console.log(`${art}: ${f[2]}`);
  }
}
ok(bauten, `Einen Dorfbau „${nur}“ gibt es nicht`);
console.log(`Dorfhäuser-Prüfstand: ${geprueft} Prüfungen an ${bauten} Bauten, ${fehler} Fehler.`);
process.exit(fehler ? 1 : 0);
