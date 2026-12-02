'use strict';
// ════════════════════════════════════════════
// 보구 전용 연출 (판정 없음 — 그림만): [사용자 요청] 얻기 어려운 만큼 보구마다 정성 들인 고유 연출
//  new TreasureFx(kind, owner, o) → zones에 넣음. render = 바닥층, renderTop = 캐릭터 위층
//  o: { x, y, ang, T, life, ... } — 위치를 안 주면 주인을 따라감
// ════════════════════════════════════════════
const TFX_LIFE = { invis: 6, reflect: 4, scabbard: 5, fleece: 1.9, gorgon: 1.15, threadTie: 1.2, threadPull: 0.7, durandal: 1.8, balmungCast: 0.55, guandao: 0.95, twindragon: 1.0, crescent: 0.28, lake: 1.5, muramasa: 10, terracotta: 1.3 };
class TreasureFx {
  constructor(kind, owner, o = {}) {
    this.kind = kind; this.owner = owner; this.o = o; this.T = o.T || {}; this.t = 0; this.alive = true;
    this.follow = o.x == null; this.x = o.x != null ? o.x : owner.x; this.y = o.y != null ? o.y : owner.y; this.ang = o.ang || 0;
    this.life = o.life || TFX_LIFE[kind] || 1; this.seed = Math.random() * 1000;
    if (kind === 'durandal') this.cracks = tfxCracks(8, 26, 62); // 내려친 자리에서 사방으로 갈라지는 땅
  }
  update(dt, world) {
    const p = this.owner, E = world.effects; this.t += dt; if (this.follow) { this.x = p.x; this.y = p.y; }
    if (this.t >= this.life || (p && p.state === 'DEAD' && this.kind !== 'durandal')) { this.alive = false; return; }
    const r = Math.random;
    switch (this.kind) {
      case 'invis': if (!(p.hadesT > 0) && this.t > 1) { this.alive = false; return; } // 모습을 감춘 동안 몸에서 흩어지는 그림자 연기
        if (r() < 0.7) E.part(p.x + randInt(-6, 6), p.y - randInt(0, 14), randInt(-14, 14), -10 - r() * 20, { color: r() < 0.5 ? '#2a2a3a' : '#6a6a8a', life: 0.8, size: 3, size2: 0, drag: 1.5 }); break;
      case 'reflect': if (r() < 0.5) { const a = r() * TAU; E.part(p.x + Math.cos(a) * 24, p.y - 4 + Math.sin(a) * 16, Math.cos(a) * 10, Math.sin(a) * 10, { color: r() < 0.5 ? '#ffc850' : '#fff4d0', life: 0.35, size: 1.5, size2: 0, drag: 2, add: true }); } break;
      case 'scabbard': if (this.t > 0.8 && r() < 0.6) { const a = r() * TAU, d = r() * 26; E.part(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.5, randInt(-6, 6), -20 - r() * 20, { color: r() < 0.5 ? '#bfe8ff' : '#fff4c0', life: 1, size: 1.5, size2: 0, drag: 0.5, add: true }); }
        if (!this.landed && this.t >= 0.8) { this.landed = true; E.ring(p.x, p.y, 34, '#ffffff'); E.ring(p.x, p.y, 22, '#ffe9a0'); E.rays(p.x, p.y, '#fff4c0', 16, 70, 0.6); world.addShake(0.2, 3); } break;
      case 'fleece': if (!this.landed && this.t >= 0.7) { this.landed = true; E.ring(p.x, p.y, 30, '#ffd870'); E.burst(p.x, p.y, '#ffe9a0', 18); world.screenFlash = Math.max(world.screenFlash || 0, 0.15); world.flashColor = '255,216,112'; }
        if (this.t > 0.7 && r() < 0.8) { const a = r() * TAU; E.part(p.x + Math.cos(a) * 18, p.y - 6 + Math.sin(a) * 10, -Math.cos(a) * 20, -15, { color: r() < 0.5 ? '#ffd870' : '#fff4d0', life: 0.6, size: 2.5, size2: 0.5, drag: 2 }); } break;
      case 'gorgon': if (this.t > 0.25 && this.t < 0.6 && r() < 0.9) { const T = this.T, a = this.ang + (r() - 0.5) * (T.arc || 1.7), d = r() * (T.range || 180); E.part(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, 0, -8, { color: r() < 0.5 ? '#9ae87a' : '#d8ffc8', life: 0.5, size: 1.5, size2: 0, drag: 1, add: true }); } break;
      case 'threadPull': for (let i = 0; i < 3; i++) { const u = r(); E.part(this.o.fx + (this.x - this.o.fx) * u, this.o.fy + (this.y - this.o.fy) * u - 3, randInt(-8, 8), randInt(-8, 8), { color: r() < 0.5 ? '#ff6a7a' : '#ffd0d8', life: 0.4, size: 1.5, size2: 0, drag: 2, add: true }); } break;
      case 'durandal': if (!this.hit && this.t >= 0.14) { this.hit = true; world.screenFlash = Math.max(world.screenFlash || 0, 0.3); world.flashColor = '230,240,255'; world.addShake(0.4, 7); E.ring(this.x, this.y, 50, '#ffffff'); } break;
      case 'lake': if (this.t > 0.25 && this.t < 1.0 && r() < 0.8) E.part(this.x + randInt(-4, 4), this.y, randInt(-30, 30), -40 - r() * 50, { color: r() < 0.5 ? '#bfe8ff' : '#ffffff', life: 0.6, size: 1.5, size2: 0, drag: 1, grav: 160, add: true }); break; // 솟는 검에서 튀는 물방울
      case 'muramasa': if (!(p.muraT > 0) && this.t > 1) { this.alive = false; return; }
        if (r() < 0.8) E.part(p.x + randInt(-7, 7), p.y + 2 - randInt(0, 6), randInt(-6, 6), -25 - r() * 25, { color: r() < 0.55 ? '#ff2a3a' : '#2a0a14', life: 0.55, size: 2.5, size2: 0, drag: 1 }); break; // 요기의 불꽃
    }
  }
  render(ctx) { // 바닥층
    const k = this.kind, t = this.t, x = Math.round(this.x), y = Math.round(this.y);
    ctx.save();
    if (k === 'invis') { const a = Math.min(1, t / 0.3, (this.life - t) / 0.6); tfxEllipse(ctx, x, y + 4, 22 + Math.sin(t * 3) * 2, 9, 'rgba(20,20,34,0.55)', a); for (let i = 0; i < 4; i++) { const q = t * (1 + i * 0.3) + i * 1.6; tfxEllipse(ctx, x + Math.cos(q) * 10, y + 4 + Math.sin(q) * 3, 8, 3, 'rgba(60,60,90,0.4)', a); } }
    else if (k === 'scabbard' && t > 0.8) { const a = Math.min(1, (t - 0.8) / 0.3, (this.life - t) / 0.5); tfxGlowDisc(ctx, x, y + 3, 30, 12, '#bfe8ff', 0.35 * a); tfxRing(ctx, x, y + 3, 30, 12, '#fff4c0', 0.8 * a, t * 0.8, 10); }
    else if (k === 'fleece' && t > 0.6) { const a = Math.min(1, (t - 0.6) / 0.3, (this.life - t) / 0.5); tfxGlowDisc(ctx, x, y + 3, 28, 11, '#ffd870', 0.4 * a); }
    else if (k === 'gorgon') { const T = this.T, R = T.range || 180, arc = T.arc || 1.7, s = Math.min(1, Math.max(0, (t - 0.22) / 0.2)), a = Math.min(1, (this.life - t) / 0.4); if (s > 0) { // 석화의 시선이 닿은 부채꼴 바닥
        ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 4, x, y, R * s); g.addColorStop(0, 'rgba(170,240,140,0.45)'); g.addColorStop(1, 'rgba(90,160,80,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R * s, this.ang - arc / 2, this.ang + arc / 2); ctx.closePath(); ctx.fill(); } }
    else if (k === 'threadTie') { const a = Math.min(1, (this.life - t) / 0.5); tfxLabyrinth(ctx, x, y, 30 * Math.min(1, t / 0.3), '#ff6a7a', a, t); }
    else if (k === 'durandal') { const a = Math.min(1, (this.life - t) / 0.7); if (t >= 0.14) { // 갈라진 땅: 어두운 틈 + 빛나는 가장자리
        for (const c of this.cracks) { ctx.globalAlpha = 0.85 * a; ctx.strokeStyle = '#1a1612'; ctx.lineWidth = 2; ctx.beginPath(); c.forEach(([cx, cy], i) => i ? ctx.lineTo(x + cx, y + cy * 0.65) : ctx.moveTo(x + cx, y + cy * 0.65)); ctx.stroke();
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7 * a * (1 - Math.min(1, (t - 0.14) / 0.9)); ctx.strokeStyle = '#e8f0ff'; ctx.lineWidth = 1; ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
        if (this.o.fx != null) { ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = '#1a1612'; ctx.lineWidth = 2; ctx.beginPath(); const n = 10; for (let i = 0; i <= n; i++) { const u = i / n, jx = (this.o.fx + (x - this.o.fx) * u) + (i % 2 ? 3 : -3) * (i && i < n ? 1 : 0), jy = this.o.fy + (y - this.o.fy) * u; i ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy); } ctx.stroke(); }
        tfxGlowDisc(ctx, x, y, 26, 12, '#c8d8ff', 0.4 * a * (1 - Math.min(1, (t - 0.14) / 0.5))); } }
    else if (k === 'lake') { const a = Math.min(1, t / 0.25, (this.life - t) / 0.4), R = 34 * Math.min(1, t / 0.3); tfxGlowDisc(ctx, x, y + 3, R, R * 0.4, '#3a8ad8', 0.55 * a); tfxEllipse(ctx, x, y + 3, R * 0.75, R * 0.3, 'rgba(160,220,255,0.35)', a);
      for (let i = 0; i < 3; i++) { const u = (t * 1.2 + i / 3) % 1; tfxRing(ctx, x, y + 3, R * (0.3 + u * 0.8), R * 0.4 * (0.3 + u * 0.8), '#e0f4ff', (1 - u) * 0.8 * a, 0, 0); } }
    else if (k === 'terracotta') { const a = Math.min(1, t / 0.2, (this.life - t) / 0.5), s = 44; ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = '#d8a070'; ctx.lineWidth = 1.5; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.6); ctx.rotate(this.ang); ctx.strokeRect(-s, -s, s * 2, s * 2); ctx.lineWidth = 1; ctx.strokeRect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4);
      for (const [cx, cy] of [[-s, -s], [s, -s], [s, s], [-s, s]]) { ctx.fillStyle = '#b83a2a'; ctx.fillRect(cx - 4, cy - 4, 8, 8); ctx.fillStyle = '#ffd84a'; ctx.fillRect(cx - 1, cy - 3, 2, 6); ctx.fillRect(cx - 3, cy - 1, 6, 2); } ctx.restore(); } // 진형 + 네 귀퉁이의 붉은 인장
    else if (k === 'muramasa') { const a = Math.min(1, t / 0.15) * (p_mura(this) ? 1 : Math.max(0, 1 - (t - 1))); tfxGlowDisc(ctx, x, y + 3, 20 + Math.sin(t * 9) * 2, 8, '#ff2a3a', 0.35 * a); }
    ctx.restore(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
  }
  renderTop(ctx) { // 캐릭터 위층
    const k = this.kind, t = this.t, x = Math.round(this.x), y = Math.round(this.y), T = this.T;
    ctx.save();
    if (k === 'invis' && t < 1.1) { const a = Math.min(1, t / 0.15) * Math.max(0, 1 - (t - 0.4) / 0.7), s = 1 + t * 0.5; tfxHelm(ctx, x, y - 34 - t * 10, s, a); } // 머리 위에 떠오르는 거대한 하데스의 투구 그림자
    else if (k === 'reflect') { const a = Math.min(1, t / 0.2, (this.life - t) / 0.3); tfxAchilles(ctx, x, y - 4, 24 + (t < 0.25 ? (0.25 - t) * 40 : 0), a, t); }
    else if (k === 'scabbard') { if (t < 0.8) { const u = t / 0.8, yy = y - 130 * (1 - u * u) - 10; tfxScabbard(ctx, x, yy, Math.min(1, t / 0.15)); } // 하늘에서 내려오는 칼집
      else { const a = Math.min(1, (t - 0.8) / 0.3, (this.life - t) / 0.5); tfxDome(ctx, x, y, 28, a, t, '#bfe8ff', '#fff4c0'); } }
    else if (k === 'fleece') { if (t < 0.7) { const u = t / 0.7; tfxFleece(ctx, x + Math.sin(u * 6) * 8, y - 110 * (1 - u) - 14, 1, Math.min(1, t / 0.15), t * 5); } // 빙글빙글 내려오는 황금 양털
      else { const a = Math.max(0, 1 - (t - 0.7) / 1.2); for (let i = 0; i < 3; i++) tfxRing(ctx, x, y - 6, 16 + i * 6, 9 + i * 3, i % 2 ? '#fff4d0' : '#ffd870', a * 0.8, t * (2 + i), 6); tfxFleece(ctx, x, y - 22, 0.6 + 0.4 * a, a * 0.8, t * 2); } }
    else if (k === 'gorgon') { const a = Math.min(1, t / 0.12, (this.life - t) / 0.35), fx = x + Math.cos(this.ang) * 16, fy = y - 18 + Math.sin(this.ang) * 8; tfxMedusa(ctx, fx, fy - 6, 1.7, a, t, t > 0.22 && t < 0.7); // 메두사의 얼굴과 석화의 눈빛
      if (t > 0.22 && t < 0.7) { const u = (t - 0.22) / 0.48, R = (T.range || 180) * Math.min(1, u * 1.6); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - u) * 0.9; ctx.strokeStyle = '#d8ffc8'; ctx.lineWidth = 2; for (const s of [-1, 1]) { const b = this.ang + s * (T.arc || 1.7) * 0.18; ctx.beginPath(); ctx.moveTo(fx + s * 3, fy - 1); ctx.lineTo(fx + Math.cos(b) * R, fy + Math.sin(b) * R); ctx.stroke(); } } }
    else if (k === 'threadPull') { const a = Math.max(0, 1 - t / this.life); ctx.globalCompositeOperation = 'lighter'; for (const [w, c, al] of [[6, '#ff3a5a', 0.4], [3, '#ff6a7a', 0.8], [1, '#ffffff', 1]]) { ctx.globalAlpha = al * a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(this.o.fx, this.o.fy - 3); ctx.quadraticCurveTo((this.o.fx + x) / 2, (this.o.fy + y) / 2 - 20, x, y - 3); ctx.stroke(); } tfxLabyrinth(ctx, x, y, 22 + t * 30, '#ff6a7a', a, t * 3); }
    else if (k === 'durandal' && t < 0.5) { const u = Math.min(1, t / 0.14), yy = y - 150 * (1 - u), a = t < 0.14 ? 1 : Math.max(0, 1 - (t - 0.14) / 0.36); tfxGreatSword(ctx, x, yy, 1.6, a); // 하늘에서 내리꽂히는 뒤랑달
      if (t >= 0.14) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 160, 3, 160); } }
    else if (k === 'balmungCast') { const a = Math.max(0, 1 - t / this.life); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = a * (0.9 - i * 0.25); ctx.strokeStyle = ['#fff4d0', '#ffc860', '#ff8a4a'][i]; ctx.lineWidth = 4 - i; ctx.beginPath(); ctx.arc(x, y - 4, 26 + i * 6 + t * 30, this.ang - 1.4, this.ang + 1.4); ctx.stroke(); }
      tfxRunes(ctx, x, y + 2, 30 + t * 20, '#ffc860', a, t); } // 황혼의 큰 휘두름 + 발밑 룬 고리
    else if (k === 'guandao') { const arc = T.arc || 2.6, R = (T.reach || 120) * 0.72, u = Math.min(1, t / 0.45), a = t < 0.45 ? 1 : Math.max(0, 1 - (t - 0.45) / 0.5);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 * a; const g = ctx.createRadialGradient(x, y, R * 0.3, x, y, R * 1.4); g.addColorStop(0, 'rgba(90,232,160,0)'); g.addColorStop(0.7, 'rgba(90,232,160,0.6)'); g.addColorStop(1, 'rgba(90,232,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R * 1.4, this.ang - arc / 2, this.ang - arc / 2 + arc * u); ctx.closePath(); ctx.fill(); // 베어 지나간 초승달 자국
      ctx.globalCompositeOperation = 'source-over'; const pts = []; for (let i = 0; i < 24; i++) { const v = u - i * 0.022, rise = t > 0.45 ? (t - 0.45) * 60 : 0; if (v < 0) break; const aa = this.ang - arc / 2 + arc * v; pts.push([x + Math.cos(aa) * R, y + Math.sin(aa) * R * 0.8 - 10 - rise]); }
      if (pts.length > 1) tfxDragon(ctx, pts, '#2a9a60', '#5ae8a0', '#e8fff0', 1.8, a); } // 언월도를 따라 휘감고 날아오르는 청룡
    else if (k === 'twindragon') { const a = Math.max(0, 1 - Math.max(0, t - 0.6) / 0.4); for (const [s, c1, c2] of [[-1, '#3a6ab0', '#7ac8ff'], [1, '#8a9ab8', '#ffffff']]) { const b = this.ang + s * 0.18, pts = [];
        for (let i = 0; i < 20; i++) { const d = Math.max(0, t * 260 - i * 6); if (!d) break; const w = Math.sin(d * 0.06 + s * 1.5) * 9 * s; pts.push([x + Math.cos(b) * d - Math.sin(b) * w, y - 6 + Math.sin(b) * d + Math.cos(b) * w]); }
        if (pts.length > 1) tfxDragon(ctx, pts, c1, c2, '#ffffff', 1.4, a); } } // 두 갈래 물결을 타고 나아가는 쌍룡
    else if (k === 'crescent') { const a = Math.max(0, 1 - t / this.life), R = (T.reach || 72), arc = (T.arc || 1.7); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.75; ctx.fillStyle = this.o.color || '#bfe8ff'; ctx.beginPath(); ctx.arc(x, y - 2, R * (0.85 + t), this.ang - arc / 2, this.ang + arc / 2); ctx.arc(x, y - 2, R * (0.55 + t), this.ang + arc / 2, this.ang - arc / 2, true); ctx.closePath(); ctx.fill(); }
    else if (k === 'lake' && t > 0.2) { const u = Math.min(1, (t - 0.2) / 0.7), yy = y + 6 - u * 40, a = t < 1.0 ? 1 : Math.max(0, 1 - (t - 1.0) / 0.5); ctx.save(); ctx.beginPath(); ctx.rect(x - 30, yy - 60, 60, y + 4 - (yy - 60)); ctx.clip(); tfxLakeSword(ctx, x, yy, a); ctx.restore(); } // 호수에서 솟아오르는 아론다이트
    else if (k === 'muramasa') { if (t < 0.9) for (let i = 0; i < 3; i++) { const s = t - i * 0.12; if (s < 0 || s > 0.5) continue; const a = 1 - s / 0.5, ang = -0.6 + i * 1.1, L = 170 * Math.min(1, s / 0.08), cx = x, cy = y - 4; // 화면을 가로지르는 저주의 세 줄기 베기
        ctx.globalAlpha = a; ctx.strokeStyle = '#1a0408'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - Math.cos(ang) * L, cy - Math.sin(ang) * L); ctx.lineTo(cx + Math.cos(ang) * L, cy + Math.sin(ang) * L); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ff2a3a'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.globalAlpha = a * 0.8; ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
      if (p_mura(this)) for (let i = 0; i < 4; i++) { const q = this.t * 6 + i * 1.6, fx = x + Math.cos(i * 1.57 + this.t) * 8, h = 8 + Math.sin(q) * 3; ctx.globalAlpha = 0.7; ctx.fillStyle = '#ff2a3a'; ctx.beginPath(); ctx.moveTo(fx - 3, y - 2); ctx.quadraticCurveTo(fx + Math.sin(q) * 3, y - 2 - h, fx + 3, y - 2); ctx.fill(); ctx.fillStyle = '#2a0a14'; ctx.beginPath(); ctx.moveTo(fx - 1.5, y - 2); ctx.quadraticCurveTo(fx + Math.sin(q) * 2, y - 2 - h * 0.6, fx + 1.5, y - 2); ctx.fill(); } }
    ctx.restore(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
  }
}
function p_mura(fx) { return fx.owner && fx.owner.muraT > 0; }
// ── 그리기 도우미
function tfxEllipse(ctx, x, y, rx, ry, c, a = 1) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
function tfxGlowDisc(ctx, x, y, rx, ry, c, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, ry / Math.max(1, rx)); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, rx)); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, Math.max(1, rx), 0, TAU); ctx.fill(); ctx.restore(); }
function tfxRing(ctx, x, y, rx, ry, c, a, rot, ticks) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, TAU); ctx.stroke();
  for (let i = 0; i < (ticks || 0); i++) { const q = rot + i / ticks * TAU; ctx.fillStyle = c; ctx.fillRect(Math.round(x + Math.cos(q) * rx) - 1, Math.round(y + Math.sin(q) * ry) - 1, 2, 2); } ctx.restore(); }
function tfxCracks(n, r0, r1) { const L = []; for (let i = 0; i < n; i++) { let a = i / n * TAU + Math.random() * 0.4, d = 4; const pts = [[0, 0]]; const len = r0 + Math.random() * (r1 - r0); while (d < len) { d += 6 + Math.random() * 6; a += (Math.random() - 0.5) * 0.7; pts.push([Math.cos(a) * d, Math.sin(a) * d]); } L.push(pts); } return L; }
function tfxLabyrinth(ctx, x, y, R, c, a, t) { ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.55); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a); ctx.strokeStyle = c; ctx.lineWidth = 1.5; // 크레타의 미궁 문양: 틈이 엇갈린 겹고리
  for (let i = 0; i < 4; i++) { const r = R * (0.3 + i * 0.23), gap = 0.5, off = (i % 2 ? 1 : -1) * t * 0.6 + i * 1.3; ctx.beginPath(); ctx.arc(0, 0, r, off + gap, off + TAU - gap * 0.2); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -1, 3, 3); ctx.restore(); }
function tfxRunes(ctx, x, y, R, c, a, t) { ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.5); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, TAU); ctx.stroke();
  for (let i = 0; i < 10; i++) { const q = t * 1.5 + i / 10 * TAU, rx = Math.cos(q) * R * 0.9, ry = Math.sin(q) * R * 0.9; ctx.beginPath(); ctx.moveTo(rx, ry - 3); ctx.lineTo(rx, ry + 3); ctx.moveTo(rx, ry - 1); ctx.lineTo(rx + (i % 2 ? 2 : -2), ry - 3); ctx.stroke(); } ctx.restore(); } // 룬 문자 (작은 막대·가지)
function tfxHelm(ctx, x, y, s, a) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, a) * 0.85;
  ctx.fillStyle = '#2a2a38'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 13, 0, Math.PI, 0); ctx.lineTo(13, 10); ctx.lineTo(-13, 10); ctx.closePath(); ctx.fill(); // 투구 몸
  ctx.fillStyle = '#4a4a5c'; ctx.beginPath(); ctx.ellipse(-3, -6, 6, 4, -0.3, 0, TAU); ctx.fill(); ctx.fillStyle = '#12121a'; ctx.fillRect(-10, 0, 20, 4); ctx.fillRect(-2, 4, 4, 7); // 눈 틈·코 가리개
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#b8c8ff'; ctx.fillRect(-7, 1, 3, 2); ctx.fillRect(4, 1, 3, 2); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#7a1a2a'; for (let i = 0; i < 9; i++) { const q = -1.1 + i * 0.28; ctx.beginPath(); ctx.ellipse(Math.cos(q - Math.PI / 2) * 14, -13 + Math.sin(q - Math.PI / 2) * 4 - 4, 2, 5, q, 0, TAU); ctx.fill(); } // 붉은 깃 장식
  ctx.restore(); }
function tfxAchilles(ctx, x, y, R, a, t) { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = Math.max(0, a); // 아킬레우스의 방패: 세상을 새긴 다섯 겹의 둥근 방패가 몸을 감쌈
  ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.15); g.addColorStop(0, 'rgba(255,200,80,0)'); g.addColorStop(0.85, 'rgba(255,200,80,0.35)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.15, 0, TAU); ctx.fill();
  const rings = [[1, '#ffc850', 2], [0.86, '#c88a30', 1], [0.72, '#fff4d0', 1], [0.58, '#c88a30', 1]]; for (const [f, c, w] of rings) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, R * f, 0, TAU); ctx.stroke(); }
  for (let i = 0; i < 16; i++) { const q = t * 0.9 + i / 16 * TAU; ctx.fillStyle = i % 2 ? '#ffc850' : '#fff4d0'; ctx.fillRect(Math.round(Math.cos(q) * R * 0.93) - 1, Math.round(Math.sin(q) * R * 0.93) - 1, 2, 2); } // 바깥 띠 새김
  for (let i = 0; i < 6; i++) { const q = -t * 0.6 + i / 6 * TAU; ctx.strokeStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(Math.cos(q) * R * 0.65, Math.sin(q) * R * 0.65, 2.5, 0, TAU); ctx.stroke(); } // 별과 도시 문양
  const sw = (t * 2.2) % (TAU + 2); if (sw < TAU) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R, sw - 0.4, sw); ctx.stroke(); } // 빛이 훑고 지나감
  ctx.restore(); }
function tfxScabbard(ctx, x, y, a) { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; ctx.fillStyle = '#2a4a9a'; ctx.fillRect(-4, -34, 8, 40); ctx.fillStyle = '#3a6ad0'; ctx.fillRect(-3, -34, 3, 40); // 푸른 칼집
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(-5, -36, 10, 3); ctx.fillRect(-5, 4, 10, 3); for (let i = 0; i < 4; i++) ctx.fillRect(-4, -28 + i * 8, 8, 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -24, 2, 2); ctx.fillRect(-1, -8, 2, 2); // 금테·장식
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#fff4c0'; ctx.fillRect(-1, -60, 2, 30); ctx.restore(); }
function tfxDome(ctx, x, y, R, a, t, c1, c2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a) * 0.3; const g = ctx.createRadialGradient(x, y - R * 0.3, 2, x, y - R * 0.3, R); g.addColorStop(0, c2); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 2, R, R, 0, Math.PI, 0); ctx.ellipse(x, y - 2, R, R * 0.4, 0, 0, Math.PI); ctx.fill();
  ctx.globalAlpha = Math.max(0, a) * 0.8; ctx.strokeStyle = c1; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y - 2, R, R, 0, Math.PI, 0); ctx.stroke(); for (let i = 1; i < 4; i++) { const f = i / 4; ctx.beginPath(); ctx.ellipse(x, y - 2 - R * f * 0.9, R * Math.sqrt(1 - f * f * 0.8), R * 0.25 * (1 - f), 0, 0, TAU); ctx.stroke(); }
  const sw = (t * 1.5) % 2; if (sw < 1) { ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y - 2, R * Math.abs(Math.cos(sw * Math.PI)), R, 0, Math.PI, 0); ctx.stroke(); } ctx.restore(); }
function tfxFleece(ctx, x, y, s, a, spin) { ctx.save(); ctx.translate(x, y); ctx.scale(s * (0.8 + 0.2 * Math.cos(spin)), s); ctx.globalAlpha = Math.max(0, a); // 황금 양털: 뭉게뭉게한 금빛 털 + 말린 뿔
  for (const [dx, dy, r] of [[-7, 0, 5], [-2, -3, 6], [4, -2, 6], [8, 1, 4.5], [-4, 3, 5], [3, 3, 5]]) { ctx.fillStyle = '#c8901a'; ctx.beginPath(); ctx.arc(dx, dy + 1, r, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd870'; ctx.beginPath(); ctx.arc(dx, dy, r - 1, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff4d0'; ctx.fillRect(dx - 2, dy - r + 2, 2, 2); }
  ctx.strokeStyle = '#a07020'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-9, -5, 3, Math.PI * 0.2, Math.PI * 1.7); ctx.stroke(); ctx.beginPath(); ctx.arc(9, -5, 3, -Math.PI * 0.7, Math.PI * 0.8); ctx.stroke();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a) * 0.4; ctx.fillStyle = '#ffd870'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill(); ctx.restore(); }
function tfxMedusa(ctx, x, y, s, a, t, glare) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, a);
  for (let i = 0; i < 9; i++) { const base = -2.6 + i * 0.4, bx = Math.cos(base) * 9, by = Math.sin(base) * 9 - 2; ctx.strokeStyle = i % 2 ? '#5aa04a' : '#3a7a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by); // 꿈틀대는 뱀 머리카락
    let px = bx, py = by; for (let j = 1; j <= 4; j++) { const ang = base + Math.sin(t * 8 + i + j) * 0.5; px += Math.cos(ang) * 3.2; py += Math.sin(ang) * 3.2; ctx.lineTo(px, py); } ctx.stroke(); ctx.fillStyle = '#9ae87a'; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 2); ctx.fillStyle = '#e03030'; ctx.fillRect(Math.round(px) + 1, Math.round(py), 1, 1); }
  ctx.fillStyle = '#a8b898'; ctx.beginPath(); ctx.ellipse(0, 1, 7.5, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8d0b0'; ctx.beginPath(); ctx.ellipse(-1, -1, 6, 7, 0, 0, TAU); ctx.fill(); // 창백한 얼굴
  ctx.fillStyle = '#5a6a50'; ctx.fillRect(-5, -3, 3, 1); ctx.fillRect(2, -3, 3, 1); ctx.fillStyle = '#7a2a3a'; ctx.fillRect(-2, 5, 4, 1); // 눈썹·입
  ctx.fillStyle = glare ? '#f0ffd0' : '#c8ff7a'; ctx.fillRect(-5, -1, 3, 2); ctx.fillRect(2, -1, 3, 2); if (glare) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a) * 0.35; ctx.fillStyle = '#9ae87a'; ctx.beginPath(); ctx.arc(-3.5, 0, 2.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(3.5, 0, 2.5, 0, TAU); ctx.fill(); } ctx.restore(); } // 눈빛은 눈에만 (얼굴이 하얗게 날아가지 않게)
function tfxGreatSword(ctx, x, y, s, a) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, a); // 끝이 아래로 향한 거대한 성검
  ctx.fillStyle = '#7a8498'; ctx.beginPath(); ctx.moveTo(-4, -36); ctx.lineTo(4, -36); ctx.lineTo(4, -4); ctx.lineTo(0, 2); ctx.lineTo(-4, -4); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e8f0ff'; ctx.fillRect(-3, -36, 3, 32); ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -34, 1, 28);
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(-11, -40, 22, 4); ctx.fillStyle = '#c8901a'; ctx.fillRect(-11, -37, 22, 1); ctx.fillStyle = '#5a3a20'; ctx.fillRect(-2, -52, 4, 12); ctx.fillStyle = '#e03040'; ctx.beginPath(); ctx.arc(0, -55, 3.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-1, -57, 1, 1);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a) * 0.35; ctx.fillStyle = '#c8d8ff'; ctx.fillRect(-8, -40, 16, 44); ctx.restore(); }
function tfxLakeSword(ctx, x, y, a) { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = Math.max(0, a); // 호수빛이 서린 아론다이트 (끝이 위)
  ctx.fillStyle = '#3a6aa0'; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.lineTo(3, -30); ctx.lineTo(0, -36); ctx.lineTo(-3, -30); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#6ac8ff'; ctx.fillRect(-2, -30, 2, 30); ctx.fillStyle = '#e0f4ff'; ctx.fillRect(-1, -32, 1, 30);
  ctx.fillStyle = '#c8d0e0'; ctx.fillRect(-8, 0, 16, 3); ctx.fillStyle = '#2a3a6a'; ctx.fillRect(-1.5, 3, 3, 9); ctx.fillStyle = '#bfe8ff'; ctx.beginPath(); ctx.arc(0, 14, 2.5, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a) * 0.5; const g = ctx.createRadialGradient(0, -16, 0, 0, -16, 22); g.addColorStop(0, '#9ad8ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -16, 22, 0, TAU); ctx.fill(); ctx.restore(); }
// 용 (청룡·쌍룡): pts[0]이 머리, 뒤로 갈수록 가늘어지는 몸통 + 비늘 반짝임 + 뿔·수염
function tfxDragon(ctx, pts, dark, light, glow, s, a) { ctx.save(); ctx.globalAlpha = Math.max(0, a); const n = pts.length;
  for (let i = n - 1; i >= 1; i--) { const [x, y] = pts[i], r = (4.5 - (i / n) * 3.2) * s; ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(x, y + 1, r, 0, TAU); ctx.fill(); ctx.fillStyle = light; ctx.beginPath(); ctx.arc(x, y, r * 0.75, 0, TAU); ctx.fill(); if (i % 2) { ctx.fillStyle = glow; ctx.fillRect(Math.round(x) - 1, Math.round(y - r * 0.6), 2, 1); }
    if (i % 4 === 2) { const [px, py] = pts[i - 1], ang = Math.atan2(y - py, x - px) + Math.PI / 2; ctx.strokeStyle = light; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * r * 1.8, y + Math.sin(ang) * r * 1.8); ctx.stroke(); } } // 지느러미
  const [hx, hy] = pts[0], [nx, ny] = pts[1], ha = Math.atan2(hy - ny, hx - nx); ctx.save(); ctx.translate(hx, hy); ctx.rotate(ha); ctx.scale(s, s);
  ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(1, 0, 8, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = light; ctx.beginPath(); ctx.ellipse(2, -0.5, 6.5, 3.8, 0, 0, TAU); ctx.fill(); // 머리
  ctx.fillStyle = dark; ctx.fillRect(4, 1, 6, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(7, 1, 1, 1); ctx.fillRect(5, 1, 1, 1); // 벌린 입·이빨
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(2, -3, 2, 1); ctx.strokeStyle = glow; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(-8, -8); ctx.moveTo(0, -4); ctx.lineTo(-5, -10); ctx.stroke(); // 눈·뿔
  ctx.beginPath(); ctx.moveTo(6, 3); ctx.quadraticCurveTo(2, 9, -4, 8); ctx.moveTo(6, -2); ctx.quadraticCurveTo(3, -7, -2, -9); ctx.stroke(); ctx.restore(); // 수염
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, a) * 0.35; ctx.fillStyle = light; ctx.beginPath(); ctx.arc(hx, hy, 12 * s, 0, TAU); ctx.fill(); ctx.restore(); }
