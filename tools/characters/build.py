"""Offline build for the two original Encounter characters. Coordinates are Y up."""
import math as m
from math import sin,cos,pi
from pathlib import Path
import sys
import bpy
import numpy as np
from PIL import Image, ImageDraw

OUT=Path(sys.argv[1]).resolve()
OUT.mkdir(exist_ok=True,parents=True)
v=np.array
def unit(a):
    return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def xyz(a):
    a=np.asarray(a)
    return np.stack([a[...,0],-a[...,2],a[...,1]],axis=-1)
def smooth(a):
    a=np.clip(a,0,1)
    return a*a*(3-2*a)
def mix(a,b,t):
    t=np.asarray(t)[...,None]
    return a*(1-t)+b*t
def rgb(code):
    a=v(list(bytes.fromhex(code)),float)/255
    return np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92)
def coat_tex():
    # Offset twisting pairs of wool strands, with the motif knitted into the yarn.
    h,w=192,768
    y,x=np.mgrid[:h,:w]
    snow=Image.new('L',(w,h))
    d=ImageDraw.Draw(snow)
    for offset in range(96,w,192):
        for j in range(6):
            a=pi/3*j
            def pt(x,y):
                return (offset+x*cos(a)-y*sin(a),h/2+x*sin(a)+y*cos(a))
            for path in [[pt(0,0),pt(0,65)],[pt(-19,51),pt(0,33),pt(19,51)]]:
                d.line(path,255,11,joint='curve')
            u,t=pt(0,65)
            d.ellipse((u-5,t-5,u+5,t+5),255)
        d.ellipse((offset+81,90,offset+93,102),255)
    u=x%24-12
    v=(y-abs(u)*.99+1.7*np.cos(u*.25))%16-8
    strand=np.sqrt(np.clip(1-(v/8)**2,0,1))
    crest=.5-.5*np.cos(u*pi/6)
    level=.49+.39*strand+.24*crest-.11*v/8+.076*np.sin(2.1*v+.7*abs(u))
    level+=rng.normal(0,.033,(h,w))
    color=mix(np.array([178,37,42]),np.array([255,220,189]),np.array(snow)/255)
    return Image.fromarray(np.clip(color*level[...,None],0,255).astype('uint8'))
def material(name,color='ffffff',rough=.68,metal=0,paint=False,tex=None,glint=0,two=False):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.use_backface_culling=not two
    mat.diffuse_color=(*rgb(color),1)
    nodes=mat.node_tree.nodes
    shader=nodes.get('Principled BSDF')
    sockets=shader.inputs
    sockets['Base Color'].default_value=(*rgb(color),1)
    sockets['Roughness'].default_value=rough
    sockets['Metallic'].default_value=metal
    if glint:
        sockets['Emission Color'].default_value=(*rgb(color),1)
        sockets['Emission Strength'].default_value=glint
    if paint or tex:
        if paint:
            n=nodes.new('ShaderNodeVertexColor')
            n.layer_name='Tint'
        else:
            n=nodes.new('ShaderNodeTexImage')
            tex.save(OUT/(name+'.png'))
            n.image=bpy.data.images.load(str(OUT/(name+'.png')))
            n.image.pack()
        n.location=(-590,200)
        mat.node_tree.links.new(n.outputs['Color'],sockets['Base Color'])
    mats[name]=mat
def rig(name,joints):
    arm=bpy.data.armatures.new(name)
    obj=bpy.data.objects.new(name,arm)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.show_in_front=True
    arm.display_type='STICK'
    bpy.ops.object.mode_set(mode='EDIT')
    for bone,parent,point in joints:
        b=arm.edit_bones.new(bone)
        b.head=xyz(point)
        b.tail=b.head+__import__('mathutils').Vector((0,0,.129))
        if parent:b.parent=arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    return obj
def add(mat,points,faces,bone,colors=None,uv=None,normals=None):
    if mat=="Velvet" and uv is None:uv=np.zeros((np.asarray(points).size//3,2))
    key=(active,mat)
    parts.setdefault(key,[]).append((np.asarray(points).reshape(-1,3),faces,bone,colors,uv,normals))
def assemble():
    for (arm,mat),buffers in parts.items():
        points=[];faces=[];groups={};colors=[];uv=[];norms=[]
        for p,q,w,c,t,n in buffers:
            start=len(points)
            points.extend(xyz(p).tolist())
            faces.extend((np.asarray(q,dtype=int)+start).tolist())
            if isinstance(w,str):w={w:np.ones(len(p))}
            for bone,weights in w.items():
                quant=np.rint(weights*96).astype(int)
                for level in np.unique(quant):
                    if level>0:groups.setdefault((bone,int(level)),[]).extend((np.flatnonzero(quant==level)+start).tolist())
            if c is not None:colors.extend(np.broadcast_to(c,p.shape))
            if t is not None:uv.extend(t)
            if n is not None:norms.extend(xyz(n))
        name=arm.name+'_'+mat
        geo=bpy.data.meshes.new(name)
        geo.from_pydata(points,[],faces)
        geo.update()
        geo.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
        if colors:
            attr=geo.color_attributes.new(name='Tint',domain='POINT',type='FLOAT_COLOR')
            rgba=np.column_stack([np.clip(colors,0,1),np.ones(len(points))]).astype('f')
            attr.data.foreach_set('color',rgba.ravel())
            geo.color_attributes.active_color=attr
        if uv:
            layer=geo.uv_layers.new()
            idx=np.empty(len(geo.loops),np.int32)
            geo.loops.foreach_get('vertex_index',idx)
            layer.data.foreach_set('uv',np.asarray(uv,dtype='f')[idx].ravel())
        if norms:geo.normals_split_custom_set_from_vertices(norms)
        obj=bpy.data.objects.new(name,geo)
        bpy.context.collection.objects.link(obj)
        obj.parent=arm
        obj.data.materials.append(mats[mat])
        for (key,level),indices in groups.items():
            g=obj.vertex_groups.get(key) or obj.vertex_groups.new(name=key)
            g.add(indices,level/96,'REPLACE')
        obj.modifiers.new('Deform','ARMATURE').object=arm
def strips(rows,n,wrap=True,reverse=False):
    a=np.arange(n*(rows-1)).reshape(rows-1,n)
    b=np.roll(a,-1,axis=1)
    q=np.stack([a,a+n,b+n,b],axis=-1)
    if not wrap:q=q[:,:-1]
    return q.reshape(-1,4)[:,::-1] if reverse else q.reshape(-1,4)
def orb(mat,bone,p,size,col=None,n=16,rot=0):
    n=n if high else max(8,n//2)
    rows=n//2+1
    y,a=np.meshgrid(np.linspace(-pi/2+.004,pi/2-.004,rows),np.arange(n)*2*pi/n,indexing='ij')
    x,y,z=np.stack([np.cos(y)*np.cos(a),np.sin(y),np.cos(y)*np.sin(a)],-1).reshape(-1,3).__mul__(size).T
    pts=np.stack([x*cos(rot)-y*sin(rot),x*sin(rot)+y*cos(rot),z],-1)+p
    add(mat,pts,strips(rows,n),bone,col)
def swept(path,radius,n=10,up=(0,0,1)):
    tangent=unit(np.gradient(path,axis=0))
    u=unit(np.cross(tangent,up))
    w=np.cross(tangent,u)
    a=np.arange(n)*2*pi/n
    return (path[:,None,:]+np.broadcast_to(radius,len(path))[:,None,None]*
            (u[:,None,:]*np.cos(a)[None,:,None]+w[:,None,:]*np.sin(a)[None,:,None])).reshape(-1,3)
def tube(mat,bone,path,radius,n=8,up=(0,0,1),color=None):
    add(mat,swept(np.asarray(path),radius,n,up),strips(len(path),n,reverse=True),bone,color)
def curve(ctrl,steps=24):
    pts=v(ctrl)
    return np.array([sum(p*m.comb(len(pts)-1,i)*t**i*(1-t)**(len(pts)-1-i) for i,p in enumerate(pts)) for t in np.linspace(0,1,steps)])
def oval(x,y,z,a,b,c):
    return (np.sqrt((x/a)**2+(y/b)**2+(z/c)**2)-1)*np.minimum(a,np.minimum(b,c))
def join(a,b,r):
    return np.minimum(a,b)-np.maximum(0,r-np.abs(a-b))**2/(4*r)

# Shared-vertex quad topology, with a zero crossing on every boundary edge.
def surface(field,lo,hi,h):
    a,b,c=[np.arange(x,y,h,dtype='f') for x,y in zip(lo,hi)]
    f=field(a[:,None,None],b[None,:,None],c[None,None,:])
    offsets=np.array(np.unravel_index(np.arange(8),(2,2,2))).T
    slices=[f[i:i+len(a)-1,j:j+len(b)-1,k:k+len(c)-1] for i,j,k in offsets]
    cells=np.transpose(np.nonzero((np.minimum.reduce(slices)<0)&(np.maximum.reduce(slices)>=0)))
    ids=np.full(f.shape,-1,int)
    ids[tuple(cells.T)]=np.arange(len(cells))
    delta=np.zeros_like(cells,float)
    count=np.zeros(len(cells))
    faces=[]
    for axis,e in enumerate(np.eye(3,dtype=int)):
        for off in offsets[offsets[:,axis]==0]:
            x=cells+off
            f0=f[tuple(x.T)]; f1=f[tuple((x+e).T)]
            rows=(f0<0)!=(f1<0)
            t=f0[rows]/(f0[rows]-f1[rows])
            delta[rows]+=off+t[:,None]*e
            count[rows]+=1
            if not off.any():
                u,w=np.roll(e,1),np.roll(e,2)
                quad=np.stack([ids[tuple((x[rows]-v0).T)] for v0 in [0,u,u+w,w]],axis=-1)
                assert np.all(quad>=0)
                rev=f0[rows]>0
                quad[rev]=quad[rev,::-1]
                faces.extend(quad)
    p=lo+(cells+delta/count[:,None])*h
    normals=unit(np.stack([field(*(p+e*.002).T)-field(*(p-e*.002).T) for e in np.eye(3)],-1))
    return p,faces,normals

def groom(p,n,colors,bone,flow,density,length):
    if not high:return
    # Brush each clump tangent to the skin, lifting the tips for a fluffy rim.
    ids=rng.choice(len(p),size=density,p=np.broadcast_to(length,len(p))/np.sum(np.broadcast_to(length,len(p))))
    roots=p[ids];normal=n[ids];flow=unit(flow[ids])
    direction=unit(flow-normal*(flow*normal).sum(1)[:,None])
    side=unit(np.cross(direction,normal))
    L=np.broadcast_to(length,len(p))[ids,None]*rng.uniform(.46,1.05,(density,1))
    width=rng.uniform(.0018,.0056,(density,1))
    a=roots+side*rng.uniform(-.016,.016,(density,1))-normal*.004
    tip=a+L*(direction+normal*.349+side*rng.uniform(-.15,.15,(density,1)))
    pts=np.stack([a-side*width,a+side*width,tip],axis=1).reshape(-1,3)
    tint=colors[ids]*rng.uniform(.83,1.15,(density,1))
    rgb3=np.stack([tint,tint,tint*1.27+.009],1).reshape(-1,3)
    if not isinstance(bone,str):bone={k:np.repeat(w[ids],3) for k,w in bone.items()}
    add('Fluff',pts,np.arange(len(pts)).reshape(-1,3),bone,rgb3,normals=np.repeat(normal,3,axis=0))

# Local coordinates for fine brushed fibres on the smooth coat. Coordinates
# follow the hair roots so skinning never slides the texture across the pose.
def coat_uv(p,region):
    x,y,z=p.T
    if region=='head':
        a=np.arctan2(abs(z),x+.036)
        along=np.abs(a)+y*.51
        across=y+.129*a*a-.066*np.cos(x*4.1)
    elif region=='tail':
        along=np.arctan2(y-1.362,x+.973)
        across=np.hypot(y-1.362,x+.973)+z*.219
    else:
        along=-y-.36*x
        across=x-.412*y*y+.6*abs(z)
    return np.stack([along,across],1)

H=v([.413,1.775,0.])
sides=[('L',1),('R',-1)]
def dog():
    global active
    bones=[('Spine',None,(0,.92,0)),('Skull','Spine',H),('Plume','Spine',(-.72,.96,0)),
           ('Knot','Spine',(.16,1.26,.45))]
    for name,s in sides:
        bones.append(('Ear'+name,'Skull',H+[-.142,.418,.416*s]))
        bones.append(('Eye'+name,'Skull',H+[.669,.093,.308*s]))
        for limb,x in [('Front',.432),('Rear',-.52)]:
            bones.append((limb+name,'Spine',(x,.804,.233*s)))
            bones.append(('Paw'+limb+name,limb+name,(x,.243,.233*s)))
        for k in range(4):
            bones.append(('Weave'+name+str(k),'Weave'+name+str(k-1) if k else 'Knot',(.16-.408*k,1.26,.45)))
    active=rig('Husky',bones)
    def body(x,y,z):
        d=join(oval(x+.114,y-.837,z,.903,.512,.498),oval(x-.372,y-.996,z,.535,.607,.509),.147)
        hind=x<-.066
        u=x-np.where(hind,-.52,.432)
        w=np.abs(z)-.233
        thigh=oval(u+np.where(hind,-.052,0),y-.671,w,np.where(hind,.308,.226),.354,.222)
        shank=oval(u+np.where(hind,.072,0),y-.349,w,.189,.293,.176)
        leg=join(thigh,shank,.104)
        foot=oval(u-.024,y-.168,w,.259,.163,.207)
        for j in [-1,0,1]:
            foot=join(foot,oval(u-.193+.025*abs(j),y-.137,w-.106*j,.149,.134,.092),.032)
        return join(d,join(leg,foot,.071),.112)
    p,f,n=surface(body,[-1.113,-.074,-.61],[1,1.68,.61],.031 if high else .071)
    x,y,z=p.T
    white=rgb('fff6eb')
    dorsal=rgb('615462')
    col=mix(dorsal,white,smooth((.965+.499*x+.064*np.cos(x*6)+.03*np.sin(z*13)-y)*4.73))
    col*=np.clip(.79+.19*y,.7,1.06)[:,None]
    col*=1-.29*np.exp(-((x-.326)/.62)**2-((y-.99)/.136)**2)[:,None]
    t=smooth((.911-y)/.538)*np.maximum(smooth(abs(z)/.101),smooth((.471-y)/.143))
    w={'Spine':1-t}
    paw=smooth((.314-y)/.152)
    for limb,test in [('Front',x>=-.066),('Rear',x<-.066)]:
        for side,s in sides:
            influence=t*test*(z*s>=0 if s==1 else z*s>0)
            w[limb+side]=influence*(1-paw)
            w['Paw'+limb+side]=influence*paw
    add('Velvet',p,f,w,col,uv=coat_uv(p,'body'))
    groom(p,n,col,w,np.stack([-smooth(y*2),-.79+0*x,z*.46],1),14600,.037+.052*smooth(y*1.63))
    # Broad cheek pads and a compact nose bridge flow into a low, rounded chin.
    def skull(x,y,z):
        a=abs(z)
        d=oval(x+.048,y,a,.731,.724,.767)
        d=join(d,oval(x-.098,y+.163,a-.347,.584,.484,.478),.176)
        d=join(d,oval(x-.682,y+.096,a,.416,.218,.341),.119)
        d=join(d,oval(x-.691,y+.278,a,.358,.196,.325),.055)
        # Recess the eye sockets into a continuous shallow arc, keeping the
        # protruding muzzle clear of the lower eyelids at oblique angles.
        r=np.hypot(x,a)
        theta=np.arctan2(a,x)
        edge=np.hypot((theta-.418)/.222,(y-.103)/.158)
        wt=smooth((1.82-edge)/.82)*smooth((r-.47)*6)
        d=d*(1-wt)+(r-.745-.147*(theta-.418)+.159*(y-.103)+.018*smooth((1.08-edge)*2.6))*wt
        u=np.clip((y-.33)/.8,0,1)
        ear=oval(x+.124-.088*u,y-.685,a-.412-.127*u,.243-.087*u,.496,.322-.17*u)
        cut=oval(x-.121,y-.771,a-.495,.137,.337,.158)
        ear=-join(-ear,cut,.043)
        ear=np.where(z<0,-join(-ear,.879-y,.164),ear)
        return join(d,ear,.088)
    p,f,n=surface(skull,[-.91,-.841,-.951],[1.174,1.279,.951],.026 if high else .048)
    x,y,z=p.T
    a=abs(z)
    u=np.clip((y-.33)/.8,0,1)
    # A peaked white blaze continues up between the eyebrows.
    mask=-.108+.196*smooth((x-.074)*2.1)+.201*np.exp(-((a-.388)/.197)**2)-.085*smooth((.31-a)*5)
    grey=mix(rgb('302e42'),rgb('736879'),smooth((.64-y)*1.14))
    c=mix(grey,white,smooth((mask-y)*11)*smooth((x+.19)*3.4))
    light=smooth((.116-.058*y-a+.03*np.cos(11*y))*23)*smooth((x-.226)*3.3)*smooth((.631-y)*9)
    c=mix(c,white,light)
    ear=smooth((x+.046)*13)*smooth((.212-.125*u-abs(a-.418-.11*u))*29)*smooth((y-.508)*13)
    c=mix(c,mix(rgb('aa5967'),rgb('ffb4a1'),smooth((y-.52)*4.3)),ear)
    c=mix(c,rgb('ff927d'),.44*np.exp(-((a-.542)/.163)**2-((y+.143)/.097)**2)*smooth((x-.15)*6))
    socket=np.hypot((np.arctan2(a,x)-.418)/.223,(y-.101)/.156)
    c*=1-.39*np.exp(-((socket-.98)/.286)**2)[:,None]
    c*=1-.38*smooth((-y-.341)*4)[:,None]
    wt=smooth((y-.485)*5.6)*smooth((a-.19)*9)
    w={'Skull':1-wt,'EarL':wt*(z>0),'EarR':wt*(z<=0)}
    flow=np.stack([-.91+.68*u,-.6+1.54*smooth(y*2.16),.63*z],1)
    # The far ear is folded. Its tapered tip rolls down over the pink inner ear.
    arc=curve([[-.112,.78,-.471],[-.037,.919,-.518],[.034,.912,-.602],
               [.125,.742,-.682],[.14,.657,-.712]],28 if high else 14)
    k=20 if high else 10
    t=np.linspace(0,1,len(arc))
    fold=swept(arc,(.128-.078*t)*(1-.98*t**6),k,up=(0,0,1))
    fold[:,2]=-.55+(fold[:,2]+.55)*1.11
    norm=unit(fold-np.repeat(arc,k,axis=0))
    tint=np.repeat(mix(rgb('464154'),rgb('676072'),.64*t),k,axis=0)
    add('Velvet',fold+H,strips(len(arc),k,reverse=True),'EarR',tint)
    groom(fold+H,norm,tint,'EarR',np.repeat(unit(np.gradient(arc,axis=0)),k,axis=0),1520,.043)
    add('Velvet',p+H,f,w,c,uv=coat_uv(p,'head'))
    length=(.093+.057*smooth(-y*4))*smooth((.739-x)*3.6)*smooth((np.hypot(a-.35,y-.089)-.175)*15)
    groom(p+H,n,c,w,flow,24500,length)

    # Wisps curve out from the blaze toward the upright ear. Each strand
    # tapers along a quadratic arc, sharing its tangent with the next segment.
    hair=np.random.default_rng(815)
    count=1270 if high else 131
    u=hair.uniform(-1.,1.,(count,1))
    t=np.linspace(0,1,6 if high else 4)[None,:]
    start=hair.uniform(.138,.388,(count,1))
    height=hair.uniform(.098,.243,(count,1))*(1-.4*u**2)
    spread=hair.uniform(.036,.21,(count,1))
    x=start-.149*t+.06*np.sin(t*pi)
    z=u*.186+t*(spread+.056*u-.055)
    y=.68-.47*start**2-.044*u**2+height*np.sin(t*1.867)-.038*t**6
    points=np.stack([x,y,z],-1)
    width=hair.uniform(.002,.006 if high else .017,(count,1))*(1-t*.993)
    side=unit(np.cross(np.gradient(points,axis=1),[.72,.61,.25]))
    strand=np.stack([points+side*width[...,None],points-side*width[...,None]],axis=2)
    norm=unit(np.stack([np.ones_like(x)*.57, .43+t+u*.18, .55*u+t*.3],-1))
    shade=mix(rgb('423a52'),rgb('8a798b'),hair.uniform(0,.47,(count,1))+t*.42)
    quads=strips(t.size,2,False)[None,:,:]+2*t.size*np.arange(count)[:,None,None]
    add('Fluff' if high else 'Velvet',strand+H,quads.reshape(-1,4),'Skull',
        np.repeat(shade.reshape(-1,3),2,axis=0),normals=np.repeat(norm.reshape(-1,3),2,axis=0) if high else None)
    def face(angle,y):
        lo=np.full_like(y,.28);hi=np.full_like(y,1.16)
        for _ in range(14):
            h=(lo+hi)/2
            inside=skull(h*np.cos(angle),y,h*np.sin(angle))<0
            lo=np.where(inside,h,lo);hi=np.where(inside,hi,h)
        return hi
    for side,s in sides:
        # Tapered, curved snowy eyebrows follow the brow ridge.
        t=np.linspace(0,1,21 if high else 12)
        angle=s*(.203+.374*t)
        ly=.329+.041*np.sin(pi*t)-.043*t
        h=face(angle,ly)-.006
        brow=np.stack([h*np.cos(angle),ly,h*np.sin(angle)],1)
        k=10 if high else 6
        pts=swept(brow,.003+.043*np.sin(t*pi)**.69,k,up=(0,1,0))
        norm=unit(pts-np.repeat(brow,k,axis=0))
        add('Velvet',pts+H,strips(len(brow),k,reverse=True),'Skull',white)
        groom(pts+H,norm,np.tile(white,(len(pts),1)),'Skull',np.repeat(unit(np.gradient(brow,axis=0)),k,axis=0),480,.052)
        # Eye sockets conform to the cheek. A slightly raised upper lid frames
        # a blue limbal ring, radial iris, dark pupil and two tiny reflections.
        rows,around=(32,64) if high else (16,36)
        r,b=np.meshgrid(np.linspace(.002,1,rows),np.arange(around)*2*pi/around,indexing='ij')
        r=r.ravel();b=b.ravel()
        pu=r*np.cos(b);pv=r*np.sin(b)
        angle=s*.418-pu*.207
        ly=.093+pv*(.147+.015*pv)+.006*pu*s
        h=face(angle,ly)+.005+.045*(1-r*r)
        h+=.004*smooth((-pv-.2)*1.5)
        pts=np.stack([h*np.cos(angle),ly,h*np.sin(angle)],1)+H
        dx=pu-s*.129-.218;dy=pv-.09
        iris=np.hypot(dx*1.055,dy)
        shade=mix(rgb('508fd1'),rgb('194886'),smooth(.489+pv*.81))
        shade*=1+.14*np.cos(np.arctan2(dy,dx)[:,None]*35)
        shade=mix(shade,rgb('19203d'),smooth((iris-.597)*12))
        shade=mix(shade,rgb('111327'),smooth((.447-iris)*18))
        shade=mix(shade,rgb('fff6f4'),smooth((iris-.719)*22))
        shade*=1-.45*smooth((pv-.34)*1.8)[:,None]
        shade=mix(shade,rgb('352433'),smooth((r-.921+.081*pv)*19))
        add('Sapphire',pts,strips(rows,around), 'Eye'+side, shade,uv=np.stack([pu+1,1+pv],1)*.5)
        for off,dy,sz in [(-.203,.401,.023),(.39,.049,.01)]:
            k=np.argmin((pu-off-s*.145-.24)**2+(pv-dy)**2)
            orb('Glint','Eye'+side,pts[k],sz,n=10)
    # A shallow smile wraps around the muzzle. The tongue sits just inside the lip.
    def mouth(u,v):
        a=u*.306
        y=-.241+.064*u**4+v*.046*(1-u*u)
        h=face(a,y)+.008
        return np.stack([h*np.cos(a),y,h*np.sin(a)],-1)+H
    u,vv=np.meshgrid(np.linspace(-1,1,43 if high else 23),np.linspace(-1,1,9),indexing='ij')
    lip=mouth(u,vv)
    col=mix(rgb('421e28'),rgb('ec797b'),smooth((-vv-.04-u*u*2.5)*4))
    add('Smile',lip,strips(len(u),9,False),'Skull',col.reshape(-1,3))
    for s in [-1,1]:
        point=mouth(s*.609,.58)+[.002,0,0]
        orb('Velvet','Skull',point,[.01,.014,.016],rgb('ffe8c7'),n=12)
    rows,k=(19,36) if high else (11,18)
    y,a=np.meshgrid(np.linspace(-pi/2+.004,pi/2-.004,rows),np.arange(k)*2*pi/k,indexing='ij')
    nose=np.stack([1.07+.106*np.cos(y)*np.cos(a),.004+.098*np.sin(y),
                   .141*np.cos(y)*np.sin(a)*(1+.31*np.sin(y))],-1)
    add('Truffle',nose+H,strips(rows,k),'Skull')
    for s in [-1,1]:
        orb('Nostril','Skull',H+[1.149,.005,.078*s],[.016,.024,.037],n=14)
    # A double curvature through the base of the tail forms a soft curl.
    loop=curve([[-.719,.948,0],[-1.012,1.105,.08],[-1.548,1.567,.119],[-1.341,1.902,.027],[-.534,1.941,0],[-.526,1.366,-.01],[-.891,1.347,-.01]],46 if high else 21)
    t=np.linspace(0,1,len(loop));k=22 if high else 10
    radii=(.188+.135*np.sin(t*pi))*(1-.986*t**6)
    p=swept(loop,radii,k)
    n=unit(p-np.repeat(loop,k,axis=0))
    tint=np.repeat(mix(dorsal,white,smooth((t-.188)*2.27)),k,axis=0)
    add('Velvet',p,strips(len(t),k,reverse=True),'Plume',tint,uv=coat_uv(p,'tail'))
    groom(p,n,tint,'Plume',np.repeat(unit(np.gradient(loop,axis=0)),k,axis=0),7700,.139)
    scarf()

def scarf():
    # Rolled collar, thick double-sided woven ends, articulated fringe.
    n,k=(105,29) if high else (57,15)
    u,t=np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,k),indexing='ij')
    a=u*2*pi;b=t*2*pi;r=.553+.137*np.cos(b)+.014*np.sin(a*4+b*2)
    p=np.stack([.357+r*np.cos(a),1.138+.2*np.sin(b)+.062*np.sin(a-.94),r*np.sin(a)],-1)
    uv=np.stack([u*1.985+.047,np.sin(b)*.54+.524],-1).reshape(-1,2)
    add('Nordic',p,strips(n,k,False,True),'Knot',uv=uv)
    orb('Red','Knot',[.063,1.221,.534],[.15,.128,.119],n=18)
    for side,s in sides:
        n,k=(33,15) if high else (17,9)
        u,a=np.meshgrid(np.linspace(0,1,n),np.linspace(0,2*pi,k),indexing='ij')
        x=.15-u*(1.177 if s>0 else 1.109)
        y=1.205+(.071*s-.382)*u**1.47+.048*np.sin(u*4.35)+.151*np.sin(a)
        z=.581+(.081-.051*s)*u+.028*np.sin(u*7+s)+.049*np.cos(a)+.023*np.sin(a)
        uv=np.stack([1.018*u,.499+.49*np.sin(a)],-1).reshape(-1,2)
        w={('Weave'+side+str(j)):np.maximum(0,1-np.abs(np.minimum(3,u.ravel()*4)-j)) for j in range(4)}
        add('Nordic',np.stack([x,y,z],-1),strips(n,k,False),w,uv=uv)
        for i in range(7):
            base=v([x[-1,0]+.025,y[-1,0]+.046*(i-3),z[-1,0]-.048+.009*(i-3)])
            tube('Red','Weave'+side+'3',curve([base,base+[-.077,-.029,0],base+[-.113+.016*sin(i*5),-.105-.024*sin(i*3)+.007*(i-3),.009]],6),.022,6)
    # A small enamel bell suspended from the front of the collar.
    a=np.linspace(0,2*pi,24)
    ring=np.stack([1.034+.039*np.sin(a),1.032+.067*np.cos(a),.201+.046*np.sin(a)],1)
    tube('Brass','Knot',ring,.016,7,up=(1,0,-1))
    orb('Brass','Knot',[1.041,.955,.213],.105,n=26)
    rim=np.stack([1.041+.105*np.sin(a),.951+.007*np.cos(a),.213+.105*np.cos(a)],1)
    tube('Brass','Knot',rim,.009,7,up=(0,1,0))
    tube('Ink','Knot',curve([[1.13,.922,.246],[1.121,.891,.279],[1.07,.901,.305]],12),.009,6)
    orb('Ink','Knot',[1.119,.909,.267],.021,n=10)

# Rose glasswing. Coordinates are local to the thorax, front faces +Z.
FACE=v([0,.277,.109])
def glasswing_down(p,n,c,bone,flow,length,count):
    if not high:return
    ids=rng.choice(len(p),count,p=length/length.sum())
    normal=n[ids]
    tangent=unit(flow[ids]-normal*(flow[ids]*normal).sum(1)[:,None])
    side=np.cross(normal,tangent)
    root=p[ids]+side*rng.uniform(-.009,.009,(count,1))-normal*.001
    tip=root+(tangent+normal*.55+side*rng.uniform(-.23,.23,(count,1)))*length[ids,None]*rng.uniform(.58,1.4,(count,1))
    width=side*rng.uniform(.0012,.0039,(count,1))
    hairs=np.stack([root-width,root+width,tip],axis=1).reshape(-1,3)
    tint=c[ids]*rng.uniform(.89,1.08,(count,1))
    shade=np.stack([tint,tint,tint*1.25+.023],1).reshape(-1,3)
    add('PeachFuzz',hairs,np.arange(len(hairs)).reshape(-1,3),bone,shade,normals=np.repeat(normal,3,axis=0))

def glasswing_face():
    # A domed brow, two low cheek pads and a small chin.
    def face(x,y,z):
        d=oval(x,y-.008,z,.218,.208,.198)
        d=join(d,oval(abs(x)-.107,y+.043,z-.051,.117,.102,.137),.042)
        return join(d,oval(x,y+.117,z-.06,.129,.079,.116),.035)
    def project(x,y,offset=.003):
        lo=np.zeros_like(x);hi=lo+.24
        for _ in range(12):
            mid=(lo+hi)*.5
            near=face(x,y,mid)<0
            lo=np.where(near,mid,lo);hi=np.where(near,hi,mid)
        return FACE+np.stack([x,y,hi+offset],-1)
    p,f,n=surface(face,[-.26,-.233,-.24],[.26,.249,.24],.014 if high else .026)
    x,y,z=p.T
    c=mix(rgb('ffa05a'),rgb('fff0cf'),smooth((y+.225)*3.37))
    blush=np.exp(-((abs(x)-.139)/.06)**2-((y+.064)/.043)**2)*smooth(z*11)
    c=mix(c,rgb('ff7265'),.53*blush)
    c=mix(c,rgb('fff5da'),.52*smooth(z*6)*smooth((.127-abs(x))*17))
    add('Apricot',p+FACE,f,'Petal',c)
    flow=np.stack([x*4,y*5+.14,-.82+0*x],1)
    length=.011+.038*smooth((.155-z)*6.6)
    length*=1-smooth((z-.069)*21)*smooth((.195-abs(x))*24)*smooth((.129-y)*28)
    glasswing_down(p+FACE,n,c,'Petal',flow,length,5000)
    for _,s in sides:
        rows,k=(19,40) if high else (10,22)
        r,a=np.meshgrid(np.linspace(.003,1,rows),np.arange(k)*2*pi/k,indexing='ij')
        r,a=r.ravel(),a.ravel()
        u,vv=r*np.cos(a),r*np.sin(a)
        def eye(u,vv,h):
            x=.096*s+u*.064
            y=.014+vv*(.057+.012*vv)+s*u*.008
            return project(x,y,h)
        pts=eye(u,vv,.002+.024*(1-r*r))
        rad=np.hypot(u+.043*s-.071,vv+.045)
        tint=mix(rgb('ffad49'),rgb('a14614'),smooth(.61+.71*vv))
        tint=mix(tint,rgb('28121c'),smooth((.595-rad)*14))
        tint=mix(tint,rgb('622d19'),smooth((rad-.79)*11))
        tint=mix(tint,rgb('ffebd7'),smooth((rad-.9)*23))
        tint=mix(tint,rgb('2d101b'),smooth((r-.883+.074*vv)*20))
        add('Toffee',pts,strips(rows,k),'Petal',tint)
        for dx,dy,size in [(-.22,.327,.014),(.282,-.39,.005)]:
            orb('Spark','Petal',eye(v(dx),v(dy),.002+.024*(1-dx*dx-dy*dy)),size,n=12)
        # The lash follows the upper lid, then lifts into a single flick.
        t=np.linspace(0,1,24 if high else 12)
        u=-s*np.cos(t*pi)
        line=eye(u,np.sin(t*pi),.003)
        tube('Toffee','Petal',line,.002+.006*t,6,color=rgb('411823'))
        q=eye(v(.918*s),v(.302),.004)
        tube('Toffee','Petal',curve([q,q+[.018*s,.001,-.005],q+[.029*s,.028,-.023]],9),
             np.linspace(.01,.0008,9),6,color=rgb('411823'))
        line=project(s*(.058+.082*t),.107+.014*np.sin(pi*t)-.008*t)
        tube('Toffee','Petal',line,.0008+.0045*np.sin(pi*t),6,color=rgb('985236'))
    u,w=np.meshgrid(np.linspace(-1,1,25 if high else 15),np.linspace(0,1,9),indexing='ij')
    y=-.065+.02*u*u-.047*(1-u*u)*w
    c=mix(rgb('531225'),rgb('ff8170'),smooth((w-.521-.39*u*u)*8))
    add('Toffee',project(u*.063,y,.003),strips(len(u),9,False),'Petal',c.reshape(-1,3))
    orb('Apricot','Petal',project(v(0.),v(-.035)),[.018,.01,.01],rgb('f8b88e'),n=18)

def shine(bone,p,r):
    # Four concave rays with a bright, dimensional centre on both sides.
    a=np.arange(24)*pi/12
    d=r/(1+3.21*np.abs(np.sin(a*2)))
    rim=np.stack([d*np.cos(a),d*np.sin(a),d*0],1)
    points=p+np.vstack([[[0,0,.19*r]],rim])
    idx=np.arange(1,len(points))
    add('Spark',points,np.stack([idx*0,idx,np.roll(idx,-1)],1),bone(points) if callable(bone) else bone)

def glasswing_body():
    glasswing_face()
    rows,k=(16,26) if high else (9,14)
    t,a=np.meshgrid(np.linspace(-pi*.499,pi*.499,rows),np.arange(k)*2*pi/k,indexing='ij')
    t,a=t.ravel(),a.ravel()
    n=np.stack([np.cos(t)*np.sin(a),np.sin(t),np.cos(t)*np.cos(a)],1)
    p=v([0,-.006,.06])+n*[.127,.161,.128]
    c=mix(rgb('e48b54'),rgb('ffe7c5'),smooth(.82+.55*n[:,1]))
    add('Apricot',p,strips(rows,k,reverse=True),'Thorax',c)
    glasswing_down(p,n,c,'Thorax',np.stack([p[:,0]*3,-1+0*t,p[:,2]*2],1),.036+.026*(1-n[:,1]),2030)
    # Curved, tapered abdomen with softly shaded natural segment seams.
    rows=36 if high else 19
    t,a=np.meshgrid(np.linspace(0,1,rows),np.arange(k)*2*pi/k,indexing='ij')
    t,a=t.ravel(),a.ravel()
    r=.108*(1-.986*t**2.65)**.78*(1-.025*np.cos(11*pi*t))
    pts=np.stack([r*np.cos(a),-.071-.411*t,.031-.144*t*t+r*np.sin(a)],1)
    c=mix(rgb('ed8746'),rgb('ffcd84'),.69-.172*np.cos(11*pi*t))
    add('Apricot',pts,strips(rows,k,reverse=True),'Thorax',c)
    for side,s in sides:
        root=FACE+[s*.051,.162,.013]
        line=curve([root,[s*.103,.704,.08],[s*.24,1.012,.087],[s*.387,1.012,.101]],26 if high else 13)
        tube('Filigree','Feeler'+side,line,np.linspace(.011,.0065,len(line)),7)
        shine('Feeler'+side,line[-1],.074)
        orb('Spark','Feeler'+side,line[-1],.019,n=10)
        for i in range(2):
            foot=v([s*.068-.164,-.297-.039*s,.156-.091*i])
            path=curve([[.052*s,-.033,.092],[.081*s-.13,-.121,.176-.091*i],
                        [.068*s-.106,-.217-.024*s,.162-.091*i],foot],10)
            tube('Filigree','Tarsus'+side,path,np.linspace(.013,.008,len(path)),6)
            orb('Filigree','Tarsus'+side,foot,[.012,.009,.02],n=10)

def glasswing(side,s,fore):
    # Control points traced in the frontal design's 768 x 1024 coordinate
    # system. Both sides, the raised veins and embroidery share this surface.
    name='Upper' if fore else 'Lower'
    def xy(q):
        return (np.asarray(q)-[384,493])/[274,-274]
    outline=([[395,488],[470,343],[636,161],[720,158],
              [762,156],[749,197],[734,235],
              [723,258],[723,270],[728,290],
              [733,321],[716,359],[697,378],
              [712,414],[676,448],[641,464],
              [590,515],[473,505],[395,488]] if fore else
             [[395,501],[466,498],[576,485],[627,535],
              [663,573],[617,577],[608,606],
              [603,635],[584,632],[581,665],
              [578,694],[547,670],[511,678],
              [451,693],[429,556],[395,501]])
    def bezier_path(ctrl,steps):
        return np.vstack([curve(xy(ctrl[i:i+4]),steps)[:-1] for i in range(0,len(ctrl)-1,3)]+[xy(ctrl[-1:])])
    border=bezier_path(outline,19 if high else 10)[:-1]
    center=xy([582,372] if fore else [517,569])
    def surface_points(q,dz=0):
        x,y=q.T
        z=-.044+.097*np.sin(x*2.87)+.069*x*y+(.024 if fore else -.074)*x
        return np.stack([x*s,y,z+dz],1)
    def weights(p):
        tip=smooth((abs(p[:,0])-.218)*(1.13 if fore else 2.15))
        return {name+side:1-tip,name+'Tip'+side:tip}
    rows=18 if high else 9
    u=np.linspace(.001,1,rows)
    q=(center+(border[None,:,:]-center)*u[:,None,None]).reshape(-1,2)
    x,y=q.T
    radius=np.repeat(u,len(border))
    p=surface_points(q,.013*np.sin(radius*pi)-.018*smooth((radius-.914)*12))
    height=smooth((.45*x+.66*y-.32)*1.29) if fore else smooth(.67*x-.8*y)*.51
    color=mix(rgb('ffeaca'),rgb('f4316c'),height)
    color=mix(color,rgb('f798de'),.425*np.cos(5.7*x-4.1*y)**2)
    color=mix(color,rgb('ff487c'),smooth((radius-.74)*4.68)*.673)
    color=mix(color,rgb('ffebc9'),smooth((radius-.916)*13)*.71)
    k=6 if high else 4
    def wire(q,width,mat='Filigree',dz=.009):
        pts=swept(surface_points(q,dz),width,k)
        add(mat,pts,strips(len(q),k,reverse=True),weights(pts))
    wire(np.vstack([border,border[0]]),.011 if high else .015,dz=-.012)
    veins=([[395,488],[508,310],[560,305],[653,255],[682,241],[714,235],[733,233]],
           [[395,488],[545,335],[645,352],[728,290]],
           [[395,488],[522,398],[653,421],[697,378]],
           [[395,488],[505,458],[579,457],[641,464]]) if fore else (
           [[395,501],[515,513],[535,581],[608,606]],
           [[395,501],[488,520],[544,613],[581,665]],
           [[395,501],[470,570],[452,652],[511,678]])
    clearance=np.ones(len(q))
    for i,ctrl in enumerate(veins):
        line=bezier_path(ctrl,27 if high else 11)
        # The glass rolls up beside the gold, like a bevel on a cut gem.
        for start,end in zip(line,line[1:]):
            seg=end-start
            dist=q-start
            amount=np.clip((dist*seg).sum(axis=1)/(seg@seg),0,1)
            clearance=np.minimum(clearance,np.linalg.norm(dist-amount[:,None]*seg,axis=1))
        wire(line,np.linspace(.008,.0047 if high else .007,len(line)))
        if high:
            pos=surface_points(line,.021)[int(len(line)*(.43+.12*(i%3)))]
            shine(weights,pos,.021)
            if i==0:
                join_pt=line[len(line)//2]
                end=xy([626,269] if fore else [548,620])
                wire(curve([join_pt,join_pt+[.064,.011],end],10),.004)
    bevel=np.exp(-((clearance-.035)/.022)**2)
    color=mix(color,rgb('fff2d8'),.36*bevel)
    p[:,2]+=.019*bevel
    add('Silk',p,strips(rows,len(border),reverse=s>0),weights(p),color,uv=q)
    if fore:
        # Snowflake engraved in the upper third. Match the scarf's six arms.
        center=xy([676,213])
        for j in range(6):
            a=pi/3*j+.044
            ray=v([sin(a),cos(a)])
            cross=v([cos(a),-sin(a)])
            wire(v([center,center+ray*.096]),.005 if high else .009,'Frost',.015)
            for r in ([.033,.061] if high else [.037]):
                wire(center+v([(r+.017)*ray-.017*cross,r*ray,(r+.017)*ray+.017*cross]),
                     .0043 if high else .007,'Frost',.015)
    else:
        # Each glass drop swings around a tiny rose gold hinge.
        pivot=surface_points(xy([[577,677]]))[0]
        bone='Dew'+side
        orb('Filigree',bone,pivot,.019,n=12)
        ring=16 if high else 10
        rows=17 if high else 10
        t,a=np.meshgrid(np.linspace(.004,.999,rows),np.arange(ring)*2*pi/ring,indexing='ij')
        t,a=t.ravel(),a.ravel()
        w=.053*np.sin(pi*t)**.57*(.37+.87*t)
        p=pivot+np.stack([w*np.cos(a),-.16*t,w*np.sin(a)],1)
        c=mix(rgb('cf659c'),rgb('fff1d7'),smooth(t**2+.44*np.sin(a*3.)))
        add('Crystal',p,strips(rows,ring,reverse=True),bone,c)
        orb('Spark',bone,pivot+[-.022,-.109,.044],.012,n=10)

def butterfly():
    global active
    joints=[('Thorax',None,(0,0,0)),('Petal','Thorax',FACE)]
    for side,s in sides:
        for name in ['Upper','Lower']:
            joints.extend([(name+side,'Thorax',(0,0,0)),(name+'Tip'+side,name+side,(0,0,0))])
        joints.extend([('Feeler'+side,'Petal',FACE+[s*.051,.162,.013]),
                       ('Tarsus'+side,'Thorax',(.052*s,-.033,.092)),
                       ('Dew'+side,'LowerTip'+side,(.7044*s,-.6715,-.042))])
    active=rig('Butterfly',joints)
    glasswing_body()
    for side,s in sides:
        glasswing(side,s,True)
        glasswing(side,s,False)

def pose_preview():
    # A short cyclic motion study for editing in Blender, separate from game timing.
    scene=bpy.context.scene
    scene.frame_start=1;scene.frame_end=49;scene.render.fps=24
    fly=bpy.data.objects['Butterfly']
    fly.location=xyz([2.057,2.141,0])
    for obj in [bpy.data.objects['Husky'],fly]:
        for k in range(17):
            phase=k*pi/4
            for b in obj.pose.bones:
                x=y=z=0
                if b.name.startswith(('Rear','Front')):
                    z=.309*sin(phase+(pi if b.name in ('RearL','FrontR') else 0))
                elif b.name=='Plume':y=.24*cos(phase)
                elif b.name=='Skull':z=.16+.057*sin(phase)
                elif b.name.startswith(('Upper','Lower')) and 'Tip' not in b.name:
                    y=(.57+.38*sin(2*phase))*(1 if b.name.endswith('L') else -1)
                else:continue
                b.rotation_mode='XYZ';b.rotation_euler=(x,y,z)
                b.keyframe_insert('rotation_euler',frame=1+3*k)
        obj.show_in_front=False
    scene.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.region_3d.view_distance=6
                space.region_3d.view_location=xyz([.307,1.536,0])
                space.shading.type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Encounter.blend'),compress=True)

for high in [False,True]:
    key='portrait' if high else 'stage'
    rng=np.random.default_rng(101)
    parts={};mats={}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    material('Velvet',paint=True,rough=.88)
    material('Fluff',paint=True,rough=.94,two=True)
    material('Ink','221928',.26)
    material('Sapphire',paint=True,rough=.21)
    material('Glint','fff9e8',glint=1.3)
    material('Red','a71d2c',rough=.8)
    material('Truffle','442c31',.54)
    material('Nostril','170f1b',.78)
    material('Smile',paint=True,rough=.7,two=True)
    material('Brass','daa051',.34,.41,glint=.081)
    material('Nordic',tex=coat_tex(),two=True)
    material('Apricot',paint=True,rough=.87)
    material('PeachFuzz',paint=True,rough=.97,two=True)
    material('Toffee',paint=True,rough=.54,two=True)
    material('Filigree','ffad72',.24,.39,glint=.42)
    material('Frost','ffd6bc',rough=.48,glint=.55)
    material('Crystal',paint=True,rough=.24)
    material('Silk',paint=True,rough=.37,two=True)
    mats['Silk'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.6
    material('Spark','fff4cd',two=True,glint=2.12)
    dog()
    rng=np.random.default_rng(174)
    butterfly();assemble()
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(OUT/(key+'.glb')),export_format='GLB',export_animations=False,export_yup=True,
                             export_vertex_color='ACTIVE',export_skins=True)
    print('Wrote',key)
    if high:pose_preview()
