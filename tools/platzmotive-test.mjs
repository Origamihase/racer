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
//  7. In ortsbilder.js gibt es Schiffe und Wasserfälle nur noch aus ortsbild-wasser.js.
//   node tools/platzmotive-test.mjs
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { Bau } = await import('../src/world/kit/citycore.js');
const { PAL, STEIN } = await import('../src/world/kit/palette.js');
const { grazerUhr } = await import('../src/world/kit/ortsbild-motive.js');
const { haus } = await import('../src/world/kit/ortsbild-bau.js');
const { segel, wasserfall } = await import('../src/world/kit/ortsbild-wasser.js');
const berge = await import('../src/world/kit/ortsbild-fels.js');
const { donauufer } = await import('../src/world/kit/ortsbild-regensburg.js');
const burgen = await import('../src/world/kit/ortsbild-burgberge.js');
const { turm } = await import('../src/world/kit/ortsbild-bau.js');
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
  // der Sattel: zwei Höhen, dazwischen gut ein Zehntel tiefer, aber keine Lücke
  cerroSilla: h => {
    const [a, e] = [hoechste(teilVon(h, 0, 0.45)), hoechste(teilVon(h, 0.55, 1))];
    const tal = tiefste(h.slice(h.indexOf(a), h.lastIndexOf(e) + 1));
    return Math.min(a, e) - tal > 0.1 * hoechste(h) && tal > 0.5 * hoechste(h);
  },
  // eine Kuppe voller Häuser, in der Mitte die Burg
  eze: h => stufen(h) >= 3 && hoechste(teilVon(h, 0.4, 0.7)) === hoechste(h) && h[2] < 0.4 * hoechste(h) && h[37] < 0.45 * hoechste(h),
  // eine geschlossene Wand über der ganzen Breite
  petra: h => tiefste(teilVon(h, 0.05, 0.95)) > 0.7 * hoechste(h),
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
  // Laboe: oben schmal, unten weit ausschwingend, die Kante dazwischen hohl und nicht gerade
  const ehren = h => {
    const breite = y => h.filter(z => z > y).length;
    const [oben, mitte, unten] = [breite(28), breite(11), breite(3.6)];
    return hoechste(h) > 36 && oben <= 6 && unten >= 2.5 * oben && mitte < (oben + unten) / 2 && mitte > oben;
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
}

// ---- 7. Quelltext -------------------------------------------------------------------------------------------------------------
const lies = name => readFileSync(new URL(`../src/world/kit/${name}`, import.meta.url), 'utf8');
const orte = lies('ortsbilder.js');
pruefe(/import \{[^}]*segel[^}]*wasserfall[^}]*\} from '\.\/ortsbild-wasser\.js'/.test(orte), 'ortsbilder.js holt Schiffe und Wasserfälle aus ortsbild-wasser.js');
pruefe(!/export (?:const|function) segel/.test(lies('ortsbild-motive.js')), 'kein zweites Schiff in ortsbild-motive.js');
console.log(`Platzmotive: ${gezaehlt} Prüfungen grün.`);
