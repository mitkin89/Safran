import json,re,sys
T=json.load(open('/tmp/lm/tanach.json'));bare=lambda s:re.sub('[\u05b0-\u05c7]','',s);kern=lambda s:re.sub('[וי ]','',bare(s))
K=dict(Gen='Genesis',Exod='Exodus',Lev='Leviticus',Num='Numbers',Deut='Deuteronomy',Josh='Joshua',Judg='Judges',Isa='Isaiah',Jer='Jeremiah',Ezek='Ezekiel',Hos='Hosea',Joel='Joel',Amos='Amos',Obad='Obadiah',Jonah='Jonah',Mic='Micah',Nah='Nahum',Hab='Habakkuk',Zeph='Zephaniah',Hag='Haggai',Zech='Zechariah',Mal='Malachi',Ps='Psalms',Prov='Proverbs',Job='Job',Song='Song of Songs',Ruth='Ruth',Lam='Lamentations',Eccl='Ecclesiastes',Esth='Esther',Dan='Daniel',Ezra='Ezra',Neh='Nehemiah');K.update({'1Sam':'I Samuel','2Sam':'II Samuel','1Kgs':'I Kings','2Kgs':'II Kings','1Chr':'I Chronicles','2Chr':'II Chronicles'})
N=dict(א=1,ב=2,ג=3,ד=4,ה=5,ו=6,ז=7,ח=8,ט=9,י=10,כ=20,ל=30,מ=40,נ=50)
def vers(r):
    m=re.fullmatch(r'(\w+) (\d+):(\d+)',r)
    try: return T[K[m[1]]][int(m[2])-1][int(m[3])-1]
    except Exception: return None
F=0
for n in sys.argv[1:]:
    d=json.load(open(f'/tmp/lm/fertig/{n}.json'));X={l.split()[0]:[w.split('=')[1] for w in l.split()[1:]] for l in open(f'/tmp/lm/seiten/{n}/text.txt')};last=(0,0,0);seen=set()
    def e(*a):
        global F;F+=1;print('FEHLER',n,*a)
    for art in('mp','mm'):
        last=(0,0,0)
        for x in d[art]:
            s,w=x['stelle'],x['woerter']
            if s not in X and re.fullmatch(r'\d+:\d+',s) and vers('Isa '+s): X[s]=vers('Isa '+s).split();print('HINWEIS',n,'Bezugswort auf der Nachbarseite',s)
            if s not in X or not w or max(w)>len(X[s]) or w!=list(range(w[0],w[-1]+1)): e(art,s,w,'Bezugswort');continue
            key=(art,s,w[0])
            if key in seen: print('HINWEIS',n,'zwei Noten am selben Wort',key)
            seen.add(key);pos=(*map(int,s.split(':')),w[0])
            if pos<last: e(art,s,'Reihenfolge')
            last=pos;wort=' '.join(X[s][w[0]-1:w[-1]])
            T1=[[x.get('note'),x.get('belege',[]),x.get('de')]] if art=='mp' else x.get('teile',[])
            if not T1 or not T1[0][0] or not T1[0][2]: e(art,s,'Note oder Deutsch fehlt');continue
            for t in T1:
                if re.search('[\u0591-\u05c7]',t[0]): e(art,s,'Punkte in der Note',t[0])
                for r in t[1] if len(t)>1 else []:
                    v=vers(r)
                    if v is None: e(art,s,'Stelle gibt es nicht',r)
                    elif art=='mp' and kern(wort) not in kern(v): e(art,s,bare(wort),'steht nicht in',r)
                    elif art=='mm' and r!=T1[0] and not any(kern(q) and kern(q) in kern(v) for q in bare(wort).split()+[z for z in t[0].split() if len(z)>2]): print('HINWEIS',n,s,'weder Wort noch Stichwort in',r,'|',t[0])
            if art=='mp':
                m=x['note'].split()[0]
                if set(m)<=set(N) and m!='ל' and x.get('belege') and len(x['belege'])>sum(N[c] for c in m): e(s,'mehr Belege als Zahl',x['note'])
            if re.search(r'Leser [AB]|tsv|suche\.py|daß|paßt|BHS',x.get('bemerkung','')): e(art,s,'Bemerkung',x['bemerkung'])
    print(n,len(d['mp']),'mp',len(d['mm']),'mm, unsicher',sum(bool(x.get('unsicher')) for a in d.values() for x in a))
print(F,'Fehler')
