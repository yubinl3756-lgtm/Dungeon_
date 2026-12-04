'use strict';
// ════════════════════════════════════════════
// [사용자 결정] 검 전용 던전 — 대장장이 웨일랜드에게서 길을 듣고, 검은 그 던전에서 직접 얻음
//  ① 파프니르의 동굴(발뭉) ② 론세스바예스 고개(뒤랑달) ③ 명량 해협(쌍룡검) ④ 요도의 대장간(무라마사) ⑤ 슬픔의 성(아론다이트) ⑥ 캄란의 언덕(엑스칼리버)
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
  treasure_excalibur: { name: '호수의 성소', lock: () => '자격 불충분 — 검이 당신을 인정하지 않음' }, /* [사용자 결정] 문구 */ // [사용자 결정] 엑스칼리버·아론다이트는 조건을 채워야 열림 (조건은 미정)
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
  confirm: ['[전설의 재현] 황금을 품은 독룡 파프니르의 동굴 — 보물더미 꼭대기에 용을 벤 검이 꽂혀 있다고 합니다', '고른 진화 단계·축복을 받고, 도감의 무기 중 2개를 골라 +3 강화해 들고 갑니다 · 파프니르를 쓰러뜨리면 검을 뽑을 수 있습니다'],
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
    game.playCutscene(this.T.winLines(had), { always: true, force: true, focus: { x: this.x, y: this.y }, done: () => game.endTrial(true) }); }
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0;
    if (this.T.swordProp === 'rock') { // 롤랑이 내리쳐 쪼갠 바위에 박힌 뒤랑달
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 28, 7, 0, 0, TAU); ctx.fill();
      for (const sd of [-1, 1]) { ctx.fillStyle = '#4a4650'; ctx.beginPath(); ctx.moveTo(x + sd * 2, y + 6); ctx.lineTo(x + sd * 24, y + 5); ctx.lineTo(x + sd * 20, y - 12); ctx.lineTo(x + sd * 8, y - 18); ctx.lineTo(x + sd * 2, y - 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6a6672'; ctx.beginPath(); ctx.moveTo(x + sd * 6, y - 14); ctx.lineTo(x + sd * 18, y - 11); ctx.lineTo(x + sd * 14, y - 4); ctx.closePath(); ctx.fill(); } // 쪼개진 두 바위
      ctx.fillStyle = '#1a1820'; ctx.fillRect(x - 2, y - 10, 4, 16);
      if (!this.taken) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3); const g = ctx.createRadialGradient(x, y - 26, 0, x, y - 26, 26); g.addColorStop(0, '#fff4c0'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 26, 26, 0, TAU); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#c8d0e0'; ctx.fillRect(x - 2, y - 40, 4, 34); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 40, 1, 34); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 9, y - 42, 18, 3); ctx.fillStyle = '#5a3a20'; ctx.fillRect(x - 1, y - 50, 3, 8); ctx.fillStyle = '#e03040'; ctx.fillRect(x - 2, y - 53, 5, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 53, 1, 1); } // 성유물의 붉은 끝장식
      return; }
    if (this.T.swordProp === 'pier') { // 잔잔해진 바닷목의 부두 말뚝에 꽂힌 쌍룡검 (곧은 칼날·붉은 술)
      ctx.strokeStyle = 'rgba(224,248,255,0.5)'; for (let i = 0; i < 2; i++) { const u = (t * 0.6 + i / 2) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(x, y + 6, 18 + u * 14, 5 + u * 3, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
      ctx.fillStyle = '#3a2a1e'; ctx.fillRect(x - 24, y - 2, 48, 6); ctx.fillStyle = '#5a4430'; ctx.fillRect(x - 24, y - 2, 48, 2); for (let i = 0; i < 4; i++) { ctx.fillStyle = '#2a1e14'; ctx.fillRect(x - 22 + i * 13, y + 4, 3, 6); } // 부두 널판·말뚝
      ctx.fillStyle = '#4a3624'; ctx.fillRect(x - 6, y - 14, 12, 14); ctx.fillStyle = '#6a5038'; ctx.fillRect(x - 6, y - 14, 12, 2); ctx.fillStyle = '#c8b890'; ctx.fillRect(x - 6, y - 8, 12, 2); // 굵은 말뚝 + 밧줄
      if (!this.taken) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3); const g = ctx.createRadialGradient(x, y - 32, 0, x, y - 32, 28); g.addColorStop(0, '#bfe8ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 28, y - 60, 56, 56); ctx.restore();
        ctx.fillStyle = '#d8e0ec'; ctx.fillRect(x - 1, y - 48, 3, 36); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y - 48, 1, 36); ctx.fillStyle = '#a8b0c0'; ctx.fillRect(x - 1, y - 50, 3, 2); // 곧은 칼날 (말뚝에 박힘)
        ctx.fillStyle = '#c8a040'; ctx.fillRect(x - 5, y - 52, 11, 2); ctx.fillStyle = '#2a1a14'; ctx.fillRect(x - 1, y - 60, 3, 8); ctx.fillStyle = '#c8a040'; ctx.fillRect(x - 2, y - 62, 5, 2); // 코등이·자루·자루끝
        const sw = Math.sin(t * 2.2) * 2; ctx.fillStyle = '#c83030'; ctx.fillRect(x + 2, y - 61, 2, 2); ctx.fillRect(Math.round(x + 3 + sw * 0.5), y - 59, 2, 4); ctx.fillRect(Math.round(x + 3 + sw), y - 55, 2, 3); // 붉은 술
        if (Math.random() < 0.08) game.effects.part(x + randInt(-8, 8), y - 30 - randInt(0, 20), 0, -12, { color: '#e0f8ff', life: 0.6, size: 1, size2: 0, add: true }); }
      return; }
    if (this.T.swordProp === 'anvil') { // 꺼져 가는 화로 앞 모루 위에 놓인 무라마사 (붉게 우는 휜 칼날)
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 22, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a2a32'; ctx.fillRect(x - 6, y - 2, 12, 10); ctx.fillStyle = '#3a3a44'; ctx.fillRect(x - 12, y + 6, 24, 3); ctx.fillStyle = '#4a4a56'; ctx.beginPath(); ctx.moveTo(x - 18, y - 8); ctx.lineTo(x + 14, y - 8); ctx.lineTo(x + 20, y - 5); ctx.lineTo(x + 8, y - 2); ctx.lineTo(x - 12, y - 2); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#6a6a78'; ctx.fillRect(x - 17, y - 8, 30, 1); // 모루
      if (!this.taken) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 4); const g = ctx.createRadialGradient(x, y - 14, 0, x, y - 14, 30); g.addColorStop(0, '#ff3a3a'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 30, y - 44, 60, 60); ctx.restore();
        ctx.fillStyle = '#d8dce8'; ctx.beginPath(); ctx.moveTo(x - 14, y - 11); ctx.quadraticCurveTo(x + 2, y - 13, x + 20, y - 17); ctx.lineTo(x + 20, y - 15); ctx.quadraticCurveTo(x + 2, y - 10, x - 14, y - 9); ctx.closePath(); ctx.fill(); // 휜 칼날
        ctx.fillStyle = '#c8a040'; ctx.fillRect(x - 16, y - 13, 2, 6); ctx.fillStyle = '#2a1a1e'; ctx.fillRect(x - 24, y - 11, 8, 3); ctx.fillStyle = '#8a1a22'; for (let i = 0; i < 3; i++) ctx.fillRect(x - 23 + i * 3, y - 11, 1, 3); // 코등이·자루
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 9); ctx.strokeStyle = '#ff3a3a'; ctx.beginPath(); ctx.moveTo(x - 14, y - 11); ctx.quadraticCurveTo(x + 2, y - 13, x + 20, y - 17); ctx.stroke(); ctx.restore();
        if (Math.random() < 0.12) game.effects.part(x + randInt(-12, 18), y - 14, randInt(-6, 6), -20, { color: '#ff5a5a', life: 0.6, size: 1, size2: 0, add: true }); }
      return; }
    if (this.T.swordProp === 'lake') { // 마법이 걷힌 호수 위로 곧게 떠오른 아론다이트 (푸른 빛·물결)
      ctx.fillStyle = '#1e4a5a'; ctx.beginPath(); ctx.ellipse(x, y + 4, 30, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a6a7a'; ctx.beginPath(); ctx.ellipse(x, y + 3, 26, 8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#4a5058'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * 29) - 2, Math.round(y + 4 + Math.sin(a) * 10) - 1, 4, 3); } // 돌 테두리 연못
      ctx.strokeStyle = 'rgba(200,240,255,0.6)'; for (let i = 0; i < 2; i++) { const u = (t * 0.5 + i / 2) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(x, y + 3, 4 + u * 20, 1.5 + u * 6, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
      if (!this.taken) { const fl = Math.sin(t * 2) * 1.5; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3); const g = ctx.createRadialGradient(x, y - 22, 0, x, y - 22, 30); g.addColorStop(0, '#8ad8ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 30, y - 52, 60, 60); ctx.restore();
        ctx.fillStyle = '#e0e8f4'; ctx.fillRect(x - 1, Math.round(y - 40 + fl), 3, 38); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, Math.round(y - 40 + fl), 1, 38); ctx.fillStyle = '#5a7ab0'; ctx.fillRect(x - 6, Math.round(y - 43 + fl), 13, 3); ctx.fillStyle = '#2a3a5a'; ctx.fillRect(x - 1, Math.round(y - 50 + fl), 3, 7); ctx.fillStyle = '#8ad8ff'; ctx.fillRect(x - 1, Math.round(y - 52 + fl), 3, 2); // 칼날·코등이·자루
        ctx.fillStyle = 'rgba(30,74,90,0.7)'; ctx.fillRect(x - 3, y, 7, 4); if (Math.random() < 0.1) game.effects.part(x + randInt(-6, 6), y - randInt(5, 40), 0, -10, { color: '#bfe8ff', life: 0.6, size: 1, size2: 0, add: true }); }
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
  confirm: ['[전설의 재현] 좁은 산길을 막아선 흑철의 대장군과 그의 군세 — 롤랑이 마지막까지 버틴 고개입니다', '체력이 낮을수록 강해지고, 군사를 쓰러뜨려 올리펀트를 채운 뒤 불면 대장군의 군기를 꺾을 수 있습니다'],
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
const RON_TROOP_HP = 1.25, RON_TROOP_DMG = 1.15; // [사용자 요청] 고개의 군사 살짝 버프 (체력 +25%·공격력 +15%)
function ronSpawnTroops(game, n, max) { const br = game.map.rooms.find((r) => r.type === 'boss'); if (!br) return 0; let alive = game.enemies.filter((e) => e.alive && !e.def.boss).length, k = 0;
  for (let i = 0; i < n && alive < max; i++, alive++, k++) { const left = i % 2 === 0, tx = left ? br.x0 + 2 : br.x0 + br.w - 3, ty = br.y0 + 3 + Math.floor(Math.random() * (br.h - 6)), c = game.map.tileCenter(tx, ty);
    const e = game.spawnEnemy(Math.random() < 0.65 ? 'enemy_ironknight_001' : 'enemy_camxbow_001', c.x, c.y, br); if (e) { e.ronTroop = true; e.maxHp = Math.round(e.maxHp * RON_TROOP_HP); e.hp = e.maxHp; e.damage = Math.round(e.damage * RON_TROOP_DMG); } game.effects.burst(c.x, c.y, '#8a6a5a', 8); }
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
  fafRampage: { update(e, dt, world, ctx, spd) { const d = e.pd; d.n = d.n || 0; if (!d.sub) d.sub = {}; /* 이름이 rampage면 모드레드 등 공용 '폭주 돌진'을 덮어씀 → fafRampage */
    const keep = e.pd; e.pd = d.sub; const done = BOSS_PATTERNS.crawl.update(e, dt, world, ctx, spd); const sub = e.pd; e.pd = keep;
    if (!done) return false; if (sub.stop) return true;
    for (let i = 0; i < e.pat.bullets; i++) world.enemyShoot(e.x, e.y, i / e.pat.bullets * TAU + d.n * 0.3, 135, Math.round(e.damage * 0.7), i % 2 ? '#ffd84a' : '#9ae84a', 3);
    world.effects.ring(e.x, e.y, 40, '#ffd84a'); d.n++; if (d.n >= e.pat.times) return true; d.sub = {}; return false; } },
  // 궁극기 — 독무: 동굴 전체가 독 안개로 덮임 · 숨을 쉴 수 있는 작은 빈자리 몇 곳만 남음 (매번 자리가 바뀜)
  miasma: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'warn'; d.t = 0; d.k = 0; world.screenFlash = 0.2; world.flashColor = '120,220,80'; world.showBanner('독무', '독 안개를 피해 빈자리로!', '#9ae84a'); }
    if (d.st === 'warn' && !d.W) { const R = swordRoomRect(world), cs = []; let guard = 0;
      while (cs.length < P.safe && guard++ < 200) { const near = cs.length === 0; const x = near ? clamp(p.x + (Math.random() - 0.5) * 220, R.x0 + 30, R.x1 - 30) : R.x0 + 30 + Math.random() * (R.x1 - R.x0 - 60), y = near ? clamp(p.y + (Math.random() - 0.5) * 140, R.y0 + 30, R.y1 - 30) : R.y0 + 30 + Math.random() * (R.y1 - R.y0 - 60);
        if (overlapsSolid(x, y, 10, world.map) || (near && Math.hypot(x - p.x, y - p.y) < 70) || cs.some((c) => Math.hypot(c.x - x, c.y - y) < 90)) continue; cs.push({ x, y, r: P.radius }); }
      e.fafWarn = d.W = { kind: 'safe', circles: cs, rect: R, k: 0 }; world.zones.push(new MiasmaSafeMarks(e, d.W)); d.t = 0; SFX.play('heavy', 0.04); }
    if (d.st === 'warn') { e.fafWarn = d.W; d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { const W = d.W; d.W = null; e.fafWarn = null; d.k++; d.st = 'gap'; d.t = 0;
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

// ════════════════════════════════════════════
// [사용자 요청] ③ 명량 해협 (쌍룡검) — 보스전 패러다임: 조류와 철쇄
//  · 해협의 조류가 한쪽으로 세차게 흐르다가 잠깐 멎고 방향이 뒤집힘 — 나·적·적의 기함이 모두 떠밀림
//  · 기함은 '선단의 방진' 때문에 평소엔 피해 35%만 들어감
//  · 해협 가운데를 가로지르는 철쇄: 위·아래 권양기에서 E로 끌어올림 (6초) — 올라간 철쇄를 기함이 지나가면 걸려서
//    큰 피해 + 4.5초 동안 꼼짝 못 함 (그동안 방진 없이 온전한 피해) → 조류 방향을 보고 기함을 철쇄 쪽으로 끌어들여야 함
//  수치는 [제안] · 대사는 [임시]
// ════════════════════════════════════════════
const FLEET_ARMOR = 0.35, SNAG_DMG = 0.06, SNAG_STUN = 4.5, CHAIN_UP = 6, CHAIN_CD = 9, TIDE_PUSH = 62, TIDE_BOSS = 46, TIDE_SLACK = 2.5;
const MYEONGNYANG_INTRO_LINES = [ // [임시]
  '울음을 우는 좁은 바닷목. 안개 너머로 끝도 없는 망령 선단의 돛이 해협을 메운다.',
  '그 한가운데, 검은 물살을 두른 거대한 기함이 뱃머리를 돌린다.',
  '물살은 곧 뒤집힌다 — 바다 밑에 가라앉은 철쇄가 그때를 기다리고 있다.'
];
const MYEONGNYANG_WIN_LINES = [ // [임시]
  '철쇄에 걸린 기함이 물살에 휘말려 부서지고, 망령 선단의 돛이 하나둘 안개 속으로 사라진다.',
  '잔잔해진 바닷목, 부두 말뚝에 꽂혀 있던 검이 물빛을 받아 빛난다 — 쌍룡검.'
];
function myRoom(game) { return game.map.rooms.find((r) => r.type === 'boss'); }
class TideWinch { // 철쇄 권양기: 굵은 쇠사슬을 감은 나무 물레
  constructor(x, y, top) { this.x = x; this.y = y; this.top = top; this.radius = 22; }
  label(game) { const now = game.time; if (game.chainUntil > now) return `철쇄가 올라가 있다 (${Math.ceil(game.chainUntil - now)}초)`; if (game.chainCd > now) return `권양기를 다시 감는 중… (${Math.ceil(game.chainCd - now)}초)`; return '[E] 철쇄를 끌어올린다'; }
  get labelColor() { return '#bfe8ff'; }
  interact(game) { const now = game.time; if (game.chainUntil > now || game.chainCd > now) { game.effects.text(this.x, this.y - 30, '아직 감기지 않았다…', '#a8c0d0'); return; }
    game.chainUntil = now + CHAIN_UP; game.chainCd = now + CHAIN_UP + CHAIN_CD; game.addShake(0.25, 4); SFX.play('heavy', 0.06); SFX.play('gate', 0.25);
    game.effects.text(game.chainX, this.y + (this.top ? 30 : -30), '철쇄를 올려라!', '#bfe8ff', true);
    for (let i = 0; i < 24; i++) { const R = myRoom(game); if (!R) break; const yy = (R.y0 + 1) * TILE + Math.random() * (R.h - 2) * TILE; game.effects.part(game.chainX + randInt(-4, 4), yy, randInt(-30, 30), -40, { color: '#bfe8ff', life: 0.6, size: 2, size2: 0, drag: 2, grav: 120 }); } }
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0, up = game && game.chainUntil > t, spin = up ? t * 6 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 15, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x - 13, y - 2, 26, 9); ctx.fillStyle = '#6a5038'; ctx.fillRect(x - 13, y - 2, 26, 2); // 받침 나무
    ctx.fillStyle = '#5a4430'; ctx.fillRect(x - 11, y - 14, 3, 14); ctx.fillRect(x + 8, y - 14, 3, 14); // 기둥
    ctx.fillStyle = '#3a3a44'; ctx.fillRect(x - 8, y - 12, 16, 8); ctx.fillStyle = '#6a6a78'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 7 + i * 4, y - 11 + ((i + Math.floor(spin)) % 2), 3, 2); // 감긴 쇠사슬
    ctx.save(); ctx.translate(x, y - 8); ctx.rotate(spin); ctx.fillStyle = '#8a6a48'; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-1, -14, 2, 8); } ctx.restore(); // 손잡이 살
    const ready = game && !(game.chainCd > t); if (ready) { ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 5); ctx.fillStyle = '#bfe8ff'; ctx.fillRect(x - 1, y - 24, 2, 4); ctx.globalAlpha = 1; } }
}
class TideFlow { // 해협의 물살(바닥 위 흐르는 물결) + 철쇄 그림 — 보스방에만
  constructor(game) { this.map = game.map; this.alive = true; }
  update() { if (typeof game === 'undefined' || game.map !== this.map || !game.tide) this.alive = false; }
  render(ctx) { const G = game, T = G.tide, R = myRoom(G); if (!T || !R) return; const x0 = (R.x0 + 1) * TILE, x1 = (R.x0 + R.w - 1) * TILE, y0 = (R.y0 + 1) * TILE, y1 = (R.y0 + R.h - 1) * TILE, W = x1 - x0, t = G.time;
    ctx.save(); ctx.fillStyle = 'rgba(30,110,150,0.10)'; ctx.fillRect(x0, y0, W, y1 - y0);
    T.off = (T.off || 0) + T.dir * (20 + 90 * T.k) / 60;
    for (let i = 0; i < 70; i++) { const h1 = (i * 9301 + 49297) % 233280 / 233280, h2 = (i * 7919 + 1237) % 1000 / 1000, yy = y0 + 6 + h1 * (y1 - y0 - 12), len = 8 + h2 * 14 + 16 * T.k;
      let xx = x0 + (((h2 * W + T.off * (0.7 + h1 * 0.6)) % W) + W) % W; ctx.globalAlpha = 0.12 + 0.3 * T.k * (0.5 + h1 * 0.5); ctx.fillStyle = i % 3 ? '#8ad8f0' : '#e0f8ff';
      ctx.fillRect(Math.round(xx), Math.round(yy + Math.sin(t * 2 + i) * 1.5), Math.round(Math.min(len, x1 - xx)), 1); }
    if (T.st === 'slack') { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 8); ctx.fillStyle = '#ffd84a'; const nd = -T.dir; for (let k = 0; k < 6; k++) { const ax = x0 + W * (k + 0.5) / 6, ay = (y0 + y1) / 2 + (k % 2 ? 40 : -40); ctx.beginPath(); ctx.moveTo(ax + nd * 8, ay); ctx.lineTo(ax - nd * 4, ay - 6); ctx.lineTo(ax - nd * 4, ay + 6); ctx.fill(); } } // 다음 조류 방향
    const cx = G.chainX, up = G.chainUntil > t; // 철쇄
    if (up) { ctx.globalAlpha = 1; for (let yy = y0; yy < y1; yy += 6) { const sag = Math.sin((yy - y0) / (y1 - y0) * Math.PI) * 3 * T.dir * T.k; ctx.fillStyle = '#2a2a34'; ctx.fillRect(Math.round(cx + sag) - 3, yy, 6, 5); ctx.fillStyle = (yy / 6) % 2 ? '#8a8a9a' : '#5a5a6a'; ctx.fillRect(Math.round(cx + sag) - 2, yy + 1, 4, 3); }
      ctx.globalAlpha = 0.6; ctx.fillStyle = '#e0f8ff'; for (let k = 0; k < 8; k++) { const yy = y0 + ((t * 40 + k * 53) % (y1 - y0)); ctx.fillRect(Math.round(cx) - 5, Math.round(yy), 10, 1); } }
    else { ctx.globalAlpha = 0.28; ctx.fillStyle = '#1a2a34'; for (let yy = y0; yy < y1; yy += 8) ctx.fillRect(Math.round(cx) - 2, yy, 4, 4); } // 가라앉은 철쇄
    ctx.restore(); }
}
class FireBoat { // 화공선: 불붙은 작은 배가 물살을 타고 떠내려와 가까이 오면 터짐
  constructor(x, y, o) { Object.assign(this, o); this.x = x; this.y = y; this.t = 0; this.alive = true; this.half = 6; }
  update(dt) { const G = game, T = G.tide || { dir: 1, k: 0 }, p = G.player; this.t += dt; if (!p) { this.alive = false; return; }
    const vx = (T.st === 'slack' || T.k < 0.2 ? Math.sign(p.x - this.x) * this.speed * 0.6 : T.dir * (this.speed * 0.5 + TIDE_PUSH * T.k)), vy = clamp(p.y - this.y, -1, 1) * 22;
    const hit = moveAndCollide(this, vx * dt, vy * dt, G.map);
    if (Math.random() < 0.5) G.effects.part(this.x + randInt(-4, 4), this.y - 8, randInt(-10, 10), -40, { color: Math.random() < 0.5 ? '#ff8a3a' : '#ffd84a', life: 0.4, size: 2, size2: 0, add: true });
    if (hit.x || this.t > this.life || Math.hypot(p.x - this.x, p.y - this.y) < 22) { this.alive = false; G.hazards.push(new Hazard(this.x, this.y, { r: this.r, delay: 0.35, damage: this.damage, bullets: 6, color: '#ff8a3a' })); G.effects.burst(this.x, this.y, '#ff8a3a', 10); } }
  render(ctx) { const x = Math.round(this.x), y = Math.round(this.y), t = performance.now() / 1000;
    ctx.fillStyle = 'rgba(200,240,255,0.35)'; ctx.fillRect(x - 10, y + 4, 20, 1); ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(x + 7, y + 4); ctx.lineTo(x - 7, y + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(x - 1, y - 9, 2, 9);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const fx = x - 6 + i * 4, fh = 5 + Math.sin(t * 12 + i * 2) * 2; ctx.fillStyle = i % 2 ? '#ff8a3a' : '#ffd84a'; ctx.fillRect(fx - 1, Math.round(y - fh), 3, Math.round(fh)); } ctx.restore(); }
}
function myShipTroops(game, B, n, max) { const br = myRoom(game); let alive = game.enemies.filter((q) => q.alive && !q.def.boss).length, k = 0;
  for (let i = 0; i < n * 3 && k < n && alive < max; i++) { const side = Math.random() < 0.5 ? -1 : 1, x = B.x + randInt(-36, 36), y = B.y + side * randInt(30, 44); if (overlapsSolid(x, y, 8, game.map)) continue;
    const q = game.spawnEnemy(Math.random() < 0.6 ? 'enemy_drowned_001' : 'enemy_anchorwraith_001', x, y, br); if (!q) continue; q.myTroop = true; alive++; k++;
    game.effects.burst(x, y, '#7ad0ff', 8); for (let j = 0; j < 6; j++) game.effects.part(B.x + randInt(-20, 20), B.y - 8, (x - B.x) * 1.5, (y - B.y) * 1.5 - 60, { color: '#bfe8ff', life: 0.5, size: 2, size2: 0, drag: 2, grav: 160 }); } // 뱃전에서 뛰어내리는 물보라
  if (k) { B.shipFire = Math.max(B.shipFire || 0, 0.15); if (!game.myTroopTip) { game.myTroopTip = true; game.effects.text(B.x, B.y - 56, '망령 수병이 뛰어내린다!', '#7ad0ff', true); } }
  return k; }
TRIALS.myeongnyang = {
  id: 'myeongnyang', title: '명량 해협', color: '#7ad0ff', intro: '울음을 우는 바닷목에 망령 선단이 몰려온다', sword: 'treasure_twin_dragon', swordProp: 'pier', reward: 0, againReward: 300,
  confirm: ['[전설의 재현] 물살이 우는 좁은 바닷목 — 끝없는 망령 선단과 그 기함이 해협을 메우고 있습니다', '조류는 때때로 뒤집힙니다 · 권양기로 철쇄를 끌어올려 기함을 걸면 선단의 방진이 무너집니다'],
  again: '지거나 그만둬도 잃는 것은 없고, 언제든 웨일랜드에게서 다시 길을 들을 수 있습니다',
  winText: '쌍룡검을 손에 넣었습니다', winSub: '보구 쌍룡검 — 로비의 보구 보관대에서 장착할 수 있습니다', winLines: () => MYEONGNYANG_WIN_LINES, introLines: () => MYEONGNYANG_INTRO_LINES,
  world: 9,
  W: { name: '명량 해협', boss: 'boss_flagship', trial: true, rooms: 3, waves: 1, sanctum: false, deep: false, arena: [59, 25], mid: [21, 13],
    enemies: [['enemy_drowned_001', 3], ['enemy_eel_001', 2], ['enemy_gullghost_001', 1]],
    palette: { style: 'sunken', accent: '#7ad0ff', floor: ['#1a3c4c', '#1c4050'], corridor: ['#12303c', '#14323e'], wall: '#2a3a40', wallTop: '#3a4e56', wallFace: '#5a7078', faceLine: '#4a6068', deco: 'rgba(122,208,255,0.35)' } },
  kit: { hp: 130, rarity: ['legendary', 'epic'], lv: 3, buffs: 4 },
  setup(game) { const br = myRoom(game); if (!br) return; game.chainX = game.map.tileCenter(br.cx, br.cy).x; game.chainUntil = 0; game.chainCd = 0; game.myTip = false;
    game.tide = { dir: Math.random() < 0.5 ? 1 : -1, st: 'flow', t: 0, k: 0 };
    for (const top of [true, false]) { const c = game.map.tileCenter(br.cx + 2, top ? br.y0 + 2 : br.y0 + br.h - 3); game.props.push(new TideWinch(c.x, c.y, top)); }
    game.zones.push(new TideFlow(game)); },
  onKill(game, e) { if (e.def.flagship) { game.tide.k = 0; game.tide.st = 'calm'; for (const q of game.enemies) if (q !== e && q.alive) { q.alive = false; q.hp = 0; q.setState('DEAD'); q.rewardGiven = true; } } },
  tick(game, dt) { const B = game.enemies.find((e) => e.alive && e.def.flagship && e.state !== 'SPAWN' && e.state !== 'INTRO'), T = game.tide; if (!B || !T || T.st === 'calm') return;
    if (!game.myTip) { game.myTip = true; game.showBanner('조류와 철쇄', '물살이 뒤집히는 때를 보고, 권양기로 철쇄를 올려 기함을 걸어라', '#7ad0ff'); }
    const per = (B.phase || 1) >= 2 ? 11 : 14; T.t += dt;
    if (T.st === 'flow') { T.k = Math.min(1, T.t / 1.5); if (T.t >= per) { T.st = 'slack'; T.t = 0; game.effects.text(game.player.x, game.player.y - 40, '물살이 멎는다 — 곧 뒤집힌다!', '#ffd84a', true); SFX.play('gate', 0.15); } }
    else { T.k = Math.max(0, 1 - T.t / 1.0); if (T.t >= TIDE_SLACK) { T.st = 'flow'; T.t = 0; T.dir *= -1; game.addShake(0.2, 3); game.effects.text(game.player.x, game.player.y - 40, T.dir > 0 ? '조류 → 동쪽으로!' : '조류 ← 서쪽으로!', '#7ad0ff', true); } }
    if (T.st === 'flow' && (B.phase || 1) >= 2 && T.t > 4 && T.t < per - 2 && !T.rev && Math.random() < dt / 9) { T.rev = true; T.st = 'slack'; T.t = TIDE_SLACK - 0.6; game.effects.text(game.player.x, game.player.y - 40, '역조! — 물살이 갑자기 뒤집힌다', '#ff8a6a', true); game.addShake(0.3, 5); SFX.play('gate', 0.2); } /* [사용자 요청] 변칙: 2페이즈부터 예고 없이(0.6초) 물살이 뒤집힘 */
    if (T.st === 'flow' && T.t < dt * 2) T.rev = false;
    game.myTroopT = (game.myTroopT === undefined ? 5 : game.myTroopT) - dt; if (game.myTroopT <= 0 && !(B.tideSnagUntil > game.time)) { game.myTroopT = (B.phase || 1) >= 2 ? 6 : 8; myShipTroops(game, B, 2, 6); } /* [사용자 요청] 기함에서 망령 수병이 계속 뛰어내림 */
    for (const bl of game.enemyBullets) if (bl.myTide) bl.x += T.dir * T.k * TIDE_PUSH * 1.3 * dt; /* 물살탄: 조류에 휘어 흐름 */
    const now = game.time, push = T.dir * T.k * dt, p = game.player, br = myRoom(game);
    if (p && p.state !== 'DEAD' && game.activeRoom === br) moveAndCollide(p, push * TIDE_PUSH, 0, game.map);
    for (const e of game.enemies) if (e.alive && !e.def.boss && e.state !== 'DEAD') moveAndCollide(e, push * TIDE_PUSH * 0.7, 0, game.map);
    const snagged = B.tideSnagUntil > now; if (!snagged && B.state !== 'DEAD') moveAndCollide(B, push * TIDE_BOSS, 0, game.map);
    const side = Math.sign(B.x - game.chainX) || B.prevSide; // 철쇄에 걸림
    if (!snagged && !B.intangible && game.chainUntil > now && B.prevSide && side !== B.prevSide) {
      B.tideSnagUntil = now + SNAG_STUN; B.stunT = SNAG_STUN; game.chainUntil = 0; game.chainCd = now + CHAIN_CD + 3; B.x = game.chainX - side * 4;
      game.damageEnemy(B, { damage: B.maxHp * SNAG_DMG, mods: { attackBonus: 0, critChance: 0, critMultiplier: 1 }, knockback: 0, snag: true }, 0, 0);
      game.effects.text(B.x, B.y - 48, '철쇄에 걸렸다! — 방진 붕괴', '#bfe8ff', true); game.effects.burst(B.x, B.y, '#bfe8ff', 26); game.effects.rays(B.x, B.y, '#e0f8ff', 16, 80, 0.6);
      game.screenFlash = 0.3; game.flashColor = '190,232,255'; game.addShake(0.5, 8); game.hitStop && game.hitStop(0.12); SFX.play('excal', 0.2); SFX.play('heavy', 0.08); }
    B.prevSide = side; },
  hud(ctx, game) { const T = game.tide; if (!T) return; const y = 44, now = game.time, up = game.chainUntil > now, cd = game.chainCd > now;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 80, y, 160, 6); ctx.fillStyle = T.st === 'slack' ? '#ffd84a' : '#7ad0ff'; const w = Math.round(80 * T.k);
    if (T.dir > 0) ctx.fillRect(VIEW_W / 2, y, w, 6); else ctx.fillRect(VIEW_W / 2 - w, y, w, 6); ctx.fillStyle = '#e0f8ff'; ctx.fillRect(VIEW_W / 2, y - 1, 1, 8);
    hudText(ctx, T.st === 'slack' ? '물살이 멎음 — 곧 뒤집힘' : (T.dir > 0 ? '조류 ▶▶' : '◀◀ 조류'), VIEW_W / 2, y + 7, T.st === 'slack' ? '#ffd84a' : '#bfe8ff', 'center', 7);
    hudText(ctx, up ? `철쇄 올라감 ${Math.ceil(game.chainUntil - now)}초` : cd ? `권양기 감는 중 ${Math.ceil(game.chainCd - now)}초` : '철쇄 준비됨 — 권양기에서 E', VIEW_W / 2, y + 17, up ? '#bfe8ff' : cd ? '#8aa0b0' : '#e0f8ff', 'center', 7); }
};
SWORD_DUNGEONS.treasure_twin_dragon.trial = 'myeongnyang';

// ── 흑조의 기함 패턴
Object.assign(BOSS_PATTERNS, {
  broadside: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; // 현측 일제포격: 세로 줄 예고가 차례로 → 포탄이 줄을 따라 쏟아짐 (줄 사이 좁은 틈은 안전)
    if (!d.st || !d.lanes) { const R = swordRoomRect(world); d.st = 'warn'; d.t = 0; const dirS = Math.random() < 0.5 ? 1 : -1; d.lanes = []; for (let i = 0; i < P.lanes; i++) { const k = dirS > 0 ? i : P.lanes - 1 - i; d.lanes.push({ x: p.x + (k - (P.lanes - 1) / 2) * P.gap + (Math.random() - 0.5) * 6, delay: i * P.stagger, fired: false }); }
      e.shipWarn = d.W = { kind: 'lanesV', lanes: d.lanes, y0: R.y0, y1: R.y1, w: P.w, k: 0 }; e.shipFire = 0.6; world.effects.text(e.x, e.y - 52, '현측, 쏴라!', '#7ad0ff'); SFX.play('heavy', 0.04); }
    if (d.st === 'warn') { d.W.k = Math.min(1, d.t / (P.tele / spd)); let all = true;
      for (const L of d.lanes) { if (L.fired) continue; if (d.t < (P.tele + L.delay) / spd) { all = false; continue; } L.fired = true;
        world.eachTarget((q) => { if (Math.abs(q.x - L.x) < P.w + q.half * 0.5) world.damagePlayer(Math.round(e.damage * P.mult)); });
        for (let yy = d.W.y0; yy < d.W.y1; yy += 22) world.effects.burst(L.x + randInt(-3, 3), yy + randInt(-4, 4), Math.random() < 0.5 ? '#ffd84a' : '#e0f8ff', 3);
        world.addShake(0.12, 3); SFX.play('heavy', 0.03); }
      if (all) { e.shipWarn = null; d.st = 'rest'; d.t = 0; } return false; }
    return d.t >= 0.4 / spd; } },
  fireShips: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; // 화공선: 물살 위쪽에서 불붙은 배들이 떠내려옴
    if (!d.st) { d.st = 1; const R = swordRoomRect(world), T = world.tide || { dir: 1, st: 'flow' }, dir = T.st === 'slack' ? (p.x > (R.x0 + R.x1) / 2 ? 1 : -1) : T.dir; world.effects.text(e.x, e.y - 52, '화공선을 띄워라!', '#ff8a3a', true);
      for (let i = 0; i < P.count; i++) { const x = dir > 0 ? R.x0 + 10 : R.x1 - 10, y = clamp(p.y + (i - (P.count - 1) / 2) * 38 + randInt(-8, 8), R.y0 + 10, R.y1 - 10); world.zones.push(new FireBoat(x, y, { speed: P.speed, life: P.life, r: P.r, damage: e.damage })); } }
    return d.t >= 0.8 / spd; } },
  grapeshot: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.v = (d.v || 0) - dt; if (d.k === undefined) d.k = 0; // 산탄 포격: 부채꼴로 산탄을 연달아
    if (d.k < P.volleys && d.v <= 0) { d.v = P.interval / spd; d.k++; const a0 = Math.atan2(p.y - e.y, p.x - e.x); e.shipFire = 0.3; SFX.play('heavy', 0.03);
      for (let i = 0; i < P.count; i++) world.enemyShoot(e.x + Math.cos(a0) * 30, e.y - 4, a0 + (i / (P.count - 1) - 0.5) * P.arc + (Math.random() - 0.5) * 0.05, P.speed * (0.9 + Math.random() * 0.2), Math.round(e.damage * 0.75), i % 2 ? '#e0f8ff' : '#7ad0ff', 3); }
    return d.k >= P.volleys && d.v <= 0; } },
  boarding: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; // 도선하라: 기함에서 망령 수병이 뛰어내림
    if (!d.st) { d.st = 1; world.effects.text(e.x, e.y - 52, '도선하라!', '#7ad0ff', true); myShipTroops(world, e, P.count, P.max); }
    return d.t >= 0.7 / spd; } },
  ram: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.n = d.n || 0; // 충각 돌격: 뱃머리 충각으로 들이받음 (물살을 타면 더 빠름)
    if (!d.st) { d.st = 'warn'; d.t = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); d.len = Math.min(P.len, (typeof beamLength === 'function' ? beamLength(e, d.ang, world.map) : 400) - 10); e.shipWarn = d.W = { kind: 'path', ang: d.ang, len: d.len, w: P.w, k: 0 }; }
    if (d.st === 'warn') { d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'go'; d.t = 0; d.went = 0; e.shipWarn = null; e.hits = null; SFX.play('heavy', 0.05); } return false; }
    if (d.st === 'go') { const T = world.tide || { dir: 0, k: 0 }, boost = 1 + 0.35 * T.k * Math.cos(d.ang) * T.dir, mv = P.speed * boost * spd * dt, x0 = e.x, y0 = e.y, hit = moveAndCollide(e, Math.cos(d.ang) * mv, Math.sin(d.ang) * mv, world.map); d.went += mv;
      world.eachTarget((q) => { if (segmentCircleHit(x0, y0, e.x, e.y, q.x, q.y, P.w + q.half) >= 0) world.hitOnce(e, 'hits', q, () => world.damagePlayer(Math.round(e.damage * P.mult))); });
      if (Math.random() < 0.9) world.effects.part(e.x - Math.cos(d.ang) * 30, e.y + 6, randInt(-30, 30), -30, { color: '#e0f8ff', life: 0.5, size: 2, size2: 0, drag: 2, grav: 80 });
      if (hit.x || hit.y || d.went >= d.len) { const wall = hit.x || hit.y; world.addShake(wall ? 0.35 : 0.15, wall ? 6 : 3);
        if (wall) { world.effects.ring(e.x, e.y, 46, '#7ad0ff'); for (let i = 0; i < P.bullets; i++) world.enemyShoot(e.x, e.y, i / P.bullets * TAU, 130, Math.round(e.damage * 0.7), '#7ad0ff', 4); }
        d.n++; if (d.n >= P.times) return true; d.st = null; d.t = 0; } return false; }
    return true; } },
  whirlpool: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; // 회오리 물살: 발밑에 소용돌이 → 가운데로 빨아들이며 나선 물탄
    if (!d.st) { const R = swordRoomRect(world); d.st = 'warn'; d.t = 0; d.cx = clamp(p.x, R.x0 + 40, R.x1 - 40); d.cy = clamp(p.y, R.y0 + 40, R.y1 - 40); d.a = 0; d.shot = 0; d.hurt = 0; e.shipWarn = d.W = { kind: 'vortex', x: d.cx, y: d.cy, r: P.r, k: 0 }; world.effects.text(d.cx, d.cy - 30, '소용돌이!', '#7ad0ff', true); }
    if (d.st === 'warn') { d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'spin'; d.t = 0; d.W.go = true; SFX.play('gate', 0.15); } return false; }
    if (d.st === 'spin') { d.W.k = 1; d.a += 2.4 * spd * dt; d.shot -= dt; d.hurt -= dt;
      world.eachTarget((q) => { const dx = d.cx - q.x, dy = d.cy - q.y, dd = Math.hypot(dx, dy) || 1; if (dd < P.r * 1.6 && q === world.player) moveAndCollide(q, dx / dd * P.pull * spd * dt, dy / dd * P.pull * spd * dt, world.map); if (dd < 18 && d.hurt <= 0) { d.hurt = 0.5; world.damagePlayer(Math.round(e.damage * 0.8)); } });
      while (d.shot <= 0) { d.shot += P.interval / spd; for (let i = 0; i < P.arms; i++) world.enemyShoot(d.cx, d.cy, d.a + i / P.arms * TAU, 95, Math.round(e.damage * 0.65), '#bfe8ff', 3); }
      if (d.t >= P.duration / spd) { e.shipWarn = null; return true; } return false; }
    return true; } },
  fleetBarrage: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; // 궁극기 — 망령 선단 일제포격: 해협을 가로로 덮는 포격 띠가 위(아래)부터 차례로
    if (!d.st) { const R = swordRoomRect(world), down = Math.random() < 0.5, H = (R.y1 - R.y0) / P.rows; d.st = 'go'; d.t = 0; d.rows = []; for (let i = 0; i < P.rows; i++) { const k = down ? i : P.rows - 1 - i; d.rows.push({ y: R.y0 + H * (k + 0.5), h: H * P.fill / 2, delay: i * P.stagger, fired: false }); }
      e.shipWarn = d.W = { kind: 'rows', rows: d.rows, x0: R.x0, x1: R.x1, tele: P.tele, t: 0 }; world.screenFlash = 0.25; world.flashColor = '122,208,255'; world.showBanner('망령 선단 일제포격', '해협을 덮는 포격 — 터진 줄로 빠져나가라', '#7ad0ff'); SFX.play('boss', 0.1);
      const T = world.tide || { dir: 1 }; for (let i = 0; i < P.boats; i++) { const x = T.dir > 0 ? R.x0 + 10 : R.x1 - 10, y = R.y0 + 20 + Math.random() * (R.y1 - R.y0 - 40); world.zones.push(new FireBoat(x, y, { speed: 60, life: 8, r: 30, damage: e.damage })); } }
    d.W.t = d.t * spd; let all = true;
    for (const L of d.rows) { if (L.fired) continue; if (d.t < (P.tele + L.delay) / spd) { all = false; continue; } L.fired = true; L.boom = d.t;
      world.eachTarget((q) => { if (Math.abs(q.y - L.y) < L.h + q.half * 0.5) world.damagePlayer(Math.round(e.damage * P.mult)); });
      for (let xx = d.W.x0; xx < d.W.x1; xx += 26) world.effects.burst(xx + randInt(-4, 4), L.y + randInt(-4, 4), Math.random() < 0.5 ? '#ffd84a' : '#e0f8ff', 3); world.addShake(0.2, 4); SFX.play('heavy', 0.04); }
    if (all && d.t >= (P.tele + d.rows[d.rows.length - 1].delay + 0.6) / spd) { e.shipWarn = null; return true; } return false; } }
});
function drawFlagshipWarn(ctx, e) { const W = e.shipWarn; ctx.save();
  if (W && W.kind === 'lanesV' && W.safe) { ctx.globalAlpha = 0.9; ctx.strokeStyle = '#9fe89f'; ctx.setLineDash([3, 3]); for (const L of W.safe) ctx.strokeRect(Math.round(L.x) - 5, W.y0, 10, W.y1 - W.y0); ctx.setLineDash([]); } // 속임수: 원래 줄 한가운데는 안전
  if (W && W.kind === 'lanesV') for (const L of W.lanes) { if (L.fired) continue; ctx.globalAlpha = 0.14 + 0.32 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(L.x - W.w, W.y0, W.w * 2, W.y1 - W.y0); ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(L.x) - 1, W.y0, 2, Math.round((W.y1 - W.y0) * W.k)); }
  if (W && W.kind === 'path') { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(W.ang); ctx.globalAlpha = 0.16 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(0, -W.w, W.len, W.w * 2); ctx.globalAlpha = 0.9; ctx.fillStyle = '#7ad0ff'; ctx.fillRect(0, -1, W.len * W.k, 2); ctx.restore(); }
  if (W && W.kind === 'vortex') { const t = performance.now() / 1000; ctx.globalAlpha = W.go ? 0.35 : 0.12 + 0.3 * W.k; ctx.strokeStyle = '#7ad0ff'; ctx.lineWidth = 1; for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let a = 0; a < TAU * 1.5; a += 0.2) { const r = W.r * a / (TAU * 1.5), aa = a + t * (W.go ? 4 : 1) + i * Math.PI / 2; ctx.lineTo(W.x + Math.cos(aa) * r, W.y + Math.sin(aa) * r * 0.7); } ctx.stroke(); }
    ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(W.x, W.y, 18, 0, TAU); ctx.stroke(); }
  if (W && W.kind === 'rows') for (const L of W.rows) { if (L.fired) continue; const k = clamp((W.t - L.delay) / W.tele, 0, 1); ctx.globalAlpha = 0.08 + 0.34 * k; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(W.x0, L.y - L.h, W.x1 - W.x0, L.h * 2); if (k > 0) { ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd84a'; ctx.fillRect(W.x0, Math.round(L.y) - 1, Math.round((W.x1 - W.x0) * k), 2); } }
  if (e.tideSnagUntil > (typeof game !== 'undefined' ? game.time : 0) && e.state !== 'DEAD') { const t = performance.now() / 1000; for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; ctx.globalAlpha = 1; ctx.fillStyle = '#bfe8ff'; ctx.fillRect(Math.round(e.x + Math.cos(a) * 20) - 1, Math.round(e.y - 52 + Math.sin(a) * 4) - 1, 3, 3); } hudText(ctx, '방진 붕괴!', e.x, e.y - 64, '#bfe8ff', 'center', 8); }
  ctx.restore(); ctx.globalAlpha = 1; }
// ── 흑조의 기함 그림: 망령 선단의 거대한 전선 — 검게 썩은 선체·노·포문·충각, 찢어진 돛 두 장(조류 쪽으로 부풂), 녹빛 망령 등불
//  포를 쏠 때 포문 섬광, 철쇄에 걸리면 사슬이 감기고 기울어짐, 쓰러지면 가라앉음
function drawFlagship(ctx, e) {
  const t = performance.now() / 1000, dead = e.state === 'DEAD', fade = (dead ? Math.max(0, 1 - e.stateTime / 2.2) : 1) * (e.ghostAlpha === undefined || dead ? 1 : e.ghostAlpha); if (fade <= 0) return;
  const G = typeof game !== 'undefined' ? game : null, p = (G && G.player) || { x: e.x + 1 }, T = (G && G.tide) || { dir: 1, k: 0 }, snag = e.tideSnagUntil > (G ? G.time : 0);
  const face = p.x >= e.x ? 1 : -1, wind = T.dir * face * (0.3 + 0.7 * T.k), enr = (e.phase || 1) >= 3, fire = e.shipFire > 0; if (e.shipFire > 0) e.shipFire -= 1 / 60;
  const SC = 1.1, x = Math.round(e.x), y = Math.round(e.y), bob = Math.sin(t * 1.6) * 1.2, roll = snag ? 0.07 * Math.sin(t * 9) + 0.05 : Math.sin(t * 1.3) * 0.02;
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y);
  // 물결·항적 (배 아래)
  ctx.fillStyle = 'rgba(0,20,30,0.35)'; ctx.beginPath(); ctx.ellipse(0, 12, 66, 11, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(224,248,255,0.55)'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; ctx.globalAlpha = fade * (1 - u) * 0.7; ctx.beginPath(); ctx.ellipse(0, 12, 58 + u * 22, 8 + u * 5, 0, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = fade;
  if (dead) { ctx.translate(0, e.stateTime * 12); ctx.rotate(e.stateTime * 0.12 * face); }
  ctx.scale(SC * face, SC); ctx.translate(0, bob); ctx.rotate(roll);
  if (!snag && !dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * (0.16 + 0.06 * Math.sin(t * 2)); const g = ctx.createRadialGradient(0, -10, 10, 0, -10, 70); g.addColorStop(0, '#3ac8a0'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -10, 72, 40, 0, 0, TAU); ctx.fill(); ctx.restore(); } // 선단의 방진 (녹빛 기운)
  // 노 (흔들리며 물을 젓는)
  ctx.strokeStyle = '#5a4430'; ctx.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const ox = -30 + i * 10, a = Math.sin(t * 3 + i * 0.5) * 0.35; ctx.beginPath(); ctx.moveTo(ox, 4); ctx.lineTo(ox + Math.sin(a) * 10, 18); ctx.stroke(); } ctx.lineWidth = 1;
  // 돛대·돛 (뒤 돛대 먼저)
  const sail = (mx, top, bot, wdt, col) => { ctx.fillStyle = '#4a3624'; ctx.fillRect(mx - 1.5, top - 6, 3, bot - top + 14); ctx.fillStyle = '#3a2a1c'; ctx.fillRect(mx - wdt / 2 - 2, top, wdt + 4, 2); ctx.fillRect(mx - wdt / 2 - 1, bot, wdt + 2, 2);
    const bl = wind * 9; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(mx - wdt / 2, top + 2); ctx.quadraticCurveTo(mx - wdt / 2 + bl, (top + bot) / 2, mx - wdt / 2 + 2, bot); ctx.lineTo(mx + wdt / 2 - 3, bot); ctx.lineTo(mx + wdt / 2 - 1, bot - 4); ctx.quadraticCurveTo(mx + wdt / 2 + bl, (top + bot) / 2, mx + wdt / 2, top + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,10,0.7)'; for (let k = 1; k < 5; k++) { const yy = top + (bot - top) * k / 5; ctx.beginPath(); ctx.moveTo(mx - wdt / 2 + bl * 0.6, yy); ctx.lineTo(mx + wdt / 2 + bl * 0.6, yy); ctx.stroke(); } // 돛살
    ctx.fillStyle = 'rgba(8,10,14,0.9)'; ctx.beginPath(); ctx.arc(mx - wdt * 0.15 + bl * 0.5, top + (bot - top) * 0.35, 3, 0, TAU); ctx.fill(); ctx.fillRect(Math.round(mx + wdt * 0.2 + bl * 0.4), Math.round(top + (bot - top) * 0.62), 4, 3); // 찢어진 구멍
    ctx.fillStyle = col; for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(mx - wdt / 2 + 3 + k * wdt / 4), bot + 2, 2, 2 + ((k + Math.floor(t * 4)) % 2)); }; // 너덜너덜한 끝
  sail(-22, -58, -16, 30, '#4a4452'); sail(8, -76, -14, 40, '#5a5262');
  ctx.save(); ctx.translate(8, -82); const fl = Math.sin(t * 6); ctx.fillStyle = '#121016'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-wind * 0 - 14 * face * 0 - 14, 2 + fl); ctx.lineTo(-11, 5 + fl); ctx.lineTo(-15, 8 + fl * 1.4); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill(); ctx.restore(); // 깃발
  // 선체
  ctx.fillStyle = '#20160f'; ctx.beginPath(); ctx.moveTo(-52, -24); ctx.lineTo(-36, -24); ctx.lineTo(-34, -9); ctx.lineTo(42, -9); ctx.lineTo(56, -18); ctx.lineTo(50, 2); ctx.lineTo(36, 12); ctx.lineTo(-34, 12); ctx.lineTo(-50, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e2016'; ctx.beginPath(); ctx.moveTo(-50, -20); ctx.lineTo(-37, -20); ctx.lineTo(-35, -6); ctx.lineTo(43, -6); ctx.lineTo(53, -13); ctx.lineTo(48, 1); ctx.lineTo(35, 9); ctx.lineTo(-33, 9); ctx.lineTo(-47, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4030'; ctx.fillRect(-35, -9, 77, 2); ctx.fillStyle = '#3e2c1e'; for (const yy of [-1, 4]) ctx.fillRect(-44, yy, 90, 1); // 뱃전·널판
  ctx.fillStyle = '#16241e'; ctx.fillRect(-36, 9, 72, 3); ctx.fillStyle = '#2a4a3a'; for (let i = 0; i < 9; i++) ctx.fillRect(-34 + i * 8, 11, 2, 2 + (i % 3)); // 물이끼
  for (let i = 0; i < 6; i++) { const px = -26 + i * 12; ctx.fillStyle = '#0c0806'; ctx.fillRect(px - 2, -5, 5, 4); ctx.fillStyle = '#4a4a56'; ctx.fillRect(px - 1, -4, 3, 2); // 포문
    if (fire) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = i % 2 ? '#ffd84a' : '#fff4c0'; ctx.fillRect(px - 3, -7 + Math.random() * 2, 7, 6); ctx.restore(); } }
  ctx.fillStyle = '#6a6a78'; ctx.beginPath(); ctx.moveTo(55, -19); ctx.lineTo(68, -14); ctx.lineTo(54, -9); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#9a9aa8'; ctx.fillRect(56, -16, 8, 1); // 충각
  ctx.fillStyle = '#3a2a1e'; ctx.fillRect(-52, -34, 18, 12); ctx.fillStyle = '#2a1e14'; ctx.fillRect(-54, -36, 22, 3); // 고물 누각
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = 0.7 + 0.3 * Math.sin(t * 5); ctx.fillStyle = '#7affc8'; ctx.globalAlpha = fade * lg; ctx.fillRect(-49, -30, 3, 3); ctx.fillRect(-43, -30, 3, 3); ctx.fillRect(-49, -25, 3, 2); // 누각 창의 망령 불빛
  for (const [lx, ly] of [[-44, -42], [48, -26]]) { ctx.fillStyle = '#3affa8'; ctx.globalAlpha = fade * 0.3 * lg; ctx.beginPath(); ctx.arc(lx, ly, 7, 0, TAU); ctx.fill(); ctx.globalAlpha = fade; ctx.fillStyle = '#c8fff0'; ctx.fillRect(lx - 1, ly - 2, 3, 4); } ctx.restore(); // 등불
  ctx.strokeStyle = '#3a2a1e'; ctx.beginPath(); ctx.moveTo(-44, -36); ctx.lineTo(-44, -42); ctx.moveTo(48, -18); ctx.lineTo(48, -26); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,70,50,0.8)'; ctx.beginPath(); ctx.moveTo(8, -80); ctx.lineTo(54, -16); ctx.moveTo(8, -80); ctx.lineTo(-36, -22); ctx.moveTo(-22, -62); ctx.lineTo(-48, -34); ctx.stroke(); // 밧줄
  if (enr && !dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const fx = -28 + i * 14, fh = 6 + Math.sin(t * 11 + i * 1.7) * 3; ctx.fillStyle = i % 2 ? '#3affa8' : '#a8ffe0'; ctx.globalAlpha = fade * 0.8; ctx.fillRect(fx - 1, -9 - fh, 3, fh); } ctx.restore(); } // 마지막 페이즈: 갑판에 망령불
  if (snag) { ctx.fillStyle = '#5a5a6a'; for (let i = 0; i < 12; i++) { const u = i / 11; ctx.fillRect(Math.round(-30 + u * 64) - 2, Math.round(-12 + u * 22) - 1, 4, 3); ctx.fillRect(Math.round(30 - u * 60) - 2, Math.round(-14 + u * 24) - 1, 4, 3); } ctx.fillStyle = '#9a9aaa'; ctx.fillRect(-2, -2, 4, 3); } // 감긴 철쇄
  ctx.restore(); ctx.globalAlpha = 1;
  if (dead && Math.random() < 0.5 && G) G.effects.part(e.x + randInt(-50, 50), e.y + 8, randInt(-10, 10), -30, { color: '#e0f8ff', life: 0.6, size: 2, size2: 0, drag: 2 }); // 가라앉는 거품
}

// ── [사용자 요청] 명량 해협 변칙 패턴
class PhantomShip { // 유령 선단: 반투명한 기함의 환영 — 차례로 불을 뿜고, 그중 하나에서 진짜 기함이 나타남
  constructor(x, y, o) { Object.assign(this, o); this.x = x; this.y = y; this.alive = true; this.arm = 0; this.fired = false; this.fx = { x, y, state: 'CHASE', stateTime: 0, phase: o.phase, ghostAlpha: 0.5, shipFire: 0 }; }
  update() { if (this.done && this.done()) this.alive = false; }
  render(ctx) { const f = this.fx; f.ghostAlpha = this.fired ? Math.max(0.15, f.ghostAlpha - 0.015) : 0.68 + 0.12 * Math.sin(performance.now() / 150); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18; ctx.fillStyle = '#bfe8ff'; ctx.beginPath(); ctx.ellipse(this.x, this.y - 20, 70, 44, 0, 0, TAU); ctx.fill(); ctx.restore(); drawFlagship(ctx, f);
    if (this.arm > 0 && !this.fired) { ctx.save(); ctx.globalAlpha = 0.35 + 0.6 * this.arm; ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.x, this.y, 70 - 40 * this.arm, 0, TAU); ctx.stroke(); ctx.globalAlpha = 0.15 * this.arm; ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(this.x, this.y, 30, 0, TAU); ctx.fill(); ctx.restore(); } }
}
Object.assign(BOSS_PATTERNS, {
  // 허허실실 포격: 세로 포격 줄을 예고했다가 — 절반 확률로 중간에 '속임수!' 하고 줄 사이 틈이 포격 자리로 뒤바뀜 (원래 줄 한가운데가 안전)
  feintBroadside: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st || !d.lanes) { const R = swordRoomRect(world); d.st = 'warn'; d.t = 0; d.feint = Math.random() < 0.55; d.lanes = []; for (let i = 0; i < P.lanes; i++) d.lanes.push({ x: p.x + (i - (P.lanes - 1) / 2) * P.gap + (d.feint ? 0 : (Math.random() - 0.5) * 6), delay: 0, fired: false });
      e.shipWarn = d.W = { kind: 'lanesV', lanes: d.lanes, safe: null, y0: R.y0, y1: R.y1, w: P.w, k: 0 }; world.effects.text(e.x, e.y - 52, '현측, 쏴라!', '#7ad0ff'); SFX.play('heavy', 0.04); }
    if (d.st === 'warn') { d.W.k = Math.min(1, d.t / (P.tele / spd));
      if (d.feint && !d.flipped && d.t >= P.tele * P.flipAt / spd) { d.flipped = true; const g = []; for (let i = 0; i <= d.lanes.length; i++) { const a = d.lanes[Math.max(0, i - 1)].x, b = d.lanes[Math.min(d.lanes.length - 1, i)].x; g.push({ x: i === 0 ? a - P.gap / 2 : i === d.lanes.length ? b + P.gap / 2 : (a + b) / 2, delay: 0, fired: false }); }
        d.W.safe = d.lanes; d.lanes = g; d.W.lanes = g; d.W.w = P.w2; world.effects.text(p.x, p.y - 36, '속임수! — 포구가 돌아간다', '#ff8a6a', true); SFX.play('gate', 0.2); world.addShake(0.15, 3); }
      if (d.t >= P.tele / spd) { const w = d.flipped ? P.w2 : P.w; for (const L of d.lanes) { L.fired = true; world.eachTarget((q) => { if (Math.abs(q.x - L.x) < w + q.half * 0.5) world.hitOnce(e, 'feintHit', q, () => world.damagePlayer(Math.round(e.damage * P.mult))); });
          for (let yy = d.W.y0; yy < d.W.y1; yy += 22) world.effects.burst(L.x + randInt(-3, 3), yy + randInt(-4, 4), Math.random() < 0.5 ? '#ffd84a' : '#e0f8ff', 3); }
        e.feintHit = null; e.shipFire = 0.5; world.addShake(0.3, 5); SFX.play('heavy', 0.06); e.shipWarn = null; d.st = 'rest'; d.t = 0; } return false; }
    return d.t >= 0.5 / spd; } },
  // 물살 포격: 느린 포탄을 흩뿌림 — 조류에 실려 휘어 흐르므로 처음 겨눈 방향과 다른 곳으로 날아옴
  driftShot: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.v = (d.v || 0) - dt; if (d.k === undefined) { d.k = 0; world.effects.text(e.x, e.y - 52, '물살에 실어라!', '#7ad0ff'); }
    if (d.k < P.volleys && d.v <= 0) { d.v = P.interval / spd; d.k++; const T = world.tide || { dir: 0, k: 0 }, lead = -T.dir * T.k * 40; const a0 = Math.atan2(p.y - e.y, p.x + lead - e.x); e.shipFire = 0.3; SFX.play('heavy', 0.03);
      for (let i = 0; i < P.count; i++) { world.enemyShoot(e.x, e.y - 4, a0 + (i / (P.count - 1) - 0.5) * P.arc + (Math.random() - 0.5) * 0.1, P.speed * (0.85 + Math.random() * 0.3), Math.round(e.damage * 0.75), '#5ab8e8', 5); const bl = world.enemyBullets[world.enemyBullets.length - 1]; if (bl) bl.myTide = true; } }
    return d.k >= P.volleys && d.t >= 0.5 / spd; } },
  // 유령 선단: 기함이 안개 속으로 사라지고 환영 배 여러 척이 나타나 차례로(순서 무작위) 포를 쏨 — 마지막에 그중 한 척에서 진짜가 나타남
  phantomFleet: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'vanish'; d.t = 0; world.effects.text(e.x, e.y - 52, '안개 속으로…', '#bfe8ff', true); SFX.play('gate', 0.15); }
    if (d.st === 'vanish') { e.ghostAlpha = Math.max(0.05, 1 - d.t / (0.5 / spd)); if (d.t < 0.5 / spd) return false;
      e.intangible = true; const R = swordRoomRect(world); d.ships = []; let guard = 0;
      while (d.ships.length < P.count && guard++ < 300) { const x = R.x0 + 60 + Math.random() * (R.x1 - R.x0 - 120), y = R.y0 + 50 + Math.random() * (R.y1 - R.y0 - 100); if (Math.hypot(x - p.x, y - p.y) < 110 || d.ships.some((q) => Math.hypot(q.x - x, q.y - y) < 120) || overlapsSolid(x, y, 16, world.map)) continue;
        const S = new PhantomShip(x, y, { phase: e.phase, done: () => d.over || !e.alive }); d.ships.push(S); world.zones.push(S); }
      d.order = d.ships.slice().sort(() => Math.random() - 0.5); d.real = d.order[d.order.length - 1]; d.st = 'fleet'; d.t = 0; return false; }
    if (d.st === 'fleet') { let all = true;
      d.order.forEach((S, i) => { const t0 = i * P.gap / spd; if (S.fired) return; all = false; if (d.t < t0) return; S.arm = Math.min(1, (d.t - t0) / (P.tele / spd)); if (S.arm < 1) return; S.fired = true; S.fx.shipFire = 0.4;
        for (let k = 0; k < P.bullets; k++) world.enemyShoot(S.x, S.y, k / P.bullets * TAU + i * 0.2, 120, Math.round(e.damage * 0.7), '#bfe8ff', 3);
        const a = Math.atan2(p.y - S.y, p.x - S.x); for (let k = -1; k <= 1; k++) world.enemyShoot(S.x, S.y, a + k * 0.14, 180, Math.round(e.damage * 0.8), '#ff8a6a', 4); world.effects.ring(S.x, S.y, 40, '#bfe8ff'); world.addShake(0.15, 3); SFX.play('heavy', 0.04); });
      if (all && d.t >= (d.order.length * P.gap + 0.3) / spd) { const S = d.real; e.x = S.x; e.y = S.y; e.prevSide = Math.sign(e.x - (world.chainX || e.x)); d.st = 'appear'; d.t = 0; d.over = true; world.effects.burst(e.x, e.y, '#bfe8ff', 24); world.effects.text(e.x, e.y - 56, '진짜 기함!', '#ffd84a', true); } return false; }
    if (d.st === 'appear') { e.ghostAlpha = Math.min(1, d.t / (0.4 / spd)); if (d.t >= 0.4 / spd) { e.ghostAlpha = undefined; e.intangible = false; return true; } return false; }
    return true; } }
});

// ════════════════════════════════════════════
// [사용자 요청] ④ 요도의 대장간 (무라마사) — 보스전 패러다임: 저주 관리
//  · 요도에 홀린 검귀는 '피에 굶주린 칼날'만 받아들임 — 내 저주(0~100)가 높을수록 들어가는 피해가 커짐 (0: 25% … 100: 115%)
//  · 저주는 대장간의 요기 속에 있기만 해도 조금씩, 검귀를 벨수록 크게 차오르고, 검귀의 '저주 베기'에 맞아도 차오름
//  · 100에 닿으면 요도에 잠식 — 최대 체력 18%를 잃고 저주가 35로 떨어짐
//  · 양옆의 담금질 물통(E)에서 저주를 씻어낼 수 있음 (0으로 + 체력 조금, 통마다 14초 재사용) → 위험선 바로 아래를 오래 유지하는 것이 핵심
//  수치는 [제안] · 대사는 [임시]
// ════════════════════════════════════════════
const YODO_MIN = 0.25, YODO_SPAN = 0.9, YODO_PASSIVE = 1.2, YODO_HIT = 3, YODO_BURST = 0.18, YODO_AFTER = 35, QUENCH_CD = 14;
const YODO_INTRO_LINES = [ // [임시]
  '꺼지지 않는 화로가 붉게 숨 쉬는 대장간. 벽마다 걸린 칼들이 피 냄새에 떨고 있다.',
  '모루 앞에서 갑옷 하나가 일어선다 — 속은 비어 있고, 손에 쥔 칼만이 살아 있다.',
  '「…베어라. 더, 더 베어라. 피를 머금을수록 나는 날카로워진다.」'
];
const YODO_WIN_LINES = [ // [임시]
  '빈 갑옷이 무너지고, 화로의 불이 조용히 잦아든다.',
  '모루 위에 남은 한 자루의 칼 — 여전히 피를 원하는 듯 희미하게 운다. 무라마사.'
];
function yodoFlip(game) { return game.yodoFlipUntil > game.time; }
function yodoMult(game) { const c = Math.min(100, game.yodo || 0) / 100; return YODO_MIN + YODO_SPAN * (yodoFlip(game) ? 1 - c : c); } /* 혈류 역전 중엔 반대로 */
function yodoCurse(game, amt) { if (game.yodo === undefined) return; game.yodo = Math.min(100, game.yodo + amt); }
class QuenchTrough { // 담금질 물통: 김이 오르는 나무 물통 — 저주를 씻어냄
  constructor(x, y) { this.x = x; this.y = y; this.radius = 22; this.cd = 0; }
  label(game) { return this.cd > game.time ? `물이 아직 끓는다… (${Math.ceil(this.cd - game.time)}초)` : `[E] 칼을 담금질해 저주를 씻는다 (저주 ${Math.round(game.yodo || 0)})`; }
  get labelColor() { return '#bfe8ff'; }
  interact(game) { if (this.cd > game.time) { game.effects.text(this.x, this.y - 30, '물이 아직 끓는다…', '#a8c0d0'); return; } const p = game.player; if (!p) return;
    this.cd = game.time + QUENCH_CD; const was = Math.round(game.yodo || 0); game.yodo = 0; p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.06));
    game.effects.text(this.x, this.y - 32, `치이익— 저주 ${was} → 0`, '#bfe8ff', true); for (let i = 0; i < 26; i++) game.effects.part(this.x + randInt(-10, 10), this.y - 6, randInt(-30, 30), -60 - Math.random() * 60, { color: '#e8f4ff', life: 0.9, size: 3, size2: 0, drag: 1.5 });
    SFX.play('gate', 0.2); game.addShake(0.15, 2); }
  render(ctx, game) { const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0, ready = !(this.cd > t);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 16, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a3020'; ctx.fillRect(x - 13, y - 6, 26, 14); ctx.fillStyle = '#6a4630'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 12 + i * 7, y - 6, 1, 14); ctx.fillStyle = '#3a3a44'; ctx.fillRect(x - 14, y - 3, 28, 2); ctx.fillRect(x - 14, y + 4, 28, 2); // 통·쇠테
    ctx.fillStyle = ready ? '#3a7aa0' : '#6a4a3a'; ctx.fillRect(x - 11, y - 7, 22, 3); ctx.fillStyle = ready ? '#8ad0f0' : '#a06a4a'; ctx.fillRect(x - 8, y - 7, 6, 1); // 물
    if (Math.random() < (ready ? 0.15 : 0.35) && game) game.effects.part(x + randInt(-8, 8), y - 9, randInt(-6, 6), -24, { color: ready ? '#e8f4ff' : '#c8a090', life: 0.8, size: 2, size2: 0, drag: 1 }); }
}
class YodoAura { // 저주가 오를수록 내 몸에서 붉은 요기가 피어오름 (+ 위험선 근처에서 깜박임)
  constructor(game) { this.map = game.map; this.alive = true; }
  update() { if (typeof game === 'undefined' || game.map !== this.map || game.yodo === undefined) this.alive = false; }
  render() {}
  renderTop(ctx) { const G = game, p = G.player, c = G.yodo || 0; if (!p || c < 10 || p.state === 'DEAD') return; const t = performance.now() / 1000, k = c / 100, danger = c >= 85;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (0.15 + 0.35 * k) * (danger ? 0.6 + 0.4 * Math.sin(t * 14) : 1); const g = ctx.createRadialGradient(p.x, p.y - 6, 2, p.x, p.y - 6, 14 + 10 * k); g.addColorStop(0, '#ff3a3a'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y - 6, 14 + 10 * k, 0, TAU); ctx.fill(); ctx.restore();
    if (Math.random() < k * 0.6) G.effects.part(p.x + randInt(-6, 6), p.y - 4, randInt(-8, 8), -30, { color: danger ? '#ff6a6a' : '#c82a3a', life: 0.5, size: 2, size2: 0, add: true }); }
}
TRIALS.yodo = {
  id: 'yodo', title: '요도의 대장간', color: '#ff5a4a', intro: '꺼지지 않는 화로 앞에서 빈 갑옷이 칼을 쥔다', sword: 'treasure_muramasa', swordProp: 'anvil', reward: 0, againReward: 300,
  confirm: ['[전설의 재현] 피를 원하는 칼이 태어나는 대장간 — 요도에 홀린 검귀가 모루를 지키고 있습니다', '저주가 높을수록 검귀에게 피해가 크게 들어가지만, 100에 닿으면 잠식됩니다 · 담금질 물통에서 저주를 씻을 수 있습니다'],
  again: '지거나 그만둬도 잃는 것은 없고, 언제든 웨일랜드에게서 다시 길을 들을 수 있습니다',
  winText: '무라마사를 손에 넣었습니다', winSub: '보구 무라마사 — 로비의 보구 보관대에서 장착할 수 있습니다', winLines: () => YODO_WIN_LINES, introLines: () => YODO_INTRO_LINES,
  world: 9,
  W: { name: '요도의 대장간', boss: 'boss_yodo', trial: true, rooms: 3, waves: 1, sanctum: false, deep: false, arena: [47, 27], mid: [21, 13],
    enemies: [['enemy_imp_001', 3], ['enemy_gladghost_001', 2], ['enemy_mirrorblade_001', 1]],
    palette: { style: 'cave', accent: '#ff5a4a', floor: ['#2e2020', '#312222'], corridor: ['#221818', '#241a1a'], wall: '#2a2024', wallTop: '#3e3034', wallFace: '#5a4044', faceLine: '#4a3438', deco: 'rgba(255,90,74,0.35)' } },
  kit: { hp: 130, rarity: ['legendary', 'epic'], lv: 3, buffs: 4 },
  setup(game) { const br = myRoom(game); if (!br) return; game.yodo = 0; game.yodoTip = false; game.yodoLast = null; game.yodoFlipUntil = 0; game.yodoDone = false;
    for (const dx of [-15, 15]) { const c = game.map.tileCenter(br.cx + dx, br.cy + 1); game.props.push(new QuenchTrough(c.x, c.y)); }
    game.zones.push(new YodoAura(game)); },
  onKill(game, e) { if (e.def.yodo) { game.yodoDone = true; for (const q of game.enemies) if (q !== e && q.alive) { q.alive = false; q.hp = 0; q.setState('DEAD'); q.rewardGiven = true; } } },
  tick(game, dt) { const B = game.enemies.find((e) => e.alive && e.def.yodo && e.state !== 'SPAWN' && e.state !== 'INTRO'); if (!B || game.yodoDone) return; const p = game.player;
    if (!game.yodoTip) { game.yodoTip = true; game.yodoLast = B.hp; game.showBanner('피에 굶주린 칼날', '저주가 높을수록 검귀가 베인다 — 100에 닿기 전에 담금질 물통에서 씻어라', '#ff5a4a'); }
    const flip = yodoFlip(game); if (game.yodoLast !== null && B.hp < game.yodoLast) { const g = (game.yodoLast - B.hp) / B.maxHp * 100 * YODO_HIT; if (flip) game.yodo = Math.max(0, game.yodo - g * 1.5); else yodoCurse(game, g); } game.yodoLast = B.hp;
    if (game.activeRoom === myRoom(game) && !flip) yodoCurse(game, YODO_PASSIVE * dt);
    if (game.yodo >= 100 && p && p.state !== 'DEAD') { game.yodo = YODO_AFTER; const loss = Math.round(p.maxHp * YODO_BURST); p.hp = Math.max(1, p.hp - loss); // 요도에 잠식
      game.effects.text(p.x, p.y - 34, `요도에 잠식! -${loss}`, '#ff3a3a', true); game.effects.burst(p.x, p.y, '#ff3a3a', 24); game.effects.ring(p.x, p.y, 40, '#ff3a3a'); game.screenFlash = 0.35; game.flashColor = '255,40,40'; game.addShake(0.4, 6); SFX.play('heavy', 0.08); } },
  hud(ctx, game) { const c = game.yodo || 0, y = 44, W = 160, x0 = VIEW_W / 2 - W / 2, t = performance.now() / 1000, m = yodoMult(game);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x0, y, W, 6); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x0 + W * 0.85, y, W * 0.15, 6); // 위험 구간
    ctx.fillStyle = yodoFlip(game) ? '#8ab0ff' : c >= 85 ? (Math.sin(t * 14) > 0 ? '#ff3a3a' : '#ffd84a') : c >= 35 ? '#d02a3a' : '#8a6a70'; ctx.fillRect(x0, y, Math.round(W * c / 100), 6); ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(x0 + W * 0.85), y - 1, 1, 8);
    hudText(ctx, `저주 ${Math.round(c)} · 검귀에게 피해 ${Math.round(m * 100)}%${yodoFlip(game) ? ` — 혈류 역전 ${Math.ceil(game.yodoFlipUntil - game.time)}초!` : c >= 85 ? ' — 잠식 직전!' : m < 0.5 ? ' — 무딘 칼날' : ''}`, VIEW_W / 2, y + 7, c >= 85 ? '#ff6a6a' : c >= 35 ? '#ffb0a0' : '#c8b0b0', 'center', 7); }
};
SWORD_DUNGEONS.treasure_muramasa.trial = 'yodo';

// ── 요도에 홀린 검귀 패턴 (저주 베기에 맞으면 저주도 차오름)
function yodoHit(world, e, mult, curse) { if (world.damagePlayer(Math.round(e.damage * mult)) && curse) { yodoCurse(world, curse); world.effects.text(world.player.x, world.player.y - 26, `저주 +${curse}`, '#ff6a6a'); } return true; } /* hitOnce가 한 번만 맞게 true */
Object.assign(BOSS_PATTERNS, {
  // 발도 섬광: 칼을 거두고 겨눔 → 순식간에 지나감 — 지나간 자리에 늦게 베임이 터짐 (여러 번)
  iaiDash: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.n = d.n || 0; d.cuts = d.cuts || [];
    for (const C of d.cuts) if (!C.done && d.t >= C.at) { C.done = true; world.eachTarget((q) => { if (segmentCircleHit(C.x0, C.y0, C.x1, C.y1, q.x, q.y, P.w + q.half) >= 0) yodoHit(world, e, P.mult, P.curse); }); world.effects.slash((C.x0 + C.x1) / 2, (C.y0 + C.y1) / 2, Math.atan2(C.y1 - C.y0, C.x1 - C.x0), 0, 0, '#ff3a3a'); C.flash = 0.25; world.addShake(0.15, 3); SFX.play('swing', 0.05); }
    for (const C of d.cuts) if (C.flash > 0) C.flash -= dt; e.yodoCuts = d.cuts;
    if (!d.st) { d.st = 'aim'; d.t0 = d.t; e.yodoSheath = true; d.ang = Math.atan2(p.y - e.y, p.x - e.x); d.len = Math.min(P.len, beamLength(e, d.ang, world.map) - 12); e.yodoWarn = { kind: 'path', ang: d.ang, len: d.len, w: P.w, k: 0 }; }
    if (d.st === 'aim') { e.yodoWarn.k = Math.min(1, (d.t - d.t0) / (P.tele / spd)); if (d.t - d.t0 >= P.tele / spd) { const x0 = e.x, y0 = e.y; moveAndCollide(e, Math.cos(d.ang) * d.len, Math.sin(d.ang) * d.len, world.map);
        d.cuts.push({ x0, y0, x1: e.x, y1: e.y, at: d.t + P.delay / spd, done: false, flash: 0 }); e.yodoWarn = null; e.yodoSheath = false; e.yodoSwing = 0.3; world.effects.part(x0, y0, 0, 0, { color: '#ffffff', life: 0.2, size: 6, size2: 0 }); SFX.play('dash', 0.06);
        d.n++; d.st = d.n >= P.times ? 'end' : null; d.t0 = d.t; } return false; }
    if (d.st === 'end') { if (d.cuts.every((C) => C.done) && d.t - d.t0 >= 0.4 / spd) { e.yodoCuts = null; return true; } return false; }
    return false; } },
  // 열십자 베기: 내 자리를 지나는 두 줄의 긴 베기 예고 → 베임 → 45도 돌려서 한 번 더
  crossCuts: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.k = d.k || 0;
    if (!d.st) { if (!d.k) for (let i = 0; i < 4; i++) e['xcut' + i] = null; d.st = 'warn'; d.t = 0; d.cx = p.x; d.cy = p.y; d.a = (d.a === undefined ? Math.random() * Math.PI : d.a + Math.PI / 4); e.yodoWarn = d.W = { kind: 'lines', lines: [[d.cx, d.cy, d.a], [d.cx, d.cy, d.a + Math.PI / 2]], len: P.len, w: P.w, k: 0 }; e.yodoSheath = true; }
    if (d.st === 'warn') { d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { e.yodoSheath = false; e.yodoSwing = 0.3; e.yodoWarn = null;
        for (const [x, y, a] of d.W.lines) { const x0 = x - Math.cos(a) * P.len, y0 = y - Math.sin(a) * P.len, x1 = x + Math.cos(a) * P.len, y1 = y + Math.sin(a) * P.len; world.eachTarget((q) => { if (segmentCircleHit(x0, y0, x1, y1, q.x, q.y, P.w + q.half) >= 0) world.hitOnce(e, 'xcut' + d.k, q, () => yodoHit(world, e, P.mult, P.curse)); });
          for (let i = -6; i <= 6; i++) world.effects.part(x + Math.cos(a) * i * P.len / 6, y + Math.sin(a) * i * P.len / 6, 0, 0, { color: '#ff6a6a', life: 0.3, size: 4, size2: 0, add: true }); }
        world.addShake(0.25, 5); SFX.play('swing', 0.06); d.k++; if (d.k >= P.waves) { d.st = 'rest'; d.t = 0; } else { d.st = null; } } return false; }
    return d.t >= 0.4 / spd; } },
  // 요도의 비: 천장 사슬에 걸린 칼들이 내 자리와 주변에 꽂힘 (여러 번)
  bladeRain: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t === undefined ? 99 : d.t) + dt; if (d.k === undefined) d.k = 0;
    if (d.k < P.waves && d.t >= 0.9 / spd) { d.t = 0; d.k++; SFX.play('swing', 0.03);
      for (let i = 0; i < P.count; i++) { const tx = i === 0 ? p.x : p.x + (Math.random() - 0.5) * P.spread * 2, ty = i === 0 ? p.y : p.y + (Math.random() - 0.5) * P.spread * 1.3; world.hazards.push(new Hazard(tx, ty, { r: P.radius, delay: (P.delay + i * 0.05) / spd, damage: e.damage, bullets: 0, color: '#ff5a4a' })); (world.yodoBlades = world.yodoBlades || []).push({ x: tx, y: ty, t: 0, T: (P.delay + i * 0.05) / spd }); } }
    return d.k >= P.waves && d.t >= (P.delay + 0.5) / spd; } },
  // 대장간 불똥: 모루를 내리쳐 엇갈린 불똥 고리를 연달아
  sparkRing: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; d.v = (d.v || 0) - dt; if (d.k === undefined) d.k = 0;
    if (d.k < P.rings && d.v <= 0) { d.v = P.interval / spd; d.k++; e.yodoSwing = 0.2; world.effects.ring(e.x, e.y, 24, '#ffb04a'); SFX.play('heavy', 0.03); for (let i = 0; i < P.count; i++) world.enemyShoot(e.x, e.y, (i + (d.k % 2) * 0.5) / P.count * TAU, P.speed, Math.round(e.damage * 0.7), d.k % 2 ? '#ffd84a' : '#ff8a3a', 3); }
    return d.k >= P.rings && d.v <= 0; } },
  // 저주 베기: 다가와 부채꼴로 크게 벰 — 맞으면 저주가 크게 오름 (위험선 근처라면 잠식)
  cursedSlash: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'step'; d.t = 0; }
    if (d.st === 'step') { const dx = p.x - e.x, dy = p.y - e.y, dd = Math.hypot(dx, dy) || 1; if (dd > P.reach * 0.7 && d.t < 0.7 / spd) { moveAndCollide(e, dx / dd * 170 * spd * dt, dy / dd * 170 * spd * dt, world.map); return false; }
      d.st = 'warn'; d.t = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); e.yodoWarn = { kind: 'cone', ang: d.ang, arc: P.arc, len: P.reach, k: 0 }; e.yodoSheath = true; return false; }
    if (d.st === 'warn') { e.yodoWarn.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'hit'; d.t = 0; e.yodoWarn = null; e.yodoSheath = false; e.yodoSwing = 0.35;
        world.eachTarget((q) => { const dx = q.x - e.x, dy = q.y - e.y, dd = Math.hypot(dx, dy); if (dd < P.reach + q.half && (dd < 10 || angleDiff(Math.atan2(dy, dx), d.ang) < P.arc / 2)) yodoHit(world, e, P.mult, P.curse); });
        world.effects.slash(e.x, e.y - 6, d.ang, P.reach, P.arc, '#ff3a3a'); world.effects.slash(e.x, e.y - 6, d.ang, P.reach * 0.7, P.arc * 0.8, '#ffd0d0'); world.addShake(0.3, 5); SFX.play('heavy', 0.05); } return false; }
    return d.t >= 0.45 / spd; } },
  // 검륜: 칼 여러 자루가 검귀 주위를 돌며 넓어졌다 좁아짐 (틈을 보고 안팎으로 피하기)
  bladeOrbit: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; d.a = (d.a || 0) + P.spin * spd * dt;
    const u = Math.min(1, d.t / (P.duration / spd)), r = P.r0 + (P.r1 - P.r0) * Math.sin(u * Math.PI), blades = []; for (let i = 0; i < P.count; i++) { const a = d.a + i / P.count * TAU; blades.push({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r * 0.8, a }); }
    e.yodoOrbit = blades; d.hit = (d.hit || 0) - dt;
    world.eachTarget((q) => { if (blades.some((b) => Math.hypot(q.x - b.x, q.y - b.y) < 9 + q.half) && d.hit <= 0) { d.hit = 0.45; yodoHit(world, e, P.mult, P.curse); } });
    if (u >= 1) { e.yodoOrbit = null; return true; } return false; } },
  // 잔상 베기: 내가 지나온 자리를 기억했다가 차례로 베어 들어옴 (멈추면 따라잡힘)
  echoCuts: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.marks = d.marks || []; d.rec = (d.rec || 0) - dt;
    if (!d.st) { d.st = 'rec'; d.t = 0; world.effects.text(e.x, e.y - 50, '네 발자국을 기억했다…', '#ff8a8a'); e.yodoSheath = true; }
    if (d.st === 'rec') { if (d.rec <= 0 && d.marks.length < P.count) { d.rec = P.every / spd; d.marks.push({ x: p.x, y: p.y, at: d.t + P.lag / spd, done: false }); } if (d.marks.length >= P.count) d.st = 'cut'; }
    e.yodoMarks = d.marks;
    for (const M of d.marks) if (!M.done && d.t >= M.at) { M.done = true; M.flash = 0.25; e.yodoSwing = 0.15; world.eachTarget((q) => { if (Math.hypot(q.x - M.x, q.y - M.y) < P.r + q.half * 0.5) yodoHit(world, e, P.mult, P.curse); }); world.effects.slash(M.x, M.y, Math.random() * TAU, P.r * 1.4, 0.5, '#ff3a3a'); SFX.play('swing', 0.03); }
    for (const M of d.marks) if (M.flash > 0) M.flash -= dt;
    if (d.st === 'cut' && d.marks.every((M) => M.done) && d.t >= d.marks[d.marks.length - 1].at + 0.3 / spd) { e.yodoMarks = null; e.yodoSheath = false; return true; } return false; } },
  // 궁극기 — 천 번 접쇠: 요기가 덮쳐 저주가 오르고, 대장간 전체를 가로·세로로 가르는 베기 줄이 차례로
  thousandFold: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.st) { const R = swordRoomRect(world); d.st = 'go'; d.t = 0; d.R = R; d.lines = []; for (let i = 0; i < P.lines; i++) { const vert = i % 2 === 1, u = (Math.floor(i / 2) + 0.5 + (vert ? 0.25 : 0)) / Math.ceil(P.lines / 2);
        d.lines.push({ vert, v: vert ? R.x0 + (R.x1 - R.x0) * ((u + Math.random() * 0.08) % 1) : R.y0 + (R.y1 - R.y0) * ((u + Math.random() * 0.08) % 1), delay: i * P.stagger, fired: false }); }
      e.yodoWarn = d.W = { kind: 'fold', lines: d.lines, R, w: P.w, tele: P.tele, t: 0 }; yodoCurse(world, P.curse); world.effects.text(world.player.x, world.player.y - 30, `요기가 덮친다 — 저주 +${P.curse}`, '#ff6a6a', true);
      world.screenFlash = 0.3; world.flashColor = '255,60,60'; world.showBanner('천 번 접쇠', '대장간을 가르는 칼날 — 줄 사이로 피하라', '#ff5a4a'); SFX.play('boss', 0.1); e.yodoSheath = true; }
    d.W.t = d.t * spd; let all = true;
    for (const L of d.lines) { if (L.fired) continue; if (d.t < (P.tele + L.delay) / spd) { all = false; continue; } L.fired = true; e.yodoSwing = 0.2;
      world.eachTarget((q) => { if (Math.abs((L.vert ? q.x : q.y) - L.v) < P.w + q.half * 0.5) world.damagePlayer(Math.round(e.damage * P.mult)); });
      for (let s = 0; s < 14; s++) { const k = s / 13; world.effects.part(L.vert ? L.v : d.R.x0 + (d.R.x1 - d.R.x0) * k, L.vert ? d.R.y0 + (d.R.y1 - d.R.y0) * k : L.v, 0, 0, { color: '#ff6a6a', life: 0.3, size: 4, size2: 0, add: true }); } world.addShake(0.15, 3); SFX.play('swing', 0.04); }
    if (all && d.t >= (P.tele + d.lines[d.lines.length - 1].delay + 0.5) / spd) { e.yodoWarn = null; e.yodoSheath = false; return true; } return false; } }
});
// ── 요도에 홀린 검귀 그림: 속이 빈 갑옷이 붉은 연기 위에 떠 있음 — 뿔 투구·빈 얼굴에 붉은 눈, 겹친 어깨판, 휘날리는 붉은 띠, 붉게 우는 긴 칼
function drawYodo(ctx, e) {
  const t = performance.now() / 1000, dead = e.state === 'DEAD', fade = dead ? Math.max(0, 1 - e.stateTime / 1.6) : 1; if (fade <= 0) return;
  const G = typeof game !== 'undefined' ? game : null, p = (G && G.player) || { x: e.x + 1, y: e.y }, face = p.x >= e.x ? 1 : -1, enr = (e.phase || 1) >= 3, sheath = e.yodoSheath, sw = e.yodoSwing > 0 ? e.yodoSwing : 0; if (e.yodoSwing > 0) e.yodoSwing -= 1 / 60;
  const SC = 1.5, x = Math.round(e.x), y = Math.round(e.y), bob = Math.sin(t * 2.4) * 1.2;
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 12, 18, 5, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * (0.22 + 0.1 * Math.sin(t * 4) + (enr ? 0.12 : 0)); const g = ctx.createRadialGradient(0, -14, 4, 0, -14, 40); g.addColorStop(0, '#ff2a3a'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -14, 40, 0, TAU); ctx.fill(); ctx.restore(); // 요기
  if (dead) ctx.translate(0, -e.stateTime * 8);
  ctx.scale(SC * face, SC); ctx.translate(0, bob);
  for (let i = 0; i < 6; i++) { const a = t * 2 + i; ctx.globalAlpha = fade * 0.5; ctx.fillStyle = i % 2 ? '#3a0a12' : '#5a1420'; ctx.beginPath(); ctx.ellipse(Math.sin(a) * 4, 4 + i * 1.2, 7 - i * 0.6, 2.5, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = fade; // 다리 대신 붉은 연기
  const fl = Math.sin(t * 5); ctx.fillStyle = '#9a1a26'; ctx.beginPath(); ctx.moveTo(-3, -8); ctx.quadraticCurveTo(-12, -4 + fl * 2, -18, 0 + fl * 3); ctx.lineTo(-16, 3 + fl * 3); ctx.quadraticCurveTo(-10, 0 + fl, -2, -5); ctx.closePath(); ctx.fill(); // 휘날리는 띠
  ctx.fillStyle = '#1e1418'; ctx.fillRect(-6, -10, 12, 12); ctx.fillStyle = '#2e2026'; for (let i = 0; i < 4; i++) ctx.fillRect(-6, -9 + i * 3, 12, 2); ctx.fillStyle = '#8a1a22'; for (let i = 0; i < 4; i++) ctx.fillRect(-5 + i * 3, -10, 1, 12); // 미늘 갑옷 + 붉은 끈
  ctx.fillStyle = '#c8a040'; ctx.fillRect(-6, -3, 12, 1); // 허리띠
  for (const sd of [-1, 1]) { ctx.fillStyle = '#2a1c22'; ctx.fillRect(sd > 0 ? 5 : -11, -13, 6, 9); ctx.fillStyle = '#3e2a32'; for (let i = 0; i < 3; i++) ctx.fillRect(sd > 0 ? 5 : -11, -13 + i * 3, 6, 1); ctx.fillStyle = '#8a1a22'; ctx.fillRect(sd > 0 ? 7 : -9, -13, 1, 9); } // 겹친 어깨판
  ctx.fillStyle = '#16100e'; ctx.fillRect(-5, -19, 10, 7); ctx.fillStyle = '#241a1e'; ctx.beginPath(); ctx.arc(0, -18, 6, Math.PI, 0); ctx.fill(); ctx.fillRect(-7, -16, 14, 2); // 투구
  ctx.fillStyle = '#c8a040'; ctx.beginPath(); ctx.moveTo(-2, -22); ctx.quadraticCurveTo(-7, -26, -6, -32); ctx.lineTo(-4, -31); ctx.quadraticCurveTo(-5, -26, -1, -23); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(2, -22); ctx.quadraticCurveTo(7, -26, 6, -32); ctx.lineTo(4, -31); ctx.quadraticCurveTo(5, -26, 1, -23); ctx.closePath(); ctx.fill(); // 뿔
  ctx.fillStyle = '#050304'; ctx.fillRect(-4, -15, 8, 4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ff3a3a'; const blink = Math.sin(t * 0.7) > 0.97 ? 0 : 1; ctx.fillRect(-3, -14, 2, blink); ctx.fillRect(1, -14, 2, blink); ctx.globalAlpha = fade * 0.5; ctx.fillRect(-4, -15, 8, 3); ctx.restore(); // 빈 얼굴의 붉은 눈
  // 칼: 거둔 자세(허리) / 휘두르는 순간(크게 들어 올린 호)
  ctx.save(); if (sheath) { ctx.translate(4, -4); ctx.rotate(0.15); ctx.fillStyle = '#1a1014'; ctx.fillRect(-14, -1, 20, 3); ctx.fillStyle = '#c8a040'; ctx.fillRect(5, -2, 2, 5); ctx.fillStyle = '#2a1a1e'; ctx.fillRect(7, -1, 6, 3); if (Math.random() < 0.3 && G) { /* 칼집 틈의 붉은 빛 */ } ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ff3a3a'; ctx.globalAlpha = fade * (0.5 + 0.5 * Math.sin(t * 20)); ctx.fillRect(4, 0, 2, 1); }
  else { const ang = sw > 0 ? -2.2 + (0.3 - sw) / 0.3 * 3.2 : 0.5 + Math.sin(t * 2) * 0.05; ctx.translate(6, -6); ctx.rotate(ang); ctx.fillStyle = '#2a1a1e'; ctx.fillRect(-2, -1, 6, 3); ctx.fillStyle = '#c8a040'; ctx.fillRect(3, -2, 2, 5);
    ctx.fillStyle = '#c8ccd8'; ctx.beginPath(); ctx.moveTo(5, -1); ctx.quadraticCurveTo(16, -3, 27, -6); ctx.lineTo(27, -4); ctx.quadraticCurveTo(16, 0, 5, 2); ctx.closePath(); ctx.fill(); // 휜 칼날
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * (0.6 + 0.3 * Math.sin(t * 9)); ctx.strokeStyle = '#ff3a3a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(5, -1); ctx.quadraticCurveTo(16, -3, 27, -6); ctx.stroke(); } ctx.restore(); // 붉게 우는 칼날
  ctx.restore(); ctx.globalAlpha = 1;
  if (G && Math.random() < (enr ? 0.5 : 0.25)) G.effects.part(e.x + randInt(-14, 14), e.y - randInt(0, 30), randInt(-10, 10), -30, { color: Math.random() < 0.5 ? '#ff3a3a' : '#5a1420', life: 0.6, size: 2, size2: 0, add: true });
  if (dead && G && Math.random() < 0.7) G.effects.part(e.x + randInt(-16, 16), e.y - randInt(0, 40), randInt(-10, 10), -50, { color: '#ff5a5a', life: 0.7, size: 2, size2: 0, add: true }); // 흩어지는 요기
}
function drawYodoWarn(ctx, e) { const W = e.yodoWarn, t = performance.now() / 1000; ctx.save();
  if (W && W.kind === 'path') { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(W.ang); ctx.globalAlpha = 0.14 + 0.3 * W.k; ctx.fillStyle = '#ff3a3a'; ctx.fillRect(0, -W.w, W.len, W.w * 2); ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd0d0'; ctx.fillRect(0, -1, W.len * W.k, 2); ctx.restore(); }
  if (W && W.kind === 'cone') { ctx.globalAlpha = 0.16 + 0.3 * W.k; ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, W.len, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffd0d0'; ctx.beginPath(); ctx.arc(e.x, e.y, W.len * W.k, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.stroke(); }
  if (W && W.kind === 'lines') for (const [x, y, a] of W.lines) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalAlpha = 0.14 + 0.3 * W.k; ctx.fillStyle = '#ff3a3a'; ctx.fillRect(-W.len, -W.w, W.len * 2, W.w * 2); ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd0d0'; ctx.fillRect(-W.len * W.k, -0.5, W.len * 2 * W.k, 1); ctx.restore(); }
  if (W && W.kind === 'fold') for (const L of W.lines) { if (L.fired) continue; const k = clamp((W.t - L.delay) / W.tele, 0, 1); ctx.globalAlpha = 0.06 + 0.34 * k; ctx.fillStyle = '#ff3a3a'; if (L.vert) ctx.fillRect(L.v - W.w, W.R.y0, W.w * 2, W.R.y1 - W.R.y0); else ctx.fillRect(W.R.x0, L.v - W.w, W.R.x1 - W.R.x0, W.w * 2); if (k > 0) { ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd0d0'; if (L.vert) ctx.fillRect(Math.round(L.v), W.R.y0, 1, (W.R.y1 - W.R.y0) * k); else ctx.fillRect(W.R.x0, Math.round(L.v), (W.R.x1 - W.R.x0) * k, 1); } }
  if (e.pat && /^(iaiDash|feintIai)$/.test(e.pat.type) && e.state === 'ATTACK' && e.yodoCuts) for (const C of e.yodoCuts) { if (C.done && !(C.flash > 0)) continue; ctx.globalAlpha = C.done ? 1 : 0.35 + 0.3 * Math.sin(t * 30); ctx.strokeStyle = C.done ? '#ffffff' : '#ff3a3a'; ctx.lineWidth = C.done ? 3 : 1; ctx.beginPath(); ctx.moveTo(C.x0, C.y0); ctx.lineTo(C.x1, C.y1); ctx.stroke(); ctx.lineWidth = 1; } // 늦게 터지는 발도 자국
  if (e.pat && e.pat.type === 'echoCuts' && e.state === 'ATTACK' && e.yodoMarks) for (const M of e.yodoMarks) { if (M.done && !(M.flash > 0)) continue; const k = M.done ? 1 : clamp(1 - (M.at - (e.pd.t || 0)) / 0.8, 0, 1); ctx.globalAlpha = M.done ? 0.9 : 0.15 + 0.35 * k; ctx.fillStyle = M.done ? '#ffd0d0' : '#ff3a3a'; ctx.beginPath(); ctx.arc(M.x, M.y, 20, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffd0d0'; ctx.beginPath(); ctx.arc(M.x, M.y, 20 * (1 - k) + 4, 0, TAU); ctx.stroke(); } // 잔상 베기 자리
  if (e.pat && e.pat.type === 'bladeOrbit' && e.state === 'ATTACK' && e.yodoOrbit) for (const b of e.yodoOrbit) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a + Math.PI / 2); ctx.globalAlpha = 1; ctx.fillStyle = '#c8ccd8'; ctx.fillRect(-1, -9, 3, 14); ctx.fillStyle = '#c8a040'; ctx.fillRect(-3, 5, 7, 2); ctx.fillStyle = '#2a1a1e'; ctx.fillRect(-1, 7, 3, 4); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ff3a3a'; ctx.globalAlpha = 0.5; ctx.fillRect(-2, -10, 5, 16); ctx.restore(); } // 검륜
  if (e.pat && e.pat.type === 'bladeBoomerang' && e.state === 'ATTACK' && e.yodoBoom) { const B = e.yodoBoom; if (!B.fly || true) { ctx.globalAlpha = B.fly ? 0.18 : 0.2 + 0.5 * B.k; ctx.fillStyle = '#ff5a5a'; const n = B.pts.length, upto = B.fly ? n : Math.floor(n * B.k); for (let i = 0; i < upto; i += 2) ctx.fillRect(Math.round(B.pts[i][0]) - 1, Math.round(B.pts[i][1]) - 1, 2, 2); } // 날아갈 길 (점선)
    if (B.fly) { ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.a); ctx.globalAlpha = 1; ctx.fillStyle = '#d8dce8'; ctx.fillRect(-11, -1, 18, 3); ctx.fillStyle = '#c8a040'; ctx.fillRect(6, -3, 2, 7); ctx.fillStyle = '#2a1a1e'; ctx.fillRect(8, -1, 6, 3); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ff3a3a'; ctx.globalAlpha = 0.6; ctx.fillRect(-12, -2, 20, 5); ctx.restore(); } } // 회전하며 나는 칼
  if (typeof game !== 'undefined' && game.yodoBlades) { game.yodoBlades = game.yodoBlades.filter((c) => (c.t += 1 / 60) < c.T + 0.05); ctx.globalAlpha = 1; for (const c of game.yodoBlades) { const u = Math.min(1, c.t / c.T), yy = c.y - 170 * (1 - u); ctx.fillStyle = '#c8ccd8'; ctx.fillRect(Math.round(c.x) - 1, Math.round(yy) - 14, 2, 14); ctx.fillStyle = '#c8a040'; ctx.fillRect(Math.round(c.x) - 3, Math.round(yy) - 16, 6, 2); ctx.fillStyle = '#2a1a1e'; ctx.fillRect(Math.round(c.x) - 1, Math.round(yy) - 21, 2, 5); } } // 떨어지는 칼
  ctx.restore(); ctx.globalAlpha = 1; }

// ── [사용자 요청] 요도에 홀린 검귀 변칙 패턴
Object.assign(BOSS_PATTERNS, {
  // 허초 발도: 겨누는 척하다가 — 절반 확률로 '허초!' 하고 지금 내 자리로 짧게 다시 겨눠 벰 (먼저 피하면 오히려 걸림)
  feintIai: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.cuts = d.cuts || []; d.n = d.n || 0;
    for (const C of d.cuts) if (!C.done && d.t >= C.at) { C.done = true; C.flash = 0.25; world.eachTarget((q) => { if (segmentCircleHit(C.x0, C.y0, C.x1, C.y1, q.x, q.y, P.w + q.half) >= 0) yodoHit(world, e, P.mult, P.curse); }); world.addShake(0.15, 3); SFX.play('swing', 0.05); }
    for (const C of d.cuts) if (C.flash > 0) C.flash -= dt; e.yodoCuts = d.cuts;
    const aim = (tele) => { d.ang = Math.atan2(p.y - e.y, p.x - e.x); d.len = Math.min(P.len, beamLength(e, d.ang, world.map) - 12); d.tele = tele; d.t0 = d.t; e.yodoWarn = { kind: 'path', ang: d.ang, len: d.len, w: P.w, k: 0 }; };
    if (!d.st) { d.st = 'aim'; d.feint = Math.random() < 0.55; d.flipped = false; e.yodoSheath = true; aim(P.tele); }
    if (d.st === 'aim') { e.yodoWarn.k = Math.min(1, (d.t - d.t0) / (d.tele / spd));
      if (d.feint && !d.flipped && d.t - d.t0 >= d.tele * 0.6 / spd) { d.flipped = true; world.effects.text(e.x, e.y - 50, '허초!', '#ff8a8a', true); SFX.play('gate', 0.15); aim(P.tele2); return false; }
      if (d.t - d.t0 >= d.tele / spd) { const x0 = e.x, y0 = e.y; moveAndCollide(e, Math.cos(d.ang) * d.len, Math.sin(d.ang) * d.len, world.map); d.cuts.push({ x0, y0, x1: e.x, y1: e.y, at: d.t + P.delay / spd, done: false, flash: 0 });
        e.yodoWarn = null; e.yodoSheath = false; e.yodoSwing = 0.3; SFX.play('dash', 0.06); d.n++; d.st = d.n >= P.times ? 'end' : null; d.t0 = d.t; } return false; }
    if (d.st === 'end') { if (d.cuts.every((C) => C.done) && d.t - d.t0 >= 0.4 / spd) { e.yodoCuts = null; return true; } return false; }
    return false; } },
  // 요도 회수: 칼을 던짐 — 휘어서 날아갔다가 반대쪽으로 휘며 돌아옴 (오는 길과 가는 길이 다름)
  bladeBoomerang: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.k = d.k || 0;
    if (!d.st) { d.st = 'aim'; d.t = 0; const a = Math.atan2(p.y - e.y, p.x - e.x), L = Math.min(P.len, Math.hypot(p.x - e.x, p.y - e.y) + 90), side = Math.random() < 0.5 ? 1 : -1;
      d.x0 = e.x; d.y0 = e.y; d.x1 = e.x + Math.cos(a) * L; d.y1 = e.y + Math.sin(a) * L; d.cx1 = (d.x0 + d.x1) / 2 - Math.sin(a) * side * L * 0.55; d.cy1 = (d.y0 + d.y1) / 2 + Math.cos(a) * side * L * 0.55; d.cx2 = (d.x0 + d.x1) / 2 + Math.sin(a) * side * L * 0.55; d.cy2 = (d.y0 + d.y1) / 2 - Math.cos(a) * side * L * 0.55;
      const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([(1 - u) * (1 - u) * d.x0 + 2 * u * (1 - u) * d.cx1 + u * u * d.x1, (1 - u) * (1 - u) * d.y0 + 2 * u * (1 - u) * d.cy1 + u * u * d.y1]); } for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([(1 - u) * (1 - u) * d.x1 + 2 * u * (1 - u) * d.cx2 + u * u * d.x0, (1 - u) * (1 - u) * d.y1 + 2 * u * (1 - u) * d.cy2 + u * u * d.y0]); }
      e.yodoBoom = { pts, k: 0, x: e.x, y: e.y, a: 0, fly: false }; e.yodoSwing = 0.2; e.hitsOut = null; e.hitsBack = null; }
    if (d.st === 'aim') { e.yodoBoom.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'fly'; d.t = 0; e.yodoBoom.fly = true; e.yodoSheath = true; SFX.play('swing', 0.05); } return false; }
    if (d.st === 'fly') { const u = Math.min(1, d.t / (P.dur / spd)), B = e.yodoBoom, back = u > 0.5, v = back ? (u - 0.5) * 2 : u * 2;
      const [ax, ay, cx, cy, bx, by] = back ? [d.x1, d.y1, d.cx2, d.cy2, e.x, e.y] : [d.x0, d.y0, d.cx1, d.cy1, d.x1, d.y1];
      B.x = (1 - v) * (1 - v) * ax + 2 * v * (1 - v) * cx + v * v * bx; B.y = (1 - v) * (1 - v) * ay + 2 * v * (1 - v) * cy + v * v * by; B.a += 18 * dt;
      world.eachTarget((q) => { if (Math.hypot(q.x - B.x, q.y - B.y) < 12 + q.half) world.hitOnce(e, back ? 'hitsBack' : 'hitsOut', q, () => yodoHit(world, e, P.mult, P.curse)); });
      if (Math.random() < 0.7) world.effects.part(B.x, B.y, 0, 0, { color: '#ff3a3a', life: 0.3, size: 3, size2: 0, add: true });
      if (u >= 1) { d.k++; e.yodoSheath = false; e.yodoSwing = 0.2; if (d.k >= P.times) { e.yodoBoom = null; return true; } d.st = null; } return false; }
    return true; } },
  // 혈류 역전: 칼이 굶주림을 멈춤 — 몇 초 동안 저주가 '낮을수록' 검귀가 베이고, 검귀를 베면 저주가 씻김 (높게 쌓아 둔 저주가 독이 됨)
  curseFlip: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 1; world.yodoFlipUntil = world.time + P.duration; world.screenFlash = 0.3; world.flashColor = '90,140,255'; world.showBanner('혈류 역전', `${P.duration}초 동안 저주가 낮을수록 베인다 — 베면 저주가 씻긴다`, '#8ab0ff'); SFX.play('gate', 0.25);
      world.effects.ring(e.x, e.y, 60, '#8ab0ff'); for (let i = 0; i < P.count; i++) world.enemyShoot(e.x, e.y, i / P.count * TAU, 110, Math.round(e.damage * 0.6), '#8ab0ff', 3); }
    return d.t >= 0.8 / spd; } }
});

// ════════════════════════════════════════════
// [사용자 결정] ⑤ 슬픔의 성 (아론다이트) — 로드 투 카멜롯 6층에서 랜슬롯을 이기면 열림
//  전승: 랜슬롯이 마법에 걸린 '슬픔의 성'을 무력으로 뚫고 마법을 깨뜨려 '기쁨의 성'으로 바꿈 — 성문 위 구리 기사상이 마법의 열쇠였다
//  [사용자 요청] 보스전 패러다임 '간파': 구리 기사는 마법 갑옷 때문에 평소 피해 30%만 받음.
//   공격이 닿는 바로 그 순간 대시로 파고들면(무적 시간 중에 맞으면) '간파!' — 갑옷에 금이 가 4초 동안 온전한 피해 + 1초 휘청임
//   (대시 쿨타임을 아껴 두고, 예고가 꽉 찰 때 공격 속으로 대시하는 것이 핵심 · 총알은 간파되지 않음)
//  수치는 [제안] · 대사는 [임시]
// ════════════════════════════════════════════
const COPPER_ARMOR = 0.3, CRACK_T = 4, CRACK_STAGGER = 1.0;
const SORROW_INTRO_LINES = [ // [임시]
  '안개 낀 호숫가의 성. 성벽마다 슬픈 마법이 걸려 들어온 기사는 아무도 돌아가지 못했다고 한다.',
  '성문 위의 구리 기사상이 삐걱이며 고개를 든다 — 마법의 열쇠, 성의 마지막 문지기.',
  '「호수의 기사가 이 문을 지났다. 너도 그만한 칼을 쥘 자격이 있는가.」'
];
const SORROW_WIN_LINES = [ // [임시]
  '구리 기사상이 무너지자 성을 덮던 슬픈 마법이 걷힌다. 안개가 물러나고 호수에 햇빛이 비친다.',
  '잔잔한 물 위로 한 자루의 검이 떠오른다 — 호수의 기사의 검, 아론다이트.'
];
function aronDashing(q) { return q && (q.state === 'DASH' || q.dashInvuln > 0); }
function aronStrike(world, e, q, mult) { // 구리 기사의 근접·충격파 공격: 대시 중이면 간파
  if (q === world.player && aronDashing(q)) { aronParry(world, e, q); return true; }
  world.damagePlayer(Math.round(e.damage * mult)); return true; } /* hitOnce가 한 번만 맞게 true */
function aronParry(world, e, q) { const now = world.time; if (e.parryCd > now) return; e.parryCd = now + 0.4;
  e.crackUntil = now + CRACK_T; e.stunT = Math.max(e.stunT || 0, CRACK_STAGGER); world.aronParries = (world.aronParries || 0) + 1;
  world.effects.text(q.x, q.y - 30, '간파!', '#bfe8ff', true); world.effects.text(e.x, e.y - 50, '갑옷에 금이 갔다!', '#ffd84a', true);
  world.effects.rays(q.x, q.y, '#e8f4ff', 14, 60, 0.5); world.effects.burst(e.x, e.y - 10, '#4aa088', 20); world.effects.ring(q.x, q.y, 30, '#bfe8ff');
  world.screenFlash = 0.25; world.flashColor = '200,232,255'; world.hitStop && world.hitStop(0.14); world.addShake(0.3, 5); SFX.play('excal', 0.2); }
TRIALS.sorrowgard = {
  id: 'sorrowgard', title: '슬픔의 성', color: '#8ad8c8', intro: '호숫가 성문 위에서 구리 기사상이 눈을 뜬다', sword: 'treasure_arondight', swordProp: 'lake', reward: 0, againReward: 300,
  confirm: ['[전설의 재현] 랜슬롯이 무력으로 뚫고 마법을 깨뜨린 호숫가의 성 — 성문 위 구리 기사상이 마지막 문지기입니다', '구리 기사의 마법 갑옷은 평소 피해를 크게 줄입니다 · 공격이 닿는 순간 대시로 파고들면 간파해 갑옷을 깰 수 있습니다'],
  again: '지거나 그만둬도 잃는 것은 없고, 언제든 웨일랜드에게서 다시 길을 들을 수 있습니다',
  winText: '아론다이트를 손에 넣었습니다', winSub: '보구 아론다이트 — 로비의 보구 보관대에서 장착할 수 있습니다', winLines: () => SORROW_WIN_LINES, introLines: () => SORROW_INTRO_LINES,
  world: 9,
  W: { name: '슬픔의 성', boss: 'boss_copperknight', trial: true, rooms: 3, waves: 1, sanctum: false, deep: false, arena: [45, 27], mid: [21, 13],
    enemies: [['enemy_camguard_001', 3], ['enemy_camxbow_001', 2], ['enemy_cammonk_001', 1]],
    palette: { style: 'cave', accent: '#8ad8c8', floor: ['#363c44', '#383e46'], corridor: ['#2a2e36', '#2c3038'], wall: '#3a4048', wallTop: '#4e5660', wallFace: '#6a7480', faceLine: '#5a6470', deco: 'rgba(138,216,200,0.35)' } },
  kit: { hp: 130, rarity: ['legendary', 'epic'], lv: 3, buffs: 4 },
  setup(game) { game.aronParries = 0; game.aronTip = false; },
  onKill(game, e) { if (e.def.copper) for (const q of game.enemies) if (q !== e && q.alive) { q.alive = false; q.hp = 0; q.setState('DEAD'); q.rewardGiven = true; } },
  tick(game) { const B = game.enemies.find((e) => e.alive && e.def.copper && e.state !== 'SPAWN' && e.state !== 'INTRO'); if (!B) return;
    if (!game.aronTip) { game.aronTip = true; game.showBanner('간파', '공격이 닿는 순간 대시로 파고들어라 — 마법 갑옷에 금이 간다', '#8ad8c8'); } },
  hud(ctx, game) { const B = game.enemies.find((e) => e.def.copper); if (!B) return; const y = 44, now = game.time, cr = B.crackUntil > now, p = game.player;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(VIEW_W / 2 - 80, y, 160, 6); if (cr) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(VIEW_W / 2 - 80, y, Math.round(160 * (B.crackUntil - now) / CRACK_T), 6); }
    else { ctx.fillStyle = '#4aa088'; ctx.fillRect(VIEW_W / 2 - 80, y, 160, 6); }
    hudText(ctx, cr ? `갑옷 균열! 온전한 피해 ${Math.ceil(B.crackUntil - now)}초` : `마법 갑옷 (피해 ${Math.round(COPPER_ARMOR * 100)}%) — 공격 순간 대시로 간파`, VIEW_W / 2, y + 7, cr ? '#ffd84a' : '#bfe8d8', 'center', 7);
    hudText(ctx, `간파 ${game.aronParries || 0}회 · 대시 ${p && p.dashCooldown > 0 ? p.dashCooldown.toFixed(1) + '초' : '준비'}`, VIEW_W / 2, y + 17, p && p.dashCooldown > 0 ? '#8aa0b0' : '#e0f8ff', 'center', 7); }
};
SWORD_DUNGEONS.treasure_arondight.trial = 'sorrowgard'; SWORD_DUNGEONS.treasure_arondight.name = '슬픔의 성';
SWORD_DUNGEONS.treasure_arondight.lock = (sv) => (sv.merlin && sv.merlin.quest >= 16 ? null : '로드 투 카멜롯 6층에서 랜슬롯을 이기면 열림'); /* [사용자 결정] */

// ── 구리 기사 패턴 (간파 가능한 것은 aronStrike)
Object.assign(BOSS_PATTERNS, {
  lanceCharge: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.n = d.n || 0; // 기마창 돌격
    if (!d.st) { d.st = 'warn'; d.t = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); d.len = Math.min(P.len, beamLength(e, d.ang, world.map) - 10); e.aronWarn = d.W = { kind: 'path', ang: d.ang, len: d.len, w: P.w, k: 0 }; e.aronPose = 'lance'; }
    if (d.st === 'warn') { d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'go'; d.t = 0; d.went = 0; e.aronWarn = null; e.hits = null; SFX.play('dash', 0.06); } return false; }
    if (d.st === 'go') { const mv = P.speed * spd * dt, x0 = e.x, y0 = e.y, hit = moveAndCollide(e, Math.cos(d.ang) * mv, Math.sin(d.ang) * mv, world.map); d.went += mv;
      world.eachTarget((q) => { if (segmentCircleHit(x0, y0, e.x, e.y, q.x, q.y, P.w + q.half + (aronDashing(q) ? 8 : 0)) >= 0) world.hitOnce(e, 'hits', q, () => aronStrike(world, e, q, P.mult)); });
      if (Math.random() < 0.7) world.effects.part(e.x, e.y + 8, randInt(-30, 30), -20, { color: '#8ad8c8', life: 0.4, size: 2, size2: 0, drag: 2 });
      if (hit.x || hit.y || d.went >= d.len) { world.addShake(0.2, 4); d.n++; e.aronPose = null; if (d.n >= P.times) return true; d.st = null; d.t = 0; } return false; }
    return true; } },
  greatSweep: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.k = d.k || 0; // 대검 휩쓸기 (2페이즈: 되돌려 한 번 더)
    if (!d.st) { d.st = 'step'; d.t = 0; }
    if (d.st === 'step') { const dx = p.x - e.x, dy = p.y - e.y, dd = Math.hypot(dx, dy) || 1; if (dd > P.reach * 0.6 && d.t < 0.7 / spd) { moveAndCollide(e, dx / dd * 150 * spd * dt, dy / dd * 150 * spd * dt, world.map); return false; }
      d.st = 'warn'; d.t = 0; d.ang = d.k ? d.ang + Math.PI : Math.atan2(p.y - e.y, p.x - e.x); e.aronWarn = d.W = { kind: 'cone', ang: d.ang, arc: P.arc, len: P.reach, k: 0 }; e.aronPose = 'raise'; return false; }
    if (d.st === 'warn') { d.W.k = Math.min(1, d.t / ((d.k ? P.tele2 : P.tele) / spd)); if (d.W.k >= 1) { e.aronWarn = null; e.aronPose = 'swing'; e.aronSwing = 0.3;
        world.eachTarget((q) => { const dx = q.x - e.x, dy = q.y - e.y, dd = Math.hypot(dx, dy); if (dd < P.reach + q.half + (aronDashing(q) ? 10 : 0) && (dd < 12 || angleDiff(Math.atan2(dy, dx), d.ang) < P.arc / 2)) aronStrike(world, e, q, P.mult); });
        world.effects.slash(e.x, e.y - 6, d.ang, P.reach, P.arc, '#8ad8c8'); world.effects.slash(e.x, e.y - 6, d.ang, P.reach * 0.7, P.arc * 0.8, '#ffffff'); world.addShake(0.3, 5); SFX.play('heavy', 0.05);
        d.k++; if (d.k >= P.times) { d.st = 'rest'; d.t = 0; } else { d.st = 'warn'; d.t = 0; d.ang += Math.PI; e.aronWarn = d.W = { kind: 'cone', ang: d.ang, arc: P.arc, len: P.reach, k: 0 }; } } return false; }
    return d.t >= 0.45 / spd; } },
  gateShock: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; // 성문 내려치기: 땅을 내려쳐 퍼져 나가는 충격파 고리 (고리를 대시로 뚫고 지나가면 간파)
    if (!d.st) { for (let i = 0; i < 8; i++) e['ring' + i] = null; d.st = 'raise'; d.t = 0; e.aronPose = 'raise'; d.rings = []; e.aronWarn = d.W = { kind: 'slam', k: 0, r: 30 }; }
    if (d.st === 'raise') { d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.t >= P.tele / spd) { d.st = 'go'; d.t = 0; e.aronWarn = null; e.aronPose = 'swing'; e.aronSwing = 0.3; } return false; }
    if (d.st === 'go') { for (let i = d.rings.length; i < P.rings && d.t >= i * P.gap / spd; i++) { d.rings.push({ t0: d.t, r: 20, hit: 'ring' + i }); world.addShake(0.2, 4); SFX.play('heavy', 0.05); world.effects.ring(e.x, e.y, 24, '#ffffff'); }
      for (const R of d.rings) { R.r = 20 + (d.t - R.t0) * P.speed * spd; world.eachTarget((q) => { const dd = Math.hypot(q.x - e.x, q.y - e.y); if (Math.abs(dd - R.r) < 7 + q.half && R.r < P.maxR) world.hitOnce(e, R.hit, q, () => aronStrike(world, e, q, P.mult)); }); }
      e.aronRings = d.rings.filter((R) => R.r < P.maxR).map((R) => R.r);
      if (d.rings.length >= P.rings && d.rings.every((R) => R.r >= P.maxR)) { e.aronRings = null; e.aronPose = null; return true; } return false; }
    return true; } },
  wallKnights: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; // 성벽의 기사들: 전승의 '성벽마다 열 명의 기사' — 성의 기사를 부름
    if (!d.st) { d.st = 1; world.effects.text(e.x, e.y - 52, '성벽의 기사들이여!', '#8ad8c8', true); e.aronPose = 'raise'; const br = myRoom(world); let alive = world.enemies.filter((q) => q.alive && !q.def.boss).length;
      let left = P.count; for (let i = 0; i < P.count * 3 && alive < P.max && left > 0; i++) { const a = Math.random() * TAU, x = e.x + Math.cos(a) * 60, y = e.y + Math.sin(a) * 44; if (overlapsSolid(x, y, 8, world.map)) continue; const q = world.spawnEnemy(Math.random() < 0.7 ? 'enemy_camguard_001' : 'enemy_camxbow_001', x, y, br); if (q) { alive++; left--; world.effects.burst(x, y, '#8ad8c8', 10); } } }
    if (d.t >= 0.8 / spd) { e.aronPose = null; return true; } return false; } },
  copperVolley: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.v = (d.v || 0) - dt; if (d.k === undefined) d.k = 0; // 구리 깃털 화살 (간파 불가)
    if (d.k < P.volleys && d.v <= 0) { d.v = P.interval / spd; d.k++; const a0 = Math.atan2(p.y - e.y, p.x - e.x); for (let i = 0; i < P.count; i++) world.enemyShoot(e.x, e.y - 8, a0 + (i / (P.count - 1) - 0.5) * P.arc, P.speed, Math.round(e.damage * 0.7), '#c8884a', 3); SFX.play('bow', 0.03); }
    return d.k >= P.volleys && d.v <= 0; } },
  // [변칙] 그림자 걸음: 기사상이 안개처럼 흩어졌다가 내 등 뒤에서 나타나 짧은 예고로 벰 (여러 번)
  shadowStep: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.n = d.n || 0;
    if (!d.st) { d.st = 'fade'; d.t = 0; e.aronHide = 0; }
    if (d.st === 'fade') { e.aronHide = Math.min(1, d.t / (0.3 / spd)); if (d.t >= 0.3 / spd) { e.intangible = true; d.st = 'hidden'; d.t = 0; } return false; }
    if (d.st === 'hidden') { if (d.t >= P.hide / spd) { const mv = Math.hypot(p.vx || 0, p.vy || 0) > 5 ? Math.atan2(p.vy, p.vx) : Math.atan2(p.aim ? p.aim.y : 0, p.aim ? p.aim.x : 1), bx = p.x - Math.cos(mv) * P.dist, by = p.y - Math.sin(mv) * P.dist;
        if (!overlapsSolid(bx, by, 14, world.map)) { e.x = bx; e.y = by; } else { e.x = p.x + Math.cos(mv) * P.dist; e.y = p.y + Math.sin(mv) * P.dist; }
        e.intangible = false; e.aronHide = 0; world.effects.burst(e.x, e.y, '#8ad8c8', 14); d.st = 'warn'; d.t = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); e.aronWarn = d.W = { kind: 'cone', ang: d.ang, arc: P.arc, len: P.reach, k: 0 }; e.aronPose = 'raise'; SFX.play('gate', 0.1); } return false; }
    if (d.st === 'warn') { d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.W.k >= 1) { e.aronWarn = null; e.aronPose = 'swing'; e.aronSwing = 0.3;
        world.eachTarget((q) => { const dx = q.x - e.x, dy = q.y - e.y, dd = Math.hypot(dx, dy); if (dd < P.reach + q.half + (aronDashing(q) ? 10 : 0) && (dd < 12 || angleDiff(Math.atan2(dy, dx), d.ang) < P.arc / 2)) aronStrike(world, e, q, P.mult); });
        world.effects.slash(e.x, e.y - 6, d.ang, P.reach, P.arc, '#8ad8c8'); world.addShake(0.25, 4); SFX.play('heavy', 0.05); d.n++; if (d.n >= P.times) { d.st = 'rest'; d.t = 0; } else { d.st = 'fade'; d.t = 0; } } return false; }
    if (d.st === 'rest') { if (d.t >= 0.4 / spd) { e.aronPose = null; return true; } return false; }
    return true; } },
  // 궁극기 — 슬픔의 종소리: 성 곳곳에서 종이 울리듯 충격파 고리가 차례로 퍼짐 (모두 간파 가능)
  sorrowBells: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { for (let i = 0; i < 12; i++) e['bell' + i] = null; e.bellC = null; const R = swordRoomRect(world); d.st = 'go'; d.t = 0; d.bells = []; for (let i = 0; i < P.bells; i++) { const near = i % 2 === 0; d.bells.push({ x: near ? clamp(p.x + randInt(-60, 60), R.x0 + 20, R.x1 - 20) : R.x0 + 30 + Math.random() * (R.x1 - R.x0 - 60), y: near ? clamp(p.y + randInt(-40, 40), R.y0 + 20, R.y1 - 20) : R.y0 + 30 + Math.random() * (R.y1 - R.y0 - 60), at: P.tele + i * P.gap, r: 0, hit: 'bell' + i, live: false }); }
      d.bells.push({ x: e.x, y: e.y, at: P.tele + P.bells * P.gap + 0.3, r: 0, hit: 'bellC', live: false, big: true }); e.aronBells = d.bells; world.screenFlash = 0.25; world.flashColor = '138,216,200'; world.showBanner('슬픔의 종소리', '퍼지는 고리를 대시로 뚫어라 — 모두 간파할 수 있다', '#8ad8c8'); SFX.play('boss', 0.1); e.aronPose = 'raise'; }
    let all = true; for (const B of d.bells) { const T = d.t * spd; if (T < B.at) { all = false; continue; } if (!B.live) { B.live = true; SFX.play('gate', 0.15); world.addShake(0.15, 3); }
      B.r = (T - B.at) * P.speed * (B.big ? 1.2 : 1); if (B.r < P.maxR * (B.big ? 1.6 : 1)) { all = false; world.eachTarget((q) => { const dd = Math.hypot(q.x - B.x, q.y - B.y); if (Math.abs(dd - B.r) < 7 + q.half) world.hitOnce(e, B.hit, q, () => aronStrike(world, e, q, P.mult)); }); } }
    if (all) { e.aronBells = null; e.aronPose = null; return true; } return false; } }
});
// ── 구리 기사 그림: 성문 위에 서 있던 거대한 구리 기사상 — 녹청 슬은 판금, 마법 룬이 빛나는 갑옷, 큰 투구의 좁은 눈구멍, 연 모양 방패와 대검
//  간파로 금이 가면 룬이 꺼지고 금빛 균열이 번짐 · 그림자 걸음 땐 안개처럼 흩어짐 · 쓰러지면 무너져 내림
function drawCopperKnight(ctx, e) {
  const t = performance.now() / 1000, dead = e.state === 'DEAD', fade = (dead ? Math.max(0, 1 - e.stateTime / 1.8) : 1) * (1 - (e.aronHide || 0) * 0.9); if (fade <= 0.02) return;
  const G = typeof game !== 'undefined' ? game : null, p = (G && G.player) || { x: e.x + 1 }, face = p.x >= e.x ? 1 : -1, crack = e.crackUntil > (G ? G.time : 0), pose = e.aronPose, sw = e.aronSwing > 0 ? e.aronSwing : 0; if (e.aronSwing > 0) e.aronSwing -= 1 / 60;
  const SC = 1.6, x = Math.round(e.x), y = Math.round(e.y), stag = e.stunT > 0 ? Math.sin(t * 30) * 1 : 0, enr = (e.phase || 1) >= 3;
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(x + stag, y);
  ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0, 12, 17, 5, 0, 0, TAU); ctx.fill();
  if (!crack && !dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * (0.16 + 0.08 * Math.sin(t * 3)); const g = ctx.createRadialGradient(0, -14, 4, 0, -14, 36); g.addColorStop(0, '#8ad8c8'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -14, 36, 0, TAU); ctx.fill(); ctx.restore(); } // 마법 갑옷의 기운
  if (dead) { ctx.rotate(Math.min(0.5, e.stateTime * 0.4) * face); ctx.translate(0, e.stateTime * 4); }
  ctx.scale(SC * face, SC);
  const CU = '#b8703a', CU2 = '#d8925a', CUd = '#7a4424', VG = '#4aa088', VGl = '#7ad0b0';
  ctx.fillStyle = CUd; ctx.fillRect(-5, 0, 4, 9); ctx.fillRect(2, 0, 4, 9); ctx.fillStyle = CU; ctx.fillRect(-5, 0, 4, 2); ctx.fillRect(2, 0, 4, 2); ctx.fillStyle = CUd; ctx.fillRect(-6, 8, 5, 2); ctx.fillRect(2, 8, 5, 2); // 다리·발
  ctx.fillStyle = '#2a4a5a'; ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-11, 6 + Math.sin(t * 2) * 1); ctx.lineTo(-3, 4); ctx.closePath(); ctx.fill(); // 등 뒤 망토 (호숫빛)
  ctx.fillStyle = CU; ctx.fillRect(-7, -15, 14, 15); ctx.fillStyle = CU2; ctx.fillRect(-7, -15, 14, 2); ctx.fillRect(-1, -13, 2, 12); ctx.fillStyle = CUd; ctx.fillRect(-7, -2, 14, 2); // 흉갑
  ctx.fillStyle = VG; ctx.fillRect(-6, -9, 3, 2); ctx.fillRect(3, -6, 3, 3); ctx.fillRect(-4, -3, 2, 1); ctx.fillStyle = VGl; ctx.fillRect(4, -6, 1, 1); // 녹청
  if (!crack) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#bfffe8'; ctx.globalAlpha = fade * (0.5 + 0.4 * Math.sin(t * 4)); ctx.fillRect(-4, -12, 1, 3); ctx.fillRect(-4, -12, 3, 1); ctx.fillRect(3, -11, 1, 4); ctx.fillRect(2, -9, 3, 1); ctx.restore(); } // 마법 룬
  else { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-1, -14); ctx.lineTo(-4, -9); ctx.lineTo(-2, -6); ctx.lineTo(-6, -2); ctx.moveTo(-4, -9); ctx.lineTo(1, -8); ctx.lineTo(4, -4); ctx.moveTo(1, -8); ctx.lineTo(5, -12); ctx.stroke(); ctx.lineWidth = 1; } // 금빛 균열
  for (const sd of [-1, 1]) { ctx.fillStyle = CU; ctx.fillRect(sd > 0 ? 6 : -10, -16, 4, 5); ctx.fillStyle = CU2; ctx.fillRect(sd > 0 ? 6 : -10, -16, 4, 1); } // 어깨
  ctx.fillStyle = CU; ctx.fillRect(-5, -25, 10, 10); ctx.fillStyle = CU2; ctx.fillRect(-5, -25, 10, 2); ctx.fillStyle = CUd; ctx.fillRect(-5, -17, 10, 2); // 큰 투구
  ctx.fillStyle = '#0a0806'; ctx.fillRect(-4, -21, 9, 2); ctx.fillRect(0, -21, 2, 5); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = crack ? '#ffd84a' : '#8affe0'; ctx.fillRect(1, -21, 3, 1); ctx.restore(); // 눈구멍 (십자)
  ctx.fillStyle = '#2a4a5a'; ctx.fillRect(-1, -29, 2, 4); ctx.fillStyle = '#8ad8c8'; ctx.fillRect(-2, -31, 3, 2); // 투구 깃
  // 방패 (앞팔)
  ctx.save(); ctx.translate(pose === 'guard' ? 8 : -8, pose === 'guard' ? -12 : -8); if (pose === 'guard') ctx.scale(1.3, 1.3); ctx.fillStyle = CUd; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(4, -6); ctx.lineTo(4, 3); ctx.lineTo(0, 9); ctx.lineTo(-4, 3); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#2a4a5a'; ctx.beginPath(); ctx.moveTo(-3, -5); ctx.lineTo(3, -5); ctx.lineTo(3, 2); ctx.lineTo(0, 7); ctx.lineTo(-3, 2); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e8ecf0'; ctx.fillRect(-1, -3, 2, 7); ctx.fillRect(-2, -1, 4, 1); ctx.restore(); // 호숫빛 방패 + 은빛 문장
  // 대검 / 창 (뒷팔)
  ctx.save(); const ang = pose === 'lance' ? 0 : pose === 'raise' ? -2.3 : sw > 0 ? -2.3 + (0.3 - sw) / 0.3 * 3.0 : 0.9; ctx.translate(7, -9); ctx.rotate(ang);
  ctx.fillStyle = CUd; ctx.fillRect(-2, -1, 5, 3); ctx.fillStyle = CU2; ctx.fillRect(2, -3, 2, 7); if (pose === 'lance') { ctx.fillStyle = '#a8a8b8'; ctx.fillRect(4, -1, 30, 2); ctx.fillStyle = '#e8ecf0'; ctx.beginPath(); ctx.moveTo(34, -3); ctx.lineTo(40, 0); ctx.lineTo(34, 3); ctx.closePath(); ctx.fill(); }
  else { ctx.fillStyle = '#c8ccd8'; ctx.fillRect(4, -1.5, 24, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(4, -1.5, 24, 1); ctx.beginPath(); ctx.moveTo(28, -1.5); ctx.lineTo(31, 0); ctx.lineTo(28, 1.5); ctx.fill(); } ctx.restore();
  if (enr && !dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; ctx.fillStyle = '#8ad8c8'; ctx.globalAlpha = fade * 0.7; ctx.fillRect(Math.round(Math.cos(a) * 12) - 1, Math.round(-12 + Math.sin(a) * 6) - 1, 2, 2); } ctx.restore(); } // 마지막 페이즈: 도는 마법 조각
  ctx.restore(); ctx.globalAlpha = 1;
  if (e.aronHide > 0 && G && Math.random() < 0.6) G.effects.part(e.x + randInt(-12, 12), e.y - randInt(0, 30), randInt(-20, 20), -20, { color: '#8ad8c8', life: 0.5, size: 2, size2: 0, add: true });
  if (dead && G && Math.random() < 0.5) G.effects.part(e.x + randInt(-14, 14), e.y - randInt(0, 30), randInt(-30, 30), -20, { color: Math.random() < 0.5 ? '#b8703a' : '#4aa088', life: 0.6, size: 2, size2: 0, grav: 160 });
}
function drawCopperWarn(ctx, e) { const typ = e.state === 'ATTACK' && e.pat ? e.pat.type : null, W0 = e.aronWarn, W = W0 && ((W0.kind === 'cone2' && typ !== 'mirrorKnight') || (W0.hold && typ !== 'delayedSweep')) ? null : W0, t = performance.now() / 1000; ctx.save();
  if (W && W.kind === 'path') { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(W.ang); ctx.globalAlpha = 0.14 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.fillRect(0, -W.w, W.len, W.w * 2); ctx.globalAlpha = 0.9; ctx.fillStyle = '#bfe8ff'; ctx.fillRect(0, -1, W.len * W.k, 2); ctx.restore(); }
  if (W && W.kind === 'cone') { ctx.globalAlpha = 0.14 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, W.len, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#bfe8ff'; ctx.beginPath(); ctx.arc(e.x, e.y, W.len * W.k, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.stroke(); }
  if (W && W.kind === 'slam') { ctx.globalAlpha = 0.2 + 0.5 * W.k; ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, 20 + 30 * (1 - W.k), 0, TAU); ctx.stroke(); ctx.lineWidth = 1; }
  if (W && W.kind === 'cone2') for (const [cx, cy, a] of W.cones) { ctx.globalAlpha = 0.14 + 0.3 * W.k; ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, W.len, a - W.arc / 2, a + W.arc / 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#bfe8ff'; ctx.beginPath(); ctx.arc(cx, cy, W.len * W.k, a - W.arc / 2, a + W.arc / 2); ctx.stroke(); }
  if (W && W.hold) { ctx.globalAlpha = W.now ? 0.55 : 0.12 + 0.12 * Math.sin(t * 25); ctx.fillStyle = W.now ? '#ffffff' : '#ff5a3a'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, W.len, W.ang - W.arc / 2, W.ang + W.arc / 2); ctx.closePath(); ctx.fill(); } // 버티는 동안 깜박임 → 진짜 번뜩임은 하얗게
  if (e.aronPose === 'guard' && e.aronGuardUntil > (typeof game !== 'undefined' ? game.time : 0)) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 8); ctx.strokeStyle = '#bfe8d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y - 10, 26, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; }
  if (W && W.hold) { if (W.now) { ctx.globalAlpha = 1; hudText(ctx, '지금!', e.x, e.y - 58, '#ffffff', 'center', 9); } }
  else if (W && W.k > 0.8 && W.kind === 'cone2') { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 30); hudText(ctx, '지금!', e.x, e.y - 58, '#bfe8ff', 'center', 8); }
  else if (W && W.k > 0.8 && (W.kind === 'cone' || W.kind === 'path')) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 30); hudText(ctx, '지금!', e.x, e.y - 58, '#bfe8ff', 'center', 8); } // 간파 타이밍
  if (e.pat && /^(gateShock|shieldCounter)$/.test(e.pat.type) && e.state === 'ATTACK' && e.aronRings) for (const r of e.aronRings) { ctx.globalAlpha = 0.85; ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x, e.y, r + 4, 0, TAU); ctx.stroke(); }
  if (e.pat && e.pat.type === 'sorrowBells' && e.state === 'ATTACK' && e.aronBells) for (const B of e.aronBells) { const T = (e.pd.t || 0); if (!B.live) { const k = clamp(1 - (B.at - T) / 0.8, 0, 1); if (k <= 0) continue; ctx.globalAlpha = 0.3 + 0.5 * k; ctx.fillStyle = '#c8a040'; ctx.fillRect(Math.round(B.x) - 3, Math.round(B.y) - 10, 6, 7); ctx.fillRect(Math.round(B.x) - 4, Math.round(B.y) - 4, 8, 2); ctx.strokeStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(B.x, B.y, 6 + 20 * (1 - k), 0, TAU); ctx.stroke(); continue; }
    if (B.r > 0 && B.r < 400) { ctx.globalAlpha = 0.85; ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = B.big ? 4 : 3; ctx.beginPath(); ctx.arc(B.x, B.y, B.r, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; } } // 종 + 퍼지는 고리
  ctx.restore(); ctx.globalAlpha = 1; }

// ── [사용자 요청] 구리 기사 변칙 패턴
class CopperPhantom { // 거울 기사: 반투명한 구리 기사의 환영
  constructor(e, x, y) { this.e = e; this.x = x; this.y = y; this.alive = true; this.fx = { x, y, state: 'CHASE', stateTime: 0, phase: e.phase, aronHide: 0.45, aronPose: 'raise', aronSwing: 0 }; }
  update() { const e = this.e; if (!e.alive || e.aronPhantom !== this || e.state !== 'ATTACK' || !e.pat || e.pat.type !== 'mirrorKnight') { this.alive = false; if (e.aronPhantom === this) e.aronPhantom = null; } } // 패턴이 끊기면 환영도 사라짐
  render(ctx) { this.fx.aronPose = this.e.aronPose; this.fx.aronSwing = this.e.aronSwing; this.fx.x = this.x; this.fx.y = this.y; drawCopperKnight(ctx, this.fx); }
}
Object.assign(BOSS_PATTERNS, {
  // 시간차 휩쓸기: 예고가 꽉 찬 뒤에도 바로 베지 않고 들쭉날쭉하게 버팀 — 칼이 번뜩이는 순간(진짜 '지금!')에 대시해야 간파 (일찍 대시하면 헛방)
  delayedSweep: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.k = d.k || 0;
    if (!d.st) { d.st = 'step'; d.t = 0; }
    if (d.st === 'step') { const dx = p.x - e.x, dy = p.y - e.y, dd = Math.hypot(dx, dy) || 1; if (dd > P.reach * 0.6 && d.t < 0.7 / spd) { moveAndCollide(e, dx / dd * 150 * spd * dt, dy / dd * 150 * spd * dt, world.map); return false; }
      d.st = 'warn'; d.t = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); d.hold = P.holdMin + Math.random() * (P.holdMax - P.holdMin); e.aronWarn = d.W = { kind: 'cone', ang: d.ang, arc: P.arc, len: P.reach, k: 0, hold: false }; e.aronPose = 'raise'; return false; }
    if (d.st === 'warn') { const T = P.tele / spd; d.W.k = Math.min(1, d.t / T); if (d.t >= T) { d.W.hold = true; if (!d.said) { d.said = true; world.effects.text(e.x, e.y - 50, '…', '#bfe8ff'); } }
      d.W.now = d.t >= T + (d.hold - 0.14) / spd; // 진짜 번뜩임 (0.14초 전)
      if (d.t >= T + d.hold / spd) { e.aronWarn = null; e.aronPose = 'swing'; e.aronSwing = 0.3; d.said = false;
        world.eachTarget((q) => { const dx = q.x - e.x, dy = q.y - e.y, dd = Math.hypot(dx, dy); if (dd < P.reach + q.half + (aronDashing(q) ? 10 : 0) && (dd < 12 || angleDiff(Math.atan2(dy, dx), d.ang) < P.arc / 2)) aronStrike(world, e, q, P.mult); });
        world.effects.slash(e.x, e.y - 6, d.ang, P.reach, P.arc, '#8ad8c8'); world.effects.slash(e.x, e.y - 6, d.ang, P.reach * 0.7, P.arc * 0.8, '#ffffff'); world.addShake(0.3, 5); SFX.play('heavy', 0.05);
        d.k++; if (d.k >= P.times) { d.st = 'rest'; d.t = 0; } else { d.st = 'step'; d.t = 0; } } return false; }
    if (d.st === 'rest') { if (d.t >= 0.45 / spd) { e.aronPose = null; return true; } return false; }
    return true; } },
  // 거울 기사: 내 반대편에 구리 기사의 환영이 나타나 앞뒤에서 동시에 벰 — 둘 중 하나에 파고들어 간파하거나 옆으로 빠져야 함
  mirrorKnight: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; d.k = d.k || 0;
    if (!d.st) { const mx = 2 * p.x - e.x, my = 2 * p.y - e.y, ok = !overlapsSolid(mx, my, 12, world.map), R = swordRoomRect(world); d.px = ok ? mx : clamp(mx, R.x0 + 20, R.x1 - 20); d.py = ok ? my : clamp(my, R.y0 + 20, R.y1 - 20);
      const Ph = new CopperPhantom(e, d.px, d.py); e.aronPhantom = Ph; world.zones.push(Ph); world.effects.burst(d.px, d.py, '#8ad8c8', 16); world.effects.text(d.px, d.py - 50, '거울 기사', '#8ad8c8', true); SFX.play('gate', 0.12);
      d.st = 'warn'; d.t = 0; d.a1 = Math.atan2(p.y - e.y, p.x - e.x); d.a2 = Math.atan2(p.y - d.py, p.x - d.px); e.aronWarn = d.W = { kind: 'cone2', cones: [[e.x, e.y, d.a1], [d.px, d.py, d.a2]], arc: P.arc, len: P.reach, k: 0 }; e.aronPose = 'raise'; }
    if (d.st === 'warn') { d.W.cones[0][0] = e.x; d.W.cones[0][1] = e.y; d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.W.k >= 1) { e.aronWarn = null; e.aronPose = 'swing'; e.aronSwing = 0.3; e.mirA = null; e.mirB = null;
        for (const [cx, cy, a, key] of [[e.x, e.y, d.a1, 'mirA'], [d.px, d.py, d.a2, 'mirB']]) { world.eachTarget((q) => { const dx = q.x - cx, dy = q.y - cy, dd = Math.hypot(dx, dy); if (dd < P.reach + q.half + (aronDashing(q) ? 10 : 0) && (dd < 12 || angleDiff(Math.atan2(dy, dx), a) < P.arc / 2)) world.hitOnce(e, 'mirHit', q, () => aronStrike(world, e, q, P.mult)); }); world.effects.slash(cx, cy - 6, a, P.reach, P.arc, '#8ad8c8'); }
        e.mirHit = null; world.addShake(0.35, 6); SFX.play('heavy', 0.06); d.st = 'rest'; d.t = 0; } return false; }
    if (d.st === 'rest') { if (d.t >= 0.5 / spd) { e.aronPhantom = null; e.aronPose = null; world.effects.burst(d.px, d.py, '#8ad8c8', 10); return true; } return false; }
    return true; } },
  // 반격 자세: 방패를 세우고 멈춤 — 이때 때리면 피해가 막히고 곧바로 빠른 충격파 고리 + 휩쓸기로 반격 (반격을 간파하면 큰 기회), 안 때리면 그냥 풀림
  shieldCounter: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.st) { d.st = 'guard'; d.t = 0; e.aronGuardUntil = world.time + P.guard / spd; e.aronCountered = false; e.aronPose = 'guard'; world.effects.text(e.x, e.y - 50, '방패를 세웠다 — 섣불리 치지 마라', '#bfe8d8', true); SFX.play('gate', 0.1); }
    if (d.st === 'guard') { if (e.aronCountered) { d.st = 'wind'; d.t = 0; e.aronGuardUntil = 0; d.ang = Math.atan2(p.y - e.y, p.x - e.x); e.aronWarn = d.W = { kind: 'cone', ang: d.ang, arc: P.arc, len: P.reach, k: 0 }; e.aronPose = 'raise'; world.effects.text(e.x, e.y - 50, '반격!', '#ff8a6a', true); SFX.play('heavy', 0.06); return false; }
      if (world.time >= e.aronGuardUntil) { e.aronPose = null; return true; } return false; }
    if (d.st === 'wind') { d.W.k = Math.min(1, d.t / (P.tele / spd)); if (d.W.k >= 1) { e.aronWarn = null; e.aronPose = 'swing'; e.aronSwing = 0.3; e.cntHit = null;
        world.eachTarget((q) => { const dx = q.x - e.x, dy = q.y - e.y, dd = Math.hypot(dx, dy); if (dd < P.reach + q.half + (aronDashing(q) ? 10 : 0) && (dd < 12 || angleDiff(Math.atan2(dy, dx), d.ang) < P.arc / 2)) world.hitOnce(e, 'cntHit', q, () => aronStrike(world, e, q, P.mult)); });
        world.effects.slash(e.x, e.y - 6, d.ang, P.reach, P.arc, '#ff8a6a'); world.addShake(0.3, 5); d.st = 'ring'; d.t = 0; d.r = 20; e.cntRing = null; } return false; }
    if (d.st === 'ring') { d.r += P.ringSpeed * spd * dt; e.aronRings = d.r < P.maxR ? [d.r] : null; world.eachTarget((q) => { const dd = Math.hypot(q.x - e.x, q.y - e.y); if (Math.abs(dd - d.r) < 7 + q.half && d.r < P.maxR) world.hitOnce(e, 'cntRing', q, () => aronStrike(world, e, q, P.mult)); });
      if (d.r >= P.maxR) { e.aronRings = null; e.aronPose = null; return true; } return false; }
    return true; } }
});

// ════════════════════════════════════════════
// [사용자 결정] ⑥ 캄란의 언덕 (엑스칼리버) — 왕좌에서 아서 왕을 이겨 '101번째 원탁의 기사'가 되고 성검의 칼집을 받아야 열림
//  전승: 캄란 전투에서 아서는 모드레드를 창으로 꿰뚫었고, 모드레드는 창을 타고 몸을 밀어 넣어 왕에게 마지막 일격을 가했다.
//   죽어 가는 왕의 명으로 베디비어는 검을 호수에 돌려보내려 했지만 두 번 갈대숲에 숨겼고, 세 번째에야 던졌다 —
//   흰 비단 소매의 손이 물 위로 솟아 검을 받아 세 번 휘두른 뒤 가라앉았다.
//  [사용자 결정] 이 게임에서는 베디비어가 끝내 던지지 못하고 검을 품어 왔고, 그 사이 빛이 바랜 것이 '잔광의 성검'.
//  이 던전: 아서 왕이 맡긴 잔광의 성검을 품고 캄란을 넘어(모드레드의 군세·모드레드) 호수에 던짐 → 손이 빛을 되돌려, 이번엔 가라앉지 않고 당신에게 내민다.
//  보스전 패러다임: ① 캄란의 군세 — 붉은 안개 속에서 반역의 병사가 계속 일어섬
//   ② 최후의 일격 — 쓰러지는 순간 다시 일어나 2~3번 일직선으로 몸을 던짐 [사용자 요청 변칙: 횟수·고정 시점 무작위, 헛몸짓, 지나간 자리에 붉은 번개]
//  수치는 [제안] · 대사는 [임시]
// ════════════════════════════════════════════
const CAMLANN_INTRO_LINES = [ // [임시]
  '해가 지지 않는 언덕, 캄란. 왕과 반역자가 서로를 찌른 마지막 전장.',
  '빛을 잃어 가는 엑스칼리버 — 잔광의 성검을 품에 안고 언덕을 오르자, 붉은 안개 속에서 쓰러졌던 군세가 일어선다.',
  '「…또 너냐. 이번엔 아버지의 검까지 품고 왔군.」',
  '「그 검은 누구에게도 넘기지 않는다. 호수에도, 너에게도.」'
];
const CAMLANN_WIN_LINES = [ // [임시] 왕이 맡긴 빛 잃은 검을 호수에 — 손이 빛을 되돌려 엑스칼리버로
  '언덕 아래 호숫가. 바람에 실려 은빛 팔의 기사, 베디비어의 목소리가 들려온다.',
  '「나는 끝내 던지지 못했습니다. 너무 아름다워서… 그리고, 왕을 보내 드리고 싶지 않아서.」',
  '「그 사이 검은 빛을 잃어 갔지요. 이제는 당신이 던져 주십시오 — 왕께서 맡기신 분이니까.」',
  '잔광의 성검이 호수 한가운데로 날아간다. 흰 비단 소매의 손이 물 위로 솟아 검을 받아 든다.',
  '손은 검을 세 번 휘두른다. 그리고 — 이번에는 가라앉지 않는다. 검끝이 천천히 당신을 향한다.',
  '「101번째 원탁의 기사여. 검이 이제 당신을 인정한다.」',
  '칼집이 검을 부르듯 울리고, 성검이 다시 빛을 되찾는다 — 승리의 검, 엑스칼리버.'
];
const CAMLANN_AGAIN_LINES = [ // [임시] 이미 엑스칼리버를 가진 뒤 다시 도전했을 때 — 짧게
  '다시 캄란의 호숫가. 흰 비단 소매의 손이 물 위로 솟는다.',
  '손은 이미 당신을 안다는 듯 검을 한 번 들어 보이고, 고요히 물속으로 가라앉는다.'
];
function camlannLastStrike(world, e) { // 체력이 다하는 순간: 한 번 더 일어나 최후의 일격
  if (e.lastStrike) return; e.lastStrike = 'go'; e.camlannInv = true;
  e.phase = 3; camlannForce(world, e);
  world.announceBossSkill(e, '최후의 일격'); world.effects.text(e.x, e.y - 56, '「아직이다… 아직 끝나지 않았어!」', '#ff8a8a', true);
  world.showBanner('최후의 일격', '모드레드가 쓰러질 때까지 몸을 던진다 — 몇 번일지, 언제 방향이 굳을지 모른다', '#ff5a5a'); world.addShake(0.4, 6); SFX.play('heavy', 0.1); }
function camlannForce(world, e) { // 최후의 일격을 (다시) 시작 — 페이즈 전환·경직 등으로 끊겨도 체력 1·무적으로 남지 않게
  if (e.ult) { endUltimate(e, world); e.ult = false; } e.laser = null; e.fade = 1; e.stunT = 0; e.chainT = 0; e.phase = Math.max(e.phase || 1, 3);
  for (const b of world.enemyBullets) b.alive = false; // 마지막 일격만 보이게 탄은 걷음
  e.pat = { type: 'mordredLast', name: '최후의 일격', tele: 1.35, lockMin: 0.22, lockMax: 0.5, feint: 0.4, minN: 2, maxN: 3, turn: 0.35, speed: 760, len: 360, w: 16, mult: 2.2, trailStep: 30, trailR: 16, trailDelay: 0.55 }; e.pd = {}; e.setState('ATTACK'); }
BOSS_PATTERNS.mordredLast = { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt; // [사용자 요청] 변칙: 몇 번 던질지 모름(2~3번) · 고정 시점이 매번 다름 · 헛몸짓(가짜 출발) · 지나간 자리에 붉은 번개
  const warn = (T) => { d.st = 'warn'; d.t = 0; d.T = T; d.lockAt = T - (P.lockMin + Math.random() * (P.lockMax - P.lockMin)); d.feintAt = Math.random() < P.feint ? T * (0.45 + Math.random() * 0.2) : -1; d.feinted = false;
    d.ang = Math.atan2(p.y - e.y, p.x - e.x); e.camWarn = d.W = { ang: d.ang, len: P.len, w: P.w, k: 0, locked: false, n: d.k + 1 }; };
  if (!d.st) { d.total = P.minN + Math.floor(Math.random() * (P.maxN - P.minN + 1)); d.k = 0; warn(P.tele); }
  if (d.st === 'warn') { const W = d.W;
    if (d.feintAt > 0 && !d.feinted && d.t >= d.feintAt) { d.feinted = true; moveAndCollide(e, Math.cos(d.ang) * 16, Math.sin(d.ang) * 16, world.map); // 헛몸짓: 튀어 나가는 척 → 다시 겨눔
      world.effects.text(e.x, e.y - 50, '…!', '#ffb0b0'); world.effects.ring(e.x, e.y, 18, '#ff5a5a'); SFX.play('dash', 0.08); d.t = d.T * 0.3; d.lockAt = d.T - (P.lockMin + Math.random() * (P.lockMax - P.lockMin)); W.locked = false; W.feintT = 0.25; }
    if (W.feintT > 0) W.feintT -= dt;
    if (!W.locked) { d.ang = Math.atan2(p.y - e.y, p.x - e.x); if (d.t >= d.lockAt) W.locked = true; } W.ang = d.ang; W.k = Math.min(1, d.t / d.T);
    if (d.t >= d.T) { d.st = 'lunge'; d.t = 0; d.dist = 0; d.trail = 0; e.lastHit = null; e.camWarn = null; world.addShake(0.3, 6); SFX.play('dash', 0.2); } return false; }
  if (d.st === 'lunge') { const step = P.speed * dt, ux = Math.cos(d.ang), uy = Math.sin(d.ang), ox = e.x, oy = e.y; moveAndCollide(e, ux * step, uy * step, world.map); const moved = Math.hypot(e.x - ox, e.y - oy); d.dist += step;
    for (let i = 0; i < 3; i++) world.effects.part(e.x + randInt(-6, 6), e.y + randInt(-8, 4), -ux * 60, -uy * 60, { color: i % 2 ? '#ff3a3a' : '#ffb0b0', life: 0.4, size: 2, size2: 0, add: true });
    if (d.dist - d.trail >= P.trailStep) { d.trail = d.dist; world.hazards.push(new Hazard(e.x, e.y, { r: P.trailR, delay: P.trailDelay, damage: Math.round(e.damage * 0.8), bullets: 0, color: '#ff3a3a' })); } // 지나간 자리에 붉은 번개
    world.eachTarget((q) => { if (Math.hypot(q.x - e.x, q.y - e.y) < P.w + q.half + 4) world.hitOnce(e, 'lastHit', q, () => { world.damagePlayer(Math.round(e.damage * P.mult)); return true; }); });
    if (d.dist >= P.len || moved < step * 0.3) { d.k++; world.effects.burst(e.x, e.y, '#ff3a3a', 14); world.addShake(0.3, 6);
      if (d.k < d.total) { d.st = 'turn'; d.t = 0; world.effects.text(e.x, e.y - 50, pick(['「아직이다…!」', '「쓰러질 것 같으냐!」', '「아버지의 검을… 내놔!」']), '#ff8a8a', true); } else { d.st = 'fall'; d.t = 0; } } return false; }
  if (d.st === 'turn') { if (d.t >= P.turn) warn(P.tele * (d.k === 1 ? 0.75 : 0.6)); return false; } // 다음 던짐은 예고가 점점 짧아짐
  if (d.st === 'fall') { if (d.t >= 0.9) { e.lastStrike = 'done'; e.camlannInv = false; world.effects.text(e.x, e.y - 50, '「…아버지…」', '#ffb0b0', true);
      world.damageEnemy(e, { damage: 1e9, mods: p.mods, knockback: 0, owner: p }, 0, 0); return !e.alive ? false : true; } return false; } // 죽었으면 false (true면 AI가 DEAD 상태를 RECOVERY로 덮어씀)
  return true; } };
function drawCamlannWarn(ctx, e) { const W = e.camWarn; if (!W || e.state !== 'ATTACK' || !e.pat || e.pat.type !== 'mordredLast') return; const t = performance.now() / 1000;
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(W.ang); ctx.globalAlpha = 0.16 + 0.34 * W.k; ctx.fillStyle = W.feintT > 0 ? '#ffffff' : '#ff2a2a'; ctx.fillRect(0, -W.w, W.len, W.w * 2);
  ctx.globalAlpha = 0.9; ctx.fillStyle = W.locked ? '#ffffff' : '#ffb0b0'; ctx.fillRect(0, -1, W.len * W.k, 2); for (let x = 24; x < W.len * W.k; x += 22) { ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x + 7, 0); ctx.lineTo(x, 6); ctx.fill(); }
  ctx.restore(); if (W.locked) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 30); hudText(ctx, '방향 고정!', e.x, e.y - 60, '#ffffff', 'center', 8); } ctx.globalAlpha = 1; }
TRIALS.camlann = {
  id: 'camlann', title: '캄란의 언덕', color: '#ffe9a0', intro: '왕과 반역자가 서로를 찌른 마지막 전장', sword: 'treasure_excalibur', swordProp: 'samite', reward: 0, againReward: 500,
  confirm: ['[전설의 재현] 빛을 잃은 성검을 품고 캄란을 넘어 호수로 갑니다 — 반역의 기사 모드레드의 원한이 아직 언덕에 남아 있습니다', '붉은 안개 속에서 반역의 병사가 끝없이 일어섭니다 · 모드레드는 쓰러지는 순간 다시 일어나 몇 번이고 일직선으로 몸을 던집니다 — 헛몸짓에 속지 마세요'],
  again: '지거나 그만둬도 잃는 것은 없고, 언제든 웨일랜드에게서 다시 길을 들을 수 있습니다',
  winText: '엑스칼리버를 손에 넣었습니다', winSub: '보구 엑스칼리버 — 로비의 보구 보관대에서 장착할 수 있습니다', winLines: (had) => (had ? CAMLANN_AGAIN_LINES : CAMLANN_WIN_LINES), introLines: () => CAMLANN_INTRO_LINES,
  world: 9,
  W: { name: '캄란의 언덕', boss: 'boss_mordred_camlann', trial: true, rooms: 3, waves: 2, sanctum: false, deep: false, arena: [45, 27], mid: [21, 13],
    enemies: [['enemy_camguard_001', 3], ['enemy_camxbow_001', 2], ['enemy_cammonk_001', 1]],
    palette: { style: 'cave', accent: '#ff7a5a', floor: ['#4a3830', '#4c3a32'], corridor: ['#3a2a24', '#3c2c26'], wall: '#4a3028', wallTop: '#6a4434', wallFace: '#8a5a44', faceLine: '#7a4a38', deco: 'rgba(255,122,90,0.3)' } },
  kit: { hp: 140, rarity: ['legendary', 'epic'], lv: 5, buffs: 4 },
  setup(game) { game.camlannT = 6; game.camlannTip = false; },
  onKill(game, e) { if (e.def.camlann) for (const q of game.enemies) if (q !== e && q.alive) { q.alive = false; q.hp = 0; q.setState('DEAD'); q.rewardGiven = true; } },
  tick(game, dt) { const B = game.enemies.find((e) => e.alive && e.def.camlann && e.state !== 'SPAWN' && e.state !== 'INTRO' && (e.state !== 'PHASE' || e.lastStrike !== 'go')); if (!B) return; const step = dt || 1 / 60;
    if (!game.camlannTip) { game.camlannTip = true; game.showBanner('캄란의 군세', '붉은 안개 속에서 반역의 병사가 계속 일어선다', '#ff7a5a'); }
    if (B.lastStrike === 'go' && !(B.state === 'ATTACK' && B.pat && B.pat.type === 'mordredLast')) camlannForce(game, B);
    if (B.lastStrike) return; game.camlannT -= step; if (game.camlannT > 0) return; game.camlannT = [0, 10, 8, 6.5][B.phase || 1];
    const br = myRoom(game), R = swordRoomRect(game); let alive = game.enemies.filter((q) => q.alive && !q.def.boss).length, k = 0;
    for (let i = 0; i < 12 && k < 3 && alive < 7; i++) { const x = randInt(R.x0 + 20, R.x1 - 20), y = randInt(R.y0 + 20, R.y1 - 20); if (overlapsSolid(x, y, 8, game.map) || Math.hypot(x - game.player.x, y - game.player.y) < 90) continue;
      const q = game.spawnEnemy(pick(['enemy_camguard_001', 'enemy_camguard_001', 'enemy_camxbow_001']), x, y, br); if (!q) continue; alive++; k++;
      game.effects.burst(x, y, '#ff5a3a', 10); for (let j = 0; j < 6; j++) game.effects.part(x + randInt(-8, 8), y + 4, randInt(-10, 10), -30 - Math.random() * 30, { color: '#ff7a5a', life: 0.8, size: 2, size2: 0, add: true }); }
    if (k) game.effects.text(B.x, B.y - 56, '반역의 병사가 일어선다', '#ff7a5a'); },
  hud(ctx, game) { const B = game.enemies.find((e) => e.def.camlann && e.alive); if (!B) return; const y = 44;
    hudText(ctx, B.lastStrike ? '최후의 일격 — 헛몸짓에 속지 말고, 방향이 고정된 뒤 옆으로 피하라' : `캄란의 군세 — 다음 병사까지 ${Math.max(0, Math.ceil(game.camlannT || 0))}초`, VIEW_W / 2, y, B.lastStrike ? '#ffffff' : '#ffb0a0', 'center', 7); }
};
SWORD_DUNGEONS.treasure_excalibur.trial = 'camlann'; SWORD_DUNGEONS.treasure_excalibur.name = '캄란의 언덕';
SWORD_DUNGEONS.treasure_excalibur.lock = (sv) => (sv.merlin && sv.merlin.quest >= 22 && (sv.treasures || []).includes('treasure_scabbard') ? null : '자격 불충분 — 검이 당신을 인정하지 않음'); /* [사용자 결정] 왕좌에서 아서 왕을 이기고 성검의 칼집을 받아야 */
// 호수의 손 (흰 비단 소매) — SwordHoard 'samite' 그리기
(() => { const R0 = SwordHoard.prototype.render, L0 = SwordHoard.prototype.label;
  SwordHoard.prototype.label = function () { if (this.T.swordProp === 'samite') return this.taken ? null : '[E] 빛을 잃은 성검을 호수에 돌려보낸다'; return L0.call(this); };
  SwordHoard.prototype.render = function (ctx, game) { if (this.T.swordProp !== 'samite') return R0.call(this, ctx, game); const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0;
    ctx.fillStyle = '#1a3a52'; ctx.beginPath(); ctx.ellipse(x, y + 4, 40, 13, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#26587a'; ctx.beginPath(); ctx.ellipse(x, y + 3, 35, 10, 0, 0, TAU); ctx.fill(); // 호수
    ctx.fillStyle = '#4a6a3a'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rx = x + Math.cos(a) * 38, ry = y + 4 + Math.sin(a) * 12; ctx.fillRect(Math.round(rx), Math.round(ry - 7), 1, 8); ctx.fillRect(Math.round(rx + 2), Math.round(ry - 5), 1, 6); } // 갈대 (베디비어가 검을 숨긴 곳)
    ctx.strokeStyle = 'rgba(200,232,255,0.55)'; for (let i = 0; i < 3; i++) { const u = (t * 0.45 + i / 3) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(x, y + 3, 4 + u * 28, 1.5 + u * 8, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    if (this.taken) { const u = Math.min(1, (t - (this.takenT || t)) / 1.2); // 손이 검을 세 번 휘두름
      const rise = Math.min(1, u * 3), sw = Math.sin(Math.min(1, u) * Math.PI * 6) * 0.6; this.drawHand(ctx, x, y, rise, sw, t); return; }
    this.drawHand(ctx, x, y, 0.55 + 0.05 * Math.sin(t * 1.5), 0, t, true); };
  SwordHoard.prototype.drawHand = function (ctx, x, y, rise, sw, t, dim) { const hy = Math.round(y + 2 - 20 * rise);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 40, y - 90, 80, 92); ctx.clip(); // 수면 아래는 가림
    ctx.fillStyle = '#f0f0f4'; ctx.fillRect(x - 3, hy, 7, 24); ctx.fillStyle = '#d0d4e0'; ctx.fillRect(x + 2, hy, 2, 24); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, hy, 9, 2); // 흰 비단 소매
    ctx.fillStyle = '#f0d8c8'; ctx.fillRect(x - 2, hy - 5, 5, 5); // 손
    ctx.translate(x + 0.5, hy - 3); ctx.rotate(sw);
    if (!dim) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + 0.2 * Math.sin(t * 4); const g = ctx.createRadialGradient(0, -24, 0, 0, -24, 34); g.addColorStop(0, '#fff4c0'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-34, -60, 68, 70); ctx.restore(); }
    ctx.fillStyle = dim ? '#8a8a90' : '#f4f0e0'; ctx.fillRect(-1, -46, 3, 40); ctx.fillStyle = dim ? '#a8a8b0' : '#ffffff'; ctx.fillRect(0, -46, 1, 40); // 칼날 (빛을 잃은 성검 → 되살아남)
    ctx.fillStyle = dim ? '#6a6050' : '#ffd84a'; ctx.fillRect(-7, -6, 15, 3); ctx.fillStyle = '#3a4a8a'; ctx.fillRect(-1, -3, 3, 6); ctx.fillStyle = dim ? '#6a6050' : '#ffd84a'; ctx.fillRect(-2, 3, 5, 2); // 코등이·자루
    ctx.restore(); };
  const I0 = SwordHoard.prototype.interact; SwordHoard.prototype.interact = function (game) { if (this.T.swordProp === 'samite' && !this.taken) this.takenT = game.time; return I0.call(this, game); };
})();

// ════════════════════════════════════════════
// [사용자 요청] 카멜롯 8층 베디비어 변칙 패턴 — 수치 [제안]
//  ① 갈대숲의 망설임(reedThrow): 전승 속 베디비어는 검을 두 번 갈대숲에 숨기고 세 번째에야 던졌다.
//     검을 던지는 조준선이 3번 그어지지만 진짜는 하나 — 대개 세 번째지만 아닐 때도 있음. 마지막 0.25초에 진짜 선만 하얗게 굳고 가짜는 흩어짐.
//     진짜 검은 선을 따라 날아갔다가 같은 길로 되돌아옴 (두 번 맞을 수 있음)
//  ② 은빛 팔의 예측(armPredict): 아가트람이 내려칠 곳을 '지금 위치 / 가려는 곳(예측) / 방금 있던 곳' 중 무작위로 고름 — 겉모습은 같음
// ════════════════════════════════════════════
Object.assign(BOSS_PATTERNS, {
  reedThrow: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (d.real === undefined) { d.real = Math.random() < P.realLast ? P.throws - 1 : randInt(0, P.throws - 2); d.i = 0; d.st = 'aim'; d.t = 0; e.bediWarn = d.W = []; }
    const T = P.tele / spd, R = P.reveal / spd;
    if (d.st === 'aim') { if (!d.L) { d.L = { kind: 'line', x: e.x, y: e.y, ang: 0, len: P.len, w: P.w, k: 0, real: d.i === d.real, reveal: false }; d.W.push(d.L); }
      const L = d.L; L.x = e.x; L.y = e.y; if (d.t < T - R) L.ang = Math.atan2(p.y - e.y, p.x - e.x); L.k = Math.min(1, d.t / T); L.reveal = d.t >= T - R;
      if (d.t >= T) { const ex = L.x + Math.cos(L.ang) * L.len, ey = L.y + Math.sin(L.ang) * L.len;
        if (L.real) { world.eachTarget((q) => { if (segmentCircleHit(L.x, L.y, ex, ey, q.x, q.y, L.w + q.half) >= 0) world.damagePlayer(Math.round(e.damage * P.mult)); });
          world.effects.beamline(L.x, L.y, ex, ey, 2, '#ffffff'); world.effects.beamline(L.x, L.y, ex, ey, 1, '#a0d0ff'); world.addShake(0.25, 4); SFX.play('excal', 0.12);
          d.ret = { x0: L.x, y0: L.y, x1: ex, y1: ey }; L.returning = true; L.k = 1; d.st = 'return'; d.t = 0; }
        else { world.effects.burst(ex * 0.3 + L.x * 0.7, ey * 0.3 + L.y * 0.7, '#8ab070', 8); if (!d.said) { d.said = true; world.effects.text(e.x, e.y - 50, '「…아니, 아직은.」', '#c8e0ff'); } d.W.splice(d.W.indexOf(L), 1); d.L = null; d.st = 'gap'; d.t = 0; d.i++; } }
      return false; }
    if (d.st === 'return') { const L = d.L; L.retK = Math.min(1, d.t / (P.retTele / spd)); // 되돌아오는 검: 같은 선을 다시 훑음
      if (d.t >= P.retTele / spd) { const r = d.ret; world.eachTarget((q) => { if (segmentCircleHit(r.x1, r.y1, r.x0, r.y0, q.x, q.y, L.w + q.half) >= 0) world.damagePlayer(Math.round(e.damage * P.mult * 0.7)); });
        world.effects.beamline(r.x1, r.y1, r.x0, r.y0, 2, '#a0d0ff'); d.W.splice(d.W.indexOf(L), 1); d.L = null; d.i++; d.st = d.i >= P.throws ? 'rest' : 'gap'; d.t = 0; }
      return false; }
    if (d.st === 'gap') { if (d.t >= P.gap / spd) { if (d.i >= P.throws) { d.st = 'rest'; d.t = 0; } else { d.st = 'aim'; d.t = 0; } } return false; }
    if (d.st === 'rest') { if (d.t >= 0.3 / spd) { e.bediWarn = null; return true; } return false; }
    return true; } },
  armPredict: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd, p = world.player; d.t = (d.t || 0) + dt;
    if (!d.hist) { d.hist = []; d.n = 0; d.next = 0; e.bediWarn = d.W = []; d.vx = 0; d.vy = 0; d.lx = p.x; d.ly = p.y; }
    d.vx = d.vx * 0.85 + (p.x - d.lx) / Math.max(dt, 1e-3) * 0.15; d.vy = d.vy * 0.85 + (p.y - d.ly) / Math.max(dt, 1e-3) * 0.15; d.lx = p.x; d.ly = p.y; // 움직임 추적
    d.hist.push([d.t, p.x, p.y]); while (d.hist.length && d.hist[0][0] < d.t - 0.8) d.hist.shift();
    if (d.n < P.strikes && d.t >= d.next) { const mode = pick(['now', 'lead', 'lead', 'lag']); let tx = p.x, ty = p.y;
      if (mode === 'lead') { tx += d.vx * P.lead; ty += d.vy * P.lead; } else if (mode === 'lag') { const h = d.hist[0]; tx = h[1]; ty = h[2]; }
      if (overlapsSolid(tx, ty, 6, world.map)) { tx = p.x; ty = p.y; }
      d.W.push({ kind: 'circle', x: tx, y: ty, r: P.r, k: 0, t0: d.t }); d.n++; d.next = d.t + P.interval / spd; }
    for (const C of d.W.slice()) { C.k = Math.min(1, (d.t - C.t0) / (P.tele / spd));
      if (C.k >= 1) { world.eachTarget((q) => { if (Math.hypot(q.x - C.x, q.y - C.y) < C.r + q.half) world.damagePlayer(Math.round(e.damage * P.mult)); });
        world.effects.ring(C.x, C.y, C.r, '#ffffff'); world.effects.burst(C.x, C.y, '#a0d0ff', 12); world.addShake(0.15, 3); SFX.play('heavy', 0.04);
        for (let i = 0; i < P.bullets; i++) world.enemyShoot(C.x, C.y, i / P.bullets * TAU, e.def.bulletSpeed * 0.8, Math.round(e.damage * 0.6), '#a0d0ff', 3);
        d.W.splice(d.W.indexOf(C), 1); } }
    if (d.n >= P.strikes && !d.W.length) { if (!d.end) d.end = d.t; if (d.t - d.end >= 0.3 / spd) { e.bediWarn = null; return true; } }
    return false; } }
});
function drawBediWarn(ctx, e) { const W = e.bediWarn; if (!W || e.state !== 'ATTACK' || !e.pat || !/^(reedThrow|armPredict)$/.test(e.pat.type)) return; const t = performance.now() / 1000; ctx.save();
  for (const L of W) {
    if (L.kind === 'line') { ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.ang);
      if (L.returning) { ctx.globalAlpha = 0.25 + 0.4 * (L.retK || 0); ctx.fillStyle = '#a0d0ff'; ctx.fillRect(0, -L.w, L.len, L.w * 2); ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffffff'; ctx.fillRect(L.len * (1 - (L.retK || 0)), -1, L.len * (L.retK || 0), 2); }
      else if (L.reveal && !L.real) { ctx.globalAlpha = 0.35 * (1 - L.k) + 0.1; ctx.strokeStyle = '#8ab070'; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L.len, 0); ctx.stroke(); ctx.setLineDash([]); } // 가짜: 흩어짐 (갈대숲에 숨김)
      else { ctx.globalAlpha = 0.14 + 0.3 * L.k; ctx.fillStyle = L.reveal ? '#ffffff' : '#ff5a3a'; ctx.fillRect(0, -L.w, L.len, L.w * 2); ctx.globalAlpha = 0.9; ctx.fillStyle = L.reveal ? '#ffffff' : '#c8e0ff'; ctx.fillRect(0, -1, L.len * L.k, 2); }
      ctx.restore(); }
    if (L.kind === 'circle') { ctx.globalAlpha = 0.15 + 0.3 * L.k; ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#c8e0ff'; ctx.beginPath(); ctx.arc(L.x, L.y, L.r * L.k, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 20); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(L.x) - 1, Math.round(L.y) - 4, 2, 8); ctx.fillRect(Math.round(L.x) - 4, Math.round(L.y) - 1, 8, 2); }
  }
  ctx.restore(); ctx.globalAlpha = 1; }
