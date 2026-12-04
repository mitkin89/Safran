"""Mishnah Berakhot in the reader's "→ Tosefta" / "→ Mischna" jumps (mishnah-tosefta-index.js).

build_tosefta.py skips Berakhot so that its reviewed pilot links (mishnah-textcrit-data.js) stay untouched.
This script computes only the index rows for Berakhot from the same Digital Mishnah alignment (pinned commit)
and Safran's own codex Vienna version, and inserts them into the existing index; nothing else is rewritten.

Usage: python3 build_tosefta_berakhot.py MISHNAH_DATA_CHECKOUT
"""
import sys,re,json
from pathlib import Path
import build_tosefta as B

TITLE='Mishnah Berakhot'

def textcrit_k():
    s=(B.ROOT/'mishnah-textcrit-data.js').read_text()
    j=s.index('window.MISHNAH_TEXTCRIT=')+len('window.MISHNAH_TEXTCRIT=')
    d,_=json.JSONDecoder().raw_decode(s[j:])
    return d['witnesses']['K']['units']

def rows(data):
    data=Path(data);VN=B.load_vienna(data);K=textcrit_k()
    MW={}
    for f in sorted((data/'mishnah/ref').glob('ref-*.xml')):MW.update(B.W.findall(f.read_text()))
    out=[]
    for f in sorted((data/'standoff/mtalignment').glob('mtalignment-1.1.*.xml'),key=lambda p:int(p.stem.split('.')[-1])):
        s=f.read_text()
        ptr={m.group(1):m.group(2).replace('#','').split() for m in re.finditer(r'<ptr xml:id="([^"]+)" target="([^"]+)"/>',s)}
        for lk in re.findall(r'<link target="([^"]+)"/>',s):
            a,b=[x.lstrip('#') for x in lk.split()]
            ok=lambda i:all(x.isdigit() for x in i.split('.')[1:6]) and len(i.split('.'))==6
            mids,tids=[i for i in ptr.get(a,[]) if ok(i)],[i for i in ptr.get(b,[]) if ok(i)]
            if mids and mids[0].startswith('ref-t'):mids,tids=tids,mids
            if not mids or not tids:continue
            refs=sorted({':'.join(i.split('.')[3:5]) for i in mids},key=lambda x:tuple(map(int,x.split(':'))))
            vpos=[VN['at'].get(i) for i in tids];vpos=[x for x in vpos if x]
            if not vpos:continue
            vt=vpos[0][0];vrefs=sorted({x[1] for x in vpos if x[0]==vt},key=lambda x:tuple(map(int,x.split(':'))))
            order=[i for ref in vrefs for i in VN['words'][(vt,ref)]];ix={w:k for k,w in enumerate(order)}
            ks=[ix[i] for i in tids if i in ix]
            if not ks:continue
            # Mishnah words -> Kaufmann (consonant alignment per mishnah), as in build_tosefta.py
            sk=[]
            for ref in refs:
                ids=[i for i in mids if ':'.join(i.split('.')[3:5])==ref]
                pre='.'.join(ids[0].split('.')[:5])+'.'
                allids=sorted([i for i in MW if i.startswith(pre) and i[len(pre):].isdigit()],key=lambda i:int(i[len(pre):]))
                u=K.get(ref)
                if not u:continue
                mp={allids[x]:y for x,y in B.lcs_pairs([B.skel(MW[i]) for i in allids],[B.skel(w['text']) for w in u['words']])}
                sk+=[B.skel(u['words'][mp[i]]['text']) for i in ids if i in mp]
            out.append([TITLE,refs,vt,vrefs,min(ks),max(ks),[],' '.join(x for x in sk if x)])
    return out

def main(data):
    p=B.ROOT/'mishnah-tosefta-index.js';s=p.read_text()
    head,body=s.split('window.MISHNAH_TOSEFTA_INDEX=',1);d,end=json.JSONDecoder().raw_decode(body);rest=body[end:]
    new=rows(data)
    d['links']=[e for e in d['links'] if e[0]!=TITLE]+new
    p.write_text(head+'window.MISHNAH_TOSEFTA_INDEX='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+rest)
    print(len(new),'Berakhot-Verknüpfungen;',len({tuple(e[1]) for e in new}),'Mischnajot')

if __name__=='__main__':main(sys.argv[1])
