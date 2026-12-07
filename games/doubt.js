/* 의심과 베팅: 모두의 손패에 어떤 색이 몇 장 있는지 베팅하고, 의심해서 확인한다 */
(function(){
const { h } = BIS;
const COL = ['#e63946', '#ffd400', '#2a9d8f', '#1d4ed8', '#7c3aed', '#3a3a40'];
const CN = ['빨강', '노랑', '초록', '파랑', '보라', '검정'];
const INK = ['#fff', '#1b1b1f', '#fff', '#fff', '#fff', '#fff'];
const ROUNDS = 6, REVEAL_MS = 9000;
/* 난이도: 손패 장수 · 색 수 · 딱 맞을 때 의심한 사람 벌점 */
const CFG = [{ hand: 5, nc: 5, exact: 1 }, { hand: 4, nc: 6, exact: 1 }, { hand: 4, nc: 6, exact: 2 }];
const cfgOf = st => st.cfg || CFG[0];

const tm = (ts, ms) => h.timer ? h.timer(ts, ms) : `${h.until(ts)}초`;
const av = (p, z) => h.avatar ? h.avatar(p, z || 28) : '';
const dots = (r, R) => `<span class="g-db-dots" aria-label="라운드 ${r}/${R}">${Array.from({ length: R }, (_, i) => `<i class="${i + 1 < r ? 'd' : i + 1 === r ? 'c' : ''}"></i>`).join('')}</span>`;
/* 벌점 칩 */
const chip = n => `<span class="g-db-pen">${Array.from({ length: n }, () => '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#e63946" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 2"/><circle cx="8" cy="8" r="3.5" fill="#fff" opacity=".7"/></svg>').join('')}</span>`;
document.head.insertAdjacentHTML('beforeend', `<style>
.g-doubt .g-db-dots{display:inline-flex;gap:5px;align-items:center}
.g-doubt .g-db-dots i{width:10px;height:10px;border-radius:50%;background:#ddd}
.g-doubt .g-db-dots i.d{background:#000}.g-doubt .g-db-dots i.c{background:#fff;box-shadow:0 0 0 2px #000;width:12px;height:12px}
.g-doubt .g-db-pen{display:inline-flex;gap:2px}.g-doubt .g-db-pen svg{width:16px;height:16px}
.g-doubt .g-db-seat .who{display:flex;align-items:center;gap:5px}
.g-doubt .g-db-res{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center;padding:14px;border-radius:16px;margin:12px 0;background:var(--card)}
.g-doubt .g-db-res .vs{display:grid;justify-items:center;gap:4px;font-size:13px;font-weight:700;padding:6px 10px;border-radius:12px}
.g-doubt .g-db-res .vs.lose{background:var(--badbg);color:var(--bad)}
.g-doubt .g-db-res .ph-fill,.g-doubt .g-db-res .ph{font-size:28px}
.g-doubt .g-db-res .cnt{font:700 28px Inter,sans-serif}
.g-doubt .g-db-hist{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:8px}
.g-doubt .g-db-hc{display:flex;align-items:center;gap:8px;padding:10px;border-radius:14px;background:var(--card);font-size:13px}
.g-doubt .g-db-hc b{font-size:14px}
.g-doubt .g-db-felt{background:radial-gradient(circle at 20% 30%,#ffffff0d 0 2px,#0000 3px) 0 0/14px 14px,radial-gradient(ellipse at 50% 35%,#36805f,#1d4a39 75%);border-radius:18px;padding:16px 12px;color:#fff;box-shadow:inset 0 0 0 6px #163a2c,inset 0 0 0 8px #ffffff22}
.g-doubt .g-db-opp{display:flex;flex-wrap:wrap;gap:10px 16px;justify-content:center}
.g-doubt .g-db-seat{display:grid;justify-items:center;gap:4px;padding:6px 8px;border-radius:12px}
.g-doubt .g-db-seat.on{background:#ffffff1f;box-shadow:0 0 0 2px #fff}
.g-doubt .g-db-seat small{font-size:12px;font-weight:700;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-doubt .g-db-fan{display:flex}.g-doubt .g-db-fan>*{margin-left:-14px}.g-doubt .g-db-fan>*:first-child{margin-left:0}
.g-doubt .g-db-bidbox{margin:14px auto;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;background:#00000033;border-radius:14px;padding:10px 14px;width:max-content;max-width:100%}
.g-doubt .g-db-bidbox b{font:700 34px/1 Inter,sans-serif}
.g-doubt .g-db-hand{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:8px}
.g-doubt .g-db-step{display:flex;align-items:center;gap:10px;justify-content:center}
.g-doubt .g-db-step b{min-width:52px;text-align:center;font:700 36px Inter,sans-serif}
.g-doubt .g-db-cols{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:10px}
.g-doubt .g-db-cols .pcard-btn:disabled{opacity:.3}
.g-doubt .g-db-log{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.g-doubt .g-db-log li{display:flex;align-items:center;gap:6px;background:var(--card);border-radius:999px;padding:4px 10px 4px 4px;font-size:13px}
.g-doubt .g-db-dot{width:20px;height:20px;border-radius:50%;display:inline-grid;place-items:center;font-size:11px;font-weight:700}
.g-doubt .g-db-hands{display:grid;gap:10px}
.g-doubt .g-db-hands>div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.g-doubt .g-db-hands span.nm{min-width:80px;font-weight:700;font-size:14px}
.g-doubt .g-db-hit{outline:3px solid #fff;outline-offset:2px;border-radius:8px}
</style>`);
const ART = `<svg viewBox="0 0 400 300"><rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="200" cy="258" rx="150" ry="16" fill="#000" opacity=".1"/>
${[['#e63946',-22,120],['#ffd400',-8,160],['#2a9d8f',6,200],['#1d4ed8',20,240]].map(([c,r,x])=>`<g transform="rotate(${r} ${x} 230)"><rect x="${x-46}" y="80" width="92" height="132" rx="12" fill="#fff" stroke="#d6d6d6" stroke-width="2"/><rect x="${x-38}" y="88" width="76" height="116" rx="8" fill="${c}"/><circle cx="${x}" cy="146" r="22" fill="#fff" opacity=".35"/></g>`).join('')}
<circle cx="318" cy="92" r="40" fill="#000"/><path d="M304 80a14 14 0 1 1 20 12c-5 3-6 6-6 11" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="318" cy="118" r="5" fill="#fff"/></svg>`;
const SHAPE = [0, 1, 2, 3, 4, 5];
const CI = ['빨', '노', '초', '파', '보', '검'];
const pc = (c, w, extra) => h.card ? h.card(Object.assign({ v: CI[c], color: COL[c], label: CN[c], w: w || 64, sym: h.shape(SHAPE[c], '#fff', 'stroke="#0003" stroke-width="1.5"') }, extra || {}))
  : `<span class="pcard" style="display:inline-grid;place-items:center;width:${w || 64}px;height:${Math.round((w || 64) * 1.4)}px;border-radius:8px;background:${COL[c]};color:${INK[c]};font-weight:700">${CN[c]}</span>`;
const back = w => h.card ? h.card({ back: true, w: w || 30 }) : `<span class="pcard" style="display:inline-block;width:${w || 30}px;height:${Math.round((w || 30) * 1.4)}px;border-radius:5px;background:#111;border:2px solid #fff"></span>`;
const dot = c => `<span class="g-db-dot" style="background:${COL[c]};color:${INK[c]}">${CI[c]}</span>`;
const bidTxt = b => `${CN[b.c]} ${b.n}장 이상`;
const higher = (n, c, b) => !b || n > b.n || (n === b.n && c > b.c);
function total(st) { return Object.values(st.hands).reduce((s, x) => s + x.length, 0); }
function deal(st, R, present, first) {
  st.hands = {};
  for (const p of R.order) if (present.has(p)) st.hands[p] = Array.from({ length: cfgOf(st).hand }, () => h.rnd(cfgOf(st).nc));
  st.bid = null; st.bids = []; st.phase = 'bid'; st.revealAt = 0; st.res = null;
  st.cur = first && st.hands[first] ? first : nextP(st, R, present, first, true);
}
/* first 다음(또는 first 포함) 차례인 사람: 손패가 있고 방에 있는 사람 */
function nextP(st, R, present, from, incl) {
  const o = R.order, n = o.length; let i = o.indexOf(from);
  if (i < 0) { i = -1; incl = false; }
  for (let s = incl ? 0 : 1; s <= n; s++) {
    const p = o[((i + s) % n + n) % n];
    if (present.has(p) && st.hands[p]) return p;
  }
  return null;
}

BIS.reg('doubt', {
  name: '의심과 베팅', cat: 'mind', tag: '블러핑', min: 2, time: '약 15분', unit: '벌점', lowWins: true,
  blurb: '모두의 손에 그 색이 몇 장 있을까? 더 높게 부르거나, 의심하거나.',
  diffs: ['5장 · 5색', '4장 · 6색', '4장·6색·딱 맞으면 2점'],
  art: ART,
  icon: `<svg viewBox="0 0 64 64"><rect x="6" y="14" width="20" height="30" rx="4" fill="#e63946" transform="rotate(-12 16 29)"/><rect x="20" y="12" width="20" height="30" rx="4" fill="#ffd400"/><rect x="36" y="14" width="20" height="30" rx="4" fill="#1d4ed8" transform="rotate(12 46 29)"/><circle cx="44" cy="46" r="12" fill="#fff" stroke="#1b1b1f" stroke-width="3"/><path d="M39 41a5 5 0 1 1 7 4c-2 1-2 2-2 4" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="53" r="1.8" fill="#000"/></svg>`,
  rules: [
    '라운드마다 모두 무작위 색 카드를 받아요(하 5색 중 5장, 중·상 6색 중 4장). 내 카드만 볼 수 있어요.',
    '차례대로 "모두의 카드를 합쳐 이 색이 몇 장 이상 있다"고 베팅해요. 앞 사람보다 장수가 많거나, 같은 장수면 색 순서(빨강→노랑→초록→파랑→보라→검정)가 뒤여야 해요.',
    '앞 사람 베팅이 거짓 같으면 "의심!"을 눌러요. 모든 카드를 공개해 그 색을 세요.',
    '실제로 베팅한 장수 이상 있으면 의심한 사람이, 모자라면 베팅한 사람이 벌점 1점을 받아요. 상에서는 실제 장수가 베팅과 딱 같으면 의심한 사람이 벌점 2점이에요. 벌점 받은 사람이 다음 라운드를 시작해요.',
    '6라운드 뒤 벌점이 가장 적은 사람이 이겨요. 채팅으로 허세를 부려도 좋아요.'
  ],
  init(order, now, R) {
    const st = { cfg: h.byDiff(R, CFG), r: 1, R: ROUNDS, hands: {}, bid: null, bids: [], phase: 'bid', revealAt: 0, cur: order[0], res: null, hist: [] };
    deal(st, { order }, new Set(order), order[h.rnd(order.length)]);
    return st;
  },
  timer(st) { return st && st.phase === 'reveal' ? st.revealAt : null; },
  pending(c) { const st = c.st; return st.phase === 'bid' && st.cur ? [st.cur] : []; },
  resolve(R, acts, present, now) {
    const st = R.st;
    if (st.phase === 'reveal') {
      if (now < st.revealAt) return false;
      st.r++;
      if (st.r > st.R) { st.r = st.R; R.phase = 'end'; return true; }
      deal(st, R, present, st.res && st.res.loser);
      return true;
    }
    if (!st.cur || !present.has(st.cur)) {
      const n = nextP(st, R, present, st.cur, false);
      if (!n) return false;
      if (n === st.cur) return false;
      st.cur = n; return true;
    }
    const p = st.cur, a = acts[p];
    if (!a || a.r !== st.r || a.k !== st.bids.length) return false;
    if (a.op === 'bid') {
      const n = a.q | 0, c = a.c | 0;
      if (n < 1 || n > total(st) || c < 0 || c >= cfgOf(st).nc || !higher(n, c, st.bid)) return false;
      st.bid = { p, n, c }; st.bids.push(st.bid);
      st.cur = nextP(st, R, present, p, false) || p;
      return true;
    }
    if (a.op === 'doubt' && st.bid) {
      const b = st.bid;
      const actual = Object.values(st.hands).reduce((s, x) => s + x.filter(v => v === b.c).length, 0);
      const loser = actual >= b.n ? p : b.p, pen = actual === b.n ? cfgOf(st).exact : 1;
      R.score[loser] = (R.score[loser] || 0) + pen;
      st.res = { doubter: p, bidder: b.p, n: b.n, c: b.c, actual, loser, pen };
      st.hist.unshift(Object.assign({ r: st.r }, st.res));
      st.phase = 'reveal'; st.revealAt = now + REVEAL_MS; st.cur = null;
      return true;
    }
    return false;
  },
  view(c) {
    const st = c.st, u = c.ui, my = st.hands[c.me];
    const k = st.bids.length, myTurn = st.phase === 'bid' && st.cur === c.me && c.inGame;
    if (u.key !== st.r + ':' + k) { u.key = st.r + ':' + k; u.n = st.bid ? st.bid.n : 1; u.c = null; }
    const tot = total(st);
    let out = `<div class="phase"><h2>라운드 ${st.r}/${st.R} ${dots(st.r, st.R)}</h2>${st.phase === 'reveal'
      ? tm(st.revealAt, REVEAL_MS)
      : `<span class="pill${myTurn ? ' red' : ''}"><i class="ph ${myTurn ? 'ph-hand-pointing' : 'ph-hourglass-medium'}"></i> ${myTurn ? '내 차례' : `${h.esc(c.nm(st.cur))} 차례`}</span>`}</div>`;
    if (st.phase === 'reveal' && st.res) {
      const x = st.res;
      out += `<div class="g-db-res pop"><span class="vs${x.loser === x.bidder ? ' lose' : ''}">${av(x.bidder, 36)}<span><i class="ph ph-coins"></i> ${h.esc(c.nm(x.bidder))}</span></span>
        <span>${pc(x.c, 40)}</span><span class="cnt">${x.n}+</span><i class="ph ph-arrow-right"></i><span class="cnt">${x.actual}</span><i class="ph-fill ${x.actual >= x.n ? 'ph-check-circle' : 'ph-x-circle'}" style="color:${x.actual >= x.n ? 'var(--ok)' : 'var(--bad)'}"></i>
        <span class="vs${x.loser === x.doubter ? ' lose' : ''}">${av(x.doubter, 36)}<span><i class="ph ph-detective"></i> ${h.esc(c.nm(x.doubter))}</span></span></div>
        <p class="banner ${x.loser === c.me ? 'bad' : 'ok'} pop" style="text-align:center">${chip(x.pen || 1)} ${h.esc(c.nm(x.loser))} 벌점 +${x.pen || 1}${(x.pen || 1) > 1 ? ' (딱 맞음)' : ''}</p>`;
      out += `<div class="g-db-felt"><div class="g-db-hands">${c.order.filter(p => st.hands[p]).map((p, pi) => `<div><span class="nm">${av(p, 22)} ${h.esc(c.nm(p))}</span>${st.hands[p].map((v, vi) => `<span class="flip${v === x.c ? ' g-db-hit' : ''}" style="animation-delay:${(pi * 5 + vi) * 40}ms">${pc(v, 40, { dim: v !== x.c })}</span>`).join('')}</div>`).join('')}</div></div>`;
      out += logHTML(c);
      return out;
    }
    const opp = c.order.filter(p => st.hands[p] && p !== c.me);
    out += `<div class="g-db-felt"><div class="g-db-opp">${opp.map(p => `<div class="g-db-seat${p === st.cur ? ' on' : ''}"><div class="g-db-fan">${st.hands[p].map(() => back(28)).join('')}</div><span class="who">${av(p, 22)}<small>${h.esc(c.nm(p))}</small>${chip((c.R.score || {})[p] || 0)}</span></div>`).join('')}</div>
      <div class="g-db-bidbox">${st.bid ? `${pc(st.bid.c, 44)}<b>${st.bid.n}+</b><span style="font-size:13px">${h.esc(c.nm(st.bid.p))}</span>` : `<span style="font-size:14px">첫 베팅을 기다리는 중</span>`}<span style="font-size:12px;opacity:.8">전체 ${tot}장</span></div>`;
    if (my) out += `<div class="g-db-hand">${my.map(v => pc(v, 62)).join('')}</div>`;
    out += `</div>`;
    if (!c.inGame) out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
    else if (!my) out += `<p class="banner info">다음 라운드부터 참여해요</p>`;
    if (myTurn) {
      const ok = u.c != null && higher(u.n, u.c, st.bid) && u.n <= tot;
      out += `<div class="panel" style="margin-top:14px"><div class="g-db-step"><button class="btn" data-act="doubt-n" data-d="-1" aria-label="장수 줄이기" ${u.n <= 1 ? 'disabled' : ''}>−</button><b>${u.n}</b><button class="btn" data-act="doubt-n" data-d="1" aria-label="장수 늘리기" ${u.n >= tot ? 'disabled' : ''}>+</button><span>장 이상</span></div>
        <div class="g-db-cols">${CN.slice(0, cfgOf(st).nc).map((nm, i) => `<button class="pcard-btn" data-act="doubt-c" data-c="${i}" aria-label="${nm}" ${higher(u.n, i, st.bid) ? '' : 'disabled'}>${pc(i, 52, { sel: u.c === i })}</button>`).join('')}</div>
        <div class="row gap" style="justify-content:center"><button class="btn pri lg" data-act="doubt-bid" ${ok ? '' : 'disabled'}><i class="ph ph-coins"></i> 베팅${u.c != null ? ` · ${CN[u.c]} ${u.n}+` : ''}</button>
        <button class="btn lg" data-act="doubt-doubt" ${st.bid ? '' : 'disabled'}><i class="ph ph-detective"></i> 의심!</button></div></div>`;
    }
    out += logHTML(c);
    return out;
  },
  onRender(c) {
    const st = c.st; if (!st || st.phase !== 'reveal' || !st.res) return;
    const x = st.res; if (x.loser === c.me || (x.doubter !== c.me && x.bidder !== c.me)) return;
    const k = 'db' + st.r; if (c.ui.cf === k) return; c.ui.cf = k;
    if (h.confetti) h.confetti();
  },
  endView(c) { return histHTML(c); },
  acts: {
    'doubt-n': (el, c) => { const tot = total(c.st); c.ui.n = h.clamp((c.ui.n || 1) + (+el.dataset.d), 1, tot); if (c.ui.c != null && !higher(c.ui.n, c.ui.c, c.st.bid)) c.ui.c = null; h.render(); },
    'doubt-c': (el, c) => { c.ui.c = +el.dataset.c; h.render(); },
    'doubt-bid': (el, c) => { const st = c.st, u = c.ui; if (st.cur !== c.me || u.c == null || !higher(u.n, u.c, st.bid)) return; h.act({ r: st.r, k: st.bids.length, op: 'bid', q: u.n, c: u.c }); },
    'doubt-doubt': (el, c) => { const st = c.st; if (st.cur !== c.me || !st.bid) return; h.act({ r: st.r, k: st.bids.length, op: 'doubt' }); }
  }
});
function logHTML(c) {
  const st = c.st;
  const out = st.bids.length ? `<ol class="g-db-log" style="margin-top:14px">${st.bids.map(b => `<li class="pop">${av(b.p, 20)}${dot(b.c)}<b>${b.n}+</b></li>`).join('')}</ol>` : '';
  return out + histHTML(c);
}
function histHTML(c) {
  const st = c.st; if (!st || !st.hist.length) return '';
  return `<h3 style="margin:22px 0 8px;font-size:18px"><i class="ph ph-clock-counter-clockwise"></i> 지난 라운드</h3><div class="g-db-hist">${st.hist.map(x => `<div class="g-db-hc"><b>${x.r}</b>${dot(x.c)}<span>${x.n}+ → ${x.actual}</span>${av(x.loser, 24)}${chip(x.pen || 1)}<span>${h.esc(c.nm(x.loser))}</span></div>`).join('')}</div>`;
}
})();
