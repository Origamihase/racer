// „Ich frage für einen Freund“ (Wunsch des Eigentümers, 26.12.2026: „"frage für einen Freund" soll auch in das Spiel.
// Sieh in das Wissensarchiv für Beispiele“): Adams Floskel für peinliche Fragen, seit März 2017 in über dreißig Videos.
// Alle paar Minuten stellt Mini Adam in einer ruhigen Lücke eine von Adams echten Fragen, gern gleich nach dem Anlass
// (Blitzer, Rempler, Funkloch …), und der Chat antwortet. Eigener Zufall je Stream wie oha.js.
import { hashString } from '../util.js';
import { folge } from '../zufall.js';
import { viewerNameAt } from '../data.js';
import { estimateSpeech, FOLGE_HALTEN } from '../speech.js';

/**
 * Sekunden des Streams. erst: so spät kommt die erste Frage · abstand: so lange danach die nächste · anlass: so lange
 * wartet eine fällige Frage auf einen Anlass, dann darf es auch eine allgemeine sein · funkloch: So lange nach dem Beginn
 * eines Funklochs passt die Frage nach dem WLAN.
 */
export const FREUND = { erst: [120, 240], abstand: [360, 600], anlass: 90, funkloch: 75 };

/**
 * Adams Fragen. frage: was Mini Adam sagt, nah am Wortlaut von damals (die Zuschauer heißen Partypeople) · wenn: Stichworte
 * wie im Chat (FACTS) · nur: was sonst noch stimmen muss · anlass: Sie gehört zu etwas, das eben geschah, und geht vor ·
 * chat: was der Chat darauf antwortet.
 */
export const FREUND_FRAGEN = [
  {
    // Mainz, 19.04.2018, nach einer heiklen Durchsage: „also jetzt mal rein rechtlich, könnte man mir jetzt was? Ich frage
    // für einen Freund.“ (https://youtu.be/RaxZ46YXOaU?t=2302)
    id: 'recht', anlass: true, wenn: 'geblitzt',
    frage: 'Jetzt mal rein rechtlich: Könnte man mir jetzt was? Ich frage für einen Freund.',
    chat: ['Dein Freund bekommt Post von der Polizei Gifhorn 📬', 'Rein rechtlich ist das ein sehr schönes Foto 📸', 'Dein Freund ist auf dem Foto gut getroffen 😂'],
  },
  {
    // Ingolstadt, 15.03.2018, für das Katapult ein Fahrrad ausleihen: „ich frage nur mal für einen Freund … wäre das schon
    // Sachbeschädigung?“ (https://youtu.be/iFPh4Q1aXaY?t=2226)
    id: 'schaden', anlass: true, wenn: 'rempler',
    frage: 'Wäre das schon Sachbeschädigung oder so was? Ich frage nur mal für einen Freund.',
    chat: ['Sag deinem Freund, James schreibt schon die Rechnung 🧾', 'Dein Freund sollte mehr Abstand halten 😅', 'Kommt drauf an. Hat dein Freund eine Werkstatt? 🔧'],
  },
  {
    // Ludwigsburg, 08.02.2018, zu Besuch: „Hast du zufällig WLAN hier? Nur für mein Handy? Alles andere ist schon
    // kombiniert.“ … „Ich frag für einen Freund.“ (https://youtu.be/lO2fVi53ztY?t=8530)
    id: 'wlan', anlass: true, nur: (g) => g.t - g.funklochT < FREUND.funkloch,
    frage: 'Habt ihr zufällig WLAN hier? Nur für mein Handy. Ich frage für einen Freund.',
    chat: ['Ludwigsburg 2018: „Nur für mein Handy? Alles andere ist schon kombiniert.“ 📶', 'So viele SIM-Karten, und dein Freund braucht WLAN 😂', 'Dein Freund steckte wohl eben im Funkloch 📵'],
  },
  {
    // Süßigkeitenmesse, 02.02.2025, nach über dreißig Probierständen: „Wurde euch schon mal schwindelig durch Zucker,
    // Partypeople? Ich frage nur für einen Freund.“ (https://youtu.be/HCFXGOTeka4?t=11)
    id: 'zucker', anlass: true, wenn: 'geladen',
    frage: 'Wurde euch schon mal schwindelig durch Zucker, Partypeople? Ich frage nur für einen Freund.',
    chat: ['Wie viel Popcorn hatte dein Freund denn? 🍿', 'Sag deinem Freund, die Plüschbrause ist zuckerfrei 🥤', 'Süßigkeitenmesse 2025, nach über 30 Ständen. Dein Freund kennt das 🍬'],
  },
  {
    // Berchtesgaden, 26.10.2017, nach einer Spende fürs Probieren von Innereien: „wenn man die rückgängig macht, dann kann
    // man doch ganz normal das erstatten, also ich frage für einen Freund. Okay, Gebühren …“ (https://youtu.be/jn-wmgW15JA?t=3345)
    id: 'spende', anlass: true, wenn: 'spende',
    frage: 'So eine Spende kann man doch ganz normal wieder erstatten? Ich frage für einen Freund.',
    chat: ['Nein, behalten! Sag das deinem Freund 💸', 'Kann man. Aber die Gebühren zahlt dein Freund 🤓', 'Dein Freund hat sie bestimmt schon ausgegeben 😂'],
  },
  {
    // Konstanz, 18.05.2017, im Spieleladen: „Gibt es denn auch so eine Stoßzeit, in der du das weniger im Griff hast? Also
    // ich frage für einen Freund.“ (https://youtu.be/Kj4ybwL1-0Y?t=492)
    id: 'stau', anlass: true, wenn: 'stau',
    frage: 'Gibt es hier denn auch so eine Stoßzeit? Ich frage für einen Freund.',
    chat: ['Ja. Jetzt 😂', 'Dein Freund steckt mittendrin 🚗🚗', 'Stoßzeit ist, wenn dein Freund nicht überholen kann 🐌'],
  },
  {
    // Potsdam, 22.03.2018: „Habt ihr Hunger? Ich frage für einen Freund.“ – „Nicht wirklich.“ – „Das sind so komische
    // Freunde, die immer so viel wissen wollen.“ (https://youtu.be/f1jqNVUH5Co?t=13077)
    id: 'hunger',
    frage: 'Habt ihr Hunger, Partypeople? Ich frage für einen Freund.',
    chat: ['Potsdam 2018: „Habt ihr Hunger?“ – „Nicht wirklich.“ 😂', 'Immer! Was kocht dein Freund denn? 🍝', 'Für deinen Freund eine Currywurst, bitte 🌭'],
  },
  {
    // Magdeburg, 03.05.2018: „Leute, habt ihr am Samstagabend schon was vor? Ich frage für einen Freund.“ – „Ich ja.“ –
    // „Was?“ – „Ich ja.“ – „Ah, cool.“ (https://youtu.be/CcC1Kzms8r4?t=2982)
    id: 'samstag', wenn: 'keinsamstag',
    frage: 'Partypeople, habt ihr am Samstagabend schon was vor? Ich frage für einen Freund.',
    chat: ['Magdeburg 2018: „Ich ja.“ – „Was?“ – „Ich ja.“ – „Ah, cool.“ 😂', 'Für deinen Freund halte ich mir den Abend frei 🙋', 'Kommt drauf an. Was hat dein Freund vor? 👀'],
  },
  {
    // Hero Fest, Oktober 2023, am Messestand: „Habt ihr hier sowas wie eine Bundesnetzagentur, die guckt, ob man auf
    // falschen Frequenzen irgendwas pumpt? Ich frage nur für einen Freund.“ (https://youtu.be/x76mW1qgVns?t=371)
    id: 'frequenz', nur: (g) => g.world.trip?.()?.country === 'DE',
    frage: 'Guckt hier jemand, ob man auf falschen Frequenzen funkt? Ich frage nur für einen Freund.',
    chat: ['Die Polizei Gifhorn: FREQUENZEN LÖSCHEN! 📡', 'Auf welcher Frequenz funkt dein Freund denn? 📻', 'Dein Freund meint nicht zufällig diesen Stream? 😅'],
  },
];

/** Was der Chat auf jede dieser Fragen sagen kann. Das Zitat: Potsdam, 22.03.2018 (https://youtu.be/f1jqNVUH5Co?t=13084). */
export const FREUND_CHAT = [
  '„Das sind so komische Freunde, die immer so viel wissen wollen.“ 😂',
  '„Für einen Freund“, ja klar 😏',
  'Der Freund ist nicht zufällig aus Plüsch? 🤔',
  'Schöne Grüße an den Freund 👋',
  'Dein Freund fragt aber viel 😂',
  'Diesen Freund würde ich gern mal kennenlernen 😄',
];

export class Freund {
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  reset(seed) {
    this.rnd = folge(hashString('Freund' + seed));
    this.faellig = this.zwischen(FREUND.erst);
    this.gestellt = new Set();
    this.gesagt = new Set();
    this.n = 0;
  }

  zwischen([a, b]) {
    return a + (b - a) * this.rnd();
  }

  /** Zieht eine Zeile, die in diesem Durchgang noch nicht dran war, und auch beim Auffüllen nie die aus `schon` (derselben Frage). */
  zieh(liste, schon) {
    let frei = liste.filter((l) => !this.gesagt.has(l));
    if (!frei.length) {
      for (const l of liste) this.gesagt.delete(l);
      frei = liste.filter((l) => !schon.includes(l));
    }
    const l = frei[Math.floor(this.rnd() * frei.length)];
    this.gesagt.add(l);
    return l;
  }

  passt(f) {
    return (!f.wenn || this.g.fits(`[${f.wenn}]`)) && (!f.nur || f.nur(this.g));
  }

  /** Ist es still, und bleibt es das lange genug? Bezahltes (Durchsagen, dsHold) und das Sprachstudio gehen vor. */
  still(text) {
    const g = this.g;
    if (!g.running || g.over || g.ds.pending || g.ds.extra || g.t < g.dsHold || !g.dsQuiet(g.voiceUntil)) return false;
    return g.folgeIn() > estimateSpeech(text) + FOLGE_HALTEN.vorlauf;
  }

  update() {
    const g = this.g;
    if (g.t < this.faellig) return;
    if (this.gestellt.size === FREUND_FRAGEN.length) this.gestellt.clear();
    const da = FREUND_FRAGEN.filter((f) => !this.gestellt.has(f.id) && this.passt(f));
    const f = da.find((x) => x.anlass) || (g.t - this.faellig > FREUND.anlass && da.length ? da[Math.floor(this.rnd() * da.length)] : null);
    if (f && this.still(f.frage)) this.stelle(f);
  }

  stelle(f) {
    const g = this.g;
    let zeile = null;
    let weg = false;
    const antworten = [];
    g.speech.say(f.frage, 'adam', {
      // (die Lücke ist jetzt da: Wer sich vordrängt, lässt die Frage verfallen, und sie kommt ein andermal)
      stale: 1,
      onStart: (d) => {
        this.n++;
        this.gestellt.add(f.id);
        this.faellig = g.t + this.zwischen(FREUND.abstand);
        g.voiceUntil = Math.max(g.voiceUntil, g.t + d + 0.8);
        zeile = g.ui.adam(f.frage, d + 0.8);
        // zwei Antworten auf die Frage, dazwischen eine auf den Freund, jede von jemand anderem
        const name = Math.floor(this.rnd() * 997);
        let t = 0;
        [f.chat, FREUND_CHAT, f.chat].forEach((liste, i) => {
          const text = this.zieh(liste, antworten.map((a) => a.text));
          t += this.zwischen([0.8, 1.8]);
          antworten.push({ t, text, name: viewerNameAt((name + i * 101) % 997) });
        });
      },
      onDrop: () => {
        weg = true;
        if (zeile) zeile.t = 0;
      },
      // Erst nach dem letzten Wort: d ist nur geschätzt, und onEnd folgt auch auf onDrop.
      onEnd: (ganz = true) => {
        if (!weg && ganz) for (const a of antworten) g.later(a.t, () => g.chat(a.text, a.name));
      },
    });
  }
}
