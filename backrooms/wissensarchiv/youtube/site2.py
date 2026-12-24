# Baut archiv.json für die Archivseite aus allen Quellen: YouTube, Wiki, Presse, Podcast, Nachrufe, Twitch, BrunnenTV-Kanal, Adams Zweitkanal
import json,re,glob,os,time,urllib.parse
from collections import Counter,defaultdict
A='/mnt/project-files/wissensarchiv'
OUT=os.environ.get('OUT','/tmp/claude-0/stv/site/archiv.json')
tags=['Gag','Fakt','Mechanik','Ort','Person','Brunnen','Idee']
def tagof(t):
    for x in tags:
        if t.lower().startswith(x.lower()): return x
    return 'Fakt' if t not in ('Begrüßung','Verabschiedung') else 'Gag'
def de2iso(s):
    m=re.search(r'(\d{1,2})\.(\d{1,2})\.(\d{4})',s or '')
    if m: return '%s-%02d-%02d'%(m.group(3),int(m.group(2)),int(m.group(1)))
    m=re.search(r'\b(19|20)(\d\d)\b',s or '')
    return m.group(0) if m else ''
KEIN=re.compile(r'\s*\[([^\]]*?)[\s,;:–-]*\bkein Gag\b([^\]]*)\]')
def kg(s):   # Die Markierung steht auf der Seite als eigenes Schild. Ein genannter Grund oder eine Einschränkung bleibt stehen: „[Marke, kein Gag]“ → „(Marke)“, „[kein Gag über Dritte]“ → „(kein Gag über Dritte)“. Mitten im Text bleibt „kein Gag“ dabei, damit man sieht, welcher Satz gemeint ist
    aus='';i=0
    for m in KEIN.finditer(s):
        aus+=s[i:m.start()]; i=m.end(); rest=s[i:]
        vor=m[1].strip(); nach=m[2].strip(); grund=re.match(r'[–:,-]\s*(.*)',nach)
        mitten=re.search(r'\w',aus) and re.search(r'\w',re.sub(r'\((?:auch [^()]*|Whisper)\)','',rest))
        if grund: teile=[vor,'kein Gag' if mitten or vor=='eher' else '',grund[1].strip()]
        elif nach: teile=[vor,'kein Gag '+nach]
        else: teile=[vor,'kein Gag' if mitten else '']
        t=', '.join(x for x in teile if x).replace('eher, kein Gag','eher kein Gag')
        if aus.count('(')>aus.count(')'):   # in einer Klammer: ohne eigene Klammern
            a=aus.rstrip(); t=t or 'kein Gag'
            naht='' if a.endswith('(') else ' ' if re.search(r'[:,;–-]$',a) else ', '
            f=re.match(r'\s*[,:;–-]?\s*(?=\w)',rest)
            aus=a+naht+t
            if f and not re.match(r'\s*[;)]',rest) and not re.match(r'\s*(als|für)\b',rest): aus+=', '; i+=f.end()
        elif t: aus+=(' ' if aus and not aus.endswith(' ') else '')+f'({t})'
    aus+=s[i:]
    aus=re.sub(r'\(kein Gag\) \((?!auch|Whisper|\d)([^()]*)\)',r'(kein Gag: \1)',aus)
    return re.sub(r'\s{2,}',' ',aus).strip()
ZEIT=r'\d+(?::\d\d){1,2}(?:\s*(?:[–-]|bis)\s*\d+(?::\d\d){1,2})?'
KOPF=re.compile(r'^(\[kein Gag[^\]]*\]\s*)?(?:ca\.\s*)?('+ZEIT+r')((?:\s*[/,]\s*(?:'+ZEIT+r'|Beschreibung))*)\s*(?:Uhr|ff\.?)?\s*(\[kein Gag[^\]]*\]\s*)?[–—:-]\s*')
def zeit(rest):   # „4:17 – …“ → ('4:17', '…'); eine Markierung „[kein Gag]“ vor dem Strich wandert ans Ende, weitere Zeiten bleiben als „(auch 29:13)“ stehen
    m=KOPF.match(rest)
    if not m: return '',rest
    auch=re.sub(r'\s*/\s*',', ',(m[3] or '').strip(' /,')); marke=(m[1] or m[4] or '').strip()
    return re.match(r'\d+(?::\d\d){1,2}',m[2])[0],rest[m.end():]+(f' (auch {auch})' if auch else '')+(' '+marke if marke else '')
V={};E=[]
d=json.load(open(A+'/youtube/eintraege.json'))
for k,v in d['videos'].items():
    V[k]=[v.get('titel') or '',v.get('datum') or '',v.get('art') or '',v.get('kurz') or '','https://youtu.be/'+k,v.get('stream') or '']   # 1: Tag des Hochladens, 5: Tag des Streams (auch „2023-08-25/27“)
    if v.get('stream_teile') or v.get('ort'): V[k].append([t[:2] for t in v.get('stream_teile') or []] or 0)   # 6: ab Sekunde → Tag, für Videos über mehrere Tage
    if v.get('ort'): V[k].append(v['ort'])   # 7: Ort aus der Streamliste des Wikis (whisper/orte_videos.py)
for e in d['eintraege']:
    E.append([tags.index(tagof(e['tag'])),e['id'],e['t'],kg(e['text']),1 if e['kein_gag'] else 0])
def parse_md(files,art,keyf,urlf,datef):
    n=0;cur=None
    for f in files:
        for line in open(f):
            line=line.rstrip('\n')
            if line.startswith('## '):
                title=line[3:].strip()
                if art=='twitch' and not re.search(r'\((?:tw|twc)-|youtube-fremd',title): cur=None; continue
                a=art
                if art=='twitch' and 'youtube-fremd' in title: a='nachruf'
                cur=keyf(title,n); n+=1
                V[cur]=[title,datef(title),a,'',urlf(title)]; continue
            if not cur: continue
            if line.startswith('Kurzinhalt:'): V[cur][3]=line[11:].strip(); continue
            if art=='twitch' and line.startswith('Stream: '):   # Tag, Titel und Ort des Streams, aus dem der Clip stammt
                tag,_,ort=[x.strip() for x in line[8:].split('|')]; V[cur]+=['']*(8-len(V[cur])); V[cur][5]=tag; V[cur][6]=0; V[cur][7]=ort; continue
            if art=='twitch' and line.startswith('Video: '):   # dieselbe Stelle in einem YouTube-Video: [Video, Sekunde]
                m=re.search(r'youtu\.be/([\w-]{11})\?t=(\d+)',line)
                if m: V[cur]+=['']*(8-len(V[cur])); V[cur][6]=0; V[cur].append([m[1],int(m[2])])
                continue
            if line.startswith(('Quelle:','Link:')):
                u=re.search(r'https?://\S+',line); V[cur][4]=u.group(0).rstrip(').,') if u else line.split(':',1)[1].strip(); continue
            m=re.match(r'^- \[([^\]]+)\]\s*(.*)',line)
            if m:
                rest=m.group(2).strip(); t=''
                if art in ('podcast','nachruf','twitch','brunnentv'):
                    t,rest=zeit(rest)
                E.append([tags.index(tagof(m.group(1).strip())),cur,t,kg(rest),1 if KEIN.search(rest) or 'kein Gag' in m.group(1) else 0])
wikiurl=lambda t:'https://skylinetv.live/wiki/index.php?title='+urllib.parse.quote(t.replace(' ','_'))
parse_md(sorted(glob.glob(A+'/wiki/befunde/paket-*.md')),'wiki',lambda t,n:'w:'+t,wikiurl,lambda t:de2iso(t[:10]) if re.match(r'\d\d\.\d\d\.\d{4}',t) else '')
# Ort der Wiki-Seiten zu einzelnen Streams, aus der Streamliste (whisper/episoden.json): Tag und Titel müssen zusammenpassen
EP=defaultdict(list)
for e in json.load(open(A+'/whisper/episoden.json')): EP[e['datum']].append(e)
wort=lambda s:set(re.findall(r'\w+',s.lower()))
LAND={'Vereinigte Staaten':'USA','Vereinigte Staaten von Amerika':'USA','Vereinigtes Königreich':'Großbritannien'}
TITEL=Counter(e['titel'] for es in EP.values() for e in es)
for k,v in V.items():
    if v[2]!='wiki' or not v[1]: continue
    titel=v[0][11:]
    if TITEL[titel]==1: es=[e for es in EP.values() for e in es if e['titel']==titel]   # genau dieser Titel, auch bei einem Tippfehler im Datum der Seite
    elif v[1] in EP: es=EP[v[1]]
    else: continue
    beste=max(es,key=lambda e:len(wort(e['titel'])&wort(titel))/max(1,len(wort(e['titel'])|wort(titel))))
    if len(es)>1 and not wort(beste['titel'])&wort(titel): continue
    o=re.sub(r'\s*->\s*',' → ',beste['ort']).strip().replace(';',','); l=LAND.get(beste['land'],beste['land'].replace(';',','))
    if not o: continue
    v+=['']*(8-len(v)); v[6]=0; v[7]=o if l in ('','Deutschland') or l in o or 'http' in l else f'{o} ({l})' if ',' in l else f'{o}, {l}'
def pdate(t):
    m=re.search(r'\(([^()]*)\)\s*$',t); return de2iso(m.group(1)) if m else ''
parse_md([A+'/presse/befunde.md'],'presse',lambda t,n:'p:%d'%n,lambda t:'',pdate)
if os.path.exists(A+'/podcast/befunde.md'):
    parse_md([A+'/podcast/befunde.md'],'podcast',lambda t,n:'c:%d'%n,lambda t:'',pdate)
nf=[os.environ.get('NACHRUF_BEFUNDE',A+'/nachrufe/befunde.md')]+([] if os.environ.get('OHNE_NACHRUF_PAKETE') else sorted(glob.glob(A+'/nachrufe/paket-*.md')))
parse_md([f for f in nf if os.path.exists(f)],'nachruf',lambda t,n:'n:%d'%n,lambda t:'',lambda t:de2iso(t) if re.search(r'\d\d\.\d\d\.\d{4}',t) else '2026-10')
def tdate(t):
    m=re.search(r', (\d{4}-\d\d-\d\d),',t); return m.group(1) if m else ''
parse_md(sorted(glob.glob(A+'/twitch/befunde/paket-*.md')),'twitch',lambda t,n:'t:%d'%n,lambda t:'',tdate)
parse_md(sorted(glob.glob(A+'/brunnentv/befunde*.md')),'brunnentv',lambda t,n:'b:%d'%n,lambda t:'',tdate)
# Andere YouTube-Kanäle: Adams Zweitkanal („zweit“) und Auftritte bei anderen („gast“). Schlüssel ist die Video-ID.
# Überschrift: „## Titel (ID, Kanal, hochgeladen JJJJ-MM-TT, [Stream JJJJ-MM-TT,] [Ort,] Dauer)“
GAST=re.compile(r'## (.*) \(([\w-]{11}), (.+?), hochgeladen (\d{4}-\d\d-\d\d)(?:, Stream (\d{4}-\d\d-\d\d))?(?:, (.+))?, [\d:]+\)$')
for f in sorted(glob.glob(A+'/gast/befunde/paket-*.md')):
    for line in open(f):
        line=line.rstrip('\n')
        if line.startswith('## '):
            m=GAST.match(line)
            if not m: raise SystemExit('Überschrift passt nicht: '+line)
            titel,cur,kanal,hoch,stream,ort=m.groups(); eigen=kanal in ('Adams Zweitkanal','SkylineTV LIVE Kanal 2')
            V[cur]=[titel if eigen else kanal+': '+titel,hoch,'zweit' if eigen else 'gast','','https://youtu.be/'+cur,stream or '',0,ort or '']
        elif line.startswith('Kurzinhalt:'): V[cur][3]=line[11:].strip()
        elif m:=re.match(r'- \[([^\]]+)\]\s*(.*)',line):
            t,rest=zeit(m[2].strip()); rest=re.sub(r'^– ','',rest)
            E.append([tags.index(tagof(m[1].strip())),cur,t,kg(rest),1 if KEIN.search(rest) else 0])
# leere Quellen (z. B. Spam-Überschriften ohne Einträge) entfernen
used={e[1] for e in E}; V={k:v for k,v in V.items() if k in used or v[2] in ('video','live','short')}
# Verweise der Clips auf fremd hochgeladene Videos: die stehen unter ihrem eigenen Schlüssel (t:187), nicht unter der Video-ID
fremd={m[1]:k for k,v in V.items() if (m:=re.search(r'youtu\.be/([\w-]{11})',v[4]))}
quer=[(k,v) for k,v in V.items() if len(v)>8]
for k,v in quer: v[8][0]=v[8][0] if v[8][0] in V else fremd.get(v[8][0],v[8][0])
leer=[(k,v[8][0]) for k,v in quer if v[8][0] not in V]
print(len(quer),'Querverweise der Clips,',len(leer),'ohne Ziel',leer)
# Verzeichnis der Orte für die Auswahl auf der Seite: Name → Quellen. „Laufbandrad-Tour von Amsterdam nach Hamburg (…)“ → Amsterdam, Hamburg
LAENDER={'USA','Großbritannien','Vereinigtes Königreich'}|{LAND.get(x,x) for es in EP.values() for e in es if 'http' not in e['land'] for x in re.split(r'\s*;\s*',e['land'])}-{'Köln','Monaco','Vatikanstadt'}
# andere Schreibweisen desselben Ortes; '' heißt: kein Ort
ORTNAME={'Frankfurt':'Frankfurt am Main','Freiburg':'Freiburg im Breisgau','Oświęcim':'Auschwitz','Branham':'Brenham','Bei Arnhem':'Arnhem','Bad Godesberg':'Bonn','Düne':'Helgoland',
 'Verwaltungsgemeinschaft Bad Mergentheim':'Bad Mergentheim','VVG der Stadt Riedlingen':'Riedlingen','Rovaniemen seutukunta':'Rovaniemi','Comunità montana della Valtellina di Sondrio':'Valtellina',
 'verschiedene':'','im Flugzeug in die USA':'','Fahrt zum Beduinencamp':'','weitere':'','unterwegs':''}
def orte(o):
    o=re.sub(r'\((?!Oder\))[^()]*\)','',o).replace('Laufbandrad-Tour von ','').replace('Dortmund Köln','Dortmund, Köln')
    if ':' in o: o=o.split(':',1)[1]
    t=[x.strip().split(' - ')[0] for x in re.split(r'\s*(?:,|→|/| und | nach )\s*',o)]
    t=[x for x in (ORTNAME.get(x,x) for x in t if x and not x.startswith('Flug ')) if x]
    return list(dict.fromkeys([x for x in t if x not in LAENDER] or t))
ORTE=defaultdict(list)
for k,v in V.items():
    for o in orte(v[7]) if len(v)>7 and v[7] else []: ORTE[o].append(k)
liste={o for es in EP.values() for e in es if 'http' not in e['land'] for o in orte(e['ort'].replace('->',',').replace(';',','))}
for k,v in V.items():   # Seiten des Wikis über einen Ort selbst
    if v[2]=='wiki' and not v[1]:
        for o in orte(v[0]) if not re.search(r'[,/:]',v[0]) else []:
            if o in liste: ORTE[o].append(k)
json.dump({'stand':time.strftime('%d.%m.%Y'),'tags':tags,'orte':ORTE,'v':V,'e':E},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print(len(ORTE),'Orte')
print(len(E),'Einträge',Counter(V[e[1]][2] for e in E if e[1] in V),os.path.getsize(OUT))
