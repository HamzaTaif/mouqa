"""Layered canvas satchel accessory for Mauqa. Blender model in Z-up units."""
import bpy
from math import sin, cos, pi, sqrt, copysign
from mathutils import Vector as V

def build_pack():
    root = bpy.data.objects.new("Satchel", None)
    bpy.context.collection.objects.link(root)
    root.empty_display_size = .09
    recipes = {
        "Canvas": ("a4a66d", .91, 0.0),
        "Lid": ("b4b57a", .86, 0.0),
        "Binding": ("90945b", .84, 0.0),
        "Thread": ("ddd7a2", .84, 0.0),
        "Brass": ("f3c884", .42, .25),
    }
    geo = {key:([],[]) for key in recipes}
    def surface(key, rings, loop=False):
        verts, faces = geo[key]
        base = len(verts)
        nr, n = len(rings), len(rings[0])
        verts.extend(v for r in rings for v in r)
        for i in range(nr if loop else nr-1):
            j = (i+1)%nr
            for k in range(n):
                l = (k+1)%n
                faces.append((base+i*n+k,base+i*n+l,base+j*n+l,base+j*n+k))
        if not loop:
            faces.append(tuple(reversed(range(base,base+n))))
            faces.append(tuple(range(base+(nr-1)*n,base+nr*n)))
    def sp(t, e):
        return copysign(abs(t)**e,t) if abs(t)>1e-8 else 0.
    def pillow(key, f, a=.52, b=.55, nr=14, n=20):
        # Rounded rectangular volume. Each ring runs ccw in its local cross section.
        rings=[]
        for i in range(nr+1):
            t = (i/nr-.5)*pi*.995
            s,w = sp(sin(t),a),sp(cos(t),a)
            rings.append([f(w*sp(cos(j*2*pi/n),b), w*sp(sin(j*2*pi/n),b),s) for j in range(n)])
        surface(key,rings)
    # Main body
    cy=1.065
    pillow("Canvas", lambda x,y,z:(.87*x,cy+.485*y,1.19+.65*z),.565,.565,22,32)

    def frame(ori):
        if ori==1: return lambda p:(p[0],cy+p[1],p[2])
        if ori==-1: return lambda p:(-p[0],cy-p[1],p[2])
        return lambda p:(-p[1],cy+p[0],p[2])
    def stitch(g,p,q,r=.00355):
        # Little four-sided thread dashes, grouped into one mesh
        a,b=V(p),V(q)
        t=(b-a).normalized()
        d=t.orthogonal().normalized()*r
        e=t.cross(d)
        surface('Thread',[[g(c+v) for v in (d,e,-d,-e)] for c in (a,b)])
    def buckle(g,x,y,z,hw=.108,hh=.115,r=.023):
        pts=[]
        for i,(sy,sz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for j in range(4):
                a=(i+j/3)*pi/2
                d=V((0,cos(a),sin(a)))
                c=V((x,y+sy*(hw-.031),z+sz*(hh-.031)))+d*.031
                pts.append([g(c+r*(cos(j*pi/4)*V((1,0,0))+sin(j*pi/4)*d)) for j in range(8)])
        surface("Brass",pts,True)
    def sweep(key, g, profile, width, depth, nrow=20, ncol=12):
        # Rounded leather strip swept along a bezier profile
        def at(t, u, h):
            x,z,dx,dz=profile(t)
            d=sqrt(dx*dx+dz*dz)
            return (x-h*dz/d, u, z+h*dx/d)
        # Sample nearly uniformly along the arch and reserve extra loops for its rounded ends.
        a=.38
        rings=[]
        for t in ([.0001,.004,.014] + [.036 + .928*i/nrow for i in range(nrow+1)] + [.986,.996,.9999]):
            w = (1-abs(2*t-1)**(2/a))**(a/2)
            rings.append([g(at(t, width*w*sp(cos(j*2*pi/ncol),.48),
                              depth*w*sp(sin(j*2*pi/ncol),.48))) for j in range(ncol)])
        surface(key,rings)
        return at
    def pocket(ori):
        g=frame(ori)
        back=ori==0
        rad=.485 if back else .87
        half=.62 if back else .303
        # Bellows and face
        pillow("Binding",lambda x,u,s:g((rad-.022+.13*x,half*u,.986+.28*s)),.46,.47,10,16)
        pillow("Canvas",lambda x,u,s:g((rad+.032+.108*x,half*.981*u,.974+.268*s)),.48,.46,12,20)
        # Soft draping cover that grows out of the main bag
        if back:
            def cover(t):
                return (rad-.092+.248*sin(t*1.64),1.59-.106*t-.211*t*t,.248*1.64*cos(t*1.64),-.106-.422*t)
        else:
            def cover(t):
                return (rad-.43+.581*sin(t*1.60),1.842-.579*(1-cos(t*1.57)),.581*1.60*cos(t*1.60),-.579*1.57*sin(t*1.57))
        flap=sweep("Lid",g,cover,half*1.035,.039,24,16)
        for sign in [-1,1]:
            for i in range(10):
                t=.115+.075*i
                stitch(g,flap(t,sign*half*.898,.034),flap(t+.052,sign*half*.898,.034),.0041)
        count=22 if back else 11
        for i in range(count):
            u=half*1.59*(i/count-.5)
            stitch(g,flap(.904,u,.033),flap(.904,u+half*1.04/count,.033),.0041)
        # Strap and brass frame
        for off in ([-.329,.329] if back else [0]):
            def strap(t):
                return rad+.16+.004*sin(t*pi),1.341-.508*t,.004*pi*cos(t*pi),-.508
            band=sweep('Binding',lambda p:g((p[0],p[1]+off,p[2])),strap,.074,.024,12,8)
            for sign in [-1,1]:
                for i in range(5):
                    t=.548+i*.076
                    stitch(g,band(t,off+sign*.050,.024),band(t+.051,off+sign*.050,.024))
            buckle(g,rad+.19,off,1.166,.103,.102,.022)
    for ori in [1,-1,0]:
        pocket(ori)

    # The short webbing carry handle
    def handle(t):
        return (-.303*cos(t*pi),1.794+.237*sin(t*pi),.303*pi*sin(t*pi),.237*pi*cos(t*pi))
    front=frame(1)
    loop=sweep("Lid",front,handle,.092,.033,22,12)
    for sgn in [1,-1]:
        for i in range(18):
            t=.090+i*.045
            stitch(front,loop(t,sgn*.067,.032),loop(t+.031,sgn*.067,.032),.0037)
    for key,(rgb,rough,metal) in recipes.items():
        linear=tuple(((int(rgb[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1.,)
        mat=bpy.data.materials.new('Satchel · '+key)
        mat.use_nodes=True
        node=mat.node_tree.nodes.get('Principled BSDF')
        node.inputs['Base Color'].default_value=linear
        node.inputs['Metallic'].default_value=metal
        node.inputs['Roughness'].default_value=rough
        mat.diffuse_color=linear
        verts,faces=geo[key]
        mesh=bpy.data.meshes.new('Satchel · '+key)
        mesh.from_pydata(verts,[],faces)
        mesh.update()
        mesh.materials.append(mat)
        ob=bpy.data.objects.new(mesh.name,mesh)
        bpy.context.collection.objects.link(ob)
        ob.parent=root
        for face in mesh.polygons: face.use_smooth=True
    return root
