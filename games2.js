'use strict';
// ---- Games 6-10 ----

// =====================================================================
// 5. EMERGENCY BRAKE
// =====================================================================
RX.games.push((() => {
  const { box, cyl, group } = RX;
  let S = {};
  const V0 = 120 / 3.6;            // 120 km/h
  const A_LEAD = 8.5, A_YOU = 12;     // braking, m/s^2: your brakes bite harder than his
  const A_GAS = 9, LB_T = 1.1;        // foot to the floor: hard acceleration; how long he stays on the brakes
  // the closest point of your surges onto his bumper, stop after stop, with no end: 18% closer every clean stop.
  // Your foot stays flat until you brake, so a reaction rt costs about 4.25 rt^2 (him slowing while you don't)
  // + (8.5 rt)^2 / 7 (your harder brakes catching up) = 14.6 rt^2 m. The reaction you can afford shrinks each time:
  // 2.5 m ~0.41 s, 1.7 m ~0.34 s, 1.1 m ~0.28 s, 0.76 m ~0.23 s, 0.51 m ~0.19 s, 0.35 m ~0.15 s ...
  const TARGET = lv => Math.max(0.05, 2.5 * Math.pow(0.82, lv));
  const SURGE = 0.5;   // you lunge up to the target and drop back to target + 2 * SURGE, again and again
  const START_GAP = 20;
  // the car ahead: a boxy early-90s saloon after the Alfa Romeo 155 (1992-98). Published: length 4443, width 1700
  // (pre-1995 body), height 1440, wheelbase 2540, track 1485 / 1427 mm. Heights measured off a rear three-quarter
  // photo (scaled by the 1440 mm height): boot lip ~1.0 m, tail lamps 0.65-0.83 m, black plate band 0.4-0.7 m,
  // black bumper strip 0.26-0.43 m. Wedge profile rising to a high, cut-off tail; lamps wrap from the corners onto the
  // boot lid, a black band between them. Centre at the origin, nose to -z, tail (+z) toward you.
  function sedan155(color) {
    const g = group(), M = RX.mat(color), GLASS = 0x1a2233, BLK = 0x151619;
    G.loft([   // lower body, nose to tail: a straight wedge, slab sides, small chamfers
      { z: -2.22, w: 1.62, t: 0.66, b: 0.18, c: 0.05 },
      { z: -2.0, w: 1.7, t: 0.74, b: 0.14, c: 0.04 },
      { z: -0.62, w: 1.7, t: 0.92, b: 0.14, c: 0.04 },
      { z: 1.0, w: 1.7, t: 0.97, b: 0.14, c: 0.04 },
      { z: 2.0, w: 1.7, t: 1.02, b: 0.16, c: 0.04 },
      { z: 2.2, w: 1.66, t: 1.02, b: 0.2, c: 0.04 },
    ], M, g);
    G.loft([   // glasshouse: upright screen, long flat roof, steep rear window down to the high deck
      { z: -0.62, w: 1.5, t: 0.93, b: 0.88, c: 0.02 },
      { z: 0.0, w: 1.28, t: 1.42, b: 0.88, c: 0.06 },
      { z: 1.0, w: 1.28, t: 1.44, b: 0.88, c: 0.06 },
      { z: 1.55, w: 1.42, t: 1.0, b: 0.88, c: 0.03 },
    ], M, g);
    const rw = box(1.12, 0.02, 0.66, GLASS, 0, 1.22, 1.3, g); rw.rotation.x = Math.atan2(1.44 - 1.0, 1.55 - 1.0);   // rear window
    for (const s of [-1, 1]) {   // side glass: door windows split by the B and C pillars
      for (const [z, L, gl] of [[-0.3, 0.6, GLASS], [0.05, 0.08, BLK], [0.45, 0.72, GLASS], [0.9, 0.2, color]]) { const sg = box(0.03, 0.36, L, gl, s * 0.69, 1.15, z, g); sg.rotation.z = s * 0.18; }
    }
    box(1.5, 0.04, 0.12, color, 0, 1.04, 2.12, g);                      // lip spoiler on the boot edge
    box(1.72, 0.17, 0.08, BLK, 0, 0.345, 2.2, g);                       // black bumper strip, wrapping round
    for (const s of [-1, 1]) box(0.06, 0.17, 0.6, BLK, s * 0.85, 0.345, 1.92, g);
    for (const s of [-1, 1]) box(0.06, 0.08, 3.2, BLK, s * 0.855, 0.42, 0.1, g);   // side rubbing strip
    box(0.7, 0.3, 0.02, BLK, 0, 0.55, 2.215, g);                        // black band between the lamps
    const plate = RX.sign('REFLEX', 0.52, 0.11, { bg: '#f1f1f1', fg: '#1d1d22', w: 96, h: 24 }, g); plate.position.set(0, 0.52, 2.23);
    for (const dx of [-0.05, 0.05]) RX.cyl(0.035, 0.12, 0x8a8d94, -0.6 + dx, 0.22, 2.22, g, 8).rotation.x = Math.PI / 2;   // twin pipes, left
    const tl = [], ind = [], glow = [];
    for (const s of [-1, 1]) {
      tl.push(box(0.44, 0.17, 0.03, new THREE.MeshBasicMaterial({ color: 0x3a0a0a }), s * 0.58, 0.74, 2.215, g));   // wrap-round tail lamp
      tl.push(box(0.03, 0.17, 0.22, new THREE.MeshBasicMaterial({ color: 0x3a0a0a }), s * 0.845, 0.74, 2.1, g));    // its side return
      ind.push(box(0.1, 0.06, 0.03, new THREE.MeshBasicMaterial({ color: 0x5a3a10 }), s * 0.74, 0.79, 2.22, g));
      box(0.01, 0.17, 0.035, 0x111214, s * 0.4, 0.74, 2.22, g);          // boot shut line through the lamp
      const gw = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.36), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
      gw.position.set(s * 0.58, 0.74, 2.25); gw.visible = false; g.add(gw); glow.push(gw);
    }
    // wheels (~0.6 m tyres), track 1485 / 1427, axles at +-1.27
    for (const [x, z] of [[-0.74, -1.27], [0.74, -1.27], [-0.71, 1.27], [0.71, 1.27]]) { const wh = cyl(0.3, 0.2, 0x1b1b1f, x, 0.3, z, g, 14); wh.rotation.z = Math.PI / 2; }
    return { g, tl, ind, glow };
  }
  function build() {
    RX.newScene({ skyTop: 0x2a6fdb, skyHz: 0xbfe3ff, fogFar: 380 });
    RX.terrain({ size: 3000, seg: 70, colors: [0x5aa844, 0x7cbf4a, 0x4f9a3a, 0x8fc455], height: (x, z) => Math.abs(x) < 50 ? -0.05 : Math.min(30, (Math.abs(x) - 50) * 0.12) * (0.6 + 0.4 * Math.sin(z * 0.01 + x * 0.02)) });   // flat for 50 m each side: the mesh is coarse, a slope any nearer pokes through the road
    S.mtn = G.mountains(560, 16);   // the drive covers 840 m: the ring rides along with you (driving through it blacked the screen out)
    box(8, 0.04, 2800, 0x45474d, 0, 0.0, -1200);
    box(0.15, 0.05, 2800, 0xf1f1f1, -3.7, 0.03, -1200); box(0.15, 0.05, 2800, 0xf1f1f1, 3.7, 0.03, -1200);
    for (let k = 0; k < 420; k++) {
      const z = 80 - k * 6;
      if (k % 2) box(0.15, 0.05, 3, 0xf1f1f1, 0, 0.03, z);
      if (k % 4 === 0) { box(0.12, 1.0, 0.12, 0xf1f1f1, -5, 0.5, z); box(0.13, 0.2, 0.13, 0xd62828, -5, 0.9, z); box(0.12, 1.0, 0.12, 0xf1f1f1, 5, 0.5, z); box(0.13, 0.2, 0.13, 0xd62828, 5, 0.9, z); }
      // (everything here repeats every 140 posts = 840 m, so the drive can loop without a jump)
      if (k % 5 === 0) G.tree(-12 - (k * 7) % 20, z, 1 + (k % 4) * 0.25);
      if (k % 7 === 0) G.tree(13 + (k * 5) % 20, z + 2, 1.2);
      if (k % 70 === 10) { box(0.2, 5, 0.2, 0x8a8f99, 6.5, 2.5, z); RX.sign(['DON\'T', 'TAILGATE'], 3, 1.4, { bg: '#2a7a3a', fg: '#fff', w: 192, h: 96 }).position.set(6.5, 4.4, z + 0.12); }
    }
    S.lead = sedan155(0xb01e23);   // Alfa red
    // our car: a left-hand-drive open two-seater built to the Mazda MX-5 (ND) package, in camera space (eye at the
    // origin, the car points to -z). Published: length 3915, width 1735, height 1235 (hood up), wheelbase 2310,
    // track 1495 mm, front headroom 950 mm, shoulder room 1325 mm. Measured off a side photo (scaled by the 616 mm
    // tyre): door tops ~0.83 m, windscreen top ~1.17 m, front wings ~0.80 m. From those: hip point ~0.36 m up,
    // eye ~1.00 m up (so the camera rides at 1.0 m); the driver sits 0.33 m left of the centre line (CX);
    // the cowl is 0.95 m ahead of the eye, the nose 2.73 m. Interior layout from an ND cockpit photo: one dash
    // running door to door, cowl over three round dials, round vents at the ends, body-colour door tops.
    const c = RX.camera, V3 = (x, y, z) => new THREE.Vector3(x, y, z), DK = 0x1f2024, RED = RX.mat(0xd62828), CX = 0.33, GND = -1.0;
    // bonnet and front wings, hinged at the cowl so the crash can fold them up. Hood-group y is eye y + 0.15.
    S.hood = group(CX, -0.15, -0.95, c);
    const H = (secs, x = 0) => G.loft(secs.map(q => ({ ...q, x, t: q.t + 0.15, b: q.b + 0.15 })), RED, S.hood);   // sections run nose to tail
    H([{ z: -1.78, w: 1.6, t: -0.45, b: -0.75, c: 0.1 }, { z: -0.43, w: 1.72, t: -0.22, b: -0.75, c: 0.04 }]);    // solid underbody up to the firewall: no daylight
    H([{ z: -1.78, w: 1.1, t: -0.42, b: -0.5, c: 0.02 }, { z: -1.0, w: 1.12, t: -0.27, b: -0.4, c: 0.02 }, { z: -0.43, w: 1.1, t: -0.207, b: -0.35, c: 0.02 }]);   // bonnet, back to the firewall (behind it is hidden under the cowl)
    for (const s of [-1, 1]) {   // wings: highest over the front wheels (front axle 1.95 m ahead of the eye = z -1.0 here)
      H([{ z: -1.78, w: 0.28, t: -0.36, b: -0.62, c: 0.08 }, { z: -1.0, w: 0.33, t: -0.2, b: -0.62, c: 0.1 }, { z: -0.43, w: 0.32, t: -0.18, b: -0.42, c: 0.1 }], s * 0.71);   // ends at the firewall, out of the footwell
      box(0.24, 0.05, 0.1, 0xe8eef5, s * 0.68, -0.4 + 0.15, -1.72, S.hood);                                // headlamp
    }
    // windscreen frame (black), wiper cowl, mirror hanging from the header
    box(1.34, 0.03, 0.08, 0x111214, CX, -0.14, -0.97, c);
    // (side photo: header ~0.6 m ahead of the eye, 0.17 m above it; slim frame)
    for (const s of [-1, 1]) G.rod(V3(CX + s * 0.68, -0.14, -0.95), V3(CX + s * 0.6, 0.17, -0.6), 0.045, DK, c);
    box(1.22, 0.04, 0.06, DK, CX, 0.175, -0.6, c);
    box(0.02, 0.05, 0.02, DK, CX, 0.14, -0.61, c);
    box(0.24, 0.07, 0.03, 0x15161a, CX, 0.1, -0.62, c); box(0.22, 0.055, 0.005, 0x9fb7d0, CX, 0.1, -0.604, c);
    // windscreen crack, on the glass plane (base z -0.95 y -0.14, header z -0.6 y 0.17), shown on a crash
    S.crack = group(); c.add(S.crack); S.crack.position.set(CX - 0.15, 0.0, -0.78); S.crack.rotation.x = -0.85;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + Math.random() * 0.3, L = 0.12 + Math.random() * 0.2; const b = box(L, 0.006, 0.003, new THREE.MeshBasicMaterial({ color: 0xe8f4ff }), Math.cos(a) * L / 2, Math.sin(a) * L / 2, 0, S.crack); b.rotation.z = a; }
    S.crack.visible = false;
    // dashboard, door to door (inner door panels at CX +- 0.66): top from the cowl back to z -0.6, face down to knee height
    box(1.32, 0.05, 0.24, 0x26282d, CX, -0.17, -0.84, c);                 // top
    box(1.32, 0.28, 0.24, DK, CX, -0.32, -0.84, c);                       // body
    box(1.32, 0.28, 0.03, 0x2b2d33, CX, -0.31, -0.72, c);                 // face
    box(1.32, 0.06, 0.14, DK, CX, -0.43, -0.78, c);                       // lower edge (knee clearance below)
    for (const s of [-1, 1]) { const v = RX.cyl(0.042, 0.03, 0x8a8d94, CX + s * 0.57, -0.25, -0.705, c, 12); v.rotation.x = Math.PI / 2; RX.cyl(0.032, 0.032, 0x111214, CX + s * 0.57, -0.25, -0.702, c, 12).rotation.x = Math.PI / 2; }   // round vents at the ends
    // instrument cowl over three round dials (rev counter in the middle), seen through the wheel
    box(0.42, 0.035, 0.14, 0x1a1b20, 0, -0.14, -0.74, c);
    S.needles = [];
    for (const [gx, r, live] of [[-0.11, 0.045, 0], [0, 0.055, 1], [0.11, 0.045, 1]]) {
      const gg = group(gx, -0.23, -0.695, c); gg.rotation.x = -0.1;   // just proud of the dash face
      RX.cyl(r + 0.006, 0.008, 0x8a8d94, 0, 0, -0.002, gg, 16).rotation.x = Math.PI / 2;   // chrome bezel
      RX.cyl(r, 0.01, 0x0c0d10, 0, 0, 0, gg, 16).rotation.x = Math.PI / 2;
      for (let i = 0; i <= 10; i++) { const a = 2.2 - i * 0.44, tk = box(0.004, i % 2 ? 0.008 : 0.014, 0.002, RX.basic(0xf1f1f1), Math.sin(-a) * -(r - 0.01), Math.cos(a) * (r - 0.01), 0.007, gg); tk.rotation.z = a; }
      const nd = group(0, 0, 0.009, gg); box(0.004, r - 0.012, 0.002, RX.basic(0xff3a20), 0, (r - 0.012) / 2, 0, nd);
      if (live) S.needles.push(nd); else nd.rotation.z = 0.4;
    }
    S.needle = S.needles[1];
    // doors: body-colour tops at 0.83 m, trimmed inside down to the floor
    for (const s of [-1, 1]) {
      box(0.1, 0.04, 1.3, 0xd62828, CX + s * 0.71, -0.17, -0.3, c);      // door top (ND: a slim body-colour cap)
      box(0.03, 0.65, 1.3, 0x2e2f35, CX + s * 0.66, -0.515, -0.3, c);
      box(0.06, 0.05, 0.5, 0x232428, CX + s * 0.63, -0.4, -0.2, c);       // armrest
      box(0.015, 0.035, 0.1, 0x8a8d94, CX + s * 0.64, -0.3, -0.55, c);    // handle
    }
    // centre console between the seats, gear lever
    box(0.2, 0.3, 0.5, DK, CX, -0.7, -0.35, c);                          // armrest part, between the seats
    box(0.2, 0.12, 0.8, DK, CX, -0.78, -0.98, c);                        // transmission tunnel ahead of it, down by the feet
    RX.cyl(0.012, 0.14, 0x111214, CX, -0.51, -0.2, c, 6); RX.cyl(0.03, 0.04, 0x15161a, CX, -0.43, -0.2, c, 8);
    // steering wheel, 0.31 m across, 0.6 m ahead of the eye and 0.27 m below it (clear of the knees)
    S.arms = [];
    const sw = group(0, -0.27, -0.6, c); sw.rotation.x = -0.4;
    sw.add(new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.016, 6, 18), RX.mat(0x141417)));
    for (const a of [0, Math.PI, -Math.PI / 2]) { const sp = box(0.14, 0.024, 0.012, 0x9a9da4, Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0, sw); sp.rotation.z = a; }
    RX.cyl(0.055, 0.04, 0x2a2c31, 0, 0, 0.01, sw, 10).rotation.x = Math.PI / 2;
    RX.cyl(0.035, 0.25, 0x1a1b20, 0, 0, -0.13, sw, 8).rotation.x = Math.PI / 2;
    S.wheel = sw;
    // your hands at a quarter to three, forearms back down to the elbows
    const SKIN = 0xd9a77e, SLEEVE = 0x2b3a55;
    for (const s of [-1, 1]) {
      const an = s * 1.45, hp = V3(Math.sin(an) * 0.155, Math.cos(an) * 0.155, 0.0);
      const h = box(0.06, 0.09, 0.07, SKIN, hp.x, hp.y, hp.z + 0.02, sw); h.rotation.z = -an;
      S.arms.push({ m: box(0.09, 1, 0.09, SLEEVE, 0, 0, 0, c), wrist: V3(hp.x * 1.05, hp.y - 0.03, hp.z + 0.07), elbow: V3(s * 0.27, -0.55, -0.22) });
    }
    // footwell: floor 0.16 m up (FL), hip point 0.29 m ahead of the eye, pedals ~0.9 m ahead of the hip
    const fw = group(0, 0, 0, c), FL = -0.84, WALL = 0x34312d;
    box(0.56, 0.03, 1.2, 0x56514a, -0.05, FL, -0.75, fw);                                   // carpet
    const tb = box(0.56, 0.3, 0.03, WALL, -0.05, FL + 0.12, -1.25, fw); tb.rotation.x = -0.7;   // toe board
    box(1.32, 0.67, 0.03, WALL, CX, -0.505, -1.37, fw);                                    // firewall, across the car, floor to cowl
    box(1.32, 0.03, 0.62, WALL, CX, -0.46, -1.06, fw);                                     // underside of the dash, across the car
    for (const sd of [-1, 1]) box(0.03, 0.4, 0.45, WALL, CX + sd * 0.66, -0.65, -1.16, fw);  // kick panels between the doors and the firewall
    box(0.09, 0.03, 0.22, 0x3a3c42, -0.25, FL + 0.06, -1.12, fw);                         // dead pedal
    const pedal = (x, w, h, col) => { const pv = group(x, FL + 0.4, -1.2, fw); RX.cyl(0.012, 0.24, 0x55585f, 0, -0.12, 0, pv, 6); box(w, h, 0.025, col, 0, -0.25, 0.015, pv); return pv; };
    S.gasP = pedal(0.13, 0.07, 0.16, 0xc4c8d0);        // throttle: long and narrow
    S.brkP = pedal(-0.04, 0.13, 0.08, 0xdfe2e8);       // brake: wide pad
    S.leg = {};
    // jeans unlit (one colour from every angle, so the main view and the pedal cam match); dark shoes
    const JEANS = RX.basic(0x2f4a78);
    const mkShoe = () => box(0.1, 0.07, 0.26, 0x141416, 0, 0, 0, fw);   // plain block, like the hands
    const mkLeg = () => ({ th: box(0.14, 1, 0.13, JEANS, 0, 0, 0, fw), sh: box(0.11, 1, 0.11, JEANS, 0, 0, 0, fw), shoe: mkShoe() });
    S.leg.L = mkLeg(); S.leg.R = mkLeg();
    S.pcam = new THREE.PerspectiveCamera(70, 1.2, 0.02, 4); c.add(S.pcam);
    S.pcam.position.set(0.36, -0.55, -0.85); S.pcam.rotation.set(-0.39, 0.83, 0, 'YXZ');   // over the tunnel, looking forward and down at your feet
    S.foot = 0;     // 0 = on the throttle, 1 = on the brake
    RX.afterRender = r => {
      if (!S.pcam || RX.camera.children.indexOf(S.pcam) < 0) return;
      const v = r.getSize(new THREE.Vector2()), w = Math.round(Math.min(v.x * 0.3, 230)), h = Math.round(w / 1.2), x = v.x - w - 10, yb = 10;
      r.autoClear = false; r.setScissorTest(true);
      r.setScissor(x - 3, yb - 3, w + 6, h + 6); r.setViewport(x - 3, yb - 3, w + 6, h + 6); r.setClearColor(0xf6e33a, 1); r.clear(true, true);
      r.setScissor(x, yb, w, h); r.setViewport(x, yb, w, h); r.setClearColor(0x0c0d10, 1); r.clear(true, true);
      S.pcam.aspect = w / h; S.pcam.updateProjectionMatrix();
      r.render(RX.scene, S.pcam);
      r.setScissorTest(false); r.setViewport(0, 0, v.x, v.y); r.autoClear = true;
    };
    S.t = 0; S.running = false; reset(0);
  }
  function reset() {
    S.z = 0; S.v = V0; S.lv = V0; S.gear = 2; S.rpm = 10000; S.lBrake = 0; S.brake = 0; S.crash = false; S.blink = 0; S.shake = 0;
    S.target = TARGET(0); S.gap = START_GAP; S.mode = 'chase'; S.surge = 0; S.sw = 1.8; S.x = 0; S.steer = 0; placeLead();
    S.hood.rotation.x = 0; S.hood.scale.z = 1; S.crack.visible = false;
    setTL(false); setInd(false);
  }
  const FRONT = 2.73, HALF = 2.25;  // our nose ahead of the eye; his centre to the back of his lamps (and their glow)
  function placeLead() { S.lz = S.z - FRONT - HALF - S.gap; }
  function setTL(on) { S.lead.tl.forEach(m => m.material.color.setHex(on ? 0xff3a20 : 0x3a0a0a)); S.lead.glow.forEach(m => { m.visible = on; }); }
  function setInd(on) { S.lead.ind.forEach(m => m.material.color.setHex(on ? 0xffb020 : 0x5a3a10)); }
  const Y1 = new THREE.Vector3(0, 1, 0), T1 = new THREE.Vector3();
  function setRod(m, a, b) { T1.subVectors(b, a); m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.y = T1.length(); m.quaternion.setFromUnitVectors(Y1, T1.normalize()); }
  function legs(dt) {
    // right foot swings from the throttle to the brake in about 0.1 s; pedals travel with it
    const want = S.brake ? 1 : 0; S.foot += Math.sign(want - S.foot) * Math.min(Math.abs(want - S.foot), dt * 10);
    const gasDown = S.mode === 'chase' && !S.crash ? 1 : 0, brkDown = S.brake ? 1 : 0;
    S.gasP.rotation.x = -0.35 * gasDown * (1 - S.foot); S.brkP.rotation.x = -0.45 * brkDown * S.foot;
    const V = (x, y, z) => new THREE.Vector3(x, y, z), FL = -0.84;
    const pad = p => p.localToWorld(V(0, -0.25, 0.05)).applyMatrix4(RX.camera.matrixWorldInverse.clone());
    RX.camera.updateMatrixWorld();
    const gasPt = pad(S.gasP), brkPt = pad(S.brkP);
    const ballR = gasPt.clone().lerp(brkPt, S.foot).add(V(0, S.foot * 0.03 * Math.sin(S.foot * Math.PI), 0));
    const leg = (L, hip, ball) => {
      const heel = V(ball.x, FL + 0.01, ball.z + 0.19);
      // the shoe: sole on the heel-to-ball line, toe a little past the ball; the ankle sits on top of it near the heel
      const fwd = ball.clone().sub(heel).normalize(), upv = V(0, -fwd.z, fwd.y); if (upv.y < 0) upv.negate();
      L.shoe.position.copy(heel).lerp(ball.clone().add(fwd.clone().multiplyScalar(0.05)), 0.5).add(upv.clone().multiplyScalar(0.035));
      L.shoe.rotation.set(Math.atan2(ball.y - heel.y, heel.z - ball.z), 0, 0);
      const ankle = heel.clone().add(fwd.clone().multiplyScalar(0.06)).add(upv.clone().multiplyScalar(0.07));
      // knee from the bone lengths (thigh 0.44, shin 0.4 to the ankle), bending upward
      const d = ankle.clone().sub(hip), dl = Math.min(d.length(), 0.83), a = (0.44 * 0.44 - 0.4 * 0.4 + dl * dl) / (2 * dl), up = Math.sqrt(Math.max(0, 0.44 * 0.44 - a * a));
      const n = V(0, d.z, -d.y).normalize(); if (n.y < 0) n.negate();
      const knee = hip.clone().add(d.clone().normalize().multiplyScalar(a)).add(n.multiplyScalar(up));
      setRod(L.th, hip, knee); setRod(L.sh, knee, ankle);
    };
    leg(S.leg.R, V(0.1, -0.72, -0.29), ballR);   // (hip a little low in the seat so the knees stay under the wheel rim)
    leg(S.leg.L, V(-0.12, -0.72, -0.29), V(-0.25, FL + 0.1, -1.15));
  }
  function update(dt) {
    S.t += dt;
    if (!S.crash) {
      // him: cruising at 120, or on the brakes for LB_T seconds, then back up to speed
      if (S.lBrake) { S.lv = Math.max(0, S.lv - A_LEAD * dt); if (S.t - S.lBrake > LB_T) S.lBrake = 0; }
      else S.lv = Math.min(V0, S.lv + 3 * dt);
      if (S.brake) S.v = Math.max(0, S.v - A_YOU * dt);
      else if (S.lBrake) { /* his lights are on but your foot is still flat on the throttle */ }
      else if (S.surge) {
        // tailgating: lunge right up to his bumper, ease back, lunge again (rel. speed is zero at the closest point)
        const ph = S.sw * (S.t - S.surge) - Math.PI / 2, tg = S.target + SURGE * (1 + Math.sin(ph));
        S.v = S.lv - SURGE * S.sw * Math.cos(ph) + 2.5 * (S.gap - tg);
      } else {
        // foot flat on the throttle until you're right on his bumper, then you sit there, nose to his tail
        // (closing speed kept to what lifting off can shed before the target gap: v^2 = 2 a d)
        const e = S.gap - S.target, close = e > 0 ? Math.min(18, Math.sqrt(2 * 5 * e), 2.5 * e) : 2.5 * e;
        S.v += Math.max(-6 * dt, Math.min(A_GAS * dt, S.lv + close - S.v));
      }
      S.z -= S.v * dt; S.lz -= S.lv * dt;
      if (S.z < -840) { S.z += 840; S.lz += 840; }   // loop the road (the scenery repeats every 840 m)
      S.gap = (S.z - FRONT) - (S.lz + HALF);
      if (S.gap <= 0) {
        S.crash = true; S.impact = S.v - S.lv;
        S.v = S.lv = (S.v + S.lv) / 2 * 0.85; S.brake = 1; S.lBrake = 0;
        S.shake = 0.7; S.crack.visible = true; S.hood.rotation.x = 0.2; S.hood.scale.z = 0.8;
        RX.sfx.thud(); RX.sfx.crash && RX.sfx.crash(); RX.flash(0.9, 500); setTL(true);
      }
    } else {
      S.v = Math.max(0, S.v - 11 * dt); S.lv = S.v;   // locked together after the impact, skidding to a stop
      S.z -= S.v * dt; S.lz = S.z - FRONT - HALF; S.gap = 0;
    }
    if (S.blink > 0) { S.blink -= dt; setInd(S.blink > 0 && Math.floor(S.t * 3) % 2 === 0); }
    S.lead.g.position.set(0, 0, S.lz);
    // weaving: while you sit on his bumper you keep pulling out to look for a way past, then tuck back in
    const weave = !S.crash && !S.brake && S.mode === 'chase' && S.gap < S.target + 3;
    const wx = weave ? 0.75 * Math.sin(S.t * 0.9) + 0.25 * Math.sin(S.t * 2.3 + 1) : 0;
    const px = S.x || 0; S.x = px + Math.max(-1.3 * dt, Math.min(1.3 * dt, wx - px));
    S.steer = (S.steer || 0) * 0.85 + ((S.x - px) / Math.max(dt, 1e-3)) * 0.15;
    if (S.wheel) {
      S.wheel.rotation.z = -S.steer * 0.35;
      // forearms follow the hands round as the wheel turns (wheel space -> camera space)
      S.wheel.updateMatrix();
      for (const a of S.arms) setRod(a.m, a.wrist.clone().applyMatrix4(S.wheel.matrix), a.elbow);
    }
    S.shake = Math.max(0, S.shake - dt);
    const sh = S.shake * 0.25, jx = (Math.random() - 0.5) * sh, jy = (Math.random() - 0.5) * sh;
    const bob = Math.sin(S.t * 17) * 0.008 * (S.v / V0) + (S.brake && S.v > 0 ? 0.02 : 0);
    S.mtn.position.set(S.x, 0, S.z);
    RX.setCam([S.x - 0.33 + jx, 1.0 + bob + jy, S.z], [S.x - 0.33 + jx * 2 + S.steer * 4, -5.5, S.z - 50], 58);   // eyes ~7 deg down the road
    if (S.needle) { S.needle.rotation.z = 2.2 - (S.v * 3.6) / 200 * 4.4; S.needles[0].rotation.z = 2.2 - (S.rpm || 0) / 12000 * 4.4; }   // rev counter to 12,000
    if (S.brake && S.v > 0) RX.camera.rotation.x -= 0.035;
    // revs from the drivetrain: a screaming high-revving four, not the stock car (6-speed gears 5.087 2.991 2.035
    // 1.594 1.286 1.000, short final drive 4.74, tyre 1.93 m round, redline 11,500): each gear pulled all the way to
    // the redline before the upshift (a short torque cut, heard as a dip); 120 km/h is ~10,000 in 3rd
    const RL = 11500, GR = [5.087, 2.991, 2.035, 1.594, 1.286, 1.0], rpmAt = g => S.v / 1.93 * 60 * GR[g] * 4.74;
    const flat = !S.brake && !S.crash && S.v > 0.5;
    if (S.gear == null) S.gear = 2;
    const g0 = S.gear;
    if (flat) { while (S.gear > 0 && rpmAt(S.gear - 1) < RL - 400) S.gear--; while (S.gear < 5 && rpmAt(S.gear) > RL) S.gear++; }
    else { while (S.gear > 0 && rpmAt(S.gear) < 5000 && rpmAt(S.gear - 1) < 9000) S.gear--; }
    const want = Math.max(1500, Math.min(RL, rpmAt(S.gear)));
    if (S.gear > g0) S.shiftT = S.t;
    S.rpm = (S.rpm || 10000) + (want - (S.rpm || 10000)) * Math.min(1, dt * (flat && S.gear === g0 ? 40 : 12));   // in gear the revs are locked to the wheels
    S.load = (S.load || 0) + ((flat ? 1 : 0) - (S.load || 0)) * Math.min(1, dt * 8);
    const cut = S.t - (S.shiftT || -9) < 0.09;   // the upshift
    if (S.eng) S.eng.set(S.rpm, cut ? 0.2 : 0.45 + 0.25 * S.load, cut ? 0.2 : S.load);   // an inline four: see RX.i4Loop
    legs(dt);
    if (S.running) RX.hud(`${Math.round(S.v * 3.6)} km/h   GAP ${Math.max(0, S.gap).toFixed(1)} m`);
  }
  const dist = m => m < 1 ? `${Math.max(1, Math.round(m * 100))} CM` : `${m.toFixed(1)} M`;
  async function run() {
    const res = [];
    S.running = true; reset();
    S.eng = RX.i4Loop(0.5);
    let lv = 0, stop = 0;   // lv: how close you sit; it only tightens after a clean stop
    RX.hint('BRAKE ON HIS BRAKE LIGHTS');
    while (!S.crash) {
      stop++;
      S.target = TARGET(lv); S.mode = 'chase'; S.brake = 0;
      RX.trialLabel(`STOP ${stop}   GAP ${dist(S.target)}`); RX.msg('');
      if (stop === 2) RX.hint('');   // out of the way of the pedal cam once you've got the idea
      // floor it until you're sitting on his bumper
      for (let w = 0, calm = 0; w < 200 && calm < 2; w++) { await RX.sleep(40); calm = Math.abs(S.gap - S.target) < 0.12 && Math.abs(S.v - S.lv) < 0.6 ? calm + 1 : 0; }
      // then the surging starts; his brake lights come on at one of your closest moments (1 or 2 lunges in)
      S.sw = RX.rnd(2.4, 3.2); S.surge = S.t;
      const delay = (S.surge + (1 + ((Math.random() * 2) | 0)) * 2 * Math.PI / S.sw - S.t) * 1000;
      if (Math.random() < 0.5) setTimeout(() => { if (!S.lBrake) S.blink = 1.4; }, RX.rnd(300, delay - 600));
      const r = await RX.reaction({ delay, timeout: 1600, cue: () => { setTL(true); S.lBrake = S.t; } });
      if (r.early) {
        // braking at nothing: you drop back, and the same gap comes round again
        S.surge = 0; S.brake = 1; RX.sfx.bad(); RX.msg('EARLY', 'NO BRAKE LIGHTS', '#ff4b4b');
        res.push({ foul: true, text: 'EARLY' });
        await RX.sleep(900); S.brake = 0; await RX.sleep(1300); continue;
      }
      S.surge = 0;
      if (!r.miss && !S.crash) { S.brake = 1; RX.sfx.screech(); }
      // on the brakes until you've dropped well back from him, then floor it again
      let minGap = S.gap; const t0 = RX.now();
      // (off the brake once you're clearly slower than him: the gap opens up, then it's flat out again)
      while (!S.crash && (RX.now() - t0 < 300 || S.v > S.lv - 4) && RX.now() - t0 < 2600 && S.v > 0) { await RX.sleep(15); minGap = Math.min(minGap, S.gap); }
      if (!S.crash) S.brake = 0;
      for (let i = 0; i < 25 && !S.crash; i++) { await RX.sleep(20); minGap = Math.min(minGap, S.gap); }
      setTL(false);
      if (S.crash) {
        RX.msg('CRASH!', r.miss ? 'NO BRAKE' : (r.rt / 1000).toFixed(3) + 's', '#ff4b4b');
        res.push(r.miss ? { text: 'CRASH' } : { rt: r.rt, crash: true });
        break;
      }
      RX.msg((r.rt / 1000).toFixed(3) + 's', `${dist(minGap)} FROM HIS BUMPER`);
      res.push({ rt: r.rt, ok: true, min: minGap }); lv++;
      S.brake = 0;
      await RX.sleep(1200);
    }
    await RX.sleep(S.crash ? 2600 : 800);
    RX.stopLoops(); S.eng = null; S.running = false; RX.hud('');
    const ok = res.filter(x => x.ok), fouls = res.filter(x => x.foul).length;
    const avg = ok.length ? ok.reduce((a, b) => a + b.rt, 0) / ok.length : null;
    return {
      big: `${ok.length}`, label: 'STOPS BEFORE THE CRASH', avg,
      points: Math.max(0, Math.min(1000, Math.round(ok.length * 75 + (avg ? RX.pts(avg, 200, 550) * 0.15 : 0) - fouls * 60))),
      lines: [res.map((x, i) => `#${i + 1} ${x.rt != null ? (x.rt / 1000).toFixed(3) + 's' : x.text}${x.crash ? ' CRASH' : ''}`).join('  '),
        `AVERAGE ${avg ? (avg / 1000).toFixed(3) + 's' : '---'}   CLOSEST ${ok.length ? dist(Math.min(...ok.map(x => x.min))) : '---'}`],
    };
  }
  return {
    id: 'brake', title: 'BRAKE!', color: '#ff2020', build, update, run,
    how: 'Foot flat. Brake on his brake lights.',
    keys: 'SPACE / TAP TO BRAKE',
  };
})());

// =====================================================================
// 6. RULER DROP
// =====================================================================
RX.games.push((() => {
  const { box, group } = RX;
  let S = {};
  const LEN = 1.0, HAND_Y = 0.1;   // 1 m ruler: about 0.45 s before it slips through
  function rulerTex() {
    const c = document.createElement('canvas'); c.width = 96; c.height = 2048; const g = c.getContext('2d');
    g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 96, 2048);
    g.fillStyle = '#1d1d22'; g.font = 'bold 24px Arial'; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (let mm = 0; mm <= 1000; mm += 5) {
      const y = 2048 - mm / 1000 * 2048;
      const L = mm % 50 === 0 ? 40 : mm % 10 === 0 ? 26 : 14;
      g.fillRect(0, y - 1, L, 2);
      if (mm % 50 === 0 && mm > 0 && mm < 1000) g.fillText(String(mm / 10), 46, y);
    }
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
  }
  function build() {
    RX.newScene({ skyTop: 0x2b3448, skyHz: 0x3a4560, fog: false, hemi: 0.9, sun: 0.7, sunPos: [3, 6, 8] });
    box(4, 3, 0.1, 0x3a5f8f, 0, 0.6, -0.6);                             // wall
    for (let i = 0; i < 8; i++) box(0.02, 3, 0.11, 0x335582, -1.75 + i * 0.5, 0.6, -0.6);
    RX.sign(['RULER DROP', '100 cm'], 0.4, 0.15, { bg: '#3a5f8f', fg: '#ffd23f', w: 200, h: 72 }).position.set(-0.3, 0.33, -0.54);
    S.ruler = group(0, 0, 0);
    box(0.04, LEN, 0.004, new THREE.MeshPhongMaterial({ map: rulerTex(), flatShading: true, shininess: 30 }), 0, LEN / 2, 0, S.ruler);
    // dropper: only his pinch at the top of the ruler is ever near the view; kept as an empty mover
    S.top = group(0, HAND_Y + LEN - 0.03, 0);
    // your RIGHT hand, as the test is done (NPL "Measurement at home: reaction time"; AMNH OLogy; Topend Sports; a
    // side-on photo of the test): forearm out level from the right, thumb on top, so the palm faces you. The ruler is
    // pinched between the PADS of the thumb and forefinger: the forefinger, nearly straight, behind the ruler with its
    // pad toward you; the thumb in front with its pad toward the ruler; the other fingers curled into the palm.
    // Thumb and forefinger start ~1 cm apart around the zero mark and pinch it on the drop.
    // the same CC0 woman rig as BALL DROP / LIGHTS OUT (a real hand: four fingers of three joints and a thumb);
    // only the right forearm and hand show, in a long sleeve
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const me = RX.man('woman', { White: 0x2d4f78 }, { sleeve: { bones: /^(Shoulder|UpperArm|LowerArm)\./, color: 0x2d4f78, hide: /^(Shoulder|UpperArm|Torso|Chest|Neck)\./ }, inflate: 0.01 });
    RX.scene.add(me.root); S.me = me;
    for (const k of Object.keys(me.mats)) if (k !== 'Skin' && k !== 'Sleeve') me.mats[k].visible = false;
    // living skin, not a corpse: a warm skin tone (from the player's photos), smooth shading so the low-poly facets
    // don't read as bones, and a shadow side that stays warm
    me.mats.Skin.color.setHex(0xe8a882); me.mats.Skin.flatShading = false; me.mats.Skin.needsUpdate = true;
    for (const k of ['Skin', 'Sleeve']) { const m = me.mats[k]; m.userData.lit = 0.42; m.emissive.copy(m.color).multiplyScalar(0.42); }
    me.mats.Skin.emissive.setHex(0x8a3a24).multiplyScalar(0.5);                // warm, reddish in the shade
    me.bone.Neck.scale.setScalar(0.001); me.bone['Shoulder.L'].scale.setScalar(0.001);     // the left arm isn't in this test
    me.root.rotation.y = Math.PI; me.root.updateMatrixWorld(true);
    // stand her so the right shoulder is behind and to the right of the hand, below the eye (forearm level)
    const SH = V(0.5, HAND_Y + 0.2, 0.16);
    me.root.position.add(SH.clone().sub(me.at('UpperArm.R'))); me.root.updateMatrixWorld(true);
    // the pose follows anatomy, not guesses. Fingers bend only about their own hinge axes (across the finger, in the
    // palm's plane) within the normal active range (index ~80 deg MCP, ~104 PIP, ~68 DIP; PMC4372184), the end joint
    // following the middle one at ~0.7 (DIP:PIP 0.69, J Orthop Surg Res 2008). The shape is the player's own hand
    // in photos of this grip: palm toward you, fingers together and almost straight, a little more bent toward the
    // little finger; the thumb in front with its nail toward you, along the forefinger when open, its pad pressing
    // the ruler onto the middle finger on the catch. Only the thumb moves on the catch.
    const DEG = Math.PI / 180, POLE = V(0.8, -0.6, 0.2);
    const PALM = V(0, -0.15, 1).normalize();                              // the palm faces you, tipped a little down
    const ROM = { mcp: 80 * DEG, pip: 100 * DEG, thumbMcp: 50 * DEG, thumbIp: 75 * DEG };
    const FLEX = { Index: [5, 8], Middle: [7, 10], Ring: [9, 12], Pinky: [11, 14] };   // MCP, PIP in degrees
    const FINGERS = Object.keys(FLEX);
    const TH = ['Thumb1.R', 'Thumb2.R', 'Thumb3.R'];
    const REST = new Map(TH.map(n => [n, me.bone[n].quaternion.clone()]));
    const fingers = (grip = {}) => {           // grip: per finger 0..1, the extra bend that closes the hand on the catch
      const n = PALM;                                                      // after hand(): the palm faces PALM
      const mid = me.at('Middle3.R').sub(me.at('Middle2.R')).normalize();
      for (const f of FINGERS) {
        // fingers together: each swings in the palm's plane toward the middle finger's line (at most 15 deg)
        if (f !== 'Middle') {
          const d = me.at(f + '3.R').sub(me.at(f + '2.R')).normalize(), c = new THREE.Vector3().crossVectors(d, mid);
          let a = Math.atan2(c.dot(n), d.dot(mid));                      // to parallel...
          // ...then the tip in toward the middle finger, as fingers held together close up: tips ~70% of the knuckles' spacing
          const off = me.at(f + '2.R').sub(me.at('Middle2.R')), side = new THREE.Vector3().crossVectors(n, mid).normalize(), len = me.at(f + '4.R_end').distanceTo(me.at(f + '2.R'));
          a += -Math.sign(off.dot(side)) * Math.atan2(0.3 * Math.abs(off.dot(side)), len) * Math.sign(new THREE.Vector3().crossVectors(mid, side).dot(n) || 1);
          me.turn(f + '2.R', n, Math.max(-15 * DEG, Math.min(15 * DEG, a)));
        }
        // flexion about the finger's hinge axis, the same for its three joints
        const d0 = me.at(f + '3.R').sub(me.at(f + '2.R')).normalize(), ax = new THREE.Vector3().crossVectors(d0, n).normalize();
        const k = grip[f] || 0, mcp = Math.min(ROM.mcp, (FLEX[f][0] + 30 * k) * DEG), pip = Math.min(ROM.pip, (FLEX[f][1] + 50 * k) * DEG);
        me.turn(f + '2.R', ax, mcp); me.turn(f + '3.R', ax, pip); me.turn(f + '4.R', ax, 0.7 * pip);
      }
    };
    const pad = () => me.at('Thumb3.R').lerp(me.at('Thumb3.R_end'), 0.55);
    // the thumb: its metacarpal aimed (CMC), then MCP and IP flexed together toward the ruler (palmar side)
    const thumb = (yaw, pitch, f) => {
      for (const nm of TH) { me.bone[nm].quaternion.copy(REST.get(nm)); me.bone[nm].updateMatrixWorld(true); }
      const b = me.at('Thumb1.R'), dir = V(-Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw));
      me.aim('Thumb1.R', b.clone().add(dir));
      me.aim('Thumb2.R', me.at('Thumb2.R').add(dir)); me.aim('Thumb3.R', me.at('Thumb3.R').add(dir));   // straight from there
      const ax = new THREE.Vector3().crossVectors(dir, V(0, 0, -1)).normalize();
      me.turn('Thumb2.R', ax, f * ROM.thumbMcp); me.turn('Thumb3.R', ax, f * ROM.thumbIp);
    };
    const solveThumb = target => {
      let best = null;
      for (let yaw = -40; yaw <= 40; yaw += 4) for (let pitch = -30; pitch <= 30; pitch += 4) for (let f = 0; f <= 0.8; f += 0.1) {
        thumb(yaw * DEG, pitch * DEG, f); const e = pad().distanceTo(target);
        if (!best || e < best.e) best = { e, yaw, pitch, f };
      }
      for (const st of [2, 1]) for (let yaw = best.yaw - 2 * st; yaw <= best.yaw + 2 * st; yaw += st) for (let pitch = best.pitch - 2 * st; pitch <= best.pitch + 2 * st; pitch += st) for (let f = Math.max(0, best.f - 0.1); f <= Math.min(1, best.f + 0.1); f += 0.025) {
        thumb(yaw * DEG, pitch * DEG, f); const e = pad().distanceTo(target);
        if (e < best.e) best = { e, yaw, pitch, f };
      }
      thumb(best.yaw * DEG, best.pitch * DEG, best.f); return best;
    };
    // place the hand: the middle finger's pad side just behind the ruler (finger ~1.6 cm thick), its middle joint on
    // the ruler's line, the ruler's end at the top of the thumb
    let wr = V(0.14, HAND_Y + 0.0, 0.0);
    for (let it = 0; it < 8; it++) {
      me.reach('R', wr, POLE); me.hand('R', PALM, 0, 0, 1); fingers();
      // every finger behind the ruler where it is over the ruler's width (its centre line ~9 mm off the ruler's back)
      let front = -1; for (const f of FINGERS) { const pts = [f + '2.R', f + '3.R', f + '4.R', f + '4.R_end'].map(n => me.at(n)); for (let k = 0; k < 3; k++) for (let t = 0; t <= 8; t++) { const q = pts[k].clone().lerp(pts[k + 1], t / 8); if (Math.abs(q.x) < 0.024) front = Math.max(front, q.z); } }
      const m3 = me.at('Middle3.R');
      wr.add(V(-0.004 - m3.x, HAND_Y - 0.012 - m3.y, -0.002 - 0.009 - front));
    }
    me.reach('R', wr, POLE); me.hand('R', PALM, 0, 0, 1); fingers();
    // thumb pad targets: open, ~1 cm in front of the ruler level with the forefinger; caught, on the ruler over the middle finger
    const m3 = me.at('Middle3.R'), i3 = me.at('Index3.R');
    const snap = () => new Map(Object.values(me.bone).map(b => [b, b.quaternion.clone()]));
    S.thumbFit = [solveThumb(V(-0.012, i3.y, 0.002 + 0.010 + 0.008)), null];
    const POSE = [snap(), null];
    // the catch: the whole hand closes. Each finger bends further (MCP +30, PIP +50 at most, DIP following) until it
    // meets the back of the ruler: over the ruler's width its centre line stops ~7.5 mm behind it (pressing), while a
    // fingertip past the ruler's edge may curl round it. Then the thumb presses the ruler onto the middle finger.
    const meets = f => { const pts = [f + '2.R', f + '3.R', f + '4.R', f + '4.R_end'].map(n => me.at(n)); for (let k = 0; k < 3; k++) for (let t = 0; t <= 10; t++) { const q = pts[k].clone().lerp(pts[k + 1], t / 10); if (Math.abs(q.x) < 0.021 && q.y < HAND_Y + 0.03 && q.z > -0.002 - 0.0075) return true; } return false; };
    const grip = {};
    // each finger closes from open and stops where it first touches the ruler (as a real finger does)
    for (const f of FINGERS) { let k = 0; for (; k < 1; k += 0.05) { me.hand('R', PALM, 0, 0, 1); fingers({ [f]: k + 0.05 }); if (meets(f)) break; } grip[f] = Math.min(1, k); }
    me.hand('R', PALM, 0, 0, 1); fingers(grip); S.grip = grip;
    S.thumbFit[1] = solveThumb(V(-0.010, me.at('Middle3.R').y + 0.004, 0.002 + 0.008)); POSE[1] = snap();
    S.pose = c => { for (const [b, q] of POSE[c > 0.5 ? 1 : 0]) b.quaternion.copy(q); me.root.updateMatrixWorld(true); return me; };
    S.pose(0);
    S.mark = box(0.05, 0.003, 0.012, RX.basic(0xff2020), 0, 0, 0.004); S.mark.visible = false;
    S.t = 0; S.running = false; reset(0);
    RX.setCam([0.08, HAND_Y + 0.05, 0.62], [0.08, HAND_Y + 0.09, 0], 40);   // side on at hand height, as photos of the test are taken
  }
  function reset() { S.d = 0; S.falling = false; S.caught = null; S.ruler.position.y = HAND_Y; S.top.position.x = 0; S.pose(0); S.mark.visible = false; }
  function update(dt) {
    S.t += dt;
    if (S.falling) {
      const t = (RX.now() - S.t0) / 1000;
      S.d = S.caught != null ? S.caught : 0.5 * 9.8 * t * t;
      if (S.caught != null) S.falling = false;
    }
    S.ruler.position.y = HAND_Y - Math.min(S.d, 2);
    S.top.position.x += ((S.t0 && S.d > 0 ? -0.05 : 0) - S.top.position.x) * Math.min(1, dt * 20);
  }
  async function run() {
    const res = [];
    for (let k = 0; k < 3; k++) {
      reset(); S.t0 = 0;
      RX.trialLabel(`TRY ${k + 1}/3`); RX.msg(''); RX.hint('CATCH IT WHEN IT DROPS');
      await RX.sleep(1000);
      const r = await RX.reaction({ delay: RX.rnd(1200, 4200), timeout: 800, cue: () => { S.falling = true; S.t0 = RX.now(); } });
      if (r.early) { RX.sfx.bad(); RX.msg('FOUL', '', '#ff4b4b'); res.push({ foul: true, text: 'FOUL' }); await RX.sleep(1600); continue; }
      const d = r.miss ? 9 : 0.5 * 9.8 * Math.pow(r.rt / 1000, 2);
      if (d > LEN - 0.01) {
        S.caught = null; RX.sfx.bad(); RX.msg(r.miss ? 'NO REACTION' : 'MISS', '', '#ff4b4b'); res.push({ text: r.miss ? 'NO REACTION' : 'MISS', missed: true });
        S.pose(1);
      } else {
        S.caught = d; S.pose(1); RX.sfx.hit();
        const cm = d * 100;
        RX.msg(`${cm.toFixed(1)} cm`, `${(r.rt / 1000).toFixed(3)}s`);
        res.push({ cm, rt: r.rt });
      }
      await RX.sleep(2000);
    }
    const ok = res.filter(r => r.cm != null), fouls = res.filter(r => r.foul).length;
    const avg = ok.length ? ok.reduce((a, b) => a + b.cm, 0) / ok.length : null;
    return {
      big: avg == null ? '---' : `${avg.toFixed(1)} cm`, label: 'AVERAGE', points: avg == null ? 0 : Math.max(0, RX.pts(avg, 15, 70) - (fouls + res.filter(r => r.missed).length) * 150),
      lines: [res.map((r, i) => `#${i + 1} ${r.cm != null ? r.cm.toFixed(1) + 'cm' : r.text}`).join('  '), avg ? `AS TIME ${(Math.sqrt(2 * avg / 100 / 9.8)).toFixed(3)}s` : ''],
    };
  }
  return {
    id: 'ruler', title: 'RULER DROP', color: '#ffd23f', build, update, run,
    how: 'Catch the ruler when it drops.',
    keys: 'SPACE / TAP',
  };
})());

// =====================================================================
// 7. QUICK DRAW (go / no-go)
// =====================================================================
RX.games.push((() => {
  const { box, cyl, group } = RX;
  let S = {};
  const OPP = [520, 470, 430, 395, 365];   // the rival's draw, from slow to fast (rises only when you win)
  const FAKES = ['FIVE', 'FIRM', 'TIRE', 'FIRST', 'HIRE', 'WIRE', 'FINE'];
  function build() {
    RX.newScene({ skyTop: 0x3b2a6b, skyHz: 0xff9a52, fogColor: 0xd98a5a, fogNear: 60, fogFar: 380, hemiSky: 0xffd0a0, hemiGround: 0x6a3a20, sunColor: 0xffb070, sunPos: [-30, 12, -80], sun: 0.9 });
    RX.terrain({ size: 900, seg: 40, colors: [0xd9a066, 0xcf955a, 0xe2ad72, 0xc48a52], height: (x, z) => (Math.abs(x) < 10 ? 0 : 0.6 * Math.sin(x * 0.07) * Math.cos(z * 0.05)) });
    for (let i = 0; i < 9; i++) { const w = RX.rnd(30, 80), h = RX.rnd(18, 50); box(w, h, RX.rnd(20, 40), [0xa8553b, 0x9a4a33, 0xb8653f][i % 3], -250 + i * 60, h / 2 - 2, -330 + RX.rnd(-40, 40)); }
    // street with buildings
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const z = 4 - i * 7, h = RX.rnd(4.5, 7), col = [0x8b5a2b, 0x9e6b3a, 0x7a4b25, 0xb07a45][(i + (s > 0 ? 1 : 0)) % 4];
      box(5, h, 6.5, col, s * 9, h / 2, z);
      box(0.3, 0.3, 6.6, 0x5a3a1c, s * 6.4, 3.0, z); for (let p = 0; p < 3; p++) box(0.15, 3, 0.15, 0x5a3a1c, s * 6.3, 1.5, z - 2.8 + p * 2.8);
      box(0.1, 1.4, 1.0, 0x2a1a0c, s * 6.48, 0.9, z);
      if (i === 2 && s < 0) RX.sign('SALOON', 3, 0.7, { bg: '#5a3a1c', fg: '#ffd23f', w: 192, h: 44 }).position.set(-6.4, 4.0, z), RX.scene.children[RX.scene.children.length - 1].rotation.y = Math.PI / 2;
      if (i === 3 && s > 0) RX.sign('SHERIFF', 3, 0.7, { bg: '#5a3a1c', fg: '#f1f1f1', w: 192, h: 44 }).position.set(6.4, 4.0, z), RX.scene.children[RX.scene.children.length - 1].rotation.y = -Math.PI / 2;
    }
    for (let i = 0; i < 18; i++) { const x = (Math.random() < 0.5 ? -1 : 1) * RX.rnd(16, 80), z = RX.rnd(-200, -20); cyl(0.35, 3, 0x3f7a3a, x, 1.5, z, RX.scene, 6); const a = cyl(0.25, 1.2, 0x3f7a3a, x + 0.6, 2.0, z, RX.scene, 6); a.rotation.z = 0.6; }
    S.opp = RX.person({ shirt: 0x2a2a30, shorts: 0x3a2a1a, legs: 0x3a2a1a, hat: 0x1d1d22, skin: 0xc68e62, shoes: 0x2a1a0c, arms: 0x2a2a30 });
    S.opp.root.position.set(0, 0, -10);
    box(0.06, 0.08, 0.26, 0x2c2c30, 0, -0.32, 0.12, S.opp.J.rEl);       // gun in hand
    S.oppFlash = box(0.2, 0.2, 0.2, RX.basic(0xffe070), 0, -0.32, 0.32, S.opp.J.rEl); S.oppFlash.visible = false;
    box(0.5, 0.06, 0.4, 0x8a8f99, 0, 1.25, 0.12, S.opp.J.spine).visible = false;
    // your gun (camera)
    S.gun = group(0.32, -0.38, -0.7, RX.camera);
    box(0.035, 0.045, 0.26, 0x3a3a40, 0, 0, -0.1, S.gun); const drum = RX.cyl(0.035, 0.06, 0x2c2c30, 0, -0.005, 0.03, S.gun, 6); drum.rotation.x = Math.PI / 2;
    const grip = box(0.04, 0.12, 0.05, 0x6b4426, 0, -0.07, 0.09, S.gun); grip.rotation.x = -0.35; box(0.05, 0.05, 0.07, 0x8a5a3a, 0.01, -0.08, 0.1, S.gun); box(0.07, 0.08, 0.2, 0x2a2a30, 0.02, -0.12, 0.25, S.gun);
    S.myFlash = box(0.12, 0.12, 0.12, RX.basic(0xffe070), 0, 0.01, -0.2, S.gun); S.myFlash.visible = false;
    S.t = 0; S.running = false; reset(0);
  }
  function reset() { S.state = 'idle'; S.drawAt = 0; S.fireAt = 0; S.dead = 0; S.youDead = 0; S.shot = 0; S.opp.root.rotation.x = 0; S.opp.root.position.y = 0; S.opp.pose({ rSh: [0, 0, 0.15], lSh: [0, 0, -0.15] }); }
  function update(dt) {
    S.t += dt; const n = RX.now();
    const P = { rSh: [0, 0, 0.15], lSh: [0, 0, -0.15] };
    if (S.drawAt && n > S.drawAt && !S.dead) { const t = Math.min(1, (n - S.drawAt) / 180); P.rSh = [-1.55 * t, 0, 0.15 * (1 - t)]; }
    S.opp.pose(P);
    S.oppFlash.visible = !!(S.fireAt && n > S.fireAt && n < S.fireAt + 70);
    if (S.dead) { const t = Math.min(1, (n - S.dead) / 350), e = 1 - (1 - t) * (1 - t); S.opp.root.rotation.x = -1.5 * e; S.opp.root.position.y = 0.1 * e; }   // hit: he goes straight down, fastest at the start
    S.myFlash.visible = !!(S.shot && n > S.shot && n < S.shot + 70);
    const kick = S.shot ? Math.max(0, 1 - (n - S.shot) / 200) : 0;
    S.gun.position.set(0.26 - (S.shot ? 0.2 : 0), -0.3 + (S.shot ? 0.2 : 0) + kick * 0.04, -0.6);
    S.gun.rotation.x = kick * 0.4;
    const fall = S.youDead ? Math.min(1, (n - S.youDead) / 700) : 0;
    RX.setCam([0, 1.6 - fall * 1.2, 0], [0, 1.35 - fall * 0.8, -10], 50);
    RX.camera.rotation.z = fall * 0.5;
  }
  async function run() {
    const res = []; let wins = 0, fouls = 0, lv = 0;   // the rival only gets faster after you beat him
    const N = 3;
    for (let k = 0; k < N; k++) {
      reset();
      RX.trialLabel(`DUEL ${k + 1}/${N}  WIN ${wins}`); RX.hint('SHOOT ON "FIRE!"');
      RX.msg('READY', `RIVAL ${(OPP[lv] / 1000).toFixed(3)}s`); await RX.sleep(1500); RX.msg('');
      let out = null, nf = 0;
      while (!out) {
        const e = await RX.inputWithin(RX.rnd(1000, 2600));
        if (e) { out = { foul: true, why: 'TOO SOON' }; break; }
        // the very first call of the game is always a fake; after that a fake comes now and then (at most two a duel)
        if (nf < 2 && ((k === 0 && nf === 0) || Math.random() < 0.35)) {
          nf++; const w = FAKES[(Math.random() * FAKES.length) | 0];
          const ct = await RX.showCue(() => { RX.msg(w, '', '#ff4b4b'); RX.sfx.click(); });
          const e2 = await RX.inputWithin(850, RX.isPress, ct);
          RX.msg('');
          if (e2) { out = { foul: true, why: `THAT WAS "${w}"` }; break; }
          continue;
        }
        const cueT = await RX.showCue(() => { RX.msg('FIRE!', '', '#ff4b4b'); RX.sfx.click(); });
        S.drawAt = cueT + OPP[lv] - 180; S.fireAt = cueT + OPP[lv];
        const ev = await RX.inputWithin(1500, RX.isPress, cueT);
        out = ev ? { rt: ev.t - cueT } : { miss: true };
      }
      const n = RX.now();
      if (out.foul) {
        fouls++; S.shot = n; RX.sfx.gun(); S.drawAt = n; S.fireAt = n + 250;
        await RX.sleep(250); RX.sfx.gun(); S.youDead = RX.now(); RX.flash(0.7, 2000, '#c40000');   // shot: the screen goes red
        RX.msg('FOUL', out.why, '#ff4b4b'); res.push({ foul: true, text: 'FOUL' });
      } else if (out.rt < OPP[lv]) {
        wins++; lv++; S.shot = n; S.drawAt = 0; S.fireAt = 0; S.dead = n; RX.sfx.gun();
        RX.msg('WIN', `${(out.rt / 1000).toFixed(3)}s`); res.push({ rt: out.rt, ok: true });
      } else {
        RX.sfx.gun(); RX.flash(0.7, 2000, '#c40000'); S.youDead = RX.now(); if (!out.miss) S.shot = n;   // shot: the screen goes red
        RX.msg('LOSE', out.miss ? 'NO REACTION' : `${(out.rt / 1000).toFixed(3)}s`, '#ff4b4b'); res.push(out.miss ? { text: 'NO REACTION' } : { rt: out.rt });
      }
      RX.trialLabel(`DUEL ${k + 1}/${N}  WIN ${wins}`);
      await RX.sleep(2300);
    }
    const ok = res.filter(r => r.rt != null);
    const avg = ok.length ? ok.reduce((a, b) => a + b.rt, 0) / ok.length : null;
    const points = Math.max(0, Math.round(wins * 200 + (avg ? RX.pts(avg, 180, 450) * 0.4 : 0) - fouls * 100));   // 3 duels weigh as much as 5 did
    return {
      big: `${wins}/3`, label: 'WINS', points,
      lines: [res.map((r, i) => `#${i + 1} ${r.rt != null ? (r.rt / 1000).toFixed(3) + 's' : r.text}${r.ok ? ' WIN' : ''}`).join('  '), `AVERAGE ${avg ? (avg / 1000).toFixed(3) + 's' : '---'}${fouls ? `   FOUL x${fouls}` : ''}`],
    };
  }
  return {
    id: 'draw', title: 'QUICK DRAW', color: '#ff9a52', build, update, run,
    how: 'Shoot on "FIRE!".',
    keys: 'SPACE / TAP',
  };
})());

// =====================================================================
// 8. SLIP! (boxing: slip the jab and the straight)
// =====================================================================
RX.games.push((() => {
  const { box, cyl, sph, group } = RX;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  let S = {};
  const RING_Z = -0.75, HALF = 2.9, HOME_Z = -0.79, EYE = 1.6;   // in punching range: head to head ~0.78 m, about one arm (shoulder to fist ~0.7 m)
  const SKIN = 0xc98d62, SKIN_D = 0xa8714b, TRUNK = 0xc8102e, GLOVE = 0xc8102e, WHITE = 0xf1f1f1, SHOE = 0x141418;
  const ease = u => 1 - (1 - u) * (1 - u);
  const smooth = u => u * u * (3 - 2 * u);
  const cl = u => Math.max(0, Math.min(1, u));

  // ---------- sounds ----------
  function bell(k = 1) {
    for (let i = 0; i < k; i++) {
      const at = i * 0.3;
      RX.tone(1318, 0.14, 'sine', 0.24, null, at); RX.tone(1318, 0.5, 'sine', 0.12, null, at + 0.1); RX.tone(1318, 1.3, 'sine', 0.05, null, at + 0.45);
      RX.tone(3160, 0.35, 'sine', 0.05, null, at); RX.tone(2010, 0.7, 'triangle', 0.04, null, at);
    }
  }
  const swish = () => RX.noise(0.16, 0.2, 2200, 'bandpass');
  const smack = () => { RX.noise(0.14, 0.95, 1500, 'lowpass'); RX.noise(0.05, 0.5, 4200, 'bandpass'); RX.tone(95, 0.2, 'sine', 0.6, 45); };

  // ---------- body helpers ----------
  function seg(rA, rB, c, n = 9) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, 1, n), RX.mat(c)); RX.scene.add(m); return m; }
  const _d = V();
  function setSeg(m, a, b) {
    _d.subVectors(b, a); const L = Math.max(1e-4, _d.length());
    m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(1, L, 1);
    m.quaternion.setFromUnitVectors(UP, _d.divideScalar(L));
  }
  function ik(A, T, l1, l2, pole) {
    const d = V().subVectors(T, A); let L = d.length();
    L = Math.min(Math.max(L, Math.abs(l1 - l2) + 0.01), (l1 + l2) * 0.995); d.normalize();
    const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    return { mid: A.clone().addScaledVector(d, a).addScaledVector(p, h), end: A.clone().addScaledVector(d, L) };
  }
  // vertical loft: levels {h, w, front, back}
  function vloft(levels, c, p, ch = 0.05) {
    const m = G.loft(levels.map(l => ({ z: l.h, w: l.w, t: l.back, b: -l.front, c: l.c ?? ch, x: l.x || 0 })), RX.mat(c), p);
    m.rotation.x = -Math.PI / 2; return m;
  }
  // boxing glove, modelled palm down: knuckles toward +z, back of the hand +y, thumb on the inner side (-side x)
  // smooth loft along z: sections {z, w, h, x, y} with rounded-rectangle (superellipse) cross-sections
  function sloft(secs, M, p, N = 16, ex = 2.6) {
    const pos = [], idx = [];
    for (const s of secs) for (let i = 0; i < N; i++) {
      const a = -i / N * Math.PI * 2, c = Math.cos(a), si = Math.sin(a);
      pos.push((s.x || 0) + s.w / 2 * Math.sign(c) * Math.pow(Math.abs(c), 2 / ex), (s.y || 0) + s.h / 2 * Math.sign(si) * Math.pow(Math.abs(si), 2 / ex), s.z);
    }
    const M2 = secs.length;
    for (let i = 0; i < M2 - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; idx.push(a, a + N, b, b, a + N, b + N); }
    for (const i of [0, M2 - 1]) {
      const ctr = pos.length / 3; pos.push(secs[i].x || 0, secs[i].y || 0, secs[i].z);
      const out = i === 0 ? secs[0].z - secs[1].z : secs[M2 - 1].z - secs[M2 - 2].z;
      for (let j = 0; j < N; j++) { const q = i * N + j, r = i * N + (j + 1) % N; if (out > 0) idx.push(ctr, r, q); else idx.push(ctr, q, r); }
    }
    const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.setIndex(idx); gm.computeVertexNormals();
    const m = new THREE.Mesh(gm, M); p.add(m); return m;
  }
  // sweep a rounded-rectangle section (w across the knuckles, t thick) along a jointed path in the y-z plane.
  // The corners are only slightly rounded (padding over joints), the runs between them stay straight.
  function jointSweep(M, p, path, w, t, N = 14, ex = 3) {
    let pts = path.map(q => [q[0], q[1]]);
    for (let k = 0; k < 2; k++) {                                            // Chaikin: round the joints a little
      const o = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const A = pts[i], B = pts[i + 1];
        if (i > 0) o.push([A[0] * 0.8 + B[0] * 0.2, A[1] * 0.8 + B[1] * 0.2]);
        if (i < pts.length - 2) o.push([A[0] * 0.2 + B[0] * 0.8, A[1] * 0.2 + B[1] * 0.8]);
      }
      o.push(pts[pts.length - 1]); pts = o;
    }
    const pos = [], idx = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const A = pts[Math.max(0, i - 1)], B = pts[Math.min(n - 1, i + 1)];
      let ty = B[0] - A[0], tz = B[1] - A[1]; const L = Math.hypot(ty, tz) || 1; ty /= L; tz /= L;
      const ny = -tz, nz = ty;                                               // in-plane normal
      for (let j = 0; j < N; j++) {
        const q = -j / N * Math.PI * 2, c = Math.cos(q), si = Math.sin(q);
        const x = w / 2 * Math.sign(c) * Math.pow(Math.abs(c), 2 / ex), r = t / 2 * Math.sign(si) * Math.pow(Math.abs(si), 2 / ex);
        pos.push(x, pts[i][0] + ny * r, pts[i][1] + nz * r);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
    for (const i of [0, n - 1]) {
      const ctr = pos.length / 3; pos.push(0, pts[i][0], pts[i][1]);
      for (let j = 0; j < N; j++) { const q = i * N + j, r = i * N + (j + 1) % N; idx.push(ctr, q, r, ctr, r, q); }
    }
    const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.setIndex(idx); gm.computeVertexNormals();
    const m = new THREE.Mesh(gm, M); p.add(m); return m;
  }
  function glove(c, side, p, cuff = WHITE) {
    // Side outline of a gloved fist, extruded to the glove's width with rounded edges (palm down: back +y, knuckles +z):
    // the back of the hand runs straight on from the wrist; the fingers bend at three joints: knuckles, a flat front face
    // (proximal phalanges, the punching surface), a flat underside (middle phalanges), fingertips tucked back to the palm;
    // then the palm runs back to the wrist. The thumb is a separate lobe on the inner side, tip against the index finger.
    const g = group(0, 0, 0, p), M = RX.mat(c), MC = RX.mat(cuff);
    const sh = new THREE.Shape();                                            // (z, y)
    sh.moveTo(-0.07, 0.042);
    sh.lineTo(0.035, 0.05);                                                   // back of the hand, straight
    sh.quadraticCurveTo(0.072, 0.052, 0.076, 0.022);                          // knuckles
    sh.quadraticCurveTo(0.082, -0.03, 0.074, -0.066);                         // front face (proximal phalanges)
    sh.quadraticCurveTo(0.066, -0.09, 0.035, -0.09);                          // middle joints
    sh.lineTo(-0.005, -0.086);                                                // underside (middle phalanges)
    sh.quadraticCurveTo(-0.026, -0.082, -0.03, -0.062);                       // fingertips tucked up
    sh.lineTo(-0.036, -0.05);                                                 // crease where the fingers meet the palm
    sh.lineTo(-0.07, -0.042);                                                 // palm back to the wrist
    sh.lineTo(-0.07, 0.042);
    // across the width the outline swells like padding: sections of the same outline, shrunk about its centre toward the
    // edges, so the sides are rounded pillows, not flat slabs.
    const pts = sh.getPoints(4); if (pts[0].distanceTo(pts[pts.length - 1]) < 1e-6) pts.pop();
    const cz = 0.008, cy = -0.02, P = pts.length;
    const T = [[-0.066, 0.5], [-0.062, 0.74], [-0.052, 0.9], [-0.034, 0.98], [0, 1], [0.034, 0.98], [0.052, 0.9], [0.062, 0.74], [0.066, 0.5]];
    const pos = [], idx = [];
    for (const [x, k] of T) for (const q of pts) pos.push(x, cy + (q.y - cy) * k, cz + (q.x - cz) * k);
    for (let i = 0; i < T.length - 1; i++) for (let j = 0; j < P; j++) { const a = i * P + j, b = i * P + (j + 1) % P; idx.push(a, b, a + P, b, b + P, a + P); }
    for (const i of [0, T.length - 1]) {
      const ctr = pos.length / 3; pos.push(T[i][0], cy, cz);
      for (let j = 0; j < P; j++) { const q = i * P + j, r = i * P + (j + 1) % P; if (i === 0) idx.push(ctr, r, q); else idx.push(ctr, q, r); }
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
    g.add(new THREE.Mesh(bg, M));
    sloft([                                                                   // thumb lobe on the inner side
      { x: -side * 0.06, y: -0.03, z: -0.07, w: 0.03, h: 0.036 },
      { x: -side * 0.07, y: -0.042, z: -0.04, w: 0.044, h: 0.05 },
      { x: -side * 0.074, y: -0.054, z: -0.005, w: 0.046, h: 0.05 },
      { x: -side * 0.068, y: -0.068, z: 0.025, w: 0.036, h: 0.038 },
      { x: -side * 0.056, y: -0.076, z: 0.042, w: 0.016, h: 0.018 },
    ], M, g, 14);
    sloft([{ z: -0.18, w: 0.104, h: 0.104, y: -0.003 }, { z: -0.068, w: 0.116, h: 0.112, y: -0.003 }], MC, g);   // cuff
    return g;
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _x = V(), _y = V();
  // glove basis from the forearm direction f and where the palm should face (the back of the hand is +y)
  function orientPalm(obj, f, palm) {
    _y.copy(palm).negate().addScaledVector(f, f.dot(palm)); if (_y.lengthSq() < 1e-6) _y.set(0, 1, 0); _y.normalize();
    _x.crossVectors(_y, f).normalize();
    _m.makeBasis(_x, _y, f); obj.quaternion.setFromRotationMatrix(_m);
  }
  function orient(obj, f, roll) {
    _x.crossVectors(UP, f); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize();
    _y.crossVectors(f, _x);
    _m.makeBasis(_x, _y, f); obj.quaternion.setFromRotationMatrix(_m);
    obj.quaternion.multiply(_q.setFromAxisAngle(V(0, 0, 1), roll));
  }

  // ---------- the opponent: 1.80 m, orthodox, built to real proportions ----------
  const BLADE = -0.45;                       // how far the body is turned side-on (lead shoulder forward)
  function buildBoxer() {
    const B = {};
    B.root = group(0, 0, HOME_Z);
    B.pelvis = group(0, 0.92, 0, B.root);
    vloft([{ h: -0.2, w: 0.36, front: 0.125, back: 0.14 }, { h: -0.06, w: 0.35, front: 0.122, back: 0.135 }, { h: 0.06, w: 0.33, front: 0.118, back: 0.122 }], TRUNK, B.pelvis, 0.05);
    vloft([{ h: 0.04, w: 0.335, front: 0.122, back: 0.126, c: 0.045 }, { h: 0.13, w: 0.325, front: 0.118, back: 0.12, c: 0.045 }], WHITE, B.pelvis);
    B.torso = group(0, 0.05, 0, B.pelvis);
    vloft([
      { h: -0.04, w: 0.29, front: 0.095, back: 0.098 },
      { h: 0.12, w: 0.3, front: 0.1, back: 0.1 },
      { h: 0.22, w: 0.34, front: 0.115, back: 0.11 },
      { h: 0.31, w: 0.39, front: 0.128, back: 0.118 },
      { h: 0.38, w: 0.415, front: 0.132, back: 0.118 },
      { h: 0.44, w: 0.395, front: 0.115, back: 0.108 },
      { h: 0.49, w: 0.3, front: 0.08, back: 0.09 },
      { h: 0.525, w: 0.15, front: 0.055, back: 0.06 },
    ], SKIN, B.torso, 0.06);
    for (const s of [-1, 1]) {
      const d = sph(1, SKIN, s * 0.195, 0.425, 0, B.torso, 12); d.scale.set(0.074, 0.084, 0.086);      // deltoid
      const tr = sph(1, SKIN, s * 0.09, 0.49, -0.02, B.torso, 10); tr.scale.set(0.085, 0.04, 0.06);   // trapezius
      const pc = sph(1, SKIN, s * 0.083, 0.37, 0.083, B.torso, 10); pc.scale.set(0.085, 0.055, 0.05);  // pectoral
    }
    const neck = cyl(0.062, 0.13, SKIN, 0, 0.555, 0.0, B.torso, 10); neck.rotation.x = 0.12;
    B.neck = group(0, 0.52, 0.0, B.torso);
    B.head = group(0, 0.13, 0.01, B.neck);
    const H = B.head;
    vloft([
      { h: -0.125, w: 0.06, front: 0.088, back: -0.04, c: 0.02 },
      { h: -0.1, w: 0.1, front: 0.094, back: 0.0, c: 0.03 },
      { h: -0.06, w: 0.13, front: 0.1, back: 0.055, c: 0.04 },
      { h: -0.02, w: 0.145, front: 0.104, back: 0.09, c: 0.045 },
      { h: 0.03, w: 0.15, front: 0.1, back: 0.104, c: 0.048 },
      { h: 0.07, w: 0.152, front: 0.098, back: 0.11, c: 0.05 },
      { h: 0.11, w: 0.14, front: 0.08, back: 0.1, c: 0.05 },
      { h: 0.14, w: 0.11, front: 0.05, back: 0.075, c: 0.04 },
      { h: 0.157, w: 0.06, front: 0.02, back: 0.04, c: 0.02 },
    ], SKIN, H);
    vloft([                                                                   // close-cropped hair
      { h: 0.06, w: 0.158, front: 0.05, back: 0.116, c: 0.052 },
      { h: 0.11, w: 0.146, front: 0.078, back: 0.106, c: 0.052 },
      { h: 0.142, w: 0.116, front: 0.054, back: 0.081, c: 0.042 },
      { h: 0.161, w: 0.064, front: 0.023, back: 0.044, c: 0.022 },
    ], 0x17110d, H);
    for (const s of [-1, 1]) {
      const ear = box(0.02, 0.05, 0.034, SKIN_D, s * 0.077, 0.02, 0.0, H); ear.rotation.y = s * 0.25;
      box(0.016, 0.016, 0.006, 0x1a1410, s * 0.033, 0.036, 0.1, H);                      // eyes: simple dots
      box(0.03, 0.008, 0.006, 0x2a1d14, s * 0.035, 0.06, 0.099, H);                      // brows
    }
    // limbs (world space, posed every frame)
    B.arm = {}; B.leg = {};
    const shoe = p => {
      const f = group(0, 0, 0, p);
      G.loft([{ z: -0.11, w: 0.085, t: 0.15, b: 0.0, c: 0.03 }, { z: -0.02, w: 0.094, t: 0.13, b: 0.0, c: 0.035 }, { z: 0.07, w: 0.098, t: 0.075, b: 0.0, c: 0.03 }, { z: 0.15, w: 0.08, t: 0.05, b: 0.0, c: 0.025 }], RX.mat(SHOE), f);
      box(0.1, 0.014, 0.27, WHITE, 0, 0.007, 0.02, f);
      box(0.04, 0.01, 0.12, WHITE, 0, 0.1, 0.0, f).rotation.x = 0.45;      // laces
      return f;
    };
    for (const s of [-1, 1]) {
      B.arm[s] = { up: seg(0.058, 0.046, SKIN), el: sph(0.046, SKIN, 0, 0, 0, RX.scene, 10), lo: seg(0.05, 0.038, SKIN), gl: glove(GLOVE, s, RX.scene) };
      B.leg[s] = { tr: seg(0.108, 0.1, TRUNK), th: seg(0.086, 0.06, SKIN), kn: sph(0.056, SKIN, 0, 0, 0, RX.scene, 10), sh: seg(0.058, 0.044, SKIN), sock: seg(0.047, 0.047, WHITE), boot: seg(0.05, 0.048, SHOE), foot: shoe(B.root) };
    }
    // orthodox stance, measured in the world (he faces +z): feet ~0.33 m apart sideways and ~0.53 m front to back,
    // lead toes at the opponent, rear foot turned ~40 deg out. Stored in root space (root is turned BLADE).
    const toRoot = (x, z) => V(x * Math.cos(BLADE) - z * Math.sin(BLADE), 0, x * Math.sin(BLADE) + z * Math.cos(BLADE));
    B.footPos = { 1: toRoot(0.17, 0.25), '-1': toRoot(-0.16, -0.28) };
    B.footYaw = { 1: -0.15 - BLADE, '-1': -0.55 - BLADE };
    // guard (torso space): lead glove out at eye level, rear glove against the jaw, elbows tucked
    // guard, from coaching references: lead glove at eye level with the elbow bent 90-120 deg; rear glove beside the chin;
    // both elbows tucked against the sides of the body (torso space; shoulders at x +-0.195, y 0.415; eyes ~0.68, chin ~0.55)
    // Given as seen by the opponent (x across, z toward him), then turned into the side-on torso's space.
    const F = (x, y, z) => V(x * Math.cos(BLADE) - z * Math.sin(BLADE), y, x * Math.sin(BLADE) + z * Math.cos(BLADE));
    // guard built from the arm itself (upper arm 0.30, forearm to glove 0.33), directions in the opponent-facing frame:
    // both elbows hang down by the ribs, forearms near vertical; the fists close the face: lead fist in front of the face
    // at cheek height just to the lead side, rear fist by the chin right beside it. No gap down the middle.
    const Fd = (x, y, z) => F(x, y, z).normalize();
    const armPose = (s, up, fore) => { const sh = V(s * 0.195, 0.415, 0), E = sh.clone().addScaledVector(Fd(...up), 0.3); return [E, E.clone().addScaledVector(Fd(...fore), 0.33)]; };
    // Naoya Inoue's guard: both fists in front of the chin, close together, lead slightly further out; elbows straight down
    const PL = armPose(1, [-0.036, -0.155, 0.165], [-0.069, 0.358, -0.021]), PR = armPose(-1, [0.036, -0.175, 0.205], [0.076, 0.338, 0.029]);
    B.guard = { 1: PL[1], '-1': PR[1] };
    B.palmIn = { 1: F(-1, 0, 0), '-1': F(1, 0, 0) };                     // upright fists, palms facing each other: little-finger side to the opponent (palm toward yourself only for an uppercut)
    B.elbow = { 1: PL[0], '-1': PR[0] };
    return B;
  }

  function buildRing() {
    const cz = RING_Z;
    box(70, 0.1, 70, 0x121318, 0, -1.3, cz);
    const OUT = HALF + 0.55;
    box(2 * OUT, 1.22, 2 * OUT, 0x16245e, 0, -0.62, cz);                  // skirt
    box(2 * OUT + 0.02, 0.06, 2 * OUT + 0.02, 0xb9bfc9, 0, -0.03, cz);    // canvas
    box(2 * OUT + 0.05, 0.08, 0.05, 0x0c1230, 0, -0.04, cz - OUT);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(1.0, 24), RX.mat(0xa9b0bb)); logo.rotation.x = -Math.PI / 2; logo.position.set(0, 0.002, cz); RX.scene.add(logo);
    const lt = RX.sign('REFLEX', 1.5, 0.4, { bg: '#a9b0bb', fg: '#16245e', w: 160, h: 40 }); lt.rotation.x = -Math.PI / 2; lt.position.set(0, 0.004, cz);
    for (const [x, z, r] of [[0, cz - OUT - 0.006, 0], [-OUT - 0.006, cz, -Math.PI / 2], [OUT + 0.006, cz, Math.PI / 2]]) {
      const sgn = RX.sign('REFLEXION  CHAMPIONSHIP BOXING', 5.4, 0.42, { bg: '#16245e', fg: '#f1f1f1', w: 512, h: 40 }); sgn.position.set(x, -0.6, z); sgn.rotation.y = r;
    }
    // posts and turnbuckle pads: red and blue corners on one diagonal, neutral corners white
    const corners = [[-1, -1, 0xd01c2a], [1, -1, WHITE], [1, 1, 0x1d3fae], [-1, 1, WHITE]];
    for (const [sx, sz, c] of corners) {
      const x = sx * HALF, z = cz + sz * HALF;
      cyl(0.05, 1.6, 0x9aa0a8, x + sx * 0.08, 0.8, z + sz * 0.08, RX.scene, 8);
      const pad = box(0.2, 1.05, 0.2, c, x, 0.9, z); pad.rotation.y = Math.PI / 4;
    }
    // four ropes, top to bottom red / white / blue / red
    const Y = [0.46, 0.76, 1.07, 1.37], C = [0xd01c2a, 0x1d3fae, 0xf1f1f1, 0xd01c2a];
    for (let i = 0; i < 4; i++) {
      for (const sz of [-1, 1]) { const r = cyl(0.022, 2 * HALF, C[i], 0, Y[i], cz + sz * HALF, RX.scene, 6); r.rotation.z = Math.PI / 2; }
      for (const sx of [-1, 1]) { const r = cyl(0.022, 2 * HALF, C[i], sx * HALF, Y[i], cz, RX.scene, 6); r.rotation.x = Math.PI / 2; }
    }
    for (const t of [-1, 1]) {                                            // rope spacers
      box(0.06, 0.96, 0.03, WHITE, t * HALF / 3, 0.91, cz - HALF);
      box(0.03, 0.96, 0.06, WHITE, -HALF, 0.91, cz + t * HALF / 3); box(0.03, 0.96, 0.06, WHITE, HALF, 0.91, cz + t * HALF / 3);
    }
    // ringside: judges and press table
    box(5, 0.75, 0.7, 0x0e0f12, 0, -0.9, cz - OUT - 1.0);
    for (let i = 0; i < 5; i++) { const l = box(0.3, 0.2, 0.02, new THREE.MeshBasicMaterial({ color: 0x9fc6ff }), -1.8 + i * 0.9, -0.42, cz - OUT - 1.15); l.rotation.x = -0.3; }
    // lighting rig, hanging screen, beams of light through the haze
    const ry = 4.6;
    for (const s of [-1, 1]) { box(6.6, 0.22, 0.22, 0x2a2c33, 0, ry, cz + s * 3.2); box(0.22, 0.22, 6.6, 0x2a2c33, s * 3.2, ry, cz); }
    const lampM = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const t = -2.4 + i * 1.6;
      for (const [x, z] of [[t, cz + s * 3.2], [s * 3.2, cz + t]]) { cyl(0.14, 0.26, 0x18191d, x, ry - 0.2, z, RX.scene, 8); cyl(0.12, 0.02, lampM, x, ry - 0.34, z, RX.scene, 8); }
    }
    const scr = group(0, 6.2, cz);
    box(2.6, 1.5, 2.6, 0x0c0d10, 0, 0, 0, scr);
    for (let i = 0; i < 4; i++) { const s = RX.sign(['REFLEX', 'BOXING'], 2.3, 1.2, { bg: '#0b1a3a', fg: '#f6e33a', w: 128, h: 72, fog: false }, scr); s.rotation.y = i * Math.PI / 2; s.position.set(Math.sin(i * Math.PI / 2) * 1.31, 0, Math.cos(i * Math.PI / 2) * 1.31); }
    const beamM = new THREE.MeshBasicMaterial({ color: 0xfff1cc, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide, fog: false });
    for (const [x, z] of [[-1.6, cz - 1.6], [1.6, cz - 1.6], [-1.6, cz + 1.6], [1.6, cz + 1.6]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.4, ry - 0.35, 12, 1, true), beamM); c.position.set(x * 0.8, (ry - 0.35) / 2, z * 0.8 + cz * 0.2); RX.scene.add(c);
    }
    // crowd on three sides, stepped seating, camera flashes
    const tops = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), RX.mat(0xffffff), 3 * 14 * 26);
    const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), RX.mat(0xffffff), 3 * 14 * 26);
    const M = new THREE.Matrix4(), Cc = new THREE.Color(), pal = [0x2a2d36, 0x3b3f4a, 0x5b2a2a, 0x23304f, 0x4a4a4a, 0x6b6f78, 0x1c1c1c, 0x7a2222, 0xb8b8b8];
    const skins = [0xe0ac80, 0xc68e62, 0x8d5a3b, 0x5b3a26, 0xf0c8a0];
    let n = 0; S.flashes = [];
    const fm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    for (const [gx, gz, ry2] of [[0, cz - OUT - 2.0, 0], [-OUT - 2.0, cz, Math.PI / 2], [OUT + 2.0, cz, -Math.PI / 2]]) {
      const g = group(gx, -1.25, gz); g.rotation.y = ry2; const GM = new THREE.Matrix4().compose(g.position, g.quaternion, g.scale);
      for (let r = 0; r < 14; r++) {
        box(15, 0.45, 0.9, r % 2 ? 0x1a1c22 : 0x202229, 0, r * 0.45 + 0.22, -r * 0.9, g);
        for (let k = 0; k < 26; k++) {
          const x = -7 + k * 0.55 + (Math.random() - 0.5) * 0.15, y = r * 0.45 + 0.45, z = -r * 0.9;
          M.makeScale(0.38, 0.5, 0.26); M.setPosition(x, y + 0.27, z); M.premultiply(GM);
          tops.setMatrixAt(n, M); tops.setColorAt(n, Cc.setHex(pal[(Math.random() * pal.length) | 0]));
          M.makeScale(0.17, 0.2, 0.18); M.setPosition(x, y + 0.62, z); M.premultiply(GM);
          heads.setMatrixAt(n, M); heads.setColorAt(n, Cc.setHex(skins[(Math.random() * skins.length) | 0])); n++;
        }
        if (r % 3 === 1) { const f = box(0.12, 0.08, 0.04, fm, RX.rnd(-6, 6), r * 0.45 + 1.0, -r * 0.9 + 0.2, g); f.visible = false; S.flashes.push(f); }
      }
    }
    RX.scene.add(tops); RX.scene.add(heads);
    // referee: light shirt, black bow tie and trousers
    const ref = RX.person({ skin: 0xe0ac80, shirt: 0xdfe6ef, arms: 0xdfe6ef, shorts: 0x15161a, legs: 0x15161a, shoes: 0x0c0c0e, hair: 0x6b6b6b });
    box(0.1, 0.04, 0.03, 0x0c0c0e, 0, 0.56, 0.115, ref.J.spine);
    ref.root.position.set(2.05, 0, -2.25); ref.root.rotation.y = -0.85;
    S.ref = ref;
  }

  function build() {
    RX.newScene({ near: 0.01, skyTop: 0x040509, skyHz: 0x0b0d14, fogColor: 0x0a0b10, fogNear: 6, fogFar: 26, hemi: 0.5, hemiSky: 0xd8deff, hemiGround: 0x241c18, sun: 1.0, sunPos: [1.5, 12, 4], sunColor: 0xfff2dc });
    buildRing();
    S.B = buildBoxer();
    // our gloves, on the camera
    S.my = {};
    S.myArm = {};
    for (const s of [-1, 1]) {
      S.my[s] = glove(0x1d3fae, -s, RX.camera);
      const fa = seg(0.052, 0.043, 0xd9a27a); RX.camera.add(fa); S.myArm[s] = fa;            // our forearm, coming up from below
    }
    S.t = 0; S.punches = []; S.feint = null; S.slip = null; S.hitT = -1e9; S.ko = null; S.win = 0;
    S.myRoll = 0; S.px = 0; S.py = 0; S.roll = 0; S.recoil = V(); S.flash = [];
    animate(0); placeCam(0);
  }

  // ---------- punches: a short, readable load, then a fast strike ----------
  const STRIKE = { jab: 85, straight: 105, hook: 120 };
  function launch(side, type, tell, target, strike = STRIKE[type]) {
    const P = { side, type, t0: RX.now(), tell, strike, target: target.clone(), hold: 35, ret: 140, track: true };   // aimed at your face wherever it goes, until you slip it
    P.impact = P.t0 + tell + P.strike;
    S.punches = S.punches.filter(q => q.side !== side); S.punches.push(P); return P;
  }
  function phase(P, n) {
    const e = n - P.t0;
    if (e < 0) return [0, 0];
    if (e < P.tell) return [smooth(Math.min(1, e / Math.min(P.tell, 150))), 0];   // quick wind-up, then he holds the set
    if (!P.sw) { P.sw = true; swish(); }
    const u = (e - P.tell) / P.strike;
    if (u <= 1) return [1, 1 - Math.pow(1 - u, 2.2)];
    const r = (e - P.tell - P.strike - P.hold) / P.ret;
    if (r < 0) return [1, 1];
    if (r >= 1) { P.done = true; return [0, 0]; }
    return [1 - r, 1 - smooth(r)];
  }
  const face = () => V(S.px, EYE + S.py - 0.02, -0.085);         // a punch that lands ends with the glove ~5 cm from the lens, filling the view (near plane 1 cm here)
  const _tq = new THREE.Quaternion(), _rq = new THREE.Quaternion();

  function animate(dt) {
    S.t += dt;
    const n = RX.now(), B = S.B, t = S.t;
    const A = { jab: [0, 0], straight: [0, 0], hook: [0, 0] }, act = {};
    for (const P of S.punches) {
      if (P.track) P.target.copy(face());
      const [k, a] = phase(P, n); act[P.side] = { P, k, a };
      const q = A[P.type]; q[0] = Math.max(q[0], k); q[1] = Math.max(q[1], a);
    }
    S.punches = S.punches.filter(P => !P.done);
    const [kJ, aJ] = A.jab, [kS, aS] = A.straight, [kH, aH] = A.hook;
    const wJ = kJ * (1 - aJ), wS = kS * (1 - aS);                 // the wind-up alone (gone once the punch fires)
    let f = 0;
    if (S.feint) { const u = (n - S.feint.t0) / 200; if (u >= 1) S.feint = null; else f = Math.sin(Math.PI * cl(u)); }
    const win = S.win, idle = (1 - win) * (1 - Math.max(aJ, aS, aH));
    const bob = Math.abs(Math.sin(t * Math.PI * 2.1)) * 0.016 * idle;
    const sway = Math.sin(t * 1.3) * 0.045 * (1 - win);
    // whole body: bladed stance, steps in behind the punch
    const rootYaw = BLADE + 0.3 * win;
    B.root.rotation.y = rootYaw;
    B.root.position.set(sway, 0, HOME_Z + 0.015 * kJ + 0.02 * aJ + 0.02 * aS + 0.1 * aH + 0.02 * f - 0.3 * win);
    B.pelvis.position.y = 0.92 + bob - 0.02 * wJ - 0.018 * wS - 0.02 * (aS + aH) - 0.01 * f;   // sits down into the punch
    const yaw = -0.035 * wJ - 0.18 * aJ - 0.1 * wS + 1.15 * aS - 0.6 * aH - 0.04 * f;          // straight: hips turn back, then whip through
    B.pelvis.rotation.y = yaw * 0.5;
    B.torso.rotation.y = yaw * 0.5;
    B.torso.rotation.x = 0.1 + 0.04 * wJ + 0.02 * wS + 0.1 * aJ + 0.16 * aS + 0.05 * aH + 0.025 * f - 0.2 * win;
    B.torso.rotation.z = -0.05 * wJ + 0.035 * wS - 0.05 * aS + 0.06 * aH + Math.sin(t * 1.3) * 0.025;
    // head: chin down, eyes on you, off the centre line when he punches
    B.neck.rotation.y = -(rootYaw + yaw) * 0.85;
    B.neck.rotation.x = 0.08;                                              // chin tucked
    B.neck.position.x = -0.035 * aJ + 0.035 * aS;
    B.root.updateMatrixWorld(true);
    B.torso.getWorldQuaternion(_tq); B.root.getWorldQuaternion(_rq);
    // arms
    for (const s of [-1, 1]) {
      const R = B.arm[s];
      const sh = B.torso.localToWorld(V(s * 0.195, 0.415, 0));
      const gl = B.guard[s].clone();
      if (s === 1) gl.z += Math.sin(t * 3.1) * 0.02 * idle + 0.04 * f;           // pawing lead hand, feints
      if (win) gl.lerp(V(s * 0.24, 1.0, 0.06), win);
      const k = act[s];
      if (k) gl.add(s === 1 ? V(0.007, -0.025, -0.015).multiplyScalar(k.k) : V(-0.01, -0.018, -0.035).multiplyScalar(k.k));   // a small load: lead hand dips, rear hand draws back
      const G0 = B.torso.localToWorld(gl);
      // elbow aimed at a point beside the ribs, under the shoulder: elbows never come together in the middle
      let T = G0, pole = B.elbow[s].clone().sub(V(s * 0.195, 0.415, 0).add(gl).multiplyScalar(0.5)).normalize(), pa = 0, pType = null;   // elbows down by the ribs
      if (k && k.a > 0) {
        const { P, a } = k; pa = a; pType = P.type;
        const C = G0.clone().lerp(P.target, 0.5);
        if (P.type === 'hook') { C.add(V(s * 0.5, 0.02, -0.05).applyQuaternion(_rq)); pole.lerp(V(s, 0.35, -0.1), a); }
        else { pole.lerp(V(s * 0.45, -1, 0), a); }      // the forearm pronates: lands palm down
        const u = 1 - a;
        T = G0.clone().multiplyScalar(u * u).addScaledVector(C, 2 * u * a).addScaledVector(P.target, a * a);
      }
      pole.applyQuaternion(_tq);
      const r = ik(sh, T, 0.3, 0.33, pole);
      const fwd = V().subVectors(r.end, r.mid).normalize();
      setSeg(R.up, sh, r.mid); R.el.position.copy(r.mid);
      setSeg(R.lo, r.mid, r.end.clone().addScaledVector(fwd, -0.15));
      // wrist straight: the glove always lines up with the forearm; only the forearm's rotation changes
      // guard: knuckles up, palms facing his own face (a little inward); jab/straight land palm down, the hook palm in/down
      const palm = B.palmIn[s].clone().applyQuaternion(_tq).multiplyScalar(1 - pa);   // knuckles up, palms in, little-finger side to the opponent
      if (pType === 'hook') palm.add(V(-s, 0, 0).applyQuaternion(_tq).multiplyScalar(0.7 * pa)).add(V(0, -0.3 * pa, 0));
      else palm.add(V(0, -pa, 0));
      R.gl.position.copy(r.end); orientPalm(R.gl, fwd, palm);
    }
    // legs
    for (const s of [-1, 1]) {
      const L = B.leg[s];
      // rear heel slightly off the canvas, and up on the ball of the foot when the right hand goes (pivot)
      const heel = s === -1 ? 0.14 + 0.35 * aS : 0;
      L.foot.position.copy(B.footPos[s]); L.foot.position.y = 0.13 * Math.sin(heel);
      L.foot.rotation.set(heel, B.footYaw[s] + (s === -1 ? 0.5 * aS : 0), 0, 'YXZ');
      L.foot.updateMatrixWorld(true);
      const hip = B.pelvis.localToWorld(V(s * 0.095, -0.06, 0));
      const ank = L.foot.localToWorld(V(0, 0.085, -0.06));
      const fy = rootYaw + L.foot.rotation.y, r = ik(hip, ank, 0.45, 0.44, V(Math.sin(fy) * 0.7, 0, Math.cos(fy)));   // knee over the toes
      const tr = hip.clone().lerp(r.mid, 0.42), so = r.mid.clone().lerp(r.end, 0.58), bt = r.mid.clone().lerp(r.end, 0.64);
      setSeg(L.tr, hip, tr); setSeg(L.th, tr, r.mid); L.kn.position.copy(r.mid);
      setSeg(L.sh, r.mid, so); setSeg(L.sock, so, bt); setSeg(L.boot, bt, r.end);
    }
    if (S.ref) {
      const rr = S.ref, w = Math.sin(t * 0.9);
      rr.pose({ y: 0.92 + 0.01 * w, spine: 0.22, neck: -0.1, lHip: -0.25, rHip: 0.05, lKn: 0.35, rKn: 0.2, lSh: [-0.35, 0, -0.35], rSh: [-0.35, 0, 0.35], lEl: -0.6, rEl: -0.6 });
    }
    for (const fl of S.flashes) fl.visible = Math.random() < (S.ko ? 0.25 : 0.012);
  }

  function placeCam(dt) {
    const n = RX.now();
    // slip: knees bend, head moves off the centre line and tilts
    let k = 0, d = 0;
    if (S.slip) {
      const e = n - S.slip.t0; d = S.slip.d;
      k = e < 110 ? ease(e / 110) : e < 430 ? 1 : e < 700 ? 1 - smooth((e - 430) / 270) : 0;
      if (e >= 700) S.slip = null;
    }
    // a tight slip: the head moves just off the line of the punch (about a head's width), not a big lean
    const SX = 0.2;
    S.px = d * SX * k; S.py = -0.08 * k; S.roll = d * 0.07 * k;
    if (S.slip && n - S.slip.t0 < 110) { const u = ease((n - S.slip.t0) / 110); S.px = S.slip.from + (d * SX - S.slip.from) * u; }
    // your own rhythm: a light bounce on the balls of the feet with a little sway, calmer while slipping
    const ts = n / 1000, rk = S.ko ? 0 : 1 - 0.7 * k;
    const bx = 0.025 * Math.sin(ts * Math.PI * 1.5) * rk, by = (0.03 * Math.abs(Math.sin(ts * Math.PI * 1.5)) - 0.015) * rk;
    const h = (n - S.hitT) / 1000, hk = h < 0.7 ? Math.exp(-h * 6) : 0;
    let pos = V(S.px + bx + S.recoil.x * hk + (Math.random() - 0.5) * 0.03 * hk, EYE + S.py + by - 0.05 * hk, 0.06 + 0.2 * hk);
    // eyes on his eyes the whole time: whatever your head does, the view stays fixed on them (until a hit snaps it away)
    S.B.head.updateWorldMatrix(true, false);
    const eyes = S.B.head.localToWorld(V(0, 0.02, 0.1));
    let look = eyes.add(V(S.recoil.x * hk * 2, -0.26 + 0.25 * hk, 0));   // framed a little below the eyes so you see his gloves and body too
    let roll = S.roll + S.recoil.x * 1.5 * hk;
    if (S.ko) {
      const u = cl((n - S.ko) / 1100), e = smooth(u);
      pos = pos.lerp(V(0.35, 0.22, 0.35), e);
      look = look.lerp(V(0.1, 1.8, -1.2), e);
      roll += e * 0.9;
    }
    RX.setCam(pos.toArray(), look.toArray(), 58);
    RX.camera.rotateZ(-roll);
    // our guard: gloves up by the cheeks, jolted by a hit
    for (const s of [-1, 1]) {
      const g = S.my[s];
      // Inoue's guard from your own eyes: both fists just in front of the chin, close together, knuckles up,
      // palms in, little-finger side to the opponent; you see their tops at the bottom of your view
      const rear = s === 1;
      g.position.set((rear ? 0.1 : -0.105) - d * k * 0.02, (rear ? -0.21 : -0.2) - (RX.camera.aspect < 1 ? 0.09 : 0) - 0.05 * hk - (S.ko ? 0.3 : 0), (rear ? -0.24 : -0.33) + 0.05 * hk);
      const f = V(-s * 0.08, 1, -0.2).normalize();
      orientPalm(g, f, V(-s, 0, 0));                                          // palms in: thumbs toward you, little fingers toward him
      setSeg(S.myArm[s], g.position.clone().addScaledVector(f, -0.5), g.position.clone().addScaledVector(f, -0.15));
    }
  }

  function update(dt) { animate(dt); placeCam(dt); }

  function attract(dt, t) {
    animate(dt);
    if (!S.nextDemo || RX.now() > S.nextDemo) {
      const r = Math.random(), tg = V(RX.rnd(-0.15, 0.15), 1.55, -0.1);
      if (r < 0.5) launch(1, 'jab', 200, tg); else if (r < 0.8) launch(-1, 'straight', 220, tg); else launch(1, 'hook', 220, tg);
      if (Math.random() < 0.4) setTimeout(() => launch(-1, 'straight', 60, tg), 420);
      S.nextDemo = RX.now() + RX.rnd(900, 1700);
    }
    const a = Math.sin(t * 0.25) * 0.7;
    RX.setCam([Math.sin(a) * 2.2, 1.45, HOME_Z + Math.cos(a) * 2.2], [0, 1.3, HOME_Z], 50);
  }

  // ---------- the fight ----------
  const slipF = ev => { const d = RX.tapDir(ev); return d === 'L' || d === 'R'; };
  function slip(dir) { S.slip = { d: dir === 'R' ? 1 : -1, t0: RX.now(), from: S.px || 0 }; RX.noise(0.1, 0.12, 700, 'lowpass'); }
  async function waitUntil(t) { const w = t - RX.now(); if (w > 0) await RX.sleep(w); }
  function takeHit(P, crowd) {
    S.hits++; S.hitT = RX.now();
    S.recoil.set(P.side * -0.12, 0, 0);
    smack(); RX.sfx.thud();
    const fl = RX.$('flash'); fl.style.background = '#b00000'; RX.flash(0.55, 380); setTimeout(() => { fl.style.background = ''; }, 420);
    crowd && crowd.set(0.2); setTimeout(() => crowd && crowd.set(0.06), 900);
  }

  const DOWN_AT = 10;   // hits you can take before you go down
  async function run() {
    const crowd = RX.crowdLoop(0.06);
    S.hits = 0; S.ko = null; S.win = 0; S.punches = [];
    let n = 0, dodges = 0, round = 1, base = 1, fastest = null, lv = 0;   // lv: clean slips so far (speed only rises with them)
    const rts = [];
    const label = () => { RX.trialLabel(`ROUND ${round}`); RX.hud(`SLIPPED ${dodges}<br>HITS ${S.hits}/${DOWN_AT}`); };
    label(); RX.hint('SLIP TOWARD THE PUNCHING HAND');
    const NUM = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN'];
    RX.msg('ROUND 1'); RX.say('ROUND ONE'); await RX.sleep(900); bell(1); RX.msg('BOX!'); RX.say('BOX'); await RX.sleep(700); RX.msg('');
    while (S.hits < DOWN_AT) {
      n++;
      if (n > 1 && (n - 1) % 8 === 0) {
        round++; bell(1); RX.msg(`END OF ROUND ${round - 1}`); await RX.sleep(1600);
        label(); RX.msg(`ROUND ${round}`); RX.say('ROUND ' + (NUM[round] || '')); await RX.sleep(900); bell(1); RX.msg('BOX!'); RX.say('BOX'); await RX.sleep(600); RX.msg('');
      }
      // the 4th punch is always a one-two, and from the 7th on he sometimes throws it: jab, then the straight right as the jab comes back
      const hits0 = S.hits;
      const seq = n === 4 || (n > 6 && Math.random() < 0.3) ? ['jab', 'straight'] : [Math.random() < (n < 4 ? 0.65 : 0.5) ? 'jab' : 'straight'];
      for (let pi = 0; pi < seq.length; pi++) {
      const two = pi > 0, jab = seq[pi] === 'jab';
      const side = jab ? 1 : -1, type = seq[pi], want = jab ? 'R' : 'L';
      // a small, short tell; difficulty comes from the punch speed. Time to react from the first move:
      // jab 530 ms / straight 590 ms at the start, down to 260 / 300 ms
      const tell = two ? 80 : jab ? 110 : 120, strike = Math.round(Math.max(jab ? 220 : 250, base * (jab ? 490 : 540))), dur = tell + strike;
      const delay = two ? 30 : Math.max(350, RX.rnd(600, 1400) - Math.min(350, lv * 12));
      S.feint = null;   // no feints: he only moves when he punches
      let P = null;
      const r = await RX.reaction({ delay, timeout: dur - 70, filter: slipF, cue: () => { P = launch(side, type, tell, face(), strike); } });
      const dir = r.ev ? RX.tapDir(r.ev) : null;
      const aim = face();   // where your face was when he threw it
      if (dir) slip(dir);
      if (r.early) {
        S.punches = [];
        await RX.sleep(60);
        const cs = dir === 'R' ? 1 : -1;
        const C = launch(cs, cs === 1 ? 'hook' : 'straight', 70, face());
        await waitUntil(C.impact);
        takeHit(C, crowd);
        RX.msg('TOO EARLY', 'HE READ IT', '#ff4b4b');
      } else if (r.miss) {
        await waitUntil(P.impact);
        takeHit(P, crowd);
        RX.msg('HIT', jab ? 'JAB' : 'STRAIGHT RIGHT', '#ff4b4b');
      } else if (dir === want) {
        P.track = false; P.target.set(aim.x, aim.y, 0.25);   // it carries on along its line, past your ear
        dodges++; rts.push(r.rt); fastest = fastest == null ? dur : Math.min(fastest, dur);
        await waitUntil(P.impact - 20);
        RX.noise(0.12, 0.35, 1800, 'bandpass');
        RX.msg(seq.length > 1 ? (two ? 'SLIP! SLIP!' : 'SLIP!') : 'SLIP!', (r.rt / 1000).toFixed(3) + 's');
        if (!two && seq.length > 1) continue;
        crowd && crowd.set(0.11); setTimeout(() => crowd && crowd.set(0.06), 600);
      } else {
        P.track = false; P.target.set(aim.x, aim.y, 0.25);
        await waitUntil(P.impact + 40);
        const cs = -side;   // the other hand finds you
        const C = launch(cs, cs === 1 ? 'hook' : 'straight', 40, face());
        await waitUntil(C.impact);
        takeHit(C, crowd);
        RX.msg('WRONG WAY', jab ? 'INTO THE RIGHT HAND' : 'INTO THE LEFT HOOK', '#ff4b4b');
      }
      break;   // a hit ends the combination
      }
      if (S.hits === hits0) { base *= 0.97; lv++; }   // faster only after a clean slip
      label();
      await RX.sleep(S.hits >= DOWN_AT ? 250 : 650);
      if (S.hits < DOWN_AT) RX.msg('');
    }
    // knockdown: you go down, he walks away to the neutral corner
    S.ko = RX.now(); RX.hint(''); RX.msg('DOWN!', '', '#ff4b4b'); RX.say('DOWN'); crowd && crowd.set(0.26);
    await RX.sleep(900); S.winT = RX.now();
    for (let i = 0; i < 30 && true; i++) { S.win = Math.min(1, S.win + 0.05); await RX.sleep(30); }
    bell(4); RX.msg('K.O.', `ROUND ${round}`, '#ff4b4b');
    await RX.sleep(2600);
    RX.stopLoops(); RX.hud('');
    const avg = rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : 0;
    return {
      big: `${dodges}`, label: 'PUNCHES SLIPPED', points: RX.pts(dodges, 60, 4),
      lines: [`AVG SLIP ${avg ? (avg / 1000).toFixed(3) + 's' : '---'}   FASTEST ${fastest ? fastest + ' MS' : '---'}`, `K.O. IN ROUND ${round}`],
    };
  }
  return {
    id: 'box', title: 'SLIP!', color: '#c8102e', build, update, attract, run,
    how: 'Jab: slip right. Straight: slip left.',
    keys: 'LEFT / RIGHT  OR TAP SIDES',
  };
})());
