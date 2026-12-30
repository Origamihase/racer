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
// 6. Hinter dem Wagen verschwinden die Hügel im selben Dunst wie die Häuser davor (30.12.2026): Ihrem Material fehlte
//    uCwBack, im Innenspiegel standen weiße Häuser vor klaren dunklen Hügeln.
// 7. Hohes in der Ferne steht nicht weiß vor grünen Hängen (30.12.2026, Bad Hindelang und Bacharach): Es hat höchstens so
//    viel Dunst wie die Kette dahinter und löst sich am Ende der Sicht aus deren Farbe. Gerechnet mit dem Shader selbst,
//    auch neben der Fläche, wo die Kantenglättung rechnet (Rundfahrt, Halt 14: Rot −0,023 am Rand der Wiese).
import * as THREE from 'three';
import { tonwert } from '../src/fx/tonwerte.js';
import { oklab, farbton } from './lib/stilmass.mjs';
import { rechner } from './lib/glsl.mjs';
import { VIEW_BEHIND } from '../src/world/road.js';

const { Sky, SKY, FOG, ENV_GROUND, backFog, platzDunst, FERN } = await import('../src/world/sky.js');
const { HANG_R } = await import('../src/world/hang.js');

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
  ok(fs.includes('smoothstep( uCwBack.x, uCwBack.y, vFogBack.x )') && fs.includes('cwBackFog * cwBackFog *'), 'Shader rechnet den Rückwärts-Nebel nicht wie backFog');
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

// --- 6. und 7. Hügel hinter dem Wagen, Hohes vor den Hügeln ----------------------------------------------------------
{
  const sky = Object.create(Sky.prototype);
  sky.uniforms = { uFog: { value: new THREE.Color(...SKY.haze) }, uOvercast: { value: 0 }, uTimeSky: { value: new THREE.Vector2() } };
  sky.sunDirMap = new THREE.Vector3(0.52, 0.6, 0.6).normalize();
  sky.sunDir = sky.sunDirMap.clone();
  sky.overcast = 0;
  sky.psi = 0.7;
  sky.hills = sky.buildHills();
  const { uCwBack, uCwFern, uCwKette } = THREE.ShaderLib.standard.uniforms;
  sky.hills.traverse((o) => {
    if (o.isMesh) ok(o.material.uniforms.uCwBack?.value === uCwBack.value, 'Die Hügel kennen den Rückwärts-Nebel nicht: Hinter blassen Häusern stehen sie klar im Innenspiegel');
  });

  // (punkt mischt unten selbst: Die Materialien der Szene müssen dieselben Werte auch verwenden)
  const { fog_vertex: ecke, fog_fragment: farbe } = THREE.ShaderChunk;
  ok(ecke.includes('vFogBack.yzw = cwFern( cwOrt - cameraPosition') && farbe.includes('min( fogFactor, vFogBack.y )') && farbe.includes('cwDunst( fogColor, vFogBack.zw ), fogFactor )'), 'Die Welt rechnet den Dunst für Fernes nicht: Der nächste Ort steht weiß vor den Hügeln');
  const cwFern = rechner(THREE.ShaderChunk.fog_pars_vertex, 'cwFern');
  const cwDunst = rechner(THREE.ShaderChunk.fog_pars_fragment, 'cwDunst');
  const nebel = (weit) => THREE.MathUtils.smoothstep(weit, FOG.near, FOG.far);
  const kamera = [8, 2, 0];
  const dunst = (davor, art) => cwDunst({ uCwKette: [0, 1, 2].map((i) => Array.from(uCwKette.value.subarray(4 * i, 4 * i + 4))) }, SKY.haze, [davor, art]);
  // Farbe eines Punkts in der Entfernung weit, der im Bild so hoch steht wie die Stelle hoch auf der Kette dahinter
  const punkt = (weit, hoch, peilung, eigen, hinten = 0) => {
    const F = Array.from({ length: uCwFern.value.length / 4 }, (_, i) => Array.from(uCwFern.value.subarray(4 * i, 4 * i + 4)));
    const [deckt, davor, art] = cwFern({ uCwFern: F, cameraPosition: kamera }, [Math.sin(peilung) * weit, ((hoch - kamera[1]) * weit) / HANG_R, -Math.cos(peilung) * weit], weit, hinten);
    const misch = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const ziel = dunst(davor, art);
    return { deckt, davor, farbe: misch(eigen, ziel, Math.min(nebel(weit), deckt)) };
  };
  const L = (c) => oklab(...tonwert(c).map((v) => Math.round(zuSrgb(v) * 255)))[0];
  const fels = [0.3, 0.3, 0.3];
  sky.stelleFern(0, FOG.far);
  // Neben der Fläche (Kantenglättung) stehen die Werte der Ecken weit über ihren Grenzen: Heraus kommt trotzdem eine der Farben
  for (const [davor, art] of [[-0.4, 0.5], [1.7, 0.5], [0.5, -0.8], [1, 3.1], [-2, -2], [3, 4]]) {
    const am = dunst(Math.min(Math.max(davor, 0), 1), Math.min(Math.max(art, 0), 2));
    const f = dunst(davor, art);
    ok(f.every((v, i) => v >= 0 && Math.abs(v - am[i]) < 1e-9), `Dunst am Rand einer Fläche (Anteil ${davor}, Art ${art}): ${f.map((v) => v.toFixed(3))} statt ${am.map((v) => v.toFixed(3))}, im Bild ein kaputter Punkt`);
  }
  const richtungen = Array.from({ length: 48 }, (_, i) => (i / 48) * 2 * Math.PI);
  for (const p of richtungen) {
    // (die Kette ist hier überall höher als 60 m: erfundene Kuppen, 2080 m weit 60 bis 180 m)
    const [ganzFern, ende, mitte] = [2000, 1550, 1200].map((w) => punkt(w, 45, p, fels));
    ok(L(ganzFern.farbe) < 0.72 && ganzFern.davor > 0.7, `Peilung ${p.toFixed(1)}: Ein Berg in 2000 m steht mit L ${f3(L(ganzFern.farbe))} als heller Kegel vor den Hängen`);
    ok(ende.deckt === 1 && L(ende.farbe) < 0.72, `Peilung ${p.toFixed(1)}: Am Ende der Sicht ist er schon oder noch weiß zu sehen (L ${f3(L(ende.farbe))})`);
    ok(mitte.deckt < 0.25 && L(mitte.farbe) - L(fels) < 0.12, `Peilung ${p.toFixed(1)}: In 1200 m hat er ${f3(mitte.deckt)} Dunst, die Kette dahinter kaum ein Fünftel`);
    // weich heran: kein Sprung von 10 zu 10 Metern
    let sprung = 0;
    for (let w = 2000; w > 300; w -= 10) sprung = Math.max(sprung, ...punkt(w, 45, p, fels).farbe.map((v, i) => Math.abs(v - punkt(w - 10, 45, p, fels).farbe[i])));
    ok(sprung < 0.03, `Peilung ${p.toFixed(1)}: beim Heranfahren springt die Farbe um ${f3(sprung)}`);
    const boden = punkt(1400, 4, p, fels);
    ok(boden.deckt === 1 && boden.davor === 0, 'Der Nebel am Boden hat sich geändert: Das Ende der Welt wäre zu sehen');
    const himmel = punkt(2000, 600, p, fels);
    ok(himmel.deckt === 1 && himmel.davor < 0.01, 'Was weit über die Kette ragt, kommt grün statt aus dem Dunst');
  }
  // dieselbe Richtung wie die Kette im Bild: Kurs und Linksverkehr drehen beide gleich
  for (const [psi, mirror] of [[0, false], [0.7, false], [-2.1, true]]) {
    Object.assign(sky, { psi, mirror });
    sky.stelleFern(0, FOG.far);
    let daneben = 0;
    for (const a of richtungen) {
      const ort = new THREE.Vector3(Math.sin(a) * (mirror ? -1 : 1), 0, -Math.cos(a)).applyAxisAngle(new THREE.Vector3(0, 1, 0), -psi);
      const kamm = uCwFern.value[2 * (Math.round((a / (2 * Math.PI)) * FERN.n) % FERN.n)];
      const bei = (h) => punkt(2000, h, Math.atan2(ort.x, -ort.z), fels).davor;
      if (!(bei(0.8 * kamm) > 0.5 && bei(1.25 * kamm + 15) < 0.1)) daneben++;
    }
    ok(daneben <= 4, `Kurs ${psi}${mirror ? ', Linksverkehr' : ''}: In ${daneben} von 48 Richtungen liegt der Kamm für Fernes woanders als im Bild`);
  }
  // bei Regen gilt der Nebel wie bisher, bei Nacht ist die Kette dunkel
  sky.overcast = 1;
  sky.stelleFern(0, FOG.rainFar);
  ok(punkt(400, 45, 1, fels).deckt === 1 && punkt(400, 45, 1, fels).davor === 0, 'Im Regen steht Hohes klar im Grau');
  sky.overcast = 0;
  sky.uniforms.uTimeSky.value.set(1, 0);
  sky.stelleFern(0, FOG.far);
  ok(Math.max(...uCwKette.value.slice(0, 8)) < 0.05, 'Nachts leuchtet die Farbe der Ketten im fernen Dunst');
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
