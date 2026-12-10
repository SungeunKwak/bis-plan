/* 히든 워드: 설명하는 사람이 힌트를 주고 나머지가 단어를 맞힌다 */
(function(){
const { h } = BIS;
const WORDS = (
  '김치찌개 떡볶이 비빔밥 짜장면 라면 김밥 치킨 피자 햄버거 삼겹살 냉면 만두 초밥 아이스크림 케이크 수박 바나나 딸기 사과 귤 ' +
  '커피 우유 호떡 붕어빵 팥빙수 도넛 샌드위치 계란말이 된장찌개 떡국 ' +
  '고양이 강아지 호랑이 사자 코끼리 기린 펭귄 토끼 거북이 다람쥐 판다 원숭이 돌고래 고래 상어 문어 오징어 닭 돼지 젖소 ' +
  '부엉이 앵무새 개구리 나비 꿀벌 모기 낙타 하마 캥거루 고슴도치 ' +
  '우산 안경 손목시계 가방 지갑 열쇠 휴대폰 이어폰 노트북 냉장고 세탁기 선풍기 에어컨 텔레비전 리모컨 칫솔 치약 수건 거울 베개 ' +
  '이불 의자 책상 연필 지우개 가위 달력 손전등 화분 머그컵 젓가락 숟가락 냄비 프라이팬 전자레인지 ' +
  '학교 병원 공항 지하철 도서관 영화관 놀이공원 편의점 수영장 바다 캠핑장 동물원 박물관 시장 찜질방 노래방 카페 은행 우체국 경찰서 ' +
  '소방서 헬스장 미용실 빵집 주차장 ' +
  '회의 출근 퇴근 야근 회식 월급 보고서 엑셀 프린터 명함 사원증 엘리베이터 커피머신 화이트보드 메신저 휴가 점심시간 마감 발표 결재 ' +
  '택배 슬리퍼 모니터 키보드 마우스 ' +
  '자전거 자동차 비행기 기차 버스 택시 로켓 잠수함 무지개 눈사람 크리스마스 생일 결혼식 졸업식 소풍 태풍 번개 보름달 해바라기 장미 ' +
  '벚꽃 단풍 축구 야구 농구 줄넘기 피아노 드럼 마술 유령 로봇 공룡 산타클로스 풍선 불꽃놀이 사진 일기장 그네 미끄럼틀 썰매 ' +
  '눈썹 손톱 하품 재채기 딸꾹질 낮잠 알람 신호등 횡단보도'
).split(' ').filter(Boolean);
const MID = ('세뱃돈 김장 소개팅 이사 출장 면접 반창고 체온계 분리수거 가습기 정수기 청소기 자판기 영수증 신용카드 비밀번호 와이파이 충전기 이모티콘 댓글 셀카 단톡방 자막 인테리어 택배기사 배달 포장마차 야시장 캠핑카 텐트 모닥불 등산 낚시 볼링 탁구 배드민턴 스케이트 번지점프 롤러코스터 회전목마 관람차 마라톤 줄다리기 숨바꼭질 가위바위보 윷놀이 제기차기 연날리기 팽이 퍼즐 체스 바둑 오케스트라 지휘자 뮤지컬 오디션 시상식 레드카펫 기자회견 인터뷰 일기예보 뉴스 광고 쇼핑몰 백화점 할인 쿠폰 적금 대출 보험 세금 연말정산 승진 사직서 이력서 연봉협상 워크숍 재택근무 화상회의 출장비 법인카드 회의실 탕비실 거미줄 달팽이 지렁이 반딧불이 카멜레온 공작새 독수리 갈매기 해파리 불가사리 산호초 빙하 사막 오아시스 화산 지진 안개 이슬 노을 일출 은하수 별똥별 우주정거장 외계인 망원경 현미경 나침반 지구본 모래시계 돋보기').split(' ').filter(Boolean);
const HARD = ('질투 향수병 추억 후회 설렘 짝사랑 눈치 자존심 첫인상 고정관념 편견 양심 책임감 자유 평화 행운 운명 기적 민주주의 선거 인플레이션 경쟁 협상 타협 중력 광합성 메아리 그림자 착시 데자뷔 미신 징크스 핑계 잔소리 허세 월요병 번아웃 건망증 미루기 작심삼일 벼락치기 소확행 가성비 워라밸 꼰대 갑질 텃세 눈칫밥 향수 침묵 기다림 그리움 무관심 호기심 자신감 열등감 시차 반사 균형 대칭 진화 멸종 유행 전통 착각 오해 비밀 약속 거짓말 용서 배신 우정 첫사랑 이별 재회 고백 응원 칭찬 실수 습관 계획 마감일').split(' ').filter(Boolean);
/* 난이도: 제한 시간 · 차례당 패스 · 차례당 힌트 수 · 힌트 글자 수 · 단어 묶음 (-1 = 제한 없음) */
const CFG = [
  { ms: 70000, pass: -1, hints: -1, hlen: 80, pool: 'e' },
  { ms: 60000, pass: 3, hints: 8, hlen: 30, pool: 'em' },
  { ms: 50000, pass: 1, hints: 5, hlen: 15, pool: 'mh' }
];
const cfgOf = st => (st && st.cfg) || CFG[0];
const poolOf = k => Array.from(new Set([].concat(k.includes('e') ? WORDS : [], k.includes('m') ? MID : [], k.includes('h') ? HARD : [])));

const tm = (ts, ms) => h.timer ? h.timer(ts, ms) : `${h.until(ts)}초`;
const av = (p, z) => h.avatar ? h.avatar(p, z || 28) : '';
/* 카드 뒷면: 물음표 말풍선 무늬 */
const BACK = `<svg viewBox="0 0 120 80" class="g-wd-bk" aria-hidden="true"><defs><linearGradient id="wdG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#0c0c0c"/></linearGradient></defs>
  <rect x="34" y="14" width="52" height="38" rx="12" fill="url(#wdG)" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><polygon points="46,52 56,52 44,64" fill="#fff" fill-opacity=".5"/>
  <path d="M53 27a7 7 0 1 1 9 7c-2 1-2 3-2 5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="45" r="2.6" fill="#fff"/></svg>`;
document.head.insertAdjacentHTML('beforeend', `<style>
.g-word .g-wd-table{background:linear-gradient(#f6f6f6,#ececec);border-radius:16px;padding:20px 14px;display:grid;justify-items:center;gap:14px}
.g-word .g-wd-card{position:relative;width:min(100%,300px);aspect-ratio:3/2;border-radius:16px;background:#fff;box-shadow:var(--sh1),0 0 0 1px #ddd;display:grid;place-items:center;padding:16px;text-align:center}
.g-word .g-wd-card::before{content:"";position:absolute;inset:8px;border-radius:10px;border:2px solid #000}
.g-word .g-wd-card::after{content:"";position:absolute;left:16px;top:16px;right:16px;bottom:16px;border-radius:6px;background:radial-gradient(circle at 6px 6px,#e63946 5px,transparent 6px),radial-gradient(circle at calc(100% - 6px) calc(100% - 6px),#e63946 5px,transparent 6px)}
.g-word .g-wd-card b{position:relative;font:700 clamp(30px,8vw,44px)/1.1 Inter,"Noto Sans KR",sans-serif;overflow-wrap:anywhere}
.g-word .g-wd-card.back{background:#111;box-shadow:var(--sh1)}
.g-word .g-wd-card.back::before{border-color:#fff3;background:repeating-linear-gradient(45deg,#ffffff10 0 8px,transparent 8px 16px)}
.g-word .g-wd-card.back::after{display:none}
.g-word .g-wd-card.back b{color:#fff;font-size:56px}
.g-word .g-wd-feed{list-style:none;margin:16px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}
.g-word .g-wd-feed li{max-width:85%;padding:8px 14px;border-radius:18px 18px 18px 4px;background:var(--card);font-size:15px;overflow-wrap:anywhere;align-self:flex-start}
.g-word .g-wd-feed li small{display:block;font-size:11px;font-weight:700;color:var(--mut)}
.g-word .g-wd-feed li.hint{align-self:flex-end;border-radius:18px 18px 4px 18px;background:#000;color:#fff}
.g-word .g-wd-feed li.hint small{color:#bbb}
.g-word .g-wd-feed li.ok{align-self:center;border-radius:999px;background:var(--okbg);color:var(--ok);font-weight:700}
.g-word .g-wd-feed li.pass,.g-word .g-wd-feed li.time{align-self:center;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1px var(--line);font-size:14px}
.g-word .g-wd-ctl{width:100%;max-width:460px}
.g-word .g-wd-bk{width:70%;height:auto;position:relative}
.g-word .g-wd-turns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:12px}
.g-word .g-wd-turns span{position:relative;display:inline-grid;place-items:center;border-radius:50%;padding:2px}
.g-word .g-wd-turns span.c{box-shadow:0 0 0 3px #000}
.g-word .g-wd-turns span.d{opacity:.4}
.g-word .g-wd-turns span.d::after{content:"";position:absolute;right:-2px;bottom:-2px;width:12px;height:12px;border-radius:50%;background:#1f7a3a;box-shadow:0 0 0 2px #fff}
.g-word .g-wd-feed li.row2{display:flex;gap:8px;align-items:flex-end;background:none;padding:0;max-width:90%}
.g-word .g-wd-feed li.row2 .bb{padding:8px 14px;border-radius:18px 18px 18px 4px;background:var(--card)}
.g-word .g-wd-feed li .ph,.g-word .g-wd-feed li .ph-fill{font-size:18px;vertical-align:-3px;margin-right:4px}
.g-word .g-wd-ex{display:flex;align-items:center;gap:8px;font-weight:700}
.g-word .g-wd-words{display:flex;flex-wrap:wrap;gap:8px}
.g-word .g-wd-wc{display:flex;align-items:center;gap:8px;padding:8px 12px 8px 8px;border-radius:12px;background:#fff;box-shadow:0 0 0 1px var(--line),0 2px 0 var(--line)}
.g-word .g-wd-wc b{font-size:15px}.g-word .g-wd-wc .ph,.g-word .g-wd-wc .ph-fill{font-size:18px}
</style>`);
const ART = `<svg viewBox="0 0 400 300"><rect width="400" height="300" fill="#f3f3f3"/><ellipse cx="190" cy="250" rx="120" ry="14" fill="#000" opacity=".1"/>
<g transform="rotate(-6 170 160)"><rect x="80" y="80" width="180" height="150" rx="18" fill="#111"/><rect x="92" y="92" width="156" height="126" rx="10" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/></g>
<g transform="rotate(5 210 150)"><rect x="120" y="70" width="180" height="150" rx="18" fill="#fff" stroke="#ddd"/><rect x="132" y="82" width="156" height="126" rx="10" fill="none" stroke="#000" stroke-width="3"/><rect x="160" y="132" width="100" height="16" rx="8" fill="#000"/><circle cx="146" cy="96" r="6" fill="#e63946"/><circle cx="274" cy="194" r="6" fill="#e63946"/></g>
<path d="M272 40h90a16 16 0 0 1 16 16v34a16 16 0 0 1-16 16h-60l-22 18 4-18h-12a16 16 0 0 1-16-16V56a16 16 0 0 1 16-16z" fill="#1d4ed8"/><circle cx="296" cy="73" r="6" fill="#fff"/><circle cx="317" cy="73" r="6" fill="#fff"/><circle cx="338" cy="73" r="6" fill="#fff"/>
<path d="M40 200h60a14 14 0 0 1 14 14v22a14 14 0 0 1-14 14H64l-16 14 2-14h-10a14 14 0 0 1-14-14v-22a14 14 0 0 1 14-14z" fill="#ffd400"/></svg>`;

/* 튜토리얼 봇: 단어를 직접 쓰지 않는 간단한 힌트 */
const CATS = [['고양이', '먹는 거예요'], ['우산', '동물이에요'], ['학교', '집에서 쓰는 물건이에요'], ['회의', '장소예요'], ['자전거', '회사에서 자주 만나요'], [null, '일상에서 볼 수 있어요']];
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = ch => { const x = ch.charCodeAt(0) - 0xac00; return x >= 0 && x < 11172 ? CHO[Math.floor(x / 588)] : ch; };
function catOf(w) {
  const i = WORDS.indexOf(w);
  if (i < 0) return HARD.includes(w) ? '눈에 보이지 않는 말이에요' : '생활 속 활동이나 물건이에요';
  for (const [k, t] of CATS) if (k === null || i < WORDS.indexOf(k)) return t;
}
function botHints(w) {
  const a = Array.from(w);
  return [catOf(w), `${a.length}글자예요`, `첫 글자 초성은 ${cho(a[0])}`, `마지막 글자 초성은 ${cho(a[a.length - 1])}`].filter(t => !h.norm(t).includes(h.norm(w)));
}
/* 지금 단어에 대해 나온 힌트·추측 (마지막 정답/패스/시간 끝 뒤부터) */
function sinceWord(st) { const f = st.feed || []; let i = f.length; while (i > 0 && (f[i - 1].k === 'hint' || f[i - 1].k === 'guess')) i--; return f.slice(i); }
const WBOT = {};
function feed(st, e) { st.feed.push(e); if (st.feed.length > 12) st.feed = st.feed.slice(-12); }
function nextWord(st) { st.wi = (st.wi + 1) % st.words.length; }
function skipAbsent(R, present) {
  const st = R.st;
  while (st.ti < st.turns.length && !present.has(st.turns[st.ti])) st.ti++;
  if (st.ti >= st.turns.length) { R.phase = 'end'; return; }
}
function endTurn(R, present, why) {
  const st = R.st, w = st.words[st.wi];
  feed(st, { k: 'time', w, why });
  st.hist.push({ ti: st.ti, p: st.turns[st.ti], w, by: null, pass: false, time: true });
  nextWord(st);
  st.ti++; st.phase = 'ready'; st.endAt = 0;
  skipAbsent(R, present);
}

BIS.reg('word', {
  name: '히든 워드', cat: 'solo', tag: '설명 · 눈치', min: 3, time: '약 15분', noChat: true,
  blurb: '단어를 직접 말하지 않고 설명하라. 맞히면 설명한 사람도 맞힌 사람도 1점.',
  diffs: ['70초 · 쉬운 단어', '60초 · 패스3 · 힌트8', '50초 · 패스1 · 추상어'],
  art: ART,
  icon: `<svg viewBox="0 0 64 64"><rect x="6" y="10" width="40" height="28" rx="8" fill="#000"/><polygon points="14,38 24,38 14,48" fill="#000"/><circle cx="18" cy="24" r="3" fill="#fff"/><circle cx="26" cy="24" r="3" fill="#fff"/><circle cx="34" cy="24" r="3" fill="#fff"/><rect x="26" y="34" width="32" height="20" rx="6" fill="#ffd400"/><rect x="34" y="42" width="16" height="4" rx="2" fill="#1b1b1f"/></svg>`,
  rules: [
    '한 사람씩 돌아가며 설명하는 사람이 돼요. 내 차례에 "시작"을 누르면 시간이 흘러요(하 70초, 중 60초, 상 50초).',
    '설명하는 사람만 단어를 볼 수 있어요. 단어가 들어간 힌트는 보낼 수 없어요. 너무 어려우면 "패스"로 다음 단어로 넘어가요.',
    '중·상에서는 차례마다 패스와 힌트 횟수, 힌트 글자 수가 정해져 있어요(중 패스 3·힌트 8개, 상 패스 1·힌트 5개). 상은 추상적인 단어가 많이 나와요.',
    '나머지는 정답을 입력해요. 맞히면 맞힌 사람 +1점, 설명한 사람도 +1점이고 바로 다음 단어가 나와요.',
    '같은 공간에 있다면 힌트를 말로 설명해도 돼요(단어 자체는 금지). 맞히는 사람은 화면에 입력해야 점수가 나요.',
    '모두 한 번씩 설명하면 끝나요.'
  ],
  init(order, now, R) {
    const cfg = h.byDiff(R, CFG);
    return { cfg, cnt: { pass: 0, hint: 0 }, words: h.shuffle(poolOf(cfg.pool)), wi: 0, turns: order.slice(), ti: 0, phase: 'ready', endAt: 0, feed: [], seen: {}, fb: {}, hist: [] };
  },
  timer(st) { return st && st.phase === 'go' ? st.endAt : null; },
  pending(c) { const st = c.st; return st.phase === 'ready' && st.turns[st.ti] && c.present.has(st.turns[st.ti]) ? [st.turns[st.ti]] : []; },
  resolve(R, acts, present, now) {
    const st = R.st;
    let ch = false;
    const ex0 = st.turns[st.ti];
    if (!present.has(ex0)) {
      if (st.phase === 'go') endTurn(R, present, 'left'); else skipAbsent(R, present);
      return true;
    }
    const ex = ex0;
    if (st.phase === 'ready') {
      const a = acts[ex];
      if (a && a.start && a.ti === st.ti && a.n > (st.seen[ex] || 0)) {
        st.seen[ex] = a.n; st.phase = 'go'; st.endAt = now + cfgOf(st).ms; st.feed = []; st.cnt = { pass: 0, hint: 0 };
        return true;
      }
      return false;
    }
    if (now >= st.endAt) { endTurn(R, present, 'time'); return true; }
    const fresh = R.order.filter(p => present.has(p)).map(p => [p, acts[p]])
      .filter(([p, a]) => a && a.ti === st.ti && a.n > (st.seen[p] || 0)).sort((x, y) => x[1].at - y[1].at);
    for (const [p, a] of fresh) {
      st.seen[p] = a.n; ch = true;
      const w = st.words[st.wi];
      if (p === ex) {
        const cf = cfgOf(st), cnt = st.cnt || (st.cnt = { pass: 0, hint: 0 });
        if (a.pass) {
          if (cf.pass >= 0 && cnt.pass >= cf.pass) { st.fb[ex] = { ti: st.ti, n: a.n, msg: '이번 차례 패스를 모두 썼어요.' }; continue; }
          cnt.pass++;
          feed(st, { k: 'pass', w });
          st.hist.push({ ti: st.ti, p: ex, w, by: null, pass: true });
          nextWord(st);
        } else if (typeof a.hint === 'string') {
          const t = a.hint.trim().slice(0, cf.hlen); if (!t) continue;
          if (cf.hints >= 0 && cnt.hint >= cf.hints) { st.fb[ex] = { ti: st.ti, n: a.n, msg: '이번 차례 힌트를 모두 썼어요. 말로 설명하거나 패스하세요.' }; continue; }
          if (h.norm(t).includes(h.norm(w))) { st.fb[ex] = { ti: st.ti, n: a.n, msg: '힌트에 정답 단어가 들어 있어서 보내지 않았어요.' }; continue; }
          cnt.hint++; feed(st, { k: 'hint', t });
        }
      } else if (typeof a.g === 'string') {
        const g = a.g.trim().slice(0, 40); if (!g) continue;
        if (h.norm(g) === h.norm(w)) {
          R.score[p] = (R.score[p] || 0) + 1;
          R.score[ex] = (R.score[ex] || 0) + 1;
          feed(st, { k: 'ok', p, ex, w });
          st.hist.push({ ti: st.ti, p: ex, w, by: p, pass: false });
          nextWord(st);
        } else feed(st, { k: 'guess', p, t: g });
      }
    }
    return ch;
  },
  mon(c) {
    const st = c.st, ex = st.turns[st.ti], go = st.phase === 'go', rows = {};
    const got = st.hist.filter(x => x.ti === st.ti && x.by);
    for (const p of c.order) {
      const n = got.filter(x => x.by === p).length;
      if (p === ex) rows[p] = { s: 'play', t: go ? `설명 중 · 맞힘 ${got.length}` : '시작 준비' };
      else if (!go) rows[p] = { s: 'wait', t: st.turns.indexOf(p) < st.ti ? '설명 끝' : '대기' };
      else rows[p] = n ? { s: 'ok', t: `정답 ${n}개` } : { s: 'play', t: '맞히는 중' };
    }
    return {
      head: `차례 ${Math.min(st.ti + 1, st.turns.length)} / ${st.turns.length} · ${c.nm(ex)} 설명`,
      until: go ? st.endAt : undefined, total: cfgOf(st).ms,
      note: go ? `이번 차례 맞힌 단어 ${got.length}개` : `${c.nm(ex)} 님이 시작하기를 기다려요`,
      rows,
      ctl: c.isHost ? `<button class="btn sm ghost" data-act="word-skip"><i class="ph ph-skip-forward"></i> 이 차례 넘기기</button>` : ''
    };
  },
  bot(c, pid) {
    const st = c.st, a = c.acts[pid], ex = st && st.turns[st.ti];
    if (!st || !ex || (a && a.ti === st.ti && a.n > (st.seen[pid] || 0))) return null; /* 보낸 행동이 아직 처리 전 */
    const key = `${c.R.gid}:${st.ti}:${pid}`, pl = WBOT[key] || (WBOT[key] = { rd: 0, due: 0, wi: -1, lastN: 0 });
    if (st.phase === 'ready') {
      if (ex !== pid) return null;
      if (!pl.rd) pl.rd = c.now + 1500 + h.rnd(2500);
      return c.now < pl.rd ? null : { ti: st.ti, start: true, _d: 300 };
    }
    const isEx = ex === pid, w = st.words[st.wi], cf = cfgOf(st), cnt = st.cnt || {};
    if (a && a.ti === st.ti && a.n !== pl.lastN) { pl.lastN = a.n; pl.due = c.now + (isEx ? 7000 + h.rnd(4000) : 6000 + h.rnd(6000)); }
    if (pl.wi !== st.wi) { pl.wi = st.wi; pl.due = Math.max(pl.due, c.now + (isEx ? 3000 + h.rnd(2000) : 9000 + h.rnd(7000))); }
    if (c.now < pl.due) return null;
    const cur = sinceWord(st), nh = cur.filter(e => e.k === 'hint').length;
    if (isEx) {
      const hs = botHints(w);
      if (nh < hs.length && (cf.hints < 0 || (cnt.hint || 0) < cf.hints)) return { ti: st.ti, hint: hs[nh], _d: 300 };
      if (cf.pass < 0 || (cnt.pass || 0) < cf.pass) return { ti: st.ti, pass: true, _d: 300 };
      return null;
    }
    if (cur.filter(e => e.k === 'guess' && e.p === pid).length >= 2 + nh) return null;
    if (Math.random() < [.1, .3, .5, .65, .8][Math.min(nh, 4)]) return { ti: st.ti, g: w, _d: 300 };
    const ct = catOf(w), same = st.words.filter(x => x !== w && catOf(x) === ct);
    return { ti: st.ti, g: h.pick(same.length ? same : st.words.filter(x => x !== w)), _d: 300 };
  },
  tip(c) {
    const st = c.st, ex = st.turns[st.ti];
    if (c.me === ex) return st.phase === 'ready' ? '내 차례예요. 시작을 누르면 단어가 보여요.' : '단어를 쓰지 말고 힌트로 설명하세요. 어려우면 패스!';
    return st.phase === 'ready' ? `${c.nm(ex)} 님이 설명을 시작하기를 기다려요.` : '힌트를 보고 떠오르는 단어를 입력해 맞혀 보세요.';
  },
  view(c) {
    const st = c.st, ex = st.turns[st.ti], isEx = c.me === ex;
    const done = st.hist.filter(x => x.ti === st.ti && x.by).length;
    const turns = `<div class="g-wd-turns">${st.turns.map((p, i) => `<span class="${i < st.ti ? 'd' : i === st.ti ? 'c' : ''}" title="${h.esc(c.nm(p))}">${av(p, 30) || `<i class="ph-fill ph-user-circle" style="font-size:30px"></i>`}</span>`).join('')}</div>`;
    let out = `<div class="phase"><h2><i class="ph ph-chat-circle-dots"></i> ${h.esc(c.nm(ex))} 설명</h2>
      ${st.phase === 'go' ? `<span class="row" style="gap:8px"><span class="pill">맞힘 ${done}</span>${tm(st.endAt, cfgOf(st).ms)}</span>` : '<span class="pill">대기</span>'}</div>`;
    out += turns + `<div class="g-wd-table"><div class="g-wd-ex">${av(ex, 32)}<span>${isEx ? '내가 설명해요' : h.esc(c.nm(ex)) + ' 님이 설명해요'}</span></div>`;
    if (st.phase === 'ready') {
      out += `<div class="g-wd-card back">${BACK}</div>`;
      out += isEx ? `<button class="btn pri lg" data-act="word-start"><i class="ph-fill ph-play"></i> 시작 (${cfgOf(st).ms / 1000}초)</button>` : `<p class="mut"><i class="ph ph-hourglass-medium"></i> 시작을 기다리는 중</p>`;
    } else if (isEx) {
      const fb = st.fb[c.me];
      out += `<div class="g-wd-card pop" aria-label="설명할 단어"><b>${h.esc(st.words[st.wi])}</b></div>`;
      if (fb && fb.ti === st.ti && fb.n === st.seen[c.me]) out += `<p class="banner bad pop" style="margin:0">${h.esc(fb.msg)}</p>`;
      out += `<div class="g-wd-ctl"><form data-form="word-hint" class="inrow" style="margin-top:0"><input id="word-hint-in" maxlength="${cfgOf(st).hlen}" autocomplete="off" placeholder="힌트 (말로 해도 돼요)"><button class="btn pri"><i class="ph ph-paper-plane-right"></i> 보내기</button></form>
        <div class="row gap" style="justify-content:center">${(() => { const cf = cfgOf(st), cn = st.cnt || {}; const pl = cf.pass < 0 ? -1 : Math.max(0, cf.pass - (cn.pass || 0)), hl = cf.hints < 0 ? -1 : Math.max(0, cf.hints - (cn.hint || 0)); return `${hl >= 0 ? `<span class="pill"><i class="ph ph-lightbulb"></i> 힌트 ${hl}</span>` : ''}<button class="btn" data-act="word-pass" ${pl === 0 ? 'disabled' : ''}><i class="ph ph-skip-forward"></i> 패스${pl >= 0 ? ` ${pl}` : ''}</button>`; })()}</div></div>`;
    } else {
      out += `<div class="g-wd-card back">${BACK}</div>`;
      out += c.inGame ? `<div class="g-wd-ctl"><form data-form="word-guess" class="inrow" style="margin-top:0"><input id="word-guess-in" maxlength="40" autocomplete="off" placeholder="정답 입력"><button class="btn pri"><i class="ph ph-check"></i> 맞히기</button></form></div>` : `<p class="mut"><i class="ph ph-eye"></i> 관전 중</p>`;
    }
    out += `</div>`;
    out += feedHTML(c);
    if (c.isHost) out += `<div class="row gap"><button class="btn sm ghost" data-act="word-skip"><i class="ph ph-skip-forward"></i> 이 차례 넘기기</button></div>`;
    return out;
  },
  onRender(c) {
    const st = c.st; if (!st) return;
    const last = st.hist[st.hist.length - 1];
    if (!last || !last.by || (last.by !== c.me && last.p !== c.me)) return;
    const k = 'wd' + st.hist.length; if (c.ui.cf === k) return; c.ui.cf = k;
    if (h.confetti) h.confetti();
  },
  endView(c) { return histHTML(c); },
  acts: {
    'word-start': (el, c) => { if (c.me === c.st.turns[c.st.ti]) h.act({ ti: c.st.ti, start: true }); },
    'word-pass': (el, c) => { if (c.me === c.st.turns[c.st.ti]) h.act({ ti: c.st.ti, pass: true }); },
    'word-skip': () => h.hostMut(r => {
      const st = r.st; if (!st) return false;
      const ps = new Set(r.order.filter(p => !(r.out || []).includes(p)));
      if (st.phase === 'go') endTurn(r, ps, 'skip');
      else { st.ti++; st.phase = 'ready'; if (st.ti >= st.turns.length) r.phase = 'end'; }
    })
  },
  forms: {
    'word-hint': (f, c) => { const i = f.querySelector('input'); const v = (i.value || '').trim(); if (!v) return; i.value = ''; h.act({ ti: c.st.ti, hint: v }); },
    'word-guess': (f, c) => { const i = f.querySelector('input'); const v = (i.value || '').trim(); if (!v || !c.inGame) return; i.value = ''; h.act({ ti: c.st.ti, g: v }); }
  }
});
function feedHTML(c) {
  const st = c.st; if (!st.feed.length) return '';
  return `<ul class="g-wd-feed">${st.feed.slice(-10).map((e, i, arr) => {
    const pop = i === arr.length - 1 ? ' pop' : '';
    if (e.k === 'hint') return `<li class="hint${pop}"><small><i class="ph ph-lightbulb"></i>힌트</small>${h.esc(e.t)}</li>`;
    if (e.k === 'guess') return `<li class="row2${pop}">${av(e.p, 26)}<span class="bb"><small>${h.esc(c.nm(e.p))}</small>${h.esc(e.t)}</span></li>`;
    if (e.k === 'ok') return `<li class="ok${pop}"><i class="ph-fill ph-check-circle"></i>${av(e.p, 22)} ${h.esc(c.nm(e.p))} 정답 "${h.esc(e.w)}" · 둘 다 +1</li>`;
    if (e.k === 'pass') return `<li class="pass${pop}"><i class="ph ph-skip-forward"></i>패스 · "${h.esc(e.w)}"</li>`;
    return `<li class="time${pop}"><i class="ph ph-timer"></i>${e.why === 'left' ? '설명자 퇴장' : e.why === 'skip' ? '차례 넘김' : '시간 끝'} · "${h.esc(e.w)}"</li>`;
  }).join('')}</ul>`;
}
function histHTML(c) {
  const st = c.st; if (!st || !st.hist.length) return '';
  return `<h3 style="margin:22px 0 8px;font-size:18px"><i class="ph ph-cards"></i> 나온 단어</h3><div class="g-wd-words">${st.hist.map(x => `<span class="g-wd-wc">${x.by ? `<i class="ph-fill ph-check-circle" style="color:var(--ok)"></i>` : x.pass ? '<i class="ph ph-skip-forward"></i>' : '<i class="ph ph-timer"></i>'}<b>${h.esc(x.w)}</b>${av(x.p, 22)}${x.by ? `<i class="ph ph-arrow-right"></i>${av(x.by, 22)}` : ''}</span>`).join('')}</div>`;
}
})();
