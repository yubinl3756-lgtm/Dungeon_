'use strict';
// ════════════════════════════════════════════
// 플레이 데이터 수집 (익명): 탐험이 끝날 때 한 판 요약만 서버(/api/telemetry)로 보냄 → 밸런스 조정용
//  · 보내는 것: 캐릭터·진화 계열·무기 id·도달 스테이지·심층·처치 수·승패·걸린 시간·쓰러진 곳(보스방인지·보스 id)·모바일 여부·
//    기기마다 무작위로 만든 익명 번호(계정·이름·이메일과 연결되지 않음 — 몇 명이 하는지만 셈)
//  · 보내지 않는 것: 이름 · 계정 · 이메일 · IP 저장 없음
//  · Esc 메뉴 → '플레이 데이터 보내기'로 끌 수 있음 (기기에 저장)
// ════════════════════════════════════════════
const TELEMETRY_KEY = 'pd_telemetry_v1';
const Telemetry = {
  cfg: null,
  load() { if (this.cfg) return this.cfg; let c = null; try { c = JSON.parse(localStorage.getItem(TELEMETRY_KEY) || 'null'); } catch (e) { c = null; }
    if (!c || typeof c !== 'object') c = {}; if (typeof c.on !== 'boolean') c.on = true;
    if (!/^[a-z0-9]{10}$/.test(c.did || '')) { c.did = ''; for (let i = 0; i < 10; i++) c.did += 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]; }
    this.cfg = c; this.store(); return c; },
  store() { try { localStorage.setItem(TELEMETRY_KEY, JSON.stringify(this.cfg)); } catch (e) { /* 저장 불가 */ } },
  enabled() { return this.load().on; },
  toggle() { const c = this.load(); c.on = !c.on; this.store(); return c.on; },
  send(ev) {
    if (window.__toolMode || /[?&]guest/.test(location.search) || !this.enabled() || typeof Net === 'undefined') return;
    const b = Net.httpBase(); if (!b) return;
    const body = JSON.stringify(Object.assign({ did: this.load().did, mob: !!(typeof IS_MOBILE !== 'undefined' && IS_MOBILE) }, ev));
    try { fetch(b + '/api/telemetry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}); } catch (e) { /* 무시 */ }
  },
  runStart(game, resumed) { game.telRun = { t0: Date.now(), stage0: game.stageIndex || 0, fresh: !resumed }; },
  runEnd(game, victory) {
    if (game.admin || game.trialW || (game.coop && game.coop.guest)) return;
    const p = game.player, R = game.telRun || {}, W = game.W || {}; if (!p || !p.hero) return;
    let boss = ''; const room = game.activeRoom; if (!victory) { const B = (game.enemies || []).find((e) => e.alive && e.def && e.def.boss); if (B) boss = B.def.id; }
    this.send({ type: 'run', hero: p.hero.id, line: p.line ? p.line.id : '', weapons: (p.weapons || []).map((w) => w.def.id).slice(0, 4),
      stage: (game.stageIndex || 0) + 1, label: typeof stageLabel === 'function' ? stageLabel(game.worldIdx, game.levelIdx) : '', deep: W.deep ? W.depth || 0 : 0,
      kills: game.kills || 0, victory: !!victory, quit: !!game._telQuit, sec: R.t0 ? Math.round((Date.now() - R.t0) / 1000) : 0,
      boss, bossRoom: !!(room && room.type === 'boss'), coop: game.coop ? (game.allPlayers ? game.allPlayers().length : 2) : 1 });
    game.telRun = null; game._telQuit = false;
  },
  tutorial(step, skipped) { this.send({ type: 'tut', step, skipped: !!skipped }); }
};
