import bpy, bmesh, os,sys, math
from math import pi, sin, cos, sqrt, exp
from mathutils import Vector as V, Euler, Matrix
sys.path.insert(0,os.getcwd())
import letter, pack
S=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def empty(name,loc=(0,0,0),parent=None):
    a=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(a)
    a.parent=parent
    a.location=loc
    return a
def mat(name,c,rough=.75):
    a=bpy.data.materials.new(name)
    a.use_nodes=True
    bs=a.node_tree.nodes.get("Principled BSDF")
    a.diffuse_color=bs.inputs['Base Color'].default_value=tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])+(1.0,)
    bs.inputs['Roughness'].default_value=rough
    return a
brown=mat('Toasted cinnamon','B87242')
caramel=mat('Caramel','BC7847')
biscuit=mat('Biscuit','C78351')
cream=mat('Vanilla','FFF0D6')
beak=mat('Honey','FFAE37',.49)
foot=mat('Tangerine','F59330',.52)
orange=mat('Apricot','F88949',.57)
cheek=mat('Blush','FFAA79')
inner=mat('Smile','862C1B')
tongue=mat('Tongue','FB7154')
bean=mat('Coffee','341C14',.19)
glint=mat('Catchlight','FFF8EF',.32)
glint.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=(1,.97,.93,1)
glint.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.39
root=empty('Mauqa')
base=empty('Pip',(0,0,0),root)
def mesh(name,vs,fs,material,parent=None):
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs)
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(ob)
    if material: me.materials.append(material)
    for f in me.polygons:f.use_smooth=True
    ob.parent=parent or base
    return ob
def ell(name,center,radii,material,rots=None,n=22,r=14,parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=r, radius=1)
    ob=bpy.context.object
    ob.name=name
    ob.data.name=name
    ob.data.materials.append(material)
    for f in ob.data.polygons:f.use_smooth=True
    for v in ob.data.vertices:
        for j in range(3): v.co[j]*=radii[j]
    ob.parent=parent or base
    ob.location=center
    if rots is not None:
        if isinstance(rots,tuple): ob.rotation_euler=rots
        else: ob.rotation_euler=rots.to_euler()
    return ob
def strip(name,rings,material,parent=None):
    n=len(rings[0])
    fs=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rings)-1) for j in range(n)]
    end=n*(len(rings)-1)
    fs.extend([tuple(reversed(range(n))),tuple(range(end,end+n))])
    ob=mesh(name,[v for row in rings for v in row],fs,material,parent)
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(ob.data)
    bm.free()
    return ob
# Body silhouette controlled by a continuous cubic meridian (z, radius, y center).
coords=[(.205,0,.015),(.252,.399,.007),(.38,.721,.0),(.58,.929,-.005),(.85,1.032,.003),(1.11,1.047,.018),(1.42,1.010,.012),(1.649,1.009,-.019),(1.865,.984,-.039),(2.158,.925,-.040),(2.422,.786,-.031),(2.619,.561,-.025),(2.735,.322,-.012),(2.781,.160,0),(2.796,0,0)]
def section(z):
    i=0
    while i<len(coords)-2 and z>coords[i+1][0]: i+=1
    a,b,c,d=[V(coords[max(0,min(j,len(coords)-1))]) for j in (i-1,i,i+1,i+2)]
    lo=0;hi=1
    for k in range(14):
        t=(lo+hi)*.5
        p=b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d)))
        if p[0]<z: lo=t
        else: hi=t
    return p[1],p[2]
def head(z):return min(1,max(0,(z-1.33)/.57))**2*(3-2*min(1,max(0,(z-1.33)/.57)))
def point(t,z,rr=None):
    r,y=rr or section(z)
    h=head(z)
    # The warm round cheeks project a little past the breast.
    f=exp(-((z-1.786)/.33)**2)
    x=(r+.031*f)*sin(t); y=y-r*.884*cos(t)-f*.048*max(0,cos(t))**2
    a=.115*h
    return V((x*cos(a)+(z-1.92)*sin(a),y,1.92-x*sin(a)+(z-1.92)*cos(a)))
def cap(t):
    t=abs(t)
    return 1.73+.76*exp(-((t-.49)/.774)**2)-.12*exp(-(t/.116)**2)-.28/(1+exp(-9*(t-2.2)))
n=96
vs=[];fs=[];mats=[]
for j in range(n):
    t=2*pi*(j/n-.5)
    top=cap(t)
    for k in range(1,49):
        if k<=27: z=.205+(top-.205)*(1-cos(pi*.5*k/27))
        else:z=top+(2.796-top)*sin(pi*.5*(k-27)/22)
        vs.append(point(t,z))
    for k in range(47):
        x=j*48+k;y=((j+1)%n)*48+k
        fs.append((x,y,y+1,x+1))
        mats.append(int(k>=26))
vs.extend([(0,.015,.205),point(0,2.796,(0,0))])
for j in range(n):
    k=j*48;l=((j+1)%n)*48
    fs.extend([(len(vs)-2,l,k),(len(vs)-1,k+47,l+47)])
    mats.extend([0,1])
body=mesh('Plumage',vs,fs,cream)
body.data.materials.append(caramel)
for f,i in zip(body.data.polygons,mats):f.material_index=i
# Tufts rise from the cap in a pair.
ell('Quiff.1',(.215,.044,2.866),(.109,.100,.259),caramel,(-.44,.61,0))
ell('Quiff.2',(.369,.077,2.794),(.096,.097,.236),caramel,(-.43,1.149,0))
# Face
for s in (-1,1):
    a=s*.435;z=2.075
    rot=Matrix.Rotation(.115,3,'Y')@Matrix.Rotation(a,3,'Z')@Matrix.Rotation(-.23,3,'X')
    eye=ell('Eye.'+str(s),point(a,z)+rot@V((0,-.012,0)),(.109,.063,.128),bean,rot,28,18)
    ell('EyeGlint.'+str(s),(-.027,-.055,.051),(.031,.012,.028),glint,(0.,0.,0.),14,10,eye)
    rot=Matrix.Rotation(.115,3,'Y')@Matrix.Rotation(s*.662,3,'Z')
    ell('Blush.'+str(s),point(s*.704,1.901),(.124,.022,.071),cheek,rot,24,12)
# Open smile. Bill built from rounded arcs over a recessed mouth.
p=point(0,2.051)
bill=empty('Beak',p,base); bill.rotation_euler=(0,.115,0)
def billpart(name,top,ma):
    rings=[]
    for j in range(25):
        a=(j/24-.5)*pi*.998
        x=sin(a)*.172;w=cos(a)
        z=.011+(.018*w**2 if top else -.149*w**2)
        ry=(.13 if top else .086)*w
        def v(b):
            h=sin(b)
            rz=((.107 if h>0 else .021) if top else (.018 if h>0 else .041))*w
            return (x,-.056+cos(b)*ry,z+h*rz)
        rings.append([v(i*pi/8) for i in range(16)])
    return strip(name,rings,ma,bill)
billpart('Upper bill',True,beak)
billpart('Lower bill',False,foot)
vs=[];fs=[]
for j in range(25):
    w=sin(pi*j/24)*.99+.01
    for k in range(7):
        u=k/6
        vs.append((-.165*cos(pi*j/24),-.055-w*(.036+.011*sin(pi*u)),.014+.016*w*w-u*.175*w*w))
for j in range(24):
    for k in range(6):a=j*7+k;fs.append((a,a+1,a+8,a+7))
mesh('Happy',vs,fs,inner,bill)
ell('Tongue',(0,-.095,-.09),(.069,.026,.038),tongue,n=16,r=10,parent=bill)
# Letter and wings
lt=letter.build_letter();lt.parent=base
lt.location=(0,-1.01,1.183);lt.rotation_euler=(-.137,.114,0)
def cat(pts,t):
    x=min(t*(len(pts)-1),len(pts)-1-.00001);i=int(x);u=x-i
    a,b,c,d=[V(pts[max(0,min(j,len(pts)-1))]) for j in (i-1,i,i+1,i+2)]
    return b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(-a+3*b-3*c+d)))
for s in (-1,1):
    # Wing curves around the sides of the body, with its tip resting on the envelope.
    pts=[(.865,.053,1.446,.012,.012),(.957,-.217,1.303,.137,.248),(.935,-.468,1.216,.174,.305),(.857,-.774,1.192,.191,.280),(.726,-.963,1.153,.194,.244),(.576,-1.083,1.142,.160,.202),(.464,-1.124,1.139,.102,.127),(.427,-1.126,1.139,.006,.007)]
    rings=[]
    for i in range(32):
        t=i/31;x,y,z,w,h=cat(pts,t)
        dx,dy,*_=cat(pts,min(1.,t+.002))-cat(pts,max(0.,t-.002))
        r=math.hypot(dx,dy)
        rings.append([(s*(x-dy/r*w*cos(a)),y+dx/r*w*cos(a),z+h*sin(a)) for a in [j*pi/11 for j in range(22)]])
    strip('Wing.'+str(s),rings,brown)
# Satchel and curved straps
bag=pack.build_pack();bag.parent=base
web=bpy.data.materials['Satchel · Lid']
thread=bpy.data.materials['Satchel · Thread']
def sp(x,k):return math.copysign(abs(x)**k,x)
def track(pts,s):
    rings=[]
    for i in range(33):
        t=i/32
        p=cat(pts,t)
        v=(cat(pts,min(1,t+.002))-cat(pts,max(0.,t-.002))).normalized()
        n=V((p.x,p.y,0)).normalized()
        q=n.cross(v).normalized()
        normal=v.cross(q)
        row=[]
        for j in range(14):
            a=2*pi*j/14
            u=p+q*.092*sp(cos(a),.53)+normal*.032*sp(sin(a),.53)
            row.append((s*u.x,u.y,u.z))
        rings.append(row)
    return strip('Shoulder strap',rings,web)
for s in (-1,1):
    track([(.747,.79,1.54),(.838,.58,1.62),(.94,.39,1.631),(1.018,.09,1.592),(1,-.253,1.538),(.892,-.552,1.46),(.738,-.697,1.357),(.656,-.72,1.12),(.868,-.53,1.01),(1.048,-.19,.962),(1.063,.035,.938),(.991,.34,.852),(.854,.635,.802),(.683,.834,.789)],s)
# Feet. The far foot is mid-step.
def footie(center,rot,s):
    pivot=empty('Step.'+str(s),center,base)
    pivot.rotation_euler=rot
    ell('Palm',(0,0,.0),(.162,.171,.071),foot,parent=pivot)
    for k in [-1,0,1]:
        ell('Toe',(.103*k,-.114+.026*abs(k),.006),(.081,.148-.015*abs(k),.076),foot,(0.,0.,.22*k),18,12,pivot)
    return pivot
footie((.425,.015,.071),(0,0,.20),1)
footie((-.585,-.650,.292),(-.967,-.23,-.37),-1)
for a,b in [((.427,.05,.078),(.371,.057,.384)),((-.574,-.648,.284),(-.344,-.112,.346))]:
    u,v=V(a),V(b)
    ell('Leg',(u+v)*.5,(.097,.099,(u-v).length*.5+.089),foot,(u-v).to_track_quat('Z','Y').to_matrix())
bpy.context.view_layer.update()
# One seamless idle take, available to glTF viewers by name.
S.render.fps=30;S.frame_start=1;S.frame_end=121
for f,k in [(1,0),(31,1),(61,0),(91,1),(121,0)]:
    base.scale=(1-.006*k,1-.006*k,1+.015*k)
    base.keyframe_insert(data_path="scale",frame=f)
for f,k in [(1,0),(31,.006),(61,0),(91,-.011),(121,0)]:
    base.rotation_euler.y=k
    base.keyframe_insert(data_path="rotation_euler",frame=f)
for ob in bpy.data.objects:
    if ob.name.startswith('Eye.'):
        for f,x in [(1,1),(63,1),(66,.075),(69,1),(121,1)]:
            ob.scale.z=x
            ob.keyframe_insert(data_path='scale',frame=f)
S.frame_set(1)
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=os.path.abspath('Mauqa-Sparrow.glb'), export_format='GLB', export_texcoords=False, export_yup=True,export_animations=True,export_animation_mode='SCENE',export_force_sampling=True,export_optimize_animation_size=True)
from idle import group_idle
group_idle()
# Render an inspection copy in a clean studio. Ground shadow optional.
def studio():
    bpy.ops.object.camera_add()
    cam=bpy.context.object
    cam.data.type='ORTHO'
    cam.data.ortho_scale=3.47
    S.camera=cam
    def light(l,power,size,color):
        bpy.ops.object.light_add(type='AREA',location=l)
        ob=bpy.context.object;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;ob.data.color=color
        ob.rotation_euler=(V((0,0,1.5))-V(l)).to_track_quat('-Z','Y').to_euler()
    light((-3.8,-4.1,6.2),520,4,(1,.905,.8))
    light((3.1,-4.0,3.9),240,4,(1,.95,.88))
    light((2.1,3.7,4.1),400,3,(1,.93,.78))
    S.world=bpy.data.worlds.new('Softbox')
    S.world.use_nodes=True
    S.world.node_tree.nodes.get('Background').inputs[0].default_value=(.83,.8,.73,1)
    S.world.node_tree.nodes.get('Background').inputs[1].default_value=.64
    S.render.film_transparent=True
    S.render.engine='CYCLES';S.cycles.samples=22;S.cycles.max_bounces=3;S.cycles.use_denoising=False
    S.render.resolution_x=S.render.resolution_y=540
    S.render.image_settings.file_format='PNG'
    S.view_settings.view_transform='AgX'
    S.view_settings.look='AgX - Medium High Contrast'
    for num,theta in enumerate([.49,0,1.34,2.54]):
        if num>0 and os.environ.get('FAST'):break
        aim=V((.027,0,1.54))
        cam.location=aim+V((sin(theta)*9,-cos(theta)*9,1.04))
        cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler()
        S.render.filepath=os.path.abspath('view%d.png'%num)
        bpy.ops.render.render(write_still=True)
studio()
