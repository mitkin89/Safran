from PIL import ImageFile
ImageFile.LOAD_TRUNCATED_IMAGES=True
import numpy as np,glob,json,os
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
out={};th=[]
for f in sorted(glob.glob('voll/*.jpg')):
    n=f[5:-4];I=Image.open(f).convert('RGB');s=1000/I.width;im=np.asarray(I.resize((1000,int(I.height*s)),Image.LANCZOS).convert('L')).astype(float)
    bg=nd.median_filter(im[::4,::4],9);bg=np.kron(bg,np.ones((4,4)))[:im.shape[0],:im.shape[1]];bg=np.pad(bg,((0,im.shape[0]-bg.shape[0]),(0,im.shape[1]-bg.shape[1])),mode='edge')
    ink=((bg-im)>35)&(bg>120)
    H=im.shape[0]
    d=nd.uniform_filter(ink.astype(float),(45,45))          # Dichte großer Schrift
    m=d>0.13; m=nd.binary_opening(m,np.ones((60,60)));lab,k=nd.label(m)
    bx=[(b[1].start,b[0].start,b[1].stop,b[0].stop) for b in nd.find_objects(lab)]
    bx=[b for b in bx if (b[3]-b[1])>250 and (b[2]-b[0])>90 and b[1]>0.1*H]
    out[n]=dict(size=I.size,boxes=bx);t=I.resize((500,int(H/2)));dr=ImageDraw.Draw(t)
    for b in bx: dr.rectangle([v/2 for v in b],outline='red',width=3)
    dr.text((10,10),n,fill='red');th.append(t)
json.dump(out,open('layout.json','w'))
for k in range(0,len(th),10):
    W=Image.new('RGB',(2500,1350));
    for i,t in enumerate(th[k:k+10]): W.paste(t,((i%5)*500,(i//5)*675))
    W.save(f'uebersicht{k//10}.jpg',quality=80)
print({n:len(v['boxes']) for n,v in out.items()})
