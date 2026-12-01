# Whisper-Transkripte (<ID>.txt mit "[hh:mm:ss] Text", Endmarke "=== FERTIG ===") ins Archiv: roh/<ID>.md und videos.json
import re,json,sys,os
Y='/mnt/project-files/wissensarchiv/youtube'
idx=json.load(open(Y+'/videos.json'))
def secs(t): return sum(int(x)*60**i for i,x in enumerate(reversed(t.split(':'))))
done=[]
for p in sys.argv[1:]:
    vid=os.path.basename(p)[:-4]; v=idx.get(vid)
    src=open(p,encoding='utf-8').read()
    if not v or '=== FERTIG ===' not in src: print('übersprungen',vid); continue
    lines=[l.strip() for l in src.splitlines() if l.strip() and l.strip()!='=== FERTIG ===']
    ts=[secs(m) for m in re.findall(r'^\[(\d+(?::\d\d){1,2})\]',"\n".join(lines),re.M)]
    L=v['laenge_s']; dur='%d:%02d:%02d'%(L//3600,L%3600//60,L%60)
    head=f"# {v['titel']}\n\nVideo: https://youtu.be/{vid}\nDatum: {v['datum']}  Art: {v['art']}  Länge: {dur}\nQuelle des Transkripts: Whisper large-v3-turbo (automatisch, auf Michaels Laptop aus der Tonspur); Namen können falsch geschrieben sein.\n\n## Transkript\n\n"
    txt="\n".join(lines)
    open(f"{Y}/roh/{vid}.md",'w').write(head+txt+"\n")
    v.update(segmente=len(ts),zeichen=len(txt),letzter_zeitstempel_s=max(ts) if ts else 0,fehler=None,warnung='Transkript von Whisper')
    done.append(vid)
json.dump(idx,open(Y+'/videos.json','w'),ensure_ascii=False,indent=1)
print(len(done),'Videos:',' '.join(done))
