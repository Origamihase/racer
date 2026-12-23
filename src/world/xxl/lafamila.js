// Vor La Famila in Gifhorn (kit/lafamila.js): der Pylon an der Straße und der Hausmeister (Wunsch des Eigentümers,
// 22.12.2026). Beide stehen hier und nicht im Ortsplan, weil sie zum Fahrer gehören: Der Markt liegt rechts hinter dem
// Brunnenplatz, und genau dort sitzen im Cockpit der Innenspiegel und das Tablet. Vom Fahrersitz ausgemessen (1280 × 720):
// Den Pylon am Anfang des Platzes liest man von 60 bis 25 m Entfernung über dem Tablet. Der Hausmeister steht dicht am
// Bordstein: 0,7 m weiter hinten deckten ihn von 35 bis 20 m die Laternen zu, danach der Innenspiegel; hier sieht man ihn
// von 45 bis 13 m ganz, auch wenn der Wagen am Zielbrunnen hält. Zur Zeit der Weihnachtsmärkte liegt dort die Parkbucht
// (marktbucht.js). Dann steht er hinter ihrem Bordstein, rechts neben dem Parkschild: Von 40 bis 19 m und vom Zielbrunnen
// aus sieht man ihn ganz, einen halben Meter weiter vorn deckte ihn dort der Pfosten des Schilds zu.
//
// Der Hausmeister ist seit dem 01.08.2019 ein Insider: „Ja, sofort die Kamera aus und sofort alles löschen! Sie löschen
// jetzt alle Frequenzen!“ (Podcast Henke’s Corner 72, youtu.be/ptA5QyqOMfQ, 2:07:28). Eine freundliche Parodie: Danach
// hat ihm jemand fünf Sterne gegeben, „der Hausmeister ist sehr nett“ (youtu.be/aVsY4G8am8Q, 10:43). Was er ruft und was
// der Chat dazu sagt, spielt game/lafamila.js.
import * as THREE from 'three';
import { places } from '../../map/graph.js';
import { STREET } from '../kit/layout.js';
import { PAL, Bau, compose, textPanel } from '../kit/citycore.js';
import { armGeometries, armMass, HAUSMEISTER } from '../kit/people.js';
import { LAFAMILA_ORT, leuchtet } from '../kit/lafamila.js';
import { FARBEN, nameszug, parkplatzZeile } from '../../models/lafamila.js';
import { SCHRIFTEN, setze } from '../../schriftsatz.js';
import { ohneWurf } from '../../util.js';
import { squareOf, startPlatz, buchtOf } from './plan.js';
import { BUCHT_RAND } from './marktbucht.js';

/**
 * Lagen in Metern: hinter bzw. vor der Mitte des Brunnenplatzes, x quer zur Straße. mann: der Hausmeister auf dem
 * Streifen dicht am Bordstein, zwei Laternen neben ihm, ein paar Meter vor dem Wagen, der am Brunnen hält; bucht: so weit
 * hinter dem Bordstein der Parkbucht, wenn dort eine ist · schild: sein Verbotsschild daneben · pylon: am Anfang des Platzes
 * neben dem Gehweg.
 */
export const LAFAMILA = {
  mann: { nach: 12, x: STREET.curbR + 0.8, bucht: 1.15 },
  schild: { nach: 13.4, x: STREET.curbR + 3.1 },
  pylon: { vor: 23, x: 17.3 },
};

/**
 * Wo der Hausmeister in der Ortsdurchfahrt sec steht, oder null: { x (quer zur Straße), u (Meter ab Ortsbeginn), s (Meter
 * der Fahrt), mitte (u der Mitte des Platzes) }. In der Parkbucht am Weihnachtsmarkt stünde er mitten in der Einfahrt.
 */
export function laFamilaOf(sec) {
  if (!sec || sec.kind !== 'stadt' || places[sec.place]?.key !== LAFAMILA_ORT) return null;
  const sq = sec.start ? null : squareOf(sec);
  if (!sec.start && !sq) return null;
  const mitte = sq ? sq.s - sec.s0 : startPlatz(sec.place) - sec.s0;
  const { nach, x, bucht } = LAFAMILA.mann;
  const u = mitte + nach;
  return { x: buchtOf(sec) ? BUCHT_RAND + bucht : x, u, s: sec.s0 + u, mitte };
}

// --- Pylon und Verbotsschild -----------------------------------------------------------------------------------------
const PYLON = { h: 4.6, w: 6.4, tafel: 3.0, zeile: 0.95 };

/** Zwei grüne Pfosten auf einem Sockel, darüber die Tafel mit cremefarbenem Rand, darunter die Zeile zum Parkplatz. */
function pylon(b) {
  const { F } = b;
  F.rbox(0, 0, 0, 2.3, 0.45, 0.8, 0.12, PAL.brick, { seg: 2 });
  for (const x of [-0.7, 0.7]) F.box(x, 0.4, 0, 0.34, PYLON.h + PYLON.tafel - 0.4, 0.3, PAL.fir);
  F.box(0, 1.9, 0, 1.1, 0.12, 0.16, PAL.fir);
  // Tafel und Zeile sind Kästen, die Schrift liegt vorn und hinten davor (Texttafeln)
  F.rbox(0, PYLON.h, 0, PYLON.w, PYLON.tafel, 0.42, 0.1, PAL.fir, { seg: 2, bottom: true });
  F.rbox(0, PYLON.h - PYLON.zeile - 0.12, 0, PYLON.w * 0.86, PYLON.zeile, 0.34, 0.08, PAL.fir, { seg: 2, bottom: true });
}

/** Pfosten mit rundem Verbotsschild: ein Sendemast mit Wellen, rot durchgestrichen. */
function verbot(b) {
  const { F, G } = b;
  F.cyl(0, 0, 0, 0.045, 0.045, 2.75, PAL.steel, { seg: 7 });
  const y = 2.25;
  const z = 0.05;
  b.at(0, y, z, 0, () => {
    F.extrude(kreis(0.5, 24), -0.012, 0.012, PAL.steel);
    G.disc(0, 0, 0.02, 0.5, PAL.red, { seg: 28 });
    G.disc(0, 0, 0.026, 0.385, PAL.marking, { seg: 26 });
    // Mast und je zwei Wellen links und rechts der Spitze
    G.poly([[-0.1, -0.25, 0.032], [-0.05, -0.25, 0.032], [0.025, 0.08, 0.032], [-0.025, 0.08, 0.032]], PAL.ink);
    G.poly([[0.05, -0.25, 0.032], [0.1, -0.25, 0.032], [0.025, 0.08, 0.032], [-0.025, 0.08, 0.032]], PAL.ink);
    G.disc(0, 0.1, 0.034, 0.045, PAL.ink, { seg: 10 });
    for (const s of [-1, 1]) for (const r of [0.13, 0.22]) {
      for (let i = 0; i < 5; i++) {
        const [a, c] = [-0.75 + i * 0.3, -0.75 + (i + 1) * 0.3];
        const p = (w, q) => [s * Math.cos(w) * q, 0.1 + Math.sin(w) * q, 0.032];
        const vier = [p(a, r - 0.019), p(a, r + 0.019), p(c, r + 0.019), p(c, r - 0.019)];
        G.poly(s > 0 ? [vier[0], vier[1], vier[2], vier[3]] : [vier[3], vier[2], vier[1], vier[0]], PAL.ink);
      }
    }
    b.xf([0, 0, 0], [0, 0, -Math.PI / 4], 1, () => G.rect(0, -0.042, 0.04, 0.8, 0.084, PAL.red));
  });
}
const kreis = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]);

let teile = null;
/** Die Bausteine, einmal gebaut. */
function bausteine() {
  const bau = (fn) => {
    const b = new Bau();
    fn(b);
    return b.done({});
  };
  return teile ??= { pylon: bau(pylon), verbot: bau(verbot) };
}

// --- Der Hausmeister ---------------------------------------------------------------------------------------------------
/**
 * Haltungen: je Arm (rechts, links aus Sicht des Fahrers) [zur Seite gehoben (0 hängt, π ganz oben), nach vorn], dazu was
 * davon schwingt: weite [Seite, vorn] und tempo (rad/s); hops: so hoch (m) hüpft er dabei.
 * ruhe: Die Arme hängen · wild: Er zeigt mit einem Arm auf die Kamera und fuchtelt mit dem anderen · nett: Er winkt.
 */
const HALTUNG = {
  ruhe: { arme: [[0.27, 0.06], [0.27, 0.06]], weite: [[0.02, 0], [0.02, 0]], tempo: 1.3, hops: 0 },
  wild: { arme: [[2.5, 0.2], [0.2, 1.42]], weite: [[0.5, 0.1], [0.06, 0.2]], tempo: 11, hops: 0.07 },
  nett: { arme: [[2.45, 0.15], [0.27, 0.06]], weite: [[0.35, 0], [0.02, 0]], tempo: 5.5, hops: 0 },
};
const DREHT = 2.4; // so schnell (rad/s) dreht er sich nach dem Wagen um
const WECHSEL = 9; // so schnell (1/s) gehen die Arme in die neue Haltung über
const WINKT = 0.25; // zu dieser Zeit (s) des Winkens entsteht das Selfie: der Arm ist weit oben

const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const M4 = new THREE.Matrix4();

/** Baut den Hausmeister: { group, haltung(name), update(t, dx, dz) – Zeit und Lage des Wagens von ihm aus }. */
function hausmeister(kit) {
  const { core } = kit;
  const group = new THREE.Group();
  group.name = 'Hausmeister von La Famila';
  const koerper = compose(core, [{ g: kit.people.geo('hausmeister'), x: 0, z: 0, tint: HAUSMEISTER.tint }], { flecken: true });
  group.add(koerper);
  const A = armGeometries();
  const mass = armMass(HAUSMEISTER);
  const farbe = new THREE.Color();
  const arme = [[A.sleeve, HAUSMEISTER.tint], [A.hand, HAUSMEISTER.skin]].map(([geo, hex]) => {
    const m = new THREE.InstancedMesh(geo, core.matte, 2);
    for (let i = 0; i < 2; i++) m.setColorAt(i, farbe.setHex(hex));
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    group.add(m);
    return m;
  });
  let H = HALTUNG.ruhe;
  // Winkel der Arme gerade (gehen weich in die neue Haltung über)
  const ist = [[...H.arme[0]], [...H.arme[1]]];
  let hops = 0;
  let zuletzt = [NaN, 0, 0]; // Zeit und Lage des Wagens beim letzten Mal
  const rig = {
    group,
    name: 'ruhe',
    haltung(name) {
      rig.name = name;
      H = HALTUNG[name];
    },
    /** Ohne Übergang: so, wie er zur Zeit t in der Haltung name zu (dx, dz) hin steht (Selfie). */
    sofort(name, t, dx, dz) {
      rig.haltung(name);
      zuletzt = [NaN, 0, 0];
      rig.update(t, dx, dz);
    },
    get zuletzt() {
      return zuletzt;
    },
    update(t, dx, dz) {
      // (steht die Zeit – Pause, Bildvergleich –, steht auch er; der erste Blick und ein Zeitsprung gelten sofort)
      const dt = t - zuletzt[0];
      zuletzt = [t, dx, dz];
      const sofort = !(dt >= 0 && dt < 0.5);
      const k = sofort ? 1 : 1 - Math.exp(-WECHSEL * dt);
      const ziel = Math.atan2(dx, dz);
      const weg = Math.atan2(Math.sin(ziel - group.rotation.y), Math.cos(ziel - group.rotation.y));
      group.rotation.y += sofort ? weg : Math.max(-DREHT * dt, Math.min(DREHT * dt, weg));
      hops += (H.hops - hops) * k;
      const hub = hops * Math.abs(Math.sin(t * H.tempo * 0.5));
      koerper.position.y = hub;
      for (const [i, seite] of [[0, 1], [1, -1]]) {
        const schwung = Math.sin(t * H.tempo + i * 1.7);
        for (const a of [0, 1]) ist[i][a] += (H.arme[i][a] - ist[i][a]) * k;
        // zur Seite um die Blickachse, nach vorn um die Querachse
        E.set(-(ist[i][1] + H.weite[i][1] * schwung), 0, seite * (ist[i][0] + H.weite[i][0] * schwung), 'XYZ');
        Q.setFromEuler(E);
        P.set(seite * mass.x, mass.y + hub, 0);
        M4.compose(P, Q, S.setScalar(mass.k));
        for (const m of arme) m.setMatrixAt(i, M4);
      }
      for (const m of arme) m.instanceMatrix.needsUpdate = true;
    },
  };
  rig.update(0, -1, 4);
  return rig;
}

/**
 * Baut Pylon, Verbotsschild und Hausmeister in Ortskoordinaten (x wie die Straße, z = −u) für die Durchfahrt mit dem Platz
 * bei lage.mitte (laFamilaOf): { group, hausmeister(haltung), update(t, u des Wagens) }. Alles entsteht in ohneWurf
 * (util.js): Der Verkehr würfelt in Gifhorn weiter wie ohne La Famila.
 */
export const buildLaFamila = (kit, lage) => ohneWurf(() => vorLaFamila(kit, lage));

function vorLaFamila(kit, lage) {
  const { core } = kit;
  const T = bausteine();
  const L = LAFAMILA;
  const top = STREET.top;
  const zp = -(lage.mitte - L.pylon.vor);
  const group = compose(core, [
    { g: T.pylon, x: L.pylon.x, y: top, z: zp },
    { g: T.verbot, x: L.schild.x, y: top, z: -(lage.mitte + L.schild.nach) },
  ]);
  group.name = 'Vor La Famila';
  // die Tafeln des Pylons, vorn und hinten gleich
  const tafel = (key, w, h, px, y, dz, malen) => {
    for (const s of [1, -1]) {
      const m = leuchtet(textPanel(core, 'lafamila:' + key, w, h, px, malen));
      m.position.set(L.pylon.x, top + y, zp + s * dz);
      m.rotation.y = s > 0 ? 0 : Math.PI;
      group.add(m);
    }
  };
  const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
  tafel('pylon', PYLON.w - 0.3, PYLON.tafel - 0.3, 1024, PYLON.h + PYLON.tafel / 2, 0.215, (ctx, w, h) => {
    ctx.fillStyle = css(FARBEN.creme);
    ctx.fillRect(0, 0, w, h);
    nameszug(ctx, [w * 0.04, h * 0.03, w * 0.92, h * 0.6]);
    ctx.fillStyle = css(FARBEN.ton);
    ctx.fillRect(w * 0.06, h * 0.66, w * 0.88, h * 0.27);
    setze(ctx, 'Alles, was man braucht', [w * 0.08, h * 0.69, w * 0.84, h * 0.21], { schrift: SCHRIFTEN.rund, farbe: css(FARBEN.creme), max: h * 0.2 });
  });
  tafel('pylonzeile', PYLON.w * 0.86 - 0.2, PYLON.zeile - 0.14, 1024, PYLON.h - PYLON.zeile / 2 - 0.12, 0.175, (ctx, w, h) => {
    ctx.fillStyle = css(FARBEN.gruen);
    ctx.fillRect(0, 0, w, h);
    parkplatzZeile(ctx, [w * 0.015, h * 0.05, w * 0.97, h * 0.9], 'Überdachter Parkplatz');
  });
  const mann = hausmeister(kit);
  mann.group.position.set(lage.x, top, -lage.u);
  group.add(mann.group);
  return {
    group, lage,
    hausmeister: (name) => mann.haltung(name),
    get haltung() {
      return mann.name;
    },
    update: (t, u) => mann.update(t, STREET.lane - lage.x, lage.u - u),
    /**
     * Fürs Selfie (main/selfie.js): Solange fn() zeichnet, steht er bei [x, nach (m hinter der Mitte des Platzes)] und winkt
     * in die Kamera (kamera: ebenso); danach steht er wieder, wo und wie er stand.
     */
    posiert(da, kamera, fn) {
      const g = mann.group;
      const [vorher, name, dann] = [g.position.clone(), mann.name, mann.zuletzt];
      g.position.set(da[0], top, -(lage.mitte + da[1]));
      mann.sofort('nett', WINKT, kamera[0] - da[0], da[1] - kamera[1]);
      try {
        fn();
      } finally {
        g.position.copy(vorher);
        mann.sofort(name, ...dann);
      }
    },
  };
}
