'use strict';
// ---- refleXion Games 9-10: BALL DROP, SHIRAHADORI ----
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// a square rod from a to b (re-aimed with rodTo)
function rodTo(m, a, b) { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.z = Math.max(0.001, d.length()); m.lookAt(b); }
function rod(w, c, p = RX.scene) { const m = RX.box(w, w, 1, c, 0, 0, 0, p); return m; }
// result for a "catch it" game: average time of the catches, and how many were caught
function catchSummary(res, n, best, worst) {
  const ok = res.filter(r => r.ok), avg = ok.length ? ok.reduce((a, b) => a + b.rt, 0) / ok.length : null;
  return {
    big: avg == null ? '---' : (avg / 1000).toFixed(3) + 's', label: `AVERAGE  CAUGHT ${ok.length}/${n}`,
    points: Math.round(ok.length * 600 / n + (avg ? RX.pts(avg, best, worst) * 0.4 : 0)),   // all caught is worth the same with 3 tries or 5
    lines: [res.map((r, i) => `#${i + 1} ${r.ok ? (r.rt / 1000).toFixed(3) + 's' : r.text}`).join('  ')],
  };
}

// =====================================================================
// 9. BALL DROP (the F1 drivers' drill: the trainer lets go of one of two balls; catch it before it lands)
// =====================================================================
RX.games.push((() => {
  const { box, sph, group } = RX;
  let S = {};
  const G = 9.81, BALL_R = 0.036, HOVER = 0.1;
  const TR_SCALE = 0.92, TR_HAND = 0.75;            // the woman model at 1.65 m; her hands at life size (~17 cm)
  const VH = 14;                                  // how fast your hand chases the ball down (m/s) once you move
  const LOWER = [0, 0.03, 0.06, 0.09, 0.12];      // the trainer holds the balls a little lower each round (less time)
  // The drill (tennis / F1 warm-up): the trainer holds a ball in each hand, arms out, palms down. Your hands hover
  // just above theirs. They let one go; you chase it down and grab it before it hits the floor.
  function build() {
    RX.newScene({ skyTop: 0x9aa3ad, skyHz: 0xc7ccd2, fog: false, hemiSky: 0xffffff, hemiGround: 0x8a6a48, hemi: 0.85, sun: 0.6, sunPos: [2, 8, 6] });
    box(9, 0.05, 9, 0xc89a5e, 0, -0.025, 0);                                   // sprung wooden floor
    for (let i = 0; i < 18; i++) box(0.012, 0.052, 9, 0xb4874e, -4.4 + i * 0.5, -0.024, 0);
    box(9, 4, 0.1, 0xd9dde2, 0, 2, -3.2);                                       // walls
    box(0.1, 4, 9, 0xcfd4da, -4.5, 2, 0); box(0.1, 4, 9, 0xcfd4da, 4.5, 2, 0);
    box(9, 0.4, 0.11, 0x1b6f6a, 0, 0.2, -3.15);                                  // kick board
    // people: Quaternius's CC0 low-poly "Man" (1.85k triangles, flat colours), scaled to 1.77 m
    // the trainer: Quaternius's CC0 "Animated Woman"; hair, top and shorts in different colours every time you play
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const hair = pick([0x1a1310, 0x3b2416, 0x6a4022, 0x9a5a2c, 0xc8a050, 0xe0c27a, 0x7a2e1c]);
    S.tr = RX.man('woman', { Hair_Blond: hair, Hair_Brown: hair, White: pick([0xf2f2f2, 0x1b6f6a, 0xd9483b, 0x2f5fa8, 0xf0c63c, 0x7a4fa0, 0xe88aa8, 0x2b2b2b]),
      Orange: pick([0x23262e, 0x3a4a6a, 0x6b4a2e, 0x2f5a3a, 0x8a1f2a, 0xc9c2b0]) });
    RX.scene.add(S.tr.root); S.tr.root.scale.setScalar(TR_SCALE); S.tr.root.position.set(0, 0, -0.29);   // she holds the balls out at arm's length
    // you: the same man facing him, your eyes at the camera (head hidden); you only see your arms and hands
    S.me = RX.man('woman', { White: 0x2d4f78, Orange: 0x23262e }, { sleeve: { bones: /^(Shoulder|UpperArm|LowerArm)\./, color: 0x2d4f78, hide: /^(Shoulder|UpperArm|Torso|Chest|Neck)\./ }, inflate: 0.01 }); RX.scene.add(S.me.root);   // a long-sleeved training top
    // your arms use the same rig as hers (a real hand: four fingers of three joints and a thumb), sized to a 1.77 m
    // man: upper arm ~29 cm, forearm ~26 cm, hand ~19 cm wrist to fingertip
    for (const sd of ['L', 'R']) { S.me.bone['LowerArm.' + sd].position.multiplyScalar(1.33); S.me.bone['Wrist.' + sd].position.multiplyScalar(1.1); }
    for (const sd of ['L', 'R']) S.tr.bone['Wrist.' + sd].scale.setScalar(TR_HAND);
    for (const sd of ['L', 'R']) S.me.bone['Wrist.' + sd].scale.setScalar(0.78);
    S.me.root.scale.setScalar(0.983); S.me.root.rotation.y = Math.PI; S.me.root.position.set(0, -0.05, 0.787);   // knees a little bent, eyes just above the hands
    S.me.bone.Neck.scale.setScalar(0.001);
    // only your arms are drawn: looking down after the ball you'd otherwise see the inside of your own chest
    for (const k of Object.keys(S.me.mats)) if (k !== 'Skin' && k !== 'Sleeve') S.me.mats[k].visible = false;
    S.balls = [sph(BALL_R, 0xd7e83a, 0, 1.3, 0, RX.scene, 10), sph(BALL_R, 0xd7e83a, 0, 1.3, 0, RX.scene, 10)];
    S.my = [-1, 1].map(s => ({ s, c: 0, side: s < 0 ? 'L' : 'R' }));   // your left hand on the left of the screen
    S.t = 0; reset(0);
  }
  function reset(k = 0) {
    S.k = k; S.go = null; S.flick = 0;
    S.balls.forEach(b => { b.userData = { held: true, caught: false }; });
    if (S.my) S.my.forEach(h => { h.holds = null; });
  }
  function handPos(side) { return S.hold[side < 0 ? 0 : 1]; }   // where the trainer's hand holds the ball (-1 left, +1 right)
  // where a hand that starts moving rt ms after the drop meets the ball (falls from y0); null if the ball lands first
  function meet(y0, yHand, rt) {
    const r = rt / 1000, A = 0.5 * G, B = -VH, C = yHand + VH * r - y0;     // yHand - VH (t - r) = y0 - 0.5 G t^2
    const disc = B * B - 4 * A * C; if (disc < 0) return null;
    const t = (-B - Math.sqrt(disc)) / (2 * A); if (t < r) return null;
    const y = y0 - A * t * t; return y > BALL_R + 0.03 ? { t, y } : null;
  }
  function update(dt) {
    S.t += dt; const n = RX.now();
    const a = -1.22 + LOWER[S.k];
    // his hands held out in front at chest height, palm down, each pinching a ball from above; lower each round;
    // the dropping hand springs open
    S.tr.root.updateMatrixWorld(true); S.me.root.updateMatrixWorld(true);
    S.hold = [-1, 1].map(s => {
      const open = S.flick && S.flick.side === s ? Math.min(1, (n - S.flick.t) / 60) : 0;
      const side = s < 0 ? 'R' : 'L', w = V3(s * (0.22 + 0.04 * open), 1.36 - LOWER[S.k] * 0.6 + 0.02 * open, 0.1 - 0.05 * open);   // letting go, the hand opens and draws back out of the way   // shoulder height
      S.tr.reach(side, w, V3(s * 0.7, -1, -0.3));
      // palm down, the wrist straight in line with the forearm; the ball is squeezed across its middle between
      // the thumb tip on one side and the little finger on the other (the other fingers over its top), so it
      // can't slip out. Dropping it, the hand opens.
      S.tr.hand(side, V3(0, -1, 0), 1.25 - 0.8 * open, 1.0 - 0.7 * open);
      const t = S.tr.tips(side);
      return t.thumb.clone().lerp(t.pinky, 0.5);
    });
    S.balls.forEach((b, i) => {
      const side = i ? 1 : -1, u = b.userData;
      if (u.held) { b.position.copy(handPos(side)); return; }
      if (u.caught) return;
      // free fall from the moment of release, then bounces that lose 40% of their speed each time
      let t = (n - u.t0) / 1000, h = u.y0 - BALL_R, v = Math.sqrt(2 * G * Math.max(0, h)), tf = v / G, y = 0;
      if (t < tf) y = h - 0.5 * G * t * t;
      else { t -= tf; if (!u.bounced) { u.bounced = true; RX.sfx.thud(); } while (v > 0.4 && t > 2 * (v *= 0.6) / G) t -= 2 * v / G; y = v > 0.4 ? Math.max(0, v * t - 0.5 * G * t * t) : 0; }
      b.position.y = BALL_R + y;
    });
    // you bend down after the ball (knees and hips), so a low catch is still within arm's reach, and your eyes
    // follow the ball down: the view tilts and drops with it, the catch always in sight
    let low = 1.3, track = null;
    const go0 = S.go;
    if (go0 && n > go0.at) { const hb = S.my.find(h => h.s === go0.side), hy = Math.max(go0.stopY, (hb.home ? hb.home.y : 1.4) - VH * (n - go0.at) / 1000); low = Math.min(low, hy); }
    // a dropped ball that has hit the floor counts as lying there: the eyes and the squat stay on the spot where it
    // landed and don't bob up and down with its bounces
    let trackY = 0;
    S.balls.forEach(b => { const u = b.userData; if (u.held || u.caught) return; const y = u.bounced ? BALL_R : b.position.y;
      if (u.bounced || y > BALL_R + 0.01) { low = Math.min(low, y); if (!track) { track = b; trackY = y; } } });
    S.balls.forEach(b => { if (b.userData.caught) { low = Math.min(low, b.position.y); track = b; trackY = b.position.y; } });
    const dipT = Math.min(0.55, Math.max(0, 1.15 - low) * 0.9);   // a squat as deep as the catch is low
    S.dip = (S.dip || 0) + (dipT - (S.dip || 0)) * Math.min(1, dt * 14);
    S.me.root.position.set(0, -0.05 - S.dip, 0.787 - S.dip * 0.25); S.me.root.updateMatrixWorld(true);
    // gaze: from the usual point (between her hands) onto the ball itself, the further it has fallen the more,
    // and the eyes focus in on it (narrower view), so a low catch still fills the screen
    const by = track ? Math.max(0.3, trackY) : 1.2, w = track ? Math.min(1, Math.max(0, (1.25 - by) / 0.35)) : 0;
    const tgt = { x: track ? track.position.x * 0.8 * w : 0, y: 1.12 + (by - 1.12) * w, z: -0.3 + ((track ? track.position.z : 0) + 0.3) * w, f: 70 - 22 * w };
    S.look = S.look || { ...tgt }; const kk = Math.min(1, dt * 12);
    for (const k of ['x', 'y', 'z', 'f']) S.look[k] += (tgt[k] - S.look[k]) * kk;
    // your hands: hover over the trainer's until you move; the moving one dives straight down after its ball
    S.my.forEach(h => {
      const ball = S.balls[h.s < 0 ? 0 : 1], u = ball.userData;
      // waiting just outside and in front of the ball, so you can see it; the dive closes in on it
      const OFF = V3(0, HOVER, 0.04);   // waiting just above her hand (a little to your side of it), palm down
      const home = u.held ? ball.position.clone().add(OFF) : (h.home || ball.position.clone().add(OFF));
      if (u.held) h.home = home.clone();
      let hp = home.clone();
      const go = S.go;
      if (go && go.side === h.s && n > go.at) {
        const y = home.y - VH * (n - go.at) / 1000;
        hp.y = Math.max(go.stopY, y);
        const k = Math.min(1, (home.y - hp.y) / 0.12); hp.x -= OFF.x * k; hp.z -= (OFF.z - 0.02) * k;
        if (go.ball && hp.y <= go.stopY + 1e-6) { go.ball.userData.caught = true; h.holds = go.ball; if (!go.got) { go.got = true; RX.sfx.hit(); } }
      }
      // the hand closes round the ball as it gets there; open and relaxed while it hovers
      const closing = go && go.side === h.s && n > go.at ? Math.min(1, (home.y - hp.y) / Math.max(0.05, home.y - go.stopY)) : 0;
      h.c += (closing - h.c) * 0.35;
      // going for it, the hand turns palm up on the way down (the forearm rolls the thumb outward) and scoops the
      // ball from underneath; the fingers only close round it at the end
      const turn = Math.min(1, h.c * 1.8), sm = turn * turn * (3 - 2 * turn), c = Math.max(0, h.c * 2 - 1);
      const f = V3(0, -0.2, -1).normalize(), th = Math.PI * sm;
      const n0 = V3(0, -1, 0), nn = n0.clone().applyAxisAngle(f, (h.s < 0 ? 1 : -1) * th);   // palm normal: down -> up through the thumb side
      const pc = hp.clone().add(V3(0, 0.012 - sm * (0.03 + BALL_R) * 2, 0));                     // palm centre: over the ball, then under it
      const wrist = pc.clone().addScaledVector(f, -0.065).addScaledVector(nn, -0.012);
      S.me.reach(h.side, wrist, V3(h.s * 0.9, -0.25 - 0.75 * sm, 0.3));   // waiting, the elbows out to the side so the forearms run level
      const palm = S.me.hand(h.side, nn, 0.5 + 0.7 * c, 0.3 + 0.3 * c, 1 - sm);   // waiting: fingers forward, wrist nearly straight
      // caught: the ball is held in the fingers (between the curled fingertips and the thumb), not stuck on the palm
      if (h.holds) { const t = S.me.tips(h.side); h.holds.position.copy(t.fingers.lerp(t.thumb, 0.5).lerp(palm, 0.35).addScaledVector(nn, BALL_R * 0.5)); }
    });
    RX.setCam([0, 1.57 - S.dip, 0.64 - S.dip * 0.25], [S.look.x, S.look.y, S.look.z], S.look.f);
  }
  const isSide = ev => (ev.type === 'dir' && (ev.dir === 'L' || ev.dir === 'R')) || ev.type === 'tap';
  const sideOf = ev => ev.type === 'dir' ? (ev.dir === 'L' ? -1 : 1) : (ev.nx < 0 ? -1 : 1);
  async function run() {
    const res = [], N = 5; let lv = 0;   // the balls only go lower after a catch
    for (let k = 0; k < N; k++) {
      reset(lv);
      RX.trialLabel(`DROP ${k + 1}/${N}`); RX.msg(''); RX.hint('GRAB THE BALL THAT DROPS');
      await RX.sleep(1200);
      const side = Math.random() < 0.5 ? -1 : 1, ball = S.balls[side < 0 ? 0 : 1];
      const r = await RX.reaction({
        delay: RX.rnd(1000, 3500), timeout: 700, filter: isSide,
        cue: () => { const u = ball.userData; u.held = false; u.t0 = RX.now(); u.y0 = ball.position.y; S.flick = { side, t: RX.now() }; },
      });
      if (r.early) {
        const s = sideOf(r.ev);
        S.go = { side: s, at: RX.now(), stopY: 0.9 };
        RX.sfx.bad(); RX.msg('TOO SOON', '', '#ff4b4b'); res.push({ text: 'FOUL' });
        await RX.sleep(1700); continue;
      }
      if (r.miss) { RX.sfx.bad(); RX.msg('MISS', '', '#ff4b4b'); res.push({ text: 'MISS' }); await RX.sleep(1700); continue; }
      const s = sideOf(r.ev), y0 = ball.userData.y0, homeY = y0 + HOVER;   // where your waiting hand is (see OFF)
      if (s !== side) {
        S.go = { side: s, at: r.cueT + r.rt, stopY: 0.75 };
        RX.sfx.bad(); RX.msg('WRONG HAND', `${(r.rt / 1000).toFixed(3)}s`, '#ff4b4b'); res.push({ text: 'WRONG' });
      } else {
        const m = meet(y0, homeY, r.rt);
        if (!m) {
          S.go = { side: s, at: r.cueT + r.rt, stopY: 0.12 };
          RX.sfx.bad(); RX.msg('TOO LATE', `${(r.rt / 1000).toFixed(3)}s`, '#ff4b4b'); res.push({ text: 'LATE' });
        } else {
          S.go = { side: s, at: r.cueT + r.rt, stopY: m.y + 0.05, ball };
          RX.msg((r.rt / 1000).toFixed(3) + 's', `CAUGHT ${Math.round((y0 - m.y) * 100)} CM DOWN`); res.push({ rt: r.rt, ok: true }); lv++;
        }
      }
      await RX.sleep(1900);
    }
    return catchSummary(res, N, 170, 340);
  }
  return {
    id: 'balls', title: 'BALL DROP', color: '#d7e83a', build, update, run,
    how: 'Grab the ball that drops.',
    keys: 'LEFT / RIGHT  OR TAP THAT SIDE',
  };
})());

// =====================================================================
// 10. SHIRAHADORI (catch the downward cut between your palms)
// =====================================================================
RX.games.push((() => {
  const { box, cyl, group } = RX;
  let S = {};
  // Kendo: he waits in chudan (right foot forward, left fist a fist in front of the navel, tip at your face, swaying a
  // little as he presses), then furikaburi (both arms up, left fist above the forehead, tip back) and a men cut with a
  // fumikomi stamp of the right foot. You react to the raise.
  const DEAD = [540, 500, 460, 425, 390];        // ms from the start of the raise until the blade reaches your hands
  const CLAP = 90;                                // your hands take this long to come up
  const RAISE = 0.42;                             // share of the motion spent raising the sword
  const EYE = V3(0, 0.85, 1.29), GRAB = V3(0, 1.12, 0.98);
  const GRIP = 0.21;                              // left fist (end of the handle) to the grip point behind the tsuba
  const deg = d => d * Math.PI / 180;
  // left fist position (attacker space, root at z = 0) and blade angle above horizontal (+ = tip up, > 90 = tip back)
  const KF = { chudan: { L: V3(0, 1.02, 0.22), a: deg(-17) }, up: { L: V3(0, 2.0, 0.16), a: deg(118) }, men: { L: V3(0, 1.46, 0.36), a: deg(-28) } };
  const STEP = 0.3;                               // fumikomi: the stamp carries him this far forward
  function build() {
    RX.newScene({ skyTop: 0x6b5a44, skyHz: 0xa08868, fog: false, hemiSky: 0xfff1dc, hemiGround: 0x6b4a2a, hemi: 0.8, sun: 0.6, sunPos: [-3, 6, 5] });
    box(8, 0.05, 8, 0xc9a36a, 0, -0.025, 0);                                  // wooden dojo floor
    for (let i = 0; i < 16; i++) box(0.01, 0.052, 8, 0xb58f58, -3.75 + i * 0.5, -0.024, 0);
    box(8, 3.6, 0.1, 0xefe8da, 0, 1.8, -3.2);                                   // plaster walls, dark beams
    for (let i = 0; i < 5; i++) box(0.16, 3.6, 0.14, 0x4a2f1c, -3.6 + i * 1.8, 1.8, -3.12);
    box(8, 0.16, 0.14, 0x4a2f1c, 0, 2.6, -3.12); box(8, 0.3, 0.14, 0x4a2f1c, 0, 0.15, -3.12);
    box(0.1, 3.6, 8, 0xe8e0d0, -4, 1.8, 0); box(0.1, 3.6, 8, 0xe8e0d0, 4, 1.8, 0);
    box(8, 0.08, 8, 0x8a6a48, 0, 3.6, 0); for (let i = 0; i < 6; i++) box(8, 0.16, 0.16, 0x4a2f1c, 0, 3.5, -3 + i * 1.2);   // ceiling and beams
    box(0.7, 1.4, 0.02, 0xf6f1e4, 0, 1.6, -3.1); box(0.76, 0.05, 0.04, 0x3a2414, 0, 2.33, -3.09); box(0.76, 0.05, 0.04, 0x3a2414, 0, 0.88, -3.09);   // hanging scroll
    for (let i = 0; i < 5; i++) box(0.08 + (i % 2) * 0.06, 0.05, 0.02, 0x1d1d1d, 0, 2.05 - i * 0.22, -3.08);
    RX.sign(['DOJO'], 0.9, 0.3, { bg: '#4a2f1c', fg: '#f6e33a', w: 192, h: 64 }).position.set(-2.7, 2.95, -3.1);
    // the swordsman: white keikogi, dark hakama; arms drawn as rods to the grip
    S.op = RX.person({ shirt: 0xeeeae0, shorts: 0x1c2340, legs: 0x1c2340, skin: 0xc8946a, hair: 0x15100c, shoes: 0xd9cdb5, arms: 0xeeeae0 });
    box(0.07, 0.07, 0.09, 0x15100c, 0, 0.3, -0.12, S.op.J.neck);                // topknot
    S.op.J.lSh.visible = false; S.op.J.rSh.visible = false;
    S.arms = [rod(0.1, 0xeeeae0), rod(0.09, 0xeeeae0), rod(0.1, 0xeeeae0), rod(0.09, 0xeeeae0)];
    S.fists = [RX.box(0.08, 0.08, 0.08, 0xc8946a), RX.box(0.08, 0.08, 0.08, 0xc8946a)];
    // katana: +z is the blade direction from the grip
    S.sw = group(0, 0, 0);
    box(0.034, 0.03, 0.27, 0x1a1a1f, 0, 0, -0.11, S.sw);                        // tsuka (handle)
    for (let i = 0; i < 6; i++) box(0.037, 0.033, 0.012, 0xd8d0b8, 0, 0, -0.22 + i * 0.042, S.sw);
    box(0.075, 0.075, 0.012, 0x6b5a2a, 0, 0, 0.03, S.sw);                       // tsuba
    box(0.012, 0.03, 0.02, 0xc9a640, 0, 0, 0.045, S.sw);                        // habaki
    const steel = new THREE.MeshPhongMaterial({ color: 0xe8eef5, emissive: 0x4a5560, specular: 0xffffff, shininess: 90, flatShading: true });
    S.blade = box(0.016, 0.034, 0.66, steel, 0, 0, 0.385, S.sw);
    const tip = RX.taper(0.016, 0.034, 0.016, 0.006, 0.07, steel, 0, -0.017, 0.75, S.sw); tip.rotation.y = Math.PI;
    // your hands: sleeves come up from below the view, palms close on the blade
    S.my = [-1, 1].map(s => {
      const g = group(0, 0, 0);
      box(0.022, 0.1, 0.085, 0xe0ac80, 0, 0.03, 0, g);       // flat palm and fingers, standing up
      box(0.024, 0.04, 0.03, 0xe0ac80, s * 0.0, -0.025, 0.045, g); // thumb side
      return g;
    });
    S.sleeves = [rod(0.042, 0xd8a276), rod(0.042, 0xd8a276)];   // forearms
    S.t = 0; reset();
  }
  function reset() { S.cut = null; S.stop = null; S.clap = null; S.hit = 0; S.stamped = false; }
  const sstep = x => x * x * (3 - 2 * x);
  // the sword at time fraction t of the cut (0 = chudan, RAISE = top of furikaburi, 1 = at your head); sway = tip side offset
  function swordAt(t, sway = 0) {
    let L, a, step = 0;
    if (t <= RAISE) { const e = sstep(Math.max(0, t) / RAISE); L = KF.chudan.L.clone().lerp(KF.up.L, e); a = KF.chudan.a + (KF.up.a - KF.chudan.a) * e; }
    else { const e = Math.pow((t - RAISE) / (1 - RAISE), 1.5); L = KF.up.L.clone().lerp(KF.men.L, e); L.z += Math.sin(e * Math.PI) * 0.12; a = KF.up.a + (KF.men.a - KF.up.a) * e; step = e; }
    const d = V3(sway, Math.sin(a), Math.cos(a)).normalize();
    const root = V3(0, 0, -0.32 + STEP * sstep(step));
    return { h: L.add(root).addScaledVector(d, GRIP), d, step };
  }
  // time fraction at which the blade passes the place your palms wait (just above your forehead)
  let UG = null;
  function grabU() {
    if (UG != null) return UG;
    let best = 1e9;
    for (let i = 0; i <= 600; i++) {
      const u = RAISE + (1 - RAISE) * i / 600, { h, d } = swordAt(u), s = Math.max(0.15, Math.min(0.75, GRAB.clone().sub(h).dot(d)));
      const dist = h.clone().addScaledVector(d, s).distanceTo(GRAB);
      if (dist < best) { best = dist; UG = u; }
    }
    return UG;
  }
  function update(dt) {
    S.t += dt; const n = RX.now();
    let t = 0;
    if (S.cut) { t = Math.min(1, (n - S.cut.t) / S.cut.T); if (S.stop != null) t = Math.min(t, S.stop); }
    // seme: the tip drifts slowly side to side while he waits; it straightens as he raises
    const sw = (0.09 * Math.sin(S.t * 1.7) + 0.04 * Math.sin(S.t * 3.1 + 1)) * (1 - Math.min(1, t / RAISE));
    const { h, d, step } = swordAt(t, sw);
    S.op.root.position.z = -0.32 + STEP * sstep(step);
    // stance: his right leg (rig "l", on your left) forward, left leg back with the heel up; knees soft.
    // fumikomi: the right knee lifts as the sword comes over, then stamps down as it lands
    const lift = Math.sin(Math.min(1, step / 0.85) * Math.PI);
    S.op.pose({
      y: 0.92 - 0.03 * step, spine: [0.04 + 0.06 * step, 0, 0], neck: [-0.06, 0, 0],
      lHip: [-0.13 - 0.45 * lift, 0, 0], lKn: [0.08 + 0.6 * lift, 0, 0],
      rHip: [0.17 + 0.12 * step, 0, 0], rKn: [0.12 - 0.04 * step, 0, 0],
    });
    S.op.root.updateMatrixWorld(true);
    S.sw.position.copy(h); S.sw.lookAt(h.clone().add(d));
    S.sw.updateMatrixWorld(true);
    // arms: right hand just behind the tsuba, left hand at the end of the handle; elbows in and soft in chudan,
    // out and up when the sword is over the head
    const up = t <= RAISE ? sstep(t / RAISE) : 1 - Math.pow((t - RAISE) / (1 - RAISE), 1.5);
    [[S.op.J.lSh, -1, -0.03, 0], [S.op.J.rSh, 1, -GRIP, 2]].forEach(([sh, s, gz, i]) => {
      const a = sh.getWorldPosition(V3(0, 0, 0)), f = S.sw.localToWorld(V3(0, 0, gz));
      const e = a.clone().lerp(f, 0.5).add(V3(s * (0.06 + 0.14 * up), -0.07 + 0.1 * up, 0));
      rodTo(S.arms[i], a, e); rodTo(S.arms[i + 1], e, f); S.fists[i ? 1 : 0].position.copy(f);
    });
    // your hands
    const c = S.clap;
    S.my.forEach((g, i) => {
      const s = i ? 1 : -1;
      if (!c) { g.visible = false; S.sleeves[i].visible = false; return; }
      g.visible = true; S.sleeves[i].visible = true;
      const tt = Math.min(1, (n - c.t) / CLAP), e = 1 - (1 - tt) * (1 - tt), cl = Math.min(1, Math.max(0, (n - c.closeAt) / 45));
      const to = c.at.clone().add(V3(s * (0.019 + (1 - cl) * (0.09 + (c.wide || 0))), 0, 0));
      g.position.copy(V3(s * 0.3, 0.45, 1.2)).lerp(to, e);
      g.lookAt(g.position.clone().add(c.dir));
      const w = g.position.clone().add(V3(0, -0.03, 0.02)); rodTo(S.sleeves[i], w.clone().add(V3(s * 0.04, -0.13, 0.07)), w);
    });
    const hit = S.hit ? Math.max(0, 1 - (n - S.hit) / 500) : 0;
    RX.setCam([EYE.x + Math.sin(n * 0.09) * 0.05 * hit, EYE.y - 0.14 * hit, EYE.z + 0.05 * hit], [0, 1.2 - 0.45 * hit, 0], 70);   // struck: your head snaps down
  }
  // where along the blade your palms meet it, at cut progress u
  function grabPoint(u) {
    const { h, d } = swordAt(u);
    let s = GRAB.clone().sub(h).dot(d); s = Math.max(0.15, Math.min(0.7, s));
    return { at: h.clone().addScaledVector(d, s), dir: d };
  }
  async function run() {
    const res = [], N = 3; let lv = 0;   // he only cuts faster after you catch one
    for (let k = 0; k < N; k++) {
      reset();
      RX.trialLabel(`CUT ${k + 1}/${N}`); RX.msg(''); RX.hint('CLAP WHEN HE RAISES THE SWORD');
      await RX.sleep(1300);
      const early = null;
      const ug = grabU(), D = DEAD[lv], T = D / ug;                 // the blade reaches your hands D ms after the raise starts
      const r = early ? { early: true } : await RX.reaction({
        delay: RX.rnd(1200, 3500), timeout: T, cue: () => { S.cut = { t: RX.now(), T }; setTimeout(() => RX.noise(0.2, 0.35, 1600, 'bandpass'), T * RAISE); },
      });
      if (r.early) {
        // clapped at nothing: he cuts straight away
        const g = grabPoint(ug), n0 = RX.now(); S.clap = { t: n0, at: GRAB.clone(), dir: g.dir, closeAt: n0 + CLAP }; RX.noise(0.05, 0.6, 2400, 'highpass');
        await RX.sleep(300); S.clap = null;   // hands drop back down, then he cuts
        await RX.sleep(50); S.cut = { t: RX.now(), T: 520 }; RX.noise(0.2, 0.35, 1600, 'bandpass');
        await RX.sleep(520); S.hit = RX.now(); RX.sfx.thud(); RX.flash(0.7, 2000, '#c40000');
        RX.msg('TOO SOON', '', '#ff4b4b'); res.push({ text: 'FOUL' }); await RX.sleep(1800); continue;
      }
      const g = grabPoint(ug), arrive = S.cut.t + D;
      if (!r.miss && r.rt + CLAP <= D) {
        // hands are up and open in time: the blade comes down into them and they snap shut
        S.clap = { t: RX.now(), at: g.at, dir: g.dir, closeAt: arrive };
        const wait = arrive - RX.now(); if (wait > 0) await RX.sleep(wait);
        S.stop = ug; RX.noise(0.06, 0.9, 2600, 'highpass'); RX.sfx.hit();
        RX.msg((r.rt / 1000).toFixed(3) + 's', 'CAUGHT'); res.push({ rt: r.rt, ok: true }); lv++;
      } else {
        // too late: your hands come up still open, the blade drops between them onto your head, and only then
        // do they slap shut, on nothing
        if (!r.miss) S.clap = { t: RX.now(), at: g.at.clone().add(V3(0, -0.04, 0.05)), dir: g.dir, closeAt: Infinity, wide: 0.07 };
        const left = S.cut.t + T - RX.now(); if (left > 0) await RX.sleep(left);
        S.hit = RX.now(); RX.noise(0.09, 0.9, 900, 'lowpass'); RX.sfx.thud(); RX.flash(0.7, 2000, '#c40000');
        if (S.clap) S.clap.closeAt = RX.now() + 140;
        RX.msg('STRUCK', r.miss ? '' : `${(r.rt / 1000).toFixed(3)}s`, '#ff4b4b'); res.push({ text: r.miss ? 'MISS' : 'LATE' });
      }
      await RX.sleep(2000);
    }
    return catchSummary(res, N, 170, 330);
  }
  return {
    id: 'blade', title: 'SHIRAHADORI', color: '#dfe5ec', build, update, run,
    how: 'Clap the blade as it comes down.',
    keys: 'SPACE / TAP',
  };
})());
