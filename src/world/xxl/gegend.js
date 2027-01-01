// Die Gegenden des Spiels (24.12.2026, der Besitzer: „Ich genieße es richtig, wenn jede Stadt anders aussieht und wenn
// auch die Waldstücke nicht immer gleich aussehen.“): Aus Lage, Land und Höhe folgt, welcher Wald neben der Straße
// steht, welche Bäume auf der Flur wachsen und ob die Landstraße eine Allee ist. Bis dahin stand von der Nordsee bis
// Malta überall derselbe Mischwald. Ob neben der Straße Wald, Acker, Wiese oder Dorf liegt, sagt weiter die Karte
// (landcover.js); hier steht nur, wie es dort aussieht.
//
// Rein rechnerisch, läuft auch unter Node (tools/gegenden-test.mjs). Die Quellen stehen in plan/GEGENDEN.md.
//
// Je Gegend:
//   name    wie sie heißt (für Prüfstand und Plan)
//   wald    Waldbestände (bestand.js BESTAENDE) mit Gewicht; oben: dasselbe ab der Höhe hoch in Metern
//   frei    Bäume auf der Flur, an Feldrainen und in kleinen Gehölzen, mit Gewicht
//   allee   [Baum, Abstand in m, Anteil der Landstraßen mit Allee, Größe]; alleeZub: auch die Zubringer sind eine
//   kahl    kein Wald, auch nicht als Vorhang, wo keine Straße der Karte hinführt (plan.js forestRanges)
//   stein   Gestein der Findlinge und Felsen (kit/waldsachen.js STEINFARBEN)
//   wind    Windräder an der Autobahn: Wahrscheinlichkeit je Seite und 100 m offenes Land (WIND)
//   hecken  Feldhecken quer zur Landstraße, 1 ist das übliche Maß (HECKEN)
import { nodes } from '../../map/graph.js';
import { heightAt } from '../../map/landscape.js';
import { secCountry } from '../../map/linksverkehr.js';
import { hashString, mulberry32 } from '../../util.js';
import { sectionLine, pointAt } from './landcover.js';

const G = (name, wald, frei, allee, o = {}) => ({ name, wald, frei, allee, stein: 'granit', ...o });

export const GEGENDEN = {
  // --- Deutschland, von Norden nach Süden --------------------------------------------------------------------------
  marsch: G('Nordseemarsch', { auwald: 3, eichenmisch: 3, birkenwald: 1 }, { kopfweide: 3, laub: 3, pappel: 1 }, ['pappel', 12, 0.25, 0.85]),
  altesland: G('Altes Land', { auwald: 2, eichenmisch: 3 }, { obst: 6, kopfweide: 1, laub: 1 }, ['obst', 9, 0.8, 1.1]),
  // Auf Sylt und Helgoland lässt der Wind kaum einen Baum hoch werden: Wiese, Holunder und Kartoffelrosen, hier und da ein
  // niedriger Ahorn. Föhr liegt im Windschatten der beiden Nachbarinseln und heißt „die grüne Insel“: Dort bleibt der Wald, in
  // Wyk stehen Linden an der Straße. Auf keiner der drei gibt es eine Landstraße, nur den Zubringer zum Ort
  nordseeinsel: G('Sylt und Helgoland', { inselgebuesch: 1 }, { holunder: 5, kartoffelrose: 4, zwergahorn: 0.4 }, ['zwergahorn', 12, 0, 0.9], { kahl: true }),
  foehr: G('Föhr', { eichenmisch: 3, birkenwald: 1 }, { laub: 3, linde: 2 }, ['linde', 9.5, 1, 1.2], { alleeZub: true }),
  knicks: G('Holsteinische Knicks', { buchenhalle: 5, eichenmisch: 3, fichtenforst: 1 }, { eiche: 3, laub: 3, birke: 1 }, ['eiche', 14, 0.5, 1.15]),
  ostsee: G('Ostseeküste und Rügen', { buchenhalle: 5, kiefernforst: 2, birkenmoor: 1 }, { laub: 4, kopfweide: 1, birke: 1 }, ['linde', 9.5, 0.85, 1.35], { stein: 'kalk' }),
  seen: G('Mecklenburgische Seenplatte', { buchenhalle: 3, kiefernforst: 4, birkenmoor: 2, auwald: 1 }, { laub: 4, birke: 2, weide: 1 }, ['linde', 9.5, 0.85, 1.35]),
  spreewald: G('Spreewald', { erlenbruch: 6, kiefernforst: 2 }, { weide: 3, eiche: 3, birke: 1 }, ['linde', 11, 0.5, 1.15]),
  oberlausitz: G('Oberlausitz', { kiefernforst: 4, buchenhalle: 1, fichtenforst: 2, birkenmoor: 1 }, { eiche: 4, birke: 2, fichte: 1 }, ['linde', 12, 0.5, 1.1]),
  brandenburg: G('Brandenburg', { kiefernforst: 9, kiefernheide: 1, birkenwald: 1, buchenhalle: 0.6, eichenmisch: 0.8 }, { eiche: 3, kiefer: 2, birke: 2 }, ['linde', 9.5, 0.75, 1.3]),
  heide: G('Lüneburger Heide', { kiefernheide: 6, kiefernforst: 4, birkenmoor: 1, eichenmisch: 1.4 }, { birke: 4, kiefer: 2, eiche: 2 }, ['birke', 10, 0.6, 1.1]),
  altmark: G('Altmark und Wendland', { kiefernforst: 6, eichenmisch: 2, birkenmoor: 1, buchenhalle: 0.6 }, { eiche: 4, birke: 2, kiefer: 1 }, ['eiche', 11, 0.6, 1.2]),
  moor: G('Moor und Geest', { birkenmoor: 5, kiefernforst: 3, eichenmisch: 2.4 }, { birke: 4, eiche: 3, kiefer: 1 }, ['birke', 10, 0.55, 1.1]),
  niederrhein: G('Niederrhein', { eichenmisch: 2, buchenhalle: 1, kiefernforst: 1.4, auwald: 3 }, { kopfweide: 5, pappel: 2, eiche: 2 }, ['pappel', 10, 0.45, 1.05]),
  muensterland: G('Münsterland', { eichenmisch: 5, buchenhalle: 1.6, kiefernforst: 1 }, { eiche: 3, laub: 3, pappel: 1, kopfweide: 1 }, ['eiche', 12, 0.55, 1.2]),
  ruhrgebiet: G('Ruhrgebiet', { birkenwald: 4, buchenhalle: 3, eichenmisch: 2 }, { birke: 3, laub: 3 }, ['linde', 13, 0.4, 1.1]),
  boerde: G('Bördelandschaft', { eichenmisch: 3, buchenhalle: 2, auwald: 1 }, { pappel: 3, laub: 3, obst: 1 }, ['pappel', 11, 0.4, 1]),
  leipzig: G('Leipziger Tieflandsbucht', { hartholzaue: 5, eichenmisch: 2, kiefernforst: 1, birkenwald: 1 }, { laub: 3, pappel: 2, obst: 1, birke: 1 }, ['obst', 9, 0.5, 1.15]),
  harz: G('Harz', { buchenhalle: 4, fichtenberg: 3, kahlschlag: 1, totholz: 2 }, { ahorn: 3, fichte: 2, birke: 2 }, ['eberesche', 14, 0.3, 1.1], { hoch: 420, oben: { totholz: 6, fichtenberg: 3, kahlschlag: 1.4 } }),
  weserbergland: G('Weserbergland', { buchenhalle: 5, eichenmisch: 2.4, fichtenforst: 3, kahlschlag: 0.5 }, { eiche: 2, laub: 3, obst: 1 }, ['eiche', 12, 0.4, 1.25], { stein: 'buntsandstein' }),
  sauerland: G('Sauerland', { fichtenforst: 3.4, buchenhalle: 3, kahlschlag: 2.4, christbaeume: 1.6, mischwald: 1 }, { fichte: 2, laub: 3, birke: 1 }, ['eberesche', 14, 0.3, 1.1], { stein: 'schiefer' }),
  siegerland: G('Siegerland und Wittgenstein', { hauberg: 5, fichtenforst: 2, buchenhalle: 2, kahlschlag: 1 }, { birke: 2, laub: 3, fichte: 1 }, ['linde', 14, 0.3, 1.1], { stein: 'schiefer' }),
  bergisch: G('Bergisches Land', { buchenhalle: 3, eichenmisch: 3, hauberg: 1, fichtenforst: 1, kahlschlag: 0.6 }, { laub: 5, obst: 1 }, ['linde', 14, 0.3, 1.1], { stein: 'schiefer' }),
  wetterau: G('Wetterau', { eichenmisch: 3, buchenhalle: 4, auwald: 1 }, { obst: 7, laub: 2, kopfweide: 1 }, ['obst', 9, 0.65, 1.15], { stein: 'basalt' }),
  westerwald: G('Westerwald und Taunus', { buchenhalle: 4, fichtenforst: 2, eichenmisch: 2.4, kahlschlag: 1, mischwald: 1 }, { laub: 5, obst: 1, fichte: 1 }, ['obst', 10, 0.35, 1.15], { stein: 'basalt' }),
  mosel: G('Moseltal', { hauberg: 4, eichenmisch: 4, fichtenforst: 1 }, { laub: 3, obst: 2, pappel: 1 }, ['linde', 13, 0.3, 1], { stein: 'schiefer' }),
  weinrhein: G('Mittelrhein und Rheinhessen', { eichenmisch: 5, hauberg: 2, auwald: 1 }, { laub: 3, obst: 3, pappel: 1 }, ['obst', 10, 0.4, 1.1], { stein: 'schiefer' }),
  weinstrasse: G('Deutsche Weinstraße', { kiefernfels: 3, eichenmisch: 4 }, { obst: 4, laub: 2, pappel: 1 }, ['obst', 9, 0.6, 1.1], { stein: 'buntsandstein' }),
  pfaelzerwald: G('Pfälzerwald', { kiefernfels: 5, buchenhalle: 4, kiefernforst: 1, eichenmisch: 1 }, { laub: 3, kiefer: 2, obst: 1 }, ['linde', 14, 0.3, 1.1], { stein: 'buntsandstein' }),
  eifel: G('Eifel', { buchenhalle: 3.4, fichtenforst: 3, eichenmisch: 1, wacholderheide: 1.4, kahlschlag: 0.8 }, { laub: 4, fichte: 2 }, ['ahorn', 13, 0.35, 1.1], { stein: 'basalt' }),
  hunsrueck: G('Hunsrück und Saarland', { buchenhalle: 5, fichtenforst: 2, eichenmisch: 2, kahlschlag: 0.6 }, { laub: 4, obst: 1, fichte: 1 }, ['obst', 10, 0.35, 1.15], { stein: 'schiefer' }),
  spessart: G('Spessart und Odenwald', { eichenmisch: 4, buchenhalle: 5, kiefernforst: 1, fichtenforst: 1 }, { eiche: 2, laub: 2, obst: 3 }, ['obst', 10, 0.4, 1.15], { stein: 'buntsandstein' }),
  kaiserstuhl: G('Kaiserstuhl und Markgräflerland', { auwald: 2, buchenhalle: 2, eichenmisch: 2 }, { obst: 4, laub: 2, pappel: 1 }, ['obst', 9, 0.5, 1.1], { stein: 'basalt' }),
  schwarzwald: G('Schwarzwald', { tannenberg: 7, fichtenberg: 3, buchenhalle: 1, kahlschlag: 0.6 }, { fichte: 4, ahorn: 3, birke: 1 }, ['ahorn', 14, 0.25, 1.1]),
  rheinebene: G('Oberrheinebene', { auwald: 3, kiefernforst: 4, eichenmisch: 2.4, buchenhalle: 1.4 }, { laub: 3, pappel: 2, obst: 2 }, ['pappel', 11, 0.35, 1]),
  wuerttemberg: G('Württembergisches Unterland', { buchenhalle: 4, eichenmisch: 4, mischwald: 1 }, { obst: 7, laub: 2 }, ['obst', 10, 0.6, 1.15], { stein: 'kalk' }),
  alb: G('Schwäbische Alb', { buchenhalle: 6, wacholderheide: 3, fichtenforst: 1 }, { laub: 4, obst: 2, fichte: 1 }, ['obst', 10, 0.45, 1.15], { stein: 'kalk' }),
  bodensee: G('Bodensee', { mischwald: 2, buchenhalle: 3, auwald: 1 }, { obst: 7, laub: 2, pappel: 1 }, ['obst', 9, 0.6, 1.1]),
  oberschwaben: G('Oberschwaben und Allgäu', { fichtenforst: 5, mischwald: 2, birkenmoor: 1, kahlschlag: 0.5 }, { fichte: 2, ahorn: 4, obst: 1 }, ['linde', 14, 0.3, 1.15]),
  mainfranken: G('Mainfranken', { eichenmisch: 6, buchenhalle: 3, kiefernforst: 1, hartholzaue: 1 }, { obst: 4, laub: 2, pappel: 1 }, ['obst', 9, 0.55, 1.1], { stein: 'kalk' }),
  rhoen: G('Rhön', { buchenhalle: 6, fichtenforst: 1.6, basaltberg: 2 }, { laub: 3, fichte: 1, obst: 1 }, ['obst', 11, 0.35, 1.1], { stein: 'basalt' }),
  vogelsberg: G('Vogelsberg', { buchenhalle: 5, fichtenforst: 2, basaltberg: 1.4, kahlschlag: 0.5 }, { laub: 5, obst: 1 }, ['linde', 13, 0.35, 1.15], { stein: 'basalt' }),
  nordhessen: G('Nordhessen', { buchenhalle: 5, eichenmisch: 3, fichtenforst: 2, kahlschlag: 0.8 }, { laub: 5, obst: 1 }, ['linde', 13, 0.4, 1.15], { stein: 'buntsandstein' }),
  thueringen: G('Thüringer Becken und Hainich', { buchenhalle: 6, eichenmisch: 2, kiefernforst: 1 }, { laub: 2, obst: 3, pappel: 2 }, ['obst', 9, 0.6, 1.1], { stein: 'kalk' }),
  thueringerwald: G('Thüringer Wald und Fichtelgebirge', { fichtenberg: 5, fichtenforst: 4, totholz: 1, kahlschlag: 1, buchenhalle: 1 }, { fichte: 3, laub: 3, birke: 1 }, ['eberesche', 14, 0.3, 1.1]),
  erzgebirge: G('Erzgebirge und Vogtland', { fichtenberg: 5, fichtenforst: 4, buchenhalle: 1, birkenmoor: 0.6, kahlschlag: 0.8 }, { fichte: 3, laub: 3, birke: 1 }, ['eberesche', 12, 0.5, 1.1]),
  sachsen: G('Sächsisches Hügelland', { mischwald: 3, eichenmisch: 3, fichtenforst: 1, birkenwald: 1, buchenhalle: 1 }, { laub: 4, obst: 2, pappel: 1 }, ['obst', 10, 0.55, 1.15]),
  reichswald: G('Nürnberger Reichswald', { kiefernforst: 9, fichtenforst: 1.6, eichenmisch: 1.4, birkenwald: 0.8 }, { laub: 3, kiefer: 3, birke: 1 }, ['linde', 13, 0.3, 1.1], { stein: 'buntsandstein' }),
  fraenkischealb: G('Fränkische Schweiz und Altmühltal', { buchenhalle: 3, kalkfels: 4, fichtenforst: 1, wacholderheide: 1.4 }, { obst: 4, laub: 3, kiefer: 1 }, ['obst', 9, 0.5, 1.1], { stein: 'kalk' }),
  mittelfranken: G('Mittelfranken', { kiefernforst: 4, eichenmisch: 3, fichtenforst: 2 }, { laub: 4, obst: 2, kiefer: 1 }, ['obst', 10, 0.45, 1.1], { stein: 'sandstein' }),
  oberpfalz: G('Oberpfalz', { kiefernforst: 5, fichtenforst: 4, birkenmoor: 1 }, { laub: 3, kiefer: 1, fichte: 1, birke: 1 }, ['linde', 13, 0.35, 1.1]),
  bayerwald: G('Bayerischer Wald', { tannenberg: 4, fichtenberg: 5, buchenhalle: 2 }, { fichte: 3, ahorn: 3, birke: 1 }, ['eberesche', 14, 0.25, 1.1], { hoch: 780, oben: { totholz: 5, fichtenberg: 5, tannenberg: 1 } }),
  hallertau: G('Hallertau', { fichtenforst: 4, mischwald: 3, kiefernforst: 1 }, { laub: 4, fichte: 2, obst: 1 }, ['linde', 13, 0.35, 1.15]),
  niederbayern: G('Donau und Niederbayern', { fichtenforst: 4, auwald: 1.4, mischwald: 3, eichenmisch: 1 }, { laub: 4, fichte: 1, obst: 1 }, ['linde', 13, 0.35, 1.15], { stein: 'kalk' }),
  oberland: G('Alpenvorland', { fichtenforst: 4, mischwald: 4, birkenmoor: 1.4, buchenhalle: 1 }, { ahorn: 4, fichte: 2, birke: 1 }, ['linde', 12, 0.4, 1.25], { stein: 'kalk' }),
  alpen: G('Alpen', { bergwald: 7, fichtenberg: 2, kahlschlag: 0.5 }, { fichte: 4, ahorn: 2, laerche: 1 }, ['ahorn', 14, 0.2, 1.1], { stein: 'kalk', hoch: 1250, oben: { laerchenberg: 6, fichtenberg: 3 } }),
  mitte: G('Mitteldeutschland', { mischwald: 3, buchenhalle: 3, eichenmisch: 2, kiefernforst: 3, fichtenforst: 1 }, { laub: 5, obst: 1, fichte: 1 }, ['linde', 13, 0.4, 1.15]),
  // --- Nachbarn und der Rest der Welt -----------------------------------------------------------------------------------
  wien: G('Wiener Becken und Donauland', { auwald: 2, schwarzkiefern: 3, eichenmisch: 3, buchenhalle: 2 }, { laub: 3, pappel: 2, obst: 2 }, ['pappel', 11, 0.4, 1], { stein: 'kalk' }),
  steiermark: G('Steirisches Hügelland', { mischwald: 4, buchenhalle: 2, kiefernforst: 1 }, { obst: 4, laub: 3, pappel: 1 }, ['obst', 9, 0.5, 1.1]),
  mittelland: G('Schweizer Mittelland', { buchenhalle: 4, mischwald: 3, fichtenforst: 2 }, { obst: 4, ahorn: 3 }, ['obst', 11, 0.4, 1.15]),
  elsass: G('Elsass', { buchenhalle: 2, eichenmisch: 3, auwald: 2, kiefernforst: 1 }, { obst: 3, laub: 3, pappel: 1 }, ['platane', 10, 0.7, 1], { stein: 'buntsandstein' }),
  nordfrankreich: G('Pariser Becken und Burgund', { eichenmisch: 6, buchenhalle: 3, kiefernfels: 1.4 }, { eiche: 4, pappel: 3 }, ['platane', 10, 0.75, 1.05], { stein: 'kalk' }),
  landes: G('Landes de Gascogne', { meerkiefern: 9, birkenmoor: 0.4 }, { pinie: 1, kiefer: 3, laub: 2 }, ['platane', 11, 0.5, 1], { stein: 'sandstein' }),
  provence: G('Provence und Languedoc', { mittelmeer: 5, pinienwald: 3, steineichen: 3 }, { zypresse: 4, olive: 4, pinie: 2 }, ['platane', 9.5, 0.8, 1.05], { stein: 'kalk' }),
  mittelmeer: G('Mittelmeerküste', { mittelmeer: 4, pinienwald: 4, steineichen: 2 }, { pinie: 3, olive: 4, zypresse: 2, palme: 1 }, ['pinie', 12, 0.5, 0.95], { stein: 'kalk' }),
  toskana: G('Toskana und Latium', { steineichen: 4, eichenmisch: 2, pinienwald: 2 }, { zypresse: 5, olive: 4, pinie: 2 }, ['zypresse', 8, 0.7, 0.95], { stein: 'sandstein' }),
  sueditalien: G('Süditalien und Sizilien', { mittelmeer: 5, steineichen: 2, pinienwald: 2 }, { olive: 6, pinie: 2, palme: 1, zypresse: 1 }, ['olive', 9, 0.4, 1.2], { stein: 'kalk' }),
  poebene: G('Poebene', { auwald: 3, pappelpflanzung: 5 }, { pappel: 6, laub: 2, weide: 1 }, ['pappel', 9, 0.7, 1], { stein: 'kalk' }),
  apennin: G('Apennin', { buchenhalle: 4, eichenmisch: 4, schwarzkiefern: 1 }, { laub: 3, zypresse: 2, olive: 1 }, ['zypresse', 9, 0.4, 0.95], { stein: 'kalk' }),
  meseta: G('Kastilische Hochebene', { dehesa: 5, steineichen: 3, pinienwald: 2 }, { olive: 3, steineiche: 3, pappel: 1 }, ['platane', 11, 0.3, 0.9], { stein: 'granit' }),
  atlantik: G('Atlantikküste Spaniens', { eukalyptus: 4, eichenmisch: 3, meerkiefern: 2 }, { laub: 4, kiefer: 1 }, ['platane', 11, 0.4, 1], { stein: 'kalk' }),
  portugal: G('Portugal', { dehesa: 4, eukalyptus: 3, pinienwald: 3 }, { steineiche: 4, olive: 3, pinie: 2 }, ['platane', 11, 0.3, 0.9], { stein: 'granit' }),
  kanaren: G('Kanaren und Kapverden', { kanarenkiefern: 3, trockenbusch: 4 }, { palme: 5, kaktus: 2 }, ['palme', 10, 0.6, 1], { stein: 'basalt' }),
  polder: G('Holländisches Polderland', { auwald: 4, eichenmisch: 2 }, { kopfweide: 5, pappel: 2, laub: 2 }, ['pappel', 9, 0.6, 1], { stein: 'granit' }),
  veluwe: G('Veluwe und Twente', { kiefernforst: 4, kiefernheide: 3, buchenhalle: 2, eichenmisch: 2 }, { laub: 4, birke: 2, kopfweide: 1 }, ['linde', 11, 0.6, 1.2]),
  flandern: G('Flandern und Brabant', { buchenhalle: 4, eichenmisch: 3, auwald: 1 }, { kopfweide: 3, pappel: 4, laub: 2 }, ['pappel', 9, 0.6, 1.05]),
  ardennen: G('Ardennen', { eichenmisch: 4, buchenhalle: 4, fichtenforst: 2 }, { laub: 4, fichte: 2 }, ['ahorn', 13, 0.4, 1.15], { stein: 'schiefer' }),
  daenemark: G('Dänemark', { buchenhalle: 5, eichenmisch: 2, fichtenforst: 2 }, { laub: 4, birke: 1, pappel: 1 }, ['linde', 12, 0.4, 1.1]),
  schweden: G('Südschweden', { nordwald: 6, birkenwald: 2, fichtenberg: 2 }, { birke: 5, fichte: 3, kiefer: 1 }, ['birke', 11, 0.4, 1.1]),
  norwegen: G('Norwegen', { nordwald: 4, fichtenberg: 4, birkenberg: 4 }, { birke: 5, fichte: 3 }, ['birke', 12, 0.3, 1], { hoch: 700, oben: { birkenberg: 1 } }),
  finnland: G('Finnland', { kiefernforst: 6, nordwald: 6, birkenwald: 1, birkenmoor: 0.6, fichtenforst: 1 }, { birke: 5, fichte: 2, kiefer: 2 }, ['birke', 10, 0.5, 1.1]),
  lappland: G('Lappland', { lappland: 6, birkenberg: 2, birkenmoor: 1 }, { birke: 4, kiefer: 2, fichte: 2 }, ['birke', 12, 0.2, 0.8]),
  masowien: G('Polnisches Tiefland', { kiefernforst: 7, birkenwald: 2, eichenmisch: 1.6 }, { birke: 3, eiche: 3, kopfweide: 2, pappel: 1 }, ['linde', 10, 0.6, 1.2]),
  schlesien: G('Schlesien und Kleinpolen', { kiefernforst: 3, mischwald: 3, buchenhalle: 2, birkenwald: 1 }, { laub: 4, birke: 2, kopfweide: 1 }, ['linde', 11, 0.5, 1.15]),
  litauen: G('Litauen', { kiefernforst: 4, birkenwald: 3, nordwald: 2 }, { birke: 4, laub: 3 }, ['birke', 11, 0.4, 1.1]),
  boehmen: G('Böhmen', { fichtenforst: 4, kiefernforst: 2, buchenhalle: 2, eichenmisch: 1 }, { obst: 3, laub: 4, birke: 1 }, ['obst', 9, 0.65, 1.15]),
  slawonien: G('Slawonien', { eichenmisch: 6, auwald: 2 }, { obst: 3, pappel: 2, eiche: 2 }, ['obst', 9, 0.4, 1.1]),
  kroatien: G('Kroatisches Bergland', { buchenhalle: 5, eichenmisch: 2, tannenberg: 1, schwarzkiefern: 1 }, { laub: 4, obst: 2 }, ['linde', 12, 0.3, 1.1], { stein: 'kalk' }),
  england: G('England', { eichenmisch: 6, buchenhalle: 3 }, { eiche: 4, laub: 4, birke: 1 }, ['eiche', 14, 0.4, 1.25], { stein: 'kalk' }),
  schottland: G('Schottland', { kaledonien: 6, fichtenforst: 3, birkenberg: 1 }, { birke: 3, kiefer: 2, laub: 3 }, ['esche', 13, 0.4, 1.15]),
  irland: G('Irland', { eichenmisch: 4, fichtenforst: 2, auwald: 1 }, { eiche: 3, laub: 3, birke: 1 }, ['esche', 13, 0.4, 1.15]),
  malta: G('Malta', { trockenbusch: 3, pinienwald: 1 }, { olive: 3, palme: 2 }, ['palme', 12, 0.2, 0.9], { stein: 'kalk' }),
  florida: G('Florida', { sumpfkiefern: 6, palmenhain: 3 }, { palme: 7, pinie: 1, laub: 2 }, ['palme', 10, 0.7, 1], { stein: 'kalk' }),
  suedstaaten: G('Südstaaten', { sumpfkiefern: 4, eichenmisch: 4 }, { eiche: 5, kiefer: 3 }, ['eiche', 13, 0.4, 1.3], { stein: 'buntsandstein' }),
  // (kein Säulenkaktus: Der Saguaro wächst nur in der Sonora-Wüste, in ganz Texas steht wild kein einziger)
  texas: G('Texas Hill Country', { wacholderheide: 3, steineichen: 4 }, { steineiche: 6, wacholder: 1 }, ['steineiche', 14, 0.3, 1.2], { stein: 'kalk' }),
  praerie: G('Prärie', { auwald: 3, eichenmisch: 2 }, { pappel: 1, eiche: 4 }, ['esche', 14, 0.2, 1]),
  neuengland: G('Appalachen und Neuengland', { ahornwald: 6, nordwald: 1, buchenhalle: 2 }, { ahorn: 6, birke: 1, fichte: 1 }, ['ahorn', 13, 0.4, 1.2]),
  grosseseen: G('Große Seen', { ahornwald: 5, birkenwald: 2, nordwald: 2 }, { ahorn: 6, birke: 2, fichte: 1 }, ['ahorn', 13, 0.4, 1.2]),
  rockies: G('Rocky Mountains', { gelbkiefern: 4, fichtenberg: 4, espen: 3 }, { fichte: 3, kiefer: 3, birke: 1 }, ['espe', 13, 0.2, 1]),
  suedwesten: G('Wüsten des Südwestens', { wueste: 6, trockenbusch: 2 }, { kaktus: 6, steineiche: 1 }, ['palme', 13, 0.2, 1], { stein: 'wueste' }),
  grossesbecken: G('Großes Becken', { trockenbusch: 5, wacholderheide: 4 }, { steineiche: 2, kiefer: 1 }, ['espe', 13, 0.1, 0.9], { stein: 'wueste' }),
  kalifornien: G('Kalifornien', { steineichen: 5, gelbkiefern: 1, trockenbusch: 2 }, { steineiche: 4, palme: 4, zypresse: 1, pinie: 1 }, ['palme', 10, 0.6, 1.15], { stein: 'sandstein' }),
  pazifik: G('Pazifischer Nordwesten', { regenwald: 8, ahornwald: 1, kahlschlag: 0.5 }, { fichte: 6, laub: 2 }, ['douglasie', 13, 0.3, 1.2], { stein: 'basalt' }),
  mexiko: G('Nordmexiko', { trockenbusch: 6, wueste: 2, steineichen: 2 }, { steineiche: 4, kaktus: 3 }, ['palme', 13, 0.2, 1], { stein: 'kalk' }),
  karibik: G('Karibik', { palmenhain: 6 }, { palme: 8, laub: 2 }, ['palme', 9, 0.8, 1], { stein: 'kalk' }),
  jordanien: G('Jordanien', { trockenbusch: 5, mittelmeer: 2 }, { olive: 3, zypresse: 1, palme: 1 }, ['zypresse', 12, 0.2, 0.8], { stein: 'wueste' }),
  armenien: G('Armenien', { steineichen: 2, eichenmisch: 2 }, { pappel: 4, obst: 4 }, ['pappel', 9, 0.6, 1], { stein: 'basalt' }),
  kap: G('Kap der Guten Hoffnung', { trockenbusch: 4, pinienwald: 4 }, { pinie: 4, zypresse: 1, steineiche: 2 }, ['pinie', 12, 0.5, 1], { stein: 'sandstein' }),
  japan: G('Japan', { sicheltannen: 6, ahornwald: 3 }, { laub: 4, kiefer: 3, fichte: 2 }, ['espe', 11, 0.4, 1], { stein: 'granit' }),
};

/**
 * Windräder: installierte Leistung an Land in kW je km² im Bundesland oder Land (Ende 2025, Quellen in plan/GEGENDEN.md;
 * liegt eine Gegend in mehreren Ländern, deren Mittel). Wer hier fehlt, hat keine: Nationalparks, Biosphärenreservate und
 * Länder, in denen im Spiel keine Autobahn liegt.
 */
export const WIND = {
  marsch: 450, knicks: 610, altesland: 293, moor: 293, heide: 293, altmark: 288, brandenburg: 322, ostsee: 168, seen: 168,
  boerde: 281, weserbergland: 280, muensterland: 267, niederrhein: 267, ruhrgebiet: 267, sauerland: 267, bergisch: 267, siegerland: 206,
  leipzig: 180, sachsen: 78, oberlausitz: 78, erzgebirge: 78, thueringen: 117, thueringerwald: 78,
  nordhessen: 133, vogelsberg: 133, wetterau: 133, westerwald: 175, spessart: 77, rhoen: 96,
  eifel: 242, hunsrueck: 219, mosel: 218, weinrhein: 218, weinstrasse: 218, pfaelzerwald: 218, rheinebene: 95,
  kaiserstuhl: 58, schwarzwald: 58, wuerttemberg: 58, alb: 58, bodensee: 58, oberschwaben: 48,
  mainfranken: 39, mittelfranken: 39, reichswald: 39, fraenkischealb: 39, oberpfalz: 39, niederbayern: 39, hallertau: 39, oberland: 39, mitte: 191,
  daenemark: 176, polder: 284, veluwe: 284, flandern: 190, ardennen: 140, nordfrankreich: 47, elsass: 47, landes: 47, provence: 47,
  wien: 51, steiermark: 51, alpen: 27, mittelland: 3, boehmen: 5, masowien: 34, schlesien: 34, litauen: 38, slawonien: 24, kroatien: 24,
  meseta: 66, atlantik: 66, mittelmeer: 66, portugal: 61, poebene: 45, apennin: 45, toskana: 45, sueditalien: 45,
  schweden: 39, norwegen: 13, finnland: 28, lappland: 20, england: 137, schottland: 137, irland: 73,
  texas: 57, praerie: 54, grosseseen: 17, neuengland: 17, suedstaaten: 17, rockies: 17, grossesbecken: 17, suedwesten: 17, florida: 17, kalifornien: 15,
  pazifik: 10, mexiko: 4, karibik: 10, jordanien: 7, kap: 4, japan: 17,
};
/** So viel steht in Brandenburg, wenn dort die Dichte bleibt, die bis dahin überall galt (0,22 je Seite und 100 m Feld). */
const WINDLAND = 1464;
/** Feldhecken: Holstein, England und Irland alle paar Dutzend Meter, in Börde, Marsch und Hochebene fast keine. */
export const HECKEN = {
  knicks: 3, england: 3, irland: 3, muensterland: 2, moor: 1.3, daenemark: 1.2, wetterau: 1.2, vogelsberg: 1.4, rhoen: 1.4, atlantik: 1.6,
  marsch: 0.12, nordseeinsel: 0.12, foehr: 0.12, polder: 0.1, boerde: 0.2, leipzig: 0.25, thueringen: 0.3, niederbayern: 0.3, weinrhein: 0.2, weinstrasse: 0.2, mainfranken: 0.4, rheinebene: 0.4,
  brandenburg: 0.6, seen: 0.7, altmark: 0.8, sachsen: 0.5, hallertau: 0.4, oberland: 0.5, wien: 0.3, poebene: 0.3, nordfrankreich: 0.4, masowien: 0.5,
  meseta: 0.1, sueditalien: 0.3, praerie: 0.15, texas: 0.2, suedwesten: 0.05, mexiko: 0.05, grossesbecken: 0.05, jordanien: 0.05, lappland: 0.05, norwegen: 0.3, kanaren: 0.1,
};
for (const k in GEGENDEN) {
  GEGENDEN[k].wind = (WIND[k] ?? 0) / WINDLAND;
  GEGENDEN[k].hecken = HECKEN[k] ?? 1;
}

// --- Karte: Flächen in Deutschland (Länge, Breite), die erste, in der ein Ort liegt, gilt -------------------------------
export const FLAECHEN = [
  ['altesland', [[9.42, 53.6], [9.75, 53.62], [9.92, 53.54], [9.85, 53.45], [9.5, 53.47]]],
  ['spreewald', [[13.7, 52.1], [14.3, 52.0], [14.4, 51.75], [13.9, 51.75]]],
  ['hallertau', [[11.4, 48.8], [11.9, 48.8], [12.0, 48.55], [11.6, 48.45], [11.35, 48.6]]],
  ['reichswald', [[10.95, 49.65], [11.35, 49.6], [11.32, 49.25], [10.95, 49.25]]],
  ['bodensee', [[8.45, 47.86], [9.3, 47.87], [9.75, 47.75], [9.8, 47.5], [9.5, 47.45], [8.45, 47.55]]],
  ['kaiserstuhl', [[7.5, 48.2], [7.83, 48.2], [7.85, 47.95], [7.76, 47.55], [7.5, 47.5]]],
  ['harz', [[10.15, 51.95], [10.6, 51.95], [11.3, 51.75], [11.2, 51.6], [10.7, 51.55], [10.2, 51.65]]],
  ['nordseeinsel', [[7.8, 54.14], [7.98, 54.14], [7.98, 54.23], [7.8, 54.23]]],
  ['nordseeinsel', [[8.24, 54.73], [8.35, 54.73], [8.5, 54.84], [8.5, 55.07], [8.24, 55.07]]],
  ['foehr', [[8.37, 54.67], [8.63, 54.67], [8.63, 54.77], [8.4, 54.77]]],
  ['marsch', [[6.9, 53.35], [7.2, 53.75], [7.7, 54.35], [8.1, 54.3], [8.1, 53.95], [8.5, 53.95], [8.6, 54.35], [8.2, 55.05], [8.9, 54.95], [9.0, 54.5], [9.2, 54.3], [9.15, 53.95], [9.42, 53.78], [8.9, 53.72], [8.7, 53.5], [8.6, 53.2], [8.2, 53.15], [7.6, 53.4], [7.2, 53.15]]],
  ['knicks', [[8.9, 54.95], [10.1, 54.85], [11.3, 54.6], [11.2, 53.95], [10.95, 53.7], [10.6, 53.42], [9.9, 53.44], [9.72, 53.6], [9.42, 53.78], [9.15, 53.95], [9.2, 54.3], [9.0, 54.5]]],
  ['ostsee', [[10.9, 54.0], [12.0, 54.4], [13.0, 54.8], [13.8, 54.75], [14.3, 53.9], [13.9, 53.7], [12.9, 54.0], [11.5, 53.88]]],
  ['seen', [[10.95, 53.88], [11.5, 53.88], [12.9, 54.0], [14.3, 53.7], [14.4, 53.2], [13.2, 53.1], [11.5, 53.15], [10.6, 53.42]]],
  ['oberlausitz', [[14.0, 51.35], [15.1, 51.4], [15.1, 50.8], [14.5, 50.8], [14.0, 51.0]]],
  ['brandenburg', [[11.6, 53.13], [14.4, 53.25], [14.8, 52.1], [14.85, 51.4], [13.4, 51.5], [12.6, 51.75], [12.4, 52.0], [12.2, 52.6], [11.6, 52.95]]],
  ['heide', [[9.3, 53.44], [10.6, 53.42], [10.75, 53.12], [10.8, 52.62], [10.4, 52.46], [9.6, 52.46], [9.3, 52.72]]],
  ['altmark', [[10.6, 53.42], [11.5, 53.15], [11.7, 53.05], [12.2, 52.6], [12.25, 52.38], [11.0, 52.38], [10.4, 52.46], [10.8, 52.62], [10.75, 53.12]]],
  ['muensterland', [[6.75, 52.1], [7.1, 52.35], [8.0, 52.2], [8.3, 51.95], [8.1, 51.72], [7.4, 51.68], [6.6, 51.75]]],
  ['moor', [[6.9, 53.3], [7.6, 53.4], [8.2, 53.15], [8.6, 53.2], [8.7, 53.5], [8.9, 53.72], [9.42, 53.78], [9.5, 53.47], [9.3, 53.44], [9.3, 52.72], [9.6, 52.46], [8.7, 52.4], [7.2, 52.3], [6.7, 52.5]]],
  ['ruhrgebiet', [[6.65, 51.68], [7.75, 51.65], [7.75, 51.38], [6.65, 51.33]]],
  ['niederrhein', [[5.85, 51.95], [6.65, 51.95], [6.75, 51.4], [6.95, 51.05], [6.3, 51.0], [5.85, 51.1]]],
  ['boerde', [[7.75, 51.68], [8.6, 51.82], [8.85, 51.75], [8.8, 51.5], [7.75, 51.42]]],
  ['boerde', [[9.6, 52.42], [11.0, 52.4], [11.95, 52.35], [12.1, 51.7], [11.0, 51.82], [10.6, 51.95], [10.15, 51.98]]],
  ['boerde', [[5.95, 51.1], [7.0, 51.05], [7.1, 50.8], [7.2, 50.62], [6.3, 50.7], [5.95, 50.72]]],
  ['leipzig', [[11.7, 51.75], [12.6, 51.75], [13.3, 51.5], [13.2, 51.15], [12.4, 50.98], [11.8, 51.1]]],
  ['weserbergland', [[7.9, 52.4], [9.6, 52.35], [10.15, 51.98], [10.1, 51.45], [9.3, 51.38], [8.9, 51.65], [8.6, 51.8], [8.0, 52.1]]],
  ['siegerland', [[7.75, 51.05], [8.4, 51.1], [8.5, 50.85], [8.2, 50.68], [7.8, 50.72]]],
  ['sauerland', [[7.45, 51.42], [8.2, 51.52], [8.9, 51.5], [8.9, 51.1], [8.5, 50.9], [7.9, 50.95], [7.6, 50.98]]],
  ['bergisch', [[6.95, 51.33], [7.45, 51.4], [7.65, 50.95], [7.4, 50.72], [7.0, 50.95]]],
  ['mosel', [[6.4, 49.65], [6.75, 49.95], [7.1, 50.08], [7.3, 50.32], [7.6, 50.4], [7.62, 50.22], [7.3, 50.02], [7.15, 49.82], [6.7, 49.62]]],
  ['weinrhein', [[7.5, 50.5], [7.72, 50.42], [7.85, 50.12], [8.33, 50.1], [8.35, 49.9], [8.32, 49.58], [7.75, 49.75], [7.7, 49.95], [7.55, 50.2]]],
  ['weinstrasse', [[8.02, 49.6], [8.3, 49.6], [8.3, 49.0], [7.98, 49.05]]],
  ['pfaelzerwald', [[7.5, 49.5], [8.02, 49.5], [8.0, 49.02], [7.4, 49.05]]],
  ['eifel', [[5.95, 50.72], [6.6, 50.72], [7.2, 50.6], [7.45, 50.35], [7.0, 50.05], [6.5, 49.85], [6.0, 49.85]]],
  ['hunsrueck', [[6.3, 49.1], [6.4, 49.75], [7.6, 50.12], [7.75, 49.75], [7.5, 49.4], [7.4, 49.05], [6.9, 49.05]]],
  ['westerwald', [[7.0, 50.95], [7.4, 50.72], [7.9, 50.72], [8.45, 50.62], [8.62, 50.5], [8.55, 50.34], [8.7, 50.2], [8.5, 50.1], [7.9, 50.05], [7.6, 50.3], [7.3, 50.5], [7.2, 50.65]]],
  ['spessart', [[8.68, 49.9], [9.02, 50.02], [9.1, 50.26], [9.6, 50.42], [9.75, 50.2], [9.72, 49.8], [9.2, 49.45], [8.7, 49.42]]],
  ['wetterau', [[8.45, 50.62], [8.85, 50.68], [8.85, 50.4], [9.1, 50.28], [9.05, 50.18], [8.72, 50.2], [8.55, 50.34], [8.62, 50.5]]],
  ['schwarzwald', [[8.2, 48.85], [8.7, 48.92], [8.62, 48.4], [8.5, 47.8], [8.1, 47.52], [7.72, 47.55], [7.85, 47.95], [7.95, 48.4]]],
  ['rheinebene', [[8.3, 50.2], [9.0, 50.3], [9.1, 50.02], [8.68, 49.92], [8.68, 49.4], [8.55, 49.0], [8.2, 48.7], [7.95, 48.3], [7.85, 47.9], [7.5, 47.5], [7.4, 47.7], [7.55, 48.2], [7.75, 48.6], [8.1, 49.0], [8.3, 49.1], [8.3, 49.6], [8.2, 49.95]]],
  ['wuerttemberg', [[8.5, 49.42], [9.4, 49.55], [9.9, 49.42], [10.1, 48.98], [9.6, 48.68], [9.1, 48.52], [8.65, 48.6], [8.6, 48.95], [8.5, 49.1]]],
  ['alb', [[8.55, 47.9], [8.7, 48.3], [9.1, 48.52], [9.6, 48.68], [10.1, 48.98], [10.65, 48.9], [10.5, 48.62], [9.95, 48.35], [9.2, 48.05]]],
  ['mainfranken', [[9.7, 50.18], [10.5, 50.3], [10.5, 49.6], [10.1, 49.4], [9.65, 49.4], [9.6, 49.65]]],
  ['rhoen', [[9.6, 50.8], [10.25, 50.78], [10.25, 50.25], [9.75, 50.22], [9.62, 50.5]]],
  ['vogelsberg', [[8.85, 50.78], [9.45, 50.82], [9.6, 50.5], [9.25, 50.3], [8.85, 50.4]]],
  ['nordhessen', [[8.55, 51.45], [9.4, 51.45], [10.05, 51.4], [9.95, 50.8], [9.45, 50.8], [8.85, 50.68], [8.45, 50.62]]],
  ['thueringen', [[9.95, 51.5], [10.7, 51.55], [11.7, 51.4], [11.9, 50.95], [11.2, 50.85], [10.3, 50.95], [9.95, 50.95]]],
  ['thueringerwald', [[10.2, 50.98], [10.65, 50.92], [11.2, 50.75], [11.9, 50.65], [12.4, 50.35], [12.2, 49.92], [11.65, 49.95], [11.3, 50.2], [10.7, 50.45]]],
  ['erzgebirge', [[12.0, 50.7], [12.7, 50.75], [13.9, 50.92], [13.95, 50.7], [12.9, 50.35], [12.25, 50.25]]],
  ['sachsen', [[11.9, 51.05], [13.2, 51.2], [14.0, 51.3], [14.0, 50.95], [12.9, 50.75], [11.9, 50.7]]],
  ['fraenkischealb', [[11.0, 50.05], [11.55, 50.08], [11.8, 49.55], [11.82, 48.95], [11.3, 48.8], [10.7, 48.85], [11.0, 49.2], [11.35, 49.25], [11.35, 49.62], [11.05, 49.75]]],
  ['mittelfranken', [[10.1, 49.8], [10.5, 50.3], [11.15, 50.32], [11.05, 49.65], [10.95, 49.25], [10.7, 48.95], [10.1, 49.05]]],
  ['bayerwald', [[12.45, 49.35], [13.95, 48.9], [13.85, 48.52], [13.3, 48.58], [12.4, 49.0]]],
  ['oberpfalz', [[11.75, 49.95], [12.6, 49.9], [12.8, 49.3], [12.35, 48.98], [11.82, 48.98]]],
  ['alpen', [[9.75, 47.6], [10.5, 47.65], [11.6, 47.74], [13.15, 47.78], [13.15, 47.4], [10.0, 47.25]]],
  ['oberschwaben', [[9.2, 48.08], [10.0, 48.35], [10.25, 48.1], [10.65, 47.95], [10.55, 47.62], [9.75, 47.55], [9.3, 47.82]]],
  ['oberland', [[10.25, 48.12], [13.0, 48.12], [13.1, 47.75], [11.6, 47.7], [10.55, 47.62], [10.65, 47.95]]],
  ['niederbayern', [[9.9, 48.55], [10.6, 48.9], [12.3, 49.05], [13.6, 48.6], [13.05, 48.05], [11.5, 48.08], [10.1, 48.05]]],
];

/** Liegt (x, y) im Vieleck P ([[x, y], …])? */
function innen(P, x, y) {
  let drin = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i];
    const [xj, yj] = P[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}

/** Außerhalb Deutschlands: Schlüssel der Gegend aus Land, Breite, Länge und Höhe (m). */
const LAENDER = {
  AT: (la, lo, h) => (lo > 15.9 || (lo > 14.9 && la > 48.05) ? 'wien' : lo > 15.2 && la < 47.25 && h < 650 ? 'steiermark' : la > 48.0 && h < 600 ? 'oberland' : lo > 13.0 && la > 47.72 && h < 560 ? 'oberland' : 'alpen'),
  LI: () => 'alpen',
  CH: (la, lo, h) => (h > 780 || (lo > 9.0 && la < 47.25) || la < 46.45 ? 'alpen' : lo > 8.9 && la > 47.45 ? 'bodensee' : 'mittelland'),
  FR: (la, lo, h) => (lo > 6.9 && la > 47.3 ? (h > 480 ? 'schwarzwald' : 'elsass') : la < 44.75 && lo > 2.2 ? (h > 900 ? 'alpen' : 'provence') : lo > 5.7 && la < 46.5 && h > 700 ? 'alpen' : la < 45.1 && lo < 0.3 ? 'landes' : 'nordfrankreich'),
  MC: () => 'mittelmeer',
  ES: (la, lo) => (la < 30 ? 'kanaren' : la > 42.7 && lo < -1.4 ? 'atlantik' : lo > -1.2 ? 'mittelmeer' : 'meseta'),
  PT: (la) => (la < 34 ? 'kanaren' : 'portugal'),
  CV: () => 'kanaren',
  IT: (la, lo, h) => (la > 45.85 || (la > 44.3 && la < 46 && lo < 7.5 && h > 500) || (la > 45.6 && h > 500) ? 'alpen' : la > 44.45 ? (h > 350 ? 'apennin' : 'poebene') : la < 41.4 ? 'sueditalien' : h > 520 ? 'apennin' : 'toskana'),
  VA: () => 'toskana',
  NL: (la, lo) => (lo > 5.45 && la > 51.75 && la < 52.75 ? 'veluwe' : lo > 5.9 && la < 51.75 ? 'niederrhein' : 'polder'),
  BE: (la, lo) => (la < 50.55 && lo > 4.6 ? 'ardennen' : 'flandern'),
  LU: () => 'ardennen',
  DK: () => 'daenemark',
  SE: () => 'schweden',
  NO: (la) => (la > 66.5 ? 'lappland' : 'norwegen'),
  FI: (la) => (la > 65.7 ? 'lappland' : 'finnland'),
  PL: (la, lo) => (la > 53.9 && lo > 14 ? 'ostsee' : la < 51.45 && lo > 15.8 ? 'schlesien' : 'masowien'),
  LT: () => 'litauen',
  CZ: () => 'boehmen',
  HR: (la, lo) => (lo > 16.6 && la > 45 ? 'slawonien' : 'kroatien'),
  GB: (la) => (la > 55 ? 'schottland' : 'england'),
  IE: () => 'irland',
  MT: () => 'malta',
  // (Höhen kennt das Spiel nur in Europa, hier entscheidet allein die Lage)
  US: (la, lo) => {
    if (la < 31 && lo > -86.5) return 'florida';
    if (lo < -120.2 && la >= 42) return 'pazifik';
    if (la < 42 && la > 38.3 && lo < -112.4) {
      if (lo > -119.4) return 'grossesbecken';
      if (lo > -120.9) return 'rockies'; // Sierra Nevada
    }
    if (lo < -116.5 && la < 42) return 'kalifornien';
    if ((lo < -103.2 && la < 37.2) || (lo < -101.5 && la < 32)) return 'suedwesten';
    if (lo < -104.6) return 'rockies';
    if (lo < -98 && la < 28.7) return 'mexiko';
    if (lo < -96.2 && la < 34) return 'texas';
    if (lo < -94.6 && la >= 33) return 'praerie';
    if (la < 36.6) return 'suedstaaten';
    return lo < -80.5 ? 'grosseseen' : 'neuengland';
  },
  CA: () => 'pazifik',
  MX: () => 'mexiko',
  DO: () => 'karibik',
  JO: () => 'jordanien',
  AM: () => 'armenien',
  ZA: () => 'kap',
  JP: () => 'japan',
};

/** Schlüssel der Gegend an einem Ort: Land cc, Breite, Länge, Höhe in Metern. */
export function gegendVon(cc, lat, lon, h = 0) {
  const f = LAENDER[cc];
  if (f) return f(lat, lon, h);
  for (const [key, P] of FLAECHEN) if (innen(P, lon, lat)) return key;
  return 'mitte';
}

const RAD = Math.PI / 180;
/** Breite zu einer Kartenhöhe y (map/graph.js project). */
export const breite = (y) => (2 * Math.atan(Math.exp(-y * RAD)) - Math.PI / 2) / RAD;

/** Land eines Abschnitts bei s (Meter der Fahrt), auf einem Grenzabschnitt vor oder hinter der Grenze. */
function landBei(sec, s) {
  if (sec.borderS !== undefined) return s < sec.borderS ? sec.borderFrom : sec.borderTo;
  return secCountry(sec);
}
const _q = { x: 0, y: 0, dx: 0, dy: 0 };
/** Gegend eines Abschnitts bei s Metern ab seinem Anfang: { key, h (Höhe über dem Meer), cc, lat, lon }. */
export function gegendBei(sec, s) {
  const L = sectionLine(sec);
  const len = sec.len ?? sec.s1 - sec.s0;
  const cc = landBei(sec, sec.s0 + s);
  if (L && len > 0) {
    pointAt(L, (Math.min(Math.max(s / len, 0), 1)) * L.len, _q);
    const h = heightAt(_q.x, _q.y);
    const lat = breite(_q.y);
    return { key: gegendVon(cc, lat, _q.x, h), h, cc, lat, lon: _q.x };
  }
  const n = sec.node >= 0 ? nodes[sec.node] : null;
  return n ? { key: gegendVon(cc || n.cc, n.lat, n.lon), h: 0, cc: cc || n.cc, lat: n.lat, lon: n.lon } : { key: 'mitte', h: 0, cc, lat: 51, lon: 10 };
}

/** Gewichtete Wahl aus { name: Gewicht, … } mit r in [0, 1). */
export function waehle(gewichte, r) {
  let sum = 0;
  for (const k in gewichte) sum += gewichte[k];
  let w = r * sum;
  let letzte;
  for (const k in gewichte) {
    letzte = k;
    if ((w -= gewichte[k]) < 0) return k;
  }
  return letzte;
}

// --- Bestände entlang eines Abschnitts --------------------------------------------------------------------------------
/** Länge eines Waldbestands in Metern der Welt [von, bis] (eine Forstabteilung); kürzer nur, was es selbst sagt (KURZ). */
export const BESTAND = [140, 400];
export const KURZ = { kahlschlag: [60, 120], christbaeume: [70, 150], wacholderheide: [90, 190], kalkfels: [90, 220], basaltberg: [90, 200], totholz: [110, 320] };

const cache = new WeakMap();
/** Schlüssel eines Abschnitts für den Zufall: seine Kante oder sein Ort, nie seine Lage auf dem Band. */
const saat = (sec) => `B|${sec.kind}|${sec.de ?? ''}|${sec.node ?? ''}|${sec.place ?? ''}`;
/**
 * Waldbestände je Seite eines Abschnitts, lückenlos über seine ganze Länge (auch wo gerade kein Wald steht):
 * { left: [[s0, s1, bestand, gegend], …], right: […] } in Metern ab Abschnittsanfang. Oft steht auf beiden Seiten
 * derselbe Bestand, selten zweimal derselbe hintereinander.
 */
export function bestaende(sec) {
  let out = cache.get(sec);
  if (out) return out;
  const len = sec.len ?? sec.s1 - sec.s0;
  const rnd = mulberry32(hashString(saat(sec)));
  out = { left: [], right: [] };
  let zuletzt = [null, null];
  for (let s = 0; s < len; ) {
    const probe = gegendBei(sec, Math.min(len, s + 120));
    const g = GEGENDEN[probe.key];
    const wald = g.oben && probe.h >= g.hoch ? g.oben : g.wald;
    // (dreimal gewürfelt, damit sich derselbe Bestand nicht gleich wiederholt)
    const neu = (vorher) => {
      let k = waehle(wald, rnd());
      for (let i = 0; i < 2 && k === vorher; i++) k = waehle(wald, rnd());
      return k;
    };
    const links = neu(zuletzt[0]);
    const rechts = rnd() < 0.55 ? links : neu(zuletzt[1]);
    const von = KURZ[links] && KURZ[rechts] ? KURZ[links] : KURZ[links] ?? KURZ[rechts] ?? BESTAND;
    let bis = s + von[0] + rnd() * (von[1] - von[0]);
    if (len - bis < 60) bis = len;
    out.left.push([s, bis, links, probe.key]);
    out.right.push([s, bis, rechts, probe.key]);
    zuletzt = [links, rechts];
    s = bis;
  }
  cache.set(sec, out);
  return out;
}
/** Bestand bei s (Meter ab Abschnittsanfang) auf Seite side: [s0, s1, bestand, gegend]. */
export function bestandBei(sec, s, side) {
  const L = side < 0 ? bestaende(sec).left : bestaende(sec).right;
  for (const r of L) if (s < r[1]) return r;
  return L[L.length - 1];
}
/** Ist die Straße sec eine Allee? [Baum, Abstand, Größe] oder null; dieselbe Antwort für jedes ihrer Stücke. */
export function alleeVon(sec) {
  if (sec.kind !== 'land' && sec.kind !== 'zub') return null;
  const { key } = gegendBei(sec, (sec.len ?? sec.s1 - sec.s0) / 2);
  if (sec.kind === 'zub' && !GEGENDEN[key].alleeZub) return null;
  const [art, abstand, anteil, k] = GEGENDEN[key].allee;
  return mulberry32(hashString('A' + saat(sec)))() < anteil ? [art, abstand, k] : null;
}
