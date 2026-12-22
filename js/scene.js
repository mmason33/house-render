// Builds the existing property: ground, house, patio, block wall, trees, sky, sun.
(() => {
const S = window.SITE, T = THREE;
T.ColorManagement.enabled = true;
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}
const lineDist = (x, z, pts, closed) => {
  let d = 1e9; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) d = Math.min(d, segDist(x, z, pts[i], pts[(i + 1) % pts.length]));
  return d;
};
const inside = (x, z, p) => {
  let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
};
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
// Ground height at any point
function ground(x, z) {
  const W = S.wall, H = S.hill;
  let y = -0.12;
  if (x < W.face - 0.6) {
    const up = x > H.toe ? H.h0 : x > H.crest ? lerp(H.h0, H.h1, (H.toe - x) / (H.toe - H.crest))
      : H.h1 + (1 - Math.exp((x - H.crest) / 60)) * 14;
    // the bank tapers off past each end of the block wall
    const taper = smooth(150, W.z1 - 4, z) * smooth(-115, W.z0 + 20, z);
    const pastEnd = z > W.z1 || z < W.z0 ? smooth(W.face, W.face - 26, x) : 1;
    y += up * taper * pastEnd;
  } else if (!inside(x, z, S.clearing)) {
    const d = lineDist(x, z, S.clearing, true);
    y -= Math.min(d * 0.32, 20 + d * 0.05) * smooth(-47, -20, x);
    if (z < -60) y = Math.max(y, -4 - d * 0.02);
  }
  if (z < -45) y -= 3.4 * smooth(10, 46, x) * smooth(-45, -78, z); // falls away past the flower bed (photo)
  return y;
}

function canvasTex(w, h, draw, rx, ry, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (srgb) t.encoding = T.sRGBEncoding; return t;
}
const speck = (g, w, h, n, cols, r0, r1, a = 1) => {
  g.globalAlpha = a;
  for (let i = 0; i < n; i++) { g.fillStyle = cols[rnd() * cols.length | 0]; const r = lerp(r0, r1, rnd()); g.beginPath(); g.ellipse(rnd() * w, rnd() * h, r, r * lerp(.5, 1, rnd()), rnd() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
};
const tex = {
  stucco: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c4c6c5'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#d6d8d7', '#b2b4b3', '#cfd1d0'], .6, 1.8, .7); }, .25, .25),
  stamped: canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6f6d69'; g.fillRect(0, 0, w, h); const u = 64, used = {};
    const cols = ['#b7b2a9', '#aca79e', '#c0bbb2', '#a39f98', '#b1aba0'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (!used[x + ',' + y]) {
      let a = 1 + (rnd() * 2 | 0), b = 1 + (rnd() * 2 | 0); if (x + a > 8) a = 1; if (y + b > 8) b = 1;
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) if (used[(x + i) + ',' + (y + j)]) { a = 1; b = 1; }
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) used[(x + i) + ',' + (y + j)] = 1;
      g.fillStyle = cols[rnd() * 5 | 0]; g.fillRect(x * u + 1.5, y * u + 1.5, a * u - 3, b * u - 3);
    }
    speck(g, w, h, 500, ['#8f8b85', '#cbc6bd'], 1, 12, .12);
  }, 1 / 6, 1 / 6),
  leaf: canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); speck(g, w, h, 1500, ['#7d7d7d', '#9b9b9b', '#c4c4c4', '#efefef', '#fff'], 3, 7); }, 5, 3),
  noise: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#fff', '#b4b4b4', '#cfcfcf', '#f1f1f1'], .5, 3, .7);
    g.globalAlpha = .5; for (let i = 0; i < 2600; i++) { g.strokeStyle = rnd() > .5 ? '#fff' : '#a8a8a8'; const x = rnd() * w, y = rnd() * h, a = rnd() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } }, 1, 1),
  block: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#5d5b57'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 2; r++) for (let i = -1; i < 3; i++) { const x = i * 256 + (r ? 128 : 0), y = r * 128; g.fillStyle = ['#b5b2ab', '#aeaba4', '#bab7b0'][(i + r + 3) % 3]; g.fillRect(x + 4, y + 4, 248, 120); }
    speck(g, w, h, 1600, ['#8e8b85', '#cdcac4', '#a09d97'], 1, 7, .35); }, 1, 1),
  shingle: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6b5b55'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) { g.fillStyle = ['#786660', '#6d5d57', '#82706a', '#63544f'][rnd() * 4 | 0]; g.fillRect(x * 32 - (y % 2) * 16, y * 16 + 1, 31, 14); } }, .2, .2),
  ledger: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#4b433b'; g.fillRect(0, 0, w, h); for (let y = 0; y < 10; y++) { let x = -rnd() * 60; while (x < w) { const l = 40 + rnd() * 90; g.fillStyle = ['#a8947b', '#8f8172', '#c0ab8e', '#7c7167', '#b39d80', '#9b8a78'][rnd() * 6 | 0]; g.fillRect(x + 1, y * 25.6 + 1, l - 2, 23.6); x += l; } } speck(g, w, h, 900, ['#fff', '#322b24'], .5, 3, .14); }, .25, .5),
};
const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o));

// Lets a rectangle (the pool) be cut out of any surface
const hole = { c: { value: new T.Vector2() }, r: { value: new T.Vector2(1, 0) }, h: { value: new T.Vector2(1, 1) } };
const cut = (m) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.hC = hole.c; s.uniforms.hR = hole.r; s.uniforms.hH = hole.h;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vWxz;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvWxz=(modelMatrix*vec4(transformed,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec2 hC,hR,hH;varying vec2 vWxz;\nvoid main() {\nvec2 q=vWxz-hC;q=vec2(q.x*hR.x+q.y*hR.y,-q.x*hR.y+q.y*hR.x);if(abs(q.x)<hH.x&&abs(q.y)<hH.y)discard;');
  }; return m;
};
// Box whose texture is mapped in feet
function box(w, h, d, mat, x, y, z, parent) {
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) uv.setXY(f * 4 + i, uv.getX(f * 4 + i) * dims[f][0], uv.getY(f * 4 + i) * dims[f][1]);
  const m = new T.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m;
}

function build(scene) {
  const out = {};
  // ground
  const N = 190, X0 = -190, X1 = 170, Z0 = -170, Z1 = 230;
  const geo = new T.PlaneGeometry(1, 1, N, N), p = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(p.count * 3);
  // finer cells near the house, coarser far away
  const warp = (t, a, b, c) => { const s = t * 2 - 1, k = .35 * s + .65 * s * s * s; return c + (k < 0 ? k * (c - a) : k * (b - c)); };
  for (let i = 0; i < p.count; i++) {
    let x = warp(p.getX(i) + .5, X0, X1, S.wall.face), z = warp(p.getY(i) + .5, Z0, Z1, 40);
    p.setXYZ(i, x, ground(x, z), z); uv.setXY(i, x / 14, z / 14);
  }
  const idx = geo.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const gmat = cut(std({ vertexColors: true, map: tex.noise, roughness: 1 }));
  const gm = new T.Mesh(geo, gmat); gm.receiveShadow = true; scene.add(gm); out.ground = gm;
  const C = (h) => new T.Color(h);
  const pal = { straw: C('#d3b473'), straw2: C('#c09c5c'), dirt: C('#b17a4d'), pale: C('#cbbb9b'), gravel: C('#a9a297'), wood: C('#6d6242'), lawn: C('#6f9440'), lawn2: C('#5d8236') };
  out.paint = (lawn) => {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), n = noise(x / 9, z / 9) * .65 + noise(x / 3 + 40, z / 3) * .35, c = new T.Color();
      if (x < S.wall.face - 1) { c.copy(pal.straw).lerp(pal.dirt, smooth(.3, .7, n)); c.lerp(pal.pale, smooth(.66, .8, noise(x / 6 + 9, z / 11)) * .7); }
      else if (z < -46 && x > 20) c.copy(pal.straw).lerp(pal.dirt, .35 + n * .4);
      else if (x < -1 && z < 11 + n * 7 || z < -12) c.copy(pal.gravel);
      else if (lawn) c.copy(pal.lawn).lerp(pal.lawn2, n);
      else c.copy(pal.straw).lerp(pal.straw2, n * .8).lerp(pal.dirt, smooth(.55, .8, n) * .5);
      if (!inside(x, z, S.clearing)) c.lerp(pal.wood, smooth(0, 10, lineDist(x, z, S.clearing, true)));
      c.toArray(col, i * 3);
    }
    geo.attributes.color.needsUpdate = true;
  };
  out.paint(false);

  // patio, with its smooth border band
  const pm = cut(std({ map: tex.stamped })), band = cut(std({ color: '#b9b4ab' })); const P = S.patio;
  box(P.x - 3, .5, P.z - 1.5, pm, P.x / 2, -.2, P.z / 2 - .75, scene);
  box(P.x, .49, 1.5, band, P.x / 2, -.2, P.z - .75, scene);
  for (const x of [.75, P.x - .75]) box(1.5, .49, P.z - 1.5, band, x, -.2, P.z / 2 - .75, scene);

  // block retaining wall
  const W = S.wall, bt = tex.block.clone(); bt.needsUpdate = true; bt.repeat.set(1 / 8, 1 / 5.1);
  box(W.t, W.h, W.z1 - W.z0, std({ map: bt }), W.face - W.t / 2, W.h / 2 - .1, (W.z0 + W.z1) / 2, scene);

  house(scene, out); Front.grounds(scene); trees(scene); fence(scene);
  return out;
}

function house(scene, out) {
  const H = { ...S.house, z0: S.front.z }, A = { ...S.annex, z0: S.front.annexStep }, g = new T.Group(); scene.add(g);
  const st = std({ map: tex.stucco, color: '#c6cfcb' }), trim = std({ color: '#efece4' }), roof = std({ map: tex.shingle, side: T.DoubleSide });
  const glass = new T.MeshStandardMaterial({ color: '#31474c', roughness: .08, metalness: .6, envMapIntensity: 1.2, emissive: '#ffbf73', emissiveIntensity: 0 }); out.glass = glass;
  const w = H.x1 - H.x0, d = H.z1 - H.z0, cx = (H.x0 + H.x1) / 2, cz = (H.z0 + H.z1) / 2;
  box(w, H.eave + .3, d, st, cx, H.eave / 2, cz, g);
  // hip roof with 2 ft overhang
  const o = 2, y = H.eave, a = [H.x0 - o, y, H.z1 + o], b = [H.x1 + o, y, H.z1 + o], c = [H.x1 + o, y, H.z0 - o], e = [H.x0 - o, y, H.z0 - o], hw = w / 2 + o;
  const r1 = [cx, H.ridge, H.z1 + o - hw], r2 = [cx, H.ridge, H.z0 - o + hw], tri = [a, b, r1, b, c, r2, b, r2, r1, c, e, r2, e, a, r1, e, r1, r2];
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(tri.flat(), 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(tri.flatMap(v => [v[0], v[2]]), 2)); rg.computeVertexNormals();
  const rm = new T.Mesh(rg, roof); rm.castShadow = true; g.add(rm);
  box(w + 2 * o + .2, .55, .35, trim, cx, y - .1, H.z1 + o, g); box(w + 2 * o + .2, .55, .35, trim, cx, y - .1, H.z0 - o, g);
  for (const x of [H.x0 - o, H.x1 + o]) box(.35, .55, d + 2 * o, trim, x, y - .1, cz, g);
  box(w + 2 * o, .15, d + 2 * o, std({ color: '#d9d6ce' }), cx, y - .3, cz, g);
  box(.3, H.eave, .3, trim, H.x0 + .5, H.eave / 2, .2, g);
  // back windows: frame, glass, mullions
  const win = (x0, x1, y0, y1, side) => {
    const ww = x1 - x0, hh = y1 - y0, q = new T.Group(); g.add(q);
    box(ww + .5, hh + .5, .12, trim, 0, 0, 0, q); box(ww, hh, .1, glass, 0, 0, .06, q);
    if (ww > 5) for (const k of [-.26, .26]) box(.18, hh, .12, trim, ww * k, 0, .08, q); else if (hh > ww) box(ww, .18, .12, trim, 0, 0, .08, q); else box(.18, hh, .12, trim, 0, 0, .08, q);
    if (side !== undefined) { q.rotation.y = -Math.PI / 2; q.position.set(side - .05, (y0 + y1) / 2, (x0 + x1) / 2); } else q.position.set((x0 + x1) / 2, (y0 + y1) / 2, H.z1 + .05);
  };
  S.windows.forEach(v => win(...v)); 
  const [s0, s1, s2, s3] = S.slider; box(s1 - s0 + .5, s3 - s2 + .4, .12, trim, (s0 + s1) / 2, (s2 + s3) / 2, .05, g); box(s1 - s0, s3 - s2, .1, glass, (s0 + s1) / 2, (s2 + s3) / 2, .12, g); box(.25, s3 - s2, .14, trim, (s0 + s1) / 2, (s2 + s3) / 2, .16, g);
  win(-9.5, -2.5, 3.6, 7.1, H.x0); win(-5, -2, 12.6, 17.4, H.x0); win(-23, -18, 13.5, 17.4, H.x0);
  const lamp = std({ color: '#e8dcc0', emissive: '#ffc27d', emissiveIntensity: 0 }); out.lampGlass = lamp; Front.house(g, out, { st, trim, roof, glass, lamp });
  // wall lights
  out.lamps = [];
  for (const [x, yy, z] of [[16.3, 7.6, .35], [-7.5, 7.4, A.z1 + .35]]) { box(.35, 1, .35, std({ color: '#26231f' }), x, yy, z, g); const l = new T.PointLight('#ffc27d', 0, 40, 2); l.position.set(x, yy, z + .8); g.add(l); out.lamps.push(l); }
  // single-storey garage wing with sloped roof
  const sh = new T.Shape(); sh.moveTo(A.x0, -.1); sh.lineTo(A.x1, -.1); sh.lineTo(A.x1, A.high); sh.lineTo(A.x0, A.low); sh.closePath();
  const ag = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: A.z1 - A.z0, bevelEnabled: false }), st); ag.position.z = A.z0; ag.castShadow = ag.receiveShadow = true; g.add(ag);
  const L = Math.hypot(A.x1 - A.x0 + 2, A.high - A.low), an = Math.atan2(A.high - A.low, A.x1 - A.x0), rf = box(L, .4, A.z1 - A.z0 + 3, roof, (A.x0 + A.x1) / 2 - 1, (A.high + A.low) / 2 + .1, (A.z0 + A.z1) / 2, g); rf.rotation.z = an;
  const fa = box(L, .7, .3, trim, (A.x0 + A.x1) / 2 - 1, (A.high + A.low) / 2 + .05, A.z1 + 1.55, g); fa.rotation.z = an;
  box(3.4, 7.1, .15, trim, -11.5, 3.5, A.z1 + .05, g); box(3, 6.8, .15, std({ color: '#d8dad9' }), -11.5, 3.4, A.z1 + .1, g); box(.3, .15, .3, std({ color: '#8c8c8c', metalness: .8, roughness: .3 }), -10.4, 3.2, A.z1 + .25, g);
}

function fence(scene) { // black metal fence round the yard, the gate line to the block wall, and the planters
  const m = std({ color: '#17181a', metalness: .5, roughness: .5 }), run = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .55), im = new T.InstancedMesh(new T.BoxGeometry(.07, 4, .07), m, n), M = new T.Matrix4();
    for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); im.setMatrixAt(i, M.makeTranslation(x, ground(x, z) + 2, z)); } scene.add(im);
    for (const y of [.6, 3.7]) { const b = box(L, .12, .12, m, (x0 + x1) / 2, (ground(x0, z0) + ground(x1, z1)) / 2 + y, (z0 + z1) / 2, scene); b.rotation.y = -Math.atan2(z1 - z0, x1 - x0); }
  };
  for (const line of [S.fence, S.gate]) for (let i = 1; i < line.length; i++) run(...line[i - 1], ...line[i]);
  const steel = std({ color: '#8d9494', metalness: .55, roughness: .5 }), leafy = std({ color: '#5f7d3c' }), bloom = ['#b0476a', '#e4b83d', '#8a62b8'].map(color => std({ color }));
  for (const [x, z, len, deg] of S.planters) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = deg * Math.PI / 180; scene.add(g);
    box(len - 3, 2, 3, steel, 0, .9, 0, g);
    for (const s of [-1, 1]) { const end = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 2, 20), steel); end.position.set(s * (len / 2 - 1.5), .9, 0); end.castShadow = true; g.add(end); }
    for (let i = 0; i < 12; i++) { const r = lerp(.3, .55, hash(i, len + z)), p = new T.Mesh(new T.IcosahedronGeometry(r, 0), i % 3 ? leafy : bloom[(i / 3 | 0) % 3]); p.position.set(lerp(-len / 2 + .8, len / 2 - .8, i / 11), 2.05, (hash(i + 7, z) - .5) * 1.6); p.castShadow = true; g.add(p); }
  }
}

function trees(scene) {
  const blob = new T.IcosahedronGeometry(1, 1), bp = blob.attributes.position;
  const jit = {}; for (let i = 0; i < bp.count; i++) { const k = [bp.getX(i), bp.getY(i), bp.getZ(i)].map(v => v.toFixed(2)).join(); const s = jit[k] = jit[k] || lerp(.82, 1.16, rnd()); bp.setXYZ(i, bp.getX(i) * s, bp.getY(i) * s, bp.getZ(i) * s); } blob.computeVertexNormals();
  const cone = new T.ConeGeometry(1, 1, 7, 1), trunk = new T.CylinderGeometry(.6, 1, 1, 6);
  const oak = [], pine = [], tr = []; let tries = 0, n = 0;
  while (n < 330 && tries++ < 9000) {
    const x = lerp(-165, 135, rnd()), z = lerp(-120, 205, rnd()); if (inside(x, z, S.clearing)) continue;
    const d = lineDist(x, z, S.clearing, true); if (d < (x > -20 && z > -20 ? 11 : 3) || rnd() < d / 170) continue; // the graded bank is bare
    if (z < -70 && x > -30) { if (rnd() < .75) continue; }           // street side is open
    const y = ground(x, z), s = lerp(.8, 1.25, rnd()), had = [oak.length, pine.length, tr.length]; n++;
    if (rnd() < .23) { const h = 52 * s, r = 8.5 * s; tr.push([x, y + h * .25, z, .9, h * .5, .9]); for (let k = 0; k < 6; k++) pine.push([x, y + h * (.3 + k * .125), z, r * (1 - k * .15), h * .22, r * (1 - k * .15)]); }
    else { const h = 25 * s; tr.push([x, y + h * .3, z, .7, h * .6, .7]); for (let k = 0; k < 13; k++) { const a = k * 2.4 + rnd(), t = k / 12, q = lerp(7.5, 2, t) * lerp(.5, 1.1, rnd()) * s, r = lerp(2.9, 4.6, rnd()) * s; oak.push([x + Math.cos(a) * q, y + h * lerp(.3, 1, t), z + Math.sin(a) * q, r, r * .8, r]); } }
    if (Front.open(x, z)) [oak, pine, tr].forEach((a, i) => a.length = had[i]);
  }
  const put = (g, m, a, cols) => {
    const im = new T.InstancedMesh(g, m, a.length), o = new T.Object3D(), c = new T.Color(); a.forEach((v, i) => { o.position.set(v[0], v[1], v[2]); o.scale.set(v[3], v[4], v[5]); o.rotation.set(0, rnd() * 6, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(cols[rnd() * cols.length | 0])); });
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  };
  const leaf = std({ map: tex.leaf, alphaTest: .5, side: T.DoubleSide, roughness: 1 });
  put(blob, leaf, oak, ['#75834a', '#68783d', '#838d55', '#5b6b38', '#8c9460']); put(cone, leaf, pine, ['#4c6540', '#587046', '#435936']); put(trunk, std({ color: '#ffffff' }), tr, ['#5a4636', '#4a3a2e']);
}

// Real sun position for this spot. month 0-11, hour = local clock time
function sun(month, hour) {
  const D = Math.PI / 180, day = month * 30.4 + 21, dec = 23.44 * Math.sin((day - 81) * 360 / 365 * D), dst = month > 1 && month < 10 ? 1 : 0;
  const ha = (hour - dst - 12.05) * 15, sa = Math.sin(S.lat * D) * Math.sin(dec * D) + Math.cos(S.lat * D) * Math.cos(dec * D) * Math.cos(ha * D), alt = Math.asin(sa);
  let az = Math.acos(clamp((Math.sin(dec * D) - sa * Math.sin(S.lat * D)) / (Math.cos(alt) * Math.cos(S.lat * D)), -1, 1)); if (ha > 0) az = 2 * Math.PI - az;
  const ax = S.azX * D; return { alt: alt / D, dir: new T.Vector3(Math.cos(az - ax) * Math.cos(alt), sa, Math.cos(az - ax - Math.PI / 2) * Math.cos(alt)) };
}
window.Yard = { build, ground, inside, lineDist, tex, std, box, cut, hole, sun, lerp, clamp, smooth, canvasTex, speck, rnd };
})();
