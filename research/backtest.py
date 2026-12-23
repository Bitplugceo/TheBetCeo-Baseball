import numpy as np,pandas as pd,warnings;warnings.filterwarnings('ignore')
from scipy.optimize import minimize
from sklearn.linear_model import LogisticRegression as LR,PoissonRegressor as PR
from sklearn.preprocessing import StandardScaler as S
from sklearn.pipeline import make_pipeline as MP
from sklearn.metrics import log_loss as LL
d=pd.read_pickle('data/features.pkl');d=d[(d.ns==0)].reset_index(drop=True)
for s in'ha':d[s+'lu']=d[s+'lu'].fillna(d[s+'lu'].mean())
def side(d,o,p,home):
    share=(d[p+'len'].clip(9,19.5)/27)
    return pd.DataFrame(dict(home=home*1.,tm=d[o+'tm'],lu=d[o+'lu'],rf=d[o+'rf'],spk=d[p+'sk']*share*1.5,spb=d[p+'sb']*share*1.5,spr=d[p+'sr']*share*1.5,sph=d[p+'sh']*share*1.5,pen=d[p+'pen']*(1-share)*2,ra=d[p+'ra'],tired=d[p+'tired'],park=d.park,ump=d.ump,logL=np.log(d.L)),index=d.index)
X=pd.concat([side(d,'h','a',1),side(d,'a','h',0)]);y=np.r_[d.hs,d.as_];yr=np.r_[d.y,d.y]
warm=d.y>=2022
def run(tr,te,cols=None):
    c=cols or list(X);m=MP(S(),PR(alpha=1e-3,max_iter=500)).fit(X[tr][c],y[tr]);return m,m.predict(X[te][c])
res=[]
for t in(2022,2023,2024,2025,2026):
    tr=(yr>=2021)&(yr<t);tr[:len(d)]&=d.t.values>d.t.min()+60*864e5;tr[len(d):]&=d.t.values>d.t.min()+60*864e5
    te=yr==t;m,p=run(tr,te);n=(d.y==t).sum();q=d[d.y==t].copy();q['ph'],q['pa']=p[:n],p[n:];res.append(q)
print('weights',dict(zip(X,m[-1].coef_.round(3))))
r=pd.concat(res);r['w']=(r.hs>r.as_)*1;r['T']=r.ph+r.pa;r['M']=r.ph-r.pa;tot=r.hs+r.as_
print('total: miss^2 ours %.3f  league %.3f'%(((tot-r['T'])**2).mean(),((tot-r.L)**2).mean()))
# win prob logistic on margin/scale fitted on prior years: use pythag
def pw(h,a,e=1.83): return h**e/(h**e+a**e)
r['pw']=0.
for y0 in sorted(r.y.unique()):
    B=r[r.y<y0] if (r.y<y0).any() else None
    if B is None: r.loc[r.y==y0,'pw']=(lambda x:1/(1+np.exp(-(0.12+1.8*x))))(np.log(r[r.y==y0].ph/r[r.y==y0].pa)); continue
    k=LR(C=1e6).fit(np.log(B.ph/B.pa).values[:,None],B.w); r.loc[r.y==y0,'pw']=k.predict_proba(np.log(r[r.y==y0].ph/r[r.y==y0].pa).values[:,None])[:,1]
print('win logloss ours %.4f coin(54%%) %.4f'%(LL(r.w,r.pw),LL(r.w,np.full(len(r),r.w.mean()))))
am=lambda o:np.where(o>0,100/(o+100),-o/(-o+100));dec=lambda o:np.where(o.abs()<100,np.nan,np.where(o>0,1+o/100,1-100/o.where(o!=0)))
for w in'co':
    q=r.dropna(subset=[w+'mh',w+'ma',w+'tl']);q=q[(q[w+'mh'].abs()>=100)&(q[w+'ma'].abs()>=100)].copy();h,a=am(q[w+'mh']),am(q[w+'ma']);s=h+a;q=q[(s>1)&(s<1.12)];h,a=am(q[w+'mh']),am(q[w+'ma']);q['bp']=h/(h+a);q['dh'],q['da']=dec(q[w+'mh']),dec(q[w+'ma'])
    for y0 in sorted(q.y.unique()):
        z=q[q.y==y0];Z=np.c_[np.log(z.bp/(1-z.bp)),np.log(z.pw/(1-z.pw))];import statsmodels.api as sm
        f=sm.Logit(z.w,sm.add_constant(pd.DataFrame(Z,index=z.index))).fit(disp=0);zt=z.hs+z.as_
        g=sm.OLS(zt-z[w+'tl'],sm.add_constant((z['T']-z[w+'tl']).rename('g'))).fit()
        print(w,y0,len(z),'win ll book %.4f ours %.4f'%(LL(z.w,z.bp),LL(z.w,z.pw)),'logit book %.2f ours %.2f (t %.1f)'%(f.params.iloc[1],f.params.iloc[2],f.tvalues.iloc[2]),'| total mse book %.2f ours %.2f share of our gap real %.2f (t %.1f)'%(((zt-z[w+'tl'])**2).mean(),((zt-z['T'])**2).mean(),g.params.iloc[1],g.tvalues.iloc[1]))
        for e in(0,.02,.04,.06):
            H=z.pw*z.dh-1>e;A=(1-z.pw)*z.da-1>e;pr=np.r_[(z.w*z.dh-1)[H],((1-z.w)*z.da-1)[A]]
            o=z[(z['T']-z[w+'tl'])>e*15];u=z[(z['T']-z[w+'tl'])<-e*15];ov=(o.hs+o.as_-o[w+'tl']);un=(u[w+'tl']-u.hs-u.as_);k=np.r_[ov,un];k=k[k!=0]
            ro=np.r_[np.where(ov>0,dec(o[w+'to'])-1,np.where(ov<0,-1,0)),np.where(un>0,dec(u[w+'tu'])-1,np.where(un<0,-1,0))]
            print('   winner EV>%d%%: n=%d roi %+.3f+-%.3f | total gap>%.1f: n=%d won %.3f roi %+.3f'%(e*100,len(pr),pr.mean(),1.96*pr.std()/max(1,len(pr))**.5,e*15,len(k),(k>0).mean(),np.nanmean(ro)))
import statsmodels.api as sm
q=r[r.y==2026].dropna(subset=['omh','cmh','oma','cma','otl','ctl']);q=q[(q[['omh','oma','cmh','cma']].abs()>=100).all(axis=1)]
b=lambda w:am(q[w+'mh'])/(am(q[w+'mh'])+am(q[w+'ma']));lo=lambda p:np.log(p/(1-p));mv=lo(b('c'))-lo(b('o'));gap=lo(q.pw)-lo(b('o'))
print('MOVE winner: share of our gap the line moves toward us %.3f t %.1f'%((lambda f:(f.params[1],f.tvalues[1]))(sm.OLS(np.asarray(mv),sm.add_constant(np.asarray(gap))).fit())))
print('MOVE total: %.3f t %.1f'%((lambda f:(f.params[1],f.tvalues[1]))(sm.OLS(np.asarray(q.ctl-q.otl),sm.add_constant(np.asarray(q['T']-q.otl))).fit())))
r.to_pickle('data/rated.pkl')
