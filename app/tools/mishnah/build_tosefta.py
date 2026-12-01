"""Mishnah–Tosefta parallels for all Digital Mishnah tractates.

Usage: python3 build_tosefta.py MISHNAH_DATA_CHECKOUT [--links-only]

Inputs
- Digital Mishnah (umd-mith/mishnah-data, pinned commit) standoff/mtalignment: the project's word-level
  links between its Mishnah reference text (mishnah/ref) and its Tosefta reference text (tosefta/ref-t.xml).
  Only the link references and derived word positions are kept; no reference-text transcription is
  redistributed.
- Tosefta, public domain (mechon-mamre via Sefaria), sources/tosefta-public-domain-all.json.gz.

Each link is placed
- on the Mishnah side: Digital Mishnah reference words -> Kaufmann (K) word positions of the textcrit data,
  by consonant alignment within the mishnah;
- on the Tosefta side: the project's Tosefta words -> the best-matching halakha (or two adjacent halakhot)
  of the public-domain Tosefta, with the matched word span and a match score. The two Tosefta texts follow
  different manuscripts and numberings, so the placement is automatic and marked as such.
Output: tosefta-links-all.json (records) and ../../mishnah-tosefta/<slug>.js + mishnah-tosefta-catalog.js.
Berakhot keeps its reviewed pilot links (tosefta-links.json, built into mishnah-textcrit-data.js).
"""
import sys,re,json,gzip,glob,hashlib,difflib,os
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
COMMIT='39389be30e93032d722e8dd3b7bcdfe15e76a421'
W=re.compile(r'<w xml:id="([^"]+)"[^>]*>([^<]*)</w>')
FIN=str.maketrans('ךםןףץ','כמנפצ')
def cons(s):return re.sub('[^א-ת]','',s or '').translate(FIN)
def skel(s):c=cons(s);return c[0]+re.sub('[וי]','',c[1:]) if c else ''
def sha(b):return hashlib.sha256(b).hexdigest()

def words(path):
    return {i:t for i,t in W.findall(Path(path).read_text())}

def lcs_pairs(a,b):
    sm=difflib.SequenceMatcher(a=a,b=b,autojunk=False);out=[]
    for bl in sm.get_matching_blocks():
        out+= [(bl.a+k,bl.b+k) for k in range(bl.size)]
    return out

def load_textcrit(title):
    cat=(ROOT/'mishnah-textcrit-catalog.js').read_text();cat=json.loads(cat[cat.index('=')+1:].rstrip().rstrip(';'))
    f=cat[title]['file'];s=(ROOT/f).read_text()
    if title=='Mishnah Berakhot':return None
    i=s.index('window.MISHNAH_TEXTCRIT_BOOKS["'+title+'"]=');j=s.index('=',i)+1
    return json.loads(s[j:].strip().rstrip(';'))

def place(title,text,tw,pc,wide=False):
    """Best-matching halakha (or two adjacent ones) for the project's Tosefta words, near chapter pc."""
    q=[skel(w) for w in tw if skel(w)];cands=[]
    if not q:return None
    for ci in (range(1,len(text)+1) if wide else range(max(1,pc-2),min(len(text),pc+2)+1)):
        hs=text[ci-1]
        for hi in range(1,len(hs)+1):
            for span in (1,2):
                if hi+span-1>len(hs):continue
                ws=[w for h in hs[hi-1:hi-1+span] for w in re.sub('<[^>]+>',' ',h or '').split()]
                pairs=lcs_pairs(q,[skel(w) for w in ws])
                if not pairs:continue
                score=len(pairs)/len(q)-(0.02 if span==2 else 0)
                cands.append((score,ci,hi,span,pairs[0][1],pairs[-1][1]))
    if not cands:return None
    sc,ci,hi,span,a,b=max(cands)
    return {'title':title,'refs':[f'{ci}:{hi+k}' for k in range(span)],'span':[a,b],'score':round(sc,2)} if sc>=0.5 else None

def load_lieberman():
    """Sefaria's Tosefta (Lieberman) texts, read only to place the links (refs and word spans are kept,
    no text is written). Directory with one Sefaria API v3 JSON file per tractate: LIEBERMAN_DIR."""
    d=os.environ.get('LIEBERMAN_DIR');out={}
    if not d:return out
    for f in sorted(Path(d).glob('Tosefta_*_(Lieberman).json')):
        j=json.loads(f.read_text());v=j['versions'][0]
        if not v['versionTitle'].startswith('The Tosefta according to'):continue  # later tractates: Sefaria files Mechon Mamre under this title
        out[j['indexTitle'] if 'indexTitle' in j else f.stem.replace('_',' ')]={'text':v['text'],'versionTitle':v['versionTitle'],'license':v['license']}
    return out

def load_vienna(data):
    """Where each project Tosefta word stands in Safran's own codex Vienna version (tools/tosefta/build_vienna.py)."""
    sys.path.insert(0,str(ROOT/'tools/tosefta'));import build_vienna as BV
    seg=json.loads(BV.SEG.read_text());targets=json.loads((ROOT/'tools/tosefta/vienna-targets.json').read_text())
    at={};words={}
    for o,vw in BV.parse((data/'tosefta/ref-t.xml').read_text()).items():
        if o not in seg:continue
        title=targets[seg[o]['title']].get('title',seg[o]['title'])
        for (wid,_,_,_,_),ref in zip(vw,seg[o]['refs']):at[wid]=(title,ref);words.setdefault((title,ref),[]).append(wid)
    return {'at':at,'words':words,'version':BV.VERSION}

def main(data,links_only=False):
    data=Path(data);global LB,VN,BW;LB=load_lieberman();VN=load_vienna(data);BW={}
    pd_bytes=gzip.decompress((HERE/'sources/tosefta-public-domain-all.json.gz').read_bytes());PD=json.loads(pd_bytes)
    cat=(ROOT/'mishnah-textcrit-catalog.js').read_text();CAT=json.loads(cat[cat.index('=')+1:].rstrip().rstrip(';'))
    bycoord={tuple(v['coordinate']):t for t,v in CAT.items()}
    # Tosefta reference words (project numbering), keyed by tractate id ref-t.O.T
    TW={}
    for i,t in W.findall((data/'tosefta/ref-t.xml').read_text()):TW.setdefault('.'.join(i.split('.')[:3]),{})[i]=t
    MW={}
    for f in sorted((data/'mishnah/ref').glob('ref-*.xml')):MW.update(W.findall(f.read_text()))
    records={};stats={}
    for f in sorted((data/'standoff/mtalignment').glob('mtalignment-*.xml')):
        raw=f.read_bytes();s=raw.decode()
        o,t,c=map(int,re.match(r'mtalignment-(\d+)\.(\d+)\.(\d+)\.xml',f.name).groups())
        title=bycoord.get((o,t))
        if not title:continue
        ptr={m.group(1):m.group(2).replace('#','').split() for m in re.finditer(r'<ptr xml:id="([^"]+)" target="([^"]+)"/>',s)}
        for k,lk in enumerate(re.findall(r'<link target="([^"]+)"/>',s)):
            a,b=[x.lstrip('#') for x in lk.split()]
            ok=lambda i:all(x.isdigit() for x in i.split('.')[1:6]) and len(i.split('.'))==6
            mids,tids=[i for i in ptr.get(a,[]) if ok(i)],[i for i in ptr.get(b,[]) if ok(i)]
            if mids and mids[0].startswith('ref-t'):mids,tids=tids,mids
            if not mids or not tids:continue
            records.setdefault(title,[]).append({'id':f'{c}:{k}','file':f.name,'fileSha256':sha(raw),'baseWordIds':mids,'toseftaWordIds':tids})
    out_links={'commit':COMMIT,'url':f'https://github.com/umd-mith/mishnah-data/tree/{COMMIT}/standoff/mtalignment','basis':'upstream factual link references; no reference-text transcription redistributed','publicDomainSha256':sha(pd_bytes),'books':{}}
    catalog={}
    for title,rs in records.items():
        if title=='Mishnah Berakhot':continue
        tc=load_textcrit(title);K=tc['witnesses']['K']['units'] if tc else {}
        # Mishnah side: reference words -> Kaufmann positions, per mishnah
        kmap={}
        def kpos(ref):
            if ref in kmap:return kmap[ref]
            c_,m_=ref.split(':');pre=f'ref.{CAT[title]["coordinate"][0]}.{CAT[title]["coordinate"][1]}.{c_}.{m_}.'
            ids=sorted([i for i in MW if i.startswith(pre) and i[len(pre):].isdigit()],key=lambda i:int(i[len(pre):]))
            u=K.get(ref);mp={}
            if u:
                for x,y in lcs_pairs([skel(MW[i]) for i in ids],[skel(w['text']) for w in u['words']]):mp[ids[x]]=[ref,y]
            kmap[ref]=mp;return mp
        out=[]
        for r in rs:
            refs=sorted({':'.join(i.split('.')[3:5]) for i in r['baseWordIds']},key=lambda x:tuple(map(int,x.split(':'))))
            base=[];unres=[]
            for i in r['baseWordIds']:
                p=kpos(':'.join(i.split('.')[3:5])).get(i)
                (base.append(p) if p else unres.append(i))
            tid='.'.join(r['toseftaWordIds'][0].split('.')[:3]) if r['toseftaWordIds'] else None
            tw=[TW.get(tid,{}).get(i,'') for i in r['toseftaWordIds']]
            projectRefs=sorted({':'.join(i.split('.')[3:5]) for i in r['toseftaWordIds']},key=lambda x:tuple(map(int,x.split(':'))))
            pdinfo=PD.get(tid)
            pc=int(projectRefs[0].split(':')[0]) if projectRefs else 1
            best=place(pdinfo['title'],pdinfo['text'],tw,pc) if pdinfo and tw else None
            lb=None
            if pdinfo and tw and LB.get(pdinfo['title']+' (Lieberman)'):
                lt=pdinfo['title']+' (Lieberman)';lb=place(lt,LB[lt]['text'],tw,pc) or place(lt,LB[lt]['text'],tw,pc,wide=True)
            vn=None
            vpos=[VN['at'].get(i) for i in r['toseftaWordIds']];vpos=[x for x in vpos if x]
            if vpos:
                vt=vpos[0][0];vrefs=sorted({x[1] for x in vpos if x[0]==vt},key=lambda x:tuple(map(int,x.split(':'))))
                order=[i for ref in vrefs for i in VN['words'][(vt,ref)]];ix={w:k for k,w in enumerate(order)}
                ks=[ix[i] for i in r['toseftaWordIds'] if i in ix]
                if ks:vn={'title':vt,'refs':vrefs,'span':[min(ks),max(ks)],'score':1.0}
            BW[(title,r['id'])]=' '.join(skel(K[p_[0]]['words'][p_[1]]['text']) for p_ in base if p_[0] in K)
            out.append({'id':r['id'],'file':r['file'],'fileSha256':r['fileSha256'],'refs':refs,'base':base,'baseUnresolved':len(unres),'projectRefs':projectRefs,'toseftaTitle':PD[tid]['title'] if tid in PD else None,'pd':best,**({'lb':lb} if lb else {}),**({'vn':vn} if vn else {}),'words':len(tw)})
        out_links['books'][title]=out
        st={'links':len(out),'placed':sum(1 for x in out if x['pd']),'lieberman':sum(1 for x in out if x.get('lb')),'vienna':sum(1 for x in out if x.get('vn')),'mishnahWords':sum(len(x['base']) for x in out),'mishnahUnresolved':sum(x['baseUnresolved'] for x in out)};stats[title]=st
        if links_only:continue
        used={}
        for x in out:
            if x['pd']:
                p=PD[next(k for k,v in PD.items() if v['title']==x['pd']['title'])]
                for ref in x['pd']['refs']:a,b=map(int,ref.split(':'));used.setdefault(p['title'],{})[ref]=re.sub('<[^>]+>',' ',p['text'][a-1][b-1]).strip()
        src={t:{'versionTitle':v['versionTitle'],'license':v['license'],'source':v['versionSource']} for t,v in PD.items() if v['title'] in used for t in [v['title']]}
        lbsrc={x['lb']['title']:{'versionTitle':LB[x['lb']['title']]['versionTitle'],'license':LB[x['lb']['title']]['license'],'source':'Sefaria'} for x in out if x.get('lb')}
        book={'title':title,'source':{'project':'Digital Mishnah','commit':COMMIT,'alignment':out_links['url'],'tosefta':src,**({'lieberman':lbsrc} if lbsrc else {}),'vienna':{'versionTitle':VN['version']}},'records':out,'reading':used}
        slug=re.sub(r'[^a-z]+','-',title.lower().replace("'",'')).strip('-')
        (ROOT/'mishnah-tosefta').mkdir(exist_ok=True)
        js='// Generated by tools/mishnah/build_tosefta.py: Digital Mishnah Mishnah–Tosefta links, public-domain Tosefta text.\nwindow.MISHNAH_TOSEFTA_BOOKS=window.MISHNAH_TOSEFTA_BOOKS||{};window.MISHNAH_TOSEFTA_BOOKS['+json.dumps(title)+']='+json.dumps(book,ensure_ascii=False,separators=(',',':'))+';\n'
        (ROOT/f'mishnah-tosefta/{slug}.js').write_text(js)
        catalog[title]={'file':f'mishnah-tosefta/{slug}.js',**st}
    # Compact two-way index for the reader's "→ Tosefta" / "→ Mischna" jumps: [mishnah title, mishnah refs,
    # Vienna title, Vienna refs, first, last linked word in those halakhot, [[other title, refs], ...],
    # linked Mishnah words (Kaufmann, consonant skeletons)].
    if not links_only:
        ix=[]
        for title,rs in out_links['books'].items():
            for x in rs:
                if not x.get('vn'):continue
                alt=[[y['title'],y['refs']] for y in (x.get('lb'),x.get('pd')) if y]
                ix.append([title,x['refs'],x['vn']['title'],x['vn']['refs'],x['vn']['span'][0],x['vn']['span'][1],alt,BW.get((title,x['id']),'')])
        (ROOT/'mishnah-tosefta-index.js').write_text('// Generated by tools/mishnah/build_tosefta.py: Mishnah ↔ Tosefta jumps (Digital Mishnah links, codex Vienna words).\nwindow.MISHNAH_TOSEFTA_INDEX={"version":'+json.dumps(VN['version'],ensure_ascii=False)+',"links":'+json.dumps(ix,ensure_ascii=False,separators=(',',':'))+'};\n')
    (HERE/'tosefta-links-all.json').write_text(json.dumps(out_links,ensure_ascii=False,separators=(',',':'))+'\n')
    if not links_only:(ROOT/'mishnah-tosefta-catalog.js').write_text('// Generated by tools/mishnah/build_tosefta.py.\nwindow.MISHNAH_TOSEFTA_CATALOG='+json.dumps(catalog,ensure_ascii=False)+';\n')
    tot={k:sum(s[k] for s in stats.values()) for k in ['links','placed','lieberman','vienna','mishnahWords','mishnahUnresolved']};print(json.dumps(tot))
    return stats
if __name__=='__main__':main(sys.argv[1],'--links-only' in sys.argv)
