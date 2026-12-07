/* 큐브·네모 세기: 쌓인 큐브 수, 그려진 직사각형 수를 빨리 세기 */
(function(){
const { h } = BIS;
const av = (p, s) => h.avatar ? h.avatar(p, s || 26) : '';
const boom = () => { try { if (h.confetti) h.confetti(); } catch (e) {} };
const ic = (n, fill, cls) => `<i class="${fill ? 'ph-fill' : 'ph'} ph-${n} ${cls || ''}" aria-hidden="true"></i>`;
const rdots = (r, R) => `<span class="pill count-rd" aria-label="라운드 ${r} / ${R}">${Array.from({ length: R }, (_, i) => `<i class="${i < r - 1 ? 'dn' : i === r - 1 ? 'nw' : ''}"></i>`).join('')}</span>`;
const who = (c, p, s) => `<span class="count-who">${av(p, s)}<span>${h.esc(c.nm(p))}</span></span>`;

const RT = 5000, ROUNDS = 8;
/* 난이도별: 제한 시간, 큐브 판 크기·최대 높이·개수 범위, 사각형 판 가로·세로 범위·지운 선 비율·답 범위 */
const CFG = [
  { qt: 40000, cn: [3, 4], cm: 4, ca: [0, 99], ra: [2, 4], rb: [2, 4], rp: [0.25, 0.45], rr: [0, 999] },
  { qt: 40000, cn: [4, 5], cm: 5, ca: [18, 45], ra: [3, 4], rb: [3, 4], rp: [0.3, 0.45], rr: [12, 30] },
  { qt: 45000, cn: [5, 5], cm: 6, ca: [32, 65], ra: [4, 5], rb: [3, 4], rp: [0.3, 0.45], rr: [22, 45] }
];
const rin = ([a, b]) => a + h.rnd(b - a + 1);
const tmr = (ts, tot) => h.timer ? h.timer(ts, tot) : `<span class="pill">${h.until(ts)}초</span>`;
const WOOD = { top: '#f1d29b', left: '#d49a55', right: '#a86a32', edge: '#4a2f14', grain: 'rgba(74,47,20,.22)' };

/* ---- 퍼즐 생성 ---- */
function genCubes(cf) {
  cf = cf || CFG[0];
  const M = cf.cm || 4;
  let q = null;
  for (let t = 0; t < 300; t++) {
    const n = rin(cf.cn), H = [];
    for (let x = 0; x < n; x++) {
      H.push([]);
      for (let y = 0; y < n; y++) {
        const cap = Math.min(M, x ? H[x - 1][y] : M, y ? H[x][y - 1] : M);
        let v = x + y === 0 ? M - 1 + h.rnd(2) : cap - (h.rnd(3) ? h.rnd(2) : h.rnd(3));
        H[x].push(h.clamp(v, 0, cap));
      }
    }
    q = { k: 'cube', H, M, ans: cubeAns(H) };
    if (q.ans >= cf.ca[0] && q.ans <= cf.ca[1]) return q;
  }
  return q;
}
const cubeAns = H => H.reduce((s, row) => s + row.reduce((a, b) => a + b, 0), 0);
/* 앞쪽(x, y가 커지는 쪽)으로 갈수록 높이가 같거나 낮아야 모든 기둥 윗면이 보임 */
function cubeOk(H, M) {
  const n = H.length; M = M || 4;
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    const v = H[x][y]; if (v < 0 || v > M) return false;
    if (x + 1 < n && H[x + 1][y] > v) return false;
    if (y + 1 < n && H[x][y + 1] > v) return false;
  }
  return true;
}
function genRects(cf) {
  cf = cf || CFG[0];
  let q = null;
  for (let t = 0; t < 300; t++) {
    q = genRect1(cf);
    if (q.ans >= cf.rr[0] && q.ans <= cf.rr[1]) return q;
  }
  return q;
}
function genRect1(cf) {
  const a = rin(cf.ra), b = rin(cf.rb), p = cf.rp[0] + Math.random() * (cf.rp[1] - cf.rp[0]);
  // hz[r][c]: r=0..b 가로 줄, c=0..a-1 / vt[r][c]: r=0..b-1, c=0..a 세로 줄
  const hz = [], vt = [];
  for (let r = 0; r <= b; r++) { hz.push([]); for (let c = 0; c < a; c++) hz[r].push(r === 0 || r === b || Math.random() > p ? 1 : 0); }
  for (let r = 0; r < b; r++) { vt.push([]); for (let c = 0; c <= a; c++) vt[r].push(c === 0 || c === a || Math.random() > p ? 1 : 0); }
  const q = { k: 'rect', a, b, hz, vt };
  q.ans = rectAns(q);
  return q;
}
function rectAns(q) {
  const { a, b, hz, vt } = q;
  const hRun = (r, c1, c2) => { for (let c = c1; c < c2; c++) if (!hz[r][c]) return false; return true; };
  const vRun = (c, r1, r2) => { for (let r = r1; r < r2; r++) if (!vt[r][c]) return false; return true; };
  let n = 0;
  for (let x1 = 0; x1 < a; x1++) for (let x2 = x1 + 1; x2 <= a; x2++)
    for (let y1 = 0; y1 < b; y1++) for (let y2 = y1 + 1; y2 <= b; y2++)
      if (hRun(y1, x1, x2) && hRun(y2, x1, x2) && vRun(x1, y1, y2) && vRun(x2, y1, y2)) n++;
  return n;
}
const genQ = (r, cf) => r % 2 ? genCubes(cf) : genRects(cf);

/* ---- 그림 ---- */
const f1 = v => (Math.round(v * 10) / 10).toString();
function cubeSVG(H, M) {
  const n = H.length, s = 26, cx = 0.866 * s;
  M = Math.max(M || 4, ...H.map(r => Math.max(...r)));
  const P = (x, y, z) => f1((x - y) * cx) + ',' + f1((x + y) * s / 2 - z * s);
  const poly = (pts, fill) => `<polygon points="${pts.map(p => P(...p)).join(' ')}" fill="${fill}" stroke="${WOOD.edge}" stroke-width="1.4" stroke-linejoin="round"/>`;
  const grain = (a, b) => `<line x1="${P(...a).split(',')[0]}" y1="${P(...a).split(',')[1]}" x2="${P(...b).split(',')[0]}" y2="${P(...b).split(',')[1]}" stroke="${WOOD.grain}" stroke-width="1.1"/>`;
  let out = '';
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++)
    out += `<polygon points="${[P(x, y, 0), P(x + 1, y, 0), P(x + 1, y + 1, 0), P(x, y + 1, 0)].join(' ')}" fill="#ececec" stroke="#c9c9c9" stroke-width="1"/>`;
  const cubes = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < H[x][y]; z++) cubes.push([x, y, z]);
  cubes.sort((A, B) => (A[0] + A[1] + A[2]) - (B[0] + B[1] + B[2]) || A[2] - B[2]);
  for (const [x, y, z] of cubes) {
    out += poly([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], WOOD.top);
    out += grain([x + .15, y + .35, z + 1], [x + .85, y + .35, z + 1]) + grain([x + .2, y + .68, z + 1], [x + .8, y + .68, z + 1]);
    out += poly([[x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x, y + 1, z]], WOOD.left);
    out += grain([x + .12, y + 1, z + .62], [x + .88, y + 1, z + .62]);
    out += poly([[x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x + 1, y, z]], WOOD.right);
    out += grain([x + 1, y + .12, z + .38], [x + 1, y + .88, z + .38]);
  }
  const pad = 10, W = 2 * n * cx + pad * 2, top = M * s + pad, Hh = n * s + M * s + pad * 2;
  return `<svg class="count-svg" viewBox="${f1(-n * cx - pad)} ${f1(-top)} ${f1(W)} ${f1(Hh)}" role="img" aria-label="쌓인 큐브 그림"><rect x="${f1(-n * cx - pad)}" y="${f1(-top)}" width="${f1(W)}" height="${f1(Hh)}" fill="#fff"/><ellipse cx="0" cy="${f1(n * s + 2)}" rx="${f1(n * cx * 0.9)}" ry="${f1(s * 0.35)}" fill="rgba(0,0,0,.08)"/>${out}</svg>`;
}
function rectSVG(q) {
  const u = 56, pad = 14, { a, b, hz, vt } = q;
  let out = '';
  for (let r = 0; r <= b; r++) for (let c = 0; c < a; c++) if (hz[r][c]) out += `<line x1="${pad + c * u}" y1="${pad + r * u}" x2="${pad + (c + 1) * u}" y2="${pad + r * u}"/>`;
  for (let r = 0; r < b; r++) for (let c = 0; c <= a; c++) if (vt[r][c]) out += `<line x1="${pad + c * u}" y1="${pad + r * u}" x2="${pad + c * u}" y2="${pad + (r + 1) * u}"/>`;
  let dots = '';
  for (let r = 0; r <= b; r++) for (let c = 0; c <= a; c++) dots += `<circle cx="${pad + c * u}" cy="${pad + r * u}" r="4.6" fill="#8a8a8a" stroke="#3a3a3a" stroke-width="1.2"/><circle cx="${pad + c * u - 1.3}" cy="${pad + r * u - 1.3}" r="1.5" fill="#fff" opacity=".8"/>`;
  const W = a * u + pad * 2, Hh = b * u + pad * 2;
  return `<svg class="count-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="못과 실로 만든 사각형 판"><rect x="1" y="1" width="${W - 2}" height="${Hh - 2}" rx="10" fill="${WOOD.top}" stroke="${WOOD.right}" stroke-width="2"/><rect x="5" y="5" width="${W - 10}" height="${Hh - 10}" rx="7" fill="none" stroke="${WOOD.grain}" stroke-width="1.2"/><g stroke="#111" stroke-width="3.6" stroke-linecap="round">${out}</g>${dots}</svg>`;
}

/* 대표 그림: 나무 큐브 더미 + 실로 나눈 판 */
const ART = (() => {
  const s = 34, cx = 0.866 * s, ox = 150, oy = 150;
  const P = (x, y, z) => `${(ox + (x - y) * cx).toFixed(1)},${(oy + (x + y) * s / 2 - z * s).toFixed(1)}`;
  const H = [[3, 2, 1], [2, 1, 1], [1, 1, 0]], cubes = [];
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < H[x][y]; z++) cubes.push([x, y, z]);
  cubes.sort((A, B) => (A[0] + A[1] + A[2]) - (B[0] + B[1] + B[2]) || A[2] - B[2]);
  const pg = (pts, f) => `<polygon points="${pts.map(p => P(...p)).join(' ')}" fill="${f}" stroke="${WOOD.edge}" stroke-width="2" stroke-linejoin="round"/>`;
  const cs = cubes.map(([x, y, z]) => pg([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], WOOD.top) + pg([[x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x, y + 1, z]], WOOD.left) + pg([[x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x + 1, y, z]], WOOD.right)).join('');
  const nails = [[262, 150], [302, 150], [342, 150], [262, 190], [302, 190], [342, 190], [262, 230], [302, 230], [342, 230]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#8a8a8a" stroke="#333" stroke-width="1.5"/>`).join('');
  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="160" cy="262" rx="120" ry="18" fill="rgba(0,0,0,.1)"/><ellipse cx="305" cy="262" rx="70" ry="10" fill="rgba(0,0,0,.08)"/><rect x="244" y="132" width="116" height="116" rx="10" fill="${WOOD.top}" stroke="${WOOD.right}" stroke-width="3"/><path d="M262 150H342V230H262ZM302 150V230M262 190H302" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/>${nails}${cs}<path d="M18 18H382" stroke="#fff" stroke-width="4" opacity=".8"/></svg>`;
})();

document.head.insertAdjacentHTML('beforeend', `<style>
.g-count .count-pic{display:grid;place-items:center;background:#fff;border-radius:16px;padding:12px;box-shadow:var(--sh1)}
.g-count .count-svg{width:min(100%,360px);height:auto;max-height:340px}
.g-count .count-q{font-size:18px;font-weight:700;margin:14px 0 2px}
.g-count .count-ans .huge{font-variant-numeric:tabular-nums}
.g-count .count-in{max-width:340px}
.g-count .count-in input{font-size:22px;font-weight:700;text-align:center}
.g-count .count-ans{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:8px 0}
.g-count .phase h2 .ph,.g-count .phase h2 .ph-fill{vertical-align:-3px}
.g-count .count-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.g-count .count-rd{gap:5px;padding:8px 12px}
.g-count .count-rd i{width:10px;height:10px;border-radius:50%;background:#cfcfcf;display:inline-block}
.g-count .count-rd i.dn{background:#000}
.g-count .count-rd i.nw{background:#000;animation:count-pl 1.2s ease-in-out infinite}
@keyframes count-pl{50%{transform:scale(1.45)}}
.g-count .count-who{display:inline-flex;align-items:center;gap:6px;font-weight:700;min-width:0}
.g-count .count-who>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-count .count-pcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:8px;margin-top:10px}
.g-count .count-pc{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 0 0 1px var(--line);display:grid;gap:6px;align-content:start;position:relative}
.g-count .count-pc.ok{box-shadow:0 0 0 2px var(--ok)}
.g-count .count-pc.off{opacity:.55}
.g-count .count-pc .tag{position:absolute;top:8px;right:10px;font-weight:700;font-size:14px}
.g-count .count-bar{height:8px;border-radius:99px;background:#e6e6e6;overflow:hidden}
.g-count .count-bar b{display:block;height:100%;background:#000;border-radius:99px;transform-origin:left;animation:count-grow .6s ease-out both}
@keyframes count-grow{from{transform:scaleX(0)}}
.g-count .count-mark{font-size:52px;line-height:1;display:inline-block}
.g-count .count-mark.ok{color:var(--ok)}
.g-count .count-mark.bad{color:var(--bad);animation:count-sh .45s}
.g-count .count-sh{animation:count-sh .45s}
@keyframes count-sh{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.g-count .count-spin{display:inline-block;animation:count-spin 1.6s linear infinite}
@keyframes count-spin{to{transform:rotate(360deg)}}
.g-count .count-hero{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.g-count .count-crown{color:#e0a800}
.g-count .count-hist{display:grid;gap:8px}
.g-count .count-hr{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border-radius:14px;padding:10px 12px}
.g-count .count-hr .n{width:30px;height:30px;border-radius:50%;background:#000;color:#fff;display:grid;place-items:center;font-weight:700;flex:none;font-size:14px}
.g-count .count-ppl{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.g-count .count-pp{display:inline-flex;align-items:center;gap:5px;background:var(--card);border-radius:999px;padding:3px 10px 3px 3px;font-size:13px;font-weight:700}
.g-count .count-pp.on{background:#000;color:#fff}
.g-count .count-pp.lk{opacity:.5}
.g-count .count-pic{position:relative}
.g-count .count-badge{position:absolute;top:12px;right:12px;min-width:64px;height:64px;padding:0 10px;border-radius:999px;background:#000;color:#fff;display:grid;place-items:center;font-size:32px;font-weight:700;box-shadow:var(--sh2)}
.g-count .count-qrow{display:flex;gap:12px;align-items:center;margin-top:14px}
.g-count .count-qi{flex:none;width:44px;height:44px;border-radius:50%;background:var(--card);display:grid;place-items:center;font-size:24px}
.g-count .count-qrow .count-q{margin:0}
.g-count .count-wait{display:inline-flex;align-items:center;gap:10px;margin-top:12px;background:var(--card);border-radius:999px;padding:10px 18px;font-size:17px}
.g-count .count-wait b{font-size:26px}
.g-count .count-wait .ph-fill{font-size:24px}
.g-count .count-spin{animation:count-spin 1.6s linear infinite}
.g-count .count-hero{display:flex;align-items:center;gap:14px}
.g-count .count-in .btn .ph-fill{vertical-align:-2px}
</style>`);

BIS.reg('count', {
  name: '큐브·네모 세기', cat: 'puzzle', tag: '눈썰미 스피드', min: 1, time: '약 7분', noChat: true,
  blurb: '쌓인 큐브는 몇 개? 그려진 직사각형은 몇 개? 가장 빨리, 정확하게 세어라.',
  icon: `<svg viewBox="0 0 64 64"><polygon points="20,14 32,8 44,14 32,20" fill="#f1d29b" stroke="#4a2f14" stroke-width="1.5"/><polygon points="20,14 32,20 32,34 20,28" fill="#d49a55" stroke="#4a2f14" stroke-width="1.5"/><polygon points="32,20 44,14 44,28 32,34" fill="#a86a32" stroke="#4a2f14" stroke-width="1.5"/><rect x="10" y="40" width="44" height="16" fill="none" stroke="#1b1b1f" stroke-width="3"/><line x1="30" y1="40" x2="30" y2="56" stroke="#1b1b1f" stroke-width="3"/><line x1="42" y1="40" x2="42" y2="56" stroke="#000" stroke-width="3"/></svg>`,
  art: ART,
  rules: [
    '라운드마다 그림이 하나 나와요. 큐브 그림과 사각형 그림이 번갈아 나와요.',
    '큐브 그림: 쌓인 큐브가 모두 몇 개인지 세요. 보이지 않는 아래칸은 모두 채워져 있어요.',
    '사각형 그림: 네 변이 모두 선으로 그려진 직사각형(정사각형 포함)이 몇 개인지 세요.',
    '라운드마다 제한 시간 안에 답을 한 번만 낼 수 있어요. 난이도가 높을수록 그림이 크고 복잡해요.',
    '맞힌 사람 중 가장 빨리 낸 사람은 2점, 나머지 맞힌 사람은 1점이에요. 8라운드 합계로 순위를 정해요.'
  ],
  diffs: ['기본 크기 · 40초', '큐브·네모 더 많이 · 40초', '큐브·네모 최대 · 45초'],
  init(order, now, R) { const cf = h.clone(h.byDiff(R, CFG)); return { r: 1, R: ROUNDS, cf, ph: 'q', end: now + cf.qt, q: genQ(1, cf), res: null, hist: [] }; },
  timer(st) { return st ? st.end : null; },
  pending(c) { const st = c.st; if (st.ph !== 'q') return []; return c.order.filter(p => c.present.has(p) && !(c.acts[p] && c.acts[p].r === st.r)); },
  resolve(R, acts, present, now) {
    const st = R.st, live = R.order.filter(p => present.has(p));
    if (st.ph === 'q') {
      const got = R.order.filter(p => acts[p] && acts[p].r === st.r);
      const allIn = live.length > 0 && live.every(p => got.includes(p));
      if (!allIn && now < st.end) return false;
      const picks = {}; for (const p of got) picks[p] = Math.floor(+acts[p].v);
      const right = got.filter(p => picks[p] === st.q.ans).sort((a, b) => (acts[a].at || 0) - (acts[b].at || 0));
      right.forEach((p, i) => { R.score[p] = (R.score[p] || 0) + (i === 0 ? 2 : 1); });
      st.res = { ans: st.q.ans, right, picks };
      st.hist.unshift({ r: st.r, k: st.q.k, ans: st.q.ans, right });
      st.ph = 'res'; st.end = now + RT;
      return true;
    }
    if (st.ph === 'res' && now >= st.end) {
      if (st.r >= st.R) { R.phase = 'end'; return true; }
      st.r++; st.q = genQ(st.r, st.cf); st.res = null; st.ph = 'q'; st.end = now + st.cf.qt;
      return true;
    }
    return false;
  },
  view(c) {
    const st = c.st, q = st.q, mine = c.acts[c.me], done = mine && mine.r === st.r, isCube = q.k === 'cube', Q = st.ph === 'q', res = st.res;
    let out = `<div class="phase"><h2>${ic(isCube ? 'cube' : 'squares-four', true)} ${isCube ? '큐브 세기' : '직사각형 세기'}</h2><div class="count-top">${rdots(st.r, st.R)}${tmr(st.end, Q ? st.cf.qt : RT)}</div></div>`;
    out += `<div class="count-pic">${isCube ? cubeSVG(q.H, q.M) : rectSVG(q)}${Q ? '' : `<span class="count-badge pop" aria-label="정답">${res.ans}</span>`}</div>`;
    out += `<div class="count-qrow"><span class="count-qi">${ic(isCube ? 'cube' : 'rectangle')}</span><div><p class="count-q">${isCube ? '큐브는 모두 몇 개?' : '직사각형은 몇 개?'}</p><p class="mut sm">${isCube ? '보이지 않는 아래칸은 모두 채워져 있어요' : '정사각형·큰 사각형도 포함'}</p></div></div>`;
    if (Q) {
      if (!c.inGame) out += `<p class="banner info">${ic('eye')} 관전 중</p>`;
      else if (done) out += `<div class="count-wait pop">${ic('hourglass-medium', true, 'count-spin')}<span>내 답</span><b>${h.esc(mine.v)}</b></div>`;
      else out += `<form data-form="count-ans" class="inrow count-in"><input id="count-in-${st.r}" type="number" inputmode="numeric" min="0" max="999" placeholder="개수" autocomplete="off" aria-label="개수 입력"><button class="btn pri">${ic('paper-plane-tilt', true)} 제출</button></form>`;
      out += `<div class="count-ppl">${c.order.map(p => { const a = c.acts[p], on = a && a.r === st.r; return `<span class="count-pp${on ? ' on' : ''}">${av(p, 22)}${h.esc(c.nm(p))}${on ? ' ' + ic('check-bold') : ''}</span>`; }).join('')}</div>`;
    } else {
      const myv = res.picks[c.me];
      if (c.inGame) {
        const ok = myv === res.ans;
        out += `<div class="panel pop count-hero" style="margin-top:12px">${myv == null ? `<span class="count-mark">${ic('minus-circle')}</span><p class="big">답 없음</p>` : ok ? `<span class="count-mark ok">${ic('check-circle', true)}</span><p class="big">정답! +${res.right[0] === c.me ? 2 : 1}점</p>` : `<span class="count-mark bad">${ic('x-circle', true)}</span><p class="big">내 답 ${myv}</p>`}</div>`;
      }
      out += `<div class="count-pcs">${c.order.map(p => {
        const v = res.picks[p], ri = res.right.indexOf(p);
        return `<div class="count-pc pop${ri >= 0 ? ' ok' : v == null ? ' off' : ''}">${ri === 0 ? `<span class="tag count-crown">${ic('crown', true)} +2</span>` : ri > 0 ? `<span class="tag">+1</span>` : ''}${who(c, p, 28)}<b style="font-size:26px">${v == null ? '–' : v}</b></div>`;
      }).join('')}</div>`;
    }
    return out;
  },
  onRender(c) {
    const st = c.st;
    if (st && st.ph === 'res' && st.res && st.res.right[0] === c.me && c.ui.boom !== st.r) { c.ui.boom = st.r; boom(); }
  },
  endView(c) {
    const st = c.st; if (!st || !st.hist.length) return '';
    return `<h3 style="margin:22px 0 8px;font-size:20px">${ic('clock-counter-clockwise')} 라운드 기록</h3><div class="count-hist">${st.hist.map(x => `<div class="count-hr"><span class="n">${x.r}</span>${ic(x.k === 'cube' ? 'cube' : 'squares-four', true)}<b>${x.ans}</b><span class="count-ppl" style="margin:0">${x.right.length ? x.right.map((p, i) => `<span class="count-pp${i === 0 ? ' on' : ''}">${av(p, 20)}${h.esc(c.nm(p))}</span>`).join('') : '<span class="mut sm">맞힌 사람 없음</span>'}</span></div>`).join('')}</div>`;
  },
  forms: {
    'count-ans': (f, c) => {
      if (!c.inGame || c.st.ph !== 'q') return;
      const i = f.querySelector('input'), raw = (i.value || '').trim();
      if (!/^\d{1,3}$/.test(raw)) { h.toast('숫자를 입력해 주세요.'); return; }
      h.act({ r: c.st.r, v: +raw }); i.value = '';
    }
  }
});
BIS._count = { genCubes, genRects, rectAns, cubeAns, cubeOk, cubeSVG, rectSVG };
})();
