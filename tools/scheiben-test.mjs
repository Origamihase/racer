// Prüfstand Fensterscheiben („Grafik weiter verbessern“, 22.12.2026, Teil 5): Glas spiegelt am Tag Himmel und Häuser.
//   node tools/scheiben-test.mjs
// Vorher waren die Fenster gemalte blaue Flächen, in jeder Straße gleich, egal von wo man schaut. Jetzt steht in ihnen der
// Himmel mit seinen Wolken und darunter die Häuserzeile gegenüber (world/kit/citycore.js, scheiben). Geprüft ohne
// Grafikkarte:
//  1. Welche Flächen spiegeln: in jedem Haus, nah und fern, jede Scheibe und sonst nichts, und die Scheiben jedes
//     stehenden Wagens (die spiegeln wie die im Verkehr).
//  2. Eine Scheibe, ein Spiegelbild: Was hinter demselben Glas liegt (Gardine, Rollo, Auslage), gehört zu ihr, und sie hängt
//     nah wie fern gleich im Rahmen.
//  3. Das Bild in der Scheibe, gerechnet mit dem Text des Shaders selbst.
//  4. Nachts: Fenster mit Licht leuchten wie vorher, und neben Rollo, Gardine und Laibung scheint kein Licht vorbei. Durch
//     den Stoff vor einer hellen Scheibe scheint es gedämpft und wärmer, vor einer dunklen gar nicht (Teil 22, 23.12.2026).
import { installDom } from './lib/fakedom.mjs';
import { bildVon, rechner } from './lib/glsl.mjs';

installDom();
const THREE = await import('three');
const { W, CLOUD, sunUniforms } = await import('../src/curve.js');
const { Bau, FENSTER_U, PAL, SCHEIBE, SCHEIN_U, cityCore, mix } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { CAR_TYPES } = await import('../src/models/autotypen.js');
const { TEIL, paletteLesen } = await import('../src/models/fernform.js');
const { wagenFlaechen } = await import('./lib/stehwagen.mjs');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};

// Der weiße Fleck im Bild der Schilder (dort haben glatte Flächen ihre Bildkoordinate) und die Zeilen darin, die Glas sind:
// so, wie der Shader sie liest
const kern = cityCore(W).glossy;
const shader = { uniforms: { ...sunUniforms }, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
kern.onBeforeCompile(shader, null);
const F = shader.fragmentShader;
const wer = /vec2 ckW = ([^;]+);\s*if \(([^{]+)\) \{/.exec(F);
ok(wer, 'das glänzende Material fragt nicht, was Glas ist');
const imFleck = rechner(`vec2 k() { return ${wer[1]}; }`, 'k');
const istGlas = rechner(`bool k( vec2 ckW ) { return ${wer[2]}; }`.replace('bool', 'float'), 'k');
const glas = (u, v) => istGlas({}, imFleck({ vMapUv: [u, v] }));
/** Bildkoordinate, die der Baukasten einer Scheibe mit der Nummer k gibt. */
const glasUV = (k) => { const b = new Bau(); b.G.rect(0, 0, 0, 1, 1, PAL.glass, { glas: k }); return [...b.G.uv.subarray(0, 2)]; };

/** Dreiecke des glänzenden Eimers: p Ecken, n Normale, uv je Ecke, c Farbe der ersten Ecke, a Fläche. */
function dreiecke(g) {
  const out = [];
  if (!g?.attributes?.uv) return out;
  const [P, U, C] = ['position', 'uv', 'color'].map((k) => g.attributes[k].array);
  for (let i = 0; i < P.length / 3; i += 3) {
    const p = [0, 1, 2].map((k) => [...P.subarray((i + k) * 3, (i + k) * 3 + 3)]);
    const [a, b] = [1, 2].map((k) => p[k].map((v, j) => v - p[0][j]));
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...n);
    if (l < 1e-9) continue;
    out.push({ p, n: n.map((v) => v / l), uv: [0, 1, 2].map((k) => [U[(i + k) * 2], U[(i + k) * 2 + 1]]), c: C.subarray(i * 3, i * 3 + 3), a: l / 2 });
  }
  return out;
}

/** Liegt der Punkt m im Dreieck e (beide [quer, hoch])? */
const innen = (e, m) => {
  const s = [0, 1, 2].map((i) => { const [a, b] = [e[i], e[(i + 1) % 3]]; return (b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0]); });
  return s.every((v) => v >= -1e-9) || s.every((v) => v <= 1e-9);
};

// --- 1. und 2. Der Stadtbaukasten ----------------------------------------------------------------------------------------
{
  const kits = createCityKit(W);
  const stumm = []; // leuchtet nachts als Fenster und spiegelt am Tag nicht
  const quer = []; // ein Schild, das in die Zeilen des Glases ragt
  const gemischt = []; // hinter einer Scheibe hängt etwas anders als sie
  const vorbei = []; // Licht neben Rollo oder Laibung
  const spalt = []; // ein schmaler Streifen Licht zwischen dem Rahmen und dem, was vor der Scheibe hängt
  const weg = []; // nah spiegelt das Haus, fern nicht (oder umgekehrt)
  const kippt = []; // dieselbe Scheibe hängt fern anders im Rahmen als nah: Beim Wechsel spränge ihr Bild
  let paare = 0;
  let fenster = 0;
  let haeuser = 0;
  for (const [art, kit] of [['Haus', kits.town], ['Straße', kits.street], ['Wahrzeichen', kits.landmarks]]) {
    for (const name of kit.list()) {
      const menge = [0, 0];
      const nah = new Map(); // Lage der Scheibe → ihre Nummern in der nahen Form
      for (const fern of [false, true]) {
        const wo = `${name}${fern ? ' fern' : ''}`;
        const D = dreiecke(kit.geo(name, fern)?.gloss);
        for (const d of D) {
          const [u, v] = d.uv[0];
          d.glas = d.uv.every(([a, b]) => a === u && b === v) && glas(u, v);
          d.licht = Math.abs(u - FENSTER_U) < 1e-4;
          if (d.glas) menge[+fern] += d.a;
          else if (d.uv.some(([a, b]) => glas(a, b))) quer.push(wo);
          // (Lampen leuchten warm, Fenster sind am Tag grau oder blau. Türme und Kirchen haben eigene Farben: fern im Dunst.
          // Der Laden an der Parklücke, platzladen.js, ist über dem Tresen offen: Dort leuchtet die Rückwand, keine Scheibe)
          if (d.licht && art !== 'Wahrzeichen' && !/^platz[A-Z]/.test(name) && !d.glas && d.c[0] < 1.2 * d.c[2]) stumm.push(wo);
        }
        if (art === 'Wahrzeichen') continue;
        // je Wandebene alle stehenden Dreiecke: t vor der Wand, s0 … s1 und y0 … y1 ihr Kasten, m ihre Mitte
        const waende = new Map();
        for (const d of D) {
          if (Math.abs(d.n[1]) > 1e-6) continue;
          const k = d.n.map((x) => Math.round(x * 100)).join();
          if (!waende.has(k)) waende.set(k, []);
          const q = [d.n[2], 0, -d.n[0]];
          const e = d.p.map((p) => [p[0] * q[0] + p[2] * q[2], p[1]]);
          const [s, y] = [0, 1].map((i) => e.map((p) => p[i]));
          waende.get(k).push({ d, e, t: d.p[0].reduce((x, p, i) => x + p * d.n[i], 0), s0: Math.min(...s), s1: Math.max(...s), y0: Math.min(...y), y1: Math.max(...y), m: [s, y].map((w) => (w[0] + w[1] + w[2]) / 3) });
        }
        for (const [k, E] of waende) {
          for (const b of E) {
            if (!b.d.glas) continue;
            fenster++;
            const lage = [k, ...[b.s0, b.s1, b.y0, b.y1, b.t].map((x, i) => Math.round(x * (i < 4 ? 20 : 4)))].join('|');
            if (!fern) nah.set(lage, (nah.get(lage) ?? new Set()).add(b.d.uv[0][1]));
            else if (nah.has(lage)) {
              paare++;
              if (!nah.get(lage).has(b.d.uv[0][1])) kippt.push(wo);
            }
            // Was knapp vor der Scheibe steht und selbst Glas ist (Gardine, Rollo, Auslage, Schatten der Laibung), hängt in
            // Wahrheit dahinter und gehört zu ihr. An den Häusern der hinteren Reihen steht dort nichts anderes
            for (const o of E) {
              if (o.t - b.t < 0.0005 || o.t - b.t > 0.01 || !(o.d.glas || name.startsWith('hinter'))) continue;
              if (!(o.d.glas && o.d.uv[0][1] === b.d.uv[0][1]) && innen(b.e, o.m)) gemischt.push(wo);
            }
          }
          // Licht am Rahmen vorbei: Deckt etwas eine helle Scheibe bis genau an ihren Rand, muss der Rahmen daneben
          // davor stehen. Sonst sieht man schräg von der Seite zwischen beiden hindurch auf die helle Scheibe
          for (const h of E) {
            if (!h.d.glas || !h.d.licht) continue;
            for (const [rand, ander] of [['s0', 's1'], ['s1', 's0']]) {
              for (const o of E) {
                if (o.t < h.t + 0.0005 || o.t > h.t + 0.012 || Math.abs(o[rand] - h[rand]) > 0.002 || Math.min(o.y1, h.y1) - Math.max(o.y0, h.y0) < 0.02) continue;
                // (ein Bogen besteht aus mehreren Dreiecken: Wo die helle Scheibe weitergeht, ist kein Rand)
                const rahmen = E.filter((r) => Math.abs(r[ander] - h[rand]) < 0.002 && Math.min(r.y1, o.y1) - Math.max(r.y0, o.y0) > 0.02);
                if (rahmen.length && !rahmen.some((r) => r.d.licht) && Math.max(...rahmen.map((r) => r.t)) < o.t) vorbei.push(wo);
              }
            }
          }
          // Und reicht etwas vor einer hellen Scheibe nur fast bis an ihren Rand, bleibt dort ein heller Strich, aus der
          // Ferne eine Reihe von Punkten (neben jeder Gardine 1 cm, 23.12.2026). Ab 3 cm ist es ein gewollter Streifen
          for (const h of E) {
            if (!h.d.glas || !h.d.licht) continue;
            const davor = E.filter((o) => o.t > h.t + 0.0005 && o.t < h.t + 0.05 && o.s1 > h.s0 && o.s0 < h.s1 && o.y1 > h.y0 && o.y0 < h.y1);
            for (const [a0, a1, b0, b1] of [['s0', 's1', 'y0', 'y1'], ['y0', 'y1', 's0', 's1']]) {
              for (const o of davor) {
                // (über einer Sprosse im Rundbogen bleibt ein Fleck von wenigen Zentimetern: kein Strich)
                if (Math.min(o[b1], h[b1]) - Math.max(o[b0], h[b0]) < 0.3) continue;
                for (const [lo, hi] of [[h[a0], o[a0]], [o[a1], h[a1]]]) {
                  if (hi - lo < 0.002 || hi - lo > 0.03) continue;
                  const zu = davor.some((r) => r !== o && r[a0] < lo + 0.002 && r[a1] > hi - 0.002 && Math.min(r[b1], o[b1]) - Math.max(r[b0], o[b0]) > 0.8 * (o[b1] - o[b0]));
                  if (!zu) spalt.push(wo);
                }
              }
            }
          }
        }
      }
      if (menge[0] + menge[1] > 1) {
        haeuser++;
        if (art !== 'Wahrzeichen' && menge[0] > 8 && Math.min(...menge) < 0.5 * Math.max(...menge)) weg.push(`${name} (${menge.map((v) => v.toFixed(0)).join(' und ')} m²)`);
      }
    }
  }
  const erste = (l) => `${new Set(l).size}: ${[...new Set(l)].slice(0, 5).join(', ')}`;
  ok(haeuser > 700 && fenster > 50000, `nur ${haeuser} Bausteine mit Glas und ${fenster} Glasflächen gefunden`);
  ok(!stumm.length, `Fenster, die nachts leuchten und am Tag nichts spiegeln, an ${erste(stumm)}`);
  ok(!quer.length, `ein Schild liest die Zeilen des Glases, an ${erste(quer)}`);
  ok(paare > 10000 && !kippt.length, `dieselbe Scheibe hängt fern anders im Rahmen als nah (${paare} verglichen), an ${erste(kippt)}`);
  ok(!gemischt.length, `Gardine, Rollo oder Auslage spiegeln anders als ihre Scheibe, an ${erste(gemischt)}`);
  ok(!vorbei.length, `neben Rollo oder Laibung scheint nachts Licht am Rahmen vorbei, an ${erste(vorbei)}`);
  ok(!spalt.length, `neben Gardine, Rollo oder Laibung bleibt nachts ein Strich Licht, an ${erste(spalt)}`);
  ok(!weg.length, `nah und fern spiegelt verschieden viel, an ${erste(weg)}`);
  // Stehende Wagen haben die Scheiben des Verkehrs: in jeder Form gleich viel Glas, glatt und mit einem Rest Metall
  for (const typ of [...Object.keys(CAR_TYPES), 'lkw']) {
    const m2 = ['nah', 'mitte', 'fern'].map((form) => wagenFlaechen(typ, form).filter((t) => t.teil === 'glas' || t.teil === 'glasHell').reduce((s, { p: [a, b, c] }) => s + new THREE.Triangle(...[a, b, c].map((q) => new THREE.Vector3(...q))).getArea(), 0));
    ok(Math.min(...m2) > 2.5 && Math.min(...m2) > 0.8 * m2[0], `${typ}: Der stehende Wagen hat ${m2.map((v) => v.toFixed(1)).join(', ')} m² Glas (nah, Mitte, fern)`);
  }
  for (const teil of ['glas', 'glasHell']) {
    const { r, m } = paletteLesen(0xc9372c, TEIL[teil], 'steht');
    ok(r < 0.15 && m > 0.25, `Die Scheiben stehender Wagen spiegeln nicht (${teil}: Rauheit ${r.toFixed(2)}, Metall ${m.toFixed(2)})`);
  }
}
{
  // Die Fenster selbst, mit jeder Füllung (Gardine, Rollo, dunkler Raum, Auslage): Alles, was in der Scheibe zu sehen ist,
  // gehört zu ihr. Nur die Sprossen stehen davor (mehr als 1 cm)
  const lose = [];
  const fuellungen = new Set();
  const stoff = { hell: 0, dunkel: 0, falsch: [] }; // Gardinen und Rollos vor einer hellen und vor einer dunklen Scheibe
  for (const lod of [0, 1]) {
    for (const o of [{}, { cross: 0 }, { flat: true }, { shop: true }, { flat: true, shop: true }]) {
      for (let i = 0; i < 40; i++) {
        const b = new Bau({ lod });
        b.win(i * 0.37, 1, 1.2, 1.6, o);
        fuellungen.add(b.fensterWahl(i * 0.37, 1));
        const D = dreiecke({ attributes: { position: { array: Float32Array.from(b.G.p) }, uv: { array: Float32Array.from(b.G.uv) }, color: { array: Float32Array.from(b.G.c) } } }).filter((d) => d.n[2] > 0.99);
        const scheibe = D.filter((d) => d.p[0][2] < 0.0155 && glas(...d.uv[0]));
        if (scheibe.reduce((s, d) => s + d.a, 0) < 1.9) lose.push('die Scheibe selbst');
        const hell = scheibe.some((d) => Math.abs(d.uv[0][0] - FENSTER_U) < 1e-4);
        // (Gardine und Rollo hängen 12 mm vor der Scheibe, tiefe-test, die Auslage im Laden ist ein Schattenriss)
        const hoch = (d) => Math.max(...d.p.map((p) => p[1])) - Math.min(...d.p.map((p) => p[1]));
        const tuch = D.filter((d) => Math.abs(d.p[0][2] - 0.024) < 1e-6 && hoch(d) > 0.05); // (ohne die Leiste unten am Rollo)
        if (tuch.length) stoff[hell && !o.shop ? 'hell' : 'dunkel']++;
        if (D.some((d) => (Math.abs(d.uv[0][0] - SCHEIN_U) < 1e-4) !== (hell && !o.shop && tuch.includes(d)))) stoff.falsch.push(`${JSON.stringify(o)} Füllung ${b.fensterWahl(i * 0.37, 1)}`);
        for (const d of D) {
          const m = [0, 1].map((k) => (d.p[0][k] + d.p[1][k] + d.p[2][k]) / 3);
          const davor = d.p[0][2] - scheibe[0].p[0][2];
          if (davor > 0.0005 && davor < 0.03 && scheibe.some((s) => innen(s.p, m)) && d.uv[0][1] !== scheibe[0].uv[0][1]) lose.push(`${JSON.stringify(o)} Füllung ${b.fensterWahl(i * 0.37, 1)}`);
        }
      }
    }
  }
  ok(fuellungen.size === 7 && !lose.length, `in der Scheibe steht etwas, das nicht spiegelt (${fuellungen.size} Füllungen): ${[...new Set(lose)].slice(0, 5).join(', ')}`);
  ok(stoff.hell > 10 && stoff.dunkel > 10 && !stoff.falsch.length, `Licht scheint nicht genau durch Gardinen und Rollos vor hellen Scheiben (${stoff.hell} helle, ${stoff.dunkel} dunkle): ${[...new Set(stoff.falsch)].slice(0, 5).join(', ')}`);
}
{
  // Welche Farbe Glas ist: die Palette und jede Mischung, in der sie überwiegt
  const b = new Bau();
  const zeile = (col, o) => {
    const von = b.G.uv.length;
    b.G.rect(0, 0, 0, 1, 1, col, o);
    return b.G.uv.slice(von, von + 2);
  };
  const G = [PAL.glass, PAL.glassDark, mix(PAL.glass, PAL.glassDark, 0.8), mix(PAL.glass, 0xffffff, 0.35), mix(PAL.ink, PAL.glassDark, 0.6), mix(mix(PAL.glass, 0xffffff, 0.3), PAL.ink, 0.4)];
  ok(G.every((c) => glas(...zeile(c))), 'Glas in einer Mischfarbe spiegelt nicht');
  const N = [PAL.frame, PAL.red, PAL.ink, PAL.stone, PAL.wall[0], mix(PAL.glass, PAL.chalk, 0.7), mix(PAL.frame, PAL.ink, 0.5)];
  ok(!N.some((c) => glas(...zeile(c))), 'Rahmen, Wände oder Steine spiegeln');
  ok(!glas(...zeile(PAL.glass, { glas: false })) && glas(...zeile(PAL.frame, { glas: 3 })), 'o.glas bestimmt nicht, was Glas ist');
}

// --- 3. Das Bild in der Scheibe ------------------------------------------------------------------------------------------
{
  const bild = rechner(F, 'cwScheibe');
  const wolken = bildVon(sunUniforms.uCloudTex.value);
  const DUNST = [0.725, 1.021, 1.796];
  const SONNE = [4.9, 4.2, 3.1];
  const dir = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  /** Die Scheibe einer Fassade rechts der Straße (x = 10, sie schaut nach −x) bei (y, z), gesehen vom Auge. */
  const an = (y, z, auge, o = {}) => {
    const ort = [10, y, z];
    const w = bild({ uCloudTex: o.wolken ?? wolken, fogColor: o.dunst ?? DUNST }, o.n ?? [-1, 0, 0], dir(auge.map((v, i) => v - ort[i])), dir(o.sonne ?? [-0.5, 0.7, 0.3]), ort, o.art ?? 4, o.licht ?? [0, 0, 0], o.sicht ?? [0, 0, 0], o.klar ?? 1, o.fern ?? 0, o.rund ?? 0);
    return { rgb: w.slice(0, 3), a: w[3] };
  };
  const hell = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  {
    // Was das Material dafür weiterreicht: die Nummer der Scheibe, das Wetter, die Entfernung, die Sonne unter der Wolke
    const ruf = /vec4 ckBild = (cwScheibe\([^;]*\));/.exec(F);
    ok(ruf, 'das Material rechnet kein Spiegelbild');
    const frage = rechner(`vec4 k() { return ${ruf[1]}; }`, 'k');
    // (die Wölbung steht vor der Verzweigung: Darin sind Ableitungen nicht verlässlich)
    const biegung = /float ckRund = ([^;]+);/.exec(F);
    ok(biegung && biegung.index < F.indexOf('if ( ckW.y'), 'die Wölbung des Glases wird nicht oder in der Verzweigung gemessen');
    const rund = rechner(`float k() { return ${biegung[1]}; }`, 'k');
    const mit = (o = {}) => frage({
      cwScheibe: (...a) => a, inverseTransformDirection: (x) => x, normal: [0, 0, 1], viewMatrix: null, vScheibe: [1, 2, 3], ckW: imFleck({ vMapUv: glasUV(o.glas ?? 0) }).map((x) => x + (o.schief ?? 0)), cwSunK: o.sonne ?? 1,
      directionalLights: [{ direction: [0, 1, 0], color: [4, 3, 2] }], directLight: { color: [1, 1, 1] }, uCloud: [0, 0, o.klar ?? CLOUD.strength, 0], vViewPosition: [0, 0, o.weit ?? 5], ckRund: rund({ vNormal: [0, 0, 1], fwidth: () => [o.rund ?? 0, 0, 0] }),
    });
    // (die Grafikkarte rechnet die Bildkoordinate nicht auf den letzten Rest genau)
    ok([0, 1, 2, 3, 4, 5, 6, 7].every((k) => [0, 0.2, -0.2].every((schief) => mit({ glas: k, schief })[4] === k)), 'die Scheiben im Shader haben andere Nummern als die im Haus');
    ok(Math.abs(mit()[7] - 1) < 0.001 && mit({ klar: 0 })[7] === 0, 'der Himmel in der Scheibe erfährt nicht, ob es bedeckt ist');
    ok(mit()[8] === 0 && mit({ weit: SCHEIBE.nah })[8] === 0 && mit({ weit: SCHEIBE.fern })[8] === 1, 'Einzelheiten im Spiegelbild laufen in der Ferne nicht aus');
    ok(mit()[9] === 0 && mit({ rund: 0.02 })[9] === 1, 'das Material merkt nicht, wo sich das Glas stark wölbt');
    ok(mit()[5][0] === 4 && mit({ sonne: 0.5 })[5][0] === 2, 'die Häuser im Spiegelbild stehen auch unter einer Wolke in voller Sonne');
  }
  const satt = (c) => 1 - Math.min(...c) / Math.max(...c);
  const AUGE = [2, 1.2, 0];
  // je flacher der Blick, desto mehr Spiegelbild; gerade davor sieht man ins Zimmer
  const gerade = an(1.2, 0, AUGE).a;
  const flach = [10, 30, 60].map((z) => an(1.2, -z, AUGE).a);
  ok(gerade < 0.25 && flach[0] > gerade && flach[1] > flach[0] && flach[2] > flach[1] && flach[2] < 1, `Glas spiegelt bei flachem Blick nicht stärker (${[gerade, ...flach].map((v) => v.toFixed(2))})`);
  // oben im Haus der Himmel, unten die Häuser gegenüber
  let [oben, unten] = [0, 0];
  const N = 60;
  for (let i = 0; i < N; i++) {
    const z = -8 - i * 0.7;
    const [o, u] = [an(10.5, z, AUGE).rgb, an(2.2, z, AUGE).rgb];
    oben += o[2] / N;
    unten += u[2] / N;
  }
  ok(oben > 2 * unten, `oben spiegelt sich nicht der Himmel und unten nicht die Häuserzeile (Blau ${oben.toFixed(2)} und ${unten.toFixed(2)})`);
  // Im Himmel ziehen Wolken, und unten steht ein Haus neben dem anderen: Auch wer zu jeder Scheibe gleich steht, sieht in
  // jeder etwas anderes (Schritt: ein Haus, so steht das Raster der Fenster gegenüber jedes Mal gleich)
  const reihe = (y) => Array.from({ length: 40 }, (_, i) => an(y, -12 - i * SCHEIBE.haus, [2, 1.2, -i * SCHEIBE.haus], { licht: SONNE, sonne: [0.5, 0.7, 0.3] }).rgb);
  const streu = (h) => { const m = h.reduce((s, v) => s + v, 0) / h.length; return Math.sqrt(h.reduce((s, v) => s + (v - m) ** 2, 0) / h.length) / m; };
  const [himmel, putz] = [streu(reihe(12).map(hell)), streu(reihe(2.2).map((c) => c[2] / c[0]))];
  ok(himmel > 0.1, `im Himmel der Scheiben ziehen keine Wolken (Streuung ${himmel.toFixed(3)})`);
  ok(putz > 0.1, `die Häuser gegenüber haben alle dieselbe Farbe (Streuung ${putz.toFixed(3)})`);
  // … und jede Scheibe hängt ein wenig anders im Rahmen
  const arten = [0, 1, 2, 3, 4, 5, 6, 7].map((art) => hell(an(8.6, -12, AUGE, { art, licht: SONNE, sonne: [0.5, 0.7, 0.3] }).rgb).toFixed(4));
  ok(new Set(arten).size === 8, `gleich gelegene Scheiben spiegeln alle dasselbe (${arten})`);
  // Beim Vorbeifahren zieht das Bild durch die Scheibe, ohne zu springen und ohne zu flimmern
  let [weit, sprung, flimmer] = [0, 0, 0];
  for (const [y, z] of [[2.2, -9], [2.2, -25], [5.3, -14], [8.4, -30], [10.5, -45], [10.5, -90]]) {
    const L = Array.from({ length: 120 }, (_, i) => {
      const r = an(y, z, [2, 1.2, -i * 0.05], { licht: SONNE, sonne: [0.5, 0.7, 0.3], fern: Math.min(1, Math.max(0, (-z - i * 0.05 - SCHEIBE.nah) / (SCHEIBE.fern - SCHEIBE.nah))) });
      return hell(r.rgb) * r.a;
    });
    weit = Math.max(weit, Math.max(...L) - Math.min(...L));
    for (let i = 1; i < L.length; i++) sprung = Math.max(sprung, Math.abs(L[i] - L[i - 1]));
    for (let i = 2; i < L.length; i++) if ((L[i] - L[i - 1]) * (L[i - 1] - L[i - 2]) < 0 && Math.min(Math.abs(L[i] - L[i - 1]), Math.abs(L[i - 1] - L[i - 2])) > 0.02) flimmer++;
  }
  ok(weit > 0.1, `das Spiegelbild steht still, während man vorbeifährt (${weit.toFixed(3)})`);
  ok(sprung < 0.12 && !flimmer, `das Spiegelbild springt beim Vorbeifahren (bis ${sprung.toFixed(3)} je 5 cm, ${flimmer} mal hin und her)`);
  // in der Ferne sind Scheiben wenige Bildpunkte groß: keine Einzelheiten mehr, aber oben noch heller als unten
  const fern = (y) => Array.from({ length: N }, (_, i) => hell(an(y, -150 - i * 1.3, AUGE, { fern: 1, licht: SONNE, sonne: [0.5, 0.7, 0.3] }).rgb));
  const spanne = (l) => (Math.max(...l) - Math.min(...l)) / Math.max(...l);
  ok(spanne(fern(10.5)) < 0.12 && spanne(fern(2.2)) < 0.12, `ferne Scheiben flimmern (Spanne ${spanne(fern(10.5)).toFixed(2)} und ${spanne(fern(2.2)).toFixed(2)})`);
  // Weit vorn in der Straße sieht man die Scheiben sehr flach, jede ein paar Bildpunkte breit: Fenster, die im Spiegelbild
  // hindurchhuschen, flackerten dort (60 km/h: 0,28 m je Bild). Nah ist das Bild groß genug, dass man es ziehen sieht
  const flackern = (D) => {
    let summe = 0;
    for (let k = 0; k < 24; k++) for (const y of [2.2, 5.3, 8.4]) {
      const L = Array.from({ length: 12 }, (_, i) => {
        const r = an(y, -D - k * 2.75, [2, 1.2, -i * 0.28 - k * 2.75], { art: k % 8, licht: SONNE, sonne: [0.5, 0.7, 0.3], fern: Math.min(1, Math.max(0, (D - i * 0.28 - SCHEIBE.nah) / (SCHEIBE.fern - SCHEIBE.nah))) });
        return hell(r.rgb) * r.a;
      });
      for (let i = 2; i < L.length; i++) summe += Math.abs(L[i] - 2 * L[i - 1] + L[i - 2]);
    }
    return summe;
  };
  const nahe = flackern(15);
  const weite = [50, 65, 80, 110].map((D) => flackern(D) / nahe);
  ok(weite.every((v) => v < 0.35), `kleine Scheiben weit vorn flackern im Vorbeifahren (${weite.map((v) => v.toFixed(2))} mal so stark wie nah)`);
  // Die Kanten im Spiegelbild (Dächer, Fenster) sind mindestens einen Bildpunkt weich, sonst stehen Treppen darin: MSAA
  // glättet nur die Ränder von Flächen (ein Bildpunkt: 0,0011 im Bogenmaß bei 1080 Zeilen)
  let treppe = 0;
  for (let i = 0; i < 400; i++) {
    const z = -3 - (i % 20) * 2.5;
    const auge = [2, 1.2 + Math.floor(i / 20) * 0.3, 0];
    const schritt = 0.0011 * Math.hypot(8, z);
    const y = 1 + ((i * 0.77) % 9);
    // (gemessen am Hellsten, das hinter der Kante kommt: 40 Bildpunkte weiter gerechnet als geprüft)
    const L = Array.from({ length: 100 }, (_, k) => hell(an(y + k * schritt, z, auge, { licht: SONNE, sonne: [i % 2 ? 0.5 : -0.5, 0.7, 0.3], wolken: () => [0, 0, 0, 1] }).rgb));
    const top = Math.max(...L);
    for (let k = 1; k < 60; k++) treppe = Math.max(treppe, Math.abs(L[k] - L[k - 1]) / top);
  }
  ok(treppe < 0.3, `die Kanten im Spiegelbild sind härter als ein Bildpunkt (bis ${(100 * treppe).toFixed(0)} % Unterschied)`);
  // unter Wolken ist der Himmel in der Scheibe grau wie draußen, nachts dunkel wie die Nacht
  const [klar, grau] = [1, 0].map((k) => an(10.5, -12, AUGE, { klar: k, wolken: () => [0, 0, 0, 1], dunst: [0.8, 0.85, 0.95] }).rgb);
  ok(satt(klar) > 0.6 && satt(grau) < 0.25, `der Himmel in der Scheibe folgt nicht dem Wetter (Sättigung ${satt(klar).toFixed(2)} und ${satt(grau).toFixed(2)})`);
  const NACHT = [0.01, 0.016, 0.034];
  ok([2.2, 5.3, 10.5].every((y) => Array.from({ length: N }, (_, i) => hell(an(y, -8 - i, AUGE, { dunst: NACHT }).rgb)).every((v) => v < 0.05)), 'nachts spiegeln die Fenster den hellen Tag');
  // gegenüber scheint die Sonne auf die Häuser, wenn diese Seite im Schatten liegt, sonst liegen sie selbst im Schatten
  const zeile = (sonne) => { let s = 0; for (let i = 0; i < N; i++) s += hell(an(2.2, -8 - i * 0.7, AUGE, { licht: SONNE, sonne }).rgb) / N; return s; };
  ok(zeile([0.7, 0.6, 0.2]) > 1.3 * zeile([-0.7, 0.6, 0.2]), 'die Häuser gegenüber sind im Spiegelbild falsch beleuchtet');
  // Sonnenblitz: nur wer genau im Spiegelbild der Sonne steht, nur aus besonntem Glas, nie aus dem Spiegelbild eines Hauses
  const blitz = (y, sonneY, sicht = [1, 1, 1]) => { const v = dir([-1, 0.25, 0.4]); const r = [v[0], sonneY, -v[2]]; const n = [-1, 0, 0]; const w = (s) => bild({ uCloudTex: () => [0, 0, 0, 1], fogColor: DUNST }, n, dir([v[0], -sonneY, v[2]]), dir(r), [10, y, -20], 4, [0, 0, 0], s, 1, 0, 0).slice(0, 3); return hell(w(sicht)) - hell(w([0, 0, 0])); };
  ok(blitz(12, 0.9) > 5 && blitz(2, 0.02) < 0.01 && blitz(12, 0.9, [0, 0, 0]) === 0, `die Sonne blitzt falsch im Glas (${blitz(12, 0.9).toFixed(2)}, hinter Häusern ${blitz(2, 0.02).toFixed(2)})`);
  // Schräge, gewölbte Scheiben (Glaskuppeln, bis zum 23.12.2026 auch die geparkten Autos): Himmel statt Häuser. In ihrer
  // Wölbung verlaufen die Wolken, harte Kanten darin sahen aus wie Scherben
  let haeuser = 0;
  for (let hoch = 0.65; hoch < 1.2; hoch += 0.05) {
    const n = [0, Math.sin(hoch), Math.cos(hoch)];
    for (let i = 0; i < 200; i++) {
      const [seite, auf] = [-1.4 + (i % 20) * 0.147, 0.02 + Math.floor(i / 20) * 0.1];
      const v = [Math.sin(seite) * Math.cos(auf), Math.sin(auf), Math.cos(seite) * Math.cos(auf)];
      const w = (licht) => hell(bild({ uCloudTex: wolken, fogColor: DUNST }, n, v, [0, 0, -1], [10, 1.2, -i], 4, licht, [0, 0, 0], 1, 0, 0));
      if (w(SONNE) !== w([0, 0, 0])) haeuser++;
    }
  }
  let kante = 0;
  for (let auto = 0; auto < 30; auto++) {
    let vor = null;
    for (let i = 0; i <= 100; i++) {
      const t = 0.7 + i * 0.0035;
      const h = hell(an(1.2, -auto * 13, [10 + 4 * Math.sin(auto), 2.2, 5 - auto * 13], { n: [0, Math.sin(t), Math.cos(t)] }).rgb);
      if (vor) kante = Math.max(kante, Math.abs(h - vor) / vor);
      vor = h;
    }
  }
  ok(!haeuser, `in schrägen Scheiben spiegeln sich Häuser statt Himmel (${haeuser} Blicke)`);
  // In engen Rundungen dreht sich das Glas auf wenigen Bildpunkten von der Seite nach vorn: Die ganze Häuserzeile schrumpft
  // dort zusammen, und ihre Fenster standen als Streifen und Karos darin
  const streifen = (rund) => {
    let hin = 0;
    for (let auto = 0; auto < 30; auto++) {
      const L = Array.from({ length: 40 }, (_, i) => {
        const t = i / 39;
        const n = dir([-1 + t, 0.3 + 0.3 * t, 0.8 * t]);
        return hell(an(1.2, -auto * 13, [4, 1.2 + (auto % 4), 6 - auto * 13], { n, rund, wolken: () => [0, 0, 0, 1] }).rgb);
      });
      for (let i = 2; i < L.length; i++) {
        const [a, b] = [L[i] - L[i - 1], L[i - 1] - L[i - 2]];
        if (a * b < 0 && Math.min(Math.abs(a), Math.abs(b)) > 0.05 * L[i - 1]) hin++;
      }
    }
    return hin;
  };
  ok(!streifen(1), `in engen Rundungen stehen Streifen (${streifen(1)})`);
  ok(kante < 0.2, `in der gewölbten Scheibe stehen harte Kanten (bis ${(100 * kante).toFixed(0)} % Unterschied auf 0,2 Grad)`);
}

// --- 4. Nachts -----------------------------------------------------------------------------------------------------------
{
  // Das Licht im Fenster kommt zum Spiegelbild dazu, das Zimmer dahinter tritt zurück
  const ende = /outgoingLight = ([^;]*ckBild[^;]*);/.exec(F);
  ok(ende, 'das Spiegelbild kommt nicht ins Bild');
  const misch = rechner(`vec3 k( vec4 ckBild ) { return ${ende[1]}; }`, 'k');
  const licht = [0.6, 0.3, 0.1];
  const aus = (e, a) => misch({ totalDiffuse: [0.1, 0.1, 0.1], totalEmissiveRadiance: e }, [0.01, 0.01, 0.02, a]);
  ok([0.2, 0.6, 1].every((a) => aus(licht, a).every((v, i) => Math.abs(v - aus([0, 0, 0], a)[i] - licht[i]) < 1e-9)), 'das Spiegelbild dämpft das Licht im Fenster');
  ok(F.indexOf('#include <emissivemap_fragment>') < F.indexOf('vec4 ckBild') && F.indexOf('vec4 ckBild') < F.indexOf('#include <opaque_fragment>'), 'das Spiegelbild steht an der falschen Stelle im Shader');
  const lampe = /uLampe > 0\.0 && ([^{]*)\) \{\s*vec3 ckLicht = ([^;]+);\s*totalEmissiveRadiance \+= ([^;]+);/.exec(F);
  ok(lampe, 'das Licht im Fenster kommt nicht ins Bild');
  const schein = rechner(`vec3 k( vec4 diffuseColor ) { vec3 ckLicht = ${lampe[2]}; if ( ${lampe[1]} ) { return ${lampe[3]}; } return vec3( 0.0 ); }`, 'k');
  const an = (e) => schein({ uLampe: 1, ...e }, [0.3, 0.3, 0.3, 1])[0] > 0;
  const b = new Bau();
  const flaeche = (o, col = PAL.glass) => { const von = b.G.uv.length; b.G.rect(0, 0, 0, 1, 1, col, o); return b.G.uv.slice(von, von + 2); };
  ok([0, 1, 2, 3, 4, 5, 6, 7].every((k) => an({ vMapUv: flaeche({ licht: true, glas: k }) }) && !an({ vMapUv: flaeche({ glas: k }) })) && an({ vMapUv: flaeche({ licht: true }, PAL.lamp ?? 0xffe0a0) }) && !an({ vMapUv: flaeche({}, PAL.frame) }), 'nicht jede Scheibe mit Licht leuchtet nachts, oder eine ohne tut es');
  // Stoff davor: ein Viertel bis gut ein Drittel des Lichts, und rötlicher als das der blanken Scheibe
  for (const k of [0, 3, 7]) {
    const [scheibe, tuch] = [{ licht: true }, { schein: true }].map((o) => schein({ uLampe: 1, vMapUv: flaeche({ ...o, glas: k }) }, [0.7, 0.7, 0.7, 1]));
    ok(tuch[0] > 0.25 * scheibe[0] && tuch[0] < 0.45 * scheibe[0] && tuch[1] / tuch[0] < scheibe[1] / scheibe[0] && tuch[2] / tuch[0] < scheibe[2] / scheibe[0], `Stoff vor Licht: ${tuch.map((v) => v.toFixed(2))} gegen ${scheibe.map((v) => v.toFixed(2))} der blanken Scheibe`);
  }
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
