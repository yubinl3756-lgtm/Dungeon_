'use strict';
// ════════════════════════════════════════════
// PROJECT: DUNGEON 멀티 서버 (Render 배포용)
//  · 게임 파일(정적)을 그대로 제공 + /ws 웹소켓으로 방 관리·메시지 중계
//  · 게임 계산은 방장(호스트) 브라우저가 하고, 서버는 방 안의 메시지를 전달만 함 (서버 부담 최소)
//  · 방: 대문자 4글자 코드, 최대 4명. 방장이 나가면 남은 사람 중 가장 먼저 들어온 사람이 방장
// ════════════════════════════════════════════
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const Accounts = require('./accounts'); // 온라인 계정 (아이디·비밀번호 → 기기 간 진행도 동기화)
// 마지막 안전장치: 예상 못 한 오류가 나도 서버(방·랭킹)가 통째로 꺼지지 않게 기록만 하고 계속
process.on('uncaughtException', (e) => { console.error('uncaught', e && e.stack || e); });
process.on('unhandledRejection', (e) => { console.error('unhandled', e && e.stack || e); });

const ROOT = path.resolve(__dirname, '..');
const PORT = process.env.PORT || 8080;
const MAX_PLAYERS = 4;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8' };
const BLOCK = ['server', 'tools', 'node_modules', '.git', 'versions', 'dist']; // 밖으로 내보내지 않는 폴더 (dist는 /js 경유로만 서빙)
// [사용자 결정] 배포본 난독화: dist/ 가 있으면 js·index.html·sw.js 를 dist(난독화본)에서 서빙 (없으면 원본 — 로컬 개발)
const DIST = path.join(ROOT, 'dist'), HAS_DIST = fs.existsSync(path.join(DIST, 'js'));
console.log(HAS_DIST ? '[dist] 난독화본 서빙' : '[dist] 없음 — 원본 서빙');
function resolveStatic(rel) { if (HAS_DIST && (rel === 'index.html' || rel === 'sw.js' || rel.startsWith('js' + path.sep) || rel === 'js')) return path.join(DIST, rel); return path.join(ROOT, rel); } // 난독화 대상(js·index·sw)은 항상 dist에서만
// ── 사용량 아끼기 (Render 무료 요금제: 아무도 안 쓰면 잠들게, 오가는 데이터는 작게)
const LIMIT = {
  lobbyIdleMs: 2 * 60 * 1000,  // 방에 안 들어간 연결은 2분 뒤 끊음 → 아무도 없으면 서버가 잠들 수 있게
  roomIdleMs: 10 * 60 * 1000,  // 10분 동안 아무 움직임 없는 방은 닫음 (창만 켜 두고 자리 비움)
  msgPerSec: 80,               // 한 사람이 1초에 보낼 수 있는 메시지 (넘치면 버림)
  maxRooms: 200
};
const fileCache = new Map(); // 경로 → { mtime, etag, raw, gz } : 같은 파일을 매번 읽고 압축하지 않게

// ── 랭킹판 (성적): 메모리 + 파일, GH_TOKEN이 있으면 GitHub 저장소의 별도 브랜치에도 저장 (Render 무료 서버는 재시작하면 파일이 사라짐)
//  분야: stage(최고 도달) · kills(한 판 처치) · deep(심층 깊이) · coop(멀티 최고 도달, 파티 이름)
const SCORE_FILE = path.join(__dirname, 'scores.json');
const SCORE_KEEP = 30;
const GH = { token: process.env.GH_TOKEN || '', repo: process.env.GH_REPO || '', branch: process.env.GH_BRANCH || 'scores', file: 'scores.json', sha: null };
// [사용자 요청] 랭킹판 초기화 + 플레이 데이터(한 판 요약) 기반 기록: 시대(epoch)가 바뀌면 예전 기록은 읽지 않음 (= 초기화)
const SCORE_EPOCH = 2;
let scores = { epoch: SCORE_EPOCH, stage: [], kills: [], deep: [], coop: [] }, scoresDirty = false;
try { const j = JSON.parse(fs.readFileSync(SCORE_FILE, 'utf8')); if (j && j.epoch === SCORE_EPOCH) scores = Object.assign(scores, j); } catch (e) { /* 처음 */ }
for (const cat of ['stage', 'kills', 'deep']) { const before = scores[cat] || []; scores[cat] = before.filter((r) => (Number(r.party) || 1) <= 1); if (scores[cat].length !== before.length) scoresDirty = true; }
const ghApi = async (p, opt = {}) => { const r = await fetch('https://api.github.com/repos/' + GH.repo + p, Object.assign({}, opt, { headers: { Authorization: 'Bearer ' + GH.token, Accept: 'application/vnd.github+json', 'User-Agent': 'project-dungeon-server' } })); return r; };
async function ghLoad() {
  if (!GH.token || !GH.repo) return;
  try { const r = await ghApi('/contents/' + GH.file + '?ref=' + GH.branch);
    if (r.ok) { const j = await r.json(); GH.sha = j.sha; const remote = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')); if (remote.epoch !== SCORE_EPOCH) { scoresDirty = true; console.log('scores: new epoch → reset'); return; } for (const k of ['stage', 'kills', 'deep', 'coop']) for (const row of remote[k] || []) addScoreRow(k, row, true); console.log('scores loaded from GitHub'); }
    else if (r.status === 404) { scoresDirty = true; console.log('no scores file yet → will create'); } // 처음: 빈 랭킹 파일을 만들어 저장이 되는지 바로 확인
    else console.log('GitHub load failed', r.status);
  } catch (e) { console.log('GitHub load failed', e.message); }
}
async function ghSave() {
  if (!GH.token || !GH.repo || !scoresDirty) return; scoresDirty = false;
  try {
    let r = await ghApi('/git/ref/heads/' + GH.branch);
    if (r.status === 404) { const main = await (await ghApi('/git/ref/heads/main')).json(); await ghApi('/git/refs', { method: 'POST', body: JSON.stringify({ ref: 'refs/heads/' + GH.branch, sha: main.object.sha }) }); }
    r = await ghApi('/contents/' + GH.file, { method: 'PUT', body: JSON.stringify({ message: 'scores update', branch: GH.branch, sha: GH.sha || undefined, content: Buffer.from(JSON.stringify(scores)).toString('base64') }) });
    if (r.ok) GH.sha = (await r.json()).content.sha; else { if (r.status === 409 || r.status === 422) GH.sha = null; scoresDirty = true; console.log('GitHub save failed', r.status); }
  } catch (e) { scoresDirty = true; console.log('GitHub save failed', e.message); }
}
const SCORE_SORT = { stage: (a, b) => b.stage - a.stage || b.kills - a.kills, kills: (a, b) => b.kills - a.kills || b.stage - a.stage, deep: (a, b) => b.deep - a.deep || b.stage - a.stage, coop: (a, b) => b.stage - a.stage || b.kills - a.kills };
const SCORE_VAL = { stage: (r) => r.stage, kills: (r) => r.kills, deep: (r) => r.deep, coop: (r) => r.stage };
// 랭킹 칭호: 길드 칭호 id만 받음 (js/data/guild.js의 GUILD_TITLES와 같은 목록 — 아무 글자나 띄우지 못하게)
const TITLE_IDS = new Set(['t_first', 't_boss', 't_slayer', 't_element', 't_sanctum', 't_deep', 't_worker', 't_hunter', 't_gambler', 't_merchant', 't_origin', 't_roundtable']);
const cleanTitle = (t) => (TITLE_IDS.has(String(t || '')) ? String(t) : '');
function setTitle(name, title) { /* 그 이름의 기록(파티 제외)에 지금 칭호를 붙임 — 최고 기록이 바뀌지 않아도 칭호는 최신으로 */
  let changed = false; for (const cat of ['stage', 'kills', 'deep']) for (const r of scores[cat]) if (r.name === name && (r.title || '') !== title) { r.title = title; changed = true; }
  if (changed) { scoresDirty = true; markDirty(); } return changed;
}
const titleIpAt = new Map();
// 운영자가 지운 기록: 이 이름의 이 기록은 다시 올라와도(다른 브라우저의 사본 복구 등) 받지 않음 [사용자 요청]
const SCORE_REMOVED = [{ name: 'flowreyu', stage: 352, cats: ['stage', 'deep'] }]; // 기기 변경으로 날아간 계정 복구하며 심층 78 기록 삭제
const scoreRemoved = (cat, row) => SCORE_REMOVED.some((R) => R.name === row.name && R.cats.includes(cat) && Number(row.stage) === R.stage);
function pruneRemoved() { let n = 0; for (const cat of ['stage', 'kills', 'deep', 'coop']) { const before = scores[cat].length; scores[cat] = scores[cat].filter((r) => !scoreRemoved(cat, r)); n += before - scores[cat].length; } if (n) { scoresDirty = true; markDirty(); console.log('removed score rows', n); } }
function addScoreRow(cat, row, quiet) {
  if (scoreRemoved(cat, row)) return false;
  if (cat !== 'coop' && (Number(row.party) || 1) > 1) return false;
  const list = scores[cat], key = cat === 'coop' ? row.party : row.name, i = list.findIndex((x) => (cat === 'coop' ? x.party : x.name) === key);
  if (i >= 0) { if (SCORE_SORT[cat](row, list[i]) >= 0) return false; list.splice(i, 1); } // 같은 이름(파티)은 최고 기록만
  list.push(row); list.sort(SCORE_SORT[cat]); list.length = Math.min(list.length, SCORE_KEEP);
  if (!quiet) scoresDirty = true; markDirty(); return true;
}
const scoreIpAt = new Map();
function submitScore(ip, b) {
  const name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!name || name === '게스트') return '이름이 필요합니다';
  const now = Date.now(), key = ip + '|' + name; if (now - (scoreIpAt.get(key) || 0) < 15000) return '잠시 뒤에 다시 보내 주세요'; // 너무 자주 보내기 막기 (같은 집에서 함께 해도 사람마다 따로)
  if (scoreIpAt.size > 5000) scoreIpAt.clear();
  const n = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const row = { name, hero: String(b.hero || '').slice(0, 32), stage: n(b.stage, 400), label: String(b.label || '').slice(0, 16), deep: n(b.deep, 300), kills: n(b.kills, 50000), party: n(b.partySize, 4) || 1, victory: !!b.victory, at: now, title: cleanTitle(b.title) };
  scoreIpAt.set(key, now);
  if (row.party <= 1) {
    if (row.stage > 0) addScoreRow('stage', row); if (row.kills > 0) addScoreRow('kills', row); if (row.deep > 0) addScoreRow('deep', row);
    setTitle(name, row.title);
  } else if (Array.isArray(b.partyNames)) {
    const names = b.partyNames.map((x) => String(x).replace(/[\u0000-\u001f<>]/g, '').slice(0, 12)).filter(Boolean).slice(0, 4);
    if (names.length > 1) addScoreRow('coop', Object.assign({}, row, { party: names.join(' · ') }));
  }
  return null;
}
// 복구: 서버가 다시 시작돼 기록이 비었을 때, 랭킹을 본 적 있는 브라우저가 가진 사본으로 다시 채움
const restoreIpAt = new Map();
function restoreScores(ip, b) {
  return 0; // [사용자 요청] 랭킹은 서버가 확인한 판으로만 — 브라우저 사본으로 다시 채우지 않음 (초기화가 되살아나지 않게)
  const now = Date.now(); if (now - (restoreIpAt.get(ip) || 0) < 60000) return 0; restoreIpAt.set(ip, now); if (restoreIpAt.size > 5000) restoreIpAt.clear();
  const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n), num = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  let added = 0;
  for (const cat of ['stage', 'kills', 'deep', 'coop']) for (const r of (Array.isArray(b[cat]) ? b[cat] : []).slice(0, SCORE_KEEP)) {
    const name = clean(r.name, 12); if (!name || name === '게스트') continue;
    const row = { name, hero: clean(r.hero, 32), stage: num(r.stage, 400), label: clean(r.label, 16), deep: num(r.deep, 300), kills: num(r.kills, 50000), party: cat === 'coop' ? clean(r.party, 60) : num(r.party, 4) || 1, victory: !!r.victory, at: Math.min(now, num(r.at, now)), title: cat === 'coop' ? '' : cleanTitle(r.title) };
    if (cat === 'coop' && !row.party) continue; if (cat === 'deep' && !row.deep) continue;
    if (addScoreRow(cat, row)) added++;
  }
  return added;
}
// ── 한 판 요약 (플레이 데이터와 같은 내용) → 서버가 확인한 판만 랭킹에 [사용자 요청]
//  · 스테이지 번호로 층 이름·심층 깊이를 서버가 직접 계산 (게임의 js/data/worlds.js를 그대로 읽음)
//  · 걸린 시간·처치 수가 말이 안 되는 판(한 스테이지 6초 미만, 스테이지당 처치 500 초과, 초당 처치 15 초과)은 받지 않음
//  · 플레이 데이터에도 닉네임을 함께 기록 [사용자 요청: 익명 아니게] — IP는 저장하지 않음, 온라인 계정은 로그인 확인 여부(acct)도 표시
const WORLDS = (() => { try { const vm = require('vm'), c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data', 'worlds.js'), 'utf8') + ';this.__w = { DS: DEEP_START, SPW: STAGES_PER_WORLD, label: stageLabel };', c); return c.__w; } catch (e) { console.log('worlds.js load failed', e.message); return null; } })();
const RUN_RULE = { minSecPerStage: 6, maxKillsPerStage: 500, maxKillsPerSec: 15 };
function stageInfo(n) { if (!WORLDS) return null; const w = Math.floor((n - 1) / WORLDS.SPW), l = (n - 1) % WORLDS.SPW; return { deep: w >= WORLDS.DS ? w - WORLDS.DS + 1 : 0, label: String(WORLDS.label(w, l)) }; }
function checkRun(r) { // → { ok, why, stage, deep, label, kills, sec }
  const n = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const stage = n(r.stage, 400), s0 = Math.max(1, Math.min(stage, n(r.stage0, 400) || 1)), kills = n(r.kills, 50000), sec = n(r.sec, 12 * 3600);
  if (stage < 1) return { ok: false, why: 'stage' };
  const info = stageInfo(stage); if (!info) return { ok: false, why: 'server' };
  const played = stage - s0 + 1;
  if (sec < played * RUN_RULE.minSecPerStage) return { ok: false, why: 'too fast' };
  if (kills > played * RUN_RULE.maxKillsPerStage || (sec > 0 && kills / sec > RUN_RULE.maxKillsPerSec)) return { ok: false, why: 'kills' };
  if (n(r.deep, 300) !== info.deep) return { ok: false, why: 'deep mismatch' };
  return { ok: true, stage, deep: info.deep, label: info.label, kills, sec };
}
const runIpAt = new Map();
async function submitRun(ip, b, req) {
  const r = b.run || {}, now = Date.now(); if (!TEL_ID.test(r.hero || '')) return { ok: false, error: 'bad run' };
  const key = ip + '|run'; if (now - (runIpAt.get(key) || 0) < 4000) return { ok: false, error: '잠시 뒤에 다시 보내 주세요', retry: true }; runIpAt.set(key, now); if (runIpAt.size > 5000) runIpAt.clear();
  const C = checkRun(r);
  const who = String(b.who || b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12), acct = !!(who && Accounts.owns(who) && Accounts.tokenFor(req, who));
  if (C.ok && b.tel !== false) telRecord(ip, Object.assign({}, r, { type: 'run', did: b.did, mob: b.mob, stage: C.stage, deep: C.deep, label: C.label, who: who && who !== '게스트' && (acct || !Accounts.owns(who)) ? who : '', acct, party: Array.isArray(b.partyNames) ? b.partyNames.map((x) => String(x).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12)).filter((x) => x && x !== '게스트').slice(0, 4) : [] }), true); // 플레이 데이터 (닉네임 포함)
  if (!C.ok) { console.log('run rejected:', C.why); return { ok: false, error: '기록을 확인하지 못했습니다', why: C.why }; }
  const name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12);
  if (!name || name === '게스트' || b.rank === false) return { ok: true, ranked: false };
  if (Accounts.owns(name) && !Accounts.tokenFor(req, name)) return { ok: true, ranked: false, error: '온라인 계정 이름은 로그인해야 랭킹에 오릅니다' }; // 남의 온라인 계정 이름 사칭 막기
  const party = n4(r.coop), title = cleanTitle(b.title);
  const row = { name, hero: String(r.hero).slice(0, 32), stage: C.stage, label: C.label, deep: C.deep, kills: C.kills, party: party || 1, victory: !!r.victory, at: now, title };
  if (row.party <= 1) { if (row.stage > 0) addScoreRow('stage', row); if (row.kills > 0) addScoreRow('kills', row); if (row.deep > 0) addScoreRow('deep', row); setTitle(name, title); }
  else if (Array.isArray(b.partyNames)) { const names = b.partyNames.map((x) => String(x).replace(/[\u0000-\u001f<>]/g, '').slice(0, 12)).filter(Boolean).slice(0, 4); if (names.length > 1) addScoreRow('coop', Object.assign({}, row, { party: names.join(' · '), title: '' })); }
  return { ok: true, ranked: true };
}
const n4 = (v) => Math.max(0, Math.min(4, Math.floor(Number(v) || 0)));
// 저장은 모아서 (파일 1분, GitHub 5분마다 바뀐 게 있을 때만) + 서버가 꺼질 때(잠들기·재배포) 바로 저장
let fileDirty = false;
const markDirty = () => { fileDirty = true; scoresView = null; };
setInterval(() => { if (fileDirty) { fileDirty = false; try { fs.writeFileSync(SCORE_FILE, JSON.stringify(scores)); } catch (e) { /* 무시 */ } } }, 60000);
setInterval(() => { ghSave(); }, 5 * 60000);
let shuttingDown = false;
process.on('SIGTERM', async () => { if (shuttingDown) return; shuttingDown = true; try { await Promise.race([Accounts.flush(), new Promise((r) => setTimeout(r, 8000))]); } catch (e) { /* 무시 */ } try { fs.writeFileSync(SCORE_FILE, JSON.stringify(scores)); } catch (e) { /* 무시 */ } try { fs.writeFileSync(TEL_FILE, telSnapshot()); } catch (e) { /* 무시 */ } if (telDirty) { telDirty = false; TEL_GH.dirty = true; } try { await Promise.race([Promise.all([ghSave(), telGhSave()]), new Promise((r) => setTimeout(r, 8000))]); } catch (e) { /* 무시 */ } process.exit(0); });
// 보여 줄 랭킹은 분야별 상위 15개만, 한 번 만든 응답(압축본·ETag)을 바뀔 때까지 재사용 → 같은 내용이면 304(내용 없음)
const SCORE_VIEW = 15;
let scoresView = null;
function scoresResponse() {
  if (scoresView) return scoresView;
  const v = { persist: !!(GH.token && GH.repo), epoch: SCORE_EPOCH }; for (const k of ['stage', 'kills', 'deep', 'coop']) v[k] = scores[k].slice(0, SCORE_VIEW).map((r) => ({ name: r.name, hero: r.hero, stage: r.stage, label: r.label, deep: r.deep, kills: r.kills, victory: r.victory, party: r.party, ...(r.title ? { title: r.title } : {}) }));
  const raw = Buffer.from(JSON.stringify(v)); scoresView = { raw, gz: zlib.gzipSync(raw), etag: '"s' + crypto.createHash('sha1').update(raw).digest('base64').slice(0, 12) + '"' };
  return scoresView;
}
ghLoad().then(() => pruneRemoved());

// ── 플레이 데이터 (익명): 한 판 요약을 모아 밸런스 조정에 씀 — 이름·계정·IP는 저장하지 않음
//  저장: 누적 집계(agg) + 최근 1,000판 원본 + 익명 기기 번호 목록 → 파일, GH_TOKEN이 있으면 scores 브랜치의 telemetry.json에도
//  보기: GET /api/telemetry (집계 JSON) · /stats.html (표)
const TEL_FILE = path.join(__dirname, 'telemetry.json'), TEL_GH = { file: 'telemetry.json', sha: null, dirty: false };
let tel = { since: Date.now(), agg: { runs: 0, wins: 0, quits: 0, sec: 0, mob: 0, coop: 0, hero: {}, line: {}, weapon: {}, stage: {}, deathStage: {}, boss: {}, tut: { done: 0, skip: {} } }, recent: [], dids: [], player: {} }, telDirty = false;
try { const j = JSON.parse(fs.readFileSync(TEL_FILE, 'utf8')); if (j && j.agg) tel = j; } catch (e) { /* 처음 */ }
let telDid = new Set(tel.dids || []); if (!tel.player) tel.player = {};
const telIpAt = new Map(), TEL_ID = /^[a-z0-9_]{1,40}$/;
function telBump(map, key, win, stage, kills, sec) { if (!TEL_ID.test(key)) return; const r = map[key] || (map[key] = { n: 0, w: 0, st: 0, k: 0, s: 0 }); r.n++; if (win) r.w++; r.st += stage; r.k += kills; r.s += sec; }
function telRecord(ip, b, checked) {
  const now = Date.now(), rk = ip + '|' + (b.type === 'tut' ? 'tut' : 'run'); if (!checked && now - (telIpAt.get(rk) || 0) < 8000) return false; telIpAt.set(rk, now); /* 너무 자주 보내기 막기 (종류마다 따로) */ if (telIpAt.size > 5000) telIpAt.clear();
  const n = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0))), A = tel.agg, did = /^[a-z0-9]{10}$/.test(b.did || '') ? b.did : '';
  if (did && !telDid.has(did) && telDid.size < 50000) telDid.add(did);
  if (b.type === 'tut') { const st = n(b.step, 20); if (b.skipped) A.tut.skip[st] = (A.tut.skip[st] || 0) + 1; else A.tut.done++; telDirty = true; return true; }
  if (b.type !== 'run' || !TEL_ID.test(b.hero || '')) return false;
  const win = !!b.victory, stage = n(b.stage, 400), kills = n(b.kills, 50000), sec = n(b.sec, 6 * 3600), deep = n(b.deep, 300);
  const weapons = (Array.isArray(b.weapons) ? b.weapons : []).map(String).filter((w) => TEL_ID.test(w)).slice(0, 4);
  A.runs++; if (win) A.wins++; if (b.quit) A.quits++; A.sec += sec; if (b.mob) A.mob++; if (n(b.coop, 4) > 1) A.coop++;
  telBump(A.hero, b.hero, win, stage, kills, sec); if (b.line) telBump(A.line, String(b.line), win, stage, kills, sec);
  for (const w of new Set(weapons)) telBump(A.weapon, w, win, stage, kills, sec);
  A.stage[stage] = (A.stage[stage] || 0) + 1; if (!win && !b.quit) { A.deathStage[stage] = (A.deathStage[stage] || 0) + 1; const bs = String(b.boss || ''); if (TEL_ID.test(bs)) A.boss[bs] = (A.boss[bs] || 0) + 1; }
  const who = String(b.who || '').slice(0, 12); if (!tel.player) tel.player = {}; // 예전 형식 데이터 대비
  if (who && (tel.player[who] || Object.keys(tel.player).length < 20000)) { const P = tel.player[who] || (tel.player[who] = { n: 0, w: 0, k: 0, s: 0, best: 0, bestDeep: 0, last: 0, acct: false, hero: {} }); // 플레이어별 집계 [사용자 요청]
    P.n++; if (win) P.w++; P.k += kills; P.s += sec; P.best = Math.max(P.best, stage); P.bestDeep = Math.max(P.bestDeep, deep); P.last = now; if (b.acct) P.acct = true; P.hero[b.hero] = (P.hero[b.hero] || 0) + 1; }
  for (const nm of new Set(b.party || [])) { if (nm === who || (!tel.player[nm] && Object.keys(tel.player).length >= 20000)) continue; // 멀티: 참가자도 플레이어별 집계에 (캐릭터·처치는 파티 기준이라 판 수·도달·시간만)
    const P = tel.player[nm] || (tel.player[nm] = { n: 0, w: 0, k: 0, s: 0, best: 0, bestDeep: 0, last: 0, acct: false, hero: {} }); P.n++; if (win) P.w++; P.s += sec; P.best = Math.max(P.best, stage); P.bestDeep = Math.max(P.bestDeep, deep); P.last = now; P.hero.coop = (P.hero.coop || 0) + 1; }
  tel.recent.push({ at: now, who, acct: !!b.acct, party: (b.party || []).length > 1 ? b.party.join(' · ') : '', hero: b.hero, line: TEL_ID.test(b.line || '') ? b.line : '', weapons, stage, label: String(b.label || '').slice(0, 12), deep, kills, win, quit: !!b.quit, sec, boss: TEL_ID.test(b.boss || '') ? b.boss : '', bossRoom: !!b.bossRoom, mob: !!b.mob, coop: n(b.coop, 4) || 1 });
  if (tel.recent.length > 1000) tel.recent.splice(0, tel.recent.length - 1000);
  telDirty = true; return true;
}
function telSnapshot() { tel.dids = [...telDid]; return JSON.stringify(tel); }
function telSummary() {
  const A = tel.agg, rows = (m) => Object.entries(m).map(([id, r]) => ({ id, runs: r.n, winRate: +(r.w / r.n).toFixed(3), avgStage: +(r.st / r.n).toFixed(1), avgKills: Math.round(r.k / r.n), avgMin: +(r.s / r.n / 60).toFixed(1) })).sort((a, b) => b.runs - a.runs);
  return { since: tel.since, players: telDid.size, runs: A.runs, wins: A.wins, quits: A.quits, avgMin: A.runs ? +(A.sec / A.runs / 60).toFixed(1) : 0, mobileShare: A.runs ? +(A.mob / A.runs).toFixed(3) : 0, coopRuns: A.coop,
    heroes: rows(A.hero), lines: rows(A.line), weapons: rows(A.weapon), reachedStage: A.stage, deathStage: A.deathStage, bossDeaths: A.boss, tutorial: A.tut, recent: tel.recent.slice(-30).reverse(),
    named: Object.keys(tel.player).length, byPlayer: Object.entries(tel.player).map(([name, P]) => ({ name, acct: P.acct, runs: P.n, wins: P.w, best: P.best, bestDeep: P.bestDeep, avgKills: Math.round(P.k / P.n), hours: +(P.s / 3600).toFixed(1), main: Object.entries(P.hero).sort((a, b) => b[1] - a[1])[0][0], last: P.last })).sort((a, b) => b.last - a.last).slice(0, 200) };
}
async function telGhSave() {
  if (!GH.token || !GH.repo || !TEL_GH.dirty) return; TEL_GH.dirty = false;
  try {
    if (!TEL_GH.sha) { const g = await ghApi('/contents/' + TEL_GH.file + '?ref=' + GH.branch); if (g.ok) TEL_GH.sha = (await g.json()).sha; }
    const r = await ghApi('/contents/' + TEL_GH.file, { method: 'PUT', body: JSON.stringify({ message: 'telemetry update', branch: GH.branch, sha: TEL_GH.sha || undefined, content: Buffer.from(telSnapshot()).toString('base64') }) });
    if (r.ok) TEL_GH.sha = (await r.json()).content.sha; else { if (r.status === 409 || r.status === 422) TEL_GH.sha = null; TEL_GH.dirty = true; console.log('telemetry GitHub save failed', r.status); }
  } catch (e) { TEL_GH.dirty = true; console.log('telemetry GitHub save failed', e.message); }
}
async function telGhLoad() { /* 서버가 다시 시작되면 GitHub에 둔 사본에서 이어 감 (파일이 비어 있을 때만) */
  if (!GH.token || !GH.repo || tel.agg.runs) return;
  try { const r = await fetch('https://api.github.com/repos/' + GH.repo + '/contents/' + TEL_GH.file + '?ref=' + GH.branch, { headers: { Authorization: 'Bearer ' + GH.token, Accept: 'application/vnd.github.raw+json', 'User-Agent': 'project-dungeon-server' } }); // 1MB가 넘어도 받게 raw로
    if (r.ok) { const j = JSON.parse(await r.text()); if (j && j.agg && !tel.agg.runs) { tel = j; if (!tel.player) tel.player = {}; telDid = new Set(tel.dids || []); console.log('telemetry loaded from GitHub'); } } } catch (e) { console.log('telemetry GitHub load failed', e.message); }
}
setInterval(() => { if (telDirty) { telDirty = false; TEL_GH.dirty = true; try { fs.writeFileSync(TEL_FILE, telSnapshot()); } catch (e) { /* 무시 */ } } }, 60000);
setInterval(() => { telGhSave(); }, 10 * 60000);
telGhLoad();

// ── 정적 파일
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent((req.url || '/').split('?')[0]); } catch (e) { res.writeHead(400); res.end('bad request'); return; } // 잘못된 주소(%가 깨진 것 등)로 서버가 꺼지지 않게
  if (p.startsWith('/api/acct/')) { const ip = req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress; Accounts.handle(req, res, p, ip).catch(() => { try { res.writeHead(500); res.end(); } catch (e) { /* 무시 */ } }); return; }
  if (p === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' }); /* 내려받은 파일(zip)로 열어도 서버 깨우기 요청이 막히지 않게 */ res.end('ok ' + rooms.size + ' rooms'); return; }
  if (p === '/api/run') { // 한 판 요약: 플레이 데이터 + (확인되면) 랭킹
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    if (req.method !== 'POST') { res.writeHead(405, cors); res.end(); return; }
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 4000) req.destroy(); });
    req.on('end', async () => { let b = {}; try { b = JSON.parse(body); } catch (e) { /* 무시 */ } const ip = req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress;
      let out; try { out = await submitRun(ip, b || {}, req); } catch (e) { out = { ok: false, error: 'server' }; }
      res.writeHead(out.retry ? 429 : 200, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(JSON.stringify(out)); }); return;
  }
  if (p === '/api/scores') { // 랭킹판
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    if (req.method === 'GET') { const v = scoresResponse(), h = Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', ETag: v.etag, Vary: 'Accept-Encoding' }, cors);
      if ((req.headers['if-none-match'] || '') === v.etag) { res.writeHead(304, h); res.end(); return; }
      const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || ''); if (gz) h['Content-Encoding'] = 'gzip'; res.writeHead(200, h); res.end(gz ? v.gz : v.raw); return; }
    if (req.method === 'POST') { res.writeHead(410, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(JSON.stringify({ ok: false, error: '게임을 새로고침해 주세요 (기록 방식이 바뀌었습니다)' })); return; } // 예전 방식(검증 없는 기록)은 받지 않음
    if (req.method === 'POST_OLD') { let body = ''; req.on('data', (c) => { body += c; if (body.length > 4000) req.destroy(); });
      req.on('end', () => { let b = {}; try { b = JSON.parse(body); } catch (e) { /* 무시 */ } const err = submitScore(req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress, b);
        res.writeHead(err ? 429 : 200, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(JSON.stringify({ ok: !err, error: err })); }); return; }
    res.writeHead(405, cors); res.end(); return;
  }
  if (p === '/api/title' && (req.method === 'POST' || req.method === 'OPTIONS')) { /* 칭호만 갱신 (이미 있는 기록에만, 새 기록은 만들지 않음) */
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); });
    req.on('end', () => { let b = {}; try { b = JSON.parse(body); } catch (e) { /* 무시 */ } const ip = req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress;
      const name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12), key = ip + '|' + name, now = Date.now(); let ok = false;
      if (name && Accounts.owns(name) && !Accounts.tokenFor(req, name)) { /* 온라인 계정 이름은 그 계정으로만 */ }
      else if (name && now - (titleIpAt.get(key) || 0) >= 10000) { titleIpAt.set(key, now); if (titleIpAt.size > 5000) titleIpAt.clear(); ok = setTitle(name, cleanTitle(b.title)); }
      res.writeHead(200, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(JSON.stringify({ ok })); }); return;
  }
  if (p === '/api/scores/restore' && (req.method === 'POST' || req.method === 'OPTIONS')) {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 60000) req.destroy(); });
    req.on('end', () => { let b = {}; try { b = JSON.parse(body); } catch (e) { /* 무시 */ } const ip = req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress;
      const n = restoreScores(ip, b); res.writeHead(200, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(JSON.stringify({ ok: true, added: n })); }); return;
  }
  if (p === '/api/telemetry') { // 익명 플레이 데이터: POST 한 판 요약 · GET 집계
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    if (req.method === 'GET') { res.writeHead(200, Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' }, cors)); res.end(JSON.stringify(telSummary())); return; }
    if (req.method === 'POST') { let body = ''; req.on('data', (c) => { body += c; if (body.length > 3000) req.destroy(); });
      req.on('end', () => { let b = {}; try { b = JSON.parse(body); } catch (e) { /* 무시 */ } const ip = req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress;
        const ok = telRecord(ip, b || {}); res.writeHead(200, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(JSON.stringify({ ok })); }); return; }
    res.writeHead(405, cors); res.end(); return;
  }
  if (p.endsWith('/')) p += 'index.html';
  const rel0 = path.normalize(p).replace(/^[\\/]+/, '');
  if (rel0.startsWith('..') || BLOCK.includes(rel0.split(path.sep)[0])) { res.writeHead(404); res.end('not found'); return; }
  const file = resolveStatic(rel0); // dist(난독화본)가 있으면 그쪽, 없으면 원본
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end('not found'); return; }
    const send200 = (c) => {
      const ver = /[?&]v=[0-9a-f]{6,}/.test(req.url || ''); // 배포본 스크립트는 ?v=내용해시 → 내용이 바뀌면 주소도 바뀌므로 1년 동안 다시 묻지 않음 [최적화]
      const headers = { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': ver ? 'public, max-age=31536000, immutable' : 'no-cache', ETag: c.etag, Vary: 'Accept-Encoding' };
      if ((req.headers['if-none-match'] || '') === c.etag) { res.writeHead(304, headers); res.end(); return; } // 바뀌지 않았으면 내용 없이 응답 (데이터 절약)
      const gz = c.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      if (gz) headers['Content-Encoding'] = 'gzip';
      res.writeHead(200, headers); res.end(gz ? c.gz : c.raw);
    };
    const hit = fileCache.get(file);
    if (hit && hit.mtime === st.mtimeMs) { send200(hit); return; }
    fs.readFile(file, (e2, raw) => {
      if (e2) { res.writeHead(404); res.end('not found'); return; }
      const ext = path.extname(file), c = { mtime: st.mtimeMs, raw, etag: '"' + crypto.createHash('sha1').update(raw).digest('base64').slice(0, 16) + '"' };
      if (['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.md'].includes(ext)) c.gz = zlib.gzipSync(raw, { level: 9 }); // 글 파일은 압축해서 보냄 (약 1/4 크기)
      fileCache.set(file, c); send200(c);
    });
  });
});

// ── 방
const rooms = new Map(); // code → { code, players: [ws...] }
let nextId = 1;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // 헷갈리는 I·O 제외
function newCode() { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; if (!rooms.has(c)) return c; } }
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const info = (ws) => ({ id: ws.id, uid: ws.uid, name: ws.name, hero: ws.hero, host: ws.room && ws.room.players[0] === ws });
function broadcastPlayers(room) { const list = room.players.map(info); for (const p of room.players) send(p, { t: 'players', code: room.code, you: p.id, players: list }); }
function leave(ws) {
  const room = ws.room; if (!room) return;
  room.players = room.players.filter((p) => p !== ws); ws.room = null;
  if (!room.players.length) { rooms.delete(room.code); return; }
  for (const p of room.players) send(p, { t: 'left', id: ws.id });
  broadcastPlayers(room); // 방장이 나갔으면 다음 사람이 방장 (players[0])
}
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, '').slice(0, n);

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 * 1024, // 화면 공유 한 번이 커져도 연결이 끊기지 않게 (보통 수 KB)
  // 압축: 화면 공유(JSON)는 반복이 많아 크게 줄어듦 → Render 전송량 절약. 작은 메시지(위치·핑)는 압축하지 않음
  perMessageDeflate: { threshold: 512, zlibDeflateOptions: { level: 3, memLevel: 7 }, serverMaxWindowBits: 13, clientMaxWindowBits: 13, concurrencyLimit: 4 } });
wss.on('connection', (ws) => {
  ws.id = nextId++; ws.alive = true; ws.room = null; ws.since = Date.now(); ws.win = 0; ws.winAt = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (buf) => {
    const now = Date.now(); if (now - ws.winAt >= 1000) { ws.winAt = now; ws.win = 0; } if (++ws.win > LIMIT.msgPerSec) return; // 너무 많이 보내면 버림
    let m; try { m = JSON.parse(buf); } catch (e) { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; // null·숫자 같은 이상한 메시지는 무시 (서버가 꺼지지 않게)
    if (ws.room && m.t !== 'ping') ws.room.last = now;
    if (m.t === 'create' || m.t === 'join') {
      leave(ws);
      ws.name = clean(m.name, 12) || '모험가'; ws.hero = clean(m.hero, 32); ws.uid = clean(m.uid, 64) || ('session:' + ws.id);
      let room;
      if (m.t === 'create') { if (rooms.size >= LIMIT.maxRooms) { send(ws, { t: 'error', msg: '지금은 방이 너무 많습니다. 잠시 뒤 다시 시도해 주세요' }); return; } room = { code: newCode(), players: [], last: Date.now() }; rooms.set(room.code, room); }
      else {
        room = rooms.get(clean(m.code, 4).toUpperCase());
        if (!room) { send(ws, { t: 'error', msg: '없는 방 코드입니다' }); return; }
        if (room.players.length >= MAX_PLAYERS) { send(ws, { t: 'error', msg: `방이 가득 찼습니다 (최대 ${MAX_PLAYERS}명)` }); return; }
        // 탐험 중인 방에도 들어올 수 있음 → 방장이 로비에 있는 새 사람을 진행 중인 탐험으로 불러옴 (예전엔 '이미 시작한 방'이라 막혀서, 방장이 탐험 중에 나가면 방이 계속 막혔음)
      }
      room.players.push(ws); ws.room = room; room.last = Date.now();
      broadcastPlayers(room);
    } else if (m.t === 'leave') { leave(ws); ws.since = Date.now(); send(ws, { t: 'players', code: null, you: ws.id, players: [] }); }
    else if (m.t === 'profile') { ws.name = clean(m.name, 12) || ws.name; ws.hero = clean(m.hero, 32) || ws.hero; if (ws.room) broadcastPlayers(ws.room); }
    else if (m.t === 'start') { if (ws.room && ws.room.players[0] === ws) ws.room.started = !!m.on; } // 방장이 탐험 시작/종료 → 시작 중에는 새 참가 막음
    else if (m.t === 'relay') { // 방 안의 다른 사람에게 전달 (to: 특정 id, 없으면 나를 뺀 전원)
      const room = ws.room; if (!room) return;
      const out = JSON.stringify({ t: 'relay', from: ws.id, data: m.data });
      for (const p of room.players) if (p !== ws && (!m.to || p.id === m.to) && p.readyState === 1) p.send(out);
    } else if (m.t === 'ping') send(ws, { t: 'pong', at: m.at });
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => { /* 깨진 연결: close가 뒤따름 */ });
  send(ws, { t: 'hello', id: ws.id });
});
// 정리 (30초마다): 끊긴 연결 · 방에 안 들어간 채 오래된 연결 · 오래 조용한 방
setInterval(() => {
  const now = Date.now();
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    if (!ws.room && now - ws.since > LIMIT.lobbyIdleMs) { ws.close(4000, 'idle'); continue; }
    ws.alive = false; ws.ping();
  }
  for (const room of rooms.values()) if (now - room.last > LIMIT.roomIdleMs) {
    for (const p of room.players) { send(p, { t: 'error', msg: '오랫동안 움직임이 없어 방이 닫혔습니다' }); p.room = null; p.close(4001, 'room idle'); }
    rooms.delete(room.code);
  }
}, 10000); // 10초마다 확인 → 끊긴 연결을 20초 안에 정리 (동료 화면이 오래 멈춰 있지 않게)

server.listen(PORT, () => console.log(`PROJECT: DUNGEON server on :${PORT}`));
