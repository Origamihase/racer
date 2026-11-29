import json
Y='/mnt/project-files/wissensarchiv/youtube'
d=json.load(open(Y+'/eintraege.json'))
tags=['Gag','Fakt','Mechanik','Ort','Person','Brunnen','Idee']
def tagof(t):
    for x in tags:
        if t.lower().startswith(x.lower()): return x
    return 'Fakt' if t not in ('Begrüßung','Verabschiedung') else 'Gag'
V={}
for k,v in d['videos'].items():
    V[k]=[v.get('titel') or '',v.get('datum') or '',v.get('art') or '',v.get('kurz') or '']
E=[[tags.index(tagof(e['tag'])),e['id'],e['t'],e['text'],1 if e['kein_gag'] else 0] for e in d['eintraege']]
json.dump({'tags':tags,'v':V,'e':E},open('/tmp/claude-0/stv/site/archiv.json','w'),ensure_ascii=False,separators=(',',':'))
import os;print(len(E),os.path.getsize('/tmp/claude-0/stv/site/archiv.json'))
