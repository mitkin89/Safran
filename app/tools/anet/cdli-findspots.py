#!/usr/bin/env python3
from pathlib import Path
import csv,re,json,collections
import argparse
parser=argparse.ArgumentParser(description='Find CDLI museum-number candidates for review; never edits runtime datasets.')
parser.add_argument('csv',help='Path to cdli_cat.csv downloaded from cdli-gh/data')
parser.add_argument('output',help='Candidate report JSON path')
args=parser.parse_args()
source=(Path(__file__).resolve().parents[2]/'tuat-data.js').read_text()
cat=json.JSONDecoder().raw_decode(source.split('window.TUAT_DATA',1)[1].split('=',1)[1].lstrip())[0]['t']
pat=re.compile(r'\b(VAT|CBS|YBC|AO|BM)\s*0*(\d+)\b',re.I)
def keys(s):return set((m[0].upper(),int(m[1]))for m in pat.findall(s))
wanted=set().union(*(keys(t[6]) for t in cat.values()))
idx=collections.defaultdict(list)
with open(args.csv)as f:
 for x in csv.DictReader(f):
  for k in keys(x['museum_no'])&wanted:idx[k].append({f:x[f]for f in ['museum_no','id_text','provenience','designation','primary_publication','provenience_remarks']})
r={}
for id,t in cat.items():
 matches=[x for k in keys(t[6])for x in idx[k]]
 if matches:r[id]={'edition':t[6],'title':t[2],'matches':matches}
json.dump(r,open(args.output,'w'),ensure_ascii=False,indent=2)
print('matched',len(r));print(collections.Counter(x['provenience']for v in r.values()for x in v['matches']))
