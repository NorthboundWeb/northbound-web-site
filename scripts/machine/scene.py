"""The machine: seven trays that stack into one object. Every tray is modelled at
the same place and photographed on its own by the same flat (orthographic) camera,
so the website can lift them apart by sliding the pictures up and down."""
import bpy, math, os, sys
from mathutils import Vector
D=os.environ.get('MACHINE','/tmp/mach')
W,L,H,RAD=6.0,3.9,.5,.42
AZ,EL=math.radians(30),math.radians(40)
FW,FH=7.7,5.25          # what the camera sees, in units
sc=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return [v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c]+[1]
M={}
def mat(n,c,rough=.32,metal=0,coat=.5,emit=0,img=None):
    if n in M: return M[n]
    m=bpy.data.materials.new(n); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=lin(c); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.12
    if emit: p.inputs['Emission Color'].default_value=lin(c); p.inputs['Emission Strength'].default_value=emit
    if img:
        t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); m.node_tree.links.new(t.outputs[0],p.inputs['Base Color'])
    M[n]=m; return m
def mesh(n,v,f,m,bev=0,seg=3,uv=None):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(m)
    if uv:
        u=me.uv_layers.new()
        for i,c in enumerate(uv): u.data[i].uv=c
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(40); b.harden_normals=True
    for p in me.polygons: p.use_smooth=True
    return o
def rr(w,l,r,k=10):
    out=[]
    for cx,cy,a in((w/2-r,l/2-r,0),(-w/2+r,l/2-r,90),(-w/2+r,-l/2+r,180),(w/2-r,-l/2+r,270)):
        for i in range(k+1):
            t=math.radians(a+90*i/k); out.append((cx+r*math.cos(t),cy+r*math.sin(t)))
    return out
def slab(x,y,z,w,l,h,r,m,bev=.03,name='slab'):
    p=rr(w,l,r); n=len(p); v=[(x+a,y+b,z) for a,b in p]+[(x+a,y+b,z+h) for a,b in p]
    return mesh(name,v,[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,bev)
def tray(m,mf,h=H,wall=.15,floor=.12,w=W,l=L,r=RAD):
    """outer wall, rim, inner wall and a floor"""
    a=rr(w,l,r); b=rr(w-2*wall,l-2*wall,r-wall*.6); n=len(a)
    v=[(x,y,0) for x,y in a]+[(x,y,h) for x,y in a]+[(x,y,h) for x,y in b]+[(x,y,floor) for x,y in b]
    f=[tuple(range(n))[::-1]]
    for i in range(n):
        j=(i+1)%n; f+=[(i,j,n+j,n+i),(n+i,n+j,2*n+j,2*n+i),(2*n+i,2*n+j,3*n+j,3*n+i)]
    mesh('tray',v,f,m,.028); q=rr(w-2*wall+.01,l-2*wall+.01,r-wall*.6); mesh('floor',[(x,y,floor+.002) for x,y in q],[tuple(range(n))],mf)
def cyl(x,y,z,r,h,m,bev=.02,k=48):
    v=[(x+r*math.cos(2*math.pi*i/k),y+r*math.sin(2*math.pi*i/k),z) for i in range(k)]; v+=[(a,b,z+h) for a,b,_ in v]
    return mesh('cyl',v,[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],m,bev)
def pic(x,y,z,w,l,m,rot=0):
    c,s=math.cos(rot),math.sin(rot); q=[(-w/2,-l/2),(w/2,-l/2),(w/2,l/2),(-w/2,l/2)]
    return mesh('pic',[(x+a*c-b*s,y+a*s+b*c,z) for a,b in q],[(0,1,2,3)],m,uv=[(0,0),(1,0),(1,1),(0,1)])
def text(s,x,y,z,size,m,d=.02,align='CENTER'):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.font=bpy.data.fonts.load(D+'/f/x900.ttf',check_existing=True); c.size=size; c.extrude=d; c.align_x=align; c.align_y='CENTER'; c.bevel_depth=.004
    o=bpy.data.objects.new('t',c); o.location=(x,y,z); sc.collection.objects.link(o); c.materials.append(m); return o
def tube(pts,r,m):
    c=bpy.data.curves.new('tube','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    o=bpy.data.objects.new('tube',c); sc.collection.objects.link(o); c.materials.append(m)
def screw(x,y,z,r=.085):
    s=mat('steel','#cfd4d2',.25,1,0); cyl(x,y,z,r,.035,s,.012,32); k=mat('slot','#2a2f2d',.6)
    slab(x,y,z+.0355,r*1.35,.026,.001,.01,k,0); slab(x,y,z+.0355,.026,r*1.35,.001,.01,k,0)

CREAM='#f6f1e2'; INK='#1b2b24'; RED='#ff5330'; GREEN='#16513f'; NIL='#a9cdb9'; BLUE='#7db7d8'; BIRCH='#e0bd8a'; YELLOW='#f7bd2e'; PINK='#f3a7ae'
def hosting():
    g=mat('green',GREEN); d=mat('dk','#0c2b22',.55,0,.1); tray(g,d,h=.62,wall=.2)
    for i in range(16):
        slab(-2.35+i*.31,-L/2,.2,.15,.03,.24,.01,mat('vent','#08201a',.7,0,0),0)
    for y in(-1.1,-.7,-.3,.1,.5): slab(W/2,y,.2,.03,.2,.24,.01,mat('vent','#08201a',.7,0,0),0)
    a=mat('alu','#dde2e0',.3,.85,.1)
    for i,x in enumerate((-1.55,.55)):
        slab(x,0,.13,1.75,2.7,.34,.1,a,.03); slab(x,.35,.471,1.4,1.5,.012,.06,mat('lab',CREAM,.6,0,0),0)
        text(('LIVE','COPY')[i],x,.55,.49,.62,mat('ink',INK,.5,0,0),.003); slab(x,.02,.484,1.1,.05,.002,.01,mat('inkl',INK,.5,0,0),0); slab(x-.2,-.14,.484,.7,.05,.002,.01,mat('inkl',INK,.5,0,0),0)
        cyl(x-.6,-1.05,.47,.07,.03,mat('led','#54ff9b',.3,0,0,3),.01,24)
        for k in range(5): slab(x-.1+k*.17,-1.05,.471,.07,.3,.004,.02,mat('vent','#08201a',.7,0,0),0)
    for k,y in enumerate((.95,.55,.15,-.25)): cyl(2.25,y,.13,.12,.24,mat(('capr','capc','capy','capb')[k],(RED,CREAM,YELLOW,BLUE)[k]),.03,32)
    tube([(2.25,-.6,.2),(2.25,-1.2,.2),(2.05,-1.45,.2),(1.5,-1.55,.2),(-2.3,-1.55,.2)],.05,mat('capr',RED))
def security():
    tray(mat('blue',BLUE),mat('bluef','#5e9cc0',.5,0,.1)); br=mat('brass','#e3ab3f',.24,1,.3); st=mat('steel','#cfd4d2',.2,1,0)
    slab(-1.1,-.35,.13,2.1,1.75,.36,.28,br,.06); r=.62
    tube([(-1.1-r,.3,.3),(-1.1-r,.75,.3)]+[(-1.1-r*math.cos(t),.75+.62*math.sin(t),.3) for t in [math.pi*i/24 for i in range(25)]]+[(-1.1+r,.75,.3),(-1.1+r,.3,.3)],.15,st)
    cyl(-1.1,-.25,.488,.2,.006,mat('hole','#1c1a14',.7,0,0),0); slab(-1.1,-.58,.488,.15,.5,.006,.03,mat('hole','#1c1a14',.7,0,0),0)
    for kx,ky,m in((1.05,-.1,br),(1.95,-.35,st)):
        t=[(kx+.36*math.cos(a),ky+.85+.36*math.sin(a),.2) for a in [2*math.pi*i/40 for i in range(41)]]; tube(t,.095,m)
        slab(kx,ky-.25,.15,.17,1.5,.11,.04,m,.02)
        for j,w in enumerate((.3,.22,.32)): slab(kx+.08+w/2,ky-.55-j*.18,.15,w,.12,.11,.02,m,.01)
def google():
    tray(mat('cream',CREAM),mat('map','#e9e2cb',.6,0,.1)); g=mat('park','#79b48f',.5,0,.2); b=mat('blk','#fffaf0',.45,0,.3); w=mat('riv',BLUE,.25)
    xs=[-2.6,-1.75,-1.1,-.2,.75,1.5,2.6]; ys=[-1.55,-.85,-.1,.6,1.55]
    for i in range(6):
        for j in range(4):
            a,c,e,f=xs[i]+.07,xs[i+1]-.07,ys[j]+.07,ys[j+1]-.07
            if (i,j)==(3,1): continue
            slab((a+c)/2,(e+f)/2,.125,c-a,f-e,.05 if (i,j) in((1,2),(4,0)) else .09+.05*((i*7+j*3)%4),.05,g if (i,j) in((1,2),(4,0)) else w if (i,j)==(5,3) else b,.02)
    rd=mat('red',RED); x,y=.28,-.46
    n=40; p=[]
    for i in range(n+1):
        t=math.radians(-35+250*i/n); p.append((x+.62*math.cos(t),y+.75+.62*math.sin(t)))
    p.append((x,y-.55)); k=len(p); v=[(a,b,.27) for a,b in p]+[(a,b,.47) for a,b in p]
    mesh('pin',v,[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],rd,.04); cyl(x,y+.75,.46,.25,.03,b,.01)
def booking():
    tray(mat('red',RED),mat('redf','#d63c1d',.5,0,.1)); c=mat('key',CREAM,.35); k=mat('keyd',INK,.35); ink=mat('ink',INK,.5,0,0); cr=mat('crt',CREAM,.5,0,0)
    n=0
    for j in range(4):
        for i in range(7):
            n+=1; x=-2.34+i*.78; y=1.2-j*.8; on=n in(3,9,12,16,18,24); 
            slab(x,y,.12,.64,.66,.24 if on else .36,.12,k if on else c,.05); text(str(n),x,y,.363 if on else .483,.44,cr if on else ink,.003)
def words():
    tray(mat('birch',BIRCH,.5,0,.25),mat('birchf','#c79f68',.6,0,.1)); ink=mat('ink',INK,.45,0,0)
    cols=[CREAM,CREAM,YELLOW,CREAM,CREAM]
    def row(s,y,h,w,c):
        x=-w*(len(s)-1)/2
        for i,ch in enumerate(s):
            if ch!=' ': slab(x+i*w,y,.12,w-.05,h,.35,.05,mat('b'+c(i),c(i),.42,0,.3),.03); text(ch,x+i*w,y-.03,.473,h*1.16,ink,.008)
    row('HELLO',.72,1.55,1.08,lambda i:(CREAM,RED,CREAM,YELLOW,CREAM)[i]); row("WE'RE OPEN",-.98,1.25,.54,lambda i:(NIL,CREAM,CREAM,PINK,CREAM,CREAM,YELLOW,CREAM,BLUE,CREAM)[i])
def photos():
    tray(mat('dark',INK),mat('darkf','#101b16',.6,0,.1)); w=mat('paper','#fffdf6',.4,0,.2)
    for i in range(6):
        x=-1.83+(i%3)*1.83; y=.8-(i//3)*1.6; slab(x,y,.12,1.7,1.45,.3-.02*(i%2),.03,w,.012); pic(x,y+.06,.4215-.02*(i%2)+.001,1.52,1.14,mat(f'ph{i}',CREAM,.35,0,.4,0,f'{D}/tex/p{i}.png'))
SW,SL=5.16,5.16*860/1440
def front(c):
    m=mat('fr'+c,c); slab(0,0,0,W,L,H,RAD,m,.05); slab(0,0,H-.012,SW+.16,SL+.16,.02,.1,mat('bez','#0d1512',.25,0,.6),.01)
    for x in(-1,1):
        for y in(-1,1): screw(x*(W/2-.24),y*(L/2-.24),H)
def light():
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.86,.95,.92,1); w.node_tree.nodes['Background'].inputs[1].default_value=.62
    def area(p,e,s,c=(1,1,1)):
        l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; l.color=c; o=bpy.data.objects.new('a',l); o.location=p; o.rotation_euler=(Vector((0,0,0))-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
    area((-5,3.5,8),760,2.6,(1,.96,.9)); area((6,-7,4),190,5,(.9,.96,1))
def camera(px):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=FW; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); sc.camera=o
    d=Vector((math.sin(AZ)*math.cos(EL),-math.cos(AZ)*math.cos(EL),math.sin(EL))); o.location=d*30+Vector((0,0,H/2)); o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    r=sc.render; r.resolution_x=px; r.resolution_y=round(px*FH/FW); r.resolution_percentage=100
def setup(spp):
    r=sc.render; r.engine='CYCLES'; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    y=sc.cycles; y.samples=spp; y.use_adaptive_sampling=True; y.adaptive_threshold=.02; y.use_denoising=True; y.max_bounces=5; y.caustics_reflective=False; y.caustics_refractive=False
    sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.exposure=0
def at(x,y,z):
    """where a point lands in the picture, 0 to 1 from the top left"""
    p=Vector((x,y,z-H/2)); r=Vector((math.cos(AZ),math.sin(AZ),0)); u=Vector((-math.sin(AZ)*math.sin(EL),math.cos(AZ)*math.sin(EL),math.cos(EL)))
    return .5+p.dot(r)/FW,.5-p.dot(u)/FH
def spanner():
    st=mat('steel','#cfd4d2',.2,1,0); a=[]
    def head(cx,s,r,jaw):
        # an open jaw: a disc with a bite out of it
        out=[]
        for i in range(37):
            t=math.radians(jaw+(360-2*jaw)*i/36); out.append((cx+s*r*math.cos(t),r*math.sin(t)))
        bx=r*math.cos(math.radians(jaw)); by=r*math.sin(math.radians(jaw)); return out+[(cx+s*(-r*.12),-by*.98),(cx+s*(-r*.34),-by*.5),(cx+s*(-r*.34),by*.5),(cx+s*(-r*.12),by*.98)]
    def ext(p,z0,z1,bev):
        k=len(p); ar=sum(p[i][0]*p[(i+1)%k][1]-p[(i+1)%k][0]*p[i][1] for i in range(k)); p=p if ar>0 else p[::-1]
        mesh('sp',[(x,y,z0) for x,y in p]+[(x,y,z1) for x,y in p],[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],st,bev)
    def ring(x,y,r,q,z0=0,z1=.34,k=48):
        c=[(math.cos(2*math.pi*i/k),math.sin(2*math.pi*i/k)) for i in range(k)]
        v=[(x+a*n,y+b*n,z) for n,z in((r,z0),(r,z1),(q,z1),(q,z0)) for a,b in c]
        mesh('ring',v,[(j*k+i,j*k+(i+1)%k,((j+1)%4)*k+(i+1)%k,((j+1)%4)*k+i) for j in range(4) for i in range(k)],st,.05)
    ext(head(2.25,1,.78,34),0,.34,.05); ring(-2.3,0,.62,.36); slab(.1,0,.05,3.62,.52,.24,.1,st,.05); slab(0,0,.291,2.5,.24,.004,.1,mat('red',RED),0)
    text('NORTHBOUND',0,-.01,.3,.25,mat('cream',CREAM),.004)
PARTS=dict(spanner=spanner,hosting=hosting,security=security,google=google,booking=booking,words=words,photos=photos)
FRONTS=dict(bakery='#e9b84a',barber='#c8102e',grooming='#1f8f7f',electrician='#f6c21c',florist='#2f6b4a',heating='#ff6a3d',lashes='#e6a4a8',garage='#2459a8',**{'personal-trainer':'#d9f04a'},photographer='#d8d2c4',tattoo='#22241f',windows='#8cc7e8')
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def render(name,px,spp,out):
    clear(); setup(spp); light(); camera(px)
    if name.startswith('front-'): front(FRONTS[name[6:]])
    else: PARTS[name]()
    sc.render.filepath=out; bpy.ops.render.render(write_still=True)
