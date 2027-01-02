// Prüft die Regeln des Eigentümers für alles, was Spieler lesen oder hören – in jeder Zeichenkette jeder Datei unter
// src/ (tools/lib/quelltexte.mjs), in docs/index.html, README.md und INSIDER.md: node tools/regeln-test.mjs
//
// Woher das kommt: Die Audits fanden solche Stellen jedes Mal von Hand („Malte“ statt „Walte“ im Chat, 23.11.;
// „Herzinfarkt-TV“, 28.11.), und die Prüfstände davor sahen nur in eine feste Liste von Dateien – eine neue Datei mit
// Texten (Memes, Rubriken, Brunnentexte, Sammlung) lief daran vorbei. Hier zählt jede Datei von selbst mit.
//
// Eine Regel greift nur, wo sie gemeint ist: Was im Code intern so heißen darf (nomi, 'malte' als Schlüssel), steht
// als Ausnahme bei der Regel, mit Grund.
import { readFileSync } from 'node:fs';
import { alleTexte } from './lib/quelltexte.mjs';
import { inventur, palettenAnteil } from './lib/farbinventur.mjs';

let failed = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    failed++;
    console.error('✗ ' + msg);
  }
};

const REGELN = [
  {
    name: 'Der Moderator heißt Walte',
    warum: 'Crew-Liste des Eigentümers: echte Personen nur mit Parodienamen (Audit 2, H5)',
    muster: /\bMalte\b/,
  },
  {
    name: 'Der Bordcomputer heißt OMI',
    warum: 'Testfahrt 20.11.: überall, wo Spieler ihn lesen oder hören, OMI',
    muster: /\bNOMI\b|\bNomi\b/,
    // Namen im Code: three.js-Objekte und Klassen heißen intern Nomi
    ausser: (t) => /^(Nomi|NomiFace|Nomi[A-Z]\w*)$/.test(t.text),
  },
  {
    name: 'Mini Adam ist ein Plüschmann',
    warum: 'Eigentümer 28.11.: nie „Plüschtier“ (er ist kein Tier), auch kein herrenloser Plüschbär',
    muster: /Plüschtier|Plüschbär|Stofftier|Kuscheltier/i,
  },
  {
    name: 'Frau Eber, nie ihr echter Name, nichts Derbes',
    warum: 'Eigentümer 08.12.: Adams ehemalige Lehrerin ist eine echte Privatperson und heißt im Spiel Frau Eber (ihr Name steht auch hier nicht, denn das Repository ist öffentlich); Beschimpfungen ja, aber clever und nicht zu derb',
    muster: /\b(?:Frau|FRAU) L[\p{L}.]|[Ff]otze|FOTZE|[Ff]atze|FATZE/u,
  },
  {
    name: 'Kein „Zukunftsadam“',
    warum: 'Eigentümer 28.11.: tut ihm weh, kommt nirgends vor',
    muster: /Zukunfts-?adam/i,
  },
  {
    name: 'Keine Witze über Krankheit, Verletzung und Tod',
    warum: 'Tribut-Ton: Adam ist im Oktober 2026 verstorben (Audit 3: „Herzinfarkt-TV“ im Chat)',
    muster: /Infarkt|Schlaganfall|Krematorium|Beerdigung|\bSarg\b|\bgestorben|\bverstorben|\bLeiche|Todesfall|Friedhof|Notarzt|Intensivstation|\b(?:Leber|Lunge|Nieren?|Zirrhose)\b|\bRIP\b/i,
  },
  {
    name: 'Kein Rest eines geschmacklosen Witzes',
    warum: 'Zweites Lesen der Transkripte, 22.12.: Die Durchsage „Achtung, Achtung, ich bin ein Kind!“ in Mainz war ein Hörfehler im Archiv, das Original ein geschmackloser Witz eines Zuschauers',
    muster: /\bich bin ein Kind\b/i,
  },
  {
    name: 'Kein berichtigter Hörfehler kommt zurück',
    warum: 'Zweites Lesen der Transkripte, 22.12.: So stand es in Archiv und Spiel, gesagt wurde in beiden Abschriften etwas anderes („weltweit der Flauschigkeit“, „Nee, Deutsche Autobahn“, „dass hier eskaliert wird“, „falsche Bude“ …), oder es sprach nicht Adam. Am 24.12. kam dazu, was das Archiv seitdem berichtigt hat (Code-Audit 11 R75-A4): „nicht in Elend“ (das Dorf), „falsche Hose“, 2,14 € statt 14 €; und mit R76-A8 sieben Behauptungen, die es nach dem zweiten Lesen der Clips nicht mehr gibt: In Hannover war es ein Versprechen und keine Wette, die 745 km stammen aus einem Ortsratespiel; und mit R78-A2 das „Codewort 11“, das ein „F“ war (youtu.be/u8sHNWmPoNY?t=3651)',
    muster: /weltweit der Flüssigkeit|Autobahn ist ein Gott|aber 2\.?000 Autos|dass deeskaliert wird|Limousine Zwetschgen|Gummiband Country|Betrug, falscher Brunnen|Hallo hundert Leute|ich bin ein Unbekannter|Ein Kilo Gummibärchen|vernünftig auf Schienen|der tackert sich ein|Uhr auch einen Wecker|von dem Song Kiss“|Das ist Berg\.|wie ein Kinderclown|Adams erster Urlaub|Splash war Adam|Kinder schätzen Adam auf|Mate-Tee\? „ich liebe|Klopf, klopf und tschüss|Freistück sogar|„Hater-Schaf“|zwei Abos, vier Abos|Familienparkplatz|allein aus Cuxhaven|Adam mag grüne Äpfel|VIP für die Leute|Schirm-Qualität|wir fahren nach Amsterdam|Stufe 7 als Strafe|Folge sollte in Hannover|50 Aromen gleichzeitig|Seilbahn niemals“|der millionste Kunde|Mitleidskauf der letzten Tage“|\b22 Bahnüberg|nicht im Elend“|Adam falsche Route|Krimi-Stimme|Schwarze-Brunnen-Straße|Bad Kreuznach 3\b|Hochgondel|ganz knapp mit 8 Cent“ gewonnen|(?<![\d,])14 € waren in der Schweiz|20 \$ plus Steuern|Sprachstudio, Alarm an|Alten Zehner sogar|alles sehr einfach, aber es ist wunderschön|Eigentlich bin ich zwölf|was ich mich selbst frage|15er-Nuss, Lufthaken|jetzt 300 Zuschauer – Rekord|holen Stühle raus|Wette verloren\. Adam sollte|km in die falsche Richtung wie bei Paris|„Sternanis“|vertippt sich beim Anrufen|Frankenmuth: Adam fliegt aus dem Laden|keiner sieht den anderen|Auf der Burg Staufen ist ein Handy|„11“! So hieß 2018|Codewort „?11\b/i,
  },
  {
    name: 'Kein Zitat ohne das Wort, von dem es lebt',
    warum: 'Code-Audit 11 R76-A7, 24.12.: „Schade, dass niemand gespendet hat“ stand als Zitat im Chat, beim Mitlesen jedes Mal höchstens 15 s nach einer Spende. Im Original (youtu.be/lO2fVi53ztY?t=9585) hatte einer gespendet, der sich „niemand“ nannte. Ebenso R78-A1: „Oh, meine Mutter hat gespendet!“ nach jeder beliebigen Spende, der Zuschauer hieß „Meine Mutter“ (youtu.be/jn-wmgW15JA?t=1881)',
    muster: /\bniemand gespendet hat\b|\bmeine Mutter hat gespendet\b/,
    ausser: (t) => /„niemand“|„Meine Mutter“/.test(t.text),
  },
  {
    name: 'Kein Satz mit traurigem Doppelsinn',
    warum: 'Tribut-Ton: Harmlos gemeinte Sätze lesen sich seit Oktober 2026 anders – „soll im Spieleparadies abgeholt werden“, „geht nicht in das Licht“, die Mama, die nicht mehr am Bahnhof wartet (Durchsicht der Ortstexte, 22.12.)',
    muster: /\b(?:ins|ans|in das) Licht\b|Adam[^.!?]*\bim \S*paradies|paradies[^.!?]*\babgeholt|(?:Mama|Mutter)[^.!?]*\bwartet\b[^.!?]*\b(?:nicht|umsonst|vergeblich)\b|\bKörper liegt\b|Adam[^!?]*\b(?:kippt um|(?:bricht|klappt|sackt) zusammen)\b|Adam.*[🧟🪦💀]|\bim Himmel\b|\bvon oben zu\b|\bletzte (?:Reise|Ruhe)\b/iu,
  },
  {
    name: 'Kein Abschied mit traurigem Doppelsinn',
    warum: 'Tribut-Ton: Auch Sätze über Schluss, Weggehen und Wiederkommen lesen sich seit Oktober 2026 anders – „Alles hat ein Ende“, „Ich komme doch immer zurück“, „Falls ihr irgendwo meine Stimme findet“ (Durchsicht aller Chatzeilen, 22.12.)',
    muster: /\bhat ein Ende\b|\bdas Ende\?|\bAbgang\b|\bAdam ist (?:raus|weg|fort)\b|\bohne Adam\b|\bAdams? Paradies|\bAb ins Paradies\b|Adam[^!?]*\bam Himmel\b|\bins Nichts\b|\bweg zu sein\b|\bnie wieder (?:seh|hör|da\b)|\bhast mich verloren\b|\bkomme? [^.!?]*\bimmer (?:wieder )?zurück\b|\bendlich wieder da\b|\bmeine Stimme find|\bnächste Mal offline\b|\bdass der Stream [^.!?]*\baufhört\b|\b(?:Letzter|bisher letzte) Stream\b|\bman überlebt\b|\bIch lebe\b|\blebenslang\b|\bGrüße vom Grab|\bHallo, Grab|\bEngel-Alarm\b/iu,
  },
  {
    name: 'Kein Satz über Adam, der heute traurig klingt',
    warum: 'Tribut-Ton: „Adam wäre jetzt …“, „Ein Schritt näher an Adams Traum“, „Ich bin noch Adam“ und „Hier ist deine Mama, ich warte auf dich“ lesen sich seit Oktober 2026 anders. Mini Adam darf („Der alte Mini Adam würde …“), Kanzler Adam auch (zweite Durchsicht aller Chatzeilen, 22.12.)',
    muster: /(?<!Mini |Kanzler )\bAdam (?:wäre|würde|hätte)\b|(?<!Mini )\bAdam hat die Gefahr\b|\bnäher an Adams\b|\bAdams \S*traum näher\b|\bich bin noch (?:der echte )?Adam\b|\bich fühle mich einsam\b|\bChance verdient\b|\bjetzt Rentner\b|\bMama\b.*\bIch warte\b|\bhat es überlebt\b|\bBucketlist\b|\bErlösung\b|\bverlorene[nr]? Seelen\b|\bmeines Lebens\b|\bmich komplett ersetzt\b/iu,
  },
  {
    name: 'Kein Zitat, das heute nach Kummer klingt',
    warum: 'Tribut-Ton: Sorgen, Erschöpfung und Vorwürfe waren im Stream ein Scherz, seit Oktober 2026 lesen sie sich anders – „Wir haben doch alles getan!“, „Ich habe Weltschmerz“, „der soziale Akku“, „80 Stunden Streamer“, „Euch trifft keine Schuld“ (dritte Durchsicht aller Zeilen, 22.12.)',
    muster: /\bWeltschmerz\b|\bSorgentelefon\b|\bsoziale[rn]? Akku\b|\b80 Stunden\b|\bnicht leicht, Leute\b|\bKameramann verloren\b|über mich schlecht reden\b|\bSprung vom (?:Turm|Dach|Hochhaus)\b|\balles getan\b|\bich habe alles gegeben\b|\bprivat nicht mehr bekommt\b|\bwerde ich nie\b[^.!?]*\bvergessen\b|\btrifft keine Schuld\b|\bIch will nach Hause\b|\bEnde böse enden\b|\bin den letzten 80 Jahren\b|\bNächstes Mal sitzt\b|\bversprach mal\b|\bin Elend endet\b|\bneu geboren\b|\b65 Jahre alt\b|\bmitten im Satz leer\b|-Karriere\? Vorbei\b|\bWir auch, Adam\b/iu,
  },
  {
    name: 'Kein Ortswitz, der an ein echtes Unglück am selben Ort erinnert',
    warum: 'Durchsicht aller Ortstexte, 22.12.: der Freefall-Turm bei Orlando (dort verunglückte 2022 ein Jugendlicher), das „Unglück“ in der alten Grube von Alsdorf (1930), im Auto um den Brunnen von Mannheim (2025), die Schießbude in Erfurt (2002). Die Weihnachtsmärkte prüft weihnachtsmarkt-test',
    muster: /\b(?:Orlando|Kissimmee|Florida)\b.*\bFree-?fall|\bFree-?fall.*\b(?:Orlando|Kissimmee|Florida)\b|\bUnglück\b.*\bAlsdorf\b|\bAlsdorf\b.*\bUnglück\b|\bErfurt(?:er)?\b.*(?:Schießbude|\bHinterhalt\b)|\b(?:Berlin|Magdeburg|Mannheim|Leipzig|Volkmarsen|Trier|Münster)\b.*\b(?:mit dem|im|per) (?:Auto|Tesla|Wagen)\b.*(?:\b(?:um|über|durch|auf) (?:den|die) (?:Brunnen|Platz|Markt|Innenstadt|Fußgängerzone)|\bangepeilt)|\bTesla\b.*\bangepeilt\b/iu,
  },
  {
    name: 'Kein Witz über den Drachenlord',
    warum: 'Durchsicht aller Ortstexte, 22.12.: Rund um Altschauerberg wurde ein Mensch jahrelang belästigt, das ist kein Stoff für einen Witz. Eine Chatzeile in Köln nannte den Ort',
    muster: /\bAltschauerberg\b|\bEmskirchen\b|\bDrachenlord\b/i,
  },
  {
    name: 'Kein Witz aus dem Stream an der Gedenkstätte',
    warum: 'Am 11.1.2018 war Adam in der Gedenkstätte Auschwitz und bat den Chat, dort keine Witze zu machen. Zehn harmlos gemeinte Zeilen hatten trotzdem diesen Stream als Quelle, eine davon war genau diese Bitte. Aus beiden Aufzeichnungen kommt nichts ins Spiel (Abgleich mit dem Wissensarchiv, 22.12.)',
    muster: /fssRLdvwYOA|qbkuRuKslQg|\bAuschwitz\b|O[śs]wi[ęe]cim|\bkeine Witze über den Ort\b|\bviolette[nr]? Quadrate\b|\bGesamtsituation\b|\bLäden, die so heißen wie ich\b|\bunter besonderem Druck\b|\bsprachlos, sprachlos\b|\bnach Südafrika!“|\bfand den eh fürchterlich\b|\bdenkt, der Stream ist vorbei\b/iu,
  },
  {
    name: 'Kein berichtigtes Jahr kommt zurück',
    warum: 'Das Wissensarchiv nannte bis zum 22.12. zu jedem Video den Tag, an dem es hochgeladen wurde. Zehn Chatzeilen hatten deshalb ein falsches Jahr: In New York war Adam 2019, in Seattle 2021. Für jede Zeile mit einer Jahreszahl zählt der Tag des Streams',
    muster: /\bBaden-Baden 2020\b|\b2024 war es der „schöne Doppelbrunnen“|\bKatzencafé München 2020\b|\b(?:New York|NYC) 2020\b|\bSeattle 2022\b|\bDortmund 2019: Mitten im Abo-Aufruf\b|\bAb 400 € hieß es 2017\b/u,
  },
  {
    name: 'Kein Stand von damals in der Gegenwart',
    warum: 'Code-Audit 11 R83-A50, 31.12.: „In Deutschland gibt es nur drei“ Mobilfunknetze, sagte eine Durchsage. Das stimmte im April 2018, als Adam es sagte (youtu.be/aNI0JC6-m9M?t=5205), seit dem 8.12.2023 sind es vier',
    muster: /\bIn Deutschland gibt es nur drei\b/,
  },
  {
    name: 'Keine Politik',
    warum: 'Eigentümer 28.11. zu den Durchsagen: kein Maaßen, keine Politik',
    muster: /Maaßen|\bAfD\b|\bCDU\b|\bCSU\b|\bSPD\b|\bFDP\b|Bundeskanzler|Merkel|Scholz\b|Trump|Putin/,
  },
  {
    name: 'Keine echten Marken und keine herausgenommenen Personen',
    warum: 'Eigentümer 24.11./28.11./29.11.: Plüschbrause ohne „Holy“, „Elektronische Bucht“ statt des Markennamens; Jana ist raus',
    muster: /\beBay\b|\bHoly\b|\bJana\b|Coca-?Cola|Pepsi|McDonald|Burger King|Red Bull|Haribo|Dream[- ]?Hack/i,
  },
  {
    name: 'Stimmen, Namen und Marken nach den Vorgaben des Eigentümers',
    warum: 'Der Eigentümer hat am 23.12. Nils freigegeben. Zehäffchen, die Regeln für Durchsage-Stimmen und die Marken in den Brunnensprüchen bleiben.',
    muster: /Turbo-Tina|Flüster-Fritz|Amtsrat Förmlich|\bWils\b|!CF\b|\?CF\b|Ritter Sport|Mozartkugel|BahnCard|\bNemo\b|Rainer Zufall/,
  },
  {
    name: 'Kein „Dagegen zahlen“ beim Streamabbruch',
    warum: 'Eigentümer 29.11.: „soll nicht ins Spiel“',
    muster: /Dagegen zahlen|Gegen-?Topf/i,
  },
  {
    name: 'Abspann ohne „Größte Spende“ und „Großbieter vom Dienst“, Navi ohne „Ferngesteuert von“',
    warum: 'Eigentümer 24.11./25.11./26.11.',
    muster: /Größte Spende|Großbieter vom Dienst|Ferngesteuert von/i,
  },
  {
    name: 'Kein Text zeigt einen leeren Platzhalter',
    warum: 'Audit 2 (fillTemplate) und Audit 3 (Dauerlauf): „undefined“, „NaN“ oder „[object Object]“ in einem Satz',
    muster: /\bundefined\b|\bNaN\b|\[object /,
    // genau das Wort allein ist ein Vergleich im Code (typeof x === 'undefined'), kein Satz
    ausser: (t) => /^(undefined|NaN)$/.test(t.text),
  },
  {
    name: 'Die großen Streamer nur mit Parodienamen',
    warum: 'Crew-Liste des Eigentümers: König Knolli und BontanaBack; am 22.12. kam Scarbex dazu (src/game/grosse.js)',
    muster: /\bZar?bex|\bKnossi|\bMontana ?Black/i,
  },
  {
    name: 'Ein Wort, eine Schreibweise',
    warum: 'Code-Audit 11 R74-A4: Abschriften schreiben, wie sie hören. Im Chat standen „Fletball“ neben „Fleetball“ (Wiki), „1000 Euro Mikrofon“, „25%“ und „wer dahinter steckt“',
    muster: /\bFletball|\bHerofest\b|„[^“]*\d%|\d Euro[ -]Mikrofon|\bwer dahinter steckt\b/,
  },
  {
    name: 'Etwas passt in den Kofferraum, nicht im Kofferraum',
    warum: 'Code-Audit 11 R78-A4: „Passt im Kofferraum ein Riesen-Backgammon?“ stand im Chat (gefragt ist wohin, nicht wo)',
    muster: /\b[Pp]ass(?:t|en|te|ten)\b[^.!?„“]*\b(?:im|in der|in dem) (?:Kofferraum|Koffer|Auto|Wagen|Tesla|Rucksack|Beutel|Kiste|Tasche|Box|Tüte|Automaten|Packstation)\b/,
  },
  {
    name: 'Das Lokal in Chicago heißt Ed Debbie’s',
    warum: 'Eigentümer 28.12.: „Den originalen Namen würde ich hier nicht verwenden. Nimm etwas, nah am Original, dass man leichter aussprechen kann.“',
    // (Bausteine und Dateien heißen weiter edDebevics, und die Quelle in der Wikipedia trägt ihren Namen)
    muster: /\bDebevics?\b/i,
  },
  {
    name: 'Der Supermarkt in Gifhorn heißt Die Großfamilie',
    warum: 'Eigentümer 28.12. über „La Famila“: „Wir sollten hier auch nicht den originalen Namen verwenden“, „Die Großfamilie ist besser :)“',
    // (Bausteine heißen weiter laFamila)
    muster: /(?<![\w/])(?:La[ -])?Famil(?:a|ia)(?!\w|\.js)/i,
  },
  {
    name: 'Nirgends „Auch für Erwachsene“',
    warum: 'Eigentümer 28.12. über das Schild am Kinderauto: „Streiche bitte "Auch für Erwachsene"“. Adams eigener Satz („… sondern auch die Erwachsenen“) bleibt',
    muster: /\bfür Erwachsene\b/i,
  },
];

const texte = alleTexte().filter((t) => {
  // gepackte Daten (Karte, Landschaft, Wasser): lange Ketten ohne Leerzeichen sind keine Sätze
  if (t.text.length > 200 && !/\s/.test(t.text.slice(0, 200))) return false;
  return true;
});
ok(texte.length > 15000, `nur ${texte.length} Zeichenketten in src/ gefunden: liest tools/lib/quelltexte.mjs noch richtig?`);
// der Leser selbst: Er muss die Sätze finden, an denen die Regeln hängen (sonst prüfte dieser Prüfstand nichts)
for (const [datei, satz] of [['src/data.js', 'Schöner Brunnen'], ['src/data-memes.js', 'Rollstuhl-Holger'], ['src/game/brunnentexte.js', 'Brunnen'], ['src/ui/menus.js', 'Shop']]) {
  ok(texte.some((t) => t.datei === datei && t.text.includes(satz)), `${datei}: „${satz}“ nicht unter den gelesenen Zeichenketten`);
}

const seiten = ['docs/index.html', 'README.md', 'INSIDER.md'].map((datei) => ({ datei, text: readFileSync(new URL('../' + datei, import.meta.url), 'utf8') }));
for (const r of REGELN) {
  const treffer = texte.filter((t) => r.muster.test(t.text) && !(r.ausser && r.ausser(t)));
  ok(!treffer.length, `${r.name} (${r.warum}):\n${treffer.slice(0, 12).map((t) => `    ${t.datei}:${t.zeile}  „${t.text.replace(/\s+/g, ' ').slice(0, 100)}“  → ${(t.text.match(r.muster) || [])[0]}`).join('\n')}${treffer.length > 12 ? `\n    … und ${treffer.length - 12} weitere` : ''}`);
  for (const s of seiten) {
    // (die Anleitungen dürfen über einen Platzhalter schreiben; die übrigen Regeln gelten auch dort)
    if (r.name.startsWith('Kein Text zeigt')) continue;
    const m = s.text.match(r.muster);
    ok(!m, `${s.datei}: ${r.name} → „${m && m[0]}“`);
  }
}

// Gegenprobe: Jede Regel schlägt an ihren Beispielen an (ein Muster mit Tippfehler fände nie etwas und bliebe grün)
const HOERFEHLER = [
  'Schluck Wasser? „Wir huldigen in Gemeinschaft weltweit der Flüssigkeit“ 💧',
  '[ab] „Die deutsche Autobahn ist ein Gott“ 🙏',
  'Wolfsburg laut Adam: Mikrostaat „mit nur zwei Einwohnern, aber 2000 Autos“ 🚗',
  '„Habt ihr nicht damit gerechnet, dass deeskaliert wird?“ 😌',
  'Oktoberfest 2017: keine Fontäne, kein Licht. „Betrug, falscher Brunnen“ ⛲',
  'Kissimmee, „bekannt von dem Song Kiss“. Na klar, Adam 😂',
  'Adams erster Urlaub war „ziemlich langweilig“. Diese Strecke auch 😴',
  'Kaiserburg Nürnberg: Hufabdruck gefunden. „Das Freistück sogar. Bonus.“ 🐴',
  'Früher allein aus Cuxhaven nach Köln, nur für einen Abend Studiopublikum 🚆',
  'Was summt da? 2017 war’s ein Hotelkühlschrank, von Adam „Hater-Schaf“ getauft 🐑',
  'Falls jemand fragt: Adam mag grüne Äpfel, Granny Smith 🍏',
  'Saftpause! Aber bitte nicht wieder 50 Aromen gleichzeitig 🥤',
  '[langsam] Zu lahm? Auf 0,25-fach „bewegt sich die Seilbahn niemals“ 🚡',
  '„Sie sind der millionste Kunde!“ Freiburg bekam Adams angebissenen Käsekuchen 😂',
  'Bludenz 2022: ein Euro pro Keks, „der teuerste Mitleidskauf der letzten Tage“ 🍪',
  'Netz in Kapstadt top: „Wir sind in Kapstadt und nicht im Elend“ 📡',
  'Adam falsche Route 🙈',
  'Herr Schönnbrun und seine „komische Krimi-Stimme“ 🕵️',
  'Bielefelds Schwarze-Brunnen-Straße: „Aber die Brunnenstraße hat gar keinen Brunnen.“ 🙄',
  'Bad Kreuznach, Bad Kreuznach 2, Bad Kreuznach 3 – einfach auf der Straße laufen 😂',
  'Bochum, Hochgondel: Adam hat die Hose voll, „denn ich bin 20 Meter über dem Erdboden“. Und es wackelt 😱',
  'Einmal hat eine Stadt „ganz knapp mit 8 Cent“ gewonnen. Das wird eng 😬',
  'Danke! 14 € waren in der Schweiz mal „zwei Sekunden Datenvolumen“ 😅',
  'In New York gab’s den Schirm im Spielzeugladen, 20 $ plus Steuern 😂',
  'Sprachstudio, Alarm an! 🚨',
  '„Alten Zehner sogar. Oha, großzügiger Samariter“ 🙏',
  '„Es ist irgendwie alles sehr einfach, aber es ist wunderschön.“ ✨',
  '„Eigentlich bin ich zwölf. Das glaubt mir doch keiner.“ 🧒',
  'Was ist eigentlich das Ziel? Adam 2017: „Das ist etwas, was ich mich selbst frage.“ 🤔',
  'Werkstatt! Schnell kompetent wirken: „15er-Nuss, Lufthaken, Hunderter-Muffe“ 🔧',
  '„Wir sind jetzt 300 Zuschauer – Rekord“, und heute? 🚀',
  'Schneeregen in Krakau, Adam als Wirt: „Heute den ganzen Tag 2 Grad, holen Stühle raus“ 🪑🥶',
  'Hannover 2022: Wette verloren. Adam sollte bei der nächsten LAN in der Halle schlafen 🛏️',
  'Immerhin keine 745 km in die falsche Richtung wie bei Paris statt Hamburg 😅',
  'In Ludwigsburg liest Adam „Sternanis“ falsch vor. Urteil: „Ab sofort heißt du Kaninchen“ 🐰',
  'Bühl: Adam vertippt sich beim Anrufen und hat plötzlich einen Fußballprofi dran 📞😅',
  'Frankenmuth: Adam fliegt aus dem Laden. Grund laut ihm: „Datenschutzpapier“ 📄',
  'Treffpunkt Fundbüro in Riedlingen: Beide stehen direkt davor, keiner sieht den anderen 📞',
  'Fundbüro: Auf der Burg Staufen ist ein Handy gefallen. Wessen Handy war das?',
  '„11“! So hieß 2018 das Codewort für „Stream weg“ 😬',
];
const DOPPELSINN = [
  'Der kleine Adam möchte im Spieleparadies von Bocholt abgeholt werden.',
  'Hier war Adam schon als Kind, im Blumenparadies 🌷',
  '„Party People, geht nicht in das Licht!“',
  'Eilmeldung: Adams Mama wartet diesmal nicht am Bahnhof in Siegen.',
  'Null Uhr nachts. Der Körper liegt schon, der Rest fährt 🚲',
  'Adam fährt im Einkaufswagen über die Straße. Und kippt um 🛒',
  'Adam im Gruselkostüm: sieht aus wie immer 🧟',
];
const ABSCHIED = [
  '„Alles hat ein Ende, nur die Wurst hat zwei.“ 🌭',
  '„Tschüssikowski!“ – Adams Abgang von 2018 👋',
  '„Peace an euch.“ Und Adam ist raus ✌️',
  'Aufstiegsfeier Kiel 2024: Die Fans sangen, ohne Adam wär da gar nichts los 🎶',
  '„Wir bleiben in Kontakt“? Sagt Adam, „weil ich sie nie wieder sehe meistens“ 😂',
  '„Ich komme doch immer zurück, das sind doch nur Scherze.“ ✔️',
  '[start] „Ich war vor ein paar Jahren hier und jetzt bin ich endlich wieder da.“ 🙌',
  'Ton weg? „Falls ihr irgendwo meine Stimme findet, sagt mir Bescheid“ 🔇',
  'Offline! „Wenn ich das nächste Mal offline bin, denke ich an euch“ 📵',
  'Schluss? Adams Versprechen 2017: „Ich will nie, dass der Stream vor 22 Uhr aufhört.“',
  'Bilbao 2019: laut Rekordliste der bisher letzte Stream mit Selfie-Stick 🤳',
  'Ohne Kratzer da. Wie Adam nach dem Maisbad: „Aber man überlebt es und darum geht es doch.“',
  'Grüße vom Grabbrunnen!',
];
const HEUTE_TRAURIG = [
  'Daneben! Adam wäre ja „für einen Übungsschlag“ 🎯',
  'Adam würde ja Schneekugeln sammeln, wenn die nicht so viel Platz bräuchten ❄️',
  '{kmh} km/h. Adam hat die Gefahr heruntergespielt 😂',
  'Abo! Ein Schritt näher an Adams Traum: „Ich hab eine Million in meinen Träumen.“ 💭',
  'Danke! Rückt Adams Millionärstraum näher: Süßigkeiten-Lkw mit Kanone 🍬',
  'Falls du gerade eingeschaltet hast: „Ich bin noch Adam“ 😄',
  'Neu hier? Keine Sorge: „Ja, ich bin noch der echte Adam.“ 😄',
  '[mau] Kaum was los? „Ich fühle mich einsam … feel in Reihen lonely“ 🏡',
  'Mini Adam hat „noch eine weitere Chance verdient“ 😄',
  '[langsam] So gemächlich heute. Adam ist ja „jetzt Rentner“ 👴',
  'Hallo Mini Adam, hier ist deine Mama. Ich warte in Siegen auf dich.',
  'Von Kehrig aus haben wir Trier leider nie erreicht. Trier hat es überlebt.',
  'Ziel erreicht! „Jetzt kann ich das mal von der Bucketlist streichen.“ ✅',
  'Ziel! „Erlösung incoming.“ 🙏',
  '„Ein Haufen von 500 verlorenen Seelen, die alle glauben, da kommt gleich ein Bus“',
  '[lange] Fühlt sich an wie „der längste Winter meines Lebens“. Sagt Adam alle zwei Stunden 🥶',
  '[studio] Das Sprachstudio übt schon. Adam macht weiter, „bis KI mich komplett ersetzt“ 🤖',
];
const KUMMER = [
  'Adams Komparsen-Karriere? Vorbei: „Wir können dich nicht mehr benutzen.“ 🎬',
  'Radio aus! „Ich habe Weltschmerz, deswegen kann ich die Nachrichten nicht hören.“ 📻',
  '„80 Stunden Streamer“, sagt Adam. Da kommt kein Hund hinterher 🐶',
  'Adams Sorgentelefon von 2017: „das Gespräch wird vertrauensvoll behandelt“ ☎️',
  '[akku] Akku knapp? Schlimmer ist nur, „wenn der Akku halt leer ist, der soziale Akku“ 🔋',
  '„Mit Live-Chat könnte ich rund um die Uhr mitleben.“ Wir auch, Adam 💙',
  '[lange] „Es ist schon nicht leicht, Leute.“ Adam über den Beruf Streamer 😅',
  'F. „Wir haben den Kameramann verloren.“ 😂',
  '„Jetzt werden die über mich schlecht reden. Nein! Und ich krieg\'s nicht mit.“ 😱',
  'Heil angekommen! Adam nach dem Sprung vom Turm: „Ist super easy, ist gar kein Problem“ 😎',
  'Ausfahrt weg? „Wir haben doch alles getan!“ 👽',
  '„Tut mir leid. Versuchen Sie es morgen noch mal. Sie sehen ja, ich habe alles gegeben.“ 👋',
  'Danke! Für Adam sind das „Komplimente, die man privat nicht mehr bekommt“ 💛',
  '„Diese Leute werde ich nie, nie vergessen.“ Adam 2017 über seine Unterstützer ❤️',
  'Zuschlag! „Euch trifft keine Schuld.“ 😇',
  'Genf, viel Französisch später, sagt Adam nur noch: „Ich will nach Hause.“ 😅',
  'Modellstadt mit echtem Wasser: Adam liebt das. Bei ihm „würde das Ende böse enden“ 🚂💦',
  'Spanien! Adams Versprechen aus Bilbao: Nächstes Mal sitzt das Spanisch 🇪🇸',
  'Schottland 2018, laut Adam „mein einziger privater Urlaub …, glaube ich, in den letzten 80 Jahren“ 😂',
  'Frankfurt! Adam versprach mal eine Wolkenkratzer-Tour, Höhen auswendig inklusive ☁️',
  '„Ich möchte die Zuschauer auf eine Reise nehmen, die nicht in Elend endet“ 😂',
  'Wassermassage am Pier, danach: „Ich bin neu geboren“ 💆',
  'New York 2024: Rabatt mit der Treuekarte. „Bin ich 65 Jahre alt oder was?“ 😂',
  'Wacken 2025, Akku mitten im Satz leer. Adam: „Das war keine Absicht“ 🔋😂',
];
const UNGLUECK = [
  'Kissimmee: „Der größte Freefall Tower der Welt“, so erzählen es die Kinder 🎢',
  'Achtung, Achtung. Unglück im Plasmareaktor von Alsdorf. Chat, wer von euch war das?',
  'Mannheim 2022: Einmal mit dem Auto um den Brunnen, schon ist eine Viertelstunde weg ⛲🚗',
  'Erfurter Schießbude: zwei Rosen und „Ich bin ein Naturtalent“ 🌹',
  'Erfurt! Irgendwann springe ich aus dem Hinterhalt und spiele Ringtennis!',
  '[unterwegs] Trier per Tesla? 2021 zweimal angepeilt, zweimal nicht angekommen 🚗',
];
const GEDENKSTAETTE = [
  '[lange] Stundenlang dabei und kein Kaffee? Adam fand den eh fürchterlich ☕',
  '[ort] Läden, die Adam heißen? „ich liebe Läden, die so heißen wie ich“ 🏪',
  '[netz] Keine violetten Quadrate im Gesicht heute. Bild top 👌',
  '[steht netz] Stillstand? Wer in Full HD streamt, „steht unter besonderem Druck“ 😬',
  'Neu? Regel Nummer eins: keine Witze über den Ort 😇',
  '350 € für Kapstadt damals, und Adam war „sprachlos, sprachlos und sprachlos“',
  'Fühlt sich an wie „dann geht\'s nach Südafrika!“ 🎉',
  'Hennigsdorf 2017: Adam stößt wo an und denkt, der Stream ist vorbei. War er nicht 😅',
  'Heute bin ich sogar mit der Gesamtsituation zufrieden 😌',
  'Ich bin einfach mit der Gesamtsituation unzufrieden 😤',
  'fssRLdvwYOA?t=2206',
  'qbkuRuKslQg',
];
const FALSCHES_JAHR = [
  'Baden-Baden 2020, Bulldoggen-Besuch: „Wie bereits 15 Mal erwähnt, liebt er Hunde.“ 🐶',
  '2024 war es der „schöne Doppelbrunnen“. Heute geht’s zum Rathausplatz in Funchal ⛲',
  'Katzencafé München 2020, die Katze will nicht. „Jegliche Kommunikation ist beendet“ 🐈',
  'New York 2020: Slang-Lektion „What\'s poppin\', bro?“ – demnächst auch für Oma 👵',
  'NYC 2020: Adam fragt nach dem unbeliebtesten Cupcake im Laden. Grüne Glasur 🧁',
  'New York 2020, auf Englisch: „Hi, are you doing also a livestream like me?“ 📱',
  'Seattle 2022: Adam reitet das Bronze-Schwein am Pike Place Market 🐷',
  '„Hier ist gestreut. Nein, das ist Schnee. Okay, Fehlalarm, sorry.“ Seattle 2022 ❄️',
  'Abo! Dortmund 2019: Mitten im Abo-Aufruf klingelt schon wieder das Telefon ☎️',
  'Großes Gebot! Ab 400 € hieß es 2017: „Ihr könnt mich auch … einfach willkürlich ins Ausland schicken“ 😂',
];
const BEISPIELE = ['Malte grüßt', 'NOMI sagt', 'das Plüschtier', ['Frau L. sagt', 'Frau Lustig sagt'], 'der Zukunftsadam', ['Herzinfarkt-TV', 'Meine Lunge pfeift'], 'Achtung, Achtung, ich bin ein Kind! Grüße nach Mainz!', HOERFEHLER, ['„Schade, dass niemand gespendet hat – aber ihr müsst ja nicht spenden.“', 'Danke! „Oh, meine Mutter hat gespendet!“ 😳😂'], DOPPELSINN, ABSCHIED, HEUTE_TRAURIG, KUMMER, UNGLUECK, 'Köln 2020 war nur Ersatz: Altschauerberg hatte kein LTE 📵', GEDENKSTAETTE, FALSCHES_JAHR, 'Fünf Netze? In Deutschland gibt es nur drei, aber egal.', 'Herr Maaßen', 'bei eBay', 'Turbo-Tina sagt', 'Dagegen zahlen', 'Größte Spende', 'Hallo undefined!', ['Raid von Zarbex', 'ZABEX IST DA', 'Knossis Raid', 'MontanaBlack bietet'], ['Die Fletball-WM', 'Fahrt nach Bern zum Herofest', '„Der größte Button war 25%.“', 'mit dem 1000 Euro Mikrofon', '„1000 Euro-Mikrofon, das geht immer gut“', '„Keiner weiß, wer dahinter steckt“'], 'Passt im Kofferraum ein Riesen-Backgammon? Adam wollte’s als Sperrgepäck aufgeben 😂', ['Willkommen bei Ed Debevic’s!', 'DEBEVIC’S', 'The Legend of|Ed Debevic', 'Parklücke bei Ed Debevics!', 'ed debevic’s'], ['Da fährt La Famila!', 'Durchsage bei La Familia: Herr Lade Säule', 'LA FAMILIA'], ['Auch für Erwachsene', 'Dahinter steht ein Kinderauto, auch für Erwachsene.']];
REGELN.forEach((r, i) => {
  for (const text of [].concat(BEISPIELE[i])) ok(r.muster.test(text) && !(r.ausser && r.ausser({ text })), `Regel „${r.name}“ erkennt ihr eigenes Beispiel nicht: ${text}`);
});

// Mini Adam schreibt nie im Chat (Eigentümer 08.12.2026): Adams eigene Sätze kommen nur als Zitat in „…“ vor. Audit 11
// R4: Ein Zuschauer schrieb „Es tut mir so leid für alle, die ihre Kanalpunkte drauf gesetzt haben“ ohne Anführungszeichen
// – Adams Satz aus data-chat.js, als spräche er selbst. Gesucht wird jede Zeichenkette, die außerhalb von „…“ in der
// Ich-Form spricht und mindestens 80 % der Wörter (ab vier Buchstaben) eines Zitats aus „…“ enthält (Zitate mit
// mindestens fünf solchen Wörtern). Was so sprechen darf, steht mit Grund in ICH_DARF.
{
  const ICH_DARF = {
    'Mach mich billiger, ich koste acht Euro! 🌵': 'das Sammelstück spricht selbst (data-sammlung.js)',
    'BrunnenTV ist immer ausgerichtet auf authentische Berichterstattung. Ich auch.': 'OMI spricht (brunnentexte.js ECHT_SAETZE.omi)',
    'Es sind nur die Partypeople am Meckern, die gegen mich gewettet haben.': 'Mini Adam spricht mit seiner Stimme (fivejobs.js FIVE_JOBS_TEXT.meckern, Stimme adam), nicht im Chat',
  };
  const woerter = (x) => x.toLowerCase().replace(/[^a-zäöüß ]/g, ' ').split(/\s+/).filter((w) => w.length >= 4);
  const ich = /\b(ich|mir|mich|mein\w*)\b/i;
  // (nicht die Aufschriften auf Fahrzeugen und Schildern: Dort spricht der Lkw, kein Chat, und jede Zeile hat ihre Quelle
  // im Feld q, tools/aufschriften-test.mjs)
  const sprech = texte.filter((t) => /^src\/(data[\w-]*\.js$|game\/)/.test(t.datei) && t.datei !== 'src/data-aufschriften.js');
  const zitate = [];
  for (const t of sprech) for (const m of t.text.matchAll(/„([^“]+)“/g)) {
    const w = [...new Set(woerter(m[1]))];
    if (w.length >= 5) zitate.push({ w, q: m[1], wo: `${t.datei}:${t.zeile}` });
  }
  const ungequotet = (text) => {
    const aussen = text.replace(/„[^“]*“/g, ' ').replace(/»[^«]*«/g, ' ');
    if (!ich.test(aussen) || /^Zitat:/.test(text)) return null;
    const da = new Set(woerter(aussen));
    return zitate.find((z) => z.w.filter((w) => da.has(w)).length >= 0.8 * z.w.length) || null;
  };
  ok(zitate.length > 300, `nur ${zitate.length} Zitate in „…“ gefunden: liest die Prüfung noch richtig?`);
  // (was in der Szene an der Parklücke gesprochen wird: mit seiner Stimme und als Untertitel, nicht im Chat)
  const [{ LADEN_SZENE }, { MARKT_SZENE }, { SCAMTUETE }, { ERLEBNISSE }] = await Promise.all(['../src/data-platzladen.js', '../src/data-weihnachtsmarkt.js', '../src/data-funde.js', '../src/data-erlebnisse.js'].map((d) => import(d)));
  const besuch = Object.values(ERLEBNISSE).flatMap((e) => [...Object.values(e.akte).flatMap((a) => a.schritte), ...Object.values(e.wahlen).flatMap((w) => [...w.dinge, w.ohne].flatMap((d) => d.danach))]).map((s) => s.t);
  const gesprochen = new Set([...Object.values(LADEN_SZENE), ...Object.values(MARKT_SZENE)].flatMap((s) => [...s.rede.map(([, text]) => text), s.dazu]).concat(SCAMTUETE.map((e) => e.satz), besuch));
  const treffer = sprech.filter((t) => !ICH_DARF[t.text] && !gesprochen.has(t.text)).map((t) => [t, ungequotet(t.text)]).filter(([, z]) => z);
  ok(!treffer.length, `Mini Adam schreibt nie im Chat – seine Sätze nur in „…“ (Eigentümer 08.12.):\n${treffer.slice(0, 12).map(([t, z]) => `    ${t.datei}:${t.zeile}  „${t.text.slice(0, 100)}“  ← Zitat ${z.wo} „${z.q.slice(0, 60)}“`).join('\n')}`);
  for (const x of Object.keys(ICH_DARF)) ok(sprech.some((t) => t.text === x), `ICH_DARF: „${x}“ gibt es nicht mehr – Ausnahme streichen`);
  // Gegenprobe: die Zeile aus R4 schlägt an, dasselbe als Zitat nicht
  ok(ungequotet('Es tut mir so leid für alle, die ihre Kanalpunkte drauf gesetzt haben 😅'), 'Gegenprobe: Adams Satz ohne „…“ fällt nicht auf');
  ok(!ungequotet('Adam: „Die Leute, die ihre Kanalpunkte da drauf gesetzt haben, es tut mir so leid.“'), 'Gegenprobe: Adams Satz als Zitat fällt auf');
}

// Ortsnamen im Satz (src/ortsform.js): Auf einer Insel ist man „auf Sylt“, und ein Name mit Artikel behält ihn: „in der
// Vatikanstadt“, „Grüße in die SkylineTV-LIVE-Stadt“. (Code-Audit 11 R61-I2, 22.12.2026: Die Füllfunktionen setzten den
// Namen nackt ein – „BrunnenTV live aus SkylineTV-LIVE-Stadt!“, „Wir sind erfolgreich in Sylt angekommen!“.) Jeder Satz
// mit einem Platzhalter für einen Ort geht mit jedem dieser Orte durch alle drei Füllfunktionen, und kein Satz im Code
// hängt einen Ortsnamen von Hand hinter „in“ oder „aus“.
{
  const { vorOrt } = await import('../src/ortsform.js');
  const { fillTemplate } = await import('../src/data.js');
  const { fuelle } = await import('../src/game/brunnentexte.js');
  const { fuelleSpezial } = await import('../src/game/spezialfolgen.js');
  const { places } = await import('../src/map/graph.js');
  const FORMEN = [['Sylt', 'auf Sylt', 'nach Sylt'], ['Helgoland', 'auf Helgoland', 'nach Helgoland'], ['Vatikanstadt', 'in der Vatikanstadt', 'in die Vatikanstadt'],
    ['SkylineTV-LIVE-Stadt', 'in der SkylineTV-LIVE-Stadt', 'in die SkylineTV-LIVE-Stadt'], ['Wurster Nordseeküste', 'an der Wurster Nordseeküste', 'an die Wurster Nordseeküste'],
    ['Köln', 'in Köln', 'nach Köln']];
  for (const [ort, wo, wohin] of FORMEN) {
    ok(places.some((p) => p.name === ort), `ortsform.js: „${ort}“ ist kein Ort der Karte mehr`);
    ok(vorOrt('in', ort) === wo && vorOrt('nach', ort) === wohin, `vorOrt: „${vorOrt('in', ort)}“, „${vorOrt('nach', ort)}“ statt „${wo}“, „${wohin}“`);
  }
  const nackt = /(?<![\wäöüß])(?:[Ii]n|[Aa]us) (?:Sylt|Helgoland)|(?<![\wäöüß])(?:[Ii]n|[Aa]us|[Nn]ach|[Aa]n) (?:Vatikanstadt|SkylineTV-LIVE-Stadt|Wurster Nordseeküste)/;
  const mitOrt = texte.filter((t) => /^src\/(data[\w-]*\.js$|game\/)/.test(t.datei) && /\{(?:ort|ziel|stadt|gleich|last)\}/.test(t.text));
  ok(mitOrt.length > 60, `nur ${mitOrt.length} Sätze mit einem Platzhalter für einen Ort gefunden: liest die Prüfung noch richtig?`);
  const falsch = [];
  for (const t of mitOrt) for (const [o] of FORMEN) {
    const alle = { ort: o, ziel: o, stadt: o, gleich: o, last: o };
    for (const satz of [fillTemplate(t.text, alle), fuelle(t.text, { ort: o }), fuelleSpezial(t.text, { ort: o })]) if (nackt.test(satz)) falsch.push(`    ${t.datei}:${t.zeile}  „${satz.slice(0, 110)}“`);
  }
  ok(!falsch.length, `Ortsname ohne sein Vorwort (src/ortsform.js):\n${falsch.slice(0, 12).join('\n')}`);
  // von Hand zusammengesetzt: `… in ${p.name}`, '… aus ' + name oder '… in ' + ort
  const VON_HAND = /(?<![\wäöüß])(?:in|aus) (?:\$\{[^}]*\b(?:name|place|ort|stadt)\}|['"] \+ (?:[\w.]+\.)?(?:name|place|ort|stadt)\b)/;
  const hand = [...new Set(texte.map((t) => t.datei).filter((d) => /^src\/(game|map|ui|main)\//.test(d)))]
    .flatMap((d) => readFileSync(new URL('../' + d, import.meta.url), 'utf8').split('\n').map((z, i) => [d, i + 1, z]))
    .filter(([, , z]) => VON_HAND.test(z) && !/^\s*(\/\/|\*)/.test(z));
  ok(!hand.length, `Ortsname von Hand hinter „in“ oder „aus“ (vorOrt aus src/ortsform.js nehmen):\n${hand.slice(0, 12).map(([d, i, z]) => `    ${d}:${i}  ${z.trim().slice(0, 120)}`).join('\n')}`);
  ok(VON_HAND.test("const g = 'Brunnen in ' + t.name;") && VON_HAND.test('img.alt = `Folge ${n} in ${p.name}`;') && VON_HAND.test("ort.length > 19 ? ort : 'Gefunden in ' + ort") && nackt.test('BrunnenTV live aus SkylineTV-LIVE-Stadt!') && !nackt.test('Wieder auf Sylt'), 'Gegenprobe: ein nackter Ortsname fällt nicht auf');
}

// Die Zuseher heißen „Partypeople“, nicht „Leute“ (Eigentümer 22.12.2026, nach einer Testfahrt). „Leute“ bleibt für
// andere Menschen (Passanten, Einwohner) und in wörtlichen Zitaten in „…“. Gesucht wird die Anrede („Leute, bietet
// mal!“, „Das war’s, Leute“) und „Leute“ in einem Satzteil mit Stream, Chat oder Zuschauen.
{
  const ANREDE = /^(?:\[[^\]]*\] )?Leute[,!:](?! die\b)|, Leute\s*(?:[.!?:]|\P{L}*$)|\bWillkommen,? Leute\b/u;
  const PUBLIKUM = /\{n\} Leuten?\b|\b(?:Neue|Erste|Noch mehr) Leute\b|\bLeuten?\b[^,.!?:]*(?:\b(?:im|in den|in dem) (?:Stream|Chat)\b|\bzuschau|\bschau\w* zu\b|\bzu, )|\b(?:schau\w*|guck\w*) [^,.!?:]*\bLeuten? zu\b|\bChat\b[^!?]*\bden Leuten\b|\bLeute\b[^.!?:]*\bgegen mich gewettet\b/u;
  // (eine Zuschauerzahl von damals, „vor 283 Leuten BrunnenTV erklärt“; nicht die Einwohner eines Orts, nicht „100 von 100
  // Leuten mit Schirm“ – Hinweis von Codex zu PR 326: Zehn der 34 alten Zeilen fielen sonst nicht auf)
  const ZAHL = /(?<!\bvon )\b\d[\d.]* Leuten?\b(?![^.!?]*\b(?:wohn\w*|im Dorf)\b)/u;
  const leute = (text) => {
    const aussen = text.replace(/„[^“]*“/g, '„…“');
    return ANREDE.test(aussen) || PUBLIKUM.test(aussen) || ZAHL.test(aussen);
  };
  const treffer = texte.filter((t) => leute(t.text));
  ok(!treffer.length, `Die Zuseher heißen Partypeople, nicht Leute (Eigentümer 22.12.):\n${treffer.map((t) => `    ${t.datei}:${t.zeile}  „${t.text.slice(0, 100)}“`).join('\n')}`);
  // Gegenprobe: die alten Zeilen schlagen an, andere Menschen und Zitate nicht
  for (const x of ['Leute, bietet mal! ⏳', 'Das war’s, Leute 😂', 'Im Chat wird gelacht und fleißig geschrieben. Das gefällt den Leuten.', 'hier 1.000 Leute zuschauen',
    'Raid! {name} kommt mit {n} Leuten vorbei. Willkommen!', '[glotz] Glotzometer sagt: {n} Leute im Stream 👀', 'Erste Leute da! „Ihr seid echte Menschen, ne?“ 👀',
    'Leute, ihr müsst mir wirklich helfen … das ist jetzt kein Spiel.', 'Five Jobs! Schaffe ich diese fünf Aufgaben in diesem Stream, Leute?',
    'Es sind nur die Leute am Meckern, die gegen mich gewettet haben.', 'Willkommen Leute zu diesem BrunnenTV Spezial!', 'Jedes Mal, Leute: Kanal anlegen! ⛲',
    'Rekord? 2017 in Coburg schauten 49 Leute zu, bei 807 Abos.', 'Bad Kreuznach! Da hat Adam 2017 vor 283 Leuten BrunnenTV erklärt ⛲', '4.528 Leute hatten nichts dagegen 🎄❤️']) ok(leute(x), `Gegenprobe: „${x}“ fällt nicht auf`);
  for (const x of ['[glotz] Leute, die sich umdrehen: für Adam „mein liebster Moment“ 👀', 'Liebe Leute in {ort}: Was für ein Brunnen!', '[lange] „Es ist schon nicht leicht, Leute.“ Adam über den Beruf Streamer 😅',
    'Zernez 2025: rund 1.000 Leute im Dorf, 3.934 im Stream.', '187 Leute wohnen in Birx. Da kennt bald jeder Mini Adams Hupe persönlich 📯', 'Wetterbericht wie damals: ungefähr 100 von 100 Leuten mit Schirm ☔', 'Allegra Zernez! Beim Road Trip waren mehr Partypeople im Stream als Leute bei euch im Dorf.']) ok(!leute(x), `Gegenprobe: „${x}“ fällt auf`);
}

// Sperrklinke der Palette (Paket P10 des Umbaus zu „Stylized 3D“, plan/STIL.md): Der Anteil der Farbwerte im Quelltext
// von Welt, Modellen und Cockpit, die der Palette NICHT folgen (tools/lib/farbinventur.mjs), darf nicht wachsen. Eine
// neue Farbe kommt aus src/world/kit/palette.js (PAL.…); wer eine eigene braucht (ein echtes Wahrzeichen, ein Schild),
// hebt STAND im selben Pull Request an und sagt, warum. Sinkt der Anteil deutlich, zieht man STAND nach: So geht die
// Klinke nur in eine Richtung. Stand am 13.12.2026 (main e94d905, nach B1 bis B11): Vor dem Umbau (Phase 1, 09.12.)
// folgten 15,7 % der Werte 0xRRGGBB der Palette. Die Zeichnungen auf Canvas nachgezogen am 22.12.2026 (SkylineTV-LIVE-Stadt).
// Die Werte 0xRRGGBB angehoben am 23.12.2026 mit den neuen Menschen (kit/garderobe.js): Außerhalb liegen sieben weniger als
// vorher, dazu stehen 21 Werte der Palette nicht mehr als Zahl da, sondern als PAL.…: Die zählen hier nicht mehr mit.
// Beide nachgezogen am 24.12.2026 mit den Dörfern am Straßenrand: Putz, Holz, Stein, Dächer und Blumen stehen als Tafeln in
// palette.js. Die Zeichnungen auf Canvas noch einmal nachgezogen am 2.1.2027: Die gemalte Wiese im Seitenfenster der Facecam
// (15 eigene Farben) gibt es nicht mehr.
export const STAND = {
  '0x': { ausserhalb: 3807, von: 4545 }, // 83,8 % außerhalb
  '#': { ausserhalb: 356, von: 556 }, // 64,0 % außerhalb (Zeichnungen auf Canvas)
};
const farben = inventur();
const pa = palettenAnteil(farben);
const proz = (x) => `${(x * 100).toFixed(2).replace('.', ',')} %`;
for (const art of ['0x', '#']) {
  const soll = STAND[art].ausserhalb / STAND[art].von;
  const ist = pa[art];
  ok(ist.von > 0.8 * STAND[art].von, `Farben ${art}: nur ${ist.von} Werte gefunden (Stand ${STAND[art].von}): liest tools/lib/farbinventur.mjs noch richtig?`);
  ok(ist.anteil <= soll + 1e-9, `Sperrklinke der Palette (plan/STIL.md): ${ist.ausserhalb} von ${ist.von} Farbwerten ${art} folgen der Palette nicht (${proz(ist.anteil)}), Stand ${proz(soll)}. Neue Farben aus PAL.… nehmen oder STAND mit Grund anheben`);
  if (ist.anteil < soll - 0.005) console.log(`Hinweis: Farbwerte ${art} außerhalb der Palette nur noch ${proz(ist.anteil)} (Stand ${proz(soll)}): STAND in tools/regeln-test.mjs nachziehen`);
}
// Gegenprobe: ein einziger neuer Wert außerhalb der Palette schlägt an, einer aus der Palette nicht
{
  const neu = (wert) => [...farben, { datei: 'src/world/kit/probe.js', art: '0x', wert }];
  ok(palettenAnteil(neu(0x123457))['0x'].anteil > pa['0x'].anteil, 'Sperrklinke der Palette: ein neuer fremder Farbwert fiele nicht auf');
  ok(palettenAnteil(neu(0x93c75f))['0x'].anteil <= pa['0x'].anteil, 'Sperrklinke der Palette: ein Wert der Palette (PAL.grass[0]) zählt als fremd');
}

// tools/PRUEFEN.md: jede Klasse steht einmal in der Tabelle. Wo zwei Zweige dieselbe Zeile verschieden geändert hatten,
// ließ das Zusammenführen beide Fassungen stehen – eine ältere beschrieb eine Prüfung, die es nicht mehr gibt
// (`STILL_MAX`, R32-T1), oder ließ aus, was später dazukam (Code-Audit 11 R34-D4: sechs solche Zeilen).
{
  const zeilen = readFileSync(new URL('./PRUEFEN.md', import.meta.url), 'utf8').split('\n').filter((z) => /^\| (?!-)/.test(z));
  const titel = new Map();
  for (const z of zeilen) {
    const t = z.split('|')[1].trim();
    titel.set(t, (titel.get(t) || 0) + 1);
  }
  const doppelt = [...titel].filter(([, n]) => n > 1);
  ok(!doppelt.length, `tools/PRUEFEN.md: dieselbe Klasse mehrmals in der Tabelle (Reste eines Zusammenführens?): ${doppelt.map(([t, n]) => `„${t}“ ${n}×`).join(', ')}`);
}

console.log(failed ? `\n${failed} von ${checks} Prüfungen durchgefallen` : `Regeln der Texte: ${REGELN.length} Regeln über ${texte.length} Zeichenketten aus src/ und ${seiten.length} Seiten; Palette: ${proz(pa['0x'].anteil)} der Werte 0xRRGGBB außerhalb (Stand ${proz(STAND['0x'].ausserhalb / STAND['0x'].von)}); ${checks} Prüfungen grün`);
process.exit(failed ? 1 : 0);
