// Das Erlebnis bei der Großfamilie in Gifhorn (data-erlebnis-gifhorn.js), soweit es zum Ort gehört: der rote Wagen des
// Kinderautos, er schaukelt, die Einkaufswagen und wer sie schiebt. Alles steht im Rahmen des Wahrzeichens (kit/lafamila.js): z = 0
// ist die Hinterkante des Brunnenplatzes, +z zeigt zur Straße, dahinter liegt der überdachte Parkplatz. Zu sehen ist sonst nur das
// Kinderauto; die Leute kommen, wenn die Szene sie holt (scenes/gifhorn.js).
import * as THREE from 'three';
import { Bau, compose } from '../kit/citycore.js';
import { KINDERAUTO, kinderwagen } from '../kit/lafamila.js';
import { STREET } from '../kit/layout.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { koerper } from '../kit/figur.js';
import { einkaufswagen } from '../kit/marktware.js';
import * as HA from '../kit/haltung.js';
import { ohneWurf } from '../../util.js';

const { H } = HA;
/** Wer in der Schlange einen Wagen schiebt (garderobe.js: Art und Zufall), vorn die mit der Idee, danach der Nächste, der spricht. */
const PARTYPEOPLE = [['fan2', 21], ['mann', 8], ['frau', 33], ['fan', 14], ['mann', 41], ['frau', 5]];
/** So weit hinter der Mitte des Wagens geht, wer ihn schiebt (m), und der Griff des Wagens: Höhe und wie weit hinter seiner Mitte. */
const SCHIEBT = { abstand: 0.98, griff: [1.04, 0.52] };

const bau = (fn) => {
  const b = new Bau({ fade: 1 });
  fn(b);
  return b.done({});
};

/** Baut alles in Teilen: { group, auto, leute, kundin, dispose }. plan: der Ort, grad: wie warm es dort ist (Kleidung). */
export function* kinderautoRaten(kit, plan, it, grad) {
  const { core } = kit;
  const haus = plan.items.find((q) => q.name === 'laFamila');
  const wer = [...PARTYPEOPLE, ['oma', 12]];
  const figuren = [];
  for (const [art, seed] of wer) {
    const look = kleide(art, seed, grad);
    // (die Hände brauchen sie für den Wagen)
    for (const weg of ['tasche', 'stock', 'schirm', 'telefon', 'gitarre']) delete look[weg];
    figuren.push([look, yield* einzelnerRaten(core, look)]);
  }
  return ohneWurf(() => {
    const group = new THREE.Group();
    group.name = 'Bei der Großfamilie';
    group.position.set(haus.x, 0, haus.z);
    group.rotation.y = haus.ry;
    const auto = compose(core, [{ g: bau(kinderwagen) }]);
    auto.name = 'Kinderauto';
    auto.position.set(KINDERAUTO.x, STREET.top, KINDERAUTO.z);
    group.add(auto);
    const korb = compose(core, [{ g: bau((b) => einkaufswagen(b)) }]);
    const leute = figuren.map(([look, fig], i) => {
      const wagen = i ? korb.clone() : korb;
      wagen.name = 'Einkaufswagen';
      wagen.visible = fig.visible = false;
      group.add(wagen, fig);
      return person(look, fig, wagen);
    });
    return { group, auto, kundin: leute.pop(), leute, update() {}, dispose() {} };
  });
}

/** Eine Figur mit ihrem Einkaufswagen. */
function person(look, fig, wagen) {
  const K = koerper(look);
  const h = HA.neueHaltung();
  // Die Hände am Griff, in Armlängen ab der Schulter (haltung.js hand)
  const y = (SCHIEBT.griff[0] - K.yS) / K.arm;
  const z = (SCHIEBT.abstand - SCHIEBT.griff[1]) / K.arm;
  const weit = Math.min(1, 0.985 / Math.hypot(y, z));
  return {
    fig, wagen, K,
    zeige(an) {
      fig.visible = wagen.visible = an;
    },
    /** Geht ohne Wagen, weg: so weit schon (m). Wo, stellt der Aufrufer. */
    geht(weg) {
      fig.userData.zeige(HA.gehen(h, weg / HA.DOPPELSCHRITT, { K, arme: 0.7 }), 0, 0);
    },
    /** Schiebt den Wagen: Seine Mitte ist bei (x, z), er fährt nach ry. weg: so weit ist sie schon gegangen (m), null: Sie steht. */
    schiebt(x, z0, ry, t, seed, weg = null, fn = null) {
      wagen.position.set(x, STREET.top, z0);
      wagen.rotation.y = ry;
      fig.position.set(x - Math.sin(ry) * SCHIEBT.abstand, STREET.top, z0 - Math.cos(ry) * SCHIEBT.abstand);
      fig.rotation.y = ry;
      if (weg === null) HA.stehen(h, t, seed, { neugier: 0.2 });
      else HA.gehen(h, weg / HA.DOPPELSCHRITT + seed * 0.37, { K, arme: 0 });
      h[H.ry] *= 0.3;
      for (const s of [-1, 1]) HA.hand(h, s, 0.1, y * weit, z * weit, 0.7, -0.75, -0.3, 1);
      fn?.(h);
      fig.userData.zeige(h, 0, 0);
    },
  };
}
