# Zählt die Streams des SkylineTV-Wikis aus und schreibt daraus das Kapitel „SkylineTV LIVE in Zahlen“
# in youtube/themen/adam-und-skylinetv.md.
# Aufruf: python3 -I streamzahlen.py [--schreiben]          (ohne Schalter: nur Ausgabe)
#   ROH=…      Ordner mit den Wiki-Seiten (sonst roh/ neben diesem Programm; eine Kopie auf der eigenen Platte ist viel schneller)
#   ARCHIV=…   archiv.json der Archivseite, daraus kommen die Links auf die Wiki-Seiten
# Quellen: Seite „Episodenliste“ (jeder Stream mit Tag, Ort, Land, Guide, Kamera, Sprachstudio und Art) und die Tabelle
#   {{Streamdaten}} auf den Seiten der einzelnen Streams (Dauer und Twitch-Zuschauer, vor 2021 nur bei wenigen).
# Gezählt wird, was im Wiki steht. Die großen Touren stehen dort in Teilen, Personen und Donnerstage zählen deshalb nach Tagen.
import collections, datetime, glob, json, os, re, statistics, sys

HIER = os.path.dirname(os.path.abspath(__file__))
ROH = os.environ.get('ROH', HIER + '/roh')
ARCHIV = os.environ.get('ARCHIV', HIER + '/../youtube/seite/archiv.json')
SEITE = HIER + '/../youtube/themen/adam-und-skylinetv.md'
KAPITEL = '## SkylineTV LIVE in Zahlen'
DAVOR = '## 8. Technik'                      # vor diesem Kapitel steht es
MONAT = ['', 'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

# dieselben Leute unter verschiedenen Schreibweisen
GLEICH = {'yakuno': 'Yakuno', 'bauma': 'Bauma', 'bauma24': 'Bauma', 'Dominik (DomCe)': 'DomCe', 'DomCe (Stream-Kamera)': 'DomCe',
          'Finnbrue (VIP-Kamera)': 'Finnbrue', 'Jurek (VIP-Kamera)': 'Jurek', 'Florian (Stream-Kamera)': 'Florian',
          'statisch': 'fest montiert', 'stationär': 'fest montiert', '!CF': 'CF', 'Moderator: !CF': 'CF', 'dazu: Bauma': 'Bauma', 'Верена': 'Verena',
          'Selfie-Stick': 'Adam selbst', 'Adam': 'Adam selbst', 'Gegner: Kaddi Wunder': 'Kaddi Wunder', 'Malte (telefonisch)': 'Malte',
          'Gegner: Holger Kreymeier': 'Holger Kreymeier'}
KEINE_NAMEN = re.compile(r'(?i)^(ohne|keiner?|verschiedene|weitere|viele weitere|spontent|seine Crew|diverse.*|Team .*|(AXA )?Mitarbeiter.*|Azubis|Pressesprecher|ohne \(.*)$')
LAND = {'Vereinigte Staaten': 'USA', 'Vereinigte Staaten von Amerika': 'USA', 'Vereinigtes Königreich': 'Großbritannien', 'Köln': 'Deutschland', 'Kap Verden': 'Kap Verde'}
ANMERKUNG = {'Elton': 'Elten (Guide aus Hannover, im Wiki „Elton“)'}
KEIN_ORT = {'Zuhause', 'Hessen', 'Bayern', ''}


def ohne_link(t):
    """Wiki-Text einer Zelle ohne Verweise und Fußnoten."""
    t = re.sub(r'<ref.*?</ref>|<ref[^>]*/>', '', t, flags=re.S)
    return re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', t).strip()


def liste():
    """Alle Zeilen der Episodenliste ab 2017, nach Tag geordnet."""
    roh = open(glob.glob(ROH + '/Episodenliste-*.md')[0], encoding='utf-8').read()
    streams = []
    for teil in re.split(r'\n(?==+[^=])', roh):
        kopf = re.match(r'=+\s*(\d{4})\s*=+', teil)
        if not kopf:
            continue
        for tabelle in re.findall(r'\{\|.*?\n\|\}', teil, re.S):
            spalten = [s.strip() for s in re.search(r'^!(.*)$', tabelle, re.M)[1].split('!!')]
            for zeile in re.split(r'\n\|-[^\n]*', tabelle)[1:]:
                zellen = re.split(r'\n\||\|\|', '\n' + zeile.strip('\n'))[1:]
                if len(zellen) < len(spalten):
                    continue
                z = dict(zip(spalten, zellen))
                ziel = re.search(r'\[\[([^|\]]+)', z['Name'])
                tag, monat, jahr = map(int, ohne_link(z['Datum']).split('.'))
                streams.append({
                    'nr': ohne_link(z['#']), 'seite': ziel[1].replace('_', ' ').strip() if ziel else '', 'name': ohne_link(z['Name']),
                    'tag': datetime.date(jahr, monat, tag), 'ort': ohne_link(z['Ort']), 'land': ohne_link(z['Land']),
                    'guide': ohne_link(z['Guide/Gast']), 'kamera': ohne_link(z['Kamera']), 'studio': ohne_link(z['Sprachstudio']),
                    'art': ohne_link(z['Typ'])[:1]})
    return sorted(streams, key=lambda s: (s['tag'], s['nr']))


def tabellen():
    """Dauer (Minuten) und Zuschauer aus den Seiten der einzelnen Streams, jeder Stream einmal."""
    daten, gesehen = [], set()
    for datei in sorted(glob.glob(ROH + '/[0-3][0-9].[01][0-9].20*.md')):
        roh = open(datei, encoding='utf-8').read()
        titel = re.search(r'^# (.*)$', roh, re.M)[1]
        kasten = re.search(r'\{\{Streamdaten\n(.*?)\n\}\}', roh, re.S)
        if not kasten:
            continue
        z = [ohne_link(x[1:]) for x in kasten[1].split('\n')]
        tag, monat, jahr = map(int, re.match(r'(\d\d)\.(\d\d)\.(\d{4})', titel).groups())
        dauer = re.search(r'(\d+) Std\. (\d+) Min', z[9])
        d = {'seite': titel, 'tag': datetime.date(jahr, monat, tag), 'dauer': int(dauer[1]) * 60 + int(dauer[2]) if dauer else 0,
             'max': int(z[13]) if z[13].isdigit() else 0, 'schnitt': int(z[14]) if z[14].isdigit() else 0}
        # Teile einer Tour nennen alle dieselbe Gesamtzeit, umbenannte Seiten stehen doppelt da
        k, n = (d['tag'], z[7], z[8], d['dauer']), z[0]
        if (d['dauer'] and k in gesehen) or n in gesehen:
            continue
        gesehen |= {k, n}
        daten.append(d)
    return daten


def namen(zelle):
    teile = [re.sub(r'^\|', '', t).strip() for t in re.split(r',| und | & |;|\n', zelle)]
    return {GLEICH.get(t, t) for t in teile if t}


def laender(s):
    if 'flightradar' in s['land']:
        return set()
    return {LAND.get(t, t) for t in re.split(r'[,;/→]\s*|\s+(?=Deutschland$)', re.sub(r'\s*\(.*?\)', '', s['land'])) if t.strip()}


def orte(s):
    teile = {re.sub(r'\s*\(.*?\)', '', t).strip() for t in re.split(r'[,;→\n]', s['ort'])}
    return {{'Frankfurt': 'Frankfurt am Main', 'New York City': 'New York'}.get(t, t) for t in teile} - KEIN_ORT


def ort_im_land(s, land):
    """Der Ort eines Streams, der zu diesem Land gehört: Beide Angaben stehen in Reihenfolge der Fahrt."""
    teile = [re.sub(r'\s*\(.*?\)', '', t).strip() for t in re.split(r'[,;→]', s['ort'])]
    folge = [LAND.get(t.strip(), t.strip()) for t in re.split(r'[,;/→]', s['land'])]
    if land == 'Liechtenstein':              # Romanshorn → Jakobsbad → Vaduz → Innsbruck
        return 'Vaduz'
    return teile[-1] if len(folge) > 1 and folge[-1] == land else teile[0]


def name(seite):
    """Titel eines Streams ohne den Tag davor und ohne die Tippfehler des Wikis."""
    return re.sub(r'^[0-9.]+ ', '', seite).replace('Weihnachtsttour', 'Weihnachtstour').replace('Eröffnugsspiel', 'Eröffnungsspiel')


def zahl(n):
    return f'{n:,}'.replace(',', '.')


def datum(t):
    return f'{t.day}. {MONAT[t.month]} {t.year}'


def kurz(t):
    return f'{t.day}.{t.month}.{t.year}'


def serien(tage, abstand):
    """Längste Folgen von Tagen im gleichen Abstand, die längste zuerst."""
    alle, lauf = [], [tage[0]]
    for a, b in zip(tage, tage[1:]):
        if (b - a).days == abstand:
            lauf.append(b)
        else:
            alle.append(lauf)
            lauf = [b]
    return sorted(alle + [lauf], key=len, reverse=True)


def kapitel():
    S, T = liste(), tabellen()
    links = {k[2:]: v[4] for k, v in json.load(open(ARCHIV, encoding='utf-8'))['v'].items() if k.startswith('w:') and len(v) > 4}

    def wiki(titel):
        return links.get(titel) or 'https://skylinetv.live/wiki/index.php?title=' + titel.replace(' ', '_')

    def beleg(tag, link, text):
        return f'- {tag.isoformat()} · {link} · {text}'

    def rangliste(spalte, nur, mindestens):
        z = collections.defaultdict(list)
        for s in S:
            for n in namen(s[spalte]):
                if n not in nur:
                    z[n].append(s['tag'])
        r = sorted(((len(t), n, t) for n, t in z.items() if len(t) >= mindestens), key=lambda x: (-x[0], x[1]))
        zeilen = ['| Name | Streams | Zeitraum | die meisten |', '|---|---|---|---|']
        for anzahl, n, t in r:
            jahr, viel = collections.Counter(x.year for x in t).most_common(1)[0]
            von, bis = min(t).year, max(t).year
            zeilen.append(f'| {n} | {anzahl} | {von if von == bis else f"{von} bis {bis}"} | {jahr}: {viel} |')
        return zeilen

    tage = sorted({s['tag'] for s in S})
    do = sorted({s['tag'] for s in S if s['tag'].weekday() == 3 and s['art'] == 'R'})
    reihe = serien(do, 7)
    lang, zweite = reihe[0], reihe[1]
    pause = max(((b - a).days, a, b) for a, b in zip(tage, tage[1:]))
    arten = collections.Counter(s['art'] for s in S)
    am_stueck = serien(tage, 1)[0]
    nach_nr = {int(s['nr']): s for s in S if s['nr'].isdigit()}
    aus = [KAPITEL,
           f'Gezählt aus der Episodenliste und den Streamseiten des SkylineTV-Wikis, vom {datum(tage[0])} bis zum {datum(tage[-1])}. Das Wiki selbst führt solche Listen nur bis 2021 oder 2023.', '']

    # 1. die Donnerstage
    aus += [f'### {len(lang)} Donnerstage am Stück',
            f'Vom {datum(lang[0])} bis zum {datum(lang[-1])} steht an jedem Donnerstag mindestens ein regulärer Stream in der Liste: {len(lang)}-mal hintereinander, dreieinhalb Jahre lang, ohne eine einzige Lücke. '
            f'Adams „ohne Ausnahme jeden Donnerstag“ stimmt also. Auf die Serie folgt die längste Pause der Liste, {pause[0]} Tage ({kurz(pause[1])} bis {kurz(pause[2])}). '
            f'Die nächstlängste Serie sind {len(zweite)} Donnerstage ({kurz(zweite[0])} bis {kurz(zweite[-1])}). An den meisten Tagen hintereinander war Adam auf der Reise in die USA live: {len(am_stueck)} ({kurz(am_stueck[0])} bis {kurz(am_stueck[-1])}).',
            beleg(lang[0], wiki('23.03.2017 Berlin'), 'der erste Donnerstag der Serie: Berlin'),
            beleg(datetime.date(2018, 5, 24), 'https://youtu.be/i18ttNga9wE?t=4688', f'Bocholt: „über 60 Folgen“ ununterbrochen jeden Donnerstag, es ist der {sum(d <= datetime.date(2018, 5, 24) for d in lang)}. Donnerstag'),
            '- 2018-06-17 (Upload) · https://youtu.be/HOW1rdb3EsQ?t=0 · „seit Frühjahr 2017 ohne Ausnahme jeden Donnerstag woanders“',
            beleg(datetime.date(2018, 11, 16), 'https://youtu.be/PhPI5puqP5Q?t=1020', 'seit zwei Jahren „ohne Pause, jeden Donnerstag an einem anderen Ort“'),
            beleg(lang[-1], wiki('24.09.2020 Am Rasterelektronenmikroskop'), 'der letzte Donnerstag der Serie: am Rasterelektronenmikroskop'), '']

    # 2. die Jahre
    std = collections.Counter()
    mit = collections.Counter()
    for t in T:
        if t['dauer']:
            std[t['tag'].year] += t['dauer']
            mit[t['tag'].year] += 1
    tab = ['| Jahr | Streams | an Tagen | donnerstags | am Wochenende |', '|---|---|---|---|---|']
    for j in sorted({s['tag'].year for s in S}):
        J = [s for s in S if s['tag'].year == j]
        tab.append(f"| {j} | {len(J)} | {len({s['tag'] for s in J})} | {sum(s['tag'].weekday() == 3 for s in J)} | {sum(s['tag'].weekday() > 4 for s in J)} |")
    aus += [f'### {zahl(len(S))} Streams in zehn Jahren',
            f"So viele Einträge hat die Liste: {arten['R']} reguläre Streams, {arten['B']} Bonusstreams und {arten['V']} VIP-Streams, an {zahl(len(tage))} verschiedenen Tagen. Mehrtägige Touren stehen darin in Teilen. "
            'Aus dem Donnerstag wurde mit den Jahren das Wochenende.', *tab]
    for n in (100, 500, 1000):
        if n in nach_nr:
            s = nach_nr[n]
            aus.append(beleg(s['tag'], wiki(s['seite']), f"Stream Nummer {zahl(n)}: „{s['name']}“" + (f" ({s['ort']})" if s['ort'] and s['ort'] not in s['name'] else '')))
    aus.append('')

    # 3. Kamera
    reg = [s for s in S if s['art'] == 'R']

    def allein(menge):
        return sum(1 for s in menge if not (namen(s['kamera']) - {'Adam selbst', 'fest montiert', 'ohne'}))

    bis18 = [s for s in reg if s['tag'] <= datetime.date(2018, 5, 31)]
    mit_kamera = [s for s in reg if s['kamera']]
    aus += ['### Wer die Kamera hielt',
            'Am häufigsten Adam selbst: Anfangs steht dafür „Selfie-Stick“ in der Liste, ab 2019 meist einfach „Adam“. Fest montiert ist die Kamera vor allem zu Hause und im Auto. '
            f'Von den {len(mit_kamera)} regulären Streams mit Angabe hatten {100 * (len(mit_kamera) - allein(mit_kamera)) // len(mit_kamera)} % jemanden an der Kamera. '
            f'2018 nannte Adam dafür innerhalb von drei Wochen zwei sehr verschiedene Zahlen. Die Liste sagt für die Zeit bis dahin: {100 * (len(bis18) - allein(bis18)) // len(bis18)} % mit Kameramann.',
            *rangliste('kamera', {'ohne', 'Drohne'}, 10),
            beleg(datetime.date(2018, 5, 10), 'https://youtu.be/hwIbo9D8WAI?t=625', 'Adam: etwa 40 % der Produktionen mit Selfie-Stick'),
            beleg(datetime.date(2018, 5, 31), 'https://youtu.be/GRBA3CXbrhk?t=13398', 'Adam: ca. 95 % mit Kameramann'),
            f"- {links.get('Kameramensch', wiki('Kameramensch'))} · das Wiki schätzt „etwa 75%“ der regulären Streams", '']

    # 4. Sprachstudio
    ohne = sum('ohne' in namen(s['studio']) for s in S)
    aus += ['### Wer im Sprachstudio saß',
            f'Das Sprachstudio liest Adam den Chat ins Ohr und behält nebenbei die Technik im Blick. Zum ersten Mal am 23. März 2017 in Berlin, damals mit Jana. In {ohne} Streams steht in der Liste „ohne“.',
            *rangliste('studio', {'ohne'}, 3),
            f"- {links.get('Sprachstudio', wiki('Sprachstudio'))} · die Seite des Wikis dazu, mit allen Aufgaben", '']

    # 5. Guides und Gäste
    gaeste = collections.defaultdict(set)
    for s in S:
        for n in namen(s['guide']):
            if not KEINE_NAMEN.match(n):
                gaeste[n].add(s['tag'])
    r = sorted(gaeste.items(), key=lambda x: (-len(x[1]), min(x[1]), x[0]))
    allein_da = sum(not s['guide'] or 'ohne' in namen(s['guide']) for s in S)
    aus += ['### Guides und Gäste: wer am häufigsten dabei war',
            f"In {allein_da} von {zahl(len(S))} Streams nennt die Liste keinen Guide. Sonst stehen dort rund {round(len(gaeste), -1)} verschiedene Namen, rund {round(sum(len(t) == 1 for t in gaeste.values()), -1)} davon genau einmal. Gezählt sind Tage, weil die Touren in Teilen in der Liste stehen.",
            '| Name | Tage | Zeitraum |', '|---|---|---|',
            *[f'| {ANMERKUNG.get(n, n)} | {len(t)} | {min(t).year if min(t).year == max(t).year else f"{min(t).year} bis {max(t).year}"} |' for n, t in r if len(t) >= 6], '']

    # 6. Länder und Städte
    L, O = collections.defaultdict(list), collections.Counter()
    for s in S:
        for l in laender(s):
            L[l].append(s)
        for o in orte(s):
            O[o] += 1
    r = sorted(L.items(), key=lambda x: (-len(x[1]), x[1][0]['tag'], x[0]))
    aus += [f'### {len(L)} Länder und über {len(O) // 50 * 50} Orte',
            f"{len(L['Deutschland'])} der {zahl(len(S))} Streams kamen aus Deutschland. Am häufigsten: " + ', '.join(f'{o} ({n})' for o, n in O.most_common(12)) + '. Flüge und Streams von zu Hause zählen nicht mit.',
            '| Land | Streams | zum ersten Mal |', '|---|---|---|',
            *[f"| {l} | {len(x)} | {kurz(x[0]['tag'])}" + (f" {ort_im_land(x[0], l)}" if x[0]['ort'] else '') + ' |' for l, x in r], '']

    # 7. Dauer
    D = sorted((t for t in T if t['dauer']), key=lambda t: -t['dauer'])
    tab = ['| Jahr | Streams mit Angabe | zusammen | in der Mitte |', '|---|---|---|---|']
    for j in range(2021, max(std) + 1):
        m = int(statistics.median(t['dauer'] for t in D if t['tag'].year == j))
        tab.append(f'| {j} | {mit[j]} | {round(std[j] / 60)} Stunden | {m // 60} Std. {m % 60:02d} Min. |')
    gesamt = sum(std.values()) // 60
    aus += ['### Wie lange ein Stream dauert',
            f'Bei {len(D)} Streams steht die Dauer im Wiki, fast alle ab 2021. Zusammen sind das {zahl(gesamt)} Stunden, also {gesamt // 24} Tage rund um die Uhr. „In der Mitte“ heißt: Die eine Hälfte der Streams dauerte länger, die andere kürzer.', *tab,
            *[beleg(t['tag'], wiki(t['seite']), f"{t['dauer'] // 60} Stunden {t['dauer'] % 60} Minuten: „{name(t['seite']).replace(' Tag 1', '')}“" + (', die ganze Tour am Stück live' if t['dauer'] > 48 * 60 else ''))
              for t in D[:3] + [x for x in D[3:] if 'Tag' not in x['seite']][:5]], '']

    # 8. Zuschauer
    Z = sorted((t for t in T if t['max']), key=lambda t: -t['max'])
    best = max(Z, key=lambda t: t['schnitt'])
    tab = ['| Jahr | Streams mit Angabe | Höchstwert in der Mitte | Durchschnitt in der Mitte |', '|---|---|---|---|']
    for j in range(2022, max(t['tag'].year for t in Z) + 1):
        J = [t for t in Z if t['tag'].year == j]
        tab.append(f"| {j} | {len(J)} | {zahl(int(statistics.median(t['max'] for t in J)))} | {zahl(int(statistics.median(t['schnitt'] for t in J)))} |")
    aus += ['### Die meisten Zuschauer auf Twitch',
            f"Zu {len(Z)} Streams ab 2022 nennt das Wiki den Höchstwert und den Durchschnitt. Der höchste Durchschnitt gehört dem Stream „{name(best['seite'])}“ vom {datum(best['tag'])}: {zahl(best['schnitt'])}.", *tab,
            *[beleg(t['tag'], wiki(t['seite']), f"{zahl(t['max'])} (im Schnitt {zahl(t['schnitt'])}): „{name(t['seite'])}“") for t in Z[:15]], '']

    # 9. Adams eigene Zahlen
    def bis(t):
        return [s for s in S if s['tag'] <= datetime.date(*t)]

    de = [s for s in bis((2018, 5, 24)) if s['art'] == 'R' and 'Deutschland' in laender(s)]
    aus += ['### Adams eigene Zahlen, nachgezählt',
            'Adam nennt in den Streams gern Zahlen über seine Sendung. Mit der Streamliste lassen sie sich prüfen, und meistens stimmen sie.',
            beleg(datetime.date(2017, 8, 31), 'https://youtu.be/CwcATwClfWg?t=10170', '„12 von 16 Bundesländern“: Die Liste kommt bis zu diesem Tag auf 13, es fehlen nur Bremen, Sachsen-Anhalt und Schleswig-Holstein'),
            beleg(datetime.date(2018, 2, 8), 'https://youtu.be/9LlhMHVoA3c?t=760', f"„50 oder so“ Städte: Die Liste nennt bis dahin {len({s['ort'] for s in bis((2018, 2, 8)) if s['ort']})} verschiedene Orte"),
            beleg(datetime.date(2018, 5, 24), 'https://youtu.be/i18ttNga9wE?t=12442', f'über 55 Sendungen in Deutschland: Es sind {len(de)} reguläre'),
            beleg(datetime.date(2018, 5, 31), 'https://youtu.be/nHTChGOewT8', f"„über 100“ Livestreams steht im Titel des Videos vom 23.6.2018: Die Liste zählt an dem Tag {len(bis((2018, 6, 23)))}"),
            beleg(datetime.date(2018, 6, 21), 'https://youtu.be/ynEnKRIm_c0?t=0', f'„Folge 66“ aus Wolfsburg: Es ist genau der {sum(d <= datetime.date(2018, 6, 21) for d in lang)}. Donnerstag der Serie'), '']
    return aus


if __name__ == '__main__':
    neu = kapitel()
    print('\n'.join(neu))
    if '--schreiben' in sys.argv:
        z = open(SEITE, encoding='utf-8').read().split('\n')
        if KAPITEL in z:                      # altes Kapitel weg, bis zur nächsten Überschrift gleicher Höhe
            a = z.index(KAPITEL)
            b = next(i for i in range(a + 1, len(z)) if z[i].startswith('## '))
            del z[a:b]
        i = z.index(DAVOR)
        z[i:i] = neu
        open(SEITE, 'w', encoding='utf-8').write('\n'.join(z))
        print('geschrieben')
