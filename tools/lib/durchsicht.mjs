// Durchsicht: Wo sieht man durch ein Bauteil hindurch in den Himmel? (Code-Audit 6, 13.12.2026)
//
// Das Spiel zeichnet die Rückseiten seiner Flächen nicht (Lambert und Standard mit FrontSide). Eine Fläche, die nur
// eine Seite hat, verschwindet, sobald man von der anderen Seite auf sie schaut: Am Ziehbrunnen in Wüstenrot sah man so
// von unten durch das Dach (PR 210), und dieselbe Lücke hatten die Flachdächer vieler Häuser, das Karussell, die
// Haltestelle der Straßenbahn und die Marktstände.
//
// Gemessen wird ohne Grafikkarte mit einem kleinen Rasterer: Jedes Bild entsteht zweimal, einmal wie im Spiel (nur
// Vorderseiten) und einmal mit beiden Seiten. Ein Bildpunkt, der mit beiden Seiten Geometrie zeigt, im Spiel aber
// Himmel, ist ein Loch. Die Blicke stehen rund um das Bauteil auf Augenhöhe (1,6 m) und schauen schräg hinauf, so wie
// man im Ort an Häusern, Dächern und Vordächern hochschaut.

/**
 * Alle Dreiecke (je drei Ecken in Weltkoordinaten) der Meshes von obj. skip(o): Meshes, die nicht zählen (etwa das
 * durchsichtige Wasser, das beide Seiten zeichnet). Materialien mit side DoubleSide zählen nicht als Loch.
 */
export function dreieckeVon(obj, skip = () => false) {
  const out = [];
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.visible || skip(o)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const beide = mats.every((m) => m && m.side === 2);
    const g = o.geometry;
    const P = g.attributes.position.array;
    const I = g.index ? g.index.array : null;
    const e = o.matrixWorld.elements;
    const at = (i) => [
      e[0] * P[i * 3] + e[4] * P[i * 3 + 1] + e[8] * P[i * 3 + 2] + e[12],
      e[1] * P[i * 3] + e[5] * P[i * 3 + 1] + e[9] * P[i * 3 + 2] + e[13],
      e[2] * P[i * 3] + e[6] * P[i * 3 + 1] + e[10] * P[i * 3 + 2] + e[14],
    ];
    const n = I ? I.length : P.length / 3;
    const inst = o.isInstancedMesh ? o.count : 0;
    if (inst) {
      // Instanzen: jede Instanz mit ihrer Matrix
      const M = o.instanceMatrix.array;
      for (let k = 0; k < inst; k++) {
        const m = M.subarray(k * 16, k * 16 + 16);
        const at2 = (i) => {
          const x = P[i * 3];
          const y = P[i * 3 + 1];
          const z = P[i * 3 + 2];
          const lx = m[0] * x + m[4] * y + m[8] * z + m[12];
          const ly = m[1] * x + m[5] * y + m[9] * z + m[13];
          const lz = m[2] * x + m[6] * y + m[10] * z + m[14];
          return [e[0] * lx + e[4] * ly + e[8] * lz + e[12], e[1] * lx + e[5] * ly + e[9] * lz + e[13], e[2] * lx + e[6] * ly + e[10] * lz + e[14]];
        };
        for (let t = 0; t < n; t += 3) out.push([at2(I ? I[t] : t), at2(I ? I[t + 1] : t + 1), at2(I ? I[t + 2] : t + 2), beide]);
      }
      return;
    }
    for (let t = 0; t < n; t += 3) out.push([at(I ? I[t] : t), at(I ? I[t + 1] : t + 1), at(I ? I[t + 2] : t + 2), beide]);
  });
  return out;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Grenzen der Dreiecke: [minX, minY, minZ, maxX, maxY, maxZ]. */
function box(tris) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const t of tris) for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) {
    b[k] = Math.min(b[k], t[v][k]);
    b[k + 3] = Math.max(b[k + 3], t[v][k]);
  }
  return b;
}

/**
 * Die Blicke auf ein Bauteil: blicke Richtungen rundum, abwechselnd nah (R + 3 m) und weiter (2 R + 3 m), Auge auf
 * 1,6 m, Ziel in der Mitte auf drei Vierteln der Höhe. Gibt [{ o, fw, r, up, th }] zurück.
 */
export function blicke(b, n = 8) {
  const hgt = b[4];
  const cx = (b[0] + b[3]) / 2;
  const cz = (b[2] + b[5]) / 2;
  const R = Math.max(1, Math.hypot(b[3] - b[0], b[5] - b[2]) / 2);
  const out = [];
  for (let vw = 0; vw < n; vw++) {
    const ang = (vw / n) * Math.PI * 2;
    const dist = R + 3 + (vw % 2) * R;
    const o = [cx + Math.sin(ang) * dist, 1.6, cz + Math.cos(ang) * dist];
    const tgt = [cx, Math.max(2, hgt * 0.75), cz];
    const f = sub(tgt, o);
    const fl = Math.hypot(...f);
    const fw = f.map((x) => x / fl);
    let r = cross(fw, [0, 1, 0]);
    const rl = Math.hypot(...r);
    r = r.map((x) => x / rl);
    const up = cross(r, fw);
    const fov = Math.min(2 * Math.atan((R + hgt) / fl), 1.6);
    out.push({ o, fw, r, up, th: Math.tan(fov / 2), vw });
  }
  return out;
}

/**
 * Rastert die Dreiecke aus dem Blick v in ein Bild von w × h und gibt { loch, flaeche, offen, bild } zurück: Bildpunkte,
 * die mit beiden Seiten Geometrie zeigen (flaeche), davon im Spiel Himmel (loch); offen: Fläche in cm², auf der vorn eine
 * fehlende Rückseite liegt und dahinter irgendetwas anderes zu sehen ist, sei es Himmel oder das nächste Teil; bild
 * (Uint8Array, nur mit mitBild): 0 Himmel, 1 Fläche, 2 Loch.
 */
export function rastere(tris, v, w = 96, h = 72, mitBild = false) {
  const { o, fw, r, up, th } = v;
  const asp = w / h;
  const NEAR = 0.05;
  const zBeide = new Float32Array(w * h).fill(Infinity);
  const zVorn = new Float32Array(w * h).fill(Infinity);
  // Kamerakoordinaten: [rechts, oben, Tiefe]
  const cam = (p) => {
    const d = sub(p, o);
    return [dot(d, r), dot(d, up), dot(d, fw)];
  };
  const proj = (c) => [((c[0] / c[2] / (th * asp)) * 0.5 + 0.5) * w, (0.5 - (c[1] / c[2] / th) * 0.5) * h, c[2]];
  const male = (P, vorn) => {
    const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0])));
    const x1 = Math.min(w - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])));
    const y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1])));
    const y1 = Math.min(h - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
    if (x0 > x1 || y0 > y1) return;
    const [p0, p1, p2] = P;
    const area = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
    if (Math.abs(area) < 1e-12) return;
    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5;
        const w0 = ((p1[0] - px) * (p2[1] - py) - (p2[0] - px) * (p1[1] - py)) / area;
        const w1 = ((p2[0] - px) * (p0[1] - py) - (p0[0] - px) * (p2[1] - py)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        // Tiefe perspektivisch richtig: 1/z linear im Bild
        const z = 1 / (w0 / p0[2] + w1 / p1[2] + w2 / p2[2]);
        const k = y * w + x;
        if (z < zBeide[k]) zBeide[k] = z;
        if (vorn && z < zVorn[k]) zVorn[k] = z;
      }
    }
  };
  for (const t of tris) {
    const [a, b, c, beide] = t;
    const n = cross(sub(b, a), sub(c, a));
    const vorn = beide || dot(n, sub(a, o)) < 0;
    const C = [cam(a), cam(b), cam(c)];
    if (C.every((q) => q[2] >= NEAR)) {
      male(C.map(proj), vorn);
      continue;
    }
    // An der Nahebene abschneiden (große Dreiecke, die hinter das Auge reichen: Bergflanken, hohe Türme)
    const poly = [];
    for (let i = 0; i < 3; i++) {
      const p = C[i];
      const q = C[(i + 1) % 3];
      if (p[2] >= NEAR) poly.push(p);
      if ((p[2] >= NEAR) !== (q[2] >= NEAR)) {
        const f = (NEAR - p[2]) / (q[2] - p[2]);
        poly.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, NEAR]);
      }
    }
    for (let i = 1; i + 1 < poly.length; i++) male([proj(poly[0]), proj(poly[i]), proj(poly[i + 1])], vorn);
  }
  let loch = 0;
  let flaeche = 0;
  let offen = 0;
  const bild = mitBild ? new Uint8Array(w * h) : null;
  for (let k = 0; k < w * h; k++) {
    if (zBeide[k] === Infinity) continue;
    flaeche++;
    // 3 cm: aufgesetzte Schilder und Schriften liegen so dicht vor ihrem Grund
    if (zVorn[k] - zBeide[k] > 0.03) offen += ((zBeide[k] * 2 * th * 100) / h) ** 2;
    const l = zVorn[k] === Infinity;
    if (l) loch++;
    if (bild) bild[k] = l ? 2 : 1;
  }
  return { loch, flaeche, offen, bild };
}

/**
 * Zählt in einem Bild von rastere (mitBild) nur die Löcher mitten im Umriss: Was vom Bildrand aus über Himmel und andere
 * Löcher zu erreichen ist, verändert bloß die Silhouette. Im Bild bleiben sie 2, alles außerhalb wird 3.
 */
export function nurInnen(bild, w, h) {
  const rand = [];
  const geh = (k) => {
    if (bild[k] !== 0 && bild[k] !== 2) return;
    bild[k] = 3;
    rand.push(k);
  };
  for (let x = 0; x < w; x++) {
    geh(x);
    geh((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    geh(y * w);
    geh(y * w + w - 1);
  }
  while (rand.length) {
    const k = rand.pop();
    const x = k % w;
    if (x > 0) geh(k - 1);
    if (x < w - 1) geh(k + 1);
    if (k >= w) geh(k - w);
    if (k < (h - 1) * w) geh(k + w);
  }
  let n = 0;
  for (let k = 0; k < w * h; k++) if (bild[k] === 2) n++;
  return n;
}

/**
 * Durchsicht eines Bauteils aus allen Blicken: { anteil, loch, flaeche, schlimmster: vw, hoehe }. Die Schauseite
 * blickt nach +z. vorn: nur die Blicke von vorn und von der Seite (Wahrzeichen hinter der Häuserzeile oder als
 * Rückwand des Platzes: Man sieht sie nur von der Straße aus). strasse: nur die Blicke von vor der Vorderkante
 * (Häuser der zweiten und dritten Reihe: zwischen ihnen und neben ihnen stehen andere Häuser).
 */
export function durchsicht(tris, { n = 8, w = 96, h = 72, vorn = false, strasse = false } = {}) {
  if (!tris.length) return { anteil: 0, loch: 0, flaeche: 0, schlimmster: -1 };
  const b = box(tris);
  let loch = 0;
  let flaeche = 0;
  let schlimmster = -1;
  let best = 0;
  for (const v of blicke(b, n)) {
    if (vorn && v.o[2] < (b[2] + b[5]) / 2 - 1e-6) continue;
    if (strasse && v.o[2] <= b[5]) continue;
    const x = rastere(tris, v, w, h);
    loch += x.loch;
    flaeche += x.flaeche;
    if (x.loch > best) {
      best = x.loch;
      schlimmster = v.vw;
    }
  }
  return { anteil: flaeche ? loch / flaeche : 0, loch, flaeche, schlimmster, hoehe: b[4] };
}

/** Ein Blick vom Auge o auf das Ziel tgt mit dem Öffnungswinkel fov (Grad, senkrecht). */
function blickAuf(o, tgt, fov, vw) {
  const f = sub(tgt, o);
  const fl = Math.hypot(...f);
  const fw = f.map((x) => x / fl);
  let r = cross(fw, [0, 1, 0]);
  const rl = Math.hypot(...r) || 1;
  r = r.map((x) => x / rl);
  return { o, fw, r, up: cross(r, fw), th: Math.tan((fov * Math.PI) / 360), vw };
}

/**
 * Größte offene Fläche (cm², siehe rastere) eines kleinen Stücks am Straßenrand, das mit der Schauseite nach +z steht: von der
 * Seite bis von vorn, aus dem Wagen (1,25 m, 3 m vor dem Rand) und aus der Drohne (3,6 m, 4 m davor). { offen, vw, y }
 */
export function offenAmRand(tris, w = 200, h = 150) {
  const b = box(tris);
  const [cx, cz] = [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2];
  const R = Math.max(0.6, Math.hypot(b[3] - b[0], b[5] - b[2]) / 2);
  let best = { offen: 0, vw: 0, y: 0 };
  for (let vw = -3; vw <= 3; vw++) for (const [y, vor] of [[1.25, 3], [3.6, 4]]) {
    const a = (vw / 6) * Math.PI;
    const o = [cx + Math.sin(a) * (R + vor), y, cz + Math.cos(a) * (R + vor)];
    const ziel = [cx, b[4] / 2, cz];
    const weit = Math.hypot(R + vor, y - ziel[1]);
    const { offen } = rastere(tris, blickAuf(o, ziel, (Math.atan((Math.max(R, b[4] / 2) * 1.15) / weit) * 360) / Math.PI, vw), w, h);
    if (offen > best.offen) best = { offen, vw, y };
  }
  return best;
}

/**
 * Nahe Blicke auf ein langes Bauteil (Code-Audit 9, Überfahrten, Durchsicht W4, 17.12.2026: Die acht Blicke rundum
 * stehen bei einem 148 m langen Schiff 77 bis 150 m weit weg, eine fehlende Stirnwand am Aufbau war dort kein ganzer
 * Bildpunkt). Rundum im Abstand d vom Rand alle step Meter, Auge auf 1,6 m, Blick auf den Rand in 60 % der Höhe; aus dem
 * Wagen auf der Fahrbahn (bahn: [z0, z1], 1,3 m über der Mitte der rechten Spur, vorwärts und zurück, flach und
 * hinauf); und die Straße entlang von beiden Enden her (15 bis 120 m), aus dem Wagen (1,3 m) und aus der Drohne (4,8 m).
 */
export function nahBlicke(b, { d = 10, step = 8, bahn = null } = {}) {
  const out = [];
  const [x0, , z0, x1, y1, z1] = b;
  const hy = Math.max(2, y1 * 0.6);
  for (let z = z0; z <= z1 + 1e-6; z += step) for (const s of [-1, 1]) out.push(blickAuf([s < 0 ? x0 - d : x1 + d, 1.6, z], [s < 0 ? x0 : x1, hy, z], 75, out.length));
  for (let x = x0; x <= x1 + 1e-6; x += step) for (const s of [-1, 1]) out.push(blickAuf([x, 1.6, s < 0 ? z0 - d : z1 + d], [x, hy, s < 0 ? z0 : z1], 75, out.length));
  if (bahn) for (let z = bahn[0]; z <= bahn[1] + 1e-6; z += step) for (const dir of [-1, 1]) for (const ty of [3, 12]) out.push(blickAuf([1.2, 1.3, z], [1.2, ty, z + dir * 15], 80, out.length));
  for (const end of [-1, 1]) for (const D of [15, 30, 60, 120]) for (const x of [-4, 0, 4]) for (const y of [1.3, 4.8]) for (const ty of [4, 9, 14]) {
    const zE = end > 0 ? z1 : z0;
    out.push(blickAuf([x, y, zE + end * D], [0, ty, zE - end * 25], 60, out.length));
  }
  return out;
}

/**
 * Durchsicht aus den nahen Blicken (nahBlicke), jeder Blick für sich, in w × h: [{ loch, flaeche, anteil, o, fw, vw }].
 * Ein Blick ist ein Loch wie ein ganzes Bauteil (Grenzen setzt der Aufrufer): Nah zählt ein Loch viele Bildpunkte.
 */
export function nahDurchsicht(tris, opts = {}, w = 192, h = 144) {
  if (!tris.length) return [];
  return nahBlicke(box(tris), opts).map((v) => {
    const x = rastere(tris, v, w, h);
    return { loch: x.loch, flaeche: x.flaeche, anteil: x.flaeche ? x.loch / x.flaeche : 0, o: v.o, fw: v.fw, vw: v.vw };
  });
}

export { box as grenzen };

/**
 * Teile, die in der Luft hängen: Was über gemeinsame Ecken zusammenhängt, ist ein Teil. Berührt seine Hülle (achsparalleler Kasten,
 * rand Meter Luft) keine andere, über die es bis auf den Boden geht, schwebt es. Hüllen sind großzügig: Gemeldet wird nur, was
 * sicher frei steht. tris: dreieckeVon samt Wasser (darauf liegt manches). Ergebnis: [{ gross, mitte: [x, y, z] }], ab klein Meter.
 */
export function schwebend(tris, { rand = 0.05, boden = 0.1, klein = 0.15 } = {}) {
  const nummer = new Map();
  const zu = [];
  const wurzel = (a) => {
    while (zu[a] !== a) a = zu[a] = zu[zu[a]];
    return a;
  };
  const ecke = (p) => {
    const k = `${Math.round(p[0] * 500)},${Math.round(p[1] * 500)},${Math.round(p[2] * 500)}`;
    let i = nummer.get(k);
    if (i === undefined) nummer.set(k, (i = zu.push(zu.length) - 1));
    return i;
  };
  const erste = tris.map((t) => {
    const [a, b, c] = [ecke(t[0]), ecke(t[1]), ecke(t[2])];
    zu[wurzel(a)] = wurzel(b);
    zu[wurzel(b)] = wurzel(c);
    return a;
  });
  const huelle = new Map();
  for (const [i, t] of tris.entries()) {
    const w = wurzel(erste[i]);
    let h = huelle.get(w);
    if (!h) huelle.set(w, (h = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]));
    for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) {
      h[k] = Math.min(h[k], t[v][k]);
      h[k + 3] = Math.max(h[k + 3], t[v][k]);
    }
  }
  // Vom Boden aus alles einsammeln, was sich berührt
  let offen = [...huelle.values()];
  let rand0 = offen.filter((h) => h[1] <= boden);
  offen = offen.filter((h) => h[1] > boden);
  while (rand0.length && offen.length) {
    const neu = [];
    offen = offen.filter((h) => {
      const nah = rand0.some((q) => h[0] <= q[3] + rand && h[3] >= q[0] - rand && h[1] <= q[4] + rand && h[4] >= q[1] - rand && h[2] <= q[5] + rand && h[5] >= q[2] - rand);
      if (nah) neu.push(h);
      return !nah;
    });
    rand0 = neu;
  }
  return offen.map((h) => ({ gross: Math.hypot(h[3] - h[0], h[4] - h[1], h[5] - h[2]), mitte: [0, 1, 2].map((k) => (h[k] + h[k + 3]) / 2) }))
    .filter((q) => q.gross > klein).sort((p, q) => q.gross - p.gross);
}
