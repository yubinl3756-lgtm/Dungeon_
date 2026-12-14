'use strict';
// ════════════════════════════════════════════
// 모바일 터치 조작 [사용자 요청: 모바일에서도 플레이]
//  · 플레이 중: 왼쪽 아무 곳 = 이동 조이스틱(누른 자리에 생김) · 오른쪽 버튼 = 공격(자동 조준) · 대시 · 스킬 · 보구 · 무기 교체 · 상호작용 · 메뉴
//  · 창·대사·결과 화면: 화면 터치 = 마우스 클릭 (왼쪽 아래 ✕ = Esc)
//  · 처음 화면을 터치하면 켜짐 (마우스·키보드 환경에는 아무 영향 없음)
// ════════════════════════════════════════════
// 모바일 판별: 휴대폰·태블릿이면 처음부터 터치 화면 (PC는 터치 화면이 있어도 PC 화면) · 주소 뒤 ?mobile=1 / ?mobile=0 으로 강제
const IS_MOBILE = (() => { try { const q = new URLSearchParams(location.search).get('mobile'); if (q === '1') return true; if (q === '0') return false;
  const ua = navigator.userAgent || '', mobileUA = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // 아이패드(데스크톱 모드)
  return mobileUA || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches); } catch (e) { return false; } })();
const TOUCH_BTNS = [ // x, y, r = 화면(512×288) 좌표 · code = 게임 키 (조작키 변경과 무관한 원래 키) — 오른쪽 아래 무기 칸(y 250~)을 가리지 않게 그 위에 배치
  { id: 'attack', label: '공격', x: 452, y: 212, r: 24, code: 'Mouse0', color: '#ff8a5a' },
  { id: 'dash', label: '대시', x: 398, y: 232, r: 14, code: 'Space', color: '#7ad0ff' },
  { id: 'skill', label: '스킬', x: 404, y: 192, r: 14, code: 'KeyF', color: '#ffd84a' },
  { id: 'treasure', label: '보구', x: 436, y: 167, r: 12, code: 'KeyR', color: '#ffb0d8' },
  { id: 'swap', label: '교체', x: 478, y: 170, r: 12, code: 'KeyQ', color: '#c8c0d8' },
  { id: 'interact', label: 'E', x: 352, y: 234, r: 14, code: 'KeyE', color: '#9fe89f' },
  { id: 'menu', label: '메뉴', x: 496, y: 68, r: 13, code: 'Escape', color: '#ffffff' }
];
const TOUCH_UI_BACK = { x: 16, y: 272, r: 11, code: 'Escape' }; // 창·대사 화면의 ✕ (Esc)
const TOUCH_STICK = { r: 30, dead: 0.25, x: 80, y: 204 }; // x·y = 고정 조이스틱 자리
// ── 버튼 배치 맞춤설정 (위치·크기·투명도) — localStorage 'pd_touch_layout' = { c: { id: { x, y, s } }, a }
const TOUCH_DEF = Object.fromEntries([...TOUCH_BTNS.map((b) => [b.id, { x: b.x, y: b.y, r: b.r }]), ['stick', { x: TOUCH_STICK.x, y: TOUCH_STICK.y, r: TOUCH_STICK.r }]]);
const TOUCH_LAYOUT = { c: {}, a: 1 };
function touchCtl(id) { return id === 'stick' ? TOUCH_STICK : TOUCH_BTNS.find((b) => b.id === id); }
function applyTouchLayout() { for (const id in TOUCH_DEF) { const D = TOUCH_DEF[id], L = TOUCH_LAYOUT.c[id] || {}, B = touchCtl(id); if (!B) continue; B.x = L.x != null ? L.x : D.x; B.y = L.y != null ? L.y : D.y; B.r = Math.round(D.r * (L.s || 1)); } }
function loadTouchLayout() { try { const v = JSON.parse(localStorage.getItem('pd_touch_layout') || 'null'); if (v && typeof v === 'object') { TOUCH_LAYOUT.c = v.c && typeof v.c === 'object' ? v.c : {}; TOUCH_LAYOUT.a = typeof v.a === 'number' ? Math.max(0.3, Math.min(1.6, v.a)) : 1; } } catch (e) { /* 기본 배치 */ } applyTouchLayout(); }
function saveTouchLayout() { applyTouchLayout(); try { localStorage.setItem('pd_touch_layout', JSON.stringify(TOUCH_LAYOUT)); } catch (e) {} }
function resetTouchLayout() { TOUCH_LAYOUT.c = {}; TOUCH_LAYOUT.a = 1; saveTouchLayout(); }
loadTouchLayout();
const TOUCH_LAYOUT_NAMES = { stick: '조이스틱', attack: '공격', dash: '대시', skill: '스킬', treasure: '보구', swap: '무기 교체', interact: '상호작용 E', menu: '메뉴' };
const TOUCH_LAYOUT_ACTS = [['크기 −', 'size', -0.1], ['크기 +', 'size', 0.1], ['진하게', 'alpha', 0.15], ['연하게', 'alpha', -0.15], ['초기화', 'reset'], ['완료', 'done']];
function touchLayoutActRect(i) { const w = 52, gap = 4, tot = TOUCH_LAYOUT_ACTS.length * w + (TOUCH_LAYOUT_ACTS.length - 1) * gap; return { x: Math.round(VIEW_W / 2 - tot / 2) + i * (w + gap), y: 34, w, h: 18 }; }
function updateTouchLayout(game, input) { // 버튼을 끌어서 옮기기 · 고른 버튼 크기 조절 · 전체 투명도
  const o = game.overlay, m = input.mouse; if (!o.sel) o.sel = 'attack';
  if (input.wasPressed('Escape')) { saveTouchLayout(); game.overlay = { type: 'pause' }; return; }
  if (input.wasPressed('Mouse0')) {
    const ai = TOUCH_LAYOUT_ACTS.findIndex((_, i) => { const r = touchLayoutActRect(i); return m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h; });
    if (ai >= 0) { const [, kind, d] = TOUCH_LAYOUT_ACTS[ai]; SFX.play('ui'); input.mouse.down = false;
      if (kind === 'size') { const L = TOUCH_LAYOUT.c[o.sel] = TOUCH_LAYOUT.c[o.sel] || {}; L.s = Math.max(0.7, Math.min(1.7, Math.round(((L.s || 1) + d) * 10) / 10)); applyTouchLayout(); const B = touchCtl(o.sel), f = touchFreeSpot(B, [...touchBtns(game).filter((b) => b.id !== o.sel), ...(o.sel === 'stick' ? [] : [TOUCH_STICK])]); L.x = f.x; L.y = f.y; saveTouchLayout(); }
      else if (kind === 'alpha') { TOUCH_LAYOUT.a = Math.max(0.3, Math.min(1.6, Math.round((TOUCH_LAYOUT.a + d) * 100) / 100)); saveTouchLayout(); }
      else if (kind === 'reset') resetTouchLayout(); else if (kind === 'done') { saveTouchLayout(); game.overlay = { type: 'pause' }; }
      return; }
    let best = null, bd = 1e9; for (const id in TOUCH_DEF) { const B = touchCtl(id); if (!B || (id === 'treasure' && !touchHasTreasure(game))) continue; const d = Math.hypot(m.x - B.x, m.y - B.y); if (d <= B.r + 8 && d < bd) { bd = d; best = id; } }
    if (best) { const B = touchCtl(best); o.sel = best; o.drag = { id: best, dx: B.x - m.x, dy: B.y - m.y }; }
  }
  if (o.drag && m.down) { const B = touchCtl(o.drag.id), L = TOUCH_LAYOUT.c[o.drag.id] = TOUCH_LAYOUT.c[o.drag.id] || {};
    L.x = Math.round(Math.max(B.r, Math.min(VIEW_W - B.r, m.x + o.drag.dx))); L.y = Math.round(Math.max(B.r + 56, Math.min(VIEW_H - B.r, m.y + o.drag.dy))); applyTouchLayout(); }
  else if (o.drag) { const id = o.drag.id, B = touchCtl(id), others = [...touchBtns(game).filter((b) => b.id !== id), ...(id === 'stick' ? [] : [TOUCH_STICK])].map((b) => (b.id === 'treasure' ? touchTreasureBtn() : b));
    const f = touchFreeSpot(B, others), L = TOUCH_LAYOUT.c[id] = TOUCH_LAYOUT.c[id] || {}; L.x = f.x; L.y = f.y; o.drag = null; saveTouchLayout(); } // 다른 버튼 위에 놓으면 옆 빈자리로
}
function drawTouchLayout(ctx, game) {
  const o = game.overlay; hudText(ctx, '조작 버튼 설정', VIEW_W / 2, 8, '#ffd84a', 'center', 12);
  hudText(ctx, `버튼을 끌어서 옮기기 · 고른 버튼: ${TOUCH_LAYOUT_NAMES[o.sel || 'attack']} (크기 ${Math.round(((TOUCH_LAYOUT.c[o.sel || 'attack'] || {}).s || 1) * 100)}%) · 진하기 ${Math.round(TOUCH_LAYOUT.a * 100)}%`, VIEW_W / 2, 22, '#c8c0d8', 'center', 7, VIEW_W - 40);
  TOUCH_LAYOUT_ACTS.forEach(([label, kind], i) => { const r = touchLayoutActRect(i); ctx.globalAlpha = 0.92; ctx.fillStyle = '#1e1830'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; ctx.strokeStyle = kind === 'done' ? '#9fe89f' : kind === 'reset' ? '#ff9a9a' : '#ffd84a'; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); hudText(ctx, label, r.x + r.w / 2, r.y + 4, ctx.strokeStyle, 'center', 8, r.w - 4); });
  const B = o.sel === 'treasure' ? touchTreasureBtn() : touchCtl(o.sel || 'attack'); if (B) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(game.time * 6); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(B.x, B.y, B.r + 5, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.lineWidth = 1; }
}
function touchStickFixed() { try { return localStorage.getItem('pd_stick_free') !== '1'; } catch (e) { return true; } } // 기본: 고정 ([사용자 요청])
function setTouchStickFixed(on) { try { localStorage.setItem('pd_stick_free', on ? '0' : '1'); } catch (e) {} }

function setupTouch(input) {
  const T = input.touch = { enabled: IS_MOBILE, stick: null, ids: new Map(), vec: { x: 1, y: 0 }, mode: () => 'ui', fsTried: false };
  const toView = (t) => { const r = input.canvas.getBoundingClientRect(); return { x: clamp((t.clientX - r.left) * (VIEW_W / r.width), 0, VIEW_W - 1), y: clamp((t.clientY - r.top) * (VIEW_H / r.height), 0, VIEW_H - 1) }; };
  const hold = (L) => { input.pressed.add(L); if (L === 'Mouse0') input.mouse.down = true; else input.down.add(L); };
  const drop = (L) => { if (L === 'Mouse0') input.mouse.down = false; else input.down.delete(L); };
  const DIRS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
  const setStick = (S) => { // 조이스틱 방향 → 이동 키 (8방향)
    const dx = S.x - S.ox, dy = S.y - S.oy, d = Math.hypot(dx, dy), k = Math.min(1, d / TOUCH_STICK.r);
    S.kx = d ? dx / d * k : 0; S.ky = d ? dy / d * k : 0; if (d > 4) { T.vec.x = dx / d; T.vec.y = dy / d; }
    const want = new Set(); if (S.ky < -TOUCH_STICK.dead) want.add('KeyW'); if (S.ky > TOUCH_STICK.dead) want.add('KeyS'); if (S.kx < -TOUCH_STICK.dead) want.add('KeyA'); if (S.kx > TOUCH_STICK.dead) want.add('KeyD');
    for (const c of DIRS) { if (want.has(c)) input.down.add(c); else input.down.delete(c); }
  };
  T.clearPlay = () => { if (T.stick) { for (const c of DIRS) input.down.delete(c); T.stick = null; } for (const [id, v] of T.ids) if (v.kind === 'btn') drop(v.code); for (const [id, v] of [...T.ids]) if (v.kind !== 'ui') T.ids.delete(id); };
  const hitBtn = (p, B) => Math.hypot(p.x - B.x, p.y - B.y) <= B.r + 6;
  const onLogin = (e) => e.target && e.target.closest && e.target.closest('#login');
  window.addEventListener('touchstart', (e) => {
    if (onLogin(e) || !IS_MOBILE) return; e.preventDefault(); // PC는 터치 조작을 쓰지 않음 (터치 화면 노트북도 마우스처럼)
    if (typeof SFX !== 'undefined') SFX.unlock(); // 자동 로그인한 모바일도 첫 터치에서 WebAudio를 활성화
    const mode = T.mode();
    for (const t of e.changedTouches) { const p = toView(t);
      if (mode === 'play') {
        const B = touchBtns(T.game).find((b) => hitBtn(p, b));
        if (B) { hold(B.code); T.ids.set(t.identifier, { kind: 'btn', code: B.code }); continue; }
        if (p.x < VIEW_W * 0.55 && !T.stick) { const fx = touchStickFixed(); T.stick = { id: t.identifier, fixed: fx, ox: fx ? TOUCH_STICK.x : p.x, oy: fx ? TOUCH_STICK.y : p.y, x: p.x, y: p.y, kx: 0, ky: 0 }; /* 고정: 왼쪽 어디를 눌러도 제자리 조이스틱 기준 */ T.ids.set(t.identifier, { kind: 'stick' }); setStick(T.stick); continue; }
        const G = T.game, onNotice = G && G.mode === 'lobby' && typeof HUD !== 'undefined' && HUD.noticeBtn && (() => { const r = HUD.noticeBtn(); return p.x >= r.x - 4 && p.x <= r.x + r.w + 4 && p.y >= r.y - 4 && p.y <= r.y + r.h + 4; })();
        if (G && (onNotice || (G.minimapTarget && G.minimapTarget(p)))) { input.mouse.x = p.x; input.mouse.y = p.y; input.pressed.add('Mouse0'); input.raw.push('Mouse0'); } // 미니맵 · 공지 (공격은 안 함)
        T.ids.set(t.identifier, { kind: 'none' });
      } else {
        if (hitBtn(p, TOUCH_UI_BACK)) { input.pressed.add('Escape'); T.ids.set(t.identifier, { kind: 'none' }); continue; }
        const U = touchUiButtons(T.game).find((b) => p.x >= b.x - 3 && p.x <= b.x + b.w + 3 && p.y >= b.y - 3 && p.y <= b.y + b.h + 3); // 창 전용 버튼 (휴대폰에 없는 키 대신)
        if (U) { if (U.prompt) T.ids.set(t.identifier, { kind: 'prompt', U }); else { input.pressed.add(U.code); input.raw.push(U.code); T.ids.set(t.identifier, { kind: 'none', code: U.code }); } T.pressT = performance.now(); continue; }
        input.mouse.x = p.x; input.mouse.y = p.y; input.raw.push('Mouse0'); hold('Mouse0'); T.ids.set(t.identifier, { kind: 'ui', ly: p.y });
      }
    }
  }, { passive: false });
  window.addEventListener('touchmove', (e) => {
    if (onLogin(e) || !IS_MOBILE) return; e.preventDefault();
    for (const t of e.changedTouches) { const v = T.ids.get(t.identifier); if (!v) continue; const p = toView(t);
      if (v.kind === 'stick' && T.stick && T.stick.id === t.identifier) { T.stick.x = p.x; T.stick.y = p.y;
        const dx = p.x - T.stick.ox, dy = p.y - T.stick.oy, d = Math.hypot(dx, dy); if (!T.stick.fixed && d > TOUCH_STICK.r * 1.6) { T.stick.ox = p.x - dx / d * TOUCH_STICK.r * 1.6; T.stick.oy = p.y - dy / d * TOUCH_STICK.r * 1.6; } // 손가락을 따라오는 조이스틱
        setStick(T.stick); }
      else if (v.kind === 'ui') { input.mouse.x = p.x; input.mouse.y = p.y; // 위아래로 끌면 스크롤 (퀘스트·상점 등 휠 대신)
        const dy = p.y - v.ly; if (Math.abs(dy) >= 14) { const k = dy < 0 ? 'WheelDown' : 'WheelUp'; input.pressed.add(k); input.raw.push(k); v.ly = p.y; v.dragged = true; } }
    }
  }, { passive: false });
  const end = (e) => {
    if (onLogin(e) || !IS_MOBILE) return; e.preventDefault();
    for (const t of e.changedTouches) { const v = T.ids.get(t.identifier); T.ids.delete(t.identifier); if (!v) continue;
      if (v.kind === 'stick') { for (const c of DIRS) input.down.delete(c); T.stick = null; }
      else if (v.kind === 'btn') drop(v.code);
      else if (v.kind === 'ui') drop('Mouse0');
      else if (v.kind === 'prompt') touchPrompt(T.game, input, v.U); }
    if (!T.fsTried) { T.fsTried = true; const el = document.documentElement; // 첫 터치 뒤 전체 화면 + 가로 고정 (지원하는 브라우저만)
      try { const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen(); if (r && r.then) r.then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (_) {} }).catch(() => {}); } catch (_) {} }
  };
  window.addEventListener('touchend', end, { passive: false });
  window.addEventListener('touchcancel', end, { passive: false });
}
// 자동 조준: 가까운 적 → 없으면 마지막으로 움직인 방향
function touchAimWorld(game) {
  const p = game.player; if (!p) return null; let best = null, bd = 300;
  for (const e of game.enemies) { if (!e.alive || !e.targetable || e.def.dummy && game.mode !== 'lobby') continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
  if (best) return { x: best.x, y: best.y };
  const v = game.input.touch.vec; return { x: p.x + v.x * 80, y: p.y + v.y * 80 };
}
// 그리기 (화면 맨 위)
function drawTouchControls(ctx, game) {
  const T = game.input.touch; if (!T || !T.enabled) return;
  const mode = T.mode(); if (mode !== 'play') T.clearPlay();
  if (mode === 'play' && !T.guideChecked) { T.guideChecked = true; maybeTouchGuide(game); } // 처음 플레이할 때 조작 안내
  const guide = game.overlay && game.overlay.type === 'touch_guide', layout = game.overlay && game.overlay.type === 'touch_layout', TA = TOUCH_LAYOUT.a;
  ctx.save();
  if (mode === 'play' || guide || layout) {
    const S = T.stick, bx = S ? S.ox : TOUCH_STICK.x, by = S ? S.oy : TOUCH_STICK.y; // 조이스틱 (안 누를 땐 흐리게 자리만)
    ctx.globalAlpha = Math.min(1, TA * (S ? 0.5 : 0.22)); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(bx, by, TOUCH_STICK.r, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, TOUCH_STICK.r, 0, TAU); ctx.stroke();
    ctx.globalAlpha = Math.min(1, TA * (S ? 0.8 : 0.3)); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx + (S ? S.kx : 0) * TOUCH_STICK.r, by + (S ? S.ky : 0) * TOUCH_STICK.r, 11, 0, TAU); ctx.fill();
    const held = new Set([...T.ids.values()].filter((v) => v.kind === 'btn').map((v) => v.code));
    for (const B of touchBtns(game)) { const on = held.has(B.code); ctx.globalAlpha = Math.min(1, TA * (on ? 0.75 : 0.42)); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(B.x, B.y, B.r, 0, TAU); ctx.fill();
      ctx.globalAlpha = Math.min(1, TA * (on ? 1 : 0.7)); ctx.strokeStyle = B.color; ctx.lineWidth = on ? 2.5 : 1.5; ctx.beginPath(); ctx.arc(B.x, B.y, B.r, 0, TAU); ctx.stroke();
      ctx.globalAlpha = Math.min(1, TA * (0.9)); hudText(ctx, B.label, B.x, B.y - (B.r > 20 ? 6 : 4), B.color, 'center', B.r > 20 ? 11 : 8); }
    const p = game.player; if (p && p.skillCooldown > 0 && p.skillCdMax) { const k = Math.min(1, p.skillCooldown / p.skillCdMax), B = TOUCH_BTNS[2]; ctx.globalAlpha = Math.min(1, TA * (0.55)); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.arc(B.x, B.y, B.r, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.closePath(); ctx.fill(); } // 스킬 쿨타임
    if (guide) drawTouchGuideLabels(ctx, game);
    if (layout) drawTouchLayout(ctx, game);
  } else {
    for (const U of touchUiButtons(game)) { ctx.globalAlpha = 0.92; ctx.fillStyle = '#1e1830'; ctx.fillRect(U.x, U.y, U.w, U.h); ctx.globalAlpha = 1; ctx.strokeStyle = U.color || '#ffd84a'; ctx.lineWidth = 1; ctx.strokeRect(U.x + 0.5, U.y + 0.5, U.w - 1, U.h - 1);
      hudText(ctx, U.label, U.x + U.w / 2, U.y + U.h / 2 - 5, U.color || '#ffd84a', 'center', 9, U.w - 6); }
    ctx.globalAlpha = 0.55; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(TOUCH_UI_BACK.x, TOUCH_UI_BACK.y, TOUCH_UI_BACK.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(TOUCH_UI_BACK.x, TOUCH_UI_BACK.y, TOUCH_UI_BACK.r, 0, TAU); ctx.stroke();
    hudText(ctx, '✕', TOUCH_UI_BACK.x, TOUCH_UI_BACK.y - 5, '#fff', 'center', 9);
  }
  ctx.restore(); ctx.lineWidth = 1;
  if (innerHeight > innerWidth * 1.05) { ctx.save(); ctx.globalAlpha = 0.88; ctx.fillStyle = '#0b0b10'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); ctx.globalAlpha = 1; // 세로 화면 안내
    hudText(ctx, '📱 ↻  화면을 가로로 돌려 주세요', VIEW_W / 2, VIEW_H / 2 - 10, '#ffd84a', 'center', 14); hudText(ctx, '가로 화면에서 조이스틱과 버튼이 편하게 보입니다', VIEW_W / 2, VIEW_H / 2 + 12, '#aaa', 'center', 8); ctx.restore(); }
}

// ── 조작 안내 (모바일): 실제 버튼 위치에 설명을 붙여 보여 줌 — 처음 플레이할 때 한 번 + 메뉴 '조작 안내'
const TOUCH_GUIDE = [ // [버튼 id 또는 'stick', 설명] — 버튼마다 번호 표시 + 가운데 목록
  ['stick', '이동 — 왼쪽 아무 곳이나 누르고 끌기'], ['attack', '공격 — 누르고 있으면 가까운 적 자동 조준'], ['skill', '스킬'], ['dash', '대시 (잠깐 무적)'],
  ['treasure', '보구'], ['swap', '무기 교체'], ['interact', 'E — 상자·포탈·사람과 상호작용'], ['menu', '메뉴 — 퀘스트·스킨·조작 안내']
];
// 창마다 휴대폰에 없는 키를 대신하는 버튼 (Enter·N·S·J·숫자 키·글자 입력)
function touchUiButtons(game) {
  const o = game && game.overlay; if (!IS_MOBILE || !o) return []; let L = [], cy = null, w = 60;
  if (o.type === 'trial_weapons' && o.picked && o.picked.length) L = [['시작', 'Enter']];
  else if (o.type === 'resume') { L = [['새로 시작', 'KeyN', '#aaaaaa'], ['이어하기', 'Enter']]; cy = 158; w = 80; }
  else if (o.type === 'result') { L = [['로비로', 'Enter']]; cy = o.trial ? 144 : 154; w = 80; }
  else if (o.type === 'evolve') { L = [['1 시련', 'Digit1'], ['2 대가', 'Digit2']]; cy = 196; w = 80; }
  else if (o.type === 'hero_info') L = [['스킨', 'KeyS'], ['직업 레벨', 'KeyJ']];
  else if (o.type === 'gift') L = [['코드 입력', 'prompt', '#7ad0ff'], ['받기', 'Enter']];
  else if (o.type === 'multi' && o.mode === 'code') L = [['코드 입력', 'prompt', '#7ad0ff'], ['참가', 'Enter']];
  const h = 18, gap = 6, tot = L.length * w + (L.length - 1) * gap, x0 = cy != null ? Math.round(VIEW_W / 2 - tot / 2) : VIEW_W - 6 - tot;
  return L.map(([label, code, color], i) => ({ label, code, color, prompt: code === 'prompt', x: x0 + i * (w + gap), y: cy != null ? cy : VIEW_H - 22, w, h }));
}
function touchPrompt(game, input, U) { // 휴대폰 자판으로 코드 입력 (선물 코드 16자 · 방 코드 4자)
  const o = game && game.overlay; if (!o) return; const room = o.type === 'multi';
  const put = (s) => { if (s == null) return; o.code = ''; input.pasted += String(s).toUpperCase().replace(room ? /[^A-Z]/g : /[^A-Z0-9]/g, '').slice(0, room ? 4 : 16); };
  const title = room ? '방 코드 4글자 (영문)' : '선물 코드 (영문·숫자)', t0 = performance.now();
  let s = null, blocked = false; try { s = window.prompt(title, o.code || ''); } catch (e) { blocked = true; }
  if (s == null && (blocked || performance.now() - t0 < 80)) { touchCodeBox(title, o.code || '', room ? 4 : 16, put); return; } // 입력 창이 막힌 곳(아티팩트 화면 등): 화면 위 입력칸으로 [사용자 요청]
  put(s);
}
function touchCodeBox(title, val, max, done) { // 브라우저 입력 창(prompt)을 못 쓸 때 대신 쓰는 입력칸
  const old = document.getElementById('pd-codebox'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'pd-codebox';
  d.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)';
  d.innerHTML = '<div style="background:#1b1a22;border:2px solid #7ad0ff;padding:14px;border-radius:8px;font:14px sans-serif;color:#fff;width:min(300px,86vw)"><div data-t style="margin-bottom:8px"></div><input data-i autocapitalize="characters" autocomplete="off" spellcheck="false" style="width:100%;box-sizing:border-box;font:18px monospace;padding:6px;text-transform:uppercase"><div style="margin-top:10px;display:flex;gap:8px;justify-content:flex-end"><button data-x>취소</button><button data-ok>확인</button></div></div>';
  d.querySelector('[data-t]').textContent = title; const inp = d.querySelector('[data-i]'); inp.maxLength = max + 8; inp.value = val;
  const close = (v) => { d.remove(); done(v); };
  d.querySelector('[data-ok]').onclick = () => close(inp.value); d.querySelector('[data-x]').onclick = () => close(null);
  inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') close(inp.value); else if (e.key === 'Escape') close(null); };
  document.body.appendChild(d); inp.focus();
}
function touchHasTreasure(game) { const p = game && game.player; return !!(p && p.treasure); } // 보구는 얻기 전까지 버튼 숨김
// 버튼끼리 겹치지 않게: 겹치면 가장 가까운 빈자리로 (보구 버튼이 나중에 생겨도 다른 버튼과 충돌 X)
function touchOverlaps(x, y, r, others) { return others.some((o) => Math.hypot(x - o.x, y - o.y) < r + o.r + 3); }
function touchFreeSpot(B, others) {
  const inb = (x, y) => x >= B.r && x <= VIEW_W - B.r && y >= B.r + 56 && y <= VIEW_H - B.r;
  if (inb(B.x, B.y) && !touchOverlaps(B.x, B.y, B.r, others)) return { x: B.x, y: B.y };
  for (let d = 4; d < 400; d += 4) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = Math.round(B.x + Math.cos(a) * d), y = Math.round(B.y + Math.sin(a) * d); if (inb(x, y) && !touchOverlaps(x, y, B.r, others)) return { x, y }; }
  return { x: B.x, y: B.y };
}
let _touchTrCache = { key: '', B: null };
function touchTreasureBtn() { // 보구 버튼 자리: 저장된 자리 → 다른 버튼과 겹치면 근처 빈자리
  const T = TOUCH_BTNS.find((b) => b.id === 'treasure'), others = [...TOUCH_BTNS.filter((b) => b.id !== 'treasure'), TOUCH_STICK], key = [T, ...others].map((b) => b.x + ',' + b.y + ',' + b.r).join('|');
  if (_touchTrCache.key !== key) { const f = touchFreeSpot(T, others); _touchTrCache = { key, B: Object.assign({}, T, f) }; } return _touchTrCache.B;
}
function touchBtns(game) { const L = TOUCH_BTNS.filter((b) => b.id !== 'treasure'); if (touchHasTreasure(game)) L.splice(3, 0, touchTreasureBtn()); return L; }
function touchGuide(game) { return touchHasTreasure(game) ? TOUCH_GUIDE : TOUCH_GUIDE.filter(([id]) => id !== 'treasure'); }
function drawTouchGuideLabels(ctx, game) {
  touchGuide(game).forEach(([id], i) => { const B = id === 'stick' ? TOUCH_STICK : touchBtns(game).find((b) => b.id === id); if (!B) return;
    const bx = Math.round(B.x - B.r * 0.75), by = Math.round(B.y - B.r * 0.75); ctx.globalAlpha = 1; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, TAU); ctx.fill(); hudText(ctx, String(i + 1), bx, by - 4, '#1a1206', 'center', 8); });
  const G = touchGuide(game), x0 = 140, y0 = 62, w = 196, h = 16 + G.length * 13; ctx.globalAlpha = 0.9; ctx.fillStyle = '#120e1c'; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  ctx.globalAlpha = 1; G.forEach(([, text], i) => { const y = y0 + 8 + i * 13; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(x0 + 12, y + 4, 5, 0, TAU); ctx.fill(); hudText(ctx, String(i + 1), x0 + 12, y, '#1a1206', 'center', 7); hudText(ctx, text, x0 + 22, y, '#ffe9a0', 'left', 7, w - 28); });
  hudText(ctx, '모바일 조작 안내', VIEW_W / 2, 22, '#ffd84a', 'center', 14);
  hudText(ctx, '창·대사에서는 화면을 터치해 고르고, 왼쪽 아래 ✕로 닫습니다', VIEW_W / 2, 42, '#c8c0d8', 'center', 8);
  hudText(ctx, '화면을 터치하면 시작', VIEW_W / 2, y0 + h + 8, '#ffffff', 'center', 9);
}
function maybeTouchGuide(game) { // 모바일에서 처음 플레이할 때 한 번
  if (!IS_MOBILE || game.overlay || game.cutscene || !game.player) return; let seen = false; try { seen = localStorage.getItem('pd_touch_guide') === '1'; } catch (e) { seen = true; }
  if (seen) return; try { localStorage.setItem('pd_touch_guide', '1'); } catch (e) { /* 저장 안 되는 환경 */ } game.overlay = { type: 'touch_guide' };
}
// ── 모바일에서 PC 안내 문구 바꾸기: 클릭 → 터치 · Esc → ✕ · 휴대폰에 없는 키 단축키는 빼기
const _mobileTextCache = new Map();
const MOBILE_TEXT_FIX = [
  [/F\/우클릭 스킬 · E 상호작용 · Esc 조작법/, '스킬 버튼 · E 상호작용 · 메뉴 버튼'], [/\(Esc → K로 켜기\/끄기\)/, '(메뉴 → 스킨에서 켜기/끄기)'], [/로비 Esc → J /, '로비 메뉴 → '],
  [/↑↓ · 클릭 · Enter 선택/, '터치로 선택'], [/(숫자 키(\(1~0\))?|번호 키|1~\d|1·2·3|\d)\s*\/\s*클릭/g, '터치'], [/클릭\s*\/\s*(숫자|번호) 키/g, '터치'], [/숫자 키\s*\/\s*클릭/g, '터치'],
  [/Enter\s*·\s*클릭/g, '터치'], [/클릭 또는 1 \/ 2 \/ 3/g, '터치해서 고르기'], [/\s*\/\s*Enter\s*—/g, ' —'], [/좌클릭/g, '공격 버튼'], [/우클릭/g, '스킬 버튼'], [/마우스를 올리면/g, '터치하면'],
  [/([A-Z`+]|\d)\s*\/\s*(Enter\s*\/\s*)?Esc/g, 'Esc'], [/\bEsc\b/g, '✕'], [/클릭/g, '터치'], [/\s*\((?:[A-Z]|[A-Z] 키)\)/g, ''], [/\[[A-Z]\]\s*/g, '']
];
function mobileText(str) {
  if (typeof str !== 'string' || !str) return str; let r = _mobileTextCache.get(str); if (r !== undefined) return r;
  r = str; if (r === 'Q') r = ''; else { for (const [re, to] of MOBILE_TEXT_FIX) r = r.replace(re, to);
    if (/ · /.test(r) && /: /.test(r)) { const parts = r.split(/\s+·\s+/), keep = parts.filter((seg) => !/^(?:[A-DF-Z]|\d(?:~\d)?|Enter|Backspace|N|Ctrl\+V|PageUp)\b[^:]*:/.test(seg.trim())).map((seg) => seg.replace(/^E:/, 'E 버튼:'));
      if (keep.length && keep.length < parts.length) r = keep.join('   ·   '); } }
  if (_mobileTextCache.size > 4000) _mobileTextCache.clear(); _mobileTextCache.set(str, r); return r;
}
