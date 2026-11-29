import json,os
B='/mnt/project-files/wissensarchiv/youtube/pakete.json'
idx=json.load(open('/mnt/project-files/wissensarchiv/youtube/videos.json'))
st=json.load(open(B)) if os.path.exists(B) else {'pakete':[]}
assigned={i for p in st['pakete'] for i in p['ids']}
free=sorted([v for v in idx.values() if v['id'] not in assigned], key=lambda v:v['datum'])
cur=[];size=0;LIM=420000
def flush():
    global cur,size
    if cur:
        n=len(st['pakete'])+1
        st['pakete'].append({'nr':n,'ids':[v['id'] for v in cur],'zeichen':size,'status':'offen'})
    cur=[];size=0
for v in free:
    if size+v['zeichen']>LIM and cur: flush()
    cur.append(v); size+=v['zeichen']
import sys
if '--all' in sys.argv: flush()
json.dump(st,open(B,'w'),indent=1)
for p in st['pakete']: print(p['nr'],len(p['ids']),p['zeichen'],p['status'])
