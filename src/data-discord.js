// Die Discord-Fans (der Eigentümer, 19.12.2026: „Bau diese User in den Chat ein“). Echte Leute aus dem
// SkylineTV-Discord, Kanal #gaming. Am 16.12.2026 bat der Eigentümer dort um Feedback zum Spiel. Die ersten
// Bildschirmfotos zeigen elf Herzen und fünf Antworten, die neuen ein weiteres rotes Herz, zwei Daumen hoch und vier grüne Herzen.
// Am 23.12. kam die Antwort von 𝕹𝖔𝖈𝖙𝖍𝖔𝖗𝖎𝖘 dazu, am 24.12. die von Beathlin und zwölf weitere grüne Herzen,
// am 25.12. drei weitere grüne Herzen.
// Bewusste Ausnahme von „keine echten Zuschauernamen“: Sie stehen mit ihrem Anzeigenamen aus dem Discord im Chat und
// senden ihre Antwort oder ihre Reaktion, wenn es zur Lage passt (game/discordfans.js).

/** Die ein Herz gegeben haben (Reaktionen auf den Beitrag): Im Chat schicken sie ihr Herz. */
export const DISCORD_HERZEN = ['Selinach1999_', 'Beathlin', 'Kante', 'chi a na aaa', 'Humpalumb', 'AmyTess', 'The__Micha__', 'CoiNiki',
  'Vivi81', 'Sven', 'kaffee_mit_milc'];

// Weitere Reaktionen und eine Antwort bis zum 25.12.2026. Chat, Abo und VIP. Nur die Stimme liest „laut“.
// Mrmanno86 fragte im Discord nach dem Stream mit den Glückskeksen. Der Eigentümer, 29.12.2026, auf die Frage, ob er auch im Chat und im
// Abspann vorkommen soll wie die anderen: „ja, bitte“. Eine Reaktion von ihm gibt es nicht, darum schickt er auch keine.
export const DISCORD_VIPS = [
  { name: 'Sash', reaktion: '❤' },
  { name: 'OrigamiHase', reaktion: '👍' },
  { name: 'Mainz', reaktion: '👍' },
  { name: 'Nils', reaktion: '💚' },
  { name: 'XNickHH', reaktion: '💚' },
  { name: 'freilaurer', reaktion: '💚' },
  { name: 'Tigerlady1988', reaktion: '💚' },
  { name: '𝕹𝖔𝖈𝖙𝖍𝖔𝖗𝖎𝖘', wann: 'folge', text: 'Ich ziehe meinen imaginären Hut vor deiner Leistung🫂🫂🫂' },
  { name: 'TwisterDX/ Jens', reaktion: '💚', laut: 'Twister De Iks Jens' },
  { name: 'Earthworm Yoe ॐ 🐛', reaktion: '💚', laut: 'Earthworm Yoe' },
  { name: 'Becca', reaktion: '💚' },
  { name: 'Crystal_Soulvoice', reaktion: '💚', laut: 'Kristel Sohl-Voice' },
  { name: '🎄 ⭐zinnia⭐ 🎄', reaktion: '💚', laut: 'zinnia' },
  { name: 'Lesliie', reaktion: '💚' },
  { name: 'McFly', reaktion: '💚' },
  { name: 'Jeannette', reaktion: '💚' },
  { name: 'Bratwoscht', reaktion: '💚' },
  { name: 'pn68_de', reaktion: '💚', laut: 'Pe Enn achtundsechzig De E' },
  { name: 'Herr_Watzmann', reaktion: '💚' },
  { name: 'xxmanu64xx', reaktion: '💚', laut: 'Iks Iks Manu vierundsechzig Iks Iks' },
  { name: 'Trinity2403 🎀', reaktion: '💚', laut: 'Trinity vierundzwanzig null drei' },
  { name: 'Sister_Snipterm', reaktion: '💚', laut: 'Sister Snipterm' },
  { name: 'Florian78', reaktion: '💚', laut: 'Florian achtundsiebzig' },
  { name: 'Mrmanno86', laut: 'Mister Manno sechsundachtzig' },
];

// Nur die vollständigen Anzeigenamen umsetzen. So bleiben die anderen Namen und der Satz rundherum unverändert.
const mitLautschrift = DISCORD_VIPS.filter((f) => f.laut);
export function liesFanNamen(text) {
  for (const { name, laut } of mitLautschrift) {
    if (!text.includes(name)) continue;
    text = text.replaceAll(name, (n, i) => {
      const teil = /[A-Za-zÀ-ÖØ-öø-ſ0-9_]/;
      return teil.test(text.charAt(i - 1)) || teil.test(text.charAt(i + n.length)) ? n : laut;
    });
  }
  return text;
}

// Spieltexte für alle Fans, unabhängig von ihren eigenen Antworten im Discord.
// Der Eigentümer, 23.12.2026: „Die ganzen hinzugefügten Fans dürfen auch subben oder ganze Sätze im Chat schreiben“.
export const DISCORD_CHAT = {
  zuschlag: [
    'Wer kennt den Weg auch ohne Navi? 😄',
    'Jetzt bin ich gespannt auf den Brunnen dort! ⛲',
    'Wer von euch war da schon mal? 😄',
    'Hat jemand von euch das Ziel richtig getippt?',
    'Auf geht’s, Mini Adam! Das Ziel steht fest. 🗺️',
    'Ich schaue gleich mal auf die Karte, wo das liegt.',
  ],
  folge: [
    'Wie viele Punkte gebt ihr dem Brunnen? ⛲',
    'Welcher Brunnen ist bisher euer Favorit?',
    'Den Brunnen würde ich mir gern noch mal von oben ansehen.',
    'Wer zählt eigentlich die Brunnen mit? 😄',
    'Für welches Brunnenfoto würdet ihr euch entscheiden?',
    'Ich bin gespannt, wie der nächste Brunnen aussieht!',
  ],
};

/**
 * Die geantwortet haben, mit ihrer Antwort und wann sie passt:
 * - schnell: über DISCORD_CFG.kmh km/h, eine Weile lang (der Trödeladam fährt mal nicht im Trödeltempo)
 * - folge: eben ging eine Folge BrunnenTV zu Ende
 * - durchsage: eben hat eine Sprachdurchsage gesprochen
 * - zuschlag: das Navi-Spiel hat eben sein Ziel vergeben; antwort: wer danach antwortet (wie im Discord)
 */
export const DISCORD_ANTWORTEN = [
  { name: 'Der_miese_Friese', wann: 'schnell', text: 'Mega! Über 120 km/h fahren und mal NICHT trödeln 😄' },
  { name: 'Jonny', wann: 'folge', text: 'ich liebe es 😄 so geil gemacht' },
  { name: 'marionm-g', wann: 'durchsage', text: 'Wie genial! Richtig witzig 😄' },
  { name: 'Selinach1999_', wann: 'zuschlag', text: 'des spiel istgut', antwort: { name: 'moonshiner1949', text: 'und macht süchtig xd' } },
  { name: 'Beathlin', wann: 'folge', text: 'Ich bin begeistert von der Liebe zum Detail ❤️' },
];

/**
 * Alle Discord-Fans, jeder einmal: Nach ihnen heißen Straßen in der SkylineTV-LIVE-Stadt (world/kit/modellstadt.js), und in Speyer gibt Mini
 * Adam ihnen Glückskekse (data-erlebnis-kekse.js). Neue kommen hinten dazu.
 */
export const DISCORD_NAMEN = [...new Set([...DISCORD_HERZEN, ...DISCORD_ANTWORTEN.flatMap((a) => (a.antwort ? [a.name, a.antwort.name] : [a.name])), ...DISCORD_VIPS.map((f) => f.name)])];

/**
 * gibt: wie oft eine Spende, ein neues Abo, ein verschenktes Abo, ein neuer VIP des Streams von einem von ihnen kommt
 * (wer in diesem Stream noch nichts gegeben hat, ist eher dran: neu, Gewicht) – so stehen sie im Abspann unter „Danke
 * an“ (der Eigentümer, 19.12.2026: „Im Abspann sollen sie auch vorkommen :) (Als Subs, Spender etc) (...VIP...)“) ·
 * come: so viele von ihnen schauen je Stream vorbei · herz: wann ein Herz kommt (Sekunden nach dem Start) · kmh, fuer:
 * so schnell, so viele Sekunden am Stück, bis Der_miese_Friese schreibt · nach: so lange nach dem Anlass schreiben sie
 * (Sekunden) · antwort: so lange danach antwortet moonshiner1949
 */
export const DISCORD_CFG = {
  gibt: { spende: 0.12, sub: 0.25, gift: 0.4, vip: 0.4 }, neu: 3,
  // Bei 38 Namen sehen wir jeden in etwa 36 % der Streams (zuvor 6 bis 12 von 23).
  come: [10, 18], herz: [25, 900], kmh: 125, fuer: 4, nach: [1.5, 3.5], antwort: [2.5, 4.5],
};
