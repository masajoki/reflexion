'use strict';
// ---- menu icons: one 20x20 pixel picture per game ----
// Each icon is drawn from simple shapes (rects, circles, ellipses, thick lines, polygons) in a 20x20 dot grid and
// rasterised without smoothing: a dot takes the colour of the last shape that covers its centre. The result is
// printed at the font's dot size, so the icons share the menu's pixel grid.
(() => {
  const P = {
    k: '#0b1020', K: '#000000', W: '#ffffff', L: '#c8d0da', D: '#6a7486', M: '#2e3648',
    R: '#ff2a20', r: '#a01414', Y: '#ffd23f', y: '#a8800c', O: '#ff9a52', o: '#c0602a',
    B: '#4fb0ff', b: '#1e5a9c', G: '#5cab45', g: '#2e6a28', S: '#e8a882', s: '#b8705a',
    N: '#8a5a30', n: '#5a3418', T: '#c0462f', t: '#7a2a1c', Z: '#d7e83a', U: '#5f8fc4', z: '#8a9a1a'
  };
  // shapes: each returns a test (x, y) => covers the dot centre
  const rect = (x, y, w, h) => (px, py) => px >= x && px < x + w && py >= y && py < y + h;
  const circ = (cx, cy, r) => (px, py) => (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
  const ell = (cx, cy, rx, ry) => (px, py) => ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1;
  const line = (x0, y0, x1, y1, w) => (px, py) => {
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L2));
    return (px - x0 - t * dx) ** 2 + (py - y0 - t * dy) ** 2 <= (w / 2) ** 2;
  };
  const poly = pts => (px, py) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  const dots = list => (px, py) => list.some(([x, y]) => Math.floor(px) === x && Math.floor(py) === y);

  const ICONS = {
    // F1: a red single-seater from above, nose up (front wing with white endplates, front tyres, nose, cockpit and
    // yellow helmet, sidepods with white stripes, big rear tyres, rear wing)
    f1: [
      ['D', line(5.2, 5, 9, 6.4, 0.7)], ['D', line(14.8, 5, 11, 6.4, 0.7)], ['D', line(5, 15.4, 7, 14.2, 0.7)], ['D', line(15, 15.4, 13, 14.2, 0.7)],
      ['K', rect(5.2, 0.6, 9.6, 1.5)], ['R', rect(5.2, 0.6, 1, 2.6)], ['R', rect(13.8, 0.6, 1, 2.6)],
      ['K', rect(2.6, 3.2, 2.8, 4.2)], ['K', rect(14.6, 3.2, 2.8, 4.2)],
      ['R', poly([[9.3, 1.2], [10.7, 1.2], [11.4, 7], [8.6, 7]])], ['W', rect(9.3, 1.2, 1.4, 1.2)],
      ['R', poly([[8.6, 7], [11.4, 7], [13.8, 10], [13.8, 14.6], [11.8, 17.4], [8.2, 17.4], [6.2, 14.6], [6.2, 10]])],
      ['W', line(10, 12.4, 10, 16.8, 1.1)], ['W', rect(6.2, 11.2, 0.9, 2.6)], ['W', rect(12.9, 11.2, 0.9, 2.6)],
      ['K', ell(10, 9.8, 1.3, 1.8)], ['Y', circ(10, 10.1, 0.95)],
      ['K', rect(2.2, 13, 3.2, 5)], ['K', rect(14.6, 13, 3.2, 5)],
      ['W', rect(6, 17.8, 8, 2.6)]
    ],
    // 100 m: a sprinter at maximal speed, the instant the push foot leaves the track. Drawn first as an illustration from
    // measured joint angles (Miyashiro et al. 2019; Chatzilazaridis et al. 2024: push thigh -29, shank -53, foot -21 deg
    // from vertical; swing thigh 75, knee 69, ankle 110; trunk 7 deg forward), arms from a race photo, then converted
    // to dots and cleaned by hand. One letter per dot, '.' = empty.
    sprint: [
      '....................',
      '..........nnS.......',
      '..........nSS.......',
      '.........RSSR.......',
      '.......SSSSSR..s....',
      '......SS.RRRR.s.....',
      '.....SS..RRRss......',
      '.....S...RRR........',
      '.........bbb........',
      '.........bbbbbS.....',
      '........sbbbbbSS....',
      '........sss...SS....',
      '.......sss...SSS....',
      '.......ss....SS.....',
      '......ss....SS......',
      '.....ss.....O.......',
      '....ss.......O......',
      '...oo...............',
      'WWWWWWWWWWWWWWWWWWWW',
      'TTTTTTTTTTTTTTTTTTTT'
    ],
    // swimming: front crawl, breathing with the face turned toward us (both goggles, open mouth, cap at the crown, which
    // points forward), the recovering arm arching over the head to enter ahead of it, the body under the surface seen
    // through the water (U). Breath timing from Fantozzi et al. 2022; drawn as an illustration, converted, cleaned by hand.
    swim: [
      '....................',
      '....................',
      '....................',
      '..........SSS.......',
      '.........SS.SSSS....',
      '.........SS....SSS..',
      '..........SS.....SSS',
      '..........SS..SRR..S',
      '..........SS.SSKRR..',
      '..........SS.SSSRR..',
      '.........SSSSrSKRR..',
      '....SSSSSSSSSSSRR...',
      'BWBBUUUUUUUUUBBBBBWB',
      'UUUUUUUUUUUUUUUUUUUU',
      'bbUUUUUUUUbbbbbbbbbb',
      'UUbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbb',
      'bbbbbbbbbbbbbbbbbbbb'
    ],

    // penalty: the ball (centre pentagon, the five round it, seams), shaded at the bottom right
    pk: [
      ['W', circ(10, 10, 8.6)],
      ['L', (x, y) => { const d = Math.hypot(x - 10, y - 10); return d > 7 && d <= 8.6 && (x - 10) + (y - 10) > 3; }],
      ...[0, 1, 2, 3, 4].map(k => { const a = (-90 + 72 * k) * Math.PI / 180;
        return ['L', line(10 + 2.8 * Math.cos(a), 10 + 2.8 * Math.sin(a), 10 + 5.6 * Math.cos(a), 10 + 5.6 * Math.sin(a), 0.8)]; }),
      ['M', poly([0, 1, 2, 3, 4].map(k => { const a = (-90 + 72 * k) * Math.PI / 180; return [10 + 2.9 * Math.cos(a), 10 + 2.9 * Math.sin(a)]; }))],
      ...[0, 1, 2, 3, 4].map(k => { const a = (-54 + 72 * k) * Math.PI / 180, cx = 10 + 7.8 * Math.cos(a), cy = 10 + 7.8 * Math.sin(a);
        const pent = poly([0, 1, 2, 3, 4].map(j => { const b = a + Math.PI + 72 * j * Math.PI / 180; return [cx + 2.3 * Math.cos(b), cy + 2.3 * Math.sin(b)]; }));
        return ['M', (x, y) => Math.hypot(x - 10, y - 10) <= 8.6 && pent(x, y)]; })
    ],
    // brake: the car ahead from behind, brake lights on (two tail lights and the high third light)
    brake: [
      ['M', rect(2, 15, 3, 4)], ['M', rect(15, 15, 3, 4)],
      ['L', poly([[4.5, 4], [15.5, 4], [18, 9], [2, 9]])],
      ['M', poly([[5.5, 5.2], [14.5, 5.2], [16.4, 8.6], [3.6, 8.6]])],
      ['L', rect(1, 9, 18, 6)],
      ['R', rect(7.5, 4, 5, 1)],
      ['R', rect(1.5, 10, 4.5, 2.5)], ['R', rect(14, 10, 4.5, 2.5)],
      ['Y', dots([[2, 10], [14, 10]])],
      ['W', rect(8, 11.5, 4, 2)],
      ['D', rect(1, 14, 18, 1.5)]
    ],
    // ruler drop: the yellow ruler, cm marks down its edge, falling (speed lines above)
    ruler: [
      ['L', rect(5, 0, 1, 5)], ['L', rect(15, 1, 1, 4)], ['D', rect(5, 6, 1, 2)], ['D', rect(15, 6, 1, 2)],
      ['Y', rect(8, 2, 5, 18)], ['y', rect(12, 2, 1, 18)],
      ['n', (x, y) => x >= 8 && y >= 3 && Math.floor(y) % 2 === 1 && x < (Math.floor(y) % 4 === 3 ? 11 : 10)]
    ],
    // quick draw: a revolver, side on, firing (muzzle flash)
    draw: [
      ['L', rect(7, 5.5, 9, 2.2)], ['W', rect(7, 5.5, 9, 0.8)], ['L', rect(15, 4.5, 1, 1)],   // barrel, front sight
      ['D', rect(5, 5, 5, 4.5)], ['M', rect(5, 6.8, 5, 0.6)],     // frame and cylinder
      ['D', rect(4, 3.8, 1.6, 2)],                                 // hammer
      ['N', poly([[4.6, 9], [8.6, 9], [7.4, 17], [2.6, 16.2]])], ['n', poly([[2.6, 16.2], [7.4, 17], [7.5, 16.2], [2.8, 15.4]])],
      ['D', circ(9.5, 11, 2)], ['k', circ(9.5, 10.8, 1.1)], ['D', rect(9, 9.5, 1, 2)],   // trigger guard, trigger
      ['O', poly([[16, 6.6], [19.5, 3.5], [18.2, 6.6], [20, 7.8], [18, 8.6], [19.4, 11], [16, 8.2]])],
      ['Y', poly([[16, 6], [18, 5.4], [17.2, 6.8], [18.4, 8.6], [16, 8]])]
    ],
    // slip: a boxing glove punching (motion lines behind it)
    box: [
      ['L', rect(0, 8, 2.5, 1)], ['L', rect(0, 11, 2, 1)], ['L', rect(0, 14, 2.5, 1)],
      ['W', poly([[3.5, 7.5], [8, 6.5], [8.5, 15.5], [4, 15]])], ['L', rect(3.5, 7, 1, 8.5)],
      ['R', ell(12.6, 10, 6.4, 6.2)],
      ['r', ell(10.5, 14, 3.6, 1.6)], ['R', ell(10.8, 13.2, 3.4, 1.4)],                  // thumb along the fist
      ['W', dots([[12, 5], [13, 5], [14, 5], [16, 6]])],
      ['r', dots([[18, 12], [17, 14], [15, 15]])]
    ],
    // ball drop: a tennis ball falling (speed lines above it, its shadow on the floor)
    balls: [
      ['L', rect(6, 0, 1, 4)], ['L', rect(10, 0, 1, 3)], ['L', rect(14, 0, 1, 4)],
      ['D', ell(10.5, 18.6, 4, 0.9)],
      ['Z', circ(10.5, 10.5, 5.4)],
      ['W', (x, y) => { const d = Math.hypot(x - 4.6, y - 10.5); return d > 4.7 && d < 5.7 && Math.hypot(x - 10.5, y - 10.5) < 5.4; }],
      ['W', (x, y) => { const d = Math.hypot(x - 16.4, y - 10.5); return d > 4.7 && d < 5.7 && Math.hypot(x - 10.5, y - 10.5) < 5.4; }],
      ['z', (x, y) => Math.hypot(x - 10.5, y - 10.5) < 5.4 && Math.hypot(x - 9, y - 9) > 5.8]
    ],
    // shirahadori: a katana, corded grip (white diamonds on black), gold guard, curved blade with its bright edge
    blade: [
      ['y', circ(2, 18, 1.3)],                                                                     // pommel cap
      ['M', line(2.4, 17.6, 6.8, 13.2, 2.8)],                                                     // grip
      ['W', dots([[3, 16], [4, 15], [5, 14], [6, 13]])], ['L', dots([[2, 17], [4, 16], [5, 15], [6, 14]])],
      ['Y', line(5.6, 11.6, 9, 15, 1.8)], ['y', line(6.4, 12.4, 8.2, 14.2, 0.6)],                 // guard (tsuba)
      ['Y', line(8.2, 12.2, 9, 11.4, 1.8)],                                                        // collar (habaki)
      ['L', poly([[8.6, 10.4], [12.6, 6.8], [16, 3.6], [18.8, 0.6], [17.6, 3.6], [14.2, 8], [10.2, 12]])],   // blade, with a gentle curve
      ['W', poly([[10.2, 12], [14.2, 8], [17.6, 3.6], [18.8, 0.6], [17.9, 3.9], [14.6, 8.4], [10.8, 12.4]])]  // cutting edge
    ]
  };

  const N = 20, cache = {};
  // the icon for a game id as a data URL, or '' when there is none
  RX.icon = id => {
    if (!ICONS[id]) return '';
    if (cache[id]) return cache[id];
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let col = null;
      if (typeof ICONS[id][0] === 'string') { const ch = ICONS[id][y][x]; col = ch === '.' ? null : P[ch]; }   // drawn dot by dot
      else for (const [k, hit] of ICONS[id]) if (hit(x + 0.5, y + 0.5)) col = P[k];
      if (col) { const i = (y * N + x) * 4, v = parseInt(col.slice(1), 16); img.data.set([v >> 16, (v >> 8) & 255, v & 255, 255], i); }
    }
    g.putImageData(img, 0, 0);
    return (cache[id] = c.toDataURL());
  };
  RX.ICON_DOTS = N;
})();
