// Prüfstand für die nasse Straße (src/world/road.js Pfützen, src/fx/spiegelung.js, src/main/bild.js). „Grafik weiter
// verbessern“, 22.12.2026: Im Regen wurde der Asphalt nur überall gleich dunkler, und jeder Wagen lag darauf wie auf
// trockenem. Jetzt steht das Wasser in Pfützen, und Autos und Lichter spiegeln sich. Geprüft ohne Grafik, mit den Formeln
// des Shaders selbst (tools/lib/glsl.mjs):
// 1. Trocken gibt es keine Pfütze und kein Spiegelbild, und der Asphalt rechnet nichts davon. Je mehr Regen, desto mehr
//    Fläche steht unter Wasser, aber immer bleibt der größere Teil der Fahrbahn frei.
// 2. Die Pfützen liegen fest auf der Straße: Fährt der Wagen, liegt jede am selben Meter der Fahrt, auch über die Stelle
//    hinweg, an der die Zählung von vorn beginnt. Autobahn und Straßen der XXL-Welt haben dasselbe Muster.
// 3. Unter den großen Dächern der Terminals steht keine, und dort spiegelt sich auch kein Wagen.
// 4. Spiegelbild: Jeder Punkt des Streifens liegt dort, wo das Auge die Stelle des Wagens wirklich gespiegelt sieht
//    (Einfallswinkel gleich Ausfallswinkel), für jede Kamera und jeden Wagen, auch in der Kurve. Hinten sind die Lichter
//    rot und beim Bremsen heller, vorn weiß und nur, wenn die Scheinwerfer an sind. Je flacher der Blick, desto kräftiger
//    das Bild.
// 5. Jeder Wagen in der Nähe spiegelt sich, keiner zweimal; im Cockpit nicht der eigene (man sitzt darin).
// 6. Nachts zieht jede Laterne in der Nähe einen Streifen auf den Betrachter zu, am hellsten dort, wo sich ihre Leuchte
//    spiegelt, in der Pfütze heller und schmaler als auf dem feuchten Asphalt. Am Tag und auf trockener Straße keinen.
// 7. Bei Regen fahren alle mit Licht, der eigene Wagen und der Verkehr gleich hell.
//   node tools/nasse-strasse-test.mjs
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { rechner, bildVon } from './lib/glsl.mjs';
import { ctx2d } from './lib/fakedom.mjs';

// (die Texturen der Beläge werden gebaut, aber nicht gemalt)
const leinwand = Object.assign(ctx2d(), { createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => leinwand, style: {} }) };
const { CURVE_D0, CURVE_DS, CURVE_N, curveAt, curveOffset, curvePoint, curveTable, sunUniforms, regenlicht, REGENLICHT_GLSL } = await import('../src/curve.js');
const { Road, nassUniforms, LATERNEN_GLSL, LATERNEN_MAX, PFUETZEN_GLSL } = await import('../src/world/road.js');
const { RoadMaterials, trockenAnteil, TROCKEN_GLSL } = await import('../src/world/xxl/roadkit.js');
const { TROCKEN_MAX } = await import('../src/world/dach.js');
const { Lichtkarte } = await import('../src/world/xxl/lichtkarte.js');
const { ROAD_OPTS } = await import('../src/world/xxl/world.js');
const { Spiegelungen, laternenSpiegeln, SPIEGEL_GLSL, SPIEGEL_WEIT } = await import('../src/fx/spiegelung.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails < 25) console.error('FEHLER: ' + msg);
  }
  return c;
};
const zahl = {};

// Die beiden Beläge: Autobahn und Straßen der XXL-Welt (Asphalt und der, der am Keil unter dem der Autobahn liegt)
const road = new Road({ add() {} }, ROAD_OPTS);
const kit = new RoadMaterials();
const shader = (m) => {
  const lib = THREE.ShaderLib.standard;
  const sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
  m.onBeforeCompile(sh, null);
  return sh;
};
const belaege = [['Autobahn', road.roadMat], ['Straße', kit.asphalt], ['Straße am Keil', kit.asphaltUnder]].map(([name, m]) => ({ name, m, sh: shader(m) }));
const wolken = bildVon(sunUniforms.uCloudTex.value);
const pfuetzen = belaege.map(({ sh }) => rechner(sh.fragmentShader, 'cwPfuetze'));
const tief = (p, nass, f = pfuetzen[0]) => nass * f({ uNass: nass, uCloudTex: wolken }, p);

// --- 1. Trocken nichts, mehr Regen mehr Wasser --------------------------------------------------------------------
{
  for (const { name, sh } of belaege) {
    // Pfütze und Ringe stehen nur hinter der Frage nach der Nässe
    const F = sh.fragmentShader.slice(sh.fragmentShader.indexOf('void main()'));
    const frage = F.indexOf('if ( uNass > 0.0 )');
    ok(frage > 0 && F.indexOf('cwPfuetze(') > frage, `${name}: rechnet Pfützen auch auf trockener Straße`);
    ok(F.indexOf('cwRinge(') > F.indexOf('if ( pfuetze > 0.02 )'), `${name}: rechnet Tropfenringe auch neben den Pfützen`);
    ok(sh.uniforms.uNass === sunUniforms.uNass, `${name}: bekommt die Nässe nicht`);
  }
  const anteile = [0, 0.25, 0.5, 0.75, 1].map((nass) => {
    let voll = 0;
    let n = 0;
    for (let s = 0; s < 900; s += 1.7) for (let x = -7; x < 11; x += 0.9) { n++; if (tief([x, s], nass) > 0.5) voll++; }
    return voll / n;
  });
  zahl.wasser = anteile.map((a) => Math.round(a * 100));
  ok(anteile[0] === 0, 'trocken stehen Pfützen');
  for (let i = 1; i < anteile.length; i++) ok(anteile[i] >= anteile[i - 1], `bei mehr Regen weniger Pfützen (${zahl.wasser})`);
  ok(anteile.at(-1) > 0.05 && anteile.at(-1) < 0.4, `im vollen Regen stehen ${zahl.wasser.at(-1)} % der Fahrbahn unter Wasser`);
}

// --- 2. Fest auf der Straße ---------------------------------------------------------------------------------------
{
  // Muster an dem Punkt der Fahrt sw (m) und quer x, wie ihn der Shader rechnet, wenn der Wagen bei s steht
  const lage = (s, sw, x) => {
    road.update(s, 0, 0, 0);
    return [x, nassUniforms.uNassS.value + (sw - s)];
  };
  for (const { name, sh } of belaege) ok(sh.vertexShader.includes('vNass = vec2( position.x, uNassS - ( modelMatrix * vec4( position, 1.0 ) ).z )'), `${name}: die Lage der Pfützen hängt nicht an der Straße`);
  let ab = 0;
  for (let i = 0; i < 1500; i++) {
    const sw = 100 + i * 137.31;
    const x = -7 + ((i * 7.13) % 18);
    const a = tief(lage(sw - 5, sw, x), 1);
    for (const vor of [40, 3, -8, -30]) ab = Math.max(ab, Math.abs(a - tief(lage(sw - vor, sw, x), 1)));
  }
  zahl.wandern = ab;
  ok(ab < 0.02, `Pfützen wandern beim Fahren (Abweichung bis ${ab.toFixed(3)})`);
  let anders = 0;
  for (let i = 0; i < 800; i++) {
    const p = [-7 + ((i * 7.13) % 18), i * 13.7];
    for (const f of pfuetzen) if (Math.abs(tief(p, 1) - tief(p, 1, f)) > 1e-9) anders++;
  }
  ok(!anders, `Autobahn und Straßen haben verschiedene Pfützen (${anders})`);
}

// --- 3. Trocken unter großen Dächern ------------------------------------------------------------------------------
for (const { name, sh } of belaege.slice(1)) {
  const F = sh.fragmentShader;
  const da = F.indexOf('float trockenK =');
  ok(F.includes('#define CW_TROCKEN') && da > 0 && da < F.indexOf('pfuetze *= 1.0 - trockenK;') && da < F.indexOf('nass *= 1.0 - trockenK;'), `${name}: Pfützen oder Lichtstreifen auch unter dem Dach des Terminals`);
}
{
  // Fahrbahn und Spiegelbilder fragen dieselben Kästen mit derselben Formel
  const trocken = rechner(TROCKEN_GLSL, 'cwTrocken');
  const boxen = [new THREE.Vector4(20, 60, -6, 9), new THREE.Vector4(80, 95, -20, -8), ...Array.from({ length: TROCKEN_MAX - 2 }, () => new THREE.Vector4(1e5, 1e5, 0, 0))];
  const uTrocken = boxen.map((b) => b.toArray());
  let drin = 0;
  for (let i = 0; i < 4000; i++) {
    const d = (i * 7.77) % 110;
    const x = -24 + ((i * 3.33) % 40);
    const k = trocken({ uTrocken }, [d, x]);
    if (k > 0.99) drin++;
    ok(Math.abs(k - trockenAnteil(boxen, d, x)) < 1e-9, `Trocken bei ${d} m, ${x}: Shader ${k}, erwartet ${trockenAnteil(boxen, d, x)}`);
  }
  ok(drin > 100, 'kein Punkt liegt unter dem Dach');
  const S = new Spiegelungen(kit.trockenU);
  ok(S.mesh.material.uniforms.uTrocken === kit.trockenU.uTrocken, 'Spiegelbilder kennen die Dächer der Fahrbahn nicht');
  ok(/gl_FragColor \*= 1\.0 - cwTrocken\( vec2\( vNass\.y - uNassS, vNass\.x \) \);/.test(S.mesh.material.fragmentShader), 'Wagen spiegeln sich auch unter dem Dach des Terminals');
}

// --- 4. Spiegelbild -----------------------------------------------------------------------------------------------
{
  const ort = rechner(SPIEGEL_GLSL, 'cwSpiegelort');
  const bild = rechner(SPIEGEL_GLSL, 'cwSpiegelbild');
  let n = 0;
  for (const auge of [[0, 1.2, 0.4], [1.9, 3.3, 9], [-3, 2.4, -30], [6, 14, 20]]) {
    for (const [x, z, y] of [[0, -20, 0], [3.75, -60, 0], [-12, -110, 0.6], [0, 0, 0], [-3.75, 25, 0]]) {
      const mass = [0.92, 1.45, 1, 1];
      const o = [x, y, z, 2.3];
      const ende = z + (auge[2] > z ? 2.3 : -2.3);
      for (const quer of [-1, 0, 0.6]) {
        for (const t of [0.2, 0.55, 1]) {
          const [px, pz, rho, D] = ort({}, auge, o, mass, [quer, t]);
          // Höhe, die dort zu sehen ist (die Formel des Bildes), und der Punkt des Wagens dazu
          const A = Math.max(auge[1] - y, 0.3);
          const h = (A * rho) / (D - rho);
          const w = [x + quer * mass[0] * 1.25, ende];
          const weg = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
          const ein = Math.atan2(h, weg(w, [px, pz]));
          const aus = Math.atan2(A, weg([auge[0], auge[2]], [px, pz]));
          const gerade = Math.abs(weg(w, [px, pz]) + weg([auge[0], auge[2]], [px, pz]) - weg(w, [auge[0], auge[2]]));
          n++;
          ok(D < 0.51 || (Math.abs(ein - aus) < 0.03 && gerade < 1e-6), `Spiegelbild am falschen Ort: Auge ${auge}, Wagen ${[x, z]}: Einfall ${ein.toFixed(3)}, Ausfall ${aus.toFixed(3)}`);
        }
      }
    }
  }
  zahl.orte = n;
  // In der Kurve: Der Blick läuft gerade, die Straße nicht. Jeder Punkt des Streifens liegt, gebogen, auf der Geraden vom
  // Wagen zum Auge (sonst stünde das Spiegelbild schräg neben dem Wagen)
  const gerade = rechner(SPIEGEL_GLSL, 'cwGeradeaus');
  const cwGebogen = ([x, z]) => {
    const c = curveAt(-z);
    const f = curveOffset(x, c.k, c.xr);
    return [c.x + f * Math.cos(c.th), c.z - f * Math.sin(c.th), Math.cos(c.th), -Math.sin(c.th)];
  };
  let schief = 0; // so weit läge er ohne die Korrektur daneben
  let rest = 0;
  for (const k of [1 / 1500, -1 / 400, 1 / 160]) {
    for (let j = 0; j < CURVE_N; j++) {
      const d = CURVE_D0 + j * CURVE_DS;
      curveTable.set(j, (Math.cos(k * d) - 1) / k, -Math.sin(k * d) / k, k * d, 0, k, 0, 0);
    }
    for (const auge of [[0, 1.2, 0.4], [1.9, 3.3, 9]]) {
      for (const [x, z] of [[0, -20], [3.75, -45], [-3.75, -80]]) {
        const o = [x, 0, z, 2.3];
        const fuss = cwGebogen([x, z + 2.3]);
        for (const t of [0, 0.3, 0.7, 1]) {
          const [px, pz, rho, D] = ort({}, auge, o, [0.92, 1.45, 1, 1], [0, t]);
          const ziel = [0, 2].map((i) => fuss[i / 2] + ((auge[i] - fuss[i / 2]) * rho) / D);
          const bei = (p) => Math.hypot(cwGebogen(p)[0] - ziel[0], cwGebogen(p)[1] - ziel[1]);
          schief = Math.max(schief, bei([px, pz]));
          rest = Math.max(rest, bei(gerade({ cwGebogen }, [px, pz], ziel)));
        }
      }
    }
  }
  curveTable.flat();
  zahl.kurve = rest;
  ok(schief > 0.5, `die Kurven sind zu schwach zum Prüfen (${schief.toFixed(2)} m)`);
  ok(rest < 0.03, `in der Kurve steht das Spiegelbild bis ${rest.toFixed(2)} m neben dem Wagen`);
  ok(/p\.xy = cwGeradeaus\( p\.xy,/.test(new Spiegelungen().mesh.material.vertexShader), 'der Streifen folgt der Kurve statt dem Blick');
  // Farben: an der Stelle des Rücklichts rot, beim Bremsen heller; vorn weiß, nur mit Licht; neben dem Wagen nichts
  const D = 30;
  const A = 1.2;
  const bei = (h) => (D * h) / (A + h); // ρ, an dem die Höhe h erscheint
  const lack = [0.2, 0.4, 0.6];
  const f = (o = {}) => {
    const q = { X: 0.7, h: 0.87, richtung: 1, brems: 0, pf: 1, nass: 1, an: 0, k: 1, D, ...o };
    return bild({}, [q.X, (q.D * q.h) / (A + q.h), q.D, A], [0.92, 1.45, q.k, q.richtung], [...lack, q.brems], [1, 1, 1], q.pf, 0, q.nass, q.an);
  };
  const rot = f();
  ok(rot[0] > 0.2 && rot[0] > 4 * rot[1], `Rücklicht spiegelt sich nicht rot (${rot.map((v) => v.toFixed(2))})`);
  ok(f({ brems: 1 })[0] > 2 * rot[0], 'Bremslicht spiegelt sich nicht heller');
  const weiss = f({ richtung: -1, an: 1 });
  ok(weiss[0] > 0.3 && weiss[2] > 0.7 * weiss[0], `Scheinwerfer spiegelt sich nicht weiß (${weiss.map((v) => v.toFixed(2))})`);
  ok(f({ richtung: -1, an: 0 })[0] < 0.3 * weiss[0], 'ausgeschaltete Scheinwerfer spiegeln sich');
  ok(f({ X: 1.6 }).every((v) => v < 0.02) && f({ h: 2.4 }).every((v) => v < 0.02), 'neben und über dem Wagen spiegelt sich etwas');
  ok(f({ nass: 0 }).every((v) => v === 0) && f({ k: 0 }).every((v) => v === 0), 'trockene Straße spiegelt');
  ok(f({ pf: 1 })[3] > f({ pf: 0 })[3], 'in der Pfütze spiegelt sich der Wagen nicht deutlicher als daneben');
  const nah = f({ X: 0, h: 0.5, D: 5 })[3];
  const fern = f({ X: 0, h: 0.5, D: 60 })[3];
  ok(fern > 2 * nah && fern <= 1, `flacher Blick spiegelt nicht stärker (nah ${nah.toFixed(2)}, fern ${fern.toFixed(2)})`);
  void bei;
}

// --- 5. Jeder Wagen einmal ----------------------------------------------------------------------------------------
{
  const S = new Spiegelungen();
  const an = () => [S.mesh.visible, S.mesh.geometry.instanceCount];
  S.leeren();
  S.fertig();
  ok(!an()[0] && an()[1] === 0, 'ohne Autos wird etwas gezeichnet');
  S.leeren();
  S.wagen(3.75, 0, -30, 0, 4.6, 1.8, 1.45, 0xff0000, true);
  S.wagen(-12, 0, -60, Math.PI, 4.2, 1.7, 1.5, 0x00ff00, false);
  S.wagen(0, 0, -SPIEGEL_WEIT - 1, 0, 4.2, 1.7, 1.5, 0x00ff00, false); // zu weit
  S.wagen(0, 0, -20, Math.PI / 2, 4.2, 1.7, 1.5, 0x00ff00, false); // quer nach einem Unfall
  S.fertig();
  ok(an()[0] && an()[1] === 2, `zwei Autos, ${an()[1]} Spiegelbilder`);
  const { aOrt, aMass, aFarbe } = S.werte;
  ok(aOrt.array[0] === 3.75 && aOrt.array[2] === -30 && Math.abs(aOrt.array[3] - 2.3) < 1e-6, 'Spiegelbild nicht unter seinem Wagen');
  ok(aMass.array[3] === 1 && aMass.array[7] === -1, 'Heck und Front vertauscht');
  ok(aFarbe.array[0] > 0.9 && aFarbe.array[1] < 0.01 && aFarbe.array[3] === 1 && aFarbe.array[7] === 0, 'Lack oder Bremslicht falsch');
  for (let i = 0; i < 100; i++) S.wagen(i, 0, -10, 0, 4, 1.8, 1.4, 0xffffff, false);
  S.fertig();
  ok(an()[1] <= aOrt.count, 'mehr Spiegelbilder als Platz');
  // Dichter Verkehr, mehr Wagen als Platz: Die nächsten spiegeln sich, und der eigene immer, obwohl er zuletzt kommt
  const weiten = Array.from({ length: 90 }, (_, i) => 8 + ((i * 37) % 90) * 1.7);
  S.leeren();
  weiten.forEach((w, i) => S.wagen(3.75, 0, i % 2 ? w : -w, 0, 4, 1.8, 1.4, 0xffffff, false));
  S.wagen(0, 0, 0.1, 0, 4.7, 1.9, 1.45, 0x0b0c0e, false);
  S.fertig();
  const drin = Array.from({ length: an()[1] }, (_, i) => Math.abs(aOrt.array[i * 4 + 2])).sort((a, b) => a - b);
  const soll = [0.1, ...weiten].sort((a, b) => a - b).slice(0, aOrt.count);
  ok(drin.length === soll.length && drin.every((w, i) => Math.abs(w - soll[i]) < 1e-4), `im dichten Verkehr spiegeln sich nicht die nächsten Wagen (${drin.slice(0, 3).map((w) => w.toFixed(1))} … ${drin.at(-1).toFixed(1)}, erwartet ${soll.slice(0, 3)} … ${soll.at(-1).toFixed(1)})`);
  // bild.js: alle drei Verkehrsströme, und der eigene Wagen nur, wenn man ihn sieht
  const text = readFileSync(new URL('../src/main/bild.js', import.meta.url), 'utf8');
  const teil = text.slice(text.indexOf('function spiegelnDerStrasse'), text.indexOf('export function renderFrame'));
  for (const strom of ['m.traffic.cars', 'm.traffic.oncoming', 'm.gegen.cars']) ok(teil.includes(strom), `${strom} spiegelt sich nicht`);
  ok(/if \(!cockpitOn && !tvRun\.lauf\) \{[\s\S]*carMatrix/.test(teil), 'der eigene Wagen spiegelt sich auch im Cockpit oder bei BrunnenTV Sport');
}

// --- 6. Laternen --------------------------------------------------------------------------------------------------
{
  const glanz = rechner(LATERNEN_GLSL, 'cwLaternenGlanz');
  const licht = (lampe, auge, p, a) => {
    const U = { cameraPosition: auge, uLaternenN: lampe ? 1 : 0, uLaternen: [[...(lampe ?? [0, 0, 0]), 18]], uLaternenFarbe: [1, 1, 1] };
    return glanz(U, [auge[0] - p[0], auge[1], auge[2] - p[1]], [0, 1, 0], a)[0];
  };
  const PF = 0.045;
  const FEUCHT = 0.16;
  // (die Rauheiten im Shader der Fahrbahn)
  for (const { name, sh } of belaege) {
    const F = sh.fragmentShader.slice(sh.fragmentShader.indexOf('void main()'));
    const frage = F.indexOf('if ( uLaternenN > 0 )');
    ok(frage > 0 && F.indexOf('cwLaternenGlanz(') > frage && F.includes(`mix( ${FEUCHT}, ${PF}, pfuetze )`), `${name}: Streifen der Laternen fehlen oder werden auch am Tag gerechnet`);
  }
  for (const lampe of [[5.5, 6, -40], [-4, 5, -75], [6, 11, -30], [3, 25, -120]]) {
    for (const auge of [[1.75, 1.25, 0], [1.75, 3.6, 8]]) {
      const D = Math.hypot(lampe[0] - auge[0], lampe[2] - auge[2]);
      const auf = (t, quer = 0) => [auge[0] + (lampe[0] - auge[0]) * t + (quer * (auge[2] - lampe[2])) / D, auge[2] + (lampe[2] - auge[2]) * t + (quer * (lampe[0] - auge[0])) / D];
      const reihe = (a, quer) => Array.from({ length: 400 }, (_, i) => licht(lampe, auge, auf((i + 0.5) / 400, quer), a));
      const wo = `Laterne ${lampe}, Auge ${auge}`;
      const spiegelpunkt = auge[1] / (auge[1] + lampe[1]);
      const pf = reihe(PF);
      const feucht = reihe(FEUCHT);
      const spitze = Math.max(...pf);
      const bei = (pf.indexOf(spitze) + 0.5) / 400;
      ok(Math.abs(bei - spiegelpunkt) < 0.06, `${wo}: am hellsten bei ${bei.toFixed(2)} des Wegs statt am Spiegelpunkt ${spiegelpunkt.toFixed(2)}`);
      ok(spitze > 3 * Math.max(...feucht), `${wo}: in der Pfütze nicht heller als auf feuchtem Asphalt`);
      // ein Streifen: längs viel weiter als quer
      const m = Math.max(...feucht);
      const lang = (feucht.filter((v) => v > m / 3).length / 400) * D;
      const j = feucht.indexOf(m);
      let breit = 0;
      while (breit < 20 && licht(lampe, auge, auf((j + 0.5) / 400, breit), FEUCHT) > m / 3) breit += 0.05;
      ok(lang > 3 * 2 * breit, `${wo}: der Schein ist ${lang.toFixed(1)} m lang und ${(2 * breit).toFixed(1)} m breit, kein Streifen`);
    }
  }
  ok(licht(null, [0, 1.2, 0], [0, -10], PF) === 0, 'ohne Laternen ein Streifen');

  // welche Laternen: die nächsten zuerst, höchstens so viele wie Plätze, jede an ihrem Ort
  const karte = new Lichtkarte();
  const q = (u, x, art = 'laterne') => ({ x, u, h: 6, nx: 0, ny: -1, nu: 0, a: 1, glanz: 0, farbe: [1, 1, 1], art });
  const quellen = Array.from({ length: 60 }, (_, i) => (i % 3 ? q(i * 9, i % 2 ? 6 : -6) : q(i * 9, 9, 'fenster')));
  const orte = [{ s0: 1000, quellen, a: 0.5, b: 0.02 }, { s0: 1210, quellen: quellen.slice(0, 20), a: 0, b: 0 }];
  sunUniforms.uLampe.value = 1;
  for (const s of [990, 1100, 1204.5, 1405, 2000]) {
    karte.update(s, orte);
    const out = Array.from({ length: LATERNEN_MAX }, () => ({}));
    const n = karte.laternen(out, 40, SPIEGEL_WEIT);
    const alle = orte.flatMap(({ s0, quellen: Q, a, b }) => Q.filter((v) => v.art === 'laterne').map((v) => ({ d: s0 + v.u - s, x: v.x + a + b * (s0 + v.u - s) }))).filter((v) => v.d >= -40 && v.d <= SPIEGEL_WEIT).sort((v, w) => Math.abs(v.d) - Math.abs(w.d));
    const da = out.slice(0, n);
    ok(n === Math.min(alle.length, LATERNEN_MAX), `bei ${s}: ${n} Laternen statt ${Math.min(alle.length, LATERNEN_MAX)}`);
    ok(new Set(out).size === LATERNEN_MAX, `bei ${s}: ein Platz doppelt vergeben`);
    ok(da.every((v, i) => Math.abs(Math.abs(v.d) - Math.abs(alle[i].d)) < 1e-9), `bei ${s}: nicht die nächsten`);
    ok(da.every((v) => alle.some((w) => Math.abs(w.d - v.d) < 1e-9 && Math.abs(w.x - v.x) < 1e-9) && v.y === 6 && v.kraft > 0), `bei ${s}: eine Laterne steht falsch`);
  }
  // nur nachts im Regen, und dort, wo sie in der gebogenen Welt stehen
  karte.update(1100, orte);
  const U = nassUniforms;
  for (const [uLampe, nass, soll] of [[0, 1, false], [1, 0, false], [1, 1, true], [0.4, 0.5, true]]) {
    sunUniforms.uLampe.value = uLampe;
    sunUniforms.uNass.value = nass;
    laternenSpiegeln(karte);
    ok(U.uLaternenN.value > 0 === soll, `Lampenlicht ${uLampe}, Nässe ${nass}: ${U.uLaternenN.value} Laternen spiegeln sich`);
  }
  const out = Array.from({ length: LATERNEN_MAX }, () => ({}));
  karte.laternen(out, 40, SPIEGEL_WEIT);
  ok(out.every(({ x, y, d }, i) => curvePoint(new THREE.Vector3(x, y, -d)).distanceTo(U.uLaternen.value[i]) < 1e-6), 'eine Laterne spiegelt sich am falschen Ort');
  sunUniforms.uLampe.value = 0;
  sunUniforms.uNass.value = 0;
  laternenSpiegeln(karte);
}

// --- 7. Licht bei Regen -------------------------------------------------------------------------------------------
{
  const imShader = rechner(`float an() { return ${REGENLICHT_GLSL}; }`, 'an');
  for (let i = 0; i <= 20; i++) ok(Math.abs(imShader({ uNass: i / 20 }) - regenlicht(i / 20)) < 1e-9, `Scheinwerfer bei Nässe ${i / 20}: eigener Wagen und Verkehr verschieden`);
  ok(regenlicht(0) === 0 && regenlicht(1) > 0.4, 'Scheinwerfer im Regen aus oder bei Trockenheit an');
  ok(PFUETZEN_GLSL.includes('uniform float uNass;'), 'Pfützen ohne Nässe');
}

console.log(`nasse-strasse-test: ${zahl.wasser.join(' / ')} % der Fahrbahn unter Wasser bei Nässe 0 / 25 / 50 / 75 / 100 %, Pfützen wandern ${zahl.wandern.toExponential(1)}, ${zahl.orte} Spiegelpunkte, in Kurven bis ${(zahl.kurve * 100).toFixed(1)} cm daneben`);
console.log(`${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
