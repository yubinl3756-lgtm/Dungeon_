'use strict';
// [사용자 결정] 결정 광맥 — 10-4를 깨면 열리는 하루 한 번 보스전 (일일 퀘스트 느낌)
//  대장간 아래 갱도에서 심층 캐릭터 하나를 골라 들어가, 한 스테이지(시작 방 + 보스 방)에서 광맥의 거신을 쓰러뜨리면 결정석 1000
//  캐릭터는 지금 모습(최근 체크포인트) 그대로 들어가고, 시련이 끝나도 캐릭터 기록은 바뀌지 않음 · 지거나 그만두면 그날 다시 도전 가능
//  거신의 강함은 고른 캐릭터의 체크포인트 깊이에 맞춤 (그 깊이 다음 층의 심층 보스 정도) — 배율은 Claude가 정한 [제안], 대사는 [임시]
const VEIN = { reward: 1000, per10: 100, bossHp: 1.3, bossDmg: 1.0 }; // [사용자 결정] 보상 1000 + 체크포인트 10층마다 100
function veinReward(depth) { return VEIN.reward + VEIN.per10 * Math.floor(Math.max(0, depth || 0) / 10); }
//  // [사용자 결정] 보상 1000 · [제안] 거신 = 그 층 실제 심층 보스의 체력 ×1.3 · 공격력 ×1 (보스전 한 판뿐이라 체력만 조금 더)
const VEIN_PALETTE = { style: 'sanctum', accent: '#7ad0ff', floor: ['#2a3040', '#2c3244'], corridor: ['#20242f', '#222631'], wall: '#3a4258', wallTop: '#4c5670',
  wallFace: '#5a6a8a', faceLine: '#4a5878', deco: 'rgba(122,208,255,0.4)' };
const VEIN_ANNOUNCE_LINES = [ // [사용자 결정] 10-4를 깬 뒤 로비에서 한 번: 광산 개방 알림 (문구 [임시])
  '쿠웅— 발밑 깊은 곳에서 무언가 무너지는 소리가 울린다.',
  '대장간 일꾼: 「이봐! 화덕 자리를 파다가 결정석 광맥이 터졌어!」',
  '결정석 광산이 개방되었다 — 지하 무기고(로비 오른쪽 위 계단)의 대장간으로 가 보자.'
];
const VEIN_EXPLAIN_LINES = () => [ // [사용자 결정] 지하 무기고에 처음 가면 한 번: 광산 설명 (문구 [임시])
  '대장간 아래로, 하늘색 빛이 새어 나오는 갱도가 뚫려 있다.',
  '대장간 일꾼: 「여기가 결정석 광산이야. 안쪽에 결정석을 먹고 자란 바위 거인, 광맥의 거신이 살아.」',
  `대장간 일꾼: 「하루에 한 번, 심층 캐릭터 하나를 데리고 내려가서 놈을 쓰러뜨리면 결정석 ${VEIN.reward.toLocaleString()}개. 체크포인트가 깊은 캐릭터면 10층마다 ${VEIN.per10}개씩 더 얹어 주지.」`,
  '대장간 일꾼: 「대신 놈도 그 캐릭터가 갈 다음 층 보스만큼 단단해져. 져도 잃는 건 없고, 캐릭터 기록도 그대로야.」',
  `결정석 광산 — 하루 한 번 · 심층 캐릭터로 광맥의 거신 처치 · 결정석 ${VEIN.reward.toLocaleString()} (+체크포인트 10층마다 ${VEIN.per10})`
];
const VEIN_WIN_LINES = ['거신의 몸이 무너지며, 가슴의 결정 심장이 산산이 부서진다.', '막혀 있던 광맥이 터지듯 열리고, 결정석이 쏟아져 내린다.', '…갱도 깊은 곳에서, 부서진 결정이 다시 자라나는 소리가 들린다. 내일이면 또 저만큼 커져 있겠지.'];
function veinToday() { return guildDayKey(); }
function veinOpen(sv) { return !!(sv && sv.sanctumReached); }
function veinDoneToday(sv) { return !!(sv && sv.vein && sv.vein.day === veinToday()); }
function veinReopenText() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n, h = Math.floor(m / 3600000), mi = Math.ceil((m % 3600000) / 60000); return h > 0 ? `${h}시간 ${mi}분 뒤` : `${mi}분 뒤`; } // 다음 자정(기기 시간)까지
function veinReady(game) { return veinOpen(game.save) && !veinDoneToday(game.save) && deepCharList(game).length > 0; } // 오늘 도전할 수 있음 (갱도에 표시)
TRIALS.vein = {
  id: 'vein', vein: true, title: '결정석 광산', color: '#7ad0ff', intro: '광맥의 거신이 기다리고 있습니다', reward: 0,
  winText: '광맥의 거신을 쓰러뜨렸습니다', winSub: '', winLines: () => VEIN_WIN_LINES,
  world: DEEP_START,
  W: { name: '결정석 광산', boss: 'boss_vein_colossus', trial: true, rooms: 2, sanctum: false, deep: false, waves: 0, town: false, bossOnly: false, final: false, glitchFloor: false, surface: false, ziggurat: false, /* 심층 층의 특수 표시는 끔 (강함만 빌려 씀) */
    enemies: [['enemy_crystalgolem_001', 2], ['enemy_crystalbat_001', 3], ['enemy_resonancecrystal_001', 1]], palette: VEIN_PALETTE },
  kit: { hp: 0, rarity: ['legendary', 'epic'], lv: 0, buffs: 0, picks: 0 }
};
function veinWorld(C) { return DEEP_START + Math.max(0, Math.min(DEEP_SAVE_DEPTHS[DEEP_SAVE_DEPTHS.length - 1], C.depth || 0)); } // 체크포인트 깊이 다음 층 (10-4 기록은 심층 1)
function veinStart(game, C) { // 고른 심층 캐릭터로 결정 광맥 입장
  const hero = game.data.heroes.get(C.hero); if (!hero || !C.p) return;
  if (veinDoneToday(game.save) || !veinOpen(game.save) || game.coop) { game.overlay = null; return; } // [사용자 결정] 오늘 이미 깼으면 입장 자체가 안 됨
  game.overlay = null; game.input.mouse.down = false;
  game.transition = { t: 0, swapped: false, action: () => {
    game.coopRunKey = null; game.areaId = null; game.runDeep = false; game.deepCharId = null; game.trialId = 'vein'; game.trialRank = 2;
    const w = veinWorld(C); game.mode = 'dungeon'; game.trialW = Object.assign({}, worldDef(w), TRIALS.vein.W); game.worldIdx = w; game.levelIdx = STAGES_PER_WORLD - 1; game.gold = 0; game.kills = 0;
    game.veinChar = { id: C.id, name: C.name, depth: C.depth || 0 }; game.veinRef = null;
    const tr = DATA_TREASURES.find((t) => t.id === game.save.treasureEquipped);
    game.player = game.playerFromSnapshot(hero, deepClone(C.p)); game.useCheckpoint(game.player, C.p, tr);
    game.loadStage();
    game.showBanner(`결정석 광산 — ${C.name}`, `광맥의 거신 (심층 ${w - DEEP_START + 1} 보스 정도) · 이기면 결정석 ${veinReward(C.depth).toLocaleString()}`, '#7ad0ff');
  } };
}
function veinRef(game, w) { // 그 층에서 실제로 나오는 심층 보스의 체력·공격력 (심층 배율 그대로)
  const def = game.data.enemies.get(worldDef(w).boss); if (!def) return null;
  const S = BALANCE.stageScale, k = w * STAGES_PER_WORLD + STAGES_PER_WORLD - 1, i = k > S.taperFrom ? S.taperFrom + (k - S.taperFrom) * S.taper : k;
  const e = new Enemy(0, 0, def, { hp: 1 + S.hp * i, dmg: 1 + S.dmg * i, deep: true }, null); return { hp: e.maxHp, dmg: e.damage };
}
// 거신·몬스터 세기: 시련 중 새로 생긴 적에 한 번씩 — 거신은 그 층 심층 보스 기준, 몬스터(소환물)는 심층 몬스터처럼 공격력만
function veinTick(game) {
  if (!game.trialW || game.trialId !== 'vein') return;
  const R = game.veinRef || (game.veinRef = veinRef(game, game.worldIdx) || { hp: 0, dmg: 0 });
  for (const e of game.enemies) if (!e.veinK && !e.def.dummy) { e.veinK = 1;
    if (e.def.boss && R.hp) { e.maxHp = e.hp = Math.round(R.hp * VEIN.bossHp); e.damage = Math.round(R.dmg * VEIN.bossDmg); }
    else if (!e.def.boss) e.damage = Math.round(e.damage * ((BALANCE.mobDeep && BALANCE.mobDeep.dmg) || 1)); }
}
// 승리 정산: 오늘 처음이면 보상 (자정을 넘겨 끝나도 그날 몫으로 한 번)
function veinPayout(game) {
  const sv = game.save; sv.vein = sv.vein || {}; const today = veinToday();
  if (sv.vein.day === today) return { n: 0, sub: '오늘 몫은 이미 캤습니다 — 내일 다시 오세요' };
  const n = veinReward(game.veinChar && game.veinChar.depth);
  sv.vein.day = today; sv.vein.clears = (sv.vein.clears || 0) + 1; sv.vein.earned = (sv.vein.earned || 0) + n; sv.bank += n;
  return { n, sub: `결정석 ${n.toLocaleString()}개를 캤습니다!${game.veinChar ? ' — ' + game.veinChar.name : ''} · 내일 다시 자라납니다` };
}
// ── 대장간 아래 갱도 입구
class VeinShaft {
  constructor(x, y) { this.x = x; this.y = y; this.radius = 22; this.bubble = null; }
  label(game) { return !veinOpen(game.save) ? '[E] 막힌 갱도' : veinDoneToday(game.save) ? `결정석 광산 — 닫힘 (${veinReopenText()} 열림)` : '[E] 결정석 광산 (오늘 1회)'; }
  get labelColor() { return '#7ad0ff'; }
  interact(game) { const sv = game.save, say = (text) => { this.bubble = { text, t: 2.8 }; SFX.play('ui'); };
    if (!veinOpen(sv)) return say('판자로 막혀 있다. (10-4를 깨면 열림)');
    if (game.coop) return say('멀티 방을 나간 뒤 혼자 들어갈 수 있다.');
    if (veinDoneToday(sv)) return say(`오늘은 입구가 닫혔다. 자정에 다시 열린다 (${veinReopenText()}).`);
    if (!deepCharList(game).length) return say('함께 내려갈 심층 캐릭터가 없다. (10-4를 깨면 생김)');
    const open = () => { game.overlay = { type: 'vein', sel: 0, page: 0 }; game.input.mouse.down = false; SFX.play('ui'); };
    if (!(sv.vein && sv.vein.explained)) { veinExplain(game, this, open); return; }
    open(); }
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0, on = veinOpen(game.save), ready = on && veinReady(game);
    ctx.fillStyle = '#0a0c12'; ctx.fillRect(x - 13, y - 18, 26, 22); ctx.fillStyle = '#141824'; ctx.fillRect(x - 10, y - 14, 20, 18); // 갱도 구멍
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 2.2); const g = ctx.createRadialGradient(x, y - 4, 1, x, y - 4, 20); g.addColorStop(0, '#7ad0ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 22, y - 26, 44, 34); ctx.restore(); }
    for (const [cx, cy, h, c] of [[-7, -2, 6, '#7ad0ff'], [6, -4, 8, '#bfeaff'], [-2, -8, 5, '#9ad8ff'], [3, 0, 4, '#7ad0ff']]) { // 안쪽 결정
      ctx.fillStyle = on ? c : '#4a5468'; ctx.beginPath(); ctx.moveTo(x + cx - 2, y + cy); ctx.lineTo(x + cx, y + cy - h); ctx.lineTo(x + cx + 2, y + cy); ctx.fill(); }
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(x - 15, y - 20, 4, 25); ctx.fillRect(x + 11, y - 20, 4, 25); ctx.fillRect(x - 16, y - 22, 32, 4); // 나무 틀
    ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 16, y - 22, 32, 1); ctx.fillRect(x - 15, y - 20, 1, 25); ctx.fillRect(x + 11, y - 20, 1, 25);
    ctx.fillStyle = '#6a6a78'; ctx.fillRect(x - 8, y + 5, 2, 8); ctx.fillRect(x + 6, y + 5, 2, 8); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#4a3220'; ctx.fillRect(x - 10, y + 6 + i * 3, 20, 1); } // 레일
    if (!on || veinDoneToday(game.save)) { ctx.fillStyle = '#8a6a40'; /* 막아 둔 판자 (10-4 전 · 오늘 이미 깬 뒤) */ ctx.fillRect(x - 12, y - 12, 24, 3); ctx.fillRect(x - 12, y - 4, 24, 3); ctx.fillStyle = '#6a4a28'; ctx.fillRect(x - 12, y - 10, 24, 1); ctx.fillRect(x - 12, y - 2, 24, 1); } // 막아 둔 판자
    else { ctx.fillStyle = '#6a5a4a'; ctx.fillRect(x + 14, y - 2, 10, 6); ctx.fillStyle = '#7ad0ff'; ctx.fillRect(x + 15, y - 4, 3, 2); ctx.fillRect(x + 19, y - 5, 3, 3); ctx.fillStyle = '#2a2a30'; ctx.fillRect(x + 15, y + 4, 2, 2); ctx.fillRect(x + 21, y + 4, 2, 2); // 결정석 실은 광차
      if (game && Math.random() < 0.05) game.effects.part(x + randInt(-8, 8), y - randInt(0, 10), 0, -12, { color: '#bfeaff', life: 0.9, size: 1, size2: 0, drag: 1, add: true }); } }
  renderTop(ctx, game) { if (game && veinReady(game)) { const by = Math.round(this.y) - 34 + Math.round(Math.sin(game.time * 4) * 1.5); hudText(ctx, '!', Math.round(this.x), by, '#ffd84a', 'center', 12); } // 오늘 도전 가능 표시
    if (this.bubble && this.bubble.t > 0) { this.bubble.t -= 1 / 60; hudText(ctx, this.bubble.text, Math.round(this.x), Math.round(this.y) - 34, '#dff4ff', 'center', 7); } }
}
// ── 캐릭터 고르기 창 (심층 캐릭터 카드 그대로)
function veinBtn() { return { x: VIEW_W / 2 - 70, y: VIEW_H - 46, w: 140, h: 18 }; }
function veinOverlayUpdate(game, o, input) {
  if (veinDoneToday(game.save)) { game.overlay = null; return; } // 창이 떠 있는 사이 날짜·상태가 바뀌어도 입장 불가
  const list = deepCharList(game), m = input.mouse, hit = (r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
  if (!list.length || input.wasPressed('Escape') || input.wasPressed('KeyE')) { game.overlay = null; game.input.mouse.down = false; return; }
  const n = list.length, mv = (d) => { o.sel = Math.max(0, Math.min(n - 1, (o.sel || 0) + d)); };
  if (input.wasPressed('ArrowRight') || input.wasPressed('KeyD')) mv(1); if (input.wasPressed('ArrowLeft') || input.wasPressed('KeyA')) mv(-1);
  if (input.wasPressed('ArrowDown') || input.wasPressed('KeyS')) mv(2); if (input.wasPressed('ArrowUp') || input.wasPressed('KeyW')) mv(-2);
  o.sel = Math.max(0, Math.min(n - 1, o.sel || 0)); o.page = Math.floor(o.sel / 8);
  if (input.wasPressed('Enter')) { veinStart(game, list[o.sel]); return; }
  if (!input.wasPressed('Mouse0')) return; input.mouse.down = false;
  for (let j = 0; j < 8; j++) { const i = o.page * 8 + j; if (i < n && hit(deepCharCard(i))) { if (o.sel === i && o.lastClick && performance.now() - o.lastClick < 400) { veinStart(game, list[i]); return; } o.sel = i; o.lastClick = performance.now(); SFX.play('ui'); return; } }
  if (hit(veinBtn())) veinStart(game, list[o.sel]);
}
function veinOverlayDraw(ctx, game, o) {
  const list = deepCharList(game), m = game.input.mouse, hit = (r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h; if (!list.length) return;
  o.sel = Math.max(0, Math.min(list.length - 1, o.sel || 0)); const page = Math.floor(o.sel / 8), pages = Math.ceil(list.length / 8);
  hudText(ctx, '결정석 광산 — 함께 내려갈 캐릭터', VIEW_W / 2, 8, '#7ad0ff', 'center', 12);
  hudText(ctx, `하루 한 번 · 광맥의 거신 처치 = 결정석 ${VEIN.reward.toLocaleString()} + 체크포인트 10층마다 ${VEIN.per10} · 거신도 그 깊이만큼 강해짐 · 캐릭터 기록은 그대로`, VIEW_W / 2, 22, '#8a94b4', 'center', 7);
  list.slice(page * 8, page * 8 + 8).forEach((C, j) => { const i = page * 8 + j, r = deepCharCard(i), w = veinWorld(C);
    drawDeepCard(ctx, game, r.x, r.y, r.w, r.h, C.hero, C.p, { name: C.name, sel: i === o.sel, hov: hit(r), gold: C.gold || 0, right: `심층 ${w - DEEP_START + 1} 보스급 · 결정석 ${veinReward(C.depth).toLocaleString()}`, rightColor: '#7ad0ff' }); });
  if (pages > 1) hudText(ctx, `${page + 1} / ${pages} 쪽  (←→)`, VIEW_W - 14, VIEW_H - 62, '#8a80a4', 'right', 7);
  const r = veinBtn(), hv = hit(r); ctx.fillStyle = hv ? '#bfeaff' : '#7ad0ff'; ctx.fillRect(r.x, r.y, r.w, r.h);
  hudText(ctx, `${list[o.sel].name} — 내려가기`, r.x + r.w / 2, r.y + 5, '#10233a', 'center', 8, r.w - 6);
  hudText(ctx, `클릭 / ↑↓←→: 고르기   ·   Enter: 입장   ·   Esc: 닫기${game.save.vein && game.save.vein.earned ? '   ·   지금까지 캔 결정석 ' + game.save.vein.earned.toLocaleString() : ''}`, VIEW_W / 2, VIEW_H - 14, '#6e6688', 'center', 7);
}
// ── 한 번만 뜨는 장면: 로비에서 광산 개방 알림 (10-4를 깬 뒤 · 예전에 깬 사람도) → 지하 무기고에 처음 가면 광산 설명
function veinExplain(game, shaft, then) { const sv = game.save;
  game.playCutscene(VEIN_EXPLAIN_LINES(), { always: true, force: true, focus: shaft ? { x: shaft.x, y: shaft.y - 10 } : null, done: () => { sv.vein = Object.assign({}, sv.vein, { announced: true, explained: true }); writeSave(sv); if (then) then(); } }); }
function veinSceneTick(game) {
  const sv = game.save; if (!sv || !veinOpen(sv) || game.mode !== 'lobby' || game.overlay || game.cutscene || game.transition || game.locked || !game.player || game.coop) return;
  if (game.legendIntro && game.legendIntro.K) return;
  const V = sv.vein || {};
  if (game.lobbyArea === 'vault') { if (!V.explained) { const sh = game.props.find((p) => p instanceof VeinShaft); if (sh) veinExplain(game, sh); } return; }
  if (!V.announced && !game.lobbyArea) { if (game.addShake) game.addShake(0.35, 3); if (typeof SFX !== 'undefined') SFX.play('hurt', 0.4);
    game.playCutscene(VEIN_ANNOUNCE_LINES, { always: true, force: true, done: () => { sv.vein = Object.assign({}, sv.vein, { announced: true }); writeSave(sv); game.showBanner('결정석 광산 개방', '지하 무기고(오른쪽 위 계단) → 대장간 아래 갱도', '#7ad0ff'); } }); }
}
