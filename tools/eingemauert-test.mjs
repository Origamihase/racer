// Prüfstand eingemauerte Fenster: An keinem Wahrzeichen steckt ein Fenster, eine Tür oder ein Zifferblatt in der eigenen Wand, und kein Bauwerk hat eine Lücke,
// durch die man den Himmel sieht. Beides fällt im Bild nicht auf, weil eine kahle Wand auch gewollt sein könnte. Gerechnet wird ohne Bild
// (tools/lib/eingemauert.mjs), für alle Wahrzeichen in Nah- und Fernform und für die Häuser aus der Nähe. Gefunden am 31.12.2026 (Code-Audit 11): 14 Bauwerke, von den Mühlen ohne
// Mühlenfenster über das vierte Tor am Frankfurter Römer bis zum Berliner Fernsehturm, dessen Kugel einen knappen Meter über dem Schaft schwebte.
//   node tools/eingemauert-test.mjs [Name]
import { installDom } from './lib/fakedom.mjs';
import { blick, hoehenluecken, verdeckteScheiben } from './lib/eingemauert.mjs';
import { halbZugebaut, netz } from './lib/hausblick.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { boegen, haus } = await import('../src/world/kit/ortsbild-bau.js');
const { PAL } = await import('../src/world/kit/palette.js');
const { BURGEN } = await import('../src/world/kit/burgen.js');
const { Color } = await import('three');

const VOLL = 0.97; // ab hier fehlt die Scheibe im Bild
const SCHIEF = 0.4; // so viel davon darf eine schräg stehende Wand durchstoßen
const LUECKE = 0.06; // m; Kugeln und Wetterfahnen sitzen auf ein paar Zentimeter genau auf ihrer Spitze
// was bleibt, mit der Zahl der Scheiben: Läden und Türen, die zu sind
const ERLAUBT = {
  'platz-Coburg': 1, // die Ladentür steht vor dem mittleren Feld des Schaufensters
  'platz-Rastatt': 6, // geschlossene Rollläden
  'platz-Saarbrücken': 2, // geschlossene Rollläden
};
const LUFT = { containerStack: 0.11 }; // gestapelte Container stehen auf ihren Eckbeschlägen
// Halb verdeckte Fenster gibt es oft zu Recht: hinter Säulen, Läden, Balkonen und dem Dach des Nachbarn. An diesen Bauwerken schnitt sie die eigene
// Lisene, die gerade Wand, das Dach, der Sockel, ein Türmchen oder ein Pfeiler an. So viel darf dort höchstens verdeckt sein (in Erfurt durch das Maßwerk)
const FREI = { grimmDenkmal: 0.25, 'hinten-Trier': 0.25, 'platz-Weimar': 0.25, hochzeitsturm: 0.25, 'platz-Danzig': 0.25, erfurterDomberg: 0.35 };
// Anders herum: Das Fenster sitzt richtig auf seiner Wand, aber ein Turm, eine Volute, ein Stufengiebel, ein Schornstein oder das Nachbarhaus schneidet es an. Viele
// solcher Stellen sind gewollt (Arkaden, Säulen, Häuser hintereinander), deshalb nur die Bauwerke, an denen es ein Fehler war (1.1.2027, R84-A169): so viele
// angeschnittene Scheiben dürfen dort bleiben
const ANGESCHNITTEN = {
  roemer: 0, frauenkircheDresden: 0, neuesRathaus: 0, 'platz-Aachen': 2, 'platz-Eichenzell': 0, 'platz-Greifswald': 0, 'platz-Lahnstein': 2, 'platz-Werne': 15,
  'hinten-Flensburg': 15, 'hinten-Lüneburg': 18, 'hinten-Potsdam': 9, 'hinten-Rostock': 4, hausBungalow1: 0, hausBungalow3: 0, parkingGarage: 0,
  // An den Burgen am Hang verteilen sich die Fenster nur dort, wo kein Turm und keine Mauer davorsteht (burgen.js fensterplaetze)
  burgBerg: 0, ...Object.fromEntries(Object.keys(BURGEN).map((ort) => [`burg-${ort}`, 0])),
};
const angeschnitten = (geos) => halbZugebaut(netz(geos), { ab: 0.5, von: 0.12, bis: 0.9 });
let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };
const steckt = (s) => s.zu > VOLL || s.schief > SCHIEF;
const schlecht = (geos) => verdeckteScheiben(geos).filter(steckt);
/** Ein kleines Bauwerk für die Gegenproben. */
const bau = (fn) => { const b = new Bau({ lod: 0 }); fn(b); return { fixed: b.F.geometry(), gloss: b.G.geometry() }; };

// Gegenprobe: Ein Fenster 2 cm vor der Wand ist da, 5 cm dahinter fehlt es. Sprossen und eine Säule davor stören nicht, ein Laden schon
for (const [was, z, dazu, soll] of [
  ['2 cm vor der Wand', 2.02, null, 0],
  ['5 cm in der Wand', 1.95, null, 1],
  ['30 cm in der Wand', 1.7, null, 1],
  ['mit Sprossen', 2.02, (b) => { b.F.box(0, 1, 2.05, 0.06, 1.4, 0.06, 0xffffff); b.F.box(0, 1.6, 2.05, 1.2, 0.06, 0.06, 0xffffff); }, 0],
  ['hinter einer runden Säule', 2.02, (b) => b.F.cyl(0, 0, 2.25, 0.2, 0.2, 3, 0xc0a080, { seg: 10 }), 0],
  ['hinter einem Laden', 2.02, (b) => b.F.box(0, 0.9, 2.06, 1.3, 1.6, 0.05, 0x506040), 1],
]) {
  const l = schlecht(bau((b) => { b.F.box(0, 0, 0, 6, 4, 4, 0xc0a080); b.G.rect(0, 1, z, 1.2, 1.4, 0x203040); dazu?.(b); }));
  ok(l.length === soll, `Gegenprobe Fenster ${was}: ${l.length} statt ${soll} Fund(e)`);
}
// Gegenprobe Achteck: Mitten auf der Seite sitzt das Fenster gut, um eine halbe Seite verdreht sticht die Ecke durch die Scheibe
for (const [dreh, soll] of [[0, 0], [Math.PI / 8, 1]]) {
  const r = 3;
  const l = schlecht(bau((b) => {
    const ecken = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [Math.sin(a) * r, Math.cos(a) * r]; });
    ecken.forEach(([x, z], i) => { const [x1, z1] = ecken[(i + 1) % 8]; b.F.quad([x, 0, z], [x1, 0, z1], [x1, 5, z1], [x, 5, z], 0xc0a080); });
    b.at(0, 0, 0, dreh, () => b.G.rect(0, 1.5, r * Math.cos(Math.PI / 8) + 0.03, 0.9, 1.8, 0x203040));
  }));
  ok(l.length === soll, `Gegenprobe Achteck, Fenster um ${Math.round((dreh * 180) / Math.PI)}° verdreht: ${l.length} statt ${soll} Fund(e)`);
}
// Gegenprobe angeschnitten: Der Anbau rechts endet neben dem Fenster oder mitten davor
for (const [x0, soll] of [[0.7, 0], [0, 1]]) {
  const l = angeschnitten(bau((b) => { b.F.box(0, 0, 0, 6, 4, 4, 0xc0a080); b.G.rect(0, 1, 2.02, 1.2, 1.4, 0x203040); b.F.box((x0 + 3) / 2, 0, 3, 3 - x0, 4, 2, 0xb0b0b0); }));
  ok(l.length === soll, `Gegenprobe Anbau ab ${x0} m: ${l.length} statt ${soll} Fund(e)`);
}
// Gegenprobe Lücke: eine Kugel über dem Turm
for (const [luft, soll] of [[-0.2, 0], [0.5, 1]]) {
  const l = hoehenluecken(bau((b) => { b.F.box(0, 0, 0, 2, 10, 2, 0xc0a080); b.F.box(0, 10 + luft, 0, 3, 3, 3, 0xb0b0b0); }), LUECKE);
  ok(l.length === soll && (!soll || Math.abs(l[0].hoehe - luft) < 1e-3), `Gegenprobe Kugel ${luft} m über dem Turm: ${l.length} statt ${soll} Lücke(n)`);
}

// Gegenprobe Blick: Ein Kasten hält ihn auf, seine Rückwand von innen nicht
{
  const g = bau((b) => b.F.box(0, 0, 0, 2, 2, 2, 0xc0a080));
  ok(blick(g, [0, 1, 5], [0, 0, -1])?.s === 4 && !blick(g, [0, 1, 0], [0, 0, -1]) && !blick(g, [0, 3, 5], [0, 0, -1]), 'Gegenprobe Blick: Der Kasten wird nicht richtig getroffen');
}
// Palais: Die Säulen an den Seiten enden unter dem Dach, sie kamen dort am Rand wieder heraus
{
  const [w, h] = [17, 13];
  const P = bau((b) => haus('palais', w, h, 0xf0e0c0, 0x50545c).bau(b)).fixed.attributes.position.array;
  let [breit, stellen] = [0, 0];
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - h) < 0.02) { breit = Math.max(breit, Math.abs(P[i])); stellen++; }
  ok(stellen > 100 && breit < w / 2 + 0.331, `Palais: Auf Traufhöhe steht etwas ${(breit - w / 2).toFixed(2)} m vor der Seitenwand, das Dach nur 0.33 m`);
}
// Häuser auf Torbögen: Ihre Haustür führte mehrere Meter über der Straße ins Leere, dort sitzt ein Fenster. Am Boden bleibt sie, und auch
// auf dem Steg einer Seebrücke, wo man außen um das Haus herumgeht
{
  const soll = new Color(PAL.door[0]).toArray();
  const farbton = (c) => c.map((v) => v / Math.max(...c, 1e-6));
  const tueren = (teil) => {
    const C = bau((b) => teil.bau(b)).fixed.attributes.color.array;
    let n = 0;
    for (let i = 0; i < C.length; i += 3) if (farbton([C[i], C[i + 1], C[i + 2]]).every((v, k) => Math.abs(v - farbton(soll)[k]) < 0.02)) n++;
    return n;
  };
  for (const art of ['fach', 'giebel', 'stufen', 'land', 'palais', 'kirche']) {
    const neu = () => haus(art, 12, 9, 0xf0e0c0, 0x50545c);
    ok(tueren(neu()) && tueren(boegen(3, 18, 5, 0xc0c0c0, neu())), `${art}: Am Boden oder auf der Seebrücke fehlt die Haustür`);
    ok(!tueren(boegen(1, 12, 7, 0xc0c0c0, neu())), `${art}: Über dem Torbogen führt eine Haustür ins Leere`);
  }
}

const kit = createCityKit(W);
const nur = process.argv[2];
const namen = kit.landmarks.list().filter((name) => !nur || name === nur);
for (const name of namen) {
  for (const fern of [false, true]) {
    const geos = kit.landmarks.geo(name, fern);
    const alle = verdeckteScheiben(geos);
    const l = alle.filter(steckt);
    const wo = l.slice(0, 3).map((s) => `${s.breite.toFixed(1)} × ${s.hoehe.toFixed(1)} m bei ${s.m.map((v) => v.toFixed(1)).join('/')} (${Math.round(s.zu * 100)} % verdeckt, ${Math.round(s.tief * 100)} cm tief)`).join(', ');
    ok(l.length === (ERLAUBT[name] ?? 0), `${name} (${fern ? 'fern' : 'nah'}): ${l.length} statt ${ERLAUBT[name] ?? 0} Scheiben stecken in der Wand, zum Beispiel ${wo}`);
    const offen = hoehenluecken(geos, LUFT[name] ?? LUECKE);
    ok(!offen.length, `${name} (${fern ? 'fern' : 'nah'}): Zwischen ${offen.map((o) => `${o.von.toFixed(1)} und ${(o.von + o.hoehe).toFixed(1)} m`).join(', ')} ist nichts, das Teil darüber schwebt`);
    if (nur) console.log(name, fern ? 'fern' : 'nah', l.length, 'verdeckt', wo, offen.length, 'Lücken');
    if (FREI[name]) {
      const halb = alle.filter((s) => s.zu > FREI[name]);
      ok(!halb.length, `${name} (${fern ? 'fern' : 'nah'}): ${halb.length} Scheiben sind zu mehr als ${FREI[name] * 100} % verdeckt, zum Beispiel ${halb.slice(0, 3).map((s) => `${s.breite.toFixed(1)} × ${s.hoehe.toFixed(1)} m bei ${s.m.map((v) => v.toFixed(1)).join('/')} (${Math.round(s.zu * 100)} %)`).join(', ')}`);
    }
    // Offenburg: An den beiden freien Ecken des weißen Bands am Kaufhaus sah man durch einen Spalt den Himmel
    if (name === 'platz-Offenburg') for (const [ecke, x, z, d] of [['linken', 6.45, -2.5, 1], ['rechten', 23.2, -1.5, -1]]) {
      const b = blick(geos, [x - 3 * d, 3.75, z + 3], [d, 0, -1]);
      ok(b && b.s < 4.3, `${name} (${fern ? 'fern' : 'nah'}): An der ${ecke} Ecke des weißen Bands sieht man durch das Kaufhaus`);
    }
    // Genf: Vor der unteren Rose am Südturm lief ein Gesims quer über die Scheibe
    if (name === 'platz-Genf') for (const z of [-15.65, -15.35]) ok(blick(geos, [20, 7.51, z], [-1, 0, 0])?.art === 'gloss', `${name} (${fern ? 'fern' : 'nah'}): Vor der unteren Rose am rechten Turm liegt etwas`);
  }
}
// Häuser, Straßenstücke, Rasthöfe, Brunnen, Flughafen und Modellstadt aus der Nähe, je Bauweise einmal: Am großen Kino steckten die Leuchtbänder in der Wand,
// an zwei Speichern die Fenster der Türmchen, und an den runden Türmen am Rand von Paris stach die Mauer durch die Haustür
const HAUS_ERLAUBT = { msBahnhof: 1 }; // das Zifferblatt sitzt hinter der Kante der runden Halle
const HAUS_LUFT = { hochKisten: 0.11, stromleitung: 0.22 }; // Fuge zwischen den gestapelten Kästen, Isolatoren zwischen Mast und Seil
let haeuser = 0;
if (!nur || !kit.landmarks.list().includes(nur)) for (const art of ['town', 'street', 'rest', 'fountains', 'terminal', 'modellstadt']) {
  for (const name of kit[art].list().filter((n) => (nur ? n === nur : !n.includes('@') || /@[a-z0-9]+(-gross)?$/.test(n)))) {
    const geos = kit[art].geo(name, false);
    if (!geos) continue;
    haeuser++;
    const l = verdeckteScheiben(geos).filter(steckt);
    ok(l.length === (HAUS_ERLAUBT[name] ?? 0), `${name}: ${l.length} statt ${HAUS_ERLAUBT[name] ?? 0} Scheiben stecken in der Wand, zum Beispiel ${l.slice(0, 3).map((s) => `${s.breite.toFixed(1)} × ${s.hoehe.toFixed(1)} m bei ${s.m.map((v) => v.toFixed(1)).join('/')}`).join('; ')}`);
    if (name.startsWith('msSfLicht')) continue; // die Lichter der nächtlichen Hügel hängen frei
    const offen = hoehenluecken(geos, HAUS_LUFT[name] ?? LUECKE);
    ok(!offen.length, `${name}: Zwischen ${offen.map((o) => `${o.von.toFixed(1)} und ${(o.von + o.hoehe).toFixed(1)} m`).join(', ')} ist nichts, das Teil darüber schwebt`);
  }
}
for (const [name, darf] of Object.entries(ANGESCHNITTEN)) {
  if (nur && name !== nur) continue;
  const l = angeschnitten(Object.fromEntries(Object.entries(kit[kit.landmarks.list().includes(name) ? 'landmarks' : 'town'].geo(name, false)).filter(([, g]) => g?.attributes)));
  ok(l.length <= darf, `${name}: ${l.length} statt ${darf} Fenster stecken zum Teil in einem anderen Bauteil, zum Beispiel ${l.slice(0, 3).map((s) => `${s.m2.toFixed(1)} m² bei ${s.m.map((v) => v.toFixed(1)).join('/')} (${Math.round(s.teil * 100)} %)`).join(', ')}`);
}
ok(namen.length || haeuser, `Einen Baustein „${nur}“ gibt es nicht`);
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Eingemauerte Fenster: ${geprueft} Prüfungen grün, ${namen.length} Wahrzeichen nah und fern, ${haeuser} Häuser und Bausteine nah`);
