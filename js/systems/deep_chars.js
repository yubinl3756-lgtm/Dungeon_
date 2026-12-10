'use strict';
// ════════════════════════════════════════════
// 심층 캐릭터 [사용자 결정]
//  · 10-4를 깨면 이름을 지어 그 순간의 캐릭터(직업·진화 단계·무기·강화·축복)를 저장
//  · 로비 심층 포탈에서 캐릭터를 골라 입장 (최근 체크포인트부터 / 심층 1부터 10-4 상태로)
//  · 심층 세이브 포인트(10·20·30·40 보스 · 50 마을)를 지날 때마다 그 캐릭터를 갱신
//  · 예전 10-4 기록·세이브 포인트는 기본 캐릭터 이름으로 옮김 (한 번)
//  · 저장: save.deepChars = [{ id, name, hero, p, gold, depth, base: { p, gold }, t, made }]
// ════════════════════════════════════════════
const DEEP_CHAR_MAX = 12, DEEP_NAME_MAX = 10;
const deepClone = (v) => JSON.parse(JSON.stringify(v));
function deepSnapOk(game, hero, p) { return !!(p && typeof p === 'object' && game.data.heroes.get(hero) && Array.isArray(p.weapons) && p.weapons.length && Array.isArray(p.weaponLv) && Array.isArray(p.buffs) && p.weapons.every((id) => game.data.weapons.get(id))); }
function deepCharList(game) { // 깨진 항목은 빼고 돌려줌 (처음 부를 때 예전 기록을 옮김)
  const sv = game.save; if (!sv) return [];
  if (!Array.isArray(sv.deepChars)) sv.deepChars = [];
  if (!sv.deepCharsV) deepCharsMigrate(game);
  return sv.deepChars.filter((C) => C && deepSnapOk(game, C.hero, C.p) && deepSnapOk(game, C.hero, C.base && C.base.p));
}
function deepCharName(game, heroId, lineId, taken) { // 기본 이름: 직업 이름 (겹치면 계열 이름 · 번호)
  const H = game.data.heroes.get(heroId), L = lineId && jobLines(heroId).find((l) => l.id === lineId), names = new Set(taken || (game.save.deepChars || []).map((C) => C && C.name));
  const base = H ? H.name : '모험가'; if (!names.has(base)) return base;
  if (L) { const n2 = `${base} ${L.name}`.slice(0, DEEP_NAME_MAX); if (!names.has(n2)) return n2; }
  for (let i = 2; i < 99; i++) { const n = `${base} ${i}`; if (!names.has(n)) return n; } return base;
}
function deepCharsMigrate(game) { // 예전 10-4 기록(직업|계열) → 기본 이름 캐릭터 · 예전 세이브 포인트 → 같은 직업·계열 캐릭터의 체크포인트로
  const sv = game.save, out = sv.deepChars = Array.isArray(sv.deepChars) ? sv.deepChars : [], now = Date.now();
  let cps = {}; try { cps = game.deepCps(); } catch (e) { cps = sv.deepCheckpoints || {}; }
  const ents = Object.entries(cps || {}).filter(([k, cp]) => { const hid = String(k).split('|')[0]; return deepSnapOk(game, hid, cp); }).sort((a, b) => (a[1].t || 0) - (b[1].t || 0));
  for (const [k, cp] of ents) { if (out.length >= DEEP_CHAR_MAX) break; const [hid, lid] = String(k).split('|'), p = deepClone(cp); delete p.gold; delete p.t;
    out.push({ id: 'dc' + now.toString(36) + out.length, name: deepCharName(game, hid, lid || p.line, out.map((C) => C.name)), hero: hid, p, gold: cp.gold || 0, depth: 0, base: { p: deepClone(p), gold: cp.gold || 0 }, t: cp.t || now, made: cp.t || now }); }
  const S = sv.deepSaves || {};
  for (const d of (typeof DEEP_SAVE_DEPTHS !== 'undefined' ? DEEP_SAVE_DEPTHS : [])) { const s = S[d]; if (!s || !deepSnapOk(game, s.hero, s.p)) continue;
    let C = out.find((c) => c.hero === s.hero && (c.p.line || null) === (s.p.line || null));
    if (!C) { if (out.length >= DEEP_CHAR_MAX) continue; C = { id: 'dc' + now.toString(36) + out.length, name: deepCharName(game, s.hero, s.p.line, out.map((c) => c.name)), hero: s.hero, p: deepClone(s.p), gold: s.gold || 0, depth: d, base: { p: deepClone(s.p), gold: s.gold || 0 }, t: s.t || now, made: s.t || now }; out.push(C); continue; }
    if (d > (C.depth || 0)) { C.p = deepClone(s.p); C.gold = s.gold || 0; C.depth = d; C.t = Math.max(C.t || 0, s.t || 0); } }
  sv.deepCharsV = 1; writeSave(sv);
}
function deepCharInfo(game, heroId, p) { // 표시용 요약
  const H = game.data.heroes.get(heroId), L = p.line && jobLines(heroId).find((l) => l.id === p.line), rank = Math.max(0, Math.min(2, p.rank | 0));
  const rankName = L && L.ranks ? L.ranks[rank] : '', stage = ['기본', '1차 진화', '최종 진화'][rank];
  const weapons = (p.weapons || []).map((id, i) => { const d = game.data.weapons.get(id); return { name: d ? d.name : '?', lv: (p.weaponLv || [])[i] || 0, rarity: d ? d.rarity : 'common' }; });
  return { rank, hero: H, heroName: H ? H.name : '?', line: L, lineName: L ? L.name : '', rankName, stage, weapons, buffs: (p.buffs || []).length, color: (L && L.color) || '#c8c0d8' };
}
// ── 10-4 돌파: 이름 짓기
function askDeepCharName(game, then) {
  const P = game.pendingDeepChar; game.pendingDeepChar = null;
  if (!P || !game.save) { then(); return; }
  const list = deepCharList(game);
  game.overlay = { type: 'deep_name', P, then, name: deepCharName(game, P.hero, P.p.line), replace: list.length >= DEEP_CHAR_MAX ? -1 : null, msg: null };
  deepNameInput(game, game.overlay.name);
}
function deepNameInput(game, value) { // 한글 입력(IME)이 되도록 진짜 입력칸을 캔버스 위에 띄움
  if (typeof document === 'undefined') return; let el = document.getElementById('deepNameInput');
  if (!el) { el = document.createElement('input'); el.id = 'deepNameInput'; el.maxLength = DEEP_NAME_MAX; el.autocomplete = 'off'; el.spellcheck = false;
    Object.assign(el.style, { position: 'fixed', left: '50%', top: '38%', transform: 'translate(-50%,-50%)', width: 'min(260px, 70vw)', padding: '8px 10px', fontSize: '18px', textAlign: 'center', color: '#fff4c0', background: '#1c1828', border: '2px solid #ffd84a', outline: 'none', zIndex: 20, fontFamily: "'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif", fontWeight: 'bold', cursor: 'text' });
    el.addEventListener('keydown', (e) => { const g = window.__game, o = g && g.overlay; if (!o) return; if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); deepNameSubmit(g); } else if (e.key === 'Escape') { e.preventDefault(); deepNameCancel(g); } });
    el.addEventListener('input', () => { const g = window.__game, o = g && g.overlay; if (o && (o.type === 'deep_name' || o.type === 'deep_chars')) o.name = el.value; });
    document.body.appendChild(el); }
  el.value = value || ''; el.style.display = 'block'; setTimeout(() => { try { el.focus(); el.select(); } catch (e) { /* 없음 */ } }, 30);
}
function deepNameHide() { if (typeof document === 'undefined') return; const el = document.getElementById('deepNameInput'); if (el) { el.blur(); el.style.display = 'none'; } }
function deepNameClean(s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, DEEP_NAME_MAX); }
function deepNameSubmit(game) {
  const o = game.overlay; if (!o) return;
  if (o.type === 'deep_chars' && o.renaming) { const C = (game.save.deepChars || []).find((c) => c.id === o.renaming), n = deepNameClean(o.name); if (C && n) { C.name = n; writeSave(game.save); SFX.play('ui'); } o.renaming = null; deepNameHide(); return; }
  if (o.type !== 'deep_name') return;
  const n = deepNameClean(o.name); if (!n) { o.msg = { text: '이름을 적어 주세요', color: '#ff9a9a', t: 2 }; return; }
  const list = deepCharList(game); if (list.length >= DEEP_CHAR_MAX && !(o.replace >= 0)) { o.msg = { text: `캐릭터가 가득 찼어요 (${DEEP_CHAR_MAX}명) — 아래에서 바꿀 캐릭터를 고르세요`, color: '#ff9a9a', t: 3 }; return; }
  const P = o.P, now = Date.now(), C = { id: 'dc' + now.toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: n, hero: P.hero, p: deepClone(P.p), gold: P.gold || 0, depth: 0, base: { p: deepClone(P.p), gold: P.gold || 0 }, t: now, made: now };
  const sv = game.save; sv.deepChars = deepCharList(game);
  if (o.replace >= 0 && sv.deepChars[o.replace]) sv.deepChars[o.replace] = C; else sv.deepChars.push(C);
  writeSave(sv); deepNameHide(); SFX.play('clear');
  game.showBanner(`심층 캐릭터 저장 — ${n}`, '로비의 심층 포탈에서 이 캐릭터로 심층에 들어갈 수 있습니다', '#9ad8ff');
  const then = o.then; game.overlay = null; if (then) then();
}
function deepNameCancel(game) {
  const o = game.overlay; if (!o) return;
  if (o.type === 'deep_chars') { o.renaming = null; deepNameHide(); return; }
  if (o.type !== 'deep_name') return;
  if (!o.skipAsk) { o.skipAsk = true; o.msg = { text: '저장하지 않으면 이 캐릭터로는 심층에 갈 수 없어요 — 한 번 더 누르면 건너뜀', color: '#ffb080', t: 3 }; return; }
  deepNameHide(); const then = o.then; game.overlay = null; if (then) then();
}
// 버튼 자리
function deepNameBtn(i) { return { x: VIEW_W / 2 - 112 + i * 120, y: 158, w: 104, h: 18 }; } // 0 저장 · 1 저장 안 함
function deepNameSlot(i) { const col = i % 4, row = Math.floor(i / 4); return { x: 32 + col * 114, y: 196 + row * 26, w: 108, h: 22 }; }
function drawDeepCard(ctx, game, x, y, w, h, heroId, p, opt = {}) { // 캐릭터 카드: 도트 그림 · 이름 · 직업/진화 · 무기 · 축복
  const I = deepCharInfo(game, heroId, p), sel = opt.sel, hov = opt.hov;
  ctx.fillStyle = sel ? 'rgba(154,216,255,0.16)' : hov ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.045)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = sel ? '#9ad8ff' : hov ? '#6a6090' : '#2e2846'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 4, y + 4, h - 8, h - 8);
  if (I.hero && typeof drawHero === 'function') { ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, h - 8, h - 8); ctx.clip(); drawHero(ctx, I.hero, x + h / 2, y + h / 2 + 4, 1, Math.floor(performance.now() / 260) % 2, false); ctx.restore(); }
  const tx = x + h + 2;
  hudText(ctx, opt.name || I.heroName, tx, y + 4, sel ? '#ffffff' : '#fff4c0', 'left', 9, w - h - 70);
  if (opt.right) hudText(ctx, opt.right, x + w - 6, y + 5, opt.rightColor || '#9ad8ff', 'right', 7);
  hudText(ctx, `${I.heroName} · ${I.rankName || I.lineName || '-'} · ${I.stage}${I.line && I.line.name !== I.rankName && I.rank !== 0 ? '  (' + I.lineName + ' 계열)' : ''}`, tx, y + 16, I.color, 'left', 7, w - h - 10);
  const RC = { common: '#c8c8c8', rare: '#6ab0ff', epic: '#c07aff', legendary: '#ffb040', mythic: '#ff5a7a' };
  let wx = tx; I.weapons.slice(0, 3).forEach((W) => { const s = `${W.name}${W.lv ? ' +' + W.lv : ''}`; hudText(ctx, s, wx, y + 27, RC[W.rarity] || '#ddd', 'left', 7, 92); hudFont(ctx, 7); wx += Math.min(92, ctx.measureText(s).width) + 8; });
  if (h >= 46) hudText(ctx, `축복 ${I.buffs}개${opt.gold != null ? '  ·  골드 ' + opt.gold.toLocaleString() : ''}`, tx, y + 38, '#9a90b4', 'left', 7);
}
function drawDeepNameWindow(ctx, game, o) {
  const m = game.input.mouse, hit = (r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h, list = deepCharList(game);
  hudText(ctx, '10-4 돌파!', VIEW_W / 2, 14, '#ffd84a', 'center', 14);
  hudText(ctx, '이 캐릭터에게 이름을 지어 심층 캐릭터로 저장합니다', VIEW_W / 2, 34, '#c8c0d8', 'center', 8);
  drawDeepCard(ctx, game, VIEW_W / 2 - 150, 48, 300, 50, o.P.hero, o.P.p, { name: deepNameClean(o.name) || '(이름)', gold: o.P.gold || 0, sel: true });
  hudText(ctx, `이름 (최대 ${DEEP_NAME_MAX}자)`, VIEW_W / 2, 104, '#8a80a4', 'center', 7);
  ['저장 (Enter)', '저장 안 함'].forEach((t, i) => { const r = deepNameBtn(i), hv = hit(r); ctx.fillStyle = i === 0 ? (hv ? '#ffe98a' : '#ffd84a') : (hv ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)'); ctx.fillRect(r.x, r.y, r.w, r.h); if (i) { ctx.strokeStyle = '#6a6090'; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); }
    hudText(ctx, t, r.x + r.w / 2, r.y + 5, i === 0 ? '#3a2a00' : '#c8c0d8', 'center', 8); });
  if (list.length >= DEEP_CHAR_MAX) { hudText(ctx, `캐릭터가 가득 찼어요 — 바꿀 캐릭터를 고르세요 (${DEEP_CHAR_MAX}명)`, VIEW_W / 2, 182, '#ffb080', 'center', 7);
    list.forEach((C, i) => { const r = deepNameSlot(i), on = o.replace === i, hv = hit(r); ctx.fillStyle = on ? 'rgba(255,120,120,0.22)' : hv ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = on ? '#ff8080' : '#2e2846'; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      const I = deepCharInfo(game, C.hero, C.p); hudText(ctx, C.name, r.x + 4, r.y + 3, on ? '#ffd0d0' : '#fff', 'left', 7, r.w - 8); hudText(ctx, `${I.rankName || I.heroName} · ${C.depth ? '심층 ' + C.depth : '10-4'}`, r.x + 4, r.y + 12, '#8a80a4', 'left', 6, r.w - 8); }); }
  if (o.msg) { o.msg.t -= 1 / 60; hudText(ctx, o.msg.text, VIEW_W / 2, 140, o.msg.color, 'center', 8); if (o.msg.t <= 0) o.msg = null; }
}
function updateDeepNameWindow(game, input) {
  const o = game.overlay, m = input.mouse, hit = (r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
  const el = typeof document !== 'undefined' && document.getElementById('deepNameInput'); if (el && el.style.display === 'none') deepNameInput(game, o.name);
  if (input.wasPressed('Enter')) { deepNameSubmit(game); return; }
  if (input.wasPressed('Escape')) { deepNameCancel(game); return; }
  if (!input.wasPressed('Mouse0')) return; input.mouse.down = false;
  if (hit(deepNameBtn(0))) { deepNameSubmit(game); return; }
  if (hit(deepNameBtn(1))) { deepNameCancel(game); return; }
  const list = deepCharList(game); if (list.length >= DEEP_CHAR_MAX) list.forEach((_, i) => { if (hit(deepNameSlot(i))) o.replace = o.replace === i ? -1 : i; });
}
// ── 심층 입장: 캐릭터 고르기
function deepCharCard(i) { const col = i % 2, row = i % 8 >> 1; return { x: 14 + col * 244, y: 34 + row * 52, w: 240, h: 48 }; } // 한 쪽에 8명
function deepCharBtn(i) { return { x: 14 + i * 122, y: VIEW_H - 46, w: 116, h: 18 }; } // 0 체크포인트부터 · 1 심층 1부터 · 2 이름 바꾸기 · 3 삭제
function deepCharsOpen(game) {
  const list = deepCharList(game);
  if (!list.length) { game.startRun(true); return; } // 캐릭터가 없으면 예전처럼 (10-4 기록 또는 기본 심층 장비)
  game.overlay = { type: 'deep_chars', sel: 0, page: 0, msg: null, del: null, renaming: null }; game.input.mouse.down = false;
}
function deepCharsStart(game, C, fromCp) {
  game.overlay = null; deepNameHide();
  game.transition = { t: 0, swapped: false, action: () => {
    if (fromCp && C.depth) game.startFromDeepSave(C.depth, { hero: C.hero, p: C.p, gold: C.gold });
    else { game.save.selected = C.hero; if (C.base.p.line) { game.save.lineChoice = game.save.lineChoice || {}; game.save.lineChoice[C.hero] = C.base.p.line; } writeSave(game.save); game.startRun(true, Object.assign(deepClone(C.base.p), { gold: C.base.gold || 0 })); }
    game.deepCharId = C.id;
    game.showBanner(`심층 입장 — ${C.name}`, fromCp && C.depth ? (worldDef(DEEP_START + C.depth - 1).town ? `심층 ${C.depth} 개척자의 마을부터` : `심층 ${C.depth} 체크포인트에서 심층 ${C.depth + 1}부터`) : '10-4를 깬 그대로 심층 1부터', '#9ad8ff');
  } };
}
function drawDeepCharsWindow(ctx, game, o) {
  const m = game.input.mouse, hit = (r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h, list = deepCharList(game);
  if (!list.length) { game.overlay = null; return; }
  o.sel = Math.max(0, Math.min(list.length - 1, o.sel || 0)); const pages = Math.ceil(list.length / 8); o.page = Math.floor(o.sel / 8);
  hudText(ctx, '심층 입장 — 캐릭터 고르기', VIEW_W / 2, 8, '#9ad8ff', 'center', 12);
  hudText(ctx, `${list.length} / ${DEEP_CHAR_MAX}명   ·   세이브 포인트(심층 10·20·30·40 보스, 50 마을)를 지날 때마다 자동 갱신`, VIEW_W / 2, 22, '#8a80a4', 'center', 7);
  list.slice(o.page * 8, o.page * 8 + 8).forEach((C, j) => { const i = o.page * 8 + j, r = deepCharCard(i), town = C.depth && worldDef(DEEP_START + C.depth - 1).town;
    drawDeepCard(ctx, game, r.x, r.y, r.w, r.h, C.hero, C.p, { name: (o.renaming === C.id ? deepNameClean(o.name) + '_' : C.name), sel: i === o.sel, hov: hit(r), gold: C.gold || 0, right: C.depth ? (town ? `심층 ${C.depth} 마을` : `심층 ${C.depth}`) : '10-4 기록', rightColor: C.depth ? '#9ad8ff' : '#c8b890' }); });
  if (pages > 1) hudText(ctx, `${o.page + 1} / ${pages} 쪽  (←→)`, VIEW_W - 14, VIEW_H - 62, '#8a80a4', 'right', 7);
  const C = list[o.sel], town = C.depth && worldDef(DEEP_START + C.depth - 1).town;
  const labels = [C.depth ? (town ? `심층 ${C.depth} 마을부터` : `심층 ${C.depth + 1}부터 이어서`) : '심층 1부터 시작', C.depth ? '심층 1부터 (10-4 상태)' : null, o.renaming ? '이름 확정 (Enter)' : '이름 바꾸기', o.del === C.id ? '정말 삭제? (한 번 더)' : '삭제'];
  labels.forEach((t, i) => { if (!t) return; const r = deepCharBtn(i), hv = hit(r), main = i === 0, danger = i === 3;
    ctx.fillStyle = main ? (hv ? '#bfe6ff' : '#9ad8ff') : danger && o.del === C.id ? 'rgba(255,90,90,0.35)' : hv ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    if (!main) { ctx.strokeStyle = danger ? '#a05060' : '#6a6090'; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); }
    hudText(ctx, t, r.x + r.w / 2, r.y + 5, main ? '#10233a' : danger ? '#ffb0b0' : '#c8c0d8', 'center', 8, r.w - 6); });
  if (o.msg) { o.msg.t -= 1 / 60; hudText(ctx, o.msg.text, VIEW_W / 2, VIEW_H - 60, o.msg.color, 'center', 8); if (o.msg.t <= 0) o.msg = null; }
  hudText(ctx, '클릭 / ↑↓←→: 고르기   ·   Enter: 입장   ·   Esc: 닫기', VIEW_W / 2, VIEW_H - 14, '#6e6688', 'center', 7);
}
function updateDeepCharsWindow(game, input) {
  const o = game.overlay, m = input.mouse, hit = (r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h, list = deepCharList(game);
  if (!list.length) { game.overlay = null; deepNameHide(); return; }
  if (o.renaming) { if (input.wasPressed('Mouse0') && hit(deepCharBtn(2))) { input.mouse.down = false; deepNameSubmit(game); } return; } // 이름 입력 중: 입력칸이 Enter·Esc를 받음
  if (input.wasPressed('Escape') || input.wasPressed('KeyE')) { game.overlay = null; return; }
  const n = list.length, mv = (d) => { o.sel = Math.max(0, Math.min(n - 1, (o.sel || 0) + d)); o.del = null; };
  if (input.wasPressed('ArrowRight') || input.wasPressed('KeyD')) mv(1); if (input.wasPressed('ArrowLeft') || input.wasPressed('KeyA')) mv(-1);
  if (input.wasPressed('ArrowDown') || input.wasPressed('KeyS')) mv(2); if (input.wasPressed('ArrowUp') || input.wasPressed('KeyW')) mv(-2);
  const C = list[o.sel];
  if (input.wasPressed('Enter')) { deepCharsStart(game, C, true); return; }
  if (!input.wasPressed('Mouse0')) return; input.mouse.down = false;
  for (let j = 0; j < 8; j++) { const i = o.page * 8 + j; if (i < n && hit(deepCharCard(i))) { if (o.sel === i && o.lastClick && performance.now() - o.lastClick < 400) { deepCharsStart(game, C, true); return; } o.sel = i; o.del = null; o.lastClick = performance.now(); SFX.play('ui'); return; } }
  if (hit(deepCharBtn(0))) { deepCharsStart(game, C, true); return; }
  if (C.depth && hit(deepCharBtn(1))) { deepCharsStart(game, C, false); return; }
  if (hit(deepCharBtn(2))) { o.renaming = C.id; o.name = C.name; deepNameInput(game, C.name); return; }
  if (hit(deepCharBtn(3))) { if (o.del !== C.id) { o.del = C.id; return; } game.save.deepChars = (game.save.deepChars || []).filter((c) => c && c.id !== C.id); writeSave(game.save); o.del = null; o.msg = { text: `${C.name} — 삭제했어요`, color: '#ffb0b0', t: 2 }; SFX.play('deny'); }
}
// ── 세이브 포인트에서 갱신 (game.recordDeepSave에서 부름)
function deepCharCheckpoint(game, depth, snap) {
  const sv = game.save; deepCharList(game); let C = game.deepCharId && (sv.deepChars || []).find((c) => c && c.id === game.deepCharId);
  if (!C) { // 캐릭터 없이 들어온 판(기본 심층 장비 등): 기본 이름으로 새 캐릭터
    if ((sv.deepChars || []).filter(Boolean).length >= DEEP_CHAR_MAX) return null;
    const now = Date.now(); C = { id: 'dc' + now.toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: deepCharName(game, snap.hero, snap.p.line), hero: snap.hero, p: null, gold: 0, depth: 0, base: { p: deepClone(snap.p), gold: game.gold || 0 }, t: now, made: now };
    sv.deepChars.push(C); game.deepCharId = C.id; }
  C.p = deepClone(snap.p); C.gold = game.gold || 0; C.depth = depth; C.t = Date.now();
  return C;
}
function deepNameGuard(game) { // 입력칸이 창 없이 남지 않게
  if (typeof document === 'undefined') return; const el = document.getElementById('deepNameInput'); if (!el || el.style.display === 'none') return;
  const o = game.overlay; if (!o || !(o.type === 'deep_name' || (o.type === 'deep_chars' && o.renaming))) deepNameHide();
}
