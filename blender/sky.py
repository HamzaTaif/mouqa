"""Build Mauqa's navigable sky in a 620 x 540 layout. Local units convert to meters."""
import bpy, bmesh, math, os,json
from math import sin, cos, pi
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def mat(n,c,rough=.32,metal=.1):
    o=bpy.data.materials.new(n);o.use_nodes=True
    b=o.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=tuple(((int(c[k:k+2],16)/255+.055)/1.055)**2.4 for k in [0,2,4])+(1.,)
    b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
    return o
gold=mat('Marigold','FFBD38',.26,.22)
sage=mat('Jade','79AF86',.27,.16)
orange=mat('Tangerine','FF8846',.26,.18)
pale=mat('Lemon','FFDB67',.24,.26)
brass=mat('Brass','DBA357',.32,.26)
honey=mat('Golden thread','DCAA62',.5,.15)
paper=mat('Apricot','FFAE59',.47,0)
ivory=mat('Cream','FFF1C5',.6,0)
burnt=mat('Sienna','E56731',.6,0)
rust=mat('Deep orange','BB481F',.6,0)
# primary nodes lead with categories. The other nodes provide depth and a map.
stars=[
 [129,129,38,48,5,gold,-.19,'scholarships'],
 [436,85,4,41,5,sage,.20,'internships'],
 [510,313,58,42,5,orange,-.17,'courses'],
 [207,395,30,39,5,sage,.13,'competitions'],
 [91,293,-35,14,4,pale,.24,'Bellatrix'],
 [282,65,-62,14,4,gold,.11,'Deneb'],
 [525,161,-42,10,0,brass,.13,'Vega'],
 [556,235,-58,16,4,pale,.11,'Caph'],
 [421,420,-52,12,4,gold,-.27,'Altair'],
 [311,465,-13,7,0,brass,0,'Maia'],
 [151,328,-90,6,0,brass,0,'Rigel'],
 [58,201,-66,6,0,brass,0,'Tau'],
 [214,105,-2,5,0,gold,0,'Polaris'],
 [349,120,-105,6,0,brass,0,'Arcturus'],
 [437,355,-65,6,0,brass,0,'Capella'],
 [299,375,-16,10,4,gold,-.28,'Antares'],
 [184,221,-88,7,0,gold,0,'Spica'],
 [38,358,60,7,4,gold,-.1,'Castor'],
 [487,440,15,6,4,pale,.23,'Atlas'],
 [380,48,-3,5,4,gold,.23,'Aries'],
 [514,70,-40,7,4,gold,-.23,'Zeta']]
links=[(0,11),(11,4),(4,10),(10,3),(0,12),(12,5),(5,13),(13,1),(1,6),(6,7),(7,2),(2,14),(14,8),(8,9),(9,3),(3,15),(15,14),(4,16),(16,0),(16,12),(10,16),(13,12),(5,1),(2,6),(8,2)]
def coord(x,y,z):return V(((x-310)*.01,-z*.01,(270-y)*.01))
def mesh(n,v,f,m):
    d=bpy.data.meshes.new(n)
    d.from_pydata(v,[],f);d.update()
    a=bpy.data.objects.new(n,d);bpy.context.collection.objects.link(a)
    d.materials.append(m)
    for face in d.polygons:face.use_smooth=True
    bm=bmesh.new();bm.from_mesh(d);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(d);bm.free()
    return a
def star(n,r,spikes,m):
    # successive subdivision on a rounded cushion profile
    v=[];f=[];t=spikes*2
    rings=[(.15,-.404),(.63,-.33),(.99,-.16),(1.15,-.067),(1.15,.067),(.99,.16),(.63,.33),(.15,.404)]
    for j,(s,h) in enumerate(rings):
        for k in range(t):
            theta=pi*k/spikes
            rad=1.02 if k%2==0 else (.385 if spikes==5 else .154)
            if j in (0,7):rad=.8
            if j in (1,6):rad=(rad+.27)/1.3
            a=r*s*rad
            v.append((a*sin(theta),h*r,a*cos(theta)*(1.2 if spikes==4 else 1.)))
            if j>0:
                i=t*j+k;l=t*j+(k+1)%t
                f.append((i-t,l-t,l,i))
    f.extend([tuple(range(t)),tuple(reversed(range(7*t,8*t)))])
    ob=mesh(n,v,f,m)
    md=ob.modifiers.new('Polish','SUBSURF');md.levels=md.render_levels=2
    return ob
for x,y,z,r,k,m,tilt,name in stars:
    if k:
        o=star(name,r*.01,k,m)
        o.rotation_euler=(.14*sin(x),tilt,.25*cos(y))
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=.01*r)
        o=bpy.context.object;o.name=name;o.data.materials.append(m)
        for p in o.data.polygons:p.use_smooth=True
    o.location=coord(x,y,z)
# Wires are actual thin cylinders, with shared geometry in one primitive
v=[];f=[]
def segment(p,q,r):
    a=(q-p).normalized();d=a.orthogonal().normalized();e=a.cross(d)
    l=len(v)
    for base in [p,q]:
        for k in range(6):
            t=2*pi*k/6;v.append(base+(d*cos(t)+e*sin(t))*r)
    for k in range(6):f.append((l+k,l+(k+1)%6,l+6+(k+1)%6,l+6+k))
    f.extend([tuple(range(l,l+6)),tuple(range(l+6,l+12))])
for i,j in links:
    segment(coord(*stars[i][:3]),coord(*stars[j][:3]),.0067)
mesh('Constellation threads',v,f,honey)
# Paper glider, pitches slightly toward the viewer. The folds meet along the nose.
tip=coord(416,173,104);a=coord(205,229,56);b=coord(276,264,62);d=coord(292,341,76);c=coord(301,283,96);e=coord(365,322,129)
for n,tri,m in [('Glider · far wing',(tip,a,b),paper),('Glider · keel',(tip,b,d),burnt),('Glider · inside',(tip,d,c),rust),('Glider · near wing',(tip,c,e),paper)]:
    o=mesh(n,tri,[(0,1,2)],m)
    for p in o.data.polygons:p.use_smooth=False
    mod=o.modifiers.new('Heavy paper','SOLIDIFY');mod.thickness=.032;mod.offset=0
    mod=o.modifiers.new('Soft crease','BEVEL');mod.width=.014;mod.segments=3;mod.use_clamp_overlap=False;mod.harden_normals=True
v=[];f=[]
def cr(t):
    pts=[(119,270,-9),(179,285,-18),(234,329,0),(248,321,9),(246,299,-5),(223,293,11),(219,315,17),(248,338,27),(294,311,63)]
    t*=len(pts)-1;i=int(t);u=t-i
    a,b,c,d=[coord(*pts[max(0,min(j,len(pts)-1))]) for j in range(i-1,i+3)]
    return b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(-a+3*b-3*c+d)))
p=cr(0);s=0
for k in range(1,161):
    q=cr(k/160);s+=(q-p).length
    if s%.144<.079:segment(p,q,.009)
    p=q
mesh('Flight path',v,f,brass)
with open('points.json','w') as ff:json.dump([[r[7],*r[:4]] for r in stars],ff)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('Mauqa-Constellation.glb'),export_format='GLB',export_apply=True,export_yup=True,export_texcoords=False,export_animations=False)
bpy.ops.object.camera_add(location=(0,-20,0),rotation=(pi/2,0,0));cam=bpy.context.object;S.camera=cam
cam.data.type='ORTHO';cam.data.ortho_scale=6.2
def light(p,power,size,col):
    bpy.ops.object.light_add(type='AREA',location=p);a=bpy.context.object;a.data.energy=power;a.data.size=size;a.data.color=col;a.rotation_euler=(-V(p)).to_track_quat('-Z','Y').to_euler()
light((-3,-4,5),510,3,(1,.948,.814));light((4,-2,1),210,3,(1,.86,.77));light((-1,2,3),500,2,(1,.93,.8))
S.world=bpy.data.worlds.new('Warm');S.world.use_nodes=True;S.world.node_tree.nodes.get('Background').inputs[0].default_value=(.56,.48,.39,1)
S.render.engine='CYCLES';S.cycles.samples=12;S.cycles.use_denoising=False;S.cycles.max_bounces=3;S.render.film_transparent=True
S.render.resolution_x=1240;S.render.resolution_y=1080
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.filepath=os.path.abspath("sky.png");bpy.ops.render.render(write_still=True)
