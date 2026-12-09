'use strict';
// ════════════════════════════════════════════
// 투사체
// ════════════════════════════════════════════
class Projectile {
  constructor(o) {
    Object.assign(this, o);
    if (!this.owner && typeof game !== 'undefined') this.owner = game.player; // 쏜 사람 (멀티: 참가자의 탄은 그 사람 기준으로 처리 — 처치 에너지·흡혈·부메랑 귀환 등)
    this.pierceLeft = o.pierce || 0; this.radius = o.flame ? 5 : 2; this.traveled = 0; this.alive = true;
    this.bouncesLeft = o.bounce || 0;
    this.hitTargets = new Set();
  }
  update(dt, world) {
    if (!this.alive) return;
    this.age = (this.age || 0) + dt;
    if (this.glow && !this.planted && Math.random() < 0.85) world.effects.part(this.x, this.y, 0, 0, { color: this.glow, life: 0.24, size: (this.size || 2) + 1, size2: 0, drag: 0, add: true }); // 빛나는 궤적
    if (this.mine && this.planted) { // 설치된 지뢰: 적이 가까이 오거나 시간이 다 되면 폭발
      this.mineLeft -= dt;
      if (this.mineLeft <= 0 || world.enemies.some((e) => e.targetable && !e.def.dummy && Math.hypot(e.x - this.x, e.y - this.y) < this.mine.trigger + e.radius)
        || (world.mode === 'lobby' && world.enemies.some((e) => e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < this.mine.trigger + e.radius))) this.detonate(world);
      return;
    }
    if (this.orbit) { // 궤도 구슬
      const o = this.orbit, P = o.owner;
      if (this.age > o.life || P.state === 'DEAD') { this.alive = false; return; }
      o.ang += o.speed * dt; this.x = P.x + Math.cos(o.ang) * o.r; this.y = P.y + Math.sin(o.ang) * o.r * 0.85;
      if (this.rehit) { this.rehitT = (this.rehitT || 0) + dt; if (this.rehitT >= this.rehit) { this.rehitT = 0; this.hitTargets.clear(); } }
      for (const e of world.enemies) {
        if (!e.targetable || this.hitTargets.has(e.id)) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) < e.radius + this.radius + 2) { this.hitTargets.add(e.id); world.damageEnemy(e, this, Math.cos(o.ang), Math.sin(o.ang)); }
      }
      return;
    }
    if (this.grenade) { // 수류탄: 점점 느려지며 굴러가다 시한 폭발
      this.speed *= Math.exp(-this.grenade.drag * dt);
      if (this.age >= this.grenade.fuse) { this.detonate(world); return; }
    }
    if (this.firework && this.age >= this.firework.fuse) { this.alive = false; this.end(world); return; } // 폭죽: 날아가다 터짐
    if (this.trail) { this.trailT = (this.trailT || 0) - dt; if (this.trailT <= 0) { this.trailT = this.trail.every; world.zones.push(new Puddle(this.x, this.y, this.trail.puddle, this.mods)); } } // 지나간 자리에 장판
    if (this.close) { this.baseDmg = this.baseDmg || this.damage; this.damage = this.baseDmg * (1 + this.close * (1 - Math.min(1, this.traveled / this.range))); } // 가까울수록 강함
    if (this.grow) { this.baseDmg = this.baseDmg || this.damage; const g = Math.min(1, this.traveled / this.range); this.damage = this.baseDmg * (1 + this.grow * g); this.size = 2 + Math.round(g * 3); this.radius = 2 + g * 3; } // 멀리 갈수록 커짐
    if (this.erratic) { this.erT = (this.erT || 0) - dt; if (this.erT <= 0) { this.erT = 0.05 + Math.random() * 0.07; const a = Math.atan2(this.dy, this.dx) + (Math.random() - 0.5) * this.erratic; this.dx = Math.cos(a); this.dy = Math.sin(a); } } // 전하 볼트(디아블로 2 차지드 볼트): 지그재그로 흩어지며 나아감
    if (this.bubble) { const w = Math.sin(this.age * 7) * 18 * dt; this.x += -this.dy * w; this.y += this.dx * w; } // 거품: 일렁임
    if (this.homing) this.steer(dt, world);
    if (this.rehit) { this.rehitT = (this.rehitT ?? this.rehit) - dt; if (this.rehitT <= 0) { this.rehitT = this.rehit; this.hitTargets.clear(); } }
    if (this.pull) { // 공허: 주변 적을 끌어당김
      for (const e of world.enemies) {
        if (!e.targetable || e.def.dummy) continue;
        const ddx = this.x - e.x, ddy = this.y - e.y, d = Math.hypot(ddx, ddy);
        if (d < this.pull.radius && d > 4) { const k = this.pull.force * dt * (1 - (e.def.knockbackResist || 0)); moveAndCollide(e, ddx / d * k, ddy / d * k, world.map); }
      }
    }
    if (this.boomerang && (this.back || this.age > 4)) { // 부메랑 귀환: 벽 통과, 플레이어에게 돌아옴
      const p = world.player, ddx = p.x - this.x, ddy = p.y - this.y, d = Math.hypot(ddx, ddy);
      if (d < 10 || this.age > 6) { this.alive = false; return; }
      this.dx = ddx / d; this.dy = ddy / d;
      const st = Math.min(d, this.speed * 1.15 * dt), bx = this.x + this.dx * st, by = this.y + this.dy * st;
      for (const e of world.enemies) {
        if (!e.targetable || this.hitTargets.has(e.id)) continue;
        if (segmentCircleHit(this.x, this.y, bx, by, e.x, e.y, e.radius + this.radius) >= 0) { this.hitTargets.add(e.id); world.damageEnemy(e, this, this.dx, this.dy); }
      }
      this.x = bx; this.y = by; return;
    }
    let dist = this.speed * dt, endByRange = false;
    if (this.traveled + dist >= this.range) { dist = this.range - this.traveled; endByRange = true; }
    const sx = this.x, sy = this.y, ex = sx + this.dx * dist, ey = sy + this.dy * dist;
    const wallT = sweepWall(sx, sy, ex, ey, world.map);
    const limitT = wallT >= 0 ? wallT : 1;

    const hits = [];
    if (!this.grenade) for (const e of world.enemies) {
      if (!e.targetable || this.hitTargets.has(e.id)) continue;
      const t = segmentCircleHit(sx, sy, ex, ey, e.x, e.y, e.radius + this.radius);
      if (t >= 0 && t <= limitT) hits.push({ e, t });
    }
    hits.sort((a, b) => a.t - b.t);
    for (const { e, t } of hits) {
      if (this.explodeRadius && !this.mine) {
        this.x = sx + (ex - sx) * t; this.y = sy + (ey - sy) * t;
        if (this.pierceLeft > 0) { // 관통 폭발탄: 맞은 자리에서 터지고 계속 날아감
          this.pierceLeft--; for (const o of world.enemies) if (Math.hypot(o.x - this.x, o.y - this.y) < this.explodeRadius + o.radius) this.hitTargets.add(o.id);
          world.explodeAt(this.x, this.y, this.explodeRadius, { src: this, color: this.color, hurtEnemies: true }); continue;
        }
        this.detonate(world); return;
      }
      this.hitTargets.add(e.id);
      world.damageEnemy(e, this, this.dx, this.dy);
      if (this.ricochet > 0) { // 튕김 원반: 가까운 다른 적에게 날아감
        let nx = null, bd = 140;
        for (const o of world.enemies) { if (!o.targetable || this.hitTargets.has(o.id)) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; nx = o; } }
        if (nx) {
          this.x = sx + (ex - sx) * t; this.y = sy + (ey - sy) * t; this.ricochet--; this.traveled = 0;
          const dd = Math.hypot(nx.x - this.x, nx.y - this.y) || 1; this.dx = (nx.x - this.x) / dd; this.dy = (nx.y - this.y) / dd;
          world.effects.spark(this.x, this.y, '#ffffff'); return;
        }
      }
      if (this.pierceLeft <= 0) {
        this.x = sx + (ex - sx) * t; this.y = sy + (ey - sy) * t; this.alive = false; this.end(world);
        if (!this.flame) world.effects.impact(this.x, this.y, this.color, Math.atan2(this.dy, this.dx)); return;
      }
      this.pierceLeft--;
    }
    if (wallT >= 0) {
      const px = sx + (ex - sx) * wallT, py = sy + (ey - sy) * wallT;
      world.hitTile(px + this.dx * 3, py + this.dy * 3); // 부서지는 상자
      if (this.mine) { this.x = px - this.dx * 4; this.y = py - this.dy * 4; this.planted = true; this.mineLeft = this.mine.life; return; }
      if (this.explodeRadius) { this.x = px; this.y = py; this.detonate(world); return; }
      if (this.boomerang) { this.x = px - this.dx * 2; this.y = py - this.dy * 2; this.back = true; this.hitTargets.clear(); return; }
      if (this.bouncesLeft > 0) {
        this.bouncesLeft--;
        const hx = world.map.isSolidAt(px + this.dx * 3, py), hy = world.map.isSolidAt(px, py + this.dy * 3);
        if (hx) this.dx = -this.dx;
        if (hy) this.dy = -this.dy;
        if (!hx && !hy) { this.dx = -this.dx; this.dy = -this.dy; }
        this.x = px; this.y = py; this.traveled += dist * wallT;
        this.hitTargets.clear();
        world.effects.impact(px, py, this.color, Math.atan2(this.dy, this.dx));
        return;
      }
      this.x = px - this.dx * 3; this.y = py - this.dy * 3; this.alive = false; this.end(world);
      if (!this.flame) world.effects.impact(this.x, this.y, this.color, Math.atan2(this.dy, this.dx)); return;
    }
    this.x = ex; this.y = ey; this.traveled += dist;
    if (endByRange) {
      if (this.boomerang) { this.back = true; this.hitTargets.clear(); }
      else if (this.mine) { this.planted = true; this.mineLeft = this.mine.life; }
      else if (this.explodeRadius) this.detonate(world);
      else { this.alive = false; this.end(world); }
    }
  }
  // 소멸 시 파편 분열
  end(world) {
    if (this.blackhole) { world.zones.push(new Singularity(this.x, this.y, this.blackhole, this.mods, this.owner)); world.effects.ring(this.x, this.y, 14, this.blackhole.color || '#b060ff'); SFX.play('magic', 0.2); } // 특이점: 멈춘 자리에 중력정 생성
    if (this.puddle) { world.zones.push(new Puddle(this.x, this.y, this.puddle, this.mods)); world.effects.burst(this.x, this.y, this.puddle.color, 10); SFX.play('flame', 0.1); }
    if (!this.split) return;
    const S = this.split, a0 = Math.random() * TAU;
    for (let i = 0; i < S.count; i++) {
      const a = a0 + i * TAU / S.count;
      world.projectiles.push(new Projectile({ x: this.x, y: this.y, dx: Math.cos(a), dy: Math.sin(a), speed: S.speed, range: S.range,
        damage: S.damage, pierce: 0, knockback: 1, mods: this.mods, color: S.colors ? pick(S.colors) : this.color, size: 1, explodeRadius: S.explode || 0 }));
    }
    world.effects.burst(this.x, this.y, this.color, 6);
  }
  steer(dt, world) {
    let best = null, bestD = 170;
    for (const e of world.enemies) {
      if (!e.targetable || e.def.dummy && world.mode !== 'lobby') continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < bestD) { best = e; bestD = d; }
    }
    if (!best) return;
    const cur = Math.atan2(this.dy, this.dx), want = Math.atan2(best.y - this.y, best.x - this.x);
    let diff = want - cur;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    const ang = cur + clamp(diff, -this.homing * dt, this.homing * dt);
    this.dx = Math.cos(ang); this.dy = Math.sin(ang);
  }
  detonate(world) {
    this.alive = false;
    world.explodeAt(this.x, this.y, this.explodeRadius, { src: this, color: this.color, hurtEnemies: true });
    this.end(world);
  }
  render(ctx) {
    const x = Math.round(this.x), y = Math.round(this.y), s = this.size || 1;
    if (this.bubble) { // 거품
      const r = 4 + Math.sin(this.age * 9) * 0.6;
      ctx.fillStyle = 'rgba(190,240,255,0.25)'; ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = this.color; ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 2, 2, 1); return;
    }
    if (this.wave) { // 검기 (초승달)
      const a = Math.atan2(this.dy, this.dx), cx = this.x - this.dx * 6, cy = this.y - this.dy * 6;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = this.color; ctx.lineWidth = 4; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(cx, cy, 11, a - 1.1, a + 1.1); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(cx, cy, 11, a - 0.8, a + 0.8); ctx.stroke();
      ctx.restore(); return;
    }
    if (this.mine && this.planted) {
      ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5a5a3a'; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = Math.floor(this.age * (this.mineLeft < 1.5 ? 12 : 3)) % 2 ? '#ff3a2a' : '#5a1a1a'; ctx.fillRect(x - 1, y - 1, 2, 2);
      return;
    }
    if (this.spriteDef) { // 회전하는 투척물
      const sp = weaponSprite(this.spriteDef);
      ctx.save(); ctx.translate(x, y); ctx.rotate((this.age || 0) * 18); ctx.drawImage(sp.n, -sp.w / 2, -sp.h / 2); ctx.restore(); return;
    }
    if (this.pull) { // 공허 구체
      ctx.strokeStyle = this.color; ctx.globalAlpha = 0.25;
      const a = (this.age || 0) * 6;
      ctx.beginPath(); ctx.arc(x, y, this.pull.radius * 0.6, a, a + 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, this.pull.radius * 0.4, -a, -a + 2); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = '#1a0a2a'; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
      ctx.strokeStyle = this.color; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.stroke(); return;
    }
    if (this.flame) {
      const k = this.traveled / this.range;
      ctx.globalAlpha = 0.8 * (1 - k);
      ctx.fillStyle = k < 0.3 ? '#ffe36b' : k < 0.6 ? this.color : '#a03a1a';
      const r = 2 + k * 6; ctx.fillRect(Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2));
      ctx.globalAlpha = 1; return;
    }
    // 궤적(속도에 비례하는 꼬리) + 가산 혼합 빛
    const tl = Math.min(14, 3 + this.speed / 45);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = this.color; ctx.globalAlpha = 0.55; ctx.lineWidth = s + 0.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - this.dx * tl, y - this.dy * tl); ctx.stroke();
    ctx.globalAlpha = 0.3; ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(this.x, this.y, s * 2 + 2.5, 0, TAU); ctx.fill();
    ctx.restore(); ctx.lineWidth = 1;
    if (this.arrow) { ctx.strokeStyle = this.color; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - this.dx * 8, y - this.dy * 8); ctx.stroke(); }
    ctx.fillStyle = this.color; ctx.fillRect(x - s, y - s, s * 2 + 1, s * 2 + 1);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
  }
}

class EnemyBullet {
  constructor(x, y, vx, vy, damage, color, r) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.damage = damage;
    this.color = color; this.r = r; this.alive = true; this.life = 6;
  }
  update(dt, world) {
    this.life -= dt;
    if (this.flipT !== undefined) { this.flipT -= dt; if (this.flipT <= 0) { this.flipT = undefined; this.vx = -this.vx; this.vy = -this.vy; this.life = Math.max(this.life, 2.5); this.flipped = true; } } /* 반전 화살: 되돌아옴 */
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.life <= 0) { this.alive = false; return; }
    if (world.map.isSolidAt(this.x, this.y)) { world.hitTile(this.x, this.y); this.alive = false; world.effects.impact(this.x, this.y, this.color); return; }
    for (const p of world.allPlayers()) { // 멀티: 모든 플레이어와 부딪힘 — 참가자는 위치가 조금 늦게 오므로 맞는 범위를 25% 작게 (내 화면에서 피했는데 맞는 일 줄임)
      /* 아킬레우스의 방패는 길가메시의 칼날도 막아 되돌림 [사용자 결정] */ if (p.aegisT > 0 && p.state !== 'DEAD' && world.reflectBullet && Math.hypot(p.x - this.x, p.y - this.y) < p.half + this.r + ((p.treasure && p.treasure.reach) || 10)) { world.reflectBullet(this, p); return; } /* 아킬레우스의 방패: 되돌려 보냄 */
      const h = world.coop && world.coop.host && p !== world.coop.me ? p.half * 0.75 : p.half;
      if (p.state !== 'DEAD' && Math.abs(p.x - this.x) < h + this.r - 1 && Math.abs(p.y - this.y) < h + this.r - 1) {
        if (world.withPlayer(p, () => world.damagePlayer(this.damage))) { this.alive = false; world.effects.spark(this.x, this.y, '#fff'); break; }
      } }
  }
  render(ctx) {
    const x = Math.round(this.x), y = Math.round(this.y);
    if (this.blade) { /* 길가메시 보물고의 칼날: 날아가는 방향을 향한 검 (판정은 원 그대로) */
      const a = Math.atan2(this.vy, this.vx), L = this.r * 3.2, c = Math.cos(a), n = Math.sin(a);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.strokeStyle = this.color; ctx.lineWidth = this.r * 2 + 4; ctx.beginPath(); ctx.moveTo(x - c * L, y - n * L); ctx.lineTo(x + c * L * 0.6, y + n * L * 0.6); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - c * L, y - n * L); ctx.lineTo(x + c * L * 0.7, y + n * L * 0.7); ctx.stroke();
      ctx.strokeStyle = '#e8f0ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - c * L * 0.3, y - n * L * 0.3); ctx.lineTo(x + c * L * 0.7, y + n * L * 0.7); ctx.stroke();
      ctx.strokeStyle = this.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - c * L, y - n * L); ctx.lineTo(x - c * L * 0.4, y - n * L * 0.4); ctx.stroke(); // 금빛 자루
      ctx.beginPath(); ctx.moveTo(x - c * L * 0.35 - n * 4, y - n * L * 0.35 + c * 4); ctx.lineTo(x - c * L * 0.35 + n * 4, y - n * L * 0.35 - c * 4); ctx.stroke(); ctx.lineWidth = 1; // 날밑
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + Math.round(c * L * 0.5) - 1, y + Math.round(n * L * 0.5) - 1, 2, 2); return; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.fillStyle = this.color; // 적 탄 빛 (위험 가시성)
    ctx.beginPath(); ctx.arc(this.x, this.y, this.r + 3, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(x, y, this.r + 1, 0, TAU); ctx.fill();
    ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(x, y, this.r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2);
  }
}

// 지연 폭발 장판 (보스 패턴)
/* 가레스의 부정 장판: delay(=지속 시간) 동안 안에 선 플레이어는 공격·스킬을 쓸 수 없음 (피해는 없음) */
class DenyZone {
  constructor(x, y, o) { Object.assign(this, o); this.x = x; this.y = y; this.t = 0; this.alive = true; this.kind = 'deny'; }
  update(dt, world) {
    this.t += dt; if (this.t >= this.delay) { this.alive = false; return; }
    if (this.t < 0.35) return; /* 처음 잠깐은 경고만 */
    for (const p of world.allPlayers()) if (p.state !== 'DEAD' && Math.hypot(p.x - this.x, p.y - this.y) < this.r) p.denyT = 0.15;
  }
  render(ctx) {
    const k = Math.min(1, this.t / 0.35, (this.delay - this.t) / 0.4), x = Math.round(this.x), y = Math.round(this.y), R = this.r, arm = this.t >= 0.35;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.6);
    ctx.globalAlpha = (arm ? 0.22 : 0.1) * k; ctx.fillStyle = '#d8f0ff'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.85 * k; ctx.strokeStyle = arm ? '#ffffff' : '#d8f0ff'; ctx.lineWidth = arm ? 1.5 : 1; ctx.setLineDash(arm ? [] : [3, 3]); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = '#ff8a8a'; ctx.lineWidth = 2; const q = R * 0.35; /* 가운데 금지 표시 */
    ctx.beginPath(); ctx.moveTo(-q, -q); ctx.lineTo(q, q); ctx.moveTo(q, -q); ctx.lineTo(-q, q); ctx.stroke();
    ctx.restore(); ctx.lineWidth = 1; ctx.globalAlpha = 1;
  }
}
/* 아그라베인의 감시의 눈: 공중에 떠서 delay(=지속 시간) 동안 interval마다 가장 가까운 플레이어에게 조준 사격 — 플레이어 공격으로 부술 수 있음 (hp) */
class WatchEye {
  constructor(x, y, o) { Object.assign(this, o); this.x = x; this.y = y; this.t = 0; this.alive = true; this.kind = 'eye'; this.r = 9; this.fireT = 0.8 + Math.random() * 0.5; }
  update(dt, world) {
    this.t += dt; if (this.t >= this.delay || this.hp <= 0) { this.alive = false; world.effects.burst(this.x, this.y, '#d8b070', 8); return; }
    for (const q of world.projectiles) if (q.alive && !q.hitEyes?.has(this) && Math.hypot(q.x - this.x, q.y - this.y) < this.r + 3) { /* 플레이어 탄에 맞으면 깎임 */
      (q.hitEyes || (q.hitEyes = new Set())).add(this); this.hp -= q.damage * (1 + ((q.mods && q.mods.attackBonus) || 0)); world.effects.spark(this.x, this.y, '#ffffff'); if (!(q.pierceLeft > 0)) q.alive = false; }
    this.fireT -= dt; if (this.fireT > 0) return;
    this.fireT = this.interval; let tgt = null, best = 1e9;
    for (const p of world.allPlayers()) if (p.state !== 'DEAD') { const d = Math.hypot(p.x - this.x, p.y - this.y); if (d < best) { best = d; tgt = p; } }
    if (!tgt) return; const base = Math.atan2(tgt.y - this.y, tgt.x - this.x), h = (this.volley - 1) / 2;
    for (let i = 0; i < this.volley; i++) world.enemyShoot(this.x, this.y, base + (i - h) * this.spread, this.speed, this.dmg, this.color, 3);
    world.effects.ring(this.x, this.y, 10, this.color);
  }
  render(ctx) {
    const k = Math.min(1, this.t / 0.3, (this.delay - this.t) / 0.3), x = Math.round(this.x), y = Math.round(this.y), P = typeof game !== 'undefined' && game.player;
    const a = P ? Math.atan2(P.y - y, P.x - x) : 0, blink = (this.fireT != null && this.fireT < 0.25) ? 1 : 0;
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(20,14,8,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 12, 6, 2, 0, 0, TAU); ctx.fill(); /* 그림자 */
    ctx.fillStyle = '#2a2018'; ctx.beginPath(); ctx.ellipse(x, y, 10, 6.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.ellipse(x, y, 8.5, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = blink ? '#ffffff' : this.color; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 3, y + Math.sin(a) * 2, 3.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a0a0a'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 3.4, y + Math.sin(a) * 2.2, 1.4, 0, TAU); ctx.fill();
    if (blink) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 * k; ctx.strokeStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
}
/* 칼날 폭풍 (어쌔신 칼날 3진): 칼날이 사방으로 펼쳐졌다가(out) 잠시 맴돌고(hold) 주인에게 되돌아옴(back) — 나갈 때·돌아올 때 적마다 한 번씩 피해 */
class BladeRing {
  constructor(owner, o) { Object.assign(this, o); this.owner = owner; this.x = owner.x; this.y = owner.y; this.t = 0; this.alive = true; this.a0 = Math.random() * TAU; this.hitOut = new Set(); this.hitBack = new Set(); this.blades = []; }
  get total() { return this.out + this.hold + this.back; }
  radiusAt(t) { return t < this.out ? this.R * (t / this.out) : t < this.out + this.hold ? this.R : this.R * (1 - (t - this.out - this.hold) / this.back); }
  update(dt, world) {
    this.t += dt; if (this.t >= this.total) { this.alive = false; world.effects.burst(this.owner.x, this.owner.y, '#e8eef4', 10); SFX.play('melee', 0.05); return; }
    const back = this.t >= this.out + this.hold, cx = back ? this.owner.x : this.x, cy = back ? this.owner.y : this.y, r = this.radiusAt(this.t), spin = this.a0 + this.t * (back ? 5 : 2.5);
    if (!back) { this.x = this.x; } /* 펼쳐질 때는 처음 자리 기준, 돌아올 때는 주인을 향해 모임 */
    this.blades = []; for (let i = 0; i < this.n; i++) { const a = spin + i * TAU / this.n; this.blades.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85, a]); }
    const set = back ? this.hitBack : this.hitOut, dmg = back ? this.dmgBack : this.dmgOut;
    if (this.t < this.out || back) for (const e of world.enemies) if (e.targetable && !set.has(e)) for (const [bx, by] of this.blades) if (Math.hypot(e.x - bx, e.y - by) < e.radius + 10) {
      set.add(e); world.damageEnemy(e, { damage: dmg, mods: this.owner.mods, knockback: 2 }, e.x - cx, e.y - cy); world.effects.spark(bx, by, '#ffffff'); break; }
  }
  render(ctx) {
    const back = this.t >= this.out + this.hold, cx = back ? this.owner.x : this.x, cy = back ? this.owner.y : this.y, r = this.radiusAt(this.t), spin = this.a0 + this.t * (back ? 5 : 2.5);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.n; i++) { const a = spin + i * TAU / this.n, bx = cx + Math.cos(a) * r, by = cy + Math.sin(a) * r * 0.85, fa = back ? a + Math.PI : a; /* 칼날은 날아가는 방향을 향함 */
      ctx.globalAlpha = 0.35; ctx.strokeStyle = '#9ab0c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx - Math.cos(fa) * 9, by - Math.sin(fa) * 9 * 0.85); ctx.lineTo(bx, by); ctx.stroke(); /* 잔상 */
      ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - Math.cos(fa) * 4, by - Math.sin(fa) * 3.4); ctx.lineTo(bx + Math.cos(fa) * 4, by + Math.sin(fa) * 3.4); ctx.stroke();
      ctx.fillStyle = '#e8eef4'; ctx.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 2, 2); }
    ctx.restore(); ctx.lineWidth = 1; ctx.globalAlpha = 1;
  }
}
/* 정해진 시간 뒤에 한 번 실행 (절대 영도의 얼음 깨짐 등) — 그림 없음 */
class DelayCall {
  constructor(t, fn) { this.t = t; this.fn = fn; this.alive = true; }
  update(dt, world) { this.t -= dt; if (this.t <= 0) { this.alive = false; this.fn(world); } }
  render() {}
}
/* 성광 위성 (빛의 대마도사 3진): 빛의 구체가 주인 둘레를 돌며 가까운 적에게 광선(실명), 주인은 체력 회복 */
class LightSatellites {
  constructor(owner, o) { Object.assign(this, o); this.owner = owner; this.x = owner.x; this.y = owner.y; this.t = 0; this.fireT = 0.2; this.alive = true; this.beams = []; }
  orb(i) { const a = this.t * 2.6 + i * TAU / this.n; return [this.owner.x + Math.cos(a) * this.r, this.owner.y - 6 + Math.sin(a) * this.r * 0.7]; }
  update(dt, world) {
    const p = this.owner; this.t += dt; this.x = p.x; this.y = p.y;
    if (this.t >= this.life || p.state === 'DEAD') { this.alive = false; return; }
    p.hp = Math.min(p.maxHp, p.hp + this.heal * dt);
    for (const b of this.beams) b.t -= dt; this.beams = this.beams.filter((b) => b.t > 0);
    this.fireT -= dt; if (this.fireT > 0) return; this.fireT = this.every;
    for (let i = 0; i < this.n; i++) { const [ox, oy] = this.orb(i); let tgt = null, best = this.range;
      for (const e of world.enemies) if (e.targetable) { const d = Math.hypot(e.x - ox, e.y - oy); if (d < best) { best = d; tgt = e; } }
      if (!tgt) continue; world.damageEnemy(tgt, { damage: this.dmg, mods: p.mods, knockback: 1, status: tgt.def.boss ? null : { type: 'blind', chance: 1, duration: 1.5 } }, tgt.x - ox, tgt.y - oy, { quiet: true }); /* 보스는 실명시키지 않음 (계속 빗나가게 만드는 것 방지) */
      this.beams.push({ x1: ox, y1: oy, x2: tgt.x, y2: tgt.y, t: 0.12 }); }
    if (this.beams.length) SFX.play('beam', 0.1);
  }
  render(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of this.beams) { ctx.globalAlpha = b.t / 0.12; ctx.strokeStyle = '#fff4c0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.stroke(); }
    const k = Math.min(1, (this.life - this.t) / 0.5);
    for (let i = 0; i < this.n; i++) { const [ox, oy] = this.orb(i); ctx.globalAlpha = 0.35 * k; ctx.fillStyle = '#fff4c0'; ctx.beginPath(); ctx.arc(ox, oy, 6, 0, TAU); ctx.fill(); ctx.globalAlpha = k; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ox, oy, 2.5, 0, TAU); ctx.fill(); }
    ctx.restore(); ctx.lineWidth = 1; ctx.globalAlpha = 1;
  }
}
/* ── 기술자 함정 계열 · 덫 장비 ──────────────────────────────────────────
   공통: 피해는 world.damageEnemy에 trap(덫 피해 표시) · from(공격 위치: 갤러해드 방패 판정용) · shockStack(감전 누적) · prey(사냥터 각인 부여)를 실어 보냄
   보스 기믹을 무시하지 않음: 가레스의 부정의 원 안에서는 작동 정지, 갤러해드 방패는 설치물 위치 기준, 부정·성채 무적과 랜슬롯 반격은 그대로 적용 */
function trapDenied(world, x, y) { for (const h of world.hazards) if (h.kind === 'deny' && h.t >= 0.35 && h.t < h.delay && Math.hypot(h.x - x, h.y - y) < h.r) return true; return false; }
function trapHeal(world, holder, owner, amt) { /* 함정 계열 흡혈: 소수점은 모아 두었다가 1 이상일 때 회복, 회복 숫자는 0.4초에 한 번만 */
  if (!owner || owner.state === 'DEAD' || !(amt > 0)) return;
  if (!(owner.trapHealEnd > world.time)) { owner.trapHealEnd = world.time + 1; owner.trapHealSum = 0; } amt = Math.min(amt, owner.maxHp * BALANCE.TRAP.healCap - owner.trapHealSum); if (amt <= 0) return; owner.trapHealSum += amt; /* 함정 회복 모두 합쳐 1초에 최대 체력 healCap까지 */
  holder.healAcc = (holder.healAcc || 0) + amt; const h = Math.floor(holder.healAcc); if (h < 1) return; holder.healAcc -= h;
  const got = Math.min(owner.maxHp - owner.hp, h); if (got > 0) { owner.hp += got; if (!(holder.healTxtT > world.time)) { world.effects.text(owner.x, owner.y - 24, '+' + got, '#7be36b'); holder.healTxtT = world.time + 0.4; } }
}
function trapBurn(dmg) { const B = BALANCE.TRAP.burn; return { type: 'burn', chance: 1, duration: B.duration, dps: dmg * B.dpsRatio }; }
// 화염 투척: 조준 지점까지 포물선으로 날아가 적에 닿거나 도착하면 원형 폭발 (화상 · 밀쳐 냄 · 사냥터 각인)
class FireBomb {
  constructor(owner, tx, ty, o) { Object.assign(this, o); this.owner = owner; this.sx = owner.x; this.sy = owner.y - 4; this.tx = tx; this.ty = ty; this.x = this.sx; this.y = this.sy; this.t = 0; this.alive = true;
    this.dur = Math.max(0.15, Math.hypot(tx - this.sx, ty - this.sy) / this.speed); }
  update(dt, world) {
    this.t += dt; const k = Math.min(1, this.t / this.dur); this.x = this.sx + (this.tx - this.sx) * k; this.y = this.sy + (this.ty - this.sy) * k; this.h = Math.sin(k * Math.PI) * 18;
    if (Math.random() < 0.7) world.effects.part(this.x + randInt(-2, 2), this.y - this.h, randInt(-15, 15), randInt(-10, 10), { color: Math.random() < 0.5 ? '#ffb04a' : '#ff6a2a', life: 0.3, size: 1.5, size2: 0, drag: 2, add: true }); /* 날아가며 흩어지는 불씨 */
    const hit = k > 0.15 && world.enemies.some((e) => e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < e.radius + 5);
    if (!hit && k < 1 && !world.map.isSolidAt(this.x, this.y)) return;
    this.alive = false; const fx = world.effects, R = this.radius;
    for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < R + e.radius) {
      const dx = e.x - this.x, dy = e.y - this.y, d = Math.hypot(dx, dy) || 1;
      const h0 = e.hp; world.damageEnemy(e, { damage: this.dmg, mods: this.owner.mods, knockback: this.kb, status: trapBurn(this.dmg), prey: true, from: { x: this.x, y: this.y } }, dx / d, dy / d);
      trapHeal(world, this, this.owner, Math.max(0, h0 - Math.max(0, e.hp)) * (BALANCE.TRAP.firetoss.lifesteal || 0)); } /* 준 피해의 lifesteal 회복 */
    fx.ring(this.x, this.y, 8, '#fff4c0'); fx.explosion(this.x, this.y, R * 0.55, '#ff8a3a'); fx.ring(this.x, this.y, R, '#ff6a2a'); /* 백황색 섬광 → 주황·적색 확산 */
    for (let i = 0; i < 6; i++) { const a = Math.random() * TAU; fx.part(this.x, this.y, Math.cos(a) * 20, Math.sin(a) * 14 - 10, { color: 'rgba(40,30,30,0.6)', life: 0.9, size: 3, size2: 6, drag: 2 }); } /* 남는 연기 */
    world.addShake(0.1, 2); SFX.play('explode', 0.05);
  }
  render(ctx) { const x = Math.round(this.x), y = Math.round(this.y - (this.h || 0));
    if (typeof drawTrapArt === 'function') { ctx.fillStyle = 'rgba(20,16,24,0.3)'; ctx.fillRect(Math.round(this.x) - 3, Math.round(this.y) + 2, 6, 2); if (drawTrapArt(ctx, 'bomb', Math.floor(this.t * 14) % 2 === 0, x, y + 5)) return; } /* 화염 투척 폭탄 스프라이트 (심지 불꽃 깜빡임) */
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.fillStyle = '#ff6a2a'; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffd04a'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 2); ctx.restore(); }
}
// 전류 격자: 지면의 전기 격자 — 처음 들어온 적마다 한 번씩 전격 피해 + 기절(보스는 덫 규칙: 3번 묶이면 면역·절반 시간, 행동 방해 면역 보스는 기절 없음)
//  피해 = dmg × min(maxMult, 1 + perHit × (격자 안 적 수 - 1)) · 같은 적은 한 격자에서 한 번만 기절 (무한 연장 방지)
class ShockGrid { /* 전류 격자 = 디아블로 2 쇼크 웹: 던진 자리에서 전기 가시들이 둥글게 퍼져 박히고, 이웃한 가시끼리 전류가 이어짐 — 가시·전류선·그물 안에 닿아 있는 동안 지속 피해 */
  constructor(owner, x, y, o) { Object.assign(this, o); this.owner = owner; this.x = x; this.y = y; this.t = 0; this.alive = true; this.hit = new Set(); this.lit = 0;
    const n = this.spikes || 7, a0 = Math.random() * TAU; this.sp = [];
    for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n + (Math.random() - 0.5) * 0.35; this.sp.push({ a, d: this.r * (0.78 + Math.random() * 0.22) }); } }
  spikePos(k) { const s = Math.min(1, this.t / 0.3), q = this.sp[k]; return { x: this.x + Math.cos(q.a) * q.d * s, y: this.y + Math.sin(q.a) * q.d * s * 0.75 }; }
  touches(e) { const n = this.sp.length, spread = this.t < 0.34;
    if (!spread) { const dx = e.x - this.x, dy = (e.y - this.y) / 0.75, inR = this.inR || (this.inR = Math.min(...this.sp.map((q) => q.d))); if (Math.hypot(dx, dy) < inR + e.radius) return true; } /* 다 퍼진 뒤: 그물 안쪽 전체가 전기 지대 (지속 피해) */
    for (let k = 0; k < n; k++) { const A = this.spikePos(k), B = this.spikePos((k + 1) % n);
      if (spread && segmentCircleHit(this.x, this.y, A.x, A.y, e.x, e.y, 4 + e.radius) >= 0) return true; /* 가시가 가운데에서 퍼져 나가는 동안: 지나가는 적도 맞음 (던진 자리의 적) */
      if (Math.hypot(e.x - A.x, e.y - A.y) < 7 + e.radius || segmentCircleHit(A.x, A.y, B.x, B.y, e.x, e.y, 4 + e.radius) >= 0) return true; } return false; }
  update(dt, world) {
    this.t += dt; if (this.t >= this.life) { this.alive = false; return; }
    this.lit = Math.max(0, this.lit - dt * 3);
    if (this.t < 0.03 || trapDenied(world, this.x, this.y)) return;
    const inside = world.enemies.filter((e) => e.targetable && this.touches(e)); if (!inside.length) return;
    this.nextT = this.nextT || new Map();
    for (const e of inside) {
      if (!this.hit.has(e)) { this.hit.add(e); world.trapRoot(e, e.def.boss ? this.stun * 0.5 : this.stun); } /* 처음 닿을 때 기절 (보스는 절반, 3번 뒤 면역은 trapRoot가 처리) */
      if (this.nextT.get(e) > this.t) continue; this.nextT.set(e, this.t + (this.tick || 1)); this.lit = 1; /* 지속 피해: 같은 적은 tick초에 한 번 */
      const h0 = e.hp; world.damageEnemy(e, { damage: this.dot, mods: this.owner.mods, knockback: 0, trap: true, prey: true, from: { x: this.x, y: this.y } }, 0, 0);
      trapHeal(world, this, this.owner, Math.max(0, h0 - Math.max(0, e.hp)) * (this.lifesteal || 0)); /* 준 피해의 lifesteal 회복 */
      const A = this.spikePos(Math.floor(Math.random() * this.sp.length)); world.effects.lightning(A.x, A.y - 4, e.x, e.y - 4); }
  }
  render(ctx) {
    const k = Math.min(1, this.t / 0.25, (this.life - this.t) / 0.5), n = this.sp.length, P = [];
    for (let i = 0; i < n; i++) P.push(this.spikePos(i));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const A = P[i], B = P[(i + 1) % n]; if (Math.random() < 0.15) continue; /* 이웃 가시 사이 전류 (깜빡임) */
      const mx = (A.x + B.x) / 2 + randInt(-3, 3), my = (A.y + B.y) / 2 + randInt(-3, 3) - 3;
      ctx.globalAlpha = (0.45 + 0.4 * this.lit) * k; ctx.strokeStyle = '#7ac8ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(A.x, A.y - 3); ctx.lineTo(mx, my); ctx.lineTo(B.x, B.y - 3); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k;
    for (const A of P) { const x = Math.round(A.x), y = Math.round(A.y); ctx.fillStyle = 'rgba(20,16,24,0.35)'; ctx.fillRect(x - 2, y, 4, 1);
      if (typeof drawTrapArt === 'function' && drawTrapArt(ctx, 'spike', this.lit > 0.25 || (Math.floor(this.t * 6) + x) % 5 === 0, x, y + 2)) continue; /* 가시 스프라이트 (전류가 흐르면 빛남) */
      ctx.fillStyle = '#5a6a8a'; ctx.fillRect(x - 1, y - 5, 2, 5); /* 박힌 가시 */
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = (Math.floor(this.t * 10) + x) % 3 ? '#9ad8ff' : '#e0f4ff'; ctx.fillRect(x - 1, y - 6, 2, 2); ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
  }
}
// 설치형 파수기 (덫 장비 4종 + 망자의 파수기): kind = bolt(산탄 전류) · inferno(업화 분사) · wave(화염 파도) · thunder(뇌격) · death(망자의 파수기)
//  P = 무기 데이터의 sentry (또는 망자의 파수기 설정), dmg = 피해, getMods = 공격력 보정 (덫 장비는 무기 강화 포함)
class TrapSentry {
  constructor(owner, x, y, kind, P, o) { Object.assign(this, o); this.owner = owner; this.x = x; this.y = y; this.kind = kind; this.P = P; this.t = 0; this.alive = true; this.cd = 0.6; this.scanT = 0; this.target = null; this.ang = -Math.PI / 2;
    this.charging = -1; this.beamT = 0; this.waves = []; this.zaps = []; this.corpseT = 0.8; }
  src(dmg, extra) { return Object.assign({ damage: dmg, mods: this.getMods ? this.getMods() : this.owner.mods, knockback: 1, trap: true, equip: this.kind !== 'death', from: { x: this.x, y: this.y } }, extra); } /* equip: 덫 장비(무기) — 보스에게 따로 배율 */
  valid(e) { return e && e.alive && e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < this.P.range + e.radius; }
  update(dt, world) {
    const P = this.P; this.t += dt; if (this.t >= P.life || (P.shots && this.shotN >= P.shots && !this.waves.length && this.charging < 0)) { this.alive = false; world.effects.burst(this.x, this.y, '#8a94a4', 6); return; } /* 발사 횟수가 정해진 덫(화염 파도탑 5회)은 다 쏘면 사라짐 */
    for (const z of this.zaps) z.t -= dt; if (this.zaps.length) this.zaps = this.zaps.filter((z) => z.t > 0); if (this.fireFx > 0) this.fireFx -= dt;
    this.disabled = trapDenied(world, this.x, this.y); if (this.disabled) { this.charging = -1; this.beamT = 0; return; } /* 가레스의 부정의 원: 작동 정지 */
    this.updateWaves(dt, world);
    if (this.kind === 'death') this.corpseT -= dt;
    this.scanT -= dt; if (this.scanT <= 0 || !this.valid(this.target)) { this.scanT = BALANCE.TRAP.scan; /* 탐색은 일정 간격으로만 */
      if (!this.valid(this.target) || this.scanT === BALANCE.TRAP.scan) { let best = null, bd = 1e9; for (const e of world.enemies) { if (!e.targetable) continue; const d = Math.hypot(e.x - this.x, e.y - this.y); if (d < P.range + e.radius && d < bd && hasLineOfSight(this, e, world.map)) { bd = d; best = e; } } this.target = best; } }
    const tg = this.target; if (tg) { const want = Math.atan2(tg.y - this.y, tg.x - this.x); let df = want - this.ang; df = Math.atan2(Math.sin(df), Math.cos(df)); this.ang += clamp(df, -6 * dt, 6 * dt); }
    if (this.beamT > 0) { this.updateBeam(dt, world); return; }
    if (this.charging >= 0) { this.charging += dt; if (this.charging >= (P.charge || 0.3)) { this.charging = -1; if (tg) this.fire(world, tg); } return; }
    this.cd -= dt; if (this.cd <= 0 && tg && !(P.shots && this.shotN >= P.shots)) { this.cd = P.every; this.charging = 0; }
  }
  fire(world, tg) {
    const P = this.P, fx = world.effects, a = Math.atan2(tg.y - this.y, tg.x - this.x); this.fireFx = 0.3; /* 스프라이트 발사 프레임 */
    if (this.kind === 'bolt') { /* 차지드 볼트 센트리: 전하 볼트 여러 개를 대상 쪽으로 — 각각 지그재그로 흩어지며 따로 맞음, 감전 누적 */
      for (let i = 0; i < P.count; i++) { const b = a + (i / (P.count - 1) - 0.5) * P.spread;
        world.projectiles.push(new Projectile(Object.assign({ x: this.x, y: this.y - 6, dx: Math.cos(b), dy: Math.sin(b), speed: P.speed, range: P.range + 30, pierce: 0, color: '#9ad8ff', size: 2, owner: this.owner, srcId: 'trap_bolt', erratic: P.erratic || 0 }, this.src(this.dmg, { shockStack: true })))); }
      fx.ring(this.x, this.y - 6, 9, '#e0f4ff'); SFX.play('react', 0.08);
    } else if (this.kind === 'inferno') { this.beamT = P.beamTime; this.beamA = a; this.tickT = 0; this.beamLen = 0; SFX.play('beam', 0.1); /* 웨이크 오브 인페르노: 화염 줄기를 뿜으며 천천히 대상을 따라 돎 */
    } else if (this.kind === 'wave') { this.shotN = (this.shotN || 0) + 1; this.waves.push({ a, d: 6, next: 14, alive: true, sides: [], hit: new Set() }); fx.ring(this.x, this.y, 10, '#ffd04a'); SFX.play('explode', 0.08); /* 웨이크 오브 파이어: 가운데 화염 미사일이 대상 쪽으로 전진하며 emitEvery픽셀마다 진행 방향에 수직으로 좌우 화염 미사일 한 쌍을 방출 — 한 발에서 같은 적은 한 번만 맞음, 트랩은 shots번 쏜 뒤 사라짐 */
    } else if (this.kind === 'thunder' || this.kind === 'death') { /* 라이트닝 센트리·데스 센트리: 대상 쪽으로 일직선 관통 번개 (선 위의 적 모두) */
      if (this.kind === 'death' && this.tryCorpse(world)) return; /* 데스 센트리: 쓸 수 있는 시체가 있으면 번개 대신 시체 폭발 */
      this.bolt(world, a); SFX.play('react', 0.08);
    }
  }
  hurt(world, e, src, kx, ky, opts) { /* 피해를 주고 실제로 깎인 체력을 돌려줌 — 망자의 파수기는 그중 lifesteal만큼 주인 체력 회복 */
    const h0 = e.hp; world.damageEnemy(e, src, kx, ky, opts); const dealt = Math.max(0, h0 - Math.max(0, e.hp));
    if (this.kind === 'death' && dealt > 0) this.healOwner(world, dealt * BALANCE.TRAP.death.lifesteal);
    return dealt;
  }
  healOwner(world, amt) { trapHeal(world, this, this.owner, amt); }
  bolt(world, a) { /* 일직선 관통 번개: 사거리 끝(벽이 있으면 벽 앞)까지 선 위의 적을 한 번씩 */
    const P = this.P, x0 = this.x, y0 = this.y - 10, L = P.range + 20; let ex = x0 + Math.cos(a) * L, ey = y0 + Math.sin(a) * L;
    const st = sweepWall(x0, y0, ex, ey, world.map); if (st >= 0) { ex = x0 + (ex - x0) * st; ey = y0 + (ey - y0) * st; }
    const W = P.width || 6, death = this.kind === 'death';
    for (const e of world.enemies) if (e.targetable && segmentCircleHit(x0, y0, ex, ey, e.x, e.y - 4, W + e.radius) >= 0) {
      const src = this.src(this.dmg, { shockStack: true, prey: death });
      this.hurt(world, e, src, Math.cos(a), Math.sin(a)); world.effects.spark(e.x, e.y - 4, '#e0f4ff'); }
    world.effects.lightning(x0, y0, ex, ey); this.zaps.push({ x0, y0, x1: ex, y1: ey, t: 0.14 });
  }
  zap(world, x0, y0, e, dmg) { world.damageEnemy(e, this.src(dmg, { shockStack: true, prey: this.kind === 'death' }), e.x - x0, e.y - y0); world.effects.lightning(x0, y0, e.x, e.y - 4); this.zaps.push({ x0, y0, x1: e.x, y1: e.y - 4, t: 0.12 }); world.effects.spark(e.x, e.y - 4, '#e0f4ff'); }
  updateBeam(dt, world) { /* 업화 분사기: 좁고 긴 화염 — 줄기가 뻗어 나가며(flow) 대상 쪽으로 천천히 돎(turn), tick마다 줄기 위의 적 */
    const P = this.P; this.beamT -= dt; this.tickT -= dt;
    const tg = this.target; if (tg && tg.alive) { let df = Math.atan2(tg.y - this.y, tg.x - this.x) - this.beamA; df = Math.atan2(Math.sin(df), Math.cos(df)); this.beamA += clamp(df, -(P.turn || 1.6) * dt, (P.turn || 1.6) * dt); }
    this.beamLen = Math.min(P.range, (this.beamLen || 0) + (P.flow || 1e9) * dt);
    const a = this.beamA, len = this.beamLen, ex = this.x + Math.cos(a) * len, ey = this.y + Math.sin(a) * len;
    if (Math.random() < 0.8) { const k = Math.random(); world.effects.part(this.x + Math.cos(a) * len * k, this.y + Math.sin(a) * len * k - 4, randInt(-10, 10), -15, { color: Math.random() < 0.5 ? 'rgba(60,20,20,0.5)' : '#ff8a3a', life: 0.5, size: 2, size2: 4, drag: 1 }); }
    if (this.tickT > 0) return; this.tickT = P.tick;
    for (const e of world.enemies) if (e.targetable && segmentCircleHit(this.x, this.y, ex, ey, e.x, e.y, P.width + e.radius) >= 0) world.damageEnemy(e, this.src(this.dmg, { status: trapBurn(this.dmg), knockback: 0 }), Math.cos(a), Math.sin(a), { quiet: true });
  }
  updateWaves(dt, world) { /* 화염 파도탑 (웨이크 오브 파이어): 중심 미사일 + 수직 좌우 미사일 — 시각(불꽃 그림)과 판정(미사일 위치마다 원 판정, 한 발에 적마다 1회)을 분리 */
    if (!this.waves.length) return; const P = this.P, fx = world.effects;
    const hitAt = (w, x, y, r) => { for (const e of world.enemies) if (e.targetable && !w.hit.has(e) && Math.hypot(e.x - x, e.y - y) < r + e.radius) { w.hit.add(e); const dx = e.x - this.x, dy = e.y - this.y, d = Math.hypot(dx, dy) || 1; world.damageEnemy(e, this.src(this.dmg, { status: trapBurn(this.dmg) }), dx / d, dy / d); } };
    const ember = (x, y, vx, vy) => { /* 진행 방향으로 튀는 불씨 + 지나간 자리의 잔광 */
      if (Math.random() < 0.5) fx.part(x, y - 2, vx * 0.6 + randInt(-12, 12), vy * 0.6 - 14 - Math.random() * 12, { color: pick(['#fff4c0', '#ffd04a', '#ff9a3a']), life: 0.18 + Math.random() * 0.12, size: 1.5, size2: 0, drag: 3, add: true });
      if (Math.random() < 0.35) fx.part(x + randInt(-2, 2), y, 0, -6, { color: pick(['rgba(255,120,40,0.5)', 'rgba(200,48,26,0.45)']), life: 0.35, size: 3, size2: 1, drag: 4, add: true }); };
    for (const w of this.waves) {
      const ca = Math.cos(w.a), sa = Math.sin(w.a);
      if (w.alive) { w.d += P.waveSpeed * dt; const hx = this.x + ca * w.d, hy = this.y + sa * w.d * 0.85;
        if (w.d >= P.range || world.map.isSolidAt(hx, hy)) w.alive = false;
        else { hitAt(w, hx, hy, 7); ember(hx, hy, ca * P.waveSpeed, sa * P.waveSpeed);
          while (w.next <= w.d) { const bx = this.x + ca * w.next, by = this.y + sa * w.next * 0.85; /* 진행 방향에 수직(±90°) 좌우 한 쌍 */
            for (const sg of [-1, 1]) w.sides.push({ x: bx, y: by, vx: -sa * sg * P.sideSpeed, vy: ca * sg * P.sideSpeed * 0.85, t: 0, life: P.sideLife * (0.85 + Math.random() * 0.3), wob: Math.random() * TAU });
            w.next += P.emitEvery; } } }
      for (const q of w.sides) { if (q.t >= q.life) continue; q.t += dt; const k = 1 - q.t / q.life, nx = q.x + q.vx * dt * (0.55 + 0.45 * k), ny = q.y + q.vy * dt * (0.55 + 0.45 * k); /* 갈수록 느려지며 사그라듦 */
        if (world.map.isSolidAt(nx, ny)) { q.t = q.life; continue; } q.x = nx; q.y = ny; hitAt(w, q.x, q.y, 6); ember(q.x, q.y, q.vx, q.vy); }
      w.sides = w.sides.filter((q) => q.t < q.life); }
    this.waves = this.waves.filter((w) => w.alive || w.sides.length);
  }
  drawFlame(ctx, x, y, dx, dy, len, w, a, seed) { /* 화염 미사일 한 개: 머리(백·노랑) → 중간(주황) → 꼬리(진주황·적색), 가장자리는 프레임마다 흔들림 */
    const dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl * 0.85, px = -uy, py = ux, tt = this.t * 24 + seed;
    ctx.globalAlpha = a;
    for (let i = len; i >= 0; i--) { const f = i / len, cx = x - ux * i, cy = y - uy * i, half = Math.max(0.5, w * (f < 0.25 ? 0.6 + f * 1.6 : 1.15 - f * 0.9)) + (((i * 7 + Math.floor(tt)) % 3) - 1) * 0.5;
      ctx.fillStyle = f > 0.7 ? '#a8201a' : f > 0.45 ? '#e04a1a' : '#ff8a2a'; ctx.fillRect(Math.round(cx + px * half - 0.5), Math.round(cy + py * half - 0.5), 1, 1); ctx.fillRect(Math.round(cx - px * half - 0.5), Math.round(cy - py * half - 0.5), 1, 1);
      if (f < 0.75) { ctx.fillStyle = f < 0.2 ? '#fff4c0' : f < 0.45 ? '#ffd04a' : '#ffa03a'; const hi = Math.max(0, half - 1); for (let s = -hi; s <= hi; s += 1) ctx.fillRect(Math.round(cx + px * s - 0.5), Math.round(cy + py * s - 0.5), 1, 1); } }
  }
  tryCorpse(world) { /* 망자의 파수기(데스 센트리): 이번 발사를 주변의 쓰이지 않은 시체 폭발로 (시체는 used 표시로 한 번만 — 다른 파수기도 다시 못 씀, 폭발 간격은 corpseEvery) */
    const D = BALANCE.TRAP.death; if (this.corpseT > 0) return false;
    const c = (world.corpses || []).find((q) => !q.used && world.time - q.t < BALANCE.TRAP.corpseLife && Math.hypot(q.x - this.x, q.y - this.y) < D.corpseRange); if (!c) return false;
    c.used = true; this.corpseT = D.corpseEvery;
    const fx = world.effects, hp = c.maxHp || 0, dmg = Math.min(hp * D.corpseHp, world.skillDmg(D.corpseCap)); /* 데스 센트리: 죽은 적 최대 체력의 corpseHp (공격력 보정·치명타·사냥터 각인 없이 고정 비율, 보스에게는 덫 배율) */
    const fixed = { attackBonus: 0, critChance: 0, critMultiplier: 1 };
    if (dmg > 0) for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - c.x, e.y - c.y) < D.corpseR + e.radius) this.hurt(world, e, Object.assign(this.src(e.def.boss ? Math.min(dmg, world.skillDmg(D.bossCorpse)) : dmg, { prey: true, corpse: true, from: { x: c.x, y: c.y } }), { mods: fixed }), e.x - c.x, e.y - c.y);
    this.healOwner(world, Math.min(hp * D.corpseHeal, (this.owner ? this.owner.maxHp : 0) * D.corpseHealCap)); /* 시체를 터뜨리면 죽은 적 최대 체력의 corpseHeal만큼 회복 */
    fx.corpseBlast(c.x, c.y, D.corpseR); if (world.addShake) world.addShake(0.12, 2.5); /* 시체 폭발 이펙트 */
    world.effects.lightning(this.x, this.y - 10, c.x, c.y); SFX.play('explode', 0.06); return true;
  }
  render(ctx) {
    const x = Math.round(this.x), y = Math.round(this.y), t = this.t, k = Math.min(1, t / 0.2, (this.P.life - t) / 0.5), ch = this.charging >= 0 ? this.charging / (this.P.charge || 0.3) : 0, dim = this.disabled ? 0.45 : 1;
    const fire = this.kind === 'inferno' || this.kind === 'wave', core = this.kind === 'death' ? '#4a6aff' : fire ? (this.kind === 'wave' ? '#ffb04a' : '#ff5a2a') : '#7ac8ff';
    ctx.save(); ctx.globalAlpha = k * dim;
    ctx.fillStyle = 'rgba(20,16,24,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 8, 3, 0, 0, TAU); ctx.fill(); /* 그림자 */
    const artKind = fire ? 'inferno' : this.kind === 'thunder' ? 'bolt' : this.kind; /* [사용자 결정] 화염 덫은 모두 업화 분사기 그림, 번개 덫(뇌격탑)은 산탄 전류탑 그림 */
    const art = typeof drawTrapArt === 'function' && trapArt(artKind, false);
    if (art) { /* 스프라이트 (대기 / 충전·발사 중) — 화염 덫은 대상 쪽을 바라봄 */
      const firing = this.charging >= 0 || this.beamT > 0 || this.fireFx > 0;
      drawTrapArt(ctx, artKind, firing, x, y + 5, fire && Math.cos(this.beamT > 0 ? this.beamA : this.ang) < 0);
      if (ch > 0 && !fire) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ch * 0.6 * k * dim; ctx.fillStyle = core; ctx.beginPath(); ctx.arc(x, y - (this.kind === 'death' ? 11 : 7), 2 + ch * 2, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k * dim; } /* 충전 빛 */
    } else {
    const big = this.kind === 'inferno' || this.kind === 'thunder' || this.kind === 'wave';
    ctx.fillStyle = this.kind === 'death' ? '#2a2438' : '#5a5e6a'; ctx.fillRect(x - (big ? 6 : 5), y - 4, big ? 12 : 10, 7); ctx.fillStyle = '#8a8e9a'; ctx.fillRect(x - (big ? 6 : 5), y - 4, big ? 12 : 10, 1); /* 받침 */
    if (this.kind === 'wave') for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t; ctx.fillStyle = '#c86a2a'; ctx.fillRect(Math.round(x + Math.cos(a) * 7) - 1, Math.round(y - 6 + Math.sin(a) * 4) - 1, 2, 2); } /* 원형 배출구 */
    ctx.save(); ctx.translate(x, y - 7); ctx.rotate(this.ang); ctx.fillStyle = '#6a6e7a'; ctx.fillRect(0, -1.5, big ? 8 : 6, 3); ctx.restore(); /* 대상 쪽으로 도는 상단 */
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.5 + 0.3 * Math.sin(t * 6) + ch * 0.8; ctx.globalAlpha = Math.min(1, pulse) * k * dim; ctx.fillStyle = core; ctx.beginPath(); ctx.arc(x, y - 7, (big ? 3.5 : 2.5) + ch * 2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 8, 2, 2);
    if (this.kind === 'thunder' && Math.sin(t * 9) > 0.8) { ctx.strokeStyle = '#e0f4ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x + randInt(-4, 4), y - 15); ctx.lineTo(x + randInt(-3, 3), y - 19); ctx.stroke(); } /* 위로 튀는 작은 번개 */
    if (this.kind === 'inferno' && Math.random() < 0.3) { ctx.fillStyle = '#ff8a3a'; ctx.fillRect(x + Math.round(Math.cos(this.ang) * 8), y - 8, 1, 1); }
    }
    if (this.beamT > 0) { const a = this.beamA, L = this.beamLen || this.P.range, ex = x + Math.cos(a) * L, ey = y - 6 + Math.sin(a) * L; /* 업화: 중심 백황색 · 외곽 주황·적색 */
      ctx.globalAlpha = 0.45 * dim; ctx.strokeStyle = '#ff4a2a'; ctx.lineWidth = this.P.width * 1.6; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.globalAlpha = 0.8 * dim; ctx.strokeStyle = '#ffb04a'; ctx.lineWidth = this.P.width; ctx.stroke(); ctx.strokeStyle = '#fff4c0'; ctx.lineWidth = 3; ctx.stroke(); }
    for (const w of this.waves) { /* 화염 파도 (웨이크 오브 파이어): 지면 그을음 → 좌우 미사일 → 중심 미사일 */
      const ca = Math.cos(w.a), sa = Math.sin(w.a); ctx.save();
      ctx.globalAlpha = 0.18 * dim; ctx.fillStyle = '#2a0e08'; for (const q of w.sides) { ctx.beginPath(); ctx.ellipse(q.x, q.y + 1, 6, 2.5, 0, 0, TAU); ctx.fill(); } /* 화염이 지면을 덮는 그을음 */
      ctx.globalCompositeOperation = 'lighter';
      for (const q of w.sides) { const k = 1 - q.t / q.life; this.drawFlame(ctx, q.x, q.y, q.vx, q.vy, 6 + Math.round(8 * k), 2 + 1.5 * k, (0.4 + 0.6 * k) * dim, q.wob * 10); }
      if (w.alive) this.drawFlame(ctx, x + ca * w.d, y + sa * w.d * 0.85, ca, sa, 14, 3.5, dim, 0);
      ctx.restore(); }
    for (const z of this.zaps) { ctx.globalAlpha = (z.t / 0.12) * dim; ctx.strokeStyle = this.kind === 'death' ? '#9ab0ff' : '#e0f4ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(z.x0, z.y0); const mx = (z.x0 + z.x1) / 2 + randInt(-5, 5), my = (z.y0 + z.y1) / 2 + randInt(-5, 5); ctx.lineTo(mx, my); ctx.lineTo(z.x1, z.y1); ctx.stroke(); }
    ctx.restore(); ctx.lineWidth = 1; ctx.globalAlpha = 1;
  }
}
class Hazard {
  constructor(x, y, o) { Object.assign(this, o); this.x = x; this.y = y; this.t = 0; this.alive = true; }
  update(dt, world) {
    this.t += dt;
    if (this.t < this.delay) return;
    this.alive = false;
    for (const p of world.allPlayers()) if (p.state !== 'DEAD' && Math.hypot(p.x - this.x, p.y - this.y) < this.r + p.half) world.withPlayer(p, () => world.damagePlayer(this.damage));
    world.effects.explosion(this.x, this.y, this.r, this.color);
    for (let i = 0; i < this.bullets; i++)
      world.enemyShoot(this.x, this.y, i * TAU / this.bullets + Math.random() * 0.3, 110, Math.round(this.damage * 0.7), this.color, 3);
    world.addShake(0.08, 2);
  }
  render(ctx) {
    if (this.t < 0) return;
    const k = clamp(this.t / this.delay, 0, 1), x = Math.round(this.x), y = Math.round(this.y);
    ctx.fillStyle = `rgba(255,60,40,${0.1 + 0.25 * k})`; ctx.beginPath(); ctx.arc(x, y, this.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = this.color; ctx.beginPath(); ctx.arc(x, y, this.r * k, 0, TAU); ctx.stroke();
  }
}

// 기술자 포탑
class Turret {
  constructor(x, y, owner, o = {}) { this.x = x; this.y = y; this.owner = owner; this.follow = o.follow || null; this.life = o.life || 12; this.dmg = o.damage || 8; this.rate = o.rate || 0.2; this.range = o.range || 220; this.speed = o.speed || 380; this.cd = 0.3; this.ang = 0; this.alive = true; }
  update(dt, world) {
    this.life -= dt; this.cd -= dt;
    if (this.life <= 0) { this.alive = false; world.effects.burst(this.x, this.y, '#aaa', 6); return; }
    if (this.follow) { this.t = (this.t || 0) + dt; const a = this.t * 1.6 + this.follow.slot, P = this.owner; this.x += (P.x + Math.cos(a) * 20 - this.x) * Math.min(1, dt * 6); this.y += (P.y - 10 + Math.sin(a) * 8 - this.y) * Math.min(1, dt * 6); } // 드론: 플레이어 주위를 돎
    let best = null, bestD = this.range;
    for (const e of world.enemies) {
      if (!e.targetable) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < bestD && hasLineOfSight(this, e, world.map)) { best = e; bestD = d; }
    }
    if (!best) return;
    this.ang = Math.atan2(best.y - this.y, best.x - this.x);
    if (this.cd <= 0) {
      this.cd = this.rate;
      world.projectiles.push(new Projectile({ x: this.x, y: this.y - 3, dx: Math.cos(this.ang), dy: Math.sin(this.ang),
        speed: this.speed, range: this.range + 40, damage: this.dmg, pierce: 0, knockback: 1, mods: this.wmods ? this.wmods() : this.owner.mods, color: '#ffe36b', size: 1 }));
    }
  }
  render(ctx) {
    const x = Math.round(this.x), y = Math.round(this.y);
    if (this.life < 2 && Math.floor(this.life * 10) % 2 === 0) return;
    if (this.follow) { // 드론: 떠다니는 작은 기계 + 프로펠러
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 4, y + 10, 8, 2);
      ctx.fillStyle = OUTLINE; ctx.fillRect(x - 5, y - 3, 10, 6); ctx.fillStyle = '#5a6a7a'; ctx.fillRect(x - 4, y - 2, 8, 4); ctx.fillStyle = '#7ad0ff'; ctx.fillRect(x - 1, y - 1, 2, 2);
      ctx.fillStyle = Math.floor(this.life * 20) % 2 ? '#c8d0dc' : '#8a94a4'; ctx.fillRect(x - 7, y - 5, 5, 1); ctx.fillRect(x + 2, y - 5, 5, 1); return; }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 6, y + 4, 12, 2);
    ctx.fillStyle = '#5a5a6a'; ctx.fillRect(x - 6, y - 2, 12, 7);
    ctx.fillStyle = '#c08a30'; ctx.fillRect(x - 4, y - 6, 8, 5);
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x + Math.cos(this.ang) * 9, y - 3 + Math.sin(this.ang) * 9); ctx.stroke();
    ctx.lineWidth = 1;
  }
}

// 지역 장악 웅덩이 (화염병 등): 범위 안 적에게 주기적으로 피해 + 상태이상
class Puddle {
  constructor(x, y, o, mods) { this.x = x; this.y = y; this.r = o.r; this.life = o.life; this.tick = o.tick; this.dmg = o.dmg; this.status = o.status; this.color = o.color; this.mods = mods; this.t = 0; this.next = 0; this.alive = true; }
  update(dt, world) {
    this.t += dt; this.next -= dt;
    if (this.t >= this.life) { this.alive = false; return; }
    if (this.next <= 0) {
      this.next = this.tick;
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, (e.y - this.y) / 0.6) < this.r + e.radius)
        world.damageEnemy(e, { damage: this.dmg, mods: this.mods, knockback: 0, status: this.status }, 0, 0, { quiet: true });
      for (let i = 0; i < 2; i++) world.effects.part(this.x + randInt(-this.r + 4, this.r - 4), this.y + randInt(-this.r / 2 + 2, this.r / 2 - 2), 0, -25, { color: this.color, life: 0.4, size: 2, size2: 0, drag: 1, add: true });
    }
  }
  render(ctx) {
    const k = Math.min(1, (this.life - this.t) / 0.5, this.t / 0.15);
    ctx.globalAlpha = 0.3 * k; ctx.fillStyle = this.color;
    ctx.beginPath(); ctx.ellipse(this.x, this.y, this.r, this.r * 0.6, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.6 * k; ctx.strokeStyle = this.color; ctx.stroke(); ctx.globalAlpha = 1;
  }
}

// 전투 드론: 플레이어 주위를 따라다니며 가장 가까운 적을 사격
// 소환 무기의 소환수: hound(쫓아가 물기) · wisp(곁을 돌며 유도 마탄) · golem(느리게 다가가 범위 내려치기)
class Familiar {
  constructor(owner, def, idx, wmods) { const F = def.familiar; this.owner = owner; this.def = def; this.F = F; this.kind = F.kind; this.idx = idx; this.wmods = wmods; this.x = owner.x + (idx - 1) * 10; this.y = owner.y + 6;
    this.half = F.kind === 'golem' ? 8 : 5; this.life = F.life; this.cd = 0.4; this.t = 0; this.face = 1; this.alive = true; this.atkT = 0; this.ang = 0; }
  target(world, range, los) { let best = null, bd = range;
    for (const e of world.enemies) { if (!e.targetable || (e.def.dummy && world.mode !== 'lobby')) continue; const d = Math.hypot(e.x - this.x, e.y - this.y); if (d < bd && (!los || hasLineOfSight(this, e, world.map))) { bd = d; best = e; } }
    return best; }
  update(dt, world) {
    this.t += dt; this.life -= dt; this.cd -= dt; this.atkT = Math.max(0, this.atkT - dt);
    if (this.life <= 0 || this.owner.state === 'DEAD') { this.alive = false; world.effects.burst(this.x, this.y, this.def.bulletColor, 8); return; }
    const P = this.owner, F = this.F, mods = this.wmods ? this.wmods() : P.mods;
    if (Math.hypot(this.x - P.x, this.y - P.y) > 220 || overlapsSolid(this.x, this.y, this.half, world.map)) { this.x = P.x; this.y = P.y; } // 너무 멀어지거나 벽에 끼면 주인 곁으로
    if (this.kind === 'wisp') { // 주인 곁을 돌며 쏨 (떠 있으니 벽 판정 없이 부드럽게)
      const a = this.t * 1.8 + this.idx * Math.PI, tx = P.x + Math.cos(a) * 20, ty = P.y - 14 + Math.sin(a) * 9, k = 1 - Math.exp(-7 * dt);
      this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;
      const best = this.target(world, this.def.range, true); if (!best) return;
      this.ang = Math.atan2(best.y - this.y, best.x - this.x); this.face = Math.cos(this.ang) < 0 ? -1 : 1;
      if (this.cd <= 0) { this.cd = F.rate; this.atkT = 0.15;
        world.projectiles.push(new Projectile({ x: this.x, y: this.y, dx: Math.cos(this.ang), dy: Math.sin(this.ang), speed: this.def.projectileSpeed, range: this.def.range, damage: this.def.damage, pierce: this.def.pierce || 0, knockback: this.def.knockback, mods, color: this.def.bulletColor, size: 2, homing: F.homing, status: this.def.status || null }));
        world.effects.muzzle(this.x, this.y, this.ang, this.def.bulletColor); }
      return; }
    // hound · golem: 걸어서 쫓아감, 적이 없으면 주인 뒤를 따라감
    const best = this.target(world, this.def.range, false);
    const tx = best ? best.x : P.x - (P.faceVis || 1) * (14 + this.idx * 8), ty = best ? best.y : P.y + 6 + (this.idx % 2) * 6;
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1, stop = best ? best.radius + F.reach : 8;
    if (d > stop) { const v = F.speed * dt; moveAndCollide(this, dx / d * Math.min(v, d - stop + 0.5), dy / d * Math.min(v, d - stop + 0.5), world.map); }
    if (Math.abs(dx) > 1) this.face = dx > 0 ? 1 : -1;
    if (best && d <= stop + 4 && this.cd <= 0) { this.cd = F.rate; this.atkT = this.kind === 'golem' ? 0.35 : 0.2;
      const src = { damage: this.def.damage, mods, knockback: this.def.knockback, status: this.def.status || null };
      if (this.kind === 'golem') { world.explodeAt(best.x, best.y, F.radius, { color: '#a89a80', hurtEnemies: true, src }); world.effects.ring(best.x, best.y, F.radius, this.def.bulletColor); world.addShake(0.1, 3); }
      else { world.damageEnemy(best, src, dx / d, dy / d); world.effects.slash(this.x + this.face * 4, this.y, Math.atan2(dy, dx), 10, 1.2, this.def.bulletColor); } }
  }
  render(ctx) {
    if (this.life < 2 && Math.floor(this.life * 10) % 2 === 0) return; // 사라지기 직전 깜박임
    const x = Math.round(this.x), y = Math.round(this.y), f = this.face, t = this.t, R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(f > 0 ? x + dx : x - dx - w, y + dy, w, h); };
    if (this.kind === 'wisp') {
      const fl = Math.sin(t * 9) * 0.5 + 0.5, yy = Math.round(Math.sin(t * 5) * 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 3, Math.round(this.owner.y) + 4, 6, 2);
      ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * fl; ctx.fillStyle = this.def.bulletColor; ctx.beginPath(); ctx.arc(x, y + yy, 7 + fl * 2, 0, TAU); ctx.fill(); ctx.restore();
      ctx.fillStyle = OUTLINE; ctx.fillRect(x - 3, y + yy - 3, 6, 6); ctx.fillStyle = '#8a6ad8'; ctx.fillRect(x - 2, y + yy - 2, 4, 4); ctx.fillStyle = '#efe4ff'; ctx.fillRect(x - 1, y + yy - 2, 2, 2);
      ctx.fillStyle = this.def.bulletColor; ctx.fillRect(x - 1, y + yy + 3, 2, 1 + Math.round(fl * 2)); ctx.fillRect(x - 1 + (Math.floor(t * 8) % 2 ? 1 : -1), y + yy - 5, 1, 2); // 꼬리 불꽃·불티
      return; }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    if (this.kind === 'hound') { const st = this.atkT > 0 ? 1 : Math.floor(t * 10) % 2, lunge = this.atkT > 0 ? 2 : 0; ctx.fillRect(x - 5, y + 5, 10, 2);
      const X = (dx) => dx + lunge;
      R(X(-6), -4, 11, 6, OUTLINE); R(X(-5), -3, 9, 4, '#2c2438'); R(X(3), -6, 5, 5, OUTLINE); R(X(4), -5, 3, 3, '#2c2438'); R(X(4), -7, 1, 2, OUTLINE); R(X(6), -7, 1, 2, OUTLINE); // 몸·머리·귀
      R(X(6), -4, 1, 1, '#ff9a3a'); R(X(-8), -5 - (Math.floor(t * 12) % 2), 3, 2, '#ff9a3a'); R(X(-7), -4, 2, 1, '#ffd08a'); // 눈·불꽃 꼬리
      R(X(-5), 2, 2, st ? 2 : 3, OUTLINE); R(X(2), 2, 2, st ? 3 : 2, OUTLINE); return; }
    // golem
    const sl = this.atkT > 0 ? Math.round(this.atkT / 0.35 * 4) : 0, bob = Math.floor(t * 4) % 2; ctx.fillRect(x - 9, y + 7, 18, 3);
    R(-8, -14 + bob, 16, 18, OUTLINE); R(-7, -13 + bob, 14, 16, '#8a8478'); R(-7, -13 + bob, 14, 3, '#a8a294'); R(-4, -18 + bob, 8, 6, OUTLINE); R(-3, -17 + bob, 6, 4, '#9a9488'); // 몸통·머리
    R(1, -16 + bob, 2, 1, '#7ae8d8'); R(-2, -8 + bob, 4, 1, '#7ae8d8'); R(0, -9 + bob, 1, 3, '#7ae8d8'); R(-5, -4 + bob, 2, 1, '#5ac8b8'); // 빛나는 룬
    R(-12, -12 + bob - sl, 5, 10, OUTLINE); R(-11, -11 + bob - sl, 3, 8, '#7a7468'); R(7, -12 + bob - sl, 5, 10, OUTLINE); R(8, -11 + bob - sl, 3, 8, '#7a7468'); // 팔 (내려치기 전 들어 올림)
    R(-6, 4, 4, 3, OUTLINE); R(2, 4, 4, 3, OUTLINE);
  }
}
class Drone {
  constructor(owner, def, idx) { this.owner = owner; this.def = def; this.idx = idx; this.x = owner.x; this.y = owner.y - 16; this.half = 5; this.life = def.summon.life; this.cd = 0.3; this.ang = 0; this.t = 0; this.alive = true; }
  update(dt, world) {
    this.t += dt; this.life -= dt; this.cd -= dt;
    if (this.life <= 0 || this.owner.state === 'DEAD') { this.alive = false; world.effects.burst(this.x, this.y, '#aabbcc', 6); return; }
    const map = world.map, a = this.t * 1.6 + this.idx * Math.PI, margin = this.half + 2;
    const minX = TILE + margin, maxX = map.width * TILE - TILE - margin;
    const minY = TILE + margin, maxY = map.height * TILE - TILE - margin;
    // 플레이어 주위를 도는 네 위치 중 벽·맵 밖에 걸리지 않는 위치를 선택
    let target = null;
    for (const ang of [a, a + Math.PI / 2, a - Math.PI / 2, a + Math.PI]) {
      const tx = Math.max(minX, Math.min(maxX, this.owner.x + Math.cos(ang) * 22));
      const ty = Math.max(minY, Math.min(maxY, this.owner.y - 14 + Math.sin(ang) * 10));
      if (!overlapsSolid(tx, ty, this.half, map)) { target = { x: tx, y: ty }; break; }
    }
    if (!target) target = { x: this.owner.x, y: this.owner.y };
    // 이전 프레임의 위치가 벽 안이나 플레이어에게서 너무 멀리 이탈했다면 안전한 위치로 복귀
    if (overlapsSolid(this.x, this.y, this.half, map) || Math.hypot(this.x - this.owner.x, this.y - this.owner.y) > 50) {
      this.x = this.owner.x; this.y = this.owner.y;
    }
    const k = 1 - Math.exp(-8 * dt);
    moveAndCollide(this, (target.x - this.x) * k, (target.y - this.y) * k, map);
    // 맵 경계·벽을 넘어가지 못하게 최종 위치도 검증
    if (overlapsSolid(this.x, this.y, this.half, map)) { this.x = this.owner.x; this.y = this.owner.y; }
    let best = null, bd = this.def.range;
    for (const e of world.enemies) { if (!e.targetable) continue; const d = Math.hypot(e.x - this.x, e.y - this.y); if (d < bd && hasLineOfSight(this, e, world.map)) { bd = d; best = e; } }
    if (!best) return;
    this.ang = Math.atan2(best.y - this.y, best.x - this.x);
    if (this.cd <= 0) {
      this.cd = this.def.summon.rate;
      world.projectiles.push(new Projectile({ x: this.x, y: this.y, dx: Math.cos(this.ang), dy: Math.sin(this.ang), speed: this.def.projectileSpeed, range: this.def.range,
        damage: this.def.damage, pierce: 0, knockback: 1, mods: this.wmods ? this.wmods() : this.owner.mods, color: this.def.bulletColor, size: 1 }));
      world.effects.muzzle(this.x + Math.cos(this.ang) * 5, this.y + Math.sin(this.ang) * 5, this.ang, this.def.bulletColor);
    }
  }
  render(ctx) {
    if (this.life < 2 && Math.floor(this.life * 10) % 2 === 0) return;
    const x = Math.round(this.x), y = Math.round(this.y + Math.sin(this.t * 6));
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 4, Math.round(this.owner.y) + 4, 8, 2);
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 5, y - 3, 10, 6); ctx.fillStyle = '#8a9aaa'; ctx.fillRect(x - 4, y - 2, 8, 4);
    ctx.fillStyle = '#c8d0d8'; ctx.fillRect(x - 4, y - 2, 8, 1);
    ctx.fillStyle = Math.floor(this.t * 20) % 2 ? '#dfe8f0' : '#6a7a8a'; ctx.fillRect(x - 7, y - 4, 4, 1); ctx.fillRect(x + 3, y - 4, 4, 1);
    ctx.fillStyle = this.def.bulletColor; ctx.fillRect(x + Math.round(Math.cos(this.ang) * 2) - 1, y - 1, 2, 2);
  }
}

// 낙하 공격 (유성·화살비): 바닥에 경고 표시 → 시간이 되면 떨어져 범위 피해
class Strike {
  constructor(x, y, delay, r, src, color, arrow) { this.x = x; this.y = y; this.delay = delay; this.r = r; this.src = src; this.color = color; this.arrow = arrow; this.t = 0; this.alive = true; }
  update(dt, world) {
    this.t += dt;
    if (this.t < this.delay) return;
    this.alive = false;
    if (this.arrow) { // 작은 화살: 조용히 범위 안 적만 타격
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < this.r + e.radius) world.damageEnemy(e, this.src, 0, 1, { quiet: true });
      world.effects.impact(this.x, this.y, this.color, -Math.PI / 2); world.effects.dust(this.x, this.y);
    } else world.explodeAt(this.x, this.y, this.r, { color: this.color, hurtEnemies: true, src: this.src });
  }
  render(ctx) {
    const k = Math.min(1, this.t / this.delay);
    ctx.globalAlpha = 0.25 + 0.35 * k; ctx.strokeStyle = this.color;
    ctx.beginPath(); ctx.ellipse(this.x, this.y, this.r, this.r * 0.6, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.18 * k; ctx.fillStyle = this.color;
    ctx.beginPath(); ctx.ellipse(this.x, this.y, this.r * k, this.r * 0.6 * k, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    if (k > 0.55) { // 떨어지는 유성/화살
      const h = (1 - k) / 0.45 * 90, x = this.x + h * 0.35, y = this.y - h;
      if (this.arrow) { ctx.strokeStyle = this.color; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 8); ctx.stroke(); }
      else {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = this.color; ctx.lineWidth = 4; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y - 30); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(x, y, 3 + this.r / 14, 0, TAU); ctx.fill(); ctx.restore(); ctx.lineWidth = 1;
      }
    }
  }
}

// 사제 스킬 '성역': 안에 있으면 회복, 들어오는 적 탄 소멸
class Sanctuary {
  constructor(x, y, owner, o = {}) { this.x = x; this.y = y; this.owner = owner; this.r = o.r || 54; this.life = o.life || 6; this.rate = o.heal || 4; this.boost = !!o.boost; this.dmg = o.dmg || 0; this.tick = 0; this.t = 0; this.heal = 0; this.alive = true; }
  update(dt, world) {
    this.t += dt;
    if (this.t >= this.life) { this.alive = false; return; }
    const p = this.owner;
    if (p.state !== 'DEAD' && Math.hypot(p.x - this.x, p.y - this.y) < this.r) {
      this.heal += this.rate * dt; if (this.boost) p.sancBoost = 0.2; // 대성역: 안에 있으면 공격력 +35%
      if (this.heal >= 1) { const n = Math.floor(this.heal); this.heal -= n; p.hp = Math.min(p.maxHp, p.hp + n); if (Math.random() < 0.5) world.effects.heal(p.x, p.y); }
    }
    for (const b of world.enemyBullets) if (b.alive && !b.blade && Math.hypot(b.x - this.x, b.y - this.y) < this.r) { b.alive = false; world.effects.spark(b.x, b.y, '#ffe9a0'); }
    if (this.dmg && (this.tick -= dt) <= 0) { // 원 안의 적에게 신성 피해 (0.5초마다)
      this.tick = 0.5;
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < this.r + e.radius) world.damageEnemy(e, { damage: world.skillDmg(this.dmg * 0.5), mods: p.mods, knockback: 0 }, 0, 0);
    }
  }
  render(ctx) {
    const k = Math.min(1, (this.life - this.t) / 0.5, this.t / 0.2), pulse = 0.5 + 0.5 * Math.sin(this.t * 4);
    ctx.globalAlpha = (0.12 + 0.05 * pulse) * k; ctx.fillStyle = '#ffe9a0';
    ctx.beginPath(); ctx.ellipse(this.x, this.y, this.r, this.r * 0.7, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.7 * k; ctx.strokeStyle = '#ffe9a0';
    ctx.beginPath(); ctx.ellipse(this.x, this.y, this.r, this.r * 0.7, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.4 * k; ctx.beginPath(); ctx.ellipse(this.x, this.y, this.r * 0.6, this.r * 0.42, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// 드루이드 스킬 '영혼 늑대': 가까운 적에게 달려가 물어뜯음
class SpiritWolf {
  constructor(x, y, owner, o = {}) { this.x = x; this.y = y; this.owner = owner; this.big = !!o.big; this.slow = !!o.slow; this.half = this.big ? 9 : 5; this.life = o.life || 10; this.dmg = o.dmg || 14; this.cd = 0; this.face = 1; this.t = 0; this.alive = true; }
  update(dt, world) {
    this.t += dt; this.life -= dt; this.cd -= dt;
    if (this.life <= 0 || this.owner.state === 'DEAD') { this.alive = false; world.effects.burst(this.x, this.y, '#9ad8ff', 8); return; }
    let best = null, bd = 220;
    for (const e of world.enemies) { if (!e.targetable || e.def.dummy && world.mode !== 'lobby') continue; const d = Math.hypot(e.x - this.x, e.y - this.y); if (d < bd) { bd = d; best = e; } }
    const tx = best ? best.x : this.owner.x + this.face * -14, ty = best ? best.y : this.owner.y + 6;
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1;
    if (d > (best ? best.radius + 6 : 10)) { const v = 150 * dt; moveAndCollide(this, dx / d * v, dy / d * v, world.map); if (Math.abs(dx) > 1) this.face = dx > 0 ? 1 : -1; }
    if (best && d < best.radius + 10 && this.cd <= 0) {
      this.cd = this.big ? 0.8 : 0.75;
      const src = { damage: world.skillDmg(this.dmg), mods: this.owner.mods, knockback: this.big ? 10 : 3, status: this.slow ? { type: 'freeze', chance: 0.25, duration: 1, slow: 0.6 } : null };
      if (this.big) world.explodeAt(best.x, best.y, 30, { color: '#c8a070', hurtEnemies: true, src }); // 곰: 내려치기 범위 피해
      else world.damageEnemy(best, src, dx / d, dy / d);
      world.effects.slash(this.x, this.y, Math.atan2(dy, dx), this.big ? 20 : 10, 1.2, this.big ? '#c8a070' : '#9ad8ff'); if (this.big) world.addShake(0.08, 2);
    }
  }
  render(ctx) {
    if (this.life < 2 && Math.floor(this.life * 10) % 2 === 0) return;
    const spr = getSprite('spiritwolf');
    ctx.globalAlpha = 0.85; drawSprite(ctx, this.big ? getSprite('spiritbear') : spr, Math.round(this.x), Math.round(this.y) + (this.big ? 10 : 7), { flip: this.face < 0, scale: this.big ? 1.5 : 1 }); ctx.globalAlpha = 1;
  }
}

// 솔로몬의 3번째 반지 — 정령(진): 떠다니며 적을 쫓아가 보랏빛 마탄을 쏘고, 이따금 주위에 마력 폭발 (벽 무시하고 떠다님)
class Djinn {
  constructor(x, y, owner, T, idx) { this.x = x; this.y = y; this.owner = owner; this.T = T; this.idx = idx; this.life = T.life; this.cd = 0.3 + idx * 0.2; this.nova = T.novaEvery * (0.5 + idx * 0.25); this.t = Math.random() * 3; this.face = 1; this.half = 5; this.alive = true; }
  update(dt, world) { const T = this.T, p = this.owner; this.t += dt; this.life -= dt; this.cd -= dt; this.nova -= dt;
    if (this.life <= 0 || p.state === 'DEAD') { this.alive = false; world.effects.burst(this.x, this.y, '#c8a0ff', 10); return; }
    let best = null, bd = 230; for (const e of world.enemies) { if (!e.targetable || (e.def.dummy && world.mode !== 'lobby')) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } } // 주인 가까운 적
    const orbit = this.t * 1.6 + this.idx / 3 * TAU, tx = best ? best.x + Math.cos(orbit) * 46 : p.x + Math.cos(orbit) * 22, ty = best ? best.y + Math.sin(orbit) * 30 - 10 : p.y + Math.sin(orbit) * 14 - 12;
    this.x += (tx - this.x) * Math.min(1, dt * 3); this.y += (ty - this.y) * Math.min(1, dt * 3); if (best) this.face = best.x >= this.x ? 1 : -1;
    if (best && this.cd <= 0) { this.cd = T.every; const dx = best.x - this.x, dy = best.y - this.y, d = Math.hypot(dx, dy) || 1;
      world.projectiles.push(new Projectile({ x: this.x, y: this.y, dx: dx / d, dy: dy / d, speed: 260, range: 260, damage: T.boltDmg * world.scale.hp, pierce: 0, knockback: 2, mods: p.mods, color: '#c8a0ff', size: 3, treasure: true, owner: p })); }
    if (best && this.nova <= 0) { this.nova = T.novaEvery; world.explodeAt(this.x, this.y + 8, T.novaR, { color: '#c8a0ff', hurtEnemies: true, src: { damage: T.novaDmg * world.scale.hp, mods: p.mods, knockback: 6, treasure: true } }); world.effects.ring(this.x, this.y + 8, T.novaR, '#ffd84a'); }
    if (Math.random() < 0.5) world.effects.part(this.x + randInt(-3, 3), this.y + 6, randInt(-6, 6), 18, { color: Math.random() < 0.6 ? '#a070e0' : '#ffd84a', life: 0.4, size: 1.5, size2: 0, drag: 1, add: true }); } // 흘러내리는 연기 꼬리
  render(ctx) { // [사용자 요청] 새 모습: 팔짱 낀 근육질 상반신 + 소용돌이치는 연기 꼬리 + 금팔찌·금빛 눈·이마의 보석 없는 인장 (위엄 있는 마신)
    if (this.life < 2 && Math.floor(this.life * 10) % 2 === 0) return; const x = Math.round(this.x), y = Math.round(this.y + Math.sin(this.t * 4) * 2), f = this.face, t = this.t;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 + 0.1 * Math.sin(t * 5); const gl = ctx.createRadialGradient(x, y - 2, 0, x, y - 2, 16); gl.addColorStop(0, '#c8a0ff'); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y - 2, 16, 0, TAU); ctx.fill(); ctx.restore();
    const R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + dx * f - (f < 0 ? w - 1 : 0), y + dy, w, h); };
    for (let i = 0; i < 6; i++) { const k = i / 5, sx = Math.sin(t * 3 + i * 0.9) * 3 * k, w = Math.max(1, Math.round(6 - k * 5)); ctx.fillStyle = i % 2 ? '#4a2a8a' : '#6a3ab0'; ctx.fillRect(Math.round(x - w / 2 + sx - f * k * 4), y + 4 + i * 2, w, 2); } // 소용돌이 연기 꼬리
    R(-4, -3, 9, 7, '#7a4ac8'); R(-3, -3, 7, 3, '#9a6ae0'); R(-1, 0, 3, 1, '#5a2a9a');                                             // 넓은 가슴·복근
    R(-6, -3, 3, 3, '#8a5ad8'); R(4, -3, 3, 3, '#8a5ad8');                                                                        // 어깨
    R(-5, 0, 11, 2, '#9a6ae0'); R(-5, 1, 11, 1, '#6a3ab0'); R(-6, 0, 1, 2, '#ffd84a'); R(6, 0, 1, 2, '#ffd84a');                // 팔짱 낀 팔·금팔찌
    R(-2, -9, 5, 6, '#9a6ae0'); R(-2, -9, 5, 1, '#b88af0'); R(0, -7, 1, 1, '#ffd84a'); R(2, -7, 1, 1, '#ffd84a');                // 머리·금빛 눈
    R(-1, -5, 4, 1, '#5a2a9a'); R(0, -4, 2, 2, '#4a2a8a');                                                                        // 입·턱수염
    R(-3, -11, 7, 2, '#ffd84a'); R(-2, -12, 5, 1, '#ffe9a0'); R(0, -13, 1, 1, '#ffffff'); R(-3, -10, 1, 1, '#c8901a');            // 금빛 관 (가운데는 인장 무늬, 보석 없음)
    if (Math.sin(t * 7 + this.idx) > 0.92) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + randInt(-6, 6), y - 12 + randInt(0, 6), 1, 1); } // 반짝임
  }
}
// 우루크의 금쇄: 바닥에 회전하는 금빛 문양, 공중에 열린 금빛 문들에서 창이 날아가 꽂히고 사슬이 뻗어 적을 묶음
//  범위 안의 적은 사용한 순간뿐 아니라 범위가 남아 있는 동안 계속 묶음 (막 나타나는 적·페이즈 전환 중인 보스·나중에 들어온 적 포함)
// [사용자 결정] 길가메시 전용 패턴 연출: 공중에 열리는 보물고의 문 (금빛 파문 + 겨눈 쪽으로 튀어나오는 칼날)
class BossGate {
  constructor(x, y, ang, life, big, color) { this.x = x; this.y = y; this.ang = ang; this.life = life; this.t = 0; this.alive = true; this.big = big ? 1.5 : 1; this.color = color || null; } /* color: 다른 보스가 빌려 쓸 때 문의 빛깔 */
  update(dt) { this.t += dt; if (this.t >= this.life) this.alive = false; }
  render() {}
  renderTop(ctx) {
    const k = Math.min(1, this.t / 0.18, (this.life - this.t) / 0.2), s = this.big * k * (1 + 0.08 * Math.sin(this.t * 14)), x = this.x, y = this.y, c = Math.cos(this.ang), n = Math.sin(this.ang);
    if (k <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.9 * k; ctx.strokeStyle = this.color || '#ffe9a0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, 9 * s, 9 * s, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = this.color || '#ffd84a'; ctx.beginPath(); ctx.ellipse(x, y, 13 * s, 13 * s, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = `rgba(255,236,160,${0.55 * k})`; ctx.beginPath(); ctx.ellipse(x, y, 6 * s, 6 * s, 0, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; const L = (4 + 10 * Math.min(1, this.t / Math.max(0.2, this.life * 0.7))) * this.big; // 칼날이 점점 튀어나옴
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - c * 3, y - n * 3); ctx.lineTo(x + c * L, y + n * L); ctx.stroke();
    ctx.strokeStyle = '#e8f0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + c * L, y + n * L); ctx.stroke();
    ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - n * 4, y + c * 4); ctx.lineTo(x + n * 4, y - c * 4); ctx.stroke(); ctx.lineWidth = 1;
    ctx.restore();
  }
}
// 길가메시 '왕의 사슬': 사방의 문에서 사슬이 표시선을 따라 뻗어 와 한 점을 조임 → 맞으면 피해 + 잠시 몸이 무거워짐(kingChainT)
class KingChainCast {
  constructor(gates, tx, ty, delay, r, damage, bind, color) { this.color = color || null; this.gates = gates; this.tx = tx; this.ty = ty; this.delay = delay; this.r = r; this.damage = damage; this.bind = bind; this.t = 0; this.alive = true; this.hit = false; this.caught = []; }
  update(dt, world) {
    this.t += dt;
    if (!this.hit && this.t >= this.delay) { this.hit = true;
      world.eachTarget((q) => { if (q.state !== 'DEAD' && Math.hypot(q.x - this.tx, q.y - this.ty) < this.r + q.half) { world.damagePlayer(this.damage); q.kingChainT = Math.max(q.kingChainT || 0, this.bind); this.caught.push(q); } });
      world.effects.ring(this.tx, this.ty, this.r, '#ffd84a'); world.effects.goldBurst(this.tx, this.ty, 12); world.addShake(0.2, 4); SFX.play('gate', 0.3); }
    if (this.t >= this.delay + (this.caught.length ? this.bind : 0.35)) this.alive = false;
  }
  render(ctx) { // 조여 들 자리 표시
    if (this.hit) return; const k = this.t / this.delay; ctx.save(); ctx.globalAlpha = 0.25 + 0.35 * k; ctx.strokeStyle = '#ffd84a'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.ellipse(this.tx, this.ty, this.r, this.r * 0.6, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 0.15 + 0.2 * k; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(this.tx, this.ty, this.r * k, this.r * 0.6 * k, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  renderTop(ctx) {
    const k = Math.min(1, this.t / this.delay); ctx.save();
    for (const g of this.gates) { const ex = this.hit && this.caught.length ? this.caught[0].x : this.tx, ey = this.hit && this.caught.length ? this.caught[0].y - 4 : this.ty, dx = ex - g.x, dy = ey - g.y, n = Math.max(4, Math.floor(Math.hypot(dx, dy) / 4));
      if (!this.hit) { ctx.globalAlpha = 0.35; ctx.strokeStyle = '#ffd84a'; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]); }
      ctx.globalAlpha = 1; const reach = this.hit ? 1 : k * k;
      for (let i = 0; i < n * reach; i++) { const t = i / n, px = Math.round(g.x + dx * t), py = Math.round(g.y + dy * t);
        ctx.fillStyle = '#3a2a10'; if (i % 2) ctx.fillRect(px - 2, py - 1, 5, 3); else ctx.fillRect(px - 1, py - 2, 3, 5);
        ctx.fillStyle = this.color ? (i % 2 ? '#4a8a80' : this.color) : (i % 2 ? '#e8b040' : '#ffd84a'); if (i % 2) ctx.fillRect(px - 1, py, 3, 1); else ctx.fillRect(px, py - 1, 1, 3); } }
    ctx.restore();
  }
}
// 하늘의 황소의 뿔 (길가메시의 하사품): 플레이어가 조준 방향으로 무적 돌진 → 들이받은 적 피해·경직 → 지나간 자리가 차례로 폭발
class BullHornCharge {
  constructor(owner, ang, T) { this.owner = owner; this.ang = ang; this.T = T; this.t = 0; this.alive = true; this.dist = 0; this.hit = new Set(); this.drops = []; this.lastDrop = 0; this.done = false; this.x = owner.x; this.y = owner.y; }
  update(dt, world) {
    const T = this.T, p = this.owner; this.t += dt;
    if (!this.done) { const step = T.speed * dt, x0 = p.x, y0 = p.y; moveAndCollide(p, Math.cos(this.ang) * step, Math.sin(this.ang) * step, world.map);
      const moved = Math.hypot(p.x - x0, p.y - y0); this.dist += moved; this.x = p.x; this.y = p.y;
      if (world.treasureClear) world.treasureClear(p.x, p.y, 16);
      for (const e of world.enemies) if (e.targetable && !this.hit.has(e) && Math.hypot(e.x - p.x, e.y - p.y) < e.radius + 14) { this.hit.add(e);
        world.damageEnemy(e, { damage: T.damage * world.scale.hp, mods: p.mods, knockback: 12, treasure: true }, Math.cos(this.ang), Math.sin(this.ang));
        if (!e.def.ccImmune) e.stunT = Math.max(e.stunT || 0, T.stun); world.effects.ring(e.x, e.y, e.radius + 8, T.color); world.addShake(0.15, 4); world.hitStop(0.04); }
      if (this.dist - this.lastDrop >= T.trail) { this.lastDrop = this.dist; this.drops.push({ x: p.x, y: p.y, at: this.t + T.trailDelay }); }
      world.effects.part(p.x - Math.cos(this.ang) * 8, p.y + 6, randInt(-30, 30), -30, { color: Math.random() < 0.5 ? T.color : '#ffd84a', life: 0.4, size: 2.5, size2: 0, drag: 2 });
      if (moved < T.speed * dt * 0.3 || this.dist >= T.dist || !(p.hornT > 0)) { this.done = true; p.hornT = 0; world.effects.ring(p.x, p.y, 34, T.color); world.addShake(0.25, 5); } }
    for (const d of this.drops) if (!d.boom && this.t >= d.at) { d.boom = true; world.explodeAt(d.x, d.y, T.radius, { color: T.color, hurtEnemies: true, src: { damage: T.trailDmg * world.scale.hp, mods: p.mods, knockback: 4, treasure: true } }); if (world.treasureClear) world.treasureClear(d.x, d.y, T.radius); }
    if (this.done && this.drops.every((d) => d.boom)) this.alive = false;
  }
  render(ctx) { /* 갈라진 땅 */
    ctx.save(); ctx.strokeStyle = '#5a2a14'; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;
    for (const d of this.drops) if (!d.boom) { ctx.beginPath(); ctx.moveTo(d.x - 6, d.y + 2); ctx.lineTo(d.x - 1, d.y - 1); ctx.lineTo(d.x + 3, d.y + 3); ctx.lineTo(d.x + 7, d.y); ctx.stroke(); }
    ctx.restore(); }
  renderTop(ctx) { /* 돌진하는 몸 앞의 붉은 뿔 그림자 */
    if (this.done) return; const p = this.owner, c = Math.cos(this.ang), n = Math.sin(this.ang), x = p.x + c * 10, y = p.y - 4 + n * 10;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.fillStyle = this.T.color; ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, 14, 10, this.ang, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#fff4c0'; ctx.lineWidth = 2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x - n * s * 4, y + c * s * 4); ctx.quadraticCurveTo(x + c * 6 - n * s * 9, y + n * 6 + c * s * 9, x + c * 12 - n * s * 5, y + n * 12 + c * s * 5); ctx.stroke(); } ctx.lineWidth = 1; }
}
// 보구 사슬의 실제 속박 시간은 treasureBind에서 보스·행동 방해 면역 여부에 따라 계산
// 보구 사슬: 행동 방해 면역은 절반, 보스는 기본 속박의 40%만 적용 (일반 적에게는 원래 지속시간)
function treasureBind(e, dur) { if (e.def.ccImmune) { dur *= 0.5; e.trChain = true; } if (e.def.boss) dur *= 0.4; e.chainT = Math.max(e.chainT || 0, dur); e.chainMax = e.chainT; return dur; }
// 신을 묶는 사슬 (엔키두): 대상 둘레의 땅에서 사슬이 솟아 꿰어 묶음 → 주변 적에게도 뻗음
class HeavenChains {
  constructor(owner, tgt, T, world) {
    this.owner = owner; this.tgt = tgt; this.T = T; this.t = 0; this.alive = true; this.life = T.bind + 0.3; this.hit = false; this.subs = [];
    this.x = tgt.x; this.y = tgt.y;
    this.posts = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + 0.2; return { a, ph: Math.random() * TAU }; });
  }
  update(dt, world) {
    this.t += dt; const e = this.tgt;
    if (e && e.alive) { this.x = e.x; this.y = e.y; }
    if (!this.hit && this.t >= 0.22) { this.hit = true; const T = this.T; if (world.treasureClear) world.treasureClear(this.x, this.y, T.spread); /* 보구: 사슬이 솟은 자리의 적 탄을 지움 */
      if (e && e.alive && /^boss_gilgamesh/.test(e.def.id) && T.gil) { /* [사용자 결정] 벗의 사슬: 길가메시에게는 특히 강함 — 면역 무시 전체 시간 + 하던 기술 끊김 + 약화 */
        e.chainT = Math.max(e.chainT || 0, T.bind); e.chainMax = e.chainT; e.trChain = true; e.kingWeakT = T.gil.dur; e.kingWeakMul = T.gil.dmg; e.kingWeakColor = null; e.kingWeakSlow = T.gil.slow; e.finalCd = Math.max(e.finalCd || 0, T.gil.dur);
        if (e.ult && typeof endUltimate === 'function') endUltimate(e, world); e.laser = null; e.pat = null; if (e.state === 'ATTACK' || e.state === 'TELEGRAPH') e.setState('IDLE');
        for (const z of world.zones) if (z instanceof BossGate || z instanceof KingChainCast) z.alive = false; /* 열려 있던 보물고의 문도 닫힘 */
        world.effects.rays(e.x, e.y, '#9ae8d8', 20, 110, 1); world.screenFlash = 0.25; world.flashColor = '154,232,216'; world.addShake(0.4, 6);
        if (!(world.save.scenesSeen || []).includes('gil_heaven_chain') && world.playCutscene) world.playCutscene(GIL_HEAVEN_CHAIN_LINES, { id: 'gil_heaven_chain', focus: { x: e.x, y: e.y - 10 } }); /* 처음 묶었을 때 장면 */
        else world.effects.text(e.x, e.y - 44, GIL_HEAVEN_CHAIN_BARKS[randInt(0, GIL_HEAVEN_CHAIN_BARKS.length - 1)], '#ffd84a', true);
        world.showBanner('벗의 사슬 — 영웅왕 약화', `${T.bind}초 묶임 · ${T.gil.dur}초 동안 받는 피해 ${T.gil.dmg}배 · 행동 ${Math.round((1 - T.gil.slow) * 100)}% 느려짐 · 궁극기 봉인`, '#9ae8d8'); }
      if (e && e.alive && /^boss_arthur/.test(e.def.id)) { /* [사용자 결정] 아서 왕은 신을 묶는 사슬을 뿌리침 */
        world.effects.text(e.x, e.y - 44, '「이딴 것으로 짐을 막으려 하는가.」', '#ffe9a0', true); /* [사용자 대사] */
        world.effects.rays(e.x, e.y, '#ffe9a0', 18, 100, 0.8); world.effects.ring(e.x, e.y, e.radius + 22, '#ffe9a0'); world.addShake(0.3, 5); SFX.play('heavy', 0.1);
        world.showBanner('사슬이 끊어졌다', '아서 왕은 모든 행동 방해에 면역 — 사슬은 피해만 남긴다', '#ffe9a0'); }
      if (e && e.alive) {
        const isGilgamesh = /^boss_gilgamesh/.test(e.def.id) && T.gil, isArthur = /^boss_arthur/.test(e.def.id);
        const d = isGilgamesh ? T.bind : isArthur ? 0 : treasureBind(e, T.bind);
        const src = { damage: T.damage * world.scale.hp, mods: this.owner.mods, knockback: 0, treasure: true };
        if (d > 0 && !isGilgamesh && !isArthur) src.mark = { mult: T.weak, dur: d }; // 길가메시 약화는 kingWeak만 적용해 1.6배가 중복되지 않게 함
        world.damageEnemy(e, src, 0, 0);
        world.effects.ring(e.x, e.y, e.radius + 14, T.color); world.effects.ring(e.x, e.y, e.radius + 6, '#e8fff8'); world.addShake(0.25, 4); world.hitStop(0.06); world.screenFlash = 0.1; world.flashColor = '154,232,216';
      }
      for (const o of world.enemies) { if (o === e || !o.targetable || Math.hypot(o.x - this.x, o.y - this.y) > T.spread + o.radius) continue;
        const d = treasureBind(o, T.subBind); this.subs.push(o);
        world.damageEnemy(o, { damage: T.subDamage * world.scale.hp, mods: this.owner.mods, knockback: 0, treasure: true, mark: { mult: T.weak, dur: d } }, 0, 0); }
    }
    if (Math.random() < 0.5) world.effects.part(this.x + randInt(-14, 14), this.y + randInt(-4, 6), 0, -25 - Math.random() * 20, { color: Math.random() < 0.5 ? this.T.color : '#e8fff8', life: 0.5, size: 1.5, size2: 0, drag: 1, add: true });
    if (this.t >= this.life || (this.hit && this.t > 0.6 && !(e && e.alive && e.chainT > 0))) this.alive = false; /* 대상이 풀리면 사슬도 사라짐 */
  }
  link(ctx, x0, y0, x1, y1, k, bow) { // 굵은 고리 사슬
    const dx = x1 - x0, dy = y1 - y0, n = Math.max(3, Math.floor(Math.hypot(dx, dy) / 4));
    for (let i = 0; i < n * k; i++) { const t = i / n, px = Math.round(x0 + dx * t), py = Math.round(y0 + dy * t - Math.sin(t * Math.PI) * bow), glint = Math.abs(((this.t * 1.8) % 1) - t) < 0.08;
      ctx.fillStyle = '#1e3a36'; if (i % 2) ctx.fillRect(px - 2, py - 1, 5, 3); else ctx.fillRect(px - 1, py - 2, 3, 5);
      ctx.fillStyle = glint ? '#ffffff' : i % 2 ? '#6ac8b8' : this.T.color; if (i % 2) ctx.fillRect(px - 1, py, 3, 1); else ctx.fillRect(px, py - 1, 1, 3); }
  }
  render(ctx) { // 땅의 빛 고리 + 사슬이 솟는 구멍
    const k = Math.min(1, this.t / 0.15, (this.life - this.t) / 0.3); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.save(); ctx.translate(this.x, this.y + 4); ctx.scale(1, 0.5); ctx.globalAlpha = 0.25 * k; ctx.fillStyle = this.T.color; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.9 * k; ctx.strokeStyle = '#e8fff8'; ctx.beginPath(); ctx.arc(0, 0, 30 * Math.min(1, this.t / 0.2), 0, TAU); ctx.stroke(); ctx.restore();
    for (const P of this.posts) { const px = this.x + Math.cos(P.a) * 28, py = this.y + 4 + Math.sin(P.a) * 14; ctx.globalAlpha = 0.8 * k; ctx.fillStyle = this.T.color; ctx.fillRect(px - 2, py - 1, 4, 2); }
    ctx.restore();
  }
  renderTop(ctx) {
    const k = Math.min(1, (this.life - this.t) / 0.3), grow = Math.min(1, this.t / 0.22); ctx.save(); ctx.globalAlpha = Math.max(0, k);
    for (const P of this.posts) { const px = this.x + Math.cos(P.a) * 28, py = this.y + 4 + Math.sin(P.a) * 14; this.link(ctx, px, py, this.x, this.y - 4, grow, 10 + 4 * Math.sin(this.t * 5 + P.ph)); }
    if (this.hit) for (const o of this.subs) if (o.alive && o.chainT > 0) this.link(ctx, this.x, this.y - 4, o.x, o.y - 4, Math.min(1, (this.t - 0.22) / 0.2), 6);
    ctx.restore();
  }
}
class ChainCircle {
  constructor(x, y, T, owner, world) {
    this.x = x; this.y = y; this.r = T.radius; this.life = T.duration; this.t = 0; this.alive = true; this.T = T; this.owner = owner; this.got = []; this.spears = [];
    this.gates = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + 0.3; return { x: x + Math.cos(a) * (this.r + 6), y: y - 48 + Math.sin(a) * (this.r * 0.35), ph: Math.random() * TAU }; });
    if (world) { this.capture(world); if (world.treasureClear) world.treasureClear(x, y, this.r); } /* 보구: 사슬 원 안의 적 탄을 지움 */
    for (let i = 0; i < 16; i++) { // 첫 일제 사격: 묶인 적에게 먼저, 나머지는 범위 안 아무 곳
      const e = this.got[i % Math.max(1, this.got.length)], a = Math.random() * TAU, d = Math.sqrt(Math.random()) * this.r * 0.9;
      const tx = e && i < this.got.length * 2 ? e.x + randInt(-4, 4) : x + Math.cos(a) * d, ty = e && i < this.got.length * 2 ? e.y + randInt(-4, 2) : y + Math.sin(a) * d * 0.6;
      this.addSpear(this.gates[i % 10], tx, ty, i * 0.03);
    }
  }
  addSpear(g, tx, ty, delay) { this.spears.push({ sx: g.x, sy: g.y, tx, ty, d: this.t + delay, hit: false }); if (this.spears.length > 60) this.spears.shift(); }
  capture(world) {
    if (this.t >= this.life - 0.3) return;
    for (const e of world.enemies) {
      if (!e.targetable || this.got.includes(e) || Math.hypot(e.x - this.x, e.y - this.y) > this.r + e.radius) continue;
      treasureBind(e, Math.max(1.5, this.life - this.t)); this.got.push(e);
      world.damageEnemy(e, { damage: this.T.damage * world.scale.hp, mods: this.owner.mods, knockback: 0, treasure: true, mark: { mult: this.T.weak, dur: e.chainT } }, 0, 0); // 묶으며 큰 피해 + 받는 피해 증가
      world.effects.goldBurst(e.x, e.y, 10); world.effects.ring(e.x, e.y, e.radius + 8, '#ffd84a');
      if (this.t > 0.05) for (let k = 0; k < 2; k++) this.addSpear(this.gates[randInt(0, 9)], e.x + randInt(-3, 3), e.y, k * 0.05); // 나중에 묶인 적에게도 창
    }
  }
  update(dt, world) {
    this.t += dt;
    for (const s of this.spears) if (!s.hit && this.t >= s.d + 0.2) { s.hit = true; world.effects.spark(s.tx, s.ty, '#ffffff'); if (Math.random() < 0.5) world.effects.goldBurst(s.tx, s.ty, 4); }
    if (this.t >= this.life) { this.alive = false; for (const e of this.got) if (e.alive) { world.effects.goldBurst(e.x, e.y, 8); e.chainT = Math.min(e.chainT || 0, 0.05); } return; } // 풀릴 때 사슬이 금가루로 부서짐
    this.capture(world);
    if (Math.random() < 0.5) { const a = Math.random() * TAU, d = Math.random() * this.r;
      world.effects.part(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d * 0.6, 0, -20 - Math.random() * 20, { color: '#ffd84a', life: 0.6, size: 1.5, size2: 0, drag: 1, add: true }); }
  }
  render(ctx) {
    const k = Math.min(1, this.t / 0.15, (this.life - this.t) / 0.4), grow = Math.min(1, this.t / 0.3), rot = this.t * 1.2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1, 0.6);
    ctx.globalAlpha = 0.18 * k; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.9 * k; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, this.r * grow, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = '#c8a050'; ctx.beginPath(); ctx.arc(0, 0, this.r * 0.75 * grow, 0, TAU); ctx.stroke();
    for (let i = 0; i < 16; i++) { const a = rot + i * TAU / 16; ctx.fillStyle = i % 4 ? '#c8a050' : '#fff4c0'; ctx.fillRect(Math.cos(a) * this.r * 0.88 - 1, Math.sin(a) * this.r * 0.88 - 1, 2, 2); }
    ctx.rotate(-rot); ctx.strokeStyle = '#ffd84a'; ctx.strokeRect(-this.r * 0.4, -this.r * 0.4, this.r * 0.8, this.r * 0.8); ctx.rotate(Math.PI / 4); ctx.strokeRect(-this.r * 0.4, -this.r * 0.4, this.r * 0.8, this.r * 0.8);
    ctx.restore();
    for (const s of this.spears) if (s.hit && this.t < s.d + 0.9) { // 바닥에 꽂힌 창 (잠시 남았다가 사라짐)
      const a = Math.atan2(s.ty - s.sy, s.tx - s.sx), f = 1 - (this.t - s.d - 0.2) / 0.7; ctx.globalAlpha = Math.max(0, f) * k;
      ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.tx, s.ty); ctx.lineTo(s.tx - Math.cos(a) * 10, s.ty - Math.sin(a) * 10); ctx.stroke(); ctx.lineWidth = 1;
    }
    ctx.restore();
  }
  renderTop(ctx) { // 캐릭터보다 위에 그림
    const k = Math.min(1, this.t / 0.15, (this.life - this.t) / 0.4), grow = Math.min(1, this.t / 0.3);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const g of this.gates) { // 공중의 금빛 문 (일렁이는 물결)
      const s = grow * (1 + 0.12 * Math.sin(this.t * 6 + g.ph));
      ctx.globalAlpha = 0.9 * k; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(g.x, g.y, 8 * s, 4 * s, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 1;
      ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(g.x, g.y, 12 * s, 6 * s, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = `rgba(255,240,180,${0.7 * k})`; ctx.beginPath(); ctx.ellipse(g.x, g.y, 4 * s, 2 * s, 0, 0, TAU); ctx.fill();
    }
    for (const s of this.spears) { // 날아가는 창: 금빛 자루 + 흰 창끝 + 빛 꼬리
      const q = (this.t - s.d) / 0.2; if (q < 0 || q > 1) continue;
      const hx = s.sx + (s.tx - s.sx) * q, hy = s.sy + (s.ty - s.sy) * q, a = Math.atan2(s.ty - s.sy, s.tx - s.sx), c = Math.cos(a), n = Math.sin(a);
      ctx.globalAlpha = 0.35; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hx - c * 26, hy - n * 26); ctx.lineTo(hx, hy); ctx.stroke(); // 꼬리
      ctx.globalAlpha = 1; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx - c * 13, hy - n * 13); ctx.lineTo(hx, hy); ctx.stroke(); ctx.lineWidth = 1; // 자루
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(hx + c * 5, hy + n * 5); ctx.lineTo(hx - n * 2.5, hy + c * 2.5); ctx.lineTo(hx + n * 2.5, hy - c * 2.5); ctx.closePath(); ctx.fill(); // 창끝
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k;
    const list = (typeof game !== 'undefined' ? game.enemies : this.got) || []; let ei = 0;
    for (const e of list) { // 사슬: 문 → 묶인 적 (굵은 고리 + 흐르는 빛)
      if (!e.alive || !(e.chainT > 0) || Math.hypot(e.x - this.x, e.y - this.y) > this.r + 40) continue;
      for (let gi = 0; gi < 2; gi++) {
        const g = this.gates[(ei * 3 + gi * 5) % this.gates.length], dx = e.x - g.x, dy = e.y - 4 - g.y, n = Math.max(4, Math.floor(Math.hypot(dx, dy) / 4));
        for (let i = 0; i < n * grow; i++) {
          const t = i / n, px = Math.round(g.x + dx * t), py = Math.round(g.y + dy * t + Math.sin(t * Math.PI) * 5), glint = Math.abs(((this.t * 1.5) % 1) - t) < 0.08;
          ctx.fillStyle = '#3a2a10'; if (i % 2) ctx.fillRect(px - 2, py - 1, 5, 3); else ctx.fillRect(px - 1, py - 2, 3, 5);
          ctx.fillStyle = glint ? '#ffffff' : i % 2 ? '#e8b040' : '#ffd84a'; if (i % 2) ctx.fillRect(px - 1, py, 3, 1); else ctx.fillRect(px, py - 1, 1, 3);
        }
      }
      ei++;
    }
    ctx.restore();
  }
}

// ── 직업 스킬 효과
// 자기 주위를 따라다니는 지속 피해 장판 (화염 회오리·피의 폭풍·뇌신강림)
class SkillAura {
  constructor(owner, o) { Object.assign(this, { r: 50, life: 5, tick: 0.25, dmg: 10, status: null, color: '#ff7a3a', kind: 'flame', lifesteal: 0 }, o); this.owner = owner; this.x = owner.x; this.y = owner.y; this.t = 0; this.next = 0; this.alive = true; }
  update(dt, world) {
    const p = this.owner; this.t += dt; this.next -= dt; this.x = p.x; this.y = p.y;
    if (this.t >= this.life || p.state === 'DEAD') { this.alive = false; return; }
    if (this.next > 0) return;
    this.next = this.tick;
    if (this.kind === 'thunder') { // 범위 안 무작위 적 2명에게 하늘에서 번개
      const list = world.enemies.filter((e) => e.targetable && Math.hypot(e.x - p.x, e.y - p.y) < this.r), all = list.slice();
      for (let i = 0; i < 2 && all.length; i++) { if (!list.length) list.push(...all); /* 적이 하나뿐이면 남은 번개도 그 적에게 */ const e = list.splice(randInt(0, list.length - 1), 1)[0];
        world.damageEnemy(e, { damage: world.skillDmg(this.dmg), mods: p.mods, knockback: 2, status: this.status || null }, 0, 1, { quiet: true }); thunderStrike(world, e.x, e.y, false); }
      /* [사용자 요청] 뇌신강림 이펙트 강화: 빈 땅에도 번개가 내리꽂히고, 1.4초마다 큰 낙뢰 (연출만 — 피해는 그대로) */
      const E = world.effects; if (!this.opened) { this.opened = true; world.screenFlash = Math.max(world.screenFlash || 0, 0.3); world.flashColor = '190,230,255'; if (world.addShake) world.addShake(0.3, 5); E.ring(p.x, p.y, this.r, '#e0f4ff'); E.ring(p.x, p.y, this.r * 0.6, '#ffffff'); }
      for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, d = this.r * (0.3 + Math.random() * 0.7); thunderStrike(world, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7, false, true); }
      this.bigT = (this.bigT || 0) + this.tick; if (this.bigT >= 1.4) { this.bigT = 0; const tg = list.length ? list[0] : all[0], a = Math.random() * TAU, d = this.r * 0.5;
        thunderStrike(world, tg ? tg.x : p.x + Math.cos(a) * d, tg ? tg.y : p.y + Math.sin(a) * d * 0.7, true); }
      if (list.length || Math.random() < 0.5) SFX.play('react', 0.12);
      return;
    }
    let hit = 0;
    for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - p.x, e.y - p.y) < this.r + e.radius) {
      if (this.vuln) { e.auraVulnT = this.tick + 0.15; e.auraVuln = this.vuln; } /* 맹독 안개: 안의 적 받는 피해 증가 */
      world.damageEnemy(e, { damage: world.skillDmg(this.dmg), mods: p.mods, knockback: 1, status: this.status, feast: !!this.feast }, 0, 0, { quiet: true }); hit++; }
    if (this.lifesteal && hit) p.hp = Math.min(p.maxHp, p.hp + Math.min(3, hit * this.lifesteal));
    for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, d = this.r * (0.4 + Math.random() * 0.6);
      world.effects.part(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7, -Math.sin(a) * 60, Math.cos(a) * 40 - 20, { color: this.color, life: 0.45, size: 2.5, size2: 0, drag: 2, add: true }); }
  }
  render(ctx) {
    const k = Math.min(1, this.t / 0.2, (this.life - this.t) / 0.4), rot = this.t * (this.kind === 'thunder' ? 1 : 5);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(this.x, this.y + 4); ctx.scale(1, 0.7);
    ctx.globalAlpha = 0.14 * k; ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.8 * k; ctx.strokeStyle = this.color; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, this.r * (0.55 + i * 0.2), rot + i * 2, rot + i * 2 + 1.6); ctx.stroke(); } // 휘도는 불길·피·번개 고리
    if (this.kind === 'thunder') { // [사용자 요청] 뇌신강림: 바닥 뇌문(삼각 문양) + 바깥 고리를 따라 튀는 전류
      ctx.lineWidth = 1; ctx.strokeStyle = '#e0f4ff'; ctx.globalAlpha = 0.6 * k; ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); ctx.stroke();
      for (const [rr, sp] of [[0.5, 1], [0.32, -1.6]]) { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = this.t * sp + i / 3 * TAU; i ? ctx.lineTo(Math.cos(a) * this.r * rr, Math.sin(a) * this.r * rr) : ctx.moveTo(Math.cos(a) * this.r * rr, Math.sin(a) * this.r * rr); } ctx.stroke(); }
      ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.9 * k; for (let i = 0; i < 4; i++) { const a0 = Math.random() * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a0) * this.r, Math.sin(a0) * this.r); for (let j = 1; j <= 3; j++) { const a = a0 + j * 0.08, rr = this.r * (1 + (Math.random() - 0.5) * 0.12); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.stroke(); }
    }
    ctx.restore(); ctx.lineWidth = 1;
    if (this.kind === 'thunder') { // 머리 위 먹구름 (번개가 번쩍일 때 밝아짐)
      const cy = this.y - 120, flick = Math.random() < 0.15 ? 0.35 : 0; ctx.save();
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + this.t * 0.4, cx = this.x + Math.cos(a) * this.r * 0.55, cyy = cy + Math.sin(a) * 10; ctx.globalAlpha = (0.32 + flick) * k; ctx.fillStyle = flick ? '#5a6a90' : '#262a3a'; ctx.beginPath(); ctx.ellipse(cx, cyy, 30, 11, 0, 0, TAU); ctx.fill(); }
      ctx.restore(); ctx.globalAlpha = 1; }
  }
}
// 뇌신강림 번개 한 줄기 (연출): 높은 하늘에서 두 갈래로 꺾여 내리꽂힘 → 충격 고리·불꽃·그을림 · big: 큰 낙뢰(섬광·흔들림)
function thunderStrike(world, x, y, big, faint) {
  const E = world.effects, top = y - (big ? 170 : 130);
  E.lightning(x + randInt(-10, 10), top, x, y); if (!faint) E.lightning(x + randInt(-14, 14), top + 20, x + randInt(-2, 2), y);
  if (big) { E.lightning(x - 8, top, x, y); E.lightning(x + 8, top, x, y); E.ring(x, y, 34, '#ffffff'); E.ring(x, y, 22, '#bfe8ff'); E.burst(x, y, '#e0f4ff', 18); world.screenFlash = Math.max(world.screenFlash || 0, 0.22); world.flashColor = '200,235,255'; if (world.addShake) world.addShake(0.18, 4); SFX.play('react', 0.25); }
  else { E.ring(x, y, faint ? 8 : 14, faint ? '#8fc8ff' : '#e0f4ff'); }
  for (let i = 0; i < (big ? 14 : faint ? 3 : 6); i++) { const a = Math.random() * TAU, sp = 40 + Math.random() * (big ? 120 : 70); E.part(x, y - 2, Math.cos(a) * sp, Math.sin(a) * sp * 0.6 - 30, { color: i % 2 ? '#ffffff' : '#9fdcff', life: 0.35, size: 1.5, size2: 0, drag: 3, add: true }); }
}
// 특이점 발생기 — 멈춘 자리에 중력정이 생겨 적을 빨아들이다 내파 폭발 (신규 메커니즘: blackhole)
class Singularity {
  constructor(x, y, o, mods, owner) {
    Object.assign(this, { r: 72, life: 1.4, force: 150, dmg: 10, tick: 0.25, explode: 150, color: '#b060ff' }, o);
    this.x = x; this.y = y; this.mods = mods; this.owner = owner || (typeof game !== 'undefined' ? game.player : null); this.t = 0; this.next = 0; this.alive = true;
  }
  update(dt, world) {
    this.t += dt; this.next -= dt;
    if (this.t >= this.life) { this.alive = false; // 수축 끝 → 내파 폭발
      world.explodeAt(this.x, this.y, this.r * 1.1, { color: this.color, hurtEnemies: true, src: { damage: this.explode, mods: this.mods, knockback: 9 } });
      world.addShake(0.3, 5); world.effects.ring(this.x, this.y, this.r, this.color); return;
    }
    for (const e of world.enemies) { if (!e.targetable || e.def.dummy) continue; // 빨아들이기
      const dx = this.x - e.x, dy = this.y - e.y, d = Math.hypot(dx, dy);
      if (d < this.r * 1.4 && d > 4) { const k = this.force * dt * (1 - (e.def.knockbackResist || 0)); moveAndCollide(e, dx / d * k, dy / d * k, world.map); } }
    if (this.next <= 0) { this.next = this.tick; // 지속 피해
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < this.r) world.damageEnemy(e, { damage: this.dmg, mods: this.mods, knockback: 0 }, 0, 0, { quiet: true }); }
    for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, d = this.r * (0.8 + Math.random() * 0.6); // 빨려드는 입자
      world.effects.part(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d * 0.7, -Math.cos(a) * d * 2.4, (-Math.sin(a) * d * 1.7) * 0.7, { color: this.color, life: 0.3, size: 2, size2: 0, drag: 0, add: true }); }
  }
  render(ctx) {
    const k = Math.max(0, Math.min(1, this.t / 0.15, (this.life - this.t) / 0.2)), pr = this.r * (0.28 + 0.08 * Math.sin(this.t * 22));
    ctx.save(); ctx.translate(this.x, this.y + 2); ctx.scale(1, 0.72); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.45 * k; ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.85 * k; ctx.strokeStyle = this.color; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, this.r * (0.4 + i * 0.26), this.t * 7 + i * 2, this.t * 7 + i * 2 + 2.3); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.85 * k; ctx.fillStyle = '#0a0612'; ctx.beginPath(); ctx.arc(0, 0, this.r * 0.2, 0, TAU); ctx.fill();
    ctx.restore(); ctx.lineWidth = 1;
  }
}
// 만혼 강림 — 피바람 폭풍: 모아들인 혼이 핏빛 회오리로 휘몰아친다 (마법진이 아니라 피와 바람의 폭풍)
class BloodStorm {
  constructor(owner, o) {
    Object.assign(this, { r: 190, gather: 0.55, life: 3, tick: 0.3, dmg: 36, bigDmg: 175, lifesteal: 0.2, feast: true, kb: 10 }, o);
    this.owner = owner; this.x = owner.x; this.y = owner.y; this.t = 0; this.next = 0; this.spin = Math.random() * TAU; this.alive = true; this.fired = false;
    owner.castLock = this.gather + 0.05;
  }
  update(dt, world) {
    const p = this.owner, E = world.effects; this.t += dt; this.x = p.x; this.y = p.y; this.spin += dt * 12;
    if (p.state === 'DEAD') { this.alive = false; p.castLock = 0; return; }
    if (this.t < this.gather) { // 피가 안으로 빨려들며 회오리가 뭉친다
      for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, d = this.r * (0.55 + Math.random() * 0.5), tx = -Math.sin(a), ty = Math.cos(a);
        const red = Math.random() < 0.3; E.part(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7, -Math.cos(a) * d * 1.7 + tx * 190, (-Math.sin(a) * d * 1.2 + ty * 130) * 0.7, { color: red ? '#c81f34' : '#3e0a14', life: 0.4, size: 2.5, size2: 0.5, drag: 1.5, add: red }); }
      return;
    }
    if (!this.fired) { // 폭발: 한 번 크게 후려치고 회오리 돌입 (이후 시전자는 자유 이동 — 폭풍이 따라다님)
      this.fired = true; this.next = 0; p.castLock = 0;
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - p.x, e.y - p.y) < this.r + e.radius)
        world.damageEnemy(e, { damage: world.skillDmg(this.bigDmg), mods: p.mods, knockback: this.kb, feast: this.feast, capHp: this.bigCapHp, execute: this.execute }, (e.x - p.x) / 50, (e.y - p.y) / 50);
      for (let i = 0; i < 60; i++) { const a = Math.random() * TAU, s = 130 + Math.random() * 280, tx = -Math.sin(a), ty = Math.cos(a);
        E.part(p.x, p.y, Math.cos(a) * s + tx * 160, (Math.sin(a) * s + ty * 115) * 0.7, { color: i % 3 ? '#3e0a14' : '#d02338', life: 0.5 + Math.random() * 0.5, size: 2 + Math.random() * 2.5, size2: 0, drag: 2, add: !(i % 3) }); }
      world.addShake(0.6, 9); world.hitStop(0.08); world.screenFlash = 0.15; world.flashColor = '80,18,34'; SFX.play('gate');
    }
    this.next -= dt;
    if (this.next <= 0) { this.next = this.tick; let hit = 0; // 회오리 지속 피해 + 흡혈 + 쿵쿵 울리는 진동
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - p.x, e.y - p.y) < this.r + e.radius) { world.damageEnemy(e, { damage: world.skillDmg(this.dmg), mods: p.mods, knockback: 1, feast: this.feast, capHp: this.capHp, execute: this.execute }, 0, 0, { quiet: true }); hit++; }
      if (this.lifesteal && hit) p.hp = Math.min(p.maxHp, p.hp + Math.min(4, hit * this.lifesteal));
      world.addShake(0.14, 2); if (hit) SFX.play('react', 0.1);
    }
    if (this.t >= this.gather + this.life) { this.alive = false; return; }
    for (let i = 0; i < 8; i++) { const a = this.spin + i * TAU / 8 + Math.random() * 0.6, d = this.r * (0.2 + Math.random() * 0.8), tx = -Math.sin(a), ty = Math.cos(a); // 휘몰아치는 핏빛 바람 (밀도 ↑·속도 ↑)
      const red = Math.random() < 0.38, spd = 340 + Math.random() * 140; E.part(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7, tx * spd - Math.cos(a) * 40, (ty * spd * 0.75 - Math.sin(a) * 28) * 0.7, { color: red ? '#d02338' : '#3e0a14', life: 0.3 + Math.random() * 0.3, size: 1.5 + Math.random() * 1.6, size2: 0, drag: 1.1, add: red }); }
    if (Math.random() < 0.6) { const a = Math.random() * TAU, tx = -Math.sin(a), ty = Math.cos(a); // 바깥으로 터져 나가는 돌풍 파편
      E.part(p.x + Math.cos(a) * this.r * 0.85, p.y + Math.sin(a) * this.r * 0.85 * 0.7, tx * 220 + Math.cos(a) * 150, (ty * 170 + Math.sin(a) * 110) * 0.7, { color: Math.random() < 0.5 ? '#7a1020' : '#b02034', life: 0.5 + Math.random() * 0.3, size: 2.5, size2: 0, drag: 1.4 }); }
    for (let i = 0; i < 6; i++) { const a = -this.spin * 1.5 + i * TAU / 6 + Math.random() * 0.3, d = this.r * (0.9 + Math.random() * 0.2), tx = -Math.sin(a), ty = Math.cos(a); // 바깥 테두리를 빠르게 도는 붉은 혼령 (가장자리 반짝임)
      E.part(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7, tx * 440 - Math.cos(a) * 20, (ty * 340 - Math.sin(a) * 15) * 0.7, { color: Math.random() < 0.5 ? '#ff3a52' : '#d01f36', life: 0.35 + Math.random() * 0.2, size: 1.5 + Math.random() * 1.5, size2: 0, drag: 0.6, add: true }); }
    this.pulse = (this.pulse || 0) - dt; if (this.pulse <= 0) { this.pulse = 0.4; E.ring(p.x, p.y, this.r * 1.08, '#e0283e'); } // 가장자리에서 퍼지는 충격 링 (주기적)
  }
  render(ctx) {
    const edge = this.t < this.gather ? this.t / this.gather : Math.min(1, (this.gather + this.life - this.t) / 0.5);
    const k = Math.max(0, Math.min(1, edge)), active = this.t >= this.gather;
    ctx.save(); ctx.translate(this.x, this.y + 4); ctx.scale(1, 0.62);
    ctx.globalAlpha = (active ? 0.3 : 0.14) * k; ctx.fillStyle = '#220510'; ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); ctx.fill(); // 어두운 핏빛 바닥
    ctx.globalAlpha = 0.82 * k; ctx.lineCap = 'round'; // 탁하고 어두운 피 회오리 (여러 겹이 서로 다른 속도로 돈다)
    for (let i = 0; i < 6; i++) { const rr = this.r * (0.2 + i * 0.14), a0 = this.spin * (1 + i * 0.3) + i * 1.3;
      ctx.strokeStyle = i % 2 ? '#3e0a14' : '#601020'; ctx.lineWidth = 3.8 - i * 0.35;
      ctx.beginPath(); ctx.arc(0, 0, rr, a0, a0 + 2.3 + i * 0.25); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, rr, a0 + Math.PI, a0 + Math.PI + 1.9); ctx.stroke(); }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * k; // 어둠 사이로 휘도는 붉은 빛
    for (let i = 0; i < 4; i++) { const rr = this.r * (0.32 + i * 0.2), a0 = -this.spin * (1.5 + i * 0.4) + i * 1.9;
      ctx.strokeStyle = '#d01f36'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(0, 0, rr, a0, a0 + 1.5 + i * 0.2); ctx.stroke(); }
    ctx.globalAlpha = 0.45 * k; ctx.strokeStyle = '#c8283c'; ctx.lineWidth = 1.2; // 경계 밖으로 길게 뻗어 나가는 돌풍 채찍
    for (let i = 0; i < 12; i++) { const a = this.spin * 1.7 + i * TAU / 12, r0 = this.r * 0.5, r1 = this.r * 1.18; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a + 0.6) * r1, Math.sin(a + 0.6) * r1); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.55 * k; ctx.fillStyle = '#120307'; ctx.beginPath(); ctx.arc(0, 0, this.r * 0.13, 0, TAU); ctx.fill(); // 중심의 어두운 눈
    ctx.globalAlpha = 0.7 * k; ctx.strokeStyle = '#420a14'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); ctx.stroke(); // 어두운 바탕 테두리
    // ── 바깥 테두리를 화려하게: 빛나는 붉은 림 + 맥동 후광 + 고속 회전 초승달
    ctx.globalCompositeOperation = 'lighter'; const pulse = 0.5 + 0.5 * Math.sin(this.t * 11);
    ctx.globalAlpha = (0.5 + 0.35 * pulse) * k; ctx.strokeStyle = '#e82a44'; ctx.lineWidth = 3 + pulse * 2.5; ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.28 * k; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, this.r * (1.07 + 0.05 * pulse), 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.9 * k; ctx.lineCap = 'round'; ctx.strokeStyle = '#ff4a5c';
    for (let i = 0; i < 8; i++) { const a0 = -this.spin * 2.6 + i * TAU / 8; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, this.r * 0.99, a0, a0 + 0.46); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore(); ctx.lineWidth = 1; ctx.lineCap = 'butt';
  }
}
// 시전형 스킬: 범위를 표시하고 time초 동안 모은 뒤 발동 (그동안 시전자는 이동·공격 불가)
class SkillCast {
  constructor(owner, x, y, o, done) { Object.assign(this, { r: 60, time: 2, color: '#ff7a3a' }, o); this.owner = owner; this.x = x; this.y = y; this.done = done; this.t = 0; this.alive = true; owner.castLock = this.time + 0.05; }
  update(dt, world) {
    this.t += dt;
    if (this.owner.state === 'DEAD') { this.alive = false; this.owner.castLock = 0; return; }
    if (Math.random() < 0.6) { const a = Math.random() * TAU; world.effects.part(this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r * 0.6, -Math.cos(a) * this.r * 1.2, -Math.sin(a) * this.r * 0.7, { color: this.color, life: 0.5, size: 2, size2: 0, drag: 0, add: true }); } // 모여드는 빛
    if (Math.random() < 0.4) world.effects.part(this.owner.x + randInt(-6, 6), this.owner.y + 4, 0, -40 - Math.random() * 30, { color: this.color, life: 0.5, size: 1.5, size2: 0, drag: 1, add: true }); // 시전자 주위로 솟는 빛
    if (this.t >= this.time) { this.alive = false; this.owner.castLock = 0; this.done(world, this);
      world.effects.rays(this.x, this.y, this.color, 16, this.r + 24, 0.6); world.effects.ring(this.x, this.y, this.r, this.ringColor || '#ffffff'); } // 발동 순간 빛살
  }
  render(ctx) {
    const k = Math.min(1, this.t / this.time), rot = this.t * 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(this.x, this.y); ctx.scale(1, 0.6); // 마법진: 바깥 고리의 육각별 + 안쪽에서 반대로 도는 삼각형
    ctx.globalAlpha = 0.5 + 0.3 * k; ctx.strokeStyle = this.color; ctx.lineWidth = 1;
    const star = (R, n, step, a0) => { ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (i * step % n) / n * TAU; const px = Math.cos(a) * R, py = Math.sin(a) * R; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); };
    star(this.r * 0.8, 6, 2, rot * 0.5); star(this.r * 0.8, 6, 2, rot * 0.5 + Math.PI / 6); star(this.r * 0.45, 3, 1, -rot);
    ctx.globalAlpha = 0.25 * k; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, this.r * 0.25 * k, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1, 0.6);
    ctx.globalAlpha = 0.15 + 0.2 * k; ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(0, 0, this.r * k, 0, TAU); ctx.fill(); // 차오르는 범위
    ctx.globalAlpha = 0.9; ctx.strokeStyle = this.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, this.r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, this.r * 0.8, 0, TAU); ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = rot + i * TAU / 6; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.cos(a) * this.r * 0.9 - 1.5, Math.sin(a) * this.r * 0.9 - 1.5, 3, 3); } // 도는 문양
    ctx.restore();
    const bar = Math.round(28 * k); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(Math.round(this.owner.x) - 15, Math.round(this.owner.y) - 24, 30, 4);
    ctx.fillStyle = this.color; ctx.fillRect(Math.round(this.owner.x) - 14, Math.round(this.owner.y) - 23, bar, 2); // 시전 막대
  }
}
// 엑스칼리버 1단계: 검을 머리 위로 들어 올리면 칼끝에서 하늘까지 빛기둥이 솟음 (0.6초) → 조준 방향으로 휘둘러 내려찍음 (0.12초) → strike()
class ExcaliburRaise {
  constructor(owner, T, strike) { this.owner = owner; this.T = T; this.strike = strike; this.t = 0; this.alive = true; this.RAISE = 0.6; this.SWING = 0.12; owner.castLock = this.RAISE + this.SWING + 0.05; owner.blinkInv = Math.max(owner.blinkInv || 0, this.RAISE + this.SWING); }
  get x() { return this.owner.x; } get y() { return this.owner.y; }
  update(dt, world) {
    const p = this.owner; this.t += dt;
    if (p.state === 'DEAD') { this.alive = false; p.castLock = 0; return; }
    if (this.t < this.RAISE) { // 모여드는 빛 + 기둥 둘레의 금가루
      if (Math.random() < 0.8) { const a = Math.random() * TAU, d = 40 + Math.random() * 30; world.effects.part(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.7, -Math.cos(a) * d * 2.2, -Math.sin(a) * d * 1.6, { color: '#fff4c0', life: 0.4, size: 2, size2: 0, drag: 0, add: true }); }
      if (Math.random() < 0.5) world.effects.part(p.x + randInt(-6, 6), p.y - 30 - Math.random() * 100, randInt(-10, 10), -20, { color: '#ffe9a0', life: 0.5, size: 1.5, size2: 0, drag: 1, add: true });
      if (!this.rung && this.t > this.RAISE * 0.5) { this.rung = true; world.effects.ring(p.x, p.y, 30, '#ffe9a0'); world.addShake(0.15, 2); }
    }
    if (this.t >= this.RAISE + this.SWING) { this.alive = false; p.castLock = 0; this.strike(); }
  }
  render() {}
  renderTop(ctx) { // 캐릭터 위에 그림: 들어 올린 검 + 빛기둥 → 내려찍는 동안 기둥이 조준 방향으로 회전
    const p = this.owner, t = this.t, hx = Math.round(p.x), hy = Math.round(p.y - 8), aim = Math.atan2(p.aim.y, p.aim.x);
    let ang = -Math.PI / 2, len, w;
    const RL = this.T.range; // 기둥 길이 = 실제 사거리
    if (t < this.RAISE) { const k = Math.min(1, t / (this.RAISE * 0.7)); len = 20 + (RL - 20) * k * k; w = 3 + 9 * k; }
    else { const k = Math.min(1, (t - this.RAISE) / this.SWING); let end = aim; // 바라보는 쪽으로 휘둘러 내림 (오른쪽이면 시계 방향, 왼쪽이면 반대)
      if (Math.cos(aim) >= 0) { while (end < -Math.PI / 2) end += TAU; while (end > Math.PI * 1.5) end -= TAU; } else { while (end > -Math.PI / 2) end -= TAU; while (end < -Math.PI * 2.5) end += TAU; }
      ang = -Math.PI / 2 + (end + Math.PI / 2) * k * k; len = RL; w = 12; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(hx, hy); ctx.rotate(ang);
    const band = (hw, col) => { const h = Math.max(1, Math.round(hw)); ctx.fillStyle = col; ctx.fillRect(10, -h, len, h * 2); };
    band(w * 1.9, 'rgba(200,140,40,0.25)'); band(w * 1.2, 'rgba(255,200,70,0.6)'); band(w * 0.7, 'rgba(255,236,170,0.95)'); band(w * 0.3, '#ffffff');
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 5; i++) { const off = 10 + ((i * 0.31 + t * 2.4) % 1) * len; ctx.fillRect(Math.round(off), Math.round((i % 3 - 1) * w * 0.4), 18, 1); } // 기둥을 타고 오르는 빛
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = OUTLINE; ctx.fillRect(-2, -4, 12, 8); ctx.fillStyle = '#ffd84a'; ctx.fillRect(6, -6, 2, 12); ctx.fillStyle = '#3a5aa0'; ctx.fillRect(0, -1, 6, 2); // 손잡이·날밑
    ctx.fillStyle = '#ffe9a0'; ctx.fillRect(8, -2, 24, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(8, -1, 24, 1); // 검신
    ctx.restore();
    if (t < this.RAISE) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 30); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.ellipse(hx, Math.round(p.y + 6), 16 + t * 20, 5 + t * 6, 0, 0, TAU); ctx.fill(); ctx.restore(); } // 발밑 빛
  }
}
// 이펙트 방출기: life초 동안 매 프레임 fn(world, x, y, t)을 불러 입자를 뿌림 (follow: 따라다닐 대상)
class FxEmitter {
  constructor(x, y, life, fn, follow) { this.x = x; this.y = y; this.life = life; this.fn = fn; this.follow = follow || null; this.t = 0; this.alive = true; }
  update(dt, world) { this.t += dt; if (this.follow) { this.x = this.follow.x; this.y = this.follow.y; } if (this.t >= this.life || (this.follow && this.follow.state === 'DEAD')) { this.alive = false; return; } this.fn(world, this.x, this.y, this.t); }
  render() {}
}
// 어둠 소용돌이: 범위 안 적을 중심으로 끌어당기며 지속 피해
class DarkHole {
  constructor(x, y, owner, o) { Object.assign(this, { r: 60, life: 2.5, pull: 70, tick: 0.25, dmg: 8 }, o); this.owner = owner; this.x = x; this.y = y; this.t = 0; this.next = 0; this.alive = true; }
  update(dt, world) {
    this.t += dt; this.next -= dt;
    if (this.t >= this.life) { this.alive = false; return; }
    for (const e of world.enemies) {
      if (!e.targetable || (e.def.knockbackResist || 0) >= 1) continue;
      const dx = this.x - e.x, dy = this.y - e.y, d = Math.hypot(dx, dy);
      if (d < this.r + 30 && d > 4) moveAndCollide(e, dx / d * this.pull * dt * (e.def.boss ? 0.3 : 1), dy / d * this.pull * dt * (e.def.boss ? 0.3 : 1), world.map);
    }
    if (this.next <= 0) { this.next = this.tick;
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < this.r) world.damageEnemy(e, { damage: world.skillDmg(this.dmg), mods: this.owner.mods, knockback: 0, status: this.status || null }, 0, 0, { quiet: true }); }
    if (Math.random() < 0.8) { const a = Math.random() * TAU; world.effects.part(this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r * 0.6, -Math.cos(a) * this.r * 1.5 - Math.sin(a) * 30, -Math.sin(a) * this.r + Math.cos(a) * 20, { color: '#a070e0', life: 0.6, size: 2, size2: 0, drag: 0, add: true }); }
  }
  render(ctx) {
    if (this.hole) return; /* 블랙홀은 renderTop에서 (시전 마법진·적보다 위에 그려야 중심이 새까맣게 보임) */
    const k = Math.min(1, this.t / 0.3, (this.life - this.t) / 0.3), rot = -this.t * 4;
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1, 0.6);
    ctx.globalAlpha = 0.5 * k; ctx.fillStyle = '#100820'; ctx.beginPath(); ctx.arc(0, 0, this.r * 0.55, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.85 * k; ctx.strokeStyle = '#a070e0'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, this.r * (0.4 + i * 0.17), rot + i, rot + i + 2.2); ctx.stroke(); }
    ctx.restore(); ctx.lineWidth = 1;
  }
  renderTop(ctx) { if (this.hole) this.renderHole(ctx); }
  renderHole(ctx) { /* 블랙홀: 빛을 삼키는 새까만 중심 + 빛나는 광자 고리 + 기울어진 강착 원반(뒤쪽은 중심 뒤로 가려짐) + 빨려 드는 나선 + 끝에 수축 */
    const T = this.t, L = this.life, grow = Math.min(1, T / Math.min(0.5, L * 0.3)), /* 커지는 시간: 지속시간에 맞춤 (1초면 0.3초) */ col = Math.max(0, Math.min(1, (L - T) / 0.25)), k = grow * col;
    const x = Math.round(this.x), y = Math.round(this.y), R = this.r, core = Math.max(1, R * 0.2 * k), spin = T * 5;
    ctx.save();
    const g = ctx.createRadialGradient(x, y, core, x, y, R * 1.1); g.addColorStop(0, 'rgba(10,0,20,0.75)'); g.addColorStop(0.45, 'rgba(30,8,50,0.35)'); g.addColorStop(1, 'rgba(30,8,50,0)');
    ctx.globalAlpha = grow; ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R * 1.1, R * 0.75, 0, 0, TAU); ctx.fill(); /* 주변이 어두워짐 */
    const disk = (front) => { /* 강착 원반: 위(뒤)쪽 반 / 아래(앞)쪽 반 */
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, 0.32);
      const a0 = front ? 0 : Math.PI, a1 = a0 + Math.PI;
      for (let i = 0; i < 5; i++) { const rr = core * 1.5 + (R * 0.62 - core * 1.5) * (i / 4) * k + 2, al = (0.75 - i * 0.12) * k;
        ctx.globalAlpha = al; ctx.strokeStyle = i < 2 ? '#fff0d8' : i < 4 ? '#ffa860' : '#b060ff'; ctx.lineWidth = i < 2 ? 3 : 2;
        ctx.beginPath(); ctx.arc(0, 0, rr, a0, a1); ctx.stroke();
        ctx.globalAlpha = al * 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; /* 도는 밝은 덩어리 */
        for (let j = 0; j < 3; j++) { const s = ((spin * (1.6 - i * 0.2) + j * 2.1 + i) % TAU + TAU) % TAU; if ((s >= a0 && s <= a1) || (s + TAU >= a0 && s + TAU <= a1)) { ctx.beginPath(); ctx.arc(0, 0, rr, s, s + 0.5); ctx.stroke(); } } }
      ctx.restore(); ctx.lineWidth = 1; };
    disk(false);
    ctx.globalAlpha = 1; ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(x, y, core, 0, TAU); ctx.fill(); /* 사건의 지평선 */
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 * k; ctx.strokeStyle = '#e8d0ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, core + 1.5, 0, TAU); ctx.stroke(); /* 광자 고리 */
    ctx.globalAlpha = 0.35 * k; ctx.strokeStyle = '#ffb070'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y - core * 0.15, core * 1.35, core * 1.25, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); /* 뒤쪽 원반이 휘어 보이는 빛 */
    ctx.restore();
    disk(true);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, 0.6); ctx.strokeStyle = '#a070e0'; /* 빨려 드는 나선 */
    for (let i = 0; i < 6; i++) { ctx.globalAlpha = 0.35 * k; ctx.beginPath();
      for (let s = 0; s <= 12; s++) { const u = s / 12, rr = R * (1 - u) + core * u, a = -spin * 0.6 + i * TAU / 6 + u * 2.6; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; s ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke(); }
    ctx.restore();
    if (col < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - col) * 0.8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R * 0.3 * col + 2, 0, TAU); ctx.stroke(); ctx.restore(); ctx.lineWidth = 1; } /* 수축 */
    ctx.globalAlpha = 1;
  }
}
/* 익스플로전: 범위 위 공중에 불꽃 마법진이 떠오르고, 아래 땅에 작은 불기둥이 하나씩 솟았다가 발동 순간 차례로 터짐 (보이는 연출만, 피해는 SkillCast가 처리) */
class ExplosionSigil {
  constructor(owner, x, y, o) {
    Object.assign(this, { r: 90, time: 2, H: 52 }, o); this.owner = owner; this.x = x; this.y = y; this.t = 0; this.alive = true; this.boomed = false;
    // [사용자 결정] 공중 마법진: 큰 거 1 + 작은 거 2 (서로 다른 높이·위치·회전)
    this.circles = [{ ox: 0, oy: 0, rr: this.r * 0.7, hh: this.H, sp: 1.6 },
      { ox: -this.r * 0.44, oy: 0, rr: this.r * 0.3, hh: this.H + 16, sp: -2.3 },
      { ox: this.r * 0.42, oy: 0, rr: this.r * 0.26, hh: this.H + 24, sp: 2.7 },
      { ox: 0, oy: 0, rr: this.r * 0.42, hh: this.H + 34, sp: -1.2 }, /* [사용자 요청] 마법진 추가: 맨 위 작은 마법진 */
      { ox: 0, oy: 0, rr: this.r * 0.9, hh: this.H - 18, sp: 0.8, thin: true }]; /* 큰 마법진 아래 얇은 바깥 고리 */
    this.runes = Array.from({ length: 12 }, (_, i) => i); // 바닥 마법진 둘레 룬
  }
  update(dt, world) {
    this.t += dt;
    if (this.owner && this.owner.state === 'DEAD' && this.t < this.time) { this.alive = false; return; }
    if (this.t < this.time && Math.random() < 0.9) { // 중앙 얇고 긴 빛기둥을 따라 솟아오르는 불씨
      const yy = this.y - Math.random() * (this.H + 14); world.effects.part(this.x + randInt(-1, 1), yy, randInt(-5, 5), -36 - Math.random() * 44, { color: Math.random() < 0.5 ? '#ffd84a' : '#ff7a3a', life: 0.5, size: 1.5, size2: 0, drag: 1, add: true }); }
    if (!this.boomed && this.t >= this.time) { this.boomed = true; const E = world.effects; E.explosion(this.x, this.y - 4, 22, '#ffffff');
      world.screenFlash = Math.max(world.screenFlash || 0, 0.35); world.flashColor = '255,200,120'; if (world.addShake) world.addShake(0.45, 7); /* [사용자 요청] 폭발 강화: 섬광·흔들림 */
      for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, sp = 80 + Math.random() * 160; E.part(this.x, this.y - 6, Math.cos(a) * sp, Math.sin(a) * sp * 0.6 - 60, { color: i % 3 ? '#ff9a3a' : '#fff4c0', life: 0.9, size: 2.5, size2: 0, drag: 2, grav: 120, add: true }); } }
    if (this.boomed && !this.second && this.t >= this.time + 0.16) { this.second = true; const E = world.effects; // 가장자리를 따라 2차 폭발
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; E.explosion(this.x + Math.cos(a) * this.r * 0.75, this.y + Math.sin(a) * this.r * 0.75 * 0.6, 18, i % 2 ? '#ffd84a' : '#ff7a3a'); } }
    if (this.boomed && !this.third && this.t >= this.time + 0.34) { this.third = true; world.effects.explosion(this.x, this.y - 10, this.r * 0.55, '#fff4c0'); world.effects.ring(this.x, this.y, this.r * 1.25, '#ffd84a'); }
    if (this.t > this.time + 1.1) this.alive = false;
  }
  render(ctx) {
    const T = this.t, before = T < this.time, k = Math.min(1, T / 0.5), fade = before ? 1 : Math.max(0, 1 - (T - this.time) / 0.4);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // 중앙 얇고 긴 빛기둥 (바닥 → 공중 마법진)
    const topY = this.y - this.H - 26, bw = 1.6 + 1.4 * k;
    ctx.globalAlpha = 0.5 * k * fade; ctx.fillStyle = '#ff9a3a'; ctx.fillRect(Math.round(this.x - bw), topY, Math.max(1, Math.round(bw * 2)), this.y - topY);
    ctx.globalAlpha = 0.95 * k * fade; ctx.fillStyle = '#fff4c0'; ctx.fillRect(Math.round(this.x - bw * 0.4), topY, Math.max(1, Math.round(bw * 0.8)), this.y - topY);
    const star = (rr, n, step, a0) => { ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (i * step % n) / n * TAU; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.stroke(); };
    { // [사용자 요청] 바닥 마법진: 범위 전체에 겹고리 + 룬 + 육망성 (터질 때까지 점점 밝아짐)
      const R = this.r * k, glow = before ? 0.5 + 0.5 * Math.min(1, T / this.time) : 1;
      ctx.save(); ctx.translate(Math.round(this.x), Math.round(this.y)); ctx.scale(1, 0.6);
      ctx.globalAlpha = 0.12 * glow * fade; ctx.fillStyle = '#ff5a2a'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.9 * glow * fade; ctx.strokeStyle = '#ff9a3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ffb04a'; star(R * 0.88, 6, 2, -T * 0.6); star(R * 0.88, 6, 2, -T * 0.6 + Math.PI / 6); ctx.strokeStyle = '#ffe9a0'; star(R * 0.48, 5, 2, T * 1.4);
      ctx.fillStyle = '#fff4c0'; for (const i of this.runes) { const a = T * 0.6 + i / this.runes.length * TAU, rx = Math.cos(a) * R * 0.95, ry = Math.sin(a) * R * 0.95; ctx.globalAlpha = (0.5 + 0.5 * Math.sin(T * 8 + i)) * glow * fade; ctx.fillRect(Math.round(rx) - 1, Math.round(ry) - 2, 2, 4); ctx.fillRect(Math.round(rx) - 2, Math.round(ry) - 1, 4, 1); }
      ctx.restore();
    }
    if (!before) { // 폭발 뒤 충격파 고리 + 불기둥
      const u = (T - this.time); ctx.save(); ctx.translate(Math.round(this.x), Math.round(this.y)); ctx.scale(1, 0.6);
      for (let i = 0; i < 3; i++) { const v = u - i * 0.12; if (v < 0 || v > 0.6) continue; ctx.globalAlpha = (1 - v / 0.6) * 0.9; ctx.strokeStyle = i ? '#ff9a3a' : '#ffffff'; ctx.lineWidth = 3 - i; ctx.beginPath(); ctx.arc(0, 0, this.r * (0.3 + v * 1.8), 0, TAU); ctx.stroke(); }
      ctx.restore(); ctx.lineWidth = 1;
      if (u < 0.7) { const pw = this.r * 0.35 * (1 - u / 0.7), ph = 120 + u * 80; ctx.globalAlpha = 0.55 * (1 - u / 0.7); ctx.fillStyle = '#ff7a3a'; ctx.fillRect(Math.round(this.x - pw), Math.round(this.y - ph), Math.round(pw * 2), Math.round(ph));
        ctx.globalAlpha = 0.8 * (1 - u / 0.7); ctx.fillStyle = '#fff4c0'; ctx.fillRect(Math.round(this.x - pw * 0.4), Math.round(this.y - ph), Math.round(pw * 0.8), Math.round(ph)); }
    }
    for (const cr of this.circles) { // 공중 마법진 5개
      const cx = Math.round(this.x + cr.ox), cy = Math.round(this.y - cr.hh), R = cr.rr * k, rot = T * cr.sp;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.38);
      ctx.globalAlpha = 0.16 * k * fade; ctx.fillStyle = '#ff7a3a'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.85 * k * fade; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = '#ff9a4a'; ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, TAU); ctx.stroke();
      if (cr.thin) { ctx.strokeStyle = '#ffd84a'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(0, 0, R, rot, rot + TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); continue; }
      ctx.strokeStyle = '#ffb04a'; star(R * 0.78, 5, 2, rot); ctx.strokeStyle = '#ffe9a0'; star(R * 0.4, 3, 1, -rot * 1.5);
      ctx.restore();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
}
// 전직의 방: 지금 직업의 상위자 (말을 걸면 진화 방법을 고름)
class MasterNPC {
  constructor(x, y, room) { this.x = x; this.y = y; this.room = room; this.radius = 22; this.gone = false; }
  label(game) {
    const p = game.player; if (this.gone) return null;
    if (!p.line || p.rank >= 2) return '더 이상 진화할 수 없습니다';
    if (this.hybrid) return `[E] ${this.hybrid.el.name}의 마도사 상위자 — ${game.hybridTitle(this)}(으)로 진화`;
    if (p.rank === 0 && branchesAtEvolve(p.hero.id)) return this.branch ? `[E] 상위자 — ${this.branch.ranks[1]}(으)로 진화` : '[E] 상위자 — 진화 갈래 고르기';
    return `[E] 상위자 — ${p.line.ranks[p.rank + 1]}(으)로 진화`;
  }
  get labelColor() { return '#ffd84a'; }
  interact(game) {
    const p = game.player; if (this.gone || !p.line || p.rank >= 2) return;
    if (p.rank === 0 && branchesAtEvolve(p.hero.id) && !this.branch && p.lineChoice) { const L = jobLines(p.hero.id).find((l) => l.id === p.lineChoice); if (L) { this.branch = L; game.overlay = { type: 'evolve', npc: this }; return; } } /* [사용자 결정] 로비에서 고른 진화 루트로 */
    if (p.rank === 0 && branchesAtEvolve(p.hero.id) && !this.branch) { // 첫 진화: 갈래부터 고름 (암살자)
      game.overlay = { type: 'variant', lines: jobLines(p.hero.id), title: JOB_LINES[p.hero.id].title, branch: true, onPick: (L) => { this.branch = L; game.overlay = { type: 'evolve', npc: this }; } };
      return;
    }
    game.overlay = { type: 'evolve', npc: this };
  }
  render(ctx, game) {
    if (this.gone) return;
    const x = Math.round(this.x), y = Math.round(this.y), t = game ? game.time : 0, p = game.player;
    ctx.fillStyle = `rgba(255,216,74,${0.18 + 0.08 * Math.sin(t * 3)})`; ctx.beginPath(); ctx.ellipse(x, y + 6, 14, 5, 0, 0, TAU); ctx.fill();
    const H = this.hybrid ? this.hybrid.masterHero : p.hero; // 혼합 전직: 다른 직업(마도사)의 상위자
    if (this.hybrid) { ctx.fillStyle = this.hybrid.el.color || '#ffd84a'; ctx.globalAlpha = 0.3 + 0.1 * Math.sin(t * 3); ctx.beginPath(); ctx.ellipse(x, y + 6, 18, 6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    drawHero(ctx, H, x, y - 2, -1, 0, false);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4); drawSprite(ctx, heroSprite(H, 0), x, y + 5, { flip: true, white: true }); ctx.restore(); // 금빛으로 빛나는 상위자
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 3, y - 22, 7, 2); ctx.fillRect(x - 3, y - 24, 1, 2); ctx.fillRect(x, y - 25, 1, 3); ctx.fillRect(x + 3, y - 24, 1, 2); // 왕관
    hudText(ctx, this.hybrid ? `${this.hybrid.el.name}의 상위자` : '상위자', x, y + 10, this.hybrid ? (this.hybrid.el.color || '#ffd84a') : '#ffd84a', 'center', 7);
  }
}

// 암살자 '그림자 처형': 그림자 분신 둘과 함께 셋이서 대상들을 차례로 습격. 체력이 일정 이하로 남은 적은 즉시 처형
class ShadowStrike {
  constructor(owner, targets, dmg) {
    this.owner = owner; this.targets = targets.slice(); this.dmg = dmg; this.t = 0; this.i = 0; this.alive = true; this.ghosts = [];
    this.pos = [{ x: owner.x, y: owner.y }, { x: owner.x - 14, y: owner.y + 6 }, { x: owner.x + 14, y: owner.y + 6 }]; // [본체, 분신1, 분신2]
    for (let k = 1; k <= 2; k++) this.ghosts.push({ x: this.pos[k].x, y: this.pos[k].y, life: 0.9, face: 1 });
  }
  update(dt, world) {
    this.t += dt;
    for (const gh of this.ghosts) gh.life -= dt;
    this.ghosts = this.ghosts.filter((g) => g.life > 0);
    if (this.i < this.targets.length && this.t >= this.i * 0.09) { // 0.09초마다 셋이 번갈아 한 명씩 습격
      const e = this.targets[this.i], who = this.i % 3, from = this.pos[who];
      if (e.alive && e.targetable) {
        const side = (who - 1) * 10, tx = e.x - 10 + side, ty = e.y + (who ? 6 : 0);
        world.effects.beamline(from.x, from.y, tx, ty, 2, who ? '#6a4aa0' : '#b080ff');
        world.effects.slash(e.x, e.y, Math.atan2(ty - from.y, tx - from.x), 16, 2.2, who ? '#8a6ac0' : '#e0c8ff');
        this.pos[who] = { x: tx, y: ty }; this.ghosts.push({ x: tx, y: ty, life: 0.45, face: tx < e.x ? 1 : -1, real: who === 0 });
        world.damageEnemy(e, { damage: this.dmg, mods: this.owner.mods, knockback: 2 }, 0, 0);
        const th = e.def.boss ? 0.1 : 0.25; // 처형: 남은 체력이 기준 이하면 즉시 쓰러뜨림
        if (e.alive && e.hp <= e.maxHp * th) {
          const left = e.hp; if (e.takeHit(left)) { world.effects.text(e.x, e.y - 22, '처형!', '#ff4a6a', true); world.effects.burst(e.x, e.y, '#ff4a6a', 18); if (!e.alive) world.onEnemyKilled(e); }
        }
        SFX.play('melee', 0.03); world.hitStop(0.02);
      }
      this.i++;
    }
    if (this.i >= this.targets.length && this.t >= this.i * 0.09 + 0.25) { // 끝나면 본체는 마지막으로 습격한 자리로
      const p = this.owner, d = this.pos[0]; moveAndCollide(p, d.x - p.x, d.y - p.y, world.map);
      world.effects.burst(this.pos[1].x, this.pos[1].y, '#3a3048', 8); world.effects.burst(this.pos[2].x, this.pos[2].y, '#3a3048', 8); this.alive = false;
    }
  }
  render(ctx) { // 반투명한 보랏빛 분신
    const p = this.owner, img = shadowSprite(p.hero);
    for (const g of this.ghosts) { ctx.globalAlpha = Math.min(0.85, g.life * 2) * (g.real ? 1 : 0.8);
      ctx.drawImage(g.face < 0 ? img.f : img.n, Math.round(g.x - img.w / 2), Math.round(g.y + 7 - img.h)); }
    ctx.globalAlpha = 1;
  }
}
// 영웅 스프라이트를 보랏빛 그림자 색으로 칠한 사본 (분신용)
function shadowSprite(hero) {
  const key = 'shadow|' + hero.id; let s = spriteCache.get(key); if (s) return s;
  const base = heroSprite(hero, 0), make = (img) => { const c = document.createElement('canvas'); c.width = base.w; c.height = base.h; const g = c.getContext('2d');
    g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(70,40,120,0.75)'; g.fillRect(0, 0, c.width, c.height); return c; };
  s = { n: make(base.n), f: make(base.f), w: base.w, h: base.h }; spriteCache.set(key, s); return s;
}

// 가든 오브 아발론: 방 한가운데 하얀 탑이 솟고 방 바닥이 꽃밭으로 — 안의 적은 느려지고 약해지며, 나는 강해지고 회복
class AvalonGarden {
  constructor(x, y, room, T, owner) {
    this.x = x; this.y = y; this.room = room; this.T = T; this.owner = owner; this.t = 0; this.life = T.duration; this.alive = true; this.heal = 0;
    const b = this.bounds = room ? { x0: room.x0 * TILE, y0: room.y0 * TILE, x1: (room.x0 + room.w) * TILE, y1: (room.y0 + room.h) * TILE } : { x0: x - 130, y0: y - 90, x1: x + 130, y1: y + 90 };
    this.flowers = []; const n = Math.min(260, Math.round((b.x1 - b.x0) * (b.y1 - b.y0) / 220));
    for (let i = 0; i < n; i++) this.flowers.push({ x: b.x0 + 4 + Math.random() * (b.x1 - b.x0 - 8), y: b.y0 + 6 + Math.random() * (b.y1 - b.y0 - 10), c: pick(['#ffb0d8', '#ffffff', '#ffe9a0', '#d8b8ff', '#ff8ac0']), d: Math.hypot(0, 0) });
    for (const f of this.flowers) f.d = Math.hypot(f.x - x, f.y - y); // 탑에서 가까운 꽃부터 피어남
  }
  inside(o) { const b = this.bounds; return o.x >= b.x0 && o.x <= b.x1 && o.y >= b.y0 && o.y <= b.y1; }
  update(dt, world) {
    this.t += dt; if (this.t >= this.life) { this.alive = false; return; }
    const T = this.T; this.heal += T.regen * dt; const n = Math.floor(this.heal); if (n) this.heal -= n;
    for (const p of world.allPlayers()) if (p.state !== 'DEAD' && this.inside(p)) { p.avalonT = 0.3; p.avalonAtk = T.atk; p.avalonGuard = T.guard; if (n) p.hp = Math.min(p.maxHp, p.hp + n); } // 꽃밭 안의 아군 모두 (멀티: 동료도)
    for (const e of world.enemies) if (e.targetable && this.inside(e)) { e.slow = Math.max(e.slow, 0.4); e.slowK = e.def.boss ? Math.max(0.8, Math.min(e.slowK || 1, 0.85)) : Math.min(e.slowK || 1, T.slowK); e.avalonVuln = T.vuln || 0.2; e.avalonUntil = world.time + 0.3; }
    if (Math.random() < 0.6) { const b = this.bounds; world.effects.part(b.x0 + Math.random() * (b.x1 - b.x0), b.y0 + Math.random() * (b.y1 - b.y0), 12 + Math.random() * 10, -6 - Math.random() * 8, { color: pick(['#ffb0d8', '#ffffff', '#ffd8ec']), life: 1.6, size: 1.5, size2: 0.5, drag: 0.2 }); } // 흩날리는 꽃잎
  }
  render(ctx) { // 바닥의 꽃밭
    const grow = Math.min(1, this.t / 0.9), fade = Math.min(1, (this.life - this.t) / 1), reach = grow * 400;
    ctx.save(); ctx.globalAlpha = 0.18 * fade; ctx.fillStyle = '#ffd8ec'; const b = this.bounds; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.globalAlpha = fade;
    for (const f of this.flowers) { if (f.d > reach) continue; const x = Math.round(f.x), y = Math.round(f.y); ctx.fillStyle = '#4a8a4a'; ctx.fillRect(x, y + 1, 1, 2); ctx.fillStyle = f.c; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x, y, 1, 1); }
    ctx.restore();
  }
  renderTop(ctx) { // 한가운데의 아발론의 탑 (솟아오름)
    const rise = Math.min(1, this.t / 0.6), fade = Math.min(1, (this.life - this.t) / 1), x = Math.round(this.x), y = Math.round(this.y), H = Math.round(64 * rise);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 16, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 10, y - H, 20, H + 4); ctx.fillStyle = '#e8e4f0'; ctx.fillRect(x - 9, y - H + 1, 18, H + 2); ctx.fillStyle = '#c8c4d8'; ctx.fillRect(x + 3, y - H + 1, 6, H + 2); // 흰 돌탑
    for (let yy = y - H + 8; yy < y; yy += 10) { ctx.fillStyle = '#b8b4c8'; ctx.fillRect(x - 9, yy, 18, 1); }
    if (rise >= 1) { ctx.fillStyle = OUTLINE; ctx.fillRect(x - 3, y - H + 18, 6, 9); ctx.fillStyle = '#ffd8ec'; ctx.fillRect(x - 2, y - H + 19, 4, 7); } // 창
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.moveTo(x - 13, y - H + 1); ctx.lineTo(x, y - H - 16); ctx.lineTo(x + 13, y - H + 1); ctx.closePath(); ctx.fill(); // 지붕
    ctx.fillStyle = '#8a6ab0'; ctx.beginPath(); ctx.moveTo(x - 11, y - H); ctx.lineTo(x, y - H - 14); ctx.lineTo(x + 11, y - H); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; const gl = 0.5 + 0.3 * Math.sin(this.t * 4); ctx.globalAlpha = fade * gl; ctx.fillStyle = '#ffd8ec'; ctx.beginPath(); ctx.arc(x, y - H - 18, 6, 0, TAU); ctx.fill(); // 꼭대기의 빛
    for (let i = 0; i < 4; i++) { const a = this.t * 1.5 + i * TAU / 4; ctx.fillRect(Math.round(x + Math.cos(a) * 16) - 1, Math.round(y - H * 0.6 + Math.sin(a) * 5) - 1, 3, 3); } // 탑을 도는 꽃빛
    ctx.restore();
  }
}

// 덫: 바닥에 놓여 있다가 적이 밟으면 덥석 물어 피해 + 묶음(보스는 절반). 번개 덫은 주변으로 연쇄 번개
// 롱고미니아드: 빛의 창이 날아가 꽂힘(착탄 피해) → 빛의 탑이 서서 주변 적을 끌어당기며 지속 피해 → 무너지며 대폭발
class RhongoTower {
  constructor(owner, tx, ty, T) {
    this.owner = owner; this.T = T; this.sx = owner.x; this.sy = owner.y - 6; this.x = tx; this.y = ty; this.t = 0; this.alive = true;
    this.FLY = 0.22; this.next = 0; this.landed = false; this.ang = Math.atan2(ty - this.sy, tx - this.sx);
    this.end = this.FLY + T.duration;
  }
  src(world, dmg, kb) { return { damage: dmg * world.scale.hp, mods: Object.assign({}, this.owner.mods, { critChance: 0 }), knockback: kb, treasure: true }; }
  update(dt, world) {
    const T = this.T, fx = world.effects; this.t += dt;
    if (this.t < this.FLY) { const k = this.t / this.FLY; fx.part(this.sx + (this.x - this.sx) * k, this.sy + (this.y - this.sy) * k, 0, 0, { color: '#bfe6ff', life: 0.25, size: 2, size2: 0, drag: 1, add: true }); return; }
    if (!this.landed) { // 착탄
      this.landed = true;
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < T.impact + e.radius) world.damageEnemy(e, this.src(world, T.damage, 12), e.x - this.x, e.y - this.y);
      if (world.treasureClear) world.treasureClear(this.x, this.y, T.radius); /* 보구: 빛의 탑이 선 자리의 적 탄을 지움 */
      fx.skyBeam(this.x, this.y, '#ffffff', 0, 18); fx.rays(this.x, this.y, '#bfe6ff', 20, 120, 0.8); fx.ring(this.x, this.y, T.impact, '#ffffff'); fx.ring(this.x, this.y, T.radius, '#7ac8ff');
      for (let i = 0; i < 30; i++) { const a = Math.random() * TAU, s = 60 + Math.random() * 90; fx.part(this.x, this.y, Math.cos(a) * s, Math.sin(a) * s * 0.6, { color: i % 2 ? '#bfe6ff' : '#ffffff', life: 0.6, size: 2, size2: 0, drag: 3, add: true }); }
      world.addShake(0.4, 7); world.screenFlash = 0.25; world.flashColor = '210,235,255'; world.hitStop(0.08); SFX.play('excal');
      this.next = T.tick;
    }
    if (this.t >= this.end) { // 탑 붕괴 → 대폭발
      this.alive = false;
      world.explodeAt(this.x, this.y, T.radius, { color: '#bfe6ff', hurtEnemies: true, src: this.src(world, T.final, 16) });
      fx.rays(this.x, this.y, '#ffffff', 24, T.radius * 2, 0.9); fx.ring(this.x, this.y, T.radius * 1.4, '#bfe6ff');
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx.skyBeam(this.x + Math.cos(a) * T.radius * 0.6, this.y + Math.sin(a) * T.radius * 0.4, i % 2 ? '#bfe6ff' : '#ffffff', i * 0.03, 6); }
      world.addShake(0.45, 8); world.screenFlash = 0.3; world.flashColor = '220,240,255'; SFX.play('explode');
      return;
    }
    for (const e of world.enemies) { // 끌어당김 (보스는 약하게)
      if (!e.targetable || (e.def.knockbackResist || 0) >= 1) continue;
      const dx = this.x - e.x, dy = this.y - e.y, d = Math.hypot(dx, dy);
      if (d < T.radius + 30 && d > 6) { const f = T.pull * dt * (e.def.boss ? 0.3 : 1); moveAndCollide(e, dx / d * f, dy / d * f, world.map); }
    }
    this.next -= dt;
    if (this.next <= 0) { this.next += T.tick;
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < T.radius + e.radius) world.damageEnemy(e, this.src(world, T.tickDmg, 0), 0, 0, { quiet: true });
      fx.ring(this.x, this.y, T.radius * 0.5, '#bfe6ff'); }
    if (Math.random() < 0.9) { const a = Math.random() * TAU, d = T.radius * (0.6 + Math.random() * 0.5); // 빨려 드는 빛 + 탑을 타고 오르는 빛
      fx.part(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d * 0.6, -Math.cos(a) * d * 1.6, -Math.sin(a) * d, { color: '#bfe6ff', life: 0.5, size: 1.5, size2: 0, drag: 0, add: true }); }
    if (Math.random() < 0.6) fx.part(this.x + randInt(-5, 5), this.y - Math.random() * 20, 0, -120 - Math.random() * 60, { color: '#ffffff', life: 0.8, size: 1.5, size2: 0, drag: 0, add: true });
  }
  render(ctx) { // 바닥 문양
    if (!this.landed) return;
    const T = this.T, lt = this.t - this.FLY, k = Math.min(1, lt / 0.2, (this.end - this.t) / 0.3), rot = lt * 1.5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(this.x, this.y); ctx.scale(1, 0.6);
    ctx.globalAlpha = 0.16 * k; ctx.fillStyle = '#7ac8ff'; ctx.beginPath(); ctx.arc(0, 0, T.radius, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.85 * k; ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, T.radius, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = '#ffffff';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, T.radius * (0.35 + i * 0.2), -rot * (i % 2 ? -1 : 1) + i, -rot * (i % 2 ? -1 : 1) + i + 3.6); ctx.stroke(); } // 안쪽으로 감기는 고리
    for (let i = 0; i < 12; i++) { const a = rot + i * TAU / 12; ctx.fillStyle = i % 3 ? '#7ac8ff' : '#ffffff'; ctx.fillRect(Math.cos(a) * T.radius * 0.9 - 1, Math.sin(a) * T.radius * 0.9 - 1, 3, 3); }
    ctx.restore(); ctx.lineWidth = 1;
  }
  renderTop(ctx) {
    const T = this.T;
    if (!this.landed) { // 날아가는 창
      const k = this.t / this.FLY, x = this.sx + (this.x - this.sx) * k, y = this.sy + (this.y - this.sy) * k;
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(this.ang); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(150,210,255,0.35)'; ctx.fillRect(-40, -3, 40, 6); ctx.fillStyle = 'rgba(220,240,255,0.7)'; ctx.fillRect(-30, -1, 30, 2);
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#e8f4ff'; ctx.fillRect(-14, -1, 18, 2); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(4, -3); ctx.lineTo(12, 0); ctx.lineTo(4, 3); ctx.fill();
      ctx.restore(); return;
    }
    const lt = this.t - this.FLY, grow = Math.min(1, lt / 0.25), k = Math.min(1, (this.end - this.t) / 0.3), H = 190 * grow, x = Math.round(this.x), y = Math.round(this.y);
    const pulse = 1 + 0.12 * Math.sin(lt * 14);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k;
    const col = (hw, c) => { const w = Math.max(1, Math.round(hw * pulse)); ctx.fillStyle = c; ctx.fillRect(x - w, y - H, w * 2, H); };
    col(16, 'rgba(90,160,255,0.18)'); col(10, 'rgba(150,210,255,0.4)'); col(5, 'rgba(220,240,255,0.85)'); col(2, '#ffffff'); // 빛의 탑
    for (let i = 0; i < 4; i++) { const yy = y - ((i * 0.27 + lt * 0.9) % 1) * H, rr = 14 + 6 * Math.sin(lt * 3 + i); // 탑을 타고 오르는 고리
      ctx.strokeStyle = `rgba(200,235,255,${0.7 * k})`; ctx.beginPath(); ctx.ellipse(x, Math.round(yy), rr, rr * 0.35, 0, 0, TAU); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 2, y - 30, 4, 28); ctx.fillStyle = '#e8f4ff'; ctx.fillRect(x - 1, y - 30, 2, 26); // 바닥에 꽂힌 창 자루
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 3, y - 31, 6, 2); ctx.fillStyle = '#7ac8ff'; ctx.fillRect(x - 1, y - 35, 2, 4);
    ctx.restore();
  }
}
// 보스판 롱고미니아드: 같은 모양, 대상은 플레이어. 날아가는 동안 착탄 지점 예고 → 끌어당김·지속 피해·나선 탄막 → 붕괴 폭발
class BossRhongoTower extends RhongoTower {
  constructor(boss, tx, ty, P) {
    super({ x: boss.x, y: boss.y + 6, mods: {} }, tx, ty, P); this.boss = boss; this.FLY = 0.75; this.end = this.FLY + P.duration; this.a = 0; this.timer = 0;
  }
  update(dt, world) {
    const P = this.T, e = this.boss, fx = world.effects; this.t += dt;
    if (!e.alive) { this.alive = false; return; }
    const hitIn = (r, dmg) => world.eachTarget((q) => { if (Math.hypot(q.x - this.x, q.y - this.y) < r + q.half) world.damagePlayer(dmg); }); // 멀티: 범위 안의 모두
    if (this.t < this.FLY) return;
    if (!this.landed) { this.landed = true; this.next = P.tick;
      hitIn(P.impact, Math.round(e.damage * 2.5));
      fx.skyBeam(this.x, this.y, '#ffffff', 0, 18); fx.rays(this.x, this.y, P.color, 20, 120, 0.8); fx.ring(this.x, this.y, P.radius, P.color);
      world.addShake(0.45, 7); world.screenFlash = 0.25; world.flashColor = '210,235,255'; SFX.play('excal'); }
    if (this.t >= this.end) { this.alive = false; // 붕괴: 반경 안이면 치명적
      hitIn(P.radius, Math.round(e.damage * 3.5));
      for (let i = 0; i < 36; i++) world.enemyShoot(this.x, this.y, i * TAU / 36, e.def.bulletSpeed, e.damage, P.color, 4);
      fx.rays(this.x, this.y, '#ffffff', 24, P.radius * 2, 0.9); fx.ring(this.x, this.y, P.radius, '#ffffff'); fx.ring(this.x, this.y, P.radius * 1.3, P.color);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx.skyBeam(this.x + Math.cos(a) * P.radius * 0.6, this.y + Math.sin(a) * P.radius * 0.4, '#ffffff', i * 0.03, 6); }
      world.addShake(0.6, 9); world.screenFlash = 0.35; world.flashColor = '220,240,255'; SFX.play('explode'); return; }
    world.eachTarget((q) => { if (q.state === 'DASH') return; const dx = this.x - q.x, dy = this.y - q.y, d = Math.hypot(dx, dy); if (d > 6 && d < P.radius * 1.8) moveAndCollide(q, dx / d * P.pull * dt, dy / d * P.pull * dt, world.map); });
    this.next -= dt; if (this.next <= 0) { this.next += P.tick; hitIn(P.radius * 0.45, Math.round(e.damage * 0.6)); }
    this.timer -= dt; this.a += P.spin * dt;
    while (this.timer <= 0) { for (let i = 0; i < P.arms; i++) world.enemyShoot(this.x, this.y, this.a + i * TAU / P.arms, e.def.bulletSpeed * 0.7, e.damage, P.color, 3); this.timer += P.interval; }
    if (Math.random() < 0.9) { const a = Math.random() * TAU, d = P.radius * (0.7 + Math.random() * 0.4);
      fx.part(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d * 0.6, -Math.cos(a) * d * 1.6, -Math.sin(a) * d, { color: P.color, life: 0.5, size: 1.5, size2: 0, drag: 0, add: true }); }
  }
  render(ctx) {
    if (!this.landed) { // 착탄 예고: 좁혀 드는 붉은 원 + 붕괴 범위
      const k = this.t / this.FLY; ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1, 0.6);
      ctx.globalAlpha = 0.25; ctx.fillStyle = '#ff4a5a'; ctx.beginPath(); ctx.arc(0, 0, this.T.impact, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ff6a6a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, this.T.impact * (1.6 - 0.6 * k), 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.5; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(0, 0, this.T.radius, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore(); ctx.lineWidth = 1; return;
    }
    super.render(ctx);
    const left = this.end - this.t; if (left < 1.2) { ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1, 0.6); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(this.t * 30); ctx.strokeStyle = '#ff4a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, this.T.radius, 0, TAU); ctx.stroke(); ctx.restore(); ctx.lineWidth = 1; } // 붕괴 직전 경고
  }
}
// 게이볼그: 대상을 끝까지 쫓아가는 붉은 창 (벽 무시, 빗나가지 않음). 대상이 없으면 조준 방향으로 날아가 끝에서 터짐
// 오리온의 활 — 별의 화살비: 바닥에 오리온자리 문양, 하늘에서 별빛 화살이 쏟아짐 (적이 있으면 60%는 적을 노림) → 끝에 일곱 별이 차례로 떠올라 폭발
const ORION_STARS = [[-0.42, -0.62], [0.5, -0.5], [-0.12, -0.02], [0.02, 0.04], [0.16, 0.1], [-0.48, 0.64], [0.44, 0.58]]; // 베텔게우스·벨라트릭스·삼태성·사이프·리겔 (반지름 비율)
class OrionVolley {
  constructor(x, y, T, owner) { this.x = x; this.y = y; this.T = T; this.owner = owner; this.t = 0; this.next = 0.25; this.alive = true; this.arrows = []; this.fired = false; this.r = T.radius; }
  update(dt, world) {
    const T = this.T, p = this.owner; this.t += dt; this.next -= dt;
    for (const a of this.arrows) a.t += dt; this.arrows = this.arrows.filter((a) => a.t < 0.45);
    while (this.t < 0.25 + T.duration && this.next <= 0) { this.next += T.every; // 화살 한 대
      const inside = world.enemies.filter((e) => e.targetable && Math.hypot(e.x - this.x, (e.y - this.y) / 0.7) < this.r);
      let tx, ty; if (inside.length && Math.random() < 0.6) { const e = inside[randInt(0, inside.length - 1)]; tx = e.x + randInt(-6, 6); ty = e.y + randInt(-4, 4); }
      else { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * this.r; tx = this.x + Math.cos(a) * d; ty = this.y + Math.sin(a) * d * 0.7; }
      this.arrows.push({ x: tx, y: ty, t: 0, hit: false, sx: randInt(-30, 30) }); }
    for (const a of this.arrows) if (!a.hit && a.t >= 0.12) { a.hit = true; // 꽂힘
      for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - a.x, e.y - a.y) < T.arrowR + e.radius) world.damageEnemy(e, { damage: T.arrowDmg * world.scale.hp, mods: p.mods, knockback: 1, treasure: true }, 0, 1, { quiet: true });
      world.effects.ring(a.x, a.y, 8, '#cfeaff'); for (let i = 0; i < 4; i++) { const q = Math.random() * TAU; world.effects.part(a.x, a.y, Math.cos(q) * 50, Math.sin(q) * 30 - 20, { color: i % 2 ? '#ffffff' : '#9fd8ff', life: 0.3, size: 1.5, size2: 0, drag: 3, add: true }); } }
    const endT = 0.25 + T.duration;
    if (!this.fired && this.t >= endT + 0.5) { this.fired = true; // 일곱 별 폭발
      ORION_STARS.forEach(([ox, oy], i) => { const sx = this.x + ox * this.r, sy = this.y + oy * this.r * 0.7;
        world.explodeAt(sx, sy, T.starR, { color: '#cfeaff', hurtEnemies: true, src: { damage: T.starDmg * world.scale.hp, mods: p.mods, knockback: 6, treasure: true } }); world.effects.skyBeam(sx, sy, '#ffffff', i * 0.03, 4); });
      world.screenFlash = Math.max(world.screenFlash || 0, 0.25); world.flashColor = '200,230,255'; if (world.addShake) world.addShake(0.3, 5); SFX.play('excal', 0.4); }
    if (this.t > endT + 1.1) this.alive = false;
  }
  render(ctx) {
    const T = this.t, endT = 0.25 + this.T.duration, k = Math.min(1, T / 0.3), fade = T < endT + 0.5 ? 1 : Math.max(0, 1 - (T - endT - 0.5) / 0.6);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.save(); ctx.translate(Math.round(this.x), Math.round(this.y)); ctx.scale(1, 0.7); const R = this.r * k; // 바닥: 별자리 원
    ctx.globalAlpha = 0.12 * fade; ctx.fillStyle = '#4a7ac8'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.8 * fade; ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.arc(0, 0, R * 0.86, T * 0.5, T * 0.5 + TAU); ctx.stroke(); ctx.setLineDash([]);
    const S = ORION_STARS.map(([ox, oy]) => [ox * R, oy * R]), link = [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1]]; // 별자리 선
    ctx.globalAlpha = 0.55 * fade; ctx.strokeStyle = '#cfeaff'; ctx.beginPath(); for (const [a, b] of link) { ctx.moveTo(S[a][0], S[a][1]); ctx.lineTo(S[b][0], S[b][1]); } ctx.stroke();
    const charge = Math.max(0, Math.min(1, (T - endT) / 0.5)); for (const [sx, sy] of S) { ctx.globalAlpha = (0.6 + 0.4 * Math.sin(T * 7 + sx)) * fade; ctx.fillStyle = '#ffffff'; const z = 1.5 + charge * 3; ctx.fillRect(Math.round(sx - z), Math.round(sy) - 0.5, Math.round(z * 2), 1.5); ctx.fillRect(Math.round(sx) - 0.5, Math.round(sy - z), 1.5, Math.round(z * 2)); }
    ctx.restore();
    for (const a of this.arrows) { const u = Math.min(1, a.t / 0.12), x0 = a.x + a.sx, y0 = a.y - 150, x = x0 + (a.x - x0) * u, y = y0 + (a.y - y0) * u; // 떨어지는 별빛 화살
      if (a.t < 0.12) { ctx.globalAlpha = 0.9; ctx.strokeStyle = '#cfeaff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - (a.x - x0) * 0.18, y - (a.y - y0) * 0.18); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); }
      else { ctx.globalAlpha = Math.max(0, 1 - (a.t - 0.12) / 0.33) * 0.8; ctx.fillStyle = '#9fd8ff'; ctx.fillRect(Math.round(a.x) - 1, Math.round(a.y) - 5, 1, 6); } }
    ctx.restore(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
  }
}
// 아리아드네의 실: 묶어 둔 자리(실타래)에서 주인까지 붉은 실이 이어짐 — 시간이 다 되면 풀리고 보구는 재사용 대기
class AriadneThread {
  constructor(owner, T, world) { this.owner = owner; this.T = T; this.x = owner.x; this.y = owner.y; this.t = 0; this.alive = true; }
  update(dt, world) { this.t += dt; if (this.owner.state === 'DEAD') { this.alive = false; return; }
    if (this.t >= this.T.keep) { this.alive = false; this.owner.treasureCharge = 0; /* 실이 풀리면 게이지 소모 */ world.effects.text(this.x, this.y - 14, '실이 풀렸다', '#ffb0b8'); } }
  render(ctx) { const p = this.owner, left = 1 - this.t / this.T.keep, blink = left < 0.25 && Math.sin(this.t * 14) > 0;
    ctx.save(); ctx.globalAlpha = blink ? 0.35 : 0.85; ctx.strokeStyle = '#ff6a7a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(this.x, this.y - 3);
    const mx = (this.x + p.x) / 2, my = (this.y + p.y) / 2 + 10 + Math.sin(this.t * 3) * 3; ctx.quadraticCurveTo(mx, my, p.x, p.y - 3); ctx.stroke(); // 늘어진 실
    tfxLabyrinth(ctx, this.x, this.y, 20, '#ff6a7a', blink ? 0.25 : 0.55, this.t); // 실을 묶은 자리의 미궁 문양
    ctx.globalAlpha = 1; ctx.fillStyle = '#c03a4a'; ctx.beginPath(); ctx.arc(this.x, this.y - 3, 3.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff9aa8'; ctx.fillRect(Math.round(this.x) - 2, Math.round(this.y) - 5, 2, 1); ctx.fillRect(Math.round(this.x), Math.round(this.y) - 3, 2, 1); // 실타래
    ctx.strokeStyle = '#ff6a7a'; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(this.x, this.y - 3, 7, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke(); // 남은 시간
    ctx.restore(); }
}
// 발뭉: 앞으로 날아가는 커다란 황혼빛 초승달 검기 — 지나가는 길의 적을 한 번씩 벰 (dragonMult: 보스·거대한 적 추가 피해)
class BalmungWave {
  constructor(owner, ang, T) { this.owner = owner; this.T = T; this.ang = ang; this.ox = owner.x; this.oy = owner.y - 4; this.d = 0; this.x = this.ox; this.y = this.oy; this.alive = true; this.hit = new Set(); this.t = 0; }
  update(dt, world) { const T = this.T; this.t += dt; this.d += T.speed * dt; const ux = Math.cos(this.ang), uy = Math.sin(this.ang); this.x = this.ox + ux * this.d; this.y = this.oy + uy * this.d;
    for (const e of world.enemies) { if (!e.targetable || this.hit.has(e)) continue; const ex = e.x - this.ox, ey = e.y - this.oy, along = ex * ux + ey * uy, side = Math.abs(ex * uy - ey * ux);
      if (along < this.d + 6 && along > this.d - 26 && side < T.width + e.radius) { this.hit.add(e); world.damageEnemy(e, { damage: T.damage * world.scale.hp, mods: this.owner.mods, knockback: 10, treasure: true, dragonMult: T.dragon }, ux, uy); world.effects.burst(e.x, e.y, '#ffc860', 8); } }
    for (let i = 0; i < 3; i++) { const s = (Math.random() - 0.5) * 2 * T.width; world.effects.part(this.x - uy * s, this.y + ux * s, -ux * 40, -uy * 40, { color: Math.random() < 0.5 ? '#ffc860' : '#ff8a4a', life: 0.4, size: 2, size2: 0, drag: 2, add: true }); }
    if (this.d >= T.reach) { this.alive = false; world.effects.ring(this.x, this.y, 30, '#ffc860'); } }
  render(ctx) { const T = this.T, k = Math.min(1, this.t / 0.08), fade = Math.min(1, (T.reach - this.d) / 60), ux = Math.cos(this.ang), uy = Math.sin(this.ang); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let j = 3; j >= 0; j--) { const back = j * 16, sc = 1.5 - j * 0.12, al = j ? 0.22 / j : 1; ctx.save(); ctx.translate(this.x - ux * back, this.y - uy * back); ctx.rotate(this.ang); // [사용자 요청] 더 크게 + 잔상 셋
      for (const [w, c, a] of [[T.width * 1.25 * sc, '#ff6a3a', 0.35], [T.width * sc, '#ffc860', 0.7], [T.width * 0.7 * sc, '#fff4d0', 0.95]]) { ctx.globalAlpha = a * k * fade * al; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.45, w, 0, -Math.PI / 2, Math.PI / 2); ctx.ellipse(-w * 0.25, 0, w * 0.32, w * 0.85, 0, Math.PI / 2, -Math.PI / 2, true); ctx.fill(); }
      if (!j) { ctx.globalAlpha = k * fade; ctx.fillStyle = '#ffffff'; for (let i = -3; i <= 3; i++) ctx.fillRect(Math.round(T.width * 0.5 * Math.cos(i * 0.4)), Math.round(i * T.width * 0.4) - 1, 2, 2); } // 날 끝의 용비늘 반짝임
      ctx.restore(); }
    ctx.restore(); ctx.globalAlpha = 1; }
}
// 쌍룡검 (이순신): 조준 방향으로 좌우를 번갈아 베는 연속 베기 → 마지막에 두 갈래 물결 검기 (Projectile wave)
class TwinDragonCombo {
  constructor(owner, ang, T) { this.owner = owner; this.ang = ang; this.T = T; this.n = 0; this.next = 0; this.alive = true; this.x = owner.x; this.y = owner.y; }
  update(dt, world) { const p = this.owner, T = this.T; this.x = p.x; this.y = p.y; if (p.state === 'DEAD') { this.alive = false; return; } this.next -= dt;
    while (this.next <= 0 && this.n < T.hits) { this.next += T.every; const side = this.n % 2 ? 1 : -1, a = this.ang + side * 0.25; this.n++;
      for (const e of world.enemies) { if (!e.targetable) continue; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy); if (d - e.radius > T.reach || (d > 8 && angleDiff(Math.atan2(dy, dx), a) > T.arc / 2)) continue;
        world.damageEnemy(e, { damage: T.damage * world.scale.hp, mods: p.mods, knockback: 3, treasure: true }, dx / (d || 1), dy / (d || 1)); }
      world.effects.slash(p.x, p.y - 2, a, T.reach, T.arc, side > 0 ? '#7ac8ff' : '#e8f4ff'); world.effects.slash(p.x, p.y - 2, a, T.reach * 0.7, T.arc * 0.8, '#ffffff'); SFX.play('melee', 0.05); world.zones.push(new TreasureFx('crescent', p, { ang: a, T, color: side > 0 ? '#7ac8ff' : '#e8f4ff' }));
      if (this.n === T.hits) { for (const s of [-0.18, 0.18]) { const b = this.ang + s; world.projectiles.push(new Projectile({ x: p.x, y: p.y, dx: Math.cos(b), dy: Math.sin(b), speed: 300, range: 220, damage: T.waveDmg * world.scale.hp, pierce: 99, knockback: 6, mods: p.mods, color: '#7ac8ff', size: 4, wave: true, treasure: true })); }
        world.effects.ring(p.x, p.y, 28, '#7ac8ff'); world.addShake && world.addShake(0.2, 4); world.zones.push(new TreasureFx('twindragon', p, { x: p.x, y: p.y, ang: this.ang, T })); this.alive = false; } } }
  render() {}
}
// [사용자 요청] 잔 다르크의 깃발 그림 (보구·시련·라 이르 공통) — 군대를 이끄는 군기(스탠더드)처럼 깃발 면이 아주 길고 끝으로 갈수록 가늘어지는 제비꼬리
//  drawStandardFly: 깃대 오른쪽에 매단 긴 깃발 면 (x0: 깃대에 붙는 x, f0: 위쪽 y, L: 길이, H0→H1: 깃대 쪽→끝 높이, nt: 제비꼬리 길이, amp: 끝의 출렁임)
function drawStandardFly(ctx, x0, f0, t, L, H0, H1, nt, amp, lis) {
  const OL = '#241810', col = [];
  for (let i = 0; i < L; i++) { const u = i / (L - 1), ph = t * 5.5 - i * 0.26, wv = Math.sin(ph) * amp * u * u + Math.sin(t * 3.1 - i * 0.11) * amp * 0.35 * u, h = Math.max(2, Math.round(H0 + (H1 - H0) * u)), ty = Math.round(f0 + wv + (H0 - h) * 0.35), n = i > L - nt - 1 ? Math.round((i - (L - nt - 1)) / nt * (h * 0.45)) : 0; col.push({ ty, h, n, sh: Math.cos(ph) }); }
  const seg = (X, c, fill) => { const top = c.h >> 1; if (c.n) { fill(X, c.ty, top - c.n); fill(X, c.ty + top + c.n, c.h - top - c.n); } else fill(X, c.ty, c.h); };
  ctx.fillStyle = OL; col.forEach((c, i) => seg(x0 + i, c, (X, y, h) => h > 0 && ctx.fillRect(X, y - 1, 1, h + 2))); { const c = col[L - 1]; seg(x0 + L, c, (X, y, h) => h > 0 && ctx.fillRect(X, y, 1, h)); }
  col.forEach((c, i) => { const X = x0 + i; ctx.fillStyle = c.sh > 0.35 ? '#ffffff' : c.sh < -0.35 ? '#d6ceb4' : '#f2ecd8'; seg(X, c, (X2, y, h) => h > 0 && ctx.fillRect(X2, y, 1, h));
    ctx.fillStyle = i % 2 ? '#ffd84a' : '#c8901a'; seg(X, c, (X2, y, h) => { if (h > 0) { ctx.fillRect(X2, y, 1, 1); ctx.fillRect(X2, y + h - 1, 1, 1); } }); }); // 금빛 술
  for (const [i, big] of lis) { const c = col[i]; if (!c) continue; const X = x0 + i;
    if (big) { const Y = c.ty + (c.h >> 1) - 4, M = ['...y...', '..yyy..', '..yoy..', 'y.yyy.y', 'yy.y.yy', '.yyoyy.', '...y...', '..y.y..']; // 백합(플뢰르 드 리스)
      for (let r = 0; r < 8; r++) for (let q = 0; q < 7; q++) { const ch = M[r][q]; if (ch === '.') continue; ctx.fillStyle = ch === 'o' ? '#c8901a' : '#ffd84a'; ctx.fillRect(X - 3 + q, Y + r, 1, 1); } }
    else { const Y = c.ty + (c.h >> 1) - 1; ctx.fillStyle = '#ffd84a'; ctx.fillRect(X, Y, 1, 3); ctx.fillRect(X - 1, Y + 1, 3, 1); } }
}
function drawJeanneStandard(ctx, x, y, t, k = 1) {
  ctx.save(); ctx.globalAlpha *= k; const OL = '#241810';
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 2, 9, 3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = OL; ctx.fillRect(x - 1, y - 47, 5, 50); ctx.fillStyle = '#7a4e26'; ctx.fillRect(x, y - 47, 3, 49); ctx.fillStyle = '#b07a42'; ctx.fillRect(x, y - 47, 1, 49); // 깃대 (외곽선·밝은 면)
  ctx.fillStyle = '#5a3a1a'; for (let j = y - 42; j < y - 2; j += 7) ctx.fillRect(x + 2, j, 1, 3); // 나뭇결
  ctx.fillStyle = '#8a94a4'; ctx.fillRect(x, y + 1, 3, 2); ctx.fillStyle = '#c8d0dc'; ctx.fillRect(x + 1, y + 3, 1, 1); // 쇠 물미
  for (const fy of [y - 9, y - 28]) { ctx.fillStyle = OL; ctx.fillRect(x - 2, fy - 1, 7, 4); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 1, fy, 5, 1); ctx.fillStyle = '#c8901a'; ctx.fillRect(x - 1, fy + 1, 5, 1); } // 금빛 고리
  const fx = x + 1, top = y - 48; // 금빛 백합 창끝
  ctx.fillStyle = OL; ctx.fillRect(fx - 5, top - 1, 11, 3); ctx.fillRect(fx - 2, top - 11, 5, 11); ctx.fillRect(fx - 5, top - 7, 3, 6); ctx.fillRect(fx + 3, top - 7, 3, 6);
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(fx - 4, top, 9, 1); ctx.fillRect(fx - 1, top - 9, 3, 9); ctx.fillRect(fx, top - 10, 1, 1); ctx.fillRect(fx - 4, top - 6, 1, 4); ctx.fillRect(fx + 4, top - 6, 1, 4); ctx.fillRect(fx - 3, top - 3, 1, 1); ctx.fillRect(fx + 3, top - 3, 1, 1);
  ctx.fillStyle = '#c8901a'; ctx.fillRect(fx + 1, top - 8, 1, 7); ctx.fillStyle = '#fff8d0'; ctx.fillRect(fx - 1, top - 8, 1, 4);
  drawStandardFly(ctx, x + 3, y - 45, t, 52, 19, 7, 14, 4.5, [[9, true], [3, false], [17, false], [24, false], [31, false]]); // 길이 52 · 깃대 쪽 19 → 끝 7 · 제비꼬리 14
  ctx.restore();
}
// 등에 메는 작은 깃발 (시련 중 들고 다니는 것) — 줄이지 않고 원래 크기 도트로 따로 그림: 가는 깃대 + 작은 창끝 + 긴 제비꼬리
function drawJeanneStandardSmall(ctx, x, y, t, k = 1) {
  ctx.save(); ctx.globalAlpha *= k; const OL = '#241810';
  ctx.fillStyle = OL; ctx.fillRect(x - 1, y - 31, 4, 33); ctx.fillStyle = '#7a4e26'; ctx.fillRect(x, y - 31, 2, 32); ctx.fillStyle = '#b07a42'; ctx.fillRect(x, y - 31, 1, 32); // 깃대
  ctx.fillStyle = OL; ctx.fillRect(x - 2, y - 18, 6, 3); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 1, y - 17, 4, 1); // 금빛 고리
  ctx.fillStyle = OL; ctx.fillRect(x - 1, y - 37, 4, 7); ctx.fillRect(x - 3, y - 34, 8, 3); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x, y - 36, 2, 6); ctx.fillRect(x - 2, y - 33, 6, 1); ctx.fillStyle = '#fff8d0'; ctx.fillRect(x, y - 35, 1, 2); // 작은 창끝
  drawStandardFly(ctx, x + 2, y - 30, t, 30, 10, 4, 9, 3, [[5, false], [13, false]]); // 길이 30 · 10 → 4
  ctx.restore();
}
// 잔 다르크의 깃발: 꽂은 자리에 펄럭이는 깃발 + 금빛 둘레 — 주인이 둘레 안에 있으면 flagT를 채워 공격력·방어·회복
class JeanneBanner {
  constructor(owner, T) { this.owner = owner; this.T = T; this.x = owner.x; this.y = owner.y; this.t = 0; this.alive = true; }
  update(dt, world) { const p = this.owner, T = this.T; this.t += dt; if (this.t >= T.life || p.state === 'DEAD') { this.alive = false; return; }
    if (Math.hypot(p.x - this.x, (p.y - this.y) / 0.7) < T.r) { p.flagT = 0.2; p.flagAtk = T.atk; p.flagGuard = T.guard; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * T.regen * dt);
      if (Math.random() < 0.15) world.effects.part(p.x + randInt(-6, 6), p.y, 0, -30, { color: '#ffe9a0', life: 0.6, size: 1.5, size2: 0, drag: 1, add: true }); }
    if (Math.random() < 0.3) { const a = Math.random() * TAU; world.effects.part(this.x + Math.cos(a) * T.r, this.y + Math.sin(a) * T.r * 0.7, 0, -20, { color: '#fff4c0', life: 0.5, size: 1.5, size2: 0, drag: 1, add: true }); } }
  render(ctx) { const T = this.T, k = Math.min(1, this.t / 0.3, (T.life - this.t) / 0.5), x = Math.round(this.x), y = Math.round(this.y), w = Math.sin(this.t * 6);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, 0.7); ctx.globalAlpha = 0.1 * k; ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(0, 0, T.r, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.7 * k; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, T.r, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(0, 0, T.r * 0.85, -this.t, -this.t + TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    drawJeanneStandard(ctx, x, y, this.t, k);
  }
}
// 아론다이트: 호수의 검 상태 — 주인 발밑 물결 고리, 공격(마우스) 중이면 every초마다 조준 방향으로 푸른 검기
class ArondightAura {
  constructor(owner, T) { this.owner = owner; this.T = T; this.x = owner.x; this.y = owner.y; this.t = 0; this.next = 0; this.alive = true; }
  update(dt, world) { const p = this.owner, T = this.T; this.t += dt; this.next -= dt; this.x = p.x; this.y = p.y; if (this.t >= T.duration || p.state === 'DEAD' || !(p.lakeT > 0)) { this.alive = false; return; }
    const attacking = p === world.player && world.input && world.input.mouse.down;
    if (attacking && this.next <= 0) { this.next = T.every; const a = Math.atan2(p.aim.y, p.aim.x);
      world.projectiles.push(new Projectile({ x: p.x, y: p.y, dx: Math.cos(a), dy: Math.sin(a), speed: 300, range: 180, damage: T.waveDmg * world.scale.hp, pierce: 99, knockback: 3, mods: p.mods, color: '#6ac8ff', size: 3, wave: true, treasure: true, owner: p })); }
    if (Math.random() < 0.4) world.effects.part(p.x + randInt(-8, 8), p.y + 4, 0, -16, { color: '#9ad8ff', life: 0.5, size: 1.5, size2: 0, drag: 1, add: true }); }
  render(ctx) { const k = Math.min(1, this.t / 0.2, (this.T.duration - this.t) / 0.4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(Math.round(this.x), Math.round(this.y) + 5); ctx.scale(1, 0.4);
    for (let i = 0; i < 3; i++) { const u = (this.t * 0.8 + i / 3) % 1; ctx.globalAlpha = (1 - u) * 0.7 * k; ctx.strokeStyle = i ? '#6ac8ff' : '#e0f4ff'; ctx.beginPath(); ctx.arc(0, 0, 8 + u * 22, 0, TAU); ctx.stroke(); } // 호수의 물결
    ctx.restore(); ctx.globalAlpha = 1; }
}
// 브라흐마스트라: 주인에게 빛이 모임(charge) → 일직선으로 궁극의 화살 (관통 피해) → 끝에서 거대 폭발
class BrahmastraShot {
  constructor(owner, ang, T) { this.owner = owner; this.ang = ang; this.T = T; this.t = 0; this.alive = true; this.fired = false; this.x = owner.x; this.y = owner.y; owner.castLock = T.charge; }
  update(dt, world) { const p = this.owner, T = this.T; this.t += dt; if (p.state === 'DEAD') { this.alive = false; return; }
    if (!this.fired) { this.x = p.x; this.y = p.y; const a = Math.atan2(p.aim.y, p.aim.x); if (p === world.player) this.ang = a; // 모으는 동안 조준 따라감
      for (let i = 0; i < 3; i++) { const q = Math.random() * TAU, d = 40 + Math.random() * 30; world.effects.part(p.x + Math.cos(q) * d, p.y + Math.sin(q) * d * 0.7, -Math.cos(q) * d * 2.2, -Math.sin(q) * d * 1.6, { color: Math.random() < 0.5 ? '#ffd84a' : '#ff8a3a', life: 0.4, size: 2, size2: 0, drag: 0.5, add: true }); } }
    if (!this.fired && this.t >= T.charge) { this.fired = true; this.fx = this.t; const ux = Math.cos(this.ang), uy = Math.sin(this.ang);
      let L = T.reach; for (let d = 8; d < T.reach; d += 6) if (world.map.isSolidAt(p.x + ux * d, p.y + uy * d)) { L = d; break; } /* 벽에 닿으면 거기서 폭발 */ this.L = L; this.sx = p.x; this.sy = p.y - 4;
      for (const e of world.enemies) { if (!e.targetable) continue; const ex = e.x - p.x, ey = e.y - p.y, along = ex * ux + ey * uy, side = Math.abs(ex * uy - ey * ux);
        if (along > 0 && along < L + 8 && side < T.width + e.radius) world.damageEnemy(e, { damage: T.lineDmg * world.scale.hp, mods: p.mods, knockback: 8, treasure: true }, ux, uy); }
      const bx = p.x + ux * L, by = p.y + uy * L; world.explodeAt(bx, by, T.blastR, { color: '#ffb84a', hurtEnemies: true, src: { damage: T.blast * world.scale.hp, mods: p.mods, knockback: 14, treasure: true } });
      world.effects.explosion(bx, by, T.blastR, '#ffd84a'); world.effects.ring(bx, by, T.blastR * 1.2, '#ffffff'); world.effects.rays(bx, by, '#ffb84a', 22, T.blastR + 40, 0.9); world.effects.skyBeam(bx, by, '#ffffff', 0, 18);
      world.screenFlash = Math.max(world.screenFlash || 0, 0.45); world.flashColor = '255,210,140'; if (world.addShake) world.addShake(0.5, 8); SFX.play('excal', 0.3); }
    if (this.fired && this.t > this.fx + 0.5) this.alive = false; }
  render(ctx) { const T = this.T; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (!this.fired) { const k = Math.min(1, this.t / T.charge); ctx.save(); ctx.translate(this.x, this.y - 6); // [사용자 요청] 모으는 동안 등 뒤에 태양 만다라가 피어남
        const R = 14 + k * 22; ctx.globalAlpha = 0.35 * k; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.4); g.addColorStop(0, '#fff4c0'); g.addColorStop(0.5, '#ffb84a'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.4, 0, TAU); ctx.fill();
        ctx.globalAlpha = 0.85 * k; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 1; for (let i = 0; i < 12; i++) { const q = this.t * 1.5 + i / 12 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(q) * R * 0.5, Math.sin(q) * R * 0.5); ctx.lineTo(Math.cos(q + 0.13) * R, Math.sin(q + 0.13) * R); ctx.lineTo(Math.cos(q + 0.26) * R * 0.5, Math.sin(q + 0.26) * R * 0.5); ctx.stroke(); } // 연꽃잎 같은 빛살
        ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, R * 0.45, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#ff8a3a'; ctx.beginPath(); ctx.arc(0, 0, R * 1.05, -this.t * 2, -this.t * 2 + TAU * 0.8); ctx.stroke(); ctx.restore();
      ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(this.x, this.y - 4, 30 * (1 - k) + 8, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.35 * k; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(this.x, this.y - 4); ctx.lineTo(this.x + Math.cos(this.ang) * T.reach, this.y - 4 + Math.sin(this.ang) * T.reach); ctx.stroke(); ctx.setLineDash([]); } // 조준선
    else { const u = (this.t - this.fx) / 0.5, ex = this.sx + Math.cos(this.ang) * this.L, ey = this.sy + Math.sin(this.ang) * this.L;
      for (const [w, c, a] of [[10, '#ff8a3a', 0.5], [5, '#ffd84a', 0.8], [2, '#ffffff', 1]]) { ctx.globalAlpha = a * (1 - u); ctx.strokeStyle = c; ctx.lineWidth = w * (1 - u * 0.5); ctx.beginPath(); ctx.moveTo(this.sx, this.sy); ctx.lineTo(ex, ey); ctx.stroke(); } }
    ctx.restore(); ctx.lineWidth = 1; ctx.globalAlpha = 1; }
}
// 롱기누스의 창: 빠르게 날아가는 성창 — 지나간 적을 한 번씩 꿰뚫고 성흔(받는 피해 증가), 심층 보스의 보구 피해 감소 무시 (holy)
class LonginusSpear {
  constructor(owner, ang, T) { this.owner = owner; this.ang = ang; this.T = T; this.ox = owner.x; this.oy = owner.y - 4; this.d = 0; this.x = this.ox; this.y = this.oy; this.alive = true; this.hit = new Set(); this.t = 0; this.done = false; }
  update(dt, world) { const T = this.T; this.t += dt; const ux = Math.cos(this.ang), uy = Math.sin(this.ang);
    if (!this.done) { this.d += T.speed * dt; if (this.d >= T.reach || world.map.isSolidAt(this.ox + ux * this.d, this.oy + uy * this.d)) { this.done = true; this.endT = this.t; world.effects.burst(this.ox + ux * this.d, this.oy + uy * this.d, '#fff4c0', 14); world.effects.ring(this.ox + ux * this.d, this.oy + uy * this.d, 26, '#ffffff'); } }
    this.x = this.ox + ux * this.d; this.y = this.oy + uy * this.d;
    for (const e of world.enemies) { if (!e.targetable || this.hit.has(e)) continue; const ex = e.x - this.ox, ey = e.y - this.oy, along = ex * ux + ey * uy, side = Math.abs(ex * uy - ey * ux);
      if (along > 0 && along < this.d + 6 && side < T.width + e.radius) { this.hit.add(e); world.damageEnemy(e, { damage: T.damage * world.scale.hp, mods: this.owner.mods, knockback: 6, treasure: true, holy: true, mark: { mult: T.weak, dur: T.weakDur } }, ux, uy);
        world.effects.skyBeam(e.x, e.y, '#fff4c0', 0, 4); const cx = e.x, cy = e.y - e.radius - 6; world.effects.part(cx, cy, 0, -10, { color: '#ffd84a', life: 1, size: 3, size2: 0, drag: 2, add: true }); } } // 성흔
    if (this.done && this.t > this.endT + 0.35) this.alive = false; }
  render(ctx) { const ux = Math.cos(this.ang), uy = Math.sin(this.ang), fade = this.done ? Math.max(0, 1 - (this.t - this.endT) / 0.35) : 1; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 * fade; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.ox, this.oy); ctx.lineTo(this.x, this.y); ctx.stroke(); // 빛의 궤적
    ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(this.ox, this.oy); ctx.lineTo(this.x, this.y); ctx.stroke();
    if (!this.done) { ctx.globalAlpha = 1; ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.x - ux * 22, this.y - uy * 22); ctx.lineTo(this.x, this.y); ctx.stroke(); // 창대
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(this.x + ux * 8, this.y + uy * 8); ctx.lineTo(this.x - uy * 3, this.y + ux * 3); ctx.lineTo(this.x + uy * 3, this.y - ux * 3); ctx.closePath(); ctx.fill(); } // 창날
    ctx.restore(); ctx.lineWidth = 1; ctx.globalAlpha = 1; }
}
// 모세의 지팡이: 조준 방향의 길 양쪽에 물벽이 솟음 → 길 위 적을 양옆으로 휩쓸어 피해·감속 (0.35초에 한 번)
class MosesSea {
  constructor(owner, ang, T) { this.owner = owner; this.ang = ang; this.T = T; this.x = owner.x; this.y = owner.y; this.t = 0; this.alive = true; this.struck = false; }
  update(dt, world) { const T = this.T, ux = Math.cos(this.ang), uy = Math.sin(this.ang); this.t += dt;
    if (!this.struck && this.t >= 0.35) { this.struck = true;
      for (const e of world.enemies) { if (!e.targetable) continue; const ex = e.x - this.x, ey = e.y - this.y, along = ex * ux + ey * uy, side = ex * -uy + ey * ux;
        if (along > -10 && along < T.length && Math.abs(side) < T.half + e.radius) { const s = side >= 0 ? 1 : -1; world.damageEnemy(e, { damage: T.damage * world.scale.hp, mods: this.owner.mods, knockback: 22, treasure: true, status: { type: 'freeze', chance: 1, duration: T.slowDur, slow: 0.45 } }, -uy * s, ux * s); } }
      for (let i = 0; i < 40; i++) { const a = Math.random() * T.length, s = (Math.random() < 0.5 ? -1 : 1) * T.half; world.effects.part(this.x + ux * a - uy * s, this.y + uy * a + ux * s, -uy * s * 1.5, ux * s * 1.5 - 30, { color: Math.random() < 0.5 ? '#bfe8ff' : '#ffffff', life: 0.7, size: 2, size2: 0, drag: 2, grav: 100, add: true }); } // 물보라
      world.screenFlash = Math.max(world.screenFlash || 0, 0.15); world.flashColor = '160,210,255'; }
    if (!this.closed && this.t >= 1.9) { this.closed = true; // 갈라졌던 바다가 다시 덮침: 길 한가운데를 따라 물보라
      for (let i = 0; i < 50; i++) { const a = Math.random() * T.length; world.effects.part(this.x + ux * a, this.y + uy * a, randInt(-40, 40), -40 - Math.random() * 70, { color: Math.random() < 0.5 ? '#bfe8ff' : '#ffffff', life: 0.8, size: 2.5, size2: 0, drag: 1.5, grav: 180, add: true }); }
      if (world.addShake) world.addShake(0.25, 4); }
    if (this.t > 0.35 && this.t < 1.9 && Math.random() < 0.9) { const a = Math.random() * T.length, sd = Math.random() < 0.5 ? -1 : 1; world.effects.part(this.x + ux * a - uy * sd * T.half, this.y + uy * a + ux * sd * T.half - 30, randInt(-10, 10), -20 - Math.random() * 20, { color: '#e0f4ff', life: 0.5, size: 1.5, size2: 0, drag: 1, grav: 80, add: true }); } // 물벽 위로 튀는 물방울
    if (this.t > 2.5) this.alive = false; }
  wallH(i, n) { const T = this.T, t = this.t, rise = Math.min(1, Math.max(0, (t - 0.12 - i / n * 0.25) / 0.22)), fall = this.t > 1.9 ? Math.max(0, 1 - (this.t - 1.9) / 0.35) : 1; return 34 * rise * fall; } // 길을 따라 차례로 솟았다가 마지막에 무너짐
  drawWall(ctx, sd, alpha) { const T = this.T, ux = Math.cos(this.ang), uy = Math.sin(this.ang), n = Math.ceil(T.length / 5), t = this.t;
    for (let i = 0; i <= n; i++) { const d = i * 5, bx = this.x + ux * d - uy * sd * T.half, by = this.y + uy * d + ux * sd * T.half, H = this.wallH(i, n); if (H < 1) continue;
      const g = ctx.createLinearGradient(0, by, 0, by - H); g.addColorStop(0, 'rgba(20,60,130,0.9)'); g.addColorStop(0.6, 'rgba(50,120,200,0.85)'); g.addColorStop(1, 'rgba(150,210,255,0.9)'); // 물기둥: 아래는 깊은 바다색, 위로 갈수록 밝게
      ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fillRect(Math.round(bx) - 3, Math.round(by - H), 6, Math.round(H));
      const wob = Math.sin(d * 0.15 + t * 7) * 2; ctx.fillStyle = '#e8f8ff'; ctx.fillRect(Math.round(bx) - 3, Math.round(by - H + wob) - 2, 6, 3); // 물마루 거품
      if (i % 3 === 0) { ctx.fillStyle = 'rgba(200,235,255,0.6)'; ctx.fillRect(Math.round(bx) - 1, Math.round(by - H * (0.3 + 0.4 * ((i * 7 + Math.floor(t * 6)) % 5) / 5)), 1, 4); } } } // 물속을 흐르는 빛줄기
  render(ctx) { const T = this.T, t = this.t, ux = Math.cos(this.ang), uy = Math.sin(this.ang), open = Math.min(1, Math.max(0, (t - 0.1) / 0.3)), fade = t > 1.9 ? Math.max(0, 1 - (t - 1.9) / 0.4) : 1;
    ctx.save(); // 드러난 바닷속 길: 젖은 모래 + 물결무늬 + 조개
    const P = (d, sd) => [this.x + ux * d - uy * sd * T.half, this.y + uy * d + ux * sd * T.half];
    ctx.globalAlpha = 0.75 * open * fade; ctx.fillStyle = '#c8b080'; ctx.beginPath(); let q = P(0, -1); ctx.moveTo(q[0], q[1]); q = P(T.length, -1); ctx.lineTo(q[0], q[1]); q = P(T.length, 1); ctx.lineTo(q[0], q[1]); q = P(0, 1); ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a89060'; ctx.lineWidth = 1; for (let d = 12; d < T.length; d += 14) { const a = P(d, -0.8), b = P(d + 6, 0), c = P(d, 0.8); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]); ctx.stroke(); } // 모래 물결무늬
    for (let i = 0; i < 6; i++) { const [sx, sy] = P(30 + i * 45, ((i * 37) % 10) / 10 * 1.4 - 0.7); ctx.fillStyle = i % 2 ? '#f0d8c8' : '#e8b8a8'; ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 3, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(sx), Math.round(sy) - 1, 1, 1); } // 조개
    if (t < 0.5) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - t / 0.5; ctx.fillStyle = '#e0f4ff'; ctx.fillRect(Math.round(this.x) - 2, Math.round(this.y) - 120, 4, 120); ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(this.x, this.y, 10 + t * 60, (10 + t * 60) * 0.45, 0, 0, TAU); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; } // 지팡이로 땅을 친 빛기둥
    const far = (ux * 1 + 0) * 0, nearSide = uy * 0 + ux >= 0 ? 1 : -1; this.near = nearSide; // 화면 아래쪽(가까운) 물벽은 캐릭터 위에 반투명으로
    this.drawWall(ctx, -nearSide, 0.95); ctx.restore(); ctx.globalAlpha = 1; ctx.lineWidth = 1; }
  renderTop(ctx) { ctx.save(); this.drawWall(ctx, this.near || 1, 0.55); ctx.restore(); ctx.globalAlpha = 1; }
}
// 병마용: 흙으로 빚은 병사 — 창병은 다가가 찌르고, 궁수는 멀리서 쏨 (땅 위를 걸음)
class Terracotta {
  constructor(x, y, owner, T, kind) { this.x = x; this.y = y; this.owner = owner; this.T = T; this.kind = kind; this.half = 5; this.life = T.life; this.cd = 0.5 + Math.random() * 0.4; this.face = 1; this.t = 0; this.rise = 0; this.alive = true; this.atkT = 0; }
  update(dt, world) { this.t += dt; this.life -= dt; this.cd -= dt; this.atkT = Math.max(0, this.atkT - dt); this.rise = Math.min(1, this.t / 0.5);
    if (this.life <= 0 || this.owner.state === 'DEAD') { this.alive = false; for (let i = 0; i < 8; i++) world.effects.part(this.x, this.y, randInt(-40, 40), -randInt(10, 50), { color: '#a07850', life: 0.6, size: 2, size2: 1, drag: 2, grav: 140 }); return; }
    if (this.rise < 1) return; let best = null, bd = this.kind === 'archer' ? 240 : 200;
    for (const e of world.enemies) { if (!e.targetable || (e.def.dummy && world.mode !== 'lobby')) continue; const d = Math.hypot(e.x - this.x, e.y - this.y); if (d < bd) { bd = d; best = e; } }
    const want = this.kind === 'archer' ? 110 : (best ? best.radius + 12 : 14), tx = best ? best.x : this.owner.x, ty = best ? best.y : this.owner.y + 10;
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 1) this.face = dx > 0 ? 1 : -1;
    if (d > want + (best ? 0 : 20)) { const v = (this.kind === 'archer' ? 70 : 95) * dt; moveAndCollide(this, dx / d * v, dy / d * v, world.map); }
    if (best && this.cd <= 0) { const p = this.owner;
      if (this.kind === 'spear' && d < best.radius + 18) { this.cd = 0.8; this.atkT = 0.2; world.damageEnemy(best, { damage: this.T.spearDmg * world.scale.hp, mods: p.mods, knockback: 4, treasure: true }, dx / d, dy / d); world.effects.slash(this.x, this.y - 3, Math.atan2(dy, dx), 18, 0.5, '#e8c890'); }
      else if (this.kind === 'archer' && d < 240) { this.cd = 1.1; this.atkT = 0.2; world.projectiles.push(new Projectile({ x: this.x, y: this.y - 4, dx: dx / d, dy: dy / d, speed: 300, range: 260, damage: this.T.arrowDmg * world.scale.hp, pierce: 0, knockback: 2, mods: p.mods, color: '#e8c890', size: 2, arrow: true, treasure: true, owner: p })); } } }
  render(ctx) { if (this.life < 2 && Math.floor(this.life * 10) % 2 === 0) return; const x = Math.round(this.x), f = this.face, sink = Math.round((1 - this.rise) * 14), y = Math.round(this.y) + sink;
    ctx.save(); if (sink) { ctx.beginPath(); ctx.rect(x - 12, y - 30, 24, 30 - sink + 6); ctx.clip(); }
    const R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + dx * f - (f < 0 ? w - 1 : 0), y + dy, w, h); };
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 5, y + 5, 10, 2);
    R(-3, 1, 2, 5, '#7a5a3a'); R(1, 1, 2, 5, '#7a5a3a');                                         // 다리
    R(-4, -6, 8, 8, '#a07850'); R(-4, -6, 8, 1, '#c09870'); for (let i = 0; i < 3; i++) R(-3, -4 + i * 2, 6, 1, '#8a6440'); // 비늘 갑옷
    R(-3, -12, 6, 6, '#b08860'); R(-2, -10, 1, 1, '#4a3420'); R(1, -10, 1, 1, '#4a3420'); R(1, -14, 3, 2, '#8a6440');           // 머리·눈·상투
    if (this.kind === 'spear') { const ex = this.atkT > 0 ? 4 : 0; R(4 + ex, -16, 1, 20, '#6a4a2a'); R(4 + ex, -19, 1, 3, '#c8c8b0'); } // 창
    else { R(4, -10, 1, 10, '#6a4a2a'); R(5, -11, 1, 1, '#6a4a2a'); R(5, 0, 1, 1, '#6a4a2a'); R(3, -5, 3, 1, this.atkT > 0 ? '#e8c890' : '#8a6440'); } // 활
    ctx.restore(); }
}
class GaeBolgThrow {
  constructor(owner, tgt, T, aim) {
    this.owner = owner; this.tgt = tgt; this.T = T; this.x = owner.x; this.y = owner.y - 6; this.alive = true; this.t = 0; this.trail = [];
    const a = Math.atan2(aim.y - this.y, aim.x - this.x); this.ang = a; this.free = { x: this.x + Math.cos(a) * 260, y: this.y + Math.sin(a) * 260 };
    this.vx = Math.cos(a) * 200; this.vy = Math.sin(a) * 200 - 120; // 살짝 위로 던졌다가 휘어 꽂힘
  }
  update(dt, world) {
    this.t += dt; const tg = this.tgt && this.tgt.alive ? this.tgt : null, tx = tg ? tg.x : this.free.x, ty = tg ? tg.y : this.free.y;
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1, sp = 420 + this.t * 900, k = Math.min(1, dt * (6 + this.t * 20));
    this.vx += (dx / d * sp - this.vx) * k; this.vy += (dy / d * sp - this.vy) * k; this.ang = Math.atan2(this.vy, this.vx);
    this.trail.push({ x: this.x, y: this.y }); if (this.trail.length > 10) this.trail.shift();
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (Math.random() < 0.8) world.effects.part(this.x, this.y, 0, 0, { color: '#ff4a5a', life: 0.3, size: 2, size2: 0, drag: 1, add: true });
    if (d < 10 || this.t > 1.6) { this.alive = false; world.gaeBolgHit(this.owner, tg ? tg.x : this.x, tg ? tg.y : this.y, tg, this.T); }
  }
  render() {}
  renderTop(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    this.trail.forEach((p, i) => { ctx.fillStyle = `rgba(255,70,90,${i / this.trail.length * 0.5})`; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3); });
    ctx.globalCompositeOperation = 'source-over'; ctx.translate(Math.round(this.x), Math.round(this.y)); ctx.rotate(this.ang);
    ctx.fillStyle = OUTLINE; ctx.fillRect(-16, -2, 24, 4); ctx.fillStyle = '#8a1a2a'; ctx.fillRect(-15, -1, 20, 2);              // 붉은 창대
    ctx.fillStyle = '#ff4a5a'; ctx.beginPath(); ctx.moveTo(5, -4); ctx.lineTo(13, 0); ctx.lineTo(5, 4); ctx.fill();           // 창날
    ctx.fillStyle = '#ffb0b8'; ctx.fillRect(1, -3, 2, 1); ctx.fillRect(1, 2, 2, 1); ctx.fillRect(-4, -3, 2, 1); ctx.fillRect(-4, 2, 2, 1); // 거꾸로 난 가시
    ctx.restore();
  }
}
// 게이볼그 가시 폭발: 꿰뚫린 자리에서 사방으로 뻗는 붉은 가시
class ThornBurst {
  constructor(x, y, T) { this.x = x; this.y = y; this.T = T; this.t = 0; this.life = 0.55; this.alive = true; this.spikes = Array.from({ length: 24 }, (_, i) => ({ a: i / 24 * TAU + Math.random() * 0.2, l: T.thornR * (0.6 + Math.random() * 0.4) })); }
  update(dt) { this.t += dt; if (this.t >= this.life) this.alive = false; }
  render(ctx) {
    const g = Math.min(1, this.t / 0.12), k = Math.min(1, (this.life - this.t) / 0.25);
    ctx.save(); ctx.globalAlpha = k;
    for (const s of this.spikes) { const L = s.l * g, ex = this.x + Math.cos(s.a) * L, ey = this.y + Math.sin(s.a) * L * 0.7, nx = -Math.sin(s.a) * 2, ny = Math.cos(s.a) * 2;
      ctx.fillStyle = '#5a0a14'; ctx.beginPath(); ctx.moveTo(this.x + nx, this.y + ny); ctx.lineTo(ex, ey); ctx.lineTo(this.x - nx, this.y - ny); ctx.fill();
      ctx.fillStyle = '#ff4a5a'; ctx.beginPath(); ctx.moveTo(this.x + nx * 0.4, this.y + ny * 0.4); ctx.lineTo(ex, ey); ctx.lineTo(this.x - nx * 0.4, this.y - ny * 0.4); ctx.fill(); }
    ctx.restore();
  }
}
// 출혈: 맞은 적들에게 일정 시간 지속 피해
class BleedTicker {
  constructor(list, T, hpScale) { this.list = list; this.T = T; this.left = T.bleed; this.next = 0.5; this.dmg = T.bleedDps * 0.5 * hpScale; this.alive = true; this.x = 0; this.y = 0; }
  update(dt, world) {
    this.left -= dt; this.next -= dt; if (this.left <= 0) { this.alive = false; return; }
    for (const e of this.list) if (e.alive && Math.random() < 0.3) world.effects.part(e.x + randInt(-4, 4), e.y - 2, 0, 20, { color: '#c0202a', life: 0.4, size: 1.5, size2: 0, drag: 1 });
    if (this.next <= 0) { this.next += 0.5; for (const e of this.list) if (e.alive) world.dotDamage(e, this.dmg * world.treasureBossMult(e), '#ff4a5a'); } /* 심층 보스는 보구 피해 절반 */
  }
  render() {}
}
class Trap {
  constructor(x, y, def, mods) { this.x = x; this.y = y; this.def = def; this.D = def.trap; this.getMods = mods; this.t = 0; this.alive = true; this.snapT = -1; }
  update(dt, world) {
    this.t += dt;
    if (this.snapT >= 0) { this.snapT += dt; if (this.snapT > 0.4) this.alive = false; return; }
    if (this.t >= this.D.life) { this.alive = false; return; }
    if (this.t < 0.25) return; // 놓자마자는 무장 안 됨
    const hit = world.enemies.find((e) => e.targetable && !e.def.float && Math.hypot(e.x - this.x, e.y - this.y) < this.D.radius + e.radius);
    if (!hit) return;
    this.snapT = 0; const mods = this.getMods(), src = { damage: this.def.damage, mods, knockback: 0, status: this.def.status || null, chain: this.D.chain || null };
    world.damageEnemy(hit, src, 0, 0);
    for (const e of world.enemies) if (e.targetable && Math.hypot(e.x - this.x, e.y - this.y) < this.D.radius + e.radius) { if (e !== hit) world.damageEnemy(e, Object.assign({}, src, { chain: null, damage: src.damage * 0.5 }), 0, 0); if (e.alive) world.trapRoot(e, e.def.boss ? this.D.root * 0.5 : this.D.root); }
    world.effects.ring(this.x, this.y, this.D.radius + 6, this.D.chain ? '#fff27a' : '#ffffff'); world.effects.burst(this.x, this.y, this.D.chain ? '#fff27a' : '#c8c8d0', 10); world.addShake(0.08, 2); SFX.play(this.D.chain ? 'react' : 'heavy', 0.05);
  }
  render(ctx) { // 톱니 달린 덫 (물면 닫힘). 번개 덫은 금속 상자 + 코일
    const x = Math.round(this.x), y = Math.round(this.y), closed = this.snapT >= 0, blink = this.D.life - this.t < 3 && Math.floor(this.t * 6) % 2 === 0;
    if (blink) return;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 2, this.D.radius * 0.7, 3, 0, 0, TAU); ctx.fill();
    if (this.D.chain) { ctx.fillStyle = OUTLINE; ctx.fillRect(x - 6, y - 4, 12, 8); ctx.fillStyle = '#4a5a8a'; ctx.fillRect(x - 5, y - 3, 10, 6); ctx.fillStyle = '#fff27a'; ctx.fillRect(x - 1, y - 7, 2, 3); if (Math.floor(this.t * 8) % 3 === 0) { ctx.fillRect(x - 4, y - 8, 1, 2); ctx.fillRect(x + 3, y - 9, 1, 2); }
      ctx.strokeStyle = 'rgba(255,242,122,0.35)'; ctx.beginPath(); ctx.arc(x, y, this.D.radius, 0, TAU); ctx.stroke(); return; }
    const w = closed ? 3 : 7;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x - 8, y - w - 1, 16, w * 2 + 2); ctx.fillStyle = '#6a6a74'; ctx.fillRect(x - 7, y - 1, 14, 2); // 받침
    ctx.fillStyle = '#a8a8b4'; ctx.fillRect(x - 7, y - w, 14, 1); ctx.fillRect(x - 7, y + w - 1, 14, 1); // 양쪽 턱
    for (let i = -6; i <= 6; i += 3) { ctx.fillRect(x + i, y - w + 1, 1, 2); ctx.fillRect(x + i, y + w - 3, 1, 2); } // 톱니
    ctx.fillStyle = this.def.status && this.def.status.type === 'freeze' ? '#bfefff' : '#c8a050'; ctx.fillRect(x - 1, y - 1, 2, 2); // 발판 (서리 덫은 얼음빛)
    if (this.def.status && this.def.status.type === 'freeze') { ctx.strokeStyle = 'rgba(191,239,255,0.4)'; ctx.beginPath(); ctx.arc(x, y, this.D.radius, 0, TAU); ctx.stroke(); }
  }
}
