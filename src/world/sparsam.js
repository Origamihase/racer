// Sparsam zeichnen (22.12.2026, Wunsch des Eigentümers: Grafik „ohne großen Performanceverlust“). Bevor die Grafikkarte
// etwas zeichnet, bereitet three.js jeden Zeichenaufruf im Prozessor vor (WebGLRenderer.renderBufferDirect): Programm
// wählen, Zustände setzen, Matrizen und Lichter hinüberreichen. Zwei Dinge davon waren umsonst, zusammen ein Sechstel
// der Rechenzeit eines Bilds auf dem Laptop des Eigentümers (Drohne 4,5 → 3,8 ms, Cockpit 5,8 → 4,9 ms) und ein Drittel
// des Abfalls, den der Browser hinterher wegräumen muss:
//
// 1. Leere Netze. Bäume, Büsche und Häuser zeichnen sich in Stücken über Stellvertreter, das Netz selbst zeichnet dabei
//    nichts (rowcull.js: count = 0). three.js merkt das erst ganz am Ende, nach der vollen Vorbereitung. Das war jeder
//    vierte Aufruf (138 von 563 in der Drohne, 201 von 752 im Cockpit). Sie fallen hier gleich weg. Nur beim ersten Mal
//    nicht: So übersetzt die Grafikkarte das Programm einer Art schon beim Laden, wenn ihr Netz noch leer in der Szene
//    steht, und nicht erst beim ersten Baum unterwegs (jedes ruckelt, tools/welt-probe.mjs).
//    Ebenso Netze, die in einem Durchgang nichts zu zeigen haben (kit/leben.js: Im Rückspiegel sind nur die Menschen hinter
//    dem Wagen, die Netze der anderen stellen ihren Zeichenbereich dort auf 0).
//
// 2. Ein Material an verschiedenen Arten von Netzen. three.js übersetzt für einfache Netze, Instanzen, Instanzen mit
//    eigener Farbe, Netze mit Knochen und mit Morph-Zielen je ein eigenes Programm, merkt sich am Material aber nur das
//    zuletzt gebrauchte. Bei jedem Wechsel sucht es das andere neu: rund hundert Angaben zusammentragen, zu einem
//    Schlüssel verketten, nachschlagen. Mini Adams Plüsch (Kopf, Arme mit Knochen, Schnurrbart mit Morph-Zielen), der
//    Stoff der Fangruppen und vor allem das eine Tiefen-Material aller Schattenwerfer wechselten so 11- bis 18-mal in
//    jedem Bild. Hier bekommt jede weitere Art einen Stellvertreter des Materials: dasselbe Material (jede Eigenschaft
//    liest er von dort, auch spätere Änderungen), nur mit eigener Nummer. three.js merkt sich so für jede Art ihr
//    Programm. Übersetzt wird deshalb nichts zusätzlich: Gleiche Programme teilt three.js über ihren Schlüssel.
//
// Am Bild ändert beides nichts.
//
// Dazu zieht das Zeichnen keine Zahl mehr aus der Zufallsfolge des Spiels. three.js legt mit jedem Programm der
// Schattenwerfer eine Kopie der Kurventafel an (curve.js) und würfelt ihre Kennung; bis dahin hing also davon, wie viele
// Programme die Grafikkarte übersetzt hatte, der Verkehr der ganzen Fahrt ab.
import { ohneWurf } from '../util.js';

/**
 * Art des Netzes: genau das, woran three.js in setProgram erkennt, dass ein Netz ein anderes Programm braucht als das
 * vorige mit demselben Material (Instanzen, ihre Farben, Knochen, Zahl und Sorte der Morph-Ziele).
 */
export function art(object, geometry) {
  let a = 0;
  if (object.isInstancedMesh) a = object.instanceColor ? 2 : 1;
  else if (object.isSkinnedMesh) a = 3;
  const { position, normal, color } = geometry.morphAttributes;
  const ziele = position || normal || color;
  if (ziele) a += 4 * ((position ? 1 : 0) + (normal ? 2 : 0) + (color ? 4 : 0) + 8 * ziele.length);
  return a;
}

const ART = Symbol('art'); // am Material: die Art, für die es selbst steht (die erste, die es zeichnet)
const VERTRETER = Symbol('vertreter'); // am Material: Art → Stellvertreter
let nummer = -1; // three.js zählt seine Materialien von 0 aufwärts
let warten = false;
/** Solange das Aufwärmen seine Muster zeichnet, baut kein leeres Netz ein Programm: Es kommt ohnehin dran (main/aufwaermen.js). */
export const leereWarten = (an) => void (warten = an);

/** Womit das Material diese Art zeichnet: es selbst oder ein Stellvertreter; undefined, solange es sie nie gezeichnet hat. */
export const fuer = (material, a) => (material[ART] === a ? material : material[VERTRETER]?.get(a));

/** Eine neue Art: Die erste zeichnet das Material selbst, jede weitere bekommt einen Stellvertreter. */
function neu(material, a) {
  if (material[ART] !== undefined) return vertreter(material, a);
  material[ART] = a;
  return material;
}

function vertreter(material, a) {
  if (!material[VERTRETER]) {
    material[VERTRETER] = new Map();
    // Wird das Material freigegeben, gibt three.js auch die Programme der Stellvertreter frei
    const frei = () => {
      material.removeEventListener('dispose', frei);
      const alle = [...material[VERTRETER].values()];
      material[VERTRETER] = undefined;
      for (const v of alle) v.dispose();
    };
    material.addEventListener('dispose', frei);
  }
  // _listeners: eigene Liste der Ereignisse, sonst hingen die von three.js am Material selbst
  const v = Object.create(material, { id: { value: nummer-- }, _listeners: { value: undefined, writable: true } });
  material[VERTRETER].set(a, v);
  return v;
}

/** Hat dieses Netz gerade nichts zu zeichnen? */
export const istLeer = (object, geometry) => (object.isInstancedMesh ? object.count : geometry.drawRange.count) === 0;

/** Den Renderer sparsam machen: gilt für jeden Durchgang, auch Schattenkarten, Spiegel, Cockpit und Facecam. */
export function installSparsam(renderer) {
  const direkt = renderer.renderBufferDirect.bind(renderer);
  renderer.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    const a = art(object, geometry);
    const mat = fuer(material, a);
    if ((mat || warten) && istLeer(object, geometry)) return;
    // Die Schattenkarte reicht ihrem Tiefen-Material die Textur jedes Werfers weiter. Gebraucht wird sie nur, wo der
    // Alphatest etwas ausstanzt; sonst entschiede der erste Werfer jeder Art, ob alle eine Textur lesen.
    if (material.isMeshDepthMaterial && material.map && !(material.alphaTest > 0)) material.map = null;
    direkt(camera, scene, geometry, mat ?? neu(material, a), object, group);
  };
  const zeichne = renderer.render.bind(renderer);
  renderer.render = (scene, camera) => ohneWurf(() => zeichne(scene, camera));
}
