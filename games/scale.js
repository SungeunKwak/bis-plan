/* 저울 추리: 저울 6번으로 상자 5개의 무게를 모두 알아내기 */
(function(){
const { h } = BIS;
/* 난이도: 하 / 중 / 상 — 상자 수, 저울 횟수, 최대 무게, 제한 시간 */
const CFG = [
  { k: 5, tries: 6, max: 20, limit: 600000 },
  { k: 5, tries: 5, max: 40, limit: 480000 },
  { k: 6, tries: 6, max: 50, limit: 600000 }
];
const L = ['A', 'B', 'C', 'D', 'E', 'F'];
const BC = ['#e63946', '#f77f00', '#2a9d8f', '#1d4ed8', '#7c3aed', '#ec4899'];

if (typeof document !== 'undefined') document.head.insertAdjacentHTML('beforeend', `<style>
.g-scale .sc-wrap{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:16px;align-items:start}
@media(max-width:760px){.g-scale .sc-wrap{grid-template-columns:minmax(0,1fr)}}
.g-scale .sc-desk{background:linear-gradient(#fff 0 70%,#f3f3f3 70%);border-radius:16px;box-shadow:var(--sh1);padding:16px}
.g-scale .sc-svg{display:block;width:100%;height:auto}
.g-scale .sc-blocks{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:12px}
.g-scale .sc-b{position:relative;width:60px;height:60px;border:0;border-radius:10px;color:#fff;font:700 24px/1 Inter,sans-serif;cursor:pointer;
  box-shadow:inset 0 3px 0 rgba(255,255,255,.35),inset 0 -6px 0 rgba(0,0,0,.25),0 4px 8px rgba(0,0,0,.18);text-shadow:0 1px 0 rgba(0,0,0,.3);transition:transform .12s}
.g-scale .sc-b:hover:not(:disabled){transform:translateY(-3px)}
.g-scale .sc-b.sel{transform:translateY(-6px);box-shadow:0 0 0 3px #fff,0 0 0 5px #000,0 8px 12px rgba(0,0,0,.2)}
.g-scale .sc-b i{position:absolute;top:-8px;right:-8px;background:#000;color:#fff;border-radius:50%;font-size:14px;padding:3px}
.g-scale .sc-act{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;margin-top:14px}
.g-scale .sc-dots{display:flex;gap:6px;align-items:center}
.g-scale .sc-dots span{width:14px;height:14px;border-radius:50%;background:#000;box-shadow:inset 0 -2px 0 rgba(255,255,255,.2)}
.g-scale .sc-dots span.off{background:#e2e2e2;box-shadow:none}
.g-scale .sc-side{display:grid;gap:12px}
.g-scale .sc-log{display:grid;gap:8px}
.g-scale .sc-rec{display:flex;align-items:center;gap:8px;background:#fff;border-radius:12px;padding:8px 12px;box-shadow:inset 0 0 0 1px var(--line)}
.g-scale .sc-rec .eq{margin-left:auto;display:flex;align-items:center;gap:6px;font:700 20px/1 Inter,sans-serif;font-variant-numeric:tabular-nums}
.g-scale .sc-rec .eq i{color:#a07a26}
.g-scale .sc-rec .k{font-size:12px;color:var(--mut);width:18px}
.g-scale .sc-empty{display:grid;place-items:center;gap:6px;padding:20px;color:var(--mut);text-align:center}
.g-scale .sc-empty i{font-size:40px;color:#c9c9c9}
.g-scale .sc-fin{display:grid;grid-template-columns:repeat(var(--k,5),minmax(0,1fr));gap:8px;margin-top:10px}
.g-scale .sc-fin label{display:grid;gap:6px;justify-items:center}
.g-scale .sc-fin input{text-align:center;padding:8px 2px;font-size:18px;font-weight:700;background:#fff}
.g-scale .sc-tag{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:7px;color:#fff;font:700 14px/1 Inter,sans-serif;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}
.g-scale .sc-res{display:grid;grid-template-columns:repeat(var(--k,5),minmax(0,1fr));gap:10px;margin-top:16px}
.g-scale .sc-rc{display:grid;justify-items:center;gap:6px;background:#fff;border-radius:16px;padding:14px 6px;box-shadow:var(--sh1)}
.g-scale .sc-rc b{font:700 26px/1 Inter,sans-serif}
.g-scale .sc-rc small{font-size:13px;display:flex;gap:3px;align-items:center}
.g-scale .sc-rc .y{color:var(--ok)}.g-scale .sc-rc .x{color:var(--bad)}
@media(max-width:420px){.g-scale .sc-b{width:52px;height:52px}.g-scale .sc-desk{padding:10px}}
</style>`);

const AV = (p, z) => h.avatar ? h.avatar(p, z || 22) : '';
let confGid = null;
const tag = i => `<span class="sc-tag" style="background:${BC[i]}">${L[i]}</span>`;
/* 양팔 저울: 왼쪽 접시에 상자, 오른쪽 접시에 합계가 새겨진 추 */
function cube(x, y, k, z) {
  return `<g transform="translate(${x} ${y})"><rect width="${z}" height="${z}" rx="5" fill="${BC[k]}"/><rect width="${z}" height="${z * .28}" rx="5" fill="#fff" opacity=".22"/><rect y="${z * .78}" width="${z}" height="${z * .22}" rx="4" fill="#000" opacity=".22"/><text x="${z / 2}" y="${z * .66}" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="${z * .5}" fill="#fff">${L[k]}</text></g>`;
}
function scaleSVG(b, sum) {
  const ang = sum == null ? (b.length ? -9 : 0) : 0, rad = ang * Math.PI / 180, R = 128, PX = 200, PY = 74;
  const lx = PX - R * Math.cos(rad), ly = PY - R * Math.sin(rad), rx = PX + R * Math.cos(rad), ry = PY + R * Math.sin(rad);
  const pan = (x, y, inner) => {
    const py = y + 96;
    return `<g><path d="M${x} ${y} L${x - 52} ${py} M${x} ${y} L${x} ${py - 4} M${x} ${y} L${x + 52} ${py}" stroke="#8a6a20" stroke-width="2" stroke-dasharray="4 2"/>
      <circle cx="${x}" cy="${y}" r="6" fill="url(#scB)" stroke="#6b5014"/>
      ${inner(x, py)}
      <path d="M${x - 64} ${py} Q${x} ${py + 34} ${x + 64} ${py} Z" fill="url(#scB)" stroke="#6b5014" stroke-width="2"/>
      <ellipse cx="${x}" cy="${py}" rx="64" ry="7" fill="#e9cf85" stroke="#6b5014" stroke-width="2"/></g>`;
  };
  const left = (x, py) => { const z = 34, g = 4, w = b.length * z + (b.length - 1) * g; return b.map((k, j) => cube(x - w / 2 + j * (z + g), py - z - 1, k, z)).join(''); };
  const right = (x, py) => `<g transform="translate(${x} ${py})"><path d="M-30 -2 L-22 -50 H22 L30 -2 Z" fill="url(#scW)" stroke="#5a5a5a" stroke-width="2"/><rect x="-9" y="-62" width="18" height="13" rx="5" fill="url(#scW)" stroke="#5a5a5a" stroke-width="2"/><path d="M-18 -44 H-14 L-20 -8 H-24 Z" fill="#fff" opacity=".45"/><text x="2" y="-17" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="${sum != null && sum > 99 ? 16 : 22}" fill="#1a1a1a">${sum == null ? '?' : sum}</text></g>`;
  return `<svg class="sc-svg" viewBox="0 0 400 300" role="img" aria-label="양팔 저울">
    <defs><linearGradient id="scB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5dc8e"/><stop offset=".5" stop-color="#c9a24a"/><stop offset="1" stop-color="#8a6a20"/></linearGradient>
    <linearGradient id="scW" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a9a9a"/><stop offset=".35" stop-color="#e6e6e6"/><stop offset="1" stop-color="#7a7a7a"/></linearGradient>
    <linearGradient id="scP" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6a20"/><stop offset=".4" stop-color="#f0d58a"/><stop offset="1" stop-color="#8a6a20"/></linearGradient></defs>
    <ellipse cx="200" cy="286" rx="150" ry="10" fill="#000" opacity=".12"/>
    <path d="M140 284 Q200 254 260 284 Z" fill="url(#scB)" stroke="#6b5014" stroke-width="2"/>
    <rect x="192" y="70" width="16" height="200" rx="5" fill="url(#scP)" stroke="#6b5014" stroke-width="1.5"/>
    <path d="M200 40 L186 70 H214 Z" fill="url(#scB)" stroke="#6b5014" stroke-width="2"/>
    <path d="M200 52 L${200 + 22 * Math.sin(rad)} ${52 + 22 * Math.cos(rad)}" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round"/>
    <g transform="rotate(${ang} ${PX} ${PY})"><rect x="${PX - R - 6}" y="${PY - 5}" width="${2 * R + 12}" height="10" rx="5" fill="url(#scB)" stroke="#6b5014" stroke-width="2"/><rect x="${PX - R}" y="${PY - 4}" width="${2 * R}" height="3" rx="1.5" fill="#fff" opacity=".45"/></g>
    <circle cx="${PX}" cy="${PY}" r="10" fill="url(#scB)" stroke="#6b5014" stroke-width="2"/><circle cx="${PX - 3}" cy="${PY - 3}" r="3" fill="#fff" opacity=".6"/>
    ${pan(lx, ly, left)}${pan(rx, ry, right)}
  </svg>`;
}

BIS.reg('scale', {
  name: '저울 추리', cat: 'coop', tag: '팀 논리 추리', min: 1, time: '10분', coop: true, noChat: false,
  blurb: '저울 횟수는 정해져 있다. 숨은 상자 무게를 모두 맞혀라.',
  diffs: ['상자 5 · 1~20 · 6번', '상자 5 · 1~40 · 5번', '상자 6 · 1~50 · 6번'],
  icon: `<svg viewBox="0 0 64 64"><path d="M32 10v44M20 56h24" stroke="#8a6a20" stroke-width="4" stroke-linecap="round"/><rect x="8" y="14" width="48" height="4" rx="2" fill="#c9a24a"/><path d="M4 34 Q14 44 24 34 Z M40 34 Q50 44 60 34 Z" fill="#c9a24a" stroke="#6b5014"/><path d="M14 18 L6 34 M14 18 L22 34 M50 18 L42 34 M50 18 L58 34" stroke="#8a6a20" stroke-width="1.5"/><rect x="8" y="24" width="12" height="10" rx="2" fill="#e63946"/><path d="M44 34 l3 -10 h6 l3 10 z" fill="#9a9a9a"/></svg>`,
  art: `<svg viewBox="0 0 400 300"><defs><linearGradient id="scaB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5dc8e"/><stop offset=".5" stop-color="#c9a24a"/><stop offset="1" stop-color="#8a6a20"/></linearGradient><linearGradient id="scaW" x1="0" x2="1"><stop offset="0" stop-color="#9a9a9a"/><stop offset=".35" stop-color="#eee"/><stop offset="1" stop-color="#777"/></linearGradient></defs><rect width="400" height="300" fill="#efefef"/><ellipse cx="200" cy="274" rx="150" ry="11" fill="#000" opacity=".13"/><path d="M140 272 Q200 240 260 272 Z" fill="url(#scaB)" stroke="#6b5014" stroke-width="2"/><rect x="192" y="66" width="16" height="190" rx="5" fill="url(#scaB)" stroke="#6b5014"/><g transform="rotate(-7 200 70)"><rect x="66" y="64" width="268" height="12" rx="6" fill="url(#scaB)" stroke="#6b5014" stroke-width="2"/></g><circle cx="200" cy="70" r="12" fill="url(#scaB)" stroke="#6b5014" stroke-width="2"/><path d="M73 86 L28 196 M73 86 L118 196 M327 54 L282 164 M327 54 L372 164" stroke="#8a6a20" stroke-width="2" stroke-dasharray="4 2"/><rect x="40" y="152" width="40" height="40" rx="6" fill="#e63946"/><rect x="40" y="152" width="40" height="11" rx="6" fill="#fff" opacity=".25"/><rect x="74" y="160" width="36" height="32" rx="6" fill="#1d4ed8"/><path d="M8 196 Q73 232 138 196 Z" fill="url(#scaB)" stroke="#6b5014" stroke-width="2"/><ellipse cx="73" cy="196" rx="65" ry="7" fill="#e9cf85" stroke="#6b5014" stroke-width="2"/><path d="M302 162 L310 118 H344 L352 162 Z" fill="url(#scaW)" stroke="#5a5a5a" stroke-width="2"/><rect x="318" y="106" width="18" height="13" rx="5" fill="url(#scaW)" stroke="#5a5a5a" stroke-width="2"/><path d="M262 164 Q327 200 392 164 Z" fill="url(#scaB)" stroke="#6b5014" stroke-width="2"/><ellipse cx="327" cy="164" rx="65" ry="7" fill="#e9cf85" stroke="#6b5014" stroke-width="2"/></svg>`,
  rules: [
    '상자 5~6개(난이도에 따라)에 서로 다른 정수 무게가 숨어 있어요. 무게 범위도 난이도에 따라 넓어져요.',
    `팀 전체가 저울을 정해진 횟수(5~6번)만 쓸 수 있어요. 상자 2개나 3개를 골라 올리면 합계 무게가 나와요 (1개만은 안 돼요).`,
    '누구나 저울을 쓸 수 있으니 채팅으로 계획을 세우고 올리세요.',
    '모든 상자의 무게를 알아냈다면 누구든 최종 답을 한 번 제출해요. 저울을 다 쓰기 전에 내도 돼요.',
    '제한 시간 안에 모두 맞히면 성공!'
  ],
  init(order, now, R) {
    const cf = h.byDiff(R, CFG);
    const w = h.shuffle(Array.from({ length: cf.max }, (_, i) => i + 1)).slice(0, cf.k);
    return { w, k: cf.k, max: cf.max, tries: cf.tries, limit: cf.limit, left: cf.tries, log: [], final: null, seen: {}, end: now + cf.limit, res: null };
  },
  timer(st) { return st.res ? null : st.end; },
  pending() { return []; },
  resolve(R, acts, present, now) {
    const st = R.st; if (st.res) return false;
    let ch = false;
    const list = Object.keys(acts).map(p => [p, acts[p]]).filter(([p, a]) => a && a.n > (st.seen[p] || 0)).sort((x, y) => x[1].n - y[1].n);
    for (const [p, a] of list) {
      st.seen[p] = a.n; ch = true;
      if (!R.order.includes(p)) continue;
      if (Array.isArray(a.final)) {
        const v = a.final.slice(0, st.k).map(x => x | 0);
        if (v.length !== st.k) continue;
        st.final = { v, p };
        st.res = v.every((x, i) => x === st.w[i]) ? 'ok' : 'fail';
        R.phase = 'end'; return true;
      }
      if (Array.isArray(a.b) && st.left > 0) {
        const b = Array.from(new Set(a.b.map(x => x | 0))).filter(x => x >= 0 && x < st.k).sort();
        if (b.length < 2 || b.length > 3) continue;
        st.log.push({ b, sum: b.reduce((s, k) => s + st.w[k], 0), p });
        st.left--;
      }
    }
    if (now >= st.end) { st.res = 'fail'; R.phase = 'end'; return true; }
    return ch;
  },
  coopResult(R) {
    const st = R.st || {}, w = st.w || [];
    const ans = w.map((x, i) => `${L[i]}=${x}`).join(', ');
    if (st.res === 'ok') return { ok: true, text: `상자 ${st.k}개 무게를 모두 맞혔어요! (${ans}, 저울 ${st.tries - st.left}번 사용)` };
    if (!st.final) return { ok: false, text: `시간이 다 됐어요. 정답: ${ans}` };
    const wrong = st.final.v.map((x, i) => x === w[i] ? 0 : 1).reduce((a, b) => a + b, 0);
    return { ok: false, text: `${wrong}개가 틀렸어요. 정답: ${ans}` };
  },
  view(c) {
    const st = c.st, sel = c.ui.sel || [], last = st.log[st.log.length - 1];
    const showSel = c.inGame && sel.length && st.left > 0;
    const svg = showSel ? scaleSVG(sel, null) : last ? scaleSVG(last.b, last.sum) : scaleSVG([], null);
    const dots = `<span class="sc-dots" aria-label="남은 저울 ${st.left}번">${Array.from({ length: st.tries }, (_, j) => `<span class="${j < st.left ? '' : 'off'}"></span>`).join('')}</span>`;
    let out = `<div class="phase"><h2><i class="ph ph-scales"></i> 저울 추리</h2><div class="row">${dots}${h.timer(st.end, st.limit)}</div></div>`;
    out += `<div class="sc-wrap"><div class="sc-desk"><div class="${!showSel && last ? 'pop' : ''}">${svg}</div>`;
    if (c.inGame) {
      const ok = st.left > 0 && sel.length >= 2 && sel.length <= 3;
      out += `<div class="sc-blocks">${L.slice(0, st.k).map((x, i) => `<button class="sc-b${sel.includes(i) ? ' sel' : ''}" style="background:${BC[i]}" data-act="scale-pick" data-i="${i}" aria-pressed="${sel.includes(i)}" ${st.left > 0 ? '' : 'disabled'}>${x}${sel.includes(i) ? '<i class="ph-bold ph-check"></i>' : ''}</button>`).join('')}</div>
        <div class="sc-act"><button class="btn pri lg" data-act="scale-weigh" ${ok ? '' : 'disabled'}><i class="ph ph-arrow-fat-down"></i> 저울에 올리기</button>
        <span class="mut sm">${st.left <= 0 ? '저울을 다 썼어요' : sel.length < 2 ? '상자 2~3개 선택' : ''}</span></div>`;
    } else out += `<p class="banner info"><i class="ph ph-eye"></i> 관전 중</p>`;
    out += `</div><div class="sc-side"><div class="panel"><h3 style="font-size:18px;margin-bottom:10px"><i class="ph ph-notebook"></i> 저울 기록</h3>`;
    out += st.log.length ? `<div class="sc-log">${st.log.map((x, j) => `<div class="sc-rec${j === st.log.length - 1 ? ' pop' : ''}"><span class="k">${j + 1}</span>${x.b.map(tag).join('')}<span class="eq"><i class="ph-fill ph-scales"></i>${x.sum}</span>${AV(x.p, 22)}</div>`).join('')}</div>`
      : `<div class="sc-empty"><i class="ph ph-scales"></i><span class="sm">아직 기록이 없어요</span></div>`;
    out += `</div>`;
    if (c.inGame) {
      out += `<form data-form="scale-final" class="panel"><h3 style="font-size:18px"><i class="ph ph-seal-check"></i> 최종 답 <span class="mut sm" style="font-weight:400">한 번만</span></h3>
        <div class="sc-fin" style="--k:${st.k}">${L.slice(0, st.k).map((x, i) => `<label>${tag(i)}<input id="sc-f${i}" type="number" inputmode="numeric" min="1" max="${st.max}" autocomplete="off" aria-label="${x} 무게"></label>`).join('')}</div>
        <div class="row gap"><button class="btn pri">${c.ui.cf ? '<i class="ph ph-warning"></i> 정말 제출' : '<i class="ph ph-paper-plane-tilt"></i> 제출'}</button>${c.ui.cf ? `<button class="btn ghost sm" type="button" data-act="scale-cancel">취소</button>` : ''}</div></form>`;
    }
    return out + `</div></div>`;
  },
  endView(c) {
    const st = c.st; if (!st || !st.w) return '';
    if (st.res === 'ok' && confGid !== c.R.gid) { confGid = c.R.gid; if (h.confetti) setTimeout(() => h.confetti(), 60); }
    const f = st.final ? st.final.v : null;
    return `<div class="sc-res" style="--k:${st.k}">${st.w.map((x, i) => `<div class="sc-rc flip" style="animation-delay:${i * 90}ms"><svg viewBox="0 0 40 40" width="44" height="44">${cube(3, 3, i, 34)}</svg><b>${x}</b>${f ? `<small class="${f[i] === x ? 'y' : 'x'}"><i class="ph-bold ${f[i] === x ? 'ph-check' : 'ph-x'}"></i>${f[i]}</small>` : '<small class="mut">-</small>'}</div>`).join('')}</div>
      ${st.final ? `<p class="mut sm" style="margin-top:10px;display:flex;gap:6px;align-items:center">${AV(st.final.p, 20)} ${h.esc(c.nm(st.final.p))} 제출 · 저울 ${st.tries - st.left}번 사용</p>` : ''}`;
  },
  acts: {
    'scale-pick': (el, c) => {
      const i = +el.dataset.i, s = (c.ui.sel || []).slice(), k = s.indexOf(i);
      if (k >= 0) s.splice(k, 1); else if (s.length < 3) s.push(i); else { h.toast('3개까지만 올릴 수 있어요.'); return; }
      c.ui.sel = s.sort(); h.render();
    },
    'scale-weigh': (el, c) => {
      const s = c.ui.sel || [];
      if (!c.inGame || c.st.left <= 0 || s.length < 2 || s.length > 3) return;
      h.act({ b: s.slice() }); c.ui.sel = []; h.render();
    },
    'scale-cancel': (el, c) => { c.ui.cf = false; h.render(); }
  },
  forms: {
    'scale-final': (f, c) => {
      if (!c.inGame) return;
      const v = L.slice(0, c.st.k).map((x, i) => { const e = document.getElementById('sc-f' + i); return e ? Math.floor(+e.value) : 0; });
      if (v.some(x => !(x >= 1 && x <= c.st.max))) { h.toast(`모든 칸에 1~${c.st.max} 숫자를 넣어 주세요.`); return; }
      if (new Set(v).size !== c.st.k) { h.toast('무게는 모두 달라요. 같은 숫자가 있어요.'); return; }
      if (!c.ui.cf) { c.ui.cf = true; h.render(); return; }
      c.ui.cf = false; h.act({ final: v }); h.render();
    }
  }
});
/* 개인 기여도: 상태에서 매번 다시 계산 (멱등) */
(function () {
  const G = BIS.games['scale'], r0 = G.resolve;
  G.unit = '점';
  G.resolve = function (R, acts, present, now) {
    const ch = r0.call(this, R, acts, present, now);
    if (ch && R.st) {
      const st = R.st, sc = {};
    for (const x of st.log) sc[x.p] = (sc[x.p] || 0) + 1;
    if (st.final && st.res === 'ok') sc[st.final.p] = (sc[st.final.p] || 0) + 3;
      R.score = R.score || {};
      for (const p of R.order || []) R.score[p] = Math.max(0, sc[p] || 0);
    }
    return ch;
  };
})();
})();
