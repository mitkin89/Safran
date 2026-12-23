"""Gemeinsames für rabbinisch.py und weitere.py: Dateien aus der eigenen Sefaria-Kopie holen, Fußnoten mit Bezug zum Neuen Testament entfernen."""
import json,re,os,sys,zipfile,urllib.request,urllib.parse,collections
D=sys.argv[1]; RAW='https://raw.githubusercontent.com/mitkin89/sefaria-mirror/main/'
FREE={'Public Domain','PD','CC0','CC-BY','CC-BY-SA','CC-BY-NC'}
FREMD=re.compile(r'\[(?!de\])[a-z]{2}\]\s*$'); NT=re.compile(r'\b(New Testament|N\. ?T\.|Neue[ns]? Testaments?|Jesus|Jesu\b|Christ(?!ian[a-z]* era)|Christian|christlich|Christen(?:tum|heit)?|Gospels?|Evangeli|Matth(?:ew|\.|äus)\s*\d|Luke\s+\d|Romans\s+\d|Corinthians|Galatians|Revelation\s+\d)')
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
