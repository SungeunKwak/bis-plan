/* 기억 패턴: 잠깐 본 기호들 중 큰 판에 숨은 것을 찾아라 (난이도에 따라 개수·시간 변화) */
(function(){
const { h } = BIS;
const ROUNDS = 5, RES_MS = 7000;
/* 난이도별: 본 기호 수, 판에 숨은 수, 판 칸 수(가로 칸), 보여 주는 시간, 고르는 시간 */
const CFG = [
  { show: 10, inn: 5, grid: 25, gc: 5, sc: 5, showMs: 12000, pickMs: 40000 },
  { show: 12, inn: 6, grid: 30, gc: 6, sc: 6, showMs: 10000, pickMs: 35000 },
  { show: 14, inn: 7, grid: 36, gc: 6, sc: 7, showMs: 9000, pickMs: 30000 }
];
const shp = id => id % 6, col = id => Math.floor(id / 6);

const tm = (ts, ms) => h.timer ? h.timer(ts, ms) : `${h.until(ts)}초`;
const av = (p, z) => h.avatar ? h.avatar(p, z || 28) : '';
const dots = (r, R) => `<span class="g-mm-rd" aria-label="라운드 ${r}/${R}">${Array.from({ length: R }, (_, i) => `<i class="${i + 1 < r ? 'd' : i + 1 === r ? 'c' : ''}"></i>`).join('')}</span>`;
const PHI = { show: 'ph-eye', pick: 'ph-hand-pointing', res: 'ph-flag-checkered' };
document.head.insertAdjacentHTML('beforeend', `<style>
.g-memory .g-mm-rd{display:inline-flex;gap:5px;align-items:center;vertical-align:middle}
.g-memory .g-mm-rd i{width:10px;height:10px;border-radius:50%;background:#ddd}
.g-memory .g-mm-rd i.d{background:#000}.g-memory .g-mm-rd i.c{background:#fff;box-shadow:0 0 0 2px #000;width:12px;height:12px}
.g-memory .g-mm-t .mk{position:absolute;bottom:-6px;right:-6px;font-size:20px;background:#fff;border-radius:50%;line-height:1}
.g-memory .g-mm-t.ok .mk{color:#1f7a3a}.g-memory .g-mm-t.bad .mk{color:#c2261d}
.g-memory .g-mm-pl{display:grid;gap:8px;margin-top:14px}
.g-memory .g-mm-bar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;font-size:14px}
.g-memory .g-mm-bar .nm{display:flex;align-items:center;gap:6px;font-weight:700;min-width:90px;max-width:140px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.g-memory .g-mm-bar .tr{display:flex;height:16px;border-radius:999px;background:var(--card);overflow:hidden}
.g-memory .g-mm-bar .tr span{height:100%;background:#000;border-right:2px solid #fff}
.g-memory .g-mm-bar .tr span.bn{background:#c89b3c}
.g-memory .g-mm-bar b{font-variant-numeric:tabular-nums}
.g-memory .g-mm-pips{display:flex;gap:3px}.g-memory .g-mm-pips i{width:12px;height:12px;border-radius:3px;background:#ddd}.g-memory .g-mm-pips i.on{background:#1f7a3a}
.g-memory .g-mm-board{background-image:radial-gradient(#0000000a 1px,#0000 1.5px);background-size:12px 12px;background:linear-gradient(#f6f6f6,#e8e8e8);border-radius:18px;padding:16px 12px;box-shadow:inset 0 0 0 1px #dadada}
.g-memory .g-mm-show{display:grid;grid-template-columns:repeat(var(--sc,5),minmax(0,1fr));gap:10px;max-width:calc(var(--sc,5)*104px);margin:0 auto}
@media(min-width:760px){.g-memory .g-mm-show{grid-template-columns:repeat(calc(var(--sc,5)*2),minmax(0,1fr));max-width:none}}
@media(max-width:420px){.g-memory .g-mm-show{gap:6px}.g-memory .g-mm-grid{gap:6px}}
.g-memory .g-mm-show .g-mm-t{min-height:0}
.g-memory .g-mm-t{position:relative;aspect-ratio:1;min-height:44px;border:0;border-radius:12px;padding:0;display:grid;place-items:center;cursor:pointer;
  background:linear-gradient(160deg,#fff,#f1f1f1);box-shadow:inset 0 -4px 0 #d4d4d4,inset 0 0 0 1px #dedede,0 2px 0 #c4c4c4,0 5px 10px rgba(0,0,0,.12);transition:transform .1s}
.g-memory .g-mm-t svg{width:78%;height:auto}
.g-memory button.g-mm-t:hover:not(:disabled){transform:translateY(-2px)}
.g-memory .g-mm-t:disabled{cursor:default}
.g-memory .g-mm-t.sel{transform:translateY(2px);box-shadow:inset 0 0 0 3px #000,0 1px 0 #000}
.g-memory .g-mm-t.ok{box-shadow:inset 0 0 0 4px #1f7a3a,0 2px 0 #1f7a3a}
.g-memory .g-mm-t.miss{box-shadow:inset 0 0 0 3px #1f7a3a;outline:2px dashed #1f7a3a;outline-offset:-8px;opacity:.85}
.g-memory .g-mm-t.bad{box-shadow:inset 0 0 0 4px #c2261d,0 2px 0 #c2261d;opacity:.8}
.g-memory .g-mm-t.dim{opacity:.35}
.g-memory .g-mm-t i{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#000;color:#fff;font:700 11px/20px Inter,sans-serif;font-style:normal}
.g-memory .g-mm-grid{display:grid;grid-template-columns:repeat(var(--gc,5),minmax(0,1fr));gap:8px;max-width:calc(var(--gc,5)*80px);margin:0 auto}
.g-memory .g-mm-dots{display:flex;gap:6px;justify-content:center;margin-top:12px}
.g-memory .g-mm-dots span{width:14px;height:14px;border-radius:50%;background:#d6d6d6}
.g-memory .g-mm-dots span.on{background:#000}
</style>`);
const ART = `<svg viewBox="0 0 400 300"><defs><linearGradient id="mmA" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ececec"/></linearGradient><radialGradient id="mmBg" cx=".5" cy=".2"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e9e9e9"/></radialGradient></defs><rect width="400" height="300" fill="url(#mmBg)"/><ellipse cx="200" cy="262" rx="140" ry="14" fill="#000" opacity=".1"/>
${Array.from({length:9},(_,i)=>{const x=110+(i%3)*64,y=50+Math.floor(i/3)*64;const hit=[0,4,8].includes(i);return `<rect x="${x}" y="${y+5}" width="54" height="54" rx="10" fill="#c9c9c9"/><rect x="${x}" y="${y}" width="54" height="54" rx="10" fill="url(#mmA)" stroke="${hit?'#000':'#e0e0e0'}" stroke-width="${hit?4:2}"/>`}).join('')}
<circle cx="137" cy="77" r="15" fill="#e63946"/><rect x="188" y="62" width="30" height="30" rx="4" fill="#d6d6d6"/><polygon points="265,62 281,92 249,92" fill="#d6d6d6"/>
<polygon points="137,126 153,141 137,156 121,141" fill="#d6d6d6"/><polygon points="201,124 216,133 216,151 201,160 186,151 186,133" fill="#1d4ed8"/><circle cx="265" cy="141" r="15" fill="#d6d6d6"/>
<rect x="122" y="190" width="30" height="30" rx="4" fill="#d6d6d6"/><polygon points="201,188 205,200 217,200 207,208 211,220 201,212 191,220 195,208 185,200 197,200" fill="#d6d6d6"/><polygon points="265,190 281,220 249,220" fill="#2a9d8f"/></svg>`;

function makeRound(cf) {
  const shown = h.shuffle(Array.from({ length: 48 }, (_, i) => i)).slice(0, cf.show);
  const inn = h.shuffle(shown).slice(0, cf.inn);
  const S = new Set(shown);
  /* 헷갈리게: 본 기호와 모양이나 색이 같은 기호를 우선 */
  const cand = h.shuffle(Array.from({ length: 48 }, (_, i) => i).filter(i => !S.has(i))).map(i => {
    let sc = 0; for (const s of shown) { if (shp(s) === shp(i)) sc += 2; if (col(s) === col(i)) sc += 2; }
    return [i, sc + Math.random() * 3];
  }).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, cf.grid - cf.inn);
  const grid = h.shuffle(inn.concat(cand));
  const ans = grid.map((id, i) => S.has(id) ? i : -1).filter(i => i >= 0);
  return { shown, grid, ans };
}
function validPick(a, cf) {
  return a && Array.isArray(a.p) && a.p.length === cf.inn && new Set(a.p).size === cf.inn && a.p.every(i => Number.isInteger(i) && i >= 0 && i < cf.grid);
}

BIS.reg('memory', {
  name: '기억 패턴', cat: 'puzzle', tag: '순간 기억', min: 1, time: '약 6분', noChat: true,
  blurb: '잠깐 본 기호들. 큰 판에 섞여 든 그 기호들을 찾아내라.',
  diffs: ['10개 중 5개 · 12초', '12개 중 6개 · 10초', '14개 중 7개 · 9초'],
  art: ART,
  icon: `<svg viewBox="0 0 64 64"><rect x="6" y="6" width="52" height="52" rx="8" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><circle cx="20" cy="20" r="8" fill="#e63946"/><rect x="36" y="12" width="16" height="16" rx="2" fill="#1d4ed8"/><polygon points="20,36 28,52 12,52" fill="#2a9d8f"/><polygon points="44,34 52,44 44,54 36,44" fill="#ffd400" stroke="#000" stroke-width="3"/></svg>`,
  rules: [
    '라운드가 시작되면 기호 여러 개가 잠깐 나타나요. 모양과 색을 잘 기억하세요. 개수와 시간은 난이도에 따라 달라요.',
    '그다음 큰 판이 나와요. 이 중 정해진 수의 칸만 방금 본 기호예요. 비슷한 모양·색의 함정이 섞여 있어요.',
    '제한 시간 안에 그 칸들을 골라 제출하세요. 맞힌 칸마다 1점, 모두 맞히면 보너스 2점.',
    '5라운드 합계가 가장 높은 사람이 이겨요.'
  ],
  init(order, now, R) {
    const cf = Object.assign({}, h.byDiff(R, CFG));
    return Object.assign({ r: 1, R: ROUNDS, cf, phase: 'show', until: now + cf.showMs, rs: {}, hist: [] }, makeRound(cf));
  },
  timer(st) { return st ? st.until : null; },
  pending(c) { const st = c.st; return st.phase === 'pick' ? c.order.filter(p => c.present.has(p) && !(c.acts[p] && c.acts[p].r === st.r && validPick(c.acts[p], st.cf))) : []; },
  resolve(R, acts, present, now) {
    const st = R.st;
    if (st.phase === 'show') {
      if (now < st.until) return false;
      st.phase = 'pick'; st.until = now + st.cf.pickMs; return true;
    }
    if (st.phase === 'pick') {
      const live = R.order.filter(p => present.has(p));
      const IN = st.cf.inn, sub = p => acts[p] && acts[p].r === st.r && validPick(acts[p], st.cf);
      if (now < st.until && !(live.length && live.every(sub))) return false;
      const A = new Set(st.ans); st.rs = {};
      for (const p of R.order) {
        if (!sub(p)) continue;
        const pk = acts[p].p.slice(), cnt = pk.filter(i => A.has(i)).length;
        const s = cnt + (cnt === IN ? 2 : 0);
        R.score[p] = (R.score[p] || 0) + s;
        st.rs[p] = { p: pk, c: cnt, s };
      }
      st.hist.push({ r: st.r, rs: Object.fromEntries(Object.entries(st.rs).map(([p, x]) => [p, x.s])) });
      st.phase = 'res'; st.until = now + RES_MS; return true;
    }
    if (now < st.until) return false;
    if (st.r >= st.R) { R.phase = 'end'; return true; }
    Object.assign(st, makeRound(st.cf), { r: st.r + 1, phase: 'show', until: now + st.cf.showMs, rs: {} });
    return true;
  },
  view(c) {
    const st = c.st, u = c.ui, cf = st.cf, IN = cf.inn;
    if (u.r !== st.r) { u.r = st.r; u.sel = []; }
    const label = { show: '기억하세요', pick: `${IN}개 찾기`, res: '결과' }[st.phase];
    const total = { show: cf.showMs, pick: cf.pickMs, res: RES_MS }[st.phase];
    let out = `<div class="phase"><h2><i class="ph ${PHI[st.phase]}"></i> ${label} ${dots(st.r, st.R)}</h2>${tm(st.until, total)}</div>`;
    if (st.phase === 'show') {
      out += `<div class="g-mm-board"><div class="g-mm-show" style="--sc:${cf.sc}">${st.shown.map((id, i) => `<span class="g-mm-t pop" style="animation-delay:${i * 60}ms" title="${h.symName(id)}">${h.sym(id, 56)}</span>`).join('')}</div></div>`;
      return out + scoreHTML(c);
    }
    const mine = c.acts[c.me], done = !!(mine && mine.r === st.r && validPick(mine, cf));
    if (st.phase === 'pick') {
      const sel = done ? mine.p : u.sel, can = c.inGame && !done;
      if (!c.inGame) out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
      else if (done) out += `<p class="banner ok pop"><i class="ph-fill ph-check-circle"></i> 제출 완료 · 기다리는 중</p>`;
      out += `<div class="g-mm-board"><div class="g-mm-grid" style="--gc:${cf.gc}">${st.grid.map((id, i) => { const k = sel.indexOf(i); return `<button class="g-mm-t${k >= 0 ? ' sel' : ''}" data-act="memory-pick" data-i="${i}" ${can ? '' : 'disabled'} aria-label="${h.symName(id)}" aria-pressed="${k >= 0}">${h.sym(id, 48)}${k >= 0 ? `<i>${k + 1}</i>` : ''}</button>`; }).join('')}</div>
        <div class="g-mm-dots" aria-label="${sel.length}개 선택">${Array.from({ length: IN }, (_, i) => `<span class="${i < sel.length ? 'on' : ''}"></span>`).join('')}</div></div>`;
      if (can) out += `<div class="row gap" style="justify-content:center"><button class="btn" data-act="memory-clear" ${u.sel.length ? '' : 'disabled'}><i class="ph ph-arrow-counter-clockwise"></i> 다시 고르기</button><button class="btn pri lg" data-act="memory-submit" ${u.sel.length === IN ? '' : 'disabled'}><i class="ph ph-paper-plane-tilt"></i> 제출</button></div>`;
      return out + scoreHTML(c);
    }
    const A = new Set(st.ans), my = st.rs[c.me], pk = my ? my.p : [];
    out += my ? `<p class="banner ${my.c === IN ? 'ok' : my.c ? 'info' : 'bad'} pop"><i class="ph-fill ${my.c === IN ? 'ph-star' : my.c ? 'ph-check-circle' : 'ph-x-circle'}"></i> ${my.c}/${IN} 맞힘 · +${my.s}${my.c === IN ? ' (보너스)' : ''}</p>` : (c.inGame ? `<p class="banner bad pop">미제출</p>` : '');
    out += `<div class="g-mm-board"><div class="g-mm-grid" style="--gc:${cf.gc}">${st.grid.map((id, i) => {
      const cls = A.has(i) ? (pk.includes(i) || !c.inGame ? ' ok pop' : ' miss pop') : pk.includes(i) ? ' bad' : ' dim';
      const mk = A.has(i) ? (pk.includes(i) ? 'ph-check-circle' : 'ph-question') : pk.includes(i) ? 'ph-x-circle' : '';
      return `<span class="g-mm-t${cls}" aria-label="${h.symName(id)}${A.has(i) ? ' 정답' : ''}">${h.sym(id, 48)}${mk ? `<i class="mk ph-fill ${mk}"></i>` : ''}</span>`;
    }).join('')}</div></div>`;
    out += `<div class="g-mm-pl">${c.order.map(p => { const x = st.rs[p]; return `<div class="g-mm-bar"><span class="nm">${av(p, 24)}${h.esc(c.nm(p))}</span><span class="g-mm-pips">${Array.from({ length: IN }, (_, i) => `<i class="${x && i < x.c ? 'on' : ''}"></i>`).join('')}</span><b>${x ? '+' + x.s : '—'}</b></div>`; }).join('')}</div>`;
    return out;
  },
  onRender(c) {
    const st = c.st; if (!st || st.phase !== 'res') return;
    const my = st.rs[c.me]; if (!my || my.c !== st.cf.inn) return;
    const k = 'mm' + st.r; if (c.ui.cf === k) return; c.ui.cf = k;
    if (h.confetti) h.confetti();
  },
  endView(c) { return scoreHTML(c); },
  acts: {
    'memory-pick': (el, c) => {
      const st = c.st, u = c.ui, i = +el.dataset.i, IN = st.cf.inn; if (st.phase !== 'pick' || !c.inGame || !u.sel) return;
      const k = u.sel.indexOf(i);
      if (k >= 0) u.sel.splice(k, 1); else if (u.sel.length < IN) u.sel.push(i); else { h.toast(`${IN}칸까지만 고를 수 있어요.`); return; }
      h.render();
    },
    'memory-clear': (el, c) => { c.ui.sel = []; h.render(); },
    'memory-submit': (el, c) => { const u = c.ui; if (!c.inGame || !u.sel || u.sel.length !== c.st.cf.inn) return; h.act({ r: c.st.r, p: u.sel.slice() }); }
  }
});
function scoreHTML(c) {
  const st = c.st; if (!st || !st.hist.length) return '';
  const IN = st.cf.inn, max = st.R * (IN + 2);
  return `<h3 style="margin:22px 0 8px;font-size:18px"><i class="ph ph-chart-bar-horizontal"></i> 누적 점수</h3><div class="g-mm-pl">${c.order.map(p => {
    const tot = st.hist.reduce((s, x) => s + (x.rs[p] || 0), 0);
    return `<div class="g-mm-bar"><span class="nm">${av(p, 24)}${h.esc(c.nm(p))}</span><span class="tr">${st.hist.map(x => { const v = x.rs[p] || 0; return v ? `<span class="${v > IN ? 'bn' : ''}" style="width:${(v / max * 100).toFixed(1)}%" title="${x.r}R +${v}"></span>` : ''; }).join('')}</span><b>${tot}</b></div>`;
  }).join('')}</div>`;
}
})();
