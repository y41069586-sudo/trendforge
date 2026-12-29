import sys
from PIL import Image
import numpy as np, colorsys
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert("HSV").resize((160,90))).astype(float); h=a[...,0]/255*360; s=a[...,1]/255; v=a[...,2]/255
    w=(s*v); w[(s<.18)|(v<.12)]=0
    H,_=np.histogram(h,bins=36,range=(0,360),weights=w); T=H.sum()+1e-6
    best=max(range(36),key=lambda i:sum(H[(i+k)%36] for k in range(5))); share=sum(H[(best+k)%36] for k in range(5))/T
    print(round(share,2),"von",best*10,"farbig",round((w>0).mean(),2),f.split("/")[-1][:50])
