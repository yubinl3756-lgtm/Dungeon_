'use strict';
// ════════════════════════════════════════════
// [사용자 요청] 특수 시련 「깃발을 든 자」 — 보구 잔 다르크의 깃발(treasure_jeanne_banner)을 얻는 새 경로
//  보스를 잡는 시련이 아니라, 깃발을 들고 세 개의 전선을 차례로 지나는 시련:
//   ① 제1전선 · 진격 — 정면 진형 + 측면 기습 + 화살비. 적을 다 잡지 않아도 맨 위 거점에 닿아 깃발을 꽂으면 통과
//   ② 제2전선 · 사수 — 광장 한가운데 거점에 깃발을 세우고 40초 버팀. 적은 사방에서 끝없이 몰려옴(다 잡아서는 못 끝냄)
//      거점 둘레 안에 있어야 시간이 흐르고, 둘레 안의 적·자리를 비움이 '신념'을 깎음 → 신념 0이면 실패
//   ③ 마지막 전선 · 돌파 — 지그재그 방책 사이로 길을 골라 진격. 화살비는 길 하나만 비워 두고 쏟아짐 → 맨 위에 꽂으면 완료
//  맵: 시작 방(아래) → 제1전선 → 제2전선 → 마지막 전선(위). 전선에 들어서면 그 전선의 문이 닫히고, 깃발을 꽂아야 열림
//  멀티: 지금의 특수 시련은 모두 혼자 하는 구조라, 이 시련도 솔로 전용 (멀티 방에 있으면 입장 막음)
//  수치는 [제안] · 대사는 [임시]
// ════════════════════════════════════════════
const BANNER_TRIAL_ID = 'banner', BANNER_TREASURE = 'treasure_jeanne_banner';
const BANNER_CFG = {
  holdNeed: 40, holdR: 64, resolveMax: 100,
  drainPerFoe: 2, drainFoeCap: 10, drainAway: 12, regen: 4, // 신념: 둘레 안 적 1마리당 초당 -2(최대 -10) · 자리를 비우면 초당 -12 · 둘레가 비면 초당 +4
  flagAtk: 0.25, flagGuard: 0.2,                               // 세운 깃발 둘레 안: 공격력 +25%·받는 피해 -20% (잔 다르크의 깃발 효과와 같은 방식)
  linger: 5,                                                   // 이만큼(초) 앞으로 나아가지 못하면 뒤에서 추격대
  cap: [0, 10, 14, 14]                                         // 전선별 동시에 살아 있는 적 최대 수
};
const BANNER_INTRO_LINES = [ // [임시]
  '포성이 멎지 않는 강가의 요새. 성벽 너머로 적의 군기가 끝없이 늘어서 있다.',
  '흰 깃발 하나가 당신의 손에 쥐어진다. 백합과 십자가 수놓인, 한 소녀가 끝까지 놓지 않았던 깃발.',
  '「칼을 휘두르는 것보다, 이 깃발을 앞으로 옮기는 것이 먼저다.」',
  '「적을 모두 쓰러뜨릴 필요는 없다. 멈추지 말고 — 나아가라.」'
];
const BANNER_WIN_LINES = [ // [임시]
  '마지막 전선의 꼭대기. 깃발이 땅에 박히는 순간, 함성이 성벽을 넘어 울려 퍼진다.',
  '그토록 두텁던 적의 진형이 흰 깃발 앞에서 무너져 흩어진다.',
  '「…끝까지 놓지 않았구나. 그 깃발은 칼보다 무겁고, 칼보다 멀리 닿는다.」',
  '바람에 펄럭이는 흰 깃발 — 잔 다르크의 깃발이 당신을 주인으로 받아들인다.'
];
const BANNER_AGAIN_LINES = [ // [임시] 이미 깃발을 가진 뒤 다시 완주했을 때 — 짧게
  '다시 꼭대기에 깃발이 선다. 흩어지는 적의 군세 너머로 함성이 번진다.'
];
const BANNER_STAGE_INFO = [null,
  { name: '제1전선 — 진격', goal: '맨 위 거점까지 나아가 깃발을 꽂아라 (적을 모두 쓰러뜨릴 필요는 없다)', color: '#ffe08a' },
  { name: '제2전선 — 사수', goal: '광장 한가운데 거점에 깃발을 세우고 지켜라', color: '#fff4c0' },
  { name: '마지막 전선 — 돌파', goal: '방책 사이로 길을 골라 꼭대기까지 — 화살비는 한 줄만 비워 둔다', color: '#ffd84a' }];

// ── 맵: 시작 방(아래) → 제1전선(진격) → 제2전선(사수 광장) → 마지막 전선(돌파, 맨 위)
function buildFrontline(opts) {
  const map = new DungeonMap(GRID_W * CELL_W, GRID_H * CELL_H, opts.palette), cx = (GRID_W * CELL_W) >> 1;
  const mk = (type, gy, w, h, y0) => ({ type, gx: 2, gy, x0: cx - (w >> 1), y0, w, h, cx, cy: y0 + (h >> 1), doors: [], state: type === 'start' ? 'cleared' : 'front', visited: type === 'start', wavesLeft: 0 });
  const f3 = mk('front', 0, 25, 36, 3), f2 = mk('front', 1, 31, 21, 3 + 36 + 4), f1 = mk('front', 2, 23, 34, 43 + 21 + 4), start = mk('start', 3, 11, 7, 68 + 34 + 4);
  f1.front = 1; f2.front = 2; f3.front = 3;
  for (const r of [f3, f2, f1, start]) map.carveRoom(r.x0, r.y0, r.w, r.h);
  const link = (A, B) => { const ys = A.y0 + A.h, ye = B.y0 - 1; // 위 방 아래 문 ↔ 아래 방 위 문 (3칸 폭 통로)
    for (let y = ys; y <= ye; y++) { for (let d = -1; d <= 1; d++) map.set(cx + d, y, T_FLOOR); for (const d of [-2, 2]) if (map.get(cx + d, y) === T_VOID) map.set(cx + d, y, T_WALL); }
    for (let d = -1; d <= 1; d++) { A.doors.push({ x: cx + d, y: ys }); B.doors.push({ x: cx + d, y: ye }); } };
  link(f3, f2); link(f2, f1); link(f1, start);
  const block = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) map.set(x + i, y + j, T_COVER); };
  // 제1전선: 흩어진 2×2 엄폐물 (가운데 길은 늘 3칸 이상 비움)
  for (const [dx, dy] of [[-8, 26], [6, 26], [-3, 19], [-9, 12], [7, 12], [2, 6]]) block(cx + dx, f1.y0 + dy, 2, 2);
  // 제2전선: 거점(가운데)을 둘러싼 네 기둥
  for (const [dx, dy] of [[-9, -6], [8, -6], [-9, 5], [8, 5]]) block(cx + dx, f2.cy + dy, 2, 2);
  // 마지막 전선: 지그재그 방책 (줄마다 빈틈 위치가 달라 길을 골라야 함 · 빈틈은 4칸)
  const row = (y, gaps) => { for (let x = f3.x0; x < f3.x0 + f3.w; x++) if (!gaps.some(([a, b]) => x >= cx + a && x <= cx + b)) map.set(x, y, T_COVER); };
  row(f3.y0 + 28, [[-10, -7], [7, 10]]); row(f3.y0 + 21, [[-2, 1]]); row(f3.y0 + 14, [[-10, -7], [7, 10]]); row(f3.y0 + 7, [[-6, -3], [3, 6]]);
  map.rooms.push(f3, f2, f1, start); map.edges.push([f3, f2], [f2, f1], [f1, start]);
  map.startRoom = start; map.roomOf = (type) => map.rooms.find((r) => r.type === type) || null;
  map.fronts = [null, f1, f2, f3];
  return map;
}

// ── 깃발을 꽂는 자리 (상호작용은 단계마다 한 번만 — used 로 막음)
class BannerPost {
  constructor(x, y, kind, stage) { this.x = x; this.y = y; this.kind = kind; this.stage = stage; this.radius = 26; this.used = false; this.flag = kind === 'lift'; this.t = 0; }
  label(game) { const F = game.flagTrial; if (this.used || !F || F.over || F.stage !== this.stage || F.busy) return null;
    if (this.kind === 'hold' && F.holdOn) return null;
    return this.kind === 'lift' ? (F.holdDone ? '[E] 깃발을 다시 들고 나아간다' : null) : this.kind === 'hold' ? '[E] 거점에 깃발을 세운다' : '[E] 깃발을 꽂는다'; }
  get labelColor() { return '#ffe08a'; }
  interact(game) { const F = game.flagTrial; if (!this.label(game)) return; this.used = true; bannerPlant(game, this); }
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0, F = game && game.flagTrial;
    if (!this.flag) { if (!F || this.used) return; // 아직 꽂지 않은 거점: 빛나는 표식 (다 쓴 자리는 그리지 않음)
      const on = F && F.stage === this.stage; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.55); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) { const u = (t * 0.7 + i / 2) % 1; ctx.globalAlpha = (on ? 0.7 : 0.25) * (1 - u); ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 10 + u * 22, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = on ? 0.25 : 0.1; ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill(); ctx.restore();
      if (on && Math.random() < 0.12 && game) game.effects.part(x + randInt(-10, 10), y, 0, -40, { color: '#fff4c0', life: 0.7, size: 1.5, size2: 0, drag: 1, add: true });
      return; }
    if (this.kind === 'hold' && F && F.holdOn) { const R = BANNER_CFG.holdR, warn = F.contested || !F.inside; // 사수 둘레: 이 안에 있어야 시간이 흐름
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.7); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.1; ctx.fillStyle = warn ? '#ff7a5a' : '#ffe08a'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.75; ctx.strokeStyle = warn ? '#ff9a6a' : '#ffe08a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(0, 0, R * 0.86, -t, -t + TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
    bannerDrawFlag(ctx, x, y, t, 1); }
}
function bannerDrawFlag(ctx, x, y, t, k) { const w = Math.sin(t * 6); // 잔 다르크의 깃발 그림 (JeanneBanner와 같은 모양: 깃대 + 흰 깃발 + 금빛 십자)
  ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 2, 7, 2.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x, y - 34, 2, 36); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 1, y - 36, 4, 2);
  ctx.fillStyle = '#f4f0e0'; ctx.beginPath(); ctx.moveTo(x + 2, y - 33); ctx.lineTo(x + 20, y - 31 + w * 2); ctx.lineTo(x + 18, y - 24 + w * 2); ctx.lineTo(x + 20, y - 17 + w); ctx.lineTo(x + 2, y - 19); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 8, y - 29 + Math.round(w), 2, 6); ctx.fillRect(x + 6, y - 27 + Math.round(w), 6, 2); ctx.restore(); }

// 플레이어가 지금 들고 있는 깃발 (걸을 때 등 뒤에서 펄럭임) — 들고 있는 동안만
function bannerDrawCarried(ctx, game) { const F = game.flagTrial, p = game.player; if (!F || F.over || !F.carry || !p || p.state === 'DEAD') return;
  const x = Math.round(p.x) - 7, y = Math.round(p.y) + 2; ctx.save(); ctx.globalAlpha = 0.95; ctx.translate(x, y); ctx.scale(0.75, 0.75); bannerDrawFlag(ctx, 0, 0, game.time, 1); ctx.restore(); }

// ── 깃발 꽂기: 일반 상호작용과 구별되는 연출 (빛기둥·빛살·충격파로 주변 적을 밀쳐 냄)
function bannerPlantFx(game, x, y, big) {
  const fx = game.effects; for (let i = 0; i < (big ? 10 : 6); i++) { const a = i / (big ? 10 : 6) * TAU; fx.skyBeam(x + Math.cos(a) * (big ? 46 : 30), y + Math.sin(a) * (big ? 28 : 18), '#ffe08a', 0.04 * i, 4); }
  fx.skyBeam(x, y, '#ffffff', 0, 9, true); fx.rays(x, y - 10, '#ffe08a', big ? 24 : 16, big ? 130 : 90, 1); fx.ring(x, y, 40, '#ffffff'); fx.ring(x, y, 70, '#ffe08a'); fx.burst(x, y, '#fff4c0', big ? 30 : 18);
  game.screenFlash = big ? 0.4 : 0.22; game.flashColor = '255,224,138'; game.addShake(big ? 0.45 : 0.25, big ? 6 : 4); game.hitStop(big ? 0.12 : 0.06); SFX.play('solomon', 0.2); SFX.play('excal', 0.1);
  for (const e of game.enemies) { if (!e.alive || !e.targetable) continue; const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1; if (d > 110) continue; // 성스러운 충격파: 밀쳐 냄 (피해는 작게)
    game.damageEnemy(e, { damage: Math.round(20 * game.scale.hp), mods: game.player.mods, knockback: 40, owner: game.player, treasure: true }, dx / d, dy / d); if (e.alive && !e.def.boss) e.stunT = Math.max(e.stunT || 0, 0.6); }
}
function bannerPlant(game, post) {
  const F = game.flagTrial; if (!F || F.over) return; const x = post.x, y = post.y;
  if (post.kind === 'advance') { // 제1전선 거점: 꽂으면 전선이 무너지고 문이 열림
    post.flag = true; F.carry = false; bannerPlantFx(game, x, y, false); bannerClearFront(game, 1);
    game.map.setDoors(game.map.fronts[1], false); F.stage = 2; F.entered = false; F.carryT = 1.2;
    game.effects.text(x, y - 46, '「나아가라 — 다음 전선으로!」', '#ffe08a', true);
    game.showBanner('제1전선 돌파!', '깃발을 다시 들고 위쪽 전선으로 — 다음은 거점을 지켜야 한다', '#ffe08a'); SFX.play('clear');
    for (const q of game.allPlayers()) if (q.state !== 'DEAD') { q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.3); game.effects.heal(q.x, q.y); }
    return; }
  if (post.kind === 'hold') { // 제2전선 거점: 세우는 순간부터 사수 시작 (타이머는 여기서 딱 한 번 시작)
    if (F.holdOn || F.holdDone) return; post.flag = true; F.carry = false; F.holdOn = true; F.holdT = 0; F.resolve = BANNER_CFG.resolveMax; F.spawnT = 1.5; F.awayWarn = 0; F.holdPost = post;
    bannerPlantFx(game, x, y, false); game.effects.text(x, y - 46, '「이 자리는 내주지 않는다!」', '#fff4c0', true);
    game.showBanner('거점 사수', `${BANNER_CFG.holdNeed}초 동안 깃발 둘레 안에서 버텨라 — 둘레 안의 적과 빈자리가 신념을 깎는다`, '#fff4c0'); SFX.startMusic('sanctum');
    return; }
  if (post.kind === 'lift') { // 사수 성공 후: 깃발을 다시 들고 마지막 전선으로
    if (!F.holdDone) return; F.holdPost && (F.holdPost.flag = false, F.holdPost.used = true); post.flag = false; F.carry = true; game.map.setDoors(game.map.fronts[2], false); F.stage = 3; F.entered = false; bannerSetupFront(game, 3);
    game.effects.rays(x, y - 10, '#ffe08a', 14, 70, 0.6); game.effects.burst(x, y, '#fff4c0', 16); SFX.play('ui');
    game.showBanner('깃발을 다시 들었다', '마지막 전선 — 위쪽 문이 열렸다', '#ffd84a');
    return; }
  if (post.kind === 'final') { // 마지막 거점: 시련 완료
    post.flag = true; F.carry = false; F.over = true; F.won = true; bannerPlantFx(game, x, y, true); bannerClearFront(game, 3); game.hazards.length = 0; game.enemyBullets.length = 0;
    const had = (game.save.treasures || []).includes(BANNER_TREASURE); F.had = had; game.save.lahire = Object.assign({}, game.save.lahire, { met: true, done: true }); /* 라 이르의 부탁 완료 → 길드에서 사라짐 (저장은 endTrial에서) */
    if (had) game.save.bank += TRIALS.banner.againReward || 0; // 이미 가진 보구는 다시 주지 않고 결정석으로
    game.showBanner(had ? '잔 다르크의 깃발 — 이미 가지고 있음' : '깃발을 끝까지 지켜 냈다!', had ? `${CUR.name} +${TRIALS.banner.againReward || 0}` : TRIALS.banner.winSub, '#ffe08a');
    game.playCutscene(had ? BANNER_AGAIN_LINES : BANNER_WIN_LINES, { always: true, force: true, focus: { x, y: y - 10 }, done: () => game.endTrial(true) });
  }
}
// 전선이 무너짐: 남은 적은 흩어짐 (처치 보상·게이지 없음)
function bannerClearFront(game) { for (const e of game.enemies) if (e.alive) { game.effects.burst(e.x, e.y, '#c8b890', 8); e.alive = false; e.hp = 0; e.setState('DEAD'); e.rewardGiven = true; } game.enemyBullets.length = 0; }

// ── 적 배치
function bannerFoe(game, id, tx, ty, room, o = {}) {
  const map = game.map; if (!room || tx <= room.x0 || ty <= room.y0 || tx >= room.x0 + room.w - 1 || ty >= room.y0 + room.h - 1) return null; // 방 밖·벽에는 만들지 않음
  let c = map.tileCenter(tx, ty); if (overlapsSolid(c.x, c.y, 9, map)) c = game.freeSpot(room, c.x, c.y, 8); if (!c || map.roomAtPoint(c.x, c.y) !== room) return null;
  const e = game.spawnEnemy(id, c.x, c.y, room); e.flagFoe = true; if (o.wait) e.flagWait = true; if (o.elite) e.makeElite(BALANCE.elite); game.effects.burst(c.x, c.y, '#8a6a5a', 6); return e; }
function bannerAlive(game) { return game.enemies.filter((e) => e.alive && e.flagFoe).length; }
// 진형: 한 줄로 늘어선 병사 — 빈틈(gap)을 남겨 길을 열어 둠
function bannerLine(game, room, ty, ids, gapAt, n, o) { const x0 = room.x0 + 2, x1 = room.x0 + room.w - 3, step = (x1 - x0) / Math.max(1, n - 1);
  for (let i = 0; i < n; i++) { const tx = Math.round(x0 + i * step); if (gapAt !== null && Math.abs(tx - gapAt) <= 2) continue; bannerFoe(game, pick(ids), tx, ty, room, o); } }
function bannerSetupFront(game, s) { const R = game.map.fronts[s], cx = R.cx, W = { wait: true }; // 전선에 들어서기 전에 미리 진형을 세워 둠 (들어서면 움직이기 시작)
  if (s === 1) { // 진격: 세 겹의 얇은 진형 (빈틈 위치가 줄마다 다름) + 양옆 석궁병
    bannerLine(game, R, R.y0 + 24, ['enemy_camguard_001'], cx - 6, 6, W); bannerLine(game, R, R.y0 + 15, ['enemy_camguard_001', 'enemy_ironknight_001'], cx + 6, 6, W); bannerLine(game, R, R.y0 + 7, ['enemy_ironknight_001'], cx, 6, W);
    for (const tx of [R.x0 + 2, R.x0 + R.w - 3]) { bannerFoe(game, 'enemy_camxbow_001', tx, R.y0 + 18, R, W); bannerFoe(game, 'enemy_camxbow_001', tx, R.y0 + 9, R, W); } }
  if (s === 3) { // 돌파: 방책 빈틈마다 지키는 병사 + 꼭대기 석궁 진형 + 정예
    for (const [dx, dy] of [[-8, 30], [8, 30], [0, 23], [-8, 16], [8, 16], [-4, 9], [4, 9]]) bannerFoe(game, 'enemy_ironknight_001', cx + dx, R.y0 + dy, R, W);
    for (const dx of [-9, -3, 3, 9]) bannerFoe(game, 'enemy_camxbow_001', cx + dx, R.y0 + 4, R, W);
    bannerFoe(game, 'enemy_cammonk_001', cx - 10, R.y0 + 25, R, W); bannerFoe(game, 'enemy_cammonk_001', cx + 10, R.y0 + 18, R, W);
    bannerFoe(game, 'enemy_camguard_001', cx, R.y0 + 32, R, { wait: true, elite: true }); }
}
function bannerRelease(game) { for (const e of game.enemies) if (e.flagWait) e.flagWait = false; }
// 측면 기습: 플레이어 높이 근처의 양쪽 벽에서 (플레이어와 너무 가까우면 건너뜀)
function bannerFlank(game, R, n, ids) { const p = game.player, pty = Math.floor(p.y / TILE); let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) { const left = (i + k) % 2 === 0, tx = left ? R.x0 + 1 : R.x0 + R.w - 2, ty = clamp(pty - randInt(1, 5), R.y0 + 2, R.y0 + R.h - 3), c = game.map.tileCenter(tx, ty);
    if (Math.hypot(c.x - p.x, c.y - p.y) < 70) continue; if (bannerFoe(game, pick(ids), tx, ty, R)) k++; } return k; }
// 화살비: 땅에 표식 → 잠시 뒤 떨어짐 (기존 Hazard 재사용)
function bannerVolley(game, x, y, r) { const def = game.data.enemies.get('enemy_camxbow_001'), dmg = Math.round(def.damage * game.scale.dmg * 1.1);
  if (overlapsSolid(x, y, 4, game.map)) return; game.hazards.push(new Hazard(x, y, { r, delay: 1.0, damage: dmg, bullets: 0, color: '#ffb060' })); }
function bannerVolleyAhead(game, R) { const p = game.player; // 플레이어 앞쪽(위)에 2~3개
  for (let i = 0; i < 3; i++) bannerVolley(game, clamp(p.x + randInt(-60, 60), (R.x0 + 2) * TILE, (R.x0 + R.w - 2) * TILE), clamp(p.y - randInt(20, 90), (R.y0 + 2) * TILE, (R.y0 + R.h - 2) * TILE), 20); }
function bannerVolleyLine(game, R) { const p = game.player, y = clamp(p.y - randInt(30, 70), (R.y0 + 2) * TILE, (R.y0 + R.h - 2) * TILE), x0 = (R.x0 + 2) * TILE, x1 = (R.x0 + R.w - 2) * TILE, n = 7, gap = randInt(0, n - 1);
  for (let i = 0; i < n; i++) if (Math.abs(i - gap) > 0) bannerVolley(game, x0 + (x1 - x0) * i / (n - 1), y + randInt(-6, 6), 22); } // 한 줄 중 한 칸만 비움

// ── 매 프레임
function bannerTick(game, dt) {
  const F = game.flagTrial, p = game.player; if (!F || F.over || !p || !game.map || !game.map.fronts) return; const step = dt || STEP, C = BANNER_CFG;
  if (game.overlay || game.cutscene) return;
  const R = game.map.fronts[F.stage]; if (!R) return;
  if (!F.entered) { // 전선에 몸 전체가 들어서면 시작 — 들어온 문은 닫힘
    if (p.state === 'DEAD' || game.map.roomAtPoint(p.x, p.y) !== R || !game.map.isFullyInside(p, R)) return;
    F.entered = true; R.visited = true; game.map.pushOffDoors(p, R); game.map.setDoors(R, true); game.enemyBullets.length = 0; F.bestY = p.y; F.lingerT = 0; F.flankT = F.stage === 1 ? 2 : 3; F.volleyT = F.stage === 1 ? 1.2 : 2.5; F.volleyN = 0; F.spawnT = 0;
    const I = BANNER_STAGE_INFO[F.stage]; game.showBanner(I.name, I.goal, I.color); SFX.play('door');
    if (F.stage === 1) { F.carry = true; SFX.startMusic(null); game.playCutscene(BANNER_INTRO_LINES, { id: 'banner_trial_intro', focus: null }); }
    bannerRelease(game); return; }
  if (p.state === 'DEAD') return;
  if (F.stage === 1 || F.stage === 3) { // 진격·돌파: 멈추면 포위됨
    if (p.y < F.bestY - TILE) { F.bestY = p.y; F.lingerT = 0; } else F.lingerT += step;
    if (F.lingerT >= C.linger && bannerAlive(game) < C.cap[F.stage]) { F.lingerT = 0; let k = 0; const pty = Math.floor(p.y / TILE) + 4;
      for (const dx of [-3, 3]) if (bannerFoe(game, F.stage === 3 ? 'enemy_ironknight_001' : 'enemy_camguard_001', R.cx + dx, Math.min(pty, R.y0 + R.h - 2), R)) k++;
      if (k) { game.effects.text(p.x, p.y - 30, '멈추면 포위된다 — 전진하라!', '#ff9a6a', true); } }
    F.flankT -= step; if (F.flankT <= 0) { F.flankT = F.stage === 3 ? 3.2 : 3.6; if (bannerAlive(game) < C.cap[F.stage]) bannerFlank(game, R, 2, F.stage === 3 ? ['enemy_camguard_001', 'enemy_camxbow_001', 'enemy_ironknight_001'] : ['enemy_camguard_001', 'enemy_camxbow_001']); }
    F.volleyT -= step; if (F.volleyT <= 0) { F.volleyT = F.stage === 3 ? 3.4 : 3.8; F.volleyN = (F.volleyN || 0) + 1; if (F.stage === 3 || F.volleyN % 2 === 0) bannerVolleyLine(game, R); else bannerVolleyAhead(game, R); } // 제1전선: 앞쪽 화살비와 한 줄 화살비를 번갈아
    return; }
  if (F.stage === 2) {
    if (!F.holdOn || F.holdDone) return;
    const post = F.holdPost, inside = game.allPlayers().some((q) => q.state !== 'DEAD' && Math.hypot(q.x - post.x, (q.y - post.y) / 0.7) < C.holdR);
    let foes = 0; for (const e of game.enemies) if (e.alive && Math.hypot(e.x - post.x, (e.y - post.y) / 0.7) < C.holdR + e.radius) foes++;
    for (const q of game.allPlayers()) if (q.state !== 'DEAD' && Math.hypot(q.x - post.x, (q.y - post.y) / 0.7) < C.holdR) { q.flagT = 0.2; q.flagAtk = Math.max(q.flagAtk || 0, C.flagAtk); q.flagGuard = Math.max(q.flagGuard || 0, C.flagGuard); }
    let d = 0; if (foes) d -= Math.min(C.drainFoeCap, foes * C.drainPerFoe); if (!inside) d -= C.drainAway; if (!foes && inside) d += C.regen;
    F.resolve = clamp(F.resolve + d * step, 0, C.resolveMax); F.contested = foes > 0; F.inside = inside;
    if (inside) F.holdT = Math.min(C.holdNeed, F.holdT + step); // 둘레 안에 있어야만 시간이 흐름
    else { F.awayWarn -= step; if (F.awayWarn <= 0) { F.awayWarn = 2; game.effects.text(p.x, p.y - 30, '거점을 비웠다 — 신념이 꺾인다!', '#ff7a5a', true); } }
    if (F.resolve <= 0) { bannerFail(game, '깃발이 쓰러졌다', '신념이 바닥났다 — 거점을 지키지 못했다'); return; }
    if (F.holdT >= C.holdNeed) { F.holdDone = true; F.holdOn = false; bannerClearFront(game); game.hazards.length = 0; // 사수 성공
      const lp = new BannerPost(post.x, post.y, 'lift', 2); lp.flag = true; post.flag = false; post.used = true; game.props.push(lp);
      bannerPlantFx(game, post.x, post.y, false); game.showBanner('거점을 지켜 냈다!', '깃발 앞에서 E — 깃발을 다시 들고 마지막 전선으로', '#fff4c0'); SFX.play('clear');
      for (const q of game.allPlayers()) if (q.state !== 'DEAD') { q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.35); game.effects.heal(q.x, q.y); }
      return; }
    F.spawnT -= step; if (F.spawnT <= 0) { const late = F.holdT > C.holdNeed / 2; F.spawnT = late ? 2.8 : 3.6; // 사방에서 압박 (문 네 곳 중 두 곳)
      const gates = shuffled([[R.x0 + 1, R.cy], [R.x0 + R.w - 2, R.cy], [R.cx, R.y0 + 1], [R.cx, R.y0 + R.h - 2], [R.x0 + 2, R.y0 + 2], [R.x0 + R.w - 3, R.y0 + R.h - 3]]).slice(0, 2);
      for (const [gx, gy] of gates) for (let i = 0; i < (late ? 2 : 1) + (Math.random() < 0.5 ? 1 : 0); i++) { if (bannerAlive(game) >= C.cap[2]) break;
        const pt = game.map.tileCenter(gx, gy); if (Math.hypot(pt.x - p.x, pt.y - p.y) < 60) continue; bannerFoe(game, pick(['enemy_camguard_001', 'enemy_camguard_001', 'enemy_ironknight_001', 'enemy_camxbow_001']), gx + randInt(-1, 1), gy + randInt(-1, 1), R); } }
  }
}
function bannerFail(game, title, sub) { const F = game.flagTrial; if (!F || F.over) return; F.over = true; F.won = false; F.carry = false; bannerClearFront(game); game.hazards.length = 0;
  game.showBanner(title, sub, '#ff7a5a'); SFX.play('heavy', 0.1); game.endTrial(false); }

// ── 시련 정의 (기존 특수 시련 틀 그대로: TRIALS · startQuestTrial · endTrial)
TRIALS.banner = {
  id: BANNER_TRIAL_ID, title: '깃발을 든 자', color: '#ffe08a', intro: '깃발을 들고 세 개의 전선을 돌파하라', reward: 0, againReward: 300, treasure: BANNER_TREASURE, noWarp: true, solo: true,
  confirm: ['[전설의 재현] 잔 다르크의 깃발을 들고 세 개의 전선을 차례로 돌파합니다 — 진격 · 사수 · 돌파', '적을 모두 쓰러뜨릴 필요는 없습니다. 멈추지 말고 거점까지 나아가 깃발을 꽂으세요 (솔로 전용)'],
  again: '지거나 그만둬도 잃는 것은 없고, 길드의 라 이르에게 다시 말을 걸면 도전할 수 있습니다',
  winText: '잔 다르크의 깃발을 손에 넣었습니다', winSub: '보구 잔 다르크의 깃발 — 로비의 보구 보관대에서 장착할 수 있습니다', winLines: () => BANNER_WIN_LINES,
  world: 9,
  W: { name: '깃발을 든 자 — 강가의 요새', trial: true, frontline: true, sanctum: false, deep: false, rooms: 0, waves: 0,
    enemies: [['enemy_camguard_001', 3], ['enemy_ironknight_001', 2], ['enemy_camxbow_001', 2]],
    palette: { style: 'cave', accent: '#ffe08a', floor: ['#4a4436', '#4c4638'], corridor: ['#3a3428', '#3c362a'], wall: '#3e3628', wallTop: '#5e523c', wallFace: '#7e6c4e', faceLine: '#6e5e42', deco: 'rgba(255,224,138,0.28)' } },
  kit: { hp: 130, rarity: ['legendary', 'epic'], lv: 5, buffs: 3 },
  setup(game) { const m = game.map; // 시작할 때마다 새로 (지난 도전의 상태가 남지 않게)
    game.flagTrial = { stage: 1, entered: false, carry: true, over: false, won: false, holdOn: false, holdDone: false, holdT: 0, resolve: BANNER_CFG.resolveMax, spawnT: 0, flankT: 0, volleyT: 0, bestY: 0, lingerT: 0 };
    if (!m || !m.fronts) return; const f1 = m.fronts[1], f2 = m.fronts[2], f3 = m.fronts[3];
    const at = (R, ty) => m.tileCenter(R.cx, ty);
    { const c = at(f1, f1.y0 + 2); game.props.push(new BannerPost(c.x, c.y, 'advance', 1)); }
    { const c = at(f2, f2.cy); game.props.push(new BannerPost(c.x, c.y, 'hold', 2)); }
    { const c = at(f3, f3.y0 + 2); game.props.push(new BannerPost(c.x, c.y, 'final', 3)); }
    bannerSetupFront(game, 1);
    game.zones.push({ alive: true, update() { this.alive = game.flagTrial && game.trialId === BANNER_TRIAL_ID; }, render(ctx) { bannerDrawCarried(ctx, game); } }); }, // 들고 있는 깃발 그림
  tick(game, dt) { bannerTick(game, dt); },
  hud(ctx, game) { const F = game.flagTrial; if (!F) return; const I = BANNER_STAGE_INFO[F.stage] || BANNER_STAGE_INFO[3], y = 44, C = BANNER_CFG;
    hudText(ctx, `${I.name}  (${Math.min(3, F.stage)}/3)`, VIEW_W / 2, y, I.color, 'center', 8);
    if (F.stage === 2 && (F.holdOn || F.holdDone)) { const k = F.holdT / C.holdNeed, r = F.resolve / C.resolveMax;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 80, y + 11, 160, 5); ctx.fillStyle = F.inside ? '#ffe08a' : '#8a7a5a'; ctx.fillRect(VIEW_W / 2 - 80, y + 11, Math.round(160 * k), 5);
      hudText(ctx, F.holdDone ? '사수 완료' : `사수 ${Math.ceil(C.holdNeed - F.holdT)}초${F.inside ? '' : ' — 둘레 밖! 시간이 멈춤'}`, VIEW_W / 2, y + 17, F.inside ? '#fff4c0' : '#ff9a6a', 'center', 7);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 60, y + 27, 120, 4); ctx.fillStyle = r > 0.5 ? '#9ad8ff' : r > 0.25 ? '#ffd84a' : '#ff5a4a'; ctx.fillRect(VIEW_W / 2 - 60, y + 27, Math.round(120 * r), 4);
      hudText(ctx, `신념 ${Math.ceil(F.resolve)}${F.contested ? ' — 적이 거점에!' : ''}`, VIEW_W / 2, y + 32, F.contested ? '#ff9a6a' : '#c8e0ff', 'center', 7); return; }
    if (!F.over && F.entered && (F.stage === 1 || F.stage === 3)) { const R = game.map.fronts[F.stage], top = (R.y0 + 2) * TILE, bot = (R.y0 + R.h) * TILE, k = clamp((bot - game.player.y) / (bot - top), 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 80, y + 11, 160, 4); ctx.fillStyle = I.color; ctx.fillRect(VIEW_W / 2 - 80, y + 11, Math.round(160 * k), 4);
      hudText(ctx, `거점까지 ${Math.round(k * 100)}%`, VIEW_W / 2, y + 16, '#e8dcc0', 'center', 7); }
    else if (!F.over && !F.entered) hudText(ctx, F.stage === 1 ? '위쪽 전선으로 들어서면 시작' : F.stage === 2 ? '위쪽 광장으로 — 거점을 지킬 차례' : '위쪽 마지막 전선으로', VIEW_W / 2, y + 11, '#e8dcc0', 'center', 7); }
};
// ── [사용자 결정] 입장: 가웨인(카멜롯 1층)을 쓰러뜨리면 길드에 나타나는 NPC '라 이르' — 시련을 완주하면 사라짐
//  라 이르(에티엔 드 비뇰): 잔 다르크와 함께 싸운 실존 지휘관. 대사는 [임시]
GUILD_NPC_LOOK.lahire = { id: 'npc_lahire', look: { sprite: 'knight', body: '#2a3a6a', accent: '#ffd84a' } }; // 프랑스 군청색 + 금빛 장식
const LAHIRE_MEET_LINES = [ // [임시] 처음 말을 걸었을 때
  '길드 구석, 낡은 군청색 외투의 사내가 흰 깃발을 벽에 기대 세워 두고 있다.',
  '「태양의 기사를 쓰러뜨렸다는 게 너로군. 그 소문을 듣고 여기까지 왔다.」',
  '「나는 라 이르. 한때 한 소녀와 같은 깃발 아래서 싸웠지.」',
  '「그 아이는 칼을 휘두르지 않았다. 깃발을 들고, 누구보다 앞에서 걸었을 뿐이야.」',
  '「이 깃발을 들 자격이 있는지 보고 싶다. 그날의 전선을 — 끝까지 걸어 낼 수 있겠나?」'
];
const LAHIRE_DONE_LINE = '「…그 깃발, 이제 네 것이다. 그 아이도 웃고 있을 거다.」';
function lahireAvailable(sv) { return !!(sv && sv.merlin && (sv.merlin.quest || 0) >= 6 && !(sv.lahire && sv.lahire.done)); } // 가웨인 처치(카멜롯 1층 = 멀린 퀘스트 6) · 완주 전
class LahireNpc {
  constructor(x, y) { this.x = x; this.y = y; this.radius = 28; this.bubble = null; }
  label(game) { return lahireAvailable(game.save) ? '[E] 깃발을 든 사내 — 라 이르' : null; }
  get labelColor() { return '#ffe08a'; }
  interact(game) { const sv = game.save; if (!lahireAvailable(sv)) return; SFX.play('ui');
    if (game.coop) { this.bubble = { text: '「그 전선은 혼자 걸어야 한다. 동료와 헤어진 뒤에 다시 오게.」', t: 3.5 }; return; } // 솔로 전용
    const ask = () => game.askTrial(BANNER_TRIAL_ID);
    if (!(sv.lahire && sv.lahire.met)) { game.playCutscene(LAHIRE_MEET_LINES, { always: true, force: true, focus: { x: this.x, y: this.y - 10 }, done: () => { sv.lahire = Object.assign({}, sv.lahire, { met: true }); writeSave(sv); ask(); } }); return; }
    ask(); }
  render(ctx, game) { if (!lahireAvailable(game.save)) return; const x = Math.round(this.x), y = Math.round(this.y);
    bannerDrawFlag(ctx, x + 12, y + 2, game ? game.time * 0.5 : 0, 1); // 벽에 기대 세운 흰 깃발
    npcDraw(ctx, 'lahire', x, y - 6, 1, game); }
  renderTop(ctx) { if (this.bubble && this.bubble.t > 0) { this.bubble.t -= 1 / 60; drawBubble(ctx, Math.round(this.x), Math.round(this.y) - 30, this.bubble.text); } }
}
