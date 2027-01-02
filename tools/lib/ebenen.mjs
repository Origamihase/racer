// Bauteile ohne Grafikkarte aus der Sicht der Straße prüfen (Code-Audit 11, Runde 59): Flächen, die flimmern, Flächen,
// deren Rückseite man sieht, und Teile, die in der Luft hängen. Gebraucht in ortsbau-, modellstadt-, modellbahn- und
// fassaden-test (flimmern).
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Dreiecke eines Bauteils { fixed, gloss, … } (ohne Index, ohne Farben weiß): p Ecken, c Farben (sRGB), n Normale, g glänzend. */
export function flaechen(teile) {
  const out = [];
  for (const [name, geo] of Object.entries(teile)) {
    if (!geo?.attributes) continue;
    const P = geo.attributes.position.array;
    const C = geo.attributes.color?.array ?? new Float32Array(P.length).fill(1);
    for (let i = 0; i < P.length; i += 9) {
      const p = [0, 3, 6].map((k) => [P[i + k], P[i + k + 1], P[i + k + 2]]);
      const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
      const l = Math.hypot(...n);
      if (l > 1e-9) out.push({ p, n: n.map((v) => v / l), c: C.subarray(i, i + 9), g: name === 'gloss' || name === 'light' ? 1 : name === 'water' ? 2 : 0 });
    }
  }
  return out;
}

/** Flächen eines gesetzten Stücks { x, y, z, ry } in den Koordinaten des Orts (gedreht wie im Ortsplan). */
export function gesetzt(tris, { x = 0, y = 0, z = 0, ry = 0 }) {
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  const dreh = ([a, b, e]) => [a * c + e * s, b, -a * s + e * c];
  return tris.map((t) => ({ ...t, p: t.p.map((q) => dreh(q).map((v, k) => v + [x, y, z][k])), n: dreh(t.n) }));
}

/** Farbe des Dreiecks t im Punkt q (zwischen den drei Ecken gemittelt, in sRGB). */
function farbe(t, q) {
  const [u, v, w] = [sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]), sub(q, t.p[0])];
  const [a, b, c, d, e] = [dot(u, u), dot(u, v), dot(v, v), dot(w, u), dot(w, v)];
  const n = a * c - b * b || 1;
  const s = Math.min(1, Math.max(0, (c * d - b * e) / n));
  const r = Math.min(1, Math.max(0, (a * e - b * d) / n));
  return [0, 1, 2].map((k) => Math.max(0, t.c[k] * (1 - s - r) + t.c[3 + k] * s + t.c[6 + k] * r) ** 0.4545);
}

/**
 * Ein Blick vom Auge o auf das Ziel, w × w Bildpunkte: { flaeche, flimmert, hohl, wo } in Bildpunkten eines Bildschirms mit
 * 1080 Zeilen und 60 Grad. flimmert: Die beiden vordersten Flächen liegen in derselben Ebene (bis 0,3 mm) und haben
 * verschiedene Farben, auch eine glänzende und eine matte (der feste Tiefenvorzug der glänzenden genügt nicht).
 * hohl: Vorn liegt eine Rückseite (die das Spiel nicht zeichnet) und die nächste gezeichnete Fläche mehr als 5 cm
 * dahinter. kern: davon nur, was breiter als ein Strich ist (alle vier Nachbarn auch hohl), wokern: wo.
 */
export function blick(tris, o, ziel, fov, w) {
  const f = sub(ziel, o);
  const fl = Math.hypot(...f);
  const fw = f.map((v) => v / fl);
  const rl = Math.hypot(fw[0], fw[2]);
  const r = [-fw[2] / rl, 0, fw[0] / rl];
  const up = cross(r, fw);
  const S = w / 2 / Math.tan((fov * Math.PI) / 360);
  const [vorn, zweit, rueck] = [0, 1, 2].map(() => new Float64Array(w * w));
  const [wer, wer2] = [0, 1].map(() => new Int32Array(w * w).fill(-1));
  const NAH = 0.1;
  for (const [nr, t] of tris.entries()) {
    let poly = t.p.map((q) => {
      const d = sub(q, o);
      return [dot(d, r), dot(d, up), dot(d, fw)];
    });
    if (poly.some((q) => q[2] < NAH)) {
      poly = poly.flatMap((a, i) => {
        const b = poly[(i + 1) % 3];
        const k = (NAH - a[2]) / (b[2] - a[2]);
        const s = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NAH];
        return [...(a[2] >= NAH ? [a] : []), ...(a[2] >= NAH !== b[2] >= NAH ? [s] : [])];
      });
    }
    const V = poly.map((q) => [w / 2 + (S * q[0]) / q[2], w / 2 - (S * q[1]) / q[2], 1 / q[2]]);
    for (let i = 1; i + 1 < V.length; i++) {
      const [a, b, c] = [V[0], V[i], V[i + 1]];
      const A = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(A) < 1e-9) continue;
      const x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
      const y1 = Math.min(w - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= x1; x++) {
        const g = ((b[0] - x - 0.5) * (c[1] - y - 0.5) - (c[0] - x - 0.5) * (b[1] - y - 0.5)) / A;
        const h = ((c[0] - x - 0.5) * (a[1] - y - 0.5) - (a[0] - x - 0.5) * (c[1] - y - 0.5)) / A;
        if (g < 0 || h < 0 || g + h > 1) continue;
        const z = g * a[2] + h * b[2] + (1 - g - h) * c[2];
        const k = y * w + x;
        if (A > 0) rueck[k] = Math.max(rueck[k], z);
        else if (z > vorn[k]) {
          zweit[k] = vorn[k];
          wer2[k] = wer[k];
          vorn[k] = z;
          wer[k] = nr;
        } else if (z > zweit[k]) {
          zweit[k] = z;
          wer2[k] = nr;
        }
      }
    }
  }
  const out = { flimmert: 0, hohl: 0, kern: 0, flaeche: 0, wo: '', wokern: '' };
  const loch = new Uint8Array(w * w);
  const gross = (540 / Math.tan(Math.PI / 6) / S) ** 2;
  for (let k = 0; k < w * w; k++) {
    // Oberhalb des Bodens kann ein leerer Bildpunkt zu keiner der drei Prüfungen beitragen.
    if (vorn[k] === 0 && rueck[k] === 0 && o[1] > 0) continue;
    const dx = ((k % w) + 0.5 - w / 2) / S;
    const dy = (w / 2 - Math.floor(k / w) - 0.5) / S;
    const y = fw[1] + dx * r[1] + dy * up[1];
    const boden = y < 0 ? -y / o[1] : 0;
    if (Math.max(vorn[k], rueck[k]) > boden) out.flaeche += gross;
    if (rueck[k] > boden && 1 / Math.max(vorn[k], boden, 1e-9) - 1 / rueck[k] > 0.05) {
      out.hohl += gross;
      loch[k] = 1;
    }
    if (wer2[k] < 0 || vorn[k] <= boden || rueck[k] > vorn[k]) continue;
    const [a, b] = [tris[wer[k]], tris[wer2[k]]];
    if ((a.g === 2) !== (b.g === 2) || dot(a.n, b.n) < 0.9995) continue;
    const d = [0, 1, 2].map((j) => fw[j] + dx * r[j] + dy * up[j]);
    const q = o.map((v, j) => v + d[j] / vorn[k]);
    if (Math.abs(dot(b.n, sub(q, b.p[0]))) > 0.0003) continue;
    const [fa, fb] = [farbe(a, q), farbe(b, q)];
    if (Math.max(...fa.map((v, j) => Math.abs(v - fb[j]))) < 0.06) continue;
    out.flimmert += gross;
    out.wo = q.map((v) => v.toFixed(1)).join(' / ');
  }
  for (let k = w; k < w * (w - 1); k++) {
    if (!(loch[k] && loch[k - 1] && loch[k + 1] && loch[k - w] && loch[k + w])) continue;
    out.kern += gross;
    const [dx, dy] = [((k % w) + 0.5 - w / 2) / S, (w / 2 - Math.floor(k / w) - 0.5) / S];
    out.wokern = o.map((v, j) => (v + (fw[j] + dx * r[j] + dy * up[j]) / rueck[k]).toFixed(1)).join(' / ');
  }
  return out;
}

/**
 * Größtes Teil, das weder den Boden (bis 30 cm) noch über Nachbarn ein Teil am Boden berührt: { gross (m), wo }.
 * Jede Fläche füllt Zellen der Kante z; Lücken unter etwa anderthalb Zellen findet das nicht.
 */
export function schwebt(tris, z) {
  const lo = [0, 1, 2].map((k) => tris.reduce((m, t) => Math.min(m, t.p[0][k], t.p[1][k], t.p[2][k]), 1e9));
  const hi = [0, 1, 2].map((k) => tris.reduce((m, t) => Math.max(m, t.p[0][k], t.p[1][k], t.p[2][k]), -1e9));
  const [nx, ny, nz] = lo.map((v, k) => Math.ceil((hi[k] - v) / z) + 5);
  const feld = new Uint8Array(nx * ny * nz);
  const voll = [];
  for (const { p: [a, b, c] } of tris) {
    // Raster über der kürzesten Kante (u) und einer langen (v): schmale Streifen brauchen so nur wenige Punkte
    const [d, u, v] = [[a, b, c], [b, c, a], [c, a, b]].map(([e, f, g]) => [e, sub(f, e), sub(g, e)]).sort((e, f) => dot(e[1], e[1]) - dot(f[1], f[1]))[0];
    const n = Math.max(1, Math.ceil(Math.hypot(...u) / (z * 0.8)));
    for (let i = 0; i <= n; i++) {
      const m = Math.max(1, Math.ceil((Math.hypot(...v) * (n - i)) / n / (z * 0.8)));
      for (let j = 0; j <= m; j++) {
        const [s, t] = [i / n, ((n - i) / n) * (j / m)];
        const x = Math.floor((d[0] + u[0] * s + v[0] * t - lo[0]) / z) + 2;
        const y = Math.floor((d[1] + u[1] * s + v[1] * t - lo[1]) / z) + 2;
        const w = Math.floor((d[2] + u[2] * s + v[2] * t - lo[2]) / z) + 2;
        const id = (y * nz + w) * nx + x;
        if (!feld[id]) voll.push(id);
        feld[id] = 1;
      }
    }
  }
  const nachbarn = [];
  for (let y = -1; y <= 1; y++) for (let w = -1; w <= 1; w++) for (let x = -1; x <= 1; x++) if (x || y || w) nachbarn.push((y * nz + w) * nx + x);
  const flut = (stapel) => {
    const teil = [];
    for (const id of stapel) feld[id] = 2;
    while (stapel.length) {
      const id = stapel.pop();
      teil.push(id);
      for (const d of nachbarn) if (feld[id + d] === 1) {
        feld[id + d] = 2;
        stapel.push(id + d);
      }
    }
    return teil;
  };
  const ort = (id) => [id % nx, Math.floor(id / nx / nz), Math.floor(id / nx) % nz];
  flut(voll.filter((id) => (ort(id)[1] - 1) * z + lo[1] < 0.3));
  const out = { gross: 0, wo: '' };
  for (const id of voll) {
    if (feld[id] !== 1) continue;
    const teil = flut([id]).map(ort);
    const [min, max] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => teil.reduce((m, q) => f(m, q[k]), teil[0][k])));
    const g = Math.max(...sub(max, min)) * z;
    if (g > out.gross) Object.assign(out, { gross: g, wo: min.map((v, k) => (((v + max[k]) / 2 - 2) * z + lo[k]).toFixed(1)).join(' / ') });
  }
  return out;
}

/** Vieleck auf der Seite wert(q) >= 0 abschneiden (wert: linear im Raum). */
function schneide(poly, wert) {
  const neu = [];
  for (let n = 0; n < poly.length; n++) {
    const [q, r] = [poly[n], poly[(n + 1) % poly.length]];
    const [s, t] = [wert(q), wert(r)];
    if (s >= 0) neu.push(q);
    if (s >= 0 !== t >= 0) neu.push(q.map((v, d) => v + ((r[d] - v) * s) / (s - t)));
  }
  return neu;
}

/** Was die Dreiecke s und t gemeinsam haben (Achsen i, j: ihre Ebene von vorn) und wo sie höchstens spalt auseinander liegen. */
function gemeinsam(s, t, i, j, spalt) {
  const [a, b, c] = t.p;
  const m = (b[i] - a[i]) * (c[j] - a[j]) - (b[j] - a[j]) * (c[i] - a[i]) > 0 ? 1 : -1;
  let poly = s.p;
  for (const [e, f] of [[a, b], [b, c], [c, a]]) if (poly.length) poly = schneide(poly, (q) => m * ((f[i] - e[i]) * (q[j] - e[j]) - (f[j] - e[j]) * (q[i] - e[i])));
  for (const v of [-1, 1]) if (poly.length) poly = schneide(poly, (q) => spalt - v * dot(t.n, sub(q, a)));
  return poly;
}

/**
 * Flimmern ohne Bild, schnell genug für viele Bauteile: alle Stellen, an denen zwei Flächen in derselben Ebene liegen
 * (bis 0,3 mm, gleiche Seite, verschiedene Farben, Wasser nur gegen Wasser) und sich überdecken, und wie viele Bildpunkte davon
 * ein Auge sieht (1080 Zeilen, 60 Grad; je Stück bis zu sieben Strahlen zum Auge, die nichts verdecken darf). Unter der
 * Höhe boden liegt der Gehweg, dort sieht man nichts. Gibt für das ungünstigste Auge { px, wo } zurück. Mit spalt (in Metern, unter
 * 1 cm) zählen auch Lagen, die zwar nicht in einer Ebene liegen, aber so dicht, dass sie aus der Ferne flimmern.
 */
export function flimmern(tris, augen, boden = 0, spalt = 0.0003) {
  // Paare suchen: Wände und Böden je Richtung und Abstand in ein Fach, Schrägen je ungefährer Richtung (die Ringe eines
  // Kegels sind nicht ganz gleich geneigt wie er selbst). Zwei um ein halbes Fach versetzte Raster, damit keine Grenze trennt.
  const faecher = [new Map(), new Map()];
  for (const t of tris) {
    const gerade = Math.max(...t.n.map(Math.abs)) > 0.99999;
    t.fach = [0, 0.5].map((v) => (t.g === 2 ? 'w' : '') + (gerade ? '=' + t.n.map((e) => Math.round(e)).join('/') + '/' + Math.round(dot(t.n, t.p[0]) * 50 + v) : '/' + t.n.map((e) => Math.round(e * 8 + v)).join('/')));
    for (const [k, f] of t.fach.entries()) {
      const l = faecher[k].get(f);
      if (l) l.push(t);
      else faecher[k].set(f, [t]);
    }
  }
  const stellen = [];
  // liegt u ganz auf einer Seite der Ebene von t, mehr als spalt weg?
  const weit = (t, u) => {
    const l = u.p.map((q) => dot(t.n, sub(q, t.p[0])));
    return Math.min(...l) > spalt || Math.max(...l) < -spalt;
  };
  for (const [raster, fach] of faecher.entries()) for (const l of fach.values()) {
    if (l.length < 2) continue;
    const n = l[0].n.map(Math.abs);
    const weg = n.indexOf(Math.max(...n));
    const [i, j] = [0, 1, 2].filter((k) => k !== weg);
    for (const t of l) t.r = [i, j].flatMap((k) => [Math.min(t.p[0][k], t.p[1][k], t.p[2][k]), Math.max(t.p[0][k], t.p[1][k], t.p[2][k])]);
    l.sort((a, b) => a.r[0] - b.r[0]);
    for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length && l[b].r[0] < l[a].r[1] - 1e-4; b++) {
      const [s, t] = [l[a], l[b]];
      if (s.r[2] > t.r[3] - 1e-4 || t.r[2] > s.r[3] - 1e-4 || dot(s.n, t.n) < 0.9995 || (raster && s.fach[0] === t.fach[0])) continue;
      if (weit(s, t) || weit(t, s)) continue;
      if (s.c.every((v, k) => Math.abs(v - t.c[k]) < 0.002)) continue;
      const p = gemeinsam(s, t, i, j, spalt);
      if (p.length < 3) continue;
      const mitte = [0, 1, 2].map((k) => p.reduce((m, q) => m + q[k], 0) / p.length);
      let f = 0;
      for (let k = 1; k + 1 < p.length; k++) f += Math.hypot(...cross(sub(p[k], p[0]), sub(p[k + 1], p[0]))) / 2;
      const [fa, fb] = [farbe(s, mitte), farbe(t, mitte)];
      if (f > 1e-5 && Math.max(...fa.map((v, k) => Math.abs(v - fb[k]))) >= 0.06) stellen.push({ s, t, p, mitte, f });
    }
  }
  let best = { px: 0, wo: '' };
  for (const o of augen) {
    let px = 0;
    let groesste = { px: 0, wo: '' };
    let decke = null; // was zuletzt im Weg war, ist es meist wieder
    for (const { s, t, p, mitte, f } of stellen) {
      const v = sub(o, mitte);
      const r = Math.hypot(...v);
      const cos = dot(v, s.n) / r;
      const voll = cos > 0 ? (f * cos * 875000) / r / r : 0; // (540 / tan 30°)² Bildpunkte je Raumwinkel
      if (voll < 0.5) continue;
      const punkte = [mitte, ...p.slice(0, 6).map((q) => q.map((w, k) => (w * 2 + mitte[k]) / 3))];
      let frei = 0;
      for (const q of punkte) {
        if (q[1] < boden) continue;
        const d = sub(q, o);
        const imWeg = (u) => {
          if (u === s || u === t) return false;
          const nd = dot(u.n, d);
          if (nd >= 0) return false; // Rückseite: zeichnet das Spiel nicht
          const w = dot(u.n, sub(u.p[0], o)) / nd;
          if (w <= 0 || w > 1 - 0.002 / r) return false;
          const h = d.map((e, k) => o[k] + e * w);
          for (let k = 0; k < 3; k++) if (dot(u.n, cross(sub(u.p[(k + 1) % 3], u.p[k]), sub(h, u.p[k]))) < -1e-9) return false;
          return true;
        };
        if (decke && imWeg(decke)) continue;
        decke = tris.find(imWeg) ?? decke;
        if (!decke || !imWeg(decke)) frei++;
      }
      const e = (voll * frei) / punkte.length;
      px += e;
      if (e > groesste.px) groesste = { px: e, wo: mitte.map((w) => w.toFixed(2)).join(' / ') };
    }
    if (px > best.px) best = { px, wo: groesste.wo };
  }
  return best;
}

/**
 * Wie oft höchstens dasselbe Dreieck an derselben Stelle liegt, teile wie bei flaechen: { mal, wo }. Liegt ein Schmuckteil
 * in einer Schleife immer am selben Fleck, statt über jedem Fenster zu sitzen, fällt es sonst keinem Prüfstand auf.
 */
export function gestapelt(teile) {
  const oft = new Map();
  const aus = { mal: 0, wo: '' };
  for (const { p } of flaechen(teile)) {
    const s = p.map((q) => q.map((v) => Math.round(v * 1000)).join()).sort().join('|');
    const mal = (oft.get(s) ?? 0) + 1;
    oft.set(s, mal);
    if (mal > aus.mal) Object.assign(aus, { mal, wo: p[0].map((v) => v.toFixed(1)).join(' / ') });
  }
  return aus;
}

/**
 * Dreiecke ab `ab` m², die ihren eigenen Normalen den Rücken kehren: Das Spiel zeichnet sie nur von der falschen Seite, von
 * außen ist dort ein Loch. teile wie bei flaechen: { m2, wo }.
 */
export function verkehrt(teile, ab = 1) {
  const aus = { m2: 0, wo: '' };
  for (const geo of Object.values(teile)) {
    if (!geo?.attributes?.normal) continue;
    const P = geo.attributes.position.array;
    const N = geo.attributes.normal.array;
    for (let i = 0; i < P.length; i += 9) {
      const p = [0, 3, 6].map((k) => [P[i + k], P[i + k + 1], P[i + k + 2]]);
      const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
      const m2 = Math.hypot(...n) / 2;
      if (m2 < ab || dot(n, [0, 1, 2].map((k) => N[i + k] + N[i + k + 3] + N[i + k + 6])) > -0.1 * m2) continue;
      if (!aus.m2) aus.wo = p[0].map((v) => v.toFixed(1)).join(' / ');
      aus.m2 += m2;
    }
  }
  return aus;
}

/**
 * Offene Enden von Rohren, die frei in der Luft stehen: Ringe aus Kanten, an denen nur ein Dreieck hängt, zwischen r0 und
 * 30 cm groß, ohne etwas davor. Nicht dabei: Enden im Inneren eines anderen Teils (Äste in der Krone, Pfosten im Sockel),
 * dicht am Boden und solche, die nach unten schauen. Ergebnis: [{ wo, r }], r in Metern.
 */
export function freieEnden(tris, r0 = 0.03) {
  const nummer = new Map();
  const ecken = [];
  const nr = (p) => {
    const s = p.map((v) => Math.round(v * 5000)).join();
    let i = nummer.get(s);
    if (i === undefined) {
      nummer.set(s, (i = ecken.length));
      ecken.push(p);
    }
    return i;
  };
  const kanten = new Map();
  const q = tris.map((t) => t.p.map(nr));
  for (const d of q) for (let i = 0; i < 3; i++) {
    const [a, b] = [d[i], d[(i + 1) % 3]];
    if (a !== b) kanten.set(Math.min(a, b) + ' ' + Math.max(a, b), (kanten.get(Math.min(a, b) + ' ' + Math.max(a, b)) ?? 0) + 1);
  }
  const rand = new Map();
  for (const [k, n] of kanten) {
    if (n > 1) continue;
    const [a, b] = k.split(' ').map(Number);
    for (const [x, y] of [[a, b], [b, a]]) rand.set(x, [...(rand.get(x) ?? []), y]);
  }
  const fertig = new Set();
  const aus = [];
  for (const start of rand.keys()) {
    if (fertig.has(start)) continue;
    const ring = [start];
    fertig.add(start);
    for (const a of ring) for (const b of rand.get(a)) if (!fertig.has(b)) {
      fertig.add(b);
      ring.push(b);
    }
    if (ring.length < 3 || ring.length > 40 || ring.some((v) => rand.get(v).length !== 2)) continue;
    const mitte = [0, 1, 2].map((k) => ring.reduce((s, v) => s + ecken[v][k], 0) / ring.length);
    const ab = ring.map((v) => Math.hypot(...sub(ecken[v], mitte)));
    const r = Math.max(...ab);
    if (r < r0 || r > 0.3 || Math.min(...ab) < 0.3 * r || mitte[1] < 0.05) continue;
    // wohin die Öffnung schaut: weg von den Dreiecken, die an ihr hängen
    // (liegen sie quer dazu, ist es kein Rohr, sondern der Rand einer Platte)
    const am = new Set(ring);
    const haengt = tris.filter((t, i) => q[i].some((v) => am.has(v)));
    const innen = [0, 1, 2].map((k) => haengt.reduce((s, t) => s + (t.p[0][k] + t.p[1][k] + t.p[2][k]) / 3, 0) / haengt.length);
    const l = Math.hypot(...sub(mitte, innen));
    const nach = sub(mitte, innen).map((v) => v / l);
    if (l < 0.2 * r || nach[1] < -0.5 || haengt.some((t) => Math.abs(dot(t.n, nach)) > 0.7)) continue;
    // was liegt davor? eine Rückseite: das Ende steckt in einem Körper; eine Vorderseite näher als 1,6 r: sie deckt es ab
    let weit = Infinity;
    let drin = false;
    for (const [i, t] of tris.entries()) {
      const nenner = dot(t.n, nach);
      if (Math.abs(nenner) < 1e-6 || q[i].some((v) => am.has(v))) continue;
      const s = dot(t.n, sub(t.p[0], mitte)) / nenner;
      if (s < 1e-4 || s >= weit) continue;
      const x = mitte.map((v, k) => v + nach[k] * s);
      if ([0, 1, 2].some((k) => dot(cross(sub(t.p[(k + 1) % 3], t.p[k]), sub(x, t.p[k])), t.n) < -1e-9)) continue;
      weit = s;
      drin = nenner > 0;
    }
    if (!drin && weit > 1.6 * r) aus.push({ wo: mitte.map((v) => v.toFixed(2)).join(' / '), r });
  }
  return aus;
}
