// Prüfstand Laub, Nadeln und Rinde („Grafik weiter verbessern“, Teil 17, 23.12.2026) ohne Grafik: node tools/laub-test.mjs
//
// Aus dem Auto sahen die Bäume am Straßenrand aus wie grob behauene Steine und die Blüten der Büsche wie Papierhüte. Jetzt
// tragen Kronen und Hecken Blätter, Nadelbäume Zweige und Stämme Rinde (world/oberflaeche.js, curve.js WEICH_FUSS). Gerechnet
// wird mit dem Text des Shaders, der Karte des Spiels und den Pflanzen, wie das Spiel sie baut:
//  1. Die Muster sind im Mittel so hell wie die Farbe der Pflanze, haben keine Naht, und die Spitzen hängen nach unten.
//  2. Blätter liegen nur auf Laub, Zweige nur auf Nadelbäumen, Furchen nur auf Stämmen. Jede Fläche trägt ein Muster und
//     nicht zwei übereinander, es hängt überall nach unten und ist höchstens aufs Doppelte gezogen.
//  3. Fast keine Fläche steht genau dort, wo das Muster von einer Seite zur nächsten umschaltet: Da entscheidet die Rundung
//     für jeden Bildpunkt anders.
//  4. Jede Pflanze trägt das Richtige, auch Kiefern, Palmen und Hecken in den Orten und der wilde Wein an den Hauswänden.
//  5. Die Blüten der Büsche liegen auf dem Laub, haben fünf Blätter und eine gelbe Mitte.
import * as THREE from 'three';
import { installDom } from './lib/fakedom.mjs';
import { rechner, GLSL } from './lib/glsl.mjs';

installDom();
const { W, weich, sunUniforms, formWert, weichheit, FIGUR, STANDBILD, NADEL, RINDE, REETDACH, DACH, WIESE, KUPPEL, STOFFDACH, HANG, HECKE } = await import('../src/curve.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { neuePflanze } = await import('../src/world/kit/baeume.js');
const { createStreetKit } = await import('../src/world/kit/street.js');
const { createTownKit } = await import('../src/world/kit/town.js');
const { createFountainKit } = await import('../src/world/kit/fountains.js');
const { createNatureKit } = await import('../src/world/kit/nature.js');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
const { normalize, cross, dot } = GLSL;
const pct = (x) => `${(x * 100).toFixed(1)} %`;
const [LAUB_FARBE, RINDE_FARBE] = [[0.08, 0.29, 0.05], [0.2, 0.12, 0.06]];

// --- 1. Die Muster ---------------------------------------------------------------------------------------------------------
{
  const { data, width: n } = sunUniforms.uCloudTex.value.image;
  for (const [k, name] of [[2, 'Blätter'], [3, 'Zweige']]) {
    const w = (x, y) => data[(((y + n) % n) * n + ((x + n) % n)) * 4 + k];
    let [m, q, hoch, tief] = [0, 0, 0, 0];
    const [innen, rand] = [[0, 0], [0, 0]]; // Unterschied von Punkt zu Punkt, quer und längs
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = w(x, y);
      m += v / n / n;
      q += (v * v) / n / n;
      const [dx, dy] = [w(x + 1, y) - v, w(x, y + 1) - v];
      // Unter der hellen Spitze eines Blatts liegt sein Schatten: Von unten nach oben springt das Bild dort ins Helle
      if (dy > 70) hoch++;
      if (dy < -70) tief++;
      if (x === n - 1) rand[0] += Math.abs(dx) / n;
      if (y === n - 1) rand[1] += Math.abs(dy) / n;
      innen[0] += Math.abs(dx) / n / n;
      innen[1] += Math.abs(dy) / n / n;
    }
    const streuung = Math.sqrt(q - m * m);
    console.log(`1. ${name}: im Mittel ${m.toFixed(1)} von 255, Streuung ${streuung.toFixed(0)}, ${(hoch / tief).toFixed(1)}-mal so viele Spitzen unten wie oben`);
    ok(Math.abs(m - 127.5) < 1.5, `${name}: im Mittel ${m.toFixed(1)} statt 127,5, alle Pflanzen werden ${m > 127.5 ? 'heller' : 'dunkler'} als ihre Farbe`);
    ok(streuung > 30, `${name}: Streuung ${streuung.toFixed(0)}, davon sieht man nichts`);
    ok(hoch > 1.4 * tief, `${name}: Die Spitzen hängen nicht nach unten (${hoch} unten, ${tief} oben)`);
    ok(rand.every((r, i) => r < 1.3 * innen[i]), `${name}: Naht am Rand der Kachel (von Punkt zu Punkt ${rand.map((r) => r.toFixed(1)).join(' und ')} statt ${innen.map((r) => r.toFixed(1)).join(' und ')})`);
  }
}

// --- 2. Der Shader ---------------------------------------------------------------------------------------------------------
const material = weich(W.lambert({ vertexColors: true }));
const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
material.onBeforeCompile(shader, null);
const text = shader.fragmentShader;
const von = text.indexOf('vec3 cwFlaeche = ');
const muster = rechner(`vec3 k( vec3 diffuseColor ) { ${text.slice(von, text.indexOf('#endif', von)).replaceAll('diffuseColor.rgb', 'diffuseColor')} return diffuseColor; }`, 'k');
const flecken = rechner(text, 'cwSchneeflecken');
const weiss = text.match(/const vec3 cwWeiss = vec3\(([^)]+)\)/)[1].split(',').map(Number);
const ORT = [3.21, 1.13, 7.45];
/**
 * Ein Bildpunkt auf einer Fläche mit der Normalen n: { farbe, orte: wo er die Karte liest }. karte: ihre vier Kanäle.
 * grad: das Kennzeichen (curve.js formWert), ton: Farbe der Fläche, ort: Ort im Modell mal KORN.
 */
const punkt = (grad, n, { ton = LAUB_FARBE, ort = ORT, schnee = 0, oben = n[1], karte = [0.5, 0.5, 0.5, 0.5], wiese = [1, 1, 1, 0] } = {}) => {
  const a = normalize(cross(n, Math.abs(n[1]) < 0.9 * Math.hypot(...n) ? [0, 1, 0] : [1, 0, 0]));
  const b = normalize(cross(n, a));
  const orte = [];
  const steht = grad !== FIGUR; // (Menschen und Tiere haben keinen Ort, curve.js WEICH_BEGIN)
  const farbe = muster({
    vCw: [weichheit(formWert(3, grad)), 3, 1 - Math.max(oben, 0), 0],
    vCwSchnee: schnee,
    cwWeiss: weiss,
    cwSchneeflecken: () => flecken({ vCwSchnee: schnee, vCwGerade: ort, uSchneeWeg: 0, uCloudTex: () => karte }),
    cwSteine: (f) => f, // (Ziegel und Backsteine: steine-test)
    uLaub: [1, 1, 1], // (Sommer; das junge Laub und die Wiesen übers Jahr: licht-test)
    uWiese: wiese,
    vCwOrt: steht ? ort : [0, 0, 0],
    dFdx: () => a.map((v) => (steht ? v * 1e-3 : 0)),
    dFdy: () => b.map((v) => (steht ? v * 1e-3 : 0)),
    uCloudTex: (uv) => {
      orte.push(uv);
      return karte;
    },
  }, ton);
  return { farbe, orte };
};
const KUGEL = Array.from({ length: 1500 }, (_, i) => {
  // (gleichmäßig über die Kugel: goldener Winkel)
  const y = 1 - (2 * (i + 0.5)) / 1500;
  const w = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.sqrt(1 - y * y) * Math.cos(w), y, Math.sqrt(1 - y * y) * Math.sin(w)];
});
{
  // Welche Kanäle der Karte sieht man auf dieser Fläche? (1 Korn, 2 Blätter, 3 Zweige)
  const kanaele = (grad, o) => {
    const alle = new Set();
    for (let i = 0; i < KUGEL.length; i += 50) {
      const ohne = punkt(grad, KUGEL[i], o).farbe;
      for (let k = 0; k < 4; k++) {
        const mit = punkt(grad, KUGEL[i], { ...o, karte: [0, 1, 2, 3].map((j) => (j === k ? 0.9 : 0.5)) }).farbe;
        if (mit.some((v, j) => Math.abs(v - ohne[j]) > 1e-9)) alle.add(k);
      }
    }
    return [...alle].join();
  };
  const holz = { ton: RINDE_FARBE };
  const gruen = { ton: [0.16, 0.27, 0.21] }; // Patina, ein grüner Pullover
  for (const [was, grad, o, soll] of [['Laub', true, {}, '2'], ['Nadelbaum', NADEL, {}, '3'], ['Stamm', RINDE, holz, '1'], ['Wand', false, holz, '1'],
    ['Standbild aus Bronze', STANDBILD, gruen, '1'], ['Mensch in Grün', FIGUR, gruen, '']]) {
    const ist = kanaele(grad, o);
    ok(ist === soll, `${was}: Man sieht darauf die Kanäle „${ist}“ der Karte statt „${soll}“ (1 Korn, 2 Blätter, 3 Zweige)`);
  }
  // Bei neutraler Maserung trägt eine Oberseite die volle Schneefarbe.
  // Nur die Pflanze darf weiß werden, auch wenn eine Jacke denselben Grünton hat.
  for (const [was, grad, o, bedeckt] of [['Laub', true, {}, true], ['Fichte', NADEL, {}, true],
    ['Stamm', RINDE, holz, false], ['Bronze', STANDBILD, gruen, false], ['Jacke', FIGUR, gruen, false]]) {
    const oben = [0, 1, 0];
    const soll = bedeckt ? weiss : punkt(grad, oben, o).farbe;
    const ist = punkt(grad, oben, { ...o, schnee: 1 }).farbe;
    ok(ist.every((v, i) => Math.abs(v - soll[i]) < 1e-6), `${was}: bei Schneedecke ${ist} statt ${soll}`);
  }
  // Der Rasen ist im Winter strohig (uWiese), Schnee trägt er trotzdem: Ob er grün ist, sagt die Farbe des Modells. Um die
  // Kirche in Elend blieb eine etwas gelbere Wiese im Januar grün (2.1.2027).
  for (const ton of [[0.29, 0.57, 0.11], [0.21, 0.46, 0.08], [0.46, 0.64, 0.18]]) for (const wiese of [[1, 1, 1, 0], [1.25, 0.94, 1.15, 0.97], [1.6, 0.9, 1.3, 1.08]]) {
    const o = { ton, wiese, karte: [0.5, 0.5, 0.5, 0.5] };
    const ist = punkt(RINDE, [0, 1, 0], { ...o, schnee: 1 }).farbe;
    ok(ist.every((v, i) => Math.abs(v - weiss[i]) < 1e-6), `Rasen ${ton} bei Wintertönung ${wiese}: unter der Schneedecke ${ist.map((v) => v.toFixed(2))}`);
    ok(punkt(RINDE, [1, 0, 0], { ...o, schnee: 1 }).farbe.every((v, i) => v === punkt(RINDE, [1, 0, 0], o).farbe[i]), 'Schnee an der senkrechten Kante des Rasens');
  }
  // Auf dem Dach darf die Taukarte keine roten Löcher hinterlassen. Die Wiese
  // darunter behält ihre Inseln. Je ein heller und dunkler Punkt derselben Kachel.
  for (const art of [DACH, STOFFDACH, REETDACH]) {
    const ton = [0.12, 0.26, 0.19];
    for (const norm of [[0, -1, 0], [1, 0, 0]]) {
      const frei = punkt(art, norm, { ton }).farbe, winter = punkt(art, norm, { ton, schnee: 1 }).farbe;
      ok(winter.every((v, i) => v === frei[i]), 'Schnee unter dem Dach oder auf senkrechtem Blech');
    }
    const n = [0.6, 0.8, 0];
    for (const ton of [[0.59, 0.12, 0.05], [0.24, 0.12, 0.06], [0.11, 0.11, 0.12]]) {
      const reif = punkt(art, n, { ton, schnee: 0.35, karte: [0.5, 0.5, 0.5, 0.5] }).farbe;
      ok(reif[0] <= reif[1] && reif[1] <= reif[2], 'Dünne Schneeschicht auf dem Dach ist rosa');
      for (const g of [0.08, 0.92]) {
        const farbe = (schnee) => punkt(art, n, { ton, schnee, karte: [0.5, g, 0.5, 0.5] }).farbe;
        for (const anteil of [0.2, 0.4, 0.6, 0.9, 1]) {
          const ist = farbe(anteil);
          const soll = farbe(anteil < 0.3 ? 0 : 1);
          ok(ist.every((v, i) => Math.abs(v - soll[i]) < 1e-5), `Dach ${art} mit Flecken bei ${anteil * 100} % Schnee`);
          if (anteil === 1) ok(ist[2] > 1, 'Bei voller Schneedecke bleibt das Dach frei');
        }
      }
    }
  }
  // Oben eine dünne Schicht, steile Flanke und Unterseite bleiben frei.
  for (const y of [-1, 0, 0.2, 0.5, 0.9, 1]) {
    const n = [Math.sqrt(1 - y * y), y, 0], ton = [0.16, 0.27, 0.21];
    const wert = (art, schnee) => punkt(art, n, { ton, schnee }).farbe[2];
    const eis = wert(KUPPEL, 1), frei = wert(KUPPEL, 0);
    ok(y < 0.26 ? eis === frei : eis > frei && eis < wert(STOFFDACH, 1), 'Schnee auf der Kuppel bei Neigung ' + y);
  }
  // Zwei benachbarte Dreiecke an derselben Kante einer runden Haube
  // (Schwetzingen). Die geglättete Normale ist dort auf beiden Seiten gleich.
  const rand = (art, y) => punkt(art, [Math.sqrt(1 - y * y), y, 0], { oben: 0.53, schnee: 1 }).farbe[2];
  ok(rand(KUPPEL, 0.15) === rand(KUPPEL, 0.8), 'Schneestufe an der Kuppel');
  ok(rand(STOFFDACH, 0.15) < rand(STOFFDACH, 0.8), 'Die Dachkante wurde mit geglättet');
  // Im Sommer behält Reet die Halme. Eine grüne Metallfläche bleibt glatt.
  for (const [art, vorher] of [[REETDACH, RINDE], [STOFFDACH, 0], [KUPPEL, 0], [HANG, 0], [HECKE, 0]]) {
    const n = [0.6, 0.8, 0], o = { ton: [0.14, 0.27, 0.21] };
    const alt = punkt(vorher, n, o), neu = punkt(art, n, o);
    ok(alt.farbe.every((v, i) => v === neu.farbe[i]) && JSON.stringify(alt.orte) === JSON.stringify(neu.orte), 'Sommerbelag verändert');
  }
  const wiese = (g) => punkt(WIESE, [0, 1, 0], { schnee: 0.6, karte: [0.5, g, 0.5, 0.5] }).farbe[2];
  ok(wiese(0.08) > 1 && wiese(0.92) < 0.5, 'Auf dem Rasen fehlen die Schneeflecken');
  for (const art of [HANG, HECKE]) {
    ok(weichheit(formWert(3, art, true)) === art, 'Strahlerlicht ändert die Schneekennung');
  }
  // Schräge Portalböschung im Vergleich zu Stamm, Wand und Unterseite.
  const hang = [0.8, 0.6, 0];
  for (const [n, ton, liegt] of [[hang, LAUB_FARBE, true], [hang, RINDE_FARBE, false],
    [[1, 0, 0], LAUB_FARBE, false], [[0, -1, 0], LAUB_FARBE, false]]) {
    const soll = liegt ? weiss : punkt(RINDE, n, { ton }).farbe;
    ok(punkt(RINDE, n, { ton, schnee: 1 }).farbe.every((v, i) => Math.abs(v - soll[i]) < 1e-6), 'Schnee am Tunnelportal oder Stamm');
  }
  // Bis ins Tal dieselben Flecken wie auf dem Feld, auch am steilen Hang.
  for (const ort of [ORT, [45, 0, 0], [130, 0, 0]]) for (const wert of [0.08, 0.92]) {
    const n = [0.96, 0.28, 0], karte = [0.5, wert, 0.5, 0.5];
    const boden = punkt(HANG, n, { karte, ort }).farbe;
    for (const schnee of [0.35, 0.6, 1]) {
      const anteil = flecken({ vCwSchnee: schnee, vCwGerade: ort, uSchneeWeg: 0, uCloudTex: () => karte });
      const ist = punkt(HANG, n, { schnee, karte, ort }).farbe;
      ok(ist.every((v, i) => Math.abs(v - boden[i] - (weiss[i] - boden[i]) * anteil) < 1e-6), 'Am Hang taut die Decke anders als im Tal');
    }
  }
  for (const n of [[0, 1, 0], [1, 0, 0], [0, -1, 0]]) {
    const soll = n[1] > 0 ? weiss : punkt(HECKE, n).farbe;
    ok(punkt(HECKE, n, { schnee: 1 }).farbe.every((v, i) => Math.abs(v - soll[i]) < 1e-6), 'Schnee auf der Hecke bei Neigung ' + n[1]);
  }
  // Jede Fläche von Laub und Nadelbäumen liest die Karte an einem einzigen Ort, das Muster hängt nach unten und ist wenig gezogen
  const D = 1e-3;
  const zeile = [];
  for (const [was, grad, grenze] of [['Laub', true, 1.8], ['Nadelbaum', NADEL, 2.1]]) {
    const ort = (n, dazu = [0, 0, 0]) => punkt(grad, n, { ort: ORT.map((v, i) => v + D * dazu[i]) }).orte;
    const flaeche = (n) => {
      const a = normalize(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
      const b = normalize(cross(n, a));
      const [p, q, r] = [ort(n)[0], ort(n, a)[0], ort(n, b)[0]];
      return Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / D / D;
    };
    const gerade = flaeche([1, 0, 0]);
    let [zug, zwei, quer] = [0, 0, 0];
    for (const n of KUGEL) {
      const orte = ort(n);
      if (orte.some((o) => o.some((v, i) => v !== orte[0][i]))) zwei++;
      zug = Math.max(zug, gerade / flaeche(n));
      // (steile Flächen und das schräge Dach einer Fichte: höher am Baum ist höher im Bild, nicht daneben)
      if (Math.abs(n[1]) > (grad === true ? 0.56 : 0.69)) continue;
      const h = ort(n, [0, 1, 0])[0];
      if (!(h[1] - orte[0][1] > 0.5 * D) || Math.abs(h[0] - orte[0][0]) > 1e-9) quer++;
    }
    ok(!zwei, `${was}: Auf ${zwei} von ${KUGEL.length} Flächen liegen zwei Muster übereinander`);
    ok(!quer, `${was}: Auf ${quer} Flächen hängen die Spitzen zur Seite`);
    ok(zug < grenze, `${was}: Muster bis ${zug.toFixed(2)}-fach in die Länge gezogen (Grenze ${grenze})`);
    zeile.push(`${was} höchstens ${zug.toFixed(2)}-fach gezogen`);
  }
  // Rinde: Furchen in die Höhe. Einen Schritt um den Stamm ändert sie sich viel schneller als einen nach oben
  const an = (dazu) => punkt(RINDE, [1, 0, 0], { ton: RINDE_FARBE, ort: ORT.map((v, i) => v + D * dazu[i]) }).orte[0];
  const [p, hoch, rund] = [an([0, 0, 0]), an([0, 1, 0]), an([0, 0, 1])];
  const furche = Math.hypot(rund[0] - p[0], rund[1] - p[1]) / Math.hypot(hoch[0] - p[0], hoch[1] - p[1]);
  ok(furche > 4, `Rinde: Die Furchen sind nur ${furche.toFixed(1)}-mal so hoch wie breit`);
  console.log(`2. ${zeile.join(', ')}, Furchen der Rinde ${furche.toFixed(0)}-mal so hoch wie breit`);
}

// --- 3. und 4. Die Pflanzen -------------------------------------------------------------------------------------------------
const gruenlich = ([r, g, b]) => g >= 1.02 * r && g >= b; // wie im Shader
/** Dreiecke einer Geometrie (ab Ecke a bis b): { n (Normale der Fläche), c (Farbe), w: Weichheit, p: Ecken }. */
function* dreiecke(geo, a = 0, b = null) {
  const { position: P, color: C, cwForm: F } = geo.attributes;
  const I = geo.index;
  for (let t = a; t < (b ?? (I ? I.count : P.count)); t += 3) {
    const e = [0, 1, 2].map((k) => (I ? I.getX(t + k) : t + k));
    const p = e.map((i) => [P.getX(i), P.getY(i), P.getZ(i)]);
    const n = cross(p[1].map((v, k) => v - p[0][k]), p[2].map((v, k) => v - p[0][k]));
    if (Math.hypot(...n) < 1e-9) continue;
    const c = [0, 1, 2].map((k) => (C.getComponent(e[0], k) + C.getComponent(e[1], k) + C.getComponent(e[2], k)) / 3);
    yield { n: normalize(n), c, w: F ? weichheit(F.getX(e[0])) : 0, p, ecken: e.map((i) => [C.getX(i), C.getY(i), C.getZ(i)]) };
  }
}
const nah = (art) => {
  const g = neuePflanze(art);
  const { start, count } = g.userData.formen[0];
  return [...dreiecke(g, start, start + count)];
};
const [strasse, stadt, brunnen, natur] = [createStreetKit(W), createTownKit(W), createFountainKit(W), createNatureKit(W)];
const stueck = (kit, name) => {
  const g = kit.geo(name);
  return ['tint', 'fixed'].flatMap((k) => (g?.[k] ? [...dreiecke(g[k])] : []));
};
// Auch die Schindeln am kleinen Ziehbrunnen und beide Streifen der Marktdächer
// müssen das Signal tragen. Ware, Tuch am Rand und Unterseite bleiben trocken.
for (const fern of [false, true]) {
  const b = new Bau({ lod: fern ? 1 : 0 });
  b.awning(0, 2.5, 3, 1, 0.4, 0xb64c2f);
  const markise = [...dreiecke(b.F.geometry())];
  // Der Saum der Markise hat unten eine Rolle. Oben auf den vier Stangen
  // des Marktstands liegen waagerechte Kappen. Beides gehört nicht zur Plane.
  const plane = (d, traufe, first) => d.n[1] > 0.8 && d.p.some(p => Math.abs(p[1] - traufe) < 1e-4) && d.p.some(p => Math.abs(p[1] - first) < 1e-4);
  ok(markise.some(d => plane(d, 2.1, 2.5)) && markise.every(d => plane(d, 2.1, 2.5) === (d.w === STOFFDACH)), 'Markise nur von oben weiß');
  for (const name of ['fountainWell', 'stallFruit', 'stallFlowers', 'stallBakery']) {
    const holz = name === 'fountainWell';
    const g = (holz ? brunnen : strasse).geo(name, fern);
    const art = holz ? DACH : STOFFDACH;
    const oben = ['fixed', 'tint'].flatMap(k => g[k] ? [...dreiecke(g[k])] : []);
    const dach = oben.filter(d => holz ? d.n[1] > 0.8 && d.p.every(p => p[1] >= 2.2) : plane(d, 2.35, 2.75));
    const markiert = d => Math.abs(d.w - art) < 1e-5;
    ok(dach.filter(markiert).length >= (holz ? 4 : fern ? 12 : 28), name + ': Dach trägt keinen Schnee');
    if (!holz) ok(oben.every(d => markiert(d) === dach.includes(d)), name + ': nur die obere Plane darf Schnee tragen');
  }
}
const laubig = (d) => gruenlich(d.c) && (d.w === 1 || Math.abs(d.w - NADEL) < 1e-6);
{
  // (die Bausteine einer nach dem anderen: Alle Dreiecke auf einmal im Speicher waren über 2 GB, 29.12.2026)
  const von = [['decid', nah('decid')], ['conifer', nah('conifer')], ['bush', nah('bush')]];
  for (const [kit, liste] of [[strasse, strasse.list()], [stadt, stadt.list()], [brunnen, brunnen.list()]]) for (const name of liste) von.push([name, () => stueck(kit, name)]);
  // Auf der Kippe steht eine Fläche, wenn ein Hauch (0,1 %) mehr oder weniger Neigung das Muster umschaltet
  const seite = new Map();
  const kippt = (d) => {
    const key = `${d.w} ${d.n.map((v) => Math.abs(v).toFixed(5)).join(' ')}`;
    if (!seite.has(key)) {
      const wo = (m) => punkt(d.w === 1 ? true : NADEL, d.n.map((v, i) => v * m[i])).orte[0].join();
      const mitte = wo([1, 1, 1]);
      seite.set(key, [[1.001, 1, 1], [0.999, 1, 1], [1, 1.001, 1], [1, 0.999, 1]].some((m) => wo(m) !== mitte));
    }
    return seite.get(key);
  };
  let [alle, kippe] = [0, 0];
  const wo = new Map();
  for (const [name, tris] of von) for (const d of typeof tris === 'function' ? tris() : tris) {
    if (!laubig(d)) continue;
    alle++;
    if (!kippt(d)) continue;
    kippe++;
    wo.set(name, (wo.get(name) ?? 0) + 1);
  }
  console.log(`3. ${alle} Flächen Laub an ${von.length} Bausteinen, ${kippe} auf der Kippe`);
  ok(alle > 20000, `nur ${alle} Flächen Laub gefunden`);
  ok(kippe <= alle / 1000, `${kippe} Flächen stehen genau dort, wo das Muster die Seite wechselt: ${[...wo].slice(0, 5).map(([k, n]) => `${k} ${n}×`).join(', ')}`);
}
{
  // Je Pflanze: was ihr Laub trägt und was ihr Stamm (glatt: eine Birke hat keine Furchen)
  const holz = (d) => !gruenlich(d.c) && d.c[0] > 1.15 * d.c[2] && d.c[0] > d.c[1];
  for (const [name, tris, krone, stamm] of [
    ['Laubbaum', nah('decid'), 1, RINDE], ['Fichte', nah('conifer'), NADEL, RINDE],
    ...['treeLinde', 'treePlatane', 'treeKugel', 'streetTree', 'parkTree'].map((k) => [k, stueck(strasse, k), 1, RINDE]),
    ['treeKiefer', stueck(strasse, 'treeKiefer'), NADEL, RINDE], ['spruce', stueck(strasse, 'spruce'), NADEL, RINDE],
    ['treePalme', stueck(strasse, 'treePalme'), NADEL, null], ['treeBirke', stueck(strasse, 'treeBirke'), 1, null],
    ['gartenHecke', stueck(strasse, 'gartenHecke'), 1, null],
    ['kiefer', stueck(natur, 'kiefer'), null, RINDE], ['eiche', stueck(natur, 'eiche'), null, RINDE],
  ]) {
    const laub = tris.filter((d) => gruenlich(d.c));
    const falsch = laub.filter((d) => Math.abs(d.w - krone) > 1e-6);
    if (krone !== null) ok(laub.length >= 6 && !falsch.length, `${name}: ${falsch.length} von ${laub.length} grünen Flächen tragen nicht ${krone === 1 ? 'Blätter' : 'Nadeln'}`);
    const rinde = tris.filter((d) => Math.abs(d.w - RINDE) < 1e-6);
    if (stamm !== null) ok(rinde.length >= 8 && rinde.every(holz), `${name}: Der Stamm hat keine Rinde (${rinde.length} Flächen)`);
    else ok(!rinde.length, `${name}: ${rinde.length} Flächen mit Furchen, wo keine hingehören`);
  }
  // Der wilde Wein an der Seitenwand eines Reihenhauses (haus-bau.js brandwand lost ihn je Seite aus): Unten steht nur sein Stamm
  // auf dem Boden, das Laub setzt in Kniehöhe darauf an, reicht bis über zwei Meter und liegt dicht an der Wand
  let haeuser = 0;
  const reben = { '-1': 0, 1: 0 };
  for (const name of stadt.list()) {
    const g = stadt.geo(name);
    const { info } = g;
    if (!/^oldTown\d|^townHouse\d/.test(name)) continue;
    const alle = stueck(stadt, name);
    const wein = alle.filter((d) => laubig(d) && Math.abs(d.n[0]) > 0.3 && d.p.every((p) => Math.abs(p[0]) > info.w / 2 - 0.35 && p[2] < -1 && p[1] < 4));
    if (!wein.length) continue;
    haeuser++;
    for (const s of [-1, 1]) {
      const hier = wein.filter((d) => s * d.p[0][0] > 0);
      if (!hier.length) continue;
      reben[s]++;
      const [x, y, z] = [0, 1, 2].map((k) => hier.flatMap((d) => d.p.map((p) => (k ? p[k] : Math.abs(p[0])))));
      const [unten, oben] = [Math.min(...y), Math.max(...y)];
      const wer = `${name}: Der Wein an der ${s < 0 ? 'linken' : 'rechten'} Wand`;
      ok(hier.length >= 20 && unten < 0.8 && oben > 2.2 && Math.max(...x) - Math.min(...x) < 0.4, `${wer} hat ${hier.length} Flächen von ${unten.toFixed(1)} bis ${oben.toFixed(1)} m Höhe`);
      // Der Stamm: braune Flächen in der Wandebene, höchstens 13 cm breit, vom Boden bis ins Laub
      const stamm = alle.filter((d) => !laubig(d) && Math.abs(d.n[0]) > 0.95
        && d.p.every((p) => Math.abs(s * p[0] - info.w / 2) < 0.065 && p[2] >= Math.min(...z) && p[2] <= Math.max(...z))
        && Math.max(...d.p.map((p) => p[2])) - Math.min(...d.p.map((p) => p[2])) < 0.13
        && Math.min(...d.p.map((p) => p[1])) < 0.01 && Math.max(...d.p.map((p) => p[1])) > unten && Math.max(...d.p.map((p) => p[1])) < 1.6);
      ok(stamm.length === 2, `${wer} steht nicht auf einem Stamm am Boden (${stamm.length} Flächen)`);
    }
  }
  ok(reben[-1] >= 10 && reben[1] >= 10, `Wein nur an ${reben[-1]} linken und ${reben[1]} rechten Wänden`);
  ok(haeuser >= 10, `nur an ${haeuser} Reihenhäusern wächst wilder Wein`);
  console.log(`4. Kronen, Stämme und Hecken tragen das Richtige, wilder Wein an ${haeuser} Bauarten von Reihenhäusern, ${reben[-1]} links und ${reben[1]} rechts`);
}

// --- 5. Die Blüten der Büsche -----------------------------------------------------------------------------------------------
{
  const busch = nah('bush');
  const laub = busch.filter((d) => gruenlich(d.c));
  const bluete = busch.filter((d) => !gruenlich(d.c));
  // Abstand des Punkts p zum Laub längs n (negativ: er steckt darin)
  const ueber = (p, n) => {
    const strahl = new THREE.Ray(new THREE.Vector3(...p.map((v, i) => v + 0.4 * n[i])), new THREE.Vector3(...n.map((v) => -v)));
    const t = new THREE.Vector3();
    let best = Infinity;
    for (const d of laub) if (strahl.intersectTriangle(...d.p.map((q) => new THREE.Vector3(...q)), true, t)) best = Math.min(best, t.distanceTo(strahl.origin));
    return best - 0.4;
  };
  const herzen = new Map();
  for (const d of bluete) {
    const k = d.p[0].map((v) => v.toFixed(4)).join();
    if (!herzen.has(k)) herzen.set(k, []);
    herzen.get(k).push(d);
  }
  let [tief, hoch] = [Infinity, -Infinity];
  for (const teile of herzen.values()) {
    const n = normalize(teile.reduce((s, d) => s.map((v, i) => v + d.n[i]), [0, 0, 0]));
    for (const d of teile) for (const p of d.p) {
      const h = ueber(p, n);
      tief = Math.min(tief, h);
      hoch = Math.max(hoch, h);
    }
    const rand = teile.map((d) => Math.hypot(...d.p[1].map((v, i) => v - d.p[0][i])));
    const [r0, r1] = [Math.min(...rand), Math.max(...rand)];
    ok(teile.length === 10 && r0 > 0.6 * r1 && r0 < 0.85 * r1, `Blüte: ${teile.length} Dreiecke, Rand von ${r0.toFixed(3)} bis ${r1.toFixed(3)} m: keine fünf runden Blätter`);
    const [mitte, blatt] = [teile[0].ecken[0], teile[0].ecken.slice(1).sort((a, b) => b[2] - a[2])[0]];
    ok(mitte[2] < 0.3 * mitte[0] && blatt[2] > 0.7 * blatt[0], 'Blüte: Die Mitte ist nicht gelb oder die Blätter sind nicht weiß');
    ok(dot(n, [0, 1, 0]) > 0.3, 'Blüte: zeigt nach unten');
  }
  console.log(`5. ${herzen.size} Blüten je Busch, ihr Rand ${(tief * 100).toFixed(1)} bis ${(hoch * 100).toFixed(1)} cm über dem Laub`);
  ok(herzen.size >= 5, `Busch: nur ${herzen.size} Blüten`);
  ok(tief > 0 && hoch < 0.06, `Blüten: Der Rand reicht von ${(tief * 100).toFixed(1)} bis ${(hoch * 100).toFixed(1)} cm über dem Laub, sie stecken darin oder schweben`);
}

console.log(fails ? `laub-test: ${fails} von ${checks} Prüfungen gescheitert` : `laub-test: ${checks} Prüfungen bestanden (Anteil auf der Kippe höchstens ${pct(0.001)})`);
process.exitCode = fails ? 1 : 0;
