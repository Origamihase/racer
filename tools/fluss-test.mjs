// Prüfstand Flüsse und Ufer („Grafik weiter verbessern“, Teil 16, 23.12.2026) ohne Grafik: node tools/fluss-test.mjs
//
// Vorher war ein Fluss ein blasses blaues Band, an dem die Wiese wie ausgeschnitten endete. Jetzt spiegeln sich Himmel, Hügel,
// Bäume und Ufer darin (world/kit/river.js), am Rand liegt Kies, und dort wachsen Schilf und Rohrkolben (world/xxl/ufer.js).
// Gerechnet wird mit dem Text der Shader, mit dem Himmel des Spiels und an echten Brücken, Flüssen neben der Straße und Orten:
//  1. Jedes Wasser weiß, wo sein Ufer liegt und wie hoch und steil es ist. Das Spiegelbild des Ufers ist so hoch wie das Ufer.
//  2. Gespiegelt wird quer zum Fluss und längs zu ihm, wohin die Kamera auch schaut und wie auch immer der Fluss liegt.
//  3. Das Bild: am Tag blau statt blass und vor dem anderen Ufer grün, im Schnee weiß, im Regen grau, nachts dunkel. Nur in der
//     Stadt ziehen dann die Fenster an der Straße helle Streifen übers Wasser.
//  4. Nichts flimmert: Was kleiner ist als ein Bildpunkt, wird zu Unschärfe, und kein Bildpunkt springt von Bild zu Bild.
//  5. Kies liegt am Wasser und nur dort, an jeder Böschung und an jedem runden Ende.
//  6. Schilf und Steine stehen am Ufer auf dem Boden, nicht unter der Brücke, nicht hinter dem Ende des Wassers. Die einfache
//     Form der Ferne ist so groß wie die nahe, die Hülle reicht um jede Pflanze, und niemand zieht eine Zahl aus der
//     Zufallsfolge des Spiels.
import { THREE, G } from './lib/xxlwelt.mjs';
import { rechner, bildpunkt, bildVon, GLSL } from './lib/glsl.mjs';
import { readFileSync } from 'node:fs';

const { W, sunUniforms, CLOUD } = await import('../src/curve.js');
const { Sky } = await import('../src/world/sky.js');
const { tageslicht } = await import('../src/game/tageszeit.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { FLUSS_GLSL, RIVER_KIT, RIVER_WATER, riverWater, buildRiver, uferlos } = await import('../src/world/kit/river.js');
const { riverOf } = await import('../src/map/rivers.js');
const { Bridges, bridgesOf } = await import('../src/world/xxl/bridges.js');
const { RiverBands, bandsOf } = await import('../src/world/xxl/riverbands.js');
const { terrainAt, stationOf } = await import('../src/world/xxl/bridgeplan.js');
const { Fangboden } = await import('../src/world/xxl/fangboden.js');
const { Ground } = await import('../src/world/xxl/ground.js');
const { KIES_GLSL, NAH, FERN, FORMEN, Bewuchs, uferPlan, uferTeile } = await import('../src/world/xxl/ufer.js');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
const RAD = Math.PI / 180;
const f2 = (x) => x.toFixed(2);
const pct = (x) => `${(x * 100).toFixed(1)} %`;
const { normalize, mul, sub } = GLSL;

// --- Die Flüsse ------------------------------------------------------------------------------------------------------------
const kit = createCityKit(W);
const core = kit.core;
const bruecken = new Bridges(kit, null);
const baender = new RiverBands(kit, bruecken.bankMat, bruecken.plugMat);
const fluesse = []; // { art, b, it, wasser: [Netze], ufer: [Netze] }
const teile = (group) => {
  const [wasser, ufer] = [[], []];
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    if (o.material === riverWater(core)) wasser.push(o);
    else if (o.material === bruecken.bankMat || o.material === bruecken.plugMat) ufer.push(o);
  });
  return { wasser, ufer };
};
{
  const arten = new Set();
  const neben = { ab: 0, land: 0 };
  for (const [i, e] of G.edges.entries()) {
    if (e.kind !== 'ab' && e.kind !== 'land') continue;
    const len = G.edgeLen(e);
    const sec = { kind: e.kind, de: i * 2, s0: 0, len, s1: len, profile: e.kind };
    for (const b of bridgesOf(sec)) {
      const art = `Brücke über Wasser der Klasse ${b.cls} (${e.kind})`;
      if (arten.has(art)) continue;
      arten.add(art);
      const it = bruecken.build(art, b, sec);
      fluesse.push({ art, b, it, ...teile(it.group) });
    }
    const band = i % 5 === 0 && neben[e.kind] < 3 && bandsOf(sec)[0];
    if (band) {
      neben[e.kind]++;
      const it = baender.build(band, sec);
      fluesse.push({ art: `${band.name} neben der Straße (${e.kind})`, b: band, it, neben: true, ...teile(it.group) });
    }
  }
  ok(arten.size >= 5 && neben.ab === 3 && neben.land === 3, `nur ${arten.size} Arten von Brücken und ${neben.ab + neben.land} Flüsse neben der Straße gebaut`);
}
const spiegelhoehe = (f, [half, hoch, hang], D) => { // so steil ist der gespiegelte Strahl, der das Ufer an der Stelle D gerade noch trifft
  let [a, b] = [0, 20];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (f.ckGegenueber(m, half - D, hoch, hang, 0)[0] > 0.5) a = m;
    else b = m;
  }
  return a;
};

// --- Der Shader, gerechnet für eine Kamera über dem Wasser ---------------------------------------------------------------------
const spalten = (m, n = 4) => Array.from({ length: n }, (_, i) => Array.from(m.elements.slice(4 * i, 4 * i + n)));
const bildText = (ende) => `${FLUSS_GLSL.HILFE}
void main() {
  vec3 grund = farbe;
${FLUSS_GLSL.FARBE}
${ende}
}`.replaceAll('diffuseColor.rgb', 'grund');
const FERTIG = bildText(`  vec3 normal = normalize( vNormal );
${FLUSS_GLSL.NORMALE}
  vec3 outgoingLight = diffuseColor.rgb * tagHell;
${FLUSS_GLSL.SPIEGEL}
  gl_FragColor = vec4( outgoingLight, 1.0 );`);
const bild = bildpunkt(FERTIG);
const [quer, laengs] = ['ckQuer', 'ckLaengs'].map((v) => bildpunkt(bildText(`  gl_FragColor = vec4( ${v}, 1.0 );`)));

Sky.prototype.updateEnv = () => {};
const sky = new Sky({ getRenderTarget: () => null, setRenderTarget() {}, compile() {}, domElement: { addEventListener() {} } }, new THREE.Scene());
const FARBE = new THREE.Color(RIVER_WATER).toArray();
const WOLKEN = bildVon(sunUniforms.uCloudTex.value);
const WEISS = /const vec3 cwWeiss = vec3\(([^)]*)\)/.exec(readFileSync(new URL('../src/curve.js', import.meta.url), 'utf8'))[1].split(',').map(Number);
/** Himmel und Licht des Spiels zur Uhrzeit (Minuten), regen 0 … 1. */
function licht(uhr, regen) {
  const phase = tageslicht(uhr);
  sky.overcast = regen;
  sky.cloudK = 1 / CLOUD.end; // (Wolkenschatten eingeblendet)
  sky.cloudK = sky.cloudShade;
  sky.update(0, new THREE.PerspectiveCamera(), 0, 0, { phase });
  const sonne = sky.sun.color.toArray().map((c) => c * sky.sun.intensity);
  const himmel = sky.hemi.color.toArray().map((c) => c * sky.hemi.intensity);
  return {
    fogColor: sky.fogColor.toArray(), uCloud: sunUniforms.uCloud.value.toArray(), uLampe: phase.lampen, uWater: [0, regen], cwSunK: 1,
    directionalLights: [{ color: sonne, direction: sky.sunDir.toArray() }], tagHell: sonne.map((c, i) => (c * sky.sunDir.y + himmel[i]) / Math.PI),
  };
}
const zurueck = (d, m) => normalize(mul([...d, 0], m).slice(0, 3)); // (inverseTransformDirection)
/**
 * Eine Kamera vor dem Ufer: auge Meter über dem Wasser, vor Meter vor der Wasserlinie, kurs (Grad) gegen quer zum Fluss,
 * lage (Grad): So liegt der Fluss in der Welt. punkt(x, y, rechner) → Farbe, null außerhalb des Wassers.
 */
function kamera({ ufer, auge = 6, vor = 8, kurs = 0, lage = 0, uhr = 780, regen = 0, schnee = 0, zeit = 0, fahrt = 0, B = 1920, H = 1080 }) {
  const cam = new THREE.PerspectiveCamera(49, B / H, 0.1, 3000);
  const [c, s] = [Math.cos(lage * RAD), Math.sin(lage * RAD)];
  const X = new THREE.Vector3(c, 0, -s);
  const D = new THREE.Vector3(-s, 0, -c);
  cam.position.copy(D).multiplyScalar(-Math.min(ufer[0], 400) - vor).addScaledVector(X, fahrt);
  cam.position.y = auge;
  cam.lookAt(cam.position.clone().addScaledVector(D, Math.cos(kurs * RAD) * 100).addScaledVector(X, Math.sin(kurs * RAD) * 100).add(new THREE.Vector3(0, -7, 0)));
  cam.updateMatrixWorld();
  const V = new THREE.Matrix4().copy(cam.matrixWorld).invert();
  const U = { ...licht(uhr, regen), cwWeiss: WEISS, vCwSchnee: schnee, farbe: FARBE, uCloudTex: WOLKEN, vUfer: ufer, viewMatrix: spalten(V), cameraPosition: cam.position.toArray(), inverseTransformDirection: zurueck };
  U.directionalLights = [{ ...U.directionalLights[0], direction: new THREE.Vector3(...U.directionalLights[0].direction).transformDirection(V).toArray() }];
  U.uWater = [zeit, regen];
  const auf = (x, y) => {
    const r = new THREE.Vector3(((x + 0.5) / B) * 2 - 1, 1 - ((y + 0.5) / H) * 2, 0.5).unproject(cam).sub(cam.position);
    if (r.y > -1e-4) return null;
    const P = cam.position.clone().addScaledVector(r, -cam.position.y / r.y);
    return { P, fluss: [P.dot(X), P.dot(D)], sicht: P.clone().applyMatrix4(V).negate().toArray() };
  };
  return {
    X: X.toArray(), D: D.toArray(),
    punkt(x, y, f = bild) {
      const [p, r, u] = [auf(x, y), auf(x + 1, y), auf(x, y - 1)];
      if (!p || !r || !u || Math.abs(p.fluss[1]) > ufer[0]) return null;
      const [dx, dy] = [r, u].map((q) => ({ 2: sub(q.fluss, p.fluss), 3: sub(q.sicht, p.sicht) }));
      const farbe = f({
        ...U, vRiver: p.fluss, vViewPosition: p.sicht, vNormal: new THREE.Vector3(0, 1, 0).transformDirection(V).toArray(), vCwGerade: p.P.toArray(), dFdx: (v) => dx[v.length], dFdy: (v) => dy[v.length],
      });
      return Object.assign(farbe.slice(0, 3), { X: p.fluss[0], D: p.fluss[1], weg: p.P.distanceTo(cam.position) });
    },
    /** Wo die Stelle x längs und d quer zum Fluss im Bild liegt (ganze Bildpunkte). */
    ort(x, d) {
      const p = new THREE.Vector3().addScaledVector(X, x).addScaledVector(D, d).project(cam);
      return [Math.round(((p.x + 1) * B - 1) / 2), Math.round(((1 - p.y) * H - 1) / 2)];
    },
    /** Alle Punkte eines Rasters im Bild, die auf dem Wasser liegen. */
    raster(schritt = 40, f = bild) {
      const out = [];
      for (let y = 5; y < H; y += schritt / 2) for (let x = 7; x < B; x += schritt) { const q = this.punkt(x, y, f); if (q) out.push(q); }
      return out;
    },
  };
}
const hell = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const mittel = (l) => l.reduce((s, v) => s + v, 0) / l.length;
const farbmittel = (l) => [0, 1, 2].map((k) => mittel(l.map((c) => c[k])));

// --- 1. Wo das Ufer liegt ---------------------------------------------------------------------------------------------------
const uferVon = (netz) => {
  const a = netz.geometry.attributes.aUfer;
  if (!a) return null;
  const U = [0, 1, 2].map((k) => a.getComponent(0, k));
  for (let i = 1; i < a.count; i++) for (let k = 0; k < 3; k++) if (a.getComponent(i, k) !== U[k]) return null;
  return U;
};
{
  let genau = 0;
  for (const { art, b, wasser } of fluesse) {
    ok(wasser.length >= 2, `${art}: kein Wasser gefunden`);
    for (const netz of wasser) {
      const U = uferVon(netz);
      ok(U && U[0] === b.half, `${art}: Das Wasser weiß nicht, wie breit der Fluss ist (${U})`);
      if (!U) continue;
      for (const D of [0, 0.5, 0.9]) {
        // so steil geht es von dieser Stelle hinauf zum oberen Rand der Böschung
        let soll = 0;
        for (let m = b.half; m <= b.half + b.bank; m += 0.25) soll = Math.max(soll, (terrainAt(b, m) + b.drop) / (m - D * b.half));
        const ist = spiegelhoehe(bild, U, D * b.half);
        ok(ist > soll * 0.85 && ist < soll * 1.15, `${art}, Stelle ${D}: Das Ufer spiegelt sich ${f2(ist)} hoch statt ${f2(soll)} (Meter je Meter)`);
        genau++;
      }
    }
  }
  // Orte: eine Kaimauer
  let orte = 0;
  for (const p of G.places) {
    const rv = riverOf(p.key, 1400);
    if (!rv) continue;
    orte++;
    const g = buildRiver(core, rv);
    const { wasser } = teile(g);
    ok(wasser.length === 1, `${p.name}: ${wasser.length} Netze Wasser`);
    const U = wasser[0] && uferVon(wasser[0]);
    ok(U && Math.abs(U[0] - rv.half) < 0.5 && Math.abs(U[1] - (rv.drop + RIVER_KIT.cope[2])) < 1e-3 && U[2] === 0, `${p.name}: Im Wasser spiegelt sich eine Kaimauer ${U} statt ${[rv.half, rv.drop + RIVER_KIT.cope[2], 0]}`);
  }
  ok(orte >= 3, `nur ${orte} Orte am Fluss`);
  // Hafen und Fangboden: kein Ufer
  const hafen = teile(kit.buildTown(kit.planTerminal({ art: 'faehre', label: 'Fähre', to: 'Prüfstadt', arrival: false, len: 220, seed: 5 })));
  ok(hafen.wasser.length === 1 && String(uferVon(hafen.wasser[0])) === String(uferlos), `Hafen: ${hafen.wasser.length} Netze Wasser, Ufer ${hafen.wasser[0] && uferVon(hafen.wasser[0])}: Mitten auf dem Meer spiegelte sich eine Böschung`);
  const boden = new Ground(new THREE.Group());
  const fang = new Fangboden(new THREE.Group(), boden, core);
  const nass = [...new Set(fang.slots.flatMap((S) => S.meshes.map((m) => m.material)))].filter((m) => m.customProgramCacheKey().includes('|fluss'));
  ok(nass.length > 0, 'Fangboden: kein Wasser gefunden');
  for (const m of nass) {
    const lib = THREE.ShaderLib.lambert;
    const sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
    m.onBeforeCompile(sh, null);
    const rumpf = sh.fragmentShader.slice(sh.fragmentShader.indexOf('void main() {'));
    ok(/vec3 ckUfer = vec3\( 100000\.0, 0\.0, 0\.0 \);/.test(rumpf) && !/\bv(Ufer|River)\b/.test(rumpf), 'Fangboden: Sein Wasser liest ein Ufer, das sein Netz nicht hat');
  }
  console.log(`1. Spiegelbild des Ufers an ${fluesse.length} Flüssen (${genau} Stellen) und ${orte} Kaimauern so hoch wie das Ufer, Hafen und Fangboden ohne`);
}

// --- 2. Quer und längs --------------------------------------------------------------------------------------------------------
{
  let n = 0;
  let schlimm = 0;
  for (const lage of [0, 37, 90, 145, 200, 290]) for (const kurs of [0, 50, -75, 130]) {
    const k = kamera({ ufer: [60, 4, 0.4], lage, kurs, vor: kurs > 90 ? -60 : 8 });
    for (const [f, soll] of [[quer, k.D], [laengs, k.X]]) for (const [x, y] of [[300, 700], [960, 640], [1700, 900], [960, 1040]]) {
      const v = k.punkt(x, y, f);
      if (!v) continue;
      n++;
      schlimm = Math.max(schlimm, Math.hypot(...sub([...v].slice(0, 3), soll)));
    }
  }
  ok(n > 120 && schlimm < 0.02, `Richtung quer oder längs zum Fluss liegt bis ${f2(schlimm)} daneben (${n} Stellen): Das Spiegelbild des Ufers stünde schief oder auf der falschen Seite`);
  console.log(`2. Quer und längs an ${n} Stellen richtig, höchstens ${schlimm.toFixed(4)} daneben`);
}

// --- 3. Das Bild ----------------------------------------------------------------------------------------------------------------
const MAIN = uferVon(fluesse.find((f) => !f.neben && f.b.cls === 2).wasser[0]);
const RHEIN = uferVon(fluesse.find((f) => !f.neben && f.b.cls === 0).wasser[0]);
const KAI = [112, 4.2, 0];
{
  const m = {};
  for (const [name, uhr, regen] of [['Tag', 780, 0], ['Abend', 1185, 0], ['Nacht', 1320, 0], ['Regen', 780, 1]]) {
    const blick = [0, 60, -60].map((kurs) => kamera({ ufer: MAIN, uhr, regen, kurs, zeit: 3 + kurs / 9 }));
    const mitte = farbmittel(blick.flatMap((k) => k.raster()));
    const drueben = farbmittel([-24, -11, 0, 7, 19, 31].flatMap((x) => [1, 2, 3].map((d) => blick[0].punkt(...blick[0].ort(x, MAIN[0] - d)))));
    m[name] = { hell: hell(mitte), blau: mitte[2] / mitte[0], dunst: hell(mitte) / hell(licht(uhr, regen).fogColor), gruen: drueben[1] / drueben[2] / (mitte[1] / mitte[2]) };
    ok(m[name].dunst < 0.45, `${name}: Das Wasser ist ${f2(m[name].dunst)} mal so hell wie der Dunst am Horizont, ein blasses Band`);
    ok(m[name].gruen > 1.4, `${name}: Vor dem anderen Ufer ist das Wasser nicht grüner als in der Mitte (${f2(m[name].gruen)}): Die Böschung spiegelt sich nicht`);
  }
  ok(m.Tag.blau > 2.5 && m.Regen.blau < m.Tag.blau * 0.6, `Blau gegen Rot: am Tag ${f2(m.Tag.blau)}, im Regen ${f2(m.Regen.blau)}: Der Himmel spiegelt sich nicht, wie er ist`);
  ok(m.Tag.hell > 3 * m.Abend.hell && m.Abend.hell > 1.5 * m.Nacht.hell, `Das Wasser ist abends ${m.Abend.hell.toFixed(3)} und nachts ${m.Nacht.hell.toFixed(3)} hell, am Tag ${m.Tag.hell.toFixed(3)}`);
  // Liegt Schnee, spiegelt sich ein weißes Ufer (auf dem Laptop an der Elbe gesehen, 2.1.2027: Darin stand eine grüne Wiese). An
  // der Kaimauer und auf dem Meer ändert der Schnee nichts
  for (const [name, ufer] of [['Main', MAIN], ['Rhein', RHEIN], ['Kai', KAI], ['Meer', uferlos]]) for (const [wann, uhr] of [['mittags', 780], ['nachts', 1320]]) {
    const [ohne, halb, ganz] = [0, 0.5, 1].map((schnee) => {
      const k = kamera({ ufer, uhr, schnee });
      return farbmittel([-24, -11, 0, 7, 19, 31].flatMap((x) => [1, 2, 3].map((d) => k.punkt(...k.ort(x, Math.min(ufer[0], 400) - d)))).filter(Boolean));
    });
    if (ufer[2] > 0) {
      ok(ganz[1] / ganz[2] < (0.85 * ohne[1]) / ohne[2], `${name}, ${wann}: Im Schnee spiegelt sich ein grünes Ufer (Grün gegen Blau ${f2(ganz[1] / ganz[2])}, ohne Schnee ${f2(ohne[1] / ohne[2])})`);
      ok(hell(ganz) > 1.2 * hell(ohne) && hell(halb) > hell(ohne) && hell(halb) < hell(ganz), `${name}, ${wann}: Das verschneite Ufer spiegelt sich nicht heller als die Wiese (${[ohne, halb, ganz].map((c) => hell(c).toFixed(3)).join(' ')})`);
    } else ok(String(ohne) === String(ganz), `${name}, ${wann}: Schnee ändert das Spiegelbild, obwohl dort keine Wiese liegt`);
  }
  // Fenster der Stadt: warme Streifen, nur nachts, nur so weit am Ufer Häuser stehen (ufer-plan.js), nur hinter einer Kaimauer
  const streifen = ({ ufer, uhr }) => {
    const r = [0, 40, -40, 65, -65].flatMap((kurs) => kamera({ ufer, uhr, kurs }).raster(24));
    const warm = (l) => l.filter((q) => q[0] > q[2] * 1.2);
    const [an, fern] = [r.filter((q) => Math.abs(q.X) < 300), r.filter((q) => Math.abs(q.X) > 350)];
    return { an: warm(an).length / an.length, fern: warm(fern).length / fern.length, hell: Math.max(...r.map(hell)) / r.map(hell).sort((a, b) => a - b)[r.length >> 1] };
  };
  const [nacht, tag, land] = [{ ufer: KAI, uhr: 1320 }, { ufer: KAI, uhr: 780 }, { ufer: RHEIN, uhr: 1320 }].map(streifen);
  ok(nacht.an > 0.004 && nacht.hell > 8, `Stadt, nachts: ${pct(nacht.an)} des Wassers warm, das hellste ${f2(nacht.hell)} mal so hell wie der Rest: Die Fenster spiegeln sich nicht`);
  ok(nacht.fern === 0 && tag.an === 0 && land.an === 0, `Lichtstreifen, wo keine hingehören: neben den Häusern ${pct(nacht.fern)}, am Tag ${pct(tag.an)}, auf dem Land ${pct(land.an)}`);
  console.log(`3. Wasser am Tag ${f2(m.Tag.blau)} mal so blau wie rot und ${f2(m.Tag.dunst)} mal so hell wie der Dunst, im Regen ${f2(m.Regen.blau)} mal; nachts in der Stadt ${pct(nacht.an)} Lichtstreifen an der Straße`);
}

// --- 4. Nichts flimmert ------------------------------------------------------------------------------------------------------------
{
  // Wellen und Unschärfe zusammen: Was aus den Wellen verschwindet, weil es kleiner ist als ein Bildpunkt, steckt in der Unschärfe
  const summe = (px) => {
    let s = 0;
    let rau = 0;
    for (let i = 0; i < 2000; i++) {
      const w = bild.ckStrom([(i * 137.508) % 911, (i * 79.312) % 877], 0, px, 0, 1);
      s += (w[0] ** 2 + w[1] ** 2) / 2000;
      rau = w[3];
    }
    return Math.hypot(Math.sqrt(s), rau);
  };
  const stufen = [0.001, 0.1, 0.3, 0.6, 1, 2, 4, 10].map(summe);
  ok(Math.max(...stufen) < 1.35 * Math.min(...stufen), `Mit der Entfernung wird das Wasser glatter oder rauer (${stufen.map((v) => v.toFixed(3)).join(' ')}): Der Glanz spränge`);
  // Von Bild zu Bild (60 je Sekunde, der Wagen fährt mit 30 m/s am Fluss entlang): So stark ändert sich eine Stelle des Wassers
  const aendert = (f) => {
    const l = [];
    for (const kurs of [0, 60]) {
      const [a, b] = [0, 1].map((i) => kamera({ ufer: RHEIN, kurs, zeit: 5 + i / 60, fahrt: i * 0.5 }));
      for (let i = 0; i < 700; i++) {
        const d = RHEIN[0] - 2 * RHEIN[0] * (i / 700);
        const p = a.punkt(...a.ort(((i * 37) % 80) - 40 + (kurs ? 120 : 0), d), f);
        const q = p && b.punkt(...b.ort(p.X, p.D), f);
        if (q) l.push(Math.abs(hell(p) - hell(q)) / hell(p));
      }
    }
    l.sort((x, y) => x - y);
    return { n: l.length, halb: l[l.length >> 1], fast: l[Math.floor(l.length * 0.95)] };
  };
  const ist = aendert(bild);
  ok(ist.n > 700 && ist.halb < 0.04 && ist.fast < 0.25, `Von Bild zu Bild ändert sich die Hälfte des Wassers um mehr als ${pct(ist.halb)}, ein Zwanzigstel um mehr als ${pct(ist.fast)}: Es flimmert`);
  // Gegenprobe: ohne Rücksicht auf die Größe der Bildpunkte schlägt die Rechnung an
  const alles = FERTIG.replace(/vec4 da = [^;]+;/, 'vec4 da = vec4( 1.0 );').replace(/float ckPixel = [^;]+;/, 'float ckPixel = 0.001;');
  const ohne = aendert(bildpunkt(alles));
  ok(alles !== FERTIG && ohne.fast > 2 * ist.fast, `Die Rechnung erkennt Flimmern nicht (${pct(ohne.fast)} statt ${pct(ist.fast)})`);
  console.log(`4. Von Bild zu Bild ändert sich die Hälfte des Wassers um höchstens ${pct(ist.halb)}, 95 % um höchstens ${pct(ist.fast)} (ohne Auslaufen der Wellen ${pct(ohne.fast)})`);
}

// --- 5. Kies am Wasser ---------------------------------------------------------------------------------------------------------------
{
  let n = 0;
  for (const { art, b, ufer } of fluesse) {
    let [falsch, nah, ohneAngabe] = [0, 0, 0];
    for (const netz of ufer) {
      const { position: P, aRand } = netz.geometry.attributes;
      if (!aRand) { ohneAngabe++; continue; }
      for (let i = 0; i < P.count; i++) {
        const d = 8 - aRand.getX(i);
        if (d > 5) continue;
        nah++;
        const y = P.getY(i) + b.drop; // Höhe über dem Wasser
        if (Math.abs(d) > 0.05 && Math.abs(y) > 0.02 && Math.sign(d) !== Math.sign(y)) falsch++;
      }
    }
    ok(ufer.length > 0 && !ohneAngabe, `${art}: ${ohneAngabe} von ${ufer.length} Netzen des Ufers sagen nicht, wo das Wasser liegt (dann wäre alles Wiese oder alles Kies)`);
    ok(nah > 100 && !falsch, `${art}: ${falsch} von ${nah} Ecken am Ufer liegen über Wasser und zählen als darunter oder umgekehrt`);
    n += nah;
  }
  const lib = THREE.ShaderLib.lambert;
  const sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
  bruecken.bankMat.onBeforeCompile(sh, null);
  const q = sh.fragmentShader;
  const von = q.indexOf('float ufD = ');
  const text = `${KIES_GLSL}\nvec3 k( vec3 c ) { ${q.slice(von, q.indexOf('}', von)).replaceAll('diffuseColor.rgb', 'c')} return c; }\nvoid main() { gl_FragColor = vec4( 0.0 ); }`;
  const ufer = rechner(text, 'k');
  const { ufKies } = bildpunkt(text);
  const WIESE = [0.2, 0.4, 0.05];
  const am = (wo) => ufer({ uCloudTex: WOLKEN, fwidth: () => 0.02, ufKies, ...wo }, WIESE);
  // So viel des Ufers ist d Meter vom Wasser Kies (400 Stellen)
  const kies = (d) => {
    let s = 0;
    for (let i = 0; i < 400; i++) {
      const c = am({ vRand: 8 - d, vMapUv: [i * 0.61, (i * i * 0.017) % 5] });
      if (c[0] > c[1]) s++;
    }
    return s / 400;
  };
  const anteil = [0.2, 1.5, 5].map(kies);
  ok(von > 0 && anteil[0] > 0.8 && anteil[1] < anteil[0] - 0.1 && anteil[1] > 0.2 && anteil[2] < 0.03, `Kies: 0,2 m vom Wasser auf ${pct(anteil[0])} des Ufers, nach 1,5 m auf ${pct(anteil[1])}, nach 5 m auf ${pct(anteil[2])}`);
  let anders = 0;
  for (let i = 0; i < 400; i++) if (am({ vRand: 0, vMapUv: [i * 0.61, i * 0.13] }).some((v, k) => Math.abs(v - WIESE[k]) > 1e-9)) anders++;
  ok(!anders, `Wiese weit weg vom Wasser: an ${anders} von 400 Stellen anders gefärbt`);
  console.log(`5. Kies: an ${n} Ecken liegt das Wasser, wo es soll; 0,2 m davon ${pct(anteil[0])} Kies, 1,5 m ${pct(anteil[1])}, 5 m ${pct(anteil[2])}`);
}

// --- 6. Schilf und Steine -------------------------------------------------------------------------------------------------------------
{
  const NAMEN = ['Schilf', 'Steine'];
  // Die Formen: nah und fern gleich groß, die Hülle reicht um jede Pflanze
  uferTeile().forEach(({ geo, ball }, t) => {
    const [nah, weit, fern] = geo.userData.formen;
    ok(nah && weit && !fern, `${NAMEN[t]}: Es gibt nicht genau eine nahe und eine einfache Form`);
    const P = geo.attributes.position;
    const [a, b] = [nah, weit].map((form) => {
      const m = { hoch: 0, breit: 0, unten: Infinity, flaeche: 0, n: form.count / 3 };
      const v = [0, 1, 2].map(() => new THREE.Vector3());
      for (let i = form.start; i < form.start + form.count; i += 3) {
        for (let k = 0; k < 3; k++) {
          v[k].fromBufferAttribute(P, geo.index.getX(i + k));
          m.hoch = Math.max(m.hoch, v[k].y);
          m.unten = Math.min(m.unten, v[k].y);
          m.breit = Math.max(m.breit, Math.hypot(v[k].x, v[k].z));
        }
        for (let w = 0; w < 8; w++) {
          const q = v.map((p) => p.x * Math.cos((w * Math.PI) / 8) + p.z * Math.sin((w * Math.PI) / 8));
          m.flaeche += Math.abs((q[1] - q[0]) * (v[2].y - v[0].y) - (q[2] - q[0]) * (v[1].y - v[0].y)) / 16;
        }
      }
      return m;
    });
    ok(Math.abs(a.hoch - b.hoch) < a.hoch * 0.15 && Math.abs(a.breit - b.breit) < a.breit * 0.35, `${NAMEN[t]}: Die einfache Form ist anders groß (hoch ${f2(a.hoch)} und ${f2(b.hoch)} m, breit ${f2(a.breit)} und ${f2(b.breit)} m): Der Wechsel spränge`);
    ok(b.flaeche > a.flaeche * 0.6 && b.flaeche < a.flaeche * 1.5 && b.n < a.n * 0.45, `${NAMEN[t]}: Die einfache Form deckt ${f2(b.flaeche / a.flaeche)} mal so viel wie die nahe, mit ${b.n} statt ${a.n} Dreiecken`);
    let weg = 0;
    for (let i = 0; i < P.count; i++) weg = Math.max(weg, new THREE.Vector3().fromBufferAttribute(P, i).distanceTo(ball.center));
    ok(weg <= ball.radius + 1e-4, `${NAMEN[t]}: ragt ${f2(weg - ball.radius)} m aus seiner Hülle`);
  });
  ok(FORMEN.bild[1] >= FERN && NAH < FERN && FORMEN.schatten[1] === 0 && FORMEN.seite[1] === 0, `Schilf: schrumpft bis ${FERN} m, gezeichnet bis ${FORMEN.bild[1]} m, im Schatten bis ${FORMEN.schatten[1]} m`);

  // An jedem Fluss: Jede Pflanze steht im flachen Wasser oder gleich dahinter auf dem Boden, den man dort wirklich sieht
  const strahl = new THREE.Raycaster();
  const runter = new THREE.Vector3(0, -1, 0);
  const pruefe = ({ art, it, wasser, ufer, neben }, wie) => {
    let [hoch, tief, leer, bruecke, n] = [0, 0, 0, 0, 0];
    const X = new Set();
    it.bewuchs.netze.forEach((netz, t) => {
      if (!netz) return;
      const M = new THREE.Matrix4();
      const O = new THREE.Vector3();
      ok(!netz.castShadow && netz.count === netz.userData.rowTotal && netz.instanceColor, `${art}: ${NAMEN[t]} wirft Schatten oder zeigt andere Pflanzen, als gelegt sind`);
      for (let i = 0; i < netz.userData.rowTotal; i++) {
        M.fromArray(netz.instanceMatrix.array, i * 16);
        O.setFromMatrixPosition(M);
        n++;
        if (t === 0) X.add(Math.round(it.bewuchs.liste[0][i].u / 4));
        if (!neben && O.x > it.X.xL - 0.5 && O.x < it.X.xR + 0.5) bruecke++;
        if (i % 3) continue;
        O.applyMatrix4(netz.matrixWorld);
        strahl.set(new THREE.Vector3(O.x, 5, O.z), runter);
        const treffer = strahl.intersectObjects([...wasser, ...ufer], false).filter((h) => h.object.visible)[0];
        if (!treffer) { leer++; continue; }
        const steckt = treffer.point.y - O.y; // so tief steckt der Fuß im Boden oder im Wasser
        if (steckt < -0.02) hoch++;
        if (steckt > 0.45) tief++;
      }
    });
    ok((wie || n > 60) && !hoch && !tief && !leer && !bruecke, `${art}${wie}: von ${n} Pflanzen und Steinen schweben ${hoch}, stecken ${tief} zu tief, ${leer} ohne Ufer darunter, ${bruecke} unter der Brücke`);
    return { n, X };
  };
  let pflanzen = 0;
  for (const f of fluesse) {
    f.it.group.updateMatrixWorld(true);
    const { n, X } = pruefe(f, '');
    pflanzen += n;
    // in Flecken: nicht überall, nicht nirgends
    const l = f.it.bewuchs.liste[0];
    const teil = (X.size * 4) / (l.at(-1).u - l[0].u);
    ok(teil > 0.2 && teil < 0.9, `${f.art}: An ${pct(teil)} des Ufers steht Schilf`);
    // Endet das Wasser früher (vor einer fremden Straße), endet auch das Schilf
    if (f.neben) baender.setReach(f.it, 2, 2);
    else bruecken.setReach(f.it, stationOf(200, f.it.capX), stationOf(200, f.it.capX));
    f.it.group.updateMatrixWorld(true);
    const kurz = pruefe(f, ' (gekürzt)').n;
    ok(kurz < n, `${f.art}: Vor dem Ende des Wassers verschwindet kein Schilf`);
  }

  // Wieder gebaut steht alles, wo es stand, und niemand hat dafür gewürfelt
  const gruppen = [new THREE.Group(), new THREE.Group()];
  const echt = Math.random;
  let wuerfe = 0;
  Math.random = () => { wuerfe++; return echt(); };
  const lagen = gruppen.map((gruppe) => {
    const B = new Bewuchs();
    uferPlan('Probe', -200, 200, (stein, u, e, ...rest) => B.setze(stein, u, u, 0, e, ...rest));
    B.baue(gruppe);
    B.lege(-200, 200);
    return B.netze.map((m) => Array.from(m.instanceMatrix.array)).flat();
  });
  Math.random = echt;
  ok(!wuerfe, `Schilf und Steine ziehen ${wuerfe} Zahlen aus der Zufallsfolge des Spiels`);
  ok(lagen[0].length > 1000 && lagen[0].every((v, i) => v === lagen[1][i]), 'Das Schilf steht beim zweiten Mal woanders');
  // Geht ein Fluss, bleiben Form und Material für die anderen
  let weg = 0;
  for (const { geo, mat } of uferTeile()) for (const o of [geo, mat]) o.addEventListener('dispose', () => weg++);
  for (const f of fluesse) (f.neben ? baender : bruecken).drop(f.it);
  ok(!weg, `Mit einem Fluss gehen Form oder Material von Schilf und Steinen (${weg} Mal): Das Programm würde mitten in der Fahrt neu übersetzt`);
  console.log(`6. ${pflanzen} Pflanzen und Steine an ${fluesse.length} Flüssen stehen am Wasser auf dem Boden`);
}

console.log(fails ? `\nfluss-test: ${fails} Fehler (${checks} Prüfungen)` : `\nfluss-test: alles in Ordnung (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
