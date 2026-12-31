"""Every tray and every front, 1440 wide on nothing. Finished ones are kept."""
import os,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'scene.py')).read())
os.makedirs(D+'/parts',exist_ok=True)
for n in ['spanner','hosting','security','google','booking','words','photos']+['front-'+k for k in FRONTS]:
    o=f'{D}/parts/{n}.png'
    if os.path.exists(o): continue
    t=time.time(); render(n,1440,48,D+'/parts/tmp_.png'); os.rename(D+'/parts/tmp_.png',o); print('DONE',n,round(time.time()-t),flush=True)
print('ALL',flush=True)
q=[at(x,y,H) for x,y in((-SW/2,SL/2),(SW/2,SL/2),(-SW/2,-SL/2),(SW/2,-SL/2))]; print('screen corners (tl tr bl br)',[(round(a*100,3),round(b*100,3)) for a,b in q]); print('step',H*math.cos(EL)/FW)
