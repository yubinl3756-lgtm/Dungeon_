'use strict';
// ════════════════════════════════════════════
// 플레이 데이터 수집: 탐험이 끝날 때 한 판 요약만 서버(/api/run)로 보냄 → 밸런스 조정용
//  · 보내는 것: 캐릭터·진화 계열·무기 id·도달 스테이지·심층·처치 수·승패·걸린 시간·쓰러진 곳(보스방인지·보스 id)·모바일 여부·
//    기기마다 무작위로 만든 번호(몇 명이 하는지 셈) · 닉네임 [사용자 요청: 플레이 데이터 익명 아니게]
//  · 보내지 않는 것: 이메일 · 비밀번호 · IP 저장 없음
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
  runStart(game, resumed) { game.telRun = { t0: Date.now(), s0: null, fresh: !resumed }; }, // s0: 이번 판에서 처음 들어간 스테이지 (loadStage에서 채움)
  stageLoaded(game) { const R = game.telRun; if (R && R.s0 == null) R.s0 = (game.stageIndex || 0) + 1; },
  // 한 판이 끝나면: 요약 하나를 /api/run으로 → 서버가 플레이 데이터(닉네임 포함)로 모으고, 확인된 판이면 랭킹에도 [사용자 요청: 플레이 데이터 기반 랭킹]
  //  who: 플레이 데이터에 남길 닉네임. 플레이 데이터를 꺼 두면 tel:false → 랭킹만
  runEnd(game, victory) {
    const R = game.telRun; game.telRun = null; const quit = !!game._telQuit; game._telQuit = false;
    if (!R || game.admin || game.trialW || (game.coop && game.coop.guest) || window.__toolMode || /[?&]guest/.test(location.search) || typeof Net === 'undefined') return;
    const p = game.player, W = game.W || {}; if (!p || !p.hero || !Net.httpBase()) return;
    let boss = ''; const room = game.activeRoom; if (!victory) { const B = (game.enemies || []).find((e) => e.alive && e.def && e.def.boss); if (B) boss = B.def.id; }
    const stage = (game.stageIndex || 0) + 1, coop = game.coop ? (game.allPlayers ? game.allPlayers().length : 2) : 1;
    const run = { hero: p.hero.id, line: p.line ? p.line.id : '', weapons: (p.weapons || []).map((w) => w.def.id).slice(0, 4), stage, stage0: R.s0 || stage, deep: W.deep ? W.depth || 0 : 0,
      kills: game.kills || 0, victory: !!victory, quit, sec: Math.round((Date.now() - R.t0) / 1000), boss, bossRoom: !!(room && room.type === 'boss'), coop, fresh: !!R.fresh };
    const rank = !!(game.profile && !game.areaId && (coop > 1 ? game.coop && game.coop.host : !game.coopRunKey)); // 랭킹: 계정이 있고 일반 탐험일 때 (특수 구역 제외, 멀티는 방장이 파티 기록으로)
    if (!rank && !this.enabled()) return;
    const row = rank && game.runScoreRow ? game.runScoreRow(victory) : null;
    this.post({ run, tel: this.enabled(), did: this.load().did, mob: !!(typeof IS_MOBILE !== 'undefined' && IS_MOBILE), name: rank ? game.profile.name : '', who: game.profile ? game.profile.name : '', rank, title: rank && game.myTitleId ? game.myTitleId() : '', partyNames: row && row.partyNames ? row.partyNames : null });
  },
  post(body, tries = 0) {
    const b = Net.httpBase(); if (!b) return Promise.resolve(false);
    const s = typeof Cloud !== 'undefined' && Cloud.sess(), auth = s && body.name && s.id.toLowerCase() === String(body.name).toLowerCase() ? { Authorization: 'Bearer ' + s.token } : {};
    const keep = () => { if (!body.rank) return; try { const q = JSON.parse(localStorage.getItem('pd_run_queue') || '[]'); q.push(body); localStorage.setItem('pd_run_queue', JSON.stringify(q.slice(-5))); } catch (e) { /* 저장 공간 없음 */ } }; // 서버가 잠들어 있으면 보관했다가 다음에
    return fetch(b + '/api/run', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, auth), body: JSON.stringify(body), keepalive: true })
      .then((r) => { if (r.status === 429 && tries < 3) return new Promise((ok) => setTimeout(ok, 5000)).then(() => this.post(body, tries + 1)); if (!r.ok) keep(); return r.ok; })
      .catch(() => { keep(); return false; });
  },
  async flush() { // 보내지 못한 판 다시 보내기 (5초 간격)
    let q = []; try { q = JSON.parse(localStorage.getItem('pd_run_queue') || '[]'); localStorage.removeItem('pd_run_queue'); } catch (e) { return; }
    for (const body of q) { await this.post(body); await new Promise((ok) => setTimeout(ok, 5000)); }
  },
  tutorial(step, skipped) { this.send({ type: 'tut', step, skipped: !!skipped }); }
};
