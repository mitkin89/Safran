from PIL import ImageFile
ImageFile.LOAD_TRUNCATED_IMAGES=True
import json,os
from PIL import Image
L=json.load(open('layout.json'));U=[l.split()[0] for l in open('urls.txt').read().split('\n') if l]
for n,v in L.items():
    pass
    im=Image.open(f'voll/{n}.jpg').convert('RGB');s=im.width/1000;b=sorted(v['boxes'],reverse=True);y0,y1=min(x[1] for x in b)-12,max(x[3] for x in b)+4
    os.makedirs(f'seiten/{n}',exist_ok=True)
    for c in range(3):
        r=b[c][2]+(85 if c==0 else b[c-1][0]-b[c][2]+4);l=b[c][0]-(85 if c==2 else b[c][0]-b[c+1][2]+4);h=(y1-y0)/5
        for k in range(5):
            q=im.crop((int(max(0,l)*s),int((y0+k*h-13)*s),int(min(1000,r)*s),int((y0+(k+1)*h+13)*s)));q.resize((int(q.width*1.3),int(q.height*1.3)),3).save(f'seiten/{n}/spalte{c+1}_{k+1}.jpg',quality=90)
    x0,x1=b[2][0]-25,b[0][2]+25
    for t,(a,e) in {'oben':(y0-85,y0-12),'unten':(y1+12,y1+95)}.items():
        w=(x1-x0)/4
        for k in range(4):
            R=x1-k*w;q=im.crop((int((R-w-14)*s),int(a*s),int((R+14)*s),int(e*s)));q.resize((q.width*2,q.height*2),3).save(f'seiten/{n}/mm_{t}_{k+1}.jpg',quality=90)
