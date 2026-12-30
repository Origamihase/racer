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
const KLEIN = new Set(['bin', 'bench', 'postBox', 'postBoxLand', 'phoneBoxRed', 'hydrant', 'bikeStand', 'flowerTub', 'adColumn', 'phoneBox', 'parkingMeter', 'papphaufen']);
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
// Wer auf dem Gehweg steht oder geht, steht und geht nicht im Vorbau (Audit 11 R3-G1: Gehende liefen in 328 von
// 5.745 Wegen mehr als 10 cm tief durch Kübel und Pfosten vor dem Hotel und durch die Auslagen der Läden, ihr Hund an
// der Wandseite erst recht, und 28 Passanten standen darin). Die Gehenden auf ihrem ganzen Weg (a … b, alle 0,2 m, in
// beiden Richtungen: Der Hund trabt an der Leine rechts vorn, DOG_AT, und wechselt mit der Richtung die Seite), jede
// stehende Figur und jeder Hund an ihrem Platz. Gemessen wie der Kleinkram an den Dreiecken der Häuser, bis 1,75 m über
// dem Hausfuß (unter Markise und Vordach gehen sie hindurch). Gegenproben: Ohne das Ausweichen (opts.vorbau false)
// stehen wieder Passanten im Vorbau, und ein Gehender 1,2 m vor einem Hotel fällt auf.
// Seit dem 23.12.2026 kommen viele dazu (kit/stadtleben.js), mit derselben Prüfung: wer vor einem Schaufenster oder am
// Straßenrand steht oder sitzt, und die Runden, auf denen die anderen gehen (alle gut 0,8 m).
const { DOG_AT } = await import('../src/world/kit/layout.js');
const { lebenPlanen } = await import('../src/world/kit/stadtleben.js');
const { amStueck } = await import('../src/util.js');
const FIG_TOP = 1.75;
const figurFehler = [];
let figurVorher = 0;
let gehende = 0;
let stehende = 0;
let dazu = 0;
let runden = 0;
const amBoden = (x, z, w, d, ang, y, h) => ({ x, z, y, fp: { cx: x, cz: z, hw: w / 2, hd: d / 2, ang, h: Math.min(h, FIG_TOP - y) } });
/** Steckt ein Gehender (plan.walkers) oder sein Hund irgendwo auf seinem Weg im Vorbau? Liefert eine Zeile oder null. */
function wegFehler(w, haeuser) {
  const fi = city.info(w.kind + '_walk');
  const di = city.info('dog');
  for (let u = w.a; u <= w.b + 1e-6; u += 0.2) {
    for (const ry of [0, Math.PI]) {
      let h = steckt(amBoden(w.x, -u, fi.w, fi.d, ry, w.y, fi.h), haeuser);
      if (h) return `${w.kind} (geht x ${w.x.toFixed(2)}) bei u ${u.toFixed(1)} im Vorbau von ${h}`;
      if (!w.dogCol) continue;
      const dx = w.x + DOG_AT[0] * Math.cos(ry) + DOG_AT[2] * Math.sin(ry);
      const dz = -u - DOG_AT[0] * Math.sin(ry) + DOG_AT[2] * Math.cos(ry);
      h = steckt(amBoden(dx, dz, di.w, di.d, ry, w.y, di.h), haeuser);
      if (h) return `Hund von ${w.kind} (geht x ${w.x.toFixed(2)}) bei u ${u.toFixed(1)} im Vorbau von ${h}`;
    }
  }
  return null;
}
/** Dieselbe Prüfung für alle Figuren eines Plans; aus: Er weicht dem Vorbau nicht aus (Gegenprobe). */
function figuren(p, plan, haeuser, aus) {
  for (const o of plan.items) {
    const inf = city.info(o.name);
    if ((inf.kind !== 'person' && inf.kind !== 'animal') || inf.sit) continue;
    const h = steckt(amBoden(o.x, o.z, inf.w, inf.d, o.ry ?? 0, o.y, inf.h), haeuser);
    if (aus) {
      if (h) figurVorher++;
      continue;
    }
    stehende++;
    if (h) figurFehler.push(`${p.name}: ${o.name} bei u ${(-o.z).toFixed(1)} steht im Vorbau von ${h}`);
  }
  if (aus) return;
  for (const w of plan.walkers ?? []) {
    gehende++;
    const f = wegFehler(w, haeuser);
    if (f) figurFehler.push(`${p.name}: ${f}`);
  }
  const { leute } = amStueck(lebenPlanen(plan, city.info));
  for (const w of leute) {
    if (w.bahn || w.weg) continue;
    dazu++;
    const h = steckt(amBoden(w.x, -w.u, 0.46, 0.4, w.yaw, w.y, FIG_TOP), haeuser);
    if (h) figurFehler.push(`${p.name}: ${w.art} (${w.tut}) bei u ${w.u.toFixed(1)} im Vorbau von ${h}`);
  }
  for (const b of new Set(leute.filter((w) => w.bahn).map((w) => w.bahn))) {
    runden++;
    for (let i = 0; i < b.n; i += 4) {
      const [x, u] = [b.P[i * 2], b.P[i * 2 + 1]];
      const h = steckt(amBoden(x, -u, 0.46, 0.46, 0, 0.12, FIG_TOP), haeuser);
      if (!h) continue;
      figurFehler.push(`${p.name}: eine Runde führt bei x ${x.toFixed(1)}, u ${u.toFixed(1)} durch den Vorbau von ${h}`);
      break;
    }
  }
  // Gegenprobe zu den Gehenden: einer, der 1,2 m vor dem ersten Hotel vorbeigeht (Kübel und Pfosten des Vordachs)
  const ho = gehende && !figurFehler.gegen && haeuser.find((h) => h.name === 'hotel');
  if (ho) {
    figurFehler.gegen = true;
    const x = ho.x + Math.sin(ho.ry) * 1.2;
    if (!wegFehler({ kind: 'mann', x, y: plan.walkers[0]?.y ?? 0.12, a: -ho.z - 5, b: -ho.z + 5, dogCol: 0 }, haeuser)) figurFehler.push('Gegenprobe: ein Gehender 1,2 m vor dem Hotel fällt nicht auf – die Prüfung greift nicht');
  }
}
const fehler = [];
let gezaehlt = 0;
let vorher = 0;
for (const p of places) {
  const sec = { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + townLen(p.pop), spotS: 5000 + Math.round(townLen(p.pop) * 0.6), frame: 7 };
  for (const aus of [false, true]) {
    const plan = townPlan({ ...city, planTown: (pl, o) => city.planTown(pl, aus ? { ...o, vorbau: false } : o) }, sec);
    const haeuser = plan.items.filter((it) => HAUS.has(city.info(it.name).kind));
    figuren(p, plan, haeuser, aus);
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
if (!figurFehler.gegen) figurFehler.push('Gegenprobe: kein Hotel gefunden');
if (figurFehler.length) console.error(`✗ ${figurFehler.length} Figuren im Vorbau eines Hauses:\n  ` + figurFehler.slice(0, 30).join('\n  '));
const wenig = gehende < 4000 || stehende < 5000 || dazu < 10000 || runden < 4000;
if (wenig) console.error(`✗ nur ${gehende} Gehende und ${stehende} Stehende, dazu ${dazu} und ${runden} Runden gefunden – die Prüfung greift nicht`);
if (figurVorher < 5) console.error(`✗ Gegenprobe: ohne Ausweichen nur ${figurVorher} Stehende im Vorbau – die Prüfung greift nicht`);
console.log(`Figuren auf dem Gehweg: ${gehende} Gehende (ganzer Weg, mit Hund), ${stehende} Stehende und Hunde, dazu ${dazu} und ${runden} Runden, ${figurFehler.length} im Vorbau (Stehende ohne Ausweichen: ${figurVorher})`);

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
process.exit(fehler.length || vorher < 50 || sitzfehler.length || sitzende < 400 || figurFehler.length || wenig || figurVorher < 5 ? 1 : 0);
