'use strict';
// ════════════════════════════════════════════
// 온라인 계정 (서버 계정 · 기기 간 진행도 동기화) [사용자 요청: 시작화면 로그인칸 — 서버 계정]
//  · 아이디 + 비밀번호 → 서버에 계정, 진행도(세이브)를 서버에 올려 두고 어느 기기에서든 같은 진행도
//  · 비밀번호는 scrypt 해시로만 보관 (원문은 저장·기록하지 않음). 로그인하면 무작위 토큰(30일)을 주고, 서버엔 토큰의 해시만 보관
//  · 저장: 메모리 → 서버 파일 + (ACCT_KEY가 있을 때만) GitHub 저장소의 accounts 브랜치에 AES-256-GCM으로 암호화해서 저장
//    ※ 저장소가 공개라서 암호화 없이 올리지 않음. ACCT_KEY가 없으면 서버가 다시 시작될 때 계정이 사라질 수 있음 (status.persist=false)
//  · IP는 로그인 시도 횟수 제한에만 메모리에서 잠깐 씀 (저장하지 않음)
// ════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const FILE = path.join(__dirname, 'accounts.enc');
const KEY = process.env.ACCT_KEY ? crypto.createHash('sha256').update('pd-acct:' + process.env.ACCT_KEY).digest() : null;
const GH = { token: process.env.GH_TOKEN || '', repo: process.env.ACCT_REPO || process.env.GH_REPO || '', branch: process.env.ACCT_BRANCH || 'accounts', file: 'accounts.enc', sha: null };
const PERSIST = !!(KEY && GH.token && GH.repo);
const LIM = { maxUsers: 5000, saveBytes: 1500000, tokenDays: 30, sessionsPerUser: 8 };
const ID_RE = /^[A-Za-z0-9_가-힣]{2,12}$/;
const RESERVED = new Set(['게스트', '관리자', 'admin', 'guest']);

let db = { v: 1, at: 0, users: {}, sessions: {} }; // users[idKey] = { id, salt, hash, created, last, rev, t, save } · sessions[tokenHash] = { u, exp }
let dirty = false, ready = false, broken = false, remoteOk = false; // broken: 저장된 파일을 못 엶 (키가 다름 등) → 덮어쓰지 않음 · remoteOk: GitHub 사본을 확인함

// ── 암호화 파일 (PDA1 + iv(12) + tag(16) + gzip(JSON) 암호문)
function pack(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const enc = Buffer.concat([c.update(zlib.gzipSync(Buffer.from(JSON.stringify(obj)))), c.final()]);
  return Buffer.concat([Buffer.from('PDA1'), iv, c.getAuthTag(), enc]);
}
function unpack(buf) {
  if (!buf || buf.length < 32 || buf.slice(0, 4).toString() !== 'PDA1') throw new Error('bad file');
  const d = crypto.createDecipheriv('aes-256-gcm', KEY, buf.slice(4, 16)); d.setAuthTag(buf.slice(16, 32));
  return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(buf.slice(32)), d.final()])).toString('utf8'));
}
const plainFile = path.join(__dirname, 'accounts.json'); // ACCT_KEY가 없을 때: 서버 안의 파일에만 (공개 저장소엔 올리지 않음)
function writeLocal() {
  if (broken) return;
  try { if (KEY) fs.writeFileSync(FILE, pack(db)); else fs.writeFileSync(plainFile, JSON.stringify(db)); } catch (e) { console.log('accounts file save failed', e.message); }
}
function readLocal() {
  try { if (KEY && fs.existsSync(FILE)) return unpack(fs.readFileSync(FILE)); if (!KEY && fs.existsSync(plainFile)) return JSON.parse(fs.readFileSync(plainFile, 'utf8')); } catch (e) { broken = true; console.log('accounts file load failed', e.message); }
  return null;
}
const ghApi = (p, opt = {}) => fetch('https://api.github.com/repos/' + GH.repo + p, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + GH.token, Accept: 'application/vnd.github+json', 'User-Agent': 'project-dungeon-server' }, opt.headers || {}) }));
async function ghLoad() {
  if (!PERSIST) return null;
  try {
    const r = await ghApi('/contents/' + GH.file + '?ref=' + GH.branch);
    if (r.status === 404) { remoteOk = true; console.log('accounts: no remote file yet'); return null; }
    if (!r.ok) { console.log('accounts: GitHub load failed', r.status); return null; }
    const j = await r.json(); GH.sha = j.sha;
    let buf = j.content ? Buffer.from(j.content, 'base64') : null;
    if (!buf || !buf.length) { const raw = await ghApi('/contents/' + GH.file + '?ref=' + GH.branch, { headers: { Accept: 'application/vnd.github.raw+json' } }); buf = Buffer.from(await raw.arrayBuffer()); } // 1MB가 넘으면 내용은 따로 받음
    try { const o = unpack(buf); remoteOk = true; return o; } catch (e) { broken = true; console.log('accounts: remote file cannot be opened (ACCT_KEY changed?) — will not overwrite'); return null; }
  } catch (e) { console.log('accounts: GitHub load failed', e.message); return null; }
}
let ghBusy = false, ghDirty = false;
async function ghSave() {
  if (!PERSIST || !ghDirty || ghBusy || broken) return; ghBusy = true;
  if (!remoteOk) { const r = await ghLoad(); if (r) merge(r); if (!remoteOk) { ghBusy = false; return; } } // 처음에 GitHub 사본을 못 읽었으면: 읽고 합친 뒤에만 덮어씀
  ghDirty = false;
  try {
    let r = await ghApi('/git/ref/heads/' + GH.branch);
    if (r.status === 404) { const main = await (await ghApi('/git/ref/heads/main')).json(); await ghApi('/git/refs', { method: 'POST', body: JSON.stringify({ ref: 'refs/heads/' + GH.branch, sha: main.object.sha }) }); }
    if (!GH.sha) { const m = await ghApi('/contents/' + GH.file + '?ref=' + GH.branch); if (m.ok) GH.sha = (await m.json()).sha; }
    r = await ghApi('/contents/' + GH.file, { method: 'PUT', body: JSON.stringify({ message: 'accounts update', branch: GH.branch, sha: GH.sha || undefined, content: pack(db).toString('base64') }) });
    if (!r.ok && (r.status === 409 || r.status === 422)) { // GitHub 사본이 그사이 바뀜 (재배포 때 이전 서버가 마지막으로 저장 등) → 읽어서 합친 뒤 다시 저장
      const o = await ghLoad(); if (o) merge(o);
      if (!broken) r = await ghApi('/contents/' + GH.file, { method: 'PUT', body: JSON.stringify({ message: 'accounts update', branch: GH.branch, sha: GH.sha || undefined, content: pack(db).toString('base64') }) }); }
    if (r.ok) GH.sha = (await r.json()).content.sha; else { GH.sha = null; ghDirty = true; console.log('accounts: GitHub save failed', r.status); }
  } catch (e) { ghDirty = true; console.log('accounts: GitHub save failed', e.message); }
  ghBusy = false;
}
function touch() { dirty = true; ghDirty = true; db.at = Date.now(); }
function merge(o) { // 두 사본 합치기: 계정마다 더 최근에 저장된 쪽, 로그인 토큰은 모두
  if (!o || !o.users) return;
  for (const [k, u] of Object.entries(o.users)) { const m = db.users[k]; if (!m || (u.rev || 0) > (m.rev || 0) || ((u.rev || 0) === (m.rev || 0) && (u.last || 0) > (m.last || 0))) db.users[k] = u; }
  Object.assign(db.sessions, o.sessions || {}); db.at = Math.max(db.at || 0, o.at || 0);
}
async function init() {
  merge(readLocal()); merge(await ghLoad());
  ready = true; console.log(`accounts: ${Object.keys(db.users).length} users · persist ${PERSIST ? 'GitHub(encrypted)' : KEY ? 'local file only (no GH_TOKEN)' : 'OFF (set ACCT_KEY)'}`);
}
const readyP = init();
setInterval(() => { if (dirty) { dirty = false; writeLocal(); } }, 30000);
// GitHub 사본: 바뀌면 10초 안에 저장 (예전엔 3분마다 → 재배포 직전 저장이 사라지던 문제)
setInterval(() => { if (ghDirty) ghSave(); }, 10000);
// 재배포 직후: 이전 서버가 꺼지면서 마지막으로 올린 사본을 몇 번 더 읽어 합침 (계정마다 더 최근 rev가 이김)
for (const t of [20, 45, 90, 180]) setTimeout(async () => { if (!PERSIST || broken || ghBusy) return; const o = await ghLoad(); if (o) { const before = JSON.stringify(Object.values(db.users).map((u) => u.rev)); merge(o); if (JSON.stringify(Object.values(db.users).map((u) => u.rev)) !== before) { dirty = true; console.log('accounts: merged newer remote copy'); } } }, t * 1000);
async function flush() { // 서버가 꺼질 때: 진행 중인 저장이 끝나길 기다렸다가 한 번 더
  if (!ready) return; writeLocal(); ghDirty = ghDirty || dirty; dirty = false;
  for (let i = 0; i < 40 && ghBusy; i++) await new Promise((r) => setTimeout(r, 100));
  ghDirty = true; await ghSave(); }

// ── 비밀번호 · 토큰
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k.toString('hex')))));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
function newToken(u) {
  const tok = crypto.randomBytes(32).toString('base64url'), now = Date.now();
  db.sessions[sha(tok)] = { u, exp: now + LIM.tokenDays * 86400000 };
  const mine = Object.entries(db.sessions).filter(([, s]) => s.u === u).sort((a, b) => b[1].exp - a[1].exp); // 계정마다 최근 기기 8개까지만
  for (const [k] of mine.slice(LIM.sessionsPerUser)) delete db.sessions[k];
  for (const [k, s] of Object.entries(db.sessions)) if (s.exp < now) delete db.sessions[k];
  touch(); return tok;
}
function auth(req) {
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.authorization || ''); if (!m) return null;
  const s = db.sessions[sha(m[1])]; if (!s || s.exp < Date.now()) return null;
  const u = db.users[s.u]; return u ? { u, key: sha(m[1]) } : null;
}
// 시도 횟수 제한 (메모리에서만, 10분 창)
const tries = new Map();
function limited(key, max) { const now = Date.now(), t = (tries.get(key) || []).filter((x) => now - x < 600000); tries.set(key, t); if (tries.size > 20000) tries.clear(); return t.length >= max; }
const hit = (key) => { const t = tries.get(key) || []; t.push(Date.now()); tries.set(key, t); };

// ── HTTP
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS' };
function send(res, code, obj) { const raw = Buffer.from(JSON.stringify(obj)); res.writeHead(code, Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, CORS)); res.end(raw); }
function body(req, max) {
  return new Promise((resolve) => { const chunks = []; let n = 0, over = false;
    req.on('data', (c) => { n += c.length; if (n > max) { over = true; req.destroy(); } else chunks.push(c); });
    req.on('end', () => { if (over) return resolve({ __over: true }); try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({ __over: over })); });
}
const pub = (u, withSave) => ({ id: u.id, rev: u.rev || 0, t: u.t || 0, ...(withSave ? { save: u.save || null } : {}) });
function cleanSave(s) {
  if (s == null) return { ok: true, v: null };
  if (typeof s !== 'string' || s.length > LIM.saveBytes) return { ok: false };
  try { const o = JSON.parse(s); if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false }; } catch (e) { return { ok: false }; }
  return { ok: true, v: s };
}

async function handle(req, res, p, ip) {
  if (!p.startsWith('/api/acct/')) return false;
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); res.end(); return true; }
  const route = p.slice('/api/acct/'.length);
  if (route === 'status') { send(res, 200, { ok: true, ready, persist: PERSIST && !broken, broken }); return true; }
  if (!ready) await Promise.race([readyP, new Promise((r) => setTimeout(r, 15000))]);
  if (!ready) { send(res, 503, { error: '서버가 준비 중입니다. 잠시 뒤에 다시 시도해 주세요' }); return true; }
  if (broken) { send(res, 503, { error: '서버 계정 저장소를 열 수 없습니다 (관리자 확인 필요)' }); return true; }
  try {
    if (route === 'register' && req.method === 'POST') {
      const b = await body(req, LIM.saveBytes + 4000); if (b.__over) return send(res, 413, { error: '진행도가 너무 큽니다' }), true;
      if (limited('reg|' + ip, 5)) return send(res, 429, { error: '계정을 너무 많이 만들었습니다. 10분 뒤에 다시 시도해 주세요' }), true;
      const id = String(b.id || '').trim(), pw = String(b.pw || ''), key = id.toLowerCase();
      if (!ID_RE.test(id) || RESERVED.has(key)) return send(res, 400, { error: '아이디는 2~12자 (한글·영문·숫자·_)로 정해 주세요' }), true;
      if (pw.length < 6 || pw.length > 64) return send(res, 400, { error: '비밀번호는 6~64자로 정해 주세요' }), true;
      if (db.users[key]) return send(res, 409, { error: '이미 있는 아이디입니다' }), true;
      if (Object.keys(db.users).length >= LIM.maxUsers) return send(res, 503, { error: '지금은 계정을 더 만들 수 없습니다' }), true;
      const sv = cleanSave(b.save); if (!sv.ok) return send(res, 400, { error: '가져올 진행도가 올바르지 않습니다' }), true;
      hit('reg|' + ip);
      const salt = crypto.randomBytes(16).toString('hex'), now = Date.now();
      db.users[key] = { id, salt, hash: await scrypt(pw, salt), created: now, last: now, rev: sv.v ? 1 : 0, t: sv.v ? now : 0, save: sv.v };
      const token = newToken(key); return send(res, 200, Object.assign({ token }, pub(db.users[key], true))), true;
    }
    if (route === 'login' && req.method === 'POST') {
      const b = await body(req, 4000), id = String(b.id || '').trim(), key = id.toLowerCase(), pw = String(b.pw || '');
      if (limited('ip|' + ip, 20) || limited('id|' + key, 8)) return send(res, 429, { error: '로그인 시도가 너무 많습니다. 10분 뒤에 다시 시도해 주세요' }), true;
      const u = db.users[key];
      const h = await scrypt(pw, u ? u.salt : 'no-user-salt'); // 없는 아이디도 같은 시간이 걸리게
      if (!u || !crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(u.hash, 'hex'))) { hit('ip|' + ip); hit('id|' + key); return send(res, 401, { error: '아이디 또는 비밀번호가 맞지 않습니다' }), true; }
      u.last = Date.now(); const token = newToken(key); return send(res, 200, Object.assign({ token }, pub(u, true))), true;
    }
    const A = auth(req);
    if (!A) return send(res, 401, { error: '다시 로그인해 주세요' }), true;
    const u = A.u;
    if (route === 'save' && req.method === 'GET') { u.last = Date.now(); return send(res, 200, pub(u, true)), true; }
    if (route === 'save' && (req.method === 'PUT' || req.method === 'POST')) {
      const b = await body(req, LIM.saveBytes + 4000); if (b.__over) return send(res, 413, { error: '진행도가 너무 큽니다' }), true;
      const sv = cleanSave(b.save); if (!sv.ok || !sv.v) return send(res, 400, { error: '진행도가 올바르지 않습니다' }), true;
      if (!b.force && Number(b.base) !== (u.rev || 0)) return send(res, 409, Object.assign({ error: '다른 기기에서 저장된 진행도가 있습니다' }, pub(u, false))), true; // 다른 기기가 먼저 저장함
      u.save = sv.v; u.rev = (u.rev || 0) + 1; u.t = Date.now(); u.last = u.t; touch();
      return send(res, 200, pub(u, false)), true;
    }
    if (route === 'logout' && req.method === 'POST') { delete db.sessions[A.key]; touch(); return send(res, 200, { ok: true }), true; }
    if (route === 'password' && req.method === 'POST') {
      const b = await body(req, 4000), old = String(b.old || ''), pw = String(b.pw || '');
      if (limited('id|' + u.id.toLowerCase(), 8)) return send(res, 429, { error: '시도가 너무 많습니다. 10분 뒤에 다시 시도해 주세요' }), true;
      if (!crypto.timingSafeEqual(Buffer.from(await scrypt(old, u.salt), 'hex'), Buffer.from(u.hash, 'hex'))) { hit('id|' + u.id.toLowerCase()); return send(res, 401, { error: '지금 비밀번호가 맞지 않습니다' }), true; }
      if (pw.length < 6 || pw.length > 64) return send(res, 400, { error: '비밀번호는 6~64자로 정해 주세요' }), true;
      u.salt = crypto.randomBytes(16).toString('hex'); u.hash = await scrypt(pw, u.salt);
      const key = u.id.toLowerCase(); for (const [k, s] of Object.entries(db.sessions)) if (s.u === key) delete db.sessions[k]; // 다른 기기는 모두 로그아웃
      const token = newToken(key); return send(res, 200, { ok: true, token }), true;
    }
    send(res, 404, { error: 'not found' }); return true;
  } catch (e) { console.log('accounts error', e && e.message); send(res, 500, { error: '서버 오류' }); return true; }
}

// 랭킹: 온라인 계정 이름인지 · 그 계정으로 로그인한 요청인지 (남의 이름으로 기록 올리기 막기)
function owns(name) { return !!db.users[String(name || '').trim().toLowerCase()]; }
function tokenFor(req, name) { const A = auth(req); return !!(A && A.u.id.toLowerCase() === String(name || '').trim().toLowerCase()); }
module.exports = { handle, flush, PERSIST, owns, tokenFor, _t: { db: () => db, ghSave, touch, ready: () => readyP } }; // _t: 시험용
