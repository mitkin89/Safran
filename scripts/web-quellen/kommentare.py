#!/usr/bin/env python3
"""Holt Kommentare und Targume zum Tanach mit freier englischer Übersetzung samt hebräischem Text (Raschi, auch zum Talmud, Radak und Ibn Esra vollständig, auch ohne Übersetzung) aus der eigenen Sefaria-Kopie
(github.com/mitkin89/sefaria-mirror) für Safran im Browser. Aufruf: kommentare.py <Ordner mit catalog.tsv, archives.tsv und zip/>
Ergebnis: kommentare/<Nr>.json.gz und kommentare/index.json (Titel, Sprache, Fassung, Lizenz, Kategorien).
Nur Fassungen mit freier Lizenz (gemeinfrei, CC0, CC BY, CC BY-SA, CC BY-NC); beim hebräischen Text alter Autoren (vor 1800) auch solche, deren Digitalisat
bei Sefaria keine Lizenzangabe trägt. Je Werk die vollständigste Fassung je Sprache, englisch auch eine zweite, wenn sie ähnlich umfangreich ist."""
import csv,collections,json,re,os,sys,zipfile,gzip,urllib.request,urllib.parse,hashlib
D=sys.argv[1]; H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'kommentare'); RAW='https://raw.githubusercontent.com/mitkin89/sefaria-mirror/main/'
W="Rashi|Ramban|Ibn Ezra|Ibn Ezra HaKatzar|Second Version of Ibn Ezra|Rabbeinu Bahya|Or HaChaim|Kli Yakar|Siftei Chakhamim|Malbim|Tur HaArokh|Chizkuni|Radak|Sforno|Rashbam|Da'at Zekenim|Haamek Davar|Abarbanel|Abarbanel on Torah|Shadal|Rabbeinu Chananel|Metzudat David|Metzudat Zion|Kitzur Ba'al HaTurim|Alshekh on Torah|Bekhor Shor|Ralbag|Ralbag on Torah|HaKtav VeHaKabalah|Meshekh Chokhmah|Gur Aryeh|Saadia Gaon|Rav Hirsch on Torah|Tze'enah Ure'enah|Targum Jonathan|Onkelos Genesis|Onkelos Exodus|Onkelos Leviticus|Onkelos Numbers|Onkelos Deuteronomy|Targum Jerusalem|Aramaic Targum|Ezra ben Solomon".split('|')
FREE={'Public Domain','PD','CC0','CC-BY','CC-BY-SA','CC-BY-NC'}; ALT={'Radak','Abarbanel','Abarbanel on Torah','Ralbag','Ralbag on Torah','Metzudat David','Metzudat Zion','Ibn Ezra','Rashi','Saadia Gaon','Ibn Ezra HaKatzar','Second Version of Ibn Ezra'}
VOLL={'Rashi','Radak','Ibn Ezra','Ibn Ezra HaKatzar','Second Version of Ibn Ezra'} # vollständig, auch ohne englischen Text
NEIN=re.compile('McCaul') # christliche Streitschrift
name=lambda t:t if t.startswith('Onkelos') else re.split(r' on (?!Torah$)|, | to ',t)[0]
R=[r for r in csv.DictReader(open(D+'/catalog.tsv'),delimiter='\t',quoting=csv.QUOTE_NONE) if re.match(r'json/Tanakh/(Acharonim on Tanakh|Rishonim on Tanakh|Targum)/|json/Talmud/Bavli/Rishonim on Talmud/Rashi/',r['path']) and not r['path'].endswith('/merged.json') and not NEIN.search(r['versionTitle'])]
by=collections.defaultdict(lambda:collections.defaultdict(list))
for r in R:
    n=name(r['title'])
    if n in W: k='de' if '[de]' in r['versionTitle'] else 'fr' if re.search(r'\[(?!de)[a-z]{2}\]',r['versionTitle']) else r['language']; by[r['title']][k].append(r)
def z(r):
    p=D+'/zip/'+os.path.basename(r['archive'])
    if not os.path.exists(p): print('lade',r['archive'],r['size'],flush=True); open(p+'.t','wb').write(urllib.request.urlopen(RAW+urllib.parse.quote(r['archive']),timeout=120).read()); os.rename(p+'.t',p)
    zf=zipfile.ZipFile(p); m=[x for x in zf.namelist() if x==r['path'] or x.endswith('/'.join(r['path'].split('/')[-3:]))]
    return json.loads(zf.read(m[0]))
leer=lambda t: sum(leer(x) for x in (t.values() if isinstance(t,dict) else t)) if isinstance(t,(list,dict)) else len(str(t or ''))
os.makedirs(H,exist_ok=True); idx=[]; tot=0
for t in sorted(by):
    v=by[t]; frei=lambda k:sorted((r for r in v[k] if r['license'] in FREE),key=lambda r:-int(r['size']))
    en=frei('en'); en=[r for i,r in enumerate(en) if i==0 or (i==1 and int(r['size'])>.5*int(en[0]['size']))]; en=[r for r in en if int(r['size'])>1500]
    de=frei('de')[:1]
    if not en and not de and name(t) not in VOLL: continue
    he=frei('he')[:1] or (sorted(v['he'],key=lambda r:-int(r['size']))[:1] if name(t) in ALT else [])
    for k,rs in (('he',he),('en',en),('de',de)):
        for r in rs:
            d=z(r); n=leer(d['text'])
            if n<300 and not (name(t) in VOLL and k=='he'): continue
            for q in ('versionTitleInHebrew','status','digitizedBySefaria','actualLanguage','languageFamilyName','isBaseText','isSource','isPrimary','direction','priority','shortVersionTitle','heCategories','schema_'): d.pop(q,None)
            b=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode(); f=hashlib.sha1((t+k+d['versionTitle']).encode()).hexdigest()[:12]
            with gzip.GzipFile(f'{H}/{f}.json.gz','wb',9,mtime=0) as g: g.write(b)
            tot+=os.path.getsize(f'{H}/{f}.json.gz'); idx.append(dict(f=f,title=t,heTitle=d.get('heTitle',''),kind='de' if k=='de' else k,versionTitle=d['versionTitle'],license=r['license'] or 'unknown',categories=d.get('categories') or ['Tanakh','Commentary']))
json.dump(idx,open(H+'/index.json','w'),ensure_ascii=False,indent=0); print(len(idx),'Fassungen',len({x['title'] for x in idx}),'Titel',tot/1e6,'MB'); print(collections.Counter((name(x['title']),x['kind']) for x in idx)); print([x['title']+'|'+x['versionTitle'] for x in idx if x['license'] in('unknown','')][:60])
