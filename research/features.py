import json,sys,math,glob
from collections import defaultdict
import numpy as np,pandas as pd
G=[]
for f in sorted(glob.glob('data/mlb/*.jsonl')):
    for l in open(f):
        g=json.loads(l)
        if g['done'] and g['ty'] in(2,3) and g['hs'] is not None and g['ph'] and g['pa'] and g['ph'][0][1] and g['pa'][0][1]: G.append(g)
G={g['id']:g for g in G}; G=sorted(G.values(),key=lambda g:(g['t'],g['id']))
DAY=864e5
class R: # decayed component rates: vector sums and weight
    __slots__=('s','w','t')
    def __init__(z): z.s=None;z.w=0.;z.t=0
    def get(z,t,tau,prior,k):
        if z.s is None: return prior
        d=math.exp(-(t-z.t)/DAY/tau); return (z.s*d+k*prior)/(z.w*d+k)
    def add(z,t,tau,v,n):
        if z.s is None: z.s=np.zeros(len(v))
        d=math.exp(-(t-z.t)/DAY/tau) if z.t else 1.; z.s=z.s*d+v; z.w=z.w*d+n; z.t=t
def am(o): return None if not o else (100/(o+100) if o>0 else -o/(-o+100))
P=defaultdict(R);PEN=defaultdict(R);BAT=defaultdict(R);TEAM=defaultdict(R);DEF=defaultdict(R);LEN=defaultdict(R);PARK=defaultdict(R);UMP=defaultdict(R);BPL=defaultdict(list);last={}
LGP=np.array([.225,.085,.031,.29]);LGT=np.array([4.5]);LGB=np.array([.225,.085,.031,.24])
lgp=R();lgb=R();lgr=R();lhome=R()
def fip(v): return 13*v[2]+3*v[1]-2*v[0]+ .0*v[3]  # per batter, runs scale later
rows=[]; pend=[]
def learn(g):
    t=g['t']
    for s,o,ps,bs,rs,inn,tt in(('h','a',g['ph'],g['bh'],g['hs'],g['ih'],g['th']),('a','h',g['pa'],g['ba'],g['as'],g['ia'],g['ta'])):
        pen=np.zeros(4);pn=0
        for p in ps:
            if None in p[2:9]: continue
            bf=p[2]+p[3]+p[6]; 
            if bf<=0: continue
            v=np.array([p[7],p[6],p[8],p[3]-p[8]],float)
            P[p[0]].add(t,300,v,bf); lgp.add(t,120,v,bf)
            if p[1]: LEN[p[0]].add(t,150,np.array([float(p[2])]),1)
            else: pen+=v;pn+=bf;BPL[g[s]].append((t,p[0],p[9] or 0))
        if pn: PEN[g[s]].add(t,120,pen,pn)
        BPL[g[s]]=BPL[g[s]][-60:]
        for b in bs:
            if None in b[3:8]: continue
            pa=b[3]+b[6]
            if pa<=0: continue
            v=np.array([b[7],b[6],b[5],b[4]-b[5]],float); BAT[b[0]].add(t,400,v,pa); lgb.add(t,120,v,pa)
        if tt[0]:
            v=np.array([tt[7],tt[6]+(tt[8] or 0),tt[5],tt[2]-tt[5],(tt[3] or 0)+2*(tt[4] or 0),tt[9] or 0],float); TEAM[g[s]].add(t,120,v,tt[0])
        ha=g['hs'] if s=='h' else g['as']
        BAT['r'+g[s]].add(t,100,np.array([float(rs)]),1)
    tot=float(g['hs']+g['as']); mu=(BAT['r'+g['h']].s[0]/BAT['r'+g['h']].w+BAT['r'+g['a']].s[0]/BAT['r'+g['a']].w) if 0 else 1
    lgr.add(t,60,np.array([tot]),1)
    DEF[g['h']].add(t,100,np.array([float(g['as'])]),1);DEF[g['a']].add(t,100,np.array([float(g['hs'])]),1)
    if not g['ns']:
        PARK[g['v']].add(t,1000,np.array([tot]),1); 
        PARK['x'+g['h']].add(t,1000,np.array([0.]),1)
    PARK['away'+g['h']]; PARK['road'+g['a']].add(t,1000,np.array([tot]),1)
    if g['u']: UMP[g['u']].add(t,1000,np.array([tot-lgr.s[0]/lgr.w]),1)
    last[g['h']]=t;last[g['a']]=t
for g in G:
    t=g['t']; cut=t-4*36e5
    while pend and pend[0]['t']<=cut: learn(pend.pop(0))
    pend.append(g)
    lp=lgp.get(t,120,LGP,500);lb=lgb.get(t,120,LGB,500);L=lgr.get(t,60,np.array([9.]),50)[0]
    r=dict(id=g['id'],t=t,y=g['y'],ty=g['ty'],hs=g['hs'],as_=g['as'],L=L)
    r['h5']=sum(x or 0 for x in g['ih'][:5]);r['a5']=sum(x or 0 for x in g['ia'][:5])
    for s,ps,bs in(('h',g['ph'],g['bh']),('a',g['pa'],g['ba'])):
        sp=ps[0];q=P[sp[0]];d=math.exp(-(t-q.t)/DAY/300) if q.t else 0
        r[s+'sn']=q.w*d; v=q.get(t,300,lp,1e-9) if q.w*d>1 else lp
        n=q.w*d
        # each component has its own reliability
        k=np.array([90,190,500,900.]);z=(v*n+k*lp)/(n+k); r[s+'sp']=fip(z)-fip(lp); r[s+'sh']=z[3]-lp[3]; r[s+'sk']=z[0]-lp[0];r[s+'sb']=z[1]-lp[1];r[s+'sr']=z[2]-lp[2]
        r[s+'len']=LEN[sp[0]].get(t,150,np.array([15.]),4)[0]
        z=PEN[g[s]].get(t,120,lp,1000.);r[s+'pen']=fip(z)-fip(lp)
        r[s+'tired']=sum(x[2] for x in BPL[g[s]] if t-x[0]<3.2*DAY)/100
        z=TEAM[g[s]].get(t,120,np.array([.225,.095,.031,.19,.055,.017]),300.);r[s+'tm']=.69*z[1]+1.6*z[2]+.9*z[3]+.35*z[4]
        sl=[]
        for b in bs:
            if b[1]:
                q=BAT[b[0]];n=q.w*(math.exp(-(t-q.t)/DAY/400) if q.t else 0);v=q.get(t,400,lb,1e-9) if n>1 else lb;k=np.array([60,120,300,900.]);z=(v*n+k*lb)/(n+k);sl.append(.7*z[1]+2.0*z[2]*(1-z[1])+.95*z[3]*(1-z[1]))
        r[s+'lu']=np.mean(sl) if len(sl)>=8 else np.nan
        r[s+'rf']=BAT['r'+g[s]].get(t,100,np.array([L/2]),20)[0]-L/2;r[s+'ra']=DEF[g[s]].get(t,100,np.array([L/2]),20)[0]-L/2
        r[s+'rest']=min(4,(t-last.get(g[s],0))/DAY)
    r['park']=PARK[g['v']].get(t,1000,np.array([L]),60)[0]-PARK['road'+g['h']].get(t,1000,np.array([L]),60)[0] if not g['ns'] else 0
    r['ump']=UMP[g['u']].get(t,1000,np.array([0.]),80)[0] if g['u'] else 0
    b=next((o for o in g['o'] if o['o']),None) or next((o for o in g['o'] if o['c'][0] and o['c'][2]),None)
    r['ns']=g['ns']
    if b:
        r['bk']=b['b']
        for w,x in(('c',b['c']),('o',b['o'])):
            if x: 
                for k,v in zip(('mh','ma','tl','to','tu','rl','rh','ra_'),x): r[w+k]=v
    rows.append(r)
d=pd.DataFrame(rows);d.to_pickle('data/features.pkl');print(len(d));print(d.groupby('y').agg(n=('id','size'),ml=('cmh','count'),open=('omh','count') if 'omh' in d else ('id','size'),tot=('ctl','count')));print(d.bk.value_counts().head())
print(d.groupby('y')[['hs','as_','L']].mean())
