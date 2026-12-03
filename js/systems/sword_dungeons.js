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
  treasure_durandal: { trial: 'roncevaux', name: '론세스바예스 고개' }, treasure_twin_dragon: { name: '명량 해협' }, treasure_muramasa: { name: '요도의 대장간' }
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
  goldRain: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t === undefined ? 99 : d.t) + dt; if (d.k === undefined) d.k = 0;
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
  if (W && W.kind === 'safe') { const R = W.rect, t = performance.now() / 1000; ctx.globalAlpha = 0.12 + 0.3 * W.k; ctx.fillStyle = '#5ac83a'; ctx.beginPath(); ctx.rect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0); for (const c of W.circles) { ctx.moveTo(c.x + c.r, c.y); ctx.arc(c.x, c.y, c.r, 0, TAU, true); } ctx.fill('evenodd'); /* 독 안개 (빈자리만 뚫림) */
    ctx.globalAlpha = 0.9; for (const c of W.circles) { ctx.strokeStyle = '#e8ffe0'; ctx.setLineDash([4, 3]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 40 * (1 - W.k), 0, TAU); ctx.stroke(); } }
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
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0;
    if (this.T.swordProp === 'rock') { // 롤랑이 내리쳐 쪼갠 바위에 박힌 뒤랑달
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 28, 7, 0, 0, TAU); ctx.fill();
      for (const sd of [-1, 1]) { ctx.fillStyle = '#4a4650'; ctx.beginPath(); ctx.moveTo(x + sd * 2, y + 6); ctx.lineTo(x + sd * 24, y + 5); ctx.lineTo(x + sd * 20, y - 12); ctx.lineTo(x + sd * 8, y - 18); ctx.lineTo(x + sd * 2, y - 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6a6672'; ctx.beginPath(); ctx.moveTo(x + sd * 6, y - 14); ctx.lineTo(x + sd * 18, y - 11); ctx.lineTo(x + sd * 14, y - 4); ctx.closePath(); ctx.fill(); } // 쪼개진 두 바위
      ctx.fillStyle = '#1a1820'; ctx.fillRect(x - 2, y - 10, 4, 16);
      if (!this.taken) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3); const g = ctx.createRadialGradient(x, y - 26, 0, x, y - 26, 26); g.addColorStop(0, '#fff4c0'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 26, 26, 0, TAU); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#c8d0e0'; ctx.fillRect(x - 2, y - 40, 4, 34); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 40, 1, 34); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 9, y - 42, 18, 3); ctx.fillStyle = '#5a3a20'; ctx.fillRect(x - 1, y - 50, 3, 8); ctx.fillStyle = '#e03040'; ctx.fillRect(x - 2, y - 53, 5, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 53, 1, 1); } // 성유물의 붉은 끝장식
      return; }
    // 금화 산 + 꽂힌 검 (파프니르)
    ctx.fillStyle = '#6a4a14'; ctx.beginPath(); ctx.ellipse(x, y + 4, 30, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8901a'; ctx.beginPath(); ctx.ellipse(x, y, 26, 12, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(x, y - 2, 18, 9, 0, Math.PI, 0); ctx.fill();
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 3 ? '#ffd84a' : '#fff4c0'; ctx.fillRect(x - 22 + (i * 7) % 44, y - 4 - ((i * 5) % 9), 2, 2); }
    if (!this.taken) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3); const g = ctx.createRadialGradient(x, y - 24, 0, x, y - 24, 26); g.addColorStop(0, '#ffc860'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 24, 26, 0, TAU); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#e8c070'; ctx.fillRect(x - 2, y - 40, 4, 30); ctx.fillStyle = '#fff4d0'; ctx.fillRect(x - 1, y - 40, 1, 30); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 7, y - 42, 14, 3); ctx.fillStyle = '#3a7ad0'; ctx.fillRect(x - 1, y - 42, 2, 2); ctx.fillStyle = '#6a4a3a'; ctx.fillRect(x - 1, y - 50, 3, 8); } } // 황혼빛 대검 발뭉
}

// ════════════════════════════════════════════
// ② 론세스바예스 고개 (뒤랑달) — [사용자 요청] 패러다임 '최후의 저항'
//  · 흑철의 대장군은 군기(軍旗)가 서 있는 동안 피해 25%만 받고, 고개 양 끝에서 군사가 끝없이 밀려옴
//  · 체력이 낮을수록 내 피해가 커짐 (최대 +100%) · 군사를 쓰러뜨릴 때마다 올리펀트가 충전 → 가득 차면 E로 불어 충격파:
//    군사를 쓸어버리고 군기를 꺾어 대장군이 2.5초 쓰러지고 10초 동안 온전한 피해
// ════════════════════════════════════════════
const WARLORD_BANNER = 0.25, OLIFANT_NEED = 18, OLIFANT_BREAK = 10;
const RONCEVAUX_WIN_LINES = [ // [임시]
  '대장군이 무너지자, 고개를 메웠던 군세가 안개처럼 흩어진다.',
  '롤랑이 내리쳐도 부러지지 않았던 성검 — 쪼개진 바위 틈에서 뒤랑달이 빛난다.'
];
class OlifantHorn { // 롤랑의 뿔피리 올리펀트: 받침돌 위의 상아 뿔 — 군사를 쓰러뜨릴수록 차오름, 가득 차면 E
  constructor(x, y) { this.x = x; this.y = y; this.radius = 22; }
  label(game) { const c = game.oliCharge || 0; return c >= OLIFANT_NEED ? '[E] 올리펀트를 분다!' : `올리펀트 ${c}/${OLIFANT_NEED} — 군사를 쓰러뜨려 채우기`; }
  get labelColor() { return '#fff4c0'; }
  interact(game) { if ((game.oliCharge || 0) < OLIFANT_NEED) { game.effects.text(this.x, this.y - 30, '아직 숨이 모자라다…', '#c8c0b0'); return; } blowOlifant(game, this); }
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0, c = Math.min(1, (game && game.oliCharge || 0) / OLIFANT_NEED), full = c >= 1;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 7, 16, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a4650'; ctx.fillRect(x - 12, y - 4, 24, 11); ctx.fillStyle = '#6a6672'; ctx.fillRect(x - 12, y - 4, 24, 2); // 받침돌
    if (full) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 8); const g = ctx.createRadialGradient(x, y - 10, 0, x, y - 10, 26); g.addColorStop(0, '#fff4c0'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 10, 26, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#e8e0c8'; ctx.beginPath(); ctx.moveTo(x - 11, y - 9); ctx.quadraticCurveTo(x, y - 20, x + 10, y - 16); ctx.lineTo(x + 12, y - 9); ctx.quadraticCurveTo(x + 2, y - 13, x - 9, y - 6); ctx.closePath(); ctx.fill(); // 휘어진 상아 뿔
    ctx.fillStyle = '#c8901a'; ctx.fillRect(x - 6, y - 15, 2, 6); ctx.fillRect(x + 3, y - 16, 2, 6); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 9, y - 17, 4, 9); // 금테·나팔 입구
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 14, y + 9, 28, 3); ctx.fillStyle = full ? '#ffd84a' : '#c8b890'; ctx.fillRect(x - 14, y + 9, Math.round(28 * c), 3); } // 충전 칸
}
function blowOlifant(game, horn) { // 뿔피리 충격파: 군사 쓸어버림 + 군기를 꺾음
  game.oliCharge = 0; const br = game.map.rooms.find((r) => r.type === 'boss'); SFX.play('boss', 0.2);
  for (const e of game.enemies) if (e.alive && e.targetable && !e.def.boss) game.damageEnemy(e, { damage: e.maxHp * 3, mods: { attackBonus: 0, critChance: 0, critMultiplier: 1 }, knockback: 20, horn: true }, Math.sign(e.x - horn.x) || 1, 0);
  const B = game.enemies.find((e) => e.alive && e.def.warlord); if (B) { B.hornBreakUntil = game.time + OLIFANT_BREAK; B.stunT = 2.5; game.effects.text(B.x, B.y - 44, '군기가 꺾였다!', '#ffd84a', true); game.showBanner('올리펀트!', `군기가 꺾였다 — ${OLIFANT_BREAK}초 동안 대장군에게 온전한 피해`, '#fff4c0'); }
  game.zones.push(new OlifantWave(horn.x, horn.y - 12)); game.screenFlash = 0.4; game.flashColor = '255,244,192'; game.addShake(0.6, 9); game.hitStop && game.hitStop(0.1);
}
class OlifantWave { // 뿔피리 소리가 겹겹이 퍼지는 금빛 음파
  constructor(x, y) { this.x = x; this.y = y; this.t = 0; this.alive = true; }
  update(dt) { this.t += dt; if (this.t > 1.4) this.alive = false; }
  render() {}
  renderTop(ctx) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const u = this.t - i * 0.12; if (u < 0 || u > 1) continue; ctx.globalAlpha = (1 - u) * 0.9; ctx.strokeStyle = i % 2 ? '#ffd84a' : '#fff4c0'; ctx.lineWidth = 4 - i * 0.6; ctx.beginPath(); ctx.ellipse(this.x, this.y, 20 + u * 420, (20 + u * 420) * 0.55, 0, 0, TAU); ctx.stroke(); } ctx.restore(); ctx.lineWidth = 1; }
}
TRIALS.roncevaux = {
  id: 'roncevaux', title: '론세스바예스 고개', color: '#ffb080', intro: '고개 양 끝에서 끝없는 군세가 밀려온다', sword: 'treasure_durandal', swordProp: 'rock', reward: 0, againReward: 300, lastStand: 1.0,
  confirm: ['좁은 산길을 막아선 흑철의 대장군과 그의 군세 — 롤랑이 마지막까지 버틴 고개입니다', '체력이 낮을수록 강해지고, 군사를 쓰러뜨려 올리펀트를 채운 뒤 불면 대장군의 군기를 꺾을 수 있습니다'],
  again: '지거나 그만둬도 잃는 것은 없고, 언제든 웨일랜드에게서 다시 길을 들을 수 있습니다',
  winText: '뒤랑달을 손에 넣었습니다', winSub: '보구 뒤랑달 — 로비의 보구 보관대에서 장착할 수 있습니다', winLines: () => RONCEVAUX_WIN_LINES,
  world: 9,
  W: { name: '론세스바예스 고개', boss: 'boss_warlord', trial: true, rooms: 3, waves: 1, sanctum: false, deep: false, arena: [61, 21], mid: [23, 13],
    enemies: [['enemy_ironknight_001', 3], ['enemy_camxbow_001', 2]],
    palette: { style: 'cave', accent: '#ffb080', floor: ['#4a4038', '#4d433a'], corridor: ['#3a322c', '#3c342e'], wall: '#3a3430', wallTop: '#5a5048', wallFace: '#7a6a5a', faceLine: '#6a5a4a', deco: 'rgba(255,176,128,0.3)' } },
  kit: { hp: 130, rarity: ['legendary', 'epic'], lv: 3, buffs: 4 },
  setup(game) { const br = game.map.rooms.find((r) => r.type === 'boss'); if (!br) return; game.oliCharge = 0; game.ronTroopT = 6; game.ronTip = false;
    const c = game.map.tileCenter(br.cx, br.y0 + br.h - 3); game.props.push(new OlifantHorn(c.x, c.y)); },
  onKill(game, e) { if (!e.def.boss && game.activeRoom && game.activeRoom.type === 'boss') { game.oliCharge = Math.min(OLIFANT_NEED, (game.oliCharge || 0) + 1); if (game.oliCharge === OLIFANT_NEED) game.showBanner('올리펀트가 가득 찼다!', '뿔피리 앞에서 E — 군기를 꺾어라', '#fff4c0'); }
    if (e.def.warlord) for (const q of game.enemies) if (q !== e && q.alive) { q.alive = false; q.hp = 0; q.setState('DEAD'); q.rewardGiven = true; } }, // 대장군이 쓰러지면 군세도 흩어짐
  tick(game, dt) { const B = game.enemies.find((e) => e.alive && e.def.warlord && e.state !== 'SPAWN' && e.state !== 'INTRO'); if (!B) return; // 끝없는 진군: 몇 초마다 고개 양 끝에서 군사
    if (!game.ronTip) { game.ronTip = true; game.showBanner('최후의 저항', '체력이 낮을수록 강해진다 — 군사를 쓰러뜨려 올리펀트를 채워라', '#ffb080'); }
    game.ronTroopT -= dt; if (game.ronTroopT <= 0) { game.ronTroopT = (B.phase || 1) >= 2 ? 5 : 7; ronSpawnTroops(game, 2, 8); } },
  hud(ctx, game) { const c = Math.min(OLIFANT_NEED, game.oliCharge || 0), full = c >= OLIFANT_NEED, p = game.player, ls = p ? Math.round(Math.max(0, 1 - p.hp / p.maxHp) * 100) : 0, y = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 80, y, 160, 6); ctx.fillStyle = full ? '#ffd84a' : '#c8b890'; ctx.fillRect(VIEW_W / 2 - 80, y, Math.round(160 * c / OLIFANT_NEED), 6);
    hudText(ctx, full ? '올리펀트 가득 — 뿔피리 앞에서 E!' : `올리펀트 ${c}/${OLIFANT_NEED}`, VIEW_W / 2, y + 7, full ? '#ffd84a' : '#e8dcc0', 'center', 7);
    if (ls > 0) hudText(ctx, `최후의 저항 +${ls}%`, VIEW_W / 2, y + 17, ls > 50 ? '#ff6a4a' : '#ffb080', 'center', 7); }
};
function ronSpawnTroops(game, n, max) { const br = game.map.rooms.find((r) => r.type === 'boss'); if (!br) return 0; let alive = game.enemies.filter((e) => e.alive && !e.def.boss).length, k = 0;
  for (let i = 0; i < n && alive < max; i++, alive++, k++) { const left = i % 2 === 0, tx = left ? br.x0 + 2 : br.x0 + br.w - 3, ty = br.y0 + 3 + Math.floor(Math.random() * (br.h - 6)), c = game.map.tileCenter(tx, ty);
    const e = game.spawnEnemy(Math.random() < 0.65 ? 'enemy_ironknight_001' : 'enemy_camxbow_001', c.x, c.y, br); if (e) e.ronTroop = true; game.effects.burst(c.x, c.y, '#8a6a5a', 8); }
  return k; }

// ── 흑철의 대장군 패턴
Object.assign(BOSS_PATTERNS, {
  rallyTroops: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; // 진군하라: 도끼창을 치켜들고 고함 → 양 끝에서 군사
    if (!d.st) { d.st = 1; e.warRaise = 0.8; world.effects.text(e.x, e.y - 46, '진군하라!', '#ff8a6a', true); world.addShake(0.2, 3); SFX.play('boss', 0.1); ronSpawnTroops(world, P.count, P.max); }
    return d.t >= 0.9 / spd; } },
  cavalryCharge: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player, br = world.map.rooms.find((r) => r.type === 'boss'); d.t = (d.t || 0) + dt; // 기병 돌격: 고개를 가로지르는 줄 예고 → 기병들이 질주
    if (!d.st) { d.st = 'warn'; d.t = 0; const x0 = br ? br.x0 * TILE : p.x - 240, x1 = br ? (br.x0 + br.w) * TILE : p.x + 240; d.x0 = x0; d.x1 = x1; d.dir = Math.random() < 0.5 ? 1 : -1;
      d.lanes = []; for (let i = 0; i < P.lanes; i++) { const off = (i - (P.lanes - 1) / 2) * P.gap; d.lanes.push({ y: p.y + off + (Math.random() - 0.5) * 6, x: d.dir > 0 ? x0 : x1, delay: Math.abs(i - (P.lanes - 1) / 2) * 0.12 }); }
      e.warWarn = { kind: 'lanes', lanes: d.lanes, x0, x1, w: P.w, k: 0, dir: d.dir }; world.effects.text(e.x, e.y - 46, '기병, 돌격!', '#ff8a6a'); SFX.play('heavy', 0.05); }
    if (d.st === 'warn') { e.warWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'go'; d.t = 0; e.hits = null; e.warWarn.go = true; } return false; }
    if (d.st === 'go') { let done = true; for (const L of d.lanes) { if (d.t < L.delay / spd) { done = false; continue; } const nx = L.x + d.dir * P.speed * spd * dt, x0 = L.x; L.x = nx; if ((d.dir > 0 && L.x < d.x1) || (d.dir < 0 && L.x > d.x0)) done = false;
        world.eachTarget((q) => { if (Math.abs(q.y - L.y) < P.w + q.half && ((q.x - x0) * (q.x - L.x) <= 0 || Math.abs(q.x - L.x) < 10)) world.hitOnce(e, 'hits', q, () => world.damagePlayer(Math.round(e.damage * P.mult))); });
        if (Math.random() < 0.6) world.effects.part(L.x, L.y + 6, -d.dir * 40, -20, { color: '#8a7a6a', life: 0.4, size: 2, size2: 0, drag: 2, grav: 100 }); }
      if (done) { e.warWarn = null; return true; } return false; }
    return true; } },
  arrowRain: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t === undefined ? 99 : d.t) + dt; if (d.k === undefined) d.k = 0; // 화살비: 내 자리와 주변에 화살이 쏟아짐
    if (d.k < P.waves && d.t >= 0.9 / spd) { d.t = 0; d.k++; SFX.play('bow', 0.03);
      for (let i = 0; i < P.count; i++) { const tx = i === 0 ? p.x : p.x + (Math.random() - 0.5) * P.spread * 2, ty = i === 0 ? p.y : p.y + (Math.random() - 0.5) * P.spread; world.hazards.push(new Hazard(tx, ty, { r: P.radius, delay: (P.delay + i * 0.05) / spd, damage: e.damage, bullets: 0, color: '#ff8a6a' })); (world.ronArrows = world.ronArrows || []).push({ x: tx, y: ty, t: 0, T: (P.delay + i * 0.05) / spd }); } }
    return d.k >= P.waves && d.t >= (P.delay + 0.5) / spd; } },
  halberdSweep: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; // 도끼창 휩쓸기: 다가와 부채꼴 예고 → 크게 휩쓸고 검기 탄
    if (!d.st) { d.st = 'step'; d.t = 0; }
    if (d.st === 'step') { const dx = p.x - e.x, dy = p.y - e.y, dd = Math.hypot(dx, dy) || 1; if (dd > P.reach * 0.7 && d.t < 0.8 / spd) { moveAndCollide(e, dx / dd * 150 * spd * dt, dy / dd * 150 * spd * dt, world.map); return false; }
      d.st = 'warn'; d.t = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); e.warWarn = { kind: 'cone', ang: d.ang, arc: P.arc, len: P.reach, k: 0 }; return false; }
    if (d.st === 'warn') { e.warWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'hit'; d.t = 0; e.warWarn = null; e.warSwing = 0.35;
        world.eachTarget((q) => { const dx = q.x - e.x, dy = q.y - e.y, dd = Math.hypot(dx, dy); if (dd < P.reach + q.half && (dd < 10 || angleDiff(Math.atan2(dy, dx), d.ang) < P.arc / 2)) world.damagePlayer(Math.round(e.damage * P.mult)); });
        world.effects.slash(e.x, e.y - 6, d.ang, P.reach, P.arc, '#ff8a6a'); world.effects.slash(e.x, e.y - 6, d.ang, P.reach * 0.7, P.arc * 0.8, '#ffffff'); world.addShake(0.3, 5); SFX.play('heavy', 0.05);
        for (let i = 0; i < P.waves; i++) { const a = d.ang - P.arc / 2 + (i + 0.5) / P.waves * P.arc; world.enemyShoot(e.x, e.y, a, 160, Math.round(e.damage * 0.7), '#ff8a6a', 4); } } return false; }
    return d.t >= 0.5 / spd; } },
  warHorn: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.v = (d.v || 0) - dt; // 궁극기 — 대군의 뿔나팔: 대장군이 뿔나팔을 불어 대군을 부르고 화살 일제 사격
    if (!d.st) { d.st = 1; d.k = 0; e.warRaise = 1.4; world.screenFlash = 0.3; world.flashColor = '255,120,90'; world.addShake(0.5, 7); SFX.play('boss', 0.1); world.showBanner('대군의 뿔나팔', '고개 양 끝에서 대군이 몰려온다!', '#ff6a4a'); ronSpawnTroops(world, P.troops, P.max); world.zones.push(new OlifantWave(e.x, e.y - 20)); }
    if (d.k < P.volleys && d.v <= 0) { d.v = 1.0 / spd; d.k++; for (let i = 0; i < 9; i++) { const tx = p.x + (Math.random() - 0.5) * 220, ty = p.y + (Math.random() - 0.5) * 140; world.hazards.push(new Hazard(i ? tx : p.x, i ? ty : p.y, { r: 20, delay: 0.75 / spd, damage: e.damage, bullets: 0, color: '#ff8a6a' })); (world.ronArrows = world.ronArrows || []).push({ x: i ? tx : p.x, y: i ? ty : p.y, t: 0, T: 0.75 / spd }); } }
    return d.k >= P.volleys && d.t >= 3.6 / spd; } }
});

// ── 흑철의 대장군 그림: 검은 판금 거구 + 뿔 투구(눈 틈 붉은 빛) + 찢어진 붉은 망토 + 거대한 도끼창 + 등에 꽂은 군기 (꺾이면 부러진 깃대)
function drawWarlord(ctx, e) {
  const t = performance.now() / 1000, dead = e.state === 'DEAD', fade = dead ? Math.max(0, 1 - e.stateTime / 1.4) : 1; if (fade <= 0) return;
  const game0 = typeof game !== 'undefined' ? game : null, p = (game0 && game0.player) || { x: e.x + 1, y: e.y }, broken = e.hornBreakUntil > (game0 ? game0.time : 0), stunned = e.stunT > 0;
  const face = p.x >= e.x ? 1 : -1, enr = (e.phase || 1) >= 3, raise = e.warRaise > 0, sw = e.warSwing > 0; if (e.warRaise > 0) e.warRaise -= 1 / 60; if (e.warSwing > 0) e.warSwing -= 1 / 60;
  const SC = 1.6, x = Math.round(e.x), y = Math.round(e.y), bob = Math.sin(t * 3) * 0.8;
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.scale(SC * face, SC); ctx.translate(0, bob);
  ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0, 9, 13, 4, 0, 0, TAU); ctx.fill(); // 그림자
  if (!broken) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * (0.22 + 0.1 * Math.sin(t * 3)); const g = ctx.createRadialGradient(0, -8, 4, 0, -8, 22); g.addColorStop(0, '#ff6a4a'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -8, 22, 0, TAU); ctx.fill(); ctx.restore(); } // 군기의 가호 (붉은 기운)
  // 등의 군기
  ctx.fillStyle = '#3a2a1a'; if (!broken) { ctx.fillRect(-7, -38, 2, 34); const wv = Math.sin(t * 5); ctx.fillStyle = enr ? '#a01a20' : '#8a1a22'; ctx.beginPath(); ctx.moveTo(-5, -37); ctx.lineTo(10, -35 + wv * 2); ctx.lineTo(7, -29 + wv); ctx.lineTo(10, -23 + wv * 2); ctx.lineTo(-5, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a1418'; ctx.fillRect(0, -33 + Math.round(wv), 4, 5); ctx.fillStyle = '#ffd84a'; ctx.fillRect(-8, -39, 4, 2); } // 검은 문장 · 금빛 깃대 끝
  else { ctx.fillRect(-7, -18, 2, 14); ctx.fillStyle = '#5a1a20'; ctx.beginPath(); ctx.moveTo(-7, -18); ctx.lineTo(-14, -8); ctx.lineTo(-9, -6); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c8b890'; ctx.fillRect(-8, -20, 4, 2); } // 꺾인 깃대 · 늘어진 깃발
  // 망토
  ctx.fillStyle = '#5a1418'; ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(6, -14); ctx.lineTo(9, 6 + Math.sin(t * 4) * 1.5); ctx.lineTo(4, 4); ctx.lineTo(1, 8); ctx.lineTo(-3, 5); ctx.lineTo(-9, 7 + Math.sin(t * 4 + 1)); ctx.closePath(); ctx.fill(); // 찢어진 망토 자락
  // 다리·몸통 (검은 판금 + 붉은 테)
  ctx.fillStyle = '#1a1820'; ctx.fillRect(-5, 0, 4, 8); ctx.fillRect(1, 0, 4, 8); ctx.fillStyle = '#3a3640'; ctx.fillRect(-5, 0, 4, 1); ctx.fillRect(1, 0, 4, 1); ctx.fillStyle = '#2a2830'; ctx.fillRect(-6, 7, 5, 2); ctx.fillRect(1, 7, 5, 2);
  ctx.fillStyle = '#22202a'; ctx.fillRect(-7, -14, 14, 15); ctx.fillStyle = '#3a3644'; ctx.fillRect(-6, -13, 6, 6); ctx.fillStyle = enr ? '#c02028' : '#8a1a22'; ctx.fillRect(-7, -2, 14, 2); ctx.fillRect(-1, -14, 2, 12); // 흉갑·붉은 띠
  ctx.fillStyle = '#2a2830'; ctx.beginPath(); ctx.ellipse(-8, -12, 5, 4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, -12, 5, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#4a4654'; ctx.fillRect(-11, -15, 4, 1); ctx.fillRect(7, -15, 4, 1); // 큰 어깨갑
  ctx.fillStyle = '#c8c0b0'; for (const sx of [-10, 10]) { ctx.beginPath(); ctx.moveTo(sx - 1, -15); ctx.lineTo(sx + Math.sign(sx) * 2, -20); ctx.lineTo(sx + 1, -15); ctx.fill(); } // 어깨 가시
  // 투구
  ctx.fillStyle = '#1a1820'; ctx.fillRect(-5, -25, 10, 11); ctx.fillStyle = '#3a3644'; ctx.fillRect(-5, -25, 10, 2); ctx.fillStyle = '#0a0808'; ctx.fillRect(-4, -20, 9, 2);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = stunned ? '#8a8a8a' : enr ? '#ff3a2a' : '#ff6a4a'; ctx.fillRect(-2, -20, 6, 1); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(1, -19.5, 4, 0, TAU); ctx.fill(); ctx.restore(); // 눈 틈의 붉은 빛
  ctx.fillStyle = '#c8b890'; ctx.beginPath(); ctx.moveTo(-5, -24); ctx.quadraticCurveTo(-11, -28, -10, -34); ctx.lineTo(-7, -27); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(5, -24); ctx.quadraticCurveTo(11, -28, 10, -34); ctx.lineTo(7, -27); ctx.closePath(); ctx.fill(); // 뿔
  // 도끼창 (치켜들기·휘두르기)
  ctx.save(); ctx.translate(8, -6); ctx.rotate(raise ? -1.5 : sw ? 0.9 : -0.35 + Math.sin(t * 2) * 0.05);
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-1, -30, 2, 40); ctx.fillStyle = '#5a5664'; ctx.beginPath(); ctx.moveTo(1, -28); ctx.quadraticCurveTo(12, -26, 11, -16); ctx.quadraticCurveTo(6, -20, 1, -19); ctx.closePath(); ctx.fill(); // 도끼날
  ctx.fillStyle = '#c8c8d0'; ctx.beginPath(); ctx.moveTo(11, -16); ctx.quadraticCurveTo(12, -24, 9, -27); ctx.lineTo(10, -22); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8a8a96'; ctx.beginPath(); ctx.moveTo(-1, -30); ctx.lineTo(0, -38); ctx.lineTo(1, -30); ctx.fill(); // 날 끝 빛 · 창끝
  ctx.restore();
  if (stunned) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(Math.cos(a) * 8) - 1, Math.round(-30 + Math.sin(a) * 2), 2, 2); } }
  ctx.restore(); ctx.globalAlpha = 1;
  if (broken && !dead) hudText(ctx, '군기 꺾임!', e.x, e.y - 58, '#ffd84a', 'center', 7);
}
function drawWarlordWarn(ctx, e) { const W = e.warWarn; ctx.save();
  if (W && W.kind === 'lanes') for (const L of W.lanes) { // 기병이 달릴 줄
    ctx.globalAlpha = W.go ? 0.18 : 0.15 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(W.x0, L.y - W.w, W.x1 - W.x0, W.w * 2);
    if (!W.go) { ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd84a'; const sx = W.dir > 0 ? W.x0 : W.x1; for (let i = 0; i < 4; i++) { const ax = sx + W.dir * (12 + i * 14) * W.k * 3; ctx.beginPath(); ctx.moveTo(ax, L.y - 4); ctx.lineTo(ax + W.dir * 6, L.y); ctx.lineTo(ax, L.y + 4); ctx.fill(); } }
    else { const rx = L.x, ry = L.y; ctx.globalAlpha = 1; ctx.save(); ctx.translate(rx, ry); ctx.scale(W.dir, 1); // 질주하는 기병 (말 + 창)
      ctx.fillStyle = '#2a2420'; ctx.fillRect(-10, -4, 16, 7); ctx.fillRect(4, -9, 5, 6); ctx.fillRect(7, -10, 4, 3); const lg = Math.sin(performance.now() / 40); ctx.fillRect(-9 + lg * 2, 3, 2, 5); ctx.fillRect(3 - lg * 2, 3, 2, 5); // 말
      ctx.fillStyle = '#1a1820'; ctx.fillRect(-4, -12, 5, 8); ctx.fillStyle = '#8a1a22'; ctx.fillRect(-6, -10, 3, 7); ctx.fillStyle = '#c8c8d0'; ctx.fillRect(0, -9, 16, 1); ctx.restore(); } }
  if (W && W.kind === 'cone') { ctx.globalAlpha = 0.18 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, W.len, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(e.x, e.y, W.len * W.k, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.stroke(); }
  if (W && W.kind === 'path') { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(W.ang); ctx.globalAlpha = 0.16 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(0, -W.w, W.len, W.w * 2); ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd84a'; ctx.fillRect(0, -1, W.len * W.k, 2); ctx.restore(); } // 대장군 돌진 길
  if (W && W.kind === 'walls') for (const L of W.walls) { // 창병 방진 (빈틈은 비워 둠)
    const x = Math.round(L.x), g0 = L.gap - W.gap, g1 = L.gap + W.gap;
    if (!W.go) { ctx.globalAlpha = 0.15 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(x - 6, W.y0, 12, g0 - W.y0); ctx.fillRect(x - 6, g1, 12, W.y1 - g1); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#9fe89f'; ctx.setLineDash([3, 3]); ctx.strokeRect(x - 8, g0, 16, g1 - g0); ctx.setLineDash([]);
      ctx.fillStyle = '#ffd84a'; for (let i = 0; i < 3; i++) { const ax = x - L.s * (10 + i * 10) * W.k; ctx.beginPath(); ctx.moveTo(ax, L.gap - 4); ctx.lineTo(ax - L.s * 6, L.gap); ctx.lineTo(ax, L.gap + 4); ctx.fill(); } }
    else { ctx.globalAlpha = 1; for (let y = W.y0 + 4; y < W.y1; y += 11) { if (y > g0 - 4 && y < g1 + 4) continue; ctx.fillStyle = '#1a1820'; ctx.fillRect(x - 3, y - 5, 6, 9); ctx.fillStyle = '#5a5662'; ctx.fillRect(x - 2, y - 7, 4, 3); ctx.fillStyle = '#8a1a22'; ctx.fillRect(x - 4 * L.s - 1, y - 4, 2, 7); ctx.fillStyle = '#c8c8d0'; ctx.fillRect(x - L.s * 14, y - 1, 12, 1); ctx.fillRect(L.s > 0 ? x - 16 : x + 14, y - 2, 2, 3); } } }
  if (typeof game !== 'undefined' && game.ronArrows) { game.ronArrows = game.ronArrows.filter((c) => (c.t += 1 / 60) < c.T + 0.05); ctx.globalAlpha = 1; ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 1; for (const c of game.ronArrows) { const u = Math.min(1, c.t / c.T), yy = c.y - 160 * (1 - u); ctx.beginPath(); ctx.moveTo(c.x - 2, yy - 8); ctx.lineTo(c.x, yy); ctx.stroke(); ctx.fillStyle = '#ff8a6a'; ctx.fillRect(Math.round(c.x) - 1, Math.round(yy) - 1, 2, 2); } } // 쏟아지는 화살
  ctx.restore(); ctx.globalAlpha = 1; }

// ── [사용자 요청] 피하기 어려운 고난도 패턴 (2페이즈부터)
class MiasmaSafeMarks { // 독무의 빈자리 테두리를 거대한 파프니르 위에도 그려서 가려지지 않게
  constructor(e, W) { this.e = e; this.W = W; this.alive = true; }
  update() { if (this.e.fafWarn !== this.W || !this.e.alive) this.alive = false; }
  render() {}
  renderTop(ctx) { const W = this.W, t = performance.now() / 1000; ctx.save(); ctx.globalAlpha = 0.95; ctx.lineWidth = 1; for (const c of W.circles) { ctx.strokeStyle = '#e8ffe0'; ctx.setLineDash([4, 3]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#e8ffe0'; ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 2, 2); } ctx.restore(); }
}
function swordRoomRect(world) { const br = world.map.rooms.find((r) => r.type === 'boss'); if (!br) { const p = world.player; return { x0: p.x - 240, y0: p.y - 140, x1: p.x + 240, y1: p.y + 140 }; } return { x0: (br.x0 + 1) * TILE, y0: (br.y0 + 1) * TILE, x1: (br.x0 + br.w - 1) * TILE, y1: (br.y0 + br.h - 1) * TILE }; }
Object.assign(BOSS_PATTERNS, {
  // 독룡의 소용돌이: 제자리에서 몸을 말고 → 서로 엇갈려 도는 독 탄 나선 (빈틈을 따라 돌며 피해야 함)
  venomSpiral: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'coil'; d.t = 0; d.a = Math.random() * TAU; d.shot = 0; d.n = 0; e.fafBreath = true; world.effects.ring(e.x, e.y, 60, '#9ae84a'); SFX.play('heavy', 0.05); }
    if (d.st === 'coil') { if (Math.random() < 0.7) { const a = Math.random() * TAU; world.effects.part(e.x + Math.cos(a) * 50, e.y + Math.sin(a) * 36, -Math.cos(a) * 90, -Math.sin(a) * 70, { color: '#9ae84a', life: 0.5, size: 2, size2: 0, add: true }); } if (d.t >= P.tele / spd) { d.st = 'spin'; d.t = 0; world.addShake(0.2, 3); } return false; }
    if (d.st === 'spin') { d.a += P.spin * spd * dt; d.shot -= dt;
      while (d.shot <= 0) { d.shot += P.interval / spd; d.n++; const dmg = Math.round(e.damage * 0.7);
        for (let i = 0; i < P.arms; i++) world.enemyShoot(e.x, e.y - 4, d.a + i / P.arms * TAU, P.speed, dmg, '#9ae84a', 4);
        if (d.n % 2 === 0) for (let i = 0; i < P.arms; i++) world.enemyShoot(e.x, e.y - 4, -d.a * 0.8 + (i + 0.5) / P.arms * TAU, P.speed * 0.8, dmg, '#e8ff9a', 3); }
      if (d.t >= P.duration / spd) { e.fafBreath = false; d.st = 'rest'; d.t = 0; } return false; }
    return d.t >= 0.6 / spd; } },
  // 광란의 돌진: 짧은 예고로 기어가기를 연달아 (매번 다시 겨눔) — 벽에 부딪힐 때마다 금화 탄이 튐 · 구덩이에서 배를 찌르면 멈춤
  rampage: { update(e, dt, world, ctx, spd) { const d = e.pd; d.n = d.n || 0; if (!d.sub) d.sub = {};
    const keep = e.pd; e.pd = d.sub; const done = BOSS_PATTERNS.crawl.update(e, dt, world, ctx, spd); const sub = e.pd; e.pd = keep;
    if (!done) return false; if (sub.stop) return true;
    for (let i = 0; i < e.pat.bullets; i++) world.enemyShoot(e.x, e.y, i / e.pat.bullets * TAU + d.n * 0.3, 135, Math.round(e.damage * 0.7), i % 2 ? '#ffd84a' : '#9ae84a', 3);
    world.effects.ring(e.x, e.y, 40, '#ffd84a'); d.n++; if (d.n >= e.pat.times) return true; d.sub = {}; return false; } },
  // 궁극기 — 독무: 동굴 전체가 독 안개로 덮임 · 숨을 쉴 수 있는 작은 빈자리 몇 곳만 남음 (매번 자리가 바뀜)
  miasma: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'warn'; d.t = 0; d.k = 0; world.screenFlash = 0.2; world.flashColor = '120,220,80'; world.showBanner('독무', '독 안개를 피해 빈자리로!', '#9ae84a'); }
    if (d.st === 'warn' && !e.fafWarn) { const R = swordRoomRect(world), cs = []; let guard = 0;
      while (cs.length < P.safe && guard++ < 200) { const near = cs.length === 0; const x = near ? clamp(p.x + (Math.random() - 0.5) * 220, R.x0 + 30, R.x1 - 30) : R.x0 + 30 + Math.random() * (R.x1 - R.x0 - 60), y = near ? clamp(p.y + (Math.random() - 0.5) * 140, R.y0 + 30, R.y1 - 30) : R.y0 + 30 + Math.random() * (R.y1 - R.y0 - 60);
        if (overlapsSolid(x, y, 10, world.map) || (near && Math.hypot(x - p.x, y - p.y) < 70) || cs.some((c) => Math.hypot(c.x - x, c.y - y) < 90)) continue; cs.push({ x, y, r: P.radius }); }
      e.fafWarn = { kind: 'safe', circles: cs, rect: R, k: 0 }; world.zones.push(new MiasmaSafeMarks(e, e.fafWarn)); d.t = 0; SFX.play('heavy', 0.04); }
    if (d.st === 'warn') { e.fafWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { const W = e.fafWarn; e.fafWarn = null; d.k++; d.st = 'gap'; d.t = 0;
        world.eachTarget((q) => { if (!W.circles.some((c) => Math.hypot(q.x - c.x, q.y - c.y) < c.r - 2)) world.damagePlayer(Math.round(e.damage * P.mult)); });
        world.screenFlash = 0.3; world.flashColor = '120,220,80'; world.addShake(0.35, 6); SFX.play('heavy', 0.06);
        for (let i = 0; i < 40; i++) world.effects.part(W.rect.x0 + Math.random() * (W.rect.x1 - W.rect.x0), W.rect.y0 + Math.random() * (W.rect.y1 - W.rect.y0), randInt(-20, 20), -30, { color: '#7ad84a', life: 0.8, size: 4, size2: 0, add: true }); } return false; }
    if (d.st === 'gap') { if (d.t >= 0.35 / spd) { if (d.k >= P.waves) return true; d.st = 'warn'; d.t = 0; } return false; }
    return true; } },

  // 방진 협공: 양옆에서 창병 방진이 좁혀 옴 — 방진마다 빈틈이 하나씩 (두 빈틈을 차례로 빠져나가야 함)
  pincerWall: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { const R = swordRoomRect(world); d.st = 'warn'; d.t = 0; d.walls = (Math.random() < 0.5 ? [-1, 1] : [1, -1]).map((s, i) => ({ s, delay: i * P.lag, x: clamp(p.x + s * P.dist, R.x0, R.x1), gap: clamp(p.y + (Math.random() - 0.5) * 120, R.y0 + P.gap, R.y1 - P.gap), went: 0 }));
      e.warWarn = { kind: 'walls', walls: d.walls, y0: R.y0, y1: R.y1, gap: P.gap, k: 0 }; world.effects.text(e.x, e.y - 46, '방진, 앞으로!', '#ff8a6a', true); SFX.play('boss', 0.08); }
    if (d.st === 'warn') { e.warWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'go'; d.t = 0; e.warWarn.go = true; e.hitsL = null; e.hitsR = null; } return false; }
    if (d.st === 'go') { const mv = P.speed * spd * dt; let done = true;
      for (const W of d.walls) { if (d.t < W.delay / spd) { done = false; continue; } const x0 = W.x; W.x -= W.s * mv; W.went += mv; if (W.went < P.dist * 2) done = false; else continue;
        world.eachTarget((q) => { if (Math.abs(q.y - W.gap) < P.gap - q.half) return; if ((q.x - x0) * (q.x - W.x) <= 0 || Math.abs(q.x - W.x) < 5 + q.half) world.hitOnce(e, W.s < 0 ? 'hitsL' : 'hitsR', q, () => world.damagePlayer(Math.round(e.damage * P.mult))); }); }
      if (done) { e.warWarn = null; return true; } return false; }
    return true; } },
  // 대장군 돌진: 대장군이 직접 짧은 예고 후 연달아 돌진 — 벽에 부딪히면 충격파 탄
  warlordCharge: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.n = d.n || 0;
    if (!d.st) { d.st = 'warn'; d.t = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); d.len = Math.min(P.len, (typeof beamLength === 'function' ? beamLength(e, d.ang, world.map) : 400) - 10); e.warWarn = { kind: 'path', ang: d.ang, len: d.len, w: P.w, k: 0 }; e.warRaise = 0.4; }
    if (d.st === 'warn') { e.warWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'go'; d.t = 0; d.went = 0; e.warWarn = null; e.hits = null; SFX.play('heavy', 0.05); } return false; }
    if (d.st === 'go') { const mv = P.speed * spd * dt, x0 = e.x, y0 = e.y, hit = moveAndCollide(e, Math.cos(d.ang) * mv, Math.sin(d.ang) * mv, world.map); d.went += mv;
      world.eachTarget((q) => { if (segmentCircleHit(x0, y0, e.x, e.y, q.x, q.y, P.w + q.half) >= 0) world.hitOnce(e, 'hits', q, () => world.damagePlayer(Math.round(e.damage * P.mult))); });
      if (Math.random() < 0.8) world.effects.part(e.x, e.y + 8, randInt(-30, 30), -20, { color: '#8a7a6a', life: 0.4, size: 2, size2: 0, drag: 2, grav: 100 });
      if (hit.x || hit.y || d.went >= d.len) { const wall = hit.x || hit.y; world.addShake(wall ? 0.35 : 0.15, wall ? 6 : 3);
        if (wall) { world.effects.ring(e.x, e.y, 40, '#ff8a6a'); for (let i = 0; i < P.bullets; i++) world.enemyShoot(e.x, e.y, i / P.bullets * TAU, 140, Math.round(e.damage * 0.7), '#ff8a6a', 4); }
        d.n++; if (d.n >= P.times) return true; d.st = null; d.t = 0; } return false; }
    return true; } },
  // 십자 화망: 고개 양쪽 궁수대가 번갈아 일제 사격 — 가로·세로로 화살 줄이 날아오고 빈틈은 한 곳뿐
  crossfire: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t === undefined ? 99 : d.t) + dt; if (d.k === undefined) { d.k = 0; world.effects.text(e.x, e.y - 46, '궁수대, 쏴라!', '#ff8a6a', true); }
    if (d.k < P.waves && d.t >= P.interval / spd) { d.t = 0; const R = swordRoomRect(world), vert = d.k % 2 === 1, s = Math.random() < 0.5 ? 1 : -1, dmg = Math.round(e.damage * 0.8); d.k++; SFX.play('bow', 0.04);
      if (!vert) { const x = s > 0 ? Math.max(R.x0 + 4, p.x - P.reach) : Math.min(R.x1 - 4, p.x + P.reach), g0 = p.y + (Math.random() - 0.5) * 100;
        for (let y = p.y - P.span; y <= p.y + P.span; y += P.step) { if (Math.abs(y - g0) < P.gap / 2 || y < R.y0 || y > R.y1 || overlapsSolid(x, y, 2, world.map)) continue; world.enemyShoot(x, y, s > 0 ? 0 : Math.PI, P.speed, dmg, '#ffb08a', 3); } }
      else { const y = s > 0 ? Math.max(R.y0 + 4, p.y - P.reach * 0.7) : Math.min(R.y1 - 4, p.y + P.reach * 0.7), g0 = p.x + (Math.random() - 0.5) * 140;
        for (let x = p.x - P.span * 1.4; x <= p.x + P.span * 1.4; x += P.step) { if (Math.abs(x - g0) < P.gap / 2 || x < R.x0 || x > R.x1 || overlapsSolid(x, y, 2, world.map)) continue; world.enemyShoot(x, y, s > 0 ? Math.PI / 2 : -Math.PI / 2, P.speed, dmg, '#ffb08a', 3); } } }
    return d.k >= P.waves && d.t >= 1.2 / spd; } }
});
