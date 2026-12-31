// Baukasten der Stadt, beide Entfernungen. Aufruf: node tools/fassaden-test.mjs
import assert from 'node:assert/strict';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { flaechen, flimmern } from './lib/ebenen.mjs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { atlasUV, Bau, FENSTER, PAL, atlasAspect } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { town, landmarks, street } = createCityKit(W);
const fehler = [];
let zeichen = 0; // Figuren an den Läden

// Zwei konvexe Flächen schneiden sich, wenn sie auf jeder Kantennormalen überlappen.
// Auch den Rand schräger Streben prüfen. Eine gemeinsame Kante ist erlaubt.
function schnitt(a, b) {
  function getrennt(p, q) {
    return p.some(([x, y], i) => {
      const [u, v] = p[(i + 1) % p.length];
      const proj = ([s, t]) => (u - x) * t - (v - y) * s;
      const l = p.map(proj);
      const r = q.map(proj);
      return Math.min(...l) >= Math.max(...r) - 1e-6 || Math.min(...r) >= Math.max(...l) - 1e-6;
    });
  }
  return !getrennt(a, b) && !getrennt(b, a);
}

// Vom Betrachter aus auf ein Detail schauen. Positive Abstände sind vor
// dem Prüfpunkt, negative dahinter. Nur gleich gerichtete Flächen zählen.
const material = new MeshBasicMaterial();
const mesh = g => new Mesh(g, material);
const strahl = new Raycaster();
function abstand(teile, punkt, normal) {
  strahl.set(punkt.clone().addScaledVector(normal, 0.15), normal.clone().negate());
  const hit = strahl.intersectObjects(teile).find(t => t.face.normal.dot(normal) > 0.999);
  return hit ? 0.15 - hit.distance : -Infinity;
}

// Längs des Firsts von außen auf beide Giebel sehen. Die Dachmaße vor dem
// Verschmelzen abgreifen, die Wand im fertigen Modell suchen. Das erfasst
// auch gedrehte und unterschiedlich skalierte Flügel desselben Bauwerks.
function pruefeGiebel(kit, name, fern) {
  const { gable } = Bau.prototype;
  const enden = [];
  Bau.prototype.gable = function (x, y, z, w, d, h, col, o = {}) {
    const quer = (o.axis ?? 'x') === 'x';
    // Die gestreiften Stoffdächer der Marktbuden sind offen, das Kassenhaus nicht.
    if (name !== 'kirmes' || quer) {
      const halb = (quer ? w : d) / 2;
      const breite = quer ? d : w;
      for (const s of [-1, 1]) {
        const n = new Vector3(quer ? s : 0, 0, quer ? 0 : s).transformDirection(this.m);
        const punkte = [[0, 0.45], [0, 0.74], [-0.19, 0.28], [0.19, 0.28]].map(([u, v]) =>
          new Vector3(x + (quer ? s * halb : u * breite), y + v * h, z + (quer ? u * breite : s * halb)).applyMatrix4(this.m));
        enden.push({ n, punkte });
      }
    }
    return gable.call(this, x, y, z, w, d, h, col, o);
  };
  let geo;
  try {
    geo = kit.geo(name, fern);
  } finally {
    Bau.prototype.gable = gable;
  }
  assert.ok(enden.length, 'Kein Satteldach geprüft an ' + name);
  const teile = Object.values(geo).filter(g => g?.isBufferGeometry).map(mesh);
  for (const { n, punkte } of enden) {
    // Auch ein vorgelagerter Treppengiebel (Amsterdam) oder ein anschließendes
    // Dach darf schließen. Erst 1,5 m hinter der Stirnseite ist es zu spät.
    if (punkte.some(p => {
      const vor = name === 'grachten' ? 3 : 1.5;
      strahl.set(p.clone().addScaledVector(n, vor), n.clone().negate());
      const hit = strahl.intersectObjects(teile)[0];
      return !hit || hit.distance > vor + 1.5;
    })) fehler.push(name + (fern ? ' fern' : ' nah') + ' – Giebel offen bei ' + punkte[0].toArray().map(v => v.toFixed(1)).join(' / '));
  }
}
// Frischer Bausatz, damit die folgenden Fensterproben alle Bauvorgänge sehen.
const giebelKit = createCityKit(W);
for (const fern of [false, true]) {
  for (const name of ['roemer', 'augsburgerRathaus', 'mainzerDom', 'neuesRathaus', 'neuschwanstein', 'festungMarienberg',
    'riesenradWien', 'kirmes', 'alsfelderRathaus', 'erfurterDomberg', 'frauenkirche', 'fuldaerDom', 'grachten', 'koelnerDom', 'magdeburgerDom']) {
    pruefeGiebel(giebelKit.landmarks, name, fern);
  }
  for (const name of ['marketHall', 'farm']) pruefeGiebel(giebelKit.town, name, fern);
  // In München war auch der Streifen unter dem Giebel zwischen den Türmen offen.
  const kirche = mesh(giebelKit.landmarks.geo('frauenkirche', fern).fixed);
  const punkt = new Vector3(0, 33, -5).multiplyScalar(0.9);
  if (Math.abs(abstand([kirche], punkt, new Vector3(0, 0, 1))) > 0.01) fehler.push('München – Öffnung über dem Portal');
}

// Von oben auf die tatsächlichen Dachflächen schauen. Die oberste zählt, damit
// ein Fenster in einer Gaube nicht gegen das Hauptdach darunter geprüft wird.
function dachkante(g, name, fern) {
  const dach = [g.roof, g.fixed].filter(Boolean).map(mesh);
  const p = g.gloss.attributes.position;
  const oben = new Map();
  // Bei zusammengesetzten Höfen und Häuserzeilen fehlt eine gemeinsame Traufhöhe.
  const abY = (g.info.eaves ?? 0) - 0.6;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < abY) continue;
    const key = x + ',' + z;
    if (!oben.has(key) || y > oben.get(key).y) oben.set(key, new Vector3(x, y, z));
  }
  const ab = new Vector3(0, -1, 0);
  let raus = 0;
  let treffer = 0;
  for (const v of oben.values()) {
    strahl.set(new Vector3(v.x, g.info.h + 1, v.z), ab);
    const hit = strahl.intersectObjects(dach).find(t => t.face.normal.y > 0.1 && t.face.normal.y < 0.9999);
    if (!hit) continue;
    // Nur in der Nähe der Dachhaut messen. Weiter unten liegen z. B.
    // schräge Markisen, auf dem First kann ein Wetterhahn stehen.
    const h = v.y - hit.point.y;
    if (Math.abs(h) > 0.6) continue;
    treffer++;
    raus = Math.max(raus, h);
  }
  if (['shopBakery@sandstein', 'timberHouse1', 'townHouse4@british', 'cottage2@dutch'].includes(name)) {
    assert.ok(treffer, name + ' – keine Prüfpunkte an der Dachkante');
  }
  if (raus > 0.0005) fehler.push(name + (fern ? ' fern' : ' nah') + ' – ' + Math.round(raus * 1000) + ' mm über dem Dach');
}

// Mitschreiben, was ein Bauteil zeichnet (Code-Audit 11, Runde 61): Fenster, Türen und Schilder mit ihren Maßen, dazu
// jedes Stück Geometrie mit der Nummer der Öffnung, zu der es gehört (0: zu keiner).
function mitschrift() {
  const teil = Object.getPrototypeOf(new Bau().G);
  const alt = { tris: teil._tris, box: teil.box, rbox: teil.rbox, quad: teil.quad, rect: teil.rect, sign: teil.sign, tafel: teil.tafel };
  const alteOeffnung = {};
  const heft = { oeffnungen: [], stuecke: [], kaesten: [], schilder: [], tafeln: [], untersichten: [], vordaecher: [], zeichen: [] };
  let nummer = 0;
  let akt = 0;
  let dach = false;
  teil._tris = function (...a) {
    const von = this.p.length;
    const r = alt.tris.apply(this, a);
    if (this !== this.bau.L && this !== this.bau.W) heft.stuecke.push({ akt, dach, p: this.p, von, bis: this.p.length });
    return r;
  };
  teil.box = function (x, y, z, w, h, d, farbe, opt) {
    if (opt?.skip?.includes('f')) heft.kaesten.push({ wand: this.bau.m.elements.join(), x, y, z: z + d / 2, w, h });
    return alt.box.call(this, x, y, z, w, h, d, farbe, opt);
  };
  teil.rbox = function (x, y, z, w, h, d, ...a) {
    if (y > 2.4 && y < 4 && z > 0.5 && h < 0.5 && w > 2) heft.vordaecher.push({ x, w });
    return alt.rbox.call(this, x, y, z, w, h, d, ...a);
  };
  // (sign zeichnet ein rect, das Feld eines Schilds)
  teil.rect = function (x, y, z, w, h, farbe, opt) {
    if (heft.kaesten.length || opt?.uv) heft.schilder.push({ wand: this.bau.m.elements.join(), x, y, z, w, h, bild: !!opt?.uv });
    return alt.rect.call(this, x, y, z, w, h, farbe, opt);
  };
  teil.sign = function (x, y, z, w, key, ...a) {
    heft.tafeln.push({ m: [...this.bau.m.elements], x, y, z, w, h: w / atlasAspect(key), key });
    return alt.sign.call(this, x, y, z, w, key, ...a);
  };
  // (tafel legt den Rand in die Ebene des Bilds, ihr Feld reicht bis an seine Außenkante. Fehlt eine Seite, ist sie dort offen)
  teil.tafel = function (x, y, z, w, key, rand, farbe, o) {
    const h = alt.tafel.call(this, x, y, z, w, key, rand, farbe, o);
    const [l, r, u, ob] = Array.isArray(rand) ? rand : [rand, rand, rand, rand];
    heft.schilder.push({ wand: this.bau.m.elements.join(), x: x + (r - l) / 2, y: y - u, z, w: w + l + r, h: h + u + ob, bild: true });
    return h;
  };
  teil.quad = function (a, b, c, d, farbe, opt) {
    const von = this.p.length;
    const r = alt.quad.call(this, a, b, c, d, farbe, opt);
    if (farbe === FENSTER.untersicht) heft.untersichten.push(this.p.slice(von, von + 9));
    return r;
  };
  const oeffnung = (art, mass) => {
    alteOeffnung[art] = Bau.prototype[art];
    Bau.prototype[art] = function (...a) {
      const vorher = akt;
      akt = ++nummer;
      heft.oeffnungen.push({ art, akt, m: this.m.clone().invert().elements, ...mass(...a) });
      try {
        return alteOeffnung[art].apply(this, a);
      } finally {
        akt = vorher;
      }
    };
  };
  for (const art of ['gable', 'hip']) {
    alteOeffnung[art] = Bau.prototype[art];
    Bau.prototype[art] = function (...a) {
      const vorher = dach;
      dach = true;
      try {
        return alteOeffnung[art].apply(this, a);
      } finally {
        dach = vorher;
      }
    };
  }
  // Die Figur eines Ladenzeichens (hangIcon) hängt als einziges Teil quer zur Wand in der Höhe
  alteOeffnung.at = Bau.prototype.at;
  Bau.prototype.at = function (x, y, z, ry, fn) {
    if (!(y > 1) || Math.abs(Math.sin(ry)) < 1) return alteOeffnung.at.call(this, x, y, z, ry, fn);
    const vorher = akt;
    akt = ++nummer;
    const ab = heft.stuecke.length;
    const mitte = new Vector3(x, y, z).applyMatrix4(this.m).x;
    try {
      return alteOeffnung.at.call(this, x, y, z, ry, fn);
    } finally {
      heft.zeichen.push({ akt, mitte, teile: heft.stuecke.slice(ab) });
      akt = vorher;
    }
  };
  oeffnung('win', (x, y, w, h) => ({ x, y, w, h, z: 0.02 }));
  oeffnung('door', (x, w, h, farbe, o = {}) => ({ x, y: (o.y ?? 0) + 0.03, w, h: h - 0.03, z: 0.02 })); // (unten liegt der Boden der Veranda an)
  oeffnung('board', (x, y, w, key, o = {}) => ({ x, y, w, h: w / atlasAspect(key), z: (o.out ?? 0.09) + 0.006 }));
  heft.leeren = () => ['oeffnungen', 'stuecke', 'kaesten', 'schilder', 'tafeln', 'untersichten', 'vordaecher', 'zeichen'].forEach(k => { heft[k].length = 0; });
  heft.zu = () => {
    Object.assign(teil, { _tris: alt.tris, box: alt.box, rbox: alt.rbox, rect: alt.rect, quad: alt.quad, sign: alt.sign, tafel: alt.tafel });
    Object.assign(Bau.prototype, alteOeffnung);
  };
  return heft;
}

// Sprossen eines breiten Glasfelds und das niedrige Eisengitter vor einem bodentiefen Fenster (Paris) gehören zum Fenster,
// auch wenn das Haus sie nach ihm zeichnet: Stäbe bis 8 cm, die ganz in seinem Umriss samt Rahmen dicht an der Scheibe
// liegen. Eine Regenrinne, ein Balken oder ein Balkongeländer ist breiter oder reicht über das Fenster hinaus.
function gehoertDazu({ m, x, y, w, h }, { p, von, bis }) {
  const [lx, ly, lz] = [0, 1, 2].map(a => {
    const l = [];
    for (let i = von; i < bis; i += 3) l.push(m[a] * p[i] + m[a + 4] * p[i + 1] + m[a + 8] * p[i + 2] + m[a + 12]);
    return [Math.min(...l), Math.max(...l)];
  });
  return Math.min(lx[1] - lx[0], ly[1] - ly[0]) < 0.081 && lz[1] < 0.15
    && lx[0] > x - w / 2 - 0.15 && lx[1] < x + w / 2 + 0.15 && ly[0] > y - 0.15 && ly[1] < y + h + 0.15;
}

// Fremde Bauteile in der Öffnung o oder bis 30 cm davor: ihre Fläche als Anteil der Öffnung. Ein Dach, ein Balkon oder
// eine Markise weiter vorn verdeckt das Fenster von der Straße aus nicht oder mit Absicht.
function davor(o, stuecke) {
  const { m } = o;
  const grenzen = [[2, 1, o.z], [2, -1, o.vorn ?? 0.3], [0, 1, o.x - o.w / 2], [0, -1, o.x + o.w / 2], [1, 1, o.y], [1, -1, o.y + o.h]];
  let summe = 0;
  for (const t of stuecke) {
    if (t.akt === o.akt || (t.dach && (o.art === 'win' || o.art === 'door'))) continue; // (eine Traufe vor dem Fenster schaut man von unten vorbei)
    for (let i = t.von; i < t.bis; i += 9) {
      let poly = [0, 3, 6].map(k => {
        const [x, y, z] = [t.p[i + k], t.p[i + k + 1], t.p[i + k + 2]];
        return [0, 1, 2].map(a => m[a] * x + m[a + 4] * y + m[a + 8] * z + m[a + 12]);
      });
      if (grenzen.some(([a, s, c]) => poly.every(q => s * q[a] <= s * c))) continue;
      if (o.art === 'win' && gehoertDazu(o, t)) break;
      for (const [a, s, c] of grenzen) {
        poly = poly.flatMap((q, k) => {
          const r = poly[(k + 1) % poly.length];
          const [u, v] = [s * (q[a] - c), s * (r[a] - c)];
          const n = u >= 0 ? [q] : [];
          return u >= 0 !== v >= 0 ? [...n, q.map((w, b) => w + ((r[b] - w) * u) / (u - v))] : n;
        });
      }
      for (let k = 1; k + 1 < poly.length; k++) {
        const [a, b] = [poly[k], poly[k + 1]].map(q => q.map((w, c) => w - poly[0][c]));
        summe += Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2;
      }
    }
  }
  return summe / (o.w * o.h);
}

// Was in der Figur eines Ladenzeichens steckt, als Anteil ihrer Breitseite: ein Balkon, eine Loggia, ein Vordach oder das
// Fallrohr. Ihr Ausleger und ihr Stab liegen in der Ebene durch ihren Haken, höchstens 5 cm dick.
function imZeichen({ akt, mitte, teile }, stuecke) {
  const umfang = l => [0, 1, 2].map(k => l.flatMap(t => t.p.slice(t.von, t.bis).filter((_, i) => i % 3 === k))).map(v => [Math.min(...v), Math.max(...v)]);
  const [[x0, x1], [y0, y1], [z0, z1]] = umfang(teile);
  const fremd = stuecke.filter(t => t.akt !== akt && umfang([t])[0].some(x => Math.abs(x - mitte) > 0.051));
  const einheit = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  return davor({ art: 'zeichen', akt, m: einheit, x: (x0 + x1) / 2, y: y0, w: x1 - x0, h: y1 - y0, z: z0, vorn: z1 }, fremd);
}

// Augen im Wagen, in den Koordinaten des Hauses: Häuser rechts stehen 7,4 m, links 9,7 m neben dem Fahrer, der Gehweg
// liegt 12 cm über ihrem Fuß (layout.js). Je Seite aus drei Entfernungen.
const AUGEN = [8.03, 14.07, 26.1].map(x => [-x, 1.2, 7.41]).concat([10.07, 17.03, 30.1].map(x => [x, 1.2, 9.71]));
// Bahnhof, Rathaus und Markthalle stehen nur hinter dem Platz am Brunnen, 23 oder 31 m neben dem Fahrer.
const PLATZ = new Set(['station', 'townHall', 'marketHall']);
const AUGEN_PLATZ = [23.4, 31.4].flatMap(z => [8, 14, 26].map(x => [-x, 1.2, z]));
// Diese drei stehen in keinem Ort.
const KEIN_ORT = new Set(['parkingGarage', 'chargePark', 'busShelter']);

// Vom Schild s an der Front: der Anteil, den der Fahrer sieht, von der schlechtesten der sechs Stellen aus. Vordach und
// Dachkante liegen weiter vorn als 30 cm und verdecken es doch, weil er von unten schaut. Nur Vorderseiten verdecken.
function sicht({ m, x, y, z, w, h }, tris, augen) {
  if (m[10] < 0.99) return 1; // (Seitenwand)
  const frei = augen.map(auge => {
    let n = 0;
    for (let i = 0; i < 24; i++) {
      const q = [x + w * (((i % 8) + 0.5) / 8 - 0.5), y + (h * (Math.floor(i / 8) + 0.5)) / 3, z + 0.004];
      const p = [0, 1, 2].map(k => m[k] * q[0] + m[k + 4] * q[1] + m[k + 8] * q[2] + m[k + 12]);
      const d = auge.map((v, k) => v - p[k]);
      const verdeckt = tris.some(t => {
        const nd = t.n[0] * d[0] + t.n[1] * d[1] + t.n[2] * d[2];
        if (nd < 1e-9) return false;
        const l = t.n.reduce((a, v, k) => a + v * (t.p[0][k] - p[k]), 0) / nd;
        if (l < 0.0015 || l > 0.999) return false;
        const r = p.map((v, k) => v + l * d[k]);
        return t.p.every((a, k) => {
          const [u, v] = [t.p[(k + 1) % 3], r].map(c => c.map((e, j) => e - a[j]));
          return (u[1] * v[2] - u[2] * v[1]) * t.n[0] + (u[2] * v[0] - u[0] * v[2]) * t.n[1] + (u[0] * v[1] - u[1] * v[0]) * t.n[2] >= 0;
        });
      });
      if (!verdeckt) n++;
    }
    return n / 24;
  });
  return Math.min(...frei);
}

function hausteile(heft, name, fern, g) {
  const wer = name + (fern ? ' fern' : ' nah');
  const tris = flaechen(g);
  const f = flimmern(tris, AUGEN, STREET.top);
  if (f.px >= 1 && !KEIN_ORT.has(name)) fehler.push(`${wer} – ${Math.round(f.px)} Bildpunkte flimmern, zwei Flächen in derselben Ebene bei ${f.wo}`);
  // Ohne das Schaufenster der Bank (davor steht der Geldautomat) und ohne die Ladenschilder (hinter Balkon und Loggia).
  const laden = /^(shop|oldTown)/.test(name);
  for (const o of heft.oeffnungen) {
    if (KEIN_ORT.has(name) || (laden && o.art === 'board') || (name.startsWith('shopBank') && o.h === 1.7)) continue;
    const a = davor(o, heft.stuecke);
    if (a > 0.05) fehler.push(`${wer} – ${{ win: 'Fenster', door: 'Tür', board: 'Schild' }[o.art]} bei ${o.x.toFixed(2)} / ${o.y.toFixed(2)}: ein fremdes Bauteil darin oder dicht davor (${(a * 100).toFixed(0)} %)`);
  }
  for (const s of laden || KEIN_ORT.has(name) ? [] : heft.tafeln) {
    const a = sicht(s, tris, PLATZ.has(name) ? AUGEN_PLATZ : AUGEN);
    if (a < 0.8) fehler.push(`${wer} – Schild „${s.key}“: Der Fahrer sieht nur ${(a * 100).toFixed(0)} % davon, den Rest verdeckt das Haus`);
  }
  for (const z of laden ? heft.zeichen : []) {
    zeichen++;
    if (imZeichen(z, heft.stuecke) > 0) fehler.push(`${wer} – in der Figur am Laden steckt ein anderes Bauteil`);
  }
  // Kästen ohne Vorderseite hinter einem Schild: Ein Feld (Schild oder Rahmen) muss sie ganz schließen, sonst scheint daneben der Himmel durch.
  for (const k of heft.kaesten) {
    const vorn = heft.schilder.filter(s => k.wand === s.wand && Math.abs(k.z - s.z) < 0.03 && Math.abs(k.x - s.x) < (k.w + s.w) / 2 - 0.05 && Math.abs(k.y - s.y) < 0.3);
    // (auf dem Dach stehen drei Tafeln nebeneinander: Zusammen müssen sie ihn von links bis rechts schließen)
    let bis = k.x - k.w / 2;
    for (const s of vorn.filter(s => k.y > s.y - 0.001 && k.y + k.h < s.y + s.h + 0.001).sort((a, b) => a.x - a.w / 2 - b.x + b.w / 2)) if (s.x - s.w / 2 < bis + 0.001) bis = Math.max(bis, s.x + s.w / 2);
    const zu = bis > k.x + k.w / 2 - 0.001;
    if (vorn.some(s => s.bild) && !zu) fehler.push(`${wer} – hinter dem Schild bei ${k.x.toFixed(2)} / ${k.y.toFixed(2)} steht ein Kasten ohne Vorderseite über: Lücke zum Himmel`);
  }
  // Ein Vordach (Büro, Hotel) hängt über einer Tür.
  const tueren = heft.oeffnungen.filter(o => o.art === 'door');
  if (tueren.length && heft.vordaecher.some(v => !tueren.some(t => Math.abs(t.x - v.x) + t.w / 2 < v.w / 2))) fehler.push(wer + ' – Vordach neben der Tür');
  // Normale nach oben: Die Vorderseite der Untersicht liegt unter den Ziegeln, von der Straße aus fehlt sie.
  if (heft.untersichten.some(([ax, , az, bx, , bz, cx, , cz]) => (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 1e-6)) fehler.push(wer + ' – Untersicht des Dachs zeigt nach oben');
}

// Bei einzelnen Fenstern muss die Mitte frei sein. Bei einem Fensterband darf ein
// Wandstreifen vor der Mitte liegen, aber ein Drittel des Glases muss frei bleiben.
function scheibeVerdeckt(f, haus) {
  const zu = punkt => abstand(haus, punkt, f.normal) >= -0.0005;
  if (!f.band) return zu(f.punkt);
  let frei = 0;
  for (const punkt of f.band) if (!zu(punkt) && ++frei >= 21) return false;
  return true;
}

// Direkt beim Bau alle regionalen Varianten mitnehmen. In lokalen Wandkoordinaten
// vergleichen, auch wenn die Fenster beim Umschalten auf die Fernform etwas vorrücken.
function hausfassaden() {
  const teil = Object.getPrototypeOf(new Bau().G);
  const heft = mitschrift();
  const { quad, rect } = teil;
  const { door, glasband } = Bau.prototype;
  let imBand = false, baender = 0;
  const typen = new Set();
  const wand = b => b.m.elements.join(',');
  let balken, fenster, oberlicht;
  let scheiben = 0, tueren = 0, fugen = 0;
  const gleicheEcke = (a, b) => a.every((v, i) => Math.fround(v) === Math.fround(b[i]));
  try {
    teil.quad = function (a, b, c, d, farbe, opt) {
      if (this === this.bau.G && farbe === PAL.timber) balken.push({ w: wand(this.bau), p: [a, b, c, d] });
      return quad.call(this, a, b, c, d, farbe, opt);
    };
    // glasband fasst gleich beleuchtete Felder zu einer Scheibe zusammen. Am
    // Maß allein lassen sich solche Stücke und einzelne Fenster nicht unterscheiden.
    Bau.prototype.glasband = function (...args) {
      imBand = true;
      try {
        return glasband.apply(this, args);
      } finally {
        imBand = false;
      }
    };
    // Nur die Scheiben aus win, winA und glasband haben das Merkmal licht (auch bei false).
    // So zählen etwa Eckbretter aus demselben Material nicht als Glas.
    teil.rect = function (x, y, z, w, h, farbe, opt) {
      if (this === this.bau.G && opt?.licht !== undefined) {
        const l = x - w / 2;
        const r = x + w / 2;
        fenster.push({
          w: wand(this.bau), p: [[l, y], [r, y], [r, y + h], [l, y + h]],
          punkt: new Vector3(x, y + h / 2, z).applyMatrix4(this.bau.m),
          band: imBand ? Array.from({ length: 61 }, (_, i) => new Vector3(l + (w * (i + 0.5)) / 61, y + h / 2, z).applyMatrix4(this.bau.m)) : null,
          normal: new Vector3(0, 0, 1).transformDirection(this.bau.m),
        });
      }
      return rect.call(this, x, y, z, w, h, farbe, opt);
    };
    Bau.prototype.door = function (x, w, h, farbe, opt) {
      // Einen Zentimeter unter der Oberkante des Rahmens über dem Oberlicht.
      if (opt?.light && !this.lod) oberlicht.push(new Vector3(x, (opt.y ?? 0) + h + 0.42 + (opt.fw ?? 0.1) - 0.01, 0).applyMatrix4(this.m));
      return door.call(this, x, w, h, farbe, opt);
    };
    // Gegenprobe an echten Scheiben. Früher genügte ein Spalt von 2 cm in der
    // Mitte. Die Breite allein unterscheidet Fenster und Band nicht.
    const verdeckt = (band, w, frei) => {
      fenster = [];
      balken = [];
      heft.leeren();
      const b = new Bau();
      if (band) b.glasband(0, 1, 0.05, w, 2, PAL.glass, 5, { licht: false });
      else b.win(0, 1, w, 2);
      if (frei === 'Spalt') {
        for (const s of [-1, 1]) b.F.box(s * (w / 4 + 0.005), 0, 0.08, w / 2 - 0.01, 4, 0.04, PAL.frame);
      } else {
        const streifen = w * (61 - frei) / 61;
        b.F.box((streifen - w) / 2, 0, 0.08, streifen, 4, 0.04, PAL.frame);
      }
      assert.equal(fenster.length, 1);
      return scheibeVerdeckt(fenster[0], [mesh(b.done({}).fixed)]);
    };
    assert.ok(verdeckt(true, 6, 'Spalt'));
    assert.ok(verdeckt(true, 6, 20));
    assert.ok(!verdeckt(true, 6, 21));
    assert.ok(!verdeckt(true, 2.4, 21));
    assert.ok(verdeckt(false, 6, 21));

    for (const name of town.list()) for (const fern of [false, true]) {
      balken = [];
      fenster = [];
      oberlicht = [];
      heft.leeren();
      const g = town.geo(name, fern);
      if (g) hausteile(heft, name, fern, g);
      if (!g || !fenster.length) continue;
      if (g.info.eaves || balken.length) dachkante(g, name, fern);
      const haus = [g.fixed, g.tint].filter(Boolean).map(mesh);
      scheiben += fenster.length;
      for (const f of fenster) if (f.band) baender++;
      if (fenster.some(f => scheibeVerdeckt(f, haus))) fehler.push(name + ' – Wand vor Scheibe ' + (fern ? 'fern' : 'nah'));
      for (const punkt of oberlicht) {
        const n = new Vector3(0, 0, 1);
        const rahmen = abstand([mesh(g.gloss)], punkt, n);
        if (abstand(haus, punkt, n) >= rahmen - 0.0005) fehler.push(name + ' – Gesims im Türrahmen');
        tueren++;
      }
      if (!balken.length) continue;
      typen.add(name);
      // Durchgehende waagerechte Balken ober- und unterhalb einer Fuge
      // brauchen dieselben Eckpunkte, auch an der Schwelle des Giebels.
      const riegel = balken.filter(({ p: [a, b] }) => a[1] === b[1] && a[0] < 0 && b[0] > 0);
      for (const { w, p: [a, b] } of riegel) {
        const unten = riegel.find(r => r.w === w && Math.abs(r.p[2][1] - a[1]) < 1e-6);
        if (!unten) continue;
        fugen++;
        if (!gleicheEcke(a, unten.p[3]) || !gleicheEcke(b, unten.p[2])) {
          fehler.push(name + (fern ? ' fern' : ' nah') + ' – versetzte Balkenkanten auf ' + a[1].toFixed(2) + ' m Höhe');
        }
      }
      const treffer = fenster.filter(f => balken.some(b => b.w === f.w && schnitt(b.p, f.p)));
      if (treffer.length) fehler.push(name + (fern ? ' fern' : ' nah') + ' – Balken in ' + treffer.length + ' Fenstern');
    }
  } finally {
    teil.quad = quad;
    teil.rect = rect;
    Bau.prototype.door = door;
    Bau.prototype.glasband = glasband;
    heft.zu();
  }
  assert.ok(typen.has('timberHouse1') && typen.has('timberHouse2') && typen.has('inn') && [...typen].some(t => t.endsWith('@fachwerk')));
  assert.ok(baender > 0 && scheiben > baender && tueren && fugen && zeichen > 300);
  console.log(typen.size + ' Fachwerktypen, ' + fugen + ' Balkenfugen, ' + scheiben + ' Scheiben (davon ' + baender + ' aus Glasbändern), ' + tueren + ' Oberlichter und ' + zeichen + ' Ladenzeichen geprüft');
}

function dreiecke(geo, pruefe) {
  const p = geo.attributes.position;
  const punkt = i => {
    const j = geo.index ? geo.index.getX(i) : i;
    return [p.getX(j), p.getY(j), p.getZ(j)];
  };
  for (let i = 0; i < (geo.index ?? p).count; i += 3) pruefe([punkt(i), punkt(i + 1), punkt(i + 2)]);
}

hausfassaden();
// Die beschriftete Fläche am fertigen Haus über ihr Feld im Atlas finden.
// Auch den unteren Rand aus Fahrerhöhe prüfen, den ein Vordach von vorn frei lässt.
function tafel(name, feld, fern, seite = 1) {
  const g = town.geo(name, fern);
  const teile = [g.gloss, g.tint, g.fixed, g.roof].filter(Boolean).map(mesh);
  const { position, normal, uv } = g.gloss.attributes;
  const [u, v, bisU, bisV] = atlasUV(feld);
  const ecken = [], rest = [];
  for (let i = 0; i < position.count; i++) {
    const aufschrift = normal.getZ(i) * seite > 0.99 && uv.getX(i) >= u && uv.getX(i) <= bisU && uv.getY(i) >= v && uv.getY(i) <= bisV;
    (aufschrift ? ecken : rest).push(new Vector3().fromBufferAttribute(position, i));
  }
  const ort = name + ' ' + feld + (fern ? ' fern' : ' nah') + (seite < 0 ? ' hinten' : '');
  assert.ok(ecken.length >= 4, ort + ' fehlt');
  // Bei offenen Kästen bildet das Schild selbst den Deckel. Zwischen seinen
  // Ecken und den Seitenwänden darf kein Spalt zum Himmel bleiben.
  if (['s:hotel', 's:kaufhaus', 'y:bus'].includes(feld) && ecken.some(p => !rest.some(q => q.equals(p)))) {
    fehler.push(ort + ' – Schild schließt den Kasten nicht');
  }
  const box = new Box3().setFromPoints(ecken);
  const mitte = box.getCenter(new Vector3());
  const rechts = STREET.curbR + STREET.pave - STREET.eye;
  const links = STREET.eye - STREET.curbL + STREET.pave;
  for (const d of [0, rechts, links]) {
    const verdeckt = (u, v) => {
      const ziel = new Vector3().lerpVectors(box.min, box.max, u);
      ziel.y = box.min.y + v * (box.max.y - box.min.y);
      const auge = d ? new Vector3(mitte.x, STREET.eyeY, seite * d) : ziel.clone().add(new Vector3(0, 0, seite * 5));
      strahl.set(auge, ziel.clone().sub(auge).normalize());
      const hit = strahl.intersectObjects(teile)[0];
      return !hit || hit.point.distanceTo(ziel) > 0.002;
    };
    if ([0.02, 0.2, 0.5, 0.8, 0.98].some(x => [0.01, 0.25, 0.5, 0.75, 0.99].some(y => verdeckt(x, y)))) {
      fehler.push(ort + ' – verdeckt ' + (d ? 'aus ' + d.toFixed(1) + ' m' : 'von vorn'));
    }
  }
}
for (const fern of [false, true]) {
  tafel('fireStation', 's:feuerwehr', fern);
  tafel('townHall', 's:rathaus', fern);
  tafel('marketHall', 's:markthalle', fern);
  tafel('chargePark', 's:cafe', fern);
  tafel('cinema', 's:kino', fern);
  tafel('hotel', 'hotel', fern);
  tafel('hotel', 's:hotel', fern);
  tafel('deptStore', 's:kaufhaus', fern);
  tafel('busShelter', 'y:bus', fern);
  tafel('busShelter', 'y:bus', fern, -1);
}

// Quer durch die Mitte der Aufschrift schauen. Auf der Litfaßsäule zählt
// jede einzelne Sehne des Plakats, denn die Ecken allein liegen immer außen.
function aufschrift(name, feld, fern, seite = 0) {
  const g = street.geo(name, fern);
  const { position, normal, uv } = g.gloss.attributes;
  const [u, v, bisU, bisV] = atlasUV(feld);
  const kante = new Map();
  let oben = -Infinity;
  for (let i = 0; i < position.count; i++) {
    if (uv.getX(i) < u || uv.getX(i) > bisU || (seite && normal.getZ(i) * seite < 0.99)) continue;
    if (uv.getY(i) === v) kante.set(uv.getX(i), new Vector3().fromBufferAttribute(position, i));
    if (uv.getY(i) === bisV) oben = Math.max(oben, position.getY(i));
  }
  const ort = name + ' ' + feld + (fern ? ' fern' : ' nah') + (seite < 0 ? ' hinten' : '');
  const punkte = [...kante].sort(([a], [b]) => a - b).map(([, p]) => p);
  assert.ok(punkte.length >= 2 && Number.isFinite(oben), ort + ' fehlt');
  const traeger = mesh(g.fixed);
  for (let i = 1; i < punkte.length; i++) for (let j = 0; j <= 16; j++) {
    const ziel = punkte[i - 1].clone().lerp(punkte[i], j / 16);
    ziel.y = (ziel.y + oben) / 2;
    const n = seite ? new Vector3(0, 0, seite) : new Vector3(ziel.x, 0, ziel.z).normalize();
    strahl.set(ziel.clone().addScaledVector(n, 0.2), n.negate());
    if (strahl.intersectObject(traeger)[0]?.distance < 0.2 - 0.0001) {
      fehler.push(ort + ' – Träger verdeckt die Aufschrift');
      return;
    }
  }
}
for (const fern of [false, true]) {
  for (const seite of [-1, 1]) {
    aufschrift('busStop', 'y:bus', fern, seite);
    aufschrift('tramStop', 'y:bus', fern, seite);
    aufschrift('tramStop', 'y:tram', fern, seite);
  }
  for (const feld of ['p:fest', 'p:live', 'p:floh']) aufschrift('adColumn', feld, fern);

  // Vom Gehweg sieht man unter die Kästen. Neben dem Mast prüfen, damit
  // der Pfosten selbst keine fehlende Unterseite verdecken kann.
  const unten = new Vector3(0, -1, 0);
  function boden(name, teil, x, y, z) {
    const d = abstand([mesh(street.geo(name, fern).fixed)], new Vector3(x, y, z), unten);
    if (Math.abs(d) > 0.001) fehler.push(name + (fern ? ' fern' : ' nah') + ' – ' + teil + ' unten offen');
  }
  boden('busStop', 'H', 0.14, 2.28, 0);
  boden('busStop', 'Fahrplan', 0.14, 1.15, 0.06);
  boden('tramStop', 'H', -2.5, 2.36, 0.45);
  boden('tramStop', 'Tram', -2.5, 1.86, 0.45);
  boden('tramStop', 'Fahrplan', -2.5, 1.15, 0.51);
  boden('tramStop', 'Dachbalken', 1, 2.42, 0.62);
  boden('tramStop', 'Anzeige', -0.6, 2.06, 0.5);
  boden('tramStop', 'Überstand am Fahrkartenautomaten', 2.65, 1.6, 0.515);

  const f = flimmern(flaechen(street.geo('recycling', fern)), AUGEN);
  if (f.px >= 1) fehler.push('Recyclingcontainer – Aufdruck flimmert bei ' + f.wo);
}

// Laubengang vor der zurückgesetzten Fassade. Der Gehweg läuft unter ihm weiter.
for (const fern of [false, true]) {
  const laube = town.geo('shopBakery@laube', fern);
  const boden = abstand([mesh(laube.fixed)], new Vector3(0.15, STREET.top, -0.3), new Vector3(0, 1, 0));
  if (boden <= 0.001) fehler.push('Laubengang auf Gehweghöhe');

  // Augsburger Rathaus. Blick auf die Mitte des Adlers im Dreiecksgiebel.
  const augsburg = landmarks.geo('augsburgerRathaus', fern);
  const n = new Vector3(0, 0, 1);
  const punkt = new Vector3(7, 37, -0.9).multiplyScalar(0.85);
  if (abstand([mesh(augsburg.gloss)], punkt, n) <= abstand([mesh(augsburg.fixed)], punkt, n) + 0.001) fehler.push('Adler in Giebelwand');
}
// Die acht Fenster in der steinernen Glocke der Frauenkirche und darüber die acht Luken.
const dresden = landmarks.geo('frauenkircheDresden');
const glas = mesh(dresden.gloss);
const trommel = mesh(dresden.fixed);
for (let i = 0; i < 8; i++) for (const [y, r] of [[47.8, 12.2], [57, 9.3]]) {
  const a = i * Math.PI / 4;
  const n = new Vector3(Math.sin(a), 0, Math.cos(a));
  const punkt = new Vector3(0, y, -24).addScaledVector(n, r).multiplyScalar(0.8);
  if (abstand([glas], punkt, n) <= abstand([trommel], punkt, n)) fehler.push(`Verdecktes Fenster in der Kuppel, Seite ${i}, Höhe ${y}`);
}

// Der Dachreiter steht im First. Alle drei Bogenfenster müssen auf seinen Wänden sitzen.
const rathaus = town.geo('townHall');
const seiten = new Set();
dreiecke(rathaus.gloss, ecken => {
  for (const [x, y, z] of ecken) {
    if (y < 15.6 || y > 17.1) continue;
    const dz = z + rathaus.info.d / 2;
    seiten.add(Math.abs(dz) > 1.03 ? 'frei' : Math.abs(x) > 0.9 ? Math.sign(x) : dz > 0.9 ? 'vorn' : 'innen');
  }
});
if (seiten.size !== 3 || ![1, -1, 'vorn'].every(s => seiten.has(s))) fehler.push('Rathausfenster am Dachreiter – ' + [...seiten]);

for (const fern of [false, true]) {
  // Frauenkirche: Die dunklen Steinfelder dürfen sich keine Fläche mit den Fenstern teilen.
  const kirche = landmarks.geo('frauenkircheDresden', fern).gloss;
  for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    // Modellmaßstab 0,8. Vom Mittelpunkt z = -24 bis zu den Scheiben sind es 21,03.
    const wand = [];
    dreiecke(kirche, ecken => {
      if (ecken.every(([x, y, z]) => y < 27 * 0.8 && Math.abs(x * nx + (z + 24 * 0.8) * nz - 21.03 * 0.8) < 0.001)) {
        wand.push(ecken.map(([x, y, z]) => [x * nz - z * nx, y]));
      }
    });
    assert.ok(wand.length > 10);
    if (wand.some((a, i) => wand.slice(i + 1).some(b => schnitt(a, b)))) {
      fehler.push(`Dresden – überlagerte Fenster an Wand ${nx}/${nz} ${fern ? 'fern' : 'nah'}`);
    }
  }

  // Maison Carrée: Ein waagerechter Schnitt durch die Vorhalle muss sechs
  // voneinander getrennte Säulenschäfte ergeben (Vorlage in plan/ORTE.md).
  const x = [];
  dreiecke(landmarks.geo('platz-Nîmes', fern).fixed, ecken => {
    if (ecken.some(p => p[1] < 8) && ecken.some(p => p[1] >= 8) && ecken.every(p => p[2] > -4 && p[0] < 7)) {
      for (const p of ecken) x.push(p[0]);
    }
  });
  x.sort((a, b) => a - b);
  const n = x.filter((v, i) => !i || v - x[i - 1] > 0.7).length;
  if (n !== 6) fehler.push('Nîmes – ' + n + ' statt sechs Säulen ' + (fern ? 'fern' : 'nah'));

  // Burg Maienfels: An der geneigten Mauer muss jede Scharte unten und oben
  // knapp vor dem Stein liegen. In der Fernform bleiben nur die am Eckturm.
  const burg = landmarks.geo('platz-Wüstenrot', fern);
  const stein = mesh(burg.fixed);
  const scharten = mesh(burg.gloss);
  const vorn = new Vector3(0, 0, 1);
  const pruefeScharte = (x, y, z, h, normal = vorn) => {
    const abstaende = [y + 0.01, y + h - 0.01].map(hoehe => {
      const punkt = new Vector3(x + 2.5, hoehe, z); // Burg rechts neben der 5 m breiten Tanne
      return abstand([scharten], punkt, normal) - abstand([stein], punkt, normal);
    });
    if (!abstaende.every(d => d > 0.003 && d < 0.03) || Math.abs(abstaende[0] - abstaende[1]) > 0.001) {
      fehler.push(`Maienfels ${fern ? 'fern' : 'nah'} – Scharte bei ${x}/${y}, Abstand zum Stein unten/oben in mm: ${abstaende.map(d => (1000 * d).toFixed(1)).join('/')}`);
    }
  };
  if (!fern) for (const [x, y] of [[-3.6, 5.4], [0.3, 5.6], [6.2, 5.2]]) pruefeScharte(x, y, -3.84, 1.1);
  for (const y of [3.4, 6.6]) pruefeScharte(10.2, y, -2.86, 1.3);
  const rechts = new Vector3(1, 0, 0);
  pruefeScharte(12.9, 5.4, -5.6, 0.36, rechts);

  // Die Steine ersetzen die glatte Fläche. Ein Querschnitt durch die Mauer
  // darf keine Lücken haben und muss mehrere Steinfarben zeigen.
  const pruefeSteine = (name, punkt, richtung, normal) => {
    const farben = new Set();
    for (let i = 0; i < 40; i++) {
      const start = punkt.clone().addScaledVector(richtung, 0.12 * i);
      strahl.set(start, normal.clone().negate());
      const treffer = strahl.intersectObject(stein)[0];
      if (!treffer || treffer.distance > 0.6) {
        fehler.push('Maienfels – Loch in ' + name + ' bei ' + start.toArray());
        return;
      }
      farben.add(burg.fixed.attributes.color.getX(treffer.face.a));
    }
    if (farben.size < 3) fehler.push('Maienfels – kein Steinverband an ' + name + (fern ? ' fern' : ' nah'));
  };
  pruefeSteine('Ringmauer', new Vector3(-1.9, 4.1, -3.4), rechts, vorn);
  pruefeSteine('Turmseite', new Vector3(15.7, 4.1, -8), vorn, rechts);
}
assert.equal(fehler.length, 0, fehler.join('\n'));
