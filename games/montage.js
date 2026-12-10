/* 몽타주: 빠르게 지나가는 얼굴 중 앞에서 나왔던 얼굴을 팀이 함께 찾아내기 */
(function(){
const { h } = BIS;
const LEAD = 4000, TAIL = 2000;

if (typeof document !== 'undefined') document.head.insertAdjacentHTML('beforeend', `<style>
.g-montage .mt-stage{display:grid;justify-items:center;gap:16px;text-align:center}
.g-montage .mt-screen{position:relative;width:min(340px,86vw);display:grid;justify-items:center}
.g-montage .mt-case{width:106%;height:16px;border-radius:8px;background:linear-gradient(#3a3a3a,#111);box-shadow:0 2px 0 #000}
.g-montage .mt-slide{width:100%;aspect-ratio:1;background:#fff;display:grid;place-items:center;overflow:hidden;box-shadow:inset 0 0 0 1px #e2e2e2,inset 0 12px 18px -14px rgba(0,0,0,.35),0 6px 16px rgba(0,0,0,.12);border-radius:0 0 4px 4px;position:relative}
.g-montage .mt-slide::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,0) 55%,rgba(0,0,0,.06) 100%);pointer-events:none}
.g-montage .mt-slide svg{width:78%;height:78%;filter:drop-shadow(0 4px 0 rgba(0,0,0,.1))}
.g-montage .mt-slide .mt-cnt{font:700 96px/1 Inter,sans-serif;color:#000}
.g-montage .mt-slide .mt-msg{font:700 28px/1 Inter,"Noto Sans KR",sans-serif;color:#5e5e5e}
.g-montage .mt-pull{width:22px;height:10px;border-radius:0 0 6px 6px;background:#111}
.g-montage .mt-legs{width:62%;height:auto;display:block}
.g-montage .mt-prog{font-weight:700;color:var(--mut);font-variant-numeric:tabular-nums}
.g-montage .mt-buzz{min-height:72px;width:min(420px,100%);font-size:22px;border-radius:999px}
.g-montage .mt-buzz:active:not(:disabled){transform:scale(.97)}
.g-montage .mt-score{display:flex;flex-wrap:wrap;gap:8px}
.g-montage .mt-strip{display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:10px 6px;background:#111;border-radius:12px;padding:18px 10px;
  background-image:radial-gradient(circle,#efefef 0 3px,transparent 3.5px),radial-gradient(circle,#efefef 0 3px,transparent 3.5px);background-size:16px 12px,16px 12px;background-position:4px 2px,4px calc(100% - 2px);background-repeat:repeat-x}
.g-montage .mt-cell{border-radius:4px;background:#fff;padding:2px 2px 4px;text-align:center;font-size:11px;line-height:13px;color:#5e5e5e;box-shadow:inset 0 0 0 3px transparent}
.g-montage .mt-cell svg{width:100%;height:auto;display:block}
.g-montage .mt-cell.rep{box-shadow:inset 0 0 0 3px var(--ok)}.g-montage .mt-cell.miss{box-shadow:inset 0 0 0 3px var(--bad)}.g-montage .mt-cell.lost{box-shadow:inset 0 0 0 3px #000;background:#e2e2e2}
.g-montage .mt-cell b{display:block;font-size:11px;color:#000}
.g-montage .mt-key{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}

.g-montage .mt-hits{display:flex;gap:6px;align-items:center}
.g-montage .mt-hit{width:34px;height:34px;border-radius:8px;background:#e2e2e2;display:grid;place-items:center;color:#afafaf;box-shadow:inset 0 2px 3px rgba(0,0,0,.12)}
.g-montage .mt-hit.on{background:#fff;box-shadow:0 0 0 2px var(--ok)}
.g-montage .mt-hit svg{width:28px;height:28px}
.g-montage .mt-miss{display:flex;gap:4px;align-items:center}
.g-montage .mt-miss i{font-size:24px;color:#d0d0d0}.g-montage .mt-miss i.on{color:var(--bad)}
.g-montage .mt-bar{width:min(340px,86vw);height:6px;border-radius:999px;background:#e2e2e2;overflow:hidden}
.g-montage .mt-bar span{display:block;height:100%;background:#000;width:0;transition:width .2s linear}
.g-montage .mt-flash{display:flex;gap:8px;align-items:center;justify-content:center;margin:0}
.g-montage .mt-flash i{font-size:22px}
</style>`);
const AV = (p, z) => h.avatar ? h.avatar(p, z || 22) : '';
let confGid = null;
const LEGS = `<svg class="mt-legs" viewBox="0 0 200 70" aria-hidden="true"><path d="M100 0 V58 M100 30 L40 66 M100 30 L160 66" stroke="#111" stroke-width="5" stroke-linecap="round" fill="none"/><ellipse cx="100" cy="66" rx="80" ry="4" fill="#000" opacity=".12"/></svg>`;

function face(it, cls) {
  const oy = it.o === 2 ? 25 : 20;
  return `<svg class="${cls || ''}" viewBox="0 0 40 40" aria-hidden="true">${h.shape(it.o, h.colors[it.oc], 'stroke="#1b1b1f" stroke-width="0.8" stroke-linejoin="round"')}<g transform="translate(20 ${oy}) scale(.42) translate(-20 -20)">${h.shape(it.i, h.colors[it.ic], 'stroke="#fff" stroke-width="3" stroke-linejoin="round"')}</g></svg>`;
}
const key = it => `${it.o}-${it.oc}-${it.i}-${it.ic}`;
function newItem(used) {
  for (;;) {
    const it = { o: h.rnd(6), oc: h.rnd(8), i: h.rnd(6), ic: h.rnd(8) };
    if (it.ic === it.oc || used.has(key(it))) continue;
    used.add(key(it)); return it;
  }
}
/* 난이도: 하 / 중 / 상 — 장수, 한 장 시간(ms), 반복 수, 최소 간격, 허용 실수, 닮은꼴(헷갈리는 얼굴) 수 */
const CFG = [
  { n: 36, dur: 1600, rep: 5, gap: 4, max: 2, lure: 0 },
  { n: 40, dur: 1300, rep: 6, gap: 5, max: 2, lure: 4 },
  { n: 44, dur: 1100, rep: 7, gap: 6, max: 2, lure: 7 }
];
function makeSeq(cf) {
  const N = cf.n;
  for (let tries = 0; tries < 400; tries++) {
    const reps = new Set(h.shuffle(Array.from({ length: N - 6 }, (_, k) => k + 6)).slice(0, cf.rep));
    const lures = new Set(h.shuffle(Array.from({ length: N - 4 }, (_, k) => k + 4).filter(k => !reps.has(k))).slice(0, cf.lure));
    const seq = [], used = new Set(), reused = new Set();
    let ok = true;
    for (let j = 0; j < N; j++) {
      if (reps.has(j)) {
        const cand = [];
        for (let i = 0; i <= j - cf.gap; i++) if (seq[i].rep < 0 && !reused.has(i)) cand.push(i);
        if (!cand.length) { ok = false; break; }
        const i = h.pick(cand); reused.add(i);
        seq.push(Object.assign({}, seq[i], { rep: i }));
      } else if (lures.has(j)) {
        // 앞 얼굴과 안쪽 하나만 다른 닮은꼴
        const src = h.pick(seq.filter(x => x.rep < 0));
        let it = null;
        for (let t = 0; t < 30 && !it; t++) {
          const c = Object.assign({}, src, h.rnd(2) ? { i: h.rnd(6) } : { ic: h.rnd(8) });
          if (c.ic !== c.oc && !used.has(key(c))) it = c;
        }
        it = it || newItem(used); used.add(key(it));
        seq.push(Object.assign({}, it, { rep: -1 }));
      } else seq.push(Object.assign(newItem(used), { rep: -1 }));
    }
    if (ok) return seq;
  }
  return null;
}
const endAt = st => st.t0 + st.n * st.dur + TAIL;
const curIdx = st => Math.floor((Date.now() - st.t0) / st.dur);

function slideHTML(st) {
  const now = Date.now(), i = curIdx(st);
  if (now < st.t0) return { i: -1, html: `<span class="mt-cnt">${Math.ceil((st.t0 - now) / 1000)}</span>`, prog: '곧 시작해요' };
  if (i >= st.n) return { i: st.n, html: `<span class="mt-msg">끝!</span>`, prog: '결과를 정리하는 중…' };
  return { i, html: face(st.seq[i]), prog: `${i + 1} / ${st.n}` };
}

BIS.reg('montage', {
  name: '몽타주', cat: 'coop', tag: '팀 순간 기억', min: 1, time: '약 2분', coop: true, noChat: false,
  diffs: ['36장 · 1.6초 · 반복5', '40장 · 1.3초 · 반복6', '44장 · 1.1초 · 반복7'],
  blurb: '빠르게 바뀌는 얼굴들. 아까 본 얼굴이 다시 나오면 바로 외쳐라!',
  icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="6" rx="3" fill="#111"/><rect x="12" y="14" width="40" height="34" fill="#fff" stroke="#d0d0d0"/><circle cx="32" cy="31" r="12" fill="#1d4ed8"/><polygon points="32,25 37,34 27,34" fill="#ffd400" stroke="#fff" stroke-width="1.5"/><path d="M32 48v8M32 52l-8 6M32 52l8 6" stroke="#111" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  art: `<svg viewBox="0 0 400 300"><rect width="400" height="300" fill="#efefef"/><ellipse cx="200" cy="272" rx="120" ry="9" fill="#000" opacity=".13"/><rect x="92" y="30" width="216" height="18" rx="9" fill="#1a1a1a"/><rect x="104" y="48" width="192" height="160" fill="#fff"/><rect x="104" y="48" width="192" height="10" fill="#000" opacity=".06"/><circle cx="200" cy="130" r="56" fill="#e63946" stroke="#000" stroke-opacity=".3" stroke-width="2"/><polygon points="200,104 224,148 176,148" fill="#2a9d8f" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><rect x="190" y="208" width="20" height="10" rx="3" fill="#1a1a1a"/><path d="M200 218 V266 M200 238 L150 270 M200 238 L250 270" stroke="#1a1a1a" stroke-width="6" stroke-linecap="round"/><g opacity=".9"><rect x="22" y="196" width="70" height="52" rx="4" fill="#111"/><rect x="30" y="204" width="24" height="24" fill="#fff"/><rect x="60" y="204" width="24" height="24" fill="#fff"/><rect x="36" y="210" width="12" height="12" fill="#1d4ed8"/><circle cx="72" cy="216" r="7" fill="#e63946"/></g><path d="M312 92 l14 -14 M318 112 h20 M312 132 l14 14" stroke="#111" stroke-width="5" stroke-linecap="round"/></svg>`,
  rules: [
    `도형 얼굴이 한 장씩 빠르게 지나가요 (장수·속도는 난이도에 따라 달라요). 바깥 모양·색과 안쪽 작은 모양·색이 모두 같아야 같은 얼굴이에요.`,
    '그중 몇 장(5~7장)은 앞에서 이미 나왔던 얼굴이에요. 어려울수록 안쪽만 살짝 다른 닮은꼴도 섞여요.',
    '나왔던 얼굴이 보이면 누구든 바로 "나왔던 거예요!" 버튼을 누르세요.',
    '처음 보는 얼굴에 누르면 팀 실수예요. 실수 2번까지 괜찮아요.',
    '반복된 얼굴을 모두 찾고 실수가 2번 이하이면 성공!'
  ],
  init(order, now, R) {
    const cf = h.byDiff(R, CFG);
    return { seq: makeSeq(cf), n: cf.n, dur: cf.dur, rep: cf.rep, max: cf.max, t0: now + LEAD, claimed: {}, bz: {}, hits: 0, miss: 0, misses: [], seen: {}, last: null, res: null };
  },
  timer(st) { return st.res ? null : endAt(st); },
  pending() { return []; },
  resolve(R, acts, present, now) {
    const st = R.st; if (st.res) return false;
    let ch = false;
    const list = Object.keys(acts).map(p => [p, acts[p]]).filter(([p, a]) => a && a.n > (st.seen[p] || 0)).sort((x, y) => x[1].n - y[1].n);
    for (const [p, a] of list) {
      st.seen[p] = a.n; ch = true;
      if (!R.order.includes(p)) continue;
      const i = a.i | 0; if (i < 0 || i >= st.n) continue;
      const k = p + ':' + i; if (st.bz[k]) continue;
      st.bz[k] = 1;
      if (st.seq[i].rep >= 0) {
        if (!st.claimed[i]) { st.claimed[i] = p; st.hits++; st.last = { p, i, ok: true }; }
      } else { st.miss++; st.misses.push({ p, i }); st.last = { p, i, ok: false }; }
    }
    if (now >= endAt(st)) { st.res = st.hits === st.rep && st.miss <= st.max ? 'ok' : 'fail'; R.phase = 'end'; return true; }
    return ch;
  },
  coopResult(R) {
    const st = R.st || {};
    const t = `다시 나온 얼굴 ${st.hits || 0} / ${st.rep}장 찾기 · 실수 ${st.miss || 0}번`;
    return { ok: st.res === 'ok', text: st.res === 'ok' ? t : t + (st.miss > st.max ? ` (실수는 ${st.max}번까지)` : ' (모두 찾아야 해요)') };
  },
  mon(c) {
    const st = c.st, i = Math.floor((c.now - st.t0) / st.dur), hit = {}, mis = {}, rows = {};
    for (const k in st.claimed) hit[st.claimed[k]] = (hit[st.claimed[k]] || 0) + 1;
    for (const x of st.misses) mis[x.p] = (mis[x.p] || 0) + 1;
    for (const p of c.order) rows[p] = { s: 'play', t: hit[p] || mis[p] ? `찾음 ${hit[p] || 0}${mis[p] ? ` · 실수 ${mis[p]}` : ''}` : '지켜보는 중' };
    return { head: c.now < st.t0 ? '곧 시작해요' : i >= st.n ? '결과 정리 중' : `${i + 1} / ${st.n}장`, until: endAt(st), total: endAt(st) - st.t0 + LEAD, rows,
      note: `다시 나온 얼굴 ${st.hits} / ${st.rep}장 찾음 · 실수 ${st.miss} / ${st.max}번` };
  },
  bot(c, pid) {
    const st = c.st; if (st.res) return null;
    const t = c.now - st.t0, i = Math.floor(t / st.dur); if (t < 0 || i >= st.n + 1) return null;
    /* 지금 장면, 또는 방금 넘어간 장면(0.6초 안)을 보고 판단 */
    const j = i < st.n && (i < 1 || t - i * st.dur > 600) ? i : i - 1; if (j < 0 || j >= st.n) return null;
    const a = c.acts[pid]; if ((a && a.i === j) || st.bz[pid + ':' + j]) return null;
    let x = 7; for (const ch of c.R.gid + ':' + pid + ':' + j) x = Math.imul(x ^ ch.charCodeAt(0), 0x5bd1e995) >>> 0;   // 장면마다 고정된 '기억력' 주사위
    x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 12;
    const r = (x >>> 0) % 1000 / 1000, rep = st.seq[j].rep >= 0;
    if (rep ? st.claimed[j] || r >= h.byDiff(c.R, [0.55, 0.65, 0.75]) : r >= 0.008) return null;
    return { i: j, _d: 250 + h.rnd(400) };
  },
  tip(c) {
    const st = c.st, t = c.now - st.t0;
    if (t < 0) return '곧 얼굴이 지나가요. 화면에 집중하세요!';
    if (t >= st.n * st.dur) return '끝! 결과를 정리하는 중이에요.';
    return st.hits < st.rep ? '아까 본 얼굴이 다시 나오면 "나왔던 거예요!"를 누르세요.' : '반복 얼굴을 다 찾았어요! 이제 잘못 누르지 않게 조심해요.';
  },
  view(c) {
    const st = c.st, s = slideHTML(st);
    const found = Object.keys(st.claimed).map(Number).sort((a, b) => a - b);
    const hits = `<span class="mt-hits" aria-label="찾음 ${st.hits}/${st.rep}">${Array.from({ length: st.rep }, (_, j) => found[j] != null ? `<span class="mt-hit on pop">${face(st.seq[found[j]])}</span>` : `<span class="mt-hit"><i class="ph ph-question"></i></span>`).join('')}</span>`;
    const miss = `<span class="mt-miss" aria-label="실수 ${st.miss}">${Array.from({ length: Math.max(st.max + 1, st.miss) }, (_, j) => `<i class="ph-fill ph-x-circle${j < st.miss ? ' on' : ''}"></i>`).join('')}</span>`;
    const L = st.last;
    const last = L ? `<p class="banner ${L.ok ? 'ok' : 'bad'} pop mt-flash"><i class="ph-fill ${L.ok ? 'ph-check-circle' : 'ph-x-circle'}"></i>${AV(L.p, 22)} ${h.esc(c.nm(L.p))} · ${L.i + 1}번 ${L.ok ? '찾았다!' : '처음 본 얼굴'}</p>` : '';
    return `<div class="phase"><h2><i class="ph ph-projector-screen"></i> 몽타주</h2><div class="mt-score">${hits}${miss}</div></div>
      <div class="mt-stage"><div class="mt-screen"><div class="mt-case"></div><div class="mt-slide" id="mt-slide" data-i="${s.i}">${s.html}</div><div class="mt-pull"></div>${LEGS}</div>
      <div class="mt-bar"><span id="mt-bar" style="width:${Math.max(0, Math.min(100, (s.i + 1) / st.n * 100))}%"></span></div>
      <p class="mt-prog" id="mt-prog">${s.prog}</p>
      ${c.inGame ? `<button class="btn pri mt-buzz" id="mt-buzz" data-act="montage-buzz" ${s.i < 0 || s.i >= st.n ? 'disabled' : ''}><i class="ph-fill ph-hand-palm"></i> 나왔던 거예요!</button>` : `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`}
      ${last}</div>`;
  },
  onRender(c) { this.onTick(c); },
  onTick(c) {
    const st = c.st, el = document.getElementById('mt-slide'); if (!el || !st) return;
    const s = slideHTML(st);
    if (el.dataset.i !== String(s.i) || s.i < 0) { el.innerHTML = s.html; el.dataset.i = s.i; }
    const bar = document.getElementById('mt-bar'); if (bar) { const w = Math.max(0, Math.min(100, (s.i + 1) / st.n * 100)) + '%'; if (bar.style.width !== w) bar.style.width = w; }
    const pg = document.getElementById('mt-prog'); if (pg && pg.textContent !== s.prog) pg.textContent = s.prog;
    const b = document.getElementById('mt-buzz');
    if (b) { const dis = s.i < 0 || s.i >= st.n || !!(c.ui.bz && c.ui.bz[s.i]); if (b.disabled !== dis) b.disabled = dis; }
  },
  endView(c) {
    const st = c.st; if (!st || !st.seq) return '';
    if (st.res === 'ok' && confGid !== c.R.gid) { confGid = c.R.gid; if (h.confetti) setTimeout(() => h.confetti(), 60); }
    const missAt = new Set(st.misses.map(x => x.i));
    const cells = st.seq.map((it, i) => {
      const cls = it.rep >= 0 ? (st.claimed[i] ? 'rep' : 'lost') : missAt.has(i) ? 'miss' : '';
      const note = it.rep >= 0 ? (st.claimed[i] ? `${AV(st.claimed[i], 16)}` : `<i class="ph ph-eye-slash"></i>`) + ` = ${it.rep + 1}번` : missAt.has(i) ? '<i class="ph-bold ph-x" style="color:var(--bad)"></i>' : '';
      return `<div class="mt-cell ${cls} pop" style="animation-delay:${i * 15}ms">${face(it)}<b>${i + 1}</b>${note ? `<span>${note}</span>` : ''}</div>`;
    }).join('');
    return `<h3 style="margin:24px 0 8px;font-size:20px">지나간 얼굴</h3><div class="mt-key"><span class="chip" style="box-shadow:inset 0 0 0 2px var(--ok)">찾은 반복</span><span class="chip" style="box-shadow:inset 0 0 0 2px #000">놓친 반복</span><span class="chip" style="box-shadow:inset 0 0 0 2px var(--bad)">잘못 누름</span></div><div class="mt-strip">${cells}</div>`;
  },
  acts: {
    'montage-buzz': (el, c) => {
      if (!c.inGame) return;
      const i = curIdx(c.st); if (i < 0 || i >= c.st.n) return;
      c.ui.bz = c.ui.bz || {}; if (c.ui.bz[i]) return;
      c.ui.bz[i] = 1; el.disabled = true;
      h.act({ i });
    }
  }
});
/* 개인 기여도: 상태에서 매번 다시 계산 (멱등) */
(function () {
  const G = BIS.games['montage'], r0 = G.resolve;
  G.unit = '개';
  G.resolve = function (R, acts, present, now) {
    const ch = r0.call(this, R, acts, present, now);
    if (ch && R.st) {
      const st = R.st, sc = {};
    for (const i in st.claimed) sc[st.claimed[i]] = (sc[st.claimed[i]] || 0) + 1;
    for (const x of st.misses) sc[x.p] = (sc[x.p] || 0) - 1;
      R.score = R.score || {};
      for (const p of R.order || []) R.score[p] = Math.max(0, sc[p] || 0);
    }
    return ch;
  };
})();
})();
