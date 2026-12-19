// Die Discord-Fans (der Eigentümer, 19.12.2026: „Bau diese User in den Chat ein“). Echte Leute aus dem
// SkylineTV-Discord, Kanal #gaming: Am 16.12.2026 bat der Eigentümer dort um Feedback zum Spiel; diese elf gaben dem
// Beitrag ein Herz, und diese fünf antworteten (17. und 19.12.2026, Bildschirmfotos des Eigentümers in diesem Projekt).
// Bewusste Ausnahme von „keine echten Zuschauernamen“: Sie stehen mit ihrem Anzeigenamen aus dem Discord im Chat und
// sagen nur, was sie wirklich geschrieben haben – ihre Antwort, wörtlich, oder ihr Herz. Nichts Erfundenes, nichts
// Peinliches. Wo es zur Lage passt, sagen sie es (game/discordfans.js).

/** Die ein Herz gegeben haben (Reaktionen auf den Beitrag): Im Chat schicken sie ihr Herz. */
export const DISCORD_HERZEN = ['Selinach1999_', 'Beathlin', 'Kante', 'chi a na aaa', 'Humpalumb', 'AmyTess', 'The__Micha__', 'CoiNiki',
  'Vivi81', 'Sven', 'kaffee_mit_milc'];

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
];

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
  come: [4, 7], herz: [25, 900], kmh: 125, fuer: 4, nach: [1.5, 3.5], antwort: [2.5, 4.5],
};
