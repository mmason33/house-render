// Builds the proposed pool and backyard extras from a plain design object.
(() => {
const T = THREE, { tex, std, box, cut, hole, lerp, clamp, canvasTex, speck, rnd } = window.Yard;
const WATER = { // water look by plaster colour: floor, water tint
  white: ['#e8f1ef', '#4fc3d6'], blue: ['#7fa9bd', '#1f7fae'], dark: ['#3c5566', '#123e63'], green: ['#8fa796', '#2c8f86'] };
const DECK = { match: null, travertine: '#d6c6a8', grey: '#9d9d9b', sand: '#c8b08a' };
const LIGHT = { white: '#cfeaff', blue: '#2a6bff', green: '#22ff6a', purple: '#a63bff', red: '#ff3b3b' };
const caustic = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const pts = [...Array(34)].map(() => [rnd() * w, rnd() * h]), im = g.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 1e9, b = 1e9; for (const q of pts) { let dx = Math.abs(x - q[0]), dy = Math.abs(y - q[1]); dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); const d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const v = Math.pow(clamp(1 - (b - a) / 11, 0, 1), 2.4) * 255, i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; }
  g.putImageData(im, 0, 0);
}, 1 / 9, 1 / 9);
const ripple = canvasTex(256, 256, (g, w, h) => {
  const im = g.getImageData(0, 0, w, h), H = (x, y) => { let s = 0; for (const [a, b, p, k] of [[3, 2, 0, 1], [-2, 5, 1.7, .8], [6, -3, 4, .5], [7, 6, 2, .4], [-9, 4, 5, .3], [11, -8, .6, .22]]) s += k * Math.sin((a * x / w + b * y / h) * 2 * Math.PI + p); return s; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; im.data[i] = 128 + (H(x - 1, y) - H(x + 1, y)) * 210; im.data[i + 1] = 128 + (H(x, y - 1) - H(x, y + 1)) * 210; im.data[i + 2] = 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
}, 1 / 12, 1 / 12, false);
const tile = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#1c2a33'; g.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { g.fillStyle = ['#2b4b5c', '#35586a', '#223e4e', '#3d6273'][rnd() * 4 | 0]; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } }, .5, 2);

function planeUV(w, d) { const g = new T.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * d); return g; }

function build(d) {
  const root = new T.Group(); root.position.set(d.x, 0, d.z); root.rotation.y = -d.rot * Math.PI / 180;
  const L = d.len, W = d.wid, D = d.depth, hl = L / 2, hw = W / 2, wl = -.35, out = { root, lights: [], falls: [] };
  const [floorC, waterC] = WATER[d.finish];
  hole.c.value.set(d.x, d.z); hole.r.value.set(Math.cos(d.rot * Math.PI / 180), Math.sin(d.rot * Math.PI / 180)); hole.h.value.set(hl + .02, hw + .02);
  const shell = std({ color: floorC, roughness: .8, emissive: '#bfefff', emissiveMap: caustic, emissiveIntensity: .35, side: T.DoubleSide }); out.shell = shell;
  // floor: 3.5 ft at the shelf end sloping to full depth
  const shelf = d.shelf ? 6.5 : 0, xs = [-hl, hl - shelf - L * .3, hl - shelf], ys = [-D, -D * .9, -3.5];
  if (D < 4) ys.fill(-D);
  const quad = (a, b, c, e, m = shell) => { const g = new T.BufferGeometry(); const v = [a, b, c, a, c, e]; g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); const wall = Math.abs(a[0] - c[0]) < .01 ? 0 : Math.abs(a[2] - c[2]) < .01 ? 2 : 1; g.setAttribute('uv', new T.Float32BufferAttribute(v.flatMap(p => wall === 0 ? [p[2], p[1]] : wall === 2 ? [p[0], p[1]] : [p[0], p[2]]), 2)); g.computeVertexNormals(); const q = new T.Mesh(g, m); q.receiveShadow = true; root.add(q); return q; };
  for (let i = 0; i < 2; i++) quad([xs[i], ys[i], -hw], [xs[i], ys[i], hw], [xs[i + 1], ys[i + 1], hw], [xs[i + 1], ys[i + 1], -hw]);
  if (shelf) { quad([xs[2], -1.1, -hw], [xs[2], -1.1, hw], [hl, -1.1, hw], [hl, -1.1, -hw]); quad([xs[2], ys[2], -hw], [xs[2], ys[2], hw], [xs[2], -1.1, hw], [xs[2], -1.1, -hw]); }
  quad([-hl, -D, -hw], [hl, -D, -hw], [hl, .1, -hw], [-hl, .1, -hw]); quad([-hl, -D, hw], [hl, -D, hw], [hl, .1, hw], [-hl, .1, hw]);
  quad([-hl, -D, -hw], [-hl, -D, hw], [-hl, .1, hw], [-hl, .1, -hw]); quad([hl, -D, -hw], [hl, -D, hw], [hl, .1, hw], [hl, .1, -hw]);
  // steps in the shallow end
  for (let i = 0; i < 3; i++) box(1.2, .9, shelf ? 5 : W * .6, shell, hl - shelf - .6 - i * 1.2, -1.5 - i * .75, 0, root);
  // waterline tile
  const tm = std({ map: tile, roughness: .25 }); for (const s of [-1, 1]) { box(L, .55, .06, tm, 0, -.2, s * (hw - .03), root); box(.06, .55, W, tm, s * (hl - .03), -.2, 0, root); }
  // coping
  const cop = std({ color: '#d9ceb6', roughness: .75 }); for (const s of [-1, 1]) { box(L + 2, .2, 1, cop, 0, .16, s * (hw + .5), root); box(1, .2, W, cop, s * (hl + .5), .16, 0, root); }
  // deck
  if (d.deck > 0) {
    const col = DECK[d.deckFinish], dm = cut(std(col ? { color: col, map: d.deckFinish === 'travertine' ? tex.stamped : null, roughness: .85 } : { map: tex.stamped })), k = d.deck + 1;
    const dg = box(L + 2 * k, .4, W + 2 * k, dm, 0, -.13, 0, root); dg.castShadow = false;
  }
  // water
  const wm = new T.MeshPhysicalMaterial({ color: waterC, transparent: true, opacity: d.finish === 'dark' ? .8 : .62, roughness: .05, metalness: 0, normalMap: ripple, normalScale: new T.Vector2(.22, .22), envMapIntensity: 1.1, depthWrite: false }); out.water = wm; out.ripple = ripple; out.caustic = caustic;
  const wat = new T.Mesh(planeUV(L, W), wm); wat.position.y = wl; wat.renderOrder = 2; root.add(wat);
  const stone = std({ map: tex.ledger });
  const fallM = new T.MeshStandardMaterial({ color: '#dff4fb', transparent: true, opacity: .55, roughness: .2, side: T.DoubleSide, depthWrite: false });
  const fall = (w, x, y0, y1, z, s) => { const g = new T.PlaneGeometry(w, 1, 1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i); p.setXYZ(i, p.getX(i), lerp(y0, y1, t * t), z + s * Math.sqrt(t) * .1 + s * t * .8); } g.computeVertexNormals(); const m = new T.Mesh(g, fallM); m.position.x = x; m.renderOrder = 3; root.add(m); };
  // raised wall along the yard side
  if (d.wall > 0) { const h = d.wall; box(L, h + .3, 1.4, stone, 0, h / 2, hw + .7, root); box(L + .5, .22, 1.9, cop, 0, h + .2, hw + .7, root); for (let i = 0; i < d.falls; i++) { const x = (i - (d.falls - 1) / 2) * L / Math.max(2, d.falls); box(2.3, .15, .3, std({ color: '#777', metalness: .8, roughness: .3 }), x, h - .15, hw - .05, root); fall(2, x, h - .2, wl, hw - .15, -1); } }
  // raised spa set into the house-side corner
  if (d.spa) {
    const s = 7.5, cx = -hl + s / 2, cz = -hw + s / 2 - 2, h = 1.5, g = new T.Group(); g.position.set(cx, 0, cz); root.add(g);
    box(s, D + h, .8, stone, 0, (h - D) / 2, s / 2 - .4, g); box(s, D + h, .8, stone, 0, (h - D) / 2, -s / 2 + .4, g); for (const q of [-1, 1]) box(.8, D + h, s - 1.6, stone, q * (s / 2 - .4), (h - D) / 2, 0, g);
    box(s - 1.6, .3, s - 1.6, shell, 0, -2, 0, g); box(s - 1.6, .3, 1.4, shell, 0, -.4, -s / 2 + 1.5, g);
    const sw = new T.Mesh(planeUV(s - 1.6, s - 1.6), wm); sw.position.y = h - .3; sw.renderOrder = 2; g.add(sw);
    for (const q of [-1, 1]) box(1.2, .22, s, cop, q * (s / 2 - .4), h + .1, 0, g); box(s, .22, 1.2, cop, 0, h + .1, -s / 2 + .4, g); for (const q of [-1, 1]) box(s / 2 - 1.2, .22, 1.2, cop, q * (s / 4 + .6), h + .1, s / 2 - .4, g);
    fall(2.4, cx, h - .15, wl, cz + s / 2, 1);
    const l = new T.PointLight(LIGHT[d.light], 0, 14, 2); l.position.set(0, .2, 0); g.add(l); out.lights.push(l);
  }
  for (const x of [-.3, .3]) { const l = new T.PointLight(LIGHT[d.light], 0, 34, 1.6); l.position.set(L * x, -1.7, hw - 1.5); root.add(l); out.lights.push(l); }
  out.glow = LIGHT[d.light];
  return out;
}

const seam = canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#4a3f3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a5c55'; g.fillRect(0, 0, 9, h); g.fillStyle = '#2c2522'; g.fillRect(9, 0, 7, h); }, 1, 1);
// The gazebo that is already on the patio
function gazebo(d, g, out) {
  const G = window.SITE.gazebo, q = new T.Group(), cz = window.SITE.patio.z - d.gaz - G.d / 2; q.position.set(G.x, .05, cz); g.add(q);
  const frame = std({ color: '#4b3f38', roughness: .55, metalness: .3 }), roof = std({ map: seam, roughness: .42, metalness: .45, side: T.DoubleSide }), cloth = std({ color: '#a07a4c', side: T.DoubleSide });
  const hw = G.w / 2, hd = G.d / 2, px = hw - .5, pz = hd - .5;
  const tier = (a, b, y0, c, e, y1) => { // sloped roof band from an a x b rectangle up to c x e
    const P = [], U = [], face = (p, r, s, t, ax) => { for (const v of [p, r, s, p, s, t]) { P.push(...v); U.push(v[ax] / 1.05, v[1]); } };
    face([-a, y0, b], [a, y0, b], [c, y1, e], [-c, y1, e], 0); face([a, y0, -b], [-a, y0, -b], [-c, y1, -e], [c, y1, -e], 0); face([a, y0, b], [a, y0, -b], [c, y1, -e], [c, y1, e], 2); face([-a, y0, -b], [-a, y0, b], [-c, y1, e], [-c, y1, -e], 2);
    const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(P, 3)); m.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); m.computeVertexNormals(); const o = new T.Mesh(m, roof); o.castShadow = o.receiveShadow = true; q.add(o); };
  tier(hw, hd, G.eave, 4.9, 1.7, G.mid); tier(5.5, 2.2, G.mid + .15, 3.7, .05, G.top);
  for (const s of [-1, 1]) { box(G.w, .5, .3, frame, 0, G.eave - .2, s * (hd - .15), q); box(.3, .5, G.d, frame, s * (hw - .15), G.eave - .2, 0, q); box(11, .3, .2, frame, 0, G.mid + .05, s * 2.2, q); box(.2, .3, 4.4, frame, s * 5.5, G.mid + .05, 0, q); }
  for (const x of [-px, 0, px]) for (const s of [-1, 1]) {
    const z = s * pz; box(.42, G.eave - .3, .42, frame, x, (G.eave - .3) / 2, z, q); box(1, .06, 1, frame, x, .04, z, q);
    for (const k of x ? [-Math.sign(x)] : [-1, 1]) { const u = new T.Mesh(new T.CylinderGeometry(.85, .34, 3.7, 9, 1, true), cloth), v = new T.Mesh(new T.CylinderGeometry(.34, .58, 2.7, 9, 1, true), cloth); u.position.set(x + k * .42, 5.05, z); v.position.set(x + k * .32, 1.85, z); for (const m of [u, v]) { m.scale.z = .5; m.castShadow = true; q.add(m); } }
  }
  if (d.gazLights) { const bulb = new T.MeshBasicMaterial({ color: '#ffdca0' }), sg = new T.SphereGeometry(.12, 6, 5); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const b = new T.Mesh(sg, bulb); b.position.set(lerp(-px, px, i / 14), 6.7 - Math.sin(i / 14 * Math.PI * 4) ** 2 * .35, s * (pz - .3)); q.add(b); }
    const l = new T.PointLight('#ffc680', 0, 34, 2); l.position.set(0, 6, 0); l.userData.k = 1.5; q.add(l); out.lights.push(l); }
}

// Winding slate path: patio side -> between patio and pool -> sitting circle out in the yard.
// It bends around the pool and deck wherever they are moved.
function slatePath(d, g, out, [ex, ez]) {
  let seed = 77; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, P = window.SITE.patio;
  const a = d.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), half = 1.9, edge = d.deck > 0 ? d.deck + 1 : 1;
  const toPool = (x, z) => [(x - d.x) * c + (z - d.z) * s, -(x - d.x) * s + (z - d.z) * c];
  const blocked = (x, z, pad = 0) => { const [u, v] = toPool(x, z); return Math.abs(u) < d.len / 2 + edge + pad && Math.abs(v) < d.wid / 2 + edge + pad || x > -pad && x < P.x + pad && z > -pad && z < P.z + pad; };
  const around = ([x, z]) => { const [u, v] = toPool(x, z), U = d.len / 2 + edge + half + .6, V = d.wid / 2 + edge + half + .6; if (Math.abs(u) >= U || Math.abs(v) >= V) return [x, z];
    const [p, q] = U - Math.abs(u) < V - Math.abs(v) ? [Math.sign(u) * U || U, v] : [u, Math.sign(v) * V || V]; return [d.x + p * c - q * s, d.z + p * s + q * c]; };
  const end = d.firepit ? 7.4 : 4.6, way = [[1, 7], [-4, 11], [-7, 18], [-3.8, 25], [-7, 32], [-3.5, 39], [-7, 45]].filter(([x, z]) => z < ez - 6).map(p => [p, around(p)]).filter(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 4).map(p => p[1]), last = way[way.length - 1] || [0, 7], far = Math.hypot(ex - last[0], ez - last[1]) || 1;
  if (!way.length) way.push(last);
  way.push([ex + (last[0] - ex) * end / far, ez + (last[1] - ez) * end / far]);
  const curve = new T.CatmullRomCurve3(way.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(curve.getLength() / 1.6);
  const pos = [], col = [], tones = ['#5c6870', '#6b7780', '#4d5960', '#6a6675', '#5f7068', '#7d6f63'].map(h => new T.Color(h));
  const stone = (q) => { // rounded slab from a rough outline, 1.5 in proud of the soil
    const m = q.reduce((r, p) => [r[0] + p[0] / q.length, r[1] + p[1] / q.length], [0, 0]); if (blocked(...m, .5)) return;
    const o = q.map(p => [lerp(m[0], p[0], .9), lerp(m[1], p[1], .9)]), r = o.flatMap((p, i) => { const b = o[(i + o.length - 1) % o.length], e = o[(i + 1) % o.length]; return [b, e].map(w => { const t = .16 + rand() * .12; return [lerp(p[0], w[0], t), lerp(p[1], w[1], t)]; }); });
    const tone = tones[rand() * tones.length | 0].clone().multiplyScalar(.85 + rand() * .35), y = .03 + rand() * .03;
    r.forEach((p, i) => { const e = r[(i + 1) % r.length]; pos.push(m[0], y, m[1], p[0], y, p[1], e[0], y, e[1], p[0], y, p[1], p[0], -.2, p[1], e[0], -.2, e[1], p[0], y, p[1], e[0], -.2, e[1], e[0], y, e[1]); for (let k = 0; k < 9; k++) col.push(tone.r, tone.g, tone.b); });
  };
  const rows = [...Array(n + 1)].map((_, i) => { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); return [-1, -.34, .34, 1].map(k => { const w = k * half + (rand() - .5) * .55, f = (rand() - .5) * .7; return [p.x - t.z * w + t.x * f, p.z + t.x * w + t.z * f]; }); });
  for (let i = 0; i < n; i++) { const A = rows[i], B = rows[i + 1], joined = rand() * 4 | 0; for (let j = 0; j < 3; j++) { const k = joined === j && j < 2 ? j + 2 : j + 1; stone([A[j], A[k], B[k], B[j]]); if (k === j + 2) j++; } }
  if (!d.firepit) for (const [r0, r1, m] of [[0, 1.5, 5], [1.5, 3, 9], [3, 4.5, 13]]) { if (!r0) { stone([...Array(m)].map((_, i) => [ex + Math.cos(i / m * 6.283) * r1, ez + Math.sin(i / m * 6.283) * r1])); continue; } for (let i = 0; i < m; i++) { const q = (r, k) => [ex + Math.cos(k / m * 6.283 + r0) * r, ez + Math.sin(k / m * 6.283 + r0) * r]; stone([q(r0, i), q(r1, i), q(r1, i + 1), q(r0, i + 1)]); } }
  // a couple of stepping stones across to the pool deck
  const mid = curve.getPointAt(.42), [mu, mv] = toPool(mid.x, mid.z), du = d.len / 2 + edge, dv = d.wid / 2 + edge, near = [Math.min(du, Math.max(-du, mu)), Math.min(dv, Math.max(-dv, mv))], nx = d.x + near[0] * c - near[1] * s, nz = d.z + near[0] * s + near[1] * c, gap = Math.hypot(nx - mid.x, nz - mid.z);
  if (gap < 14) for (let k = half + 1; k < gap; k += 1.9) { const x = lerp(mid.x, nx, k / gap), z = lerp(mid.z, nz, k / gap); stone([[x - .8, z - 1.1], [x + .8, z - .9], [x + .7, z + 1.1], [x - .9, z + 1]]); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const slate = new T.Mesh(geo, std({ vertexColors: true, roughness: .75, side: T.DoubleSide })); slate.receiveShadow = true; g.add(slate);
  // thyme, lavender and little lanterns along the edges
  const tuft = [], iron = std({ color: '#26231f' }), glow = std({ color: '#ffe2ad', emissive: '#ffb65c', emissiveIntensity: 0 }); out.glow.push(glow);
  for (let i = 1; i < n; i++) { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n);
    for (const k of [-1, 1]) for (let j = 0; j < 2; j++) { if (rand() < .3) continue; const w = k * (half + .55 + rand() * .7), x = p.x - t.z * w + (rand() - .5), z = p.z + t.x * w + (rand() - .5), r = .2 + rand() * .32; if (blocked(x, z, r)) continue; tuft.push([x, r * .2, z, r, r * .6, 0]);
      if (rand() > .55) for (let q = 0; q < 9; q++) tuft.push([x + (rand() - .5) * r * 1.6, r * .9 + rand() * .3, z + (rand() - .5) * r * 1.6, .06, .3 + rand() * .22, 1]); }
    if (i % 6 === 3) { const w = (i % 12 === 3 ? 1 : -1) * (half + .5), x = p.x - t.z * w, z = p.z + t.x * w; if (!blocked(x, z, .3)) { box(.1, 1.3, .1, iron, x, .55, z, g); box(.34, .4, .34, glow, x, 1.35, z, g); box(.5, .08, .5, iron, x, 1.6, z, g); } } }
  const plants = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), std({ color: '#ffffff' }), tuft.length), at = new T.Object3D(), hue = new T.Color();
  tuft.forEach(([x, y, z, r, h, flower], i) => { at.position.set(x, y, z); at.scale.set(r, h, r); at.rotation.y = i; at.updateMatrix(); plants.setMatrixAt(i, at.matrix); plants.setColorAt(i, hue.set(flower ? ['#8468b5', '#9a7cc8'][i % 2] : ['#6d8a45', '#7f9a55', '#5b7a3c'][i % 3])); });
  plants.castShadow = true; plants.frustumCulled = false; g.add(plants);
  for (const q of [.3, .75]) { const p = curve.getPointAt(q), l = new T.PointLight('#ffb65c', 0, 22, 2); l.position.set(p.x, 1.8, p.z); l.userData.k = .9; g.add(l); out.lights.push(l); }
}

function extras(d) {
  const g = new T.Group(), wood = std({ color: '#6a4b35' }), dark = std({ color: '#2e2c2a', roughness: .6 }), cream = std({ color: '#efe9db' }), out = { root: g, lights: [], glow: [] };
  const P = window.SITE.patio;
  gazebo(d, g, out);
  const table = new T.Group(); table.position.set(6, .05, 8); g.add(table); box(7, .25, 3.4, std({ color: '#a5835c' }), 0, 2.4, 0, table); for (const x of [-2.8, 2.8]) box(.3, 2.3, 2.6, dark, x, 1.2, 0, table);
  for (const x of [-2, 2]) for (const s of [-1, 1]) { box(1.7, .3, 1.7, dark, x, 1.4, s * 2.7, table); box(1.7, 1.8, .2, dark, x, 2.3, s * 3.5, table); for (const q of [-.7, .7]) box(.12, 1.3, 1.4, dark, x + q, .7, s * 2.7, table); }
  box(.15, 8, .15, cream, 0, 4, 0, table); const um = new T.Mesh(new T.ConeGeometry(4.8, 1.5, 8), cream); um.position.y = 8.2; um.castShadow = true; table.add(um);
  const chair = (c) => { const b = std({ color: '#2f8f9b' }); box(2, .2, 2, b, 0, 1.2, 0, c); const k = box(2, 2.6, .18, b, 0, 2.2, -1, c); k.rotation.x = -.35; for (const q of [-1.05, 1.05]) { box(.35, .15, 2.2, b, q, 2, 0, c); box(.2, 2, .2, b, q, 1, .9, c); } };
  const a = d.rot * Math.PI / 180, free = ([x, z]) => { const u = x - d.x, v = z - d.z; return Math.abs(u * Math.cos(a) + v * Math.sin(a)) > d.len / 2 + d.deck + 9 || Math.abs(-u * Math.sin(a) + v * Math.cos(a)) > d.wid / 2 + d.deck + 9; };
    const [fx, fz] = [[-14, 56], [-13, 20], [-32, 45], [-32, 20], [-20, 75], [-5, 85], [-30, 100]].find(free) || [-32, 5];
  if (d.path) { slatePath(d, g, out, [fx, fz]); if (!d.firepit) for (const s of [-1, 1]) { const c = new T.Group(); c.position.set(fx + s * 2, .05, fz + 1.4); c.rotation.y = Math.PI - s * .35; g.add(c); chair(c); } }
  if (d.firepit) { const f = new T.Group(); f.position.set(fx, 0, fz); g.add(f); const pad = new T.Mesh(new T.CylinderGeometry(7.5, 7.5, .2, 40), std({ color: '#a59c8d' })); pad.receiveShadow = true; pad.position.y = -.02; f.add(pad);
    const ring = new T.Mesh(new T.CylinderGeometry(2, 2.1, 1.5, 20, 1, true), std({ map: tex.ledger, side: T.DoubleSide })); ring.position.y = .75; ring.castShadow = true; f.add(ring); const cap = new T.Mesh(new T.TorusGeometry(1.95, .22, 6, 24), std({ color: '#d9ceb6' })); cap.rotation.x = Math.PI / 2; cap.position.y = 1.5; f.add(cap);
    for (let i = 0; i < 4; i++) { const fl = new T.Mesh(new T.ConeGeometry(.35, 1.3 + rnd() * .6, 6), new T.MeshBasicMaterial({ color: ['#ff9b2e', '#ffc84a'][i % 2] })); fl.position.set(rnd() - .5, 1.7, rnd() - .5); f.add(fl); }
    for (let i = 0; i < 4; i++) { const a = i * 1.35 + .6, c = new T.Group(); c.position.set(Math.cos(a) * 5.4, .1, Math.sin(a) * 5.4); c.rotation.y = -a - Math.PI / 2; f.add(c); chair(c); }
    const l = new T.PointLight('#ff8a30', 0, 30, 2); l.position.set(0, 2.6, 0); l.userData.k = 2; f.add(l); out.lights.push(l); }
  // pieces that follow the pool
  const q = new T.Group(); q.position.set(d.x, 0, d.z); q.rotation.y = -d.rot * Math.PI / 180; g.add(q); const hl = d.len / 2, hw = d.wid / 2, k = Math.max(d.deck, 0) + 1;
  if (d.loungers && d.deck >= 3) for (let i = 0; i < 2; i++) { const c = new T.Group(); c.position.set(hl + 1 + d.deck / 2, .1, (i - .5) * 7.2 + .4); q.add(c); box(2.1, .25, 4.2, cream, 0, 1, .9, c); const b = box(2.1, .25, 2.4, cream, 0, 1.75, -2, c); b.rotation.x = .7; for (const x of [-.8, .8]) for (const z of [-1, 2.6]) box(.15, 1, .15, dark, x, .5, z, c); }
  if (d.fence) { const a = hl + k + .5, b = hw + k + .5, m = std({ color: '#111', transparent: true, opacity: .32, side: T.DoubleSide }), pm = dark; for (const s of [-1, 1]) { box(2 * a, 4, .04, m, 0, 2, s * b, q).castShadow = false; box(.04, 4, 2 * b, m, s * a, 2, 0, q).castShadow = false; for (let i = 0; i <= Math.round(a / 1.6); i++) box(.12, 4.1, .12, pm, lerp(-a, a, i / Math.round(a / 1.6)), 2.05, s * b, q); for (let i = 1; i < Math.round(b / 1.6); i++) box(.12, 4.1, .12, pm, s * a, 2.05, lerp(-b, b, i / Math.round(b / 1.6)), q); } }
  return out;
}
window.Pool = { build, extras, WATER, LIGHT };
})();
