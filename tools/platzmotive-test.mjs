// Fachwerk, Schiffe und Wasserfälle am Brunnenplatz (Durchsicht aller Orte am 30.12.2026, #672). Ohne Grafikkarte:
//  1. Fachwerkhaus (ortsbild-bau.js): Kein Balken läuft über ein Fenster, jeder stößt mit beiden Enden an einen anderen.
//     An rund 50 Orten kreuzten die Eckstreben die äußeren Fenster, und im Giebel hingen zwei Balken frei in der Fläche.
//  2. Giebelhaus: Wand und Giebel sind ein Körper. Zwischen zweien blitzte auf Höhe der Traufe eine punktierte Naht.
//  3. Schiff (ortsbild-wasser.js): Sein Rumpf liegt ganz im Hafenbecken, taucht ein, und rundum bleibt Wasser. Vorher lag unter
//     jedem Schiff eine blaue Platte, schmaler als der Rumpf.
//  4. Wasserfall: Das Wasser läuft oben über die Kante und unten ins Becken, liegt überall vor dem Fels und zeigt nach vorn.
//     Vorher standen vier Säulen mit blauen Kegeln da.
//  5. In ortsbilder.js gibt es Schiffe und Wasserfälle nur noch aus ortsbild-wasser.js.
//   node tools/platzmotive-test.mjs
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { Bau } = await import('../src/world/kit/citycore.js');
const { PAL } = await import('../src/world/kit/palette.js');
const { haus } = await import('../src/world/kit/ortsbild-bau.js');
const { segel, wasserfall } = await import('../src/world/kit/ortsbild-wasser.js');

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

// ---- 5. Quelltext -------------------------------------------------------------------------------------------------------------
const lies = name => readFileSync(new URL(`../src/world/kit/${name}`, import.meta.url), 'utf8');
const orte = lies('ortsbilder.js');
pruefe(/import \{[^}]*segel[^}]*wasserfall[^}]*\} from '\.\/ortsbild-wasser\.js'/.test(orte), 'ortsbilder.js holt Schiffe und Wasserfälle aus ortsbild-wasser.js');
pruefe(!/export (?:const|function) segel/.test(lies('ortsbild-motive.js')), 'kein zweites Schiff in ortsbild-motive.js');
console.log(`Platzmotive: ${gezaehlt} Prüfungen grün.`);
