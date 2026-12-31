// The dot head: plain WebGL, no library. Lazy-loaded by portrait.ts.
// Data (public/media/ron/head.bin) is built from the suit turnaround: 22k surface dots, a solid head
// that hides the dots behind the face, and a depth map for ron-portrait.jpg, which the dots settle into.
// Units: 1 = one pixel of the source turnaround. x right, y up, z toward the viewer.
const U = 2.05, CX = 505, CY = 590, CAM = 900, GW = 100, GH = 125;
const GRID = 49;
const ss = (a: number, b: number, v: number) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const ROT = `
uniform vec2 rot;
vec3 turn(vec3 p){ float a=cos(rot.x),b=sin(rot.x); p=vec3(a*p.x+b*p.z,p.y,-b*p.x+a*p.z);
  float c=cos(rot.y),d=sin(rot.y); return vec3(p.x,c*p.y-d*p.z,d*p.y+c*p.z); }
vec4 view(vec3 p){ float k=${CAM}./(${CAM}.-p.z); vec2 q=p.xy*k*${U}+vec2(${CX}.-500.,625.-${CY}.); return vec4(q/vec2(500.,625.),-p.z/600.,1.); }`;
const DOT_V = `precision highp float;
attribute vec3 pos,nor,tgt; attribute float lum; attribute vec2 uv;
uniform float px,morph,time,dim; uniform sampler2D img; varying vec4 col; ${ROT}
void main(){
  float r=fract(sin(dot(uv,vec2(12.9,78.2)))*43758.5);
  float m=smoothstep(0.,1.,clamp(morph*1.6-r*.6,0.,1.));
  vec3 n=turn(nor); bool g=lum<.002; float face=smoothstep(.02,.3,n.z);
  vec3 p=pos+nor*(sin(time*1.3+r*6.28)*.7);
  float lift=sin(m*3.1416)*(14.+30.*r);
  gl_Position=view(turn(mix(p,tgt,m)+vec3(0.,0.,lift)));
  vec3 ph=texture2D(img,uv).rgb; float pl=dot(ph,vec3(.3,.55,.15));
  float l=g?.62:lum;
  vec3 c=g?vec3(.05,.36,1.):mix(vec3(0.,.32,1.),vec3(.95,.95,.94),smoothstep(.12,.55,lum));
  float a=face*(g?1.:(.4+.6*lum)*mix(.45,1.,smoothstep(.1,.7,n.z))), s=.5+1.7*l;
  col=vec4(mix(c,ph*1.25,m),mix(a,.95,m)*(1.-smoothstep(.86,1.,morph))*dim);
  gl_PointSize=px*mix(s,1.+1.3*pl,m);
}`;
const DOT_F = `precision mediump float; varying vec4 col;
void main(){ float d=length(gl_PointCoord-.5); float a=col.a*(1.-smoothstep(.36,.5,d)); if(a<.01)discard; gl_FragColor=vec4(col.rgb*a,a); }`;
const PIC_V = `precision highp float; attribute vec3 pos; attribute vec2 uv; varying vec2 v; ${ROT}
void main(){ v=uv; gl_Position=view(turn(pos)); }`;
const PIC_F = `precision mediump float; varying vec2 v; uniform sampler2D img; uniform float a;
void main(){ vec3 c=texture2D(img,v).rgb; gl_FragColor=vec4(c*a,a); }`;

export type Head = ReturnType<typeof createHead>;

export function createHead(canvas: HTMLCanvasElement, data: ArrayBuffer, image: HTMLImageElement) {
  const ctx = canvas.getContext('webgl', { antialias: true, alpha: false });
  if (!ctx) throw new Error('WebGL unavailable');
  const gl = ctx;
  const count = new DataView(data).getUint32(0, true);
  let at = 4;
  const pos = new Uint32Array(data, at, count); at += count * 4;
  const col = new Uint32Array(data, at, count); at += count * 4;
  const solid = new Int16Array(data, at, GRID * GRID * 3); at += solid.byteLength;
  const nor = new Int8Array(data, at, count * 2); at += count * 2;
  const depth = new Uint8Array(data, at, GW * GH);

  const prog = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) {
      const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || 'shader');
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); return p;
  };
  const buffer = (d: BufferSource, t: number = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  const attr = (p: WebGLProgram, name: string, b: WebGLBuffer | null, size: number, stride: number, off: number) => {
    const l = gl.getAttribLocation(p, name); if (l < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, off * 4);
  };
  const Z = (u: number, v: number) => { // height of the portrait at u,v (0..1)
    const x = Math.max(0, Math.min(GW - 1.001, u * GW - .5)), y = Math.max(0, Math.min(GH - 1.001, v * GH - .5));
    const i = x | 0, j = y | 0, f = x - i, g = y - j, d = (a: number, b: number) => depth[b * GW + a];
    return 8 + 190 / 255 * ((d(i, j) * (1 - f) + d(i + 1, j) * f) * (1 - g) + (d(i, j + 1) * (1 - f) + d(i + 1, j + 1) * f) * g);
  };
  // Divided by the perspective so the photo is pixel-true when it faces the viewer.
  const lift = (u: number, v: number) => { const z = Z(u, v), k = (CAM - z) / CAM / U; return [(u * 1000 - CX) * k, (CY - v * 1250) * k, z]; };

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const mesh: number[] = [], idx: number[] = [];
  for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) {
    mesh.push(...lift(i / GW, j / GH), i / GW, j / GH);
    if (i < GW && j < GH) { const a = j * (GW + 1) + i, b = a + GW + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const pic = prog(PIC_V, PIC_F), mb = buffer(new Float32Array(mesh)), ib = buffer(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER);

  const a = new Float32Array(count * 12), un = (v: number) => (v & 1023) / 1023 * 512 - 256;
  for (let i = 0; i < count; i++) {
    const p = pos[i], c = col[i], u = (c & 1023) / 1023, w = (c >> 10 & 1023) / 1023, nx = nor[i * 2] / 127, ny = nor[i * 2 + 1] / 127;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * (p >> 30 & 1 ? -1 : 1);
    a.set([un(p), un(p >> 10), un(p >> 20), nx, ny, nz, (c >> 20 & 255) / 255, u, w, ...lift(u, w)], i * 12);
  }
  const dots = prog(DOT_V, DOT_F), db = buffer(a);
  const hull: number[] = [];
  for (let j = 0; j < GRID - 1; j++) for (let i = 0; i < GRID - 1; i++) { const c = j * GRID + i; hull.push(c, c + GRID, c + 1, c + 1, c + GRID, c + GRID + 1); }
  const sb = buffer(Float32Array.from(solid, (v) => v / 64)), si = buffer(new Uint16Array(hull), gl.ELEMENT_ARRAY_BUFFER);

  const LIMIT = [.68, .34], PHOTO = [.27, .15];
  type P = { x: number; y: number };
  // Starts as the photo, then scatters into dots.
  let aim: P | null = null, held: P | null = null, x = 0, y = 0, photo = 0, m = 1, paused = false, seen = true, dead = false, raf = 0, last = 0, clock = 0;
  // While paused nothing moves: dots and photo cross-fade in place. 0 = dots, 1 = photo, null = not fading.
  let fade: number | null = null;
  const set = (p: WebGLProgram, n: string, a: number, b?: number) => { const l = gl.getUniformLocation(p, n); if (b === undefined) gl.uniform1f(l, a); else gl.uniform2f(l, a, b); };

  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || dead) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const f = fade === null ? null : ss(0, 1, fade), dm = f === null ? m : 0; // a fade draws both ends at rest
    const e = ss(0, .7, dm), lim = (i: number) => LIMIT[i] + (PHOTO[i] - LIMIT[i]) * e;
    const yaw = x * lim(0), pitch = y * lim(1);
    const pa = f ?? ss(.74, 1, m);
    if (pa > 0) {
      gl.useProgram(pic); gl.enable(gl.DEPTH_TEST);
      attr(pic, 'pos', mb, 3, 5, 0); attr(pic, 'uv', mb, 2, 5, 3); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      set(pic, 'rot', f === null ? yaw : x * PHOTO[0], f === null ? pitch : y * PHOTO[1]); set(pic, 'a', pa);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    if (dm < .05) {
      gl.useProgram(pic); gl.enable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false);
      const l = gl.getAttribLocation(pic, 'uv'); attr(pic, 'pos', sb, 3, 3, 0); if (l >= 0) gl.disableVertexAttribArray(l);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, si); set(pic, 'rot', yaw, pitch);
      gl.drawElements(gl.TRIANGLES, hull.length, gl.UNSIGNED_SHORT, 0);
      gl.colorMask(true, true, true, true); gl.depthMask(false);
    }
    if (dm < 1) {
      gl.useProgram(dots);
      attr(dots, 'pos', db, 3, 12, 0); attr(dots, 'nor', db, 3, 12, 3); attr(dots, 'lum', db, 1, 12, 6); attr(dots, 'uv', db, 2, 12, 7); attr(dots, 'tgt', db, 3, 12, 9);
      set(dots, 'rot', yaw, pitch); set(dots, 'morph', dm); set(dots, 'dim', 1 - (f ?? 0)); set(dots, 'time', clock); set(dots, 'px', dpr * Math.sqrt(canvas.clientWidth / 300));
      gl.drawArrays(gl.POINTS, 0, Math.round(count * Math.min(1, .4 + canvas.clientWidth / 520)));
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    }
  }
  function frame(now: number) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!paused) {
      clock += dt;
      const t = held || aim || { x: Math.sin(clock * .7) * .75, y: Math.sin(clock * .45) * .35 };
      const k = 1 - Math.exp(-dt * 5.5); x += (t.x - x) * k; y += (t.y - y) * k;
    }
    const step = (v: number, secs: number) => v + Math.sign(photo - v) * Math.min(Math.abs(photo - v), dt / secs);
    if (fade !== null) { fade = step(fade, .8); if (fade === photo) { m = photo; fade = null; } }
    else m = step(m, 1.05);
    draw(); wake();
  }
  const busy = () => !paused || fade !== null || m !== photo;
  function wake() { if (busy() && seen && !raf && !dead) { raf = requestAnimationFrame(frame); } }
  // Paused and at rest on one side: go to the other with a fade. A morph already under way finishes.
  const settle = () => { if (paused && fade === null && m !== photo && (m === 0 || m === 1)) fade = m; if (!raf) last = performance.now(); wake(); };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = performance.now(); wake(); draw(); } });
  io.observe(canvas);
  const ro = new ResizeObserver(draw); ro.observe(canvas);
  wake();
  return {
    // Mouse: page coordinates, so the head looks at the cursor wherever it is.
    look(cx: number, cy: number) { const r = canvas.getBoundingClientRect(), c = (v: number) => Math.max(-1, Math.min(1, v));
      aim = { x: c((cx - r.left - r.width / 2) / Math.max(360, innerWidth * .45)), y: c((cy - r.top - r.height / 2) / Math.max(300, innerHeight * .55)) }; },
    // Finger: dx, dy are fractions of the canvas from its centre. release() goes back to drifting.
    hold(dx: number, dy: number) { const c = (v: number) => Math.max(-1, Math.min(1, v)); held = { x: c(dx * 2), y: c(dy * 2) }; },
    release() { held = null; },
    forget() { aim = null; },
    setPhoto(on: boolean) { photo = on ? 1 : 0; settle(); },
    setPaused(p: boolean) { paused = p; settle(); draw(); },
    destroy() { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
