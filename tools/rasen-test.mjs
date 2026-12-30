// Prüfstand Rasen der Orte („Grafik weiter verbessern“, Teil 20, 23.12.2026) ohne Grafik: node tools/rasen-test.mjs
//
// Der Rasen vor dem Brunnenplatz war ein Schachbrett aus zwei glatten Grüntönen, Vorgärten und die Wiesen der Wahrzeichen
// waren einfarbige Platten. Jetzt trägt jeder Rasen Halme (dieselbe Struktur wie Reet, curve.js RINDE), der im Ort ist in
// Streifen gemäht, darauf blühen Gänseblümchen (kit/blumen.js rasen). Gerechnet wird mit den fertigen Bausteinen:
//  1. Jede größere Fläche in Grasgrün, die nach oben schaut, trägt Halme, nah und fern. Dächer, Kupfer und Pflaster nicht.
//  2. Die Streifen laufen längs der Straße, haben weiche Kanten und gehen an jeder Naht weiter. Im Mittel ist der Rasen so
//     hell wie seine Fernform.
//  3. Blümchen und Halme stehen auf ihrem Stück, nur aus der Nähe, werfen keinen Schatten und versinken in der Ferne ganz.
//  4. In den Orten steht das längere Gras am Gehweg, kein Blümchen wächst in einem Beet, und kein Muster folgt auf sich selbst.
//  5. Die Zufallsfolge des Spiels ist dieselbe wie ohne die Spielarten.
import * as THREE from 'three';
import { installDom } from './lib/fakedom.mjs';
import { rechner } from './lib/glsl.mjs';

installDom();
const { W, weich, weichheit, formWert, RINDE, HANG, WIESE, WIESE_NAH, WIESE_FERN } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { createTownKit } = await import('../src/world/kit/town.js');
const { createStreetKit } = await import('../src/world/kit/street.js');
const { createLandmarkKit } = await import('../src/world/kit/landmarks.js');
const { createFountainKit } = await import('../src/world/kit/fountains.js');
const { createRestKit } = await import('../src/world/kit/rest.js');
const { createTerminalKit } = await import('../src/world/kit/terminal.js');
const { createModellstadtKit } = await import('../src/world/kit/modellstadt-bauten.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen, spotIn } = await import('../src/map/graph.js');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};

/** Dreiecke einer Geometrie ab Ecke von: { p, n, c, N: Normale der Ebene, fl: Fläche (m²), art: Weichheit }. */
function* dreiecke(geo, von = 0) {
  if (!geo) return;
  const { position: P, normal: N, color: C, cwForm: F } = geo.attributes;
  const I = geo.index;
  for (let t = von; t < (I ? I.count : P.count); t += 3) {
    const e = [0, 1, 2].map((k) => (I ? I.getX(t + k) : t + k));
    const holt = (A) => e.map((i) => [A.getX(i), A.getY(i), A.getZ(i)]);
    const p = holt(P);
    const [a, b] = [1, 2].map((k) => p[k].map((v, j) => v - p[0][j]));
    const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...q);
    if (l > 1e-9) yield { p, n: holt(N), c: holt(C), N: q.map((v) => v / l), fl: l / 2, art: weichheit(F.getX(e[0])) };
  }
}
/** Mittlere Farbe (linear) der Ecken. */
const farbe = (d) => [0, 1, 2].map((j) => (d.c[0][j] + d.c[1][j] + d.c[2][j]) / 3);
/**
 * Grasgrün: deutlich mehr Grün als Blau, etwas mehr als Rot (Kupfer hat viel Blau, Reet mehr Rot) und nicht so dunkel wie
 * Wald. blau: So viel Blau darf darin sein (das Gras an einem Graben ist etwas grauer als ein Rasen).
 */
const gras = ([r, g, b], blau = 0.42) => r > 0.32 * g && r < 0.9 * g && b < blau * g && g > 0.2;
const eben = (d) => d.n.every((n) => n[0] * d.N[0] + n[1] * d.N[1] + n[2] * d.N[2] > 0.9999);

// --- 1. Jeder Rasen trägt Halme --------------------------------------------------------------------------------------------
{
  const lin = (hex) => new THREE.Color(hex).toArray();
  ok([0x93c75f, 0x7eb44f, 0x649740, 0x8fbf6a, 0x5f9a4a, 0xa9b86e].every((c) => gras(lin(c))), 'Prüfstand: erkennt das Grün eines Rasens nicht');
  ok(![0x7fb39c, 0x86ac9e, 0xb5503c, 0xc9a866, 0x9aa0a6, 0xf6f2e8].some((c) => gras(lin(c))), 'Prüfstand: hält Kupfer, Ziegel, Reet oder Stein für Rasen');
  const KITS = { Haus: createTownKit, Straße: createStreetKit, Wahrzeichen: createLandmarkKit, Brunnen: createFountainKit, Ladepark: createRestKit, Terminal: createTerminalKit, Modellstadt: createModellstadtKit };
  const glatt = [];
  const falsch = [];
  const stat = { mit: 0, flaeche: 0, gelaende: 0 };
  for (const [kit, macht] of Object.entries(KITS)) {
    const K = macht(W);
    for (const name of K.list()) {
      for (const fern of [false, true]) {
        const g = K.geo(name, fern);
        // #644. Die schrägen Wiesen waren als Dach markiert. Auch die kleinen
        // Dreiecke am Rand des Hangs müssen im Winter dieselbe Grasfarbe tragen.
        if (name === 'platz-Potsdam' || name === 'platz-Marseille') {
          let rasen = 0, fehlt = 0;
          for (const d of dreiecke(g.fixed)) {
            if (d.N[1] <= 0.08 || !gras(farbe(d))) continue;
            const fl = d.fl * d.N[1];
            rasen += fl;
            if (d.art !== RINDE) fehlt += fl;
          }
          const min = name === 'platz-Potsdam' ? 85 : 120;
          ok(rasen > min && fehlt === 0, `${name} (fern ${fern}): ${rasen.toFixed(2)} m² Rasen in der Draufsicht, ${fehlt.toFixed(2)} m² ohne Halme`);
        }
        let [halme, ohne, huegel, sonst] = [0, 0, 0, 0];
        for (const d of dreiecke(g?.fixed)) {
          if (d.N[1] < 0.72 || d.fl < 4.5) continue;
          if (d.art === RINDE) {
            if (gras(farbe(d), 0.55)) halme += d.fl;
            else if (farbe(d)[0] < 1.05 * farbe(d)[1]) sonst += d.fl; // (Reet und Holz sind rötlicher)
          } else if (gras(farbe(d)) && (d.art === 0 || d.art === HANG)) {
            // Ein Berg hat auch mit Schneekennung weiche Normalen. Ebene Platten weiterhin melden.
            if (eben(d)) ohne += d.fl;
            else huegel += d.fl;
          }
        }
        const wie = `${kit} ${name}${fern ? ' (fern)' : ''}`;
        if (huegel) stat.gelaende++;
        else if (ohne) glatt.push(`${wie} ${ohne.toFixed(0)} m²`);
        if (sonst) falsch.push(`${wie} ${sonst.toFixed(0)} m²`);
        if (halme) stat.mit++;
        stat.flaeche += halme;
      }
    }
  }
  console.log(`1. ${stat.mit} Bausteine (nah und fern gezählt) haben Rasen mit Halmen, zusammen ${Math.round(stat.flaeche)} m², dazu ${stat.gelaende} Berge und Hügel`);
  ok(stat.mit > 90, `Nur ${stat.mit} Bausteine haben Rasen mit Halmen`);
  ok(!glatt.length, `Glatte grüne Platten: ${glatt.slice(0, 10).join(', ')}`);
  ok(!falsch.length, `Halme auf etwas, das weder Rasen noch Reet noch Holz ist: ${falsch.slice(0, 10).join(', ')}`);
  // Der Garten um einen Brunnen, der kleiner ist als seine Insel: In einer Folge steht die Kamera zwei, drei Meter davor
  const brunnen = createFountainKit(W);
  const garten = brunnen.onIsland('fountainWell', brunnen.geo('fountainWell').info.r + 2.6);
  let [halme, ohne] = [0, 0];
  garten.traverse((o) => {
    if (!o.geometry?.attributes.cwForm) return;
    // (die Beete sind gewölbt, das Gras liegt eben)
    for (const d of dreiecke(o.geometry)) if (d.N[1] > 0.9999 && d.fl > 0.05 && eben(d) && gras(farbe(d), 0.55)) d.art === RINDE ? (halme += d.fl) : (ohne += d.fl);
  });
  ok(halme > 40 && !ohne, `Garten um den Brunnen: ${halme.toFixed(1)} m² Rasen mit Halmen, ${ohne.toFixed(1)} m² glatt`);
}

// --- 2. und 3. Die Rasenstücke ----------------------------------------------------------------------------------------------
const strasse = createStreetKit(W);
const STUECKE = strasse.list().filter((n) => /^lawn/.test(n));
const BLUEMCHEN = new Map(); // Stück → Orte seiner Blüten [x, z]
{
  ok(STUECKE.length === 8 && STUECKE.includes('lawn') && STUECKE.includes('lawn:r'), `Rasenstücke: ${STUECKE.join(', ')}`);
  const mittel = (ds) => {
    const [s, A] = [[0, 0, 0], ds.reduce((n, d) => n + d.fl, 0)];
    for (const d of ds) farbe(d).forEach((v, j) => (s[j] += (v * d.fl) / A));
    return s;
  };
  for (const name of STUECKE) {
    const [nah, fern] = [false, true].map((f) => strasse.geo(name, f).fixed);
    const alle = [...dreiecke(nah)];
    const boden = alle.filter((d) => d.art === RINDE);
    const weit = [...dreiecke(fern)];
    const H = boden[0].p[0][1];
    ok(weit.length === 2 && weit.every((d) => d.art === RINDE), `${name}: die Fernform hat ${weit.length} Dreiecke statt eines Rasens`);
    ok(boden.every((d) => d.N[1] > 0.9999 && d.p.every((p) => p[1] === H)) && Math.abs(boden.reduce((n, d) => n + d.fl, 0) - 64) < 1e-3, `${name}: Der Boden deckt nicht genau 8 × 8 m`);
    const [a, b] = [mittel(boden), mittel(weit)];
    ok(a.every((v, j) => Math.abs(v / b[j] - 1) < 0.01), `${name}: nah ${a.map((v) => v.toFixed(3))}, fern ${b.map((v) => v.toFixed(3))}`);
    // Helligkeit quer zu den Streifen: an jeder Stelle x dieselbe, egal wie weit längs und zu welchem Dreieck die Ecke gehört
    const quer = new Map();
    for (const d of boden) d.p.forEach((p, k) => quer.set(p[0].toFixed(3), [...(quer.get(p[0].toFixed(3)) ?? []), d.c[k][1] / b[1]]));
    const xs = [...quer].map(([x, v]) => [Number(x), Math.min(...v), Math.max(...v)]).sort((p, q) => p[0] - q[0]);
    ok(xs.every(([, lo, hi]) => hi - lo < 1e-4), `${name}: Die Streifen laufen nicht gerade längs der Straße`);
    ok(xs.length > 2 && Math.abs(xs[0][1] - xs.at(-1)[1]) < 1e-4, `${name}: An der Naht springt die Helligkeit von ${xs.at(-1)[1].toFixed(3)} auf ${xs[0][1].toFixed(3)}`);
    const steil = Math.max(...xs.slice(1).map(([x, v], i) => Math.abs(v - xs[i][1]) / (x - xs[i][0])));
    const [dunkel, hell] = [Math.min(...xs.map((v) => v[1])), Math.max(...xs.map((v) => v[1]))];
    ok(hell - dunkel > 0.12 && hell - dunkel < 0.28, `${name}: Die Streifen unterscheiden sich um ${((hell - dunkel) * 100).toFixed(0)} %`);
    ok(steil < 0.5, `${name}: Ein Streifen hat eine harte Kante (${(steil * 100).toFixed(0)} % je Meter)`);
    // was darauf steht
    const klein = alle.filter((d) => d.art !== RINDE);
    ok(klein.every((d) => Math.abs(d.art - WIESE) < 1e-6), `${name}: Auf dem Rasen steht etwas, das in der Ferne nicht versinkt`);
    ok(klein.every((d) => d.p.every(([x, y, z]) => Math.abs(x) <= 4.06 && Math.abs(z) <= 4.06 && y >= H - 1e-6 && y < H + 0.4)), `${name}: Blümchen oder Halme ragen über das Stück hinaus oder sind höher als 40 cm`);
    ok(klein.length <= 700, `${name}: ${klein.length} Dreiecke`);
    // Halme sind grün, Blüten nicht. Blüten stehen zu zweit übereinander (Blätter, Mitte)
    const halme = klein.filter((d) => gras(farbe(d)));
    const orte = klein.filter((d) => !gras(farbe(d))).map((d) => [d.p[0][0], d.p[0][2]]);
    const [kante, bluete] = [name.startsWith('lawn:r'), /\d$/.test(name)];
    ok(kante ? halme.length > 100 && halme.every((d) => d.p.every((p) => p[0] < -3.6)) : !halme.length, `${name}: ${halme.length} lange Halme, längere gehören nur an die Kante zum Gehweg`);
    ok(bluete ? orte.length > 100 : !orte.length, `${name}: ${orte.length} Dreiecke an Blüten`);
    ok(!kante || orte.every(([x]) => x > -0.2), `${name}: Auf der Hälfte am Gehweg liegen die Beete, dort blüht nichts`);
    BLUEMCHEN.set(name, orte.filter((_, i) => i % 10 === 0));
    // kein Schatten: Die Hülle endet mit dem Boden
    ok(!klein.length || nah.userData.huelle === boden.length * 3, `${name}: Blümchen und Halme werfen Schatten (${nah.userData.huelle} Ecken statt ${boden.length * 3})`);
  }
  console.log(`2. ${STUECKE.length} Rasenstücke, ${[...BLUEMCHEN.values()].map((v) => v.length).join(', ')} Blümchen`);
}
{
  // Der Shader: Bis WIESE_NAH stehen sie, ab WIESE_FERN sind sie ganz im Boden, dazwischen geht es nur abwärts. Sonst rührt sich nichts
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
  weich(W.lambert({ vertexColors: true })).onBeforeCompile(shader, null);
  const vs = shader.vertexShader;
  const zeile = /if \( cwN == [\d.]+ \)\s*transformed\.y -= [^\n]*\n/.exec(vs)?.[0];
  ok(zeile && vs.indexOf(zeile) > vs.lastIndexOf('cwN = '), 'Im Shader fehlt der Schritt, mit dem Blümchen und Halme versinken');
  const f = rechner(`float k( float cwN, vec3 transformed ) { ${zeile} return transformed.y; }`, 'k');
  const EINS = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  const hoehe = (art, weit) => f({ cameraPosition: [3, 4, weit], modelMatrix: EINS }, Math.round(art * 100), [3, 0.4, 0]);
  const weg = Array.from({ length: 121 }, (_, i) => hoehe(WIESE, i));
  ok(weg.slice(0, WIESE_NAH - 1).every((y) => y === 0.4), 'Blümchen vor dem Wagen stecken schon im Boden');
  ok(weg.slice(WIESE_FERN + 1).every((y) => y <= 1e-6), 'Blümchen in der Ferne ragen noch aus dem Boden, dort sind sie schmaler als ein Bildpunkt');
  ok(weg.every((y, i) => !i || (y <= weg[i - 1] && weg[i - 1] - y < 0.03)), 'Blümchen springen beim Näherkommen aus dem Boden');
  ok([0, RINDE, 0.01, 0.03, 0.97, 0.99, 1].every((art) => hoehe(art, 200) === 0.4), 'Auch anderes versinkt in der Ferne');
  ok(Math.floor((formWert(null, WIESE) + 500) / 1000) === Math.round(WIESE * 100), 'Der Wert der Blümchen passt nicht zum Shader');
}

// --- 4. In den Orten --------------------------------------------------------------------------------------------------------
{
  const city = createCityKit(W);
  const [gedreht, imBeet, gleich] = [[], [], []];
  const n = { orte: 0, vorn: 0, hinten: 0, bluehen: 0 };
  // (jeder fünfte Ort: Die Regel hängt nur an der Lage)
  for (let i = 0; i < places.length; i += 5) {
    const p = places[i];
    const len = townLen(p.pop);
    const plan = city.planTown(p, { len, goal: spotIn(len) });
    const rasen = plan.items.filter((it) => /^lawn/.test(it.name) && !it.tiefe);
    if (!rasen.length) continue;
    n.orte++;
    const mitte = plan.layout.streets[0].pts[0][0];
    const beete = plan.items.filter((it) => it.name === 'flowerBed');
    for (const it of rasen) {
      const seite = Math.sign(it.x - mitte);
      const kante = it.name.startsWith('lawn:r');
      n[kante ? 'vorn' : 'hinten']++;
      if (/\d$/.test(it.name)) n.bluehen++;
      // Das Stück am Gehweg liegt seiner Seite am nächsten, und sein −x zeigt zur Straße
      const naeher = rasen.some((o) => o !== it && Math.abs(o.z - it.z) < 1 && Math.sign(o.x - mitte) === seite && Math.abs(o.x - mitte) < Math.abs(it.x - mitte));
      if (kante === naeher || (kante && Math.cos(it.ry) * seite < 0.999)) gedreht.push(`${p.name} ${it.name} bei ${it.x.toFixed(1)}, ${it.z.toFixed(0)}`);
      const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
      for (const [x, z] of BLUEMCHEN.get(it.name) ?? []) {
        const [wx, wz] = [it.x + x * c + z * s, it.z - x * s + z * c];
        if (beete.some((b) => Math.hypot(b.x - wx, b.z - wz) < 1.4)) imBeet.push(`${p.name} ${it.name}`);
      }
      const nachbar = rasen.find((o) => Math.abs(o.x - it.x) < 0.1 && Math.abs(o.z - it.z - 8) < 0.1);
      if (nachbar && /\d$/.test(it.name) && nachbar.name === it.name) gleich.push(`${p.name} ${it.name} bei ${it.z.toFixed(0)}`);
    }
  }
  const anteil = n.bluehen / (n.vorn + n.hinten);
  console.log(`4. ${n.orte} Orte mit ${n.vorn} Rasenstücken am Gehweg und ${n.hinten} dahinter, ${(anteil * 100).toFixed(0)} % davon blühen`);
  ok(n.orte > 60 && n.vorn > 200, `Nur ${n.orte} Orte haben Rasen`);
  ok(anteil > 0.45 && anteil < 0.75, `${(anteil * 100).toFixed(0)} % der Stücke blühen`);
  ok(!gedreht.length, `Das längere Gras steht nicht am Gehweg: ${gedreht.slice(0, 6).join('; ')}`);
  ok(!imBeet.length, `Blümchen stecken in einem Beet: ${[...new Set(imBeet)].slice(0, 6).join('; ')}`);
  ok(!gleich.length, `Zweimal hintereinander dasselbe Muster (${gleich.length} Mal): ${gleich.slice(0, 6).join('; ')}`);
}

// --- 4b. Im Frühjahr und an Heiligabend auf denselben Rasenstücken ------------------------------------------------------------
{
  const city = createCityKit(W);
  for (const [name, immergruen] of [['Erlensee', false], ['Hanau', false], ['São Vicente (Kap Verde)', true]]) {
    const p = places.find((ort) => ort.name === name);
    const len = townLen(p.pop);
    const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
    const plan = (wahl) => townPlan(city, sec, '', kalender(new Date(2026, 11, 24, 12).getTime(), wahl)).items;
    const frueh = plan('fruehling');
    const blumen = (items) => items.filter((it) => /^lawn:r?[123]$/.test(it.name)).length;
    ok(blumen(frueh) > 0, name + ' ohne Rasenblüte im Frühjahr');
    // Der Cafétisch wird bei Kälte abgeräumt. Seinen Platz und seine Gäste prüft aussencafe.
    const lage = (items) => items.filter((it) => it.name !== 'cafeSet').map(({ name, x, y, z, ry }) => [name.replace(/^lawn(:r)?:?[123]$/, 'lawn$1'), x, y, z, ry]);
    for (const wahl of ['datum', 'winter', 'sommer', 'herbst']) {
      const dann = plan(wahl);
      const mitBlumen = immergruen || wahl === 'sommer';
      ok(blumen(dann) === (mitBlumen ? blumen(frueh) : 0), name + ' falsche Blüte im Rasen bei ' + wahl);
      ok(JSON.stringify(lage(dann)) === JSON.stringify(lage(frueh)), name + ' verschoben bei ' + wahl);
    }
  }
}

// --- 5. Die Zufallsfolge ----------------------------------------------------------------------------------------------------
{
  const zaehle = (fn) => {
    const alt = Math.random;
    let k = 0;
    Math.random = () => (k++, 0.5);
    try {
      fn();
    } finally {
      Math.random = alt;
    }
    return k;
  };
  for (const fern of [false, true]) {
    const [a, b] = [createStreetKit(W), createStreetKit(W)];
    const soll = zaehle(() => a.geo('lawn', fern));
    const ist = zaehle(() => b.geo('lawn:r2', fern));
    const danach = zaehle(() => { for (const name of STUECKE) b.geo(name, fern); });
    ok(soll > 0 && ist === soll && danach === 0, `Rasenstücke ziehen ${ist} und dann ${danach} Zahlen aus der Zufallsfolge statt ${soll} und 0`);
  }
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `\nAlle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
