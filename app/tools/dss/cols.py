#!/usr/bin/env python3
"""Nichtbiblische Qumran-Rollen: Kolumne/Fragment (ETCBC-Bezeichnung) -> Abschnitt in Safran (qumran-cols.js). Aufruf: python3 -I cols.py; Pfade oben anpassen."""
import re,json,collections,glob,gzip,os,bisect
T='/tmp/dss/repo/tf/2.0.2/'
def load(path):
    out={}; lines=open(path,encoding='utf8').read().split('\n'); i=0
    while i<len(lines) and lines[i].strip()!='': i+=1
    node=0
    for ln in lines[i+1:]:
        if ln=='': continue
        if '\t' in ln:
            a,v=ln.split('\t',1)
            if re.fullmatch(r'[\d,\-]+',a):
                nodes=[]
                for p in a.split(','):
                    x,_,y=p.partition('-'); nodes+=range(int(x),int(y or x)+1)
                for n in nodes: out[n]=v
                node=nodes[-1]; continue
            node+=1; out[node]=v
        else: node+=1; out[node]=ln
    return out
FR=(1531341,1542522); SC=(1605868,1606868); LN=(1552973,1605867)
sc=load(T+'scroll.tf'); fr=load(T+'fragment.tf'); bib=load(T+'biblical.tf')
first={}
L=open(T+'oslots.tf',encoding='utf8').read().split('\n'); i=0
while i<len(L) and L[i].strip()!='': i+=1
node=1430241+1
for ln in L[i+1:]:
    ln=ln.strip()
    if not ln: continue
    if '\t' in ln: n,r=ln.split('\t',1); node=int(n)
    else: r=ln
    if FR[0]<=node<=FR[1] or SC[0]<=node<=SC[1] or LN[0]<=node<=LN[1]:
        a=r.split(',')[0].split('-')[0]; b=r.split(',')[-1].split('-')[-1]; first[node]=(int(a),int(b))
    node+=1
scrolls=sorted((first[n][0],first[n][1],sc.get(n)) for n in range(SC[0],SC[1]+1) if n in first)
starts=[s[0] for s in scrolls]
def scroll_of(slot):
    k=bisect.bisect_right(starts,slot)-1; return scrolls[k][2]
# fragments with lines (all lines), per scroll, keep ETCBC order
per=collections.defaultdict(list)
for n in range(FR[0],FR[1]+1):
    if n not in first: continue
    s=scroll_of(first[n][0]); per[s].append((first[n][0],fr.get(n,'?')))
def num(x):
    m=re.match(r'(\d+)',x or ''); return (int(m.group(1)) if m else 10**6, x or '')
NAMES={'1QS':'Community Rule (1QS)','CD':'Damascus Document (CD)','1QM':'War Scroll (1QM)','1QHa':'Hodayot (1QHa)','11Q19':'Temple Scroll (11Q19)','11Q20':'Temple Scroll (11Q20)','1QpHab':'Pesher Habakkuk (1QpHab)','1Q20':'Genesis Apocryphon (1Q20)','11Q10':'Targum of Job (11Q10)','4Q418':'Instruction (4Q418)','4Q417':'Instruction (4Q417)','4Q266':'Damascus Document (4Q266)','4Q269':'Damascus Document (4Q269)','4Q270':'Damascus Document (4Q270)','4Q258':'Community Rule (4Q258)','4Q364':'Reworked Pentateuch (4Q364)','4Q365':'Reworked Pentateuch (4Q365)','4Q503':'Daily Prayers (4Q503)','4Q511':'Songs of the Sage (4Q511)','4Q405':'Songs of the Sabbath Sacrifice (4Q405)','4Q491':'War Scroll (4Q491)','4Q504':'Words of the Luminaries (4Q504)','4Q525':'Beatitudes (4Q525)','4Q163':'Pesher Isaiah (4Q163)','4Q209':'Astronomical Enoch (4Q209)','4Q204':'Book of Enoch (4Q204)','4Q216':'Jubilees (4Q216)','4Q223_224':'Jubilees (4Q223–224)'}
B='/home/claude/safran/app/bundled/own/'
def book(t):
    f=glob.glob(B+t+'/he/*')[0]; raw=gzip.open(f).read() if f.endswith('.gz') else open(f,'rb').read(); return json.loads(raw)['text']
out={}; bad=[]
singles={**NAMES}
for d in os.listdir(B):
    m=re.match(r'^Qumran (\S+)$',d)
    if m: singles[m.group(1)]=d
for s,t in singles.items():
    if not os.path.isdir(B+t): continue
    tx=book(t)
    labs=[]; seen=set()
    for _,f in sorted(per.get(s,[])):
        if f not in seen: seen.add(f); labs.append(f)
    labs=sorted(labs,key=num)
    if len(labs)!=len(tx):
        # nonbib.py nimmt nur Fragmente mit nichtbiblischen Zeilen; Fallback: erste Zeilennummer vergleichen
        bad.append((s,len(labs),len(tx)))
    out[t]={'siglum':s,'frags':labs[:len(tx)] if len(labs)>=len(tx) else labs}
# Sammelbände: Kennung aus <b>Siglum Fragment:Zeile</b>
for d in os.listdir(B):
    if not d.startswith('Qumran, further non-biblical scrolls'): continue
    tx=book(d); m={}
    for i,sec in enumerate(tx,1):
        if not sec: continue
        mm=re.match(r'<b>(\S+) ([^:<]+):',sec[0])
        if mm: m.setdefault(mm.group(1),{})[mm.group(2)]=i
    out[d]={'group':m}
print('ungleich:',bad)
json.dump(out,open('/tmp/dssx/cols.json','w'),ensure_ascii=False)
print(len(out), out['Community Rule (1QS)'], out['Damascus Document (CD)']['frags'], out['Temple Scroll (11Q19)']['frags'][:12])
# ---- qumran-cols.js: Siglum -> [Buch, {Kolumne/Fragment -> Abschnitt}] ----
res={}
for t,v in out.items():
    if 'siglum' in v: res[v['siglum']]=[t,{f:i for i,f in enumerate(v['frags'],1)}]
    else:
        for s,frm in v['group'].items(): res.setdefault(s,[t,frm])
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../qumran-cols.js'),'w').write(
    '// erzeugt von tools/dss/cols.py – nichtbiblische Qumran-Rollen: Siglum -> [Safran-Buch, {Kolumne/Fragment -> Abschnitt}] (ETCBC DSS 2.0.2)\n(function () { const D = '
    +json.dumps(res,ensure_ascii=False,separators=(',',':'))+";\n  if (typeof module !== 'undefined' && module.exports) module.exports = D; else window.QumranCols = D; })();\n")
