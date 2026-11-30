"""Build maagarim-moed-evidence.json from the reviewer's Ma'agarim result sheet (xlsx).

Only Ma'agarim's own analysis at each passage (lemma, homonym number, gloss, stem/tense tag) and the
passage link are kept. The sheet's comparison columns (Safran, the private comparison edition) are not read.
Usage: python3 maagarim-evidence.py RESULTS.xlsx
"""
import openpyxl,re,json,sys
NIQ=re.compile('[֑-ׇ]')
cons=lambda s:re.sub('[^א-ת]','',NIQ.sub('',s))
STEM={'קל':'q','נפעל':'N','פיעל':'p','פועל':'P','הפעיל':'h','הופעל':'H','התפעל':'t','פולל':'o'}
TENSE={'עבר':'p','עתיד':'i','בינוני':'r','בינוני פעול':'s','בינוני פעל':'r','מקור':'c','ציווי':'v'}
def analysis(h):
    h=h.split(' — ')[0].strip();a={}
    m=re.search(r'\s*\[([^\[\]]*)\]\s*$',h)
    if m:tag=m.group(1);h=h[:m.start()]
    else:tag=None
    m=re.search(r'\s*\((.*)\)\s*$',h)
    if m:a['gloss']=m.group(1);h=h[:m.start()]
    m=re.search(r'\s+(\d+)$',h)
    if m:a['homonym']=int(m.group(1));h=h[:m.start()]
    h=h.strip()
    if not re.fullmatch(r'[\u05d0-\u05ea\u0591-\u05c7"׳״\' ,]+',h):return {'raw':h+(' ['+tag+']' if tag else '')}
    alts=[x.strip() for x in h.split(',') if x.strip()]
    a={'lemma':alts[0],'lemmaConsonants':cons(alts[0]),**a}
    if len(alts)>1:a['variants']=alts[1:]
    if tag:
        p=[x.strip() for x in tag.split(',',1)]
        q=[NIQ.sub('',x) for x in p]
        if q[0] in STEM and len(q)==2 and q[1] in TENSE:a['stem']=STEM[q[0]];a['tense']=TENSE[q[1]]
        a['tag']=tag
    return a

def main(xlsx,out):
    ws=openpyxl.load_workbook(xlsx,read_only=True)['Ma’agarim-Abfrage']
    entries=[];seen=set()
    for r in ws.iter_rows(min_row=2,values_only=True):
        word,bef=r[1],r[7]
        if not bef or bef.startswith('Kein'):continue
        head,_,rest=bef.partition('\nBelege: ')
        aa=[analysis(x.strip()) for x in head.split('\n')[0].split(' | ')]
        for m in re.finditer(r"([A-Za-z' ]+?) (\d+:\d+) \[Wort-ID (\d+)\] (https://maagarim\.hebrew-academy\.org\.il/\S+?)(?:;|$)",rest):
            k=(m.group(3),word)
            if k in seen:continue
            seen.add(k)
            entries.append({'title':'Mishnah '+m.group(1).strip(),'ref':m.group(2),'word':cons(word),'wordId':int(m.group(3)),'url':m.group(4),'analyses':aa})
    entries.sort(key=lambda e:(e['title'],[int(x) for x in e['ref'].split(':')],e['wordId']))
    doc={'version':1,'source':'Ma’agarim – Historical Dictionary Project, Academy of the Hebrew Language (Mishnah, MS Kaufmann); analyses looked up by the reviewer','scope':'Seder Moed, words queued by Safran','entries':entries}
    with open(out,'w',encoding='utf-8') as f:json.dump(doc,f,ensure_ascii=False,separators=(',',':'));f.write('\n')
    return len(entries)
if __name__=='__main__':
    import os
    print(main(sys.argv[1],os.path.join(os.path.dirname(os.path.abspath(__file__)),'maagarim-moed-evidence.json')))
