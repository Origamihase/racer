// Prüfstand Nachtlicht (Code-Audit 11, Runde 60, 22.12.2026): Was nicht selbst leuchtet, wird nachts dunkler.
//   node tools/nachtlicht-test.mjs
// Seit dem Tag-Nacht-Wechsel (21.12.2026) dämpft der Himmel sein Licht: Sonne, Himmelslicht, Umgebungsbild. Wer nicht
// über diese Lichter gezeichnet wird, bekommt davon nichts mit und steht nachts taghell in der dunklen Welt: Material
// ohne Beleuchtung (MeshBasicMaterial, ShaderMaterial, PointsMaterial) mit fester Farbe, und Material mit eigenem
// Umgebungsbild – three.js nimmt bei ihm envMapIntensity statt scene.environmentIntensity. Der Prüfstand baut die Teile
// des Spiels ohne Grafik, stellt sie auf Tag und auf Nacht und vergleicht jedes Material. Dazu, was mit demselben Licht
// zusammenhängt: Lampen, die man sieht (4), Scheinwerfer des Verkehrs (5), Glas (6), Wechsel des Umgebungsbilds (7),
// Abblendlicht am Berg (8).
import { readdirSync, readFileSync } from 'node:fs';
import { THREE, makeWorld } from './lib/xxlwelt.mjs'; // (samt Zeichenflächen mit Bilddaten für die Texturen)
import { rechner } from './lib/glsl.mjs';
import { tageslicht } from '../src/game/tageszeit.js';

let checks = 0;
let fails = 0;
let backen;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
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

/** Ein Bild des Cockpits (nacht 0 … 1), wie main.js es stellt. */
const cockpitBild = (c, nacht = 0) => c.update({ dt: 1 / 60, t: 1, steer: 0, speed: 20, latAcc: 0, wiperAngles: [0, 0], overcast: 0, sun: 1 - 0.9 * nacht, nacht, sunDir: new THREE.Vector3(0.5, 0.6, 0.6) });

// --- 1. Cockpit ------------------------------------------------------------------------------------------------------
// Spiegelgehäuse und Haube spiegelten nachts den Himmel des Mittags (hellblauer Rand am Außenspiegel), der Schimmer
// auf den Spiegeln lag wie grauer Nebel über dem Bild, und der Rahmen im Innenspiegel blieb taghell.
{
  const { Cockpit } = await import('../src/cockpit/cockpit.js');
  const c = new Cockpit();
  c.setEnvironment(new THREE.Texture());
  c.screen.update = () => {};
  // die Teile, die selbst leuchten: Bildschirme und Lämpchen
  const selbst = new Set([c.displayMat, c.MS.led, c.liveDisplay.material, c.recLed.material, c.nomi.faceMat, c.nomi.ring.material]);
  c.radar.group.traverse((n) => n.material && selbst.add(n.material));
  const stand = (nacht) => {
    cockpitBild(c, nacht);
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
  // Dieselbe Verwechslung andersherum: Material ohne eigenes envMap bekommt von three.js die Stärke der Szene, sein
  // envMapIntensity wirkt nicht. Wer es liest und damit weiterrechnet, rechnet mit einer toten Zahl (R60-L13: die trockene
  // Fahrbahn unter den Dächern der Terminals war im Regen fast schwarz). Lesen darf es nur, wer ein eigenes envMap setzt.
  const liest = [];
  for (const f of readdirSync(new URL('../src/', import.meta.url), { recursive: true })) {
    if (!f.endsWith('.js')) continue;
    const text = readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
    if (/\.envMap = (?!null)/.test(text)) continue;
    text.split('\n').forEach((z, i) => {
      if (/\.envMapIntensity\b/.test(z) && !/^\s*(\/\/|\*)/.test(z) && !/\.envMapIntensity\s*=[^=]/.test(z)) liest.push(`${f}:${i + 1}`);
    });
  }
  ok(!liest.length, `envMapIntensity gelesen, wo es nicht wirkt (kein eigenes envMap): ${liest.join(', ')}`);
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
    return {
      ...Object.fromEntries(['key', 'rim', 'fill', 'hemi'].map((k) => ['Licht ' + k, f[k].intensity])),
      Umgebungsbild: f.scene.environmentIntensity, Glasdach: hell(f.roofMat.color), Dachhimmel: f.linerMat.emissiveIntensity,
    };
  };
  const tag = stand(0);
  const nacht = stand(1);
  for (const [k, v] of Object.entries(tag)) ok(nacht[k] <= 0.5 * v, `Facecam, ${k}: nachts ${nacht[k].toFixed(3)}, am Tag ${v.toFixed(3)} – es bleibt taghell`);
  // Unter Wolken ist der Himmel über dem Glasdach grau wie vorn (auf dem Laptop gesehen, 2.1.2027: Bei Regen blieb er blau).
  // Gemessen an der Mitte seines Verlaufs: So viel mehr Blau als Rot ist darin
  {
    const mitte = new THREE.Color('#5a7799');
    const blau = (wolken) => {
      f.update({ t: 0, overcast: wolken });
      const c = f.roofMat.color.clone().multiply(mitte);
      return c.b / c.r;
    };
    const [heiter, halb, trueb] = [0, 0.5, 1].map(blau);
    ok(heiter > 2.5 && halb < heiter && trueb < halb && trueb < 1.5, `Glasdach der Facecam, Blau gegen Rot: heiter ${heiter.toFixed(2)}, halb bedeckt ${halb.toFixed(2)}, bei Regen ${trueb.toFixed(2)}`);
    f.update({ t: 0 });
  }
  ok(Math.abs(tag['Licht hemi'] - 0.95) < 1e-9 && tag.Umgebungsbild === 1 && Math.abs(tag.Glasdach - 1) < 1e-9, 'Facecam am Tag: Licht wie vor dem Tag-Nacht-Wechsel');
  // nichts anderes ohne Beleuchtung: Neues muss hier dazu
  const ohne = [...materialien(f.scene).keys()].filter((m) => !m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && ![f.roofMat, f.winMat, f.rearMat].includes(m));
  const adam = new Set(materialien(f.adam.root).keys());
  ok(ohne.every((m) => adam.has(m)), `Facecam: Material ohne Beleuchtung, das niemand abdunkelt: ${ohne.filter((m) => !adam.has(m)).map((m) => m.type)}`);
  // und wer den Innenraum beleuchtet, bekommt die Nacht von main.js
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const rufe = main.match(/\b\w+\.update\(\{[^}]*\bsun: sunHere\b[^}]*\}/g) || [];
  ok(rufe.length === 2 && rufe.every((r) => /\bnacht: phase\.nacht\b/.test(r)), `main.js: ${rufe.length} Innenräume (Cockpit, Facecam) bekommen Sonne und Nacht`);
}

// --- 3. Die Welt: was ohne Beleuchtung gezeichnet wird ------------------------------------------------------------------
// Regenstriche, Gischt, Dampf und Staub standen nachts taghell vor der dunklen Straße (feste, fast weiße Farbe). Sie
// nehmen jetzt sunUniforms.uTag (curve.js), so hell wie eine weiße Fläche gerade gegen den Mittag, und Regen und Gischt
// dazu das Abblendlicht.
{
  const { W: WELT, sunUniforms } = await import('../src/curve.js');
  const { Sky } = await import('../src/world/sky.js');
  const { cityCore } = await import('../src/world/kit/citycore.js');
  const { buildTesla } = await import('../src/models/tesla.js');
  const { TeslaDamage, SteamWisps, ImpactPuff } = await import('../src/models/damage-fx.js');
  const { Rain } = await import('../src/fx/rain.js');
  const { Pickups } = await import('../src/game/pickups.js');

  // der Himmel stellt uTag: über den ganzen Tag und jedes Wetter wie eine weiße Fläche, die er beleuchtet
  backen = Sky.prototype.updateEnv; // (für Abschnitt 7)
  Sky.prototype.updateEnv = () => {};
  const sky = new Sky({ getRenderTarget: () => null, setRenderTarget() {}, compile() {}, domElement: { addEventListener() {} } }, new THREE.Scene());
  const cam = new THREE.PerspectiveCamera();
  const weiss = (minute) => {
    sky.update(0, cam, 0, 0, { mapX: 0, mapZ: 0, hillY: 0, y: 0, phase: tageslicht(minute) });
    const c = (k) => sky.sun.color[k] * sky.sun.intensity * sky.sunDirMap.y + sky.hemi.color[k] * sky.hemi.intensity;
    return hell({ r: c('r'), g: c('g'), b: c('b') });
  };
  let schlimm = [1, ''];
  let sprung = 0;
  for (const o of [0, 0.3, 0.6, 1]) {
    sky.overcast = o;
    const mittag = weiss(720);
    let vor = null;
    for (let m = 0; m <= 1440; m += 5) {
      const k = weiss(m) / mittag;
      const u = sunUniforms.uTag.value;
      const f = Math.max(u / k, k / u);
      if (f > schlimm[0]) schlimm = [f, `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} Uhr, Wolken ${o}: ${u.toFixed(3)} statt ${k.toFixed(3)}`];
      if (vor !== null) sprung = Math.max(sprung, Math.abs(u - vor));
      vor = u;
    }
  }
  ok(schlimm[0] < 2, `uTag weicht vom Licht der Welt ab, um ${schlimm[1]}`);
  ok(sprung < 0.12, `uTag springt um ${sprung.toFixed(3)} in fünf Minuten der Reiseuhr`);

  const welt = makeWorld({ gegen: false });
  welt.start();
  welt.step(200, 30);
  const tesla = buildTesla();
  welt.scene.add(tesla.root);
  const schaden = new TeslaDamage(tesla.damageHooks);
  const regen = new Rain(welt.scene);
  const sammel = new Pickups(welt.scene);
  sammel.warmSample();
  // Was selbst leuchtet: die freigeschaltete Spur, Lämpchen, das Leuchtende der Orte, der Bildschirm im Wagen und der
  // Koriander mit seinem Schein (er soll auffallen)
  const lampe = (m) => m.color && !m.map && m.color.r > 0.9 && m.color.g < 0.1 && m.color.b < 0.1;
  const teslaTeile = materialien(tesla.root);
  const leuchtet = (m) => m === welt.road.lane.material || lampe(m) || m === cityCore(WELT).glow
    || (teslaTeile.has(m) && m.isMeshBasicMaterial && m.map) || Object.values(sammel.mats).includes(m);
  const ruhig = [];
  for (const [m, n] of materialien(welt.scene)) {
    if (m.isMeshStandardMaterial || m.isMeshLambertMaterial) continue;
    // (Schatten und Abdeckungen sind schwarz)
    if (m.isMeshBasicMaterial && hell(m.color) < 0.02) continue;
    if (leuchtet(m)) continue;
    ruhig.push([m, n]);
  }
  const wert = (m) => {
    if (m.isShaderMaterial) return m.uniforms.uTag === sunUniforms.uTag && /\* vLicht\b/.test(m.fragmentShader) && /cwTag\(/.test(m.vertexShader) ? sunUniforms.uTag.value : 1;
    return hell(m.color);
  };
  const teile = [schaden.steam, schaden.puff, new SteamWisps({ origin: new THREE.Vector3(), curved: false }), new ImpactPuff(4, 0.7, false)];
  for (const p of teile.slice(2)) ruhig.push([p.points.material, p.points]);
  const stand = (u) => {
    sunUniforms.uTag.value = u;
    for (const p of teile) if (p.burst) p.burst([0, 0, 0], [0, 1, 0]);
    for (const p of teile) p.update(1 / 60, 1, 1, 0);
    return ruhig.map(([m]) => wert(m));
  };
  const tag = stand(1);
  const nacht = stand(0.13);
  ok(ruhig.length === 7, `${ruhig.length} Materialien ohne Beleuchtung, die nicht leuchten: ${ruhig.map(([m]) => m.type)} (Regen, Schnee, Gischt, Dampf und Staub außen und im Cockpit; Neues hier prüfen)`);
  ruhig.forEach(([m, n], i) => ok(nacht[i] <= 0.2 * tag[i] && tag[i] > 0.7, `${m.type} (${n.type}): nachts ${nacht[i].toFixed(3)}, am Tag ${tag[i].toFixed(3)} – es bleibt taghell`));
  // Beleuchtetes Material, das dazu von selbst leuchtet (emissive): Nachts wäre es heller als alles um es herum. Mehr als
  // ein Drittel einer weißen Fläche bei Nacht haben nur Lampen: Leuchten der Wagen, Blinker, Blaulicht, und die
  // Rückstrahler an der Leitplanke (road.js)
  sky.overcast = 0;
  const grenze = weiss(1380) / Math.PI / 3;
  const { fernRuecklichter } = await import('../src/models/fernform.js');
  const wagen = new Set(fernRuecklichter());
  for (const [m, n] of materialien(welt.scene)) {
    if (!m.emissive || wagen.has(m)) continue;
    const e = hell(m.emissive) * m.emissiveIntensity;
    // (Lampen am Wagen: die des eigenen und eigene Netze des Verkehrs)
    const amWagen = (x) => x && (x.name === 'Tesla' || x === welt.traffic?.group || amWagen(x.parent));
    ok(e < grenze || amWagen(n) || m.emissive.getHex() === 0xff7a00, `${m.type} (${n.name || n.type}, #${m.emissive.getHexString()}): leuchtet nachts mit ${e.toFixed(3)} von selbst (eine weiße Fläche hat dann ${(grenze * 3).toFixed(3)})`);
  }
  // Licht, das ein Shader des Spiels dazugibt: Es hängt an einer Lampe (uLampe), an der Sonne, am Tag (uTag) oder am
  // Wasserspiel (uShow). Fest ist es nur in der Kabine (Wischer: uCabinFill, das der Himmel stellt), an den Augen von
  // Mini Adam (Glanzpunkt und ein Hauch im Weiß, damit man sie im Schatten der Kappe sieht) und in den Leuchten seines
  // Wagens (Tagfahrlicht, Abblendlicht, Rücklichter, Blinker: teslaStoff.js lichtMaterial, geschaltet über uLicht und uBlink)
  const FEST = { 'src/models/plushMaterial.js': 2, 'src/models/teslaStoff.js': 1 };
  const eigen = {};
  for (const f of readdirSync(new URL('../src/', import.meta.url), { recursive: true })) {
    if (!f.endsWith('.js')) continue;
    for (const z of readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').split('\n')) {
      if (!/(totalEmissiveRadiance|outgoingLight) \+=/.test(z)) continue;
      const ganz = z.slice(z.search(/(totalEmissiveRadiance|outgoingLight) \+=/));
      if (/uLampe|uTag|uShow|directionalLights|uCabinFill|cwKegel|cwGlanz/.test(ganz)) continue;
      eigen['src/' + f] = (eigen['src/' + f] || 0) + 1;
    }
  }
  ok(JSON.stringify(eigen) === JSON.stringify(FEST), `Festes Licht in einem Shader: ${JSON.stringify(eigen)} statt ${JSON.stringify(FEST)} – nachts leuchtet es von selbst`);

  // der Stickstoffnebel der Spezialfolge entsteht erst in der Folge (scenes/spezial-fx.js)
  const fx = readFileSync(new URL('../src/scenes/spezial-fx.js', import.meta.url), 'utf8');
  ok((fx.match(/new THREE\.SpriteMaterial/g) || []).length === 1 && /material\.color\.setScalar\(sunUniforms\.uTag\.value\)/.test(fx), 'spezial-fx.js: Der Stickstoffnebel geht mit dem Tageslicht (uTag)');
  sunUniforms.uTag.value = 1;
  void regen;
}

// --- 4. Lampen: Was leuchtet, sieht man auch ---------------------------------------------------------------------------
// Die moderne Laterne blieb nachts dunkel: Ihre helle Unterseite schaute nach oben in den Lampenkopf (disc mit up), von
// der Straße aus sah man die Rückseite, und die zeichnet das Spiel nicht. Genauso das Topplicht der Fähren und die
// Lampe am Tower; die Lampen der Eurotunnel-Lok steckten in ihrer Nase. Jede Lampe der Bausteine muss von der Straße
// aus zu sehen sein: aus 16 Richtungen und vier Entfernungen auf Augenhöhe, von vorn und nicht verdeckt.
{
  const { W } = await import('../src/curve.js');
  const { createCityKit } = await import('../src/world/kit/city.js');
  const { FENSTER_U } = await import('../src/world/kit/citycore.js');
  const kits = Object.entries(createCityKit(W)).filter(([, k]) => k && typeof k.list === 'function');
  const minus = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const kreuz = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const mal = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  /** Dreiecke eines Eimers; lampe: Eimer light, an Laternen auch die Scheiben (licht). Fenster der Häuser zählen nicht. */
  const dreiecke = (g, eimer, laterne) => {
    if (!g) return [];
    const P = g.attributes.position.array;
    const U = g.attributes.uv?.array;
    const I = g.index?.array;
    return Array.from({ length: (I ? I.length : P.length / 3) / 3 }, (_, t) => {
      const i = [0, 1, 2].map((k) => (I ? I[t * 3 + k] : t * 3 + k));
      return { q: i.map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]), lampe: eimer === 'light' || (laterne && eimer === 'gloss' && Math.abs(U[i[0] * 2] - FENSTER_U) < 1e-4) };
    });
  };
  /** Entfernung vom Auge o in Richtung d bis zum Dreieck t, nur von vorn (Möller und Trumbore). */
  const trifft = (o, d, { q }) => {
    const e1 = minus(q[1], q[0]);
    const e2 = minus(q[2], q[0]);
    const h = kreuz(d, e2);
    const det = mal(e1, h);
    if (det < 1e-12) return Infinity;
    const s = minus(o, q[0]);
    const u = mal(s, h) / det;
    const k = kreuz(s, e1);
    const v = mal(d, k) / det;
    return u < 0 || v < 0 || u + v > 1 ? Infinity : mal(e2, k) / det;
  };
  const zuSehen = (t, alle) => {
    const c = [0, 1, 2].map((k) => (t.q[0][k] + t.q[1][k] + t.q[2][k]) / 3);
    const n = kreuz(minus(t.q[1], t.q[0]), minus(t.q[2], t.q[0]));
    for (let a = 0; a < 16; a++) for (const r of [4, 9, 20, 45]) {
      const o = [c[0] + Math.sin((a / 8) * Math.PI) * r, 1.4, c[2] + Math.cos((a / 8) * Math.PI) * r];
      const d0 = minus(c, o);
      if (mal(n, d0) >= 0) continue;
      const len = Math.hypot(...d0);
      const d = d0.map((x) => x / len);
      if (alle.every((k) => k === t || !(trifft(o, d, k) > 0.01 && trifft(o, d, k) < len - 0.004))) return true;
    }
    return false;
  };
  let lampen = 0;
  let laternen = 0;
  for (const [, kit] of kits) for (const name of kit.list()) {
    const art = kit.info(name).kind;
    if (art === 'landmark') continue;
    for (const fern of [false, true]) {
      const g = kit.geo(name, fern);
      if (!g) continue;
      const alle = ['tint', 'roof', 'fixed', 'gloss', 'light'].flatMap((e) => dreiecke(g[e], e, art === 'lamp'));
      const hellT = alle.filter((t) => t.lampe);
      if (!hellT.length) {
        ok(art !== 'lamp' || name === 'lampBanner', `${name}${fern ? ' (fern)' : ''}: Die Laterne hat keine Lampe`);
        continue;
      }
      // zusammenhängende Leuchtflächen: Eine Lampe zählt, wenn ein Stück von ihr zu sehen ist
      const ecke = new Map();
      const zu = hellT.map((_, i) => i);
      const wurzel = (i) => (zu[i] === i ? i : (zu[i] = wurzel(zu[i])));
      hellT.forEach((t, i) => t.q.forEach((p) => {
        const k = p.map((x) => Math.round(x * 500)).join();
        if (ecke.has(k)) zu[wurzel(i)] = wurzel(ecke.get(k));
        else ecke.set(k, i);
      }));
      const gruppen = new Map();
      hellT.forEach((t, i) => gruppen.set(wurzel(i), [...(gruppen.get(wurzel(i)) || []), t]));
      for (const gr of gruppen.values()) {
        lampen++;
        if (art === 'lamp') laternen++;
        const p = gr[0].q[0].map((x) => x.toFixed(2)).join(' / ');
        ok(gr.some((t) => zuSehen(t, alle)), `${name}${fern ? ' (fern)' : ''}: Die Lampe bei ${p} ist von der Straße aus nie zu sehen`);
      }
    }
  }
  ok(laternen >= 8 && lampen > 100, `Nur ${lampen} Lampen, davon ${laternen} an Laternen, gefunden: Der Prüfstand sieht sie nicht mehr`);

  // Lichtmasten an den Anschlussstellen in Belgien, den Niederlanden und Luxemburg und an jedem dritten Kreuz
  // (xxl/anschluss.js): Sie hatten einen Kopf, aber kein Licht, das Kreuz lag nachts unter dunklen Masten. Jeder Mast
  // trägt eine Scheibe, die nach unten schaut und mit den Laternen angeht.
  const graph = await import('../src/map/graph.js');
  const { anschlussOf } = await import('../src/world/xxl/anschlussplan.js');
  const { Anschluesse } = await import('../src/world/xxl/anschluss.js');
  const { Raten } = await import('../src/world/xxl/raten.js');
  const { cityCore } = await import('../src/world/kit/citycore.js');
  const matt = new THREE.MeshBasicMaterial();
  const bau = new Anschluesse({ raten: new Raten(), mats: { asphalt: matt, asphaltUnder: matt, grass: matt, mark: matt, yellow: matt, rail: matt } });
  const orte = {};
  for (const e of graph.edges) for (const de of [e.i * 2, e.i * 2 + 1]) {
    if (graph.deKind(de) !== 'ab') continue;
    const node = graph.deTo(de);
    const a = anschlussOf({ kind: 'ab', s0: 0, s1: 4000, len: 4000, de, node, fork: { s: 4000, node, forced: false } }, 'exit');
    if (!a?.lamps.length || (orte[a.cc] ?? 0) >= 2) continue;
    orte[a.cc] = (orte[a.cc] ?? 0) + 1;
    let scheiben = 0;
    bau.build(a).group.traverse((n) => {
      if (n.material !== cityCore(W).glossy) return;
      for (const t of dreiecke(n.geometry, 'gloss', true)) {
        const quer = kreuz(minus(t.q[1], t.q[0]), minus(t.q[2], t.q[0]));
        if (t.lampe && quer[1] < 0 && Math.abs(quer[1]) > 10 * Math.hypot(quer[0], quer[2])) scheiben++;
      }
    });
    ok(scheiben === 2 * a.lamps.length, `${graph.nodes[node].name} (${a.cc}): ${a.lamps.length} Lichtmasten, ${scheiben / 2} davon mit Licht`);
  }
  ok(orte.BE && orte.NL && orte.DE, `Lichtmasten in ${Object.keys(orte)}`);

  // Dorfhäuser: Ihre Fenster blieben nachts dunkel, während die Häuser der Orte leuchteten, erst am Rand der Autobahn
  // (Code-Audit 11, Runde 61), dann an der Landstraße (Runde 62, R62-L15). Jede Scheibe trägt eine Nummer (kit/dorfbau.js),
  // und der Shader macht in jedem Haus drei von sieben hell (kit/dorfstoff.js), das Schaufenster immer (Nummer −1).
  {
    const { DORF, pflanzGeo } = await import('../src/world/xxl/pflanzen.js');
    const { GARTEN } = await import('../src/world/kit/dorfgarten.js');
    const { KIRCHEN } = await import('../src/world/kit/dorfkirchen.js');
    const { dorfStoff } = await import('../src/world/kit/dorfstoff.js');
    const { PropSet, PROP, dorfSeite } = await import('../src/world/xxl/forest.js');
    const { DOERFER, siedle } = await import('../src/world/xxl/dorf.js');
    const { GEGENDEN } = await import('../src/world/xxl/gegend.js');
    const { BESTAENDE } = await import('../src/world/xxl/bestand.js');
    const { Scenery } = await import('../src/world/scenery.js');
    const { mulberry32 } = await import('../src/util.js');

    const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
    dorfStoff().onBeforeCompile(sh, {});
    ok(sh.uniforms.uLampe && /if \(uLampe > 0\.0 && vFenster > 0\.5\) totalEmissiveRadiance \+= [^;]*uLampe/.test(sh.fragmentShader), 'Dorfhäuser: Die Scheiben leuchten nicht mit den Laternen (uLampe)');
    ok(/vFenster = fenster < 0\.0 \? 1\.0 : 0\.0;/.test(sh.vertexShader), 'Dorfhäuser: Das Schaufenster bleibt nachts dunkel');
    const formel = sh.vertexShader.match(/float cwHaus = instanceMatrix\[3\]\.x \* ([\d.]+);\s*if \(fenster > 0\.9\) vFenster = step\(fract\(cwHaus \+ fenster \* ([\d.]+)\), ([\d.]+)\);/);
    ok(formel, 'Dorfhäuser: Der Shader wählt die hellen Fenster anders, als dieser Prüfstand rechnet');
    const [lage, stufe, anteil] = (formel ?? [0, 0, 0, 0]).slice(1).map(Number);
    /** Welche Fenster im Haus mit der Lage x brennen. */
    const hell = (nummern, x) => nummern.filter((n) => ((v) => v - Math.floor(v) <= anteil)(x * lage + n * stufe));

    // Nummern der Scheiben je Modell; was die Farbe einer Scheibe hat und keine Nummer, bliebe dunkel
    const fenster = new Map();
    const ohne = [];
    for (const name of DORF.filter((n) => !GARTEN[n])) {
      const { fenster: nr, color: C } = pflanzGeo(name).attributes;
      const ton = (i) => [C.getX(i), C.getY(i), C.getZ(i)].map((x) => x.toFixed(4)).join();
      const nummern = new Set();
      const glas = new Set();
      for (let i = 0; i < nr.count; i++) {
        if (nr.getX(i) < 1 && nr.getX(i) >= 0) continue;
        nummern.add(nr.getX(i));
        if (C.getZ(i) > C.getX(i)) glas.add(ton(i)); // (bläulich ist das Glas; der helle Vorhang dahinter hat die Farbe mancher Wand)
      }
      let n = 0;
      for (let i = 0; i < nr.count; i++) if (nr.getX(i) === 0 && glas.has(ton(i))) n++;
      if (n) ohne.push(`${name} (${n} Ecken)`);
      fenster.set(name, [...nummern].filter((x) => x > 0));
    }
    ok(!ohne.length && fenster.size > 130, `Scheiben ohne Nummer in ${ohne.length} von ${fenster.size} Modellen: ${ohne.slice(0, 6).join(', ')}`);

    /** Licht in rund drei von sieben Fenstern, in keinem größeren Haus in allen oder keinem und in jedem in anderen. */
    const dorf = (wo, haeuser, mehr) => {
      const alle = haeuser.filter(([name]) => !KIRCHEN[name] && fenster.get(name)?.length).map(([name, x]) => ({ name, von: fenster.get(name).length, an: hell(fenster.get(name), x) }));
      const summe = alle.reduce((n, h) => n + h.an.length, 0) / alle.reduce((n, h) => n + h.von, 0);
      const gleich = alle.filter((h) => h.von >= 8 && (!h.an.length || h.an.length === h.von));
      const muster = new Set(alle.map((h) => `${h.name} ${h.an}`)).size;
      ok(gleich.length < alle.length * 0.01, `${wo}: ${gleich.length} von ${alle.length} Häusern sind ganz dunkel oder ganz hell (${gleich.slice(0, 4).map((h) => h.name).join(', ')})`);
      ok(alle.length > mehr && Math.abs(summe - 3 / 7) < 0.05 && muster > alle.length * 0.6, `${wo}: ${alle.length} Häuser, Licht in ${(100 * summe).toFixed(0)} % der Fenster, ${muster} verschiedene Muster`);
    };
    const orte = Object.entries(DOERFER).filter((_, i) => i % 6 === 0).map(([key, D]) => [key, Object.keys(D.form)[0]]);
    // an der Autobahn
    const sc = new Scenery(new THREE.Group());
    let [key, form] = orte[0];
    sc.kinds = () => ['dorf', 'dorf'];
    sc.bestand = () => ({ wald: BESTAENDE.mischwald, gegend: GEGENDEN[key] ?? GEGENDEN.mitte, key });
    sc.dorf = () => ({ key, form, wand: false, kirchen: [] });
    const programme = new Set();
    const autobahn = [];
    orte.forEach((o, i) => {
      [key, form] = o;
      const k = 5 + (i % 15);
      sc.buildSlot(k, k);
      for (const name of fenster.keys()) {
        const def = sc.inst[name];
        if (!def) continue;
        programme.add(def.mesh.material.customProgramCacheKey());
        for (let j = k * def.cap; j < (k + 1) * def.cap; j++) if (def.mat[j * 16 + 5]) autobahn.push([name, def.mat[j * 16 + 12]]);
      }
    });
    dorf('Dorf an der Autobahn', autobahn, 100);
    // an der Landstraße, von zwei Bezugspunkten aus: Rückt die Strecke im Netz nach, bleiben dieselben Fenster hell
    const plan = [];
    const ctx = { edge: (s, side) => side * 11, limit: (s, side) => side * 400, blocked: () => false };
    orte.forEach(([ort, art], i) => {
      for (const side of [-1, 1]) {
        const P = { bauten: [], vorn: [], baeume: [] };
        siedle(ort, mulberry32(62 + i), 1.5, 108.5, { wo: 'land', form: art, side, kirche: null, put: (...q) => P.bauten.push(q) > 0, baum: () => {}, vorn: () => {}, pfad: () => {}, gehweg: () => {} });
        dorfSeite(plan, mulberry32(1), ctx, P, i * 110, side, 0, 1e6, GEGENDEN[ort] ?? GEGENDEN.mitte);
      }
    });
    const reihen = new PropSet(new THREE.Group());
    const [vorher, nachher] = [0, 1234.5].map((sRef) => {
      reihen.fill([plan], sRef);
      return [...fenster.keys()].flatMap((name) => {
        const m = reihen.meshes[PROP[name]];
        if (m) programme.add(m.material.customProgramCacheKey());
        return Array.from({ length: m?.count ?? 0 }, (_, i) => [name, m.instanceMatrix.array[i * 16 + 12]]);
      });
    });
    dorf('Dorf an der Landstraße', vorher, 100);
    ok(JSON.stringify(vorher) === JSON.stringify(nachher), 'Dorf an der Landstraße: Rückt die Strecke im Netz nach, gehen Lichter an und aus');
    // (das erste Dorf der Landstraße kommt erst unterwegs: Ein eigenes Programm übersetzte die Grafikkarte dann mitten in der Fahrt)
    ok(programme.size === 1, `Dorfhäuser: ${programme.size} Shader-Programme statt eines für Autobahn und Landstraße`);
  }

  // Fenster der Häuser: Nah und fern (ab 260 m, city.js FAR_AT) brennt in denselben Fenstern Licht. Die Fernform wählte
  // nach einer anderen Regel: Beim Heranfahren ging in jeder Häuserzeile auf einen Schlag ein Teil der Lichter aus und
  // ein anderer an, und alle Schaufenster wurden erst dann hell.
  const town = kits.find(([n]) => n === 'town')[1];
  // (Lämpchen zählen nicht: Die Laterne neben der Tür und die Lichterkette am Kino gibt es nur nah, ab 260 m wären sie
  // kleiner als ein Bildpunkt. Eine Scheibe darf fern anders geschnitten sein, ein Bogen hat dort weniger Ecken, der
  // Glasturm fasst zwei Geschosse zusammen: Wo nah die Mitte eines hellen Dreiecks liegt, muss fern Licht sein.)
  const flaeche = (t) => Math.hypot(...kreuz(minus(t.q[1], t.q[0]), minus(t.q[2], t.q[0]))) / 2;
  const scheiben = (g) => dreiecke(g?.gloss, 'gloss', true).filter((t) => t.lampe && flaeche(t) > 0.1);
  const zurKante = (p, a, b) => {
    const e = minus(b, a);
    const u = Math.max(0, Math.min(1, mal(minus(p, a), e) / mal(e, e)));
    return Math.hypot(...minus(p, a.map((x, k) => x + u * e[k])));
  };
  const abstand = (p, { q }) => {
    const n = kreuz(minus(q[1], q[0]), minus(q[2], q[0]));
    if ([0, 1, 2].every((k) => mal(kreuz(minus(q[(k + 1) % 3], q[k]), minus(p, q[k])), n) >= 0)) return Math.abs(mal(minus(p, q[0]), n)) / Math.hypot(...n);
    return Math.min(...[0, 1, 2].map((k) => zurKante(p, q[k], q[(k + 1) % 3])));
  };
  // (0,2: Der Lichtring am Klinkerturm steht fern 12 cm weiter vorn als nah, siehe GLAS_FERN in citycore.js)
  const fehlt = (p, q) => p.filter((t) => !q.some((u) => abstand([0, 1, 2].map((k) => (t.q[0][k] + t.q[1][k] + t.q[2][k]) / 3), u) < 0.2)).length;
  let haeuser = 0;
  for (const name of town.list()) {
    if (!town.info(name).far) continue;
    const nah = scheiben(town.geo(name));
    const weit = scheiben(town.geo(name, true));
    if (nah.length + weit.length) haeuser++;
    const um = [fehlt(nah, weit), fehlt(weit, nah)];
    ok(!um[0] && !um[1], `${name}: Beim Wechsel zur Nahform gehen ${um[0] / 2} Fenster an und ${um[1] / 2} aus`);
  }
  ok(haeuser > 500, `Nur ${haeuser} Häuser mit hellen Fenstern gefunden`);

  // Was kein Wohnhaus ist, blieb dunkel, obwohl die Häuser daneben leuchten (Code-Audit 11, Runde 62): die Hinterhäuser
  // der zweiten Reihe, Glastürme und ganze Skylines, Bahnhof, Messe, Kino und Rasthaus, Fähre und Terminal, Fernsehtürme
  // und sogar Leuchttürme. Von jedem ist nachts ein Teil des Glases hell, nie alles, und fern so viel wie nah. Kirchen,
  // Burgen und die Markthalle sind nachts zu; die Brücke des Schiffs und die Kanzel des Towers sind dunkel, sonst sähe man
  // von dort nicht hinaus.
  const anteil = (g, vorhang) => {
    const r = { glas: 0, hell: 0 };
    const F = g?.gloss?.attributes.color;
    const I = g?.gloss?.index?.array;
    dreiecke(g?.gloss, 'gloss', true).forEach((t, i) => {
      const n = kreuz(minus(t.q[1], t.q[0]), minus(t.q[2], t.q[0]));
      if (Math.abs(n[1]) > 0.5 * Math.hypot(...n)) return;
      const e = I ? I[i * 3] : i * 3;
      const [rot, gruen, blau] = [F.getX(e), F.getY(e), F.getZ(e)];
      if (t.lampe) r.hell += flaeche(t);
      if (t.lampe || (blau > rot * 1.12 && blau >= gruen * 0.98 && gruen >= rot) || (vorhang && Math.min(rot, gruen, blau) > 0.4)) r.glas += flaeche(t);
    });
    return r;
  };
  const { HOCHHAUS_DEFS } = await import('../src/world/kit/hochhaus.js');
  const LEUCHTET = {
    town: ['station', 'messe', 'cinema', 'glassTower1', 'glassTower2', 'glassTower3', ...town.list().filter((n) => (n.startsWith('hinter') && !['hinterSchuppen', 'hinterScheune'].includes(n)) || HOCHHAUS_DEFS[n])],
    rest: ['rasthof_pavilion'],
    terminal: ['faehre_heck', 'faehre_bug', 'terminalhaus', 'checkin_kabine'],
    landmarks: ['ffmSkyline', 'nycSkyline', 'chicagoSkyline', 'elbphilharmonie', 'dortmunderU', 'kielFaehre', 'neuesRathaus', 'operaOslo', 'pragerBurg', 'schloss', 'bremerRathaus', 'kurhaus',
      'fernsehturmBerlin', 'rheinturm', 'fernsehturmStuttgart', 'olympiaturm', 'eiffelturm', 'tokioTurm', 'atomium',
      'platz-Bilbao', 'platz-Malmö', 'platz-Osaka', 'platz-Vancouver', 'platz-Warschau', 'platz-Friedrichshafen', 'platz-Seattle'],
  };
  // (Bei Türmen, Foyers und am Rasthaus ist nur die eine Glasfront da, und die leuchtet ganz.)
  const GANZ = new Set(['rasthof_pavilion', 'operaOslo', 'fernsehturmBerlin', 'rheinturm', 'fernsehturmStuttgart', 'olympiaturm', 'eiffelturm', 'atomium', 'platz-Bilbao']);
  let dunkel = 0;
  for (const [k, namen] of Object.entries(LEUCHTET)) {
    const kit = kits.find(([n]) => n === k)[1];
    for (const name of namen) {
      const nah = anteil(kit.geo(name), name.startsWith('hinter')); // (dort hängen auch helle Vorhänge)
      const an = nah.hell / nah.glas;
      ok(an > 0.08 && (an < 0.9 || GANZ.has(name)), `${name}: ${(100 * an).toFixed(0)} % von ${nah.glas.toFixed(0)} m² Glas sind nachts hell`);
      if (!(an > 0)) dunkel++;
      if (!kit.info(name).far) continue;
      const weit = anteil(kit.geo(name, true));
      const da = weit.hell / weit.glas;
      ok(Math.abs(da - an) < 0.12 || name === 'tokioTurm', `${name}: Nah sind ${(100 * an).toFixed(0)} % des Glases hell, fern ${(100 * da).toFixed(0)} %`);
    }
  }
  ok(dunkel === 0, `${dunkel} Bauten ohne ein helles Fenster`);
  const marken = kits.find(([n]) => n === 'landmarks')[1];
  for (const name of ['syltLeuchtturm', 'konstanzHafen', 'platz-Calella', 'platz-Hirtshals', 'platz-Sylt']) {
    ok(dreiecke(marken.geo(name).gloss, 'gloss', true).some((t) => t.lampe && Math.max(...t.q.map((p) => p[1])) > 12), `${name}: Der Leuchtturm hat nachts kein Licht`);
  }

  // Kein Wahrzeichen steht nachts als grauer Umriss da („Grafik weiter verbessern“, Teil 14): Der Kölner Dom, die Burg in
  // Cochem und 119 andere hatten kein einziges Licht. Burgen, Dome und Türme stehen jetzt im Licht von Strahlern (landmark:
  // strahler), die Wand und nicht nur ein Zipfel davon, alles andere hat helle Fenster oder Lampen, nah und fern dieselben:
  // Beim Heranfahren geht nichts an. Dunkel bleibt nur, was hier steht.
  const DUNKEL = {
    alpenGipfel: 'ein Berg', skylineLetters: 'Buchstaben am Hang', containerStack: 'Container am Kai', zooEingang: 'abends geschlossen',
    ferropolis: 'Licht nur bei Konzerten', eisernerSteg: 'kein Beleg für eine Beleuchtung',
  };
  const { META } = await import('../src/world/kit/wahrzeichen-liste.js');
  const { istAngestrahlt, istWeich, STRAHLER } = await import('../src/curve.js');
  // (so hell ist die Wand h Bandbreiten über den Strahlern, wie im Shader, ohne die Lichtkegel)
  const schein = (h) => (h > 0 ? STRAHLER.oben + (1 - STRAHLER.oben) * 2 ** (-h / STRAHLER.halb) : 2 ** (h / STRAHLER.unten));
  const licht = (name, fern) => {
    const r = { scheiben: 0, lampen: [], wand: 0, strahl: 0, mauer: 0, mauerlicht: 0 };
    const fuss = META[name]?.strahler ?? 0;
    const teile = marken.list().filter((n) => n === name || n.startsWith(name + ':spin')).map((n) => marken.geo(n, fern));
    teile.forEach((g, k) => {
      for (const t of dreiecke(g.gloss, 'gloss', true)) if (t.lampe) r.scheiben += flaeche(t);
      for (const t of dreiecke(g.light, 'light')) r.lampen.push([0, 1, 2].map((i) => (t.q[0][i] + t.q[1][i] + t.q[2][i]) / 3 + (i ? 0 : 1000 * k)));
      for (const eimer of ['fixed', 'tint', 'roof']) {
        const form = g[eimer]?.attributes.cwForm.array;
        const I = g[eimer]?.index?.array;
        dreiecke(g[eimer], eimer).forEach((t, i) => {
          const v = form[I ? I[i * 3] : i * 3];
          const A = flaeche(t);
          r.wand += A;
          if (!istAngestrahlt(v)) return;
          r.strahl += A;
          const n = kreuz(minus(t.q[1], t.q[0]), minus(t.q[2], t.q[0]));
          if (A < 1e-6 || Math.abs(n[1]) > 0.4 * A || istWeich(v) || Math.min(...t.q.map((p) => p[1])) < fuss - 1) return;
          r.mauer += A;
          r.mauerlicht += A * schein(v - 1000 * Math.floor((v + 500) / 1000));
        });
      }
    });
    return r;
  };
  const nahe = (p, L) => L.some((q) => Math.hypot(...minus(p, q)) < 1.6);
  // … und in einer Skyline jeder Turm: In Frankfurt standen 15 von 26 Türmen und Blöcken ganz dunkel zwischen den hellen, in
  // Chicago der zweithöchste. Türme sind Haufen steiler Flächen im Grundriss (Felder von 6 m), in jeder Höhe für sich: Unten
  // berührt ein hoher seine Nachbarn und erbte ihr Licht (One World Trade Center). Man fährt von links vorn heran und sieht,
  // was dort steht (x < 0) oder in den ersten 110 m, dahinter nur noch, was höher als 35 m ist
  const NATUR = { goldenGate: 'Hügel am Ufer', innsbruck: 'die Nordkette', teide: 'ein Vulkan', tafelberg: 'ein Berg', mittelmeerDorf: 'der Fels unter dem Dorf' };
  const HOEHEN = [12, 45, 80, 120];
  const dunkleTuerme = (name, fern) => {
    const [g, stufen] = [marken.geo(name, fern), HOEHEN.map(() => new Map())];
    for (const eimer of ['fixed', 'tint', 'gloss', 'light', 'roof']) {
      const form = g[eimer]?.attributes.cwForm?.array;
      const I = g[eimer]?.index?.array;
      dreiecke(g[eimer], eimer, true).forEach((t, i) => {
        const [u, v] = [minus(t.q[1], t.q[0]), minus(t.q[2], t.q[0])];
        const n = kreuz(u, v);
        const A = Math.hypot(...n) / 2;
        const hell = t.lampe || (form && istAngestrahlt(form[I ? I[i * 3] : i * 3]));
        if (A < 1e-6 || (!hell && (Math.abs(n[1]) > 0.6 * A || Math.max(...t.q.map((p) => p[1])) < 12))) return;
        const k = Math.max(1, Math.ceil(Math.max(Math.hypot(u[0], u[2]), Math.hypot(v[0], v[2])) / 6), Math.ceil(Math.max(Math.abs(u[1]), Math.abs(v[1])) / 20));
        for (let a = 0; a < k; a++) for (let c = 0; c < k - a; c++) {
          const [s1, s2] = [(a + 1 / 3) / k, (c + 1 / 3) / k];
          const [x, y, z] = [0, 1, 2].map((d) => t.q[0][d] + s1 * u[d] + s2 * v[d]);
          const ort = [Math.floor(x / 6), Math.floor(z / 6)];
          HOEHEN.forEach((ab, nr) => {
            if (nr && y < ab) return;
            const f = stufen[nr].get(ort.join()) ?? { ort, wand: 0, licht: 0, hoch: 0 };
            stufen[nr].set(ort.join(), f);
            f[hell ? 'licht' : 'wand'] += (2 * A) / (k * (k + 1));
            f.hoch = Math.max(f.hoch, y);
          });
        }
      });
    }
    const dunkel = [];
    stufen.forEach((felder, nr) => {
      const offen = new Map([...felder].filter(([, f]) => f.wand > 15 && f.hoch > 14));
      for (const [key, start] of offen) {
        if (!offen.delete(key)) continue;
        const [rand, turm] = [[start], { x: 0, z: 0, n: 0, wand: 0, licht: 0, hoch: 0 }];
        while (rand.length) {
          const f = rand.pop();
          turm.n++;
          turm.x += f.ort[0] * 6;
          turm.z += f.ort[1] * 6;
          turm.wand += f.wand;
          turm.licht += f.licht;
          turm.hoch = Math.max(turm.hoch, f.hoch);
          for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
            const o = [f.ort[0] + i, f.ort[1] + j].join();
            if (offen.has(o)) rand.push(offen.get(o));
            else turm.licht += felder.get(o)?.licht ?? 0; // (das Fensterband des Europaturms steht weiter vor als seine Wand)
            offen.delete(o);
          }
        }
        if (turm.wand > 400 && turm.licht < 0.3 && (turm.hoch > 35 || turm.x < 0 || turm.z / turm.n > -110)) {
          dunkel.push(`bei (${(turm.x / turm.n).toFixed(0)}, ${(turm.z / turm.n).toFixed(0)}), ${nr ? `ab ${HOEHEN[nr]} m, ` : ''}${turm.hoch.toFixed(0)} m hoch`);
        }
      }
    });
    return dunkel;
  };
  // Von diesen Stücken steht nur ein Bau im Flutlicht, der Rest hat Fenster und Lampen: [Name, kleinste Ecke, größte Ecke]
  const TEILE = {
    nycSkyline: [['der Freiheitsstatue', [-104, 2, -52], [-76, 60, -24]]],
    goldenGate: [['dem rechten Pylon', [120, 45, -83], [130, 82, -57]], ['dem linken Pylon', [-130, 45, -83], [-120, 82, -57]]],
    mittelmeerDorf: [['der Kirche', [-5.5, 0, -90.5], [10, 60, -73.5]]],
    hohenzollernbruecke: [['den Bögen', [-123, 8, -46], [123, 30, -24]]],
  };
  for (const [name, teile] of Object.entries(TEILE)) for (const fern of [false, true]) for (const [was, von, bis] of teile) {
    let [wand, hell] = [0, 0];
    const g = marken.geo(name, fern).fixed;
    const [form, I] = [g.attributes.cwForm.array, g.index?.array];
    dreiecke(g, 'fixed').forEach((t, i) => {
      if ([0, 1, 2].some((d) => t.q.some((p) => p[d] < von[d] || p[d] > bis[d]))) return;
      const [n, A] = [kreuz(minus(t.q[1], t.q[0]), minus(t.q[2], t.q[0])), flaeche(t)];
      if (Math.abs(n[1]) > 1.6 * A) return; // (Dächer und Böden; ein schräger Stab der Bögen zählt mit)
      wand += A;
      if (istAngestrahlt(form[I ? I[i * 3] : i * 3])) hell += A;
    });
    ok(wand > 100 && hell > 0.9 * wand, `${name}${fern ? ' (fern)' : ''}: kein Flutlicht auf ${was} (${hell.toFixed(0)} von ${wand.toFixed(0)} m² Wand)`);
  }
  let [strahler, umriss] = [0, 0];
  for (const name of marken.list()) {
    if (name.includes(':spin')) continue;
    const [nah, weit] = [licht(name), licht(name, true)];
    for (const [wo, l] of [['', nah], [' (fern)', weit]]) {
      const hell = l.strahl > 0.1 * l.wand || l.scheiben > 0.5 || l.lampen.length > 0;
      ok(hell || DUNKEL[name], `${name}${wo}: steht nachts als grauer Umriss da, ohne Strahler, Fenster und Lampe`);
      ok(!hell || !DUNKEL[name], `${name}${wo}: hat Licht, steht aber in der Liste der dunklen (${DUNKEL[name]})`);
      if (!hell) umriss++;
    }
    if (!DUNKEL[name]) for (const fern of [false, true]) {
      const d = dunkleTuerme(name, fern);
      ok(!d.length || NATUR[name], `${name}${fern ? ' (fern)' : ''}: ohne ein helles Fenster ${d.length === 1 ? 'steht ein Turm' : `stehen ${d.length} Türme`} ${d.slice(0, 4).join('; ')}`);
    }
    if (META[name]?.strahler !== undefined) {
      strahler++;
      ok(nah.strahl > 0.6 * nah.wand && weit.strahl > 0.6 * weit.wand, `${name}: Die Strahler treffen nur ${(100 * nah.strahl / nah.wand).toFixed(0)} % des Baus, fern ${(100 * weit.strahl / weit.wand).toFixed(0)} %`);
      // (Burgen auf einem Berg: Die Strahler stehen am Fuß der Mauer, nicht unten im Tal)
      const [m, w] = [nah.mauerlicht / nah.mauer, weit.mauerlicht / weit.mauer];
      ok(!(META[name].strahler > 5) || (m > 0.65 && w > 0.65), `${name}: Auf der Mauer kommen nur ${(100 * m).toFixed(0)} % des Lichts an, fern ${(100 * w).toFixed(0)} %`);
    }
    if (!marken.info(name).far) continue;
    const [mehr, weniger] = [Math.max(nah.scheiben, weit.scheiben), Math.min(nah.scheiben, weit.scheiben)];
    ok(mehr < 2 || weniger > 0.5 * mehr, `${name}: Beim Heranfahren gehen Fenster an oder aus, nah sind ${nah.scheiben.toFixed(1)} m² hell, fern ${weit.scheiben.toFixed(1)} m²`);
    const um = [nah.lampen.filter((q) => !nahe(q, weit.lampen)).length, weit.lampen.filter((q) => !nahe(q, nah.lampen)).length];
    ok(!um[0] && !um[1], `${name}: Beim Wechsel zur Nahform gehen Lampen an oder aus (${um[0]} Dreiecke nur nah, ${um[1]} nur fern)`);
  }
  ok(strahler > 80, `Nur ${strahler} Wahrzeichen mit Strahlern gefunden`);
  // Fugen und Zierstreifen (licht: false) bleiben dunkel, eine Glaskrone (licht: true) ist rundum hell, sonst brennt ein Teil
  const { fensterband } = await import('../src/world/kit/wahrzeichen-formen.js');
  const brennend = (licht) => {
    const n = [0, 0];
    const bau = { lod: 0, brennt: (x, y) => (x + y) % 3 === 0, danach: (fn) => fn() };
    bau.G = { bau, mesh: (P, N, idx, col, o) => { n[o.licht ? 1 : 0] += idx.length; } };
    for (let zeile = 0; zeile < 9; zeile++) fensterband(bau, [[-20, -20], [-20, 20], [20, 20], [20, -20]], 0, 3, zeile, 0x334455, { licht });
    return n[1] / (n[0] + n[1]);
  };
  ok(brennend(false) === 0 && brennend(true) === 1 && brennend() > 0.2 && brennend() < 0.8, `Fensterbänder: licht false, true und ohne Angabe sind zu ${[false, true, undefined].map((v) => (100 * brennend(v)).toFixed(0)).join(', ')} % hell`);
  ok(umriss <= 2 * Object.keys(DUNKEL).length, `${umriss} Formen ohne Licht`);

  // Die Szenen der SkylineTV-LIVE-Stadt: Dort sitzen die Scheiben auch in Zügen und Kabinen mit runder Front, darum zählt
  // die helle Fläche. An Bauplatz und Anbau hatten die Rohbauten fern gar kein Fenster: Beim Heranfahren ging das Licht an.
  const stadt = kits.find(([n]) => n === 'modellstadt')[1];
  const hell = (g) => [...dreiecke(g?.gloss, 'gloss', true), ...dreiecke(g?.light, 'light')].filter((t) => t.lampe).reduce((a, t) => a + Math.hypot(...kreuz(minus(t.q[1], t.q[0]), minus(t.q[2], t.q[0]))) / 2, 0);
  let szenen = 0;
  for (const name of stadt.list()) {
    const [nah, weit] = [hell(stadt.geo(name)), hell(stadt.geo(name, true))];
    if (nah + weit < 4) continue; // (einzelne Lämpchen: ab 260 m kleiner als ein Bildpunkt)
    szenen++;
    ok(Math.abs(nah - weit) < 0.1 * nah, `${name}: helle Fläche nah ${nah.toFixed(1)} m², fern ${weit.toFixed(1)} m²`);
  }
  ok(szenen >= 12, `Nur ${szenen} Szenen der SkylineTV-LIVE-Stadt mit Licht gefunden`);
}

// --- 5. Verkehr: vorn weiß, hinten rot ---------------------------------------------------------------------------------
// Die Scheinwerfer der anderen Wagen waren nur ein helles Stück Lack: Nachts kam der Gegenverkehr ohne Licht, und in
// den Spiegeln standen die Wagen dahinter dunkel. Jeder Wagen, in jeder seiner Formen (nah, mittel, fern), trägt vorn
// links und rechts eine Linse (Grün der Maske, leuchtet mit uLampe) und hinten links und rechts ein Rücklicht (Rot der
// Maske), nirgends sonst. Das rote Glas um das Rücklicht glimmt mit, das Bremslicht leuchtet nur beim Bremsen.
{
  const { sunUniforms } = await import('../src/curve.js');
  const { CAR_TYPES, Vehicle } = await import('../src/models/vehicles.js');
  const { TEIL, SPALTEN, paletteLesen, standMaterial } = await import('../src/models/fernform.js');
  const FARBE = 0x3f8fd0;
  for (const [name, t] of Object.entries(TEIL)) {
    const [ruck, stopp] = [false, true].map((brems) => paletteLesen(FARBE, t, brems));
    const soll = { licht: [1, 1], lichtGlas: [0.45, 0.5], bremse: [0, 1] }[name] ?? [0, 0];
    ok(Math.abs(ruck.licht - soll[0]) < 0.01 && Math.abs(stopp.licht - soll[1]) < 0.01, `Palette ${name}: Rot ${ruck.licht.toFixed(2)}, beim Bremsen ${stopp.licht.toFixed(2)} statt ${soll.join(' und ')}`);
    ok([ruck, stopp].every((w) => w.vorn === (['linse', 'tagfahr'].includes(name) ? 1 : 0) && w.nachts === (name === 'seitenlicht' ? 1 : 0)), `Palette ${name}: Grün ${ruck.vorn}, Blau ${ruck.nachts} (nur linse und tagfahr leuchten weiß, nur seitenlicht nachts in seiner Farbe)`);
  }
  for (const art of [...Object.keys(CAR_TYPES), 'lkw', 'polizei', 'begleit', 'schwer']) {
    const v = new Vehicle(art, { color: FARBE, plate: 'FD-BR 1', company: 0 });
    for (const [form, geometrie, m] of [['nah', v.formenNah[0], v.koerper.material], ['mittel', v.formenNah[1], v.koerper.material], ['fern', v.fern?.[0].geometry, v.fern?.[0].material]]) {
      if (!geometrie) continue;
      const { position: P, normal: N, uv: U } = geometrie.attributes;
      geometrie.computeBoundingBox();
      const { min, max } = geometrie.boundingBox;
      for (const [teil, ende, richtung] of [['linse', min.z, -1], ['licht', max.z, 1]]) {
        const seiten = new Set();
        let falsch = 0;
        for (let i = 0; i < P.count; i++) {
          if (Math.round(U.getX(i) * SPALTEN - 0.5) !== TEIL[teil]) continue;
          if (Math.abs(P.getZ(i) - ende) > 0.75) falsch++; // (Stoßfänger und Unterfahrschutz stehen davor)
          if (N.getZ(i) * richtung > 0.4) seiten.add(Math.sign(P.getX(i))); // (am Sportwagen liegen sie schräg im Kotflügel)
        }
        ok(seiten.has(1) && seiten.has(-1) && !falsch, `${art} ${form}: ${teil === 'linse' ? 'Scheinwerfer vorn' : 'Rücklicht hinten'} links und rechts (${[...seiten]}), ${falsch} Ecken am falschen Ende`);
      }
      const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
      m.onBeforeCompile(sh, {});
      ok(m.emissiveMap && sh.uniforms.uLampe === sunUniforms.uLampe && sh.uniforms.uNass === sunUniforms.uNass, `${art} ${form}: Die Scheinwerfer kennen Nacht und Regen nicht`);
      // so hell sind sie (Faktor vor der Maske), gerechnet mit der Formel des Shaders: nachts und im Regen, sonst aus
      const [, formel] = /totalEmissiveRadiance \+= \(vec3\(1\.6, 1\.72, 1\.9\) \* emissiveColor\.g \+ diffuseColor\.rgb \* \([\d.]+ \* emissiveColor\.b\)\) \* (.*);/.exec(sh.fragmentShader) ?? [];
      const an = formel && rechner(`float an() { return ${formel}; }`, 'an');
      ok(an && an({ uLampe: 0, uNass: 0 }) === 0 && an({ uLampe: 1, uNass: 0 }) === 1 && an({ uLampe: 1, uNass: 1 }) === 1 && an({ uLampe: 0, uNass: 1 }) > 0.4, `${art} ${form}: Die Scheinwerfer leuchten nicht nachts und im Regen oder am trockenen Tag (${formel})`);
    }
  }
  // Stehende Wagen bleiben dunkel, obwohl sie dasselbe Material haben: Ihre Maske ist eine Zeile, in der nichts leuchtet
  // (ein Netz für viele Wagen dehnt sie über die ganze Höhe, ein einzelner Wagen verschiebt sie)
  for (const [wer, m] of [['im Netz', standMaterial()], ['einzeln', standMaterial(FARBE)]]) {
    const { image: { data, width, height }, offset, repeat } = m.emissiveMap;
    const zeile = Math.floor((offset.y + (0.5 / height) * repeat.y) * height);
    ok(repeat.y === 0 || repeat.y === 1, `Stehende Wagen ${wer}: Die Maske ist ${repeat.y}fach gedehnt`);
    ok(m.emissiveIntensity === 0 && !data.subarray(zeile * width * 4, (zeile + 1) * width * 4).some((v, i) => v && i % 4 < 3), `Stehende Wagen ${wer}: In Zeile ${zeile} der Palette leuchtet etwas`);
  }
}

// --- 6. Glas: Wasser und Spiegel leuchten nicht ------------------------------------------------------------------------
// Auf der nassen Frontscheibe standen nachts die Rillen der Wischer als helle Linien vor dem dunklen Himmel, und die
// Tropfen auf dem Seitenfenster der Facecam waren weiße Punkte: Ihr Glanz war eine feste Zahl, das Tageslicht des Mittags.
// Hier rechnet jeder Shader, der die Welt durch Glas zeigt, vor einer schwarzen Welt ohne Tageslicht: Es muss schwarz
// bleiben. Gerechnet werden die Zeilen, die die Farbe setzen, in einem Kanal; alles andere (Lage im Tropfen, Nässe …)
// ist Zufall zwischen 0 und 1.
{
  const { sunUniforms } = await import('../src/curve.js');
  const { Windshield, createCompositeMaterial } = await import('../src/fx/windshield.js');
  const { Facecam } = await import('../src/cockpit/facecam.js');
  const { Cockpit } = await import('../src/cockpit/cockpit.js');
  const ws = new Windshield();
  const bild = createCompositeMaterial(new THREE.Texture(), ws);
  const spiegel = [...materialien(new Cockpit().scene).keys()].filter((m) => m.isShaderMaterial && m.uniforms.uHimmel);
  const fenster = new Facecam().winMat;
  const zahl = Math.max;
  const klemme = (x, a, b) => Math.min(b, Math.max(a, x));
  const GL = {
    texture2D: () => 0, textureLod: () => 0, glowAt: () => 0, lightOf: () => 0,
    vec2: zahl, vec3: zahl, vec4: zahl, max: Math.max, min: Math.min, abs: Math.abs, exp: Math.exp, sqrt: Math.sqrt, length: Math.abs, dot: (a, b) => a * b,
    clamp: klemme, mix: (a, b, k) => a + (b - a) * k,
    smoothstep: (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },
  };
  /** Hellster Wert (ein Kanal) des Shaders vor einer schwarzen Welt; tag: Wert von uTag und uHimmel. */
  const glanz = (text, tag) => {
    // (Blitz, Frosch, Störung und Überblendung sind Effekte des Spiels, hier aus)
    const fest = { uTag: tag, uHimmel: tag, uFlash: 0, uGreen: 0, uFade: 0, uPost: 0 };
    const rumpf = text.slice(text.indexOf('void main()')).replace(/\/\/.*$/gm, '');
    const zeilen = [...rumpf.matchAll(/^\s*(?:vec[34] |float )?(col|c|n|l|acc|head|trail|sky|sharp|soft|wide|gl|weiss)(?:\.rgb)? (=|\+=|\*=)\s([^;]+);/gm)]
      .map(([, ziel, op, rechnung]) => ({ ziel, op, f: new Function('S', `with (S) { return (${rechnung.replace(/\.(xyzw|xyz|rgb|xy|zw|[xyzwrgba])\b/g, '')}); }`) }));
    let mehr = 0;
    for (let lauf = 0; lauf < 400; lauf++) {
      const farbe = {};
      const rest = {};
      const S = new Proxy({}, { has: () => true, get: (_, k) => (k === Symbol.unscopables ? undefined : GL[k] ?? fest[k] ?? farbe[k] ?? (rest[k] ??= Math.random())) });
      for (const { ziel, op, f } of zeilen) {
        const v = f(S);
        farbe[ziel] = op === '=' ? v : op === '+=' ? farbe[ziel] + v : farbe[ziel] * v;
      }
      const v = farbe.col ?? farbe.c;
      if (!Number.isFinite(v)) return NaN;
      mehr = Math.max(mehr, v);
    }
    return zeilen.length >= 2 ? mehr : NaN;
  };
  for (const [name, m] of [['Frontscheibe', bild], ['Tropfen auf der Frontscheibe', ws.layer.material], ['Seitenfenster der Facecam', fenster], ...spiegel.map((m, i) => [`Spiegel ${i + 1}`, m])]) {
    const nachts = glanz(m.fragmentShader, 0);
    const tags = glanz(m.fragmentShader, 1);
    ok(nachts < 1e-6, `${name}: vor einer schwarzen Welt ohne Tageslicht leuchtet das Glas mit ${nachts.toFixed(3)}`);
    ok(tags > 0.02, `${name}: am Tag glänzt es (${tags.toFixed(3)})`);
    ok(!m.uniforms.uTag || m.uniforms.uTag === sunUniforms.uTag, `${name}: uTag ist der Wert, den der Himmel stellt`);
    ok(!!m.uniforms.uTag !== !!m.uniforms.uHimmel, `${name}: Der Shader bekommt die Helligkeit des Tages`);
  }
  ok(spiegel.length >= 1, `${spiegel.length} Spiegel`);
}

// --- 7. Das Umgebungsbild wechselt: Keiner zeigt noch das alte ----------------------------------------------------------
// Beim Wetterwechsel backt der Himmel sein Umgebungsbild neu und gibt das alte frei (sky.js updateEnv, je rund siebenmal,
// wenn die Wolken auf- und wieder abziehen). Das Cockpit holte sich das neue erst im nächsten Bild: Bis dahin spiegelten Spiegelgehäuse, Haube und
// Klavierlack eine freigegebene Textur, also Schwarz – ein Bild lang zuckte der Rahmen dunkel auf. Hier läuft der
// Wechsel mit der Übergabe aus main.js: Danach darf keine Szene und kein Material mehr das alte Bild haben.
{
  const { Cockpit } = await import('../src/cockpit/cockpit.js');
  const { Facecam } = await import('../src/cockpit/facecam.js');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const uebergabe = main.match(/^sky\.onEnv = \(tex\) => \{\n([^]*?)^\};/m);
  ok(!!uebergabe, 'main.js: Übergabe des Umgebungsbilds (sky.onEnv) nicht gefunden');
  const cockpit = new Cockpit();
  const facecam = new Facecam();
  const frei = new Set();
  const himmel = {
    overcast: 0, scene: new THREE.Scene(), envTarget: null,
    pmrem: { fromScene: () => { const texture = new THREE.Texture(); return { texture, dispose: () => frei.add(texture) }; } },
    onEnv: new Function('cockpit', 'facecam', 'tex', uebergabe?.[1] ?? '').bind(null, cockpit, facecam),
  };
  cockpitBild(cockpit);
  for (let i = 0; i < 3; i++) {
    backen.call(himmel);
    let eigene = 0;
    for (const [name, szene] of [['Welt', himmel.scene], ['Cockpit', cockpit.scene], ['Facecam', facecam.scene]]) {
      ok(szene.environment === himmel.envTarget.texture, `${name}: hat nach dem Wechsel ${i + 1} nicht das neue Umgebungsbild`);
      for (const [m, n] of materialien(szene)) {
        if (!m.envMap) continue;
        eigene++;
        ok(!frei.has(m.envMap), `${name}, ${n.name || m.type}: spiegelt nach dem Wechsel ${i + 1} das alte, freigegebene Umgebungsbild (Schwarz)`);
      }
    }
    ok(eigene === 4, `${eigene} Materialien mit eigenem Umgebungsbild (vier spiegelnde Teile des Cockpits)`);
    cockpitBild(cockpit);
  }
  ok(frei.size === 2, 'Der Himmel gibt das alte Umgebungsbild frei');
}

// --- 8. Abblendlicht am Berg --------------------------------------------------------------------------------------------
// Der Wagen steht geneigt auf der Straße, sein Licht also auch. Die Hell-Dunkel-Grenze (curve.js cwKegel) lag aber
// waagerecht: Bei 4,7 % Steigung bekam die Straße in 60 m Entfernung nur noch ein Viertel des Lichts, und bergab
// strahlte er hoch in die Schilder und Bäume. Gerechnet wird die Formel des Shaders selbst, auf gleichmäßigen Steigungen
// und auf dem Verlauf echter Fahrten.
{
  const { TAG_GLSL, tagUniforms, sunUniforms, curveTable, curveAt } = await import('../src/curve.js');
  const text = TAG_GLSL.match(/float cwKegel\(vec3 p\) \{\n([^]*?)\n\}/)?.[1] ?? '';
  const klemme = (x) => Math.min(1, Math.max(0, x));
  const js = text
    .replace('vec2 rel = p.xz - uWagen.xy;', 'const rel = [p[0] - uWagen.x, p[2] - uWagen.y];')
    .replace('dot(rel, uWagen.zw)', '(rel[0] * uWagen.z + rel[1] * uWagen.w)')
    .replace('dot(rel, vec2(-uWagen.w, uWagen.z))', '(-rel[0] * uWagen.w + rel[1] * uWagen.z)')
    .replace(/\bfloat (\w+) =/g, 'let $1 =').replaceAll('p.y', 'p[1]').replace(/\babs\(/g, 'Math.abs(');
  const rechne = new Function('p', 'U', 'smoothstep', `const uLampe = U.uLampe.value, uWagen = U.uWagen.value, uHoehe = U.uHoehe.value, uSteigung = U.uSteigung?.value ?? 0;\n${js}`);
  const kegel = (x, y, z) => rechne([x, y, -z], sunUniforms, (a, b, t) => { const k = klemme((t - a) / (b - a)); return k * k * (3 - 2 * k); });
  const stelle = (g) => { sunUniforms.uLampe.value = 1; sunUniforms.uWagen.value.set(0, 0, 0, -1); sunUniforms.uHoehe.value = 0; if (sunUniforms.uSteigung) sunUniforms.uSteigung.value = g; };
  stelle(0);
  const eben = (z, hoch = 0) => kegel(0.69, hoch, z);
  ok(eben(30) > 0.8 && eben(60) > 0.3 && eben(30, 4) < 0.05, `Abblendlicht in der Ebene: ${eben(30).toFixed(2)} in 30 m, ${eben(60).toFixed(2)} in 60 m, 4 m darüber ${eben(30, 4).toFixed(2)}`);
  for (const g of [-0.08, -0.05, -0.02, 0.02, 0.05, 0.08]) for (const z of [10, 30, 50, 70, 90]) {
    stelle(g);
    const strasse = kegel(0.69, g * z, z);
    const darueber = kegel(0.69, g * z + 4, z);
    stelle(0);
    ok(Math.abs(strasse - eben(z)) < 0.02, `Steigung ${(g * 100).toFixed(0)} %: Die Straße in ${z} m bekommt ${strasse.toFixed(2)} statt ${eben(z).toFixed(2)}`);
    ok(Math.abs(darueber - eben(z, 4)) < 0.02, `Steigung ${(g * 100).toFixed(0)} %: 4 m über der Straße in ${z} m sind es ${darueber.toFixed(2)} statt ${eben(z, 4).toFixed(2)}`);
  }
  // echte Fahrt: 60 km ab Erlensee, alle 25 m (Kuppen und Wannen dürfen ihm Licht nehmen, gleichmäßige Anstiege nicht)
  const { Trip } = await import('../src/game/trip.js');
  const { Course, MapPlanner } = await import('../src/game/course.js');
  const graph = await import('../src/map/graph.js');
  const shapes = await import('../src/map/shapes.js');
  const { sectionWater } = await import('../src/map/crossings.js');
  const trip = new Trip({ seed: 3 });
  const course = new Course({ planner: new MapPlanner({ graph, shapes, water: sectionWater }) });
  let dunkel = 0;
  let steil = 0;
  const s0 = trip.s;
  for (let s = s0; s < s0 + 60000; s += 25) {
    trip.update(s, trip.x);
    course.fill(trip, s, curveTable, 1);
    const g = course.state.grade;
    if (g > 0.03) steil++;
    stelle(g);
    const da = kegel(0.69, curveAt(60).y, 60);
    stelle(0);
    if (da < 0.7 * eben(60)) dunkel++;
  }
  ok(steil > 20, `Nur ${steil} steile Stellen auf der Fahrt: Der Prüfstand sieht keine Berge mehr`);
  ok(dunkel === 0, `Fahrt über 60 km: An ${dunkel} von 2400 Stellen fehlt der Straße in 60 m Entfernung ein Drittel des Abblendlichts`);
  // main.js stellt sie jedes Bild mit der Lage des Wagens, und Shader ohne Lichtquellen bekommen sie auch
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  ok(/sunUniforms\.uHoehe\.value = wagen\[13\];\n\s*sunUniforms\.uSteigung\.value = courseEnv\.grade;/.test(main), 'main.js: stellt die Steigung unter dem Wagen (uSteigung)');
  const T = tagUniforms();
  const braucht = [...TAG_GLSL.matchAll(/uniform \w+ (\w+);/g)].map(([, n]) => n);
  ok(braucht.every((n) => T[n] && T[n] === sunUniforms[n]), `tagUniforms bindet nicht alles, was TAG_GLSL liest: ${braucht.filter((n) => !T[n])}`);
  sunUniforms.uLampe.value = 0;
}

if (fails) {
  console.error(`nachtlicht-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`✓ Nachtlicht: ${checks} Prüfungen, nichts bleibt nachts taghell, das nicht selbst leuchtet`);
