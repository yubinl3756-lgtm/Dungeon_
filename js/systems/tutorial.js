'use strict';
// ════════════════════════════════════════════
// 튜토리얼: 처음 하는 사람에게 한 단계씩 조작을 알려 줌 (화면 위쪽 안내판, 해 보면 다음 단계로)
//  · 기기에 저장 (게스트도 한 번만): localStorage 'pd_tutorial_v1'
//  · 이미 탐험을 해 본 저장(기록 있음)은 자동으로 끝난 것으로
//  · Esc 메뉴 → '튜토리얼 다시 하기' / 안내판의 '건너뛰기'
//  · 안내 문구는 모두 [임시] (Claude가 쓴 것)
// ════════════════════════════════════════════
const TUTORIAL_KEY = 'pd_tutorial_v1';
const TUTORIAL_STEPS = [ // where: 그 단계가 진행되는 곳 / pc·mobile: 안내 / test: 해냈는지 (프레임마다)
  { id: 'move', where: 'lobby', title: '이동', pc: (k) => `${k('up')}${k('left')}${k('down')}${k('right')} 로 걸어 보세요`, mobile: '화면 왼쪽을 누르고 끌어서 걸어 보세요',
    test: (g, i, T) => { if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((c) => i.isDown(c))) T.acc += 1 / 60; return T.acc > 0.7; } },
  { id: 'dash', where: 'lobby', title: '대시', pc: (k) => `${k('dash')} 로 대시 — 대시하는 동안은 공격을 피할 수 있어요`, mobile: '대시 버튼으로 재빨리 몸을 피해 보세요',
    test: (g, i) => i.wasPressed('Space') },
  { id: 'attack', where: 'lobby', title: '공격', pc: (k) => `${k('attack')} 를 누르고 있으면 마우스 쪽으로 공격 — 허수아비를 때려 보세요`, mobile: '공격 버튼을 누르고 있으면 가까운 적을 자동으로 노려요',
    test: (g, i, T) => { if (i.mouse.down) T.acc += 1 / 60; return T.acc > 0.6; } },
  { id: 'skill', where: 'lobby', title: '스킬', pc: (k) => `${k('skill')} 로 캐릭터 고유 스킬 — 쓰고 나면 잠시 충전돼요`, mobile: '스킬 버튼으로 캐릭터 고유 스킬을 써 보세요',
    test: (g, i) => i.wasPressed('KeyF') },
  { id: 'interact', where: 'lobby', title: '상호작용', pc: (k) => `빛나는 무기고 앞에서 ${k('interact')} — 시작 무기를 고를 수 있어요`, mobile: '빛나는 무기고 앞에서 E 버튼 — 시작 무기를 고를 수 있어요',
    test: (g, i) => i.wasPressed('KeyE') || (g.overlay && g.overlay.type === 'armory') },
  { id: 'portal', where: 'lobby', title: '출발', pc: () => '가운데 던전 포탈로 들어가 탐험을 시작하세요', mobile: '가운데 던전 포탈로 들어가 탐험을 시작하세요',
    test: (g) => g.mode === 'dungeon' },
  { id: 'clear', where: 'dungeon', title: '방 정리', pc: () => '방의 적을 모두 쓰러뜨리면 문이 열려요 — 에너지(파란 막대)는 원거리 무기에 쓰여요', mobile: '방의 적을 모두 쓰러뜨리면 문이 열려요 — 에너지(파란 막대)는 원거리 무기에 쓰여요',
    test: (g, i, T) => { if (T.k0 == null) T.k0 = g.kills || 0; return (g.kills || 0) - T.k0 >= 3; } },
  { id: 'menu', where: 'dungeon', title: '메뉴', pc: () => 'Esc: 메뉴 — 업적 · 퀘스트 · 조작키 설정 · 소리. 이제 마음껏 탐험하세요!', mobile: '오른쪽 위 메뉴 버튼: 업적 · 퀘스트 · 설정. 이제 마음껏 탐험하세요!',
    test: (g, i, T) => { T.acc += 1 / 60; return T.acc > 6 || i.wasPressed('Escape'); } }
];
const Tutorial = {
  st: null, // { step, done, skipped }
  load() { if (this.st) return this.st; let s = null; try { s = JSON.parse(localStorage.getItem(TUTORIAL_KEY) || 'null'); } catch (e) { s = null; } this.st = s && typeof s === 'object' ? s : { step: 0, done: false, fresh: true }; return this.st; },
  save() { try { localStorage.setItem(TUTORIAL_KEY, JSON.stringify({ step: this.st.step, done: !!this.st.done, skipped: !!this.st.skipped })); } catch (e) { /* 저장 불가 환경 */ } },
  isDone() { const s = this.load(); return !!s.done && !s.skipped; },
  active() { const s = this.load(); return !s.done; },
  restart() { this.st = { step: 0, done: false }; this.cur = { acc: 0, t: 0 }; this.save(); },
  finish(skipped) { const s = this.load(); const at = s.step; s.done = true; s.skipped = !!skipped; this.save(); if (typeof Telemetry !== 'undefined') Telemetry.tutorial(at, !!skipped); },
  // 처음 켰을 때: 이미 탐험 기록이 있는 저장이면 튜토리얼 없이 (업적은 줌)
  init(game) { const s = this.load(); if (s.fresh) { delete s.fresh; const sv = game.save || {}; if ((sv.stats && sv.stats.runs) || sv.bestStage) { s.done = true; s.vet = true; } this.save(); } },
  panel() { const w = 300, h = 30; return { x: Math.round(VIEW_W / 2 - w / 2), y: VIEW_H - 78, w, h }; }, // 아래쪽 가운데 (위쪽 체력·공지, 아래쪽 대시·무기 칸과 겹치지 않게)
  skipRect() { const P = this.panel(); return { x: P.x + P.w - 46, y: P.y + 2, w: 42, h: 11 }; },
  tick(game, input) {
    if (window.__toolMode || game.admin || game.coop || game.trialW || game.areaId) return;
    if (!this.active()) return; const s = this.st, S = TUTORIAL_STEPS[s.step]; if (!S) { this.finish(false); return; }
    this.cur = this.cur || { acc: 0, t: 0 };
    if (game.overlay || game.cutscene || game.transition) { if (S.id === 'interact' && game.overlay && game.overlay.type === 'armory') this.advance(game); return; }
    const m = input.mouse, r = this.skipRect();
    if (input.wasPressed('Mouse0') && m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) { m.down = false; this.finish(true); SFX.play('ui'); return; }
    if (S.where !== game.mode && !(S.id === 'portal')) return; // 다른 곳에서 할 단계 (예: 로비 단계인데 던전 중) → 기다림
    this.cur.t += 1 / 60;
    if (this.cur.t > 0.6 && S.test(game, input, this.cur)) this.advance(game);
  },
  advance(game) { const s = this.st; s.step++; this.cur = { acc: 0, t: 0, flash: 0.5 }; SFX.play('coin', 0.6); if (s.step >= TUTORIAL_STEPS.length) { this.finish(false); if (game.showBanner) game.showBanner('튜토리얼 완료!', '업적 「기초 훈련」을 확인해 보세요', '#ffd84a'); } else this.save(); },
  draw(ctx, game) {
    if (window.__toolMode || game.admin || game.coop || game.trialW || game.areaId || game.overlay || game.cutscene || !this.active()) return;
    const s = this.st, S = TUTORIAL_STEPS[s.step]; if (!S || (S.where !== game.mode && S.id !== 'portal')) return;
    const B = game.input.binds || {}, k = (id) => (B[id] || []).filter(Boolean).map(keyLabel).join('/') || '—';
    const text = IS_MOBILE ? S.mobile : S.pc(k), P = this.panel(), w = P.w, x = P.x, y = P.y, h = P.h, t = performance.now() / 1000, fl = this.cur && this.cur.flash ? (this.cur.flash = Math.max(0, this.cur.flash - 1 / 60)) : 0;
    ctx.fillStyle = 'rgba(16,12,30,0.88)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = fl ? '#ffffff' : `rgba(255,216,74,${0.55 + 0.25 * Math.sin(t * 4)})`; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    hudText(ctx, `튜토리얼 ${s.step + 1}/${TUTORIAL_STEPS.length} · ${S.title}`, x + 8, y + 3, '#ffd84a', 'left', 8);
    hudText(ctx, text, x + 8, y + 16, '#ffffff', 'left', 8, w - 16);
    const r = this.skipRect(); hudText(ctx, '건너뛰기', r.x + r.w, r.y + 1, '#8878a0', 'right', 7);
    for (let i = 0; i < TUTORIAL_STEPS.length; i++) { ctx.fillStyle = i < s.step ? '#ffd84a' : i === s.step ? '#ffffff' : 'rgba(255,255,255,0.2)'; ctx.fillRect(x + w - 8 - (TUTORIAL_STEPS.length - i) * 7, y + h - 5, 5, 2); }
  }
};
