import json
d='/mnt/project-files/wissensarchiv/wiki/'
idx=json.load(open(d+'seiten.json'))
items=[(t,v) for t,v in sorted(idx.items()) if not v['weiterleitung']]
pk=[];cur=[];n=0
for t,v in items:
    if n+v['zeichen']>420000 and cur: pk.append(cur);cur=[];n=0
    cur.append(t);n+=v['zeichen']
pk.append(cur)
json.dump([dict(nr=i+1,seiten=p,status='offen',zeichen=sum(idx[t]['zeichen'] for t in p)) for i,p in enumerate(pk)],open(d+'pakete.json','w'),ensure_ascii=False,indent=1)
for i,p in enumerate(pk): print(i+1,len(p),p[0][:30],'…',p[-1][:30])
