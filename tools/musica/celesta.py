"""Mappa SFZ della celesta (campioni CC0 di stamperadam, freesound.org/people/stamperadam/packs/6166) accordata sulla fondamentale misurata."""
import glob,os,re
import numpy as np
from mappe import load,O,B,N
R=44100; M=[]
for p in glob.glob(B+'/celesta-cc0/celeste-*.ogg'):
    m=re.search(r'celeste-([a-g])(#?)(\d)-(hard|soft)',p); n=N[m[1].upper()]+bool(m[2])+12*(int(m[3])+1); x=load(p)
    e=np.abs(x); on=int(np.argmax(e>e.max()*.05)); s=x[on+1500:on+1500+R]; F=np.abs(np.fft.rfft(s*np.hanning(len(s)),1<<19)); h=R/(1<<19); f=440*2**((n-69)/12)
    a,b=int(f*2**(-90/1200)/h),int(f*2**(90/1200)/h); c=1200*np.log2((a+np.argmax(F[a:b]))*h/f); lv=np.sqrt(np.mean(x[on:on+int(.6*R)]**2)); M.append((n,m[4],c,20*np.log10(.08/lv),on,p))
ks=sorted({m[0] for m in M}); o=['<group> ampeg_attack=0.002 ampeg_release=0.6']
for n,t,c,v,on,p in sorted(M):
    i=ks.index(n); lo=0 if i==0 else (ks[i-1]+n)//2+1; hi=127 if i==len(ks)-1 else (n+ks[i+1])//2
    o.append(f'<region> sample={os.path.relpath(p,O)}\nlokey={lo} hikey={hi} pitch_keycenter={n} tune={-round(c)} volume={min(v,30):.1f} offset={max(0,on-60)} '+('lovel=0 hivel=69' if t=='soft' else 'lovel=70 hivel=127')); print(n,t,f'{c:+.0f}c',f'{v:.0f}dB',end=' | ')
open(O+'/celesta.sfz','w').write('\n'.join(o)+'\n'); print()
