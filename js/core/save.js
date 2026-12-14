'use strict';
// ════════════════════════════════════════════
// 저장 (로비 진행도: 로비 재화(bank), 해금 캐릭터, 발견 무기)
//  bank: 로비 재화 보유량. 예전 저장의 로비 골드는 같은 칸이라 그대로 이어짐
// ════════════════════════════════════════════
const SAVE_KEY = 'project_dungeon_save_v1';
// 화면 연출 설정: 계정 진행도와 분리해 이 기기에 저장 (게스트 포함)
const VISUAL_SETTINGS_KEY = 'pd_visual_settings_v1';
const VISUAL_SETTINGS = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(VISUAL_SETTINGS_KEY) || 'null');
    return { screenShake: !(s && s.screenShake === false) };
  } catch (e) { return { screenShake: true }; }
})();
function screenShakeEnabled() { return VISUAL_SETTINGS.screenShake !== false; }
function setScreenShakeEnabled(on) {
  VISUAL_SETTINGS.screenShake = !!on;
  try { localStorage.setItem(VISUAL_SETTINGS_KEY, JSON.stringify(VISUAL_SETTINGS)); } catch (e) { /* 저장소 사용 불가 */ }
  return VISUAL_SETTINGS.screenShake;
}
function freeHeroes() { return DATA_HEROES.filter((h) => h.price === 0).map((h) => h.id); } // 기본 해금 (가격 0)
function defaultSave() {
  return { bank: 0, unlocked: freeHeroes(), selected: 'hero_swordsman', armory: [], loadout: null,
    discovered: DATA_HEROES.map((h) => h.startWeapon), clears: 0, bestStage: 0,
    prologueSeen: false, sanctumReached: false, treasures: [], treasureEquipped: null, excalToOrion: true, /* 새 저장은 변환 대상 아님 */ run: null, runReviveUsed: false, jobLv: {}, skins: [], skinOn: {}, giftsUsed: [], lineChoice: {}, deepCheckpointArchive: {}, coopRuns: {}, coopRecords: {}, coopStats: {}, mileage: 0, shards: {}, supplyStash: {}, legIntroSeen: [], achievements: [], achUnclaimed: [] };
}
// 깨진 저장 정리: 형식이 이상한 칸은 기본값으로 (게임이 멈추거나 이어하기 창에 갇히지 않게)
function sanitizeSave(s) {
  const D = defaultSave();
  if (!s || typeof s !== 'object' || Array.isArray(s)) return D;
  for (const k of ['unlocked', 'armory', 'discovered', 'treasures', 'skins', 'giftsUsed', 'legIntroSeen', 'achievements', 'achUnclaimed']) if (!Array.isArray(s[k])) s[k] = D[k];
  for (const k of ['jobLv', 'skinOn', 'lineChoice', 'coopRuns', 'coopRecords', 'coopStats', 'shards', 'supplyStash']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = D[k];
  for (const k of ['bank', 'clears', 'bestStage', 'mileage']) if (typeof s[k] !== 'number' || !isFinite(s[k])) s[k] = D[k];
  if (s.stats && typeof s.stats !== 'object') s.stats = {};
  for (const k of ['guild', 'merlin', 'babylon', 'uniqueRecords', 'uniqueQuest']) if (s[k] && (typeof s[k] !== 'object' || Array.isArray(s[k]))) delete s[k]; // 다시 만들어짐
  if (s.supplies && !Array.isArray(s.supplies)) s.supplies = [];
  if (s.deepCheckpoints && (typeof s.deepCheckpoints !== 'object' || Array.isArray(s.deepCheckpoints))) s.deepCheckpoints = {};
  if (s.deepCheckpointArchive && (typeof s.deepCheckpointArchive !== 'object' || Array.isArray(s.deepCheckpointArchive))) s.deepCheckpointArchive = {};
  if (s.gambleCards && !(Array.isArray(s.gambleCards) && s.gambleCards.length === 3)) s.gambleCards = null;
  const r = s.run, okRun = r && typeof r === 'object' && DATA_HEROES.some((h) => h.id === r.hero) && Number.isInteger(r.worldIdx) && r.worldIdx >= 0 && Number.isInteger(r.levelIdx) && r.levelIdx >= 0 && r.levelIdx < STAGES_PER_WORLD && r.p && typeof r.p === 'object' && Array.isArray(r.p.weapons);
  if (r && !okRun) s.run = null; // 이어하기 기록이 깨졌으면 버림
  if (!DATA_HEROES.some((h) => h.id === s.selected)) s.selected = D.selected;
  if (s.merlin && s.merlin.quest >= 20 && !s.discovered.includes('weapon_afterglow_001')) s.discovered.push('weapon_afterglow_001'); /* [사용자 결정] 이미 베디비어를 이긴 유저에게도 잔광의 성검 */
  if (s.merlin && s.merlin.quest >= 22 && !s.treasures.includes('treasure_scabbard')) s.treasures.push('treasure_scabbard'); /* 칼집 보상 이전에 아서 왕을 이긴 저장 → 캄란이 영영 잠기지 않게 */
  if (!s.excalToOrion) { /* [사용자 결정] 1회 변환: 지금 가진 엑스칼리버 → 오리온의 활 (이미 있으면 겹치지 않게) · 장착·이어하기·심층 기록 속 보구도 함께 */
    const X = 'treasure_excalibur', O = 'treasure_orion_bow';
    if (s.treasures.includes(X)) { s.treasures = s.treasures.filter((t) => t !== X); if (!s.treasures.includes(O)) s.treasures.push(O); }
    if (s.treasureEquipped === X) s.treasureEquipped = O;
    const walk = (o, d) => { if (!o || typeof o !== 'object' || d > 5) return; for (const k of Object.keys(o)) { if (k === 'treasure' && o[k] === X) o[k] = O; else walk(o[k], d + 1); } };
    for (const k of ['run', 'deepCheckpoints', 'deepCheckpointArchive', 'coopRuns']) walk(s[k], 0);
    s.excalToOrion = true;
  }
  return s;
}
// 로그인한 계정의 저장 칸 (게스트는 저장하지 않음)
function loadSave() {
  if (!Auth.current) return defaultSave();
  try {
    const raw = localStorage.getItem(Auth.saveKeyOf(Auth.current));
    if (raw) { const o = JSON.parse(raw); if (o && typeof o === 'object' && !('excalToOrion' in o)) o.excalToOrion = false; /* 예전 저장 → 엑스칼리버 변환 대상 */ const s = sanitizeSave(Object.assign(defaultSave(), o)); for (const id of freeHeroes()) if (!s.unlocked.includes(id)) s.unlocked.push(id); return s; } // 나중에 기본 해금된 직업도 열어 줌
  } catch (e) { /* 저장소 사용 불가 */ }
  return defaultSave();
}
function writeSave(s) {
  if (!Auth.current) return;
  try { localStorage.setItem(Auth.saveKeyOf(Auth.current), JSON.stringify(s)); } catch (e) { /* 무시 */ }
  Auth.touch();
  if (Auth.current.cloud && typeof Cloud !== 'undefined') Cloud.markDirty(); // 온라인 계정: 잠시 모았다가 서버에 올림
}
