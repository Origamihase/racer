// Linksverkehr (der Besitzer, 08.12.2026, Idee 9 aus dem Wissensarchiv): In Großbritannien, Irland, Malta und Japan
// fährt der Verkehr links, wie in echt. Malta, 07.06.2018 (https://youtu.be/XuR-yL3Ily0?t=2706): Adam fährt zum ersten
// Mal live im Linksverkehr („Leute, ihr müsst mir wirklich helfen … das ist jetzt kein Spiel.“).
//
// Wie: Die Simulation bleibt eine Welt mit Rechtsverkehr (Spuren, Verkehr, Ausfahrten, Fahrphysik), in diesen Ländern
// aber eine gespiegelte: Kurven und Kurs der Straße (course.js fill) und alles, was nach der Karte links oder rechts der
// Straße liegt (Landschaft landcover.js, Flüsse map/riverside.js), sind seitenverkehrt. Gezeichnet wird die Welt dann
// noch einmal gespiegelt (main.js: die Kameras der Welt), und so steht alles wieder richtig da – mit Linksverkehr:
// Gegenverkehr rechts, Ausfahrten links, die Kurven und das Navi wie auf der Karte. Was nicht gespiegelt erscheinen darf
// (der eigene Wagen mit dem Lenkrad links, Schrift auf Schildern, der Himmel nach der Karte), wird an Ort und Stelle
// zurückgespiegelt. Die Lenkung geht dafür andersherum in die Simulation (Lenken nach rechts fährt auf dem Bild nach
// rechts).
//
// Gewechselt wird nur auf einer Überfahrt (Fähre, Autozug, Flug: die Länder liegen auf Inseln): Am Übergang zwischen den
// beiden Terminals blendet das Bild kurz ab (abblende; an jeder Überfahrt, main.js spiegelTick), und in der
// Dunkelheit kippt die Welt.
import { SPIEGEL } from '../map/linksverkehr.js';
export { LINKS, linksIn, secCountry, secLinks, SPIEGEL } from '../map/linksverkehr.js';

/**
 * Abblende an einer Überfahrt: 0 … 1 (1 = schwarz) für den Wagen dist Meter vor (dist > 0) oder hinter (dist < 0) dem
 * Übergang zwischen den Terminals. Schwarz genau am Übergang, weich über FADE Meter.
 */
export const FADE = 28;
export function ueberfahrtFade(dist) {
  const t = Math.min(Math.abs(dist) / FADE, 1);
  return 1 - t * t * (3 - 2 * t);
}

/**
 * Die Abblende für den Wagen der Fahrt trip (trip.js): an jedem Übergang zwischen dem Terminal einer Abfahrt und dem
 * der Ankunft, ob die Fahrseite wechselt oder nicht – dort stoßen die beiden Terminals aneinander (die Fähre, die
 * Halle, der Tunnel; kit/terminalplan.js). (Eigene Funktion, damit ein Prüfstand sie lesen kann: ueberfahrten-test;
 * Durchsicht DA4, L3 – bis dahin stand die Bedingung nur in main.js spiegelTick.)
 */
export function abblende(trip) {
  let fade = 0;
  const L = trip.cur.sections;
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i];
    if (a.kind !== 'term' || a.arrival || a.s1 < trip.s - 200 || a.s1 > trip.s + 200) continue;
    const b = L[i + 1];
    if (b.kind === 'term' && b.arrival) fade = Math.max(fade, ueberfahrtFade(a.s1 - trip.s));
  }
  return fade;
}

/**
 * Zeichnet die Welt gespiegelt, solange SPIEGEL.on: Jeder Durchgang der Szene world mit einer ihrer Kameras (Hauptbild,
 * Rückspiegel, Rückfahrkamera, Seitenfenster, Fotos) bekommt eine an der Bildmitte gespiegelte Projektion. Dabei kehrt
 * sich der Umlauf jedes Dreiecks um; damit die Rückseiten weiter wegfallen, dreht der Durchgang die Vorderseite mit um
 * (WebGLState.setMaterial). Schattenkarten (eigene Kamera, renderBufferDirect) und die Kameras in skip (die weite
 * Schattenkarte des Himmels) bleiben ungespiegelt: Sie sehen die Welt der Simulation, nicht das Bild.
 */
export function installSpiegelRender(renderer, world, skip = () => false) {
  const render = renderer.render.bind(renderer);
  const direct = renderer.renderBufferDirect.bind(renderer);
  let cam = null;
  let flip = false;
  const umlauf = () => {
    const { state } = renderer;
    const setMaterial = state.setMaterial.bind(state);
    // (Argumente einzeln statt als Liste: mehrere hundert Aufrufe je Bild, jeder legte sonst zwei Felder zum Wegwerfen an)
    state.setMaterial = (material, frontFaceCW) => setMaterial(material, flip ? !frontFaceCW : frontFaceCW);
  };
  umlauf();
  // Setzt sich die Grafikkarte zurück, legt three.js seinen Zustand neu an. Ohne den Tausch fielen dann im Linksverkehr die
  // Vorderseiten weg statt der Rückseiten: Himmel und Straße waren bis zum Neuladen schwarz (Fehlersuche 29.12.2026)
  renderer.domElement?.addEventListener('webglcontextrestored', umlauf);
  renderer.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    flip = cam !== null && camera === cam;
    direct(camera, scene, geometry, material, object, group);
  };
  const mirror = (P) => {
    // erste Zeile der Projektion umdrehen (spaltenweise gespeichert): x im Bild = −x
    P.elements[0] = -P.elements[0];
    P.elements[4] = -P.elements[4];
    P.elements[8] = -P.elements[8];
    P.elements[12] = -P.elements[12];
  };
  renderer.render = (scene, camera) => {
    if (!SPIEGEL.on || scene !== world || skip(camera)) return render(scene, camera);
    mirror(camera.projectionMatrix);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    cam = camera;
    try {
      return render(scene, camera);
    } finally {
      mirror(camera.projectionMatrix);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      cam = null;
      flip = false;
    }
  };
}

