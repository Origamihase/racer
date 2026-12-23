// Prüfstand Sperrflächen der Autobahn („Grafik weiter verbessern“, Teil 21, 23.12.2026) ohne Grafik:
// node tools/sperrflaechen-test.mjs
//
// Die weiße Schraffur an jeder Ausfahrt und am Ende einer Autobahn hatte vorn gezackte Kanten: Der Shader rechnete mit den
// Metern der ganzen Fahrt, und die kennt die Grafikkarte hinter 100 km nur noch auf 8 mm genau. Weiter weg wurden aus den
// geraden Streifen große Bögen, die beim Fahren flimmerten. Darunter lagen noch die alten Leitlinien, und der Staub am Rand
// der Autobahn zog als Strich schräg über jede Rampe. Gerechnet wird mit den Shadern selbst (tools/lib/glsl.mjs) und mit
// den Sperrflächen einer echten Fahrt (tools/lib/xxlwelt.mjs):
//  1. Vorn sind die Streifen scharf und ihre Kanten gerade, auch hinter 100 km.
//  2. Jeder Bildpunkt zeigt den Weißanteil seiner Fläche. Wo ein Streifen schmaler wird als ein Bildpunkt, bleibt ein
//     ruhiger Ton: keine Bögen.
//  3. Jede Markierung der Welt zählt ihre Meter ab einer Stelle in der Nähe. Die Schraffur liegt in einem Stück und reicht
//     links und rechts bis unter die Randlinien.
//  4. Unter der Sperrfläche am Ende der Autobahn fehlen die Leitlinien, überall sonst liegen sie. Über keine Rampe zieht
//     der Staub am Rand der Autobahn.
import { rechner } from './lib/glsl.mjs';
import { makeWorld, THREE } from './lib/xxlwelt.mjs';

const { J, R } = await import('../src/game/trip.js');
const { ROAD } = await import('../src/textures.js');
const { closeLine } = await import('../src/world/xxl/junction.js');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 30) console.error('  FEHLER: ' + msg);
  }
};
const shader = (m) => {
  const lib = THREE.ShaderLib.standard;
  const sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
  m.onBeforeCompile(sh, null);
  return sh.fragmentShader;
};

// --- Eine Fahrt bis hinter das Ende einer Autobahn und auf die nächste: je Art das letzte Stück --------------------------------
const welt = makeWorld({ traffic: false, gegen: false });
welt.start();
const T = welt.xxl.trip;
const knoten = {}; // exit (gewöhnliche Ausfahrt), forced (Ausfahrt am Ende der Autobahn), end (Ende), merge (Einfädelung)
const weit = { name: '', m: 0 };
{
  const gesehen = new Set();
  // Die Rampe ist in dem Rahmen gezeichnet, in dem sie hinter ihrem Bogen gerade läuft; so weit liegt der quer neben dem
  // der Autobahn
  const versatz = (u) => R(J.cap) + J.cap * J.kappa * (u - J.cap);
  /** Randlinie der Rampe auf der Seite der Sperrfläche: s → [linke, rechte Kante] im Rahmen der Autobahn. */
  const randlinie = (link, art) => {
    const p = [...welt.xxl.pieces.values()].filter((q) => (art === 'merge' ? q.sec.s1 : q.sec.s0) === link.s && q.path.sections.includes(q.sec));
    const zeilen = [];
    for (const q of p) {
      q.group.traverse((o) => {
        const A = o.geometry?.attributes;
        if (!A?.aMark) return;
        const reihen = new Map();
        for (let i = 0; i < A.position.count; i++) {
          const s = -(A.position.getZ(i) + q.group.position.z);
          const k = Math.round(s * 100);
          if (!reihen.has(k)) reihen.set(k, []);
          reihen.get(k).push([A.position.getX(i), A.aMark.getZ(i), s]);
        }
        for (const r of reihen.values()) {
          if (r.length < 4) continue; // (die äußeren Linien laufen durch, dazwischen kann eine gestrichelte liegen)
          r.sort((a, b) => a[0] - b[0]);
          const mitte = (r[0][0] + r[1][0]) / 2;
          const u = art === 'merge' ? link.s - r[0][2] : r[0][2] - link.s;
          zeilen.push([r[0][2], mitte - r[0][1] + versatz(u), mitte + r[0][1] + versatz(u)]);
        }
      });
    }
    zeilen.sort((a, b) => a[0] - b[0]);
    return (s) => {
      const i = zeilen.findIndex((z) => z[0] >= s - 1e-3);
      if (i < 0) return null;
      const b = zeilen[i];
      const a = zeilen[Math.max(0, i - 1)];
      const t = b[0] > a[0] ? Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))) : 1;
      return [1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
    };
  };
  for (let i = 0; i < 200 && !(knoten.end && knoten.merge); i++) {
    welt.xxl.advance(welt.p, 1300, 20);
    welt.scene.traverse((o) => {
      const A = o.geometry?.attributes?.aMark;
      if (!A || gesehen.has(o.geometry)) return;
      gesehen.add(o.geometry);
      for (let k = 0; k < A.count; k++) if (Math.abs(A.getX(k)) > weit.m) Object.assign(weit, { m: Math.abs(A.getX(k)), name: o.parent?.name });
    });
    for (const it of welt.xxl.junctions.items.values()) {
      const art = it.type === 'exit' && it.link && [...welt.xxl.junctions.items.values()].some((e) => e.type === 'end' && Math.abs(e.group.position.z + it.link.s + J.endCap) < 1) ? 'forced' : it.type;
      if (art === 'begin' || knoten[art]?.it === it) continue;
      const zeilen = [];
      const linie = [];
      it.group.traverse((o) => {
        const A = o.geometry?.attributes;
        if (!A?.aMark) return;
        for (let k = 0; k < A.position.count; k++) {
          const z = A.position.getZ(k);
          (A.aMark.getW(k) > 0.5 ? zeilen : linie).push({ x: A.position.getX(k), z, s: -(z + it.group.position.z), laengs: A.aMark.getX(k), quer: A.aMark.getY(k), hw: A.aMark.getZ(k), p: A.aMark2.getX(k), b: A.aMark2.getY(k), y: A.position.getY(k) });
        }
      });
      const kante = art === 'end' ? (s) => {
        const r = linie.filter((v) => Math.abs(v.s - s) < 0.01 && Math.abs(v.hw - 0.12) < 1e-4).sort((a, b) => a.x - b.x);
        if (r.length < 2) return null;
        const m = (r[0].x + r[1].x) / 2;
        return [m - 0.12, m + 0.12];
      } : randlinie(it.link, art);
      knoten[art] = { it, zeilen, kante };
    }
  }
}
for (const art of ['exit', 'forced', 'end', 'merge']) ok(knoten[art]?.zeilen.length > 20, `Auf der Fahrt fehlt eine Sperrfläche: ${art}`);
console.log(`Fahrt bis ${Math.round(T.s / 1000)} km: ${Object.entries(knoten).map(([k, v]) => `${k} ${v.zeilen.length / 2} Zeilen bei ${Math.round(v.zeilen[0]?.s / 100) / 10} km`).join(', ')}`);
if (fails) process.exit(1);

// --- Der Teil des Shaders, der eine Markierung rechnet ------------------------------------------------------------------------
const markText = shader(welt.xxl.mats.mark);
const marke = (() => {
  const von = markText.indexOf('float mk;');
  const bis = markText.indexOf('diffuseColor.a *= mk;');
  ok(von > 0 && bis > von, 'Der Shader der Markierungen hat die Stelle nicht mehr, an der er sie rechnet');
  const block = markText.slice(von, bis);
  const imZweig = [...block.matchAll(/fwidth\(/g)].some(({ index }) => {
    const davor = block.slice(0, index);
    return davor.split('{').length - davor.split('}').length > 1 || /\bif \([^;{}]*$/.test(davor);
  });
  ok(!imZweig, 'Der Shader fragt fwidth in einer Verzweigung, dort ist die Antwort auf manchen Grafikkarten falsch');
  const f = rechner(`float marke() {\n${block}\nreturn mk;\n}`, 'marke');
  const helfer = Object.fromEntries(f.braucht.filter((n) => new RegExp(`\\bfloat ${n}\\s*\\(`).test(markText)).map((n) => [n, rechner(markText, n)]));
  for (const [n, h] of Object.entries(helfer)) helfer[n] = (...a) => h(helfer, ...a);
  /** Bildpunkt mit seinen beiden Nachbarn: fwidth gibt es nur aus den Unterschieden zu ihnen. */
  return (mitte, rechts, unten) => {
    const lauf = (v, fwidth) => f({ ...helfer, vMark: v.slice(0, 4), vMark2: v.slice(4), fwidth });
    const merke = (v) => {
      const l = [];
      lauf(v, (x) => (l.push(x), 1));
      return l;
    };
    const a = merke(rechts);
    const b = merke(unten);
    let k = 0;
    return lauf(mitte, (x) => Math.abs(a[k] - x) + Math.abs(b[k++] - x));
  };
})();
/**
 * Was die Grafikkarte an der Stelle (x, s) der Sperrfläche in den Varyings hat (float32, zwischen den Zeilen gemischt), oder
 * null daneben. Eine Zeile sind zwei Ecken, links und rechts.
 */
const F = Math.fround;
function flaeche({ zeilen }) {
  const Z = [];
  for (let i = 0; i < zeilen.length; i += 2) Z.push([zeilen[i], zeilen[i + 1]]);
  Z.sort((a, b) => a[0].s - b[0].s);
  return (x, s) => {
    const i = Z.findIndex((z) => z[0].s >= s);
    if (i < 1) return null;
    const [a, b] = [Z[i - 1], Z[i]];
    const t = (s - a[0].s) / (b[0].s - a[0].s);
    const mix = (p, q, w) => F(F(p * (1 - w)) + F(q * w));
    const [xl, xr] = [0, 1].map((k) => a[k].x + (b[k].x - a[k].x) * t);
    const w = (x - xl) / (xr - xl);
    if (w < 0 || w > 1) return null;
    const wert = (was) => mix(mix(a[0][was], b[0][was], t), mix(a[1][was], b[1][was], t), w);
    return [wert('laengs'), wert('quer'), 0, 1, a[0].p, a[0].b];
  };
}
/** Kamera ueber der Sperrfläche: Bildpunkt (u rechts der Mitte, v unter dem Horizont) → Stelle auf der Straße. */
const FOKUS = 935; // Bildpunkte bei 1080 Zeilen und 60 Grad
const kamera = (hoch, x0, s0) => (u, v) => {
  const z = (FOKUS * hoch) / v;
  return [x0 + (u * z) / FOKUS, s0 + z, z];
};

// --- 1. Gerade Kanten in der Nähe ---------------------------------------------------------------------------------------------
for (const art of ['end', 'exit', 'merge']) {
  const da = flaeche(knoten[art]);
  const s = knoten[art].zeilen.map((z) => z.s);
  const [von, bis] = [Math.min(...s), Math.max(...s)];
  // so weit in die Fläche hinein, dass sie vorn breit ist (an der Einfädelung liegt die Spitze hinten)
  const start = art === 'end' ? von + (bis - von) * 0.7 : art === 'merge' ? von - 6 : bis - 26;
  const x0 = art === 'end' ? -1 : 9.5;
  for (const hoch of [3.3, 1.25]) {
    const bild = kamera(hoch, x0, start);
    let schlimm = 0;
    let kanten = 0;
    let voll = 0;
    let leer = 0;
    const punkte = []; // Stellen im Bild, an denen ein Streifen anfängt oder endet
    for (let v = Math.round((FOKUS * hoch) / 13); v < Math.min(520, (FOKUS * hoch) / 6); v += 2) {
      let vor = null;
      for (let u = -640; u < 640; u++) {
        const [a, b, c] = [bild(u, v), bild(u + 1, v), bild(u, v + 1)].map(([x, y]) => da(x, y));
        const m = a && b && c ? marke(a, b, c) : null;
        if (m !== null) (m > 0.98 ? voll++ : m < 0.02 && leer++);
        if (vor !== null && m !== null && (vor - 0.5) * (m - 0.5) < 0) {
          const un = u - 1 + (0.5 - vor) / (m - vor);
          // (auf der Straße ist jede Kante eine Linie x + s = fest)
          const [x, y] = bild(un, v);
          punkte.push([v, un, x + y]);
        }
        vor = m;
      }
    }
    // je Kante eine Gerade durch ihre Punkte: So weit liegen sie höchstens daneben
    punkte.sort((a, b) => a[2] - b[2]);
    const spuren = [];
    for (const p of punkte) (spuren.length && p[2] - spuren.at(-1).at(-1)[2] < 0.15 ? spuren.at(-1).push(p) : spuren.push([p]));
    for (const p of spuren) {
      if (p.length < 8) continue;
      kanten++;
      const n = p.length;
      const [mv, mu] = [0, 1].map((k) => p.reduce((a, q) => a + q[k], 0) / n);
      const m = p.reduce((a, [v, u]) => a + (v - mv) * (u - mu), 0) / p.reduce((a, [v]) => a + (v - mv) ** 2, 0);
      schlimm = Math.max(schlimm, ...p.map(([v, u]) => Math.abs(u - mu - m * (v - mv))));
    }
    ok(kanten >= 2, `${art}, Kamera ${hoch} m: nur ${kanten} Streifenkanten im Bild`);
    ok(schlimm < 0.35, `${art}, Kamera ${hoch} m: Streifenkanten weichen bis ${schlimm.toFixed(2)} Bildpunkte von der Geraden ab (gezackt)`);
    ok(voll > 1000 && leer > 2 * voll * 0.9, `${art}, Kamera ${hoch} m: ${voll} weiße und ${leer} freie Bildpunkte, vorn soll die Schraffur scharf sein`);
  }
}

// --- 2. Der Weißanteil auf der Fläche des Bildpunkts, keine Bögen ------------------------------------------------------------
{
  const P = 2.4;
  const weiss = 0.5 / (P * Math.SQRT1_2);
  const v = (x, s) => [F(s), F(x), 0, 1, P, 0.5];
  for (const hoch of [3.3, 1.25]) {
    const bild = kamera(hoch, 0, 0);
    // die Streifen selbst, so scharf wie möglich: aus dem Shader, wenn der Bildpunkt winzig ist
    const scharf = (x, s) => marke(v(x, s), v(x + 1e-5, s), v(x, s + 1e-5)) > 0.5;
    const tab = Array.from({ length: 2400 }, (_, i) => (scharf(0, i / 1000) ? 1 : 0));
    const anteil = tab.reduce((a, b) => a + b, 0) / tab.length;
    ok(Math.abs(anteil - weiss) < 0.005, `Weißanteil der Schraffur ${anteil.toFixed(3)} statt ${weiss.toFixed(3)} (Streifen 0,5 m breit, alle 2,4 m)`);
    let nah = 0;
    let fern = 0;
    let schlimm = 0;
    let bogen = 0;
    let n = 0;
    let nf = 0;
    for (let y = 9; y < 520; y += y < 60 ? 1 : 5) {
      const reihe = [];
      for (let u = -455; u <= 455; u += 13) {
        const e = [bild(u, y), bild(u + 1, y), bild(u, y + 1)];
        const m = marke(...e.map(([x, s]) => v(x, s)));
        const breit = (Math.abs(e[1][0] - e[0][0]) + Math.abs(e[1][1] - e[0][1]) + Math.abs(e[2][0] + e[2][1] - e[0][0] - e[0][1])) / P;
        // Mittel über den Bildpunkt, 12 × 12 Stellen
        let soll = 0;
        for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
          const [x, s] = bild(u + (i - 5.5) / 12, y + (j - 5.5) / 12);
          soll += tab[Math.floor((((x + s) % P) + P) % P * 1000) % 2400];
        }
        soll /= 144;
        if (breit < 0.35) {
          nah += (m - soll) ** 2;
          schlimm = Math.max(schlimm, Math.abs(m - soll));
          n++;
        } else if (breit > 0.7) {
          fern += Math.abs(m - weiss);
          nf++;
          reihe.push(m);
        }
      }
      if (reihe.length) bogen = Math.max(bogen, Math.max(...reihe) - Math.min(...reihe));
    }
    ok(n > 1000 && Math.sqrt(nah / n) < 0.06 && schlimm < 0.3, `Kamera ${hoch} m: Bildpunkte weichen im Mittel ${Math.sqrt(nah / n).toFixed(3)}, höchstens ${schlimm.toFixed(2)} vom Weiß auf ihrer Fläche ab`);
    ok(nf > 200 && fern / nf < 0.01 && bogen < 0.03, `Kamera ${hoch} m: In der Ferne schwankt die Schraffur um ${bogen.toFixed(2)} statt eines ruhigen Tons (Bögen, die flimmern)`);
  }
  // auf dem Weg dorthin wird das Muster nur schwächer
  let vor = 1;
  for (let w = 0.02; w < 1.6; w += 0.02) {
    let [a, b] = [1, 0];
    for (let i = 0; i < 48; i++) {
      const s = (i / 48) * P;
      const m = marke(v(0, s), v(0, s), v(0, s + w * P));
      a = Math.min(a, m);
      b = Math.max(b, m);
    }
    ok(b - a < vor + 0.02, `Bildpunkt ${w.toFixed(2)} Streifen breit: Die Schraffur wird wieder kräftiger (${(b - a).toFixed(2)} nach ${vor.toFixed(2)})`);
    vor = b - a;
  }
}

// --- 3. Jede Markierung zählt ab einer nahen Stelle, die Schraffur reicht bis unter die Linien --------------------------------
{
  // 4096 m: float32 geht dort in Schritten von einem halben Millimeter
  ok(weit.m > 100 && weit.m < 4096, `${weit.name}: Eine Markierung zählt ihre Meter bis ${Math.round(weit.m)}, das ist für die Grafikkarte zu ungenau (gezackte Enden)`);
  const RAND = [7.5, 7.8]; // Randlinie der Autobahn (textures.js), am Ende der Autobahn die linke
  for (const [art, { zeilen, kante }] of Object.entries(knoten)) {
    const fest = zeilen.map((v) => v.laengs + v.z);
    ok(Math.max(...fest) - Math.min(...fest) < 1e-3, `${art}: Die Streifen brechen zwischen zwei Zeilen (${(Math.max(...fest) - Math.min(...fest)).toFixed(3)} m)`);
    ok(zeilen.every((v) => Math.abs(v.quer - v.x) < 1e-4), `${art}: Die Schraffur zählt quer nicht in Metern`);
    let links = 0;
    let rechts = 0;
    let ohne = 0;
    for (let i = 0; i < zeilen.length; i += 2) {
      const [l, r] = [zeilen[i], zeilen[i + 1]];
      const [a, b] = art === 'end' ? [-RAND[1], -RAND[0]] : RAND;
      if (l.x < a || l.x > b - 0.01) links++;
      const k = kante(l.s);
      if (!k) ohne++;
      else if (r.x < k[0] + 0.01 || r.x > k[1]) rechts++;
    }
    ok(!links, `${art}: ${links} Zeilen der Schraffur enden links nicht unter der Randlinie`);
    ok(!rechts, `${art}: ${rechts} Zeilen der Schraffur enden rechts nicht unter der Linie (Spalt oder Zacken)`);
    ok(ohne < zeilen.length / 20, `${art}: Zu ${ohne} von ${zeilen.length / 2} Zeilen fehlt die Linie rechts`);
  }
}

// --- 4. Was die Fahrbahn unter der Sperrfläche und an der Rampe zeigt ---------------------------------------------------------
{
  const text = shader(welt.road.roadMat);
  ok(/xxlUv\.x -= xxlNeben\(/.test(text), 'Die Fahrbahn holt den Asphalt nicht mehr von daneben');
  const U = { uXxlG: Array(4).fill([-2, -3, -2, -3]) };
  for (const n of ['xxlGapU', 'xxlR', 'xxlSperre', 'xxlNeben']) {
    const f = rechner(text, n);
    U[n] = (...a) => f(U, ...a);
  }
  const neben = (x, m, ende = 1e6, w0 = -1e6, w1 = -1e6) => {
    U.vXxlX = x;
    U.vXxlD = m;
    U.uXxlClip = [-1e6, ende];
    return U.xxlNeben(w0, w1);
  };
  // die Linie der Leitbaken im Shader und im Spiel
  const fs = 121_440;
  const s1 = fs + J.endCap;
  let linie = 0;
  for (let s = fs - 600; s < s1; s += 0.7) linie = Math.max(linie, Math.abs(U.xxlSperre(s1 - s) - closeLine(fs, s)));
  ok(linie < 0.001, `Sperrfläche am Ende der Autobahn: Shader und Leitbaken weichen um ${linie.toFixed(2)} m ab`);
  // die Leitlinien (textures.js: zwischen den Fahrstreifen, 15 cm breit): links der Linie weg, rechts davon und davor da
  const strich = [1, 2, 3].map((l) => ROAD.laneCenter(l) - ROAD.laneWidth / 2);
  let da = 0;
  let weg = 0;
  let falsch = 0;
  for (let s = fs - 900; s < s1; s += 3) {
    const xc = closeLine(fs, s);
    for (const x of strich) for (const dx of [-0.09, -0.04, 0, 0.04, 0.09]) {
      const n = neben(x + dx, 50, 50 + s1 - s);
      if (x + dx < xc - 0.2) {
        weg++;
        if (!n) falsch++;
      } else if (x + dx > xc) {
        da++;
        if (n) falsch++;
      }
    }
  }
  ok(weg > 500 && da > 500 && !falsch, `Leitlinien am Ende der Autobahn: ${falsch} von ${weg + da} Stellen falsch (unter der Sperrfläche fehlen sie, daneben liegen sie)`);
  let sonst = 0;
  for (let x = ROAD.left; x <= ROAD.right; x += 0.01) if (neben(x, 50)) sonst++;
  ok(!sonst, `Auf der offenen Strecke fehlen Markierungen (${sonst} Stellen quer)`);
  // Staub und Randlinie der Autobahn ziehen nicht über die Rampe: links ihrer rechten Randlinie liegt überall reiner Belag
  const STRICHE = [...strich.map((x) => [x - 0.1, x + 0.1]), [-7.8, -7.5], [7.5, 7.8], [10.15, 10.35], [ROAD.left, ROAD.left + 0.8], [ROAD.right - 0.7, ROAD.right]];
  let staub = 0;
  let stellen = 0;
  for (const wo of [0, 1]) for (let w = 0; w < J.gore; w += 0.5) for (let x = 7.9; x < ROAD.right; x += 0.02) {
    if (x > 9.6 + R(w)) continue; // (daneben liegt noch der Rand der Rampe: Dort darf der Staub bleiben)
    stellen++;
    const x1 = x - neben(x, 50, 1e6, wo ? -1e6 : w, wo ? w : -1e6);
    if (STRICHE.some(([a, b]) => x1 > a && x1 < b)) staub++;
  }
  ok(stellen > 5000 && !staub, `Rampe: An ${staub} von ${stellen} Stellen liegt noch der Rand der Autobahn auf der Fahrbahn`);
  // und wo Asphalt von daneben kommt, liegt dort keiner der Striche
  let treffer = 0;
  for (let x = ROAD.left; x <= ROAD.right; x += 0.01) for (const [w0, ende] of [[-9, 1e6], [30, 1e6], [-1e6, 60], [-1e6, 200]]) {
    const n = neben(x, 50, ende, w0);
    if (n && STRICHE.slice(0, 6).some(([a, b]) => x - n > a && x - n < b)) treffer++;
  }
  ok(!treffer, `Der Asphalt von daneben trifft an ${treffer} Stellen einen anderen Strich`);
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `\nAlle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
