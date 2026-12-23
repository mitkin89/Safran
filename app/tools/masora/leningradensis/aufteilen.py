# Verteilt fertige Blätter mit mehreren Büchern (Stellen mit Buchkürzel, "Hos 1:2") auf die Einträge in blaetter.json.
# Aufruf: aufteilen.py <Arbeitsordner>; schreibt lesungen/A|B/<id>.tsv und fertig/<id>.json
import json,os,re,sys
W=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__));B=json.load(open(H+'/blaetter.json'));S=json.load(open(W+'/bereiche.json'));L=list(S)
ein={}                                              # (Blatt, Buchkürzel) -> id
for b in B:
    n='F'+b['blatt'][:3]+('A' if 'recto' in b['blatt'] else 'B')
    if n in S and b['buch'] in ('Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi'): ein[n,b['kurz']]=b['id']
def ziel(n,k):
    i=L.index(n)
    for j in (i,i-1,i+1):
        if 0<=j<len(L) and (L[j],k) in ein: return ein[L[j],k]
    raise SystemExit(f'kein Blatt für {k} auf {n}')
out={i:{'mp':[],'mm':[]} for i in ein.values()};roh={(l,i):[] for l in 'AB' for i in ein.values()}
for n in L:
    d=json.load(open(f'{W}/fertig/{n}.json'))
    for art in ('mp','mm'):
        for x in d[art]:
            k,s=x['stelle'].split(' ');out[ziel(n,k)][art].append({**x,'stelle':s})
    erst=[v for (m,_),v in ein.items() if m==n][0]
    for l in 'AB':
        for z in open(f'{W}/{l}2/{n}.tsv').read().split('\n'):
            t=z.split('\t')
            if t[0] not in('mp','mm'): continue
            m=re.match(r'(\w+) (\S+)$',t[2]);i=ziel(n,m[1]) if m and any(k==m[1] for _,k in ein) else erst
            if m: t[2]=m[2]
            roh[l,i].append('\t'.join(t))
for i,d in out.items(): open(f'{H}/fertig/{i}.json','w').write(json.dumps(d,ensure_ascii=False))
for (l,i),z in roh.items(): open(f'{H}/lesungen/{l}/{i}.tsv','w').write('\n'.join(z)+'\n')
print(len(out),'Einträge',sum(len(d['mp']) for d in out.values()),'mp',sum(len(d['mm']) for d in out.values()),'mm')
