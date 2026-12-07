/* 단어 탑: 흩어진 글자 블록을 모두 써서 주제 단어 N개를 쌓기 */
(function(){
const { h } = BIS;
/* 난이도: 하 / 중 / 상 — 단어 수(인원 기준), 최소 글자 수, 제한 시간 */
const CFG = [
  { add: 0, lo: 3, hi: 8, minLen: 2, limit: 300000 },
  { add: 1, lo: 4, hi: 9, minLen: 3, limit: 270000 },
  { add: 2, lo: 5, hi: 10, minLen: 3, limit: 240000 }
];
const RAW = {
  '과일': '사과 바나나 딸기 포도 수박 참외 복숭아 자두 키위 망고 레몬 체리 멜론 파인애플 블루베리 오렌지 석류 앵두 대추 무화과 살구 홍시 유자 자몽 라임 코코넛 두리안 리치 감귤 한라봉 산딸기 머루 다래 모과',
  '동물': '호랑이 사자 코끼리 기린 원숭이 토끼 거북이 고양이 강아지 여우 늑대 다람쥐 펭귄 하마 코뿔소 고래 돌고래 판다 얼룩말 캥거루 너구리 사슴 오리 돼지 염소 낙타 수달 고슴도치 부엉이 독수리 고릴라 악어 표범 치타 두더지 비버',
  '나라': '한국 일본 중국 미국 영국 독일 프랑스 캐나다 호주 인도 태국 베트남 브라질 멕시코 이탈리아 스페인 러시아 이집트 스위스 핀란드 노르웨이 스웨덴 칠레 페루 몽골 필리핀 그리스 덴마크 네덜란드 케냐 쿠바 튀르키예 대만 포르투갈 이란',
  '직업': '의사 간호사 교사 경찰관 소방관 요리사 기자 변호사 판사 화가 가수 배우 작가 농부 어부 군인 약사 목수 미용사 조종사 디자이너 개발자 회계사 건축가 사진가 은행원 승무원 통역사 제빵사 운동선수 집배원 바리스타 마술사 선장',
  '음식': '김치 비빔밥 불고기 떡볶이 김밥 라면 냉면 짜장면 짬뽕 만두 갈비 삼겹살 순대 잡채 된장국 미역국 피자 햄버거 스파게티 카레 초밥 우동 돈가스 떡국 국수 샌드위치 볶음밥 팥빙수 순두부 김치찌개 칼국수 족발 비빔국수 호떡 붕어빵',
  '스포츠': '축구 야구 농구 배구 테니스 탁구 골프 수영 태권도 유도 검도 펜싱 양궁 사격 볼링 스키 승마 레슬링 복싱 씨름 핸드볼 배드민턴 마라톤 럭비 하키 컬링 체조 조정 카누 서핑 스케이트 역도',
  '탈것': '자동차 버스 기차 지하철 비행기 자전거 오토바이 택시 트럭 요트 킥보드 유모차 열기구 잠수함 구급차 소방차 경찰차 마차 썰매 로켓 케이블카 트랙터 스쿠터 여객선 보트 리무진 모노레일 우주선 전철 기구 굴착기',
  '악기': '피아노 기타 바이올린 첼로 드럼 플루트 하프 트럼펫 색소폰 가야금 거문고 장구 꽹과리 단소 대금 해금 오카리나 하모니카 실로폰 탬버린 우쿨렐레 아코디언 클라리넷 오보에 트롬본 비올라 피리 징 소고 캐스터네츠'
};
const CATS = {};
for (const k in RAW) CATS[k] = Array.from(new Set(RAW[k].split(/\s+/).filter(w => { const n = Array.from(w).length; return n >= 2 && n <= 4; })));
const clean = s => String(s || '').replace(/[^가-힣]/g, '');

if (typeof document !== 'undefined') document.head.insertAdjacentHTML('beforeend', `<style>
.g-wordtower .wt-cols{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;align-items:start}
@media(max-width:760px){.g-wordtower .wt-cols{grid-template-columns:minmax(0,1fr)}}
.g-wordtower .wt-table{background:#fff;border-radius:16px;box-shadow:var(--sh1);padding:20px}
.g-wordtower .wt-tiles{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:6px 0 4px}
.g-wordtower .wt-blk,.g-wordtower .wt-tile{position:relative;display:inline-grid;place-items:center;width:52px;height:52px;border-radius:7px;
  background:linear-gradient(135deg,#f0d3a3 0%,#e2b77c 55%,#d4a064 100%);color:#5a3510;font:700 23px/1 Inter,"Noto Sans KR",sans-serif;
  border:0;box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -4px 0 rgba(110,62,18,.35),inset 0 0 0 1px rgba(110,62,18,.35),0 3px 6px rgba(0,0,0,.18);
  text-shadow:0 1px 0 rgba(255,255,255,.45);padding:0;cursor:pointer;transition:transform .12s,opacity .15s}
.g-wordtower .wt-blk::after,.g-wordtower .wt-tile::after{content:"";position:absolute;inset:5px;border-radius:4px;border:1.5px solid rgba(110,62,18,.22);pointer-events:none}
.g-wordtower .wt-tile:hover:not(:disabled){transform:translateY(-3px)}
.g-wordtower .wt-tile.used{opacity:.22;box-shadow:inset 0 0 0 1px rgba(110,62,18,.35);cursor:default}
.g-wordtower .wt-form{margin-top:16px}
.g-wordtower .wt-log{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:4px;font-size:14px;line-height:20px}
.g-wordtower .wt-log .no{color:var(--bad)}.g-wordtower .wt-log .yes{color:var(--ok)}
.g-wordtower .wt-tower{display:grid;justify-items:center;gap:6px;padding:8px 4px 0}
.g-wordtower .wt-floor{display:flex;align-items:center;gap:6px;min-height:52px}
.g-wordtower .wt-floor .wt-blk{width:46px;height:46px;font-size:20px;cursor:default}
.g-wordtower .wt-floor.empty{width:min(100%,220px);border:2px dashed #c9c9c9;border-radius:8px;justify-content:center;color:#afafaf;font-size:13px}
.g-wordtower .wt-x{width:32px;height:32px;min-height:32px;padding:0;border-radius:50%;font-size:16px;line-height:1}
.g-wordtower .wt-by{font-size:12px;color:var(--mut);min-width:3em}
.g-wordtower .wt-base{width:min(100%,320px);height:16px;border-radius:4px;background:linear-gradient(#6b6b6b,#2b2b2b);box-shadow:0 8px 12px -6px rgba(0,0,0,.4);margin-top:4px}

.g-wordtower .wt-log li{display:flex;gap:6px;align-items:center}
.g-wordtower .wt-log i{font-size:18px}
.g-wordtower .wt-by{display:inline-flex;justify-content:flex-end}
.g-wordtower .wt-end{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px;margin-top:16px}
.g-wordtower .wt-end h3{font-size:18px;margin-bottom:8px;display:flex;gap:6px;align-items:center}
.g-wordtower .wt-row{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}
.g-wordtower .wt-row .wt-blk{width:40px;height:40px;font-size:18px;cursor:default}
.g-wordtower .wt-cat{display:inline-flex;gap:6px;align-items:center}
</style>`);
const AV = (p, z) => h.avatar ? h.avatar(p, z || 22) : '';
let confGid = null;

function usedSet(st) { const u = new Set(); for (const w of st.words) for (const id of w.ids) u.add(id); return u; }

BIS.reg('wordtower', {
  name: '단어 탑', cat: 'coop', tag: '팀 단어 조합', min: 2, time: '4~5분', coop: true,
  diffs: ['인원수 단어 · 5분', '+1단어·긴 단어·4분반', '+2단어·긴 단어·4분'], noChat: false,
  blurb: '흩어진 글자 블록을 남김없이 써서 주제 단어로 탑을 쌓아라.',
  icon: `<svg viewBox="0 0 64 64"><rect x="8" y="40" width="48" height="6" rx="2" fill="#222"/><rect x="12" y="24" width="18" height="16" rx="3" fill="#e2b77c" stroke="#8a5a2b"/><rect x="32" y="24" width="18" height="16" rx="3" fill="#d4a064" stroke="#8a5a2b"/><rect x="22" y="8" width="18" height="16" rx="3" fill="#f0d3a3" stroke="#8a5a2b"/></svg>`,
  art: `<svg viewBox="0 0 400 300"><defs><linearGradient id="wtw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d3a3"/><stop offset=".6" stop-color="#e2b77c"/><stop offset="1" stop-color="#cf9a5c"/></linearGradient></defs><rect width="400" height="300" fill="#efefef"/><ellipse cx="200" cy="262" rx="140" ry="12" fill="#000" opacity=".14"/><rect x="80" y="240" width="240" height="18" rx="4" fill="#2b2b2b"/>${[[96,186],[156,186],[216,186],[126,132],[186,132],[246,186],[156,78]].map(([x,y],i)=>`<g transform="translate(${x} ${y})"><rect width="54" height="54" rx="7" fill="url(#wtw)" stroke="#8a5a2b" stroke-width="2"/><rect x="6" y="6" width="42" height="42" rx="4" fill="none" stroke="#8a5a2b" stroke-opacity=".35" stroke-width="2"/><path d="M4 4 H50" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>${i===6?'':`<rect x="18" y="${i%2?20:16}" width="18" height="${i%2?14:22}" rx="2" fill="#8a5a2b" opacity=".55"/>`}</g>`).join('')}<g transform="translate(300 120) rotate(14)"><rect width="54" height="54" rx="7" fill="url(#wtw)" stroke="#8a5a2b" stroke-width="2"/><rect x="18" y="16" width="18" height="22" rx="2" fill="#8a5a2b" opacity=".55"/></g></svg>`,
  rules: [
    '주제(예: 과일) 하나와, 단어 여러 개를 글자 하나씩 쪼개 섞은 블록이 나와요. 단어 수는 인원수와 난이도에 따라 정해져요.',
    '누구나 주제에 맞는 단어를 입력해 탑에 쌓을 수 있어요. 남은 블록으로 만들 수 있는 단어여야 해요.',
    '원래 정답 단어가 아니어도 주제 목록에 있는 단어라면 인정돼요.',
    '쌓은 단어는 누구나 빼서 블록을 되돌릴 수 있어요. 채팅으로 작전을 짜세요.',
    '제한 시간 안에 블록을 모두 써서 정확히 그 개수만큼 단어를 쌓으면 성공!'
  ],
  init(order, now, R) {
    const cf = h.byDiff(R, CFG);
    const N = h.clamp(order.length + cf.add, cf.lo, cf.hi);
    const ok = k => CATS[k].filter(w => Array.from(w).length >= cf.minLen);
    const cats = Object.keys(CATS).filter(k => ok(k).length >= N + 4);
    const cat = h.pick(cats.length ? cats : Object.keys(CATS));
    const pool = ok(cat).length >= N ? ok(cat) : CATS[cat];
    const ans = h.shuffle(pool).slice(0, N);
    let id = 0; const blocks = [];
    for (const w of ans) for (const s of Array.from(w)) blocks.push({ id: id++, s });
    return { cat, N, ans, blocks: h.shuffle(blocks), words: [], log: [], seen: {}, limit: cf.limit, end: now + cf.limit, res: null };
  },
  timer(st) { return st.res ? null : st.end; },
  pending() { return []; },
  resolve(R, acts, present, now) {
    const st = R.st; if (st.res) return false;
    let ch = false;
    const list = Object.keys(acts).map(p => [p, acts[p]]).filter(([p, a]) => a && a.n > (st.seen[p] || 0)).sort((x, y) => x[1].n - y[1].n);
    const say = (p, w, ok, msg) => { st.log.unshift({ p, w, ok, msg }); st.log = st.log.slice(0, 8); };
    for (const [p, a] of list) {
      st.seen[p] = a.n; ch = true;
      if (!R.order.includes(p)) continue;
      if (a.rm != null) {
        const k = a.rm | 0, x = st.words[k];
        if (x && x.w === a.w) { st.words.splice(k, 1); say(p, x.w, true, '탑에서 뺐어요'); }
        continue;
      }
      const w = clean(a.w); if (!w) continue;
      if (st.words.length >= st.N) { say(p, w, false, `이미 ${st.N}개를 다 쌓았어요. 단어를 빼고 다시 해 보세요`); continue; }
      if (!CATS[st.cat].includes(w)) { say(p, w, false, `'${st.cat}' 단어 목록에 없어요`); continue; }
      if (st.words.some(x => x.w === w)) { say(p, w, false, '이미 쌓은 단어예요'); continue; }
      const used = usedSet(st), ids = [];
      let okAll = true;
      for (const s of Array.from(w)) {
        const b = st.blocks.find(b => b.s === s && !used.has(b.id) && !ids.includes(b.id));
        if (!b) { okAll = false; break; }
        ids.push(b.id);
      }
      if (!okAll) { say(p, w, false, '남은 블록으로 만들 수 없어요'); continue; }
      st.words.push({ w, by: p, ids }); say(p, w, true, '쌓았어요');
    }
    if (st.words.length === st.N && usedSet(st).size === st.blocks.length) { st.res = 'ok'; R.phase = 'end'; return true; }
    if (now >= st.end) { st.res = 'fail'; R.phase = 'end'; return true; }
    return ch;
  },
  coopResult(R) {
    const st = R.st || {};
    if (st.res === 'ok') return { ok: true, text: `'${st.cat}' 단어 ${st.N}개로 탑을 완성했어요: ${st.words.map(x => x.w).join(', ')}` };
    return { ok: false, text: `시간이 다 됐어요. 준비된 답: ${(st.ans || []).join(', ')}` };
  },
  view(c) {
    const st = c.st, used = usedSet(st), left = st.blocks.length - used.size;
    let out = `<div class="phase"><h2 class="wt-cat"><i class="ph ph-tag"></i> ${h.esc(st.cat)}</h2><div class="row"><span class="pill"><i class="ph ph-cube"></i> ${left}</span><span class="pill"><i class="ph ph-stack"></i> ${st.words.length} / ${st.N}</span>${h.timer(st.end, st.limit)}</div></div>`;
    out += `<div class="wt-cols"><div class="wt-table"><div class="wt-tiles">${st.blocks.map(b => `<button class="wt-tile${used.has(b.id) ? ' used' : ''}" data-act="wordtower-tile" data-s="${h.esc(b.s)}" ${used.has(b.id) || !c.inGame ? 'disabled' : ''}>${h.esc(b.s)}</button>`).join('')}</div>`;
    if (c.inGame) out += `<form data-form="wordtower-sub" class="inrow wt-form"><input id="wt-in" maxlength="8" autocomplete="off" placeholder="${h.esc(st.cat)} 단어"><button class="btn ghost" type="button" data-act="wordtower-clr" aria-label="입력 지우기"><i class="ph ph-eraser"></i></button><button class="btn pri"><i class="ph ph-stack-plus"></i> 쌓기</button></form>`;
    else out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
    if (!left && st.words.length !== st.N) out += `<p class="banner bad pop"><i class="ph ph-warning"></i> 단어가 ${st.N}개가 아니에요</p>`;
    out += `<ul class="wt-log">${st.log.slice(0, 4).map((x, j) => `<li class="${j ? '' : 'pop'}"><i class="${x.ok ? 'ph-fill ph-check-circle yes' : 'ph-fill ph-x-circle no'}"></i>${AV(x.p, 20)}<b>${h.esc(x.w)}</b> <span class="${x.ok ? 'yes' : 'no'} sm">${h.esc(x.msg)}</span></li>`).join('')}</ul></div>`;
    let floors = '';
    for (let i = st.N - 1; i >= 0; i--) {
      const x = st.words[i];
      floors += x ? `<div class="wt-floor${i === st.words.length - 1 ? ' pop' : ''}"><span class="wt-by" title="${h.esc(c.nm(x.by))}">${AV(x.by, 26)}</span>${Array.from(x.w).map(s => `<span class="wt-blk">${h.esc(s)}</span>`).join('')}${c.inGame ? `<button class="btn ghost wt-x" data-act="wordtower-rm" data-i="${i}" data-w="${h.esc(x.w)}" aria-label="${h.esc(x.w)} 빼기">×</button>` : ''}</div>`
        : `<div class="wt-floor empty">${i + 1}층</div>`;
    }
    out += `<div class="wt-table"><div class="phase" style="margin:0"><h3 style="font-size:18px"><i class="ph ph-castle-turret"></i> 우리 탑</h3></div><div class="wt-tower">${floors}<div class="wt-base"></div></div></div></div>`;
    return out;
  },
  endView(c) {
    const st = c.st; if (!st) return '';
    if (st.res === 'ok' && confGid !== c.R.gid) { confGid = c.R.gid; if (h.confetti) setTimeout(() => h.confetti(), 60); }
    const row = (w, d) => `<div class="wt-row flip" style="animation-delay:${d}ms">${Array.from(w).map(s => `<span class="wt-blk">${h.esc(s)}</span>`).join('')}</div>`;
    const mine = st.words.length ? `<div class="wt-table"><h3><i class="ph ph-castle-turret"></i> 우리 탑</h3><div class="wt-tower">${st.words.slice().reverse().map((x, j) => `<div class="wt-floor">${AV(x.by, 24)}${row(x.w, j * 80)}</div>`).join('')}<div class="wt-base"></div></div></div>` : '';
    return `<div class="wt-end">${mine}<div class="wt-table"><h3><i class="ph ph-lightbulb"></i> 준비된 답 · ${h.esc(st.cat)}</h3><div class="wt-tower">${st.ans.map((w, j) => row(w, j * 80)).join('')}<div class="wt-base"></div></div></div></div>`;
  },
  acts: {
    'wordtower-tile': (el) => { const i = document.getElementById('wt-in'); if (!i) return; i.value = (i.value + el.dataset.s).slice(0, 8); i.focus(); },
    'wordtower-clr': () => { const i = document.getElementById('wt-in'); if (i) { i.value = ''; i.focus(); } },
    'wordtower-rm': (el, c) => { if (!c.inGame) return; h.act({ rm: +el.dataset.i, w: el.dataset.w }); }
  },
  forms: {
    'wordtower-sub': (f, c) => {
      if (!c.inGame) return;
      const i = document.getElementById('wt-in'), w = clean(i && i.value);
      if (!w) { h.toast('단어를 입력해 주세요.'); return; }
      h.act({ w }); i.value = '';
    }
  }
});
/* 개인 기여도: 상태에서 매번 다시 계산 (멱등) */
(function () {
  const G = BIS.games['wordtower'], r0 = G.resolve;
  G.unit = '블록';
  G.resolve = function (R, acts, present, now) {
    const ch = r0.call(this, R, acts, present, now);
    if (ch && R.st) {
      const st = R.st, sc = {};
    for (const x of st.words) sc[x.by] = (sc[x.by] || 0) + x.ids.length;
      R.score = R.score || {};
      for (const p of R.order || []) R.score[p] = Math.max(0, sc[p] || 0);
    }
    return ch;
  };
})();
})();
