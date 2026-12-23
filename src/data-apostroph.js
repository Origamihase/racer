// Das Deppenapostroph: Was der Chat ruft, wenn der Wagen in einem Ort an einem Ladenschild vorbeikommt, auf dem ein
// Apostroph oder ein Akzent falsch sitzt. Wann er es ruft und was ein Hupen bringt: src/game/schilderjagd.js.
//
// Michael, 22.12.2026: „Das Deppenapostroph muss auch ins Spiel kommen. Check weitere Infos im Wissensarchiv“. Die Jagd
// darauf ist so alt wie der Kanal. Schon 2015 erzählt Adam von „Erikas Testkanal“, der einen ganzen Abonnenten verloren
// hat: „Ich glaube, das hängt damit zusammen, dass sie Erikas Testkanal mit Apostroph geschrieben haben.“ Auf der
// LIVE-Tour 2017 findet er sie in Berlin, Coburg, Dortmund und Saarbrücken, 2018 in Magdeburg, und noch 2023 auf dem
// Currywurstfestival heißt es: „Natürlich darf dann auch im Namen der Apostroph nicht fehlen.“ Was es ist, erklärt er in
// Coburg: „Also quasi falsch gesetzte Akzente oder Plural-S einfach noch mal getrennt oder so.“
//
// t: die Zeile · q: der Beleg, in derselben Schreibweise wie in src/data-aufschriften.js · {wort}: was auf dem Schild steht,
// {seite}/{Seite}: „rechts“ oder „links“ (nie in „…“: map/linksverkehr.js tauscht dort keine Seiten), {taste}: die Hupe,
// {name}/{betrag}: wer wie viel spendet, {nr}/{alle}: das wievielte in diesem Stream. In „…“ steht nur, was Adam wirklich
// gesagt hat. Die Schilder selbst hängen als LAEDEN in src/data-aufschriften.js.
// Prüfstand: tools/schilderjagd-test.mjs, Liste mit Links: plan/AUFSCHRIFTEN.md.

export const APOSTROPH = {
  /** Einmal je Stream, wenn in einem Ort gleich eins kommt: Jemand bittet Adam zu suchen (ausser: nicht in diesem Ort). */
  suche: [
    // Coburg, ein Zuschauer schreibt: „Such nach Schildern mit Deppenapostroph.“
    { t: 'Such mal nach Schildern mit Deppenapostroph! 🔎', q: '9W-j7EIyuj4?t=8856' },
    // … und Adams Antwort
    { t: '„Werde ich hier fündig? In Berlin wurde ich nämlich fündig.“ 🔎', q: '9W-j7EIyuj4?t=8858', ausser: 'Berlin' },
    // München: Einer fragt, ob es irgendwelche Schilder mit Rechtschreibfehlern gibt
    { t: 'Gibt es hier Schilder mit Rechtschreibfehlern? 🔎', q: 'jxYlIGuXPlo?t=4648' },
    // Hamburg, vor der Karte eines geschlossenen Glühweinstands; dann liest er sie Wort für Wort durch
    { t: '„Oh, finden wir wieder irgendwelche schönen Schreibfehler?“ 🔎', q: 'AMnB8bdbpdM?t=5160' },
    // Coburg: „Also, wenn ihr darauf steht, dann sagt gerne Bescheid“, dann achtet er „wirklich akribisch“ auf jeden Laden
    { t: 'Ab jetzt achtet Adam „wirklich akribisch“ auf jeden Laden 🔎', q: '9W-j7EIyuj4?t=10345' },
    // Saarbrücken: Der Chat fragt nach den Deppenapostrophen des Tages, bisher gab es keins
    { t: '„Wenn ihr darauf steht, dann suche ich noch ein paar.“ 🔎', q: 'UOBSMzpMcIM?t=11989' },
  ],
  /** Dazu der Hinweis am oberen Rand. */
  tipp: '🔎 Deppenapostroph entdeckt? Dann hupen ({taste})!',

  /** Der Chat sieht eins kommen. */
  ruf: [
    { t: 'DEPPENAPOSTROPH! 🚨 {Seite}: „{wort}“!', q: '9W-j7EIyuj4?t=8856' },
    { t: '{Seite}! {Seite}! „{wort}“! DEPPENAPOSTROPH! 😍', q: '9W-j7EIyuj4?t=8856' },
    // Dortmund: „Ich wollte noch mal auf dieses Deppenapostroph hinweisen. Ich weiß, die Ereignisse überschlagen sich hier,
    // aber guck mal.“
    { t: 'Ich wollte auf dieses Deppenapostroph hinweisen: {seite}, „{wort}“ ☝️', q: 'ul7OBS7nqoM?t=1746' },
    { t: 'Die Ereignisse überschlagen sich hier, aber guck mal {seite}: „{wort}“!', q: 'ul7OBS7nqoM?t=1746' },
  ],
  /** Ein anderer stimmt ein. */
  echo: [
    { t: 'DEPPENAPOSTROPH! 😂', q: 'ul7OBS7nqoM?t=1746' },
    // München: „Wenn wir nebenbei drauf stoßen, dann ist der Chat sehr dankbar, wenn wir darauf hinweisen. Amüsiert sie zutiefst.“
    { t: 'Amüsiert mich zutiefst 😂', q: '3NLWznkppoM?t=352' },
    // Coburg: Er habe immer auf so was aufmerksam gemacht, „so klugscheißermäßig … da habe ich auch große Freude bei“
    { t: 'Klugscheißen macht halt große Freude 🤓', q: '9W-j7EIyuj4?t=10365' },
    // am Bestellbildschirm in Rom, dann zählt er die Fehler doch auf
    { t: '„Wir legen wirklich keinen großen Wert auf … Orthographie und Grammatik.“ 😇', q: 'kfP-NFIRhgo?t=138' },
  ],

  /** Mini Adam hat gehupt: gefunden! */
  jubel: [
    { t: 'GEFUNDEN! Deppenapostroph! 🎉', q: '9W-j7EIyuj4?t=8856' },
    { t: 'Gefunden! „Dann ist der Chat sehr dankbar“ 🙏', q: '3NLWznkppoM?t=352' },
    // München, einem Passanten erklärt: „Das mache ich hauptberuflich. Ich bin so ein Typ, der bei der Qualitätssicherung
    // für Schilder arbeitet.“
    { t: 'Der arbeitet wirklich bei der Qualitätssicherung für Schilder 🔎', q: '3NLWznkppoM?t=352' },
    { t: 'Schilder suchen, macht man das nicht nebenbei? „Das mache ich hauptberuflich.“ 😎', q: '3NLWznkppoM?t=352' },
  ],
  /** James meldet die Spende dafür; comic: Das Schild ist in Comic Sans, dafür gibt es zehn Euro. */
  james: '🔎 {name} spendet {betrag}: Deppenapostroph Nummer {nr} von {alle} gefunden!',
  // „Angebot aus dem Chat: 10 €, wenn ich Comic Sans finde. Finde ich sehr cool.“ (München, jxYlIGuXPlo?t=4673)
  comic: '🔎 {name} spendet {betrag}: Deppenapostroph Nummer {nr} von {alle}, und das in Comic Sans!',
  /** … und für etwas anderes als ein Apostroph ({fund}). */
  anderes: '🔎 {name} spendet {betrag}: {fund} gefunden!',
  /** Alle in einem Stream gefunden. */
  alle: { t: 'Alle {alle} Deppenapostrophe gefunden! Adam ist jetzt die Qualitätssicherung für Schilder 🏆', q: '3NLWznkppoM?t=352' },
};

/** Was es zu finden gibt, und woran man es erkennt: Dieses Zeichen ist auf dem Beweisfoto rot eingekringelt. */
export const FEHLER = { Deppenapostroph: /[’´]/, Deppenleerzeichen: / / };

/**
 * Was der Chat zu welchem Schild sagt; Schlüssel: sein Name in LAEDEN. wort: was er davon vorliest (ohne: der ganze Name) ·
 * fund: was es ist (ohne: nichts zu holen, Hupen bringt nichts) · ruf: eigene Rufe statt APOSTROPH.ruf · dazu: Gespräche,
 * jede Zeile (z) von jemand anderem.
 */
export const SCHILDER = {
  // Berlin, vor einem Imbiss, dann nimmt er es Zeichen für Zeichen auseinander
  'Snack’s': {
    fund: 'Deppenapostroph',
    dazu: [
      { z: ['„Hier ist wirklich alles falsch, was man falsch machen kann.“ 😂', 'Und das in Comic Sans! 😍'], q: 'sczCF5oOubM?t=4246 WXz9liC7OtA?t=431' },
      { z: ['„Meistens ist es ein Akzent, aber diesmal ist es vielleicht sogar ein Apostroph.“ 🧐', 'Aber warum in „Snacks“? 😭'], q: 'sczCF5oOubM?t=4276' },
    ],
  },
  'Selfiestick’s': {
    fund: 'Deppenapostroph',
    dazu: [
      { z: ['Erst mal ist das ein englischer Plural 🤓', '„Wieso ist da überhaupt jetzt ein Apostroph?“ 😂'], q: 'sczCF5oOubM?t=4253' },
      { z: ['Das Plural-S, „einfach noch mal getrennt“ 😂'], q: '9W-j7EIyuj4?t=8861' },
    ],
  },
  // Magdeburg, ein Eiscafé, das gerade renoviert wird: „Nach dem E haben die dann einen Akzent hingemacht, noch nicht mal
  // auf dem E!“ Seine Begleiter sehen das anders, und dann streiten sie, welche Sprache es ist
  'Eiscafe´': {
    fund: 'Deppenapostroph',
    dazu: [
      { z: ['Das ist aber richtig, Adam 🤓', '„Wie, das ist richtig?“ 😳'], q: 'CcC1Kzms8r4?t=5328' },
      { z: ['Wenn man Französisch hatte, weiß man das 🤓', 'Das ist Italienisch 😂', 'Okay, ich hatte Russisch 😅'], q: 'CcC1Kzms8r4?t=5332' },
    ],
  },
  // „regelmäßig, wenn wir irgendwelche Schilder von Einzelunternehmern finden, die halt Comic Sans als Schriftart haben“
  'Silke’s Haarstudio': {
    fund: 'Deppenapostroph',
    dazu: [
      { z: ['„Angebot aus dem Chat: 10 €, wenn ich Comic Sans finde.“ Da ist es! 💶', '„Finde ich sehr cool.“ 😎'], q: 'jxYlIGuXPlo?t=4673' },
      // Saarbrücken, in einem Laden voller Comic Sans
      { z: ['Wer hatte denn die Idee mit der Schriftart?', 'Welcher Schriftart?', '„Hier ist ja alles Comic Sans.“ 😂'], q: 'UOBSMzpMcIM?t=9091' },
    ],
  },
  'Handy’s im Safe': {
    wort: 'Handy’s',
    fund: 'Deppenapostroph',
    dazu: [
      { z: ['„Man könnte in einem Handyladen eigentlich mit allem rechnen, mit jedem Apostroph.“', 'Und da ist er 😂'], q: '9W-j7EIyuj4?t=10544' },
      // Saarbrücken, über das Schild eines anderen Handyladens
      { z: ['Ein Plural-Apostroph! 😱', 'Ohne hätte es eine „Zwei minus, aber höchstens“ gegeben 📝'], q: 'UOBSMzpMcIM?t=4948' },
    ],
  },
  // Saarbrücken: ein Holzkohlengrill, in dessen Namen der Apostroph erst hinter dem S kam
  'Axels’ Holzkohlengrill': {
    fund: 'Deppenapostroph',
    dazu: [
      { z: ['„Dann ein S und dann Apostroph, das ist schön!“ 😍', '„Das Beste, was ich bisher an Deppenapostrophen gesehen …“ 🏆'], q: 'UOBSMzpMcIM?t=12003' },
      // Currywurstfestival
      { z: ['„Oh, das ist mal so ein typischer Imbiss, der auch mal wirklich wie ein Imbiss aussieht.“', '„Natürlich darf dann auch im Namen der Apostroph nicht fehlen.“ 😂'], q: 'uy5tdNgHiFw?t=45' },
    ],
  },
  // auf der Speisekarte im größten Schnellrestaurant der Welt
  'Pizza’s mit 0 Kalorien': {
    wort: 'Pizza’s',
    fund: 'Deppenapostroph',
    dazu: [
      { z: ['„Da muss es sich bestimmt um einen Fehler handeln.“ 🤔', 'Um zwei sogar 😂'], q: '55LaX28PTu4?t=2182' },
      { z: ['„Sollen wir hier eine Pizza essen?“ 🍕', 'Bei null Kalorien auch zwei 😋'], q: '55LaX28PTu4?t=2190' },
    ],
  },
  // Kein Apostroph, aber verwandt
  'Steh Café': {
    fund: 'Deppenleerzeichen',
    // Rom, am Bestellbildschirm: „Ist eigentlich ein Deppenleerzeichen. Grüße gehen raus.“
    ruf: [
      { t: 'DEPPENLEERZEICHEN! {Seite}: „{wort}“! 😂', q: 'kfP-NFIRhgo?t=138' },
      { t: '{Seite}, „{wort}“: „Ist eigentlich ein Deppenleerzeichen. Grüße gehen raus.“ 👋', q: 'kfP-NFIRhgo?t=138' },
    ],
    dazu: [
      // Bremen: Dort stehe „Steh“ nämlich für Kekse, und Touristen bestellten Tee und kriegten Kaffee
      { z: ['Kein versehentliches Leerzeichen, das ist bewusst gesetzt 😎', '„Steh“ ist nämlich Bremerisch für Kekse 🍪', 'Verstehen Touristen auch häufig falsch 😂'], q: 'ooln78a8Hw0?t=1369' },
      // Saarbrücken, über den Namen einer Dönerbude, der dort so gehört: „Ach so, okay, dann habe ich nichts gesagt.“
      { z: ['„Trotzdem fehlt da ein Bindestrich.“ 🤓', '„So oder so ist das erwähnenswert.“ 😂'], q: 'UOBSMzpMcIM?t=9964' },
    ],
  },
  // Und einmal alles richtig: ein Handyladen ohne
  'Mega-Datenvolumen': {
    ruf: [
      { t: '{Seite}, ein Handyladen „immerhin“ ohne Plural-Apostroph! 😮', q: 'UOBSMzpMcIM?t=4948' },
      { t: 'Guck mal {seite}, ein Handyladen ganz ohne Apostroph! 😮', q: '9W-j7EIyuj4?t=10544' },
    ],
    dazu: [
      { z: ['„Ich gebe eine Zwei dafür. Na ja, Zwei minus, aber höchstens.“ 📝'], q: 'UOBSMzpMcIM?t=4948' },
      // Erfurt
      { z: ['„Ich kann bestätigen, dass dieser Laden zunächst ohne Rechtschreibfehler ist.“ ✅'], q: 'nDh92KoOLdU?t=6692' },
      { z: ['„Ein sehr positives Beispiel“ 👏'], q: '9W-j7EIyuj4?t=10544' },
    ],
  },
};
