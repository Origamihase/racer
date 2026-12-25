// Der Chat entscheidet beim Einparken (Wunsch vom 24.12.2026, #305, Kommentar 8046119576).
// Der Gewinner muss schon beim Aufbau der Szene feststehen, denn genau dieses Mitbringsel trägt er nachher.
import { folge } from '../zufall.js';

const FRAGEN = [
  'Ich lasse den Chat mal entscheiden.', // Hero Fest, kGGewwvJBLs?t=409
  'Könnt ihr mal reinschreiben, was ich hier einkaufen soll?', // Berlin, sczCF5oOubM?t=1021
  'Und dann sollen die hier mal entscheiden, was ich kaufe.', // Coburg, 9W-j7EIyuj4?t=3743
];

export class Kaufwahl {
  constructor(seed) {
    this.rnd = folge((seed ^ 0x7f39) >>> 0);
    this.vorher = [];
    this.frage = Math.floor(this.rnd() * FRAGEN.length);
    this.fragen = this.rnd() < 0.6;
  }

  mische(liste) {
    for (let i = liste.length - 1; i > 0; i--) {
      const j = Math.floor(this.rnd() * (i + 1));
      [liste[i], liste[j]] = [liste[j], liste[i]];
    }
    return liste;
  }

  // Der erste Eintrag ist der damalige Kauf am Ort. Er steht zur Wahl und gewinnt im Mittel jedes zweite Mal.
  // Der Stapel des Ladens bestimmt weiterhin den Gewinner innerhalb der passenden Gruppe.
  plane(dinge, damals, ziehe) {
    const hier = dinge.find((e) => e.t === damals?.[0]);
    const lokal = hier && this.rnd() < 0.5;
    const what = ziehe((e) => dinge.includes(e) && (!hier || (e === hier) === lokal));
    const auswahl = [what];
    if (hier && hier !== what) auswahl.push(hier);
    const rest = this.mische(dinge.filter((e) => !auswahl.includes(e)));
    const n = dinge.length > 2 && this.rnd() < 0.6 ? 3 : 2;
    while (auswahl.length < n) auswahl.push(rest.pop());

    // Bei drei oder mehr Artikeln eine andere Zusammenstellung, bei nur zweien andere Nummern.
    if (auswahl.length === this.vorher.length && auswahl.every((e) => this.vorher.includes(e))) {
      if (n === 3) auswahl.pop();
      else if (rest.length) auswahl.push(rest.pop());
    }
    this.mische(auswahl);
    if (auswahl.length === 2 && this.vorher.length === 2 && auswahl[0] === this.vorher[0] && auswahl[1] === this.vorher[1]) auswahl.reverse();
    this.vorher = auswahl;
    const nummer = auswahl.indexOf(what) + 1;
    const stimmen = this.mische([...auswahl.map((_, i) => String(i + 1)), 'die ' + nummer + '!']);
    const frage = this.fragen ? FRAGEN[this.frage++ % FRAGEN.length] : '';
    this.fragen = !this.fragen;
    return { what, auswahl, frage, stimmen, nummer, nicks: new Set(), i: 0 };
  }
}
