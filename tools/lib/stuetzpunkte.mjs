// Stützpunkte in der gebogenen Welt. Die Welt ist gerade gebaut und wird erst im Shader zur Kurve gebogen (curve.js),
// und zwar Ecke für Ecke: Zwischen zwei Ecken bleibt jede Kante gerade. Ein langes Bauteil mit wenigen Ecken (ein
// Brückenträger aus einem Stück, eine Wasserfläche aus einem Viereck) läuft deshalb in einer Kurve als Sehne neben der
// Straße her, die sich fein gebogen darunter wegdreht. So standen bei der Glitch-Suche vom 29.11.2026 die Brücken
// über Flüsse „gerade in der Kurve“, und das Wasser neben der Straße ragte aus seiner Böschung.
//
// Gemessen wird das, was man sieht: für jede Kante jedes gebogenen Netzes, wie weit ihre Mitte nach dem Biegen von der
// Mitte ihrer gebogenen Enden liegt (Meter), geteilt durch die Entfernung zur Kamera (ein Winkel, als Bruchteil der
// Bildbreite gut lesbar: 0,01 sind bei 640 Pixeln rund 6 Pixel).
//
// Nicht gemessen wird, was die Kurve innen fast ganz zusammenstaucht (cwOffset in curve.js: Maßstab quer und in der
// Höhe unter STAUCH_MIN an beiden Enden und in der Mitte). Dort ist alles auf ein Zwanzigstel geschrumpft: Eine 16 m
// breite Straße ist ein Strich unter einem Meter, ein Haus ein Fleck am Boden, und alles liegt dicht an der Linie der
// Kurvenmittelpunkte. Ob eine Kante dort Sehne oder Bogen ist, sieht man nicht; gemessen würde nur, wie ungleichmäßig
// die Stauchung ist. Anlass: Halt 16 der Rundfahrt (Fulda), ein Zubringer 780 m neben der Autobahn, jenseits des
// Mittelpunkts einer Kurve mit 420 m Halbmesser, auf 2,6 % gestaucht und 430 m quer neben der Kamera: 2,3 bis 3,2 m
// Abweichung, je nachdem, wo die Stützstellen der Kurventabelle lagen.

/**
 * Läuft in der Seite. Gibt je Netz mit gebogenem Material die schlimmste Kante zurück, absteigend nach winkel:
 * [{ name, boden, fehler (m), weit (m bis zur Kamera), winkel, lang (m), dreiecke }]. Nur Kanten zwischen hinten und vorn
 * (Meter am Wagen vorbei) und höchstens bis (Meter von der Kamera, gebogen gemessen) zählen; ab = nur Netze, deren Kette
 * von Namen dazu passt (Text eines regulären Ausdrucks).
 */
export function stuetzFehler([hinten, vorn, ab, bis = Infinity]) {
  // (die Funktion läuft in der Seite, deshalb stehen ihre Zahlen hier drin)
  const U0 = 0.7;
  const STAUCH_MIN = 0.05; // siehe oben
  const T = __MA.THREE;
  const at = __MA.course.at;
  const fr = { x: 0, z: 0, th: 0, y: 0, k: 0, dk: 0, xr: 0, g: 0 };
  // wie curvePoint (src/curve.js), ohne das Absinken in der Ferne (das betrifft nur, was hinter der Kurve verschwindet);
  // gibt den Maßstab der Stauchung zurück (1 = ungestaucht)
  const bieg = (v, o) => {
    const c = at(-v.z, fr);
    const u = (c.xr - v.x) * c.k;
    const f = u <= U0 ? v.x : c.xr - (1 - (1 - U0) * Math.exp((U0 - u) / (1 - U0))) / c.k;
    const sh = u <= U0 ? 1 : Math.exp((U0 - u) / (1 - U0));
    o.set(c.x + f * Math.cos(c.th), v.y * sh + c.y, c.z - f * Math.sin(c.th));
    return sh;
  };
  const nur = ab ? new RegExp(ab) : null;
  const cam = __MA.camera.getWorldPosition(new T.Vector3());
  const P = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const B = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const S = [1, 1, 1];
  const m = new T.Vector3();
  const bm = new T.Vector3();
  const out = [];
  __MA.scene.updateMatrixWorld(true);
  const grund = __MA.welt.ground.mesh;
  __MA.scene.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || !mat.userData || !mat.userData.curved) return;
    const kette = [];
    for (let p = o; p && kette.length < 4; p = p.parent) kette.push(p.name || p.type);
    const name = kette.join(' < ');
    const farbe = mat.color ? '#' + mat.color.getHexString() : '';
    if (nur && !nur.test(name)) return;
    const g = o.geometry;
    const A = g.attributes.position;
    const I = g.index;
    const n = I ? I.count : A.count;
    const i0 = g.drawRange.start;
    const i1 = Math.min(n, g.drawRange.start + g.drawRange.count);
    let worst = null;
    for (let i = i0; i + 2 < i1; i += 3) {
      for (let k = 0; k < 3; k++) {
        P[k].fromBufferAttribute(A, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld);
      }
      // (erst grob: kurze Dreiecke können keinen großen Fehler haben)
      const lz = Math.max(Math.abs(P[0].z - P[1].z), Math.abs(P[1].z - P[2].z), Math.abs(P[2].z - P[0].z));
      const lx = Math.max(Math.abs(P[0].x - P[1].x), Math.abs(P[1].x - P[2].x), Math.abs(P[2].x - P[0].x));
      if (lz < 6 && lx < 12) continue;
      for (let k = 0; k < 3; k++) S[k] = bieg(P[k], B[k]);
      for (let k = 0; k < 3; k++) {
        const a = P[k];
        const b = P[(k + 1) % 3];
        const d = -(a.z + b.z) / 2;
        if (d < -hinten || d > vorn) continue;
        const sm = bieg(m.addVectors(a, b).multiplyScalar(0.5), bm);
        if (Math.max(S[k], S[(k + 1) % 3], sm) < STAUCH_MIN) continue;
        m.addVectors(B[k], B[(k + 1) % 3]).multiplyScalar(0.5);
        const fehler = m.distanceTo(bm);
        const weit = Math.max(15, bm.distanceTo(cam));
        if (weit > bis) continue;
        const winkel = fehler / weit;
        if (!worst || winkel > worst.winkel) worst = { fehler, weit, winkel, lang: a.distanceTo(b) };
      }
    }
    // Der Wiesenrand zeichnet den Boden ein zweites Mal. Nur dieselben Kanten an derselben Stelle
    // gehören zum Boden. Ein verschobenes oder eigenes Netz zählt als Bauteil wie jedes andere.
    const boden = o === grund || (o === __MA.welt.fang.rest && g === grund.geometry && o.matrixWorld.equals(grund.matrixWorld));
    if (worst) out.push({ name, boden, farbe, stoff: mat.type.replace('Mesh', '').replace('Material', '') + (mat.transparent ? ' durchsichtig' : '') + (mat.map ? ' Textur' : ''), fehler: +worst.fehler.toFixed(2), weit: Math.round(worst.weit), winkel: +worst.winkel.toFixed(4), lang: Math.round(worst.lang), dreiecke: Math.round((i1 - i0) / 3) });
  });
  return out.sort((p, q) => q.winkel - p.winkel);
}
