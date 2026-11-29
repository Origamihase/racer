// Sammelstücke (Audit 3, Befund 6; Besitzer 28.11.2026: „Neue teure Sammelstücke“ und „Alles mit SkylineTV live
// Background“). Der Shop war nach rund einer Stunde leer gekauft (22.200 € gegen gut 25.000 € Einnahmen je Stunde);
// die Sammlung ist das Ziel danach. Jedes Stück ist ein echter Gegenstand aus einem Stream, so wie ihn das
// SkylineTV-LIVE-Wiki beschreibt (Export vom 15.11.2026: Seite und Datum stehen bei jedem Stück). Der Sammlerwert ist
// immer der Preis von damals mal hundert (Besitzer, 29.11.2026: „Mal hundert ist genug.“). Bewusst nicht dabei: was
// privat ist (die Hochzeits-DVD), was eine echte Marke trägt, was derb oder traurig ist.
//
// Gezeigt werden die Stücke in der Vitrine des Shops (src/ui/sammlung-bild.js zeichnet jedes), und der Chat erkennt
// sie wieder: Einmal je Stream schreibt jemand etwas zu einem Stück, das schon in der Sammlung steht (game.js).

/**
 * @typedef {{ id: string, icon: string, name: string, damals: number, wo: string, wann: string, desc: string, chat: string[] }} Sammelstueck
 * damals: Preis im Stream (€); wo, wann: Stream laut Wiki
 */
/** @type {Sammelstueck[]} vom günstigsten zum teuersten */
export const SAMMLUNG = [
  {
    id: 'lebkuchenherz', icon: '❤️', name: 'Lebkuchenherz aus Danzig', damals: 0.99, wo: 'Danzig', wann: '16.11.2017',
    desc: 'Für 0,99 € mitgebracht. Gewinnen konnte es nur, wer auf der Straße ein Stück eines polnischen Liedes sang – und die meisten wollten nicht.',
    chat: ['Das Lebkuchenherz aus Danzig! Wer hat gesungen? 🎶', 'Für 0,99 € gekauft, für 99 € aus der Elektronischen Bucht 😂', 'Danzig 2017, da war doch was mit Südpolen 😂'],
  },
  {
    id: 'massageauto', icon: '🚗', name: 'Holz-Massageauto', damals: 2, wo: 'Flohmarkt in Gründau', wann: '13.03.2022',
    desc: 'Für 2 € vom zweiten Flohmarkt: sieht aus wie ein kleines Auto, hat aber Massagerollen als Räder. Fährt nirgendwohin, massiert dafür.',
    chat: ['Das Holz-Massageauto fährt auch mit 🚗', 'Massagerollen statt Räder, wär was für den Tesla 😂', 'Zwei Euro auf dem Flohmarkt, und jetzt ein Sammlerstück 🚗'],
  },
  {
    id: 'vipschild', icon: '🪧', name: 'Blechschild „VIP Lounge“', damals: 4, wo: 'Flohmarkt in Gründau', wann: '13.03.2022',
    desc: 'Der Chat wollte es unbedingt, also kaufte Adam es für 4 €. Seitdem ist überall, wo es hängt, VIP Lounge.',
    chat: ['VIP Lounge im Tesla, endlich 🪧', 'Der Chat wollte das Schild, der Chat hat das Schild 😂', 'Bin ich jetzt VIP, wenn ich zuschaue? 🪧'],
  },
  {
    id: 'buerstenbuerste', icon: '🧹', name: 'Die Bürstenbürste', damals: 6, wo: 'Haus-Garten-Freizeit in Leipzig', wann: '07.02.2026',
    desc: 'Beim Wiedersehen mit der Bürstenfrau für 6 € gekauft: die Königin der Bürsten. Mit ihr lassen sich alle anderen Bürsten bürsten.',
    chat: ['Die Bürstenbürste! Die Königin der Bürsten 👑🧹', 'Jetzt kann Mini Adam alle Bürsten bürsten 😂', 'Bleiben Sie uns gebürstet! 🧹'],
  },
  {
    id: 'pandamuetze', icon: '🐼', name: 'Pandamütze mit Preisschild', damals: 10, wo: 'Dortmund', wann: '26.01.2017',
    desc: 'Gekauft im dritten Stream der Tour (dem mit der „falschen Bude“): 10 € an einem kleinen Stand, im Chat kamen 15 € dafür zusammen. Das Preisschild hing über ein Jahr dran, bis es eine Passantin in Bielefeld abmachte.',
    chat: ['Hängt das Preisschild noch an der Pandamütze? 🐼', 'Pandamütze! Seit Dortmund 2017 dabei 🐼', 'Falsche Bude, aber richtige Mütze 😂'],
  },
  {
    id: 'keks', icon: '🍪', name: 'Der versteigerte Keks', damals: 14.28, wo: 'Passau', wann: '29.08.2019',
    desc: 'Ein Keks aus dem Zug, auf den leeren Straßen von Passau versteigert – nicht zum ersten Mal. Er wechselte für 14,28 € den Besitzer.',
    chat: ['Der Keks für 14,28 €! Bloß nicht essen 🍪', 'Der teuerste Keks Deutschlands fährt mit 😂', 'Passau 2019, die Keks-Auktion 🍪'],
  },
  {
    id: 'kaktus', icon: '🌵', name: 'Sprechender Kaktus', damals: 15, wo: 'Flohmarkt in Baunatal', wann: '20.02.2022',
    desc: 'Tanzt und wiederholt alles, was man sagt. Der Verkäufer blieb bei 15 €, und der Kaktus wollte einfach nicht „Mach mich billiger, ich koste acht Euro!“ sagen. Gekauft hat Adam ihn am Ende trotzdem.',
    chat: ['Sag mal was zum Kaktus, der wiederholt das 🌵', 'Mach mich billiger, ich koste acht Euro! 🌵', 'Der Kaktus tanzt wieder 🌵💃'],
  },
  {
    id: 'papagei', icon: '🦜', name: 'Sprechender Papagei', damals: 18.5, wo: 'Flohmarkt in Gründau', wann: '13.03.2022',
    desc: 'Vom zweiten Flohmarkt, damit sich der Kaktus mit jemandem unterhalten kann. Auch der Papagei sagte nicht „Ich koste nur neun Euro“ – also 18,50 €.',
    chat: ['Ich koste nur neun Euro! … sagt der Papagei leider nicht 🦜', 'Der Papagei hat das Navi nachgesprochen 😂', 'Papagei, sag mal Schöner Brunnen! 🦜'],
  },
  {
    id: 'krawatte', icon: '👔', name: 'Die versteigerte Krawatte', damals: 42, wo: 'Weiberfastnacht in Köln', wann: '28.02.2019',
    desc: 'Für Weiberfastnacht kaufte Adam rund 200 Krawatten zum Abschneiden – am Ende waren es 15. Eine kam eine Woche später im neuen Live-Bereich unter den Hammer: 42 €.',
    chat: ['Die Krawatte für 42 €! Bitte nicht abschneiden ✂️', 'Weiberfastnacht 2019: 200 Krawatten, 15 ab 😂', 'Die Krawatte aus dem Live-Bereich, für 42 € ersteigert 👔'],
  },
];

/** Steht beides in der Sammlung, unterhalten sich Kaktus und Papagei – dafür hat Adam den Papagei ja gekauft. */
export const SAMMLUNG_PAAR = {
  ids: ['kaktus', 'papagei'],
  chat: ['Kaktus und Papagei unterhalten sich wieder 🌵🦜', 'Kaktus wiederholt Papagei, Papagei wiederholt Kaktus 😂', 'Endlich hat der Kaktus jemanden zum Reden 🌵🦜'],
};

/** Sammlerwert: der Preis von damals mal hundert, auf den Euro. */
export const sammlerwert = (s) => Math.round(s.damals * 100);
/** Einmal je Stream, nach so vielen Sekunden (von … bis), schreibt jemand etwas zu einem Stück der Sammlung. */
export const SAMMLUNG_CHAT = { from: 240, to: 600 };
/** Kopf der Vitrine im Shop. */
export const SAMMLUNG_TEXT = {
  title: '🏺 Sammlung',
  // (die „Elektronische Bucht“: Besitzer, 29.11.2026 – der Scherz, ohne den echten Namen der Auktionsseite)
  sub: 'Originale aus den Streams, so wie sie im Wiki stehen. Sammlerwert: der Preis von damals mal hundert – so viel wird in der Elektronischen Bucht dafür geboten.',
  have: (n, of) => `${n} von ${of} in der Sammlung`,
  owned: 'In der Sammlung ✔',
  effect: (s) => `Original aus dem Stream: ${s.wo}, ${s.wann}`,
};
