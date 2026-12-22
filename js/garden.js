// Fire pit, hardscape and low-water planting, laid out around wherever the pool is.
(() => {
const T = THREE, S = window.SITE, { tex, std, box, cut, lerp, lineDist, inside, canvasTex } = window.Yard;
const PIT_CLEAR = 25;   // ft from a recreational fire to a structure or anything that burns (California Fire Code 307.4.2)
const HOUSE_CLEAR = 5;  // ft kept free of plants beside the house and shed (state "Zone 0")
const FENCE_CLEAR = 5, WALL_CLEAR = 11; // owner: no plants along the fence or the block wall
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rectDist = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

// Where things may go for this design
function zones(d) {
  const a = d.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), P = S.patio, H = S.house, A = S.annex, G = S.gazebo, edge = d.deck > 0 ? d.deck + 1 : 1;
  const toPool = (x, z) => [(x - d.x) * c + (z - d.z) * s, -(x - d.x) * s + (z - d.z) * c];
  const poolDist = (x, z) => { const [u, v] = toPool(x, z); return rectDist(u, v, -d.len / 2 - edge, d.len / 2 + edge, -d.wid / 2 - edge, d.wid / 2 + edge); };
  const house = (x, z) => Math.min(rectDist(x, z, H.x0, H.x1, H.z0, H.z1), rectDist(x, z, A.x0, A.x1, A.z0, A.z1));
  const gz = P.z - G.fromEdge, building = (x, z) => Math.min(house(x, z), rectDist(x, z, G.x - G.w / 2, G.x + G.w / 2, gz - G.d, gz));
  const shed = d.shed ? [S.shed.x, S.shed.x + d.shedW, S.shed.z - d.shedD, S.shed.z] : null, shedDist = (x, z) => shed ? rectDist(x, z, ...shed) : Infinity;
  const blocked = (x, z, pad = 0) => shedDist(x, z) <= pad || poolDist(x, z) <= pad || rectDist(x, z, 0, P.x, 0, P.z) <= pad || lineDist(x, z, S.fence) < .5 + pad;
  const room = ([x, z]) => poolDist(x, z) > 8 && Math.min(building(x, z), shedDist(x, z)) >= PIT_CLEAR;
  const spots = [[0, 58], [-14, 60], [-32, 48], [-32, 20], [-20, 78], [-5, 85], [-30, 98]], pit = spots.find(room) || null;
  const bare = d.fill === 'dirt' || d.fill === 'gravel', plantable = (x, z, pad = 0) => (bare || !inFill(x, z)) && lineDist(x, z, S.fence) > FENCE_CLEAR + pad && x - S.wall.face > WALL_CLEAR + pad && !blocked(x, z, pad) && Math.min(house(x, z), shedDist(x, z)) > HOUSE_CLEAR + pad && !(d.firepit && pit && Math.hypot(x - pit[0], z - pit[1]) < PIT_CLEAR + pad);
  // Ground covered beside the pool and patio: block wall to fence, out to the far edge of the pool deck plus d.fillOut
  const F = S.fence, xFence = (z) => { for (let i = 3; i < 5; i++) if (z <= F[i][1]) return lerp(F[i - 1][0], F[i][0], (z - F[i - 1][1]) / (F[i][1] - F[i - 1][1])) - .5; return F[4][0] - .5; };
  const poolLine = d.z + Math.abs(s) * (d.len / 2 + edge) + Math.abs(c) * (d.wid / 2 + edge), out = Math.min(84, Math.max(P.z + 2, poolLine) + d.fillOut);
  const fill = d.fill === 'dirt' ? null : [[S.wall.face + .1, -5], [0, -5], [0, P.z], [xFence(P.z), P.z], [xFence(out), out], [S.wall.face + .1, out]];
  const inFill = (x, z) => !!fill && inside(x, z, fill) && !(x > 0 && z < P.z);
  // the path only runs to the first spot; elsewhere it stops at the patio corner
  return { shed, blocked, plantable, poolDist, pit, circle: pit === spots[0] ? pit : null, fill, inFill, edge, c, s };
}

const STONE = ['#a59a8a', '#958b7d', '#b3a795', '#877f74', '#9f9080'];
// One ring (or arc) of separate stone blocks
function course(parent, mats, rand, r, depth, h, y, n, from = 0, to = Math.PI * 2, gap = .05) {
  const step = (to - from) / n; for (let i = 0; i < n; i++) { const a = from + (i + .5) * step, m = box(2 * r * Math.tan(step / 2) - gap, h - .03, depth + (rand() - .5) * .1, mats[rand() * mats.length | 0], Math.cos(a) * r, y + h / 2, Math.sin(a) * r, parent); m.rotation.y = Math.PI / 2 - a; }
}
// Wood-burning pit of dry-stacked stone blocks, with a curved block bench
function firepit(g, out, [x, z]) {
  const f = new T.Group(), rand = random(31), mats = STONE.map(color => std({ color, map: tex.noise, roughness: .95 })), cap = [std({ color: '#c9bda6' }), std({ color: '#bfb29b' })], soot = std({ color: '#241f1c', side: T.DoubleSide }), bark = std({ color: '#5b4330' }), cut = std({ color: '#b58a5c' }); f.position.set(x, 0, z); g.add(f);
  const pad = new T.Mesh(new T.CylinderGeometry(9.6, 9.6, .2, 56), std({ color: '#b9ae9c', map: tex.noise, roughness: 1 })); pad.position.y = -.13; pad.receiveShadow = true; f.add(pad);
  for (let k = 0; k < 3; k++) { const t = new T.Group(); t.rotation.y = k * .22; f.add(t); course(t, mats, rand, 2.05, .85, .5, -.05 + k * .5, 14); }
  const top = new T.Group(); top.rotation.y = .1; f.add(top); course(top, cap, rand, 2.05, 1.1, .2, 1.45, 12, 0, Math.PI * 2, .03);
  const liner = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 1.5, 28, 1, true), soot), ash = new T.Mesh(new T.CircleGeometry(1.6, 28), soot); liner.position.y = .72; ash.rotation.x = -Math.PI / 2; ash.position.y = .25; f.add(liner, ash);
  const log = (parent, len, r, m = bark) => { const w = new T.Group(), q = new T.Mesh(new T.CylinderGeometry(r, r, len, 9), m); q.castShadow = true; w.add(q); for (const e of [-1, 1]) { const c = new T.Mesh(new T.CircleGeometry(r * .88, 9), cut); c.position.y = e * (len / 2 + .005); c.rotation.x = -e * Math.PI / 2; w.add(c); } parent.add(w); return w; };
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, l = log(f, 1.9, .17); l.position.set(Math.cos(a) * .5, .95, Math.sin(a) * .5); l.rotation.set(Math.sin(a) * -.6, 0, Math.cos(a) * .6); }
  for (let i = 0; i < 9; i++) { const hot = i < 4, h = hot ? 1 + rand() * .5 : 1.5 + rand() * .9, a = i * 2.4, r = hot ? .2 : .5, m = new T.Mesh(new T.ConeGeometry(hot ? .24 : .34, h, 7), new T.MeshBasicMaterial({ color: hot ? '#ffe08a' : ['#ff8a26', '#ffa63a'][i % 2], transparent: true, opacity: hot ? .9 : .6, depthWrite: false })); m.position.set(Math.cos(a) * r, .8 + h / 2, Math.sin(a) * r); m.renderOrder = 4; f.add(m); }
  // bench: open towards the path and the pool
  for (const [from, to, n] of [[.35, 1.45, 5], [1.7, 2.8, 5]]) { for (let k = 0; k < 2; k++) course(f, mats, rand, 7.4, 1.4, .65, -.05 + k * .65, n * (k ? 1 : 2) - (k ? 0 : 3), from, to); course(f, cap, rand, 7.4, 1.65, .2, 1.25, 4, from - .02, to + .02, .02); }
  const l = new T.PointLight('#ff8a30', 0, 34, 2); l.position.set(0, 2.8, 0); l.userData.k = 2.4; f.add(l); out.lights.push(l);
  // firewood in a block bay against the retaining wall, well away from fire and house
  const bay = new T.Group(); bay.position.set(S.wall.face + 1.6, 0, 62); g.add(bay); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) box(2.4, .62, .9, mats[rand() * 5 | 0], 0, .26 + k * .65, s * 3.4, bay); box(2.8, .22, 8.2, cap[0], 0, 3.95, 0, bay);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9 - r % 2; i++) { const w = log(bay, 1.7 + rand() * .3, .29); w.rotation.z = Math.PI / 2; w.position.set(0, .2 + r * .51, (i - (8 - r % 2) / 2) * .6); }
}

const FILL = { // installed cost per sq ft, national ranges looked up December 2026; grass is the plugs alone
  dirt: null, gravel: ['Decomposed granite', 4, 12], pavers: ['Pavers', 8, 15], turf: ['Artificial turf', 9, 20], grass: ['Buffalograss plugs only', 1, 1] };
const flat = (p, mat, y, g) => { const sh = new T.ShapeGeometry(new T.Shape(p.map(([x, z]) => new T.Vector2(x, -z)))), u = sh.attributes.uv; if (mat.userData.feet) for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / mat.userData.feet, u.getY(i) / mat.userData.feet); sh.rotateX(-Math.PI / 2); const m = new T.Mesh(sh, mat); m.position.y = y; m.receiveShadow = true; g.add(m); };
const ground = (o, feet) => { const m = cut(std({ roughness: 1, ...o })); m.userData.feet = feet; return m; };
const edging = (a, b, g) => { const e = box(Math.hypot(b[0] - a[0], b[1] - a[1]), .3, .1, cut(std({ color: '#3d342d', roughness: .8 })), (a[0] + b[0]) / 2, -.07, (a[1] + b[1]) / 2, g); e.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); };
// Surface over the bare dirt. Returns its area and how close it comes to the fire pit.
function surface(d, g, Z) {
  if (!Z.fill) return { area: 0, pit: Infinity };
  const p = Z.fill, dg = { color: '#c3b8a5', map: tex.noise }, rand = random(91);
  flat(p, d.fill === 'pavers' ? ground({ map: tex.stamped, roughness: .9 }) : d.fill === 'turf' ? ground({ color: '#547f40', map: tex.noise }, 5) : d.fill === 'grass' ? ground({ color: '#94a262', map: tex.noise }, 4) : ground(dg, 7), -.045, g);
  edging(p[0], p[1], g);
  const line = p[4][1], cross = Z.curve ? Z.curve.getPoints(160).filter(q => Math.abs(q.z - line) < .6).map(q => q.x) : []; // leave the edging open where the path goes through
  if (cross.length) { const lo = Math.min(...cross) - 5, hi = Math.max(...cross) + 5; edging([lo, line], p[5], g); if (hi < p[4][0] - .5) edging(p[4], [hi, line], g); } else edging(p[4], p[5], g);
  let area = 0, pit = Infinity; const tufts = [];
  for (let x = S.wall.face + .5; x < 54; x++) for (let z = -4.5; z < p[4][1]; z++) if (Z.inFill(x, z) && Z.poolDist(x, z) > 0) { area++; if (d.firepit && Z.pit) pit = Math.min(pit, Math.hypot(x - Z.pit[0], z - Z.pit[1])); if (d.fill === 'grass' && !Z.blocked(x, z, .5)) for (let i = 0; i < 2; i++) tufts.push([x + rand() - .5, z + rand() - .5, rand()]); }
  if (tufts.length) { const im = new T.InstancedMesh(new T.ConeGeometry(.16, .32, 4), std({ color: '#ffffff', roughness: 1 }), tufts.length), o = new T.Object3D(), c = new T.Color(); tufts.forEach(([x, z, q], i) => { o.position.set(x, .06, z); o.rotation.set((q - .5) * .8, q * 6, (q * 7 % 1 - .5) * .8); o.scale.setScalar(.7 + q * .6); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(['#8fa05c', '#9dab69', '#84965a', '#aeb07a'][q * 4 | 0])); }); im.receiveShadow = true; im.frustumCulled = false; g.add(im); }
  return { area, pit };
}

const west = (d) => d.x < 2 && d.z < 46; // pool sits in the gap between the block wall and the patio
// What the slate path is set in: along the fence side of the patio, then as a loose ribbon out to the fire pit
const SIDE = [[35.8, -15.5], [53.5, -15.5], [53.5, 7.9], [41, 29.2], [36, 29.8]];
const AROUND = ['dirt', 'clover', 'granite', 'pebbles'];
let pebbleTex;
const pebbles = () => pebbleTex = pebbleTex || (() => { const q = random(17); return canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#7d7569'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = q() * w, y = q() * h, r = 5 + q() * 8, a = q() * 3, e = .6 + q() * .3; for (const [dx, dy] of [[0, 0], [x < 20 ? w : x > w - 20 ? -w : 0, 0], [0, y < 20 ? h : y > h - 20 ? -h : 0]]) { c.fillStyle = '#5d564c'; c.beginPath(); c.ellipse(x + dx + 1.5, y + dy + 1.5, r, r * e, a, 0, 7); c.fill(); c.fillStyle = ['#c9c1b3', '#a89f91', '#b9ab95', '#8f8c88', '#ddd6c9', '#9a8a78'][i % 6]; c.beginPath(); c.ellipse(x + dx, y + dy, r, r * e, a, 0, 7); c.fill(); } } }, 1, 1); })();
const setting = (k) => k === 'pebbles' ? ground({ map: pebbles() }, 5) : k === 'clover' ? ground({ color: '#64853f', map: tex.noise }, 4) : k === 'dirt' ? ground({ color: '#b3895a', map: tex.noise }, 8) : ground({ color: '#c3b8a5', map: tex.noise }, 7);
function pathGround(d, g, Z, curve, stones) {
  const rand = random(44), n = Math.round(curve.getLength() / 1.5), main = setting(d.around), hot = d.around === 'clover' ? setting('granite') : main, side = [];
  const nearFire = (x, z) => d.firepit && Z.pit && Math.hypot(x - Z.pit[0], z - Z.pit[1]) < PIT_CLEAR; // no clover near the fire: granite there
  flat(SIDE, main, -.05, g);
  for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); side.push([-1, 1].map(k => { let w = 2.9 + Math.sin(i * .9 + k) * .35 + rand() * .3; while (w > 0 && Z.blocked(p.x - t.z * w * k, p.z + t.x * w * k)) w -= .2; return [p.x - t.z * w * k, p.z + t.x * w * k, Math.max(0, w)]; })); }
  const pos = { main: [], hot: [] };
  for (let i = 0; i < n; i++) { const [a, b] = side[i], [c, e] = side[i + 1]; if (a[2] + b[2] < .5 || c[2] + e[2] < .5) continue; const q = [a, e, c, a, b, e], to = nearFire((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) ? pos.hot : pos.main; for (const v of q) to.push(v[0], -.02, v[1]); }
  for (const [k, m] of [['main', main], ['hot', hot]]) if (pos[k].length) { const v = pos[k], b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(v, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); b.setAttribute('uv', new T.Float32BufferAttribute(v.filter((_, i) => i % 3 !== 1).map(q => q / m.userData.feet), 2)); m.side = T.DoubleSide; const o = new T.Mesh(b, m); o.receiveShadow = true; g.add(o); }
  if (d.around !== 'clover') return;
  const leaf = [], add = (x, z) => { if (!nearFire(x, z) && !Z.blocked(x, z, .1) && !stones.some(s => Math.hypot(s[0] - x, s[1] - z) < s[2])) leaf.push([x, z, rand()]); };
  for (let i = 0; i < 2600; i++) { const x = lerp(35.8, 53.5, rand()), z = lerp(-15.5, 29.5, rand()); if (inside(x, z, SIDE)) add(x, z); }
  for (let i = 0; i < 900; i++) { const u = rand(), p = curve.getPointAt(u), t = curve.getTangentAt(u), w = (rand() * 2 - 1) * 2.9; if (p.z > 28) add(p.x - t.z * w, p.z + t.x * w); }
  const im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), std({ color: '#ffffff' }), Math.max(1, leaf.length)), o = new T.Object3D(), c = new T.Color(); im.count = leaf.length;
  leaf.forEach(([x, z, q], i) => { const bloom = q > .9; o.position.set(x, bloom ? .14 : 0, z); o.rotation.y = q * 40; o.scale.set(...(bloom ? [.06, .06, .06] : [.2 + q * .16, .06 + q * .05, .2 + q * .16])); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(bloom ? '#f2efe4' : ['#5f8a3c', '#6f9a48', '#547c35', '#7aa352'][i % 4])); }); im.frustumCulled = false; im.receiveShadow = true; g.add(im);
}

function hardscape(d, g, Z) {
  const rand = random(12), gravel = ground({ color: '#c3b8a5', map: tex.noise }, 7);
  if (!d.path) flat(SIDE, gravel, -.05, g);
  if (west(d)) {
    if (!Z.fill) { flat([[-46.9, -5], [0, -5], [0, 44], [-46.9, 44]], gravel, -.05, g); edging([-46.9, -5], [0, -5], g); edging([0, 44], [-46.9, 44], g); }
    const slab = ['#aaa59c', '#b6b1a7', '#a09b93'].map(color => std({ color, roughness: .85 })), pad = (x, z, w, l, a = 0) => { const m = box(w, .22, l, slab[rand() * 3 | 0], x, -.04, z, g); m.rotation.y = a; };
    // broad pavers from the patio to the pool deck
    const x0 = d.x + Math.abs(Z.c) * (d.len / 2 + Z.edge) + Math.abs(Z.s) * (d.wid / 2 + Z.edge), n = Math.floor(-x0 / 3.4), zc = Math.min(23, Math.max(7, d.z)), w = -x0 / n;
    if (n > 0) for (let i = 0; i < n; i++) for (let k = -1; k <= 1; k++) pad(x0 + (i + .5) * w, zc + k * 3.4, w - .4, 3);
    // and from the deck to the fire pit
    if (d.firepit && Z.circle) { const a = [-13, 42.5], b = [-5.5, 50.2], n = 4; for (let i = 0; i < n; i++) { const x = lerp(a[0], b[0], i / (n - 1)), z = lerp(a[1], b[1], i / (n - 1)); if (!Z.blocked(x, z, 1)) pad(x, z, 3.4, 1.9, .77); } }
  }
  const rock = ['#8f8a82', '#a39a8c', '#7f7b76'].map(color => std({ color, roughness: 1, flatShading: true }));
  for (const [x, z, r] of [[-41, 46.5, 1.9], [-38.4, 47.6, 1.1], [-42, 1, 1.5], [-3.5, 40.5, 1.5], [-5.8, 41.6, .9], [49.5, 12, 1.2], [38.5, 5.5, .9], [31, 40, 1.4], [29.4, 41.8, .8], [-14.6, 83.5, 1.9], [-9.4, 82.6, 1.1], [-31.5, 67.5, 1.7], [-28.4, 70.5, 1]]) {
    if (Z.blocked(x, z, r)) continue; const q = new T.IcosahedronGeometry(r, 1), p = q.attributes.position, jit = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), s = jit[k] = jit[k] || lerp(.8, 1.12, rand()); p.setXYZ(i, p.getX(i) * s * 1.15, p.getY(i) * s * .72, p.getZ(i) * s); } q.computeVertexNormals();
    const m = new T.Mesh(q, rock[rand() * 3 | 0]); m.position.set(x, r * .22, z); m.rotation.y = rand() * 6; m.castShadow = m.receiveShadow = true; g.add(m); }
}

// Four plants from UC Master Gardener lists for the foothills, drawn near mature size
function planting(d, g, Z) {
  const rand = random(58), blobs = [], blades = [], pick = (a) => a[rand() * a.length | 0], ok = (x, z, r) => Z.plantable(x, z, r) && inside(x, z, S.clearing);
  const kinds = {
    manzanita(x, z) { if (!ok(x, z, 2.6)) return; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + rand(); blades.push([x + Math.cos(a) * .4, 1.2, z + Math.sin(a) * .4, .13, 2.8, a, .38, '#6f2f22']); } for (let i = 0; i < 15; i++) { const a = i * 2.4, t = i / 14, q = lerp(2.1, .5, t) * (.7 + rand() * .4), r = .85 + rand() * .45; blobs.push([x + Math.cos(a) * q, 2 + t * 3, z + Math.sin(a) * q, r, r * .75, pick(['#6f8560', '#7d9169', '#64795a'])]); } },
    fescue(x, z) { if (!ok(x, z, .7)) return; const s = .8 + rand() * .4; for (let i = 0; i < 26; i++) { const a = rand() * 6.283, t = .15 + rand() * .65; blades.push([x + Math.cos(a) * t * .5 * s, .55 * s, z + Math.sin(a) * t * .5 * s, .035, 1.3 * s, a, t, pick(['#8fa79a', '#7c988c', '#a9b48d', '#c2b886'])]); } },
    fuchsia(x, z) { if (!ok(x, z, 1.3)) return; for (let i = 0; i < 8; i++) { const a = i * 2.4, q = rand() * .95; blobs.push([x + Math.cos(a) * q, .2, z + Math.sin(a) * q, .5, .38, pick(['#8a9b78', '#7c8f6a'])]); } for (let i = 0; i < 26; i++) { const a = rand() * 6.283, q = Math.sqrt(rand()) * 1.3; blobs.push([x + Math.cos(a) * q, .58 - q * .18 + rand() * .14, z + Math.sin(a) * q, .07, .15, pick(['#e2492b', '#f0603a'])]); } },
    coyote(x, z) { if (!ok(x, z, 1.7)) return; for (let i = 0; i < 12; i++) { const a = i * 2.4, q = Math.sqrt(i / 12) * 1.7; blobs.push([x + Math.cos(a) * q, .4, z + Math.sin(a) * q, .7, .6 + rand() * .3, pick(['#5f8240', '#6d9049', '#567638'])]); } },
  };
  const K = { M: 'manzanita', F: 'fescue', R: 'fuchsia', C: 'coyote' }, drift = (x, z, k, n = 1, r = 2) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + rand(), q = n > 1 ? Math.sqrt((i + .3) / n) * r : 0; kinds[K[k]](x + Math.cos(a) * q, z + Math.sin(a) * q); } };
  for (const p of [[-6.2, 8.8, 'M'], [-3.2, 3, 'F', 4, 1.3], [-3.4, 12.6, 'R'], [-3.4, 28, 'F', 5, 1.8], [-7, 29.5, 'R'], [-7.4, 32.5, 'F', 3, 1.2],   // between pool and patio
    [-33, -3.1, 'F', 3, .9], [-29, -3.1, 'R'], [-25, -3.1, 'F', 3, .9], [-21, -3.1, 'R'], [-17, -3.1, 'F', 3, .9],                              // house end of the pool
    [14.5, 32.8, 'F', 4, 1.3], [18, 33, 'R'], [21.5, 33, 'C'], [25, 32.6, 'F', 4, 1.2],                                                       // yard edge of the patio
    [38.6, 7.5, 'F', 3, .9], [38.5, 18, 'F', 3, .8], [38.4, 1, 'F', 2, .6],                                                                   // patio side of the path
    [-32, 72.5, 'M'], [-27, 74, 'C'], [-31, 77, 'F', 5, 1.8], [-27.5, 78.5, 'R'],                                                             // two island beds out in the yard
    [-12, 87.5, 'M'], [-7.5, 85.5, 'C'], [-16.5, 87, 'F', 5, 1.6], [-12.5, 83.8, 'R'], [-11, 92, 'F', 4, 1.4]]) drift(...p);
  const put = (geo, list, set) => { const im = new T.InstancedMesh(geo, std({ color: '#ffffff', flatShading: true }), Math.max(1, list.length)), o = new T.Object3D(), c = new T.Color(); im.count = list.length; list.forEach((v, i) => { o.rotation.set(0, 0, 0); set(o, v, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(v[v.length - 1])); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); };
  put(new T.IcosahedronGeometry(1, 1), blobs, (o, [x, y, z, r, h], i) => { o.position.set(x, y, z); o.scale.set(r, h, r); o.rotation.y = i; });
  put(new T.ConeGeometry(1, 1, 5), blades, (o, [x, y, z, r, h, a, tilt]) => { o.position.set(x, y, z); o.scale.set(r, h, r); o.rotation.order = 'YXZ'; o.rotation.y = Math.PI / 2 - a; o.rotation.x = tilt; });
}
// Shed in the far back corner: sided and trimmed like the house, double doors facing the yard
let lap;
function shed(g, [x0, x1, z0, z1]) {
  lap = lap || canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#a4adab'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { c.fillStyle = '#7f8886'; c.fillRect(0, y, w, 3); c.fillStyle = '#b3bbb9'; c.fillRect(0, y + 3, w, 2); } }, .25, .4);
  const w = x1 - x0, dp = z1 - z0, q = new T.Group(); q.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.add(q);
  const wall = std({ map: lap }), trim = std({ color: '#efece4' }), roof = std({ map: tex.shingle, side: T.DoubleSide }), door = std({ color: '#454f50' }), pane = std({ color: '#31474c', roughness: .1, metalness: .6 }), black = std({ color: '#222', metalness: .6, roughness: .4 }), H = 8, rise = dp * .21, f = -dp / 2;
  box(w + 1.2, .4, dp + 1.2, std({ color: '#b2ada4' }), 0, .02, 0, q); box(w, H, dp, wall, 0, H / 2 + .15, 0, q);
  const gable = new T.Shape(); gable.moveTo(-dp / 2, 0); gable.lineTo(dp / 2, 0); gable.lineTo(0, rise); gable.closePath(); const top = new T.Mesh(new T.ExtrudeGeometry(gable, { depth: w, bevelEnabled: false }), std({ color: '#a4adab' })); top.rotation.y = Math.PI / 2; top.position.set(-w / 2, H + .15, 0); top.castShadow = true; q.add(top);
  const run = dp / 2 + 1, slope = Math.atan2(rise, dp / 2), len = run / Math.cos(slope); for (const s of [-1, 1]) { const r = box(w + 2, .28, len, roof, 0, H + .3 + rise - run / 2 * Math.tan(slope), s * run / 2, q); r.rotation.x = s * slope; const e = box(w + 2, .45, .2, trim, 0, H + .2 - Math.tan(slope), s * run, q); e.castShadow = false; for (const k of [-1, 1]) { const b = box(.2, .5, len, trim, k * (w / 2 + 1), H + .28 + rise - run / 2 * Math.tan(slope), s * run / 2, q); b.rotation.x = s * slope; } }
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(.5, H, .5, trim, x * (w / 2 - .15), H / 2 + .15, z * (dp / 2 - .15), q);
  box(6.8, 7.3, .14, trim, 0, 3.75, f - .05, q); for (const s of [-1, 1]) { box(2.9, 6.8, .14, door, s * 1.5, 3.6, f - .12, q); box(2.5, .3, .08, trim, s * 1.5, 3.7, f - .2, q); box(.12, .7, .16, black, s * .3, 3.4, f - .24, q); }
  if (w >= 14) for (const s of [-1, 1]) { const x = s * (w / 2 + 3.4) / 2; box(2.7, 3, .14, trim, x, 5.2, f - .05, q); box(2.2, 2.5, .1, pane, x, 5.2, f - .1, q); box(.12, 2.5, .12, trim, x, 5.2, f - .13, q); }
  const ramp = box(6.6, .16, 3.4, std({ color: '#b2ada4' }), 0, -.02, f - 1.9, q); ramp.castShadow = false;
}
window.Garden = { shed, zones, surface, FILL, pathGround, AROUND, firepit, hardscape, planting, PIT_CLEAR };
})();
