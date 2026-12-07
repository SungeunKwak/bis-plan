/* 수식 피라미드: 숫자 타일 3개와 기호 2개로 목표 숫자를 먼저 만드는 사람이 점수 */
(function(){
const { h } = BIS;
const ROWS = [[0], [1, 2], [3, 4, 5], [6, 7, 8, 9]];
const OPS = ['+', '-', '*', '/'];
const OPN = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(Math.abs(n), d) || 1; return [n / g, d / g]; };
function ap(a, o, b) {
  if (!a || !b) return null;
  if (o === '+') return fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
  if (o === '-') return fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
  if (o === '*') return fr(a[0] * b[0], a[1] * b[1]);
  if (o === '/') return b[0] === 0 ? null : fr(a[0] * b[1], a[1] * b[0]);
  return null;
}
const hi = o => o === '*' || o === '/';
/* 표준 우선순위: × ÷ 먼저, 같은 순위는 왼쪽부터 */
function ev(x, y, z, o1, o2) {
  const A = [x, 1], B = [y, 1], C = [z, 1];
  if (hi(o2) && !hi(o1)) return ap(A, o1, ap(B, o2, C));
  return ap(ap(A, o1, B), o2, C);
}
/* 난이도: 타일 최소값 · 목표 범위 · 목표를 만드는 서로 다른 타일 조합 수 상한(적을수록 찾기 어려움) · 라운드 제한 시간(0 = 없음) */
const CFG = [
  { tmin: 1, lo: 1, hi: 60, combos: 99, sec: 0 },
  { tmin: 1, lo: 10, hi: 80, combos: 6, sec: 75 },
  { tmin: 2, lo: 20, hi: 120, combos: 3, sec: 60 }
];
const cfgOf = st => (st && st.cfg) || CFG[0];
const keyOf = t => t.slice().sort((a, b) => a - b).join('-');
const exprOf = (tiles, t, o) => `${tiles[t[0]]} ${OPN[o[0]]} ${tiles[t[1]]} ${OPN[o[1]]} ${tiles[t[2]]}`;
/* 아직 안 쓴 조합으로 만들 수 있는 lo~hi 정수 목표 → 풀이 목록 */
function solutions(tiles, used, lo = 1, hi = 60) {
  const map = {};
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) for (let k = 0; k < 10; k++) {
    if (i === j || j === k || i === k) continue;
    const key = keyOf([i, j, k]); if (used.includes(key)) continue;
    for (const a of OPS) for (const b of OPS) {
      const v = ev(tiles[i], tiles[j], tiles[k], a, b);
      if (!v || v[1] !== 1 || v[0] < lo || v[0] > hi) continue;
      (map[v[0]] = map[v[0]] || []).push({ t: [i, j, k], o: [a, b] });
    }
  }
  return map;
}
function newRound(st, now) {
  const cf = cfgOf(st);
  let map = solutions(st.tiles, st.used, cf.lo, cf.hi), ts = Object.keys(map);
  if (!ts.length) { map = solutions(st.tiles, st.used, 1, cf.hi); ts = Object.keys(map); }
  if (!ts.length) return false;
  /* 풀이 조합이 적은 목표를 우선 (상한 이하가 없으면 조합이 가장 적은 쪽) */
  const nk = t => new Set(map[t].map(s => keyOf(s.t))).size;
  let pool = ts.filter(t => nk(t) <= cf.combos);
  if (!pool.length) { const m = Math.min(...ts.map(nk)); pool = ts.filter(t => nk(t) === m); }
  st.target = +h.pick(pool);
  st.locked = {}; st.solved = null; st.reveal = null; st.nextAt = 0;
  st.endAt = cf.sec ? (now || Date.now()) + cf.sec * 1000 : 0;
  return true;
}
function sample(st) {
  const s = (solutions(st.tiles, st.used, st.target, st.target)[st.target] || [])[0];
  return s ? exprOf(st.tiles, s.t, s.o) : '';
}
function validAct(a) {
  if (!a || !Array.isArray(a.t) || !Array.isArray(a.o) || a.t.length !== 3 || a.o.length !== 2) return false;
  if (!a.t.every(i => Number.isInteger(i) && i >= 0 && i < 10) || new Set(a.t).size !== 3) return false;
  return a.o.every(o => OPS.includes(o));
}

const tm = (ts, ms) => h.timer ? h.timer(ts, ms) : `${h.until(ts)}초`;
const av = (p, z) => h.avatar ? h.avatar(p, z || 28) : '';
const dots = (r, R) => `<span class="g-eq-dots" aria-label="라운드 ${r}/${R}">${Array.from({ length: R }, (_, i) => `<i class="${i + 1 < r ? 'd' : i + 1 === r ? 'c' : ''}"></i>`).join('')}</span>`;
const mini = v => `<span class="g-eq-mini">${v}</span>`;
document.head.insertAdjacentHTML('beforeend', `<style>
.g-equation .g-eq-dots{display:inline-flex;gap:5px;align-items:center}
.g-equation .g-eq-dots i{width:10px;height:10px;border-radius:50%;background:#ddd}
.g-equation .g-eq-dots i.d{background:#000}.g-equation .g-eq-dots i.c{background:#fff;box-shadow:0 0 0 2px #000;width:12px;height:12px}
.g-equation .g-eq-mini{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:6px;font:700 13px Inter,sans-serif;background:linear-gradient(160deg,#fffdf6,#e6dcc2);box-shadow:inset 0 -2px 0 #cbbd9b,0 1px 0 #b5a682}
.g-equation .g-eq-combo{display:inline-flex;gap:3px;padding:5px;border-radius:10px;background:var(--card)}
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
.g-equation .g-eq-expr{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;margin-top:16px;min-height:52px}
.g-equation .g-eq-slot{width:44px;height:48px;border-radius:10px;display:grid;place-items:center;font:700 24px Inter,sans-serif;background:#fff;box-shadow:inset 0 0 0 2px #000}
.g-equation .g-eq-slot.e{box-shadow:inset 0 0 0 2px #cfcfcf;color:#bbb}
.g-equation .g-eq-slot.op{width:36px;border-radius:50%;height:36px;font-size:20px}
.g-equation .g-eq-eq{font:700 24px Inter,sans-serif;padding:0 4px;min-width:64px;text-align:center}
.g-equation .g-eq-ops{display:grid;gap:8px;margin-top:12px;justify-content:center}
.g-equation .g-eq-ops .row{justify-content:center;gap:8px}
.g-equation .g-eq-op{width:46px;height:46px;border-radius:50%;border:0;background:#fff;font:700 22px Inter,sans-serif;cursor:pointer;box-shadow:inset 0 0 0 2px #d6d6d6,0 2px 0 #c6c6c6}
.g-equation .g-eq-op.on{background:#000;color:#fff;box-shadow:none}
.g-equation .g-eq-op:disabled{opacity:.4;cursor:default}
.g-equation .g-eq-ops i{font-style:normal;font-size:12px;color:var(--mut);width:22px;text-align:center}
@media(max-width:400px){.g-equation .g-eq-tile{width:54px;height:54px;font-size:26px}}
</style>`);
const ART = `<svg viewBox="0 0 400 300"><defs><linearGradient id="eqA" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#e3d7ba"/></linearGradient><linearGradient id="eqB" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#050505"/></linearGradient><radialGradient id="eqBg" cx=".5" cy=".2"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e9e9e9"/></radialGradient></defs><rect width="400" height="300" fill="url(#eqBg)"/><ellipse cx="200" cy="262" rx="150" ry="16" fill="#000" opacity=".1"/>
${[[200,52],[160,108],[240,108],[120,164],[200,164],[280,164],[80,220],[160,220],[240,220],[320,220]].map(([x,y],i)=>`<g transform="translate(${x-30} ${y-26})"><rect y="6" width="60" height="52" rx="10" fill="#b5a682"/><rect width="60" height="52" rx="10" fill="${i===0||i===4||i===8?'url(#eqB)':'url(#eqA)'}"/><rect x="3" y="3" width="54" height="14" rx="7" fill="#fff" opacity="${i===0||i===4||i===8?.12:.6}"/>${i===0||i===4||i===8?'':`<circle cx="30" cy="27" r="${4+i%3*2}" fill="${['#e63946','#1d4ed8','#2a9d8f'][i%3]}"/>`}</g>`).join('')}</svg>`;
BIS.reg('equation', {
  name: '수식 피라미드', cat: 'solo', tag: '암산 스피드', min: 2, time: '약 10분', noChat: true,
  blurb: '피라미드의 숫자 3개와 기호 2개로 목표 숫자를 가장 먼저 만들어라.',
  diffs: ['목표 1~60 · 시간 무제한', '목표 10~80 · 75초', '목표 20~120 · 60초'],
  art: ART,
  icon: `<svg viewBox="0 0 64 64"><g font-family="Inter,sans-serif" font-weight="700" font-size="13" text-anchor="middle"><circle cx="32" cy="12" r="9" fill="#000"/><text x="32" y="17" fill="#fff">7</text><circle cx="22" cy="31" r="9" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><text x="22" y="36" fill="#1b1b1f">3</text><circle cx="42" cy="31" r="9" fill="#ffd400"/><text x="42" y="36" fill="#1b1b1f">×</text><circle cx="12" cy="50" r="9" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><text x="12" y="55" fill="#1b1b1f">5</text><circle cx="32" cy="50" r="9" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><text x="32" y="55" fill="#1b1b1f">2</text><circle cx="52" cy="50" r="9" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><text x="52" y="55" fill="#1b1b1f">9</text></g></svg>`,
  rules: [
    '피라미드에 숫자 타일 10개가 놓여 있고(상은 2~9, 그 외 1~9), 게임 내내 같은 타일을 써요.',
    '매 라운드 목표 숫자가 나오면, 서로 다른 타일 3개를 순서대로 고르고 그 사이에 + − × ÷ 기호 2개를 넣어 목표를 만드세요. 곱셈·나눗셈을 먼저 계산해요.',
    '가장 먼저 맞힌 사람이 +1점. 이미 다른 라운드에서 쓰인 타일 3개 조합은 다시 쓸 수 없어요(벌점 없음).',
    '틀리면 −1점이고 그 라운드에는 더 낼 수 없어요. 모두 막히거나 제한 시간(중 75초, 상 60초)이 지나면 예시 답을 보여 주고 넘어가요.',
    '난이도가 높을수록 목표 숫자가 커지고, 만들 수 있는 조합이 적은 목표가 나와요.',
    '8라운드 뒤 점수가 가장 높은 사람이 이겨요.'
  ],
  init(order, now, R) {
    const cfg = h.byDiff(R, CFG);
    const tiles = Array.from({ length: 10 }, () => cfg.tmin + h.rnd(10 - cfg.tmin));
    const st = { cfg, endAt: 0, tiles, r: 1, R: 8, used: [], hist: [], seen: {}, fb: {}, locked: {}, target: 0, solved: null, reveal: null, nextAt: 0 };
    if (!newRound(st, now)) { st.tiles = [cfg.tmin, 2, 3, 4, 5, 6, 7, 8, 9, 2]; newRound(st, now); }
    return st;
  },
  timer(st) { return st ? (st.nextAt || st.endAt || null) : null; },
  pending() { return []; },
  resolve(R, acts, present, now) {
    const st = R.st; let ch = false;
    if (st.nextAt) {
      if (now < st.nextAt) return false;
      st.r++;
      if (st.r > st.R || !newRound(st, now)) { st.r = Math.min(st.r, st.R); R.phase = 'end'; }
      return true;
    }
    const live = R.order.filter(p => present.has(p));
    const fresh = live.map(p => [p, acts[p]]).filter(([p, a]) => a && a.r === st.r && a.n > (st.seen[p] || 0)).sort((x, y) => x[1].at - y[1].at);
    for (const [p, a] of fresh) {
      st.seen[p] = a.n; ch = true;
      if (st.solved) { st.fb[p] = { r: st.r, ok: false, msg: '한발 늦었어요.' }; continue; }
      if (st.locked[p]) continue;
      const v = validAct(a) ? ev(st.tiles[a.t[0]], st.tiles[a.t[1]], st.tiles[a.t[2]], a.o[0], a.o[1]) : null;
      const expr = validAct(a) ? exprOf(st.tiles, a.t, a.o) : '?';
      if (v && v[1] === 1 && v[0] === st.target) {
        const key = keyOf(a.t);
        if (st.used.includes(key)) { st.fb[p] = { r: st.r, ok: false, msg: `${expr} = ${st.target} · 이미 쓰인 조합이라 무효 (벌점 없음)` }; continue; }
        st.used.push(key);
        R.score[p] = (R.score[p] || 0) + 1;
        st.solved = { p, expr };
        st.hist.unshift({ r: st.r, target: st.target, p, expr });
        st.fb[p] = { r: st.r, ok: true, msg: `정답! +1점` };
        st.nextAt = now + 4000; st.waitMs = 4000;
      } else {
        R.score[p] = (R.score[p] || 0) - 1;
        st.locked[p] = true;
        const val = !v ? '계산 불가' : v[1] === 1 ? v[0] : `${v[0]}/${v[1]}`;
        st.fb[p] = { r: st.r, ok: false, msg: `${expr} = ${val} · 오답 −1, 이번 라운드 잠김` };
      }
    }
    if (!st.solved && !st.nextAt && st.endAt && now >= st.endAt) {
      st.reveal = sample(st) || '없음'; st.timeout = st.r;
      st.hist.unshift({ r: st.r, target: st.target, p: null, expr: st.reveal });
      st.nextAt = now + 5000; st.waitMs = 5000; st.endAt = 0; return true;
    }
    if (!st.solved && !st.nextAt && live.length && live.every(p => st.locked[p])) {
      st.reveal = sample(st) || '없음';
      st.hist.unshift({ r: st.r, target: st.target, p: null, expr: st.reveal });
      st.nextAt = now + 5000; st.waitMs = 5000; ch = true;
    }
    return ch;
  },
  view(c) {
    const st = c.st, u = c.ui;
    if (u.r !== st.r) { u.r = st.r; u.sel = []; u.ops = [null, null]; }
    const locked = !!st.locked[c.me], wait = !!st.nextAt, can = c.inGame && !locked && !wait;
    let out = `<div class="phase"><h2>라운드 ${st.r}/${st.R} ${dots(st.r, st.R)}</h2>${wait ? tm(st.nextAt, st.waitMs || 4000) : `<span class="row" style="gap:8px"><span class="pill"><i class="ph ph-lightning"></i> 먼저 맞히면 +1</span>${st.endAt ? tm(st.endAt, cfgOf(st).sec * 1000) : ''}</span>`}</div>`;
    if (st.solved) out += `<div class="banner ok pop g-eq-ban"><i class="ph-fill ph-check-circle"></i>${av(st.solved.p)}<span>${h.esc(c.nm(st.solved.p))} 정답 · ${h.esc(st.solved.expr)} = ${st.target}</span></div>`;
    else if (st.reveal) out += `<div class="banner info pop g-eq-ban"><i class="ph ph-lightbulb"></i><span>${st.timeout === st.r ? '시간 끝 · ' : ''}예시 답 · ${h.esc(st.reveal)} = ${st.target}</span></div>`;
    const fb = st.fb[c.me];
    if (fb && fb.r === st.r && !(st.solved && st.solved.p === c.me)) out += `<div class="banner ${fb.ok ? 'ok pop' : 'bad g-eq-shake'} g-eq-ban"><i class="ph-fill ${fb.ok ? 'ph-check-circle' : 'ph-x-circle'}"></i><span>${h.esc(fb.msg)}</span></div>`;
    out += `<div class="g-eq-board"><div class="g-eq-target${wait ? '' : ' pop'}" aria-label="목표 ${st.target}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="1.6" fill="#fff"/></svg><b>${st.target}</b></div>
      <div class="g-eq-pyr">${ROWS.map(row => `<div class="g-eq-row">${row.map(i => {
      const o = u.sel.indexOf(i);
      return `<button class="g-eq-tile${o >= 0 ? ' sel' : ''}" data-act="equation-tile" data-i="${i}" ${can ? '' : 'disabled'} aria-label="타일 ${st.tiles[i]}">${st.tiles[i]}${o >= 0 ? `<b>${o + 1}</b>` : ''}</button>`;
    }).join('')}</div>`).join('')}</div>`;
    if (c.inGame) {
      const sl = k => u.sel[k] != null ? `<span class="g-eq-slot">${st.tiles[u.sel[k]]}</span>` : `<span class="g-eq-slot e">?</span>`;
      const ol = k => u.ops[k] ? `<span class="g-eq-slot op">${OPN[u.ops[k]]}</span>` : `<span class="g-eq-slot op e">·</span>`;
      let pv = '';
      if (u.sel.length === 3 && u.ops[0] && u.ops[1]) {
        const v = ev(st.tiles[u.sel[0]], st.tiles[u.sel[1]], st.tiles[u.sel[2]], u.ops[0], u.ops[1]);
        pv = !v ? '= ✕' : `= ${v[1] === 1 ? v[0] : `${v[0]}/${v[1]}`}`;
      }
      out += `<div class="g-eq-expr">${sl(0)}${ol(0)}${sl(1)}${ol(1)}${sl(2)}<span class="g-eq-eq">${pv}</span></div>
      <div class="g-eq-ops">${[0, 1].map(k => `<div class="row"><i>${k + 1}</i>${OPS.map(o => `<button class="g-eq-op${u.ops[k] === o ? ' on' : ''}" data-act="equation-op" data-s="${k}" data-o="${o}" ${can ? '' : 'disabled'} aria-label="${k + 1}번째 기호 ${OPN[o]}">${OPN[o]}</button>`).join('')}</div>`).join('')}</div>`;
    }
    out += `</div>`;
    if (c.inGame) {
      const dup = u.sel.length === 3 && st.used.includes(keyOf(u.sel));
      out += `${dup ? `<p class="mut sm" style="text-align:center;margin-top:8px">이미 쓰인 타일 조합이에요</p>` : ''}
      <div class="row gap" style="justify-content:center"><button class="btn" data-act="equation-clear" ${can ? '' : 'disabled'}><i class="ph ph-eraser"></i> 지우기</button>
      <button class="btn pri lg" data-act="equation-submit" ${can && u.sel.length === 3 && u.ops[0] && u.ops[1] ? '' : 'disabled'}><i class="ph ph-paper-plane-tilt"></i> 제출</button></div>`;
      if (locked && !wait) out += `<p class="mut sm" style="text-align:center;margin-top:8px"><i class="ph ph-lock-simple"></i> 이번 라운드는 잠겼어요</p>`;
    } else out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
    if (c.isHost && !wait) out += `<div class="row gap"><button class="btn sm ghost" data-act="equation-skip"><i class="ph ph-skip-forward"></i> 이 라운드 넘기기</button></div>`;
    out += usedHTML(c);
    return out;
  },
  onRender(c) {
    const st = c.st; if (!st || !st.solved || st.solved.p !== c.me) return;
    const k = 'eq' + st.r; if (c.ui.cf === k) return; c.ui.cf = k;
    if (h.confetti) h.confetti();
  },
  endView(c) { return usedHTML(c); },
  acts: {
    'equation-tile': (el, c) => {
      const i = +el.dataset.i, u = c.ui; if (!u.sel) return;
      const o = u.sel.indexOf(i);
      if (o >= 0) u.sel.splice(o, 1); else if (u.sel.length < 3) u.sel.push(i);
      h.render();
    },
    'equation-op': (el, c) => { const u = c.ui; if (!u.ops) return; const k = +el.dataset.s; u.ops[k] = u.ops[k] === el.dataset.o ? null : el.dataset.o; h.render(); },
    'equation-clear': (el, c) => { c.ui.sel = []; c.ui.ops = [null, null]; h.render(); },
    'equation-submit': (el, c) => {
      const u = c.ui; if (!c.inGame || !u.sel || u.sel.length !== 3 || !u.ops[0] || !u.ops[1]) return;
      h.act({ r: c.st.r, t: u.sel.slice(), o: u.ops.slice() });
      u.sel = []; u.ops = [null, null]; h.render();
    },
    'equation-skip': () => h.hostMut(r => {
      const st = r.st; if (!st || st.nextAt) return false;
      st.reveal = sample(st) || '없음';
      st.hist.unshift({ r: st.r, target: st.target, p: null, expr: st.reveal });
      st.nextAt = Date.now() + 5000; st.waitMs = 5000;
    })
  }
});
function usedHTML(c) {
  const st = c.st; if (!st) return '';
  let out = `<h3 style="margin:22px 0 8px;font-size:18px"><i class="ph ph-stack"></i> 쓰인 조합</h3>`;
  out += st.used.length ? `<div class="chips">${st.used.map(k => `<span class="g-eq-combo">${k.split('-').map(i => mini(st.tiles[+i])).join('')}</span>`).join('')}</div>` : `<p class="mut sm">아직 없어요</p>`;
  if (st.hist.length) out += `<div class="g-eq-hist">${st.hist.map(x => `<div class="g-eq-hc"><span class="tg">${x.target}</span>${x.p ? av(x.p, 30) : '<i class="ph ph-lightbulb" style="font-size:26px"></i>'}<div><b>${x.p ? h.esc(c.nm(x.p)) : '예시 답'}</b><span>${h.esc(x.expr)}</span></div></div>`).join('')}</div>`;
  return out;
}
})();
