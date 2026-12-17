/* BI's PLAN — 공통 코어: 저장소, 로비, 방, 채팅, 진행자 엔진 */
(function(){
'use strict';
const BIS = window.BIS = { games:{}, list:[] };
BIS.reg = (k, g) => {
  g.key = k; g.max = g.max || 12; g.min = g.min || 1; g.unit = g.unit || '점';
  BIS.games[k] = g; if (!BIS.list.includes(k)) BIS.list.push(k);
};

/* ---------- helpers (BIS.h) ---------- */
const h = BIS.h = {};
h.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
h.rnd = n => Math.floor(Math.random() * n);
h.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = h.rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
h.pick = a => a[h.rnd(a.length)];
h.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
h.clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
h.norm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
h.until = (ts, cls) => `<b class="cd ${cls || ''}" data-until="${+ts || 0}">${Math.max(0, Math.ceil(((+ts || 0) - Date.now()) / 1000))}</b>`;
h.colors = ['#e63946','#f77f00','#ffd400','#2a9d8f','#1d4ed8','#7c3aed','#ec4899','#3a3a40'];
h.colorNames = ['빨강','주황','노랑','청록','파랑','보라','분홍','검정'];
h.shapeNames = ['원','네모','세모','마름모','별','육각형'];
h.shape = (s, fill, extra) => {
  const a = `fill="${fill}" ${extra || ''}`;
  switch (s) {
    case 0: return `<circle cx="20" cy="20" r="14" ${a}/>`;
    case 1: return `<rect x="7" y="7" width="26" height="26" rx="3" ${a}/>`;
    case 2: return `<polygon points="20,5 35,33 5,33" ${a}/>`;
    case 3: return `<polygon points="20,4 36,20 20,36 4,20" ${a}/>`;
    case 4: return `<polygon points="20,4 24.7,14.5 36,15.5 27.4,23 30,34 20,28 10,34 12.6,23 4,15.5 15.3,14.5" ${a}/>`;
    default: return `<polygon points="20,4 34,12 34,28 20,36 6,28 6,12" ${a}/>`;
  }
};
/* 48개 기호: id%6 = 모양, floor(id/6) = 색 */
h.sym = (id, sz) => `<svg viewBox="0 0 40 40" width="${sz || 44}" height="${sz || 44}" aria-hidden="true">${h.shape(id % 6, h.colors[Math.floor(id / 6) % 8])}</svg>`;
/* 카드: 모서리 표시(좌상·우하 회전), 가운데 큰 표시, 안쪽 테두리, 뒷면 패턴 */
h.card = o => {
  o = o || {};
  const w = o.w || 72, c = o.color || '#000000';
  const cls = 'pcard' + (o.back ? ' back' : '') + (o.sel ? ' sel' : '') + (o.dim ? ' dim' : '') + (o.cls ? ' ' + o.cls : '');
  if (o.back) return `<span class="${cls}" style="--w:${w}px"><span class="pc-in"><span class="pc-mono">BI</span></span></span>`;
  const v = o.v == null ? '' : h.esc(o.v);
  const small = (o.pip || o.sym) ? `<svg viewBox="0 0 40 40" aria-hidden="true">${o.pip || o.sym}</svg>` : '';
  const mid = o.sym ? `<svg viewBox="0 0 40 40" aria-hidden="true">${o.sym}</svg>` : `<b>${v}</b>`;
  return `<span class="${cls}" style="--w:${w}px;--c:${c}" ${o.label ? `aria-label="${h.esc(o.label)} ${v}"` : ''}><span class="pc-in">
    <span class="pc-k tl"><b>${v}</b>${small}</span>
    <span class="pc-mid">${mid}${o.label ? `<small>${h.esc(o.label)}</small>` : ''}</span>
    <span class="pc-k br"><b>${v}</b>${small}</span></span></span>`;
};
/* 아바타: 이름 첫 글자 + 사람마다 고정된 색과 무늬 */
const AVC = ['#e63946','#f77f00','#2a9d8f','#1d4ed8','#7c3aed','#ec4899','#0f766e','#b45309','#4338ca','#be123c','#0e7490','#65a30d'];
const hash = s => { let x = 7; for (const ch of String(s || '')) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
h.AVS = () => window.BIS_AVATARS || {};
const avOf = pid => {
  if (typeof S === 'undefined') return '';
  if (pid === S.pid && S.av) return S.av;
  const p = (S.players || []).find(x => x.id === pid);
  return (p && p.av) || (S.room && S.room.avs && S.room.avs[pid]) || S.avCache[pid] || '';
};
h.avPic = (id, size, cls = '') => { const a = h.AVS()[id]; return a ? `<span class="av pic ${cls}" style="--s:${size || 32}px" aria-hidden="true"><svg viewBox="0 0 64 64">${a.svg}</svg></span>` : ''; };
h.avatar = (pid, size, name) => {
  const R1 = typeof S !== 'undefined' && S.room, tm1 = R1 && R1.mode === 'team' && R1.teams && R1.teams[pid];
  const pic = h.avPic(avOf(pid), size, tm1 ? 'tm tm-' + tm1 : '');
  if (pic) return pic;
  const nm = String(name || (typeof nameOf === 'function' ? nameOf(pid) : '') || '?').trim();
  const x = hash(pid), col = AVC[x % AVC.length], sh = (x >> 4) % 6;
  const ini = Array.from(nm)[0] || '?';
  const R0 = typeof S !== 'undefined' && S.room, tm = R0 && R0.mode === 'team' && R0.teams && R0.teams[pid];
  return `<span class="av${tm ? ' tm tm-' + tm : ''}" style="--s:${size || 32}px" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="${col}"/><g opacity=".25" transform="translate(17 17) scale(.75)">${h.shape(sh, '#fff')}</g><circle cx="20" cy="20" r="19.2" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"/></svg><b>${h.esc(ini)}</b></span>`;
};
/* 색종이 */
h.confetti = () => {
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
  const d = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  cv.width = W * d; cv.height = H * d; const g = cv.getContext('2d'); g.scale(d, d);
  const cols = ['#e63946','#ffd400','#2a9d8f','#1d4ed8','#7c3aed','#ec4899','#000000','#f77f00'];
  const ps = Array.from({ length: 150 }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .25, vx: (Math.random() - .5) * 13, vy: -Math.random() * 12 - 4,
    w: 6 + Math.random() * 6, hh: 8 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[h.rnd(cols.length)] }));
  const t0 = performance.now();
  (function f(t) {
    const k = t - t0; g.clearRect(0, 0, W, H);
    for (const p of ps) { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - k / 2600); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.hh / 2, p.w, p.hh * Math.abs(Math.cos(p.r * 2))); g.restore(); }
    if (k < 2600) requestAnimationFrame(f); else cv.remove();
  })(t0);
};
h.DIFFS = [['lo', '하', 'ph-feather'], ['mid', '중', 'ph-lightning'], ['hi', '상', 'ph-fire']];
h.lv = R => { const i = h.DIFFS.findIndex(d => d[0] === (R && R.diff)); return i < 0 ? 1 : i; };
h.byDiff = (R, arr) => arr[h.lv(R)];
h.diffChip = (R, cls = '') => { const d = h.DIFFS[h.lv(R)]; return `<span class="chip dchip d-${d[0]} ${cls}"><i class="ph-fill ${d[2]}"></i> 난이도 ${d[1]}</span>`; };
h.TEAMS = { A: ['블루팀', '#276ef1', 'ph-shield-chevron'], B: ['오렌지팀', '#ff6b00', 'ph-shield-star'] };
h.teamOk = G => !!G && !G.coop && G.teamOk !== false;
h.isTeam = R => !!R && R.mode === 'team' && h.teamOk(BIS.games[R.game]);
h.teamChip = (t, cls = '') => t && h.TEAMS[t] ? `<span class="tchip t-${t} ${cls}"><i class="ph-fill ${h.TEAMS[t][2]}"></i> ${h.TEAMS[t][0]}</span>` : '';
h.modeChip = (R, cls = '') => h.isTeam(R) ? `<span class="chip mchip ${cls}"><i class="ph-fill ph-users-three"></i> 팀전</span>` : '';
h.rdots = (cur, total) => `<span class="rdots" aria-label="${total}라운드 중 ${cur}라운드">${Array.from({ length: total }, (_, i) => `<i class="${i + 1 < cur ? 'd' : i + 1 === cur ? 'c' : ''}"></i>`).join('')}</span>`;
/* 원형 진행 링 타이머 */
h.timer = (ts, total) => {
  const left = Math.max(0, (+ts || 0) - Date.now()), T = +total || 1, C = 113.1;
  return `<span class="tmr" data-ring="${+ts || 0}" data-total="${T}"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" class="tb"/><circle cx="22" cy="22" r="18" class="tf" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - Math.min(1, left / T))).toFixed(1)}"/></svg><b>${Math.ceil(left / 1000)}</b></span>`;
};
h.symName = id => `${h.colorNames[Math.floor(id / 6) % 8]} ${h.shapeNames[id % 6]}`;

const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- 로컬 대체 저장소 (공유 저장소가 없을 때: 같은 브라우저의 탭끼리) ---------- */
/* mem=true: 이 탭 안에서만 쓰는 임시 저장소 (튜토리얼용, 다른 탭·서버와 공유 안 함) */
function mockDB(mem) {
  const KEY = 'bisplan-mockdb', M = {};
  const read = () => mem ? M : LS.get(KEY, {});
  const subs = new Set();
  let bc = null;
  if (!mem) {
    try { bc = new BroadcastChannel(KEY); bc.onmessage = () => fire(); } catch (e) {}
    window.addEventListener('storage', e => { if (e.key === KEY) fire(); });
  }
  function fire() { for (const f of subs) { try { f(); } catch (e) { console.error(e); } } }
  function write(fn) { const d = read(); fn(d); if (!mem) { LS.set(KEY, d); if (bc) bc.postMessage(1); } setTimeout(fire, 0); }
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (a, b) => { for (const k in b) { const v = b[k]; if (isObj(v) && isObj(a[k])) merge(a[k], v); else a[k] = h.clone(v); } return a; };
  const meta = { fromCache: false, hasPendingWrites: false };
  const snap = (path, d) => { const v = d[path]; return { id: path.split('/').pop(), exists: !!v, data: () => v ? h.clone(v) : undefined, metadata: meta }; };
  const rid = () => Math.random().toString(36).slice(2, 12);
  function docRef(path) {
    return {
      id: path.split('/').pop(), path,
      get: async () => snap(path, read()),
      set: async v => write(d => { d[path] = h.clone(v); }),
      update: async v => { const d = read(); if (!d[path]) throw { code: 'invalid_argument' }; write(x => { merge(x[path], v); }); },
      delete: async () => write(d => { delete d[path]; }),
      onSnapshot(next) { let last; const f = () => { const d = read(); const s = JSON.stringify(d[path] ?? null); if (s !== last) { last = s; next(snap(path, d)); } }; subs.add(f); setTimeout(f, 0); return () => subs.delete(f); },
      collection: p => collRef(path + '/' + p)
    };
  }
  function query(path, o) {
    const q = {
      where: (f, op, v) => query(path, Object.assign({}, o, { w: (o.w || []).concat([[f, op, v]]) })),
      orderBy: (f, dir) => query(path, Object.assign({}, o, { o: [f, dir || 'asc'] })),
      limit: n => query(path, Object.assign({}, o, { l: n })),
      _run() {
        const d = read(), pre = path + '/';
        let docs = Object.keys(d).filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/')).map(k => snap(k, d));
        for (const [f, op, v] of o.w || []) docs = docs.filter(s => { const x = s.data()[f]; return op === '==' ? x === v : op === '!=' ? x !== v : op === '>' ? x > v : op === '>=' ? x >= v : op === '<' ? x < v : x <= v; });
        if (o.o) { const [f, dir] = o.o; docs.sort((a, b) => { const x = a.data()[f], y = b.data()[f]; return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'desc' ? -1 : 1); }); }
        else docs.sort((a, b) => a.id < b.id ? -1 : 1);
        if (o.l) docs = docs.slice(0, o.l);
        return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: meta };
      },
      get: async () => q._run(),
      onSnapshot(next) { let last; const f = () => { const r = q._run(); const s = JSON.stringify(r.docs.map(x => [x.id, x.data()])); if (s !== last) { last = s; next(r); } }; subs.add(f); setTimeout(f, 0); return () => subs.delete(f); }
    };
    return q;
  }
  function collRef(path) {
    const q = query(path, {});
    return Object.assign(q, { path, doc: id => docRef(path + '/' + (id || rid())), add: async v => { const r = docRef(path + '/' + rid()); await r.set(v); return r; } });
  }
  return { doc: docRef, collection: collRef };
}

/* ---------- 상태 ---------- */
const S = BIS.S = {
  db: null, mock: false, pid: '', name: '', view: '', code: null, room: null, roomSeen: false,
  players: [], rooms: [], chat: [], chatPath: '', ui: {}, uiGid: null,
  local: null, wq: Promise.resolve(), pq: Promise.resolve(), busy: false, lastN: 0, hostTimer: 0, joinAt: 0,
  un: {}, av: '', avCache: {}, avTab: 'animal', chatOpen: LS.get('bis.chatOpen', false), chatSeen: 0, board: null, boardGame: ''
};
const $ = s => document.querySelector(s);
const nameOf = pid => {
  const p = S.players.find(x => x.id === pid);
  return (p && p.name) || (S.room && S.room.names && S.room.names[pid]) || '누군가';
};
h.nm = nameOf;

let toastT = 0;
const toast = h.toast = msg => {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
};

/* ---------- 컨텍스트 ---------- */
function ctxFor(R) {
  const acts = {}, present = new Set(), out = new Set(R.out || []);
  for (const p of S.players) {
    if (!out.has(p.id)) present.add(p.id);
    if (p.a && R.gid && p.a.gid === R.gid) acts[p.id] = p.a;
  }
  if (S.uiGid !== R.gid) { S.uiGid = R.gid; S.ui = {}; }
  const order = R.order || [];
  return { R, G: BIS.games[R.game], st: R.st, me: S.pid, acts, present, order, isHost: R.hostId === S.pid,
    inGame: order.includes(S.pid), nm: nameOf, ui: S.ui, now: Date.now() };
}
const ctx = BIS.ctx = () => S.room ? ctxFor(S.room) : null;

/* ---------- 플레이어 행동 / 진행자 엔진 ---------- */
h.act = data => {
  const R = S.room; if (!R || !S.code) return;
  const n = Math.max(Date.now(), S.lastN + 1); S.lastN = n;
  const a = Object.assign({}, data, { gid: R.gid, at: Date.now(), n });
  const ref = S.db.doc(`rooms/${S.code}/players/${S.pid}`);
  const body = { name: S.name, av: S.av || '', at: S.joinAt || Date.now(), a };
  S.pq = S.pq.then(() => ref.set(body)).catch(() => toast('전송하지 못했어요. 잠시 후 다시 눌러 주세요.'));
};
function hostBase() { const R = S.room, L = S.local; return (L && R && L.code === R.code && (L.v || 0) > (R.v || 0)) ? L : R; }
function commitRoom(r) {
  S.local = r; S.busy = true;
  S.wq = S.wq.then(() => S.db.doc('rooms/' + r.code).set(r))
    .catch(e => toast('저장하지 못했어요 (' + ((e && e.code) || '오류') + ')'))
    .then(() => { S.busy = false; setTimeout(hostRun, 20); });
  renderRoom();
}
/* 대기실 참가자 순서. 진행자가 옵저버면 진행자는 빠진다 */
function waitIds(R) { R = R || S.room; return S.players.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).map(p => p.id).filter(id => !(R && R.obs && id === R.hostId)); }
const isMon = c => !!(c && c.isHost && c.R.obs && !c.inGame && c.R.phase === 'play');
function fillTeams(teams, ids) {
  const t = Object.assign({}, teams || {});
  Object.keys(t).forEach(p => { if (!ids.includes(p)) delete t[p]; });
  ids.forEach(p => {
    if (t[p]) return;
    const a = ids.filter(x => t[x] === 'A').length, b = ids.filter(x => t[x] === 'B').length;
    t[p] = a <= b ? 'A' : 'B';
  });
  return t;
}
function teamScores(R) {
  const G = BIS.games[R.game], sc = R.score || {}, out = {};
  ['A', 'B'].forEach(k => {
    const m = (R.order || []).filter(p => (R.teams || {})[p] === k);
    const sum = m.reduce((a, p) => a + (sc[p] || 0), 0);
    out[k] = { m, sum, avg: m.length ? sum / m.length : 0 };
  });
  const d = out.A.avg - out.B.avg;
  out.win = Math.abs(d) < 1e-9 ? '' : ((d > 0) !== !!G.lowWins ? 'A' : 'B');
  return out;
}
function boardKey(R) { return R.game + (h.isTeam(R) ? '-team' : ''); }
function boardSub(game) {
  if (S.boardGame === game) return;
  unsub('board'); S.boardGame = game; S.board = null;
  if (!game) return;
  S.un.board = S.db.doc('boards/' + game).onSnapshot(d => { S.board = d && d.exists ? d.data() : { p: {} }; renderRoom(); }, () => {});
}
function placesOf(R) {
  const rk = rankOf(R), sc = R.score || {}, pl = {};
  let place = 0, prev = null;
  rk.forEach((p, i) => { const v = sc[p] || 0; if (v !== prev) { place = i + 1; prev = v; } pl[p] = place; });
  return pl;
}
async function recordBoard(r) {
  const G = BIS.games[r.game]; if (!G || !r.order || !r.order.length) return;
  const ref = S.db.doc('boards/' + boardKey(r)); const TS = h.isTeam(r) ? teamScores(r) : null;
  try {
    const d = await ref.get();
    const b = d && d.exists ? d.data() : {};
    b.p = b.p || {}; b.game = r.game;
    if ((b.gids || []).includes(r.gid)) return;
    b.gids = (b.gids || []).concat(r.gid).slice(-40);
    const pl = placesOf(r), sc = r.score || {};
    const ok = G.coop ? !!(G.coopResult ? G.coopResult(r) : { ok: true }).ok : null;
    r.order.forEach(p => {
      const e = b.p[p] || { plays: 0, wins: 0, pts: 0, pl: 0 };
      e.name = (r.names || {})[p] || e.name || '누군가'; if ((r.avs || {})[p]) e.av = r.avs[p];
      e.plays++; e.pts += sc[p] || 0; e.pl += pl[p] || r.order.length; e.at = Date.now();
      if (G.coop ? ok : TS ? TS.win && r.teams[p] === TS.win : pl[p] === 1) e.wins++;
      b.p[p] = e;
    });
    b.at = Date.now();
    await ref.set(b);
  } catch (e) { console.warn('board', e); }
}
function boardRows() {
  const p = (S.board && S.board.p) || {};
  Object.entries(p).forEach(([id, e]) => { if (e.av && !S.avCache[id]) S.avCache[id] = e.av; });
  return Object.entries(p).map(([id, e]) => ({ id, ...e, avg: e.plays ? e.pl / e.plays : 99 }))
    .sort((a, b) => (b.wins - a.wins) || (a.avg - b.avg) || (b.pts - a.pts) || (b.plays - a.plays));
}
function boardHTML(G, lim = 10) {
  if (!S.board) return `<div class="board"><h2 class="endh"><i class="ph-fill ph-ranking"></i> ${h.esc(G.name)} 누적 랭킹</h2><p class="mut sm">불러오는 중…</p></div>`;
  const rows = boardRows();
  if (!rows.length) return `<div class="board"><h2 class="endh"><i class="ph-fill ph-ranking"></i> ${h.esc(G.name)} 누적 랭킹</h2><p class="mut sm"><i class="ph ph-flag"></i> 아직 기록이 없어요. 첫 판을 끝내면 랭킹이 생겨요.</p></div>`;
  const mi = rows.findIndex(x => x.id === S.pid);
  const show = rows.slice(0, lim); if (mi >= lim) show.push(rows[mi]);
  return `<div class="board"><h2 class="endh"><i class="ph-fill ph-ranking"></i> ${h.esc(G.name)} ${S.boardGame.endsWith('-team') ? '팀전 ' : ''}누적 랭킹 <small>${rows.length}명 · ${G.coop ? '팀 성공 횟수' : S.boardGame.endsWith('-team') ? '팀전 승리 횟수' : '우승 횟수'} 순</small></h2>
    <div class="btable"><div class="bth"><span>#</span><span>참가자</span><span>${G.coop ? '성공' : S.boardGame.endsWith('-team') ? '팀 승리' : '우승'}</span><span>판수</span><span>${G.coop ? '평균 기여 순위' : '평균 순위'}</span><span>누적 ${h.esc(G.unit)}</span></div>
    ${show.map(x => { const i = rows.indexOf(x); return `<div class="btr${x.id === S.pid ? ' me' : ''}${i < 3 ? ' t' + (i + 1) : ''}"><span class="bpl">${i < 3 ? `<i class="ph-fill ph-medal"></i>` : ''}${i + 1}</span><span class="bnm">${h.avatar(x.id, 26, x.name)}<b>${h.esc(x.name)}</b>${x.id === S.pid ? '<em>나</em>' : ''}</span><span><b>${x.wins}</b></span><span>${x.plays}</span><span>${x.avg.toFixed(1)}위</span><span>${x.pts}</span></div>`; }).join('')}</div></div>`;
}
function hostRun() {
  clearTimeout(S.hostTimer);
  const R = hostBase();
  if (!R || R.hostId !== S.pid || R.phase !== 'play' || S.busy) return;
  const G = BIS.games[R.game]; if (!G) return;
  const r = h.clone(R), c = ctxFor(r);
  let ch = false;
  try { ch = !!G.resolve(r, c.acts, c.present, Date.now()); } catch (e) { console.error(e); }
  if (ch) { r.v = (R.v || 0) + 1; if (r.phase === 'end' && r.gid && r.boardGid !== r.gid) { r.boardGid = r.gid; if (!S.tut) recordBoard(h.clone(r)); } commitRoom(r); }
  const cur = ch ? r : R;
  let t = null; try { t = G.timer ? G.timer(cur.st, cur) : null; } catch (e) {}
  if (t && !ch) S.hostTimer = setTimeout(hostRun, Math.max(30, t - Date.now() + 40));
}
h.hostMut = fn => {
  const R = hostBase(); if (!R || R.hostId !== S.pid) return;
  if (S.busy) { setTimeout(() => h.hostMut(fn), 120); return; }
  const r = h.clone(R); if (fn(r) === false) return;
  r.v = (R.v || 0) + 1; commitRoom(r);
};
h.render = () => renderRoom();

/* ---------- 게임 시작 / 종료 ---------- */
function startGame() {
  h.hostMut(r => {
    const G = BIS.games[r.game];
    const ps = S.players.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).filter(p => !(r.obs && p.id === r.hostId)).slice(0, G.max);
    if (ps.length < G.min) { toast(`${G.name}은(는) ${G.min}명 이상 있어야 시작할 수 있어요.`); return false; }
    r.order = ps.map(p => p.id);
    r.names = Object.fromEntries(S.players.map(p => [p.id, p.name || '누군가']));
    r.avs = Object.fromEntries(S.players.filter(p => p.av).map(p => [p.id, p.av]));
    r.score = Object.fromEntries(r.order.map(p => [p, 0]));
    r.out = []; r.gid = Math.random().toString(36).slice(2, 10);
    if (!r.diff) r.diff = 'mid';
    if (r.mode === 'team' && h.teamOk(G)) {
      if (r.order.length < 2) { toast('팀전은 2명 이상 있어야 시작할 수 있어요.'); return false; }
      r.teams = fillTeams(r.teams, r.order);
      const ka = r.order.filter(p => r.teams[p] === 'A').length;
      if (!ka || ka === r.order.length) { toast('두 팀에 각각 1명 이상 있어야 해요.'); return false; }
    } else r.mode = 'solo';
    r.st = G.init(r.order, Date.now(), r);
    r.phase = 'play'; r.endAt = 0;
  });
}
function rankOf(R) {
  const G = BIS.games[R.game], sc = R.score || {};
  return (R.order || []).slice().sort((a, b) => {
    const d = (sc[b] || 0) - (sc[a] || 0);
    if (d) return G.lowWins ? -d : d;
    return G.tiebreak ? (G.tiebreak(R, b) - G.tiebreak(R, a)) : 0;
  });
}

/* ---------- 구독 ---------- */
function unsub(k) { if (S.un[k]) { try { S.un[k](); } catch (e) {} delete S.un[k]; } }
function subChat(path) {
  if (S.chatPath === path) return;
  unsub('chat'); S.chatPath = path; S.chat = []; renderChat();
  S.un.chat = S.db.collection(path).orderBy('at', 'desc').limit(60).onSnapshot(s => {
    S.chat = s.docs.map(d => d.data()).reverse(); S.chat.forEach(m => { if (m.av && m.by) S.avCache[m.by] = m.av; }); renderChat();
  }, () => {});
}
/* 팀 채팅: 팀전 게임 중, 게임 중 채팅이 켜진 게임에서만. 내 팀 채팅은 rooms/CODE/tchatA|B 에 따로 저장 */
function teamChatOn(R) {
  const G = R && BIS.games[R.game];
  return !!(G && !G.noChat && h.isTeam(R) && R.phase === 'play' && (R.order || []).includes(S.pid) && (R.teams || {})[S.pid]);
}
function roomChatPath(R) {
  if (teamChatOn(R)) { if (!S.chatTab) S.chatTab = 'all'; if (S.chatTab === 'team') return `rooms/${R.code}/tchat${R.teams[S.pid]}`; }
  else S.chatTab = '';
  return `rooms/${R.code}/chat`;
}
function chatBlocked() {
  if (S.view !== 'room' || !S.room) return '';
  const G = BIS.games[S.room.game];
  if (S.room.phase === 'play' && G && G.noChat) return G.noChat === true ? '이 게임은 채팅으로 답이나 정보를 주고받을 수 있어서, 게임 중에는 채팅이 꺼져요.' : G.noChat;
  return '';
}
async function sendChat(text) {
  text = String(text || '').trim().slice(0, 300); if (!text || !S.chatPath) return;
  const b = chatBlocked(); if (b) { toast(b); return; }
  try {
    await S.db.collection(S.chatPath).add({ by: S.pid, name: S.name || '누군가', av: S.av || '', text, at: Date.now() });
  } catch (e) { toast('메시지를 보내지 못했어요.'); }
}
/* 방·채팅은 자동으로 지우지 않는다. 정리는 관리자 페이지에서 한다. */
const roomExpired = r => !r;
async function deleteRoom(code) {
  try {
    for (const sub of ['players', 'chat', 'tchatA', 'tchatB']) {
      const q = await S.db.collection(`rooms/${code}/${sub}`).limit(200).get();
      for (const d of q.docs) await S.db.collection(`rooms/${code}/${sub}`).doc(d.id).delete().catch(() => {});
    }
    await S.db.doc('rooms/' + code).delete();
  } catch (e) {}
}
/* ---------- 관리자: 열린 방·채팅·랭킹 한 번에 지우기 ----------
   웹 사이트(Supabase)에서만 열린다. Supabase Auth로 로그인한 계정이 bis_admins 표에 있어야 하고,
   지우기는 DB 함수 bis_admin_wipe가 관리자인지 다시 확인한 뒤에 실행한다. */
const ADM_FLAG = 'bisplan-admin';
function admClient() {
  if (S.admSb) return S.admSb;
  if (!S.web || !S.sbBase || !window.supabase) return null;
  S.admSb = window.supabase.createClient(S.sbBase, S.sbKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'bis-admin' } });
  return S.admSb;
}
async function goAdmin() {
  if (S.view === 'room') { unsub('room'); unsub('players'); unsub('board'); clearTimeout(S.hostTimer); S.code = null; S.room = null; S.players = []; }
  S.view = 'admin'; S.adm = S.adm || { rooms: null, chat: null, busy: '', auth: '' };
  if (location.hash !== '#admin') location.hash = 'admin';
  shell(); adminAuth();
}
async function adminAuth() {
  const A = S.adm, sb = admClient();
  if (!sb) { A.auth = 'na'; return renderAdmin(); }
  A.auth = 'checking'; renderAdmin();
  try {
    const { data } = await sb.auth.getSession();
    if (!data || !data.session) { A.auth = 'out'; LS.set(ADM_FLAG, false); return renderAdmin(); }
    A.email = (data.session.user && data.session.user.email) || '';
    const r = await sb.rpc('bis_is_admin');
    if (r.error) throw r.error;
    A.auth = r.data === true ? 'ok' : 'denied';
  } catch (e) { console.error(e); A.auth = 'err'; }
  LS.set(ADM_FLAG, A.auth === 'ok');
  renderAdmin();
  if (A.auth === 'ok') adminLoad();
}
async function adminLogin(el) {
  const sb = admClient(), A = S.adm; if (!sb || A.busy) return;
  const email = (el.querySelector('#adm-email').value || '').trim(), pw = el.querySelector('#adm-pw').value || '';
  if (!email || !pw) return toast('이메일과 비밀번호를 넣어 주세요.');
  A.busy = 'login'; renderAdmin();
  const { error } = await sb.auth.signInWithPassword({ email, password: pw }).catch(e => ({ error: e }));
  const p = $('#adm-pw'); if (p) p.value = '';
  A.busy = '';
  if (error) { A.auth = 'out'; renderAdmin(); return toast('로그인하지 못했어요. 이메일과 비밀번호를 확인해 주세요.'); }
  adminAuth();
}
async function adminLogout() {
  const sb = admClient(); if (sb) await sb.auth.signOut().catch(() => {});
  LS.set(ADM_FLAG, false);
  Object.assign(S.adm, { auth: 'out', rooms: null, chat: null, boards: null, email: '', arm: '' });
  renderAdmin(); toast('로그아웃했어요.');
}
async function adminLoad() {
  if (S.adm.auth !== 'ok') return;
  try {
    const rs = await S.db.collection('rooms').limit(300).get(), cs = await S.db.collection('lobby/main/chat').limit(1000).get(), bs = await S.db.collection('boards').limit(500).get();
    S.adm.rooms = rs.docs.map(d => Object.assign({ id: d.id }, d.data())); S.adm.chat = cs.docs.length;
    S.adm.boards = bs.docs.map(d => ({ id: d.id, n: Object.keys((d.data() || {}).p || {}).length })).filter(b => b.n);
  } catch (e) { toast('목록을 불러오지 못했어요.'); }
  renderAdmin();
}
function renderAdmin() {
  const el = $('#adm'); if (!el || S.view !== 'admin') return;
  const A = S.adm, busy = A.busy;
  if (A.auth !== 'ok') {
    let body;
    if (A.auth === 'na') body = `<p class="mut"><i class="ph ph-lock-key"></i> 관리자 기능은 공유 저장소에 연결된 웹 사이트에서만 쓸 수 있어요.</p>`;
    else if (A.auth === 'checking' || !A.auth) body = `<p class="mut">확인하는 중…</p>`;
    else if (A.auth === 'denied') body = `<p class="mut"><i class="ph ph-prohibit"></i> 이 계정(${h.esc(A.email || '')})은 관리자가 아니에요.</p><button type="button" class="btn ghost" data-act="adminlogout"><i class="ph ph-sign-out"></i> 로그아웃</button>`;
    else body = `${A.auth === 'err' ? '<p class="mut"><i class="ph ph-warning-circle"></i> 관리자 확인에 실패했어요. Supabase에 admin.sql을 실행했는지 확인해 주세요.</p>' : ''}
      <form class="admlogin" data-form="adminlogin">
        <label>이메일<input id="adm-email" type="email" autocomplete="username" required></label>
        <label>비밀번호<input id="adm-pw" type="password" autocomplete="current-password" data-keep="no" required></label>
        <button class="btn pri" ${busy ? 'disabled' : ''}><i class="ph-bold ph-sign-in"></i> ${busy === 'login' ? '로그인 중…' : '관리자 로그인'}</button>
      </form>`;
    setHTML(el, `<section class="sidecard admcard admgate"><h2 class="sec"><i class="ph ph-lock-key"></i> 관리자만 들어올 수 있어요</h2>${body}</section>`);
    return;
  }
  const rooms = A.rooms, ld = rooms == null;
  const live = ld ? [] : rooms.filter(r => r.phase !== 'closed');
  const gn = g => (BIS.games[g] && BIS.games[g].name) || g || '-';
  setHTML(el, `<div class="admwho"><span class="mut"><i class="ph ph-user-circle"></i> ${h.esc(A.email || '')}</span><button type="button" class="btn sm ghost" data-act="adminlogout"><i class="ph ph-sign-out"></i> 로그아웃</button></div>
  <p class="mut admnote"><i class="ph ph-warning-circle"></i> 지운 방·채팅·랭킹은 되돌릴 수 없어요. 방 안에 있던 사람은 로비로 돌아가요.</p>
  <div class="admgrid">
    <section class="sidecard admcard"><h2 class="sec"><i class="ph ph-door-open"></i> 열린 방 <small>${ld ? '…' : live.length + '개'}</small></h2>
      ${ld ? '<p class="mut">불러오는 중…</p>' : live.length ? `<ul class="admlist">${live.map(r => `<li><b class="code">${h.esc(r.code || r.id)}</b><span>${h.esc(gn(r.game))}</span><span class="mut">${h.esc(r.hostName || '')}</span><span class="mut sm">${r.createdAt ? new Date(r.createdAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</span></li>`).join('')}</ul>` : '<p class="mut">열린 방이 없어요.</p>'}
      <button type="button" class="btn admdanger" data-act="adminrooms" ${busy || ld || !rooms.length ? 'disabled' : ''}><i class="ph-bold ph-trash"></i> ${busy === 'rooms' ? '지우는 중…' : A.arm === 'rooms' ? `정말 ${live.length}개를 없앨까요? 한 번 더 누르세요` : '열린 방 모두 없애기'}</button></section>
    <section class="sidecard admcard"><h2 class="sec"><i class="ph ph-chats-circle"></i> 채팅 <small>${A.chat == null ? '…' : '로비 ' + A.chat + '개'}</small></h2>
      <p class="mut">로비 채팅과 모든 방 안의 채팅을 지워요.</p>
      <button type="button" class="btn admdanger" data-act="adminchat" ${busy || ld ? 'disabled' : ''}><i class="ph-bold ph-trash"></i> ${busy === 'chat' ? '지우는 중…' : A.arm === 'chat' ? '정말 지울까요? 한 번 더 누르세요' : '채팅 모두 지우기'}</button></section>
    <section class="sidecard admcard"><h2 class="sec"><i class="ph ph-ranking"></i> 누적 랭킹 <small>${A.boards == null ? '…' : A.boards.length + '개 게임'}</small></h2>
      ${A.boards == null ? '<p class="mut">불러오는 중…</p>' : A.boards.length ? `<ul class="admlist">${A.boards.map(b => { const t = b.id.endsWith('-team'), g = t ? b.id.slice(0, -5) : b.id; return `<li><span>${h.esc(gn(g))}${t ? ' <small class="mut">팀전</small>' : ''}</span><span class="mut">${b.n}명</span></li>`; }).join('')}</ul>` : '<p class="mut">쌓인 랭킹이 없어요.</p>'}
      <p class="mut">모든 게임의 개인전·팀전 누적 랭킹을 처음부터 다시 시작해요.</p>
      <button type="button" class="btn admdanger" data-act="adminboards" ${busy || A.boards == null || !A.boards.length ? 'disabled' : ''}><i class="ph-bold ph-trash"></i> ${busy === 'boards' ? '지우는 중…' : A.arm === 'boards' ? '정말 초기화할까요? 한 번 더 누르세요' : '랭킹 모두 초기화'}</button></section>
  </div>
  <button type="button" class="btn sm ghost" data-act="adminload" ${busy ? 'disabled' : ''}><i class="ph ph-arrows-clockwise"></i> 새로고침</button>`);
}
/* 실수 방지: 첫 번째 누름은 확인 상태로만 바꾸고, 5초 안에 한 번 더 눌러야 실행 */
function adminArm(k) {
  if (S.adm.arm === k) { S.adm.arm = ''; clearTimeout(S.adm.armT); return true; }
  S.adm.arm = k; clearTimeout(S.adm.armT); S.adm.armT = setTimeout(() => { S.adm.arm = ''; renderAdmin(); }, 5000); renderAdmin(); return false;
}
async function adminWipe(what, done) {
  const A = S.adm, sb = admClient();
  if (A.auth !== 'ok' || !sb || A.busy) return;
  if (!adminArm(what)) return;
  A.busy = what; renderAdmin();
  /* supabase-js의 rpc()는 then만 있고 catch가 없다: await + try로 받는다 */
  let r;
  try { r = await sb.rpc('bis_admin_wipe', { what }); } catch (e) { r = { error: e }; }
  A.busy = '';
  if (!r || r.error) { r = r || { error: {} }; console.error(r.error); toast(/not admin|42501/.test(String(r.error.message || r.error.code)) ? '관리자 권한이 없어요.' : '지우지 못했어요. 잠시 뒤 다시 해 주세요.'); renderAdmin(); return; }
  toast(done); adminLoad();
}
const adminRooms = () => adminWipe('rooms', '열린 방을 모두 없앴어요.');
const adminChat = () => adminWipe('chat', '채팅을 모두 지웠어요.');
const adminBoards = () => adminWipe('boards', '랭킹을 모두 초기화했어요.');
async function pruneRooms() {
  if (S.pruneAt && Date.now() - S.pruneAt < 10 * 60e3) return;
  S.pruneAt = Date.now();
  for (const r of (S.rooms || []).filter(roomExpired).slice(0, 5)) if (r.code) await deleteRoom(r.code);
}
async function pruneChat(path) {
  try {
    const s = await S.db.collection(path).where('at', '<', Date.now() - 86400000).limit(20).get();
    for (const d of s.docs) await S.db.collection(path).doc(d.id).delete();
  } catch (e) {}
}

function goLobby() {
  unsub('room'); unsub('players'); unsub('board'); S.boardGame = ''; S.board = null;
  S.view = 'lobby'; S.code = null; S.room = null; S.players = []; S.local = null; S.roomSeen = false;
  clearTimeout(S.hostTimer);
  if (/^#room-/.test(location.hash)) location.hash = 'lobby';
  shell(); subChat('lobby/main/chat');
  if (!S.un.rooms) S.un.rooms = S.db.collection('rooms').orderBy('createdAt', 'desc').limit(30).onSnapshot(s => {
    S.rooms = s.docs.map(d => d.data()); S.rooms.forEach(r => { if (r.hostAv && r.hostId) S.avCache[r.hostId] = r.hostAv; }); renderLobby();
  }, () => {});
  renderLobby();
}
async function enterRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (code.length !== 4) { toast('방 코드 4글자를 입력해 주세요.'); return; }
  if (!needName()) return;
  const s = await S.db.doc('rooms/' + code).get().catch(() => null);
  if (!s || !s.exists || s.data().phase === 'closed') { toast(`${code} 방을 찾을 수 없어요.`); return; }
  unsub('room'); unsub('players');
  S.view = 'room'; S.code = code; S.room = s.data(); S.roomSeen = true; S.players = []; S.local = null;
  if (!S.tut) location.hash = 'room-' + code;
  const me = S.db.doc(`rooms/${code}/players/${S.pid}`);
  const ex = await me.get().catch(() => null);
  S.joinAt = (ex && ex.exists && ex.data().at) || Date.now();
  await me.set({ name: S.name, av: S.av || '', at: S.joinAt, a: (ex && ex.exists && ex.data().a) || null }).catch(() => toast('방에 들어가지 못했어요.'));
  shell(); subChat(`rooms/${code}/chat`);
  S.un.room = S.db.doc('rooms/' + code).onSnapshot(d => {
    if (!d.exists || d.data().phase === 'closed') {
      if (!d.metadata || !d.metadata.fromCache) { toast('방이 닫혔어요.'); goLobby(); }
      return;
    }
    S.room = d.data(); renderRoom(); hostRun();
  }, () => {});
  S.un.players = S.db.collection(`rooms/${code}/players`).onSnapshot(q => {
    S.players = q.docs.map(d => Object.assign({ id: d.id }, d.data())); renderRoom(); hostRun();
  }, () => {});
  renderRoom();
}
async function leaveRoom() {
  const code = S.code;
  if (code) await S.db.doc(`rooms/${code}/players/${S.pid}`).delete().catch(() => {});
  goLobby();
}
async function createRoom(game) {
  if (!needName()) return;
  if (!BIS.games[game]) game = BIS.games[LS.get('bisplan-lastgame', '')] ? LS.get('bisplan-lastgame', '') : BIS.list[0];
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code = Array.from({ length: 4 }, () => A[h.rnd(A.length)]).join('');
    const s = await S.db.doc('rooms/' + code).get().catch(() => null);
    if (!s || !s.exists) break;
  }
  try {
    await S.db.doc('rooms/' + code).set({ code, game, hostId: S.pid, hostName: S.name, hostAv: S.av || '', phase: 'lobby', diff: 'mid', createdAt: Date.now(),
      gid: '', st: null, score: {}, names: {}, order: [], out: [], v: 1 });
  } catch (e) { toast('방을 만들지 못했어요. 이 페이지에 쓰기 권한이 있는지 확인해 주세요.'); return; }
  enterRoom(code);
}
function needName() {
  if (S.name) return true;
  toast('닉네임을 먼저 입력해 주세요.');
  const i = $('#nm'); if (i) i.focus();
  return false;
}

/* ---------- 렌더링 ---------- */
/* 입력 중인 칸(inp)을 DOM에서 떼지 않고 그 주변만 새 화면으로 바꾼다.
   입력칸을 새로 만들면 한글 조합이 끊겨 자음·모음이 따로 입력된다 (다른 사람의 행동으로 화면이 바뀔 때).
   새 화면에 같은 자리의 입력칸이 없으면 아무것도 바꾸지 않고 false. */
function patchAround(el, inp, html) {
  if (!/^(INPUT|TEXTAREA)$/.test(inp.tagName) || inp.dataset.keep === 'no') return false;
  const t = document.createElement('template'); t.innerHTML = html;
  const path = (n, root) => { const r = []; for (; n && n !== root; n = n.parentNode) r.unshift(n); return r; };
  const neu = t.content.getElementById(inp.id);
  if (!neu || neu.type !== inp.type) return false;
  const A = path(inp, el), B = path(neu, t.content);
  if (A.length !== B.length || A.some((n, i) => n.tagName !== B[i].tagName || n.id !== B[i].id)) return false;
  A.forEach((o, i) => {
    const n = B[i], par = o.parentNode;
    while (o.previousSibling) o.previousSibling.remove();
    while (o.nextSibling) o.nextSibling.remove();
    while (n.previousSibling) par.insertBefore(n.parentNode.firstChild, o);
    while (n.nextSibling) par.appendChild(n.nextSibling);
    for (const k of o.getAttributeNames()) if (!n.hasAttribute(k)) o.removeAttribute(k);
    for (const k of n.getAttributeNames()) if (!(o === inp && k === 'value') && o.getAttribute(k) !== n.getAttribute(k)) o.setAttribute(k, n.getAttribute(k));
  });
  return true;
}
function setHTML(el, html) {
  if (!el || el._h === html) return false;
  const ae = document.activeElement; let fid = ae && el.contains(ae) ? ae.id : '';
  const ss = fid && ae.selectionStart != null ? ae.selectionStart : null;
  const vals = {}; el.querySelectorAll('input[id],textarea[id],select[id]').forEach(i => { if (i.type !== 'checkbox') vals[i.id] = i.value; });
  if (fid && patchAround(el, ae, html)) fid = '';   // 입력 중인 칸은 그대로 두었으니 포커스를 되돌릴 필요가 없다
  else el.innerHTML = html;
  el._h = html;
  for (const id in vals) { const x = document.getElementById(id); if (x && x !== ae && x.dataset.keep !== 'no' && x.type !== 'checkbox') x.value = vals[id]; }
  if (fid) { const x = document.getElementById(fid); if (x) { x.focus(); if (ss != null) try { x.setSelectionRange(ss, ss); } catch (e) {} } }
  return true;
}
const GROUPS = [['coop', '다 같이 협력', 'ph-users-three', '팀 전원이 한 편이 되어 함께 깨는 게임'], ['puzzle', '퍼즐 · 스피드', 'ph-puzzle-piece', '누가 먼저 푸나, 눈과 머리로 겨루는 게임'], ['solo', '가벼운 개인전', 'ph-lightning', '규칙은 단순하고 판단은 빠르게']];
const HERO = `<svg class="hero" viewBox="0 0 560 320" role="img" aria-label="카드, 모래시계, 주사위, 칩이 놓인 게임 테이블">
<defs>
<radialGradient id="hT" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#141414"/></radialGradient>
<linearGradient id="hC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9e9e9"/></linearGradient>
<linearGradient id="hW" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c58a4a"/><stop offset="1" stop-color="#7a4b20"/></linearGradient>
<linearGradient id="hG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".35"/><stop offset="1" stop-color="#ffffff" stop-opacity=".8"/></linearGradient>
<linearGradient id="hS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#e0a800"/></linearGradient>
</defs>
<ellipse cx="280" cy="262" rx="270" ry="54" fill="url(#hT)"/><ellipse cx="280" cy="256" rx="250" ry="44" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>
<ellipse cx="280" cy="262" rx="150" ry="18" fill="#000" opacity=".5"/>
<g transform="translate(78 92)"><ellipse cx="38" cy="160" rx="44" ry="9" fill="#000" opacity=".55"/><rect x="0" y="0" width="76" height="14" rx="7" fill="url(#hW)"/><rect x="0" y="142" width="76" height="14" rx="7" fill="url(#hW)"/>
<rect x="6" y="14" width="6" height="128" fill="url(#hW)"/><rect x="64" y="14" width="6" height="128" fill="url(#hW)"/>
<path d="M16 16h44c0 30-16 40-16 62s16 32 16 62H16c0-30 16-40 16-62S16 46 16 16z" fill="url(#hG)" opacity=".55"/>
<path d="M22 30h32c-3 14-12 20-16 26-4-6-13-12-16-26z" fill="url(#hS)"/><path d="M38 78v40" stroke="#ffd400" stroke-width="2" stroke-dasharray="3 5"/><path d="M20 138c4-14 12-20 18-20s14 6 18 20z" fill="url(#hS)"/></g>
<g transform="translate(150 196)"><g><ellipse cx="0" cy="28" rx="30" ry="9" fill="#000" opacity=".5"/>
<rect x="-28" y="12" width="56" height="12" fill="#1d4ed8"/><ellipse cx="0" cy="24" rx="28" ry="8" fill="#1d4ed8"/><ellipse cx="0" cy="12" rx="28" ry="8" fill="#3b6cf0"/>
<rect x="-28" y="0" width="56" height="12" fill="#c8102e"/><ellipse cx="0" cy="12" rx="28" ry="8" fill="#c8102e"/><ellipse cx="0" cy="0" rx="28" ry="8" fill="#ec3a4e"/>
<rect x="-28" y="-12" width="56" height="12" fill="#2a9d8f"/><ellipse cx="0" cy="0" rx="28" ry="8" fill="#2a9d8f"/><ellipse cx="0" cy="-12" rx="28" ry="8" fill="#3cc0af"/>
<ellipse cx="0" cy="-12" rx="18" ry="5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-dasharray="4 4" stroke-width="2"/></g></g>
<g transform="translate(280 250)">
<g transform="rotate(-30) translate(-36 -150)"><rect width="72" height="104" rx="9" fill="url(#hC)"/><rect x="5" y="5" width="62" height="94" rx="6" fill="none" stroke="#e63946" stroke-opacity=".35"/><path d="M36 38c-8-12-24-6-18 8 3 7 18 18 18 18s15-11 18-18c6-14-10-20-18-8z" fill="#e63946"/><text x="9" y="20" font-family="Inter,sans-serif" font-weight="700" font-size="14" fill="#e63946">7</text></g>
<g transform="rotate(-10) translate(-36 -156)"><rect width="72" height="104" rx="9" fill="url(#hC)"/><rect x="5" y="5" width="62" height="94" rx="6" fill="none" stroke="#000" stroke-opacity=".25"/><path d="M36 30c10 12 22 18 22 28 0 8-10 12-18 6l4 14H28l4-14c-8 6-18 2-18-6 0-10 12-16 22-28z" fill="#111"/><text x="9" y="20" font-family="Inter,sans-serif" font-weight="700" font-size="14" fill="#111">A</text></g>
<g transform="rotate(10) translate(-36 -156)"><rect width="72" height="104" rx="9" fill="url(#hC)"/><rect x="5" y="5" width="62" height="94" rx="6" fill="none" stroke="#1d4ed8" stroke-opacity=".3"/><polygon points="36,28 54,52 36,76 18,52" fill="#1d4ed8"/><text x="9" y="20" font-family="Inter,sans-serif" font-weight="700" font-size="14" fill="#1d4ed8">3</text></g>
<g transform="rotate(30) translate(-36 -150)"><rect width="72" height="104" rx="9" fill="#111"/><rect x="5" y="5" width="62" height="94" rx="6" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/><path d="M5 5l62 94M67 5L5 99" stroke="#fff" stroke-opacity=".08" stroke-width="10"/><circle cx="36" cy="52" r="16" fill="#fff"/><text x="36" y="58" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="15" fill="#111">BI</text></g>
</g>
<g transform="translate(418 168)"><ellipse cx="30" cy="80" rx="46" ry="10" fill="#000" opacity=".55"/>
<polygon points="30,0 70,20 30,40 -10,20" fill="#ffffff"/><polygon points="-10,20 30,40 30,86 -10,66" fill="#dcdcdc"/><polygon points="70,20 30,40 30,86 70,66" fill="#bdbdbd"/>
<ellipse cx="30" cy="20" rx="6" ry="3.4" fill="#c8102e"/>
<g fill="#111"><ellipse cx="2" cy="36" rx="3.4" ry="4.4"/><ellipse cx="18" cy="60" rx="3.4" ry="4.4"/><ellipse cx="42" cy="46" rx="3.4" ry="4.4"/><ellipse cx="58" cy="38" rx="3.4" ry="4.4"/><ellipse cx="50" cy="56" rx="3.4" ry="4.4"/><ellipse cx="42" cy="70" rx="3.4" ry="4.4"/><ellipse cx="58" cy="62" rx="3.4" ry="4.4"/></g></g>
<g transform="translate(470 92)" fill="#ffd400"><path d="M0 -14l3.5 10.5L14 0 3.5 3.5 0 14-3.5 3.5-14 0-3.5-3.5z"/></g>
<g transform="translate(60 60)" fill="#fff" opacity=".7"><path d="M0 -9l2.2 6.8L9 0 2.2 2.2 0 9-2.2 2.2-9 0-2.2-2.2z"/></g>
<g transform="translate(360 58)" fill="#fff" opacity=".45"><circle r="3"/></g><g transform="translate(232 40)" fill="#ffd400" opacity=".8"><circle r="2.5"/></g>
</svg>`;
const EMPTY_ROOMS = `<div class="emptyart"><svg viewBox="0 0 160 100" aria-hidden="true"><ellipse cx="80" cy="88" rx="56" ry="7" fill="#000" opacity=".08"/><rect x="52" y="14" width="56" height="74" rx="6" fill="#fff" stroke="#000" stroke-width="3"/><rect x="60" y="22" width="40" height="66" rx="3" fill="#efefef"/><circle cx="92" cy="56" r="3.5" fill="#000"/><path d="M118 30l10-6M120 44h12M118 58l10 6" stroke="#afafaf" stroke-width="3" stroke-linecap="round"/></svg><p>아직 열린 방이 없어요.<br>위의 ‘새 방 만들기’로 첫 방을 열어 보세요.</p><button type="button" class="btn sm pri" data-act="create"><i class="ph-fill ph-plus-circle"></i> 새 방 만들기</button></div>`;

function avPickerHTML() {
  const A = h.AVS(), tabs = [['animal', '동물', 'ph-paw-print'], ['woman', '여자', 'ph-gender-female'], ['man', '남자', 'ph-gender-male']];
  const ids = Object.keys(A).filter(k => A[k].kind === S.avTab);
  return `<header class="avhd"><div><h2><i class="ph-fill ph-smiley"></i> 아바타 고르기</h2><p class="mut sm">방·채팅·랭킹 어디서나 이 얼굴로 보여요.</p></div><button type="button" class="btn sm ghost ic" data-act="avclose" aria-label="닫기"><i class="ph ph-x"></i></button></header>
    <div class="avme">${h.avPic(S.av, 72)}<div><b>${h.esc(S.name || '닉네임을 입력해 주세요')}</b><small>${h.esc((A[S.av] || {}).name || '')}</small></div></div>
    <nav class="avtabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" aria-selected="${S.avTab === t[0]}" class="${S.avTab === t[0] ? 'on' : ''}" data-act="avtab" data-v="${t[0]}"><i class="ph-bold ${t[2]}"></i> ${t[1]}</button>`).join('')}</nav>
    <div class="avgrid">${ids.map(k => `<button type="button" class="avopt${k === S.av ? ' on' : ''}" data-act="avset" data-v="${k}" aria-label="${h.esc(A[k].name)}" title="${h.esc(A[k].name)}">${h.avPic(k, 60)}<small>${h.esc(A[k].name)}</small></button>`).join('')}</div>
    <footer class="avft"><button type="button" class="btn sm" data-act="avrand"><i class="ph ph-shuffle"></i> 아무거나</button><button type="button" class="btn pri" data-act="avclose"><i class="ph-bold ph-check"></i> 완료</button></footer>`;
}
function avRefresh() {
  const b = $('.avbox'); if (b) b.innerHTML = avPickerHTML();
  const n = $('#avnow'); if (n) n.innerHTML = h.avPic(S.av, 48);
  if (S.view === 'lobby') { renderLobby(); renderChat(); }
}
function setAv(id) {
  if (!h.AVS()[id]) return;
  S.av = id; LS.set('bisplan-av', id); avRefresh();
}
function shell() {
  const app = $('#app');
  if (S.view === 'lobby') {
    app.innerHTML = `
<header class="top hero-top"><a class="admbtn" href="#admin"><i class="ph ph-gear-six"></i> 관리자</a><div class="wrap heroin">
  <div class="brand">
    <h1>BI's PLAN</h1>
    <form class="row joinf" data-form="join">
      <div class="fld avfld"><span><i class="ph ph-smiley"></i> 아바타</span><button type="button" class="avpick" data-act="avpick" aria-haspopup="dialog" aria-expanded="false" title="아바타 고르기"><span id="avnow">${h.avPic(S.av, 48)}</span><i class="ph-bold ph-pencil-simple"></i></button></div>
      <label class="fld"><span><i class="ph ph-user"></i> 닉네임</span><input id="nm" maxlength="12" autocomplete="off" placeholder="예: 찮다라" value="${h.esc(S.name)}"></label>
      <label class="fld"><span><i class="ph ph-key"></i> 방 코드</span><input id="jcode" maxlength="4" autocomplete="off" placeholder="ABCD" class="codein"></label>
      <button class="btn yel joinb"><i class="ph-bold ph-sign-in"></i> 입장</button>
    </form>
  </div>
  <div class="heroart">${HERO}</div>
</div></header>
<div class="avpop" id="ginfo" hidden role="dialog" aria-label="게임 소개"></div>
<div class="avpop" id="avpop" hidden role="dialog" aria-label="아바타 고르기"><div class="avbox">${avPickerHTML()}</div></div>
${S.mock ? `<div class="mockbar"><i class="ph ph-plugs"></i> 공유 저장소에 연결되지 않아 <b>이 브라우저의 탭끼리만</b> 함께할 수 있어요. 팀원과 하려면 claude.ai에 공유된 링크로 열어 주세요.</div>` : ''}
<main class="wrap lob">
  <section class="lobmain">
    <h2 class="sec"><i class="ph ph-game-controller"></i> 게임 둘러보기 <small>방에 들어가서 이 중 무엇이든 골라 할 수 있어요</small></h2>
    <nav class="catnav">${GROUPS.map(([k, t, ic]) => `<a href="#cat-${k}"><i class="ph ${ic}"></i> ${t}</a>`).join('')}</nav>
    <div id="lob-games"></div>
  </section>
  <aside class="lobside">
    <div class="sidecard"><h2 class="sec"><i class="ph ph-door-open"></i> 열려 있는 방</h2><div id="lob-rooms"></div></div>
  </aside>
</main>
<div class="fchat${S.chatOpen ? ' open' : ''}" id="fchat">
  <section class="fpanel" aria-label="로비 채팅"><header class="fph"><h2><i class="ph-fill ph-chats-circle"></i> 로비 채팅</h2><span class="mut sm">모두에게 보여요</span><button class="btn sm ghost ic" data-act="togglechat" aria-label="채팅 닫기"><i class="ph ph-x"></i></button></header>${chatBox()}</section>
  <button class="fab" data-act="togglechat" aria-label="로비 채팅 열기"><i class="ph-fill ph-chat-circle-dots"></i><span class="fabt">채팅</span><span class="badge" id="chat-badge" hidden></span></button>
</div>`;
    const gl = $('#lob-games');
    gl.innerHTML = GROUPS.map(([k, t, ic, d]) => {
      const gs = BIS.list.filter(x => (BIS.games[x].cat || 'solo') === k);
      if (!gs.length) return '';
      return `<div class="grphead" id="cat-${k}"><span class="grpic"><i class="ph-fill ${ic}"></i></span><div><h3 class="grp">${t} <small>${gs.length}</small></h3><p>${d}</p></div></div><div class="games">${gs.map(x => gcard(x)).join('')}</div>`;
    }).join('');
  } else if (S.view === 'admin') {
    app.innerHTML = `
<header class="top slim"><div class="wrap topin admhead"><div class="brand"><p class="crumb"><i class="ph-fill ph-sparkle"></i> BI's PLAN</p><h1><i class="ph-fill ph-gear-six"></i> 관리자</h1></div><button type="button" class="btn ghost" data-act="adminclose"><i class="ph ph-arrow-left"></i> 로비로</button></div></header>
<main class="wrap adm" id="adm"></main>`;
  } else {
    app.innerHTML = `
<header class="top slim"><div class="wrap topin" id="r-head"></div></header>
${S.mock ? `<div class="mockbar"><i class="ph ph-plugs"></i> 공유 저장소에 연결되지 않아 이 브라우저의 탭끼리만 함께할 수 있어요.</div>` : ''}
<main class="wrap room">
  <section class="stage" id="stage"></section>
  <aside class="side"><div class="sidecard" id="r-side"></div><div class="sidecard"><h2 class="sec"><i class="ph ph-chats-circle"></i> <span id="chat-title">방 채팅</span></h2><div id="chat-tabs"></div>${chatBox()}</div></aside>
</main>`;
  }
  renderChat();
}
function ginfoHTML(k) {
  const g = BIS.games[k]; if (!g) return '';
  return `<div class="avbox gibox"><header class="avhd"><div><h2>${h.esc(g.name)}</h2><p class="mut sm">${h.esc(g.blurb || '')}</p></div><button type="button" class="btn sm ghost ic" data-act="ginfoclose" aria-label="닫기"><i class="ph ph-x"></i></button></header>
    <div class="giart">${g.art || ''}</div>
    <div class="chips wmeta"><span class="chip"><i class="ph ph-users"></i> ${g.min}~${g.max}명</span><span class="chip"><i class="ph ph-timer"></i> ${h.esc(g.time || '')}</span>${g.coop ? '<span class="chip"><i class="ph ph-handshake"></i> 협력</span>' : ''}${h.teamOk(g) ? '<span class="chip"><i class="ph ph-users-three"></i> 개인전·팀전</span>' : ''}${g.noChat ? '<span class="chip dark"><i class="ph ph-chat-slash"></i> 게임 중 채팅 꺼짐</span>' : ''}</div>
    <ol class="rules">${(g.rules || []).map((x, i) => `<li><span class="rn">${i + 1}</span><span>${h.esc(x)}</span></li>`).join('')}</ol>
    <div class="tutcta"><span class="tutic"><i class="ph-fill ph-graduation-cap"></i></span><div><b>처음이라면 튜토리얼로 연습해 보세요</b><p class="mut sm">가상 플레이어 2명과 난이도 하로 한 판 해 봐요. 기록은 남지 않아요.</p></div><button type="button" class="btn yel" data-act="tutorial" data-g="${k}"><i class="ph-fill ph-play-circle"></i> 튜토리얼</button></div>
    <footer class="avft"><span class="mut sm"><i class="ph ph-info"></i> 방 안에서 언제든 다른 게임으로 바꿀 수 있어요.</span><button type="button" class="btn pri" data-act="create" data-g="${k}"><i class="ph-fill ph-plus-circle"></i> 새 방 만들기</button></footer></div>`;
}
function gcard(k) {
  const g = BIS.games[k];
  return `<button class="gcard" data-act="ginfo" data-g="${k}">
    <span class="gart">${g.art || g.icon || ''}<span class="gplay"><i class="ph ph-info"></i> 게임 소개</span></span>
    <span class="gtx"><span class="gt">${h.esc(g.name)}</span>
    <span class="gmeta"><span><i class="ph ph-users"></i> ${g.min}~${g.max}명</span><span><i class="ph ph-timer"></i> ${h.esc(String(g.time || '').replace('약 ', ''))}</span>${g.noChat ? '<span title="게임 중 채팅 꺼짐"><i class="ph ph-chat-slash"></i> 채팅 꺼짐</span>' : '<span><i class="ph ph-chat-dots"></i> 채팅 가능</span>'}</span>
    <span class="gd">${h.esc(g.blurb || '')}</span></span></button>`;
}
function chatBox() {
  return `<div class="chat"><div class="chatlist" id="chat-list" aria-live="polite"></div>
  <form class="chatf" data-form="chat"><input id="chat-in" maxlength="300" autocomplete="off" placeholder="메시지 입력" data-keep="no"><button class="btn sm pri ic" id="chat-send" aria-label="보내기"><i class="ph-fill ph-paper-plane-tilt"></i></button></form>
  <p class="chatnote" id="chat-note" hidden></p></div>`;
}
function renderLobby() {
  if (S.view !== 'lobby') return;
  const now = Date.now();
  const rs = S.rooms.filter(r => r.phase !== 'closed' && !roomExpired(r));
  setHTML($('#lob-rooms'), rs.length ? `<button type="button" class="btn sm pri roomnew" data-act="create"><i class="ph-fill ph-plus-circle"></i> 새 방 만들기</button><ul class="rooms">${rs.map(r => {
    const g = BIS.games[r.game];
    const ph = r.phase === 'play' ? ['ing', '게임 중', 'ph-play-circle'] : r.phase === 'end' ? ['end', '결과 보는 중', 'ph-trophy'] : ['wait', '대기 중', 'ph-hourglass-medium'];
    return `<li><button class="roomb" data-act="joinroom" data-code="${h.esc(r.code)}"><span class="rthumb">${g ? (g.art || g.icon || '') : ''}</span>
      <span class="rinfo"><b>${h.esc(g ? g.name : r.game)}</b><small>${h.avatar(r.hostId || r.code, 18, r.hostName)} ${h.esc(r.hostName || '')}</small>${h.diffChip(r, 'sm')}${h.modeChip(r, 'sm')}<span class="rstate ${ph[0]}"><i class="ph-fill ${ph[2]}"></i> ${ph[1]}</span></span>
      <b class="rcode">${h.esc(r.code)}</b></button></li>`;
  }).join('')}</ul>` : EMPTY_ROOMS);
}
function renderChat() {
  const list = $('#chat-list'); if (!list) return;
  const near = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  setHTML(list, S.chat.length ? S.chat.map(m => {
    const me = m.by === S.pid;
    const tm = new Date(m.at || 0); const hm = `${String(tm.getHours()).padStart(2, '0')}:${String(tm.getMinutes()).padStart(2, '0')}`;
    return `<div class="msg${me ? ' me' : ''}">${me ? '' : h.avatar(m.by, 28, m.name)}<div class="bub">${me ? '' : `<b>${h.esc(m.name || '누군가')}</b>`}<span>${h.esc(m.text)}</span><time>${hm}</time></div></div>`;
  }).join('') : `<div class="chatempty"><svg viewBox="0 0 120 70" aria-hidden="true"><rect x="10" y="10" width="62" height="34" rx="17" fill="#fff"/><circle cx="30" cy="27" r="4" fill="#afafaf"/><circle cx="41" cy="27" r="4" fill="#afafaf"/><circle cx="52" cy="27" r="4" fill="#afafaf"/><rect x="50" y="30" width="60" height="30" rx="15" fill="#000"/><path d="M64 45h32" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg><p>첫 인사를 남겨 보세요.</p></div>`);
  if (near) list.scrollTop = list.scrollHeight;
  const b = chatBlocked(), inp = $('#chat-in'), btn = $('#chat-send'), note = $('#chat-note');
  if (inp) { inp.disabled = !!b; inp.placeholder = b ? '게임 중에는 채팅할 수 없어요' : '메시지 입력'; }
  if (btn) btn.disabled = !!b;
  if (note) { note.hidden = !b; note.innerHTML = b ? `<i class="ph-fill ph-chat-slash"></i> ${h.esc(b)}` : ''; }
  const bd = $('#chat-badge');
  if (bd) {
    const last = S.chat.length ? S.chat[S.chat.length - 1].at || 0 : 0;
    if (S.chatOpen || !S.chatSeen) S.chatSeen = Math.max(S.chatSeen || 0, last || Date.now());
    const un = S.chat.filter(m => (m.at || 0) > S.chatSeen && m.by !== S.pid).length;
    bd.hidden = !un; bd.textContent = un > 9 ? '9+' : String(un);
  }
  const t = $('#chat-title'), tc = S.room && teamChatOn(S.room), myT = tc ? S.room.teams[S.pid] : '';
  if (t && S.room) t.textContent = S.room.phase === 'play' ? (tc && S.chatTab === 'team' ? `${h.TEAMS[myT][0]} 채팅` : '게임 채팅') : '방 채팅';
  const tb = $('#chat-tabs');
  if (tb) setHTML(tb, tc ? `<div class="ctabs" role="tablist">${[['all', 'ph-users', '전체'], ['team', h.TEAMS[myT][2], '우리 팀만']].map(([k, ic, lb]) => `<button type="button" role="tab" aria-selected="${S.chatTab === k}" class="${S.chatTab === k ? 'on' : ''}${k === 'team' ? ' t-' + myT : ''}" data-act="chattab" data-v="${k}"><i class="ph-fill ${ic}"></i> ${lb}</button>`).join('')}</div>${S.chatTab === 'team' ? `<p class="mut sm ctnote"><i class="ph ph-lock-simple"></i> ${h.esc(h.TEAMS[myT][0])} 팀원에게만 보여요.</p>` : ''}` : '');
}

function renderRoom() {
  if (S.view !== 'room') return;
  const R = hostBase();
  if (!R) { setHTML($('#stage'), `<p class="empty">방을 불러오는 중…</p>`); return; }
  const c = ctxFor(R), G = c.G;
  boardSub(boardKey(R));
  setHTML($('#r-head'), `<div class="rhead"><span class="rhart">${G ? (G.art || G.icon || '') : ''}</span><div class="brand"><p class="crumb"><i class="ph-fill ph-sparkle"></i> BI's PLAN · ${R.phase === 'play' ? '게임 중' : R.phase === 'end' ? '결과' : '대기실'}</p><h1>${h.esc(G ? G.name : '알 수 없는 게임')} ${h.diffChip(R, 'sm')}${h.modeChip(R, 'sm')}</h1></div></div>
    <div class="row">${S.tut ? `<span class="codechip tutc"><i class="ph-fill ph-graduation-cap"></i> <b>튜토리얼</b></span><button class="btn sm ghost" data-act="tutexit"><i class="ph ph-sign-out"></i> 연습 끝내기</button>` : `<span class="codechip"><i class="ph ph-key"></i> <b>${h.esc(R.code)}</b></span>
    <button class="btn sm ghost" data-act="copycode"><i class="ph ph-copy"></i> 코드 복사</button><button class="btn sm ghost" data-act="leave"><i class="ph ph-sign-out"></i> 나가기</button>`}</div>`);
  let stage = '';
  if (!G) {
    /* 없어진 게임(예: 틀린그림찾기)으로 열려 있던 방은 방장이 첫 번째 게임 대기실로 돌린다 */
    if (c.isHost && BIS.list.length) h.hostMut(r => { if (!BIS.games[r.game]) { r.game = BIS.list[0]; r.phase = 'lobby'; r.st = null; r.gid = ''; } });
    stage = `<p class="empty">이 게임은 더 이상 제공하지 않아요. 방장이 다른 게임을 고르면 이어서 할 수 있어요.</p>`;
  }
  else if (R.phase === 'lobby') stage = waitHTML(c);
  else if (isMon(c)) stage = monitorHTML(c);
  else if (R.phase === 'play') { try { stage = G.view(c); } catch (e) { console.error(e); stage = `<p class="empty">화면을 그리는 중 오류가 났어요.</p>`; } }
  else stage = endHTML(c);
  if (S.tut && G) { stage = tutBar(c) + stage; tutAuto(c); }
  if (setHTML($('#stage'), isMon(c) ? stage : `<div class="g-${R.game}">${stage}</div>`) && G && G.onRender && !isMon(c)) { try { G.onRender(c); } catch (e) { console.error(e); } }
  setHTML($('#r-side'), sideHTML(c));
  const cp = roomChatPath(R); if (cp !== S.chatPath) subChat(cp);
  renderChat();
  if (R.phase === 'end' && R.gid && S.confFor !== R.gid) {
    S.confFor = R.gid;
    let ok = true; if (G && G.coop) { try { ok = !!(G.coopResult ? G.coopResult(R) : { ok: true }).ok; } catch (e) {} }
    if (ok) setTimeout(h.confetti, 250);
  }
}
function seatsSVG(ids) {
  const N = 12, cx = 200, cy = 130, rx = 150, ry = 86;
  let seats = '';
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + i * 2 * Math.PI / N, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const p = ids[i];
    if (p) {
      const x0 = hash(p), col = AVC[x0 % AVC.length];
      const ini = Array.from(String(nameOf(p) || '?').trim())[0] || '?';
      seats += `<g class="seat on"><ellipse cx="${x.toFixed(1)}" cy="${(y + 22).toFixed(1)}" rx="18" ry="5" fill="#000" opacity=".12"/>${(() => { const av = h.AVS()[avOf(p)]; return av
        ? `<clipPath id="sc${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20"/></clipPath><g clip-path="url(#sc${i})"><svg x="${(x - 20).toFixed(1)}" y="${(y - 20).toFixed(1)}" width="40" height="40" viewBox="0 0 64 64">${av.svg}</svg></g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="none" stroke="#fff" stroke-width="2.5"/>`
        : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="${col}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle" font-family="Inter,'Noto Sans KR',sans-serif" font-weight="700" font-size="16" fill="#fff">${h.esc(ini)}</text>`; })()}${p === S.room.hostId ? `<path transform="translate(${(x - 9).toFixed(1)} ${(y - 36).toFixed(1)})" d="M0 12L3 2l6 6 6-6 3 10z" fill="#ffd400" stroke="#000" stroke-width="1.5"/>` : ''}</g>`;
    } else seats += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="18" fill="none" stroke="#afafaf" stroke-width="2" stroke-dasharray="4 4"/>`;
  }
  return `<svg class="seats" viewBox="0 0 400 260" role="img" aria-label="참가자 ${ids.length}명이 앉은 게임 테이블"><defs><radialGradient id="tbg" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#2f6b4f"/><stop offset="1" stop-color="#173a2b"/></radialGradient></defs>
    <ellipse cx="200" cy="142" rx="118" ry="60" fill="#000" opacity=".15"/><ellipse cx="200" cy="132" rx="116" ry="58" fill="#7a4b20"/><ellipse cx="200" cy="128" rx="106" ry="50" fill="url(#tbg)"/>
    <ellipse cx="200" cy="128" rx="92" ry="40" fill="none" stroke="#fff" stroke-opacity=".15" stroke-dasharray="6 6"/>
    <text x="200" y="124" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="30" fill="#fff">${ids.length}<tspan font-size="16" fill-opacity=".6"> / 12</tspan></text><text x="200" y="146" text-anchor="middle" font-family="Inter,'Noto Sans KR',sans-serif" font-size="12" fill="#fff" fill-opacity=".7">명 입장</text>${seats}</svg>`;
}
function teamsHTML(R, ids, host) {
  const t = fillTeams(R.teams, ids);
  const col = k => { const m = ids.filter(p => t[p] === k); return `<div class="tcol t-${k}"><header>${h.teamChip(k)}<span class="mut sm">${m.length}명</span></header>
    <div class="tmem">${m.map(p => `<${host ? 'button type="button" data-act="swapteam" data-p="' + h.esc(p) + '" title="상대 팀으로 옮기기"' : 'span'} class="tm1">${h.avatar(p, 30)}<b>${h.esc(nameOf(p))}</b>${p === S.pid ? '<em>나</em>' : ''}${host ? '<i class="ph ph-arrows-left-right"></i>' : ''}</${host ? 'button' : 'span'}>`).join('') || '<p class="mut sm">아직 아무도 없어요</p>'}</div></div>`; };
  const na = ids.filter(p => t[p] === 'A').length, nb = ids.length - na;
  return `<div class="teams"><div class="teamsh"><h3><i class="ph-fill ph-users-three"></i> 팀 구성</h3>${host ? `<button class="btn sm" data-act="shuffleteam"><i class="ph ph-shuffle"></i> 랜덤으로 나누기</button>` : ''}</div>
    <div class="tgrid">${col('A')}<span class="tvs">VS</span>${col('B')}</div>
    <p class="mut sm"><i class="ph ph-info"></i> ${host ? '참가자를 누르면 상대 팀으로 옮겨요. ' : '진행자가 팀을 나눠요. '}인원이 달라도 시작할 수 있고, 팀 점수는 <b>멤버 평균</b>으로 비교해요.${na !== nb && na && nb ? ` (지금 ${na} 대 ${nb})` : ''}</p></div>`;
}
function pickerHTML(R, n, host) {
  const GR = typeof GROUPS !== 'undefined' ? GROUPS : [['all', '전체', 'ph-squares-four', '']];
  const cats = GR.map(([k, t, ic]) => [k, t, ic, BIS.list.filter(x => (BIS.games[x].cat || 'solo') === k)]).filter(x => x[3].length);
  return `<section class="gpick"><div class="gpickh"><h3><i class="ph-fill ph-squares-four"></i> 게임 고르기</h3><span class="mut sm">${host ? '누르면 바로 이 방의 게임이 바뀌어요' : '진행자가 게임을 골라요'}</span></div>
    ${cats.map(([k, t, ic, gs]) => `<div class="gpcat"><p class="gpct"><i class="ph ${ic}"></i> ${t}</p><div class="gprow">${gs.map(x => { const g = BIS.games[x], on = x === R.game, short = n < g.min;
      return `<button type="button" class="gp${on ? ' on' : ''}" ${host ? `data-act="pickgame" data-g="${x}"` : 'disabled'} aria-pressed="${on}"><span class="gpa">${g.art || g.icon || ''}</span><b>${h.esc(g.name)}</b><small>${on ? '<i class="ph-fill ph-check-circle"></i> 선택됨' : short ? `<i class="ph ph-user-plus"></i> ${g.min}명부터` : `<i class="ph ph-users"></i> ${g.min}~${g.max}명`}</small></button>`; }).join('')}</div></div>`).join('')}
  </section>`;
}
function waitHTML(c) {
  const R = c.R, G = c.G;
  const ids = waitIds(R);
  const n = ids.length, obsOn = !!R.obs && !S.tut;
  return `<div class="wait">
    ${S.tut ? '' : pickerHTML(R, n, c.isHost)}
    <div class="wgrid"><div class="wart">${G.art || G.icon || ''}</div>
    <div><h2>${h.esc(G.name)}</h2><div class="chips wmeta"><span class="chip"><i class="ph ph-tag"></i> ${h.esc(G.tag || '')}</span><span class="chip"><i class="ph ph-users"></i> ${G.min}~${G.max}명</span><span class="chip"><i class="ph ph-timer"></i> ${h.esc(G.time || '')}</span>${G.coop ? '<span class="chip"><i class="ph ph-handshake"></i> 팀 전원 협력</span>' : ''}${G.noChat ? '<span class="chip dark"><i class="ph ph-chat-slash"></i> 게임 중 채팅 꺼짐</span>' : ''}${h.diffChip(R)}${h.modeChip(R)}</div>
    <ol class="rules">${(G.rules || []).map((x, i) => `<li><span class="rn">${i + 1}</span><span>${h.esc(x)}</span></li>`).join('')}</ol></div></div>
    ${h.isTeam(R) ? teamsHTML(R, ids, c.isHost) : ''}
    ${!S.tut && S.board && boardRows().length ? boardHTML(G, 5) : ''}
    <div class="waitbar">${seatsSVG(ids)}
    <div class="waitact">${c.isHost ? `
        <button class="btn pri lg" data-act="start" ${n < G.min ? 'disabled' : ''}><i class="ph-fill ph-play"></i> 게임 시작 (${n}명)</button>
        ${n < G.min ? `<p class="mut sm"><i class="ph ph-info"></i> ${G.min}명 이상 모이면 시작할 수 있어요.</p>` : ''}${n > G.max ? `<p class="mut sm"><i class="ph ph-info"></i> 먼저 들어온 ${G.max}명만 참가하고, 나머지는 관전해요.</p>` : ''}
        ${S.tut ? '' : `<div class="fld"><span><i class="ph ph-user-focus"></i> 내 참여 방식</span><div class="dseg two" role="radiogroup">${[['play', '플레이어로 참가', 'ph-game-controller', '나도 함께 게임해요'], ['obs', '옵저버로 진행', 'ph-binoculars', '게임에 빠지고 진행 현황만 봐요']].map(m => { const on = (obsOn ? 'obs' : 'play') === m[0]; return `<button type="button" role="radio" aria-checked="${on}" class="${on ? 'on' : ''}" data-act="obs" data-v="${m[0]}"><i class="ph-fill ${m[2]}"></i><b>${m[1]}</b><small>${m[3]}</small></button>`; }).join('')}</div>${obsOn ? '<p class="mut sm obsnote"><i class="ph ph-monitor"></i> 게임 중 내 화면에는 각자의 게임 화면 대신 진행 상황(진행 중·완료·정답·완료 순서)만 보여요. 화면 공유용으로 좋아요.</p>' : ''}</div>`}
        ${h.teamOk(G) && !S.tut ? `<div class="fld"><span><i class="ph ph-users-three"></i> 대결 방식</span><div class="dseg two" role="radiogroup">${[['solo', '개인전', 'ph-user', '각자 점수로 순위'], ['team', '팀전', 'ph-users-three', '두 팀 평균 점수 대결']].map(m => `<button type="button" role="radio" aria-checked="${(R.mode || 'solo') === m[0]}" class="${(R.mode || 'solo') === m[0] ? 'on' : ''}" data-act="mode" data-v="${m[0]}"><i class="ph-fill ${m[2]}"></i><b>${m[1]}</b><small>${m[3]}</small></button>`).join('')}</div></div>` : ''}
        ${S.tut ? '' : `<div class="fld"><span><i class="ph ph-gauge"></i> 난이도</span><div class="dseg" role="radiogroup">${h.DIFFS.map((d, i) => `<button type="button" role="radio" aria-checked="${h.lv(R) === i}" class="${h.lv(R) === i ? 'on' : ''} d-${d[0]}" data-act="diff" data-v="${d[0]}"><i class="ph-fill ${d[2]}"></i><b>${d[1]}</b>${G.diffs && G.diffs[i] ? `<small>${h.esc(G.diffs[i])}</small>` : ''}</button>`).join('')}</div></div>`}
        ${S.tut ? '' : `<button class="btn sm ghost danger" data-act="closeroom"><i class="ph ph-x-circle"></i> 방 닫기</button>`}`
      : `${G.diffs ? `<p class="mut sm"><i class="ph ph-gauge"></i> 난이도 ${h.DIFFS[h.lv(R)][1]} · ${h.esc(G.diffs[h.lv(R)])}</p>` : ''}<div class="waitmsg"><span class="spin"><i class="ph ph-hourglass-medium"></i></span><p>진행자 <b>${h.esc(R.hostName || nameOf(R.hostId))}</b> 님이 게임을 시작하기를 기다리는 중이에요.</p></div>${obsOn ? `<p class="mut sm obsnote"><i class="ph ph-binoculars"></i> 진행자는 이번 게임에 참가하지 않고 옵저버로 진행해요.</p>` : ''}`}</div></div>
  </div>`;
}
function podium(R, G, rk) {
  const sc = R.score || {};
  const top = rk.slice(0, 3);
  const order = [top[1], top[0], top[2]];
  const hts = [96, 132, 72], cls = ['p2', 'p1', 'p3'], pl = [2, 1, 3];
  return `<div class="podium">${order.map((p, i) => p ? `<div class="pod ${cls[i]} pop" style="animation-delay:${[.25, .5, .1][i]}s">
    ${pl[i] === 1 ? '<i class="ph-fill ph-crown crown"></i>' : ''}${h.avatar(p, pl[i] === 1 ? 64 : 52)}
    <b class="pn">${h.esc(nameOf(p))}${p === S.pid ? ' <em>나</em>' : ''}</b><span class="ps">${sc[p] || 0}${h.esc(G.unit)}</span>
    <div class="blk" style="height:${hts[i]}px"><span>${pl[i]}</span></div></div>` : '<div class="pod empty"></div>').join('')}</div>`;
}
function rankList(R, G, title, noPod) {
  const rk = rankOf(R), pl = placesOf(R);
  return `<h2 class="endh">${title}</h2>${noPod ? '' : podium(R, G, rk)}<ol class="rank">${rk.map(p => {
    const s = (R.score || {})[p] || 0, place = pl[p];
    return `<li class="${place <= 3 ? 'p' + place : ''}${p === S.pid ? ' me' : ''}"><span class="pl">${place}</span>${h.avatar(p, 32)}<span class="nmx">${h.esc(nameOf(p))}${p === S.pid ? ' <em>나</em>' : ''}${h.isTeam(R) ? ' ' + h.teamChip((R.teams || {})[p], 'sm') : ''}</span><b>${s}${h.esc(G.unit)}</b></li>`;
  }).join('')}</ol>`;
}
function endHTML(c) {
  const R = c.R, G = c.G;
  let top = '';
  if (G.coop) {
    const res = G.coopResult ? G.coopResult(R) : { ok: true, text: '' };
    const art = res.ok
      ? `<svg viewBox="0 0 200 160" aria-hidden="true"><defs><linearGradient id="trg" x1="0" x2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".5" stop-color="#f5b800"/><stop offset="1" stop-color="#c98a00"/></linearGradient></defs><ellipse cx="100" cy="148" rx="54" ry="8" fill="#000" opacity=".25"/><rect x="70" y="118" width="60" height="24" rx="4" fill="#282828"/><rect x="88" y="96" width="24" height="24" fill="url(#trg)"/><path d="M56 24h88v26c0 30-20 50-44 50S56 80 56 50z" fill="url(#trg)"/><path d="M56 34H36c0 22 12 34 26 36M144 34h20c0 22-12 34-26 36" stroke="url(#trg)" stroke-width="8" fill="none"/><path d="M76 34v20c0 14 8 26 18 30" stroke="#fff" stroke-opacity=".55" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M100 44l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff" opacity=".9"/></svg>`
      : `<svg viewBox="0 0 200 160" aria-hidden="true"><ellipse cx="100" cy="148" rx="60" ry="8" fill="#000" opacity=".12"/><path d="M50 96c-18 0-28-12-28-26 0-16 14-28 30-26 4-20 22-32 42-30 20 2 32 18 32 34 18-2 32 10 32 26s-12 22-26 22z" fill="#d6d6d6"/><g stroke="#8a8a8a" stroke-width="4" stroke-linecap="round"><path d="M64 112l-6 16M96 112l-6 16M128 112l-6 16"/></g><path d="M74 66c4-4 10-4 14 0M112 66c4-4 10-4 14 0M84 86c8-6 24-6 32 0" stroke="#5e5e5e" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
    top = `<div class="coopres ${res.ok ? 'ok' : 'bad'} pop"><div class="coopart">${art}</div><div><h2>${res.ok ? '팀 성공!' : '아쉽게 실패'}</h2><p>${h.esc(res.text || '')}</p>
      <div class="teamrow">${(R.order || []).map(p => h.avatar(p, 36)).join('')}</div></div></div>`;
    if (Object.values(R.score || {}).some(v => v)) top += rankList(R, G, '<i class="ph-fill ph-hand-heart"></i> 이번 판 기여도 순위', true);
  } else {
    if (h.isTeam(R)) {
      const T = teamScores(R), fmt = v => (Math.round(v * 10) / 10).toString();
      const card = k => `<div class="tres t-${k}${T.win === k ? ' win' : ''} pop">${T.win === k ? '<i class="ph-fill ph-crown crown"></i>' : ''}${h.teamChip(k)}<p class="tavg"><b>${fmt(T[k].avg)}</b>${h.esc(G.unit)} <small>평균</small></p><p class="mut sm">합계 ${T[k].sum}${h.esc(G.unit)} · ${T[k].m.length}명</p><div class="teamrow">${T[k].m.map(p => h.avatar(p, 30)).join('')}</div></div>`;
      top = `<h2 class="endh"><i class="ph-fill ph-flag-banner"></i> 팀전 결과 <small>${T.win ? `${h.TEAMS[T.win][0]} 승리!` : '무승부'}</small></h2><div class="tresg">${card('A')}<span class="tvs">VS</span>${card('B')}</div>` + rankList(R, G, '<i class="ph-fill ph-user"></i> 개인 순위', true);
    } else top = rankList(R, G, '<i class="ph-fill ph-trophy"></i> 이번 판 순위');
  }
  if (!S.tut) top += boardHTML(G);
  let extra = ''; try { extra = G.endView ? G.endView(c) : ''; } catch (e) {}
  return `<div class="end">${top}${extra}
    ${c.isHost ? `<div class="row gap"><button class="btn pri lg" data-act="start"><i class="ph-bold ph-arrow-clockwise"></i> 한 판 더</button>${S.tut ? `<button class="btn" data-act="tutexit"><i class="ph ph-sign-out"></i> 연습 끝내기</button>` : `<button class="btn" data-act="tolobby"><i class="ph ph-squares-four"></i> 다른 게임 고르기</button>`}</div>` : `<p class="waitmsg"><span class="spin"><i class="ph ph-hourglass-medium"></i></span> 진행자가 다음 게임을 고르는 중이에요.</p>`}</div>`;
}
function sideHTML(c) {
  const R = c.R, G = c.G;
  const playing = R.phase !== 'lobby';
  let pend = [];
  if (R.phase === 'play' && G && G.pending) { try { pend = G.pending(c) || []; } catch (e) {} }
  const ids = playing ? R.order.slice() : S.players.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).map(p => p.id);
  const live = new Set(S.players.map(p => p.id));
  const spect = playing ? S.players.filter(p => !R.order.includes(p.id)) : [];
  const showScore = playing && G && !G.coop;
  const mx = showScore ? Math.max(1, ...ids.map(p => Math.abs((R.score || {})[p] || 0))) : 1;
  const rows = ids.map(p => {
    const st = !live.has(p) ? '<i class="st off"><i class="ph ph-plug"></i> 나감</i>' : (R.out || []).includes(p) ? '<i class="st off"><i class="ph ph-prohibit"></i> 제외</i>' : pend.includes(p) ? '<i class="st wt"><i class="ph ph-dots-three-outline"></i> 생각 중</i>' : (R.phase === 'play' && G && G.pending ? '<i class="st ok"><i class="ph-bold ph-check"></i></i>' : '');
    const sc = (R.score || {})[p] || 0;
    return `<li class="${live.has(p) ? '' : 'gone'}">${h.avatar(p, 34)}<span class="nmx"><span class="nmt">${h.esc(nameOf(p))}${p === S.pid ? ' <em>나</em>' : ''}${p === R.hostId ? ' <i class="ph-fill ph-crown hcrown" title="진행자"></i>' : ''}</span>${showScore ? `<span class="sbar"><span style="width:${Math.round(Math.abs(sc) / mx * 100)}%"></span></span>` : ''}</span>${st}${showScore ? `<b>${sc}<small>${h.esc(G.unit)}</small></b>` : ''}</li>`;
  }).join('');
  const hostLive = live.has(R.hostId);
  return `<h2 class="sec"><i class="ph ph-users-three"></i> 참가자 <small>${ids.length}명${spect.length ? ` · 관전 ${spect.length}명` : ''}</small></h2>
    <ul class="plist">${rows}</ul>
    ${spect.length ? `<p class="mut sm spect"><i class="ph ph-eye"></i> ${spect.map(p => `${h.avatar(p.id, 20)} ${h.esc(p.name)}${p.id === R.hostId && R.obs ? ' <b class="obstag"><i class="ph-fill ph-binoculars"></i> 옵저버</b>' : ''}`).join(' ')}</p>` : ''}
    ${c.isHost && R.phase === 'play' ? `<div class="row gap hostc">${pend.length ? `<button class="btn sm" data-act="skipwait"><i class="ph ph-skip-forward"></i> 응답 없는 사람 제외</button>` : ''}<button class="btn sm ghost danger" data-act="abort"><i class="ph ph-stop-circle"></i> 게임 중단</button></div>` : ''}
    ${!c.isHost && !S.tut ? `<p class="mut sm claim">${hostLive ? '' : '진행자가 방을 떠났어요. '}<button class="linkb" data-act="claim"><i class="ph ph-crown"></i> 진행자 이어받기</button></p>` : ''}`;
}

/* ---------- 옵저버 모니터: 진행자가 옵저버일 때 게임판 대신 진행 현황만 (화면 공유용) ---------- */
const MON_S = { play: ['진행 중', 'ph-dots-three-outline'], done: ['완료', 'ph-check'], ok: ['정답', 'ph-check-circle'], bad: ['오답', 'ph-x-circle'], wait: ['대기', 'ph-hourglass-medium'], out: ['제외', 'ph-prohibit'] };
function monitorHTML(c) {
  const R = c.R, G = c.G;
  let M = null; try { M = G.mon ? G.mon(c) : null; } catch (e) { console.error(e); }
  M = M || {};
  let pend = []; try { pend = G.pending ? G.pending(c) || [] : []; } catch (e) {}
  const live = new Set(S.players.map(p => p.id)), out = new Set(R.out || []), rows = M.rows || {};
  const ids = R.order || [];
  const inf = {};
  ids.forEach(p => {
    let r = Object.assign({}, rows[p] || { s: pend.includes(p) ? 'play' : 'done' });
    if (!MON_S[r.s]) r.s = 'done';
    if (!live.has(p)) r = { s: 'out', t: '나감' }; else if (out.has(p)) r = { s: 'out', t: '제외' };
    inf[p] = r;
  });
  const cnt = k => ids.filter(p => k.includes(inf[p].s)).length;
  const fin = ids.filter(p => inf[p].at && inf[p].s !== 'out').sort((a, b) => inf[a].at - inf[b].at);
  const place = Object.fromEntries(fin.map((p, i) => [p, i + 1]));
  const sc = R.score || {}, showSc = !G.coop;
  const card = p => { const r = inf[p], L = MON_S[r.s];
    return `<li class="mcard s-${r.s}">${place[p] ? `<span class="mplace${place[p] <= 3 ? ' p' + place[p] : ''}">${place[p]}<small>등</small></span>` : ''}
      ${h.avatar(p, 52)}<b class="mnm">${h.esc(nameOf(p))}</b>
      <span class="mbadge"><i class="ph-${r.s === 'play' ? 'bold' : 'fill'} ${L[1]}"></i> ${L[0]}</span>
      ${r.t ? `<span class="mt">${h.esc(r.t)}</span>` : ''}
      ${r.p != null ? `<span class="mbar"><i style="width:${Math.round(h.clamp(+r.p || 0, 0, 1) * 100)}%"></i></span>` : ''}
      ${showSc ? `<span class="msc">${sc[p] || 0}<small>${h.esc(G.unit)}</small></span>` : ''}</li>`; };
  const stat = (k, n, ic, lab) => `<div class="mstat ${k}"><i class="ph-fill ${ic}"></i><b>${n}</b><span>${lab}</span></div>`;
  return `<div class="mon">
    <div class="monhd"><div><p class="crumb mut sm"><i class="ph-fill ph-binoculars"></i> 옵저버 모니터 · 플레이어 화면은 보이지 않아요</p><h2>${h.esc(G.name)}${M.head ? ` <small>${h.esc(M.head)}</small>` : ''}</h2></div>${M.until ? h.timer(M.until, M.total || 60000) : ''}</div>
    <div class="mstats">${stat('s-play', cnt(['play']), 'ph-dots-three-outline', '진행 중')}${stat('s-done', cnt(['done', 'ok', 'bad']), 'ph-flag-checkered', '완료')}${stat('s-ok', cnt(['ok']), 'ph-check-circle', '정답')}${stat('s-bad', cnt(['bad']), 'ph-x-circle', '오답')}</div>
    ${M.note ? `<p class="banner info"><i class="ph-fill ph-info"></i> ${h.esc(M.note)}</p>` : ''}
    <ul class="mgrid">${ids.map(card).join('')}</ul>
    ${fin.length ? `<div class="mfin"><h3><i class="ph-fill ph-flag-checkered"></i> 완료 순서</h3><ol>${fin.map(p => `<li><span class="mfp">${place[p]}</span>${h.avatar(p, 26)}<b>${h.esc(nameOf(p))}</b><span class="mbadge s-${inf[p].s}">${MON_S[inf[p].s][0]}</span></li>`).join('')}</ol></div>` : ''}
    ${M.ctl ? `<div class="row gap">${M.ctl}</div>` : ''}
  </div>`;
}

/* ---------- 튜토리얼: 나 + 가상 플레이어 2명, 난이도 하, 이 탭 안 임시 저장소에서만 ---------- */
async function startTutorial(game) {
  const G = BIS.games[game]; if (!G || S.tut) return;
  ACT.ginfoclose();
  const T = S.tut = { game, real: S.db, realName: S.name, bots: ['tutbot1', 'tutbot2'], b: {}, n: 0, started: false, rules: false };
  if (!S.name) S.name = '나';
  S.db = mockDB(true);
  const code = 'TUTO', now = Date.now();
  const avk = h.shuffle(Object.keys(h.AVS()).filter(x => x.startsWith('a-') && x !== S.av));
  try {
    await S.db.doc('rooms/' + code).set({ code, game, hostId: S.pid, hostName: S.name, hostAv: S.av || '', phase: 'lobby', diff: 'lo', mode: 'solo', createdAt: now,
      gid: '', st: null, score: {}, names: {}, order: [], out: [], v: 1, tut: true });
    for (let i = 0; i < T.bots.length; i++) await S.db.doc(`rooms/${code}/players/${T.bots[i]}`).set({ name: '연습봇 ' + (i + 1), av: avk[i] || '', at: now + 60000 + i, a: null });
  } catch (e) { console.error(e); }
  await enterRoom(code);
}
function endTutorial() {
  const T = S.tut; if (!T) return;
  unsub('room'); unsub('players'); unsub('chat'); S.chatPath = '';
  clearTimeout(S.hostTimer);
  S.db = T.real; S.name = T.realName; S.tut = null; S.local = null; S.busy = false;
  S.wq = Promise.resolve(); S.pq = Promise.resolve();
  goLobby();
}
function tutAuto(c) {
  const T = S.tut;
  if (T && c.R.phase === 'lobby' && !T.started && S.players.length >= 1 + T.bots.length) { T.started = true; setTimeout(startGame, 500); }
}
function tutBar(c) {
  const R = c.R, G = c.G, T = S.tut;
  let tip = '';
  if (R.phase === 'lobby') tip = '연습 상대 2명이 들어왔어요. 곧 게임이 시작돼요.';
  else if (R.phase === 'end') tip = "결과를 확인해 보세요. '한 판 더'로 다시 연습하거나 '연습 끝내기'로 나갈 수 있어요.";
  else { try { tip = G.tip ? G.tip(c) : ''; } catch (e) { console.error(e); } if (!tip) tip = '화면의 안내를 따라 해 보세요.'; }
  return `<div class="tutbar"><div class="tuthd"><span class="tutchip"><i class="ph-fill ph-graduation-cap"></i> 튜토리얼</span><span class="tutwho">${T.bots.map(p => `${h.avatar(p, 22)} ${h.esc(nameOf(p))}`).join('')}<small>난이도 하 · 기록 안 남음</small></span><button type="button" class="btn sm ghost" data-act="tutrules" aria-expanded="${!!T.rules}"><i class="ph ph-book-open-text"></i> 규칙 ${T.rules ? '접기' : '보기'}</button></div>
    <p class="tuttip"><i class="ph-fill ph-lightbulb"></i> <span>${h.esc(tip)}</span></p>
    ${T.rules ? `<ol class="rules">${(G.rules || []).map((x, i) => `<li><span class="rn">${i + 1}</span><span>${h.esc(x)}</span></li>`).join('')}</ol>` : ''}</div>`;
}
/* 봇: 0.2초마다 확인하되 봇마다 0.7초 간격. G.bot이 처음 행동을 내면 기억해 두고, 지연 뒤 다시 물어 여전히 행동하려 하면 보낸다 */
function tutTick() {
  const T = S.tut, now = Date.now();
  if (!T || S.view !== 'room' || !S.room || S.room.phase !== 'play' || (T.next || 0) > now) return;
  T.next = now + 700;
  const R = hostBase(), G = R && BIS.games[R.game]; if (!G || !G.bot) return;
  const c = ctxFor(R);
  T.bots.forEach(pid => {
    if (!c.order.includes(pid)) return;
    const b = T.b[pid] = T.b[pid] || {};
    if (b.gid !== R.gid) { b.gid = R.gid; b.q = null; b.hold = 0; }
    if ((b.hold || 0) > now) return;
    let a = null; try { a = G.bot(c, pid); } catch (e) { console.error(e); }
    if (!a) { b.q = null; return; }
    if (!b.q) { const d = a._d != null ? +a._d : 1200 + h.rnd(2300); const x = Object.assign({}, a); delete x._d; b.q = { a: x, t: now + d }; return; }
    if (now < b.q.t) return;
    const send = b.q.a; b.q = null; b.hold = now + 1500;
    botAct(pid, send);
  });
}
function botAct(pid, data) {
  const R = S.room, T = S.tut; if (!R || !T) return;
  const n = T.n = Math.max(Date.now(), (T.n || 0) + 1);
  const p = S.players.find(x => x.id === pid) || {};
  S.db.doc(`rooms/${S.code}/players/${pid}`).set({ name: p.name || nameOf(pid), av: p.av || '', at: p.at || Date.now(), a: Object.assign({}, data, { gid: R.gid, at: Date.now(), n }) }).catch(() => {});
}
h.botSay = (pid, text) => {
  if (!S.tut || !S.chatPath) return;
  S.db.collection(S.chatPath).add({ by: pid, name: nameOf(pid), av: avOf(pid), text: String(text || '').slice(0, 300), at: Date.now() }).catch(() => {});
};

/* ---------- 이벤트 ---------- */
const ACT = {
  ginfo: el => { const p = $('#ginfo'); if (!p) return; p.innerHTML = ginfoHTML(el.dataset.g); p.hidden = false; },
  ginfoclose: () => { const p = $('#ginfo'); if (p) p.hidden = true; },
  pickgame: el => { const g = el.dataset.g; if (!BIS.games[g] || !S.room || S.room.phase === 'play') return; LS.set('bisplan-lastgame', g); h.hostMut(r => { r.game = g; if (!h.teamOk(BIS.games[g])) r.mode = 'solo'; }); },
  avpick: () => { const p = $('#avpop'); if (!p) return; S.avTab = (h.AVS()[S.av] || {}).kind || 'animal'; avRefresh(); p.hidden = false; const b = $('.avpick'); if (b) b.setAttribute('aria-expanded', 'true'); },
  avclose: () => { const p = $('#avpop'); if (p) p.hidden = true; const b = $('.avpick'); if (b) b.setAttribute('aria-expanded', 'false'); },
  avtab: el => { S.avTab = el.dataset.v; avRefresh(); },
  avset: el => setAv(el.dataset.v),
  avrand: () => { const k = Object.keys(h.AVS()); setAv(k[h.rnd(k.length)]); },
  togglechat: () => {
    S.chatOpen = !S.chatOpen; LS.set('bis.chatOpen', S.chatOpen);
    const f = $('#fchat'); if (f) f.classList.toggle('open', S.chatOpen);
    if (S.chatOpen) { S.chatSeen = Date.now(); renderChat(); const l = $('#chat-list'); if (l) l.scrollTop = l.scrollHeight; setTimeout(() => { const i = $('#chat-in'); if (i) i.focus(); }, 50); }
    else renderChat();
  },
  mode: el => { if (S.room && S.room.phase !== 'play') h.hostMut(r => { r.mode = el.dataset.v; if (r.mode === 'team') r.teams = fillTeams(r.teams, waitIds(r)); }); },
  swapteam: el => { const p = el.dataset.p; if (S.room && S.room.phase !== 'play') h.hostMut(r => { r.teams = fillTeams(r.teams, waitIds(r)); r.teams[p] = r.teams[p] === 'A' ? 'B' : 'A'; }); },
  shuffleteam: () => { if (S.room && S.room.phase !== 'play') h.hostMut(r => { const ids = h.shuffle(waitIds(r)); r.teams = {}; ids.forEach((p, i) => { r.teams[p] = i % 2 ? 'B' : 'A'; }); }); },
  diff: el => { if (S.room && S.room.phase !== 'play') h.hostMut(r => { r.diff = el.dataset.v; }); },
  create: el => createRoom(el.dataset.g),
  joinroom: el => enterRoom(el.dataset.code),
  leave: () => S.tut ? endTutorial() : leaveRoom(),
  obs: el => { if (S.room && S.room.phase !== 'play') h.hostMut(r => { r.obs = el.dataset.v === 'obs'; if (r.mode === 'team') r.teams = fillTeams(r.teams, waitIds(r)); }); },
  tutorial: el => startTutorial(el.dataset.g),
  tutexit: () => endTutorial(),
  chattab: el => { S.chatTab = el.dataset.v === 'team' ? 'team' : 'all'; renderRoom(); },
  tutrules: () => { if (S.tut) { S.tut.rules = !S.tut.rules; renderRoom(); } },
  adminclose: () => { location.hash = 'lobby'; goLobby(); },
  adminload: () => adminLoad(),
  adminrooms: () => adminRooms(),
  adminchat: () => adminChat(),
  adminboards: () => adminBoards(),
  adminlogout: () => adminLogout(),
  start: () => startGame(),
  tolobby: () => S.tut ? endTutorial() : h.hostMut(r => { r.phase = 'lobby'; r.st = null; r.gid = ''; }),
  abort: () => h.hostMut(r => { r.phase = 'lobby'; r.st = null; r.gid = ''; }),
  closeroom: () => h.hostMut(r => { r.phase = 'closed'; }),
  skipwait: () => { const c = ctx(); const pend = (c.G.pending && c.G.pending(c)) || []; h.hostMut(r => { r.out = Array.from(new Set((r.out || []).concat(pend))); }); },
  claim: () => { const R = S.room; if (!R) return; S.db.doc('rooms/' + R.code).update({ hostId: S.pid, hostName: S.name, v: (R.v || 0) + 1 }).then(() => toast('이제 내가 진행자예요.')).catch(() => toast('진행자를 바꾸지 못했어요.')); },
  copycode: () => { const code = S.room && S.room.code; try { navigator.clipboard.writeText(code).then(() => toast(`방 코드 ${code} 를 복사했어요.`), () => toast(`방 코드: ${code}`)); } catch (e) { toast(`방 코드: ${code}`); } }
};
const FORM = {
  adminlogin: el => adminLogin(el),
  join: () => { const v = ($('#jcode') || {}).value; enterRoom(v); },
  chat: () => { const i = $('#chat-in'); if (!i) return; const v = i.value; i.value = ''; sendChat(v); }
};
function gameHandler(kind, name) {
  const R = S.room; if (!R) return null;
  const G = BIS.games[R.game]; return G && G[kind] && G[kind][name];
}
document.addEventListener('click', e => {
  if (e.target.id === 'avpop') { ACT.avclose(); return; }
  if (e.target.id === 'ginfo') { ACT.ginfoclose(); return; }
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const n = el.dataset.act;
  const f = ACT[n] || gameHandler('acts', n);
  if (f) { e.preventDefault(); try { f(el, ctx(), e); } catch (err) { console.error(err); } }
});
document.addEventListener('submit', e => {
  const el = e.target.closest('[data-form]'); if (!el) return;
  e.preventDefault();
  const n = el.dataset.form;
  const f = FORM[n] || gameHandler('forms', n);
  if (f) { try { f(el, ctx(), e); } catch (err) { console.error(err); } }
});
document.addEventListener('input', e => {
  if (e.target.id === 'nm') { S.name = e.target.value.trim().slice(0, 12); LS.set('bisplan-name', S.name); }
  if (e.target.id === 'jcode') { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'gsel') { const g = e.target.value; h.hostMut(r => { r.game = g; }); }
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#admin') { if (S.db && S.view !== 'admin') goAdmin(); return; }
  if (S.view === 'admin' && S.db) { goLobby(); }
  const m = /^#room-([A-Z]{4})$/.exec(location.hash);
  if (m && S.db && m[1] !== S.code) enterRoom(m[1]);
});
setInterval(() => {
  const t = Date.now();
  document.querySelectorAll('[data-until]').forEach(el => {
    const v = Math.max(0, Math.ceil((+el.dataset.until - t) / 1000));
    if (el.textContent !== String(v)) el.textContent = v;
  });
  document.querySelectorAll('[data-ring]').forEach(el => {
    const left = Math.max(0, +el.dataset.ring - t), T = +el.dataset.total || 1;
    const f = el.querySelector('.tf'); if (f) f.setAttribute('stroke-dashoffset', (113.1 * (1 - Math.min(1, left / T))).toFixed(1));
    const b = el.querySelector('b'); const v = String(Math.ceil(left / 1000)); if (b && b.textContent !== v) b.textContent = v;
  });
  const c = S.view === 'room' && S.room && S.room.phase === 'play' ? ctx() : null;
  if (c && c.G && c.G.onTick && !isMon(c)) { try { c.G.onTick(c); } catch (e) { console.error(e); } }
  if (S.tut) tutTick();
}, 200);

/* ---------- 시작 ---------- */
/* Supabase 저장소 어댑터: 표 하나(bis_docs)에 문서 경로별로 JSON을 저장하고, 변경은 Realtime으로 알림 */
function supaDB(sb) {
  const T = 'bis_docs';
  const parentOf = p => p.split('/').slice(0, -1).join('/');
  const meta = { fromCache: false, hasPendingWrites: false };
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const snap = (path, v) => ({ id: path.split('/').pop(), exists: v != null, data: () => v == null ? undefined : h.clone(v), metadata: meta });
  const subs = new Set();
  let live = false;
  const notify = path => { const par = parentOf(path); for (const x of subs) if ((x.kind === 'doc' && x.path === path) || (x.kind === 'col' && x.path === par)) x.kick(); };
  const kickAll = () => { for (const x of subs) x.kick(); };
  sb.channel('bis-docs').on('postgres_changes', { event: '*', schema: 'public', table: T }, pl => {
    const p = (pl.new && pl.new.path) || (pl.old && pl.old.path); if (p) notify(p);
  }).subscribe(st => { const was = live; live = st === 'SUBSCRIBED'; if (live && !was) kickAll(); });
  /* Realtime이 끊겼을 때를 대비한 느린 새로고침 */
  let tick = 0;
  setInterval(() => { tick++; if (!live || tick % 5 === 0) kickAll(); }, 3000);
  const chk = r => { if (r.error) { const e = new Error(r.error.message); e.code = r.error.code || 'db_error'; throw e; } return r.data; };
  const getDoc = async path => { const d = chk(await sb.from(T).select('data').eq('path', path).maybeSingle()); return d ? d.data : null; };
  const setDoc = async (path, v) => { chk(await sb.from(T).upsert({ path, parent: parentOf(path), data: h.clone(v), updated_at: new Date().toISOString() })); notify(path); };
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (a, b) => { for (const k in b) { const v = b[k]; if (isObj(v) && isObj(a[k])) merge(a[k], v); else a[k] = h.clone(v); } return a; };
  function watch(kind, path, run, next, err) {
    let last, seq = 0, t = 0, dead = false;
    const go = async () => {
      const my = ++seq;
      try { const r = await run(); if (dead || my !== seq) return; const k = r.key; if (k !== last) { last = k; next(r.val); } }
      catch (e) { if (err) err(e); }
    };
    const x = { kind, path, kick: () => { clearTimeout(t); t = setTimeout(go, 25); } };
    subs.add(x); x.kick();
    return () => { dead = true; subs.delete(x); clearTimeout(t); };
  }
  function docRef(path) {
    return {
      id: path.split('/').pop(), path,
      get: async () => snap(path, await getDoc(path)),
      set: v => setDoc(path, v),
      update: async v => { const cur = await getDoc(path); if (!cur) { const e = new Error('없는 문서'); e.code = 'invalid_argument'; throw e; } await setDoc(path, merge(cur, v)); },
      delete: async () => { chk(await sb.from(T).delete().eq('path', path)); notify(path); },
      onSnapshot: (next, err) => watch('doc', path, async () => { const v = await getDoc(path); return { key: JSON.stringify(v), val: snap(path, v) }; }, next, err),
      collection: p => collRef(path + '/' + p)
    };
  }
  function query(path, o) {
    const run = async () => {
      let q = sb.from(T).select('path,data').eq('parent', path);
      q = o.o ? q.order('data->' + o.o[0], { ascending: o.o[1] !== 'desc' }) : q.order('path');
      if (o.l && !(o.w || []).length) q = q.limit(o.l); else q = q.limit(500);
      let rows = chk(await q) || [];
      for (const [f, op, v] of o.w || []) rows = rows.filter(r => { const x = (r.data || {})[f]; return op === '==' ? x === v : op === '!=' ? x !== v : op === '>' ? x > v : op === '>=' ? x >= v : op === '<' ? x < v : x <= v; });
      if (o.l) rows = rows.slice(0, o.l);
      const docs = rows.map(r => snap(r.path, r.data));
      return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: meta };
    };
    const q = {
      where: (f, op, v) => query(path, Object.assign({}, o, { w: (o.w || []).concat([[f, op, v]]) })),
      orderBy: (f, dir) => query(path, Object.assign({}, o, { o: [f, dir || 'asc'] })),
      limit: n => query(path, Object.assign({}, o, { l: n })),
      get: run,
      onSnapshot: (next, err) => watch('col', path, async () => { const r = await run(); return { key: JSON.stringify(r.docs.map(d => [d.id, d.data()])), val: r }; }, next, err)
    };
    return q;
  }
  function collRef(path) {
    return Object.assign(query(path, {}), { path, doc: id => docRef(path + '/' + (id || rid())), add: async v => { const r = docRef(path + '/' + rid()); await r.set(v); return r; } });
  }
  return { doc: docRef, collection: collRef };
}
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.appendChild(s); });
BIS.boot = async () => {
  S.name = LS.get('bisplan-name', '');
  S.av = LS.get('bisplan-av', '');
  if (!h.AVS()[S.av]) { const k = Object.keys(h.AVS()).filter(x => x.startsWith('a-')); if (k.length) { S.av = k[h.rnd(k.length)]; LS.set('bisplan-av', S.av); } }
  let db = null, user = null;
  if (window.claude && typeof window.claude.use === 'function') {
    $('#app').innerHTML = `<p class="boot">BI's PLAN에 연결하는 중…</p>`;
    try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) {}
  }
  const CFG = window.BIS_CONFIG;
  if (!db && CFG && CFG.supabaseUrl && CFG.supabaseAnonKey) {
    $('#app').innerHTML = `<p class="boot">BI's PLAN에 연결하는 중…</p>`;
    try {
      if (!window.supabase) await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js');
      let base = String(CFG.supabaseUrl).trim(); try { base = new URL(base).origin; } catch (e) {}
      S.sbBase = base; S.sbKey = String(CFG.supabaseAnonKey).trim();
      S.db = supaDB(window.supabase.createClient(base, S.sbKey, { auth: { persistSession: false, storageKey: 'bis-anon' } }));
      S.web = true;
      S.pid = LS.get('bisplan-pid', '') || ('p' + Math.random().toString(36).slice(2, 12));
      LS.set('bisplan-pid', S.pid);
    } catch (e) { console.error(e); S.db = null; }
  }
  if (S.web) { /* Supabase 연결됨 */ }
  else if (db) {
    S.db = db;
    let id = null; try { id = user ? await user.id() : null; } catch (e) {}
    S.pid = id ? String(id).replace(/[^A-Za-z0-9_\-.~:@+]/g, '_').slice(0, 120) : LS.get('bisplan-pid', '') || ('p' + Math.random().toString(36).slice(2, 12));
    LS.set('bisplan-pid', S.pid);
    if (!S.name && user) { try { const me = await user.me(); if (me && me.name) S.name = String(me.name).slice(0, 12); } catch (e) {} }
  } else {
    S.db = mockDB(); S.mock = true;
    let pid = ''; try { pid = sessionStorage.getItem('bisplan-pid') || ''; } catch (e) {}
    if (!pid) { pid = 'p' + Math.random().toString(36).slice(2, 12); try { sessionStorage.setItem('bisplan-pid', pid); } catch (e) {} }
    S.pid = pid;
  }
  const m = /^#room-([A-Z]{4})$/.exec(location.hash);
  goLobby();
  if (location.hash === '#admin') goAdmin();
  else if (m) { if (S.name) enterRoom(m[1]); else { const j = $('#jcode'); if (j) j.value = m[1]; toast('닉네임을 입력하고 입장을 눌러 주세요.'); } }
};
})();
