// Prüfstand für die Außenhaut des Tesla (Wunsch des Eigentümers, 22.12.2026: „Der Tesla von Mini Adam sieht noch nicht
// optimal aus.“).
//   node tools/tesla-test.mjs
// Die Außenhaut entsteht aus einer Formel (models/teslaForm.js), Bleche, Scheiben, Leuchten und Fugen sind Ausschnitte
// davon (teslaAussen.js, teslaTeile.js). Geprüft wird das gebaute Modell ohne Grafikkarte:
//  1. Aufwand: nicht mehr Ecken, Dreiecke, Zeichenaufrufe und Schatten als vor dem Umbau.
//  2. Die Netze sind heil: keine ungültige Zahl, links und rechts gleich, in der Mitte kein Spalt, und keine schmale Wand an
//     der Kante des Blechs ist blank (dort stünden einzelne helle Punkte).
//  3. Die Maße des Vorbilds (Model 3, Baujahr 2021).
//  4. Keine Löcher: Von außen trifft der Blick überall zuerst eine Vorderseite (Rückseiten zeichnet das Spiel nicht, dort
//     sähe man hindurch), und neben jeder Kante im Lack liegt gleich etwas darunter (beim Bau blitzten rund um die Leuchten
//     helle Punkte durch), auch flach über die Scheiben gesehen und im Rad. Teile, die sich eine Ecke mit dem Blech teilen,
//     verformen sich mit ihm: auch mit Dellen keine Ritze. Und hinter einer Scheibe steht kein zweites Glas, das zur Kamera
//     zeigt: Es wäre über das vordere gemalt.
//  5. Der Innenraum ragt nirgends durch Blech und Glas oder in die Radkästen, und durch die Scheiben gesehen ist er rundum
//     zu. Nichts steht vor dem Tagfahrlicht, und jede Fuge ist ein durchgehender Strich, an der Heckscheibe bis in die
//     Ecken, an den Leuchten genau bis an ihren Rand.
//  6. Leuchten: Bremse, Rückfahrlicht und Blinker schalten die richtige Seite im Takt der anderen Wagen. Der Bildschirm im
//     Wagen ist auch von außen nachts dunkel wie im Cockpit.
//  7. Was sich im Lack spiegelt (gerechnet mit dem Text des Shaders): am Rand Bäume und Häuser, oben Himmel, keine harte
//     Kante in der Mitte des Wagens, keine einzelnen Baumkronen als braune Flecken auf der Haube und als gezackter Rand an
//     den Ecken von Bug und Heck, an den Türen zieht es beim Fahren vorbei, nachts leuchten die Lampen darin, und es bleibt
//     genug Himmel, dass man auch ohne Lampen seine Form sieht.
//  8. Glattes Blech: In der Flanke ist kein Knick, über den Radläufen steht keine Beule, die Stoßfänger sind neben den Rädern
//     nicht hohl, und zwischen den Ecken des Netzes weicht die Normale kaum von der Form ab, auch nicht an der Abrisskante.
//     Schwarzer Lack zeigt jede Welle doppelt.
//  9. Der Umbau verschiebt keine Zahl aus der Zufallsfolge des Spiels.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { installDom } from './lib/fakedom.mjs';
import { rechner } from './lib/glsl.mjs';

installDom();
let wuerfe = 0;
const wurf = Math.random;
Math.random = () => {
  wuerfe++;
  return wurf();
};
const { buildTesla, TESLA } = await import('../src/models/tesla.js');
const { L, ACHSE, ACHSE_Y, LAUF_R, form, kamm, normale, uToZ } = await import('../src/models/teslaForm.js');
const { raender, LAMPE_V, LAMPE_H, R_OBEN, R_LAMPE, R_ACHSE, EINLASS } = await import('../src/models/teslaAussen.js');
const { BLINK_HZ, STOFF } = await import('../src/models/teslaStoff.js');
const { LIGHTS } = await import('../src/models/vehicles.js');
const { TeslaDamage } = await import('../src/models/damage-fx.js');
const { SPIEGELUNG_NACHT } = await import('../src/game/tageszeit.js');
const { ANZEIGE } = await import('../src/models/teslaCabin.js');

let checks = 0;
let fails = 0;
const ok = (gut, msg) => {
  checks++;
  if (!gut) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
  return gut;
};
const V = THREE.Vector3;
const cm = (m) => (m * 100).toFixed(1) + ' cm';
const ort = (p) => `(${p.x.toFixed(2)} | ${p.y.toFixed(2)} | ${(p.z + L / 2).toFixed(2)} m hinter dem Bug)`;

wuerfe = 0;
const tesla = buildTesla();
const gezogen = wuerfe;
const { root, damageHooks } = tesla;
root.updateMatrixWorld(true);
const [lack, teile, licht, , glas] = damageHooks.netze;

// --- 1. Aufwand ---------------------------------------------------------------------------------------------------------
{
  // Der Wagen vor dem Umbau (22.12.2026): 89.697 Ecken, 94.127 Dreiecke, 51 Aufrufe, 83.787 Dreiecke im Schatten. Er steht
  // in jedem Bild von außen, in jedem Titelbild und in der Schattenkarte. Wer mehr braucht, sagt im PR, wofür.
  const GRENZE = { ecken: 62000, dreiecke: 94000, aufrufe: 42, schatten: 76000 };
  const ist = { ecken: 0, dreiecke: 0, aufrufe: 0, schatten: 0 };
  root.traverseVisible((o) => {
    if (!o.isMesh) return;
    const n = o.geometry.attributes.position.count;
    const d = (o.geometry.index ? o.geometry.index.count : n) / 3;
    ist.ecken += n;
    ist.dreiecke += d;
    ist.aufrufe++;
    if (o.castShadow) ist.schatten += d;
  });
  for (const k of Object.keys(GRENZE)) ok(ist[k] <= GRENZE[k], `Aufwand: ${ist[k]} ${k}, erlaubt sind ${GRENZE[k]}`);
  console.log(`1. Aufwand: ${ist.ecken} Ecken, ${ist.dreiecke} Dreiecke, ${ist.aufrufe} Zeichenaufrufe, ${ist.schatten} Dreiecke im Schatten`);
}

// --- 2. Heile Netze -----------------------------------------------------------------------------------------------------
const dreiecke = (m, f) => {
  const P = m.geometry.attributes.position;
  const I = m.geometry.index;
  const v = [new V(), new V(), new V()];
  for (let k = 0; k < I.count; k += 3) {
    const i = [I.getX(k), I.getX(k + 1), I.getX(k + 2)];
    f(v.map((q, j) => q.fromBufferAttribute(P, i[j]).applyMatrix4(m.matrixWorld)), i);
  }
};
{
  const n = new V();
  const alle = { Blech: lack, Teile: teile, Leuchten: licht, Glas: glas, Spiegel: damageHooks.mirrors[0], Spiegelglas: damageHooks.mirrors[1], Rad: tesla.wheels[1].children[0] };
  for (const [name, m] of Object.entries(alle)) {
    const { position: P, normal: N } = m.geometry.attributes;
    for (const [w, A] of Object.entries(m.geometry.attributes)) ok(A.array.every(Number.isFinite), `${name}: ungültige Zahl in ${w}`);
    let kurz = 0;
    for (let i = 0; i < N.count; i++) if (Math.abs(n.fromBufferAttribute(N, i).length() - 1) > 0.01) kurz++;
    ok(!kurz, `${name}: ${kurz} Normalen haben nicht die Länge 1`);
    if (name === 'Rad') continue;
    // In der Mitte stoßen beide Hälften genau aneinander (die Fugen waren dort schräg abgeschnitten, ein heller Punkt blieb)
    let daneben = 0;
    for (let i = 0; i < P.count; i++) if (P.getX(i) && Math.abs(P.getX(i)) < 0.003) daneben++;
    ok(!daneben, `${name}: ${daneben} Ecken liegen knapp neben der Mitte des Wagens, dort klafft es`);
    const da = new Set();
    const s = (x, y, z) => `${Math.round(x * 1e5) || 0},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
    for (let i = 0; i < P.count; i++) da.add(s(P.getX(i), P.getY(i), P.getZ(i)));
    const allein = [];
    for (let i = 0; i < P.count; i++) if (!da.has(s(-P.getX(i), P.getY(i), P.getZ(i)))) allein.push(new V().fromBufferAttribute(P, i));
    // nur links: die Fuge der Ladeklappe
    ok(allein.every((p) => name === 'Teile' && p.x < -0.8 && Math.abs(p.z - uToZ(4.2)) < 0.08), `${name}: links und rechts verschieden, etwa bei ${allein.slice(0, 2).map(ort).join(' und ')}`);
  }
  // Schaut eine Fläche nach außen, dann auch jede ihrer Ecken: Die Normale einer Ecke der Heckschürze zeigte zur Seite nach oben,
  // dort stand in der tiefen Sonne ein heller Fleck (gefunden am 23.12.2026). Ecken am Blech haben dessen Normale.
  const stelle = (P, i) => [P.getX(i), P.getY(i), P.getZ(i)].map((q) => Math.round(q * 1e5)).join();
  const blech = new Set(Array.from({ length: lack.geometry.attributes.position.count }, (_, i) => stelle(lack.geometry.attributes.position, i)));
  const [p, f, e] = [new V(), new V(), new V()];
  let geprueft = 0;
  for (const [name, m] of Object.entries(alle)) {
    if (name === 'Rad') continue;
    const { position: P, normal: N } = m.geometry.attributes;
    const mittel = Array.from({ length: P.count }, () => new V());
    dreiecke(m, ([a, b, c], I) => {
      f.crossVectors(p.subVectors(b, a), e.subVectors(c, a));
      for (const i of I) mittel[i].add(f);
    });
    const schief = [];
    mittel.forEach((g, i) => {
      if (g.lengthSq() < 1e-14 || (m !== lack && blech.has(stelle(P, i)))) return;
      p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      normale(form, p.z + L / 2, Math.abs(p.x), p.y, e);
      if (p.x < 0) e.x *= -1;
      if (g.normalize().dot(e) < 0.3) return; // eine Wand im Inneren oder die Rückseite
      geprueft++;
      if (n.fromBufferAttribute(N, i).transformDirection(m.matrixWorld).dot(g) < 0.5) schief.push(p.clone());
    });
    ok(!schief.length, `${name}: ${schief.length} Ecken schauen mehr als 60° an ihrer Fläche vorbei, etwa bei ${schief.slice(0, 2).map(ort).join(' und ')}`);
  }
  ok(geprueft > 10000, `Normalen: nur ${geprueft} Ecken schauen nach außen`);
  // Eine Wand, die am Blech beginnt, hat dort dessen Normale und dreht sie auf ein, zwei Zentimetern zu ihrer eigenen. Blank
  // spiegelt so ein Streifen alles vom Boden bis zum Himmel: Rund um das hintere Kennzeichen standen einzelne helle Bildpunkte
  // (gefunden am 23.12.2026)
  const { position: P, normal: N, stoff: S } = teile.geometry.attributes;
  const [waende, blank] = [[], []];
  dreiecke(teile, ([a], I) => {
    if (!I.some((i) => blech.has(stelle(P, i)))) return;
    const [u, v, w] = I.map((i) => new V().fromBufferAttribute(N, i));
    if (Math.min(u.dot(v), v.dot(w), w.dot(u)) > Math.SQRT1_2) return;
    waende.push(a);
    if (I.some((i) => S.getX(i) < 0.25)) blank.push(a.clone());
  });
  ok(!blank.length, `Teile: ${blank.length} schmale Wände an der Kante des Blechs sind blank, etwa bei ${blank.slice(0, 2).map(ort).join(' und ')}`);
  ok(waende.length > 200, `Teile: nur ${waende.length} schmale Wände an der Kante des Blechs gefunden`);
}

// --- 3. Maße ------------------------------------------------------------------------------------------------------------
{
  const b = new THREE.Box3().setFromObject(lack).union(new THREE.Box3().setFromObject(glas));
  for (const [was, ist, soll] of [['Länge', b.max.z - b.min.z, 4.694], ['Breite ohne Spiegel', b.max.x - b.min.x, 1.849], ['Höhe', b.max.y, 1.443], ['Radstand', TESLA.rearAxleZ - TESLA.frontAxleZ, 2.875]]) {
    ok(Math.abs(ist - soll) < 0.025, `${was}: ${ist.toFixed(3)} m, das Vorbild hat ${soll} m`);
  }
  // Der Lufteinlass endet schräg, nicht senkrecht abgeschnitten
  const { pkt } = raender();
  const [oben, unten] = [pkt[EINLASS][R_ACHSE + 1], pkt[EINLASS][R_ACHSE + 2]];
  ok(oben.x - unten.x > 0.5 * (oben.y - unten.y), `Lufteinlass: Sein Ende ist nur um ${cm(oben.x - unten.x)} schräg`);
}

// --- Strahlen gegen die Netze -------------------------------------------------------------------------------------------
/** Sucht den ersten Treffer eines Strahls: Die Dreiecke liegen in Würfeln von WUERFEL Metern. */
const WUERFEL = 0.05;
class Feld {
  constructor() {
    this.zellen = new Map();
    this.ray = new THREE.Ray();
    this.h = new V();
  }

  dazu(m) {
    const f = (x) => Math.floor(x / WUERFEL);
    dreiecke(m, (v) => {
      const w = v.map((q) => q.clone());
      const { min, max } = new THREE.Box3().setFromPoints(w);
      for (let x = f(min.x); x <= f(max.x); x++) for (let y = f(min.y); y <= f(max.y); y++) for (let z = f(min.z); z <= f(max.z); z++) {
        const s = `${x},${y},${z}`;
        if (!this.zellen.has(s)) this.zellen.set(s, []);
        this.zellen.get(s).push(w);
      }
    });
    return this;
  }

  /** Weg von o in Richtung d bis zum ersten Dreieck (oder zur ersten Vorderseite), Infinity ab lang Metern. */
  weg(o, d, lang, vorn = false) {
    const { ray, h, zellen } = this;
    ray.origin.copy(o);
    ray.direction.copy(d);
    let best = Infinity;
    let zuletzt = '';
    for (let s = 0; s <= lang + WUERFEL && best > s - 2 * WUERFEL; s += WUERFEL / 12) {
      h.copy(o).addScaledVector(d, s);
      const z = `${Math.floor(h.x / WUERFEL)},${Math.floor(h.y / WUERFEL)},${Math.floor(h.z / WUERFEL)}`;
      if (z === zuletzt) continue;
      zuletzt = z;
      for (const v of zellen.get(z) || []) if (ray.intersectTriangle(v[0], v[1], v[2], vorn, h)) best = Math.min(best, h.distanceTo(o));
    }
    return best <= lang ? best : Infinity;
  }
}
const nAn = (p, n) => {
  normale(form, p.z + L / 2, Math.abs(p.x), p.y, n);
  if (p.x < 0) n.x *= -1;
  return n;
};
const fAn = (p) => form(p.z + L / 2, p.x, p.y);
/** Ein paar der Stellen l, die mindestens 20 cm auseinanderliegen. */
const orte = (l, n = 6) => l.reduce((a, p) => (a.length < n && a.every((e) => e.distanceTo(p) > 0.2) ? [...a, p] : a), []).map(ort).join(', ');
/** Das Netz m nur mit den Dreiecken, für die sieb(Lage, Nummer der ersten Ecke) gilt, die anderen fehlen oder stehen verkehrt herum. */
function nur(m, sieb, dreh = false) {
  const I = m.geometry.index.array;
  const v = new V();
  const neu = [];
  for (let k = 0; k < I.length; k += 3) {
    if (sieb(v.fromBufferAttribute(m.geometry.attributes.position, I[k]), I[k])) neu.push(I[k], I[k + 1], I[k + 2]);
    else if (dreh) neu.push(I[k], I[k + 2], I[k + 1]);
  }
  return new THREE.Mesh(m.geometry.clone().setIndex(neu));
}
/** Durch das Glas der Leuchten sieht man hindurch, das der Fenster zählt als zu. */
const fenster = nur(glas, (_, i) => glas.geometry.attributes.color.getW(i) > 0.5);
/** Ist die Ecke i der unlackierten Teile aus diesem Stoff? */
const aus = (stoff, i) => {
  const F = teile.geometry.attributes.color.array;
  return stoff.slice(0, 3).every((x, k) => Math.abs(F[3 * i + k] - x) < 1e-6);
};
/** Die Netze des Innenraums, jede Ecke an ihrem Platz im Wagen. */
const innen = [];
root.getObjectByName('Innenraum').traverse((m) => {
  if (!m.isMesh || !m.visible) return;
  const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
  innen.push(new THREE.Mesh(g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]), m.material));
});

// --- 4. Keine Löcher ----------------------------------------------------------------------------------------------------
/**
 * Die Netze [Netz, zu] aus der Richtung d als Bild mit einem Punkt je raster Meter: vorn ist je Punkt der Weg bis zur
 * ersten Vorderseite (mit zu zählen auch Rückseiten), hinten der bis zur letzten, alles der bis zum ersten Dreieck
 * überhaupt (mit zu = null ohne Rückseiten). Mit suche(offen, tiefe) kommen die Stellen, an denen drei mal drei Punkte
 * beieinander offen(n) sind: Am Umriss schaut an dünnen Leisten sonst hier und da einer hervor.
 */
function bild(netze, d, raster) {
  const [B, H] = [Math.ceil(5.2 / raster), Math.ceil(3.2 / raster)];
  const vorn = new Float32Array(B * H).fill(Infinity);
  const alles = new Float32Array(B * H).fill(Infinity);
  const hinten = new Float32Array(B * H).fill(-Infinity);
  const x = new V(d.z, 0, -d.x).normalize();
  const y = new V().crossVectors(x, d);
  const mitte = new V(0, 0.72, 0);
  const p = new V();
  for (const [m, zu] of netze) {
    const P = m.geometry.attributes.position;
    const q = new Float32Array(3 * P.count);
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).sub(mitte);
      q.set([p.dot(x) / raster + B / 2, p.dot(y) / raster + H / 2, p.dot(d)], 3 * i);
    }
    const I = m.geometry.index.array;
    for (let k = 0; k < I.length; k += 3) {
      const [a, b, c] = [3 * I[k], 3 * I[k + 1], 3 * I[k + 2]];
      const [ax, ay, bx, by, cx, cy] = [q[a], q[a + 1], q[b], q[b + 1], q[c], q[c + 1]];
      const F = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(F) < 1e-9) continue;
      const deckt = F > 0 || zu;
      if (!deckt && zu === null) continue;
      const [dv, dw] = [(cy - ay) / F, (ay - by) / F];
      const [tb, tc] = [q[b + 2] - q[a + 2], q[c + 2] - q[a + 2]];
      for (let j = Math.max(0, Math.ceil(Math.min(ay, by, cy))); j <= Math.min(H - 1, Math.max(ay, by, cy)); j++) {
        // in dieser Zeile sind die Anteile v (Ecke b) und w (Ecke c) linear in i: v, w >= 0 und v + w <= 1 geben Anfang und Ende
        const v0 = (-ax * (cy - ay) - (cx - ax) * (j - ay)) / F;
        const w0 = ((bx - ax) * (j - ay) + ax * (by - ay)) / F;
        let von = 0;
        let bis = B - 1;
        for (const [n0, dn] of [[v0, dv], [w0, dw], [1 - v0 - w0, -dv - dw]]) {
          if (dn > 0) von = Math.max(von, Math.ceil(-n0 / dn));
          else if (dn < 0) bis = Math.min(bis, Math.floor(-n0 / dn));
          else if (n0 < 0) bis = -1;
        }
        for (let i = von; i <= bis; i++) {
          const t = q[a + 2] + (v0 + i * dv) * tb + (w0 + i * dw) * tc;
          const n = j * B + i;
          if (t < alles[n]) alles[n] = t;
          if (deckt && t < vorn[n]) vorn[n] = t;
          if (deckt && t > hinten[n]) hinten[n] = t;
        }
      }
    }
  }
  const ringsum = [-1, 1, -B, B, -B - 1, 1 - B, B - 1, B + 1];
  const suche = (offen, tiefe) => {
    const wo = [];
    for (let n = B + 1; n < B * (H - 1) - 1; n++) {
      if (offen(n) && ringsum.every((k) => offen(n + k))) wo.push(mitte.clone().addScaledVector(x, ((n % B) - B / 2) * raster).addScaledVector(y, (Math.floor(n / B) - H / 2) * raster).addScaledVector(d, tiefe[n]));
    }
    return wo;
  };
  return { vorn, hinten, alles, suche };
}
/** Wo steht vor der ersten Vorderseite, mehr als 5 cm näher, eine Rückseite? Dort fehlt im Spiel ein Stück Wagen. */
function loecher(netze, d, raster) {
  const { vorn, alles, suche } = bild(netze, d, raster);
  let punkte = 0;
  for (const t of alles) if (t < Infinity) punkte++;
  return { punkte, wo: suche((n) => vorn[n] - alles[n] > 0.05, alles) };
}
/** Der Blick aus Richtung k (0 … 7) rund um den Wagen, hoch im Bogenmaß von oben. */
const blick = (k, hoch) => {
  const w = ((k + 0.37) * Math.PI) / 4;
  return new V(Math.sin(w) * Math.cos(hoch), -Math.sin(hoch), Math.cos(w) * Math.cos(hoch));
};
/** Die Außenhaut mit den Rädern für bild(); glas: das Glas, das als zu zählt. */
const netze = (glas) => [...[lack, teile, licht, glas, ...damageHooks.mirrors].map((m) => [m, false]), ...tesla.wheels.map((w) => [w.children[0], true])];
{
  /** Aus 24 Richtungen: gesehene Punkte und die Löcher; wo höchstens rest Punkte offen sind, zählt es nicht. */
  const rundum = (n, raster, rest = 0) => {
    const summe = { punkte: 0, wo: [] };
    for (const hoch of [0.06, 0.45, 1.1]) for (let k = 0; k < 8; k++) {
      const e = loecher(n, blick(k, hoch), raster);
      summe.punkte += e.punkte;
      summe.wo.push(...e.wo.filter((p) => e.wo.filter((q) => q.distanceTo(p) < 0.05).length > rest));
    }
    return summe;
  };
  const grob = rundum(netze(fenster), 0.005);
  ok(grob.punkte > 3e6, `Löcher: Der Wagen ist nur ${grob.punkte} Bildpunkte groß`);
  ok(!grob.wo.length, `Löcher: An ${grob.wo.length} von ${grob.punkte} Bildpunkten fehlt ein Stück, etwa bei ${orte(grob.wo)}`);
  // Gegenprobe: die Gehäuse der Scheinwerfer verkehrt herum
  const verkehrt = nur(teile, (v) => Math.abs(v.x) < 0.45 || v.y < 0.62 || v.y > 0.8 || v.z > uToZ(0.6), true);
  ok(rundum(netze(fenster).map(([m, zu]) => [m === teile ? verkehrt : m, zu]), 0.005).wo.length > 500, 'Löcher: Die Gegenprobe mit verkehrten Gehäusen fällt nicht auf');
  // Und fein, mit zwei Millimetern je Punkt und dem Glas der Leuchten: Beim Bau fehlte rund um das Glas der Außenspiegel ein
  // Rahmen von 8 mm, und an der hinteren Spitze der Seitenfenster sah man durch den Wagen
  const fein = rundum(netze(glas), 0.002, 5);
  ok(!fein.wo.length, `Lücken: An ${fein.wo.length} von ${fein.punkte} Bildpunkten fehlt ein Stück, etwa bei ${orte(fein.wo)}`);
  // Gegenprobe: genau dieser Rahmen verkehrt herum, von schräg hinten gesehen
  const gehaeuse = damageHooks.mirrors[0];
  const rahmenlos = nur(gehaeuse, (v, i) => v.y < 1 || gehaeuse.geometry.attributes.normal.getZ(i) < 0.5, true);
  const ohne = loecher(netze(glas).map(([m, zu]) => [m === gehaeuse ? rahmenlos : m, zu]), blick(3, 0.06), 0.002).wo;
  ok(ohne.length > 50 && ohne.every((p) => p.y > 0.98 && Math.abs(p.x) > 0.8), `Lücken: Die Gegenprobe mit verkehrtem Spiegelrahmen findet ${ohne.length} Punkte`);
  console.log(`4. Löcher: ${grob.punkte} und ${fein.punkte} Bildpunkte aus 24 Richtungen, davon ${grob.wo.length} und ${fein.wo.length} offen`);

  // Glas schreibt keine Tiefe: Zeigt in seinem Netz hinter einer Scheibe noch eine Fläche zur Kamera, malt sie sich darüber,
  // sobald sie später an der Reihe ist. (Der Spalt unter den Seitenfenstern lag darin und stand als heller Strich quer über
  // dem Glasdach. Er gehört ins Netz der Teile, die Gegenprobe legt ihn zurück.) Ein paar Punkte bleiben: An ihren Ecken
  // wölbt sich die Heckscheibe selbst ein wenig nach innen, streifend gesehen liegt sie dort zweimal hintereinander.
  const spalt = nur(teile, (v, i) => v.y > 0.93 && aus(STOFF.rand, i));
  const darauf = [0, 0];
  for (const hoch of [0.06, 0.45, 1.1]) for (let k = 0; k < 8; k++) {
    const zu = bild(netze(glas).filter(([m]) => m !== glas), blick(k, hoch), 0.005).vorn;
    [[[glas, false]], [[glas, false], [spalt, false]]].forEach((G, j) => {
      const { vorn, hinten } = bild(G, blick(k, hoch), 0.005);
      for (let n = 0; n < zu.length; n++) if (hinten[n] - vorn[n] > 0.05 && zu[n] > hinten[n] - 0.004) darauf[j]++;
    });
  }
  ok(darauf[0] < 400, `Glas: An ${darauf[0]} Bildpunkten liegt hinter einer Scheibe noch Glas, das zur Kamera zeigt`);
  ok(darauf[1] > 5000, `Glas: Die Gegenprobe mit dem Spalt unter den Fenstern findet nur ${darauf[1]} Punkte`);
}
/** Offene Kanten des Lacks auf der Außenhaut als [Anfang, Ende, dritte Ecke], ohne den Rand der Radläufe (dahinter ist es hohl). */
function kanten() {
  const P = lack.geometry.attributes.position;
  const nr = new Map();
  const id = [];
  const v = new V();
  for (let i = 0; i < P.count; i++) {
    const s = [P.getX(i), P.getY(i), P.getZ(i)].map((q) => Math.round(q * 1e6)).join();
    if (!nr.has(s)) nr.set(s, nr.size);
    id.push(nr.get(s));
  }
  const K = new Map();
  dreiecke(lack, (_, i) => {
    for (let e = 0; e < 3; e++) {
      const [a, b, c] = [i[e], i[(e + 1) % 3], i[(e + 2) % 3]];
      const s = id[a] < id[b] ? `${id[a]},${id[b]}` : `${id[b]},${id[a]}`;
      if (!K.has(s)) K.set(s, []);
      K.get(s).push([a, b, c]);
    }
  });
  const R = 0.372;
  const radlauf = (i) => {
    v.fromBufferAttribute(P, i);
    return [TESLA.frontAxleZ, TESLA.rearAxleZ].some((z) => Math.abs((v.y > TESLA.wheelR ? Math.hypot(v.z - z, v.y - TESLA.wheelR) : Math.abs(v.z - z)) - R) < 0.004);
  };
  return [...K.values()].filter((l) => l.length === 1).map((l) => l[0])
    .filter(([a, b]) => !(radlauf(a) && radlauf(b)) && [a, b].every((i) => Math.abs(fAn(v.fromBufferAttribute(P, i))) < 0.004));
}
{
  const feld = [teile, licht, fenster, damageHooks.plateF, damageHooks.plateR, damageHooks.mirrors[0]].reduce((f, m) => f.dazu(m), new Feld().dazu(lack));
  const glasFeld = new Feld().dazu(fenster);
  const P = lack.geometry.attributes.position;
  const [a, b, c, e, q, n, o, d, p] = Array.from({ length: 9 }, () => new V());
  const K = kanten();
  ok(K.length > 200, `Ritzen: nur ${K.length} Kanten gefunden`);
  let strahlen = 0;
  const wo = [];
  for (const [i, j, k] of K) {
    a.fromBufferAttribute(P, i);
    b.fromBufferAttribute(P, j);
    c.fromBufferAttribute(P, k);
    if (a.x < 0 || b.x < 0 || a.distanceTo(b) < 1e-5) continue;
    e.subVectors(b, a).normalize();
    for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      nAn(p.lerpVectors(a, b, t), n);
      q.crossVectors(e, n).normalize(); // vom Blech weg in die Öffnung
      if (q.dot(o.subVectors(c, p)) > 0) q.negate();
      for (const ab of [0.00003, 0.0001, 0.0003]) for (const w of [-0.6, 0, 0.6]) {
        d.copy(n).multiplyScalar(-Math.cos(w)).addScaledVector(q, Math.sin(w));
        o.copy(p).addScaledVector(q, ab).addScaledVector(d, -0.03);
        strahlen++;
        if (feld.weg(o, d, 0.4) < 0.13) continue;
        wo.push(p.clone());
      }
    }
  }
  ok(!wo.length, `Ritzen: Durch ${wo.length} von ${strahlen} Stellen neben einer Kante sieht man tief in den Wagen, etwa bei ${orte(wo)}`);

  // Flach über eine Scheibe geschaut darf zwischen ihr und dem Blech nichts offen sein: Das Glas lag überall 4 mm tiefer, und
  // unter den Leisten hindurch stand die helle Straße als Strich neben den A-Säulen, am Dach und an den Fenstern
  const P2 = fenster.geometry.attributes.position;
  const versenkt = new THREE.Mesh(fenster.geometry.clone());
  for (let i = 0; i < P2.count; i++) {
    p.fromBufferAttribute(P2, i);
    if (fAn(p) > -0.002) p.addScaledVector(nAn(p, n), -0.004);
    versenkt.geometry.attributes.position.setXYZ(i, p.x, p.y, p.z);
  }
  const mit = (scheibe) => [lack, teile, licht, damageHooks.mirrors[0], ...innen, scheibe].reduce((f, m) => f.dazu(m), new Feld());
  const felder = [mit(fenster), mit(versenkt)];
  const offen = [[], []];
  const z = new V();
  let flach = 0;
  for (const [i, j, k] of K) {
    a.fromBufferAttribute(P, i);
    b.fromBufferAttribute(P, j);
    c.fromBufferAttribute(P, k);
    if (a.x < 0 || b.x < 0 || a.distanceTo(b) < 1e-5) continue;
    e.subVectors(b, a).normalize();
    for (const t of [0.05, 0.25, 0.5, 0.75, 0.95]) {
      nAn(p.lerpVectors(a, b, t), n);
      q.crossVectors(e, n).normalize();
      if (q.dot(o.subVectors(c, p)) > 0) q.negate();
      if (glasFeld.weg(o.copy(p).addScaledVector(q, 0.015).addScaledVector(n, 0.05), d.copy(n).negate(), 0.1) === Infinity) continue; // keine Scheibe daneben
      for (const h of [0.0005, 0.001, 0.002, 0.003]) for (const w of [0.12, 0.25, 0.5]) for (const s of [-0.7, 0, 0.7]) {
        // auf den Punkt z zu, h unter der Kante: im Winkel w flach über das Glas, um s schräg zur Kante
        d.copy(q).multiplyScalar(-Math.cos(s)).addScaledVector(e, Math.sin(s)).multiplyScalar(Math.cos(w)).addScaledVector(n, -Math.sin(w));
        o.copy(z.copy(p).addScaledVector(n, -h)).addScaledVector(d, -0.06);
        if (fAn(o) < 0) continue;
        flach++;
        felder.forEach((f, m) => f.weg(o, d, 0.16, true) === Infinity && offen[m].push(p.clone()));
      }
    }
  }
  ok(flach > 10000 && offen[0].length < 20, `Scheiben: An ${offen[0].length} von ${flach} Stellen sieht man flach unter der Leiste hindurch, etwa bei ${orte(offen[0])}`);
  ok(offen[1].length > 3000, `Scheiben: Die Gegenprobe mit 4 mm tieferem Glas findet nur ${offen[1].length} Stellen`);

  // Gemeinsame Ecken haben dieselbe Normale, und nach Rempler auf allen Seiten liegen sie noch immer aufeinander
  const schluessel = (A, i) => [A.getX(i), A.getY(i), A.getZ(i)].map((x) => Math.round(x * 2e5)).join();
  const blech = new Map();
  for (let i = 0; i < P.count; i++) blech.set(schluessel(P, i), i);
  const paare = [];
  for (const m of [teile, licht, glas]) for (let i = 0; i < m.geometry.attributes.position.count; i++) {
    const k = blech.get(schluessel(m.geometry.attributes.position, i));
    if (k !== undefined) paare.push([m, i, k]);
  }
  ok(paare.length > 250, `Gemeinsame Ecken: nur ${paare.length} gefunden`);
  const schaden = new TeslaDamage(damageHooks);
  const zustand = (lv) => ({ zones: { front: lv, rear: lv, left: lv, right: lv }, scratches: { left: 0, right: 0 }, patches: [], hits: lv ? 12 : 0, left: lv ? 1 : 3, version: lv, log: [] });
  schaden.update(0, 0, zustand(3));
  let weit = 0;
  let bewegt = 0;
  let stelle = null;
  const vorher = schaden.deformables[0].pos0;
  for (const [m, i, k] of paare) {
    a.fromBufferAttribute(m.geometry.attributes.position, i);
    b.fromBufferAttribute(P, k);
    if (a.distanceTo(b) > weit) {
      weit = a.distanceTo(b);
      stelle = b.clone();
    }
    bewegt = Math.max(bewegt, b.distanceTo(c.fromArray(vorher, 3 * k)));
  }
  ok(bewegt > 0.02, `Schaden: Die gemeinsamen Ecken bewegen sich nur um ${cm(bewegt)}`);
  ok(weit < 0.0002, `Schaden: Blech und Teil gehen bis zu ${cm(weit)} auseinander, etwa bei ${stelle && ort(stelle)}`);
  schaden.update(0, 0, zustand(0));
  ok(P.array.every((x, i) => x === vorher[i]), 'Schaden: Nach der Reparatur ist das Blech nicht wieder wie neu');
  console.log(`   Ritzen: ${K.length} Kanten, ${strahlen} Strahlen; flach über die Scheiben ${offen[0].length} von ${flach} offen; ${paare.length} gemeinsame Ecken, mit Schaden bis ${cm(bewegt)} bewegt und höchstens ${(weit * 1000).toFixed(2)} mm auseinander`);
}

{
  // Das Rad für sich, von außen gesehen, gerade und schräg: Zwischen Felgenhorn und Bett (48 und 30 Ecken) und neben der Nabe
  // blitzte die Straße durch. Und weil der Wagen keinen Schatten empfängt, standen die Flanken der Speichen im dunklen
  // Radkasten weiß in der Sonne: Was im Rad nach oben oder zur Seite zeigt, ist dunkel, nur der schmale Rand der Bremsscheibe nicht.
  const rad = tesla.wheels[1].children[0];
  const { position: P, color: F } = rad.geometry.attributes;
  const nabe = new THREE.Mesh(rad.geometry);
  const [o, d, n, h] = [new V(), new V(), new V(), new V()];
  const durch = (m) => {
    const f = new Feld().dazu(m);
    let zahl = 0;
    for (let w = 0; w < 120; w++) for (let r = 0.06; r < 0.236; r += r > 0.084 && r < 0.214 ? 0.01 : 0.0005) for (const s of [-0.35, 0, 0.35]) {
      const [c, q] = [Math.cos(((w + 0.31) * Math.PI) / 60), Math.sin(((w + 0.31) * Math.PI) / 60)]; // nie genau auf einer Kante
      d.set(-Math.cos(s), Math.sin(s) * c, Math.sin(s) * q);
      o.set(0.1, r * c, r * q).addScaledVector(d, -0.1); // 1,7 cm hinter der Außenseite des Reifens beim Halbmesser r
      if (f.weg(o, d, 0.4, true) === Infinity) zahl++;
    }
    return zahl;
  };
  const ganz = durch(nabe);
  ok(!ganz, `Rad: An ${ganz} Stellen sieht man hindurch`);
  let [flaeche, hell] = [0, 0];
  dreiecke(nabe, ([a, b, c], [i]) => {
    n.subVectors(b, a).cross(h.subVectors(c, a));
    if (Math.max(...[a, b, c].map((p) => Math.hypot(p.y, p.z))) > 0.262 || Math.abs(n.x) > n.length() / 2) return;
    flaeche += n.length() / 2;
    if (F.getX(i) > 0.03) hell += n.length() / 2;
  });
  ok(flaeche > 0.2 && hell < 0.1 * flaeche, `Rad: ${Math.round((100 * hell) / flaeche)} % der Flächen, die im Rad nach oben oder zur Seite zeigen, sind hell`);
  // Gegenprobe: ohne das Bett der Felge
  const bett = nur(nabe, (_, i) => Math.abs(F.getX(i) - STOFF.hohl[0]) > 1e-6);
  ok(P.count > 1000 && durch(bett) > 500, 'Rad: Die Gegenprobe ohne das Bett der Felge fällt nicht auf');
}

// --- 5. Nichts steht davor ----------------------------------------------------------------------------------------------
{
  // Aus 24 Richtungen: Vor Blech, Glas und Rädern sieht man nichts vom Innenraum (beim Bau ragte die Rückbank in die
  // hinteren Radkästen und lag als heller Fleck über dem Reifen)
  const frei = (aussen, k, hoch) => {
    const [a, b] = [bild(aussen, blick(k, hoch), 0.005), bild(innen.map((m) => [m, false]), blick(k, hoch), 0.005)];
    return a.suche((n) => b.vorn[n] < a.vorn[n] - 0.002, b.vorn);
  };
  const davor = [0.06, 0.45, 1.1].flatMap((hoch) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => frei(netze(glas), k, hoch)));
  ok(!davor.length, `Innenraum: An ${davor.length} Bildpunkten steht er vor Blech, Glas oder Rad, etwa bei ${orte(davor)}`);
  ok(frei(netze(glas).filter(([m]) => m !== teile), 2, 0.06).length > 100, 'Innenraum: Die Gegenprobe ohne Radkästen fällt nicht auf');
  // Nichts davon steht im Radkasten, wo man es durch den Radlauf sieht (neben und vor den Hinterrädern lag dort der Boden als
  // heller Strich). Der Radkasten ist innen etwas weiter als der Radlauf (teslaTeile.js Radhäuser). Was dem Radlauf den Rücken
  // zeigt wie die Verkleidung neben der Rückbank, sieht man von außen nicht
  const imKasten = (q, z, innen) => Math.abs(q.x) > innen
    && Math.hypot(q.z - z, Math.max(0, q.y - ACHSE_Y)) < LAUF_R * (1 + 0.045 * Math.min(1, (q.y - 0.155) / (ACHSE_Y - 0.155)));
  const zumRadlauf = (q, n, z) => n.x * (Math.sign(q.x) * 0.9 - q.x) + n.y * (ACHSE_Y - q.y) + n.z * (z - q.z) + LAUF_R * Math.hypot(n.y, n.z) > 0;
  const imRad = [];
  const [n1, n2] = [new V(), new V()];
  for (const m of innen) dreiecke(m, (v) => {
    n1.subVectors(v[1], v[0]).cross(n2.subVectors(v[2], v[0])).normalize();
    const N = Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) / 0.02);
    for (let s = 0; s <= N; s++) for (let r = 0; r <= N - s; r++) {
      const q = v[0].clone().multiplyScalar(1 - (s + r) / N).addScaledVector(v[1], s / N).addScaledVector(v[2], r / N);
      if ([[TESLA.frontAxleZ, 0.42], [TESLA.rearAxleZ, 0.62]].some(([z, innen]) => imKasten(q, z, innen) && zumRadlauf(q, n1, z))) imRad.push(q);
    }
  });
  ok(!imRad.length, `Innenraum: ${imRad.length} Punkte stehen in einem Radkasten, etwa bei ${orte(imRad)}`);

  // Und er ist rundum zu. Das Blech zeigt nur nach außen: Durch die Scheiben sah man an den Dachholmen, der C-Säule, der B-Säule
  // gegenüber und neben der Rückbank durch den Wagen auf die Straße, als helle Flecken. Also ohne Glas, mit allem, was drin ist;
  // von dem, was näher steht als das Blech, zählen Rückseiten nicht
  const durch = (I) => [0.06, 0.2, 0.45, 0.8].flatMap((hoch) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => loecher([[lack, false], ...[teile, licht, ...damageHooks.mirrors, ...tesla.wheels.map((w) => w.children[0]), ...I].map((m) => [m, m.material.side === THREE.DoubleSide || null])], blick(k, hoch), 0.005).wo));
  const hell = durch(innen);
  ok(!hell.length, `Innenraum: An ${hell.length} Bildpunkten sieht man durch die Scheiben und ein Blech wieder hinaus, etwa bei ${orte(hell)}`);
  // Gegenprobe: ohne die Verkleidung von Dachholmen und Säulen
  const nackt = innen.map((m) => Object.assign(nur(m, (v) => v.y < 1.02 || Math.abs(v.x) < 0.5), { material: m.material }));
  ok(durch(nackt).length > 5000, 'Innenraum: Die Gegenprobe ohne Verkleidung fällt nicht auf');

  const haut = new Feld().dazu(lack).dazu(teile).dazu(licht).dazu(fenster);
  const [p, n, o] = [new V(), new V(), new V()];
  let geprueft = 0;
  const draussen = [];
  for (const m of innen) {
    dreiecke(m, ([a, b, c]) => {
      if (Math.max(fAn(a), fAn(b), fAn(c)) < -0.05) return;
      const N = Math.max(1, Math.min(20, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.015)));
      for (let s = 0; s <= N; s++) for (let r = 0; r <= N - s; r++) {
        p.copy(a).multiplyScalar(1 - (s + r) / N).addScaledVector(b, s / N).addScaledVector(c, r / N);
        if (fAn(p) < -0.03) continue;
        geprueft++;
        nAn(p, n);
        const w = haut.weg(o.copy(p).addScaledVector(n, 0.05), n.negate(), 0.1);
        if (w < Infinity && w > 0.0503) draussen.push([w - 0.05, p.clone()]);
      }
    });
  }
  ok(geprueft > 5000, `Innenraum: nur ${geprueft} Punkte dicht unter der Haut geprüft`);
  draussen.sort((a, b) => b[0] - a[0]);
  ok(!draussen.length, `Innenraum: ${draussen.length} Punkte liegen vor Blech oder Glas, am weitesten ${draussen.length && `${cm(draussen[0][0])} bei ${ort(draussen[0][1])}`}`);

  /** Steht vor dem Punkt q der Außenhaut etwas aus f, von außen darauf geschaut? */
  const verdeckt = (f, q) => f.weg(o.copy(q).addScaledVector(nAn(q, n), 0.05), n.negate(), 0.1) < 0.0495;
  // das Band des Tagfahrlichts: nichts steht davor (beim Bau ragte ein Projektor hindurch)
  const W = licht.geometry.attributes.licht;
  const vorn = new Feld().dazu(lack).dazu(teile).dazu(licht);
  let zu = 0;
  let band = 0;
  dreiecke(licht, ([a, b, c], ids) => {
    if (!ids.every((i) => W.getX(i) === 1)) return;
    for (const [s, r] of [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2], [0.5, 0.5], [0, 0.5], [0.5, 0]]) {
      band++;
      if (verdeckt(vorn, p.copy(a).multiplyScalar(1 - s - r).addScaledVector(b, s).addScaledVector(c, r))) zu++;
    }
  });
  ok(band > 300 && !zu, `Tagfahrlicht: ${zu} von ${band} Punkten verdeckt etwas`);

  // Fugen sind durchgehende Striche: Ihre Enden dürfen unter einer Leiste liegen, dazwischen verdeckt sie nichts. (Die der
  // hinteren Tür tauchte unter dem Fenster an der Leiste unter und wieder auf, an der Ladesäule sah man dort einen losen Punkt)
  const striche = [];
  dreiecke(teile, (_, ids) => {
    if (!ids.every((i) => aus(STOFF.fuge, i))) return;
    const [von, bis] = [Math.min(...ids), Math.max(...ids)];
    if (!striche.length || von > striche[striche.length - 1][1]) striche.push([von, bis]);
    else striche[striche.length - 1][1] = Math.max(bis, striche[striche.length - 1][1]);
  });
  const darauf = new Feld().dazu(lack).dazu(nur(teile, (_, i) => !aus(STOFF.fuge, i)));
  const T = teile.geometry.attributes.position;
  const [a, b, h] = [new V(), new V(), new V()];
  const mitte = (i, q) => q.fromBufferAttribute(T, i).add(h.fromBufferAttribute(T, i + 1)).multiplyScalar(0.5);
  const lose = [];
  const zuSehen = [];
  for (const [von, bis] of striche) {
    const wechsel = [];
    const hell = [];
    for (let i = von; i + 3 <= bis; i += 2) {
      mitte(i, a);
      mitte(i + 2, b);
      const m = Math.ceil(a.distanceTo(b) / 0.002);
      for (let k = 0; k < m; k++) {
        const z = verdeckt(darauf, p.lerpVectors(a, b, (k + 0.5) / m));
        if (!z) hell.push(p.clone());
        if (!wechsel.length || wechsel[wechsel.length - 1][0] !== z) wechsel.push([z, p.clone()]);
      }
    }
    const sichtbar = wechsel.filter(([z]) => !z);
    if (sichtbar.length !== 1) lose.push(sichtbar.length ? sichtbar[1][1] : wechsel[0][1]);
    zuSehen.push(hell);
  }
  ok(striche.length > 15, `Fugen: nur ${striche.length} gefunden`);
  ok(!lose.length, `Fugen: ${lose.length} von ${striche.length} sind unterbrochen oder ganz verdeckt, etwa bei ${orte(lose)}`);
  // An der unteren Ecke der Heckscheibe treffen sich drei: neben dem Glas, darunter und neben dem Deckel (die unter dem Glas
  // endete 5 cm davor unter dem Blech)
  const { glasRand, pkt } = raender();
  const E = glasRand[glasRand.length - 1];
  for (const seite of [-1, 1]) {
    a.set(seite * E.x, E.y, uToZ(E.u));
    const hier = zuSehen.filter((w) => w.some((q) => q.distanceTo(a) < 0.008)).length;
    ok(hier === 3, `Fugen: In der Ecke der Heckscheibe ${seite < 0 ? 'links' : 'rechts'} treffen sich ${hier} statt 3`);
  }
  // Wo eine Fuge an einer Leuchte endet, endet sie an deren Rand: nicht davor (die vom vorderen Stoßfänger ließ 7 mm frei)
  // und nicht darin (die vom hinteren ragte 4 mm ins rote Glas)
  const linien = [];
  for (const [von, bis, oben] of [[...LAMPE_V, 0], [...LAMPE_H, R_OBEN]]) {
    const reihe = (j) => pkt.slice(von, bis + 1).map((sp) => new V(sp[j].x, sp[j].y, uToZ(sp[j].u)));
    const rund = [...reihe(oben), ...reihe(R_LAMPE).toReversed()];
    rund.forEach((q, i) => linien.push(new THREE.Line3(q, rund[(i + 1) % rund.length])));
  }
  const zumRand = (q) => {
    a.set(Math.abs(q.x), q.y, q.z);
    return Math.min(...linien.map((l) => l.closestPointToPoint(a, true, b).distanceTo(a)));
  };
  const enden = zuSehen.flatMap((w) => [w[0], w[w.length - 1]]).map((q) => [zumRand(q), q]).filter(([w]) => w < 0.02);
  const daneben = enden.filter(([w]) => w > 0.0035);
  ok(enden.length === 8, `Fugen: ${enden.length} statt 8 enden an einer Leuchte`);
  ok(!daneben.length, `Fugen: ${daneben.length} Enden liegen nicht am Rand der Leuchte, etwa ${daneben.length && `${(daneben[0][0] * 1000).toFixed(1)} mm daneben bei ${ort(daneben[0][1])}`}`);
  console.log(`5. Innenraum: ${geprueft} Punkte dicht unter der Haut, keiner davor; Tagfahrlicht: ${band} Punkte frei; ${striche.length} Fugen, davon ${lose.length} unterbrochen`);
}

// --- 6. Leuchten --------------------------------------------------------------------------------------------------------
{
  const { licht: an, blink } = licht.material.userData;
  const W = licht.geometry.attributes.licht;
  const P = licht.geometry.attributes.position;
  // Blinken können: vorn das Band des Tagfahrlichts, am Kotflügel und hinten ein gelbes Feld, auf jeder Seite
  for (const s of [-1, 1]) for (const [was, u0, u1, art] of [['vorn', 0, 1, 'x'], ['am Kotflügel', 1.1, 1.4, 'w'], ['hinten', 4, L, 'w']]) {
    let n = 0;
    for (let i = 0; i < W.count; i++) {
      const u = P.getZ(i) + L / 2;
      if (P.getX(i) * s > 0 && u > u0 && u < u1 && (art === 'x' ? W.getX(i) > 0.5 : W.getW(i) < -0.5)) n++;
    }
    ok(n >= 4, `Blinker: ${was} ${s < 0 ? 'links' : 'rechts'} blinkt nichts`);
  }
  ok(BLINK_HZ === LIGHTS.blinkHz, `Blinker: ${BLINK_HZ} Hz, die anderen Wagen blinken mit ${LIGHTS.blinkHz} Hz`);
  const lauf = (r) => {
    tesla.setBlink(r);
    const zahl = [0, 0];
    const alt = [0, 0];
    for (let t = 0; t < 10; t += 1 / 60) {
      tesla.update(1 / 60, 0, 0, t);
      blink.toArray().forEach((v, k) => {
        if (v > 0 && alt[k] <= 0) zahl[k]++;
        alt[k] = v;
      });
    }
    return zahl;
  };
  const soll = Math.round(10 * BLINK_HZ);
  for (const [r, l, re] of [[-1, 1, 0], [1, 0, 1], [2, 1, 1]]) {
    const z = lauf(r);
    ok(Math.abs(z[0] - soll * l) <= 1 && Math.abs(z[1] - soll * re) <= 1, `Blinker ${r}: in 10 s links ${z[0]}-, rechts ${z[1]}-mal, erwartet ${soll * l} und ${soll * re}`);
  }
  tesla.setBlink(0);
  tesla.update(1 / 60, 0, 0, 3);
  ok(blink.x === 0 && blink.y === 0, 'Blinker: nach dem Ausschalten leuchtet noch einer');
  const ruhe = an.clone();
  tesla.setBrake(true);
  ok(an.z > 3 * ruhe.z && an.x === ruhe.x && an.w === ruhe.w, 'Bremslicht: Es ist nicht deutlich heller als das Rücklicht, oder etwas anderes geht mit an');
  tesla.setBrake(false);
  tesla.setReverse(true);
  ok(an.w > 0.5 && an.z === ruhe.z, 'Rückfahrlicht: geht nicht an');
  tesla.setReverse(false);
  tesla.setLicht(1);
  ok(an.y === 1, 'Abblendlicht: geht nicht an');
  // nachts so hell wie die anderen Wagen (es blieb bei zwei Dritteln davon), das Bremslicht noch deutlich heller
  const beiNacht = an.z;
  ok(beiNacht > LIGHTS.tail[0] && beiNacht < LIGHTS.tail[1], `Rücklicht: Mit Abblendlicht leuchtet es mit ${beiNacht.toFixed(2)}, die anderen Wagen mit ${LIGHTS.tail.join(' bis ')}`);
  tesla.setBrake(true);
  ok(an.z > 2 * beiNacht, 'Bremslicht: Nachts ist es nicht deutlich heller als das Rücklicht');
  tesla.setBrake(false);
  tesla.setLicht(0);
  ok(an.equals(ruhe), 'Leuchten: Nach dem Ausschalten ist nicht alles wie vorher');

  // Der Mittelbildschirm: Im Cockpit wird er nachts und bei starkem Regen dunkel, außen blieb er weiß und stand als helles Blatt im
  // schwarzen Wagen
  const quelle = (datei) => readFileSync(new URL(`../src/${datei}`, import.meta.url), 'utf8');
  for (const [name, F] of [['LIGHT', ANZEIGE.hell], ['DARK', ANZEIGE.dunkel]]) {
    const innen = new RegExp(`const ${name} = ({[^}]+})`).exec(quelle('cockpit/screen.js'))?.[1];
    const T = new Function(`return ${innen ?? '{}'};`)();
    ok(Object.entries(F).every(([k, v]) => T[k] === v), `Bildschirm: Von außen hat er andere Farben als im Cockpit (${name})`);
  }
  const schirm = root.getObjectByName('Mittelbildschirm').material;
  const tags = schirm.map;
  tesla.setNacht(1, true);
  const nachts = schirm.map;
  tesla.setNacht(0, false);
  ok(nachts.isTexture && nachts !== tags && nachts.colorSpace === tags.colorSpace && schirm.map === tags, 'Bildschirm: Von außen bleibt er nachts hell');
  ok(/tesla\.setNacht\(phase\.nacht, [^)]*game\.darkDisplay\)/.test(quelle('main.js')), 'main.js: Der Bildschirm folgt von außen nicht dem im Cockpit (game.darkDisplay)');
}

// --- 7. Was sich im Lack spiegelt ---------------------------------------------------------------------------------------
{
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
  lack.material.onBeforeCompile(shader);
  const text = shader.fragmentShader;
  const { uUmOrt, uUmWeg } = shader.uniforms;
  ok(uUmOrt?.value === root.position, 'Spiegelung: Bäume und Häuser stehen nicht rund um den Wagen, sondern fest in der Welt');
  const umgebung = { uUmWeg: 0, uLampe: 0, uLichtRing: 0, uLichtTex: () => [0.6, 0.5, 0.35, 1] };
  const baue = (t) => {
    const [reihe, lage, umfeld, nachts] = ['cwReihe', 'cwLage', 'cwUmfeld', 'cwNachts'].map((n) => rechner(t, n));
    // n: wie weit die Fläche nach oben und nach hinten zeigt (y und z ihrer Normale), eine Tür 0 und 0, das Dach 1 und 0
    return (p, r, U = umgebung, n = [0, 0]) => {
      const l = Math.hypot(...r);
      const d = r.map((x) => x / l);
      const w = reihe(U, p, d);
      return { u: umfeld(U, p, d, w, lage(U, n)), nachts: nachts(U, p, d, w) };
    };
  };
  const bild = baue(text);
  // Größter Unterschied zwischen links und rechts, wo sich genau das spiegelt, was vor oder hinter dem Wagen liegt
  const sprung = (f) => {
    let max = 0;
    for (const x of [-0.7, -0.3, 0, 0.5]) for (const [y, z] of [[0.88, -1.5], [1.4, 0.3], [1.1, 2]]) for (const rz of [-1, 1]) for (let ry = 0.01; ry < 0.6; ry += 0.005) {
      const [a, b] = [-1e-4, 1e-4].map((rx) => f([x, y, z], [rx, ry, rz]).u);
      max = Math.max(max, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    }
    return max;
  };
  const jetzt = sprung(bild);
  ok(jetzt < 0.02, `Spiegelung: harte Kante längs in der Mitte des Wagens (Sprung ${jetzt.toFixed(2)})`);
  const hart = text.replace('r.x / (abs(r.x) + 0.12)', 'sign(r.x)');
  ok(hart !== text && sprung(baue(hart)) > 0.2, 'Spiegelung: Die Gegenprobe mit harter Kante fällt nicht auf');
  const tuer = [0.9, 0.8, 0];
  ok(bild(tuer, [1, 0.05, 0]).u[1] > 0.9, 'Spiegelung: An der Tür spiegeln sich keine Bäume und Häuser');
  const himmel = bild([0, 1.4, 0], [0.1, 1, 0]).u;
  ok(himmel[0] > 0.98 && himmel[1] < 0.02, 'Spiegelung: Auf dem Dach spiegelt sich nicht der Himmel');
  // schräg von oben gesehen (Titel, Drohne) zeigen Türen und Stoßfänger den Boden daneben, erst dicht am Wagen seinen Schatten
  const boden = bild(tuer, [1, -0.35, 0.3]).u[0];
  ok(boden > 1.2, `Spiegelung: In den Türen spiegelt sich der Boden neben dem Wagen kaum (${boden.toFixed(2)}), sie wirken wie schwarze Löcher`);
  ok(bild([0.9, 0.3, 0], [0.3, -1, 0]).u[0] < 0.6 * boden, 'Spiegelung: Unten am Wagen spiegelt sich sein eigener Schatten nicht');
  const grau = bild(tuer, [1, 0.35, 0.2]).u[0];
  let zieht = 0;
  for (let s = 0; s < 120; s += 4) zieht = Math.max(zieht, Math.abs(bild(tuer, [1, 0.35, 0.2], { ...umgebung, uUmWeg: s }).u[0] - grau));
  ok(zieht > 0.2, 'Spiegelung: Bäume und Häuser ziehen beim Fahren nicht vorbei');
  // An jeder Ecke des Blechs, aus Augenhöhe gesehen: das Dunkelste und das Hellste, was sich dort auf 120 m Fahrt spiegelt
  const amBlech = (f, wo) => {
    const { position: Q, normal: M } = lack.geometry.attributes;
    const [q, n, r, c] = [new V(), new V(), new V(), new V()];
    const liste = [];
    for (const auge of [[-2.9, 1.35, -4.7], [2.2, 1.6, -4.2], [-2.9, 1.5, 4.9], [1.5, 1.35, 3.9]]) for (let i = 0; i < Q.count; i++) {
      q.fromBufferAttribute(Q, i);
      n.fromBufferAttribute(M, i);
      r.copy(q).sub(c.set(...auge)).normalize();
      if (!wo(n) || r.dot(n) > -0.02 || q.z * auge[2] < 0) continue;
      if (r.reflect(n).y < 0.05) continue; // fast waagrecht: Dort steht die Hecke
      const u = Array.from({ length: 15 }, (_, s) => f(q.toArray(), r.toArray(), { ...umgebung, uUmWeg: 8 * s }, [n.y, n.z]).u[0]);
      liste.push([Math.min(...u), Math.max(...u)]);
    }
    return liste;
  };
  // Auf Haube und Deckel spiegelt sich der Himmel. (Ragte eine Baumkrone hinein, stand sie als brauner Fleck mitten auf der Haube
  // und huschte beim Fahren darüber)
  const flecken = (f) => {
    const l = amBlech(f, (n) => n.y > 0.94);
    return { punkte: l.length, dunkel: l.filter(([a]) => a < 0.9).length };
  };
  const haube = flecken(bild);
  ok(haube.punkte > 500 && !haube.dunkel, `Spiegelung: An ${haube.dunkel} von ${haube.punkte} Stellen auf Haube und Deckel spiegeln sich Bäume`);
  const kronen = text.replace(/h = mix\(h, [\d.]+, lage\.x\);/, '');
  ok(kronen !== text && flecken(baue(kronen)).dunkel > 100, 'Spiegelung: Die Gegenprobe mit Bäumen auf der Haube fällt nicht auf');
  // Die runden Ecken von Bug und Heck, auch neben dem Rücklicht: Dort drängt sich auf ein paar Zentimetern Blech die halbe Straße.
  // Einzelne Kronen standen darin als gezackter Rand, der beim Fahren um die Ecke lief. Glatt ist er, wenn sich dort beim Fahren
  // nichts ändert. An den Türen ziehen die Kronen vorbei
  const zacken = (f, wo = (z) => z > 0.2) => {
    const l = amBlech(f, (n) => wo(Math.abs(n.z)) && n.y < 0.8);
    return { punkte: l.length, unruhig: l.filter(([a, b]) => b - a > 0.02).length };
  };
  const rund = zacken(bild);
  ok(rund.punkte > 900 && !rund.unruhig, `Spiegelung: An ${rund.unruhig} von ${rund.punkte} Stellen an Bug und Heck läuft der Rand der Bäume in Zacken über den Lack`);
  const seite = zacken(bild, (z) => z < 0.05);
  ok(seite.unruhig > 40, `Spiegelung: Nur an ${seite.unruhig} von ${seite.punkte} Stellen an den Türen ziehen Bäume vorbei`);
  const gezackt = text.replace('(1.0 - lage.y) * ', '');
  ok(gezackt !== text && zacken(baue(gezackt)).unruhig > 200, 'Spiegelung: Die Gegenprobe mit einzelnen Kronen an Bug und Heck fällt nicht auf');
  const s0 = uUmWeg.value;
  tesla.update(0.5, 30, 0, 0);
  const weiter = (uUmWeg.value - s0 + 120) % 120; // nach 120 m fängt die Reihe von vorn an
  ok(Math.abs(weiter - 15) < 1e-6, `Spiegelung: nach 15 m Fahrt ist sie ${weiter.toFixed(1)} m weiter`);
  ok(bild(tuer, [1, 0.05, 0]).nachts.every((x) => x === 0), 'Spiegelung: Am Tag leuchten Lampen im Lack');
  const nacht = bild(tuer, [1, 0.05, 0], { ...umgebung, uLampe: 1 }).nachts;
  ok(nacht[0] > 0.05 && nacht[0] < 1, `Spiegelung: Nachts sind die Lampen im Lack nicht zu sehen (${nacht[0].toFixed(2)})`);
  // Vom Himmel des Tages bleibt nachts im Lack so viel übrig (rot, grün, blau). Bei 6 % wie im Umgebungsbild war der Wagen auf der
  // dunklen Autobahn ein schwarzer Fleck ohne Form
  const spiegelbild = rechner(text, 'cwSpiegelbild');
  const himmelBei = (n) => {
    tesla.setNacht(n);
    return spiegelbild({ uUmHimmel: shader.uniforms.uUmHimmel.value.toArray() }, [1, 1, 1], [1, 0], [0, 0, 0]).map((x) => x * (1 - (1 - SPIEGELUNG_NACHT) * n));
  };
  const abend = Array.from({ length: 51 }, (_, i) => himmelBei(i / 50));
  ok(abend[0].every((x) => x === 1), 'Nachthimmel: Er schimmert schon am Tag im Lack');
  ok(abend.every((h, i) => !i || h.every((x, j) => x < abend[i - 1][j])), 'Nachthimmel: Der Lack wird in der Dämmerung zwischendurch heller');
  const mitternacht = abend.at(-1);
  ok(Math.min(...mitternacht) > 0.13 && Math.max(...mitternacht) < 0.26, `Nachthimmel: Um Mitternacht bleiben ${mitternacht.map((x) => (100 * x).toFixed(0)).join(', ')} % vom Himmel im Lack`);
  tesla.setNacht(0);
  ok(shader.uniforms.uUmHimmel.value.toArray().every((x) => x === 1), 'Nachthimmel: Am Morgen bleibt etwas davon im Lack');
  console.log(`7. Spiegelung: größter Sprung über die Mitte ${jetzt.toFixed(3)}; Haube und Deckel: ${haube.punkte} Stellen, davon ${haube.dunkel} mit Bäumen; Bug und Heck: ${rund.punkte} Stellen, davon ${rund.unruhig} mit Zacken; vom Himmel bleiben nachts ${mitternacht.map((x) => (100 * x).toFixed(0)).join(', ')} %`);
}

// --- 8. Glattes Blech ---------------------------------------------------------------------------------------------------
// Im Autobau prüft man das mit Zebrastreifen: Wo sich das Blech wellt, biegen sich im Spiegelbild die Streifen. Hier rechnet
// der Prüfstand mit den Normalen selbst
{
  const grad = (x) => (x * 180) / Math.PI;
  const flanke = (f, u, y) => {
    let [a, b] = [0.3, 1.1];
    if (f(u, a, y) > 0) return null;
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2;
      if (f(u, m, y) < 0) a = m;
      else b = m;
    }
    return normale(f, u, a, y, new V());
  };
  // Ein Knick: Auf zwei Millimetern dreht sich das Blech viel weiter als gleich darüber und darunter
  const knick = (f) => {
    let max = [0];
    for (let u = 0.1; u < 4.65; u += 0.1) {
      let w = [];
      let vor = null;
      for (let y = 0.4; y < kamm(u) - 0.08; y += 0.002) {
        const n = ACHSE.some((a) => Math.hypot(u - a, y - ACHSE_Y) < LAUF_R + 0.004) ? null : flanke(f, u, y);
        if (n && vor) w.push(grad(n.angleTo(vor)));
        else w = [];
        vor = n;
        const i = w.length - 4;
        const mehr = i < 3 ? 0 : w[i] - (w[i - 3] + w[i + 3]) / 2;
        if (mehr > max[0]) max = [mehr, u, y - 0.007];
      }
    }
    return max;
  };
  const [sprung, ku, ky] = knick(form);
  ok(sprung < 0.3, `Blech: In der Flanke knickt es um ${sprung.toFixed(1)} Grad (${ku?.toFixed(2)} m hinter dem Bug, ${ky?.toFixed(2)} m hoch), dort springt das Spiegelbild`);
  ok(knick((u, x, y) => form(u, x + 0.03 * Math.max(0, y - 0.701), y))[0] > 0.8, 'Blech: Die Gegenprobe mit einem Knick fällt nicht auf');
  // Über den Radläufen wölbt es sich nach außen. Auf jedem Strahl vom Rad weg darf die Neigung nur einmal umkehren, erst flacher
  // und dann wieder steiler: Kehrt sie öfter um, schließt sich im Lack ein Ring, und es sieht nach einer Beule aus
  const beulen = (f) => {
    let zahl = 0;
    for (const a of ACHSE) for (let g = 25; g <= 155; g += 5) {
      const [c, s] = [Math.cos((g * Math.PI) / 180), Math.sin((g * Math.PI) / 180)];
      let [kehrt, wohin, bis] = [0, 0, null];
      for (let r = LAUF_R + 0.004; r < LAUF_R + 0.3; r += 0.004) {
        const [u, y] = [a + c * r, ACHSE_Y + s * r];
        const n = y < kamm(u) - 0.05 ? flanke(f, u, y) : null;
        if (!n) break;
        const w = grad(Math.asin(n.y * s + n.z * c));
        bis ??= w;
        if ((w - bis) * wohin >= 0) {
          wohin ||= Math.sign(w - bis);
          bis = w;
        } else if (Math.abs(w - bis) > 0.2) {
          kehrt++;
          wohin = -wohin;
          bis = w;
        }
      }
      if (kehrt > 1) zahl++;
    }
    return zahl;
  };
  const wulst = beulen(form);
  ok(!wulst, `Blech: Auf ${wulst} von 54 Strahlen über den Rädern wellt es sich, im Lack steht dort eine Beule`);
  const kurz = (u, x, y) => {
    for (const a of ACHSE) {
      const r = Math.hypot(u - a, y - ACHSE_Y) - LAUF_R;
      if (r > 0 && r < 0.3) x += 0.013 * ((1 - r / 0.3) ** 3 - (r < 0.16 ? 1 - THREE.MathUtils.smootherstep(r, -0.02, 0.16) : 0));
    }
    return form(u, x, y);
  };
  ok(beulen(kurz) > 20, 'Blech: Die Gegenprobe mit einem kurzen Wulst über den Rädern fällt nicht auf');
  // Unter der Baumreihe neigen sich die Stoßfänger immer weiter zur Straße. (Sie waren unten hohl wie die Türen: Vor dem Vorderrad
  // und hinter dem Hinterrad standen deshalb knapp über der Straße noch einmal Bäume im Lack, als dunkler Fleck)
  const hohl = (f) => {
    let max = 0;
    for (const u of [0.2, 0.3, 0.4, 4.15, 4.25, 4.35, 4.45]) {
      let bis = 90;
      for (let y = 0.6; y > 0.4; y -= 0.01) {
        const w = grad(Math.asin(flanke(f, u, y).y));
        max = Math.max(max, w - bis);
        bis = Math.min(bis, w);
      }
    }
    return max;
  };
  const mulde = hohl(form);
  ok(mulde < 0.2, `Blech: Die Stoßfänger sind neben den Rädern unten hohl (um ${mulde.toFixed(1)} Grad), dort stehen noch einmal Bäume im Lack`);
  ok(hohl((u, x, y) => form(u, x + 0.015 * Math.exp(-(((y - 0.48) / 0.07) ** 2)), y)) > 3, 'Blech: Die Gegenprobe mit einem hohlen Stoßfänger fällt nicht auf');
  // Zwischen den Ecken eines Dreiecks mischt die Grafikkarte die Normalen. Nahe der Senkrechten, wo sich Himmel, Bäume und Straße
  // treffen, macht ein Grad daneben schon einen Zacken
  const { position: Q, normal: M } = lack.geometry.attributes;
  const I = lack.geometry.index;
  const [p, n, e] = [new V(), new V(), new V()];
  let schief = [0];
  let punkte = 0;
  // An der Abrisskante zwischen den Rückleuchten dreht sich das Blech auf drei Zentimetern vom Himmel zur Straße. Die Reihen des
  // Netzes liefen dort quer zur Kante, bis zu 4,4° daneben: Der Horizont darin wellte sich (gefunden am 23.12.2026)
  let kante = [0];
  let anKante = 0;
  for (let i = 0; i < I.count; i += 3) {
    const ecken = [0, 1, 2].map((k) => I.getX(i + k));
    for (const teil of [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) {
      p.set(0, 0, 0);
      n.set(0, 0, 0);
      ecken.forEach((k, j) => {
        p.addScaledVector(e.fromBufferAttribute(Q, k), teil[j]);
        n.addScaledVector(e.fromBufferAttribute(M, k), teil[j]);
      });
      const u = p.z + L / 2;
      if (u > 4.45 && p.x >= 0 && p.y > 0.96 && normale(form, u, p.x, p.y, e).y > 0.08 && e.y < 0.6) {
        anKante++;
        const w = Math.abs(grad(Math.asin(n.normalize().y) - Math.asin(e.y)));
        if (w > kante[0]) kante = [w, p.clone()];
      }
      if (p.x < 0 || p.y < 0.44 || p.y > kamm(u) - 0.1) continue;
      normale(form, u, p.x, p.y, e);
      if (e.y < 0 || e.y > 0.26 || n.normalize().dot(e) < 0.95) continue; // (auch der Rand der Kennzeichenmulde fällt heraus)
      punkte++;
      const w = Math.abs(grad(Math.asin(n.y) - Math.asin(e.y)));
      if (w > schief[0]) schief = [w, p.clone()];
    }
  }
  ok(punkte > 2000 && schief[0] < 1.5, `Blech: Zwischen den Ecken des Netzes ist das Spiegelbild ${schief[0].toFixed(1)} Grad neben der Form, ${schief[1] && ort(schief[1])} (${punkte} Punkte)`);
  ok(anKante > 200 && kante[0] < 2, `Blech: An der Abrisskante ist das Spiegelbild ${kante[0].toFixed(1)} Grad neben der Form, ${kante[1] && ort(kante[1])} (${anKante} Punkte)`);
  console.log(`8. Glattes Blech: größter Knick ${sprung.toFixed(2)} Grad, ${wulst} von 54 Strahlen über den Rädern gewellt, Stoßfänger um ${mulde.toFixed(2)} Grad hohl, das Netz höchstens ${schief[0].toFixed(2)} Grad neben der Form (${punkte} Punkte), an der Abrisskante ${kante[0].toFixed(2)} Grad (${anKante} Punkte)`);
}

// --- 9. Zufall ----------------------------------------------------------------------------------------------------------
ok(gezogen === 1808, `Zufall: Der Aufbau zieht ${gezogen} Zahlen statt 1808. Alles, was danach würfelt, verschiebt sich (tesla.js WUERFE)`);

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
