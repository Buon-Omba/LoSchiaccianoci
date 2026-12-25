"""Misura i campioni (ottava, intonazione, attacco, livello) e scrive una mappa SFZ per articolazione."""
import os,re,glob,subprocess,sys,json
import numpy as np
from concurrent.futures import ThreadPoolExecutor
B=os.path.expanduser('~/.cache/schiaccianoci-campioni'); V=B+'/vsco/'; O=B+'/strumenti/sfz'; os.makedirs(O,exist_ok=True); R=44100
N=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32)
def misura(p):
    x=load(p); m=re.search(r'_([A-G])(#?)(\d)[_.]',os.path.basename(p).replace(' ','_')); n=N[m[1]]+(1 if m[2] else 0)+12*(int(m[3])+1)
    e=np.sqrt(np.convolve(x*x,np.ones(220)/220,'same')); pk=e.max(); on=int(np.argmax(e>pk*.05)); lv=np.sqrt(np.mean(x[on:on+int(.6*R)]**2)); s=x[on+int(.06*R):on+int(.06*R)+R]
    F=np.abs(np.fft.rfft(s*np.hanning(len(s)),1<<19)); hz=R/(1<<19)
    def picco(f,c=70): a,b=int(f*2**(-c/1200)/hz),int(f*2**(c/1200)/hz)+1; k=a+int(np.argmax(F[a:b])); return k*hz,F[k]
    sc={}
    for sh in (0,12):
        f=440*2**((n+sh-69)/12); sc[sh]=[picco(f*h)[1] for h in (1,2,3,4) if f*h<9000]
    f=440*2**((n+12-69)/12)
    return dict(p=p,n=n,on=on,lv=float(lv),basso=float(sc[0][0]/max(sc[12][0],sc[12][1] if len(sc[12])>1 else 0)+0),dispari=float((sc[0][2] if len(sc[0])>2 else 0)/max(sc[12][0],1e-9)),x=(F,hz))
def cent(F,hz,n):
    best=None
    for h in (1,2,3):
        f=440*2**((n-69)/12)*h
        if f>9000: break
        a,b=int(f*2**(-70/1200)/hz),int(f*2**(70/1200)/hz)+1; k=a+int(np.argmax(F[a:b])); q=(F[k],1200*np.log2(k*hz/f))
        if best is None or q[0]>best[0]: best=q
    return best[1]
ART={ # nome: (glob, attacco s, rilascio s, one-shot)
'vl_sus':('Strings/Violin Section/susVib/*',.05,.32,0),'vl_piz':('Strings/Violin Section/Pizz/*',.001,.5,1),'vl_spi':('Strings/Violin Section/Spic/*',.001,.3,1),
'va_sus':('Strings/Viola Section/susvib/*',.06,.32,0),'va_piz':('Strings/Viola Section/pizz/*',.001,.5,1),
'vc_sus':('Strings/Cello Section/susvib/*',.06,.35,0),'vc_piz':('Strings/Cello Section/pizzT/*',.001,.5,1),'cb_piz':('Strings/Solo Contrabass/Pizz/*',.001,.6,1),
'arpa':('Strings/Harp/*',.001,1.2,1),'fl_sus':('Woodwinds/Flute/susvib/*',.03,.16,0),'fl_sta':('Woodwinds/Flute/stac/*',.002,.15,1),'cl_sus':('Woodwinds/Clarinet/susLong/*',.03,.15,0),'ob_vib':('Woodwinds/Oboe/Vib/*',.03,.15,0),
'tr_sta':('Brass/Trumpet/stac/*',.002,.12,1),'tr_sus':('Brass/Trumpet/sus/*',.02,.15,0),'co_sta':('Brass/F Horn/stac/*',.002,.15,1),'fg_sta':('Woodwinds/Bassoon/stac/*',.002,.12,1),'fg_sus':('Woodwinds/Bassoon/vib/*',.03,.15,0),'cl_sta':('Woodwinds/Clarinet/stac/*',.002,.12,1),'ob_sta':('Woodwinds/Oboe/Stacc/*',.002,.12,1),
'va_spi':('Strings/Viola Section/spic/*',.001,.3,1),'vc_spi':('Strings/Cello Section/spic/*',.001,.3,1),'va_tre':('Strings/Viola Section/trem/*',.05,.3,0),'vl_tre':('Strings/Violin Section/Trem/*',.05,.3,0),'cb_sus':('Strings/Solo Contrabass/SusVib/*',.05,.4,0),
'co_sus':('Brass/F Horn/sus/*',.05,.3,0)}
def fai(nome):
    g,at,rl,shot=ART[nome]; fs=sorted(p for p in glob.glob(V+g) if p.endswith('.wav')); M=[misura(p) for p in fs]
    b=float(np.median([m['basso'] for m in M])); sh=12 if b<.12 else 0
    keys=sorted({m['n']+sh for m in M}); rows=[]; ce=[]
    for m in M:
        m['k']=m['n']+sh; m['c']=cent(*m['x'],m['k']); ce.append(m['c']); m['v']=int(re.search(r'_v(\d)',m['p'])[1]) if re.search(r'_v(\d)',m['p']) else 1; r=re.search(r'rr(\d)',m['p'],re.I); m['r']=int(r[1]) if r else 1
    out=['<group>']; tgt=.08
    for i,k in enumerate(keys):
        lo=0 if i==0 else (keys[i-1]+k)//2+1; hi=127 if i==len(keys)-1 else (k+keys[i+1])//2; vs=sorted({m['v'] for m in M if m['k']==k})
        if nome=='cl_sus' and i==0: lo=0
        for j,v in enumerate(vs):
            q=[m for m in M if m['k']==k and m['v']==v]; q.sort(key=lambda m:m['r'])
            for s,m in enumerate(q):
                c=m['c'] if abs(m['c'])<38 else float(np.median(ce)); vol=float(np.clip(20*np.log10(tgt/max(m['lv'],1e-6)),-24,30))
                out.append(f"<region> sample={os.path.relpath(m['p'],O)}\nlokey={lo} hikey={hi} pitch_keycenter={k} tune={-round(c)} volume={vol:.1f} lovel={j*128//len(vs)} hivel={(j+1)*128//len(vs)-1} seq_length={len(q)} seq_position={s+1} offset={max(0,m['on']-90)} ampeg_attack={at} ampeg_release={rl}"+(' loop_mode=one_shot' if shot and nome!='arpa' else ''))
    open(f'{O}/{nome}.sfz','w').write('\n'.join(out)+'\n')
    return f"{nome:7} {len(M):3} campioni  ottava +{sh:<2} (bassa {b:.3f})  note {keys[0]}-{keys[-1]}  scarto medio {np.median(ce):+.0f}c  max {max(map(abs,ce)):.0f}c"
if __name__=='__main__':
    with ThreadPoolExecutor(6) as ex: print('\n'.join(ex.map(fai,ART)))
