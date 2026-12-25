"""Partiture, esecuzione (sfizz_render) e missaggio. python3 orchestra.py [fata|valzer ...]"""
import os,sys,struct,subprocess,re,glob,zlib
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from mappe import load,misura,V,O,B,N
R=44100; OUT=sys.argv[-1] if sys.argv[-1].startswith('/') else '/tmp'
def nn(s): m=re.match(r'([A-G])(#|b?)(\d)',s); return N[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
def midi(path,ev,end):
    t=[]; ult={}; pul=[] # la stessa nota ribattuta: la precedente finisce prima che cominci la nuova
    for a,d,n,v in sorted(ev):
        j=ult.get(n)
        if j is not None:
            if a-pul[j][0]<.03: continue
            pul[j][1]=min(pul[j][1],a-pul[j][0]-.004)
        ult[n]=len(pul); pul.append([a,d,n,v])
    for a,d,n,v in pul: t+=[(a,1,n,v),(a+d,0,n,0)]
    t.sort(key=lambda e:(e[0],e[1])); b=bytearray(); last=0
    def vlq(x):
        o=[x&127]; x>>=7
        while x: o.append(128|x&127); x>>=7
        return bytes(o[::-1])
    for a,on,n,v in t: k=int(max(0,a)*1920); b+=vlq(k-last)+bytes([0x90 if on else 0x80,n,v if on else 0]); last=k
    b+=vlq(max(0,int(end*1920)-last))+b'\xff\x2f\x00'
    open(path,'wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,960)+b'MTrk'+struct.pack('>I',len(b))+bytes(b))
class Parte:
    def __init__(s,nome,sfz,gain,pan,riv,jit=.007): s.nome,s.sfz,s.gain,s.pan,s.riv,s.jit,s.ev=nome,sfz,gain,pan,riv,jit,[]
    def n(s,b,d,nota,v): s.ev.append((b,d,nn(nota) if isinstance(nota,str) else nota,v))
class Brano:
    def __init__(s,nome,tempo,dur): s.nome,s.dur,s.P=nome,dur,[]; q=np.arange(0,dur+8,.05); s.q=q; s.t=np.concatenate([[0],np.cumsum(.05*60/np.array([tempo(x) for x in q[:-1]]))]); s.colpi=[]
    def T(s,b): return .15+float(np.interp(b,s.q,s.t))
    def parte(s,*a,**k): p=Parte(*a,**k); s.P.append(p); return p
    def suona(s,arco):
        fine=s.T(s.dur)+3.2; L=int(fine*R); dry=np.zeros((L,2)); wet=np.zeros((L,2)); os.makedirs('/tmp/orch',exist_ok=True)
        def rend(p):
            r=np.random.default_rng(zlib.crc32(p.nome.encode())); ev=[(max(0,s.T(b)+float(np.clip(r.normal(0,p.jit),-.018,.018))),max(.05,s.T(b+d)-s.T(b)),n,int(np.clip(v*arco(b)+r.normal(0,4),12,122))) for b,d,n,v in p.ev]
            f=f'/tmp/orch/{s.nome}_{p.nome}'; midi(f+'.mid',ev,fine); q=subprocess.run(['sfizz_render','--sfz',p.sfz if p.sfz[0]=='/' else f'{O}/{p.sfz}.sfz','--midi',f+'.mid','--wav',f+'.wav','-s',str(R),'-q','3','-p','128','--use-eot'],capture_output=True,text=True)
            if q.returncode: raise SystemExit(q.stderr+q.stdout)
            x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f+'.wav','-ac','2','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)[:L]; return p,np.pad(x,((0,L-len(x)),(0,0))),len(ev)
        with ThreadPoolExecutor(int(os.environ.get('FILI',6))) as ex:
            for p,x,k in ex.map(rend,s.P):
                h=np.sqrt((x[:len(x)//4410*4410]**2).mean(1).reshape(-1,4410).mean(1)); h=h[h>h.max()*.1]; g=.06/np.percentile(h,85)*10**(p.gain*.75/20); a=(p.pan+1)*np.pi/4; m=x.mean(1,keepdims=True); y=(x*.55+m*.45)*np.array([np.cos(a),np.sin(a)])*1.414*g; dry+=y; wet+=y*p.riv; act=np.abs(y).max(1); os.environ.get('ZITTO') or print(f'  {p.nome:14} {k:4} note  picco {20*np.log10(act.max()+1e-9):6.1f} dB  RMS {20*np.log10(np.sqrt((y**2).mean())+1e-9):6.1f} dB')
        for b,x,g,pan in s.colpi:
            i=int(s.T(b)*R); e=min(L,i+len(x)); a=(pan+1)*np.pi/4; y=x[:e-i,None]*np.array([np.cos(a),np.sin(a)])*g; dry[i:e]+=y; wet[i:e]+=y*.5
        r=np.random.default_rng(5); n=int(2.3*R); t=np.arange(n)/R; ir=np.zeros((n,2)) # sala: prime riflessioni e coda che si scurisce
        F=np.fft.rfftfreq(n,1/R)
        for c in (0,1):
            w=r.normal(size=n)
            for lo,hi,rt in ((120,700,2.0),(700,2500,1.7),(2500,6000,1.1),(6000,12000,.6)):
                S=np.fft.rfft(w)*((F>=lo)&(F<hi)); ir[:,c]+=np.fft.irfft(S,n)*10**(-3*t/rt)
            ir[:int(.022*R),c]=0; ir[:,c]*=np.minimum(1,np.maximum(0,(t-.022)/.03))
            for k in range(7): ir[int((.011+.009*k+r.uniform(0,.006))*R),c]+=14*.8**k*r.choice([-1,1])
        ir/=np.sqrt((ir**2).sum(0)); M=1<<int(np.ceil(np.log2(L+n))); rv=np.stack([np.fft.irfft(np.fft.rfft(wet[:,c],M)*np.fft.rfft(ir[:,c],M),M)[:L] for c in (0,1)],1)
        y=dry+rv; e=np.sqrt((y[:len(y)//4410*4410]**2).mean(1).reshape(-1,4410).mean(1)); y*=.09/np.sqrt((e[e>e.max()*.1]**2).mean()); m=np.abs(y); y=np.sign(y)*np.where(m>.6,.6+.3*np.tanh((m-.6)/.3),m); y[-int(.8*R):]*=np.linspace(1,0,int(.8*R))[:,None]; w=f'{OUT}/{s.nome}.wav'
        subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','2','-i','-','-c:a','pcm_s16le',w],input=y.astype(np.float32).tobytes(),check=True)
        subprocess.run(['opusenc','--quiet','--bitrate','80',w,w[:-4]+'.opus'],check=True); print(s.nome,round(L/R,1),'s',os.path.getsize(w[:-4]+'.opus')//1024,'KB opus'); return y
CEL=O+'/celesta.sfz'
def fata():
    # unita = ottavo; battuta = 4
    f=lambda b:142-(26 if b>=94 else 0)-(7 if b%16>=14 else 0)
    S=Brano('Fata_Confetto',f,98); ce=S.parte('celesta',CEL,0,.12,.38,jit=.005); cs=S.parte('celesta_sin',CEL,-5,.05,.38,jit=.005)
    v1=S.parte('violini_pizz','vl_piz',-13,-.5,.45); va=S.parte('viole_pizz','va_piz',-13,.25,.45); vc=S.parte('celli_pizz','vc_piz',-11,.4,.45); cb=S.parte('bassi_pizz','cb_piz',-10,.55,.45); bc=S.parte('clarinetto_basso','cl_sus',-11,.3,.5); vs=S.parte('violini_arco','vl_sus',-22,-.45,.6)
    G=[(None,1),('G6',.5),('E6',.5),('G6',1),('F#6',1),('D#6',1),('E6',1),('D6',.5),('D6',.5),('D6',1),('C#6',.5),('C#6',.5),('C#6',1),('C6',.5),('C6',.5),('C6',1),('B5',.5),('E6',.5),('C6',.5),('E6',.5),('B5',2)]
    H=[(None,1),('G5',.5),('E5',.5),('G5',1),('F#5',1),('C6',1),('B5',1),('G6',.5),('G6',.5),('G6',1),('F#6',.5),('F#6',.5),('F#6',1),('E6',.5),('E6',.5),('E6',1),('D#6',.5),('F#6',.5),('E6',.5),('F#6',.5),('D#6',2)]
    Em=('E2',['B3','E4','G4']); arm1=[Em,Em,Em,('D2',['B3','D4','G4']),('C#2',['A3','E4','G4']),('C2',['A3','E4','G4']),('B1',['B3','E4','G4']),('B1',['A3','D#4','F#4'])]
    arm2=[Em,Em,('C2',['C4','E4','G4']),('E2',['B3','E4','G4']),('B1',['A3','D#4','F#4']),('C#2',['A#3','E4','G4']),('B1',['A3','D#4','F#4']),('B1',['A3','D#4','F#4'])]
    def acc(b0,arm,v):
        for i,(ba,ch) in enumerate(arm):
            b=b0+i*2; cb.n(b,.9,nn(ba),v+6); vc.n(b,.9,nn(ba)+12,v)
            va.n(b+1,.8,ch[0],v-8); va.n(b+1,.8,ch[1],v-10); v1.n(b+1,.8,ch[2],v-6)
    def mel(b0,M,arm,v,raddoppio=False):
        b=b0; i=0
        for n,d in M:
            if n:
                forte=10 if (b-b0)%2==0 else 0; ce.n(b,d*.9 if d<2 else 1.8,n,v+forte-(4 if d==.5 else 0))
                if d>=1: cs.n(b,d*.85,nn(n)-(12 if raddoppio else 9 if n in('G6','E6','C6') else 8 if n in('D6','C#6') else 12),v-16)
            b+=d
    def basso(b0,ns,v):
        b=b0
        for n,d in ns: bc.n(b,d*1.02,n,v); b+=d; v+=2
    acc(0,[Em,Em,Em,Em],60); acc(8,[Em,Em,('E2',['C4','E4','A4']),('E2',['B3','D#4','F#4'])],54)
    for giro in (0,1):
        o=16+giro*32
        mel(o,G,arm1,74,giro); acc(o,arm1,56+giro*6); basso(o+14.5,[('B3',.5),('A3',.5),('G3',.5),('E3',1.2)],74)
        mel(o+16,H,arm2,80,giro); acc(o+16,arm2,58+giro*6); basso(o+30.5,[('A3',.5),('F#3',.5),('D#3',.5),('B2',1.2)],78)
        if giro:
            for i,(n,m) in enumerate([('B4','E5'),('B4','D5'),('A4','C#5'),('G4','B4'),('G4','B4'),('E4','C5'),('D#4','B4'),('D#4','A4')]): vs.n(o+i*4,4.05,n,46); vs.n(o+i*4,4.05,m,42)
    o=80; mel(o,G[:9]+[('D6',1)],arm1,66); acc(o,[Em,Em,Em,('D2',['B3','D4','G4'])],50)
    for i,n in enumerate(['E5','G5','B5','E6','G6','B6','E7','G7']): ce.n(o+8+i*.5,1.2,n,62-i*2)
    acc(o+8,[Em,('B1',['A3','D#4','F#4'])],46); cb.n(o+14,2,'E2',62); vc.n(o+14,2,'E3',56); va.n(o+14,2,'B3',50); va.n(o+14,2,'E4',48); v1.n(o+14,2,'G4',52); ce.n(o+14,3,'E7',58); ce.n(o+14,3,'E6',50); cs.n(o+14,3,'B5',42)
    return S.suona(lambda b:1+.08*np.sin(np.pi*(b%16)/16))
def valzer():
    A=['D','D','A7','A7','A7','A7','D','D','D','D7','G','Em','D','A7','D','D']; C=['Bm','Bm','F#7','F#7','F#7','F#7','Bm','Bm','G','G','D','D','E7','E7','A7','A7']; I=['D','Bm','Em','A7']; Z=['D','A7','D','D']
    acc={'D':(['D2','A1'],['F#4','A4','D4']),'D7':(['F#2','D2'],['F#4','C5','D4']),'A7':(['A1','E2'],['G4','C#5','E4']),'G':(['G1','D2'],['G4','B4','D4']),'Em':(['E2','B1'],['G4','B4','E4']),'Bm':(['B1','F#2'],['F#4','B4','D4']),'F#7':(['F#2','C#2'],['E4','A#4','C#4']),'E7':(['E2','B1'],['G#4','B4','D4'])}
    form=I+A+C+A+Z; nb=len(form); tot=nb*3
    def f(b):
        i=int(b//3); q=b%3; base=172 if i>3 else 150
        if i%8==4 and q<1: base*=.94
        if i in(19,35,51): base*=.86
        if i>=54: base*=.72
        return base*(1.05 if q<1 else .97 if q<2 else .99) # il secondo tempo arriva appena prima, alla viennese
    S=Brano('Valzer_dei_Fiocchi',f,tot); v1=S.parte('violini','vl_sus',-6,-.5,.5,jit=.006); v8=S.parte('violini_ottava','vl_sus',-13,-.35,.5); vp=S.parte('violini2_pizz','vl_piz',-15,-.25,.45); va=S.parte('viole_pizz','va_piz',-14,.2,.45); vc=S.parte('celli','vc_sus',-8,.4,.5); cp=S.parte('celli_pizz','vc_piz',-13,.45,.45); cb=S.parte('bassi_pizz','cb_piz',-9,.6,.45)
    fl=S.parte('flauto','fl_sus',-13,-.12,.6); fs=S.parte('flauto_stacc','fl_sta',-13,-.12,.6); cl=S.parte('clarinetto','cl_sus',-14,.12,.6); ob=S.parte('oboe','ob_vib',-15,.05,.6); co=S.parte('corni','co_sus',-17,-.3,.75); ar=S.parte('arpa','arpa',-10,-.65,.5)
    for i,c in enumerate(form):
        b=i*3; ba,ch=acc[c]; v=70 if i>=36 else 62
        if i<4 or i==nb-1: continue
        r=ba[i%2]; cb.n(b,1.3,r,v+10); cp.n(b,1.1,nn(r)+12,v)
        for q,w in ((1,0),(2,-7)): vp.n(b+q,.7,ch[0],v-6+w); vp.n(b+q,.7,ch[1],v-8+w); va.n(b+q,.7,ch[2],v-4+w); va.n(b+q,.7,nn(ch[0])-12 if nn(ch[0])-12>=48 else ch[0],v-10+w)
        if i>=36 or 4<=i<12 or i%4==0: co.n(b,2.95,nn(ch[2]),50); co.n(b,2.95,nn(ch[0]),46)
    for i,c in enumerate(I): # introduzione: arpa e corni
        ns=sorted(nn(x)%12 for x in acc[c][1]); s=[k for k in range(45,90) if k%12 in ns][:12]
        for k in range(6): ar.n(i*3+k*.5,2,s[k+ i%2],58+k*4)
        co.n(i*3,3,nn(acc[c][1][2]),56+i*5); co.n(i*3,3,nn(acc[c][1][0]),52+i*5); cb.n(i*3,2.5,acc[c][0][0],58)
    M=[[('F#5',2),('A5',1)],[('D6',3)],[('C#6',2),('B5',1)],[('G5',3)],[('E5',2),('G5',1)],[('C#6',2),('B5',1)],[('A5',3)],[('A5',1),('G#5',1),('A5',1)],[('F#5',2),('A5',1)],[('D6',2),('F#6',1)],[('E6',2),('D6',1)],[('B5',3)],[('A5',1.5),('B5',.5),('A5',1)],[('G5',2),('E5',1)],[('D5',3)],[('D5',1.5),(None,1.5)]]
    K=[[('B3',2),('C#4',1)],[('D4',2),('F#4',1)],[('E4',2),('C#4',1)],[('A#3',3)],[('C#4',2),('D4',1)],[('E4',2),('G4',1)],[('F#4',3)],[('F#4',2),(None,1)],[('G4',2),('F#4',1)],[('E4',1),('D4',1),('B3',1)],[('F#4',2),('E4',1)],[('D4',3)],[('E4',2),('G#4',1)],[('B4',3)],[('A4',1),('G4',1),('E4',1)],[('C#4',3)]]
    onda=[0,8,6,2,2,10,8,2,2,10,14,8,6,2,-4,-10]
    def canta(P,b0,M,v,tr=0,leg=1.06):
        for i,m in enumerate(M):
            b=b0+i*3
            for n,d in m:
                if n: P.n(b,d*(leg if d<3 or i%4!=3 else .93),nn(n)+tr,v+onda[i]+(5 if b%3==0 else 0))
                b+=d
    canta(v1,12,M,74); canta(vc,60,K,84); canta(cl,60,K,58,12); canta(v1,108,M,88); canta(v8,108,M,72,12); canta(fl,108,M,70,12); canta(ob,108+24,M[8:],62)
    for j,n in enumerate(['D4','A3','G3','A3','C#4','E4','D4','F#3','D4','C4','B3','G3','F#3','G3','F#3','D3']): vc.n(108+j*3,3.05,n,66+onda[j]); (cl.n(12+j*3,3.02,nn(n)+12 if nn(n)+12<72 else nn(n),46+onda[j]//2) if j>7 else None)
    for j,ns in ((3,['F#5','A#5','C#6','E6','C#6','A#5']),(7,['F#5','B5','D6','F#6','D6','B5']),(11,['A5','D6','F#6','A6','F#6','D6']),(15,['E6','C#6','A5','G5','E5','C#5'])):
        for k,n in enumerate(ns): fs.n(60+j*3+k*.5,.4,n,64+k*2)
    for j in (0,2,4,6,8,10,12,14):
        ch=acc[A[j]][1]; s=[k for k in range(50,100) if k%12 in {nn(x)%12 for x in ch}]
        for k in range(6): ar.n(108+j*3+k*.5,1.6,s[2+k],54+k*2)
    e=(nb-4)*3; canta(v1,e,[[('F#6',2),('E6',1)],[('C#6',2),('E6',1)],[('D6',3)]],84); canta(v8,e,[[('F#6',2),('E6',1)],[('C#6',2),('E6',1)],[('D6',3)]],64,0); canta(fl,e,[[('A6',2),('G6',1)],[('E6',2),('G6',1)],[('F#6',3)]],66); vc.n(e+6,3,'D3',74)
    for k,n in enumerate(['D3','A3','D4','F#4','A4','D5','F#5','A5','D6']): ar.n(e+6+k*.33,3,n,60+k*3)
    e+=9
    for P,ns in ((vp,['A4','D5','F#5']),(va,['D4','F#4']),(cp,['D3','A3']),(cb,['D2'])):
        for n in ns: P.n(e,1.5,n,62 if P in (vp,va) else 80)
    # triangolo e timpani, scelti dal tono piu vicino
    tr=load(sorted(glob.glob(B+'/vcsl/Idiophones/*/Triangles/Triangle3_Hit_v1*'))[0]).astype(float); tr/=np.abs(tr).max()
    for i in range(36,54): 
        if i%2==0: S.colpi.append((i*3,tr[:R*2],.018,.5))
    best={}
    for p in glob.glob(V+'Percussion/Timpani/*Hit_v*rr1*'):
        x=load(p).astype(float); s=x[8000:8000+R]; F=np.abs(np.fft.rfft(s*np.hanning(len(s)),1<<18)); h=R/(1<<18); a,b=int(60/h),int(240/h); m=69+12*np.log2((a+np.argmax(F[a:b]))*h/440)
        for n in (38,45,50): 
            if n not in best or abs(m-n)<abs(best[n][0]-n): best[n]=(m,p)
    print('  timpani:',{n:round(q[0],2) for n,q in best.items()})
    def tim(b,n,g):
        m,p=best[n]
        if abs(m-n)>3.5: return
        x=load(p).astype(float); k=2**((n-m)/12); x=np.interp(np.arange(0,len(x)-1,k),np.arange(len(x)),x)[:R*3]; S.colpi.append((b,x/np.abs(x).max(),g,.15))
    for j in (0,8): tim(108+j*3,38,.1)
    for j in (5,13): tim(108+j*3,45,.08)
    tim(e-6,45,.09); tim(e-3,38,.1); tim(e,38,.15)
    return S.suona(lambda b:1)
if __name__=='__main__':
    for k in [a for a in sys.argv[1:] if a[0]!='/']: globals()[k]()
