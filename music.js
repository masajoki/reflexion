// refleXion Games: short original jingles, one for each event, played at the end of a game.
// Lo-fi: square lead + a third below, triangle bass, through a 4-bit crusher and a dull low-pass, with a little
// tape wobble. A poor result gets the shared 'over' phrase; the end of ALL 10 IN A ROW gets 'all'.
(() => {
  const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const midi = s => { const m = /^([A-G]#?)(\d)$/.exec(s); return 12 * (+m[2] + 1) + PC[m[1]]; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const MAJ = [0, 2, 4, 5, 7, 9, 11];
  // a diatonic third below, in the jingle's key (notes outside the key get a plain minor third)
  const third = (m, key) => {
    const rel = ((m - key) % 12 + 12) % 12, i = MAJ.indexOf(rel);
    if (i < 0) return m - 3;
    const j = i - 2; return m - rel + (j >= 0 ? MAJ[j] : MAJ[j + 7] - 12);
  };
  const parse = s => s.split(',').map(t => { const [n, l] = t.trim().split(' '); return [midi(n), +l]; });
  // key, melody ("note steps"), bass, seconds per step, harmony on/off
  const J = {
    // LIGHTS OUT: three gear changes, each run starting higher, then flat out
    f1: ['G', 'G4 1, B4 1, D5 1, G5 1, A4 1, C5 1, E5 1, A5 1, B4 1, D5 1, F#5 1, B5 1, D6 4, G6 6', 'G2 4, A2 4, B2 4, D3 4, G2 6', 0.065],
    // 100M START: footsteps getting quicker, then the dip at the line
    sprint: ['E', 'E5 2, E5 2, E5 1, E5 1, G#5 1, B5 1, E6 4, B5 1, E6 5', 'E3 2, B2 2, E3 1, B2 1, E3 2, A2 4, B2 1, E3 5', 0.085],
    // TAKE YOUR MARKS: smooth rolling waves, each crest higher, gliding in to the wall
    swim: ['F', 'F4 1, A4 1, C5 1, F5 1, A5 2, G5 1, F5 1, D5 1, F5 1, A#5 1, D6 2, C6 1, A#5 1, A5 2, C6 2, F6 6', 'F2 6, A#2 8, C3 5, F2 6', 0.075],
    // PENALTY SAVE: a terrace chant
    pk: ['D', 'D5 2, D5 1, D5 1, F#5 2, A5 2, B5 1, A5 1, F#5 2, A5 2, D6 6', 'D3 4, D3 4, G2 4, A2 2, D3 6', 0.09],
    // BRAKE!: two-tone horn, a run down like the skid, stopped
    brake: ['A', 'A5 2, E5 2, A5 2, E5 2, C#6 1, B5 1, A5 1, G#5 1, A5 6', 'A2 4, A2 4, E3 4, A2 6', 0.085],
    // RULER DROP: it falls a whole octave, and you catch it
    ruler: ['C', 'C6 1, A5 1, F5 1, D5 1, B4 1, G4 1, E4 1, C4 1, G4 2, C5 6', 'C3 4, G2 4, G2 2, C3 6', 0.07, false],
    // QUICK DRAW: a lone trumpet over open fifths, out west
    draw: ['G', 'D5 1, G5 1, D5 1, G5 1, A5 4, B5 2, A5 2, G5 6', 'G2 4, D3 4, D3 4, G2 6', 0.1, false],
    // SLIP!: ding-ding, then a flurry
    box: ['D#', 'D#6 2, D#6 2, A#4 1, D#5 1, G5 1, A#5 1, G5 1, A#5 1, D#6 6', 'D#3 4, D#3 2, G#2 2, A#2 4, D#3 6', 0.085],
    // BALL DROP: a ball bouncing higher, caught at the top
    balls: ['G', 'G5 1, D5 1, G5 1, D5 1, B5 1, G5 1, B5 1, G5 1, D6 4, B5 1, G6 5', 'G2 4, G2 4, D3 4, G2 6', 0.08],
    // SHIRAHADORI: a five-note (pentatonic) phrase, plain, no harmony
    blade: ['G', 'E5 1, D5 1, B4 1, A4 1, G4 2, A4 1, B4 1, D5 2, E5 2, G5 6', 'G2 6, C3 4, D3 2, G2 6', 0.1, false],
    // the end of ALL 10 IN A ROW
    all: ['C', 'G4 1, C5 1, E5 1, G5 1, C6 2, G5 1, C6 1, E6 4, D6 1, C6 1, B5 1, C6 1, D6 2, B5 2, C6 8', 'C3 12, G2 8, C3 8', 0.085],
    // a poor result: falls, then still comes home
    over: ['C', 'G5 1, E5 1, C5 2, D5 2, B4 2, C5 5', 'C3 4, G2 4, C3 5', 0.11],
  };
  // 4-bit crusher -> dull low-pass -> level -> master (so SOUND OFF silences it too). The crusher sees the full-size
  // signal; the jingle is turned down only after it, so quiet notes aren't crushed to nothing.
  function chain(a) {
    const ws = a.createWaveShaper(), n = 1024, curve = new Float32Array(n), lv = 8;
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curve[i] = Math.round(x * lv) / lv; }
    ws.curve = curve;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.5;
    const lvl = a.createGain(); lvl.gain.value = 0.2;
    ws.connect(lp); lp.connect(lvl); lvl.connect(RX.out);
    return ws;
  }
  function play(name) {
    const a = RX.audio(), j = J[name]; if (!a || !j) return;
    const [keyName, mel, bass, st, harm = true] = j, key = PC[keyName], t0 = a.currentTime + 0.05;
    const out = a.createGain(); out.gain.value = 1; out.connect(chain(a));
    const wob = a.createOscillator(), wg = a.createGain(); wob.frequency.value = 0.7; wg.gain.value = 9;   // tape wobble, cents
    wob.connect(wg);
    const notes = parse(mel), total = notes.reduce((s, n) => s + n[1], 0) * st;
    const note = (type, f, t, d, vol) => {
      const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; wg.connect(o.detune);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
      g.gain.setValueAtTime(vol, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
    };
    let t = t0;
    for (const [m, l] of notes) {
      const d = l * st * (l > 3 ? 1 : 0.85);
      note('square', hz(m), t, d, 0.22);
      if (harm) note('square', hz(third(m, key)), t, d, 0.1);
      t += l * st;
    }
    t = t0;
    for (const [m, l] of parse(bass)) { note('triangle', hz(m), t, l * st * 0.95, 0.6); t += l * st; }
    wob.start(t0); wob.stop(t0 + total + 0.1);
  }
  RX.jingle = play;
})();
