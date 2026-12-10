/* 기억 패턴: 잠깐 본 국기들 중 큰 판에 숨은 것을 찾아라 (생소한 국기 + 닮은꼴 함정, 난이도에 따라 개수·시간·닮은꼴 비중 변화) */
(function(){
const { h } = BIS;
const ROUNDS = 5, RES_MS = 9000;
/* 난이도별: 본 국기 수, 판에 숨은 수, 판 칸 수, 판 가로 칸, 보여 줄 때 가로 칸, 보여 주는 시간, 고르는 시간,
   sim = 함정 칸 중 '본 국기와 닮은 국기'로 채우는 비율, pair = 본 국기마다 가장 닮은 짝을 판에 꼭 넣을 확률 */
const CFG = [
  { show: 8, inn: 5, grid: 20, gc: 5, sc: 4, showMs: 12000, pickMs: 35000, sim: .5, pair: .5 },
  { show: 10, inn: 6, grid: 24, gc: 6, sc: 5, showMs: 12000, pickMs: 35000, sim: .75, pair: .8 },
  { show: 12, inn: 7, grid: 28, gc: 7, sc: 6, showMs: 11000, pickMs: 38000, sim: .95, pair: 1 }
];

/* ── 국기 그리기 (모두 30×20 = 3:2 틀에 통일) ── */
const W = 30, H = 20;
const rc = (x, y, w, hh, c) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${c}"/>`;
const pg = (pts, c) => `<polygon points="${pts}" fill="${c}"/>`;
const ci = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const ln = (w, c) => `<line x1="-3" y1="22" x2="33" y2="-2" stroke="${c}" stroke-width="${w}"/>`; /* 왼쪽 아래 → 오른쪽 위 */
const lnD = (w, c) => `<line x1="-3" y1="-2" x2="33" y2="22" stroke="${c}" stroke-width="${w}"/>`; /* 왼쪽 위 → 오른쪽 아래 */
const hs = (cs, ws) => { ws = ws || cs.map(() => 1); const t = ws.reduce((a, b) => a + b, 0); let y = 0; return cs.map((c, i) => { const hh = H * ws[i] / t, s = rc(0, +y.toFixed(3), W, +(hh + .05).toFixed(3), c); y += hh; return s; }).join(''); };
const vs = cs => cs.map((c, i) => rc(i * W / cs.length, 0, W / cs.length + .05, H, c)).join('');
const star = (x, y, r, c, n = 5, k = .382, long) => {
  const p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n;
    const rr = i % 2 ? r * k : (long && i % long === 0 ? r * 1.25 : r);
    p.push(`${(x + rr * Math.cos(a)).toFixed(2)},${(y + rr * Math.sin(a)).toFixed(2)}`);
  }
  return pg(p.join(' '), c);
};
const UL = (c) => pg(`0,0 ${W},0 0,${H}`, c), LR = (c) => pg(`${W},0 ${W},${H} 0,${H}`, c);
const tri = (x, c) => pg(`0,0 ${x},${H / 2} 0,${H}`, c);
const half = (bw, bc, top, bot) => rc(0, 0, bw + .05, H, bc) + rc(bw, 0, W - bw, H / 2 + .05, top) + rc(bw, H / 2, W - bw, H / 2, bot);
const teeth = (base, tip, n, c) => { const s = H / n, p = ['0,0', `${base},0`]; for (let i = 0; i < n; i++) p.push(`${tip},${(s * (i + .5)).toFixed(2)}`, `${base},${(s * (i + 1)).toFixed(2)}`); p.push(`0,${H}`); return pg(p.join(' '), c); };
const ring = (x, y, R, n, r, c) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return star(+(x + R * Math.cos(a)).toFixed(2), +(y + R * Math.sin(a)).toFixed(2), r, c); }).join('');
const stripesN = (n, a, b) => hs(Array.from({ length: n }, (_, i) => i % 2 ? b : a));

/* id, 이름, 그림, 닮은꼴 그룹 */
const FL = [
  ['td', '차드', vs(['#002664', '#FECB00', '#C60C30']), 'V3'],
  ['ro', '루마니아', vs(['#002B7F', '#FCD116', '#CE1126']), 'V3'],
  ['ml', '말리', vs(['#14B53A', '#FCD116', '#CE1126']), 'V3 PAN'],
  ['gn', '기니', vs(['#CE1126', '#FCD116', '#009460']), 'V3 PAN'],
  ['sn', '세네갈', vs(['#00853F', '#FDEF42', '#E31B23']) + star(15, 10.4, 3.4, '#00853F'), 'V3 PAN CST'],
  ['cm', '카메룬', vs(['#007A5E', '#CE1126', '#FCD116']) + star(15, 10.4, 3.4, '#FCD116'), 'V3 PAN CST'],
  ['ci', '코트디부아르', vs(['#F77F00', '#FFFFFF', '#009E60']), 'V3'],
  ['ng', '나이지리아', vs(['#008751', '#FFFFFF', '#008751']), 'V3'],
  ['ga', '가봉', hs(['#009E60', '#FCD116', '#3A75C4']), 'H3 HGB'],
  ['sl', '시에라리온', hs(['#1EB53A', '#FFFFFF', '#0072C6']), 'H3 HGB'],
  ['lt', '리투아니아', hs(['#FDB913', '#006A44', '#C1272D']), 'H3 PAN'],
  ['bo', '볼리비아', hs(['#D52B1E', '#F9E300', '#007934']), 'H3 PAN'],
  ['gh', '가나', hs(['#CE1126', '#FCD116', '#006B3F']) + star(15, 10.4, 3.4, '#000000'), 'PAN CST'],
  ['mm', '미얀마', hs(['#FECB00', '#34B233', '#EA2839']) + star(15, 10.9, 7, '#FFFFFF'), 'PAN CST'],
  ['ee', '에스토니아', hs(['#0072CE', '#000000', '#FFFFFF']), 'H3'],
  ['am', '아르메니아', hs(['#D90012', '#0033A0', '#F2A800']), 'H3'],
  ['bg', '불가리아', hs(['#FFFFFF', '#00966E', '#D62612']), 'H3'],
  ['ye', '예멘', hs(['#CE1126', '#FFFFFF', '#000000']), 'H3 ARAB'],
  ['lv', '라트비아', hs(['#9E3039', '#FFFFFF', '#9E3039'], [2, 1, 2]), 'H3 FIM SER'],
  ['gm', '감비아', hs(['#CE1126', '#FFFFFF', '#0C1C8C', '#FFFFFF', '#3A7728'], [6, 1, 4, 1, 6]), 'HGB FIM'],
  ['mu', '모리셔스', hs(['#EA2839', '#1A206D', '#FFD500', '#00A551']), 'HGB'],
  ['bw', '보츠와나', hs(['#75AADB', '#FFFFFF', '#000000', '#FFFFFF', '#75AADB'], [9, 1, 4, 1, 9]), 'FIM BLU'],
  ['ne', '니제르', hs(['#E05206', '#FFFFFF', '#0DB02B']) + ci(15, 10, 2.6, '#E05206'), 'H3 DSC'],
  ['sd', '수단', hs(['#D21034', '#FFFFFF', '#000000']) + tri(10, '#007229'), 'ARAB TRI'],
  ['ss', '남수단', hs(['#000000', '#FFFFFF', '#DA121A', '#FFFFFF', '#078930'], [6, 1, 6, 1, 6]) + tri(12, '#0F47AF') + star(4.2, 10.3, 2.6, '#FCDD09'), 'ARAB TRI FIM'],
  ['kw', '쿠웨이트', hs(['#007A3D', '#FFFFFF', '#CE1126']) + pg('0,0 7.5,6.67 7.5,13.33 0,20', '#000000'), 'ARAB TRI'],
  ['ae', '아랍에미리트', hs(['#00732F', '#FFFFFF', '#000000']) + rc(0, 0, 7.5, H, '#FF0000'), 'ARAB HLF'],
  ['ly', '리비아', hs(['#E70013', '#000000', '#239E46'], [1, 2, 1]) + ci(13.8, 10, 3, '#FFFFFF') + ci(14.8, 10, 2.5, '#000000') + star(17.6, 10.2, 1.3, '#FFFFFF'), 'ARAB DSC'],
  ['bh', '바레인', rc(0, 0, W, H, '#CE1126') + teeth(7.5, 11, 5, '#FFFFFF'), 'SER'],
  ['qa', '카타르', rc(0, 0, W, H, '#8A1538') + teeth(9, 12, 9, '#FFFFFF'), 'SER'],
  ['km', '코모로', hs(['#FFC61E', '#FFFFFF', '#CE1126', '#3A75C4']) + tri(12, '#3D8E33') + ci(4.4, 10, 3.4, '#FFFFFF') + ci(5.7, 10, 2.9, '#3D8E33') + [7.3, 9.1, 10.9, 12.7].map(y => star(6.5, y, .75, '#FFFFFF')).join(''), 'TRI DSC'],
  ['dj', '지부티', hs(['#6AB2E7', '#12AD2B']) + tri(13, '#FFFFFF') + star(4.6, 10.3, 2.3, '#D7141A'), 'TRI HGB'],
  ['bs', '바하마', hs(['#00778B', '#FFC72C', '#00778B']) + tri(13, '#000000'), 'TRI'],
  ['st', '상투메프린시페', hs(['#12AD2B', '#FFCE00', '#12AD2B'], [2, 3, 2]) + tri(9, '#D21034') + star(15, 10.3, 2.2, '#000000') + star(23, 10.3, 2.2, '#000000'), 'TRI PAN'],
  ['bj', '베냉', half(12, '#008751', '#FCD116', '#E8112D'), 'HLF PAN'],
  ['gw', '기니비사우', half(10, '#CE1126', '#FCD116', '#009E49') + star(5, 10.4, 2.8, '#000000'), 'HLF PAN'],
  ['mg', '마다가스카르', half(10, '#FFFFFF', '#FC3D32', '#007E3A'), 'HLF'],
  ['bf', '부르키나파소', hs(['#EF2B2D', '#009E49']) + star(15, 10.4, 3.4, '#FCD116'), 'HLF PAN CST'],
  ['tg', '토고', hs(['#006A4E', '#FFCE00', '#006A4E', '#FFCE00', '#006A4E']) + rc(0, 0, 12, 12, '#D21034') + star(6, 6.3, 3.4, '#FFFFFF'), 'CAN PAN'],
  ['lr', '라이베리아', stripesN(11, '#BF0A30', '#FFFFFF') + rc(0, 0, 9.09, 9.09, '#002868') + star(4.55, 4.8, 3, '#FFFFFF'), 'CAN'],
  ['cf', '중앙아프리카공화국', hs(['#003082', '#FFFFFF', '#289728', '#FFCE00']) + rc(12.5, 0, 5, H, '#D21034') + star(4.5, 2.7, 1.9, '#FFCE00'), 'CAN'],
  ['sc', '세이셸', pg('0,20 0,0 10,0', '#003F87') + pg('0,20 10,0 20,0', '#FCD856') + pg('0,20 20,0 30,0 30,6.67', '#D62828') + pg('0,20 30,6.67 30,13.33', '#FFFFFF') + pg('0,20 30,13.33 30,20', '#007A3D'), 'DIA'],
  ['gy', '가이아나', rc(0, 0, W, H, '#009E49') + tri(30, '#FFFFFF') + pg('0,1 28,10 0,19', '#FCD116') + tri(15, '#000000') + pg('0,1.5 13.2,10 0,18.5', '#CE1126'), 'TRI'],
  ['sr', '수리남', hs(['#377E3F', '#FFFFFF', '#B40A2D', '#FFFFFF', '#377E3F'], [2, 1, 4, 1, 2]) + star(15, 10.4, 3.6, '#ECC81D'), 'FIM CST CAN'],
  ['nr', '나우루', rc(0, 0, W, H, '#002B7F') + rc(0, 9.4, W, 1.2, '#FFC61E') + star(7, 14.6, 2.9, '#FFFFFF', 12, .55), 'BLU'],
  ['pw', '팔라우', rc(0, 0, W, H, '#4AADD6') + ci(13.5, 10, 6, '#FFDE00'), 'DSC BLU'],
  ['mh', '마셜 제도', rc(0, 0, W, H, '#003893') + pg('0,19.5 30,0 30,3', '#DD7500') + pg('0,19.5 30,3 30,6', '#FFFFFF') + star(6.5, 6, 3.8, '#FFFFFF', 24, .55, 6), 'BLU DIA'],
  ['fm', '미크로네시아', rc(0, 0, W, H, '#75B2DD') + star(15, 5, 2, '#FFFFFF') + star(9.5, 10.2, 2, '#FFFFFF') + star(20.5, 10.2, 2, '#FFFFFF') + star(15, 15.4, 2, '#FFFFFF'), 'BLU'],
  ['so', '소말리아', rc(0, 0, W, H, '#4189DD') + star(15, 10.6, 5, '#FFFFFF'), 'BLU CST'],
  ['lc', '세인트루시아', rc(0, 0, W, H, '#65CFFF') + pg('15,2.5 21.5,17.5 8.5,17.5', '#FFFFFF') + pg('15,4.6 20.2,17.5 9.8,17.5', '#000000') + pg('15,10 21.5,17.5 8.5,17.5', '#FCD116'), 'BLU'],
  ['tt', '트리니다드토바고', rc(0, 0, W, H, '#DA1A35') + lnD(7.5, '#FFFFFF') + lnD(5.5, '#000000'), 'DIA'],
  ['la', '라오스', hs(['#CE1126', '#002868', '#CE1126'], [1, 2, 1]) + ci(15, 10, 4, '#FFFFFF'), 'DSC'],
  ['bd', '방글라데시', rc(0, 0, W, H, '#006A4E') + ci(13.5, 10, 6, '#F42A41'), 'DSC'],
  ['mv', '몰디브', rc(0, 0, W, H, '#D21034') + rc(5, 5, 20, 10, '#007E3A') + ci(15.3, 10, 3.6, '#FFFFFF') + ci(16.7, 10, 3.1, '#007E3A'), 'DSC'],
  ['mr', '모리타니', hs(['#D01C1F', '#00A95C', '#D01C1F'], [3, 14, 3]) + ci(15, 10.4, 5.2, '#FFD700') + ci(15, 8.2, 4.6, '#00A95C') + star(15, 7.4, 2, '#FFD700'), 'DSC'],
  ['tz', '탄자니아', UL('#1EB53A') + LR('#00A3DD') + ln(6.6, '#FCD116') + ln(4.6, '#000000'), 'DIA'],
  ['na', '나미비아', UL('#003580') + LR('#009543') + ln(7, '#FFFFFF') + ln(5.4, '#D21034') + star(6, 5, 3.3, '#FFCE00', 12, .6) + ci(6, 5, 1.7, '#003580') + ci(6, 5, 1.35, '#FFCE00'), 'DIA'],
  ['cg', '콩고', UL('#009543') + LR('#DC241F') + ln(6.4, '#FBDE4A'), 'DIA'],
  ['cd', '콩고민주공화국', rc(0, 0, W, H, '#007FFF') + ln(6.2, '#F7D618') + ln(4.4, '#CE1021') + star(5.6, 5, 3.3, '#F7D618'), 'DIA BLU'],
  ['kn', '세인트키츠네비스', UL('#009E49') + LR('#CE1126') + ln(7.6, '#FCD116') + ln(5.6, '#000000') + star(10.5, 13.2, 2, '#FFFFFF') + star(19.5, 7.2, 2, '#FFFFFF'), 'DIA'],
  ['cv', '카보베르데', hs(['#003893', '#FFFFFF', '#CF2027', '#FFFFFF', '#003893'], [6, 1, 1, 1, 3]) + ring(11.25, 12.5, 5.2, 10, .95, '#F7D116'), 'BLU FIM']
];
const ID = FL.map(f => f[0]), NM = {}, ART_ = {}, GR = {};
for (const [id, nm, art, g] of FL) { NM[id] = nm; ART_[id] = art; GR[id] = g.split(' '); }
const SIM = (a, b) => GR[a].filter(g => GR[b].includes(g)).length;
const flag = id => `<svg viewBox="0 0 30 20" class="g-mm-fl" aria-hidden="true">${ART_[id] || ''}<rect x=".2" y=".2" width="29.6" height="19.6" fill="none" stroke="#0000002e" stroke-width=".4"/></svg>`;
const fname = id => NM[id] || '';

/* 튜토리얼 봇용 고정 난수 0~1 (같은 판·봇·라운드면 같은 값) */
const rf = (...a) => { let x = 2166136261; for (const ch of a.join('|')) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822507) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const tm = (ts, ms) => h.timer ? h.timer(ts, ms) : `${h.until(ts)}초`;
const av = (p, z) => h.avatar ? h.avatar(p, z || 28) : '';
const dots = (r, R) => `<span class="g-mm-rd" aria-label="라운드 ${r}/${R}">${Array.from({ length: R }, (_, i) => `<i class="${i + 1 < r ? 'd' : i + 1 === r ? 'c' : ''}"></i>`).join('')}</span>`;
const PHI = { show: 'ph-eye', pick: 'ph-hand-pointing', res: 'ph-flag-checkered' };
document.head.insertAdjacentHTML('beforeend', `<style>
.g-memory .g-mm-rd{display:inline-flex;gap:5px;align-items:center;vertical-align:middle}
.g-memory .g-mm-rd i{width:10px;height:10px;border-radius:50%;background:#ddd}
.g-memory .g-mm-rd i.d{background:#000}.g-memory .g-mm-rd i.c{background:#fff;box-shadow:0 0 0 2px #000;width:12px;height:12px}
.g-memory .g-mm-t .mk{position:absolute;bottom:-6px;right:-6px;font-size:20px;background:#fff;border-radius:50%;line-height:1}
.g-memory .g-mm-t.ok .mk{color:#1f7a3a}.g-memory .g-mm-t.bad .mk{color:#c2261d}
.g-memory .g-mm-pl{display:grid;gap:8px;margin-top:14px}
.g-memory .g-mm-bar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;font-size:14px}
.g-memory .g-mm-bar .nm{display:flex;align-items:center;gap:6px;font-weight:700;min-width:90px;max-width:140px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.g-memory .g-mm-bar .tr{display:flex;height:16px;border-radius:999px;background:var(--card);overflow:hidden}
.g-memory .g-mm-bar .tr span{height:100%;background:#000;border-right:2px solid #fff}
.g-memory .g-mm-bar .tr span.bn{background:#c89b3c}
.g-memory .g-mm-bar b{font-variant-numeric:tabular-nums}
.g-memory .g-mm-pips{display:flex;gap:3px}.g-memory .g-mm-pips i{width:12px;height:12px;border-radius:3px;background:#ddd}.g-memory .g-mm-pips i.on{background:#1f7a3a}
.g-memory .g-mm-board{background:linear-gradient(#f6f6f6,#e8e8e8);border-radius:18px;padding:14px 10px;box-shadow:inset 0 0 0 1px #dadada}
.g-memory .g-mm-show{display:grid;grid-template-columns:repeat(var(--sc,4),minmax(0,1fr));gap:10px;max-width:calc(var(--sc,4)*130px);margin:0 auto}
.g-memory .g-mm-grid{display:grid;grid-template-columns:repeat(var(--gc,5),minmax(0,1fr));gap:8px;max-width:calc(var(--gc,5)*104px);margin:0 auto}
@media(max-width:560px){.g-memory .g-mm-show,.g-memory .g-mm-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}}
.g-memory .g-mm-t{position:relative;aspect-ratio:4/3;min-height:44px;border:0;border-radius:10px;padding:0;display:grid;place-items:center;cursor:pointer;
  background:linear-gradient(160deg,#fff,#f1f1f1);box-shadow:inset 0 -3px 0 #d4d4d4,inset 0 0 0 1px #dedede,0 2px 0 #c4c4c4,0 4px 8px rgba(0,0,0,.12);transition:transform .1s}
.g-memory .g-mm-show .g-mm-t{cursor:default}
.g-memory .g-mm-fl{width:84%;height:auto;display:block;border-radius:2px}
.g-memory button.g-mm-t:hover:not(:disabled){transform:translateY(-2px)}
.g-memory .g-mm-t:disabled{cursor:default}
.g-memory .g-mm-t.sel{transform:translateY(2px);box-shadow:inset 0 0 0 3px #000,0 1px 0 #000}
.g-memory .g-mm-t.ok{box-shadow:inset 0 0 0 4px #1f7a3a,0 2px 0 #1f7a3a}
.g-memory .g-mm-t.miss{box-shadow:inset 0 0 0 3px #1f7a3a;outline:2px dashed #1f7a3a;outline-offset:-7px;opacity:.85}
.g-memory .g-mm-t.bad{box-shadow:inset 0 0 0 4px #c2261d,0 2px 0 #c2261d;opacity:.85}
.g-memory .g-mm-t.dim{opacity:.35}
.g-memory .g-mm-t i{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#000;color:#fff;font:700 11px/20px Inter,sans-serif;font-style:normal}
.g-memory .g-mm-dots{display:flex;gap:6px;justify-content:center;margin-top:12px}
.g-memory .g-mm-dots span{width:14px;height:14px;border-radius:50%;background:#d6d6d6}
.g-memory .g-mm-dots span.on{background:#000}
.g-memory .g-mm-sub{margin:16px 0 8px;font-size:15px;font-weight:700}
.g-memory .g-mm-lg{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px 8px}
.g-memory .g-mm-lg figure{margin:0;display:grid;gap:4px;justify-items:center;text-align:center;font-size:12px;line-height:1.25;word-break:keep-all}
.g-memory .g-mm-lg figure .g-mm-fl{width:64px;box-shadow:0 1px 3px rgba(0,0,0,.18)}
.g-memory .g-mm-lg figure.out{opacity:.55}
.g-memory .g-mm-lg figure small{color:#6b6b6b;font-size:11px}
.g-memory .g-mm-cf{display:grid;gap:6px;font-size:13px}
.g-memory .g-mm-cf div{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.g-memory .g-mm-cf .g-mm-fl{width:42px;flex:none}
</style>`);

const mini = (id, x, y, w, hit) => `<g transform="translate(${x} ${y})"><rect x="-6" y="-5" width="${w + 12}" height="${w * 2 / 3 + 10}" rx="8" fill="#fff" stroke="${hit ? '#000' : '#e0e0e0'}" stroke-width="${hit ? 3 : 1.5}"/><svg width="${w}" height="${w * 2 / 3}" viewBox="0 0 30 20">${ART_[id]}</svg></g>`;
const ART = `<svg viewBox="0 0 400 300"><defs><radialGradient id="mmBg" cx=".5" cy=".2"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e9e9e9"/></radialGradient></defs><rect width="400" height="300" fill="url(#mmBg)"/><ellipse cx="200" cy="268" rx="150" ry="12" fill="#000" opacity=".1"/>
${['td', 'gn', 'ro', 'bj', 'sc', 'gw', 'ml', 'qa', 'bh'].map((id, i) => mini(id, 92 + (i % 3) * 82, 42 + Math.floor(i / 3) * 70, 60, [0, 4, 8].includes(i))).join('')}</svg>`;

function makeRound(cf) {
  const shown = h.shuffle(ID).slice(0, cf.show);
  const inn = h.shuffle(shown).slice(0, cf.inn);
  const S = new Set(shown), I = new Set(inn), need = cf.grid - cf.inn;
  const rest = h.shuffle(ID.filter(id => !S.has(id)));
  const dec = [], used = new Set();
  const add = id => { if (id && !used.has(id) && dec.length < need) { used.add(id); dec.push(id); } };
  /* 1) 본 국기마다 가장 닮은 짝을 확률적으로 판에 넣음 (상: 전부) */
  for (const s of h.shuffle(shown)) {
    if (Math.random() >= cf.pair) continue;
    let best = null, bs = 0;
    for (const c of rest) if (!used.has(c)) { const v = SIM(s, c) + Math.random() * .5; if (SIM(s, c) && v > bs) { bs = v; best = c; } }
    add(best);
  }
  /* 2) 남은 함정 중 sim 비율만큼은 닮은 순, 나머지는 무작위 */
  const left = need - dec.length, nSim = Math.round(left * cf.sim);
  const scored = rest.filter(c => !used.has(c)).map(c => { let v = 0; for (const s of shown) v += SIM(s, c) * (I.has(s) ? 1.5 : 1); return [c, v + Math.random() * 1.5]; }).sort((a, b) => b[1] - a[1]);
  scored.slice(0, nSim).forEach(x => add(x[0]));
  h.shuffle(rest).forEach(add);
  const grid = h.shuffle(inn.concat(dec));
  const ans = grid.map((id, i) => S.has(id) ? i : -1).filter(i => i >= 0);
  return { shown, grid, ans };
}
function validPick(a, cf) {
  return a && Array.isArray(a.p) && a.p.length === cf.inn && new Set(a.p).size === cf.inn && a.p.every(i => Number.isInteger(i) && i >= 0 && i < cf.grid);
}
/* 결과 화면: 잘못 고른 국기가 어떤 '본 국기'와 닮았는지 */
const twin = (id, shown) => { let b = null, bv = 0; for (const s of shown) { const v = SIM(id, s); if (v > bv) { bv = v; b = s; } } return b; };

BIS.reg('memory', {
  name: '기억 패턴', cat: 'puzzle', tag: '순간 기억', min: 1, time: '약 6분', noChat: true,
  blurb: '잠깐 본 낯선 국기들. 닮은꼴 사이에 섞여 든 그 국기들을 찾아내라.',
  diffs: ['8개 중 5개 · 12초', '10개 중 6개 · 12초', '12개 중 7개 · 11초'],
  art: ART,
  icon: `<svg viewBox="0 0 64 64"><rect x="6" y="6" width="52" height="52" rx="8" fill="#f2f2f4" stroke="#3a3a40" stroke-width="2"/><svg x="11" y="12" width="42" height="28" viewBox="0 0 30 20">${ART_.bj}</svg><svg x="11" y="34" width="27" height="18" viewBox="0 0 30 20">${ART_.gw}</svg><rect x="11" y="34" width="27" height="18" fill="none" stroke="#000" stroke-width="2.5"/></svg>`,
  rules: [
    '라운드가 시작되면 생소한 국기 여러 장이 잠깐 나타나요. 나라 이름은 나오지 않으니 색·띠 방향·무늬를 기억하세요.',
    '그다음 큰 판이 나와요. 이 중 정해진 수의 칸만 방금 본 국기예요. 색만 바뀌거나 띠 방향이 다른 닮은꼴 국기가 함정으로 섞여 있어요.',
    '제한 시간 안에 그 칸들을 골라 제출하세요. 맞힌 칸마다 1점, 모두 맞히면 보너스 2점. 나라 이름은 결과 화면에서 공개돼요.',
    '난이도가 높을수록 보는 국기가 많고 시간이 짧으며, 닮은꼴 함정이 늘어나요. 5라운드 합계가 가장 높은 사람이 이겨요.'
  ],
  init(order, now, R) {
    const cf = Object.assign({}, h.byDiff(R, CFG));
    return Object.assign({ r: 1, R: ROUNDS, cf, phase: 'show', until: now + cf.showMs, rs: {}, hist: [] }, makeRound(cf));
  },
  timer(st) { return st ? st.until : null; },
  pending(c) { const st = c.st; return st.phase === 'pick' ? c.order.filter(p => c.present.has(p) && !(c.acts[p] && c.acts[p].r === st.r && validPick(c.acts[p], st.cf))) : []; },
  resolve(R, acts, present, now) {
    const st = R.st;
    if (st.phase === 'show') {
      if (now < st.until) return false;
      st.phase = 'pick'; st.until = now + st.cf.pickMs; return true;
    }
    if (st.phase === 'pick') {
      const live = R.order.filter(p => present.has(p));
      const IN = st.cf.inn, sub = p => acts[p] && acts[p].r === st.r && validPick(acts[p], st.cf);
      if (now < st.until && !(live.length && live.every(sub))) return false;
      const S = new Set(st.shown); st.rs = {};
      for (const p of R.order) {
        if (!sub(p)) continue;
        const pk = acts[p].p.slice(), cnt = pk.filter(i => S.has(st.grid[i])).length; /* 국기 id 기준 판정 */
        const s = cnt + (cnt === IN ? 2 : 0);
        R.score[p] = (R.score[p] || 0) + s;
        st.rs[p] = { p: pk, c: cnt, s };
      }
      st.hist.push({ r: st.r, rs: Object.fromEntries(Object.entries(st.rs).map(([p, x]) => [p, x.s])) });
      st.phase = 'res'; st.until = now + RES_MS; return true;
    }
    if (now < st.until) return false;
    if (st.r >= st.R) { R.phase = 'end'; return true; }
    Object.assign(st, makeRound(st.cf), { r: st.r + 1, phase: 'show', until: now + st.cf.showMs, rs: {} });
    return true;
  },
  view(c) {
    const st = c.st, u = c.ui, cf = st.cf, IN = cf.inn;
    if (u.r !== st.r) { u.r = st.r; u.sel = []; }
    const label = { show: '기억하세요', pick: `${IN}개 찾기`, res: '결과' }[st.phase];
    const total = { show: cf.showMs, pick: cf.pickMs, res: RES_MS }[st.phase];
    let out = `<div class="phase"><h2><i class="ph ${PHI[st.phase]}"></i> ${label} ${dots(st.r, st.R)}</h2>${tm(st.until, total)}</div>`;
    if (st.phase === 'show') {
      /* 게임 중에는 나라 이름을 숨김(title·aria-label에도 넣지 않음) */
      out += `<div class="g-mm-board"><div class="g-mm-show" style="--sc:${cf.sc}">${st.shown.map((id, i) => `<span class="g-mm-t pop" style="animation-delay:${i * 50}ms" aria-label="국기 ${i + 1}">${flag(id)}</span>`).join('')}</div></div>`;
      return out + scoreHTML(c);
    }
    const mine = c.acts[c.me], done = !!(mine && mine.r === st.r && validPick(mine, cf));
    if (st.phase === 'pick') {
      const sel = done ? mine.p : u.sel, can = c.inGame && !done;
      if (!c.inGame) out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
      else if (done) out += `<p class="banner ok pop"><i class="ph-fill ph-check-circle"></i> 제출 완료 · 기다리는 중</p>`;
      out += `<div class="g-mm-board"><div class="g-mm-grid" style="--gc:${cf.gc}">${st.grid.map((id, i) => { const k = sel.indexOf(i); return `<button class="g-mm-t${k >= 0 ? ' sel' : ''}" data-act="memory-pick" data-i="${i}" ${can ? '' : 'disabled'} aria-label="${i + 1}번 국기" aria-pressed="${k >= 0}">${flag(id)}${k >= 0 ? `<i>${k + 1}</i>` : ''}</button>`; }).join('')}</div>
        <div class="g-mm-dots" aria-label="${sel.length}개 선택">${Array.from({ length: IN }, (_, i) => `<span class="${i < sel.length ? 'on' : ''}"></span>`).join('')}</div></div>`;
      if (can) out += `<div class="row gap" style="justify-content:center"><button class="btn" data-act="memory-clear" ${u.sel.length ? '' : 'disabled'}><i class="ph ph-arrow-counter-clockwise"></i> 다시 고르기</button><button class="btn pri lg" data-act="memory-submit" ${u.sel.length === IN ? '' : 'disabled'}><i class="ph ph-paper-plane-tilt"></i> 제출</button></div>`;
      return out + scoreHTML(c);
    }
    const A = new Set(st.ans), my = st.rs[c.me], pk = my ? my.p : [], G = new Set(st.grid);
    out += my ? `<p class="banner ${my.c === IN ? 'ok' : my.c ? 'info' : 'bad'} pop"><i class="ph-fill ${my.c === IN ? 'ph-star' : my.c ? 'ph-check-circle' : 'ph-x-circle'}"></i> ${my.c}/${IN} 맞힘 · +${my.s}${my.c === IN ? ' (보너스)' : ''}</p>` : (c.inGame ? `<p class="banner bad pop">미제출</p>` : '');
    out += `<div class="g-mm-board"><div class="g-mm-grid" style="--gc:${cf.gc}">${st.grid.map((id, i) => {
      const cls = A.has(i) ? (pk.includes(i) || !c.inGame ? ' ok pop' : ' miss pop') : pk.includes(i) ? ' bad' : ' dim';
      const mk = A.has(i) ? (pk.includes(i) ? 'ph-check-circle' : 'ph-question') : pk.includes(i) ? 'ph-x-circle' : '';
      return `<span class="g-mm-t${cls}" title="${h.esc(fname(id))}" aria-label="${h.esc(fname(id))}${A.has(i) ? ' 정답' : ''}">${flag(id)}${mk ? `<i class="mk ph-fill ${mk}"></i>` : ''}</span>`;
    }).join('')}</div></div>`;
    const bad = pk.filter(i => !A.has(i)).map(i => st.grid[i]);
    if (bad.length) out += `<h3 class="g-mm-sub"><i class="ph ph-arrows-left-right"></i> 헷갈린 국기</h3><div class="g-mm-cf">${bad.map(id => { const t = twin(id, st.shown); return `<div>${flag(id)}<b>${h.esc(fname(id))}</b>${t ? `<span>↔ 본 국기</span>${flag(t)}<b>${h.esc(fname(t))}</b>` : ''}</div>`; }).join('')}</div>`;
    out += `<h3 class="g-mm-sub"><i class="ph ph-eye"></i> 처음 본 국기 ${st.shown.length}장 <small class="mut">(흐린 것은 판에 없던 국기)</small></h3><div class="g-mm-lg">${st.shown.map(id => `<figure class="${G.has(id) ? '' : 'out'}">${flag(id)}<figcaption>${h.esc(fname(id))}</figcaption></figure>`).join('')}</div>`;
    out += `<div class="g-mm-pl">${c.order.map(p => { const x = st.rs[p]; return `<div class="g-mm-bar"><span class="nm">${av(p, 24)}${h.esc(c.nm(p))}</span><span class="g-mm-pips">${Array.from({ length: IN }, (_, i) => `<i class="${x && i < x.c ? 'on' : ''}"></i>`).join('')}</span><b>${x ? '+' + x.s : '—'}</b></div>`; }).join('')}</div>`;
    return out;
  },
  onRender(c) {
    const st = c.st; if (!st || st.phase !== 'res') return;
    const my = st.rs[c.me]; if (!my || my.c !== st.cf.inn) return;
    const k = 'mm' + st.r; if (c.ui.cf === k) return; c.ui.cf = k;
    if (h.confetti) h.confetti();
  },
  endView(c) { return scoreHTML(c); },
  mon(c) {
    const st = c.st, cf = st.cf, IN = cf.inn, rows = {};
    const sub = p => { const a = c.acts[p]; return a && a.r === st.r && validPick(a, cf) ? a : null; };
    for (const p of c.order) {
      if (st.phase === 'show') rows[p] = { s: 'play', t: '기억하는 중' };
      else if (st.phase === 'pick') { const a = sub(p); rows[p] = a ? { s: 'done', t: '제출함', at: a.at } : { s: 'play', t: '고르는 중' }; }
      else { const x = st.rs[p]; rows[p] = !x ? { s: 'bad', t: '미제출' } : { s: x.c === IN ? 'ok' : x.c ? 'done' : 'bad', t: `${x.c}/${IN} 맞힘 · +${x.s}`, p: x.c / IN }; }
    }
    const n = c.order.filter(sub).length;
    return { head: `라운드 ${st.r} / ${st.R} · ${{ show: '기억하기', pick: '고르기', res: '결과' }[st.phase]}`, until: st.until, total: { show: cf.showMs, pick: cf.pickMs, res: RES_MS }[st.phase], rows,
      note: st.phase === 'show' ? `국기 ${cf.show}장을 기억하는 중` : st.phase === 'pick' ? `${c.order.length}명 중 ${n}명 제출` : (n => n ? `${n}명이 모두 맞힘` : '모두 맞힌 사람 없음')(c.order.filter(p => st.rs[p] && st.rs[p].c === IN).length) };
  },
  bot(c, pid) {
    const st = c.st, cf = st.cf, a = c.acts[pid];
    if (st.phase !== 'pick' || (a && a.r === st.r && validPick(a, cf))) return null;
    const k = [(c.R && c.R.gid) || '', pid, st.r], el = c.now - (st.until - cf.pickMs);
    if (el < cf.pickMs * (0.2 + rf(...k, 't') * 0.5)) return null;
    const A = new Set(st.ans), ord = arr => arr.slice().sort((x, y) => rf(...k, x) - rf(...k, y));
    const hit = Math.max(0, cf.inn - Math.floor(rf(...k, 'n') * 3));
    const p = ord(st.ans).slice(0, hit).concat(ord(st.grid.map((_, i) => i).filter(i => !A.has(i))).slice(0, cf.inn - hit));
    return { r: st.r, p, _d: 400 };
  },
  tip(c) {
    const st = c.st, a = c.acts[c.me];
    if (st.phase === 'show') return '국기들의 색·띠 방향·무늬를 잘 기억해 두세요.';
    if (st.phase === 'pick') return a && a.r === st.r && validPick(a, st.cf) ? '제출했어요. 다른 사람을 기다리세요.' : `방금 본 국기 ${st.cf.inn}개를 판에서 골라 제출하세요.`;
    return '맞힌 칸과 헷갈린 국기를 확인하고 다음 라운드를 기다리세요.';
  },
  acts: {
    'memory-pick': (el, c) => {
      const st = c.st, u = c.ui, i = +el.dataset.i, IN = st.cf.inn; if (st.phase !== 'pick' || !c.inGame || !u.sel) return;
      const k = u.sel.indexOf(i);
      if (k >= 0) u.sel.splice(k, 1); else if (u.sel.length < IN) u.sel.push(i); else { h.toast(`${IN}칸까지만 고를 수 있어요.`); return; }
      h.render();
    },
    'memory-clear': (el, c) => { c.ui.sel = []; h.render(); },
    'memory-submit': (el, c) => { const u = c.ui; if (!c.inGame || !u.sel || u.sel.length !== c.st.cf.inn) return; h.act({ r: c.st.r, p: u.sel.slice() }); }
  }
});
/* 미리보기·테스트용 */
BIS.games.memory._flags = { FL, flag, SIM, makeRound, CFG };
function scoreHTML(c) {
  const st = c.st; if (!st || !st.hist.length) return '';
  const IN = st.cf.inn, max = st.R * (IN + 2);
  return `<h3 style="margin:22px 0 8px;font-size:18px"><i class="ph ph-chart-bar-horizontal"></i> 누적 점수</h3><div class="g-mm-pl">${c.order.map(p => {
    const tot = st.hist.reduce((s, x) => s + (x.rs[p] || 0), 0);
    return `<div class="g-mm-bar"><span class="nm">${av(p, 24)}${h.esc(c.nm(p))}</span><span class="tr">${st.hist.map(x => { const v = x.rs[p] || 0; return v ? `<span class="${v > IN ? 'bn' : ''}" style="width:${(v / max * 100).toFixed(1)}%" title="${x.r}R +${v}"></span>` : ''; }).join('')}</span><b>${tot}</b></div>`;
  }).join('')}</div>`;
}
})();
