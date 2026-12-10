/* 수식 피라미드: 라운드마다 놓인 숫자 타일 중 4~5개와 + − × ÷ ^ 기호로 목표 숫자를 먼저 만드는 사람이 점수 */
(function(){
const { h } = BIS;
const OPS = ['+', '-', '*', '/', '^'];
const OPN = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };
const MAXV = 9999;
/* 난이도: 타일 수(라운드별 가능) · 식에 쓰는 숫자 개수(k, 라운드별) · 목표 범위 · 목표를 만드는 숫자 조합 수 상한 · 라운드 제한 시간(초) */
const CFG = [
  { n: 7, ks: [4, 4, 4, 4, 4, 4, 4, 4], lo: 10, hi: 99, cap: 3, sec: 90 },
  { n: [8, 8, 8, 8, 7, 7, 7, 7], ks: [4, 4, 4, 4, 5, 5, 5, 5], lo: 20, hi: 199, cap: 2, sec: 100 },
  { n: 8, ks: [5, 5, 5, 5, 5, 5, 5, 5], lo: 40, hi: 399, cap: 1, sec: 120 }
];
const cfgOf = st => (st && st.cfg) || CFG[0];
const BOTP = {}; /* 튜토리얼 봇 라운드별 계획 */
/* 우선순위: ^ (오른쪽부터, 지수는 2·3만) > × ÷ (왼쪽부터, 나누어떨어질 때만) > + − (왼쪽부터). 결과·중간값은 정수, |값| ≤ 9999 */
function evalExpr(nums, ops) {
  const v = nums.slice(), o = ops.slice();
  for (let i = o.length - 1; i >= 0; i--) if (o[i] === '^') {
    const e = v[i + 1]; if (e !== 2 && e !== 3) return { e: '^ 뒤에는 2나 3만 와요' };
    const r = v[i] ** e; if (Math.abs(r) > MAXV) return { e: '수가 너무 커요' };
    v.splice(i, 2, r); o.splice(i, 1);
  }
  for (let i = 0; i < o.length;) {
    if (o[i] !== '*' && o[i] !== '/') { i++; continue; }
    const a = v[i], b = v[i + 1]; let r;
    if (o[i] === '*') r = a * b;
    else { if (b === 0) return { e: '0으로 나눌 수 없어요' }; if (a % b) return { e: `${a} ÷ ${b} 나누어떨어지지 않아요` }; r = a / b; }
    if (Math.abs(r) > MAXV) return { e: '수가 너무 커요' };
    v.splice(i, 2, r); o.splice(i, 1);
  }
  let s = v[0];
  for (let i = 0; i < o.length; i++) { s = o[i] === '+' ? s + v[i + 1] : s - v[i + 1]; if (Math.abs(s) > MAXV) return { e: '수가 너무 커요' }; }
  return { v: s };
}
/* tiles 중 k개를 한 번씩 써서 lo~hi 정수를 만드는 모든 식 → 목표별 { sets: 숫자 조합(타일 비트마스크), ex: 식 개수, np: ^ 없이도 되는지, s: 예시 }
   같은 값 타일은 앞 번호부터 쓰도록 중복을 줄여서 조합 마스크가 값 묶음과 1:1이 됨 */
function solve(tiles, k, lo, hi) {
  const n = tiles.length, map = {}, pt = [], po = [];
  function fac(used, cnt, sum, term, top, pw) {
    let sv = 0;
    for (let i = 0; i < n; i++) {
      if (used >> i & 1) continue; const v = tiles[i]; if (sv >> v & 1) continue; sv |= 1 << v;
      pt[cnt] = i; app(used | 1 << i, cnt + 1, sum, term, top, v, pw);
      if (cnt + 1 < k) {
        let se = 0;
        for (let j = 0; j < n; j++) {
          if (j === i || used >> j & 1) continue; const e = tiles[j]; if ((e !== 2 && e !== 3) || se >> e & 1) continue; se |= 1 << e;
          pt[cnt + 1] = j; po[cnt] = '^'; app(used | 1 << i | 1 << j, cnt + 2, sum, term, top, e === 2 ? v * v : v * v * v, pw + 1);
        }
      }
    }
  }
  function app(used, cnt, sum, term, top, f, pw) {
    let t;
    if (top === '+') t = f; else if (top === '-') t = -f; else if (top === '*') t = term * f; else { if (term % f) return; t = term / f; }
    if (t > MAXV || t < -MAXV) return;
    if (cnt === k) {
      const v = sum + t; if (v < lo || v > hi) return;
      const m = map[v] || (map[v] = { sets: new Set(), ex: 0, np: false, s: null });
      m.sets.add(used); m.ex++; if (!pw) m.np = true;
      if (!m.s || (pw && !m.s.o.includes('^'))) m.s = { t: pt.slice(0, k), o: po.slice(0, k - 1) };
      return;
    }
    po[cnt - 1] = '+'; fac(used, cnt, sum + t, 0, '+', pw);
    po[cnt - 1] = '-'; fac(used, cnt, sum + t, 0, '-', pw);
    po[cnt - 1] = '*'; fac(used, cnt, sum, t, '*', pw);
    po[cnt - 1] = '/'; fac(used, cnt, sum, t, '/', pw);
  }
  fac(0, 0, 0, 0, '+', 0);
  return map;
}
/* 타일: 1~9, 같은 값 최대 2장, 2나 3이 하나 이상(거듭제곱용), 1은 최대 1장 */
function makeTiles(n) {
  for (;;) {
    const t = Array.from({ length: n }, () => 1 + h.rnd(9)), c = {};
    t.forEach(v => c[v] = (c[v] || 0) + 1);
    if (Object.values(c).some(x => x > 2) || (c[1] || 0) > 1 || !(c[2] || c[3])) continue;
    return t;
  }
}
/* 라운드 생성: 목표 범위 안 · 숫자 조합 수 ≤ cap 인 목표 중에서 고름.
   없으면 타일을 새로 뽑아 최대 40번, 그래도 없으면 조합 수가 가장 적은 목표로 대체(fb 표시) */
function gen(cf, k, r) {
  const n = Array.isArray(cf.n) ? cf.n[(r - 1) % cf.n.length] : cf.n;
  let best = null;
  for (let tr = 0; tr < 40; tr++) {
    const tiles = makeTiles(n), map = solve(tiles, k, cf.lo, cf.hi);
    const ts = Object.keys(map).map(Number);
    if (!ts.length) continue;
    let pool = ts.filter(t => map[t].sets.size <= cf.cap);
    if (!pool.length) {
      const m = Math.min(...ts.map(t => map[t].sets.size));
      if (!best || m < best.m) best = { m, tiles, map, pool: ts.filter(t => map[t].sets.size === m) };
      continue;
    }
    /* 짝수 라운드는 ^ 가 꼭 필요한 목표, 홀수 라운드는 ^ 없이도 되는 목표 (몇 번 다시 뽑아도 없으면 아무거나) */
    const want = r % 2 === 0 ? (t => !map[t].np) : (t => map[t].np);
    let pp = pool.filter(want);
    if (!pp.length) { if (tr < 3) continue; pp = pool; }
    const pe = pp.filter(t => map[t].ex <= 24); if (pe.length) pp = pe;
    /* 큰 수일수록 조합이 적어 몰리므로 목표 범위를 3등분해 구간부터 고름 */
    const w = (cf.hi - cf.lo + 1) / 3, bk = [0, 1, 2].map(b => pp.filter(t => Math.min(2, Math.floor((t - cf.lo) / w)) === b)).filter(x => x.length);
    const t = h.pick(h.pick(bk));
    return { tiles, target: t, nsol: map[t].sets.size, nex: map[t].ex, s: map[t].s, tries: tr + 1, fb: false };
  }
  if (!best) { const tiles = [2, 3, 4, 5, 6, 7, 8, 9].slice(0, n); best = { tiles, map: solve(tiles, k, 1, 9999) }; best.pool = Object.keys(best.map).map(Number); }
  const t = h.pick(best.pool), m = best.map[t];
  return { tiles: best.tiles, target: t, nsol: m.sets.size, nex: m.ex, s: m.s, tries: 40, fb: true };
}
const exprOf = (tiles, t, o) => t.map((i, x) => (x ? `${OPN[o[x - 1]]} ` : '') + tiles[i]).join(' ').replace(/ \^ /g, '^');
function newRound(st, now) {
  const cf = cfgOf(st), k = cf.ks[(st.r - 1) % cf.ks.length];
  const g = gen(cf, k, st.r);
  st.k = k; st.tiles = g.tiles; st.target = g.target; st.nsol = g.nsol; st.sample = exprOf(g.tiles, g.s.t, g.s.o); st.gfb = g.fb;
  st.locked = {}; st.solved = null; st.reveal = null; st.nextAt = 0; st.timeout = 0;
  st.endAt = cf.sec ? (now || Date.now()) + cf.sec * 1000 : 0;
  return true;
}
function validAct(a, st) {
  const k = st.k;
  if (!a || !Array.isArray(a.t) || !Array.isArray(a.o) || a.t.length !== k || a.o.length !== k - 1) return false;
  if (!a.t.every(i => Number.isInteger(i) && i >= 0 && i < st.tiles.length) || new Set(a.t).size !== k) return false;
  return a.o.every(o => OPS.includes(o));
}
/* 입력 토큰(번갈아 숫자 칸 i / 기호) → 미리보기 */
function preview(st, tk) {
  const nums = [], ops = [];
  tk.forEach((x, i) => i % 2 ? ops.push(x) : nums.push(st.tiles[x]));
  if (!nums.length) return null;
  if (ops.length === nums.length) ops.pop();
  return evalExpr(nums, ops);
}
const tm = (ts, ms) => h.timer ? h.timer(ts, ms) : `${h.until(ts)}초`;
const av = (p, z) => h.avatar ? h.avatar(p, z || 28) : '';
const dots = (r, R) => `<span class="g-eq-dots" aria-label="라운드 ${r}/${R}">${Array.from({ length: R }, (_, i) => `<i class="${i + 1 < r ? 'd' : i + 1 === r ? 'c' : ''}"></i>`).join('')}</span>`;
document.head.insertAdjacentHTML('beforeend', `<style>
.g-equation .g-eq-dots{display:inline-flex;gap:5px;align-items:center}
.g-equation .g-eq-dots i{width:10px;height:10px;border-radius:50%;background:#ddd}
.g-equation .g-eq-dots i.d{background:#000}.g-equation .g-eq-dots i.c{background:#fff;box-shadow:0 0 0 2px #000;width:12px;height:12px}
.g-equation .g-eq-hist{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr));gap:8px;margin-top:12px}
.g-equation .g-eq-hc{display:flex;gap:10px;align-items:center;padding:10px;border-radius:14px;background:var(--card)}
.g-equation .g-eq-hc .tg{flex:none;width:40px;height:40px;border-radius:10px;background:#000;color:#fff;display:grid;place-items:center;font:700 17px Inter,sans-serif}
.g-equation .g-eq-hc div{display:grid;font-size:13px;line-height:1.35}
.g-equation .g-eq-hc b{font-size:15px}
.g-equation .g-eq-ban{display:flex;align-items:center;gap:10px}
.g-equation .g-eq-ban .ph,.g-equation .g-eq-ban .ph-fill{font-size:26px}
@keyframes g-eq-shake{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.g-equation .g-eq-shake{animation:g-eq-shake .3s 2}
.g-equation .g-eq-board{position:relative;background:repeating-linear-gradient(90deg,#0000 0 22px,#00000006 22px 23px),radial-gradient(circle at 50% 0,#fff,#0000 60%),linear-gradient(#f4efe4,#e5dccb);border-radius:16px;padding:18px 12px 22px;box-shadow:inset 0 0 0 1px #dcdcdc}
.g-equation .g-eq-target{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 auto 16px;width:max-content;max-width:100%;background:#000;color:#fff;border-radius:14px;padding:8px 22px;box-shadow:inset 0 0 0 3px #000,inset 0 0 0 5px #fff4}
.g-equation .g-eq-target svg{width:22px;height:22px}
.g-equation .g-eq-target b{font:700 clamp(40px,9vw,60px)/1 Inter,"Noto Sans KR",sans-serif;font-variant-numeric:tabular-nums}
.g-equation .g-eq-pyr{display:grid;gap:8px;justify-content:center}
.g-equation .g-eq-row{display:flex;gap:8px;justify-content:center}
.g-equation .g-eq-tile{position:relative;width:62px;height:62px;border:0;border-radius:12px;cursor:pointer;font:700 30px/1 Inter,sans-serif;color:#1a1a1a;
  background:linear-gradient(160deg,#fffdf6 0%,#f3ecd9 55%,#e6dcc2 100%);box-shadow:inset 0 -5px 0 #cbbd9b,inset 0 0 0 1px #d8cdb0,0 3px 0 #b5a682,0 6px 10px rgba(0,0,0,.18);transition:transform .1s}
.g-equation .g-eq-tile:hover:not(:disabled){transform:translateY(-2px)}
.g-equation .g-eq-tile.sel{transform:translateY(3px);background:linear-gradient(160deg,#2b2b2b,#000);color:#fff;box-shadow:inset 0 -4px 0 #000,0 1px 0 #000}
.g-equation .g-eq-tile:disabled{cursor:default}
.g-equation .g-eq-tile b{position:absolute;top:-8px;right:-8px;background:#fff;color:#000;border-radius:50%;width:22px;height:22px;font:700 12px/22px Inter,sans-serif;box-shadow:0 0 0 2px #000}
.g-equation .g-eq-info{display:flex;justify-content:center;gap:8px;margin:-6px 0 12px;font-size:13px}
.g-equation .g-eq-info span{background:#fff;border-radius:999px;padding:4px 12px;box-shadow:inset 0 0 0 1px #d6d6d6}
.g-equation .g-eq-expr{display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:center;margin-top:16px;min-height:50px}
.g-equation .g-eq-slot{width:42px;height:48px;border-radius:10px;display:grid;place-items:center;font:700 24px Inter,sans-serif;background:#fff;box-shadow:inset 0 0 0 2px #000}
.g-equation .g-eq-slot.e{box-shadow:inset 0 0 0 2px #cfcfcf;color:#bbb}
.g-equation .g-eq-slot.e.cur{box-shadow:inset 0 0 0 2px #000;color:#000;background:#fffdf0}
.g-equation .g-eq-slot.op{width:30px;border-radius:50%;height:30px;font-size:18px}
.g-equation .g-eq-slot.op.pw{background:#000;color:#fff}
.g-equation .g-eq-pv{text-align:center;margin-top:10px;min-height:28px;font-size:15px}
.g-equation .g-eq-pv b{font:700 24px Inter,sans-serif}
.g-equation .g-eq-pv b.hit{text-decoration:underline 3px;text-underline-offset:4px}
.g-equation .g-eq-pv .bad{color:#b00020;font-weight:600}
.g-equation .g-eq-ops{display:flex;gap:8px;margin-top:12px;justify-content:center;flex-wrap:wrap}
.g-equation .g-eq-op{width:48px;height:48px;border-radius:50%;border:0;background:#fff;color:#000;font:700 22px Inter,sans-serif;cursor:pointer;box-shadow:inset 0 0 0 2px #d6d6d6,0 2px 0 #c6c6c6}
.g-equation .g-eq-op.pw{background:#000;color:#fff;box-shadow:0 2px 0 #444}
.g-equation .g-eq-op:disabled{opacity:.35;cursor:default}
.g-equation .g-eq-tile:disabled:not(.sel){opacity:.75}
@media(max-width:400px){.g-equation .g-eq-tile{width:54px;height:54px;font-size:26px}.g-equation .g-eq-slot{width:34px;height:42px;font-size:20px}.g-equation .g-eq-slot.op{width:24px;height:24px;font-size:15px}.g-equation .g-eq-expr{gap:4px}.g-equation .g-eq-op{width:46px;height:46px}}
</style>`);
const ART = `<svg viewBox="0 0 400 300"><defs><linearGradient id="eqA" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#e3d7ba"/></linearGradient><linearGradient id="eqB" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#050505"/></linearGradient><radialGradient id="eqBg" cx=".5" cy=".2"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e9e9e9"/></radialGradient></defs><rect width="400" height="300" fill="url(#eqBg)"/><ellipse cx="200" cy="262" rx="150" ry="16" fill="#000" opacity=".1"/>
${[[200,52],[160,108],[240,108],[120,164],[200,164],[280,164],[80,220],[160,220],[240,220],[320,220]].map(([x,y],i)=>`<g transform="translate(${x-30} ${y-26})"><rect y="6" width="60" height="52" rx="10" fill="#b5a682"/><rect width="60" height="52" rx="10" fill="${i===0||i===4||i===8?'url(#eqB)':'url(#eqA)'}"/><rect x="3" y="3" width="54" height="14" rx="7" fill="#fff" opacity="${i===0||i===4||i===8?.12:.6}"/>${i===0||i===4||i===8?'':`<circle cx="30" cy="27" r="${4+i%3*2}" fill="${['#e63946','#1d4ed8','#2a9d8f'][i%3]}"/>`}</g>`).join('')}</svg>`;
const ICON = `<svg viewBox="0 0 64 64"><g font-family="Inter,sans-serif" font-weight="700" font-size="13" text-anchor="middle"><circle cx="32" cy="12" r="9" fill="#000"/><text x="32" y="17" fill="#fff">7</text><circle cx="22" cy="31" r="9" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><text x="22" y="36" fill="#1b1b1f">3</text><circle cx="42" cy="31" r="9" fill="#ffd400"/><text x="42" y="36" fill="#1b1b1f">×</text><circle cx="12" cy="50" r="9" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><text x="12" y="55" fill="#1b1b1f">5</text><circle cx="32" cy="50" r="9" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><text x="32" y="55" fill="#1b1b1f">2</text><circle cx="52" cy="50" r="9" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><text x="52" y="55" fill="#1b1b1f">9</text></g></svg>`;
/* 타일 배치: 아래 줄부터 4(또는 3)개, 위로 1개씩 줄여 피라미드 */
function rowsOf(n) {
  const rows = []; let w = n >= 7 ? 4 : 3, i = n;
  while (i > 0) { const c = Math.min(w, i); rows.unshift(c); i -= c; w = Math.max(1, w - 1); }
  let s = 0; return rows.map(c => Array.from({ length: c }, () => s++));
}
BIS.reg('equation', {
  name: '수식 피라미드', cat: 'solo', tag: '암산 스피드', min: 2, time: '약 12분', noChat: true,
  blurb: '숫자 4~5개와 + − × ÷ ^ 로 목표 숫자를 가장 먼저 만들어라.',
  diffs: ['숫자4 · 해답≤3 · 90초', '숫자4~5 · 해답≤2', '숫자5 · 해답1 · 120초'],
  art: ART,
  icon: ICON,
  rules: [
    '매 라운드 피라미드에 숫자 타일 7~8개와 목표 숫자가 나와요. 타일 중 4개(상은 5개, 중은 후반 5개)를 골라 하나씩만 쓰고, 사이에 + − × ÷ ^ 를 넣어 목표를 만드세요.',
    '계산 순서는 ^ → × ÷ → + − 이고 같은 순서끼리는 왼쪽부터예요. ^ 뒤에는 2(제곱)나 3(세제곱) 타일만 와요. 예) 2 + 3^2 × 4 = 38',
    '÷는 나누어떨어질 때만, 괄호는 없어요. 식을 채우면 결과가 바로 미리 보여요.',
    '목표를 만드는 숫자 조합은 하 3개, 중 2개, 상 1개 이하라 헷갈리는 타일이 섞여 있어요.',
    '가장 먼저 맞힌 사람이 +1점, 틀리면 −1점이고 그 라운드에는 더 낼 수 없어요. 제한 시간(하 90초·중 100초·상 120초)이 지나거나 모두 막히면 예시 답을 보여 줘요.',
    '8라운드 뒤 점수가 가장 높은 사람이 이겨요.'
  ],
  init(order, now, R) {
    const cfg = h.byDiff(R, CFG);
    const st = { cfg, endAt: 0, tiles: [], k: 4, r: 1, R: 8, hist: [], seen: {}, fb: {}, locked: {}, target: 0, nsol: 0, sample: '', solved: null, reveal: null, nextAt: 0 };
    newRound(st, now);
    return st;
  },
  timer(st) { return st ? (st.nextAt || st.endAt || null) : null; },
  pending() { return []; },
  resolve(R, acts, present, now) {
    const st = R.st; let ch = false;
    if (st.nextAt) {
      if (now < st.nextAt) return false;
      st.r++;
      if (st.r > st.R) { st.r = st.R; R.phase = 'end'; } else newRound(st, now);
      return true;
    }
    const live = R.order.filter(p => present.has(p));
    const fresh = live.map(p => [p, acts[p]]).filter(([p, a]) => a && a.r === st.r && a.n > (st.seen[p] || 0)).sort((x, y) => x[1].at - y[1].at);
    for (const [p, a] of fresh) {
      st.seen[p] = a.n; ch = true;
      if (st.solved) { st.fb[p] = { r: st.r, ok: false, msg: '한발 늦었어요.' }; continue; }
      if (st.locked[p]) continue;
      if (!validAct(a, st)) { st.fb[p] = { r: st.r, ok: false, msg: '식이 완성되지 않았어요 (벌점 없음)' }; continue; }
      const res = evalExpr(a.t.map(i => st.tiles[i]), a.o), expr = exprOf(st.tiles, a.t, a.o);
      if (res.e) { st.fb[p] = { r: st.r, ok: false, msg: `${expr} · ${res.e} (벌점 없음)` }; continue; }
      if (res.v === st.target) {
        R.score[p] = (R.score[p] || 0) + 1;
        st.solved = { p, expr };
        st.hist.unshift({ r: st.r, target: st.target, p, expr });
        st.fb[p] = { r: st.r, ok: true, msg: '정답! +1점' };
        st.nextAt = now + 4000; st.waitMs = 4000;
      } else {
        R.score[p] = (R.score[p] || 0) - 1;
        st.locked[p] = true;
        st.fb[p] = { r: st.r, ok: false, msg: `${expr} = ${res.v} · 오답 −1, 이번 라운드 잠김` };
      }
    }
    if (!st.solved && !st.nextAt && st.endAt && now >= st.endAt) {
      st.reveal = st.sample || '없음'; st.timeout = st.r;
      st.hist.unshift({ r: st.r, target: st.target, p: null, expr: st.reveal });
      st.nextAt = now + 5000; st.waitMs = 5000; st.endAt = 0; return true;
    }
    if (!st.solved && !st.nextAt && live.length && live.every(p => st.locked[p])) {
      st.reveal = st.sample || '없음';
      st.hist.unshift({ r: st.r, target: st.target, p: null, expr: st.reveal });
      st.nextAt = now + 5000; st.waitMs = 5000; st.endAt = 0; ch = true;
    }
    return ch;
  },
  mon(c) {
    const st = c.st, rows = {}, wait = !!st.nextAt;
    for (const p of c.order) {
      const a = c.acts[p];
      if (st.solved && st.solved.p === p) rows[p] = { s: 'ok', t: '정답 +1', at: a && a.r === st.r ? a.at : undefined };
      else if (st.locked[p]) rows[p] = wait ? { s: 'bad', t: '오답 −1' } : { s: 'done', t: '이번 라운드 끝' };
      else rows[p] = wait ? { s: 'wait', t: st.solved ? '한발 늦음' : '못 맞힘' } : { s: 'play', t: '식 만드는 중' };
    }
    return {
      head: `라운드 ${st.r} / ${st.R}`,
      until: wait ? st.nextAt : st.endAt || undefined, total: wait ? (st.waitMs || 4000) : cfgOf(st).sec * 1000,
      note: st.solved ? `${c.nm(st.solved.p)} 님이 먼저 맞혔어요` : st.reveal ? '아무도 못 맞혀 예시 답을 공개했어요' : `숫자 ${st.k}개로 목표 숫자 만들기`,
      rows,
      ctl: c.isHost && !wait ? `<button class="btn sm ghost" data-act="equation-skip"><i class="ph ph-skip-forward"></i> 이 라운드 넘기기</button>` : ''
    };
  },
  bot(c, pid) {
    const st = c.st, a = c.acts[pid];
    if (!st || st.nextAt || st.solved || st.locked[pid] || (a && a.r === st.r)) return null;
    const key = `${c.R.gid}:${st.r}:${pid}`, sec = cfgOf(st).sec || 90;
    let pl = BOTP[key];
    if (!pl) {
      const t0 = st.endAt ? st.endAt - sec * 1000 : c.now, x = Math.random();
      const kind = x < .55 ? 'ok' : x < .75 ? 'bad' : 'none';
      const at = t0 + 1000 * (kind === 'ok' ? Math.min(sec - 4, 40 + h.rnd(46)) : 20 + h.rnd(Math.max(10, sec - 50)));
      pl = BOTP[key] = { kind, at };
    }
    if (pl.kind === 'none' || c.now < pl.at) return null;
    if (!pl.mv) {
      if (pl.kind === 'ok') {
        const m = solve(st.tiles, st.k, st.target, st.target)[st.target];
        if (m && m.s) pl.mv = { t: m.s.t.slice(), o: m.s.o.slice() };
      } else for (let i = 0; i < 60 && !pl.mv; i++) {
        const t = h.shuffle(st.tiles.map((_, j) => j)).slice(0, st.k), o = t.slice(1).map(() => h.pick(['+', '-', '*', '+']));
        const res = evalExpr(t.map(j => st.tiles[j]), o);
        if (!res.e && res.v !== st.target) pl.mv = { t, o };
      }
      if (!pl.mv) { pl.kind = 'none'; return null; }
    }
    return { r: st.r, t: pl.mv.t, o: pl.mv.o, _d: 300 };
  },
  tip(c) {
    const st = c.st;
    if (st.solved) return st.solved.p === c.me ? '정답! 잠시 뒤 다음 라운드가 시작돼요.' : '다른 사람이 먼저 맞혔어요. 다음 라운드를 노려 보세요.';
    if (st.reveal) return '예시 답을 보고 계산 순서를 익혀 두세요. 곧 다음 라운드예요.';
    if (st.locked[c.me]) return '이번 라운드는 잠겼어요. 다른 사람을 기다리세요.';
    return `숫자 ${st.k}개와 기호를 번갈아 눌러 ${st.target}을(를) 만들고 제출하세요.`;
  },
  view(c) {
    const st = c.st, u = c.ui, k = st.k, full = 2 * k - 1;
    if (u.r !== st.r) { u.r = st.r; u.tk = []; }
    const tk = u.tk, locked = !!st.locked[c.me], wait = !!st.nextAt, can = c.inGame && !locked && !wait;
    const needNum = tk.length % 2 === 0 && tk.length < full, needOp = tk.length % 2 === 1 && tk.length < full;
    let out = `<div class="phase"><h2>라운드 ${st.r}/${st.R} ${dots(st.r, st.R)}</h2>${wait ? tm(st.nextAt, st.waitMs || 4000) : `<span class="row" style="gap:8px"><span class="pill"><i class="ph ph-lightning"></i> 먼저 맞히면 +1</span>${st.endAt ? tm(st.endAt, cfgOf(st).sec * 1000) : ''}</span>`}</div>`;
    if (st.solved) out += `<div class="banner ok pop g-eq-ban"><i class="ph-fill ph-check-circle"></i>${av(st.solved.p)}<span>${h.esc(c.nm(st.solved.p))} 정답 · ${h.esc(st.solved.expr)} = ${st.target}</span></div>`;
    else if (st.reveal) out += `<div class="banner info pop g-eq-ban"><i class="ph ph-lightbulb"></i><span>${st.timeout === st.r ? '시간 끝 · ' : ''}예시 답 · ${h.esc(st.reveal)} = ${st.target}</span></div>`;
    const fb = st.fb[c.me];
    if (fb && fb.r === st.r && !(st.solved && st.solved.p === c.me)) out += `<div class="banner ${fb.ok ? 'ok pop' : 'bad g-eq-shake'} g-eq-ban"><i class="ph-fill ${fb.ok ? 'ph-check-circle' : 'ph-x-circle'}"></i><span>${h.esc(fb.msg)}</span></div>`;
    out += `<div class="g-eq-board"><div class="g-eq-target${wait ? '' : ' pop'}" aria-label="목표 ${st.target}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="1.6" fill="#fff"/></svg><b>${st.target}</b></div>
      <div class="g-eq-info"><span><b>${k}</b>개 숫자</span><span>해답 조합 <b>${st.nsol}</b>가지</span></div>
      <div class="g-eq-pyr">${rowsOf(st.tiles.length).map(row => `<div class="g-eq-row">${row.map(i => {
      const o = tk.findIndex((x, j) => j % 2 === 0 && x === i);
      return `<button class="g-eq-tile${o >= 0 ? ' sel' : ''}" data-act="equation-tile" data-i="${i}" ${can && (o >= 0 || needNum) ? '' : 'disabled'} aria-label="타일 ${st.tiles[i]}">${st.tiles[i]}${o >= 0 ? `<b>${o / 2 + 1}</b>` : ''}</button>`;
    }).join('')}</div>`).join('')}</div>`;
    if (c.inGame) {
      let ex = '';
      for (let j = 0; j < full; j++) {
        const x = tk[j], op = j % 2 === 1, cur = j === tk.length && can;
        ex += x == null ? `<span class="g-eq-slot${op ? ' op' : ''} e${cur ? ' cur' : ''}">${op ? '·' : '?'}</span>`
          : `<span class="g-eq-slot${op ? ' op' : ''}${op && x === '^' ? ' pw' : ''}">${op ? OPN[x] : st.tiles[x]}</span>`;
      }
      const pv = preview(st, tk);
      const pvh = !pv ? '<span class="mut">숫자부터 고르세요</span>'
        : pv.e ? `<span class="bad"><i class="ph ph-warning"></i> ${h.esc(pv.e)}</span>`
        : tk.length === full ? `<b class="${pv.v === st.target ? 'hit' : ''}">= ${pv.v}</b>${pv.v === st.target ? ' <i class="ph-fill ph-check-circle"></i>' : ''}`
        : `<span class="mut">지금까지 = ${pv.v}</span>`;
      out += `<div class="g-eq-expr">${ex}</div><div class="g-eq-pv">${pvh}</div>
      <div class="g-eq-ops">${OPS.map(o => `<button class="g-eq-op${o === '^' ? ' pw' : ''}" data-act="equation-op" data-o="${o}" ${can && needOp ? '' : 'disabled'} aria-label="기호 ${o === '^' ? '거듭제곱' : OPN[o]}">${OPN[o]}</button>`).join('')}</div>`;
    }
    out += `</div>`;
    if (c.inGame) {
      const pv = preview(st, tk), ok = tk.length === full && pv && !pv.e;
      out += `<div class="row gap" style="justify-content:center"><button class="btn" data-act="equation-back" ${can && tk.length ? '' : 'disabled'} aria-label="한 칸 지우기"><i class="ph ph-backspace"></i></button><button class="btn" data-act="equation-clear" ${can && tk.length ? '' : 'disabled'}><i class="ph ph-eraser"></i> 지우기</button>
      <button class="btn pri lg" data-act="equation-submit" ${can && ok ? '' : 'disabled'}><i class="ph ph-paper-plane-tilt"></i> 제출</button></div>`;
      if (locked && !wait) out += `<p class="mut sm" style="text-align:center;margin-top:8px"><i class="ph ph-lock-simple"></i> 이번 라운드는 잠겼어요</p>`;
    } else out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
    if (c.isHost && !wait) out += `<div class="row gap"><button class="btn sm ghost" data-act="equation-skip"><i class="ph ph-skip-forward"></i> 이 라운드 넘기기</button></div>`;
    out += histHTML(c);
    return out;
  },
  onRender(c) {
    const st = c.st; if (!st || !st.solved || st.solved.p !== c.me) return;
    const k = 'eq' + st.r; if (c.ui.cf === k) return; c.ui.cf = k;
    if (h.confetti) h.confetti();
  },
  endView(c) { return histHTML(c); },
  acts: {
    'equation-tile': (el, c) => {
      const i = +el.dataset.i, u = c.ui, st = c.st; if (!u.tk || !st) return;
      const o = u.tk.findIndex((x, j) => j % 2 === 0 && x === i);
      if (o >= 0) u.tk.length = o; /* 고른 타일을 다시 누르면 그 칸부터 지움 */
      else if (u.tk.length % 2 === 0 && u.tk.length < 2 * st.k - 1) u.tk.push(i);
      h.render();
    },
    'equation-op': (el, c) => { const u = c.ui, st = c.st; if (!u.tk || !st) return; if (u.tk.length % 2 === 1 && u.tk.length < 2 * st.k - 1 && OPS.includes(el.dataset.o)) u.tk.push(el.dataset.o); h.render(); },
    'equation-back': (el, c) => { if (c.ui.tk) c.ui.tk.pop(); h.render(); },
    'equation-clear': (el, c) => { c.ui.tk = []; h.render(); },
    'equation-submit': (el, c) => {
      const u = c.ui, st = c.st; if (!c.inGame || !u.tk || !st || u.tk.length !== 2 * st.k - 1) return;
      const pv = preview(st, u.tk); if (!pv || pv.e) return;
      h.act({ r: st.r, t: u.tk.filter((x, j) => j % 2 === 0), o: u.tk.filter((x, j) => j % 2 === 1) });
      u.tk = []; h.render();
    },
    'equation-skip': () => h.hostMut(r => {
      const st = r.st; if (!st || st.nextAt) return false;
      st.reveal = st.sample || '없음';
      st.hist.unshift({ r: st.r, target: st.target, p: null, expr: st.reveal });
      st.nextAt = Date.now() + 5000; st.waitMs = 5000; st.endAt = 0;
    })
  }
});
function histHTML(c) {
  const st = c.st; if (!st || !st.hist.length) return '';
  return `<h3 style="margin:22px 0 8px;font-size:18px"><i class="ph ph-stack"></i> 지난 라운드</h3><div class="g-eq-hist">${st.hist.map(x => `<div class="g-eq-hc"><span class="tg">${x.target}</span>${x.p ? av(x.p, 30) : '<i class="ph ph-lightbulb" style="font-size:26px"></i>'}<div><b>${x.p ? h.esc(c.nm(x.p)) : '예시 답'}</b><span>${h.esc(x.expr)}</span></div></div>`).join('')}</div>`;
}
})();
