/* 틀린그림찾기: 오른쪽 그림에서 달라진 곳 찾기 (난이도에 따라 5~7군데) */
(function(){
const { h } = BIS;
const av = (p, s) => h.avatar ? h.avatar(p, s || 26) : '';
const boom = () => { try { if (h.confetti) h.confetti(); } catch (e) {} };
const ic = (n, fill, cls) => `<i class="${fill ? 'ph-fill' : 'ph'} ph-${n} ${cls || ''}" aria-hidden="true"></i>`;
const rdots = (r, R) => `<span class="pill spot-rd" aria-label="라운드 ${r} / ${R}">${Array.from({ length: R }, (_, i) => `<i class="${i < r - 1 ? 'dn' : i === r - 1 ? 'nw' : ''}"></i>`).join('')}</span>`;
const who = (c, p, s) => `<span class="spot-who">${av(p, s)}<span>${h.esc(c.nm(p))}</span></span>`;

const W = 300, HH = 220, RT = 6000, ROUNDS = 4;
/* 난이도별: 물체 수, 물체 반지름 범위, 차이 수, 제한 시간, 허용 실수, 크기 변화 비율, 차이 종류 */
const CFG = [
  { nobj: 16, r0: 11, r1: 22, nd: 5, qt: 75000, miss: 5, shrink: 0.55, kinds: ['size', 'color', 'shape', 'miss', 'add'] },
  { nobj: 22, r0: 10, r1: 19, nd: 6, qt: 70000, miss: 4, shrink: 0.68, kinds: ['size', 'color', 'shape', 'miss', 'add', 'color'] },
  { nobj: 27, r0: 9, r1: 17, nd: 7, qt: 65000, miss: 3, shrink: 0.72, kinds: ['size', 'color', 'shape', 'miss', 'add', 'color', 'shape'] }
];
const tmr = (ts, tot) => h.timer ? h.timer(ts, tot) : `<span class="pill">${h.until(ts)}초</span>`;
const KICON = { color: 'palette', shape: 'shapes', miss: 'eye-slash', size: 'arrows-in', add: 'plus-circle' };
const KIND = { color: '색이 바뀜', shape: '모양이 바뀜', miss: '사라짐', size: '크기가 바뀜', add: '새로 생김' };

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function freeSpot(objs, r, avoid) {
  for (let t = 0; t < 400; t++) {
    const o = { x: r + 6 + Math.random() * (W - 2 * r - 12), y: r + 6 + Math.random() * (HH - 2 * r - 12), r };
    if (objs.every(p => dist(p, o) >= p.r + r + 5) && (avoid || []).every(p => dist(p, o) >= 52)) return o;
  }
  return null;
}
function genScene(cf) {
  cf = cf || CFG[0];
  const kinds = cf.kinds.filter(k => k !== 'add'), nOld = kinds.length, hasAdd = cf.kinds.includes('add');
  for (let att = 0; att < 200; att++) {
    const objs = [];
    for (let t = 0; t < 4000 && objs.length < cf.nobj; t++) {
      const r = cf.r0 + h.rnd(cf.r1 - cf.r0 + 1), o = freeSpot(objs, r);
      if (o) objs.push({ s: h.rnd(6), c: h.rnd(8), x: Math.round(o.x), y: Math.round(o.y), r });
    }
    if (objs.length < cf.nobj) continue;
    // 서로 떨어진 물체 고르기 (첫 번째 = 크기 변화용 큰 물체)
    const idx = h.shuffle(objs.map((_, i) => i)), chosen = [];
    const bigI = idx.find(i => objs[i].r >= 16);
    if (bigI == null) continue;
    chosen.push(bigI);
    for (const i of idx) { if (chosen.length >= nOld) break; if (!chosen.includes(i) && chosen.every(j => dist(objs[i], objs[j]) >= 52)) chosen.push(i); }
    if (chosen.length < nOld) continue;
    const add = hasAdd ? freeSpot(objs, 13, chosen.map(i => objs[i])) : null;
    if (hasAdd && !add) continue;
    const hr = o => Math.max(22, o.r + 4), D = [];
    kinds.forEach((k, j) => {
      const i = chosen[j], o = objs[i];
      if (k === 'color') { let nc; do { nc = h.rnd(8); } while (nc === o.c); D.push({ k, i, c: nc, x: o.x, y: o.y, hr: hr(o) }); }
      else if (k === 'shape') { let ns; do { ns = h.rnd(6); } while (ns === o.s); D.push({ k, i, s: ns, x: o.x, y: o.y, hr: hr(o) }); }
      else if (k === 'miss') D.push({ k, i, x: o.x, y: o.y, hr: hr(o) });
      else if (k === 'size') D.push({ k, i, r: Math.round(o.r * cf.shrink), x: o.x, y: o.y, hr: hr(o) });
    });
    if (add) { const ao = { s: h.rnd(6), c: h.rnd(8), x: Math.round(add.x), y: Math.round(add.y), r: 13 }; D.push({ k: 'add', o: ao, x: ao.x, y: ao.y, hr: 22 }); }
    return { L: objs, D: h.shuffle(D) };
  }
  return null;
}
function rightObjs(L, D) {
  const out = L.map(o => Object.assign({}, o));
  const drop = new Set();
  for (const d of D) {
    if (d.k === 'color') out[d.i].c = d.c;
    else if (d.k === 'shape') out[d.i].s = d.s;
    else if (d.k === 'size') out[d.i].r = d.r;
    else if (d.k === 'miss') drop.add(d.i);
  }
  const res = out.filter((_, i) => !drop.has(i));
  for (const d of D) if (d.k === 'add') res.push(Object.assign({}, d.o));
  return res;
}
function objSVG(o) {
  const k = o.r / 16;
  return `<g transform="translate(${(o.x - 20 * k).toFixed(1)} ${(o.y - 20 * k).toFixed(1)}) scale(${k.toFixed(3)})">${h.shape(o.s, h.colors[o.c], 'stroke="rgba(0,0,0,.35)" stroke-width="1.6" stroke-linejoin="round"')}</g>`;
}
const BG = `<rect width="${W}" height="${HH}" fill="#fbf6ea"/><rect y="${HH - 46}" width="${W}" height="46" fill="#e5efd8"/><path d="M0 ${HH - 46} Q75 ${HH - 62} 150 ${HH - 48} T300 ${HH - 50}" fill="none" stroke="#c9dbb4" stroke-width="3"/>`;
function sceneSVG(objs, marks, act, extra) {
  return `<svg class="spot-svg" viewBox="0 0 ${W} ${HH}" ${act ? 'data-act="spot-click"' : ''} role="img" aria-label="${act ? '찾는 그림' : '원본 그림'}">${BG}${objs.map(objSVG).join('')}${marks || ''}${extra || ''}</svg>`;
}
const ring = (d, cls) => `<circle class="spot-ring ${cls}" cx="${d.x}" cy="${d.y}" r="${d.hr}"/>`;

/* 이 브라우저의 라운드별 찾기 상태 */
function myState(c) {
  const st = c.st, u = c.ui;
  if (u.sr !== st.r) {
    const a = c.acts[c.me], same = a && a.r === st.r;
    u.sr = st.r; u.f = same && Array.isArray(a.f) ? a.f.slice() : []; u.m = same ? (a.m | 0) : 0;
    u.t0 = same && a.t != null ? a.at - a.t : Date.now(); u.miss = null;
  }
  return u;
}
function cleanF(f, nd) { return Array.isArray(f) ? Array.from(new Set(f.filter(i => Number.isInteger(i) && i >= 0 && i < (nd || 5)))) : []; }

/* 대표 그림: 액자 두 개, 한 곳이 다름 */
const ART = (() => {
  const pic = (x, alt) => `<g transform="translate(${x} 76)"><rect x="-6" y="-6" width="168" height="148" rx="6" fill="#2f2a26"/><rect x="4" y="4" width="148" height="128" fill="#fff"/><rect x="10" y="10" width="136" height="116" fill="#fbf6ea"/><rect x="10" y="98" width="136" height="28" fill="#e5efd8"/>
    <circle cx="48" cy="52" r="18" fill="${alt ? '#e63946' : '#1d4ed8'}"/><rect x="86" y="66" width="38" height="38" rx="4" fill="#2a9d8f"/><polygon points="44,82 62,112 26,112" fill="#ffd400"/>${alt ? '<circle cx="48" cy="52" r="28" fill="none" stroke="#000" stroke-width="4"/>' : ''}</g>`;
  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="200" cy="246" rx="180" ry="14" fill="rgba(0,0,0,.1)"/>${pic(28, false)}${pic(216, true)}<path d="M18 18H382" stroke="#fff" stroke-width="4" opacity=".8"/></svg>`;
})();

document.head.insertAdjacentHTML('beforeend', `<style>
.g-spot .spot-pics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}
.g-spot .spot-pic{margin:0}
.g-spot .spot-pic figcaption{font-weight:700;font-size:14px;margin-bottom:6px;color:var(--mut);text-align:center}
.g-spot .spot-pic.go figcaption{color:var(--ink)}
.g-spot .spot-frame{padding:7px;background:#fff;border:9px solid #2f2a26;border-radius:6px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18),0 0 0 1px #000,var(--sh1);position:relative}
.g-spot .spot-frame::after{content:"";position:absolute;inset:-9px;border-radius:6px;pointer-events:none;box-shadow:inset 2px 2px 0 rgba(255,255,255,.18),inset -2px -2px 0 rgba(0,0,0,.35)}
.g-spot .spot-svg{display:block;width:100%;height:auto;touch-action:manipulation;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
.g-spot .spot-pic.go .spot-svg{cursor:crosshair}
.g-spot .spot-ring{fill:none;stroke-width:3.5}
.g-spot .spot-ring.ok{stroke:#15803d}
.g-spot .spot-ring.no{stroke:#c2261d;stroke-dasharray:6 4}
.g-spot .spot-stat{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.g-spot .spot-dots{display:inline-flex;gap:5px;vertical-align:middle}
.g-spot .spot-dots i{width:14px;height:14px;border-radius:50%;border:2px solid var(--ok);display:inline-block}
.g-spot .spot-dots i.on{background:var(--ok)}
.g-spot .phase h2 .ph,.g-spot .phase h2 .ph-fill{vertical-align:-3px}
.g-spot .spot-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.g-spot .spot-rd{gap:5px;padding:8px 12px}
.g-spot .spot-rd i{width:10px;height:10px;border-radius:50%;background:#cfcfcf;display:inline-block}
.g-spot .spot-rd i.dn{background:#000}
.g-spot .spot-rd i.nw{background:#000;animation:spot-pl 1.2s ease-in-out infinite}
@keyframes spot-pl{50%{transform:scale(1.45)}}
.g-spot .spot-who{display:inline-flex;align-items:center;gap:6px;font-weight:700;min-width:0}
.g-spot .spot-who>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-spot .spot-pcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:8px;margin-top:10px}
.g-spot .spot-pc{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 0 0 1px var(--line);display:grid;gap:6px;align-content:start;position:relative}
.g-spot .spot-pc.ok{box-shadow:0 0 0 2px var(--ok)}
.g-spot .spot-pc.off{opacity:.55}
.g-spot .spot-pc .tag{position:absolute;top:8px;right:10px;font-weight:700;font-size:14px}
.g-spot .spot-bar{height:8px;border-radius:99px;background:#e6e6e6;overflow:hidden}
.g-spot .spot-bar b{display:block;height:100%;background:#000;border-radius:99px;transform-origin:left;animation:spot-grow .6s ease-out both}
@keyframes spot-grow{from{transform:scaleX(0)}}
.g-spot .spot-mark{font-size:52px;line-height:1;display:inline-block}
.g-spot .spot-mark.ok{color:var(--ok)}
.g-spot .spot-mark.bad{color:var(--bad);animation:spot-sh .45s}
.g-spot .spot-sh{animation:spot-sh .45s}
@keyframes spot-sh{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.g-spot .spot-spin{display:inline-block;animation:spot-spin 1.6s linear infinite}
@keyframes spot-spin{to{transform:rotate(360deg)}}
.g-spot .spot-hero{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.g-spot .spot-crown{color:#e0a800}
.g-spot .spot-hist{display:grid;gap:8px}
.g-spot .spot-hr{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border-radius:14px;padding:10px 12px}
.g-spot .spot-hr .n{width:30px;height:30px;border-radius:50%;background:#000;color:#fff;display:grid;place-items:center;font-weight:700;flex:none;font-size:14px}
.g-spot .spot-ppl{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.g-spot .spot-pp{display:inline-flex;align-items:center;gap:5px;background:var(--card);border-radius:999px;padding:3px 10px 3px 3px;font-size:13px;font-weight:700}
.g-spot .spot-pp.on{background:#000;color:#fff}
.g-spot .spot-pp.lk{opacity:.5}
.g-spot .spot-pic figcaption .ph,.g-spot .spot-pic figcaption .ph-fill{vertical-align:-2px}
.g-spot .spot-ring.ok{animation:spot-ring .45s cubic-bezier(.2,.8,.3,1.3) both;transform-box:fill-box;transform-origin:center}
@keyframes spot-ring{from{transform:scale(1.9);opacity:0}}
.g-spot .spot-x{animation:spot-fade .9s ease-out both}
@keyframes spot-fade{0%{opacity:1}70%{opacity:1}100%{opacity:.25}}
.g-spot .spot-icons{gap:4px;font-size:20px;padding:6px 12px}
.g-spot .spot-icons .ph{color:#c4c4c4}
.g-spot .spot-icons .on{color:#000}
.g-spot .spot-icons .hp{color:#e63946}
.g-spot .spot-icons .gone{color:#c4c4c4}
.g-spot .spot-hero{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.g-spot .spot-kinds{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
</style>`);

BIS.reg('spot', {
  name: '틀린그림찾기', cat: 'puzzle', tag: '관찰력 스피드', min: 1, time: '약 6분', noChat: true,
  blurb: '두 그림에서 달라진 곳을 누구보다 빨리 모두 찾아라.',
  diffs: ['5군데 · 75초 · 실수 5', '6군데 · 70초 · 실수 4', '7군데 · 65초 · 실수 3'],
  icon: `<svg viewBox="0 0 64 64"><rect x="4" y="14" width="26" height="36" rx="4" fill="#fbf6ea" stroke="#3a3a40" stroke-width="2"/><rect x="34" y="14" width="26" height="36" rx="4" fill="#fbf6ea" stroke="#3a3a40" stroke-width="2"/><circle cx="17" cy="26" r="6" fill="#1d4ed8"/><circle cx="47" cy="26" r="6" fill="#e63946"/><rect x="11" y="36" width="10" height="8" fill="#2a9d8f"/><rect x="41" y="36" width="10" height="8" fill="#2a9d8f"/><circle cx="47" cy="26" r="10" fill="none" stroke="#000" stroke-width="2.5"/></svg>`,
  art: ART,
  rules: [
    '왼쪽은 원본, 오른쪽은 몇 군데가 달라진 그림이에요. 색, 모양, 크기가 바뀌거나 물체가 사라지거나 새로 생겨요.',
    '오른쪽 그림에서 다른 곳을 누르세요. 찾을 때마다 1점이에요.',
    '틀린 곳을 정해진 횟수만큼 누르면 그 라운드는 더 누를 수 없어요.',
    '다른 곳을 가장 먼저 다 찾은 사람은 보너스 2점을 더 받아요.',
    `난이도가 높을수록 물체·차이가 많고 시간과 기회는 줄어요. 모두 ${ROUNDS}라운드예요.`
  ],
  init(order, now, R) { const cf = h.clone(h.byDiff(R, CFG)), sc = genScene(cf); return { r: 1, R: ROUNDS, cf, ph: 'q', start: now, end: now + cf.qt, L: sc.L, D: sc.D, got: {}, full: {}, res: null, hist: [] }; },
  timer(st) { return st ? st.end : null; },
  pending(c) {
    const st = c.st; if (st.ph !== 'q') return [];
    return c.order.filter(p => { const a = c.acts[p], ok = a && a.r === st.r; return c.present.has(p) && (st.got[p] || 0) < st.cf.nd && !(ok && (a.m | 0) >= st.cf.miss); });
  },
  resolve(R, acts, present, now) {
    const st = R.st, live = R.order.filter(p => present.has(p)), ND = st.cf.nd;
    let ch = false;
    if (st.ph === 'q') {
      for (const p of R.order) {
        const a = acts[p]; if (!a || a.r !== st.r) continue;
        const n = cleanF(a.f, ND).length, prev = st.got[p] || 0;
        if (n > prev) { R.score[p] = (R.score[p] || 0) + (n - prev); st.got[p] = n; ch = true; }
        if (n === ND && st.full[p] == null) { st.full[p] = [+a.t || 0, a.at || 0]; ch = true; }
      }
      const doneOrLocked = p => (st.got[p] || 0) >= ND || (acts[p] && acts[p].r === st.r && (acts[p].m | 0) >= st.cf.miss);
      const allDone = live.length > 0 && live.every(doneOrLocked);
      if (allDone || now >= st.end) {
        const fulls = Object.keys(st.full).sort((a, b) => st.full[a][0] - st.full[b][0] || st.full[a][1] - st.full[b][1]);
        const first = fulls[0] || null;
        if (first) R.score[first] = (R.score[first] || 0) + 2;
        const fmap = {}; for (const p of R.order) { const a = acts[p]; fmap[p] = a && a.r === st.r ? cleanF(a.f, ND) : []; }
        st.res = { first, got: Object.assign({}, st.got), f: fmap };
        st.hist.unshift({ r: st.r, first, got: Object.assign({}, st.got) });
        st.ph = 'res'; st.end = now + RT; ch = true;
      }
      return ch;
    }
    if (st.ph === 'res' && now >= st.end) {
      if (st.r >= st.R) { R.phase = 'end'; return true; }
      const sc = genScene(st.cf);
      Object.assign(st, { r: st.r + 1, ph: 'q', start: now, end: now + st.cf.qt, L: sc.L, D: sc.D, got: {}, full: {}, res: null });
      return true;
    }
    return false;
  },
  view(c) {
    const st = c.st, u = myState(c), right = rightObjs(st.L, st.D), q = st.ph === 'q', ND = st.cf.nd, MAXMISS = st.cf.miss;
    const locked = u.m >= MAXMISS, done = u.f.length >= ND, canClick = q && c.inGame && !locked && !done;
    let out = `<div class="phase"><h2>${ic('magnifying-glass', true)} 틀린그림찾기</h2><div class="spot-top">${rdots(st.r, st.R)}${tmr(st.end, q ? st.cf.qt : RT)}</div></div>`;
    let marksR = '', marksL = '';
    if (q) {
      for (const i of u.f) { const d = st.D[i]; if (d) { marksR += ring(d, 'ok'); marksL += ring(d, 'ok'); } }
    } else {
      const mf = (st.res.f[c.me] || []);
      st.D.forEach((d, i) => { const cls = mf.includes(i) ? 'ok' : 'no'; marksR += ring(d, cls); marksL += ring(d, cls); });
    }
    const missX = q && u.miss ? `<g class="spot-x" stroke="#c2261d" stroke-width="3.5" stroke-linecap="round"><line x1="${u.miss.x - 7}" y1="${u.miss.y - 7}" x2="${u.miss.x + 7}" y2="${u.miss.y + 7}"/><line x1="${u.miss.x + 7}" y1="${u.miss.y - 7}" x2="${u.miss.x - 7}" y2="${u.miss.y + 7}"/></g>` : '';
    out += `<div class="spot-pics">
      <figure class="spot-pic"><figcaption>${ic('image')} 원본</figcaption><div class="spot-frame">${sceneSVG(st.L, marksL, false)}</div></figure>
      <figure class="spot-pic${canClick ? ' go' : ''}"><figcaption>${canClick ? `${ic('hand-tap', true)} 여기를 누르세요` : `${ic('image-square')} 바뀐 그림`}</figcaption><div class="spot-frame">${sceneSVG(right, marksR, canClick, missX)}</div></figure></div>`;
    if (q) {
      if (!c.inGame) out += `<p class="banner info">${ic('eye')} 관전 중</p>`;
      else {
        out += `<div class="spot-stat"><span class="pill spot-icons" aria-label="찾은 곳 ${u.f.length}/${ND}">${Array.from({ length: ND }, (_, i) => i).map(i => i < u.f.length ? ic('magnifying-glass', true, 'on') : ic('magnifying-glass')).join('')}</span>
          <span class="pill spot-icons${u.miss ? ' spot-sh' : ''}" aria-label="남은 기회 ${Math.max(0, MAXMISS - u.m)}">${Array.from({ length: MAXMISS }, (_, i) => i < MAXMISS - u.m ? ic('heart', true, 'hp') : ic('heart-break', false, 'gone')).join('')}</span></div>`;
        if (done) out += `<p class="banner ok pop">${ic('seal-check', true)} ${ND}군데 모두 찾음!</p>`;
        else if (locked) out += `<p class="banner bad spot-sh">${ic('lock', true)} 잠김 · 남은 차이 ${ND - u.f.length}군데</p>`;
      }
      out += `<div class="spot-pcs">${c.order.map(p => { const g = st.got[p] || 0; return `<div class="spot-pc${g >= ND ? ' ok' : ''}">${who(c, p, 24)}<div class="spot-bar"><b style="width:${(g / ND * 100).toFixed(1)}%"></b></div></div>`; }).join('')}</div>`;
    } else {
      const res = st.res;
      out += `<div class="spot-kinds pop">${st.D.map(d => `<span class="pill">${ic(KICON[d.k])} ${KIND[d.k]}</span>`).join('')}</div>`;
      out += `<div class="panel pop" style="margin-top:12px">${res.first ? `<div class="spot-hero"><span class="spot-mark spot-crown">${ic('crown', true)}</span>${who(c, res.first, 40)}<span class="pill">+2 보너스</span></div>` : `<div class="spot-hero"><span class="spot-mark">${ic('hourglass-low')}</span><p class="big">완성한 사람 없음</p></div>`}
        <div class="spot-pcs">${c.order.map(p => { const g = res.got[p] || 0; return `<div class="spot-pc pop${p === res.first ? ' ok' : ''}"><span class="tag">${g}/${ND}</span>${who(c, p, 26)}<div class="spot-bar"><b style="width:${(g / ND * 100).toFixed(1)}%"></b></div></div>`; }).join('')}</div></div>`;
    }
    return out;
  },
  onRender(c) {
    const st = c.st;
    if (st && st.ph === 'res' && st.res && st.res.first === c.me && c.ui.boom !== st.r) { c.ui.boom = st.r; boom(); }
  },
  endView(c) {
    const st = c.st; if (!st || !st.hist.length) return '';
    return `<h3 style="margin:22px 0 8px;font-size:20px">${ic('clock-counter-clockwise')} 라운드 기록</h3><div class="spot-hist">${st.hist.map(x => `<div class="spot-hr"><span class="n">${x.r}</span>${x.first ? `<span class="spot-crown">${ic('crown', true)}</span>${who(c, x.first, 24)}` : '<span class="mut sm">완성 없음</span>'}<span class="spot-ppl" style="margin:0">${c.order.map(p => `<span class="spot-pp">${av(p, 20)}${x.got[p] || 0}/${st.cf.nd}</span>`).join('')}</span></div>`).join('')}</div>`;
  },
  acts: {
    'spot-click': (el, c, ev) => {
      const st = c.st; if (!c.inGame || st.ph !== 'q' || !ev) return;
      const u = myState(c); if (u.f.length >= st.cf.nd || u.m >= st.cf.miss) return;
      const b = el.getBoundingClientRect(); if (!b.width) return;
      const x = (ev.clientX - b.left) / b.width * W, y = (ev.clientY - b.top) / b.height * HH;
      let hit = -1, best = 1e9;
      st.D.forEach((d, i) => { const dd = Math.hypot(d.x - x, d.y - y); if (dd <= d.hr && dd < best) { best = dd; hit = i; } });
      if (hit >= 0 && u.f.includes(hit)) return;
      if (hit >= 0) { u.f.push(hit); u.miss = null; } else { u.m++; u.miss = { x: Math.round(x), y: Math.round(y) }; }
      h.act({ r: st.r, f: u.f.slice(), m: u.m, t: Date.now() - u.t0 });
      h.render();
    }
  }
});
BIS._spot = { genScene, rightObjs, sceneSVG, cleanF };
})();
