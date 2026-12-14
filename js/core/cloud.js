'use strict';
// ════════════════════════════════════════════
// 온라인 계정 (서버 계정) [사용자 요청: 시작화면 로그인칸 — 기기 간 진행도 동기화]
//  · 아이디·비밀번호로 서버(Render)에 로그인 → 서버의 진행도를 받아 이 기기의 저장 칸(계정별 localStorage)에 넣고 그대로 플레이
//  · 저장할 때마다 잠시 모았다가 서버에 올림 (창을 닫거나 숨길 때도). 비밀번호는 이 기기에 저장하지 않고, 로그인 토큰만 보관
//  · 다른 기기가 먼저 저장했으면 덮어쓰지 않고 알려 줌 (다시 로그인하면 최신 진행도)
// ════════════════════════════════════════════
const Cloud = {
  KEY: 'project_dungeon_cloud_v1', DELAY: 15000, timer: null, busy: false, stopped: null, status: null,
  sess() { try { const s = JSON.parse(localStorage.getItem(this.KEY) || 'null'); return s && s.token && s.id ? s : null; } catch (e) { return null; } },
  setSess(s) { try { if (s) localStorage.setItem(this.KEY, JSON.stringify(s)); else localStorage.removeItem(this.KEY); } catch (e) { /* 저장소 사용 불가 */ } },
  patch(o) { const s = this.sess(); if (s) this.setSess(Object.assign(s, o)); },
  base() { return typeof Net !== 'undefined' ? Net.httpBase() : null; },
  async req(path, opt = {}, ms = 70000) { // Render 무료 서버는 잠들어 있으면 깨는 데 30초~1분
    const b = this.base(); if (!b) throw new Error('서버 주소가 없습니다');
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = ctl && setTimeout(() => ctl.abort(), ms);
    const s = this.sess(), headers = Object.assign({ 'Content-Type': 'application/json' }, opt.auth && s ? { Authorization: 'Bearer ' + s.token } : {});
    try {
      const r = await fetch(b + '/api/acct/' + path, { method: opt.method || 'GET', headers, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store', keepalive: !!opt.keepalive, signal: ctl ? ctl.signal : undefined });
      let j = {}; try { j = await r.json(); } catch (e) { /* 내용 없음 */ }
      return { status: r.status, ok: r.ok, j };
    } catch (e) { throw new Error(e && e.name === 'AbortError' ? '서버 응답이 없습니다 (잠시 뒤 다시 시도)' : '서버에 연결하지 못했습니다'); }
    finally { if (to) clearTimeout(to); }
  },
  profileFor(id) { // 서버 계정과 짝지은 이 기기의 저장 칸 (계정 목록에는 따로 보이지 않음)
    const all = Auth.list(), pid = 'c_' + id.toLowerCase(); let p = all.find((x) => x.id === pid);
    if (!p) { p = { id: pid, name: id, cloud: true, salt: '', pinHash: null, created: Date.now(), last: Date.now() }; all.push(p); Auth.saveList(all); }
    else if (p.name !== id) { p.name = id; Auth.saveList(all); }
    return p;
  },
  adopt(j, auto) { // 로그인·가입 응답 → 저장 칸 채우기
    const p = this.profileFor(j.id);
    if (j.save) { try { localStorage.setItem(Auth.saveKeyOf(p), j.save); } catch (e) { /* 무시 */ } }
    this.setSess({ token: j.token || (this.sess() || {}).token, id: j.id, rev: j.rev || 0, dirty: false, auto: !!auto }); this.stopped = null;
    return p;
  },
  async login(id, pw, auto) {
    const r = await this.req('login', { method: 'POST', body: { id, pw } }); if (!r.ok) throw new Error(r.j.error || '로그인하지 못했습니다');
    return this.adopt(r.j, auto);
  },
  async register(id, pw, fromProfile, auto) {
    let save = null; if (fromProfile) { try { save = localStorage.getItem(Auth.saveKeyOf(fromProfile)); } catch (e) { /* 무시 */ } }
    const r = await this.req('register', { method: 'POST', body: { id, pw, save } }); if (!r.ok) throw new Error(r.j.error || '계정을 만들지 못했습니다');
    return this.adopt(r.j, auto);
  },
  // 저장해 둔 로그인으로 다시 시작: 서버의 최신 진행도와 맞춤 (서버가 안 되면 이 기기 저장본으로)
  async resume() {
    const s = this.sess(); if (!s) throw new Error('로그인이 필요합니다');
    const r = await this.req('save', { auth: true });
    if (r.status === 401) { this.setSess(null); throw new Error('로그인이 만료됐습니다. 다시 로그인해 주세요'); }
    if (!r.ok) throw new Error(r.j.error || '서버에 연결하지 못했습니다');
    const p = this.profileFor(r.j.id); let note = null;
    if ((r.j.rev || 0) > (s.rev || 0)) { // 다른 기기에서 더 진행함 → 그걸 받음
      if (r.j.save) try { localStorage.setItem(Auth.saveKeyOf(p), r.j.save); } catch (e) { /* 무시 */ }
      note = s.dirty ? '다른 기기의 최신 진행도로 맞췄습니다 (이 기기에서 올리지 못한 진행은 버려짐)' : '다른 기기의 최신 진행도를 불러왔습니다';
      this.patch({ rev: r.j.rev, dirty: false });
    } else if (s.dirty) { this.schedule(1000); note = '이 기기에서 올리지 못한 진행도를 서버에 올립니다'; }
    return { p, note };
  },
  offline() { const s = this.sess(); return s ? this.profileFor(s.id) : null; }, // 서버 없이 이 기기 저장본으로
  // 저장할 때마다 (writeSave)
  markDirty() { if (!this.sess() || this.stopped) return; this.patch({ dirty: true }); this.schedule(this.DELAY); },
  schedule(ms) { if (this.timer) return; this.timer = setTimeout(() => { this.timer = null; this.upload(); }, ms); },
  async upload(keepalive) {
    const s = this.sess(); if (!s || !s.dirty || this.stopped || !Auth.current || !Auth.current.cloud) return;
    if (this.busy) { this.schedule(3000); return; } this.busy = true;
    const key = Auth.saveKeyOf(Auth.current); let save = null; try { save = localStorage.getItem(key); } catch (e) { /* 무시 */ } // 올리는 동안 로그아웃해도 같은 칸을 봄
    try {
      if (!save) return;
      const r = await this.req('save', { method: 'PUT', auth: true, body: { save, base: s.rev || 0 }, keepalive: keepalive && save.length < 60000 }, 30000);
      if (r.ok) { const now = this.sess(); if (now && now.id === s.id) { const changed = (localStorage.getItem(key) || '') !== save; this.patch({ rev: r.j.rev, dirty: changed }); if (changed) this.schedule(this.DELAY); } this.status = 'ok'; }
      else if (r.status === 409) this.stop('다른 기기에서 먼저 저장했습니다 — 이 기기의 진행은 서버에 올리지 않습니다. 다시 로그인하면 최신 진행도를 불러옵니다');
      else if (r.status === 401) this.stop('로그인이 만료돼 서버에 저장하지 못했습니다 — 다시 로그인해 주세요');
      else { this.status = 'retry'; this.schedule(60000); }
    } catch (e) { this.status = 'retry'; this.schedule(60000); } // 오프라인·서버 잠듦: 나중에 다시
    finally { this.busy = false; }
  },
  stop(msg) { this.stopped = msg; if (typeof game !== 'undefined' && game.showBanner) game.showBanner('서버 저장 멈춤', msg, '#ff9a6a'); },
  async signOut() { // 로그아웃: 남은 진행도를 올리고, 토큰을 지우고, 이 기기의 사본도 지움 (공용 PC 대비)
    const s = this.sess(); if (!s) return;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    try { await this.upload(); } catch (e) { /* 무시 */ }
    const left = this.sess(); const lost = left && left.dirty;
    try { await this.req('logout', { method: 'POST', auth: true }, 8000); } catch (e) { /* 무시 */ }
    if (!lost) { try { localStorage.removeItem(Auth.saveKeyOf(this.profileFor(s.id))); } catch (e) { /* 무시 */ } }
    this.setSess(null); this.stopped = null;
  }
};
// 창을 닫거나 다른 앱으로 갈 때 바로 올림
document.addEventListener('visibilitychange', () => { if (document.hidden) Cloud.upload(true); });
window.addEventListener('pagehide', () => { Cloud.upload(true); });
