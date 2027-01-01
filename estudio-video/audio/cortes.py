# silencios digitales puestos por el armador: ¿caen dentro de una pausa natural o pegados a voz?
import sys,json,numpy as np,soundfile as sf
for f in sys.argv[1:]:
    x,sr=sf.read(f); tr=json.load(open(f+".tramos.json"))["tramos"]; h=sr//100; e=np.array([np.abs(x[i:i+h]).max() for i in range(0,len(x)-h,h)]); r=np.array([np.sqrt((x[i:i+h]**2).mean()) for i in range(0,len(x)-h,h)]); u=.006; i=0; print(f)
    while i<len(e):
        if e[i]>0: i+=1; continue
        j=i
        while j<len(e) and e[j]==0: j+=1
        if j-i>=2:
            a=i
            while a>0 and r[a-1]<u: a-=1
            b=j
            while b<len(r) and r[b]<u: b+=1
            t=i/100; s=next((q for q in tr if q[0]<=t<q[1]),tr[-1]); p=s[2].split(); k=max([n for n in range(len(p)) if s[0]+s[3][n]<=t+.05] or [0])
            print(f"  {t:6.2f}s silencio {(j-i)/100:.2f} pausa total {(b-a)/100:.2f} | …{' '.join(p[max(0,k-1):k+2])}")
        i=j
