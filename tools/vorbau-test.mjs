// Kleinkram vor der Hauswand (Hydrant-Clipping 17.12.2026: Michaels Bild zeigt einen Hydranten, der halb in der
// Türstufe eines Hauses steckt). Geprüft, für jeden Ort der Karte, so wie die XXL-Welt ihn plant (xxl/towns.js
// townPlan): Kein Mülleimer, keine Bank, kein Briefkasten, Hydrant, Fahrradständer, Blumenkübel, keine Litfaßsäule,
// Telefonzelle, Parkuhr und kein Papphaufen am Rand des Gehwegs steckt in etwas, das vor einer Hauswand steht (Stufe,
// Treppe, Erker, Lampe, Laden, Vorbau). Gemessen an den Dreiecken der Nahform des Hauses selbst, nicht an seinem
// Vorbau-Profil (citycore.js Bau.vorbau), mit dem der Plan ausweicht. Dazu die Gegenprobe: ohne das Ausweichen
// (opts.vorbau false) findet dieselbe Prüfung die Fälle von vorher. Und wer auf einer Bank sitzt, sitzt nach dem
// Ausweichen noch auf ihr und nicht selbst im Vorbau (Audit 10 W1).

// Minimaler DOM-Ersatz wie in citykit-test: die Baukästen malen ihre Schilder auf Canvas (hier ohne Bild)
const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) {
    t[k] = v;
    return true;
  },
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');

const city = createCityKit(W);
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const KLEIN = new Set(['bin', 'bench', 'postBox', 'hydrant', 'bikeStand', 'flowerTub', 'adColumn', 'phoneBox', 'parkingMeter', 'papphaufen']);
const TEILE = ['tint', 'fixed', 'gloss', 'water', 'light', 'roof'];

// je Haus die Dreiecke vor der Wand als Kästen [x0, x1, y0, z1] (Hausmaß: Ursprung Mitte der Vorderkante, vorn +z)
const vorn = new Map();
function kaesten(name) {
  if (vorn.has(name)) return vorn.get(name);
  const g = city.kitOf(name).geo(name);
  const out = [];
  for (const k of TEILE) {
    const geo = g && g[k];
    if (!geo) continue;
    const p = geo.attributes.position.array;
    const idx = geo.index ? geo.index.array : null;
    const n = idx ? idx.length : p.length / 3;
    for (let i = 0; i < n; i += 3) {
      const v = [0, 1, 2].map((j) => (idx ? idx[i + j] : i + j) * 3);
      const z1 = Math.max(...v.map((o) => p[o + 2]));
      if (z1 <= 0.05) continue;
      out.push([Math.min(...v.map((o) => p[o])), Math.max(...v.map((o) => p[o])), Math.min(...v.map((o) => p[o + 1])), z1]);
    }
  }
  vorn.set(name, out);
  return out;
}

/** Steckt der Kleinkram it (Grundriss it.fp, Höhe it.fp.h über dem Gehweg) in etwas vor einem der Häuser? */
function steckt(it, haeuser) {
  const f = it.fp;
  const c0 = Math.abs(Math.cos(f.ang));
  const s0 = Math.abs(Math.sin(f.ang));
  const hx = f.hw * c0 + f.hd * s0;
  const hz = f.hw * s0 + f.hd * c0;
  for (const h of haeuser) {
    if (Math.abs(h.z - it.z) > 25) continue;
    const c = Math.cos(h.ry);
    const s = Math.sin(h.ry);
    const ecken = [[f.cx - hx, f.cz - hz], [f.cx + hx, f.cz - hz], [f.cx - hx, f.cz + hz], [f.cx + hx, f.cz + hz]].map(([X, Z]) => {
      const dx = X - h.x;
      const dz = Z - h.z;
      return [dx * c - dz * s, dx * s + dz * c];
    });
    const a = Math.min(...ecken.map((e) => e[0]));
    const b = Math.max(...ecken.map((e) => e[0]));
    const z0 = Math.min(...ecken.map((e) => e[1]));
    const z1 = Math.max(...ecken.map((e) => e[1]));
    if (z1 < 0 || z0 > 6) continue;
    for (const k of kaesten(h.name)) {
      // (Gehweg 0,12 m über dem Hausfuß: der Kleinkram reicht bis it.y + h)
      if (k[0] < b - 0.02 && k[1] > a + 0.02 && k[2] < it.y + f.h && k[3] > z0 + 0.02) return h.name;
    }
  }
  return null;
}

// Wer auf einem Stück Kleinkram sitzt (info.sit: die Oma auf der Bank an der Brunneninsel), sitzt nach dem Ausweichen
// noch darauf (Audit 10 W1: die Bank rückte weg, die Oma blieb in der Luft sitzen): an derselben Stelle, gleich
// gedreht. Gegenprobe wie oben: Ein Ausweichen, das Sitzende stehen lässt, fällt durch (der Prüfstand rückt dafür
// selbst eine Bank weg).
const sitzfehler = [];
let sitzende = 0;
const unterSich = (plan, o) => plan.items.find((b) => KLEIN.has(b.name) && Math.hypot(b.x - o.x, b.z - o.z) < 0.01 && Math.abs(Math.sin((b.ry ?? 0) - (o.ry ?? 0))) < 1e-6);
const fehler = [];
let gezaehlt = 0;
let vorher = 0;
for (const p of places) {
  const sec = { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + townLen(p.pop), spotS: 5000 + Math.round(townLen(p.pop) * 0.6), frame: 7 };
  for (const aus of [false, true]) {
    const plan = townPlan({ ...city, planTown: (pl, o) => city.planTown(pl, aus ? { ...o, vorbau: false } : o) }, sec);
    const haeuser = plan.items.filter((it) => HAUS.has(city.info(it.name).kind));
    if (!aus) {
      for (const o of plan.items) {
        if (!city.info(o.name).sit || !plan.items.some((b) => KLEIN.has(b.name) && Math.hypot(b.x - o.x, b.z - o.z) < 3)) continue;
        sitzende++;
        if (!unterSich(plan, o)) sitzfehler.push(`${p.name}: ${o.name} bei u ${(-o.z).toFixed(1)} sitzt ohne ihre Bank (nächste ${Math.min(...plan.items.filter((b) => KLEIN.has(b.name)).map((b) => Math.hypot(b.x - o.x, b.z - o.z))).toFixed(2)} m)`);
        const h = steckt(o, haeuser);
        if (h) sitzfehler.push(`${p.name}: ${o.name} bei u ${(-o.z).toFixed(1)} sitzt im Vorbau von ${h}`);
      }
    }
    for (const it of plan.items) {
      if (!KLEIN.has(it.name)) continue;
      const h = steckt(it, haeuser);
      if (aus) {
        if (h) vorher++;
        continue;
      }
      gezaehlt++;
      if (h && fehler.length < 30) fehler.push(`${p.name}: ${it.name} bei u ${(-it.z).toFixed(1)} steckt im Vorbau von ${h}`);
      else if (h) fehler.push('');
    }
  }
}
// Gegenprobe zu den Sitzenden: die Bank unter einer Sitzenden 0,5 m die Wand entlang gerückt, sie selbst nicht
{
  const p = places[0];
  const plan = townPlan(city, { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + townLen(p.pop), spotS: 5000 + Math.round(townLen(p.pop) * 0.6), frame: 7 });
  const o = plan.items.find((it) => city.info(it.name).sit && unterSich(plan, it));
  if (!o) sitzfehler.push('Gegenprobe: keine Sitzende auf einer Bank gefunden');
  else {
    unterSich(plan, o).z += 0.5;
    if (unterSich(plan, o)) sitzfehler.push('Gegenprobe: eine weggerückte Bank fällt nicht auf – die Prüfung greift nicht');
  }
}
if (sitzfehler.length) console.error(`✗ ${sitzfehler.length} Sitzende ohne Bank oder im Vorbau:\n  ` + sitzfehler.slice(0, 30).join('\n  '));
if (sitzende < 400) console.error(`✗ nur ${sitzende} Sitzende an Kleinkram gefunden – die Prüfung greift nicht`);
console.log(`Sitzende auf Kleinkram: ${sitzende}, ${sitzfehler.length} ohne ihre Bank oder im Vorbau`);
const echte = fehler.filter(Boolean);
if (fehler.length) console.error(`✗ ${fehler.length} Stück Kleinkram stecken im Vorbau eines Hauses:\n  ` + echte.join('\n  '));
// Gegenprobe: ohne Ausweichen findet die Prüfung die alten Fälle (sonst prüfte sie nichts)
if (vorher < 50) console.error(`✗ Gegenprobe: ohne Ausweichen nur ${vorher} Fälle gefunden – die Prüfung greift nicht`);
console.log(`Kleinkram am Gehweg: ${gezaehlt} Stück in ${places.length} Orten, ${fehler.length} im Vorbau (ohne Ausweichen: ${vorher})`);
process.exit(fehler.length || vorher < 50 || sitzfehler.length || sitzende < 400 ? 1 : 0);
