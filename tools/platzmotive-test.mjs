// Fachwerk, Schiffe und Wasserfälle am Brunnenplatz (Durchsicht aller Orte am 30.12.2026, #672). Ohne Grafikkarte:
//  1. Fachwerkhaus (ortsbild-bau.js): Kein Balken läuft über ein Fenster, jeder stößt mit beiden Enden an einen anderen.
//     An rund 50 Orten kreuzten die Eckstreben die äußeren Fenster, und im Giebel hingen zwei Balken frei in der Fläche.
//  2. Giebelhaus: Wand und Giebel sind ein Körper. Zwischen zweien blitzte auf Höhe der Traufe eine punktierte Naht.
//  3. Schiff (ortsbild-wasser.js): Sein Rumpf liegt ganz im Hafenbecken, taucht ein, und rundum bleibt Wasser. Vorher lag unter
//     jedem Schiff eine blaue Platte, schmaler als der Rumpf.
//  4. Wasserfall: Das Wasser läuft oben über die Kante und unten ins Becken, liegt überall vor dem Fels und zeigt nach vorn.
//     Vorher standen vier Säulen mit blauen Kegeln da.
//  5. Felsen und Berge (ortsbild-fels.js): Jeder hat den Umriss, an dem man das Vorbild erkennt, nah wie fern. Vorher
//     standen für alle dieselben spitzen Nadeln oder ein glatter Kegel da. Der Grazer Uhrturm steht oben auf dem Berg, unter den
//     Bögen in Regensburg fließt Wasser.
//  6. Burgberge (ortsbild-burgberge.js): Godesburg, Sparrenburg und der Tetraeder in Bottrop stehen oben auf einem grünen Berg, das
//     Ehrenmal in Laboe schwingt unten weit aus und ist bis zum Fuß gemauert, das Goldene Dachl hat ein goldenes Dach.
//     Seit dem 31.12.2026 auch: Das Dach des Grazer Uhrturms ist höher als breit, und der Erker in Innsbruck steht auf zwei Pfeilern.
//  7. Bauten nach Fotos (ortsbild-burgtor, -hafenstadt, -lahti, -kirchplatz, -fasanerie, -turmplatz, -fortworth, -pegelturm, -rheinorte, -seekirchen, -kurorte, -stadtzeichen, -roettle,
//     seit dem 1.1.2027 auch -geruest, -landkirchen, -wehrbauten, -schauhaeuser, -uferbilder, -marktzeilen, -turmkirchen, -grosskirchen, -stahlglas): Jeder hat
//     den Umriss, an dem man ihn erkennt, und keiner geht als ein anderer durch. Vorher waren es Türme und Kästen aus dem Baukasten.
//  8. Die Bodenseefähre schwimmt im Becken, links und rechts von ihr bleibt Wasser, und unter dem Kragarm der Containerbrücke liegt Wasser.
//     Vorher stand die große Ostseefähre auch am Bodensee, und der Lastkahn der Brücke hatte keinen Hafen.
//  9. Das goldene Dortmunder U steht auf einem Turm aus dunklem Backstein und zeigt in alle vier Richtungen. Vorher war das Haus hell. Die
//     alten Steine der Dresdner Frauenkirche sind einzelne Quader, vorher waren es ganze dunkle Wandfelder.
// 10. Das Reisig in Bad Sassendorf ist nass und dunkel, die Villa in Binz besteht vorn aus verglasten Veranden.
// 11. Durchsicht vom 31.12.2026: 14 Orte, an denen auf den Fotos etwas anderes zu sehen ist als vorher im Modell, von Prora bis The Colony.
// 12. Zwanzig Orte vom 1.1.2027 (#680, Runde 6), jeder nach seinem Foto: Durch das Fördergerüst in Bochum und die Latten der Kugelbake sieht
//     man den Himmel, Clausthal ist blau, das Schloss in Bad Arolsen hat einen Hof, in Béziers, Büsum und Dettelbach ist Wasser.
// 13. Runde 7 vom 1.1.2027 (#680): Über dem Turm in Siegen schwebt das goldene Krönchen, und seine Felder sind weiß zwischen orangeroten
//     Lisenen. In Flörsheim ist der Turm aus hellerem Stein als das Schiff. Die Kirche bei Ellwangen ist gelb und steht auf dem Berg, in
//     Arnhem sieht man unter den Strebebögen hindurch.
//     Zweiter Teil: Durch den Rahmen in Essen und das Loch im Donut sieht man den Himmel, vor dem gläsernen Segel in Molde liegt Wasser,
//     und unter dem Pier von Santa Monica ist Luft.
// 14. In ortsbilder.js gibt es Schiffe und Wasserfälle nur noch aus ortsbild-wasser.js.
// 15. Runden 8 bis 11 vom 2.1.2027 (#680), je Ort ein Merkmal: In Alsdorf sieht man durch das Fördergerüst den Himmel, in Elmshorn lädt der
//     Behälter über den Schaft aus, in Offenbach sind die Bögen offen.
// 16. Keine zwei Farben in einer Ebene, und Sprossen stehen 3 cm vor dem Glas.
// 17. Quadratische Türme haben am Dach vier Ecken. 18. Quelltext.
//   node tools/platzmotive-test.mjs
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { Bau, mix } = await import('../src/world/kit/citycore.js');
const { BLUMEN, FASSADE, PAL, STEIN } = await import('../src/world/kit/palette.js');
const { grazerUhr } = await import('../src/world/kit/ortsbild-motive.js');
const { haus } = await import('../src/world/kit/ortsbild-bau.js');
const { segel, wasserfall } = await import('../src/world/kit/ortsbild-wasser.js');
const berge = { ...await import('../src/world/kit/ortsbild-fels.js'), langeAnna: (await import('../src/world/kit/ortsbild-helgoland.js')).langeAnna };
const { donauufer } = await import('../src/world/kit/ortsbild-regensburg.js');
const burgen = await import('../src/world/kit/ortsbild-burgberge.js');
const { turm } = await import('../src/world/kit/ortsbild-bau.js');
const nachFoto = Object.assign({}, ...await Promise.all(['burgtor', 'hafenstadt', 'lahti', 'kirchplatz', 'fasanerie', 'turmplatz', 'fortworth', 'pegelturm', 'rheinorte', 'seekirchen', 'kurorte', 'stadtzeichen', 'roettle', 'geruest', 'landkirchen', 'wehrbauten', 'schauhaeuser', 'uferbilder', 'marktzeilen', 'turmkirchen', 'grosskirchen', 'stahlglas', 'weissbauten', 'stadthaeuser', 'tuerme', 'schlosshoefe', 'concorde', 'burghoefe', 'kirchhoefe', 'puijo-agra', 'hessenbauten', 'turmbauten'].map(n => import(`../src/world/kit/ortsbild-${n}.js`))));
const binz = await import('../src/world/kit/ortsbild-binz.js');
const { W, weichheit, BACKSTEIN } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');

// Mitschreiben, was ein Modell anlegt: jede Fläche mit Eimer, Farbe und Ort, dazu jedes Fenster
const Part = Object.getPrototypeOf(new Bau().F);
const [tris, win] = [Part._tris, Bau.prototype.win];
let blatt = null;
const v = new THREE.Vector3();
Part._tris = function _tris(P, N, idx, col, o, ...rest) {
  if (blatt) {
    const punkte = [];
    for (let i = 0; i < P.length; i += 3) punkte.push(v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(this.bau.m).toArray());
    blatt.flaechen.push({ eimer: ['F', 'G', 'W', 'R', 'T', 'L'].find(k => this.bau[k] === this), col, band: o?.kind === 1 && !!o.flow, punkte, idx: [...idx] });
  }
  return tris.call(this, P, N, idx, col, o, ...rest);
};
Bau.prototype.win = function fenster(x, y, w, h, o) {
  if (blatt) {
    const ecke = (a, c) => v.set(a, c, 0).applyMatrix4(this.m).toArray();
    blatt.fenster.push([ecke(x - w / 2, y), ecke(x + w / 2, y + h)]);
  }
  return win.call(this, x, y, w, h, o);
};
const bauen = (teil, lod) => {
  const b = new Bau({ lod });
  blatt = { flaechen: [], fenster: [] };
  teil.bau(b);
  const fertig = blatt;
  blatt = null;
  return fertig;
};

let gezaehlt = 0;
const pruefe = (ok, text) => {
  gezaehlt++;
  assert.ok(ok, text);
};

// ---- 1. und 2. Fachwerk und Giebel --------------------------------------------------------------------------------------------
// Alles in der Ebene einer Wand: a läuft waagrecht, y senkrecht
const wandAchse = p => (Math.max(...p.map(q => q[2])) - Math.min(...p.map(q => q[2])) < 0.05 ? 0 : 2);
const schneidet = (poly, [x0, y0, x1, y1]) => {
  // Trennachsen: Viereck gegen Rechteck
  const eck = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const achsen = [[1, 0], [0, 1], ...poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; return [q[1] - p[1], p[0] - q[0]]; })];
  return achsen.every(([ax, ay]) => {
    const l = Math.hypot(ax, ay);
    if (l < 1e-6) return true;
    const spanne = list => { const d = list.map(([a, y]) => (a * ax + y * ay) / l); return [Math.min(...d), Math.max(...d)]; };
    const [a0, a1] = spanne(poly);
    const [b0, b1] = spanne(eck);
    return a1 > b0 + 1e-3 && b1 > a0 + 1e-3;
  });
};
const waende = ({ flaechen, fenster }) => [[0, 2, 'vorn'], [2, 0, 'links'], [2, 0, 'rechts']].map(([a, tief, seite]) => {
  const drin = p => {
    if (wandAchse(p) !== a) return false;
    return seite === 'vorn' ? true : (p[0][0] < 0) === (seite === 'links');
  };
  return {
    seite, tief,
    balken: flaechen.filter(f => f.col === PAL.timber && f.punkte.length === 4 && drin(f.punkte)).map(f => f.punkte.map(p => [p[a], p[1]])),
    glas: fenster.filter(drin).map(p => [Math.min(p[0][a], p[1][a]), p[0][1], Math.max(p[0][a], p[1][a]), p[1][1]]),
  };
});
const fachwerkFehler = (blattEins) => {
  const fehler = [];
  for (const { seite, balken, glas } of waende(blattEins)) {
    for (const p of balken) {
      if (glas.some(g => schneidet(p, g))) fehler.push(`${seite}: Balken über einem Fenster bei ${p[0].map(z => z.toFixed(1))}`);
      // Enden: Mitte der beiden kurzen Kanten
      const kanten = p.map((q, i) => [q, p[(i + 1) % 4]]).sort((k, l) => Math.hypot(k[0][0] - k[1][0], k[0][1] - k[1][1]) - Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]));
      for (const [q, r] of kanten.slice(0, 2)) {
        const [x, y] = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
        if (!balken.some(o => o !== p && schneidet(o, [x - 0.12, y - 0.12, x + 0.12, y + 0.12]))) fehler.push(`${seite}: loses Ende bei ${x.toFixed(1)}/${y.toFixed(1)}`);
      }
    }
  }
  return fehler;
};
for (const lod of [0, 1]) {
  for (let w = 7; w <= 14; w++) {
    for (const h of [7, 9, 11, 14]) {
      const eins = bauen(haus('fach', w, h, PAL.chalk), lod);
      const f = fachwerkFehler(eins);
      pruefe(!f.length, `Fachwerk ${w} × ${h} m, lod ${lod}: ${f.slice(0, 3).join('; ')}`);
      pruefe(waende(eins).every(s => s.balken.length > 5 && s.glas.length), `Fachwerk ${w} × ${h} m, lod ${lod}: alle drei Seiten haben Balken und Fenster`);
    }
  }
}
// Gegenprobe: die alte Eckstrebe bis dx · 0,29 und der alte Giebelbalken
{
  const eins = bauen(haus('fach', 12, 11, PAL.chalk), 0);
  const [dx, dy, z] = [3, 11 / 3, eins.fenster[0][0][2]];
  const stab = (a, y0, c, y1) => ({ eimer: 'F', col: PAL.timber, idx: [], punkte: [[a - 0.1, y0, z], [a + 0.1, y0, z], [c + 0.1, y1, z], [c - 0.1, y1, z]] });
  const mit = s => fachwerkFehler({ ...eins, flaechen: [...eins.flaechen, s] });
  pruefe(mit(stab(5.87, dy + 0.34, 6 - dx * 0.29, 2 * dy - 0.3)).some(t => t.includes('Fenster')), 'Gegenprobe: die alte Eckstrebe fällt auf');
  pruefe(mit(stab(2.2, 11.7, 1.9, 13.2)).some(t => t.includes('loses Ende')), 'Gegenprobe: ein freier Giebelbalken fällt auf');
}
for (const art of ['fach', 'giebel', 'holz', 'stufen', 'speicher']) {
  for (const lod of [0, 1]) {
    const { flaechen } = bauen(haus(art, 10, 9, PAL.petrol), lod);
    // Eine Wandfläche vorn, die vom Boden bis zum First reicht
    const eins = flaechen.some(f => f.col === PAL.petrol && Math.min(...f.punkte.map(p => p[1])) < 0.01 && Math.max(...f.punkte.map(p => p[1])) > 9 + 10 * 0.5);
    pruefe(eins, `${art}, lod ${lod}: Wand und Giebel sind ein Stück`);
  }
}

// ---- 3. Schiffe ---------------------------------------------------------------------------------------------------------------
const spanne = (punkte, i) => [Math.min(...punkte.map(p => p[i])), Math.max(...punkte.map(p => p[i]))];
for (const h of [11, 13, 17]) {
  for (const lod of [0, 1]) {
    const { flaechen } = bauen(segel(h, PAL.red), lod);
    const wasser = flaechen.filter(f => f.eimer === 'W').flatMap(f => f.punkte);
    pruefe(wasser.length > 3, `Schiff ${h}, lod ${lod}: Wasser im Becken`);
    const pegel = wasser[0][1];
    // Der Rumpf ist die Fläche in Marineblau: Sie beginnt unter dem Wasser und hört darüber auf
    const rumpf = flaechen.filter(f => [PAL.brick, PAL.marine].includes(f.col)).flatMap(f => f.punkte).filter(p => p[1] < pegel + 0.4);
    pruefe(rumpf.length > 10 && spanne(rumpf, 1)[0] < pegel - 0.05, `Schiff ${h}, lod ${lod}: der Rumpf taucht ein`);
    for (const i of [0, 2]) {
      const [w0, w1] = spanne(wasser, i);
      const [r0, r1] = spanne(rumpf, i);
      pruefe(r0 - w0 > 0.7 && w1 - r1 > 0.7, `Schiff ${h}, lod ${lod}: rundum mindestens 70 cm Wasser (${(r0 - w0).toFixed(2)}, ${(w1 - r1).toFixed(2)})`);
    }
  }
}

// ---- 4. Wasserfälle -----------------------------------------------------------------------------------------------------------
for (const [art, w, h, kante] of [['staubbach', 28, 33, 0.85], ['kaskade', 24, 15, 0.7], ['stufen', 18, 9, 0.7], ['rheinfall', 36, 13, 0.4]]) {
  for (const lod of [0, 1]) {
    const { flaechen } = bauen(wasserfall(art, w, h), lod);
    const wasser = flaechen.filter(f => f.eimer === 'W');
    const orte = wasser.flatMap(f => f.punkte);
    const [unten, oben] = spanne(orte, 1);
    pruefe(oben > h * kante && unten < 0.6, `${art}, lod ${lod}: das Wasser läuft von ${oben.toFixed(1)} bis ${unten.toFixed(1)} m`);
    const [a, c, d, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const ecken = (f, i) => [a.fromArray(f.punkte[f.idx[i]]), c.fromArray(f.punkte[f.idx[i + 1]]), d.fromArray(f.punkte[f.idx[i + 2]])];
    const fels = [];
    for (const f of flaechen) {
      if (f.eimer !== 'F') continue;
      for (let i = 0; i < f.idx.length; i += 3) fels.push(new THREE.Triangle(...ecken(f, i).map(p => p.clone())));
    }
    let hinten = 0;
    let probe = 0;
    const ziel = new THREE.Vector3();
    for (const f of wasser) {
      if (!f.band) continue; // nur die Bänder über dem Fels, nicht Becken und Spritzer
      for (let i = 0; i < f.idx.length; i += 3) {
        ecken(f, i);
        n.crossVectors(c.clone().sub(a), d.clone().sub(a));
        if (n.length() < 1e-4) continue;
        pruefe(n.z > -1e-6 || n.y > 0, `${art}, lod ${lod}: Wasser schaut nach vorn (${a.toArray().map(z => z.toFixed(1))})`);
        // Verdeckt? Ein Strahl von der Mitte der Fläche zum Betrachter
        const mitte = a.clone().add(c).add(d).divideScalar(3);
        const strahl = new THREE.Ray(mitte.add(new THREE.Vector3(0, 0, 0.01)), new THREE.Vector3(0, 0.12, 1).normalize());
        probe++;
        if (fels.some(t => strahl.intersectTriangle(t.a, t.b, t.c, true, ziel))) hinten++;
      }
    }
    pruefe(probe > 3 && hinten / probe < 0.25, `${art}, lod ${lod}: höchstens Findlinge und Büsche vor dem Wasser (${hinten} von ${probe})`);
  }
}

// ---- 5. Felsen und Berge ------------------------------------------------------------------------------------------------------
// Umriss: der höchste Punkt je Streifen quer über das Stück, 0 links bis 1 rechts
const umriss = (flaechen, n = 40) => {
  const [x0, x1] = spanne(flaechen.flatMap(f => f.punkte), 0);
  return Array.from({ length: n }, (_, i) => {
    const x = x0 + (x1 - x0) * (i + 0.5) / n;
    let h = 0;
    for (const { punkte, idx } of flaechen) for (let k = 0; k < idx.length; k += 3) for (let e = 0; e < 3; e++) {
      const [a, c] = [punkte[idx[k + e]], punkte[idx[k + (e + 1) % 3]]];
      if ((a[0] - x) * (c[0] - x) <= 0 && a[0] !== c[0]) h = Math.max(h, a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0]));
    }
    return h;
  });
};
const teilVon = (h, a, e) => h.slice(Math.round(a * h.length), Math.round(e * h.length));
const [hoechste, tiefste] = [h => Math.max(...h), h => Math.min(...h)];
// so oft geht es im Umriss mehr als 30 cm hinauf und gleich wieder hinunter oder umgekehrt
const stufen = h => h.filter((y, i) => i && i < h.length - 1 && Math.min(Math.abs(y - h[i - 1]), Math.abs(h[i + 1] - y)) > 0.3 && (y - h[i - 1]) * (h[i + 1] - y) < 0).length;
const FELSEN = {
  // einzelne Pfeiler: Zwischen ihnen sieht man an zwei Stellen fast bis zum Boden durch, der zweite von links überragt alle
  externsteine: h => teilVon(h, 0.2, 0.8).filter((y, i, a) => y < 0.25 * hoechste(h) && !(a[i - 1] < 0.25 * hoechste(h))).length === 2 && hoechste(teilVon(h, 0.4, 0.6)) === hoechste(h),
  // links fällt die Wand fast senkrecht ab, oben auf der Kuppe steht die Ruine, rechts läuft der Hang lang aus
  hohentwiel: h => h[4] > 0.55 * hoechste(h) && h[35] < 0.45 * hoechste(h) && h.indexOf(hoechste(h)) < 20,
  // ein Tafelberg: über die halbe Breite fast gleich hoch
  monteKali: h => h.filter(y => y > 0.85 * hoechste(h)).length >= 20 && hoechste(h) < 18,
  // der Sattel: zwei fast gleiche Höhen, dazwischen gut ein Zehntel tiefer, aber keine Lücke, und der Berg ist viel breiter als hoch
  cerroSilla: h => {
    const [a, e] = [hoechste(teilVon(h, 0, 0.45)), hoechste(teilVon(h, 0.55, 1))];
    const tal = tiefste(h.slice(h.indexOf(a), h.lastIndexOf(e) + 1));
    return Math.min(a, e) > 0.88 * hoechste(h) && Math.min(a, e) - tal > 0.1 * hoechste(h) && tal > 0.5 * hoechste(h) && hoechste(h) < 20;
  },
  // links steigen die Häuser in Stufen an, in der Mitte der Kirchturm und dahinter höher die Burg, rechts bricht der Fels ab
  eze: h => stufen(h) >= 3 && hoechste(teilVon(h, 0.4, 0.5)) > 0.8 * hoechste(h) && hoechste(teilVon(h, 0.4, 0.5)) < 0.98 * hoechste(h) && tiefste(teilVon(h, 0.5, 0.6)) > 0.7 * hoechste(h) && hoechste(teilVon(h, 0.4, 0.7)) === hoechste(h) && h[2] < 0.4 * hoechste(h) && h[37] < 0.45 * hoechste(h),
  // eine geschlossene Wand über der ganzen Breite
  petra: h => tiefste(teilVon(h, 0.05, 0.95)) > 0.7 * hoechste(h),
  // Helgoland: links die Steilküste, rechts frei im Wasser der Pfeiler, höher als alles andere und oben nur noch halb so breit wie am Fuß
  langeAnna: h => {
    const [kueste, pfeiler] = [teilVon(h, 0, 0.5), teilVon(h, 0.64, 1)];
    const breit = y => pfeiler.filter(z => z > y * hoechste(h)).length;
    return hoechste(pfeiler) === hoechste(h) && hoechste(kueste) > 0.7 * hoechste(h) && tiefste(teilVon(h, 0.6, 0.7)) < 0.25 * hoechste(h) && breit(0.05) <= 14 && breit(0.93) <= 0.55 * breit(0.2);
  },
};
for (const lod of [0, 1]) {
  const formen = Object.fromEntries(Object.keys(FELSEN).map(k => [k, umriss(bauen(berge[k], lod).flaechen)]));
  for (const [k, passt] of Object.entries(FELSEN)) {
    pruefe(passt(formen[k]), `${k}, lod ${lod}: der Umriss passt nicht zum Vorbild (${formen[k].map(y => y.toFixed(0)).join(' ')})`);
    // Gegenprobe: Kein anderer Berg geht als dieser durch
    const auch = Object.keys(FELSEN).filter(q => q !== k && passt(formen[q]));
    pruefe(!auch.length, `${k}, lod ${lod}: auch ${auch.join(' und ')} gingen als dieser Berg durch`);
  }
  pruefe(!Object.values(FELSEN).some(passt => passt(umriss(bauen(berge.externsteine, lod).flaechen).map((_, i) => 24 * (1 - Math.abs(i - 19.5) / 20)))) , `lod ${lod}: ein glatter Kegel geht als Vorbild durch`);
  const saeulen = new Set(bauen(berge.petra, lod).flaechen.filter(f => f.col === STEIN.tufflicht && spanne(f.punkte, 1)[1] - spanne(f.punkte, 1)[0] > 5 && spanne(f.punkte, 0)[1] - spanne(f.punkte, 0)[0] < 2).map(f => ((spanne(f.punkte, 0)[0] + spanne(f.punkte, 0)[1]) / 2).toFixed(1)));
  pruefe(saeulen.size >= 6, `Petra, lod ${lod}: ${saeulen.size} Säulen, unten stehen sechs`);
  // Graz: Das Zifferblatt hängt über der Bergkuppe
  const graz = bauen(berge.schlossberg(grazerUhr), lod).flaechen;
  const berg = Math.max(...graz.filter(f => f.col === PAL.grass[1] || f.col === PAL.grass[2]).map(f => spanne(f.punkte, 1)[1]));
  pruefe(berg > 20 && Math.max(...graz.flatMap(f => f.punkte.map(p => p[1]))) > berg + 8, `Graz, lod ${lod}: Der Uhrturm steht nicht auf dem Berg (${berg.toFixed(1)} m)`);
  // und sein Dach ist höher als breit, darunter steht der Wehrgang mit seinen Erkern weit über den Schaft hinaus. Bis zum 31.12.2026
  // lag eine flache Pyramide auf einem schmalen Kranz
  const uhr = bauen(grazerUhr, lod).flaechen;
  const helm = uhr.filter(f => f.col === PAL.darkMetal).flatMap(f => f.punkte);
  const schaft = uhr.filter(f => f.col === PAL.chalk).flatMap(f => f.punkte);
  const gang = uhr.flatMap(f => f.punkte).filter(p => p[1] > 11.5 && p[1] < 15.5);
  const lang = (punkte, i) => spanne(punkte, i)[1] - spanne(punkte, i)[0];
  pruefe(lang(helm, 1) > lang(helm, 0), `Graz, lod ${lod}: Das Dach ist flach (${lang(helm, 1).toFixed(1)} m hoch, ${lang(helm, 0).toFixed(1)} m breit)`);
  pruefe(lang(gang, 0) > 1.5 * lang(schaft, 0), `Graz, lod ${lod}: Der Wehrgang ist nur ${lang(gang, 0).toFixed(1)} m breit, der Schaft ${lang(schaft, 0).toFixed(1)} m`);
  // Èze: Die gelbe Kirche steht oben auf dem Fels, ihr Turm überragt das Schiff. Vorher stand dort ein Uhrturm neben dem Berg
  const kirche = bauen(berge.eze, lod).flaechen.filter(f => f.col === mix(FASSADE.lehm, BLUMEN.gelb, 0.18)).flatMap(f => f.punkte);
  pruefe(kirche.length > 12 && spanne(kirche, 1)[0] > 5 && spanne(kirche, 1)[1] > spanne(kirche, 1)[0] + 6, `Èze, lod ${lod}: Auf dem Fels steht keine Kirche`);
  // Helgoland: Das Meer reicht über die ganze Breite, und der Fels liegt in dünnen, durchlaufenden Lagen
  const insel = bauen(berge.langeAnna, lod).flaechen;
  const meer = insel.filter(f => f.eimer === 'W').flatMap(f => f.punkte);
  pruefe(spanne(meer, 0)[1] - spanne(meer, 0)[0] > 40 && spanne(meer, 2)[1] - spanne(meer, 2)[0] > 14 && spanne(meer, 1)[1] < 1, `Helgoland, lod ${lod}: Die Lange Anna steht nicht im Meer`);
  // Regensburg: Unter jedem Bogen der Brücke, der über dem Fluss steht, ist Wasser
  const ufer = bauen(donauufer, lod).flaechen;
  const fluss = ufer.filter(f => f.eimer === 'W').flatMap(f => f.punkte);
  pruefe(spanne(fluss, 0)[1] - spanne(fluss, 0)[0] > 40 && spanne(fluss, 1)[1] < 1, `Regensburg, lod ${lod}: Die Brücke steht nicht am Fluss`);
}

// ---- 6. Burgberge, Halde und Ehrenmal --------------------------------------------------------------------------------------------
const gruenBis = flaechen => Math.max(...flaechen.filter(f => f.col === PAL.grass[1] || f.col === PAL.grass[2]).map(f => spanne(f.punkte, 1)[1]));
// Türme überragen den Berg um mehr als ein Drittel, an den Rändern läuft er aus, und dazwischen ist er wirklich ein Berg
const aufDemBerg = (h, berg) => berg > 7 && hoechste(h) > 1.35 * berg && h[0] < 0.5 * berg && h.at(-1) < 0.5 * berg && tiefste(teilVon(h, 0.2, 0.8)) > 0.7 * berg;
const BURGEN = {
  // links der Bergfried, rechts daneben niedrigere Bauten
  godesburg: (h, berg) => aufDemBerg(h, berg) && hoechste(teilVon(h, 0.2, 0.5)) === hoechste(h) && hoechste(teilVon(h, 0.55, 0.9)) < 0.8 * hoechste(h),
  sparrenburg: (h, berg) => aufDemBerg(h, berg) && hoechste(teilVon(h, 0.2, 0.5)) === hoechste(h) && hoechste(teilVon(h, 0.55, 0.9)) < 0.75 * hoechste(h),
  // die Spitze in der Mitte, nach beiden Seiten gleich steil hinab
  tetraederHalde: (h, berg) => aufDemBerg(h, berg) && [h.length / 2 - 1, h.length / 2].includes(h.indexOf(hoechste(h))) && Math.abs(h[14] - h[25]) < 1.5 && h[14] < hoechste(h) - 4,
};
for (const lod of [0, 1]) {
  for (const [k, passt] of Object.entries(BURGEN)) {
    const { flaechen } = bauen(burgen[k], lod);
    const [h, berg] = [umriss(flaechen), gruenBis(flaechen)];
    pruefe(passt(h, berg), `${k}, lod ${lod}: steht nicht wie das Vorbild auf dem Berg (${h.map(y => y.toFixed(0)).join(' ')}, Berg ${berg.toFixed(1)})`);
  }
  // Gegenprobe: der alte Turm zu ebener Erde
  const alt = umriss(bauen(turm('zinnen', 9, 30, STEIN.granit), lod).flaechen);
  pruefe(!Object.values(BURGEN).some(passt => passt(alt, 0)), `lod ${lod}: ein Turm ohne Berg geht als Burgberg durch`);
  // Laboe: oben schmal, unten weit ausschwingend, die Kante dazwischen hohl und nicht gerade. Der Schwung beginnt erst im unteren Viertel,
  // bis zum 31.12.2026 war der Turm auf elf Metern Höhe schon doppelt so breit wie oben (Foto in plan/ORTE.md)
  const ehren = h => {
    const breite = y => h.filter(z => z > y).length;
    const [oben, elf, mitte, unten] = [breite(28), breite(11), breite(7.5), breite(3.6)];
    return hoechste(h) > 36 && oben <= 6 && unten >= 2.5 * oben && mitte < (oben + unten) / 2 && mitte > oben && elf <= oben + 1;
  };
  const form = umriss(bauen(burgen.ehrenmal, lod).flaechen);
  pruefe(ehren(form), `Laboe, lod ${lod}: Der Turm schwingt unten nicht aus (${form.map(y => y.toFixed(0)).join(' ')})`);
  pruefe(!ehren(umriss(bauen(turm('flach', 9, 37, STEIN.granit), lod).flaechen)), `Laboe, lod ${lod}: ein gerader Schornstein geht als Ehrenmal durch`);
}
const kit = createCityKit(W);
for (const fern of [false, true]) {
  // Laboe: Auch die schrägen Flächen tragen Backsteine (Weichheit BACKSTEIN, curve.js). Ohne schwung blieben sie glatt
  const { position: ort, cwForm: art } = kit.landmarks.geo('platz-Laboe', fern).fixed.attributes;
  let [stein, alles] = [0, 0];
  for (let i = 0; i < ort.count; i += 3) {
    const y = [0, 1, 2].map(k => ort.getY(i + k));
    if (Math.max(...y) - Math.min(...y) < 1.2 || Math.min(...y) < 4 || Math.max(...y) > 16) continue;
    alles++;
    if ([0, 1, 2].every(k => weichheit(art.getX(i + k)) === BACKSTEIN)) stein++;
  }
  pruefe(alles > 15 && stein === alles, `Laboe, ${fern ? 'fern' : 'nah'}: nur ${stein} von ${alles} Wandflächen gemauert`);
  // Innsbruck: Das Dach über dem Erker ist gold (viel Rot und Grün, kaum Blau) und größer als ein Giebelchen
  const { position: P, color: C } = kit.landmarks.geo('goldenesDachl', fern).gloss.attributes;
  const [p, q, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let gold = 0;
  for (let i = 0; i < P.count; i += 3) {
    p.fromBufferAttribute(P, i);
    n.fromBufferAttribute(P, i + 1).sub(p).cross(q.fromBufferAttribute(P, i + 2).sub(p));
    if (n.y > 0.3 * n.length() && C.getZ(i) < 0.2 * C.getX(i) && C.getY(i) > 0.3 * C.getX(i)) gold += n.length() / 2;
  }
  pruefe(gold > 20, `Innsbruck, ${fern ? 'fern' : 'nah'}: nur ${gold.toFixed(1)} m² goldenes Dach`);
  // Der Erker steht links und rechts auf einem Pfeiler, und seine Wappen sind aus Stein. Bis zum 31.12.2026 hing er frei, die Wappen
  // waren rot, gelb und blau
  const { position: O, color: T } = kit.landmarks.geo('goldenesDachl', fern).fixed.attributes;
  const [fuss, bunt] = [[0, 0], [0]];
  for (let i = 0; i < O.count; i++) {
    const [x, y, z] = [O.getX(i), O.getY(i), O.getZ(i)];
    if (Math.abs(x) > 3.3 || z < -1.5) continue;
    if (y < 0.3 && Math.abs(x) > 2) fuss[x < 0 ? 0 : 1]++;
    const t = [T.getX(i), T.getY(i), T.getZ(i)];
    if (y > 5.5 && y < 6.6 && Math.max(...t) > 4 * Math.min(...t)) bunt[0]++;
  }
  if (process.env.ZEIGE) console.log('Innsbruck', fern, fuss, bunt);
  pruefe(fuss[0] && fuss[1], `Innsbruck, ${fern ? 'fern' : 'nah'}: Der Erker hängt in der Luft`);
  pruefe(!bunt[0], `Innsbruck, ${fern ? 'fern' : 'nah'}: ${bunt[0]} Ecken der Wappen sind bunt`);
}

// Stadion und Hang in Lissabon: Von der Straße aus steht dort keine kahle Wand. Gemessen wird in einem Raster von einem Meter, welcher
// Teil der Seite weiter als vier Meter vom nächsten Fenster, Tor oder Fahnentuch weg ist
function kahl(geo, [achse, zeichen], [a, e], hoch) {
  const quer = 2 - achse;
  const treffer = new Map();
  for (const eimer of ['fixed', 'gloss']) {
    const { position: P } = geo[eimer].attributes;
    for (let i = 0; i < P.count; i += 3) {
      const [u, y, t] = [quer, 1, achse].map(k => [0, 1, 2].map(j => P.array[(i + j) * 3 + k]));
      const flaeche = (u[1] - u[0]) * (y[2] - y[0]) - (u[2] - u[0]) * (y[1] - y[0]);
      if (Math.abs(flaeche) < 1e-6) continue;
      const steigt = (u[1] - u[0]) * (t[2] - t[0]) - (u[2] - u[0]) * (t[1] - t[0]); // Dächer zählen nicht als Wand
      const art = eimer === 'gloss' ? 'offen' : Math.abs(steigt) > 0.3 * Math.abs(flaeche) ? 'dach' : 'wand';
      for (let x = Math.max(a, Math.ceil(Math.min(...u))); x <= Math.min(e, Math.max(...u)); x++) for (let h = Math.max(1, Math.ceil(Math.min(...y))); h <= Math.min(hoch, Math.max(...y)); h++) {
        const p = ((x - u[0]) * (y[2] - y[0]) - (u[2] - u[0]) * (h - y[0])) / flaeche;
        const q = ((u[1] - u[0]) * (h - y[0]) - (x - u[0]) * (y[1] - y[0])) / flaeche;
        if (p < 0 || q < 0 || p + q > 1) continue;
        const vorn = zeichen * (t[0] + p * (t[1] - t[0]) + q * (t[2] - t[0]));
        if (!(treffer.get(`${x} ${h}`)?.[0] >= vorn)) treffer.set(`${x} ${h}`, [vorn, art]);
      }
    }
  }
  const nah = (x, h) => [...Array(81)].some((_, k) => {
    const [dx, dy] = [k % 9 - 4, Math.floor(k / 9) - 4];
    return dx * dx + dy * dy <= 16 && treffer.get(`${x + dx} ${h + dy}`)?.[1] === 'offen';
  });
  const orte = [...treffer].filter(([, [, art]]) => art !== 'dach').map(([k]) => k.split(' ').map(Number));
  return treffer.size > 0.7 * (e - a) * hoch ? orte.filter(([x, h]) => !nah(x, h)).length / orte.length : 1;
}
for (const fern of [false, true]) {
  const [stadion, hang] = ['stadion', 'tramHuegel'].map(k => kit.landmarks.geo(k, fern));
  for (const [wer, geo, seite, strecke, hoch] of [['Stadion zur Straße', stadion, [2, 1], [-38, 38], 21], ['Stadion an der Stirn', stadion, [0, -1], [-94, -46], 21], ['Lissabon, das Ende am Hang', hang, [0, -1], [-86, -22], 24]]) {
    const teil = kahl(geo, seite, strecke, hoch);
    if (process.env.ZEIGE) console.log(wer, fern, teil.toFixed(3), kahl(hang, [0, 1], [-86, -22], 24).toFixed(3));
    pruefe(teil < 0.25, `${wer}, ${fern ? 'fern' : 'nah'}: ${Math.round(teil * 100)} % sind kahle Wand`);
  }
  // Gegenprobe: das andere Ende des Hangs, das man von der Straße nie sieht, ist glatt geblieben
  pruefe(kahl(hang, [0, 1], [-86, -22], 24) > 0.6, `Lissabon, ${fern ? 'fern' : 'nah'}: Die glatte Mauer am fernen Ende geht als bebaut durch`);
}

// ---- 7. Bauten nach Fotos -----------------------------------------------------------------------------------------------------
// h: Umriss in 40 Streifen von links nach rechts, hier als Anteil der ganzen Höhe
const max = (h, a, e) => hoechste(teilVon(h, a, e));
const min = (h, a, e) => tiefste(teilVon(h, a, e));
const breite = (h, y) => h.filter(z => z > y).length; // so viele Streifen reichen über diese Höhe
const mitte = h => { const i = h.map((y, k) => [y, k]).filter(([y]) => y > 0.97).map(([, k]) => k); return (i[0] + i.at(-1) + 1) / 2 / h.length; };
const NACH_FOTO = {
  // in der Mitte der hohe Helm, links und rechts davon je ein Eckturm mit seinem Kegel, außen niedrige Häuser
  kreuztor: h => Math.abs(mitte(h) - 0.5) < 0.05 && max(h, 0.28, 0.36) > 0.6 && max(h, 0.28, 0.36) < 0.68 && max(h, 0.64, 0.72) > 0.6 && max(h, 0.64, 0.72) < 0.68 && max(h, 0, 0.25) < 0.4 && max(h, 0.75, 1) < 0.4 && breite(h, 0.8) <= 6,
  // der lange Saal, links darin der große Giebel, rechts der Turm
  dankwarderode: h => mitte(h) > 0.76 && mitte(h) < 0.88 && min(h, 0.05, 0.7) > 0.55 && breite(h, 0.75) <= 6 && max(h, 0, 0.7) < 0.75 && max(h, 0.92, 1) > 0.4 && min(h, 0.9, 1) < 0.6,
  // eine Welle ohne Spitze: in der Mitte am höchsten, rechts fällt sie über mehrere Schalen ab
  guggenheim: h => mitte(h) > 0.4 && mitte(h) < 0.6 && breite(h, 0.8) >= 10 && breite(h, 0.8) < 18 && max(h, 0.78, 0.82) < 0.85 && max(h, 0.86, 1) < 0.55 && max(h, 0, 0.12) > 0.55 && max(h, 0, 0.12) < 0.75 && min(h, 0.26, 0.8) > 0.6,
  // ein einzelner Turm, zweieinhalbmal so hoch wie alles daneben, oben der dünne Mast
  segelhochhaus: h => breite(h, 0.6) >= 8 && breite(h, 0.6) < 16 && breite(h, 0.9) <= 3 && max(h, 0, 0.2) < 0.25 && max(h, 0.75, 1) < 0.45 && min(h, 0.32, 0.5) > 0.7,
  // drei Anlauftürme, von links nach rechts immer niedriger
  sprungschanzen: h => max(h, 0.25, 0.36) === 1 && max(h, 0.5, 0.6) > 0.78 && max(h, 0.5, 0.6) < 0.92 && max(h, 0.7, 0.8) > 0.58 && max(h, 0.7, 0.8) < 0.78 && min(h, 0.36, 0.5) < 0.6 && min(h, 0.6, 0.7) < 0.55,
  // links der spitze Turm, dann das lange Dach mit dem Giebel des Querhauses und dem Dachreiter
  meldorferDom: h => mitte(h) < 0.2 && max(h, 0.5, 0.6) > 0.54 && max(h, 0.68, 0.76) > 0.7 && max(h, 0.68, 0.76) < 0.85 && min(h, 0.25, 0.95) > 0.33 && max(h, 0.25, 0.48) < 0.55 && breite(h, 0.8) <= 5,
  // zwei gleiche Türme, dazwischen der Giebel nicht einmal halb so hoch
  werlBasilika: h => max(h, 0.2, 0.36) > 0.92 && max(h, 0.64, 0.8) > 0.92 && max(h, 0.42, 0.58) < 0.5 && max(h, 0.42, 0.58) > 0.4 && breite(h, 0.8) <= 8,
  // steht allein: links frei, rechts mit Abstand ein niedriges Haus
  roterTurm: h => mitte(h) < 0.3 && breite(h, 0.7) >= 14 && breite(h, 0.7) <= 19 && max(h, 0.45, 0.52) < 0.05 && max(h, 0.55, 1) < 0.3 && breite(h, 0.9) <= 3,
  // ein langes, niedriges Schloss, rechts sein Turm, die Mitte nur wenig höher
  fasanerie: h => mitte(h) > 0.85 && max(h, 0, 0.8) < 0.55 && min(h, 0.18, 0.8) > 0.36 && max(h, 0.45, 0.55) > 0.44 && max(h, 0, 0.14) < 0.34,
  // der Block, aus seiner Mitte steigt der Uhrturm in Stufen auf, an den Ecken Kuppeln
  royalLiver: h => mitte(h) > 0.56 && mitte(h) < 0.7 && breite(h, 0.43) >= 24 && breite(h, 0.43) <= 30 && breite(h, 0.6) >= 7 && breite(h, 0.6) <= 12 && max(h, 0, 0.25) < 0.4,
  // drei Spitzen nebeneinander, die mittlere überragt die beiden anderen
  wendalinus: h => Math.abs(mitte(h) - 0.5) < 0.05 && max(h, 0.3, 0.42) > 0.76 && max(h, 0.3, 0.42) < 0.9 && max(h, 0.58, 0.7) > 0.76 && max(h, 0.58, 0.7) < 0.9 && min(h, 0.32, 0.68) > 0.45 && min(h, 0.36, 0.42) < 0.72 && max(h, 0, 0.2) > 0.2 && max(h, 0, 0.2) < 0.35,
  // ein einzelner runder Bau mit flacher Haube und kleiner Laterne, ringsum nur Wiese (der dicke Kopf auf dem Schaft: siehe unten)
  wasserturmMittweida: h => Math.abs(mitte(h) - 0.5) < 0.05 && breite(h, 0.75) >= 20 && breite(h, 0.75) <= 26 && breite(h, 0.9) <= 6 && max(h, 0, 0.15) < 0.12,
  // links die riesige Halle, rechts der Turm
  marienkircheOder: h => mitte(h) > 0.8 && h[39] > 0.7 && breite(h, 0.6) >= 16 && min(h, 0.25, 0.65) > 0.62 && max(h, 0, 0.6) < 0.7 && breite(h, 0.74) <= 10 && min(h, 0.7, 0.78) < 0.45,
  // eine gerade Kante über die ganze Breite
  blockProra: h => tiefste(h) > 0.99,
  // ein dünner Turm steht allein im Wasser, daneben nur der niedrige Steg
  pegelturm: h => mitte(h) > 0.65 && mitte(h) < 0.73 && breite(h, 0.5) >= 4 && breite(h, 0.5) <= 7 && max(h, 0, 0.6) < 0.15 && max(h, 0.78, 1) < 0.1,
  // ein langer First, nur das Türmchen am Querhaus und ein Schornstein ragen darüber
  jagdschloss: h => min(h, 0, 1) > 0.86 && min(h, 0, 1) < 0.95 && max(h, 0.32, 0.4) > 0.93 && max(h, 0.4, 0.6) < 0.94 && breite(h, 0.97) <= 3,
  // flach und gestuft: die Mitte ist gleichmäßig höher als die beiden Flügel
  gerichtBrenham: h => min(h, 0.28, 0.72) > 0.98 && max(h, 0, 0.22) < 0.85 && min(h, 0, 0.22) > 0.72 && max(h, 0.78, 1) < 0.85 && min(h, 0.78, 1) > 0.72,
  // eine liegende halbe Röhre: in der Mitte gleich hoch, an beiden Enden rund bis zum Boden
  luftschiffhalle: h => h[0] < 0.4 && h[39] < 0.4 && min(h, 0.22, 0.78) > 0.94 && h[4] > h[2] && h[2] > h[0] + 0.2 && h[35] > h[37] && h[37] > h[39] + 0.2,
  // links nur das Tor, in der Mitte die Flachdächer, rechts der geschwungene Giebel; nirgends eine Spitze
  stockyards: h => max(h, 0, 0.3) < 0.5 && min(h, 0.34, 0.6) > 0.65 && min(h, 0.68, 0.98) > 0.48 && max(h, 0.72, 0.85) > 0.65 && max(h, 0.85, 1) < 0.66,
  // links der lange Nachbar, in der Mitte der Dachreiter über dem Giebel, dann eine Lücke und rechts ein kleiner Giebel
  rathausSchriesheim: h => Math.abs(mitte(h) - 0.475) < 0.05 && breite(h, 0.7) <= 5 && min(h, 0.68, 0.74) < 0.05 && max(h, 0.76, 1) > 0.44 && max(h, 0.76, 1) < 0.56 && min(h, 0, 0.25) > 0.45,
  // der breite Turm mit seinem geraden First, rechts daran der Giebel, außen nur die Stadtmauer
  wirtshausLahn: h => breite(h, 0.85) >= 15 && breite(h, 0.85) <= 20 && min(h, 0.3, 0.6) > 0.85 && max(h, 0, 0.25) < 0.3 && max(h, 0.82, 1) < 0.3 && max(h, 0.68, 0.74) > 0.85,
  // links der Turm mit seinem Helm, das Dach des Chors halb so hoch und bis zum runden Ende gerade
  stiftskirche: h => mitte(h) < 0.2 && breite(h, 0.7) <= 7 && min(h, 0.3, 0.8) > 0.44 && max(h, 0.3, 0.8) < 0.52 && h[39] < 0.32 && h[36] > h[39],
  // rechts der einzelne Turm, links daneben die Giebelwand der Kirche, nicht halb so hoch
  stadtkircheLoerrach: h => mitte(h) > 0.75 && mitte(h) < 0.86 && breite(h, 0.7) >= 14 && breite(h, 0.7) <= 18 && max(h, 0, 0.58) < 0.5 && h[13] > h[6] && h[6] > h[0] && h[13] > h[22] && breite(h, 0.9) <= 7,
  // der Turm mit seiner Kuppel, links und rechts daran die niedrigen Flügel, der linke länger; daneben nur Wasser
  vineta: h => mitte(h) > 0.55 && mitte(h) < 0.65 && breite(h, 0.95) <= 4 && breite(h, 0.6) >= 6 && breite(h, 0.6) <= 10 && min(h, 0.34, 0.8) > 0.26 && max(h, 0.32, 0.44) < 0.36 && max(h, 0.8, 0.84) < 0.36 && max(h, 0, 0.26) < 0.12 && max(h, 0.92, 1) < 0.08,
  // zwei Kirchen mit einer Lücke dazwischen: links der kleinere Turm, rechts der höhere
  kirchenBurghaun: h => mitte(h) > 0.66 && mitte(h) < 0.74 && max(h, 0.2, 0.34) > 0.66 && max(h, 0.2, 0.34) < 0.82 && min(h, 0.58, 0.66) < 0.05 && max(h, 0.36, 0.56) < 0.4 && min(h, 0.72, 1) > 0.36,
  // zwei gleiche Glockentürme, dazwischen die Kuppel fast so hoch
  pfarrkircheMellieha: h => max(h, 0.18, 0.28) > 0.96 && max(h, 0.74, 0.82) > 0.96 && max(h, 0.46, 0.54) > 0.76 && max(h, 0.46, 0.54) < 0.9 && min(h, 0.3, 0.7) > 0.5 && max(h, 0, 0.09) < 0.36,
  // das lange, niedrige Gutshaus, rechts der viereckige Turm mehr als doppelt so hoch
  gutBroellin: h => breite(h, 0.9) >= 6 && breite(h, 0.9) <= 8 && min(h, 0.78, 0.92) > 0.9 && max(h, 0, 0.74) < 0.5 && max(h, 0.95, 1) < 0.2,
  // rechts die Mühle mit ihrem Giebel, links nur die Rinne auf ihren Pfosten
  rasmusKvarn: h => mitte(h) > 0.62 && mitte(h) < 0.76 && max(h, 0.02, 0.33) < 0.42 && min(h, 0.02, 0.33) > 0.3 && breite(h, 0.9) <= 14 && h[39] > 0.1 && h[39] < 0.5,
  // die lange Wand aus Reisig, oben gerade, rechts nur wenig höher das neue Haus mit dem flachen Dach
  gradierwerkSassendorf: h => min(h, 0, 0.82) > 0.87 && max(h, 0, 0.82) < 0.93 && min(h, 0.88, 1) > 0.97,
  // die niedrige Wand, rechts das hohe Haus am Kopfende mit seinem Dachreiter
  gradierwerkOrb: h => max(h, 0, 0.7) < 0.68 && min(h, 0, 0.7) > 0.58 && min(h, 0.78, 1) > 0.86 && mitte(h) > 0.93 && breite(h, 0.95) <= 2,
  // ein breiter Turm steht allein, der Helm sitzt rechts der Mitte auf der Kante; rechts nur die niedrige Mauer
  rosenkrantzturm: h => mitte(h) > 0.58 && mitte(h) < 0.68 && breite(h, 0.8) >= 11 && breite(h, 0.8) <= 14 && breite(h, 0.95) <= 2 && max(h, 0.76, 1) < 0.27 && max(h, 0, 0.35) < 0.46,
  // links der Giebel zur Straße, rechts daran in zwei Stufen die langen Dächer
  philippReisHaus: h => mitte(h) > 0.26 && mitte(h) < 0.36 && min(h, 0.45, 0.8) > 0.92 && max(h, 0.45, 0.8) < 0.96 && min(h, 0.86, 1) > 0.87 && max(h, 0.86, 1) < 0.92 && min(h, 0.18, 0.22) < 0.56,
  // links fällt das Dach als Walm ab, rechts sitzt der runde Dachreiter
  kircheDennhausen: h => h[0] < 0.45 && h[5] > h[2] && h[2] > h[0] && min(h, 0.32, 0.72) > 0.66 && max(h, 0.32, 0.72) < 0.72 && mitte(h) > 0.84 && min(h, 0.82, 0.96) > 0.9,
  // zwei breite Giebel nebeneinander, dazwischen freier Himmel
  tabakscheunen: h => mitte(h) > 0.22 && mitte(h) < 0.33 && min(h, 0.45, 0.54) < 0.05 && max(h, 0.78, 0.88) > 0.88 && max(h, 0.78, 0.88) < 0.97 && min(h, 0.12, 0.4) > 0.65,
  // links das Fachwerkhaus, dann eine Lücke, rechts zwei Türme mit steilen Helmen, der linke fast so hoch wie der rechte
  elisabethkirche: h => max(h, 0.45, 0.62) > 0.94 && max(h, 0.45, 0.62) < 0.99 && max(h, 0.84, 0.92) === 1 && breite(h, 0.9) <= 5 && min(h, 0.6, 0.78) > 0.5 && min(h, 0.33, 0.44) < 0.05 && max(h, 0, 0.3) < 0.4,
  // breit und niedrig: in der Mitte der Säulensaal mit seinem Walmdach, links und rechts gleiche Flügel
  kurhausBaden: h => Math.abs(mitte(h) - 0.5) < 0.05 && breite(h, 0.97) >= 9 && breite(h, 0.97) <= 14 && max(h, 0, 0.18) < 0.66 && min(h, 0, 0.18) > 0.45 && max(h, 0.82, 1) < 0.66 && min(h, 0.82, 1) > 0.45,
  // das lange Haus, dahinter der schlanke Turm mehr als doppelt so hoch
  rathausKiel: h => mitte(h) > 0.66 && mitte(h) < 0.74 && breite(h, 0.6) >= 6 && breite(h, 0.6) <= 8 && max(h, 0, 0.58) < 0.48 && min(h, 0.25, 0.5) > 0.38 && max(h, 0.82, 1) < 0.36 && min(h, 0.82, 1) > 0.24,
  // steht allein auf seiner Insel: oben Zinnen statt eines Helms, links der schmale Treppenturm, der noch höher reicht
  maeuseturm: h => max(h, 0, 0.36) < 0.14 && max(h, 0.68, 1) < 0.14 && breite(h, 0.7) >= 9 && breite(h, 0.7) <= 12 && min(h, 0.51, 0.55) < 0.82 && min(h, 0.38, 0.46) > 0.9,
  // über den Häusern der Turm mit vier runden Ecktürmen: breit bis unter die Spitzen, das Dach dazwischen fast so hoch
  schlossThun: h => breite(h, 0.8) >= 12 && breite(h, 0.8) <= 15 && mitte(h) > 0.4 && mitte(h) < 0.58 && min(h, 0.32, 0.6) > 0.8 && max(h, 0, 0.25) < 0.45 && max(h, 0.66, 0.9) > 0.54 && max(h, 0.66, 0.9) < 0.64,
  // ein langer First mit zwei Schornsteinen, links fällt er als Walm ab, rechts schließt nach einer Kerbe das nächste Haus an
  goethehaus: h => h[0] < 0.72 && h[4] > h[1] && h[1] > h[0] && min(h, 0.12, 0.65) > 0.9 && min(h, 0.68, 0.73) < 0.72 && min(h, 0.76, 1) > 0.9,
  // zwei schräge Beine laufen unter der breiten Bühne zusammen, unten das flache Museum
  bergbaumuseum: h => Math.abs(mitte(h) - 0.5) < 0.05 && breite(h, 0.95) >= 12 && breite(h, 0.95) <= 16 && max(h, 0, 0.14) < 0.26 && max(h, 0.86, 1) < 0.26 && h[12] < 0.7 && h[12] > h[10] && h[10] > h[8] && h[8] > h[6],
  // vier Beine steigen gerade auf, oben sitzen die Kugeln auf einer dünnen Stange
  kugelbake: h => Math.abs(mitte(h) - 0.49) < 0.05 && breite(h, 0.9) <= 3 && breite(h, 0.7) >= 5 && breite(h, 0.7) <= 9 && h[9] > h[8] && h[11] > h[9] && h[28] < h[26] && h[30] < h[28] && max(h, 0, 0.15) < 0.06 && max(h, 0.92, 1) < 0.06,
  // links die beiden Zwiebeltürme, kaum höher als das lange Dach, das rechts als Walm abfällt
  marktkircheClausthal: h => mitte(h) < 0.23 && min(h, 0.26, 0.84) > 0.69 && max(h, 0.26, 0.84) < 0.81 && h[39] < 0.45 && h[37] > h[38] && h[38] > h[39] && breite(h, 0.9) <= 4,
  // in der Mitte der geschwungene Giebel, rechts dahinter der Turm mit der Zwiebel, außen niedrige Flügel
  marienmuenster: h => mitte(h) > 0.66 && mitte(h) < 0.75 && breite(h, 0.75) >= 5 && breite(h, 0.75) <= 7 && max(h, 0.35, 0.6) > 0.68 && max(h, 0.35, 0.6) < 0.75 && max(h, 0, 0.2) < 0.28 && max(h, 0.82, 1) < 0.3,
  // ein steiles Dach, aus seiner Mitte wächst der spitze Dachreiter, links der etwas niedrigere Chor
  ursulaAuerswalde: h => mitte(h) > 0.45 && mitte(h) < 0.54 && breite(h, 0.6) <= 6 && min(h, 0.4, 0.9) > 0.52 && max(h, 0.6, 0.9) < 0.58 && min(h, 0.13, 0.37) > 0.44 && max(h, 0.15, 0.37) < 0.5 && max(h, 0.91, 1) < 0.15,
  // der Helm auf dem Turm über dem langen Dach, links davor das kleine Haus, rechts fällt der Hügel ab
  bergkircheBuesingen: h => mitte(h) > 0.5 && mitte(h) < 0.59 && min(h, 0.24, 0.74) > 0.49 && breite(h, 0.6) <= 10 && breite(h, 0.6) >= 7 && max(h, 0.06, 0.18) > 0.25 && max(h, 0, 0.18) < 0.33 && max(h, 0.77, 1) < 0.18 && h[39] < 0.06,
  // der Torturm mit geradem First zwischen Scheune und Ringmauer, beide gut halb so hoch
  wasserburgVilbel: h => breite(h, 0.9) >= 8 && breite(h, 0.9) <= 11 && min(h, 0.29, 0.5) > 0.9 && min(h, 0, 0.27) > 0.55 && max(h, 0, 0.27) < 0.62 && min(h, 0.54, 0.94) > 0.48 && max(h, 0.54, 0.94) < 0.67,
  // links der dicke runde Stumpf mit der Fahnenstange, rechts daneben steht die gezackte Wand des Wohnturms
  burgHayn: h => breite(h, 0.95) <= 2 && mitte(h) < 0.3 && min(h, 0.06, 0.24) > 0.58 && max(h, 0.05, 0.24) < 0.73 && max(h, 0.55, 0.65) > 0.85 && max(h, 0.55, 0.65) < 0.97 && h[19] < 0.45 && max(h, 0.75, 1) < 0.53,
  // der breite Turm mit flachem Helm, links ein niedriges Haus, rechts nach einer Lücke das hohe Nebenhaus
  zentturm: h => Math.abs(mitte(h) - 0.5) < 0.04 && breite(h, 0.85) >= 13 && breite(h, 0.85) <= 15 && max(h, 0, 0.3) < 0.53 && min(h, 0, 0.3) > 0.47 && min(h, 0.69, 0.74) < 0.53 && min(h, 0.77, 1) > 0.7 && max(h, 0.77, 1) < 0.76,
  // ein dicker runder Turm mit großem Kegel, links und rechts nur Wohnhäuser
  alterTurm: h => Math.abs(mitte(h) - 0.5) < 0.05 && h[12] < h[14] && h[14] < h[16] && h[16] < h[18] && h[21] > h[23] && h[23] > h[25] && breite(h, 0.68) >= 18 && breite(h, 0.68) <= 20 && max(h, 0.76, 1) < 0.6 && min(h, 0.76, 1) > 0.5,
  // drei hohe Dächer, in der Mitte und links und rechts vom Hof, dazwischen viele Schornsteine
  schlossArolsen: h => Math.abs(mitte(h) - 0.5) < 0.05 && h.every((y, i) => Math.abs(y - h[39 - i]) < 0.03) && min(h, 0.03, 0.97) > 0.58 && max(h, 0.15, 0.25) > 0.85 && h[11] < 0.66 && stufen(h.map(y => 17 * y)) >= 6,
  // links das lange, niedrige Dach, rechts der breite Giebel, der unten steil und oben flacher ist
  badehausSalzig: h => mitte(h) > 0.74 && mitte(h) < 0.84 && min(h, 0.13, 0.6) > 0.79 && max(h, 0.13, 0.6) < 0.88 && h[28] > h[27] && h[30] > h[28] && h[35] < h[33] && h[39] < 0.55 && h[0] < 0.5,
  // das Haus mit seinem Walmdach, am rechten Ende der schlanke Turm, fast doppelt so hoch
  rathausBuehl: h => min(h, 0.82, 0.98) > 0.9 && max(h, 0, 0.7) < 0.6 && h[10] > h[6] && h[6] > h[2] && breite(h, 0.8) >= 8 && breite(h, 0.8) <= 11,
  // ein langes Dach, in der Mitte der Giebel, drei Schornsteine
  mairieBurnhaupt: h => min(h, 0.05, 0.95) > 0.8 && h[0] < 0.7 && h[39] < 0.7 && Math.abs(h[19] - 0.95) < 0.02 && h[16] < 0.92 && h[23] < 0.92 && breite(h, 0.97) <= 3,
  // vier Türme mit Zinnen in gleicher Höhe, dazwischen zwei lange Dächer und der niedrige Eingang
  vichyCatalan: h => h.every((y, i) => Math.abs(y - h[39 - i]) < 0.04) && max(h, 0, 0.12) > 0.97 && max(h, 0.34, 0.47) > 0.94 && max(h, 0.15, 0.33) < 0.68 && min(h, 0.15, 0.33) > 0.6 && max(h, 0.48, 0.52) < 0.75,
  // der runde Turm in der Mitte, auf jeder Seite ein Paar Achtecke, drei Viertel so hoch; dazwischen ist Luft
  renaissanceCenter: h => Math.abs(mitte(h) - 0.5) < 0.05 && breite(h, 0.9) >= 8 && breite(h, 0.9) <= 10 && max(h, 0.1, 0.33) > 0.72 && max(h, 0.1, 0.33) < 0.78 && max(h, 0.67, 0.9) > 0.72 && max(h, 0.67, 0.9) < 0.78 && h[13] < 0.1 && h[26] < 0.1 && max(h, 0, 0.09) < 0.1,
  // oben auf dem Hügel die Kathedrale mit ihren beiden ungleichen Türmen, links der Palast, rechts der lange Flügel
  pontVieuxBeziers: h => mitte(h) > 0.66 && mitte(h) < 0.75 && max(h, 0.34, 0.42) > 0.94 && max(h, 0.34, 0.42) < 0.99 && min(h, 0.13, 0.7) > 0.6 && max(h, 0.43, 0.6) < 0.9 && max(h, 0.76, 1) < 0.63 && max(h, 0, 0.1) < 0.3,
  // ein Schiff: links der Mitte der hohe Mast, am Rand nur die Kaimauer und Dalben
  seenotkreuzerBuesum: h => mitte(h) > 0.33 && mitte(h) < 0.44 && h[0] < 0.18 && h[39] < 0.18 && h[4] < 0.18 && h[33] < 0.24 && max(h, 0.9, 0.96) > 0.33 && max(h, 0.9, 0.96) < 0.38 && h[20] > h[24] && breite(h, 0.97) <= 3,
  // vier Giebel nebeneinander, der zweite von rechts trägt den spitzen Dachreiter
  marktBorken: h => mitte(h) > 0.48 && mitte(h) < 0.54 && breite(h, 0.9) <= 4 && max(h, 0, 0.18) > 0.78 && max(h, 0, 0.18) < 0.85 && min(h, 0.25, 0.3) < 0.52 && max(h, 0.3, 0.38) < 0.68 && min(h, 0.56, 0.7) > 0.77 && h[39] < 0.35,
  // links das breite Dach, in der Mitte das Rathaus zwischen seinen Staffelgiebeln, rechts zwei Giebel
  bachzeileDettelbach: h => max(h, 0.5, 0.56) > 0.99 && min(h, 0.05, 0.22) > 0.88 && min(h, 0.44, 0.64) > 0.9 && h[16] < 0.72 && h[26] < 0.5 && max(h, 0.75, 0.83) > 0.84 && max(h, 0.75, 0.83) < 0.9 && h[34] < 0.68 && max(h, 0.9, 0.96) > 0.76,
  // der schlanke, hohe Turm genau in der Mitte, links und rechts davon fällt das Zeltdach des Schiffs ab
  nikolaikircheSiegen: h => Math.abs(mitte(h) - 0.5) < 0.03 && breite(h, 0.97) <= 4 && breite(h, 0.6) >= 10 && breite(h, 0.6) <= 13 && max(h, 0.15, 0.33) > 0.38 && max(h, 0.15, 0.33) < 0.48 && max(h, 0, 0.1) < 0.05,
  // links der Turm mit seiner Nadel, rechts das lange, gerade Dach und darauf weit rechts der kleine Dachreiter
  stGallusFloersheim: h => mitte(h) > 0.14 && mitte(h) < 0.24 && breite(h, 0.85) <= 3 && min(h, 0.32, 0.98) > 0.5 && max(h, 0.32, 0.68) < 0.57 && max(h, 0.7, 0.8) > 0.66 && max(h, 0.7, 0.8) < 0.74,
  // links das niedrige Dach, dann der Turm mit seinem Giebel, nach einer Lücke das Schloss unter dem Mansarddach
  alteKircheRomanshorn: h => mitte(h) > 0.42 && mitte(h) < 0.5 && min(h, 0, 0.35) > 0.45 && max(h, 0, 0.35) < 0.55 && min(h, 0.57, 0.66) < 0.1 && min(h, 0.68, 1) > 0.5 && max(h, 0.68, 1) < 0.78,
  // links das spitze Zeltdach, in der Mitte das lange Schiff, rechts das Türmchen mit der geschweiften Haube über dem Querhaus
  liobakirchePetersberg: h => mitte(h) > 0.69 && mitte(h) < 0.76 && max(h, 0.1, 0.22) > 0.84 && max(h, 0.1, 0.22) < 0.92 && min(h, 0.27, 0.68) > 0.63 && max(h, 0.27, 0.68) < 0.7 && max(h, 0, 0.05) < 0.1 && h[39] < 0.1,
  // links der schlanke Doppelturm (beide hintereinander), dann ein langes Dach, am rechten Ende ragt der geschweifte Giebel darüber
  schoenenbergkirche: h => mitte(h) > 0.08 && mitte(h) < 0.14 && breite(h, 0.85) >= 4 && breite(h, 0.85) <= 6 && min(h, 0.18, 0.9) > 0.52 && max(h, 0.2, 0.88) < 0.57 && max(h, 0.88, 0.93) > 0.6 && max(h, 0.95, 1) < 0.2,
  // links der gewaltige Turm, oben flach mit einem kleinen Dach, dann das lange Schiff, in seiner Mitte das höhere Querhaus, rechts der Chor
  eusebiuskerk: h => mitte(h) > 0.08 && mitte(h) < 0.15 && breite(h, 0.89) >= 7 && breite(h, 0.89) <= 8 && min(h, 0.24, 0.82) > 0.38 && max(h, 0.48, 0.55) > 0.46 && max(h, 0.48, 0.55) < 0.53 && max(h, 0.24, 0.46) < 0.44 && max(h, 0.57, 0.9) < 0.44 && h[37] < 0.3,
  // in der Mitte der breite, oben gerade Rahmen auf gespreizten Beinen, links und rechts davon flache Hallen
  doppelbockZollverein: h => Math.abs(mitte(h) - 0.51) < 0.04 && breite(h, 0.95) >= 17 && breite(h, 0.95) <= 21 && breite(h, 0.5) <= 22 && breite(h, 0.3) >= 22 && breite(h, 0.3) <= 27 && max(h, 0, 0.06) < 0.2 && max(h, 0.84, 1) < 0.25,
  // der große runde Ring auf dem niedrigen Kiosk, links und rechts je ein Nadelbaum
  donutInglewood: h => Math.abs(mitte(h) - 0.53) < 0.03 && breite(h, 0.9) >= 8 && breite(h, 0.9) <= 11 && breite(h, 0.75) <= 18 && max(h, 0.05, 0.14) > 0.6 && max(h, 0.05, 0.14) < 0.8 && max(h, 0.84, 0.92) < 0.6 && min(h, 0.15, 0.3) < 0.25,
  // die Kante steigt von links schräg bis zum Dach, rechts steht der Mast, danach nur noch das flache Stadion
  seiletMolde: h => mitte(h) > 0.66 && mitte(h) < 0.71 && breite(h, 0.95) <= 2 && breite(h, 0.75) >= 9 && breite(h, 0.75) <= 12 && [12, 13, 14, 15, 16, 17].every(i => h[i] - h[i - 1] > 0.05 && h[i] - h[i - 1] < 0.1) && max(h, 0.73, 1) < 0.26 && max(h, 0, 0.2) < 0.22,
  // links der große Kreis, in der Mitte die Spitze der Auffahrt, dann die zweite, breite Kuppe der Bahn
  pierSantaMonica: h => mitte(h) > 0.24 && mitte(h) < 0.33 && breite(h, 0.95) >= 9 && breite(h, 0.95) <= 13 && max(h, 0.6, 0.66) > 0.78 && max(h, 0.6, 0.66) < 0.9 && min(h, 0.7, 0.77) < 0.64 && max(h, 0.8, 0.95) > 0.68 && max(h, 0.8, 0.95) < 0.76,
  // links die Ringmauer, rechts der breite Turm mit seinen vier Türmchen
  burgEltville: h => mitte(h) > 0.68 && mitte(h) < 0.77 && breite(h, 0.8) >= 15 && breite(h, 0.8) <= 18 && breite(h, 0.97) <= 3 && min(h, 0, 0.48) > 0.35 && max(h, 0, 0.48) < 0.45 && max(h, 0.91, 1) < 0.1,
  // links das lange Dach der Scheune, dann die niedrige Hofmauer, rechts das hohe Haus mit gewalmtem Dach
  wasserburgRueckingen: h => mitte(h) > 0.72 && mitte(h) < 0.84 && min(h, 0, 0.48) > 0.6 && max(h, 0, 0.48) < 0.72 && min(h, 0.5, 0.57) < 0.42 && min(h, 0.7, 0.8) > 0.88 && h[35] - h[38] > 0.1,
  // links das Haus mit dem Walmdach, daneben der spitze Turm, rechts das lange Schiff
  kircheFraenkischCrumbach: h => mitte(h) > 0.3 && mitte(h) < 0.37 && breite(h, 0.85) <= 3 && max(h, 0, 0.25) > 0.6 && max(h, 0, 0.25) < 0.68 && h[0] < 0.5 && min(h, 0.43, 0.9) > 0.5 && max(h, 0.43, 0.9) < 0.6,
  // zwei gleiche Giebel außen, dazwischen ein niedrigerer Bau mit rundem Aufsatz
  gerichtFredericksburg: h => max(h, 0, 0.2) > 0.97 && max(h, 0.8, 1) > 0.97 && max(h, 0.35, 0.65) < 0.9 && min(h, 0.28, 0.72) > 0.74 && max(h, 0.46, 0.54) - h[14] > 0.02 && h[0] < 0.84 && h[39] < 0.84,
  // links der Uhrturm, dahinter über dem langen flachen Haus der Zeppelin mit dem Leitwerk links
  hafenbahnhofFriedrichshafen: h => mitte(h) > 0.33 && mitte(h) < 0.42 && max(h, 0, 0.16) > 0.74 && max(h, 0, 0.16) < 0.86 && max(h, 0.19, 0.3) < 0.5 && breite(h, 0.84) >= 20 && breite(h, 0.84) <= 24 && max(h, 0.91, 1) < 0.5,
  // der Zwiebelturm ragt links hinter dem langen Dach hervor, außen steht nur die Mauer
  stBurkardGeiselwind: h => mitte(h) > 0.22 && mitte(h) < 0.3 && breite(h, 0.8) <= 3 && min(h, 0.1, 0.85) > 0.5 && max(h, 0.36, 0.87) < 0.6 && h[0] < 0.15 && h[39] < 0.15,
  // ein einziger breiter Giebel, rechts der Kamin
  rathausGmund: h => max(h, 0.42, 0.52) > 0.98 && breite(h, 0.5) >= 30 && breite(h, 0.8) >= 12 && breite(h, 0.8) <= 17 && h[10] - h[4] > 0.14 && h[24] - h[30] > 0.25 && max(h, 0.6, 0.68) > 0.9 && max(h, 0, 0.04) < 0.12,
  // der schlanke Turm in der Mitte, links das runde Dach der Halle, rechts das geschwungene Dach
  rathausturmHagen: h => mitte(h) > 0.45 && mitte(h) < 0.55 && breite(h, 0.9) >= 6 && breite(h, 0.9) <= 8 && breite(h, 0.5) >= 8 && breite(h, 0.5) <= 10 && max(h, 0, 0.38) < 0.4 && max(h, 0.64, 1) < 0.38 && min(h, 0.64, 1) > 0.27,
  // links die niedrige Werkstatt, eine Lücke, das Schiff und rechts der sehr spitze Helm zwischen zwei Ecktürmchen
  kircheHaunetal: h => mitte(h) > 0.81 && mitte(h) < 0.89 && breite(h, 0.8) <= 3 && breite(h, 0.65) >= 4 && breite(h, 0.65) <= 7 && max(h, 0, 0.33) < 0.4 && min(h, 0.34, 0.41) < 0.1 && min(h, 0.43, 0.75) > 0.4 && max(h, 0.43, 0.75) < 0.5,
  // drei Stufen: Chor, Schiff und der breite Turm mit seinem Satteldach
  kircheHaverslev: h => mitte(h) > 0.7 && mitte(h) < 0.82 && breite(h, 0.95) >= 10 && breite(h, 0.95) <= 12 && max(h, 0, 0.21) > 0.38 && max(h, 0, 0.21) < 0.48 && max(h, 0.25, 0.6) > 0.5 && max(h, 0.25, 0.6) < 0.58 && max(h, 0.93, 1) < 0.3,
  // links die Vorhalle, in der Mitte das gewalmte Dach, rechts der Turm mit seinem spitzen Helm
  kircheHemmoor: h => mitte(h) > 0.82 && mitte(h) < 0.9 && breite(h, 0.58) >= 7 && breite(h, 0.58) <= 9 && max(h, 0, 0.7) > 0.39 && max(h, 0, 0.7) < 0.46 && min(h, 0.35, 0.6) > 0.34 && max(h, 0.03, 0.15) < 0.24 && max(h, 0.95, 1) < 0.1,
  // in der Mitte der schlanke weiße Turm, links und rechts davon je ein niedriges Haus mit seinem Giebel
  leuchtturmHirtshals: h => Math.abs(mitte(h) - 0.49) < 0.03 && breite(h, 0.9) >= 5 && breite(h, 0.9) <= 7 && max(h, 0, 0.4) < 0.3 && max(h, 0.6, 1) < 0.3 && min(h, 0.15, 0.3) > 0.2 && min(h, 0.7, 0.85) > 0.2 && h[0] < 0.1 && h[39] < 0.1 && max(h, 0.3, 0.38) < 0.14,
  // links die Burg mit ihrem Treppenturm, rechts der Hexenturm: über dem dicken Schaft ein schmaler Aufsatz mit Kegeldach
  hexenturmIdstein: h => mitte(h) > 0.62 && mitte(h) < 0.68 && breite(h, 0.7) >= 9 && breite(h, 0.7) <= 11 && breite(h, 0.5) >= 13 && breite(h, 0.5) <= 15 && max(h, 0, 0.38) > 0.28 && max(h, 0, 0.38) < 0.34 && max(h, 0.85, 1) < 0.08,
  // der hohe Turm mit dem achteckigen Glockengeschoss in der Mitte, zu beiden Seiten fällt das Kirchendach ab
  kirchturmKehrig: h => Math.abs(mitte(h) - 0.48) < 0.04 && breite(h, 0.68) >= 15 && breite(h, 0.68) <= 18 && breite(h, 0.9) <= 4 && max(h, 0, 0.2) < 0.28 && min(h, 0, 0.2) > 0.16 && max(h, 0.75, 1) < 0.3 && min(h, 0.75, 0.95) > 0.16,
  // links das lange Dach der kleinen Häuser, dann der runde Turm mit seiner Haube, rechts die gerade Stadtmauer
  muehlenturmKranenburg: h => mitte(h) > 0.5 && mitte(h) < 0.58 && breite(h, 0.7) >= 8 && breite(h, 0.7) <= 10 && max(h, 0, 0.34) < 0.33 && min(h, 0, 0.34) > 0.27 && max(h, 0.7, 1) < 0.23 && min(h, 0.7, 1) > 0.17,
  // links das hohe Leitwerk, dann der lange gerade Rumpf, rechts dahinter die Halle
  concordeHermeskeil: h => mitte(h) < 0.12 && min(h, 0.25, 0.75) > 0.5 && max(h, 0.25, 0.75) < 0.62 && min(h, 0.78, 1) > 0.72 && max(h, 0.78, 1) < 0.84 && h[0] > 0.45 && h[0] < 0.57,
  // links der hohe geschweifte Giebel, in der Mitte das kleinere Haus, rechts der Turm mit der großen Zwiebel
  schlossIllertissen: h => mitte(h) > 0.74 && mitte(h) < 0.84 && max(h, 0.15, 0.32) > 0.78 && max(h, 0.15, 0.32) < 0.87 && breite(h, 0.9) >= 5 && breite(h, 0.9) <= 7 && min(h, 0.4, 0.56) > 0.5 && max(h, 0.4, 0.56) < 0.7 && max(h, 0.62, 0.68) < 0.45 && h[0] < 0.15 && h[39] < 0.15,
  // ein langes Dach zwischen zwei gleichen Walmen
  schlossIsmaning: h => breite(h, 0.8) >= 34 && Math.abs(h[0] - h[39]) < 0.02 && h[0] > 0.6 && h[0] < 0.7 && h[4] > 0.9 && h[35] > 0.9 && min(h, 0.15, 0.85) > 0.82 && max(h, 0.15, 0.3) < 0.96,
  // zwei Kegeldächer links und rechts über dem langen Dach, dann eine Lücke und der Giebel daneben
  schlossJettingen: h => max(h, 0, 0.12) > 0.95 && max(h, 0.62, 0.72) > 0.95 && min(h, 0.18, 0.56) > 0.8 && max(h, 0.18, 0.56) < 0.93 && h[31] < 0.1 && max(h, 0.8, 1) > 0.52 && max(h, 0.8, 1) < 0.64,
  // drei geschweifte Turmhauben, zwischen den beiden rechten das hohe Walmdach, daneben die niedrige Vorburg
  schlossDyck: h => mitte(h) > 0.42 && mitte(h) < 0.55 && max(h, 0.03, 0.12) > 0.85 && max(h, 0.03, 0.12) < 0.95 && min(h, 0.15, 0.3) > 0.72 && max(h, 0.21, 0.3) < 0.84 && min(h, 0.5, 0.67) > 0.85 && max(h, 0.75, 0.8) > 0.84 && max(h, 0.84, 1) < 0.5 && min(h, 0.84, 1) > 0.34 && h[0] < 0.2,
  // links die Sprungschanze bis zur halben Höhe, rechts der Turm mit dem breiten Korb
  puijoKuopio: h => mitte(h) > 0.76 && mitte(h) < 0.86 && breite(h, 0.6) >= 9 && breite(h, 0.6) <= 11 && h[24] > 0.46 && h[24] < 0.54 && h[15] > 0.2 && h[15] < 0.3 && h[8] < 0.18 && h[26] < 0.15,
  // das hohe Kirchendach, rechts darauf der Dachreiter, daneben der niedrigere Chor
  wehrkircheLahnau: h => mitte(h) > 0.54 && mitte(h) < 0.62 && min(h, 0.25, 0.5) > 0.57 && max(h, 0.25, 0.5) < 0.63 && breite(h, 0.7) <= 5 && min(h, 0.7, 0.82) > 0.42 && max(h, 0.7, 0.82) < 0.48 && max(h, 0, 0.2) < 0.28,
  // links das Dach des neuen Saals, rechts der Turm mit seiner gestuften Haube
  kircheLanggoens: h => mitte(h) > 0.66 && mitte(h) < 0.74 && min(h, 0.28, 0.54) > 0.35 && max(h, 0.28, 0.54) < 0.41 && breite(h, 0.7) >= 6 && breite(h, 0.7) <= 8 && max(h, 0.83, 1) < 0.24 && h[23] > 0.54 && h[23] < 0.63,
  // links der breite Turm mit dem Satteldach, das Langhaus halb so hoch, rechts der Giebel des Querhauses
  stKilianLuegde: h => mitte(h) > 0.12 && mitte(h) < 0.22 && breite(h, 0.95) >= 7 && breite(h, 0.95) <= 9 && min(h, 0.28, 0.75) > 0.48 && max(h, 0.28, 0.75) < 0.54 && h[30] > h[28] && h[33] < 0.42 && max(h, 0.95, 1) < 0.14,
  // ein breiter Würfel mit flachem Dach, links der niedrige Wintergarten (der Fahnenmast trifft nicht jeden Streifen)
  weissesHausMarkkleeberg: h => min(h, 0.1, 0.9) > 0.92 * h[10] && h.filter((y, k) => k > 3 && k < 37 && y > 1.05 * h[10]).length <= 2 && h[1] > 0.34 * h[10] && h[1] < 0.43 * h[10] && h[2] < 0.43 * h[10] && h[37] < 0.14 * h[10],
  // zwischen zwei Flanken der Keil, kaum niedriger, daneben je eine schmale Kerbe
  abteikircheMeschede: h => min(h, 0, 0.2) > 0.99 && min(h, 0.8, 1) > 0.99 && h[9] < 0.965 && h[30] < 0.965 && h[9] > 0.93 && h[30] > 0.93 && min(h, 0.28, 0.72) > 0.97 && max(h, 0.28, 0.72) < 0.985,
  // links der lange Saal unter dem flachen Walmdach, rechts der Turm unter seinem Zeltdach
  kircheMogendorf: h => mitte(h) > 0.84 && mitte(h) < 0.93 && breite(h, 0.8) >= 9 && breite(h, 0.8) <= 11 && h[0] > 0.43 && h[0] < 0.49 && max(h, 0, 0.72) < 0.58 && min(h, 0.2, 0.55) > 0.53 && h[39] > 0.8,
  // der breite Turm mit dem Pyramidendach, rechts nicht einmal halb so hoch der Torbau
  schelmenturmMonheim: h => mitte(h) > 0.3 && mitte(h) < 0.4 && min(h, 0, 0.6) > 0.63 && breite(h, 0.95) <= 3 && h[1] > 0.7 && h[1] < 0.77 && max(h, 0.66, 1) < 0.46 && h[39] > 0.33 && h[39] < 0.4,
  // ein langer First, links der Rundturm und der Walm, ganz rechts der Kamin auf dem Treppengiebel
  schlossBroich: h => h[39] > 0.97 && h[0] > 0.44 && h[0] < 0.52 && min(h, 0.2, 0.97) > 0.82 && max(h, 0.2, 0.55) < 0.87 && max(h, 0.55, 0.65) > 0.88 && max(h, 0.65, 0.97) < 0.87 && h[2] > 0.63 && h[2] < 0.72,
  // links das lange Haus mit Krüppelwalm und Schornsteinen, dann die Wehrmauer, rechts der dicke Rundturm mit Kegeldach
  burgNeustadtGlewe: h => mitte(h) > 0.8 && mitte(h) < 0.88 && min(h, 0.1, 0.55) > 0.54 && max(h, 0.1, 0.55) < 0.62 && max(h, 0.6, 0.7) < 0.48 && min(h, 0.6, 0.7) > 0.42 && breite(h, 0.68) >= 9 && breite(h, 0.68) <= 11 && h[0] < 0.08 && h[39] < 0.08,
  // links die gerade Spitze des Förderturms, von ihr fällt die Strebe schräg bis zum Boden, rechts die Halle mit ihrem Stufengiebel
  grubeAnnaAlsdorf: h => min(h, 0.06, 0.28) > 0.97 && h[12] > 0.5 && h[12] < 0.64 && h[13] > h[16] && h[16] > h[19] && h[19] > h[22] && h[23] < 0.05 && max(h, 0.6, 1) < 0.45 && min(h, 0.6, 1) > 0.26,
  // links allein der runde Turm mit seinem schmalen Aufsatz, rechts das Schloss, nicht einmal ein Drittel so hoch
  weisserTurmHomburg: h => mitte(h) > 0.25 && mitte(h) < 0.31 && breite(h, 0.5) >= 8 && breite(h, 0.5) <= 10 && breite(h, 0.85) >= 4 && breite(h, 0.85) <= 6 && max(h, 0, 0.15) < 0.17 && min(h, 0.52, 0.8) > 0.19 && max(h, 0.45, 1) < 0.33,
  // links das Holzhaus, eine Lücke, das Dach der Kirche und rechts ihr spitzer Turm, dahinter die Eichen
  holzkircheElend: h => mitte(h) > 0.68 && mitte(h) < 0.78 && max(h, 0, 0.24) < 0.53 && min(h, 0, 0.24) > 0.42 && h[10] < 0.2 && min(h, 0.41, 0.66) > 0.45 && max(h, 0.41, 0.66) < 0.53 && breite(h, 0.65) >= 3 && breite(h, 0.65) <= 5,
  // das Wohnhaus fällt in drei Stufen zum Turm hin ab, der dicke Wasserturm, rechts das kleine Haus
  wasserturmElmshorn: h => breite(h, 0.93) >= 13 && breite(h, 0.93) <= 15 && min(h, 0, 0.17) > 0.44 && h[3] > h[8] + 0.04 && h[8] > h[12] + 0.04 && h[14] < 0.2 && max(h, 0.73, 1) < 0.3 && mitte(h) > 0.5 && mitte(h) < 0.6,
  // links der quadratische Turm mit spitzem Helm, rechts der lange gerade First, der zur Seite hin abfällt
  bergkircheGruendau: h => mitte(h) > 0.14 && mitte(h) < 0.22 && breite(h, 0.6) >= 7 && breite(h, 0.6) <= 9 && max(h, 0.3, 0.8) - min(h, 0.3, 0.8) < 0.01 && h[20] > 0.38 && h[20] < 0.5 && h[38] < 0.85 * h[20] && h[39] < 0.05,
  // zwei gleiche Türme mit Hauben, dazwischen das gerade Dach, links noch ein Stück vom Schloss
  isenburgerSchlossOffenbach: h => h[8] > 0.97 && h[36] > 0.97 && Math.abs(h[6] - h[34]) < 0.02 && min(h, 0.3, 0.8) > 0.66 && max(h, 0.3, 0.8) < 0.74 && h[0] > 0.5 && h[0] < 0.64 && max(h, 0, 0.1) < 0.7,
  // links der kleine Turm und der Giebel, in der Mitte der hohe Turm, rechts das Haus mit dem Krüppelwalm
  klosterSchluechtern: h => mitte(h) > 0.4 && mitte(h) < 0.48 && h[3] > 0.7 && h[3] < 0.8 && h[6] < 0.32 && h[10] > 0.41 && h[10] < 0.5 && h[21] < 0.28 && h[28] > 0.36 && h[28] < 0.44 && breite(h, 0.62) >= 7 && breite(h, 0.62) <= 9,
  // links der schlanke Helm zwischen Bäumen, rechts das hohe Walmdach
  kircheSchneverdingen: h => mitte(h) > 0.2 && mitte(h) < 0.28 && breite(h, 0.5) >= 5 && breite(h, 0.5) <= 7 && min(h, 0.43, 0.68) > 0.33 && max(h, 0.43, 0.68) < 0.37 && h[34] < 0.12 && max(h, 0, 0.14) < 0.32 && h[16] > h[15] + 0.02,
  // das lange Dach mit dem Dachreiter in der Mitte, rechts der hohe Turm
  muensterNeustadt: h => mitte(h) > 0.83 && mitte(h) < 0.9 && min(h, 0.05, 0.74) > 0.39 && h[18] > 0.55 && max(h, 0.5, 0.74) < 0.44 && max(h, 0.05, 0.42) < 0.44 && breite(h, 0.63) >= 9 && breite(h, 0.63) <= 11,
  // zwei runde Turmhauben fast so hoch wie der First dazwischen, an beiden Seiten nur Bäume
  schlossWaechtersbach: h => max(h, 0.1, 0.25) > 0.9 && max(h, 0.7, 0.85) > 0.9 && min(h, 0.33, 0.6) > 0.9 && h[11] < 0.87 && h[28] < 0.87 && max(h, 0, 0.1) < 0.6 && max(h, 0.9, 1) < 0.64 && Math.abs(h[7] - h[32]) < 0.03,
};
const teilUmriss = (teil, lod) => { const h = umriss(bauen(teil, lod).flaechen); return h.map(y => y / hoechste(h)); };
for (const lod of [0, 1]) {
  const formen = Object.fromEntries(Object.keys(NACH_FOTO).map(k => [k, teilUmriss(nachFoto[k], lod)]));
  for (const [k, passt] of Object.entries(NACH_FOTO)) {
    pruefe(passt(formen[k]), `${k}, lod ${lod}: der Umriss passt nicht zum Foto (${formen[k].map(y => (100 * y).toFixed(0)).join(' ')})`);
    const auch = Object.keys(NACH_FOTO).filter(q => q !== k && passt(formen[q]));
    pruefe(!auch.length, `${k}, lod ${lod}: auch ${auch.join(' und ')} gingen als dieser Bau durch`);
  }
  // Gegenprobe: Kein Turm aus dem Baukasten geht als einer von ihnen durch
  for (const art of ['zinnen', 'haube', 'spitz', 'flach']) {
    const alt = teilUmriss(turm(art, 9, 30, STEIN.granit), lod);
    const auch = Object.keys(NACH_FOTO).filter(k => k !== 'blockProra' && NACH_FOTO[k](alt));
    pruefe(!auch.length, `lod ${lod}: ein Turm aus dem Baukasten (${art}) geht als ${auch.join(' und ')} durch`);
  }
  // Der Rand eines Körpers auf einer Höhe: der äußerste Punkt seiner Flächen in einem Streifen von 60 cm
  const rand = (flaechen, y, seite) => seite * Math.max(...flaechen.flatMap(f => f.punkte.filter(p => Math.abs(p[1] - y) < 0.6).map(p => seite * p[0])));
  // Bilbao: Die Kante des hohen Körpers schwingt, unten und oben steht sie weiter links als in der Mitte
  const schalen = bauen(nachFoto.guggenheim, lod).flaechen.filter(f => f.eimer === 'G' && f.punkte.every(p => p[0] > -11 && p[0] < 1 && p[2] > -14));
  const [unten, taille, oben] = lod ? [0.5, 9.6, 18.8].map(y => schalen.flatMap(f => f.punkte.filter(p => Math.abs(p[1] - y) < 1.6)).reduce((a, p) => Math.min(a, p[0]), 0)) : [0.6, 9.6, 17.4].map(y => rand(schalen, y, -1));
  pruefe(unten < taille - 1 && oben < taille - 1, `Bilbao, lod ${lod}: Die Kante schwingt nicht (${[unten, taille, oben].map(x => x.toFixed(1))})`);
  // Bremerhaven: links steht der Turm senkrecht, rechts wölbt er sich
  const segelhaus = bauen(nachFoto.segelhochhaus, lod).flaechen.filter(f => f.eimer === 'G' && f.punkte.every(p => p[0] > -10 && p[0] < 7.5 && p[2] > -16));
  const [r0, r1, r2] = [3, 20, 34.6].map(y => segelhaus.flatMap(f => f.punkte.filter(p => Math.abs(p[1] - y) < 2).map(p => p[0])).reduce((a, x) => Math.max(a, x), -99));
  pruefe(r1 > r0 + 1 && r1 > r2 + 1, `Bremerhaven, lod ${lod}: Die rechte Kante ist nicht gewölbt (${[r0, r1, r2].map(x => x.toFixed(1))})`);
  // Mittweida: Der gelbe Behälter ist gut ein Viertel breiter als der Schaft aus Ziegeln
  const wasser = bauen(nachFoto.wasserturmMittweida, lod).flaechen.filter(f => f.eimer === 'F');
  pruefe(rand(wasser, 19.2, 1) > 1.25 * rand(wasser, 12.4, 1), `Mittweida, lod ${lod}: Der Behälter lädt nicht aus`);
}

// ---- 8. Fähre und Hafenbecken -------------------------------------------------------------------------------------------------
{
  const kit = createCityKit(W).landmarks;
  const punkte = (geo) => { const P = geo?.attributes.position.array ?? []; return Array.from({ length: P.length / 3 }, (_, i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]); };
  const wasser = (g) => punkte(g.water).filter(p => p[1] > -0.5 && p[1] < 0.6);
  const spanne = (ps, k) => [Math.min(...ps.map(p => p[k])), Math.max(...ps.map(p => p[k]))];
  for (const fern of [false, true]) {
    const lage = fern ? 'fern' : 'nah';
    const faehre = kit.geo('bodenseeFaehre', fern);
    const [see, rumpf] = [wasser(faehre), punkte(faehre.fixed).filter(p => p[1] > 0.8 && p[1] < 2.4 && p[2] < -24)];
    pruefe(see.length > 0 && rumpf.length > 20, `Bodenseefähre, ${lage}: kein Becken oder kein Rumpf`);
    const [[wl, wr], [rl, rr]] = [spanne(see, 0), spanne(rumpf, 0)];
    pruefe(rl > wl + 3 && rr < wr - 3, `Bodenseefähre, ${lage}: Der Rumpf (${rl.toFixed(1)} bis ${rr.toFixed(1)}) reicht nicht von Wasser zu Wasser (${wl.toFixed(1)} bis ${wr.toFixed(1)})`);
    const becken = wasser(kit.geo('containerCrane', fern));
    pruefe(becken.length > 0 && spanne(becken, 2)[0] < -100, `Containerbrücke, ${lage}: unter dem Kragarm liegt kein Wasser`);
  }
  for (const ort of ['Romanshorn', 'Friedrichshafen']) pruefe(kit.list().some(n => n === 'bodenseeFaehre' && kit.info(n).places.includes(ort)) && !kit.info('kielFaehre').places.includes(ort), `${ort}: am Bodensee fährt die Autofähre, nicht das Schiff nach Oslo`);
}

// ---- 9. Dortmunder U und Frauenkirche in Dresden --------------------------------------------------------------------------------
{
  const kit = createCityKit(W).landmarks;
  // Je Dreieck eines Körpers die Ecken und die Farbe
  const dreiecke = (geo) => {
    const [P, C, I] = [geo.attributes.position, geo.attributes.color, geo.index];
    return Array.from({ length: (I ? I.count : P.count) / 3 }, (_, i) => {
      const e = [0, 1, 2].map(k => (I ? I.getX(3 * i + k) : 3 * i + k));
      return { ecken: e.map(j => [P.getX(j), P.getY(j), P.getZ(j)]), farbe: [C.getX(e[0]), C.getY(e[0]), C.getZ(e[0])] };
    });
  };
  const spanne = (tri, k) => { const w = tri.flatMap(d => d.ecken.map(e => e[k])); return Math.max(...w) - Math.min(...w); };
  for (const fern of [false, true]) {
    const lage = fern ? 'fern' : 'nah';
    const u = kit.geo('dortmunderU', fern);
    const gold = ['fixed', 'gloss', 'tint'].filter(e => u[e]).flatMap(e => dreiecke(u[e])).filter(({ farbe: [r, g, b] }) => r > 0.5 && r > 3 * b && g > 2 * b);
    pruefe(gold.length > 60 && gold.every(d => d.ecken.every(e => e[1] > 60)), `Dortmunder U, ${lage}: Das goldene U steht nicht ganz oben`);
    pruefe(Math.abs(spanne(gold, 0) - spanne(gold, 2)) < 0.5 && spanne(gold, 1) > spanne(gold, 0), `Dortmunder U, ${lage}: Das U steht nicht nach allen vier Seiten oder ist breiter als hoch`);
    // die Mauer unter der Krone ist dunkelroter Backstein (Rot überwiegt, und sie ist dunkler als halb hell)
    const wand = dreiecke(u.fixed).filter(d => d.ecken.every(e => e[1] > 9 && e[1] < 47) && spanne([d], 1) > 20);
    pruefe(wand.length > 8 && wand.every(({ farbe: [r, g, b] }) => r > 1.5 * b && r < 0.4 && r > g), `Dortmunder U, ${lage}: Der Turm ist nicht aus dunklem Backstein`);
    // Vom Turm der Reinoldikirche gesehen (Foto in plan/ORTE.md): links der Turm mit der Krone, rechts daran der ebenso breite Flügel. Bis zum
    // 31.12.2026 stand er links, schmal und fast so hoch wie die Mauer des Turms, rechts war ein erfundener Anbau
    const alle = [...dreiecke(u.fixed), ...dreiecke(u.gloss)];
    const hoch = (x) => Math.max(...alle.filter(d => { const q = d.ecken.map(e => e[0]); return Math.min(...q) <= x && Math.max(...q) >= x; }).flatMap(d => d.ecken.map(e => e[1])));
    pruefe([-29, -27, -4, -2].every(x => hoch(x) > 45 && hoch(x) < 48) && hoch(-17.7) > 70 && hoch(-15.4) < 65, `Dortmunder U, ${lage}: Die Krone schließt links und rechts nicht bündig mit dem Turm ab`);
    pruefe([2, 6].every(x => hoch(x) > 42 && hoch(x) < 46) && [12, 20, 28].every(x => hoch(x) > 39 && hoch(x) < 44), `Dortmunder U, ${lage}: Rechts am Turm fehlt der lange, niedrigere Flügel`);
    // Das U ist nur am Rand golden, vorn sind helle Felder
    const feld = dreiecke(u.gloss).filter(({ ecken, farbe: [r, g, b] }) => ecken.every(e => e[1] > 60.5) && Math.min(r, g, b) > 0.5 && b > 0.9 * r);
    pruefe(feld.length > 40 && spanne(feld, 1) > 10, `Dortmunder U, ${lage}: Die Schauseiten des U sind nicht hell`);
  }
  // Die alten Steine der Frauenkirche sind einzelne Quader, kein ganzes Wandfeld
  const kirche = kit.geo('frauenkircheDresden', false);
  const alt = dreiecke(kirche.gloss).filter(({ ecken, farbe: [r, g, b] }) => r > 1.4 * b && r < 2 * b && r < 0.4 && Math.max(...ecken.map(e => e[1])) < 22 && spanne([{ ecken }], 1) > 0.1);
  pruefe(alt.length > 200, `Dresden: nur ${alt.length / 2} alte Steine in der Wand`);
  pruefe(alt.every(d => spanne([d], 1) < 0.8 && Math.hypot(spanne([d], 0), spanne([d], 2)) < 1.4), 'Dresden: ein dunkler Fleck ist größer als ein Quader');
}

// ---- 10. Gradierwerk in Bad Sassendorf und Veranden in Binz, wie auf den Fotos ----------------------------------------------------
for (const lod of [0, 1]) {
  const { flaechen } = bauen(nachFoto.gradierwerkSassendorf, lod);
  const hell = (f) => { const c = new THREE.Color(f.col); return Math.max(c.r, c.g, c.b); };
  const box = (f) => [0, 1, 2].map(k => [Math.min(...f.punkte.map(p => p[k])), Math.max(...f.punkte.map(p => p[k]))]);
  // Die Wand aus Schwarzdorn ist nass und dunkel. Hellbraun sah sie aus wie ein Bretterzaun
  const wand = flaechen.filter(f => { const [x, y, z] = box(f); return x[1] < 15.3 && y[0] < 0.7 && y[1] > 9.7 && z[1] > -6.3; });
  pruefe(wand.length > 8 && wand.every(f => hell(f) < 0.1), `Bad Sassendorf, lod ${lod}: Das Reisig ist zu hell (${Math.max(...wand.map(hell)).toFixed(2)})`);
  // Die Stützen enden im unteren Drittel, und an der Wand läuft kein Balken von einem Ende zum anderen
  const quer = flaechen.filter(f => { const [x, y] = box(f); return x[1] - x[0] > 30 && y[0] > 1 && y[1] < 9; });
  pruefe(!quer.length, `Bad Sassendorf, lod ${lod}: Vor dem Reisig hängt ein durchgehender Balken`);
  // Das Geländer oben hat waagerechte Latten
  const latten = new Set(flaechen.filter(f => { const [x, y] = box(f); return x[1] - x[0] > 30 && y[0] > 10.1 && y[1] < 10.85; }).map(f => box(f)[1][0].toFixed(2)));
  pruefe(latten.size >= (lod ? 1 : 2), `Bad Sassendorf, lod ${lod}: Am Laufgang fehlen die waagerechten Latten`);
}
{
  const { flaechen, fenster } = bauen(binz.villaVeranden, 0);
  const rauten = flaechen.filter(f => f.eimer === 'F' && f.punkte.length === 4 && new Set(f.punkte.map(p => p[0].toFixed(3))).size === 3 && new Set(f.punkte.map(p => p[1].toFixed(3))).size === 3);
  pruefe(rauten.length > 60, `Binz: Die Laubsägearbeit über den Fenstern der Veranden fehlt (${rauten.length} Rauten)`);
  pruefe(fenster.length >= 28, `Binz: Die Veranden bestehen nicht aus Fenstern (${fenster.length})`);
}

// ---- 11. Was auf den Fotos anders ist als vorher in den Modellen (Durchsicht vom 31.12.2026) ---------------------------------------
{
  const kit = createCityKit(W).landmarks;
  const linear = c => new THREE.Color(c).toArray();
  const box = f => [0, 1, 2].map(k => [Math.min(...f.punkte.map(p => p[k])), Math.max(...f.punkte.map(p => p[k]))]);
  const lang = ([a, e]) => e - a;
  /** Die erste Fläche, die ein Strahl trifft: { col, t }. */
  const treffer = (flaechen, von, nach) => {
    const strahl = new THREE.Ray(new THREE.Vector3(...von), new THREE.Vector3(...nach).normalize());
    const [ziel, ecken] = [new THREE.Vector3(), [0, 1, 2].map(() => new THREE.Vector3())];
    let erste = null;
    for (const f of flaechen) for (let i = 0; i < f.idx.length; i += 3) {
      ecken.forEach((e, k) => e.set(...f.punkte[f.idx[i + k]]));
      if (!strahl.intersectTriangle(...ecken, false, ziel)) continue;
      const t = ziel.distanceTo(strahl.origin);
      if (!erste || t < erste.t) erste = { col: f.col, t };
    }
    return erste;
  };
  const koerper = (name, fern) => ['fixed', 'gloss', 'tint'].map(e => kit.geo(name, fern)[e]).filter(Boolean).map(g => {
    const { position: P, color: C } = g.attributes;
    const punkte = Array.from({ length: P.count }, (_, i) => [P.getX(i), P.getY(i), P.getZ(i)]);
    return { punkte, idx: g.index ? [...g.index.array] : punkte.map((_, i) => i), farbe: i => [C.getX(i), C.getY(i), C.getZ(i)] };
  });
  for (const lod of [0, 1]) {
    const lage = lod ? 'fern' : 'nah';
    // Prora: Die beiden Wangen der Treppe laufen von der Tür nach vorn. Vorher standen sie quer davor wie zwei Dreiecke
    const wangen = bauen(nachFoto.blockProra, lod).flaechen.map(box).filter(([x, y, z]) => lang(x) < 0.05 && lang(z) > 2 && lang(y) > 1 && y[0] < 0.1 && Math.abs(x[0]) < 3);
    pruefe(wangen.length >= 2, `Prora, ${lage}: Neben der Treppe stehen keine Wangen`);
    // Frankfurt (Oder): Der grüne Helm sitzt breit auf dem Turm, um seinen Fuß stehen vier Türmchen. Vorher war er nur 3,6 m breit
    const oder = bauen(nachFoto.marienkircheOder, lod).flaechen;
    const kupfer = oder.filter(f => { const [r, g] = linear(f.col); return box(f)[1][0] > 25 && g > 1.15 * r; }).map(box);
    const [unten, oben] = [Math.min(...kupfer.map(q => q[1][0])), Math.max(...kupfer.map(q => q[1][1]))];
    const quer = Math.max(...kupfer.map(q => q[0][1])) - Math.min(...kupfer.map(q => q[0][0]));
    pruefe(quer > 5 && oben - unten > quer, `Frankfurt (Oder), ${lage}: Der Helm ist ${(oben - unten).toFixed(1)} m hoch und ${quer.toFixed(1)} m breit`);
    // Chemnitz: Der Turm ist aus dunklem, rotbraunem Porphyr. Mittweida: Der Behälter ist cremegelb und nicht grünlich
    const wand = f => lang(box(f)[1]) > 3;
    const [cr, cg, cb] = linear(treffer(bauen(nachFoto.roterTurm, lod).flaechen.filter(wand), [-7, 9, 20], [0, 0, -1])?.col ?? 0xffffff);
    pruefe(cr < 0.42 && cr > 1.8 * cg && cr > 2 * cb, `Chemnitz, ${lage}: Der Turm ist nicht dunkelrot (${[cr, cg, cb].map(x => x.toFixed(2))})`);
    const [mr, mg, mb] = linear(treffer(bauen(nachFoto.wasserturmMittweida, lod).flaechen, [1.6, 21.4, 20], [0, 0, -1])?.col ?? 0);
    pruefe(mr > 0.6 && mr > 1.35 * mg && mr > 3 * mb, `Mittweida, ${lage}: Der Behälter ist nicht cremegelb (${[mr, mg, mb].map(x => x.toFixed(2))})`);
    // Krakau: Die Helme der Marienkirche sind dunkel geworden, kein helles Grün
    const helme = koerper('marienkirche', !!lod).flatMap(k => k.punkte.map((p, i) => [p, k.farbe(i)])).filter(([p, [r, g]]) => p[1] > 30 && g > 1.1 * r);
    pruefe(helme.length > 20 && helme.every(([, f]) => Math.max(...f) < 0.45), `Krakau, ${lage}: Die Helme sind hellgrün (${Math.max(...helme.map(([, f]) => Math.max(...f))).toFixed(2)})`);

    // Dresden: Die Treppentürme beginnen über dem Hauptgesims. Vorher standen an den Ecken dicke runde Säulen vom Boden an. Und durch die
    // Laterne sieht man den Himmel
    const dom = koerper('frauenkircheDresden', !!lod);
    const weit = Math.max(...dom.flatMap(k => k.punkte).filter(p => p[1] < 17).map(([x, , z]) => (Math.abs(x) + Math.abs(z + 19.2)) / Math.SQRT2));
    pruefe(weit < 19.6, `Dresden, ${lage}: An den Ecken steht etwas ${weit.toFixed(1)} m vor der Mitte, die Wand liegt bei 18,7 m`);
    pruefe(!treffer(dom.map(k => ({ ...k, col: 0 })), [0, 56, 0], [0, 0, -1]), `Dresden, ${lage}: Die Laterne auf der Kuppel ist zu`);
    // Marburg: Im Portal sieht man das Tor aus Holz. Gefüllte Bögen aus Stein hatten es verdeckt
    const [r, g] = linear(treffer(bauen(nachFoto.elisabethkirche, lod).flaechen, [7, 2.6, 20], [0, 0, -1]).col);
    pruefe(r > 2.5 * g, `Marburg, ${lage}: Zwischen den Türmen fehlt das Tor`);
    // Baden-Baden: Hinter den Säulen ist die Wand weiß und fast geschlossen, nur kleine Fenster sitzen unter der Decke
    const saal = bauen(nachFoto.kurhausBaden, lod).fenster.filter(([a]) => Math.abs(a[0]) < 13 && a[2] > -5);
    pruefe(saal.length === 7 && saal.every(([a, e]) => a[1] > 6.5 && e[1] - a[1] < 1.6), `Baden-Baden, ${lage}: Hinter den Säulen sind hohe Fenster statt der weißen Wand`);
    // Kiel: Der spitze Helm ist gut acht Meter hoch und steht auf einer hohen Laube
    const helm = bauen(nachFoto.rathausKiel, lod).flaechen.map(box).filter(([x, y]) => y[1] > 43.4 && lang(x) > 1).map(q => q[1][0]);
    pruefe(helm.length && Math.min(...helm) < 37 && lang([Math.min(...helm), 43.6]) > 6.9, `Kiel, ${lage}: Der Helm ist zu flach`);
    // Bingen: Rund um den Treppenturm laufen oben schlanke Bögen aus gelbem Stein
    const boegen = bauen(nachFoto.maeuseturm, lod).flaechen.filter(f => { const [x, y] = box(f); const [a, , c] = linear(f.col); return y[0] > 18.3 && y[1] < 21.4 && lang(y) > 2 && x[1] < -1 && a > 2 * c; });
    pruefe(boegen.length >= 8, `Bingen, ${lage}: Am Treppenturm sind ${boegen.length} gelbe Bögen, nicht acht`);
    // Thun: Das Dach des Wohnturms ragt über die Spitzen seiner Ecktürme
    const rot = bauen(nachFoto.schlossThun, lod).flaechen.filter(f => { const [a, , c] = linear(f.col); return a > 2.5 * c && box(f)[1][1] > 30; });
    const hoechster = (x0, x1) => Math.max(...rot.flatMap(f => f.punkte).filter(p => p[0] > x0 && p[0] < x1).map(p => p[1]));
    pruefe(hoechster(-4, 1) > hoechster(-9.6, -5.6) + 1, `Thun, ${lage}: Die Ecktürme überragen das große Dach`);
    // Großpösna: links und rechts je ein Flügel, dessen Dach bis zum Boden reicht. Vorher lehnten vier kleine Zelte über Eck am Turm
    const dach = bauen(nachFoto.vineta, lod).flaechen.filter(f => Math.max(...linear(f.col)) < 0.12).map(box).filter(([x, y, z]) => lang(x) > 3.5 && lang(y) > 1 && y[0] < 1.1 && lang(z) > 0.1);
    pruefe(dach.some(([x]) => x[1] < 0) && dach.some(([x]) => x[0] > 7), `Großpösna, ${lage}: Links und rechts vom Turm fehlen die langen Dächer`);
    // The Colony: Auf dem Foto steht eine dreiseitige Säule aus Bildschirmen und kein Haus aus Backstein
    const { info } = kit.geo('platz-The Colony', !!lod);
    const alles = koerper('platz-The Colony', !!lod).flatMap(k => k.punkte);
    const bild = alles.filter(p => p[0] > 9 && p[1] > 15 && p[1] < 17);
    const [links, rechts] = [Math.min(...bild.map(p => p[0])), Math.max(...bild.map(p => p[0]))];
    const becken = alles.filter(p => p[1] > 0.7 && p[1] < 1 && Math.abs(p[0] - (links + rechts) / 2) < 5);
    pruefe(info.w < 40 && bild.length > 6 && rechts - links < 6 && becken.length > 20, `The Colony, ${lage}: Neben dem Riesenrad fehlt die Säule mit den Bildschirmen`);
  }
}

// ---- 12. Zwanzig Orte vom 1.1.2027 ------------------------------------------------------------------------------------------------
{
  const linear = c => new THREE.Color(c).toArray();
  const lang = ([a, e]) => e - a;
  /** Alles, was ein Strahl trifft, von vorn nach hinten: { f, punkt }. */
  const strahl = (flaechen, von, nach = [0, 0, -1]) => {
    const r = new THREE.Ray(new THREE.Vector3(...von), new THREE.Vector3(...nach).normalize());
    const [ziel, e] = [new THREE.Vector3(), [0, 1, 2].map(() => new THREE.Vector3())];
    const alle = [];
    for (const f of flaechen) for (let i = 0; i < f.idx.length; i += 3) {
      e.forEach((p, k) => p.set(...f.punkte[f.idx[i + k]]));
      if (r.intersectTriangle(...e, false, ziel)) alle.push({ f, punkt: ziel.toArray(), t: ziel.distanceTo(r.origin) });
    }
    return alle.sort((a, b) => a.t - b.t);
  };
  /** Anteil der Strahlen von vorn, die zwischen x0 … x1 und y0 … y1 auf nichts treffen. */
  const himmel = (flaechen, [x0, x1, y0, y1], n = 24) => {
    let frei = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!strahl(flaechen, [x0 + (x1 - x0) * (i + 0.5) / n, y0 + (y1 - y0) * (j + 0.5) / n, 40]).length) frei++;
    return frei / n / n;
  };
  for (const lod of [0, 1]) {
    const lage = lod ? 'fern' : 'nah';
    const von = n => bauen(nachFoto[n], lod).flaechen;
    // Bochum: Zwischen den Beinen des Gerüsts und der Mitte ist Luft. Die Scheiben drehen sich oben zwischen den Streben
    const geruest = himmel(von('bergbaumuseum'), [-6, 6, 15, 34]);
    pruefe(geruest > 0.4, `Bochum, ${lage}: Durch das Gerüst sieht man nur auf ${(100 * geruest).toFixed(0)} % den Himmel`);
    // Cuxhaven: Zwischen den Latten schimmert der Himmel durch. Vorher war die Bake oben ein geschlossener Kasten
    const bake = himmel(von('kugelbake'), [-2, 2, 11, 18], 60);
    pruefe(bake > 0.03 && bake < 0.6, `Cuxhaven, ${lage}: Zwischen den Latten ist auf ${(100 * bake).toFixed(0)} % der Himmel zu sehen`);
    // Clausthal: kräftig blaue Bretter. Vorher waren sie hellblau
    const brett = strahl(von('marktkircheClausthal').filter(f => f.eimer === 'F'), [-3, 2.6, 40])[0];
    const [cr, cg, cb] = linear(brett.f.col);
    pruefe(cb > 4 * cr && cb > cg, `Clausthal, ${lage}: Die Kirche ist nicht blau (${[cr, cg, cb].map(x => x.toFixed(2))})`);
    // Bad Arolsen: Der Ehrenhof ist über acht Meter tief, die Flügel stehen links und rechts davor
    const schloss = von('schlossArolsen');
    const [mitte, links, rechts] = [0, -13.7, 13.7].map(x => strahl(schloss, [x, 5.5, 40])[0].punkt[2]);
    pruefe(mitte < Math.min(links, rechts) - 8, `Bad Arolsen, ${lage}: Zwischen den Flügeln liegt kein Hof (${[links, mitte, rechts].map(z => z.toFixed(1))})`);
    // Dreieich: Der runde Turm ist hohl, von oben sieht man auf seinen Boden
    const grund = strahl(von('burgHayn'), [-8, 40, -9], [0, -1, 0])[0].punkt[1];
    pruefe(grund < 13, `Dreieich, ${lage}: Der Turm ist oben zu (${grund.toFixed(1)} m)`);
    // Detroit: drei Türme aus Glas nebeneinander, der mittlere ist rund und höher als die Achtecke
    const glas = von('renaissanceCenter').filter(f => f.eimer === 'G');
    for (const x of [-11, 0, 11]) {
      const scheiben = Array.from({ length: 64 }, (_, i) => strahl(glas, [x - 1.9 + 0.5 * (i % 8), 20 + 0.9 * (i >> 3), 40]).length > 0).filter(Boolean).length;
      pruefe(scheiben > 32, `Detroit, ${lage}: Bei ${x} m sind nur ${scheiben} von 64 Punkten aus Glas`);
    }
    // Béziers: Durch die Bögen der Brücke fließt Wasser, dahinter steigt ein grüner Hang auf
    const fluss = von('pontVieuxBeziers');
    const strom = fluss.find(f => f.eimer === 'W')?.punkte ?? [[0, 0, 0]];
    const offen = [-16, -11, -6, 0, 6].filter(m => [-2, -1, 0, 1, 2].some(d => (strahl(fluss, [m + d, 1.6, 40])[0]?.punkt[2] ?? -99) < spanne(strom, 2)[0]));
    pruefe(lang(spanne(strom, 0)) > 40 && offen.length >= 4, `Béziers, ${lage}: Unter der Brücke fließt kein Wasser (${offen.length} offene Bögen)`);
    const [hr, hg] = linear(strahl(fluss.filter(f => f.eimer === 'F'), [9.5, 9.2, 40])[0].f.col);
    pruefe(hg > 1.15 * hr, `Béziers, ${lage}: Der Hügel ist nicht grün`);
    // Büsum: Der Rumpf taucht ein, ringsum bleibt Wasser; sein Aufbau ist orange
    const hafen = von('seenotkreuzerBuesum');
    const see = hafen.find(f => f.eimer === 'W').punkte;
    const rumpf = hafen.filter(f => f.eimer === 'F' && f.punkte.some(p => p[1] < 0.3) && f.punkte.every(p => Math.abs(p[2] + 5.1) < 3 && Math.abs(p[0]) < 11.2)).flatMap(f => f.punkte);
    const innen = k => spanne(rumpf, k)[0] > spanne(see, k)[0] + 0.5 && spanne(rumpf, k)[1] < spanne(see, k)[1] - 0.5;
    pruefe(rumpf.length > 20 && innen(0) && innen(2) && spanne(rumpf, 1)[0] < see[0][1], `Büsum, ${lage}: Das Schiff liegt nicht im Wasser`);
    // Auch in der Mitte: Dort saß am 1.1.2027 das rote Kreuz der Seenotretter, echte Zeichen kommen nicht ins Spiel
    for (const x of [-1.9, -0.8, -0.5, -0.2, 0.2, 0.5]) {
      const [or, og, ob] = linear(strahl(hafen, [x, 6, 40])[0].f.col);
      pruefe(or > 2.5 * og && og > 1.5 * ob, `Büsum, ${lage}: Der Turm ist bei ${x} m nicht orange (${[or, og, ob].map(c => c.toFixed(2))})`);
    }
    // Dettelbach: Der Bach läuft auf den Platz zu, am Ende führt die Brücke darüber
    const bach = von('bachzeileDettelbach');
    const wasser = bach.find(f => f.eimer === 'W').punkte;
    const [bx, bz] = [spanne(wasser, 0), spanne(wasser, 2)];
    pruefe(bz[1] - bz[0] > 5 * (bx[1] - bx[0]), `Dettelbach, ${lage}: Der Bach ist kein schmaler Lauf`);
    pruefe(strahl(bach, [-1.6, 20, -9.9], [0, -1, 0])[0].punkt[1] > 1.5, `Dettelbach, ${lage}: Über den Bach führt keine Brücke`);
    // ---- 13. Runde 7 vom 1.1.2027
    // Siegen: Das Krönchen ist golden, gut zwei Meter breit und steht frei über dem Helm. Die Felder des Turms sind weiß, die Lisenen orangerot
    const siegen = von('nikolaikircheSiegen');
    const krone = siegen.filter(f => f.col === PAL.gold && f.punkte.every(p => p[1] > 44)).flatMap(f => f.punkte);
    pruefe(krone.length > 20 && lang(spanne(krone, 0)) > 2 && lang(spanne(krone, 0)) < 3.6, `Siegen, ${lage}: Über dem Turm fehlt das goldene Krönchen`);
    for (const y of [9.5, 19, 26]) {
      const [feld, lisene] = [-2.7, -1.33].map(x => linear(strahl(siegen, [x, y, 40])[0].f.col));
      pruefe(Math.min(...feld) > 0.7 && lisene[0] > 2.5 * lisene[2] && lisene[0] > 1.8 * lisene[1], `Siegen, ${lage}: Bei ${y} m wechseln weiße Felder und orangerote Lisenen nicht`);
    }
    // Flörsheim: heller Bruchstein am Turm, dunkler am Schiff
    const gallus = von('stGallusFloersheim');
    const [turmwand, schiffwand] = [[-13.4, 24, 40], [4.5, 9, 40]].map(o => linear(strahl(gallus, o)[0].f.col).reduce((a, c) => a + c));
    pruefe(turmwand > 1.5 * schiffwand, `Flörsheim, ${lage}: Der Turm ist nicht heller als das Schiff (${turmwand.toFixed(2)} zu ${schiffwand.toFixed(2)})`);
    // Romanshorn: Hinter dem Turm steigt das Schleppdach ab, nach vorn bleibt der Turm frei
    const alte = von('alteKircheRomanshorn');
    const [oben, unten] = [-10.5, -14].map(z => strahl(alte, [-1.8, 40, z], [0, -1, 0])[0].punkt[1]);
    pruefe(oben > 8 && unten < oben - 3.5, `Romanshorn, ${lage}: Am Turm fehlt das Schleppdach (${oben.toFixed(1)} und ${unten.toFixed(1)} m)`);
    // Ellwangen: gelbe Mauern über dem grünen Hang
    const berg = von('schoenenbergkirche');
    const [wr, wg, wb] = linear(strahl(berg, [0, 9.6, 40])[0].f.col);
    pruefe(wr > wg && wg > 2 * wb, `Ellwangen, ${lage}: Die Kirche ist nicht gelb (${[wr, wg, wb].map(x => x.toFixed(2))})`);
    const [gr, gg] = linear(strahl(berg, [0, 0.8, 40])[0].f.col);
    pruefe(gg > 1.3 * gr, `Ellwangen, ${lage}: Unter der Kirche ist kein grüner Hang`);
    // Arnhem: Die Strebebögen spannen sich frei vom Seitenschiff zum Hochschiff, darunter liegt das Dach
    const eusebius = von('eusebiuskerk');
    const bogenhoehe = strahl(eusebius, [6.5, 40, -6.6], [0, -1, 0]).map(t => t.punkt[1]);
    pruefe(bogenhoehe.length >= 2 && bogenhoehe[0] - bogenhoehe.find((y, i) => i && y < bogenhoehe[0] - 0.3 && y < 10) > 0.8, `Arnhem, ${lage}: Unter dem Strebebogen ist keine Luft (${bogenhoehe.slice(0, 4).map(y => y.toFixed(1))})`);
    // Essen: roter Stahl, über den Seilscheiben ist der Rahmen offen, und unter dem obersten Träger hängt nichts
    const zeche = von('doppelbockZollverein');
    const [sr, sg, sb] = linear(strahl(zeche, [5.2, 38, 40])[0].f.col);
    pruefe(sr > 2.5 * sg && sr > 2.5 * sb, `Essen, ${lage}: Das Fördergerüst ist nicht rot (${[sr, sg, sb].map(x => x.toFixed(2))})`);
    for (const [x, y] of [[0, 39], [1.8, 38], [-3.4, 36]]) pruefe(!strahl(zeche, [x, y, 40]).length, `Essen, ${lage}: Der Rahmen ist bei ${x}/${y} m nicht offen`);
    // Inglewood: Durch das Loch sieht man den Himmel, rundherum ist heller Teig, und der Ring ist gut doppelt so hoch wie der Kiosk
    const donut = von('donutInglewood');
    pruefe(!strahl(donut, [1, 10.8, 40]).length, `Inglewood, ${lage}: Das Loch im Donut ist zu`);
    for (const [x, y] of [[1, 14.7], [1, 7.2], [-2.6, 10.8], [4.6, 10.8]]) { const [r, g, b] = linear(strahl(donut, [x, y, 40])[0].f.col); pruefe(r > 0.35 && r > 1.4 * g && g > 1.3 * b, `Inglewood, ${lage}: Bei ${x}/${y} m ist kein heller Teig (${[r, g, b].map(q => q.toFixed(2))})`); }
    // Molde: blaues Glas, davor Wasser, und der Mast ragt gut ein Drittel über das Dach
    const segelhaus = von('seiletMolde');
    const [segelrot, , segelblau] = linear(strahl(segelhaus, [0.3, 12.7, 40])[0].f.col);
    pruefe(segelblau > 1.4 * segelrot, `Molde, ${lage}: Das Segel ist nicht aus blauem Glas`);
    pruefe(segelhaus.some(f => f.eimer === 'W'), `Molde, ${lage}: Vor dem Hotel liegt kein Wasser`);
    const [dach, mast] = [strahl(segelhaus, [0, 60, -10], [0, -1, 0])[0].punkt[1], Math.max(...segelhaus.flatMap(f => f.punkte).map(p => p[1]))];
    pruefe(mast > 1.35 * dach && dach > 28, `Molde, ${lage}: Der Mast überragt das Dach nicht (${mast.toFixed(1)} zu ${dach.toFixed(1)} m)`);
    // Santa Monica: Unter dem Deck stehen nur Pfähle, am Rad hängen rote und gelbe Gondeln
    const pier = von('pierSantaMonica');
    pruefe([-20.5, -14, -7.3, -1.1, 4.6].filter(x => strahl(pier, [x, 1.9, 40])[0].punkt[2] < -8).length >= 3, `Santa Monica, ${lage}: Unter dem Pier ist keine Luft`);
    const gondeln = pier.filter(f => f.punkte.every(p => p[1] > 24 && p[0] < 0)).map(f => linear(f.col));
    // (Codex, 2.1.2027: Die Felge lief mitten durch den blauen Fallturm, und die linken Schirme standen 1,2 m über die Breite hinaus)
    const weite = pier.flatMap(f => f.punkte).map(p => p[0]);
    pruefe(Math.min(...weite) >= -23 && Math.max(...weite) <= 23, `Santa Monica, ${lage}: Der Pier reicht von ${Math.min(...weite).toFixed(2)} bis ${Math.max(...weite).toFixed(2)} m statt ±23 m`);
    const blau = pier.filter(f => { const [r, , b] = linear(f.col); return b > 1.5 * r && f.punkte.every(p => p[0] < -17 && p[1] > 3.5); });
    const hoch = f => Math.max(...f.punkte.map(p => p[1])) - Math.min(...f.punkte.map(p => p[1]));
    const turm = [blau.filter(f => hoch(f) > 10), blau.filter(f => hoch(f) < 2 && f.punkte.every(p => p[1] > 12))].map(teile => new THREE.Box3().setFromPoints(teile.flatMap(f => f.punkte.map(p => new THREE.Vector3(...p)))));
    const e = [0, 1, 2].map(() => new THREE.Vector3());
    let [rad, trifft] = [0, 0];
    for (const f of pier) {
      const [r, , b] = linear(f.col);
      if (b > 1.5 * r) continue;
      for (let i = 0; i < f.idx.length; i += 3) {
        e.forEach((p, k) => p.set(...f.punkte[f.idx[i + k]]));
        if (!e.every(p => p.y > 8 && p.x < 1)) continue;
        rad++;
        if (turm.some(t => t.intersectsTriangle(new THREE.Triangle(...e)))) trifft++;
      }
    }
    // (der gelbe Kopf sitzt oben auf dem Schaft auf: seine Unterseite, zwei Dreiecke)
    pruefe(turm.every(t => !t.isEmpty()) && rad > 300 && trifft <= 2, `Santa Monica, ${lage}: ${trifft} von ${rad} Dreiecken des Riesenrads laufen durch den Fallturm`);
    pruefe(gondeln.filter(([r, g]) => r > 3 * g).length >= 4 && gondeln.filter(([r, g, b]) => g > 0.35 && g > 3 * b && r > g).length >= 4, `Santa Monica, ${lage}: Am Rad fehlen rote oder gelbe Gondeln`);
    // ---- 14. Runde 8 vom 2.1.2027
    {
      const farbe = (bau, o) => linear(strahl(bau, o)[0]?.f.col ?? 0);
      const hell = ([r, g, b]) => Math.min(r, g, b);
      // Eltville und Haverslev: weiße Türme, in Eltville neben brauner Ringmauer, in Haverslev mit roter Treppe
      const burg = von('burgEltville');
      const [turmweiss, ringmauer] = [[7, 13.6, 40], [-10, 4, 40]].map(o => farbe(burg, o));
      pruefe(hell(turmweiss) > 0.55 && hell(ringmauer) < 0.4 && ringmauer[0] > 1.15 * ringmauer[2], `Eltville, ${lage}: Der Turm ist nicht weiß oder die Ringmauer nicht braun (${[turmweiss, ringmauer].map(q => q.map(x => x.toFixed(2)))})`);
      const dorf = von('kircheHaverslev');
      const [hr, hg] = farbe(dorf, [5.5, 4.36, 40]);
      pruefe(hell(farbe(dorf, [10.8, 7.6, 40])) > 0.55 && hr > 2 * hg, `Haverslev, ${lage}: Am weißen Turm fehlt die rote Treppe`);
      // Erlensee: Die Ecke des Hauses ist weit abgerundet, die Mauer weicht zum Rand zurück
      const rueck = von('wasserburgRueckingen');
      const [vorn, rand] = [6.9, 12].map(x => strahl(rueck, [x, 5.6, 40])[0].punkt[2]);
      pruefe(vorn - rand > 1.2, `Erlensee, ${lage}: Die Hausecke ist nicht rund (${vorn.toFixed(1)} und ${rand.toFixed(1)} m)`);
      // Fränkisch-Crumbach und Haunetal: heller Turm, grauer Helm, rotes Kirchendach
      for (const [name, bau, helm, dach] of [['Fränkisch-Crumbach', 'kircheFraenkischCrumbach', [-5.6, 20], [4, 11]], ['Haunetal', 'kircheHaunetal', [14.8, 22], [2, 10]]]) {
        const [h, d] = [helm, dach].map(([x, y]) => farbe(von(bau), [x, y, 40]));
        pruefe(h[0] < 1.3 * h[2] && d[0] > 2 * d[2], `${name}, ${lage}: Der Helm ist nicht grau oder das Dach nicht rot (${[h, d].map(q => q.map(x => x.toFixed(2)))})`);
      }
      const [ur, ug] = farbe(von('kircheHaunetal'), [14.8 + 0.3, 13.1, 40]);
      pruefe(ur > 2 * ug, `Haunetal, ${lage}: Die Uhr am Turm ist nicht rot`);
      // Geiselwind: Auf dem First sitzt das Storchennest, breiter als hoch
      const storch = von('stBurkardGeiselwind');
      const firsthoehe = x => strahl(storch, [x, 60, -8.7], [0, -1, 0])[0].punkt[1];
      pruefe(firsthoehe(9.9) > firsthoehe(4) + 0.4, `Geiselwind, ${lage}: Auf dem First fehlt das Storchennest (${[firsthoehe(9.9), firsthoehe(4)].map(y => y.toFixed(2))})`);
      // Fredericksburg: Unter dem Balkon ist Luft, die Wand liegt zweieinhalb Meter dahinter
      const gericht = von('gerichtFredericksburg');
      const [balkon, darunter] = [5.1, 3.8].map(y => strahl(gericht, [2.6, y, 40])[0].punkt[2]);
      pruefe(balkon - darunter > 2.4, `Fredericksburg, ${lage}: Unter dem Balkon ist keine Luft`);
      // Friedrichshafen: Der Zeppelin schwebt frei über dem Dach, vor dem Haus steht Wasser
      const hafen = von('hafenbahnhofFriedrichshafen');
      pruefe([-3, 0, 4, 14].every(x => !strahl(hafen, [x, 16.5, 40]).length) && strahl(hafen, [5, 23, 40]).length > 0, `Friedrichshafen, ${lage}: Zwischen Dach und Zeppelin ist keine Luft`);
      pruefe(hafen.some(f => f.eimer === 'W'), `Friedrichshafen, ${lage}: Vor dem Bahnhof liegt kein Wasser`);
      // Gmund: Das Dach ragt vorn zwei Meter über den Giebel
      const gmund = von('rathausGmund');
      const wand = strahl(gmund, [0.4, 11.2, 40])[0].punkt[2];
      const ueberstand = strahl(gmund, [-1, 40, wand + 1.6], [0, -1, 0])[0];
      pruefe(ueberstand.punkt[1] > 13.5, `Gmund, ${lage}: Das Dach ragt vorn nicht über den Giebel (Wand bei ${wand.toFixed(1)}, darüber ${ueberstand.punkt[1].toFixed(1)} m)`);
      // Hagen: Oben leuchtet eine Laterne aus Glas, darunter ist der Turm aus gelbbraunem Stein
      const hagen = von('rathausturmHagen');
      const [sand, , sandblau] = farbe(hagen, [3.9, 18, 40]);
      pruefe(strahl(hagen, [1.9, 34.1, 40])[0].f.eimer === 'G' && sand > 1.4 * sandblau, `Hagen, ${lage}: Dem Turm fehlt die Laterne aus Glas oder der gelbe Stein`);
      // Breite: Kein Bau ragt über das Feld hinaus, mit dem der Ortsplan rechnet. In Hagen stand das Dach der Galerie 40 cm
      // darüber hinaus und 20 cm über den Platz, in Friedrichshafen die Dachplatte 20 cm
      for (const n of ['burgEltville', 'wasserburgRueckingen', 'kircheFraenkischCrumbach', 'gerichtFredericksburg', 'hafenbahnhofFriedrichshafen', 'stBurkardGeiselwind', 'rathausGmund', 'rathausturmHagen', 'kircheHaunetal', 'kircheHaverslev']) {
        const [x0, x1] = spanne(von(n).flatMap(f => f.punkte), 0);
        const halb = nachFoto[n].w / 2;
        pruefe(-x0 < halb + 1e-3 && x1 < halb + 1e-3, `${n}, ${lage}: reicht von ${x0.toFixed(2)} bis ${x1.toFixed(2)} m, angemeldet sind ±${halb}`);
      }
    }
    // ---- 15. Runde 9 vom 2.1.2027
    {
      const farbe = (bau, o) => linear(strahl(bau, o)[0]?.f.col ?? 0);
      const hell = ([r, g, b]) => Math.min(r, g, b);
      const tiefe = (bau, x, y) => strahl(bau, [x, y, 40])[0]?.punkt[2] ?? -99;
      const zahl = q => q.map(x => x.toFixed(2)).join(' ');
      // Hemmoor: rot verputzter Turm, darüber das dunkle Glockengeschoss aus Brettern
      const ansgar = von('kircheHemmoor');
      const [putz, bretter] = [[11.2, 8], [11.6, 16.9]].map(([x, y]) => farbe(ansgar, [x, y, 40]));
      pruefe(putz[0] > 2 * putz[2] && bretter[0] < 0.5 * putz[0], `Hemmoor, ${lage}: Der Turm ist nicht rot oder sein Glockengeschoss nicht dunkel (${zahl(putz)}, ${zahl(bretter)})`);
      // Hirtshals: weißer Schaft, oben leuchtet Glas
      const fyr = von('leuchtturmHirtshals');
      pruefe(hell(farbe(fyr, [1, 15, 40])) > 0.5 && strahl(fyr, [0.5, 31.2, 40])[0]?.f.eimer === 'G', `Hirtshals, ${lage}: Der Schaft ist nicht weiß oder die Laterne hat kein Glas`);
      // Idstein: Der Kranz ragt über den Schaft hinaus, der Aufsatz darüber ist viel schmaler
      const hexen = von('hexenturmIdstein');
      const [schaft, kranz, aufsatz] = [14.5, 24.9, 27.5].map(y => tiefe(hexen, 7, y));
      pruefe(kranz - schaft > 0.3 && kranz - aufsatz > 2.2, `Idstein, ${lage}: Der Turm ist nicht abgestuft (${zahl([schaft, kranz, aufsatz])})`);
      // Kehrig: Das Glockengeschoss ist achteckig, das Geschoss mit der Uhr darunter viereckig
      const kastor = von('kirchturmKehrig');
      const [eckig, acht] = [20.2, 31.4].map(y => tiefe(kastor, 0.2, y) - tiefe(kastor, 3, y));
      pruefe(Math.abs(eckig) < 0.9 && acht > 1, `Kehrig, ${lage}: Das Glockengeschoss ist nicht achteckig (${zahl([eckig, acht])})`);
      // Kranenburg: runder Turm aus Backstein unter grauer Haube
      const kranich = von('muehlenturmKranenburg');
      const [ziegelrot, haube] = [[3.4, 11], [1.6, 22.6]].map(([x, y]) => farbe(kranich, [x, y, 40]));
      pruefe(tiefe(kranich, 1.6, 11) - tiefe(kranich, 5.6, 11) > 1.5 && ziegelrot[0] > 2 * ziegelrot[2] && haube[0] < 1.4 * haube[2], `Kranenburg, ${lage}: Der Turm ist nicht rund und rot oder die Haube nicht grau (${zahl(ziegelrot)}, ${zahl(haube)})`);
      // Hermeskeil: Unter dem Rumpf ist Luft, an der Seite läuft das rote Band entlang
      const concorde = von('concordeHermeskeil');
      const band = Array.from({ length: 30 }, (_, i) => farbe(concorde, [-2.2, 3.5 + i * 0.1, 40])).some(([r, g]) => r > 3 * g);
      pruefe(band && tiefe(concorde, -3, 2.4) < -11, `Hermeskeil, ${lage}: Dem Flugzeug fehlt das rote Band oder es steht auf dem Boden (${tiefe(concorde, -3, 2.4).toFixed(1)})`);
      // Illertissen: weißes Schloss auf grünem Berg, die Zwiebel ist dunkel
      const voehlin = von('schlossIllertissen');
      const [berg, weiss, zwiebel] = [[-4, 3], [-11.6, 21], [12.8, 31]].map(([x, y]) => farbe(voehlin, [x, y, 40]));
      pruefe(berg[1] > 1.15 * berg[0] && hell(weiss) > 0.5 && hell(zwiebel) < 0.1, `Illertissen, ${lage}: Berg, Giebel oder Zwiebel haben die falsche Farbe (${[berg, weiss, zwiebel].map(zahl)})`);
      // Ismaning: Die Flügel stehen weit vor dem Mittelbau, alles ist gelb
      const isar = von('schlossIsmaning');
      const [gr, , gb] = farbe(isar, [16.9, 3.5, 40]);
      pruefe([-16.9, 16.9].every(x => tiefe(isar, x, 3.5) - tiefe(isar, 4, 3.5) > 8) && gr > 1.5 * gb, `Ismaning, ${lage}: Zwischen den gelben Flügeln ist kein Hof`);
      // Jettingen: runde Ecktürme mit grauen Kegeln neben dem braunen Dach
      const mindel = von('schlossJettingen');
      const [kegel, walm] = [[8.4, 17], [-5.3, 17.6]].map(([x, y]) => farbe(mindel, [x, y, 40]));
      pruefe([-19, 8.4].every(x => tiefe(mindel, x, 7.5) - tiefe(mindel, x + 2.5, 7.5) > 1) && kegel[0] < 1.15 * kegel[2] && walm[0] > 1.2 * walm[2], `Jettingen, ${lage}: Die Ecktürme sind nicht rund oder die Dächer haben die falsche Farbe (${zahl(kegel)}, ${zahl(walm)})`);
      // Jüchen: gelbe Wände, davor der Wassergraben
      const dyck = von('schlossDyck');
      const gelb = Array.from({ length: 40 }, (_, i) => farbe(dyck, [-17 + i * 0.8, 7.5, 40])).filter(([r, , b]) => r > 1.7 * b).length;
      pruefe(gelb > 30 && dyck.some(f => f.eimer === 'W'), `Jüchen, ${lage}: Die Wände sind nicht gelb (${gelb} von 40) oder der Wassergraben fehlt`);
      // Breite und Tiefe wie in Runde 8. In Ismaning standen die Fenster der Flügel beim Bauen neun Meter vor dem Platz
      for (const n of ['kircheHemmoor', 'leuchtturmHirtshals', 'hexenturmIdstein', 'kirchturmKehrig', 'muehlenturmKranenburg', 'concordeHermeskeil', 'schlossIllertissen', 'schlossIsmaning', 'schlossJettingen', 'schlossDyck']) {
        const punkte = von(n).flatMap(f => f.punkte);
        const [[x0, x1], [z0, z1]] = [0, 2].map(i => spanne(punkte, i));
        const halb = nachFoto[n].w / 2;
        pruefe(-x0 < halb + 1e-3 && x1 < halb + 1e-3, `${n}, ${lage}: reicht von ${x0.toFixed(2)} bis ${x1.toFixed(2)} m, angemeldet sind ±${halb}`);
        pruefe(z0 > -18.65 && z1 < 1e-3, `${n}, ${lage}: reicht in der Tiefe von ${z0.toFixed(2)} bis ${z1.toFixed(2)} m`);
      }
      // ---- Runde 10 vom selben Tag
      // Kuopio: Der Korb ist rundum verglast und ragt weit über den Schaft hinaus
      const puijo = von('puijoKuopio');
      const korb = strahl(puijo, [9.9, 37, 40])[0];
      pruefe(korb?.f.eimer === 'G' && !strahl(puijo, [9.9, 20, 40]).length && strahl(puijo, [13.6, 20, 40]).length > 0, `Kuopio, ${lage}: Der Korb hat kein Glas oder ragt nicht über den Schaft hinaus`);
      // Lahnau: weiße Mauer zwischen Strebepfeilern, der Dachreiter aus Schiefer hat rote Kanten, ringsum die Kirchhofmauer
      const dorlar = von('wehrkircheLahnau');
      const [dorlarwand, dorlardach, kirchhof] = [[-1.9, 8.9], [-5, 12], [0, 1]].map(([x, y]) => farbe(dorlar, [x, y, 40]));
      pruefe(hell(dorlarwand) > 0.5 && hell(dorlardach) < 0.2 && kirchhof[0] > 1.5 * kirchhof[2], `Lahnau, ${lage}: Wand, Dach oder Kirchhofmauer haben die falsche Farbe (${[dorlarwand, dorlardach, kirchhof].map(zahl)})`);
      // Langgöns: unter der Haube der helle Turm, seine Stufen treten nach oben zurück
      const jakobus = von('kircheLanggoens');
      const stufen = [20.5, 25, 29].map(y => tiefe(jakobus, 5, y));
      pruefe(hell(farbe(jakobus, [3.4, 15.2, 40])) > 0.45 && hell(farbe(jakobus, [5, 25, 40])) < 0.2 && stufen[0] > stufen[1] && stufen[1] > stufen[2], `Langgöns, ${lage}: Der Turm ist nicht hell oder seine Haube nicht gestuft (${zahl(stufen)})`);
      // Lügde: Der Turm ist unten beige und oben rot
      const kilian = von('stKilianLuegde');
      const [beige, rot] = [8, 17].map(y => farbe(kilian, [-14, y, 40]));
      pruefe(beige[0] > 1.3 * rot[0] && rot[0] > 2.5 * rot[2], `Lügde, ${lage}: Der Turm ist nicht unten beige und oben rot (${zahl(beige)}, ${zahl(rot)})`);
      // Markkleeberg: vier Säulen stehen vor der Loggia, die Wand daneben ist weiß
      const agra = von('weissesHausMarkkleeberg');
      pruefe([-3.95, -1.3, 1.3, 3.95].every(x => tiefe(agra, x, 8) - tiefe(agra, x > 0 ? x - 1.3 : x + 1.3, 8) > 1.2) && hell(farbe(agra, [6, 7.5, 40])) > 0.6, `Markkleeberg, ${lage}: Vor der Loggia stehen keine vier Säulen oder das Haus ist nicht weiß`);
      // Meschede: Die Kante des Keils steht vor seinen Seiten, davor der Aufgang zwischen zwei Mauerblöcken
      const abtei = von('abteikircheMeschede');
      const [kante, seite, glaswand, block, stein] = [tiefe(abtei, 0.3, 18), tiefe(abtei, 5, 18), hell(farbe(abtei, [6, 10, 40])), tiefe(abtei, 6, 4), farbe(abtei, [5, 18, 40])];
      pruefe(kante - seite > 4 && block - kante > 5 && glaswand < 0.1 && stein[0] > 2 * stein[2], `Meschede, ${lage}: Keil, Glas, Aufgang oder Stein stimmen nicht (${zahl([kante, seite, glaswand, block])}, ${zahl(stein)})`);
      // Mogendorf: gelber Putz, der Turm steht vor dem Saal
      const mogen = von('kircheMogendorf');
      const putz10 = farbe(mogen, [-10, 8.5, 40]);
      pruefe(putz10[0] > 1.5 * putz10[2] && putz10[1] > 0.5 && tiefe(mogen, 10.5, 10) - tiefe(mogen, -10, 8.5) > 4, `Mogendorf, ${lage}: Der Putz ist nicht gelb oder der Turm steht nicht vor dem Saal (${zahl(putz10)})`);
      // Monheim: dunkler Backstein, rot-weiße Läden, durch das Tor sieht man hindurch
      const schelm = von('schelmenturmMonheim');
      const ziegel = farbe(schelm, [-6.5, 8, 40]);
      const laden = schelm.some(f => hell(linear(f.col)) > 0.6) && schelm.some(f => { const [r, g] = linear(f.col); return r > 0.3 && r > 4 * g; });
      pruefe(ziegel[0] < 0.25 && ziegel[0] > 1.3 * ziegel[2] && laden && !strahl(schelm, [4.5, 3, 40]).length, `Monheim, ${lage}: Der Backstein ist nicht dunkel, die Läden fehlen oder das Tor ist zu (${zahl(ziegel)})`);
      // Mülheim an der Ruhr: brauner Bruchstein, vor der Front stehen links der Rundturm und rechts der Giebelbau
      const broich = von('schlossBroich');
      const bruch = farbe(broich, [0, 5, 40]);
      pruefe(bruch[0] > 1.7 * bruch[2] && tiefe(broich, -20, 4) - tiefe(broich, 0, 5) > 2.5 && tiefe(broich, 14, 5) - tiefe(broich, 0, 5) > 1, `Mülheim an der Ruhr, ${lage}: Der Stein ist nicht braun oder Rundturm und Giebelbau stehen nicht vor (${zahl(bruch)})`);
      // Neustadt-Glewe: unten geweißt, oben rot, daneben der runde Turm
      const glewe = von('burgNeustadtGlewe');
      const [kalk, fach] = [2.5, 8].map(y => farbe(glewe, [-10, y, 40]));
      pruefe(hell(kalk) > 0.6 && fach[0] > 3 * fach[2] && tiefe(glewe, 15, 10) - tiefe(glewe, 11, 10) > 1.2, `Neustadt-Glewe, ${lage}: Das Haus ist nicht unten weiß und oben rot oder der Turm nicht rund (${zahl(kalk)}, ${zahl(fach)})`);
      for (const n of ['puijoKuopio', 'wehrkircheLahnau', 'kircheLanggoens', 'stKilianLuegde', 'weissesHausMarkkleeberg', 'abteikircheMeschede', 'kircheMogendorf', 'schelmenturmMonheim', 'schlossBroich', 'burgNeustadtGlewe']) {
        const punkte = von(n).flatMap(f => f.punkte);
        const [[x0, x1], [z0, z1]] = [0, 2].map(i => spanne(punkte, i));
        const halb = nachFoto[n].w / 2;
        pruefe(-x0 < halb + 1e-3 && x1 < halb + 1e-3, `${n}, ${lage}: reicht von ${x0.toFixed(2)} bis ${x1.toFixed(2)} m, angemeldet sind ±${halb}`);
        pruefe(z0 > -18.65 && z1 < 1e-3, `${n}, ${lage}: reicht in der Tiefe von ${z0.toFixed(2)} bis ${z1.toFixed(2)} m`);
      }
      // ---- Runde 11 vom selben Tag
      {
        // Alsdorf: Durch das Fachwerk des Förderturms sieht man den Himmel, die Halle hat gelbliche Felder zwischen roten Lisenen
        const anna = von('grubeAnnaAlsdorf');
        const durch = Array.from({ length: 60 }, (_, i) => strahl(anna, [-18.9 + (i % 10) * 0.5, 5.2 + Math.floor(i / 10) * 2.3, 40])).filter(s => !s.length).length;
        const [lisene, feld11] = [18.35, 20].map(x => farbe(anna, [x, 8.5, 40]));
        pruefe(durch > 12 && lisene[0] > 3 * lisene[2] && feld11[1] > 1.8 * lisene[1], `Alsdorf, ${lage}: Der Förderturm ist zu dicht (${durch} von 60) oder die Halle hat keine hellen Felder (${zahl(lisene)}, ${zahl(feld11)})`);
        // Bad Homburg: ein runder weißer Turm, sein Kranz ist rot, das Schloss gelb
        const homburg = von('weisserTurmHomburg');
        const [weiss11, kranz, schloss11] = [[-10.3, 20], [-10.3, 26.5], [16.9, 3.6]].map(([x, y]) => farbe(homburg, [x, y, 40]));
        pruefe(hell(weiss11) > 0.6 && kranz[0] > 3 * kranz[2] && schloss11[0] > 1.3 * schloss11[2] && tiefe(homburg, -10.3, 20) - tiefe(homburg, -7, 20) > 1, `Bad Homburg, ${lage}: Der Turm ist nicht rund und weiß oder sein Kranz nicht rot (${[weiss11, kranz, schloss11].map(zahl)})`);
        // Elend: eine weiße Kirche unter einem roten Dach, links das karminrote Haus
        const holz = von('holzkircheElend');
        const [bretter, pfanne, karmin] = [[1.2, 4], [1.2, 8], [-19.6, 2.8]].map(([x, y]) => farbe(holz, [x, y, 40]));
        pruefe(hell(bretter) > 0.6 && pfanne[0] > 2.5 * pfanne[2] && karmin[0] > 3 * karmin[1], `Elend, ${lage}: Kirche, Dach oder Holzhaus haben die falsche Farbe (${[bretter, pfanne, karmin].map(zahl)})`);
        // Elmshorn: Der Behälter lädt weit über den Schaft aus
        const elms = von('wasserturmElmshorn');
        pruefe(strahl(elms, [-3.9, 37, 40]).length > 0 && !strahl(elms, [-3.9, 27, 40]).length && farbe(elms, [1.5, 22.5, 40])[0] > 2.5 * farbe(elms, [1.5, 22.5, 40])[2], `Elmshorn, ${lage}: Der Behälter lädt nicht aus oder der Schaft ist nicht rot`);
        // Gründau: Der Turm ist aus gelblichem, das Schiff aus rotem Stein
        const berg11 = von('bergkircheGruendau');
        const [gelbstein, rotstein] = [[-16.6, 12.5], [0.4, 3.4]].map(([x, y]) => farbe(berg11, [x, y, 40]));
        pruefe(rotstein[0] > 2.4 * rotstein[2] && gelbstein[1] > 1.5 * rotstein[1], `Gründau, ${lage}: Turm und Schiff sind nicht aus verschiedenem Stein (${zahl(gelbstein)}, ${zahl(rotstein)})`);
        // Offenbach: hinter den Bögen der Laube liegt die Wand über einen Meter tiefer, alles ist rot
        const isen = von('isenburgerSchlossOffenbach');
        const laube = Array.from({ length: 40 }, (_, i) => tiefe(isen, -10 + i * 0.5, 2.6));
        const rot11 = farbe(isen, [-20, 9, 40]);
        pruefe(Math.max(...laube) - Math.min(...laube) > 1.5 && rot11[0] > 3 * rot11[2], `Offenbach, ${lage}: Die Bögen sind nicht offen oder die Wand ist nicht rot (${zahl(rot11)})`);
        // Schlüchtern: weißes Fachwerk unter einem roten Dach, der Turm daneben aus Stein
        const kloster = von('klosterSchluechtern');
        const [ziegel11, turm11] = [[11, 15.2], [-2.2, 14]].map(([x, y]) => farbe(kloster, [x, y, 40]));
        const fach11 = Array.from({ length: 30 }, (_, i) => hell(farbe(kloster, [5.5 + i * 0.4, 11.2, 40]))).filter(x => x > 0.55).length;
        pruefe(ziegel11[0] > 3 * ziegel11[2] && turm11[0] < 2.4 * turm11[2] && fach11 > 10, `Schlüchtern, ${lage}: Dach, Fachwerk oder Turm stimmen nicht (${zahl(ziegel11)}, ${zahl(turm11)}, ${fach11} von 30 weiß)`);
        // Schneverdingen: Schiff aus grauem Feldstein, Turm aus rotem Backstein, grüner Helm
        const peter = von('kircheSchneverdingen');
        const [feldstein, backstein, helm11] = [[3.2, 1.6], [-13.6, 6.5], [-11.9, 27]].map(([x, y]) => farbe(peter, [x, y, 40]));
        pruefe(feldstein[0] < 1.8 * feldstein[2] && backstein[0] > 3 * backstein[2] && helm11[1] > helm11[0] && hell(helm11) < 0.2, `Schneverdingen, ${lage}: Feldstein, Backstein oder Helm haben die falsche Farbe (${[feldstein, backstein, helm11].map(zahl)})`);
        // Titisee-Neustadt: Vor der Turmecke steht ein runder Treppenturm, am Fuß das Türmchen mit grünem Kupferhelm
        const jakob = von('muensterNeustadt');
        const kupfer11 = farbe(jakob, [12.1, 8.6, 40]);
        pruefe(tiefe(jakob, 13, 24.5) - tiefe(jakob, 15.1, 24.5) > 0.8 && kupfer11[1] > 1.3 * kupfer11[0], `Titisee-Neustadt, ${lage}: Treppenturm oder Kupferhelm fehlt (${zahl(kupfer11)})`);
        // Die Tür in der Vorhalle ist bis kurz über den Boden frei (Vorschlag von Codex zu den zwei Ausnahmen in erdgeschoss-test)
        const tuer11 = [0.3, 1.2, 2.2].map(y => tiefe(jakob, -11.2, y));
        pruefe(tuer11.every(z => Math.abs(z + 3.54) < 0.06), `Titisee-Neustadt, ${lage}: Vor der Tür in der Vorhalle steht etwas (${zahl(tuer11)})`);
        // Wächtersbach: Links und rechts steht je ein runder Turm weit vor der Wand
        const waecht = von('schlossWaechtersbach');
        pruefe([-15.3, 15.3].every(x => tiefe(waecht, x, 3.4) - tiefe(waecht, 0.3, 3.4) > 2 && tiefe(waecht, x, 3.4) - tiefe(waecht, x * 1.27, 3.4) > 1), `Wächtersbach, ${lage}: Die Ecktürme sind nicht rund oder stehen nicht vor (${[-15.3, 0.3, 15.3, 19.4].map(x => tiefe(waecht, x, 3.4).toFixed(2))})`);
        for (const n of ['grubeAnnaAlsdorf', 'weisserTurmHomburg', 'holzkircheElend', 'wasserturmElmshorn', 'bergkircheGruendau', 'isenburgerSchlossOffenbach', 'klosterSchluechtern', 'kircheSchneverdingen', 'muensterNeustadt', 'schlossWaechtersbach']) {
          const punkte = von(n).flatMap(f => f.punkte);
          const [[x0, x1], [z0, z1]] = [0, 2].map(i => spanne(punkte, i));
          const halb = nachFoto[n].w / 2;
          pruefe(-x0 < halb + 1e-3 && x1 < halb + 1e-3, `${n}, ${lage}: reicht von ${x0.toFixed(2)} bis ${x1.toFixed(2)} m, angemeldet sind ±${halb}`);
          pruefe(z0 > -18.65 && z1 < 1e-3, `${n}, ${lage}: reicht in der Tiefe von ${z0.toFixed(2)} bis ${z1.toFixed(2)} m`);
        }
      }
    }
  }
}

// ---- 16. Keine zwei Farben in derselben Ebene oder zu dicht hintereinander, von der Straße gesehen ------------------------------------
// In Gmund lagen die Stützen der Kaminhaube 4 cm hoch in der Wand des Kamins. buendig-test lässt je Wahrzeichen 0,35 m² durch und sieht nicht
// von unten hin, deshalb fiel das keiner Prüfung auf. Beim Bau von Runde 9 fand diese hier acht weitere Stellen an sieben Orten, die größte unter den Dächern
// von Schloss Dyck (308 Bildpunkte). Vorerst nur für die fünfzig Orte der Runden 7 bis 11 und für Kreuzlingen, Bühl,
// Clausthal-Zellerfeld und Dießen; an älteren liegt noch etwas.
// In Ismaning standen die Scheiben 5 mm vor dem Rahmen. Das sind zwei Ebenen, auf der Grafikkarte flackerten sie trotzdem ab etwa 130 m.
// Deshalb zählen auch Lagen, die keine 8,5 mm auseinander sind (BAUREGELN: 1 bis 2 cm). Zehn Bildpunkte bleiben für Beulen im Teig des Donuts
{
  const { flaechen, gesetzt, flimmern } = await import('./lib/ebenen.mjs');
  const { STREET } = await import('../src/world/kit/layout.js');
  const augen = Array.from({ length: 41 }, (_, i) => [STREET.eye, STREET.eyeY, i * 4 - 80]);
  for (const ort of ['Alsdorf', 'Arnhem', 'Bad Homburg vor der Höhe', 'Bühl', 'Clausthal-Zellerfeld', 'Dießen am Ammersee', 'Elend', 'Ellwangen', 'Elmshorn', 'Gründau', 'Offenbach am Main', 'Schlüchtern', 'Schneverdingen', 'Titisee-Neustadt', 'Wächtersbach', 'Eltville am Rhein', 'Erlensee', 'Essen', 'Flörsheim am Main', 'Fränkisch-Crumbach', 'Fredericksburg (Texas)', 'Friedrichshafen', 'Geiselwind', 'Gmund am Tegernsee', 'Hagen', 'Haunetal', 'Haverslev',
    'Hemmoor', 'Hermeskeil', 'Hirtshals', 'Idstein', 'Illertissen', 'Inglewood', 'Ismaning', 'Jettingen', 'Jüchen', 'Kehrig', 'Kranenburg', 'Kreuzlingen', 'Kuopio', 'Lahnau', 'Langgöns', 'Lügde', 'Markkleeberg', 'Meschede', 'Mogendorf', 'Molde', 'Monheim', 'Mülheim an der Ruhr', 'Neustadt-Glewe', 'Petersberg', 'Romanshorn', 'Santa Monica', 'Siegen']) for (const fern of [false, true]) {
    const tris = gesetzt(flaechen(kit.landmarks.geo('platz-' + ort, fern)), { x: 32, ry: -Math.PI / 2 });
    for (const [spalt, grenze, was] of [[0.0003, 1, 'liegen in derselben Ebene'], [0.0085, 10, 'liegen keine 8,5 mm auseinander']]) {
      const { px, wo } = flimmern(tris, augen, STREET.top, spalt);
      pruefe(px < grenze, `${ort}, ${fern ? 'fern' : 'nah'}: Zwei Farben ${was}, ${px.toFixed(1)} Bildpunkte, die größte Stelle bei ${wo}`);
    }
  }

  // Die älteren Ortsbilder aus #680 prüfen wir hier auf Farben in derselben Ebene. Dünne Farbschichten kommen dort noch vor.
  for (const ort of ['Langen', 'Warschau', 'Schweinfurt', 'Wurzen', 'Arles', 'Vatikanstadt', 'Bischofsheim in der Rhön', 'Koblenz', 'Gera', 'Bocholt', 'Bayreuth', 'Paderborn']) for (const fern of [false, true]) {
    const tris = gesetzt(flaechen(kit.landmarks.geo('platz-' + ort, fern)), { x: 32, ry: -Math.PI / 2 });
    const { px, wo } = flimmern(tris, augen, STREET.top, 0.0003);
    pruefe(px < 1, `${ort}, ${fern ? 'fern' : 'nah'}: Zwei Farben liegen in derselben Ebene, ${px.toFixed(1)} Bildpunkte, die größte Stelle bei ${wo}`);
  }

  // Fünf Stellen, die auf der Grafikkarte trotzdem sprangen: In 200 m Entfernung trennt sie nur noch Lagen, die mehr als 5 mm auseinander sind.
  // Ein Strahl trifft die vorderen Flächen der Reihe nach, in den ersten 12 cm müssen verschiedene Farben 2 cm auseinander liegen
  const lagen = (tris, von, r) => tris.flatMap(({ p, n, c }) => {
    const d = n[0] * r[0] + n[1] * r[1] + n[2] * r[2];
    if (d > -0.02) return [];
    const weit = [0, 1, 2].reduce((a, k) => a + (p[0][k] - von[k]) * n[k], 0) / d;
    const q = von.map((v, k) => v + r[k] * weit);
    const drin = p.every((a, i) => {
      const [e, w] = [p[(i + 1) % 3], q].map(s => s.map((v, k) => v - a[k]));
      return (e[1] * w[2] - e[2] * w[1]) * n[0] + (e[2] * w[0] - e[0] * w[2]) * n[1] + (e[0] * w[1] - e[1] * w[0]) * n[2] > -1e-9;
    });
    return weit > 0 && drin ? [{ weit, farbe: [...c.slice(0, 3)] }] : [];
  }).sort((a, b) => a.weit - b.weit);
  const gleich = (a, b) => a.farbe.every((v, k) => Math.abs(v - b.farbe[k]) < 0.02);
  const [rechts, links, vorn, hinab] = [[-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, -1, 0]];
  const schall = [13.9, 14.33, 14.8, 15.3];
  const bogen = [21.8, 22.7, 23.6];
  const giebel = [[13.2, -7.03], [14.1, -7.03], [13, -3.97], [13, -9.97]];
  for (const fern of [false, true]) {
    for (const [ort, was, punkte, r] of [
      ['Warschau', 'Tür und Fenster zur Gasse', [[40, 0.91, -5.62], [40, 1.21, -1.53], [40, 1.57, -3.03], [40, 1.57, -4.13], [40, 1.21, -9.03]], rechts],
      ['Wurzen', 'Schallfenster rechts', schall.map(y => [40, y, -0.33]), rechts],
      ['Wurzen', 'Schallfenster links', schall.map(y => [-40, y, -0.33]), links],
      ['Wurzen', 'Schallfenster vorn', schall.map(y => [11.43, y, 40]), vorn],
      ['Arles', 'Blinder Bogen rechts', bogen.map(y => [40, y, -8.03]), rechts],
      ['Arles', 'Blinder Bogen links', bogen.map(y => [-40, y, -8.03]), links],
      ['Bocholt', 'Giebelfenster rechts', giebel.map(([y, z]) => [40, y, z]), rechts],
      ['Bocholt', 'Giebelfenster links', giebel.map(([y, z]) => [-40, y, z]), links]]) {
      const tris = flaechen(kit.landmarks.geo('platz-' + ort, fern));
      for (const von of punkte) {
        const l = lagen(tris, von, r).filter((a, _, alle) => a.weit < alle[0].weit + 0.12);
        const spalt = l.slice(1).flatMap((b, i) => (gleich(l[i], b) ? [] : [b.weit - l[i].weit]));
        pruefe(spalt.length && Math.min(...spalt) > 0.02, `${ort}, ${fern ? 'fern' : 'nah'}, ${was} bei ${von.join(' / ')}: Lagen nur ${spalt.map(s => (s * 1000).toFixed(1)).join(', ') || 'eine Farbe, keine'} mm auseinander`);
      }
    }
    // Langen: Am Knick liegt das Dach auf beiden Seiten mindestens 5 cm über der Wand
    const langen = flaechen(kit.landmarks.geo('platz-Langen', fern));
    for (const s of [-1, 1]) for (const z of [-7.9, -5.03]) {
      const [dach, wand] = lagen(langen, [19.2 + s * 3.14, 9, z], hinab);
      pruefe(dach.farbe[0] > 3 * dach.farbe[2] && wand.weit - dach.weit > 0.05, `Langen, ${fern ? 'fern' : 'nah'}: Die Wand ragt am Knick ${s < 0 ? 'links' : 'rechts'} durch das Dach`);
    }
  }
}
// In Bühl und Dießen lagen die Scheiben am Turm 10 mm vor ihrem Rahmen und sprangen zwischen 220 und 180 m (am Gerät 22 und 3 von 992 Bildpaaren).
// So weit weg sieht der ankommende Wagen nur die Seite des Turms, dort brauchen matte Lagen 12 mm.
{
  const { flaechen, gesetzt, flimmern } = await import('./lib/ebenen.mjs');
  const { STREET } = await import('../src/world/kit/layout.js');
  const augen = [150, 175, 200, 225].map(z => [STREET.eye, STREET.eyeY, z]);
  for (const ort of ['Bühl', 'Clausthal-Zellerfeld', 'Dießen am Ammersee']) for (const fern of [false, true]) {
    const matt = gesetzt(flaechen(kit.landmarks.geo('platz-' + ort, fern)), { x: 32, ry: -Math.PI / 2 }).filter(t => !t.g);
    const { px, wo } = flimmern(matt, augen, STREET.top, 0.0119);
    pruefe(px < 1, `${ort}, ${fern ? 'fern' : 'nah'}: Matte Lagen liegen für den ankommenden Wagen keine 12 mm auseinander, ${px.toFixed(1)} Bildpunkte, die größte Stelle bei ${wo}`);
  }
}
// Sprossen vor Glas: Die Karte zieht glänzende Flächen zwei Tiefenstufen vor (FRONT in citycore.js), in 200 m sind das 1 cm. In Kreuzlingen
// standen die Sprossen 11 mm vor dem Glas und flimmerten zwischen 220 und 150 m. Gerade Flächen, die Glas verdecken, stehen am fertigen Modell 3 cm davor
{
  const { flaechen } = await import('./lib/ebenen.mjs');
  const kasten = p => [0, 1, 2].map(k => spanne(p, k));
  for (const ort of ['Alsdorf', 'Bad Homburg vor der Höhe', 'Bühl', 'Clausthal-Zellerfeld', 'Dießen am Ammersee', 'Elend', 'Elmshorn', 'Gründau', 'Jettingen', 'Kreuzlingen', 'Kuopio', 'Lahnau', 'Langgöns', 'Lügde', 'Markkleeberg', 'Meschede', 'Mogendorf', 'Monheim', 'Mülheim an der Ruhr', 'Neustadt-Glewe', 'Offenbach am Main', 'Schlüchtern', 'Schneverdingen', 'Titisee-Neustadt', 'Wächtersbach']) for (const fern of [false, true]) {
    const gerade = flaechen(kit.landmarks.geo('platz-' + ort, fern)).filter(t => Math.max(...t.n.map(Math.abs)) > 0.9999).map(t => ({ ...t, achse: t.n.findIndex(v => Math.abs(v) > 0.9), kasten: kasten(t.p) }));
    const glas = gerade.filter(t => t.g === 1);
    const knapp = gerade.filter(t => !t.g && glas.some(g => {
      const weit = (t.p[0][g.achse] - g.p[0][g.achse]) * g.n[g.achse];
      return g.achse === t.achse && g.n[g.achse] * t.n[g.achse] > 0 && weit > 0 && weit < 0.0295 && [0, 1, 2].every(k => k === g.achse || Math.min(t.kasten[k][1], g.kasten[k][1]) - Math.max(t.kasten[k][0], g.kasten[k][0]) > 0.01);
    }));
    pruefe(!knapp.length, `${ort}, ${fern ? 'fern' : 'nah'}: ${knapp.length} Dreiecke stehen keine 3 cm vor dem Glas, eines bei ${knapp[0]?.p[0].map(v => v.toFixed(2)).join(' / ')}`);
  }
}

// ---- 17. Dachecken -------------------------------------------------------------------------------------------------------------
// vier war in neun Dateien ein Achteck: Siebzehn Orten fehlten am Turm die Dachecken, 17 % der Fläche. Jetzt gibt es acht und vier einmal
{
  const { acht, vier } = await import('../src/world/kit/wahrzeichen-formen.js');
  const flaeche = ring => ring.reduce((s, [x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * z; }, 0) / 2;
  for (const [r, x, z] of [[1, 0, 0], [4.2, 0, 0], [3.05, -18.3, -8.6], [2.35, 8.4, -13.2]]) {
    const ring = vier(r, x, z);
    for (const a of [-1, 1]) for (const c of [-1, 1]) pruefe(ring.filter(([u, v]) => Math.hypot(u - x - a * r, v - z - c * r) < 0.03 * r).length === 2, `vier(${r}, ${x}, ${z}): An der Ecke ${a} / ${c} liegen keine zwei Punkte`);
    pruefe(Math.abs(flaeche(ring) / (4 * r * r) - 1) < 0.001, `vier(${r}, ${x}, ${z}): ${flaeche(ring).toFixed(3)} statt ${(4 * r * r).toFixed(3)} m²`);
    pruefe(ring.length === 8 && acht(r, x, z).every(([u, v], i) => (u - x) * (ring[i][0] - x) + (v - z) * (ring[i][1] - z) > 0.9 * Math.hypot(u - x, v - z) * Math.hypot(ring[i][0] - x, ring[i][1] - z)), `vier(${r}, ${x}, ${z}): Die Punkte liegen nicht in derselben Reihenfolge wie bei acht`);
  }
  // am fertigen Turm: Mitte, halbe Seite und Höhe der Traufe
  const tuerme = {
    burgEltville: [7, -9.2, 5.5, 27.56], kircheFraenkischCrumbach: [-5.6, -12.6, 2.85, 15.15], stBurkardGeiselwind: [-7.8, -15, 3.05, 20.17], kircheHemmoor: [9.7, -6.1, 2.78, 17.44],
    kircheHaunetal: [14.8, -9.2, 3.9, 15.1], rathausBuehl: [9.4, -9.3, 2.95, 17.3], marktkircheClausthal: [-18.3, -8.6, 3.05, 10.9], marienmuenster: [8.4, -13.2, 2.95, 32.95],
    nikolaikircheSiegen: [0, -6.5, 4.2, 34.04], stGallusFloersheim: [-11.4, -10.2, 3.95, 29.62], liobakirchePetersberg: [-14.6, -11.2, 4.2, 19.74], kircheLanggoens: [6.6, -13, 4.5, 15.7],
    // seit dem 2.1.2027 auch diese fünf, einige haben mehrere Türme oder zwei Dächer übereinander
    rathausSchriesheim: [[-1.2, -7.1, 1.42, 19.82], [-1.2, -7.1, 0.86, 21.72]], stiftskirche: [-9.4, -9.6, 3.1, 24.65], wendalinus: [[-5.1, -5.4, 1.95, 22.2], [5.1, -5.4, 1.95, 22.2], [0, -5.4, 3.35, 27.7]],
    kirchenBurghaun: [[8.1, -14.2, 3.35, 23.05], [-9.4, -13.4, 3, 15.45]], pfarrkircheMellieha: [-8.4, 8.4].flatMap(x => [[x, -5.1, 2.3, 24.54], [x, -5.1, 1.3, 27.75]]),
    // und die übrigen, die immer vier Ecken hatten
    bergkircheGruendau: [-14.9, -11.25, 4.45, 20.95], klosterSchluechtern: [[-2.6, -9.4, 3.94, 27.6], [-19.2, -14.7, 2.84, 18.5]], holzkircheElend: [10.3, -7.6, 2.45, 13.2],
    kircheSchneverdingen: [-11.7, -11.3, 3.95, 9.3], muensterNeustadt: [[-1.6, -12.95, 0.72, 19.9], [17.1, -9.2, 3.62, 29.66]],
  };
  const strich = new THREE.Ray();
  const [A, B, C, ziel] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  for (const [name, orte17] of Object.entries(tuerme)) for (const [x, z, halb, y0] of Array.isArray(orte17[0]) ? orte17 : [orte17]) for (const lod of [0, 1]) {
    const lage = `${name} (${x}), ${lod ? 'fern' : 'nah'}`;
    const b = new Bau({ lod });
    nachFoto[name].bau(b);
    // die fertigen Dreiecke, wie sie auf die Grafikkarte gehen
    const dreiecke = ['F', 'G', 'W', 'R', 'T', 'L'].flatMap(k => {
      const p = b[k]?.geometry?.()?.attributes.position.array ?? [];
      return Array.from({ length: p.length / 9 }, (_, i) => [0, 3, 6].map(j => [...p.subarray(9 * i + j, 9 * i + j + 3)]));
    });
    /** Erster Treffer: seine Höhe und ob das Dreieck dem Strahl die Vorderseite zeigt. */
    const treffer = (menge, von, nach) => {
      strich.set(A.set(...von).clone(), B.set(...nach).clone().normalize());
      let bester = null;
      for (const d of menge) {
        [A, B, C].forEach((q, k) => q.set(...d[k]));
        if (!strich.intersectTriangle(A, B, C, false, ziel)) continue;
        const weit = ziel.distanceTo(strich.origin);
        if (!bester || weit < bester.weit) bester = { weit, y: ziel.y, vorn: B.sub(A).cross(C.sub(A)).dot(strich.direction) < 0 };
      }
      return bester;
    };
    // nur das Dach selbst: In St. Goar traf der Strahl sonst das Gesims daneben, und das alte Achteck blieb unbemerkt (Codex, 2.1.2027)
    const dach = dreiecke.filter(d => d.every(([u, v, w]) => v > y0 - 0.06 && Math.abs(u - x) < halb + 0.05 && Math.abs(w - z) < halb + 0.05)); // (ohne die Zinnen davor)
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      const oben = treffer(dach, [x + a * halb * 0.98, 90, z + c * halb * 0.98], [0, -1, 0]);
      pruefe(oben?.vorn && oben.y > y0 - 0.02, `${lage}: An der Ecke ${a} / ${c} ist kein Dach, der Strahl ${oben ? `endet bei ${oben.y.toFixed(2)}` : 'trifft keins'} statt über ${y0} m`);
    }
    // Übergang zum Achteck: ringsum geschlossen, überall die Außenseite, kein entartetes Dreieck
    const klein = dach.filter(d => { [A, B, C].forEach((q, k) => q.set(...d[k])); return B.sub(A).cross(C.sub(A)).length() < 2e-6; });
    pruefe(!klein.length, `${lage}: ${klein.length} entartete Dreiecke im Dach`);
    const offen = [];
    for (let i = 0; i < 40; i++) for (const h of [0.08, 0.5, 1, 1.5, 2]) {
      const [u, w] = [Math.cos((i + 0.37) * Math.PI / 20), Math.sin((i + 0.37) * Math.PI / 20)];
      if (!treffer(dach, [x + u * 15, y0 + h, z + w * 15], [-u, 0, -w])?.vorn) offen.push([i, h]);
    }
    pruefe(!offen.length, `${lage}: Das Dach ist an ${offen.length} von 200 Stellen offen oder verdreht (${offen.slice(0, 4).join(' | ')})`);
  }
}

// ---- 18. Quelltext -------------------------------------------------------------------------------------------------------------
const lies = name => readFileSync(new URL(`../src/world/kit/${name}`, import.meta.url), 'utf8');
const orte = lies('ortsbilder.js');
pruefe(/import \{[^}]*segel[^}]*wasserfall[^}]*\} from '\.\/ortsbild-wasser\.js'/.test(orte), 'ortsbilder.js holt Schiffe und Wasserfälle aus ortsbild-wasser.js');
pruefe(!/export (?:const|function) segel/.test(lies('ortsbild-motive.js')), 'kein zweites Schiff in ortsbild-motive.js');
console.log(`Platzmotive: ${gezaehlt} Prüfungen grün.`);
