// The sky: every trail is one commit (angle = time of day, radius = date, colour = commit type),
// drawn in HDR, bloomed, then tone-mapped over a procedural sky.
export const TAU = Math.PI * 2;
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const SKY = {
  dusk: ["#141f57", "#4b3f92", "#f0906c"], night: ["#0a1444", "#14276b", "#2f4c9c"], deep: ["#0b1348", "#2a2470", "#6b4a9e"],
  early: ["#1c3078", "#5e60aa", "#f0a596"], aurora: ["#081343", "#0f3260", "#1d6f7c"], dawn: ["#86b3e8", "#f3dbd0", "#ffc08f"],
};
for (const k in SKY) SKY[k] = SKY[k].map(rgb);
const SEG = 24;
const COMMON = `
layout(location = 0) in vec4 a; // day, minute, type, seed
uniform vec2 res, center; uniform float R, rot, len, reveal, gain, dpr, first, last, time, typeSel, day;
uniform float tun, cam, twist, tube, sweep, unlit; // the film: the year as a tunnel (depth = date), and a light going round the dial
uniform vec3 pal[7]; uniform vec3 focus; // night, day, type
out vec3 col;
float radius(){ return R * mix(.07, 1., (a.x - first + a.w * .85) / (last - first + 1.)); }
float seen(){ return clamp((reveal - a.x) / 5., 0., 1.); }
vec3 light(){
  float k = mix(1., a.y < 360. ? 1.7 : .16, focus.x) * mix(1., abs(a.x - day) < .5 ? 3. : .16, focus.y) * mix(1., abs(a.z - typeSel) < .5 ? 1.6 : .05, focus.z);
  float flash = 1. + 5. * smoothstep(10., 0., reveal - a.x) * step(reveal, last + 9.);
  float m = a.y / 1440., lit = step(m, sweep); k *= mix(unlit, 1., lit) * (1. + 5. * lit * smoothstep(.05, 0., sweep - m));
  float twinkle = 1. + .22 * sin(time * (1. + 2. * fract(a.w * 5.1)) + a.w * 40.);
  return pow(pal[int(a.z)], vec3(2.1)) * k * flash * twinkle * gain * (.6 + .9 * pow(fract(a.w * 7.3), 2.));
}
float depth(){ return (a.x - first + a.w * .85) / (last - first + 1.) * 18. - cam; }
float haze(float z){ return exp(-max(z, 0.) * .3) * smoothstep(.06, .5, z) * 1.5; }
vec4 place(vec2 q){ return vec4(q.x / res.x * 2. - 1., 1. - q.y / res.y * 2., 0., 1.); }`;
const ARC = [COMMON + `
out float side, tail;
void main(){
  float t = float(gl_VertexID / 2) / ${SEG}.; side = float(gl_VertexID % 2) * 2. - 1.;
  float s = seen(), ang = a.y / 1440. * ${TAU} + rot - (1. - t) * len * s, w = (1. + .5 * fract(a.w * 3.1)) * dpr;
  col = light() * step(.001, s); tail = t; vec2 p = center + vec2(sin(ang), -cos(ang)) * (radius() + side * w);
  if (tun > .001) { float z = depth() + (1. - t) * .55 * s, q = max(z, .06), an = ang + twist * q + (1. - t) * len * s, r = tube / q * (.6 + .8 * fract(a.w * 9.7)); vec2 d = vec2(sin(an), -cos(an));
    p = mix(p, center + d * r + vec2(-d.y, d.x) * side * w * clamp(.6 / q, .6, 3.5), tun); col *= mix(1., haze(z), tun); }
  gl_Position = place(p);
}`, `in vec3 col; in float side, tail; out vec4 o;
void main(){ o = vec4(col * smoothstep(0., .8, 1. - abs(side)) * (.03 + .75 * tail * tail), 1.); }`];
const DOT = [COMMON + `
out float hot;
void main(){
  float ang = a.y / 1440. * ${TAU} + rot; hot = abs(a.x - day) < .5 ? focus.y : 0.;
  col = light() * step(.001, seen()) * (1.4 + hot);
  gl_PointSize = (3. + 2.4 * fract(a.w * 3.7) + 15. * hot * clamp(R / (420. * dpr), .35, 1.)) * dpr; vec2 p = center + vec2(sin(ang), -cos(ang)) * radius();
  if (tun > .001) { float z = depth(), q = max(z, .06), an = ang + twist * q; p = mix(p, center + vec2(sin(an), -cos(an)) * tube / q * (.6 + .8 * fract(a.w * 9.7)), tun); col *= mix(1., haze(z), tun); gl_PointSize *= mix(1., clamp(.6 / q, .6, 2.6), tun); }
  gl_Position = place(p);
}`, `in vec3 col; in float hot; out vec4 o;
void main(){ vec2 p = gl_PointCoord * 2. - 1.; float d = length(p), core = pow(max(0., 1. - d * mix(1., 3., hot)), 1.6);
  float spike = hot * max(0., 1. - d) * (exp(-abs(p.x) * 26.) + exp(-abs(p.y) * 26.)) * .5; o = vec4(col * (core + spike), 1.); }`];
const FULL = `out vec2 uv; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const DOWN = [FULL, `in vec2 uv; uniform sampler2D tex; uniform vec2 px; out vec4 o;
void main(){ o = texture(tex, uv) * .5 + (texture(tex, uv + px) + texture(tex, uv - px) + texture(tex, uv + vec2(px.x, -px.y)) + texture(tex, uv + vec2(-px.x, px.y))) * .125; }`];
const UP = [FULL, `in vec2 uv; uniform sampler2D tex; uniform vec2 px; uniform float k; out vec4 o;
void main(){ vec4 c = texture(tex, uv + vec2(px.x, 0.)) + texture(tex, uv - vec2(px.x, 0.)) + texture(tex, uv + vec2(0., px.y)) + texture(tex, uv - vec2(0., px.y));
  c = c * 2. + texture(tex, uv + px) + texture(tex, uv - px) + texture(tex, uv + vec2(px.x, -px.y)) + texture(tex, uv + vec2(-px.x, px.y)); o = c / 12. * k; }`];
const SKYF = [FULL, `in vec2 uv; uniform sampler2D tex, glow; uniform vec2 res; uniform vec3 top, mid, low, aurA, aurB; uniform float hz, time, aurora, milky, bloom, veil, veilW, shockA, rays, aber; uniform vec3 shock; uniform vec2 heart; out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., k = .5; for (int i = 0; i < 4; i++) { v += k * noise(p); p = p * 2.03 + 17.; k *= .5; } return v; }
vec3 star(vec2 q){ return texture(tex, q).rgb + texture(glow, q).rgb * bloom; }
void main(){
  float asp = res.x / res.y, ring = 0.; vec2 q = uv;
  if (shockA > .001) { vec2 v = (uv - shock.xy) * vec2(asp, 1.); float d = length(v), e = (d - shock.z) * 9.; ring = exp(-e * e) * shockA; q -= v / max(d, .001) / vec2(asp, 1.) * ring * .05; }
  float y = q.y; vec2 p = vec2(q.x * asp, y);
  vec3 c = mix(low, mid, smoothstep(hz, hz + .3, y)); c = mix(c, top, smoothstep(hz + .22, 1., y));
  if (milky > .01) { float band = p.x * .55 + y - .5 * asp - .28, m = exp(-band * band * 14.) * fbm(p * 3.2 + 3.) ; float dust = smoothstep(.42, .7, fbm(p * 5.5 + 9.));
    c += milky * m * (1. - .7 * dust) * mix(vec3(.34, .3, .75), vec3(.85, .5, .62), fbm(p * 2.)) * smoothstep(hz, hz + .35, y); }
  if (aurora > .01) for (int i = 0; i < 3; i++) { float f = float(i), t = time * .05;
    float y0 = .4 + .11 * f + .1 * sin(p.x * (1.7 + f * .4) + f * 2.1 + t * 2.) + .22 * (fbm(vec2(p.x * 1.3 + t * 2., f * 7.)) - .5) + .025 * sin(p.x * 9. + f + t * 5.), d = y - y0;
    float ray = (.25 + .75 * noise(vec2(p.x * 34. + f * 31. + t * 6., d * 1.2))) * (.3 + 1.1 * noise(vec2(p.x * 3.2 - t * 3., f * 3.)));
    c += aurora * smoothstep(-.05, .05, d) * exp(-max(d, 0.) * 4.6) * ray * mix(aurA, aurB, clamp(d * 3.6, 0., 1.)) * (.95 - .2 * f); }
  vec3 l = star(q); if (aber > .001) { vec2 ab = (q - heart) * aber; l.r = star(q + ab).r; l.b = star(q - ab).b; }
  if (rays > .01) { vec3 s = vec3(0.); for (int i = 1; i < 15; i++) s += texture(glow, mix(q, heart, float(i) / 17.)).rgb * (1. - float(i) / 15.); l += s * rays * .05; }
  l += ring * vec3(.32, .36, .55); l *= 1. - veil * smoothstep(veilW, veilW * .45, uv.x) * smoothstep(-.1, .2, y); l = 1. - exp(-l * 1.25);
  c = c * (1. - .35 * max(l.r, max(l.g, l.b))) + l;
  c *= 1. - .22 * pow(length((uv - .5) * vec2(1.05, .9)), 2.) * 2.;
  o = vec4(c + (hash(gl_FragCoord.xy) - .5) / 140., 1.); }`];

export const createSky = (canvas, D, palette) => {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const hdr = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  const make = ([vs, fs]) => {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s);
    }
    gl.linkProgram(p); const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(p, n); }
    return { p, u, set(o) { for (const k in o) if (u[k]) { const v = o[k]; typeof v === "number" ? gl.uniform1f(u[k], v) : v.length === 2 ? gl.uniform2fv(u[k], v) : gl.uniform3fv(u[k], v); } } };
  };
  const arc = make(ARC), dot = make(DOT), down = make(DOWN), up = make(UP), sky = make(SKYF);
  const count = D.points.length, buf = new Float32Array(Math.max(1, count) * 4);
  let r = 7; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  D.points.forEach(([d, m, t], i) => buf.set([d, m + rand(), t, rand()], i * 4));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  const vao = (div) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, div); return v; };
  const inst = vao(1), flat = vao(0), none = gl.createVertexArray();
  const pal = new Float32Array(palette.flatMap(rgb));
  // A quiet year has few trails, so each one is given more light and a longer exposure.
  const lift = Math.min(3.2, Math.max(1, Math.sqrt(3500 / Math.max(1, count))));
  let targets = [], size = "";
  const allocate = (w, h) => {
    if (size === `${w}x${h}`) return; size = `${w}x${h}`;
    for (const t of targets) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    targets = Array.from({ length: 7 }, (_, i) => {
      const tw = Math.max(2, w >> i), th = Math.max(2, h >> i), tex = gl.createTexture(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, tw, th, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w: tw, h: th };
    });
  };
  const into = (t, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t?.fb ?? null); gl.viewport(0, 0, t?.w ?? w, t?.h ?? h); };
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.tex); };
  /** s: scene, st: { reveal, rot, day, type, typeAmt, time, warp } */
  return (s, w, h, dpr, st) => {
    allocate(w, h); into(targets[0]); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const R = s.R * Math.min(w, h);
    if (count && s.alpha > .004) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const common = { res: [w, h], center: [s.cx * w, s.cy * h], R, rot: st.rot, len: (s.len + st.warp) * Math.min(1.6, lift), reveal: st.reveal, gain: s.alpha * lift * Math.min(1, Math.max(.36, R / (760 * dpr))) * .72, dpr, first: D.first, last: D.last, time: st.time, typeSel: st.type, day: s.pick ?? st.day, pal, focus: [s.hour, s.day, s.type * st.typeAmt], tun: s.tun ?? 0, cam: s.cam ?? 0, twist: s.twist ?? 0, tube: .34 * Math.min(w, h), sweep: s.sweep ?? 2, unlit: s.unlit ?? 1 };
      gl.useProgram(arc.p); arc.set(common); gl.bindVertexArray(inst); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, count);
      gl.useProgram(dot.p); dot.set(common); gl.bindVertexArray(flat); gl.drawArrays(gl.POINTS, 0, count);
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(none); gl.useProgram(down.p); gl.uniform1i(down.u.tex, 0);
    for (let i = 1; i < targets.length; i++) { into(targets[i]); bind(0, targets[i - 1]); down.set({ px: [1 / targets[i - 1].w, 1 / targets[i - 1].h] }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(up.p); gl.uniform1i(up.u.tex, 0);
    for (let i = targets.length - 1; i > 1; i--) { into(targets[i - 1]); bind(0, targets[i]); up.set({ px: [1 / targets[i].w, 1 / targets[i].h], k: .85 }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); into(null, w, h); gl.useProgram(sky.p); gl.uniform1i(sky.u.tex, 0); gl.uniform1i(sky.u.glow, 1); bind(0, targets[0]); bind(1, targets[1]);
    sky.set({ res: [w, h], top: s.sky[0], mid: s.sky[1], low: s.sky[2], hz: s.hz, time: st.time, aurora: s.aurora, milky: s.milky, bloom: .3 + (st.pulse ?? 0) * .16, shock: st.shock ?? [0, 0, 0], shockA: st.shockA ?? 0, rays: s.rays ?? 0, aber: s.aber ?? 0, heart: [s.cx, 1 - s.cy], veil: s.veil, veilW: s.veilW, aurA: st.aurA, aurB: st.aurB });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};
