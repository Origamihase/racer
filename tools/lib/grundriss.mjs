// Grundrisse gedrehter Bauteile, wie layout.js sie im Plan ablegt: { cx, cz: Mitte, hw, hd: halbe Breite und Tiefe, ang: Drehung }.

/** Halbe Ausdehnung des Grundrisses f entlang der Richtung (x, z). */
const halb = (f, x, z) => f.hw * Math.abs(x * Math.cos(f.ang) - z * Math.sin(f.ang)) + f.hd * Math.abs(x * Math.sin(f.ang) + z * Math.cos(f.ang));

/**
 * Stehen zwei Grundrisse um mehr als luft (m) ineinander? Genau, auch wenn beide schräg stehen: Zwei Rechtecke sind getrennt,
 * wenn sie es entlang einer ihrer vier Seitenrichtungen sind. (Die achsparallelen Hüllen zweier Nachbarn einer schrägen
 * Zeile überschneiden sich immer.)
 */
export function ineinander(a, b, luft = 0.05) {
  for (const { ang } of [a, b]) for (const [x, z] of [[Math.cos(ang), -Math.sin(ang)], [Math.sin(ang), Math.cos(ang)]]) {
    if (Math.abs((a.cx - b.cx) * x + (a.cz - b.cz) * z) >= halb(a, x, z) + halb(b, x, z) - luft) return false;
  }
  return true;
}
