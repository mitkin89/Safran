"""JPS 1985 zu Propheten und Schriften als Lesetext für die Webfassung (© Jewish Publication Society, bei Sefaria CC BY-NC), aus der eigenen Sefaria-Kopie.
Aufruf: jps_nach.py <Arbeitsordner mit zip/>. Fußnoten mit Bezug zum Neuen Testament fallen weg (sefaria.clean)."""
import json,gzip,os,sys,zipfile,urllib.request
from sefaria import D,RAW,clean,raus
H=os.path.dirname(os.path.abspath(__file__)); os.makedirs(D+'/zip',exist_ok=True)
B={'Prophets':['Joshua','Judges','I Samuel','II Samuel','I Kings','II Kings','Isaiah','Jeremiah','Ezekiel','Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi'],
 'Writings':['Psalms','Proverbs','Job','Song of Songs','Ruth','Lamentations','Ecclesiastes','Esther','Daniel','Ezra','Nehemiah','I Chronicles','II Chronicles']}
out={}
for t,bs in B.items():
    n=f'json-Tanakh-{t}.zip'; p=f'{D}/zip/{n}'
    if not os.path.exists(p):
        open(p+'.t','wb').write(urllib.request.urlopen(RAW+'archives/'+n,timeout=300).read()); os.rename(p+'.t',p)
    z=zipfile.ZipFile(p)
    for b in bs:
        m=[x for x in z.namelist() if f'/{b}/English/Tanakh The Holy Scriptures, published by JPS' in x.replace('_ ',' ').replace(':','')]; assert len(m)==1,(b,m)
        out[b]=clean(json.loads(z.read(m[0]))['text'],b)
with gzip.GzipFile(H+'/jps1985-nach.json.gz','wb',mtime=0) as f: f.write(json.dumps(out,ensure_ascii=False,separators=(',',':')).encode())
print({b:[len(v),sum(map(len,v))] for b,v in out.items()},'Fußnoten entfernt:',dict(raus))
