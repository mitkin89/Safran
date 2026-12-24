#!/usr/bin/env python3
"""Weitere Texte für Safran im Browser aus der eigenen Sefaria-Kopie, wie rabbinisch.py: die hebräischen Fassungen zu den deutschen Texten (Mischne Tora, Kizzur,
More Newuchim, Kusari), Bartenura, Rambam und Tosafot Jom Tow zur Mischna, Tosafot zum Bavli, Schulchan Aruch, Tur und Sefer ha-Chinuch.
Aufruf: weitere.py <Ordner mit catalog.tsv und zip/>  ->  weitere/<Nr>.json.gz und weitere/index.json. Nur Fassungen mit freier Lizenz.
Hebräisch: die punktierte Ausgabe, sofern sie nicht deutlich weniger Abschnitte hat als die vollständigste. Der Tur ist aus den vier Bänden Wilna 1923 zusammengesetzt."""
import csv,json,re,os,sys,gzip,hashlib,collections
from sefaria import FREE,FREMD,NT,z,clean,raus
D=sys.argv[1]; H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'weitere'); ALS={'Kuzari':'Sefer Kuzari'} # so heißt der Kusari in Safran
WAHL=re.compile(r"json/(Halakhah/Mishneh Torah/.*\|Mishneh Torah, .*|Halakhah/.*\|(Kitzur Shulchan Arukh|Tur|Sefer HaChinukh|Shulchan Arukh, (Orach Chayim|Yoreh De'ah|Even HaEzer|Choshen Mishpat))|Jewish Thought/Rishonim/.*\|(Guide for the Perplexed|Kuzari)|Mishnah/.*\|(Bartenura|Rambam|Tosafot Yom Tov) on .*|Talmud/Bavli/.*\|Tosafot on [^,]*)$")
# Deutsche Fassungen, die Safran nicht selbst mitliefert (gemeinfrei): Wohlgemuth, Bernfeld, Goldschmidts Mischna und der deutsche Kommentar der Berliner Mischna
DEUTSCH=re.compile(r"json/(Tanakh/(Torah|Prophets|Writings)/.*(Wohlgemuth|Bernfeld)|Mishnah/Seder .*Goldschmidt\. 1929|.*Mischnajot mit deutscher Übersetzung und Erklärung.*\|German Commentary)")
own={}; os.makedirs(H,exist_ok=True); [os.remove(H+'/'+f) for f in os.listdir(H)]
for x in json.load(open(H+'/../../../app/bundled/manifest.json'))['items']: own.setdefault(x['title'],x)
by=collections.defaultdict(list); deu=[]
for r in csv.DictReader(open(D+'/catalog.tsv'),delimiter='\t',quoting=csv.QUOTE_NONE):
    if r['license'] in FREE and '[de]' in r['versionTitle'] and not r['path'].endswith('/merged.json') and DEUTSCH.match(r['path']+'|'+r['title']) and int(r['size'])>1500: deu.append(r)
    if r['license'] in FREE and not r['path'].endswith('/merged.json') and not FREMD.search(r['versionTitle']) and not re.search(r'\[jrb\]|in Arabic',r['versionTitle']) and WAHL.match(r['path']+'|'+r['title']) and not re.search(r' on Mishneh Torah',r['title']): by[r['title']].append(r)
def blatt(t): return [y for x in (t.values() if isinstance(t,dict) else t) for y in blatt(x)] if isinstance(t,(dict,list)) else [t] if isinstance(t,str) and t.strip() else []
idx=[]; tot=0
for t in sorted(by)+[x for x in sorted(deu,key=lambda x:(x['title'],x['versionTitle']))]:
  if isinstance(t,dict): # zwei Verweise auf Matthäus in Anmerkungen fallen weg
    ohne=lambda y: {k:ohne(v) for k,v in y.items()} if isinstance(y,dict) else [ohne(v) for v in y] if isinstance(y,list) else re.sub(r'(; s\.| \() ?Matth\. \d+, \d+(; Act\. \d+, \d+)?\)?','',y) if isinstance(y,str) else y
    d=z(t); d['text']=ohne(d['text']); wahl=[('de',t,d)]; t=t['title']
  else:
    v=[(r,z(r)) for r in by[t]]; he=[(r,d,blatt(d['text'])) for r,d in v if r['language']=='he']; wahl=[]
    if t=='Tur':
        teile=[(r,d) for r,d,_ in he if 'Vilna, 1923' in r['versionTitle']]; r,d=teile[0]; assert len(teile)==4
        d=dict(d,versionTitle='Vilna, 1923',text={k:max((x['text'][k] for _,x in teile),key=lambda y:len(blatt(y))) for k in d['text']}); wahl.append(('he',r,d))
    elif he:
        m=max(len(b) for *_,b in he); punkt=lambda b: sum(len(re.findall('[\u05b0-\u05bc]',x)) for x in b)>.1*sum(map(len,b))
        r,d,_=max((x for x in he if len(x[2])>=.95*m),key=lambda x:(punkt(x[2]),len(x[2]),'Torat' in x[0]['versionTitle'],-sum(map(len,x[2])))); wahl.append(('he',r,d))
    n=len(blatt(wahl[0][2]['text'])) if wahl else 0
    en=sorted(((r,d,len(blatt(d['text']))) for r,d in v if r['language']=='en' and '[de]' not in r['versionTitle'] and not re.search('Deutsche|deutsch',r['versionTitle'])),key=lambda x:-x[2])
    if en and wahl and en[0][2]>.3*n: wahl.append(('en',en[0][0],en[0][1]))
  for k,r,d in wahl:
      name=ALS.get(t,t); d['title']=name; d['text']=clean(d['text'],t+'|'+k)
      rest=[x for x in blatt(d['text']) if NT.search(x)]
      if rest: print('bleibt im Text',name,k,len(rest),[NT.search(x)[0] for x in rest][:4])
      for q in ('versionTitleInHebrew','status','digitizedBySefaria','actualLanguage','languageFamilyName','isBaseText','isSource','isPrimary','direction','priority','shortVersionTitle','heCategories','schema_'): d.pop(q,None)
      kat=own[name]['categories'] if name in own else d.get('categories') or r['path'].split('/')[1:-3]
      b=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode(); f=hashlib.sha1((name+k+d['versionTitle']).encode()).hexdigest()[:12]
      with gzip.GzipFile(f'{H}/{f}.json.gz','wb',9,mtime=0) as g: g.write(b)
      tot+=os.path.getsize(f'{H}/{f}.json.gz'); idx.append(dict(f=f,title=name,heTitle=own.get(name,{}).get('heTitle') or d.get('heTitle',''),kind=k,versionTitle=d['versionTitle'],license=r['license'],categories=kat))
json.dump(idx,open(H+'/index.json','w'),ensure_ascii=False,indent=0)
print(len(idx),'Fassungen',len({x['title'] for x in idx}),'Titel',round(tot/1e6,1),'MB; Fußnoten entfernt',sum(raus.values()),raus.most_common(8))
c=collections.Counter(('/'.join(x['categories'][:3]),x['kind'],x['versionTitle'][:50],x['license']) for x in idx); print('\n'.join(f'{n} {k}' for k,n in sorted(c.items())))
