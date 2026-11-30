# Gemini-Transkripte (=== VIDEO ID | von-bis === … === ENDE ID ===) ins Archiv: roh/<ID>.md und videos.json
import re,json,sys
Y='/mnt/project-files/wissensarchiv/youtube'
src=open(sys.argv[1]).read()
idx=json.load(open(Y+'/videos.json'))
blocks=re.findall(r'^=== VIDEO ([\w-]{11}) \| ([\d:]+)-([\d:]+) ===\n(.*?)^=== ENDE \1 ===',src,re.M|re.S)
by={}
for vid,a,b,body in blocks: by.setdefault(vid,[]).append((a,b,body.strip()))
def secs(t): return sum(int(x)*60**i for i,x in enumerate(reversed(t.split(':'))))
done=[]
for vid,parts in by.items():
    v=idx.get(vid)
    if not v: print('unbekannt',vid); continue
    lines=[]
    for a,b,body in sorted(parts,key=lambda p:secs(p[0])):
        for l in body.splitlines():
            l=re.sub(r'\[\[(\d+(?::\d\d){1,2})\]\([^)]*\)\]',r'[\1]',l).strip()
            if l: lines.append(l)
    ts=[secs(m) for m in re.findall(r'^\[(\d+(?::\d\d){1,2})\]',"\n".join(lines),re.M)]
    L=v['laenge_s']; dur='%d:%02d:%02d'%(L//3600,L%3600//60,L%60)
    head=f"# {v['titel']}\n\nVideo: https://youtu.be/{vid}\nDatum: {v['datum']}  Art: {v['art']}  Länge: {dur}\nQuelle des Transkripts: Gemini (von Michael erstellt, {len(parts)} Teil(e)); Zeilen in [Bild: …] beschreiben das Bild.\n\n## Transkript\n\n"
    txt="\n".join(lines)
    open(f"{Y}/roh/{vid}.md",'w').write(head+txt+"\n")
    v.update(segmente=len(ts),zeichen=len(txt),letzter_zeitstempel_s=max(ts) if ts else 0,fehler=None,warnung='Transkript von Gemini')
    done.append(vid)
json.dump(idx,open(Y+'/videos.json','w'),ensure_ascii=False,indent=1)
print(len(done),'Videos:',' '.join(done))
