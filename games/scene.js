/* 기억의 조각: 잠깐 본 장면을 외우고, 차례대로 나오는 문제를 팀이 모두 맞히기 */
(function(){
const { h } = BIS;
const COLS = 4;
/* 난이도: 하 / 중 / 상 */
const CFG = [
  { rows: 3, fill: [9, 11], show: 30000, qn: 10, nc: 5, ns: 5, dot: 0.35 },
  { rows: 3, fill: [10, 12], show: 20000, qn: 12, nc: 6, ns: 6, dot: 0.45 },
  { rows: 4, fill: [12, 14], show: 25000, qn: 12, nc: 7, ns: 6, dot: 0.45 }
];
const POS = i => `${Math.floor(i / COLS) + 1}행 ${i % COLS + 1}열`;
const nameOf = it => `${h.colorNames[it.c]} ${h.shapeNames[it.s]}`;
const range = n => Array.from({ length: n }, (_, i) => i);

if (typeof document !== 'undefined') document.head.insertAdjacentHTML('beforeend', `<style>
.g-scene .sc-svg{display:block;width:100%;max-width:600px;height:auto;margin:0 auto}
.g-scene .sc-stage{display:grid;gap:16px;justify-items:center}
.g-scene .sc-qcard{width:100%;max-width:600px;background:#fff;border-radius:16px;box-shadow:var(--sh1);padding:24px;display:grid;gap:16px}
.g-scene .sc-qhead{display:flex;gap:16px;align-items:center}
.g-scene .sc-qhead svg{width:72px;height:auto;flex:none}
.g-scene .sc-q{font-size:22px;line-height:30px;font-weight:700}
.g-scene .sc-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.g-scene .sc-opt{min-height:64px;border-radius:16px;font-size:17px;white-space:normal;display:flex;gap:10px;align-items:center;justify-content:flex-start;text-align:left;padding:10px 16px}
.g-scene .sc-opt svg{width:36px;height:36px;flex:none}
.g-scene .sc-opt.pri svg{filter:drop-shadow(0 0 1.5px #fff)}
.g-scene .sc-sw{width:28px;height:28px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 2px rgba(0,0,0,.25)}
.g-scene .sc-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.g-scene .sc-ok{color:var(--ok);font-weight:700}.g-scene .sc-bad{color:var(--bad);font-weight:700}
.g-scene .sc-endsvg{margin:16px 0;background:#fff}
@media(max-width:420px){.g-scene .sc-opts{grid-template-columns:minmax(0,1fr)}.g-scene .sc-qcard{padding:16px}}

.g-scene .sc-qdots{display:flex;gap:5px;align-items:center}
.g-scene .sc-qdots span{width:12px;height:12px;border-radius:50%;background:#e2e2e2}
.g-scene .sc-qdots span.ok{background:var(--ok)}.g-scene .sc-qdots span.now{background:#000;box-shadow:0 0 0 3px #e2e2e2;animation:scpulse 1.2s infinite}
@keyframes scpulse{50%{box-shadow:0 0 0 5px #e2e2e2}}
.g-scene .sc-who{display:inline-flex;gap:8px;align-items:center}
.g-scene .sc-last{display:flex;gap:8px;align-items:center;justify-content:center;font-weight:500;color:var(--ok)}
.g-scene .sc-last i{font-size:22px}
.g-scene .sc-res{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:10px}
.g-scene .sc-rc{background:#fff;border-radius:16px;box-shadow:var(--sh1);padding:14px 16px;display:grid;gap:8px}
.g-scene .sc-rc .n{font-size:12px;color:var(--mut);display:flex;gap:6px;align-items:center}
.g-scene .sc-rc .t{font-weight:700;line-height:22px}
.g-scene .sc-rc .a{display:flex;gap:8px;align-items:center;background:var(--card);border-radius:12px;padding:6px 10px;font-weight:700}
.g-scene .sc-rc .a svg{width:28px;height:28px}
.g-scene .sc-rc .lg{display:flex;flex-wrap:wrap;gap:6px}
.g-scene .sc-rc .lg span{display:inline-flex;gap:4px;align-items:center;font-size:13px}
</style>`);
const AV = (p, z) => h.avatar ? h.avatar(p, z || 22) : '';
let confGid = null;

/* ---------- 장면 만들기 ---------- */
function makeScene(cf) {
  const cols = h.shuffle(range(8)).slice(0, cf.nc), shps = h.shuffle(range(6)).slice(0, cf.ns);
  const cells = Array(cf.rows * COLS).fill(null);
  const fill = h.shuffle(range(cf.rows * COLS)).slice(0, cf.fill[0] + h.rnd(cf.fill[1] - cf.fill[0] + 1));
  for (const i of fill) cells[i] = { s: h.pick(shps), c: h.pick(cols), z: Math.random() < 0.3 ? 1 : 0, d: Math.random() < cf.dot ? 1 + h.rnd(3) : 0 };
  return cells;
}
function numOpts(a, max) {
  const set = new Set([a]);
  for (const x of h.shuffle([a - 1, a + 1, a + 2, a - 2, a + 3])) {
    if (set.size >= 4) break;
    if (x >= 0 && (max == null || x <= max)) set.add(x);
  }
  for (let k = 0; set.size < 4; k++) set.add(k);
  const opts = Array.from(set).sort((x, y) => x - y);
  return { opts: opts.map(x => x + '개'), a: opts.indexOf(a) };
}
function txtOpts(ans, pool) {
  const ds = h.shuffle(Array.from(new Set(pool)).filter(x => x !== ans)).slice(0, 3);
  const opts = h.shuffle([ans].concat(ds));
  return { opts, a: opts.indexOf(ans) };
}
function makeQs(cells, QN) {
  const ROWS = cells.length / COLS;
  const items = cells.map((it, i) => it && Object.assign({ i }, it)).filter(Boolean);
  const cnt = f => items.filter(f).length;
  const pool = [];
  const add = (k, t, o) => pool.push(Object.assign({ k, t }, o));
  const allNames = [];
  for (let c = 0; c < 8; c++) for (let s = 0; s < 6; s++) allNames.push(nameOf({ c, s }));
  const sceneNames = items.map(nameOf);
  const usedC = Array.from(new Set(items.map(x => x.c))), usedS = Array.from(new Set(items.map(x => x.s)));
  // 색 개수 (안 나온 색 하나 포함)
  const unusedC = range(8).filter(c => !usedC.includes(c));
  for (const c of usedC.concat(unusedC.length ? [h.pick(unusedC)] : [])) add('col', `${h.colorNames[c]} 도형은 몇 개였나요?`, numOpts(cnt(x => x.c === c)));
  const unusedS = range(6).filter(s => !usedS.includes(s));
  for (const s of usedS.concat(unusedS.length ? [h.pick(unusedS)] : [])) add('shp', `${h.shapeNames[s]} 모양은 몇 개였나요?`, numOpts(cnt(x => x.s === s)));
  // 위치
  for (let i = 0; i < cells.length; i++) {
    const ans = cells[i] ? nameOf(cells[i]) : '빈 칸';
    const near = sceneNames.concat(['빈 칸']).concat(h.shuffle(allNames).slice(0, 6));
    add('pos', `${POS(i)}에 있던 것은?`, txtOpts(ans, near));
  }
  // 가장 많은 색/모양 (단독 1등일 때만)
  const top = (keys, f) => { const m = keys.map(k => [k, cnt(x => f(x) === k)]).sort((a, b) => b[1] - a[1]); return m.length && (m.length === 1 || m[0][1] > m[1][1]) ? m[0][0] : null; };
  const tc = top(usedC, x => x.c);
  if (tc != null) add('mc', '가장 많았던 색은?', txtOpts(h.colorNames[tc], usedC.map(c => h.colorNames[c]).concat(h.colorNames)));
  const ts = top(usedS, x => x.s);
  if (ts != null) add('ms', '가장 많았던 모양은?', txtOpts(h.shapeNames[ts], usedS.map(s => h.shapeNames[s]).concat(h.shapeNames)));
  add('emp', '비어 있던 칸은 몇 개였나요?', numOpts(cells.length - items.length));
  add('big', '크게 그려진 도형은 몇 개였나요?', numOpts(cnt(x => x.z)));
  add('dot', '점이 찍혀 있던 도형은 몇 개였나요?', numOpts(cnt(x => x.d)));
  const dotted = items.filter(x => x.d);
  if (dotted.length) {
    const it = h.pick(dotted);
    const o = ['없음', '1개', '2개', '3개'];
    add('dat', `${POS(it.i)} 도형에 찍힌 점은 몇 개였나요?`, { opts: o, a: it.d });
  }
  // 하나뿐인 도형의 위치
  const uniq = items.filter(x => cnt(y => y.c === x.c && y.s === x.s) === 1);
  if (uniq.length) {
    const it = h.pick(uniq);
    add('whr', `${nameOf(it)}은(는) 어디에 있었나요?`, txtOpts(POS(it.i), range(cells.length).map(POS)));
  }
  const combo = h.pick(items);
  add('cmb', `${nameOf(combo)}은(는) 몇 개였나요?`, numOpts(cnt(x => x.c === combo.c && x.s === combo.s)));
  const r = h.rnd(ROWS);
  add('row', `${r + 1}행에 있던 도형은 몇 개였나요?`, numOpts(cnt(x => Math.floor(x.i / COLS) === r), COLS));
  // 종류별 상한을 두고 고르기
  const cap = { col: 2, shp: 2, pos: QN > 10 ? 4 : 3 };
  const seenT = new Set(), kc = {}, out = [];
  const sh = h.shuffle(pool);
  for (const q of sh) {
    if (out.length >= QN) break;
    if (seenT.has(q.t) || (kc[q.k] || 0) >= (cap[q.k] || 1)) continue;
    seenT.add(q.t); kc[q.k] = (kc[q.k] || 0) + 1; out.push(q);
  }
  for (const q of sh) { if (out.length >= QN) break; if (!seenT.has(q.t)) { seenT.add(q.t); out.push(q); } }
  return h.shuffle(out).map(q => ({ t: q.t, opts: q.opts, a: q.a }));
}

/* ---------- 그림 ---------- */
function sceneSVG(cells, cls) {
  const W = 100, F = 26, M = 30, X0 = F + M, Y0 = F + M;
  const ROWS = cells.length / COLS;
  const VW = X0 * 2 + COLS * W, VH = Y0 * 2 + ROWS * W;
  let s = `<svg class="sc-svg ${cls || ''}" viewBox="0 0 ${VW} ${VH + 18}" role="img" aria-label="액자 속 장면">`;
  s += `<ellipse cx="${VW / 2}" cy="${VH + 8}" rx="${VW * 0.42}" ry="9" fill="#000" opacity=".12"/>`;
  // 액자 틀
  s += `<rect x="0" y="0" width="${VW}" height="${VH}" rx="6" fill="#1a1a1a"/>`;
  s += `<rect x="4" y="4" width="${VW - 8}" height="${VH - 8}" rx="4" fill="none" stroke="#3d3d3d" stroke-width="3"/>`;
  s += `<path d="M6 6 H${VW - 6}" stroke="#5a5a5a" stroke-width="2"/>`;
  s += `<rect x="${F}" y="${F}" width="${VW - 2 * F}" height="${VH - 2 * F}" fill="#f4f1ea"/>`;
  s += `<rect x="${F}" y="${F}" width="${VW - 2 * F}" height="${VH - 2 * F}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="4"/>`;
  for (let c = 0; c < COLS; c++) s += `<text x="${X0 + c * W + W / 2}" y="${Y0 - 9}" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="700" fill="#8a8a8a">${c + 1}열</text>`;
  for (let r = 0; r < ROWS; r++) s += `<text x="${X0 - 15}" y="${Y0 + r * W + W / 2 + 5}" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="700" fill="#8a8a8a">${r + 1}행</text>`;
  s += `<rect x="${X0}" y="${Y0}" width="${COLS * W}" height="${ROWS * W}" fill="#fff"/>`;
  for (let i = 0; i < cells.length; i++) {
    const x = X0 + (i % COLS) * W, y = Y0 + Math.floor(i / COLS) * W, it = cells[i];
    s += `<rect x="${x}" y="${y}" width="${W}" height="${W}" fill="none" stroke="#e6e2d8" stroke-width="1.5"/>`;
    if (!it) continue;
    const sz = it.z ? 84 : 56, o = (W - sz) / 2, yo = y + o - (it.d && !it.z ? 6 : 0);
    s += `<ellipse cx="${x + W / 2}" cy="${yo + sz * 0.93}" rx="${sz * 0.32}" ry="${sz * 0.06}" fill="#000" opacity=".1"/>`;
    s += `<svg x="${x + o}" y="${yo}" width="${sz}" height="${sz}" viewBox="0 0 40 40">${h.shape(it.s, h.colors[it.c], 'stroke="#000" stroke-opacity=".55" stroke-width="1" stroke-linejoin="round"')}</svg>`;
    if (it.d) {
      const cy = it.z ? y + W / 2 + 4 : y + W - 14;
      for (let k = 0; k < it.d; k++) s += `<circle cx="${x + W / 2 + (k - (it.d - 1) / 2) * 13}" cy="${cy}" r="4.5" fill="#fff" stroke="#000" stroke-width="2"/>`;
    }
  }
  return s + '</svg>';
}
/* 질문 때 보이는 천으로 덮인 액자 */
const COVER = `<svg viewBox="0 0 120 96" aria-hidden="true"><ellipse cx="60" cy="90" rx="46" ry="5" fill="#000" opacity=".12"/><rect x="6" y="6" width="108" height="78" rx="4" fill="#1a1a1a"/><path d="M14 14 H106 V76 H14 Z" fill="#efefef"/><path d="M10 10 C40 4 80 18 110 9 L104 80 C76 70 44 86 16 78 Z" fill="#5e5e5e"/><path d="M30 20 C40 40 36 60 44 76 M70 14 C64 36 78 54 72 78" stroke="#4a4a4a" stroke-width="3" fill="none"/></svg>`;
function optHTML(o) {
  const t = h.esc(o), sp = String(o).split(' ');
  if (sp.length === 2) {
    const c = h.colorNames.indexOf(sp[0]), sh = h.shapeNames.indexOf(sp[1]);
    if (c >= 0 && sh >= 0) return `<svg viewBox="0 0 40 40" aria-hidden="true">${h.shape(sh, h.colors[c], 'stroke="#000" stroke-opacity=".5"')}</svg>${t}`;
  }
  const c = h.colorNames.indexOf(o); if (c >= 0) return `<span class="sc-sw" style="background:${h.colors[c]}"></span>${t}`;
  const sh = h.shapeNames.indexOf(o); if (sh >= 0) return `<svg viewBox="0 0 40 40" aria-hidden="true">${h.shape(sh, '#000')}</svg>${t}`;
  return t;
}

/* ---------- 진행 ---------- */
function nextP(R, st, after, present) {
  const o = R.order, n = o.length, start = after == null ? 0 : o.indexOf(after) + 1;
  for (let k = 0; k < n; k++) { const p = o[(start + k) % n]; if (!st.outP.includes(p) && present.has(p)) return p; }
  return null;
}
function finish(R, ok, why) { R.st.res = ok ? 'ok' : 'fail'; R.st.why = why; R.st.turn = null; R.phase = 'end'; }
function setTurn(R, st, after, present) {
  st.turn = nextP(R, st, after, present); st.ts++;
  if (!st.turn) finish(R, false, R.order.every(p => st.outP.includes(p)) ? '모두 패스해서 답할 사람이 남지 않았어요.' : '답할 사람이 남지 않았어요.');
}

BIS.reg('scene', {
  name: '기억의 조각', cat: 'coop', tag: '팀 기억력', min: 2, time: '약 5분', coop: true, noChat: true,
  blurb: '잠깐 본 장면을 팀이 나눠 기억한다. 연속 정답에 도전.',
  diffs: ['3×4 · 30초 · 10문제', '3×4 · 20초 · 12문제', '4×4 · 25초 · 12문제'],
  icon: `<svg viewBox="0 0 64 64"><rect x="6" y="10" width="52" height="40" rx="6" fill="#fbfaf6" stroke="#3a3a40" stroke-width="2.5"/><path d="M23 10v40M41 10v40M6 30h52" stroke="#c9c9d0" stroke-width="2"/><circle cx="14.5" cy="20" r="6" fill="#e63946"/><polygon points="32,14 38,26 26,26" fill="#1d4ed8"/><rect x="44" y="34" width="11" height="11" rx="2" fill="#ffd400" stroke="#3a3a40"/><polygon points="14.5,33 19,40 14.5,47 10,40" fill="#2a9d8f"/><text x="32" y="46" font-family="Inter,sans-serif" font-weight="700" font-size="14" fill="#000" text-anchor="middle">?</text></svg>`,
  art: `<svg viewBox="0 0 400 300"><rect width="400" height="300" fill="#efefef"/><ellipse cx="200" cy="262" rx="150" ry="12" fill="#000" opacity=".12"/><rect x="70" y="40" width="260" height="210" rx="6" fill="#111"/><rect x="76" y="46" width="248" height="198" rx="4" fill="none" stroke="#3d3d3d" stroke-width="3"/><rect x="92" y="62" width="216" height="166" fill="#f4f1ea"/><rect x="108" y="78" width="184" height="134" fill="#fff"/><path d="M154 78v134M200 78v134M246 78v134M108 145h184" stroke="#e6e2d8" stroke-width="2"/><circle cx="131" cy="111" r="16" fill="#e63946"/><polygon points="223,92 240,128 206,128" fill="#1d4ed8"/><rect x="254" y="158" width="30" height="30" rx="3" fill="#ffd400" stroke="#000" stroke-opacity=".4"/><polygon points="177,154 195,178 177,202 159,178" fill="#111"/><circle cx="224" cy="190" r="4.5" fill="#fff" stroke="#000" stroke-width="2"/><circle cx="238" cy="190" r="4.5" fill="#fff" stroke="#000" stroke-width="2"/><path d="M200 40 L170 14 M200 40 L230 14" stroke="#111" stroke-width="2.5"/><circle cx="200" cy="12" r="4" fill="#111"/></svg>`,
  rules: [
    '칸에 놓인 도형 장면을 잠깐 동안 모두 함께 봐요 (칸 수·시간은 난이도에 따라 달라요). 색·모양·위치·크기·점 개수를 나눠서 외워 두세요.',
    '장면이 사라지면 4지선다 질문(난이도에 따라 10~12개)이 한 사람씩 차례로 나와요.',
    '내 차례에는 답을 고르거나 패스할 수 있어요. 패스하면 나는 이번 게임에서 빠지고, 같은 질문이 다음 사람에게 넘어가요.',
    '한 문제라도 틀리면 팀 전체가 실패, 모든 문제를 맞히면 성공이에요. 모두 빠져도 실패예요.',
    '게임 중에는 채팅이 꺼져요. 서로 알려줄 수 없어요!'
  ],
  init(order, now, R) {
    const cf = h.byDiff(R, CFG), cells = makeScene(cf);
    return { cells, qs: makeQs(cells, cf.qn), qn: cf.qn, show: cf.show, ph: 'show', showEnd: now + cf.show, qi: 0, turn: null, ts: 0, outP: [], log: [], res: null, why: '' };
  },
  timer(st) { return st.ph === 'show' ? st.showEnd : null; },
  pending(c) { return c.st.ph === 'q' && c.st.turn ? [c.st.turn] : []; },
  resolve(R, acts, present, now) {
    const st = R.st; if (st.res) return false;
    let ch = false;
    if (st.ph === 'show') {
      if (now < st.showEnd) return false;
      st.ph = 'q'; setTurn(R, st, null, present); return true;
    }
    if (!st.turn || st.outP.includes(st.turn) || !present.has(st.turn)) { setTurn(R, st, st.turn, present); if (st.res) return true; ch = true; }
    const p = st.turn, a = acts[p], q = st.qs[st.qi];
    if (!a || a.q !== st.qi || a.ts !== st.ts) return ch;
    if (a.pass) {
      st.outP.push(p); st.log.push({ qi: st.qi, p, pass: true });
      setTurn(R, st, p, present);
    } else {
      const v = a.ans | 0; if (v < 0 || v > 3) return ch;
      const ok = v === q.a;
      st.log.push({ qi: st.qi, p, v, ok });
      if (!ok) finish(R, false, `${st.qi + 1}번 문제에서 틀렸어요.`);
      else if (++st.qi >= st.qn) finish(R, true, `${st.qn}문제를 모두 맞혔어요! (패스 ${st.outP.length}명)`);
      else setTurn(R, st, p, present);
    }
    return true;
  },
  coopResult(R) { const st = R.st || {}; return { ok: st.res === 'ok', text: st.why || '' }; },
  mon(c) {
    const st = c.st, rows = {};
    if (st.ph === 'show') {
      for (const p of c.order) rows[p] = { s: 'play', t: '장면 외우는 중' };
      return { head: '장면 외우는 중', until: st.showEnd, total: st.show, note: `곧 질문 ${st.qn}개가 차례로 나와요`, rows };
    }
    const okN = {}; for (const x of st.log) if (x.ok) okN[x.p] = (okN[x.p] || 0) + 1;
    for (const p of c.order) rows[p] = st.outP.includes(p) ? { s: 'out', t: '패스해서 빠짐' }
      : p === st.turn ? { s: 'play', t: '답 고르는 중' } : { s: 'wait', t: okN[p] ? `정답 ${okN[p]}개` : '차례 기다리는 중' };
    return { head: `질문 ${Math.min(st.qi + 1, st.qn)} / ${st.qn}`, note: `${st.qn}문제 중 ${st.qi}문제 연속 정답${st.outP.length ? ` · 패스 ${st.outP.length}명` : ''}`, rows };
  },
  bot(c, pid) {
    const st = c.st; if (st.res || st.ph !== 'q' || st.turn !== pid) return null;
    const a = c.acts[pid]; if (a && a.q === st.qi && a.ts === st.ts) return null;
    const q = st.qs[st.qi], others = c.order.some(p => p !== pid && !st.outP.includes(p) && c.present.has(p));
    const r = Math.random(), _d = 1800 + h.rnd(2500);
    if (r < 0.06 && others) return { q: st.qi, ts: st.ts, pass: true, _d };
    if (r >= 0.06 && r < 0.075) return { q: st.qi, ts: st.ts, ans: (q.a + 1 + h.rnd(3)) % 4, _d };
    return { q: st.qi, ts: st.ts, ans: q.a, _d };
  },
  tip(c) {
    const st = c.st;
    if (st.ph === 'show') return '색·모양·위치·크기·점 개수를 최대한 외워 두세요.';
    if (st.res || !st.turn) return '결과를 확인하세요.';
    if (st.outP.includes(c.me)) return '패스해서 빠졌어요. 팀원이 끝까지 맞히길 응원하세요.';
    if (st.turn === c.me) return c.ui.sent === st.ts ? '답을 보냈어요. 확인을 기다리세요.' : '기억나는 답을 고르세요. 자신 없으면 패스해 다음 사람에게 넘겨요.';
    return `${c.nm(st.turn)} 님이 고르는 중이에요. 내 차례를 기다리세요.`;
  },
  view(c) {
    const st = c.st;
    if (st.ph === 'show') {
      return `<div class="phase"><h2><i class="ph ph-eye"></i> 장면을 외우세요</h2>${h.timer(st.showEnd, st.show)}</div>
        <div class="sc-stage pop">${sceneSVG(st.cells)}</div>`;
    }
    const q = st.qs[st.qi]; if (!q) return '';
    const myTurn = c.inGame && st.turn === c.me, sent = c.ui.sent === st.ts, can = myTurn && !sent;
    const dots = `<span class="sc-qdots" aria-label="${st.qi}문제 정답">${Array.from({ length: st.qn }, (_, i) => `<span class="${i < st.qi ? 'ok' : i === st.qi ? 'now' : ''}"></span>`).join('')}</span>`;
    const lastOk = st.log.length && st.log[st.log.length - 1];
    let out = `<div class="phase"><h2>질문 ${st.qi + 1}</h2><div class="row">${dots}<span class="pill ${myTurn ? 'red' : ''} sc-who">${AV(st.turn, 22)}${myTurn ? '내 차례' : `${h.esc(c.nm(st.turn))}`}</span></div></div>
      <div class="sc-stage">${lastOk && lastOk.ok && lastOk.qi === st.qi - 1 ? `<p class="sc-last pop"><i class="ph-fill ph-check-circle"></i>${AV(lastOk.p, 20)} ${h.esc(c.nm(lastOk.p))} 정답!</p>` : lastOk && lastOk.pass && lastOk.qi === st.qi ? `<p class="sc-last pop" style="color:var(--mut)"><i class="ph ph-arrow-bend-up-right"></i>${AV(lastOk.p, 20)} ${h.esc(c.nm(lastOk.p))} 패스</p>` : ''}
      <div class="sc-qcard pop">
      <div class="sc-qhead">${COVER}<p class="sc-q">${h.esc(q.t)}</p></div>
      <div class="sc-opts">${q.opts.map((o, i) => `<button class="btn sc-opt${sent && c.ui.pick === i ? ' pri' : ''}" data-act="scene-ans" data-v="${i}" ${can ? '' : 'disabled'}>${optHTML(o)}</button>`).join('')}</div>
      <div class="sc-foot">`;
    if (myTurn) out += sent ? `<span class="mut sm"><i class="ph ph-hourglass"></i> 확인 중</span>`
      : `<button class="btn ${c.ui.pc === st.ts ? 'pri' : 'ghost'} sm" data-act="scene-pass"><i class="ph ph-sign-out"></i> ${c.ui.pc === st.ts ? '정말 패스 (빠지기)' : '패스'}</button>`;
    else out += `<span class="mut sm sc-who">${c.inGame ? `<i class="ph ph-hourglass"></i> 고르는 중` : '<i class="ph ph-eye"></i> 관전 중'}</span>`;
    out += st.outP.length ? `<span class="chips">${st.outP.map(p => `<span class="chip" style="opacity:.6">${AV(p, 18)}${h.esc(c.nm(p))} <i class="ph ph-sign-out"></i></span>`).join('')}</span>` : '';
    return out + `</div></div></div>`;
  },
  endView(c) {
    const st = c.st; if (!st) return '';
    if (st.res === 'ok' && confGid !== c.R.gid) { confGid = c.R.gid; if (h.confetti) setTimeout(() => h.confetti(), 60); }
    const cards = st.qs.map((q, i) => {
      const lg = st.log.filter(x => x.qi === i);
      const who = lg.map(x => x.pass ? `<span class="mut">${AV(x.p, 18)}<i class="ph ph-arrow-bend-up-right"></i>패스</span>`
        : `<span class="${x.ok ? 'sc-ok' : 'sc-bad'}">${AV(x.p, 18)}<i class="ph-bold ${x.ok ? 'ph-check' : 'ph-x'}"></i>${x.ok ? '' : h.esc(q.opts[x.v])}</span>`).join('');
      return `<div class="sc-rc pop" style="animation-delay:${i * 50}ms"><span class="n">${i + 1}번 ${lg.some(x => x.ok === false) ? '<i class="ph-fill ph-x-circle" style="color:var(--bad)"></i>' : lg.some(x => x.ok) ? '<i class="ph-fill ph-check-circle" style="color:var(--ok)"></i>' : ''}</span>
        <span class="t">${h.esc(q.t)}</span><span class="a">${optHTML(q.opts[q.a])}</span>${who ? `<span class="lg">${who}</span>` : ''}</div>`;
    }).join('');
    return `<h3 style="margin:24px 0 8px;font-size:20px"><i class="ph ph-frame-corners"></i> 원래 장면</h3><div class="sc-endsvg flip">${sceneSVG(st.cells)}</div>
      <h3 style="margin:24px 0 8px;font-size:20px"><i class="ph ph-list-checks"></i> 질문과 정답</h3><div class="sc-res">${cards}</div>`;
  },
  acts: {
    'scene-ans': (el, c) => {
      const st = c.st; if (!c.inGame || st.turn !== c.me || c.ui.sent === st.ts) return;
      c.ui.sent = st.ts; c.ui.pick = +el.dataset.v;
      h.act({ q: st.qi, ts: st.ts, ans: +el.dataset.v }); h.render();
    },
    'scene-pass': (el, c) => {
      const st = c.st; if (!c.inGame || st.turn !== c.me || c.ui.sent === st.ts) return;
      if (c.ui.pc !== st.ts) { c.ui.pc = st.ts; h.render(); return; }
      c.ui.sent = st.ts; c.ui.pick = -1;
      h.act({ q: st.qi, ts: st.ts, pass: true }); h.render();
    }
  }
});
/* 개인 기여도: 상태에서 매번 다시 계산 (멱등) */
(function () {
  const G = BIS.games['scene'], r0 = G.resolve;
  G.unit = '문제';
  G.resolve = function (R, acts, present, now) {
    const ch = r0.call(this, R, acts, present, now);
    if (ch && R.st) {
      const st = R.st, sc = {};
    for (const x of st.log) if (x.ok) sc[x.p] = (sc[x.p] || 0) + 1;
      R.score = R.score || {};
      for (const p of R.order || []) R.score[p] = Math.max(0, sc[p] || 0);
    }
    return ch;
  };
})();
})();
