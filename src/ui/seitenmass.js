// Quer bleibt einem Handy im Browser mit seiner Leiste oft weniger Höhe, als Anzeigen, Knöpfe und Menüs brauchen (sicht.js
// QUER_H). Dann legt der Browser die Seite in dieser Höhe aus und verkleinert sie als Ganzes: So steht alles wie auf einem
// kleinen Handy, und jede Regel in style.css und sicht.js rechnet mit dem größeren Fenster. Der Maßstab steht in der
// Angabe „viewport“ in index.html. Am Computer gilt sie nicht, dort ändert sich nichts.
import { seitenMass } from './sicht.js';

/** Stellt den Maßstab der Seite nach der Höhe des Fensters, gleich und bei jeder neuen Größe. */
export function bindSeitenMass() {
  const angabe = document.querySelector('meta[name="viewport"]');
  if (!angabe || !matchMedia('(pointer: coarse)').matches) return;
  const seite = document.documentElement;
  let mass = 1;
  const stelle = () => {
    // (die Seite misst sich so, wie sie ausgelegt ist: mal dem Maßstab kommt heraus, was sie ohne ihn hätte)
    const neu = seitenMass(seite.clientWidth * mass, seite.clientHeight * mass);
    if (Math.abs(neu - mass) < 0.004) return; // (so viel macht das Runden auf ganze Pixel aus)
    mass = neu;
    angabe.content = `width=device-width, initial-scale=${neu}`;
  };
  stelle();
  window.addEventListener('resize', stelle);
}
