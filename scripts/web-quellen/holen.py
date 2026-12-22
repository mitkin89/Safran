#!/usr/bin/env python3
"""Holt einmalig, was der Webfassung noch fehlt, aus der eigenen Sefaria-Kopie (github.com/mitkin89/sefaria-mirror, Stand 30.11.2026)
und legt es gepackt neben dieses Skript. Aufruf: holen.py <Ordner mit den ZIP-Archiven>
Raschi zu Genesis deutsch (Bamberger 1922, hg. Igor Itkin), Raschi hebräisch („On Your Way“), JPS 1917: alle gemeinfrei; JPS 1985: CC BY-NC.
links.tsv: Verse der Tora -> Midrasch, Mischna, Talmud nach Sefarias Verknüpfungen."""
import sys,zipfile,json,gzip,csv,io,os,re,glob
D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); B=['Genesis','Exodus','Leviticus','Numbers','Deuteronomy']
def put(name,data): 
    with gzip.GzipFile(f'{H}/{name}.gz','wb',mtime=0) as f: f.write(data.encode())
def lies(z,teil): 
    n=[x for x in z.namelist() if teil in x.replace('_ ',' ').replace(':','')]; assert len(n)==1,(teil,n); return json.loads(z.read(n[0]))['text']
R=zipfile.ZipFile(f'{D}/json-Tanakh-Rishonim-on-Tanakh.zip'); T=zipfile.ZipFile(f'{D}/json-Tanakh-Torah.zip'); J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
put('rashi-genesis-de.json',J(lies(R,'Rashi on Genesis/English/Raschis Pentateuchkommentar')))
put('rashi-he.json',J({b:lies(R,f'Rashi on {b}/Hebrew/On Your Way') for b in B}))
put('jps1917.json',J({b:lies(T,f'/{b}/English/The Holy Scriptures A New Translation') for b in B}))
put('jps1985.json',J({b:lies(T,f'/{b}/English/Tanakh The Holy Scriptures, published by JPS') for b in B})) # © JPS, bei Sefaria CC BY-NC
V=re.compile(r'^(Genesis|Exodus|Leviticus|Numbers|Deuteronomy) (\d+):(\d+)(?:-(\d+))?$'); ok=re.compile(r'^(Bereshit|Shemot|Vayikra|Bamidbar|Devarim) Rabbah|^Mekhilta DeRabbi Yishmael|^Sifra|^Sifrei|^Mishnah [A-Z](?!.* on )|^Pesikta D|^Midrash (Tehillim|Mishlei|Shmuel)'); out=set()
for f in glob.glob(f'{D}/links-links[0-9]*.csv.zip'):
    z=zipfile.ZipFile(f)
    for r in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]),'utf-8')):
        for a,b,t,k in ((r['Citation 1'],r['Citation 2'],r['Text 2'],r['Category 2']),(r['Citation 2'],r['Citation 1'],r['Text 1'],r['Category 1'])):
            m=V.match(a)
            if not m or not (ok.match(t) or k=='Talmud' and re.match(r'^[A-Z][A-Za-z \']+ \d+[ab]:',b)) or re.search(r' on | to |Rif |Cohen|Introduction|Mishneh|Minor',t): continue
            v1,v2=int(m[3]),int(m[4] or m[3])
            if v2-v1>6: continue
            for v in range(v1,v2+1): out.add((B.index(m[1]),int(m[2]),v,b))
put('links.tsv',''.join(f'{B[b]} {c}:{v}\t{x}\n' for b,c,v,x in sorted(out)))
print(len(out))
