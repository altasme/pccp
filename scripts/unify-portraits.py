import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
# Run from the repo root: python3 scripts/unify-portraits.py
# Puts every leader portrait on the same light ground with the same 4:5 framing. Faces are not retouched.
SRC='assets-src/people/'; OUT='assets-src/people-unified/'
BG=np.array([233,237,242],float)
def border_fill(cand):
    # keep candidate pixels connected to the image border (iterative dilation inside cand)
    reach=np.zeros_like(cand); reach[0,:]=cand[0,:]; reach[-1,:]=cand[-1,:]; reach[:,0]=cand[:,0]; reach[:,-1]=cand[:,-1]
    while True:
        n=reach.copy()
        n[1:]|=reach[:-1]; n[:-1]|=reach[1:]; n[:,1:]|=reach[:,:-1]; n[:,:-1]|=reach[:,1:]
        n&=cand
        if (n==reach).all(): return reach
        reach=n
for name in ['maciej-smigielski.jpg','maciej-mikurda.png','romeo-sangalang.jpg']:
    im=Image.open(SRC+name).convert('RGB'); a=np.asarray(im).astype(float); h,w,_=a.shape
    r,g,b=a[...,0],a[...,1],a[...,2]; mx=a.max(2); mn=a.min(2)
    light=(mn>212)&(mx-mn<22)
    if 'mikurda' in name:
        yy,xx=np.mgrid[0:h,0:w]; cx,cy,R=w/2,h/2,min(w,h)/2*0.985
        outside=((xx-cx)**2+(yy-cy)**2)>R*R
        blue=(b>r+45)&(b>g+15)
        cand=outside|blue
        bg=border_fill(cand|(light&outside))|blue&~( (yy>h*0.8) )
        bg=bg|outside
    else:
        bg=border_fill(light)|((b>r+60)&(b>g+30))
    mask=Image.fromarray((bg*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6))
    m=np.asarray(mask).astype(float)[...,None]/255
    out=a*(1-m)+BG*m
    fg=~bg
    ys=np.where(fg.any(1))[0]; y0=ys[0]
    top=fg[y0:y0+int((h-y0)*0.45)]; cols=np.where(top.any(0))[0]; xc=(cols[0]+cols[-1])/2
    span=h-y0; rows=fg[y0+int(span*0.12):y0+int(span*0.3)]
    widths=[ (np.where(r_)[0][-1]-np.where(r_)[0][0]) for r_ in rows if r_.any()]
    head=float(np.median(widths))
    hb=int(h*0.86) if 'mikurda' in name else h
    H=int((hb-y0)/0.9); W=int(H*0.8)
    top_pad=H-(hb-y0)
    canvas=np.ones((H,W,3))*BG
    ox=int(W/2-xc); oy=top_pad-y0
    for yy_ in range(H):
        sy=yy_-oy
        if sy<0 or sy>=hb: continue
        sx0=max(0,-ox); sx1=min(w,W-ox)
        canvas[yy_,sx0+ox:sx1+ox]=out[sy,sx0:sx1]
    # if the source ends above the frame bottom, the bg colour fills (only happens with very short sources)
    res=Image.fromarray(canvas.clip(0,255).astype('uint8')).resize((800,1000),Image.LANCZOS)
    res.save(OUT+name.rsplit('.',1)[0]+'.png'); print(name,res.size)
