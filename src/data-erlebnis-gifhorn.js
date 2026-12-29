// Bei der Großfamilie in Gifhorn: was Mini Adam an der Parklücke erlebt. Der Eigentümer, 28.12.2026: „Einen Mitleidskauf soll es
// auch in Gifhorn nicht geben, da wir hier besondere Erlebnisse und Erinnerungen haben.“ Darum gibt es dort keinen, das ganze Jahr
// nicht, auch nicht am Weihnachtsmarkt (data-erlebnisse.js OHNE_MITLEIDSKAUF).
//
// Drei Erinnerungen in einem Besuch. Die Sätze sind in SkylineTV LIVE gefallen; was in eigenen Worten dazwischensteht, damit das
// Gespräch auch ohne Vorwissen aufgeht, trägt frei: true (data-erlebnisse.js):
// - das Kinderauto für einen Euro: Gifhorn am 28.09.2017 (youtu.be/XsAC2aZgJEk). Damals hat Adam die Fahrt spendiert, hier fährt er
//   selbst.
// - der übrige Euro, den er nicht loswurde, und der Einkaufswagen mit dem Pfand (derselbe Stream, zusammengefasst in
//   youtu.be/hsQVikM5sw8)
// - die Schlange aus Einkaufswagen „ohne Inhalt“: das Zuschauertreffen in Gifhorn am 03.01.2019 (youtu.be/ja5iKCngI3M). Wer von den
//   Partypeople was sagt, ist nicht zu erkennen: Sie heißen alle „Partypeople“.
//
// Wer damals im Kinderauto saß, kommt nicht vor. Der echte Name des Markts fehlt auch in den Zitaten (data-lafamila.js).
// Die Felder stehen in data-erlebnisse.js, bild und tut in scenes/gifhorn.js. Prüfstand: tools/erlebnisse-test.mjs.

const [ADAM, KUNDIN, PARTY, PARTY2] = ['adam', 'kundin', 'partypeople', 'partypeople2'];
const V17 = 'XsAC2aZgJEk?t=';
const KURZ = 'hsQVikM5sw8?t=';
const TREFFEN = 'ja5iKCngI3M?t=';
const EINWURF = { euro: 1, t: '🚗 1 Euro für das Kinderauto' };
const RUNDE = { tut: 'faehrt', bild: 'fahrt', dauer: 2.6, ton: ['kinderauto'] };

const akte = {
  ankunft: {
    schritte: [
      { w: ADAM, t: 'Krass, oder? Überdachter Parkplatz.', zu: 'chat', bild: 'totale', tut: 'zeigt', chat: true, q: V17 + 2870 },
      { w: ADAM, t: 'Hier gibt es alles, was man braucht. Sogar ein Kinderauto für einen Euro!', zu: 'chat', bild: 'adam', tut: 'erzaehlt', q: V17 + 2881 },
    ],
    chat: [
      { t: 'ÜBERDACHTER PARKPLATZ 😍🅿️', q: V17 + 2870 },
      { t: 'Hier wollte der Chat 2017 unbedingt hin. „Überdachter Parkplatz“, historisch 🛒', q: V17 + 2845 },
    ],
  },
  muenze: {
    schritte: [
      { w: ADAM, t: 'Meint ihr, die nehmen auch Kreditkarte?', zu: 'chat', bild: 'kasten', tut: 'karte', q: V17 + 3269 },
      { w: ADAM, t: 'Nein, nur Münzen. Ich hab zwei Euro klein, das dürfte eigentlich reichen.', zu: 'chat', bild: 'kasten', tut: 'muenzen', chat: true, q: V17 + 3274 },
      { bild: 'schlitz', tut: 'wirft', dauer: 0.75 },
      { bild: 'schlitz', tut: 'drin', dauer: 0.8, zahlt: EINWURF },
    ],
    chat: [
      { t: 'Ein Kinderauto. Er wird es doch nicht … DOCH 😂🚗', q: V17 + 3184 },
      { t: '2017 hat er hier nur eine Fahrt spendiert. Heute sitzt er selbst drin 😂', q: V17 + 3247 },
    ],
  },
  karten: {
    schritte: [
      { w: ADAM, t: 'Kann ich mit Guthabenkarte bezahlen?', bild: 'kasten', tut: 'guthaben', q: 'kXXd296H_pE?t=275' },
      { w: ADAM, t: 'Nein? Dann nehme ich die Kreditkarte.', bild: 'schlitz', tut: 'karte', chat: true, q: 'kXXd296H_pE?t=278' },
      { w: ADAM, t: 'Auch nicht. Aber zwei Euro hab ich klein, das dürfte eigentlich reichen.', zu: 'chat', bild: 'kasten', tut: 'muenzen', q: V17 + 3274 },
      { bild: 'schlitz', tut: 'wirft', dauer: 0.75 },
      { bild: 'schlitz', tut: 'drin', dauer: 0.8, zahlt: EINWURF },
    ],
    chat: [
      { t: 'Mit der Guthabenkarte aus Gifhorn wollte er sogar in New York bezahlen 💳😂', q: 'kXXd296H_pE?t=275' },
      { t: 'Das Kinderauto nimmt nur Münzen 😂', q: V17 + 3274 },
    ],
  },
  fahrt: {
    schritte: [
      { w: ADAM, t: 'Hallo, let’s go!', bild: 'sitzt', tut: 'sitzt', q: V17 + 3289 },
      RUNDE,
      { w: ADAM, t: 'Ja, jetzt fährt es!', zu: 'chat', bild: 'nah', tut: 'faehrt', chat: true, q: V17 + 3297 },
      { bild: 'allein', tut: 'faehrt', dauer: 3 },
      { w: ADAM, t: 'Oh nein. Das hat aufgehört.', bild: 'nah', tut: 'aus', ton: ['stopMusik'], q: V17 + 3412 },
    ],
    chat: [
      { t: 'Schneller als jeder Tesla 🏎️💨', q: V17 + 3297 },
      { t: 'Und die Musik dazu: Dinga dinga dinga dinga 🎶😂', q: V17 + 3472 },
      { t: 'Wie schnell fährt das? „Ja, so 25 Kilobyte“, sagte Adam 2017 😂', q: V17 + 3408 },
      { t: 'Ein Euro. Bester Stream aller Zeiten 😂', q: V17 + 3297 },
    ],
  },
  weiter: {
    schritte: [
      { w: ADAM, t: 'Let’s go! Mal schauen, wie lange das für einen Euro fährt.', zu: 'chat', bild: 'sitzt', tut: 'sitzt', q: V17 + 3331 },
      RUNDE,
      { w: ADAM, t: 'Hat aufgehört, ne?', bild: 'nah', tut: 'stockt', ton: ['stopMusik'], chat: true, q: V17 + 3379 },
      { w: ADAM, t: 'Nee, es fährt noch. Weiter!', zu: 'chat', bild: 'nah', tut: 'faehrt', ton: ['kinderauto'], q: V17 + 3380 },
      { bild: 'allein', tut: 'faehrt', dauer: 2.8 },
      { bild: 'nah', tut: 'aus', dauer: 0.9, ton: ['stopMusik'] },
    ],
    chat: [
      { t: 'Puh, er fährt noch 😂🚗', q: V17 + 3380 },
      { t: 'Bis Ladenschluss sitzen bleiben! 🛒', q: V17 + 3451 },
    ],
  },
  uebrig: {
    schritte: [{ w: ADAM, t: 'Ach, was mache ich denn jetzt mit dem anderen Euro?', zu: 'chat', bild: 'euro', tut: 'euro', chat: true, q: V17 + 3455 }],
    chat: [
      { t: 'Kauf jemandem den Einkaufswagen ab! 🛒', q: V17 + 3591 },
      { t: 'NOCH EINE RUNDE 🚗🚗🚗', q: V17 + 3425 },
    ],
  },
  nochein: {
    schritte: [{ w: ADAM, t: 'Ich habe jetzt noch einen Euro übrig.', zu: 'chat', bild: 'euro', tut: 'euro', chat: true, q: V17 + 3529 }],
    chat: [
      { t: 'Verschenk ihn! Oder leg ihn hin und schau, wer kommt 👀', q: V17 + 3552 },
      { t: 'Wieder dieser eine Euro 😂', q: V17 + 3455 },
    ],
  },
  schlange: {
    schritte: [
      { w: ADAM, t: 'Die Partypeople sind da! Hat jemand eine Idee für die Einkaufswagen?', zu: 'chat', bild: 'korb', tut: 'fragt', q: TREFFEN + 378 },
      { w: PARTY, t: 'Einfach alle zusammen rüber, umdrehen und nochmal zurück.', bild: 'party', tut: 'plan', chat: true, q: TREFFEN + 380 },
      { bild: 'schlange', tut: 'schlange', dauer: 4.4 },
      { w: ADAM, t: 'Das ist definitiv nicht das Niveau, das ich sonst jede Woche habe.', zu: 'chat', bild: 'vorn', tut: 'schlange', q: TREFFEN + 384 },
      { bild: 'kehrt', tut: 'schlange', dauer: 3.6 },
    ],
    chat: [
      { t: 'Partypeople mit leeren Einkaufswagen, wie beim Zuschauertreffen 2019 😂🛒', q: TREFFEN + 355 },
      { t: 'Lauter Einkaufswagen „ohne Inhalt“ 😂🛒🛒🛒', q: TREFFEN + 355 },
      { t: 'Ich habe das Gefühl, die blockieren den ganzen Weg 😂', q: TREFFEN + 351 },
      { t: 'Genau dieses Niveau will ich jede Woche! 😍', q: TREFFEN + 384 },
    ],
  },
  komisch: {
    schritte: [
      { w: ADAM, t: 'Alle Einkaufswagen in eine Reihe, und dann eine Runde über den Parkplatz!', frei: true, zu: 'chat', bild: 'korb', tut: 'fragt', q: TREFFEN + 380 },
      { w: PARTY, t: 'Das sieht ziemlich komisch aus, was wir hier machen, oder?', bild: 'party', tut: 'plan', q: TREFFEN + 455 },
      { w: PARTY2, t: 'Naja, wir sind ein paar Jugendliche, die ein bisschen Spaß machen.', bild: 'party2', tut: 'plan2', chat: true, q: TREFFEN + 459 },
      { bild: 'schlange', tut: 'schlange', dauer: 4.4 },
      { w: ADAM, t: 'Eigentlich hatte ich mir ein paar mehr Leute vorgestellt.', zu: 'chat', bild: 'vorn', tut: 'schlange', q: TREFFEN + 453 },
      { bild: 'kehrt', tut: 'schlange', dauer: 3.6 },
    ],
    chat: [
      { t: 'Einmal hin, umdrehen, zurück. Eingekauft hat niemand etwas 😂🛒', q: TREFFEN + 380 },
      { t: 'Beim Zuschauertreffen 2019 waren es 30 Partypeople 🎉', q: 'ja5iKCngI3M?t=0' },
      { t: 'Ich komme mit einem Wagen dazu! 🛒', q: TREFFEN + 453 },
    ],
  },
};

/** Was er mit dem übrigen Euro tun kann: alles davon hat Adam 2017 versucht oder vorgeschlagen bekommen. */
const euro = {
  kopf: 'Die Großfamilie', wo: 'Überdachter Parkplatz', frage: 'Wohin mit dem Euro?', regel: 'Einen Euro hat Mini Adam noch übrig.',
  tippe: 'Tippe an, was er macht', nimmt: 'macht das', ergebnis: '{w}', nichts: 'Er wird den Euro nicht los', sonst: 'sonst behält er ihn',
  dinge: [
    {
      was: 'Noch eine Runde fahren',
      danach: [
        { w: ADAM, t: 'Komm, eine Runde noch.', bild: 'schlitz', tut: 'wirft', zahlt: EINWURF, q: V17 + 3425 },
        RUNDE,
        { w: ADAM, t: 'Wenn ich bezahle, muss es auch fahren.', zu: 'chat', bild: 'nah', tut: 'faehrt', chat: true, q: V17 + 3391 },
        { bild: 'nah', tut: 'aus', dauer: 0.8, ton: ['stopMusik'] },
      ],
      chat: [{ t: 'Er kommt da nie wieder raus 😂🚗', q: V17 + 3451 }, { t: 'Der Euro ist weg, die Freude bleibt 😂', q: V17 + 3391 }],
    },
    {
      was: 'Einen Einkaufswagen abkaufen',
      danach: [
        { w: ADAM, t: 'Hallo, ich kaufe Ihnen den Einkaufswagen ab. Für einen Euro!', bild: 'kundin', tut: 'kauft', zahlt: { euro: 1, t: '🛒 1 Euro für einen Einkaufswagen' }, q: KURZ + 304 },
        { w: KUNDIN, t: 'Okay, das ist kein Problem.', bild: 'kundin', tut: 'nickt', q: KURZ + 308 },
        { w: ADAM, t: 'Halt, den müssen Sie aber schon noch richtig hinstellen!', bild: 'geht', tut: 'ruft', q: KURZ + 311 },
        { w: ADAM, t: 'Moment, da ist noch Pfand drin. Jetzt habe ich den Euro wieder!', zu: 'chat', bild: 'pfand', tut: 'pfand', chat: true, zahlt: { euro: -1, t: '🛒 1 Euro Pfand zurück' }, q: KURZ + 330 },
      ],
      chat: [
        { t: 'Einkaufswagen gekauft, Pfand kassiert, Euro wieder da 😂', q: KURZ + 330 },
        { t: 'Er wird diesen Euro einfach nicht los 😂', q: V17 + 3496 },
      ],
    },
    {
      was: 'Auf den Boden legen',
      danach: [
        { w: ADAM, t: 'Ich lege ihn auf den Boden und warte, bis jemand kommt.', zu: 'chat', bild: 'boden', tut: 'legt', q: V17 + 3572 },
        { bild: 'leer', tut: 'wartet', dauer: 2.6 },
        { w: ADAM, t: 'Hier ist alles voller Autos, aber keine Leute.', zu: 'chat', bild: 'leer', tut: 'wartet', chat: true, q: V17 + 3543 },
      ],
      chat: [
        { t: 'Niemand da. Typisch überdachter Parkplatz 😂', q: V17 + 3543 },
        { t: 'Ich würde ihn sofort aufheben 👀', q: V17 + 3572 },
      ],
    },
  ],
  ohne: {
    danach: [{ w: ADAM, t: 'Ich werde den Euro einfach nicht los.', zu: 'chat', bild: 'euro', tut: 'euro', chat: true, q: V17 + 3496 }],
    chat: [{ t: 'Der Euro bleibt für immer bei ihm 😂', q: V17 + 3496 }],
  },
};

/** Das Erlebnis (Felder: data-erlebnisse.js). */
export const GIFHORN = {
  name: 'Die Großfamilie', zeichen: '🚗', posten: 'Kinderauto', arm: '🚗 Für das Kinderauto reicht die Streamkasse nicht',
  leute: { [KUNDIN]: 'Kundin', [PARTY]: 'Partypeople', [PARTY2]: 'Partypeople' },
  akte, wahlen: { euro },
  besuche: [
    ['ankunft', 'muenze', 'fahrt', 'uebrig', { wahl: 'euro' }, 'schlange'],
    ['karten', 'weiter', 'nochein', { wahl: 'euro' }, 'komisch'],
  ],
  studio: [
    'Rechts ist eine Parklücke frei. Dahinter steht ein Kinderauto.', // XsAC2aZgJEk 54:34
    'Parklücke frei bei der Großfamilie! Da gibt es ein Kinderauto für einen Euro.', // XsAC2aZgJEk 54:34
  ],
};
