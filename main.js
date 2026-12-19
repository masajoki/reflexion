'use strict';
// ---- menu / intro / result flow (all text drawn with the PX bitmap font) ----
{
  const { $ } = RX;
  const T = PX.html;
  // Hard Drivin' attract-screen colours: yellow body text, white headings, cyan prompts
  const NG = RX.games.length, WORD = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  const C = { ink: '#f6e33a', white: '#ffffff', hot: '#f6e33a', dim: '#b0a24a', blue: '#4fd8e0', red: '#ff6a50', dark: '#101408' };
  const KEY = 'reflexArcade.v1';
  let best = {};
  try { best = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { best = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(best)); } catch (e) { } };
  // every play's result, per game, for BEST / WORST / AVERAGE (fouls don't count)
  const HKEY = 'reflexArcade.hist.v1';
  const ALL = '_all';   // records of whole ALL-10 runs, kept apart from the single games
  let hist = {};
  try { hist = JSON.parse(localStorage.getItem(HKEY) || '{}') || {}; } catch (e) { hist = {}; }
  const saveHist = () => { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) { } };
  // read a result's headline: times and centimetres (lower is better), scores out of 5 and counts (higher is better)
  const parseBig = big => {
    let m;
    if ((m = /^([\d.]+)s$/.exec(big))) return { v: +m[1], kind: 's' };
    if ((m = /^([\d.]+) cm$/.exec(big))) return { v: +m[1], kind: 'cm' };
    if ((m = /^(\d+)\/(\d+)$/.exec(big))) return { v: +m[1], kind: '/' + m[2] };
    if ((m = /^(\d+)$/.exec(big))) return { v: +m[1], kind: 'n' };
    return null;
  };
  const fmt = (v, kind, avg) => kind === 's' ? v.toFixed(3) + 's' : kind === 'cm' ? v.toFixed(1) + ' cm'
    : (avg ? v.toFixed(1) : String(v)) + (kind === 'n' ? '' : kind);
  function stats(id) {
    const h = hist[id]; if (!h || !h.vals.length) return null;
    const low = h.kind === 's' || h.kind === 'cm', vs = h.vals;
    let b = low ? Math.min(...vs) : Math.max(...vs);
    const w = low ? Math.max(...vs) : Math.min(...vs), a = vs.reduce((x, y) => x + y, 0) / vs.length;
    const old = best[id] && parseBig(best[id].big);                 // a best from before the history was kept
    if (old && old.kind === h.kind) b = low ? Math.min(b, old.v) : Math.max(b, old.v);
    return { best: fmt(b, h.kind), worst: fmt(w, h.kind), avg: fmt(a, h.kind, true), n: vs.length };
  }
  function record(id, res) {
    const p = parseBig(res.big); if (!p) return;
    const h = hist[id] && hist[id].kind === p.kind ? hist[id] : (hist[id] = { kind: p.kind, vals: [] });
    if (!h.pts) h.pts = [];                                     // scores, kept from when this was added (older plays have none)
    if (!h.at) h.at = [];                                       // when each play was (ms since 1970), likewise
    h.vals.push(p.v); h.pts.push(res.points || 0); h.at.push(Date.now());
    for (const k of ['vals', 'pts', 'at']) if (h[k].length > 200) h[k].shift();   // the last 200 plays per game
    saveHist();
  }
  // a history chart: the last plays left to right, up is always better (times and cm are drawn upside down),
  // dotted line at the best, the latest play marked
  function chart(vals, low, w, color, sel = -1) {
    const H = 64, cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = H * dpr;
    const c = cv.getContext('2d'); c.scale(dpr, dpr); c.imageSmoothingEnabled = false;
    c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(0, 0, w, H);
    let lo = Math.min(...vals), hi = Math.max(...vals); if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
    const pad = 6, X = i => vals.length < 2 ? w / 2 : pad + i * (w - 2 * pad) / (vals.length - 1);
    const Y = v => { const u = (v - lo) / (hi - lo); return pad + (low ? u : 1 - u) * (H - 2 * pad); };
    const b = low ? lo : hi;
    c.fillStyle = '#ffffff'; for (let x = 0; x < w; x += 6) c.fillRect(x, Math.round(Y(b)), 3, 1);
    c.strokeStyle = color; c.lineWidth = 2; c.beginPath();
    vals.forEach((v, i) => { const x = Math.round(X(i)), y = Math.round(Y(v)); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    c.fillStyle = color; vals.forEach((v, i) => c.fillRect(Math.round(X(i)) - 2, Math.round(Y(v)) - 2, 4, 4));
    const L = vals.length - 1; c.fillStyle = '#ffffff'; c.fillRect(Math.round(X(L)) - 4, Math.round(Y(vals[L])) - 4, 8, 8);
    c.fillStyle = color; c.fillRect(Math.round(X(L)) - 2, Math.round(Y(vals[L])) - 2, 4, 4);
    if (sel >= 0) {                                             // the tapped play: a ring and a line down to it
      const x = Math.round(X(sel)), y = Math.round(Y(vals[sel]));
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, 0, 1, H);
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.strokeRect(x - 5, y - 5, 10, 10);
    }
    return cv.toDataURL();
  }
  const charts = [];   // what each chart on screen shows, for the tap readout
  function history(id, w, scoreOnly) {
    const h = hist[id]; if (!h || !h.vals.length) return '';
    const N = 50;
    let out = '';
    // scores only: on a time chart one very slow play squashes all the fast ones together; points are capped 0-1000
    const ps = scoreOnly ? h.vals : h.pts || [];
    if (ps.length > 1) {
      // every list ends at the latest play, so they line up from the end (plays from before dates were kept have none)
      const vals = ps.slice(-N), at = h.at || [], ats = vals.map((_, j) => at[at.length - vals.length + j] ?? null);
      const k = charts.push({ vals, ats, w }) - 1;
      out += T(`SCORE  LAST ${vals.length} PLAYS  (TAP A POINT)`, { color: C.dim, width: w })
        + `<img class="chart" data-k="${k}" alt="Score history" src="${chart(vals, false, w, C.blue)}" style="width:${w}px;height:64px">`
        + `<div class="tip"></div>`;
    }
    return out ? `<div class="hist" hidden>${out}</div>` : '';
  }
  // the charts stay hidden until HISTORY is pressed
  const HBTN = '<button class="sm histBtn" type="button" aria-label="History"></button>';
  function wireHistory(root) {
    const b = root.querySelector('.histBtn'), box = root.querySelector('.hist'); if (!b) return;
    if (!box) { b.remove(); return; }
    btn(b, 'HISTORY');
    // tap a point: date, time and score under the chart
    box.querySelectorAll('img.chart').forEach(img => {
      const d = charts[+img.dataset.k], tip = img.nextElementSibling;
      img.onpointerdown = e => {
        e.preventDefault();
        const r = img.getBoundingClientRect(), n = d.vals.length, pad = 6;
        const i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width * d.w - pad) / (d.w - 2 * pad) * (n - 1))));
        img.src = chart(d.vals, false, d.w, C.blue, i);
        const t = d.ats[i], z = v => String(v).padStart(2, '0'), dt = t ? new Date(t) : null;
        const when = dt ? `${dt.getFullYear()}-${z(dt.getMonth() + 1)}-${z(dt.getDate())} ${z(dt.getHours())}:${z(dt.getMinutes())}` : 'NO DATE';
        tip.innerHTML = T(`${when}   SCORE ${d.vals[i]}`, { color: C.white, width: d.w });
      };
    });
    b.onclick = () => { box.hidden = !box.hidden; btn(b, box.hidden ? 'HISTORY' : 'HIDE HISTORY'); if (!box.hidden) box.scrollIntoView({ block: 'nearest' }); };
  }
  function resetRecords(id) {
    if (id) { delete best[id]; delete hist[id]; } else { best = {}; hist = {}; }
    save(); saveHist();
  }
  // share a result: the phone's share sheet where there is one, otherwise a post on X
  const SITE = 'https://reflexion.jokijoki.com';
  function shareBtn(el, text) {
    btn(el, 'SHARE');
    el.onclick = async () => {
      RX.audio();
      const full = `${text}\n#refleXionGames`;
      if (navigator.share) { try { await navigator.share({ text: full, url: SITE }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      const u = `https://x.com/intent/post?text=${encodeURIComponent(full)}&url=${encodeURIComponent(SITE)}`;
      const w = window.open(u, '_blank', 'noopener');
      if (!w) { try { await navigator.clipboard.writeText(`${full}\n${SITE}`); btn(el, 'COPIED'); setTimeout(() => btn(el, 'SHARE'), 1500); } catch (e) { } }
    };
  }
  // a reset needs a second press: the first one asks
  function armReset(el, label, onReset) {
    let armed = false;
    btn(el, label);
    el.onclick = () => {
      if (!armed) { armed = true; btn(el, 'SURE? PRESS AGAIN'); setTimeout(() => { if (armed) { armed = false; btn(el, label); } }, 3000); return; }
      armed = false; onReset();
    };
  }

  const panels = ['menu', 'intro', 'result', 'deca', 'confirm'];
  const show = id => { panels.forEach(p => $(p).classList.toggle('on', p === id)); };
  const hudOn = on => { $('top').hidden = !on; if (!on) { RX.msg(''); RX.hint(''); RX.hud(''); RX.trialLabel(''); } };
  const cardW = id => Math.max(200, $(id).querySelector('.card').clientWidth - 48);
  const btn = (el, label, pri, size) => { el.innerHTML = T(label, { color: pri ? C.dark : C.ink, shadow: pri ? false : undefined, ...(size ? { size } : {}) }); el.setAttribute('aria-label', label); };

  let deca = null;      // {results:[]}
  let current = null;   // game
  let uiAction = null;  // what SPACE does on a panel
  let redraw = null;    // re-render the open panel after a resize

  RX.uiKey = e => {
    if (!uiAction) return false;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); const f = uiAction; uiAction = null; RX.audio(); f(); return true; }
    if (e.code === 'Escape') { e.preventDefault(); toMenu(); return true; }
    return false;
  };
  addEventListener('keydown', e => { if (e.code === 'Escape' && !uiAction && current) toMenu(); });
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { redraw && redraw(); RX.refreshText && RX.refreshText(); }, 150); });

  btn($('quit'), 'MENU');
  btn($('backBtn'), 'MENU');
  btn($('dMenu'), 'MENU', true, 2);

  function renderMenu() {
    show('menu');
    // logo: refle + big red X (after the X Games); then "ion" and GAMES on a white label, all on one baseline
    {
      const u = PX.unit(), w = cardW('menu'), XS = 1.8, SM = 0.5;
      const need = PX.measure('refle') + PX.measure('ion') + PX.measure('X') * XS + PX.measure('GAMES') * SM + 8;
      const k = Math.max(1, Math.min(Math.round(3.2 * u), Math.floor(w * 0.8 / need)));
      // letters end on dot row 8 of each text image (below are descender space and the shadow),
      // so pull every piece down by those 3 dots at its own size: then the letters themselves share one baseline
      const P = (t, f, c, sh) => T(t, { size: k * f / u, color: c, shadow: sh });
      const B = (t, f, c) => P(t, f, c).replace('<img ', `<img style="margin-bottom:-${3 * Math.max(1, Math.round(k * f))}px" `);
      $('mTitle').innerHTML = `<div class="logo">${B('refle', 1, C.white)}${B('X', XS, C.red)}`
        + `${B('ion', 1, C.white)}<span class="games">${P('GAMES', SM, C.dark, false)}</span></div>`;
    }
    const gw = cardW('menu'), cols = Math.max(1, Math.floor((gw + 10) / 180)), IC = RX.ICON_DOTS * Math.min(3, PX.unit()), tw = Math.floor((gw - (cols - 1) * 10) / cols) - 28;
    $('grid').innerHTML = RX.games.map((g, i) => {
      const b = best[g.id];
      return `<button class="g" type="button" data-i="${i}" aria-label="${g.title}"><span class="sw" style="background:${g.color}"></span>`
        + `<span class="top">${RX.icon(g.id) ? `<img class="ic" src="${RX.icon(g.id)}" width="${IC}" height="${IC}" alt="">` : ''}${T(String(i + 1).padStart(2, '0'), { color: C.dim })}</span>` + T(g.title, { color: C.white, width: tw })
        + `<span class="be">${b ? T('BEST ' + b.big, { color: C.hot, width: tw }) : ''}</span></button>`;
    }).join('');
    btn($('decaBtn'), `ALL ${NG} IN A ROW`, true);
    $('credit').innerHTML = T('3D PEOPLE: QUATERNIUS (CC0, POLY.PIZZA)', { color: C.dim, width: gw });
    $('decaBest').innerHTML = best[ALL] ? T(`BEST TOTAL ${best[ALL].points}`, { color: C.hot }) : '';
    const sLabel = () => btn($('soundBtn'), RX.soundOn ? 'SOUND ON' : 'SOUND OFF');
    sLabel(); $('soundBtn').onclick = () => { RX.setSound(!RX.soundOn); RX.audio(); sLabel(); };
    btn($('resetAll'), 'RESET ALL RECORDS'); $('resetAll').onclick = () => { RX.audio(); renderConfirm(); };
    redraw = renderMenu;
  }
  // confirmation screen before wiping every record
  function renderConfirm() {
    show('confirm');
    const w = cardW('confirm');
    $('cTitle').innerHTML = T('RESET ALL RECORDS?', { size: 2.5, color: C.white, width: w });
    $('cText').innerHTML = T('Every best and every score will be deleted.', { color: C.ink, width: w });
    btn($('cYes'), 'RESET', true, 2); btn($('cNo'), 'CANCEL');
    $('cYes').onclick = () => { RX.audio(); resetRecords(); show('menu'); renderMenu(); };
    $('cNo').onclick = () => { RX.audio(); show('menu'); renderMenu(); };
    redraw = renderConfirm;
  }
  $('grid').addEventListener('click', e => { const b = e.target.closest('.g'); if (b) { RX.audio(); deca = null; openGame(+b.dataset.i); } });
  $('decaBtn').addEventListener('click', () => { RX.audio(); deca = { results: [] }; openGame(0); });
  $('quit').addEventListener('click', () => toMenu());
  $('backBtn').addEventListener('click', () => toMenu());
  $('dMenu').addEventListener('click', () => toMenu());

  function attract() {
    RX.abortAll(); RX.stopLoops();
    const g = RX.games[0]; g.build();
    RX.update = (dt, t) => { g.attract ? g.attract(dt, t) : g.update && g.update(dt, t); };
  }

  function toMenu() {
    RX.abortAll(); RX.stopLoops(); current = null; deca = null; uiAction = null;
    hudOn(false); renderMenu(); attract();
  }

  function renderIntro(i) {
    const g = RX.games[i];
    show('intro');
    const w = cardW('intro');
    $('iTitle').innerHTML = T((deca ? `${i + 1}/${NG}  ` : '') + g.title, { size: 2.5, color: C.white, width: w });
    $('iHow').innerHTML = T(g.how, { color: C.ink, width: w });
    $('iKeys').innerHTML = T(g.keys, { color: C.blue, width: w });
    btn($('goBtn'), 'START', true, 2);
    redraw = () => renderIntro(i);
  }
  function openGame(i) {
    const g = RX.games[i]; current = g;
    RX.abortAll(); RX.stopLoops(); hudOn(false);
    g.build();
    RX.update = (dt, t) => g.update && g.update(dt, t);
    renderIntro(i);
    $('goBtn').onclick = () => { RX.audio(); start(i); };
    uiAction = () => start(i);
    setTimeout(() => $('goBtn').focus({ preventScroll: true }), 30);
  }

  async function start(i) {
    const g = RX.games[i]; uiAction = null; redraw = null;
    show(null); hudOn(true);
    $('tTitle').innerHTML = T(g.title, { size: innerWidth < 600 ? 1 : 1.5, color: C.ink });
    RX.abortAll();
    let res;
    try { res = await g.run(); }
    catch (e) { if (e !== RX.ABORT) console.error(e); return; }
    finish(i, res);
  }

  function renderResult(i, res, prev, nb) {
    charts.length = 0;
    show('result');
    const g = RX.games[i], w = cardW('result');
    const short = innerHeight < 520;                             // landscape phone: smaller headline so the records fit
    $('rTitle').innerHTML = T(g.title, { size: short ? 1.5 : 2, color: C.white, width: w });
    $('rBig').innerHTML = T(res.big, { size: short ? 3 : 5, color: C.hot, width: w, fit: true }) + T(res.label || '', { color: C.dim });
    $('rPts').innerHTML = T(`SCORE ${res.points}`, { size: 1.5, color: C.white, width: w }) + (nb ? T('NEW BEST!', { color: '#7dff8a' }) : '');
    const st = deca ? null : stats(g.id);
    const sl = st ? [`BEST    ${st.best}`, `WORST   ${st.worst}`, `AVERAGE ${st.avg}  (${st.n} ${st.n === 1 ? 'PLAY' : 'PLAYS'})`] : [];
    if (deca) { const tot = deca.results.reduce((a, r) => a + (r ? r.points : 0), 0); sl.push(`RUN TOTAL ${tot}  AFTER ${i + 1}/${NG}`); }
    // records, then a small RESET under them (away from the buttons you press every time)
    $('rLines').innerHTML = sl.map(l => T(l, { color: C.white, width: w })).join('')
      + (res.lines || []).filter(Boolean).map(l => T(l, { color: C.ink, width: w })).join('')
      + (st ? `<div class="smrow">${HBTN}<button id="rr" class="sm" type="button"></button></div>` + history(g.id, w) : '');
    wireHistory($('rLines'));
    // the buttons stay on screen at the bottom of the card (the records above scroll); the one you press every
    // time is the big one at the bottom right, under your thumb
    const btns = $('rBtns');
    if (deca) {
      const last = i === RX.games.length - 1;
      btns.innerHTML = '<button id="qm" type="button"></button><button id="nx" class="pri big" type="button"></button>';
      btn($('nx'), last ? 'TOTALS' : 'NEXT >', true, 2); btn($('qm'), 'QUIT');
      const next = () => last ? showDeca() : openGame(i + 1);
      $('nx').onclick = next; uiAction = next;
    } else {
      btns.innerHTML = '<button id="rs" type="button"></button><button id="qm" type="button"></button><button id="rt" class="pri big" type="button"></button>';
      btn($('rt'), 'AGAIN', true, 2); btn($('qm'), 'MENU');
      shareBtn($('rs'), `refleXion Games  ${g.title}  ${res.big}  SCORE ${res.points}`);
      armReset($('rr'), 'RESET', () => { resetRecords(g.id); const ua = uiAction; renderResult(i, res, null, false); uiAction = ua; });
      const again = () => openGame(i);
      $('rt').onclick = () => { RX.audio(); again(); }; uiAction = again;
    }
    $('qm').onclick = () => toMenu();
    redraw = () => { const ua = uiAction; renderResult(i, res, prev, nb); uiAction = ua; };
  }
  function finish(i, res) {
    const g = RX.games[i];
    RX.msg(''); RX.hint(''); RX.hud('');
    let prev = null, nb = false;
    if (deca) deca.results[i] = { big: res.big, points: res.points };      // a run is scored on its own, apart from single games
    else {
      prev = best[g.id]; nb = !prev || res.points > prev.points;
      if (nb) { best[g.id] = { points: res.points, big: res.big }; save(); }
      record(g.id, res);
    }
    hudOn(false);
    renderResult(i, res, prev, nb);
    setTimeout(() => { const b = $('rBtns').querySelector('.pri'); b && b.focus({ preventScroll: true }); }, 30);
    RX.finale();   // the MTB simulator's back-at-the-start fanfare
  }

  function showDeca() {
    charts.length = 0;
    show('deca');
    const w = cardW('deca');
    const total = deca.results.reduce((a, r) => a + (r ? r.points : 0), 0);
    if (!deca.saved) {                                    // record the run once (a redraw must not count it twice)
      deca.saved = true; deca.prev = best[ALL]; deca.nb = !deca.prev || total > deca.prev.points;
      if (deca.nb) { best[ALL] = { points: total, big: String(total) }; save(); }
      record(ALL, { big: String(total) });
      RX.finale();
    }
    const st = stats(ALL);
    $('dTitle').innerHTML = T(`ALL ${NG} RESULTS`, { size: 2.5, color: C.white, width: w })
      + T(`TOTAL ${total}`, { size: 3, color: C.hot, width: w, fit: true })
      + (deca.nb ? T('NEW BEST!', { color: '#7dff8a' }) : '')
      + (st ? T(`BEST ${st.best}   WORST ${st.worst}   AVERAGE ${Math.round(parseFloat(st.avg))}  (${st.n} ${st.n === 1 ? 'RUN' : 'RUNS'})`, { color: C.white, width: w }) + `<div class="smrow">${HBTN}</div>` + history(ALL, w, true) : '');
    wireHistory($('dTitle'));
    $('dLines').innerHTML = RX.games.map((g, i) => { const r = deca.results[i];
      return `<div class="dl">${T(g.title, { color: C.ink })}<span class="dr">${T(r ? r.big : '---', { color: C.white })}${T(r ? String(r.points) : '0', { color: C.hot })}</span></div>`; }).join('');
    shareBtn($('dShare'), `refleXion Games  ALL ${NG}  TOTAL ${total}`);
    uiAction = toMenu; redraw = null;
    attract();
  }

  toMenu();
}
