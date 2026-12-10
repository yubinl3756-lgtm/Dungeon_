'use strict';
// [사용자 요청] 결정 광맥 — 결정석을 한 번에 크게 얻는 시련 (카멜롯처럼 층마다 강해짐)
//  대장간 아래 갱도에서 입장 · 10-4 돌파(성역) 뒤 열림 · 층을 깨야 다음 층이 열림
//  보상: 층마다 처음 깰 때 크게(first), 다시 깨면 조금(again) · 대장간 기초 공격력·방어력이 그대로 적용되어 연구할수록 위층이 쉬워짐
//  층 구성·배율·보상은 Claude가 정한 [제안], 대사는 [임시]
const VEIN_FLOORS = [ // hp/dmg: 보스·몬스터 체력·공격력 배율 (기준 = 카멜롯 1층 가웨인 정도) · lv: 고르는 무기 강화 · picks: 고르는 축복 수 · hp0: 추가 체력
  { n: 1, hp: 1.0, dmg: 1.0, lv: 4, picks: 3, hp0: 135, first: 3000, again: 300, color: '#9ad8ff' },
  { n: 2, hp: 1.4, dmg: 1.15, lv: 6, picks: 3, hp0: 150, first: 5000, again: 400, color: '#7ac8ff' },
  { n: 3, hp: 2.0, dmg: 1.3, lv: 8, picks: 4, hp0: 165, first: 8000, again: 500, color: '#6ab0ff' },
  { n: 4, hp: 2.8, dmg: 1.45, lv: 10, picks: 4, hp0: 180, first: 12000, again: 650, color: '#8a9aff' },
  { n: 5, hp: 3.8, dmg: 1.6, lv: 10, picks: 5, hp0: 200, first: 20000, again: 800, color: '#c0a0ff' }
];
const VEIN_FIRST_TOTAL = VEIN_FLOORS.reduce((s, F) => s + F.first, 0);
const VEIN_PALETTE = { style: 'sanctum', accent: '#7ad0ff', floor: ['#2a3040', '#2c3244'], corridor: ['#20242f', '#222631'], wall: '#3a4258', wallTop: '#4c5670',
  wallFace: '#5a6a8a', faceLine: '#4a5878', deco: 'rgba(122,208,255,0.4)' };
const VEIN_MEET_LINES = [ // [임시] 처음 갱도에 다가갔을 때
  '대장간 바닥 아래로, 하늘색 빛이 새어 나오는 갱도가 뚫려 있다.',
  '일꾼: 「화덕 자리를 넓히려고 바닥을 파다가 이게 나왔어. 벽이 전부 결정석이야!」',
  '일꾼: 「그런데 안쪽에 바위 거인이 살아. 결정석을 먹고 자란 놈이라, 깊이 들어갈수록 더 크고 단단해지지.」',
  '일꾼: 「놈을 쓰러뜨리면 그 층의 광맥은 네 몫이야. 대장간 연구비가 필요하면… 한번 내려가 보라고.」'
];
const VEIN_WIN_LINES = (n, first) => first ? [ // [임시]
  '거신의 몸이 무너지며, 가슴의 결정 심장이 산산이 부서진다.',
  '막혀 있던 광맥이 터지듯 열리고, 결정석이 쏟아져 내린다.',
  n < VEIN_FLOORS.length ? '더 깊은 곳에서, 더 큰 무언가가 바위를 긁는 소리가 들린다.' : '갱도 가장 깊은 곳에 마침내 고요가 내려앉는다.'
] : ['거신이 다시 무너진다. 새로 자라난 결정석을 챙긴다.'];
function veinTrialId(n) { return 'vein' + n; }
function veinFloorOf(id) { const m = /^vein(\d)$/.exec(id || ''); return m ? VEIN_FLOORS[+m[1] - 1] || null : null; }
function veinBest(sv) { return (sv && sv.vein && sv.vein.best) || 0; }
function veinOpen(sv) { return !!(sv && sv.sanctumReached); }
function veinUnlocked(sv, n) { return veinOpen(sv) && n <= veinBest(sv) + 1; }
// 시련 등록 (lore.js의 TRIALS에 추가)
VEIN_FLOORS.forEach((F) => {
  TRIALS[veinTrialId(F.n)] = {
    id: veinTrialId(F.n), vein: F.n, title: `결정 광맥 — ${F.n}층`, color: F.color, intro: `광맥의 거신 (${F.n}층)이 기다리고 있습니다`, reward: 0,
    confirm: [`결정 광맥 ${F.n}층 — 결정 몬스터를 뚫고 광맥의 거신과 싸웁니다`, `처음 깨면 결정석 ${F.first.toLocaleString()} · 다시 깨면 ${F.again.toLocaleString()} — 고른 진화 단계 · 도감 무기 2개 +${F.lv} · 축복 ${F.picks}개 고르기 · 대장간 기초 공격력·방어력 적용`],
    again: '지거나 그만둬도 잃는 것은 없고, 언제든 대장간 아래 갱도에서 다시 도전할 수 있습니다',
    winText: `광맥의 거신을 쓰러뜨렸습니다 (${F.n}층)`, winSub: '', winLines: () => VEIN_WIN_LINES(F.n, veinBest(window.__game && window.__game.save) < F.n),
    world: 9,
    W: { name: `결정 광맥 — ${F.n}층`, boss: 'boss_vein_colossus', trial: true, rooms: 3, sanctum: false, deep: false, waves: 2,
      enemies: [['enemy_crystalgolem_001', 2], ['enemy_crystalbat_001', 3], ['enemy_resonancecrystal_001', 1], ['enemy_cspider_001', 2]], palette: VEIN_PALETTE },
    kit: { hp: F.hp0, rarity: ['legendary', 'epic'], lv: F.lv, buffs: 0, picks: F.picks }
  };
});
// 층 배율: 시련 중 새로 생긴 적(보스·몬스터·소환물)에 한 번씩
function veinTick(game) {
  const F = game.trialW && veinFloorOf(game.trialId); if (!F) return;
  for (const e of game.enemies) if (!e.veinK && !e.def.dummy) { e.veinK = 1; e.maxHp = Math.round(e.maxHp * F.hp); e.hp = Math.round(e.hp * F.hp); e.damage = Math.round(e.damage * F.dmg); }
}
// 승리 정산: 처음이면 first, 아니면 again → 결과 화면 문구
function veinPayout(game, T) {
  const F = VEIN_FLOORS[T.vein - 1], sv = game.save; sv.vein = sv.vein || {}; const first = (sv.vein.best || 0) < F.n, n = first ? F.first : F.again;
  if (first) sv.vein.best = F.n; sv.vein.clears = (sv.vein.clears || 0) + 1; sv.vein.earned = (sv.vein.earned || 0) + n; sv.bank += n;
  return { n, sub: first ? `첫 돌파 보상 · 결정석 ${n.toLocaleString()}개!${F.n < VEIN_FLOORS.length ? ` — ${F.n + 1}층이 열렸습니다` : ' — 광맥을 끝까지 정복했습니다'}` : `다시 돌파 · 결정석 ${n.toLocaleString()}개` };
}
// ── 대장간 아래 갱도 입구
class VeinShaft {
  constructor(x, y) { this.x = x; this.y = y; this.radius = 22; this.bubble = null; }
  label(game) { return veinOpen(game.save) ? '[E] 결정 광맥' : '[E] 막힌 갱도'; }
  get labelColor() { return '#7ad0ff'; }
  interact(game) { const sv = game.save;
    if (!veinOpen(sv)) { this.bubble = { text: '판자로 막혀 있다. (10-4를 돌파하면 열림)', t: 2.5 }; SFX.play('ui'); return; }
    if (game.coop) { this.bubble = { text: '멀티 방을 나간 뒤 혼자 들어갈 수 있다.', t: 2.5 }; SFX.play('ui'); return; }
    const open = () => { game.overlay = { type: 'vein', msg: null }; game.input.mouse.down = false; SFX.play('ui'); };
    if (!(sv.vein && sv.vein.met)) { game.playCutscene(VEIN_MEET_LINES, { always: true, force: true, focus: { x: this.x, y: this.y - 10 }, done: () => { sv.vein = Object.assign({}, sv.vein, { met: true }); writeSave(sv); open(); } }); return; }
    open(); }
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0, on = veinOpen(game.save);
    ctx.fillStyle = '#0a0c12'; ctx.fillRect(x - 13, y - 18, 26, 22); ctx.fillStyle = '#141824'; ctx.fillRect(x - 10, y - 14, 20, 18); // 갱도 구멍
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 2.2); const g = ctx.createRadialGradient(x, y - 4, 1, x, y - 4, 20); g.addColorStop(0, '#7ad0ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 22, y - 26, 44, 34); ctx.restore(); }
    for (const [cx, cy, h, c] of [[-7, -2, 6, '#7ad0ff'], [6, -4, 8, '#bfeaff'], [-2, -8, 5, '#9ad8ff'], [3, 0, 4, '#7ad0ff']]) { // 안쪽 결정
      ctx.fillStyle = on ? c : '#4a5468'; ctx.beginPath(); ctx.moveTo(x + cx - 2, y + cy); ctx.lineTo(x + cx, y + cy - h); ctx.lineTo(x + cx + 2, y + cy); ctx.fill(); }
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(x - 15, y - 20, 4, 25); ctx.fillRect(x + 11, y - 20, 4, 25); ctx.fillRect(x - 16, y - 22, 32, 4); // 나무 틀
    ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 16, y - 22, 32, 1); ctx.fillRect(x - 15, y - 20, 1, 25); ctx.fillRect(x + 11, y - 20, 1, 25);
    ctx.fillStyle = '#6a6a78'; ctx.fillRect(x - 8, y + 5, 2, 8); ctx.fillRect(x + 6, y + 5, 2, 8); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#4a3220'; ctx.fillRect(x - 10, y + 6 + i * 3, 20, 1); } // 레일
    if (!on) { ctx.fillStyle = '#8a6a40'; ctx.fillRect(x - 12, y - 12, 24, 3); ctx.fillRect(x - 12, y - 4, 24, 3); ctx.fillStyle = '#6a4a28'; ctx.fillRect(x - 12, y - 10, 24, 1); ctx.fillRect(x - 12, y - 2, 24, 1); } // 막아 둔 판자
    else { ctx.fillStyle = '#6a5a4a'; ctx.fillRect(x + 14, y - 2, 10, 6); ctx.fillStyle = '#7ad0ff'; ctx.fillRect(x + 15, y - 4, 3, 2); ctx.fillRect(x + 19, y - 5, 3, 3); ctx.fillStyle = '#2a2a30'; ctx.fillRect(x + 15, y + 4, 2, 2); ctx.fillRect(x + 21, y + 4, 2, 2); // 결정석 실은 광차
      if (game && Math.random() < 0.05) game.effects.part(x + randInt(-8, 8), y - randInt(0, 10), 0, -12, { color: '#bfeaff', life: 0.9, size: 1, size2: 0, drag: 1, add: true }); } }
  renderTop(ctx) { if (this.bubble && this.bubble.t > 0) { this.bubble.t -= 1 / 60; hudText(ctx, this.bubble.text, Math.round(this.x), Math.round(this.y) - 34, '#dff4ff', 'center', 7); } }
}
// ── 층 고르기 창
function veinRow(i) { const w = 360, h = 32; return { x: (VIEW_W - w) / 2, y: 58 + i * 36, w, h }; }
function veinOverlayUpdate(game, o, input) {
  const m = input.mouse, sv = game.save; let ch = -1;
  VEIN_FLOORS.forEach((F, i) => { if (input.wasPressed('Digit' + (i + 1))) ch = i; });
  if (input.wasPressed('Mouse0')) VEIN_FLOORS.forEach((F, i) => { const r = veinRow(i); if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) ch = i; });
  if (o.msg && o.msg.t > 0) o.msg.t -= STEP;
  if (ch >= 0) { const F = VEIN_FLOORS[ch];
    if (!veinUnlocked(sv, F.n)) { o.msg = { text: `${F.n - 1}층을 먼저 돌파하세요`, color: '#ff9a8a', t: 2.5 }; SFX.play('ui'); return; }
    game.askTrial(veinTrialId(F.n)); return; }
  if (input.wasPressed('Escape') || input.wasPressed('KeyE')) { game.overlay = null; game.input.mouse.down = false; }
}
function veinOverlayDraw(ctx, game, o) {
  const sv = game.save, best = veinBest(sv), m = game.input.mouse;
  hudText(ctx, '결정 광맥', VIEW_W / 2, 14, '#7ad0ff', 'center', 16);
  hudText(ctx, `광맥의 거신을 쓰러뜨리고 결정석을 캐세요 · 첫 돌파 보상 합계 ${VIEW_FIRST_LABEL()}`, VIEW_W / 2, 36, '#bfeaff', 'center', 8);
  VEIN_FLOORS.forEach((F, i) => { const r = veinRow(i), lock = !veinUnlocked(sv, F.n), done = best >= F.n, hov = !lock && m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
    ctx.fillStyle = hov ? 'rgba(122,208,255,0.18)' : done ? 'rgba(122,255,170,0.07)' : 'rgba(255,255,255,0.05)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = lock ? '#4a4a58' : done ? '#7affaa' : F.color; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    hudText(ctx, `${F.n}. ${F.n}층`, r.x + 10, r.y + 5, lock ? '#777' : F.color, 'left', 11);
    hudText(ctx, `거신 체력 ×${F.hp} · 공격력 ×${F.dmg} · 무기 +${F.lv} · 축복 ${F.picks}개`, r.x + 10, r.y + 19, lock ? '#666' : '#c8d0e0', 'left', 8);
    hudText(ctx, lock ? '잠김' : done ? `돌파함 · 다시 ${F.again.toLocaleString()}` : `첫 돌파 ${F.first.toLocaleString()}`, r.x + r.w - 10, r.y + 6, lock ? '#777' : done ? '#7affaa' : '#ffd84a', 'right', 10);
    hudText(ctx, lock ? `${F.n - 1}층 돌파 후` : '결정석', r.x + r.w - 10, r.y + 19, '#8a94a8', 'right', 7); });
  if (o.msg && o.msg.t > 0) hudText(ctx, o.msg.text, VIEW_W / 2, VIEW_H - 34, o.msg.color, 'center', 9);
  hudText(ctx, `번호 키 / 클릭: 도전 · Esc: 닫기${sv.vein && sv.vein.earned ? `   ·   지금까지 캔 결정석 ${sv.vein.earned.toLocaleString()}` : ''}`, VIEW_W / 2, VIEW_H - 16, '#888', 'center', 8);
}
function VIEW_FIRST_LABEL() { return VEIN_FIRST_TOTAL.toLocaleString(); }
