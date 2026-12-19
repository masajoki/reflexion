'use strict';
// Random numbers straight from the browser's crypto source, so every visit gets a fresh order
// (some hosting pages make Math.random repeat the same sequence on every load).
if (self.crypto && crypto.getRandomValues) {
  const buf = new Uint32Array(256); let i = 256;
  Math.random = () => { if (i >= 256) { crypto.getRandomValues(buf); i = 0; } return buf[i++] / 4294967296; };
}
// ---- refleXion Games engine: low-res flat-shaded three.js, input with timestamps, sound, async game API ----
const RX = (() => {
  const canvas = document.getElementById('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  const INTERNAL_H = 216;
  let scene = new THREE.Scene(), sky = null;
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 900);

  function resize() {
    const w = innerWidth, h = innerHeight;
    const ih = Math.min(INTERNAL_H, h), iw = Math.max(1, Math.round(ih * w / h));
    renderer.setSize(iw, ih, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ---------- materials / geometry helpers ----------
  const matCache = {}, basicCache = {};
  const mat = c => matCache[c] || (matCache[c] = new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 0, specular: 0x000000 }));
  const basic = c => basicCache[c] || (basicCache[c] = new THREE.MeshBasicMaterial({ color: c }));
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const geoCache = {};
  const cylGeo = (rt, rb, h, seg) => { const k = `c${rt}_${rb}_${h}_${seg}`; return geoCache[k] || (geoCache[k] = new THREE.CylinderGeometry(rt, rb, h, seg)); };
  const sphGeo = (r, w, h) => { const k = `s${r}_${w}_${h}`; return geoCache[k] || (geoCache[k] = new THREE.SphereGeometry(r, w, h)); };

  function box(w, h, d, c, x = 0, y = 0, z = 0, p = scene) {
    const m = new THREE.Mesh(BOX, typeof c === 'object' ? c : mat(c));
    m.scale.set(w, h, d); m.position.set(x, y, z); p.add(m); return m;
  }
  function cyl(r, h, c, x = 0, y = 0, z = 0, p = scene, seg = 8, rb) {
    const m = new THREE.Mesh(cylGeo(r, rb ?? r, h, seg), typeof c === 'object' ? c : mat(c));
    m.position.set(x, y, z); p.add(m); return m;
  }
  function sph(r, c, x = 0, y = 0, z = 0, p = scene, seg = 8) {
    const m = new THREE.Mesh(sphGeo(r, seg, Math.max(4, seg >> 1)), typeof c === 'object' ? c : mat(c));
    m.position.set(x, y, z); p.add(m); return m;
  }
  // tapered block: back face (z=+len/2) wb x hb, front face (z=-len/2) wf x hf; bottoms aligned, front bottom raised by lift
  function taper(wb, hb, wf, hf, len, c, x = 0, y = 0, z = 0, p = scene, lift = 0) {
    const g = new THREE.BoxGeometry(wb, hb, len), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      if (a.getZ(i) < 0) { a.setX(i, a.getX(i) * wf / wb); a.setY(i, -hb / 2 + (a.getY(i) + hb / 2) * hf / hb + lift); }
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, typeof c === 'object' ? c : mat(c)); m.position.set(x, y + hb / 2, z); p.add(m); return m;
  }
  function group(x = 0, y = 0, z = 0, p = scene) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }

  function textTex(lines, o = {}) {
    const w = o.w || 256, h = o.h || 64, c = document.createElement('canvas'); c.width = w; c.height = h;
    PX.paint(c.getContext('2d'), lines, w, h, o.fg || '#fff', o.bg || '#1b2440');
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter;
    return t;
  }
  function sign(lines, w, h, o = {}, p = scene) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTex(lines, o), side: o.double ? THREE.DoubleSide : THREE.FrontSide, fog: o.fog !== false }));
    p.add(m); return m;
  }

  // vertex-coloured ground with flat facets
  function terrain(o) {
    const { size = 600, seg = 40, colors = [0x4f9a3a, 0x5aa844, 0x478c34], height = () => 0, y = 0 } = o;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg).toNonIndexed();
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = [];
    for (let i = 0; i < pos.count; i++) pos.setY(i, y + height(pos.getX(i), pos.getZ(i)));
    const cc = colors.map(c => new THREE.Color(c));
    for (let i = 0; i < pos.count; i += 3) {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      const k = Math.abs(Math.floor(Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453)) % cc.length;
      for (let j = 0; j < 3; j++) col.push(cc[k].r, cc[k].g, cc[k].b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 0, specular: 0 }));
    scene.add(m); return m;
  }

  function newScene(o = {}) {
    scene = new THREE.Scene();
    camera.near = o.near || 0.05; camera.updateProjectionMatrix();   // a game can bring the near plane in (a glove right at the lens)
    try { RX.afterRender = null; } catch (e) { }
    while (camera.children.length) camera.remove(camera.children[0]);
    camera.rotation.set(0, 0, 0); camera.up.set(0, 1, 0);
    scene.add(camera);
    const top = new THREE.Color(o.skyTop ?? 0x2a6fdb), hz = new THREE.Color(o.skyHz ?? 0xbfe3ff);
    const skyGeo = new THREE.SphereGeometry(700, 16, 12), sc = [];
    const p = skyGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getY(i) / 700); const c = hz.clone().lerp(top, Math.pow(t, 0.6)); sc.push(c.r, c.g, c.b); }
    skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })); scene.add(sky);   // follows the camera (see the frame loop): a drive of more than 700 m used to leave it
    if (o.fog !== false) scene.fog = new THREE.Fog(o.fogColor ?? o.skyHz ?? 0xa9d4f5, o.fogNear ?? 60, o.fogFar ?? 320);
    scene.add(new THREE.HemisphereLight(o.hemiSky ?? 0xdfefff, o.hemiGround ?? 0x5a4a30, o.hemi ?? 0.75));
    const sun = new THREE.DirectionalLight(o.sunColor ?? 0xfff3d6, o.sun ?? 0.85); sun.position.set(...(o.sunPos || [-40, 80, 60])); scene.add(sun);
    RX.scene = scene;
    return scene;
  }

  function setCam(pos, look, fov) {
    camera.position.set(...pos);
    if (fov) {
      // portrait screens: widen vertical FOV so the sides of a 16:9 shot stay in view
      const a = camera.aspect, f = a < 1.4 ? Math.min(100, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.6 / a) * 180 / Math.PI) : fov;
      if (camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); }
    }
    camera.lookAt(...look);
  }

  // ---------- low-poly person rig (faces +z) ----------
  // rotation.x: + = lean torso forward / swing limb backward. Limbs hang along -y from their pivot.
  function person(c = {}, p = scene) {
    const C = Object.assign({ skin: 0xe0ac80, shirt: 0xd62828, shorts: 0x1d2a4a, legs: null, shoes: 0x111111, hair: 0x2a1a10, arms: null }, c);
    const root = group(0, 0, 0, p);
    const hips = group(0, 0.95, 0, root);
    box(0.34, 0.2, 0.2, C.shorts, 0, 0, 0, hips);
    const spine = group(0, 0.08, 0, hips);
    box(0.38, 0.56, 0.22, C.shirt, 0, 0.28, 0, spine);
    const neck = group(0, 0.6, 0, spine);
    box(0.11, 0.1, 0.11, C.skin, 0, 0.0, -0.01, neck);                       // neck, from the shoulders up into the head
    const head = box(0.2, 0.24, 0.22, C.skin, 0, 0.13, 0, neck);
    box(0.22, 0.08, 0.24, C.hair, 0, 0.26, -0.01, neck);                       // hair: top, back, over the ears
    const hc = C.cap ?? C.hair;   // a swim cap covers the hair at the back and sides too
    box(0.22, 0.16, 0.04, hc, 0, 0.19, -0.105, neck);
    for (const s of [-1, 1]) box(0.025, 0.07, 0.17, hc, s * 0.105, 0.22, -0.025, neck);
    if (C.face !== false) {   // face: brows, eyes, nose, mouth (on +z, the way the figure faces)
      for (const s of [-1, 1]) { box(0.045, 0.012, 0.012, C.hair, s * 0.045, 0.185, 0.11, neck); box(0.03, 0.022, 0.01, 0x1a1410, s * 0.045, 0.155, 0.11, neck); }
      box(0.03, 0.045, 0.03, C.skin, 0, 0.115, 0.115, neck);
      box(0.06, 0.012, 0.01, 0x7a3a30, 0, 0.06, 0.11, neck);
    }
    if (C.hat) { box(0.42, 0.03, 0.42, C.hat, 0, 0.27, 0, neck); box(0.24, 0.14, 0.24, C.hat, 0, 0.34, 0, neck); }
    if (C.cap) box(0.24, 0.1, 0.26, C.cap, 0, 0.27, 0, neck);
    if (C.goggles) box(0.22, 0.05, 0.04, C.goggles, 0, 0.15, 0.11, neck);
    const limb = (parent, x, y, len1, len2, w, c1, c2, cEnd, endH) => {
      const a = group(x, y, 0, parent);
      box(w, len1, w, c1, 0, -len1 / 2, 0, a);
      const b = group(0, -len1, 0, a);
      box(w * 0.9, len2, w * 0.9, c2, 0, -len2 / 2, 0, b);
      let end = null;
      if (cEnd != null) { end = group(0, -len2, 0, b); box(w * 1.05, endH, endH === 0.08 ? 0.24 : w, cEnd, 0, -endH / 2, endH === 0.08 ? 0.06 : 0, end); }
      return [a, b, end];
    };
    // anatomy: arms shaped like arms (shoulder, biceps, forearm, flat wrist) and real hands (RX.anat, games1.js).
    // C.palms: 'in' (hanging, palms to the thighs, thumbs forward) or 'down'; C.handPose: a pose for RX.anat hands.
    const V = (a, b, c) => new THREE.Vector3(a, b, c);
    const armA = x => {
      const A = RX.anat, sx = Math.sign(x), down = C.palms === 'down';
      const a = group(x, 0.52, 0, spine), b = group(0, -0.3, 0, a), end = group(0, -0.27, 0, b);
      if (C.arms) A.seg(A.UPPER_ARM, C.arms, a).set(V(0, 0.02, 0), V(0, -0.3, 0), V(0, 0, 1));   // long sleeves
      else { A.seg(A.UPPER_ARM, C.skin, a).set(V(0, 0.02, 0), V(0, -0.3, 0), V(0, 0, 1)); A.seg(A.SLEEVE, C.shirt, a).set(V(0, 0.04, 0), V(0, -0.13, 0), V(0, 0, 1)); }
      A.seg(A.FOREARM, C.skin, b).set(V(0, 0, 0), V(0, -0.27, 0), down ? V(0, 0, 1) : V(sx, 0, 0));
      // the hand model is a right hand; the arm at +x (this figure faces +z) is its left, so that one is mirrored
      const hg = new THREE.Group(); hg.matrixAutoUpdate = false; end.add(hg);
      hg.matrix.makeBasis(down ? V(-sx, 0, 0) : V(0, 0, 1), V(0, -1, 0), down ? V(0, 0, -1) : V(-sx, 0, 0));
      A.hand(C.glove ?? C.skin, hg, null, true).pose(C.handPose || { flex: [[0.35, 0.5, 0.25], [0.4, 0.55, 0.25], [0.45, 0.6, 0.25], [0.5, 0.6, 0.25]], thumbTip: V(0.045, 0.07, 0.03) });
      return [a, b, end];
    };
    const arm = x => C.anatomy && RX.anat ? armA(x) : limb(spine, x, 0.52, 0.3, 0.28, 0.1, C.arms ?? C.shirt, C.skin, C.glove ?? C.skin, 0.09);
    const [lSh, lEl] = arm(-0.25);
    const [rSh, rEl] = arm(0.25);
    const [lHip, lKn, lAn] = limb(hips, -0.1, -0.06, 0.44, 0.44, 0.13, C.legs ?? C.shorts, C.legs ?? C.skin, C.shoes, 0.08);
    const [rHip, rKn, rAn] = limb(hips, 0.1, -0.06, 0.44, 0.44, 0.13, C.legs ?? C.shorts, C.legs ?? C.skin, C.shoes, 0.08);
    const J = { root, hips, spine, neck, lSh, lEl, rSh, rEl, lHip, lKn, rHip, rKn, lAn, rAn, head };
    const keys = ['hips', 'spine', 'neck', 'lSh', 'lEl', 'rSh', 'rEl', 'lHip', 'lKn', 'rHip', 'rKn'];
    function pose(P) {
      for (const k of keys) {
        const v = P[k]; const o = J[k];
        if (v == null) { o.rotation.set(0, 0, 0); continue; }
        if (typeof v === 'number') o.rotation.set(v, 0, 0); else o.rotation.set(v[0] || 0, v[1] || 0, v[2] || 0);
      }
      J.hips.position.y = P.y ?? 0.95;
      J.hips.position.z = P.z ?? 0;
    }
    function mix(A, B, t) {
      const out = {};
      for (const k of keys.concat(['y', 'z'])) {
        const a = A[k] ?? (k === 'y' ? 0.95 : 0), b = B[k] ?? (k === 'y' ? 0.95 : 0);
        if (typeof a === 'number' && typeof b === 'number') out[k] = a + (b - a) * t;
        else { const aa = typeof a === 'number' ? [a, 0, 0] : a, bb = typeof b === 'number' ? [b, 0, 0] : b; out[k] = [0, 1, 2].map(i => (aa[i] || 0) + ((bb[i] || 0) - (aa[i] || 0)) * t); }
      }
      return out;
    }
    pose({});
    return { root, J, pose, mix };
  }

  // ---------- sound ----------
  let ac = null, master = null;
  // SOUND ON/OFF (menu): everything goes through 'master', so off is just silence there
  let soundOn = localStorage.getItem('rx_sound') !== 'off';
  function setSound(on) { soundOn = on; localStorage.setItem('rx_sound', on ? 'on' : 'off'); if (master) master.gain.setTargetAtTime(on ? 0.55 : 0, ac.currentTime, 0.02); }
  function audio() {
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = soundOn ? 0.55 : 0; master.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
    return ac;
  }
  const outLatency = () => ac ? ((ac.outputLatency || 0) + (ac.baseLatency || 0)) * 1000 : 0;
  function tone(f, d = 0.15, type = 'square', vol = 0.15, f2 = null, at = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
  }
  let noiseBuf = null;
  function noise(d = 0.3, vol = 0.4, freq = 1200, type = 'lowpass', at = 0, decay = true) {
    const a = audio(); if (!a) return null;
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
    const t = a.currentTime + at, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); if (decay) g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + d + 0.05);
    return { s, g, f };
  }
  // ---------- announcer voice: short 8-bit, 10 kHz samples (Kokoro TTS, Apache-2.0), like late-80s arcade speech ----------
  const VOICE = { 'ON YOUR MARKS': 'marks', 'SET': 'set', 'TAKE YOUR MARKS': 'take', 'BOX': 'box', 'DOWN': 'down',
    'ROUND ONE': 'round1', 'ROUND TWO': 'round2', 'ROUND THREE': 'round3', 'ROUND FOUR': 'round4', 'ROUND FIVE': 'round5', 'ROUND SIX': 'round6', 'ROUND SEVEN': 'round7' };
  const vRaw = {}, vBuf = {};
  for (const f of new Set(Object.values(VOICE))) vRaw[f] = fetch(`voice/${f}.wav?v=2`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  async function voiceBuf(a, f) {
    if (!vBuf[f]) vBuf[f] = vRaw[f].then(ab => ab ? a.decodeAudioData(ab.slice(0)) : null).catch(() => null);
    return vBuf[f];
  }
  function say(text, vol = 0.9) {
    const a = audio(); if (!a) return;
    const f = VOICE[text.toUpperCase().replace(/[^A-Z ]/g, '').trim()]; if (!f) return;
    voiceBuf(a, f).then(buf => {
      if (!buf) return;
      const src = a.createBufferSource(), g = a.createGain();
      src.buffer = buf; g.gain.value = vol * 0.8; src.connect(g); g.connect(master); src.start();
    });
  }
  const sfx = {
    beep: () => tone(880, 0.12, 'square', 0.12),
    lo: () => tone(440, 0.12, 'square', 0.12),
    click: () => tone(1500, 0.03, 'square', 0.08),
    gun: () => { noise(0.45, 0.9, 2600); tone(120, 0.18, 'sine', 0.5, 40); },
    horn: () => { tone(740, 0.5, 'sawtooth', 0.12); tone(745, 0.5, 'square', 0.06); },
    good: () => { tone(660, 0.08, 'square', 0.1); tone(990, 0.14, 'square', 0.1, null, 0.08); },
    bad: () => { tone(220, 0.25, 'sawtooth', 0.14, 110); },
    hit: () => { noise(0.08, 0.5, 3000, 'bandpass'); tone(300, 0.06, 'square', 0.1); },
    splash: () => noise(0.9, 0.5, 900),
    crack: () => { noise(0.12, 0.8, 4000, 'highpass'); tone(900, 0.05, 'square', 0.15); },
    thud: () => tone(90, 0.2, 'sine', 0.5, 50),
    crash: () => { noise(0.9, 0.6, 900, 'lowpass'); noise(0.5, 0.35, 3500, 'bandpass'); tone(60, 0.4, 'square', 0.25, 30); },
    screech: (d = 1.3) => {   // tyre squeal: two close, wavering tones over a hiss, swelling then dying away as the car slows
      const a = audio(); if (!a) return; const t = a.currentTime, g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      lfo.frequency.value = 17; lg.gain.value = 55; lfo.connect(lg);
      for (const [f, ty] of [[1180, 'triangle'], [1265, 'sawtooth']]) {
        const o = a.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.86, t + d);
        lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + d + 0.05);
      }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 0.06); g.gain.setValueAtTime(0.045, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      g.connect(master); lfo.start(t); lfo.stop(t + d + 0.05);
      noise(d, 0.12, 2400, 'bandpass');
    },
  };
  // continuous engine / ambience
  let loops = [];
  function engineLoop(base = 90, vol = 0.07, type = 'sawtooth') {
    const a = audio(); if (!a) return null;
    const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = type; o2.type = 'square'; o.frequency.value = base; o2.frequency.value = base * 0.5;
    f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = vol;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start();
    const L = { set(fr, v) { o.frequency.setTargetAtTime(fr, a.currentTime, 0.05); o2.frequency.setTargetAtTime(fr * 0.5, a.currentTime, 0.05); if (v != null) g.gain.setTargetAtTime(v, a.currentTime, 0.05); }, stop() { try { g.gain.setTargetAtTime(0, a.currentTime, 0.05); o.stop(a.currentTime + 0.3); o2.stop(a.currentTime + 0.3); } catch (e) { } } };
    loops.push(L); return L;
  }
  // a V10 (2005-era F1, ~19,000 rpm). One engine cycle is two crank turns (F0 = rpm / 120 Hz) and in it ten
  // cylinders fire, each a little different, so the sound is a stack of harmonics of F0: strongest the firing
  // order (10 x F0 = rpm / 12: ~1.5 kHz at 18,500), then the bank order (5 x), 15 x, 20 x, and every other
  // harmonic weaker but present (the uneven firing that makes it an engine, not a buzz). Exhaust roughness: noise
  // beaten by the same wave. Driven into a soft clipper, top cut so it barks rather than whines.
  function v10Loop(vol = 0.06) {
    const a = audio(); if (!a) return null;
    const NH = 160, re = new Float32Array(NH + 1), im = new Float32Array(NH + 1);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 1; n <= NH; n++) {
      // weight on the low orders: the body of the sound is the cycle, crank and bank orders (150-750 Hz at
      // 18,500), the firing order on top; everything above falls off fast so it is a roar, not a whine
      let amp = (0.25 + 0.35 * rnd()) * (n <= 10 ? 1 : Math.pow(10 / n, 0.6)) / Math.sqrt(n);   // uneven cylinders; upper harmonics fall off slowly (more overtones)
      if (n === 10) amp = 0.75; else if (n % 10 === 0) amp = 0.6 / Math.sqrt(n / 10);
      else if (n === 5) amp = 0.8; else if (n % 5 === 0) amp = 0.4 / (n / 5);
      else if (n === 2) amp = 0.9; else if (n === 1) amp = 0.7; else if (n === 4) amp = 0.5;
      const ph = rnd() * Math.PI * 2; re[n] = amp * Math.cos(ph); im[n] = amp * Math.sin(ph);
    }
    const wave = a.createPeriodicWave(re, im), o = a.createOscillator(); o.setPeriodicWave(wave);
    const jit = a.createOscillator(), jg = a.createGain(); jit.frequency.value = 23; jg.gain.value = 6; jit.connect(jg); jg.connect(o.detune); jit.start();
    // exhaust: band-passed noise whose loudness follows the engine wave
    const nb = a.createBuffer(1, a.sampleRate, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const ns = a.createBufferSource(); ns.buffer = nb; ns.loop = true;
    const nf = a.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 0.7; nf.frequency.value = 1800;
    const ng = a.createGain(); ng.gain.value = 0; const am = a.createGain(); am.gain.value = 0.35;
    ns.connect(nf); nf.connect(ng); o.connect(am); am.connect(ng.gain);
    const sh = a.createWaveShaper(), cur = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cur[i] = Math.tanh(2.2 * x); }
    sh.curve = cur; sh.oversample = '2x';
    const pre = a.createGain(), lp = a.createBiquadFilter(), hp = a.createBiquadFilter(), body = a.createBiquadFilter(), g = a.createGain();
    pre.gain.value = 0.22; hp.type = 'highpass'; hp.frequency.value = 30; lp.type = 'lowpass'; lp.Q.value = 0.5;
    body.type = 'lowshelf'; body.frequency.value = 220; body.gain.value = 9;   // chassis/airbox body
    // weight under it: a sub an octave below the cycle and a low noise roar, both beaten by the engine wave
    const sub = a.createOscillator(); sub.type = 'triangle'; const subg = a.createGain(); subg.gain.value = 0.3; sub.connect(subg); subg.connect(pre); sub.start();
    const rs = a.createBufferSource(); rs.buffer = nb; rs.loop = true; rs.playbackRate.value = 0.7;
    const rf = a.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 260; rf.Q.value = 0.8;
    const rg = a.createGain(); rg.gain.value = 0.3; const ram = a.createGain(); ram.gain.value = 0.5;
    rs.connect(rf); rf.connect(rg); o.connect(ram); ram.connect(rg.gain); rg.connect(pre); rs.start();
    o.connect(pre); ng.connect(pre); pre.connect(sh); sh.connect(hp); hp.connect(body); body.connect(lp); lp.connect(g); g.connect(master);
    g.gain.value = vol; o.start(); ns.start();
    const L = {
      set(rpm, v) {
        const t = a.currentTime, k = 0.03, f = rpm / 12;
        o.frequency.setTargetAtTime(rpm / 120, t, k); sub.frequency.setTargetAtTime(rpm / 240, t, k);
        lp.frequency.setTargetAtTime(Math.min(9000, 1500 + f * 4), t, k);   // open: the overtones come through
        nf.frequency.setTargetAtTime(Math.min(4000, 600 + f * 1.4), t, k);
        pre.gain.setTargetAtTime(0.16 + rpm / 90000, t, k);                  // harder (more bark) as it revs
        if (v != null) g.gain.setTargetAtTime(v, t, 0.05);
      },
      stop() { try { g.gain.setTargetAtTime(0, a.currentTime, 0.05); o.stop(a.currentTime + 0.3); ns.stop(a.currentTime + 0.3); sub.stop(a.currentTime + 0.3); rs.stop(a.currentTime + 0.3); jit.stop(a.currentTime + 0.3); } catch (e) { } },
    };
    loops.push(L); return L;
  }
  // An inline four (MX-5 ND, 2.0 Skyactiv-G), built the way car makers design a "good" engine sound:
  //  - a clear firing order (2nd order: rpm/60 x 2, ~200 Hz at 6,000) with its integer harmonics (4th, 6th, 8th),
  //    in simple ratios, which listeners find pleasant and read as sporty (SAE 2024-26-0207; FEV, SAE 2003-01-1508);
  //  - the 2nd-4th orders lifted for power (KSNVE 2012), a little 3rd order for smoothness;
  //  - a touch of the half orders next to the firing order (1.5, 2.5): they beat against it, the roughness that
  //    makes it sound powerful and aggressive (Frank et al.; active-sound patent US 11062690), but only on load,
  //    since too much is just harsh;
  //  - load-dependent: foot down is louder, brighter and rougher, with intake roar (the ND pipes its induction
  //    sound into the cabin); off the throttle it drops to a soft, rounder burble.
  // set(rpm, volume, load 0..1)
  function i4Loop(vol = 0.06) {
    const a = audio(); if (!a) return null;
    const wave = amps => { const re = new Float32Array(amps.length), im = new Float32Array(amps.length);
      amps.forEach((v, n) => { const ph = n * 1.7; re[n] = v * Math.cos(ph); im[n] = v * Math.sin(ph); }); return a.createPeriodicWave(re, im); };
    // harmonics of the half order (base = rpm / 120): harmonic n is engine order n / 2
    const H = 24, ia = new Float32Array(H + 1), ha = new Float32Array(H + 1);
    const ORD = { 2: 0.3, 4: 1.0, 6: 0.32, 8: 0.62, 10: 0.12, 12: 0.34, 14: 0.08, 16: 0.2, 20: 0.1, 24: 0.06 };   // orders 1,2,3,4,5,6,7,8,10,12
    for (const n in ORD) ia[n] = ORD[n];
    ha[3] = 0.55; ha[5] = 0.7; ha[7] = 0.25; ha[1] = 0.2; ha[9] = 0.12;                                         // orders 0.5,1.5,2.5,3.5,4.5
    const mk = (amps, g0) => { const o = a.createOscillator(), g = a.createGain(); o.setPeriodicWave(wave(amps)); g.gain.value = g0; o.connect(g); o.start(); return { o, g }; };
    const main = mk(ia, 1), half = mk(ha, 0.1);
    // cylinder-to-cylinder scatter: a slow wobble in the firing rate, so it sounds like an engine, not a tone generator
    const jit = a.createOscillator(), jg = a.createGain(); jit.frequency.value = 17; jg.gain.value = 5; jit.connect(jg); jg.connect(main.o.detune); jg.connect(half.o.detune); jit.start();
    // intake roar: noise around 300-900 Hz, pulsed by the firing
    const nb = a.createBuffer(1, a.sampleRate, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const ns = a.createBufferSource(); ns.buffer = nb; ns.loop = true;
    const nf = a.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 0.9; nf.frequency.value = 500;
    const ng = a.createGain(); ng.gain.value = 0; const am = a.createGain(); am.gain.value = 0.25;
    ns.connect(nf); nf.connect(ng); main.o.connect(am); am.connect(ng.gain); ns.start();
    const sh = a.createWaveShaper(), cur = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cur[i] = Math.tanh(1.8 * x); }
    sh.curve = cur; sh.oversample = '2x';
    const pre = a.createGain(), hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), g = a.createGain(), body = a.createBiquadFilter(), pipe = a.createBiquadFilter();
    body.type = 'lowshelf'; body.frequency.value = 180; body.gain.value = 6;     // cabin boom under the firing order
    pipe.type = 'peaking'; pipe.Q.value = 1.4; pipe.gain.value = 7;              // exhaust/induction resonance riding on the 4th order
    pre.gain.value = 0.3; hp.type = 'highpass'; hp.frequency.value = 35; lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.value = 1500; g.gain.value = vol;
    main.g.connect(pre); half.g.connect(pre); ng.connect(pre); pre.connect(sh); sh.connect(hp); hp.connect(body); body.connect(pipe); pipe.connect(lp); lp.connect(g); g.connect(master);
    const L = {
      set(rpm, v, load = 1) {
        const t = a.currentTime, k = 0.04, f = rpm / 120;
        main.o.frequency.setTargetAtTime(f, t, k); half.o.frequency.setTargetAtTime(f, t, k);
        half.g.gain.setTargetAtTime(0.04 + 0.2 * load, t, 0.08);                            // roughness only on load
        ng.gain.setTargetAtTime(0, t, 0.08); am.gain.setTargetAtTime(0.05 + 0.3 * load, t, 0.08);   // intake roar
        nf.frequency.setTargetAtTime(300 + rpm * 0.08, t, k);
        lp.frequency.setTargetAtTime(Math.min(9000, (900 + rpm * 0.5) * (0.55 + 0.45 * load)), t, 0.08);   // brighter on load and as it revs (~6.6 kHz at 11,500)
        pipe.frequency.setTargetAtTime(rpm / 15, t, k);                                       // 4th order: ~770 Hz at 11,500
        pre.gain.setTargetAtTime(0.3 + 0.5 * load, t, 0.08);                                 // harder into the clipper: louder, more bark
        if (v != null) g.gain.setTargetAtTime(v, t, 0.06);
      },
      stop() { try { g.gain.setTargetAtTime(0, a.currentTime, 0.05); for (const x of [main.o, half.o, ns, jit]) x.stop(a.currentTime + 0.3); } catch (e) { } },
    };
    loops.push(L); return L;
  }
  // the end-of-game sound: the MTB simulator's "back at the start" fanfare (Sfx.record in BikeSim/web/src/sound.js):
  // a G-major arpeggio (G4 B4 D5 G5) on detuned-saw brass, then the chord held, through a short warehouse echo
  function finale() {
    const a = audio(); if (!a) return;
    const out = a.createGain(); out.connect(master);
    const verb = a.createGain(); verb.gain.value = 0.22; out.connect(verb);
    for (const [dt, fb] of [[0.067, 0.45], [0.113, 0.38]]) {
      const d = a.createDelay(1), g = a.createGain(), lp = a.createBiquadFilter();
      d.delayTime.value = dt; g.gain.value = fb; lp.type = 'lowpass'; lp.frequency.value = 1800;
      verb.connect(d); d.connect(lp); lp.connect(g); g.connect(d); lp.connect(master);
    }
    const brass = (freq, dur, vol, t0) => {
      const t = a.currentTime + t0, f = a.createBiquadFilter(), g = a.createGain();
      f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(freq * 1.2, t); f.frequency.exponentialRampToValueAtTime(freq * 5, t + 0.06); f.frequency.exponentialRampToValueAtTime(freq * 2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      for (const det of [-7, 7]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det; o.connect(f); o.start(t); o.stop(t + dur + 0.05); }
      f.connect(g); g.connect(out);
    };
    [[392, 0], [494, 0.14], [587, 0.28], [784, 0.42]].forEach(([f, t]) => brass(f, 0.2, 0.045, t));   // quieter than the MTB's: it was too loud here
    [392, 494, 587, 784].forEach(f => brass(f, 1.0, 0.022, 0.6));
  }
  function crowdLoop(vol = 0.06) {
    const n = noise(3600, vol, 700, 'bandpass', 0, false); if (!n) return null;
    const L = { stop() { try { n.g.gain.setTargetAtTime(0, ac.currentTime, 0.1); n.s.stop(ac.currentTime + 0.5); } catch (e) { } }, set(v) { n.g.gain.setTargetAtTime(v, ac.currentTime, 0.08); } };
    loops.push(L); return L;
  }
  function stopLoops() { loops.forEach(l => l.stop()); loops = []; }

  // ---------- HUD ----------
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // on-screen text, all drawn with the PX bitmap font; last values are kept so a resize can redraw them
  const lastTxt = { msg: ['', '', null], hint: '', hud: '', trial: '' };
  const INK = '#f6e33a', HOT = '#ffffff', BAD = '#ff6a50', CYAN = '#4fd8e0';
  function msg(big, small = '', color = null) {
    lastTxt.msg = [big, small, color];
    const bad = color === '#ff4b4b';
    $('banner').innerHTML = (big ? PX.html(big, { size: 4, color: bad ? BAD : INK, align: 'center', width: innerWidth - 20 }) : '')
      + (small ? PX.html(small, { size: 2, color: bad ? BAD : HOT, align: 'center', width: innerWidth - 20 }) : '');
  }
  function hint(t) { lastTxt.hint = t; $('hint').innerHTML = t ? PX.html(t, { color: CYAN, align: 'center', width: innerWidth - 20 }) : ''; }
  function hud(t) { if (t === lastTxt.hud) return; lastTxt.hud = t; $('hud2').innerHTML = t ? PX.html(t, { size: innerWidth < 600 ? 1 : 1.5, color: INK }) : ''; }
  function trialLabel(t) { if (t === lastTxt.trial) return; lastTxt.trial = t; $('tTrial').innerHTML = t ? PX.html(t, { size: innerWidth < 600 ? 1 : 1.5, color: INK }) : ''; }
  function refreshText() { msg(...lastTxt.msg); hint(lastTxt.hint); const h = lastTxt.hud, tr = lastTxt.trial; lastTxt.hud = lastTxt.trial = null; hud(h); trialLabel(tr); }
  function flash(op = 0.9, ms = 120, color = '#fff') {
    const f = $('flash'); f.style.transition = 'none'; f.style.background = color; f.style.opacity = op;
    requestAnimationFrame(() => { f.style.transition = `opacity ${ms}ms linear`; f.style.opacity = 0; });
  }

  // ---------- input with timestamps ----------
  const now = () => performance.now();
  const evTime = e => { const ts = e && e.timeStamp; const n = now(); return ts && ts <= n + 5 && ts > n - 1000 ? ts : n; };
  const log = [];
  let waiters = [];
  let onInput = null; // game hook
  function pushInput(ev) {
    log.push(ev); if (log.length > 60) log.shift();
    if (onInput) onInput(ev);
    for (const w of waiters.slice()) if (w.filter(ev)) { waiters.splice(waiters.indexOf(w), 1); w.res(ev); }
  }
  const KEYDIR = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', KeyA: 'L', KeyD: 'R', KeyW: 'U', KeyS: 'D' };
  addEventListener('keydown', e => {
    if (e.repeat) return;
    const t = evTime(e);
    if (RX.uiKey && RX.uiKey(e)) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); pushInput({ type: 'press', t }); }
    else {
      if (/^(Key|Digit)/.test(e.code)) pushInput({ type: 'key', code: e.code, t });
      if (KEYDIR[e.code]) { e.preventDefault(); pushInput({ type: 'dir', dir: KEYDIR[e.code], t }); }
    }
  });
  canvas.addEventListener('pointerdown', e => {
    const t = evTime(e); audio();
    const r = canvas.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width * 2 - 1, ny = -((e.clientY - r.top) / r.height * 2 - 1);
    pushInput({ type: 'tap', nx, ny, t, touch: e.pointerType !== 'mouse' });
  });
  addEventListener('keydown', () => audio(), { once: true });
  const isPress = ev => ev.type === 'press' || ev.type === 'tap';
  const tapDir = ev => ev.type === 'dir' ? ev.dir : ev.type === 'tap' ? (ev.nx < -0.33 ? 'L' : ev.nx > 0.33 ? 'R' : 'U') : null;

  // ---------- async timing primitives ----------
  const ABORT = { abort: true };
  let session = 0, timers = [], cueQ = [];
  function guard(s) { if (s !== session) throw ABORT; }
  function sleep(ms) { const s = session; return new Promise((res, rej) => timers.push({ at: now() + ms, res, rej, s })); }
  // resolves with first matching input in [since, since+ms) or null
  function inputWithin(ms, filter = isPress, since = now()) {
    const s = session;
    const hit = log.find(ev => ev.t >= since && filter(ev));
    if (hit) return Promise.resolve(hit);
    return new Promise((res, rej) => {
      const w = { filter: ev => ev.t >= since && filter(ev), res: ev => { tm.dead = true; res(ev); }, rej };
      const tm = { at: since + ms, res: () => { const i = waiters.indexOf(w); if (i >= 0) waiters.splice(i, 1); res(null); }, rej, s };
      w.s = s; waiters.push(w); timers.push(tm);
    });
  }
  function waitInput(filter = isPress) { return inputWithin(1e9, filter); }
  // run fn on next frame; resolve with the time just after that frame was drawn (+ audio latency if audio cue)
  function showCue(fn, audioCue = false) { const s = session; return new Promise((res, rej) => cueQ.push({ fn, res, rej, s, audioCue })); }
  async function reaction({ delay, cue, timeout = 1500, filter = isPress, audioCue = false }) {
    const t0 = now();
    const e1 = await inputWithin(delay, filter, t0);
    if (e1) return { early: true, ev: e1 };
    const cueT = await showCue(cue, audioCue);
    const e2 = log.find(ev => ev.t >= t0 && ev.t < cueT && filter(ev));
    if (e2) return { early: true, ev: e2, rt: e2.t - cueT };
    const ev = await inputWithin(timeout, filter, cueT);
    if (!ev) return { miss: true, cueT };
    return { rt: ev.t - cueT, ev, cueT };
  }
  function abortAll() {
    session++;
    for (const t of timers) if (!t.dead) t.rej(ABORT);
    for (const w of waiters) w.rej(ABORT);
    for (const c of cueQ) c.rej(ABORT);
    timers = []; waiters = []; cueQ = [];
  }

  // ---------- main loop ----------
  let last = now(), update = null;
  function frame() {
    const t = now(), dt = Math.min(0.05, (t - last) / 1000); last = t;
    // timers
    const due = timers.filter(x => x.at <= t); timers = timers.filter(x => x.at > t);
    for (const d of due) if (!d.dead && d.s === session) d.res(null);
    const cues = cueQ; cueQ = [];
    for (const c of cues) c.fn();
    if (update) update(dt, t / 1000);
    if (sky) sky.position.set(camera.position.x, 0, camera.position.z); renderer.render(scene, camera);
    if (RX.afterRender) RX.afterRender(renderer);   // a game can draw a second view (an inset) on top
    if (cues.length) { const tt = now(); for (const c of cues) c.res(c.audioCue ? tt + outLatency() : tt); if (RX.onCueShown) RX.onCueShown(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const pts = (v, best, worst) => Math.round(clamp((v - worst) / (best - worst), 0, 1) * 1000);
  const ms = v => `${Math.round(v)} ms`;

  return {
    renderer, camera, get scene() { return scene; }, set scene(s) { scene = s; },
    mat, basic, box, cyl, sph, taper, group, sign, textTex, terrain, newScene, setCam, person,
    audio, tone, noise, sfx, say, engineLoop, v10Loop, i4Loop, finale, crowdLoop, stopLoops,
    msg, hint, hud, trialLabel, refreshText, flash, $, esc,
    now, sleep, inputWithin, waitInput, showCue, reaction, abortAll, guard, ABORT, isPress, tapDir,
    set onInput(f) { onInput = f; }, set update(f) { update = f; },
    clamp, rnd, lerp, ease, pts, ms, log,
    setSound, get soundOn() { return soundOn; }, get out() { audio(); return master; },
    games: [],
  };
})();
