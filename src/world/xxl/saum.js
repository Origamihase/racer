// Der Saum der Straßen: Grasbüschel und Wiesenblumen (gras.js) neben Autobahn, Rampen und Landstraßen (22.12.2026).
//
// Zu sehen ist ein Büschel nur bis FERN Meter vom Auge, danach ist es auf nichts geschrumpft. Geplant und gelegt wird
// deshalb nur, was gleich in Reichweite kommt: Beete von BEET Metern Straße, von HINTER Metern hinter dem Wagen bis VOR
// Metern davor. Kommt eins dazu, liegt es noch jenseits von FERN, es taucht also nichts auf. Zuerst stand das Gras im
// Bewuchs der Stücke und der Szenerie, bis zum Horizont: Das Füllen ihrer Puffer dauerte dann fünfmal so lang (im Mittel
// 5,9 statt 1,2 ms, höchstens 17,8 ms, gemessen ohne Grafik) – ein Ruckler je Stück Strecke für Gras, das niemand sieht.
//
// Jedes Beet rechnet seine Lagen und Farben ein einziges Mal, höchstens eins je Bild; rückt der Wagen weiter, werden nur
// die fertigen Zahlen der übrigen Beete hintereinander kopiert (Satz.lege). Je Rahmen (frames.js) gibt es einen Satz: ein
// InstancedMesh für das Gras, eins je Form der Blumen (kit/wiesenblumen.js), die Beete sind ihre Reihen (rowcull.js). Die
// Autobahn plant hier wie die Straßen abseits, die Szenerie sagt nur, wo Platz ist (scenery.js grasFrei). Was blüht, richtet
// sich nach der Gegend (wiesenflor.js); auf kargem Boden stehen auch die Grasbüschel weiter auseinander.
import * as THREE from 'three';
import { mulberry32, hashString, ohneWurf } from '../../util.js';
import { FERN, FORMEN, grasGeo, grasMaterial, grasRand, grasMitte, grasFuss } from '../gras.js';
import { BLUMENFORMEN, blumenGeo } from '../kit/wiesenblumen.js';
import { ONCOMING, MEDIAN_X } from '../road.js';
import { ROAD } from '../../textures.js';
import { SEG } from '../scenery.js';
import { WIND_TAKT_Z } from '../wind.js';
import { RowCull, cullByRows } from '../rowcull.js';
import { VERGE } from './querschnitt.js';
import { buschblueht } from '../jahreszeit.js';
import { JAHRESFORMEN, buschBluete, grundform } from './pflanzen.js';
import { PROP, STRIDE } from './forest.js';
import { Bodenfarbe } from './bodenfarbe.js';
import { wiesenflor } from './wiesenflor.js';

export const BEET = 12.5;
export const VOR = FERN + 14;
/** So weit (m) neben dem Wagen darf der Asphalt einer anderen Straße liegen, und doch ist Gras an ihr zu sehen: Horste stehen
 *  bis 21 m neben ihm (gras.js grasRand, ab dem Rand des Banketts). (Code-Audit 11, R84-A184: gerechnet war mit 14, an einer
 *  neuen Stelle kam dort ein Büschel ein paar Bilder später) */
export const SEITE = FERN + 22;
export const HINTER = 40;
// Bäume, Büsche und Findlinge bis so weit neben dem Rand bekommen Gras um ihren Fuß; so dick ist er in der Größe der
// Geometrie (kit/baeume.js, kit/baumarten.js: Wurzelanlauf der Stämme; Laub der Büsche und Rand der Steine am Boden).
// Was selbst Bodenbewuchs ist (Farn, Heide, Schilf, Weidenröschen), steht nicht hier und bekommt keins.
const TIEF = 12;
export const FUSS = {
  conifer: 0.44,
  decid: 0.58,
  bush: 0.95,
  kiefer: 0.36,
  buche: 0.48,
  birke: 0.26,
  weide: 0.61,
  kopfweide: 0.55,
  saeule: 0.28,
  pinie: 0.46,
  olive: 0.38,
  obst: 0.21,
  laerche: 0.36,
  totholz: 0.34,
  palme: 0.34,
  fels: 0.9,
  stumpf: 0.5,
};
for (const name of JAHRESFORMEN) FUSS[name] = FUSS[grundform(name)];
const FUSS_ART = Object.fromEntries(Object.entries(FUSS).map(([t, r]) => [PROP[t], r]));

// Was hier wächst, in der Reihenfolge der Netze: das Gras (form null), dann die Blumen nach ihrer Form
const SORTEN = [null, ...BLUMENFORMEN];
// Form, Material und Hülle je Sorte, geteilt von allen Sätzen (alle Netze hier entstehen ohneWurf: Das Gras zieht keine
// Zahl aus der Zufallsfolge des Spiels)
let teile = null;
function geteilt() {
  if (!teile) {
    teile = ohneWurf(() => {
      const mat = grasMaterial();
      return SORTEN.map((form) => (form ? blumenGeo(form) : grasGeo())).map((geo) => ({ geo, mat, ball: geo.boundingSphere }));
    });
  }
  return teile;
}

// Farben der Pläne in linearem Licht
const farben = new Map();
const _c = new THREE.Color();
function linear(hex) {
  let f = farben.get(hex);
  if (!f) farben.set(hex, (f = _c.setHex(hex).toArray()));
  return f;
}

// Hier wächst das Beet, das gerade geplant wird (immer nur eines): je Pflanze 16 Zahlen Lage und 3 Farbe, für jede Sorte.
// Als gewöhnliche Listen, Zahl für Zahl verlängert, war das ein Sechstel des Abfalls, den der Browser beim Bauen
// der Welt wieder wegräumen musste, und jedes Wegräumen hält das Bild kurz an.
const platz = SORTEN.map(() => ({ n: 0, lagen: new Float32Array(16 * 512), farben: new Float32Array(3 * 512) }));
const doppelt = (a) => {
  const b = new Float32Array(2 * a.length);
  b.set(a);
  return b;
};

/** Ein Beet: fertige Matrizen und Farben seiner Pflanzen je Sorte, längs gemessen ab ref, und ihre Hülle. */
class Beet {
  constructor(ref) {
    this.ref = ref;
    this.lagen = this.farben = null; // erst nach fertig()
    this.huelle = new RowCull();
    this.huelle.reset(1);
    for (const p of platz) p.n = 0;
  }

  /** Eine Pflanze am Rand (x, s), breit k, hoch hoch, gedreht um rot; form: die der Blume, null: Gras. */
  setze(form, x, s, k, hoch, rot, farbe) {
    const t = SORTEN.indexOf(form);
    const c = Math.cos(rot) * k;
    const d = Math.sin(rot) * k;
    const z = this.ref - s;
    const p = platz[t];
    if (p.n * 3 === p.farben.length) {
      p.lagen = doppelt(p.lagen);
      p.farben = doppelt(p.farben);
    }
    const l = p.lagen;
    const i = p.n * 16;
    l[i] = l[i + 10] = c;
    l[i + 2] = -d;
    l[i + 8] = d;
    l[i + 5] = hoch;
    l[i + 12] = x;
    l[i + 14] = z;
    l[i + 15] = 1;
    // (der Platz ist schon benutzt: auch die Nullen schreiben)
    l[i + 1] = l[i + 3] = l[i + 4] = l[i + 6] = l[i + 7] = l[i + 9] = l[i + 11] = l[i + 13] = 0;
    p.farben.set(linear(farbe), p.n * 3);
    p.n++;
    const { ball } = geteilt()[t];
    const m = ball.center;
    this.huelle.add(0, x + m.x * c + m.z * d, m.y * hoch, z - m.x * d + m.z * c, ball.radius * Math.max(k, hoch));
  }

  /** Fertig geplant: die eigenen Zahlen in passender Länge, der Platz ist wieder frei. */
  fertig() {
    this.lagen = platz.map((p) => p.lagen.slice(0, p.n * 16));
    this.farben = platz.map((p) => p.farben.slice(0, p.n * 3));
    return this;
  }

  /** Auf einen neuen Bezugspunkt umrechnen. */
  ruecke(ref) {
    const d = ref - this.ref;
    if (!d) return;
    this.ref = ref;
    for (const l of this.lagen) for (let i = 14; i < l.length; i += 16) l[i] += d;
    this.huelle.shiftZ(d);
  }

  zahl(t) {
    return this.farben[t].length / 3;
  }
}

/** Alle Beete eines Rahmens, ein Netz je Sorte. */
class Satz {
  constructor(parent) {
    this.group = ohneWurf(() => new THREE.Group());
    this.group.name = 'XXL-Saum';
    parent.add(this.group);
    this.cull = new RowCull(FORMEN);
    this.netze = SORTEN.map(() => null);
    this.sig = '';
  }

  /** Die Beete (in der Reihenfolge der Strecke) hintereinander in die Puffer; sig: ihr gemeinsamer Schlüssel. */
  lege(beete, sig, ref) {
    this.sig = sig;
    this.group.position.z = -ref;
    this.cull.reset(beete.length);
    beete.forEach((b, r) => {
      b.ruecke(ref);
      this.cull.take(r, b.huelle, 0);
    });
    for (let t = 0; t < SORTEN.length; t++) {
      const n = beete.reduce((q, b) => q + b.zahl(t), 0);
      const m = this.netz(t, n);
      if (!m) continue;
      const start = new Uint32Array(beete.length + 1);
      let at = 0;
      beete.forEach((b, r) => {
        start[r] = at;
        m.instanceMatrix.array.set(b.lagen[t], at * 16);
        m.instanceColor.array.set(b.farben[t], at * 3);
        at += b.zahl(t);
      });
      start[beete.length] = at;
      m.userData.rowStart = start;
      m.count = m.userData.rowTotal = n;
      m.visible = n > 0;
      // (hochgeladen wird nur, was gezeichnet wird)
      for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, Math.max(1, n) * w);
        a.needsUpdate = true;
      }
    }
  }

  /** Das Netz der Sorte t mit Platz für n Pflanzen; null: Es gab noch keine, und es kommt keine. */
  netz(t, n) {
    const alt = this.netze[t];
    if (alt && alt.instanceMatrix.count >= n) return alt;
    if (alt) {
      this.group.remove(alt);
      alt.dispose();
    } else if (!n) return null;
    const { geo, mat } = geteilt()[t];
    let cap = t ? 128 : 1024;
    while (cap < n) cap *= 2;
    const m = (this.netze[t] = ohneWurf(() => cullByRows(new THREE.InstancedMesh(geo, mat, cap), this.cull)));
    m.receiveShadow = true;
    m.name = t ? `XXL-Blumen ${SORTEN[t]}` : 'XXL-Gras';
    this.group.add(m);
    return m;
  }
}

/** Steht das Büschel bei (x, s) dort, wo nur der Anteil halme Platz findet? Immer dieselben, auch neu geplant. */
function steht(x, s, halme) {
  if (halme >= 1) return true;
  const w = Math.sin(x * 12.9898 + s * 78.233) * 43758.5453;
  return w - Math.floor(w) < halme;
}

/** Wo der Asphalt der Autobahn endet, links (die Gegenrichtung) und rechts. */
const bahnKante = (_s, side) => (side > 0 ? ROAD.right : ONCOMING(ROAD.right));

export class Saum {
  constructor(world) {
    this.world = world;
    this.bahn = new Map(); // Beete der gezeichneten Autobahn: Reihe → Beet
    this.bahnRahmen = -1;
    this.reihe = null;
    this.stand = -1;
    this.offen = false;
    this.ref = 0;
  }

  /** Jedes Bild (Wagen bei x, s): Rückt er ein Beet weiter oder ändern sich die Stücke, die Beete neu zusammenstellen. */
  update(s, x) {
    const reihe = Math.floor((s + VOR) / BEET);
    if (reihe === this.reihe && this.stand === this.world.abgleiche && !this.offen) return;
    this.reihe = reihe;
    this.stand = this.world.abgleiche;
    this.offen = false;
    const ort = Bodenfarbe.ort(this.world.trip.cur.sections, s);
    buschBluete(buschblueht(this.world.towns?.kalender, ort.key, ort.h));
    // Die Lagen zählen ab einem Punkt in der Nähe (höchstens 1,4 km weit: als float32 auf 0,1 mm genau). Er springt um
    // ganze Takte des Winds, damit dabei kein Halm zuckt (wind.js)
    this.ref = Math.round(s / WIND_TAKT_Z) * WIND_TAKT_Z;
    // Beide Grenzen mit der vorderen Reihe wechseln. Sonst lädt ein Straßenabgleich
    // kurz vor dem nächsten Beet für die letzte Reihe noch einmal den ganzen Saum (#549).
    const r0 = reihe - Math.ceil((VOR + HINTER) / BEET);
    const r1 = reihe;
    // je Rahmen seine Beete, dazu ihre Schlüssel (sind sie dieselben, liegt schon alles)
    const soll = new Map();
    let neu = 0;
    /** Wäre von Beet r schon etwas zu sehen? kante: die Ränder seiner Straße (die nächste Autobahn läuft oft 500 m daneben). */
    const zuSehen = (frame, r, kante) => {
      const sh = this.world.shear.get(frame);
      if (!sh || r * BEET > s + FERN) return false;
      const m = (r + 0.5) * BEET;
      const wagen = x - sh.a - sh.b * (m - s);
      return Math.max(kante(m, -1) - wagen, wagen - kante(m, 1)) < SEITE;
    };
    /** Beet r aus dem Vorrat, sonst neu geplant: ein zweites im selben Bild nur, wenn es sonst sichtbar fehlte. */
    const nimm = (frame, key, vorrat, r, kante, plane) => {
      let beet = vorrat.get(r);
      if (!beet && (!neu || zuSehen(frame, r, kante))) {
        beet = plane(r);
        if (beet) {
          vorrat.set(r, beet);
          neu++;
        }
      }
      if (!beet) {
        this.offen = true;
        return;
      }
      if (!SORTEN.some((_, t) => beet.zahl(t))) return;
      if (!soll.has(frame)) soll.set(frame, []);
      soll.get(frame).push({ key: key + '/' + r, r, beet });
    };
    for (const p of this.world.pieces.values()) {
      if (p.sec.profile === 'stadt') continue; // (dort stehen Häuser und Gehwege, kit/)
      const b = Math.min(r1, Math.ceil(p.b / BEET) - 1);
      for (let r = Math.max(r0, Math.floor(p.a / BEET)); r <= b; r++) nimm(p.frame, p.key, p.saum, r, p.rand.asphalt, (q) => this.stueck(p, q));
    }
    const v = this.world.view;
    if (v) {
      if (v.frame !== this.bahnRahmen) this.bahn.clear();
      this.bahnRahmen = v.frame;
      for (const r of this.bahn.keys()) if (r < r0 || r > r1) this.bahn.delete(r);
      for (let r = Math.max(r0, 0); r <= r1; r++) nimm(v.frame, 'ab', this.bahn, r, bahnKante, (q) => this.autobahn(q));
    }
    for (const fv of this.world.frames.byId.values()) {
      const liste = (soll.get(fv.id) || []).sort((a, b) => a.r - b.r);
      const sig = liste.map((e) => e.key).join(';');
      if ((fv.saum ? fv.saum.sig : '') === sig) continue;
      if (!fv.saum) fv.saum = new Satz(fv.track);
      fv.saum.lege(liste.map((e) => e.beet), sig, this.ref);
    }
  }

  /** Beet r eines Stücks abseits der Autobahn. */
  stueck(p, r) {
    const beet = new Beet(this.ref);
    const s0 = Math.max(p.a, r * BEET);
    const s1 = Math.min(p.b, (r + 1) * BEET);
    const { asphalt, edge, limit, blocked, gepflegt } = p.rand;
    const rnd = mulberry32(hashString(`saum${p.sec.s0}|${r}`));
    const flor = wiesenflor(Bodenfarbe.gegend([p.sec], (s0 + s1) / 2), this.world.towns?.kalender);
    const setze = (side) => (form, x, s, k, hoch, rot, farbe) => {
      const lim = limit(s, side);
      if ((side < 0 ? x < lim : x > lim) || blocked(x, s, 0.3) || !steht(x, s, flor.halme)) return;
      beet.setze(form, x, s, k, hoch, rot, farbe);
    };
    // (nicht auf Gehwegen, in Vorgärten und in Häusern)
    for (const side of [-1, 1]) {
      const pflanze = setze(side);
      grasRand(rnd, s0, s1, side, asphalt, edge, flor, (form, x, s, ...o) => gepflegt(x, s, side) || pflanze(form, x, s, ...o));
    }
    // um die Füße der Bäume und Büsche am Rand
    const L = p.props;
    for (let i = 0; i < L.length; i += STRIDE) {
      const s = L[i + 3];
      const dick = FUSS_ART[L[i]];
      if (!dick || s < s0 || s >= s1) continue;
      const x = L[i + 1];
      const side = x < asphalt(s, -1) ? -1 : 1;
      if (Math.abs(x - edge(s, side)) < TIEF) grasFuss(rnd, x, s, dick * L[i + 4], setze(side));
    }
    return beet.fertig();
  }

  /** Beet r der gezeichneten Autobahn; null: Ihre Szenerie steht dort noch nicht. */
  autobahn(r) {
    const v = this.world.view;
    const s0 = Math.max(v.s0, r * BEET);
    const s1 = Math.min(v.s1, (r + 1) * BEET);
    const beet = new Beet(this.ref);
    if (s0 >= s1) return beet.fertig();
    const sc = this.world.scenery;
    const k = Math.floor((r * BEET) / SEG);
    const frei = sc.grasFrei(k);
    if (!frei) return null;
    const rnd = mulberry32(r * 7919 + 5077);
    const flor = wiesenflor(Bodenfarbe.gegend(v.secs, (s0 + s1) / 2), this.world.towns?.kalender);
    const setze = (form, x, s, b, hoch, rot, farbe) => {
      if (frei(x, s) && steht(x, s, flor.halme)) beet.setze(form, x, s, b, hoch, rot, farbe);
    };
    const rand = (_s, side) => bahnKante(0, side) + side * VERGE;
    for (const side of [-1, 1]) grasRand(rnd, s0, s1, side, bahnKante, rand, flor, setze);
    grasMitte(rnd, s0, s1, MEDIAN_X, ROAD.left - MEDIAN_X, setze);
    sc.pflanzen(k, (x, s, gross, art) => {
      const side = x > MEDIAN_X ? 1 : -1;
      if (FUSS[art] && s >= s0 && s < s1 && Math.abs(x - rand(0, side)) < TIEF) grasFuss(rnd, x, s, FUSS[art] * gross, setze);
    });
    return beet.fertig();
  }

  /** Eine Rahmenansicht geht in den Pool zurück (frames.js): ihr Saum wird leer. */
  frei(fv) {
    if (fv.saum) fv.saum.lege([], '', 0);
  }

  /** Muster fürs Aufwärmen (main/aufwaermen.js): von jeder Sorte eine Pflanze, weit unter dem Boden. */
  muster(parent) {
    const beet = new Beet(0);
    for (const form of SORTEN) beet.setze(form, 0, 0, 1, 1, 0, 0xffffff);
    const satz = new Satz(parent);
    satz.lege([beet.fertig()], 'muster', 0);
    satz.group.position.y = -50;
    return satz;
  }
}
