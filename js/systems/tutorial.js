'use strict';
// ════════════════════════════════════════════
// 튜토리얼 (상황 안내): 처음 하는 사람에게, 그 상황이 처음 왔을 때 한 줄만 살짝 알려 줌
//  · 각 안내는 기기마다 딱 한 번 (게스트도) — localStorage 'pd_tutorial_v2'
//  · 게임을 멈추거나 막지 않음: 아래쪽 가운데 반투명 한 줄, 해 보거나 몇 초 지나면 사라짐, 한 번에 하나, 사이에 쉬는 틈
//  · 창·컷신·화면 전환·배너 중에는 숨김 · 멀티·시련·관리자에서는 안 나옴
//  · 이미 탐험 기록이 있는 저장은 처음부터 모두 본 것으로 · Esc 메뉴에서 남은 안내를 끌 수 있음 (다시 보기 없음)
//  · 안내 문구는 모두 [임시] (Claude가 쓴 것)
// ════════════════════════════════════════════
const TUTORIAL_KEY = 'pd_tutorial_v2';
const TUT_NEAR = (g, list, d) => { const p = g.player; return !!(p && list && list.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < d)); };
const TUT_PROPS = (g, cls) => (typeof cls === 'function' ? (g.props || []).filter((o) => o instanceof cls && !o.sold) : []);
const TUT_FOES = (g) => (g.enemies || []).some((e) => e.alive && e.def && !e.def.dummy);
// id · mode(어디서) · when(이 상황이 오면 띄움) · text · done(해냈으면 일찍 닫음) · max(최대 몇 초) · core(기초 조작 — 업적 「기초 훈련」)
const TUTORIAL_HINTS = [
  { id: 'dash', mode: 'dungeon', core: true, max: 6, when: (g, T) => T.here - T.hurtAt < 4, text: (k, m) => (m ? '대시 버튼: 재빨리 피하기 — 대시하는 순간은 무적이에요' : `${k('dash')}: 대시 — 대시하는 순간은 무적이에요`), done: (g, i) => i.wasPressed('Space') },
  { id: 'lowhp', mode: 'dungeon', max: 6, when: (g) => g.player.hp < g.player.maxHp * 0.35 && g.player.hp > 0, text: () => '체력이 낮아요 — 빨간 구슬이나 상점의 회복약으로 채우세요' },
  { id: 'boss', mode: 'dungeon', max: 6, when: (g) => g.activeRoom && g.activeRoom.type === 'boss' && (g.enemies || []).some((e) => e.alive && e.def && e.def.boss), text: () => '보스전! 공격 전에 나오는 예고(빨간 표시)를 보고 피하세요' },
  { id: 'attack', mode: 'dungeon', core: true, max: 8, when: (g) => g.activeRoom && TUT_FOES(g), text: (k, m) => (m ? '공격 버튼을 누르고 있기: 가까운 적을 자동으로 노려요' : `${k('attack')} 누르고 있기: 마우스 쪽으로 공격`), done: (g, i, T) => { if (i.mouse.down) T.acc += 1 / 60; return T.acc > 0.8; } },
  { id: 'skill', mode: 'dungeon', core: true, max: 7, when: (g, T) => g.activeRoom && TUT_FOES(g) && T.combat > 4 && g.player.skillCooldown <= 0, text: (k, m, g) => `${m ? '스킬 버튼' : k('skill')}: ${(g.player && g.player.skillName) || '스킬'} — 쓰고 나면 잠시 충전돼요`, done: (g, i) => i.wasPressed('KeyF') },
  { id: 'energy', mode: 'dungeon', max: 6, when: (g) => g.player.energy < g.player.maxEnergy * 0.2, text: () => '에너지가 부족해요 — 파란 구슬로 채우고, 근접 무기는 에너지를 거의 쓰지 않아요' },
  { id: 'clear', mode: 'dungeon', max: 5, when: (g, T) => T.here - T.clearAt < 3, text: () => '방 정리 완료! 문이 열렸어요 — 오른쪽 위 미니맵을 보고 다음 방으로' },
  { id: 'pickup', mode: 'dungeon', max: 6, when: (g) => TUT_NEAR(g, (g.pickups || []).filter((o) => o.kind === 'weapon' && o.alive), 34), text: (k, m) => `${m ? 'E 버튼' : k('interact')}: 무기 줍기 — 손이 가득 차면 들고 있는 무기와 바꿔요`, done: (g) => !TUT_NEAR(g, (g.pickups || []).filter((o) => o.kind === 'weapon' && o.alive), 50) },
  { id: 'swap', mode: 'dungeon', max: 6, when: (g) => (g.player.weapons || []).length >= 2 && !g.activeRoom, text: (k, m) => (m ? '교체 버튼: 무기 바꾸기' : `${k('swap')} / 마우스 휠: 무기 바꾸기`), done: (g, i) => i.wasPressed('KeyQ') || i.wasPressed('WheelUp') || i.wasPressed('WheelDown') },
  { id: 'shop', mode: 'dungeon', max: 6, when: (g) => TUT_NEAR(g, TUT_PROPS(g, typeof ShopItem !== 'undefined' ? ShopItem : null), 60), text: () => '상점: 골드로 무기·회복약 구매 — 남은 골드는 탐험이 끝나면 결정석으로' },
  { id: 'move', mode: 'lobby', core: true, max: 10, when: (g, T) => T.here > 1, text: (k, m) => (m ? '화면 왼쪽을 누르고 끌어서 이동' : `${k('up')}${k('left')}${k('down')}${k('right')}: 이동`), done: (g, i, T) => { if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((c) => i.isDown(c))) T.acc += 1 / 60; return T.acc > 0.8; } },
  { id: 'armory', mode: 'lobby', max: 7, when: (g) => TUT_NEAR(g, TUT_PROPS(g, typeof Armory !== 'undefined' ? Armory : null), 70), text: (k, m) => `무기고에서 ${m ? 'E 버튼' : k('interact')}: 탐험에 들고 갈 무기 고르기` },
  { id: 'portal', mode: 'lobby', max: 7, when: (g, T) => T.here > 6 && TUT_NEAR(g, g.portals, 90), text: () => '포탈로 들어가면 탐험 시작 — 방의 적을 모두 쓰러뜨리며 아래로' },
  { id: 'menu', mode: 'lobby', max: 6, when: (g, T) => T.here > 3 && ((g.save && g.save.stats && g.save.stats.runs) || 0) >= 1, text: (k, m) => `${m ? '오른쪽 위 메뉴 버튼' : 'Esc 메뉴'}: 업적 · 퀘스트 · 조작키 · 소리 설정` }
];
const Tutorial = {
  st: null, cur: null, gap: 0, ctx: { here: 0, combat: 0, hurtAt: -99, clearAt: -99, hp: 0, wasActive: false, mode: '' }, // 맞은 순간·방을 정리한 순간은 몇 초 동안 기억 (다른 안내가 떠 있어도 놓치지 않게)
  load() {
    if (this.st) return this.st; let s = null; try { s = JSON.parse(localStorage.getItem(TUTORIAL_KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || !Array.isArray(s.seen)) { s = { seen: [], off: false, fresh: true };
      try { const old = JSON.parse(localStorage.getItem('pd_tutorial_v1') || 'null'); if (old && old.done) { s.seen = TUTORIAL_HINTS.map((h) => h.id); delete s.fresh; } localStorage.removeItem('pd_tutorial_v1'); } catch (e) { /* 무시 */ } } // 예전 단계식 튜토리얼을 마친 기기: 다시 안 띄움
    this.st = s; return s; },
  save() { try { localStorage.setItem(TUTORIAL_KEY, JSON.stringify({ seen: this.st.seen, off: !!this.st.off, tel: !!this.st.tel })); } catch (e) { /* 저장 불가 환경 */ } },
  seen(id) { return this.load().seen.includes(id); },
  isDone() { const s = this.load(); return TUTORIAL_HINTS.filter((h) => h.core).every((h) => s.seen.includes(h.id)); }, // 업적: 기초 조작 안내를 모두 봄
  active() { const s = this.load(); return !s.off && TUTORIAL_HINTS.some((h) => !s.seen.includes(h.id)); },
  turnOff() { const s = this.load(); s.off = true; this.cur = null; this.save(); if (!s.tel && typeof Telemetry !== 'undefined') { s.tel = true; this.save(); Telemetry.tutorial(s.seen.length, true); } },
  // 처음 켰을 때: 이미 탐험 기록이 있는 저장이면 모두 본 것으로 (업적은 줌)
  init(game) { const s = this.load(); if (s.fresh) { delete s.fresh; const sv = game.save || {}; if ((sv.stats && sv.stats.runs) || sv.bestStage) s.seen = TUTORIAL_HINTS.map((h) => h.id); this.save(); } },
  blocked(g) { return !!(window.__toolMode || g.admin || g.coop || g.trialW || g.areaId || g.locked || !g.player); },
  hidden(g) { return !!(g.overlay || g.cutscene || g.transition || g.cinematic || g.legendIntro || (g.banner && g.banner.t < g.banner.life)); },
  tick(game, input) {
    if (this.blocked(game) || !this.active()) { this.cur = null; return; }
    const C = this.ctx, p = game.player;
    if (C.mode !== game.mode) { C.mode = game.mode; C.here = 0; C.hurtAt = -99; C.clearAt = -99; C.combat = 0; C.hp = p.hp; C.wasActive = false; if (this.cur && this.cur.h.mode !== game.mode) this.cur = null; }
    if (this.hidden(game)) return; // 창·컷신 중에는 시간도 멈춤
    C.here += 1 / 60; if (p.hp < C.hp - 0.5 && game.mode === 'dungeon') C.hurtAt = C.here; C.hp = p.hp;
    C.combat = game.activeRoom ? C.combat + 1 / 60 : 0; if (C.wasActive && !game.activeRoom && game.mode === 'dungeon') C.clearAt = C.here; C.wasActive = !!game.activeRoom;
    if (this.cur) { const c = this.cur; c.t += 1 / 60;
      let fin = c.t > c.h.max; try { if (!fin && c.t > 1.2 && c.h.done && c.h.done(game, input, c)) fin = true; } catch (e) { fin = true; }
      if (fin && !c.out) c.out = 0.35; if (c.out != null) { c.out -= 1 / 60; if (c.out <= 0) { this.cur = null; this.gap = 2.5; this.checkTel(); } }
      return; }
    if (this.gap > 0) { this.gap -= 1 / 60; return; }
    const s = this.st;
    for (const h of TUTORIAL_HINTS) { if (h.mode !== game.mode || s.seen.includes(h.id)) continue; let ok = false; try { ok = h.when(game, C); } catch (e) { ok = false; }
      if (ok) { s.seen.push(h.id); this.save(); this.cur = { h, t: 0, acc: 0 }; break; } } // 띄우는 순간 본 것으로 저장 → 새로 고쳐도 다시 안 나옴
  },
  checkTel() { const s = this.st; if (!s.tel && this.isDone() && typeof Telemetry !== 'undefined') { s.tel = true; this.save(); Telemetry.tutorial(s.seen.length, false); } },
  draw(ctx, game) {
    const c = this.cur; if (!c || this.blocked(game) || this.hidden(game)) return;
    const B = game.input.binds || {}, k = (id) => (B[id] || []).filter(Boolean).map(keyLabel).join('/') || '—';
    let text = ''; try { text = c.h.text(k, !!IS_MOBILE, game); if (IS_MOBILE && typeof mobileText === 'function') text = mobileText(text) || text; } catch (e) { return; }
    const a = Math.max(0, Math.min(1, c.t * 4, c.out != null ? c.out / 0.35 : 1)); if (a <= 0) return;
    ctx.save(); hudFont(ctx, 8); const tw = Math.min(VIEW_W - 40, Math.ceil(ctx.measureText(text).width) + 26); ctx.restore();
    const w = tw, h = 15, x = Math.round(VIEW_W / 2 - w / 2), y = VIEW_H - 64 + Math.round((1 - Math.min(1, c.t * 4)) * 4);
    ctx.globalAlpha = a * 0.9; ctx.fillStyle = 'rgba(14,10,26,0.82)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,216,74,0.5)'; ctx.fillRect(x, y + h - 1, Math.round(w * Math.max(0, 1 - c.t / c.h.max)), 1); // 남은 시간
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 6, y + 6, 3, 3); // 작은 표시
    ctx.globalAlpha = a; hudText(ctx, text, x + 14, y + 3, '#f4eefc', 'left', 8, w - 18); ctx.globalAlpha = 1;
  }
};
