/* 비밀 코드: 조건을 모두 만족하는 카드 4장을 가장 먼저 찾기 */
(function(){
const { h } = BIS;
const av = (p, s) => h.avatar ? h.avatar(p, s || 26) : '';
const boom = () => { try { if (h.confetti) h.confetti(); } catch (e) {} };
const ic = (n, fill, cls) => `<i class="${fill ? 'ph-fill' : 'ph'} ph-${n} ${cls || ''}" aria-hidden="true"></i>`;
const rdots = (r, R) => `<span class="pill code-rd" aria-label="라운드 ${r} / ${R}">${Array.from({ length: R }, (_, i) => `<i class="${i < r - 1 ? 'dn' : i === r - 1 ? 'nw' : ''}"></i>`).join('')}</span>`;
const who = (c, p, s) => `<span class="code-who">${av(p, s)}<span>${h.esc(c.nm(p))}</span></span>`;

const RT = 4000, ROUNDS = 6;
/* 난이도별: 제한 시간, 조건 수 범위, 정답 조합 수 범위 */
/* 모든 난이도에서 정답 조합은 최대 2개. 난이도가 높을수록 조건이 많아 따져 볼 것이 늘고 시간이 짧다 */
const CFG = [
  { qt: 180000, nr: [3, 4], sol: [1, 2] },
  { qt: 165000, nr: [4, 5], sol: [1, 2] },
  { qt: 150000, nr: [5, 6], sol: [1, 2] }
];
/* 카드 id 0..25: 0~12 빨강 1~13, 13~25 검정 1~13 */
const num = id => id % 13 + 1, isRed = id => id < 13;
const tmr = (ts, tot) => h.timer ? h.timer(ts, tot) : `<span class="pill">${h.until(ts)}초</span>`;
const RED = '#d42a2a', BLK = '#111';
const HEART = c => `<path d="M20 34C7 25 4 17 8.5 11.5C12.5 7 18 8.5 20 13C22 8.5 27.5 7 31.5 11.5C36 17 33 25 20 34Z" fill="${c}"/>`;
const SPADE = c => `<path d="M20 5C14 13 6 17.5 6.5 24.5C7 30 13.5 31.5 18 27.5L16 35H24L22 27.5C26.5 31.5 33 30 33.5 24.5C34 17.5 26 13 20 5Z" fill="${c}"/>`;
const pcard = (id, o) => {
  o = o || {};
  const red = isRed(id), opts = { v: String(num(id)), color: red ? RED : BLK, label: red ? '빨강' : '검정', w: o.w || 56, sel: !!o.sel, dim: !!o.dim, pip: red ? HEART(RED) : SPADE(BLK) };
  if (h.card) return h.card(opts);
  return `<span class="code-fb${opts.sel ? ' sel' : ''}" style="width:${opts.w}px;color:${opts.color}"><b>${opts.v}</b><svg viewBox="0 0 40 40" width="18" height="18">${opts.pip}</svg></span>`;
};
const RICON = { sum: 'plus', red: 'heart', even: 'hash', span: 'arrows-out-line-horizontal', consec: 'link', distinct: 'fingerprint', pair: 'copy', max: 'arrow-fat-up', minge: 'arrow-line-up', sumle: 'equals' };
/* 금고 그림: open이면 문이 열리고 안에서 빛이 남 */
const VAULT = open => `<svg class="code-vault${open ? ' open' : ''}" viewBox="0 0 120 110" aria-hidden="true"><ellipse cx="60" cy="102" rx="50" ry="6" fill="rgba(0,0,0,.12)"/><rect x="10" y="8" width="100" height="90" rx="12" fill="#1b1b1b"/><rect x="18" y="16" width="84" height="74" rx="7" fill="${open ? '#ffe9a8' : '#2c2c2c'}"/>${open ? '<g fill="#e0a800"><rect x="30" y="58" width="26" height="10" rx="2"/><rect x="34" y="48" width="26" height="10" rx="2"/><rect x="60" y="58" width="26" height="10" rx="2"/><circle cx="76" cy="44" r="7"/></g><path d="M18 16L3 22V94L18 90Z" fill="#3a3a3a" stroke="#111" stroke-width="2"/>' : '<circle cx="60" cy="53" r="20" fill="#e9e9e9" stroke="#000" stroke-width="3"/><circle cx="60" cy="53" r="4" fill="#000"/><path d="M60 37V45M60 61V69M44 53H52M68 53H76" stroke="#000" stroke-width="2.5"/><rect x="92" y="42" width="5" height="22" rx="2" fill="#777"/>'}</svg>`;
/* 튜토리얼 봇용 고정 난수 0~1 (같은 판·봇·라운드면 같은 값) */
const rf = (...a) => { let x = 2166136261; for (const ch of a.join('|')) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822507) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const cardName = id =>`${isRed(id) ? '빨강' : '검정'} ${num(id)}`;

function feats(ids) {
  const ns = ids.map(num), sorted = ns.slice().sort((a, b) => a - b);
  const uniq = Array.from(new Set(sorted));
  let consec = false; for (let i = 1; i < uniq.length; i++) if (uniq[i] - uniq[i - 1] === 1) consec = true;
  return { sum: ns.reduce((a, b) => a + b, 0), red: ids.filter(isRed).length, even: ns.filter(n => n % 2 === 0).length,
    max: sorted[3], min: sorted[0], span: sorted[3] - sorted[0], consec, distinct: uniq.length === 4 };
}
function ruleOk(r, f) {
  switch (r.k) {
    case 'sum': return f.sum === r.v;
    case 'red': return f.red === r.v;
    case 'even': return f.even === r.v;
    case 'span': return f.span >= r.v;
    case 'consec': return f.consec;
    case 'distinct': return f.distinct;
    case 'pair': return !f.distinct;
    case 'max': return f.max === r.v;
    case 'minge': return f.min >= r.v;
    case 'sumle': return f.sum <= r.v;
  }
  return false;
}
function ruleText(r) {
  switch (r.k) {
    case 'sum': return `네 숫자의 합이 정확히 ${r.v}`;
    case 'red': return `빨강 카드가 정확히 ${r.v}장`;
    case 'even': return `짝수 카드가 정확히 ${r.v}장`;
    case 'span': return `가장 큰 수와 가장 작은 수의 차가 ${r.v} 이상`;
    case 'consec': return '연속된 두 숫자가 들어 있음 (예: 6과 7)';
    case 'distinct': return '네 숫자가 모두 다름';
    case 'pair': return '같은 숫자가 2장 이상';
    case 'max': return `가장 큰 수가 정확히 ${r.v}`;
    case 'minge': return `가장 작은 수가 ${r.v} 이상`;
    case 'sumle': return `네 숫자의 합이 ${r.v} 이하`;
  }
  return '';
}
/* 실패한 첫 조건 번호, 모두 맞으면 -1, 카드 자체가 잘못되면 -2 */
function check(rules, ids) {
  if (!Array.isArray(ids) || ids.length !== 4 || new Set(ids).size !== 4 || !ids.every(i => Number.isInteger(i) && i >= 0 && i < 26)) return -2;
  const f = feats(ids);
  for (let i = 0; i < rules.length; i++) if (!ruleOk(rules[i], f)) return i;
  return -1;
}
let ALL = null;
function allSets() {
  if (ALL) return ALL;
  ALL = [];
  for (let a = 0; a < 26; a++) for (let b = a + 1; b < 26; b++) for (let c = b + 1; c < 26; c++) for (let d = c + 1; d < 26; d++) ALL.push(feats([a, b, c, d]));
  return ALL;
}
function countSol(rules) { let n = 0; for (const f of allSets()) if (rules.every(r => ruleOk(r, f))) n++; return n; }
function genPuzzle(cf) {
  cf = cf || CFG[0];
  const MAXSOL = cf.sol[1], MINSOL = cf.sol[0];
  /* 정답 조합이 MINSOL~MAXSOL개인 문제만 낸다. 조건 수 범위 안에서 못 찾으면 조건을 하나씩 늘려 다시 찾는다 */
  for (let extra = 0; extra < 4; extra++) {
    for (let t = 0; t < 800; t++) {
      const sol = h.shuffle(Array.from({ length: 26 }, (_, i) => i)).slice(0, 4).sort((a, b) => a - b), f = feats(sol);
      const pool = [{ k: 'sum', v: f.sum }, { k: 'red', v: f.red }, { k: 'even', v: f.even }, { k: 'max', v: f.max },
        { k: f.distinct ? 'distinct' : 'pair' }];
      if (f.span >= 3) pool.push({ k: 'span', v: Math.max(2, f.span - h.rnd(3)) });
      if (f.consec) pool.push({ k: 'consec' });
      if (f.min >= 3) pool.push({ k: 'minge', v: f.min - h.rnd(2) });
      if (f.sum <= 34) pool.push({ k: 'sumle', v: f.sum + h.rnd(4) });
      const nr = cf.nr[0] + h.rnd(cf.nr[1] - cf.nr[0] + 1) + extra;
      if (pool.length < nr) continue;
      const rules = h.shuffle(pool).slice(0, nr);
      if (rules.some(r => r.k === 'sum') && rules.some(r => r.k === 'sumle')) continue;
      const cnt = countSol(rules);
      if (cnt >= MINSOL && cnt <= MAXSOL) return { rules, sol, cnt };
    }
  }
  /* 대비책(사실상 쓰이지 않음): 합 6을 만드는 4장은 1·1·2·2 한 가지뿐 */
  const sol = [0, 1, 13, 14], f = feats(sol);
  const rules = [{ k: 'sum', v: f.sum }, { k: 'red', v: f.red }, { k: 'pair' }, { k: 'max', v: f.max }];
  return { rules, sol, cnt: countSol(rules) };
}
function newRound(st, now) { const p = genPuzzle(st.cf); Object.assign(st, { ph: 'q', end: now + st.cf.qt, rules: p.rules, sol: p.sol, cnt: p.cnt, lock: {}, seen: {}, res: null }); }
function endRound(st, now, w, set, why) {
  st.res = { w, set, why };
  st.hist.unshift({ r: st.r, w, set, why });
  st.ph = 'res'; st.end = now + RT;
}

const setHTML = (ids, cls) => `<div class="code-set ${cls || ''}">${(ids || []).slice().sort((a, b) => a - b).map(id => pcard(id, { w: 64 })).join('')}</div>`;

/* 대표 그림: 펼친 카드 4장과 금고 */
const ART = (() => {
  const cd = (x, y, rot, red) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-34" y="-48" width="68" height="96" rx="8" fill="#fff" stroke="#d8d8d8" stroke-width="1.5"/><rect x="-28" y="-42" width="56" height="84" rx="5" fill="none" stroke="${red ? RED : BLK}" stroke-opacity=".35" stroke-width="1.5"/><g transform="translate(-20 -20)">${red ? HEART(RED) : SPADE(BLK)}</g></g>`;
  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="200" cy="254" rx="170" ry="16" fill="rgba(0,0,0,.1)"/>
    <rect x="236" y="96" width="132" height="150" rx="14" fill="#1b1b1b"/><rect x="248" y="108" width="108" height="126" rx="8" fill="#2c2c2c" stroke="#444" stroke-width="2"/><circle cx="302" cy="171" r="30" fill="#e9e9e9" stroke="#000" stroke-width="4"/><circle cx="302" cy="171" r="6" fill="#000"/>${[0, 60, 120, 180, 240, 300].map(a => `<line x1="302" y1="171" x2="${(302 + 22 * Math.cos(a * Math.PI / 180)).toFixed(1)}" y2="${(171 + 22 * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="#000" stroke-width="2"/>`).join('')}
    ${cd(88, 170, -18, true)}${cd(128, 160, -6, false)}${cd(168, 160, 6, true)}${cd(206, 172, 18, false)}<path d="M18 18H382" stroke="#fff" stroke-width="4" opacity=".8"/></svg>`;
})();

document.head.insertAdjacentHTML('beforeend', `<style>
.g-code .code-rules{margin:0;padding:0;list-style:none;display:grid;gap:8px;counter-reset:cr}
.g-code .code-rules li{display:flex;gap:10px;align-items:center;font-size:17px;font-weight:700;background:#fff;border-radius:12px;padding:10px 12px;box-shadow:0 0 0 1px var(--line)}
.g-code .code-rules li::before{counter-increment:cr;content:counter(cr);flex:none;width:28px;height:28px;border-radius:50%;background:#000;color:#fff;display:grid;place-items:center;font-size:14px}
.g-code .code-rules li.bad{box-shadow:0 0 0 2px var(--bad);color:var(--bad)}
.g-code .code-rules li.bad::before{background:var(--bad)}
.g-code .code-table{background:#1f5a3c;background:radial-gradient(ellipse at 50% 30%,#2c7350,#1a4a31);border-radius:18px;padding:14px 10px;box-shadow:inset 0 0 0 6px #5a3b22,inset 0 0 0 8px #3b2615}
.g-code .code-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:10px 6px;justify-items:center;padding:4px 6px}
.g-code .code-grid+.code-grid{margin-top:10px;padding-top:12px;border-top:1px dashed rgba(255,255,255,.25)}
.g-code .code-set{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}
.g-code .code-tray{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}
.g-code .code-slot{width:52px;height:73px;border-radius:7px;border:2px dashed var(--line);display:inline-block}
.g-code .code-lbl{font-weight:700;margin:14px 0 8px}
.g-code .code-fb{display:inline-grid;place-items:center;height:calc(var(--w,56px)*1.4);min-height:72px;background:#fff;border-radius:8px;box-shadow:0 0 0 1px #ddd;font-weight:700;font-size:22px}
.g-code .code-fb.sel{box-shadow:0 0 0 3px #000}
.g-code .phase h2 .ph,.g-code .phase h2 .ph-fill{vertical-align:-3px}
.g-code .code-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.g-code .code-rd{gap:5px;padding:8px 12px}
.g-code .code-rd i{width:10px;height:10px;border-radius:50%;background:#cfcfcf;display:inline-block}
.g-code .code-rd i.dn{background:#000}
.g-code .code-rd i.nw{background:#000;animation:code-pl 1.2s ease-in-out infinite}
@keyframes code-pl{50%{transform:scale(1.45)}}
.g-code .code-who{display:inline-flex;align-items:center;gap:6px;font-weight:700;min-width:0}
.g-code .code-who>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-code .code-pcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:8px;margin-top:10px}
.g-code .code-pc{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 0 0 1px var(--line);display:grid;gap:6px;align-content:start;position:relative}
.g-code .code-pc.ok{box-shadow:0 0 0 2px var(--ok)}
.g-code .code-pc.off{opacity:.55}
.g-code .code-pc .tag{position:absolute;top:8px;right:10px;font-weight:700;font-size:14px}
.g-code .code-bar{height:8px;border-radius:99px;background:#e6e6e6;overflow:hidden}
.g-code .code-bar b{display:block;height:100%;background:#000;border-radius:99px;transform-origin:left;animation:code-grow .6s ease-out both}
@keyframes code-grow{from{transform:scaleX(0)}}
.g-code .code-mark{font-size:52px;line-height:1;display:inline-block}
.g-code .code-mark.ok{color:var(--ok)}
.g-code .code-mark.bad{color:var(--bad);animation:code-sh .45s}
.g-code .code-sh{animation:code-sh .45s}
@keyframes code-sh{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.g-code .code-spin{display:inline-block;animation:code-spin 1.6s linear infinite}
@keyframes code-spin{to{transform:rotate(360deg)}}
.g-code .code-hero{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.g-code .code-crown{color:#e0a800}
.g-code .code-hist{display:grid;gap:8px}
.g-code .code-hr{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border-radius:14px;padding:10px 12px}
.g-code .code-hr .n{width:30px;height:30px;border-radius:50%;background:#000;color:#fff;display:grid;place-items:center;font-weight:700;flex:none;font-size:14px}
.g-code .code-ppl{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.g-code .code-pp{display:inline-flex;align-items:center;gap:5px;background:var(--card);border-radius:999px;padding:3px 10px 3px 3px;font-size:13px;font-weight:700}
.g-code .code-pp.on{background:#000;color:#fff}
.g-code .code-pp.lk{opacity:.5}
.g-code .code-head{display:flex;gap:14px;align-items:flex-start}
.g-code .code-vault{flex:none;width:96px;height:auto}
.g-code .code-vault.open{animation:pop .5s cubic-bezier(.2,.8,.3,1.2) both}
@media(max-width:480px){.g-code .code-vault{width:64px}}
.g-code .code-hero{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.g-code .code-mini{display:flex;gap:4px;margin-left:auto}
.g-code .dimset{opacity:.6}
.g-code .btn .ph,.g-code .btn .ph-fill{vertical-align:-2px}
</style>`);

BIS.reg('code', {
  name: '비밀 코드', cat: 'puzzle', tag: '조건 추론 스피드', min: 1, time: '약 10분', noChat: true,
  blurb: '모든 조건을 만족하는 카드 4장을 가장 먼저 찾아 금고를 열어라.',
  icon: `<svg viewBox="0 0 64 64"><rect x="6" y="16" width="16" height="24" rx="3" fill="#fff" stroke="#d42a2a" stroke-width="2.5"/><text x="14" y="34" font-family="Inter,sans-serif" font-weight="700" font-size="13" fill="#d42a2a" text-anchor="middle">7</text><rect x="24" y="12" width="16" height="24" rx="3" fill="#fff" stroke="#111" stroke-width="2.5"/><text x="32" y="30" font-family="Inter,sans-serif" font-weight="700" font-size="13" fill="#111" text-anchor="middle">3</text><rect x="42" y="16" width="16" height="24" rx="3" fill="#fff" stroke="#d42a2a" stroke-width="2.5"/><text x="50" y="34" font-family="Inter,sans-serif" font-weight="700" font-size="13" fill="#d42a2a" text-anchor="middle">9</text><rect x="20" y="44" width="24" height="14" rx="3" fill="#000"/><circle cx="32" cy="51" r="3" fill="#fff"/></svg>`,
  art: ART,
  rules: [
    '카드는 1~13 숫자가 빨강과 검정으로 한 벌씩, 모두 26장이에요.',
    '라운드마다 조건이 3~6개 나와요. 조건을 모두 만족하는 카드 4장을 골라 내세요. 정답 조합은 많아야 2가지뿐이고, 난이도가 높을수록 조건이 많고 시간이 짧아요.',
    '가장 먼저 맞는 4장을 낸 사람이 1점을 얻고 라운드가 끝나요.',
    '조건에 맞지 않는 카드를 내면 그 라운드에는 더 낼 수 없어요. 어떤 조건이 틀렸는지 알려 줘요.',
    `라운드마다 제한 시간이 있고 모두 ${ROUNDS}라운드예요. 진행자는 라운드를 넘길 수 있어요.`
  ],
  diffs: ['조건 3~4개 · 답 1~2개 · 3분', '조건 4~5개 · 답 1~2개 · 2분 45초', '조건 5~6개 · 답 1~2개 · 2분 30초'],
  init(order, now, R) { const st = { r: 1, R: ROUNDS, cf: h.clone(h.byDiff(R, CFG)), hist: [] }; newRound(st, now); return st; },
  timer(st) { return st ? st.end : null; },
  pending(c) { const st = c.st; if (st.ph !== 'q') return []; return c.order.filter(p => c.present.has(p) && st.lock[p] == null); },
  resolve(R, acts, present, now) {
    const st = R.st, live = R.order.filter(p => present.has(p));
    let ch = false;
    if (st.ph === 'q') {
      const cand = R.order.filter(p => { const a = acts[p]; return a && a.r === st.r && st.seen[p] !== a.n && st.lock[p] == null; })
        .sort((a, b) => (acts[a].at || 0) - (acts[b].at || 0));
      for (const p of cand) {
        const a = acts[p]; st.seen[p] = a.n; ch = true;
        const fail = check(st.rules, a.c);
        if (fail === -1) { R.score[p] = (R.score[p] || 0) + 1; endRound(st, now, p, a.c.slice(), 'win'); return true; }
        st.lock[p] = fail;
      }
      if (now >= st.end) { endRound(st, now, null, st.sol, 'time'); return true; }
      if (live.length && live.every(p => st.lock[p] != null)) { endRound(st, now, null, st.sol, 'lock'); return true; }
      return ch;
    }
    if (st.ph === 'res' && now >= st.end) {
      if (st.r >= st.R) { R.phase = 'end'; return true; }
      st.r++; newRound(st, now); return true;
    }
    return false;
  },
  view(c) {
    const st = c.st, u = c.ui;
    if (u.cr !== st.r) { u.cr = st.r; u.sel = []; }
    const q = st.ph === 'q', mine = c.acts[c.me], sent = q && mine && mine.r === st.r ? mine : null;
    const myLock = st.lock[c.me];
    let out = `<div class="phase"><h2>${ic('vault', true)} 비밀 코드</h2><div class="code-top">${rdots(st.r, st.R)}${tmr(st.end, q ? st.cf.qt : RT)}</div></div>`;
    out += `<div class="code-head">${VAULT(!q && !!st.res.w)}<div style="flex:1;min-width:0"><ol class="code-rules">${st.rules.map((r, i) => { const bad = myLock != null && myLock === i; return `<li class="${bad ? 'bad code-sh' : ''}"><span class="code-ri">${ic(RICON[r.k] || 'question', true)}</span><span>${ruleText(r)}</span>${bad ? `<span class="code-rx">${ic('x-circle', true)}</span>` : ''}</li>`; }).join('')}</ol>
      <div class="code-ppl"><span class="pill">${ic('key', true)} 조합 ${st.cnt}가지</span></div></div></div>`;
    if (q) {
      if (!c.inGame) out += `<p class="banner info">${ic('eye')} 관전 중</p>`;
      else if (myLock != null) {
        out += `<p class="banner bad pop code-sh">${ic('lock', true)} ${myLock >= 0 ? `${myLock + 1}번 조건 불만족` : '서로 다른 4장을 골라야 해요'}</p>`;
        if (sent) out += setHTML(sent.c, 'dimset');
      } else if (sent) out += `<p class="banner info">${ic('circle-notch', false, 'code-spin')} 확인 중…</p>${setHTML(sent.c)}`;
      else {
        const sel = u.sel, full = sel.length >= 4;
        const grid = ids => `<div class="code-grid">${ids.map(id => `<button class="pcard-btn" data-act="code-pick" data-id="${id}" aria-pressed="${sel.includes(id)}" aria-label="${cardName(id)}" ${!sel.includes(id) && full ? 'disabled' : ''}>${pcard(id, { w: 50, sel: sel.includes(id), dim: !sel.includes(id) && full })}</button>`).join('')}</div>`;
        const ids = Array.from({ length: 13 }, (_, i) => i);
        out += `<div class="code-table" style="margin-top:12px">${grid(ids)}${grid(ids.map(i => i + 13))}</div>
          <div class="code-tray">${sel.map(id => `<span class="pop">${pcard(id, { w: 50 })}</span>`).join('')}${'<span class="code-slot"></span>'.repeat(4 - sel.length)}</div>
          <div class="row gap"><button class="btn pri lg" data-act="code-send" ${sel.length === 4 ? '' : 'disabled'}>${ic('key', true)} 제출</button><button class="btn ghost" data-act="code-clear" ${sel.length ? '' : 'disabled'}>${ic('arrow-counter-clockwise')} 다시 고르기</button></div>`;
      }
      out += `<div class="code-ppl">${c.order.map(p => { const lk = st.lock[p] != null; return `<span class="code-pp${lk ? ' lk' : ''}">${av(p, 22)}${h.esc(c.nm(p))}${lk ? ' ' + ic('lock', true) : ''}</span>`; }).join('')}</div>`;
      if (c.isHost) out += `<div class="row gap"><button class="btn sm ghost" data-act="code-skip" data-r="${st.r}">${ic('skip-forward', true)} 라운드 넘기기</button></div>`;
    } else {
      const res = st.res;
      out += `<div class="panel pop" style="margin-top:12px">${res.w ? `<div class="code-hero"><span class="code-mark code-crown">${ic('crown', true)}</span>${who(c, res.w, 40)}<span class="pill">${ic('lock-open', true)} +1</span></div>` : `<div class="code-hero"><span class="code-mark">${ic(res.why === 'skip' ? 'skip-forward' : res.why === 'time' ? 'alarm' : 'lock', true)}</span><p class="big">${res.why === 'skip' ? '넘긴 라운드' : res.why === 'time' ? '시간 끝' : '모두 실패'} · 정답 예시</p></div>`}
        <div class="code-set">${res.set.slice().sort((a, b) => a - b).map((id, i) => `<span class="flip" style="animation-delay:${i * 110}ms">${pcard(id, { w: 64 })}</span>`).join('')}</div></div>`;
    }
    return out;
  },
  onRender(c) {
    const st = c.st;
    if (st && st.ph === 'res' && st.res && st.res.w === c.me && c.ui.boom !== st.r) { c.ui.boom = st.r; boom(); }
  },
  endView(c) {
    const st = c.st; if (!st || !st.hist.length) return '';
    return `<h3 style="margin:22px 0 8px;font-size:20px">${ic('clock-counter-clockwise')} 라운드 기록</h3><div class="code-hist">${st.hist.map(x => `<div class="code-hr"><span class="n">${x.r}</span>${x.w ? `<span class="code-crown">${ic('crown', true)}</span>${who(c, x.w, 24)}` : `<span class="mut sm">${ic('lock')} 아무도 못 엶</span>`}<span class="code-mini">${x.set.slice().sort((a, b) => a - b).map(id => pcard(id, { w: 34 })).join('')}</span></div>`).join('')}</div>`;
  },
  mon(c) {
    const st = c.st, q = st.ph === 'q', rows = {};
    for (const p of c.order) {
      const a = c.acts[p], sent = a && a.r === st.r, lk = st.lock[p] != null;
      if (q) rows[p] = lk ? { s: 'bad', t: '조건 불만족 · 잠김' } : sent ? { s: 'done', t: '확인 중' } : { s: 'play', t: '찾는 중' };
      else rows[p] = st.res.w === p ? { s: 'ok', t: '금고 열기 +1', at: st.end - RT } : lk ? { s: 'bad', t: '잠김' } : { s: 'done', t: '못 찾음' };
    }
    const nLk = c.order.filter(p => st.lock[p] != null).length;
    return { head: `라운드 ${st.r} / ${st.R}`, until: st.end, total: q ? st.cf.qt : RT, rows,
      note: q ? (nLk ? `${nLk}명 잠김 · 나머지는 찾는 중` : '모두 조합을 찾는 중') : st.res.w ? '금고가 열렸어요' : st.res.why === 'skip' ? '라운드를 넘겼어요' : st.res.why === 'time' ? '시간 끝 · 아무도 못 열었어요' : '모두 실패했어요',
      ctl: c.isHost && q ? `<button class="btn sm ghost" data-act="code-skip" data-r="${st.r}">${ic('skip-forward', true)} 라운드 넘기기</button>` : '' };
  },
  bot(c, pid) {
    const st = c.st, a = c.acts[pid];
    if (st.ph !== 'q' || st.lock[pid] != null || (a && a.r === st.r)) return null;
    const k = [(c.R && c.R.gid) || '', pid, st.r], t0 = st.end - st.cf.qt, el = c.now - t0;
    const at = 40000 + rf(...k, 't') * 50000, wrong = rf(...k, 'w') < 0.2;
    if (wrong) {
      if (el < at * 0.6) return null;
      for (let i = 0; i < 26; i++) { if (st.sol.includes(i)) continue; const s = st.sol.slice(1).concat(i); if (check(st.rules, s) >= 0) return { r: st.r, c: s, _d: 500 }; }
    }
    return el < at ? null : { r: st.r, c: st.sol.slice(), _d: 500 };
  },
  tip(c) {
    const st = c.st, a = c.acts[c.me];
    if (st.ph !== 'q') return st.res.w === c.me ? '금고를 열었어요! 다음 라운드를 기다리세요.' : '정답 예시 카드를 보고 다음 라운드를 기다리세요.';
    if (st.lock[c.me] != null) return '이번 라운드는 잠겼어요. 빨간 조건을 확인하고 다음 판을 노리세요.';
    if (a && a.r === st.r) return '제출한 카드를 확인하는 중이에요. 잠시만 기다리세요.';
    return '조건을 모두 만족하는 카드 4장을 골라 제출을 누르세요.';
  },
  acts: {
    'code-pick': (el, c) => {
      if (!c.inGame || c.st.ph !== 'q') return;
      const id = +el.dataset.id, sel = c.ui.sel || (c.ui.sel = []);
      const i = sel.indexOf(id);
      if (i >= 0) sel.splice(i, 1); else if (sel.length < 4) sel.push(id);
      h.render();
    },
    'code-clear': (el, c) => { c.ui.sel = []; h.render(); },
    'code-send': (el, c) => {
      const st = c.st, sel = c.ui.sel || [];
      if (!c.inGame || st.ph !== 'q' || sel.length !== 4 || st.lock[c.me] != null) return;
      h.act({ r: st.r, c: sel.slice() });
    },
    'code-skip': (el, c) => {
      const r0 = +el.dataset.r;
      h.hostMut(r => { const st = r.st; if (!st || st.ph !== 'q' || st.r !== r0) return false; endRound(st, Date.now(), null, st.sol, 'skip'); });
    }
  }
});
BIS._code = { genPuzzle, check, countSol, feats, ruleText };
})();
