// Drainage concept for the new paving: where water would run, be caught and leave. Not an engineered plan:
// existing grades, soil and the outlet all have to be checked on site.
(() => {
const T = THREE, S = window.SITE, { std, box, cut, ground, canvasTex } = window.Yard;
const COST = { // installed cost per linear foot, national ranges looked up December 2026
  channel: [30, 150], seep: [10, 35], pipe: [8, 15] };
const BANK = 18; // ft the pipe is carried down the bank beyond the level ground
const len = (p) => p.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - p[i][0], b[1] - p[i][1]), 0);
const at = (p, z) => { for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; if (z >= a[1] && z <= b[1] && b[1] > a[1]) return [a, b, a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])]; } return null; };

// Drain lines for this design, or null when the pool, fire pit or shed is in the way of the pipe
function route(d, Z) {
  const x = S.wall.face + .7, z = Z.line + 2, hit = at(S.edge, z); if (!hit || z > S.wall.z1 - 2) return null;
  const [a, b, xe] = hit, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l, out = [xe + nx * BANK, z + nz * BANK];
  for (let q = x; q < xe; q++) if (Z.poolDist(q, z) < 1 || d.firepit && Z.pit && Math.hypot(q - Z.pit[0], z - Z.pit[1]) < 10.5 || Z.shed && q < Z.shed[1] + 2 && z > Z.shed[2] - 2) return null;
  const wall = [[x, Z.court ? S.gate[0][1] + .5 : Z.z0], [x, z]], joint = Z.apron && d.join ? [[-.3, Math.max(.3, Z.apron.z0)], [-.3, z]] : null;
  return { wall, joint, pipe: [[x, z], [xe, z], out], out, z, xe };
}

const slots = canvasTex(32, 32, (c, w, h) => { c.fillStyle = '#5d6062'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c0d0e'; c.fillRect(5, 6, 22, 20); }, 2, 2);
function draw(d, g, Z) {
  const D = d.drain ? route(d, Z) : null; if (!D) return null;
  const grate = cut(std({ map: slots, roughness: .5, metalness: .4 })), rock = ['#8f8a82', '#a39a8c', '#7f7b76'].map(color => std({ color, roughness: 1, flatShading: true }));
  // grates flush with the paving; the last 2 ft of the patio drain is buried pipe
  const strip = ([a, b], end) => { const l = end - a[1]; box(.5, .2, l, grate, a[0], 0, a[1] + l / 2, g).castShadow = false; };
  strip(D.wall, D.z); if (D.joint) strip(D.joint, Z.apron.z1);
  for (const [x, z] of [D.pipe[0], ...(D.joint ? [D.joint[1]] : [])]) box(1.3, .2, 1.3, grate, x, -.02, z, g).castShadow = false; // catch basins
  // rock pad where the pipe lets go of the water
  const [ox, oz] = D.out, mouth = new T.Mesh(new T.CylinderGeometry(.35, .35, 2.4, 14, 1, true), std({ color: '#2d3032', side: T.DoubleSide })), [px, pz] = D.pipe[1], turn = Math.atan2(ox - px, oz - pz); mouth.rotation.set(Math.PI / 2, 0, -turn); mouth.position.set(ox, ground(ox, oz) + .4, oz); g.add(mouth);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * 3.6, x = ox + Math.sin(turn) * 3.6 + Math.cos(a) * q, z = oz + Math.cos(turn) * 3.6 + Math.sin(a) * q, m = new T.Mesh(new T.IcosahedronGeometry(.55 + i % 4 * .12, 0), rock[i % 3]); m.position.set(x, ground(x, z) + .1, z); m.rotation.set(i, i * 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); }

  // arrows and buried pipe, shown only in the Drainage view
  const flow = new T.Group(), blue = new T.MeshBasicMaterial({ color: '#0a6cff', depthTest: false, transparent: true }), deep = new T.MeshBasicMaterial({ color: '#073b8c', depthTest: false, transparent: true }); flow.visible = false; g.add(flow);
  const bar = (a, b, w, m) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = new T.Mesh(new T.BoxGeometry(w, .05, l), m); q.position.set((a[0] + b[0]) / 2, .5, (a[1] + b[1]) / 2); q.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); q.renderOrder = 7; flow.add(q); };
  const head = new T.Shape([[0, 1.5], [-1.1, -.7], [1.1, -.7]].map(v => new T.Vector2(...v))), arrow = (x, z, dx, dz, tail, m = blue) => { const q = new T.Mesh(new T.ShapeGeometry(head), m); q.rotation.order = 'YXZ'; q.rotation.set(Math.PI / 2, Math.atan2(dx, dz), 0); m.side = T.DoubleSide; q.position.set(x, .6, z); q.renderOrder = 8; flow.add(q); if (tail) bar([x - dx * tail, z - dz * tail], [x, z], .45, m); };
  bar(...D.wall, .7, deep); if (D.joint) bar(...D.joint, .7, deep); bar(D.pipe[0], D.pipe[1], 1.1, deep); bar(D.pipe[1], D.pipe[2], 1.1, deep);
  for (let z = D.wall[0][1] + 12; z < D.z - 4; z += 18) arrow(D.wall[0][0], z, 0, 1, 0, deep);
  for (let x = D.wall[0][0] + 16; x < D.xe - 4; x += 18) arrow(x, D.z, 1, 0, 0, deep);
  const t = [(ox - px) / BANK, (oz - pz) / BANK]; arrow(ox, oz, ...t, 0, deep);
  if (Z.court) { const G = S.gate[0][1]; for (let z = G + 7; z < Z.north - 3; z += 9) for (const x of [-19, -33]) arrow(x, z, -1, 0, 6); if (Z.north > S.annex.z1 + 6) arrow(-8, (Z.north + S.annex.z1) / 2, -1, 0, 5); }
  if (Z.apron) for (const f of [.2, .5, .8]) { const z = Z.apron.z0 + (Z.apron.z1 - Z.apron.z0) * f; if (D.joint && Z.poolDist(-6, z) > 0) arrow(-3, z, 1, 0, 4); if (Z.apron.square && Z.apron.deck - S.wall.face > 7) arrow(Z.apron.deck - 6, z, -1, 0, 4); }
  const labels = [[[S.wall.face + 1, (D.wall[0][1] + D.wall[1][1]) / 2 - 8], 'Wall drain'], [[ox, oz], 'Rock outlet'], [[(D.xe + 4) / 2, D.z], 'Pipe and culvert']];
  if (Z.court) labels.push([[-28, (S.gate[0][1] + Z.north) / 2], 'Slopes to the wall']); if (D.joint) labels.push([[-.3, Z.apron.z0 + (Z.apron.z1 - Z.apron.z0) * .35], 'Deck drain']);
  const w = len(D.wall), j = D.joint ? Z.apron.z1 - D.joint[0][1] : 0, p = len(D.pipe) + (D.joint ? 2 : 0), cost = [0, 1].map(i => (w + j) * COST.channel[i] + w * COST.seep[i] + p * COST.pipe[i]);
  return { flow, labels, feet: Math.round(w + j + p), cost };
}
window.Drainage = { draw };
})();
