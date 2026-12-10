/* 단어 탑: 방해 글자가 섞인 블록에서 주제 단어 N개를 찾아 쌓기 */
(function(){
const { h } = BIS;
/* 난이도: 하 / 중 / 상 — 단어 수(인원 기준), 최소 글자 수, 방해 글자 비율(전체 블록 중), 블록 상한, 제한 시간, 두 주제 혼합 */
const CFG = [
  { add: 1, lo: 4, hi: 7, minLen: 2, dr: 0.30, cap: 40, limit: 270000, mix: false },
  { add: 1, lo: 5, hi: 8, minLen: 3, dr: 0.45, cap: 48, limit: 270000, mix: false },
  { add: 2, lo: 5, hi: 8, minLen: 3, dr: 0.60, cap: 56, limit: 300000, mix: true }
];
const RAW = {
  '과일': '사과 바나나 딸기 포도 수박 참외 복숭아 자두 키위 망고 레몬 체리 멜론 파인애플 블루베리 오렌지 석류 앵두 대추 무화과 살구 홍시 유자 자몽 라임 코코넛 두리안 리치 감귤 한라봉 산딸기 머루 다래 모과 청포도 거봉 아보카도 용과 패션후르츠 귤',
  '채소': '배추 당근 감자 고구마 양파 마늘 대파 오이 호박 가지 시금치 상추 깻잎 양배추 브로콜리 토마토 고추 피망 파프리카 버섯 콩나물 숙주 연근 우엉 도라지 고사리 미나리 부추 쑥갓 셀러리 비트 생강 옥수수 완두콩 케일 청경채 양상추 참나물 애호박 단호박 열무 냉이 달래 토란 쪽파 무순',
  '꽃': '장미 튤립 해바라기 국화 백합 개나리 진달래 철쭉 무궁화 벚꽃 코스모스 민들레 나팔꽃 수선화 카네이션 라벤더 안개꽃 동백꽃 매화 목련 연꽃 데이지 아네모네 프리지아 수국 작약 모란 봉숭아 채송화 맨드라미 제비꽃 할미꽃 금잔화 히아신스 난초 백일홍 접시꽃 물망초 패랭이꽃 은방울꽃 유채꽃 장미꽃',
  '동물': '호랑이 사자 코끼리 기린 원숭이 토끼 거북이 고양이 강아지 여우 늑대 다람쥐 하마 코뿔소 판다 얼룩말 캥거루 너구리 사슴 돼지 염소 낙타 수달 고슴도치 고릴라 악어 표범 치타 두더지 비버 곰 햄스터 족제비 하이에나 오소리 알파카 미어캣 코알라 침팬지 들소 젖소 망아지',
  '새': '참새 비둘기 까치 까마귀 독수리 부엉이 올빼미 앵무새 공작 타조 펭귄 두루미 백로 왜가리 황새 갈매기 제비 오리 거위 백조 기러기 꿩 닭 칠면조 딱따구리 종달새 꾀꼬리 뻐꾸기 직박구리 동박새 물총새 홍학 펠리컨 카나리아 원앙 메추라기 저어새 콘도르 벌새 박새 굴뚝새 매',
  '곤충': '나비 개미 잠자리 메뚜기 귀뚜라미 매미 모기 파리 무당벌레 사마귀 반딧불이 풍뎅이 하늘소 사슴벌레 바퀴벌레 꿀벌 말벌 나방 소금쟁이 방아깨비 여치 쇠똥구리 하루살이 물방개 노린재 진딧물 벼룩 빈대 개똥벌레 호랑나비 땅강아지 꽃등에 딱정벌레 각다귀 호박벌 왕잠자리 흰개미',
  '바다생물': '고래 상어 문어 오징어 낙지 해파리 불가사리 성게 조개 전복 소라 새우 랍스터 가오리 고등어 참치 연어 갈치 꽁치 멸치 해마 물개 바다표범 바다사자 돌고래 산호 미역 다시마 범고래 주꾸미 꽃게 대게 멍게 해삼 가리비 홍합 바지락 광어 우럭 도미 복어 청어 정어리 명태 대구 넙치 굴 게',
  '나라': '한국 일본 중국 미국 영국 독일 프랑스 캐나다 호주 인도 태국 베트남 브라질 멕시코 이탈리아 스페인 러시아 이집트 스위스 핀란드 노르웨이 스웨덴 칠레 페루 몽골 필리핀 그리스 덴마크 네덜란드 케냐 쿠바 튀르키예 대만 포르투갈 이란 이라크 폴란드 헝가리 아일랜드 뉴질랜드',
  '한국 도시': '서울 부산 대구 인천 광주 대전 울산 세종 수원 성남 고양 용인 부천 안산 안양 남양주 화성 평택 의정부 시흥 파주 김포 광명 군포 하남 오산 이천 안성 의왕 양주 구리 포천 춘천 원주 강릉 속초 동해 삼척 태백 청주 충주 제천 천안 공주 보령 아산 서산 논산 전주 군산 익산 정읍 남원 목포 여수 순천 나주 광양 포항 경주 김천 안동 구미 영주 상주 문경 경산 창원 진주 통영 사천 김해 밀양 거제 양산 제주 서귀포',
  '세계 도시': '도쿄 오사카 교토 베이징 상하이 홍콩 타이베이 방콕 하노이 마닐라 싱가포르 자카르타 뉴델리 뭄바이 두바이 카이로 이스탄불 모스크바 런던 파리 로마 밀라노 베를린 뮌헨 마드리드 리스본 아테네 프라하 브뤼셀 취리히 제네바 뉴욕 시카고 보스턴 시애틀 토론토 밴쿠버 시드니 멜버른 오클랜드 나이로비 헬싱키 오슬로 스톡홀름 코펜하겐 더블린 바르샤바 베니스 피렌체 나폴리 마이애미 댈러스 휴스턴 후쿠오카 삿포로 다낭 세부 발리',
  '직업': '의사 간호사 교사 경찰관 소방관 요리사 기자 변호사 판사 화가 가수 배우 작가 농부 어부 군인 약사 목수 미용사 조종사 디자이너 개발자 회계사 건축가 사진가 은행원 승무원 통역사 제빵사 운동선수 집배원 바리스타 마술사 선장 수의사 검사 미술가 성우 아나운서 택배기사 상담사 번역가',
  '음식': '김치 비빔밥 불고기 떡볶이 김밥 라면 냉면 짜장면 짬뽕 만두 갈비 삼겹살 순대 잡채 된장국 미역국 피자 햄버거 스파게티 카레 초밥 우동 돈가스 떡국 국수 샌드위치 볶음밥 순두부 김치찌개 칼국수 족발 비빔국수 보쌈 닭갈비 오므라이스 감자탕 설렁탕 갈비탕 수제비 부대찌개 쌀국수 타코',
  '과자·디저트': '쿠키 케이크 마카롱 와플 도넛 푸딩 젤리 사탕 초콜릿 빙수 팥빙수 약과 한과 꿀떡 송편 인절미 경단 머핀 타르트 파이 크레페 티라미수 브라우니 스콘 마시멜로 캐러멜 비스킷 크래커 전병 강정 양갱 다식 호떡 붕어빵 츄러스 슈크림 에클레어 젤라토 셔벗 컵케이크 롤케이크 카스텔라 마들렌 누가 떡 엿 껌',
  '음료': '커피 홍차 녹차 우유 주스 콜라 사이다 식혜 수정과 두유 코코아 라테 에이드 스무디 보리차 옥수수차 유자차 생강차 대추차 매실차 꿀물 탄산수 생수 요구르트 밀크티 카푸치노 모카 감주 미숫가루 오미자차 둥굴레차 레몬차 자몽차 핫초코 녹즙 아이스티 쉐이크 라씨 보이차 결명자차',
  '운동 종목': '축구 야구 농구 배구 테니스 탁구 골프 수영 태권도 유도 검도 펜싱 양궁 사격 볼링 스키 승마 레슬링 복싱 씨름 핸드볼 배드민턴 마라톤 럭비 하키 컬링 체조 조정 카누 서핑 스케이트 역도 족구 피구 당구 클라이밍 요가 필라테스 줄넘기',
  '탈것': '자동차 버스 기차 지하철 비행기 자전거 오토바이 택시 트럭 요트 킥보드 유모차 열기구 잠수함 구급차 소방차 경찰차 마차 썰매 로켓 케이블카 트랙터 스쿠터 여객선 보트 리무진 모노레일 우주선 전철 굴착기 헬리콥터 기구 뗏목 카트 캠핑카 고속버스 경운기 인력거',
  '악기': '피아노 기타 바이올린 첼로 드럼 플루트 하프 트럼펫 색소폰 가야금 거문고 장구 꽹과리 단소 대금 해금 오카리나 하모니카 실로폰 탬버린 우쿨렐레 아코디언 클라리넷 오보에 트롬본 비올라 피리 징 소고 캐스터네츠 북 튜바 호른 칼림바 마림바 오르간 베이스 심벌즈',
  '학용품': '연필 지우개 공책 필통 가위 볼펜 색연필 크레파스 물감 스케치북 각도기 컴퍼스 테이프 형광펜 샤프 수첩 책가방 클립 스테이플러 압정 파일 바인더 메모지 사인펜 매직 연필깎이 계산기 실내화 줄자 삼각자 분필 도화지 색종이 찰흙 리코더 포스트잇 사전 노트 교과서 풀 자 붓',
  '가전제품': '냉장고 세탁기 텔레비전 에어컨 선풍기 청소기 전자레인지 밥솥 토스터 다리미 드라이어 가습기 제습기 정수기 오븐 커피포트 믹서기 전기장판 난로 히터 건조기 비데 노트북 컴퓨터 모니터 프린터 스피커 라디오 오디오 카메라 휴대폰 충전기 안마의자 전기밥솥 인덕션 면도기 전동칫솔 식기세척기 김치냉장고 블렌더',
  '옷': '티셔츠 셔츠 블라우스 바지 치마 청바지 반바지 원피스 코트 패딩 점퍼 재킷 조끼 니트 스웨터 카디건 후드티 정장 한복 양말 잠옷 수영복 내복 우비 비옷 목도리 장갑 모자 넥타이 스카프 레깅스 맨투맨 슬랙스 멜빵 턱시도 드레스 저고리 두루마기 와이셔츠 털모자 롱패딩',
  '신체 부위': '머리 이마 눈썹 입술 어깨 팔꿈치 손목 손가락 손톱 손바닥 가슴 배꼽 허리 엉덩이 다리 무릎 발목 발가락 발톱 발바닥 종아리 허벅지 겨드랑이 정강이 뒤꿈치 콧구멍 이빨 잇몸 눈동자 속눈썹 광대뼈 쇄골 갈비뼈 콧등 정수리 목덜미 눈 코 입 귀 볼 턱 목 팔 배 등 혀',
  '날씨': '맑음 흐림 바람 태풍 소나기 장마 안개 구름 천둥 번개 우박 서리 이슬 무지개 황사 미세먼지 폭염 한파 폭설 가뭄 홍수 이슬비 가랑비 진눈깨비 함박눈 싸락눈 눈보라 회오리 돌풍 산들바람 열대야 무더위 강추위 먹구름 뭉게구름 햇살 노을 비 눈',
  '색깔': '빨강 주황 노랑 초록 파랑 남색 보라 분홍 하양 검정 회색 갈색 하늘색 연두 청록 자주 베이지 금색 은색 살구색 민트 와인색 군청색 카키 아이보리 올리브 진홍 연분홍 진회색 연보라 라벤더 상아색 고동색 황토색 버건디 코랄 크림색 청색 적색',
  '주방 도구': '냄비 프라이팬 국자 뒤집개 주걱 도마 집게 거품기 채반 소쿠리 밀대 강판 절구 맷돌 주전자 찜기 뚝배기 숟가락 젓가락 포크 접시 그릇 대접 머그컵 쟁반 앞치마 행주 수세미 계량컵 석쇠 믹싱볼 병따개 와인잔 냄비받침 압력솥 칼 컵 체 랩 호일 오프너 계량스푼',
  '가구': '침대 소파 의자 책상 식탁 옷장 서랍장 책장 화장대 신발장 협탁 장롱 선반 수납장 벤치 스툴 흔들의자 소파베드 탁자 테이블 장식장 진열장 거울 행거 옷걸이 매트리스 콘솔 책꽂이 문갑 반닫이 병풍 해먹 이층침대 아기침대 평상 카우치 좌식의자 수납함 원목의자',
  '감정': '기쁨 슬픔 분노 행복 사랑 미움 두려움 놀람 설렘 걱정 불안 외로움 그리움 부끄러움 질투 감동 후회 실망 안도 짜증 즐거움 반가움 서운함 억울함 답답함 고마움 미안함 뿌듯함 지루함 긴장 초조함 흥분 만족 감사 공포 허탈 섭섭함 황홀함',
  '자연 지형': '바다 호수 계곡 폭포 동굴 사막 초원 평야 언덕 반도 해안 갯벌 절벽 화산 빙하 습지 협곡 고원 분지 삼각주 모래톱 오아시스 백사장 산맥 봉우리 정글 밀림 툰드라 해협 암초 시냇물 개울 저수지 연못 사구 모래언덕 산 강 섬 늪 숲 만 곶'
};
/* 상 난이도 혼합 주제: 글자가 겹치기 쉬운 짝 위주 */
const PAIRS = [['과일', '채소'], ['동물', '새'], ['새', '곤충'], ['동물', '바다생물'], ['바다생물', '음식'], ['나라', '세계 도시'], ['한국 도시', '세계 도시'],
  ['직업', '운동 종목'], ['과자·디저트', '음료'], ['음식', '과자·디저트'], ['가전제품', '가구'], ['주방 도구', '가전제품'], ['옷', '색깔'], ['꽃', '색깔'],
  ['날씨', '자연 지형'], ['감정', '날씨'], ['악기', '탈것'], ['학용품', '주방 도구'], ['신체 부위', '옷'], ['곤충', '꽃'], ['채소', '음식'], ['과일', '음료']];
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
.g-wordtower .wt-cat{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}
.g-wordtower .wt-cchip{display:inline-flex;gap:6px;align-items:center}
.g-wordtower .wt-or{font-size:14px;font-weight:500;color:var(--mut)}
.g-wordtower .wt-tile{width:46px;height:46px;font-size:21px}
.g-wordtower .wt-tiles{gap:8px}
.g-wordtower .wt-need{display:flex;gap:6px;justify-content:center;margin-bottom:12px}
.g-wordtower .wt-need span{width:22px;height:10px;border-radius:3px;background:#e2e2e2;box-shadow:inset 0 -2px 0 rgba(0,0,0,.08)}
.g-wordtower .wt-need span.on{background:linear-gradient(#e2b77c,#c98f4f)}
.g-wordtower .wt-sub{margin:14px 0 6px;display:flex;gap:6px;align-items:center}
.g-wordtower .wt-dz .wt-blk{width:34px;height:34px;font-size:15px;filter:grayscale(.7);opacity:.75}
</style>`);
const AV = (p, z) => h.avatar ? h.avatar(p, z || 22) : '';
let confGid = null;

function usedSet(st) { const u = new Set(); for (const w of st.words) for (const id of w.ids) u.add(id); return u; }
const cnt = arr => { const m = {}; for (const x of arr) m[x] = (m[x] || 0) + 1; return m; };
/* 판에 쓰인 주제(1~2개)의 단어 사전 */
function dictOf(st) { const s = new Set(); for (const k of st.cats || [st.cat]) for (const w of (CATS[k] || [])) s.add(w); return Array.from(s); }
/* 모든 주제에 나오는 글자 = '자연스러운 글자' 목록 (닮은 글자 디코이 검증용) */
const SYL = new Set(); for (const k in CATS) for (const w of CATS[k]) for (const s of Array.from(w)) SYL.add(s);
/* 모양·소리가 닮은 글자: 초성/중성/종성 하나만 비슷한 것으로 바꿈 */
const CHO = [[0, 15, 1], [3, 16, 4], [7, 17, 8], [9, 12, 14, 10], [11, 18], [2, 5, 6]];
const JUNG = [[0, 2, 4], [1, 5, 3, 7], [4, 6, 0], [8, 12, 13], [13, 17, 8], [18, 20, 19], [9, 14], [11, 16]];
const JONG = [0, 4, 8, 16, 21, 1, 17];
function alike(s) {
  const c = s.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return [];
  const cho = Math.floor(c / 588), jung = Math.floor(c / 28) % 21, jong = c % 28, out = [];
  const mk = (a, b, d) => String.fromCharCode(0xAC00 + (a * 21 + b) * 28 + d);
  for (const g of CHO) if (g.includes(cho)) for (const x of g) if (x !== cho) out.push(mk(x, jung, jong));
  for (const g of JUNG) if (g.includes(jung)) for (const x of g) if (x !== jung) out.push(mk(cho, x, jong));
  for (const x of JONG) if (x !== jong) out.push(mk(cho, jung, x));
  return Array.from(new Set(out)).filter(x => x !== s && SYL.has(x));
}
/* 방해 글자 D개: 같은 주제의 다른 단어에서 뽑은 글자 위주 + 정답 글자와 닮은 글자 */
function decoys(ans, dict, D) {
  const A = []; for (const w of ans) A.push(...Array.from(w));
  const aset = new Set(ans);
  const fromCat = h.shuffle(h.shuffle(dict.filter(w => !aset.has(w))).slice(0, 24).flatMap(w => Array.from(w)));
  const fromLook = h.shuffle(A.flatMap(s => h.shuffle(alike(s)).slice(0, 2)));
  const tot = cnt(A), out = []; let i = 0, j = 0, guard = 0;
  const room = x => (tot[x] || 0) < 3;
  while (out.length < D && guard++ < 2000) {
    const wantCat = Math.random() < 0.6;
    let x = null;
    if (wantCat && i < fromCat.length) x = fromCat[i++];
    else if (j < fromLook.length) x = fromLook[j++];
    else if (i < fromCat.length) x = fromCat[i++];
    else x = h.pick(Array.from(SYL));
    if (!room(x)) continue;
    tot[x] = (tot[x] || 0) + 1; out.push(x);
  }
  return out;
}
/* 남은 글자(m)로 사전 단어 k개를 더 쌓을 수 있는가 (작은 백트래킹, 예산 초과 시 '가능'으로 간주) */
function canFill(m, words, k) {
  const W = words.filter(w => { const c = cnt(Array.from(w)); for (const s in c) if ((m[s] || 0) < c[s]) return false; return true; });
  if (W.length < k) return false;
  let budget = 40000;
  const go = (st, need) => {
    if (!need) return true;
    if (--budget < 0) return true;
    for (let i = st; i <= W.length - need; i++) {
      const L = Array.from(W[i]); let ok = true;
      for (let t = 0; t < L.length; t++) { if (!m[L[t]]) { ok = false; for (let u = 0; u < t; u++) m[L[u]]++; break; } m[L[t]]--; }
      if (!ok) continue;
      const r = go(i + 1, need - 1);
      for (const s of L) m[s]++;
      if (r) return true;
    }
    return false;
  };
  return go(0, k);
}
function stuckOf(st) {
  const used = usedSet(st), m = {};
  for (const b of st.blocks) if (!used.has(b.id)) m[b.s] = (m[b.s] || 0) + 1;
  const have = new Set(st.words.map(x => x.w));
  return !canFill(m, dictOf(st).filter(w => !have.has(w)), st.N - st.words.length);
}
let HIST = [];
const BT = {};   // 튜토리얼 봇 일정 (진행자 브라우저 메모리)

BIS.reg('wordtower', {
  name: '단어 탑', cat: 'coop', tag: '팀 단어 조합', min: 2, time: '4~5분', coop: true,
  diffs: ['방해 30%·한 주제', '방해 45%·긴 단어', '방해 60%·두 주제'], noChat: false,
  blurb: '헷갈리는 방해 글자 사이에서 주제 단어를 찾아 탑을 쌓아라.',
  icon: `<svg viewBox="0 0 64 64"><rect x="8" y="40" width="48" height="6" rx="2" fill="#222"/><rect x="12" y="24" width="18" height="16" rx="3" fill="#e2b77c" stroke="#8a5a2b"/><rect x="32" y="24" width="18" height="16" rx="3" fill="#d4a064" stroke="#8a5a2b"/><rect x="22" y="8" width="18" height="16" rx="3" fill="#f0d3a3" stroke="#8a5a2b"/></svg>`,
  art: `<svg viewBox="0 0 400 300"><defs><linearGradient id="wtw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d3a3"/><stop offset=".6" stop-color="#e2b77c"/><stop offset="1" stop-color="#cf9a5c"/></linearGradient></defs><rect width="400" height="300" fill="#efefef"/><ellipse cx="200" cy="262" rx="140" ry="12" fill="#000" opacity=".14"/><rect x="80" y="240" width="240" height="18" rx="4" fill="#2b2b2b"/>${[[96,186],[156,186],[216,186],[126,132],[186,132],[246,186],[156,78]].map(([x,y],i)=>`<g transform="translate(${x} ${y})"><rect width="54" height="54" rx="7" fill="url(#wtw)" stroke="#8a5a2b" stroke-width="2"/><rect x="6" y="6" width="42" height="42" rx="4" fill="none" stroke="#8a5a2b" stroke-opacity=".35" stroke-width="2"/><path d="M4 4 H50" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>${i===6?'':`<rect x="18" y="${i%2?20:16}" width="18" height="${i%2?14:22}" rx="2" fill="#8a5a2b" opacity=".55"/>`}</g>`).join('')}<g transform="translate(300 120) rotate(14)"><rect width="54" height="54" rx="7" fill="url(#wtw)" stroke="#8a5a2b" stroke-width="2"/><rect x="18" y="16" width="18" height="22" rx="2" fill="#8a5a2b" opacity=".55"/></g></svg>`,
  rules: [
    '주제(예: 과일)와 글자 블록이 나와요. 블록에는 정답 단어의 글자와, 일부러 헷갈리게 넣은 방해 글자가 섞여 있어요.',
    '방해 글자는 같은 주제의 다른 단어에서 왔거나 정답 글자와 닮은 글자라서 그럴듯해 보여요.',
    '누구나 주제에 맞는 단어를 입력해 탑에 쌓을 수 있어요. 남은 블록으로 만들 수 있고 주제 목록에 있으면 인정돼요.',
    '어려움에서는 두 주제(예: 과일 또는 채소)가 섞여 나와요. 어느 쪽 단어든 괜찮아요.',
    '쌓은 단어는 누구나 빼서 블록을 되돌릴 수 있어요. 제한 시간 안에 정해진 층수만큼 쌓으면 성공! 방해 글자는 남아도 돼요.'
  ],
  init(order, now, R) {
    const cf = h.byDiff(R, CFG);
    const N = h.clamp(order.length + cf.add, cf.lo, cf.hi);
    const lv = h.lv(R);
    const prev = (R && R.st && Array.isArray(R.st.hist)) ? R.st.hist : HIST;
    const recent = new Set(prev.slice(-6));
    const ok = k => CATS[k].filter(w => Array.from(w).length >= cf.minLen);
    let cats;
    if (cf.mix) {
      let ps = PAIRS.filter(([x, y]) => CATS[x] && CATS[y] && !recent.has(x) && !recent.has(y) && ok(x).length + ok(y).length >= N + 8);
      if (!ps.length) ps = PAIRS.filter(([x, y]) => CATS[x] && CATS[y] && !(prev.slice(-2).includes(x) || prev.slice(-2).includes(y)));
      if (!ps.length) ps = PAIRS;
      cats = h.shuffle(h.pick(ps));
    } else {
      let cs = Object.keys(CATS).filter(k => ok(k).length >= N + 6 && !recent.has(k));
      if (!cs.length) cs = Object.keys(CATS).filter(k => ok(k).length >= N + 6 && !prev.slice(-1).includes(k));
      if (!cs.length) cs = Object.keys(CATS);
      cats = [h.pick(cs)];
    }
    /* 정답 단어: 혼합이면 두 주제에서 고루 */
    const ans = [];
    const pools = cats.map(k => h.shuffle(ok(k).length >= Math.ceil(N / cats.length) + 2 ? ok(k) : CATS[k]));
    let t = 0, guard = 0;
    while (ans.length < N && guard++ < 500) {
      const pl = pools[t % pools.length]; t++;
      const w = pl.find(w => !ans.includes(w)); if (w) ans.push(w);
    }
    const st0 = { cats };
    const dict = dictOf(st0);
    const A = ans.flatMap(w => Array.from(w));
    const D = Math.max(2, Math.min(Math.round(A.length * cf.dr / (1 - cf.dr)), cf.cap - A.length));
    const dz = decoys(ans, dict, D);
    let id = 0; const blocks = [];
    for (const s of A) blocks.push({ id: id++, s, d: 0 });
    for (const s of dz) blocks.push({ id: id++, s, d: 1 });
    const hist = prev.concat(cats).slice(-8); HIST = hist;
    return { cat: cats.join(' 또는 '), cats, N, ans, blocks: h.shuffle(blocks), words: [], log: [], seen: {}, limit: cf.limit, end: now + cf.limit, res: null, warn: lv < 2, stuck: false, hist };
  },
  timer(st) { return st.res ? null : st.end; },
  pending() { return []; },
  resolve(R, acts, present, now) {
    const st = R.st; if (st.res) return false;
    let ch = false;
    const dict = new Set(dictOf(st));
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
      if (st.words.length >= st.N) continue;
      if (!dict.has(w)) { say(p, w, false, `'${st.cat}' 단어가 아니에요`); continue; }
      if (st.words.some(x => x.w === w)) { say(p, w, false, '이미 쌓은 단어예요'); continue; }
      const used = usedSet(st), ids = [];
      let okAll = true;
      for (const s of Array.from(w)) {
        /* 같은 글자가 여럿이면 아무 블록이나: 정답/방해 구분은 화면에 드러나지 않음 */
        const b = st.blocks.find(b => b.s === s && !used.has(b.id) && !ids.includes(b.id));
        if (!b) { okAll = false; break; }
        ids.push(b.id);
      }
      if (!okAll) { say(p, w, false, '남은 블록으로 만들 수 없어요'); continue; }
      st.words.push({ w, by: p, ids }); say(p, w, true, '쌓았어요');
    }
    if (st.words.length >= st.N) { st.res = 'ok'; R.phase = 'end'; return true; }
    if (now >= st.end) { st.res = 'fail'; R.phase = 'end'; return true; }
    if (ch && st.warn) st.stuck = stuckOf(st);
    return ch;
  },
  coopResult(R) {
    const st = R.st || {};
    if (st.res === 'ok') return { ok: true, text: `'${st.cat}' 단어 ${st.N}개로 탑을 완성했어요: ${st.words.map(x => x.w).join(', ')}` };
    return { ok: false, text: `시간이 다 됐어요. 정답 예시: ${(st.ans || []).join(', ')}` };
  },
  mon(c) {
    const st = c.st, by = {}, rows = {};
    for (const x of st.words) by[x.by] = (by[x.by] || 0) + 1;
    for (const p of c.order) rows[p] = { s: 'play', t: by[p] ? `${by[p]}층 쌓음` : '단어 찾는 중' };
    return { head: `탑 ${st.words.length} / ${st.N}층`, until: st.end, total: st.limit, rows,
      note: `단어 ${st.N}개 중 ${st.words.length}개 쌓음${st.warn && st.stuck ? ' · 막힘, 단어를 빼야 해요' : ''}` };
  },
  bot(c, pid) {
    const st = c.st; if (st.res || st.words.length >= st.N) return null;
    const a = c.acts[pid]; if (a && a.n > (st.seen[pid] || 0)) return null;   // 보낸 행동이 아직 처리 전
    const k = c.R.gid + ':' + pid, start = st.end - st.limit, gap = () => h.byDiff(c.R, [30000, 22000, 15000]) + h.rnd(h.byDiff(c.R, [25000, 18000, 15000]));
    let T = BT[k];
    if (!T) {
      T = BT[k] = { next: start + 20000 + c.order.indexOf(pid) * 8000 + h.rnd(15000), n: a ? a.n : 0, plan: null };
      if (pid === c.order.find(p => /^tutbot/.test(p)) && h.botSay) h.botSay(pid, '블록 글자로 만들 수 있는 짧은 단어부터 찾아봐요!');
    }
    if (a && a.n !== T.n) {   // 방금 보낸 행동이 처리됨 → 다음 일정
      const was = T.plan; T.n = a.n; T.plan = null; T.next = c.now + (T.f ? 6000 + h.rnd(8000) : gap()); T.f = 0;
      if (was && was.rm != null && h.botSay) h.botSay(pid, '탑이 막혀서 한 층 뺐어요. 다른 단어로 채워 봐요!');
    }
    if (c.now < T.next) return null;
    const used = usedSet(st), m = {}, have = new Set(st.words.map(x => x.w)), dict = dictOf(st), need = st.N - st.words.length;
    for (const b of st.blocks) if (!used.has(b.id)) m[b.s] = (m[b.s] || 0) + 1;
    const fit = w => { const q = cnt(Array.from(w)); for (const s in q) if ((m[s] || 0) < q[s]) return false; return true; };
    const P = T.plan;
    if (P && (P.rm != null ? (st.words[P.rm] || {}).w === P.w : !have.has(P.w))) return P;   // 다시 불려도 같은 행동
    const ansW = st.ans.filter(w => !have.has(w) && fit(w));
    if (need === 1 && ansW.length && c.now < start + st.limit * (0.6 + c.order.indexOf(pid) * 0.04)) return null;   // 마지막 한 층은 잠시 사람 몫으로
    let plan = null; T.f = 0;
    if (Math.random() < 0.12) { const bad = dict.filter(w => !have.has(w) && !fit(w)); if (bad.length) { plan = { w: h.pick(bad) }; T.f = 1; } }   // 가끔 헛손질
    if (!plan && ansW.length && Math.random() < 0.85) plan = { w: h.pick(ansW) };
    if (!plan) {
      const rest = w => { const mm = Object.assign({}, m); for (const s of Array.from(w)) mm[s]--; return canFill(mm, dict.filter(x => !have.has(x) && x !== w), need - 1); };
      const alt = h.shuffle(dict.filter(w => !have.has(w) && fit(w))).slice(0, 12).find(rest);
      if (alt) plan = { w: alt };
      else if (ansW.length) plan = { w: h.pick(ansW) };
      else if (st.words.length) {   // 막힘: 정답 예시가 아닌 층부터 빼기
        const ix = st.words.map((x, i) => i).filter(i => !st.ans.includes(st.words[i].w));
        const i = ix.length ? h.pick(ix) : h.rnd(st.words.length);
        plan = { rm: i, w: st.words[i].w };
      }
    }
    if (!plan) return null;
    T.plan = Object.assign(plan, { _d: 1500 + h.rnd(2000) });
    return T.plan;
  },
  tip(c) {
    const st = c.st, need = st.N - st.words.length;
    if (st.warn && st.stuck) return '남은 블록으론 다 못 쌓아요. 탑에서 단어를 하나 빼 보세요.';
    if (need === 1) return `한 층 남았어요! 남은 블록으로 '${h.esc(st.cat)}' 단어를 만들어 보세요.`;
    return `블록 글자를 골라 '${h.esc(st.cat)}' 단어를 입력하세요. ${need}개 남았어요.`;
  },
  view(c) {
    const st = c.st, used = usedSet(st), left = st.blocks.length - used.size, need = st.N - st.words.length;
    const ord = c.ui.wtOrd && c.ui.wtOrd.length === st.blocks.length ? c.ui.wtOrd : st.blocks.map((_, i) => i);
    const cats = (st.cats || [st.cat]).map((k, i) => `${i ? '<span class="wt-or">또는</span>' : ''}<span class="wt-cchip"><i class="ph ph-tag"></i> ${h.esc(k)}</span>`).join('');
    let out = `<div class="phase"><h2 class="wt-cat">${cats}</h2><div class="row"><span class="pill" title="남은 블록"><i class="ph ph-cube"></i> ${left}</span><span class="pill" title="남은 단어"><i class="ph ph-target"></i> ${need}개 남음</span>${h.timer(st.end, st.limit)}</div></div>`;
    out += `<div class="wt-cols"><div class="wt-table"><div class="wt-need">${Array.from({ length: st.N }, (_, i) => `<span class="${i < st.words.length ? 'on' : ''}"></span>`).join('')}</div><div class="wt-tiles">${ord.map(i => st.blocks[i]).filter(Boolean).map(b => `<button class="wt-tile${used.has(b.id) ? ' used' : ''}" data-act="wordtower-tile" data-s="${h.esc(b.s)}" ${used.has(b.id) || !c.inGame ? 'disabled' : ''}>${h.esc(b.s)}</button>`).join('')}</div>`;
    if (c.inGame) out += `<form data-form="wordtower-sub" class="inrow wt-form"><input id="wt-in" maxlength="8" autocomplete="off" placeholder="${h.esc(st.cat)} 단어"><button class="btn ghost" type="button" data-act="wordtower-mix" aria-label="블록 섞기"><i class="ph ph-shuffle"></i></button><button class="btn ghost" type="button" data-act="wordtower-clr" aria-label="입력 지우기"><i class="ph ph-eraser"></i></button><button class="btn pri"><i class="ph ph-stack-plus"></i> 쌓기</button></form>`;
    else out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
    if (st.warn && st.stuck) out += `<p class="banner bad pop"><i class="ph ph-warning"></i> 남은 블록으로는 ${need}개를 더 못 쌓아요. 단어를 빼 보세요</p>`;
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
    const dz = st.blocks.filter(b => b.d).map(b => b.s);
    /* 처음 블록 전체로 만들 수 있었던 다른 사전 단어 */
    const all = cnt(st.blocks.map(b => b.s)), aset = new Set(st.ans);
    const alt = dictOf(st).filter(w => !aset.has(w) && (() => { const m = cnt(Array.from(w)); for (const s in m) if ((all[s] || 0) < m[s]) return false; return true; })()).slice(0, 8);
    return `<div class="wt-end">${mine}<div class="wt-table"><h3><i class="ph ph-lightbulb"></i> 정답 예시 · ${h.esc(st.cat)}</h3><div class="wt-tower">${st.ans.map((w, j) => row(w, j * 80)).join('')}<div class="wt-base"></div></div>`
      + (alt.length ? `<p class="mut sm wt-sub"><i class="ph ph-sparkle"></i> 이런 단어도 가능했어요</p><div class="chips">${alt.map(w => `<span class="chip">${h.esc(w)}</span>`).join('')}</div>` : '')
      + (dz.length ? `<p class="mut sm wt-sub"><i class="ph ph-mask-happy"></i> 방해 글자 ${dz.length}개</p><div class="wt-row wt-dz">${dz.map(s => `<span class="wt-blk">${h.esc(s)}</span>`).join('')}</div>` : '')
      + `</div></div>`;
  },
  acts: {
    'wordtower-tile': (el) => { const i = document.getElementById('wt-in'); if (!i) return; i.value = (i.value + el.dataset.s).slice(0, 8); i.focus(); },
    'wordtower-clr': () => { const i = document.getElementById('wt-in'); if (i) { i.value = ''; i.focus(); } },
    'wordtower-mix': (el, c) => { c.ui.wtOrd = h.shuffle(c.st.blocks.map((_, i) => i)); h.render(); },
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
