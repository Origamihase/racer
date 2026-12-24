// Prüfstand Dunst und Nebel (src/world/sky.js, Stylized 3D, Paket P6, 09.12.2026): node tools/dunst-test.mjs
// Vorher lief die Welt in einen warmen, fast weißen Dunst (OKLab L 0,905): unter den Hügeln stand ein weißer Streifen,
// heller als alles davor und dahinter, von oben verblasste die Landschaft schon nach wenigen hundert Metern, und hinter
// dem Wagen stand im Innenspiegel eine beigefarbene Wand. Festgehalten wird, was Ferne jetzt ausmacht:
// 1. Dunst und Nebel haben die Farbe des Himmels am Horizont: hell, aber nicht weiß (L 0,86 bis 0,88), ein kaum buntes
//    Himmelsblau, höchstens 0,03 heller als das helle Blau darüber. Gerechnet wie auf dem Bildschirm: Sättigung des
//    Weltbilds wie die Komposition bei klarem Himmel (1,08), dann die Tonwerte der Welt (fx/tonwerte.js).
// 2. Sichtweite nach vorn: der Nebel beginnt bei 450 m und ist bei 1.550 m dicht, wo die Welt endet; im Regen wie
//    bisher 18 bis 430 m.
// 3. Rückwärts setzt der Nebel früher, aber sachter ein (bei 60 m ein Hauch, bei 80 m höchstens ein Fünftel, bei 100 m
//    höchstens die Hälfte) und ist dicht, bevor die Welt hinter dem Wagen endet (VIEW_BEHIND); der Shader rechnet
//    dasselbe wie backFog.
// 4. Hügelketten: je ferner, desto mehr Dunst.
// 5. Boden der Umgebungskarte bei Sonne neutral warm (kein Grünstich im schwarzen Lack), so hell wie das frühere
//    Dunkelgrün (±2 %); im Regen unverändert.
import * as THREE from 'three';
import { tonwert } from '../src/fx/tonwerte.js';
import { oklab, farbton } from './lib/stilmass.mjs';
import { VIEW_BEHIND } from '../src/world/road.js';

const { Sky, SKY, FOG, ENV_GROUND, backFog, platzDunst } = await import('../src/world/sky.js');

let failed = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    failed++;
    console.error('✗ ' + msg);
  }
};
const f3 = (v) => v.toFixed(3);

// --- 1. Farbe des Dunsts am Bildschirm ----------------------------------------------------------------------------
const zuSrgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
/** Bildschirmfarbe eines linearen Werts des Weltbilds bei klarem Himmel: OKLab L, Buntheit C, Farbton h. */
function schirm(rgb) {
  const luma = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  const satt = rgb.map((v) => luma + (v - luma) * 1.08);
  const [L, a, b] = oklab(...tonwert(satt).map((v) => Math.round(zuSrgb(v) * 255)));
  return { L, C: Math.hypot(a, b), h: farbton(a, b) };
}
const dunst = schirm(SKY.haze);
const blau = schirm(SKY.low);
ok(dunst.L >= 0.86 && dunst.L <= 0.88, `Dunst bei L ${f3(dunst.L)} statt 0,86 bis 0,88 (vorher fast weiß: 0,905)`);
ok(dunst.h >= 220 && dunst.h <= 270, `Dunst im Farbton ${dunst.h.toFixed(0)}° statt Himmelsblau (220 bis 270°)`);
ok(dunst.C >= 0.015 && dunst.C <= 0.045, `Dunst mit Buntheit ${f3(dunst.C)} statt kaum bunt (0,015 bis 0,045)`);
ok(dunst.L - blau.L <= 0.03, `Dunst ${f3(dunst.L - blau.L)} heller als das helle Blau darüber (höchstens 0,03): weißer Streifen`);

// --- 2. Sichtweite nach vorn ------------------------------------------------------------------------------------------
ok(FOG.near === 450 && FOG.far === 1550, `Nebel bei klarem Himmel ${FOG.near} bis ${FOG.far} m statt 450 bis 1.550 m`);
ok(FOG.rainNear === 18 && FOG.rainFar === 430, `Nebel im Regen ${FOG.rainNear} bis ${FOG.rainFar} m statt wie bisher 18 bis 430 m`);

// --- 3. Rückwärts -----------------------------------------------------------------------------------------------------
// sacht: früher als bis 09.12.2026 (60 m), aber langsamer (damals bei 80 m 0,18, bei 100 m 0,55)
ok(backFog(40) === 0, `Rückwärts-Nebel schon bei 40 m (${f3(backFog(40))})`);
ok(backFog(60) > 0 && backFog(60) < 0.05, `Rückwärts-Nebel bei 60 m ${f3(backFog(60))} statt eines Hauchs (über 0, unter 0,05)`);
ok(backFog(80) <= 0.2, `Rückwärts-Nebel bei 80 m ${f3(backFog(80))} statt höchstens ein Fünftel`);
ok(backFog(100) <= 0.5, `Rückwärts-Nebel bei 100 m ${f3(backFog(100))} statt höchstens die Hälfte`);
ok(backFog(VIEW_BEHIND - 5) === 1, `Rückwärts-Nebel bei ${VIEW_BEHIND - 5} m nicht dicht (${f3(backFog(VIEW_BEHIND - 5))}): Ende der Welt sichtbar`);
for (let z = 40; z < VIEW_BEHIND - 5; z += 5) ok(backFog(z + 5) >= backFog(z), `Rückwärts-Nebel wird bei ${z} m dünner`);
{
  const fs = THREE.ShaderChunk.fog_fragment;
  ok(fs.includes('smoothstep( uCwBack.x, uCwBack.y, vFogBack )') && fs.includes('cwBackFog * cwBackFog *'), 'Shader rechnet den Rückwärts-Nebel nicht wie backFog');
  ok(backFog(200, true) === 0 && backFog(245, true) === 0.25 && backFog(290, true) === 1, 'Am Platz reicht die Welt weiter als im Spiegel');
  if (platzDunst) {
    // Auch vor dem ersten Schnitt gebaute Materialien müssen umschalten, ebenso bei der Rückkehr zur Fahrt.
    const u = THREE.UniformsUtils.clone(THREE.ShaderLib.standard.uniforms).uCwBack;
    for (const [an, regen, von, bis] of [[false, 0, 40, 135], [true, 0, 200, 290], [true, 0.5, 120, 212.5], [true, 1, 40, 135], [false, 0, 40, 135]]) {
      platzDunst(an, regen);
      ok(u?.value[0] === von && u?.value[1] === bis && u.value[3] === von + 20 && u.value[3] < bis, `Sicht nach hinten ${von} bis ${bis} m, Szene ${an}, Regen ${regen}`);
    }
  }
}

// Am Halt Stück für Stück prüfen, ob der tatsächlich gebaute Weg bis hinter die Dunstgrenze reicht.
// In kleinen Orten beginnt der Zubringer bereits 180 m hinter der Insel.
{
  const { Trip } = await import('../src/game/trip.js');
  const { places } = await import('../src/map/graph.js');
  const { eachPiece, XXL_BEHIND, buchtOf } = await import('../src/world/xxl/plan.js');
  const { autoTarget } = await import('../src/world/xxl/world.js');
  const { startbar } = await import('../src/game/starts.js');
  let plaetze = 0;
  let buchten = 0;
  for (const ort of places) for (const start of [false, true]) {
    if (start && !startbar(ort.i)) continue;
    const T = new Trip();
    if (start) T.reset(ort.node, ort.i);
    else T.setTarget(ort.i);
    let ortsteil;
    for (let s = T.s, j = 0; j < 90000; j++, s += 25) {
      ortsteil = T.cur.sections.find((c) => c.kind === 'stadt' && c.place === ort.i && !!c.start === start);
      if (ortsteil && ortsteil.s0 - s < 1200) break;
      T.update(s, autoTarget(T, null));
    }
    ok(!!ortsteil, ort.name + ': Ort nicht erreicht');
    if (!ortsteil) continue;
    const b = buchtOf(ortsteil, true);
    for (const halt of [start ? null : ortsteil.spotS, b ? (b.s0 + b.s1) / 2 : null]) {
      if (halt == null) continue;
      if (halt === ortsteil.spotS) plaetze++;
      else buchten++;
      T.update(halt, 9);
      let bis = halt - XXL_BEHIND;
      eachPiece(T, null, (key, path, sec, prev, next, stueck) => {
        if (stueck.a <= bis + 1e-5) bis = Math.max(bis, stueck.b);
      });
      ok(bis >= halt && backFog(XXL_BEHIND - 10, true) === 1, `${ort.name} bei ${halt}: Straße und Wiese nur bis ${bis}`);
    }
  }
  ok(plaetze === places.length && buchten > 500, `${plaetze} Plätze und ${buchten} Parkbuchten geprüft`);
  console.log(`Sicht am Platz an ${plaetze} Brunnen und ${buchten} Parkbuchten geprüft`);
}

// --- 4. Hügelketten -------------------------------------------------------------------------------------------------
{
  const sky = Object.create(Sky.prototype);
  sky.uniforms = { uFog: { value: new THREE.Color() }, uOvercast: { value: 0 } };
  sky.sunDirMap = new THREE.Vector3(0.52, 0.6, 0.6).normalize();
  sky.sunDir = sky.sunDirMap.clone();
  sky.buildHills();
  const hz = Object.fromEntries(sky.hillLayers.map((L) => [L.key, L.haze]));
  ok(hz.far > hz.mid && hz.mid > hz.near, `Hügelketten: Dunst fern ${hz.far}, mittel ${hz.mid}, nah ${hz.near} (je ferner, desto mehr)`);
  ok(hz.far >= 0.25, `ferne Kette mit Dunst ${hz.far}: nicht bläulich aufgehellt (mindestens 0,25)`);
}

// --- 5. Boden der Umgebungskarte ------------------------------------------------------------------------------------
{
  const Y = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const [r, g, b] = ENV_GROUND.fair;
  ok(r >= g && g >= b, `Boden der Umgebungskarte ${ENV_GROUND.fair.join('/')} nicht neutral warm (Rot ≥ Grün ≥ Blau)`);
  const k = Y(ENV_GROUND.fair) / Y([0.2, 0.24, 0.15]);
  ok(Math.abs(k - 1) <= 0.02, `Boden der Umgebungskarte ${(k * 100).toFixed(1)} % so hell wie das frühere Dunkelgrün (erlaubt ±2 %)`);
  ok(ENV_GROUND.rain.join('/') === '0.12/0.13/0.13', `Boden der Umgebungskarte im Regen ${ENV_GROUND.rain.join('/')} statt wie bisher 0.12/0.13/0.13`);
}

console.log(
  `Dunst bei L ${f3(dunst.L)}, C ${f3(dunst.C)}, ${dunst.h.toFixed(0)}° (Blau darüber L ${f3(blau.L)}); Nebel ${FOG.near}–${FOG.far} m;`
    + ` rückwärts bei 80/100/120 m ${f3(backFog(80))}/${f3(backFog(100))}/${f3(backFog(120))}`,
);
if (failed) {
  console.error(`dunst-test: ${failed} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`dunst-test grün: ${checks} Prüfungen`);
