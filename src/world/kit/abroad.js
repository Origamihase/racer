// Stadt-Baukasten, Teil Wahrzeichen im Ausland und weitere Sammelsätze. Dieselben Regeln wie in landmarks.js:
// liebevoll vereinfachte Spielzeugfassungen, die man aus dem Auto in einer Sekunde erkennt (Umriss, zwei, drei
// Merkmale, Farben), Ursprung in der Mitte der Vorderkante, Schauseite nach +z, höchstens vier Draw Calls je Stück,
// jedes mit Fernfassung. Sakralbauten und Denkmäler erscheinen neutral als Architektur; keine Marken, keine Logos.
// landmarks.js reicht seine Werkzeuge herein (registerAbroad), damit beide Dateien dieselben Bausteine teilen.
//
// Die Stücke stehen in den Teilen ausland-*.js; registerAbroad ruft sie in dieser Reihenfolge auf (so bleibt die
// Reihenfolge der Anmeldung), jeder Teil bekommt die Werkzeuge von landmarks.js und die Helfer der Teile davor.
import { registerTuermeLondonAmsterdam } from './ausland-tuerme-london-amsterdam.js';
import { registerWienRomAmerika } from './ausland-wien-rom-amerika.js';
import { registerAlpenSueden } from './ausland-alpen-sueden.js';
import { registerNordenOsten } from './ausland-norden-osten.js';
import { registerAuslandSammel } from './ausland-sammel.js';

export function registerAbroad(T) {
  const A = { ...T };
  registerTuermeLondonAmsterdam(A);
  Object.assign(A, registerWienRomAmerika(A));
  Object.assign(A, registerAlpenSueden(A));
  Object.assign(A, registerNordenOsten(A));
  registerAuslandSammel(A);
}
