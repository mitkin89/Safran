#!/usr/bin/env python3
"""Jüdisches Lexikon (Berlin 1927–1930, Bd. I–IV: A–Z) als Wörterbuch für Safran.
Eingabe: $JL/bN.json (Transkription je Band: Artikel mit Abschnitten, Bildern, Verfasserkürzeln), $JL/autoren.json
(Kürzel, Name, Todesjahr; nach der GND), $JL/abk.json (Abkürzungsverzeichnis), Bilder in $JL/img.
Stand 1.1.2027 wie bei der Encyclopaedia Judaica: frei (Verfasser spätestens 1956 gestorben) und ungeklärt: voller Text mit Bildern.
Geschützt: nur Stichwort, Verfasser und „frei ab“ – der Text gelangt gar nicht erst in die Ausgabe.
Danach verlinkt links.cjs die Stellen und schreibt bundled/dict.   Aufruf: python3 build.py [--bilder]"""
import collections,html,json,os,re,subprocess,sys,unicodedata
J=os.environ.get('JL','/home/claude/work/jl'); HERE=os.path.dirname(os.path.abspath(__file__)); APP=os.path.join(HERE,'..','..')
BILD=os.path.join(APP,'bundled','juedisches-lexikon')
NAME='Jüdisches Lexikon (Berlin 1927–1930, Bd. I–IV: A–Z)'
STICHJAHR=2027
BAND=['I','II','III','IV,1','IV,2']
AUT={a['k']:a for a in json.load(open(f'{J}/autoren.json',encoding='utf-8'))}
# Werke von Künstlern, die nach 1956 gestorben sind (Chagall 1985, R. Wischnitzer-Bernstein 1989)
KEINBILD={'jl1_0610_1.jpg':'Marc Chagall','WISCHNITZER':'R. Bernstein-Wischnitzer'}
esc=lambda s:html.escape(s,quote=True)
ohne=lambda s:re.sub(r'</?(?:b|i|g|sup|sub)>','',s)

# ---------- Stichwörter ----------
KLEIN=set('ben bar ibn ha he al de di von van der des die das dem den aus und in im zu zur da du of für vom über oder unter le la d et el gen genannt bei auf am an als mit um gegen nach'.split())
def schreib(h):
    first=[True]
    def f(m):
        w=m.group(0); a=first[0]; first[0]=False; r=re.sub(r'[·’‘()]','',w)
        if re.match(r'[A-ZÄÖÜ]{3,}[a-zäöüß]',r): return w[0]+w[1:].lower()
        if not r.isupper() or len(r)<2: return w
        if re.fullmatch(r'[IVX]+',r) and not a: return w
        if w.lower() in KLEIN and not a: return w.lower()
        return w[0]+w[1:].lower()
    return re.sub(r"[^\W\d_]+(?:[·‘’][^\W\d_]+|\([^\W\d_]+\)[^\W\d_]*)*",f,unicodedata.normalize('NFC',h))
def plain(s):
    s=''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c) or c=='\u0308')
    return unicodedata.normalize('NFC',s).replace('·','')
UML=str.maketrans({'ä':'ae','ö':'oe','ü':'ue','Ä':'Ae','Ö':'Oe','Ü':'Ue','ß':'ss'})
HEB=re.compile('[א-ת]')
def schluessel(such):
    ks=[]
    def add(k):
        k=re.sub(r'\s+',' ',k).strip(' ,.;')
        if len(k)>1 and k not in ks: ks.append(k)
    for x in such:
        x=schreib(x); add(x); add(plain(x)); o=re.sub(r'\s*\([^)]*\)','',x); add(o)
        vor,_,nach=o.partition(',')
        if nach and not HEB.search(x): add(vor); add(nach.strip().split(',')[0]+' '+vor)
        for m in re.finditer(r'\(([^)]*)\)',x):
            for y in re.split(r',| oder ',m.group(1)):
                y=y.strip(' ?=')
                if len(y)>3 and y[0].isupper(): add(y)
    for k in list(ks):
        if k.translate(UML)!=k: add(k.translate(UML))
    for k in list(ks): # umgekehrt: „Loewe“ auch unter „Löwe“
        r=re.sub(r'(?<![aeqAEQ])([aouAOU])e(?!l\b|ls\b)',r'\1',k) if re.search('[aouAOU]e',k) and not HEB.search(k) else k
        if r!=k: add(r)
    return ks
norm=lambda s:re.sub(r'[^a-zäöüß]','',plain(s).lower())

# ---------- Einlesen ----------
B=[json.load(open(f'{J}/b{i}.json',encoding='utf-8'))['artikel'] for i in range(1,6)]
ZIEL={}
for A in B:
    for a in A:
        for x in a['such']: ZIEL.setdefault(norm(x),schreib(a['stichwort']))
# Familienname allein führt zu allen Artikeln dieses Namens; Vorname („Akiba“) nur, wenn ihn ein einziger Artikel trägt
VOR=collections.defaultdict(set); ALLE=collections.defaultdict(set); FAM=set()
for A in B:
    for a in A:
        h=schreib(a['stichwort']); ALLE[norm(re.split(r'[\s,(]',h)[0])].add(h); m=re.match(r'([^\s,(]+) (?:ben|bar|ibn|der|von|aus|ha) ',h)
        if m: VOR[norm(m.group(1))].add(h)
        if ',' in h: FAM.add(norm(h.split(',')[0])); ZIEL.setdefault(norm(h.split(',')[0]),re.sub(r'\s*\([^)]*\)','',h.split(',')[0]).strip())
for k,z in VOR.items():
    if len(ALLE[k])==1: ZIEL.setdefault(k,next(iter(z)))
for k in ('simcha','kalonymos','jehudaj','elimelech','abner'): # auch andere dieses Namens
    if k in ALLE and k in VOR: ZIEL.pop(k,None)
for k,z in {'akiba':'Akiba ben Josef','hillel':'Hillel I.','philo':'Philo(n) von Alexandrien'}.items(): ZIEL[k]=z
ZIEL.pop('',None); ZIEL.pop('berab',None)
def ziel(q):
    q=re.sub(r'\s*\($','',q)
    n=norm(q)
    if len(n)<3: return None
    if n in ZIEL: return ZIEL[n]
    for e in ('s','es','n','en','e','er'): # Beugung: „Propheten“, „Tempels“
        if q[:1].isupper() and n.endswith(e) and len(n)-len(e)>3 and n[:-len(e)] in ZIEL and (e=='s' or n[:-len(e)] not in FAM): return ZIEL[n[:-len(e)]]
    for e in ('n','en','e','s'):
        if q[:1].isupper() and len(n)>4 and n+e in ZIEL and n+e not in FAM: return ZIEL[n+e]

# ---------- Text -> HTML ----------
nv=collections.Counter()
def verweise(s):
    """„*Wort“ im Druck verweist auf den Artikel dieses Namens"""
    out=[]; i=0
    for m in re.finditer(r'\*(?=(?:[„(])?(?:<[big]>)?([^\W\d_][\w·\-’]*(?: \(?[A-ZÄÖÜ][\w·\-]*){0,3}))',s):
        if m.start()<i: continue
        w=m.group(1).split(' ')
        for k in range(len(w),0,-1):
            q=' '.join(w[:k]); z=ziel(q)
            if z:
                b=m.start(1); out.append(s[i:m.start()]+s[m.end():b]+f'\x03{z}\x04{q}\x05'); i=b+len(q); nv['*']+=1; break
        else: nv['* offen']+=1
    return ''.join(out)+s[i:]
def inline(s):
    s=esc(verweise(s)); s=re.sub(r'&lt;(/?)(b|i|sup|sub)&gt;',r'<\1\2>',s)
    s=s.replace('&lt;g&gt;','<span class="ejs">').replace('&lt;/g&gt;','</span>')
    s=re.sub('\x03([^\x04]*)\x04([^\x05]*)\x05',r'<a class="dref" data-q="\1">\2</a>',s)
    return re.sub(r'\s?\[\?\]','<sup class="ejq" title="Lesung unsicher">?</sup>',s)
bilder=set(); weg=[]
def koerper(T):
    out=[]; tab=[]
    def zu():
        if tab: out.append('<table class="ejt">'+''.join('<tr>'+''.join(f'<td>{inline(c.strip())}</td>' for c in r)+'</tr>' for r in tab)+'</table>'); tab.clear()
    for t in T:
        if t['t']=='tab': tab.append(t['x']); continue
        zu()
        if t['t']=='p': out.append(f'<div class="dl ejp">{inline(t["x"])}</div>')
        elif t['t']=='lit': out.append(f'<div class="dl ejp jll">{inline(t["x"])}</div>')
        elif t['t']=='bild':
            cap=t['x'] or ''
            if t['datei'] in KEINBILD or 'Bernstein-Wischnitzer' in cap: weg.append((t['datei'],ohne(cap))); continue
            f=re.sub(r'\.jpg$','.webp',t['datei']); bilder.add((t['datei'],f))
            tf=re.search(r'Tafel [IVXLC]+(?: u\. [IVXLC]+)?',t.get('tafel') or ''); c=(esc(tf.group())+'. ' if tf else '')+inline(cap)
            out.append(f'<figure class="ejb"><img src="bundled/juedisches-lexikon/{f}" alt="{esc(ohne(cap))[:200]}" loading="lazy">'+(f'<figcaption>{c.strip()}</figcaption>' if c.strip() else '')+'</figure>')
    zu(); return ''.join(out)
def stand(kz):
    """strengster Verfasser zählt: geschützt vor ungeklärt vor frei"""
    A=[AUT[c] for c in kz['verfasser']]
    js=[a['tod'] for a in A if isinstance(a['tod'],int)]
    if js and max(js)+71>STICHJAHR: return 'g'
    return 'u' if any(a['tod'] is None for a in A) or not A else 'f'
def leute(kz): return [AUT[c] for c in kz['verfasser']]
def fuss(kz):
    if not kz: return ''
    A=leute(kz); k=' · '.join(x for x in (ohne(kz['red'] or ''),ohne(kz['vf'] or '')) if x)
    kopf=f'<div class="dl ejk"><span title="Kürzel im Druck">{esc(k)}</span>'
    if kz['verfasser']==['Red.']: return kopf+' – Redaktion <span class="ejn" data-ej="u">Verfasser nicht genannt: Schutzfrist ungeklärt</span></div>'
    n=[esc(a['name'])+(f' (<span data-ej="d">gest.</span> {a["tod"]})' if isinstance(a['tod'],int) else '') for a in A if a['name']]
    return kopf+(' – '+' / '.join(n) if n else '')+(' <span class="ejn" data-ej="u">Todesjahr nicht ermittelt: Schutzfrist ungeklärt</span>' if stand(kz)=='u' else '')+'</div>'

heads,keys,htm,probe,stat=[],[],[],[],collections.Counter()
for v,A in zip(BAND,B):
    for a in A:
        teile=[]; cur=[]
        for t in a['teile']:
            if t['t']=='kz':
                if not cur and teile and not teile[-1][1]: teile[-1][1]=t
                else: teile.append([cur,t]); cur=[]
            else: cur.append(t)
        if cur: teile.append([cur,None])
        st=[stand(k) if k else None for _,k in teile]
        # Abschnitte ohne Kürzel nehmen den Stand des folgenden gezeichneten Abschnitts an (sonst: des vorigen)
        for i in range(len(st)):
            if st[i] is None:
                j=next((j for j in range(i+1,len(st)) if teile[j][1]),None)
                if j is None: j=next((j for j in range(i-1,-1,-1) if teile[j][1]),None)
                st[i]=stand(teile[j][1]) if j is not None else 'v'
                teile[i].append(teile[j][1] if j is not None else None)
        h=schreib(a['stichwort']); out=[]
        for i,x in enumerate(teile):
            T,k=x[0],x[1]
            if st[i]=='g':
                q=k or x[2]; L=[y for y in leute(q)]; tod=max(y['tod'] for y in L if isinstance(y['tod'],int))
                p=next((ohne(y['x']) for y in T if y['t']=='p'),'')
                m=re.match(r'(\d+)\.\s*<b>([^<]{2,60}?)[,.:]?</b>',next((y['x'] for y in T if y['t']=='p'),'')) if i else None
                was=esc(h) if i==0 else esc(f'{m.group(1)}. {m.group(2)}') if m else 'Abschnitt'
                z=f'<div class="dl ejg"><b>{was}</b> – <span data-ej="g">Text noch geschützt</span> · {esc(" / ".join(y["name"] for y in L if y["name"]))} (<span data-ej="d">gest.</span> {tod}) · <span data-ej="f">frei ab</span> 1.1.{tod+71}</div>'
                if not (out and out[-1]==z): out.append(z)
                probe+=[ohne(y['x'] if isinstance(y['x'],str) else ' '.join(y['x'])) for y in T if y['t'] in('p','tab')]
            else: out.append(koerper(T)+fuss(k))
        s=set(st); stat['verweis' if s=={'v'} else 'gemischt' if 'g' in s and len(s)>1 else 'geschützt' if 'g' in s else 'ungeklärt' if 'u' in s else 'frei']+=1
        he=[x for x in a['such'] if HEB.search(x)]
        ort=f'Bd. {v}, Sp. {a["spalte"]}' if a['spalte'] else f'Bd. {v}, Beilage'
        heads.append([h]+he[:2]); keys.append(schluessel(a['such'])); htm.append(f'<div class="dl dl-src">Jüdisches Lexikon, {ort}</div>'+''.join(out))
ab=json.load(open(f'{J}/abk.json',encoding='utf-8'))
heads.append(['Abkürzungen (Jüdisches Lexikon)']); keys.append(['Abkürzungen (Jüdisches Lexikon)','Jüdisches Lexikon, Abkürzungen'])
htm.append('<div class="dl dl-src">Jüdisches Lexikon, Bd. I, Abkürzungsregister</div><table class="ejt">'+''.join('<tr>'+''.join(f'<td>{inline(c.replace("*",""))}</td>' for c in r)+'</tr>' for r in ab)+'</table>')
if '--bilder' in sys.argv:
    from PIL import Image
    os.makedirs(BILD,exist_ok=True); soll={f for _,f in bilder}
    for f in os.listdir(BILD):
        if f not in soll: os.remove(f'{BILD}/{f}')
    for src,f in sorted(bilder):
        if os.path.exists(f'{BILD}/{f}'): continue
        im=Image.open(f'{J}/img/{src}').convert('RGB'); im.thumbnail((900,1150))
        hs=im.convert('HSV').resize((60,60)).getchannel('S'); bunt=sum(x>110 for x in hs.get_flattened_data())>500
        (im if bunt else im.convert('L')).save(f'{BILD}/{f}','WEBP',quality=45,method=6)
json.dump({'name':NAME,'indexLang':'German','contentsLang':'German','heads':heads,'keys':keys,'html':htm},open(f'{J}/roh.json','w',encoding='utf-8'),ensure_ascii=False)
json.dump(probe,open(f'{J}/schutzprobe.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(heads),dict(stat),len(bilder),'Bilder; weggelassen:',weg,dict(nv))
if '--nur-roh' not in sys.argv: subprocess.run(['node',os.path.join(HERE,'links.cjs'),f'{J}/roh.json'],check=True)
