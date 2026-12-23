// Räder der Fahrzeuge des Verkehrs (models/karosserie.js, models/kastenwagen.js, models/sattelzug.js).

const { cos, hypot, min, PI, sin } = Math;

/**
 * Ein Rad rechts am Wagen, es steht auf dem Boden: x die Außenseite des Reifens, r Radius, z Lage längs, breit Breite,
 * stufe 0 nah (runde Schulter, Felge mit Speichen), 1 mittel, 2 fern (eine Scheibe, sie dreht sich nicht). felge:
 * speichen (Zahl), rand (Radius der Felge als Anteil), zweier (jede Speiche doppelt), sattel (Bremsscheibe mit rotem
 * Sattel dahinter), farbe; art 'lkw': Schüssel mit zehn Löchern und Nabe, tief: so weit liegt sie innen. geparkt: Das Rad
 * steht am Straßenrand (mittlere Form, aber rund wie nah); frei: ohne Radhaus darüber (Sattelzug).
 */
export function rad(n, o) {
  if (o.stufe === 2) {
    scheibenrad(n, o);
    return;
  }
  // (der Bremssattel steht still, alles andere rollt)
  n.rollt(o.z, o.r, () => reifenUndFelge(n, o));
  if (o.stufe === 0 && o.felge?.sattel) sattel(n, o);
}

/** So groß ist die Felge der Fernform (Anteil der nahen): dieselbe Helligkeit, in einer Scheibe ohne Speichen. */
const FELGE_FERN = 0.78;

/** Fern: der Reifen als Achteck mit der Felge darauf; Lauffläche, wo man sie sieht (beim Pkw nur unten). */
function scheibenrad(n, { x, r, z, breit = 0.21, felge = {}, bogen = r }) {
  const lkw = felge.art === 'lkw';
  const kreis = (rr, xx, m) => Array.from({ length: m }, (_, i) => {
    const w = (i / m) * PI * 2;
    return [xx, r - rr * cos(w), z + rr * sin(w)];
  });
  const [A, B] = [kreis(r, x, 8), kreis(r, x - breit, 8)];
  // (oben reicht die Scheibe bis an den Radlauf: Der dunkle Spalt über dem Reifen gehört zum Bild)
  for (const i of [3, 4, 5]) A[i] = kreis(bogen, x, 8)[i];
  const scheibe = (R, teil, lage, richtung = [1, 0, 0]) => {
    for (let i = 1; i < R.length - 1; i++) n.tri(R[0], R[i], R[i + 1], teil, richtung, lage);
  };
  // (aufgesetzt: Die Scheibe steht nur zwei, drei Zentimeter vor dem Blech)
  scheibe(A, 'reifen', 1);
  n.schatten(0.45, () => {
    // innen die untere Hälfte: Von der anderen Seite sieht man sie unter dem Wagen hindurch, am Lkw das ganze Rad
    scheibe(lkw ? B : [B[6], B[7], B[0], B[1], B[2]], 'reifen', 0, [-1, 0, 0]);
    for (let k = 0; k < 8; k++) {
      const m = (k + 1) % 8;
      if (lkw || k < 2 || k > 5) n.quad(A[k], A[m], B[m], B[k], 'reifen', [0, (A[k][1] + A[m][1]) / 2 - r, (A[k][2] + A[m][2]) / 2 - z]);
    }
  });
  // (kleiner als die Felge der Nahform: Zwischen deren Speichen ist es dunkel, eine volle Scheibe wirkte heller)
  n.klein(() => scheibe(kreis(r * FELGE_FERN * (felge.rand ?? (lkw ? 0.6 : 0.71)), x + 0.002, 6), felge.farbe ?? 'felge', 2));
}

function sattel(n, { x, r, z, felge }) {
  const rF = r * (felge.rand ?? 0.71);
  // (hinter den Speichen, zum Heck hin)
  const p = (rr, w) => [x - 0.05, r - rr * cos(w), z + rr * sin(w)];
  n.klein(() => {
    for (const w of [1.15, 1.55]) n.quad(p(rF * 0.5, w), p(rF * 0.5, w + 0.4), p(rF * 0.86, w + 0.4), p(rF * 0.86, w), 'sattel', [1, 0, 0], 2);
  });
}

function reifenUndFelge(n, { x, r, z, stufe, breit = 0.21, felge = {}, geparkt = false, frei = false }) {
  const lkw = felge.art === 'lkw';
  // (geparkt steht das Rad zwei Meter neben dem Cockpit: so rund wie nah, sonst sieht man seine Ecken)
  const nah = lkw ? 18 : 20;
  const N = stufe === 0 || geparkt ? nah : 12;
  const { speichen = 5, rand = lkw ? 0.6 : 0.71, zweier = false, farbe = 'felge' } = felge;
  // (eine Ecke unten: Mit einer flachen Seite unten schwebte das grobe Rad)
  const kreis = (rr, xx, m = N) => Array.from({ length: m }, (_, i) => {
    const w = (i / m) * PI * 2;
    return [xx, r - rr * cos(w), z + rr * sin(w)];
  });
  const aussen = [1, 0, 0];
  const scheibe = (R, teil, lage = 0, richtung = aussen) => {
    for (let i = 1; i < R.length - 1; i++) n.tri(R[0], R[i], R[i + 1], teil, richtung, lage);
  };
  const rF = r * rand;
  // Reifen von innen nach außen: [Radius, x, Normale radial und quer]
  const profil = stufe === 0
    ? [[r * 0.985, x - breit, 0.8, -0.6], [r, x - 0.035, 1, 0.12], [r * 0.945, x - 0.004, 0.45, 0.9], [rF, x - 0.01, -0.15, 1]]
    : [[r, x - breit, 1, 0], [r, x - 0.02, 1, 0.3], [rF, x - 0.002, 0.1, 1]];
  const ringe = profil.map(([rr, xx, a, q]) => kreis(rr, xx).map((e) => {
    const l = hypot(a, q);
    return [...e, q / l, ((e[1] - r) / rr) * (a / l), ((e[2] - z) / rr) * (a / l)];
  }));
  // Lauffläche und Innenseite liegen unter dem Wagen: dort kommt wenig Licht hin. Felder von k0 bis k1, 0 steht am Boden,
  // von dort geht es nach hinten hinauf
  const lauf = (i, d, k0 = 0, k1 = N) => n.schatten(d, () => {
    for (let k = k0; k < k1; k++) {
      const [a, b] = [(k + N) % N, (k + 1 + N) % N];
      n.quad(ringe[i][a], ringe[i][b], ringe[i + 1][b], ringe[i + 1][a], 'reifen');
    }
  });
  // Geparkt stehen in einem Ort bis zu 185 Wagen, und ihr Rad dreht sich nicht. Einen Schatten werfen nur Lauffläche und
  // Innenseite bis zur Achse (darüber schließt das Radhaus den Wagen), Flanke und Felge sind Kleinteile. Es fehlt, was man
  // nie sieht: die Innenseite über der Achse und das Viertel der Lauffläche, das zur Wagenmitte zeigt. Das andere sieht
  // man, wo sich Bug und Heck vor dem Rad runden. (frei: Am Sattelzug ist das Rad ganz zu sehen)
  const offen = geparkt && !frei;
  const viertel = N / 4;
  const seite = geparkt ? (bau) => n.klein(bau) : (bau) => bau();
  if (offen) lauf(0, 0.45, -viertel, viertel);
  else lauf(0, 0.45);
  seite(() => {
    if (offen) lauf(0, 0.45, (z < 0 ? 2 : 1) * viertel, (z < 0 ? 3 : 2) * viertel);
    for (let i = 1; i < ringe.length - 1; i++) lauf(i, 0);
  });
  // (bis zur Achse: Unter dem Stoßfänger hindurch sähe man über einem kürzeren Stück durch das Rad)
  const innen = kreis(profil[0][0], x - breit);
  n.schatten(0.45, () => scheibe(offen ? [...innen.slice(-viertel), ...innen.slice(0, viertel + 1)] : innen, 'reifen', 0, [-1, 0, 0]));
  if (stufe > 0) {
    // (Ecke an Ecke mit der Flanke des Reifens, sonst sähe man flach von vorn zwischen beiden hindurch)
    seite(() => scheibe(kreis(rF, x - 0.002), farbe));
    n.klein(() => {
      scheibe(kreis(r * 0.2, x + 0.004, geparkt ? 8 : 6), 'felgeTief', 1);
      if (lkw) return;
      // zwischen den Speichen ist es dunkel
      const p = (rr, w) => [x + 0.002, r - rr * cos(w), z + rr * sin(w)];
      for (let k = 0; k < speichen; k++) {
        const w = (a) => ((k + a) / speichen) * PI * 2;
        n.quad(p(rF * 0.36, w(0.36)), p(rF * 0.36, w(0.64)), p(rF * 0.88, w(0.74)), p(rF * 0.88, w(0.26)), 'felgeTief', aussen, 1);
      }
    });
    return;
  }
  if (lkw) {
    n.klein(() => schuessel());
    return;
  }
  function schuessel() {
    const { tief = 0.05 } = felge;
    const R = [kreis(rF, x - 0.008), kreis(rF * 0.86, x - 0.03 - tief), kreis(rF * 0.42, x - 0.045 - tief * 0.9)];
    for (let i = 0; i < 2; i++) for (let k = 0; k < N; k++) n.quad(R[i][k], R[i][(k + 1) % N], R[i + 1][(k + 1) % N], R[i + 1][k], farbe, aussen);
    scheibe(R[2], 'felgeTief');
    const p = (rr, w, xx) => [xx, r - rr * cos(w), z + rr * sin(w)];
    // Löcher, Nabe mit Kappe
    for (let k = 0; k < 10; k++) {
      const w = (k / 10) * PI * 2;
      const xx = x - 0.03 - tief * 0.95;
      n.quad(p(rF * 0.6, w - 0.13, xx), p(rF * 0.6, w + 0.13, xx), p(rF * 0.76, w + 0.11, xx + 0.004), p(rF * 0.76, w - 0.11, xx + 0.004), 'felgeTief', aussen, 1);
    }
    const H = [kreis(rF * 0.36, x - 0.05 - tief * 0.9, 8), kreis(rF * 0.3, x - 0.01, 8)];
    for (let k = 0; k < 8; k++) n.quad(H[0][k], H[0][(k + 1) % 8], H[1][(k + 1) % 8], H[1][k], farbe, [0, H[0][k][1] - r, H[0][k][2] - z]);
    scheibe(H[1], farbe);
  }
  n.klein(() => {
    // Felge: das Horn als Trichter, dahinter die dunkle Mulde, davor Speichen und Nabe
    const [h0, h1] = [kreis(rF, x - 0.006), kreis(rF * 0.9, x - 0.04)];
    for (let k = 0; k < N; k++) {
      const m = (k + 1) % N;
      n.quad(h0[k], h0[m], h1[m], h1[k], farbe, aussen);
    }
    // (die Mulde reicht hinter das Horn bis in den Reifen: Schräg gesehen schaute man sonst zwischen beiden hindurch)
    n.schatten(0.35, () => scheibe(kreis(r * 0.92, x - 0.062), 'felgeTief'));
    if (felge.sattel) scheibe(kreis(rF * 0.72, x - 0.058, 16), 'chrom', 1);
    const rN = rF * 0.24;
    for (let s = 0; s < speichen; s++) {
      for (const v of zweier ? [-0.17, 0.17] : [0]) {
        const w = ((s + v * 0.9) / speichen) * PI * 2;
        // eine Speiche: zur Felge hin breiter; Rücken nach außen, zwei Flanken nach innen
        const pt = (rr, quer, xx) => [xx, r - rr * cos(w) + quer * sin(w), z + rr * sin(w) + quer * cos(w)];
        const eng = min(1, 5 / speichen) ** 1.6; // viele Speichen: schmaler, damit dazwischen Luft bleibt
        const [b0, b1] = zweier ? [rN * 0.3, rF * 0.075] : [rN * 0.6 * eng, rF * 0.19 * eng];
        const o = [pt(rN * 0.8, -b0, x - 0.014), pt(rF * 0.95, -b1, x - 0.02), pt(rF * 0.95, b1, x - 0.02), pt(rN * 0.8, b0, x - 0.014)];
        const i = o.map(([, yy, zz]) => [x - 0.062, yy, zz]);
        n.quad(...o, farbe, aussen);
        n.quad(o[0], o[1], i[1], i[0], farbe, [0, -sin(w), -cos(w)]);
        n.quad(o[3], o[2], i[2], i[3], farbe, [0, sin(w), cos(w)]);
      }
    }
    const [n0, n1] = [kreis(rN, x - 0.02, 8), kreis(rN * 0.6, x - 0.006, 8)];
    for (let k = 0; k < 8; k++) n.quad(n0[k], n0[(k + 1) % 8], n1[(k + 1) % 8], n1[k], farbe, aussen);
    scheibe(n1, 'felgeTief');
  });
}
