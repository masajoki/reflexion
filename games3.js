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
    points: Math.round(ok.length * 120 + (avg ? RX.pts(avg, best, worst) * 0.4 : 0)),
    lines: [res.map((r, i) => `#${i + 1} ${r.ok ? (r.rt / 1000).toFixed(3) + 's' : r.text}`).join('  ')],
  };
}

// =====================================================================
// 9. BALL DROP (the F1 drivers' drill: the trainer lets go of one of two balls; catch it before it lands)
// =====================================================================
RX.games.push((() => {
  const { box, sph, group } = RX;
  let S = {};
  const G = 9.81, HAND_MS = 110, BALL_R = 0.036;
  const LOWER = [0, 0.08, 0.16, 0.24, 0.3];      // the trainer holds the balls lower each round (less time)
  function build() {
    RX.newScene({ skyTop: 0x9aa3ad, skyHz: 0xc7ccd2, fog: false, hemiSky: 0xffffff, hemiGround: 0x8a6a48, hemi: 0.85, sun: 0.6, sunPos: [2, 8, 6] });
    box(9, 0.05, 9, 0xc89a5e, 0, -0.025, 0);                                   // sprung wooden floor
    for (let i = 0; i < 18; i++) box(0.012, 0.052, 9, 0xb4874e, -4.4 + i * 0.5, -0.024, 0);
    box(9, 4, 0.1, 0xd9dde2, 0, 2, -3.2);                                       // walls
    box(0.1, 4, 9, 0xcfd4da, -4.5, 2, 0); box(0.1, 4, 9, 0xcfd4da, 4.5, 2, 0);
    box(9, 0.4, 0.11, 0x1b6f6a, 0, 0.2, -3.15);                                  // kick board
    RX.sign(['refleXion LAB'], 2.2, 0.36, { bg: '#1b6f6a', fg: '#ffffff', w: 384, h: 64 }).position.set(1.9, 2.3, -3.14);
    for (let i = 0; i < 4; i++) {                                                // wall bars
      const x = -3.6 + i * 0.5; box(0.05, 2.6, 0.05, 0xa8794a, x, 1.3, -3.05);
    }
    for (let j = 0; j < 9; j++) box(1.55, 0.035, 0.035, 0xa8794a, -2.85, 0.25 + j * 0.28, -3.05);
    for (let i = 0; i < 3; i++) { box(0.5, 0.06, 0.5, 0x2a2a30, 2.6 + i * 0.6, 0.6 + i * 0.0, -2.7); box(0.06, 0.6, 0.06, 0x2a2a30, 2.6 + i * 0.6, 0.3, -2.7); }
    box(1.8, 0.2, 0.7, 0x3a3f4a, 3.2, 0.1, -1.4); box(1.8, 0.12, 0.7, 0x1b6f6a, 3.2, 0.26, -1.4);   // mat
    // trainer, arms out in front at shoulder height
    S.tr = RX.person({ shirt: 0x1b6f6a, shorts: 0x23262e, legs: 0x23262e, skin: 0xc68e62, hair: 0x1d140c, shoes: 0xf1f1f1 });
    S.tr.root.position.set(0, 0, -0.62);
    S.balls = [sph(BALL_R, 0xd7e83a, 0, 1.4, 0, RX.scene, 10), sph(BALL_R, 0xd7e83a, 0, 1.4, 0, RX.scene, 10)];
    // your arms: shoulder -> elbow -> wrist rods, and a hand closing over the ball, palm down
    S.my = [-1, 1].map(s => {
      const g = group(0, 0, 0);
      box(0.09, 0.03, 0.095, 0xe0ac80, 0, -0.05, 0.01, g);                 // palm under the ball
      box(0.088, 0.055, 0.026, 0xd49a6e, 0, -0.02, -0.048, g);             // fingers closing up the far side
      box(0.026, 0.05, 0.05, 0xd49a6e, s * -0.052, -0.02, 0.0, g);         // thumb on the inside
      const up = rod(0.09, 0xd8a276), fore = rod(0.07, 0xe0ac80);
      return { g, up, fore, s };
    });
    S.t = 0; reset(0);
  }
  function reset(k = 0) {
    S.k = k; S.drop = -1; S.t0 = 0; S.feint = 0; S.catch = null; S.swipe = null; S.flick = 0;
    S.balls.forEach(b => { b.userData = { held: true, v: 0, y: 0, caught: false }; });
    S.my.forEach(h => { h.g.visible = h.up.visible = h.fore.visible = false; });
  }
  function handPos(side) {                     // trainer's hand holding the ball on screen side (-1 left, +1 right)
    const el = side < 0 ? S.tr.J.lEl : S.tr.J.rEl;
    return el.localToWorld(V3(0, -0.33, 0.0));
  }
  function update(dt) {
    S.t += dt; const n = RX.now();
    // trainer pose: arms forward, a little apart; a feint is a short dip of one hand
    const a = -1.5 + LOWER[S.k];
    const dip = S.feint ? Math.max(0, Math.sin(Math.min(1, (n - S.feint.t) / 160) * Math.PI)) * 0.09 : 0;
    const fl = S.flick ? Math.max(0, 1 - (n - S.flick.t) / 250) * -0.12 : 0;
    const sL = (S.feint && S.feint.side < 0 ? dip : 0) + (S.flick && S.flick.side < 0 ? fl : 0);
    const sR = (S.feint && S.feint.side > 0 ? dip : 0) + (S.flick && S.flick.side > 0 ? fl : 0);
    S.tr.pose({ lSh: [a + sL, 0, -0.1], rSh: [a + sR, 0, 0.1], lEl: [-0.1, 0, 0], rEl: [-0.1, 0, 0], neck: [0.25, 0, 0] });
    S.tr.root.updateMatrixWorld(true);
    S.balls.forEach((b, i) => {
      const side = i ? 1 : -1, u = b.userData;
      if (u.held) { const p = handPos(side); b.position.set(p.x, p.y - 0.07, p.z); return; }
      if (u.caught) return;
      // free fall from the moment of release, then bounces that lose 40% of their speed each time
      let t = (n - u.t0) / 1000, h = u.y0 - BALL_R, v = Math.sqrt(2 * G * Math.max(0, h)), tf = v / G, y = 0;
      if (t < tf) y = h - 0.5 * G * t * t;
      else { t -= tf; if (!u.bounced) { u.bounced = true; RX.sfx.thud(); } while (v > 0.4 && t > 2 * (v *= 0.6) / G) t -= 2 * v / G; y = v > 0.4 ? Math.max(0, v * t - 0.5 * G * t * t) : 0; }
      b.position.y = BALL_R + y;
    });
    // your arm: the hand comes up from your side to where the grab happens
    for (const c of [S.catch, S.swipe]) {
      if (!c) continue;
      const h = S.my[c.side < 0 ? 0 : 1]; h.g.visible = h.up.visible = h.fore.visible = true;
      const u = Math.min(1, (n - c.t) / HAND_MS), e = 1 - (1 - u) * (1 - u);
      const sh = V3(c.side * 0.2, 1.36, 0.78), from = V3(c.side * 0.28, 0.75, 0.6);
      const hp = from.clone().lerp(c.at, e);
      h.g.position.copy(hp); h.g.lookAt(V3(hp.x + (sh.x - hp.x) * 0.3, hp.y, hp.z + 1));   // fingers point away from you
      if (c === S.catch && u >= 1 && c.ball) { c.ball.userData.caught = true; c.ball.position.copy(hp); }
      const wr = hp.clone().add(V3(0, -0.07, 0.06));
      const el = sh.clone().lerp(wr, 0.5).add(V3(c.side * 0.1, -0.12, 0));
      rodTo(h.up, sh, el); rodTo(h.fore, el, wr);
    }
    RX.setCam([0, 1.6, 0.72], [0, 1.05, -0.3], 75);
  }
  const isSide = ev => (ev.type === 'dir' && (ev.dir === 'L' || ev.dir === 'R')) || ev.type === 'tap';
  const sideOf = ev => ev.type === 'dir' ? (ev.dir === 'L' ? -1 : 1) : (ev.nx < 0 ? -1 : 1);
  async function run() {
    const res = [], N = 5;
    for (let k = 0; k < N; k++) {
      reset(k);
      RX.trialLabel(`DROP ${k + 1}/${N}`); RX.msg(''); RX.hint('LEFT / RIGHT  -  CATCH THE BALL THAT DROPS');
      await RX.sleep(1200);
      // feints: from the 2nd drop the trainer twitches a hand without letting go
      let foul = null;
      if (k >= 1 && Math.random() < 0.5) {
        const e0 = await RX.inputWithin(RX.rnd(700, 1800), isSide);
        if (e0) foul = e0;
        else {
          const fs = Math.random() < 0.5 ? -1 : 1, ft = await RX.showCue(() => { S.feint = { side: fs, t: RX.now() }; });
          const e1 = await RX.inputWithin(650, isSide, ft);
          if (e1) foul = e1;
        }
      }
      const side = Math.random() < 0.5 ? -1 : 1, ball = S.balls[side < 0 ? 0 : 1];
      let r = foul ? { early: true, ev: foul } : await RX.reaction({
        delay: RX.rnd(1000, 3200), timeout: 900, filter: isSide,
        cue: () => { const u = ball.userData; u.held = false; u.t0 = RX.now(); u.y0 = ball.position.y; S.flick = { side, t: RX.now() }; S.feint = 0; },
      });
      if (r.early) {
        const s = sideOf(r.ev);
        S.swipe = { side: s, t: RX.now(), at: S.balls[s < 0 ? 0 : 1].position.clone().add(V3(0, -0.06, 0.05)) };
        RX.sfx.bad(); RX.msg('TOO SOON', '', '#ff4b4b'); res.push({ text: 'FOUL' });
        await RX.sleep(1700); continue;
      }
      const y0 = ball.position.y;   // ball height when it was let go (it has barely moved)
      if (r.miss) { RX.sfx.bad(); RX.msg('MISS', '', '#ff4b4b'); res.push({ text: 'MISS' }); await RX.sleep(1700); continue; }
      const s = sideOf(r.ev), tc = (r.rt + HAND_MS) / 1000, yc = y0 + 0.07 * 0 - 0.5 * G * tc * tc;
      if (s !== side) {
        S.swipe = { side: s, t: RX.now(), at: S.balls[s < 0 ? 0 : 1].position.clone().add(V3(0, -0.07, 0.04)) };
        RX.sfx.bad(); RX.msg('WRONG HAND', `${(r.rt / 1000).toFixed(3)}s`, '#ff4b4b'); res.push({ text: 'WRONG' });
      } else if (yc < 0.11) {
        S.swipe = { side: s, t: RX.now(), at: V3(ball.position.x, 0.12, ball.position.z + 0.02) };
        RX.sfx.bad(); RX.msg('TOO LATE', `${(r.rt / 1000).toFixed(3)}s`, '#ff4b4b'); res.push({ text: 'LATE' });
      } else {
        S.catch = { side: s, t: RX.now(), at: V3(ball.position.x, yc, ball.position.z), ball };
        setTimeout(() => RX.sfx.hit(), HAND_MS);
        RX.msg((r.rt / 1000).toFixed(3) + 's', `CAUGHT ${Math.round(yc * 100)} CM UP`); res.push({ rt: r.rt, ok: true });
      }
      await RX.sleep(1900);
    }
    return catchSummary(res, N, 170, 380);
  }
  return {
    id: 'balls', title: 'BALL DROP', color: '#d7e83a', build, update, run,
    how: 'The trainer lets go of one ball. Grab it with that hand before it hits the floor.',
    keys: 'LEFT / RIGHT KEY OR TAP THAT SIDE  -  5 DROPS',
  };
})());

// =====================================================================
// 10. SHIRAHADORI (catch the downward cut between your palms)
// =====================================================================
RX.games.push((() => {
  const { box, cyl, group } = RX;
  let S = {};
  const DEAD = [470, 430, 390, 355, 320];        // ms from the start of the cut until the blade reaches your raised hands
  const CLAP = 90;                                // your hands take this long to come up
  const EYE = V3(0, 0.85, 1.29), GRAB = V3(0, 1.12, 0.98);
  const H0 = V3(0, 2.06, 0.26), H1 = V3(0, 1.36, 0.55);                // grip, attacker space (root at z=0)
  const A0 = Math.atan2(0.98, -0.2), A1 = Math.atan2(-0.37, 0.70);    // blade angle in the y-z plane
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
    S.sleeves = [rod(0.055, 0xd8a276), rod(0.055, 0xd8a276)];   // forearms
    S.t = 0; reset();
  }
  function reset() { S.cut = null; S.stop = null; S.feint = null; S.clap = null; S.hit = 0; S.step = 0; }
  // cut progress at which the blade passes through the place your palms wait (just above your forehead)
  let UG = null;
  function grabU() {
    if (UG != null) return UG;
    let best = 1e9;
    for (let i = 0; i <= 400; i++) {
      const u = i / 400, { h, d } = swordAt(u), s = Math.max(0.15, Math.min(0.75, GRAB.clone().sub(h).dot(d)));
      const dist = h.clone().addScaledVector(d, s).distanceTo(GRAB);
      if (dist < best) { best = dist; UG = u; }
    }
    return UG;
  }
  // cut progress u (0 = sword raised, 1 = at your head); -ve lifts it higher (a feint)
  function swordAt(u) {
    const root = S.op.root.position;
    const h = H0.clone().lerp(H1, u); h.y += Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * 0.12; if (u < 0) h.y -= u * 0.15;
    const a = A0 + (A1 - A0) * u;
    return { h: h.add(root), d: V3(0.12 * Math.max(0, 1 - Math.max(0, u)), Math.sin(a), Math.cos(a)).normalize() };   // a slight slant until it lands, so you see the blade
  }
  function update(dt) {
    S.t += dt; const n = RX.now();
    let u = 0;
    if (S.cut) { const t = Math.min(1, (n - S.cut.t) / S.cut.T); u = t * t; if (S.stop != null) u = Math.min(u, S.stop); }
    if (S.feint && !S.cut) { const t = Math.min(1, (n - S.feint) / 260); u = -Math.sin(t * Math.PI) * 0.25; }
    S.op.root.position.z = -0.32 + 0.3 * Math.min(1, Math.max(0, u));          // steps in as he cuts
    S.op.pose({ spine: [0.12 * Math.max(0, u), 0, 0], lHip: [-0.25 * u, 0, 0], lKn: [0.3 * u, 0, 0], rHip: [0.15 * u, 0, 0], neck: [-0.1 + 0.15 * Math.max(0, u), 0, 0] });
    S.op.root.updateMatrixWorld(true);
    const { h, d } = swordAt(u);
    S.sw.position.copy(h); S.sw.lookAt(h.clone().add(d));
    S.sw.updateMatrixWorld(true);
    // arms: shoulder -> elbow (out and down a little) -> fist on the handle
    [[S.op.J.lSh, -1, -0.03, 0], [S.op.J.rSh, 1, -0.19, 2]].forEach(([sh, s, gz, i]) => {
      const a = sh.getWorldPosition(V3(0, 0, 0)), f = S.sw.localToWorld(V3(0, 0, gz));
      const e = a.clone().lerp(f, 0.5).add(V3(s * 0.2, 0.02, 0.04));
      rodTo(S.arms[i], a, e); rodTo(S.arms[i + 1], e, f); S.fists[i ? 1 : 0].position.copy(f);
    });
    // your hands
    const c = S.clap;
    S.my.forEach((g, i) => {
      const s = i ? 1 : -1;
      if (!c) { g.visible = false; S.sleeves[i].visible = false; return; }
      g.visible = true; S.sleeves[i].visible = true;
      const t = Math.min(1, (n - c.t) / CLAP), e = 1 - (1 - t) * (1 - t), cl = Math.min(1, Math.max(0, (n - c.closeAt) / 45));
      const to = c.at.clone().add(V3(s * (0.019 + (1 - cl) * 0.09), 0, 0));
      g.position.copy(V3(s * 0.3, 0.45, 1.2)).lerp(to, e);
      g.lookAt(g.position.clone().add(c.dir));
      const w = g.position.clone().add(V3(0, -0.03, 0.02)); rodTo(S.sleeves[i], w.clone().add(V3(s * 0.06, -0.2, 0.1)), w);
    });
    const hit = S.hit ? Math.max(0, 1 - (n - S.hit) / 500) : 0;
    RX.setCam([EYE.x + Math.sin(n * 0.09) * 0.03 * hit, EYE.y - 0.06 * hit, EYE.z], [0, 1.42 - 0.2 * hit, 0], 62);
  }
  // where along the blade your palms meet it, at cut progress u
  function grabPoint(u) {
    const { h, d } = swordAt(u);
    let s = GRAB.clone().sub(h).dot(d); s = Math.max(0.15, Math.min(0.7, s));
    return { at: h.clone().addScaledVector(d, s), dir: d };
  }
  async function run() {
    const res = [], N = 5;
    for (let k = 0; k < N; k++) {
      reset();
      RX.trialLabel(`CUT ${k + 1}/${N}`); RX.msg(''); RX.hint('CLAP THE BLADE AS IT COMES DOWN');
      await RX.sleep(1300);
      let early = null;
      if (k >= 1 && Math.random() < 0.5) {                      // feint: he lifts the sword and stamps, but doesn't cut
        const e0 = await RX.inputWithin(RX.rnd(800, 2000));
        if (e0) early = e0;
        else {
          const ft = await RX.showCue(() => { S.feint = RX.now(); RX.sfx.thud(); });
          const e1 = await RX.inputWithin(700, RX.isPress, ft);
          if (e1) early = e1;
          S.feint = null;
        }
      }
      const ug = grabU(), D = DEAD[k], T = D / Math.sqrt(ug);      // the cut eases in (u = t^2): blade at your hands after D ms
      const r = early ? { early: true } : await RX.reaction({
        delay: RX.rnd(1200, 3500), timeout: T, cue: () => { S.cut = { t: RX.now(), T }; RX.noise(0.22, 0.35, 1600, 'bandpass'); },
      });
      if (r.early) {
        // clapped at nothing: he cuts straight away
        const g = grabPoint(ug), n0 = RX.now(); S.clap = { t: n0, at: GRAB.clone(), dir: g.dir, closeAt: n0 + CLAP }; RX.noise(0.05, 0.6, 2400, 'highpass');
        await RX.sleep(350); S.cut = { t: RX.now(), T: 300 }; RX.noise(0.22, 0.35, 1600, 'bandpass');
        await RX.sleep(300); S.hit = RX.now(); RX.sfx.thud(); RX.flash(0.7, 2000, '#c40000');
        RX.msg('TOO SOON', '', '#ff4b4b'); res.push({ text: 'FOUL' }); await RX.sleep(1800); continue;
      }
      const g = grabPoint(ug), arrive = S.cut.t + D;
      if (!r.miss && r.rt + CLAP <= D) {
        // hands are up and open in time: the blade comes down into them and they snap shut
        S.clap = { t: RX.now(), at: g.at, dir: g.dir, closeAt: arrive };
        const wait = arrive - RX.now(); if (wait > 0) await RX.sleep(wait);
        S.stop = ug; RX.noise(0.06, 0.9, 2600, 'highpass'); RX.sfx.hit();
        RX.msg((r.rt / 1000).toFixed(3) + 's', 'CAUGHT'); res.push({ rt: r.rt, ok: true });
      } else {
        if (!r.miss) S.clap = { t: RX.now(), at: g.at.clone().add(V3(0, -0.12, 0.06)), dir: g.dir, closeAt: RX.now() + CLAP };
        const left = S.cut.t + T - RX.now(); if (left > 0) await RX.sleep(left);
        S.hit = RX.now(); RX.sfx.thud(); RX.flash(0.7, 2000, '#c40000');
        RX.msg('STRUCK', r.miss ? '' : `${(r.rt / 1000).toFixed(3)}s`, '#ff4b4b'); res.push({ text: r.miss ? 'MISS' : 'LATE' });
      }
      await RX.sleep(2000);
    }
    return catchSummary(res, N, 170, 330);
  }
  return {
    id: 'blade', title: 'SHIRAHADORI', color: '#dfe5ec', build, update, run,
    how: 'He cuts straight down. Clap the blade between your palms before it reaches you.',
    keys: 'SPACE / TAP  -  5 CUTS',
  };
})());
