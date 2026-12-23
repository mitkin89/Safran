# Vorschlag: feste Wiedergaben/Wurzeln (tools/targum/align.py) + gelernte Entsprechungen (IBM-1 über Onkelos und Jonatan) + Reihenfolge
import sys,json,glob,re,collections,math,importlib.util
P='/home/claude/safran/app/'
_a=sys.argv; sys.argv=['x',P]; sp=importlib.util.spec_from_file_location('al0',P+'tools/targum/align.py'); T=importlib.util.module_from_spec(sp); sp.loader.exec_module(T); sys.argv=_a
BOOKS=["Joshua","Judges","I Samuel","II Samuel","I Kings","II Kings","Isaiah","Jeremiah","Ezekiel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi"]
cons,core=T.cons,T.core
def west(b): return json.load(open(glob.glob(P+'bundled/own/'+b+'/he/Westminster*')[0]))['text']
# Formenwörterbuch aus Onkelos/PsJ/Neofiti: Schriftbild -> Lexem
FORM=collections.defaultdict(collections.Counter); TOR=[]
for b in T.BOOKS:
    he=west(b)
    for tg,pat in T.TG.items():
        ar=json.load(open(glob.glob(P+'bundled/own/'+b+'/other/'+pat)[0]))['text']
        for c,ch in enumerate(ar):
            for v,h in enumerate(ch):
                w,A=T.ara_words(h or '')
                if not A or v>=len(he[c]): continue
                for x,ms in zip(w,A):
                    m=[y for y in ms if len(y['txt'])>1 or y['pos'] not in('conj','prep','art')]
                    if m: FORM[cons(x)][(m[-1]['lex'],m[-1]['root'],' '.join(sorted(m[-1]['gl'])),m[-1]['pos'])]+=1
                if tg=='Onkelos': TOR.append((T.heb_words(he[c][v]),[cons(x) for x in w]))
def look(s):
    n=0
    for k in range(4):
        if s[k:] in FORM and len(s)-k>1:
            return FORM[s[k:]].most_common(1)[0][0],k
        if k>=len(s) or s[k] not in 'ובדלכמ': break
    return None,0
C={}
def ana(s):
    if s in C: return C[s]
    l,k=look(s)
    if l is None:
        t=s
        while len(t)>3 and t[0] in 'ודבלכ': t=t[1:]
        t=re.sub('(והי|הונ|כונ|והונ|נא|יא|יתא|תא|ינ|א|ה|י|ת)$','',t) if len(t)>4 else t
        l=('','','',''); key='f:'+core(t); body=t
    else: key='l:'+(l[0] or l[1]); body=s[k:]
    ms=[{'lex':l[0],'root':l[1],'core':core(l[1] or l[0] or body),'gl':set(l[2].split()),'pos':l[3],'txt':body}]
    ms+=[{'lex':x,'root':'','core':x,'gl':set(),'pos':'prep','txt':x} for x in s[:len(s)-len(body)]]
    C[s]=(key,ms); return C[s]
hk=lambda h: h['key'] or 'x:'+h['txt']
def plain(x): return re.sub(r'<[^>]+>','',x)
PRO={b:(west(b),json.load(open(f'raw/{b}.json'))['text']) for b in BOOKS}
pairs=[([hk(h) for h in H],[ana(a)[0] for a in A]) for H,A in TOR]
for b,(he,ar) in PRO.items():
    for c in range(len(he)):
        for v in range(len(he[c])): pairs.append(([hk(h) for h in T.heb_words(he[c][v])],[ana(cons(x))[0] for x in plain(ar[c][v]).split()]))
t=None
for it in range(8):
    cnt=collections.defaultdict(float); tot=collections.defaultdict(float)
    for H,A in pairs:
        HH=['NULL']+H; n=len(HH)
        for j,a in enumerate(A):
            w=[(t[(h,a)] if t else 1.0)*math.exp(-abs(i/ n-(j+1)/(len(A)+1))*6) if i else (t[(h,a)] if t else 1.0)*.15 for i,h in enumerate(HH)]
            s=sum(w) or 1
            for h,x in zip(HH,w): cnt[(h,a)]+=x/s; tot[h]+=x/s
    t=collections.defaultdict(lambda:1e-7,{k:v/tot[k[0]] for k,v in cnt.items() if v/tot[k[0]]>1e-5})
def tsim(h,key):
    p=t[(hk(h),key)]; return max(0,math.log10(p/0.004))*1.7 if p>.004 else 0
def align(H,words):
    A=[ana(cons(w)) for w in words]; n,m=len(H),len(A)
    S=[[max(T.sim(h,a[1]),min(4.2,tsim(h,a[0])+0.3*T.sim(h,a[1]))) for a in A] for h in H]
    # Wege durch die Matrix: jedes aram. Wort an höchstens eines, mehrere aram. an ein hebr. erlaubt (schwächer)
    old=T.sim; it=iter(())
    M={id(h):i for i,h in enumerate(H)}; N={id(a[1]):j for j,a in enumerate(A)}
    T.sim=lambda h,a:S[M[id(h)]][N[id(a)]]
    try: res,anc=T.align(H,[a[1] for a in A])
    finally: T.sim=old
    # übrig gebliebene aram. Wörter: Nachbar mit hoher gelernter Entsprechung
    for j in range(m):
        if res[j]: continue
        near=[i for k in(j-1,j+1) if 0<=k<m for i in res[k]]
        c=[(S[i-1][j],i) for i in set(near)|{i for i in range(1,n+1) if i not in {x for r in res for x in r} and near and min(abs(i-y) for y in near)<=4}]
        if c and max(c)[0]>=1.8: res[j]=[max(c)[1]]
    return res
if __name__=='__main__':
    st=collections.Counter()
    for b,(he,ar) in PRO.items():
        out=[]
        for c in range(len(he)):
            for v in range(len(he[c])):
                H=T.heb_words(he[c][v]); hw=[plain(x) for x in re.findall(r'<span class="w" data-l="[^"]*" data-m="[^"]*"[^>]*>(.*?)</span>',he[c][v])]
                W=plain(ar[c][v]).split(); r=align(H,W)
                st['a']+=len(W); st['az']+=sum(1 for x in r if x); st['h']+=len(H); st['hz']+=len({i for x in r for i in x})
                out.append([f'{c+1}:{v+1}',hw,W,r])
        json.dump(out,open(f'in/{b}.json','w'),ensure_ascii=False)
    print(dict(st), st['az']/st['a'], st['hz']/st['h'])
