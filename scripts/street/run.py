"""Renders every building in every light, a picture at a time. Stop and start it as you like: finished ones are kept."""
import time,os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'scene.py')).read())
N=build(); setup(20); PX=720
T=[(i,s) for i,s in enumerate(ORDER)]; mid=ORDER.index('yours'); T.sort(key=lambda t:abs(t[0]-mid)); T+=[(-1,'west'),(N,'east')]
os.makedirs(D+'/tiles',exist_ok=True)
for k in('night','noon','pm','dusk','am'):
    for i,s in T:
        for on in((0,1) if s=='yours' else (0,)):
            f=f'{D}/tiles/{s}{"-on" if on else ""}_{k}.png'
            if os.path.exists(f): continue
            t=time.time(); light(k,on); camera((i+.5)*W,W,PX); sc.render.filepath=f+'.tmp.png'; bpy.ops.render.render(write_still=True); os.rename(f+'.tmp.png',f); print('DONE',k,s,on,round(time.time()-t),flush=True)
print('ALL',flush=True)
