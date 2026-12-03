"""Decide which TEI layout breaks inside a word are joined (sources/word-joins.json).

Candidates come from build.join_candidates (overwrite chains; letter-level elements on separate lines).
Candidates are judged in order, each on top of the joins already accepted in the unit. A join is
accepted when the joined form is a word of the Be'eri reading edition (consonants, ignoring ו/י and
final forms; never across the divine name ייי), or when a fragment is a single letter, or a two-letter
fragment that is rare as a word there (fewer than 50 times; 200 at an overwritten letter). Otherwise the break stays a word boundary.
Run after changing the rules; the JSON lists every decision with its fragments for review.
"""
import json,gzip,re,os,difflib,collections,xml.etree.ElementTree as ET
import build
FIN=str.maketrans('ךםןףץ','כמנפצ')
# Checked by hand at the TEI context: these joins are right although the rule above would keep the break.
LIMIT=int(os.environ.get('JOIN_LIMIT','5'))
MANUAL={'להכחיך','שהסריס','שלזכרים','המקולקלת','שישרא׳'}
MANUAL_UNITS={'S07326.2.2.2.2'}  # מותר להכחיך: two overwrite chains in one word
def sk(s):return re.sub('[וי]','',re.sub('[^א-ת]','',s).translate(FIN))
def lexicon():
    m=json.loads((build.ROOT/'tools/kaufmann/reference/manifest.json').read_text())['items'];out=collections.Counter()
    for e in m:
        if e.get('versionTitle')=="Mishnah based on the Kaufmann manuscript, edited by Dan Be'eri":
            d=json.loads((build.ROOT/'tools/kaufmann/reference'/e['rel']).read_text())
            for ch in d['text']:
                for seg in ch:
                    for w in re.findall(r'[א-ת֑-ׇ]+',re.sub('<[^>]+>',' ',seg)):out[sk(w)]+=1
    return out
def words(ab,idx):
    os.environ['MISHNAH_NO_JOIN']='1'
    try:return [w['text'] for w in build.extract(build.apply_joins(ab,idx))['words']]
    finally:del os.environ['MISHNAH_NO_JOIN']
def main():
    SK=lexicon();joins={};rejected={};n=[0,0]
    for sig,key,_ in build.SOURCES:
        root=ET.fromstring(gzip.decompress((build.HERE/'sources'/(key+'.xml.gz')).read_bytes()))
        for ab in root.iter('{http://www.tei-c.org/ns/1.0}ab'):
            cand=build.join_candidates(ab)
            if not cand:continue
            elems=list(ab.iter());accepted=[];pending=[]
            for c in cand:
                # Whitespace split over several tails only changes the words once all are removed.
                base=words(ab,accepted);after=words(ab,accepted+pending+[c])
                ops=[(base[i1:i2],after[j1:j2]) for op,i1,i2,j1,j2 in difflib.SequenceMatcher(None,base,after,autojunk=False).get_opcodes() if op!='equal']
                if not ops:pending.append(c);continue
                group=pending+[c];pending=[]
                frags,joined=ops[0];L=[len(re.sub('[^א-ת]','',f)) for f in frags]
                if any(re.search('ייי',f) for f in frags):ok=False
                else:
                    # Keep the break only when every fragment is itself a common word (single letters never are).
                    wordlike=lambda f,l:l>=2 and SK[sk(f)]>=LIMIT
                    ok=ab.get(build.XI) in MANUAL_UNITS or all(j in MANUAL for j in joined) or all(SK[sk(j)]>0 for j in joined) or not all(wordlike(f,l) for f,l in zip(frags,L))
                if ok:accepted.extend(group)
                for g in group:(joins if ok else rejected).setdefault(ab.get(build.XI),[]).append([g,' '.join(frags),' '.join(joined)])
                n[ok]+=1
    out={'method':__doc__.strip().split('\n')[0],'joins':joins,'kept':rejected,'counts':{'joined':n[1],'kept':n[0]}}
    (build.HERE/'sources'/'word-joins.json').write_text(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
    print(out['counts'])
if __name__=='__main__':main()
