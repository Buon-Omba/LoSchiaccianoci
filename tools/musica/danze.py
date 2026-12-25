"""Danze originali per il gioco. python3 danze.py stile_variante ... /cartella   (es. marcia_0)"""
import sys,os,glob,zlib
import numpy as np
from orchestra import Brano,CEL,load,B,V,R
P0=B+'/vsco/Percussion/'; _c={}
def colpo(pat,k=0,dur=2.5):
    fs=sorted(glob.glob(pat)); p=fs[k%len(fs)]
    if p not in _c: x=load(p).astype(float); i=int(np.argmax(np.abs(x)>np.abs(x).max()*.04)); x=x[max(0,i-60):][:int(dur*R)]; x[-800:]*=np.linspace(1,0,800); _c[p]=x/np.abs(x).max()
    return _c[p]
SN=P0+'Snare2-HitSN_v%d*'; TAMB=P0+'Tamb1-Hit*'; TRI=P0+'Triangle3-Hit_v1*'; PIA=P0+'cymbal-crash1_mf*'; GC=P0+'BDrumNewhit_v3*'; NAC=P0+'Claves1_Hit_v1*'; SL=P0+'Sleighbells_Hit*'
SC=dict(M=[0,2,4,5,7,9,11],m=[0,2,3,5,7,8,11],f=[0,1,4,5,7,8,10],a=[0,1,4,5,7,8,11],P=[0,2,4,7,9])
SUS={'vl_sus','vc_sus','fl_sus','cl_sus','ob_vib','co_sus','tr_sus','fg_sus'}
RG=dict(vl_sus=(62,93),vl_spi=(62,91),vl_piz=(62,86),vc_sus=(45,69),fl_sus=(72,96),fl_sta=(72,98),cl_sus=(57,84),cl_sta=(57,84),ob_vib=(62,86),ob_sta=(62,86),co_sus=(50,72),tr_sta=(60,81),tr_sus=(60,81),fg_sta=(38,62),fg_sus=(45,65),cel=(72,103))
MJ=[[0,0,3,4,0,5,4,0],[0,5,3,4,0,3,4,0],[0,3,0,4,0,1,4,0],[0,4,5,4,0,3,4,0]]; MJB=[[5,5,1,1,4,4,0,4],[3,3,0,0,1,1,4,4],[5,1,4,0,3,1,4,4]]; MN=[[0,0,3,4,0,5,4,0],[0,5,3,4,0,3,4,0],[0,3,0,4,0,5,4,0]]; MNB=[[5,5,3,3,0,0,4,4],[3,3,0,0,5,3,4,4]]
# n = ottavi per battuta, t = secondi per ottavo, A/B/C/F = strumenti del canto per sezione (F = finale pieno)
ST=dict(
valzer=dict(n=6,t=.172,sc='M',key=[2,7,5,0],rh=['x...x.','x.....','x.x.x.','x..xx.'],cad='x.....',bs='x.....',ac='..x.x.',bassi=('cb_piz','vc_piz'),acc=('vl_piz','va_piz'),A=['vl_sus'],B=['vc_sus','cl_sus'],C=['ob_vib','fl_sus'],F=['vl_sus','fl_sus','vl_sus+'],pad='co_sus',arpa=1,perc='valzer'),
marcia=dict(n=8,t=.205,sc='M',key=[7,2,5],rh=['x.xxx.x.','x.x.x.x.','x..xx.x.','xxx.x.x.'],cad='x.x.x...',bs='x...x...',ac='..x...x.',bassi=('cb_piz','fg_sta'),acc=('co_sta','va_piz'),A=['tr_sta','cl_sta'],B=['vl_spi'],C=['fl_sta','ob_sta'],F=['tr_sta','vl_spi','fl_sta'],pad=None,arpa=0,perc='marcia'),
mistero=dict(n=6,t=.245,sc='m',key=[4,9,2],rh=['x..x.x','x.x..x','x.....','..xx.x'],cad='x.....',bs='x..x..',ac='..x..x',bassi=('cb_piz','fg_sta'),acc=('va_piz','vl_piz'),A=['cl_sus'],B=['fg_sus','cel'],C=['cel'],F=['cl_sus','vl_piz','cel'],pad='va_tre',arpa=0,perc='orologio'),
nonno=dict(n=6,t=.235,sc='M',key=[5,0,7],rh=['x...x.','x.x.x.','x..xx.','x...xx'],cad='x.....',bs='x.....',ac='..x.x.',bassi=('cb_piz','vc_piz'),acc=('va_piz','vl_piz'),A=['ob_vib'],B=['vl_sus'],C=['cl_sus','fg_sus'],F=['vl_sus','ob_vib','fl_sus'],pad='co_sus',arpa=1,perc=None),
notte=dict(n=8,t=.29,sc='m',key=[9,4,2],rh=['x...x...','x.....x.','x...x.x.','x.......'],cad='x.......',bs='x.......',ac='........',bassi=('cb_sus','vc_piz'),acc=(),A=['fl_sus'],B=['co_sus'],C=['cel'],F=['vl_sus','fl_sus'],pad='va_sus',arpa=2,perc=None),
battaglia=dict(n=8,t=.142,sc='m',key=[2,7,0],rh=['x.xxx.x.','xxxxx.x.','x..x..x.','xxx.xxx.'],cad='x.x.x...',bs='x.x.x.x.',ac='..xx..xx',bassi=('cb_piz','vc_spi'),acc=('va_spi','co_sta'),A=['vl_spi'],B=['tr_sta','cl_sta'],C=['fg_sta','ob_sta'],F=['vl_spi','tr_sta','fl_sta'],pad='va_tre',arpa=0,perc='battaglia'),
barcarola=dict(n=6,t=.24,sc='M',key=[7,2,9],rh=['x..x..','x.xx..','x....x','x..xxx'],cad='x.....',bs='x.....',ac='......',bassi=('cb_sus','vc_piz'),acc=(),A=['vl_sus'],B=['ob_vib','cl_sus'],C=['fl_sus'],F=['vl_sus','vc_sus','fl_sus'],pad='va_sus',arpa=2,perc=None),
spagna=dict(n=6,t=.16,sc='f',key=[4,9,2],rh=['x.xxxx','x..x.x','xxx.x.','x.x.x.'],cad='x.x...',bs='x.....',ac='..xxx.',bassi=('cb_piz','vc_piz'),acc=('va_piz','vl_piz'),A=['tr_sta'],B=['vl_sus'],C=['cl_sta','ob_sta'],F=['tr_sta','vl_spi','fl_sta'],pad='co_sus',arpa=0,perc='nacchere',pr=[[0,0,1,0,0,1,1,0],[0,1,2,1,0,1,1,0]],prB=[[3,3,2,2,1,1,0,0],[5,5,3,3,1,1,0,0]]),
arabia=dict(n=6,t=.28,sc='a',key=[7,2,4],rh=['x..xxx','x.....','xxxx..','x...xx'],cad='x.....',bs='x.....',ac='x.x...',bassi=('cb_sus','vc_piz'),acc=('va_piz',),A=['ob_vib'],B=['cl_sus'],C=['vl_sus'],F=['vl_sus','ob_vib'],pad='vc_sus',arpa=0,perc='arabia',pr=[[0]*8],prB=[[0,0,3,3,0,0,1,0],[3,3,0,0,1,1,0,0]],drone=1),
te=dict(n=8,t=.155,sc='P',key=[10,7,0],rh=['x..xxxx.','..xxx.x.','x.x.xxx.','xxxxx.x.'],cad='x.x.x...',bs='x.x.x.x.',ac='.x.x.x.x',bassi=('fg_sta','cb_piz'),acc=('vl_piz','va_piz'),A=['fl_sta'],B=['cl_sta','cel'],C=['ob_sta'],F=['fl_sta','cel','vl_piz'],pad=None,arpa=0,perc='te',pr=[[0]*8],prB=[[0]*8],drone=1),
trepak=dict(n=4,t=.14,sc='M',key=[7,2,9],rh=['xxx.','x.x.','xxxx','x.xx'],cad='x.x.',bs='x...',ac='..x.',bassi=('cb_piz','vc_spi'),acc=('va_spi','co_sta'),A=['vl_spi'],B=['vc_spi','cl_sta'],C=['ob_sta','fl_sta'],F=['vl_spi','tr_sta','fl_sta'],pad=None,arpa=0,perc='trepak'),
zufoli=dict(n=8,t=.18,sc='M',key=[2,7,5],rh=['x.x.xxx.','xxx.x.x.','x.xxx.x.','x.x.x.x.'],cad='x.x.x...',bs='x...x...',ac='..x...x.',bassi=('cb_piz','vc_piz'),acc=('va_piz','vl_piz'),A=['fl_sta','fl_sta3'],B=['ob_vib'],C=['tr_sta'],F=['fl_sta','fl_sta3','cl_sta'],pad=None,arpa=0,perc=None),
galop=dict(n=4,t=.15,sc='M',key=[5,0,7],rh=['x.xx','xx.x','x.x.','xxxx'],cad='x.x.',bs='x...',ac='.x.x',bassi=('cb_piz','fg_sta'),acc=('co_sta','va_spi'),A=['cl_sta','vl_spi'],B=['tr_sta'],C=['fl_sta','ob_sta'],F=['vl_spi','fl_sta','tr_sta'],pad=None,arpa=0,perc='galop'))
RG['vc_spi']=(45,67)
def danza(nome):
    k,var=nome.rsplit('_',1); var=int(var); Z=ST[k]; r=np.random.default_rng(zlib.crc32(nome.encode())); n=Z['n']; sc=SC[Z['sc']]; q=len(sc); key=60+Z['key'][var%len(Z['key'])]; key-=12 if key>67 else 0
    minore=Z['sc'] in 'ma'; pA=Z.get('pr',MN if minore else MJ); pB=Z.get('prB',MNB if minore else MJB); pt=lambda i:key+sc[i%q]+12*(i//q)
    def pcs(c): return {sc[j]%12 for j in ((0,2,3) if q==5 else [(c+x)%q for x in (0,2,4)])}
    def toni(c,lo,hi): s={(key+x)%12 for x in pcs(c)}; return [m for m in range(lo,hi+1) if m%12 in s]
    def vicino(i,c): return min(range(i-4,i+5),key=lambda j:(sc[j%q]%12 not in pcs(c),abs(j-i)+.1*(j<i)))
    def frase(pr,alto):
        ra,rb,rc=r.choice(len(Z['rh']),3,replace=False); ra,rb,rc=[Z['rh'][x] for x in (ra,rb,rc)]; ca=[int(x) for x in r.choice([1,1,-1,-1,2],n)]; cb=[int(x) for x in r.choice([-1,-1,1,1,-2],n)]
        arco=[0,1,3,1,0,2,3,0]; o=[]; i=alto
        for b in range(8):
            rit,cont=[(ra,ca),(ra,ca),(rb,cb),(Z['cad'],cb),(ra,ca),(rc,ca),(rb,cb),(Z['cad'],cb)][b]; c=pr[b]; ons=[s for s in range(n) if rit[s]=='x']
            i=vicino(round(.35*i+.65*(alto+arco[b])),c); bar=[]
            for j,s in enumerate(ons):
                if j: i+=cont[j]; i=max(alto-4,min(alto+7,i))
                if j and (s==n//2 and n!=6 or b in(3,7)): i=vicino(i,c)
                if b==7 and j==len(ons)-1 : i=min((x for x in range(alto-5,alto+8) if x%q==0),key=lambda x:abs(x-i))
                bar.append((s,(ons[j+1] if j+1<len(ons) else n)-s,i))
            o.append(bar)
        return o
    PA=pA[r.integers(len(pA))]; PB=pB[r.integers(len(pB))]; PC=pB[r.integers(len(pB))]
    F={'A':(frase(PA,2),PA),'B':(frase(PB,4),PB),'C':(frase(PC,1),PC)}; F['F']=F['A']
    giro=['A','A','B','A','C','B','F']; sec=8*n*Z['t']
    form=['A','B','F'] if sec*7>75 and sec*5>75 else ['A','B','A','F'] if sec*5>62 else ['A','B','A','C','F'] if sec*7>62 else giro if sec*7>34 else giro[:-1]+['C','A','B','F','F']
    nb=2+8*len(form)+2; tot=nb*n; bpm=60/Z['t']
    def tempo(b):
        i=b/n; f=1.
        if i>=nb-3: f=.86 if Z['t']>.16 else .95
        elif (i-2)%8>7 and Z['t']>.16: f=.95
        if k=='trepak': f*=1+.12*i/nb
        return bpm*f*(1.03 if n==6 and Z['t']<.2 and b%n<2 else 1)
    S=Brano(nome,tempo,tot); PP={}
    G=dict(vl_sus=-3,vc_sus=-3,fl_sus=-8,fl_sta=-6,cl_sus=-8,cl_sta=-8,ob_vib=-8,ob_sta=-9,co_sus=-9,co_sta=-14,tr_sta=-8,tr_sus=-9,fg_sus=-7,fg_sta=-10,cel=-6,vl_spi=-4,vc_spi=-8,vl_piz=-11,va_piz=-13,vc_piz=-11,cb_piz=-8,cb_sus=-12,va_spi=-14,va_tre=-22,va_sus=-17,arpa=-9); PN=dict(vl=-.5,va=.2,vc=.4,cb=.55,fl=-.12,ob=.05,cl=.12,fg=.25,co=-.3,tr=.3,ce=-.2,ar=-.6)
    def parte(ruolo,s):
        kk=(ruolo,s)
        if kk not in PP: PP[kk]=S.parte(ruolo+'_'+s,CEL if s=='cel' else s,G[s]+{'canto':0,'acc':-2,'basso':0,'pad':-8,'ornam':-5}[ruolo],PN[s[:2]],.6 if s[:2] in('fl','ob','cl','co','tr','fg') else .45,jit=.006)
        return PP[kk]
    def canta(st,o,ph,v):
        terza=st.endswith('3'); ott=st.endswith('+'); s=st.rstrip('3+'); p=parte('canto' if not ott else 'ornam',s); lo,hi=RG[s]; hh=[pt(i) for bar in ph for *_,i in bar]; me=np.mean(hh); ce=(lo+hi)/2+(2 if s in('fl_sus','fl_sta') else 0); tr=12*round((ce-me)/12)
        while max(hh)+tr>hi+2: tr-=12
        while min(hh)+tr<lo-2: tr+=12
        if ott and max(hh)+tr+12<=93: tr+=12
        for b,bar in enumerate(ph):
            for s0,d,i in bar:
                m=pt(i-2 if terza else i)+tr; a=(10 if s0==0 else 4 if s0%2==0 else 0)+[0,4,8,2,2,8,10,-2][b]
                p.n(o+b*n+s0,(d*1.05 if d<n else d*.93) if s in SUS else min(d,2)*.85,m,v+a-(8 if terza else 0))
    def base(o,c,v,pieno,b):
        ro=toni(c,28,50); fond=(key+sc[c%q])%12; f=[m for m in range(29,50) if m%12==fond]; f0=f[0] if f[0]>=31 or len(f)<2 else f[1]; qu=[m for m in ro if m!=f0 and abs(m-f0)<=8 and m%12 in((fond+7)%12,(fond+6)%12)] or [f0]
        cnt=0
        for s in range(n):
            if Z['bs'][s]=='x':
                m=f0 if cnt%2==0 and not(n<=6 and b%2 and not Z.get('drone')) else qu[0]; cnt+=1
                for bi in Z['bassi']:
                    mm=m+(12 if bi in('fg_sta','vc_piz','vc_spi') and m<41 else 0); mm+=12 if bi=='fg_sta' and mm<35 else 0; parte('basso',bi).n(o+s,(n*.98 if bi=='cb_sus' else 1.1),mm,v+(8 if s==0 else 0))
            if Z['ac'][s]=='x':
                for j,a in enumerate(Z['acc']):
                    t=toni(c,*((55,69) if a in('va_piz','va_spi','co_sta') else (64,79))); 
                    for m in (t[(b+1)%2:][:2] if j==0 or pieno else t[:1]): parte('acc',a).n(o+s,.8,m,v-6-(3 if s%2 else 0))
        if Z['pad'] and (pieno or b%8<4 or k in('notte','barcarola','arabia','mistero')):
            t=toni(c,50,67) if Z['pad']!='vc_sus' else [m for m in (f0+12,f0+19) if m>=36]
            for m in t[:2+pieno]: parte('pad',Z['pad']).n(o,n*1.02,m,v-12)
        if Z['arpa']==2 or (Z['arpa']==1 and (pieno or b%8 in(3,7))):
            t=toni(c,43,88); T=t[1:1+n//2+1]; sq=T+T[-2:0:-1]
            for s in range(n): parte('ornam','arpa').n(o+s,2.5,sq[s%len(sq)],v-4+(6 if s==0 else 0)+min(s,4))
    def perc(o,b,piu,sez):
        p=Z['perc']; c=lambda s,pat,g,pan,kk=0,d=2.: S.colpi.append((o+s+float(r.normal(0,.02)),colpo(pat,kk+int(r.integers(2)),d),g*float(r.uniform(.85,1.12)),pan))
        if p=='valzer' and piu: 
            if b%2==0: c(0,TRI,.022,.5)
            if b%8==0: c(0,PIA,.03,-.2)
        if p=='marcia':
            for s,g in ((0,.075),(2,.04),(3,.03),(4,.07),(6,.045))+(((7,.04),) if b%2 else ()): c(s,SN%(3 if g<.05 else 5),g*(1 if piu else .6),-.1)
            if piu: c(0,GC,.09,0); c(4,GC,.06,0); 
            if piu and b%4==0: c(0,PIA,.05,.2)
        if p=='orologio':
            for s in range(0,n,1 if piu else 3): c(s,NAC,.012 if s%3 else .022,.45,0,.4)
        if p=='battaglia':
            for s in range(n):
                if s in(0,3,6) or b%4==3: c(s,SN%(5 if s in(0,6) else 3),.05*(1.2 if piu else .7),-.1)
            if b%2==0: c(0,GC,.1 if piu else .06,.1)
            if piu and b%4==0: c(0,PIA,.055,.2)
        if p=='nacchere':
            for s,g in ((0,.05),(1,.025),(1.5,.025),(2,.04),(4,.04)): c(s,NAC,g*.8,-.4,0,.4)
            if piu or sez=='B': c(0,TAMB,.035,.4)
        if p=='arabia':
            c(0,TAMB,.018,.4); 
            if b%2: c(4,TAMB,.012,.4)
        if p=='te' and (b%2==0 or piu): c(0,TRI,.018,.5,0,1.2); (c(4,SL,.02,.3) if piu else None)
        if p=='trepak': c(0,TAMB,.06,.35); c(2,TAMB,.035,.35); (c(0,GC,.07,0) if piu else None); (c(0,PIA,.05,-.2) if piu and b%8==0 else None)
        if p=='galop':
            for s,g in ((0,.05),(2,.035),(3,.03)): c(s,SN%(3 if s else 5),g*(1 if piu else .55),-.1)
            if b%2==0: c(0,TRI,.018,.5,0,1.)
            if piu and b%8==0: c(0,PIA,.045,.2)
    for b in (0,1): base(b*n,0 if b==0 or Z.get('drone') else 4,56+4*b,False,b); perc(b*n,b,False,'I')
    for j,x in enumerate(form):
        o=(2+8*j)*n; ph,pr=F[x]; pieno=x=='F'; v=dict(A=72,B=74,C=68,F=88)[x]+(3 if j and x=='A' else 0); strum=Z[x]
        for h,s in enumerate(strum): canta(s,o,ph,v-(8 if h else 0))
        if x=='A' and j and k in('valzer','nonno','barcarola'): # controcanto dei celli
            for b,c in enumerate(pr): t=toni(c,48,64); parte('pad','vc_sus').n(o+b*n,n*1.02,t[(b*2)%len(t)],64)
        for b,c in enumerate(pr): base(o+b*n,c,64 if pieno else 56,pieno,b); perc(o+b*n,b,pieno,x)
    o=(nb-2)*n; t0=[m for m in toni(0,60,84)]
    for s0,g in ((0,70),(n//2 if n!=6 else 4,60),(n,76)):
        for a in ('vl_piz' if Z['t']>.16 else 'vl_spi','va_piz' if Z['t']>.16 else 'va_spi'): [parte('acc',a).n(o+s0,1.2,m,g) for m in t0[:3]]
        f0=[m for m in range(31,48) if m%12==key%12][0]; parte('basso','cb_piz').n(o+s0,1.5,f0,g); parte('basso','vc_piz').n(o+s0,1.5,f0+12,g-6)
    if Z['perc'] in('marcia','battaglia','trepak','galop','valzer'): S.colpi.append((o+n,colpo(GC),.1,0)); S.colpi.append((o+n,colpo(PIA),.05,.1))
    S.suona(lambda b:1+.07*np.sin(np.pi*((b/n-2)%8)/8))
if __name__=='__main__':
    for x in sys.argv[1:]:
        if x[0]!='/': danza(x)
