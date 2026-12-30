// Wuppertals Schwebebahn über der Straße: wo ihre Stützen stehen (für den Ortsplaner, layout.js) und die Maße, nach denen
// schwebebahn.js sie baut. Rein rechnerisch, ohne three.js.
//
// Vorbild ist die Landstrecke in Vohwinkel (Wikipedia „Wuppertaler Schwebebahn“, Fotos in plan/ORTE.md): auf 2,7 km steht sie
// auf Bögen über der Straße, alle 11,4 m einer, die Beine 6,86 m hoch am Rand des Gehwegs, die Schiene 8 m über Land und der
// Boden der Wagen 5,30 m über der Fahrbahn. Im Spiel genau so, im Maßstab 1:1.

/**
 * abstand: von Bogen zu Bogen, zahl: so viele Bögen, bein: Mitte eines Beins neben der Straßenmitte, beinH: bis hierher steht
 * es senkrecht, schiene: Oberkante, boden: Unterkante des Wagens, spur: so weit neben der Mitte hängt er, kragt: so weit ragt
 * der Fahrbalken an beiden Enden über den letzten Bogen, fuss: halbe Breite und halbe Länge eines Kübels.
 */
export const SCHWEBEBAHN = { abstand: 11.4, zahl: 7, bein: 4.15, beinH: 6.86, schiene: 8, boden: 5.3, spur: 2, kragt: 2.6, fuss: [0.52, 0.8] };

/** Länge vom ersten zum letzten Bogen. */
export const STRECKE = SCHWEBEBAHN.abstand * (SCHWEBEBAHN.zahl - 1);
/** Eine Krone reicht höchstens so nah an einen Bogen. */
const LAUB = 0.35;
/** So weit (m) rückt ein parkender Wagen höchstens, damit er zwischen zwei Stützen steht. */
const RUECKEN = 5;

const frei = (a, b) => a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2];

/**
 * Wo die Bögen stehen und wer ihnen weicht. ab: frühestens hier der erste, x: Mitte der Straße, dinge: [{ it, box, art }], was
 * am Bordstein steht, box = [x0, x1, z0, z1] (bei Bäumen die Krone, sonst der Mast), art 'fest' (Laternen, Ampeln, Schilder),
 * 'wagen', 'baum' oder 'klein'; sperren: [{ u0, u1 }] (Einmündungen), dort steht kein Bein.
 * Ergebnis: { u (Mitte der Strecke), boegen: [u], weg: Set der Dinge, die weichen, rueckt: Map Ding → neues z }.
 * Unter allen Lagen gewinnt die, bei der das Wenigste weicht.
 */
export function planSchwebebahn({ ab, x, dinge, sperren }) {
  const { abstand, zahl, bein, fuss } = SCHWEBEBAHN;
  const beine = (u) => [-1, 1].map((s) => [x + s * bein - fuss[0], x + s * bein + fuss[0], -u - fuss[1], -u + fuss[1]]);
  let best = null;
  for (let k = 0; k * 0.2 < abstand; k++) {
    const boegen = Array.from({ length: zahl }, (_, i) => ab + k * 0.2 + i * abstand);
    const kasten = boegen.flatMap(beine);
    const weg = new Set();
    const rueckt = new Map();
    let note = k * 0.001;
    if (boegen.some((u) => sperren.some((q) => u > q.u0 - fuss[1] - 0.4 && u < q.u1 + fuss[1] + 0.4))) note += 1000;
    for (const { it, box, art } of dinge) {
      const luft = art === 'baum' ? LAUB : 0.25;
      const b = [box[0] - luft, box[1] + luft, box[2] - luft, box[3] + luft];
      if (kasten.every((q) => frei(b, q))) continue;
      if (art === 'wagen') {
        // (zwischen die Stützen, wo auch sonst nichts steht)
        const andere = dinge.filter((d) => d.it !== it && !weg.has(d.it) && d.art !== 'baum').map((d) => {
          const dz = (rueckt.get(d.it) ?? d.it.z) - d.it.z;
          return [d.box[0], d.box[1], d.box[2] + dz, d.box[3] + dz];
        });
        let dz = null;
        for (let r = 0.2; r <= RUECKEN && dz === null; r += 0.2) for (const s of [-1, 1]) {
          const c = [b[0], b[1], b[2] + s * r, b[3] + s * r];
          if (dz === null && [...kasten, ...andere].every((q) => frei(c, q))) dz = s * r;
        }
        if (dz !== null) {
          rueckt.set(it, it.z + dz);
          note += 0.1;
          continue;
        }
      }
      weg.add(it);
      note += { fest: 50, wagen: 1, baum: 2, klein: 1 }[art];
    }
    if (!best || note < best.note - 1e-9) best = { note, boegen, weg, rueckt };
  }
  return { u: best.boegen[0] + STRECKE / 2, boegen: best.boegen, weg: best.weg, rueckt: best.rueckt };
}
