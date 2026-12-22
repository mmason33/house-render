// Camera, controls, clearances, estimate and saving.
(() => {
const S = window.SITE, T = THREE, Y = window.Yard, $ = (i) => document.getElementById(i);
const START = { len: 32, wid: 16, depth: 6, x: -23.5, z: 20, rot: 90, deck: 4, spa: true, shelf: true, wall: 0, falls: 0,
  finish: 'blue', deckFinish: 'match', join: true, toWall: true, court: true, drain: true, light: 'blue', firepit: true, shed: true, shedW: 20, shedD: 12, path: true, around: 'granite', hardscape: true, fill: 'gravel', fillOut: 0, plants: true, loungers: true, fence: false, lawn: false, roofline: true, month: 6, hour: 17.5 };
const RANGE = { len: [15, 45], wid: [8, 22], depth: [3.5, 8], x: [-60, 45], z: [5, 120], rot: [-90, 90], deck: [0, 10], wall: [0, 3], falls: [0, 4], fillOut: [0, 40], shedW: [8, 28], shedD: [8, 16], month: [0, 11], hour: [5, 22] };
const clean = (o) => { const r = { ...START }; if (o && typeof o === 'object') for (const k in START) if (k in o && typeof o[k] === typeof START[k]) r[k] = k in RANGE ? (Number.isFinite(o[k]) ? Y.clamp(o[k], ...RANGE[k]) : START[k]) : o[k];
  if (!Garden.AROUND.includes(r.around)) r.around = START.around;
  if (!(r.fill in Garden.FILL)) r.fill = START.fill;
  if (!Pool.WATER[r.finish]) r.finish = START.finish; if (!Pool.LIGHT[r.light]) r.light = START.light; if (!['match', 'travertine', 'grey', 'sand'].includes(r.deckFinish)) r.deckFinish = 'match'; r.falls = Math.round(r.falls); return r; };
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const fromHash = () => { try { const h = location.hash.slice(1); return h.startsWith('d-') ? JSON.parse(atob(h.slice(2).replace(/-/g, '+').replace(/_/g, '/'))) : null; } catch { return null; } };
const kept = store.get('yard.now2'); if (kept && !('toWall' in kept)) { kept.wall = 0; kept.falls = 0; } // the raised pool wall was dropped from the design (owner), so a design left open from before loses it too
let d = clean(fromHash() || kept), past = [];

// ---------- renderer
let gl; try { gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, preserveDrawingBuffer: true }); } catch { $('wait').textContent = 'This browser cannot show 3D. Try Safari or Chrome.'; return; }
gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .3, 900); scene.fog = new T.Fog('#c4d5df', 160, 520);
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: new T.Vector3() }, g: { value: new T.Color() } },
  vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 a,b,s,g;varying vec3 v;void main(){vec3 n=normalize(v);float h=max(n.y,0.);vec3 c=mix(b,a,pow(h,.55));float k=max(dot(n,s),0.);c+=g*(pow(k,6.)*.25+pow(k,400.)*3.);gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
const sky = new T.Mesh(new T.SphereGeometry(600, 32, 16), skyM); scene.add(sky);
const hemi = new T.HemisphereLight('#dcecff', '#8a7450', .6), sunL = new T.DirectionalLight('#fff', 2); scene.add(hemi, sunL, sunL.target);
sunL.shadow.mapSize.set(2048, 2048); Object.assign(sunL.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 1, far: 420 }); sunL.shadow.bias = -.0006; sunL.shadow.normalBias = .12; sunL.target.position.set(0, 0, 25);
const pm = new T.PMREMGenerator(gl), envS = new T.Scene(); envS.add(new T.Mesh(sky.geometry, skyM)); let envT;
const world = Y.build(scene); let pool, ext;

const col = (h) => new T.Color(h);
function light() {
  const { alt, dir } = Y.sun(d.month, d.hour), day = Y.smooth(-6, 14, alt), up = Y.smooth(-1, 9, alt), gold = 1 - Y.smooth(2, 26, alt), u = skyM.uniforms;
  u.a.value.copy(col('#0a1330')).lerp(col('#3f7fbe'), day); u.b.value.copy(col('#1c2440')).lerp(col('#c5dbe6'), day).lerp(col('#f2a56b'), gold * Y.smooth(-9, 1, alt) * .75);
  u.s.value.copy(dir).normalize(); u.g.value.copy(col(gold > .5 ? '#ffb070' : '#fff3d8')).multiplyScalar(Y.smooth(-5, 2, alt));
  scene.fog.color.copy(u.b.value); hemi.intensity = Y.lerp(.1, .62, day); sunL.intensity = 2.5 * up; sunL.color.copy(col('#fff3df')).lerp(col('#ff9d55'), gold);
  sunL.position.copy(sunL.target.position).addScaledVector(dir, 200); const n = 1 - Y.smooth(-3, 8, alt);
  gl.toneMappingExposure = Y.lerp(1.15, .92, day);
  for (const l of pool.lights) l.intensity = n * 2.6; pool.water.emissive.set(pool.glow); pool.water.emissiveIntensity = n * .3; pool.shell.emissiveIntensity = Y.lerp(.3 * up + .04, 1.6, n); pool.shell.emissive.set(n > .5 ? pool.glow : '#cfeffc');
  for (const l of ext.lights) l.intensity = n * l.userData.k; for (const m of ext.glow) m.emissiveIntensity = n * 2.2; for (const l of world.lamps) l.intensity = n * 1.1; world.glass.emissiveIntensity = n * .55; world.lampGlass.emissiveIntensity = n * 2; world.roofline(d.roofline ? n : 0);
  const old = envT; envT = pm.fromScene(envS, 0, .1, 700); scene.environment = envT.texture; if (old) old.dispose();
  scene.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.userData.e) { o.material.userData.e = 1; if (o.material !== pool.water && o.material !== world.glass) o.material.envMapIntensity = .35; } });
  gl.shadowMap.needsUpdate = true;
}
const drop = (g) => { if (!g) return; scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); };
let lawn = false, flow = false; // flow: arrows and buried pipe, shown in the Drainage view
function rebuild() {
  drop(pool?.root); drop(ext?.root); pool = Pool.build(d); ext = Pool.extras(d); scene.add(pool.root, ext.root);
  if (lawn !== d.lawn) { lawn = d.lawn; world.paint(lawn); }
  if (ext.drain) ext.drain.flow.visible = flow; light(); facts(); dirty = true;
}

// ---------- geometry facts
const corners = (pad = 0) => { const a = d.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), l = d.len / 2 + pad, w = d.wid / 2 + pad; return [[-l, -w], [l, -w], [l, w], [-l, w]].map(([x, z]) => [d.x + x * c - z * s, d.z + x * s + z * c]); };
const rectDist = (ps, x0, x1, z0, z1) => { const R = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; if (ps.some(p => Y.inside(...p, R)) || R.some(p => Y.inside(...p, ps))) return 0; return Math.min(...ps.map(p => Y.lineDist(...p, R, true)), ...R.map(p => Y.lineDist(...p, ps, true))); };
const along = (n = 12) => { const c = corners(), r = []; c.forEach((a, i) => { const b = c[(i + 1) % 4]; for (let k = 0; k < n; k++) r.push([Y.lerp(a[0], b[0], k / n), Y.lerp(a[1], b[1], k / n)]); }); return r; };
let F = {};
function facts() {
  const pts = along(), P = S.patio, H = S.house, A = S.annex, level = [...S.edge, [-50, 109], [-50, -30], [57, -30]];
  F.house = Math.min(rectDist(corners(), H.x0, H.x1, H.z0, H.z1), rectDist(corners(), A.x0, A.x1, A.z0, A.z1)); F.wall = Math.min(...pts.map(p => p[0])) - S.wall.face;
  F.patio = rectDist(corners(), 0, P.x, 0, P.z); F.onHill = F.wall < 0;
  F.edge = Math.min(...pts.map(p => Y.lineDist(...p, S.edge) * (Y.inside(...p, level) ? 1 : -1)));
  const w = []; 
  if (F.house < 5) w.push(F.house <= 0 ? 'The pool overlaps the house.' : `Only ${ft(F.house)} from the house. Digging that close can affect the foundation.`);
  if (F.wall < 10) w.push(F.onHill ? 'The pool runs into the block wall or bank.' : `Only ${ft(F.wall)} from the block wall. It holds back the hill, so an engineer needs to approve digging here.`);
  if (F.edge < 0) w.push('Part of the pool is past the level pad, on the downhill slope.'); else if (F.edge < 15) w.push(`About ${ft(F.edge)} from the downhill edge. The soil there may be fill, so get a soils report before settling on this spot.`);
  const gz = S.patio.z - S.gazebo.fromEdge; F.gaz = rectDist(corners(), S.gazebo.x - 10, S.gazebo.x + 10, gz - 12, gz);
  if (F.gaz < 5 && F.house > 0) w.push(F.gaz <= 0 ? 'The pool runs under the gazebo, so the gazebo would have to move.' : `Only ${ft(F.gaz)} from the gazebo. Digging that close can undermine its posts.`);
  if (F.patio <= 0 && F.house > 0) w.push('The pool cuts into the existing patio, so some concrete has to come out.');
  if ((d.fill === 'turf' || d.fill === 'grass') && ext.fill.pit < Garden.PIT_CLEAR) w.push(`${d.fill === 'turf' ? 'Artificial turf' : 'Buffalograss'} would come within ${ft(ext.fill.pit)} of the fire pit. ${d.fill === 'turf' ? 'It can melt or burn' : 'It dries to straw in winter'}, and anything that burns should be ${Garden.PIT_CLEAR} ft away.`);
  if (ext.shed) { const gap = rectDist(corners(), ...ext.shed); if (gap < 5) w.push(gap <= 0 ? 'The pool overlaps the shed.' : `Only ${ft(gap)} from the shed. Digging that close can undermine it.`); }
  if (d.drain && !ext.drain) w.push('The drain pipe has no clear way across the yard with the pool here, so the drainage is hidden.');
  if (d.firepit && !ext.pit) w.push(`No spot left for the fire pit that is ${Garden.PIT_CLEAR} ft from the house, gazebo and shed, so it is hidden.`);
  $('warn').replaceChildren(...(w.length ? w : ['At least 5 ft from the house, 10 ft from the block wall and about 15 ft from the downhill edge.']).map(t => { const li = document.createElement('li'); li.textContent = t; if (!w.length) li.className = 'ok'; return li; }));
  money();
  $('sum').textContent = `${num(d.len)} × ${num(d.wid)} ft, about ${(Math.round(gallons() / 500) * 500).toLocaleString()} gallons`;
}
const num = (v) => (Math.round(v * 2) / 2).toString(), ft = (v) => Math.round(v) + ' ft', usd = (v) => '$' + Math.round(v).toLocaleString();
const gallons = () => { const s = d.shelf ? 6.5 : 0; return ((d.len - s) * d.wid * ((Math.min(3.5, d.depth) + d.depth) / 2 - .35) + s * d.wid * .75) * 7.48; };
const PACK = [[120, 45000], [200, 50000], [300, 55000], [450, 60000], [800, 75000]];
function money() {
  const a = d.len * d.wid; let base = PACK[0][1]; for (let i = 1; i < PACK.length; i++) { const [a0, p0] = PACK[i - 1], [a1, p1] = PACK[i]; if (a > a0) base = p0 + (Math.min(a, a1) - a0) / (a1 - a0) * (p1 - p0); } if (a > 800) base += (a - 800) * 43;
  const L = [[`Pool, ${num(d.len)} × ${num(d.wid)}`, base]]; if (d.spa) L.push(['Raised spa', 25000]); if (d.wall > 0) L.push([`Raised wall, ${num(d.len)} ft`, d.len * 150]); if (d.finish !== 'white') L.push(['Mini pebble interior', 5000]); if (d.fence) L.push(['Safety fence', 7000]);
  const f = Garden.FILL[d.fill], sq = ext.fill.area; if (f && sq) L.push([`${f[0]}, ${sq.toLocaleString()} sq ft`, sq * f[1], sq * f[2]]);
  let lo = L.reduce((s, l) => s + l[1], 0), hi = L.reduce((s, l) => s + (l[2] || l[1]), 0); if (d.deck > 0) { const k = d.deck + 1, q = (d.len + 2 * k) * (d.wid + 2 * k) - (d.len + 2) * (d.wid + 2); lo += q * 12; hi += q * 25; L.push([`New deck, ${Math.round(q)} sq ft`, q * 12, q * 25]); }
  if (ext.apron) { lo += ext.apron * 12; hi += ext.apron * 25; L.push([`Extra pool deck, ${ext.apron.toLocaleString()} sq ft`, ext.apron * 12, ext.apron * 25]); }
  const c = Garden.COURT, ca = ext.court.area; if (ca) { lo += ca * c[0]; hi += ca * c[1]; L.push([`Side yard concrete, ${ca.toLocaleString()} sq ft`, ca * c[0], ca * c[1]]); if (ext.court.hoop) { lo += 150; hi += 2000; L.push(['Basketball hoop', 150, 2000]); } }
  if (ext.drain) { const [a, b] = ext.drain.cost; lo += a; hi += b; L.push([`Drainage, ${ext.drain.feet} ft`, a, b]); }
  const r = (v) => Math.round(v / 1000); const tot = r(lo) === r(hi) ? `$${r(lo)}k` : `$${r(lo)}k–$${r(hi)}k`; $('total').textContent = tot;
  $('lines').replaceChildren(...L.map(l => [l[0], l[2] > l[1] ? `${usd(l[1])}–${usd(l[2])}` : usd(l[1])]).concat([['Total before exclusions', tot, 1]]).map(([t, v, k]) => { const e = document.createElement('div'), s = document.createElement('span'), b = document.createElement('b'); s.textContent = t; b.textContent = v; e.append(s, b); if (k) e.className = 't'; return e; }));
}

// ---------- form
const MON = 'January February March April May June July August September October November December'.split(' ');
const clock = (h) => { const m = Math.round(h * 60), H = Math.floor(m / 60); return `${(H + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
const R = (k, t, step, f) => ({ k, t, step, f }), O = (k, t, o) => ({ k, t, o }), B = (k, t, n) => ({ k, t, b: 1, n });
const UI = [['Pool', [R('len', 'Length', 1, v => v + ' ft'), R('wid', 'Width', 1, v => v + ' ft'), R('depth', 'Deepest point', .5, v => v + ' ft'), R('rot', 'Rotate', 5, v => v + '°'), B('spa', 'Raised spa'), B('shelf', 'Tanning shelf'), R('wall', 'Raised stone wall', .5, v => v ? v + ' ft high' : 'None'), R('falls', 'Waterfalls in the wall', 1, v => v || 'None')]],
  ['Finishes', [O('finish', 'Pool interior', [['white', 'White plaster', '#bfeaf0'], ['blue', 'Blue pebble', '#2f8fbd'], ['dark', 'Midnight pebble', '#173f63'], ['green', 'Lagoon pebble', '#36958b']]), R('deck', 'Deck width', 1, v => v ? v + ' ft' : 'None'), O('deckFinish', 'Deck surface', [['match', 'Match patio', '#b3aca2'], ['travertine', 'Travertine', '#d6c6a8'], ['sand', 'Sand', '#c8b08a'], ['grey', 'Grey broom', '#9d9d9b']]), B('join', 'Carry the deck to the patio'), B('toWall', 'Carry the deck to the block wall'), O('light', 'Pool lights', Object.entries(Pool.LIGHT).map(([k, c]) => [k, k[0].toUpperCase() + k.slice(1), c]))]],
  ['Yard', [B('court', 'Concrete basketball area', 'beside the house'), B('drain', 'Drainage concept', 'see the Drainage view'), B('shed', 'Shed in the back corner'), R('shedW', 'Shed length', 1, v => v + ' ft'), R('shedD', 'Shed depth', 1, v => v + ' ft'), B('path', 'Slate walking path'), O('around', 'Around the path stones', [['dirt', 'Dirt', '#b3895a'], ['clover', 'Grass and clover', '#64853f'], ['granite', 'Decomposed granite', '#c3b8a5'], ['pebbles', 'Pebbles', '#8f887c']]), O('fill', 'Cover the bare dirt', [['dirt', 'Leave dirt', '#c9a368'], ['gravel', 'Decomposed granite', '#c3b8a5'], ['pavers', 'Pavers', '#b3aca2'], ['turf', 'Artificial turf', '#547f40'], ['grass', 'Buffalograss', '#94a262']]),
    R('fillOut', 'How far past the pool line', 1, v => v ? v + ' ft' : 'Stop at pool line'), B('hardscape', 'Paver walkways and side gravel'), B('plants', 'Low-water planting beds'), B('firepit', 'Stone fire pit and bench', 'wood burning'), B('loungers', 'Loungers', 'needs 3 ft of deck'), B('fence', 'Safety fence', '$7,000'), B('lawn', 'Green lawn')]],
  ['Front of the house', [B('roofline', 'Roofline lights', 'on after dark')]],
  ['Sun and time', [R('hour', 'Time of day', .25, clock), R('month', 'Month', 1, v => MON[v])]]];
const mk = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const sync = [];
function push() { past.push(JSON.stringify(d)); if (past.length > 60) past.shift(); }
let raf = 0; const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; rebuild(); store.set('yard.now2', d); }); };
const skyOnly = new Set(['hour', 'month']);
for (const [title, items] of UI) {
  const fs = mk('fieldset', {}, mk('h2', { textContent: title }));
  for (const u of items) {
    const id = 'f-' + u.k;
    if (u.b) { const i = mk('input', { type: 'checkbox', id }), l = mk('label', { className: 'sw' }, mk('span', {}, u.t, ...(u.n ? [' ', mk('small', { textContent: u.n })] : [])), i); i.onchange = () => { push(); d[u.k] = i.checked; later(); }; sync.push(() => i.checked = d[u.k]); fs.append(l); }
    else if (u.o) { const w = mk('div', { className: 'opts' }); w.setAttribute('role', 'radiogroup'); w.setAttribute('aria-label', u.t); for (const [v, t, c] of u.o) { const b = mk('button', { type: 'button', id: id + '-' + v }, mk('i', { style: 'background:' + c }), t); b.setAttribute('role', 'radio'); b.onclick = () => { push(); d[u.k] = v; draw(); later(); }; sync.push(() => b.setAttribute('aria-checked', d[u.k] === v)); w.append(b); } fs.append(mk('div', { className: 'f' }, mk('div', { className: 'l', textContent: u.t }), w)); }
    else { const [a, b] = RANGE[u.k], i = mk('input', { type: 'range', id, min: a, max: b, step: u.step }), o = mk('output'); let live = 0; i.oninput = () => { if (!live) { push(); live = 1; } d[u.k] = +i.value; o.textContent = u.f(d[u.k]); if (skyOnly.has(u.k)) { light(); dirty = true; store.set('yard.now2', d); } else later(); }; i.onchange = () => live = 0; sync.push(() => { i.value = d[u.k]; o.textContent = u.f(d[u.k]); }); const l = mk('label', { htmlFor: id }, u.t, o); fs.append(mk('div', { className: 'f' }, l, i)); }
  } $('form').append(fs);
}
$('form').onsubmit = (e) => e.preventDefault();
const draw = () => sync.forEach(f => f());
const say = (t) => { $('msg').textContent = t; };
const load = (o) => { push(); d = clean(o); draw(); later(); };
$('undo').onclick = () => { if (!past.length) return say('Nothing to undo.'); d = clean(JSON.parse(past.pop())); draw(); later(); };
$('reset').onclick = () => { load(START); say('Back to the starting design. Undo brings yours back.'); };
let list = store.get('yard.saved'); if (!Array.isArray(list)) list = [];
function saved() { $('saved').replaceChildren(...list.map((s, i) => { const a = mk('button', { textContent: String(s.name) }), x = mk('button', { textContent: 'Delete' }); x.setAttribute('aria-label', 'Delete ' + s.name); a.onclick = () => { load(s.d); say('Opened ' + s.name + '.'); }; x.onclick = () => { list.splice(i, 1); store.set('yard.saved', list); saved(); }; return mk('li', {}, a, x); })); }
$('save').onclick = () => { const n = $('name').value.trim() || `Design ${list.length + 1}`; list.push({ name: n, d: { ...d } }); if (store.set('yard.saved', list)) say(`Saved ${n} on this device.`); else say('This browser blocked saving. Copy the link instead.'); $('name').value = ''; saved(); };
$('name').onkeydown = (e) => { if (e.key === 'Enter') $('save').click(); };
$('link').onclick = async () => { const h = 'd-' + btoa(JSON.stringify(d)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); history.replaceState(null, '', '#' + h); try { await navigator.clipboard.writeText(location.href); say('Link copied. Anyone who opens it sees this design.'); } catch { say('The address bar now links to this design. Copy it from there.'); } };
$('shot').onclick = () => { frame(true); $('view').toBlob(b => { const a = mk('a', { href: URL.createObjectURL(b), download: 'backyard.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('Picture downloaded.'); }); };

// ---------- camera
const o = { t: new T.Vector3(), r: 90, a: 0, e: .5 }; let goal = null, dirty = true;
const VIEWS = { // name: camera position, look-at
  Yard: () => [[4, 70, -42], [-8, 0, 50]], Overhead: () => [[0, 195, 36.1], [0, 0, 36]], 'Shed': () => [[-6, 15, 52], [-31, 3, 92]], 'Basketball': () => [[-10, 11, -2], [-40, 4, -20]], 'Drainage': () => [[3, 160, 48], [3, 0, 12]], 'From the gazebo': () => [[18, 5.6, S.patio.z - S.gazebo.fromEdge - 7], [d.x + 2, .5, d.z]], 'Slate path': () => [[14, 13, 60], [39, 0, 14]], 'Fire pit': () => { const [x, z] = ext.pit || [0, 58]; return [[x - 13, 8, z + 19], [x + 3, 1, z - 5]]; }, 'Upstairs window': () => [[7, 15.5, 1.5], [d.x + 1, 0, d.z + 3]],
  'Across the pool': () => { const a = d.rot * Math.PI / 180, k = d.wid / 2 + 13, at = (u, y, v) => [d.x + u * Math.cos(a) - v * Math.sin(a), y, d.z + u * Math.sin(a) + v * Math.cos(a)]; return [at(-9, 6.5, k), at(5, 2.5, -24)]; }, 'From the hill': () => [[-72, 27, 62], [2, 0, 32]],
  'Front of house': () => [[15, 6, -94], [13, 9.5, -42]], 'Flower bed': () => [[47, 5, -77], [23, 6.5, -45]] };
const setGoal = ([p, t], jump) => { const v = new T.Vector3(...p).sub(new T.Vector3(...t)), g = { t: new T.Vector3(...t), r: v.length(), a: Math.atan2(v.x, v.z), e: Math.asin(v.y / v.length()) };
  const asp = cam.aspect; if (asp < 1 && g.e > .2 && g.r > 60) g.r *= Math.min(1.35, 1 / asp); while (g.a - o.a > Math.PI) g.a -= 2 * Math.PI; while (g.a - o.a < -Math.PI) g.a += 2 * Math.PI; if (jump || matchMedia('(prefers-reduced-motion:reduce)').matches) { o.t.copy(g.t); o.r = g.r; o.a = g.a; o.e = g.e; goal = null; } else goal = g; dirty = true; };
const show = (n, jump) => { flow = n === 'Drainage'; if (ext?.drain) ext.drain.flow.visible = flow; setGoal(VIEWS[n](), jump); };
for (const n in VIEWS) { const b = mk('button', { textContent: n }); b.onclick = () => show(n); $('cams').append(b); }
const street = () => cam.position.z < -44 && cam.position.y < 45; // down in front of the house, not looking over the roof into the yard
const place = () => { o.e = Y.clamp(o.e, -.25, 1.5705); o.r = Y.clamp(o.r, 6, 230); o.t.x = Y.clamp(o.t.x, -90, 70); o.t.z = Y.clamp(o.t.z, -60, 140); o.t.y = Y.clamp(o.t.y, 0, 25); cam.position.set(o.t.x + o.r * Math.sin(o.a) * Math.cos(o.e), o.t.y + o.r * Math.sin(o.e), o.t.z + o.r * Math.cos(o.a) * Math.cos(o.e)); cam.position.y = Math.max(cam.position.y, Y.ground(cam.position.x, cam.position.z) + 3); cam.lookAt(o.t); cam.updateMatrixWorld();
  const tz = street() ? -45 : 25; if (sunL.target.position.z !== tz) { sunL.target.position.z = tz; light(); } }; // shadows follow to the street side
const cv = $('view'), ptr = new Map(), ray = new T.Raycaster(); let moving = false, grab = null, moved = false;
const hit = (e) => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3()); };
$('move').onclick = () => { moving = !moving; $('move').setAttribute('aria-pressed', moving); $('move').textContent = moving ? 'Done moving' : 'Move pool'; if (moving) { show('Overhead'); say(''); } };
let dims = true; $('dims').onclick = () => { dims = !dims; $('dims').setAttribute('aria-pressed', dims); dirty = true; };
const pan = (dx, dy) => { const k = o.r / cv.clientHeight, s = Math.sin(o.a), c = Math.cos(o.a); o.t.x -= (dx * c + dy * s) * k; o.t.z -= (-dx * s + dy * c) * k; };
cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); goal = null; if (moving && ptr.size === 1) { const p = hit(e); if (p) { grab = [d.x - p.x, d.z - p.z]; moved = false; } } else grab = null; };
cv.onpointermove = (e) => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
  if (ptr.size === 1) { if (grab) { const h = hit(e); if (h && Math.abs(dx) + Math.abs(dy) > 0) { if (!moved) { push(); moved = true; } d.x = Y.clamp(Math.round((h.x + grab[0]) * 2) / 2, ...RANGE.x); d.z = Y.clamp(Math.round((h.z + grab[1]) * 2) / 2, ...RANGE.z); later(); } } else if (e.buttons === 2 || e.shiftKey) pan(dx, dy); else { o.a -= dx * .006; o.e += dy * .005; } }
  else if (ptr.size === 2) { const q = [...ptr].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - q[0], p[1] - q[1]), b = Math.hypot(e.clientX - q[0], e.clientY - q[1]); if (a > 5 && b > 5) o.r *= a / b; pan(dx / 2, dy / 2); }
  ptr.set(e.pointerId, [e.clientX, e.clientY]); dirty = true; };
cv.onpointerup = cv.onpointercancel = (e) => { ptr.delete(e.pointerId); grab = null; };
cv.oncontextmenu = (e) => e.preventDefault(); cv.addEventListener('wheel', (e) => { e.preventDefault(); goal = null; o.r *= Math.exp(e.deltaY * .001); dirty = true; }, { passive: false });

// ---------- hide the options so the 3D view fills the screen
const side = matchMedia('(orientation:landscape) and (min-width:560px) and (max-height:500px)'); // phone held sideways, same query as style.css
let full = false; const setFull = (v) => { full = v; document.querySelector('main').classList.toggle('full', v); $('opts').setAttribute('aria-expanded', !v); $('opts').textContent = v ? 'Show options' : 'Hide options'; };
$('opts').onclick = () => setFull(!full);
side.addEventListener('change', () => setFull(side.matches)); setFull(side.matches); // sideways starts full screen, upright brings the options back

// ---------- measurement labels and lines
const lm = new T.LineBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true }), lines = new T.LineSegments(new T.BufferGeometry(), lm); lines.renderOrder = 9; lines.frustumCulled = false; scene.add(lines);
const lab = [...Array(6)].map((_, i) => { const s = mk('span'); if (i < 2) s.className = 'p'; $('labels').append(s); return s; });
function measure() {
  const water = flow && ext.drain, show = (dims || water) && !street(); lines.visible = show; const c = corners(), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], M = [], seg = [], pts = along(8);
  M.push([mid(c[0], c[1]), num(d.len) + ' ft'], [mid(c[1], c[2]), num(d.wid) + ' ft']);
  const w = pts.reduce((a, b) => b[0] < a[0] ? b : a); if (F.wall > 0) { seg.push([S.wall.face, w[1]], w); M.push([mid([S.wall.face, w[1]], w), ft(F.wall) + ' to block wall']); }
  const h = pts.reduce((a, b) => b[1] < a[1] ? b : a), hx = Y.clamp(d.x, S.house.x0, S.house.x1); if (h[1] > 0 && hx > d.x - d.len / 2 && hx < d.x + d.len / 2) { seg.push([hx, 0], [hx, h[1]]); M.push([[hx, h[1] * .45], ft(h[1]) + ' to house']); }
  const side = pts.filter(p => p[0] < 0 && p[1] > 2 && p[1] < S.patio.z - 2); if (side.length && F.patio > 0) { const q = side.reduce((a, b) => b[0] > a[0] ? b : a); seg.push([0, q[1]], q); M.push([mid([0, q[1]], q), ft(-q[0]) + ' to patio']); }
  let best = [1e9]; for (const p of pts) for (let i = 0; i < S.edge.length - 1; i++) { const [a, b] = [S.edge[i], S.edge[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = Y.clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), q = [a[0] + t * dx, a[1] + t * dz], m = Math.hypot(p[0] - q[0], p[1] - q[1]); if (m < best[0]) best = [m, p, q]; }
  if (F.edge > 0) { seg.push(best[1], best[2]); M.push([mid(best[1], best[2]), `~${ft(F.edge)} to slope`]); }
  if (water) { M.splice(0, M.length, ...water.labels); seg.length = 0; }
  lines.geometry.setAttribute('position', new T.Float32BufferAttribute(seg.flatMap(p => [p[0], .45, p[1]]), 3));
  const W = cv.clientWidth, H = cv.clientHeight, v = new T.Vector3();
  lab.forEach((s, i) => { const m = show && M[i]; if (m) { v.set(m[0][0], .6, m[0][1]).project(cam); if (v.z < 1 && Math.abs(v.x) < .98 && Math.abs(v.y) < .95) { s.textContent = m[1]; s.hidden = false; s.style.transform = `translate(${(v.x + 1) * W / 2}px,${(1 - v.y) * H / 2}px) translate(-50%,-50%)`; return; } } s.hidden = true; });
}
function size() { const w = $('stage').clientWidth, h = $('stage').clientHeight; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 60 : 50; cam.updateProjectionMatrix(); dirty = true; }
let last = 0; const still = matchMedia('(prefers-reduced-motion:reduce)');
function frame(force) {
  if (goal) { const k = .12; o.t.lerp(goal.t, k); o.r += (goal.r - o.r) * k; o.a += (goal.a - o.a) * k; o.e += (goal.e - o.e) * k; if (Math.abs(goal.r - o.r) < .05 && o.t.distanceTo(goal.t) < .05 && Math.abs(goal.a - o.a) < .002) goal = null; dirty = true; }
  const t = performance.now(); if (!force && !dirty && (still.matches || t - last < 32)) return; last = t; dirty = false;
  if (!still.matches) { const s = t / 1000; pool.ripple.offset.set(s * .012, s * .018); pool.caustic.offset.set(Math.sin(s * .25) * .15, s * .02); }
  place(); measure(); gl.render(scene, cam);
}
new ResizeObserver(size).observe($('stage')); addEventListener('hashchange', () => { const h = fromHash(); if (h) load(h); });
size(); draw(); saved(); rebuild(); setGoal(VIEWS.Yard(), true); $('wait').remove();
(function loop() { requestAnimationFrame(loop); if (!document.hidden) frame(); })();
window.app = { get d() { return d; }, load, view: (n) => show(n, true), frame };
})();
