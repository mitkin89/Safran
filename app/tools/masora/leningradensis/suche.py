# suche.py "Wort(e)" [punkte|teil|akzent] [Buch]   (Buch englisch, z. B. Jeremiah; Tora = tora, Propheten = proph, Schriften = ketuv)
import json,re,sys
P='/tmp/lj/';k=lambda s:re.sub('[\u0591-\u05c7]','',s);arg=sys.argv[1:];q=arg[0];mode=next((a for a in arg[1:] if a in('punkte','teil','akzent')),'')
buch=next((a for a in arg[1:] if a not in('punkte','teil','akzent')),'')
T=json.load(open(P+('tanach_akzente.json' if mode=='akzent' else 'tanach.json')));L=list(T);tora=L[:5];
proph=['Joshua','Judges','I Samuel','II Samuel','I Kings','II Kings','Isaiah','Jeremiah','Ezekiel','Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi']
ok={'':L,'tora':['Genesis','Exodus','Leviticus','Numbers','Deuteronomy'],'proph':proph,'ketuv':[b for b in L if b not in proph and b not in('Genesis','Exodus','Leviticus','Numbers','Deuteronomy')]}.get(buch,[buch])
n=h=0
for b in ok:
  for c,C in enumerate(T[b],1):
    for v,s in enumerate(C,1):
      hit=''
      if mode=='punkte': a=(' '+s+' ').replace(' ','  ').count(' '+q.replace(' ','  ')+' ')
      elif mode=='teil': a=k(s).count(k(q))
      else:
        w=s.split();kw=[k(x) for x in w];qq=k(q).split();I=[i for i in range(len(w)-len(qq)+1) if kw[i:i+len(qq)]==qq];a=len(I)
        if mode=='akzent': hit=' '.join('['+' '.join(w[i:i+len(qq)])+']'+(' Versanfang' if i==0 else '')+(' Versende' if i+len(qq)==len(w) else '') for i in I)
      if a:
        n+=1;h+=a
        if n<=60: print(b,f'{c}:{v}',hit or s)
print(h,'mal in',n,'Versen')
