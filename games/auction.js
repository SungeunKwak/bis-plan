/* 시간 경매: 버튼을 가장 오래 누르고 버틴 사람이 토큰 */
(function(){
const { h, S } = BIS;
const COUNT = 5000;
const BANKS = [300, 180, 120], ROUNDSD = [9, 11, 13];
let hold = { r: 0, ph: 'idle', t0: 0, b: 0, raf: 0 };

BIS.reg('auction', {
  name: '시간 경매', cat: 'solo', tag: '눈치 싸움', min: 2, time: '약 20분', unit: '토큰',
  blurb: '정해진 시간 은행으로 버튼 누르기 경매. 가장 오래 버틴 사람이 토큰을 가져가요.',
  diffs: ['5분 · 9라운드', '3분 · 11라운드', '2분 · 13라운드'],
  art: `<svg viewBox="0 0 400 300"><defs><linearGradient id="auw" x1="0" x2="1"><stop offset="0" stop-color="#c58a4a"/><stop offset="1" stop-color="#7a4b20"/></linearGradient><linearGradient id="aug" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#dfe9f0" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient><linearGradient id="aus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#d99a00"/></linearGradient><radialGradient id="aub" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#4a4a4a"/><stop offset="1" stop-color="#000"/></radialGradient></defs>
    <rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="140" cy="262" rx="86" ry="12" fill="#000" opacity=".12"/><ellipse cx="292" cy="256" rx="76" ry="12" fill="#000" opacity=".14"/>
    <rect x="78" y="34" width="124" height="18" rx="9" fill="url(#auw)"/><rect x="78" y="240" width="124" height="18" rx="9" fill="url(#auw)"/><rect x="86" y="52" width="8" height="188" fill="url(#auw)"/><rect x="186" y="52" width="8" height="188" fill="url(#auw)"/>
    <path d="M100 54h80c0 50-30 64-30 92s30 42 30 92h-80c0-50 30-64 30-92s-30-42-30-92z" fill="url(#aug)" stroke="#9aa9b4" stroke-width="2"/>
    <path d="M110 70h60c-5 24-22 34-30 44-8-10-25-20-30-44z" fill="url(#aus)"/><path d="M140 146v66" stroke="#e0a800" stroke-width="3" stroke-dasharray="3 6"/><path d="M106 232c8-22 22-30 34-30s26 8 34 30z" fill="url(#aus)"/><path d="M108 62c2 20 10 32 20 42" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
    <rect x="236" y="206" width="112" height="44" rx="22" fill="#282828"/><circle cx="292" cy="190" r="58" fill="#1b1b1b"/><circle cx="292" cy="182" r="48" fill="url(#aub)"/><ellipse cx="276" cy="164" rx="20" ry="10" fill="#fff" opacity=".18"/><circle cx="292" cy="182" r="12" fill="#fff"/>
    <g fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"><path d="M292 112v-16M248 128l-10-10M336 128l10-10"/></g>
    <g transform="translate(330 70)"><circle r="24" fill="#fff" stroke="#000" stroke-width="3"/><path d="M0-14v14l9 6" stroke="#000" stroke-width="3" fill="none" stroke-linecap="round"/></g></svg>`,
  rules: [
    '모두 같은 시간 은행을 가지고 시작해요(하 5분·9라운드, 중 3분·11라운드, 상 2분·13라운드). 쓴 시간은 돌아오지 않아요.',
    '라운드마다 큰 버튼을 길게 누르세요(휴대폰은 손가락, PC는 마우스나 스페이스바). 5초 카운트다운이 끝나면 그때부터 내 시간이 줄어들어요.',
    '손을 떼는 순간까지 버틴 시간이 입찰돼요. 카운트다운 중에 떼면 이번 라운드는 포기(0초)예요.',
    '가장 오래 버틴 사람이 토큰 1개를 가져가요. 1등이 동점이면 아무도 못 가져가요. 다른 사람의 입찰 시간은 게임이 끝날 때까지 비밀이에요.',
    `마지막 라운드가 끝나면 토큰이 가장 많은 사람이 이기고, 토큰이 같으면 남은 시간이 많은 사람이 앞서요.`
  ],
  init(order, now, R) {
    const bank = h.byDiff(R, BANKS), rounds = h.byDiff(R, ROUNDSD);
    return { r: 1, R: rounds, cfg: { bank }, bank: Object.fromEntries(order.map(p => [p, bank])), hist: [], bids: [] };
  },
  tiebreak(R, p) { return (R.st && R.st.bank[p]) || 0; },
  pending(c) { const st = c.st; return c.order.filter(p => c.present.has(p) && st.bank[p] > 0.05 && !(c.acts[p] && c.acts[p].r === st.r)); },
  resolve(R, acts, present) {
    const st = R.st, live = R.order.filter(p => present.has(p));
    if (!live.length) return false;
    const b = {};
    for (const p of live) {
      if (st.bank[p] <= 0.05) { b[p] = 0; continue; }
      const a = acts[p]; if (!a || a.r !== st.r) return false;
      b[p] = Math.max(0, Math.min(st.bank[p], Math.round((+a.b || 0) * 10) / 10));
    }
    const mx = Math.max(...Object.values(b));
    const top = Object.keys(b).filter(p => b[p] === mx);
    const w = mx > 0 && top.length === 1 ? top[0] : null;
    if (w) R.score[w] = (R.score[w] || 0) + 1;
    for (const p in b) st.bank[p] = Math.round((st.bank[p] - b[p]) * 10) / 10;
    st.hist.unshift({ r: st.r, w, tie: mx > 0 && top.length > 1, all0: mx === 0 });
    st.bids.push({ r: st.r, b });
    st.r++; if (st.r > st.R) R.phase = 'end';
    return true;
  },
  mon(c) {
    const st = c.st, rows = {}, last = st.hist[0], sc = c.R.score || {};
    for (const p of c.order) {
      const a = c.acts[p], tk = `토큰 ${sc[p] || 0}`;
      rows[p] = (st.bank[p] || 0) <= 0.05 ? { s: 'out', t: `시간 소진 · ${tk}` }
        : a && a.r === st.r ? { s: 'done', t: `입찰 완료 · ${tk}`, at: a.at } : { s: 'play', t: `입찰 중 · ${tk}` };
    }
    return { head: `라운드 ${st.r} / ${st.R}`, rows,
      note: !last ? '가장 오래 버틴 사람이 토큰을 가져가요' : `${last.r}라운드: ${last.w ? `${c.nm(last.w)} 님 토큰 획득` : last.tie ? '동점이라 아무도 못 가져감' : '모두 포기'}` };
  },
  bot(c, pid) {
    const st = c.st, a = c.acts[pid], bank = (st && st.bank[pid]) || 0;
    if (!st || bank <= 0.05 || (a && a.r === st.r)) return null;
    const left = Math.max(1, st.R - st.r + 1), avg = bank / left;
    let b = Math.random() < .12 ? 0 : avg * (.3 + Math.random() * 1.5);
    b = Math.round(Math.min(bank, b) * 10) / 10;
    /* 사람처럼: 5초 카운트다운 + 버틴 시간(최대 15초까지만 실제로 기다림) */
    return { r: st.r, b, _d: (b > 0 ? COUNT : 1500 + h.rnd(2500)) + Math.min(b, 15) * 1000 };
  },
  tip(c) {
    const st = c.st, a = c.acts[c.me], last = st.hist[0];
    if ((st.bank[c.me] || 0) <= 0.05) return '시간을 모두 썼어요. 남은 라운드를 지켜보세요.';
    if (a && a.r === st.r) return '입찰했어요. 다른 사람이 손을 뗄 때까지 기다려요.';
    if (last && last.r === st.r - 1 && last.w === c.me) return '토큰 획득! 남은 시간을 아껴 가며 다음 입찰을 하세요.';
    return '큰 버튼을 길게 누르고, 5초 뒤부터 버틴 만큼 입찰돼요.';
  },
  view(c) {
    const st = c.st;
    if (hold.r !== st.r && hold.ph !== 'count' && hold.ph !== 'run') hold = { r: st.r, ph: 'idle', t0: 0, b: 0, raf: 0 };
    const mine = c.acts[c.me], sent = (mine && mine.r === st.r) || hold.ph === 'sent';
    const bank = st.bank[c.me] || 0;
    const waiting = this.pending(c).length;
    let out = `<div class="phase"><h2><i class="ph-fill ph-hourglass-medium"></i> 라운드 ${st.r}</h2>${h.rdots(st.r, st.R)}<span class="pill">${waiting ? `<i class="ph ph-hand-grabbing"></i> ${waiting}명 입찰 중` : '<i class="ph ph-sparkle"></i> 집계 중'}</span></div>
      <div class="au-tok">${c.order.map(p => `<span class="au-p">${h.avatar(p, 40)}<small>${h.esc(c.nm(p))}</small><span class="au-coins">${Array.from({ length: (c.R.score || {})[p] || 0 }, () => '<i></i>').join('') || '<em>-</em>'}</span></span>`).join('')}</div>`;
    if (c.inGame) {
      const label = bank <= 0.05 ? '시간을 모두 썼어요' : sent ? `입찰 완료: ${fmt(mine && mine.r === st.r ? mine.b : hold.b)}초` : '길게 누르기';
      out += `<div class="panel au">
        <div class="aubank"><span>내 남은 시간</span><b id="au-bank">${fmt(bank)}초</b></div>
        <button class="aubtn${sent || bank <= 0.05 ? ' done' : ''}" id="au-hold" ${sent || bank <= 0.05 ? 'disabled' : ''} aria-label="길게 눌러 입찰">
          <span class="auring"></span><span id="au-txt">${label}</span><small id="au-sub">${sent ? '다른 사람을 기다리는 중' : '손을 떼면 그만큼 입찰돼요'}</small></button>
      </div>`;
    } else out += `<p class="banner info">관전 중이에요.</p>`;
    if (st.hist.length) out += `<h3 class="auh">라운드 결과</h3><ul class="auhist">${st.hist.map(x => `<li><span>${x.r}R</span>${x.w ? `${h.avatar(x.w, 24)} <b>${h.esc(c.nm(x.w))}</b> <i class="ph-fill ph-coin"></i> 토큰 획득` : x.tie ? '<i class="ph ph-equals"></i> 동점이라 아무도 못 가져감' : '<i class="ph ph-hand-palm"></i> 모두 포기'}</li>`).join('')}</ul>`;
    return out;
  },
  endView(c) {
    const st = c.st; if (!st || !st.bids.length) return '';
    const ids = c.R.order;
    return `<h3 class="auh">입찰 기록 공개 (초)</h3><div class="scroll"><table class="tbl"><thead><tr><th>이름</th>${st.bids.map(x => `<th class="num">${x.r}R</th>`).join('')}<th class="num">남은 시간</th></tr></thead><tbody>
      ${ids.map(p => `<tr><td>${h.esc(c.nm(p))}</td>${st.bids.map(x => `<td class="num">${x.b[p] == null ? '-' : fmt(x.b[p])}</td>`).join('')}<td class="num">${fmt(st.bank[p] || 0)}</td></tr>`).join('')}
    </tbody></table></div>`;
  }
});
const fmt = v => (Math.round((+v || 0) * 10) / 10).toFixed(1);

function canHold() {
  const c = BIS.ctx();
  if (!c || c.R.game !== 'auction' || c.R.phase !== 'play' || !c.inGame) return null;
  const st = c.st, mine = c.acts[c.me];
  if ((mine && mine.r === st.r) || (st.bank[c.me] || 0) <= 0.05) return null;
  if (hold.r === st.r && hold.ph !== 'idle') return null;
  return c;
}
function start(e) {
  const c = canHold(); if (!c) return;
  if (e) e.preventDefault();
  hold = { r: c.st.r, ph: 'count', t0: Date.now(), b: 0, raf: 0, bank: c.st.bank[c.me] };
  const b = document.getElementById('au-hold'); if (b) b.classList.add('on');
  loop();
}
function release() {
  if (hold.ph === 'count') send(0);
  else if (hold.ph === 'run') send(Math.min(hold.bank, (Date.now() - hold.t0 - COUNT) / 1000));
}
function send(b) {
  cancelAnimationFrame(hold.raf);
  hold.ph = 'sent'; hold.b = Math.round(b * 10) / 10;
  h.act({ r: hold.r, b: hold.b });
  h.toast(b > 0 ? `${fmt(hold.b)}초 입찰했어요.` : '이번 라운드는 포기했어요.');
  const btn = document.getElementById('au-hold'); if (btn) { btn.classList.remove('on'); btn.disabled = true; btn.classList.add('done'); }
  const t = document.getElementById('au-txt'); if (t) t.textContent = b > 0 ? `입찰 완료: ${fmt(hold.b)}초` : '포기';
  const s = document.getElementById('au-sub'); if (s) s.textContent = '다른 사람을 기다리는 중';
}
function loop() {
  if (hold.ph !== 'count' && hold.ph !== 'run') return;
  const el = Date.now() - hold.t0;
  const t = document.getElementById('au-txt'), s = document.getElementById('au-sub'), bk = document.getElementById('au-bank');
  const btn = document.getElementById('au-hold'); if (btn && !btn.classList.contains('on')) btn.classList.add('on');
  if (el < COUNT) {
    if (t) t.textContent = `${Math.ceil((COUNT - el) / 1000)}`;
    if (s) s.textContent = '지금 떼면 포기예요';
  } else {
    hold.ph = 'run';
    const used = (el - COUNT) / 1000;
    if (used >= hold.bank) { send(hold.bank); return; }
    if (t) t.textContent = `${fmt(used)}초`;
    if (s) s.textContent = '손을 떼면 입찰';
    if (bk) bk.textContent = `${fmt(hold.bank - used)}초`;
    if (btn) btn.classList.add('run');
  }
  hold.raf = requestAnimationFrame(loop);
}
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#au-hold')) start(e); });
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
window.addEventListener('blur', release);
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat) return;
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (canHold()) start(e);
});
document.addEventListener('keyup', e => { if (e.code === 'Space') release(); });
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#au-hold')) e.preventDefault(); });

document.head.insertAdjacentHTML('beforeend', `<style>
.g-auction .au{display:grid;justify-items:center;gap:18px;padding-block:28px}
.g-auction .aubank{display:flex;gap:10px;align-items:baseline}
.g-auction .aubank b{font:700 30px Inter,sans-serif;font-variant-numeric:tabular-nums}
.g-auction .aubtn{position:relative;width:min(240px,70vw);aspect-ratio:1;border-radius:50%;border:0;background:#000;color:#fff;font:inherit;cursor:pointer;display:grid;place-content:center;gap:6px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;box-shadow:0 10px 0 #4b4b4b,0 18px 30px rgba(0,0,0,.2);transition:transform .08s,box-shadow .08s}
.g-auction .aubtn #au-txt{font:700 clamp(30px,6vw,40px) Inter,sans-serif;font-variant-numeric:tabular-nums}
.g-auction .aubtn small{font-size:14px;opacity:.9}
.g-auction .aubtn.on{transform:translateY(8px);box-shadow:0 2px 0 #4b4b4b,0 6px 12px rgba(0,0,0,.2)}
.g-auction .aubtn.run{background:#fff;color:#000;box-shadow:0 0 0 4px #000}
.g-auction .aubtn .auring{position:absolute;inset:-10px;border-radius:50%;border:2px dashed #afafaf}
.g-auction .aubtn.run .auring{border-color:#000;animation:auspin 4s linear infinite}
@keyframes auspin{to{transform:rotate(360deg)}}
.g-auction .aubtn.done{background:#e2e2e2;color:#000;box-shadow:none;cursor:default}
.g-auction .au{background:radial-gradient(circle at 50% 60%,#fff 0 38%,var(--card) 39%)}
.g-auction .auh{font-size:20px;margin:22px 0 8px}
.g-auction .auhist{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.g-auction .auhist li{display:flex;gap:10px;padding:8px 12px;border-radius:10px;background:var(--card)}
.g-auction .phase h2{display:flex;gap:8px;align-items:center}
.g-auction .au-tok{display:flex;flex-wrap:wrap;gap:16px;margin-bottom:16px}
.g-auction .au-p{display:grid;justify-items:center;gap:4px;font-size:12px}
.g-auction .au-coins{display:flex;gap:2px;min-height:12px}.g-auction .au-coins i{width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffe27a,#d99a00);box-shadow:0 0 0 1px #9a6c00}.g-auction .au-coins em{font-style:normal;color:#afafaf}
.g-auction .auhist li{align-items:center}.g-auction .auhist .ph-coin{color:#d99a00}
.g-auction .auhist span{font-weight:700;color:var(--mut);width:2.6em}
</style>`);
})();
