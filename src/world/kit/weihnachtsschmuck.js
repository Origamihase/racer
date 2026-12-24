// Feiertagsbeleuchtung an den Straßenlaternen. Der Ausleger zeigt zum Gehweg, der Stern
// leuchtet in beiden Fahrtrichtungen. Für die Lichtkarte genügt der Eimer L wie am Markt.
import { PAL } from './citycore.js';
import { frei } from './stil.js';

const LICHT = frei(0xffdf83);

// Acht Zacken, die vier langen entlang der Achsen, dahinter der goldene Rand.
function stern(r) {
  return Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8;
    const d = r * (i % 2 ? 0.41 : i % 4 ? 0.76 : 1);
    return [Math.sin(a) * d, Math.cos(a) * d];
  });
}

/** Ursprung auf Höhe des unteren Zackenendes, 60 cm seitlich vom Mast. */
export function weihnachtsschmuck(prop) {
  prop('adventsStern', 'schmuck', (b) => {
    if (!b.lod) {
      b.F.box(0, 0.92, 0.28, 0.045, 0.045, 0.65, PAL.darkMetal);
      b.F.box(0, 0.81, 0, 0.025, 0.11, 0.025, PAL.gold);
    }
    b.at(0, 0.42, 0, Math.PI / 2, () => {
      if (!b.lod) b.F.extrude(stern(0.42), -0.035, 0.035, PAL.gold);
      b.L.extrude(stern(b.lod ? 0.42 : 0.36), -0.042, 0.042, LICHT, { flat: true, sides: !b.lod });
    });
    return { w: 0.09, d: 1.22, h: 0.97 };
  });
}
