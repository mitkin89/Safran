#!/usr/bin/env python3
"""Josephus: Niese-Paragraphen (<sup>N</sup> im Clementz-Text) -> Stelle in Whistons Zählung (Buch:Kapitel:Abschnitt) -> app/josephus-niese.js.
Aufruf: python3 -I niese.py"""
import json,glob,os,re
HERE=os.path.dirname(os.path.abspath(__file__)); B=os.path.join(HERE,'../../bundled/own/')
out={}
for title in ['The Antiquities of the Jews','The War of the Jews','Against Apion','The Life of Flavius Josephus']:
    fs=glob.glob(B+title+'/de/*.json')
    if not fs: continue
    d=json.load(open(fs[0],encoding='utf8')); tx=d['text']; tx=tx.get('',tx) if isinstance(tx,dict) else tx
    m={}
    def walk(x,path):
        if isinstance(x,str):
            for n in re.findall(r'<sup>(\d+)</sup>',x):
                key=f'{path[0]}.{n}' if len(path)>=3 else n
                m.setdefault(key,':'.join(map(str,path)))
        elif isinstance(x,list):
            for i,y in enumerate(x,1): walk(y,path+[i])
    walk(tx,[])
    out[title]=m
    print(title,len(m))
open(os.path.join(HERE,'../../josephus-niese.js'),'w').write('// erzeugt von tools/josephus/niese.py – Josephus: „Buch.Paragraph“ nach Niese -> Buch:Kapitel:Abschnitt (Whiston), aus den Paragraphenzahlen im Clementz-Text\n(function () { const D = '+json.dumps(out,separators=(',',':'))+";\n  if (typeof module !== 'undefined' && module.exports) module.exports = D; else window.JosephusNiese = D; })();\n")
