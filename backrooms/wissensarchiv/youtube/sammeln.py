import re,json,glob,os
Y='/mnt/project-files/wissensarchiv/youtube'
idx=json.load(open(Y+'/videos.json'))
entries=[];vid=None;videos={}
for f in sorted(glob.glob(Y+'/befunde/paket-*.md')):
    for line in open(f):
        m=re.match(r'^## (.*)\(([\w-]{11}),',line)
        if m:
            vid=m.group(2); videos[vid]={'kurz':''}; continue
        if vid and line.startswith('Kurzinhalt:'): videos[vid]['kurz']=line[11:].strip(); continue
        m=re.match(r'^- \[([^\]]+)\]\s*(.*)',line)
        if m and vid:
            tag=m.group(1).strip(); rest=m.group(2).strip()
            ts=re.match(r'^(?:ca\.\s*)?(\d+(?::\d\d){1,2})(?:\s*(?:[–-]|bis)\s*\d+(?::\d\d){1,2})?\s*(?:Uhr)?\s*[–—:-]\s*',rest)
            t=ts.group(1) if ts else ''
            txt=rest[ts.end():] if ts else rest
            entries.append({'tag':tag,'id':vid,'t':t,'text':txt,'kein_gag':'[kein Gag]' in rest})
json.dump({'videos':{k:{**idx.get(k,{}),**v} for k,v in videos.items()},'eintraege':entries},open(Y+'/eintraege.json','w'),ensure_ascii=False)
from collections import Counter
print(len(videos),'Videos',len(entries),'Einträge',Counter(e['tag'] for e in entries).most_common(12))
