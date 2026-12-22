#!/usr/bin/env python3
"""Artikel sauber schneiden: Beginn = fett gesetztes Stichwort in Versalien am Absatzanfang.
Innerhalb eines Artikels enden Abschnitte an den Kürzelzeilen (mehrere Verfasser möglich).
-> lex/artikel.json: [{b,s,kopf,rest:[ {txt,kz,abt,autor,tod,st} … ]}]"""
import re,csv,json,collections,os,datetime
os.chdir(os.environ.get('JUDAICA','/home/claude/work/judaica')); os.makedirs('lex',exist_ok=True)
TK=r"(?:[A-ZÄÖÜ](?:[-–—][a-z]{1,3}|[a-zäöüß]{0,3})\.?|[a-z]\.|v\.)"
AB=TK+r"(?:\s?[-–—]?\s?"+TK+")*"
KZ=re.compile(rf"^\s*({AB})(?:\s*·\s*({AB}))?(?:\s*[·,;/]\s*({AB}))?\s*$")
def norm(z): return re.sub(r'\s+','',z.replace('–','-').replace('—','-')).strip()
roh=collections.defaultdict(list); alle=collections.defaultdict(set)
for ln in open('autoren_roh.tsv',encoding='utf-8'):
    k,kz,o,bd=ln.rstrip('\n').split('\t')
    for z in kz.split(', '):
        for b in bd.split(','): roh[(int(b),norm(z))].append(k); alle[norm(z)].add(k)
info={r[0]:r for r in csv.reader(open('autoren/judaica_autoren.csv',encoding='utf-8-sig'),delimiter=';') if r and r[0]!='Kurzname'}
# Kürzel mit Druck-/Lesefehlern, am Artikel geprüft (Band, Kürzel ohne Leerzeichen) -> Name im Autorenverzeichnis
UEB={(9,'H.Lc.'):['Hans Lewy'],(10,'K-er.'):['Josef Klausner'],(3,'E.G.'):['E. Galant']}
# Verfasser ohne Eintrag im Verzeichnis: Name, Todesjahr
EXTRA={(4,'F.W.'):('Felix Weltsch','1964'),(4,'J.B.Z.'):('Jizchak Ben Zwi','1963')}
# Überschriften von Bildtafeln bzw. Zwischenüberschriften, die kein eigener Artikel sind
KEIN={(3,'<b>AUTOGRAPHEN</b>'),(5,'<b>CHASSIDISCHE MUSIK</b>')}
def autor(v,z):
    n=norm(z)
    if (v,n) in UEB: return UEB[(v,n)]
    if (v,n) in EXTRA: return [EXTRA[(v,n)][0]]
    names=roh.get((v,n))
    if not names: names=sorted(alle.get(n,())) # Kürzel steht nur im Verzeichnis eines anderen Bandes
    if not names:
        c={x for k,s in alle.items() if k.replace('.','').replace('-','').lower()==n.replace('.','').replace('-','').lower() for x in s}
        names=sorted(c)
    return names
def status(names):
    if not names: return ('u','')
    for x,t in EXTRA.values():
        if names==[x]: return ('g' if int(t)>1956 else 'f',t)
    rs=[info.get(n) for n in names]
    # mehrdeutiges Kürzel: das strengste zählt
    J=[r[4].strip() if r else '' for r in rs]
    st=[(r[6] if r else '') for r in rs]
    if any('gesch' in s for s in st): return ('g',max([j for j in J if j.isdigit()] or ['']))
    # 1956 Gestorbene sind erst ab dem 1.1.2027 frei: ein Bau davor zeigt nur Verfasser und Datum
    if all('frei' in s for s in st) and '1956' in J and datetime.date.today()<datetime.date(2027,1,1): return ('g','1956')
    if all('frei' in s for s in st): return ('f',max(j for j in J if j) if any(J) else '')
    return ('u','')
def echt(v,s,mk):
    if re.match('Tab|ENCY',s) or s.endswith('Gaon'): return False
    if autor(v,[x for x in mk.groups() if x][-1]): return True
    return '.' in s and len(s)<14
KOPF=re.compile(r'^<b>(.*?)</b>')
def istkopf(s):
    m=KOPF.match(s)
    if not m: return None
    h=re.sub('<[^>]+>','',m.group(1)).strip()
    w=re.match(r"[^\s,(.;:=]+",h); w=w.group(0) if w else ''
    if not (w.isupper() and len(re.sub(r'\W','',w))>1) : return None
    if re.fullmatch(r'[IVXLC]+',w) and re.match(r'[IVXLC]+\.',h): return None
    return h
tafel=[]; arts=[]; unb=collections.Counter()
for v in range(1,11):
    page='0000'; cur=None; buf=[]
    ls=open(f'v{v}/band.txt',encoding='utf-8').read().split('\n')
    def schluss(kz=None):
        global buf
        t='\n'.join(buf).strip(); buf=[]
        if cur is None: return
        if not t:
            if kz and cur['t'] and not cur['t'][-1]['kz']: pass
            else: return
        d={'txt':t,'kz':'','abt':'','autor':[],'st':'','tod':''}
        if kz:
            g=[x for x in kz.groups() if x]
            z=g[-1]; d['abt']=g[0] if len(g)>1 else ''
            namen=autor(v,z)
            if len(g)==3: namen=autor(v,g[1])+namen
            d['kz']=z; d['autor']=namen; d['st'],d['tod']=status(namen)
            if not namen: unb[(v,z)]+=1
        cur['t'].append(d)
    for i,ln in enumerate(ls):
        m=re.match(r'<<S\. (\d+)>>',ln)
        if m: page=m.group(1); buf.append(ln); continue
        s=ln.strip(); h=istkopf(s)
        s=re.sub(r'^(M\. S\.)\s{2,}(J\. L-n\.)$',r'\1 · \2',re.sub(r'^F\. \[\?\] · ','F. · ',s))
        if h and re.fullmatch(r'<b>[^<]*</b>',s) and next((x for x in ls[i+1:] if x.strip()),'').startswith(('[[BILD','<b>')): h=None; tafel.append((v,page,s)) # Überschrift einer Bildtafel
        if (v,s) in KEIN: h=None
        if h:
            schluss(); cur={'b':v,'s':page,'kopf':h,'t':[]}; arts.append(cur); buf=[s]; continue
        mk=KZ.match(s)
        if mk and len(s)<34 and echt(v,s,mk) and not re.fullmatch(r'[IVXLC]+\.?',s) and any(x.strip() and not x.startswith('<<') for x in buf): schluss(mk); continue
        buf.append(ln)
    schluss()
arts=[a for a in arts if a['kopf']!='REDAKTION']
json.dump(arts,open('lex/artikel.json','w',encoding='utf-8'),ensure_ascii=False)
if __name__=='__main__':
    C=collections.Counter(); Z=collections.Counter()
    for a in arts:
        for i,d in enumerate(a['t']):
            L=len(re.sub(r'<<S[^>]*>>|<[^>]+>','',d['txt']))
            k=d['st'] if d['kz'] else ('verweis' if L<250 else 'ohne_kz')
            if d['kz'] and not d['autor']: k='kz?'
            C[k]+=1; Z[k]+=L
    print(len(arts),dict(C),dict(Z)); print(len(unb),unb.most_common(70))
    print(len(tafel),tafel[:60]); print('mehrteilig',sum(len(a['t'])>1 for a in arts))
