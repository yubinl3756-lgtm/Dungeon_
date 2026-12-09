'use strict';
// ════════════════════════════════════════════
// [사용자 요청] 특수 시련 「깃발을 든 자」 — 보구 잔 다르크의 깃발(treasure_jeanne_banner)을 얻는 새 경로
//  보스를 잡는 시련이 아니라, 깃발을 들고 세 개의 전선을 차례로 지나는 시련:
//   ① 제1전선 · 진격 — 긴 진격로에 진형 여섯 줄(가까이 가야 한 줄씩 움직임) + 방책 두 겹. 방책 앞의 붉은 군기 기수를 쓰러뜨려야 방책이 무너짐 → 맨 위 거점에 꽂으면 통과
//   ② 제2전선 · 사수 — 광장 한가운데 거점에 깃발을 세우고 60초 버팀. 적은 사방에서 끝없이 몰려옴(다 잡아서는 못 끝냄)
//      거점 둘레 안에 있어야 시간이 흐르고, 둘레 안의 적·자리를 비움이 '신념'을 깎음 → 신념 0이면 실패
//      압박은 서서히 늘고, 예고된 돌격대 세 번 · 신념 30 아래에서 한 번 '깃발의 외침' · 마지막 6초는 증원 없음
//   ③ 마지막 전선 · 돌파 — 지그재그 방책 여덟 줄 사이로 길을 골라 진격 + 꼭대기 앞 마지막 방책(기수). 화살비는 길 하나만 비워 두고 쏟아짐 → 맨 위에 꽂으면 완료
//  맵: 시작 방(왼쪽 아래) → 제1전선(왼쪽) → 제2전선(가운데) → 마지막 전선(오른쪽). 전선에 들어서면 그 전선의 문이 닫히고, 깃발을 꽂아야 열림
//  멀티: 지금의 특수 시련은 모두 혼자 하는 구조라, 이 시련도 솔로 전용 (멀티 방에 있으면 입장 막음)
//  수치는 [제안] · 대사는 [임시]
// ════════════════════════════════════════════
const BANNER_TRIAL_ID = 'banner', BANNER_TREASURE = 'treasure_jeanne_banner';
const BANNER_CFG = {
  holdNeed: 60, holdR: 64, resolveMax: 100, lastStand: 30, rallyGain: 25, // 신념이 30 아래로 떨어지면 한 번, 깃발이 외치며 적을 밀쳐 내고 신념 +25
  drainPerFoe: 2.2, drainFoeCap: 8, drainAway: 14, regen: 3, // 신념: 둘레 안 적 1마리당 초당 -2.2(최대 -8) · 자리를 비우면 초당 -14 · 둘레가 비면 초당 +3
  flagAtk: 0.25, flagGuard: 0.2,                               // 세운 깃발 둘레 안: 공격력 +25%·받는 피해 -20% (잔 다르크의 깃발 효과와 같은 방식)
  linger: 6,                                                   // 이만큼(초) 앞으로 나아가지 못하면 뒤에서 추격대 (앞에 방책이 서 있으면 멈춤)
  wake: 9,                                                     // 진형은 플레이어가 이만큼(칸) 가까이 와야 움직이기 시작 — 한꺼번에 몰려오지 않고 한 줄씩 부딪힘
  cap: [0, 13, 14, 18]                                         // 전선별 동시에 '움직이는' 적 최대 수 (자리를 지키는 진형은 세지 않음)
};
const BANNER_INTRO_LINES = [ // [임시] 문지기가 말한 '역사와 전설의 전장' 중 하나 — 1429년 오를레앙
  '깃발이 기억하는 그날 — 오를레앙, 루아르 강가의 요새.',
  '포성이 멎지 않는다. 성벽 너머로 적의 군기가 끝없이 늘어서 있다.',
  '흰 깃발이 당신의 손에 쥐어진다. 한 소녀가 끝까지 놓지 않았던 깃발.',
  '라 이르의 목소리: 「그 아이는 칼보다 이 깃발을 먼저 들었다. 깃발이 앞으로 가면, 병사들이 따라갔지.」',
  '「멈추지 마라. 방책을 지키는 기수를 꺾고 — 나아가라.」'
];
const BANNER_WIN_LINES = [ // [임시] 라 이르와의 작별은 길드에서 (완주 뒤 한 번 말을 걸면)
  '마지막 전선의 꼭대기. 깃발이 땅에 박히는 순간, 함성이 성벽을 넘어 울려 퍼진다.',
  '그토록 두텁던 적의 진형이 흰 깃발 앞에서 무너져 흩어진다.',
  '어디선가 라 이르의 목소리가 들린다. 「…끝까지 놓지 않았구나.」',
  '바람에 길게 펄럭이는 흰 깃발 — 잔 다르크의 깃발이 당신을 주인으로 받아들인다.'
];
const BANNER_AGAIN_LINES = [ // [임시] 이미 깃발을 가진 뒤 다시 완주했을 때 — 짧게
  '다시 꼭대기에 깃발이 선다. 흩어지는 적의 군세 너머로 함성이 번진다.'
];
const BANNER_STAGE_INFO = [null,
  { name: '제1전선 — 진격', goal: '방책을 지키는 적 기수를 쓰러뜨리며 맨 위 거점까지 — 깃발을 꽂아라', color: '#ffe08a' },
  { name: '제2전선 — 사수', goal: '광장 한가운데 거점에 깃발을 세우고 지켜라', color: '#fff4c0' },
  { name: '마지막 전선 — 돌파', goal: '방책 사이로 길을 골라 꼭대기까지 — 마지막 방책은 기수를 쓰러뜨려야 무너진다', color: '#ffd84a' }];

// ── 맵: 세 줄로 꺾이는 전선 — 시작 방(왼쪽 아래) → 제1전선(왼쪽, 긴 진격로 · 방책 두 겹) → 제2전선(가운데 광장) → 마지막 전선(오른쪽, 긴 돌파로)
//  [사용자 요청] 플레이 시간을 늘림: 진격로·돌파로를 두 배 가까이 길게. 세 전선 모두 아래에서 위로 나아감
function buildFrontline(opts) {
  const map = new DungeonMap(GRID_W * CELL_W, GRID_H * CELL_H, opts.palette);
  const mk = (type, gx, gy, cx, w, h, y0) => ({ type, gx, gy, x0: cx - (w >> 1), y0, w, h, cx, cy: y0 + (h >> 1), doors: [], state: type === 'start' ? 'cleared' : 'front', visited: type === 'start', wavesLeft: 0 });
  const start = mk('start', 0, 4, 28, 11, 7, 109), f1 = mk('front', 0, 3, 28, 23, 66, 40), f2 = mk('front', 2, 3, 75, 31, 25, 46), f3 = mk('front', 4, 2, 122, 25, 64, 10);
  f1.front = 1; f2.front = 2; f3.front = 3;
  for (const r of [f3, f2, f1, start]) map.carveRoom(r.x0, r.y0, r.w, r.h);
  const carved = []; // 3칸 폭 통로 (꺾이는 길) — 둘레의 빈 칸은 벽으로
  const path = (pts) => { for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)), sx = Math.sign(bx - ax), sy = Math.sign(by - ay);
      for (let k = 0; k <= n; k++) for (let j = -1; j <= 1; j++) for (let d = -1; d <= 1; d++) { const x = ax + sx * k + d, y = ay + sy * k + j; map.set(x, y, T_FLOOR); carved.push(x, y); } } };
  const door = (R, x, y) => { for (let d = -1; d <= 1; d++) R.doors.push({ x: x + d, y }); };
  path([[28, 106], [28, 108]]); door(f1, 28, 106); door(start, 28, 108);
  path([[28, 39], [28, 33], [75, 33], [75, 45]]); door(f1, 28, 39); door(f2, 75, 45);
  path([[75, 71], [75, 80], [122, 80], [122, 74]]); door(f2, 75, 71); door(f3, 122, 74);
  for (let i = 0; i < carved.length; i += 2) for (let j = -1; j <= 1; j++) for (let d = -1; d <= 1; d++) if (map.get(carved[i] + d, carved[i + 1] + j) === T_VOID) map.set(carved[i] + d, carved[i + 1] + j, T_WALL);
  const block = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) map.set(x + i, y + j, T_COVER); };
  // 제1전선: 흩어진 2×2 엄폐물 (가운데 길은 늘 3칸 이상 비움) + 방책 두 겹 (기수를 쓰러뜨려야 무너짐 — 전선에 들어서면 세워짐)
  for (const [dx, dy] of [[-8, 61], [6, 61], [-3, 55], [-9, 39], [7, 39], [2, 33], [-8, 17], [6, 17], [-2, 11]]) block(f1.cx + dx, f1.y0 + dy, 2, 2);
  f1.gates = [44, 22].map((dy) => { const row = f1.y0 + dy, tiles = []; for (let x = f1.x0; x < f1.x0 + f1.w; x++) tiles.push(x); return { row, tiles, open: false, up: false, captain: null }; });
  // 제2전선: 거점(가운데)을 둘러싼 네 기둥
  for (const [dx, dy] of [[-9, -6], [8, -6], [-9, 5], [8, 5]]) block(f2.cx + dx, f2.cy + dy, 2, 2);
  // 마지막 전선: 지그재그 방책 여덟 줄 (줄마다 빈틈 위치가 달라 길을 골라야 함 · 빈틈은 4칸)
  const A = [[-10, -7], [7, 10]], B = [[-2, 1]], C = [[-6, -3], [3, 6]];
  f3.rows = [[57, A], [50, B], [43, C], [36, A], [29, B], [22, C], [15, A], [8, B]];
  f3.gates = [11].map((dy) => { const row = f3.y0 + dy, tiles = []; for (let x = f3.x0; x < f3.x0 + f3.w; x++) tiles.push(x); return { row, tiles, open: false, up: false, captain: null }; }); // 마지막 방책: 꼭대기 바로 아래 — 기수를 쓰러뜨려야 거점에 닿음
  for (const [dy, gaps] of f3.rows) for (let x = f3.x0; x < f3.x0 + f3.w; x++) if (!gaps.some(([a, b]) => x >= f3.cx + a && x <= f3.cx + b)) map.set(x, f3.y0 + dy, T_COVER);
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
function bannerDrawFlag(ctx, x, y, t, k) { drawJeanneStandard(ctx, x, y, t, k); } // 보구 깃발과 같은 그림 (js/entities/projectiles.js)

// 플레이어가 지금 들고 있는 깃발 (걸을 때 등 뒤에서 펄럭임) — 들고 있는 동안만
function bannerDrawCarried(ctx, game) { const F = game.flagTrial, p = game.player; if (!F || F.over || !F.carry || !p || p.state === 'DEAD') return;
  drawJeanneStandardSmall(ctx, Math.round(p.x) - 7, Math.round(p.y) + 2, game.time, 0.95); } // 등에 메는 작은 깃발 (원래 크기 도트 — 번지지 않음)

// 닫힌 전선 문(방 상태가 'front'라 기본 문 그림이 안 나옴)과 제1전선 방책
function bannerDrawGates(ctx, game) { const m = game.map; if (!m || !m.fronts) return; const t = game.time;
  for (let s = 1; s <= 3; s++) for (const d of m.fronts[s].doors) { if (m.get(d.x, d.y) !== T_DOOR) continue; const x = d.x * TILE, y = d.y * TILE;
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = '#2a1c10'; for (let i = 2; i < TILE; i += 4) ctx.fillRect(x + i, y, 2, TILE); ctx.fillStyle = `rgba(255,224,138,${0.35 + 0.25 * Math.sin(t * 5)})`; ctx.fillRect(x, y, TILE, 2); }
  for (const g of [...(m.fronts[1].gates || []), ...(m.fronts[3].gates || [])]) { if (!g.up || g.open) continue; const y = g.row * TILE;
    for (const tx of g.tiles) { const x = tx * TILE; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y + 12, TILE, 4);
      for (let i = 0; i < 4; i++) { const sx = x + i * 4; ctx.fillStyle = OUTLINE; ctx.fillRect(sx, y - 3, 4, 17); ctx.fillStyle = i % 2 ? '#7a5a32' : '#8e6a3c'; ctx.fillRect(sx + 1, y - 1, 2, 14); ctx.fillStyle = '#c8a870'; ctx.fillRect(sx + 1, y - 2, 2, 1); }
      ctx.fillStyle = '#4a3420'; ctx.fillRect(x, y + 3, TILE, 2); ctx.fillRect(x, y + 9, TILE, 2); } } }
// 방책을 지키는 적 기수: 머리 위의 붉은 군기 (쓰러뜨려야 방책이 무너짐)
function bannerDrawCaptains(ctx, game) { const F = game.flagTrial; if (!F || F.over || (F.stage !== 1 && F.stage !== 3)) return; const m = game.map;
  for (const g of m.fronts[F.stage].gates || []) { const e = g.captain; if (!e || !e.alive || g.open) continue; const x = Math.round(e.x) + 6, y = Math.round(e.y) - 22, w = Math.sin(game.time * 7);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x, y - 14, 1, 18); ctx.fillStyle = '#c02a2a'; ctx.beginPath(); ctx.moveTo(x + 1, y - 14); ctx.lineTo(x + 10, y - 12 + w); ctx.lineTo(x + 1, y - 7); ctx.closePath(); ctx.fill();
    if (g.up && !e.flagWait) hudText(ctx, '기수', e.x, y - 20, '#ff9a6a', 'center', 6); } }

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
    game.effects.text(x, y + 40, '「나아가라 — 다음 전선으로!」', '#ffe08a', true); // 대사는 거점 아래 (위쪽 알림과 겹치지 않게)
    game.showBanner('제1전선 돌파!', '깃발을 들고 통로를 따라 광장으로 — 다음은 거점을 지켜야 한다', '#ffe08a'); SFX.play('clear');
    for (const q of game.allPlayers()) if (q.state !== 'DEAD') { q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.3); game.effects.heal(q.x, q.y); }
    return; }
  if (post.kind === 'hold') { // 제2전선 거점: 세우는 순간부터 사수 시작 (타이머는 여기서 딱 한 번 시작)
    if (F.holdOn || F.holdDone) return; post.flag = true; F.carry = false; F.holdOn = true; F.holdT = 0; F.resolve = BANNER_CFG.resolveMax; F.spawnT = 1.5; F.rallied = false; F.surgeN = 0; F.surge = null; F.waning = false; F.awayWarn = 0; F.holdPost = post;
    bannerPlantFx(game, x, y, false); game.effects.text(x, y + 40, '「이 자리는 내주지 않는다!」', '#fff4c0', true);
    game.showBanner('거점 사수', `${BANNER_CFG.holdNeed}초 동안 깃발 둘레 안에서 버텨라 — 둘레 안의 적과 빈자리가 신념을 깎는다`, '#fff4c0'); SFX.startMusic('sanctum');
    return; }
  if (post.kind === 'lift') { // 사수 성공 후: 깃발을 다시 들고 마지막 전선으로
    if (!F.holdDone) return; F.holdPost && (F.holdPost.flag = false, F.holdPost.used = true); post.flag = false; F.carry = true; game.map.setDoors(game.map.fronts[2], false); F.stage = 3; F.entered = false; bannerSetupFront(game, 3);
    game.effects.rays(x, y - 10, '#ffe08a', 14, 70, 0.6); game.effects.burst(x, y, '#fff4c0', 16); SFX.play('ui');
    game.showBanner('깃발을 다시 들었다', '광장 아래쪽 문이 열렸다 — 통로를 따라 마지막 전선으로', '#ffd84a');
    return; }
  if (post.kind === 'final') { // 마지막 거점: 시련 완료
    post.flag = true; F.carry = false; F.over = true; F.won = true; bannerPlantFx(game, x, y, true); bannerClearFront(game, 3); game.hazards.length = 0; game.enemyBullets.length = 0;
    const had = (game.save.treasures || []).includes(BANNER_TREASURE); F.had = had; game.save.lahire = Object.assign({}, game.save.lahire, { met: true, done: true }); /* 라 이르의 부탁 완료 → 길드에서 한 번 작별 인사 후 사라짐 (저장은 endTrial에서) */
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
  const e = game.spawnEnemy(id, c.x, c.y, room); e.flagFoe = true; if (o.wait) e.flagWait = true; if (o.row) e.waitRow = o.row; if (o.elite) e.makeElite(BALANCE.elite); game.effects.burst(c.x, c.y, '#8a6a5a', 6); return e; }
function bannerAlive(game) { return game.enemies.filter((e) => e.alive && e.flagFoe && !e.flagWait).length; } // 자리를 지키는 진형은 빼고 셈
// 진형: 한 줄로 늘어선 병사 — 빈틈(gap)을 남겨 길을 열어 둠
function bannerLine(game, room, ty, ids, gapAt, n, o) { const x0 = room.x0 + 2, x1 = room.x0 + room.w - 3, step = (x1 - x0) / Math.max(1, n - 1);
  for (let i = 0; i < n; i++) { const tx = Math.round(x0 + i * step); if (gapAt !== null && Math.abs(tx - gapAt) <= 2) continue; bannerFoe(game, pick(ids), tx, ty, room, Object.assign({ row: ty }, o)); } }
function bannerSetupFront(game, s) { const R = game.map.fronts[s], cx = R.cx, W = { wait: true }, y = (dy) => R.y0 + dy; // 전선에 들어서기 전에 미리 진형을 세워 둠 (가까이 가야 움직임)
  const capt = (g, id, guard, hpK = 2.2, dy = 3) => { const ty = g.row + dy, c = bannerFoe(game, id, cx, ty, R, { wait: true, row: ty, elite: true }); if (c) { c.flagCaptain = true; c.maxHp = c.hp = Math.round(c.maxHp * hpK); } g.captain = c;
    for (const dx of [-3, 3]) bannerFoe(game, guard, cx + dx, ty, R, { wait: true, row: ty }); };
  const side = (dy) => { for (const tx of [R.x0 + 2, R.x0 + R.w - 3]) bannerFoe(game, 'enemy_camxbow_001', tx, y(dy), R, { wait: true, row: y(dy) }); };
  if (s === 1) { // 진격: 진형 여섯 줄 (빈틈 위치가 줄마다 다름) + 양옆 석궁병 + 방책 앞의 기수 둘
    bannerLine(game, R, y(58), ['enemy_camguard_001'], cx - 6, 6, W); bannerLine(game, R, y(52), ['enemy_camguard_001', 'enemy_ironknight_001'], cx + 6, 6, W); side(50);
    bannerLine(game, R, y(36), ['enemy_ironknight_001'], cx, 6, W); bannerLine(game, R, y(30), ['enemy_camguard_001', 'enemy_ironknight_001'], cx - 6, 6, W); side(32);
    bannerLine(game, R, y(14), ['enemy_ironknight_001'], cx + 5, 6, W); bannerLine(game, R, y(8), ['enemy_camguard_001', 'enemy_ironknight_001'], cx - 5, 6, W); side(10);
    capt(R.gates[0], 'enemy_camguard_001', 'enemy_ironknight_001', 2.6); capt(R.gates[1], 'enemy_ironknight_001', 'enemy_cammonk_001', 2.6); }
  if (s === 3) { // 돌파: 방책 빈틈마다 지키는 병사 + 중간중간 수도사·석궁병 + 꼭대기 석궁 진형 + 정예
    const mid = (g) => Math.round((g[0] + g[1]) / 2);
    R.rows.forEach(([dy, gaps], i) => { for (const g of gaps) bannerFoe(game, i % 3 === 2 ? 'enemy_camguard_001' : 'enemy_ironknight_001', cx + mid(g), y(dy - 2), R, { wait: true, row: y(dy - 2) });
      if (i % 2 === 1) bannerFoe(game, i % 4 === 1 ? 'enemy_cammonk_001' : 'enemy_camxbow_001', i % 4 === 1 ? R.x0 + 2 : R.x0 + R.w - 3, y(dy - 3), R, { wait: true, row: y(dy - 3) }); });
    for (const dx of [-9, -3, 3, 9]) bannerFoe(game, 'enemy_camxbow_001', cx + dx, y(4), R, { wait: true, row: y(4) });
    capt(R.gates[0], 'enemy_ironknight_001', 'enemy_cammonk_001', 3.2, 2); // 마지막 방책의 기수 (수도사 둘이 곁에서 회복)
    bannerFoe(game, 'enemy_camguard_001', cx, y(60), R, { wait: true, elite: true, row: y(60) }); bannerFoe(game, 'enemy_ironknight_001', cx - 6, y(46), R, { wait: true, elite: true, row: y(46) }); bannerFoe(game, 'enemy_ironknight_001', cx + 6, y(32), R, { wait: true, elite: true, row: y(32) }); bannerFoe(game, 'enemy_ironknight_001', cx, y(5), R, { wait: true, elite: true, row: y(5) }); }
}
function bannerRelease(game) { for (const e of game.enemies) if (e.flagWait && !e.waitRow) e.flagWait = false; } // 줄(waitRow)이 정해진 진형은 가까이 가야 깨어남
// 플레이어 앞(위) 가장 가까운, 아직 서 있는 방책
function bannerGateAhead(game, R) { const pty = Math.floor(game.player.y / TILE); return (R.gates || []).find((g) => g.up && !g.open && pty > g.row) || null; }
function bannerWake(game, R) { const pty = Math.floor(game.player.y / TILE), gate = bannerGateAhead(game, R), C = BANNER_CFG; // 진형을 한 줄씩 깨움 (닫힌 방책 너머는 깨우지 않음)
  for (const e of game.enemies) if (e.alive && e.flagWait && e.waitRow && pty - e.waitRow <= C.wake && !(gate && e.waitRow < gate.row)) e.flagWait = false; }
function bannerGatesUp(game, R) { if (!R.gates) return; for (const g of R.gates) { g.up = true; for (const x of g.tiles) game.map.set(x, g.row, T_DOOR); } game.flowTile = -1; }
function bannerGateCheck(game, R) { if (!R.gates) return; // 기수가 쓰러지면 그 방책이 무너짐
  for (const g of R.gates) { if (!g.up || g.open || (g.captain && g.captain.alive)) continue; g.open = true;
    for (const x of g.tiles) { game.map.set(x, g.row, T_FLOOR); if (x % 2 === 0) game.effects.burst(x * TILE + 8, g.row * TILE + 8, '#9a7a4a', 4); }
    game.flowTile = -1; game.addShake(0.25, 4); SFX.play('heavy', 0.08);
    const last = R.gates.every((q) => q.open); game.showBanner('방책이 무너졌다!', last ? '거점이 보인다 — 맨 위까지 나아가라' : '적 기수가 쓰러졌다 — 다음 방책까지 밀어붙여라', '#ffe08a');
    game.effects.text(game.player.x, game.player.y + 40, '「길이 열렸다 — 깃발을 앞으로!」', '#ffe08a', true); } }

// 측면 기습: 플레이어 높이 근처의 양쪽 벽에서 (플레이어와 너무 가까우면 건너뜀)
function bannerFlank(game, R, n, ids) { const p = game.player, pty = Math.floor(p.y / TILE), gate = bannerGateAhead(game, R); let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) { const left = (i + k) % 2 === 0, tx = left ? R.x0 + 1 : R.x0 + R.w - 2, ty = clamp(pty - randInt(1, 5), R.y0 + 2, R.y0 + R.h - 3), c = game.map.tileCenter(tx, ty);
    if (Math.hypot(c.x - p.x, c.y - p.y) < 70 || (gate && ty <= gate.row)) continue; if (bannerFoe(game, pick(ids), tx, ty, R)) k++; } return k; } // 닫힌 방책 너머에는 만들지 않음
// 화살비: 땅에 표식 → 잠시 뒤 떨어짐 (기존 Hazard 재사용)
function bannerVolley(game, x, y, r) { const def = game.data.enemies.get('enemy_camxbow_001'), dmg = Math.round(def.damage * game.scale.dmg * (game.flagTrial && game.flagTrial.stage === 3 ? 1.35 : 1.1)); // 마지막 전선은 화살비가 더 아픔
  if (overlapsSolid(x, y, 4, game.map)) return; game.hazards.push(new Hazard(x, y, { r, delay: 1.0, damage: dmg, bullets: 0, color: '#ffb060' })); }
function bannerVolleyAhead(game, R) { const p = game.player; // 플레이어 앞쪽(위)에 2~3개
  for (let i = 0; i < 3; i++) bannerVolley(game, clamp(p.x + randInt(-60, 60), (R.x0 + 2) * TILE, (R.x0 + R.w - 2) * TILE), clamp(p.y - randInt(20, 90), (R.y0 + 2) * TILE, (R.y0 + R.h - 2) * TILE), 20); }
function bannerVolleyLine(game, R) { const p = game.player, y = clamp(p.y - randInt(30, 70), (R.y0 + 2) * TILE, (R.y0 + R.h - 2) * TILE), x0 = (R.x0 + 2) * TILE, x1 = (R.x0 + R.w - 2) * TILE, n = 7, gap = randInt(0, n - 1);
  for (let i = 0; i < n; i++) if (Math.abs(i - gap) > 0) bannerVolley(game, x0 + (x1 - x0) * i / (n - 1), y + randInt(-6, 6), 22); } // 한 줄 중 한 칸만 비움

// ── 매 프레임
function bannerTick(game, dt) {
  const F = game.flagTrial, p = game.player; if (!F || F.over || !p || !game.map || !game.map.fronts) return; const step = dt || STEP, C = BANNER_CFG;
  if (game.overlay || game.cutscene) return;
  if (F.carryT > 0) { F.carryT -= step; if (F.carryT <= 0 && F.stage === 2 && !F.holdOn) F.carry = true; } // 제1전선 거점에 꽂은 뒤 잠시 후 다시 깃발을 들고 이동
  const R = game.map.fronts[F.stage]; if (!R) return;
  if (!F.entered) { // 전선에 몸 전체가 들어서면 시작 — 들어온 문은 닫힘
    if (p.state === 'DEAD' || game.map.roomAtPoint(p.x, p.y) !== R || !game.map.isFullyInside(p, R)) return;
    F.entered = true; R.visited = true; game.map.pushOffDoors(p, R); game.map.setDoors(R, true); game.enemyBullets.length = 0; F.bestY = p.y; F.lingerT = 0; F.flankT = F.stage === 1 ? 2 : 3; F.volleyT = F.stage === 1 ? 1.2 : 2.5; F.volleyN = 0; F.spawnT = 0;
    const I = BANNER_STAGE_INFO[F.stage]; game.showBanner(I.name, I.goal, I.color); SFX.play('door');
    if (F.stage === 1) { F.carry = true; SFX.startMusic(null); bannerGatesUp(game, R); game.playCutscene(BANNER_INTRO_LINES, { id: 'banner_trial_intro', focus: null }); }
    if (F.stage === 3) bannerGatesUp(game, R);
    bannerRelease(game); bannerWake(game, R); return; }
  if (p.state === 'DEAD') return;
  if (F.stage === 1 || F.stage === 3) { // 진격·돌파: 멈추면 포위됨
    bannerGateCheck(game, R); bannerWake(game, R);
    const G = bannerGateAhead(game, R), atGate = G && Math.floor(p.y / TILE) - G.row <= 8; // [버그 수정] 방책이 '앞 어딘가'에만 있어도 추격대가 꺼지던 것 → 방책 바로 앞(8칸)에서만
    if (p.y < F.bestY - TILE || atGate) { F.bestY = Math.min(F.bestY, p.y); F.lingerT = 0; } else F.lingerT += step; // 방책 앞에서 기수와 싸우는 동안은 추격대 없음
    if (F.lingerT >= (F.stage === 1 ? C.linger + 2 : C.linger) && bannerAlive(game) < C.cap[F.stage]) /* 진격은 진형과 싸우는 시간이 길어 2초 더 여유 */ { F.lingerT = 0; let k = 0; const pty = Math.floor(p.y / TILE) + 4;
      for (const dx of F.stage === 3 ? [0] : [-3, 3]) if (bannerFoe(game, F.stage === 3 ? 'enemy_ironknight_001' : 'enemy_camguard_001', R.cx + dx, Math.min(pty, R.y0 + R.h - 2), R)) k++; // 돌파: 추격대 1명 (방책 사이에서 이미 압박이 큼)
      if (k) { game.effects.text(p.x, p.y - 30, '멈추면 포위된다 — 전진하라!', '#ff9a6a', true); } }
    F.flankT -= step; if (F.flankT <= 0) { F.flankT = F.stage === 3 ? 2.4 : 2.8; if (bannerAlive(game) < C.cap[F.stage]) bannerFlank(game, R, F.stage === 3 ? 3 : 2, F.stage === 3 ? ['enemy_camguard_001', 'enemy_camxbow_001', 'enemy_ironknight_001'] : ['enemy_camguard_001', 'enemy_camxbow_001']); }
    F.volleyT -= step; if (F.volleyT <= 0) { F.volleyT = F.stage === 3 ? 2.6 : 3.2; F.volleyN = (F.volleyN || 0) + 1; if (F.stage === 3 || F.volleyN % 2 === 0) bannerVolleyLine(game, R); else bannerVolleyAhead(game, R); } // 제1전선: 앞쪽 화살비와 한 줄 화살비를 번갈아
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
    if (!F.rallied && F.resolve > 0 && F.resolve < C.lastStand) { F.rallied = true; F.resolve = Math.min(C.resolveMax, F.resolve + C.rallyGain); // [조정] 막판 붕괴 완화: 위기에서 한 번 되살아남
      bannerPlantFx(game, post.x, post.y, true); game.enemyBullets.length = 0; for (const e of game.enemies) if (e.alive && !e.def.boss && Math.hypot(e.x - post.x, e.y - post.y) < 130) e.stunT = Math.max(e.stunT || 0, 1.6);
      game.effects.text(post.x, post.y + 44, '「물러서지 마라 — 깃발은 아직 서 있다!」', '#fff4c0', true); game.showBanner('깃발의 외침', '적이 밀려났다 — 신념이 조금 되살아났다 (한 번뿐)', '#fff4c0'); }
    if (F.resolve <= 0) { bannerFail(game, '깃발이 쓰러졌다', '신념이 바닥났다 — 거점을 지키지 못했다'); return; }
    if (F.holdT >= C.holdNeed) { F.holdDone = true; F.holdOn = false; bannerClearFront(game); game.hazards.length = 0; // 사수 성공
      const lp = new BannerPost(post.x, post.y, 'lift', 2); lp.flag = true; post.flag = false; post.used = true; game.props.push(lp);
      bannerPlantFx(game, post.x, post.y, false); game.showBanner('거점을 지켜 냈다!', '', '#fff4c0'); // 안내는 배너가 사라진 뒤 HUD에 (깃발 위 [E] 표시와 겹치지 않게) SFX.play('clear');
      for (const q of game.allPlayers()) if (q.state !== 'DEAD') { q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.35); game.effects.heal(q.x, q.y); }
      return; }
    const k = F.holdT / C.holdNeed; // 압박은 시간에 따라 서서히 늘어남 (반을 넘는 순간 확 늘던 것을 고르게)
    if (F.surgeN < 3 && k >= [0.3, 0.55, 0.78][F.surgeN] && !F.surge) { const gs = [[R.x0 + 1, R.cy], [R.x0 + R.w - 2, R.cy], [R.cx, R.y0 + 1], [R.cx, R.y0 + R.h - 2]], g = pick(gs); // 예고된 돌격대: 2초 전에 방향을 알려 줌
      F.surge = { gx: g[0], gy: g[1], t: 2 }; F.surgeN++; const c = game.map.tileCenter(g[0], g[1]), dir = g[0] < R.cx ? '왼쪽' : g[0] > R.cx ? '오른쪽' : g[1] < R.cy ? '위쪽' : '아래쪽';
      game.effects.text(c.x, c.y - 10, '돌격대!', '#ff9a6a', true); game.showBanner('적 돌격대', `${dir}에서 몰려온다 — 거점을 지켜라`, '#ff9a6a'); SFX.play('ui'); }
    if (F.surge) { F.surge.t -= step; if (F.surge.t <= 0) { const { gx, gy } = F.surge; F.surge = null; for (let i = 0; i < 5; i++) bannerFoe(game, pick(['enemy_camguard_001', 'enemy_ironknight_001', 'enemy_ironknight_001']), gx + randInt(-2, 2), gy + randInt(-1, 1), R); } }
    if (F.holdT > C.holdNeed - 6) { if (!F.waning) { F.waning = true; game.showBanner('적의 기세가 꺾인다', '증원이 끊겼다 — 마지막 몇 초만 버텨라', '#fff4c0'); } return; } // 마지막 6초: 증원 없음 (거의 다 버티고 무너지는 억울함을 줄임)
    F.spawnT -= step; if (F.spawnT <= 0) { F.spawnT = 3.8 - 1.0 * k; // 사방에서 압박 (문 여섯 곳 중 두 곳)
      const gates = shuffled([[R.x0 + 1, R.cy], [R.x0 + R.w - 2, R.cy], [R.cx, R.y0 + 1], [R.cx, R.y0 + R.h - 2], [R.x0 + 2, R.y0 + 2], [R.x0 + R.w - 3, R.y0 + R.h - 3]]).slice(0, 2);
      for (const [gx, gy] of gates) for (let i = 0; i < (k > 0.5 ? 2 : 1) + (Math.random() < 0.4 ? 1 : 0); i++) { if (bannerAlive(game) >= C.cap[2]) break;
        const pt = game.map.tileCenter(gx, gy); if (Math.hypot(pt.x - p.x, pt.y - p.y) < 60) continue; bannerFoe(game, pick(['enemy_camguard_001', 'enemy_camguard_001', 'enemy_ironknight_001', 'enemy_camxbow_001']), gx + randInt(-1, 1), gy + randInt(-1, 1), R); } }
  }
}
function bannerFail(game, title, sub) { const F = game.flagTrial; if (!F || F.over) return; F.over = true; F.won = false; F.carry = false; bannerClearFront(game); game.hazards.length = 0;
  game.showBanner(title, sub, '#ff7a5a'); SFX.play('heavy', 0.1); game.endTrial(false); }

// ── 시련 정의 (기존 특수 시련 틀 그대로: TRIALS · startQuestTrial · endTrial)
TRIALS.banner = {
  id: BANNER_TRIAL_ID, title: '깃발을 든 자', color: '#ffe08a', intro: '깃발을 들고 세 개의 전선을 돌파하라', reward: 0, againReward: 300, treasure: BANNER_TREASURE, noWarp: true, solo: true,
  confirm: ['[전설의 재현] 잔 다르크의 깃발을 들고 세 개의 전선을 차례로 돌파합니다 — 진격 · 사수 · 돌파', '방책을 지키는 적 기수를 쓰러뜨리며 거점까지 나아가 깃발을 꽂으세요 — 멈추면 포위됩니다 (솔로 전용)'],
  again: '지거나 그만둬도 잃는 것은 없고, 길드의 라 이르에게 다시 말을 걸면 도전할 수 있습니다',
  winText: '잔 다르크의 깃발을 손에 넣었습니다', winSub: '보구 잔 다르크의 깃발 — 로비의 보구 보관대에서 장착할 수 있습니다', winLines: () => BANNER_WIN_LINES,
  world: 9,
  W: { name: '깃발을 든 자 — 오를레앙의 요새', trial: true, frontline: true, sanctum: false, deep: false, rooms: 0, waves: 0,
    enemies: [['enemy_camguard_001', 3], ['enemy_ironknight_001', 2], ['enemy_camxbow_001', 2]],
    palette: { style: 'cave', accent: '#ffe08a', floor: ['#4a4436', '#4c4638'], corridor: ['#3a3428', '#3c362a'], wall: '#3e3628', wallTop: '#5e523c', wallFace: '#7e6c4e', faceLine: '#6e5e42', deco: 'rgba(255,224,138,0.28)' } },
  kit: { hp: 90, rarity: ['legendary', 'epic'], lv: 5, buffs: 3 },
  setup(game) { const m = game.map; // 시작할 때마다 새로 (지난 도전의 상태가 남지 않게)
    game.flagTrial = { stage: 1, entered: false, carry: true, over: false, won: false, holdOn: false, holdDone: false, holdT: 0, resolve: BANNER_CFG.resolveMax, spawnT: 0, flankT: 0, volleyT: 0, bestY: 0, lingerT: 0 };
    if (!m || !m.fronts) return; const f1 = m.fronts[1], f2 = m.fronts[2], f3 = m.fronts[3];
    const at = (R, ty) => m.tileCenter(R.cx, ty);
    { const c = at(f1, f1.y0 + 2); game.props.push(new BannerPost(c.x, c.y, 'advance', 1)); }
    { const c = at(f2, f2.cy); game.props.push(new BannerPost(c.x, c.y, 'hold', 2)); }
    { const c = at(f3, f3.y0 + 2); game.props.push(new BannerPost(c.x, c.y, 'final', 3)); }
    bannerSetupFront(game, 1);
    game.zones.push({ alive: true, update() { this.alive = game.flagTrial && game.trialId === BANNER_TRIAL_ID; }, render(ctx) { bannerDrawGates(ctx, game); bannerDrawCarried(ctx, game); }, renderTop(ctx) { bannerDrawCaptains(ctx, game); } }); }, // 문·방책 · 들고 있는 깃발 · 적 기수 표식
  tick(game, dt) { bannerTick(game, dt); },
  hud(ctx, game) { const F = game.flagTrial; if (!F) return; const I = BANNER_STAGE_INFO[F.stage] || BANNER_STAGE_INFO[3], y = 44, C = BANNER_CFG;
    const bn = game.banner && game.banner.t < game.banner.life && !game.cutscene && !game.overlay; // 알림(배너)이 떠 있는 동안은 한 줄로 줄여 겹치지 않게
    hudText(ctx, `${I.name}  (${Math.min(3, F.stage)}/3)`, VIEW_W / 2, y, I.color, 'center', 8);
    if (F.stage === 2 && F.holdOn) { const k = F.holdT / C.holdNeed, r = F.resolve / C.resolveMax, rc = r > 0.5 ? '#9ad8ff' : r > 0.25 ? '#ffd84a' : '#ff5a4a';
      if (bn) { hudText(ctx, `사수 ${Math.ceil(C.holdNeed - F.holdT)}초 · 신념 ${Math.ceil(F.resolve)}`, VIEW_W / 2, y + 11, rc, 'center', 7); return; }
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 80, y + 11, 160, 5); ctx.fillStyle = F.inside ? '#ffe08a' : '#8a7a5a'; ctx.fillRect(VIEW_W / 2 - 80, y + 11, Math.round(160 * k), 5);
      hudText(ctx, `사수 ${Math.ceil(C.holdNeed - F.holdT)}초${F.inside ? '' : ' — 둘레 밖! 시간이 멈춤'}`, VIEW_W / 2, y + 17, F.inside ? '#fff4c0' : '#ff9a6a', 'center', 7);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 60, y + 27, 120, 4); ctx.fillStyle = rc; ctx.fillRect(VIEW_W / 2 - 60, y + 27, Math.round(120 * r), 4);
      hudText(ctx, `신념 ${Math.ceil(F.resolve)}${F.contested ? ' — 적이 거점에!' : ''}${F.rallied ? '' : '  · 깃발의 외침 대기'}`, VIEW_W / 2, y + 32, F.contested ? '#ff9a6a' : '#c8e0ff', 'center', 7); return; }
    if (bn) return;
    if (F.stage === 2 && F.holdDone) { hudText(ctx, '사수 완료 — 깃발 앞에서 E: 다시 들고 마지막 전선으로', VIEW_W / 2, y + 11, '#fff4c0', 'center', 7); return; }
    if (!F.over && F.entered && (F.stage === 1 || F.stage === 3)) { const R = game.map.fronts[F.stage], top = (R.y0 + 2) * TILE, bot = (R.y0 + R.h) * TILE, k = clamp((bot - game.player.y) / (bot - top), 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 80, y + 11, 160, 4); ctx.fillStyle = I.color; ctx.fillRect(VIEW_W / 2 - 80, y + 11, Math.round(160 * k), 4);
      const gate = bannerGateAhead(game, R), near = gate && Math.floor(game.player.y / TILE) - gate.row <= 12; // 방책 가까이 왔을 때만 안내
      hudText(ctx, near ? `방책 앞 — 붉은 군기의 기수를 쓰러뜨려라  (거점까지 ${Math.round(k * 100)}%)` : `거점까지 ${Math.round(k * 100)}%`, VIEW_W / 2, y + 16, near ? '#ff9a6a' : '#e8dcc0', 'center', 7); }
    else if (!F.over && !F.entered) hudText(ctx, F.stage === 1 ? '위쪽 전선으로 들어서면 시작' : F.stage === 2 ? '통로를 따라 광장으로 — 거점을 지킬 차례' : '아래쪽 문으로 나가 통로를 따라 마지막 전선으로', VIEW_W / 2, y + 11, '#e8dcc0', 'center', 7); }
};
// ── [사용자 결정] 입장: 가웨인(카멜롯 1층)을 쓰러뜨리면 길드에 나타나는 NPC '라 이르' — 시련을 완주하면 사라짐
//  라 이르(에티엔 드 비뇰): 잔 다르크와 함께 싸운 실존 지휘관. 대사는 [임시]
GUILD_NPC_LOOK.lahire = { id: 'npc_lahire', look: { sprite: 'knight', body: '#2a3a6a', accent: '#ffd84a' } }; // 프랑스 군청색 + 금빛 장식
const LAHIRE_MEET_LINES = [ // [임시] 개연성: 문지기의 '역사와 전설의 전장' + 멀린의 예언(실제 전승: 잔 다르크는 멀린이 예언한 처녀로 여겨졌음) + 가웨인 처치(카멜롯에서 인정받음)
  '길드 구석, 빛바랜 군청색 외투의 사내가 긴 흰 깃발을 곁에 세워 두고 서 있다.',
  '「카멜롯의 태양을 꺾은 자가 있다기에 와 봤다. 그 마법사가 이 길드에 있다는 소문도 함께.」',
  '「\'한 여인이 잃은 나라를, 참나무 숲 변경에서 온 처녀가 되찾으리라.\' — 멀린의 예언이다.」',
  '「우리는 그 예언을 믿었다. 그리고 정말로 한 소녀가 나타났지. 잔 다르크.」',
  '「나는 라 이르. 그 아이의 깃발 아래서 싸웠던 자다.」',
  '「문 너머는 역사와 전설의 전장이라더군. 나도 그 전장 중 하나에서 걸어 나왔다.」',
  '「그 아이가 떠난 뒤로, 이 깃발은 다음 주인을 기다려 왔다. 예언을 남긴 마법사의 왕국에서 인정받은 너라면…」',
  '「오를레앙. 그날의 전선을 깃발이 기억하는 그대로 걸어 봐라. 끝까지 걸어 낸다면 — 깃발은 네 것이다.」'
];
const LAHIRE_ROWS = [ // [사용자 요청] 라 이르 전용 도트 (20×28): 붉은 깃털 샐릿 투구 · 적갈색 수염 · 군청 전투복에 금빛 백합 · 붉은 띠 · 군청 망토 · 땅에 짚은 장검
  '........rr..........',
  '.......rrrk.........',
  '......krrrkk........',
  '.....kWWmmmmk.......',
  '....kWmmmmmmMk......',
  '....kmmmmmmmMk......',
  '...kMMMMMMMMMMk.....',
  '....khssssssHk...ky.',
  '....khkssskshk..kyYk',
  '....khssSsssHk...kk.',
  '....khhsssshHk...kk.',
  '....khhhhhhhHk...kn.',
  '.....khhhhhHk...kssk',
  '...kkkkmmmmkkkkksssk',
  '..kmWmkaayaakmWkyyyyk',
  '..kmmkcayyyaakmmkeek.',
  '..kMkcaYayaYakMkkeEk.',
  '..kAkcaaaaaaaakAkeEk.',
  '..kAkarrrrrrrrkAkeEk.',
  '..kAkcaaaaaaaakAkeEk.',
  '..kAkcaaayaaaakAkeEk.',
  '..kAkaaayyyaaakAkeEk.',
  '..kAAkaaaaaaakAAkeEk.',
  '...kAkMMkkMMkkAkkeEk.',
  '...kAkmmk.kmmkAk.kek.',
  '....kkmmk.kmmkk...k..',
  '....kdddk.kdddk......',
  '...kddddk.kddddk.....'
];
const LAHIRE_PAL = { k: '#141018', W: '#eef2f8', m: '#b8c2d0', M: '#7a8496', s: '#e2b48a', S: '#b07c5a', h: '#8a4a2a', H: '#5a2e1a', a: '#2c3c84', A: '#1a2456', c: '#4a62b4', y: '#ffd84a', Y: '#b88a2a', r: '#b83a3a', n: '#6a4628', d: '#3a2a1a', e: '#dfe6ee', E: '#9aa4b2' };
let _lahireSpr = null; function lahireSprite() { return _lahireSpr || (_lahireSpr = bakeSprite(LAHIRE_ROWS, LAHIRE_PAL)); }
function lahireAvailable(sv) { return !!(sv && sv.merlin && (sv.merlin.quest || 0) >= 6 && !(sv.lahire && sv.lahire.gone)); } // 길드에 있음: 가웨인 처치(카멜롯 1층 = 멀린 퀘스트 6) 후 ~ 완주 뒤 작별 인사 전
function lahireTrialOpen(sv) { return lahireAvailable(sv) && !(sv.lahire && sv.lahire.done); } // 시련 도전 가능 (완주 전)
const LAHIRE_FAREWELL_LINES = [ // [임시] [사용자 요청] 완주 뒤 한 번 말을 걸면 작별 인사 → 사라짐
  '라 이르가 당신의 손에 들린 흰 깃발을 한참 바라본다.',
  '「…끝까지 걸어 냈구나. 그날의 전선을.」',
  '「그 깃발은 칼보다 무겁고, 칼보다 멀리 닿는다. 잊지 마라.」',
  '「이제 네 것이다. 그 아이도 웃고 있을 거다.」',
  '「나는 내 전장으로 돌아갈 때가 됐군. …잘 있어라, 깃발을 든 자여.」',
  '라 이르의 모습이 금빛으로 옅어지더니, 이내 흔적도 없이 사라진다.'
];
class LahireNpc {
  constructor(x, y) { this.x = x; this.y = y; this.radius = 28; this.bubble = null; }
  label(game) { return lahireAvailable(game.save) ? (game.save.lahire && game.save.lahire.done ? '[E] 라 이르 — 작별 인사' : '[E] 깃발을 든 사내 — 라 이르') : null; }
  get labelColor() { return '#ffe08a'; }
  interact(game) { const sv = game.save; if (!lahireAvailable(sv)) return; SFX.play('ui');
    if (game.coop) { this.bubble = { text: sv.lahire && sv.lahire.done ? '「…동료들과 함께로군. 혼자일 때 다시 와라. 할 말이 있다.」' : '「그 전선은 혼자 걸어야 한다. 동료와 헤어진 뒤에 다시 오게.」', t: 3.5 }; return; } // 솔로 전용 (작별 인사도 혼자일 때)
    if (sv.lahire && sv.lahire.done) { game.playCutscene(LAHIRE_FAREWELL_LINES, { always: true, force: true, focus: { x: this.x, y: this.y - 10 }, done: () => { // 작별 → 사라짐 (저장)
        sv.lahire = Object.assign({}, sv.lahire, { gone: true }); writeSave(sv); game.effects.burst(this.x, this.y - 10, '#ffe08a', 24); game.effects.rays(this.x, this.y - 12, '#fff4c0', 12, 50, 0.8); game.effects.skyBeam(this.x, this.y, '#ffe08a', 0, 6); SFX.play('solomon', 0.15); } }); return; }
    const ask = () => game.askTrial(BANNER_TRIAL_ID);
    if (!(sv.lahire && sv.lahire.met)) { game.playCutscene(LAHIRE_MEET_LINES, { always: true, force: true, focus: { x: this.x, y: this.y - 10 }, done: () => { sv.lahire = Object.assign({}, sv.lahire, { met: true }); writeSave(sv); ask(); } }); return; }
    ask(); }
  render(ctx, game) { if (!lahireAvailable(game.save)) return; const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.12 + 0.05 * Math.sin(t * 2); ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.ellipse(x + 4, y + 2, 22, 8, 0, 0, TAU); ctx.fill(); ctx.restore(); // 발밑 금빛 기운
    if (!(game.save.lahire && game.save.lahire.done)) drawJeanneStandard(ctx, x + 13, y + 2, t * 0.5, 1); // 곁에 세워 둔 흰 깃발 (완주 뒤엔 플레이어의 것이라 없음)
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 9, 2.5, 0, 0, TAU); ctx.fill();
    drawSprite(ctx, lahireSprite(), x, y + 4 + Math.round(Math.sin(t * 1.6) * 0.5));
    if (game && Math.random() < 0.06) game.effects.part(x + randInt(-8, 8), y - randInt(0, 20), 0, -14, { color: '#fff0b0', life: 0.9, size: 1, size2: 0, drag: 1, add: true }); }
  renderTop(ctx) { if (this.bubble && this.bubble.t > 0) { this.bubble.t -= 1 / 60; drawBubble(ctx, Math.round(this.x), Math.round(this.y) - 30, this.bubble.text); } }
}
