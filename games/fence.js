/* 울타리 치기 (슬리더링크): 숫자에 맞게 하나의 닫힌 울타리 그리기 */
(function(){
const { h } = BIS;
const av = (p, s) => h.avatar ? h.avatar(p, s || 26) : '';
const boom = () => { try { if (h.confetti) h.confetti(); } catch (e) {} };
const ic = (n, fill, cls) => `<i class="${fill ? 'ph-fill' : 'ph'} ph-${n} ${cls || ''}" aria-hidden="true"></i>`;
const rdots = (r, R) => `<span class="pill fence-rd" aria-label="라운드 ${r} / ${R}">${Array.from({ length: R }, (_, i) => `<i class="${i < r - 1 ? 'dn' : i === r - 1 ? 'nw' : ''}"></i>`).join('')}</span>`;
const who = (c, p, s) => `<span class="fence-who">${av(p, s)}<span>${h.esc(c.nm(p))}</span></span>`;

const RT = 5000, ROUNDS = 3, PTS = [3, 2, 1];
/* 난이도별: 판 크기, 제한 시간, 숫자 공개 비율, 정답 하나뿐인지(uniq) */
const CFG = [
  { n: 7, qt: 300000, show: [0.5, 0.58], uniq: true },
  { n: 8, qt: 390000, show: [0.42, 0.5], uniq: true },
  { n: 10, qt: 540000, show: [0.36, 0.42], uniq: true }
];
/* n×n 판의 선 번호: 가로 선 id = r*n+c (r 0..n, c 0..n-1), 세로 선 id = (n+1)*n + r*(n+1)+c (r 0..n-1, c 0..n), 꼭짓점 id = r*(n+1)+c */
const GEO = {};
function geo(n) {
  if (GEO[n]) return GEO[n];
  const NE = (n + 1) * n * 2, NV = (n + 1) * (n + 1);
  const hId = (r, c) => r * n + c, vId = (r, c) => (n + 1) * n + r * (n + 1) + c;
  const EV = [];
  for (let e = 0; e < NE; e++) {
    if (e < (n + 1) * n) { const r = Math.floor(e / n), c = e % n; EV.push([r * (n + 1) + c, r * (n + 1) + c + 1]); }
    else { const k = e - (n + 1) * n, r = Math.floor(k / (n + 1)), c = k % (n + 1); EV.push([r * (n + 1) + c, (r + 1) * (n + 1) + c]); }
  }
  const CE = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) CE.push([hId(r, c), hId(r + 1, c), vId(r, c), vId(r, c + 1)]);
  const VE = Array.from({ length: NV }, () => []); EV.forEach(([a, b], e) => { VE[a].push(e); VE[b].push(e); });
  const EC = Array.from({ length: NE }, () => []); CE.forEach((es, i) => es.forEach(e => EC[e].push(i)));
  return (GEO[n] = { n, NE, NV, hId, vId, EV, CE, VE, EC, ends: e => EV[e], cellEdges: (r, c) => CE[r * n + c] });
}
const nOf = st => st.n || 5;
const tmr = (ts, tot) => h.timer ? h.timer(ts, tot) : `<span class="pill">${h.until(ts)}초</span>`;

/* 하나의 닫힌 고리인지: 모든 꼭짓점 차수 0 또는 2, 그리고 하나로 이어짐 */
function loopErr(es, n) {
  const g = geo(n || 5);
  const E = Array.from(new Set(es)).filter(e => Number.isInteger(e) && e >= 0 && e < g.NE);
  if (!E.length) return '선을 그어 주세요.';
  const deg = {}, adj = {};
  for (const e of E) for (const v of g.ends(e)) { deg[v] = (deg[v] || 0) + 1; (adj[v] = adj[v] || []).push(e); }
  for (const v in deg) {
    if (deg[v] === 1) return '끊어진 선 끝이 있어요.';
    if (deg[v] > 2) return '갈림길이 있어요. 한 점에서는 선이 2개만 만나야 해요.';
  }
  const seen = new Set([E[0]]), stack = [E[0]];
  while (stack.length) { const e = stack.pop(); for (const v of g.ends(e)) for (const f of adj[v]) if (!seen.has(f)) { seen.add(f); stack.push(f); } }
  if (seen.size !== E.length) return '울타리가 여러 개로 나뉘어 있어요. 하나로 이어야 해요.';
  return '';
}
function clueErr(es, clue, show, n) {
  const g = geo(n || 5), S = new Set(es);
  for (let i = 0; i < g.n * g.n; i++) {
    if (!show[i]) continue;
    if (g.CE[i].filter(e => S.has(e)).length !== clue[i]) return '숫자와 맞지 않는 칸이 있어요.';
  }
  return '';
}
const solveErr = (es, st) => loopErr(es, nOf(st)) || clueErr(es, st.clue, st.show, nOf(st));

/* 풀이 개수 세기(최대 lim개): 꼭짓점·숫자 규칙으로 선을 확정하고, 막히면 갈라서 찾기 */
function countSolutions(n, clue, show, lim) {
  const g = geo(n), NE = g.NE, s = new Int8Array(NE).fill(-1); // -1 모름, 0 없음, 1 있음
  let found = 0, nodes = 0;
  const cl = Array.from({ length: n * n }, (_, i) => show[i] ? clue[i] : -1);
  function prop(a) {
    for (let it = 0; it < 400; it++) {
      let ch = false;
      for (let v = 0; v < g.NV; v++) {
        let on = 0, un = 0; const es = g.VE[v];
        for (const e of es) { if (a[e] === 1) on++; else if (a[e] < 0) un++; }
        if (on > 2 || (on === 1 && un === 0)) return false;
        if (un && (on === 2 || (on === 0 && un === 1))) { for (const e of es) if (a[e] < 0) a[e] = 0; ch = true; }
        else if (on === 1 && un === 1) { for (const e of es) if (a[e] < 0) a[e] = 1; ch = true; }
      }
      for (let i = 0; i < n * n; i++) {
        const k = cl[i]; if (k < 0) continue;
        let on = 0, un = 0; const es = g.CE[i];
        for (const e of es) { if (a[e] === 1) on++; else if (a[e] < 0) un++; }
        if (on > k || on + un < k) return false;
        if (un && on === k) { for (const e of es) if (a[e] < 0) a[e] = 0; ch = true; }
        else if (un && on + un === k) { for (const e of es) if (a[e] < 0) a[e] = 1; ch = true; }
      }
      if (!ch) return true;
    }
    return true;
  }
  /* 닫힌 고리가 생겼으면: 다른 선이 없어야 하고, 남은 칸은 모두 비워서 확인 */
  function cycleCheck(a) {
    const par = Array.from({ length: g.NV }, (_, i) => i), f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
    let cyc = -1, onN = 0;
    for (let e = 0; e < NE; e++) if (a[e] === 1) { onN++; const [x, y] = g.EV[e], rx = f(x), ry = f(y); if (rx === ry) cyc = e; else par[rx] = ry; }
    if (cyc < 0) return 0;
    const root = f(g.EV[cyc][0]);
    for (let e = 0; e < NE; e++) if (a[e] === 1 && f(g.EV[e][0]) !== root) return -1;
    return 1; // 고리 완성
  }
  function done(a) {
    for (let e = 0; e < NE; e++) if (a[e] < 0) a[e] = 0;
    for (let i = 0; i < n * n; i++) { const k = cl[i]; if (k < 0) continue; let on = 0; for (const e of g.CE[i]) if (a[e] === 1) on++; if (on !== k) return false; }
    for (let v = 0; v < g.NV; v++) { let on = 0; for (const e of g.VE[v]) if (a[e] === 1) on++; if (on !== 0 && on !== 2) return false; }
    return true;
  }
  function rec(a) {
    if (found >= lim || ++nodes > 200000) return;
    if (!prop(a)) return;
    const cc = cycleCheck(a);
    if (cc < 0) return;
    if (cc === 1) { if (done(a)) found++; return; }
    let pick = -1;
    for (let v = 0; v < g.NV && pick < 0; v++) {
      let on = 0; for (const e of g.VE[v]) if (a[e] === 1) on++;
      if (on === 1) for (const e of g.VE[v]) if (a[e] < 0) { pick = e; break; }
    }
    if (pick < 0) for (let e = 0; e < NE; e++) if (a[e] < 0) { pick = e; break; }
    if (pick < 0) { if (cycleCheck(a) === 1 && done(a)) found++; return; }
    for (const val of [1, 0]) { const b = a.slice(); b[pick] = val; rec(b); if (found >= lim) return; }
  }
  rec(s);
  return nodes > 200000 ? -1 : found;
}

function genRegion(n) {
  const NN = n * n, lo = Math.round(NN * 0.32), span = Math.max(3, Math.round(NN * 0.26));
  for (let t = 0; t < 2000; t++) {
    const target = lo + h.rnd(span), inR = new Array(NN).fill(false);
    inR[h.rnd(NN)] = true; let size = 1;
    while (size < target) {
      const fr = [];
      for (let i = 0; i < NN; i++) if (!inR[i]) {
        const r = Math.floor(i / n), c = i % n;
        if ((r > 0 && inR[i - n]) || (r < n - 1 && inR[i + n]) || (c > 0 && inR[i - 1]) || (c < n - 1 && inR[i + 1])) fr.push(i);
      }
      inR[h.pick(fr)] = true; size++;
    }
    // 구멍 검사: 바깥과 이어지지 않는 빈 칸이 있으면 다시
    const out = new Array(NN).fill(false), st = [];
    for (let i = 0; i < NN; i++) { const r = Math.floor(i / n), c = i % n; if (!inR[i] && (r === 0 || c === 0 || r === n - 1 || c === n - 1)) { out[i] = true; st.push(i); } }
    while (st.length) {
      const i = st.pop(), r = Math.floor(i / n), c = i % n;
      for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        const j = rr * n + cc; if (!inR[j] && !out[j]) { out[j] = true; st.push(j); }
      }
    }
    if (inR.some((v, i) => !v && !out[i])) continue;
    const sol = boundary(inR, n);
    if (loopErr(sol, n)) continue; // 대각선으로만 닿는 칸 등
    return { inR, sol };
  }
  return null;
}
function boundary(inR, n) {
  n = n || 5; const g = geo(n);
  const at = (r, c) => r >= 0 && c >= 0 && r < n && c < n && inR[r * n + c];
  const E = [];
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) if (at(r - 1, c) !== at(r, c)) E.push(g.hId(r, c));
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) if (at(r, c - 1) !== at(r, c)) E.push(g.vId(r, c));
  return E;
}
function genPuzzle(cf) {
  cf = cf || CFG[0];
  const n = cf.n, g = geo(n), NN = n * n;
  for (let tries = 0; ; tries++) {
    let rg = null; while (!rg) rg = genRegion(n);
    const S = new Set(rg.sol), clue = g.CE.map(es => es.filter(e => S.has(e)).length);
    const k = Math.round(NN * (cf.show[0] + Math.random() * (cf.show[1] - cf.show[0])));
    let show = new Array(NN).fill(false);
    if (!cf.uniq) {
      h.shuffle(clue.map((_, i) => i)).slice(0, k).forEach(i => { show[i] = true; });
      return { n, clue, show, sol: rg.sol.sort((a, b) => a - b) };
    }
    /* 정답 하나뿐: 숫자를 모두 보인 상태에서 하나씩 지워 보며 풀이가 하나로 남을 때만 지움 */
    show = new Array(NN).fill(true);
    if (countSolutions(n, clue, show, 2) !== 1) continue;
    let left = NN;
    for (const i of h.shuffle(clue.map((_, j) => j))) {
      if (left <= k) break;
      show[i] = false;
      if (countSolutions(n, clue, show, 2) === 1) left--; else show[i] = true;
    }
    if (left > k + Math.ceil(NN * 0.08) && tries < 6) continue; // 너무 많이 남으면 다른 모양으로
    return { n, clue, show, sol: rg.sol.sort((a, b) => a - b), uniq: true };
  }
}
/* 튜토리얼 봇용 고정 난수 0~1 (같은 판·봇·라운드면 같은 값) */
const rf = (...a) => { let x = 2166136261; for (const ch of a.join('|')) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822507) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const MEDAL = ['#e0a800', '#9aa3ad', '#b8733d'];
/* 시상대: 2등-1등-3등 */
function podium(c, sv) {
  const H = [120, 86, 62], slot = [1, 0, 2].filter(i => i < sv.length);
  return `<div class="fence-pod">${slot.map(i => `<div class="fence-col pop" style="animation-delay:${(2 - i) * 120}ms"><span style="color:${MEDAL[i]};font-size:28px">${ic(i === 0 ? 'crown' : 'medal', true)}</span>${av(sv[i], 40)}<span class="nm">${h.esc(c.nm(sv[i]))}</span><div class="fence-blk" style="height:${H[i]}px;background:${i === 0 ? '#000' : '#3a3a3a'};animation-delay:${(2 - i) * 120}ms">${i + 1}<small style="font-size:12px;opacity:.8">+${PTS[i]}</small></div></div>`).join('')}</div>`;
}
function newRound(st, now) { Object.assign(st, genPuzzle(st.cf), { ph: 'q', end: now + st.cf.qt, solved: [], ta: {}, seen: {}, res: null }); }

/* ---- 그림 ---- */
const U = 64, PAD = 22;
function boardSVG(st, on, opts) {
  const N = nOf(st), g = geo(N), NE = g.NE, ends = g.ends, cellEdges = g.cellEdges, SZ = U * N + PAD * 2;
  const vx = v => PAD + (v % (N + 1)) * U, vy = v => PAD + Math.floor(v / (N + 1)) * U;
  const S = new Set(on), live = opts.live, deg = {};
  let cells = '', guides = '', rails = '', hits = '', posts = '';
  for (const e of S) for (const v of ends(e)) deg[v] = (deg[v] || 0) + 1;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const i = r * N + c; if (!(st.show[i] || opts.all)) continue;
    const n = cellEdges(r, c).filter(e => S.has(e)).length;
    const cls = !st.show[i] ? 'hid' : opts.sol ? '' : n === st.clue[i] ? 'ok' : n > st.clue[i] ? 'over' : '';
    cells += `<text class="fence-n ${cls}" x="${PAD + c * U + U / 2}" y="${PAD + r * U + U / 2}">${st.clue[i]}</text>`;
  }
  for (let e = 0; e < NE; e++) {
    const [a, b] = ends(e), x1 = vx(a), y1 = vy(a), x2 = vx(b), y2 = vy(b);
    if (S.has(e)) rails += `<line class="fence-rail" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="fence-rail2" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    else guides += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    if (live) {
      const dx = Math.sign(x2 - x1) * 10, dy = Math.sign(y2 - y1) * 10;
      hits += `<line class="fence-hit" data-act="fence-tog" data-e="${e}" x1="${x1 + dx}" y1="${y1 + dy}" x2="${x2 - dx}" y2="${y2 - dy}" pointer-events="stroke"/>`;
    }
  }
  for (let v = 0; v < (N + 1) * (N + 1); v++) {
    const x = vx(v), y = vy(v);
    posts += deg[v] ? `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="#5a3a1e" stroke="#2e1d0d" stroke-width="1.5"/><rect x="${x - 4.5}" y="${y - 4.5}" width="9" height="4" rx="1.5" fill="#a8774a"/>`
      : `<circle cx="${x}" cy="${y}" r="4" fill="#4d6b3f"/>`;
  }
  return `<svg class="fence-svg${live ? ' live' : ''}" viewBox="0 0 ${SZ} ${SZ}" role="img" aria-label="울타리 판"><rect x="2" y="2" width="${SZ - 4}" height="${SZ - 4}" rx="18" fill="#e4efd6" stroke="#b9cfa3" stroke-width="2"/><g stroke="#9cb788" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round">${guides}</g>${cells}${rails}${posts}${hits}</svg>`;
}

/* 대표 그림: 풀밭 위 점판과 나무 울타리 */
const ART = (() => {
  const g = 44, ox = 90, oy = 52, P = (c, r) => [ox + c * g, oy + r * g];
  const loop = [[0, 0], [3, 0], [3, 1], [5, 1], [5, 4], [2, 4], [2, 3], [0, 3]];
  let rails = '', posts = '', dots = '';
  for (let r = 0; r <= 4; r++) for (let c = 0; c <= 5; c++) { const [x, y] = P(c, r); dots += `<circle cx="${x}" cy="${y}" r="4" fill="#4d6b3f"/>`; }
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length], [x1, y1] = P(...p), [x2, y2] = P(...q);
    rails += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6b4423" stroke-width="10"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c08a52" stroke-width="3.5"/>`;
    const steps = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
    for (let k = 0; k < steps; k++) { const x = x1 + (x2 - x1) * k / steps, y = y1 + (y2 - y1) * k / steps; posts += `<rect x="${x - 8}" y="${y - 14}" width="16" height="22" rx="3" fill="#5a3a1e" stroke="#2e1d0d" stroke-width="1.5"/><rect x="${x - 5}" y="${y - 11}" width="10" height="4" rx="1.5" fill="#a8774a"/>`; }
  });
  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="200" cy="262" rx="170" ry="16" fill="rgba(0,0,0,.1)"/><rect x="62" y="26" width="276" height="232" rx="20" fill="#e4efd6" stroke="#b9cfa3" stroke-width="3"/>${dots}${rails}${posts}<path d="M18 18H382" stroke="#fff" stroke-width="4" opacity=".8"/></svg>`;
})();

document.head.insertAdjacentHTML('beforeend', `<style>
.g-fence .fence-wrap{display:grid;place-items:center;background:#fff;border-radius:16px;padding:10px;box-shadow:var(--sh1)}
.g-fence .fence-svg{width:min(100%,560px);height:auto;display:block;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.g-fence .fence-n{font:700 28px Inter,"Noto Sans KR",sans-serif;fill:#000;text-anchor:middle;dominant-baseline:central}
.g-fence .fence-n.ok{fill:var(--ok)}.g-fence .fence-n.over{fill:var(--bad)}.g-fence .fence-n.hid{fill:var(--mut);opacity:.55}
.g-fence .fence-rail{stroke:#6b4423;stroke-width:9}
.g-fence .fence-rail2{stroke:#c08a52;stroke-width:3}
.g-fence .fence-hit{stroke:transparent;stroke-width:34;cursor:pointer}
.g-fence .fence-hit:hover{stroke:rgba(0,0,0,.08)}
.g-fence .fence-st{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.g-fence .phase h2 .ph,.g-fence .phase h2 .ph-fill{vertical-align:-3px}
.g-fence .fence-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.g-fence .fence-rd{gap:5px;padding:8px 12px}
.g-fence .fence-rd i{width:10px;height:10px;border-radius:50%;background:#cfcfcf;display:inline-block}
.g-fence .fence-rd i.dn{background:#000}
.g-fence .fence-rd i.nw{background:#000;animation:fence-pl 1.2s ease-in-out infinite}
@keyframes fence-pl{50%{transform:scale(1.45)}}
.g-fence .fence-who{display:inline-flex;align-items:center;gap:6px;font-weight:700;min-width:0}
.g-fence .fence-who>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-fence .fence-pcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:8px;margin-top:10px}
.g-fence .fence-pc{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 0 0 1px var(--line);display:grid;gap:6px;align-content:start;position:relative}
.g-fence .fence-pc.ok{box-shadow:0 0 0 2px var(--ok)}
.g-fence .fence-pc.off{opacity:.55}
.g-fence .fence-pc .tag{position:absolute;top:8px;right:10px;font-weight:700;font-size:14px}
.g-fence .fence-bar{height:8px;border-radius:99px;background:#e6e6e6;overflow:hidden}
.g-fence .fence-bar b{display:block;height:100%;background:#000;border-radius:99px;transform-origin:left;animation:fence-grow .6s ease-out both}
@keyframes fence-grow{from{transform:scaleX(0)}}
.g-fence .fence-mark{font-size:52px;line-height:1;display:inline-block}
.g-fence .fence-mark.ok{color:var(--ok)}
.g-fence .fence-mark.bad{color:var(--bad);animation:fence-sh .45s}
.g-fence .fence-sh{animation:fence-sh .45s}
@keyframes fence-sh{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.g-fence .fence-spin{display:inline-block;animation:fence-spin 1.6s linear infinite}
@keyframes fence-spin{to{transform:rotate(360deg)}}
.g-fence .fence-hero{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.g-fence .fence-crown{color:#e0a800}
.g-fence .fence-hist{display:grid;gap:8px}
.g-fence .fence-hr{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border-radius:14px;padding:10px 12px}
.g-fence .fence-hr .n{width:30px;height:30px;border-radius:50%;background:#000;color:#fff;display:grid;place-items:center;font-weight:700;flex:none;font-size:14px}
.g-fence .fence-ppl{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.g-fence .fence-pp{display:inline-flex;align-items:center;gap:5px;background:var(--card);border-radius:999px;padding:3px 10px 3px 3px;font-size:13px;font-weight:700}
.g-fence .fence-pp.on{background:#000;color:#fff}
.g-fence .fence-pp.lk{opacity:.5}
.g-fence .fence-wrap.done{box-shadow:0 0 0 3px var(--ok),var(--sh1)}
.g-fence .fence-hero{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.g-fence .fence-mark{font-size:52px;line-height:1}
.g-fence .fence-okp{background:var(--okbg);color:var(--ok)}
.g-fence .fence-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px;align-items:start}
.g-fence .fence-pod{display:flex;align-items:flex-end;justify-content:center;gap:8px;min-height:190px}
.g-fence .fence-col{display:grid;justify-items:center;gap:6px;width:min(31%,110px);text-align:center}
.g-fence .fence-col .nm{font-weight:700;font-size:14px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-fence .fence-blk{width:100%;border-radius:10px 10px 4px 4px;display:grid;place-items:start center;padding-top:8px;font-weight:700;color:#fff;font-size:20px;transform-origin:bottom;animation:fence-up .6s cubic-bezier(.2,.8,.3,1.1) both}
@keyframes fence-up{from{transform:scaleY(0)}}
.g-fence .btn .ph,.g-fence .btn .ph-fill,.g-fence .pill .ph,.g-fence .pill .ph-fill{vertical-align:-2px}
</style>`);

BIS.reg('fence', {
  name: '울타리 치기', cat: 'puzzle', tag: '논리 퍼즐 스피드', min: 1, time: '약 12분', noChat: true,
  blurb: '칸 안 숫자만큼 울타리를 둘러 하나의 닫힌 울타리를 완성하라.',
  icon: `<svg viewBox="0 0 64 64"><g fill="#3a3a40">${[10, 24, 38, 52].map(y => [10, 24, 38, 52].map(x => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')).join('')}</g><path d="M10 10H38V24H52V52H24V38H10Z" fill="none" stroke="#6b4423" stroke-width="4" stroke-linejoin="round"/><text x="31" y="22" font-family="Inter,sans-serif" font-weight="700" font-size="12" fill="#111" text-anchor="middle">3</text><text x="45" y="49" font-family="Inter,sans-serif" font-weight="700" font-size="12" fill="#111" text-anchor="middle">2</text></svg>`,
  art: ART,
  rules: [
    '점과 점 사이를 눌러 선을 긋거나 지워요. 선을 이어 하나의 닫힌 울타리를 만드세요.',
    '칸 안 숫자는 그 칸의 네 변 중 울타리가 지나가는 변의 개수예요. 숫자 없는 칸은 몇 개든 괜찮아요.',
    '울타리는 갈림길 없이 한 줄로 이어져야 하고, 여러 개로 나뉘면 안 돼요.',
    '가장 먼저 완성한 사람 3점, 두 번째 2점, 세 번째 1점이에요.',
    `하 7×7, 중 8×8, 상 10×10이고 난이도가 높을수록 숫자가 적어요. 모든 문제는 정답이 하나뿐이에요. 모두 ${ROUNDS}라운드예요.`
  ],
  diffs: ['7×7 · 답 1개 · 5분', '8×8 · 답 1개 · 6분반', '10×10 · 답 1개 · 9분'],
  init(order, now, R) { const st = { r: 1, R: ROUNDS, cf: h.clone(h.byDiff(R, CFG)), hist: [] }; newRound(st, now); return st; },
  timer(st) { return st ? st.end : null; },
  pending(c) { const st = c.st; if (st.ph !== 'q') return []; return c.order.filter(p => c.present.has(p) && !st.solved.includes(p)); },
  resolve(R, acts, present, now) {
    const st = R.st, live = R.order.filter(p => present.has(p));
    let ch = false;
    if (st.ph === 'q') {
      const cand = R.order.filter(p => { const a = acts[p]; return a && a.r === st.r && !st.solved.includes(p) && st.seen[p] !== a.n; })
        .sort((a, b) => (acts[a].at || 0) - (acts[b].at || 0));
      for (const p of cand) {
        const a = acts[p]; st.seen[p] = a.n; ch = true;
        if (st.solved.length < PTS.length && Array.isArray(a.e) && !solveErr(a.e, st)) {
          R.score[p] = (R.score[p] || 0) + PTS[st.solved.length]; st.solved.push(p); (st.ta = st.ta || {})[p] = now;
        }
      }
      if (st.solved.length >= PTS.length || (live.length && live.every(p => st.solved.includes(p))) || now >= st.end) {
        st.res = { solved: st.solved.slice() };
        st.hist.unshift({ r: st.r, solved: st.solved.slice() });
        st.ph = 'res'; st.end = now + RT; return true;
      }
      return ch;
    }
    if (st.ph === 'res' && now >= st.end) {
      if (st.r >= st.R) { R.phase = 'end'; return true; }
      st.r++; newRound(st, now); return true;
    }
    return false;
  },
  view(c) {
    const st = c.st, u = c.ui, q = st.ph === 'q';
    if (u.fr !== st.r) { u.fr = st.r; u.e = []; }
    const rank = st.solved.indexOf(c.me), mine = c.acts[c.me];
    const waiting = q && rank < 0 && mine && mine.r === st.r && st.seen[c.me] !== mine.n;
    const live = q && c.inGame && rank < 0 && !waiting;
    let out = `<div class="phase"><h2>${ic('fence', true)} 울타리 치기</h2><div class="fence-top">${rdots(st.r, st.R)}${tmr(st.end, q ? st.cf.qt : RT)}</div></div>`;
    if (q) {
      const on = rank >= 0 && mine && Array.isArray(mine.e) ? mine.e : u.e;
      out += `<div class="fence-wrap${rank >= 0 ? ' done' : ''}">${boardSVG(st, on, { live })}</div>`;
      if (!c.inGame) out += `<p class="banner info">${ic('eye')} 관전 중</p>`;
      else if (rank >= 0) out += `<div class="panel pop fence-hero" style="margin-top:12px"><span class="fence-mark" style="color:${MEDAL[rank]}">${ic('medal', true)}</span><p class="big">완성! ${rank + 1}등 +${PTS[rank]}점</p></div>`;
      else if (waiting) out += `<p class="banner info">${ic('circle-notch', false, 'fence-spin')} 확인 중…</p>`;
      else {
        const err = loopErr(u.e, nOf(st));
        out += `<div class="fence-st"><span class="pill">${ic('line-segment', true)} ${u.e.length}</span><span class="pill${err ? '' : ' fence-okp pop'}">${err ? `${ic('circle-dashed')} 아직 열려 있음` : `${ic('check-circle', true)} 닫힌 울타리`}</span></div>
          <div class="row gap"><button class="btn pri lg" data-act="fence-send" ${u.e.length ? '' : 'disabled'}>${ic('flag-checkered', true)} 제출</button><button class="btn ghost" data-act="fence-clear" ${u.e.length ? '' : 'disabled'}>${ic('eraser')} 모두 지우기</button></div>`;
      }
      out += `<div class="fence-ppl">${c.order.map(p => { const k = st.solved.indexOf(p); return `<span class="fence-pp${k >= 0 ? ' on' : ''}">${av(p, 22)}${h.esc(c.nm(p))}${k >= 0 ? ` <span style="color:${MEDAL[k]}">${ic('medal', true)}</span>` : ''}</span>`; }).join('')}</div>`;
    } else {
      const sv = st.res.solved;
      out += `<div class="fence-res"><div class="fence-wrap">${boardSVG(st, st.sol, { all: true, sol: true })}</div>
        <div class="panel pop">${sv.length ? podium(c, sv) : `<div class="fence-hero"><span class="fence-mark">${ic('hourglass-low')}</span><p class="big">완성한 사람 없음</p></div>`}
        <p class="mut sm" style="margin-top:10px">${ic('info')} ${st.uniq ? '정답' : '정답 예시 · 숫자만 맞으면 다른 모양도 인정'}</p></div></div>`;
    }
    return out;
  },
  onRender(c) {
    const st = c.st;
    if (st && st.solved && st.solved[0] === c.me && c.ui.boom !== st.r) { c.ui.boom = st.r; boom(); }
  },
  endView(c) {
    const st = c.st; if (!st || !st.hist.length) return '';
    return `<h3 style="margin:22px 0 8px;font-size:20px">${ic('clock-counter-clockwise')} 라운드 기록</h3><div class="fence-hist">${st.hist.map(x => `<div class="fence-hr"><span class="n">${x.r}</span>${x.solved.length ? x.solved.map((p, i) => `<span class="fence-pp"><span style="color:${MEDAL[i]}">${ic('medal', true)}</span>${av(p, 20)}${h.esc(c.nm(p))}</span>`).join('') : '<span class="mut sm">완성 없음</span>'}</div>`).join('')}</div>`;
  },
  mon(c) {
    const st = c.st, q = st.ph === 'q', rows = {}, ta = st.ta || {};
    for (const p of c.order) {
      const k = st.solved.indexOf(p), a = c.acts[p], chk = q && k < 0 && a && a.r === st.r && st.seen[p] !== a.n;
      rows[p] = k >= 0 ? { s: 'ok', t: `${k + 1}등 완성 +${PTS[k]}`, at: ta[p] || (a && a.at) || 0 } : chk ? { s: 'done', t: '확인 중' } : q ? { s: 'play', t: '울타리 긋는 중' } : { s: 'bad', t: '미완성' };
    }
    const n = st.solved.length;
    return { head: `라운드 ${st.r} / ${st.R}`, until: st.end, total: q ? st.cf.qt : RT, rows,
      note: q ? (n ? `${n}명 완성 · 메달 ${PTS.length - n}개 남음` : '아직 완성한 사람 없음') : n ? `이번 라운드 ${n}명 완성` : '완성한 사람 없음' };
  },
  bot(c, pid) {
    const st = c.st, a = c.acts[pid];
    if (st.ph !== 'q' || st.solved.includes(pid) || (a && a.r === st.r)) return null;
    const k = [(c.R && c.R.gid) || '', pid, st.r], el = c.now - (st.end - st.cf.qt);
    return el < 50000 + rf(...k, 't') * 70000 ? null : { r: st.r, e: st.sol.slice().sort((x, y) => x - y), _d: 500 };
  },
  tip(c) {
    const st = c.st, k = st.solved.indexOf(c.me);
    if (st.ph !== 'q') return '정답 울타리를 확인하고 다음 라운드를 기다리세요.';
    if (k >= 0) return `${k + 1}등으로 완성했어요! 다른 사람을 기다리세요.`;
    return '점 사이를 눌러 숫자에 맞는 닫힌 울타리 하나를 그리고 제출하세요.';
  },
  acts: {
    'fence-tog': (el, c) => {
      const st = c.st; if (!c.inGame || st.ph !== 'q' || st.solved.includes(c.me)) return;
      if (c.ui.fr !== st.r) { c.ui.fr = st.r; c.ui.e = []; }
      const e = +el.dataset.e, i = c.ui.e.indexOf(e);
      if (i >= 0) c.ui.e.splice(i, 1); else c.ui.e.push(e);
      h.render();
    },
    'fence-clear': (el, c) => { c.ui.e = []; h.render(); },
    'fence-send': (el, c) => {
      const st = c.st; if (!c.inGame || st.ph !== 'q') return;
      const err = solveErr(c.ui.e || [], st);
      if (err) { h.toast(err); return; }
      h.act({ r: st.r, e: c.ui.e.slice().sort((a, b) => a - b) });
    }
  }
});
BIS._fence = { genPuzzle, loopErr, clueErr, boundary, geo, countSolutions, CFG };
})();
