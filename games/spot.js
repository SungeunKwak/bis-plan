/* 틀린그림찾기: 만화풍 장면 11종(거리·거실·주방·공원·바닷가·교실·캠핑장·농장·겨울 마을·바닷속·놀이공원)에서 달라진 작은 디테일 찾기
   장면은 시드로 절차 생성 → st에는 테마/시드/차이 목록만 저장하고 view에서 매번 다시 그린다. */
(function(){
const { h } = BIS;
const av = (p, s) => h.avatar ? h.avatar(p, s || 26) : '';
const boom = () => { try { if (h.confetti) h.confetti(); } catch (e) {} };
const ic = (n, fill, cls) => `<i class="${fill ? 'ph-fill' : 'ph'} ph-${n} ${cls || ''}" aria-hidden="true"></i>`;
const rdots = (r, R) => `<span class="pill spot-rd" aria-label="라운드 ${r} / ${R}">${Array.from({ length: R }, (_, i) => `<i class="${i < r - 1 ? 'dn' : i === r - 1 ? 'nw' : ''}"></i>`).join('')}</span>`;
const who = (c, p, s) => `<span class="spot-who">${av(p, s)}<span>${h.esc(c.nm(p))}</span></span>`;

const W = 400, HH = 280, RT = 7000, ROUNDS = 4;
/* 난이도별: 원본 보는 시간, 차이 수, 찾는 시간, 허용 실수, 장면 밀도(물건 수), 디테일 크기 가중치[작음,중간,큼], 최소 판정 반경
   원본을 잠깐 보여 준 뒤 감추고, 바뀐 그림만 보며 기억으로 찾는다. */
const CFG = [
  { mt: 12000, nd: 5, qt: 60000, miss: 5, dens: 0, szw: [0.2, 0.5, 0.3], hr: 20 },
  { mt: 10000, nd: 6, qt: 70000, miss: 4, dens: 1, szw: [0.45, 0.45, 0.1], hr: 18 },
  { mt: 8000, nd: 8, qt: 80000, miss: 3, dens: 2, szw: [0.75, 0.25, 0], hr: 16 }
];
const MT = st => (st.cf && st.cf.mt) || 10000;
const tmr = (ts, tot) => h.timer ? h.timer(ts, tot) : `<span class="pill">${h.until(ts)}초</span>`;
const KICON = { color: 'palette', shape: 'shapes', miss: 'eye-slash', size: 'arrows-in', add: 'plus-circle', count: 'list-numbers', pos: 'arrows-clockwise', text: 'text-aa' };
const KIND = { color: '색', shape: '모양', miss: '사라짐', size: '크기', add: '생김', count: '개수', pos: '위치', text: '글자' };

/* ---------- 시드 난수 ---------- */
function mkRng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function Gx(seed) {
  const r = mkRng(seed), g = { r, els: [] };
  g.u = (a, b) => a + r() * (b - a);
  g.i = n => Math.floor(r() * n);
  g.pk = a => a[Math.floor(r() * a.length)];
  g.ch = q => r() < q;
  g.oth = (a, v) => { const b = a.filter(x => x !== v); return b[Math.floor(r() * b.length)]; };
  g.sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  g.add = e => { e.s = e.s || 1; e.fl = e.fl ? 1 : 0; e.mu = (e.mu || []).filter(Boolean); g.els.push(e); return e; };
  return g;
}
const M = (k, sz, lb, x, y, r, pt) => ({ k, sz, lb, at: [x, y, r], pt });
/* 한 줄에 물건들을 겹치지 않게 늘어놓기: ws=[너비..] → 중심 x 배열(입력 순서) */
function pack(g, ws, x0, x1) {
  const ord = g.sh(ws.map((_, i) => i)), free = Math.max(0, (x1 - x0) - ws.reduce((a, b) => a + b, 0)), cut = ws.map(() => g.r()), tot = cut.reduce((a, b) => a + b, 0) + g.r() + .001;
  const out = []; let X = x0;
  ord.forEach((i, j) => { X += free * cut[j] / tot; out[i] = X + ws[i] / 2; X += ws[i]; });
  return out;
}

/* ---------- SVG 조각 ---------- */
const f = v => Math.round(v * 10) / 10;
const NS = ' stroke="none"', INK = '#2b2b2b', GLASS = '#cfe9f7';
const rc = (x, y, w, hh, c, ex) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(hh)}" fill="${c}"${ex || ''}/>`;
const ci = (x, y, r, c, ex) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"${ex || ''}/>`;
const el = (x, y, rx, ry, c, ex) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}"${ex || ''}/>`;
const pa = (d, c, ex) => `<path d="${d}" fill="${c}"${ex || ''}/>`;
const ln = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const dot = (x, y, r, c) => ci(x, y, r, c, NS);
const tx = (x, y, s, c, t) => `<text x="${f(x)}" y="${f(y)}" font-size="${s}" fill="${c}" stroke="none" text-anchor="middle" font-weight="800" font-family="sans-serif">${t}</text>`;

const SKIN = ['#f9d7b9', '#eebb92', '#c98b5e', '#8d5a3b'];
const HAIR = ['#2b2b2b', '#6b4423', '#d9a441', '#a33b20', '#9e9e9e'];
const CC = ['#e63946', '#f77f00', '#ffd400', '#2a9d8f', '#1d4ed8', '#7c3aed', '#ec4899', '#8bc34a', '#4fc3f7', '#795548'];
const PANTS = ['#3d5a80', '#2b2b2b', '#6d4c41', '#546e7a', '#8e6c8a'];
const WALL = ['#f4d6a0', '#cfe3f0', '#f2c4c4', '#d9e8c6', '#e8dcf2', '#f7e6b5', '#f3efe6'];
const ROOF = ['#c0392b', '#3d5a80', '#6b4f3a', '#2d6a4f', '#8e44ad', '#e07a5f'];
const GREEN = ['#43a047', '#2e7d32', '#7cb342', '#00897b'];
const FLW = ['#e63946', '#ffd400', '#ec4899', '#7c3aed', '#f77f00', '#ffffff', '#4fc3f7'];
const FRUIT = ['#e63946', '#f77f00', '#ffd400', '#ec4899', '#7c3aed'];
const CATC = ['#f4a261', '#9e9e9e', '#3a3a40', '#fff3e0', '#d7a86e'];
const WOOD = ['#a1887f', '#8d6e63', '#c49a6c', '#6d4c41'];
const SIGNS = [['빵집', '빵칩'], ['꽃집', '꽃짐'], ['카페', '카폐'], ['서점', '서잠'], ['약국', '악국'], ['CAFE', 'CAKE'], ['BOOKS', 'BOOTS'], ['MARKET', 'MARKFT'], ['TOYS', 'TOY5'], ['BAKERY', 'BAKERV']];
const BOARDS = [['산책로', '산책료'], ['공원', '공윈'], ['매점', '메점'], ['쉼터', '숨터'], ['PARK', 'PARX']];
const BOARDS2 = [['해변', '헤변'], ['매점', '메점'], ['수영금지', '수영굼지'], ['BEACH', 'BEAOH'], ['SURF', 'SERF']];

/* ---------- 공용 소품 ---------- */
function cloud(g, x, y, s) {
  return g.add({ x, y, s, fl: g.i(2), p: {}, bb: [-25, -17, 25, 6],
    dr: () => pa('M-22 5a8 8 0 0 1 3-13a10 10 0 0 1 16-5a12 12 0 0 1 21 5a8 8 0 0 1 4 13z', '#fff', ' stroke="#9fb3c8"'),
    mu: [M('miss', 3, '구름', 0, -4, 20, { show: false }), M('size', 3, '구름', 0, -4, 20, { k: .62 })] });
}
function bird(g, x, y, s, show) {
  return g.add({ x, y, s, fl: g.i(2), p: { show }, bb: [-8, -6, 8, 2], dr: () => ln('M-7 0Q-3.5-5 0 0Q3.5-5 7 0', INK, 1.6),
    mu: [show ? M('miss', 1, '새', 0, -2, 8, { show: false }) : M('add', 1, '새', 0, -2, 8, { show: true })] });
}
function bfly(g, x, y, s, show) {
  const c = g.pk(CC), c2 = g.oth(CC, c);
  return g.add({ x, y, s, fl: g.i(2), p: { show, c }, bb: [-8, -7, 8, 7],
    dr: p => el(-3.6, -2, 3.6, 4, p.c, ' stroke-width="1"') + el(3.6, -2, 3.6, 4, p.c, ' stroke-width="1"') + el(-2.6, 3, 2.6, 2.4, p.c, ' stroke-width="1"') + el(2.6, 3, 2.6, 2.4, p.c, ' stroke-width="1"') + rc(-.8, -4, 1.6, 9, INK, NS),
    mu: [show ? M('miss', 1, '나비', 0, 0, 7, { show: false }) : M('add', 1, '나비', 0, 0, 7, { show: true }), show ? M('color', 1, '나비 색', 0, 0, 7, { c: c2 }) : null] });
}
function bug(g, x, y, s) {
  return g.add({ x, y, s, p: { show: false }, bb: [-5, -5, 5, 5], dr: () => ci(0, 0, 3.6, '#e63946', ' stroke-width="1"') + dot(-1.3, -.8, .8, INK) + dot(1.4, 1, .8, INK) + dot(0, -3.4, 1.4, INK),
    mu: [M('add', 1, '무당벌레', 0, 0, 6, { show: true })] });
}
function sun(g, x, y, s) {
  const ro = g.i(10), a = ro * Math.PI / 5;
  return g.add({ x, y, s, p: { ro: -1, mo: 0 }, bb: [-24, -24, 24, 24],
    dr: p => { let o = ''; for (let i = 0; i < 10; i++) if (i !== p.ro) { const b = i * Math.PI / 5, c = Math.cos(b), sn = Math.sin(b); o += `M${f(c * 17)} ${f(sn * 17)}L${f(c * 23)} ${f(sn * 23)}`; }
      return ln(o, '#f4a300', 2.6) + ci(0, 0, 13, '#ffd400') + dot(-4.5, -2, 1.5, INK) + dot(4.5, -2, 1.5, INK) + (p.mo ? ci(0, 5, 2.2, '#c0392b', ' stroke-width="1"') : ln('M-5 3Q0 8 5 3', INK, 1.4)); },
    mu: [M('count', 2, '햇살', Math.cos(a) * 20, Math.sin(a) * 20, 6, { ro }), M('shape', 1, '해 표정', 0, 4, 6, { mo: 1 })] });
}
const TSP = [[-12, -46], [6, -56], [13, -40], [-15, -34], [1, -42], [-5, -58], [15, -50], [-3, -31]];
function tree(g, x, y, s) {
  const gc = g.pk(GREEN), fc = g.pk(FRUIT), n = 3 + g.i(3), fr = g.sh(TSP).slice(0, n), a = g.i(n), b = (a + 1 + g.i(n - 1)) % n;
  const p = { gc, fc, fr, fo: -1, fi: -1, fx: g.oth(FRUIT, fc), bh: 0 };
  return g.add({ x, y, s, fl: g.i(2), p, bb: [-26, -67, 26, 0],
    dr: p => rc(-4, -26, 8, 26, '#8d6e63') + ci(-12, -36, 13, p.gc) + ci(12, -36, 13, p.gc) + ci(0, -49, 18, p.gc)
      + p.fr.map((q, i) => i === p.fo ? '' : ci(q[0], q[1], 3.2, i === p.fi ? p.fx : p.fc, ' stroke-width="1"')).join('')
      + (p.bh ? rc(-5, -19, 10, 8, '#f4a261') + pa('M-7 -19L0 -24L7 -19Z', '#c0392b') + dot(0, -15, 1.5, INK) : ''),
    mu: [M('miss', 1, '열매', fr[a][0], fr[a][1], 5, { fo: a }), M('color', 1, '열매 색', fr[b][0], fr[b][1], 5, { fi: b }), M('color', 3, '나뭇잎 색', 0, -44, 22, { gc: g.oth(GREEN, gc) }), M('add', 2, '새집', 0, -15, 7, { bh: 1 })] });
}
function pine(g, x, y, s) {
  const gc = g.pk(GREEN);
  return g.add({ x, y, s, p: { gc, st: 0 }, bb: [-22, -78, 22, 0],
    dr: p => rc(-3, -14, 6, 14, '#8d6e63') + pa('M0 -42L-21 -12H21Z', p.gc) + pa('M0 -56L-18 -28H18Z', p.gc) + pa('M0 -70L-14 -44H14Z', p.gc)
      + (p.st ? pa('M0 -78l1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z', '#ffd400', ' stroke-width="1"') : ''),
    mu: [M('color', 3, '나무 색', 0, -40, 20, { gc: g.oth(GREEN, gc) }), M('size', 2, '나무 크기', 0, -36, 20, { k: .8 }), M('add', 1, '별', 0, -73, 6, { st: 1 })] });
}
function flowers(g, x, y, s) {
  const n = 4 + g.i(3), cols = Array.from({ length: n }, () => g.pk(FLW)), X = i => (i - (n - 1) / 2) * 10;
  const a = g.i(n), b = (a + 1 + g.i(n - 1)) % n, t = (b + 1 + g.i(n - 2)) % n === a ? (b + 1) % n : (b + 1 + g.i(n - 2)) % n;
  return g.add({ x, y, s, p: { cols, ci: -1, cc: g.oth(FLW, cols[a]), mi: -1, ti: -1 }, bb: [X(0) - 6, -22, X(n - 1) + 6, 4],
    dr: p => el(0, 0, n * 5 + 4, 3.5, '#8d6e63') + p.cols.map((c0, i) => { if (i === p.mi) return ''; const x0 = X(i), c = i === p.ci ? p.cc : c0;
      let o = ln(`M${x0} 0V-12`, '#2e7d32', 1.4) + el(x0 + 2.5, -6, 2.5, 1.2, '#43a047', NS);
      if (i === p.ti) return o + pa(`M${x0 - 3.5} -14Q${x0} -9 ${x0 + 3.5} -14V-20L${x0 + 1.6} -17.5L${x0} -20.5L${x0 - 1.6} -17.5L${x0 - 3.5} -20Z`, c, ' stroke-width=".8"');
      for (let k = 0; k < 5; k++) { const an = k * 1.2566 - 1.57; o += dot(x0 + Math.cos(an) * 3.1, -15 + Math.sin(an) * 3.1, 2.4, c); }
      return o + ci(x0, -15, 1.6, '#f4a300', ' stroke-width=".6"'); }).join(''),
    mu: [M('color', 1, '꽃 색', X(a), -15, 5, { ci: a }), M('miss', 1, '꽃', X(b), -10, 6, { mi: b }), M('shape', 1, '꽃 모양', X(t), -16, 5, { ti: t })] });
}
function person(g, x, y, s, o) {
  o = o || {};
  const p = { sk: g.pk(SKIN), hc: g.pk(HAIR), hs: g.i(3), sh: g.pk(CC), pn: g.pk(PANTS), st: g.ch(.5) ? 2 + g.i(2) : 0, bt: 0, gl: g.ch(.4) ? 1 : 0,
    hat: g.ch(.35) ? 1 : 0, hcol: g.pk(CC), mo: 0, shL: '#3a3a40', shR: '#3a3a40', bal: o.bal ? g.pk(CC) : 0 };
  if (!p.st) p.bt = 2 + g.i(2);
  const m = [p.gl ? M('miss', 1, '안경', 0, -56, 7, { gl: 0 }) : M('add', 1, '안경', 0, -56, 7, { gl: 1 }),
    M('shape', 2, '머리 모양', 0, -63, 10, { hs: (p.hs + 1 + g.i(2)) % 3 }), M('color', 2, '옷 색', 0, -34, 11, { sh: g.oth(CC, p.sh) }),
    p.st ? M('count', 1, '줄무늬', 0, -34, 10, { st: p.st - 1 }) : M('count', 1, '단추', 0, -36, 7, { bt: p.bt - 1 }),
    p.hat ? M('miss', 2, '모자', 0, -69, 10, { hat: 0 }) : M('add', 2, '모자', 0, -69, 10, { hat: 1 }),
    p.hat ? M('color', 2, '모자 색', 0, -69, 10, { hcol: g.oth(CC, p.hcol) }) : null,
    M('color', 1, '신발 색', -4.5, -2, 5, { shL: g.pk(['#e63946', '#fff', '#1d4ed8', '#f77f00']) }), M('shape', 1, '입', 0, -51, 4, { mo: 1 }),
    M('color', 2, '바지 색', 0, -12, 8, { pn: g.oth(PANTS, p.pn) }), p.bal ? M('color', 1, '풍선 색', 18, -88, 9, { bal: g.oth(CC, p.bal) }) : null];
  return g.add({ x, y, s, fl: g.i(2), p, bb: p.bal ? [-14, -98, 26, 0] : [-14, -78, 14, 0], mu: m,
    dr: p => { const HR = ['M-10 -57Q-10 -68 0 -68Q10 -68 10 -57Q5 -62 0 -61Q-5 -62 -10 -57Z', 'M-10 -56L-9 -65L-5 -62L-3 -69L1 -63L4 -69L6 -62L10 -64L10 -56Q0 -61 -10 -56Z', 'M-11 -44Q-13 -58 -9 -64Q0 -71 9 -64Q13 -58 11 -44L7 -44Q9 -55 6 -60Q0 -62 -6 -60Q-9 -55 -7 -44Z'];
      let o = rc(-7, -22, 6, 20, p.pn) + rc(1, -22, 6, 20, p.pn) + el(-4.5, -1.8, 5, 2.6, p.shL) + el(4.5, -1.8, 5, 2.6, p.shR)
        + ln('M-9 -42L-15 -23', INK, 5.6) + ln('M-9 -42L-15 -23', p.sk, 3.4) + ln(p.bal ? 'M9 -42L15 -53' : 'M9 -42L15 -23', INK, 5.6) + ln(p.bal ? 'M9 -42L15 -53' : 'M9 -42L15 -23', p.sk, 3.4) + rc(-10, -46, 20, 25, p.sh, ' rx="5"');
      for (let i = 0; i < p.st; i++) o += ln(`M-9.5 ${-40 + i * 6}h19`, '#fff', 2.2);
      for (let i = 0; i < p.bt; i++) o += ci(0, -41 + i * 6, 1.5, '#fff', ' stroke-width=".7"');
      o += ci(0, -56, 10, p.sk) + pa(HR[p.hs], p.hc) + dot(-3.6, -56, 1.3, INK) + dot(3.6, -56, 1.3, INK) + ln(p.mo ? 'M-2.6 -51h5.2' : 'M-3 -51.5Q0 -49 3 -51.5', INK, 1.1);
      if (p.gl) o += ci(-3.8, -56, 3, 'none', ' stroke-width="1"') + ci(3.8, -56, 3, 'none', ' stroke-width="1"');
      if (p.hat) o += rc(-8, -76, 16, 10, p.hcol, ' rx="3"') + rc(-12, -67, 24, 3, p.hcol);
      if (p.bal) o += ln('M15 -53L18 -80', '#666', .8) + el(18, -88, 7, 9, p.bal) + pa('M16.5 -79l1.5 2 1.5-2z', p.bal, ' stroke-width=".8"');
      return o; } });
}
function cat(g, x, y, s) {
  const c = g.pk(CATC), st = g.pk([0, 2, 3]), col = g.i(2);
  return g.add({ x, y, s, fl: g.i(2), p: { c, st, tail: 1, col, cc: g.pk(CC), ea: 1 }, bb: [-11, -37, 19, 0],
    dr: p => (p.tail ? ln('M8 -4Q20 -6 16 -20', INK, 5) + ln('M8 -4Q20 -6 16 -20', p.c, 2.6) : '') + el(0, -10, 10, 10, p.c)
      + Array.from({ length: p.st }, (_, i) => ln(`M${-5 + i * 4} -17Q${-3 + i * 4} -12 ${-5 + i * 4} -7`, '#5d4037', 1.1)).join('')
      + (p.ea ? pa('M-7 -27L-6 -36L-1 -31Z', p.c) : '') + pa('M7 -27L6 -36L1 -31Z', p.c) + ci(0, -24, 8, p.c)
      + dot(-3, -25, 1.4, INK) + dot(3, -25, 1.4, INK) + pa('M-1.2 -22h2.4l-1.2 1.4z', '#ec4899', NS) + ln('M-4 -21.5h-6M4 -21.5h6', INK, .6)
      + (p.col ? rc(-6, -17.5, 12, 2.6, p.cc, ' stroke-width=".8"') + dot(0, -14.4, 1.4, '#ffd400') : ''),
    mu: [M('miss', 1, '고양이 꼬리', 15, -12, 7, { tail: 0 }), M('color', 2, '고양이 색', 0, -12, 10, { c: g.oth(CATC, c) }),
      st ? M('count', 1, '고양이 줄무늬', -1, -12, 7, { st: st - 1 }) : null, col ? M('miss', 1, '목걸이', 0, -16, 5, { col: 0 }) : M('add', 1, '목걸이', 0, -16, 5, { col: 1 }),
      M('miss', 1, '고양이 귀', -5, -32, 4, { ea: 0 })] });
}
function dog(g, x, y, s) {
  const c = g.pk(['#d7a86e', '#fff', '#8d6e63', '#bdbdbd']), tl = g.i(2), cc = g.pk(CC);
  return g.add({ x, y, s, fl: g.i(2), p: { c, sp: 1, cc, tl, tg: 1 }, bb: [-20, -26, 21, 0],
    dr: p => { const t = p.tl ? 'M10 -10Q18 -14 18 -22' : 'M10 -8Q18 -6 20 -2';
      return ln(t, INK, 4.4) + ln(t, p.c, 2.4) + rc(-9, -5, 4, 5, p.c) + rc(5, -5, 4, 5, p.c) + el(0, -9, 13, 7.5, p.c) + (p.sp ? el(4, -11, 4, 2.8, '#5d4037', NS) : '')
        + ci(-12, -18, 7, p.c) + el(-9, -18, 2.4, 5, '#5d4037') + dot(-13.5, -19.5, 1.2, INK) + dot(-18.6, -17, 1.6, INK)
        + ln('M-7 -23Q-4.5 -17 -7 -12', p.cc, 2.6) + (p.tg ? pa('M-17.5 -14h3v2.4a1.5 1.5 0 0 1 -3 0z', '#ec4899', ' stroke-width=".6"') : ''); },
    mu: [M('miss', 1, '강아지 무늬', 4, -11, 5, { sp: 0 }), M('color', 1, '강아지 목줄', -6, -17, 5, { cc: g.oth(CC, cc) }), M('pos', 1, '강아지 꼬리', 16, -12, 7, { tl: 1 - tl }),
      M('miss', 1, '강아지 혀', -16, -12, 4, { tg: 0 })] });
}
function lamp(g, x, y, s) {
  const hd = g.i(2);
  return g.add({ x, y, s, p: { hd, lc: '#ffe066', bn: 0, bc: g.pk(CC) }, bb: [-8, -89, 13, 0],
    dr: p => rc(-2, -70, 4, 70, '#4a4a4a') + rc(-5, -4, 10, 4, '#4a4a4a')
      + (p.hd ? ci(0, -78, 7, p.lc) + rc(-4, -72, 8, 2.5, '#4a4a4a') : pa('M-7 -70L-5 -82H5L7 -70Z', p.lc) + pa('M-8 -82L0 -88L8 -82Z', '#4a4a4a'))
      + (p.bn ? rc(2, -60, 10, 14, p.bc) : ''),
    mu: [M('shape', 2, '가로등 머리', 0, -78, 9, { hd: 1 - hd }), M('color', 1, '불빛 색', 0, -77, 7, { lc: '#ffffff' }), M('add', 2, '깃발', 7, -53, 8, { bn: 1 })] });
}
function hydrant(g, x, y, s) {
  const c = g.pk(['#e63946', '#ffd400', '#1d4ed8']);
  return g.add({ x, y, s, p: { c, nz: 1 }, bb: [-9, -22, 9, 0],
    dr: p => rc(-5, -16, 10, 16, p.c) + pa('M-6 -16Q0 -24 6 -16Z', p.c) + rc(-8, -12, 4, 4, p.c) + (p.nz ? rc(4, -12, 4, 4, p.c) : '') + rc(-7, -2, 14, 2, '#4a4a4a'),
    mu: [M('color', 2, '소화전 색', 0, -10, 8, { c: g.oth(['#e63946', '#ffd400', '#1d4ed8', '#2a9d8f'], c) }), M('miss', 1, '소화전 꼭지', 6, -10, 4, { nz: 0 })] });
}
function mailbox(g, x, y, s) {
  const c = g.pk(['#1d4ed8', '#e63946', '#2a9d8f']);
  return g.add({ x, y, s, fl: g.i(2), p: { c, fu: 1 }, bb: [-9, -40, 13, 0],
    dr: p => rc(-1.5, -20, 3, 20, '#6d4c41') + rc(-8, -31, 16, 11, p.c, ' rx="4"') + (p.fu ? rc(7, -40, 1.6, 10, '#e63946', ' stroke-width=".8"') + rc(7, -40, 6, 4, '#e63946', ' stroke-width=".8"') : rc(7, -27, 10, 1.6, '#e63946', ' stroke-width=".8"')),
    mu: [M('pos', 1, '우편함 깃발', 10, -33, 6, { fu: 0 }), M('color', 2, '우편함 색', 0, -25, 8, { c: g.oth(['#1d4ed8', '#e63946', '#2a9d8f', '#ffd400'], c) })] });
}
function bench(g, x, y, s) {
  const c = g.pk(WOOD), so = g.i(3);
  return g.add({ x, y, s, p: { c, so: -1, arm: 1 }, bb: [-26, -30, 26, 0],
    dr: p => rc(-20, -10, 3, 10, '#4a4a4a') + rc(17, -10, 3, 10, '#4a4a4a') + [0, 1, 2].map(i => i === p.so ? '' : rc(-22, -28 + i * 5, 44, 3.6, p.c)).join('')
      + rc(-24, -12, 48, 4, p.c) + ln('M-24 -12V-18H-20', '#4a4a4a', 2) + (p.arm ? ln('M24 -12V-18H20', '#4a4a4a', 2) : ''),
    mu: [M('count', 1, '의자 판자', 0, -26 + so * 5, 11, { so }), M('color', 2, '의자 색', 0, -14, 14, { c: g.oth(['#a1887f', '#2a9d8f', '#e63946', '#1d4ed8', '#c49a6c'], c) }), M('miss', 1, '팔걸이', 22, -15, 5, { arm: 0 })] });
}
function fence(g, x, y, s, n) {
  const po = g.i(n), X = i => i * 11;
  return g.add({ x, y, s, p: { po: -1, c: '#fffdf5' }, bb: [-5, -26, X(n - 1) + 5, 0],
    dr: p => rc(-4, -18, X(n - 1) + 8, 3, p.c) + rc(-4, -9, X(n - 1) + 8, 3, p.c) + Array.from({ length: n }, (_, i) => i === p.po ? '' : pa(`M${X(i) - 3.5} 0V-21L${X(i)} -25L${X(i) + 3.5} -21V0Z`, p.c)).join(''),
    mu: [M('count', 2, '울타리 기둥', X(po), -13, 7, { po })] });
}
function board(g, x, y, s, ws) {
  const w = g.pk(ws || BOARDS), c = g.pk(WOOD);
  return g.add({ x, y, s, p: { t: w[0], c, ar: 1 }, bb: [-22, -42, 24, 0],
    dr: p => rc(-2, -30, 4, 30, '#6d4c41') + rc(-20, -42, 40, 15, p.c, ' rx="2"') + tx(0, -31, w[0].length > 3 ? 7.5 : 9, '#fff', p.t) + (p.ar ? pa('M20 -38l4 3.5-4 3.5z', '#fff', ' stroke-width=".8"') : ''),
    mu: [M('text', 1, '팻말 글자', 0, -35, 10, { t: w[1] }), M('miss', 1, '화살표', 21, -35, 4, { ar: 0 }), M('color', 2, '팻말 색', 0, -35, 12, { c: g.oth(['#a1887f', '#2a9d8f', '#3d5a80', '#c0392b'], c) })] });
}

/* ---------- 거리 ---------- */
function house(g, x, y, s, shop) {
  const w = 86 + g.i(16), hh = shop ? 72 : 58 + g.i(13), wall = g.pk(WALL), roof = g.pk(ROOF), nc = 2 + g.i(2);
  const dx = shop ? w / 2 - 14 : g.pk([-w / 4, 0, w / 4]), cur = g.pk(CC), wins = [];
  const rows = shop ? [-hh + 7] : hh >= 64 ? [-hh + 9, -hh + 30] : [-hh + 12];
  rows.forEach(wy => { for (let j = 0; j < nc; j++) { const wx = (j - (nc - 1) / 2) * (w / nc); if (wy + 13 > -27 && Math.abs(wx - dx) < 16) continue; wins.push([wx, wy]); } });
  if (!shop && wins.length < 2) wins.push([dx < 0 ? w / 2 - 14 : -w / 2 + 14, -26]);
  const sg = g.pk(SIGNS), aw = g.pk(CC), items = [g.pk(CC), g.pk(CC), g.pk(CC)], att = g.i(2);
  const nw = wins.length, a = g.i(nw), b = (a + 1 + g.i(nw - 1)) % nw, cc = g.i(nw), ai = 1 + g.i(4), ii = g.i(3);
  const p = { w, hh, wall, roof, wins, wo: -1, wc: -1, wx: -1, cur, cur2: g.oth(CC, cur), dc: g.pk(['#6d4c41', '#c0392b', '#3d5a80', '#2a9d8f']), kn: 1, ch: 1, sm: 0,
    att, at2: 0, shop, t: sg[0], aw, ai: -1, items, ii: -1, ac: g.oth(CC, aw), ic: g.oth(CC, items[ii]) };
  const AW = shop ? (w - 8) / 6 : 0;
  return g.add({ x, y, s, fl: 0, p, bb: [-w / 2 - 6, -hh - 30, w / 2 + 6, 0],
    dr: p => { let o = '';
      if (p.ch) o += rc(p.w / 4 - 5, -p.hh - 26, 10, 18, '#a1887f');
      if (p.sm) o += ln(`M${p.w / 4} ${-p.hh - 30}q-4 -4 0 -8q4 -4 0 -8`, '#b0bec5', 2.4);
      o += rc(-p.w / 2, -p.hh, p.w, p.hh, p.wall) + pa(`M${-p.w / 2 - 6} ${-p.hh}L0 ${-p.hh - 28}L${p.w / 2 + 6} ${-p.hh}Z`, p.roof);
      if (p.att) o += p.at2 ? rc(-4, -p.hh - 15, 8, 8, GLASS) : ci(0, -p.hh - 11, 4, GLASS);
      p.wins.forEach((q, i) => { if (i === p.wo) return; const X = q[0], Y = q[1], cu = i === p.wc ? p.cur2 : p.cur;
        o += rc(X - 6.5, Y, 13, 13, GLASS) + pa(`M${X - 6} ${Y + .7}h4q-1 6-4 9z`, cu, NS) + pa(`M${X + 6} ${Y + .7}h-4q1 6 4 9z`, cu, NS)
          + (i === p.wx ? '' : ln(`M${X} ${Y}v13M${X - 6.5} ${Y + 6.5}h13`, INK, 1)) + rc(X - 6.5, Y, 13, 13, 'none'); });
      const D = shop ? p.w / 2 - 14 : dx;
      o += rc(D - 7, -24, 14, 24, p.dc) + (p.kn ? ci(D + 4, -12, 1.4, '#ffd400', ' stroke-width=".8"') : '');
      if (p.shop) {
        o += rc(-24, -48, 48, 12, '#fff') + tx(0, -38.6, p.t.length > 4 ? 7.5 : 9.5, INK, p.t);
        for (let i = 0; i < 6; i++) o += rc(-p.w / 2 + 4 + i * AW, -33, AW, 7, i === p.ai ? p.ac : i % 2 ? '#fff' : p.aw);
        o += rc(-p.w / 2 + 8, -24, p.w - 34, 19, GLASS);
        p.items.forEach((c, i) => { const X = -p.w / 2 + 16 + i * ((p.w - 50) / 2); o += rc(X - 4, -13, 8, 8, i === p.ii ? p.ic : c, ' rx="1.5" stroke-width="1"'); });
      }
      return o; },
    mu: [M('miss', 2, '창문', wins[a][0], wins[a][1] + 6.5, 9, { wo: a }), M('color', 1, '커튼 색', wins[b][0], wins[b][1] + 6.5, 8, { wc: b }),
      M('shape', 1, '창틀', wins[cc][0], wins[cc][1] + 6.5, 8, { wx: cc }), M('color', 3, '지붕 색', 0, -hh - 10, 17, { roof: g.oth(ROOF, roof) }),
      M('miss', 2, '굴뚝', w / 4, -hh - 17, 9, { ch: 0 }), M('add', 2, '연기', w / 4, -hh - 38, 8, { sm: 1 }), M('color', 2, '문 색', shop ? w / 2 - 14 : dx, -12, 9, { dc: g.oth(['#6d4c41', '#c0392b', '#3d5a80', '#2a9d8f', '#ffd400'], p.dc) }),
      M('miss', 1, '문고리', (shop ? w / 2 - 14 : dx) + 4, -12, 4, { kn: 0 }), att ? M('shape', 1, '다락 창', 0, -hh - 11, 6, { at2: 1 }) : null,
      shop ? M('text', 1, '간판 글자', 0, -42, 12, { t: sg[1] }) : null, shop ? M('color', 1, '차양 줄', -w / 2 + 4 + (ai + .5) * AW, -29.5, 6, { ai }) : null,
      shop ? M('color', 1, '진열 상품', -w / 2 + 16 + ii * ((w - 50) / 2), -9, 6, { ii }) : null] });
}
function car(g, x, y, s) {
  const c = g.pk(['#e63946', '#1d4ed8', '#ffd400', '#2a9d8f', '#f77f00', '#7c3aed']), wr = g.i(3);
  const hub = (X, t) => ci(X, -8, 7.5, '#333') + ci(X, -8, 3.9, '#d0d0d0', ' stroke-width="1"') + (t === 0 ? dot(X, -8, 1.5, '#333') : t === 1 ? ln(`M${X - 3.4} -8h6.8M${X} -11.4v6.8`, '#333', 1.2) : ci(X, -8, 2, 'none', ' stroke-width="1"'));
  return g.add({ x, y, s, fl: g.i(2), p: { c, wr, wf: wr, hl: 1, an: 1, st: 0 }, bb: [-33, -43, 33, 0],
    dr: p => pa('M-32 -8V-18Q-32 -22 -26 -22H-16L-8 -32H12L20 -22H28Q32 -22 32 -17V-8Z', p.c) + pa('M-13 -23L-7 -30H1V-23Z', GLASS, ' stroke-width="1"') + pa('M4 -23V-30H11L17 -23Z', GLASS, ' stroke-width="1"')
      + ln('M2 -22V-10', INK, 1) + rc(5, -19, 4, 1.6, INK, NS) + (p.hl ? el(30, -17, 2.2, 2.6, '#ffd400', ' stroke-width="1"') : '') + rc(-32, -17, 2.6, 4, '#e63946', NS)
      + (p.an ? ln('M-12 -32L-18 -42', INK, 1) + dot(-18, -42, 1.3, '#e63946') : '') + (p.st ? ln('M-30 -13H30', '#fff', 2) : '') + hub(-18, p.wr) + hub(18, p.wf),
    mu: [M('shape', 1, '바퀴 휠', -18, -8, 8, { wr: (wr + 1 + g.i(2)) % 3 }), M('color', 3, '자동차 색', 0, -20, 16, { c: g.oth(['#e63946', '#1d4ed8', '#ffd400', '#2a9d8f', '#f77f00', '#7c3aed'], c) }),
      M('miss', 1, '전조등', 30, -17, 4, { hl: 0 }), M('miss', 1, '안테나', -15, -37, 6, { an: 0 }), M('add', 2, '자동차 줄무늬', 0, -13, 12, { st: 1 })] });
}
function sceneStreet(g, d) {
  const far = Array.from({ length: 8 }, (_, i) => rc(i * 52 + g.u(-8, 8), 150 - g.u(10, 60), g.u(26, 44), 120, '#dbe7ef', NS)).join('');
  const bg = rc(0, 0, W, HH, '#cfe9f7') + far + rc(0, 200, W, 24, '#e3ddd3') + ln('M0 200H400' + Array.from({ length: 10 }, (_, i) => `M${i * 40 + 20} 200v24`).join(''), '#cfc6b8', 1)
    + rc(0, 224, W, 56, '#6b6b6b') + rc(0, 222, W, 3, '#9e9e9e') + ln('M0 252H400', '#f5f5f5', 2.4).replace('/>', ' stroke-dasharray="16 12"/>');
  sun(g, g.u(30, 370), g.u(22, 34), .85);
  for (let i = 0, n = 2 + g.i(2); i < n; i++) cloud(g, 40 + i * (320 / n) + g.u(0, 40), g.u(30, 62), g.u(.7, 1));
  for (let i = 0, n = 1 + g.i(2) + 2; i < n; i++) bird(g, g.u(30, 370), g.u(14, 78), g.u(.8, 1.1), i < n - 2);
  const shop = g.i(3), xs = [70, 200, 330].map(v => v + g.u(-6, 6));
  xs.forEach((X, i) => house(g, X, 200, i === 1 ? 1 : .95, i === shop));
  const gaps = g.sh([135, 265]);
  (g.ch(.5) ? tree : pine)(g, gaps[0], 205, .8);
  lamp(g, gaps[1], 206, .9);
  const non = [0, 1, 2].filter(i => i !== shop);
  flowers(g, xs[non[0]] + g.pk([-30, 30]), 207, .9);
  if (d >= 1) flowers(g, xs[non[1]] + g.pk([-30, 30]), 207, .9);
  const slots = g.sh([24, 66, 108, 150, 192, 234, 276, 318, 360]), gr = [];
  gr.push([212, X => hydrant(g, X, 212, .9)]);
  if (d >= 1) gr.push([212, X => mailbox(g, X, 212, .9)]);
  for (let i = 0; i < 1 + d; i++) gr.push([218 + i, X => person(g, X, 218, .85)]);
  gr.push([216, X => cat(g, X, 216, .8)]);
  if (d >= 2) gr.push([217, X => dog(g, X, 217, .85)]);
  gr.sort((a, b) => a[0] - b[0]).forEach((q, i) => q[1](slots[i] + g.u(-6, 6)));
  const cx = g.sh([70, 200, 330]);
  car(g, cx[0] + g.u(-20, 20), 262, 1.1);
  if (d >= 1) car(g, cx[1] + g.u(-20, 20), 274, 1.1);
  return bg;
}

/* ---------- 실내 공용 ---------- */
const CDOT = [[-38, -22], [-32, -10], [-38, 2], [-31, 14], [-37, 26]];
function iwin(g, x, y, s) {
  const cc = g.pk(CC), cp = g.i(3);
  const cur = (sd, pt, c) => { const S = v => f(v * sd); let o = pa(`M${S(-44)} -36H${S(-26)}Q${S(-30)} -8 ${S(-24)} 4Q${S(-30)} 20 ${S(-40)} 38H${S(-44)}Z`, c);
    if (pt === 1) CDOT.forEach(q => { o += dot(q[0] * sd, q[1], 1.8, '#fff'); });
    if (pt === 2) o += ln(`M${S(-40)} -36V36M${S(-34)} -36V24M${S(-29)} -34V-6`, '#fff', 1.6);
    return o; };
  return g.add({ x, y, s, p: { cc, cp, cr: cp, tb: 1, dv: 1, pot: 0, pc: g.pk(CC) }, bb: [-48, -40, 48, 36],
    dr: p => rc(-38, -30, 76, 60, '#fff') + rc(-33, -25, 66, 50, GLASS) + el(-12, -12, 9, 3.5, '#fff', NS) + el(14, 6, 7, 3, '#fff', NS)
      + (p.dv ? rc(-1.5, -25, 3, 50, '#fff', NS) + rc(-33, -1.5, 66, 3, '#fff', NS) : '') + rc(-42, 30, 84, 5, '#fff')
      + (p.pot ? rc(14, 21, 11, 9, p.pc) + ci(19.5, 16, 5, '#43a047') : '')
      + cur(1, p.cp, p.cc) + cur(-1, p.cr, p.cc) + (p.tb ? rc(-33, 1, 7, 3, '#ffd400', ' stroke-width="1"') : '') + rc(33 - 7, 1, 7, 3, '#ffd400', ' stroke-width="1"') + ln('M-48 -37H48', '#6d4c41', 2.6),
    mu: [M('shape', 2, '커튼 무늬', 35, 6, 10, { cr: (cp + 1 + g.i(2)) % 3 }), M('miss', 1, '커튼 끈', -29, 2.5, 5, { tb: 0 }), M('shape', 1, '창살', 0, 0, 9, { dv: 0 }), M('add', 2, '화분', 19, 22, 8, { pot: 1 })] });
}
function frame(g, x, y, s) {
  const fc = g.pk(['#6d4c41', '#2b2b2b', '#c49a6c', '#e63946', '#1d4ed8']), hc = g.pk(ROOF);
  return g.add({ x, y, s, p: { fc, sun: 1, hc, cl: 0, rot: 0 }, bb: [-29, -23, 29, 23],
    dr: p => rc(-27, -21, 54, 42, p.fc) + rc(-22, -16, 44, 32, '#e3f2fd', ' stroke-width="1"') + pa('M-22 16V6Q-10 -4 2 6Q12 0 22 8V16Z', '#81c784', ' stroke-width="1"')
      + (p.sun ? dot(13, -7, 4, '#ffd400') : '') + (p.cl ? el(-10, -8, 6, 2.4, '#fff', NS) : '') + rc(-9, 2, 9, 7, '#fff', ' stroke-width=".8"') + pa('M-10.5 2L-4.5 -3L1.5 2Z', p.hc, ' stroke-width=".8"'),
    mu: [M('miss', 1, '그림 속 해', 13, -7, 5, { sun: 0 }), M('color', 2, '액자 색', 0, 0, 20, { fc: g.oth(['#6d4c41', '#2b2b2b', '#c49a6c', '#e63946', '#1d4ed8'], fc) }),
      M('pos', 2, '액자 기울기', 0, 0, 20, { rot: g.pk([-6, 6]) }), M('color', 1, '그림 속 지붕', -4.5, -.5, 4, { hc: g.oth(ROOF, hc) }), M('add', 1, '그림 속 구름', -10, -8, 6, { cl: 1 })] });
}
function clock(g, x, y, s) {
  const hh = 1 + g.i(12), mm = 5 * g.i(12), c = g.pk(CC);
  const hand = (a, L) => `M0 0L${f(Math.sin(a) * L)} ${f(-Math.cos(a) * L)}`;
  const pos = g.ch(.5) ? { hh: (hh + 2 + g.i(7)) % 12 || 12 } : { mm: (mm + 15 + 5 * g.i(6)) % 60 };
  return g.add({ x, y, s, p: { hh, mm, c, sq: 0 }, bb: [-17, -17, 17, 17],
    dr: p => (p.sq ? rc(-14, -14, 28, 28, '#fff', ` rx="4" stroke="${p.c}" stroke-width="3"`) : ci(0, 0, 14, '#fff', ` stroke="${p.c}" stroke-width="3"`))
      + dot(0, -10.5, 1.2, INK) + dot(10.5, 0, 1.2, INK) + dot(0, 10.5, 1.2, INK) + dot(-10.5, 0, 1.2, INK)
      + ln(hand(((p.hh % 12) + p.mm / 60) * Math.PI / 6, 6.5), INK, 2.2) + ln(hand(p.mm * Math.PI / 30, 10), INK, 1.3) + dot(0, 0, 1.6, INK),
    mu: [M('pos', 1, '시계 바늘', 0, 0, 12, pos), M('shape', 2, '시계 모양', 0, 0, 15, { sq: 1 }), M('color', 2, '시계 테', 0, 0, 15, { c: g.oth(CC, c) })] });
}
function plant(g, x, y, s) {
  const pc = g.pk(['#e07a5f', '#1d4ed8', '#fff', '#ffd400', '#7c3aed']), n = 5 + g.i(2), lv = Array.from({ length: n }, (_, i) => -160 + i * (140 / (n - 1)) + g.u(-6, 6));
  const tip = (a, L) => [Math.cos(a * Math.PI / 180) * L, -18 + Math.sin(a * Math.PI / 180) * L], lo = g.i(n), ps = g.i(2);
  return g.add({ x, y, s, fl: g.i(2), p: { pc, lv, lo: -1, ps }, bb: [-26, -46, 26, 0],
    dr: p => p.lv.map((a, i) => { if (i === p.lo) return ''; const t = tip(a, 24), m = tip(a, 12), q1 = tip(a + 22, 13), q2 = tip(a - 22, 13); void m;
      return pa(`M0 -18Q${f(q1[0])} ${f(q1[1])} ${f(t[0])} ${f(t[1])}Q${f(q2[0])} ${f(q2[1])} 0 -18Z`, '#43a047', ' stroke-width="1"'); }).join('')
      + pa('M-10 -18H10L7 0H-7Z', p.pc) + (p.ps ? ln('M-9 -12H9', p.pc === '#fff' ? '#e63946' : '#fff', 2) : ''),
    mu: [M('miss', 1, '잎', tip(lv[lo], 16)[0], tip(lv[lo], 16)[1], 6, { lo }), M('color', 2, '화분 색', 0, -8, 8, { pc: g.oth(['#e07a5f', '#1d4ed8', '#fff', '#ffd400', '#7c3aed'], pc) }),
      M(ps ? 'miss' : 'add', 1, '화분 줄', 0, -12, 6, { ps: 1 - ps })] });
}
const ITEM = (t, X, c) => t === 0 ? rc(X - 5, -12, 10, 12, c, ' rx="2"') + rc(X - 5.5, -14.5, 11, 3, '#6d4c41') + rc(X - 3, -8, 6, 4, '#fff', NS)
  : t === 1 ? ci(X, -5.5, 5.5, c) + ln(`M${X - 5} -5.5h10`, '#fff', 1.4)
  : t === 2 ? rc(X - 6, -10, 12, 10, c) + ln(`M${X} -10v10`, '#fff', 1.2)
  : t === 3 ? pa(`M${X - 5} -14h10q0 7-5 8q-5-1-5-8z`, c) + rc(X - 1, -6, 2, 3, c) + rc(X - 4, -3, 8, 3, c)
  : rc(X - 4, -6, 8, 6, '#e07a5f') + rc(X - 2.2, -16, 4.4, 10, c, ' rx="2.2"');
function wshelf(g, x, y, s, types) {
  const n = 3 + g.i(2), X = i => (i - (n - 1) / 2) * 16, it = Array.from({ length: n }, () => [g.pk(types || [0, 1, 2, 3, 4]), g.pk(CC)]), a = g.i(n), b = (a + 1 + g.i(n - 1)) % n;
  return g.add({ x, y, s, p: { it, io: -1, ix: -1, ixc: g.oth(CC, it[b][1]) }, bb: [X(0) - 9, -18, X(n - 1) + 9, 9],
    dr: p => p.it.map((q, i) => i === p.io ? '' : ITEM(q[0], X(i), i === p.ix ? p.ixc : q[1])).join('') + rc(X(0) - 9, 0, X(n - 1) - X(0) + 18, 3.5, '#8d6e63') + pa(`M${X(0)} 3.5v5l4-5z`, '#6d4c41') + pa(`M${X(n - 1)} 3.5v5l-4-5z`, '#6d4c41'),
    mu: [M('miss', 1, '선반 소품', X(a), -7, 7, { io: a }), M('color', 1, '소품 색', X(b), -7, 7, { ix: b })] });
}

/* ---------- 거실 ---------- */
function sofa(g, x, y, s) {
  const c = g.pk(['#e07a5f', '#3d5a80', '#2a9d8f', '#8e6c8a', '#c49a6c', '#546e7a']), n = 2 + g.i(2), cu = Array.from({ length: n }, () => g.pk(CC)), X = i => (i - (n - 1) / 2) * 32, a = g.i(n), b = (a + 1 + g.i(n - 1)) % n;
  return g.add({ x, y, s, p: { c, cu, co: -1, cx: -1, cxc: g.oth(CC, cu[b]), lg: 1 }, bb: [-62, -50, 62, 0],
    dr: p => rc(-50, -6, 5, 6, '#5d4037') + (p.lg ? rc(45, -6, 5, 6, '#5d4037') : '') + rc(-54, -50, 108, 30, p.c, ' rx="8"')
      + p.cu.map((c0, i) => i === p.co ? '' : rc(X(i) - 13, -46, 26, 22, i === p.cx ? p.cxc : c0, ' rx="5"')).join('')
      + rc(-56, -26, 112, 20, p.c, ' rx="5"') + rc(-62, -36, 14, 30, p.c, ' rx="6"') + rc(48, -36, 14, 30, p.c, ' rx="6"'),
    mu: [M('miss', 2, '쿠션', X(a), -36, 11, { co: a }), M('color', 2, '쿠션 색', X(b), -36, 11, { cx: b }),
      M('color', 3, '소파 색', 0, -16, 16, { c: g.oth(['#e07a5f', '#3d5a80', '#2a9d8f', '#8e6c8a', '#c49a6c', '#546e7a'], c) }), M('miss', 1, '소파 다리', 47.5, -3, 5, { lg: 0 })] });
}
function bookcase(g, x, y, s) {
  const books = [-66, -34, -4].map(yb => { const r = []; let X = -29; while (X < 22) { const w = 5 + g.i(4), hh = 16 + g.i(10); r.push([X, w, hh, g.pk(CC)]); X += w + .6; } return r; });
  const sh = g.i(3), bi = g.i(books[sh].length), s2 = (sh + 1 + g.i(2)) % 3, b2 = g.i(books[s2].length), YB = [-66, -34, -4];
  const bc = (S, i) => { const q = books[S][i]; return [q[0] + q[1] / 2, YB[S] - q[2] / 2]; };
  return g.add({ x, y, s, p: { books, bs: -1, bi: -1, cs: -1, ci: -1, cc: g.oth(CC, books[s2][b2][3]), tv: 1, tc: g.pk(CC) }, bb: [-35, -118, 35, 0],
    dr: p => rc(-35, -100, 70, 100, '#a1887f') + rc(-31, -96, 62, 92, '#6d4c41') + rc(-31, -66, 62, 3, '#a1887f') + rc(-31, -34, 62, 3, '#a1887f')
      + p.books.map((r, S) => r.map((q, i) => S === p.bs && i === p.bi ? '' : rc(q[0], YB[S] - q[2], q[1], q[2], S === p.cs && i === p.ci ? p.cc : q[3], ' stroke-width="1"')).join('')).join('')
      + (p.tv ? pa('M10 -100Q4 -108 9 -114H17Q22 -108 16 -100Z', p.tc) + ln('M13 -114V-118', '#2e7d32', 1.2) : ''),
    mu: [M('miss', 1, '책', bc(sh, bi)[0], bc(sh, bi)[1], 6, { bs: sh, bi }), M('color', 1, '책 색', bc(s2, b2)[0], bc(s2, b2)[1], 6, { cs: s2, ci: b2 }), M('miss', 2, '꽃병', 13, -108, 8, { tv: 0 })] });
}
function flamp(g, x, y, s) {
  const sh = g.i(2), c = g.pk(['#ffd400', '#fff3e0', '#ec4899', '#4fc3f7', '#8bc34a']);
  return g.add({ x, y, s, fl: g.i(2), p: { sh, c, ch: 1 }, bb: [-15, -101, 15, 0],
    dr: p => el(0, -2, 10, 2.5, '#4a4a4a') + rc(-1.5, -80, 3, 78, '#4a4a4a') + (p.sh ? pa('M-14 -78Q-14 -100 0 -100Q14 -100 14 -78Z', p.c) : pa('M-14 -78L-9 -98H9L14 -78Z', p.c))
      + (p.ch ? ln('M6 -78V-68', '#888', 1) + dot(6, -67, 1.6, '#ffd400') : ''),
    mu: [M('shape', 2, '전등갓 모양', 0, -88, 12, { sh: 1 - sh }), M('color', 2, '전등갓 색', 0, -88, 12, { c: g.oth(['#ffd400', '#fff3e0', '#ec4899', '#4fc3f7', '#8bc34a'], c) }), M('miss', 1, '전등 줄', 6, -71, 5, { ch: 0 })] });
}
function rug(g, x, y, s) {
  const c = g.pk(['#e07a5f', '#3d5a80', '#8e6c8a', '#2a9d8f']), c2 = g.pk(['#fff3e0', '#ffd400', '#f2c4c4']), si = g.i(5);
  return g.add({ x, y, s, p: { c, c2, si: -1, sc: g.oth(CC, c2), fr: 1 }, bb: [-76, -13, 76, 13],
    dr: p => rc(-70, -12, 140, 24, p.c, ' rx="3"') + [0, 1, 2, 3, 4].map(i => rc(-56 + i * 26, -12, 8, 24, i === p.si ? p.sc : p.c2, NS)).join('') + rc(-70, -12, 140, 24, 'none', ' rx="3"')
      + ln('M-70 -9h-5M-70 -3h-5M-70 3h-5M-70 9h-5', INK, 1) + (p.fr ? ln('M70 -9h5M70 -3h5M70 3h5M70 9h5', INK, 1) : ''),
    mu: [M('color', 2, '러그 줄', -52 + si * 26, 0, 9, { si }), M('miss', 1, '러그 술', 72.5, 0, 7, { fr: 0 })] });
}
function table(g, x, y, s) {
  const cc = g.pk(CC), fc = g.pk(FLW), vc = g.pk(['#4fc3f7', '#e07a5f', '#fff', '#7c3aed']), st = g.i(2);
  return g.add({ x, y, s, p: { cc, fc, vc, hd: 1, st }, bb: [-30, -54, 30, 0],
    dr: p => rc(-26, -22, 3, 22, '#6d4c41') + rc(23, -22, 3, 22, '#6d4c41') + rc(-30, -26, 60, 5, '#8d6e63')
      + rc(-19, -35, 10, 9, p.cc, ' rx="2"') + (p.hd ? ln('M-9 -33Q-5 -31 -9 -28', INK, 1.5) : '') + (p.st ? ln('M-16 -38q-2 -3 0 -6M-12 -38q-2 -3 0 -6', '#9e9e9e', 1) : '')
      + pa('M8 -26Q5 -32 9 -36H15Q19 -32 16 -26Z', p.vc) + ln('M12 -36V-46', '#2e7d32', 1.2) + ci(12, -48, 3.6, p.fc) + dot(12, -48, 1.2, '#f4a300'),
    mu: [M('miss', 1, '컵 손잡이', -8, -31, 4, { hd: 0 }), M(st ? 'miss' : 'add', 1, '김', -14, -41, 5, { st: 1 - st }), M('color', 1, '탁자 꽃', 12, -48, 5, { fc: g.oth(FLW, fc) }),
      M('color', 1, '컵 색', -14, -31, 6, { cc: g.oth(CC, cc) })] });
}
function sceneLiving(g, d) {
  const wall = g.pk(WALL), side = g.i(2), L = v => side ? W - v : v;
  let bg = rc(0, 0, W, 205, wall);
  const pat = g.i(2);
  for (let i = 0; i < 20; i++) bg += pat ? rc(i * 20 + 8, 0, 4, 200, 'rgba(255,255,255,.35)', NS) : dot(i * 20 + 10, 30 + (i % 2) * 40, 2, 'rgba(255,255,255,.5)') + dot(i * 20 + 10, 110 + (i % 2) * 40, 2, 'rgba(255,255,255,.5)');
  bg += rc(0, 200, W, 7, '#fff', NS) + rc(0, 207, W, 73, '#c8a27a', NS) + ln('M0 230H400M0 256H400' + [40, 130, 220, 310].map(v => `M${v} 207v23M${v + 45} 230v26M${v} 256v24`).join(''), '#b08a62', 1);
  iwin(g, L(78), 82, .95);
  clock(g, L(g.u(150, 175)), g.u(30, 42), .9);
  frame(g, L(g.u(225, 250)), g.u(62, 78), 1);
  if (d >= 1) frame(g, L(g.u(165, 180)), g.u(100, 112), .75);
  wshelf(g, L(g.u(250, 262)), 128, .85);
  bookcase(g, L(350), 212, .95);
  rug(g, L(195), 252, .9);
  const sx = L(185 + g.u(-8, 8));
  flamp(g, side ? sx + 84 : sx - 84, 222, .9);
  sofa(g, sx, 222, 1);
  if (g.ch(.6)) cat(g, sx + g.pk([-30, 30]), 197, .75);
  plant(g, L(g.pk([20, 22])), 236, .9);
  table(g, L(195 + g.u(-14, 14)), 270, .9);
  if (d >= 1) dog(g, L(300), 272, .85); else cat(g, L(300), 272, .75);
  if (d >= 2) plant(g, L(265), 128 - 3.5 * .85 - .5, .5);
  bug(g, L(g.u(130, 280)), g.u(140, 180), 1);
  return bg;
}

/* ---------- 주방 ---------- */
function cabinets(g, x, y, s, n, hh, kpos) {
  const c = g.pk(['#fff', '#cfe3f0', '#d9e8c6', '#f7e6b5', '#e8dcf2']), ko = g.i(n), ks = (ko + 1 + g.i(n - 1)) % n, X = i => i * 30;
  return g.add({ x, y, s, p: { c, ko: -1, ks: -1 }, bb: [-1, -1, X(n), hh + 1],
    dr: p => Array.from({ length: n }, (_, i) => { const kx = X(i) + (i % 2 ? 6 : 24), ky = kpos ? 8 : hh - 8;
      return rc(X(i), 0, 30, hh, p.c) + rc(X(i) + 4, 4, 22, hh - 8, 'none', ' stroke-width=".8"') + (i === p.ko ? '' : i === p.ks ? rc(kx - 1, ky - 4, 2, 8, '#9e9e9e', ' stroke-width=".8"') : ci(kx, ky, 2, '#9e9e9e', ' stroke-width=".8"')); }).join(''),
    mu: [M('miss', 1, '손잡이', X(ko) + (ko % 2 ? 6 : 24), kpos ? 8 : hh - 8, 4, { ko }), M('shape', 1, '손잡이 모양', X(ks) + (ks % 2 ? 6 : 24), kpos ? 8 : hh - 8, 5, { ks })] });
}
function fridge(g, x, y, s) {
  const mg = [[-14, -128, g.pk(CC)], [6, -136, g.pk(CC)], [-2, -118, g.pk(CC)]], a = g.i(3), b = (a + 1 + g.i(2)) % 3;
  return g.add({ x, y, s, p: { mg, mo: -1, mx: -1, mc: g.oth(CC, mg[b][2]), nl: 3, hs: 0, nt: 1 }, bb: [-28, -151, 28, 0],
    dr: p => rc(-27, -150, 54, 150, '#e8eef2', ' rx="5"') + ln('M-27 -102H27', INK, 1.3) + rc(17, -142, 3.5, 30, '#9e9e9e') + rc(17, -92, 3.5, p.hs ? 14 : 30, '#9e9e9e')
      + (p.nt ? rc(-20, -95, 20, 24, '#fff59d', ' stroke-width="1"') + Array.from({ length: p.nl }, (_, i) => ln(`M-17 ${-89 + i * 5}h14`, '#9e9e9e', 1)).join('') + dot(-10, -94, 2.2, '#e63946') : '')
      + p.mg.map((q, i) => i === p.mo ? '' : ci(q[0], q[1], 3.4, i === p.mx ? p.mc : q[2], ' stroke-width="1"')).join(''),
    mu: [M('miss', 1, '자석', mg[a][0], mg[a][1], 5, { mo: a }), M('color', 1, '자석 색', mg[b][0], mg[b][1], 5, { mx: b }), M('count', 1, '메모 줄', -10, -82, 8, { nl: 2 }), M('size', 2, '아래 손잡이', 18.7, -80, 9, { hs: 1 })] });
}
function stove(g, x, y, s) {
  const pc = g.pk(['#e63946', '#1d4ed8', '#2a9d8f', '#f77f00', '#9e9e9e']), kc = g.pk(['#ffd400', '#e63946', '#4fc3f7', '#fff']), st = g.i(2);
  return g.add({ x, y, s, p: { pc, kc, kn: 4, lk: 1, st, sp: 1 }, bb: [-30, -122, 30, 0],
    dr: p => rc(-30, -80, 60, 80, '#e0e0e0') + rc(-30, -80, 60, 11, '#bdbdbd') + Array.from({ length: p.kn }, (_, i) => ci(-18 + i * 12, -74.5, 2.6, '#4a4a4a', ' stroke-width=".8"')).join('')
      + rc(-22, -60, 44, 32, '#4a4a4a', ' rx="3"') + rc(-18, -65, 36, 3, '#9e9e9e')
      + rc(-20, -99, 26, 19, p.pc, ' rx="3"') + rc(-24, -95, 4, 3, p.pc) + rc(6, -95, 4, 3, p.pc) + pa('M-21 -99Q-7 -108 7 -99Z', p.pc) + (p.lk ? ci(-7, -105, 2, '#4a4a4a', ' stroke-width=".8"') : '')
      + (p.st ? ln('M-12 -110q-3-4 0-8M-3 -110q-3-4 0-8', '#9e9e9e', 1.3) : '')
      + pa('M12 -80Q11 -96 19 -96Q27 -96 26 -80Z', p.kc) + ln('M16 -95Q19 -101 22 -95', INK, 1.2) + (p.sp ? pa('M12 -88L6 -93L7 -95L13 -91Z', p.kc, ' stroke-width="1"') : ''),
    mu: [M('count', 1, '가스레인지 손잡이', 18, -74.5, 5, { kn: 3 }), M('color', 2, '냄비 색', -7, -90, 10, { pc: g.oth(['#e63946', '#1d4ed8', '#2a9d8f', '#f77f00', '#9e9e9e'], pc) }),
      M('miss', 1, '냄비 뚜껑 꼭지', -7, -105, 4, { lk: 0 }), M(st ? 'miss' : 'add', 1, '김', -7, -114, 7, { st: 1 - st }), M('color', 2, '주전자 색', 19, -88, 8, { kc: g.oth(['#ffd400', '#e63946', '#4fc3f7', '#fff'], kc) }),
      M('miss', 1, '주전자 주둥이', 9, -91, 4, { sp: 0 })] });
}
const FRT = (t, X, c) => t === 0 ? ci(X, -14, 6, c) + ln(`M${X} -20q1-3 3-3`, '#43a047', 1.4) : t === 1 ? ci(X, -15, 6.5, c) + dot(X + 1, -20, 1, '#43a047') : t === 2 ? pa(`M${X - 9} -14Q${X} -5 ${X + 9} -16Q${X + 2} -10 ${X - 9} -14Z`, c) : [[-2.5, -12], [2.5, -12], [0, -16], [-3, -17], [3, -17]].map(q => ci(X + q[0], q[1], 2.6, c, ' stroke-width=".8"')).join('');
function fbowl(g, x, y, s) {
  const kinds = g.sh([0, 1, 2, 3]).slice(0, 3), base = ['#e63946', '#f77f00', '#ffd400', '#7c3aed'], fr = kinds.map(k => [k, base[k]]), a = g.i(3), b = (a + 1 + g.i(2)) % 3, bc = g.pk(['#4fc3f7', '#fff', '#e07a5f', '#8bc34a']);
  const X = i => (i - 1) * 11;
  return g.add({ x, y, s, p: { fr, fo: -1, fx: -1, fc: g.oth(['#e63946', '#f77f00', '#ffd400', '#7c3aed', '#8bc34a'], fr[b][1]), bc }, bb: [-21, -24, 21, 0],
    dr: p => p.fr.map((q, i) => i === p.fo ? '' : FRT(q[0], X(i), i === p.fx ? p.fc : q[1])).join('') + pa('M-20 -10Q-18 0 0 0Q18 0 20 -10Z', p.bc),
    mu: [M('miss', 1, '과일', X(a), -15, 6, { fo: a }), M('color', 1, '과일 색', X(b), -15, 6, { fx: b }), M('color', 2, '그릇 색', 0, -5, 8, { bc: g.oth(['#4fc3f7', '#fff', '#e07a5f', '#8bc34a'], bc) })] });
}
const UT = (t, X) => { const hd = rc(X - 1.2, 4, 2.4, 18, '#8d6e63', ' stroke-width=".8"');
  return hd + (t === 0 ? el(X, 28, 4, 6, '#bdbdbd') : t === 1 ? pa(`M${X - 4} 22h8v6q0 3-3 3v6h-2v-6q-3 0-3-3z`, '#bdbdbd', ' stroke-width=".9"') + ln(`M${X - 1.4} 22v5M${X + 1.4} 22v5`, INK, .7)
    : t === 2 ? rc(X - 4.5, 22, 9, 11, '#4a4a4a', ' rx="1.5"') : ci(X, 30, 5.5, '#bdbdbd')); };
function utensils(g, x, y, s) {
  const n = 4, ts = Array.from({ length: n }, () => g.i(4)), X = i => (i - (n - 1) / 2) * 14, a = g.i(n), b = (a + 1 + g.i(n - 1)) % n;
  return g.add({ x, y, s, p: { ts, us: -1, ut: (ts[a] + 1 + g.i(3)) % 4, uo: -1 }, bb: [X(0) - 8, -2, X(n - 1) + 8, 38],
    dr: p => rc(X(0) - 8, 0, X(n - 1) - X(0) + 16, 3, '#9e9e9e') + p.ts.map((t, i) => i === p.uo ? '' : ln(`M${X(i)} 3v2`, INK, 1) + UT(i === p.us ? p.ut : t, X(i))).join(''),
    mu: [M('shape', 1, '조리도구', X(a), 26, 7, { us: a }), M('miss', 1, '조리도구', X(b), 20, 7, { uo: b })] });
}
function calendar(g, x, y, s) {
  const d = 1 + g.i(28), hc = g.pk(['#e63946', '#1d4ed8', '#2a9d8f']), alt = String(d % 10 === 9 ? d - 1 : d + 1);
  return g.add({ x, y, s, p: { t: String(d), hc }, bb: [-15, -20, 15, 16],
    dr: p => rc(-14, -18, 28, 32, '#fff') + rc(-14, -18, 28, 8, p.hc) + dot(-7, -18, 1.4, INK) + dot(7, -18, 1.4, INK) + tx(0, 9, 14, INK, p.t),
    mu: [M('text', 1, '달력 숫자', 0, 3, 9, { t: alt }), M('color', 2, '달력 색', 0, -14, 9, { hc: g.oth(['#e63946', '#1d4ed8', '#2a9d8f', '#7c3aed'], hc) })] });
}
function sceneKitchen(g, d) {
  const wall = g.pk(WALL), side = g.i(2), L = v => side ? W - v : v;
  let bg = rc(0, 0, W, 250, wall) + rc(0, 112, W, 54, '#fffdf7', NS);
  let tl = ''; for (let i = 1; i < 25; i++) tl += `M${i * 16} 112v54`; for (let j = 1; j < 4; j++) tl += `M0 ${112 + j * 13.5}H400`;
  bg += ln(tl, '#e6dcc4', 1) + rc(0, 250, W, 30, '#ece6dc', NS);
  for (let i = 0; i < 20; i++) bg += rc(i * 20 + (i % 2 ? 0 : 0), 250 + (i % 2) * 15, 20, 15, '#cfc6b8', NS);
  bg += rc(0, 166, W, 7, '#8d6e63');
  const CL = (x0, n) => side ? W - (x0 + 30 * n) : x0;
  cabinets(g, CL(6, 3), 8, 1, 3, 46, 0);
  iwin(g, L(178), 58, .8);
  clock(g, L(g.u(246, 256)), 34, .85);
  if (d >= 1) calendar(g, L(g.u(290, 300)), 80, .9);
  utensils(g, L(g.u(238, 250)), 108, .85);
  wshelf(g, L(60), 140, .85, [0, 0, 1, 2, 3, 4]);
  cabinets(g, CL(4, 4), 174, 1, 4, 72, 1);
  cabinets(g, CL(184, d >= 2 ? 5 : 4), 174, 1, d >= 2 ? 5 : 4, 72, 1);
  fridge(g, L(362), 250, 1);
  stove(g, L(154), 250, 1);
  fbowl(g, L(g.u(248, 262)), 166, .95);
  plant(g, L(g.u(118, 124)), 166, .75);
  if (d >= 2) wshelf(g, L(178), 108 - 1, .7, [0, 1, 4]);
  cat(g, L(g.u(110, 140)), 278, .75);
  bug(g, L(g.u(120, 300)), g.u(96, 104), 1);
  return bg;
}

/* ---------- 공원 ---------- */
function kite(g, x, y, s) {
  const c1 = g.pk(CC), c2 = g.oth(CC, c1), nb = 3 + g.i(2);
  return g.add({ x, y, s, p: { c1, c2, nb }, bb: [-14, -18, 16, 64],
    dr: p => ln('M0 16Q6 34 0 46Q-6 56 2 64', INK, .9) + pa('M0 -18L13 0L0 16Z', p.c1) + pa('M0 -18L-13 0L0 16Z', p.c2) + ln('M-13 0H13M0 -18V16', INK, .8)
      + Array.from({ length: p.nb }, (_, i) => { const yy = 22 + i * 10, xx = i % 2 ? -3 : 3; return pa(`M${xx - 4} ${yy - 2.5}L${xx} ${yy}L${xx - 4} ${yy + 2.5}ZM${xx + 4} ${yy - 2.5}L${xx} ${yy}L${xx + 4} ${yy + 2.5}Z`, i % 2 ? p.c1 : p.c2, ' stroke-width=".8"'); }).join(''),
    mu: [M('count', 1, '연 꼬리 리본', (nb - 1) % 2 ? -3 : 3, 22 + (nb - 1) * 10, 6, { nb: nb - 1 }), M('color', 2, '연 색', 6, 0, 9, { c1: g.oth(CC.filter(v => v !== c2), c1) })] });
}
function pond(g, x, y, s) {
  const lf = g.pk(['#ec4899', '#fff', '#ffd400']);
  return g.add({ x, y, s, p: { lf, rd: 3, lp: 1 }, bb: [-62, -26, 62, 17],
    dr: p => el(0, 0, 60, 16, '#7ec8e3') + ln('M-30 -2h14M8 6h18', '#b3e5fc', 1.4) + Array.from({ length: p.rd }, (_, i) => ln(`M${-52 + i * 5} 2V-16`, '#558b2f', 1.4) + el(-52 + i * 5, -17, 1.8, 4.5, '#6d4c41', NS)).join('')
      + (p.lp ? el(34, 4, 9, 3.5, '#43a047', ' stroke-width="1"') + ci(34, 2, 2.6, p.lf, ' stroke-width=".8"') : ''),
    mu: [M('count', 1, '부들', -42, -10, 7, { rd: 2 }), M('color', 1, '연꽃 색', 34, 2, 5, { lf: g.oth(['#ec4899', '#fff', '#ffd400', '#7c3aed'], lf) }), M('miss', 2, '연잎', 34, 3, 9, { lp: 0 })] });
}
function duck(g, x, y, s) {
  const c = g.pk(['#ffd400', '#fff', '#a1887f']);
  return g.add({ x, y, s, fl: g.i(2), p: { c, bk: '#f77f00', wg: 1 }, bb: [-11, -17, 15, 1],
    dr: p => el(0, -4, 10, 5.5, p.c) + ci(7, -11, 4.5, p.c) + pa('M11 -12l4.5 1.2-4.5 1.6z', p.bk, ' stroke-width=".8"') + dot(8, -12, .9, INK) + (p.wg ? pa('M-5 -6q4 -4 8 0', 'none', ' stroke-width="1"') : ''),
    mu: [M('color', 1, '오리 부리', 13, -11, 4, { bk: '#e63946' }), M('color', 2, '오리 색', 0, -6, 8, { c: g.oth(['#ffd400', '#fff', '#a1887f'], c) }), M('miss', 1, '오리 날개', -1, -6, 5, { wg: 0 })] });
}
function scenePark(g, d) {
  let bg = rc(0, 0, W, HH, '#cdeefd') + el(80, 182, 150, 40, '#a5d6a7', NS) + el(320, 186, 160, 46, '#8fcf92', NS) + rc(0, 176, W, 104, '#9ccc65', NS)
    + pa(`M${150 + g.u(-20, 20)} 280Q190 230 200 205Q206 190 250 178L262 178Q232 194 232 210Q228 240 262 280Z`, '#efe2c4', NS);
  for (let i = 0; i < 26; i++) bg += ln(`M${(i * 37) % 400 + 5} ${190 + (i * 53) % 85}l2-5l2 5`, '#7cb342', 1);
  sun(g, g.u(30, 370), g.u(24, 36), .85);
  for (let i = 0, n = 2 + g.i(2); i < n; i++) cloud(g, 40 + i * (320 / n) + g.u(0, 40), g.u(30, 70), g.u(.7, 1));
  for (let i = 0, n = 1 + g.i(2) + 2; i < n; i++) bird(g, g.u(30, 370), g.u(16, 90), g.u(.8, 1.1), i < n - 2);
  const ks = g.ch(.5);
  kite(g, ks ? g.u(250, 360) : g.u(40, 140), g.u(56, 80), .95);
  const tx_ = g.sh([30, 95, 300, 370]);
  for (let i = 0; i < 3; i++) (g.ch(.6) ? tree : pine)(g, tx_[i] + g.u(-8, 8), 184 + g.u(0, 8), g.u(.85, 1.05));
  if (d >= 1) fence(g, g.u(110, 140), 196, .9, 6);
  const pr = g.ch(.5), PL = v => pr ? v : W - v;
  lamp(g, PL(g.u(120, 140)), 212, .85);
  const px = PL(g.u(300, 318));
  pond(g, px, 240, .9);
  duck(g, px - 20, 242, .8); duck(g, px + 18, 246, .8);
  const xa = pr ? [12, 240] : [160, 388];
  const rA = [[52, X => bench(g, X, 226, 1)], [44, X => board(g, X, 230, .9)]];
  const pA = pack(g, rA.map(q => q[0]), xa[0], xa[1]); rA.forEach((q, i) => q[1](pA[i]));
  const rB = [[34, X => person(g, X, 256, .85, { bal: 1 })], [42, X => dog(g, X, 262, .85)], [58, X => flowers(g, X, 262, .9)]];
  if (d >= 1) rB.push([30, X => person(g, X, 258, .85)]);
  const pB = pack(g, rB.map(q => q[0]), xa[0], xa[1] + 10); rB.forEach((q, i) => q[1](pB[i]));
  const rC = []; if (d >= 1) rC.push([54, X => flowers(g, X, 276, .8)]); if (d >= 2) rC.push([30, X => cat(g, X, 278, .75)]);
  const pC = pack(g, rC.map(q => q[0]), 60, 340); rC.forEach((q, i) => q[1](pC[i]));
  bfly(g, g.u(160, 240), g.u(150, 190), 1, true);
  bfly(g, g.u(40, 360), g.u(130, 200), 1, false);
  return bg;
}

/* ---------- 바닷가 ---------- */
function boat(g, x, y, s) {
  const c = g.pk(['#e63946', '#1d4ed8', '#fff', '#f77f00']), sc = g.pk(['#e63946', '#1d4ed8', '#2a9d8f']), fc = g.pk(CC), ns = 1 + g.i(2);
  return g.add({ x, y, s, fl: g.i(2), p: { c, sc, fc, ns, ph: 1 }, bb: [-24, -50, 24, 0],
    dr: p => pa('M-22 -10H22L16 0H-16Z', p.c) + (p.ph ? ci(0, -5, 1.8, GLASS, ' stroke-width=".8"') : '') + rc(-1, -46, 2, 36, '#6d4c41', NS) + pa('M1 -44L18 -12H1Z', '#fff')
      + Array.from({ length: p.ns }, (_, i) => { const yy = -30 + i * 8; return ln(`M2 ${yy}H${f(1 + 17 * (yy + 44) / 32 - 1.5)}`, p.sc, 2.4); }).join('')
      + pa('M-1 -46h-10l3 3-3 3h10z', p.fc, ' stroke-width=".8"'),
    mu: [M('count', 1, '돛 줄무늬', 8, -26, 7, { ns: ns === 1 ? 2 : 1 }), M('color', 1, '깃발 색', -6, -43, 5, { fc: g.oth(CC, fc) }), M('color', 2, '배 색', 0, -5, 10, { c: g.oth(['#e63946', '#1d4ed8', '#fff', '#f77f00'], c) }), M('miss', 1, '배 창', 0, -5, 4, { ph: 0 })] });
}
function lighthouse(g, x, y, s) {
  const nb = 3, lc = '#ffd400';
  return g.add({ x, y, s, p: { nb, lc, wn: 1, c: g.pk(['#e63946', '#1d4ed8', '#2a9d8f']) }, bb: [-26, -98, 26, 0],
    dr: p => el(0, 0, 26, 7, '#8d8d8d') + pa('M-11 -4L-8 -76H8L11 -4Z', '#fff') + Array.from({ length: p.nb }, (_, i) => { const y0 = -14 - i * 22, y1 = y0 - 10, hw = y => f(11 - 3 * (-4 - y) / 72); return pa(`M${-hw(y0)} ${y0}L${-hw(y1)} ${y1}H${hw(y1)}L${hw(y0)} ${y0}Z`, p.c); }).join('')
      + (p.wn ? rc(-2.5, -46, 5, 7, GLASS, ' stroke-width="1"') : '') + rc(-11, -80, 22, 4, '#4a4a4a') + rc(-6, -91, 12, 11, p.lc) + pa('M-8 -91L0 -98L8 -91Z', '#4a4a4a'),
    mu: [M('count', 2, '등대 줄', 0, -65, 10, { nb: 2 }), M('color', 1, '등대 불빛', 0, -86, 6, { lc: '#4fc3f7' }), M('miss', 1, '등대 창', 0, -42, 5, { wn: 0 })] });
}
function palm(g, x, y, s) {
  const n = 3, fo = g.i(6);
  const FR = ['M0 -80Q-20 -90 -34 -74', 'M0 -80Q-16 -100 -30 -98', 'M0 -80Q2 -104 14 -106', 'M0 -80Q22 -96 34 -88', 'M0 -80Q24 -84 32 -66', 'M0 -80Q-8 -86 -18 -64'];
  const tips = [[-30, -78], [-26, -98], [12, -104], [30, -90], [30, -70], [-16, -68]];
  return g.add({ x, y, s, fl: g.i(2), p: { n, fo: -1 }, bb: [-36, -108, 36, 0],
    dr: p => pa('M-5 0Q-2 -40 -3 -80H3Q4 -40 5 0Z', '#a1887f') + ln('M-4 -20h8M-3.5 -40h7M-3 -60h6', '#6d4c41', 1)
      + FR.map((d0, i) => i === p.fo ? '' : ln(d0, INK, 6) + ln(d0, '#43a047', 4)).join('') + Array.from({ length: p.n }, (_, i) => ci(-4 + i * 4, -77 + (i % 2) * 3, 3, '#795548', ' stroke-width="1"')).join(''),
    mu: [M('count', 1, '코코넛', 4, -77, 5, { n: 2 }), M('miss', 1, '야자잎', (tips[fo][0] + 0) * .7, (tips[fo][1] - 80) * .5 - 40, 9, { fo })] });
}
function umbrella(g, x, y, s) {
  const c1 = g.pk(CC), c2 = g.pk(['#fff', '#ffd400']), pi = g.i(5);
  const PX = i => -30 + i * 12;
  return g.add({ x, y, s, p: { c1, c2, pi: -1, pc: g.oth(CC.filter(v => v !== c2), c1), kb: 1 }, bb: [-31, -66, 31, 0],
    dr: p => rc(-1.2, -58, 2.4, 58, '#6d4c41') + Array.from({ length: 5 }, (_, i) => pa(`M0 -60L${PX(i)} -40Q${PX(i) + 6} -44 ${PX(i) + 12} -40Z`, i === p.pi ? p.pc : i % 2 ? p.c2 : p.c1)).join('') + (p.kb ? ci(0, -61.5, 2.2, p.c1, ' stroke-width="1"') : ''),
    mu: [M('color', 1, '파라솔 조각', PX(pi) + 6, -45, 6, { pi }), M('miss', 1, '파라솔 꼭지', 0, -62, 4, { kb: 0 })] });
}
function towel(g, x, y, s) {
  const c = g.pk(CC), c2 = g.pk(['#fff', '#ffd400']), ns = 3;
  return g.add({ x, y, s, p: { c, c2, ns }, bb: [-30, -10, 30, 10],
    dr: p => pa('M-24 -8H28L24 8H-28Z', p.c) + Array.from({ length: p.ns }, (_, i) => pa(`M${-14 + i * 12} -8h5l-4 16h-5z`, p.c2, NS)).join('') + pa('M-24 -8H28L24 8H-28Z', 'none'),
    mu: [M('count', 1, '수건 줄무늬', 10, 0, 7, { ns: 2 }), M('color', 2, '수건 색', -20, 0, 7, { c: g.oth(CC, c) })] });
}
function ball(g, x, y, s) {
  const cs = g.sh(['#e63946', '#1d4ed8', '#ffd400', '#2a9d8f']).slice(0, 3);
  return g.add({ x, y, s, p: { cs, bx: -1, bc: '#fff' }, bb: [-10, -20, 10, 0],
    dr: p => ci(0, -9.5, 9.5, '#fff') + p.cs.map((c, i) => pa(['M0 -9.5L0 -19A9.5 9.5 0 0 1 8.2 -14.2Z', 'M0 -9.5L8.2 -4.8A9.5 9.5 0 0 1 -8.2 -4.8Z', 'M0 -9.5L-8.2 -14.2A9.5 9.5 0 0 1 0 -19Z'][i], i === p.bx ? p.bc : c, ' stroke-width=".8"')).join('') + ci(0, -9.5, 9.5, 'none'),
    mu: [M('color', 1, '공 색', 0, -5, 6, { bx: 1, bc: '#8bc34a' }), M('size', 2, '공 크기', 0, -9, 10, { k: .72 })] });
}
function castle(g, x, y, s) {
  const fc = g.pk(CC);
  return g.add({ x, y, s, p: { fc, fl: 1, tw: 1, wd: 0 }, bb: [-24, -48, 24, 0],
    dr: p => { const S = '#e9c46a'; let o = rc(-20, -18, 40, 18, S) + rc(-6, -10, 12, 10, '#c69c49', ' rx="6"');
      o += rc(-22, -30, 12, 30, S) + pa('M-22 -30v-3h3v3h3v-3h3v3h3v-3h3v3z', S) + (p.tw ? rc(10, -30, 12, 30, S) + pa('M10 -30v-3h3v3h3v-3h3v3h3v-3h0v3z', S) : '');
      o += p.wd ? rc(-18, -24, 4, 4, '#8d6e63', NS) : ci(-16, -22, 2, '#8d6e63', NS);
      o += ln('M-16 -33V-46', INK, 1) + (p.fl ? pa('M-16 -46l9 3-9 3z', p.fc, ' stroke-width=".8"') : '');
      return o; },
    mu: [M('miss', 1, '모래성 깃발', -12, -43, 5, { fl: 0 }), M('color', 1, '깃발 색', -12, -43, 5, { fc: g.oth(CC, fc) }), M('miss', 2, '모래성 탑', 16, -16, 8, { tw: 0 }), M('shape', 1, '모래성 창', -16, -22, 4, { wd: 1 })] });
}
function crab(g, x, y, s) {
  const c = g.pk(['#e63946', '#f77f00']);
  return g.add({ x, y, s, p: { c, cl: 1, ey: 1 }, bb: [-16, -18, 16, 0],
    dr: p => ln('M-8 -4l-6 4M-8 -7l-7 1M8 -4l6 4M8 -7l7 1', p.c, 1.6) + el(0, -7, 9, 6, p.c) + ln('M-3 -12V-16M3 -12V-16', INK, 1) + dot(-3, -16.5, 1.6, INK) + (p.ey ? dot(3, -16.5, 1.6, INK) : '')
      + ci(-12, -13, 3.2, p.c) + (p.cl ? ci(12, -13, 3.2, p.c) : ''),
    mu: [M('miss', 1, '게 집게', 12, -13, 4.5, { cl: 0 }), M('color', 2, '게 색', 0, -7, 8, { c: c === '#e63946' ? '#f77f00' : '#e63946' }), M('miss', 1, '게 눈', 3, -16, 3.5, { ey: 0 })] });
}
function star(g, x, y, s) {
  const c = g.pk(['#f77f00', '#ec4899', '#ffd400']);
  return g.add({ x, y, s, p: { c, show: true }, bb: [-7, -7, 7, 7], dr: p => pa('M0 -6.5L1.8 -2 6.5 -2 2.8 1 4.3 5.8 0 3 -4.3 5.8 -2.8 1 -6.5 -2 -1.8 -2Z', p.c, ' stroke-width="1"'),
    mu: [M('miss', 1, '불가사리', 0, 0, 6, { show: false }), M('color', 1, '불가사리 색', 0, 0, 6, { c: g.oth(['#f77f00', '#ec4899', '#ffd400', '#7c3aed'], c) })] });
}
function bucket(g, x, y, s) {
  const c = g.pk(['#e63946', '#1d4ed8', '#ffd400', '#2a9d8f']), sc = g.pk(CC);
  return g.add({ x, y, s, fl: g.i(2), p: { c, hd: 1, sc }, bb: [-10, -22, 20, 0],
    dr: p => (p.hd ? ln('M-7 -14Q0 -24 7 -14', INK, 1.2) : '') + pa('M-8 -14H8L6 0H-6Z', p.c) + rc(11, -18, 2, 13, '#8d6e63', ' stroke-width=".8"') + pa('M9 -6h6l-1 6h-4z', p.sc, ' stroke-width=".8"'),
    mu: [M('color', 2, '양동이 색', 0, -7, 7, { c: g.oth(['#e63946', '#1d4ed8', '#ffd400', '#2a9d8f'], c) }), M('miss', 1, '양동이 손잡이', 0, -19, 4, { hd: 0 }), M('color', 1, '삽 색', 12, -3, 4, { sc: g.oth(CC, sc) })] });
}
function sceneBeach(g, d) {
  let bg = rc(0, 0, W, 140, '#bfe6fb') + rc(0, 138, W, 56, '#4fb3e6', NS);
  for (let i = 0; i < 9; i++) bg += ln(`M${i * 46 + 6} ${150 + (i % 3) * 12}q5-4 10 0q5 4 10 0`, '#b3e5fc', 1.4);
  bg += rc(0, 190, W, 90, '#f6dfa4', NS) + pa('M0 192Q30 184 60 192T120 192T180 192T240 192T300 192T360 192T420 192V196H0Z', '#fff', NS);
  for (let i = 0; i < 30; i++) bg += dot((i * 71) % 400 + 4, 205 + (i * 37) % 72, .9, '#d9b86c');
  const lh = g.i(2), L = v => lh ? W - v : v;
  sun(g, L(g.u(250, 360)), g.u(26, 40), .85);
  for (let i = 0, n = 2 + g.i(2); i < n; i++) cloud(g, 40 + i * (320 / n) + g.u(0, 40), g.u(30, 74), g.u(.7, 1));
  for (let i = 0, n = 1 + g.i(2) + 2; i < n; i++) bird(g, g.u(60, 360), g.u(16, 110), g.u(.8, 1.1), i < n - 2);
  lighthouse(g, L(34), 192, .95);
  boat(g, L(g.u(150, 210)), 172, .95);
  if (d >= 1) boat(g, L(g.u(280, 340)), 160, .7);
  palm(g, L(g.u(330, 350)), 246, .95);
  const rA = [[60, X => umbrella(g, X, 236, 1)]]; if (d >= 1) rA.push([46, X => board(g, X, 222, .8, BOARDS2)]);
  const pA = pack(g, rA.map(q => q[0]), L(60) < 200 ? 80 : 110, L(60) < 200 ? 290 : 320); rA.forEach((q, i) => q[1](pA[i]));
  towel(g, pA[0] + g.u(4, 14), 250, .95);
  const rB = [[50, X => castle(g, X, 262, .95)], [30, X => person(g, X, 258, .85)], [26, X => bucket(g, X, 266, .95)], [24, X => ball(g, X, 262, 1)]];
  if (d >= 2) rB.push([28, X => person(g, X, 260, .8)]);
  const pB = pack(g, rB.map(q => q[0]), 14, 386); rB.forEach((q, i) => q[1](pB[i]));
  const rC = [[34, X => crab(g, X, 276, .9)], [16, X => star(g, X, 274, 1)]]; if (d >= 1) rC.push([16, X => star(g, X, 276, .9)]);
  const pC = pack(g, rC.map(q => q[0]), 20, 380); rC.forEach((q, i) => q[1](pC[i]));
  bird(g, L(g.u(90, 150)), g.u(100, 120), .9, false);
  return bg;
}

/* ---------- 공용: 깃발 줄 ---------- */
const CCD = ['#e63946', '#f77f00', '#2a9d8f', '#1d4ed8', '#7c3aed', '#ec4899', '#795548'];
const LT = [{ a: ['가', '나', '다', '라', '마', '바', '사', '아'], x: ['카', '타', '파', '하'] }, { a: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], x: ['K', 'P', 'R', 'X'] }];
function bunting(g, x, y, s, n, lt) {
  const cols = Array.from({ length: n }, () => g.pk(CCD)), X = i => (i - (n - 1) / 2) * 22, ix = g.sh(Array.from({ length: n }, (_, i) => i)), a = ix[0], b = ix[1], c = ix[2];
  const p = { cols, ci: -1, cc: g.oth(CCD, cols[b]), fo: -1, lt: lt ? lt.a.slice(0, n) : null, li: -1, lx: lt ? g.pk(lt.x) : '' };
  return g.add({ x, y, s, p, bb: [X(0) - 14, -2, X(n - 1) + 14, 22],
    dr: p => ln(`M${X(0) - 14} 0H${X(n - 1) + 14}`, '#6d4c41', 1.2) + p.cols.map((c0, i) => i === p.fo ? '' : pa(`M${X(i) - 9} 0H${X(i) + 9}L${X(i)} 20Z`, i === p.ci ? p.cc : c0, ' stroke-width="1"') + (p.lt ? tx(X(i), 10, 8, '#fff', i === p.li ? p.lx : p.lt[i]) : '')).join(''),
    mu: [M('count', 1, '깃발', X(c), 8, 8, { fo: c }), M('color', 1, '깃발 색', X(b), 8, 8, { ci: b }), lt ? M('text', 1, '깃발 글자', X(a), 7, 7, { li: a }) : null] });
}

/* ---------- 교실 ---------- */
const PROB = [['3+5=8', '3+5=9'], ['7-2=5', '7-2=3'], ['2×6=12', '2×6=18'], ['9÷3=3', '9÷3=6'], ['4+4=8', '4+4=6'], ['10-7=3', '10-1=3']];
const BWORD = [['사과', '사관'], ['학교', '학고'], ['나비', '나미'], ['봄 여름', '봄 어름'], ['HELLO', 'HELLD'], ['ABC', 'ABG']];
const CHALK = ['#fff', '#ffd400', '#f8bbd0', '#81d4fa'];
function chalkboard(g, x, y, s) {
  const q = g.pk(PROB), w = g.pk(BWORD), nc = 3 + g.i(2), c0 = g.i(nc - 1), dd = g.i(2), cols = Array.from({ length: nc }, () => g.pk(CHALK));
  const CX = i => -64 + i * 10;
  return g.add({ x, y, s, p: { t1: q[0], t2: w[0], nc, cols, ci: -1, cc: g.oth(CHALK, cols[c0]), er: 1, dd, bc: '#2f5d4a' }, bb: [-90, -82, 90, 2],
    dr: p => rc(-88, -80, 176, 74, '#8d6e63') + rc(-83, -75, 166, 64, p.bc, ' stroke-width="1"')
      + tx(-34, -48, 15, '#fff', p.t1) + tx(-34, -24, 12, '#fff', p.t2)
      + (p.dd ? pa('M48 -36l-11-11c-5-5 0-13 6-9l5 4 5-4c6-4 11 4 6 9z', 'none', ' stroke="#f8bbd0" stroke-width="2"')
        : pa('M48 -60l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z', 'none', ' stroke="#ffd400" stroke-width="2"'))
      + rc(-76, -8, 152, 5, '#6d4c41')
      + p.cols.slice(0, p.nc).map((c, i) => rc(CX(i) - 3.5, -11, 7, 3, i === p.ci ? p.cc : c, ' stroke-width=".7"')).join('')
      + (p.er ? rc(38, -14, 18, 6, '#1d4ed8', ' stroke-width="1"') + rc(38, -11, 18, 3, '#e0e0e0', ' stroke-width=".7"') : ''),
    mu: [M('text', 1, '칠판 수식', -34, -53, 14, { t1: q[1] }), M('text', 1, '칠판 글자', -34, -28, 13, { t2: w[1] }), M('count', 1, '분필', CX(nc - 1), -9.5, 5, { nc: nc - 1 }),
      M('color', 1, '분필 색', CX(c0), -9.5, 5, { ci: c0 }), M('miss', 1, '칠판지우개', 47, -11, 7, { er: 0 }), M('shape', 2, '칠판 그림', 48, -47, 12, { dd: 1 - dd }),
      M('color', 3, '칠판 색', -60, -40, 14, { bc: '#37474f' })] });
}
function desk(g, x, y, s) {
  const bc = g.pk(CC), wc = g.pk(WOOD), gc = g.pk(CC), ap = g.i(2);
  return g.add({ x, y, s, p: { bc, wc, gc, ap, pc: 1 }, bb: [-26, -42, 30, 0],
    dr: p => rc(-22, -25, 3, 25, '#9e9e9e') + rc(19, -25, 3, 25, '#9e9e9e') + rc(-25, -30, 50, 6, p.wc)
      + rc(-20, -36, 16, 6, p.bc, ' rx="1"') + ln('M-18 -33h12', '#fff', .8)
      + (p.pc ? pa('M0 -31.5L12 -34L13 -32L1 -29.5Z', '#ffd400', ' stroke-width=".8"') : '')
      + (p.ap ? ci(18, -35, 4.5, '#e63946', ' stroke-width="1"') + ln('M18 -39.5l1-2.5', '#6d4c41', 1) : '')
      + rc(22, -22, 8, 11, p.gc, ' rx="2"'),
    mu: [M('color', 1, '교과서 색', -12, -33, 7, { bc: g.oth(CC, bc) }), M('miss', 1, '연필', 6, -32, 6, { pc: 0 }), M(ap ? 'miss' : 'add', 1, '사과', 18, -35, 6, { ap: 1 - ap }),
      M('color', 1, '가방 색', 26, -16, 6, { gc: g.oth(CC, gc) }), M('color', 2, '책상 색', 0, -27, 10, { wc: g.oth(['#a1887f', '#2a9d8f', '#c49a6c', '#e07a5f'], wc) })] });
}
function tdesk(g, x, y, s) {
  const bks = [g.pk(CC), g.pk(CC), g.pk(CC)], bi = g.i(2), mc = g.pk(CC);
  return g.add({ x, y, s, p: { bks, nb: 3, bi: -1, bx: g.oth(CC, bks[bi]), mc, hd: 1 }, bb: [-38, -54, 38, 0],
    dr: p => rc(-36, -34, 72, 6, '#8d6e63') + rc(-33, -28, 66, 28, '#a1887f') + rc(-27, -22, 54, 14, '#8d6e63', ' stroke-width="1"')
      + Array.from({ length: p.nb }, (_, i) => rc(-31 + i, -40 - i * 6, 20, 6, i === p.bi ? p.bx : p.bks[i], ' rx="1"')).join('')
      + rc(21, -44, 10, 10, p.mc, ' rx="2"') + (p.hd ? ln('M31 -41q4 0 4 3t-4 3', INK, 1.3) : ''),
    mu: [M('count', 2, '책 더미', -20, -49, 7, { nb: 2 }), M('color', 1, '책 색', -21 + bi, -37 - bi * 6, 6, { bi }), M('color', 1, '머그컵 색', 26, -39, 6, { mc: g.oth(CC, mc) }), M('miss', 1, '컵 손잡이', 33, -38, 4, { hd: 0 })] });
}
function globe(g, x, y, s) {
  return g.add({ x, y, s, p: { lc: '#43a047', oc: '#4fc3f7', rg: 1 }, bb: [-15, -36, 15, 0],
    dr: p => el(0, -2, 8, 2.5, '#6d4c41') + rc(-1.2, -10, 2.4, 8, '#6d4c41') + ci(0, -22, 12, p.oc) + pa('M-8 -28q4-4 8-1q2 4-3 6q-5 0-5-5z', p.lc, ' stroke-width=".8"')
      + pa('M2 -18q5-3 7 1q-2 5-7 3z', p.lc, ' stroke-width=".8"') + (p.rg ? ln('M-13 -14A14 14 0 0 1 9 -34', '#ffd400', 1.8) : ''),
    mu: [M('color', 1, '지구본 땅', -4, -26, 6, { lc: '#f4a261' }), M('miss', 1, '지구본 고리', -9, -30, 6, { rg: 0 }), M('color', 2, '지구본 바다', 4, -14, 8, { oc: '#ec4899' })] });
}
function sceneClass(g, d) {
  const wall = g.pk(WALL), side = g.i(2), L = v => side ? W - v : v;
  let bg = rc(0, 0, W, 200, wall) + rc(0, 150, W, 50, '#c49a6c', NS) + rc(0, 148, W, 4, '#8d6e63', NS) + rc(0, 200, W, 80, '#d7b98e', NS);
  for (let i = 0; i < 9; i++) bg += ln(`M0 ${206 + i * 9}H400`, '#c4a272', 1);
  for (let i = 1; i < 10; i++) bg += ln(`M${i * 44} 150v50`, '#b08a5f', 1);
  bunting(g, L(150), 6, .9, 6 + (d >= 1 ? 1 : 0), g.pk(LT));
  chalkboard(g, L(150), 128, .95);
  clock(g, L(330), 32, .8);
  iwin(g, L(330), 96, .72);
  if (d >= 1) frame(g, L(g.u(262, 268)), 46, .6);
  plant(g, L(g.u(374, 386)), 200, .72);
  person(g, L(40), 232, .85);
  tdesk(g, L(64), 240, .9);
  globe(g, L(g.u(114, 120)), 240, 1.1);
  const xa = side ? [12, 262] : [138, 388];
  const pb = pack(g, [56, 56, 56], xa[0], xa[1]);
  pb.forEach(X => { person(g, X - 2, 226, .72); desk(g, X, 236, .9); });
  const nf = 2 + (d >= 1 ? 1 : 0), pf = pack(g, Array(nf).fill(64), xa[0], xa[1]);
  pf.forEach(X => { person(g, X - 2, 264, .78); desk(g, X, 276, .95); });
  bug(g, L(g.u(250, 290)), g.u(70, 130), 1);
  return bg;
}

/* ---------- 캠핑장(밤) ---------- */
const NSKY = '#1b2a4a';
function tstar(g, x, y, s, show) {
  return g.add({ x, y, s, p: { show }, bb: [-6, -6, 6, 6], dr: () => pa('M0 -6Q1 -1 6 0Q1 1 0 6Q-1 1 -6 0Q-1 -1 0 -6Z', '#fff3b0', NS),
    mu: [show ? M('miss', 1, '별', 0, 0, 6, { show: false }) : M('add', 1, '별', 0, 0, 6, { show: true })] });
}
function moon(g, x, y, s) {
  const cr = g.i(2);
  return g.add({ x, y, s, p: { cr, nc: 2 }, bb: [-16, -16, 16, 16],
    dr: p => ci(0, 0, 14, '#fff3b0') + Array.from({ length: p.nc }, (_, i) => ci([-6, -1][i], [3, 8][i], [2.4, 1.6][i], '#e8d27a', NS)).join('') + (p.cr ? ci(7, -5, 12.5, NSKY, NS) : ''),
    mu: [M('shape', 2, '달 모양', 0, 0, 14, { cr: 1 - cr }), M('count', 1, '달 무늬', -1, 8, 4, { nc: 1 })] });
}
const TENTC = ['#e63946', '#f77f00', '#2a9d8f', '#ffd400', '#1d4ed8'];
function tent(g, x, y, s) {
  const c = g.pk(TENTC), fc = g.pk(CC), op = g.i(2), pt = g.i(2);
  return g.add({ x, y, s, fl: g.i(2), p: { c, fc, fg: 1, op, pt, pc: g.pk(CC), rp: 1 }, bb: [-46, -60, 36, 2],
    dr: p => (p.rp ? ln('M-20 -19L-44 0', '#d0d0d0', 1) + rc(-45, -2, 2, 4, '#8d6e63', NS) : '') + pa('M-34 0L0 -46L34 0Z', p.c)
      + (p.op ? pa('M-10 0L0 -30L4 0Z', '#3a2a1a') : pa('M-10 0L0 -30L10 0Z', 'rgba(0,0,0,.22)', ' stroke-width="1"'))
      + (p.pt ? rc(14, -16, 8, 7, p.pc, ' stroke-width="1"') : '')
      + ln('M0 -46V-58', INK, 1.2) + (p.fg ? pa('M0 -58l10 3.5-10 3.5z', p.fc, ' stroke-width=".8"') : ''),
    mu: [M('color', 3, '텐트 색', -16, -12, 12, { c: g.oth(TENTC, c) }), M('miss', 1, '텐트 깃발', 5, -55, 5, { fg: 0 }), M('color', 1, '깃발 색', 5, -55, 5, { fc: g.oth(CC, fc) }),
      M('shape', 2, '텐트 문', 0, -12, 9, { op: 1 - op }), M(pt ? 'miss' : 'add', 1, '텐트 패치', 18, -12, 5, { pt: 1 - pt }), M('miss', 1, '텐트 줄', -33, -9, 6, { rp: 0 })] });
}
function campfire(g, x, y, s) {
  return g.add({ x, y, s, p: { lg: 1, fc: '#f77f00', ns: 5, sp: 0 }, bb: [-20, -46, 20, 4],
    dr: p => Array.from({ length: p.ns }, (_, i) => el(-16 + i * 8, 1, 4, 2.6, '#9e9e9e')).join('')
      + ln('M-14 -1L14 -9', '#6d4c41', 5) + ln('M-14 -9L14 -1', '#6d4c41', 5) + (p.lg ? rc(-12, -7, 24, 4.5, '#8d6e63', ' rx="2"') : '')
      + pa('M-11 -8Q-12 -24 -2 -34Q-3 -24 3 -22Q4 -30 10 -30Q12 -18 11 -8Z', p.fc, ' stroke-width="1"') + pa('M-5 -8Q-6 -18 0 -22Q2 -16 5 -14Q6 -10 5 -8Z', '#ffd400', NS)
      + (p.sp ? dot(-8, -38, 1.4, '#ffd400') + dot(6, -40, 1.2, '#ffd400') + dot(0, -44, 1, '#f77f00') : ''),
    mu: [M('count', 1, '모닥불 돌', 16, 1, 4, { ns: 4 }), M('color', 2, '불꽃 색', 0, -20, 10, { fc: '#4fc3f7' }), M('add', 1, '불티', -1, -40, 6, { sp: 1 }), M('miss', 1, '장작', 0, -5, 6, { lg: 0 })] });
}
function lantern(g, x, y, s) {
  const sq = g.i(2);
  return g.add({ x, y, s, p: { lc: '#ffe066', cap: 1, sq }, bb: [-8, -51, 8, 0],
    dr: p => rc(-1.2, -30, 2.4, 30, '#6d4c41') + rc(-6, -31.5, 12, 2, '#4a4a4a') + (p.sq ? rc(-6, -44, 12, 13, p.lc, ' rx="2"') : el(0, -37.5, 6.5, 7, p.lc))
      + (p.cap ? pa('M-7 -44L0 -50L7 -44Z', '#4a4a4a') : ''),
    mu: [M('color', 1, '랜턴 불빛', 0, -37, 6, { lc: '#7fdcff' }), M('miss', 1, '랜턴 뚜껑', 0, -46, 5, { cap: 0 }), M('shape', 1, '랜턴 모양', 0, -37, 6, { sq: 1 - sq })] });
}
const OWLC = ['#8d6e63', '#a1887f', '#d7a86e', '#9e9e9e'];
function owl(g, x, y, s) {
  const c = g.pk(OWLC);
  return g.add({ x, y, s, fl: g.i(2), p: { c, et: 1, wk: 0 }, bb: [-14, -30, 14, 2],
    dr: p => ln('M-14 0H14', '#6d4c41', 3) + el(0, -12, 9, 12, p.c) + el(0, -9, 5.5, 7, '#efe0c8', NS) + (p.et ? pa('M-8 -21L-7 -28L-3 -23Z', p.c) : '') + pa('M8 -21L7 -28L3 -23Z', p.c)
      + ci(-3.6, -18, 3.4, '#fff', ' stroke-width="1"') + dot(-3.6, -18, 1.5, INK) + (p.wk ? ln('M1.6 -18h4', INK, 1.2) : ci(3.6, -18, 3.4, '#fff', ' stroke-width="1"') + dot(3.6, -18, 1.5, INK))
      + pa('M-1.3 -15h2.6L0 -12.5Z', '#ffd400', ' stroke-width=".7"'),
    mu: [M('miss', 1, '부엉이 귀', -6, -24, 4, { et: 0 }), M('shape', 1, '부엉이 눈', 3.6, -18, 4, { wk: 1 }), M('color', 2, '부엉이 색', 0, -7, 8, { c: g.oth(OWLC, c) })] });
}
const MUSHC = ['#e63946', '#f77f00', '#7c3aed', '#1d4ed8'];
function mush(g, x, y, s) {
  const c = g.pk(MUSHC);
  return g.add({ x, y, s, fl: g.i(2), p: { c, n: 3 }, bb: [-10, -16, 10, 0],
    dr: p => rc(-3, -8, 6, 8, '#fff3e0') + pa('M-10 -7Q-10 -16 0 -16Q10 -16 10 -7Z', p.c) + [[-5, -11], [1, -13], [5, -9]].slice(0, p.n).map(q => dot(q[0], q[1], 1.5, '#fff')).join(''),
    mu: [M('count', 1, '버섯 점', 5, -9, 4, { n: 2 }), M('color', 1, '버섯 색', -3, -11, 6, { c: g.oth(MUSHC, c) })] });
}
function bag(g, x, y, s) {
  const c = g.pk(CC), c2 = g.pk(CC);
  return g.add({ x, y, s, fl: g.i(2), p: { c, c2, pk: 1, st: 1 }, bb: [-10, -30, 10, 0],
    dr: p => (p.st ? ln('M-5 -24Q0 -32 5 -24', INK, 1.6) : '') + rc(-9, -24, 18, 24, p.c, ' rx="5"') + (p.pk ? rc(-6, -12, 12, 9, p.c2, ' rx="2"') : '') + ln('M-9 -17H9', INK, .8),
    mu: [M('color', 2, '배낭 색', 0, -19, 7, { c: g.oth(CC, c) }), M('miss', 1, '배낭 주머니', 0, -7, 5, { pk: 0 }), M('miss', 1, '배낭 손잡이', 0, -28, 4, { st: 0 })] });
}
function ffly(g, x, y, s, show) {
  return g.add({ x, y, s, p: { show }, bb: [-4, -4, 4, 4], dr: () => ci(0, 0, 3.6, 'rgba(255,240,120,.35)', NS) + dot(0, 0, 1.6, '#fff59d'),
    mu: [show ? M('miss', 1, '반딧불', 0, 0, 5, { show: false }) : M('add', 1, '반딧불', 0, 0, 5, { show: true })] });
}
function sceneCamp(g, d) {
  const side = g.i(2), L = v => side ? W - v : v;
  let bg = rc(0, 0, W, HH, NSKY) + rc(0, 90, W, 110, '#22345a', NS)
    + pa('M0 170L60 118L110 150L170 104L240 160L300 120L360 150L400 128V200H0Z', '#2c3e66', NS)
    + rc(0, 190, W, 90, '#3f5f3a', NS) + pa(`M${L(260)} 280Q${L(250)} 240 ${L(220)} 224L${L(236)} 222Q${L(272)} 238 ${L(300)} 280Z`, '#6b5a3e', NS);
  for (let i = 0; i < 34; i++) bg += dot((i * 97) % 400 + 3, (i * 53) % 110 + 4, i % 3 ? .7 : 1.1, '#ffffff');
  for (let i = 0; i < 20; i++) bg += ln(`M${(i * 41) % 400 + 5} ${200 + (i * 29) % 75}l2-5l2 5`, '#557a45', 1);
  moon(g, L(g.u(320, 365)), g.u(30, 44), .95);
  for (let i = 0, n = 4 + d; i < n; i++) tstar(g, g.u(20, 380), g.u(10, 96), g.u(.8, 1.2), i < n - 2);
  [20, 64, 336, 382].forEach(X => pine(g, L(X + g.u(-5, 5)), 200 + g.u(0, 6), g.u(.9, 1.1)));
  owl(g, L(64), 166, .8);
  tent(g, L(130), 236, 1.05);
  bag(g, L(g.u(178, 186)), 240, .9);
  lantern(g, L(g.u(206, 214)), 236, .95);
  campfire(g, L(258), 256, 1);
  person(g, L(g.u(300, 310)), 262, .82);
  if (d >= 1) person(g, L(g.u(352, 362)), 266, .8);
  const rC = [[22, X => mush(g, X, 276, .9)], [22, X => mush(g, X, 278, .8)]]; if (d >= 2) rC.push([22, X => bag(g, X, 278, .8)]);
  const pC = pack(g, rC.map(q => q[0]), side ? 220 : 20, side ? 380 : 180); rC.forEach((q, i) => q[1](pC[i]));
  for (let i = 0, n = 3 + (d >= 2 ? 1 : 0); i < n; i++) ffly(g, g.u(30, 370), g.u(150, 230), 1, i < n - 1);
  return bg;
}

/* ---------- 농장 ---------- */
const BARNC = ['#c0392b', '#b23a48', '#8d6e63', '#3d5a80'], BROOF = ['#4a4a4a', '#6b4f3a', '#2d6a4f'];
function barn(g, x, y, s) {
  const c = g.pk(BARNC), rf = g.pk(BROOF);
  return g.add({ x, y, s, p: { c, rf, dx: 1, lw: 1, wv: 1, hy: 0 }, bb: [-46, -100, 46, 0],
    dr: p => rc(-40, -56, 80, 56, p.c) + pa('M-46 -54L0 -86L46 -54Z', p.rf) + ln('M-40 -56H40', '#fff', 2)
      + rc(-16, -36, 32, 36, p.c) + ln('M-16 0V-36H16V0', '#fff', 2.4) + (p.dx ? ln('M-15 -35L15 -1M15 -35L-15 -1', '#fff', 2.2) : '')
      + (p.lw ? rc(-8, -72, 16, 12, '#fff3e0') + (p.hy ? rc(-7, -67, 14, 6, '#e9c46a', NS) : '') + rc(-8, -72, 16, 12, 'none') : '')
      + ln('M0 -86V-98', INK, 1.2) + (p.wv ? pa('M-7 -96H5l3 2-3 2H-7l2-2z', '#4a4a4a', ' stroke-width=".8"') : ''),
    mu: [M('color', 3, '헛간 색', -30, -30, 12, { c: g.oth(BARNC, c) }), M('shape', 2, '헛간 문', 0, -18, 12, { dx: 0 }), M('miss', 2, '다락 창', 0, -66, 9, { lw: 0 }),
      M('miss', 1, '풍향계', 0, -94, 6, { wv: 0 }), M('color', 2, '헛간 지붕', -26, -60, 7, { rf: g.oth(BROOF, rf) }), M('add', 1, '건초', 0, -64, 6, { hy: 1 })] });
}
const BELL = ['#ffd400', '#e63946', '#1d4ed8'];
function cow(g, x, y, s) {
  const sp = [[-6, -22], [6, -16], [12, -24]], bl = g.pk(BELL), so = g.i(3);
  return g.add({ x, y, s, fl: g.i(2), p: { sp, so: -1, bl, hn: 1, mz: '#f8bbd0' }, bb: [-32, -36, 26, 0],
    dr: p => { const t = 'M19 -22Q25 -16 23 -8';
      return rc(-14, -12, 4, 12, '#fff') + rc(-6, -12, 4, 12, '#fff') + rc(6, -12, 4, 12, '#fff') + rc(13, -12, 4, 12, '#fff') + ln(t, INK, 3.4) + ln(t, '#fff', 1.6)
        + el(0, -20, 20, 10, '#fff') + p.sp.map((q, i) => i === p.so ? '' : el(q[0], q[1], 4.5, 3.2, '#3a3a40', NS)).join('')
        + pa('M-26 -30l-2-5 4 3z', '#e9c46a', ' stroke-width=".8"') + (p.hn ? pa('M-17 -30l2-5-4 3z', '#e9c46a', ' stroke-width=".8"') : '')
        + ci(-21, -25, 7.5, '#fff') + el(-24, -21, 5, 3.4, p.mz) + dot(-23, -27, 1.2, INK) + dot(-18.5, -27, 1.2, INK)
        + ln('M-19 -18Q-15 -14 -12 -17', INK, 1) + ci(-15, -15, 2.4, p.bl, ' stroke-width=".8"'); },
    mu: [M('count', 1, '젖소 무늬', sp[so][0], sp[so][1], 5, { so }), M('color', 1, '방울 색', -15, -15, 4, { bl: g.oth(BELL, bl) }), M('miss', 1, '젖소 뿔', -17, -32, 4, { hn: 0 }),
      M('color', 1, '젖소 코', -24, -21, 5, { mz: '#bcaaa4' })] });
}
const HENC = ['#fff', '#d7a86e', '#8d6e63', '#3a3a40'];
function hen(g, x, y, s) {
  const c = g.pk(HENC.slice(0, 3));
  return g.add({ x, y, s, fl: g.i(2), p: { c, cm: '#e63946', tl: 1 }, bb: [-12, -22, 13, 1],
    dr: p => ln('M-1 -2V1M3 -2V1', '#f4a300', 1.2) + (p.tl ? pa('M-7 -10L-12 -18L-5 -14Z', p.c) : '') + el(0, -8, 8, 6.5, p.c) + ci(5, -15, 4.5, p.c)
      + pa('M3 -19q1-3 2.5 0q1-3 2.5 0z', p.cm, ' stroke-width=".7"') + pa('M9 -16l3.5 1-3.5 1.5z', '#f4a300', ' stroke-width=".7"') + dot(6, -16, .9, INK),
    mu: [M('color', 1, '닭 볏', 5, -20, 4, { cm: '#1d4ed8' }), M('miss', 1, '닭 꽁지', -8, -14, 4, { tl: 0 }), M('color', 1, '닭 색', 0, -8, 6, { c: g.oth(HENC, c) })] });
}
function sheep(g, x, y, s) {
  return g.add({ x, y, s, fl: g.i(2), p: { fc: '#3a3a40', ea: 1, bw: 0, bc: g.pk(CC) }, bb: [-22, -27, 16, 0],
    dr: p => rc(-9, -8, 3, 8, '#3a3a40') + rc(6, -8, 3, 8, '#3a3a40') + [[-8, -16], [0, -19], [8, -16], [-4, -11], [5, -11], [0, -14]].map(q => ci(q[0], q[1], 6.5, '#fff')).join('')
      + el(-14, -17, 5, 6, p.fc) + (p.ea ? el(-18, -21, 3, 1.5, p.fc) : '') + dot(-15.5, -18, .9, '#fff') + (p.bw ? pa('M-12 -11l-3-2v4zM-12 -11l3-2v4z', p.bc, ' stroke-width=".7"') : ''),
    mu: [M('color', 1, '양 얼굴', -14, -17, 5, { fc: '#8d6e63' }), M('miss', 1, '양 귀', -18, -21, 4, { ea: 0 }), M('add', 1, '양 리본', -12, -11, 4, { bw: 1 }), M('size', 2, '양 크기', 0, -14, 12, { k: .78 })] });
}
function hay(g, x, y, s) {
  return g.add({ x, y, s, p: { n: 3 }, bb: [-24, -35, 24, 0],
    dr: p => [[-12, 0], [12, 0], [0, -17]].slice(0, p.n).map(q => rc(q[0] - 11, q[1] - 17, 22, 17, '#e9c46a', ' rx="3"') + ln(`M${q[0] - 7} ${q[1] - 13}h14M${q[0] - 7} ${q[1] - 8}h14M${q[0] - 7} ${q[1] - 4}h14`, '#c9a227', 1)).join(''),
    mu: [M('count', 2, '건초 더미', 0, -25, 9, { n: 2 })] });
}
const TRAC = ['#2e7d32', '#e63946', '#1d4ed8', '#f77f00'];
function tractor(g, x, y, s) {
  const c = g.pk(TRAC), hb = g.i(2);
  const wh = (X, Y, r, t) => ci(X, Y, r, '#333') + ci(X, Y, r * .5, '#ffd400', ' stroke-width="1"') + (t ? ln(`M${X - r * .5} ${Y}h${r}M${X} ${Y - r * .5}v${r}`, '#333', 1.2) : dot(X, Y, 1.4, '#333'));
  return g.add({ x, y, s, fl: g.i(2), p: { c, hb, ex: 1, lt: 1, ws: 1 }, bb: [-26, -44, 30, 0],
    dr: p => rc(-6, -24, 30, 12, p.c, ' rx="2"') + rc(-16, -40, 16, 22, p.c, ' rx="2"') + (p.ws ? rc(-13, -37, 10, 10, GLASS, ' stroke-width="1"') : '')
      + (p.ex ? rc(14, -34, 3, 10, '#4a4a4a') : '') + (p.lt ? el(25, -19, 1.8, 2.4, '#ffd400', ' stroke-width=".8"') : '') + wh(-11, -12, 12, p.hb) + wh(18, -7, 7, 0),
    mu: [M('color', 3, '트랙터 색', 8, -18, 9, { c: g.oth(TRAC, c) }), M('miss', 1, '배기관', 15.5, -30, 5, { ex: 0 }), M('shape', 1, '바퀴 무늬', -11, -12, 7, { hb: 1 - hb }),
      M('miss', 1, '트랙터 등', 25, -19, 4, { lt: 0 }), M('miss', 2, '트랙터 창', -8, -32, 7, { ws: 0 })] });
}
const SCHAT = ['#e9c46a', '#6d4c41', '#e63946', '#1d4ed8'];
function scare(g, x, y, s) {
  const hc = g.pk(SCHAT.slice(0, 3)), sc = g.pk(CC);
  return g.add({ x, y, s, p: { hc, sc, pt: 1, cr: 0, pc: g.pk(CC) }, bb: [-28, -72, 28, 0],
    dr: p => rc(-1.5, -50, 3, 50, '#8d6e63') + ln('M-24 -44H24', '#8d6e63', 3) + pa('M-12 -48H12L10 -24H-10Z', p.sc) + (p.pt ? rc(2, -38, 6, 6, p.pc, ' stroke-width=".8"') : '')
      + ln('M-24 -44l-4 4M24 -44l4 4', '#e9c46a', 1.6) + ci(0, -56, 8, '#f3e5ab') + dot(-3, -57, 1.2, INK) + dot(3, -57, 1.2, INK) + ln('M-3 -52.5h6', INK, 1)
      + rc(-7, -70, 14, 8, p.hc) + rc(-12, -63, 24, 3, p.hc)
      + (p.cr ? el(18, -48, 5, 3.5, '#2b2b2b') + ci(22, -51, 2.6, '#2b2b2b') + pa('M24 -51.5l3 .8-3 .8z', '#f4a300', ' stroke-width=".5"') : ''),
    mu: [M('color', 1, '허수아비 모자', 0, -66, 7, { hc: g.oth(SCHAT, hc) }), M('miss', 1, '옷 패치', 5, -35, 5, { pt: 0 }), M('add', 1, '까마귀', 20, -49, 6, { cr: 1 }), M('color', 2, '허수아비 옷', -5, -30, 8, { sc: g.oth(CC, sc) })] });
}
function sceneFarm(g, d) {
  const side = g.i(2), L = v => side ? W - v : v;
  let bg = rc(0, 0, W, HH, '#cdeefd') + el(L(300), 178, 170, 44, '#a5d6a7', NS) + el(L(60), 182, 130, 36, '#8fcf92', NS) + rc(0, 174, W, 106, '#a5cf6a', NS)
    + pa(`M${L(150)} 280Q${L(170)} 230 ${L(110)} 206L${L(124)} 204Q${L(196)} 232 ${L(200)} 280Z`, '#d7b98e', NS);
  for (let i = 0; i < 24; i++) bg += ln(`M${(i * 43) % 400 + 5} ${188 + (i * 31) % 88}l2-5l2 5`, '#7cb342', 1);
  sun(g, L(g.u(300, 370)), g.u(24, 36), .85);
  for (let i = 0, n = 2 + g.i(2); i < n; i++) cloud(g, 30 + i * (300 / n) + g.u(0, 40), g.u(30, 66), g.u(.7, .95));
  for (let i = 0, n = 1 + g.i(2) + 2; i < n; i++) bird(g, g.u(30, 370), g.u(16, 90), g.u(.8, 1.1), i < n - 2);
  barn(g, L(72), 204, 1);
  tree(g, L(g.u(170, 182)), 198, g.u(.9, 1));
  fence(g, side ? W - 214 - 69 : 214, 210, .9, 8);
  if (d >= 1) tree(g, L(g.u(336, 352)), 196, g.u(.85, .95));
  const rA = [[60, X => cow(g, X, 244, 1)], [58, X => tractor(g, X, 246, .95)]]; if (d >= 1) rA.push([56, X => scare(g, X, 240, .85)]);
  const pA = pack(g, rA.map(q => q[0]), 20, 380); rA.forEach((q, i) => q[1](pA[i]));
  const rB = [[26, X => hen(g, X, 268, 1)], [26, X => hen(g, X, 272, .9)], [40, X => sheep(g, X, 270, 1)], [50, X => hay(g, X, 270, .9)]];
  if (d >= 1) rB.push([42, X => dog(g, X, 274, .85)]); if (d >= 2) rB.push([54, X => flowers(g, X, 277, .8)]);
  const pB = pack(g, rB.map(q => q[0]), 10, 390); rB.forEach((q, i) => q[1](pB[i]));
  bfly(g, g.u(60, 340), g.u(150, 200), 1, true);
  if (d >= 1) bug(g, g.u(40, 360), g.u(220, 250), 1);
  return bg;
}

/* ---------- 겨울 마을 ---------- */
function snowman(g, x, y, s) {
  const sc = g.pk(CC), hb = g.pk(CC);
  return g.add({ x, y, s, fl: g.i(2), p: { sc, hb, bt: 3, ns: 1, al: 1, ht: 1 }, bb: [-26, -74, 26, 0],
    dr: p => ln('M-9 -38L-24 -46M-20 -44l-3 -5', '#6d4c41', 1.8) + (p.al ? ln('M9 -38L24 -46M20 -44l3 -5', '#6d4c41', 1.8) : '')
      + ci(0, -14, 14, '#fff') + ci(0, -36, 10, '#fff') + Array.from({ length: p.bt }, (_, i) => dot(0, -40 + i * 5, 1.4, INK)).join('')
      + ci(0, -53, 8, '#fff') + dot(-3, -55, 1.2, INK) + dot(3, -55, 1.2, INK) + (p.ns ? pa('M0 -53l8 1.5-8 1.5z', '#f77f00', ' stroke-width=".7"') : '')
      + rc(-9, -47, 18, 4, p.sc, ' rx="2"') + rc(4, -46, 4, 10, p.sc, ' rx="1.5"')
      + (p.ht ? rc(-6, -72, 12, 12, '#2b2b2b') + rc(-9, -61, 18, 2.4, '#2b2b2b') + rc(-6, -64, 12, 3, p.hb, NS) : ''),
    mu: [M('count', 1, '눈사람 단추', 0, -30, 5, { bt: 2 }), M('miss', 1, '당근 코', 4, -52, 4, { ns: 0 }), M('color', 1, '목도리 색', -4, -45, 6, { sc: g.oth(CC, sc) }),
      M('color', 1, '모자 띠', 0, -62.5, 5, { hb: g.oth(CC, hb) }), M('miss', 1, '나뭇가지 팔', 18, -43, 6, { al: 0 }), M('miss', 2, '눈사람 모자', 0, -67, 9, { ht: 0 })] });
}
const ORN = [[-8, -24], [7, -30], [-4, -40], [5, -48], [-11, -14], [11, -16], [0, -58]], ORNC = ['#e63946', '#ffd400', '#4fc3f7', '#ec4899', '#fff'];
function xtree(g, x, y, s) {
  const n = 5 + g.i(2), cols = Array.from({ length: n }, () => g.pk(ORNC)), ix = g.sh(Array.from({ length: n }, (_, i) => i)), a = ix[0], b = ix[1], gc = g.pk(GREEN);
  return g.add({ x, y, s, p: { gc, cols, oc: -1, om: -1, st: 1 }, bb: [-24, -85, 24, 0],
    dr: p => rc(-4, -12, 8, 12, '#8d6e63') + pa('M0 -40L-23 -10H23Z', p.gc) + pa('M0 -56L-19 -28H19Z', p.gc) + pa('M0 -72L-14 -46H14Z', p.gc)
      + p.cols.map((c, i) => i === p.om ? '' : ci(ORN[i][0], ORN[i][1], 2.6, i === p.oc ? '#7c3aed' : c, ' stroke-width=".8"')).join('')
      + (p.st ? pa('M0 -84l2 4.4 4.8.6-3.5 3.3.9 4.7-4.2-2.3-4.2 2.3.9-4.7-3.5-3.3 4.8-.6z', '#ffd400', ' stroke-width="1"') : ''),
    mu: [M('color', 1, '트리 장식 색', ORN[a][0], ORN[a][1], 4, { oc: a }), M('miss', 1, '트리 장식', ORN[b][0], ORN[b][1], 4, { om: b }), M('miss', 1, '트리 별', 0, -78, 6, { st: 0 }),
      M('color', 3, '트리 색', 0, -36, 16, { gc: g.oth(GREEN, gc) })] });
}
const SLEDC = ['#e63946', '#1d4ed8', '#2a9d8f', '#ffd400', '#7c3aed'];
function sled(g, x, y, s) {
  const c = g.pk(SLEDC.slice(0, 4));
  return g.add({ x, y, s, fl: g.i(2), p: { c, rp: 1, ns: 3 }, bb: [-26, -16, 28, 5],
    dr: p => ln('M-22 0H18Q24 0 24 -6', INK, 2) + ln('M-14 0V-7M10 0V-7', '#4a4a4a', 1.6) + rc(-20, -12, 36, 5, p.c, ' rx="2"')
      + Array.from({ length: p.ns }, (_, i) => ln(`M${-14 + i * 11} -12v5`, '#fff', 1)).join('') + (p.rp ? ln('M18 -10Q28 -6 26 4', '#a1887f', 1.2) : ''),
    mu: [M('color', 2, '썰매 색', -2, -9.5, 8, { c: g.oth(SLEDC, c) }), M('miss', 1, '썰매 끈', 24, -3, 5, { rp: 0 }), M('count', 1, '썰매 줄', 8, -9.5, 5, { ns: 2 })] });
}
const RIBC = ['#ffd400', '#fff', '#e63946', '#7c3aed'];
function gift(g, x, y, s) {
  const c = g.pk(['#1d4ed8', '#2a9d8f', '#ec4899', '#e63946', '#8bc34a']), rb = g.pk(RIBC.slice(0, 2));
  return g.add({ x, y, s, fl: g.i(2), p: { c, rb, bw: 1 }, bb: [-10, -24, 10, 0],
    dr: p => rc(-9, -16, 18, 16, p.c) + rc(-2, -16, 4, 16, p.rb, NS) + rc(-9, -10, 18, 3.4, p.rb, NS) + rc(-9, -16, 18, 16, 'none') + (p.bw ? pa('M0 -16q-8-8-7 0zM0 -16q8-8 7 0z', p.rb, ' stroke-width=".8"') : ''),
    mu: [M('color', 1, '선물 상자 색', -5, -4, 5, { c: g.oth(['#1d4ed8', '#2a9d8f', '#ec4899', '#f77f00', '#8bc34a'], c) }), M('color', 1, '리본 색', 0, -8, 5, { rb: g.oth(RIBC, rb) }), M('miss', 1, '리본 매듭', 0, -19, 4, { bw: 0 })] });
}
function flake(g, x, y, s, show) {
  return g.add({ x, y, s, p: { show }, bb: [-6, -6, 6, 6], dr: () => ln('M0 -5.5V5.5M-4.8 -2.8L4.8 2.8M-4.8 2.8L4.8 -2.8', '#7fa8d6', 1.3),
    mu: [show ? M('miss', 1, '눈송이', 0, 0, 6, { show: false }) : M('add', 1, '눈송이', 0, 0, 6, { show: true })] });
}
function sceneWinter(g, d) {
  const side = g.i(2), L = v => side ? W - v : v;
  let bg = rc(0, 0, W, HH, '#d6e6f5') + el(L(90), 190, 170, 40, '#eef5fc', NS) + rc(0, 192, W, 88, '#f7fbff', NS) + pa('M0 196Q50 186 100 196T200 196T300 196T400 196V200H0Z', '#fff', NS);
  for (let i = 0; i < 40; i++) bg += dot((i * 67) % 400 + 4, (i * 41) % 190 + 4, i % 2 ? 1.1 : 1.6, '#fff');
  for (let i = 0; i < 14; i++) bg += el((i * 59) % 400 + 8, 214 + (i * 23) % 60, 9, 1.6, '#e3edf7', NS);
  for (let i = 0, n = 2 + g.i(2); i < n; i++) cloud(g, 40 + i * (320 / n) + g.u(0, 40), g.u(22, 50), g.u(.7, .95));
  house(g, L(62), 198, 1, false);
  house(g, L(176), 198, .95, d >= 1);
  xtree(g, L(272), 204, 1.1);
  lamp(g, L(g.u(330, 340)), 210, .9);
  pine(g, L(g.u(374, 386)), 202, .9);
  for (let i = 0, n = 3 + d; i < n; i++) flake(g, g.u(20, 380), g.u(8, 100), g.u(.9, 1.2), i < n - 1);
  const rA = [[50, X => snowman(g, X, 250, 1)], [30, X => person(g, X, 252, .85)], [56, X => sled(g, X, 250, 1)]];
  if (d >= 1) rA.push([22, X => gift(g, X, 250, 1)]);
  const pA = pack(g, rA.map(q => q[0]), 14, 386); rA.forEach((q, i) => q[1](pA[i]));
  const rB = [[22, X => gift(g, X, 274, .95)], [30, X => person(g, X, 277, .85)], [42, X => dog(g, X, 277, .85)]];
  if (d >= 2) rB.push([22, X => gift(g, X, 276, .9)], [26, X => mailbox(g, X, 277, .9)]);
  const pB = pack(g, rB.map(q => q[0]), 14, 386); rB.forEach((q, i) => q[1](pB[i]));
  return bg;
}

/* ---------- 바닷속 ---------- */
const FISHC = ['#f77f00', '#ffd400', '#ec4899', '#7c3aed', '#2a9d8f', '#e63946'];
function fish(g, x, y, s) {
  const c = g.pk(FISHC), tc = g.pk(FISHC), ns = 2 + g.i(2);
  return g.add({ x, y, s, fl: g.i(2), p: { c, tc, ns, fn: 1, ey: 1 }, bb: [-16, -14, 23, 9],
    dr: p => pa('M11 0L22 -8V8Z', p.tc) + (p.fn ? pa('M-4 -7Q2 -14 8 -7Z', p.tc, ' stroke-width="1"') : '') + el(0, 0, 14, 8, p.c)
      + Array.from({ length: p.ns }, (_, i) => ln(`M${-1 + i * 5} -7Q${1 + i * 5} 0 ${-1 + i * 5} 7`, '#fff', 1.6)).join('')
      + ci(-8, -2, 2.6, '#fff', ' stroke-width=".8"') + (p.ey ? dot(-8.5, -2, 1.3, INK) : ''),
    mu: [M('count', 1, '물고기 줄무늬', -1 + (ns - 1) * 5, 0, 5, { ns: ns - 1 }), M('miss', 1, '등지느러미', 2, -10, 5, { fn: 0 }), M('color', 2, '물고기 색', -4, 3, 7, { c: g.oth(FISHC, c) }),
      M('color', 1, '꼬리 색', 18, 0, 5, { tc: g.oth(FISHC, tc) }), M('miss', 1, '물고기 눈동자', -8, -2, 3, { ey: 0 })] });
}
const JELC = ['#f8bbd0', '#ce93d8', '#b3e5fc', '#fff59d'];
function jelly(g, x, y, s) {
  const c = g.pk(JELC);
  return g.add({ x, y, s, p: { c, nt: 4, sp: 0 }, bb: [-13, -15, 13, 26],
    dr: p => Array.from({ length: p.nt }, (_, i) => { const X = -7.5 + i * 5; return ln(`M${X} 0q3 6 0 12q-3 6 0 12`, p.c, 1.6); }).join('')
      + pa('M-12 0Q-12 -14 0 -14Q12 -14 12 0Q6 3 0 0Q-6 3 -12 0Z', p.c) + (p.sp ? dot(-4, -7, 1.4, '#fff') + dot(3, -9, 1.2, '#fff') + dot(5, -4, 1, '#fff') : ''),
    mu: [M('count', 1, '해파리 다리', 7.5, 12, 6, { nt: 3 }), M('color', 2, '해파리 색', 0, -6, 9, { c: g.oth(JELC, c) }), M('add', 1, '해파리 점', 0, -7, 6, { sp: 1 })] });
}
const WEEDC = ['#43a047', '#2e7d32', '#7cb342', '#8d6e63'];
function weed(g, x, y, s) {
  const c = g.pk(WEEDC.slice(0, 3)), fo = g.i(3), FR = ['M-6 0Q-12 -16 -6 -30Q0 -42 -6 -54', 'M0 0Q6 -14 0 -26Q-6 -38 0 -48', 'M6 0Q12 -12 6 -24Q2 -32 8 -40'];
  return g.add({ x, y, s, fl: g.i(2), p: { c, fo: -1 }, bb: [-14, -56, 14, 0],
    dr: p => FR.map((d0, i) => i === p.fo ? '' : ln(d0, INK, 5) + ln(d0, p.c, 3)).join(''),
    mu: [M('count', 1, '해초 줄기', [-6, 0, 7][fo], [-42, -36, -30][fo], 7, { fo }), M('color', 2, '해초 색', 0, -14, 9, { c: g.oth(WEEDC, c) })] });
}
const CORC = ['#ff7f7f', '#f77f00', '#ec4899', '#ce93d8', '#ffd400'];
function coral(g, x, y, s) {
  const c = g.pk(CORC.slice(0, 4)), bo = g.i(3);
  const BR = ['M0 -12Q-8 -18 -10 -28', 'M0 -14Q2 -24 0 -34', 'M0 -10Q10 -14 12 -26'], tip = [[-10, -28], [0, -34], [12, -26]];
  return g.add({ x, y, s, fl: g.i(2), p: { c, bo: -1 }, bb: [-15, -38, 16, 0],
    dr: p => BR.map((d0, i) => i === p.bo ? '' : ln(d0, INK, 7) + ln(d0, p.c, 5) + ci(tip[i][0], tip[i][1], 3.2, p.c)).join('') + ln('M0 0V-14', INK, 7) + ln('M0 0V-14', p.c, 5),
    mu: [M('miss', 1, '산호 가지', tip[bo][0] * .85, tip[bo][1] * .85, 7, { bo }), M('color', 2, '산호 색', 0, -6, 7, { c: g.oth(CORC, c) })] });
}
const LOCKC = ['#ffd400', '#bdbdbd', '#e63946'];
function chest(g, x, y, s) {
  const lk = g.pk(LOCKC.slice(0, 2)), cn = g.i(2);
  return g.add({ x, y, s, fl: g.i(2), p: { lk, cn, st: 1, bd: '#8d6e63' }, bb: [-18, -26, 30, 0],
    dr: p => rc(-16, -14, 32, 14, p.bd) + pa('M-16 -14Q0 -28 16 -14Z', p.bd) + ln('M-10 -14V0M10 -14V0', '#5d4037', 2) + (p.st ? ln('M-12 -17Q0 -26 12 -17', '#ffd400', 1.6) : '')
      + rc(-3, -17, 6, 6, p.lk, ' stroke-width=".8"') + (p.cn ? ci(22, -2.5, 2.6, '#ffd400', ' stroke-width=".8"') + ci(27, -2, 2.4, '#ffd400', ' stroke-width=".8"') : ''),
    mu: [M('color', 1, '자물쇠 색', 0, -14, 4, { lk: g.oth(LOCKC, lk) }), M(cn ? 'miss' : 'add', 1, '금화', 24, -2, 5, { cn: 1 - cn }), M('color', 2, '보물상자 색', -8, -7, 7, { bd: '#3d5a80' }),
      M('miss', 1, '뚜껑 장식', 8, -21, 4, { st: 0 })] });
}
const SUBC = ['#ffd400', '#f77f00', '#e63946', '#2a9d8f'];
function sub(g, x, y, s) {
  const c = g.pk(SUBC.slice(0, 3));
  return g.add({ x, y, s, fl: g.i(2), p: { c, nw: 3, pe: 1, pr: 1 }, bb: [-31, -28, 37, 13],
    dr: p => (p.pe ? ln('M4 -14V-26H12', INK, 2) : '') + rc(-8, -18, 18, 10, p.c, ' rx="3"') + el(0, 0, 30, 12, p.c)
      + Array.from({ length: p.nw }, (_, i) => ci(-14 + i * 12, 0, 3.6, GLASS, ' stroke-width="1"')).join('') + (p.pr ? pa('M30 0l6 -6v12z', '#9e9e9e', ' stroke-width="1"') : ''),
    mu: [M('count', 1, '잠수함 창', 10, 0, 5, { nw: 2 }), M('miss', 1, '잠망경', 8, -22, 6, { pe: 0 }), M('color', 3, '잠수함 색', -4, -6, 12, { c: g.oth(SUBC, c) }), M('miss', 1, '프로펠러', 33, 0, 5, { pr: 0 })] });
}
const OCTC = ['#ec4899', '#ce93d8', '#f77f00', '#e63946'];
function octo(g, x, y, s) {
  const c = g.pk(OCTC);
  return g.add({ x, y, s, fl: g.i(2), p: { c, na: 5, sp: 2 }, bb: [-16, -32, 16, 1],
    dr: p => Array.from({ length: p.na }, (_, i) => { const X = -12 + i * 6, dd = `M${X} -10Q${X - 3} -3 ${X + 2} 0`; return ln(dd, INK, 4.6) + ln(dd, p.c, 2.8); }).join('')
      + el(0, -19, 13, 13, p.c) + dot(-4, -20, 1.5, INK) + dot(4, -20, 1.5, INK) + [[-6, -26], [5, -27]].slice(0, p.sp).map(q => dot(q[0], q[1], 1.8, '#fff')).join(''),
    mu: [M('count', 1, '문어 다리', 12, -4, 5, { na: 4 }), M('color', 2, '문어 색', 0, -14, 9, { c: g.oth(OCTC, c) }), M('count', 1, '문어 점', 5, -27, 4, { sp: 1 })] });
}
function bubbles(g, x, y, s) {
  return g.add({ x, y, s, p: { n: 4 }, bb: [-6, -38, 6, 3],
    dr: p => [[0, -4, 3], [2, -14, 2.4], [-1, -24, 3.2], [2, -34, 2]].slice(0, p.n).map(q => ci(q[0], q[1], q[2], 'rgba(255,255,255,.35)', ' stroke="#e3f2fd" stroke-width="1"')).join(''),
    mu: [M('count', 1, '물방울', 2, -34, 5, { n: 3 })] });
}
function sceneSea(g, d) {
  const side = g.i(2), L = v => side ? W - v : v;
  let bg = rc(0, 0, W, HH, '#1976b8') + rc(0, 0, W, 70, '#2b8fd0', NS) + rc(0, 150, W, 130, '#14639f', NS)
    + pa('M40 0L90 0L30 200L0 200Z', 'rgba(255,255,255,.07)', NS) + pa('M220 0L260 0L200 220L170 220Z', 'rgba(255,255,255,.06)', NS)
    + pa('M0 240Q60 226 120 238T240 236T400 234V280H0Z', '#e9d29b', NS) + el(L(40), 246, 30, 12, '#8d8d8d', NS) + el(L(370), 244, 26, 10, '#9e9e9e', NS);
  for (let i = 0; i < 24; i++) bg += dot((i * 71) % 400 + 4, 248 + (i * 37) % 30, .9, '#cdb57c');
  sub(g, L(g.u(280, 330)), g.u(44, 58), .9);
  jelly(g, L(g.u(60, 120)), g.u(28, 44), 1);
  const r1 = [[46, X => fish(g, X, g.u(96, 116), 1)], [46, X => fish(g, X, g.u(100, 122), .9)]]; if (d >= 1) r1.push([40, X => fish(g, X, g.u(96, 118), .8)]);
  const p1 = pack(g, r1.map(q => q[0]), 14, 386); r1.forEach((q, i) => q[1](p1[i]));
  const r2 = [[44, X => fish(g, X, g.u(164, 180), 1)], [20, X => bubbles(g, X, g.u(196, 210), 1)], [30, X => jelly(g, X, g.u(146, 160), .85)]];
  if (d >= 2) r2.push([44, X => fish(g, X, g.u(170, 186), .85)]);
  const p2 = pack(g, r2.map(q => q[0]), 14, 386); r2.forEach((q, i) => q[1](p2[i]));
  const r3 = [[30, X => weed(g, X, 256, 1)], [34, X => coral(g, X, 258, 1)], [50, X => chest(g, X, 262, 1)], [30, X => weed(g, X, 262, .9)]];
  if (d >= 1) r3.push([38, X => octo(g, X, 266, .95)]); if (d >= 2) r3.push([34, X => coral(g, X, 264, .9)]);
  const p3 = pack(g, r3.map(q => q[0]), 10, 390); r3.forEach((q, i) => q[1](p3[i]));
  const r4 = [[34, X => crab(g, X, 278, .85)], [16, X => star(g, X, 276, 1)]]; if (d >= 1) r4.push([16, X => star(g, X, 277, .9)]);
  const p4 = pack(g, r4.map(q => q[0]), 20, 380); r4.forEach((q, i) => q[1](p4[i]));
  return bg;
}

/* ---------- 놀이공원 ---------- */
const RINGC = ['#e63946', '#1d4ed8', '#7c3aed', '#2a9d8f'];
function ferris(g, x, y, s) {
  const n = 8, cols = Array.from({ length: n }, () => g.pk(CC)), ix = g.sh(Array.from({ length: n }, (_, i) => i)), a = ix[0], b = ix[1], rcol = g.pk(RINGC);
  const P = i => { const an = i * Math.PI / 4 + Math.PI / 8; return [Math.cos(an) * 46, -62 + Math.sin(an) * 46]; };
  return g.add({ x, y, s, p: { cols, ci: -1, cx: g.oth(CC, cols[a]), co: -1, rcol, fg: 1 }, bb: [-56, -122, 56, 2],
    dr: p => { let o = ln('M0 -62L-30 0M0 -62L30 0', '#6d4c41', 3) + ln('M-36 0H36', '#6d4c41', 3);
      for (let i = 0; i < n; i++) { const q = P(i); o += ln(`M0 -62L${f(q[0])} ${f(q[1])}`, '#9e9e9e', 1); }
      o += ci(0, -62, 46, 'none', ` stroke="${p.rcol}" stroke-width="3"`) + ci(0, -62, 4, p.rcol);
      for (let i = 0; i < n; i++) { if (i === p.co) continue; const q = P(i); o += rc(q[0] - 5, q[1] - 2, 10, 9, i === p.ci ? p.cx : p.cols[i], ' rx="2.5" stroke-width="1"'); }
      return o + ln('M0 -108V-120', INK, 1) + (p.fg ? pa('M0 -120l9 3-9 3z', '#e63946', ' stroke-width=".8"') : ''); },
    mu: [M('color', 1, '관람차 칸 색', P(a)[0], P(a)[1] + 2.5, 7, { ci: a }), M('count', 1, '관람차 칸', P(b)[0], P(b)[1] + 2.5, 7, { co: b }),
      M('color', 3, '관람차 바퀴', -33, -95, 10, { rcol: g.oth(RINGC, rcol) }), M('miss', 1, '꼭대기 깃발', 4, -117, 5, { fg: 0 })] });
}
function balloons(g, x, y, s) {
  const B = [[-10, -40], [0, -46], [10, -40], [-5, -31], [6, -32]], cols = B.map(() => g.pk(CC)), ix = g.sh([0, 1, 2, 3, 4]), a = ix[0], b = ix[1];
  return g.add({ x, y, s, p: { cols, ci: -1, cx: g.oth(CC, cols[a]), bo: -1 }, bb: [-17, -54, 17, 0],
    dr: p => B.map((q, i) => i === p.bo ? '' : ln(`M0 0L${q[0]} ${q[1] + 7}`, '#777', .7)).join('') + B.map((q, i) => i === p.bo ? '' : el(q[0], q[1], 6, 7.2, i === p.ci ? p.cx : p.cols[i], ' stroke-width="1"')).join(''),
    mu: [M('color', 1, '풍선 색', B[a][0], B[a][1], 6, { ci: a }), M('count', 1, '풍선', B[b][0], B[b][1], 6, { bo: b })] });
}
const CARTC = ['#4fc3f7', '#ec4899', '#ffd400', '#8bc34a'], SCOOP = ['#ec4899', '#fff3e0', '#8d6e63', '#8bc34a', '#7c3aed'];
function icecart(g, x, y, s) {
  const c = g.pk(CARTC), sc = g.pk(SCOOP.slice(0, 4));
  return g.add({ x, y, s, fl: g.i(2), p: { c, sc, ns: 3, wf: 1, ch: 1 }, bb: [-30, -66, 31, 0],
    dr: p => rc(-1, -56, 2, 30, '#9e9e9e') + pa('M-26 -52Q0 -66 26 -52Z', '#fff') + Array.from({ length: p.ns }, (_, i) => pa(`M${-18 + i * 13} -55l6 -2.6v6h-6z`, '#e63946', NS)).join('') + pa('M-26 -52Q0 -66 26 -52Z', 'none')
      + rc(-24, -30, 48, 22, p.c, ' rx="3"') + rc(-24, -30, 48, 4, '#fff', NS) + rc(-24, -30, 48, 22, 'none', ' rx="3"')
      + pa('M-6 -14L0 -2L6 -14Z', '#e9c46a', ' stroke-width=".8"') + ci(0, -17, 5, p.sc, ' stroke-width=".8"')
      + ci(-14, -5, 5, '#333') + (p.wf ? ci(14, -5, 5, '#333') : '') + (p.ch ? ln('M24 -24h6v-6', INK, 2) : ''),
    mu: [M('color', 1, '아이스크림 색', 0, -16, 6, { sc: g.oth(SCOOP, sc) }), M('color', 2, '수레 색', -14, -20, 8, { c: g.oth(CARTC, c) }), M('miss', 1, '수레 바퀴', 14, -5, 6, { wf: 0 }),
      M('count', 1, '차양 줄무늬', 11, -55, 5, { ns: 2 }), M('miss', 1, '수레 손잡이', 27, -27, 5, { ch: 0 })] });
}
const TICK = [['매표소', '메표소'], ['입장권', '입잠권'], ['TICKET', 'TICKFT'], ['놀이공원', '놀이공윈']];
function booth(g, x, y, s) {
  const w = g.pk(TICK), r0 = g.pk(RINGC);
  return g.add({ x, y, s, p: { t: w[0], rf: r0, fg: 1, wn: 1, st: 4 }, bb: [-34, -96, 34, 0],
    dr: p => rc(-28, -60, 56, 60, '#fff3e0') + rc(-22, -58, 44, 11, '#fff', ' stroke-width="1"') + tx(0, -49.5, w[0].length > 3 ? 7.5 : 9, INK, p.t)
      + (p.wn ? rc(-16, -44, 32, 18, GLASS, ' stroke-width="1"') + ln('M0 -44v18', INK, 1) : rc(-16, -44, 32, 18, '#6d4c41', ' stroke-width="1"'))
      + rc(-22, -26, 44, 4, '#8d6e63') + Array.from({ length: p.st }, (_, i) => rc(-26 + i * 14, -14, 7, 12, '#e63946', NS)).join('') + rc(-28, -60, 56, 60, 'none')
      + pa('M-34 -60L0 -84L34 -60Z', p.rf) + ln('M0 -84V-96', INK, 1.2) + (p.fg ? pa('M0 -96l10 3.5-10 3.5z', '#ffd400', ' stroke-width=".8"') : ''),
    mu: [M('text', 1, '매표소 간판', 0, -53, 12, { t: w[1] }), M('color', 2, '매표소 지붕', -14, -66, 8, { rf: g.oth(RINGC, r0) }), M('miss', 1, '지붕 깃발', 5, -92, 5, { fg: 0 }),
      M('shape', 2, '매표 창구', 0, -35, 10, { wn: 0 }), M('count', 1, '아래 줄무늬', 19.5, -8, 5, { st: 3 })] });
}
function sceneFun(g, d) {
  const side = g.i(2), L = v => side ? W - v : v;
  let bg = rc(0, 0, W, 200, '#cdeefd') + rc(0, 188, W, 14, '#7cb342', NS) + rc(0, 200, W, 80, '#efe2cf', NS);
  for (let i = 0; i < 20; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) bg += rc(i * 20, 204 + j * 19, 20, 19, '#e6d5bd', NS);
  sun(g, L(g.u(30, 60)), g.u(26, 34), .8);
  for (let i = 0, n = 2 + g.i(2); i < n; i++) cloud(g, 60 + i * (260 / n) + g.u(0, 30), g.u(26, 60), g.u(.7, .9));
  ferris(g, L(300), 200, 1.15);
  bunting(g, L(140), 12, .85, 6 + (d >= 1 ? 1 : 0), null);
  booth(g, L(80), 206, 1);
  tree(g, L(g.u(172, 186)), 200, .9);
  if (d >= 1) lamp(g, L(g.u(216, 224)), 206, .85);
  for (let i = 0, n = 1 + g.i(2) + 2; i < n; i++) bird(g, g.u(30, 370), g.u(40, 110), g.u(.8, 1.1), i < n - 2);
  const rA = [[60, X => icecart(g, X, 246, 1)], [34, X => person(g, X, 248, .85, { bal: 1 })], [52, X => bench(g, X, 240, .95)]];
  if (d >= 1) rA.push([30, X => person(g, X, 246, .85)]);
  const pA = pack(g, rA.map(q => q[0]), 14, 386); rA.forEach((q, i) => q[1](pA[i]));
  const rB = [[60, X => { person(g, X - 12, 277, .85); balloons(g, X + 13, 256, .9); }], [42, X => dog(g, X, 277, .85)]];
  if (d >= 1) rB.push([30, X => person(g, X, 278, .85)]); if (d >= 2) rB.push([54, X => flowers(g, X, 278, .8)]);
  const pB = pack(g, rB.map(q => q[0]), 14, 386); rB.forEach((q, i) => q[1](pB[i]));
  return bg;
}

const THEMES = [{ nm: '거리', ic: 'storefront', fn: sceneStreet }, { nm: '거실', ic: 'couch', fn: sceneLiving }, { nm: '주방', ic: 'cooking-pot', fn: sceneKitchen }, { nm: '공원', ic: 'tree', fn: scenePark }, { nm: '바닷가', ic: 'umbrella-simple', fn: sceneBeach },
  { nm: '교실', ic: 'chalkboard-teacher', fn: sceneClass }, { nm: '캠핑장', ic: 'tent', fn: sceneCamp }, { nm: '농장', ic: 'barn', fn: sceneFarm },
  { nm: '겨울 마을', ic: 'snowflake', fn: sceneWinter }, { nm: '바닷속', ic: 'fish', fn: sceneSea }, { nm: '놀이공원', ic: 'ticket', fn: sceneFun }];

/* ---------- 장면 생성 · 렌더 ---------- */
function scene(th, sd, dens) {
  const g = Gx(sd), bg = THEMES[th % THEMES.length].fn(g, dens | 0);
  return { bg, els: g.els };
}
const wk = e => e.s * (e.p.k || 1);
function wpos(e, at) { const k = wk(e); return { x: e.x + (e.fl ? -1 : 1) * at[0] * k, y: e.y + at[1] * k, r: at[2] * k }; }
function wbb(e) { const k = wk(e), b = e.bb, xs = [e.x + (e.fl ? -1 : 1) * b[0] * k, e.x + (e.fl ? -1 : 1) * b[2] * k]; return [Math.min(xs[0], xs[1]), e.y + b[1] * k, Math.max(xs[0], xs[1]), e.y + b[3] * k]; }
const circBox = (c, b, pad) => { const dx = Math.max(b[0] - c.x, 0, c.x - b[2]), dy = Math.max(b[1] - c.y, 0, c.y - b[3]); return Math.hypot(dx, dy) < c.rr + (pad || 0); };
function elSVG(e, pt) {
  const p = pt ? Object.assign({}, e.p, pt) : e.p; if (p.show === false) return '';
  const k = e.s * (p.k || 1);
  return `<g transform="translate(${f(e.x)} ${f(e.y)}) scale(${f(e.fl ? -k * 100 : k * 100) / 100} ${f(k * 100) / 100})${p.rot ? ` rotate(${p.rot})` : ''}">${e.dr(p)}</g>`;
}
function picBody(sc, D) {
  const pts = {};
  if (D) for (const d of D) { const e = sc.els[d.e], m = e && e.mu[d.m]; if (m) pts[d.e] = Object.assign(pts[d.e] || {}, m.pt); }
  return sc.bg + `<g stroke="${INK}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${sc.els.map((e, i) => elSVG(e, pts[i])).join('')}</g>`;
}
/* 차이 고르기: 서로 겹치지 않고, 뒤에 그려지는 물건에 가려지지 않는 디테일만 */
function pickDiffs(sc, cf, relax) {
  const els = sc.els, bbs = els.map(wbb), vis = els.map(e => e.p.show !== false), cands = [], M_ = 7;
  els.forEach((e, ei) => e.mu.forEach((m, mi) => {
    const w = wpos(e, m.at); if (w.x < M_ || w.x > W - M_ || w.y < M_ || w.y > HH - M_) return;
    const c = { ei, mi, k: m.k, sz: m.sz, lb: m.lb, x: w.x, y: w.y, rr: w.r, hr: Math.max(cf.hr - (relax ? 3 : 0), w.r + 4), keys: Object.keys(m.pt), add: m.pt.show === true };
    for (let j = ei + 1; j < els.length; j++) if (vis[j] && circBox(c, bbs[j], 1)) return;
    cands.push(c);
  }));
  const wt = cf.szw;
  for (let att = 0; att < 40; att++) {
    const pool = h.shuffle(cands), ch = [], kc = {};
    const ok = c => ch.every(d => {
      if (Math.hypot(c.x - d.x, c.y - d.y) < c.hr + d.hr - 2) return false;
      if (c.ei === d.ei && (ch.filter(z => z.ei === c.ei).length >= 2 || c.keys.some(k => d.keys.includes(k)))) return false;
      if (c.add && d.ei < c.ei && circBox(d, bbs[c.ei], 1)) return false;
      if (d.add && c.ei < d.ei && circBox(c, bbs[d.ei], 1)) return false;
      if (c.k === 'miss' && els[c.ei].mu[c.mi].pt.show === false && d.ei === c.ei) return false;
      if (d.k === 'miss' && els[d.ei].mu[d.mi].pt.show === false && d.ei === c.ei) return false;
      return true; });
    for (let sl = 0; sl < cf.nd; sl++) {
      let r = Math.random() * (wt[0] + wt[1] + wt[2]), tsz = r < wt[0] ? 1 : r < wt[0] + wt[1] ? 2 : 3;
      let v = pool.filter(c => c.sz === tsz && ok(c));
      if (!v.length) v = pool.filter(c => wt[c.sz - 1] > 0 && ok(c));
      if (!v.length && relax) v = pool.filter(ok);
      if (!v.length) break;
      const mn = Math.min(...v.map(c => kc[c.k] || 0)), v2 = v.filter(c => (kc[c.k] || 0) === mn || Math.random() < .25);
      const c = v2[Math.floor(Math.random() * v2.length)];
      ch.push(c); kc[c.k] = (kc[c.k] || 0) + 1; pool.splice(pool.indexOf(c), 1);
    }
    if (ch.length === cf.nd) return h.shuffle(ch).map(c => ({ e: c.ei, m: c.mi, k: c.k, lb: c.lb, x: Math.round(c.x), y: Math.round(c.y), hr: Math.round(c.hr) }));
  }
  return null;
}
function newRound(cf, th) {
  for (let t = 0; t < 40; t++) { const sd = 1 + Math.floor(Math.random() * 2147483646), sc = scene(th, sd, cf.dens), D = pickDiffs(sc, cf, t >= 20); if (D) return { th, sd, D }; }
  for (;;) { const sd = 1 + Math.floor(Math.random() * 2147483646), D = pickDiffs(scene(th, sd, 0), Object.assign({}, cf, { szw: [1, 1, 1] }), true); if (D) return { th, sd, D, dens: 0 }; }
}
const PCACHE = new Map();
function pics(st) {
  const key = `${st.th}|${st.sd}|${st.dn}`;
  let v = PCACHE.get(key);
  if (!v) { const sc = scene(st.th, st.sd, st.dn); v = [picBody(sc, null), picBody(sc, st.D)]; PCACHE.set(key, v); if (PCACHE.size > 8) PCACHE.delete(PCACHE.keys().next().value); }
  return v;
}
function sceneSVG(body, marks, act, extra, label) {
  return `<svg class="spot-svg" viewBox="0 0 ${W} ${HH}" ${act ? 'data-act="spot-click"' : ''} role="img" aria-label="${label}">${body}${marks || ''}${extra || ''}</svg>`;
}
const ring = (d, cls) => `<circle class="spot-ring ${cls}" cx="${d.x}" cy="${d.y}" r="${d.hr}"/>`;

/* 이 브라우저의 라운드별 찾기 상태 */
function myState(c) {
  const st = c.st, u = c.ui;
  if (u.sr !== st.r) {
    const a = c.acts[c.me], same = a && a.r === st.r;
    u.sr = st.r; u.f = same && Array.isArray(a.f) ? a.f.slice() : []; u.m = same ? (a.m | 0) : 0;
    u.t0 = Date.now(); u.miss = null; u.qr = null;
  }
  if (st.ph === 'q' && u.qr !== st.r) { const a = c.acts[c.me], same = a && a.r === st.r; u.qr = st.r; u.t0 = same && a.t != null ? a.at - a.t : Date.now(); }
  return u;
}
function cleanF(f, nd) { return Array.isArray(f) ? Array.from(new Set(f.filter(i => Number.isInteger(i) && i >= 0 && i < (nd || 5)))) : []; }

/* 대표 그림: 작은 거리 장면 두 장, 한 곳이 다름 */
const ART = (() => {
  const g = Gx(7);
  sun(g, 150, 34, .7); cloud(g, 50, 40, .7); house(g, 95, 150, 1, false); tree(g, 160, 154, .8);
  const sc = { bg: rc(0, 0, W, HH, '#cfe9f7') + rc(0, 150, W, 130, '#9ccc65', NS), els: g.els };
  const L = picBody(sc, null), w = wpos(g.els[2], g.els[2].mu[0].at), R = picBody(sc, [{ e: 2, m: 0 }]) + `<circle cx="${f(w.x)}" cy="${f(w.y)}" r="14" fill="none" stroke="#000" stroke-width="4"/>`;
  const pic = (x, b) => `<g transform="translate(${x} 70)"><rect x="-6" y="-6" width="182" height="152" rx="6" fill="#2f2a26"/><svg x="0" y="0" width="170" height="140" viewBox="20 0 180 148">${b}</svg></g>`;
  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="200" cy="246" rx="180" ry="14" fill="rgba(0,0,0,.1)"/>${pic(20, L)}${pic(210, R)}</svg>`;
})();

document.head.insertAdjacentHTML('beforeend', `<style>
.g-spot .spot-pics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}
.g-spot .spot-pic{margin:0}
.g-spot .spot-pics.one{grid-template-columns:1fr;max-width:680px;margin:0 auto}
.g-spot .spot-mem{text-align:center;margin:4px 0 12px;font-weight:700;font-size:16px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.g-spot .spot-mem .big{font-size:22px}
.g-spot .spot-pic figcaption{font-weight:700;font-size:14px;margin-bottom:6px;color:var(--mut);text-align:center}
.g-spot .spot-pic.go figcaption{color:var(--ink)}
.g-spot .spot-frame{padding:4px;background:#fff;border:6px solid #2f2a26;border-radius:6px;box-shadow:0 0 0 1px #000,var(--sh1);position:relative}
.g-spot .spot-svg{display:block;width:100%;height:auto;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.g-spot .spot-pic.go .spot-svg{cursor:crosshair}
.g-spot .spot-ring{fill:none;stroke-width:3.5}
.g-spot .spot-ring.ok{stroke:#15803d}
.g-spot .spot-ring.no{stroke:#c2261d;stroke-dasharray:6 4}
.g-spot .spot-stat{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.g-spot .phase h2 .ph,.g-spot .phase h2 .ph-fill{vertical-align:-3px}
.g-spot .spot-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.g-spot .spot-rd{gap:5px;padding:8px 12px}
.g-spot .spot-rd i{width:10px;height:10px;border-radius:50%;background:#cfcfcf;display:inline-block}
.g-spot .spot-rd i.dn{background:#000}
.g-spot .spot-rd i.nw{background:#000;animation:spot-pl 1.2s ease-in-out infinite}
@keyframes spot-pl{50%{transform:scale(1.45)}}
.g-spot .spot-who{display:inline-flex;align-items:center;gap:6px;font-weight:700;min-width:0}
.g-spot .spot-who>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-spot .spot-pcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:8px;margin-top:10px}
.g-spot .spot-pc{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 0 0 1px var(--line);display:grid;gap:6px;align-content:start;position:relative}
.g-spot .spot-pc.ok{box-shadow:0 0 0 2px var(--ok)}
.g-spot .spot-pc .tag{position:absolute;top:8px;right:10px;font-weight:700;font-size:14px}
.g-spot .spot-bar{height:8px;border-radius:99px;background:#e6e6e6;overflow:hidden}
.g-spot .spot-bar b{display:block;height:100%;background:#000;border-radius:99px;transform-origin:left;animation:spot-grow .6s ease-out both}
@keyframes spot-grow{from{transform:scaleX(0)}}
.g-spot .spot-mark{font-size:52px;line-height:1;display:inline-block}
.g-spot .spot-sh{animation:spot-sh .45s}
@keyframes spot-sh{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.g-spot .spot-crown{color:#e0a800}
.g-spot .spot-hist{display:grid;gap:8px}
.g-spot .spot-hr{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border-radius:14px;padding:10px 12px}
.g-spot .spot-hr .n{width:30px;height:30px;border-radius:50%;background:#000;color:#fff;display:grid;place-items:center;font-weight:700;flex:none;font-size:14px}
.g-spot .spot-ppl{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.g-spot .spot-pp{display:inline-flex;align-items:center;gap:5px;background:var(--card);border-radius:999px;padding:3px 10px 3px 3px;font-size:13px;font-weight:700}
.g-spot .spot-pic figcaption .ph,.g-spot .spot-pic figcaption .ph-fill{vertical-align:-2px}
.g-spot .spot-ring.ok{animation:spot-ring .45s cubic-bezier(.2,.8,.3,1.3) both;transform-box:fill-box;transform-origin:center}
@keyframes spot-ring{from{transform:scale(1.9);opacity:0}}
.g-spot .spot-x{animation:spot-fade .9s ease-out both}
@keyframes spot-fade{0%{opacity:1}70%{opacity:1}100%{opacity:.25}}
.g-spot .spot-icons{gap:4px;font-size:20px;padding:6px 12px;flex-wrap:wrap}
.g-spot .spot-icons .ph{color:#c4c4c4}
.g-spot .spot-icons .on{color:#000}
.g-spot .spot-icons .hp{color:#e63946}
.g-spot .spot-icons .gone{color:#c4c4c4}
.g-spot .spot-hero{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.g-spot .spot-kinds{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.g-spot .spot-hint{margin:4px 0 10px;font-size:14px;color:var(--mut);display:flex;align-items:center;gap:6px;flex-wrap:wrap}
</style>`);

BIS.reg('spot', {
  name: '틀린그림찾기', cat: 'puzzle', tag: '관찰력 스피드', min: 1, time: '약 7분', noChat: true,
  blurb: '원본을 잠깐 외운 뒤, 바뀐 그림만 보고 달라진 곳을 찾아라.',
  diffs: CFG.map(x => `원본 ${x.mt / 1000}초·${x.nd}곳·${x.qt / 1000}초·실수 ${x.miss}`),
  icon: `<svg viewBox="0 0 64 64"><rect x="4" y="14" width="26" height="36" rx="4" fill="#cfe9f7" stroke="#3a3a40" stroke-width="2"/><rect x="34" y="14" width="26" height="36" rx="4" fill="#cfe9f7" stroke="#3a3a40" stroke-width="2"/><path d="M9 38L17 30L25 38V48H9Z" fill="#f4d6a0" stroke="#3a3a40" stroke-width="1.6"/><path d="M39 38L47 30L55 38V48H39Z" fill="#f4d6a0" stroke="#3a3a40" stroke-width="1.6"/><rect x="14" y="40" width="5" height="5" fill="#1d4ed8"/><rect x="44" y="40" width="5" height="5" fill="#e63946"/><circle cx="46.5" cy="42.5" r="7" fill="none" stroke="#000" stroke-width="2.5"/></svg>`,
  art: ART,
  rules: [
    '먼저 원본 그림이 10초 안팎으로 나와요. 거리·거실·교실·농장·캠핑장·바닷속·놀이공원 등 11가지 장면 중 하나예요. 잘 외워 두세요!',
    '원본이 사라지면 바뀐 그림만 남아요. 창문 하나, 시계 바늘, 단추 개수, 꽃 색, 간판 글자처럼 작은 곳이 달라져 있어요.',
    '기억을 떠올려 바뀐 그림에서 달라진 곳을 누르세요. 찾을 때마다 1점이에요. 라운드가 끝나면 원본과 정답을 함께 보여 줘요.',
    '틀린 곳을 정해진 횟수만큼 누르면 그 라운드는 더 누를 수 없어요. 다 먼저 찾은 사람은 보너스 2점!',
    `난이도가 높을수록 원본을 보는 시간이 짧아지고, 물건이 많아지며 차이는 더 작고 많아져요. 모두 ${ROUNDS}라운드예요.`
  ],
  init(order, now, R) {
    const cf = h.clone(h.byDiff(R, CFG)), tq = h.shuffle(THEMES.map((_, i) => i)), rd = newRound(cf, tq[0]);
    return { r: 1, R: ROUNDS, cf, tq, ph: 'mem', start: now, end: now + MT({ cf }), th: rd.th, sd: rd.sd, dn: rd.dens != null ? rd.dens : cf.dens, D: rd.D, got: {}, full: {}, res: null, hist: [] };
  },
  timer(st) { return st ? st.end : null; },
  pending(c) {
    const st = c.st; if (st.ph !== 'q') return [];
    return c.order.filter(p => { const a = c.acts[p], ok = a && a.r === st.r; return c.present.has(p) && (st.got[p] || 0) < st.cf.nd && !(ok && (a.m | 0) >= st.cf.miss); });
  },
  resolve(R, acts, present, now) {
    const st = R.st, live = R.order.filter(p => present.has(p)), ND = st.cf.nd;
    let ch = false;
    if (st.ph === 'mem') {
      if (now < st.end) return false;
      st.ph = 'q'; st.start = now; st.end = now + st.cf.qt; return true;
    }
    if (st.ph === 'q') {
      for (const p of R.order) {
        const a = acts[p]; if (!a || a.r !== st.r) continue;
        const n = cleanF(a.f, ND).length, prev = st.got[p] || 0;
        if (n > prev) { R.score[p] = (R.score[p] || 0) + (n - prev); st.got[p] = n; ch = true; }
        if (n === ND && st.full[p] == null) { st.full[p] = [+a.t || 0, a.at || 0]; ch = true; }
      }
      const doneOrLocked = p => (st.got[p] || 0) >= ND || (acts[p] && acts[p].r === st.r && (acts[p].m | 0) >= st.cf.miss);
      const allDone = live.length > 0 && live.every(doneOrLocked);
      if (allDone || now >= st.end) {
        const fulls = Object.keys(st.full).sort((a, b) => st.full[a][0] - st.full[b][0] || st.full[a][1] - st.full[b][1]);
        const first = fulls[0] || null;
        if (first) R.score[first] = (R.score[first] || 0) + 2;
        const fmap = {}; for (const p of R.order) { const a = acts[p]; fmap[p] = a && a.r === st.r ? cleanF(a.f, ND) : []; }
        st.res = { first, got: Object.assign({}, st.got), f: fmap };
        st.hist.unshift({ r: st.r, th: st.th, first, got: Object.assign({}, st.got) });
        st.ph = 'res'; st.end = now + RT; ch = true;
      }
      return ch;
    }
    if (st.ph === 'res' && now >= st.end) {
      if (st.r >= st.R) { R.phase = 'end'; return true; }
      const tq = st.tq || [0, 1, 2, 3, 4], rd = newRound(st.cf, tq[st.r % tq.length]);
      Object.assign(st, { r: st.r + 1, ph: 'mem', start: now, end: now + MT(st), th: rd.th, sd: rd.sd, dn: rd.dens != null ? rd.dens : st.cf.dens, D: rd.D, got: {}, full: {}, res: null });
      return true;
    }
    return false;
  },
  view(c) {
    const st = c.st, u = myState(c), q = st.ph === 'q', ND = st.cf.nd, MAXMISS = st.cf.miss, TH = THEMES[st.th % THEMES.length];
    const locked = u.m >= MAXMISS, done = u.f.length >= ND, canClick = q && c.inGame && !locked && !done;
    const P = pics(st);
    const mem = st.ph === 'mem';
    let out = `<div class="phase"><h2>${ic('magnifying-glass', true)} 틀린그림찾기</h2><div class="spot-top">${rdots(st.r, st.R)}<span class="pill">${ic(TH.ic)} ${TH.nm}</span>${tmr(st.end, mem ? MT(st) : q ? st.cf.qt : RT)}</div></div>`;
    if (mem) {
      return out + `<p class="spot-mem">${ic('eye', true)} <span class="big">원본을 기억하세요</span><span class="mut">${MT(st) / 1000}초 뒤 사라지고 바뀐 그림만 남아요 · 달라진 곳 ${ND}군데</span></p>
        <div class="spot-pics one"><figure class="spot-pic go"><figcaption>${ic('image')} 원본</figcaption><div class="spot-frame">${sceneSVG(P[0], '', false, '', '원본 그림')}</div></figure></div>
        <div class="spot-pcs">${c.order.map(p => `<div class="spot-pc">${who(c, p, 24)}</div>`).join('')}</div>`;
    }
    let marks = '';
    if (q) { for (const i of u.f) { const d = st.D[i]; if (d) marks += ring(d, 'ok'); } }
    else { const mf = (st.res.f[c.me] || []); st.D.forEach((d, i) => { marks += ring(d, mf.includes(i) ? 'ok' : 'no'); }); }
    const missX = q && u.miss ? `<g class="spot-x" stroke="#c2261d" stroke-width="3.5" stroke-linecap="round"><line x1="${u.miss.x - 7}" y1="${u.miss.y - 7}" x2="${u.miss.x + 7}" y2="${u.miss.y + 7}"/><line x1="${u.miss.x + 7}" y1="${u.miss.y - 7}" x2="${u.miss.x - 7}" y2="${u.miss.y + 7}"/></g>` : '';
    if (canClick) out += `<p class="spot-hint">${ic('hand-tap', true)} 원본을 떠올리며 달라진 곳을 누르세요</p>`;
    out += q ? `<div class="spot-pics one">
      <figure class="spot-pic${canClick ? ' go' : ''}"><figcaption>${ic('image-square')} 바뀐 그림</figcaption><div class="spot-frame">${sceneSVG(P[1], marks, canClick, missX, '바뀐 그림')}</div></figure></div>`
      : `<div class="spot-pics">
      <figure class="spot-pic"><figcaption>${ic('image')} 원본</figcaption><div class="spot-frame">${sceneSVG(P[0], marks, false, '', '원본 그림')}</div></figure>
      <figure class="spot-pic"><figcaption>${ic('image-square')} 바뀐 그림</figcaption><div class="spot-frame">${sceneSVG(P[1], marks, false, '', '바뀐 그림')}</div></figure></div>`;
    if (q) {
      if (!c.inGame) out += `<p class="banner info">${ic('eye')} 관전 중</p>`;
      else {
        out += `<div class="spot-stat"><span class="pill spot-icons" aria-label="찾은 곳 ${u.f.length}/${ND}">${Array.from({ length: ND }, (_, i) => i).map(i => i < u.f.length ? ic('magnifying-glass', true, 'on') : ic('magnifying-glass')).join('')}</span>
          <span class="pill spot-icons${u.miss ? ' spot-sh' : ''}" aria-label="남은 기회 ${Math.max(0, MAXMISS - u.m)}">${Array.from({ length: MAXMISS }, (_, i) => i < MAXMISS - u.m ? ic('heart', true, 'hp') : ic('heart-break', false, 'gone')).join('')}</span></div>`;
        if (done) out += `<p class="banner ok pop">${ic('seal-check', true)} ${ND}군데 모두 찾음!</p>`;
        else if (locked) out += `<p class="banner bad spot-sh">${ic('lock', true)} 잠김 · 남은 차이 ${ND - u.f.length}군데</p>`;
      }
      out += `<div class="spot-pcs">${c.order.map(p => { const g = st.got[p] || 0; return `<div class="spot-pc${g >= ND ? ' ok' : ''}">${who(c, p, 24)}<div class="spot-bar"><b style="width:${(g / ND * 100).toFixed(1)}%"></b></div></div>`; }).join('')}</div>`;
    } else {
      const res = st.res;
      out += `<div class="spot-kinds pop">${st.D.map(d => `<span class="pill">${ic(KICON[d.k] || 'circle')} ${h.esc(d.lb || '')} ${KIND[d.k] || ''}</span>`).join('')}</div>`;
      out += `<div class="panel pop" style="margin-top:12px">${res.first ? `<div class="spot-hero"><span class="spot-mark spot-crown">${ic('crown', true)}</span>${who(c, res.first, 40)}<span class="pill">+2 보너스</span></div>` : `<div class="spot-hero"><span class="spot-mark">${ic('hourglass-low')}</span><p class="big">완성한 사람 없음</p></div>`}
        <div class="spot-pcs">${c.order.map(p => { const g = res.got[p] || 0; return `<div class="spot-pc pop${p === res.first ? ' ok' : ''}"><span class="tag">${g}/${ND}</span>${who(c, p, 26)}<div class="spot-bar"><b style="width:${(g / ND * 100).toFixed(1)}%"></b></div></div>`; }).join('')}</div></div>`;
    }
    return out;
  },
  onRender(c) {
    const st = c.st;
    if (st && st.ph === 'res' && st.res && st.res.first === c.me && c.ui.boom !== st.r) { c.ui.boom = st.r; boom(); }
  },
  endView(c) {
    const st = c.st; if (!st || !st.hist.length) return '';
    return `<h3 style="margin:22px 0 8px;font-size:20px">${ic('clock-counter-clockwise')} 라운드 기록</h3><div class="spot-hist">${st.hist.map(x => `<div class="spot-hr"><span class="n">${x.r}</span>${x.th != null ? `<span class="pill">${THEMES[x.th % THEMES.length].nm}</span>` : ''}${x.first ? `<span class="spot-crown">${ic('crown', true)}</span>${who(c, x.first, 24)}` : '<span class="mut sm">완성 없음</span>'}<span class="spot-ppl" style="margin:0">${c.order.map(p => `<span class="spot-pp">${av(p, 20)}${x.got[p] || 0}/${st.cf.nd}</span>`).join('')}</span></div>`).join('')}</div>`;
  },
  acts: {
    'spot-click': (el, c, ev) => {
      const st = c.st; if (!c.inGame || st.ph !== 'q' || !ev) return;
      const u = myState(c); if (u.f.length >= st.cf.nd || u.m >= st.cf.miss) return;
      const b = el.getBoundingClientRect(); if (!b.width) return;
      const x = (ev.clientX - b.left) / b.width * W, y = (ev.clientY - b.top) / b.height * HH;
      let hit = -1, best = 1e9;
      st.D.forEach((d, i) => { const dd = Math.hypot(d.x - x, d.y - y); if (dd <= d.hr && dd < best) { best = dd; hit = i; } });
      if (hit >= 0 && u.f.includes(hit)) return;
      if (hit >= 0) { u.f.push(hit); u.miss = null; } else { u.m++; u.miss = { x: Math.round(x), y: Math.round(y) }; }
      h.act({ r: st.r, f: u.f.slice(), m: u.m, t: Date.now() - u.t0 });
      h.render();
    }
  }
});
BIS._spot = { scene, pickDiffs, picBody, pics, newRound, cleanF, THEMES, CFG, W, HH };
})();
