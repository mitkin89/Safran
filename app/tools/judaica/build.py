#!/usr/bin/env python3
"""Encyclopaedia Judaica (deutsch, 1928–34, Bd. 1–10) als Wörterbuch für Safran.
Eingabe: $JUDAICA/lex/artikel.json (schneiden.py), Bilder in $JUDAICA/vN/bilder.
Frei (Verfasser spätestens 1956 gestorben, Stand 1.1.2027) und ungeklärt: voller Text mit Bildern.
Geschützt: nur Stichwort, Verfasser und „frei ab“ – der Text gelangt gar nicht erst in die Ausgabe.
Danach verlinkt links.cjs die Stellen und schreibt bundled/dict.   Aufruf: python3 build.py [--bilder]"""
import csv,html,json,os,re,statistics,subprocess,sys,unicodedata
J=os.environ.get('JUDAICA','/home/claude/work/judaica'); HERE=os.path.dirname(os.path.abspath(__file__)); APP=os.path.join(HERE,'..','..')
BILD=os.path.join(APP,'bundled','judaica')
A=json.load(open(f'{J}/lex/artikel.json',encoding='utf-8'))
INFO={r[0]:r for r in csv.reader(open(f'{J}/autoren/judaica_autoren.csv',encoding='utf-8-sig'),delimiter=';') if r}
NAME='Encyclopaedia Judaica (Berlin 1928–1934, Bd. 1–10: Aach–Lyra)'
esc=lambda s:html.escape(s,quote=True)

# ---------- Spaltenzahlen aus den Kopfzeilen ----------
def spalten(v):
    d=f'{J}/v{v}'; skip=set(open(f'{d}/doppelt.txt').read().split()) if os.path.exists(f'{d}/doppelt.txt') else set()
    ps=[p for p in sorted(f[:4] for f in os.listdir(f'{d}/ia') if f.endswith('.txt')) if p not in skip]; pts=[]
    for i,p in enumerate(ps):
        t=open(f'{d}/ia/{p}.txt',encoding='utf-8',errors='ignore').read().split()[:3]
        n=[int(x) for x in t if re.fullmatch(r'\d{1,4}',x)]
        if n: pts.append((i,n[0]-(n[0]%2==0)-2*i))
    out={}
    for i,p in enumerate(ps):
        nah=sorted(pts,key=lambda q:abs(q[0]-i))[:7]
        md=statistics.mode(o for _,o in nah); 
        if sum(o==md for _,o in nah)>=4 and 2*i+md>0: out[p]=2*i+md
    return out
SP={v:spalten(v) for v in range(1,11)}
def ort(v,s):
    c=SP[v].get(s); return f'Bd. {v}, Sp. {c}–{c+1}' if c else f'Bd. {v}'

# ---------- Stichwörter ----------
KLEIN={'BEN':'ben','BAR':'bar','IBN':'ibn','HA':'ha','HE':'he','AL':'al','DE':'de','DI':'di','VON':'von','VAN':'van','DER':'der','DES':'des','DIE':'die','DAS':'das','DEM':'dem','DEN':'den','AUS':'aus','UND':'und','IN':'in','IM':'im','ZU':'zu','ZUR':'zur','DA':'da','DU':'du','OF':'of','FÜR':'für','VOM':'vom','ÜBER':'über','ODER':'oder','UNTER':'unter','LE':'le','LA':'La','D':'d','ET':'et','EL':'el','BET':'Bet'}
def schreib(h):
    first=[True]
    def f(m):
        w=m.group(0); a=first[0]; first[0]=False
        if not w.isupper(): return w
        if re.fullmatch(r'[IVX]+',w) and len(w)>1 and not a: return w
        if w in KLEIN and not a: return KLEIN[w]
        return w[0]+w[1:].lower()
    return re.sub(r"[^\W\d_]+",f,h)
def kopf(h):
    m=re.match(r'^(.{4,}?)\.\s+(?=[IVX\d]+\.|[A-ZÄÖÜ][a-zäöü])',h)
    if m: h=m.group(1)
    h=re.sub(r'\s+',' ',h).strip()
    h=re.sub(r'[,;:\s]+$','',h)
    if not re.search(r'\b[A-Z]\.$',h) and not re.search(r'[A-Z]\. ?[A-Z]\.',h): h=h.rstrip('.')
    if h.count('(')>h.count(')'): h+=')'
    return schreib(h)
UML=str.maketrans({'ä':'ae','ö':'oe','ü':'ue','Ä':'Ae','Ö':'Oe','Ü':'Ue','ß':'ss'})
def schluessel(h,heb,anf=''):
    ks=[]
    def add(k):
        k=re.sub(r'\s+',' ',k).strip(' ,.;')
        if len(k)>1 and k not in ks: ks.append(k)
    add(h); ohne=re.sub(r'\s*\([^)]*\)','',h); add(ohne)
    vor,_,nach=ohne.partition(',')
    if nach:
        add(vor); add(nach.strip().split(',')[0]+' '+vor)
    for m in re.finditer(r'\(([^)]*)\)',h):
        for x in re.split(r',| oder ',m.group(1)):
            x=x.strip(' ?=')
            if len(x)>2: add(x); 
            if len(x)>2 and nach: add(nach.strip().split(',')[0]+' '+x)
    # Nebenformen in der Klammer nach dem Stichwort: „ALCHIMIE (Alchemie, Alchymie, …)“
    m=re.match(r'<b>[^<]*</b>,?\s*\(([^()]*)\)',anf)
    for x in (m.group(1).split(',') if m else []):
        x=x.strip()
        if not re.fullmatch(r"[A-ZÄÖÜ][a-zäöüß\-]{3,}",x) or x[0]!=h[0]: break
        add(x)
    for k in list(ks):
        if k.translate(UML)!=k: add(k.translate(UML))
    for k in list(ks): # umgekehrt: „Loewe“ auch unter „Löwe“
        r=re.sub(r'(?<![aeqAEQ])([aouAOU])e(?!l\b|ls\b)',r'\1',k) if re.search('[aouAOU]e',k) else k
        if r!=k: add(r)
    for x in heb: add(x)
    return ks
HEB=re.compile(r"[א-ת][א-ת֑-ׇ׳״\"'’ \-־]*[א-ת׳]")
def hebr(t):
    t=re.sub(r'<[^>]+>','',t); m=re.search(r'\(([^()]{0,120}[א-ת][^()]*)\)',t[:260])
    if not m: return []
    return [x.strip() for x in HEB.findall(m.group(1)) if len(x)>1 and len(x)<40][:4]

# ---------- Text -> HTML ----------
bilder=set()
def inline(s):
    s=esc(s); s=re.sub(r'&lt;(/?)([bi])&gt;',r'<\1\2>',s)
    s=s.replace('&lt;s&gt;','<span class="ejs">').replace('&lt;/s&gt;','</span>')
    s=re.sub(r'&lt;(/?)(sup|sub|small)&gt;',r'<\1\2>',s)
    s=re.sub(r'\s?\[\?\]','<sup class="ejq" title="Lesung unsicher">?</sup>',s)
    # Tags je Absatz ausgleichen
    out='';st=[]
    for p in re.split(r'(<[^>]+>)',s):
        m=re.match(r'<(/?)(\w+)',p) if p.startswith('<') else None
        if not m: out+=p; continue
        if not m.group(1): st.append(m.group(2)); out+=p
        elif m.group(2) in st:
            while st: 
                t=st.pop(); out+=f'</{t}>'
                if t==m.group(2): break
    while st: out+=f'</{st.pop()}>'
    return out
def bloecke(t,v):
    """Absätze; Seitenwechsel mitten im Satz schließen, Randtitel in den laufenden Absatz setzen."""
    ab=[]; offen=False; rand=[]
    for ln in t.split('\n'):
        s=ln.strip()
        if s.startswith('<<S.'): continue
        if not s: 
            if ab and ab[-1][0]=='p': offen=False
            continue
        if s.startswith('[[BILD'):
            m=re.match(r'\[\[BILD (\S+)\s*\|\s*(.*?)\]\]',s)
            if m: ab.append(['b',m.group(1),m.group(2)])
            continue
        m=re.match(r'\[\[RAND:\s*(.*?)\]\]',s)
        if m: rand.append(m.group(1)); continue
        if s.count(' | ')>=1 and len(s)<400:
            r='' .join(f'\x01{x}\x02' for x in rand); rand=[]
            if ab and ab[-1][0]=='t': ab[-1][1].append(s.split(' | '))
            else: ab.append(['t',[s.split(' | ')]])
            if r: ab.insert(-1,['p',r])
            continue
        vorher=next((x for x in reversed(ab) if x[0]!='b'),None)
        r=''.join(f'\x01{x}\x02' for x in rand); rand=[]
        glatt=re.sub(r'<[^>]+>','',s); 
        if vorher and vorher[0]=='p':
            e=re.sub(r'<[^>]+>|\x01[^\x02]*\x02','',vorher[1]).rstrip()
            weiter=(offen and not s.startswith('<b>')) or (e and e[-1] not in '.!?:;”“"' and not s.startswith('<b>')) or (glatt[:1].islower() and e and e[-1] not in ':')
            if weiter:
                if re.search(r'[a-zäöüß]-$',vorher[1]) and glatt[:1].islower(): vorher[1]=vorher[1][:-1]+r+s
                else: vorher[1]+=' '+r+s
                offen=True; continue
        ab.append(['p',r+s]); offen=True
    if rand: ab.append(['p',''.join(f'\x01{x}\x02' for x in rand)])
    return ab
def koerper(t,v):
    out=[]
    for x in bloecke(t,v):
        if x[0]=='p':
            h=inline(x[1]); h=re.sub('\x01([^\x02]*)\x02',r'<span class="ejr">\1</span>',h); out.append(f'<div class="dl ejp">{h}</div>')
        elif x[0]=='t': out.append('<table class="ejt">'+''.join('<tr>'+''.join(f'<td>{inline(c.strip())}</td>' for c in r)+'</tr>' for r in x[1])+'</table>')
        else:
            f=re.sub(r'\.jpg$','.webp',x[1])
            if not os.path.exists(f'{J}/v{v}/bilder/{x[1]}'): print('fehlt',v,x[1]); continue
            bilder.add((v,x[1],f)); c=inline(x[2]); alt=esc(re.sub(r'<[^>]+>','',x[2]))[:200]
            out.append(f'<figure class="ejb"><img src="bundled/judaica/{f}" alt="{alt}" loading="lazy"><figcaption>{c}</figcaption></figure>')
    return ''.join(out)
def voll(n):
    r=INFO.get(n); return (r[2] or r[0]) if r else n
def namen(d): return list(dict.fromkeys(voll(n) for n in d['autor']))
def fuss(d):
    if not d['kz']: return ''
    ns=namen(d); t=' / '.join(ns); j=d['tod']
    k=(d['abt']+' · ' if d['abt'] else '')+d['kz']
    if d['st']=='f': x=esc(t)+(f' (<span data-ej="d">gest.</span> {esc(j)})' if len(ns)==1 and j.isdigit() else ''); return f'<div class="dl ejk"><span title="Kürzel im Druck">{esc(k)}</span> – {x}</div>'
    return f'<div class="dl ejk"><span title="Kürzel im Druck">{esc(k)}</span>'+(f' – {esc(t)}' if t else '')+' <span class="ejn" data-ej="u">Todesjahr nicht ermittelt: Schutzfrist ungeklärt</span></div>'

heads,keys,htm,stat=[],[],[],{'frei':0,'unsicher':0,'geschützt':0,'gemischt':0,'verweis':0}
schutzprobe=[]
for a in A:
    h=kopf(a['kopf']); teile=a['t']
    if not teile: continue
    # Abschnitte ohne Kürzel nehmen den Stand des folgenden gezeichneten Abschnitts an (sonst: des vorigen)
    art=[]
    for i,d in enumerate(teile):
        st=d['st']
        if not d['kz']:
            n=next((x['st'] for x in teile[i+1:] if x['kz']),None) or next((x['st'] for x in reversed(teile[:i]) if x['kz']),None)
            st=n if n else 'v'
        art.append(st or 'u')
    hb=hebr(teile[0]['txt']); out=[]; body=False
    i=0
    while i<len(teile):
        d=teile[i]
        if art[i]=='g':
            js=[int(x['tod']) for x in teile if x is d and x['tod'].isdigit()]
            if not js:
                n=next((x for x in teile[i+1:] if x['kz']),None) or next((x for x in reversed(teile[:i]) if x['kz']),None); q=n or d; js=[int(q['tod'])]; q_=q
            else: q_=d
            frei=max(js)+71; t=' / '.join(namen(q_))
            z=f'<div class="dl ejg"><b>{esc(h) if i==0 else "Abschnitt"}</b> – <span data-ej="g">Text noch geschützt</span> · {esc(t)} (<span data-ej="d">gest.</span> {max(js)}) · <span data-ej="f">frei ab</span> 1.1.{frei}</div>'
            if not (out and out[-1]==z): out.append(z)
            schutzprobe.append(re.sub(r'<[^>]+>|\[\[.*?\]\]','',d['txt'])[80:])
        else:
            out.append(koerper(d['txt'],a['b'])+fuss(d)); body=True
        i+=1
    s=set(art); k='verweis' if s=={'v'} else 'gemischt' if 'g' in s and len(s-{'v'})>1 else 'geschützt' if 'g' in s else 'unsicher' if 'u' in s else 'frei'
    stat[k]+=1
    quelle=f'<div class="dl dl-src">Encyclopaedia Judaica, {ort(a["b"],a["s"])}</div>'
    heads.append([h]+hb[:2]); keys.append(schluessel(h,hb,teile[0]['txt'][:300])); htm.append(quelle+''.join(out))
if '--bilder' in sys.argv:
    from PIL import Image
    os.makedirs(BILD,exist_ok=True)
    for v,src,f in sorted(bilder):
        im=Image.open(f'{J}/v{v}/bilder/{src}').convert('RGB'); im.thumbnail((1100,1400))
        hs=im.convert('HSV').resize((60,60)).getchannel('S'); bunt=sum(x>110 for x in hs.getdata())>500
        (im if bunt else im.convert('L')).save(f'{BILD}/{f}','WEBP',quality=60,method=6)
json.dump({'name':NAME,'indexLang':'German','contentsLang':'German','heads':heads,'keys':keys,'html':htm},open(f'{J}/lex/roh.json','w',encoding='utf-8'),ensure_ascii=False)
json.dump(schutzprobe,open(f'{J}/lex/schutzprobe.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(heads),stat,len(bilder),'Bilder',sum(map(len,htm))//1000000,'MB')
if '--nur-roh' not in sys.argv: subprocess.run(['node',os.path.join(HERE,'links.cjs'),f'{J}/lex/roh.json'],check=True)
