// The street side of the house: siding wing, porch, garage doors, roofline lights, driveway and flower bed.
// Sizes are in SITE.front. Here "out" is towards the street, which is -z.
(() => {
const T = THREE, S = window.SITE, { tex, std, box, lerp, clamp, smooth, ground, inside, canvasTex, speck } = window.Yard;
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const siding = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#a4adab'; g.fillRect(0, 0, w, h); g.fillStyle = '#b2bab8'; g.fillRect(0, 0, w, 10); g.fillStyle = '#6d7674'; g.fillRect(0, h - 9, w, 9); }, .5, 1 / .62);
const batten = canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#969f9c'; g.fillRect(0, 0, w, h); g.fillStyle = '#7b8482'; g.fillRect(0, 0, 4, h); g.fillRect(20, 0, 5, h); g.fillStyle = '#a9b1af'; g.fillRect(4, 0, 16, h); }, 1 / 1.35, 1);
const fan = canvasTex(64, 128, (g, w, h) => { // pool of light a small downlight throws on the wall
  const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / h, u = (x / w - .5) * 2, s = .3 + v * .7, a = Math.exp(-((u / s) ** 2) * 2) * (1 - v) ** 1.7 * smooth(1, .8, Math.abs(u)); im.data.set([255, 255, 255, a * 255], (y * w + x) * 4); } g.putImageData(im, 0, 0);
}, 1, 1);

// parts of the front that belong to the building. m = the materials the rest of the house uses
function house(g, out, m) {
  const F = S.front, H = S.house, A = S.annex, { st, trim, roof, glass } = m, W = F.wing, B = F.bay, G = F.garage, C = F.single, P = F.porch;
  const sid = std({ map: siding }), bat = std({ map: batten }), dark = std({ color: '#141a1c', roughness: .12, metalness: .5 }), door = std({ color: '#aeb6b4' }), panel = std({ color: '#a2abA9' }), black = std({ color: '#1b1b1c', roughness: .5 }), stone = std({ map: tex.ledger, color: '#b4bccb' }), soffit = std({ color: '#d9d6ce' });
  const mid = (a, b) => (a + b) / 2, lights = [];
  // flat board on a street-facing wall at depth z
  const board = (x0, x1, y0, y1, z, mat = trim, t = .14) => box(x1 - x0, y1 - y0, t, mat, mid(x0, x1), mid(y0, y1), z - t / 2 + .02, g);
  const lightsAlong = (a, b, n, face = 0) => { /* face: see FACE below */ for (let i = 0; i < n; i++) { const t = (i + .5) / n; lights.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), face]); } };
  const win = ([x0, x1, y0, y1], z, slide = true) => { const q = .32; board(x0, x1, y0, y1, z, trim, .2); board(x0 + q, x1 - q, y0 + q, y1 - q, z - .1, glass, .12); if (slide) board(mid(x0, x1) - .08, mid(x0, x1) + .08, y0 + q, y1 - q, z - .16, trim, .1); else board(x0 + q, x1 - q, mid(y0, y1) - .09, mid(y0, y1) + .09, z - .16, trim, .1); };
  // sloped roof slab from (xa, ya) down or up to (xb, yb), with its white board along the street edge
  const slope = (xa, ya, xb, yb, z0, z1) => { const L = Math.hypot(xb - xa, yb - ya), an = Math.atan2(yb - ya, xb - xa); const r = box(L + .1, .3, z1 - z0, roof, mid(xa, xb), mid(ya, yb), mid(z0, z1), g), f = box(L + .1, .7, .18, trim, mid(xa, xb), mid(ya, yb) - .28, z0 - .05, g); r.rotation.z = f.rotation.z = an; const u = box(L, .06, z1 - z0 - .1, soffit, mid(xa, xb) + Math.sin(an) * .19, mid(ya, yb) - Math.cos(an) * .19, mid(z0, z1), g); u.rotation.z = an; };
  const wallShape = (pts, z0, z1, mat) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), e = new T.Mesh(new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }), mat); e.position.z = z0; e.castShadow = e.receiveShadow = true; g.add(e); };
  const gable = (o, z, wallTop) => { // board-and-batten triangle under a pitched roof running back into the main roof
    const px = mid(...o.eaves), k = (o.peak - o.eave) / (o.eaves[1] - px), y = (x) => o.peak - Math.abs(x - px) * k - .2;
    wallShape([[o.x0, wallTop], [o.x1, wallTop], [o.x1, y(o.x1)], [px, y(px)], [o.x0, y(o.x0)]], z, F.z + 1, bat);
    slope(o.eaves[0], o.eave, px, o.peak, z - F.overhang, F.z + 11.5); slope(px, o.peak, o.eaves[1], o.eave, z - F.overhang, F.z + 11.5);
    for (const s of [0, 1]) { box(.35, .5, z - F.overhang < F.z - 4 ? 5.5 : 1.4, trim, o.eaves[s], o.eave - .2, z - F.overhang + (z < F.z - 4 ? 2.75 : .7), g); lightsAlong([s ? o.x1 : o.x0, y(s ? o.x1 : o.x0) - .1, z], [px, y(px) - .15, z], Math.round((o.x1 - o.x0) / 3.2)); }
  };

  // two-storey siding wing
  box(W.x1 - W.x0, H.eave + .3, F.z - W.z + .5, sid, mid(W.x0, W.x1), (H.eave + .3) / 2 + .12, mid(W.z, F.z + .5), g);
  box(W.x1 - W.x0 + .06, .4, F.z - W.z, std({ color: '#8f918e' }), mid(W.x0, W.x1), .05, mid(W.z, F.z), g);
  box(.14, H.eave, F.z - W.z - 2.9, st, W.x1, H.eave / 2, F.z - (F.z - W.z - 2.9) / 2, g);
  gable(W, W.z, H.eave + .3);
  for (const [a, b] of [[.25, 9.4], [10.5, 18]]) for (const x of [W.x0 - .05, W.x1 - .35]) board(x, x + .4, a, b, W.z);
  board(W.x0 - .08, W.x1 + .08, 9.35, 10.55, W.z, trim, .22); board(W.x0 - .08, W.x1 + .08, 17.95, 18.95, W.z, trim, .2);
  W.windows.forEach(v => win(v, W.z)); board(W.windows[0][0] - .15, W.windows[0][1] + .15, W.windows[0][3], W.windows[0][3] + .3, W.z, trim, .28);
  // upstairs bay over the garage
  box(B.x1 - B.x0, H.eave + .3 - B.y0, F.z - B.z + .3, sid, mid(B.x0, B.x1), mid(B.y0, H.eave + .3), mid(B.z, F.z + .3), g);
  gable(B, B.z, H.eave + .3);
  board(B.x0 - .06, B.x1 + .06, B.y0 - .02, B.y0 + .85, B.z, trim, .22); board(B.x0 - .06, B.x1 + .06, 17.85, 18.9, B.z, trim, .2); for (const x of [B.x0 - .04, B.x1 - .3]) board(x, x + .34, B.y0 + .8, 17.9, B.z);
  B.windows.forEach((v, i) => win(v, B.z, !i)); const vx = mid(...B.eaves); board(vx - .75, vx + .75, 19.5, 21.3, B.z, trim, .2); for (let i = 0; i < 6; i++) board(vx - .5, vx + .5, 19.78 + i * .21, 19.9 + i * .21, B.z - .15, black, .08);
  // garage doors: trim, raised panels, a row of small windows
  const garage = (o, z, n) => { board(o.x0 - .5, o.x0, 0, o.h + .45, z, trim, .3); board(o.x1, o.x1 + .5, 0, o.h + .45, z, trim, .3); board(o.x0 - .6, o.x1 + .6, o.h, o.h + .5, z, trim, .34); board(o.x0, o.x1, 0, o.h, z, door, .08); const w = (o.x1 - o.x0) / n, h = o.h / 4;
    for (let r = 0; r < 4; r++) { if (r) board(o.x0, o.x1, r * h - .03, r * h + .03, z - .04, std({ color: '#7f8886' }), .04); for (let i = 0; i < n; i++) board(o.x0 + i * w + .28, o.x0 + (i + 1) * w - .28, r * h + .42, (r + 1) * h - .42, z - .06, r < 3 ? panel : dark, .07); } };
  garage(G, F.z, 4); garage(C, A.z0, 2);
  // front door, slab, stone pier and the lean-to porch roof
  const D = F.door; board(D.x0, D.x1, 0, D.h, F.z, trim, .16); board(D.x0 + .4, D.x1 - .4, .1, D.h - .4, F.z - .06, std({ color: '#3b4a48', roughness: .5 }), .12); const dx = mid(D.x0, D.x1); board(dx - .85, dx + .85, D.h - 2, D.h - .9, F.z - .14, glass, .06); board(dx - .04, dx + .04, D.h - 2, D.h - .9, F.z - .18, black, .05); board(dx - .85, dx + .85, D.h - 1.49, D.h - 1.41, F.z - .18, black, .05); board(D.x1 - .75, D.x1 - .6, 2.9, 4, F.z - .16, black, .15);
  box(W.x0 - P.x0 + .4, .16, F.z - W.z + .4, std({ color: '#b5b2aa' }), mid(P.x0, W.x0), -.02, mid(W.z, F.z) - .1, g);
  box(P.w, P.h, P.w, stone, P.x, P.h / 2, P.z, g); box(P.w + .25, .4, P.w + .25, trim, P.x, P.h + .1, P.z, g); box(.55, 4.4, .55, trim, P.x, P.h + 2.2, P.z, g);
  const py = (x) => lerp(P.low, P.high, (x - P.x0) / (W.x0 - P.x0)); slope(P.x0, P.low, W.x0, P.high, W.z, F.z + .1);
  wallShape([[P.x - .5, 8.95], [W.x0, 8.95], [W.x0, P.high - .3], [P.x - .5, py(P.x - .5) - .3]], P.z - .25, P.z + .05, sid); board(P.x - .5, W.x0, 8.75, 9.1, P.z - .2, trim, .3); box(.3, .35, F.z - P.z, trim, P.x - .3, 8.92, mid(P.z, F.z), g); box(.4, .45, F.z - W.z, trim, P.x0 + .05, P.low - .2, mid(W.z, F.z), g);
  lightsAlong([P.x - .2, py(P.x) - .5, P.z - .3], [W.x0 - .3, P.high - .6, P.z - .3], 4);
  // single garage: one straight roof falling away from the house, with a gutter along its low edge
  const pitch = (A.high - A.low) / (A.x1 - A.x0), ay = (x) => A.high - (A.x1 - x) * pitch, low = A.x0 - 1.1, z0 = A.z0 - 1.3, z1 = A.z1 + .7;
  wallShape([[A.x0, -.1], [A.x1, -.1], [A.x1, A.high], [A.x0, A.low]], A.z0, A.z1, st); slope(low, ay(low) + .2, A.x1, A.high + .2, z0, z1);
  const rake = box(Math.hypot(A.x1 - low, A.high - ay(low)) + .1, .7, .18, trim, mid(low, A.x1), mid(ay(low), A.high) - .08, z1 + .05, g); rake.rotation.z = Math.atan(pitch);
  box(.4, .45, z1 - z0 + .3, trim, low - .12, ay(low) - .02, mid(z0, z1), g);
  lightsAlong([A.x0 + .2, ay(A.x0) - .35, A.z0], [A.x1 - .4, A.high - .35, A.z0], 7);
  lightsAlong([A.x0 + .2, ay(A.x0) - .35, A.z1], [A.x1 - .4, A.high - .35, A.z1], 7, 3); lightsAlong([A.x0, A.low - .3, A.z0 + .3], [A.x0, A.low - .3, A.z1 - .3], 15, 2);
  const K = F.backDoor, kx = mid(K.x0, K.x1); box(K.x1 - K.x0 + .3, K.h + .15, .12, std({ color: '#c3cac7' }), kx, K.h / 2, A.z1 + .04, g); box(K.x1 - K.x0, K.h, .12, std({ color: '#d8dad9' }), kx, K.h / 2, A.z1 + .1, g); box(.3, .15, .3, std({ color: '#8c8c8c', metalness: .8, roughness: .3 }), K.x1 - .3, 3.1, A.z1 + .25, g);
  box(.25, .25, .7, trim, K.camera[0], K.camera[1], A.z1 + .3, g);
  for (const [x0, x1, zA, zB] of F.slab) box(x1 - x0, .3, zB - zA, std({ color: '#b9b3a6' }), mid(x0, x1), -.12, mid(zA, zB), g);
  box(.3, A.low, .3, trim, A.x0 - .15, A.low / 2, A.z1 - .8, g); box(.3, 7, .3, trim, H.x0 - .15, 15, -27, g); // downspouts
  // main eave between the gables, and the long eave on the tree side
  lightsAlong([B.x1 + .4, H.eave - .45, F.z], [W.x0 - .4, H.eave - .45, F.z], 4); lightsAlong([H.x1 + .06, H.eave - .45, W.z + .5], [H.x1 + .06, H.eave - .45, -.5], 27, 1); lightsAlong([H.x0 - .06, H.eave - .45, F.z + .5], [H.x0 - .06, H.eave - .45, -.5], 23, 2); lightsAlong([H.x0 + .5, H.eave - .45, H.z1 + .06], [H.x1 - .5, H.eave - .45, H.z1 + .06], 22, 3);
  // tree side: windows, meter panel, air conditioner
  for (const [z0, z1, y0, y1] of F.sideWindows) { const w = z1 - z0, h = y1 - y0; box(.14, h + .4, w + .4, trim, H.x1 + .05, mid(y0, y1), mid(z0, z1), g); box(.1, h, w, glass, H.x1 + .11, mid(y0, y1), mid(z0, z1), g); }
  box(.6, 3.4, 1.6, std({ color: '#a9adab' }), H.x1 + .3, 4.6, -36.5, g); box(3, 3.4, 3, std({ color: '#9b9e9b', metalness: .3, roughness: .6 }), H.x1 + 2.4, 1.6, -3, g);
  // wall lanterns by the garage doors, floodlight over the big one
  for (const [x, z] of [[mid(A.x1, G.x0 - .5), F.z], [mid(A.x0, C.x0 - .5), A.z0]]) { box(.4, .8, .4, black, x, 7, z - .4, g); box(.26, .5, .26, m.lamp, x, 7, z - .4, g); } box(.7, .35, .4, black, vx, 8.6, F.z - .25, g);

  // roofline lights: bulbs, plus soft pools of light on the wall below each one
  const wash = new T.MeshBasicMaterial({ map: fan, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, color: '#eef4ff', toneMapped: false, side: T.DoubleSide }), bulb = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const rig = new T.Group(), im = new T.InstancedMesh(new T.PlaneGeometry(2.5, 4.4), wash, lights.length), ib = new T.InstancedMesh(new T.SphereGeometry(.09, 6, 5), bulb, lights.length), o = new T.Object3D(); g.add(rig); rig.add(im, ib); im.frustumCulled = ib.frustumCulled = false; im.renderOrder = 3;
  const FACE = [[0, -1], [1, 0], [-1, 0], [0, 1]]; // street, tree side, garage side, back yard
  lights.forEach(([x, y, z, f], i) => { const [nx, nz] = FACE[f], off = f ? .12 : .3, reach = f ? .5 : .55; o.rotation.y = Math.atan2(nx, nz); o.position.set(x + nx * off, y - 2.2, z + nz * off); o.updateMatrix(); im.setMatrixAt(i, o.matrix); o.position.set(x + nx * reach, y, z + nz * reach); o.updateMatrix(); ib.setMatrixAt(i, o.matrix); });
  const spill = [[30, 15, W.z - 9], [11, 14, F.z - 12], [-4, 9, A.z0 - 9], [H.x1 + 9, 14, -24]].map(p => { const l = new T.PointLight('#e8f0ff', 0, 42, 2); l.position.set(...p); rig.add(l); return l; });
  out.roofline = (k) => { rig.visible = k > .02; wash.opacity = k * .75; for (const l of spill) l.intensity = k * .55; };
}

// Driveway and flower bed, laid over the slope
function grounds(scene) {
  const F = S.front, rand = random(23), sm = (p, closed) => new T.CatmullRomCurve3(p.map(([x, z]) => new T.Vector3(x, 0, z)), closed, 'centripetal').getPoints(90).map(v => [v.x, v.z]);
  const curb = sm(F.curb), cover = (poly, y, o) => { // a fine grid that follows the ground, trimmed to the outline by a mask
    const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), w = x1 - x0, d = z1 - z0;
    const q = new T.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)); q.rotateX(-Math.PI / 2); q.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)) + y); q.computeVertexNormals();
    const k = 1024 / Math.max(w, d), map = canvasTex(Math.ceil(w * k), Math.ceil(d * k), (g) => { const line = () => { g.beginPath(); poly.forEach(([x, z]) => g.lineTo((x - x0) * k, (z - z0) * k)); g.closePath(); }; g.save(); line(); g.clip(); g.fillStyle = o.base; g.fillRect(0, 0, 2000, 2000); for (const [n, cols, a, b, al] of o.specks) speck(g, w * k, d * k, n, cols, a * k, b * k, al); g.restore(); }, 1, 1);
    const m = new T.Mesh(q, std({ map, alphaTest: .5, roughness: 1 })); m.receiveShadow = true; scene.add(m); };
  cover([...F.drive, ...curb], .12, { base: '#3f4043', specks: [[9000, ['#505255', '#333437', '#5d5e61'], .03, .12, .5], [60, ['#35363a', '#48494c'], 1, 5, .15]] });
  cover([...curb, ...F.bed], .16, { base: '#8a6748', specks: [[9000, ['#a88a68', '#6b4c34', '#b99b78', '#7a5a40'], .04, .16, .8], [500, ['#d3c4a6', '#c2ab86'], .06, .14, .9]] });
  const berm = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curb.map(([x, z]) => new T.Vector3(x, ground(x, z) + .14, z))), 120, .26, 8), std({ color: '#303134', roughness: 1 })); berm.castShadow = berm.receiveShadow = true; scene.add(berm);
  const blobs = [], pick = (a) => a[rand() * a.length | 0], bush = (x, z, r, h, n, leaf, bloom, size) => { const y = ground(x, z) + .1;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + rand(), t = i / n, q = r * lerp(.75, .25, t) * (.6 + rand() * .5), s = r * lerp(.42, .3, rand()); blobs.push([x + Math.cos(a) * q, y + h * lerp(.2, .82, t), z + Math.sin(a) * q, s, s * .85, pick(leaf)]); }
    for (let i = 0; i < n * 2 && bloom; i++) { const a = rand() * 6.283, e = rand() * 1.2; blobs.push([x + Math.cos(a) * Math.cos(e) * r * .95, y + h * (.45 + Math.sin(e) * .55), z + Math.sin(a) * Math.cos(e) * r * .95, size, size * .85, pick(bloom)]); } };
  for (const [kind, x, z] of F.plants) if (kind === 'tall') bush(x, z, 1.55, 3.3, 24, ['#5c7f3f', '#6d9049', '#4f7036'], ['#c9d3a4', '#b9a9c4', '#d9dcb8'], .16);
    else if (kind === 'pink') bush(x, z, 1.15, 1.75, 16, ['#3f5e33', '#4b6c3b'], ['#c2458f', '#d65aa3', '#a93a7c'], .17); else bush(x, z, 1, .8, 12, ['#6f7f5c', '#7f8c68', '#5e6d4d']);
  const im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), std({ color: '#ffffff', flatShading: true }), blobs.length), o = new T.Object3D(), c = new T.Color(); blobs.forEach(([x, y, z, r, h, k], i) => { o.position.set(x, y, z); o.scale.set(r, h, r); o.rotation.set(0, i, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(k)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
}
window.Front = { house, grounds, open: (x, z) => inside(x, z, S.front.open) };
})();
