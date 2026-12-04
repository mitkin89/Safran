#!/usr/bin/env python3
"""Baut app/anet-context.js aus docs/cos-tuat-kontext.json.
Datierung, Personen und Gottheiten zu COS- und TUAT-Texten, nur aus Einleitungen und Registern der Bände
(Belege stehen in docs/cos-tuat-kontext.json)."""
import json,re,pathlib
root=pathlib.Path(__file__).resolve().parents[3]
K=json.load(open(root/'docs/cos-tuat-kontext.json'))['texts']
SUBJ=json.load(open(root/'docs/cos-sachregister.json'))['texts']  # Stichwörter aus dem COS General Index
src=(root/'app/tuat-data.js').read_text()
T=json.loads(src[src.index('{'):src.rindex('}')+1])['t']
ad=(root/'app/anet-data.js').read_text()
DOCS=json.loads(ad[ad.index('{'):ad.rindex('}')+1])['docs']  # nur COS-Texte, die Safran zeigt
def rec(e, subj=()):
    names=lambda xs:[x.get('name_de') or x['name'] for x in xs]
    bands=lambda xs:sorted({x['src'].split(', S.')[0]+', '+x['src'].rsplit(', ',1)[1] for x in xs})  # z. B. „COS II, Register“, „TUAT.NF 3, Einleitung“
    ps,ds=e.get('persons',[]),e.get('deities',[])
    r=[e.get('date',''),e.get('date_src',''),names(ps),names(ds),', '.join(bands(ps+ds)),[x['name'] for x in subj]]
    if not r[5]: r.pop()
    return r if r[0] or r[2] or r[3] or len(r)>5 else None
out={'c':{},'t':{}}
for k in sorted(set(K)|set(SUBJ)):
    if k in DOCS:
        r=rec(K.get(k,{}),SUBJ.get(k,()))
        if r: out['c'][k]=r
byKey={}
for i,t in sorted(T.items(),key=lambda x:x[1][5]): byKey.setdefault(f'{t[0]} {t[1]}',i)  # bei gleicher Seite: der Text vor der Abschnittsüberschrift
for k,e in K.items():
    if k.startswith('TUAT') and k in byKey:
        r=rec(e)
        if r: out['t'][byKey[k]]=r
js=('// Datierung, Personen, Gottheiten und Stichwörter zu COS- und TUAT-Texten – nur Angaben aus Einleitung bzw. Register der Bände, keine Übersetzungen.\n'
    '// Erzeugt von tools/anet/build_context.py aus docs/cos-tuat-kontext.json (dort je Angabe Band, Seite und Art des Belegs).\n'
    '// c: COS-Nr. -> [Datierung, Beleg, Personen, Gottheiten, Register, Stichwörter aus dem COS General Index]; t: TUAT-Id -> [Datierung, Beleg, Personen, Gottheiten, Register]\n'
    'window.ANET_CTX='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
(root/'app/anet-context.js').write_text(js)
print(len(out['c']),len(out['t']),len(js))
