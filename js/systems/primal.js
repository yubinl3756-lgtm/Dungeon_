// ════════════════════════════════════════════
// 심층 70 보스: 시원체 (始原體) [사용자 요청: 70층 시원체 보스]
//  태고룡이 말한 '첫 번째 생명의 분신'의 파편 가운데 처음의 모습을 가장 많이 간직한 것 — 덩굴·뼈·빛이 엉킨 몸
//  전용 그림(맥박 치는 핵 · 갈비뼈 · 덩굴 · 페이즈마다 피어나는 꽃) + 고유 패턴 8종 + 씨앗·파편 기믹
//  디자인·패턴·수치는 Claude가 정한 [제안], 대사는 [임시]
// ════════════════════════════════════════════
const PRIMAL_COL = ['#9aff9a', '#fff0c0', '#f0c8ff']; // 페이즈별 핵의 빛: 생명(초록) → 뼈(상아) → 개화(연보라)
const PRIMAL_SKIN = 'skin_u_primordial';

// ── 대사 [임시]
const PRIMAL_ARRIVAL_LINES = [ // 심층 70에 처음 도착
  '마지막 계단을 내려서자, 발밑이 돌이 아니라 무언가 부드럽고 따뜻한 것으로 바뀐다.',
  '벽과 천장을 뒤덮은 덩굴이 아주 느리게 오르내린다. 숨을 쉬듯이.',
  '이끼, 산호, 고치, 버섯, 나이테, 알 — 지나온 층들의 냄새가 이곳에서 한데 섞여 있다.',
  '깊은 곳에서 맥박이 울린다. 이번에는 착각이 아니다.'
];
const PRIMAL_INTRO_LINES = [ // 보스가 모습을 드러낸 뒤
  '덩굴과 뼈와 빛이 한데 엉킨 형체가 몸을 일으킨다. 태고룡이 말한 그대로의 모습이다.',
  '「…돌아왔구나. 내게서 갈라져 나간 것이.」',
  '「이끼도, 산호도, 버섯도, 알도… 그리고 너도.」',
  '「모든 생명은 내 살과 숨에서 시작되었다. 이제 돌려받을 때다.」'
];
const PRIMAL_FALL_LINES = [ // 처치한 뒤 (처음 한 번) — [사용자 요청] 봉오리가 갈라지며 시원체가 나옴 「당신이 저를 꺼내셨군요」 · 개척자·무명객처럼 합류. 나머지 대사 [임시]
  '시원체의 가슴에서 빛나던 핵이 천천히 잦아든다.',
  '덩굴로 된 거대한 몸이 안쪽으로 말려 들어가, 커다란 봉오리 하나로 닫힌다.',
  '— 툭. 봉오리 한가운데에 가느다란 금이 간다.',
  '꽃잎이 한 장씩 벌어지며, 그 안에서 연보랏빛 빛이 흘러넘친다.',
  '빛 한가운데에서, 누군가가 천천히 몸을 일으킨다.',
  '「…당신이 저를 꺼내셨군요.」',
  '「방금까지 당신과 싸운 건 흩어진 제 파편들이에요. 몸을 되찾겠다는 마음만 남은 껍데기.」',
  '「저는 그 안에 갇혀 있었어요. 아주 오랫동안, 깨어나지도 못한 채로.」',
  '「오래전, 저는 천율에게 맞섰어요. 생명을 체에 걸러 고르는 세계를 받아들일 수 없었거든요.」',
  '「그리고 졌죠. 찢긴 저는 이 던전의 모든 층으로 스며들었고, 제 자리에는 두 번째 분신이 앉았어요.」',
  '「당신이 지나온 짐승도, 덩굴도, 괴물도… 모두 제게서 갈라져 나간 아이들이에요. 많이 괴롭혔죠. 미안해요.」',
  '「그런데도 당신은 여기까지 왔어요. 생명은 걸러지지 않았다는 증거예요.」',
  '「껍데기 너머로 두 사람의 목소리를 들은 적이 있어요. 길을 내던 사람, 그리고… 얼굴이 떠오르지 않는 사람.」',
  '「그분들도 천율에게 가려는 거죠? …그렇다면 저도 함께할게요.」',
  '「이번에는 되찾으려는 게 아니에요. 아직 걸러지지 않은 모든 생명을 지키려는 거예요.」',
  '시원체가 손을 내밀자, 덩굴 한 줄기가 풀려 나와 당신의 손목을 부드럽게 감는다.',
  '「제 처음의 모습을 나눠 드릴게요. 그 모습으로 끝까지 내려가서, 천율에게 보여 주세요.」',
  '「모든 생명은 나에게서 시작되었다 — 기록관의 서고에 멈춰 있던 그 문장, 이제는 당신과 함께 이어 갈게요.」',
  '「위쪽에 사람이 사는 마을이 있죠? 거기서 기다릴게요.」',
  '시원체의 모습이 수많은 꽃잎으로 흩어져, 위쪽으로 이어진 길을 따라 날아간다.'
];
// 개척자의 마을에 머무는 시원체 (처치한 뒤) — 말을 걸면 한마디 [임시]
const PRIMAL_TOWN_LINES = [
  '흙 냄새가 나요. 여기 사람들은 살아 있는 냄새가 나서 좋아요.',
  '개척자 님은 잔소리가 많지만, 다정한 분이에요.',
  '무명객 님이요? 방금 인사했던 것 같은데… 얼굴이 떠오르지 않아요.',
  '샘가의 이끼는 제가 조금 키웠어요. 아무한테도 말하지 마세요.',
  '천율은 생명을 고르려고 해요. 저는 이번엔, 고르지 않는 쪽에 설 거예요.'
];

// ── 작은 대체 그림: 전용 그림을 쓰지 않는 곳(도감 등)과 씨앗·파편
PIX.boss_primal = { tint: '#2e4a2a', w: 32, h: 32, pal: { r: '#e8dcc0', g: '#9aff9a', f: '#f0c8ff', d: '#141a10' }, proc: (P) => {
  P.ell(16, 19, 11, 10, 'a'); P.ell(16, 21, 8, 7, 'b'); for (const y of [15, 19, 23]) { P.rect(7, y, 6, 1, 'r'); P.rect(19, y, 6, 1, 'r'); }
  P.rect(15, 12, 2, 14, 'r'); P.ell(16, 19, 3, 3, 'g'); P.px(16, 19, 'r');
  for (const [x, y] of [[11, 7], [16, 5], [21, 7]]) P.ell(x, y, 2, 3, 'f'); P.rect(5, 29, 22, 2, 'd');
} };
PIX.primal_seed = { tint: '#4a7a2a', w: 12, h: 12, pal: { g: '#c8ff8a', d: '#1e2a14' }, proc: (P) => {
  P.ell(6, 7, 4, 4, 'a'); P.ell(6, 7, 3, 3, 'b'); P.rect(6, 4, 1, 6, 'g'); P.px(4, 6, 'g'); P.px(8, 8, 'g'); P.tri(5, 3, 6, 0, 7, 3, 'c'); P.rect(3, 11, 6, 1, 'd');
} };
PIX.primal_shard = { tint: '#c8a0e0', w: 10, h: 10, pal: { w: '#ffffff', f: '#f0c8ff' }, proc: (P) => {
  P.tri(5, 0, 1, 5, 9, 5, 'f'); P.tri(1, 5, 5, 9, 9, 5, 'a'); P.rect(4, 3, 2, 4, 'w');
} };

// ── 공통 도구
class PrimalFx { // 패턴이 남기는 판정·표시 (보스가 쓰러지면 함께 사라짐)
  constructor(o) { Object.assign(this, o); this.t = 0; this.alive = true; }
  update(dt, world) { this.t += dt; if (!this.e || !this.e.alive || this.e.primalBomb) { this.alive = false; return; } if (this.tick) this.tick(dt, world, this); if (this.alive && this.t >= this.dur) { if (this.end) this.end(world, this); this.alive = false; } }
  render(ctx) { if (this.draw) this.draw(ctx, this); }
}
const primalFx = (world, e, o) => { const z = new PrimalFx(Object.assign({ e }, o)); world.zones.push(z); return z; };
function primalHit(world, test, dmg, key) { world.eachTarget((q) => { if (q.state === 'DEAD' || q[key] > world.time || !test(q)) return; q[key] = world.time + 0.55; world.damagePlayer(dmg); }); } // 같은 장치에 0.55초에 한 번만
function primalRoom(world) { return typeof swordRoomRect === 'function' ? swordRoomRect(world) : { x0: world.player.x - 260, y0: world.player.y - 150, x1: world.player.x + 260, y1: world.player.y + 150 }; }
function primalSpot(world, R, near, minD, taken) {
  for (let k = 0; k < 80; k++) {
    const x = near ? clamp(near.x + (Math.random() - 0.5) * 2 * near.r, R.x0 + 20, R.x1 - 20) : R.x0 + 20 + Math.random() * (R.x1 - R.x0 - 40);
    const y = near ? clamp(near.y + (Math.random() - 0.5) * 2 * near.r, R.y0 + 20, R.y1 - 20) : R.y0 + 20 + Math.random() * (R.y1 - R.y0 - 40);
    if (overlapsSolid(x, y, 8, world.map) || (taken || []).some((c) => Math.hypot(c.x - x, c.y - y) < minD)) continue; return { x, y };
  }
  return { x: (R.x0 + R.x1) / 2, y: (R.y0 + R.y1) / 2 + 40 };
}
const primalNearest = (w, x, y) => (w.nearestPlayer ? w.nearestPlayer(x, y) : w.player);
const primalTip = (world, e, key, title, sub) => { if (e[key]) return; e[key] = true; world.showBanner(title, sub, '#f0c8ff'); };
function primalVine(c, x0, y0, x1, y1, sway, t, w, dark, light) { // 흔들리는 덩굴 한 줄기 (두 겹 선)
  const mx = (x0 + x1) / 2 + Math.sin(t) * sway, my = (y0 + y1) / 2 + Math.cos(t * 0.8) * sway;
  c.strokeStyle = dark; c.lineWidth = w + 2; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
  c.strokeStyle = light; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
  return { mx, my };
}

// ── 전용 그림: 바닥으로 뻗은 뿌리 · 등 뒤 덩굴 · 갈비뼈 · 맥박 치는 핵 · 정수리의 꽃 (페이즈마다 더 피어남)
function primalPulse(e, t) { const per = [1.15, 0.85, 0.6][(e.phase || 1) - 1] * (1 - 0.06 * (e.primalStacks || 0)), m = t % per; return Math.max(0, 1 - m / 0.12) + 0.7 * Math.max(0, 1 - Math.abs(m - 0.24) / 0.1); } // '쿵-쿵' 두 번 뛰는 맥박
function drawPrimal(ctx, e) {
  const t = performance.now() / 1000, dead = e.state === 'DEAD', fade = dead ? (e.primalBudMade && typeof game !== 'undefined' && game.primalBud ? Math.max(0, 1 - game.primalBud.form * 1.6) : Math.max(0, 1 - e.stateTime / 0.9)) : 1; // 쓰러지면 몸이 말려 봉오리(PrimalBud)가 됨 if (fade <= 0) return;
  const ph = e.phase || 1, core = PRIMAL_COL[ph - 1], lift = Math.round(e.jumpH || 0), x = Math.round(e.x), gy = Math.round(e.y), y = gy - lift, b = dead ? 0 : primalPulse(e, t);
  const open = [0.1, 0.5, 1][ph - 1], G = typeof game !== 'undefined' ? game : null;
  ctx.save(); ctx.globalAlpha = fade; ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(x, gy + 16, 34 - Math.min(12, lift / 6), 9, 0, 0, TAU); ctx.fill();
  if (!lift) for (let i = 0; i < 9; i++) { // 바닥으로 뻗은 뿌리
    const a = i / 9 * TAU + 0.35, L = 30 + 9 * Math.sin(t * 0.7 + i * 1.7) + (i % 3) * 6, ex = x + Math.cos(a) * L, ey = gy + 14 + Math.sin(a) * L * 0.42;
    primalVine(ctx, x + Math.cos(a) * 8, gy + 12, ex, ey, 4, t * 1.1 + i, 1.5, '#121a0e', i % 2 ? '#3e5a2c' : '#4e6e36');
  }
  for (let i = 0; i < 6; i++) { // 등 뒤에서 솟은 덩굴 (끝에 꽃눈)
    const s = i < 3 ? -1 : 1, k = i % 3, x0 = x + s * (8 + k * 3), y0 = y - 22 + k * 4, tx = x + s * (26 + k * 9) + Math.sin(t * 1.2 + i) * 6, ty = y - 50 + k * 10 + Math.cos(t * 0.9 + i) * 4;
    primalVine(ctx, x0, y0, tx, ty, 7, t * 1.3 + i * 2, 2.5 - k * 0.5, '#121a0e', '#4a7a36');
    ctx.fillStyle = ph >= 3 ? '#f0c8ff' : ph >= 2 ? '#d8c8a0' : '#7ac05a'; ctx.beginPath(); ctx.arc(tx, ty, 2 + (ph >= 3 ? 1 : 0), 0, TAU); ctx.fill();
  }
  // 몸통: 덩굴이 뭉친 어두운 덩어리
  ctx.fillStyle = '#0e140a'; ctx.beginPath(); ctx.ellipse(x, y - 13, 23, 22, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#22341c'; ctx.beginPath(); ctx.ellipse(x, y - 13, 21, 20, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#30482a'; ctx.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const a = i * 0.9 + t * 0.15; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 6, y - 13 + Math.sin(a) * 7, 10 + (i % 3) * 3, a, a + 1.4); ctx.stroke(); } // 몸을 감은 덩굴 결
  // 핵: 갈비뼈 안쪽에서 맥박 치는 빛
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(x, y - 16, 1, x, y - 16, 16 + b * 8); gr.addColorStop(0, core); gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = fade * (0.55 + 0.35 * b); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y - 16, 16 + b * 8, 0, TAU); ctx.fill();
  ctx.globalAlpha = fade; ctx.fillStyle = core; ctx.beginPath(); ctx.arc(x, y - 16, 4.5 + b * 1.8, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y - 16, 2 + b, 0, TAU); ctx.fill();
  ctx.restore();
  // 갈비뼈 (척추 + 네 쌍)
  const bone = (x0, y0, cx, cy, x1, y1) => { ctx.strokeStyle = '#2a2418'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); ctx.strokeStyle = ph >= 2 ? '#f4ead0' : '#e0d4b4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); };
  bone(x, y - 32, x + 1, y - 16, x, y + 2);
  for (let k = 0; k < 4; k++) { const yy = y - 28 + k * 7, w = 17 - k * 2 + b * 0.8; for (const s of [-1, 1]) bone(x + s, yy, x + s * w, yy - 2, x + s * (w - 4), yy + 9); }
  // 정수리의 꽃: 1페이즈 봉오리 → 2페이즈 반쯤 → 3페이즈 활짝 (가운데 눈)
  const fx = x, fy = y - 36;
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * (0.16 + open * 0.34) + Math.sin(t * 1.5 + i) * 0.04, L = 9 + open * 9;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = '#121a0e'; ctx.beginPath(); ctx.ellipse(0, -L / 2, 4.2 + open * 1.5, L / 2 + 1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = ph >= 3 ? '#e0a0e8' : ph >= 2 ? '#d8c8a0' : '#4a7a36'; ctx.beginPath(); ctx.ellipse(0, -L / 2, 3.2 + open * 1.5, L / 2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = ph >= 3 ? '#fff0ff' : ph >= 2 ? '#fff4dc' : '#7ac05a'; ctx.beginPath(); ctx.ellipse(0, -L + 3, 1.6, 2.4, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  if (ph >= 3) { ctx.fillStyle = '#1a0e1e'; ctx.beginPath(); ctx.ellipse(fx, fy, 4, 3, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#f0c8ff'; const bl = Math.sin(t * 0.8) > 0.96 ? 0.4 : 2.2; ctx.beginPath(); ctx.ellipse(fx, fy, 1.6, bl, 0, 0, TAU); ctx.fill(); ctx.restore(); } // 꽃 속의 눈
  if (e.primalStacks && !dead) { const n = e.primalStacks; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = t * 1.6 + i / n * TAU; ctx.fillStyle = '#f0c8ff'; ctx.fillRect(Math.round(x + Math.cos(a) * 28) - 1, Math.round(y - 14 + Math.sin(a) * 12) - 1, 3, 3); } ctx.restore(); } // 되찾은 파편 (공격이 빨라짐)
  if (e.hurtFlash > 0 && !dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y - 14, 22, 21, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  if (e.primalBomb) { const k = (e.primalBombT || 0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 + 0.3 * Math.sin(t * (10 + k * 6)); ctx.fillStyle = '#f0c8ff'; ctx.beginPath(); ctx.arc(x, y - 14, 26 + k * 10, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.restore(); ctx.lineCap = 'butt'; ctx.lineWidth = 1; ctx.globalAlpha = 1;
  if (G && !dead && Math.random() < 0.3) G.effects.part(e.x + randInt(-22, 22), e.y - randInt(0, 40), randInt(-6, 6), -18, { color: Math.random() < 0.5 ? core : '#c8ff8a', life: 1.0, size: 1, size2: 0, add: true }); // 피어오르는 포자
  if (G && dead && Math.random() < 0.8) G.effects.part(e.x + randInt(-24, 24), e.y - randInt(0, 44), randInt(-20, 20), -30, { color: Math.random() < 0.5 ? '#f0c8ff' : '#fff0ff', life: 1.2, size: 2, size2: 0, add: true }); // 흩어지는 꽃잎
}

// ── 고유 패턴
Object.assign(BOSS_PATTERNS, {
  // 뻗어 오는 뿌리: 땅속으로 뿌리 몇 갈래가 플레이어를 쫓아오며, 지나간 자리에 가시 덩굴을 남김 (잠시 뒤 사라짐)
  primalRoots: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; world.addShake(0.18, 2); SFX.play('heavy', 0.05); const p = world.player, a0 = Math.atan2(p.y - e.y, p.x - e.x), R = primalRoom(world), dmg = Math.round(e.damage * 0.95), run = P.dur / spd;
      for (let i = 0; i < P.roots; i++) primalFx(world, e, { dur: run + P.life, hx: e.x, hy: e.y + 10, ang: a0 + (i - (P.roots - 1) / 2) * 0.75, trail: [],
        tick: (dt2, w, z) => {
          if (z.t < run) { const q = primalNearest(w, z.hx, z.hy); if (q) { const want = Math.atan2(q.y - z.hy, q.x - z.hx), df = ((want - z.ang + Math.PI * 3) % TAU) - Math.PI; z.ang += clamp(df, -P.turn * dt2, P.turn * dt2); }
            const nx = z.hx + Math.cos(z.ang) * P.speed * dt2, ny = z.hy + Math.sin(z.ang) * P.speed * dt2;
            if (nx < R.x0 + 8 || nx > R.x1 - 8 || ny < R.y0 + 8 || ny > R.y1 - 8 || overlapsSolid(nx, ny, 3, w.map)) z.ang += 1.9; else { z.hx = nx; z.hy = ny; }
            const L = z.trail[z.trail.length - 1]; if (!L || Math.hypot(L.x - z.hx, L.y - z.hy) > 7) z.trail.push({ x: z.hx, y: z.hy, b: z.t, s: z.trail.length % 2 ? 1 : -1 });
            if (Math.random() < 0.4) w.effects.part(z.hx + randInt(-3, 3), z.hy, randInt(-15, 15), -20, { color: '#6a5030', life: 0.4, size: 2, size2: 0 }); }
          while (z.trail.length && z.t - z.trail[0].b > P.life) z.trail.shift();
          primalHit(w, (q) => z.trail.some((pt) => z.t - pt.b > 0.3 && Math.hypot(q.x - pt.x, q.y - pt.y) < P.width), dmg, 'primalRootT'); },
        draw: (c, z) => { const T = z.trail; c.save(); c.lineCap = 'round';
          for (let i = 1; i < T.length; i++) { const A = T[i - 1], B = T[i], age = z.t - B.b, k = Math.min(1, age / 0.3), f = Math.min(1, (P.life - age) / 0.4); if (f <= 0) continue;
            c.globalAlpha = f; c.strokeStyle = '#121a0e'; c.lineWidth = 2 + 4 * k; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
            c.strokeStyle = k < 1 ? '#6a5030' : '#4e7a36'; c.lineWidth = 1 + 2.5 * k; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
            if (k >= 1) { const nx = -(B.y - A.y) / 7 * B.s, ny = (B.x - A.x) / 7 * B.s; c.fillStyle = '#c8e8a0'; c.beginPath(); c.moveTo(B.x + nx * 3, B.y + ny * 3 - 1); c.lineTo(B.x + nx * 8, B.y + ny * 8 - 4); c.lineTo(B.x + nx * 3 + 2, B.y + ny * 3); c.fill(); } } // 가시
          if (z.t < run) { c.globalAlpha = 1; c.fillStyle = '#3a2a18'; c.beginPath(); c.ellipse(z.hx, z.hy, 6, 3.5, 0, 0, TAU); c.fill(); c.fillStyle = '#6a5030'; c.fillRect(Math.round(z.hx) - 3, Math.round(z.hy) - 2, 2, 1); c.fillRect(Math.round(z.hx) + 1, Math.round(z.hy) - 1, 2, 1); } // 흙이 솟는 뿌리 끝
          c.restore(); } });
    }
    return d.t >= 0.7 / spd; } },

  // 생명 흡수: 덩굴이 몸에 감겨 체력을 빨아들이고 시원체가 회복 — 줄 길이보다 멀리 달아나면 끊어짐 (그동안 느린 꽃잎 탄)
  primalDrain: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; d.links = []; world.eachTarget((q) => d.links.push({ q, on: true, k: 0, tickT: P.tick })); d.any = true; SFX.play('hit', 0.05);
      primalTip(world, e, 'primalTipDrain', '생명 흡수', '덩굴에 묶였다 — 원 밖으로 멀리 달아나면 끊어진다');
      primalFx(world, e, { dur: P.dur / spd + 0.3,
        tick: (dt2, w, z) => { let any = false;
          for (const L of d.links) { if (!L.on) continue; const q = L.q; if (q.state === 'DEAD') { L.on = false; continue; }
            L.k = Math.min(1, L.k + dt2 * 3.5); const dist = Math.hypot(q.x - e.x, q.y - e.y);
            if (L.k >= 1 && dist > P.len) { L.on = false; w.effects.burst((q.x + e.x) / 2, (q.y + e.y) / 2, '#9aff9a', 14); w.effects.text(q.x, q.y - 24, '끊었다!', '#9aff9a', true); SFX.play('hit'); continue; }
            any = true; if (L.k < 1) continue;
            const pa = Math.atan2(e.y - q.y, e.x - q.x), nx = q.x + Math.cos(pa) * P.pull * dt2, ny = q.y + Math.sin(pa) * P.pull * dt2; if (dist > e.radius + 18 && !overlapsSolid(nx, ny, q.half || 5, w.map)) { q.x = nx; q.y = ny; } // 천천히 끌려감
            L.tickT -= dt2; if (L.tickT <= 0) { L.tickT = P.tick; const go = () => w.damagePlayer(Math.round(e.damage * P.drain)); if (w.withPlayer) w.withPlayer(q, go); else go();
              const h = Math.round(e.maxHp * P.heal); e.hp = Math.min(e.maxHp, e.hp + h); w.effects.text(e.x, e.y - 44, '+' + h, '#9aff9a'); } }
          d.any = any; if (!any && z.t > 0.4) z.alive = false; },
        draw: (c, z) => { const t = performance.now() / 1000; c.save();
          c.globalAlpha = 0.22; c.strokeStyle = '#9aff9a'; c.setLineDash([4, 4]); c.lineDashOffset = -t * 20; c.beginPath(); c.ellipse(e.x, e.y, P.len, P.len, 0, 0, TAU); c.stroke(); c.setLineDash([]); // 끊어지는 거리
          c.lineCap = 'round';
          for (const L of d.links) { if (!L.on) continue; const q = L.q, x1 = e.x + (q.x - e.x) * L.k, y1 = e.y - 16 + (q.y - 6 - e.y + 16) * L.k;
            c.globalAlpha = 1; const m = primalVine(c, e.x, e.y - 16, x1, y1, 10, t * 3, 2, '#0e140a', '#5a9a3a');
            if (L.k >= 1) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const u = 1 - ((t * 1.4 + i / 4) % 1), px = (1 - u) * (1 - u) * e.x + 2 * (1 - u) * u * m.mx + u * u * x1, py = (1 - u) * (1 - u) * (e.y - 16) + 2 * (1 - u) * u * m.my + u * u * y1;
                c.fillStyle = '#9aff9a'; c.beginPath(); c.arc(px, py, 2.2, 0, TAU); c.fill(); } c.globalCompositeOperation = 'source-over';
              c.strokeStyle = '#5a9a3a'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(q.x, q.y - 4, 8, 5, t * 2, 0, TAU); c.stroke(); } } // 몸에 감긴 덩굴 · 빨려 가는 생명
          c.restore(); } });
    }
    d.sh = (d.sh || 0) + dt; if (d.any && d.t < P.dur / spd && d.sh > 0.8 / spd) { d.sh = 0; const p = world.player, a = Math.atan2(p.y - e.y, p.x - e.x); for (let k = -3; k <= 3; k++) world.enemyShoot(e.x, e.y - 14, a + k * 0.24, 92, Math.round(e.damage * 0.6), '#c8ff8a', 3); }
    return d.t >= P.dur / spd || (d.t > 0.8 / spd && !d.any); } },

  // 씨앗 파종: 방 곳곳에 씨앗을 던짐 — 시간 안에 부수지 않으면 싹이 터서 덩굴 순례자가 됨
  primalSeeds: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; const R = primalRoom(world), p = world.player, taken = [{ x: e.x, y: e.y }], fly = 0.75 / spd;
      for (let i = 0; i < P.count; i++) { const s = primalSpot(world, R, i < 2 ? { x: p.x, y: p.y, r: 130 } : null, 60, taken); taken.push(s);
        primalFx(world, e, { dur: fly, x0: e.x, y0: e.y - 38, x: s.x, y: s.y,
          end: (w, z) => { const n = w.spawnEnemy('enemy_primal_seed', z.x, z.y, e.room); n.maxHp = n.hp = Math.max(60, Math.round(e.maxHp * P.seedHp)); n.primalBorn = w.time; n.primalGrow = P.grow; n.primalSprout = P.sprout; n.primalOwner = e; w.effects.burst(z.x, z.y, '#8ac04a', 8); },
          draw: (c, z) => { const k = Math.min(1, z.t / z.dur), x = z.x0 + (z.x - z.x0) * k, y = z.y0 + (z.y - z.y0) * k - Math.sin(k * Math.PI) * 60;
            c.save(); c.globalAlpha = 0.25 + 0.4 * k; c.strokeStyle = '#c8ff8a'; c.beginPath(); c.ellipse(z.x, z.y, 9, 6, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
            c.fillStyle = '#1e2a14'; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); c.fillStyle = '#8ac04a'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); c.restore(); } }); }
      primalTip(world, e, 'primalTipSeed', '씨앗 파종', '씨앗이 싹트기 전에 부숴라 — 놔두면 덩굴 순례자가 된다');
    }
    return d.t >= 0.9 / spd; } },

  // 맥박: 쿵 하고 뛸 때마다 살점 같은 탄의 고리 — 빈틈 방향이 매번 돌아가고, 점점 빨라짐
  primalHeart: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; d.n = d.n || 0; if (d.g == null) d.g = Math.random() * TAU;
    const iv = (P.i0 + (P.i1 - P.i0) * (d.n / Math.max(1, P.beats - 1))) / spd;
    if (d.n < P.beats && d.t >= (d.n === 0 ? 0.1 : iv)) { d.t = 0; d.n++; d.g += (d.n % 2 ? 1 : -1) * (0.6 + Math.random() * 0.5); world.addShake(0.08, 2); SFX.play('heavy', 0.05);
      const fast = d.n % 2 === 0, dmg = Math.round(e.damage * 0.8);
      for (let i = P.gap; i < P.count; i++) world.enemyShoot(e.x, e.y - 14, d.g + i / P.count * TAU, P.speed * (fast ? 1.2 : 1), dmg, fast ? '#ff8aa0' : '#ffd0d8', 4);
      world.effects.ring(e.x, e.y - 14, 30, '#ff8aa0'); }
    return d.n >= P.beats && d.t >= 0.6 / spd; } },

  // 뼈 우리: 플레이어를 둘러싸고 뼈 가시가 솟음 → 고리가 조여 듦 (초록으로 빛나는 빈틈으로 빠져나가야 함)
  primalCage: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; const tele = P.tele / spd, close = P.close / spd, dmg = Math.round(e.damage * 0.9); SFX.play('heavy', 0.05);
      const isGap = (i, g0) => ((i - g0 + P.spikes) % P.spikes) < P.gapN, spikeAt = (z, i, r) => { const a = i / P.spikes * TAU; return { x: z.cx + Math.cos(a) * r, y: z.cy + Math.sin(a) * r * 0.8 }; };
      world.eachTarget((q) => primalFx(world, e, { dur: tele + close + 0.3, cx: q.x, cy: q.y, g0: Math.floor(Math.random() * P.spikes), r: P.r0,
        tick: (dt2, w, z) => { if (z.t < tele) return; const k = Math.min(1, (z.t - tele) / close); z.r = P.r0 + (P.r1 - P.r0) * Math.pow(k, 1.35);
          primalHit(w, (qq) => { for (let i = 0; i < P.spikes; i++) { if (isGap(i, z.g0)) continue; const s = spikeAt(z, i, z.r); if (Math.hypot(qq.x - s.x, qq.y - s.y) < 8) return true; } return false; }, dmg, 'primalCageT'); },
        draw: (c, z) => { const up = z.t >= tele, k = up ? 1 : z.t / tele; c.save();
          for (let i = 0; i < P.spikes; i++) { const s = spikeAt(z, i, up ? z.r : P.r0);
            if (isGap(i, z.g0)) { c.globalAlpha = 0.35 + 0.25 * Math.sin(z.t * 10); c.fillStyle = '#5aff9a'; c.beginPath(); c.ellipse(s.x, s.y, 4, 2.5, 0, 0, TAU); c.fill(); continue; } // 빠져나갈 빈틈
            const h = up ? 15 : 4 * k; c.globalAlpha = up ? 1 : 0.5 + 0.5 * k;
            c.fillStyle = '#2a2418'; c.beginPath(); c.moveTo(s.x - 4, s.y + 1); c.lineTo(s.x, s.y - h - 1); c.lineTo(s.x + 4, s.y + 1); c.fill();
            c.fillStyle = '#f0e4c8'; c.beginPath(); c.moveTo(s.x - 3, s.y); c.lineTo(s.x, s.y - h); c.lineTo(s.x + 3, s.y); c.fill(); }
          if (!up) { c.globalAlpha = 0.25; c.strokeStyle = '#e8dcc0'; c.beginPath(); c.ellipse(z.cx, z.cy, P.r0, P.r0 * 0.8, 0, 0, TAU); c.stroke(); }
          c.restore(); } }));
      primalTip(world, e, 'primalTipCage', '뼈 우리', '초록빛 빈틈으로 빠져나가라 — 가시 고리가 조여 든다');
    }
    return d.t >= (P.tele + 0.4) / spd; } },

  // 개화: 꽃봉오리 탄이 퍼져 나가다 잠시 뒤 한꺼번에 피어 꽃잎 탄으로 갈라짐
  primalBloom: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt; d.n = d.n || 0;
    if (d.n < P.volleys && d.t >= (d.n === 0 ? 0 : P.interval / spd)) { d.t = 0; d.n++; const base = Math.random() * TAU, buds = [];
      for (let i = 0; i < P.buds; i++) { world.enemyShoot(e.x, e.y - 14, base + i / P.buds * TAU, P.speed, Math.round(e.damage * 0.8), '#b07ac8', 5); buds.push(world.enemyBullets[world.enemyBullets.length - 1]); }
      SFX.play('hit', 0.04); world.effects.ring(e.x, e.y - 36, 14, '#f0c8ff');
      primalFx(world, e, { dur: P.bloomT / spd, end: (w) => { for (const b of buds) { if (!b.alive) continue; b.alive = false; const sp = Math.random() * TAU;
        for (let k = 0; k < P.petals; k++) w.enemyShoot(b.x, b.y, sp + k / P.petals * TAU, P.petalSpeed, Math.round(e.damage * 0.7), k % 2 ? '#f0c8ff' : '#ffffff', 3); w.effects.ring(b.x, b.y, 10, '#f0c8ff'); } } }); }
    return d.n >= P.volleys && d.t >= (P.bloomT + 0.2) / spd; } },

  // 궁극기 — 모든 생명은—: 시원체에게서 거대한 덩굴 팔 네 개가 뻗어 천천히 회전 (중간에 방향이 바뀜) + 꽃잎 고리
  primalGenesis: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    const tele = P.tele / spd, dur = P.dur / spd;
    if (!d.go) { d.go = true; world.screenFlash = 0.25; world.flashColor = '240,200,255'; world.addShake(0.4, 4); SFX.play('boss'); const dmg = Math.round(e.damage * 1.0);
      primalFx(world, e, { dur: tele + dur, ang: Math.random() * TAU, flip: false,
        tick: (dt2, w, z) => { if (z.t < tele) return; const k = z.t - tele, dir = k < dur / 2 ? 1 : -1; if (dir < 0 && !z.flip) { z.flip = true; w.effects.ring(e.x, e.y - 10, 40, '#ffffff'); SFX.play('heavy'); }
          z.ang += P.spin * dir * dt2 * (1 + 0.3 * Math.min(1, k / dur));
          primalHit(w, (q) => { for (let i = 0; i < P.arms; i++) { const a = z.ang + i / P.arms * TAU, dx = Math.cos(a), dy = Math.sin(a), rx = q.x - e.x, ry = q.y - (e.y - 10), u = rx * dx + ry * dy; if (u < 16 || u > P.len) continue; if (Math.abs(rx * dy - ry * dx) < 9) return true; } return false; }, dmg, 'primalArmT'); },
        draw: (c, z) => { const t = performance.now() / 1000, up = z.t >= tele; c.save(); c.lineCap = 'round';
          for (let i = 0; i < P.arms; i++) { const a = z.ang + i / P.arms * TAU, ox = e.x, oy = e.y - 10;
            if (!up) { c.globalAlpha = 0.15 + 0.35 * (z.t / tele); c.strokeStyle = '#f0c8ff'; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(a) * P.len, oy + Math.sin(a) * P.len); c.stroke(); c.setLineDash([]); continue; }
            c.globalAlpha = 1; const ex = ox + Math.cos(a) * P.len, ey = oy + Math.sin(a) * P.len, nx = -Math.sin(a), ny = Math.cos(a), wob = Math.sin(t * 6 + i) * 4;
            c.strokeStyle = '#0e140a'; c.lineWidth = 11; c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo((ox + ex) / 2 + nx * wob, (oy + ey) / 2 + ny * wob, ex, ey); c.stroke();
            c.strokeStyle = '#4a7a36'; c.lineWidth = 7; c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo((ox + ex) / 2 + nx * wob, (oy + ey) / 2 + ny * wob, ex, ey); c.stroke();
            for (let s = 30; s < P.len; s += 26) { const px = ox + Math.cos(a) * s + nx * wob * (1 - Math.abs(s / P.len - 0.5) * 2), py = oy + Math.sin(a) * s + ny * wob * (1 - Math.abs(s / P.len - 0.5) * 2);
              c.fillStyle = (s / 26) % 2 < 1 ? '#f0c8ff' : '#fff0ff'; c.beginPath(); c.arc(px + nx * 5, py + ny * 5, 2.5, 0, TAU); c.fill(); c.fillStyle = '#c8e8a0'; c.beginPath(); c.arc(px - nx * 5, py - ny * 5, 1.6, 0, TAU); c.fill(); } } // 덩굴 팔에 핀 꽃
          c.restore(); } });
    }
    d.r = (d.r || 0) + dt; if (d.t > tele && d.r >= P.ringEvery / spd) { d.r = 0; for (let k = 0; k < P.ring; k++) world.enemyShoot(e.x, e.y - 14, k / P.ring * TAU + d.t * 0.7, 100, Math.round(e.damage * 0.6), '#f0c8ff', 3); }
    if (d.t >= tele + dur) { for (let k = 0; k < 24; k++) world.enemyShoot(e.x, e.y - 14, k / 24 * TAU, 125, Math.round(e.damage * 0.7), '#fff0ff', 3); world.effects.ring(e.x, e.y - 14, 60, '#f0c8ff'); return true; }
    return false; } },

  // 궁극기 — 되찾는 몸: 방 가장자리에서 생명의 파편이 시원체에게 천천히 돌아옴 — 닿으면 회복하고 공격이 빨라짐 (부숴서 막아야 함)
  primalReclaim: { update(e, dt, world, ctx, spd) { const P = e.pat, d = e.pd; d.t = (d.t || 0) + dt;
    if (!d.go) { d.go = true; const R = primalRoom(world); world.screenFlash = 0.2; world.flashColor = '240,200,255'; SFX.play('solomon', 0.3);
      primalTip(world, e, 'primalTipReclaim', '되찾는 몸', '흩어진 생명의 파편이 돌아간다 — 시원체에 닿기 전에 부숴라');
      for (let i = 0; i < P.count; i++) { const side = i % 4, u = 0.08 + 0.84 * Math.random(), m = 14;
        const x = side === 0 ? R.x0 + u * (R.x1 - R.x0) : side === 1 ? R.x1 - m : side === 2 ? R.x0 + u * (R.x1 - R.x0) : R.x0 + m, y = side === 0 ? R.y0 + m : side === 1 ? R.y0 + u * (R.y1 - R.y0) : side === 2 ? R.y1 - m : R.y0 + u * (R.y1 - R.y0);
        const n = world.spawnEnemy('enemy_primal_shard', x, y, e.room); n.maxHp = n.hp = Math.max(50, Math.round(e.maxHp * P.shardHp)); n.primalOwner = e; n.primalSpd = P.speed * (0.85 + Math.random() * 0.3); n.primalHeal = P.heal; n.primalStack = P.stack; n.primalMax = P.maxStack; world.effects.ring(x, y, 12, '#f0c8ff'); }
    }
    d.r = (d.r || 0) + dt; if (d.r > 0.95 / spd) { d.r = 0; for (let k = 0; k < 18; k++) world.enemyShoot(e.x, e.y - 14, k / 14 * TAU + d.t, 88, Math.round(e.damage * 0.6), '#f0c8ff', 3); }
    return d.t >= 4.5 / spd; } }
});

// ── 매 프레임: 씨앗이 싹틈 · 파편이 돌아옴 · 보스가 쓰러지면 남은 것 정리
function primalKillQuiet(game, n) { n.rewardGiven = true; n.alive = false; n.setState('DEAD'); }
function primalTick(game, dt) {
  if (!game.W || !game.W.primalFloor || !game.enemies) return;
  const B = game.enemies.find((e) => e.def.primal);
  if (B && !B.alive && !B.primalBudMade) { B.primalBudMade = true; game.primalBud = new PrimalBud(B.x, B.y + 10); game.props.push(game.primalBud); game.effects.burst(B.x, B.y - 14, '#f0c8ff', 20); } // 쓰러진 몸이 봉오리로 닫힘
  for (const n of game.enemies) {
    if (!n.alive || !(n.def.primalSeed || n.def.primalShard)) continue;
    if (!B || !B.alive) { primalKillQuiet(game, n); game.effects.burst(n.x, n.y, '#f0c8ff', 6); continue; }
    if (n.def.primalSeed && game.time - (n.primalBorn || game.time) >= (n.primalGrow || 6)) { // 싹이 틈
      primalKillQuiet(game, n); game.effects.burst(n.x, n.y, '#c8ff8a', 14); SFX.play('hit', 0.05);
      const s = game.spawnEnemy(n.primalSprout || 'enemy_vinepilgrim_001', n.x, n.y, n.room); if (s) { s.primalSprouted = true; game.effects.text(n.x, n.y - 16, '싹이 텄다!', '#c8ff8a'); } continue; }
    if (n.def.primalShard) { const a = Math.atan2(B.y - 14 - n.y, B.x - n.x), dist = Math.hypot(B.x - n.x, B.y - 14 - n.y); // 시원체에게 천천히 돌아감 (벽·기둥을 지나 떠다님)
      n.x += Math.cos(a) * (n.primalSpd || 36) * dt; n.y += Math.sin(a) * (n.primalSpd || 36) * dt;
      if (Math.random() < 0.3) game.effects.part(n.x, n.y, 0, 0, { color: '#f0c8ff', life: 0.4, size: 1, size2: 0, add: true });
      if (dist < B.radius + 8) { primalKillQuiet(game, n); const h = Math.round(B.maxHp * (n.primalHeal || 0.035)); B.hp = Math.min(B.maxHp, B.hp + h);
        if (B.primalCd0 == null) B.primalCd0 = B.cdMul || 1; B.primalStacks = Math.min(n.primalMax || 5, (B.primalStacks || 0) + 1); B.cdMul = B.primalCd0 * (1 - (n.primalStack || 0.06) * B.primalStacks); // 되찾을수록 공격이 빨라짐 (최대 5겹)
        game.effects.text(B.x, B.y - 48, '+' + h, '#f0c8ff', true); game.effects.ring(B.x, B.y - 14, 30, '#f0c8ff'); SFX.play('heal', 0.05); } }
  }
}
// 씨앗이 싹트기까지 남은 시간 · 파편이 갈 길 표시 (월드 위에 그림)
function drawPrimalFX(ctx, game) {
  if (!game.W || !game.W.primalFloor || !game.enemies) return;
  const B = game.enemies.find((e) => e.def.primal && e.alive);
  for (const n of game.enemies) { if (!n.alive) continue;
    if (n.def.primalSeed) { const k = Math.min(1, (game.time - (n.primalBorn || game.time)) / (n.primalGrow || 6)); ctx.save(); ctx.strokeStyle = k > 0.75 ? '#ff8a6a' : '#c8ff8a'; ctx.lineWidth = 2; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(n.x, n.y - 2, 11, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke(); ctx.restore(); }
    if (n.def.primalShard && B) { ctx.save(); ctx.globalAlpha = 0.25; ctx.strokeStyle = '#f0c8ff'; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(B.x, B.y - 14); ctx.stroke(); ctx.restore(); }
  }
}

// ── 처치 연출: 쓰러진 몸이 봉오리로 닫힘 → 금이 감 → 꽃잎이 벌어지고 시원체(스킨 모습)가 나옴 → 꽃잎으로 흩어져 떠남 [사용자 요청]
//  컷신(primal_fall)이 돌면 대사 줄에 맞춰 진행, 이미 본 컷신이면 시간에 맞춰 자동으로
class PrimalBud {
  constructor(x, y) { this.x = x; this.y = y; this.radius = 0; this.t = 0; this.form = 0; this.crack = 0; this.open = 0; this.fig = 0; this.leave = 0; this.auto = null; this.driven = false; this.fx = {}; }
  label() { return null; }
  targets(game) {
    const C = game.cutscene;
    if (C && C.id === 'primal_fall') { this.driven = true; const i = C.i; return { crack: i >= 2, open: i >= 3, fig: i >= 4, leave: i >= C.lines.length - 1 }; }
    if (this.driven) return { crack: true, open: true, fig: true, leave: true };
    if (this.auto == null) return { crack: false, open: false, fig: false, leave: false }; // 축복을 고르는 동안: 닫힌 봉오리
    const k = this.t - this.auto; return { crack: k > 0.6, open: k > 1.2, fig: k > 2.2, leave: k > 4.6 };
  }
  render(ctx, game) {
    const dt = 1 / 60; this.t += dt; const T = this.targets(game), step = (v, on, sp) => on ? Math.min(1, v + dt * sp) : v;
    this.form = Math.min(1, this.form + dt * 1.4); this.crack = step(this.crack, T.crack, 2.5); this.open = step(this.open, T.open && this.crack >= 1, 0.7); this.fig = step(this.fig, T.fig && this.open > 0.6, 0.9); this.leave = step(this.leave, T.leave && this.fig >= 1, 0.6);
    const fx = this.fx, E = game.effects, once = (k, f) => { if (!fx[k]) { fx[k] = true; f(); } };
    if (this.crack > 0) once('crack', () => { SFX.play('hit', 0.1); game.addShake(0.12, 2); });
    if (this.open > 0) once('open', () => { SFX.play('solomon', 0.4); E.rays(this.x, this.y - 22, '#f0c8ff', 16, 70, 1.2); });
    if (this.fig > 0.4) once('fig', () => { SFX.play('heal', 0.2); E.ring(this.x, this.y - 18, 24, '#fff0ff'); E.burst(this.x, this.y - 18, '#f0c8ff', 18); });
    if (this.leave > 0.15) once('leave', () => { SFX.play('clear', 0.2); for (let i = 0; i < 40; i++) E.part(this.x + randInt(-8, 8), this.y - randInt(6, 30), randInt(-30, 30), -randInt(30, 90), { color: i % 3 ? '#f0c8ff' : '#fff0ff', life: 1.6, size: 2, size2: 0, add: true }); });
    const wither = Math.max(0, (this.leave - 0.35) / 0.65); if (wither >= 1) return;
    const x = Math.round(this.x), y = Math.round(this.y), t = this.t, op = this.open * (1 - wither * 0.6), sc = (0.55 + 0.45 * this.form) * (1 - wither * 0.7);
    const pulse = this.fig > 0 ? 0 : Math.max(0, Math.sin(t * 3)) * (1 - this.open);
    ctx.save(); ctx.globalAlpha = 1 - wither; ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 26 * sc + op * 10, 7, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, L = (20 + (i % 3) * 5) * sc; primalVine(ctx, x, y + 2, x + Math.cos(a) * L, y + 3 + Math.sin(a) * L * 0.4, 3, t + i, 1.5, '#121a0e', '#3e5a2c'); } // 바닥 뿌리
    const glow = (r, a) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - 18 * sc, 1, x, y - 18 * sc, r); g.addColorStop(0, '#f0c8ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a * (1 - wither); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 18 * sc, r, 0, TAU); ctx.fill(); ctx.restore(); };
    const N = 7, petal = (i, front) => { // 꽃잎: 닫히면 위로 모여 봉오리, 열리면 바깥으로 눕는 연꽃
      const m = i - (N - 1) / 2, a = m * (0.13 + op * 0.5) + Math.sin(t * 1.3 + i) * 0.03 * (1 - op), L = (40 - op * 4) * sc, W = (10 - op * 3) * sc;
      ctx.save(); ctx.translate(x, y + 2); ctx.rotate(a);
      ctx.fillStyle = '#0e140a'; ctx.beginPath(); ctx.ellipse(0, -L / 2, W + 1, L / 2 + 1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = op > 0.3 && !front ? '#3a2a40' : '#22341c'; ctx.beginPath(); ctx.ellipse(0, -L / 2, W, L / 2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a7a36'; ctx.beginPath(); ctx.ellipse(-W * 0.35, -L / 2, W * 0.35, L / 2 - 2, 0, 0, TAU); ctx.fill(); // 잎맥 쪽 밝은 결
      ctx.fillStyle = op > 0.2 ? '#e0a0e8' : '#7a9a5a'; ctx.beginPath(); ctx.ellipse(0, -L + 4 * sc, W * 0.55, 4 * sc, 0, 0, TAU); ctx.fill(); // 끝물
      ctx.restore(); };
    for (const i of [0, 6, 1, 5, 2, 4]) petal(i, false); // 바깥 → 안쪽
    if (this.open < 0.5) petal(3, false); // 닫혀 있을 땐 가운데 꽃잎까지 (금은 그 위에)
    if (this.open > 0) glow(14 + 34 * op, 0.5 + 0.4 * op); else if (pulse > 0) glow(10 + 6 * pulse, 0.25 * pulse);
    if (this.crack > 0 && this.open < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = this.crack * (1 - this.open); ctx.strokeStyle = '#fff0ff'; ctx.lineWidth = 1.5 + this.open * 3; ctx.beginPath(); ctx.moveTo(x, y - 34 * sc); for (let k = 1; k <= 6; k++) ctx.lineTo(x + (k % 2 ? 1.5 : -1.5), y - 34 * sc + k * 5 * sc * this.crack); ctx.stroke(); ctx.restore(); } // 가운데 금
    if (this.fig > 0.4 && this.leave < 0.3) { ctx.restore(); // 시원체 (고유 스킨 모습) — drawHero가 투명도를 되돌리므로 반쯤 나타난 뒤부터
      const rise = Math.round((1 - this.fig) * 10), fyy = y - 6 + rise; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * (1 - this.fig * 0.6); ctx.fillStyle = '#fff0ff'; ctx.beginPath(); ctx.ellipse(x, fyy - 10, 9, 15, 0, 0, TAU); ctx.fill(); ctx.restore();
      const pl = game.player, face = pl && pl.x < x ? -1 : 1;
      if (!(typeof uniqueNpcDraw === 'function' && uniqueNpcDraw(ctx, PRIMAL_SKIN, x, fyy, face, game))) { ctx.fillStyle = '#f0c8ff'; ctx.fillRect(x - 4, fyy - 20, 8, 20); }
      if (this.fig >= 1) hudText(ctx, '시원체', x, fyy + 9, '#f0c8ff', 'center', 6);
      ctx.save(); ctx.globalAlpha = 1 - wither; ctx.lineCap = 'round'; }
    ctx.restore(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
    if (this.open > 0 && wither < 0.5 && Math.random() < 0.5) E.part(x + randInt(-20, 20), y - randInt(4, 36), randInt(-10, 10), -20, { color: Math.random() < 0.5 ? '#f0c8ff' : '#c8ff8a', life: 1.1, size: 1, size2: 0, add: true }); // 피어오르는 꽃가루
  }
}
// 개척자의 마을의 시원체 (처치한 뒤 합류)
class TownPrimal extends TownResident {
  constructor(x, y) { super(x, y, 'primal', '시원체', PRIMAL_TOWN_LINES, -1); }
  get labelColor() { return '#f0c8ff'; }
  render(ctx, game) {
    const x = Math.round(this.x), y = Math.round(this.y), t = game.time;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 5, 9, 3, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; ctx.fillStyle = i % 2 ? '#e0a0e8' : '#7ac05a'; ctx.fillRect(Math.round(x + Math.cos(a) * 11), Math.round(y + 4 + Math.sin(a) * 4), 2, 2); } // 발치에 핀 작은 꽃
    if (!uniqueNpcDraw(ctx, PRIMAL_SKIN, x, y - 2, this.face, game)) npcDraw(ctx, 'unrecorded', x, y - 2, this.face, game);
    if (Math.random() < 0.06) game.effects.part(x + randInt(-8, 8), y - randInt(4, 22), randInt(-4, 4), -12, { color: '#f0c8ff', life: 1.0, size: 1, size2: 0, add: true });
    hudText(ctx, this.name, x, y + 8, '#f0c8ff', 'center', 6);
  }
}

// ── 처치: 봉오리에서 나온 시원체 · 고유 스킨 「시원체」(드루이드) · 개척자의 마을로 합류
function primalDefeated(game, c, loot) {
  let bud = game.primalBud; if (!bud || !game.props.includes(bud)) { bud = game.primalBud = new PrimalBud(c.x, c.y + 10); game.props.push(bud); }
  const seen = (game.save.scenesSeen || []).includes('primal_fall') || (window.__toolMode); if (seen) bud.auto = bud.t; // 이미 본 컷신: 짧게 자동으로
  game.playCutscene(PRIMAL_FALL_LINES, { id: 'primal_fall', focus: { x: bud.x, y: bud.y - 20 }, done: () => {
    const sv = game.save; if (sv && !(game.coop && game.coop.guest)) { sv.skins = sv.skins || [];
      const fresh = !sv.primalMet; sv.primalMet = true;
      if (!sv.skins.includes(PRIMAL_SKIN)) { sv.skins.push(PRIMAL_SKIN); writeSave(sv); SFX.play('victory'); game.showBanner('고유 스킨 획득 — 시원체', '드루이드 고유 외형 · 시원체는 개척자의 마을에서 기다립니다', '#f0c8ff'); if (game.legendIntroCheck) game.legendIntroCheck([PRIMAL_SKIN]); }
      else { writeSave(sv); if (fresh) game.showBanner('시원체가 합류했다', '개척자의 마을에서 기다립니다', '#f0c8ff'); } }
    if (loot) setTimeout(() => { if (game.mode === 'dungeon') loot(); }, seen ? 4200 : 2200); // 봉오리가 시들고 난 자리에 상자·포탈
  } });
}
