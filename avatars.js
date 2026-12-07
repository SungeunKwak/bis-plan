/* BI's PLAN — 직접 그린 아바타 세트 (동물 12 · 사람 12). viewBox 0 0 64 64 */
(function () {
  'use strict';
  const E = (x1, x2, y, r) => `<circle cx="${x1}" cy="${y}" r="${r || 3}" fill="#2b2b2b"/><circle cx="${x2}" cy="${y}" r="${r || 3}" fill="#2b2b2b"/><circle cx="${x1 + 1}" cy="${y - 1}" r="1" fill="#fff"/><circle cx="${x2 + 1}" cy="${y - 1}" r="1" fill="#fff"/>`;
  const CH = (x1, x2, y, c) => `<ellipse cx="${x1}" cy="${y}" rx="4" ry="2.6" fill="${c || '#ff8aa0'}" opacity=".55"/><ellipse cx="${x2}" cy="${y}" rx="4" ry="2.6" fill="${c || '#ff8aa0'}" opacity=".55"/>`;
  const BG = c => `<rect width="64" height="64" fill="${c}"/><circle cx="50" cy="12" r="10" fill="#fff" opacity=".35"/>`;
  const ANIMALS = {
    cat: ['고양이', BG('#ffe3c2') +
      `<path d="M14 30L16 9l13 12z" fill="#f5a65b"/><path d="M50 30L48 9 35 21z" fill="#f5a65b"/><path d="M17 25l1-10 7 7z" fill="#ffc6c6"/><path d="M47 25l-1-10-7 7z" fill="#ffc6c6"/>
       <ellipse cx="32" cy="38" rx="20" ry="17" fill="#f5a65b"/><path d="M26 22l2 6M32 21v6M38 22l-2 6" stroke="#d9823a" stroke-width="2.4" stroke-linecap="round"/>
       <ellipse cx="32" cy="45" rx="10" ry="7" fill="#fff3e3"/>${E(24, 40, 36)}${CH(18, 46, 43)}
       <path d="M30 41h4l-2 2.5z" fill="#ff7a8a"/><path d="M28 46q2 2 4 0q2 2 4 0" stroke="#5b3a22" stroke-width="1.6" fill="none" stroke-linecap="round"/>
       <path d="M10 40l9 1M10 45l9-1M54 40l-9 1M54 45l-9-1" stroke="#5b3a22" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>`],
    dog: ['강아지', BG('#d8efff') +
      `<ellipse cx="32" cy="37" rx="19" ry="18" fill="#d9a066"/><ellipse cx="13" cy="34" rx="7" ry="14" transform="rotate(18 13 34)" fill="#8a5a33"/><ellipse cx="51" cy="34" rx="7" ry="14" transform="rotate(-18 51 34)" fill="#8a5a33"/>
       <ellipse cx="40" cy="31" rx="6" ry="5" fill="#8a5a33" opacity=".9"/>${E(25, 39, 33)}<ellipse cx="32" cy="45" rx="11" ry="8" fill="#f6e2c8"/>
       <ellipse cx="32" cy="41" rx="4" ry="3" fill="#2b2b2b"/><path d="M32 44v3M27 47q5 4 10 0" stroke="#2b2b2b" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M30 48q2 6 4 0z" fill="#ff7a8a"/>${CH(18, 46, 42)}`],
    rabbit: ['토끼', BG('#ffe4ee') +
      `<ellipse cx="23" cy="16" rx="6" ry="15" fill="#fafafa"/><ellipse cx="41" cy="16" rx="6" ry="15" fill="#fafafa"/><ellipse cx="23" cy="17" rx="3" ry="11" fill="#ffc2d1"/><ellipse cx="41" cy="17" rx="3" ry="11" fill="#ffc2d1"/>
       <ellipse cx="32" cy="41" rx="19" ry="17" fill="#fafafa"/>${E(25, 39, 39)}${CH(19, 45, 46)}
       <path d="M30 44h4l-2 2z" fill="#ff7a8a"/><path d="M32 46v2M29 49q3 2 6 0" stroke="#7a5a5a" stroke-width="1.5" fill="none" stroke-linecap="round"/><rect x="30" y="49" width="4" height="3.5" rx="1" fill="#fff" stroke="#e5d6d6" stroke-width=".8"/>`],
    bear: ['곰', BG('#f1e4d4') +
      `<circle cx="16" cy="20" r="8" fill="#9b6a43"/><circle cx="48" cy="20" r="8" fill="#9b6a43"/><circle cx="16" cy="20" r="4" fill="#d9b48f"/><circle cx="48" cy="20" r="4" fill="#d9b48f"/>
       <ellipse cx="32" cy="37" rx="20" ry="18" fill="#9b6a43"/>${E(24, 40, 33)}<ellipse cx="32" cy="44" rx="10" ry="8" fill="#e2c19c"/>
       <ellipse cx="32" cy="40.5" rx="4" ry="3" fill="#3a2414"/><path d="M32 43.5v2.5M28 47q4 3 8 0" stroke="#3a2414" stroke-width="1.6" fill="none" stroke-linecap="round"/>${CH(17, 47, 42, '#ff9a8a')}`],
    panda: ['판다', BG('#dff3dc') +
      `<circle cx="15" cy="20" r="8" fill="#2b2b2b"/><circle cx="49" cy="20" r="8" fill="#2b2b2b"/><ellipse cx="32" cy="38" rx="21" ry="18" fill="#fafafa"/>
       <ellipse cx="23" cy="35" rx="6" ry="7.5" transform="rotate(25 23 35)" fill="#2b2b2b"/><ellipse cx="41" cy="35" rx="6" ry="7.5" transform="rotate(-25 41 35)" fill="#2b2b2b"/>
       <circle cx="24" cy="35" r="2.4" fill="#fff"/><circle cx="40" cy="35" r="2.4" fill="#fff"/><circle cx="24.5" cy="35" r="1.2" fill="#2b2b2b"/><circle cx="40.5" cy="35" r="1.2" fill="#2b2b2b"/>
       <ellipse cx="32" cy="43" rx="3.5" ry="2.5" fill="#2b2b2b"/><path d="M28 47q4 3 8 0" stroke="#2b2b2b" stroke-width="1.6" fill="none" stroke-linecap="round"/>${CH(16, 48, 45)}`],
    fox: ['여우', BG('#fff0d4') +
      `<path d="M12 34L14 8l16 14z" fill="#ef7f31"/><path d="M52 34L50 8 34 22z" fill="#ef7f31"/><path d="M14 13l1-5 5 4z" fill="#3a2414"/><path d="M50 13l-1-5-5 4z" fill="#3a2414"/>
       <path d="M10 32c0-10 10-16 22-16s22 6 22 16c0 12-10 24-22 26C20 56 10 44 10 32z" fill="#ef7f31"/>
       <path d="M10 34c6 0 14 4 22 16c8-12 16-16 22-16c-2 12-11 22-22 24c-11-2-20-12-22-24z" fill="#fff8ee"/>${E(23, 41, 35)}
       <ellipse cx="32" cy="47" rx="3.5" ry="2.5" fill="#2b2b2b"/><path d="M29 51q3 2 6 0" stroke="#2b2b2b" stroke-width="1.5" fill="none" stroke-linecap="round"/>`],
    pig: ['돼지', BG('#ffe0e7') +
      `<path d="M14 26l2-14 11 8z" fill="#ffa3b5"/><path d="M50 26l-2-14-11 8z" fill="#ffa3b5"/><ellipse cx="32" cy="38" rx="20" ry="18" fill="#ffb8c6"/>${E(24, 40, 33)}
       <ellipse cx="32" cy="44" rx="9" ry="6.5" fill="#ff8fa6"/><ellipse cx="29" cy="44" rx="1.8" ry="2.6" fill="#c2566c"/><ellipse cx="35" cy="44" rx="1.8" ry="2.6" fill="#c2566c"/>
       <path d="M28 52q4 2 8 0" stroke="#c2566c" stroke-width="1.5" fill="none" stroke-linecap="round"/>${CH(17, 47, 42, '#ff6f8e')}`],
    chick: ['병아리', BG('#fff6bf') +
      `<path d="M28 14q2-8 6-4q2-6 5 1" stroke="#f2b400" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="32" cy="38" r="21" fill="#ffd84d"/>
       <path d="M12 42q-6 2-4 8q6 0 8-4z" fill="#ffc61a"/><path d="M52 42q6 2 4 8q-6 0-8-4z" fill="#ffc61a"/>${E(25, 39, 34)}
       <path d="M27 41l5-3 5 3-5 4z" fill="#ff8a1f"/><path d="M27 41h10" stroke="#d96a00" stroke-width="1"/>${CH(19, 45, 42, '#ff8a6a')}`],
    frog: ['개구리', BG('#e4f6d2') +
      `<circle cx="21" cy="22" r="9" fill="#6cc04a"/><circle cx="43" cy="22" r="9" fill="#6cc04a"/><circle cx="21" cy="22" r="5.5" fill="#fff"/><circle cx="43" cy="22" r="5.5" fill="#fff"/>
       <circle cx="22" cy="23" r="3" fill="#2b2b2b"/><circle cx="44" cy="23" r="3" fill="#2b2b2b"/><circle cx="23" cy="22" r="1" fill="#fff"/><circle cx="45" cy="22" r="1" fill="#fff"/>
       <ellipse cx="32" cy="40" rx="23" ry="16" fill="#6cc04a"/><circle cx="21" cy="22" r="9" fill="none"/><ellipse cx="32" cy="46" rx="15" ry="7" fill="#a8e08a" opacity=".7"/>
       <path d="M19 40q13 10 26 0" stroke="#2f6b1f" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="29" cy="35" r="1" fill="#2f6b1f"/><circle cx="35" cy="35" r="1" fill="#2f6b1f"/>${CH(15, 49, 38)}`],
    tiger: ['호랑이', BG('#ffefd8') +
      `<circle cx="15" cy="21" r="7" fill="#f59a2f"/><circle cx="49" cy="21" r="7" fill="#f59a2f"/><circle cx="15" cy="21" r="3.5" fill="#fff3e0"/><circle cx="49" cy="21" r="3.5" fill="#fff3e0"/>
       <ellipse cx="32" cy="38" rx="21" ry="18" fill="#f59a2f"/><path d="M27 21l2 7M32 20v8M37 21l-2 7M12 34l7 2M12 40l7 0M52 34l-7 2M52 40l-7 0" stroke="#3a2414" stroke-width="2.4" stroke-linecap="round"/>
       <ellipse cx="32" cy="46" rx="12" ry="8" fill="#fff6ea"/>${E(24, 40, 35)}<path d="M29 42h6l-3 3z" fill="#3a2414"/><path d="M32 45v2M28 48q4 3 8 0" stroke="#3a2414" stroke-width="1.5" fill="none" stroke-linecap="round"/>`],
    koala: ['코알라', BG('#e6edf3') +
      `<circle cx="13" cy="26" r="11" fill="#9aa7b3"/><circle cx="51" cy="26" r="11" fill="#9aa7b3"/><circle cx="13" cy="26" r="6.5" fill="#e9edf1"/><circle cx="51" cy="26" r="6.5" fill="#e9edf1"/>
       <ellipse cx="32" cy="38" rx="18" ry="17" fill="#b2bcc6"/>${E(24, 40, 34, 2.6)}<ellipse cx="32" cy="42" rx="5.5" ry="7" fill="#3b3f45"/><ellipse cx="30.5" cy="39.5" rx="1.5" ry="2" fill="#fff" opacity=".35"/>
       <path d="M28 51q4 2 8 0" stroke="#3b3f45" stroke-width="1.5" fill="none" stroke-linecap="round"/>${CH(18, 46, 43)}`],
    penguin: ['펭귄', BG('#d9edff') +
      `<circle cx="32" cy="36" r="22" fill="#2f3640"/><path d="M32 26c-4-6-15-5-15 6c0 11 7 19 15 20c8-1 15-9 15-20c0-11-11-12-15-6z" fill="#fff"/>
       ${E(26, 38, 36, 2.6)}<path d="M28 42l4 4 4-4z" fill="#ff9f1a"/>${CH(21, 43, 44)}<path d="M23 16q9-6 18 0" stroke="#4a5563" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`]
  };
  /* 사람: 피부·머리·옷 색 + 머리 모양 */
  const face = (skin) => `<path d="M10 64c0-12 10-18 22-18s22 6 22 18z" fill="var(--shirt)"/><rect x="27" y="42" width="10" height="8" rx="3" fill="${skin}"/><rect x="27" y="42" width="10" height="5" fill="#000" opacity=".08"/>
    <ellipse cx="32" cy="34" rx="14" ry="15" fill="${skin}"/><ellipse cx="18" cy="36" rx="2.6" ry="3.6" fill="${skin}"/><ellipse cx="46" cy="36" rx="2.6" ry="3.6" fill="${skin}"/>`;
  const feat = (o = {}) => `<circle cx="26.5" cy="36" r="1.9" fill="#2b2b2b"/><circle cx="37.5" cy="36" r="1.9" fill="#2b2b2b"/>
    ${o.lash ? '<path d="M24 34l-1.6-1.4M40 34l1.6-1.4" stroke="#2b2b2b" stroke-width="1.2" stroke-linecap="round"/>' : ''}
    <path d="M${o.brow ? '23.5 31.5q3-1.6 6 0M34.5 31.5q3-1.6 6 0' : '24 32q2.5-1 5 0M35 32q2.5-1 5 0'}" stroke="${o.bc || '#3a2a20'}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M28 42q4 3.4 8 0" stroke="#b3524a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <ellipse cx="23" cy="40" rx="3" ry="1.8" fill="#ff8a80" opacity=".4"/><ellipse cx="41" cy="40" rx="3" ry="1.8" fill="#ff8a80" opacity=".4"/>
    ${o.glass ? '<g fill="none" stroke="#2b2b2b" stroke-width="1.6"><circle cx="26.5" cy="36" r="4.4"/><circle cx="37.5" cy="36" r="4.4"/><path d="M30.9 36h2.2M22.1 35l-3.5-1M41.9 35l3.5-1"/></g>' : ''}
    ${o.beard ? `<path d="M19 38c1 10 6 14 13 14s12-4 13-14c-3 4-7 6-13 6s-10-2-13-6z" fill="${o.beard}"/><path d="M28 43q4 2.4 8 0" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" fill="none" stroke-linecap="round"/>` : ''}`;
  const P = (bg, skin, shirt, back, front, o) => `<g style="--shirt:${shirt}">${BG(bg)}${back || ''}${face(skin)}${front || ''}${feat(o)}</g>`;
  const S1 = '#f6d2b5', S2 = '#eab98f', S3 = '#c98d63', S4 = '#8f5a3c';
  const PEOPLE = {
    w1: ['긴 생머리', P('#fde2e4', S1, '#ff7a90',
      `<path d="M15 34c0-13 7-20 17-20s17 7 17 20v22H15z" fill="#2b2220"/>`,
      `<path d="M17 33c1-10 7-15 15-15s14 5 15 15c-5-1-10-4-13-9c-3 5-10 8-17 9z" fill="#2b2220"/>`, { lash: 1 })],
    w2: ['올림머리', P('#e7f0ff', S2, '#5b8def',
      `<circle cx="32" cy="13" r="7" fill="#6b3f24"/>`,
      `<path d="M17 34c0-11 6-17 15-17s15 6 15 17c-3-5-6-8-9-9c-4 2-10 3-16 2c-2 2-4 4-5 7z" fill="#6b3f24"/><path d="M27 15q5 3 10 0" stroke="#ffcf4d" stroke-width="2.4" fill="none" stroke-linecap="round"/>`, { lash: 1, bc: '#5a3520' })],
    w3: ['단발', P('#fff1d6', S1, '#2fb57a',
      `<path d="M15 32c0-12 7-18 17-18s17 6 17 18v12c0 3-3 4-5 3V34H20v13c-2 1-5 0-5-3z" fill="#b8562a"/>`,
      `<path d="M18 32c2-9 7-13 14-13s12 4 14 13c-8 0-15-3-18-8c-1 4-5 7-10 8z" fill="#b8562a"/>`, { lash: 1, bc: '#8a3f1d' })],
    w4: ['곱슬머리', P('#efe6ff', S4, '#f2b400',
      `<g fill="#1f1714"><circle cx="18" cy="26" r="7"/><circle cx="24" cy="18" r="7"/><circle cx="32" cy="15" r="7.5"/><circle cx="40" cy="18" r="7"/><circle cx="46" cy="26" r="7"/><circle cx="16" cy="35" r="6"/><circle cx="48" cy="35" r="6"/><circle cx="17" cy="44" r="5"/><circle cx="47" cy="44" r="5"/></g>`,
      `<g fill="#1f1714"><circle cx="24" cy="23" r="5"/><circle cx="32" cy="21" r="5"/><circle cx="40" cy="23" r="5"/></g>`, { lash: 1, bc: '#1f1714' })],
    w5: ['양갈래', P('#e2f7ef', S2, '#a46cf0',
      `<ellipse cx="13" cy="38" rx="5" ry="10" fill="#3a2a20"/><ellipse cx="51" cy="38" rx="5" ry="10" fill="#3a2a20"/><circle cx="16" cy="28" r="2.6" fill="#ff7a90"/><circle cx="48" cy="28" r="2.6" fill="#ff7a90"/>`,
      `<path d="M17 33c0-11 6-16 15-16s15 5 15 16c-4-3-8-7-9-10c-2 3-8 5-13 5c-3 1-6 3-8 5z" fill="#3a2a20"/>`, { lash: 1 })],
    w6: ['안경 숏컷', P('#ffe9dc', S3, '#ef5a3c', '',
      `<path d="M17 34c-1-12 6-19 15-19s16 6 15 18c-2-4-4-6-6-7c-6 1-14-1-17-4c-3 3-6 7-7 12z" fill="#523225"/>`, { lash: 1, glass: 1, bc: '#3a2018' })],
    m1: ['짧은 머리', P('#e3f2ff', S1, '#276ef1', '',
      `<path d="M17 33c0-12 6-18 15-18s15 6 15 18c-1-4-3-7-5-8c-6 2-14 2-20 0c-2 2-4 5-5 8z" fill="#1f1a18"/>`, { brow: 1 })],
    m2: ['가르마', P('#fff4d6', S2, '#2fb57a', '',
      `<path d="M17 34c-1-12 6-19 15-19c8 0 15 6 15 17c-2-4-6-7-11-8c-5 0-12 1-16 3c-2 2-3 5-3 7z" fill="#6b3f24"/><path d="M36 16c-2 3-3 5-3 8" stroke="#4a2a16" stroke-width="1.4" fill="none"/>`, { brow: 1, bc: '#4a2a16' })],
    m3: ['안경', P('#eef0f2', S1, '#3b3f45', '',
      `<path d="M17 33c0-12 6-18 15-18s15 6 15 18c-2-3-4-5-6-6c-6 1-12 1-18-1c-2 2-5 4-6 7z" fill="#3a2a20"/>`, { brow: 1, glass: 1 })],
    m4: ['수염', P('#ffe8de', S3, '#ff6b00', '',
      `<path d="M17 33c0-12 6-18 15-18s15 6 15 18c-1-3-3-6-5-7c-7 1-13 1-20-1c-2 2-4 5-5 8z" fill="#2b1d16"/>`, { brow: 1, beard: '#2b1d16', bc: '#2b1d16' })],
    m5: ['곱슬 숏', P('#e8f7e1', S4, '#f2b400', '',
      `<g fill="#15100e"><circle cx="20" cy="26" r="5"/><circle cx="26" cy="20" r="5.5"/><circle cx="32" cy="18" r="5.5"/><circle cx="38" cy="20" r="5.5"/><circle cx="44" cy="26" r="5"/></g>`, { brow: 1, bc: '#15100e' })],
    m6: ['모자', P('#fde7f0', S2, '#7a4be0', '',
      `<path d="M16 30c0-10 7-16 16-16s16 6 16 16z" fill="#e11900"/><path d="M14 30h36c2 0 2 3 0 3H14c-2 0-2-3 0-3z" fill="#b51400"/><circle cx="32" cy="14" r="2.5" fill="#b51400"/><rect x="18" y="33" width="28" height="3" fill="#2b1d16" opacity=".85"/>`, { brow: 1 })]
  };
  const all = {};
  Object.entries(ANIMALS).forEach(([k, v]) => { all['a-' + k] = { name: v[0], svg: v[1], kind: 'animal' }; });
  Object.entries(PEOPLE).forEach(([k, v]) => { all['p-' + k] = { name: v[0], svg: v[1], kind: k[0] === 'w' ? 'woman' : 'man' }; });
  window.BIS_AVATARS = all;
})();
