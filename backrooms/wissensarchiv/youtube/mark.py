import json,sys
B='/mnt/project-files/wissensarchiv/youtube/pakete.json'
st=json.load(open(B))
for p in st['pakete']:
    if p['nr']==int(sys.argv[1]): p['status']=sys.argv[2]
json.dump(st,open(B,'w'),indent=1)
print([(p['nr'],p['status']) for p in st['pakete']])
