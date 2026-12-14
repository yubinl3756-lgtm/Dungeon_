'use strict';
// ════════════════════════════════════════════
// 로그인 화면 (HTML 오버레이)
//  · 마지막에 쓴 계정은 맨 위 '계속하기' 버튼 (Enter로 바로 시작)
//  · 계정마다 진행 요약 (결정석 · 최고 도달 · 진행 중인 탐험)
//  · PIN 4자리를 다 치면 자동 확인, Esc로 뒤로
//  · '다음부터 바로 시작': 이 기기에서 로그인 화면을 건너뜀 (로그아웃하면 해제)
// ════════════════════════════════════════════
const LoginUI = {
  root: null, game: null, keyHandler: null, auto: false,
  show(game) {
    this.game = game;
    if (!this.root) {
      this.root = document.createElement('div'); this.root.id = 'login';
      document.body.appendChild(this.root);
    }
    this.root.style.display = 'flex';
    this.renderList();
  },
  hide() { if (this.root) this.root.style.display = 'none'; this.setKeys(null); },
  setKeys(fn) { // 화면마다 하나의 키 처리기
    if (this.keyHandler) document.removeEventListener('keydown', this.keyHandler);
    this.keyHandler = fn; if (fn) document.addEventListener('keydown', fn);
  },
  esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  ago(t) {
    const m = Math.floor((Date.now() - t) / 60000);
    return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`;
  },
  stageName(n) { return n > 0 ? `${Math.floor((n - 1) / STAGES_PER_WORLD) + 1}-${(n - 1) % STAGES_PER_WORLD + 1}` : '-'; },
  sumLine(p) {
    const s = Auth.summary(p);
    if (!s) return '새 계정';
    return `${CUR.name} ${s.bank} · 최고 ${this.stageName(s.best)}` + (s.run ? ` · <b class="lg-run">탐험 중 ${s.run}</b>` : '');
  },
  frame(inner) {
    this.root.innerHTML = `<div class="lg-panel"><div class="lg-title">PROJECT: DUNGEON</div><div class="lg-sub">로그라이크 던전 슈터</div>${inner}
      <div class="lg-note">온라인 계정은 서버에 저장돼 어느 기기에서든 이어서 할 수 있어요. 이 기기 계정은 이 브라우저에만 저장됩니다.</div></div>`;
  },
  renderList(msg) {
    Auth.fixAdmin();
    const list = Auth.list().filter((p) => !p.cloud).sort((a, b) => b.last - a.last), last = list[0]; // 온라인 계정의 저장 칸은 위의 로그인칸에서
    const rows = list.slice(1).map((p) => `<div class="lg-row"><button class="lg-prof" data-id="${p.id}"><span class="lg-name"><b>${this.esc(p.name)}</b>${p.admin ? ' 👑' : ''}${p.pinHash ? ' 🔒' : ''}</span>
      <span class="lg-sum">${this.sumLine(p)} · ${this.ago(p.last)}</span></button><button class="lg-del" data-del="${p.id}" title="계정 삭제">✕</button></div>`).join('');
    this.frame(`${msg ? `<div class="lg-msg">${this.esc(msg)}</div>` : ''}
      ${this.cloudBlock()}
      <div class="lg-cap">이 기기 계정</div>
      ${last ? `<div class="lg-row"><button class="lg-cont" id="lg-cont"><span class="lg-cont-t">▶ 계속하기 — ${this.esc(last.name)}${last.admin ? ' 👑' : ''}${last.pinHash ? ' 🔒' : ''}</span>
        <span class="lg-sum">${this.sumLine(last)} · ${this.ago(last.last)}</span></button><button class="lg-del" data-del="${last.id}" title="계정 삭제">✕</button></div>` : ''}
      ${rows ? `<div class="lg-cap">다른 계정</div><div class="lg-list">${rows}</div>` : ''}
      ${last ? '' : '<div class="lg-empty">아직 이 기기 계정이 없습니다. 닉네임만 정하면 바로 시작할 수 있어요 (이 브라우저에만 저장).</div>'}
      ${last ? `<label class="lg-chk"><input type="checkbox" id="lg-auto" ${this.auto ? 'checked' : ''}> 이 기기에서 다음부터 바로 시작</label>` : ''}
      <button class="lg-btn ${last ? '' : 'lg-main'}" id="lg-new">새 계정 만들기</button>
      <button class="lg-btn" id="lg-guest">게스트로 시작 (저장 안 됨)</button>
      ${list.some((p) => p.admin) ? '' : '<button class="lg-btn lg-admin" id="lg-admin">👑 관리자 계정 (모든 것 해금)</button>'}`);
    const auto = this.root.querySelector('#lg-auto'); if (auto) auto.onchange = () => { this.auto = auto.checked; };
    if (last) this.root.querySelector('#lg-cont').onclick = () => this.pick(last);
    this.root.querySelectorAll('.lg-prof').forEach((b) => b.onclick = () => this.pick(list.find((p) => p.id === b.dataset.id)));
    this.root.querySelectorAll('.lg-del').forEach((b) => b.onclick = () => this.askDelete(list.find((p) => p.id === b.dataset.del)));
    this.root.querySelector('#lg-new').onclick = () => this.renderNew();
    this.root.querySelector('#lg-guest').onclick = () => this.enter(null);
    const adm = this.root.querySelector('#lg-admin'); if (adm) adm.onclick = () => this.renderPin({ name: '관리자 계정', admin: true }, '로그인', async (pin) => { if (await Auth.verifyAdminPin(pin)) this.enter(Auth.admin()); else return '비밀번호가 맞지 않습니다'; });
    this.bindCloud();
    const first = this.root.querySelector(Cloud.sess() ? '#lg-ccont' : '#lg-uid'); if (first) first.focus();
    this.setKeys(null); // Enter는 포커스된 버튼(기본: 계속하기)이 처리
  },
  // ── 온라인 계정 로그인칸 [사용자 요청]
  cloudBlock() {
    const s = typeof Cloud !== 'undefined' && Cloud.sess();
    if (s) return `<div class="lg-cloud"><div class="lg-ccap">☁ 온라인 계정</div>
      <div class="lg-row"><button class="lg-cont" id="lg-ccont"><span class="lg-cont-t">▶ 계속하기 — ${this.esc(s.id)} ☁</span><span class="lg-sum">서버의 최신 진행도를 받아 시작${s.dirty ? ' · <b class="lg-run">올리지 못한 진행 있음</b>' : ''}</span></button></div>
      <button class="lg-link" id="lg-cout">다른 아이디로 로그인 (이 기기에서 로그아웃)</button></div>`;
    return `<div class="lg-cloud"><div class="lg-ccap">☁ 온라인 계정 로그인</div>
      <input class="lg-in" id="lg-uid" maxlength="12" placeholder="아이디" autocomplete="username" autocapitalize="off" spellcheck="false">
      <input class="lg-in" id="lg-upw" type="password" maxlength="64" placeholder="비밀번호" autocomplete="current-password">
      <label class="lg-chk"><input type="checkbox" id="lg-cauto" checked> 자동 로그인</label>
      <div class="lg-err" id="lg-cerr"></div>
      <div class="lg-row2"><button class="lg-btn lg-main" id="lg-clogin">로그인</button><button class="lg-btn" id="lg-creg">회원가입</button></div><div class="lg-cwarn" id="lg-cwarn"></div></div>`;
  },
  bindCloud() {
    const $ = (q) => this.root.querySelector(q);
    if ($('#lg-ccont')) { $('#lg-ccont').onclick = () => this.cloudContinue(); $('#lg-cout').onclick = async () => { await Cloud.signOut(); this.renderList('이 기기에서 로그아웃했습니다'); }; return; }
    const id = $('#lg-uid'), pw = $('#lg-upw'), err = $('#lg-cerr'), btn = $('#lg-clogin'); let busy = false;
    Cloud.req('status', {}, 70000).then((r) => { const w = this.root.querySelector('#lg-cwarn'); if (w && r.ok && !r.j.persist) w.textContent = r.j.broken ? '⚠ 서버 계정 저장소를 열 수 없습니다 — 관리자 확인 중' : '⚠ 서버 저장 설정 전이라, 서버가 다시 시작되면 계정이 사라질 수 있어요 (지금은 시험용)'; }).catch(() => {}); // 서버가 계정을 영구 저장하는지
    const go = async () => {
      if (busy) return; if (!id.value.trim() || !pw.value) { err.textContent = '아이디와 비밀번호를 입력해 주세요'; return; }
      busy = true; btn.textContent = '서버 연결 중…'; err.textContent = ''; const slow = setTimeout(() => { err.textContent = '서버를 깨우는 중입니다 (최대 1분)…'; err.style.color = '#c8b8e0'; }, 4000);
      try { const p = await Cloud.login(id.value.trim(), pw.value, $('#lg-cauto').checked); clearTimeout(slow); this.enter(p, true); }
      catch (e) { clearTimeout(slow); err.style.color = ''; err.textContent = e.message; btn.textContent = '로그인'; pw.value = ''; pw.focus(); }
      busy = false;
    };
    btn.onclick = go; id.onkeydown = (e) => { if (e.key === 'Enter') pw.focus(); }; pw.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    id.oninput = pw.oninput = () => { err.textContent = ''; };
    $('#lg-creg').onclick = () => this.renderRegister(id.value.trim());
  },
  renderRegister(pre) {
    const locals = Auth.list().filter((p) => !p.cloud && !p.admin && Auth.summary(p));
    this.frame(`<div class="lg-h">☁ 온라인 계정 만들기</div>
      <input class="lg-in" id="lg-uid" maxlength="12" placeholder="아이디 (2~12자 · 한글·영문·숫자·_)" autocomplete="username" autocapitalize="off" spellcheck="false" value="${this.esc(pre || '')}">
      <input class="lg-in" id="lg-upw" type="password" maxlength="64" placeholder="비밀번호 (6자 이상)" autocomplete="new-password">
      <input class="lg-in" id="lg-upw2" type="password" maxlength="64" placeholder="비밀번호 확인" autocomplete="new-password">
      ${locals.length ? `<div class="lg-cap">진행도 가져오기</div><select class="lg-in" id="lg-from"><option value="">새로 시작</option>${locals.map((p) => `<option value="${p.id}">이 기기 계정 '${this.esc(p.name)}' — ${this.sumLine(p).replace(/<[^>]+>/g, '')}</option>`).join('')}</select>` : ''}
      <label class="lg-chk"><input type="checkbox" id="lg-cauto" checked> 자동 로그인</label>
      <div class="lg-err" id="lg-err"></div>
      <button class="lg-btn lg-main" id="lg-ok">만들고 시작하기</button><button class="lg-btn" id="lg-back">뒤로 (Esc)</button>
      <div class="lg-note">비밀번호는 서버에 암호화(해시)해서 보관되고, 이 기기에는 저장하지 않습니다. 잊어버리면 찾을 수 없으니 꼭 기억해 두세요.</div>`);
    const $ = (q) => this.root.querySelector(q), err = $('#lg-err'), ok = $('#lg-ok'); let busy = false;
    const go = async () => {
      if (busy) return; const id = $('#lg-uid').value.trim(), pw = $('#lg-upw').value;
      if (!/^[A-Za-z0-9_가-힣]{2,12}$/.test(id)) { err.textContent = '아이디는 2~12자 (한글·영문·숫자·_)로 정해 주세요'; return; }
      if (pw.length < 6) { err.textContent = '비밀번호는 6자 이상으로 정해 주세요'; return; }
      if (pw !== $('#lg-upw2').value) { err.textContent = '비밀번호 확인이 맞지 않습니다'; return; }
      const from = $('#lg-from') && $('#lg-from').value ? locals.find((p) => p.id === $('#lg-from').value) : null;
      busy = true; ok.textContent = '서버 연결 중…'; err.textContent = '';
      try { const p = await Cloud.register(id, pw, from, $('#lg-cauto').checked); this.enter(p, true); }
      catch (e) { err.textContent = e.message; ok.textContent = '만들고 시작하기'; }
      busy = false;
    };
    ok.onclick = go; $('#lg-upw2').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    $('#lg-back').onclick = () => this.renderList();
    this.setKeys((e) => { if (e.key === 'Escape') this.renderList(); });
    $('#lg-uid').focus();
  },
  async cloudContinue() { // 저장해 둔 로그인으로: 서버의 최신 진행도를 받고 시작 (서버가 안 되면 이 기기 저장본으로 계속할 수 있음)
    const s = Cloud.sess(); if (!s) { this.renderList(); return; }
    this.frame(`<div class="lg-h">☁ ${this.esc(s.id)}</div><div class="lg-msg" id="lg-wait">서버에서 진행도를 받는 중…</div>
      <button class="lg-btn" id="lg-off" style="display:none">이 기기 저장본으로 계속 (나중에 서버에 올림)</button><button class="lg-btn" id="lg-back">뒤로</button>`);
    const $ = (q) => this.root.querySelector(q); let done = false;
    const slow = setTimeout(() => { if (done) return; $('#lg-wait').textContent = '서버를 깨우는 중입니다 (최대 1분)…'; $('#lg-off').style.display = ''; }, 5000);
    $('#lg-off').onclick = () => { done = true; clearTimeout(slow); this.enter(Cloud.offline(), true, '서버 연결 없이 시작 — 진행도는 서버가 깨어나면 올립니다'); };
    $('#lg-back').onclick = () => { done = true; clearTimeout(slow); this.renderList(); };
    try { const r = await Cloud.resume(); if (done) return; done = true; clearTimeout(slow); this.enter(r.p, true, r.note); }
    catch (e) { if (done) return; clearTimeout(slow); $('#lg-wait').textContent = e.message; if (Cloud.sess()) $('#lg-off').style.display = ''; else { done = true; this.renderList(e.message); } }
  },
  pick(p) {
    if (!p.pinHash) { this.enter(p); return; }
    this.renderPin(p, '로그인', async (pin) => {
      if (await Auth.verify(p, pin)) this.enter(p); else return p.admin ? '비밀번호가 맞지 않습니다' : 'PIN이 맞지 않습니다';
    });
  },
  askDelete(p) {
    const go = async (pin) => {
      if (p.pinHash && !(await Auth.verify(p, pin))) return p.admin ? '비밀번호가 맞지 않습니다' : 'PIN이 맞지 않습니다';
      Auth.remove(p); if (Auth.getAuto() && Auth.getAuto().id === p.id) Auth.setAuto(null);
      this.renderList(`'${p.name}' 계정을 삭제했습니다`);
    };
    if (p.pinHash) this.renderPin(p, '삭제', go, '이 계정의 진행도가 모두 지워집니다');
    else this.renderConfirm(`'${p.name}' 계정과 진행도를 모두 지울까요?`, () => go(''));
  },
  renderPin(p, verb, onOk, warn) {
    this.frame(`<div class="lg-h">${this.esc(p.name)} — ${verb}</div>${warn ? `<div class="lg-msg">${this.esc(warn)}</div>` : ''}
      ${p.admin ? '<input class="lg-in" id="lg-pin" type="password" placeholder="관리자 비밀번호" autocomplete="off">' : '<input class="lg-in lg-pin" id="lg-pin" type="password" inputmode="numeric" placeholder="PIN 4자리" autocomplete="off">'}
      <div class="lg-err" id="lg-err"></div>
      <button class="lg-btn lg-main" id="lg-ok">${verb}</button><button class="lg-btn" id="lg-back">뒤로 (Esc)</button>`);
    const inp = this.root.querySelector('#lg-pin'), err = this.root.querySelector('#lg-err');
    let busy = false;
    const ok = async () => { if (busy) return; busy = true; const e = await onOk(inp.value); busy = false; if (e) { err.textContent = e; inp.value = ''; inp.focus(); } };
    this.root.querySelector('#lg-ok').onclick = ok;
    inp.oninput = p.admin ? () => { err.textContent = ''; } // 관리자: 글자 그대로, Enter로 확인
      : () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 4); err.textContent = ''; if (inp.value.length === 4) ok(); }; // 4자리면 자동 확인
    inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    this.root.querySelector('#lg-back').onclick = () => this.renderList();
    this.setKeys((e) => { if (e.key === 'Escape') this.renderList(); });
    inp.focus();
  },
  renderConfirm(text, onYes) {
    this.frame(`<div class="lg-msg">${this.esc(text)}</div><button class="lg-btn lg-danger" id="lg-yes">삭제</button><button class="lg-btn" id="lg-back">취소 (Esc)</button>`);
    this.root.querySelector('#lg-yes').onclick = onYes;
    this.root.querySelector('#lg-back').onclick = () => this.renderList();
    this.setKeys((e) => { if (e.key === 'Escape') this.renderList(); });
    this.root.querySelector('#lg-back').focus();
  },
  renderNew() {
    this.frame(`<div class="lg-h">새 계정</div>
      <input class="lg-in" id="lg-name" maxlength="12" placeholder="닉네임 (1~12자)" autocomplete="off">
      <input class="lg-in lg-pin" id="lg-pin" type="password" inputmode="numeric" placeholder="PIN 4자리 (선택 · 비워도 됨)" autocomplete="off">
      <label class="lg-chk"><input type="checkbox" id="lg-auto" ${this.auto ? 'checked' : ''}> 이 기기에서 다음부터 바로 시작</label>
      <div class="lg-err" id="lg-err"></div>
      <button class="lg-btn lg-main" id="lg-ok">만들고 시작하기</button><button class="lg-btn" id="lg-back">뒤로 (Esc)</button>`);
    const name = this.root.querySelector('#lg-name'), pin = this.root.querySelector('#lg-pin'), err = this.root.querySelector('#lg-err');
    const auto = this.root.querySelector('#lg-auto'); auto.onchange = () => { this.auto = auto.checked; };
    const ok = async () => {
      try { const p = await Auth.create(name.value, pin.value); this.enter(p); } catch (e) { err.textContent = e.message; }
    };
    this.root.querySelector('#lg-ok').onclick = ok;
    name.onkeydown = (e) => { if (e.key === 'Enter') { if (name.value.trim()) pin.focus(); else err.textContent = '닉네임을 입력해 주세요'; } };
    name.oninput = () => { err.textContent = ''; };
    pin.oninput = () => { pin.value = pin.value.replace(/\D/g, '').slice(0, 4); };
    pin.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    this.root.querySelector('#lg-back').onclick = () => this.renderList();
    this.setKeys((e) => { if (e.key === 'Escape') this.renderList(); });
    name.focus();
  },
  enter(p, cloud, note) {
    if (!cloud) { Auth.setAuto(p && this.auto && !p.admin ? p : null); if (typeof Cloud !== 'undefined' && Cloud.sess()) Cloud.patch({ auto: false }); } // 관리자는 자동 로그인 안 됨 · 이 기기 계정을 고르면 온라인 자동 로그인은 끔
    else Auth.setAuto(null);
    this.hide(); SFX.unlock(); SFX.play('clear'); this.game.login(p);
    if (cloud && note) this.game.showBanner('☁ 온라인 계정', note, '#9ad8ff');
    else if (cloud) this.game.showBanner(`환영합니다, ${p.name}! ☁`, '온라인 계정 — 진행도가 서버에 저장돼 다른 기기에서도 이어서 할 수 있어요', '#9ad8ff');
  }
};
