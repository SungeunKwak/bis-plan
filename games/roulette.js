/* 러시안 룰렛: 8칸 실린더에 숨은 2발. 엿보고, 돌리고, 당긴다 */
(function(){
const { h } = BIS;
const N = 8, PULLS = 3, SPIN = 1;
/* 난이도: 탄 수 · 시작 크레딧 · 엿보기 비용 */
const CFG = [{ bul: 2, start: 6, peek: 2 }, { bul: 3, start: 5, peek: 2 }, { bul: 3, start: 4, peek: 3 }];
const cfgOf = st => (st && st.cfg) || CFG[0];
const L = 'ABCDEFGH';

document.head.insertAdjacentHTML('beforeend', `<style>
.g-roulette .g-rl-wrap{display:grid;grid-template-columns:minmax(0,280px) minmax(0,1fr);gap:20px;align-items:center}
@media(max-width:600px){.g-roulette .g-rl-wrap{grid-template-columns:minmax(0,1fr)}.g-roulette .g-rl-cyl{max-width:260px;width:100%;margin:0 auto}}
.g-roulette .g-rl-cyl{position:relative;background:radial-gradient(circle at 50% 45%,#fafafa,#e6e6e6);border-radius:20px;padding:10px}
.g-roulette .g-rl-cyl svg{width:100%;height:auto;display:block}
.g-roulette .g-rl-side{display:grid;gap:10px}
.g-roulette .g-rl-log{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.g-roulette .g-rl-log li{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:999px;background:var(--card);font-size:13px}
.g-roulette .g-rl-log li.bang{background:var(--badbg);color:var(--bad);font-weight:700}
.g-roulette .g-rl-log svg{width:20px;height:20px}
.g-roulette .g-rl-cr{display:inline-flex;gap:4px;vertical-align:middle}
.g-roulette .g-rl-cr svg{width:18px;height:18px}
.g-roulette .g-rl-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.g-roulette .g-rl-acts .pull{grid-column:1/-1}
.g-roulette .g-rl-ps{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:8px;margin-top:16px}
.g-roulette .g-rl-pc{display:grid;gap:6px;padding:10px;border-radius:14px;background:var(--card)}
.g-roulette .g-rl-pc.on{background:#fff;box-shadow:0 0 0 2px #000,var(--sh1)}
.g-roulette .g-rl-pc .who{display:flex;align-items:center;gap:6px;font-weight:700;font-size:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.g-roulette .g-rl-pc .sh{display:flex;gap:3px}.g-roulette .g-rl-pc .sh svg{width:10px;height:20px}
.g-roulette .g-rl-pc .pen{display:flex;gap:2px;min-height:18px}.g-roulette .g-rl-pc .pen .ph-fill{color:#e63946;font-size:18px}
.g-roulette .g-rl-pc .cr svg{width:14px;height:14px}
@keyframes g-rl-kick{0%{transform:none}20%{transform:translate(-6px,3px) rotate(-4deg)}50%{transform:translate(4px,-2px) rotate(3deg)}100%{transform:none}}
.g-roulette .g-rl-cyl.kick{animation:g-rl-kick .45s ease-out}
.g-roulette .btn .ph,.g-roulette .btn .ph-fill{font-size:20px;vertical-align:-4px}
.g-roulette .g-rl-res{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}
.g-roulette .g-rl-res svg{width:62%;height:auto}
</style>`);
const ART = `<svg viewBox="0 0 400 300"><defs><radialGradient id="rlA" cx=".4" cy=".35"><stop offset="0" stop-color="#9a9a9a"/><stop offset=".6" stop-color="#4a4a4a"/><stop offset="1" stop-color="#1e1e1e"/></radialGradient></defs><rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="200" cy="262" rx="120" ry="15" fill="#000" opacity=".12"/>
<circle cx="200" cy="146" r="104" fill="url(#rlA)"/><circle cx="200" cy="146" r="104" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>
${Array.from({length:8},(_,i)=>{const a=(i*45-90)*Math.PI/180,x=200+64*Math.cos(a),y=146+64*Math.sin(a),fx=200+102*Math.cos(a+Math.PI/8),fy=146+102*Math.sin(a+Math.PI/8);return `<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="13" fill="#f3f3f3"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="23" fill="#0b0b0b" stroke="#777" stroke-width="3"/>${i===0||i===3?`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#c89b3c"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#8a6420"/>`:''}`}).join('')}
<circle cx="200" cy="146" r="18" fill="#2a2a2a" stroke="#888" stroke-width="3"/><polygon points="200,18 188,0 212,0" fill="#e63946"/></svg>`;

function reload(st) {
  st.bullets = h.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, cfgOf(st).bul);
  st.ptr = h.rnd(N);
}
function nextP(st, R, present, from) {
  const o = R.order, n = o.length, i = o.indexOf(from);
  for (let s = 1; s <= n; s++) {
    const p = o[(i + s + n) % n];
    if (present.has(p) && (st.pulls[p] || 0) < PULLS) return p;
  }
  return null;
}
function cylSVG(st, mePeek) {
  const rot = -st.ptr * 360 / N;
  let s = `<svg viewBox="0 0 240 240" role="img" aria-label="실린더, 지금 칸 ${L[st.ptr]}"><defs>
    <radialGradient id="rlS" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#b8b8b8"/><stop offset=".55" stop-color="#5a5a5a"/><stop offset="1" stop-color="#202020"/></radialGradient>
    <radialGradient id="rlH" cx=".5" cy=".4"><stop offset="0" stop-color="#2a2a2a"/><stop offset="1" stop-color="#000"/></radialGradient></defs>
    <ellipse cx="120" cy="226" rx="86" ry="8" fill="#000" opacity=".12"/>
    <g transform="rotate(${rot} 120 122)">
    <circle cx="120" cy="122" r="100" fill="url(#rlS)"/>
    <circle cx="120" cy="122" r="100" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>`;
  for (let i = 0; i < N; i++) {
    const a = (i * 360 / N - 90) * Math.PI / 180, x = 120 + 62 * Math.cos(a), y = 122 + 62 * Math.sin(a);
    const fa = a + Math.PI / N, fx = 120 + 99 * Math.cos(fa), fy = 122 + 99 * Math.sin(fa);
    const tx = 120 + 88 * Math.cos(a), ty = 122 + 88 * Math.sin(a);
    s += `<ellipse cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" rx="11" ry="15" transform="rotate(${(i * 360 / N + 180 / N).toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)})" fill="#ececec"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="22" fill="#888"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="url(#rlH)"/>
      <text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" transform="rotate(${-rot} ${tx.toFixed(1)} ${ty.toFixed(1)})" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="12" fill="#fff" opacity="${i === st.ptr ? 1 : .6}">${L[i]}</text>`;
  }
  s += `<circle cx="120" cy="122" r="20" fill="#3a3a3a" stroke="#999" stroke-width="3"/><circle cx="120" cy="122" r="7" fill="#111"/></g>`;
  /* 발사 위치(맨 위) 표시 */
  s += `<circle cx="120" cy="60" r="26" fill="none" stroke="#e63946" stroke-width="4"/><polygon points="120,30 110,14 130,14" fill="#e63946"/>`;
  if (mePeek) s += `<circle cx="120" cy="60" r="31" fill="none" stroke="${mePeek.loaded ? '#e63946' : '#2a9d8f'}" stroke-width="4" stroke-dasharray="6 5"/>
    ${mePeek.loaded ? `<circle cx="120" cy="60" r="13" fill="#c89b3c"/><circle cx="120" cy="60" r="5" fill="#8a6420"/>` : `<path d="M110 60l7 7 13-14" fill="none" stroke="#2a9d8f" stroke-width="5" stroke-linecap="round"/>`}`;
  return s + `</svg>`;
}
const BANG = `<svg viewBox="0 0 100 100"><polygon points="50,2 60,34 94,22 70,48 98,66 62,66 66,98 46,72 20,96 28,64 2,58 32,44 12,14 42,30" fill="#e63946" stroke="#fff" stroke-width="3"/><circle cx="50" cy="54" r="14" fill="#ffd400"/></svg>`;
const ICO = {
  pull: `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#000"/><circle cx="10" cy="10" r="3.5" fill="#fff"/></svg>`,
  bang: `<svg viewBox="0 0 20 20"><polygon points="10,1 12,7 19,5 14,10 19,15 12,13 10,19 8,13 1,15 6,10 1,5 8,7" fill="#e63946"/></svg>`,
  peek: `<svg viewBox="0 0 20 20"><path d="M1 10q9-9 18 0q-9 9-18 0z" fill="#fff" stroke="#000" stroke-width="1.6"/><circle cx="10" cy="10" r="3" fill="#000"/></svg>`,
  spin: `<svg viewBox="0 0 20 20"><path d="M16 6a7 7 0 1 0 1 6" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round"/><polygon points="17,1 18,8 11,6" fill="#000"/></svg>`
};
const av = (p, z) => h.avatar ? h.avatar(p, z || 28) : '';
/* 탄피(당긴 횟수) 아이콘 */
const shell = used => `<svg viewBox="0 0 12 24" aria-hidden="true"><rect x="2" y="8" width="8" height="15" rx="1.5" fill="${used ? '#d6d6d6' : '#c89b3c'}" stroke="${used ? '#bbb' : '#8a6420'}" stroke-width="1"/><path d="M2 9q4-9 8 0z" fill="${used ? '#e5e5e5' : '#b07a3a'}"/><rect x="2" y="20" width="8" height="3" fill="${used ? '#ccc' : '#8a6420'}"/></svg>`;
const coin = on => `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.5" fill="${on ? '#c89b3c' : '#e5e5e5'}" stroke="${on ? '#8a6420' : '#cfcfcf'}" stroke-width="2"/>${on ? '<circle cx="10" cy="10" r="4" fill="none" stroke="#8a6420" stroke-width="1.5"/>' : ''}</svg>`;
const creds = (n, max) => `<span class="g-rl-cr" aria-label="크레딧 ${n}">${Array.from({ length: max }, (_, i) => coin(i < n)).join('')}</span>`;

BIS.reg('roulette', {
  name: '러시안 룰렛', cat: 'mind', tag: '운 · 눈치', min: 2, time: '약 10분', unit: '벌점', lowWins: true,
  blurb: '8칸 실린더에 숨은 탄. 크레딧으로 엿보거나 돌리고, 방아쇠를 당겨라.',
  diffs: ['2발 · 크레딧 6', '3발 · 크레딧 5', '3발 · 크레딧4 · 엿보기3'],
  art: ART,
  icon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#3a3a40"/><g fill="#f2f2f4"><circle cx="32" cy="15" r="6"/><circle cx="44" cy="20" r="6"/><circle cx="49" cy="32" r="6"/><circle cx="44" cy="44" r="6"/><circle cx="32" cy="49" r="6"/><circle cx="20" cy="44" r="6"/><circle cx="15" cy="32" r="6"/><circle cx="20" cy="20" r="6"/></g><circle cx="32" cy="15" r="6" fill="#c89b3c"/><circle cx="32" cy="32" r="5" fill="#111"/></svg>`,
  rules: [
    'A~H 8칸짜리 실린더에 탄이 숨어 있어요(하 2발, 중·상 3발). 빨갛게 표시된 칸이 지금 칸이에요.',
    '차례가 되면 먼저 크레딧을 써서 "엿보기"(하·중 2크레딧, 상 3크레딧, 지금 칸에 탄이 있는지 나만 확인)나 "돌리기"(1크레딧, 지금 칸을 무작위로 바꿈)를 할 수 있어요. 각각 차례마다 한 번씩.',
    '마지막엔 꼭 "당기기"를 해야 해요. 탄이 있으면 벌점 1점, 실린더는 새로 장전돼요. 없으면 다음 칸으로 넘어가요.',
    '시작 크레딧은 하 6개, 중 5개, 상 4개예요. 각자 3번씩 당기면 끝나요.',
    '벌점이 가장 적은 사람이 이기고, 같으면 크레딧이 더 남은 사람이 앞서요.'
  ],
  init(order, now, R) {
    const st = { cfg: h.byDiff(R, CFG), k: 0, cur: order[0], pulls: {}, credits: Object.fromEntries(order.map(p => [p, h.byDiff(R, CFG).start])), did: {}, peek: null, seen: {}, log: [], total: order.length * PULLS, bangs: 0 };
    reload(st);
    return st;
  },
  tiebreak(R, p) { return (R.st && R.st.credits && R.st.credits[p]) || 0; },
  timer() { return null; },
  pending(c) { return c.st.cur ? [c.st.cur] : []; },
  resolve(R, acts, present) {
    const st = R.st;
    if (!st.cur || !present.has(st.cur)) {
      const n = nextP(st, R, present, st.cur);
      if (!n) { if (!R.order.some(p => present.has(p))) return false; R.phase = 'end'; return true; }
      st.cur = n; st.did = {}; st.k++; return true;
    }
    const p = st.cur, a = acts[p];
    if (!a || a.k !== st.k || a.n <= (st.seen[p] || 0)) return false;
    st.seen[p] = a.n;
    if (a.op === 'peek') {
      if (st.did.peek || st.credits[p] < cfgOf(st).peek) return true;
      st.credits[p] -= cfgOf(st).peek; st.did.peek = true;
      st.peek = { pid: p, turn: st.k, loaded: st.bullets.includes(st.ptr) };
      st.log.unshift({ p, op: 'peek', ch: L[st.ptr] });
    } else if (a.op === 'spin') {
      if (st.did.spin || st.credits[p] < SPIN) return true;
      st.credits[p] -= SPIN; st.did.spin = true;
      st.ptr = h.rnd(N);
      if (st.peek && st.peek.turn === st.k) st.peek = null;
      st.log.unshift({ p, op: 'spin', ch: L[st.ptr] });
    } else if (a.op === 'pull') {
      const ch = L[st.ptr], bang = st.bullets.includes(st.ptr);
      st.pulls[p] = (st.pulls[p] || 0) + 1;
      if (bang) { R.score[p] = (R.score[p] || 0) + 1; st.bangs++; reload(st); }
      else st.ptr = (st.ptr + 1) % N;
      st.log.unshift({ p, op: 'pull', ch, bang });
      st.peek = null; st.did = {}; st.k++;
      st.cur = nextP(st, R, present, p);
      if (!st.cur) R.phase = 'end';
    }
    return true;
  },
  view(c) {
    const st = c.st, my = st.cur === c.me && c.inGame;
    const mePeek = st.peek && st.peek.pid === c.me && st.peek.turn === st.k ? st.peek : null;
    const left = c.order.reduce((s, p) => s + Math.max(0, PULLS - (st.pulls[p] || 0)), 0);
    let out = `<div class="phase"><h2 style="display:flex;align-items:center;gap:8px">${av(st.cur, 32)}${my ? '내 차례' : `${h.esc(c.nm(st.cur))} 차례`}</h2><span class="pill${my ? ' red' : ''}"><i class="ph ph-target"></i> 남은 ${left} · 탄 ${cfgOf(st).bul}발</span></div>`;
    const last = st.log[0] && st.log[0].op === 'pull' ? st.log[0] : null;
    if (last) out += `<div class="banner ${last.bang ? 'bad' : 'ok'} pop" style="display:flex;align-items:center;gap:8px"><i class="ph-fill ${last.bang ? 'ph-skull' : 'ph-shield-check'}" style="font-size:24px"></i>${av(last.p, 26)}<span>${h.esc(c.nm(last.p))} · ${last.ch}칸 ${last.bang ? '탕! 벌점 +1 · 재장전' : '찰칵, 무사'}</span></div>`;
    out += `<div class="g-rl-wrap"><div class="g-rl-cyl${last && last.bang ? ' kick' : ''}">${cylSVG(st, mePeek)}${last && last.bang ? `<div class="g-rl-res pop">${BANG}</div>` : ''}</div><div class="g-rl-side">`;
    if (mePeek) out += `<p class="banner ${mePeek.loaded ? 'bad' : 'ok'} pop" style="margin:0"><i class="ph ph-eye"></i> 엿보기: ${L[st.ptr]}칸 ${mePeek.loaded ? '장전됨' : '비어 있음'} (나만 보여요)</p>`;
    if (c.inGame) out += `<div>${creds(st.credits[c.me] || 0, Math.max(cfgOf(st).start, st.credits[c.me] || 0))} <b>${st.credits[c.me] || 0}</b> <span class="mut sm">· 당김 ${st.pulls[c.me] || 0}/${PULLS}</span></div>`;
    else out += `<p class="banner info" style="margin:0"><i class="ph ph-eye"></i> 관전 중</p>`;
    if (my) {
      const cr = st.credits[c.me] || 0;
      out += `<div class="g-rl-acts"><button class="btn" data-act="roulette-op" data-op="peek" ${st.did.peek || cr < cfgOf(st).peek ? 'disabled' : ''}><i class="ph ph-eye"></i> 엿보기 · ${cfgOf(st).peek}</button>
        <button class="btn" data-act="roulette-op" data-op="spin" ${st.did.spin || cr < SPIN ? 'disabled' : ''}><i class="ph ph-arrows-clockwise"></i> 돌리기 · 1</button>
        <button class="btn pri lg pull" data-act="roulette-op" data-op="pull"><i class="ph-fill ph-crosshair"></i> 당기기</button></div>`;
    } else if (c.inGame) out += `<p class="mut sm">${h.esc(c.nm(st.cur))} 고민 중…</p>`;
    out += `</div></div>`;
    out += logHTML(c) + boardHTML(c);
    return out;
  },
  onRender(c) {
    /* 끝까지 무사히 3번 당긴 순간 축하 */
    const st = c.st; if (!st || (st.pulls[c.me] || 0) !== PULLS || (c.R.score || {})[c.me]) return;
    if (c.ui.cf === 'rl') return; c.ui.cf = 'rl';
    if (h.confetti) h.confetti();
  },
  endView(c) { return boardHTML(c) + logHTML(c); },
  acts: {
    'roulette-op': (el, c) => { if (c.st.cur !== c.me) return; h.act({ k: c.st.k, op: el.dataset.op }); }
  }
});
function boardHTML(c) {
  const st = c.st; if (!st) return '';
  return `<div class="g-rl-ps">${c.order.map(p => { const pen = (c.R.score || {})[p] || 0, n = st.pulls[p] || 0;
    return `<div class="g-rl-pc${p === st.cur ? ' on' : ''}"><span class="who">${av(p, 24)}${h.esc(c.nm(p))}</span>
      <span class="sh" aria-label="당김 ${n}/${PULLS}">${Array.from({ length: PULLS }, (_, i) => shell(i < n)).join('')}</span>
      <span class="cr" aria-label="크레딧 ${st.credits[p] || 0}">${Array.from({ length: st.credits[p] || 0 }, () => coin(true)).join('') || '<span class="mut sm">크레딧 0</span>'}</span>
      <span class="pen" aria-label="벌점 ${pen}">${Array.from({ length: pen }, () => '<i class="ph-fill ph-skull"></i>').join('')}</span></div>`; }).join('')}</div>`;
}
function logHTML(c) {
  const st = c.st; if (!st || !st.log.length) return '';
  return `<ul class="g-rl-log">${st.log.slice(0, 14).map(x => `<li class="${x.bang ? 'bang' : ''}">${ICO[x.bang ? 'bang' : x.op]}${av(x.p, 20)} · ${x.op === 'peek' ? `${x.ch} 엿봄` : x.op === 'spin' ? `돌림 → ${x.ch}` : x.bang ? `${x.ch} 탕!` : `${x.ch} 찰칵`}</li>`).join('')}</ul>`;
}
})();
