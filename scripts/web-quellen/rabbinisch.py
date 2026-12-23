#!/usr/bin/env python3
"""Holt die rabbinischen Texte für Safran im Browser aus der eigenen Sefaria-Kopie (github.com/mitkin89/sefaria-mirror):
Bavli (vokalisiert, Goldschmidt, William Davidson), kleine Traktate, Jeruschalmi und Midraschim. Aufruf: rabbinisch.py <Ordner mit catalog.tsv und zip/>
Ergebnis: rabbinisch/<Nr>.json.gz und rabbinisch/index.json. Nur Fassungen mit freier Lizenz; ohne Lizenzangabe allein der Abdruck gemeinfreier Vorlagen (OHNE).
Kommentare zum Midrasch, moderne Werke und Doppelausgaben bleiben weg. Fußnoten und Anmerkungen mit Bezug zum Neuen Testament werden entfernt."""
import csv,json,re,os,sys,zipfile,gzip,urllib.request,urllib.parse,hashlib,collections
D=sys.argv[1]; H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'rabbinisch'); RAW='https://raw.githubusercontent.com/mitkin89/sefaria-mirror/main/'
FREE={'Public Domain','PD','CC0','CC-BY','CC-BY-SA','CC-BY-NC'}
OHNE={('Sifra','Venice 1545'),('Midrash Mishlei','מדרש משלי - שלמה באבער')} # Venedig 1545; Buber, Wilna 1893
WEG=re.compile(r'^(Beur|Par Echad|Notes and|Buber footnotes|Footnotes on|Meir Ayin|Vilna Gaon|Yaakov Emden|Chafetz Chaim|Ra.avad|Chid|Etz Yosef|Matnot|Maharzu|Mishnat DeRabbi Eliezer on|Perush|Rashi on|Yedei|Yefeh|Learning to|Sifrei Zuta; |Ruth Rabbah \(Lerner|Ein Yaakov$|Midrash Yelamdenu)')
NOT_EN={'Pirke de Rabbi Eliezer, trans. and annotated'} # Anmerkungen verweisen auf das NT; die Ausgabe ohne Anmerkungen gibt es auch
FREMD=re.compile(r'\[(?!de\])[a-z]{2}\]\s*$'); NT=re.compile(r'\b(New Testament|N\. ?T\.|Neue[ns]? Testaments?|Jesus|Jesu\b|Christ(?!ian[a-z]* era)|Christian|christlich|Christen(?:tum|heit)?|Gospels?|Evangeli|Matth(?:ew|\.|äus)\s*\d|Luke\s+\d|Romans\s+\d|Corinthians|Galatians|Revelation\s+\d)')
A=[r for r in csv.DictReader(open(D+'/catalog.tsv'),delimiter='\t',quoting=csv.QUOTE_NONE) if re.match(r'json/(Midrash/(Aggadah|Halakhah)/|Talmud/Bavli/(Seder|Minor)|Talmud/Yerushalmi/Seder)',r['path']) and not r['path'].endswith('/merged.json') and not WEG.match(r['title'])]
own=collections.defaultdict(set)
for x in json.load(open(H+'/../../../app/bundled/manifest.json'))['items']: own[x['title']].add((x['kind'],x['versionTitle']))
by=collections.defaultdict(list)
for r in A: by[r['title']].append(r)
Z={}
def z(r):
    p=D+'/zip/'+os.path.basename(r['archive'])
    if not os.path.exists(p): print('lade',r['archive'],flush=True); open(p+'.t','wb').write(urllib.request.urlopen(RAW+urllib.parse.quote(r['archive']),timeout=300).read()); os.rename(p+'.t',p)
    if p not in Z: Z[p]=zipfile.ZipFile(p)
    n=Z[p].namelist(); m=[x for x in n if x==r['path']] or [x for x in n if x.endswith('/'.join(r['path'].split('/')[-3:]))]
    return json.loads(Z[p].read(m[0]))
raus=collections.Counter()
def clean(t,k):
    if isinstance(t,dict): return {a:clean(b,k) for a,b in t.items()}
    if isinstance(t,list): return [clean(x,k) for x in t]
    if not isinstance(t,str) or '<i class="footnote"' not in t or not NT.search(t): return t
    # Fußnote = <sup class="footnote-marker">n</sup><i class="footnote">…</i>, innen dürfen weitere <i> stehen
    out='';i=0
    for m in re.finditer(r'(<sup class="footnote-marker">[^<]*</sup>)?\s*<i class="footnote">',t):
        if m.start()<i: continue
        d=1;j=m.end()
        for n in re.finditer(r'<(/?)i\b[^>]*>',t[j:]):
            d+=-1 if n[1] else 1
            if d==0: e=j+n.end(); break
        else: break
        if NT.search(t[m.start():e]): out+=t[i:m.start()]; i=e; raus[k]+=1
    return out+t[i:]
leer=lambda t: sum(leer(x) for x in (t.values() if isinstance(t,dict) else t)) if isinstance(t,(list,dict)) else len(str(t or ''))
os.makedirs(H,exist_ok=True); [os.remove(H+'/'+f) for f in os.listdir(H)]; idx=[]; tot=0; rest=collections.Counter()
for t in sorted(by):
    v=[r for r in by[t] if not FREMD.search(r['versionTitle']) and (r['license'] in FREE or (t,r['versionTitle']) in OHNE)]
    size=lambda r:-int(r['size']); bavli='Bavli/Seder' in by[t][0]['path']; wahl=[]
    he=sorted((r for r in v if r['language']=='he'),key=size)
    if bavli: he=[r for r in he if 'Vocalized Aramaic' in r['versionTitle']]
    if 'Midrash Rabbah/' in by[t][0]['path']: he=[r for r in he if r['versionTitle']=='Midrash Rabbah -- TE'] or he
    if t=='Avot DeRabbi Natan': he=[r for r in he if 'Vilna' in r['versionTitle']]
    if he: wahl.append(('he',he[0]))
    de=sorted((r for r in v if 'Goldschmidt' in r['versionTitle']),key=size) if bavli else []
    if de and ('de',de[0]['versionTitle']) not in own[t]: wahl.append(('de',de[0]))
    en=sorted((r for r in v if r['language']=='en' and '[de]' not in r['versionTitle'] and not re.search('Wünsche|Deutsche|deutsch',r['versionTitle']) and not any(r['versionTitle'].startswith(x) for x in NOT_EN)),key=size)
    if t in('Midrash Tanchuma',): en=[r for r in en if 'Berman' in r['versionTitle']]
    if bavli: en=[r for r in en if r['versionTitle'].startswith('William Davidson')]
    if en and int(en[0]['size'])>8000 and (not he or int(en[0]['size'])>.12*int(he[0]['size'])): wahl.append(('en',en[0]))
    for k,r in wahl:
        if not he or (k,r['versionTitle']) in own[t]: continue # nur Werke mit Originaltext; Mitgeliefertes nicht doppelt
        d=z(r)
        if t=='Otzar Midrashim': d['text'].pop('Aggada of Shimon Kippa',None) # Petrus-Legende
        d['text']=clean(d['text'],t+'|'+k)
        def zahl(x):
            if isinstance(x,(list,dict)):
                for y in (x.values() if isinstance(x,dict) else x): zahl(y)
            elif isinstance(x,str) and NT.search(x): rest[t+'|'+k]+=1
        zahl(d['text'])
        for q in ('versionTitleInHebrew','status','digitizedBySefaria','actualLanguage','languageFamilyName','isBaseText','isSource','isPrimary','direction','priority','shortVersionTitle','heCategories','schema_'): d.pop(q,None)
        b=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode(); f=hashlib.sha1((t+k+d['versionTitle']).encode()).hexdigest()[:12]
        with gzip.GzipFile(f'{H}/{f}.json.gz','wb',9,mtime=0) as g: g.write(b)
        tot+=os.path.getsize(f'{H}/{f}.json.gz'); idx.append(dict(f=f,title=t,heTitle=d.get('heTitle',''),kind=k,versionTitle=d['versionTitle'],license=r['license'] if r['license'] in FREE else 'Public Domain',categories=d.get('categories') or r['path'].split('/')[1:-3]))
json.dump(idx,open(H+'/index.json','w'),ensure_ascii=False,indent=0)
print(len(idx),'Fassungen',len({x['title'] for x in idx}),'Titel',round(tot/1e6,1),'MB'); print('Fußnoten entfernt',sum(raus.values()),raus.most_common(12)); print('bleibt im Text',sum(rest.values()),rest.most_common(40))
print('\n'.join(x['kind']+' '+x['title']+' | '+x['versionTitle'][:70] for x in idx if 'Seder' not in ' '.join(x['categories'])))
