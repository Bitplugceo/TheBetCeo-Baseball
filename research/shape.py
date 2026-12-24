"""How baseball scores spread around an expected number of runs for each side. Output: SHAPE for shared/bz-formula.js."""
import numpy as np,pandas as pd,json,warnings;warnings.filterwarnings('ignore')
from scipy.stats import nbinom
from scipy.optimize import minimize_scalar
r=pd.read_pickle('data/rated.pkl').reset_index(drop=True);f=pd.read_pickle('data/features.pkl')
r=r[r.y>=2023] if (r.y>=2023).any() else r
N=30;k=np.arange(N+1);D=k[:,None]-k[None,:];I=lambda a:np.clip(a,-10,10)+10
hs=r.hs.clip(upper=N).astype(int).values;as_=r.as_.clip(upper=N).astype(int).values
# one mean per game, taken as given; calibrate level so means agree
ph=r.ph.values*hs.mean()/r.ph.mean();pa=r.pa.values*as_.mean()/r.pa.mean()
def base(mh,ma,q): return nbinom.pmf(k,q,q/(q+mh))[:,None]*nbinom.pmf(k,q,q/(q+ma))[None,:]
split=r.y.values<2026;obs=np.bincount(I(hs-as_)[split],minlength=21).astype(float)
def fit(q,idx,rounds=12):
    W=np.ones(21);W[10]=0;B=[base(ph[i],pa[i],q) for i in idx];o=np.bincount(I(hs-as_)[idx],minlength=21)+0.
    for _ in range(rounds):
        e=np.zeros(21)
        for b in B:
            p=b*W[I(D)];p/=p.sum();np.add.at(e,I(D),p)
        W=np.where(np.arange(21)==10,0,W*(o+10)/(e+10*1.));W/=W[W>0].mean()
    return W
def loss(q,W,idx):
    s=np.zeros(4)
    for i in idx:
        p=base(ph[i],pa[i],q)*W[I(D)];p/=p.sum();t=hs[i]+as_[i];d=hs[i]-as_[i]
        s-=np.log([p[hs[i],as_[i]],p[(k[:,None]+k[None,:])==t].sum(),p[D==d].sum(),p[hs[i]].sum()])
    return s/len(idx)
tr=np.where(split)[0];te=np.where(~split)[0];rng=np.random.default_rng(1);sub=rng.choice(tr,2500,replace=False);ts=rng.choice(te,1500,replace=False)
for q in(3,3.5,4,4.5,5,6,8):
    W=fit(q,sub,8);print(q,loss(q,W,sub).round(4),loss(q,W,ts).round(4))
print('--- final')
W=fit(3.6,tr,12);print('W',W.round(2).tolist())
g=[(mh,ma) for mh in(3,4.5,6) for ma in(3,4.5,6)]
for mh,ma in g:
    p=base(mh,ma,3.6)*W[I(D)];p/=p.sum();print(mh,ma,'means',(p.sum(1)*k).sum().round(3),(p.sum(0)*k).sum().round(3),'home wins',p[D>0].sum().round(3))
F=(f.set_index('id').loc[r.id]);h5=(F.h5+F.a5).values;T=ph+pa;print('first5 share',(h5.sum()/(hs+as_).sum()).round(4),h5.mean())
X=np.c_[np.ones(len(T)),T];print('first5 = a+b*T',np.linalg.lstsq(X[tr],h5[tr],rcond=None)[0])
sh=h5[tr].sum()/T[tr].sum()
for q in(3,4,5,6,7,8,10): print(q,'first5 loss',-np.log(nbinom.pmf(h5,q,q/(q+sh*T)))[tr].mean().round(4),-np.log(nbinom.pmf(h5,q,q/(q+sh*T)))[te].mean().round(4))
