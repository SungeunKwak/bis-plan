# BI's PLAN 게임 모듈 작성 규칙

웹 멀티플레이 두뇌 게임 모음. 한 방에 최대 12명. `core.js`가 로비·방·채팅·저장소·진행자 엔진을 맡고,
게임은 `games/<key>.js` 한 파일에 `BIS.reg(key, {...})` 하나로 등록한다. 참고 예시: `games/lowest.js` (꼭 먼저 읽을 것), `core.js`.

## 동작 모델 (중요)
- 방 문서 `R`(rooms/CODE)은 **진행자(host) 브라우저만** 쓴다. 게임 상태는 `R.st`, 점수는 `R.score[pid]`.
- 각 플레이어는 자기 행동을 `h.act({...})`로 보낸다. 플레이어마다 **마지막 행동 1개만** 저장된다(이전 것은 덮어씀).
  core가 `gid, at(ms), n(증가하는 고유번호)`를 자동으로 붙인다. 따라서 행동에는 항상 라운드/턴 번호 등을 넣어
  진행자가 낡은 행동을 무시할 수 있게 하라. 같은 라운드에 여러 번 보내는 게임(추측 입력 등)은 `st.seen[pid]`에 처리한 `n`을 저장해 중복 처리 방지.
- 진행자 브라우저는 방/플레이어 변경 때마다, 그리고 `timer()`가 돌려준 시각에 `resolve(R, acts, present, now)`를 호출한다.
  `R`은 복사본: 직접 수정하고 바뀌었으면 `true` 반환 (core가 저장). 바뀐 게 없으면 반드시 `false` (무한 쓰기 방지).
  resolve는 **멱등**이어야 한다: 같은 acts로 두 번 불려도 두 번 점수 주면 안 됨 (라운드 번호/seen으로 막기).
- `acts[pid]` = 그 플레이어의 현재 행동(현재 게임 gid의 것만). `present` = 지금 방에 있고 제외되지 않은 pid Set.
  `R.order` = 참가자 pid 배열(입장순, 최대 12). 나간 사람(present에 없음)은 기다리지 말고 건너뛰어라.
- 게임 종료: `R.phase = 'end'` 로 바꾸면 core가 결과 화면을 그린다.
- 시간 제한: `st`에 마감 시각(ms, 진행자 시계 Date.now())을 넣고 `timer(st, R)`가 그 시각을 반환하게 한다.
  화면 카운트다운은 `h.until(ts)` (초 단위 자동 갱신).
- 비밀 정보(손패 등)는 `R.st`에 넣어도 된다(개발자도구로만 보임, 사내 재미용이라 허용). 화면에는 본인 것만 그려라.
- 진행자만 할 수 있는 버튼(라운드 넘기기 등)은 `c.isHost`일 때만 그리고, 핸들러에서 `h.hostMut(r => {...})`로 방을 직접 수정(false 반환 시 취소).

## 등록 객체
```js
BIS.reg('key', {
  name: '표시 이름', cat: 'coop'|'puzzle'|'solo'|'mind', tag: '짧은 분류', min: 2, max: 12, time: '약 15분',
  blurb: '카드에 들어갈 한 줄 설명', icon: '<svg viewBox="0 0 64 64">...</svg>',  // 흰 배경 위, 직접 그린 단순 아이콘
  rules: ['규칙 문장', ...],          // 대기실에 표시. 쉬운 한국어로 3~6문장
  unit: '점',                          // 점수 단위 (기본 '점')
  lowWins: false,                      // 점수 낮을수록 1등이면 true (벌점제)
  coop: false,                         // 팀 협력 게임이면 true → 개인 점수 대신 coopResult(R) 표시
  coopResult(R) { return { ok: true, text: '설명' }; },
  noChat: false,                       // 게임 중 채팅으로 답/정보를 주고받을 수 있으면 true → core가 게임 중 채팅을 끔
  init(order, now, R) { return st; },  // 초기 상태
  resolve(R, acts, present, now) { return changed; },
  timer(st, R) { return ts|null; },    // 다음에 resolve를 불러야 할 시각
  pending(c) { return [pid...]; },     // 지금 응답을 기다리는 사람 (참가자 목록에 '생각 중' 표시)
  view(c) { return html; },            // 게임 중 화면 (문자열). 상태가 바뀔 때마다 다시 그려짐
  endView(c) { return html; },         // 결과 화면 아래 추가 내용 (선택)
  onRender(c) {}, onTick(c) {},        // DOM 갱신 직후 / 200ms마다 (선택)
  acts: { 'key-name': (el, c, ev) => {} },  // data-act="key-name" 클릭 핸들러. 이름은 반드시 게임 key 접두사
  forms: { 'key-name': (formEl, c) => {} }  // data-form="key-name" 폼 submit 핸들러 (preventDefault 자동)
});
```
`c` (컨텍스트): `{R, G, st, me, acts, present, order, isHost, inGame, nm(pid)→이름, ui, now}`.
`c.ui`는 이 브라우저 전용 임시 UI 상태 객체(선택한 타일 등). 새 게임(gid)이 시작되면 비워진다. 바꾼 뒤 `h.render()`로 다시 그리기.
관전자(`!c.inGame`)는 행동 버튼을 숨기거나 비활성화.

## 도우미 `BIS.h`
`esc(s)`(다른 사람이 입력한 글자·이름은 반드시 esc), `rnd(n)`, `shuffle(a)`, `pick(a)`, `clamp`, `clone`, `norm(s)`(공백 제거+소문자),
`until(ts)`, `act(obj)`, `hostMut(fn)`, `toast(msg)`, `render()`, `nm(pid)`,
`colors`(8색), `colorNames`, `shapeNames`(원 네모 세모 마름모 별 육각형), `shape(s, fill, extra)` (viewBox 0 0 40 40 안의 SVG 요소),
`sym(id, size)`(48개 기호 SVG: 모양=id%6, 색=floor(id/6)), `symName(id)`.

## 화면 규칙
- 순수 HTML 문자열. 외부 이미지 불가 → 그림은 인라인 SVG로 직접 생성. 이모지 국기 등 OS 의존 그림 금지.
- 공용 CSS 클래스(index.html에 있음): `.phase`(제목 줄, 안에 h2 + `.pill`), `.pill`/`.pill.red`/`.pill.yel`, `.panel`, `.big`, `.huge`,
  `.banner.ok|.bad|.info`, `.tbl`(+`.num`), `.scroll`, `.chips`/`.chip`, `.cards`/`.ncard(.sel)`, `.tile(.sel|.ok|.bad)`, `.btn`(`.pri` `.yel` `.sm` `.lg` `.ghost`), `.inrow`(입력+버튼 한 줄), `.mut`.
  게임 전용 CSS는 파일 안에서 `<style>`을 view 결과 앞에 넣지 말고, 모듈 로드 시 한 번 `document.head.insertAdjacentHTML('beforeend','<style>.g-key ...</style>')`로 추가.
  화면 전체가 `.g-<key>` 래퍼 안에 그려지므로 선택자는 `.g-key` 접두사.
- 버튼 44px 이상, 360px 폭 휴대폰에서도 가로 넘침 없이. 밝은/어두운 테마 모두 읽혀야 함(CSS 변수 `--bg --ink --mut --line --card --card2 --red --yel --ok --bad`).
- 입력칸은 고유 id를 주면 다시 그려도 값이 유지된다. 제출 후 비우려면 핸들러에서 직접 `.value=''`.
- 텍스트 입력은 `<form data-form="key-x">` 로 감싸서 Enter 제출.
- 모든 문구 한국어, 간결하게.

## 검증
`node --check games/<key>.js` 통과. 가능하면 node로 init/resolve를 가짜 acts로 돌려 보는 짧은 테스트를
스크래치 폴더에서 실행(전역 `window={}`, `BIS` 모킹 필요하면 core.js의 h 함수 일부 복사). 테스트 파일은 bis-plan 폴더에 남기지 말 것.

## 디자인 규칙 (2차, 반드시 적용) — 텍스트만 있는 화면 금지
사이트 전체는 getdesign.md의 Uber 스타일: 흰 캔버스, 검정(#000) 주색, 보조면 #efefef, 알약 버튼(999px), 카드 16px 라운드, 기본은 평면(그림자는 떠 있는 카드에만 `var(--sh1)`).
글꼴은 Inter/Noto Sans KR(제목 700). "Black Han Sans" 쓰지 말 것. 빨강/노랑 같은 장식용 강조색을 UI 크롬(버튼·배지·배경)에 쓰지 말 것.
CSS 변수는 이제 밝은 테마 고정: `--red`는 #000(주색), `--yel`은 #fff. 직접 색을 쓸 땐 흑백 위주.
단, **게임 속 그림·말·카드 앞면**은 게임 재료이므로 `h.colors` 등 색을 써도 된다(일러스트레이션 취급).

1. `art` 필드(필수): 게임을 대표하는 4:3 일러스트 SVG 문자열(`<svg viewBox="0 0 400 300">`). 대기실과 로비 카드에 크게 표시됨.
   단순하고 자신 있는 도형 몇 개 + 바닥 그림자 면 + 밝은 가장자리. 흰/연회색 배경 위 흑백 기반, 게임 재료 색 1~3개. 글자 넣지 말 것.
2. 게임 화면은 **게임판이 곧 그림**: 카드는 카드처럼, 판은 판처럼, 저울은 저울처럼 SVG/CSS로 실제 물건 모양으로 그린다.
   상태 문구는 짧게, 화면 위쪽 `.phase` 줄과 배너 정도만. 긴 설명 문단 금지(규칙은 대기실에 이미 있음).
3. 카드는 `h.card(opts)` (core 제공)로 그려 디테일을 통일: 모서리 숫자/기호(좌상·우하 180° 회전), 가운데 큰 표시, 안쪽 테두리, 뒷면 패턴.
   `h.card({ v:'7', color:'#e63946', label:'빨강', w:72, back:false, sel:false, dim:false, sym:"<svg 요소, viewBox 0 0 40 40 기준: 가운데+모서리>", pip:"<모서리에만 쓰는 작은 무늬 svg 요소>" })` → `<span class="pcard ...">…</span>` HTML 문자열.
   버튼으로 쓰려면 `<button class="pcard-btn" data-act="...">${h.card({...})}</button>`. 뒷면은 `back:true`.
4. 공개/결과 순간에는 `.pop` 클래스(살짝 튀어나오는 등장 애니메이션, core 제공)를 붙여 손맛을 준다.
5. 점수/라운드 표시는 `.pill`, 타이머는 `h.timer(ts, totalMs)` (원형 진행 링 + 초, core 제공) 사용.
6. 휴대폰 360px에서 게임판이 넘치지 않게 SVG는 `width:100%; height:auto` 와 viewBox 사용.

## 디자인 규칙 (3차) — 그림을 최대한 많이, 디자인 친화적으로
사용자 요청: "모든 화면에 최대한 많은 이미지와 디자인, 텍스트 위주 UI 금지, 게임과 관련 있는 그림".
- 외부 이미지는 페이지 정책상 불가 → **직접 그린 인라인 SVG**만 사용(저작권 문제 없음). 사진처럼 보일 필요는 없고, 손맛 있는 일러스트(그라데이션, 하이라이트, 바닥 그림자, 질감 패턴)로.
- 아이콘: Phosphor Icons(MIT)가 로드되어 있다. `<i class="ph ph-trophy"></i>`, `<i class="ph-fill ph-crown"></i>` 처럼 쓴다. 버튼·배지·상태 표시에 아이콘을 곁들여라.
- 게임 화면마다 최소: (1) 게임판/재료를 실물처럼 그린 큰 그림, (2) 상태를 그림으로 보여주는 요소(예: 남은 라운드를 점/칩으로, 정답·오답을 아이콘과 애니메이션으로), (3) 결과/공개 순간의 연출(`.pop`, `.flip`, 색종이 `h.confetti()` 호출 가능).
- 사람 표시에는 `h.avatar(pid, size)` (core 제공: 이름 첫 글자가 든 색 원형 아바타) 를 이름 옆에 붙여라.
- 플레이어별 결과는 표보다 카드/칩/막대 그래프 형태로.
- 색: UI 크롬은 흑백 기본이지만, 게임판·일러스트·아바타·결과 연출은 풍부한 색 허용.
