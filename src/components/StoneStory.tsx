"use client";
import { useEffect, useRef } from "react";

// מרכז ורדיוס של כל אבן בתמונה (960×960), מהאחוריות לקדמיות
const BEADS = [[472,316,45],[383,320,44],[564,325,45],[301,335,45],[654,344,46],[231,360,45],[732,370,46],[177,384,45],[801,396,44],[155,424,49],[825,437,46],[171,481,50],[822,497,51],[240,526,53],[769,544,55],[334,561,56],[682,583,56],[446,592,57],[571,600,57]];

const VERT = "attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x, -p.y) * .5 + .5; gl_Position = vec4(p, 0., 1.); }";
// כל אבן מסתובבת מעט סביב הציר שלה: פס האור זז על פניה, כמו בעין נמר אמיתית. נקודת ההשתקפות נשארת במקום
const FRAG = `precision mediump float;
varying vec2 uv; uniform sampler2D img; uniform float t; uniform vec3 b[${BEADS.length}];
void main(){
  vec2 px = uv * 960.;
  vec4 base = texture2D(img, uv);
  vec3 col = base.rgb;
  for (int i = 0; i < ${BEADS.length}; i++) {
    vec2 n = (px - b[i].xy) / b[i].z;
    float d = length(n);
    if (d >= 1.) continue;
    float a = t * (1. + .12 * sin(float(i) * 2.3)) * (1. - smoothstep(.72, 1., d));
    float z = sqrt(max(0., 1. - d * d));
    vec2 s = vec2(n.x * cos(a) + z * sin(a), n.y);
    vec2 at = b[i].xy + s * b[i].z;
    vec3 rolled = texture2D(img, at / 960.).rgb;
    // לא לוקחים פיקסלים מאבן שמסתירה את זו
    float hidden = 0.;
    for (int j = 0; j < ${BEADS.length}; j++) if (j > i) hidden = max(hidden, 1. - smoothstep(.95, 1.08, length(at - b[j].xy) / b[j].z));
    float spec = smoothstep(.42, .72, dot(base.rgb, vec3(.3, .6, .1)));
    float specR = smoothstep(.42, .72, dot(rolled, vec3(.3, .6, .1)));
    col = mix(mix(rolled, min(base.rgb, rolled), specR), base.rgb, max(spec, hidden));
    float band = exp(-pow((n.x - t * 1.5 - .25 * n.y * n.y) / .2, 2.));
    col += vec3(1., .66, .16) * band * z * z * col.r * .5;
  }
  float sweep = exp(-pow((uv.x + uv.y * .5 - .75 - t * 1.6) / .28, 2.));
  col *= 1. + .16 * sweep;
  gl_FragColor = vec4(col, 1.);
}`;

/** מציירים את התמונה ב-WebGL ומחזירים פונקציית ציור לפי התקדמות הגלילה. null כשאין WebGL. */
function living(canvas: HTMLCanvasElement, img: HTMLImageElement) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.uniform3fv(gl.getUniformLocation(prog, "b"), BEADS.flat());
  const t = gl.getUniformLocation(prog, "t");
  return (progress: number) => {
    const size = Math.min(1400, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)));
    if (canvas.width !== size) { canvas.width = canvas.height = size; gl.viewport(0, 0, size, size); }
    gl.uniform1f(t, (progress - 0.7) * 0.65);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/**
 * "אור חי": תמונה אחת, ופס האור זז על האבנים תוך כדי גלילה רגילה (בלי לחטוף אותה).
 * בלי JavaScript, בלי WebGL או עם הפחתת תנועה מוצגת התמונה כמו שהיא.
 */
export default function StoneStory({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const frame = el.querySelector<HTMLElement>(".stone-frame")!;
    const img = frame.querySelector("img")!, canvas = frame.querySelector("canvas")!;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let draw: ReturnType<typeof living> = null, raf = 0, near = false;
    const paint = () => {
      raf = 0;
      const on = motion.matches && near && img.complete && img.naturalWidth > 0;
      if (on) draw ||= living(canvas, img);
      frame.classList.toggle("live", on && !!draw);
      if (!motion.matches) return void (frame.style.transform = "");
      if (!on || !draw) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height + innerHeight * 0.2)));
      frame.style.transform = `scale(${1.08 - 0.08 * p})`;
      draw(p);
    };
    const ask = () => { raf ||= requestAnimationFrame(paint); };
    // טוענים WebGL רק כשמתקרבים לקטע
    const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; ask(); }, { rootMargin: "300px 0px" });
    io.observe(el);
    const lost = (e: Event) => { e.preventDefault(); frame.classList.remove("live"); };
    canvas.addEventListener("webglcontextlost", lost);
    img.addEventListener("load", ask);
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    motion.addEventListener("change", ask);
    return () => { io.disconnect(); canvas.removeEventListener("webglcontextlost", lost); img.removeEventListener("load", ask); removeEventListener("scroll", ask); removeEventListener("resize", ask); motion.removeEventListener("change", ask); cancelAnimationFrame(raf); };
  }, []);
  return (
    <section ref={ref} className="stone" aria-labelledby="story-h">
      <div className="stone-frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/story/tigereye.webp" alt="צמיד עין הנמר על אבן כהה" width={960} height={960} loading="lazy" />
        <canvas aria-hidden="true" />
      </div>
      {children}
    </section>
  );
}
