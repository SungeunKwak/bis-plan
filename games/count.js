/* 큐브·네모 세기: 큐브 쌓기·상자 채우기·칠한 면·투영도 / 직사각형·정사각형·겹친 사각형·삼각형을 빨리 정확히 세기 */
(function(){
const { h } = BIS;
const av = (p, s) => h.avatar ? h.avatar(p, s || 26) : '';
const boom = () => { try { if (h.confetti) h.confetti(); } catch (e) {} };
const ic = (n, fill, cls) => `<i class="${fill ? 'ph-fill' : 'ph'} ph-${n} ${cls || ''}" aria-hidden="true"></i>`;
const rdots = (r, R) => `<span class="pill count-rd" aria-label="라운드 ${r} / ${R}">${Array.from({ length: R }, (_, i) => `<i class="${i < r - 1 ? 'dn' : i === r - 1 ? 'nw' : ''}"></i>`).join('')}</span>`;
const who = (c, p, s) => `<span class="count-who">${av(p, s)}<span>${h.esc(c.nm(p))}</span></span>`;

const RT = 5000, ROUNDS = 8;
/* 난이도별 설정. 큐브/사각형 계열이 번갈아 나오고, 계열 안에서 유형을 섞는다.
   stk: 쌓기(n 판 크기, M 최대 높이, a 답 범위) / box: 상자 채우기(답 = 상자 부피 - 큐브 수)
   pt: 칠한 면(d 직육면체 변 길이, st 계단형 쌓기 비율, bot 바닥 칠 비율) / pj: 투영도(M 최대 높이, mn 최소 묻기 비율)
   rc: 직사각형(a·b 격자, p 지운 선 비율, r 답 범위) / sq: 정사각형만 / ov: 겹친 사각형(L 격자, k 개수) / tr: 삼각형 */
const CFG = [
  { qt: 45000, cube: ['stack', 'box', 'paint'], rect: ['rect', 'sq', 'tri'],
    stk: { n: [4, 5], M: 5, a: [22, 42] }, box: { n: [4, 4], M: 4, a: [12, 30] },
    pt: { d: [3, 4], st: 0, bot: 1 }, pj: { M: 3, mn: 0 },
    rc: { a: [3, 4], b: [3, 4], p: [0.22, 0.38], r: [16, 34] }, sq: { a: [4, 4], b: [3, 4], p: [0.15, 0.3], r: [9, 20] },
    ov: { L: [6, 5], k: 3, r: [10, 22] }, tr: { fan: 1, k: [2, 3], m: [1, 1], g: [2, 2], r: [12, 24] } },
  { qt: 50000, cube: ['stack', 'box', 'paint', 'proj'], rect: ['rect', 'sq', 'ovl', 'tri'],
    stk: { n: [5, 5], M: 6, a: [36, 62] }, box: { n: [4, 5], M: 5, a: [22, 45] },
    pt: { d: [3, 5], st: 0, bot: 0.5 }, pj: { M: 3, mn: 0 },
    rc: { a: [4, 5], b: [3, 4], p: [0.25, 0.4], r: [26, 48] }, sq: { a: [4, 5], b: [4, 4], p: [0.15, 0.3], r: [14, 28] },
    ov: { L: [7, 6], k: 3, r: [14, 30] }, tr: { fan: 0.5, k: [3, 4], m: [1, 2], g: [2, 3], r: [18, 40] } },
  { qt: 60000, cube: ['stack', 'box', 'paint', 'proj'], rect: ['rect', 'sq', 'ovl', 'tri'],
    stk: { n: [5, 6], M: 7, a: [55, 95] }, box: { n: [5, 5], M: 6, a: [40, 75] },
    pt: { d: [4, 5], st: 0.6, bot: 0.5 }, pj: { M: 4, mn: 0.6 },
    rc: { a: [5, 5], b: [4, 5], p: [0.25, 0.4], r: [40, 80] }, sq: { a: [5, 6], b: [5, 5], p: [0.15, 0.3], r: [24, 45] },
    ov: { L: [8, 8], k: 4, r: [24, 50] }, tr: { fan: 0.3, k: [4, 5], m: [2, 2], g: [3, 3], r: [28, 60] } }
];
const rin = ([a, b]) => a + h.rnd(b - a + 1);
/* 튜토리얼 봇용 고정 난수 0~1 (같은 판·봇·라운드면 같은 값) */
const rf = (...a) => { let x = 2166136261; for (const ch of a.join('|')) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822507) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const tmr = (ts, tot) => h.timer ? h.timer(ts, tot) : `<span class="pill">${h.until(ts)}초</span>`;
const WOOD = { top: '#f1d29b', left: '#d49a55', right: '#a86a32', edge: '#4a2f14', grain: 'rgba(74,47,20,.22)' };
const PAINT = { top: '#8fc1ec', left: '#4f8fd0', right: '#2f6aa8', edge: '#10304f', grain: 'rgba(16,48,79,.18)' };
const inR = (v, [a, b]) => v >= a && v <= b;
/* 범위를 만족할 때까지 생성(최대 tries). 끝내 못 맞추면 범위에 가장 가까운 것을 쓴다 */
function retry(fn, range, tries) {
  let best = null, bd = 1e9;
  for (let t = 0; t < (tries || 300); t++) {
    const q = fn(); if (!q) continue;
    const d = q.ans < range[0] ? range[0] - q.ans : q.ans > range[1] ? q.ans - range[1] : 0;
    if (d === 0) return q;
    if (d < bd) { bd = d; best = q; }
  }
  for (let t = 0; !best && t < 5000; t++) best = fn();
  return best;
}

/* ---- 큐브: 높이 지도 ---- */
/* H[x][y]: 앞쪽(x, y가 커지는 쪽)으로 갈수록 높이가 같거나 낮다 → 모든 기둥 윗면이 보이고, 보이지 않는 아래칸은 채워진 것으로 정답이 하나로 정해짐 */
function stackH(n, M) {
  const H = [];
  for (let x = 0; x < n; x++) {
    H.push([]);
    for (let y = 0; y < n; y++) {
      const cap = Math.min(M, x ? H[x - 1][y] : M, y ? H[x][y - 1] : M);
      const v = x + y === 0 ? M - h.rnd(2) : cap - (h.rnd(3) ? h.rnd(2) : h.rnd(3));
      H[x].push(h.clamp(v, 0, cap));
    }
  }
  return H;
}
const cubeAns = H => H.reduce((s, row) => s + row.reduce((a, b) => a + b, 0), 0);
function cubeOk(H, M) {
  const nx = H.length, ny = H[0].length; M = M || 9;
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) {
    const v = H[x][y]; if (v < 0 || v > M) return false;
    if (x + 1 < nx && H[x + 1][y] > v) return false;
    if (y + 1 < ny && H[x][y + 1] > v) return false;
  }
  return true;
}
function genStack(cf) {
  const c = cf.stk;
  return retry(() => { const H = stackH(rin(c.n), c.M); return { k: 'stack', H, M: c.M, ans: cubeAns(H) }; }, c.a);
}
function genBox(cf) {
  const c = cf.box;
  return retry(() => {
    const n = rin(c.n), H = stackH(n, c.M), M = Math.max(...H.map(r => Math.max(...r)));
    const ans = n * n * M - cubeAns(H);
    return ans > 0 ? { k: 'box', H, M, ans } : null;
  }, c.a);
}
/* 칠한 면: 겉면(바닥은 bot일 때만)을 칠했을 때 칠해진 면이 정확히 f개인 작은 큐브 수 */
function paintCount(H, bot) {
  const nx = H.length, ny = H[0].length, cnt = [0, 0, 0, 0, 0, 0, 0];
  const hh = (x, y) => x < 0 || y < 0 || x >= nx || y >= ny ? 0 : H[x][y];
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < H[x][y]; z++) {
    let f = 0;
    if (z === H[x][y] - 1) f++;
    if (z === 0 && bot) f++;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (hh(x + dx, y + dy) <= z) f++;
    cnt[f]++;
  }
  return cnt;
}
function genPaint(cf) {
  const c = cf.pt;
  for (let t = 0; t < 200; t++) {
    let H, shape;
    if (Math.random() < c.st) { shape = 'stack'; H = stackH(4, 4); if (cubeAns(H) < 24) continue; }
    else {
      shape = 'box'; const a = rin(c.d), b = rin(c.d), z = rin([3, c.d[1]]);
      H = Array.from({ length: a }, () => Array(b).fill(z));
    }
    const bot = shape === 'box' && Math.random() < c.bot ? 1 : 0, cnt = paintCount(H, bot);
    /* 6면 모두 칠한 직육면체의 3면 큐브는 항상 꼭짓점 8개라 제외 */
    const fs = [0, 1, 2, 3].filter(f => cnt[f] >= 2 && !(shape === 'box' && bot && f === 3));
    if (!fs.length) continue;
    const f = h.pick(fs);
    return { k: 'paint', H, M: Math.max(...H.map(r => Math.max(...r))), shape, bot, f, ans: cnt[f] };
  }
  const H = [[3, 3, 3], [3, 3, 3], [3, 3, 3]];
  return { k: 'paint', H, M: 3, shape: 'box', bot: 1, f: 2, ans: paintCount(H, 1)[2] };
}
/* 투영도: 위(놓인 칸), 앞(세로줄 x마다 최고 높이), 옆(가로줄 y마다 최고 높이) */
function projViews(H) {
  const n = H.length;
  return { top: H.map(r => r.map(v => v > 0 ? 1 : 0)), fr: H.map(r => Math.max(...r)), sd: H[0].map((_, y) => Math.max(...H.map(r => r[y]))) };
}
/* 세 투영도에 맞는 모든 쌓기를 전부 따져 최소·최대 개수를 구한다 */
function projRange(V) {
  const n = V.fr.length, cells = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (V.top[x][y]) cells.push([x, y, Math.min(V.fr[x], V.sd[y])]);
  let mn = 1e9, mx = -1, cnt = 0;
  const cur = Array.from({ length: n }, () => Array(n).fill(0));
  const go = (i, sum) => {
    if (i === cells.length) {
      for (let x = 0; x < n; x++) if (Math.max(...cur[x]) !== V.fr[x]) return;
      for (let y = 0; y < n; y++) if (Math.max(...cur.map(r => r[y])) !== V.sd[y]) return;
      cnt++; if (sum < mn) mn = sum; if (sum > mx) mx = sum; return;
    }
    const [x, y, cap] = cells[i];
    for (let v = 1; v <= cap; v++) { cur[x][y] = v; go(i + 1, sum + v); }
    cur[x][y] = 0;
  };
  go(0, 0);
  return { mn, mx, cnt };
}
function genProj(cf) {
  const c = cf.pj;
  for (let t = 0; t < 200; t++) {
    const n = 3, H = Array.from({ length: n }, () => Array.from({ length: n }, () => h.rnd(4) ? 1 + h.rnd(c.M) : 0));
    const V = projViews(H);
    if (V.fr.some(v => !v) || V.sd.some(v => !v)) continue;
    if (Math.max(...V.fr) < c.M - 1) continue;
    const R = projRange(V);
    if (R.mx - R.mn < 3) continue;
    const ask = Math.random() < c.mn ? 'min' : 'max';
    return { k: 'proj', n, V, ask, mn: R.mn, mx: R.mx, ans: ask === 'min' ? R.mn : R.mx };
  }
  const V = projViews([[3, 1, 2], [1, 0, 1], [2, 1, 1]]), R = projRange(V);
  return { k: 'proj', n: 3, V, ask: 'max', mn: R.mn, mx: R.mx, ans: R.mx };
}

/* ---- 사각형: 격자 선분(hz 가로, vt 세로) ---- */
function rectList(q, sqOnly) {
  const { a, b, hz, vt } = q;
  const hRun = (r, c1, c2) => { for (let c = c1; c < c2; c++) if (!hz[r][c]) return false; return true; };
  const vRun = (c, r1, r2) => { for (let r = r1; r < r2; r++) if (!vt[r][c]) return false; return true; };
  let n = 0;
  for (let x1 = 0; x1 < a; x1++) for (let x2 = x1 + 1; x2 <= a; x2++)
    for (let y1 = 0; y1 < b; y1++) for (let y2 = y1 + 1; y2 <= b; y2++) {
      if (sqOnly && x2 - x1 !== y2 - y1) continue;
      if (hRun(y1, x1, x2) && hRun(y2, x1, x2) && vRun(x1, y1, y2) && vRun(x2, y1, y2)) n++;
    }
  return n;
}
const rectAns = q => rectList(q, false);
function gridLines(a, b, p) {
  const hz = [], vt = [];
  for (let r = 0; r <= b; r++) { hz.push([]); for (let c = 0; c < a; c++) hz[r].push(r === 0 || r === b || Math.random() > p ? 1 : 0); }
  for (let r = 0; r < b; r++) { vt.push([]); for (let c = 0; c <= a; c++) vt[r].push(c === 0 || c === a || Math.random() > p ? 1 : 0); }
  return { a, b, hz, vt };
}
/* 다른 선과 이어지지 않는 '떠 있는' 선분(양 끝 모두 다른 선이 없음)은 헷갈리니 지운다 */
function tidy(g) {
  const { a, b, hz, vt } = g;
  const deg = (r, c) => (c > 0 && hz[r][c - 1] ? 1 : 0) + (c < a && hz[r][c] ? 1 : 0) + (r > 0 && vt[r - 1][c] ? 1 : 0) + (r < b && vt[r][c] ? 1 : 0);
  for (let k = 0; k < 4; k++) {
    for (let r = 0; r <= b; r++) for (let c = 0; c < a; c++) if (hz[r][c] && (deg(r, c) === 1 || deg(r, c + 1) === 1)) hz[r][c] = 0;
    for (let r = 0; r < b; r++) for (let c = 0; c <= a; c++) if (vt[r][c] && (deg(r, c) === 1 || deg(r + 1, c) === 1)) vt[r][c] = 0;
  }
  return g;
}
function genRect(cf) {
  const c = cf.rc;
  return retry(() => { const g = tidy(gridLines(rin(c.a), rin(c.b), c.p[0] + Math.random() * (c.p[1] - c.p[0]))); g.k = 'rect'; g.ans = rectAns(g); return g; }, c.r);
}
function genSq(cf) {
  const c = cf.sq;
  return retry(() => { const g = tidy(gridLines(rin(c.a), rin(c.b), c.p[0] + Math.random() * (c.p[1] - c.p[0]))); g.k = 'sq'; g.rects = rectAns(g); g.ans = rectList(g, true); return g; }, c.r);
}
/* 겹친 사각형: 격자 위에 직사각형 k개를 겹쳐 그림 → 선이 만드는 모든 직사각형 */
function genOvl(cf) {
  const c = cf.ov, [a, b] = c.L;
  return retry(() => {
    const g = { a, b, hz: Array.from({ length: b + 1 }, () => Array(a).fill(0)), vt: Array.from({ length: b }, () => Array(a + 1).fill(0)), rs: [] };
    /* 겹친 사각형끼리 변이 같은 선 위에 놓이면 구분이 어려우니 x·y 좌표를 모두 다르게 뽑아 짝지음 */
    const xs = h.shuffle([...Array(a + 1).keys()]).slice(0, 2 * c.k), ys = h.shuffle([...Array(b + 1).keys()]).slice(0, 2 * c.k);
    for (let i = 0; i < c.k; i++) {
      const x = Math.min(xs[2 * i], xs[2 * i + 1]), w = Math.abs(xs[2 * i] - xs[2 * i + 1]), y = Math.min(ys[2 * i], ys[2 * i + 1]), hh = Math.abs(ys[2 * i] - ys[2 * i + 1]);
      if (w < 2 || hh < 2) return null;
      g.rs.push([x, y, w, hh]);
      for (let t = x; t < x + w; t++) { g.hz[y][t] = 1; g.hz[y + hh][t] = 1; }
      for (let t = y; t < y + hh; t++) { g.vt[t][x] = 1; g.vt[t][x + w] = 1; }
    }
    /* 모든 사각형이 다른 사각형과 하나 이상 겹쳐야 함 */
    const ov = (A, B) => A[0] < B[0] + B[2] && B[0] < A[0] + A[2] && A[1] < B[1] + B[3] && B[1] < A[1] + A[3];
    if (!g.rs.every((A, i) => g.rs.some((B, j) => i !== j && ov(A, B)))) return null;
    g.k = 'ovl'; g.ans = rectAns(g); delete g.rs;
    return g;
  }, c.r, 500);
}

/* ---- 삼각형: 선분 목록(정수 좌표) → 모든 교점을 꼭짓점 후보로, 세 변이 모두 그려진 삼각형 수 ---- */
const EPS = 1e-7;
function triAns(segs) {
  const P = [];
  const add = (x, y) => { if (!P.some(p => Math.abs(p[0] - x) < EPS && Math.abs(p[1] - y) < EPS)) P.push([x, y]); };
  for (const s of segs) { add(s[0], s[1]); add(s[2], s[3]); }
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const [x1, y1, x2, y2] = segs[i], [x3, y3, x4, y4] = segs[j];
    const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4); if (Math.abs(d) < EPS) continue;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d, u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d;
    if (t > -EPS && t < 1 + EPS && u > -EPS && u < 1 + EPS) add(x1 + t * (x2 - x1), y1 + t * (y2 - y1));
  }
  /* 두 점이 그려진 선분(들)로 곧게 이어져 있는가 */
  const conn = (A, B) => {
    const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy, iv = [];
    for (const [x1, y1, x2, y2] of segs) {
      const c1 = (x1 - A[0]) * dy - (y1 - A[1]) * dx, c2 = (x2 - A[0]) * dy - (y2 - A[1]) * dx;
      if (Math.abs(c1) > EPS * 10 || Math.abs(c2) > EPS * 10) continue;
      const t1 = ((x1 - A[0]) * dx + (y1 - A[1]) * dy) / L2, t2 = ((x2 - A[0]) * dx + (y2 - A[1]) * dy) / L2;
      iv.push([Math.min(t1, t2), Math.max(t1, t2)]);
    }
    iv.sort((p, q) => p[0] - q[0]);
    let reach = 0;
    for (const [s, e] of iv) { if (s > reach + EPS) break; if (e > reach) reach = e; }
    return iv.length && iv[0][0] <= EPS && reach >= 1 - EPS;
  };
  const n = P.length, C = Array.from({ length: n }, () => Array(n).fill(false));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) C[i][j] = C[j][i] = conn(P[i], P[j]);
  let cnt = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (C[i][j]) for (let k = j + 1; k < n; k++) if (C[i][k] && C[j][k]) {
    const cr = (P[j][0] - P[i][0]) * (P[k][1] - P[i][1]) - (P[j][1] - P[i][1]) * (P[k][0] - P[i][0]);
    if (Math.abs(cr) > EPS * 10) cnt++;
  }
  return cnt;
}
/* 부채꼴형: 큰 삼각형 + 꼭짓점에서 밑변으로 k개 선 + 밑변과 평행한 선 m개 */
function triFan(k, m) {
  const W = 60, Hh = 50, segs = [[0, 0, -W / 2, Hh], [0, 0, W / 2, Hh], [-W / 2, Hh, W / 2, Hh]];
  for (let i = 1; i <= k; i++) segs.push([0, 0, -W / 2 + W * i / (k + 1), Hh]);
  for (let j = 1; j <= m; j++) { const y = Hh * j / (m + 1), hw = W / 2 * j / (m + 1); segs.push([-hw, y, hw, y]); }
  return segs;
}
/* 격자형: a×b 칸 직사각형 + 칸마다 대각선(없음/↘/↗/X) */
function triGrid(a, b) {
  const segs = [];
  for (let r = 0; r <= b; r++) segs.push([0, r, a, r]);
  for (let c = 0; c <= a; c++) segs.push([c, 0, c, b]);
  let any = 0;
  for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) {
    const t = h.pick([0, 1, 1, 2, 2, 3]);
    if (t & 1) { segs.push([x, y, x + 1, y + 1]); any++; }
    if (t & 2) { segs.push([x + 1, y, x, y + 1]); any++; }
  }
  return any >= 2 ? segs : null;
}
function genTri(cf) {
  const c = cf.tr;
  return retry(() => {
    const fan = Math.random() < c.fan;
    const segs = fan ? triFan(rin(c.k), rin(c.m)) : triGrid(rin(c.g), rin([2, c.g[1]]));
    if (!segs) return null;
    return { k: 'tri', tpl: fan ? 'fan' : 'grid', segs, ans: triAns(segs) };
  }, c.r);
}

const GEN = { stack: genStack, box: genBox, paint: genPaint, proj: genProj, rect: genRect, sq: genSq, ovl: genOvl, tri: genTri };
const FAM = k => ['stack', 'box', 'paint', 'proj'].includes(k) ? 'cube' : 'rect';
/* 8라운드 유형 순서: 홀수 라운드 큐브 계열, 짝수 라운드 사각형 계열. 계열마다 유형 풀을 섞어 돌림(같은 유형 연속 금지) */
function makePlan(cf, R) {
  const seq = pool => { const out = []; while (out.length < R) { let s = h.shuffle(pool); if (out.length && s[0] === out[out.length - 1]) s = s.slice(1).concat(s[0]); out.push(...s); } return out; };
  const A = seq(cf.cube), B = seq(cf.rect), plan = [];
  for (let r = 1; r <= R; r++) plan.push(r % 2 ? A[(r - 1) >> 1] : B[(r - 1) >> 1]);
  return plan;
}
const genQ = (r, cf, plan) => GEN[plan[r - 1]](cf);

/* ---- 그림 ---- */
const f1 = v => (Math.round(v * 10) / 10).toString();
function cubeSVG(H, M, o) {
  o = o || {};
  const pal = o.pal || WOOD, nx = H.length, ny = H[0].length, s = 26, cx = 0.866 * s;
  M = Math.max(M || 4, ...H.map(r => Math.max(...r)));
  const P = (x, y, z) => f1((x - y) * cx) + ',' + f1((x + y) * s / 2 - z * s);
  const XY = p => P(...p).split(',');
  const poly = (pts, fill) => `<polygon points="${pts.map(p => P(...p)).join(' ')}" fill="${fill}" stroke="${pal.edge}" stroke-width="1.4" stroke-linejoin="round"/>`;
  const grain = (a, b) => { const A = XY(a), B = XY(b); return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${pal.grain}" stroke-width="1.1"/>`; };
  let out = '';
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++)
    out += `<polygon points="${[P(x, y, 0), P(x + 1, y, 0), P(x + 1, y + 1, 0), P(x, y + 1, 0)].join(' ')}" fill="#ececec" stroke="#c9c9c9" stroke-width="1"/>`;
  const cubes = [];
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < H[x][y]; z++) cubes.push([x, y, z]);
  cubes.sort((A, B) => (A[0] + A[1] + A[2]) - (B[0] + B[1] + B[2]) || A[2] - B[2]);
  for (const [x, y, z] of cubes) {
    out += poly([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], pal.top);
    if (!o.flat) out += grain([x + .15, y + .35, z + 1], [x + .85, y + .35, z + 1]) + grain([x + .2, y + .68, z + 1], [x + .8, y + .68, z + 1]);
    out += poly([[x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x, y + 1, z]], pal.left);
    if (!o.flat) out += grain([x + .12, y + 1, z + .62], [x + .88, y + 1, z + .62]);
    out += poly([[x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x + 1, y, z]], pal.right);
    if (!o.flat) out += grain([x + 1, y + .12, z + .38], [x + 1, y + .88, z + .38]);
  }
  if (o.box) {
    const B = [[0, 0], [nx, 0], [nx, ny], [0, ny]], e = [];
    /* 맨 뒤 아래 꼭짓점(0,0,0)에 붙은 세 모서리는 가려지므로 그리지 않음 */
    for (let i = 0; i < 4; i++) { const [a1, b1] = B[i], [a2, b2] = B[(i + 1) % 4]; if (i && i < 3) e.push([[a1, b1, 0], [a2, b2, 0]]); e.push([[a1, b1, M], [a2, b2, M]]); if (i) e.push([[a1, b1, 0], [a1, b1, M]]); }
    out += `<g stroke="#e0302a" stroke-width="2" stroke-dasharray="5 4" fill="none" stroke-linecap="round">${e.map(([a, b]) => { const A = XY(a), Bq = XY(b); return `<line x1="${A[0]}" y1="${A[1]}" x2="${Bq[0]}" y2="${Bq[1]}"/>`; }).join('')}</g>`;
  }
  const pad = 10, x0 = -ny * cx - pad, W = (nx + ny) * cx + pad * 2, top = M * s + pad, Hh = (nx + ny) * s / 2 + M * s + pad * 2;
  return `<svg class="count-svg" viewBox="${f1(x0)} ${f1(-top)} ${f1(W)} ${f1(Hh)}" role="img" aria-label="${o.label || '쌓인 큐브 그림'}"><rect x="${f1(x0)}" y="${f1(-top)}" width="${f1(W)}" height="${f1(Hh)}" fill="#fff"/><ellipse cx="${f1((nx - ny) * cx / 2)}" cy="${f1((nx + ny) * s / 2 + 2)}" rx="${f1((nx + ny) * cx * 0.45)}" ry="${f1(s * 0.35)}" fill="rgba(0,0,0,.08)"/>${out}</svg>`;
}
/* 투영도 3장: 위에서 본 모양(가운데) + 앞모습(아래, 세로줄 맞춤) + 오른쪽 옆모습(오른쪽, 가로줄 맞춤) */
function projSVG(q) {
  const { n, V } = q, u = 30, M = Math.max(...V.fr, ...V.sd), g = 34, ox = 16, oy = 30;
  const sq = (x, y, f) => `<rect x="${x}" y="${y}" width="${u}" height="${u}" fill="${f}" stroke="#111" stroke-width="2"/>`;
  let out = '';
  // 위
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) out += V.top[x][y] ? sq(ox + x * u, oy + y * u, '#f1d29b') : `<rect x="${ox + x * u}" y="${oy + y * u}" width="${u}" height="${u}" fill="#fff" stroke="#c9c9c9" stroke-width="1.2" stroke-dasharray="3 3"/>`;
  // 앞: 위 그림 아래쪽, 바닥선에서 위로
  const fy = oy + n * u + g + M * u;
  for (let x = 0; x < n; x++) for (let z = 0; z < V.fr[x]; z++) out += sq(ox + x * u, fy - (z + 1) * u, '#d49a55');
  out += `<line x1="${ox - 6}" y1="${fy}" x2="${ox + n * u + 6}" y2="${fy}" stroke="#111" stroke-width="3"/>`;
  // 옆(오른쪽에서): 위 그림 오른쪽, 왼쪽 바닥선에서 오른쪽으로 눕혀 그림
  const sx = ox + n * u + g;
  for (let y = 0; y < n; y++) for (let z = 0; z < V.sd[y]; z++) out += sq(sx + z * u, oy + y * u, '#a86a32');
  out += `<line x1="${sx}" y1="${oy - 6}" x2="${sx}" y2="${oy + n * u + 6}" stroke="#111" stroke-width="3"/>`;
  // 맞춤 안내선
  let guide = '';
  for (let x = 0; x <= n; x++) guide += `<line x1="${ox + x * u}" y1="${oy + n * u}" x2="${ox + x * u}" y2="${fy - M * u}" />`;
  for (let y = 0; y <= n; y++) guide += `<line x1="${ox + n * u}" y1="${oy + y * u}" x2="${sx}" y2="${oy + y * u}" />`;
  const tx = (x, y, t, a) => `<text x="${x}" y="${y}" font-size="13" font-weight="700" fill="#111" text-anchor="${a || 'start'}">${t}</text>`;
  const W = sx + M * u + 16, Hh = fy + 26;
  return `<svg class="count-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="위·앞·옆에서 본 모양"><rect width="${W}" height="${Hh}" fill="#fff"/><g stroke="#bbb" stroke-width="1" stroke-dasharray="2 4">${guide}</g>${out}${tx(ox, oy - 10, '위에서 본 모양')}${tx(sx, oy - 10, '오른쪽에서 본 모양')}${tx(ox, fy + 19, '앞에서 본 모양')}${tx(ox + n * u / 2, oy + n * u + 16, '▼ 앞', 'middle')}</svg>`;
}
function rectSVG(q, nails) {
  const u = 52, pad = 14, { a, b, hz, vt } = q;
  let out = '';
  for (let r = 0; r <= b; r++) for (let c = 0; c < a; c++) if (hz[r][c]) out += `<line x1="${pad + c * u}" y1="${pad + r * u}" x2="${pad + (c + 1) * u}" y2="${pad + r * u}"/>`;
  for (let r = 0; r < b; r++) for (let c = 0; c <= a; c++) if (vt[r][c]) out += `<line x1="${pad + c * u}" y1="${pad + r * u}" x2="${pad + c * u}" y2="${pad + (r + 1) * u}"/>`;
  let dots = '';
  if (nails !== false) for (let r = 0; r <= b; r++) for (let c = 0; c <= a; c++) dots += `<circle cx="${pad + c * u}" cy="${pad + r * u}" r="4.6" fill="#8a8a8a" stroke="#3a3a3a" stroke-width="1.2"/><circle cx="${pad + c * u - 1.3}" cy="${pad + r * u - 1.3}" r="1.5" fill="#fff" opacity=".8"/>`;
  const W = a * u + pad * 2, Hh = b * u + pad * 2;
  return `<svg class="count-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${nails === false ? '겹쳐 그린 사각형' : '못과 실로 만든 사각형 판'}"><rect x="1" y="1" width="${W - 2}" height="${Hh - 2}" rx="10" fill="${nails === false ? '#fff' : WOOD.top}" stroke="${nails === false ? '#ddd' : WOOD.right}" stroke-width="2"/>${nails === false ? '' : `<rect x="5" y="5" width="${W - 10}" height="${Hh - 10}" rx="7" fill="none" stroke="${WOOD.grain}" stroke-width="1.2"/>`}<g stroke="#111" stroke-width="3.4" stroke-linecap="round">${out}</g>${dots}</svg>`;
}
function triSVG(q) {
  const S = q.segs, xs = S.flatMap(s => [s[0], s[2]]), ys = S.flatMap(s => [s[1], s[3]]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sc = 300 / Math.max(x1 - x0, (y1 - y0) * 1.1), pad = 14, X = x => f1(pad + (x - x0) * sc), Y = y => f1(pad + (y - y0) * sc);
  const W = (x1 - x0) * sc + pad * 2, Hh = (y1 - y0) * sc + pad * 2;
  return `<svg class="count-svg" viewBox="0 0 ${f1(W)} ${f1(Hh)}" role="img" aria-label="선으로 나눈 도형"><rect width="${f1(W)}" height="${f1(Hh)}" fill="#fff"/><g stroke="#111" stroke-width="3" stroke-linecap="round">${S.map(s => `<line x1="${X(s[0])}" y1="${Y(s[1])}" x2="${X(s[2])}" y2="${Y(s[3])}"/>`).join('')}</g></svg>`;
}
const FACE = ['0개', '1개', '2개', '3개'];
/* 유형별 제목·질문·도움말·그림 */
const T = {
  stack: { t: '큐브 세기', i: 'cube', q: () => '큐브는 모두 몇 개?', s: () => '보이지 않는 아래칸·뒤칸은 모두 채워져 있어요', svg: q => cubeSVG(q.H, q.M) },
  box: { t: '상자 채우기', i: 'package', q: () => '빨간 점선 상자를 꽉 채우려면 몇 개 더?', s: () => '보이지 않는 아래칸은 채워져 있어요 · 상자는 바닥판 전체 × 가장 높은 기둥 높이', svg: q => cubeSVG(q.H, q.M, { box: 1, label: '쌓인 큐브와 점선 상자' }) },
  paint: { t: '칠한 면 세기', i: 'paint-brush', q: q => `칠해진 면이 정확히 ${FACE[q.f]}인 작은 큐브는?`,
    s: q => q.shape === 'stack' ? '뒤·옆 등 보이지 않는 겉면까지 모두 칠했어요 · 바닥면은 안 칠함 · 보이지 않는 아래칸은 채워져 있어요' : `작은 큐브를 붙인 직육면체의 겉면을 칠했어요 · ${q.bot ? '바닥면까지 6면 모두 칠함' : '바닥면은 안 칠함(나머지 5면만)'}`,
    svg: q => cubeSVG(q.H, q.M, { pal: PAINT, flat: 1, label: '겉면을 칠한 큐브 덩어리' }) },
  proj: { t: '투영도 추리', i: 'cube-focus', q: q => `큐브는 ${q.ask === 'min' ? '최소' : '최대'} 몇 개?`, s: () => '위·앞·오른쪽에서 본 모양이에요 · 앞모습은 세로줄마다, 옆모습은 가로줄마다 가장 높은 높이 · 큐브는 바닥부터 쌓여 있어요', svg: projSVG },
  rect: { t: '직사각형 세기', i: 'squares-four', q: () => '직사각형은 몇 개?', s: () => '네 변이 모두 선으로 그려진 것 · 정사각형·큰 사각형도 포함', svg: q => rectSVG(q) },
  sq: { t: '정사각형만 세기', i: 'square', q: () => '정사각형은 몇 개?', s: () => '네 변이 모두 선으로 그려진 정사각형만 · 크기 상관없이 (못 간격은 모두 같아요)', svg: q => rectSVG(q) },
  ovl: { t: '겹친 사각형', i: 'intersect-square', q: () => '직사각형은 몇 개?', s: () => '겹쳐 그린 선이 만드는 직사각형 모두 · 정사각형·큰 사각형도 포함', svg: q => rectSVG(q, false) },
  tri: { t: '삼각형 세기', i: 'triangle', q: () => '삼각형은 몇 개?', s: () => '세 변이 모두 선으로 그려진 삼각형 · 크기 상관없이 모두', svg: triSVG }
};
const TK = k => T[k] || (k === 'cube' ? T.stack : T.rect);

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
  name: '큐브·네모 세기', cat: 'puzzle', tag: '눈썰미 스피드', min: 1, time: '약 8분', noChat: true,
  blurb: '숨은 큐브, 칠해진 면, 투영도, 겹친 사각형과 삼각형까지. 가장 빨리, 정확하게 세어라.',
  icon: `<svg viewBox="0 0 64 64"><polygon points="20,14 32,8 44,14 32,20" fill="#f1d29b" stroke="#4a2f14" stroke-width="1.5"/><polygon points="20,14 32,20 32,34 20,28" fill="#d49a55" stroke="#4a2f14" stroke-width="1.5"/><polygon points="32,20 44,14 44,28 32,34" fill="#a86a32" stroke="#4a2f14" stroke-width="1.5"/><rect x="10" y="40" width="44" height="16" fill="none" stroke="#1b1b1f" stroke-width="3"/><line x1="30" y1="40" x2="30" y2="56" stroke="#1b1b1f" stroke-width="3"/><line x1="42" y1="40" x2="42" y2="56" stroke="#000" stroke-width="3"/></svg>`,
  art: ART,
  rules: [
    '라운드마다 그림이 하나 나와요. 큐브 문제와 도형 문제가 번갈아 나오고, 유형은 라운드마다 바뀌어요.',
    '큐브 문제: 쌓인 큐브 세기, 점선 상자를 채우려면 더 필요한 큐브 수, 겉면을 칠한 덩어리에서 칠해진 면이 정확히 몇 개인 큐브 수, 위·앞·옆 모습으로 최소/최대 개수 추리(중·상).',
    '쌓기 그림에서 보이지 않는 아래칸·뒤칸은 모두 채워져 있어요. 그림 아래 안내문에 그 판의 규칙이 적혀 있어요.',
    '도형 문제: 선으로 그려진 직사각형 세기, 정사각형만 세기, 겹쳐 그린 사각형 세기(중·상), 대각선이 있는 도형의 삼각형 세기.',
    '라운드마다 제한 시간 안에 답을 한 번만 낼 수 있어요. 난이도가 높을수록 그림이 크고 유형이 많아요.',
    '맞힌 사람 중 가장 빨리 낸 사람은 2점, 나머지 맞힌 사람은 1점이에요. 8라운드 합계로 순위를 정해요.'
  ],
  diffs: ['6가지 유형 · 45초', '8가지 유형 · 50초', '최대 크기 · 60초'],
  init(order, now, R) { const cf = h.clone(h.byDiff(R, CFG)), plan = makePlan(cf, ROUNDS); return { r: 1, R: ROUNDS, cf, plan, ph: 'q', end: now + cf.qt, q: genQ(1, cf, plan), res: null, hist: [] }; },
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
      st.r++; st.q = genQ(st.r, st.cf, st.plan); st.res = null; st.ph = 'q'; st.end = now + st.cf.qt;
      return true;
    }
    return false;
  },
  view(c) {
    const st = c.st, q = st.q, mine = c.acts[c.me], done = mine && mine.r === st.r, ty = TK(q.k), Q = st.ph === 'q', res = st.res;
    let out = `<div class="phase"><h2>${ic(ty.i, true)} ${ty.t}</h2><div class="count-top">${rdots(st.r, st.R)}${tmr(st.end, Q ? st.cf.qt : RT)}</div></div>`;
    out += `<div class="count-pic">${ty.svg(q)}${Q ? '' : `<span class="count-badge pop" aria-label="정답">${res.ans}</span>`}</div>`;
    out += `<div class="count-qrow"><span class="count-qi">${ic(ty.i)}</span><div><p class="count-q">${ty.q(q)}</p><p class="mut sm">${ty.s(q)}</p></div></div>`;
    if (!Q && q.k === 'proj') out += `<p class="mut sm" style="margin-top:6px">가능한 개수: 최소 ${q.mn} · 최대 ${q.mx}</p>`;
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
    return `<h3 style="margin:22px 0 8px;font-size:20px">${ic('clock-counter-clockwise')} 라운드 기록</h3><div class="count-hist">${st.hist.map(x => `<div class="count-hr"><span class="n">${x.r}</span>${ic(TK(x.k).i, true)}<span class="mut sm">${TK(x.k).t}</span><b>${x.ans}</b><span class="count-ppl" style="margin:0">${x.right.length ? x.right.map((p, i) => `<span class="count-pp${i === 0 ? ' on' : ''}">${av(p, 20)}${h.esc(c.nm(p))}</span>`).join('') : '<span class="mut sm">맞힌 사람 없음</span>'}</span></div>`).join('')}</div>`;
  },
  mon(c) {
    const st = c.st, Q = st.ph === 'q', res = st.res, rows = {};
    for (const p of c.order) {
      const a = c.acts[p], on = a && a.r === st.r;
      if (Q) rows[p] = on ? { s: 'done', t: '제출함', at: a.at } : { s: 'play', t: '세는 중' };
      else { const ri = res.right.indexOf(p); rows[p] = ri >= 0 ? { s: 'ok', t: ri ? '정답 +1' : '가장 빠른 정답 +2', at: on ? a.at : 0 } : res.picks[p] == null ? { s: 'bad', t: '답 없음' } : { s: 'bad', t: '오답' }; }
    }
    const n = c.order.filter(p => c.acts[p] && c.acts[p].r === st.r).length;
    return { head: `라운드 ${st.r} / ${st.R} · ${TK(st.q.k).t}`, until: st.end, total: Q ? st.cf.qt : RT, rows,
      note: Q ? `${c.order.length}명 중 ${n}명 제출` : `${res.right.length}명 정답` };
  },
  bot(c, pid) {
    const st = c.st, a = c.acts[pid];
    if (st.ph !== 'q' || (a && a.r === st.r)) return null;
    const k = [(c.R && c.R.gid) || '', pid, st.r], el = c.now - (st.end - st.cf.qt);
    if (el < st.cf.qt * (0.25 + rf(...k, 't') * 0.5)) return null;
    let v = st.q.ans;
    if (rf(...k, 'w') < 0.3) v = Math.max(0, v + (rf(...k, 's') < 0.5 ? -1 : 1) * (1 + Math.floor(rf(...k, 'd') * 2)));
    return { r: st.r, v, _d: 400 };
  },
  tip(c) {
    const st = c.st, a = c.acts[c.me];
    if (st.ph !== 'q') return '정답과 내 답을 비교해 보고 다음 그림을 기다리세요.';
    if (a && a.r === st.r) return '답을 냈어요. 다른 사람이 낼 때까지 기다리세요.';
    return '그림을 잘 보고 개수를 세어 숫자로 입력하세요. 한 번만 낼 수 있어요.';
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
BIS._count = { GEN, CFG, T, makePlan, rectAns, rectList, triAns, paintCount, projViews, projRange, cubeAns, cubeOk, cubeSVG, rectSVG, projSVG, triSVG };
})();
