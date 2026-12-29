// Baut das Umland, das man aus dem Korb des Ballons sieht (umland-plan.js, #631): ein Netz für Wiesen, Felder und Hügel, eins für die Straßen,
// und Häuser und Bäume als Instanzen, dieselben wie an den Landstraßen (forest.js PropSet). Zu sehen ist es nur während des Besuchs: Vom
// Wagen aus sieht Warstein aus wie immer.
import * as THREE from 'three';
import { W } from '../../curve.js';
import { fieldTexture, streifen } from './fieldtex.js';
import { LAYER, feldSchnee } from './ground.js';
import { FAR_LAYER } from '../farshadow.js';
import { PROP, PropSet } from './forest.js';
import { pflanzGeo } from './pflanzen.js';
import { hofRaten, liegtSchnee, monatVon } from './umland-hof.js';
import { AUGE, hoehe, umlandPlanRaten } from './umland-plan.js';
import { ohneWurf } from '../../util.js';

const srgb = new THREE.Color();
const linear = ([r, g, b]) => srgb.setRGB(r, g, b, THREE.SRGBColorSpace).toArray();
/** Normale des Bodens bei (x, u), im Rahmen des Orts (z = −u). */
function normale(x, u) {
  const e = 4;
  const gx = (hoehe(x + e, u) - hoehe(x - e, u)) / (2 * e);
  const gu = (hoehe(x, u + e) - hoehe(x, u - e)) / (2 * e);
  const l = Math.hypot(gx, gu, 1);
  return [-gx / l, 1 / l, gu / l];
}
/** Die Bäume quer zur Straße, vom Korb aus (m). */
const STREIFEN = [[-1e3, -400], [-400, -220], [-220, 220], [220, 400], [400, 1e3]];
/** So hoch liegt das Land über dem Boden der Welt (ground.js), unter den Rasenstücken und Höfen des Orts. */
const HOCH = 0.03;

function netz() {
  const [P, N, C, T, I] = [[], [], [], [], []];
  return {
    ecke(p, n, c, u, v) {
      P.push(...p);
      N.push(...n);
      C.push(...c);
      T.push(u, v);
      return P.length / 3 - 1;
    },
    viereck: (a, b, c, d) => I.push(a, b, c, a, c, d),
    fertig() {
      const g = new THREE.BufferGeometry();
      for (const [name, L, je] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', T, 2]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(L), je));
      g.setIndex(I);
      g.computeBoundingSphere();
      return g;
    },
  };
}
/** Kein Gras ist überall gleich grün (wie feldbau.js fleck). */
const fleck = (x, u) => 0.6 * Math.sin(u * 0.083 + 1.9 * Math.sin(x * 0.055)) + 0.4 * Math.sin(x * 0.11 - u * 0.037);

/**
 * In Teilen: { group – im Rahmen des Orts (Ursprung an seinem Anfang, −z in Fahrtrichtung), zeige(an), dispose }. plan: der Ort (layout.js),
 * kalender: der Tag der Fahrt, core: der Baukasten (kit/citycore.js), grad: so warm ist es dort.
 */
export function* umlandRaten(plan, kalender, core, grad) {
  const belegt = plan.items.filter((i) => i.fp?.h > 2).map(({ fp }) => [fp.cx, -fp.cz, Math.hypot(fp.hw, fp.hd)]);
  const U = yield* umlandPlanRaten(kalender, belegt, plan.items, liegtSchnee(grad));
  yield;
  const group = new THREE.Group();
  group.name = 'Das Umland';

  // --- Wiesen, Felder, Hügel -------------------------------------------------------------------------------------------------------------------
  const feld = netz();
  for (const [nr, s] of U.schlaege.entries()) {
    if (nr % 3 === 2) yield;
    const v = streifen(s.muster);
    const { nx, nu, ecken } = s.netz;
    const E = [];
    for (const [ecke, [x, u, h]] of ecken.entries()) {
      const [i, j] = [ecke % (nx + 1), Math.floor(ecke / (nx + 1))];
      const [p, q] = [s.p0 + ((s.p1 - s.p0) * i) / nx, s.q0 + ((s.q1 - s.q0) * j) / nu];
      const w = s.wolken * fleck(x, u);
      const [r, g, b] = s.rgb;
      E.push(feld.ecke([x, h + HOCH, -u], normale(x, u), linear([r * (1 + 1.1 * w), g * (1 + 0.6 * w), b * (1 - 0.2 * w)]), (s.laengs ? p : q) / s.reihe, v));
    }
    const k = nx + 1;
    for (let j = 0; j < nu; j++) for (let i = 0; i < nx; i++) {
      const a = j * k + i;
      if (s.seite > 0) feld.viereck(E[a], E[a + 1], E[a + k + 1], E[a + k]);
      else feld.viereck(E[a], E[a + k], E[a + k + 1], E[a + 1]);
    }
  }
  yield;

  // --- Straßen, Wege, Einfahrten -----------------------------------------------------------------------------------------------------------------
  // (was nicht befestigt ist, liegt im Netz der Felder: Dort bleibt der Schnee liegen)
  const weg = netz();
  const rasen = streifen('rasen');
  for (const [nr, { L, breit, rgb, erde, hoch: eigen }] of U.linien.entries()) {
    const N = erde ? feld : weg;
    const c = linear(rgb);
    // (jede Straße ein wenig anders hoch: Wo sich zwei treffen, flimmert nichts)
    const hoch = eigen ?? HOCH + 0.1 + 0.004 * (nr % 12);
    let vor = null;
    for (const [x, u, tx, tu] of L) {
      const paar = [-1, 1].map((s) => {
        const [ex, eu] = [x + (s * tu * breit) / 2, u - (s * tx * breit) / 2];
        return N.ecke([ex, Math.max(hoehe(ex, eu), hoehe(x, u)) + hoch, -eu], [0, 1, 0], c, (s * breit) / 34, rasen);
      });
      if (vor) N.viereck(vor[0], vor[1], paar[1], paar[0]);
      vor = paar;
    }
  }
  // (der Stoff der Äcker, roadkit.js field: Sein Programm gibt es schon)
  const erde = W.lambert({ map: fieldTexture(), vertexColors: true, side: THREE.DoubleSide, ...LAYER.feld });
  feldSchnee(erde);
  const land = new THREE.Mesh(feld.fertig(), erde);
  land.name = 'Felder und Hügel';
  land.receiveShadow = true;
  land.frustumCulled = false;
  group.add(land);
  yield;

  const belag = W.lambert({ vertexColors: true });
  const strassen = new THREE.Mesh(weg.fertig(), belag);
  strassen.name = 'Nebenstraßen und Wege';
  strassen.receiveShadow = true;
  strassen.frustumCulled = false;
  group.add(strassen);
  yield;

  // --- Häuser und Bäume ---------------------------------------------------------------------------------------------------------------------------
  const pflanzen = (liste, schatten) => {
    const S = new PropSet(group);
    S.fill([liste.flatMap(([form, x, u, y, sx, sy, sz, rot, farbe]) => [PROP[form], x, y, u, sx, sy, sz, rot, farbe])], 0);
    if (!schatten) for (const m of S.meshes) {
      if (!m) continue;
      // (Der Boden unter den Bäumen ist dunkel genug: Ihre Schatten sähe von hier niemand)
      m.castShadow = false;
      m.layers.disable(FAR_LAYER);
    }
    return S;
  };
  // (die Netze der Häuser und Bäume einzeln: Jedes entsteht beim ersten Mal)
  for (const form of new Set([...U.dinge, ...U.wald].map(([f]) => f))) {
    pflanzGeo(form);
    yield;
  }
  const S = [];
  S.push(ohneWurf(() => pflanzen(U.dinge, true)));
  yield;
  // (Eine Reihe wählt ihre Form nach ihrem nächsten Baum, rowcull.js: Die Hänge weit neben der Straße stehen deshalb für sich)
  for (const [a, b] of STREIFEN) {
    const liste = U.wald.filter(([, x]) => x - AUGE.x >= a && x - AUGE.x < b);
    S.push(ohneWurf(() => pflanzen(liste, false)));
    yield;
  }
  // --- Die alten Häuser und ihre Gärten --------------------------------------------------------------------------------------------------------------
  const hof = yield* hofRaten(core, U.hof, monatVon(kalender));
  group.add(hof.group);
  yield;
  group.visible = false;
  return {
    group, plan: U,
    zeige: (an) => (group.visible = an),
    dispose() {
      for (const o of [land, strassen]) o.geometry.dispose();
      hof.dispose();
      erde.dispose();
      belag.dispose();
      for (const { meshes } of S) for (const m of meshes) m?.dispose();
    },
  };
}
