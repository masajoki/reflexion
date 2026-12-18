'use strict';
// ---- Games 1-5 ----
const G = {}; // shared scenery helpers
{
  const { box, cyl, sph, group, mat, basic } = RX;

  G.crowd = (x, z, w, rows, faceZ = 1, y0 = 0) => {
    // stepped grandstand along x, crowd facing +z (faceZ=1) or -z
    const s = faceZ;
    for (let r = 0; r < rows; r++) box(w, 0.5, 1.0, r % 2 ? 0x8d929c : 0x9ea3ad, x, y0 + 0.25 + r * 0.5, z - s * r * 1.0);
    box(w, rows * 0.5 + 2, 0.4, 0x5d6370, x, y0 + (rows * 0.5 + 2) / 2, z - s * rows * 1.0);
    box(w + 0.4, 0.2, rows + 1, 0xdedede, x, y0 + rows * 0.5 + 2.2, z - s * (rows - 1) / 2);
    const n = Math.floor(w / 0.55) * rows;
    const im = new THREE.InstancedMesh(RX_BOX, mat(0xffffff), n);
    const M = new THREE.Matrix4(), C = new THREE.Color();
    const pal = [0xd62828, 0xf4a300, 0x2f7fd6, 0xf1f1f1, 0x2a9d4f, 0x9b5de5, 0x222222, 0xff8fa3, 0x00b4d8];
    let i = 0;
    for (let r = 0; r < rows; r++) for (let k = 0; k < Math.floor(w / 0.55); k++) {
      const px = x - w / 2 + 0.3 + k * 0.55 + (Math.random() - 0.5) * 0.12;
      M.makeScale(0.36, 0.5 + Math.random() * 0.15, 0.3); M.setPosition(px, y0 + 0.5 + r * 0.5 + 0.28, z - s * r * 1.0);
      im.setMatrixAt(i, M); im.setColorAt(i, C.setHex(pal[(Math.random() * pal.length) | 0])); i++;
    }
    RX.scene.add(im); return im;
  };
  const RX_BOX = new THREE.BoxGeometry(1, 1, 1);

  G.tree = (x, z, s = 1, c = 0x2f6b2a) => {
    cyl(0.12 * s, 1.0 * s, 0x5b3b22, x, 0.5 * s, z, RX.scene, 5);
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 2.6 * s, 6), mat(c)); m.position.set(x, 2.2 * s, z); RX.scene.add(m);
  };
  G.mountains = (r = 420, n = 14, cols = [0x5e7fa8, 0x6b8db5, 0x7d9cc0, 0x58779e], h = [40, 110]) => {
    const g = new THREE.Group(); RX.scene.add(g);   // returned so a scene that travels far can keep the ring centred on the camera
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + Math.random() * 0.2, hh = RX.rnd(h[0], h[1]);
      const m = new THREE.Mesh(new THREE.ConeGeometry(RX.rnd(60, 120), hh, 5), mat(cols[i % cols.length]));
      m.position.set(Math.cos(a) * r, hh / 2 - 4, Math.sin(a) * r); m.rotation.y = Math.random() * 3; g.add(m);
    }
    return g;
  };
  // low-poly F1 car facing -z. origin = ground under the driver's hips. own=true leaves the cockpit open for the onboard camera
  // ---------- F1 car, current ground-effect era proportions (metres) ----------
  // Origin at ground level midway between the axles; the car points to -z.
  // Wheelbase 3.6 m (front axle z=-1.8, rear z=+1.8), overall width 2.0 m, length ~5.5 m,
  // 18-inch wheels 720 mm across, front tyres 305 mm wide, rears 405 mm. The nose ends ~0.9 m ahead of the front axle.
  const dsMat = {};
  const dmat = c => dsMat[c] || (dsMat[c] = new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 22, specular: 0x262626, side: THREE.DoubleSide }));
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  // body made of chamfered rectangular sections along z: {z, w, t (top), b (bottom), x?, c? (chamfer)}
  G.loft = (secs, c, p, ch = 0.06) => {
    const N = 8, pos = [], idx = [];
    for (const s of secs) {
      const hw = s.w / 2, h = s.t - s.b, x0 = s.x || 0;
      const ct = Math.min(s.c ?? ch, hw * 0.48, h * 0.48), cb = Math.min(s.cb ?? ct, hw * 0.48, h * 0.48);
      for (const [x, y] of [[-hw + ct, s.t], [hw - ct, s.t], [hw, s.t - ct], [hw, s.b + cb], [hw - cb, s.b], [-hw + cb, s.b], [-hw, s.b + cb], [-hw, s.t - ct]]) pos.push(x + x0, y, s.z);
    }
    const M = secs.length;
    for (let i = 0; i < M - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; idx.push(a, a + N, b, b, a + N, b + N); }
    for (const i of [0, M - 1]) {
      const ctr = pos.length / 3; let cx = 0, cy = 0;
      for (let j = 0; j < N; j++) { cx += pos[(i * N + j) * 3]; cy += pos[(i * N + j) * 3 + 1]; }
      pos.push(cx / N, cy / N, secs[i].z);
      const out = i === 0 ? secs[0].z - secs[1].z : secs[M - 1].z - secs[M - 2].z;   // each end cap faces outward
      for (let j = 0; j < N; j++) { const q = i * N + j, r = i * N + (j + 1) % N; if (out > 0) idx.push(ctr, r, q); else idx.push(ctr, q, r); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, typeof c === 'object' ? c : dmat(c)); p.add(m); return m;
  };
  // a bar between two points
  const Y = new THREE.Vector3(0, 1, 0);
  G.rod = (a, b, t, c, p) => {
    const d = new THREE.Vector3().subVectors(b, a), m = box(t, d.length(), t, c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, p);
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m;
  };
  // ---------- people: limbs and hands built from anatomy, not rods ----------
  // A limb segment between two points: a loft of cross-sections along it (u 0..1 from a to b, w across, h along the
  // 'up' hint), made at unit length and stretched to fit, so it can be re-aimed every frame with set(a, b, up).
  const _sx = new THREE.Vector3(), _sy = new THREE.Vector3(), _sz = new THREE.Vector3(), _sm = new THREE.Matrix4();
  G.seg = (profile, c, p) => {
    const g = new THREE.Group(); p.add(g);
    G.loft(profile.map(q => ({ z: q.u, w: q.w, t: q.h / 2 + (q.dy || 0), b: -q.h / 2 + (q.dy || 0), c: Math.min(q.w, q.h) * 0.3 })), c, g, 0.01);
    g.set = (a, b, up) => {
      _sz.subVectors(b, a); const L = _sz.length(); if (L < 1e-6) return g; _sz.multiplyScalar(1 / L);
      _sx.crossVectors(up, _sz); if (_sx.lengthSq() < 1e-8) _sx.set(1, 0, 0).cross(_sz); _sx.normalize(); _sy.crossVectors(_sz, _sx);
      g.quaternion.setFromRotationMatrix(_sm.makeBasis(_sx, _sy, _sz)); g.position.copy(a); g.scale.set(1, 1, L); return g;
    };
    return g;
  };
  // the same, as one box (w across, h along 'up')
  G.blk = (w, h, c, p) => {
    const g = new THREE.Group(); p.add(g); RX.box(w, h, 1, c, 0, 0, 0.5, g);
    g.set = (a, b, up) => {
      _sz.subVectors(b, a); const L = _sz.length(); if (L < 1e-6) return g; _sz.multiplyScalar(1 / L);
      _sx.crossVectors(up, _sz); if (_sx.lengthSq() < 1e-8) _sx.set(1, 0, 0).cross(_sz); _sx.normalize(); _sy.crossVectors(_sz, _sx);
      g.quaternion.setFromRotationMatrix(_sm.makeBasis(_sx, _sy, _sz)); g.position.copy(a); g.scale.set(1, 1, L); return g;
    };
    return g;
  };
  // Arm cross-sections of an adult man (widths across, depths front-back, metres): upper arm ~10 cm through the biceps
  // (32 cm round), forearm widest just below the elbow (~9 cm) narrowing to a flat wrist ~6 x 4 cm.
  G.UPPER_ARM = [{ u: 0, w: 0.115, h: 0.11 }, { u: 0.18, w: 0.108, h: 0.104 }, { u: 0.5, w: 0.094, h: 0.1, dy: 0.004 }, { u: 0.8, w: 0.086, h: 0.084 }, { u: 1, w: 0.082, h: 0.074 }];
  // a short (T-shirt) sleeve: loose round the top of the upper arm, open at the end; set it over the first half
  G.SLEEVE = [{ u: 0, w: 0.14, h: 0.13 }, { u: 0.5, w: 0.135, h: 0.125 }, { u: 1, w: 0.13, h: 0.12 }];
  G.FOREARM = [{ u: 0, w: 0.084, h: 0.078 }, { u: 0.2, w: 0.092, h: 0.08 }, { u: 0.5, w: 0.078, h: 0.062 }, { u: 0.8, w: 0.064, h: 0.046 }, { u: 1, w: 0.06, h: 0.04 }];
  // Hand. Frame: origin at the wrist joint, +y toward the fingers, +z out of the palm, +x toward the thumb (right hand;
  // a left hand is the same mirrored). Joint layout from anatomy: the knuckles (MCP joints) ~9-10 cm from the wrist
  // (2nd metacarpal ~70 mm, carpals ~25 mm), little finger's lower; each finger has three phalanges, lengths ~1 : 0.6 : 0.45,
  // finger lengths after a 2024 photographic study (index 64, middle 71, ring 66, little 53 mm past the crease, which
  // lies ~2 cm past the knuckle). The thumb's base joint (CMC) is at the wrist on the thumb side, NOT at the knuckle line:
  // its metacarpal (~45 mm) leaves the palm there, then two phalanges (~32 and ~26 mm).
  const FING = [   // MCP position (x, y), phalanx lengths, width
    { x: 0.03, y: 0.094, L: [0.043, 0.025, 0.019], w: 0.021 },   // widths: at the middle joint, ~2 cm
    { x: 0.009, y: 0.097, L: [0.047, 0.028, 0.02], w: 0.022 },
    { x: -0.012, y: 0.092, L: [0.044, 0.026, 0.019], w: 0.0205 },
    { x: -0.031, y: 0.082, L: [0.036, 0.021, 0.017], w: 0.018 },
  ];
  // (CMC: on the trapezium, past the wrist bones; the last bone includes the pad of the thumb tip)
  const THUMB_CMC = new THREE.Vector3(0.026, 0.03, 0.012), THUMB_L = [0.046, 0.034, 0.03];
  // two-bone reach: shoulder a, target t, bone lengths l1/l2, elbow pushed toward 'pole'; returns {mid, end}
  G.ik2 = (a, t, l1, l2, pole) => {
    const d = t.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * 0.999), n = d.clone().normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const pp = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize();
    return { mid: a.clone().addScaledVector(n, x).addScaledVector(pp, h), end: a.clone().addScaledVector(n, L) };
  };
  // mitten: the four fingers as one block (two bones), for the chunky blocky figures; same pose() as the full hand
  G.hand = (c, p, cuff, mitten) => {
    const root = new THREE.Group(); p.add(root);
    const V = (x, y, z) => new THREE.Vector3(x, y, z), DORSAL = V(0, 0, -1);
    // palm: flat, wider at the knuckles; the thenar pad (thumb muscle) bulges on the thumb side of the palm
    // built from plain boxes, like the rest of the low-poly figures: palm, heel of the hand, thumb pad, one box per bone
    G.blk(0.078, 0.028, c, root).set(V(0, -0.014, 0), V(0, 0.098, 0), DORSAL);                // palm, one block from the wrist to the knuckles
    G.blk(0.03, 0.026, c, root).set(V(0.014, 0.012, 0.006), V(0.026, 0.06, 0.012), V(0.4, 0, -1).normalize());   // thumb pad
    if (cuff) G.blk(0.07, 0.05, cuff, root).set(V(0, -0.04, 0), V(0, 0.01, 0), DORSAL);      // short glove cuff over the wrist
    // phalanges: each box runs a little into its neighbours so a bent joint stays filled
    const fingers = mitten ? [G.blk(0.078, 0.024, c, root), G.blk(0.074, 0.022, c, root)]
      : FING.map(f => f.L.map((L, k) => G.blk(f.w * (1 - k * 0.06), f.w * 0.86 * (1 - k * 0.06), c, root)));
    const thumb = THUMB_L.map((L, k) => G.blk([0.026, 0.022, 0.02][k], [0.024, 0.019, 0.017][k], c, root));
    const pts = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
    // pose: per finger [MCP, PIP, DIP] flexion (radians, toward the palm) and spread; thumb: where its tip goes and
    // which way its joints bend (FABRIK chain from the CMC joint, so the joints stay where a thumb's are)
    root.pose = ({ flex, spread = [0.1, 0, -0.08, -0.16], thumbTip, thumbBend = V(-0.3, 0.2, 1), thumbNail = V(0.5, 0, -1) }) => {
      if (mitten) {   // proximal bone, then the middle and end bones as one, bent by the middle finger's angles
        const f = FING[1], a1 = flex[1][0], a2 = a1 + flex[1][1] + flex[1][2] * 0.5, q = V(0, 0.096, 0), ov = 0.008;
        const d1 = V(0, Math.cos(a1), Math.sin(a1)), e1 = q.clone().addScaledVector(d1, f.L[0]);
        fingers[0].set(q.clone().addScaledVector(d1, -ov), e1.clone().addScaledVector(d1, ov), V(0, Math.sin(a1), -Math.cos(a1)));
        const d2 = V(0, Math.cos(a2), Math.sin(a2));
        fingers[1].set(e1.clone().addScaledVector(d2, -ov), e1.clone().addScaledVector(d2, f.L[1] + f.L[2]), V(0, Math.sin(a2), -Math.cos(a2)));
      } else FING.forEach((f, i) => {
        let a = 0; const sp = spread[i], q = V(f.x, f.y, 0);
        for (let k = 0; k < 3; k++) {
          a += flex[i][k];
          const d = V(Math.sin(sp) * Math.cos(a), Math.cos(sp) * Math.cos(a), Math.sin(a)), dor = V(0, Math.sin(a), -Math.cos(a));
          const e = q.clone().addScaledVector(d, f.L[k]), ov = f.w * 0.3;
          fingers[i][k].set(q.clone().addScaledVector(d, -ov), k < 2 ? e.clone().addScaledVector(d, ov) : e, dor); q.copy(e);
        }
      });
      // thumb: start bent toward thumbBend, then FABRIK to the tip target (root fixed at the CMC joint)
      const T = thumbTip, n = THUMB_L.length;
      pts[0].copy(THUMB_CMC);
      const dir = T.clone().sub(THUMB_CMC).normalize(), bend = thumbBend.clone().normalize();
      for (let k = 1; k <= n; k++) pts[k].copy(pts[k - 1]).addScaledVector(dir.clone().lerp(bend, k === 1 ? 0.5 : 0.15).normalize(), THUMB_L[k - 1]);
      for (let it = 0; it < 12; it++) {
        pts[n].copy(T);
        for (let k = n - 1; k >= 0; k--) { const d = pts[k].clone().sub(pts[k + 1]).normalize(); pts[k].copy(pts[k + 1]).addScaledVector(d, THUMB_L[k]); }
        pts[0].copy(THUMB_CMC);
        for (let k = 1; k <= n; k++) { const d = pts[k].clone().sub(pts[k - 1]).normalize(); pts[k].copy(pts[k - 1]).addScaledVector(d, THUMB_L[k - 1]); }
      }
      // the thumbnail faces away from the palm and a little toward the thumb side
      for (let k = 0; k < n; k++) { const d = pts[k + 1].clone().sub(pts[k]).normalize(), ov = k ? 0.008 : 0; thumb[k].set(pts[k].clone().addScaledVector(d, -ov), pts[k + 1].clone().addScaledVector(d, k < n - 1 ? 0.006 : 0), thumbNail.clone().normalize()); }
      return root;
    };
    return root;
  };
  // wheel: tyre with compound band and lettering on the sidewall, covered 18" rim; returns the spinning group
  function f1wheel(x, z, r, w, p, band) {
    const s = Math.sign(x), g = group(x, r, z, p), spin = group(0, 0, 0, g);
    const disc = (rad, th, c, off, seg = 20) => { const m = cyl(rad, th, c, off, 0, 0, spin, seg); m.rotation.z = Math.PI / 2; return m; };
    disc(r, w, 0x141416);
    disc(r * 0.96, w + 0.012, 0x1b1b1e);                       // rounded shoulder
    for (const side of [-1, 1]) {
      disc(r * 0.86, 0.004, band, side * (w / 2 + 0.008));
      disc(r * 0.8, 0.006, 0x161618, side * (w / 2 + 0.009));
      disc(r * 0.66, 0.008, 0x23252a, side * (w / 2 + 0.011), 16); // wheel cover
      disc(r * 0.58, 0.009, 0x3a3d44, side * (w / 2 + 0.012), 16);
      disc(r * 0.13, 0.02, 0xcfcfcf, side * (w / 2 + 0.016), 6); // wheel nut
      for (let k = 0; k < 2; k++) {                             // sidewall lettering, shows the wheel turning
        const a = k * Math.PI, L = box(0.006, 0.05, 0.12, 0xf1f1f1, side * (w / 2 + 0.008), Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, spin);
        L.rotation.x = -a;
      }
    }
    return spin;
  }
  // livery: { base, accent, carbon?, helmet, tcam, tyre, num, halo? }
  G.f1car = (L, x, z, p = RX.scene) => {
    const g = group(x, 0, z, p), V = (a, b, c) => new THREE.Vector3(a, b, c);
    const B = L.base, A = L.accent, K = L.carbon ?? 0x19191c, D = 0x09090b;
    const loft = (s, c) => G.loft(s, c, g);
    // floor, edges, plank and diffuser
    box(1.6, 0.025, 2.85, K, 0, 0.06, 0.3, g);
    for (const s of [-1, 1]) { box(0.02, 0.07, 2.3, K, s * 0.8, 0.09, 0.35, g); box(0.22, 0.05, 0.02, K, s * 0.72, 0.1, -1.05, g); }
    loft([{ z: 1.55, w: 1.1, t: 0.09, b: 0.05, c: 0.01 }, { z: 2.25, w: 1.05, t: 0.36, b: 0.13, c: 0.01 }], K);
    // survival cell and nose
    loft([
      { z: -2.64, w: 0.15, t: 0.25, b: 0.14, c: 0.05 },
      { z: -2.4, w: 0.24, t: 0.32, b: 0.14 },
      { z: -1.95, w: 0.34, t: 0.43, b: 0.15 },
      { z: -1.45, w: 0.44, t: 0.55, b: 0.14 },
      { z: -0.9, w: 0.54, t: 0.63, b: 0.1 },
      { z: -0.45, w: 0.66, t: 0.68, b: 0.08, c: 0.035 },
      { z: -0.43, w: 0.67, t: 0.56, b: 0.08, c: 0.035 },
      { z: 0.05, w: 0.76, t: 0.56, b: 0.08, c: 0.12 },
      { z: 0.47, w: 0.8, t: 0.56, b: 0.08, c: 0.12 },
      { z: 0.5, w: 0.8, t: 0.69, b: 0.08, c: 0.12 },
    ], B);
    loft([{ z: -2.62, w: 0.14, t: 0.26, b: 0.2, c: 0.04 }, { z: -2.25, w: 0.27, t: 0.35, b: 0.3, c: 0.05 }], A);   // nose tip in accent
    if (L.num != null) { const n = RX.sign(String(L.num), 0.2, 0.13, { bg: hex(B), fg: hex(A), w: 64, h: 40 }, g); n.position.set(0, 0.44, -1.86); n.rotation.x = -1.32; }
    // cockpit opening, headrest and driver
    // open cockpit: side rims around a recess, dark interior inside
    loft([{ z: -0.44, w: 0.44, t: 0.575, b: 0.5, c: 0.02 }, { z: 0.48, w: 0.5, t: 0.575, b: 0.5, c: 0.02 }], D);
    for (const s of [-1, 1]) loft([{ x: s * 0.278, z: -0.47, w: 0.115, t: 0.68, b: 0.5, c: 0.03 }, { x: s * 0.3, z: 0.1, w: 0.16, t: 0.675, b: 0.5, c: 0.035 }, { x: s * 0.31, z: 0.48, w: 0.18, t: 0.69, b: 0.5, c: 0.035 }], B);   // sills flush with the tub and the top of the nose
    for (const s of [-1, 1]) box(0.11, 0.1, 0.34, 0x1d2433, s * 0.21, 0.72, 0.28, g);
    const helmet = sph(0.125, L.helmet ?? A, 0, 0.81, 0.21, g, 12); helmet.scale.set(1, 1.04, 1.14);
    g.userData.driver = [helmet, box(0.19, 0.045, 0.06, 0x0c0d12, 0, 0.82, 0.08, g), box(0.03, 0.03, 0.26, B, 0, 0.93, 0.22, g)];   // visor, helmet stripe
    // airbox / roll hoop and T-camera pod
    loft([{ z: 0.42, w: 0.24, t: 0.99, b: 0.72, c: 0.06 }, { z: 0.6, w: 0.34, t: 1.0, b: 0.66 }, { z: 0.86, w: 0.48, t: 0.97, b: 0.62 }], B);
    box(0.16, 0.13, 0.02, D, 0, 0.9, 0.415, g);
    box(0.16, 0.05, 0.1, L.tcam ?? D, 0, 1.025, 0.62, g);
    // engine cover sloping to the gearbox, small fin
    loft([{ z: 0.82, w: 0.58, t: 0.97, b: 0.14 }, { z: 1.25, w: 0.56, t: 0.82, b: 0.14 }, { z: 1.75, w: 0.4, t: 0.62, b: 0.17 }, { z: 2.15, w: 0.24, t: 0.47, b: 0.2 }, { z: 2.32, w: 0.14, t: 0.4, b: 0.25, c: 0.03 }], B);
    RX.taper(0.012, 0.07, 0.012, 0.15, 0.75, A, 0, 0.84, 1.3, g);
    // sidepods: high inlet with undercut, falling away to the rear ("downwash" ramp)
    for (const s of [-1, 1]) {
      loft([
        { x: s * 0.535, z: -0.42, w: 0.47, t: 0.6, b: 0.36, c: 0.08 },
        { x: s * 0.565, z: -0.22, w: 0.53, t: 0.63, b: 0.22 },
        { x: s * 0.555, z: 0.4, w: 0.51, t: 0.57, b: 0.12 },
        { x: s * 0.51, z: 1.0, w: 0.42, t: 0.43, b: 0.12 },
        { x: s * 0.425, z: 1.55, w: 0.25, t: 0.29, b: 0.12, c: 0.05 },
      ], B);
      box(0.28, 0.17, 0.02, D, s * 0.6, 0.48, -0.43, g);                   // inlet
      box(0.012, 0.07, 0.9, A, s * 0.825, 0.42, 0.2, g);                   // livery flash
      G.rod(V(s * 0.38, 0.67, -0.32), V(s * 0.56, 0.78, -0.4), 0.022, K, g); // mirror stalk
      box(0.17, 0.08, 0.06, B, s * 0.6, 0.8, -0.41, g);
      box(0.14, 0.055, 0.006, 0x8fb0cc, s * 0.6, 0.8, -0.377, g);          // mirror glass
    }
    // front wing: main plane, three flaps (top one in accent), upswept tips, endplates
    box(1.84, 0.02, 0.34, K, 0, 0.08, -2.66, g);
    for (let i = 0; i < 3; i++) { const e = box(1.8 - i * 0.08, 0.015, 0.14, i === 2 ? A : K, 0, 0.105 + i * 0.045, -2.56 + i * 0.1, g); e.rotation.x = -(0.3 + i * 0.22); }
    for (const s of [-1, 1]) {
      const tip = box(0.32, 0.016, 0.36, K, s * 0.78, 0.15, -2.58, g); tip.rotation.z = s * 0.38;
      box(0.02, 0.22, 0.52, B, s * 0.97, 0.16, -2.6, g);
    }
    // suspension, uprights and wheels
    g.userData.spin = [];
    for (const s of [-1, 1]) {
      G.rod(V(s * 0.2, 0.5, -1.98), V(s * 0.66, 0.47, -1.8), 0.026, K, g); G.rod(V(s * 0.2, 0.5, -1.55), V(s * 0.66, 0.47, -1.8), 0.026, K, g);
      G.rod(V(s * 0.17, 0.22, -2.02), V(s * 0.66, 0.25, -1.8), 0.026, K, g); G.rod(V(s * 0.17, 0.22, -1.5), V(s * 0.66, 0.25, -1.8), 0.026, K, g);
      G.rod(V(s * 0.64, 0.27, -1.84), V(s * 0.21, 0.57, -1.68), 0.022, K, g);  // pushrod
      box(0.07, 0.26, 0.2, K, s * 0.68, 0.36, -1.8, g);
      g.userData.spin.push(f1wheel(s * 0.85, -1.8, 0.36, 0.305, g, L.tyre ?? 0xe02424));
      G.rod(V(s * 0.16, 0.42, 1.65), V(s * 0.56, 0.46, 1.8), 0.026, K, g); G.rod(V(s * 0.16, 0.42, 2.05), V(s * 0.56, 0.46, 1.8), 0.026, K, g);
      G.rod(V(s * 0.16, 0.2, 1.6), V(s * 0.56, 0.24, 1.8), 0.026, K, g); G.rod(V(s * 0.16, 0.2, 2.0), V(s * 0.56, 0.24, 1.8), 0.026, K, g);
      box(0.07, 0.3, 0.22, K, s * 0.58, 0.36, 1.8, g);
      g.userData.spin.push(f1wheel(s * 0.8, 1.8, 0.36, 0.405, g, L.tyre ?? 0xe02424));
    }
    // rear wing: endplates, main plane, DRS flap, beam wing, swan-neck pylon, crash structure, rain light
    for (const s of [-1, 1]) { box(0.02, 0.48, 0.5, K, s * 0.5, 0.7, 2.52, g); box(0.022, 0.1, 0.5, B, s * 0.5, 0.92, 2.52, g); }
    const mp = box(1.0, 0.028, 0.32, K, 0, 0.77, 2.46, g); mp.rotation.x = -0.12;
    const drs = box(1.0, 0.022, 0.19, A, 0, 0.9, 2.64, g); drs.rotation.x = -0.6;
    const bw = box(0.82, 0.02, 0.17, K, 0, 0.44, 2.42, g); bw.rotation.x = -0.25;
    box(0.035, 0.36, 0.06, K, 0, 0.6, 2.4, g);
    loft([{ z: 2.2, w: 0.2, t: 0.42, b: 0.24, c: 0.03 }, { z: 2.52, w: 0.12, t: 0.37, b: 0.28, c: 0.02 }], K);
    g.userData.rain = box(0.09, 0.045, 0.015, new THREE.MeshBasicMaterial({ color: 0x5a1010 }), 0, 0.325, 2.528, g);
    return g;
  };
  // one start, one result: the reaction time, or the foul
  G.oneShot = (r, best, worst, foulName) => r.rt != null
    ? { big: (r.rt / 1000).toFixed(3) + 's', label: 'REACTION', points: RX.pts(r.rt, best, worst), avg: r.rt, lines: [] }
    : { big: r.miss ? 'NO REACTION' : foulName, label: '', points: 0, avg: null, lines: [] };
  G.rtSummary = (list, best, worst, label = 'AVERAGE', foulName = 'FOUL', foulPenalty = 150) => {
    const valid = list.filter(x => x.rt != null);
    const fouls = list.filter(x => x.foul).length;
    const avg = valid.length ? valid.reduce((a, b) => a + b.rt, 0) / valid.length : null;
    const bestRT = valid.length ? Math.min(...valid.map(v => v.rt)) : null;
    const points = avg == null ? 0 : Math.max(0, RX.pts(avg, best, worst) - fouls * foulPenalty);
    return {
      big: avg == null ? '---' : (avg / 1000).toFixed(3) + 's', label, points, avg,
      lines: [
        list.map((x, i) => `#${i + 1} ${x.rt != null ? (x.rt / 1000).toFixed(3) + 's' : x.text || foulName}`).join('  '),
        bestRT != null ? `BEST ${(bestRT / 1000).toFixed(3)}s${fouls ? `   ${foulName} x${fouls}` : ''}` : '',
      ],
    };
  };
}
RX.anat = G;   // the anatomical limbs and hands, for the other game files

// =====================================================================
// 1. F1 LIGHTS OUT
// =====================================================================
RX.games.push((() => {
  const { box, cyl, sph, group } = RX;
  let S = {};
  const LAMP_OFF = 0x2a0c0c, LAMP_ON = 0xff1a10;
  // Grid: staggered, 8 m between positions (16 m to the car ahead on the same side). We start P3.
  const LINE = -17.8, MY_SLOT = 3, LANE = 2.4;
  const slotZ = k => LINE + 1.4 + (k - 1) * 8 + 2.75;        // car centre for grid position k (front wing just behind the box line)
  const slotX = k => (k % 2 ? -LANE : LANE);
  const LIVERIES = [
    { base: 0x13235e, accent: 0xe8202a, helmet: 0xf2d23a, tcam: 0x09090b, tyre: 0xe02424, num: 1 },
    { base: 0xff7a00, accent: 0x1a1a1d, helmet: 0x2f7fd6, tcam: 0xe8f000, tyre: 0xe02424, num: 4 },
    { base: 0xd0161e, accent: 0xf4f4f4, helmet: 0xf4d000, tcam: 0x09090b, tyre: 0xe02424, num: 16 },  // ours
    { base: 0x00877c, accent: 0xe8e8e8, helmet: 0x111111, tcam: 0xe8f000, tyre: 0xf2d23a, num: 63 },
    { base: 0x0e4f37, accent: 0xc4ef00, helmet: 0xf1f1f1, tcam: 0x09090b, tyre: 0xf2d23a, num: 14 },
    { base: 0xf2f2f2, accent: 0x1e4fbf, helmet: 0xd62828, tcam: 0xe8f000, tyre: 0xf2d23a, num: 23 },
    { base: 0x1c2f8f, accent: 0xff5fa2, helmet: 0xf4f4f4, tcam: 0x09090b, tyre: 0xf1f1f1, num: 10 },
    { base: 0x2b2d33, accent: 0xd62828, helmet: 0x35c2ff, tcam: 0xe8f000, tyre: 0xf1f1f1, num: 20 },
  ];
  function build() {
    RX.newScene({ fogFar: 460, sunPos: [-60, 90, 40] });
    RX.terrain({ size: 900, seg: 36, colors: [0x4f9a3a, 0x5aa844, 0x478c34, 0x62b04a] });
    G.mountains();
    // main straight: tarmac, white edge lines, kerbs, run-off
    box(15, 0.04, 700, 0x34363b, 0, 0.02, -220);
    box(0.2, 0.05, 700, 0xf1f1f1, -7.3, 0.045, -220); box(0.2, 0.05, 700, 0xf1f1f1, 7.3, 0.045, -220);
    box(4, 0.03, 700, 0x8f9a8a, -9.5, 0.025, -220);
    // grid boxes with position numbers, start line
    for (let k = 1; k <= 10; k++) {
      const x = slotX(k), zf = slotZ(k) - 2.75 - 0.15;
      box(2.1, 0.05, 0.14, 0xf1f1f1, x, 0.05, zf);
      box(0.12, 0.05, 1.1, 0xf1f1f1, x - 1.0, 0.05, zf + 0.6); box(0.12, 0.05, 1.1, 0xf1f1f1, x + 1.0, 0.05, zf + 0.6);
      const n = RX.sign(String(k), 1.0, 0.7, { bg: '#34363b', fg: '#f1f1f1', w: 64, h: 44 }); n.rotation.x = -Math.PI / 2; n.position.set(x + Math.sign(x) * 2.0, 0.05, zf + 0.6);
    }
    box(15, 0.05, 0.5, 0xf1f1f1, 0, 0.05, LINE);
    // pit wall with debris fence, pit lane and garages on the right
    box(0.7, 1.1, 700, 0xd8d8d8, 8.6, 0.55, -220);
    for (let k = 0; k < 70; k++) box(0.72, 0.42, 4.8, k % 2 ? 0x1e1e22 : 0xe8202a, 8.6, 0.75, 40 - k * 5);
    for (let k = 0; k < 60; k++) box(0.05, 3.2, 0.05, 0x8a8f99, 8.6, 2.6, 40 - k * 6);
    box(0.02, 2.2, 700, new THREE.MeshBasicMaterial({ color: 0x9aa0a8, transparent: true, opacity: 0.25 }), 8.6, 3.0, -220);
    box(10, 0.04, 700, 0x3d3f45, 14, 0.02, -220);
    const pit = group(22, 0, 0);
    box(8, 7.5, 260, 0xe9e9ec, 0, 3.75, -60, pit);
    box(9, 0.4, 262, 0x2b2d33, -0.5, 7.7, -60, pit);
    const teams = [0x13235e, 0xff7a00, 0xd0161e, 0x00877c, 0x0e4f37, 0xf2f2f2, 0x1c2f8f, 0x2b2d33];
    for (let k = 0; k < 20; k++) {
      const zc = 50 - k * 12;
      box(0.1, 3.4, 9.5, 0x15161a, -4.02, 1.7, zc, pit);                     // open garage
      box(0.12, 0.6, 9.5, teams[k % 8], -4.04, 3.7, zc, pit);                   // team colour fascia
      box(0.6, 0.3, 0.3, 0xf4f4f4, -4.3, 3.1, zc - 3.5, pit);
    }
    box(0.4, 1.6, 120, 0x1b1c20, -4.1, 6.2, -10, pit);                          // hospitality windows
    // grandstand facing the grid
    const gs = group(-17, 0, -15);
    for (let r = 0; r < 12; r++) box(1.0, 0.5 + r * 0.55, 110, r % 2 ? 0x8d929c : 0x9ea3ad, -r * 1.0, (0.5 + r * 0.55) / 2, 0, gs);
    box(0.5, 10, 110, 0x5d6370, -12.5, 5, 0, gs); box(14, 0.3, 112, 0xdedede, -6, 10.2, 0, gs);
    const n = 12 * 160, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), RX.mat(0xffffff), n);
    const M = new THREE.Matrix4(), C = new THREE.Color(), pal = [0xd62828, 0xf4a300, 0x2f7fd6, 0xf1f1f1, 0x2a9d4f, 0xff8fa3, 0x222222, 0xd62828, 0xff7a00];
    let i = 0;
    for (let r = 0; r < 12; r++) for (let k = 0; k < 160; k++) { M.makeScale(0.32, 0.55, 0.38); M.setPosition(-r * 1.0, 0.5 + r * 0.55 + 0.3, -54 + k * 0.68); im.setMatrixAt(i, M); im.setColorAt(i++, C.setHex(pal[(Math.random() * pal.length) | 0])); }
    gs.add(im);
    box(0.6, 1.2, 700, 0x8a8f99, -11.8, 0.6, -220);                            // barrier
    for (let k = 0; k < 40; k++) box(0.62, 0.9, 7, k % 2 ? 0xf1f1f1 : 0x1e1e22, -11.8, 1.2, 30 - k * 9);
    // start-light gantry over the line: five units of four lamps, the lower two red
    const gz = LINE - 0.5, gy = 6.0;
    box(0.6, gy + 1.4, 0.6, 0x55585f, -8.4, (gy + 1.4) / 2, gz); box(0.6, gy + 1.4, 0.6, 0x55585f, 8.4, (gy + 1.4) / 2, gz);
    box(17.4, 0.9, 0.7, 0x24262b, 0, gy + 1.0, gz);
    RX.sign('REFLEX GRAND PRIX', 7, 0.6, { bg: '#24262b', fg: '#f1f1f1', w: 448, h: 40 }).position.set(0, gy + 1.0, gz + 0.36);
    S.lamps = [];
    for (let u = 0; u < 5; u++) {
      const unit = group((u - 2) * 1.35, gy - 0.6, gz + 0.36); unit.scale.setScalar(1.25);
      box(0.82, 2.05, 0.35, 0x0f0f12, 0, 0, 0, unit);
      const col = [];
      for (let j = 0; j < 4; j++) {
        const L = cyl(0.25, 0.08, j < 2 ? RX.mat(0x101810) : new THREE.MeshBasicMaterial({ color: LAMP_OFF }), 0, 0.72 - j * 0.47, 0.2, unit, 14);
        L.rotation.x = Math.PI / 2; if (j >= 2) col.push(L);
        box(0.64, 0.06, 0.2, 0x0f0f12, 0, 0.72 - j * 0.47 + 0.27, 0.27, unit);
      }
      S.lamps.push(col);
    }
    // the grid
    S.cars = [];
    for (let k = 1; k <= 8; k++) {
      const g = G.f1car(LIVERIES[k - 1], slotX(k), slotZ(k));
      const car = { g, k, x0: slotX(k), z0: slotZ(k), v: 0, acc: RX.rnd(10.6, 11.6), react: RX.rnd(0.17, 0.3) };
      if (k === MY_SLOT) S.me = car; else S.cars.push(car);
    }
    // our car seen from inside: no helmet in the way.
    // The wheel after photos of a 2012 Caterham F1 wheel (Wikimedia Commons) and the 250-275 mm modern F1 wheel size:
    // a carbon plate about 1.6x as wide as tall, two near-vertical grips ~38 mm thick, a row of 15 shift lights
    // over a screen in the middle, buttons and rotaries round it.
    S.me.g.userData.driver.forEach(m => m.visible = false);
    const wh = group(0, 0.66, -0.16, S.me.g);   // upright (an F1 wheel stands vertical, unlike a road car's), close to the chest
    const CARB = 0x1d1e22, GRIP = 0x111113, V = (a, b, c) => new THREE.Vector3(a, b, c);
    box(0.17, 0.125, 0.024, CARB, 0, 0, 0, wh);                           // centre plate
    box(0.2, 0.022, 0.024, CARB, 0, 0.068, 0, wh);                       // top edge, round the light bar, out to the grips
    for (const s of [-1, 1]) {
      box(0.035, 0.068, 0.024, CARB, s * 0.1, -0.03, 0, wh);             // lower wing to the grip; above it the open hole for the thumb
      const gp = group(s * 0.125, 0, -0.004, wh); gp.rotation.z = s * 0.06;  // grips lean in a little at the top
      RX.cyl(0.019, 0.14, GRIP, 0, 0, 0, gp, 10);
    }
    // your hands on the grips (photo of a driver's hands on a 2022 F1 wheel, and the elbows-in driving position):
    // palm against the grip, back of the glove out and toward you, fingers round the outside and back of the grip
    // where the paddles are, thumb up over the front with its tip in the hole beside the grip; forearms come up from
    // below, elbows in against the body. Built for the right hand; the left is the mirror image.
    const GLV = 0xe6e6ea, SUIT = 0x2b2d33, car = S.me.g;
    // your arms: the same CC0 low-poly woman rig as BALL DROP (real fingers), only the race-suit sleeves and the
    // gloves drawn; arms sized to a 1.75 m driver (upper arm ~29 cm, forearm ~26 cm, hand ~19 cm)
    const drv = RX.man('woman', { Skin: GLV }, { sleeve: { bones: /^(Shoulder|UpperArm|LowerArm)\./, color: SUIT, cuff: 0.42 }, inflate: 0.012 });
    for (const k of Object.keys(drv.mats)) if (k !== 'Skin' && k !== 'Sleeve') drv.mats[k].visible = false;
    drv.bone.Neck.scale.setScalar(0.001);
    for (const sd of ['L', 'R']) { drv.bone['LowerArm.' + sd].position.multiplyScalar(1.33); drv.bone['Wrist.' + sd].position.multiplyScalar(1.1); drv.bone['Wrist.' + sd].scale.setScalar(0.78); }
    drv.root.scale.setScalar(0.97); drv.root.rotation.y = Math.PI;       // facing down the track, like the car
    drv.root.position.set(0, 0.62 - 1.406 * 0.97, 0.42 + 0.096 * 0.97);  // shoulders at the seat back, ~0.62 m up
    car.add(drv.root); S.drv = drv;
    // race kit, after an FIA 8856-2018 glove (Alpinestars Tech-1 ZX V4 product photos) and race photos of a driver
    // (G. Russell): the glove has a long gauntlet in the glove's colour that runs ~10 cm up the forearm OVER the
    // suit sleeve, so no suit cuff shows; the suit is in the team colour (our car's red). Gloves a little shaded
    // so the knuckles and fingers read.
    drv.mats.Skin.userData.lit = 0.2; drv.mats.Skin.emissive.copy(drv.mats.Skin.color).multiplyScalar(0.2);
    drv.mats.Sleeve.color.setHex(0xc81f1f); drv.mats.Sleeve.userData.lit = 0.3; drv.mats.Sleeve.emissive.copy(drv.mats.Sleeve.color).multiplyScalar(0.3);
    car.updateMatrixWorld(true);
    for (const s of [-1, 1]) {
      const side = s < 0 ? 'L' : 'R';
      // palm round the outside of the grip, just below the top; the palm faces in toward the wheel's centre and a
      // little forward; elbows down and in at your sides
      const grip = car.localToWorld(V(s * 0.125 + s * 0.03, 0.66 + 0.005, -0.16 + 0.025));
      const n = car.localToWorld(V(-s, 0, -0.35)).sub(car.localToWorld(V(0, 0, 0))).normalize();
      const pole = car.localToWorld(V(s * 0.4, -1, 0.2)).sub(car.localToWorld(V(0, 0, 0)));
      let wrist = grip.clone();
      for (let it = 0; it < 4; it++) {              // aim the wrist so the palm centre lands on the grip
        drv.reach(side, wrist, pole);
        const pc = drv.hand(side, n, 1.35, 0.3);   // fingers wrapped round the back of the grip, thumb along its front
        wrist.add(grip.clone().sub(pc));
      }
    }
    // 15 shift lights: 5 green, 5 red, 5 blue
    S.leds = [];
    box(0.14, 0.016, 0.006, 0x0a0a0c, 0, 0.066, 0.014, wh);
    for (let i = 0; i < 15; i++) S.leds.push(box(0.0062, 0.008, 0.003, new THREE.MeshBasicMaterial({ color: 0x202020 }), -0.0616 + i * 0.0088, 0.066, 0.0175, wh));
    // the screen: rev graph, gear, revs
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 80;
    S.dash = { cv, ctx: cv.getContext('2d'), tex: new THREE.CanvasTexture(cv), key: '' };
    S.dash.tex.magFilter = THREE.NearestFilter; S.dash.tex.minFilter = THREE.LinearFilter;
    box(0.116, 0.062, 0.004, 0x050506, 0, 0.018, 0.0125, wh);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.054), new THREE.MeshBasicMaterial({ map: S.dash.tex }));
    scr.position.set(0, 0.018, 0.0148); wh.add(scr);
    // buttons and rotaries round the screen
    for (const [x, y, c] of [[-0.07, 0.03, 0xf2d23a], [-0.072, 0.005, 0xd62828], [-0.072, -0.02, 0x2a9d4f], [0.07, 0.03, 0xffffff], [0.072, 0.005, 0x2f7fd6], [0.072, -0.02, 0xf2d23a]])
      RX.cyl(0.0075, 0.008, c, x, y, 0.014, wh, 8).rotation.x = Math.PI / 2;
    for (const [x, c] of [[-0.045, 0x2a9d4f], [0, 0xf2d23a], [0.045, 0x2f7fd6]]) {
      RX.cyl(0.013, 0.004, c, x, -0.038, 0.013, wh, 10).rotation.x = Math.PI / 2;
      RX.cyl(0.0095, 0.012, 0x16171a, x, -0.038, 0.016, wh, 8).rotation.x = Math.PI / 2;
      box(0.004, 0.012, 0.004, 0xdddddd, x, -0.034, 0.022, wh);
    }
    S.t = 0; reset();
  }
  // the wheel's screen: a bar graph of the revs, the gear in the middle, revs and speed
  const SHIFT_RPM = 19200, GEAR_KMH = [52, 90, 125, 160, 195, 235, 280, 340];   // speed in each gear at the shift point
  function drawDash() {
    const D = S.dash, rpm = Math.round(S.rpm / 50) * 50, kmh = Math.round(S.me.v * 3.6), key = rpm + '/' + S.gear + '/' + kmh;
    if (key === D.key) return; D.key = key;
    const c = D.ctx, W = 160, H = 80;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const N = 20;                                              // 20 bars from 4,000 to 20,000 rpm, rising left to right
    for (let i = 0; i < N; i++) {
      const r = 4000 + (i + 1) * 16000 / N, on = rpm >= r - 1, h = 8 + i * 1.3;
      c.fillStyle = on ? (r > 18200 ? '#4a70ff' : r > 16200 ? '#ff3030' : '#40ff50') : '#222';
      c.fillRect(3 + i * 7.8, 36 - h, 6, h);
    }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 42px monospace'; c.fillText(S.gear ? String(S.gear) : 'N', W / 2, 60);
    c.font = 'bold 15px monospace'; c.fillStyle = '#9fe8ff';
    c.textAlign = 'left'; c.fillText(String(rpm), 2, 62);
    c.textAlign = 'right'; c.fillText(String(kmh), W - 2, 62);
    D.tex.needsUpdate = true;
  }
  function setLights(n) { S.lamps.forEach((col, u) => col.forEach(L => L.material.color.setHex(u < n ? LAMP_ON : LAMP_OFF))); }
  // the driver's eyes. The car only hums with the engine.
  function place(v = 0) {
    const p = S.me.g.position, hum = Math.sin(S.t * 90) * 0.0007 * v;
    RX.setCam([p.x, 0.77 + hum, p.z + 0.14], [p.x, 1.1 + hum, p.z - 12], 70);
  }
  function reset() {
    for (const c of [S.me, ...S.cars]) { c.g.position.set(c.x0, 0, c.z0); c.v = 0; c.go = null; }
    S.lightsOut = null; S.revs = false; S.creep = 0; setLights(0); for (const c of S.cars) c.xT = null; place();
    S.rpm = 4000; S.gear = 0; S.shiftT = -1; S.hooked = false;
  }
  function drive(c, dt, go) {
    if (!go) return;
    const a = Math.max(2, c.acc - c.v * 0.12);                   // traction-limited launch, then drag
    c.v = Math.min(78, c.v + a * dt); c.g.position.z -= c.v * dt;
    for (const w of c.g.userData.spin) w.rotation.x -= c.v * dt / 0.36;
  }
  function update(dt) {
    S.t += dt;
    const now = RX.now();
    for (const c of S.cars) drive(c, dt, S.lightsOut != null && now > S.lightsOut + c.react * 1000);
    const me = S.me;
    if (me.go) {
      drive(me, dt, true);
    }
    // nobody drives through anybody: queue behind the car ahead in your line, pull out to pass a car that is stopped
    const all = [me, ...S.cars].sort((a, b) => a.g.position.z - b.g.position.z);
    for (let i = 0; i < all.length; i++) {
      const c = all[i]; let blk = null;
      for (let j = 0; j < i; j++) { const o = all[j]; if (Math.abs(o.g.position.x - c.g.position.x) < 2.05 && (!blk || o.g.position.z > blk.g.position.z)) blk = o; }
      if (blk) {
        const gap = c.g.position.z - blk.g.position.z - 5.6;
        if (gap < 3) { c.v = Math.min(c.v, blk.v); c.g.position.z = blk.g.position.z + 5.6 + 3; }
        if (c !== me && gap < 12 && blk.v < c.v - 3) c.xT = 0;
      }
      if (c.xT != null && c !== me) c.g.position.x += Math.max(-2.5 * dt, Math.min(2.5 * dt, c.xT - c.g.position.x));
    }
    if (S.creep > 0) { const d = Math.min(S.creep, dt * 1.2); me.g.position.z -= d; S.creep -= d; }
    // a V10 (2005-era, ~19,000+ rpm): ~4,000 idle; on the grid first gear in and the revs held at ~14,000 for the
    // launch; off the line the clutch slips briefly, the revs held above 11,500 until it bites (~0.7 s, a short 1st), then wheel speed takes over and
    // it pulls to 19,200 for each shift
    if (me.go) {
      if (S.gear < 1) S.gear = 1;
      const wheelRpm = me.v * 3.6 / GEAR_KMH[S.gear - 1] * SHIFT_RPM, slip = S.hooked ? 0 : Math.max(11500, 14000 - (S.t - S.goT) * 8000);
      if (wheelRpm >= slip) S.hooked = true;                      // the clutch is fully in once the wheels catch the engine
      S.rpm = Math.max(wheelRpm, slip);
      if (S.rpm >= SHIFT_RPM && S.gear < 8) { S.gear++; S.shiftT = S.t; S.rpm = me.v * 3.6 / GEAR_KMH[S.gear - 1] * SHIFT_RPM; }
    } else {
      if (S.revs) S.gear = 1;
      const tg = S.revs ? 14000 + Math.sin(S.t * 23) * 380 + Math.sin(S.t * 7.3) * 260 + Math.random() * 160 : 4000 + Math.random() * 80;
      S.rpm += (tg - S.rpm) * Math.min(1, dt * 12);
    }
    if (S.eng) S.eng.set(S.rpm, me.go ? (S.t - S.shiftT < 0.04 ? 0.07 : 0.17) : S.revs ? 0.15 : 0.09);   // loud
    me.g.userData.rain.material.color.setHex(Math.floor(S.t * 4) % 2 && S.revs ? 0xff2020 : 0x5a1010);
    // the screen already graphs the revs, so the light bar is only the shift cue: all 15 flash blue just before the shift
    const shiftNow = me.go && S.rpm >= SHIFT_RPM - 350 && S.gear < 8, flash = shiftNow && Math.floor(S.t * 24) % 2 === 0;
    S.leds.forEach(l => l.material.color.setHex(flash ? 0x3060ff : 0x202020));
    drawDash();
    place(S.revs || me.go ? 1 : 0.4);
  }
  function attract(dt, t) {
    S.t += dt;
    const k = Math.floor(t % 8);
    setLights(k < 5 ? k + 1 : k === 5 ? 5 : 0);
    const a = 0.6 + Math.sin(t * 0.1) * 0.9;
    RX.setCam([Math.sin(a) * 14, 3.2 + Math.sin(t * 0.3) * 0.8, 6 + Math.cos(a) * 10], [0, 1.2, LINE + 8], 52);
  }
  async function run() {
    const res = [];
    S.eng = RX.v10Loop(0.05);
    {
      reset();
      RX.trialLabel(''); RX.msg(''); RX.hint('GO WHEN THE LIGHTS GO OUT');
      await RX.sleep(1500);
      S.revs = true;
      let early = null;
      for (let j = 1; j <= 5 && !early; j++) {
        setLights(j); RX.sfx.lo();
        early = await RX.inputWithin(1000);
      }
      const r = early ? { early: true } : await RX.reaction({ delay: RX.rnd(300, 2800), cue: () => { setLights(0); S.lightsOut = RX.now(); }, timeout: 1500 });
      if (r.early) {
        S.creep = 0.6; RX.sfx.bad(); setLights(0); S.revs = false;
        RX.msg('JUMP START', '', '#ff4b4b');
        res.push({ foul: true, text: 'JUMP' });
      } else if (r.miss) {
        S.revs = false; RX.msg('NO REACTION', '', '#ff4b4b'); res.push({ miss: true });
      } else {
        S.me.go = true; S.goT = S.t; S.revs = false; RX.sfx.good();
        RX.msg((r.rt / 1000).toFixed(3) + 's');
        res.push({ rt: r.rt });
      }
      await RX.sleep(r.rt ? 4600 : 2600);   // long enough to see the shifts
    }
    RX.stopLoops(); S.eng = null;
    return G.oneShot(res[0], 150, 500, 'JUMP START');   // 0 points at 0.5 s: a phone screen adds ~50-80 ms
  }
  return {
    id: 'f1', title: 'LIGHTS OUT', color: '#ff1a10', build, update, attract, run,
    how: 'Go when the lights go out.',
    keys: 'SPACE / TAP',
  };
})());

// =====================================================================
// 2. 100m SPRINT START
// =====================================================================
const SPRINT_POSES = {
  stand: { y: 0.95 },
  marks: { y: 0.5, hips: [0, 0, 0], spine: 1.25, neck: -0.2, lSh: -1.25, rSh: -1.25, lHip: -1.7, lKn: 2.3, rHip: -0.75, rKn: 2.35 },
  set: { y: 0.82, spine: 1.62, neck: -0.45, lSh: -1.6, rSh: -1.6, lHip: -1.65, lKn: 1.75, rHip: -0.85, rKn: 1.15 },
  drive: { y: 0.82, spine: 1.0, neck: -0.2, lSh: 0.9, lEl: -1.2, rSh: -1.6, rEl: -1.0, lHip: -1.2, lKn: 1.1, rHip: 0.4, rKn: 0.3 },
};
function runPose(ph, lean = 0.25) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return { y: 0.92 + Math.abs(c) * 0.05, spine: lean, neck: -lean * 0.6, lHip: -0.95 * s, rHip: 0.95 * s, lKn: 0.4 + 0.9 * Math.max(0, -c) + 0.4 * (1 + s) * 0.5, rKn: 0.4 + 0.9 * Math.max(0, c) + 0.4 * (1 - s) * 0.5, lSh: 0.9 * s, rSh: -0.9 * s, lEl: -1.4, rEl: -1.4 };
}
RX.games.push((() => {
  const { box, group } = RX;
  let S = {};
  function athlete(lane, shirt, shorts) {
    const p = RX.person({ shirt, shorts, legs: null, skin: [0x8d5a3b, 0xe0ac80, 0x5c3a24, 0xc68e62][lane % 4], shoes: 0xf1f1f1 });
    p.root.rotation.y = Math.PI / 2; p.root.position.set(0, 0, lane * 1.22);
    return { p, x: 0, v: 0, go: false, ph: 0, rt: RX.rnd(135, 190), state: 'stand' };
  }
  function build() {
    RX.newScene({ skyTop: 0x1f5fc4, skyHz: 0xcde8ff, fogFar: 260 });
    RX.terrain({ size: 700, seg: 30, colors: [0x4f9a3a, 0x5aa844, 0x478c34] });
    box(160, 0.04, 9.8, 0xc0462f, 40, 0.02, 1.83);                                   // tartan
    for (let l = 0; l <= 8; l++) box(160, 0.05, 0.05, 0xf1f1f1, 40, 0.045, -0.61 + l * 1.22 - 1.22);
    box(0.1, 0.05, 9.8, 0xf1f1f1, 0, 0.045, 1.83);                                    // start line
    box(160, 0.04, 6, 0x5aa844, 40, 0.01, 10);
    G.crowd(30, -8, 100, 12, 1);
    for (let l = 0; l < 7; l++) { box(0.5, 0.05, 0.5, 0x2a2c31, -0.6, 0.05, l * 1.22 - 1.22); RX.sign(String(l + 1), 0.5, 0.3, { bg: '#f1f1f1', fg: '#1d1d22', w: 64, h: 40, double: true }).position.set(-1.9, 0.35, l * 1.22 - 1.22); }
    // starting blocks for our lane (lane 2)
    S.runners = [athlete(0, 0x2f7fd6, 0x1d2a4a), athlete(1, 0xffd23f, 0x1d1d22), athlete(2, 0x2a9d4f, 0xf1f1f1)];
    S.runners[1].you = true;
    S.runners.push(athlete(-1, 0xf1f1f1, 0xd62828));
    // starting blocks: centre rail, two angled pedals with rubber pads
    for (const r of S.runners) {
      const z = r.p.root.position.z;
      box(0.9, 0.04, 0.09, 0x8a8f99, -0.75, 0.04, z);
      for (const [x, dz] of [[-0.55, -0.11], [-0.9, 0.11]]) { const pd = box(0.03, 0.17, 0.13, 0x2a2c31, x, 0.11, z + dz); pd.rotation.z = 0.85; const pad = box(0.012, 0.15, 0.11, 0x3b6fd6, x + 0.016, 0.115, z + dz); pad.rotation.z = 0.85; box(0.12, 0.03, 0.03, 0x8a8f99, x + 0.05, 0.04, z + dz * 0.5); }
      // hip number facing the TV side
      const hn = RX.sign(String([2, 3, 4, 1][S.runners.indexOf(r)]), 0.1, 0.08, { bg: '#ffffff', fg: '#111111', w: 32, h: 24 }, r.p.J.hips); hn.position.set(-0.176, 0, 0); hn.rotation.y = -Math.PI / 2;
    }
    S.mark = RX.sign('YOU', 0.6, 0.22, { bg: '#ffd23f', fg: '#141414', w: 96, h: 32 }); S.mark.position.set(0, 2.1, 1.22);
    // starter with gun
    S.starter = RX.person({ shirt: 0xd62828, shorts: 0x1d1d22, legs: 0x1d1d22, cap: 0xf1f1f1 });
    box(1.0, 0.6, 1.0, 0x2a5fa8, -4, 0.3, 7.5); box(1.02, 0.05, 1.02, 0xf1f1f1, -4, 0.61, 7.5);
    S.starter.root.position.set(-4, 0.62, 7.5); S.starter.root.rotation.y = -2.4;
    S.starter.pose({ rSh: [-2.9, 0, 0] });
    S.smoke = RX.sph(0.25, new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.8, depthWrite: false }), 0, 0, 0); S.smoke.visible = false;
    S.t = 0; S.cam = 0;
    reset();
  }
  function reset() {
    for (const r of S.runners) { r.x = 0; r.v = 0; r.go = false; r.ph = 0; r.state = 'stand'; r.p.root.position.x = -0.9; r.p.pose(SPRINT_POSES.stand); }
    S.smoke.visible = false; S.cam = 0;
  }
  function setPose(name) { for (const r of S.runners) { r.state = name; r.p.root.position.x = -0.95; } }
  function update(dt) {
    S.t += dt;
    for (const r of S.runners) {
      if (r.go) {
        r.tg += dt;
        r.v = Math.min(10.5, r.v + (r.tg < 1 ? 7 : 3) * dt); r.x += r.v * dt; r.ph += r.v * dt * 2.1;
        const lean = Math.max(0.2, 1.1 - r.tg * 0.7);
        const P = runPose(r.ph, lean);
        r.p.pose(r.tg < 0.15 ? r.p.mix(SPRINT_POSES.set, P, r.tg / 0.15) : P);
        r.p.root.position.x = -0.95 + r.x;
      } else if (r.state === 'marks' || r.state === 'set') {
        r.cur = r.cur ? r.p.mix(r.cur, SPRINT_POSES[r.state], Math.min(1, dt * 5)) : SPRINT_POSES[r.state];
        r.p.pose(r.cur);
      } else { r.cur = SPRINT_POSES.stand; r.p.pose(SPRINT_POSES.stand); }
    }
    const me = S.runners[1];
    S.mark.position.set(me.p.root.position.x, 2.1, 1.22);
    if (S.smoke.visible) {                                   // a small puff from the starter's pistol: grows to ~1 m, drifts up, fades
      S.smokeT = (S.smokeT || 0) + dt; const u = Math.min(1, S.smokeT / 1.4);
      S.smoke.scale.setScalar(1 + 3 * Math.sqrt(u)); S.smoke.position.y += dt * 0.3; S.smoke.material.opacity = 0.8 * (1 - u);
      if (u >= 1) S.smoke.visible = false;
    }
    const cx = Math.max(0, me.x - 1);
    RX.setCam([cx + 3.2, 1.25, 5.2], [cx + 0.4, 0.55, 1.0], 50);
  }
  async function run() {
    const res = [];
    const crowd = RX.crowdLoop(0.05);
    {
      reset();
      RX.trialLabel(''); RX.msg(''); RX.hint('GO ON THE GUN');
      await RX.sleep(900);
      RX.msg('', 'ON YOUR MARKS...'); RX.say('ON YOUR MARKS'); setPose('marks'); crowd && crowd.set(0.03);
      let early = await RX.inputWithin(2200);
      if (!early) { RX.msg('', 'SET...'); RX.say('SET'); setPose('set'); crowd && crowd.set(0.004); RX.sfx.click(); }
      let r = early ? { early: true } : await RX.reaction({
        delay: RX.rnd(1300, 2400), timeout: 1500,
        cue: () => { RX.sfx.gun(); RX.flash(0.35, 160); S.smoke.visible = true; S.smokeT = 0; S.smoke.scale.set(1, 1, 1); S.smoke.position.set(-3.6, 2.5, 7.2); RX.msg(''); },
      });
      for (const o of S.runners) if (!o.you) setTimeout(() => { o.go = true; o.tg = 0; }, r.early ? 999999 : o.rt);
      const me = S.runners[1];
      if (r.early || (r.rt != null && r.rt < 100)) {
        RX.sfx.bad();
        RX.msg('FALSE START', r.early ? '' : `${(r.rt / 1000).toFixed(3)}s  (UNDER 0.100)`, '#ff4b4b');
        res.push({ foul: true, text: 'FALSE' });
        setPose('stand');
      } else if (r.miss) { RX.msg('NO REACTION', '', '#ff4b4b'); res.push({ miss: true }); }
      else {
        me.go = true; me.tg = 0;
        const rt = r.rt;
        RX.msg((rt / 1000).toFixed(3) + 's');
        res.push({ rt });
      }
      crowd && crowd.set(0.07);
      await RX.sleep(2400);
    }
    RX.stopLoops();
    const s = G.oneShot(res[0], 120, 350, 'FALSE START');
    return s;
  }
  return {
    id: 'sprint', title: '100M START', color: '#c0462f', build, update, run,
    how: 'Go on the gun.',
    keys: 'SPACE / TAP',
  };
})());

// =====================================================================
// 3. SWIM DIVE
// =====================================================================
RX.games.push((() => {
  const { box, group, cyl } = RX;
  let S = {};
  const P = {
    stand: { y: 0.95 },
    marks: { y: 0.72, spine: 1.75, neck: -0.5, lSh: -1.7, rSh: -1.7, lEl: -0.1, rEl: -0.1, lHip: -0.55, lKn: 1.0, rHip: -1.25, rKn: 1.75 },
    fly: { y: 0.95, spine: 0, neck: 0, lSh: -3.05, rSh: -3.05, lHip: 0, rHip: 0 },
  };
  function build() {
    RX.newScene({ skyTop: 0x2a7ee0, skyHz: 0xd5efff, fogFar: 240 });
    RX.terrain({ size: 600, seg: 24, colors: [0x5aa844, 0x4f9a3a], y: -2.2 });
    box(60, 2.4, 80, 0xe9e4d8, -29.5, -1.2, 0);                  // deck (solid blocks around the pool hole)
    box(50, 2.4, 30, 0xe9e4d8, 25.5, -1.2, 27.5); box(50, 2.4, 30, 0xe9e4d8, 25.5, -1.2, -27.5); box(30, 2.4, 80, 0xe9e4d8, 65.5, -1.2, 0);
    for (let i = 0; i < 26; i++) box(0.04, 0.02, 80, 0xd5cfc0, -0.5 - i * 1.2, 0.005, 0);
    box(50, 1.9, 0.1, 0x7fd0f0, 25.5, -1.0, 12.5); box(50, 1.9, 0.1, 0x7fd0f0, 25.5, -1.0, -12.5);
    const water = box(50, 0.05, 25, new THREE.MeshPhongMaterial({ color: 0x1e88c8, flatShading: true, shininess: 60, transparent: true, opacity: 0.9 }), 25.5, -0.35, 0);
    box(50, 0.05, 25, 0x2fa3d9, 25.5, -1.9, 0);                    // pool floor
    for (let l = 0; l < 9; l++) box(48, 0.02, 0.25, 0x10314f, 25.5, -1.87, -10 + l * 2.5);
    for (let l = 0; l < 10; l++) {                                // lane ropes
      const z = -11.25 + l * 2.5;
      for (let k = 0; k < 60; k++) { const c = cyl(0.07, 0.22, k % 6 < 2 ? 0xd62828 : k % 6 < 4 ? 0xf1f1f1 : 0x2f7fd6, 1 + k * 0.8, -0.32, z, RX.scene, 6); c.rotation.z = Math.PI / 2; }
    }
    G.crowd(25, -16, 60, 8, 1, 0);
    // flags 5 m from the wall for backstroke
    box(0.05, 1.9, 0.05, 0xdedede, 5.5, 0.95, -12.7); box(0.05, 1.9, 0.05, 0xdedede, 5.5, 0.95, 12.7); const fr = RX.cyl(0.01, 25.4, 0x333333, 5.5, 1.8, 0); fr.rotation.x = Math.PI / 2;
    for (let i = 0; i < 50; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 3), RX.mat([0xd62828, 0xf1f1f1, 0x2f7fd6][i % 3])); f.rotation.x = Math.PI; f.position.set(5.5, 1.67, -12.25 + i * 0.5); RX.scene.add(f); }
    for (let l = 0; l < 9; l++) { const z = -10 + l * 2.5; box(0.7, 0.7, 0.6, 0xe6e9ee, 0.0, 0.35, z); const b = box(0.75, 0.08, 0.62, 0x2f7fd6, 0.05, 0.74, z); b.rotation.z = -0.15;
      const kp = box(0.06, 0.16, 0.5, 0x2f7fd6, -0.18, 0.84, z); kp.rotation.z = 0.55;                       // adjustable kick plate
      for (const dz of [-0.33, 0.33]) { const h = box(0.04, 0.04, 0.04, 0xb8bec8, 0.32, 0.78, z + dz); RX.cyl(0.018, 0.5, 0xb8bec8, 0.3, 0.55, z + dz * 1.0); }
      if (l !== 4) { const L = box(0.06, 0.04, 0.1, RX.basic(0x442222), 0.38, 0.7, z - 0.2); } RX.sign(String(l + 1), 0.4, 0.4, { bg: '#2f7fd6', fg: '#fff', w: 48, h: 48 }).position.set(-0.36, 0.4, z); RX.scene.children[RX.scene.children.length - 1].rotation.y = -Math.PI / 2; }
    S.light = box(0.12, 0.12, 0.12, RX.basic(0x442222), 0.1, 0.85, -0.3 + 0); // start strobe on block
    S.sw = []; const caps = [0xd62828, 0xffd23f, 0x1d1d22];
    const skin = [0xe0ac80, 0xc68e62, 0x8d5a3b, 0xf0c8a0, 0x5c3a24, 0xe0ac80, 0xc68e62];
    [-2.5, 0, 2.5, -7.5, -5, 5, 7.5].forEach((z, i) => {
      const k = skin[i];
      const p = RX.person({ shirt: 0x14213d, shorts: 0x14213d, arms: k, skin: k, legs: 0x14213d, shoes: k, cap: [0xd62828, 0xffd23f, 0x1d1d22, 0xf1f1f1, 0x2a9d4f, 0xff7a00, 0x9b5de5][i], goggles: 0x1d1d22, hair: 0x1d1d22 });
      const holder = group(0, 0.78, z); holder.add(p.root);
      holder.rotation.order = 'YXZ'; holder.rotation.y = Math.PI / 2;
      S.sw.push({ p, h: holder, z, you: i === 1, rt: RX.rnd(150, 220) });
    });
    S.mark = RX.sign('YOU', 0.6, 0.22, { bg: '#ffd23f', fg: '#141414', w: 96, h: 32 });
    S.splash = [];
    for (let i = 0; i < 40; i++) { const m = box(0.08, 0.08, 0.08, RX.basic(0xffffff), 0, -5, 0); S.splash.push({ m, v: new THREE.Vector3() }); }
    S.t = 0; reset();
  }
  function reset() {
    for (const s of S.sw) { s.state = 'stand'; s.go = false; s.tg = 0; s.h.position.set(0, 0.78, s.z); s.h.rotation.x = 0; s.cur = P.stand; s.p.pose(P.stand); s.entered = false; }
    S.light.material = RX.basic(0x442222);
  }
  function splashAt(x, z) { RX.sfx.splash(); for (const s of S.splash) { s.m.position.set(x + RX.rnd(-0.3, 0.3), -0.3, z + RX.rnd(-0.3, 0.3)); s.v.set(RX.rnd(-1, 2), RX.rnd(2, 5), RX.rnd(-1.5, 1.5)); } }
  function update(dt) {
    S.t += dt;
    for (const s of S.sw) {
      if (s.go) {
        s.tg += dt; const t = s.tg;
        if (t < 0.25) { const u = t / 0.25; s.cur = s.p.mix(P.marks, P.fly, u); s.p.pose(s.cur); s.h.rotation.x = 1.35 * RX.ease(u); s.h.position.x = t * 2; }   // drive off the block, body opening out to near horizontal
        else {
          const tt = t - 0.25, x = 0.5 + tt * 5.2, y = 0.9 + 1.0 * tt - 9.8 * tt * tt / 2;   // flat take-off: about 3.5 m to the entry
          s.p.pose(P.fly);
          s.h.position.set(x, Math.max(-0.9, y), s.z);
          s.h.rotation.x = Math.min(2.1, 1.35 + tt * 1.3);
          if (y < -0.3 && !s.entered) { s.entered = true; if (s.you) splashAt(x + 1, s.z); }
          if (s.entered) { s.h.position.x = x; s.h.position.y = -0.9; s.h.rotation.x = Math.PI / 2; }
        }
      } else {
        s.cur = s.p.mix(s.cur, P[s.state], Math.min(1, dt * 6)); s.p.pose(s.cur);
      }
    }
    for (const sp of S.splash) if (sp.m.position.y > -2) { sp.v.y -= 9.8 * dt; sp.m.position.addScaledVector(sp.v, dt); }
    const me = S.sw[1]; S.mark.position.set(0, 0.78 + 1.6, me.z); S.mark.visible = !me.go;   // the YOU sign stays over your block
    // TV start shot from over the water in front of your block (clear of the other lanes), then follow the dive
    const cx = Math.min(6, Math.max(0, me.h.position.x - 0.3));
    RX.setCam([4.6 + cx, 1.35, me.z + 1.0], [0.4 + cx * 0.9, 0.85, me.z], 46);
  }
  async function run() {
    const res = [];
    const crowd = RX.crowdLoop(0.05);
    {
      reset();
      RX.trialLabel(''); RX.msg(''); RX.hint('GO ON THE BEEP');
      await RX.sleep(1000);
      RX.tone(2650, 1.1, 'sine', 0.1); RX.tone(2780, 1.1, 'sine', 0.05);       // referee's long whistle
      await RX.sleep(1300);
      RX.msg('', 'TAKE YOUR MARKS...'); RX.say('TAKE YOUR MARKS'); S.sw.forEach(s => s.state = 'marks'); crowd && crowd.set(0.004);
      const r = await RX.reaction({
        delay: RX.rnd(1500, 2800), timeout: 1500,
        cue: () => { RX.sfx.horn(); S.light.material = RX.basic(0xff3030); RX.flash(0.25, 140); RX.msg(''); },
      });
      for (const o of S.sw) if (!o.you && !r.early) setTimeout(() => { o.go = true; o.tg = 0; }, o.rt);
      const me = S.sw[1];
      if (r.early) { RX.sfx.bad(); RX.msg('DQ', '', '#ff4b4b'); res.push({ foul: true, text: 'DQ' }); me.state = 'stand'; S.sw.forEach(s => s.state = 'stand'); }
      else if (r.miss) { RX.msg('NO REACTION', '', '#ff4b4b'); res.push({ miss: true }); }
      else {
        me.go = true; me.tg = 0;
        const rt = r.rt;
        RX.msg((rt / 1000).toFixed(3) + 's');
        res.push({ rt });
      }
      crowd && crowd.set(0.08);
      await RX.sleep(2600);
    }
    RX.stopLoops();
    const s = G.oneShot(res[0], 140, 400, 'DQ');
    return s;
  }
  return {
    id: 'swim', title: 'TAKE YOUR MARKS', color: '#1e88c8', build, update, run,
    how: 'Dive on the beep.',
    keys: 'SPACE / TAP',
  };
})());

// =====================================================================
// 4. PENALTY SAVE
// =====================================================================
RX.games.push((() => {
  const { box, group, sph } = RX;
  let S = {};
  const DIRS = { L: [-2.7, 0.55], R: [2.7, 0.6], U: [0, 2.0] };
  const whistle = () => { RX.tone(2650, 0.5, 'sine', 0.12); RX.tone(2790, 0.5, 'sine', 0.06); };
  function build() {
    RX.newScene({ skyTop: 0x1f5fc4, skyHz: 0xcde8ff, fogFar: 300 });
    for (let i = 0; i < 14; i++) box(80, 0.04, 6, i % 2 ? 0x4f9a3a : 0x5cab45, 0, 0.0, 6 - i * 6);   // pitch stripes (toward -z)
    box(40.3, 0.05, 0.12, 0xf1f1f1, 0, 0.03, 0);              // goal line
    box(0.12, 0.05, 16.5, 0xf1f1f1, -20.15, 0.03, -8.25); box(0.12, 0.05, 16.5, 0xf1f1f1, 20.15, 0.03, -8.25); box(40.3, 0.05, 0.12, 0xf1f1f1, 0, 0.03, -16.5);
    box(0.12, 0.05, 5.5, 0xf1f1f1, -9.16, 0.03, -2.75); box(0.12, 0.05, 5.5, 0xf1f1f1, 9.16, 0.03, -2.75); box(18.3, 0.05, 0.12, 0xf1f1f1, 0, 0.03, -5.5);
    RX.cyl(0.12, 0.02, 0xf1f1f1, 0, 0.03, -11, RX.scene, 10);
    const a0 = Math.asin(5.5 / 9.15), arc = new THREE.Mesh(new THREE.RingGeometry(9.09, 9.21, 40, 1, a0, Math.PI - 2 * a0), RX.mat(0xf1f1f1));   // the D
    arc.rotation.x = -Math.PI / 2; arc.position.set(0, 0.03, -11); RX.scene.add(arc);
    for (const x of [-3.66, 3.66]) { const n = box(0.04, 2.44, 1.6, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }), x, 1.22, 0.9); }
    // goal (we stand on the line at z=0, goal behind us)
    box(0.12, 2.44, 0.12, 0xf1f1f1, -3.66, 1.22, 0.06); box(0.12, 2.44, 0.12, 0xf1f1f1, 3.66, 1.22, 0.06); box(7.44, 0.12, 0.12, 0xf1f1f1, 0, 2.44, 0.06);
    G.crowd(0, -40, 90, 12, 1);
    for (let i = 0; i < 6; i++) RX.sign(['REFLEXION', 'CUP', 'PENALTY', 'SAVE', 'REFLEXION', 'CUP'][i], 5, 0.8, { bg: i % 2 ? '#2f7fd6' : '#d62828', fg: '#fff', w: 256, h: 40 }).position.set(-15 + i * 6, 0.45, -34);
    const bg = new THREE.IcosahedronGeometry(0.11, 1).toNonIndexed(), bc = [];
    for (let i = 0; i < bg.attributes.position.count / 3; i++) { const c = new THREE.Color([0xf4f4f4, 0xf4f4f4, 0xf4f4f4, 0x1d1d22, 0xd62828][i % 5 === 0 ? 3 : i % 7 === 0 ? 4 : 0]); bc.push(c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b); }
    bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
    S.ball = new THREE.Mesh(bg, new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 30 })); S.ball.position.set(0, 0.11, -11); RX.scene.add(S.ball);
    S.kicker = RX.person({ shirt: 0xd62828, shorts: 0xf1f1f1, skin: 0xc68e62, shoes: 0xf4e04d, legs: 0xd62828 });
    // referee by the edge of the box
    const ref = RX.person({ shirt: 0x1d1d22, shorts: 0x1d1d22, legs: 0x1d1d22, skin: 0xe0ac80, shoes: 0x111111 }); ref.root.position.set(-5.5, 0, -13); ref.root.rotation.y = 0.9; ref.pose({ lSh: [-0.2, 0, -0.2], rSh: [-0.2, 0, 0.2] });
    S.kicker.root.rotation.y = 0;
    // gloves attached to camera
    // goalkeeper gloves, palms toward the kicker: latex palm, four fingers, thumb, wrist strap
    const glove = x => {
      const g = group(x, -0.32, -0.6, RX.camera), s = Math.sign(x), N = 0x39ff6a, D = 0x1d1d22, W = 0xf1f1f1;
      box(0.105, 0.11, 0.035, N, 0, 0, 0, g); box(0.095, 0.1, 0.006, 0xb8f5c8, 0, 0, -0.019, g);
      for (let i = 0; i < 4; i++) { const f = box(0.023, [0.075, 0.088, 0.084, 0.066][i], 0.03, N, s * (0.036 - i * 0.024), 0.09 + [0, 0.006, 0.004, -0.004][i], 0, g); f.rotation.z = s * (0.06 - i * 0.04); }
      const t = box(0.026, 0.06, 0.03, N, -s * 0.064, -0.012, -0.004, g); t.rotation.z = s * 0.32;
      box(0.112, 0.045, 0.045, D, 0, -0.075, 0.004, g); box(0.114, 0.012, 0.047, W, 0, -0.07, 0.004, g);
      return g;
    };
    S.gl = glove(-0.3); S.gr = glove(0.3); S.gl.scale.setScalar(0.8); S.gr.scale.setScalar(0.8);
    S.dive = 0; S.diveDir = null; S.t = 0;
    reset();
  }
  // A left-footed penalty (the rig's "r" leg, on +x, is his left), angled run-up from his right.
  // Keyframes after the run-up: last stride, plant + backswing, contact at KICK_T, follow-through, landing.
  const KICK_T = 0.3, PLANT = [-0.08, -11.37];
  const KEYS = [
    [0.0, { y: 0.93, spine: 0.22, neck: -0.15, lHip: -0.75, lKn: 0.25, rHip: 0.55, rKn: 1.25, lSh: 0.5, rSh: -0.6, lEl: -1.2, rEl: -1.2 }],
    [0.2, { y: 0.95, spine: 0.0, neck: 0.1, hips: [0, 0, -0.08], lHip: -0.3, lKn: 0.5, rHip: 0.6, rKn: 2.0, lSh: [-0.3, 0, -1.15], rSh: [0.55, 0, 0.35], lEl: -0.5, rEl: -0.6 }],
    [KICK_T, { y: 0.96, spine: 0.22, neck: 0.25, hips: [0, 0, -0.14], lHip: -0.25, lKn: 0.4, rHip: -0.5, rKn: 0.55, lSh: [-0.4, 0, -1.35], rSh: [0.7, 0, 0.3], lEl: -0.4, rEl: -0.5 }],
    [0.52, { y: 0.97, spine: -0.05, neck: 0.15, hips: [0, 0, -0.08], lHip: 0.05, lKn: 0.15, rHip: -1.35, rKn: 0.3, lSh: [-0.6, 0, -1.0], rSh: [0.5, 0, 0.35], lEl: -0.6, rEl: -0.6 }],
    [0.85, { y: 0.92, spine: 0.15, neck: -0.05, lHip: 0.45, lKn: 0.7, rHip: -0.3, rKn: 0.35, lSh: [-0.2, 0, -0.5], rSh: [0.2, 0, 0.2], lEl: -1.0, rEl: -1.0 }],
    [1.4, { y: 0.95, spine: 0.05, lHip: 0.0, lKn: 0.1, rHip: 0.0, rKn: 0.1, lSh: [0, 0, -0.15], rSh: [0, 0, 0.15], lEl: -0.3, rEl: -0.3 }],
  ];
  function kickerAt(t) {
    const k = S.kicker, T0 = S.ruDur;
    if (t < T0) {                                   // approach: curved run, the last strides longer and lower
      const p = t / T0, e = 1 - (1 - p) * (1 - p) * 0.35 - 0.65 * (1 - p);
      k.root.position.set(-1.8 + (PLANT[0] + 1.8) * e - 0.25 * Math.sin(Math.PI * p) * 0, 0, -15.2 + (PLANT[1] - 0.45 + 15.2) * e);
      k.root.rotation.y = 0.45 - 0.2 * p;
      k.pose(runPose(t * 10.5 + Math.PI, 0.18 + 0.06 * p));
      return;
    }
    const u = t - T0;
    let i = 0; while (i < KEYS.length - 2 && u > KEYS[i + 1][0]) i++;
    const [ta, A] = KEYS[i], [tb, B] = KEYS[i + 1], w = Math.min(1, Math.max(0, (u - ta) / (tb - ta)));
    const P = k.mix(A, B, w * w * (3 - 2 * w));
    if (i === 1) {                                  // the whip: thigh drives first, the knee snaps straight late
      P.rHip = A.rHip + (B.rHip - A.rHip) * Math.sqrt(w); P.rKn = A.rKn + (B.rKn - A.rKn) * w * w * w;
    }
    k.pose(P);
    // body travels: long last stride onto the plant foot, then carried over the ball and onto the kicking foot
    const zz = u < 0.2 ? PLANT[1] - 0.45 + 0.45 * Math.sin(u / 0.2 * Math.PI / 2) : PLANT[1] + Math.min(0.75, (u - 0.2) * 0.9);
    k.root.position.set(PLANT[0] + Math.min(0.12, Math.max(0, u - 0.2) * 0.25), 0, zz);
    k.root.rotation.y = 0.25 - 0.15 * Math.min(1, u / KICK_T);
  }
  function reset() {
    S.pendingFly = false; S.phase = 'idle'; S.ball.position.set(0, 0.11, -11); S.kicker.root.position.set(-1.8, 0, -15.2); S.kicker.root.rotation.y = 0.45; S.kicker.pose({ lSh: [0, 0, -0.12], rSh: [0, 0, 0.12] });
    S.dive = 0; S.diveDir = null; S.ballT = 0; S.flyT = 0; S.netHit = false;
  }
  function update(dt) {
    S.t += dt;
    const k = S.kicker;
    if (S.phase === 'runup' || S.phase === 'fly' || S.phase === 'done') {
      S.ru += dt;
      if (S.pendingFly && S.ru >= S.ruDur + KICK_T) { S.pendingFly = false; S.phase = 'fly'; RX.sfx.thud(); }
      kickerAt(S.ru);
    } else k.pose({});
    if (S.phase === 'fly') {
      S.flyT += dt; const u = Math.min(1.25, S.flyT / S.T);
      const [tx, ty] = DIRS[S.dir];
      const x = tx * u, z = -11 + 11 * u, y = 0.11 + (ty - 0.11) * u + Math.sin(Math.PI * Math.min(u, 1)) * 0.35;
      if (!S.saved && !S.netHit && u >= 1.08) { S.netHit = true; RX.sfx.thud(); RX.noise(0.4, 0.5, 650, 'bandpass'); RX.noise(0.22, 0.25, 2600, 'highpass', 0.03); }   // into the net: thump and the swish of the netting
      if (S.saved && u >= S.saveU) { S.phase = 'done'; S.ball.position.set(S.ball.position.x, Math.max(0.11, S.ball.position.y), S.ball.position.z); S.bounce = new THREE.Vector3(RX.rnd(-3, 3), 3, -9); }
      else S.ball.position.set(x, y, z);
      S.ball.rotation.x += dt * 20;
    } else if (S.phase === 'done' && S.bounce) {
      S.bounce.y -= 9.8 * dt; S.ball.position.addScaledVector(S.bounce, dt); if (S.ball.position.y < 0.11) { S.ball.position.y = 0.11; S.bounce.y *= -0.5; }
    }
    // keeper view: dive moves camera
    S.dive = Math.min(1, S.dive + (S.diveDir ? dt * 4 : -dt * 3));
    S.dive = Math.max(0, S.dive);
    const [dx, dy] = S.diveDir ? DIRS[S.diveDir] : [0, 1];
    const e = RX.ease(S.dive);
    const cx = dx * 0.75 * e, cy = 1.55 + (S.diveDir === 'U' ? 0.5 : -0.6) * e;
    RX.setCam([cx, cy, 0.15], [cx * 0.4, 0.95, -11], 54);
    RX.camera.rotation.z += (S.diveDir === 'L' ? 0.6 : S.diveDir === 'R' ? -0.6 : 0) * e;
    const reach = S.diveDir === 'U' ? 0.1 : 0;
    S.gl.position.set(-0.32 + (S.diveDir === 'L' ? -0.12 : 0) * e, -0.32 + 0.35 * e + reach, -0.6);
    S.gr.position.set(0.32 + (S.diveDir === 'R' ? 0.12 : 0) * e, -0.32 + 0.35 * e + reach, -0.6);
  }
  async function run() {
    const res = []; let saves = 0;
    const crowd = RX.crowdLoop(0.05);
    for (let k = 0; k < 5; k++) {
      reset();
      RX.trialLabel(`KICK ${k + 1}/5`); RX.hud(`SAVES ${saves}`); RX.msg(''); RX.hint('DIVE THE WAY THE BALL GOES');
      await RX.sleep(1100);
      whistle(); await RX.sleep(450);
      S.phase = 'runup'; S.ru = 0; S.ruDur = RX.rnd(1.0, 1.9); crowd && crowd.set(0.02);
      const dir = ['L', 'R', 'U', 'L', 'R'][(Math.random() * 5) | 0];
      const early = await RX.inputWithin((S.ruDur + KICK_T) * 1000, ev => !!RX.tapDir(ev));
      if (early) {
        S.diveDir = RX.tapDir(early); RX.sfx.bad();
        RX.msg('OFF THE LINE', 'TOO EARLY', '#ff4b4b');
        S.dir = S.diveDir === 'L' ? 'R' : 'L'; S.T = 0.55; S.flyT = 0; S.pendingFly = true;   // he still takes the kick, into the other corner
        res.push({ foul: true, text: 'EARLY' });
        await RX.sleep(2000); continue;
      }
      S.dir = dir; S.T = RX.rnd(0.5, 0.7);
      const cueT = await RX.showCue(() => { S.phase = 'fly'; S.ru = S.ruDur + KICK_T; S.flyT = 0; RX.sfx.thud(); });   // ball leaves at foot contact
      const ev = await RX.inputWithin(S.T * 1000 + 400, e => !!RX.tapDir(e), cueT);
      const rt = ev ? ev.t - cueT : null, d = ev ? RX.tapDir(ev) : null;
      if (ev) S.diveDir = d;
      // a dive takes time too (push-off to a glove in the corner, up to ~0.2 s), so you must react that much
      // before the ball arrives. Kick 1 forgives it; each kick counts a little more of it, up to the full 0.2 s.
      const DIVE_MS = [40, 80, 120, 160, 200][k], inTime = rt != null && rt + DIVE_MS < S.T * 1000;
      if (d === dir && inTime) {
        S.saved = true; S.saveU = 0.955;   // the ball is always stopped at your hands, on the goal line saves++;
        RX.sfx.good(); crowd && crowd.set(0.12);
        RX.msg('SAVE!', `${(rt / 1000).toFixed(3)}s`);
        res.push({ rt, ok: true });
      } else {
        S.saved = false; RX.sfx.bad();
        RX.msg('GOAL', !ev ? '' : d !== dir ? `${(rt / 1000).toFixed(3)}s  WRONG WAY` : `${(rt / 1000).toFixed(3)}s  TOO LATE`, '#ff4b4b');
        res.push({ rt: rt != null && d === dir ? rt : null, text: !ev ? '-' : d !== dir ? 'MISS' : 'LATE' });
      }
      RX.trialLabel(`KICK ${k + 1}/5`); RX.hud(`SAVES ${saves}`);
      await RX.sleep(2100);
      S.saved = false;
    }
    RX.stopLoops();
    const ok = res.filter(r => r.rt != null);
    const avg = ok.length ? ok.reduce((a, b) => a + b.rt, 0) / ok.length : null;
    const points = Math.round(saves * 140 + (avg ? RX.pts(avg, 250, 550) * 0.3 : 0));
    return {
      big: `${saves}/5`, label: 'SAVES', points,
      lines: [res.map((r, i) => `#${i + 1} ${r.ok ? (r.rt / 1000).toFixed(3) + 's' : r.text === 'LATE' && r.rt != null ? (r.rt / 1000).toFixed(3) + 's LATE' : r.text}`).join('  '), `AVERAGE (RIGHT WAY) ${avg ? (avg / 1000).toFixed(3) + 's' : '---'}`],
    };
  }
  return {
    id: 'pk', title: 'PENALTY SAVE', color: '#5cab45', build, update, run,
    how: 'Dive the way the ball goes.',
    keys: '← ↑ →  /  TAP',
  };
})());
