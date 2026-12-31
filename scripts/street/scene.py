import bpy, math, random, sys, os
from mathutils import Vector
W=5.2           # one shop
PITCH=11        # degrees the camera looks down
import os
D=os.environ.get('STREET','/tmp/street')
ORDER=['photographer','heating','bakery','barber','florist','yours','grooming','lashes','garage','tattoo','personal-trainer','electrician','windows']

def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
col=sc.collection
M={}
def mat(name,color=None,rough=.7,metal=0,emit=None,es=0,coat=0,noise=0):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    c=hexc(color) if isinstance(color,str) else (color or (.8,.8,.8,1))
    b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=hexc(emit); b.inputs['Emission Strength'].default_value=es
    if noise:
        g=nt.nodes.new('ShaderNodeNewGeometry'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3; n.inputs['Detail'].default_value=6
        r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=1-noise; r.inputs['To Max'].default_value=1+noise*.6
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs['Factor'].default_value=1; mx.inputs[6].default_value=c
        nt.links.new(g.outputs['Position'],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],r.inputs['Value']); nt.links.new(r.outputs[0],mx.inputs[7]); nt.links.new(mx.outputs[2],b.inputs['Base Color'])
    M[name]=m; return m

def brick(name,c1,c2,mortar,sx=.225,sz=.075,bump=.35,rough=.88,plane='xz'):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; L=nt.links; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    g=nt.nodes.new('ShaderNodeNewGeometry'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); cb=nt.nodes.new('ShaderNodeCombineXYZ'); L.new(g.outputs['Position'],sp.inputs[0])
    ad=nt.nodes.new('ShaderNodeMath'); ad.operation='ADD'; L.new(sp.outputs[0],ad.inputs[0]); L.new(sp.outputs[1],ad.inputs[1])
    L.new(ad.outputs[0] if plane=='xz' else sp.outputs[0],cb.inputs[0]); L.new(sp.outputs[2] if plane=='xz' else sp.outputs[1],cb.inputs[1])
    t=nt.nodes.new('ShaderNodeTexBrick'); t.inputs['Scale'].default_value=1; t.inputs['Brick Width'].default_value=sx; t.inputs['Row Height'].default_value=sz; t.inputs['Mortar Size'].default_value=.006; t.inputs['Mortar Smooth'].default_value=.3
    t.inputs['Color1'].default_value=hexc(c1); t.inputs['Color2'].default_value=hexc(c2); t.inputs['Mortar'].default_value=hexc(mortar); t.inputs['Bias'].default_value=-.1
    L.new(cb.outputs[0],t.inputs['Vector'])
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.4; n.inputs['Detail'].default_value=8; L.new(g.outputs['Position'],n.inputs['Vector'])
    r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=.68; r.inputs['To Max'].default_value=1.12; L.new(n.outputs['Fac'],r.inputs['Value'])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs['Factor'].default_value=1; L.new(t.outputs['Color'],mx.inputs[6]); L.new(r.outputs[0],mx.inputs[7]); L.new(mx.outputs[2],b.inputs['Base Color'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.01; bp.invert=True; L.new(t.outputs['Fac'],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    M[name]=m; return m

def add(o,m=None):
    col.objects.link(o)
    if m: o.data.materials.append(m)
    return o
def box(x0,x1,y0,y1,z0,z1,m,bev=.012):
    v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    me=bpy.data.meshes.new('b'); me.from_pydata(v,[],f); me.update(); o=add(bpy.data.objects.new('b',me),m)
    if bev and min(x1-x0,y1-y0,z1-z0)>bev*2.2:
        d=o.modifiers.new('v','BEVEL'); d.width=bev; d.segments=2; d.limit_method='NONE'
    return o
def poly(vs,fs,m):
    me=bpy.data.meshes.new('p'); me.from_pydata(vs,[],fs); me.update(); return add(bpy.data.objects.new('p',me),m)
def cyl(x,y,z0,z1,r,m,r2=None,n=24):
    r2=r if r2 is None else r2; vs=[];fs=[]
    for i in range(n):
        a=2*math.pi*i/n; vs+= [(x+r*math.cos(a),y+r*math.sin(a),z0),(x+r2*math.cos(a),y+r2*math.sin(a),z1)]
    for i in range(n): j=(i+1)%n; fs.append((2*i,2*j,2*j+1,2*i+1))
    fs.append(tuple(2*i+1 for i in range(n))); fs.append(tuple(2*i for i in reversed(range(n))))
    o=poly(vs,fs,m); 
    for p in o.data.polygons[:n]: p.use_smooth=True
    return o
def ball(x,y,z,r,m,sz=1,seg=20):
    me=bpy.data.meshes.new('s'); import bmesh; bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=r); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    o=add(bpy.data.objects.new('s',me),m); o.location=(x,y,z); o.scale=(1,1,sz); return o
def text(s,x,y,z,h,m,font,maxw=None,ext=.02,align='CENTER'):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.font=bpy.data.fonts.load(font,check_existing=True); c.size=h; c.extrude=ext; c.align_x=align; c.align_y='CENTER'; c.resolution_u=6; c.fill_mode='FRONT'
    o=bpy.data.objects.new('t',c); col.objects.link(o); c.materials.append(m); o.rotation_euler=(math.pi/2,0,0); o.location=(x,y,z)
    bpy.context.view_layer.update()
    if maxw and o.dimensions.x>maxw: c.size*=maxw/o.dimensions.x
    # centre on the ink, not the line box
    bpy.context.view_layer.update(); b=[Vector(v) for v in o.bound_box]; mid=(min(v.y for v in b)+max(v.y for v in b))/2; o.location.z-=mid
    return o
def lampmat(name,c,s):
    m=mat(name,c,.4,emit=c,es=s); m['lit']=s; return m

STONE=mat('stone','#cfc6b6',.85,noise=.18); STONED=mat('stoned','#8d877c',.9,noise=.2)
WHITE=mat('white','#ece8df',.5); GLASS=mat('glassdark','#1a2026',.06,coat=.6); LEAD=mat('lead','#5b6066',.5)
IRON=mat('iron','#15181b',.35,metal=.3); BRASS=mat('brass','#c69a4b',.25,metal=1)
SLATE=brick('slate','#3f464f','#565d66','#23272c',.26,.17,.6,.55); TILE=brick('tile','#8b4a36','#9d5a42','#47271f',.24,.17,.6,.8)
REDB=brick('redb','#8a4331','#a5573f','#b9a893'); YELB=brick('yelb','#b89d6c','#cab487','#cfc6b2'); BRNB=brick('brnb','#6d4638','#83594a','#a89b8a'); GREB=brick('greb','#77716a','#8d877e','#b5aea2')
WARM=lampmat('warm','#ffb765',0)
BULB=lampmat('bulb','#ffc27a',0); LAMP=lampmat('lampg','#ffd9a0',0)
R=random.Random(7)

SHOPS={
 'bakery':dict(n='Honeycomb Bakehouse',p='#e2b83f',t='#1a1612',b=YELB,door='#1a1612',roof='slate',aw=('#e8c14c','#fbf4e1')),
 'barber':dict(n='Fade & Fellow',p='#efe6d0',t='#a81f16',b=REDB,door='#a81f16',roof='flat'),
 'grooming':dict(n='Bramble & Bone',p='#0a5550',t='#f3dfae',b='#dfe4dd',door='#0d7d77',roof='gable'),
 'electrician':dict(n='Brightline',p='#83867b',t='#12130f',b=BRNB,door='#f0b40f',roof='flat'),
 'florist':dict(n='Wild Stem',p='#1d3d2d',t='#fbe9ec',b='#efcfd2',door='#1d3d2d',roof='slate',aw=('#f2c7cf','#fff6f4')),
 'heating':dict(n='Thornley Heating',p='#a2948a',t='#1c120c',b=REDB,door='#f2541b',roof='gable'),
 'lashes':dict(n='Kestrel Lash Studio',p='#2b1610',t='#f6d9c8',b=BRNB,door='#d63c28',roof='slate'),
 'garage':dict(n='Northgate Motors',p='#1b1a2a',t='#f4f4f7',b=GREB,door='#2f5fdc',roof='flat'),
 'personal-trainer':dict(n='IRONFIELD',p='#121110',t='#efeee9',b=REDB,door='#dd5a2f',roof='flat'),
 'photographer':dict(n='Harbour Light',p='#8ea1a8',t='#132023',b='#e9ebe8',door='#2c4a53',roof='slate'),
 'tattoo':dict(n='Black Fern Tattoo',p='#e4dac2',t='#100e0b',b='#34363a',door='#100e0b',roof='gable'),
 'windows':dict(n='Clearwater',p='#bcd9e2',t='#0d3446',b=YELB,door='#f3d51b',roof='slate'),
 'yours':dict(n='',p='#f4f1ea',t='#111111',b=REDB,door='#1f5fe0',roof='slate'),
}
# where the display window sits, from the shop's own left edge and the pavement
WX0,WX1,WZ0,WZ1=.32,3.92,.62,.62+3.6*860/1440
FZ0,FZ1=3.02,3.60

def sash(xc,z0,w,h,frame,lit=False,arch=None):
    y=-.02
    box(xc-w/2-.09,xc+w/2+.09,-.09,.1,z0-.12,z0,STONE)                       # sill
    box(xc-w/2-.07,xc+w/2+.07,-.05,.1,z0+h,z0+h+.2,STONE if arch is None else arch) # lintel
    box(xc-w/2,xc+w/2,.10,.14,z0,z0+h,WARM if lit else GLASS,0)
    f=.055
    for a,b,c,d in((xc-w/2,xc-w/2+f,z0,z0+h),(xc+w/2-f,xc+w/2,z0,z0+h),(xc-w/2,xc+w/2,z0,z0+f),(xc-w/2,xc+w/2,z0+h-f,z0+h),(xc-w/2,xc+w/2,z0+h/2-f/2,z0+h/2+f/2)): box(a,b,.03,.1,c,d,frame,.006)
    box(xc-.013,xc+.013,.05,.1,z0,z0+h,frame,0)
    if lit or R.random()<.5:                                                   # curtains
        cm=mat('curt','#d9c8ab',.9)
        for s in(-1,1): box(xc+s*w/2-(.0 if s<0 else w*.2),xc+s*w/2+(w*.2 if s<0 else 0),.09,.105,z0,z0+h,cm,0)

def awning(x0,x1,a,b):
    n=12; z1,z0=3.02,2.88; y1,y0=-.12,-.72; ma=mat('aw'+a,a,.85); mb=mat('aw'+b,b,.85)
    for i in range(n):
        u0=x0+(x1-x0)*i/n; u1=x0+(x1-x0)*(i+1)/n; m=ma if i%2==0 else mb
        poly([(u0,y1,z1),(u1,y1,z1),(u1,y0,z0),(u0,y0,z0)],[(0,1,2,3)],m)
        k=8; vs=[(u0,y0,z0),(u1,y0,z0)]+[(u1-(u1-u0)*j/k,y0,z0-.08-.05*math.sin(math.pi*j/k)) for j in range(k+1)]
        poly(vs,[tuple(range(len(vs)))],m)

def shop(i,s):
    c=SHOPS[s]; X=i*W; P=mat('p'+s,c['p'],.42,coat=.25); T=mat('t'+s,c['t'],.4); DR=mat('d'+s,c['door'],.35,coat=.4)
    wall=c['b'] if not isinstance(c['b'],str) else mat('w'+s,c['b'],.8,noise=.1)
    tall={'gable':6.35,'slate':6.35,'flat':6.75}[c['roof']]+(.0,.25,-.12,.14)[(i*3)%4]
    # walls (upper floor), with window holes faked by proud frames
    zz=4.25; hh=1.45; arr={0:(1.05,2.6,4.15),1:(1.5,3.7)}[i%2]
    if s=='yours': arr=(.85,4.35)
    ww=.86 if len(arr)==3 or s=='yours' else 1.15
    box(X,X+W,0,.3,3.7,zz,wall,0); box(X,X+W,0,.3,zz+hh,tall,wall,0); box(X,X+W,.3,3,3.7,tall,wall,0)
    e=[X]+[v for xc in arr for v in (X+xc-ww/2,X+xc+ww/2)]+[X+W]
    for a_,b_ in zip(e[::2],e[1::2]): box(a_,b_,0,.3,zz,zz+hh,wall,0)
    box(X,X+W,.25,3,0,3.75,wall,0)
    # shopfront
    box(X+.02,X+W-.02,-.02,.25,0,WZ0-.06,P); 
    for k in(0,1): 
        for a,b in((.4,1.45),(1.6,2.65),(2.8,3.85)): box(X+a,X+b,-.045,0,.14,.46,P,.02) if k==0 else None
    for a,b in((.04,.27),(3.97,4.16),(5.0,5.17)):                               # pilasters
        box(X+a,X+b,-.11,.2,0,FZ0,P); box(X+a-.03,X+b+.03,-.15,.2,0,.26,P); box(X+a-.03,X+b+.03,-.16,.2,FZ0-.16,FZ0,P)
    box(X+.27,X+3.97,-.09,.2,WZ0-.07,WZ0,P); box(X+.27,X+3.97,-.05,.2,WZ1,FZ0,P)
    # the display window: the website itself
    if s=='yours':
        wm=mat('yourswin','#ffe9c4',.3,emit='#ffd9a0',es=0)
    else:
        wm=bpy.data.materials.new('win'+s); wm.use_nodes=True; nt=wm.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{D}/tex/{s}.png'); t.extension='EXTEND'
        nt.links.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Base Color'].default_value=(.01,.01,.01,1); b.inputs['Roughness'].default_value=.25; wm['site']=1
    me=bpy.data.meshes.new('w'); me.from_pydata([(X+WX0,.03,WZ0),(X+WX1,.03,WZ0),(X+WX1,.03,WZ1),(X+WX0,.03,WZ1)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); 
    for k,u in enumerate(((0,0),(1,0),(1,1),(0,1))): uv.data[k].uv=u
    add(bpy.data.objects.new('w',me),wm)
    # door
    box(X+4.16,X+5.0,.12,.16,.1,2.35,DR); box(X+4.3,X+4.86,.10,.13,1.0,2.2,WARM if s!='yours' else GLASS,0)
    for a,b,z0,z1 in((4.26,4.90,.96,1.0),(4.26,4.90,2.2,2.24),(4.26,4.3,.96,2.24),(4.86,4.9,.96,2.24)): box(X+a,X+b,.09,.13,z0,z1,DR,0)
    box(X+4.3,X+4.86,.10,.12,.22,.84,DR,.02); box(X+4.16,X+5.0,.13,.16,2.42,FZ0-.05,WARM if s!='yours' else GLASS,0); box(X+4.16,X+5.0,.08,.14,2.35,2.42,P,0)
    ball(X+4.84,.06,1.12+.0,.035,BRASS); box(X+4.12,X+5.04,-.22,.2,0,.1,STONE)
    # fascia, cornice, name
    box(X+.03,X+W-.03,-.16,.1,FZ0,FZ1,P); box(X,X+W,-.30,.1,FZ1,FZ1+.07,P); box(X,X+W,-.24,.1,FZ1+.07,FZ1+.14,P)
    for a in(.0,W-.2): box(X+a,X+a+.2,-.26,.1,FZ0-.02,FZ1,P,.03)
    if c['n']: text(c['n'],X+W/2,-.17,(FZ0+FZ1)/2,.46 if s!='personal-trainer' else .5,T,f'{D}/f/{s}.ttf',4.35)
    l=bpy.data.lights.new('S','AREA'); l.shape='RECTANGLE'; l.size=4.4; l.size_y=.08; l.color=(1,.74,.45); l.energy=0; l['e']=85; o=bpy.data.objects.new('S',l); o.location=(X+W/2,-.62,FZ1+.32); o.rotation_euler=(math.radians(-42),0,0); o.visible_camera=False; o.visible_glossy=False; col.objects.link(o)
    for a in(1.1,2.6,4.1): box(X+a-.01,X+a+.01,-.6,-.2,FZ1+.3,FZ1+.32,IRON,0); box(X+a-.01,X+a+.01,-.24,-.22,FZ1+.1,FZ1+.32,IRON,0); cyl(X+a,-.62,FZ1+.2,FZ1+.36,.13,IRON,.03,n=16)
    if 'aw' in c: awning(X+.1,X+4.05,*c['aw'])
    # upstairs
    fr=WHITE
    arch=None if isinstance(c['b'],str) else (STONE if i%3 else c['b'])
    for q,xc in enumerate(arr): sash(X+xc,zz,ww,hh,fr,lit=(R.random()<.33 and s!='yours'),arch=arch)
    # the top
    if c['roof']=='flat':
        box(X-.0,X+W,-.14,.1,tall-.42,tall-.28,STONE); box(X-.02,X+W+.02,-.09,.3,tall-.05,tall+.07,STONED)
        poly([(X,.3,tall+.012),(X+W,.3,tall+.012),(X+W,3,tall+.012),(X,3,tall+.012)],[(0,1,2,3)],LEAD); top=tall
    elif c['roof']=='slate':
        box(X,X+W,-.2,.1,tall-.02,tall+.1,WHITE); box(X,X+W,-.12,.05,tall-.14,tall-.02,STONE)
        m=SLATE if i%4 else TILE; poly([(X,-.24,tall+.1),(X+W,-.24,tall+.1),(X+W,2.2,tall+1.45),(X,2.2,tall+1.45)],[(0,1,2,3)],m); box(X,X+W,2.1,2.3,tall+1.4,tall+1.5,STONED); top=tall+1.5
        poly([(X,-.24,tall+.1),(X,2.2,tall+1.45),(X,2.2,tall)],[(0,1,2)],wall); poly([(X+W,-.24,tall+.1),(X+W,2.2,tall+1.45),(X+W,2.2,tall)],[(0,1,2)],wall)
    else:
        a=tall; pk=tall+1.5
        poly([(X,0,a),(X+W,0,a),(X+W/2,0,pk),(X,2.5,a),(X+W,2.5,a),(X+W/2,2.5,pk)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],wall)
        for s0,s1 in(((X-.02,a-.02),(X+W/2,pk+.1)),((X+W/2,pk+.1),(X+W+.02,a-.02))):
            (xa,za),(xb,zb)=s0,s1; poly([(xa,-.1,za-.05),(xb,-.1,zb-.05),(xb,-.1,zb+.08),(xa,-.1,za+.08),(xa,.5,za-.05),(xb,.5,zb-.05),(xb,.5,zb+.08),(xa,.5,za+.08)],[(0,1,2,3),(3,2,6,7),(0,4,5,1),(4,7,6,5)],WHITE if isinstance(c['b'],str) else STONE)
        cyl2=cyl(0,0,0,.05,.32,STONE); cyl2.rotation_euler=(math.pi/2,0,0); cyl2.location=(X+W/2,-.0,tall+.55); g=cyl(0,0,0,.02,.24,WARM if i%2 else GLASS); g.rotation_euler=(math.pi/2,0,0); g.location=(X+W/2,-.05,tall+.55); top=pk
    if i%2==0 or c['roof']=='slate':                                              # chimney
        cx=X+(.55 if i%2 else W-.6); bm=c['b'] if not isinstance(c['b'],str) else REDB
        box(cx-.42,cx+.42,1.5,2.2,tall-.2,tall+2.0,bm,0); box(cx-.47,cx+.47,1.45,2.25,tall+1.9,tall+2.02,STONED)
        for k in(-.22,.22): cyl(cx+k,1.85,tall+2.0,tall+2.38,.1,mat('pot','#a85d3f',.8),.08)
    cyl(X+.02,-.07,.1,tall-.15,.045,IRON,n=12)                                     # drainpipe on the join
    props(s,X)

def flowers(x,y,z,r,cols,n):
    for k in range(n):
        a=R.random()*6.28; d=r*math.sqrt(R.random()); ball(x+d*math.cos(a),y+d*math.sin(a),z+R.random()*r*.9,.05+R.random()*.035,mat('fl'+(q:=R.choice(cols)),q,.7),seg=10)
def bucket(x,y,cols): 
    cyl(x,y,.0,.36,.15,mat('zinc','#a7adb0',.35,metal=.8),.19); leaf=['#2f5a36','#3d6d42']; flowers(x,y,.38,.2,leaf,16); flowers(x,y,.47,.22,cols,22)
def bay(x,y,pot): 
    box(x-.2,x+.2,y-.2,y+.2,0,.42,pot,.02); cyl(x,y,.4,.95,.03,mat('trunk','#4a3526',.9)); g=mat('bay','#27472c',.85,noise=.3)
    ball(x,y,1.2,.33,g); [ball(x+.3*math.cos(a)*math.cos(b),y+.3*math.sin(a)*math.cos(b),1.2+.3*math.sin(b),.075,g,seg=8) for a,b in ((R.random()*6.28,R.random()*3-1.5) for _ in range(60))]

def props(s,X):
    if s=='florist':
        for k,x in enumerate((.35,.78,1.2,3.0,3.42,3.85)): bucket(X+x,-.62-(k%2)*.22,[['#e35d8a','#f4a7bd'],['#f6e7ea','#f7c9d3'],['#8455b0','#b58ad6'],['#e8486b','#ff9db0'],['#f3b13c','#f7d27a'],['#fff3f0','#eec7d2']][k])
    if s=='bakery':
        w=mat('bench','#7a4f2d',.7,noise=.2)
        for k in range(3): box(X+.7,X+2.9,-.92+k*.13,-.82+k*.13,.42,.46,w)
        for x in(.9,2.7): box(X+x,X+x+.07,-.9,-.5,0,.42,IRON)
    if s=='barber':
        x=X+4.06; cyl(x,-.34,1.55,2.45,.075,WHITE); 
        for k in range(9):
            z=1.58+k*.095
            vs=[];n=16
            for j in range(n+1):
                a=math.pi+math.pi*j/n; vs+=[(x+.079*math.cos(a),-.34+.079*math.sin(a),z+.10*j/n-.03),(x+.079*math.cos(a),-.34+.079*math.sin(a),z+.10*j/n+.008)]
            poly(vs,[(2*j,2*j+2,2*j+3,2*j+1) for j in range(n)],mat('pred','#c0211a',.4) if k%2 else mat('pblu','#1c3f94',.4))
        for z in(1.5,2.45): cyl(x,-.34,z,z+.07,.1,BRASS)
        ball(x,-.34,2.58,.075,LAMP); box(x-.02,x+.02,-.34,0,2.47,2.5,BRASS)
    if s in('grooming','lashes'): 
        bay(X+.2+3.88,-.62,mat('pot'+s,SHOPS[s]['door'],.5)); 
    if s=='photographer': bay(X+4.08,-.62,mat('potp','#2c4a53',.5))
    if s=='garage':
        r=mat('rub','#141414',.8)
        for k in range(3):
            bpy.ops.mesh.primitive_torus_add(major_radius=.27,minor_radius=.1,location=(X+4.04,-.68,.1+k*.2)); bpy.context.object.data.materials.append(r); bpy.ops.object.shade_smooth()
    if s=='personal-trainer':
        o=mat('kb','#d4552b',.45,coat=.4)
        for k,(x,r) in enumerate(((.6,.2),(1.12,.17),(1.55,.14))):
            ball(X+x,-.62,r,r,o); bpy.ops.mesh.primitive_torus_add(major_radius=r*.62,minor_radius=r*.17,location=(X+x,-.62,r*2.05),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(o); bpy.ops.object.shade_smooth()
    if s=='electrician':
        for k,(x,z) in enumerate(((4.3,2.05),(4.72,1.72))):
            cyl(X+x,-.5,z+.2,3.05,.012,mat('flex','#f0b40f',.5),n=8); cyl(X+x,-.5,z+.12,z+.34,.05,mat('flex','#f0b40f',.5)); ball(X+x,-.5,z,.13,LAMP)
        box(X+4.2,X+4.82,-.52,-.1,3.03,3.06,IRON)
    if s=='windows':
        al=mat('alu','#c9cdd0',.3,metal=.9); 
        def lean(z): return -1.0+.75*z/6
        for x in(4.35,4.75):
            for k in range(1): poly([(X+x,lean(0),0),(X+x+.05,lean(0),0),(X+x+.05,lean(5.6),5.6),(X+x,lean(5.6),5.6),(X+x,lean(0)+.06,0),(X+x+.05,lean(0)+.06,0),(X+x+.05,lean(5.6)+.06,5.6),(X+x,lean(5.6)+.06,5.6)],[(0,1,2,3),(4,7,6,5),(0,3,7,4),(1,5,6,2)],al)
        for k in range(19): z=.25+k*.29; box(X+4.38,X+4.77,lean(z)+.01,lean(z)+.045,z,z+.03,al,0)
        cyl(X+3.7,-.75,0,.3,.14,mat('bk','#f3d51b',.4),.18)
    if s=='heating':
        rm=mat('rad','#f4f2ee',.4)
        for k in range(9): box(X+.55+k*.1,X+.62+k*.1,-.55,-.43,.1,.72,rm,.02)
        box(X+.5,X+1.5,-.53,-.45,.14,.2,rm); box(X+.5,X+1.5,-.53,-.45,.62,.68,rm)
    if s=='tattoo':
        box(X+4.95,X+4.99,-.95,-.1,2.72,2.76,IRON); 
        o=cyl(0,0,0,.05,.3,mat('ptattoo2','#e4dac2',.5)); o.rotation_euler=(math.pi/2,0,0); o.location=(X+4.6,-.6,2.36)
        text('BF',X+4.6,-.67,2.36,.3,mat('ttattoo2','#100e0b',.4),f'{D}/f/tattoo.ttf',.42); box(X+4.59,X+4.61,-.62,-.6,2.64,2.76,IRON,0); box(X+4.45,X+4.99,-.63,-.59,2.74,2.77,IRON,0)
    if s=='yours':
        # the agent's board, fixed to the wall between the upstairs windows
        b=mat('board','#ffffff',.5); n=mat('boardb','#1f5fe0',.5); f=D+'/f/agent.ttf'
        box(X+1.72,X+3.48,-.20,-.12,4.5,5.85,b,.01); box(X+1.72,X+3.48,-.215,-.19,4.5,4.92,n,.0); text('TO LET',X+2.6,-.21,5.4,.56,n,f,1.5,.006); text('Northbound Web',X+2.6,-.22,4.71,.2,b,f,1.45,.004)

def street(N):
    L,Rr=-6*W,(N+6)*W
    pav=brick('pav','#9b978f','#aba79e','#5d5a55',.9,.6,.4,.42,plane='xy')
    box(L,Rr,-2.3,.3,-.14,0,pav,0); box(L,Rr,-2.5,-2.3,-.15,.0,mat('kerb','#b5b0a6',.6,noise=.15),.02)
    # wet road
    m=bpy.data.materials.new('road'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; g=nt.nodes.new('ShaderNodeNewGeometry')
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.55; n.inputs['Detail'].default_value=5; nt.links.new(g.outputs['Position'],n.inputs['Vector'])
    r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.42; r.inputs['From Max'].default_value=.6; r.inputs['To Min'].default_value=.05; r.inputs['To Max'].default_value=.38; nt.links.new(n.outputs['Fac'],r.inputs['Value']); nt.links.new(r.outputs[0],b.inputs['Roughness'])
    f=nt.nodes.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=38; nt.links.new(g.outputs['Position'],f.inputs['Vector']); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.01; nt.links.new(f.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    b.inputs['Base Color'].default_value=(.022,.024,.028,1); b.inputs['Specular IOR Level'].default_value=.75
    box(L,Rr,-16,-2.5,-.3,-.14,m,0)
    y=mat('dy','#d9b13a',.6,noise=.3)
    for a in(-2.72,-2.94): box(L,Rr,a,a+.08,-.2,-.136,y,0)
    # lamps and the bulbs strung between them
    pts=[]
    for k in range(-1,N//3+3):
        x=k*3*W-.0-W; pts.append(x)
        cyl(x,-2.0,0,.5,.13,IRON,.09); cyl(x,-2.0,.5,4.4,.05,IRON,.04); cyl(x,-2.0,4.4,4.5,.09,IRON,.17); cyl(x,-2.0,4.5,4.95,.15,LAMP,.24,n=6); cyl(x,-2.0,4.95,5.15,.28,IRON,.06,n=6); ball(x,-2.0,5.2,.05,IRON); box(x-.35,x+.35,-2.02,-1.98,4.05,4.09,IRON,.01)
        l=bpy.data.lights.new('L','POINT'); l.color=(1,.62,.28); l.shadow_soft_size=.2; l.energy=0; l['e']=420; o=bpy.data.objects.new('L',l); o.location=(x,-2.3,4.7); col.objects.link(o)
    wire=mat('wire','#0c0d0e',.6)
    for a,b_ in zip(pts,pts[1:]):
        prev=None
        for k in range(0,37):
            u=k/36; x=a+(b_-a)*u; z=5.05-1.0*4*u*(1-u)*.42; p=(x,-2.0,z)
            if prev: 
                poly([(prev[0],-2.0,prev[2]-.008),(x,-2.0,z-.008),(x,-2.0,z+.008),(prev[0],-2.0,prev[2]+.008)],[(0,1,2,3)],wire)
            prev=p
            if 0<k<36 and k%2: ball(x,-2.0,z-.07,.045,BULB,seg=12)
    # a pillar box and some bollards
    pr=mat('pillar','#b3131b',.3,coat=.5); x=1*W+4.95-W*0
    for x in(2*W+4.62,): cyl(x,-1.75,0,.12,.27,IRON); cyl(x,-1.75,.12,1.35,.23,pr); cyl(x,-1.75,1.35,1.43,.28,pr); ball(x,-1.75,1.43,.26,pr,.38); box(x-.12,x+.12,-1.995,-1.96,1.1,1.14,IRON,0); box(x-.09,x+.09,-1.99,-1.97,.72,.95,WHITE,0)
    for k in range(N*2+4):
        x=-W+k*W/2+.9
        if min(abs(x-p) for p in pts)>.8 and k%5 in(0,3): cyl(x,-2.12,0,.78,.055,IRON,.045); ball(x,-2.12,.82,.075,IRON)

LIGHTS={ # world colour, world strength, sun (from x,y,z), colour, strength, lit?, window strength
 'night':((.05,.085,.21),.55,((-.4,-1,.9),(.45,.6,1),.12),1,1.05),
 'dusk':((.17,.27,.62),.85,((-1,-.8,.25),(1,.5,.35),.0),.8,1.0),
 'am':((.42,.52,.72),.75,((1,-1.05,.34),(1,.66,.38),4.2),.35,1.5),
 'noon':((.52,.66,.92),1.0,((.42,-1,.78),(1,.95,.86),4.3),0,1.75),
 'pm':((.46,.40,.52),.7,((-1,-1.0,.27),(1,.50,.20),4.6),.55,1.35),
}
def light(k,yours=0):
    wc,ws,(d,sc_,se),lit,win=LIGHTS[k]
    w=sc.world or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(*wc,1); bg.inputs[1].default_value=ws
    s=bpy.data.objects.get('SUN')
    if not s: s=bpy.data.objects.new('SUN',bpy.data.lights.new('SUN','SUN')); col.objects.link(s)
    s.data.energy=se; s.data.color=sc_; s.data.angle=.012 if k!='night' else .1; s.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler()
    for l in bpy.data.lights:
        if 'e' in l: l.energy=l['e']*lit
    for n,e in(('warm',1.25),('bulb',26),('lampg',9)): M[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=e*max(lit,.0)
    for m in bpy.data.materials:
        if m.get('site'): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=win*(1.35 if lit>.7 else 1)
    if 'yourswin' in M: M['yourswin'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=(1.5 if yours else 0); M['yourswin'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=hexc('#ffe9c4') if yours else hexc('#20262b')

ZLO,ZHI=-2.15,8.95     # picture bottom and top, in metres up the facade plane
def camera(xc,w,px):
    c=bpy.data.objects.get('CAM')
    if not c: c=bpy.data.objects.new('CAM',bpy.data.cameras.new('CAM')); col.objects.link(c); sc.camera=c
    p=math.radians(PITCH); c.data.type='ORTHO'; c.rotation_euler=(math.pi/2-p,0,0)
    hv=(ZHI-ZLO)*math.cos(p); mid=(ZHI+ZLO)/2; c.location=Vector((xc,0,mid))+Vector((0,-math.cos(p),math.sin(p)))*40; c.data.clip_end=200
    c.data.sensor_fit='HORIZONTAL'; c.data.ortho_scale=w
    sc.render.resolution_x=round(px); sc.render.resolution_y=round(px*hv/w); sc.render.resolution_percentage=100
def setup(spp):
    r=sc.render; r.engine='CYCLES'; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.threads_mode='AUTO'
    y=sc.cycles; y.samples=spp; y.use_adaptive_sampling=True; y.adaptive_threshold=.02; y.use_denoising=True; y.denoiser='OPENIMAGEDENOISE'; y.max_bounces=5; y.diffuse_bounces=3; y.glossy_bounces=3; y.transparent_max_bounces=2; y.sample_clamp_indirect=6; y.caustics_reflective=False; y.caustics_refractive=False
    sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; r.use_persistent_data=True
def house(i,k):
    X=i*W; b=(BRNB,REDB)[k%2]; t=6.35
    ho=[(.55,1.45,.9,2.5),(3.75,4.65,.9,2.5),(2.1,3.1,0,2.75)]
    box(X,X+W,.3,3,0,t,b,0)
    def row(z0,z1,open_):
        e=[X]+[v for a,c in open_ for v in(X+a,X+c)]+[X+W]
        for a,c in zip(e[::2],e[1::2]): box(a,c,0,.3,z0,z1,b,0)
    row(0,.9,[(2.1,3.1)]); row(.9,2.5,[(.55,1.45),(2.1,3.1),(3.75,4.65)]); row(2.5,2.75,[(2.1,3.1)]); row(2.75,3.95,[]); row(3.95,5.45,[(.55,1.45),(2.15,3.05),(3.75,4.65)]); row(5.45,t,[])
    for x in(1.0,4.2): sash(X+x,.9,.9,1.6,WHITE,lit=x<2,arch=STONE)
    for x in(1.0,2.6,4.2): sash(X+x,3.95,.9,1.5,WHITE,lit=(x>4),arch=STONE)
    d=mat('hd%d'%k,('#1d3b57','#6b1f28')[k%2],.35,coat=.4); box(X+2.15,X+3.05,.12,.2,.12,2.15,d); box(X+2.15,X+3.05,.13,.2,2.2,2.7,WARM,0); box(X+2.05,X+3.15,-.2,.2,0,.12,STONE); box(X+2.0,X+2.15,-.06,.2,.12,2.8,WHITE); box(X+3.05,X+3.2,-.06,.2,.12,2.8,WHITE); box(X+1.92,X+3.28,-.2,.1,2.75,2.95,WHITE)
    for x in(2.3,2.68): 
        for z in(.3,1.2): box(X+x,X+x+.24,.1,.13,z,z+.7,d,.02)
    ball(X+2.92,.08,1.15,.035,BRASS)
    box(X,X+W,-.2,.1,t-.02,t+.1,WHITE); m=SLATE; poly([(X,-.24,t+.1),(X+W,-.24,t+.1),(X+W,2.2,t+1.45),(X,2.2,t+1.45)],[(0,1,2,3)],m); box(X,X+W,2.1,2.3,t+1.4,t+1.5,STONED)
    cx=X+W/2; box(cx-.42,cx+.42,1.5,2.2,t-.2,t+2.0,b,0); box(cx-.47,cx+.47,1.45,2.25,t+1.9,t+2.02,STONED)
    for q in(-.22,.22): cyl(cx+q,1.85,t+2.0,t+2.38,.1,mat('pot','#a85d3f',.8),.08)
def build():
    N=len(ORDER)
    for i,k in((-1,0),(-2,1),(N,1),(N+1,0)): house(i,k)
    for i,s in enumerate(ORDER): shop(i,s)
    # the street carries on past both ends
    save=dict(SHOPS)
    street(N)
    return N
