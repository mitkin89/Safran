import json,re,sys
T=json.load(open('/tmp/lm/tanach.json'));k=lambda s:re.sub('[\u05b0-\u05c7]','',s)
q=sys.argv[1];n=0;h=0
for b in T:
  for c,C in enumerate(T[b],1):
    for v,s in enumerate(C,1):
      if len(sys.argv)<3: a=(' '+k(s)+' ').replace(' ','  ').count(' '+k(q).replace(' ','  ')+' ')
      elif sys.argv[2]=='punkte': a=(' '+s+' ').replace(' ','  ').count(' '+q.replace(' ','  ')+' ')
      else: a=k(s).count(k(q))
      if a:
        n+=1;h+=a
        if n<=40: print(b,f'{c}:{v}',s)
print(h,'mal in',n,'Versen')
