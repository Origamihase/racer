// Stadt-Baukasten, Teil Wahrzeichen: So sind die Burgen am Hang gebaut (burgen.js), jede nach dem Foto in plan/ORTE.md
// („Burgen am Hang“). Zu sehen ist, was man vom Ort aus sieht: welche Türme sie hat und wo sie stehen, wie lang und wie hoch
// die Häuser sind, was ein Dach hat und was nur noch Mauer ist.
//
// Maße in Metern: x nach rechts, z nach vorn (zum Ort hin), beide von der Mitte der Kuppe aus, h über der Kuppe. Jede Mauer
// reicht von selbst bis in den Hang hinunter. Die Teile, zuletzt jeweils { … } mit den Besonderheiten:
//   ['haus', x, z, w, d, h, g]   g = Höhe des Dachs. dach: 'sattel' (First quer, sonst), 'walm', 'flach', 'zinnen'; vorn: Giebel
//                                nach vorn; stufen: Treppengiebel; reihen: Fensterreihen; gauben: Zahl vorn
//   ['turm', x, z, w, h]         viereckig, ecken: 5 fünfeckig. oben: 'zinnen' (sonst), 'platt', 'stumpf' (abgebrochen), 'zelt',
//                                'haube' (mit Laterne); g = Höhe des Dachs; erker: vier Ecktürmchen; aufsatz: [w, h]
//   ['rund', x, z, r, h]         rund, oben wie beim Turm, dazu 'kegel'; gauben: Türmchen am Fuß des Dachs; loecher: leere Fenster
//   ['mauer', [[x, z], …], h]    zinnen: mit Zinnen
//   ['ruine', x, z, w, krone]    Mauer mit Blick hindurch. krone: [[x, h], …] von rechts nach links; fenster: [Zahl, Reihen];
//                                tief: ein Rechteck aus vier Mauern, so tief; dreh: Drehung in Grad
// Überall: f = Farbe (burgen.js, sonst palas, turm, rund oder ring), d = Farbe des Dachs, stange: Fahnenstange so hoch.
// breit: so viel Meter ist die Kuppe nach beiden Seiten länger; fels: Die Burg steht statt auf ihr auf einer
// Felswand in diesen beiden Farben.

const RINGMAUER = [[-20, 14], [20, 14], [20, -14], [-20, -14], [-20, 14]];
/** Ovale Ringmauer, a und c die halben Achsen, n Ecken. */
const oval = (a, c, n = 10, z = 0) => Array.from({ length: n + 1 }, (_, i) => [a * Math.sin(((i + 0.5) * 2 * Math.PI) / n), z + c * Math.cos(((i + 0.5) * 2 * Math.PI) / n)]);

export const FORMEN = {
  // Wo keine bestimmte Burg gemeint ist
  burgBerg: { teile: [
    ['mauer', RINGMAUER, 6, { zinnen: true }],
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([s, t]) => ['rund', 20 * s, 14 * t, 3.4, 10, { oben: 'kegel', g: 6.5 }]),
    ['haus', -4, -4, 26, 12, 12, 8, { gauben: 3 }],
    ['turm', 12, 2, 9, 30, { oben: 'zelt', g: 12, erker: true }],
  ] },
  Bacharach: { teile: [
    ['mauer', [[-21, 11], [-6, 14], [21, 12]], 3],
    ['mauer', [[21, 12], [21, -11], [-20, -11], [-21, 11]], 5],
    ['ruine', -9, -8, 22, [[11, 9], [2, 13], [-11, 17]]],
    ['rund', -19.5, -7, 1.7, 20, { oben: 'kegel', g: 6, f: 'palas' }],
    ['rund', -5, -1, 5, 19, { oben: 'kegel', g: 14, gauben: 4 }],
    ['haus', -14.5, 5, 8, 7, 7, 5, { f: 'weiss' }],
    ['haus', 11, 0, 17, 11, 13, 12, { dach: 'walm', gauben: 3, reihen: 3 }],
  ] },
  'Bingen am Rhein': { teile: [
    ['mauer', RINGMAUER, 4, { zinnen: true }],
    ['haus', -7, -2, 20, 11, 11, 8, { stufen: true, gauben: 3 }],
    ['haus', -15, 4, 9, 12, 12, 8, { stufen: true, vorn: true }],
    ['turm', 11, 0, 9, 25, { stange: 6 }],
  ] },
  Cochem: { teile: [
    ['mauer', [[-22, 3], [-15, 12], [5, 14], [18, 11], [23, 2], [17, -12], [-14, -12], [-22, 3]], 5, { zinnen: true }],
    ['turm', -4, -3, 9.5, 27, { oben: 'zelt', g: 11, erker: true }],
    ['haus', 8, -2, 15, 11, 14, 9, { dach: 'walm', gauben: 2, reihen: 3 }],
    ['haus', 17, 2, 10, 9, 9, 7, { gauben: 1 }],
    ['turm', 14.5, -7, 3.6, 19, { oben: 'zelt', g: 9 }],
    ['haus', -14, -1, 11, 9, 9, 7, {}],
    ...[[-15, 12, 2.7, 10], [3, 7, 1.8, 17], [22, 3, 2.5, 9], [-10, 4, 1.6, 15]].map(([x, z, r, h]) => ['rund', x, z, r, h, { oben: 'kegel', g: 3 * r }]),
  ] },
  Coburg: { breit: 13, teile: [
    ['mauer', oval(37, 17, 12), 2],
    ['mauer', oval(32, 12, 10, -2), 6],
    ['haus', 2, -7, 26, 10, 14, 8, { reihen: 3, gauben: 4 }],
    ['haus', -21, 1, 18, 10, 11, 7, { d: 'blau', reihen: 2 }],
    ['haus', 23, -3, 17, 10, 10, 7, { gauben: 2 }],
    ['turm', -11, -10, 5.5, 20, { oben: 'zelt', g: 6 }],
    ['rund', -35, 0, 3.8, 13, { oben: 'haube', g: 7, d: 'blau' }],
    ['rund', 34, 6, 4, 7, { oben: 'platt' }],
  ] },
  Edertal: { breit: 6, teile: [
    ['mauer', [[-27, 9], [-14, 14], [12, 14], [27, 9]], 1.5],
    ['haus', 0, -5, 38, 11, 13, 8, { reihen: 3, gauben: 6 }],
    ['turm', -20.5, -3, 7.5, 18, { oben: 'zelt', g: 8, f: 'palas' }],
    ['rund', 21, 0, 5.4, 15, { oben: 'kegel', g: 9 }],
    ['haus', -9, 6.5, 13, 8, 6, 6, { f: 'ring', reihen: 1 }],
    ['haus', 7, 7.5, 12, 8, 5, 6, { f: 'ring', reihen: 1 }],
  ] },
  Eisenach: { breit: 10, teile: [
    ['haus', 28, 3, 9, 10, 12, 10, { dach: 'walm', vorn: true, f: 'ring', reihen: 2 }],
    ['haus', 10, 5, 28, 4.5, 8, 3, { f: 'ring', reihen: 1 }],
    ['mauer', [[-3, 9], [-20, 11], [-33, 5]], 3],
    ['haus', -16, -2, 25, 11, 14, 3, { dach: 'walm', d: 'dunkel', reihen: 3 }],
    ['turm', -14, -10, 7.5, 26, { stange: 4 }],
  ] },
  Ellwangen: { teile: [
    ['mauer', [[-25, 13], [25, 13]], 0],
    ['haus', 0, 5, 34, 9, 14, 7, { reihen: 3, gauben: 5 }],
    ['haus', 5, 6.2, 8, 9, 16.6, 2.4, { vorn: true, reihen: 3 }],
    ['haus', -18, -4, 9, 24, 13.6, 6, { dach: 'walm', reihen: 3 }],
    ['haus', 18, -4, 9, 24, 13.6, 6, { dach: 'walm', reihen: 3 }],
    ['turm', -20, 8.5, 7, 15, { oben: 'haube', g: 7, f: 'palas' }],
    ['turm', 20, 8.5, 7, 15, { oben: 'haube', g: 7, f: 'palas' }],
  ] },
  Feldkirch: { teile: [
    ['mauer', [[-21, 9], [0, 13], [24, 11]], 2],
    ['haus', -10, 0, 17, 13, 14, 9, { dach: 'walm', reihen: 3 }],
    ['haus', 8, 1.5, 17, 12, 12, 8, { dach: 'walm', reihen: 3 }],
    ['turm', 1, -9, 9.5, 24, { oben: 'zelt', g: 4, stange: 5 }],
    ['haus', 20.5, 4, 8, 8, 6, 4, {}],
  ] },
  Graz: { breit: 6, teile: [
    ['mauer', [[-29, 6], [-22, 12], [0, 12]], 1.5],
    ['mauer', [[0, 12], [10, 15], [27, 9]], -2],
    ['haus', -11, 1, 19, 9, 9, 6, { reihen: 2 }],
    ['haus', 15, -3, 13, 8, 5, 5, { reihen: 1 }],
    ['rund', 4, -7, 2.8, 14, { oben: 'haube', g: 7, f: 'turm', ecken: 8 }],
  ] },
  Hilpoltstein: { teile: [
    ['turm', -5, -3, 8.4, 23, { oben: 'platt', stange: 4 }],
    ['turm', 4.6, -0.5, 10.6, 11, { oben: 'stumpf', f: 'palas' }],
    ['ruine', 16, 3, 12, [[6, 3], [1, 4], [-6, 5]], {}],
    ['mauer', [[-22, 8], [-9, 12], [10, 12]], 2],
  ] },
  Koblenz: { breit: 15, teile: [
    ['mauer', [[-39, 9], [-28, 16], [28, 16], [39, 9]], -3],
    ['mauer', [[-36, 6], [-24, 11.5], [26, 11.5], [36, 6]], 2],
    ['haus', -30, -1, 12, 12, 10, 0.8, { dach: 'flach', reihen: 2 }],
    ['haus', -15, 0, 12, 12, 10, 0.8, { dach: 'flach', reihen: 2 }],
    ['haus', 14, -2, 42, 11, 7, 0.8, { dach: 'flach', reihen: 1 }],
  ] },
  'Königstein im Taunus': { teile: [
    ['rund', -17, 7, 7.6, 7, { oben: 'platt' }],
    ['rund', -2, 9.5, 6.6, 6, { oben: 'platt' }],
    ['turm', 0, -4, 7, 23, { oben: 'platt', aufsatz: [5.6, 5], stange: 6 }],
    ['rund', -8.5, 0, 2, 16, { oben: 'platt' }],
    ['rund', 6.5, 2.5, 2, 14, { oben: 'platt' }],
    ['ruine', 15.5, 1, 17, [[8.5, 13], [5, 14], [-4, 13.4], [-8.5, 14]], { fenster: [5, 3], tief: 10 }],
    ['mauer', [[2, 12], [16, 13], [25, 6]], 3],
  ] },
  Lahnstein: { teile: [
    ['mauer', RINGMAUER, 4, { zinnen: true }],
    ['turm', 2, -5, 10.5, 29, { ecken: 5, stange: 6 }],
    ['haus', -11, -1, 15, 10, 12, 9, { reihen: 2, gauben: 2 }],
    ['haus', -16, 4, 8, 10, 11, 8, { vorn: true }],
    ['haus', 13, 4, 11, 8, 11, 0, { dach: 'zinnen', f: 'hell', reihen: 2 }],
    ['rund', 19.5, 7, 2.1, 15, { f: 'hell' }],
  ] },
  Landshut: { breit: 8, teile: [
    ['mauer', [[-32, 7], [-16, 13], [18, 13], [32, 6]], 1.5],
    ['haus', 3, -4, 21, 12, 17, 9, { reihen: 4, gauben: 3, f: 'creme' }],
    ['haus', -21, -2, 25, 9, 12, 6, { reihen: 3 }],
    ['haus', -9.5, 2, 8, 9, 14, 8, { vorn: true, stufen: true, reihen: 3 }],
    ['turm', -2.6, 6, 5, 11, { oben: 'zelt', g: 5 }],
    ['turm', 25, 0, 8.6, 14, { oben: 'zelt', g: 8, erker: true }],
    ['mauer', [[13, 5], [21, 3]], 6],
  ] },
  Luxemburg: { fels: [0xc9b48c, 0xb09a74], teile: [
    ['mauer', [[-32, 12], [-19, 14]], 6],
    ['rund', -14, 8.5, 6.4, 9, { oben: 'platt', loecher: 1 }],
    ['ruine', -1, 14, 13, [[6.5, 8], [2, 7.4], [-6.5, 8.2]], { fenster: [3, 1] }],
    ['rund', 10, 8.5, 6, 7, { oben: 'platt' }],
    ['mauer', [[15, 14], [31, 11]], 4],
    ['mauer', [[-20, -2], [16, -3]], 8],
  ] },
  'Lörrach': { breit: 8, teile: [
    ['mauer', [[-33, 6], [-20, 12], [22, 12], [32, 3]], 2],
    ['turm', -13, -4, 8, 18],
    ['turm', 17, -5, 8.6, 24],
    ['ruine', 2, 2, 27, [[13.5, 13], [8, 12], [-2, 11.4], [-13.5, 12]], { fenster: [7, 2], tief: 13 }],
    ['haus', -27, 2, 10, 7, 5, 5, { reihen: 1 }],
  ] },
  Marburg: { breit: 9, teile: [
    ['mauer', [[-34, 9], [-14, 13], [10, 14], [32, 8]], 0],
    ['haus', -4, -3, 27, 14, 18, 9, { reihen: 4, gauben: 4 }],
    ['haus', 5, 6, 8.5, 10, 13, 8, { vorn: true, reihen: 2 }],
    ['turm', 12.5, 3, 5, 24, { oben: 'haube', g: 9, f: 'palas' }],
    ['haus', 24, -3, 13, 13, 13, 9, { vorn: true, reihen: 3 }],
    ['haus', -27, 5, 17, 7, 6, 5, { reihen: 1 }],
  ] },
  'Nürburg': { breit: 3, teile: [
    ['mauer', oval(26, 15, 12), 5.5],
    ...[1, 3, 9, 11, 6].map((i) => { const [x, z] = oval(26, 15, 12)[i]; return ['rund', x, z, 2.5, 9, { oben: 'kegel', g: 4.6 }]; }),
    ['turm', -1, -3, 8.6, 26, { oben: 'platt' }],
    ['ruine', 14, -3, 15, [[7.5, 12], [2, 11], [-7.5, 10]], { fenster: [4, 2], tief: 8 }],
  ] },
  Passau: { breit: 11, teile: [
    ['mauer', [[-34, 8], [-14, 12], [8, 13], [33, 7]], 2, { f: 'stein' }],
    ['haus', -22, -2, 25, 9, 11, 5, { reihen: 2, f: 'weiss' }],
    ['haus', -3, -4, 14, 13, 18, 8, { dach: 'walm', reihen: 4, f: 'weiss' }],
    ['haus', 17, -1, 24, 11, 14, 1, { dach: 'flach', reihen: 4, d: 'hell' }],
    ['rund', -14, 11.5, 3.3, 6, { oben: 'platt', f: 'stein' }],
    ['rund', 8, 12.5, 3.3, 6, { oben: 'platt', f: 'stein' }],
    ['turm', 33, 6, 4.4, 5, { oben: 'zelt', g: 5, f: 'weiss' }],
  ] },
  Rattenberg: { teile: [
    ['turm', 14, 5, 8.5, 18, { oben: 'stumpf' }],
    ['rund', -11, -5, 7.4, 16, { oben: 'stumpf', loecher: 1 }],
    ['ruine', 1, 2, 16, [[8, 5], [2, 8], [-3, 5], [-8, 9]], { fenster: [3, 1] }],
    ['mauer', [[-23, 5], [-9, 13], [6, 14]], 1],
  ] },
  'Reutte (Österreich)': { breit: 8, teile: [
    ['ruine', -16, 1, 12, [[6, 10], [0, 9], [-6, 8.4]], { fenster: [2, 1], tief: 11 }],
    ['ruine', -4, -1, 13, [[6.5, 17], [2, 17.6], [-2, 15], [-6.5, 15.4]], { fenster: [4, 3], tief: 12 }],
    ['ruine', 10, 1, 17, [[8.5, 7], [0, 8], [-8.5, 9]], { fenster: [4, 1] }],
    ['mauer', [[-30, 5], [-20, 11], [6, 12], [32, 6]], 2],
    ['rund', 31, 3, 3, 7, { oben: 'kegel', g: 2.6 }],
  ] },
  'Rüdesheim': { teile: [
    ['mauer', [[-22, 9], [-4, 13.5], [22, 10]], 3],
    ['ruine', -11.5, 2, 16, [[8, 14.4], [0, 13.6], [-8, 12.6]], { fenster: [4, 3], tief: 10 }],
    ['turm', 0.5, -2, 6.6, 19],
    ['rund', 8, 4, 3, 13, { oben: 'stumpf' }],
    ['rund', 14, -1, 3.8, 24, { oben: 'platt', loecher: 2 }],
    ['ruine', 5.5, 0, 8, [[4, 9], [0, 11], [-4, 13]], {}],
  ] },
  Salzburg: { breit: 16, teile: [
    ['mauer', [[-40, 5], [-26, 12], [22, 13], [41, 5]], 3],
    ['haus', -2, -4, 22, 15, 17, 3.5, { dach: 'walm', reihen: 4 }],
    ...[[-13, 3.5], [9, 3.5], [-13, -11.5], [9, -11.5]].map(([x, z]) => ['rund', x, z, 1.7, 19, { oben: 'kegel', g: 2.4, f: 'palas' }]),
    ['turm', -33, -1, 6, 13],
    ['turm', -23, -2, 6, 16],
    ['haus', -28, -3, 6, 8, 9, 1, { dach: 'flach', reihen: 2 }],
    ['haus', -17, -1, 9, 10, 14, 2, { dach: 'walm', reihen: 3 }],
    ['haus', 18, -2, 18, 12, 14, 4, { dach: 'walm', reihen: 3 }],
    ['haus', 34, -1, 15, 10, 9, 3.5, { dach: 'walm', reihen: 2 }],
  ] },
  Schriesheim: { teile: [
    ['rund', 14, -4, 3.9, 25, { oben: 'platt', stange: 5 }],
    ['ruine', 11, 4, 19, [[9.5, 11], [4, 12], [0, 13.5], [-3, 11], [-9.5, 10]]],
    ['ruine', -4, 1, 11, [[5.5, 16], [0, 17], [-5.5, 16.6]], { fenster: [4, 3], tief: 11 }],
    ['haus', -20, 5, 18, 9, 6, 5, { dach: 'walm', reihen: 2, f: 'gasthaus' }],
    ['mauer', [[-12, 12], [8, 13], [22, 8]], 2],
  ] },
  Siegen: { breit: 3, teile: [
    ['mauer', [[-26, 6], [-10, 13], [20, 13], [27, 7]], 2],
    ['haus', 3, -4, 27, 10, 11, 7, { reihen: 2, gauben: 5 }],
    ['haus', 19, 1, 10, 19, 10.6, 7, { dach: 'walm', reihen: 2, vorn: true }],
    ['rund', -15, 2, 5.6, 12, { oben: 'haube', g: 17, stange: 0 }],
  ] },
  'Singen (Hohentwiel)': { fels: [0xa8a39a, 0x928d84], teile: [
    ['mauer', [[-32, 12], [32, 14]], 2.5],
    ['rund', -25, 9, 7, 5, { oben: 'platt' }],
    ['ruine', -6, 2, 21, [[10.5, 9], [3, 10], [-10.5, 9.4]], { fenster: [6, 1], tief: 14 }],
    ['turm', 13, -4, 4.4, 17, { oben: 'stumpf' }],
    ['ruine', 23, 1, 13, [[6.5, 7], [0, 8], [-6.5, 7.6]], { fenster: [3, 1] }],
  ] },
  'St. Goar': { breit: 9, teile: [
    ['mauer', [[-34, 6], [-20, 14], [20, 15], [34, 7]], -1],
    ['mauer', [[-27, 4], [-14, 9], [22, 9.5]], 5],
    ['ruine', -1, 3, 27, [[13.5, 9.6], [6, 10.4], [-4, 10], [-13.5, 11.6]], { fenster: [7, 1] }],
    ['rund', -19, -4, 6, 17, { oben: 'stumpf', loecher: 2 }],
    ['turm', 19, 1, 7.6, 16, { stange: 5 }],
    ['ruine', -5, -7, 20, [[10, 14], [2, 14.6], [-10, 15]], { fenster: [6, 2] }],
  ] },
  'St. Goarshausen': { teile: [
    ['mauer', [[-24, 5], [-14, 12]], 2],
    ['haus', -6, 1, 16, 10, 14, 9, { stufen: true, reihen: 3 }],
    ['rund', -14, 6, 2.1, 17, { oben: 'kegel', g: 8, f: 'palas' }],
    ['rund', 2, 6, 2.1, 17, { oben: 'kegel', g: 8, f: 'palas' }],
    ['rund', 5, -8, 5.4, 24, { oben: 'platt', f: 'turm' }],
    ['haus', 13, 1, 20, 9, 7, 6, { dach: 'walm', reihen: 2, gauben: 4 }],
    ['mauer', [[4, 11], [23, 9]], 1, { zinnen: true }],
  ] },
  'Staufen im Breisgau': { teile: [
    ['ruine', 3, 4, 31, [[15.5, 12], [6, 12.6], [-4, 11.6], [-15.5, 10.4]], { fenster: [8, 2], tief: 17 }],
    ['turm', -13, -4, 8.6, 19, { oben: 'stumpf' }],
    ['mauer', [[-22, 6], [-13, 12], [16, 13]], 1],
  ] },
  'Traben-Trarbach': { teile: [
    ['ruine', -1, 1, 10.5, [[5.25, 21], [3, 22.6], [0, 21], [-3, 21.4], [-5.25, 23.4]], { fenster: [3, 3] }],
    ['ruine', 14, 1, 17, [[8.5, 2.4], [2, 3.4], [-8.5, 4]], {}],
    ['mauer', [[-22, 6], [-8, 12], [12, 12]], 1],
  ] },
  Vaduz: { teile: [
    ['mauer', [[-21, 11], [0, 14], [14, 13]], 2, { zinnen: true }],
    ['haus', -15.5, 3, 9, 10, 12, 6, { vorn: true, stufen: true, reihen: 3, f: 'weiss' }],
    ['haus', 0.5, 0, 22, 10, 12, 8, { reihen: 3, gauben: 5 }],
    ['turm', 7, -9, 10, 24, { oben: 'zelt', g: 7 }],
    ['rund', 18.5, 3, 6.6, 12, { oben: 'kegel', g: 5.5, kranz: true }],
  ] },
};
