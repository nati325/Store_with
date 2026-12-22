import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const q = new URLSearchParams(location.search);
const which = q.get('p') || 'mug';
const W = +(q.get('w') || 1200), H = +(q.get('h') || 1200);
const BG = q.get('bg') || '#f4f4f4';

const ALPHA = q.get('alpha') === '1';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: ALPHA });
if (ALPHA) renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
if (!ALPHA) scene.background = new THREE.Color(BG);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.16 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const key = new THREE.DirectionalLight(0xffffff, 1.5);
key.position.set(-5, 10, 7); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 14; key.shadow.blurSamples = 25; key.shadow.bias = -0.0004;
Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 40 });
scene.add(key);
scene.add(new THREE.HemisphereLight(0xffffff, 0xeeeeee, 0.35));

const GOLD = '#c69a45', INK = '#141414';
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function drawLogo(g, w, h, fg = INK, accent = GOLD) {
  const cx = w / 2, cy = h * 0.36, r = h * 0.2;
  g.lineWidth = h * 0.03; g.strokeStyle = fg; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  g.fillStyle = accent; g.beginPath(); g.moveTo(cx, cy - r * 0.55); g.lineTo(cx + r * 0.55, cy); g.lineTo(cx, cy + r * 0.55); g.lineTo(cx - r * 0.55, cy); g.closePath(); g.fill();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(h * 0.17)}px "DejaVu Sans", sans-serif`;
  g.fillText('YOUR LOGO', cx, h * 0.78);
}
const logoTex = (fg, accent) => canvasTex(1024, 512, (g, w, h) => drawLogo(g, w, h, fg, accent));
const shadow = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = !(o.material && o.material.transparent) && !o.userData.noShadow; o.receiveShadow = true; } }); return m; };

function mug() {
  const grp = new THREE.Group(); const R = 1, Hh = 2.1, t = 0.07;
  const pts = [new THREE.Vector2(0, 0.12), new THREE.Vector2(R - t, 0.12), new THREE.Vector2(R - t, Hh - 0.02)];
  for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI; pts.push(new THREE.Vector2(R - t / 2 + Math.cos(a) * t / 2, Hh + Math.sin(a) * t / 2)); }
  pts.push(new THREE.Vector2(R, 0.1), new THREE.Vector2(R - 0.05, 0), new THREE.Vector2(0, 0));
  const ceramic = new THREE.MeshPhysicalMaterial({ color: '#fbfaf8', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide });
  grp.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 160), ceramic));
  const arc = Math.PI * 1.22;
  const hg = new THREE.TorusGeometry(0.56, 0.12, 32, 80, arc); hg.rotateZ(-arc / 2); hg.scale(0.85, 1.12, 1);
  const handle = new THREE.Mesh(hg, ceramic); handle.position.set(R + 0.1, Hh * 0.53, 0); grp.add(handle);
  const decal = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.003, R + 0.003, 0.95, 96, 1, true, -0.78, 1.56),
    new THREE.MeshPhysicalMaterial({ map: logoTex(), transparent: true, roughness: 0.2, clearcoat: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  decal.position.y = Hh * 0.5; grp.add(decal);
  return shadow(grp);
}

function weave() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ece3d1'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(120,100,70,${0.05 + Math.random() * 0.06})`; g.fillRect(0, y, w, 2); }
    for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.06})`; g.fillRect(x, 0, 2, h); }
  });
}
function flatStrap(curve, width, mat, normalUp = new THREE.Vector3(0, 0, 1), segs = 160) {
  // רצועה שטוחה לאורך עקומה: שני קודקודים לכל נקודה, ברוחב קבוע, עם UV לאורך הרצועה
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const side = new THREE.Vector3().crossVectors(tan, normalUp).normalize().multiplyScalar(width / 2);
    pos.push(p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z);
    uv.push(t, 0, t, 1);
    if (i < segs) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = mat.clone(); m.side = THREE.DoubleSide; return new THREE.Mesh(g, m);
}
function tote() {
  const grp = new THREE.Group(); const w = 2.5, h = 2.7, d = 0.07;
  const bulge = (x, y) => 0.24 * Math.max(0, 1 - (x / (w / 2)) ** 2) * Math.max(0, 1 - (y / (h / 2)) ** 4);
  const geo = new RoundedBoxGeometry(w, h, d, 14, 0.03); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const wr = (0.05 * Math.sin(x * 3.1 + y * 1.7) * Math.sin(y * 2.6 + 0.6) + 0.025 * Math.sin(x * 7.5 - y * 4.2)) * Math.max(0, 1 - (x / (w / 2)) ** 6); // קמטים של בד
    pos.setX(i, x * (1 + 0.035 * (-y / h)));
    pos.setZ(i, z + Math.sign(z) * (bulge(x, y) + wr));
  }
  geo.computeVertexNormals();
  const tex = weave(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2.2, 2.2);
  const fabric = new THREE.MeshStandardMaterial({ color: '#e9dfc9', map: tex, bumpMap: tex, bumpScale: 0.06, roughness: 1 });
  const body = new THREE.Mesh(geo, fabric); body.position.y = h / 2; grp.add(body);
  const hemMat = new THREE.MeshStandardMaterial({ color: '#d9cdb3', map: tex, roughness: 1 });
  for (const zs of [1, -1]) { const hem = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, 0.16), hemMat); hem.position.set(0, h - 0.1, zs * (d / 2 + 0.004)); if (zs < 0) hem.rotation.y = Math.PI; grp.add(hem); }
  for (const zs of [1, -1]) {
    const z0 = zs * (d / 2 + 0.02);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.55, h - 0.35, z0 + zs * 0.12), new THREE.Vector3(-0.56, h + 0.6, z0), new THREE.Vector3(-0.3, h + 1.15, z0 * 0.4), new THREE.Vector3(0.3, h + 1.15, z0 * 0.4), new THREE.Vector3(0.56, h + 0.6, z0), new THREE.Vector3(0.55, h - 0.35, z0 + zs * 0.12)]);
    const st = flatStrap(c, 0.2, fabric, new THREE.Vector3(0, 0, 1)); st.userData.noShadow = true; grp.add(st);
  }
  const pg = new THREE.PlaneGeometry(1.45, 0.72, 48, 24); const pp = pg.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i), yl = pp.getY(i), y = yl + 0.0;
    const wr = (0.05 * Math.sin(x * 3.1 + y * 1.7) * Math.sin(y * 2.6 + 0.6) + 0.025 * Math.sin(x * 7.5 - y * 4.2)) * Math.max(0, 1 - (x / (w / 2)) ** 6);
    pp.setX(i, x * (1 + 0.035 * (-y / h))); pp.setZ(i, d / 2 + bulge(x, y) + wr + 0.008);
  }
  pg.computeVertexNormals();
  const print = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: logoTex(), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  print.position.y = h / 2; grp.add(print);
  return shadow(grp);
}

function giftbox() {
  const grp = new THREE.Group();
  const black = new THREE.MeshPhysicalMaterial({ color: '#1b1b1b', roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d1a552', metalness: 1, roughness: 0.3 });
  const satin = new THREE.MeshPhysicalMaterial({ color: '#b98e4c', roughness: 0.42, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color('#f3d9a4'), metalness: 0.25 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.5, 2.4, 4, 0.025), black); body.position.y = 0.75; grp.add(body);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.52, 0.42, 2.52, 4, 0.025), black); lid.position.y = 1.62; grp.add(lid);
  const bands = [[0.3, 1.5, 2.43, 0.75], [0.3, 0.44, 2.555, 1.62]];
  for (const [bw, bh, bd, by] of bands) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), satin); a.position.y = by; grp.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(bd, bh, bw), satin); b.position.y = by; grp.add(b);
  }
  for (const s of [1, -1]) {
    const lg = new THREE.TorusGeometry(0.34, 0.1, 20, 64); lg.scale(1, 0.62, 0.3);
    const loop = new THREE.Mesh(lg, satin); loop.position.set(s * 0.3, 1.95, 0); loop.rotation.set(-0.35, s * 0.55, s * 0.45); grp.add(loop);
  }
  const knot = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.2, 0.3, 3, 0.06), satin); knot.position.y = 1.9; grp.add(knot);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.48), new THREE.MeshStandardMaterial({ map: logoTex('#d1a552', '#d1a552'), transparent: true, metalness: 0.8, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  tag.position.set(0.72, 0.62, 1.2025); grp.add(tag);
  return shadow(grp);
}

function lanyard() {
  const grp = new THREE.Group();
  const cardTex = canvasTex(600, 840, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.fillRect(0, 0, w, h * 0.34);
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.roundRect(w / 2 - 70, 34, 140, 26, 13); g.fill();
    g.save(); g.translate(0, h * 0.07); drawLogo(g, w, h * 0.27, '#ffffff', GOLD); g.restore();
    g.fillStyle = '#ececec'; g.beginPath(); g.arc(w / 2, h * 0.52, 74, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d4d4d4'; g.fillRect(w * 0.22, h * 0.67, w * 0.56, 24); g.fillStyle = '#e6e6e6'; g.fillRect(w * 0.3, h * 0.73, w * 0.4, 16);
    g.fillStyle = GOLD; g.fillRect(0, h - 36, w, 36);
  });
  const white = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.45 });
  const face = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.75 });
  const card = new THREE.Mesh(new RoundedBoxGeometry(1.5, 2.1, 0.035, 4, 0.08), [white, white, white, white, face, white]);
  card.rotation.x = -Math.PI / 2; card.rotation.z = 0.08; card.position.set(0, 0.02, 1.25); grp.add(card);
  const strapTex = canvasTex(2048, 96, (g, w, h) => {
    g.fillStyle = INK; g.fillRect(0, 0, w, h); g.fillStyle = GOLD; g.font = `700 44px "DejaVu Sans", sans-serif`; g.textBaseline = 'middle';
    for (let x = 30; x < w; x += 340) g.fillText('YOUR LOGO', x, h / 2 + 2);
  });
  strapTex.wrapS = THREE.RepeatWrapping; strapTex.repeat.set(4, 1);
  const top = new THREE.Vector3(0, 0.04, 0.05);
  const loop = new THREE.CatmullRomCurve3([
    top, new THREE.Vector3(-0.85, 0.04, -0.6), new THREE.Vector3(-1.35, 0.04, -1.9), new THREE.Vector3(-0.9, 0.04, -3.0),
    new THREE.Vector3(0, 0.04, -3.35), new THREE.Vector3(0.9, 0.04, -3.0), new THREE.Vector3(1.35, 0.04, -1.9), new THREE.Vector3(0.85, 0.04, -0.6),
    new THREE.Vector3(0.0, 0.04, 0.05)], false, 'centripetal');
  grp.add(flatStrap(loop, 0.3, new THREE.MeshStandardMaterial({ map: strapTex, roughness: 0.55 }), new THREE.Vector3(0, 1, 0), 260));
  const metal = new THREE.MeshStandardMaterial({ color: '#d8d8d8', metalness: 1, roughness: 0.2 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 16, 40), metal); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.06, 0.08); grp.add(ring);
  const hook = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.06, 0.32, 3, 0.02), metal); hook.position.set(0, 0.06, 0.3); grp.add(hook);
  return shadow(grp);
}

const cam = new THREE.PerspectiveCamera(28, W / H, 0.1, 200);
const look = new THREE.Vector3();
const builders = { mug, tote, giftbox, lanyard };
if (which === 'hero') {
  const g = new THREE.Group();
  const a1 = tote(); a1.position.set(-1.75, 0, -1.1); a1.rotation.y = 0.32; g.add(a1);
  const b1 = giftbox(); b1.position.set(1.15, 0, -0.75); b1.rotation.y = -0.62; g.add(b1);
  const c1 = mug(); c1.position.set(-0.35, 0, 1.25); c1.rotation.y = 0.15; c1.scale.setScalar(0.86); g.add(c1);
  scene.add(g);
  const sph = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere());
  cam.fov = 24; look.copy(sph.center); look.y -= 0.25;
  const dir = new THREE.Vector3(0.38, 0.52, 1).normalize();
  const fit = sph.radius / Math.sin(THREE.MathUtils.degToRad(Math.min(cam.fov, cam.fov * W / H) / 2)) * 0.9;
  cam.position.copy(look.clone().add(dir.multiplyScalar(fit)));
} else {
  const obj = builders[which](); scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj); const size = box.getSize(new THREE.Vector3()); const center = box.getCenter(new THREE.Vector3());
  if (which === 'lanyard') { cam.position.set(center.x, 10, center.z + 2.2); look.copy(center); cam.fov = 30; }
  else { const r = Math.max(size.x, size.y, size.z); cam.position.set(center.x + r * 0.9, center.y + r * 1.05, center.z + r * 3.1); look.copy(center); look.y -= size.y * 0.04; }
}
cam.updateProjectionMatrix(); cam.lookAt(look);
// לוודא שהחפץ ממלא את המסגרת יפה בתמונות מוצר בודדות
if (which !== 'hero') {
  const obj = scene.children[scene.children.length - 1];
  const box = new THREE.Box3().setFromObject(obj); const s = box.getBoundingSphere(new THREE.Sphere());
  const dist = s.radius / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 1.02;
  const dir = cam.position.clone().sub(look).normalize(); cam.position.copy(look.clone().add(dir.multiplyScalar(dist))); cam.lookAt(look);
  // החזית של המוצר (הלוגו) פונה למצלמה
  if (which !== 'lanyard') obj.rotation.y = Math.atan2(dir.x, dir.z) + ({ mug: -0.15, tote: -0.12, giftbox: -0.55 }[which] || 0);
}
renderer.render(scene, cam);
window.__done = true;
