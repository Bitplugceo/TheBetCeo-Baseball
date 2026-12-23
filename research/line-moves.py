import re
s=open('research/backtest.py').read(); head=s.split("for w in'co':")[0]
import sys
def go(name,drop):
    h=head.replace("tr=(yr>=2021)","XX=[c for c in X if c not in %r];tr=(yr>=2021)"%(drop,)).replace("run(tr,te)","run(tr,te,XX)").replace("print(","(lambda *a:None)(")
    e={};exec(h,e);r=e['r'];np=e['np'];am=e['am'];dec=e['dec']
    q=r[r.y==2026].dropna(subset=['omh','cmh','oma','cma','otl','ctl','oto','otu','cto','ctu']);q=q[(q[['omh','oma','cmh','cma','oto','otu','cto','ctu']].abs()>=100).all(axis=1)]
    p=lambda a,b:am(a)/(am(a)+am(b));co=p(q.omh,q.oma);cc=p(q.cmh,q.cma);dh,da=dec(q.omh),dec(q.oma)
    print(name,'games',len(q),'log loss open/close/ours',*(round(e['LL'](q.w,x),4) for x in(co,cc,q.pw)))
    for t in(0,.02,.04,.06,.08):
        H=(q.pw*dh-1>t).values;A=((1-q.pw)*da-1>t).values
        ex=np.r_[(cc*dh-1)[H],((1-cc)*da-1)[A]];re_=np.r_[(q.w*dh-1)[H],((1-q.w)*da-1)[A]]
        m=np.r_[(cc-co)[H],(co-cc)[A]]
        print('  winner our edge>%d%%: bets %d, worth at closing odds %+.3f+-%.3f, really won %+.3f+-%.3f, odds moved our way %.0f%%'%(t*100,len(ex),ex.mean(),1.96*ex.std()/len(ex)**.5,re_.mean(),1.96*re_.std()/len(re_)**.5,100*((m>0).sum()/max(1,(m!=0).sum()))))
    g=q['T']-q.otl
    for t in(.3,.6,1,1.4):
        z=q[g.abs()>t];sg=np.sign(z['T']-z.otl);mv=sg*(z.ctl-z.otl);res=sg*(z.hs+z.as_-z.otl);od=np.where(sg>0,dec(z.oto),dec(z.otu));ro=np.where(res>0,od-1,np.where(res<0,-1,0))
        print('  total gap>%.1f: bets %d, line moved our way %.0f%% against %.0f%%, mean %.2f runs, won %.3f, roi %+.3f+-%.3f'%(t,len(z),100*(mv>0).mean(),100*(mv<0).mean(),mv.mean(),(res>0).sum()/(res!=0).sum(),ro.mean(),1.96*ro.std()/len(ro)**.5))
go('WITH confirmed line-ups',[]);go('WITHOUT line-ups and umpire',['lu','ump'])
