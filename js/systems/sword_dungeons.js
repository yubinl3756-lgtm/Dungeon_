'use strict';
// ════════════════════════════════════════════
// [사용자 결정] 검 전용 던전 — 대장장이 웨일랜드에게서 길을 듣고, 검은 그 던전에서 직접 얻음
//  ① 파프니르의 동굴 (발뭉) · 나머지(엑스칼리버·뒤랑달·쌍룡검·아론다이트·무라마사)는 차례로 추가 예정
//  대사는 모두 [임시] — 사용자가 정하면 바꿈 · 수치는 [제안]
// ════════════════════════════════════════════
const FAFNIR_INTRO_LINES = [ // [임시]
  '황금 더미가 산처럼 쌓인 동굴 깊은 곳. 금화 사이로 거대한 무언가가 꿈틀거린다.',
  '「…또 내 황금을 노리고 온 도둑인가.」',
  '「이 보물도, 그 위에 꽂힌 검도 내 것이다. 독에 녹아 사라져라.」'
];
const FAFNIR_WIN_LINES = [ // [임시] 검을 뽑은 뒤
  '쓰러진 용의 피가 황금 위로 흘러내린다.',
  '보물더미 꼭대기에서 뽑아 든 검이 황혼빛으로 타오른다 — 용을 벤 검, 발뭉.'
];
const SWORD_DUNGEONS = { // 검 → 던전 (웨일랜드 창에서 고름) · lock: 해금 조건 (sv) → 문구(잠김) 또는 null(열림)
  treasure_balmung: { trial: 'fafnir', name: '파프니르의 동굴' },
  treasure_excalibur: { name: '호수의 성소', lock: () => '해금 조건 준비 중' }, // [사용자 결정] 엑스칼리버·아론다이트는 조건을 채워야 열림 (조건은 미정)
  treasure_arondight: { name: '호수의 기사의 성', lock: () => '해금 조건 준비 중' },
  treasure_durandal: { name: '론세스바예스 고개' }, treasure_twin_dragon: { name: '명량 해협' }, treasure_muramasa: { name: '요도의 대장간' }
};
// [사용자 요청] 파프니르 보스전 패러다임 — 시구르드의 구덩이: 황금 비늘 때문에 평소엔 피해가 30%만 들어감.
//  파프니르가 보스방을 가로질러 '기어갈' 때 그 길목의 구덩이 안에 숨어 있으면 배를 찔러 큰 피해 + 3.5초 쓰러뜨림 (그동안 비늘 없이 온전한 피해)
const FAFNIR_ARMOR = 0.3, FAFNIR_BELLY = 0.07, FAFNIR_STUN = 3.5;
class SiegfriedPit { // 시구르드의 구덩이: 나무 버팀목을 댄 좁은 구덩이 (들어가 있으면 기어가는 파프니르의 배를 찌름)
  constructor(x, y) { this.x = x; this.y = y; this.radius = 18; this.hot = 0; }
  contains(q) { return Math.abs(q.x - this.x) < 15 && Math.abs(q.y - this.y) < 10; }
  label() { return '시구르드의 구덩이'; } // (설명은 첫 기어가기 때 배너로)
  get labelColor() { return '#ffc860'; }
  interact() {}
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0, hot = this.hot > (game ? game.time : 0);
    ctx.fillStyle = '#120c08'; ctx.fillRect(x - 15, y - 8, 30, 17); ctx.fillStyle = '#0a0604'; ctx.fillRect(x - 13, y - 5, 26, 12); // 깊은 구덩이
    ctx.fillStyle = '#6a4a28'; ctx.fillRect(x - 16, y - 9, 32, 2); ctx.fillRect(x - 16, y + 8, 32, 2); ctx.fillRect(x - 16, y - 9, 2, 19); ctx.fillRect(x + 14, y - 9, 2, 19); // 나무 버팀목
    ctx.fillStyle = '#8a6a3a'; for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * 9 - 1, y - 9, 2, 2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hot ? 0.55 + 0.35 * Math.sin(t * 12) : 0.18 + 0.08 * Math.sin(t * 2); ctx.strokeStyle = hot ? '#ffd84a' : '#c8a060'; ctx.lineWidth = 1; ctx.strokeRect(x - 16.5, y - 9.5, 33, 20); ctx.restore(); } // 길목이 되면 금빛으로 깜박임
}
TRIALS.fafnir = {
  id: 'fafnir', title: '파프니르의 동굴', color: '#9ae84a', intro: '황금 더미 위에서 독룡이 눈을 뜬다', sword: 'treasure_balmung', reward: 0, againReward: 300,
  confirm: ['황금을 품은 독룡 파프니르의 동굴 — 보물더미 꼭대기에 용을 벤 검이 꽂혀 있다고 합니다', '고른 진화 단계·축복을 받고, 도감의 무기 중 2개를 골라 +3 강화해 들고 갑니다 · 파프니르를 쓰러뜨리면 검을 뽑을 수 있습니다'],
  again: '지거나 그만둬도 잃는 것은 없고, 언제든 웨일랜드에게서 다시 길을 들을 수 있습니다',
  winText: '발뭉을 손에 넣었습니다', winSub: '보구 발뭉 — 로비의 보구 보관대에서 장착할 수 있습니다', winLines: () => FAFNIR_WIN_LINES, introLines: () => FAFNIR_INTRO_LINES,
  world: 9, /* 롱고미니아드의 시련과 같은 월드 — 난이도를 그 기준으로 맞춤 */
  W: { name: '파프니르의 동굴', boss: 'boss_fafnir', trial: true, rooms: 3, waves: 1, arena: [43, 29], mid: [21, 15], /* [사용자 요청] 맵 크게: 보스 동굴 25×19 → 43×29, 전투 방도 넓게 */ sanctum: false, deep: false, bossRoom: [25, 19],
    enemies: [['enemy_bat_001', 3], ['enemy_mole_001', 2], ['enemy_cgolem_001', 1]],
    palette: { style: 'cave', accent: '#ffd84a', floor: ['#3a2e1e', '#3d3120'], corridor: ['#2a2218', '#2c241a'], wall: '#3a3020', wallTop: '#4e4228', wallFace: '#6a5a30', faceLine: '#5a4a28', deco: 'rgba(255,216,74,0.35)' } },
  kit: { hp: 130, rarity: ['legendary', 'epic'], lv: 3, buffs: 4 },
  setup(game) { const br = game.map.rooms.find((r) => r.type === 'boss'); if (!br) return; game.fafPits = []; // 보스방 가운데 줄에 구덩이 셋
    for (const dx of [-12, 0, 12]) { const c = game.map.tileCenter(br.cx + dx, br.cy + 2); /* 넓어진 동굴에 맞춰 간격도 넓게 */ const P = new SiegfriedPit(c.x, c.y); game.props.push(P); game.fafPits.push(P); } }
};

// ── 파프니르 전용 패턴
Object.assign(BOSS_PATTERNS, {
  // 기어가기 (패러다임): 내가 있는 쪽의 구덩이를 지나는 길을 예고 → 아주 빠르게 기어서 가로지름 — 길 위에 있으면 깔리고, 그 길목 구덩이 안이면 배를 찌름
  crawl: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player, pits = world.fafPits || []; d.t = (d.t || 0) + dt;
    if (!d.st) { const pit = pits.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      const tx = pit ? pit.x : p.x, ty = pit ? pit.y : p.y; d.ang = Math.atan2(ty - e.y, tx - e.x); d.len = Math.min(Math.hypot(tx - e.x, ty - e.y) + P.over, (typeof beamLength === 'function' ? beamLength(e, d.ang, world.map) : 400) - 10);
      d.st = 'warn'; d.t = 0; e.fafWarn = { kind: 'path', ang: d.ang, len: d.len, w: P.w, k: 0 }; for (const q of pits) { const ex = q.x - e.x, ey = q.y - e.y, al = ex * Math.cos(d.ang) + ey * Math.sin(d.ang), sd = Math.abs(ex * Math.sin(d.ang) - ey * Math.cos(d.ang)); if (al > 0 && al < d.len && sd < P.w + 10) q.hot = world.time + (P.tele + 1.2) / spd; }
      if (!world.fafTip) { world.fafTip = true; world.showBanner('파프니르가 기어간다!', '길목의 구덩이에 숨어 있다가 배를 찔러라 — 길 위에 서 있으면 깔린다', '#ffc860'); } SFX.play('heavy', 0.05); }
    if (d.st === 'warn') { e.fafWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'go'; d.t = 0; d.went = 0; e.fafWarn = null; e.hits = null; e.fafCrawl = true; } return false; }
    if (d.st === 'go') { const mv = P.speed * spd * dt, x0 = e.x, y0 = e.y; const hit = moveAndCollide(e, Math.cos(d.ang) * mv, Math.sin(d.ang) * mv, world.map); d.went += mv;
      world.eachTarget((q) => { if (segmentCircleHit(x0, y0, e.x, e.y, q.x, q.y, P.w + q.half) < 0) return; const pit = pits.find((t) => t.contains(q));
        if (pit) world.hitOnce(e, 'hits', q, () => { const dmg = e.maxHp * FAFNIR_BELLY; world.damageEnemy(e, { damage: dmg, mods: { attackBonus: 0, critChance: 0, critMultiplier: 1 }, knockback: 0, belly: true }, 0, -1);
            e.fafStunUntil = world.time + FAFNIR_STUN; e.stunT = FAFNIR_STUN; e.fafCrawl = false; world.effects.text(e.x, e.y - 34, '배를 찔렀다! — 쓰러짐', '#ffd84a', true); world.effects.burst(q.x, q.y - 6, '#d03a2a', 24); world.effects.rays(q.x, q.y, '#ffc860', 16, 70, 0.6);
            world.screenFlash = 0.3; world.flashColor = '255,200,96'; world.addShake(0.4, 7); world.hitStop && world.hitStop(0.12); SFX.play('excal', 0.2); d.stop = true; });
        else world.hitOnce(e, 'hits', q, () => world.damagePlayer(Math.round(e.damage * P.mult))); });
      if (Math.random() < 0.8) world.effects.part(e.x + randInt(-10, 10), e.y + 6, randInt(-20, 20), -20, { color: Math.random() < 0.5 ? '#ffd84a' : '#5a4a28', life: 0.5, size: 2, size2: 0, drag: 2, grav: 120 });
      if (d.stop || hit.x || hit.y || d.went >= d.len) { e.fafCrawl = false; if (!d.stop) world.addShake(0.15, 3); return true; } return false; }
    return true; } },
  // 독의 숨결: 부채꼴 예고 → 입을 벌려 독 탄을 부채꼴로 내뿜음 → 끝에 독이 튄 자리마다 독 웅덩이가 터짐
  venomBreath: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'warn'; d.t = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); e.fafWarn = { kind: 'cone', ang: d.ang, arc: P.arc, len: P.len, k: 0 }; SFX.play('heavy', 0.05); }
    if (d.st === 'warn') { e.fafWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'breath'; d.t = 0; d.shot = 0; e.fafWarn = null; e.fafBreath = true; world.addShake(0.2, 3); } return false; }
    if (d.st === 'breath') { d.shot -= dt; while (d.shot <= 0) { d.shot += P.interval / spd; const a = d.ang + (Math.random() - 0.5) * P.arc; world.enemyShoot(e.x + Math.cos(d.ang) * 14, e.y - 6 + Math.sin(d.ang) * 10, a, P.speed * (0.8 + Math.random() * 0.4), e.damage, Math.random() < 0.3 ? '#e8ff9a' : P.color, 4); }
      if (Math.random() < 0.6) world.effects.part(e.x + Math.cos(d.ang) * 16, e.y - 6, Math.cos(d.ang) * 120, Math.sin(d.ang) * 120, { color: '#9ae84a', life: 0.5, size: 3, size2: 0, drag: 1.5, add: true });
      if (d.t >= P.duration / spd) { d.st = 'rest'; d.t = 0; e.fafBreath = false; for (let i = 0; i < P.splashes; i++) { const a = d.ang + (Math.random() - 0.5) * P.arc, r = 50 + Math.random() * (P.len - 50); world.hazards.push(new Hazard(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, { r: 24, delay: (0.5 + i * 0.08) / spd, damage: e.damage, bullets: 5, color: P.color })); } } return false; }
    return d.t >= 0.5 / spd; } },
  // 무너지는 보물더미: 천장에서 금화·금덩이가 떨어짐 — 내 자리 + 주변에 차례로 (여러 번, 매번 다시 겨눔)
  goldRain: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 99) + dt; if (d.k === undefined) d.k = 0;
    if (d.k < P.waves && d.t >= 1.0 / spd) { d.t = 0; d.k++; world.addShake(0.15, 2); SFX.play('crate', 0.05);
      for (let i = 0; i < P.count; i++) { const tx = i === 0 ? p.x : p.x + (Math.random() - 0.5) * P.spread * 2, ty = i === 0 ? p.y : p.y + (Math.random() - 0.5) * P.spread * 1.4; world.hazards.push(new Hazard(tx, ty, { r: P.radius, delay: (P.delay + i * 0.06) / spd, damage: e.damage, bullets: 0, color: P.color })); world.fafCoins = (world.fafCoins || []); world.fafCoins.push({ x: tx, y: ty, t: 0, T: (P.delay + i * 0.06) / spd }); } }
    return d.k >= P.waves && d.t >= (P.delay + 0.6) / spd; } },
  // 꼬리 휩쓸기: 머리 바로 앞은 안전한 도넛 모양 예고 → 꼬리로 한 바퀴 → 금화 탄이 사방으로 (근접이 유리)
  tailSweep: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'warn'; d.t = 0; e.fafWarn = { kind: 'ring', r0: P.r0, r1: P.r1, k: 0 }; }
    if (d.st === 'warn') { e.fafWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'hit'; d.t = 0; e.fafWarn = null; e.fafSweep = 0.4;
        world.eachTarget((q) => { const r = Math.hypot(q.x - e.x, q.y - e.y); if (r > P.r0 && r < P.r1 + q.half) world.damagePlayer(Math.round(e.damage * 1.3)); });
        world.effects.slash(e.x, e.y, 0, P.r1, TAU - 0.05, '#c8e070'); world.effects.ring(e.x, e.y, P.r1, '#e8ff9a'); world.addShake(0.3, 6); SFX.play('heavy', 0.05);
        for (let i = 0; i < P.bullets; i++) world.enemyShoot(e.x, e.y, i / P.bullets * TAU, 140, Math.round(e.damage * 0.7), '#ffd84a', 3); } return false; }
    return d.t >= 0.6 / spd; } },
  // 황금 속으로: 보물더미 속으로 파고듦 (맞지 않음) → 금화 둔덕이 나를 쫓아옴 → 발밑에서 솟구침 (여러 번)
  hoardBurrow: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'dive'; d.t = 0; d.n = 0; world.effects.burst(e.x, e.y, '#ffd84a', 20); SFX.play('crate', 0.05); }
    if (d.st === 'dive') { if (d.t >= 0.35 / spd) { e.fafHidden = true; e.intangible = true; d.st = 'chase'; d.t = 0; d.mx = e.x; d.my = e.y; } return false; }
    if (d.st === 'chase') { const k = Math.min(1, dt * 3.2 * spd); d.mx += (p.x - d.mx) * k; d.my += (p.y - d.my) * k; e.fafMound = { x: d.mx, y: d.my, k: Math.min(1, d.t / (P.tele / spd)), r: P.radius };
      if (Math.random() < 0.5) world.effects.part(d.mx + randInt(-8, 8), d.my, randInt(-30, 30), -40, { color: '#ffd84a', life: 0.4, size: 2, size2: 0, drag: 2, grav: 160 });
      if (d.t >= P.tele / spd) { e.x = d.mx; e.y = d.my; e.fafMound = null; e.fafHidden = false; d.st = 'erupt'; d.t = 0; d.n++;
        world.eachTarget((q) => { if (Math.hypot(q.x - e.x, q.y - e.y) < P.radius + q.half) world.damagePlayer(Math.round(e.damage * 1.2)); });
        world.effects.explosion(e.x, e.y, P.radius, '#ffd84a'); world.addShake(0.3, 6); SFX.play('heavy', 0.05); for (let i = 0; i < P.bullets; i++) world.enemyShoot(e.x, e.y, i / P.bullets * TAU + d.n, 130, Math.round(e.damage * 0.7), i % 2 ? '#ffd84a' : '#9ae84a', 3); } return false; }
    if (d.st === 'erupt') { if (d.t >= 0.5 / spd) { if (d.n >= P.times) { e.intangible = false; return true; } e.fafHidden = true; d.st = 'chase'; d.t = 0; } return false; }
    return true; } },
  // 궁극기 — 용의 피: 몸에서 독피가 솟구쳐 고리 모양 독 탄이 연달아 퍼지고, 바닥 곳곳에 독 웅덩이가 터짐
  dragonBlood: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.r = (d.r || 0) - dt; if (d.k === undefined) { d.k = 0; e.fafBlood = true; world.screenFlash = 0.25; world.flashColor = '120,220,80'; world.addShake(0.4, 6); }
    if (d.k < P.rings && d.r <= 0) { d.r = P.interval / spd; d.k++; for (let i = 0; i < P.count; i++) world.enemyShoot(e.x, e.y, i / P.count * TAU + d.k * 0.13, P.speed, e.damage, d.k % 2 ? P.color : '#e8ff9a', 4);
      for (let i = 0; i < Math.ceil(P.pools / P.rings) + 1; i++) { const a = Math.random() * TAU, r = 40 + Math.random() * 140; world.hazards.push(new Hazard(i ? e.x + Math.cos(a) * r : p.x, i ? e.y + Math.sin(a) * r * 0.7 : p.y, { r: 26, delay: 0.8 / spd, damage: e.damage, bullets: 4, color: P.color })); } }
    if (d.t >= P.duration / spd) { e.fafBlood = false; return true; } return false; } }
});

// ── 파프니르 그림: 뒤로 늘어지는 마디 몸통(금화가 박힌 비늘) + 뿔 달린 머리 · 숨결 때 입을 벌리고 독이 흐름 · 파고들면 금화 둔덕만
// [사용자 요청] 정성스럽게 다시 그린 파프니르: 이어진 몸통(외곽선·비늘 줄·등판·배 비늘·박힌 금화) + 날카로운 등 가시 + 관절 있는 네 다리(걸음) + 창날 꼬리
//  + 눈썹뼈·긴 주둥이·콧김·뒤로 휜 뿔·목 갈기·여닫는 턱과 송곳니 · 페이즈가 오를수록 빛나는 독 핏줄 · 쓰러지면 머리를 떨굼
const FAF = { dark: '#0e1a0c', body: '#2a4a22', body2: '#365a26', top: '#4a7032', belly: '#8a9a5a', belly2: '#a8b070', spike: '#1a2414', spikeHi: '#5a6a3a', horn: '#d8c8a0', horn2: '#8a7a5a', gold: '#ffd84a', gold2: '#c8901a', venom: '#9ae84a', venomHi: '#e8ff9a' };
function fafSpine(e, ang) { // 지나온 자리(trail)를 따라 몸 마디 위치 — 처음엔 머리 뒤로 곧게
  const tr = e.fafTrail = e.fafTrail || []; const last = tr[0]; if (!last || Math.hypot(last.x - e.x, last.y - e.y) > 2.5) { tr.unshift({ x: e.x, y: e.y }); if (tr.length > 90) tr.pop(); }
  const N = 16, gap = 6.5, out = [{ x: e.x, y: e.y }]; let acc = 0, k = 1;
  for (let i = 1; i < tr.length && out.length < N; i++) { const a = tr[i - 1], b = tr[i], L = Math.hypot(b.x - a.x, b.y - a.y); acc += L; while (acc >= gap * k && out.length < N) { const over = acc - gap * k, u = L ? 1 - over / L : 0; out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }); k++; } }
  while (out.length < N) { const b = out[out.length - 1], pb = out[out.length - 2] || { x: b.x + Math.cos(ang), y: b.y + Math.sin(ang) * 0.5 }, dx = b.x - pb.x, dy = b.y - pb.y, d = Math.hypot(dx, dy) || 1; out.push({ x: b.x + dx / d * gap, y: b.y + dy / d * gap }); }
  return out;
}
function drawFafnir(ctx, e) {
  const t = performance.now() / 1000, dead = e.state === 'DEAD', fade = dead ? Math.max(0, 1 - e.stateTime / 1.6) : 1; if (fade <= 0) return;
  if (e.fafHidden) { const M = e.fafMound; if (M) { ctx.save(); const r = 15 + Math.sin(t * 10) * 1.5; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(M.x, M.y + 5, r + 3, 6, 0, 0, TAU); ctx.fill(); // 금화 둔덕만 꿈틀
      ctx.fillStyle = FAF.gold2; ctx.beginPath(); ctx.ellipse(M.x, M.y + 1, r, 8, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = FAF.gold; ctx.beginPath(); ctx.ellipse(M.x, M.y, r * 0.7, 6, 0, Math.PI, 0); ctx.fill();
      for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 3 ? FAF.gold : '#fff4c0'; ctx.fillRect(Math.round(M.x - 12 + i * 3), Math.round(M.y - 3 - Math.abs(Math.sin(t * 9 + i)) * 4), 2, 2); } ctx.fillStyle = FAF.spike; ctx.beginPath(); ctx.moveTo(M.x - 3, M.y - 4); ctx.lineTo(M.x, M.y - 11 - Math.sin(t * 6) * 2); ctx.lineTo(M.x + 3, M.y - 4); ctx.fill(); ctx.restore(); } return; } // 등 가시 하나만 삐죽
  const game0 = typeof game !== 'undefined' ? game : null, p = (game0 && game0.player) || { x: e.x + 1, y: e.y }, stunned = e.fafStunUntil > (game0 ? game0.time : 0);
  let ang = Math.atan2(p.y - e.y, p.x - e.x); if (e.fafCrawl && e.pd && e.pd.ang != null) ang = e.pd.ang; // 기어갈 땐 가는 방향을 봄
  const phase = e.phase || 1, enr = phase >= 3 || e.fafBlood, vein = phase >= 2 ? 0.35 + 0.25 * Math.sin(t * 4) + (enr ? 0.3 : 0) : 0.12;
  const S = fafSpine(e, ang), N = S.length, R = (i) => (i === 0 ? 13 : Math.max(2.2, 13.5 - i * 0.75)) * (1 + 0.04 * Math.sin(t * 3 - i * 0.5)); // 마디 굵기 (숨 쉬듯)
  const rear = e.fafCrawl || stunned ? 0 : 1, lift = (i) => -5 - rear * Math.max(0, 4 - i) * 4.5 + Math.sin(t * 4 - i * 0.6) * (e.fafCrawl ? 0.5 : 1.3); // [사용자 요청] 위엄: 목을 높이 쳐든 자세 (기어가거나 쓰러지면 낮춤)
  const nrm = S.map((s, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(N - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: -dy / d, y: dx / d }; });
  const SC = 1.5; ctx.save(); ctx.globalAlpha = fade; ctx.translate(e.x, e.y); ctx.scale(SC, SC); ctx.translate(-e.x, -e.y); // [사용자 요청] 위엄: 1.5배 크게
  { const g = ctx.createRadialGradient(e.x, e.y + 6, 4, e.x, e.y + 6, 70); g.addColorStop(0, enr ? 'rgba(160,230,60,0.32)' : 'rgba(120,200,60,0.22)'); g.addColorStop(0.6, 'rgba(255,200,60,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(e.x, e.y + 6, 70, 30, 0, 0, TAU); ctx.fill(); ctx.restore(); } // 발밑 독기 오라
  if (game0 && !dead && Math.random() < 0.5) { const i = randInt(1, N - 2); game0.effects.part(S[i].x + randInt(-6, 6), S[i].y - 6, randInt(-6, 6), -14 - Math.random() * 10, { color: Math.random() < 0.7 ? 'rgba(60,90,40,0.8)' : FAF.venom, life: 1.1, size: 3, size2: 6, drag: 0.6 }); } // 몸에서 피어오르는 독기
  const flapK = e.fafBreath || e.fafBlood ? 1 : 0.55, flap = Math.sin(t * (e.fafBreath || e.fafBlood ? 7 : 2.2)) * flapK, spread = e.fafBreath || e.fafBlood ? 1 : e.fafCrawl ? 0.35 : 0.75;
  const wing = (sd, front) => { const a = S[2], n = nrm[2], r = R(2), up = (n.y < 0 ? 1 : -1), side = sd * up, bx = a.x + n.x * r * 0.6 * side, by = a.y + lift(2) + n.y * r * 0.4 * side - 3, dir = Math.sign(n.x * side || sd), span = 46 * spread + 10, lift0 = -26 - flap * 10 - spread * 8; // 날개: 팔뼈 + 손가락뼈 넷 + 찢어진 막
    const elbow = { x: bx + dir * span * 0.45, y: by + lift0 * 0.8 }, tips = [0, 1, 2, 3].map((k) => ({ x: bx + dir * span * (0.95 - k * 0.12), y: by + lift0 * (1.25 - k * 0.32) + k * 9 + (k === 3 ? 10 : 0) }));
    ctx.save(); ctx.globalAlpha = fade * (front ? 0.78 : 0.85); { const gr = ctx.createLinearGradient(bx, by, bx + dir * span, by + lift0); gr.addColorStop(0, front ? '#3a5a2a' : '#2a4020'); gr.addColorStop(0.55, front ? '#22381a' : '#1a2c14'); gr.addColorStop(1, '#0e1a0c'); ctx.fillStyle = gr; } ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(elbow.x, elbow.y); // 막 (뼈 쪽은 밝고 끝은 어둡게 · 끝이 찢어진 톱니)
    tips.forEach((q, k) => { ctx.lineTo(q.x, q.y); const nx = tips[k + 1] || { x: bx + dir * 4, y: by + 12 }; const mx = (q.x + nx.x) / 2 - dir * 4, my = (q.y + nx.y) / 2 + 6; ctx.lineTo(mx + dir * 2, my - 2); ctx.lineTo(mx, my); });
    ctx.lineTo(bx + dir * 4, by + 12); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * (0.18 + vein * 0.5); ctx.strokeStyle = FAF.venom; ctx.lineWidth = 1; for (const q of tips) { ctx.beginPath(); ctx.moveTo(elbow.x, elbow.y); ctx.quadraticCurveTo((elbow.x + q.x) / 2, (elbow.y + q.y) / 2 + 4, q.x, q.y); ctx.stroke(); } ctx.globalCompositeOperation = 'source-over'; // 막의 독 핏줄
    ctx.globalAlpha = fade; ctx.strokeStyle = FAF.dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(elbow.x, elbow.y); ctx.stroke(); ctx.strokeStyle = FAF.spikeHi; ctx.lineWidth = 1.5; ctx.stroke(); // 팔뼈
    ctx.lineWidth = 1.5; for (const q of tips) { ctx.strokeStyle = FAF.dark; ctx.beginPath(); ctx.moveTo(elbow.x, elbow.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } ctx.fillStyle = FAF.horn; ctx.beginPath(); ctx.moveTo(elbow.x - 2, elbow.y); ctx.lineTo(elbow.x + dir * 3, elbow.y - 7); ctx.lineTo(elbow.x + 2, elbow.y); ctx.fill(); // 손가락뼈 · 날개 발톱
    ctx.restore(); };
  for (const sd of [-1, 1]) if (sd * nrm[2].y < 0) wing(sd, false); // 화면 뒤쪽 날개
  for (let i = N - 1; i >= 0; i -= 2) { const s = S[i]; ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 7, R(i) * 0.95, R(i) * 0.38, 0, 0, TAU); ctx.fill(); } // 그림자
  // 다리: 마디 3·9에 한 쌍씩 — 관절(어깨→무릎→발톱), 걸을 때 번갈아 내딛음
  const moving = e.fafCrawl || (e.fafTrail && e.fafTrail.length > 2 && Math.hypot(e.fafTrail[0].x - e.fafTrail[2].x, e.fafTrail[0].y - e.fafTrail[2].y) > 1.5), legW = (k) => moving ? Math.sin(t * (e.fafCrawl ? 22 : 9) + k * Math.PI) : 0;
  const leg = (i, sd, k, front) => { const s = S[i], n = nrm[i], r = R(i), sx = s.x + n.x * sd * r * 0.8, sy = s.y + lift(i) + n.y * sd * r * 0.5 + 2, st = legW(k) * 4, kx = sx + n.x * sd * 6, ky = sy + 6 - Math.abs(st) * 0.4, fx = kx + n.x * sd * 2 + st * (front ? 1 : -1) * 0.6, fy = sy + 11;
    ctx.strokeStyle = FAF.dark; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke(); ctx.strokeStyle = FAF.body; ctx.lineWidth = 3; ctx.stroke(); // 굵은 다리
    ctx.fillStyle = FAF.horn; for (let c = -1; c <= 1; c++) { ctx.fillRect(Math.round(fx + c * 2) - 1, Math.round(fy), 1, 3); } ctx.fillStyle = FAF.horn2; ctx.fillRect(Math.round(fx) - 3, Math.round(fy) - 1, 6, 1); }; // 발톱 셋
  for (const sd of [-1, 1]) { if (sd * nrm[3].y < 0) { leg(3, sd, sd > 0 ? 0 : 1, true); leg(9, sd, sd > 0 ? 1 : 0, false); } } // 화면 뒤쪽 다리 먼저
  // 몸통 리본: 외곽선 → 몸 → 위쪽 밝은 등 → 배 비늘
  const edge = (sd, scale, off = 0) => S.map((s, i) => ({ x: s.x + nrm[i].x * R(i) * scale * sd, y: s.y + lift(i) + off + nrm[i].y * R(i) * scale * sd * 0.62 }));
  const ribbon = (A, B, fill) => { ctx.fillStyle = fill; ctx.beginPath(); A.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); for (let i = B.length - 1; i >= 0; i--) ctx.lineTo(B[i].x, B[i].y); ctx.closePath(); ctx.fill(); };
  const tail = S[N - 1], tdx = tail.x - S[N - 2].x, tdy = tail.y - S[N - 2].y, td = Math.hypot(tdx, tdy) || 1; // 창날 꼬리
  ctx.fillStyle = FAF.dark; ctx.beginPath(); ctx.moveTo(tail.x + tdx / td * 12, tail.y + lift(N - 1) + tdy / td * 12); ctx.lineTo(tail.x - tdy / td * 6, tail.y + lift(N - 1) + tdx / td * 4); ctx.lineTo(tail.x + tdy / td * 6, tail.y + lift(N - 1) - tdx / td * 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = FAF.spikeHi; ctx.beginPath(); ctx.moveTo(tail.x + tdx / td * 10, tail.y + lift(N - 1) + tdy / td * 10); ctx.lineTo(tail.x - tdy / td * 4, tail.y + lift(N - 1) + tdx / td * 2.5); ctx.lineTo(tail.x, tail.y + lift(N - 1)); ctx.closePath(); ctx.fill();
  ribbon(edge(1, 1.12), edge(-1, 1.12), FAF.dark); ribbon(edge(1, 1), edge(-1, 1), enr ? FAF.body2 : FAF.body);
  const upSide = (i) => (nrm[i].y < 0 ? 1 : -1); // 화면 위쪽(등)이 되는 쪽
  ribbon(S.map((s, i) => ({ x: s.x + nrm[i].x * R(i) * 0.95 * upSide(i), y: s.y + lift(i) + nrm[i].y * R(i) * 0.95 * upSide(i) * 0.62 })), S.map((s, i) => ({ x: s.x + nrm[i].x * R(i) * 0.15 * upSide(i), y: s.y + lift(i) - 1 })), FAF.top); // 빛 받는 등
  ribbon(S.map((s, i) => ({ x: s.x - nrm[i].x * R(i) * 0.25 * upSide(i), y: s.y + lift(i) + R(i) * 0.25 })), S.map((s, i) => ({ x: s.x - nrm[i].x * R(i) * 0.9 * upSide(i), y: s.y + lift(i) + R(i) * 0.55 })), FAF.belly); // 배 비늘 띠
  for (let i = 1; i < N - 1; i++) { const s = S[i], r = R(i), y0 = s.y + lift(i); // 마디마다: 배 비늘 줄 · 등 비늘 · 박힌 금화 · 독 핏줄
    ctx.strokeStyle = FAF.belly2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(s.x - nrm[i].x * r * 0.3 * upSide(i), y0 + r * 0.3); ctx.lineTo(s.x - nrm[i].x * r * 0.85 * upSide(i), y0 + r * 0.5); ctx.stroke();
    ctx.fillStyle = FAF.dark; for (const f of [-0.35, 0.35]) ctx.fillRect(Math.round(s.x + f * r * nrm[i].y), Math.round(y0 - r * 0.15 + f * 2), 2, 1); // 비늘 결
    if (i % 3 === 1) { const cx = Math.round(s.x + nrm[i].x * r * 0.4 * upSide(i)), cy = Math.round(y0 - r * 0.25); ctx.fillStyle = FAF.gold2; ctx.fillRect(cx - 1, cy - 1, 3, 3); ctx.fillStyle = FAF.gold; ctx.fillRect(cx - 1, cy - 1, 2, 2); if (Math.sin(t * 5 + i) > 0.9) { ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 1, cy - 2, 1, 1); } } // 금화
    if (vein > 0.2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * vein; ctx.strokeStyle = FAF.venom; ctx.beginPath(); ctx.moveTo(s.x, y0); ctx.lineTo(S[i + 1].x, S[i + 1].y + lift(i + 1)); ctx.stroke(); ctx.restore(); } }
  for (let i = 1; i < N - 1; i += 1) { const s = S[i], r = R(i), up = upSide(i), bx = s.x + nrm[i].x * r * 0.85 * up, by = s.y + lift(i) + nrm[i].y * r * 0.85 * up * 0.62, h = (i < 4 ? 8 : 6) * (1 - i / N) + 3, lean = -(S[i - 1].x - s.x) * 0.25; // 날카로운 등 가시
    ctx.fillStyle = FAF.spike; ctx.beginPath(); ctx.moveTo(bx - 2.5, by + 1); ctx.lineTo(bx + lean, by - h); ctx.lineTo(bx + 2.5, by + 1); ctx.closePath(); ctx.fill(); ctx.fillStyle = FAF.spikeHi; ctx.beginPath(); ctx.moveTo(bx - 1, by); ctx.lineTo(bx + lean, by - h + 1); ctx.lineTo(bx, by + 1); ctx.closePath(); ctx.fill(); }
  for (const sd of [-1, 1]) { if (sd * nrm[3].y >= 0) { leg(3, sd, sd > 0 ? 0 : 1, true); leg(9, sd, sd > 0 ? 1 : 0, false); } } // 화면 앞쪽 다리
  for (const sd of [-1, 1]) if (sd * nrm[2].y >= 0) wing(sd, true); // 화면 앞쪽 날개
  { const s = S[1], y0 = s.y + lift(1) + R(1) * 0.3, pulse = 0.5 + 0.5 * Math.sin(t * (e.fafBreath ? 14 : 3)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * (0.35 + 0.4 * pulse + (e.fafBreath ? 0.3 : 0)); const g = ctx.createRadialGradient(s.x, y0, 0, s.x, y0, 9); g.addColorStop(0, FAF.venomHi); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, y0, 9, 0, TAU); ctx.fill(); ctx.restore(); } // 목의 독주머니 (숨결 때 세게 고동)
  // 머리 (나 또는 가는 방향을 봄)
  ctx.save(); ctx.translate(e.x, e.y + lift(0) - 2 + (stunned ? 5 : 0)); const flip = Math.cos(ang) < 0; ctx.rotate(stunned ? ang + (flip ? -0.5 : 0.5) : ang); if (flip) ctx.scale(1, -1);
  const open = stunned ? 0.35 : e.fafBreath ? 1 : e.fafSweep > 0 ? 0.55 : 0.12 + 0.08 * Math.sin(t * 2.5), O = open * 7;
  ctx.fillStyle = FAF.dark; ctx.beginPath(); ctx.moveTo(-14, -9); ctx.quadraticCurveTo(-18, 0, -12, 9); ctx.lineTo(-2, 8); ctx.lineTo(-6, -10); ctx.closePath(); ctx.fill(); // 목 갈기 (뒤)
  ctx.fillStyle = FAF.spikeHi; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-10, -7 + k * 4.5); ctx.lineTo(-19 - (k % 2) * 3, -9 + k * 5); ctx.lineTo(-11, -5 + k * 4.5); ctx.fill(); }
  ctx.fillStyle = FAF.dark; ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(12, -8); ctx.lineTo(30, -4 - O * 0.4); ctx.lineTo(31, 0); ctx.lineTo(12, 2); ctx.lineTo(-9, 6); ctx.closePath(); ctx.fill(); // 위턱·머리 외곽
  ctx.fillStyle = enr ? FAF.body2 : FAF.body; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(12, -7); ctx.lineTo(29, -3.5 - O * 0.4); ctx.lineTo(29, -0.5); ctx.lineTo(12, 1); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = FAF.top; ctx.beginPath(); ctx.moveTo(-6, -7.5); ctx.lineTo(13, -6.5); ctx.lineTo(27, -3.8 - O * 0.4); ctx.lineTo(13, -4); ctx.lineTo(-6, -4); ctx.closePath(); ctx.fill(); // 콧등 빛
  ctx.fillStyle = FAF.dark; ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(12, 3); ctx.lineTo(27, 3 + O); ctx.lineTo(26, 6 + O); ctx.lineTo(10, 7); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); // 아래턱
  ctx.fillStyle = FAF.belly; ctx.beginPath(); ctx.moveTo(-6, 5); ctx.lineTo(12, 4); ctx.lineTo(25, 4 + O); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill();
  if (open > 0.25) { ctx.fillStyle = enr ? '#7a1a1a' : '#3a0e10'; ctx.beginPath(); ctx.moveTo(12, 1.5); ctx.lineTo(29, -0.5); ctx.lineTo(26, 3 + O); ctx.lineTo(12, 3); ctx.closePath(); ctx.fill(); // 벌린 입 속
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7 * open; const g = ctx.createRadialGradient(24, 1 + O * 0.4, 0, 24, 1 + O * 0.4, 10); g.addColorStop(0, FAF.venomHi); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(24, 1 + O * 0.4, 10, 0, TAU); ctx.fill(); ctx.restore(); } // 목구멍의 독빛
  ctx.fillStyle = '#f0ead0'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(14 + k * 3, 1); ctx.lineTo(15 + k * 3, 3.5); ctx.lineTo(16 + k * 3, 1); ctx.fill(); ctx.beginPath(); ctx.moveTo(14 + k * 3, 3 + O * (k / 5)); ctx.lineTo(15 + k * 3, 0.8 + O * (k / 5)); ctx.lineTo(16 + k * 3, 3 + O * (k / 5)); ctx.fill(); } ctx.fillRect(27, 0, 1, 4); // 위아래 송곳니
  ctx.fillStyle = FAF.dark; ctx.fillRect(26, -4 - O * 0.3, 2, 1); if (Math.sin(t * 3) > 0.3) { ctx.fillStyle = 'rgba(154,232,74,0.5)'; ctx.fillRect(31, -5 - O * 0.3 - ((t * 20) % 4), 2, 1); } // 콧구멍·콧김
  ctx.fillStyle = FAF.spike; ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(10, -10.5); ctx.lineTo(13, -7); ctx.closePath(); ctx.fill(); // 눈썹뼈
  if (stunned) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(6, -7.5); ctx.lineTo(10, -4.5); ctx.moveTo(10, -7.5); ctx.lineTo(6, -4.5); ctx.stroke(); } // 쓰러지면 X 눈
  else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = enr ? '#ff6a3a' : FAF.venomHi; ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(11, -7); ctx.lineTo(10, -5); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(9, -6, 4.5, 0, TAU); ctx.fill(); ctx.restore(); ctx.fillStyle = '#000'; ctx.fillRect(9, -6.5, 1, 1.5); } // 빛나는 눈 (세로 동공)
  ctx.fillStyle = FAF.horn2; ctx.beginPath(); ctx.moveTo(-2, -8); ctx.quadraticCurveTo(-12, -20, -26, -18); ctx.quadraticCurveTo(-14, -15, -6, -6); ctx.closePath(); ctx.fill(); // 큰 뿔 (뒤로 휨)
  ctx.fillStyle = FAF.horn; ctx.beginPath(); ctx.moveTo(-1, -8.5); ctx.quadraticCurveTo(-11, -19.5, -24, -18.5); ctx.quadraticCurveTo(-13, -16, -4, -8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = FAF.horn2; ctx.lineWidth = 1; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-6 - k * 5, -12 - k * 1.8); ctx.lineTo(-5 - k * 5, -10 - k * 1.8); ctx.stroke(); } // 뿔 마디
  ctx.fillStyle = FAF.horn; ctx.beginPath(); ctx.moveTo(4, -9); ctx.lineTo(0, -15); ctx.lineTo(7, -9); ctx.fill();
  for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? FAF.horn2 : FAF.horn; ctx.beginPath(); ctx.moveTo(-8 + k * 3.5, -8.5); ctx.lineTo(-12 + k * 3, -15 - (k % 2) * 3); ctx.lineTo(-5 + k * 3.5, -8.5); ctx.fill(); } // 왕관처럼 늘어선 뿔 ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-13, 12); ctx.lineTo(-3, 7); ctx.fill(); // 작은 뿔·턱 가시
  ctx.restore();
  if (game0 && !dead && Math.random() < (e.fafBreath ? 0.9 : 0.35)) { const mx = e.x + Math.cos(ang) * 26 * SC, my = e.y + (lift(0) - 2) * SC + Math.sin(ang) * 10 * SC; game0.effects.part(mx, my, Math.cos(ang) * 10, 26, { color: Math.random() < 0.6 ? FAF.venom : FAF.venomHi, life: 0.6, size: 2, size2: 0, drag: 1, grav: 90 }); } // 턱에서 떨어지는 독
  if (e.fafSweep > 0) e.fafSweep -= 1 / 60;
  ctx.restore(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
}
function drawFafnirWarn(ctx, e) { const W = e.fafWarn; ctx.save();
  if (W && W.kind === 'cone') { ctx.globalAlpha = 0.18 + 0.3 * W.k; ctx.fillStyle = '#9ae84a'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, W.len, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.8; ctx.strokeStyle = '#e8ff9a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x, e.y, W.len * W.k, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.stroke(); }
  if (W && W.kind === 'ring') { ctx.globalAlpha = 0.15 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(e.x, e.y, W.r1, 0, TAU); ctx.arc(e.x, e.y, W.r0, 0, TAU, true); ctx.fill('evenodd');
    ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(e.x, e.y, W.r0 + (W.r1 - W.r0) * W.k, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#9fe89f'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(e.x, e.y, W.r0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } // 초록 점선 안쪽은 안전
  if (W && W.kind === 'path') { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(W.ang); ctx.globalAlpha = 0.16 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(0, -W.w, W.len, W.w * 2); // 기어갈 길 (구덩이 칸은 금빛으로 깜박임)
    ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd84a'; ctx.fillRect(0, -1, W.len * W.k, 2); for (let x = 20; x < W.len * W.k; x += 18) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x + 6, 0); ctx.lineTo(x, 5); ctx.fill(); } ctx.restore(); }
  if (e.fafStunUntil > (typeof game !== 'undefined' ? game.time : 0) && e.state !== 'DEAD') { const t = performance.now() / 1000; ctx.globalAlpha = 1; for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(e.x + Math.cos(a) * 14) - 1, Math.round(e.y - 30 + Math.sin(a) * 4) - 1, 3, 3); } hudText(ctx, '약점 노출!', e.x, e.y - 44, '#ffd84a', 'center', 8); } // 쓰러진 동안: 빙빙 도는 별 + 약점 노출
  if (e.fafMound) { const M = e.fafMound; ctx.globalAlpha = 0.2 + 0.35 * M.k; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(M.x, M.y, M.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(M.x, M.y, M.r * M.k, 0, TAU); ctx.stroke(); }
  if (typeof game !== 'undefined' && game.fafCoins) { game.fafCoins = game.fafCoins.filter((c) => (c.t += 1 / 60) < c.T + 0.05); for (const c of game.fafCoins) { const u = Math.min(1, c.t / c.T), yy = c.y - 150 * (1 - u); ctx.globalAlpha = 1; ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(c.x) - 2, Math.round(yy) - 2, 4, 4); ctx.fillStyle = '#fff4c0'; ctx.fillRect(Math.round(c.x) - 1, Math.round(yy) - 2, 1, 1); } } // 떨어지는 금덩이
  ctx.restore(); ctx.globalAlpha = 1; }

// ── 던전 끝: 보물더미 꼭대기에 꽂힌 검 — 직접 뽑아서 얻음 (이미 있으면 결정석)
class SwordHoard {
  constructor(x, y, T) { this.x = x; this.y = y; this.T = T; this.radius = 24; this.taken = false; }
  label() { return this.taken ? null : `[E] ${(DATA_TREASURES.find((t) => t.id === this.T.sword) || {}).name || '검'} 뽑기`; }
  get labelColor() { return '#ffc860'; }
  interact(game) { if (this.taken) return; this.taken = true; const sv = game.save, S = DATA_TREASURES.find((t) => t.id === this.T.sword), had = (sv.treasures || []).includes(S.id);
    if (!had) { sv.treasures.push(S.id); game.treasureToast = { T: S, start: performance.now() }; } else sv.bank += this.T.againReward || 0;
    writeSave(sv); game.effects.skyBeam(this.x, this.y - 10, '#ffc860', 0, 14); game.effects.rays(this.x, this.y - 10, '#ffc860', 20, 90, 1); game.screenFlash = 0.3; game.flashColor = '255,200,96'; game.addShake(0.3, 4); SFX.play('excal', 0.3);
    game.showBanner(had ? `${S.name} — 이미 가지고 있음` : `${S.name} 획득!`, had ? `${CUR.name} +${this.T.againReward || 0}` : this.T.winSub, '#ffc860');
    game.playCutscene(this.T.winLines(), { always: true, force: true, focus: { x: this.x, y: this.y }, done: () => game.endTrial(true) }); }
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0; // 금화 산 + 꽂힌 검
    ctx.fillStyle = '#6a4a14'; ctx.beginPath(); ctx.ellipse(x, y + 4, 30, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8901a'; ctx.beginPath(); ctx.ellipse(x, y, 26, 12, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(x, y - 2, 18, 9, 0, Math.PI, 0); ctx.fill();
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 3 ? '#ffd84a' : '#fff4c0'; ctx.fillRect(x - 22 + (i * 7) % 44, y - 4 - ((i * 5) % 9), 2, 2); }
    if (!this.taken) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3); const g = ctx.createRadialGradient(x, y - 24, 0, x, y - 24, 26); g.addColorStop(0, '#ffc860'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 24, 26, 0, TAU); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#e8c070'; ctx.fillRect(x - 2, y - 40, 4, 30); ctx.fillStyle = '#fff4d0'; ctx.fillRect(x - 1, y - 40, 1, 30); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 7, y - 42, 14, 3); ctx.fillStyle = '#3a7ad0'; ctx.fillRect(x - 1, y - 42, 2, 2); ctx.fillStyle = '#6a4a3a'; ctx.fillRect(x - 1, y - 50, 3, 8); } } // 황혼빛 대검 발뭉
}
