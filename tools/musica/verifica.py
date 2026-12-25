"""Per ogni parte: livello di ogni nota rispetto alla mediana e intonazione rispetto allo spartito."""
import glob,os,struct
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from mappe import load
R=44100
def leggi(p):
    b=open(p,'rb').read()[22:]; i=t=0; ev=[]; on={}
    while i<len(b):
        d=0
        while True:
            c=b[i]; i+=1; d=d<<7|c&127
            if c<128: break
        t+=d
        if b[i]==255: break
        s,n,v=b[i:i+3]; i+=3
        if s==0x90: on[n]=(t/1920,v)
        elif n in on: a,v=on.pop(n); ev.append((a,t/1920-a,n,v))
    return sorted(ev)
def fai(p):
    if not os.path.exists(p[:-4]+".wav"): return ""
    x=load(p[:-4]+'.wav'); ev=leggi(p); r=[]
    for a,d,n,v in ev:
        i=int(a*R); s=x[i:i+int(min(max(d,.12),.45)*R)]
        if len(s)<2000: continue
        F=np.abs(np.fft.rfft(s*np.hanning(len(s)),1<<17)); h=R/(1<<17); f=440*2**((n-69)/12); en=0
        for k in (1,2,3):
            if f*k<9000: en=max(en,F[int(f*k*.985/h):int(f*k*1.015/h)+1].max())
        r.append((20*np.log10(np.abs(s).max()+1e-9)-20*np.log10(v/80)*1,en/F[int(60/h):].max(),a,n,v))
    L=np.array([q[0] for q in r]); m=np.median(L); out=[(round(q[2],1),q[3],q[4],round(q[0]-m,1)) for q in r if abs(q[0]-m)>9]; st=[(round(q[2],1),q[3]) for q in r if q[1]<.1]
    return f'{os.path.basename(p)[:-4]:34} note {len(r):3} | fuori livello {len(out):2} {out[:7]} | altezza assente {len(st)} {st[:5]}'
with ThreadPoolExecutor(6) as ex: print('\n'.join(ex.map(fai,sorted(glob.glob('/tmp/orch/*.mid')))))
