// #644. Baumgruppen hinter den Treppen, von der Brunnenseite aus gesehen.
// Die Bilder stehen in plan/ORTE.md unter Vigelandpark und Bethesda Terrace.
// Abstände in Metern und Höhen sind an die verkürzten Plätze im Spiel angepasst.
// New York [seitlich, hinter der Halle, Größe]. Links über den Bögen bleibt
// eine Lücke, rechts der Treppe stehen die höchsten Platanen.
const PLATANEN = [
  [-27, 8, 2.45], [-22, 12, 2.25], [-19, 6, 2.15], [-12, 7, 1.95],
  [-6, 4, 1.12], [0, 7, 1.55], [5, 5, 1.65], [10, 8, 1.55],
  [16, 11, 2.3], [21, 7, 2.65], [26, 12, 2.35], [28, 4.5, 2.2],
];

/** Die hinteren Häuserreihen halten den zurückgegebenen Bereich frei. */
export function terrassenBaeume(name, d, u, { add, sx, infoOf, kasten }) {
  if (name !== 'platz-New York City' && name !== 'platz-Oslo') return null;
  const hinten = d + infoOf(name).d;
  const baum = (x, z, s, art = 'parkTree') => {
    const { fp } = add(art, sx(1, hinten + z), 0, x - u, x * 1.07, { baumMass: s });
    // Im Lageplan zählen die Krone und in Augenhöhe nur der Stamm.
    fp.hw *= s;
    fp.hd *= s;
    fp.h *= s;
    fp.thin.hw *= s;
    fp.thin.hd *= s;
  };
  if (name === 'platz-New York City') {
    for (const [x, z, s] of PLATANEN) baum(x, z, s, 'treePlataneWiese');
  } else {
    // Oslo. Die niedrige Reihe lässt die Säule vor dem Himmel stehen.
    // Seitlich laufen die Gruppen bis neben den Hügel aus.
    for (let i = -5; i <= 5; i++) baum(i * 3.8, 5 + i % 2, 0.9 + (i + 6) % 3 * 0.06);
    for (const seite of [-1, 1]) {
      baum(22 * seite, 4.5, seite > 0 ? 1.4 : 1.1);
      baum(26 * seite, 2, seite > 0 ? 1.25 : 1);
      baum(26 * seite, -2, 0.9);
      baum(27 * seite, -6, 0.85);
    }
  }
  return kasten(1, d, hinten + 24, u - 33, u + 33);
}
