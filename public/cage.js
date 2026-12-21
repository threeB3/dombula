// 3D tombala küresi (three.js r128, global THREE). Sahne bir kez kurulur ve asla yeniden kurulmaz.
// Çekilen büyük top kamera uzayında konumlanır: ekran dik de olsa yatay da olsa tamamı görünür
// ve yeni çekilişe kadar yerinde kalır.
const R = 2, BR = 0.19, CY = 0.45, MAX = 90;
const COLS = [0xFF6F52, 0xFFD766, 0x43C98B, 0x8EC5F5, 0xFF9CC2, 0xB9A5F2];
const KIND = { golden: 1, thief: 2, swap: 3 };
const KIND_COL = { 1: 0xFFC400, 2: 0x1B2350, 3: 0xFF3FA4 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function createCage(stage, canvas) {
  const THREE = window.THREE;
  const api = { ok: false, spin: async () => { await sleep(1200); }, setCount() {}, setSpecials() {}, dropIn() {}, escape: async () => {}, dispose() {} };
  if (!THREE) return api;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return api; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb7cfe6, 0.95));
  const sun = new THREE.DirectionalLight(0xffffff, 0.85); sun.position.set(4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -2.6; floor.receiveShadow = true; scene.add(floor);
  const blue = new THREE.MeshStandardMaterial({ color: 0x2F63D6, roughness: 0.35, metalness: 0.15 }), navy = new THREE.MeshStandardMaterial({ color: 0x1B2350, roughness: 0.4, metalness: 0.2 });
  const V = (x, y, z) => new THREE.Vector3(x, y, z), X = R + 0.3;
  const tube = (a, b, r, mat) => { const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.castShadow = true; return m; };
  for (const s of [-1, 1]) {
    scene.add(tube(V(s * X, CY, 0), V(s * X, -2.55, 1.5), 0.09, blue), tube(V(s * X, CY, 0), V(s * X, -2.55, -1.5), 0.09, blue), tube(V(s * X, -2.55, -1.5), V(s * X, -2.55, 1.5), 0.09, blue));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 24), navy); hub.rotation.z = Math.PI / 2; hub.position.set(s * X, CY, 0); hub.castShadow = true; scene.add(hub);
  }
  scene.add(tube(V(-X, -2.55, -1.5), V(X, -2.55, -1.5), 0.09, blue));
  const spinGroup = new THREE.Group(); spinGroup.position.y = CY; scene.add(spinGroup);
  const ringG = new THREE.TorusGeometry(R + 0.07, 0.04, 8, 72);
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.add(new THREE.Mesh(ringG, navy)); g.rotation.x = i * Math.PI / 6; spinGroup.add(g); }
  for (const lat of [-1.1, 0, 1.1]) { const rr = Math.sqrt((R + 0.07) ** 2 - lat * lat), r = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.035, 8, 64), navy); r.rotation.y = Math.PI / 2; r.position.x = lat; spinGroup.add(r); }
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R + 0.06, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xE8F4FF, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false })); glass.renderOrder = 2; spinGroup.add(glass);
  spinGroup.add(tube(V(X + 0.12, 0, 0), V(X + 0.12, 1.0, 0), 0.08, blue), tube(V(X + 0.08, 1.0, 0), V(X + 0.95, 1.0, 0), 0.15, navy));

  // toplar
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(BR, 18, 14), new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.08 }), MAX);
  balls.castShadow = true; balls.position.y = CY; balls.frustumCulled = false; scene.add(balls);
  const pos = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), col = new Uint8Array(MAX), kind = new Uint8Array(MAX);
  const m4 = new THREE.Matrix4(), tmpC = new THREE.Color(), tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), one = V(1, 1, 1);
  let count = MAX, omega = 0, awakeUntil = 0, lastT = 0, anim = null, pendingCount = null, disposed = false, rafId = 0;
  const paint = (i) => { balls.setColorAt(i, tmpC.setHex(kind[i] ? KIND_COL[kind[i]] : COLS[col[i]])); };
  for (let i = 0; i < MAX; i++) { let x, y, z; do { x = (Math.random() * 2 - 1) * 1.6; y = (Math.random() * 2 - 1) * 1.6; z = (Math.random() * 2 - 1) * 1.6; } while (x * x + y * y + z * z > 2.6); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i] = i % COLS.length; paint(i); }
  balls.instanceColor.needsUpdate = true;

  // çekilen büyük top
  const featureMat = new THREE.MeshPhysicalMaterial({ roughness: 0.3, metalness: 0.05, clearcoat: 0.4 });
  const feature = new THREE.Mesh(new THREE.SphereGeometry(BR, 40, 28), featureMat); feature.castShadow = true; feature.visible = false; scene.add(feature);
  let featureScale = 3.2;

  function ballTexture(n, type) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    const base = type === 'golden' ? '#F6C63B' : type === 'thief' ? '#1B2350' : type === 'swap' ? '#FF9CC2' : '#FFFFFF';
    const stripe = type === 'golden' ? '#C98A00' : type === 'thief' ? '#000000' : type === 'swap' ? '#D9488A' : ['#FF6F52', '#E0A100', '#43C98B', '#3B8FE0', '#E0559A', '#7C6BE0'][n % 6];
    x.fillStyle = base; x.fillRect(0, 0, 512, 256);
    x.fillStyle = stripe; x.fillRect(0, 44, 512, 26); x.fillRect(0, 186, 512, 26); if (type === 'thief') x.fillRect(0, 96, 512, 64);
    for (const cx of [128, 384]) {
      x.beginPath(); x.arc(cx, 128, 62, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 7; x.strokeStyle = stripe; x.stroke();
      x.fillStyle = '#1B2350'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "82px 'Lilita One','Arial Black',sans-serif"; x.fillText(String(n), cx, 126);
      x.fillRect(cx - 26, 166, 52, 6);
    }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  // Büyük topun durduğu yer: kameranın önünde, sol altta, tamamı görünür.
  function rest() {
    const d = 6.2, halfH = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfW = halfH * camera.aspect;
    const scale = Math.min(3.2, (Math.min(halfW, halfH) * 0.4) / BR), r = BR * scale, margin = 0.16;
    const x = -Math.max(0, Math.min(halfW - r - margin, 1.2)), y = -Math.max(0, halfH - r - margin) * 0.8;
    camera.updateMatrixWorld();
    return { p: camera.localToWorld(tmpV.set(x, y, -d)).clone(), scale };
  }
  function placeAtRest() { const t = rest(); featureScale = t.scale; feature.position.copy(t.p); feature.scale.setScalar(t.scale); feature.quaternion.copy(camera.quaternion); }

  let baseZ = 11.5;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    baseZ = 11.5 * Math.max(1, 1.12 / camera.aspect);
    camera.position.set(0, 1.0, baseZ); camera.lookAt(0, -0.25, 0); camera.updateProjectionMatrix();
    if (feature.visible && !anim) placeAtRest();
    wake(0.6); renderOnce();
  }
  const wake = (sec) => { awakeUntil = Math.max(awakeUntil, performance.now() + sec * 1000); };
  function physics(dt) {
    const lim = R - BR, e = 0.5;
    for (let i = 0; i < count; i++) {
      const a = i * 3; vel[a + 1] -= 9.8 * dt;
      if (omega) { vel[a] += (Math.random() - 0.5) * 14 * dt; vel[a + 1] += (Math.random() - 0.5) * 8 * dt; vel[a + 2] += (Math.random() - 0.5) * 8 * dt; }
      pos[a] += vel[a] * dt; pos[a + 1] += vel[a + 1] * dt; pos[a + 2] += vel[a + 2] * dt;
      const d = Math.hypot(pos[a], pos[a + 1], pos[a + 2]);
      if (d > lim) {
        const nx = pos[a] / d, ny = pos[a + 1] / d, nz = pos[a + 2] / d; pos[a] = nx * lim; pos[a + 1] = ny * lim; pos[a + 2] = nz * lim;
        const vn = vel[a] * nx + vel[a + 1] * ny + vel[a + 2] * nz; if (vn > 0) { vel[a] -= (1 + e) * vn * nx; vel[a + 1] -= (1 + e) * vn * ny; vel[a + 2] -= (1 + e) * vn * nz; }
        const f = Math.min(1, 9 * dt); vel[a + 1] += (-omega * pos[a + 2] - vel[a + 1]) * f; vel[a + 2] += (omega * pos[a + 1] - vel[a + 2]) * f; vel[a] *= 1 - 0.5 * f;
      }
      const dm = 1 - 0.35 * dt; vel[a] *= dm; vel[a + 1] *= dm; vel[a + 2] *= dm;
    }
    const D = BR * 2, D2 = D * D;
    for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) {
      const a = i * 3, b = j * 3, dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < D2 && d2 > 1e-8) {
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, p = (D - d) / 2;
        pos[a] -= nx * p; pos[a + 1] -= ny * p; pos[a + 2] -= nz * p; pos[b] += nx * p; pos[b + 1] += ny * p; pos[b + 2] += nz * p;
        const rv = (vel[b] - vel[a]) * nx + (vel[b + 1] - vel[a + 1]) * ny + (vel[b + 2] - vel[a + 2]) * nz;
        if (rv < 0) { const k = -(1 + 0.55) * rv / 2; vel[a] -= k * nx; vel[a + 1] -= k * ny; vel[a + 2] -= k * nz; vel[b] += k * nx; vel[b + 1] += k * ny; vel[b + 2] += k * nz; }
      }
    }
  }
  function renderOnce() {
    for (let i = 0; i < count; i++) { const sc = kind[i] ? 1.28 : 1; m4.compose(tmpV.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), tmpQ.identity(), one.set(sc, sc, sc)); balls.setMatrixAt(i, m4); }
    balls.count = count; balls.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function loop(t) {
    if (disposed) return; rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016); lastT = t;
    if (anim) anim();
    if (performance.now() > awakeUntil && !anim) return;
    physics(dt / 2); physics(dt / 2); spinGroup.rotation.x += omega * dt;
    renderOnce();
  }
  // İstenen türde en alttaki topu küreden çıkarır.
  function take(type) {
    if (count <= 0) return V(0, -R + CY, 0);
    const want = KIND[type] || 0; let lo = -1;
    for (let i = 0; i < count; i++) if (kind[i] === want && (lo < 0 || pos[i * 3 + 1] < pos[lo * 3 + 1])) lo = i;
    if (lo < 0) { lo = 0; for (let i = 1; i < count; i++) if (pos[i * 3 + 1] < pos[lo * 3 + 1]) lo = i; }
    const out = V(pos[lo * 3], pos[lo * 3 + 1] + CY, pos[lo * 3 + 2]), last = count - 1;
    for (let k = 0; k < 3; k++) { pos[lo * 3 + k] = pos[last * 3 + k]; vel[lo * 3 + k] = vel[last * 3 + k]; }
    col[lo] = col[last]; kind[lo] = kind[last]; kind[last] = 0; paint(lo); balls.instanceColor.needsUpdate = true; count--;
    return out;
  }
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const endAnim = () => { anim = null; omega = 0; camera.position.z = baseZ; if (pendingCount !== null) { count = pendingCount; pendingCount = null; } wake(4); };

  api.ok = true;
  api.spin = (n, type) => new Promise((resolve) => {
    const special = !!type, t0 = performance.now(), SPIN = special ? 2350 : 1900, FLY = special ? 1150 : 800;
    let from = null, released = false, done = false;
    const oldScale = feature.visible ? feature.scale.x : 0;
    const finish = () => { if (done) return; done = true; clearTimeout(safety); if (!released) { take(type); featureMat.map = ballTexture(n, type); featureMat.needsUpdate = true; } feature.visible = true; placeAtRest(); endAnim(); renderOnce(); resolve(); };
    const safety = setTimeout(finish, SPIN + FLY + 1500);      // sekme arka plandaysa ya da kare gelmezse yine de biter
    wake(10);
    anim = () => {
      const s = performance.now() - t0;
      if (!released) { if (s < 250 && oldScale) feature.scale.setScalar(Math.max(0.001, oldScale * (1 - s / 250))); else feature.visible = false; }
      omega = s < 500 ? 7.5 * s / 500 : s < SPIN - 600 ? 7.5 : s < SPIN ? 7.5 * (1 - (s - (SPIN - 600)) / 600) : 0;
      if (special && s > SPIN - 500) camera.position.z = baseZ - 1.3 * ease(Math.min(1, (s - (SPIN - 500)) / 900));
      if (s >= SPIN && !released) {
        released = true; from = take(type);
        if (featureMat.map) featureMat.map.dispose();
        featureMat.map = ballTexture(n, type); featureMat.metalness = type === 'golden' ? 0.5 : 0.05; featureMat.roughness = special ? 0.14 : 0.3; featureMat.clearcoat = special ? 1 : 0.4; featureMat.needsUpdate = true;
        feature.visible = true;
      }
      if (released) {
        const k = Math.min(1, (s - SPIN) / FLY), q = ease(k), to = rest();
        feature.position.set(from.x + (to.p.x - from.x) * q, from.y + (to.p.y - from.y) * q - Math.sin(k * Math.PI) * 0.9, from.z + (to.p.z - from.z) * q);
        feature.scale.setScalar(1 + (to.scale - 1) * q);
        feature.quaternion.copy(camera.quaternion); feature.rotateX((1 - q) * Math.PI * 4);
        if (k >= 1) finish();
      }
    };
  });
  // Hırsız kaçışı: büyük top komik bir yay çizip küreye geri atlar.
  api.escape = () => new Promise((resolve) => {
    if (!feature.visible) { resolve(); return; }
    const t0 = performance.now(), start = feature.position.clone(), sc = feature.scale.x; let done = false;
    const finish = () => { if (done) return; done = true; clearTimeout(safety); feature.visible = false; endAnim(); renderOnce(); resolve(); };
    const safety = setTimeout(finish, 2200); wake(4);
    anim = () => { const k = Math.min(1, (performance.now() - t0) / 1000), q = ease(k);
      feature.position.set(start.x * (1 - q), start.y * (1 - q) + Math.sin(k * Math.PI) * 2.4 + CY * q, start.z * (1 - q));
      feature.scale.setScalar(Math.max(1, sc * (1 - q * 0.7))); feature.rotateZ(0.5);
      if (k >= 1) finish(); };
  });
  // Özel topların küreye düşüşü: kısa bir dönüş ve yakınlaşma.
  api.dropIn = () => {
    if (anim) return; const t0 = performance.now(); wake(5);
    anim = () => { const k = Math.min(1, (performance.now() - t0) / 1500), z = Math.sin(k * Math.PI); camera.position.z = baseZ - 1.5 * z; omega = 3 * z; if (k >= 1) endAnim(); };
  };
  // Küredeki özel top sayıları: sıradan topların bir kısmı parlak renkli ve iri olur.
  api.setSpecials = (c) => {
    for (const [name, k] of Object.entries(KIND)) {
      let have = 0; for (let i = 0; i < count; i++) if (kind[i] === k) have++;
      const want = Math.max(0, c?.[name] || 0);
      for (let i = 0; i < count && have < want; i++) if (!kind[i]) { kind[i] = k; paint(i); have++; }
      for (let i = 0; i < count && have > want; i++) if (kind[i] === k) { kind[i] = 0; paint(i); have--; }
    }
    balls.instanceColor.needsUpdate = true; wake(1.5);
  };
  api.setCount = (c) => { c = Math.max(0, Math.min(MAX, c)); if (anim) pendingCount = c; else if (c !== count) { count = c; wake(2); } };
  api.hideBall = () => { feature.visible = false; wake(0.5); };
  api.dispose = () => { disposed = true; cancelAnimationFrame(rafId); ro.disconnect(); renderer.dispose(); };

  const ro = new ResizeObserver(resize); ro.observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !disposed) { wake(1); renderOnce(); } });
  resize(); wake(4); rafId = requestAnimationFrame(loop);
  return api;
}
