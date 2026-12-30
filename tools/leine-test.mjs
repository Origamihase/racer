// Prüft die Leine der Leute mit Hund (kit/haltung.js leine und hundGelenke, kit/figur.js hund, layout.js):
// node tools/leine-test.mjs
// Michael 17.12.2026, Bild einer gehenden Passantin mit schwarzem Hund, nur „Clippingfehler“: Die rote Leine endete in
// der Mitte des Halsbands (im Hals) und hing davor unter dem Halsband durch den Rücken des Hundes. Und wer mit Hund
// stehen blieb, hielt die Leine ins Leere: Der Hund saß da, wo ihn der Plan zuerst hingestellt hatte, hinter ihr.
// Seitdem gilt, seit dem 23.12.2026 an den Figuren mit Gelenken (vier Rassen, jeder Hund läuft und sitzt):
// - im Gehen, im Stand und bei jedem Blick des Hunds beginnt die Leine in der Hand, endet am Halsband und kein Stück von
//   ihr liegt im Hund oder im Menschen, gemessen an den Dreiecken der Figur in jeder Form;
// - in jedem Ort der Karte sitzt der Hund einer stehenden Figur genau dort, wo ihre Leine endet (DOG_AT, gedreht wie
//   die Figur), auf dem Gehweg und nicht in Auslage, Stufe oder Treppe eines Hauses (Audit 10 W2), und jeder dieser Hunde
//   gehört zu seinem Menschen (leben.js darsteller).
// Gegenprobe: Die alte Leine (Ende 4 cm innen im Halsband, Mitte 8 cm unter ihm) fällt durch.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET, DOG_AT } = await import('../src/world/kit/layout.js');
const { HUNDE, FACH, GELENK } = await import('../src/world/kit/figur.js');
const { darsteller } = await import('../src/world/kit/leben.js');
const HA = await import('../src/world/kit/haltung.js');
const { stelle, flaechenVon } = await import('./lib/figuren.mjs');
const dataPath = process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href : new URL('../src/map/data.js', import.meta.url).href;
const { PLACES } = await import(dataPath).catch((e) => {
  if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
  console.log(`Kartendaten fehlen (${dataPath}): node tools/leine-test.mjs <Pfad zu data.js>`);
  process.exit(1);
});

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
const city = createCityKit(W);

// --- 1. Die Leine an jeder Figur ----------------------------------------------------------------------------------------
const weg = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/**
 * Der Körper aus diesen Flächen, soweit er über oder unter dem Kasten der Punkte liegt, als Prüfung: Liegt der Punkt darin?
 * Ein Strahl nach oben zählt die Flächen, durch die er hinausgeht, minus die, durch die er hineingeht: So zählt auch, wo
 * zwei Teile (Kopf und Hals) ineinanderstecken. Er läuft ein wenig schräg, genau durch eine Kante ginge er sonst zweimal.
 */
function koerper(tris, punkte) {
  const [SX, SZ] = [0.0137, 0.0071];
  const box = [0, 2].map((k) => [Math.min(...punkte.map((p) => p[k])) - 0.05, Math.max(...punkte.map((p) => p[k])) + 0.05]);
  const T = tris.filter(({ p }) => box.every(([a, b], i) => p.some((q) => q[i * 2] > a) && p.some((q) => q[i * 2] < b)))
    .map(({ p }) => p.flatMap(([x, y, z]) => [x - SX * y, y, z - SZ * y]));
  return ([px, py, pz]) => {
    const [x, z] = [px - SX * py, pz - SZ * py];
    let n = 0;
    for (const t of T) {
      if (t[1] <= py && t[4] <= py && t[7] <= py) continue;
      const u = (t[3] - x) * (t[8] - z) - (t[5] - z) * (t[6] - x);
      const v = (t[6] - x) * (t[2] - z) - (t[8] - z) * (t[0] - x);
      const w = (t[0] - x) * (t[5] - z) - (t[2] - z) * (t[3] - x);
      if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
      const s = u + v + w;
      if (s && (u * t[1] + v * t[4] + w * t[7]) / s > py) n += s < 0 ? 1 : -1;
    }
    return n > 0;
  };
}
const HUND_AB = GELENK.hund;
const amHund = (g) => g >= HUND_AB && g < HUND_AB + 7;
/** Abstand eines Punkts von einer Fläche. */
function zurFlaeche(p, { p: [a, b, c] }) {
  let d = Infinity;
  for (let i = 0; i <= 6; i++) for (let j = 0; i + j <= 6; j++) d = Math.min(d, weg(p, a.map((v, k) => v + ((b[k] - v) * i + (c[k] - v) * j) / 6)));
  return d;
}

/**
 * Fehler einer Leine oder null. figur: stelle(), lod: Form, krumm: verbiegt die Leine (Gegenprobe). Die ersten 10,5 cm steckt
 * sie in der Hand (ein dicker Fäustling, bis 29.12.2026 waren es 8 cm), die letzten 3 cm liegt sie am Halsband.
 */
function pruefe(figur, lod, krumm = (p) => p) {
  const tris = flaechenVon(figur, lod);
  const leine = tris.filter((t) => t.gelenk === GELENK.leine);
  if (leine.length < 6) return 'keine Leine';
  const m = figur.w.K;
  const hand = HA.handOrt(m, figur.B, 1);
  const b = GELENK.hundKopf * 12;
  const kragen = [0, 1, 2].map((i) => figur.B[b + 9 + i] + figur.B[b + i * 3] * HA.GRIFF[0] + figur.B[b + 1 + i * 3] * HA.GRIFF[1] + figur.B[b + 2 + i * 3] * HA.GRIFF[2]);
  const lang = weg(hand, kragen);
  const [hund, mensch] = [tris.filter((t) => amHund(t.gelenk)), tris.filter((t) => !amHund(t.gelenk) && t.gelenk !== GELENK.leine)];
  // Punkte auf ihren Kanten, alle 2,5 cm
  const punkte = leine.flatMap(({ p }) => p.flatMap((q, i) => {
    const r = p[(i + 1) % 3];
    if (q[1] < r[1]) return []; // (jede Kante gehört zwei Flächen)
    const n = Math.ceil(weg(q, r) / 0.025);
    return Array.from({ length: n }, (_, j) => q.map((v, k) => v + ((r[k] - v) * j) / n));
  })).map((p) => krumm(p, Math.min(1, weg(p, hand) / lang), hand, kragen, figur));
  const an = (o) => Math.min(...punkte.map((p) => weg(p, o)));
  if (an(hand) > 0.02) return `beginnt ${(an(hand) * 100).toFixed(1)} cm neben der Hand`;
  const band = hund.filter((t) => t.fach === FACH.band);
  const ende = punkte.reduce((a, p) => (weg(p, kragen) < weg(a, kragen) ? p : a));
  const luft = band.length ? Math.min(...band.map((t) => zurFlaeche(ende, t))) : weg(ende, kragen);
  if (luft > 0.02) return `endet ${(luft * 100).toFixed(1)} cm neben dem Halsband`;
  const [imHund, imMenschen] = [koerper(hund, punkte), koerper(mensch, punkte)];
  for (const p of punkte) {
    if (weg(p, kragen) > 0.03 && imHund(p)) return `geht ${(weg(p, kragen) * 100).toFixed(0)} cm vor dem Halsband durch den Hund (${p.map((v) => v.toFixed(2)).join(', ')})`;
    if (weg(p, hand) > 0.105 && imMenschen(p)) return `geht ${(weg(p, hand) * 100).toFixed(0)} cm von der Hand durch den Menschen (${p.map((v) => v.toFixed(2)).join(', ')})`;
  }
  return null;
}

const gesehen = Object.fromEntries(Object.keys(HUNDE).map((k) => [k, { geht: 0, steht: 0 }]));
let leinen = 0;
for (let seed = 1; seed < 90; seed++) {
  for (const tut of ['geht', 'steht']) for (let i = 0; i < 4; i++) {
    const figur = stelle('gassi', tut, { grad: [3, 14, 25][seed % 3], seed: seed * 7919, t: 0.7 + i * 1.37, regen: seed % 4 ? 0 : 1 });
    const { hund } = figur.w.look;
    if (i === 0) gesehen[hund][tut]++;
    const lod = [0, 1, 2, 3][(seed + i) % 4];
    const e = pruefe(figur, lod);
    leinen++;
    ok(!e, `${hund}, Form ${lod}, ${tut} (Wurf ${seed * 7919}, ${(0.7 + i * 1.37).toFixed(2)} s): Die Leine ${e}`);
  }
}
for (const [hund, n] of Object.entries(gesehen)) ok(n.geht > 5 && n.steht > 5, `${hund}: nur ${n.geht} Mal im Gehen und ${n.steht} Mal im Stand geprüft`);

// --- 2. Gegenprobe: die alte Leine -----------------------------------------------------------------------------------
{
  // (Ende 4 cm tiefer im Hals, in der Mitte 8 cm unter dem Halsband)
  const alt = (p, t, hand, kragen, { B }) => {
    const b = GELENK.hundKopf * 12;
    const hals = [B[b + 9], B[b + 10], B[b + 11]];
    const l = weg(hals, kragen);
    return p.map((v, k) => v + ((hals[k] - kragen[k]) / l) * 0.04 * t - (k === 1 ? 4 * t * (1 - t) * (0.08 + Math.max(0, (hand[1] + kragen[1]) / 2 - kragen[1])) : 0));
  };
  let faellt = 0;
  for (let i = 0; i < 8; i++) if (pruefe(stelle('gassi', 'geht', { seed: (i + 1) * 7919, t: i * 0.4 }), 0, alt)) faellt++;
  ok(faellt >= 7, `Gegenprobe: die alte Leine (durch den Rücken) fällt nur ${faellt} von 8 Mal durch`);
}

// --- 3. Orte: der Hund sitzt, wo die Leine endet ---------------------------------------------------------------------
// … und nicht in dem, was ein Haus vor seiner Wand hat (Audit 10 W2: in der Auslage von Kiosk und Café). Gemessen an
// den Dreiecken der Nahform des Hauses (wie vorbau-test), nicht an dem Profil, mit dem der Plan ausweicht; flacher
// Boden (roter Teppich des Kinos, höchstens 2 cm über dem Gehweg) zählt nicht.
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const vorn = new Map();
function kaesten(name) {
  if (vorn.has(name)) return vorn.get(name);
  const g = city.kitOf(name).geo(name);
  const out = [];
  for (const k of ['tint', 'fixed', 'gloss', 'water', 'light', 'roof']) {
    const geo = g && g[k];
    if (!geo) continue;
    const p = geo.attributes.position.array;
    const idx = geo.index ? geo.index.array : null;
    const n = idx ? idx.length : p.length / 3;
    for (let i = 0; i < n; i += 3) {
      const v = [0, 1, 2].map((j) => (idx ? idx[i + j] : i + j) * 3);
      const z1 = Math.max(...v.map((o) => p[o + 2]));
      if (z1 <= 0.05 || Math.max(...v.map((o) => p[o + 1])) <= STREET.top + 0.02) continue;
      out.push([Math.min(...v.map((o) => p[o])), Math.max(...v.map((o) => p[o])), Math.min(...v.map((o) => p[o + 1])), z1]);
    }
  }
  vorn.set(name, out);
  return out;
}
/** Das Haus, in dessen Vorbau der Grundriss von it steckt, oder null. */
function imVorbau(it, haeuser) {
  const f = it.fp;
  const hx = f.hw * Math.abs(Math.cos(f.ang)) + f.hd * Math.abs(Math.sin(f.ang));
  const hz = f.hw * Math.abs(Math.sin(f.ang)) + f.hd * Math.abs(Math.cos(f.ang));
  for (const h of haeuser) {
    if (Math.abs(h.z - it.z) > 25) continue;
    const c = Math.cos(h.ry);
    const s = Math.sin(h.ry);
    const e = [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].map(([dx, dz]) => [(f.cx + dx - h.x) * c - (f.cz + dz - h.z) * s, (f.cx + dx - h.x) * s + (f.cz + dz - h.z) * c]);
    const a = Math.min(...e.map((q) => q[0]));
    const b = Math.max(...e.map((q) => q[0]));
    const z0 = Math.min(...e.map((q) => q[1]));
    if (Math.max(...e.map((q) => q[1])) < 0 || z0 > 6) continue;
    for (const k of kaesten(h.name)) if (k[0] < b - 0.02 && k[1] > a + 0.02 && k[2] < it.y + f.h && k[3] > z0 + 0.02) return h.name;
  }
  return null;
}
let stehend = 0;
let hundVorbau = 0;
const places = PLACES.map((r) => ({ key: r[0], name: r[1], lat: r[2], lon: r[3], cc: r[4], n: r[5], pop: r[6] }));
for (const place of places) {
  for (const size of [undefined, 'dorf', 'gross']) {
    const plan = city.planTown(place, size ? { size } : {});
    const hunde = plan.items.filter((it) => it.name === 'dog');
    const haeuser = plan.items.filter((it) => HAUS.has(city.info(it.name).kind));
    // Mensch und Hund sind im Ort einer: Übrig bleibt kein Hund, dessen Mensch selbst einen an der Leine hat
    const besitzer = plan.items.filter((it) => /^gassi_/.test(it.name)).length;
    const leute = plan.items.filter((it) => it.name === 'dog' || city.info(it.name).kind === 'person');
    const frei = darsteller(leute, [], city.info, { ort: place.name }).hunde.length;
    ok(frei === hunde.length - besitzer, `${place.name} (${plan.size}): ${frei} Hunde ohne Menschen, ${hunde.length} im Plan für ${besitzer} Menschen mit Leine`);
    for (const it of plan.items) {
      if (!/^gassi_/.test(it.name)) continue;
      stehend++;
      const ry = it.ry ?? 0;
      const want = [it.x + DOG_AT[0] * Math.cos(ry) + DOG_AT[2] * Math.sin(ry), it.z - DOG_AT[0] * Math.sin(ry) + DOG_AT[2] * Math.cos(ry)];
      const d = hunde.find((h) => Math.hypot(h.x - want[0], h.z - want[1]) < 0.01 && Math.abs((h.ry ?? 0) - ry) < 1e-6);
      ok(d, `${place.name} (${plan.size}): ${it.name} bei u ${(-it.z).toFixed(1)} hält die Leine, aber kein Hund sitzt an ihrem Ende`);
      if (!d) continue;
      const h = imVorbau(d, haeuser);
      if (h) hundVorbau++;
      ok(!h, `${place.name} (${plan.size}): Hund von ${it.name} bei u ${(-d.z).toFixed(1)} sitzt im Vorbau von ${h}`);
      for (const x of [it.x, d.x]) {
        const side = x > (STREET.curbL + STREET.curbR) / 2 ? 1 : -1;
        const r = side > 0 ? x - STREET.curbR : STREET.curbL - x;
        ok(r > STREET.strip + 0.2 && r < STREET.pave - 0.2, `${place.name} (${plan.size}): ${it.name} oder Hund nicht auf dem Gehweg (${r.toFixed(2)} m vom Bordstein)`);
      }
    }
  }
}
ok(stehend > 0, 'keine stehende Figur mit Hund in den Orten');

console.log(`Leine: ${leinen} Haltungen (${Object.entries(gesehen).map(([k, n]) => `${k} ${n.geht + n.steht}`).join(', ')} Leute), ${stehend} stehende Figuren mit Hund in den Orten (${hundVorbau} Hunde im Vorbau eines Hauses)`);
if (fails) {
  console.log(`${fails} Fehler`);
  process.exit(1);
}
console.log('Leine: alles in Ordnung');
