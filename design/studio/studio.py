"""סטודיו להדמיות מוצר ב-Blender (Cycles).  שימוש:
   python studio.py <outdir> <name>[:detail|:mood] ...
התוצרים הם PNG שקופים עם צל; הרקע מורכב בסוף (ראו compose.py)."""
import bpy, sys, math, random
from mathutils import Vector, noise, Euler
from bpy_extras.object_utils import world_to_camera_view

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def link(o):
    bpy.context.scene.collection.objects.link(o); return o

# ---------- חומרים ----------
def mat(name, color=(.5,.5,.5,1), rough=.5, metal=0, coat=0, spec=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Specular IOR Level'].default_value = spec
    return m

def srgb(h):
    c = [int(h[i:i+2], 16)/255 for i in (0,2,4)]
    return tuple([(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c] + [1])

def nodes(m):
    nt = m.node_tree; return nt, nt.nodes, nt.links, nt.nodes['Principled BSDF']

def coords(nt, scale=(1,1,1), rand=True):
    """קואורדינטות אובייקט, עם היסט אקראי לכל עצם כדי שאין שני חרוזים זהים"""
    n, l = nt.nodes, nt.links
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale
    src = tc.outputs['Object']
    if rand:
        oi = n.new('ShaderNodeObjectInfo'); vm = n.new('ShaderNodeVectorMath'); vm.operation = 'SCALE'
        l.new(oi.outputs['Random'], vm.inputs[0]); vm.inputs['Scale'].default_value = 40
        add = n.new('ShaderNodeVectorMath'); l.new(src, add.inputs[0]); l.new(vm.outputs[0], add.inputs[1]); src = add.outputs[0]
    l.new(src, mp.inputs['Vector']); return mp.outputs['Vector']

def noise_tex(nt, vec, scale, detail=8, rough=.55, distort=0):
    t = nt.nodes.new('ShaderNodeTexNoise'); nt.links.new(vec, t.inputs['Vector'])
    t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail
    t.inputs['Roughness'].default_value = rough; t.inputs['Distortion'].default_value = distort
    return t.outputs['Fac']

def ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    e[0].position, e[0].color = stops[0]; e[1].position, e[1].color = stops[-1]
    for p, c in stops[1:-1]:
        x = e.new(p); x.color = c
    nt.links.new(fac, r.inputs['Fac']); return r.outputs['Color']

def bump(nt, height, strength, dist, bsdf):
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist
    nt.links.new(height, b.inputs['Height']); nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])

def m_lava():
    m = mat('lava', rough=.82, spec=.35); nt,n,l,b = nodes(m); v = coords(nt)
    l.new(ramp(nt, noise_tex(nt, v, 5, 10, .7), [(.3, srgb('201e1c')), (.52, srgb('403c38')), (.78, srgb('6e675f'))]), b.inputs['Base Color'])
    bump(nt, noise_tex(nt, v, 16, 6, .65), .6, .05, b); return m

def m_tiger():
    m = mat('tiger', rough=.16, coat=.6); nt,n,l,b = nodes(m); v = coords(nt, (1, 1, 5.5))
    f = noise_tex(nt, v, 1.1, 7, .62, .9)
    l.new(ramp(nt, f, [(.32, srgb('1c0f08')), (.43, srgb('4a2a10')), (.5, srgb('9c6a22')), (.55, srgb('d9a94e')), (.6, srgb('6e4216')), (.72, srgb('24140a'))]), b.inputs['Base Color'])
    l.new(ramp(nt, f, [(.45, (0,0,0,1)), (.55, (.7,.7,.7,1)), (.65, (0,0,0,1))]), b.inputs['Metallic'])
    return m

def m_wood(tone='light'):
    m = mat('wood', rough=.42, coat=.15); nt,n,l,b = nodes(m); v = coords(nt, (1, 1, .16))
    f = noise_tex(nt, v, 4.2, 6, .6, 1.4)
    cols = [(.34, srgb('8a5a34')), (.47, srgb('b98556')), (.56, srgb('cfa273')), (.68, srgb('a8744a'))]
    l.new(ramp(nt, f, cols), b.inputs['Base Color'])
    bump(nt, noise_tex(nt, coords(nt, (6,6,1)), 6, 4), .25, .02, b); return m

def m_onyx():
    m = mat('onyx', srgb('0d0d0e'), rough=.36, spec=.5, coat=.1); nt,n,l,b = nodes(m)
    bump(nt, noise_tex(nt, coords(nt), 40, 3), .08, .01, b); return m

def m_leather(hexa='7a4526', dark='4a2816'):
    m = mat('leather', rough=.48, spec=.4); nt,n,l,b = nodes(m); v = coords(nt, rand=False)
    l.new(ramp(nt, noise_tex(nt, v, 3.5, 8, .65), [(.35, srgb(dark)), (.65, srgb(hexa))]), b.inputs['Base Color'])
    bump(nt, noise_tex(nt, v, 26, 4), .5, .03, b); return m

def m_cord(hexa, rough=.55):
    m = mat('cord', srgb(hexa), rough=rough, spec=.35); nt,n,l,b = nodes(m); v = coords(nt, rand=False)
    bump(nt, noise_tex(nt, v, 30, 3), .5, .025, b); return m

def m_steel(rough=.3):
    m = mat('steel', srgb('c9c6c1'), rough=rough, metal=1); nt,n,l,b = nodes(m); v = coords(nt, (1,1,30), rand=False)
    bump(nt, noise_tex(nt, v, 3, 2), .12, .01, b); return m

def m_stone():
    m = mat('stone', rough=.55, spec=.45); nt,n,l,b = nodes(m); v = coords(nt, rand=False)
    l.new(ramp(nt, noise_tex(nt, v, 1.6, 12, .72), [(.36, srgb('5d5a54')), (.5, srgb('8b877e')), (.66, srgb('b3aea2'))]), b.inputs['Base Color'])
    bump(nt, noise_tex(nt, v, 9, 8, .7), .35, .04, b); return m

def m_slate():  # אבן חול חמה לצילומי אווירה
    m = mat('slate', rough=.7, spec=.3); nt,n,l,b = nodes(m); v = coords(nt, rand=False)
    l.new(ramp(nt, noise_tex(nt, v, .35, 10, .65, .3), [(.35, srgb('9c8466')), (.65, srgb('c4ac8b'))]), b.inputs['Base Color'])
    bump(nt, noise_tex(nt, v, 1.4, 12, .7), .8, .22, b); return m

# ---------- גאומטריה ----------
def sphere(r, loc, material, pores=0, seg=5):
    import bmesh
    me = bpy.data.meshes.new('b'); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=seg, radius=r)
    if pores:
        off = Vector((random.random()*50, random.random()*50, random.random()*50))
        for v in bm.verts:
            p = v.co/r; d = v.co.normalized()
            cell = noise.voronoi(p*3.6+off)[0][0]
            pit = max(0, .34-cell)/.34
            v.co += d*r*(-.2*pit + .035*noise.noise(p*2.2+off) + .018*noise.noise(p*9+off))
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(material); o = bpy.data.objects.new('b', me); o.location = loc
    return link(o)

def curve(points, bevel, material, closed=False, res=4, taper_ends=False):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = bevel; cu.bevel_resolution = res; cu.use_fill_caps = True
    s = cu.splines.new('POLY'); s.points.add(len(points)-1)
    for i, p in enumerate(points): s.points[i].co = (p[0], p[1], p[2], 1)
    s.use_cyclic_u = closed; s.use_smooth = True
    cu.materials.append(material); return link(bpy.data.objects.new('c', cu))

def bead_ring(n, br, material, pores=0, seed=1):
    random.seed(seed)
    R = br*n*1.008/math.pi  # חרוזים נוגעים זה בזה
    for i in range(n):
        a = i/n*math.tau; s = 1 + random.uniform(-.018, .018)
        o = sphere(br*s, (R*math.cos(a), R*math.sin(a), br), material, pores)
        o.rotation_euler = Euler((random.random()*6, random.random()*6, random.random()*6))
    return R

def braid(R, material, rad=.17, off=.27, turns=17, gap=.3):
    """קליעת שלושה גדילים אמיתית: כל גדיל נע בצורת שמונה שטוחה"""
    for k in range(3):
        pts = []; N = 1400
        for i in range(N+1):
            t = i/N; a = gap/2 + t*(math.tau-gap); th = t*turns*math.tau + k*math.tau/3
            r = R + off*math.sin(th); z = off*.6*math.sin(2*th) + rad + off*.6
            pts.append((r*math.cos(a), r*math.sin(a), z))
        curve(pts, rad, material)

def twist(R, material, strands=3, rad=.11, off=.11, turns=60, gap=0.0):
    for k in range(strands):
        pts = []
        for i in range(1201):
            t = i/1200; a = gap/2 + t*(math.tau-gap); th = t*turns*math.tau + k/strands*math.tau
            r = R + off*math.cos(th)
            pts.append((r*math.cos(a), r*math.sin(a), off*math.sin(th)+off+rad))
        curve(pts, rad, material)

def cylinder(r, h, loc, rot, material, bevel=.05):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.object
    md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 4
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(material); return o

def necklace_path(W=2.75, H=3.5, z=.12, n=400):
    """צורת טיפה: צוואר צר למעלה, תחתית עגולה"""
    pts = []
    for i in range(n):
        t = i/n*math.tau
        x = W*math.sin(t)*(1 - .12*max(0, math.cos(t)))
        y = -H*math.cos(t)
        pts.append((x, y, z))
    return pts

def on_path(pts, idx):
    return Vector(pts[idx % len(pts)])

def beads_on_necklace(pts, specs, seed=3):
    """מניח חרוזים סביב התחתית (אינדקס 0), צמודים זה לזה"""
    random.seed(seed)
    seglen = (Vector(pts[1])-Vector(pts[0])).length
    total = sum(2*r for r,_,_ in specs)
    s = -total/2
    for r, m, pores in specs:
        s += r; idx = round(s/seglen); p = on_path(pts, idx); p.z = r
        o = sphere(r, p, m, pores); o.rotation_euler = Euler((random.random()*6, random.random()*6, random.random()*6))
        s += r

# ---------- מוצרים ----------
def build(name):
    if name == 'lava-bracelet': bead_ring(22, .38, m_lava(), pores=1, seed=5)
    elif name == 'tigereye-bracelet': bead_ring(22, .38, m_tiger(), seed=8)
    elif name == 'wood-bracelet': bead_ring(22, .38, m_wood(), seed=2)
    elif name == 'onyx-bracelet': bead_ring(22, .38, m_onyx(), seed=4)
    elif name == 'braided-leather':
        random.seed(1); R = 2.6; braid(R, m_leather())
        cylinder(.44, 1.0, (R*.999, 0, .32), (math.pi/2, 0, 0), m_steel(.3), .1)
        for yy in (-.34, .34): cylinder(.455, .06, (R*.999, yy, .32), (math.pi/2, 0, 0), m_steel(.18), .02)
    elif name == 'waxed-rope':
        R = 2.7; c = m_cord('a98a5c', .55); twist(R, c, strands=2, rad=.13, off=.12, turns=44, gap=.16)
        x, y = R*math.cos(0), 0
        for k in range(7):  # ליפוף הקשר המחליק
            yy = -.45 + k*.15
            curve([(R+.3*math.cos(a), yy + .03*math.sin(a), .22+.26*math.sin(a)) for a in [i/40*math.tau for i in range(40)]], .075, c, closed=True)
        for s in (-1, 1):  # שני קצוות
            a = s*.08
            start = Vector((R*math.cos(a), R*math.sin(a), .22))
            pts = [start + Vector((.0 + t*1.5 + .1*math.sin(t*4), s*(.1 - t*.55*1.0) - s*.0, -t*.1)) for t in [i/30 for i in range(31)]]
            curve([tuple(p) for p in pts], .1, c); sphere(.17, pts[-1], c)
    elif name in ('lava-cord-necklace', 'wood-leather-necklace', 'river-stone-pendant'):
        pts = necklace_path()
        if name == 'lava-cord-necklace':
            curve(pts, .085, m_cord('191817'), closed=True)
            lava = m_lava(); beads_on_necklace(pts, [(.62, lava, 1)]*3)
        elif name == 'wood-leather-necklace':
            curve(pts, .08, m_cord('5a3420', .45), closed=True)
            w = m_wood(); beads_on_necklace(pts, [(.48, w, 0), (.55, w, 0), (.6, m_lava(), 1), (.55, w, 0), (.48, w, 0)])
        else:
            curve(pts, .075, m_cord('3f2a1c', .5), closed=True)
            st = sphere(1, (0, -5.05, .42), m_stone(), seg=6); st.scale = (1.12, 1.42, .42)
            for v in st.data.vertices:
                v.co *= 1 + .07*noise.noise(v.co*1.7 + Vector((3,1,7)))
            curve([(.27*math.cos(a), -3.58 + .34*math.sin(a), .2 + .05*math.cos(a)) for a in [i/48*math.tau for i in range(48)]], .065, m_steel(.25), closed=True)
    elif name == 'steel-ring':
        import bmesh
        prof = [(1.5,-.45),(1.56,-.52),(1.72,-.52),(1.8,-.42),(1.82,0),(1.8,.42),(1.72,.52),(1.56,.52),(1.5,.45)]
        N = 256; verts = []; faces = []
        for i in range(N):
            a = i/N*math.tau
            for r, z in prof: verts.append((r*math.cos(a), r*math.sin(a), z+.52))
        P = len(prof)
        for i in range(N):
            for j in range(P):
                faces.append((i*P+j, ((i+1)%N)*P+j, ((i+1)%N)*P+(j+1)%P, i*P+(j+1)%P))
        me = bpy.data.meshes.new('r'); me.from_pydata(verts, [], faces)
        for p in me.polygons: p.use_smooth = True
        me.materials.append(m_steel(.27)); o = link(bpy.data.objects.new('r', me))
        md = o.modifiers.new('es', 'EDGE_SPLIT'); md.split_angle = math.radians(50)
    elif name == 'coconut-necklace': coconut_necklace()
    elif name == 'tube-bracelet': tube_bracelet()
    else: raise SystemExit('unknown ' + name)

def disc(r, h, loc, tangent, material, bevel=.02):
    o = cylinder(r, h, loc, (0,0,0), material, bevel)
    o.rotation_euler = Vector(tangent).to_track_quat('Z','Y').to_euler()
    return o

def coconut_necklace():
    """דיסקיות קוקוס צמודות, עם קבוצות של לבן-שחור-לבן"""
    random.seed(11)
    woods = [mat('coco%d' % i, srgb(h), rough=.42, coat=.15) for i, h in enumerate(('3b2112','5c3418','7a4a24','94602f'))]
    black, white = mat('black', srgb('141210'), rough=.35), mat('shell', srgb('e9e4d8'), rough=.3, coat=.3)
    pts = [Vector(p) for p in necklace_path(n=4000)]
    curve([tuple(p) for p in pts], .05, m_cord('2a1c12'), closed=True)
    h, r, s, i, nxt = .115, .2, 0.0, 0, 0.0
    total = sum((pts[(k+1) % len(pts)]-pts[k]).length for k in range(len(pts)))
    count = int(total/(h*1.04))
    step = total/count
    for k in range(len(pts)):
        a, b = pts[k], pts[(k+1) % len(pts)]; d = (b-a).length
        while nxt < s + d and i < count:
            p = a.lerp(b, (nxt-s)/d); p.z = r
            phase = i % 14
            m = white if phase in (0, 3) else black if phase in (1, 2) else random.choice(woods)
            disc(r*random.uniform(.96, 1.04), h, p, b-a, m); i += 1; nxt += step
        s += d

def tube_bracelet():
    """גלילים שחורים מט, כדורים כהים ביניהם וטבעת מרכזית אחת בגוון נחושת"""
    n, length, br = 17, .62, .17
    unit = length + 2*br; R = n*unit/math.tau
    matte = mat('matte', srgb('1a1a1b'), rough=.55, spec=.4); gun = mat('gun', srgb('55565a'), rough=.22, metal=1)
    copper = mat('copper', srgb('c08466'), rough=.28, metal=1)
    at = lambda a: Vector((R*math.cos(a), R*math.sin(a), .27))
    tan = lambda a: (-math.sin(a), math.cos(a), 0)
    for i in range(n):
        a = -math.pi/2 + i*math.tau/n
        if i == 0:
            for off, w, m in ((-.2, .18, copper), (0, .16, matte), (.2, .18, copper)):
                aa = a + off/R; disc(.29 if m is copper else .25, w, at(aa), tan(aa), m, .03)
        else: disc(.27, length, at(a), tan(a), matte, .05)
        b = a + math.pi/n; sphere(br, at(b), gun)

# ---------- תאורה, מצלמה, רינדור ----------
def area(loc, energy, size, color=(1,1,1), target=(0,0,0)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = energy; l.size = size; l.color = color
    o = link(bpy.data.objects.new('a', l)); o.location = loc
    o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o

def all_points():
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in bpy.context.scene.collection.objects:
        if o.type in ('MESH','CURVE') and o.name != 'floor':
            e = o.evaluated_get(dg)
            pts += [e.matrix_world @ Vector(c) for c in e.bound_box]
    return pts

def frame(cam, direction, margin, pts, focus=None, zoom=1.0):
    d = Vector(direction).normalized()
    c = sum(pts, Vector())/len(pts) if focus is None else Vector(focus)
    dist = 20
    for _ in range(14):
        cam.location = c + d*dist
        cam.rotation_euler = (-d).to_track_quat('-Z','Y').to_euler()
        bpy.context.view_layer.update()
        uv = [world_to_camera_view(bpy.context.scene, cam, p) for p in pts]
        xs = [u.x for u in uv]; ys = [u.y for u in uv]
        if focus is None:
            cx = (min(xs)+max(xs))/2; cy = (min(ys)+max(ys))/2
            right = cam.matrix_world.to_3x3() @ Vector((1,0,0)); up = cam.matrix_world.to_3x3() @ Vector((0,1,0))
            vw = dist*cam.data.sensor_width/cam.data.lens
            r = bpy.context.scene.render
            w = vw*min(1, r.resolution_x/r.resolution_y); h = vw*min(1, r.resolution_y/r.resolution_x)
            c += right*(cx-.5)*w + up*(cy-.5)*h
        ext = max(max(xs)-min(xs), max(ys)-min(ys))
        dist *= ext/(1-2*margin)
    cam.location = c + d*dist*zoom
    return dist*zoom, c

def render(out, spec):
    name, _, mode = spec.partition(':'); mode = mode or 'main'
    reset(); sc = bpy.context.scene
    build(name)
    neck = 'necklace' in name or 'pendant' in name
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = 90; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .02
    sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = (1000, 1250)
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); sc.camera = cam
    cam.data.lens = 90; cam.data.sensor_width = 36
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0,0,-.02)); fl = bpy.context.object; fl.name = 'floor'
    if mode == 'mood':
        fl.data.materials.append(m_slate())
        bg.inputs['Color'].default_value = (.6,.55,.5,1); bg.inputs['Strength'].default_value = .3
        area((-11, 5, 7), 2300, 3.0, (1,.86,.68)); area((9, -3, 6), 420, 8, (.82,.88,1))
        sc.view_settings.exposure = .15
    else:
        fl.is_shadow_catcher = True; sc.render.film_transparent = True
        bg.inputs['Color'].default_value = (.92,.91,.89,1); bg.inputs['Strength'].default_value = .62
        area((-7, 4, 11), 1100, 6, (1,.96,.9)); area((9, -2, 6), 330, 9, (.92,.95,1)); area((1, 9, 4), 260, 3)
    pts = all_points()
    if mode == 'detail':
        # תקריב: מתמקדים בחלק התחתון של התכשיט, עם עומק שדה רדוד
        if neck:
            y = min(p.y for p in pts); f = (0, y + (1.6 if 'pendant' in name else .9), .4); pz = .34
        elif name == 'steel-ring': f = (.1, -1.6, .7); pz = .62
        elif name in ('braided-leather','waxed-rope'): f = (2.5, -.5, .35); pz = .42
        else: f = (0, -max(abs(p.y) for p in pts)+.75, .4); pz = .44
        dist, c = frame(cam, (.22, -.8, .62), .06, pts, zoom=1)
        cam.location = Vector(f) + Vector((.22,-.8,.62)).normalized()*dist*pz
        cam.rotation_euler = (Vector(f)-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (Vector(f)-cam.location).length; cam.data.dof.aperture_fstop = .22
    else:
        if neck: direction = (0, -.42, 1); margin = .09
        elif name == 'steel-ring': direction = (.25, -.8, .72); margin = .2
        else: direction = (0, -.72, .7); margin = .085
        frame(cam, direction, margin, pts)
    sc.render.filepath = f'{out}/{name}{"" if mode=="main" else "-"+mode}.png'
    bpy.ops.render.render(write_still=True)
    print('RENDERED', spec, flush=True)

if __name__ == '__main__':
    args = sys.argv[1:]
    for s in args[1:]: render(args[0], s)
