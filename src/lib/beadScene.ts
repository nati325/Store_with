import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { BeadKind } from "./bead3d";

/** מציירים מרקם על קנבס, בלי קבצים להורדה */
function texture(kind: BeadKind) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const g = c.getContext("2d")!;
  const base = { lava: "#26231f", tiger: "#5a3408", wood: "#8d6039", onyx: "#0c0c0c" }[kind];
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (kind === "lava") {
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = rnd() > 0.45 ? "rgba(0,0,0,.6)" : "rgba(120,108,94,.35)";
      g.beginPath(); g.arc(rnd() * 512, rnd() * 256, 0.6 + rnd() * 3.4, 0, 7); g.fill();
    }
  } else if (kind === "tiger" || kind === "wood") {
    const colors = kind === "tiger" ? ["#c98a1e", "#7a4a0c", "#2a1703", "#e2ab3c"] : ["#6e472a", "#a8794f", "#583820"];
    for (let i = 0; i < (kind === "tiger" ? 90 : 60); i++) {
      const y = rnd() * 256;
      g.strokeStyle = colors[Math.floor(rnd() * colors.length)];
      g.globalAlpha = 0.35 + rnd() * 0.5;
      g.lineWidth = 1 + rnd() * (kind === "tiger" ? 9 : 4);
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 81 + i) * 10 + rnd() * 5);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export function mountBracelet(host: HTMLElement, kind: BeadKind) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const el = renderer.domElement;
  el.setAttribute("aria-hidden", "true");
  host.appendChild(el);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-4, 7, 5);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 17);

  const count = 22, ring = 3.3, radius = (Math.PI * ring) / count * 0.99;
  const geo = new THREE.SphereGeometry(radius, 48, 32);
  if (kind === "lava") {
    // אבן לבה לא חלקה: מעוותים קלות את הכדור
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = Math.sin(v.x * 23) * Math.sin(v.y * 19) * Math.sin(v.z * 29);
      v.multiplyScalar(1 + n * 0.045);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
  }
  const map = texture(kind);
  const mat = new THREE.MeshPhysicalMaterial({
    map,
    roughness: { lava: 0.95, tiger: 0.14, wood: 0.5, onyx: 0.38 }[kind],
    clearcoat: kind === "tiger" ? 0.8 : 0,
    bumpMap: kind === "lava" ? map : null,
    bumpScale: 4,
    envMapIntensity: kind === "lava" ? 0.6 : 1,
  });
  const bracelet = new THREE.Group();
  const beads: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const bead = new THREE.Mesh(geo, mat);
    bead.position.set(Math.cos(a) * ring, 0, Math.sin(a) * ring);
    bead.rotation.set(i * 1.7, i * 2.9, i * 0.6);
    bracelet.add(bead);
    beads.push(bead);
  }
  // צל רך מתחת לצמיד
  const sc = document.createElement("canvas");
  sc.width = sc.height = 256;
  const sg = sc.getContext("2d")!;
  const unit = 256 / 10; // המשטח ברוחב 10 יחידות
  sg.filter = "blur(9px)";
  sg.strokeStyle = "rgba(40,28,16,.42)";
  sg.lineWidth = radius * 1.7 * unit;
  sg.beginPath(); sg.arc(128, 128, ring * unit, 0, Math.PI * 2); sg.stroke();
  const shadowMap = new THREE.CanvasTexture(sc);
  const shadowGeo = new THREE.PlaneGeometry(10, 10);
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, toneMapped: false });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -radius * 1.05;

  const tilt = new THREE.Group();
  tilt.add(bracelet, shadow);
  tilt.rotation.x = 0.72;
  scene.add(tilt);

  const draw = () => renderer.render(scene, camera);
  const resize = () => {
    const s = host.clientWidth;
    renderer.setSize(s, host.clientHeight);
    camera.aspect = s / host.clientHeight;
    camera.updateProjectionMatrix();
    draw();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // פתיחה: החרוזים מושחלים על החוט בזה אחר זה, מנקודה אחת בגב הטבעת, והטבעת מסתובבת אל מקומה.
  // כולם זזים כשרשרת אחת במרווח קבוע, ולכן אף פעם לא נערמים. כל נגיעה או מקש קופצים לסוף.
  const INTRO_MS = 1200, step = (Math.PI * 2) / count, entry = Math.round(count / 4);
  const frame = (p: number) => {
    const out = 1 - (1 - p) ** 2;
    const head = -1 + count * out; // כמה מקומות התקדם החרוז הראשון
    beads.forEach((bead, i) => {
      const fromHead = count - 1 - ((i + entry) % count);
      const at = head - fromHead; // בסוף: (i + entry) % count
      const a = (at - entry) * step;
      bead.position.set(Math.cos(a) * ring, 0, Math.sin(a) * ring);
      const size = THREE.MathUtils.clamp(1 + at, 0, 1);
      bead.scale.setScalar(size || 1);
      bead.visible = size > 0;
    });
    bracelet.rotation.y = -0.6 * (1 - out);
    shadowMat.opacity = out;
  };
  let raf = 0, intro = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  const stopListening = () => {
    window.removeEventListener("pointerdown", finish, true);
    window.removeEventListener("keydown", finish, true);
  };
  const finish = () => {
    if (!intro) return;
    intro = false;
    cancelAnimationFrame(raf); stopListening();
    frame(1); draw();
  };
  if (intro) {
    renderer.compile(scene, camera); // לפני שהחרוזים מוסתרים, כדי שההנפשה לא תיתקע בפריים הראשון שלה
    frame(0); // לפני הציור הראשון, כדי שהצמיד השלם לא יהבהב
  }

  // גרירה לצדדים מסובבת; גלילה אנכית בטלפון ממשיכה לעבוד (touch-action: pan-y ב-CSS)
  let last: { x: number; y: number } | null = null;
  const rotate = (dx: number, dy: number) => {
    bracelet.rotation.y += dx * 0.012;
    tilt.rotation.x = THREE.MathUtils.clamp(tilt.rotation.x + dy * 0.008, -0.2, 1.55);
    draw();
  };
  const down = (e: PointerEvent) => { last = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (!last) return; rotate(e.clientX - last.x, e.clientY - last.y); last = { x: e.clientX, y: e.clientY }; };
  const up = () => { last = null; };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  resize();
  if (intro) {
    window.addEventListener("pointerdown", finish, true);
    window.addEventListener("keydown", finish, true);
    // מתקדמים לפי זמן פריים מוגבל, כדי שפריים ראשון איטי לא ידלג על כל ההנפשה
    let prev: number | undefined, run = 0;
    const tick = (now: number) => {
      run += Math.min(50, now - (prev ?? now)); prev = now;
      const p = Math.min(1, run / INTRO_MS);
      if (p === 1) return finish();
      frame(p); draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  return {
    rotate,
    dispose() {
      intro = false; cancelAnimationFrame(raf); stopListening();
      ro.disconnect(); shadowGeo.dispose(); shadowMat.dispose(); shadowMap.dispose();
      geo.dispose(); mat.dispose(); map.dispose(); env.dispose(); pmrem.dispose(); renderer.dispose(); el.remove();
    },
  };
}
