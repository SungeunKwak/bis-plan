/* 마방진 49: 7×7 칸에 1~49를 넣어 모든 줄의 합을 175로 */
(function(){
const { h } = BIS;
const S = 7, NN = S * S, SUM = 175;
/* 난이도: 하 / 중 / 상 — 미리 채운 칸, 제한 시간 */
const CFG = [
  { pre: 30, limit: 1200000 },
  { pre: 25, limit: 1200000 },
  { pre: 21, limit: 1500000 }
];

if (typeof document !== 'undefined') document.head.insertAdjacentHTML('beforeend', `<style>
.g-magic .mg-wrap{display:grid;grid-template-columns:minmax(0,500px) minmax(0,1fr);gap:16px;align-items:start}
@media(max-width:860px){.g-magic .mg-wrap{grid-template-columns:minmax(0,1fr)}}
.g-magic .mg-board{position:relative;width:100%;max-width:500px;padding:14px;border-radius:18px;
  background:radial-gradient(circle at 20% 15%,#6a6a6a 0,transparent 40%),radial-gradient(circle at 80% 90%,#2a2a2a 0,transparent 45%),linear-gradient(145deg,#585858,#2e2e2e);
  box-shadow:inset 0 2px 0 rgba(255,255,255,.18),inset 0 -4px 0 rgba(0,0,0,.4),0 10px 20px -6px rgba(0,0,0,.4)}
.g-magic .mg-grid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}
.g-magic .mg-c{aspect-ratio:1;min-height:0;padding:0;border:0;border-radius:7px;font:700 clamp(13px,3.4vw,19px)/1 Inter,sans-serif;font-variant-numeric:tabular-nums;cursor:pointer;
  background:linear-gradient(150deg,#f4f1ea,#d9d3c6);color:#1a2a52;box-shadow:inset 0 2px 0 rgba(255,255,255,.8),inset 0 -3px 0 rgba(0,0,0,.16),0 2px 3px rgba(0,0,0,.35);transition:transform .1s}
.g-magic .mg-c:hover:not(:disabled){transform:translateY(-2px)}
.g-magic .mg-c.lk{cursor:default;color:#3b372f;background:linear-gradient(150deg,#bdb6a8,#9f988a);box-shadow:inset 0 2px 3px rgba(0,0,0,.35),inset 0 -1px 0 rgba(255,255,255,.3);text-shadow:0 1px 0 rgba(255,255,255,.35)}
.g-magic .mg-c.dup{background:linear-gradient(150deg,#ffd9d4,#f2a49a);color:#8a140c;animation:mgshake .35s}
.g-magic .mg-c.sel{box-shadow:0 0 0 3px #fff,0 0 0 5px #000,0 4px 8px rgba(0,0,0,.4);transform:translateY(-2px)}
.g-magic .mg-c:empty::after{content:"";width:6px;height:6px;border-radius:50%;background:rgba(0,0,0,.12)}
.g-magic .mg-s{aspect-ratio:1;display:grid;place-items:center;border-radius:50%;font:700 clamp(10px,2.4vw,13px)/1 Inter,sans-serif;color:#cfcfcf;font-variant-numeric:tabular-nums;
  background:#3a3a3a;box-shadow:inset 0 2px 3px rgba(0,0,0,.5)}
.g-magic .mg-s.ok{background:radial-gradient(circle at 35% 30%,#8ff0b0,#1f7a3a);color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.3),0 0 10px rgba(80,220,130,.6)}
.g-magic .mg-s.over{background:radial-gradient(circle at 35% 30%,#ff9a8f,#c2261d);color:#fff}
.g-magic .mg-diag{display:flex;gap:10px;justify-content:space-between;margin-top:10px;color:#dcdcdc;font-size:13px;align-items:center}
.g-magic .mg-diag span{display:flex;gap:6px;align-items:center}
.g-magic .mg-diag .mg-s{width:30px;aspect-ratio:1}
.g-magic .mg-prog{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.g-magic .mg-bar{flex:1;height:10px;border-radius:999px;background:#e2e2e2;overflow:hidden}
.g-magic .mg-bar span{display:block;height:100%;background:#000;border-radius:999px;transition:width .3s}
.g-magic .mg-pad{background:#fff;border-radius:16px;box-shadow:var(--sh1);padding:18px}
.g-magic .mg-selt{display:flex;align-items:center;gap:10px;font-weight:700}
.g-magic .mg-selt .mg-mini{width:40px;height:40px;border-radius:7px;display:grid;place-items:center;background:linear-gradient(150deg,#f4f1ea,#d9d3c6);color:#1a2a52;box-shadow:inset 0 -3px 0 rgba(0,0,0,.16)}
.g-magic .mg-nums{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.g-magic .mg-n{min-width:44px;min-height:40px;padding:4px 6px;border-radius:50%;aspect-ratio:1;font-weight:700;background:radial-gradient(circle at 35% 30%,#ffffff,#d9d3c6);box-shadow:inset 0 -3px 0 rgba(0,0,0,.15),0 1px 2px rgba(0,0,0,.2)}
.g-magic .mg-empty{display:grid;place-items:center;gap:6px;padding:14px;color:var(--mut);text-align:center}
.g-magic .mg-empty i{font-size:36px;color:#c9c9c9}
.g-magic .mg-who{display:flex;gap:4px;flex-wrap:wrap;margin-top:12px;align-items:center}
@keyframes mgshake{0%,100%{transform:none}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
@media(max-width:420px){.g-magic .mg-board{padding:8px}.g-magic .mg-grid{gap:3px}}
</style>`);
const AV = (p, z) => h.avatar ? h.avatar(p, z || 22) : '';
let confGid = null;
function boardHTML(st, g, opt) {
  opt = opt || {};
  const cnt = {}; g.forEach(v => { if (v) cnt[v] = (cnt[v] || 0) + 1; });
  const sm = sums(g);
  const sc = x => `<div class="mg-s${x.v === SUM ? ' ok' : x.v > SUM ? ' over' : ''}" title="${x.full ? '가득 참' : '빈 칸 있음'}">${x.v === SUM ? '<i class="ph-bold ph-check"></i>' : x.v}</div>`;
  let grid = '';
  for (let r = 0; r < S; r++) {
    for (let col = 0; col < S; col++) {
      const i = r * S + col, v = g[i], lk = st.lock[i];
      const cls = (lk ? ' lk' : '') + (v && cnt[v] > 1 ? ' dup' : '') + (opt.sel === i ? ' sel' : '');
      grid += `<button class="mg-c${cls}" data-act="magic-cell" data-i="${i}" ${lk || !opt.edit ? 'disabled' : ''} aria-label="${r + 1}행 ${col + 1}열 ${v || '빈 칸'}">${v || ''}</button>`;
    }
    grid += sc(sm[r]);
  }
  for (let col = 0; col < S; col++) grid += sc(sm[S + col]);
  grid += sc(sm[2 * S]);
  return `<div class="mg-board"><div class="mg-grid">${grid}</div><div class="mg-diag"><span>${sc(sm[2 * S + 1])}<i class="ph ph-arrow-down-left"></i> 대각선</span><span>대각선 <i class="ph ph-arrow-down-right"></i></span></div></div>`;
}

/* ---------- 마방진 만들기 ---------- */
function siamese() {
  const M = Array(NN).fill(0); let r = 0, c = (S - 1) / 2;
  for (let k = 1; k <= NN; k++) {
    M[r * S + c] = k;
    let nr = (r - 1 + S) % S, nc = (c + 1) % S;
    if (M[nr * S + nc]) { nr = (r + 1) % S; nc = c; }
    r = nr; c = nc;
  }
  return M;
}
function isMagic(g) {
  if (g.length !== NN || g.some(v => !(v >= 1 && v <= NN))) return false;
  if (new Set(g).size !== NN) return false;
  return sums(g).every(x => x.v === SUM && x.full);
}
/* 줄 합: 행 0..6, 열 7..13, 대각 ↘ 14, 대각 ↙ 15 */
function lines() {
  const L = [];
  for (let r = 0; r < S; r++) L.push(Array.from({ length: S }, (_, c) => r * S + c));
  for (let c = 0; c < S; c++) L.push(Array.from({ length: S }, (_, r) => r * S + c));
  L.push(Array.from({ length: S }, (_, k) => k * S + k));
  L.push(Array.from({ length: S }, (_, k) => k * S + (S - 1 - k)));
  return L;
}
const LINES = lines();
function sums(g) { return LINES.map(l => ({ v: l.reduce((s, i) => s + (g[i] || 0), 0), full: l.every(i => g[i]) })); }
function makeSolution() {
  let M = siamese();
  // 대칭(회전·뒤집기)
  const rot = A => A.map((_, i) => { const r = Math.floor(i / S), c = i % S; return A[(S - 1 - c) * S + r]; });
  for (let k = h.rnd(4); k > 0; k--) M = rot(M);
  if (h.rnd(2)) M = M.map((_, i) => M[(i % S) * S + Math.floor(i / S)]);
  // 중심 대칭 순열을 행과 열에 동시에 적용 (대각선 보존)
  const pairs = h.shuffle([[0, 6], [1, 5], [2, 4]]).map(p => h.rnd(2) ? p : [p[1], p[0]]);
  const perm = Array(S); perm[3] = 3;
  [[0, 6], [1, 5], [2, 4]].forEach((p, j) => { perm[p[0]] = pairs[j][0]; perm[p[1]] = pairs[j][1]; });
  M = M.map((_, i) => M[perm[Math.floor(i / S)] * S + perm[i % S]]);
  // 보수 변환 (v → 50 - v)
  if (h.rnd(2)) M = M.map(v => NN + 1 - v);
  return isMagic(M) ? M : siamese();
}

BIS.reg('magic', {
  name: '마방진 49', cat: 'coop', tag: '팀 숫자 퍼즐', min: 1, time: '20~25분', coop: true, noChat: false,
  diffs: ['30칸 채움 · 20분', '25칸 채움 · 20분', '21칸 채움 · 25분'],
  blurb: '7×7 칸에 1~49를 한 번씩. 가로·세로·대각선 합을 모두 175로 맞춰라.',
  icon: `<svg viewBox="0 0 64 64"><rect x="6" y="6" width="52" height="52" rx="8" fill="#3a3a3a"/><g fill="#e6e1d6">${[0,1,2].map(r=>[0,1,2].map(k=>`<rect x="${11+k*15}" y="${11+r*15}" width="12" height="12" rx="2.5"/>`).join('')).join('')}</g><circle cx="32" cy="32" r="2.5" fill="#1a2a52"/><circle cx="17" cy="17" r="2" fill="#1a2a52"/><circle cx="47" cy="47" r="2" fill="#1a2a52"/><circle cx="56" cy="56" r="5" fill="#1f7a3a"/></svg>`,
  art: `<svg viewBox="0 0 400 300"><defs><linearGradient id="mgaS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f1ea"/><stop offset="1" stop-color="#cfc8b9"/></linearGradient><linearGradient id="mgaL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bdb6a8"/><stop offset="1" stop-color="#958e80"/></linearGradient><linearGradient id="mgaB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5e5e5e"/><stop offset="1" stop-color="#262626"/></linearGradient></defs><rect width="400" height="300" fill="#efefef"/><ellipse cx="200" cy="276" rx="150" ry="12" fill="#000" opacity=".15"/><g transform="translate(200 150) skewX(-8) translate(-200 -150)"><rect x="80" y="30" width="240" height="236" rx="18" fill="url(#mgaB)"/><rect x="84" y="33" width="232" height="4" rx="2" fill="#fff" opacity=".15"/>${Array.from({length:25},(_,i)=>{const r=Math.floor(i/5),k=i%5,lk=[0,3,6,8,12,14,17,21,24].includes(i);return `<rect x="${94+k*44}" y="${44+r*44}" width="38" height="38" rx="6" fill="url(#${lk?'mgaL':'mgaS'})"/><rect x="${96+k*44}" y="${46+r*44}" width="34" height="3" rx="1.5" fill="#fff" opacity="${lk?.15:.6}"/>${lk?`<circle cx="${113+k*44}" cy="${63+r*44}" r="${3+(i%3)}" fill="#3b372f" opacity=".7"/>`:''}`}).join('')}</g><circle cx="342" cy="84" r="16" fill="#1f7a3a"/><circle cx="337" cy="79" r="5" fill="#fff" opacity=".5"/><circle cx="352" cy="128" r="12" fill="#1f7a3a"/><circle cx="58" cy="232" r="13" fill="#c2261d"/></svg>`,
  rules: [
    '7×7 칸에 1부터 49까지 숫자를 한 번씩 모두 넣어요.',
    '모든 가로줄, 세로줄, 두 대각선의 합이 175가 되어야 해요.',
    '처음 몇 칸(난이도에 따라 21~30칸)은 미리 채워져 있고 바꿀 수 없어요. 나머지 칸은 누구나 눌러서 숫자를 넣거나 지울 수 있어요.',
    '합이 175인 줄은 초록, 같은 숫자가 두 번 쓰이면 빨강으로 표시돼요. 남은 숫자 목록도 참고하세요.',
    '마방진이 완성되면 성공! (미리 정해 둔 답과 달라도 규칙만 맞으면 돼요) 제한 시간은 난이도에 따라 20~25분이에요.'
  ],
  init(order, now, R) {
    const cf = h.byDiff(R, CFG);
    const sol = makeSolution();
    const lockIdx = new Set(h.shuffle(Array.from({ length: NN }, (_, i) => i)).slice(0, cf.pre));
    const lock = sol.map((_, i) => lockIdx.has(i));
    return { sol, lock, g: sol.map((v, i) => lock[i] ? v : 0), by: {}, seen: {}, limit: cf.limit, end: now + cf.limit, res: null };
  },
  timer(st) { return st.res ? null : st.end; },
  pending() { return []; },
  resolve(R, acts, present, now) {
    const st = R.st; if (st.res) return false;
    let ch = false;
    const list = Object.keys(acts).map(p => [p, acts[p]]).filter(([p, a]) => a && a.n > (st.seen[p] || 0)).sort((x, y) => x[1].n - y[1].n);
    for (const [p, a] of list) {
      st.seen[p] = a.n; ch = true;
      if (!R.order.includes(p)) continue;
      const cell = a.cell | 0, v = Number(a.v);
      if (cell < 0 || cell >= NN || st.lock[cell] || !Number.isInteger(v) || v < 0 || v > NN) continue;
      st.g[cell] = v;
      if (v) st.by[cell] = p; else delete st.by[cell];
    }
    if (isMagic(st.g)) { st.res = 'ok'; R.phase = 'end'; return true; }
    if (now >= st.end) { st.res = 'fail'; R.phase = 'end'; return true; }
    return ch;
  },
  coopResult(R) {
    const st = R.st || {};
    if (st.res === 'ok') return { ok: true, text: '모든 줄의 합이 175인 마방진을 완성했어요!' };
    const left = (st.g || []).filter(v => !v).length;
    return { ok: false, text: `시간이 다 됐어요. ${left ? `빈 칸이 ${left}개 남아 있었어요.` : '모든 칸을 채웠지만 규칙이 맞지 않았어요.'} 아래에 예시 답이 있어요.` };
  },
  view(c) {
    const st = c.st, g = st.g, sel = c.ui.sel;
    const cnt = {}; g.forEach(v => { if (v) cnt[v] = (cnt[v] || 0) + 1; });
    const sm = sums(g), okLines = sm.filter(x => x.v === SUM && x.full).length;
    const unused = []; for (let v = 1; v <= NN; v++) if (!cnt[v]) unused.push(v);
    const filled = g.filter(v => v).length, dups = Object.keys(cnt).filter(k => cnt[k] > 1).length;
    let out = `<div class="phase"><h2><i class="ph ph-grid-nine"></i> 마방진 49</h2><div class="row"><span class="pill"><i class="ph-fill ph-check-circle" style="color:var(--ok)"></i> ${okLines} / 16줄</span>${dups ? `<span class="pill red"><i class="ph ph-copy"></i> 중복 ${dups}</span>` : ''}${h.timer(st.end, st.limit)}</div></div>`;
    out += `<div class="mg-wrap"><div>${boardHTML(st, g, { sel, edit: c.inGame })}</div><div class="mg-pad">
      <div class="mg-prog"><i class="ph ph-squares-four"></i><div class="mg-bar"><span style="width:${Math.round(filled / NN * 100)}%"></span></div><b class="sm">${filled}/${NN}</b></div>`;
    if (c.inGame) {
      if (sel != null && !st.lock[sel]) {
        out += `<div class="mg-selt pop"><span class="mg-mini">${g[sel] || '?'}</span>${Math.floor(sel / S) + 1}행 ${sel % S + 1}열</div>
          <form data-form="magic-put" class="inrow"><input id="mg-in" type="number" inputmode="numeric" min="1" max="${NN}" autocomplete="off" placeholder="1~49"><button class="btn pri" aria-label="넣기"><i class="ph ph-arrow-elbow-down-left"></i> 넣기</button><button class="btn ghost" type="button" data-act="magic-clear" aria-label="지우기"><i class="ph ph-eraser"></i></button></form>`;
      } else out += `<div class="mg-empty"><i class="ph ph-hand-tap"></i><span class="sm">밝은 칸을 눌러 고르세요</span></div>`;
    } else out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
    out += `<p style="font-weight:700;margin-top:14px;display:flex;gap:6px;align-items:center"><i class="ph ph-coins"></i> 남은 숫자 <span class="mut sm">${unused.length}</span></p>
      <div class="mg-nums">${unused.map(v => `<button class="btn mg-n" data-act="magic-num" data-v="${v}" ${c.inGame && sel != null && !st.lock[sel] ? '' : 'disabled'}>${v}</button>`).join('')}</div>`;
    const who = Array.from(new Set(Object.values(st.by || {})));
    if (who.length) out += `<div class="mg-who"><span class="mut sm">함께 채운 사람</span>${who.map(p => AV(p, 24)).join('')}</div>`;
    return out + `</div></div>`;
  },
  onRender(c) { if (c.ui.focus) { c.ui.focus = false; const i = document.getElementById('mg-in'); if (i) i.focus(); } },
  endView(c) {
    const st = c.st; if (!st || !st.sol) return '';
    if (st.res === 'ok') {
      if (confGid !== c.R.gid) { confGid = c.R.gid; if (h.confetti) setTimeout(() => h.confetti(), 60); }
      return `<div class="pop" style="margin-top:16px">${boardHTML(st, st.g)}</div>`;
    }
    return `<h3 style="margin:24px 0 8px;font-size:20px">팀의 판</h3><div>${boardHTML(st, st.g)}</div>
      <h3 style="margin:24px 0 8px;font-size:20px">예시 답</h3><div class="flip">${boardHTML(st, st.sol)}</div>`;
  },
  acts: {
    'magic-cell': (el, c) => { if (!c.inGame) return; const i = +el.dataset.i; if (c.st.lock[i]) return; c.ui.sel = c.ui.sel === i ? null : i; c.ui.focus = true; h.render(); },
    'magic-clear': (el, c) => { const i = c.ui.sel; if (!c.inGame || i == null || c.st.lock[i]) return; h.act({ cell: i, v: 0 }); },
    'magic-num': (el, c) => { const i = c.ui.sel; if (!c.inGame || i == null || c.st.lock[i]) return; h.act({ cell: i, v: +el.dataset.v }); }
  },
  forms: {
    'magic-put': (f, c) => {
      const i = c.ui.sel, inp = document.getElementById('mg-in');
      if (!c.inGame || i == null || c.st.lock[i] || !inp) return;
      const v = Math.floor(+inp.value);
      if (!(v >= 1 && v <= NN)) { h.toast('1~49 사이 숫자를 넣어 주세요.'); return; }
      h.act({ cell: i, v }); inp.value = '';
      // 다음 빈 칸으로 이동
      const g = c.st.g;
      for (let k = 1; k < NN; k++) { const j = (i + k) % NN; if (!c.st.lock[j] && !g[j]) { c.ui.sel = j; break; } }
      c.ui.focus = true; h.render();
    }
  }
});
/* 개인 기여도: 상태에서 매번 다시 계산 (멱등) */
(function () {
  const G = BIS.games['magic'], r0 = G.resolve;
  G.unit = '칸';
  G.resolve = function (R, acts, present, now) {
    const ch = r0.call(this, R, acts, present, now);
    if (ch && R.st) {
      const st = R.st, sc = {};
    for (const i in st.by) if (!st.lock[i] && st.g[i]) sc[st.by[i]] = (sc[st.by[i]] || 0) + 1;
      R.score = R.score || {};
      for (const p of R.order || []) R.score[p] = Math.max(0, sc[p] || 0);
    }
    return ch;
  };
})();
})();
