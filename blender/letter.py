"""Mauqa's folded letter. All coordinates are in the bird's local space."""
import bpy
import math as m
from mathutils import Vector

def _paper(name, code, roughness):
    def linear(s):
        n=int(s,16)/255
        return n/12.92 if n<=.04045 else ((n+.055)/1.055)**2.4
    rgba=tuple(linear(code[i:i+2]) for i in (0,2,4))+(1.,)
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=rgba
    bs.inputs["Roughness"].default_value=roughness
    mat.diffuse_color=rgba
    return mat

def _shell(parent,name,rings,material):
    """Loops run counterclockwise viewed from -Y and progress from back to front."""
    n=len(rings[0])
    verts=[v for loop in rings for v in loop]
    faces=[]
    for j in range(1,len(rings)):
        for i in range(n):
            a=(j-1)*n+i
            b=(j-1)*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    for loop,base,front in ((rings[0],0,False),(rings[-1],len(verts)-n,True)):
        mid=len(verts)
        verts.append(tuple(sum(k)/n for k in zip(*loop)))
        for i in range(n):
            tri=(mid,base+i,base+(i+1)%n)
            faces.append(tri if front else tri[::-1])
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    for f in data.polygons:
        f.use_smooth=True
    data.materials.append(material)
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    obj.parent=parent
    return obj

def _rounded(points,inset):
    # Each circular fillet is concentric through the depth of the paper.
    path=[]
    for i,(x,z,r) in enumerate(points):
        p=Vector((x,z))
        a=(Vector(points[i-1][:2])-p).normalized()
        b=(Vector(points[(i+1)%len(points)][:2])-p).normalized()
        c=p+(a+b).normalized()*(r/m.sin(a.angle(b)/2))
        start=m.atan2(a.x,-a.y)
        turn=m.pi-a.angle(b)
        steps=max(3,round(turn*5))
        for k in range(steps+1):
            t=start+turn*k/steps
            path.append((c.x+(r-inset)*m.cos(t),c.y+(r-inset)*m.sin(t)))
    return path

def _fold(parent,name,points,material,y0,thickness,curve,lean=0):
    rings=[]
    for side in (1,-1):
        for k in range(6):
            phi=(k/5 if side==1 else (1-k/5))*m.pi/2
            inset=curve*(1-m.sin(phi))
            y=y0+side*(thickness/2-curve*(1-m.cos(phi)))
            rings.append([(x,y+z*lean,z) for x,z in _rounded(points,inset)])
    _shell(parent,name,rings,material)

def _heart():
    # Two cubic lobes and a softly curved tip in the seal's plane.
    controls=[((0,-.059),(.009,-.059),(.062,-.010),(.064,.021)),
              ((.064,.021),(.066,.052),(.030,.067),(.008,.040)),
              ((.008,.040),(.004,.035),(.002,.033),(0,.033))]
    half=[]
    for (a,b,c,d),n in zip(controls,(12,12,4)):
        for j in range(n):
            t=j/n
            s=1-t
            half.append(tuple(s**3*a[i]+3*t*s*s*b[i]+3*t*t*s*c[i]+t**3*d[i] for i in (0,1)))
    return half+[(0,.033)]+[(-x,z) for x,z in half[:0:-1]]

def build_letter():
    root=bpy.data.objects.new("Letter",None)
    bpy.context.collection.objects.link(root)
    root.empty_display_size=.08
    stock=_paper("Letter | Apricot paper","ffb878",.81)
    flap=_paper("Letter | Peach fold","ffca8d",.78)
    wax=_paper("Letter | Tangerine wax","e56829",.48)
    heart=_paper("Letter | Golden heart","ffae57",.53)
    _fold(root,"Envelope",[(.620,.405,.068),(-.620,.405,.068),(-.620,-.405,.068),(.620,-.405,.068)],
          stock,.004,.077,.032)
    _fold(root,"Folded flap",[(.606,.402,.055),(-.606,.402,.055),(-.606,.302,.038),(0,-.123,.074),(.606,.302,.038)],
          flap,-.039,.047,.021,.039)
    zc=-.033
    # A shallow central recess and a plump raised wax rim.
    rim=[(.112,.031),(.131,.032),(.143,.037),(.149,.046),(.151,.061),
         (.151,.076),(.149,.089),(.145,.098),(.138,.104),(.128,.106),
         (.120,.104),(.114,.099),(.111,.094),(.106,.090),(.096,.088),(.079,.088)]
    ang=[m.tau*i/56 for i in range(56)]
    _shell(root,"Wax seal",[[(r*m.cos(t),-d,zc+r*m.sin(t)) for t in ang] for r,d in rim],wax)
    path=_heart()
    _shell(root,"Embossed heart",[[(x*s,-d,zc+.003+z*s) for x,z in path] for s,d in
           ((.93,.084),(1,.089),(1,.098),(.984,.104),(.943,.109),(.870,.112),(.75,.113),(.57,.1137))],heart)
    return root
