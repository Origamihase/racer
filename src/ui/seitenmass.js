// Einem Handy bleibt im Browser oft weniger Platz, als Anzeigen, Knöpfe und Menüs brauchen: quer mit seiner Leiste, auf 150
// Prozent vergrößert oder im geteilten Bildschirm (sicht.js KLEINSTE). Dann legt der Browser die Seite in der kleinsten
// Größe aus, für die alles gezeichnet ist, und verkleinert sie als Ganzes: So steht alles wie auf einem kleinen Handy, und
// jede Regel in style.css und sicht.js rechnet mit dem größeren Fenster. Der Maßstab steht in der Angabe „viewport“ in
// index.html. Am Computer gilt sie nicht, dort ändert sich nichts.
import { seitenMass } from './sicht.js';

/** Stellt den Maßstab der Seite nach der Größe des Fensters, gleich und bei jeder neuen. */
export function bindSeitenMass() {
  const angabe = document.querySelector('meta[name="viewport"]');
  if (!angabe || !matchMedia('(pointer: coarse)').matches) return;
  const seite = document.documentElement;
  let mass = 1;
  let fenster = [0, 0]; // zu dem er gehört
  const stelle = () => {
    // (die Seite misst sich so, wie sie ausgelegt ist: mal dem Maßstab kommt heraus, was sie ohne ihn hätte, auf einen Pixel
    // genau. Ein quadratisches Fenster wäre sonst einmal hoch und einmal quer, mit zwei Maßstäben, immer abwechselnd)
    const jetzt = [seite.clientWidth * mass, seite.clientHeight * mass];
    if (jetzt.every((px, i) => Math.abs(px - fenster[i]) < 2)) return;
    fenster = jetzt;
    const neu = seitenMass(...jetzt);
    if (neu === mass) return;
    mass = neu;
    angabe.content = `width=device-width, initial-scale=${neu}`;
  };
  stelle();
  window.addEventListener('resize', stelle);
}
