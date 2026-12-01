# Baut archiv.json für die Archivseite aus allen Quellen: YouTube, Wiki, Presse, Podcast
import json,re,glob,os,urllib.parse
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
V={};E=[]
d=json.load(open(A+'/youtube/eintraege.json'))
for k,v in d['videos'].items():
    V[k]=[v.get('titel') or '',v.get('datum') or '',v.get('art') or '',v.get('kurz') or '','https://youtu.be/'+k]
for e in d['eintraege']:
    E.append([tags.index(tagof(e['tag'])),e['id'],e['t'],e['text'],1 if e['kein_gag'] else 0])
def parse_md(files,art,keyf,urlf,datef):
    n=0;cur=None
    for f in files:
        for line in open(f):
            line=line.rstrip('\n')
            if line.startswith('## '):
                title=line[3:].strip(); cur=keyf(title,n); n+=1
                V[cur]=[title,datef(title),art,'',urlf(title)]; continue
            if not cur: continue
            if line.startswith('Kurzinhalt:'): V[cur][3]=line[11:].strip(); continue
            if line.startswith('Quelle:'): V[cur][4]=line[7:].strip(); continue
            m=re.match(r'^- \[([^\]]+)\]\s*(.*)',line)
            if m:
                rest=m.group(2).strip(); t=''
                if art in ('podcast','nachruf'):
                    ts=re.match(r'^(?:ca\.\s*)?(\d+(?::\d\d){1,2})(?:\s*(?:[–-]|bis)\s*\d+(?::\d\d){1,2})?\s*[–—:-]\s*',rest)
                    if ts: t=ts.group(1); rest=rest[ts.end():]
                E.append([tags.index(tagof(m.group(1).strip())),cur,t,rest.replace('[kein Gag]','').strip(),1 if '[kein Gag]' in rest or 'kein Gag' in m.group(1) else 0])
wikiurl=lambda t:'https://skylinetv.live/wiki/index.php?title='+urllib.parse.quote(t.replace(' ','_'))
parse_md(sorted(glob.glob(A+'/wiki/befunde/paket-*.md')),'wiki',lambda t,n:'w:'+t,wikiurl,lambda t:de2iso(t[:10]) if re.match(r'\d\d\.\d\d\.\d{4}',t) else '')
def pdate(t):
    m=re.search(r'\(([^()]*)\)\s*$',t); return de2iso(m.group(1)) if m else ''
parse_md([A+'/presse/befunde.md'],'presse',lambda t,n:'p:%d'%n,lambda t:'',pdate)
if os.path.exists(A+'/podcast/befunde.md'):
    parse_md([A+'/podcast/befunde.md'],'podcast',lambda t,n:'c:%d'%n,lambda t:'',pdate)
if os.path.exists(A+'/nachrufe/befunde.md'):
    parse_md([A+'/nachrufe/befunde.md'],'nachruf',lambda t,n:'n:%d'%n,lambda t:'',lambda t:'2026-10')
# leere Quellen (z. B. Spam-Überschriften ohne Einträge) entfernen
used={e[1] for e in E}; V={k:v for k,v in V.items() if k in used or v[2] in ('video','live','short')}
json.dump({'tags':tags,'v':V,'e':E},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
from collections import Counter
print(len(E),'Einträge',Counter(V[e[1]][2] for e in E if e[1] in V),os.path.getsize(OUT))
