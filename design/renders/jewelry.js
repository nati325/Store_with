import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const q = new URLSearchParams(location.search);
const which = q.get('p') || 'lava-bracelet';
const W = +(q.get('w') || 1200), H = +(q.get('h') || 1200);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const noise = (base, dots, n, size) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = .35 + rnd() * .65; const r = rnd() * size; g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, 7); g.fill(); } g.globalAlpha = 1; });

// ---- surfaces ----
const BG = { stone: '#e3d8bb', linen: '#d9cfbd', slate: '#1c1f1a' };
function floor(kind) {
  let mat;
  if (kind === 'linen') {
    const t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c9bca4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(90,75,50,${.05 + rnd() * .07})`; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(255,250,240,${.05 + rnd() * .07})`; g.fillRect(x, 0, 1, h); } }, 6);
    mat = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .4, roughness: 1 });
  } else if (kind === 'slate') {
    const t = noise('#1d1f1b', ['#161815', '#262923', '#1a1c18'], 40000, 1.1); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
    mat = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .4, roughness: .82 });
  } else if (kind === 'wood') {
    const t = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#4a3220'; g.fillRect(0, 0, w, h); for (let i = 0; i < 320; i++) { g.strokeStyle = `rgba(${rnd() < .5 ? '28,18,10' : '110,80,50'},${.12 + rnd() * .25})`; g.lineWidth = .5 + rnd() * 3; g.beginPath(); const y0 = rnd() * h; g.moveTo(0, y0); for (let x = 0; x <= w; x += 24) g.lineTo(x, y0 + Math.sin(x * .006 + i) * 10 + Math.sin(x * .03) * 2); g.stroke(); } });
    mat = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .5, roughness: .75 });
  } else mat = new THREE.MeshStandardMaterial({ color: BG.stone, roughness: 1 });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mat); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; return f;
}

// ---- materials ----
const MAT = {
  lava: () => { const t = noise('#4a4642', ['#191817', '#77716a', '#0c0b0a', '#2b2927'], 16000, 2.6); return new THREE.MeshStandardMaterial({ color: '#8a847b', map: t, bumpMap: t, bumpScale: 3.2, roughness: .95 }); },
  tiger: () => { const t = canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 4) { const v = Math.pow(Math.sin(x * .09 + Math.sin(y * .02) * .9 + Math.sin(x * .017) * 2.2) * .5 + .5, 1.3); const n = rnd() * .06; const c = [Math.round(62 + (v + n) * 96), Math.round(36 + (v + n) * 62), Math.round(14 + (v + n) * 16)]; g.fillStyle = `rgb(${c})`; g.fillRect(x, y, 4, 2); } }); return new THREE.MeshPhysicalMaterial({ map: t, roughness: .28, clearcoat: .3, clearcoatRoughness: .3 }); },
  wood: () => { const t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8d633f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${rnd() < .5 ? '60,38,20' : '170,128,86'},${.25 + rnd() * .35})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); const y0 = rnd() * h; g.moveTo(0, y0); for (let x = 0; x <= w; x += 32) g.lineTo(x, y0 + Math.sin(x * .02 + i) * 6); g.stroke(); } }); return new THREE.MeshStandardMaterial({ map: t, roughness: .65 }); },
  onyx: () => new THREE.MeshPhysicalMaterial({ color: '#0d0d0d', roughness: .38, clearcoat: .6, clearcoatRoughness: .25 }),
  cordBlack: () => new THREE.MeshStandardMaterial({ color: '#1d1b19', roughness: .45 }),
  leather: (c = '#6a4126') => { const t = noise(c, ['#4a2c18', '#7e5236'], 4000, 1.4); return new THREE.MeshStandardMaterial({ color: '#ffffff', map: t, bumpMap: t, bumpScale: .6, roughness: .62 }); },
  rope: () => { const t = noise('#8f7652', ['#6f5a3c', '#a88d64'], 5000, 1.2); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .8, roughness: .85 }); },
  steel: () => { const t = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#9a9a98'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 255 : 40},${rnd() < .5 ? 255 : 40},${rnd() < .5 ? 255 : 40},.08)`; g.fillRect(rnd() * w, 0, 1 + rnd() * 2, h); } }); return new THREE.MeshPhysicalMaterial({ color: '#a9a8a4', metalness: 1, roughness: .45, bumpMap: t, bumpScale: .3 }); },
  stone: () => { const t = noise('#7d7a72', ['#5f5c55', '#9b978d', '#6d695f'], 7000, 2.2); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .5, roughness: .7 }); },
};
const shadowAll = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// ---- jewelry builders (units: 1 = ~1 cm) ----
function beadBracelet(matFn, { n = 22, r = .4, R = 2.9 } = {}) {
  const g = new THREE.Group(); const geo = new THREE.SphereGeometry(r, 48, 32);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const m = new THREE.Mesh(geo, matFn()); m.position.set(Math.cos(a) * R, r, Math.sin(a) * R); m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); g.add(m); }
  return shadowAll(g);
}
function tube(points, radius, mat, closed = false, flat = 1) {
  const c = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  const geo = new THREE.TubeGeometry(c, 400, radius, 12, closed); if (flat !== 1) geo.scale(1, flat, 1);
  return new THREE.Mesh(geo, mat);
}
function braided(mat, R = 2.9) {
  const g = new THREE.Group(); const N = 3, turns = 26, A = .16, B = .07;
  for (let s = 0; s < N; s++) {
    const pts = []; const ph = s / N * Math.PI * 2;
    for (let i = 0; i <= 600; i++) { const t = i / 600 * Math.PI * 2 * .94 + .19; const u = turns * t + ph; const rr = R + A * Math.cos(u); pts.push(new THREE.Vector3(Math.cos(t) * rr, .22 + B * Math.sin(2 * u), Math.sin(t) * rr)); }
    g.add(tube(pts, .12, mat));
  }
  const clasp = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, 1.1, 32), MAT.steel()); clasp.rotation.z = Math.PI / 2; clasp.rotation.y = -Math.PI / 2 + .19 * 0; const a0 = 0.0; clasp.position.set(Math.cos(a0) * R, .27, Math.sin(a0) * R); clasp.rotation.set(0, -a0, Math.PI / 2); clasp.rotation.x = Math.PI / 2; g.add(clasp);
  return shadowAll(g);
}
function ropeBracelet(R = 2.9) {
  const g = new THREE.Group(); const mat = MAT.rope();
  for (let s = 0; s < 2; s++) { const pts = []; for (let i = 0; i <= 600; i++) { const t = i / 600 * Math.PI * 2; const u = 40 * t + s * Math.PI; pts.push(new THREE.Vector3(Math.cos(t) * (R + .07 * Math.cos(u)), .14 + .07 * Math.sin(u), Math.sin(t) * (R + .07 * Math.cos(u)))); } g.add(tube(pts, .085, mat, false)); }
  const knot = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .9, 24), mat); knot.rotation.x = Math.PI / 2; knot.position.set(R, .24, 0); g.add(knot);
  for (const d of [-1, 1]) { const tail = tube([new THREE.Vector3(R + .1, .12, d * .3), new THREE.Vector3(R + .7, .1, d * 1.0), new THREE.Vector3(R + 1.0, .1, d * 1.5)], .085, mat); g.add(tail); }
  return shadowAll(g);
}
function necklace(cordMat, beads, { R = 4.2 } = {}) {
  const g = new THREE.Group(); const br = .5;
  // cord loop lying flat: teardrop shape, bottom at z = +R
  const pts = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * Math.PI * 2; pts.push(new THREE.Vector3(Math.sin(t) * R * .78, .06, -Math.cos(t) * R * 1.05)); }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 500, .06, 10, true), cordMat));
  const n = beads.length; const L = curve.getLength(); const step = (br * 2.05) / L;
  beads.forEach((mf, i) => { const t = .5 + (i - (n - 1) / 2) * step; const p = curve.getPointAt(t); const m = new THREE.Mesh(new THREE.SphereGeometry(br, 48, 32), mf()); m.position.set(p.x, br, p.z); m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); g.add(m); });
  return shadowAll(g);
}
function pendant() {
  const g = new THREE.Group(); const R = 4.2;
  const pts = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * Math.PI * 2; pts.push(new THREE.Vector3(Math.sin(t) * R * .7, .06, -Math.cos(t) * R)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 500, .07, 10, true), MAT.leather('#3d2718')));
  const st = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), MAT.stone()); st.scale.set(1.15, .38, 1.55); st.position.set(0, .38, R + 1.55); g.add(st);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(.22, .06, 16, 40), MAT.steel()); bail.position.set(0, .3, R + .05); bail.rotation.x = Math.PI / 2; g.add(bail);
  return shadowAll(g);
}
function ring() {
  const g = new THREE.Group();
  const prof = []; const ri = .9, ro = 1.02, w = .62; const k = 10;
  for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + i / k * Math.PI; prof.push(new THREE.Vector2(ro - .02 + Math.cos(a) * .03, w / 2 * Math.sin(a))); }
  for (let i = 0; i <= k; i++) { const a = Math.PI / 2 + i / k * Math.PI; prof.push(new THREE.Vector2(ri + .02 + Math.cos(a) * .02, w / 2 * Math.sin(a))); }
  prof.push(prof[0].clone());
  const geo = new THREE.LatheGeometry(prof, 160); const m = new THREE.Mesh(geo, MAT.steel());
  m.rotation.x = Math.PI / 2 - .35; m.position.y = 1.02; g.add(m);
  return shadowAll(g);
}
function leaf(len = 3.2, w = .75, color = '#5c6a42') {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, len * .45, 0, len); s.quadraticCurveTo(-w, len * .45, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 24); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, x * x * .25); } geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: .7, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = .05;
  const stem = new THREE.Mesh(new THREE.PlaneGeometry(.04, len * .98), new THREE.MeshStandardMaterial({ color: '#7d8a62', side: THREE.DoubleSide })); stem.position.set(0, len / 2, .01); m.add(stem);
  const grp = new THREE.Group(); grp.add(m); return shadowAll(grp);
}

const B = {
  'lava-bracelet': () => beadBracelet(MAT.lava),
  'tigereye-bracelet': () => beadBracelet(MAT.tiger),
  'wood-bracelet': () => beadBracelet(MAT.wood),
  'onyx-bracelet': () => beadBracelet(MAT.onyx),
  'braided-leather': () => braided(MAT.leather()),
  'waxed-rope': () => ropeBracelet(),
  'lava-cord-necklace': () => necklace(MAT.cordBlack(), [MAT.lava, MAT.lava, MAT.lava]),
  'wood-leather-necklace': () => necklace(MAT.leather('#4b3020'), [MAT.wood, MAT.wood, MAT.lava, MAT.wood, MAT.wood]),
  'river-stone-pendant': () => pendant(),
  'steel-ring': () => ring(),
};

// ---- lights ----
const key = new THREE.DirectionalLight(0xfff4e6, 2.1); key.position.set(-6, 14, 8); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 10; key.shadow.blurSamples = 25; key.shadow.bias = -0.0005;
Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); scene.add(key);
scene.add(new THREE.HemisphereLight(0xfffaf0, 0xd8cfbf, .35));

const cam = new THREE.PerspectiveCamera(30, W / H, .1, 200);
const place = (o, x, z, ry = 0) => { o.position.x = x; o.position.z = z; o.rotation.y = ry; scene.add(o); return o; };
const moody = () => { key.intensity = 2.6; key.color.set(0xffe2bd); key.position.set(-10, 9, -4); scene.children.filter((c) => c.isHemisphereLight).forEach((h) => (h.intensity = .12)); const fill = new THREE.DirectionalLight(0xbfd0c0, .35); fill.position.set(8, 6, 10); scene.add(fill); renderer.toneMappingExposure = .9; };
if (which === 'hero-dark') {
  scene.background = new THREE.Color(BG.slate); scene.add(floor('slate')); moody();
  place(necklace(MAT.cordBlack(), [MAT.lava, MAT.tiger, MAT.lava]), -9.5, -1, .3);
  place(beadBracelet(MAT.tiger), -1.5, 2.2); place(beadBracelet(MAT.lava), 5.2, -2.4); place(braided(MAT.leather()), 11.8, 1.8, .8);
  place(leaf(3.6, .75, '#4a5a34'), 1.6, -6.2, 2.0); place(leaf(3.0, .65, '#56653c'), 3.2, -7, 2.7); place(leaf(3.4, .7, '#435230'), 16.4, -3.6, -1.0);
  const pb = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), MAT.stone()); pb.scale.set(1.2, .5, .85); pb.position.set(-3.6, .5, 7.2); shadowAll(pb); scene.add(pb);
  cam.fov = 32; cam.position.set(1.5, 24, 21); cam.lookAt(1.5, 0, .5);
} else if (which === 'macro-lava') {
  scene.background = new THREE.Color(BG.slate); scene.add(floor('slate')); moody();
  place(beadBracelet(MAT.lava), 0, 0); place(leaf(3.4, .75, '#4a5a34'), 3.6, 1.5, -2.2);
  cam.fov = 30; cam.position.set(-1.5, 4.2, 8.5); cam.lookAt(0, .4, 1.2);
} else if (which === 'wood-necklace') {
  scene.background = new THREE.Color('#5a3e26'); scene.add(floor('wood')); moody(); key.position.set(-6, 14, 4);
  place(necklace(MAT.leather('#3a2516'), [MAT.wood, MAT.wood, MAT.lava, MAT.wood, MAT.wood]), 0, -1.5);
  cam.fov = 30; cam.position.set(0, 13, 10); cam.lookAt(0, 0, 2.2);
} else if (which === 'slate-mix') {
  scene.background = new THREE.Color(BG.slate); scene.add(floor('slate')); moody();
  place(braided(MAT.leather()), -1.8, .6, .5); place(ropeBracelet(), 2.6, -1.2, 2); place(ring(), 4.2, 3.2);
  cam.fov = 30; cam.position.set(1, 13, 11); cam.lookAt(1, 0, 1);
} else if (which === 'hero') {
  scene.background = new THREE.Color(BG.linen); scene.add(floor('linen'));
  const items = [
    [necklace(MAT.cordBlack(), [MAT.lava, MAT.lava, MAT.lava]), -9.6, -1.2, .25],
    [beadBracelet(MAT.tiger), -1.4, 2.0, 0], [beadBracelet(MAT.lava), 5.6, -2.2, 0], [braided(MAT.leather()), 12.6, 1.6, .8],
    [leaf(3.6), 1.6, -5.6, 2.0], [leaf(3.0, .65, '#66734a'), 3.0, -6.4, 2.7], [leaf(3.2, .7, '#56633d'), 16.4, -3.2, -1.0],
  ];
  for (const [o, x, z, ry] of items) { o.position.x = x; o.position.z = z; o.rotation.y = ry; scene.add(o); }
  const pebble = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), MAT.stone()); pebble.scale.set(1, .45, .75); pebble.position.set(-3.2, .45, 6.6); shadowAll(pebble); scene.add(pebble);
  cam.fov = 34; cam.position.set(1.6, 33, 12); cam.lookAt(1.6, 0, 0);
} else {
  // צילום סטודיו: רקע בהיר אחיד, זווית 3/4, האובייקט ממלא את הפריים
  const STUDIO = '#ebe8e1';
  scene.background = new THREE.Color(STUDIO);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .18 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.02).texture;
  key.intensity = 1.6; key.position.set(-5, 16, 6); key.shadow.radius = 18; key.shadow.blurSamples = 30;
  const rim = new THREE.DirectionalLight(0xffffff, .8); rim.position.set(8, 6, -8); scene.add(rim);
  renderer.toneMappingExposure = 1.05;
  const o = B[which](); scene.add(o);
  let look, dir, r;
  if (which.includes('necklace')) { o.position.z = -3.2; look = new THREE.Vector3(0, .2, .7); dir = new THREE.Vector3(0, 1.6, 1).normalize(); r = 3.3; }
  else if (which.includes('pendant')) { o.position.z = -3.8; look = new THREE.Vector3(0, .3, 1.5); dir = new THREE.Vector3(0, 1.8, 1).normalize(); r = 3.6; }
  else if (which === 'steel-ring') { look = new THREE.Vector3(0, .9, .2); dir = new THREE.Vector3(.35, .8, 1).normalize(); r = 1.75; }
  else { o.rotation.x = .0; const box = new THREE.Box3().setFromObject(o); look = box.getCenter(new THREE.Vector3()); dir = new THREE.Vector3(.15, .95, 1).normalize(); r = box.getBoundingSphere(new THREE.Sphere()).radius * .86; }
  cam.fov = 26; const dist = r / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2));
  cam.position.copy(look.clone().add(dir.multiplyScalar(dist))); cam.lookAt(look);
}
cam.updateProjectionMatrix();
renderer.render(scene, cam);
window.__done = true;
