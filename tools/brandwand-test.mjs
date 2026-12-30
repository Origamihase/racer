// Seitenwände, Giebel und Lauben der Häuser (Durchsicht aller Städte, 30.12.2026, „Suche nach Fehlern und
// Optimierungspotenzial“). Gebaut wie im Spiel, ohne Grafikkarte:
//  1. Der Giebel eines Satteldachs endet in der Dachplatte, mindestens 11 cm unter den Ziegeln und nie unter ihrer
//     Unterseite, nah und fern, auch unter dickem Reet. 7 cm darunter stand seine Kante auf Bildern ohne Grafikkarte als
//     gestrichelte helle Linie auf den Dächern, und auf der Karte flimmert sie ab rund 400 m.
//  2. Am Mansarddach ist der Rand des Giebels zur Straße mit dem Dach verkleidet: In der Fuge zwischen zwei Häusern stand
//     sonst sonniger Putz als heller Strich.
//  3. Nichts an der Seitenwand ragt über das Dach, und die Farbe des Obergeschosses hängt nicht ins helle Erdgeschoss.
//  4. Keine Seitenwand am Ende einer Zeile ist kahl, und sie sind verschieden: Fenster, Balken, Holz oder Schiefer im
//     Giebel, Anker, Plakat, wilder Wein.
//  5. Der wilde Wein ist ein gewölbtes Polster in zwei Grüntönen und steht im Winter nicht da.
//  6. Ein Sockel aus eigenem Stein hat eine Farbe, vom Boden bis zur Oberkante des Bands.
//  7. Lauben haben Rundbögen auf schlanken Pfeilern: Zur Mitte jeder Achse ist unter dem Sturz offen, am Pfeiler zu.
//  8. Die Leuchtkästen von Kino und Hotel leuchten nachts, mit jeder Aufschrift, die dort hängen kann, und nur sie.
//   node tools/brandwand-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau, LEUCHTFELDER, atlasUV } = await import('../src/world/kit/citycore.js');
const { house } = await import('../src/world/kit/haus-bau.js');
const { schildReihe, GRUNDFELDER } = await import('../src/world/kit/schilder.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 25) console.error('FEHLER: ' + msg);
}

const EIMER = ['tint', 'fixed', 'gloss', 'roof', 'light'];
/** Dreiecke eines gebauten Hauses: { e: Eimer, p: Ecken, c: Farbe, n: Normale }. */
function dreiecke(g) {
  const out = [];
  for (const e of EIMER) {
    const geo = g[e];
    if (!geo) continue;
    const [P, C, I] = [geo.attributes.position, geo.attributes.color, geo.index];
    for (let i = 0; i < (I ? I.count : P.count); i += 3) {
      const k = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j));
      const p = k.map((j) => [P.getX(j), P.getY(j), P.getZ(j)]);
      const [u, v] = [1, 2].map((j) => p[j].map((x, a) => x - p[0][a]));
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1;
      out.push({ e, p, n: n.map((x) => x / l), flaeche: l / 2, c: [C.getX(k[0]), C.getY(k[0]), C.getZ(k[0])] });
    }
  }
  return out;
}
const baue = (p, lod = 0, winter = false) => {
  const b = new Bau({ lod });
  b.winter = winter;
  const info = house(b, p);
  return { info, t: dreiecke(b.done({ name: 'haus' })) };
};
/** Schnitt der Senkrechten durch (x, z) mit einem Dreieck: Höhe oder null. */
function hoehe({ p: [a, b, c] }, x, z) {
  const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
  if (Math.abs(det) < 1e-9) return null;
  const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
  const l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
  return l1 < -1e-5 || l2 < -1e-5 || 1 - l1 - l2 < -1e-5 ? null : l1 * a[1] + l2 * b[1] + (1 - l1 - l2) * c[1];
}
const grund = { w: 8, d: 9, floors: 3, dormers: 0, chimney: false, roofTint: true };

// --- 1. Giebel unter der Dachhaut -----------------------------------------------------------------------------------------
let giebel = 0;
for (const lod of [0, 1]) for (const roof of ['side', 'front']) for (const roofT of [undefined, 0.3, 0.5]) for (const terrace of [true, false]) for (const rh of [2.2, 4.4, 6]) {
  const { info, t } = baue({ ...grund, roof, roofT, terrace, rh }, lod);
  const haut = t.filter((d) => d.e === 'roof' && d.n[1] > 0.15);
  const unter = t.filter((d) => d.e === 'fixed' && d.n[1] < -0.15);
  for (const d of t) {
    if (d.e !== 'tint' || Math.abs(d.n[1]) > 0.05) continue;
    for (const q of d.p) {
      if (q[1] < info.eaves + 0.02) continue;
      giebel++;
      const ueber = haut.map((h) => hoehe(h, q[0], q[2])).filter((y) => y !== null && y > q[1] - 0.05);
      const luft = Math.min(...ueber) - q[1];
      ok(luft > 0.11, `${roof} ${lod ? 'fern' : 'nah'}, Dach ${roofT ?? 0.24} dick: Der Giebel endet ${(luft * 100).toFixed(1)} cm unter den Ziegeln`);
      const platte = unter.map((h) => hoehe(h, q[0], q[2])).filter((y) => y !== null && Math.abs(y - q[1]) < 0.6);
      ok(platte.some((y) => y < q[1] + 0.001), `${roof} ${lod ? 'fern' : 'nah'}, Dach ${roofT ?? 0.24} dick: Zwischen Giebel und Dachplatte klafft ein Spalt`);
    }
  }
}
ok(giebel >= 72, `nur ${giebel} Giebelspitzen geprüft`);

// --- 2. Mansarddach: Verkleidung am Rand zur Straße ------------------------------------------------------------------------
for (const lod of [0, 1]) {
  const { info, t } = baue({ ...grund, roof: 'mansard', terrace: true, rh: 2.8 }, lod);
  for (const s of [-1, 1]) {
    // Stirn des Dachs von der Seite: 12 cm hinter der Schräge steht Dach, 60 cm dahinter Putz
    const stirn = t.filter((d) => d.n[0] * s > 0.99 && d.p.every((q) => q[1] > info.eaves - 0.01 && Math.abs(q[0]) > grund.w / 2));
    for (const f of [0.1, 0.5, 0.9]) {
      const y = info.eaves + 2.8 * f;
      const kante = 0.3 - 1.45 * f;
      const was = (z) => stirn.filter(({ p }) => {
        const m = p.map((q) => [q[2], q[1]]);
        const kreuz = [0, 1, 2].map((i) => (m[(i + 1) % 3][0] - m[i][0]) * (y - m[i][1]) - (m[(i + 1) % 3][1] - m[i][1]) * (z - m[i][0]));
        return kreuz.every((x) => x > -1e-6) || kreuz.every((x) => x < 1e-6);
      }).map((d) => d.e);
      ok(was(kante - 0.12).join() === 'roof', `Mansarde: In der Fuge zum Nachbarn steht ${was(kante - 0.12).join() || 'nichts'} statt des Dachs`);
      ok(was(kante - 0.6).join() === 'tint', `Mansarde: Der Giebel dahinter ist ${was(kante - 0.6).join() || 'offen'} statt verputzt`);
    }
  }
}

// --- 3. und 4. Seitenwände am Ende der Zeile -------------------------------------------------------------------------------
/** Was an der Wand der Seite s (±1) sitzt, ohne die Wand selbst: Dreiecke höchstens 40 cm davor, nach außen gewandt oder schräg. */
const anDerWand = (t, s, w, z0) => t.filter((d) => d.e !== 'tint' && d.e !== 'roof' && d.n[0] * s > 0.3 && d.flaeche > 0.002
  && d.p.every((q) => q[0] * s > w / 2 + 0.008 && q[0] * s < w / 2 + 0.4 && q[2] < z0 - 0.02 && q[1] > 0.95));
const STILE = [{ style: 'plaster' }, { style: 'timber' }, { style: 'brick', ziegel: true }, { style: 'siding' }, { style: 'plaster', gegend: 'alpine' }, { style: 'plaster', gegend: 'schiefer' }, { style: 'plaster', gegend: 'dutch', ziegel: true }];
let waende = 0;
for (const stil of STILE) {
  const bilder = new Set();
  for (const roof of ['side', 'front', 'mansard', 'hip']) for (const w of [6, 7, 7.5, 8, 9, 10]) for (const floors of [2, 3]) {
    const { info, t } = baue({ ...grund, ...stil, roof, w, floors, terrace: true });
    for (const s of [-1, 1]) {
      waende++;
      const da = anDerWand(t, s, w, 0);
      const flaeche = da.reduce((a, d) => a + d.flaeche, 0);
      ok(da.length >= 6 && flaeche > 0.6, `${stil.gegend ?? stil.style} ${roof} ${w} m, ${floors} Geschosse: Die Seitenwand am Ende der Zeile ist kahl (${da.length} Dreiecke, ${flaeche.toFixed(1)} m²)`);
      ok(da.length <= 75, `${stil.gegend ?? stil.style} ${roof}: ${da.length} Dreiecke an einer Seitenwand`);
      bilder.add(da.map((d) => `${d.e}${d.p[0][1].toFixed(0)}`).sort().join());
    }
    // (die Dachlinie von der Seite: im Giebel die Schräge, sonst die Traufe)
    const grenze = (z) => info.eaves + 0.08 + (roof === 'side' ? info.rh * Math.max(0, 1 - Math.abs(z + 4.5) / 4.5) : roof === 'mansard' ? 3 : 0);
    const drueber = t.filter((d) => (d.e === 'tint' || d.e === 'gloss') && d.p.some((q) => Math.abs(q[0]) > w / 2 + 0.05 && q[2] < -0.05 && q[2] > -8.9 && q[1] > grenze(q[2])));
    ok(!drueber.length, `${stil.style} ${roof} ${w} m: ${drueber.length} Dreiecke der Seitenwand ragen über das Dach`);
  }
  ok(bilder.size >= 8, `${stil.gegend ?? stil.style}: Die Seitenwände gleichen sich (${bilder.size} verschiedene)`);
}
{
  const { t } = baue({ ...grund, roof: 'side', terrace: true, lowerCol: 0xead2bc, ground: 'shop', shop: 'books' });
  const tief = t.filter((d) => d.e === 'tint' && Math.abs(d.n[0]) > 0.9 && d.p.some((q) => q[1] < 0.3 + 3.4 - 0.01));
  ok(!tief.length, `Das Obergeschoss hängt mit ${tief.length} Dreiecken in der hellen Wand des Erdgeschosses`);
}

// --- 5. Wilder Wein ---------------------------------------------------------------------------------------------------------
const gruen = (d) => d.e === 'fixed' && d.c[1] > 1.15 * d.c[0] && d.c[1] > 1.15 * d.c[2];
let reben = 0;
for (const w of [6, 7, 7.5, 8, 9, 10]) for (const s of [-1, 1]) {
  const laub = (winter) => baue({ ...grund, roof: 'mansard', w, terrace: true, flowers: undefined }, 0, winter).t.filter((d) => gruen(d) && d.p.every((q) => q[0] * s > w / 2));
  const t = laub(false);
  if (!t.length) continue;
  reben++;
  const tiefen = t.flatMap((d) => d.p.map((q) => q[0] * s - w / 2));
  ok(Math.max(...tiefen) > 0.18 && Math.min(...tiefen) < 0.05, 'Der wilde Wein liegt flach auf der Wand');
  ok(new Set(t.map((d) => d.c.map((x) => x.toFixed(3)).join())).size >= 2, 'Der wilde Wein hat nur ein Grün');
  ok(!laub(true).length, 'Der wilde Wein ist im Winter grün');
}
ok(reben >= 2, `nur ${reben} Wände mit wildem Wein`);

// --- 6. Sockel ----------------------------------------------------------------------------------------------------------------
{
  const { t } = baue({ ...grund, roof: 'side', terrace: true, base: 0.9, baseCol: 0x7e4034 });
  const farben = new Set();
  for (const d of t) {
    if (d.e === 'tint' || d.n[2] < 0.9 || d.flaeche < 0.8 || !d.p.every((q) => q[1] < 1.46 && q[2] > -0.05 && q[2] < 0.1)) continue;
    const m = Math.max(...d.c);
    farben.add(d.e + ' ' + d.c.map((x) => (x / m).toFixed(1)).join('/'));
  }
  ok(farben.size === 1, `Der Sockel aus eigenem Stein hat ${farben.size} Farben: ${[...farben].join(', ')}`);
}

// --- 7. Lauben ----------------------------------------------------------------------------------------------------------------
for (const [cols, gh] of [[3, 2.75], [3, 3.4], [4, 3.4], [2, 3.4]]) {
  const p = { ...grund, roof: 'side', terrace: true, arcade: true, setback: 2.1, cols, gh };
  const { t } = baue(p);
  const kopf = 0.3 + gh - 0.15;
  const vorn = t.filter((d) => d.e === 'tint' && d.n[2] > 0.9 && d.p.every((q) => q[2] > 1.9));
  const zu = (x, y) => vorn.some(({ p: q }) => {
    const k = [0, 1, 2].map((i) => (q[(i + 1) % 3][0] - q[i][0]) * (y - q[i][1]) - (q[(i + 1) % 3][1] - q[i][1]) * (x - q[i][0]));
    return k.every((v) => v > -1e-6) || k.every((v) => v < 1e-6);
  });
  const aw = p.w / cols;
  for (let i = 0; i < cols; i++) {
    const m = -p.w / 2 + aw * (i + 0.5);
    ok(!zu(m, kopf - 0.2), `Laube mit ${cols} Achsen: Der Scheitel des Bogens ist zugebaut`);
    for (const s of [-1, 1]) {
      const x = m + s * (aw / 2 - 0.42);
      ok(zu(x, kopf - 0.2) && !zu(x, 1.2), `Laube mit ${cols} Achsen: kein Bogen neben dem Pfeiler`);
      ok(!zu(m + s * (aw / 2 - 0.32), 0.8), `Laube mit ${cols} Achsen: Der Pfeiler ist breiter als 64 cm`);
    }
    // (rund: auf halbem Weg zum Pfeiler liegt der Bogen tiefer als in der Mitte und höher als am Rand)
    const rand = (x) => { let y = kopf; while (y > 0.5 && zu(x, y - 0.02)) y -= 0.02; return y; };
    const [a, b, c] = [0, 0.55, 0.9].map((f) => rand(m + f * (aw / 2 - 0.3)));
    ok(a > b + 0.05 && b > c + 0.15, `Laube mit ${cols} Achsen: Der Bogen ist nicht rund (${[a, b, c].map((y) => y.toFixed(2)).join(', ')})`);
  }
}

// --- 8. Leuchtkästen ----------------------------------------------------------------------------------------------------------
{
  const orte = ['Hamburg', 'Nürnberg', 'Magdeburg', 'Braunschweig', 'Alsfeld', 'London'].map((name) => ({ name, key: name }));
  for (const gruppe of ['cinema', 'hotel']) for (const o of orte) for (const key of schildReihe(o, gruppe)) ok(LEUCHTFELDER.includes(key), `${gruppe}: Das Schild ${key} bleibt nachts dunkel`);
  ok(LEUCHTFELDER.includes('s:kino') && LEUCHTFELDER.includes('s:hotel'), 'Die Leuchtschrift KINO oder HOTEL bleibt nachts dunkel');
  const kit = createCityKit(W);
  const mat = kit.core.glossy;
  const shader = {
    uniforms: { uLampe: { value: 1 } },
    vertexShader: '#include <common>\n#include <uv_vertex>\n#include <begin_vertex>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <emissivemap_fragment>\n#include <opaque_fragment>',
  };
  mat.onBeforeCompile(shader, null);
  const satz = /vLeuchtfeld = ([\s\S]*?) \? 1\.0 : 0\.0;/.exec(shader.vertexShader)?.[1];
  ok(satz && /vLeuchtfeld > 0\.999/.test(shader.fragmentShader), 'Der Shader der Schilder kennt die Leuchtkästen nicht');
  if (satz) {
    const an = new Function('uv', `return ${satz}`);
    for (const key of LEUCHTFELDER) {
      const [u0, v0, u1, v1] = atlasUV(key);
      ok([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].every(([x, y]) => an({ x, y })), `Leuchtkasten ${key}: eine Ecke bleibt dunkel`);
    }
    for (const key of ['bakery', 'bank', 'inn', 'y:white', ...GRUNDFELDER].filter((k) => !LEUCHTFELDER.includes(k))) {
      const [u0, v0, u1, v1] = atlasUV(key);
      ok(![[u0, v0], [u1, v0], [u1, v1], [u0, v1]].every(([x, y]) => an({ x, y })), `Das Schild ${key} leuchtet mit`);
    }
  }
}
console.log(`brandwand-test: ${giebel} Giebelpunkte, ${waende} Seitenwände, ${reben} mit Wein, ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
