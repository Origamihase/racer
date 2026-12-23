# Macht im Archiv sichtbar, was im Wiki nur als Datenzeile steht: Schreibt befunde/paket-09.md.
# 1. Jeder Stream der Streamliste, der noch keinen Eintrag hat, bekommt einen: aus „Episodenliste“ (Tag, Ort, Guide, Kamera,
#    Sprachstudio) und aus {{Streamdaten}} auf der Seite des Streams (Uhrzeit, Dauer, Zuschauer).
# 2. Personen- und Ortsseiten, zu denen die gelesenen Pakete 01 bis 08 nur einen Kurzinhalt haben (die Seite führt eine
#    Überschrift ohne Einträge nicht auf), bekommen diesen Kurzinhalt als Eintrag.
# Aufruf: python3 -I streamdaten.py [--schreiben]          (ohne Schalter: nur Zählung und Beispiele)
#   ROH=…   Ordner mit den Wiki-Seiten (wie bei streamzahlen.py)
# Wieder starten, wenn ein neuer Export des Wikis da ist. Danach youtube/site2.py.
import collections, glob, os, re, sys, urllib.parse

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import streamzahlen as sz                                    # liest die Streamliste

ZIEL = HIER + '/befunde/paket-09.md'
TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
LISTE = 'https://skylinetv.live/wiki/index.php?title=Episodenliste'
# Themen, aus denen kein Gag wird: Drogen, Erotik, Krankheit, Tod, Alkohol
HEIKEL = re.compile(r'(?i)cannabis|kiffen|hanfparade|420|erotik|venus|fetisch|bdsm|fsk 18|ü18|krankheit|corona|saufen|auschwitz|oświęcim|gedenk')
NAMEN = {'Elton': 'Elten (im Wiki „Elton“)', 'Dennis (Kamera)': 'Dennis'}
# was sonst noch auf den Seiten steht (von Hand gelesen, 23.12.2026)
DAZU = {
    '28.08.2017 Krakau': ['[Fakt] Kleiner Bonus-Stream aus Krakau. Die Aufzeichnung steht nicht in der Mediathek (Stand Mai 2022), nur auf YouTube.'],
    '08.08.2017 Kassel-Wilhelmshöhe': ['[Fakt] Der erste Feedback-Stream.'],
    '09.11.2019 Frankfurt am Main': ['[Mechanik] Ein Stream nur zum Testen: Adam geht mit der Technik durch Frankfurt.'],
    '09.07.2020 Brüssel': ['[Fakt] Der erste Stream aus Belgien.'],
    '05.03.2021 Unboxing: Vegane Kleinigkeiten': ['[Fakt] Nur für VIPs: Adam packt mit Jana vegane Kleinigkeiten aus.'],
    '06.05.2021 Wir schauen neue MixClips': ['[Fakt] Die Aufzeichnung hat es nie in die Mediathek geschafft (Stand Januar 2023).'],
    '09.05.2021 Hund muss raus, auch bei Hitze': ['[Person] Adam und Jana gehen mit Hund Tyron Gassi.'],
    '04.07.2021 Mittelaltermarkt Gersfeld': ['[Ort] Mittelaltermarkt in Gersfeld'],
    '08.07.2021 Bei Regen am Hennesee': ['[Ort] Am Hennesee, bei Regen'],
    '04.12.2021 ComicCon': ['[Fakt] Auch 2023 streamte Adam von der ComicCon in Dortmund.'],
    '06.09.2022 Madeira-Planung': ['[Fakt] Die Aufzeichnung hat es nie in die Mediathek geschafft (Stand Dezember 2022).'],
}


def norm(t):
    return re.sub(r'[^0-9a-zäöüß]+', ' ', t.lower()).strip()


def woerter(t):
    return {w for w in norm(t).split() if not w.isdigit() and len(w) > 3}


def bloecke():
    """Alle Abschnitte der von Hand gelesenen Pakete: Titel und die Zeilen darunter."""
    for datei in sorted(glob.glob(HIER + '/befunde/paket-0[1-8].md')):
        for block in re.split(r'\n(?=## )', open(datei, encoding='utf-8').read())[1:]:
            zeilen = block.split('\n')
            yield zeilen[0][3:].strip(), [z for z in zeilen[1:] if z.strip()]


def gelesen():
    """Was schon Einträge hat (genaue Titel, je Tag die Titel) und was in den Paketen nur als Kurzinhalt steht."""
    genau, tage, kurz = set(), collections.defaultdict(list), {}
    for titel, zeilen in bloecke():
        if any(z.startswith('- [') for z in zeilen):
            genau.add(norm(titel))
            tag = re.match(r'\d\d\.\d\d\.\d{4}', titel)
            if tag:
                tage[tag[0]].append(titel)
                for teil in titel[10:].split(' / '):
                    genau.add(norm(tag[0] + ' ' + teil))
        else:
            text = ' '.join(re.sub(r'^Wiki-Seiten?: .*?(?:\)\s*–\s*|$)|^Kurzinhalt:\s*', '', z) for z in zeilen)
            kurz[titel] = re.sub(r'^Stub:\s*', '', text.strip())
    return genau, tage, kurz


def seiten():
    alle = {}
    for datei in glob.glob(sz.ROH + '/[0-3][0-9].[01][0-9].20*.md'):
        text = open(datei, encoding='utf-8').read()
        titel = re.search(r'^# (.*)$', text, re.M)[1]
        alle[norm(titel)] = (titel, os.path.basename(datei), text)
    return alle


def kasten(text):
    k = re.search(r'\{\{Streamdaten\n(.*?)\n\}\}', text, re.S)
    z = [sz.ohne_link(x[1:]) for x in k[1].split('\n')] if k else []
    return z + [''] * (15 - len(z))


def tausend(n):
    return f'{int(n):,}'.replace(',', '.')


def wo(s):
    ort = re.sub(r'\s*->\s*', ' → ', s['ort']).replace(';', ',').replace('Dortmund Köln', 'Dortmund, Köln').strip()
    ort = re.sub(r'\s*,\s*', ', ', re.sub(r'\[https?:\S+[^\]]*\]', '', ort)).strip(' ,')
    land = sz.LAND.get(s['land'], s['land'].replace(';', ','))
    if not ort or 'http' in land or land in ('', 'Deutschland') or land in ort:
        return ort
    return f'{ort} ({land})'


def leute(s):
    """„Guide: X. Kamera: Y. Sprachstudio: Z.“ Leere Angaben bleiben weg."""
    aus = []
    for feld, wort in (('guide', 'Guide oder Gast'), ('kamera', 'Kamera'), ('studio', 'Sprachstudio')):
        n = [x for x in re.split(r'\s*[,;\n]\s*', s[feld]) if x and not sz.KEINE_NAMEN.match(x)]
        n = [NAMEN.get(x, sz.GLEICH.get(x, x)) for x in n]
        if n:
            aus.append(f'{wort}: {", ".join(dict.fromkeys(n))}')
    return aus


def zeiten(z):
    """Beginn, Ende, Dauer und Zuschauer eines Datenkastens; None, wenn dort keine Uhrzeit steht."""
    return (z[7], z[8], z[9], z[13]) if z[7] and z[8] else None


def und(n):
    return ' und '.join(x for x in (', '.join(n[:-1]), n[-1]) if x)


def eintrag(s, seite, stub, gleiche):
    datum = f'{s["tag"]:%d.%m.%Y}'
    titel, datei, text = seite if seite and seite[0].startswith(datum) else (None, None, '')
    z = kasten(text)
    name = re.sub(r"''+|<[^>]*>", '', s['name']).strip()
    name = name[11:].strip() if name.startswith(datum) else name
    if name.count('(') > name.count(')'):
        name += ')'
    haelfte = len(name) // 2
    if len(name) > 20 and name[:haelfte] == name[haelfte:]:       # Titel doppelt eingetippt
        name = name[:haelfte]
    kein = ' [kein Gag]' if HEIKEL.search(name) else ''
    ort = wo(s)
    nummer = f'Stream Nr. {s["nr"].lstrip("0").replace("_", "")}' if s['nr'] else 'Stream ohne Nummer'
    kopf = titel or f'{datum} {name}'
    aus = [f'## {kopf}', f'Wiki-Seite: {titel} (Datei wiki/roh/{datei})' if titel else 'Quelle: ' + LISTE]
    woher = 'Im Wiki stehen nur die Daten dieses Streams.' if titel else 'Eine eigene Wiki-Seite hat der Stream nicht, er steht nur in der Streamliste.'
    aus.append(f'Kurzinhalt: {nummer}, {name}{" (" + ort + ")" if ort and ort not in name and "(" not in ort else ""}. {woher}'.replace('..', '.'))
    bei = f', {ort}' if ort else ''
    if ort == name or ort.startswith(name + ' ('):              # „Krakau“ (Polen) statt „Krakau“, Krakau (Polen)
        bei = ort[len(name):]
    satz = f'- [Fakt] {nummer}, „{name}“{bei}: {TAGE[s["tag"].weekday()]}, {s["tag"].day}.{s["tag"].month}.{s["tag"].year}'
    von, bis = z[7].replace(' Uhr', ''), z[8].replace(' Uhr', '')
    if von and bis:
        satz += f', {von} bis {bis} Uhr'
    dauer = re.search(r'(\d+) Std\. (\d+) Min', z[9])
    if dauer and int(dauer[1]) >= 24:
        satz += ' am nächsten Tag'
    if dauer and int(dauer[1]) * 60 + int(dauer[2]):
        std, mi = int(dauer[1]), int(dauer[2])
        satz += ' (' + ' '.join(x for x in (f'{std} Stunde{"n" if std != 1 else ""}' if std else '', f'{mi} Minute{"n" if mi != 1 else ""}' if mi else '') if x) + ')'
    if z[13].isdigit() and int(z[13]):
        satz += f'. Auf Twitch in der Spitze {tausend(z[13])} Zuschauer' + (f', im Schnitt {tausend(z[14])}' if z[14].isdigit() and int(z[14]) else '')
    auch = [n for n in gleiche.get(zeiten(z), []) if n != s['nr']]
    if auch:
        satz += f'. Dieselben Zeiten und Zahlen stehen im Wiki auch bei Nr. {und([n.lstrip("0").replace("_", "") for n in auch])}'
    aus.append(satz + kein)
    p = leute(s)
    if p and p not in (['Kamera: Adam selbst'], ['Kamera: fest montiert']):
        aus.append('- [Person] ' + '; '.join(p) + kein)
    aus += ['- ' + x for x in DAZU.get(kopf, [])]
    idee = re.search(r'\[Idee\] (.*)$', stub or '')
    if idee:
        aus.append('- [Idee] ' + idee[1])
    return kopf, aus


def person_oder_ort(titel, text):
    """Eintrag aus dem Kurzinhalt einer Personen- oder Ortsseite; leere und fremde Seiten geben nichts her."""
    if re.search(r'(?i)^(leere?\b|spam|weiterleitung|seite enthält|fast leer)|übersprungen|kein Inhalt|platzhalter|\b0 Livestreams', text) or not text:
        return None
    if re.match(r'\d\d\.\d\d\.', titel) or titel.startswith(('Sandbox', 'SkylineTV:', 'Vorlage', 'Datei:', 'Kategorie:')):
        return None
    if text.startswith(('Länderseite', 'Begriffsklärung')):
        return None
    text = re.sub(r'#0*(\d+)_?([a-z]?)\s+(\d\d\.\d\d\.\d{4})', r'\3 (Nr. \1\2)', text)
    text = re.sub(r'[;,] Typ V\b', '', re.sub(r'\bTyp B\b', 'Bonus', text))
    art = 'Fakt'
    if re.match(r'(?i)(guide|kamera|sprachstudio|gast\b|gäste|personenseite|moderator|\d+ episoden?\b)', text):
        art = 'Person'
    elif re.match(r'(?i)(\d+ streams?\b|ortsseite|gleicher stream)', text):
        art = 'Ort'
    kopf = f'{titel}: ' if art != 'Fakt' else ''
    return f'## {titel}\nWiki-Seite: {titel}\nKurzinhalt: {text}\n- [{art}] {kopf}{text}'


def main():
    genau, tage, kurz = gelesen()
    alle = seiten()
    streams, gesehen = [], set()
    gleiche = collections.defaultdict(list)                  # Seiten mit genau denselben Zeiten und Zuschauerzahlen
    for s in sz.liste():
        seite = alle.get(norm(urllib.parse.unquote(s['seite'])))
        if seite and zeiten(kasten(seite[2])):
            gleiche[zeiten(kasten(seite[2]))].append(s['nr'])
    for s in sz.liste():
        ziel = urllib.parse.unquote(s['seite'])
        datum = f'{s["tag"]:%d.%m.%Y}'
        if norm(ziel) in genau:
            continue
        # mehrere Teile einer Tour stehen in den gelesenen Paketen unter einer gemeinsamen Überschrift
        w = woerter(s['name'])
        if any(w and len(w & woerter(t)) / len(w) >= .6 for t in tage.get(datum, [])):
            continue
        kopf, zeilen = eintrag(s, alle.get(norm(ziel)) if ziel else None, kurz.get(ziel), gleiche)
        if norm(kopf) in gesehen:                            # zwei Zeilen der Liste mit demselben Namen am selben Tag
            kopf += f' (Nr. {s["nr"].lstrip("0")})'
            zeilen[0] = '## ' + kopf
        gesehen.add(norm(kopf))
        streams.append('\n'.join(zeilen))
    andere = [e for e in (person_oder_ort(t, x) for t, x in kurz.items()) if e]
    text = ('# Wiki-Befunde, Paket 9: Streams, Personen und Orte, zu denen das Wiki nur Daten hat\n\n'
            'Geschrieben von wiki/streamdaten.py aus der Streamliste, den Datentabellen des Wikis (Export 15.11.2026) und den Kurzinhalten der Pakete 1 bis 8, nicht von Hand ändern.\n\n'
            + '\n\n'.join(streams + andere) + '\n')
    print(len(streams), 'Streams (', text.count(LISTE), 'davon nur in der Liste ),', len(andere), 'Personen und Orte,', text.count('\n- '), 'Einträge')
    fehlt = [k for k in DAZU if f'## {k}\n' not in text]
    if fehlt:
        print('Zusatz ohne Stream:', fehlt)
    if '--schreiben' in sys.argv:
        open(ZIEL, 'w', encoding='utf-8').write(text)
        print('geschrieben:', ZIEL)
    else:
        print('\n\n'.join(streams[::max(1, len(streams) // 30)] + andere[::max(1, len(andere) // 30)]))


if __name__ == '__main__':
    main()
