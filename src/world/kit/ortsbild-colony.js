// Die Bildschirmsäule vor dem Riesenrad in The Colony: dreiseitig, ringsum Bildschirme, sie steht in einem runden Wasserbecken.
// Vorbild: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Das Teil steht um x = 0, vorn ist +z.
import { FASSADE, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { loft } from './wahrzeichen-formen.js';

const { sin, cos, PI } = Math;
const himmel = mix(LACK.kornblume, P.glass, 0.35);
// Auf den Bildschirmen läuft ein Film, hier steht ein Bild davon, von unten nach oben: Wasser, Ufer, Bäume, Dunst, Himmel
const film = [[3.4, mix(LACK.see, LACK.kornblume, 0.6)], [6.2, mix(LACK.see, FASSADE.weiss, 0.3)], [7, P.crown[2]], [8.3, mix(himmel, FASSADE.weiss, 0.65)], [11.4, himmel], [15.6, 0]];

export const bildsaeule = davorFrei(teil(10.4, 10.4, 16.4, b => {
  const { F, G, W, lod } = b;
  const z = -5.1;
  // Drei leicht gewölbte Seiten, eine Kante zeigt nach vorn
  const n = lod ? 2 : 5;
  const ring = r => Array.from({ length: 3 * n }, (_, i) => {
    const [seite, t] = [Math.floor(i / n), (i % n) / n];
    const [a, c] = [seite, seite + 1].map(k => [sin(k * 2 * PI / 3) * r, cos(k * 2 * PI / 3) * r]);
    const m = (seite + 0.5) * 2 * PI / 3;
    const bauch = 0.6 * r * t * (1 - t);
    return [a[0] + (c[0] - a[0]) * t + sin(m) * bauch, z + a[1] + (c[1] - a[1]) * t + cos(m) * bauch];
  });
  loft(F, [[ring(2.5), 0.5], [ring(2.5), film[0][0]]], P.darkMetal, {});
  loft(F, [[ring(2.62), film[0][0] - 0.12], [ring(2.62), film[0][0]]], FASSADE.stahl, { bottom: true });
  loft(G, film.map(([y]) => [ring(2.52), y]), film.slice(0, -1).map(f => f[1]), { top: false, smooth: 0.9, hell: ring(1).map(() => true) });
  loft(F, [[ring(2.64), 15.6], [ring(2.64), 16]], FASSADE.stahl, { bottom: true });
  // Das Becken aus dunklem Stein, außen läuft unten ein Band aus gelbem Licht herum
  const seg = lod ? 16 : 36;
  F.lathe(0, 0, z, [[4.95, 0], [4.95, 0.22], [4.6, 0.22], [4.6, 0.95], [4.2, 0.95], [4.2, 0.5]], mix(STEIN.schiefer, P.ink, 0.6), { seg, crease: 0.3, top: false });
  G.lathe(0, 0.24, z, [[4.63, 0], [4.63, 0.12]], FASSADE.licht, { seg, top: false, licht: true });
  F.cyl(0, 0.4, z, 4.22, 4.22, 0.1, P.darkMetal, { seg });
  W.pool(0, 0.74, z, 4.2, mix(LACK.see, P.ink, 0.35), { rings: 0.05, seg });
}));
