import json,sys,os,re
R='/mnt/project-files/wissensarchiv/youtube/roh'
idx_path='/mnt/project-files/wissensarchiv/youtube/videos.json'
idx=json.load(open(idx_path)) if os.path.exists(idx_path) else {}
def secs(t):
    s=0
    for p in t.split(':'): s=s*60+int(p)
    return s
for f in sys.argv[1:]:
    for r in json.load(open(f)):
        segs=r.get('segs') or []
        last=0
        if segs:
            try: last=secs(segs[-1].split(' ',1)[0])
            except: pass
        L=int(r.get('lengthSeconds') or 0)
        e={'id':r['id'],'titel':r.get('title') or r.get('listTitle'),'datum':(r.get('publishDate') or '')[:10],'art':r.get('kind'),'laenge_s':L,'segmente':len(segs),'zeichen':sum(len(s) for s in segs),'letzter_zeitstempel_s':last,'fehler':r.get('err'),'warnung':r.get('warn')}
        idx[r['id']]=e
        with open(f"{R}/{r['id']}.md",'w') as o:
            o.write(f"# {e['titel']}\n\nVideo: https://youtu.be/{r['id']}\nDatum: {e['datum']}  Art: {e['art']}  Länge: {L//3600}:{L%3600//60:02d}:{L%60:02d}\n\n")
            o.write("## Beschreibung\n\n"+(r.get('desc') or '').strip()+"\n\n## Transkript (automatisch erzeugt)\n\n")
            o.write("\n".join(segs) if segs else "(kein Transkript: %s)"%e['fehler'])
            o.write("\n")
json.dump(idx,open(idx_path,'w'),ensure_ascii=False,indent=1)
v=list(idx.values())
print(len(v),'videos; ohne Transkript',sum(1 for x in v if not x['segmente']),'; Zeichen',sum(x['zeichen'] for x in v))
bad=[x for x in v if x['segmente'] and x['laenge_s'] and x['letzter_zeitstempel_s']<x['laenge_s']*0.8]
print('evtl unvollstaendig',len(bad),[(x['id'],x['laenge_s'],x['letzter_zeitstempel_s']) for x in bad[:10]])
