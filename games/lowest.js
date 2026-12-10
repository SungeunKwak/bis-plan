/* 하나 빼기: 겹치지 않은 숫자 중 가장 작은 숫자를 낸 사람이 그 숫자만큼 점수 */
(function(){
const { h } = BIS;
const PIP = '<polygon points="20,4 34,20 20,36 6,20" fill="currentColor"/>';
BIS.reg('lowest', {
  name: '하나 빼기', cat: 'solo', tag: '숫자 심리전', min: 3, time: '약 15분',
  blurb: '아무와도 겹치지 않는 가장 작은 숫자를 노려라. 카드는 한 번씩만.',
  diffs: ['카드 1~8 · 8라운드', '카드 1~10 · 8라운드', '1~12 · 겹치면 −1'],
  art: `<svg viewBox="0 0 400 300"><defs><radialGradient id="lwf" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#3a7d5d"/><stop offset="1" stop-color="#173a2b"/></radialGradient><linearGradient id="lwc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ececec"/></linearGradient></defs>
    <rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="200" cy="200" rx="190" ry="88" fill="#5a3515"/><ellipse cx="200" cy="194" rx="178" ry="78" fill="url(#lwf)"/><ellipse cx="200" cy="194" rx="150" ry="58" fill="none" stroke="#fff" stroke-opacity=".15" stroke-dasharray="6 6"/>
    <g transform="translate(200 230)">${[[-34,'#000','4'],[-12,'#000','2'],[12,'#000','6']].map(([a,c,v],i)=>`<g transform="rotate(${a}) translate(-34 -150)"><rect width="68" height="96" rx="9" fill="#000" opacity=".2" transform="translate(3 4)"/><rect width="68" height="96" rx="9" fill="url(#lwc)"/><rect x="5" y="5" width="58" height="86" rx="6" fill="none" stroke="#000" stroke-opacity=".18"/><text x="34" y="60" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="34" fill="${c}">${v}</text><polygon points="11,10 16,16 11,22 6,16" fill="#000"/></g>`).join('')}
    <g transform="rotate(34) translate(-34 -168)"><rect width="68" height="96" rx="9" fill="#000" opacity=".25" transform="translate(3 5)"/><rect width="68" height="96" rx="9" fill="#000"/><rect x="5" y="5" width="58" height="86" rx="6" fill="none" stroke="#ffd400" stroke-width="1.5"/><text x="34" y="62" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="40" fill="#ffd400">1</text></g></g>
    <g transform="translate(318 70)"><path d="M0-22l6 16 17 2-13 11 4 17-14-9-14 9 4-17-13-11 17-2z" fill="#ffd400" stroke="#000" stroke-width="2"/></g>
    <g fill="#fff" opacity=".7"><circle cx="70" cy="64" r="3"/><circle cx="96" cy="40" r="2"/></g></svg>`,
  rules: [
    '모두 1부터 시작하는 숫자 카드를 한 장씩 가지고 시작해요(하 1~8, 중 1~10, 상 1~12). 한 번 낸 카드는 다시 쓸 수 없고, 중·상에서는 끝까지 못 쓰는 카드가 남아요.',
    '매 라운드 동시에 카드 1장을 몰래 냅니다.',
    '다른 사람과 겹치지 않은 숫자 중 가장 작은 숫자를 낸 사람이 그 숫자만큼 점수를 얻어요. 겹치지 않은 숫자가 없으면 아무도 점수를 못 얻어요.',
    '상에서는 다른 사람과 겹친 카드를 낸 사람이 모두 1점씩 잃어요.',
    '8라운드가 끝나면 점수가 가장 높은 사람이 이겨요.'
  ],
  init(order, now, R) {
    const cfg = { max: h.byDiff(R, [8, 10, 12]), pen: h.byDiff(R, [0, 0, 1]) };
    return { r: 1, R: 8, cfg, used: Object.fromEntries(order.map(p => [p, []])), hist: [] };
  },
  pending(c) { const st = c.st; return c.order.filter(p => c.present.has(p) && !(c.acts[p] && c.acts[p].r === st.r)); },
  resolve(R, acts, present) {
    const st = R.st, live = R.order.filter(p => present.has(p)), cfg = st.cfg || { max: 8, pen: 0 };
    if (!live.length) return false;
    const picks = {};
    for (const p of live) {
      const a = acts[p]; if (!a || a.r !== st.r) return false;
      const v = a.v | 0; if (v < 1 || v > cfg.max || st.used[p].includes(v)) return false;
      picks[p] = v;
    }
    const cnt = {}; for (const p in picks) cnt[picks[p]] = (cnt[picks[p]] || 0) + 1;
    let best = null; for (let v = 1; v <= cfg.max; v++) if (cnt[v] === 1) { best = v; break; }
    const w = best ? Object.keys(picks).find(p => picks[p] === best) : null;
    if (w) R.score[w] = (R.score[w] || 0) + best;
    const lost = [];
    if (cfg.pen) for (const p in picks) if (cnt[picks[p]] > 1) { R.score[p] = (R.score[p] || 0) - cfg.pen; lost.push(p); }
    for (const p in picks) st.used[p].push(picks[p]);
    st.hist.unshift({ r: st.r, picks, w, v: best, lost });
    st.r++; if (st.r > st.R) R.phase = 'end';
    return true;
  },
  mon(c) {
    const st = c.st, rows = {}, last = st.hist[0];
    for (const p of c.order) {
      const a = c.acts[p];
      rows[p] = a && a.r === st.r ? { s: 'done', t: '카드 냄', at: a.at } : { s: 'play', t: '고르는 중' };
    }
    return { head: `라운드 ${st.r} / ${st.R}`, rows,
      note: last ? (last.w ? `${last.r}라운드: ${c.nm(last.w)} 님 +${last.v}` : `${last.r}라운드: 승자 없음`) : '겹치지 않는 가장 작은 숫자를 노려요' };
  },
  bot(c, pid) {
    const st = c.st, a = c.acts[pid];
    if (!st || (a && a.r === st.r)) return null;
    const mx = (st.cfg && st.cfg.max) || 8, used = st.used[pid] || [];
    const free = Array.from({ length: mx }, (_, i) => i + 1).filter(v => !used.includes(v));
    if (!free.length) return null;
    const low = free.slice(0, Math.max(1, Math.ceil(free.length / 2)));
    return { r: st.r, v: Math.random() < .65 ? h.pick(low) : h.pick(free) };
  },
  tip(c) {
    const st = c.st, a = c.acts[c.me], last = st.hist[0];
    if (a && a.r === st.r) return '카드를 냈어요. 다른 사람이 다 낼 때까지 기다려요.';
    if (last && last.r === st.r - 1 && last.w === c.me) return `지난 라운드 +${last.v}점! 이번엔 어떤 카드를 낼까요?`;
    return '남과 겹치지 않을 것 같은 작은 숫자 카드를 한 장 내세요.';
  },
  view(c) {
    const st = c.st, mine = c.acts[c.me], done = mine && mine.r === st.r, used = st.used[c.me] || [];
    const mx = (st.cfg && st.cfg.max) || 8, cw = mx > 10 ? 52 : mx > 8 ? 58 : 64;
    const waiting = this.pending(c).length;
    const waitIds = this.pending(c);
    let out = `<div class="phase"><h2><i class="ph-fill ph-cards"></i> 라운드 ${st.r}</h2>${st.cfg && st.cfg.pen ? '<span class="pill"><i class="ph ph-warning"></i> 겹치면 −1</span>' : ''}${h.rdots(st.r, st.R)}<span class="pill">${waiting ? `<i class="ph ph-hourglass-medium"></i> ${waiting}명 고르는 중` : '<i class="ph ph-sparkle"></i> 공개!'}</span></div>
      <div class="lw-seat">${c.order.map(p => `<span class="lw-sp${waitIds.includes(p) ? '' : ' done'}">${h.avatar(p, 40)}<span class="lw-mini">${waitIds.includes(p) ? '' : h.card({ back: true, w: 22 })}</span><small>${h.esc(c.nm(p))}</small></span>`).join('')}</div>`;
    if (c.inGame) {
      out += `<div class="panel lw-table">
        <div class="lw-slot">${done ? `<span class="pop">${h.card({ v: mine.v, w: 96, pip: PIP })}</span>` : `<span class="lw-empty">?</span>`}<small>${done ? '낸 카드 · 다른 사람을 기다리는 중' : '이번 라운드에 낼 카드'}</small></div>
        <div class="hand lw-hand">${Array.from({ length: mx }, (_, i) => i + 1).map(v => `<button class="pcard-btn" data-act="lw-pick" data-v="${v}" ${used.includes(v) || done ? 'disabled' : ''} aria-label="${v}번 카드">${h.card({ v, w: cw, pip: PIP, dim: used.includes(v), sel: done && mine.v === v })}</button>`).join('')}</div>
      </div>`;
    } else out += `<p class="banner info">관전 중이에요.</p>`;
    out += histTable(c);
    return out;
  },
  endView(c) { return histTable(c); },
  acts: { 'lw-pick': (el, c) => { if (!c.inGame) return; h.act({ r: c.st.r, v: +el.dataset.v }); } }
});
function histTable(c) {
  const st = c.st; if (!st || !st.hist.length) return '';
  return `<h3 class="lw-h">지난 라운드</h3><div class="lw-hist">${st.hist.map(x => `<div class="lw-row"><span class="pill">${x.r}R</span>
    <div class="lw-cards">${Object.entries(x.picks).sort((a, b) => a[1] - b[1]).map(([p, v]) => `<span class="lw-pc${p === x.w ? ' win' : ''}${(x.lost || []).includes(p) ? ' lost' : ''}">${p === x.w ? '<i class="ph-fill ph-crown lw-cr"></i>' : ''}${h.card({ v, w: 40, pip: PIP })}<small>${h.avatar(p, 18)} ${h.esc(c.nm(p))}</small></span>`).join('')}</div>
    <b class="lw-w">${x.lost && x.lost.length ? `<span class="lw-lost"><i class="ph ph-minus-circle"></i> ${x.lost.length}명 −1</span>` : ''}${x.w ? `<i class="ph-fill ph-trophy"></i> ${h.esc(c.nm(x.w))} +${x.v}` : '<i class="ph ph-x-circle"></i> 승자 없음'}</b></div>`).join('')}</div>`;
}
document.head.insertAdjacentHTML('beforeend', `<style>
.g-lowest .lw-table{display:grid;justify-items:center;gap:24px;padding-block:32px}
.g-lowest .lw-slot{display:grid;justify-items:center;gap:10px;min-height:170px}
.g-lowest .lw-slot small{font-size:14px;color:var(--mut)}
.g-lowest .lw-empty{width:96px;height:134px;border-radius:12px;border:2px dashed #afafaf;display:grid;place-items:center;font:700 36px Inter,sans-serif;color:#afafaf}
.g-lowest .lw-hand{justify-content:center}
.g-lowest .lw-h{font-size:20px;margin:28px 0 8px}
.g-lowest .lw-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:14px 0;border-bottom:1px solid var(--line)}
.g-lowest .lw-cards{display:flex;flex-wrap:wrap;gap:10px;flex:1}
.g-lowest .lw-pc{display:grid;justify-items:center;gap:4px;font-size:12px;color:var(--mut)}
.g-lowest .lw-pc.win .pcard{box-shadow:0 0 0 3px #000,var(--sh1)}
.g-lowest .lw-pc.win small{color:#000;font-weight:700}
.g-lowest .lw-w{white-space:nowrap;display:inline-flex;gap:6px;align-items:center}
.g-lowest .lw-w .ph-trophy{color:#e0a800}
.g-lowest .lw-pc.lost .pcard{opacity:.45}.g-lowest .lw-lost{color:var(--mut);font-weight:500;margin-right:8px;display:inline-flex;gap:4px;align-items:center}
.g-lowest .lw-pc{position:relative}.g-lowest .lw-pc small{display:flex;gap:4px;align-items:center}
.g-lowest .lw-cr{position:absolute;top:-14px;color:#e0a800;font-size:16px}
.g-lowest .phase h2{display:flex;gap:8px;align-items:center}
.g-lowest .lw-seat{display:flex;flex-wrap:wrap;gap:14px;margin:0 0 16px}
.g-lowest .lw-sp{position:relative;display:grid;justify-items:center;gap:4px;font-size:12px;color:var(--mut);opacity:.55;transition:opacity .2s}
.g-lowest .lw-sp.done{opacity:1;color:#000}
.g-lowest .lw-mini{position:absolute;right:-8px;top:14px;transform:rotate(12deg)}
.g-lowest .lw-table{background:radial-gradient(ellipse at 50% 30%,#2f6b4f,#173a2b 70%);box-shadow:inset 0 0 0 8px #7a4b20,inset 0 0 0 10px #5a3515}
.g-lowest .lw-slot small{color:#e2e2e2}
.g-lowest .lw-empty{border-color:rgba(255,255,255,.5);color:rgba(255,255,255,.6)}
</style>`);
})();
