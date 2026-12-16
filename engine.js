'use strict';
// Random numbers straight from the browser's crypto source, so every visit gets a fresh order
// (some hosting pages make Math.random repeat the same sequence on every load).
if (self.crypto && crypto.getRandomValues) {
  const buf = new Uint32Array(256); let i = 256;
  Math.random = () => { if (i >= 256) { crypto.getRandomValues(buf); i = 0; } return buf[i++] / 4294967296; };
}
// ---- REFLEXION engine: low-res flat-shaded three.js, input with timestamps, sound, async game API ----
const RX = (() => {
  const canvas = document.getElementById('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  const INTERNAL_H = 216;
  let scene = new THREE.Scene();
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
    while (camera.children.length) camera.remove(camera.children[0]);
    camera.rotation.set(0, 0, 0); camera.up.set(0, 1, 0);
    scene.add(camera);
    const top = new THREE.Color(o.skyTop ?? 0x2a6fdb), hz = new THREE.Color(o.skyHz ?? 0xbfe3ff);
    const skyGeo = new THREE.SphereGeometry(700, 16, 12), sc = [];
    const p = skyGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getY(i) / 700); const c = hz.clone().lerp(top, Math.pow(t, 0.6)); sc.push(c.r, c.g, c.b); }
    skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    scene.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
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
    const head = box(0.2, 0.24, 0.22, C.skin, 0, 0.13, 0, neck);
    box(0.22, 0.08, 0.24, C.hair, 0, 0.26, -0.01, neck);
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
    const [lSh, lEl] = limb(spine, -0.25, 0.52, 0.3, 0.28, 0.1, C.arms ?? C.shirt, C.skin, C.glove ?? C.skin, 0.09);
    const [rSh, rEl] = limb(spine, 0.25, 0.52, 0.3, 0.28, 0.1, C.arms ?? C.shirt, C.skin, C.glove ?? C.skin, 0.09);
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
  function audio() {
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination); }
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
  // ---------- retro speech: a tiny formant synthesizer with a crunchy early-80s arcade voice ----------
  // phoneme: [F1, F2, F3, voicing, noise, noise centre Hz, ms]; F = 0 keeps the previous formants
  const PH = {
    AA: [730, 1090, 2440, 1, 0, 0, 120], AO: [570, 840, 2410, 1, 0, 0, 120], AE: [660, 1720, 2410, 1, 0, 0, 110],
    EH: [530, 1840, 2480, 1, 0, 0, 100], IY: [270, 2290, 3010, 1, 0, 0, 110], IH: [390, 1990, 2550, 1, 0, 0, 80],
    UW: [300, 870, 2240, 1, 0, 0, 120], AH: [640, 1190, 2390, 1, 0, 0, 90], ER: [490, 1350, 1690, 1, 0, 0, 120],
    N: [280, 1700, 2600, 0.45, 0, 0, 70], M: [280, 1100, 2400, 0.4, 0, 0, 70], R: [310, 1060, 1380, 0.8, 0, 0, 70],
    Y: [260, 2070, 3020, 0.7, 0, 0, 50], W: [300, 610, 2200, 0.7, 0, 0, 60], L: [360, 1300, 2900, 0.7, 0, 0, 60],
    S: [0, 0, 0, 0, 0.55, 5500, 120], SH: [0, 0, 0, 0, 0.55, 2800, 120], F: [0, 0, 0, 0, 0.3, 4500, 100],
    TH: [0, 0, 0, 0, 0.25, 4000, 90], V: [0, 0, 0, 0.35, 0.2, 3500, 70], Z: [0, 0, 0, 0.35, 0.4, 5000, 90],
    _: [0, 0, 0, 0, 0, 0, 55],                                            // silence: a stop's closure
    TB: [0, 0, 0, 0, 0.75, 4200, 30], KB: [0, 0, 0, 0, 0.75, 1900, 40], PB: [0, 0, 0, 0, 0.5, 1200, 25],
    BB: [0, 0, 0, 0.3, 0.3, 900, 22], DB: [0, 0, 0, 0.3, 0.35, 3000, 22],
  };
  const WORDS = {
    'ON YOUR MARKS': 'AA:130 N Y:40 AO:120 R M AA:150 R _ KB S:150',
    'SET': 'S:140 EH:150 _:60 TB',
    'TAKE YOUR MARKS': '_:20 TB EH:90 IY:90 _ KB Y:40 AO:110 R M AA:150 R _ KB S:150',
    'BOX': 'BB AA:200 _ KB S:170',
    'DOWN': 'DB AA:120 UW:130 N:110',
    'ROUND': 'R:80 AA:110 UW:110 N _:40 DB', 'ONE': 'W AH:130 N:110', 'TWO': '_:20 TB UW:220', 'THREE': 'TH R:60 IY:200',
    'FOUR': 'F AO:150 R:110', 'FIVE': 'F AA:130 IY:110 V:90', 'SIX': 'S IH:110 _ KB S:140', 'SEVEN': 'S EH:100 V AH:60 N:90',
  };
  let crushCurve = null;
  function say(text, vol = 0.9, a = audio(), dest = master) {   // a / dest: another context (offline rendering)
    if (!a) return;
    const seq = [];
    const clean = text.toUpperCase().replace(/[^A-Z ]/g, '').trim();
    for (const w of WORDS[clean] ? [clean] : clean.split(' ').filter(Boolean)) {   // a whole phrase, or word by word
      const p = WORDS[w]; if (!p) continue;
      if (seq.length) seq.push(['_', 50]);
      for (const tok of p.split(' ')) { const [k, ms] = tok.split(':'); seq.push([k, ms ? +ms : PH[k][6]]); }
    }
    if (!seq.length) return;
    const total = seq.reduce((s, x) => s + x[1], 0) / 1000, t0 = a.currentTime + 0.02;
    if (!crushCurve) { crushCurve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; crushCurve[i] = Math.round(x * 7) / 7; } }   // 4-bit grit
    const crush = a.createWaveShaper(); crush.curve = crushCurve;
    const pre = a.createGain(); pre.gain.value = 2.2;                        // drive into the crusher
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600;
    const out = a.createGain(); out.gain.value = vol * 0.3;
    pre.connect(crush); crush.connect(lp); lp.connect(out); out.connect(dest);
    // voiced source through three formant resonators
    const src = a.createOscillator(); src.type = 'sawtooth';
    src.frequency.setValueAtTime(128, t0); src.frequency.linearRampToValueAtTime(92, t0 + total);   // a falling, announcer pitch
    const vg = a.createGain(); vg.gain.value = 0;
    const fs = [[1, 7], [0.55, 11], [0.28, 14]].map(([g, q]) => { const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; const gg = a.createGain(); gg.gain.value = g * 3; src.connect(f); f.connect(gg); gg.connect(vg); return f; });
    vg.connect(pre);
    // noise source for s, f, sh and the stop bursts
    const nb = a.createBuffer(1, a.sampleRate, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const ns = a.createBufferSource(); ns.buffer = nb; ns.loop = true;
    const nf = a.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 1.6;
    const ng = a.createGain(); ng.gain.value = 0;
    ns.connect(nf); nf.connect(ng); ng.connect(pre);
    let t = t0, F = [500, 1500, 2500];
    fs.forEach((f, i) => f.frequency.setValueAtTime(F[i], t0));
    for (const [k, ms] of seq) {
      const [f1, f2, f3, v, n, nc] = PH[k], d = ms / 1000, glide = Math.min(0.04, d * 0.45);
      if (f1) { const P = F; F = [f1, f2, f3]; fs.forEach((f, i) => { f.frequency.setValueAtTime(P[i], t); f.frequency.linearRampToValueAtTime(F[i], t + glide); }); }
      vg.gain.setTargetAtTime(v, t, 0.012);
      ng.gain.setTargetAtTime(n, t, 0.006);
      if (nc) nf.frequency.setValueAtTime(nc, t);
      t += d;
    }
    vg.gain.setTargetAtTime(0, t, 0.02); ng.gain.setTargetAtTime(0, t, 0.01);
    src.start(t0); ns.start(t0); src.stop(t + 0.15); ns.stop(t + 0.15);
    return total;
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
    renderer.render(scene, camera);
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
    audio, tone, noise, sfx, say, engineLoop, crowdLoop, stopLoops,
    msg, hint, hud, trialLabel, refreshText, flash, $, esc,
    now, sleep, inputWithin, waitInput, showCue, reaction, abortAll, guard, ABORT, isPress, tapDir,
    set onInput(f) { onInput = f; }, set update(f) { update = f; },
    clamp, rnd, lerp, ease, pts, ms, log,
    games: [],
  };
})();
