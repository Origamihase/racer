import re,json,glob,os
Y='/mnt/project-files/wissensarchiv/youtube'
idx=json.load(open(Y+'/videos.json'))
ZEIT=r'\d+(?::\d\d){1,2}(?:\s*(?:[–-]|bis)\s*\d+(?::\d\d){1,2})?'
KOPF=re.compile(r'^(\[kein Gag[^\]]*\]\s*)?(?:ca\.\s*)?('+ZEIT+r')((?:\s*[/,]\s*(?:'+ZEIT+r'|Beschreibung))*)\s*(?:Uhr|ff\.?)?\s*(\[kein Gag[^\]]*\]\s*)?[–—:-]\s*')
def zeit(rest):   # „4:17 – …“ → ('4:17', '…'); eine Markierung „[kein Gag]“ vor dem Strich wandert ans Ende, weitere Zeiten bleiben als „(auch 29:13)“ stehen
    m=KOPF.match(rest)
    if not m: return '',rest
    auch=re.sub(r'\s*/\s*',', ',(m[3] or '').strip(' /,')); marke=(m[1] or m[4] or '').strip()
    return re.match(r'\d+(?::\d\d){1,2}',m[2])[0],rest[m.end():]+(f' (auch {auch})' if auch else '')+(' '+marke if marke else '')
KEIN=re.compile(r'\[[^\]]*\bkein Gag\b[^\]]*\]')   # auch „[Marke, kein Gag]“ und „[Politik – kein Gag]“
entries=[];vid=None;videos={}
for f in sorted(glob.glob(Y+'/befunde/paket-*.md'),key=lambda x:int(re.search(r'paket-(\d+)',x)[1])):
    for line in open(f):
        m=re.match(r'^## (.*)\(([\w-]{11}),',line)
        if m:
            vid=m.group(2); videos.setdefault(vid,{'kurz':''}); continue
        if vid and line.startswith('Kurzinhalt:'): videos[vid]['kurz']=line[11:].strip(); continue
        m=re.match(r'^- \[([^\]]+)\](?:/\[([^\]]+)\])?\s*(.*)',line)   # auch „[Tesla]/[Gag] 0:00 – …“
        if m and vid:
            tag=(m[2] if m[2] and m[1]=='Tesla' else m[1]).strip(); rest=re.sub(r'^[–—-]\s+','',m[3].strip())
            t,txt=zeit(rest)
            entries.append({'tag':tag,'id':vid,'t':t,'text':txt,'kein_gag':bool(KEIN.search(rest))})
json.dump({'videos':{k:{**idx.get(k,{}),**v} for k,v in videos.items()},'eintraege':entries},open(Y+'/eintraege.json','w'),ensure_ascii=False)
from collections import Counter
print(len(videos),'Videos',len(entries),'Einträge',Counter(e['tag'] for e in entries).most_common(12))
