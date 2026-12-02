"""Build maagarim-moed-evidence.json from the reviewer's Ma'agarim result sheet (xlsx).

Only Ma'agarim's own analysis at each passage (lemma, homonym number, gloss, stem/tense tag) and the
passage link are kept. The sheet's comparison columns (Safran, the private comparison edition) are not read.
Usage: python3 maagarim-evidence.py RESULTS.xlsx [MORE.xlsx …] [--seder moed|zeraim]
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

ACCEPT=('Beleg gefunden','Geteilte Wortform gefunden','Wortform an der angegebenen Fundstelle belegt','Im entsprechenden Kontext','Maagarim liest','Belegt','Mehrere Analysen','Wort an genannten Stellen nicht exakt gefunden')
BEFORE='ערך התיבה לפני תיקונה'
def accepted(dec):
    # Rows the reviewer left open, or where only part of a shared source word or a merely similar
    # word was found, give no analysis.
    return bool(dec) and dec.startswith(ACCEPT)
def block_analyses(line):
    out=[]
    for x in line.split(' | '):
        x=x.strip()
        if not x or BEFORE in x:continue  # the reading text shows the corrected word
        x=re.sub(r'\s*\[ערך (?:התיבה לאחר תיקונה[^\]]*|מוצע למילה מוטעית)\]','',x)
        a=analysis(x)
        if a.get('lemmaConsonants') in (None,'','ציטוט'):continue  # citation marks are no lemma
        out.append(a)
    return out
def rows_of(xlsx):
    wb=openpyxl.load_workbook(xlsx,read_only=True)
    ws=wb['Ma’agarim-Abfrage']
    rows=list(ws.iter_rows(values_only=True));H=list(rows[0])
    ib=H.index('Ma’agarim-Befund');ie=H.index('Entscheidung') if 'Entscheidung' in H else ib+1
    for r in rows[1:]:
        if not r[1] or r[0]=='Beispiel':continue
        yield r[1],r[2] or '',r[ib],r[ie] if ie<len(r) else None
def main(xlsxs,out,scope):
    entries=[];seen=set()
    for xlsx in xlsxs:
        for word,places,bef,dec in rows_of(xlsx):
            if not bef or bef.startswith('Kein') or not accepted(dec):continue
            listed=[p.strip() for p in str(places).replace('…','').split(',') if p.strip()]
            for blk in re.split(r'\n\s*\n',bef):
                head,_,rest=blk.partition('\nBelege: ')
                aa=block_analyses(head.split('\n')[0])
                if not aa:continue
                for m in re.finditer(r"([A-Za-z' ]+?) (\d+:\d+) \[Wort-ID (\d+)\] (https://maagarim\.hebrew-academy\.org\.il/\S+?)(?:;|$|\s)",rest):
                    title,ref=m.group(1).strip(),m.group(2)
                    # Ma'agarim numbers a few mishnayot differently; where the reviewer matched the word in
                    # the corresponding context and the row names one passage, the row's passage counts.
                    if title+' '+ref not in listed and dec.startswith('Im entsprechenden Kontext'):
                        own=sorted({p for p in listed if p.rsplit(' ',1)[0]==title})
                        if len(own)==1:ref=own[0].rsplit(' ',1)[1]
                    k=(m.group(3),cons(word))
                    if k in seen:continue
                    seen.add(k)
                    entries.append({'title':title if title.startswith('Pirkei ') else 'Mishnah '+title,'ref':ref,'word':cons(word),'wordId':int(m.group(3)),'url':m.group(4),'analyses':aa})
    entries.sort(key=lambda e:(e['title'],[int(x) for x in e['ref'].split(':')],e['wordId']))
    doc={'version':1,'source':'Ma’agarim – Historical Dictionary Project, Academy of the Hebrew Language (Mishnah, MS Kaufmann); analyses looked up by the reviewer','scope':scope,'entries':entries}
    with open(out,'w',encoding='utf-8') as f:json.dump(doc,f,ensure_ascii=False,separators=(',',':'));f.write('\n')
    return len(entries)
if __name__=='__main__':
    import os,argparse
    ap=argparse.ArgumentParser();ap.add_argument('xlsx',nargs='+');ap.add_argument('--seder',default='moed',choices=['zeraim','moed','nashim','nezikin','kodashim','toharot','nachfrage'])
    a=ap.parse_args();here=os.path.dirname(os.path.abspath(__file__))
    print(main(a.xlsx,os.path.join(here,'maagarim-%s-evidence.json'%a.seder),'Seder %s, words queued by Safran'%a.seder.capitalize()))
