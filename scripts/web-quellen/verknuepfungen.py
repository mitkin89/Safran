#!/usr/bin/env python3
"""Sefarias Verknüpfungen (links0–16.csv aus dem Export) auf die Bücher beschränkt, die Safran im Browser enthält, in beide Richtungen.
Aufruf: verknuepfungen.py <Ordner mit links-links*.csv.zip oder links*.csv> [rabbinisch|weitere]  ->  verknuepfungen-0…7.tsv.gz
(mit „rabbinisch“ nur die Bücher aus rabbinisch/, die dort noch fehlen: verknuepfungen-r0…5.tsv.gz; ebenso mit „weitere“: verknuepfungen-w0…5.tsv.gz): „#Buch“, dann Stelle, Gegenstelle, Art, Kategorie (wie links.js)"""
import zipfile,csv,io,glob,json,collections,gzip,re,os,sys
csv.field_size_limit(10**9); H=os.path.dirname(os.path.abspath(__file__))
T={x['title'] for x in json.load(open(H+'/../../app/bundled/manifest.json'))['items']}|{x['title'] for x in json.load(open(H+'/kommentare/index.json'))}
R=sys.argv[2] if len(sys.argv)>2 else ''; I=lambda d:{x['title'] for x in json.load(open(f'{H}/{d}/index.json'))}
if R: T=I(R)-T-(I('rabbinisch') if R=='weitere' else set())
if R=='weitere': T|={'Kuzari'} # in Safran „Sefer Kuzari“, benannt beim Bauen
per=collections.defaultdict(set)
def lies(f):
    if f.endswith('.csv'): return open(f,encoding='utf-8',newline='')
    zf=zipfile.ZipFile(f); return io.TextIOWrapper(zf.open(zf.namelist()[0]),'utf-8')
for f in glob.glob(sys.argv[1]+'/links-links[0-9]*.csv.zip') or glob.glob(sys.argv[1]+'/links[0-9]*.csv'):
    for r in csv.reader(lies(f)):
        if len(r)<7 or not r[3] or not r[4]: continue
        if r[3] in T: per[r[3]].add((r[0][len(r[3]):].strip(),r[1],r[2],r[6]))
        if r[4] in T: per[r[4]].add((r[1][len(r[4]):].strip(),r[0],r[2],r[5]))
B=sorted(per); N=6 if R else 8; V=R[:1]; g=0
for i in range(N):
    with gzip.GzipFile(f'{H}/verknuepfungen-{V}{i}.tsv.gz','wb',9,mtime=0) as f:
        for b in B[i::N]: f.write(('#'+b+'\n'+'\n'.join('\t'.join(x) for x in sorted(per[b]))+'\n').encode())
    g+=os.path.getsize(f'{H}/verknuepfungen-{V}{i}.tsv.gz')
print(len(B),'Bücher',sum(map(len,per.values())),'Zeilen',g/1e6,'MB gepackt')
