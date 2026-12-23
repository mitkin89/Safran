#!/usr/bin/env python3
"""Sefarias Verknüpfungen (links0–16.csv aus dem Export) auf die Bücher beschränkt, die Safran im Browser enthält, in beide Richtungen.
Aufruf: verknuepfungen.py <Ordner mit links-links*.csv.zip>  ->  verknuepfungen-0…7.tsv.gz: „#Buch“, dann Stelle, Gegenstelle, Art, Kategorie (wie links.js)"""
import zipfile,csv,io,glob,json,collections,gzip,re,os,sys
csv.field_size_limit(10**9); H=os.path.dirname(os.path.abspath(__file__))
T={x['title'] for x in json.load(open(H+'/../../app/bundled/manifest.json'))['items']}|{x['title'] for x in json.load(open(H+'/kommentare/index.json'))}
per=collections.defaultdict(set)
for f in glob.glob(sys.argv[1]+'/links-links[0-9]*.csv.zip'):
    zf=zipfile.ZipFile(f)
    for r in csv.reader(io.TextIOWrapper(zf.open(zf.namelist()[0]),'utf-8')):
        if len(r)<7 or not r[3] or not r[4]: continue
        if r[3] in T: per[r[3]].add((r[0][len(r[3]):].strip(),r[1],r[2],r[6]))
        if r[4] in T: per[r[4]].add((r[1][len(r[4]):].strip(),r[0],r[2],r[5]))
B=sorted(per); N=8; g=0
for i in range(N):
    with gzip.GzipFile(f'{H}/verknuepfungen-{i}.tsv.gz','wb',9,mtime=0) as f:
        for b in B[i::N]: f.write(('#'+b+'\n'+'\n'.join('\t'.join(x) for x in sorted(per[b]))+'\n').encode())
    g+=os.path.getsize(f'{H}/verknuepfungen-{i}.tsv.gz')
print(len(B),'Bücher',sum(map(len,per.values())),'Zeilen',g/1e6,'MB gepackt')
