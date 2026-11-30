import xml.etree.ElementTree as ET, json, re, os, sys, hashlib
src='/mnt/project-files/uploads/hearth/'
files=['1f030402-9206-4f21-b41b-9c5020e59985','2c355942-b2de-469a-b526-b748b85c947c','826489e7-512a-46a5-b996-96cc740f79f7','c67b285e-562d-493a-b2cd-68bf50a55993','cefc58b9-640a-46a1-a728-2a0efacd02cf','f56697fb-7d56-4fae-b871-dfd4da4eb862','4e3534cd-7803-478b-adda-c7abf0832cd2','4ff68b4b-820b-4c55-9190-1a1fe19cb910','bb345c48-37a3-4f09-ab39-1c050fe2a00b']
out='/mnt/project-files/wissensarchiv/wiki/'
os.makedirs(out+'roh',exist_ok=True)
pages={}
for f in files:
    root=ET.parse(src+f).getroot()
    ns=root.tag.split('}')[0]+'}'
    for p in root.iter(ns+'page'):
        t=p.find(ns+'title').text
        rev=p.find(ns+'revision')
        txt=rev.find(ns+'text').text or ''
        ts=rev.find(ns+'timestamp').text
        nsid=p.find(ns+'ns').text
        if t not in pages or len(txt)>len(pages[t]['text']): pages[t]=dict(title=t,text=txt,ts=ts,ns=nsid)
idx={}
for t,p in sorted(pages.items()):
    safe=re.sub(r'[^\w\-.äöüÄÖÜß]+','_',t)[:80]+'-'+hashlib.md5(t.encode()).hexdigest()[:6]
    redirect=p['text'].lstrip().upper().startswith('#WEITERLEITUNG') or p['text'].lstrip().upper().startswith('#REDIRECT')
    open(out+'roh/'+safe+'.md','w').write(f"# {t}\n\nQuelle: SkylineTV-Wiki (Export 15.11.2026), Seite „{t}“, Stand {p['ts']}\n\n{p['text']}\n")
    idx[t]=dict(datei=safe+'.md',zeichen=len(p['text']),ns=p['ns'],stand=p['ts'],weiterleitung=redirect)
json.dump(idx,open(out+'seiten.json','w'),ensure_ascii=False,indent=1)
nr=[v for v in idx.values() if not v['weiterleitung']]
print(len(idx),'Seiten',len(nr),'ohne Weiterleitung',sum(v['zeichen'] for v in nr),'Zeichen')
from collections import Counter; print(Counter(v['ns'] for v in idx.values()))
