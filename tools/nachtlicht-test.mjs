// Prüfstand Nachtlicht (Code-Audit 11, Runde 60, 22.12.2026): Was nicht selbst leuchtet, wird nachts dunkler.
//   node tools/nachtlicht-test.mjs
// Seit dem Tag-Nacht-Wechsel (21.12.2026) dämpft der Himmel sein Licht: Sonne, Himmelslicht, Umgebungsbild. Wer nicht
// über diese Lichter gezeichnet wird, bekommt davon nichts mit und steht nachts taghell in der dunklen Welt: Material
// ohne Beleuchtung (MeshBasicMaterial, ShaderMaterial, PointsMaterial) mit fester Farbe, und Material mit eigenem
// Umgebungsbild – three.js nimmt bei ihm envMapIntensity statt scene.environmentIntensity. Der Prüfstand baut die Teile
// des Spiels ohne Grafik, stellt sie auf Tag und auf Nacht und vergleicht jedes Material.
import { readFileSync } from 'node:fs';
import { THREE } from './lib/xxlwelt.mjs'; // (samt Zeichenflächen mit Bilddaten für die Texturen)

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.error('  FEHLER: ' + msg);
  }
};
const hell = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
/** Alle Materialien unter o mit dem Namen des ersten Netzes, das sie trägt. */
function materialien(o) {
  const out = new Map();
  o.traverse((n) => {
    for (const m of [n.material].flat()) if (m && !out.has(m)) out.set(m, n);
  });
  return out;
}

// --- 1. Cockpit ------------------------------------------------------------------------------------------------------
// Spiegelgehäuse und Haube spiegelten nachts den Himmel des Mittags (hellblauer Rand am Außenspiegel), der Schimmer
// auf den Spiegeln lag wie grauer Nebel über dem Bild, und der Rahmen im Innenspiegel blieb taghell.
{
  const { Cockpit } = await import('../src/cockpit/cockpit.js');
  const c = new Cockpit();
  c.scene.environment = new THREE.Texture();
  c.screen.update = () => {};
  // die Teile, die selbst leuchten: Bildschirme und Lämpchen
  const selbst = new Set([c.displayMat, c.MS.led, c.liveDisplay.material, c.recLed.material, c.nomi.faceMat, c.nomi.ring.material]);
  c.radar.group.traverse((n) => n.material && selbst.add(n.material));
  const stand = (nacht) => {
    c.update({ dt: 1 / 60, t: 1, steer: 0, speed: 20, latAcc: 0, wiperAngles: [0, 0], overcast: 0, sun: 1 - 0.9 * nacht, nacht, sunDir: new THREE.Vector3(0.5, 0.6, 0.6) });
    const out = new Map();
    for (const [m, n] of materialien(c.scene)) {
      if (!n.visible) continue;
      let v = null;
      // (Glanz: so stark spiegelt sich der Himmel, wie three.js es rechnet)
      if (m.isMeshStandardMaterial) v = m.envMap ? m.envMapIntensity : c.scene.environmentIntensity;
      else if (m.isMeshBasicMaterial) v = hell(m.color);
      else if (m.isShaderMaterial) v = m.uniforms.uHimmel ? m.uniforms.uHimmel.value : 1;
      out.set(m, { v, name: Object.keys(c.MS).find((k) => c.MS[k] === m) || n.name || m.type });
    }
    return out;
  };
  const tag = stand(0);
  const nacht = stand(1);
  let n = 0;
  for (const [m, a] of tag) {
    // (fast Schwarzes – Schatten, getöntes Dachglas – kann nicht leuchten)
    if (selbst.has(m) || (m.isMeshBasicMaterial && a.v < 0.02)) continue;
    n++;
    const b = nacht.get(m);
    ok(b.v <= 0.5 * a.v, `Cockpit, ${a.name} (${m.type}): nachts ${b.v.toFixed(3)}, am Tag ${a.v.toFixed(3)} – es bleibt taghell`);
  }
  ok(n >= 15 && [...tag.keys()].filter((m) => m.envMap).length === 4, `Cockpit: ${n} Materialien verglichen, darunter die vier mit eigenem Umgebungsbild`);
  // am Tag ist alles wie vor dem Tag-Nacht-Wechsel
  const { gloss, satin, paint, hood } = c.MS;
  stand(0);
  ok([gloss, satin, paint, hood].map((m) => m.envMapIntensity).join() === '1,1,0.75,0.42', `Cockpit am Tag: Spiegelung ${[gloss, satin, paint, hood].map((m) => m.envMapIntensity)} statt 1, 1, 0,75, 0,42`);
  // Wischer: die Aufhellung aus dem Innenraum ist Tageslicht, das er zurückwirft
  let fuell = 0;
  c.wipers.set = (w, f, licht) => { fuell = licht; };
  stand(0);
  const f0 = fuell;
  stand(1);
  ok(f0 === 1 && fuell <= 0.5, `Wischer: Aufhellung aus dem Innenraum nachts ${fuell}, am Tag ${f0}`);
}

// --- 2. Facecam ------------------------------------------------------------------------------------------------------
// Sie filmt denselben Innenraum: Durch ihr Glasdach schien um 23 Uhr der blaue Mittagshimmel, und die Sitze waren hell.
{
  const { Facecam } = await import('../src/cockpit/facecam.js');
  const f = new Facecam();
  f.scene.environment = new THREE.Texture();
  f.setRearView(new THREE.Texture()); // (Heckscheibe und Seitenfenster zeigen Bilder der Welt, die dunkelt selbst)
  const stand = (nacht) => {
    f.update({ t: 1, overcast: 0, sun: 1 - 0.9 * nacht, nacht });
    const U = f.winMat.uniforms;
    return {
      ...Object.fromEntries(['key', 'rim', 'fill', 'hemi'].map((k) => ['Licht ' + k, f[k].intensity])),
      Umgebungsbild: f.scene.environmentIntensity, Glasdach: hell(f.roofMat.color), Dachhimmel: f.linerMat.emissiveIntensity,
      'gemalte Landschaft': U.uLight.value,
    };
  };
  const tag = stand(0);
  const nacht = stand(1);
  for (const [k, v] of Object.entries(tag)) ok(nacht[k] <= 0.5 * v, `Facecam, ${k}: nachts ${nacht[k].toFixed(3)}, am Tag ${v.toFixed(3)} – es bleibt taghell`);
  ok(Math.abs(tag['Licht hemi'] - 0.95) < 1e-9 && tag.Umgebungsbild === 1 && Math.abs(tag.Glasdach - 1) < 1e-9 && tag['gemalte Landschaft'] === 1.3, 'Facecam am Tag: Licht wie vor dem Tag-Nacht-Wechsel');
  // nichts anderes ohne Beleuchtung: Neues muss hier dazu
  const ohne = [...materialien(f.scene).keys()].filter((m) => !m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && ![f.roofMat, f.winMat, f.rearMat].includes(m));
  const adam = new Set(materialien(f.adam.root).keys());
  ok(ohne.every((m) => adam.has(m)), `Facecam: Material ohne Beleuchtung, das niemand abdunkelt: ${ohne.filter((m) => !adam.has(m)).map((m) => m.type)}`);
  // und wer den Innenraum beleuchtet, bekommt die Nacht von main.js
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const rufe = main.match(/\b\w+\.update\(\{[^}]*\bsun: sunHere\b[^}]*\}/g) || [];
  ok(rufe.length === 2 && rufe.every((r) => /\bnacht: phase\.nacht\b/.test(r)), `main.js: ${rufe.length} Innenräume (Cockpit, Facecam) bekommen Sonne und Nacht`);
}

if (fails) {
  console.error(`nachtlicht-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`✓ Nachtlicht: ${checks} Prüfungen, nichts bleibt nachts taghell, das nicht selbst leuchtet`);
