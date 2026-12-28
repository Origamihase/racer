// Hörprobe: Hört man, was das Spiel abspielt? Jedes Geräusch aus src/audio.js wird im Browser gerendert (Web Audio ohne
// Lautsprecher, OfflineAudioContext) und mit Motor, Abrollen, Wind und Regen in der Lage verglichen, in der es im Spiel
// klingt (GERAEUSCHE). Die Klick-Probe ruft hoerProbe auf.
//
// Anlass (22.12.2026, Code-Audit 11, Runde 63): Das ABS lag 17 dB unter der Hörschwelle, das Rubbeln des Wischers im Regen
// 14 dB, die Fugen der Fahrbahn 10 dB und das Lachen vom Band, das das Sprachstudio ansagt, im Regen 5 dB; das Klappern
// des beschädigten Wagens ging gerade unter. Gemerkt hatte es niemand: Alle Prüfstände zählten nur, dass das Geräusch
// abgespielt wird.
//
// Gerechnet wird je Terz: die Energie des Geräuschs in einem Fenster von 0,17 s gegen die Rauschleistung je Hertz der
// Umgebung. Ein kurzer Ton ist im Rauschen zu hören, wenn dieses Verhältnis etwa 10 dB erreicht (Fletcher; Green und
// Swets) – das ist hier 0. Es zählt die beste Terz. Alles läuft durch einen Laptop-Lautsprecher, der unter 150 Hz wenig
// bringt, und die Umgebung bekommt das Grundrauschen eines stillen Zimmers dazu.

/** Die Lagen: was Audio.update dort bekommt (Tempo in m/s). */
export const LAGEN = {
  Stand: {},
  'Tempo 50': { speed: 13.9, throttle: 0.4 },
  'Tempo 100': { speed: 27.8, throttle: 0.5 },
  'Tempo 130': { speed: 36.1, throttle: 0.5 },
  'Tempo 100 im Regen': { speed: 27.8, throttle: 0.5, rain: 1 },
};
const FAHRT = ['Tempo 130', 'Tempo 100 im Regen'];
const REGEN = ['Tempo 100 im Regen'];
const STAND = ['Stand'];

/**
 * Jedes Geräusch und wo man es hören muss. tun: Methode von Audio samt Werten · fahrt: statt eines Aufrufs läuft es in der
 * Fahrt mit (Werte für Audio.update; dann zählt das Lauteste je Sekunde, davon die Mitte) · lagen · db: so weit muss es
 * mindestens über der Hörschwelle liegen (sonst 2). Der Ausschnitt des Rauschens und die Tonhöhen sind gewürfelt: Zwischen zwei
 * Läufen liegen bei den meisten 1 bis 2 dB, beim Klappern bis zu 7.
 */
export const GERAEUSCHE = [
  // Ereignisse der Fahrt, auf der Autobahn wie im Schauer
  ...[['scrape'], ['radKlack'], ['sitcomLaugh'], ['bad'], ['clip', 1], ['pling'], ['coin'], ['kasse'], ['chime'], ['naviAlert'], ['naviGong'], ['nomiChime'], ['jingle'], ['zuschlag'], ['record'], ['horn'], ['megafon'], ['confetti'], ['flash'], ['radar'], ['marktGong'], ['rauschen', 2.8]].map((tun) => ({ tun, lagen: FAHRT })),
  ...['front', 'rear', 'left'].map((zone) => ({ tun: ['crash', zone, 4], lagen: FAHRT, db: 10 })),
  { tun: ['wiperSqueak'], lagen: ['Tempo 130'] },
  // eine Fuge der Fahrbahn und der Übergang auf eine Brücke (game/fahrbahn.js FAHRBAHN)
  { tun: ['thump', 0.35], lagen: ['Tempo 100'], db: 1 },
  { tun: ['thump', 0.85], lagen: ['Tempo 130'] },
  // der Wischer: immer im Regen
  ...[['wiperStrain'], ['wiperStutter', 3], ['wiperTwitch'], ['wiperSweep'], ['wiperGiveUp'], ['wiperClack'], ['whoosh']].map((tun) => ({ tun, lagen: REGEN })),
  // im Stand: Wagen, Ladesäule, Kaugummiautomat, Brunnen, Menüs
  ...[['gear', 'D'], ['gear', 'R'], ['unplug'], ['tuer'], ['click'], ['kgAussteigen'], ['kgEinsteigen'], ['kgMuenze'], ['kgMuenze', true], ['kgRaste'], ['kgHalt'], ['kgTreffer'], ['kgFall'], ['kgFall', false, true], ['kgLeer'], ['kgKlappe'], ['kgKlappeZu'], ['kgScam'], ['kgJa'], ['kgNein'], ['brunnenBlubb'], ['brunnenJingle'], ['schoennbrunHymne'], ['wasserspiel', 3, 0.2], ['diner', 0], ['diner', 1], ['kinderauto'], ['wassermassage', 0], ['wassermassage', 1], ['plumps'], ['scanner'], ['laufband'], ['gong'], ['bondrucker'], ['muenzen'], ['baelle', 0], ['baelle', 1], ['katze', 0], ['katze', 1], ['katze', 2], ['bulle', 0], ['bulle', 1], ['bulle', 2], ['bulle', 3], ['ballon', 0], ['ballon', 1], ['ballon', 2], ['ballon', 3], ['ballon', 4], ['kekse', 0], ['kekse', 1], ['kekse', 2], ['kekse', 3], ['kekse', 4]].map((tun) => ({ tun, lagen: STAND })),
  // was mitläuft
  { name: 'Klappern, leicht beschädigt', fahrt: { rattle: 1 }, lagen: ['Tempo 50'], db: 0, von: ['rattle'] },
  { name: 'Klappern, schwer beschädigt', fahrt: { rattle: 3 }, lagen: ['Tempo 100'], db: 1, von: ['rattle'] },
  { name: 'ABS', fahrt: { abs: 1 }, lagen: ['Tempo 100'] },
  { name: 'Reifen an der Haftgrenze', fahrt: { squeal: 1 }, lagen: ['Tempo 100'], von: ['squeal'] },
];

/** Methoden von Audio, die kein Geräusch sind (Regler, Bausteine, die Musik selbst), und Wololo, ein <audio>-Element. */
export const KEINE_GERAEUSCHE = new Set(['constructor', 'suspend', 'resume', 'init', 'aufbauen', 'level', 'setEnabled', 'update', 'env', 'hornWave', 'clipGeraet', 'unlockClip', 'wololo', 'duckFor', 'stopMusik', 'musik', 'musikTon', 'musikRauschen', 'musikLegen', 'musikTakt', 'musikAus']);
/** Bausteine, aus denen die Geräusche bestehen, und die einzelnen Tropfen im Regen (tick): Sie klingen nie für sich. */
const BAUSTEINE = new Set(['tone', 'noiseBurst', 'beep', 'tick']);
/** Welche der methoden von Audio ein Geräusch machen, das hier niemand misst. */
export const ohneLage = (methoden) => {
  const geprueft = new Set(GERAEUSCHE.flatMap((g) => g.von || (g.tun ? [g.tun[0]] : [])));
  return methoden.filter((m) => !KEINE_GERAEUSCHE.has(m) && !BAUSTEINE.has(m) && !geprueft.has(m));
};

/** In der Seite: rendert alles und gibt je Geräusch und Lage den Abstand zur Hörschwelle zurück (dB). */
async function messen({ lagen, geraeusche }) {
  const Audio = window.__MA.ton.constructor;
  const RATE = 48000;
  const N = 8192;
  // so lange wirkt das Hann-Fenster (Summe seiner Quadrate), in Sekunden
  const FENSTER = (0.375 * N) / RATE;
  const BILDER = 30;
  const terzen = [];
  for (let f = 100; f < 14000; f *= 2 ** (1 / 3)) terzen.push({ f, von: f / 2 ** (1 / 6), bis: f * 2 ** (1 / 6) });
  const cos = Float64Array.from({ length: N }, (_, i) => Math.cos((2 * Math.PI * i) / N));
  const sin = Float64Array.from({ length: N }, (_, i) => Math.sin((2 * Math.PI * i) / N));
  const fft = (re, im) => {
    for (let i = 1, j = 0; i < N; i++) {
      let bit = N >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) [re[i], re[j]] = [re[j], re[i]];
    }
    for (let len = 2; len <= N; len <<= 1) {
      const halb = len >> 1;
      const takt = N / len;
      for (let i = 0; i < N; i += len) {
        for (let k = 0; k < halb; k++) {
          const a = i + k;
          const b = a + halb;
          const x = re[b] * cos[k * takt] + im[b] * sin[k * takt];
          const y = im[b] * cos[k * takt] - re[b] * sin[k * takt];
          re[b] = re[a] - x;
          im[b] = im[a] - y;
          re[a] += x;
          im[a] += y;
        }
      }
    }
  };
  /** Energie je Terz im Fenster ab dem Abtastwert ab, hinter dem Laptop-Lautsprecher. */
  const spektrum = (d, ab) => {
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = (d[ab + i] || 0) * (0.5 - 0.5 * cos[i]);
    fft(re, im);
    return terzen.map(({ f, von, bis }) => {
      let e = 0;
      for (let k = Math.round((von * N) / RATE); k <= Math.round((bis * N) / RATE); k++) e += re[k] ** 2 + im[k] ** 2;
      const tief = (f / 150) ** 4;
      return (e * tief) / (1 + tief);
    });
  };
  /** sek Sekunden Ton, davon nur die Umgebung ('amb') oder nur die Geräusche ('sfx'); je(audio) 30-mal je Sekunde. */
  const klang = async (sek, teil, je) => {
    const ctx = new OfflineAudioContext(1, RATE * sek, RATE);
    const audio = new Audio(() => null);
    audio.aufbauen(ctx);
    audio[teil === 'amb' ? 'sfx' : 'amb'].gain.value = 0;
    je(audio, 0);
    for (let i = 1; i < sek * BILDER; i++) {
      // (angehalten werden kann nur alle 128 Abtastwerte)
      ctx.suspend((Math.round(((i / BILDER) * RATE) / 128) * 128) / RATE).then(() => {
        je(audio, i);
        ctx.resume();
      });
    }
    return (await ctx.startRendering()).getChannelData(0);
  };
  const steht = { speed: 0, throttle: 0, rain: 0, sirenLevel: 0 };
  const umgebung = {};
  for (const [name, lage] of Object.entries(lagen)) {
    const d = await klang(4, 'amb', (audio) => audio.update(1 / BILDER, { ...steht, ...lage }));
    const summe = terzen.map(() => 0);
    let n = 0;
    for (let ab = RATE * 1.5; ab + N < d.length; ab += N / 2, n++) spektrum(d, ab).forEach((e, k) => (summe[k] += e));
    umgebung[name] = summe.map((e) => e / n);
  }
  // das stille Zimmer: 18 dB unter der lautesten Lage, über alle Terzen verteilt
  const zimmer = (Math.max(...Object.values(umgebung).map((u) => u.reduce((s, e) => s + e, 0))) * 10 ** -1.8) / terzen.length;
  const erg = [];
  for (const g of geraeusche) {
    // Ein einzelnes Geräusch klingt dreimal, jedes Mal mit einem anderen Ausschnitt des Rauschens (das lauteste zählt), was
    // mitläuft, über sechs Sekunden. Das erste kommt nach einer halben Sekunde: Der Kompressor am Ausgang braucht so
    // lange, bis er eingeschwungen ist, und schluckt bis dahin bis zu 12 dB – im Spiel läuft er längst.
    const alle = g.tun ? [null] : g.lagen;
    for (const fahrt of alle) {
      const q = fahrt ? { ...steht, ...lagen[fahrt], ...g.fahrt } : steht;
      const d = await klang(6, 'sfx', (audio, i) => {
        if (g.tun && i % (2 * BILDER) === BILDER / 2) audio[g.tun[0]](...g.tun.slice(1));
        audio.update(1 / BILDER, q);
      });
      let spitze = 0;
      for (const v of d) spitze = Math.max(spitze, Math.abs(v));
      const fenster = [];
      for (let ab = RATE * 0.4; ab < d.length; ab += N / 4) fenster.push(spektrum(d, ab));
      for (const lage of fahrt ? [fahrt] : g.lagen) {
        const werte = fenster.map((e) => Math.max(...e.map((v, k) => 10 * Math.log10((v * (terzen[k].bis - terzen[k].von) * FENSTER) / (umgebung[lage][k] + zimmer) + 1e-9) - 10)));
        let db = Math.max(...werte);
        if (fahrt) {
          // je Sekunde das Lauteste, davon die Mitte
          const sekunde = Math.round((4 * RATE) / N);
          const laut = [];
          for (let i = 0; i + sekunde <= werte.length; i += sekunde) laut.push(Math.max(...werte.slice(i, i + sekunde)));
          laut.sort((a, b) => a - b);
          db = laut[Math.floor(laut.length / 2)];
        }
        erg.push({ name: g.name || g.tun.join(' '), lage, db, soll: g.db ?? 2, spitze });
      }
    }
  }
  return { erg, methoden: Object.getOwnPropertyNames(Audio.prototype) };
}

/** Prüft in der geladenen Seite page (mit __MA) jedes Geräusch; gibt die Befunde als Sätze zurück (leer: alles zu hören). */
export async function hoerProbe(page, melde = () => {}) {
  const { erg, methoden } = await page.evaluate(messen, { lagen: LAGEN, geraeusche: GERAEUSCHE });
  const befunde = [];
  for (const m of ohneLage(methoden)) befunde.push(`Audio.${m} fehlt in der Hörprobe (tools/lib/hoerprobe.mjs GERAEUSCHE): Wo muss man es hören?`);
  for (const g of erg) {
    melde(`${g.name} · ${g.lage}: ${g.db.toFixed(1)} dB über der Hörschwelle (mindestens ${g.soll}), Spitze ${g.spitze.toFixed(2)}`);
    if (!(g.db >= g.soll)) befunde.push(`${g.name} ist bei ${g.lage} nicht zu hören: ${g.db.toFixed(1)} dB über der Hörschwelle, mindestens ${g.soll} (src/audio.js)`);
    // (0 dBFS wäre 1: Ein einzelnes Geräusch, das die Hälfte erreicht, übersteuert mit dem nächsten zusammen)
    if (!(g.spitze < 0.5)) befunde.push(`${g.name} schlägt bis ${g.spitze.toFixed(2)} aus, zusammen mit einem zweiten Geräusch übersteuert das (src/audio.js)`);
  }
  return befunde;
}
