'use strict';
// [사용자 결정] 결정 광맥 — 10-4를 깨면 열리는 하루 한 번 보스전 (일일 퀘스트 느낌)
//  대장간 아래 갱도에서 심층 캐릭터 하나를 골라 들어가, 한 스테이지(시작 방 + 보스 방)에서 광맥의 거신을 쓰러뜨리면 결정석 1000
//  캐릭터는 지금 모습(최근 체크포인트) 그대로 들어가고, 시련이 끝나도 캐릭터 기록은 바뀌지 않음 · 지거나 그만두면 그날 다시 도전 가능
//  거신의 강함은 고른 캐릭터의 체크포인트 깊이에 맞춤 (그 깊이 다음 층의 심층 보스 정도) — 배율은 Claude가 정한 [제안], 대사는 [임시]
const VEIN = { reward: 1000, per10: 100, bossHp: 25000, bossDmg: 53, noHit: 500, dodge: 200 }; // noHit·dodge: [사용자 결정] 노히트·자폭 회피 보너스 (수치 [제안]) // [사용자 결정] 보상 1000 + 체크포인트 10층마다 100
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
  '대장간 일꾼: 「한 대도 안 맞고 잡으면 결정석 '+VEIN.noHit+'개, 마지막 자폭을 결정 기둥 뒤에서 버티면 '+VEIN.dodge+'개를 더 얹어 주지.」',
  '대장간 일꾼: 「놈은 바닥에서 결정을 솟구치게 하고, 광차를 굴리고, 천장을 무너뜨려. 공명 수정이 남아 있으면 갑옷까지 두르니 수정부터 깨. 져도 잃는 건 없고, 캐릭터 기록도 그대로야.」',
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
function veinWorld(C) { return DEEP_START; } // [사용자 결정] 난이도는 깊이와 상관없이 고정 (보상만 깊이 따라)
function veinStart(game, C) { // 고른 심층 캐릭터로 결정 광맥 입장
  const hero = game.data.heroes.get(C.hero); if (!hero || !C.p) return;
  if (veinDoneToday(game.save) || !veinOpen(game.save) || game.coop) { game.overlay = null; return; } // [사용자 결정] 오늘 이미 깼으면 입장 자체가 안 됨
  game.overlay = null; game.input.mouse.down = false;
  game.transition = { t: 0, swapped: false, action: () => {
    game.coopRunKey = null; game.areaId = null; game.runDeep = false; game.deepCharId = null; game.trialId = 'vein'; game.trialRank = 2;
    const w = veinWorld(C); game.mode = 'dungeon'; game.trialW = Object.assign({}, worldDef(w), TRIALS.vein.W); game.worldIdx = w; game.levelIdx = STAGES_PER_WORLD - 1; game.gold = 0; game.kills = 0;
    game.veinChar = { id: C.id, name: C.name, depth: C.depth || 0 }; game.veinHurt = false; game.veinDodged = false; game.veinHp = null;
    const tr = DATA_TREASURES.find((t) => t.id === game.save.treasureEquipped);
    game.player = game.playerFromSnapshot(hero, deepClone(C.p)); game.useCheckpoint(game.player, C.p, tr);
    game.loadStage();
    game.showBanner(`결정석 광산 — ${C.name}`, `광맥의 거신 · 이기면 결정석 ${veinReward(C.depth).toLocaleString()}`, '#7ad0ff');
  } };
}
// 거신·몬스터 세기: 시련 중 새로 생긴 적에 한 번씩 — [사용자 결정] 거신은 검의 시련 보스(체력 약 5만·공격력 약 105)의 절반으로 고정, 몬스터(소환물)는 심층 몬스터처럼 공격력만
function veinTick(game) {
  if (!game.trialW || game.trialId !== 'vein') return;
  { const B = game.enemies.find((e) => e.def.boss), p = game.player; // 노히트 판정: 거신이 나온 뒤 체력이 한 번이라도 줄면 실패
    if (B && p) { if (game.veinHp != null && p.hp < game.veinHp - 0.01 && !game.veinHurt) { game.veinHurt = true; if (B.alive) game.effects.text(p.x, p.y - 30, '노히트 실패', '#ff8a8a'); } game.veinHp = p.hp; } }
  for (const e of game.enemies) if (!e.veinK && !e.def.dummy) { e.veinK = 1;
    if (e.def.boss) { e.maxHp = e.hp = VEIN.bossHp; e.damage = VEIN.bossDmg; }
    else if (!e.def.boss) e.damage = Math.round(e.damage * ((BALANCE.mobDeep && BALANCE.mobDeep.dmg) || 1)); }
}
// 승리 정산: 오늘 처음이면 보상 (자정을 넘겨 끝나도 그날 몫으로 한 번)
function veinPayout(game) {
  const sv = game.save; sv.vein = sv.vein || {}; const today = veinToday();
  if (sv.vein.day === today) return { n: 0, sub: '오늘 몫은 이미 캤습니다 — 내일 다시 오세요' };
  const n = veinReward(game.veinChar && game.veinChar.depth);
  const nohit = !game.veinHurt, dodge = !!game.veinDodged, bonus = (nohit ? VEIN.noHit : 0) + (dodge ? VEIN.dodge : 0), tot = n + bonus;
  sv.vein.day = today; sv.vein.clears = (sv.vein.clears || 0) + 1; sv.vein.earned = (sv.vein.earned || 0) + tot; sv.bank += tot;
  if (nohit) sv.vein.nohit = (sv.vein.nohit || 0) + 1; if (dodge) sv.vein.dodged = (sv.vein.dodged || 0) + 1;
  const extra = [nohit ? `노히트 +${VEIN.noHit}` : '', dodge ? `자폭 회피 +${VEIN.dodge}` : ''].filter(Boolean).join(' · ');
  return { n: tot, sub: `결정석 ${tot.toLocaleString()}개를 캤습니다!${extra ? ` (${extra})` : ''}${game.veinChar ? ' — ' + game.veinChar.name : ''}` };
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
    drawDeepCard(ctx, game, r.x, r.y, r.w, r.h, C.hero, C.p, { name: C.name, sel: i === o.sel, hov: hit(r), gold: C.gold || 0, right: `체크포인트 ${C.depth || 0}층 · 결정석 ${veinReward(C.depth).toLocaleString()}`, rightColor: '#7ad0ff' }); });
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
// ── 광맥의 거신 고유 패턴 [사용자 요청: 특이한 패턴 많이] — 수치는 Claude가 정한 [제안], 이름은 [임시]
class VeinFx { // 패턴이 남기는 표시·판정 (보스가 쓰러지면 함께 사라짐)
  constructor(o) { Object.assign(this, o); this.t = 0; this.alive = true; }
  update(dt, world) { this.t += dt; if (!this.e || !this.e.alive) { this.alive = false; return; } if (this.tick) this.tick(dt, world, this); if (this.t >= this.dur) { if (this.end) this.end(world, this); this.alive = false; } }
  render(ctx) { if (this.draw) this.draw(ctx, this); }
}
const veinFx = (world, e, o) => { const z = new VeinFx(Object.assign({ e }, o)); world.zones.push(z); return z; };
const veinHit = (world, test, dmg) => world.eachTarget((q) => { if (q.state !== 'DEAD' && test(q)) world.damagePlayer(dmg); });
const veinRoom = (world) => (typeof swordRoomRect === 'function' ? swordRoomRect(world) : { x0: world.player.x - 200, y0: world.player.y - 120, x1: world.player.x + 200, y1: world.player.y + 120 });
function veinSpot(world, R, near, minD, taken) { // 막히지 않은 자리 (near 근처 · 서로 minD 이상)
  for (let k = 0; k < 60; k++) { const x = near ? clamp(near.x + (Math.random() - 0.5) * 2 * near.r, R.x0 + 16, R.x1 - 16) : R.x0 + 16 + Math.random() * (R.x1 - R.x0 - 32), y = near ? clamp(near.y + (Math.random() - 0.5) * 2 * near.r, R.y0 + 16, R.y1 - 16) : R.y0 + 16 + Math.random() * (R.y1 - R.y0 - 32);
    if (overlapsSolid(x, y, 8, world.map) || (taken || []).some((c) => Math.hypot(c.x - x, c.y - y) < minD)) continue; return { x, y }; }
  return { x: world.player.x, y: world.player.y };
}
function veinCrystal(ctx, x, y, h, a) { // 바닥에서 솟은 결정 (h: 높이)
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  for (const [dx, hh, w, c] of [[-5, 0.7, 3, '#5ab0e0'], [4, 0.8, 3, '#7ad0ff'], [0, 1, 4, '#bfeaff']]) { ctx.fillStyle = '#141824'; ctx.beginPath(); ctx.moveTo(x + dx - w - 1, y + 1); ctx.lineTo(x + dx, y - h * hh - 1); ctx.lineTo(x + dx + w + 1, y + 1); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + dx - w, y); ctx.lineTo(x + dx, y - h * hh); ctx.lineTo(x + dx + w, y); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x), Math.round(y - h + 2), 1, Math.max(1, Math.round(h * 0.4))); ctx.restore();
}
function veinWarnCircle(ctx, x, y, r, k, col) { ctx.save(); ctx.globalAlpha = 0.25 + 0.2 * k; ctx.fillStyle = col || 'rgba(122,208,255,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, r * k, r * k * 0.7, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#bfeaff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
Object.assign(BOSS_PATTERNS, {
  // 결정 성장: 플레이어 주변 바닥에 예고 원 → 결정 기둥이 솟으며 찌름 → 잠시 서 있다가 산산이 부서지며 파편 탄
  crystalGrow: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; const R = veinRoom(world), p = world.player, spots = [];
      for (let i = 0; i < P.count; i++) spots.push(veinSpot(world, R, i === 0 ? { x: p.x, y: p.y, r: 6 } : { x: p.x, y: p.y, r: 120 }, 34, spots));
      spots.forEach((s, i) => { const delay = (P.delay + i * 0.08) / spd, life = P.life / spd, dmg = Math.round(e.damage * 0.9), sh = Math.round(e.damage * 0.6);
        veinFx(world, e, { x: s.x, y: s.y, dur: delay + life, hit: false,
          tick: (dt2, w, z) => { if (!z.hit && z.t >= delay) { z.hit = true; w.effects.burst(z.x, z.y - 6, '#bfeaff', 10); SFX.play('hit', 0.05); veinHit(w, (q) => Math.hypot(q.x - z.x, (q.y - z.y) * 1.3) < 15, dmg); } },
          end: (w, z) => { for (let k = 0; k < P.shards; k++) w.enemyShoot(z.x, z.y - 6, k / P.shards * TAU + Math.random() * 0.2, P.speed, sh, k % 2 ? '#bfeaff' : '#7ad0ff', 3); w.effects.ring(z.x, z.y - 4, 20, '#bfeaff'); },
          draw: (c, z) => { if (z.t < delay) veinWarnCircle(c, z.x, z.y, 15, z.t / delay); else { const k = Math.min(1, (z.t - delay) * 8), shake = z.t > delay + life - 0.4 ? (Math.random() - 0.5) * 2 : 0; veinCrystal(c, z.x + shake, z.y, 22 * k); } } }); }); }
    return d.t >= 0.5 / spd; } },
  // 광맥 균열: 거신이 땅을 내리치면 플레이어 쪽으로 균열선이 예고되고 → 선을 따라 결정 가시가 솟음
  veinCrack: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; world.addShake(0.15, 2); const p = world.player, a0 = Math.atan2(p.y - e.y, p.x - e.x), tele = P.tele / spd, dmg = Math.round(e.damage * 1.0);
      for (let i = 0; i < P.lines; i++) { const a = a0 + (i - (P.lines - 1) / 2) * P.spread, x0 = e.x, y0 = e.y, x1 = e.x + Math.cos(a) * P.len, y1 = e.y + Math.sin(a) * P.len;
        veinFx(world, e, { dur: tele + 0.45, hit: false, tick: (dt2, w, z) => { if (!z.hit && z.t >= tele) { z.hit = true; w.addShake(0.12, 2);
              veinHit(w, (q) => { const L = Math.hypot(x1 - x0, y1 - y0), u = clamp(((q.x - x0) * (x1 - x0) + (q.y - y0) * (y1 - y0)) / (L * L), 0, 1); return Math.hypot(q.x - (x0 + (x1 - x0) * u), q.y - (y0 + (y1 - y0) * u)) < P.width; }, dmg);
              for (let k = 0; k < 3; k++) w.enemyShoot(x1, y1, a + (k - 1) * 0.5, 130, Math.round(e.damage * 0.6), '#7ad0ff', 3); } },
          draw: (c, z) => { if (z.t < tele) { const k = z.t / tele; c.save(); c.globalAlpha = 0.35 + 0.4 * k; c.strokeStyle = '#7ad0ff'; c.lineWidth = 1 + 2 * k; c.setLineDash([5, 3]); c.lineDashOffset = -z.t * 40; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * Math.min(1, k * 1.6), y0 + (y1 - y0) * Math.min(1, k * 1.6)); c.stroke(); c.restore(); }
            else { const k = 1 - (z.t - tele) / 0.45; for (let s = 16; s < P.len; s += 14) veinCrystal(c, x0 + Math.cos(a) * s, y0 + Math.sin(a) * s, 14 * k + 2, k); } } }); } }
    return d.t >= (P.tele + 0.3) / spd; } },
  // 프리즘 굴절: 공중에 프리즘 몇 개 → 거신이 빛을 쏘아 넣으면 프리즘마다 플레이어 쪽으로 부채꼴 탄 (2번)
  prism: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; const R = veinRoom(world), p = world.player; d.ps = []; for (let i = 0; i < P.count; i++) d.ps.push(veinSpot(world, R, { x: p.x, y: p.y, r: 130 }, 60, d.ps.concat([{ x: p.x, y: p.y }])));
      const tot = (P.tele * P.times + 0.6) / spd; d.ps.forEach((s) => veinFx(world, e, { x: s.x, y: s.y - 10, dur: tot, draw: (c, z) => { const b = Math.sin(z.t * 4) * 2, y = z.y + b, lit = d.lit && performance.now() - d.lit < 250;
        if (d.beam) { c.save(); c.globalAlpha = 0.5; c.strokeStyle = '#bfeaff'; c.lineWidth = lit ? 3 : 1; c.beginPath(); c.moveTo(e.x, e.y - 10); c.lineTo(z.x, y); c.stroke(); c.restore(); }
        c.fillStyle = '#141824'; c.beginPath(); c.moveTo(z.x, y - 9); c.lineTo(z.x + 7, y + 5); c.lineTo(z.x - 7, y + 5); c.fill(); c.fillStyle = lit ? '#ffffff' : '#9ad8ff'; c.beginPath(); c.moveTo(z.x, y - 7); c.lineTo(z.x + 5, y + 4); c.lineTo(z.x - 5, y + 4); c.fill(); c.fillStyle = '#e0f6ff'; c.fillRect(z.x - 1, y - 4, 1, 5); } })); d.n = 0; }
    d.beam = true; if (d.t >= P.tele / spd) { d.t = 0; d.n++; d.lit = performance.now(); SFX.play('hit', 0.04); const p = world.player, dmg = Math.round(e.damage * 0.65);
      for (const s of d.ps) { const a = Math.atan2(p.y - s.y, p.x - s.x); for (let k = 0; k < P.fan; k++) world.enemyShoot(s.x, s.y - 10, a + (k - (P.fan - 1) / 2) * P.spread, P.speed, dmg, k % 2 ? '#ffffff' : '#9ad8ff', 3); world.effects.ring(s.x, s.y - 10, 12, '#bfeaff'); }
      if (d.n >= P.times) { d.beam = false; return true; } }
    return false; } },
  // 광차 폭주: 방을 가로지르는 레인이 붉게 예고 → 결정석을 실은 광차가 질주 (레인 사이 빈칸으로 피함) · 여러 번
  minecart: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; d.w = d.w || 0;
    if (d.w < P.waves && d.t >= (d.w === 0 ? 0 : P.gap / spd)) { d.t = 0; const R = veinRoom(world), lh = 24, rows = Math.max(3, Math.floor((R.y1 - R.y0) / lh)), free = new Set(); while (free.size < Math.max(2, rows - P.lanes)) free.add(Math.floor(Math.random() * rows));
      const dir = d.w % 2 ? -1 : 1, tele = P.tele / spd, dmg = Math.round(e.damage * 1.2); d.w++;
      for (let r = 0; r < rows; r++) { if (free.has(r)) continue; const y = R.y0 + r * lh + lh / 2, run = (R.x1 - R.x0 + 40) / P.speed;
        veinFx(world, e, { dur: tele + run, y, hitSet: new Set(), tick: (dt2, w, z) => { if (z.t < tele) return; z.cx = dir > 0 ? R.x0 - 20 + (z.t - tele) * P.speed : R.x1 + 20 - (z.t - tele) * P.speed;
            w.eachTarget((q) => { if (q.state !== 'DEAD' && !z.hitSet.has(q) && Math.abs(q.y - y) < lh / 2 - 2 && Math.abs(q.x - z.cx) < 14) { z.hitSet.add(q); w.damagePlayer(dmg); } });
            if (Math.random() < 0.4) w.effects.part(z.cx - dir * 10, y + 6, -dir * 40, -10, { color: '#ffd84a', life: 0.3, size: 1, size2: 0, add: true }); },
          draw: (c, z) => { if (z.t < tele) { c.save(); c.globalAlpha = 0.12 + 0.18 * (z.t / tele) + 0.08 * Math.sin(z.t * 20); c.fillStyle = '#ff6a5a'; c.fillRect(R.x0, y - lh / 2 + 2, R.x1 - R.x0, lh - 4); c.globalAlpha = 0.7; c.fillStyle = '#ffb0a0'; for (let x = R.x0 + 10; x < R.x1; x += 30) { const ax = dir > 0 ? x : R.x1 - (x - R.x0); c.beginPath(); c.moveTo(ax + dir * 5, y); c.lineTo(ax - dir * 2, y - 4); c.lineTo(ax - dir * 2, y + 4); c.fill(); } c.restore(); return; }
            const x = Math.round(z.cx); c.fillStyle = '#141018'; c.fillRect(x - 13, y - 9, 26, 15); c.fillStyle = '#6a5a4a'; c.fillRect(x - 12, y - 8, 24, 12); c.fillStyle = '#4a3e32'; c.fillRect(x - 12, y - 2, 24, 2);
            c.fillStyle = '#7ad0ff'; c.fillRect(x - 9, y - 12, 5, 4); c.fillRect(x - 2, y - 14, 6, 6); c.fillStyle = '#bfeaff'; c.fillRect(x + 5, y - 11, 4, 3); c.fillStyle = '#2a2a30'; c.fillRect(x - 10, y + 4, 5, 4); c.fillRect(x + 5, y + 4, 5, 4); } }); }
      world.addShake(0.1, 2); SFX.play('heavy', 0.04); }
    return d.w >= P.waves && d.t >= (P.tele + 0.4) / spd; } },
  // 갱도 붕괴: 천장이 무너짐 — 플레이어가 선 자리에 그림자가 연달아 생기고 바위가 떨어짐 (계속 움직여야 함)
  caveIn: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; d.n = d.n || 0;
    if (d.n < P.drops && d.t >= P.interval / spd) { d.t = 0; d.n++; const p = world.player, x = p.x + (p.vx || 0) * 0.25, y = p.y + (p.vy || 0) * 0.25, delay = P.delay / spd, dmg = Math.round(e.damage * 1.0);
      veinFx(world, e, { x, y, dur: delay + 0.25, hit: false, tick: (dt2, w, z) => { if (!z.hit && z.t >= delay) { z.hit = true; w.addShake(0.08, 2); w.effects.burst(z.x, z.y, '#8a94a8', 10); veinHit(w, (q) => Math.hypot(q.x - z.x, (q.y - z.y) * 1.3) < P.radius, dmg);
            if (d.n % 3 === 0) for (let k = 0; k < 6; k++) w.enemyShoot(z.x, z.y, k / 6 * TAU, 110, Math.round(e.damage * 0.55), '#a8b0c0', 3); } },
        draw: (c, z) => { const k = Math.min(1, z.t / delay); if (z.t < delay) { c.save(); c.globalAlpha = 0.25 + 0.35 * k; c.fillStyle = '#000000'; c.beginPath(); c.ellipse(z.x, z.y, P.radius * k, P.radius * k * 0.7, 0, 0, TAU); c.fill(); c.restore();
            const ry = z.y - 90 * (1 - k); c.fillStyle = '#4a5468'; c.fillRect(z.x - 6, ry - 10, 12, 10); c.fillStyle = '#6a7488'; c.fillRect(z.x - 5, ry - 10, 6, 4); }
          else { c.save(); c.globalAlpha = 1 - (z.t - delay) / 0.25; c.fillStyle = '#5a6478'; c.fillRect(z.x - 8, z.y - 6, 16, 8); c.restore(); } } }); }
    return d.n >= P.drops && d.t >= (P.delay + 0.2) / spd; } },
  // 결정 갑옷: 방 곳곳에 공명 수정 → 수정이 남아 있는 동안 거신은 결정 갑옷(받는 피해 크게 감소) · 모두 부수면 갑옷이 깨져 잠시 약해짐
  crystalArmor: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; if (e.veinArmor) return true; const R = veinRoom(world), spots = [{ x: e.x, y: e.y }], room = e.room;
      e.veinNodes = []; for (let i = 0; i < P.nodes; i++) { const s = veinSpot(world, R, null, 90, spots); spots.push(s); const n = world.spawnEnemy('enemy_resonancecrystal_001', s.x, s.y, room); n.veinK = 1; n.maxHp = n.hp = Math.round(e.maxHp * P.nodeHp); n.veinNode = true; e.veinNodes.push(n); }
      e.veinArmor = true; e.veinArmorT = world.time + P.limit; world.effects.rays(e.x, e.y, '#bfeaff', 14, 60, 0.6); SFX.play('solomon', 0.1);
      veinFx(world, e, { dur: P.limit + 0.5, tick: (dt2, w, z) => { if (!e.veinArmor) { z.alive = false; return; } const left = e.veinNodes.filter((n) => n.alive);
          if (!left.length || w.time > e.veinArmorT) { e.veinArmor = false; if (!left.length) { e.veinBreakT = w.time + P.breakT; w.showBanner('결정 갑옷 파괴!', `${P.breakT}초 동안 거신이 받는 피해 증가`, '#bfeaff'); w.effects.burst(e.x, e.y - 8, '#bfeaff', 30); w.addShake(0.3, 3); SFX.play('clear'); } z.alive = false; } },
        draw: (c) => { const left = (e.veinNodes || []).filter((n) => n.alive); c.save(); c.globalAlpha = 0.45 + 0.2 * Math.sin(performance.now() / 120); c.strokeStyle = '#bfeaff'; c.lineWidth = 1; c.setLineDash([3, 3]); for (const n of left) { c.beginPath(); c.moveTo(n.x, n.y - 6); c.lineTo(e.x, e.y - 10); c.stroke(); }
          c.setLineDash([]); c.globalAlpha = 0.35; c.strokeStyle = '#e0f6ff'; c.lineWidth = 2; c.beginPath(); c.ellipse(e.x, e.y - 6, 22, 20, 0, 0, TAU); c.stroke(); c.restore(); } }); }
    return d.t >= 0.8 / spd; } },
  // 궁극기 — 광맥 해방: 사방의 벽이 번갈아 빛나고 결정 파편이 벽 전체에서 밀려옴 (한 칸씩 비어 있는 틈으로 통과)
  motherlode: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; d.w = d.w || 0;
    if (!d.R) { d.R = veinRoom(world); world.screenFlash = 0.2; world.flashColor = '122,208,255'; }
    if (d.w < P.waves && d.t >= P.interval / spd) { d.t = 0; const R = d.R, side = d.w % 4, step = 13, horiz = side === 0 || side === 2, len = horiz ? R.y1 - R.y0 : R.x1 - R.x0, n = Math.floor(len / step), gap = 1 + Math.floor(Math.random() * (n - P.gap - 1)), dmg = Math.round(e.damage * 0.75), tele = 0.45 / spd; d.w++;
      veinFx(world, e, { dur: tele, end: (w) => { for (let i = 0; i < n; i++) { if (i >= gap && i < gap + P.gap) continue; const o = i * step + step / 2;
            if (side === 0) w.enemyShoot(R.x0 + 4, R.y0 + o, 0, P.speed, dmg, '#7ad0ff', 4); else if (side === 1) w.enemyShoot(R.x0 + o, R.y0 + 4, Math.PI / 2, P.speed, dmg, '#7ad0ff', 4);
            else if (side === 2) w.enemyShoot(R.x1 - 4, R.y0 + o, Math.PI, P.speed, dmg, '#7ad0ff', 4); else w.enemyShoot(R.x0 + o, R.y1 - 4, -Math.PI / 2, P.speed, dmg, '#7ad0ff', 4); } },
        draw: (c, z) => { c.save(); c.globalAlpha = 0.3 + 0.5 * (z.t / tele); c.fillStyle = '#bfeaff'; if (side === 0) c.fillRect(R.x0, R.y0, 4, R.y1 - R.y0); else if (side === 1) c.fillRect(R.x0, R.y0, R.x1 - R.x0, 4); else if (side === 2) c.fillRect(R.x1 - 4, R.y0, 4, R.y1 - R.y0); else c.fillRect(R.x0, R.y1 - 4, R.x1 - R.x0, 4);
          c.globalAlpha = 0.25; c.fillStyle = '#0a2030'; const o0 = gap * step, o1 = (gap + P.gap) * step; if (horiz) c.fillRect(side === 0 ? R.x0 : R.x1 - 4, R.y0 + o0, 4, o1 - o0); else c.fillRect(R.x0 + o0, side === 1 ? R.y0 : R.y1 - 4, o1 - o0, 4); c.restore(); } }); }
    if (d.w >= P.waves && d.t >= 0.9 / spd) { for (let k = 0; k < 24; k++) world.enemyShoot(e.x, e.y, k / 24 * TAU, 120, Math.round(e.damage * 0.7), '#bfeaff', 3); world.effects.ring(e.x, e.y, 50, '#bfeaff'); return true; }
    return false; } }
});
// [사용자 결정] 체력이 다 닳으면 마지막으로 한 번 자폭 — 방에 무작위로 솟는 결정 기둥 뒤에 숨어야 피해를 입지 않음 (수치 [제안])
const VEIN_BOMB = { pillars: 4, pr: 12, rise: 0.6, fuse: 4.5, after: 0.8, dmgPct: 0.75, shadow: 150 };
function veinCovered(e, q, pillars) { // 거신 → 플레이어 직선을 기둥이 가리면 안전
  const dx = q.x - e.x, dy = q.y - e.y, L2 = dx * dx + dy * dy || 1;
  return pillars.some((c) => { const u = ((c.x - e.x) * dx + (c.y - e.y) * dy) / L2; if (u <= 0 || u >= 1) return false; return Math.hypot(c.x - (e.x + dx * u), c.y - (e.y + dy * u)) < VEIN_BOMB.pr; });
}
function veinSelfDestruct(world, e) {
  if (e.veinBomb || !world.zones) return; const B = VEIN_BOMB; e.veinBomb = true; e.veinArmor = false; e.laser = null; e.stunT = 99;
  for (const z of world.zones) if (z instanceof VeinFx && z.e === e) z.alive = false; // 하던 패턴은 모두 멈춤
  for (const b of world.enemyBullets) b.alive = false;
  const R = veinRoom(world), p = world.player, pillars = [];
  const ok = (x, y) => x > R.x0 + 14 && x < R.x1 - 14 && y > R.y0 + 14 && y < R.y1 - 14 && !overlapsSolid(x, y, B.pr, world.map) && Math.hypot(x - e.x, y - e.y) > 55 && Math.hypot(x - p.x, y - p.y) > 26 && pillars.every((c) => Math.hypot(c.x - x, c.y - y) > 64);
  for (let k = 0; k < 400 && pillars.length < B.pillars; k++) { let x, y; // 첫 기둥은 플레이어 가까이 (닿을 수 있게), 나머지는 방 어디든
    if (!pillars.length && k < 150) { const a = Math.random() * TAU, r = 40 + Math.random() * 60; x = p.x + Math.cos(a) * r; y = p.y + Math.sin(a) * r; } else { x = R.x0 + Math.random() * (R.x1 - R.x0); y = R.y0 + Math.random() * (R.y1 - R.y0); }
    if (ok(x, y)) pillars.push({ x, y }); }
  e.veinPillars = pillars;
  world.showBanner('광맥의 거신이 폭주한다!', '결정 기둥 뒤에 숨어라 — 거신과 나 사이를 기둥으로 가려야 산다', '#ff8a6a'); world.addShake(0.4, 4); SFX.play('boss');
  veinFx(world, e, { dur: B.fuse + B.after, boomed: false,
    tick: (dt, w, z) => { e.stunT = 99; e.hurtFlash = Math.sin(z.t * (6 + z.t * 4)) > 0.6 ? 0.08 : 0;
      for (const b of w.enemyBullets) if (b.alive && pillars.some((c) => Math.hypot(b.x - c.x, b.y - c.y) < B.pr + 2)) b.alive = false; // 기둥은 탄도 막음
      if (z.t > B.rise * 0.5) w.eachTarget((q) => { for (const c of pillars) { const d = Math.hypot(q.x - c.x, q.y - c.y), m = B.pr + (q.half || 5); if (d < m && d > 0.01) { const nx = c.x + (q.x - c.x) / d * m, ny = c.y + (q.y - c.y) / d * m; if (!overlapsSolid(nx, ny, q.half || 5, w.map)) { q.x = nx; q.y = ny; } } } }); // 기둥은 지나갈 수 없음
      if (Math.random() < 0.5) w.effects.part(e.x + (Math.random() - 0.5) * 30, e.y - 10 + (Math.random() - 0.5) * 30, 0, -30, { color: Math.random() < 0.5 ? '#ff8a6a' : '#bfeaff', life: 0.5, size: 2, size2: 0, add: true });
      if (!z.boomed && z.t >= B.fuse) { z.boomed = true; w.screenFlash = 0.5; w.flashColor = '255,240,220'; w.addShake(0.8, 8); SFX.play('heavy'); SFX.play('boss');
        w.effects.ring(e.x, e.y, 60, '#ffffff'); w.effects.ring(e.x, e.y, 140, '#ffb08a'); w.effects.rays(e.x, e.y, '#ffd8b0', 24, 260, 1.0); w.effects.burst(e.x, e.y, '#bfeaff', 50);
        w.eachTarget((q) => { if (veinCovered(e, q, pillars)) { w.effects.text(q.x, q.y - 24, '숨었다!', '#9aff9a', true); w.veinDodged = true; return; } w.damagePlayer(Math.round(q.maxHp * B.dmgPct)); });
        for (const c of pillars) { w.effects.burst(c.x, c.y - 10, '#bfeaff', 14); } }
      if (z.t >= B.fuse + B.after - 0.02 && e.alive) { e.veinBlown = true; e.stunT = 0; if (e.takeHit(e.hp + 1) && !e.alive) w.onEnemyKilled(e); } },
    draw: (c, z) => { const k = Math.min(1, z.t / B.rise), boomed = z.t >= B.fuse;
      if (!boomed) { // 안전 지대(기둥 그림자)
        c.save(); c.beginPath(); c.rect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0); c.clip(); c.globalAlpha = 0.22 * k; c.fillStyle = '#5aff9a';
        for (const P of pillars) { const d = Math.hypot(P.x - e.x, P.y - e.y), a = Math.atan2(P.y - e.y, P.x - e.x), h = Math.asin(Math.min(0.99, B.pr / d)), L = d + B.shadow, t1 = a - h * 0.85, t2 = a + h * 0.85;
          c.beginPath(); c.moveTo(P.x + Math.cos(a - Math.PI / 2) * B.pr * 0.85, P.y + Math.sin(a - Math.PI / 2) * B.pr * 0.85); c.lineTo(e.x + Math.cos(t1) * L, e.y + Math.sin(t1) * L); c.lineTo(e.x + Math.cos(t2) * L, e.y + Math.sin(t2) * L); c.lineTo(P.x + Math.cos(a + Math.PI / 2) * B.pr * 0.85, P.y + Math.sin(a + Math.PI / 2) * B.pr * 0.85); c.fill(); }
        c.restore();
        const left = B.fuse - z.t, pulse = 0.5 + 0.5 * Math.sin(z.t * (8 + z.t * 3)); c.save(); c.globalAlpha = 0.25 + 0.35 * pulse; c.strokeStyle = '#ff8a6a'; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y - 6, 26 + (1 - left / B.fuse) * 30, 0, TAU); c.stroke(); c.restore(); }
      for (const P of pillars) { if (boomed) { const f = 1 - (z.t - B.fuse) / B.after; if (f <= 0) continue; c.save(); c.globalAlpha = f; veinCrystal(c, P.x, P.y + 4, 30, f); c.restore(); continue; }
        c.save(); c.globalAlpha = 0.5; c.fillStyle = '#000'; c.beginPath(); c.ellipse(P.x, P.y + 4, B.pr, B.pr * 0.5, 0, 0, TAU); c.fill(); c.restore(); veinCrystal(c, P.x, P.y + 4, 30 * k); } },
  });
  const zz = world.zones[world.zones.length - 1]; zz.renderTop = (c) => { if (zz.t >= B.fuse) return; const left = Math.ceil(B.fuse - zz.t); c.save(); c.font = "bold 12px 'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif"; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(String(left), e.x + 1, e.y - 33); c.fillStyle = left <= 1 ? '#ff5a4a' : '#ffd8b0'; c.fillText(String(left), e.x, e.y - 34); c.restore(); };
}
