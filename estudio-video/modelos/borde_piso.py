"""Cuadrícula para marcar dónde termina el piso en una panorámica (tabla PISO de motor/lugares.js). Pide pillow.
  cd escenarios && python ../modelos/borde_piso.py laboratorio,.33,.75      (nombre, u inicial, u final) → modelos/b_*.png"""
import sys
from PIL import Image,ImageDraw,ImageFont
Image.MAX_IMAGE_PIXELS=None
for a in sys.argv[1:]:
    n,u0,u1=a.split(","); u0,u1=float(u0),float(u1); im=Image.open(n+".jpg"); W,H=im.size; v0,v1=.48,.62; x0=int(u0*W); w=int((u1-u0)*W); c=Image.new("RGB",(w,int((v1-v0)*H)))
    for k in(-1,0,1): c.paste(im.crop((0,int(v0*H),W,int(v1*H))),(k*W-x0,0))
    c=c.resize((1900,int(1900*c.size[1]/w*1.5))); d=ImageDraw.Draw(c); f=ImageFont.load_default(18)
    u=round(u0*50+.49)/50
    while u<u1: x=(u-u0)/(u1-u0)*1900; d.line((x,0,x,c.size[1]),fill=(255,255,0)); d.text((x+2,2),f"{u%1:.2f}",fill=(255,255,0),font=f); u+=.02
    for i in range(1,14): y=i/14*c.size[1]; d.line((0,y,1900,y),fill=(0,255,255) if i%2==0 else (0,110,130)); d.text((2,y-18),f"{v0+i*.01:.2f}",fill=(0,255,255),font=f)
    c.save(f"{sys.argv[0].rsplit('/',1)[0]}/b_{n}_{int(u0*100)}.png"); print(n,c.size)
