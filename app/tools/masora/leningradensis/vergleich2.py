# schreibt vergleich/<Blatt>.txt: gleiche Noten kurz, Abweichungen ausführlich
import os as _o;_o.chdir("/tmp/lj")
import re,sys,os,json
k=lambda s:re.sub('[^א-ת?]','',s or '')
def rd(l,n):
    R=[]
    for z in open(f'{l}2/{n}.tsv').read().split('\n'):
        t=(z.split('\t')+['']*10)[:10]
        if t[0] in('mp','mm'): R.append(t)
    return R
os.makedirs('vergleich',exist_ok=True);S=[0]*4
def norm(t): return t[0],t[2],re.sub(r'\s','',t[3])
for n in (sys.argv[1:] or [f[:-4] for f in sorted(os.listdir('A2')) if f.endswith('.tsv') and os.path.exists('B2/'+f)]):
    a,b=rd('A',n),rd('B',n);P=[]
    for f in (lambda x,y:norm(x)==norm(y) and k(x[5])==k(y[5]),lambda x,y:norm(x)==norm(y),lambda x,y:x[0]==y[0] and x[2]==y[2] and k(x[5])==k(y[5]) and x[1]==y[1],lambda x,y:x[0]==y[0]=='mm' and k(x[4])==k(y[4]),lambda x,y:x[0]==y[0]=='mp' and x[1]==y[1] and k(x[5])==k(y[5]) and x[2].split(':')[0]==y[2].split(':')[0] and abs(int(x[2].split(':')[-1])-int(y[2].split(':')[-1]))<=1):
        for x in list(a):
            y=next((y for y in b if f(x,y)),None)
            if y: a.remove(x);b.remove(y);P.append((x,y))
    gl=[p for p in P if norm(p[0])==norm(p[1]) and k(p[0][5])==k(p[1][5])];df=[p for p in P if p not in gl]
    mp=[p for p in gl if p[0][0]=='mp'];S[0]+=len(mp);S[1]+=len([p for p in df if p[0][0]=='mp'])+len([x for x in a+b if x[0]=='mp']);S[2]+=len(gl)-len(mp);S[3]+=len([p for p in df if p[0][0]=='mm'])+len([x for x in a+b if x[0]=='mm'])
    with open(f'vergleich/{n}.txt','w') as f:
        f.write(f'# {n}: {len(gl)} gleich, {len(df)} abweichend, {len(a)} nur A, {len(b)} nur B\n\n## ABWEICHEND\n')
        for x,y in df: f.write('A '+'\t'.join(x)+'\nB '+'\t'.join(y)+'\n\n')
        f.write('## NUR A\n'+''.join('\t'.join(x)+'\n' for x in a)+'\n## NUR B\n'+''.join('\t'.join(x)+'\n' for x in b))
        f.write('\n## GLEICH, aber von einem Leser als unsicher vermerkt oder mit verschiedenen Belegen (mm)\n')
        for x,y in gl:
            if 'sicher'!=x[8].strip() or 'sicher'!=y[8].strip() or x[0]=='mm': f.write('A '+'\t'.join(x)+'\nB '+'\t'.join(y)+'\n\n')
print('mp gleich/abweichend',S[0],S[1],'mm',S[2],S[3])
