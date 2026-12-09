'use strict';
// ════════════════════════════════════════════
// 업적: 평생 기록(save.stats · 최고 기록 · 모은 것)으로 자동 달성 → 결정석 보상 + 알림
//  · 이름·설명은 모두 Claude가 지은 것 [임시] · 목표치와 보상은 [제안]
//  · 저장: save.achievements = [달성한 id] (게스트는 저장되지 않음)
//  · 창: Esc 메뉴 → 업적 (Y)
// ════════════════════════════════════════════
const ACH_STAT = (k) => (s) => s[k] || 0;
const ACH_SAVE = (k) => (s, sv) => sv[k] || 0;
const ACH_LEN = (k) => (s, sv) => (Array.isArray(sv[k]) ? sv[k].length : 0);
// [id, 분류, 이름, 설명, 값 구하기, 목표, 보상(결정석), 히든?]
const ACHIEVEMENTS = [
  ['a_tutorial', '시작', '기초 훈련', '튜토리얼을 끝까지 마침', () => (typeof Tutorial !== 'undefined' && Tutorial.isDone() ? 1 : 0), 1, 10],
  ['a_run1', '시작', '첫 발걸음', '탐험을 한 번 마침', ACH_STAT('runs'), 1, 10],
  ['a_run10', '탐험', '단골 탐험가', '탐험 10번', ACH_STAT('runs'), 10, 30],
  ['a_run50', '탐험', '던전이 집', '탐험 50번', ACH_STAT('runs'), 50, 80],
  ['a_run200', '탐험', '돌아오지 않는 발길', '탐험 200번', ACH_STAT('runs'), 200, 200],
  ['a_stage4', '탐험', '첫 관문', '1-4 도달', ACH_SAVE('bestStage'), 4, 15],
  ['a_stage12', '탐험', '깊어지는 길', '3-4 도달', ACH_SAVE('bestStage'), 12, 40],
  ['a_stage24', '탐험', '절반의 너머', '6-4 도달', ACH_SAVE('bestStage'), 24, 80],
  ['a_stage40', '탐험', '끝에 선 자', '10-4 도달', ACH_SAVE('bestStage'), 40, 150],
  ['a_clear1', '탐험', '귀환자', '탐험을 승리로 끝냄', ACH_SAVE('clears'), 1, 120],
  ['a_clear10', '탐험', '정복자', '승리 10번', ACH_SAVE('clears'), 10, 300],
  ['a_deep1', '심층', '심층의 문턱', '심층 1층 도달', ACH_SAVE('bestDeep'), 1, 40],
  ['a_deep5', '심층', '빛이 닿지 않는 곳', '심층 5층 도달', ACH_SAVE('bestDeep'), 5, 100],
  ['a_deep10', '심층', '심연의 순례자', '심층 10층 도달', ACH_SAVE('bestDeep'), 10, 200],
  ['a_deep20', '심층', '바닥을 본 자', '심층 20층 도달', ACH_SAVE('bestDeep'), 20, 400],
  ['a_kill100', '전투', '사냥 시작', '몬스터 100마리 처치', ACH_STAT('kills'), 100, 10],
  ['a_kill1k', '전투', '천의 칼날', '몬스터 1,000마리 처치', ACH_STAT('kills'), 1000, 40],
  ['a_kill10k', '전투', '만인적', '몬스터 10,000마리 처치', ACH_STAT('kills'), 10000, 150],
  ['a_kill50k', '전투', '전설의 학살자', '몬스터 50,000마리 처치', ACH_STAT('kills'), 50000, 400],
  ['a_runkill300', '전투', '쉬지 않는 손', '한 번의 탐험에서 300마리 처치', ACH_SAVE('bestKills'), 300, 40],
  ['a_runkill1k', '전투', '피의 행진', '한 번의 탐험에서 1,000마리 처치', ACH_SAVE('bestKills'), 1000, 120],
  ['a_boss1', '전투', '거인 쓰러뜨리기', '보스 처치', ACH_STAT('bosses'), 1, 15],
  ['a_boss10', '전투', '보스 전문가', '보스 10마리 처치', ACH_STAT('bosses'), 10, 50],
  ['a_boss50', '전투', '왕들의 무덤', '보스 50마리 처치', ACH_STAT('bosses'), 50, 150],
  ['a_elite50', '전투', '정예 사냥', '정예 몬스터 50마리 처치', ACH_STAT('elites'), 50, 40],
  ['a_elite300', '전투', '정예의 천적', '정예 몬스터 300마리 처치', ACH_STAT('elites'), 300, 120],
  ['a_react50', '전투', '원소 실험', '원소 반응 50번', ACH_STAT('reactions'), 50, 20],
  ['a_react500', '전투', '반응로', '원소 반응 500번', ACH_STAT('reactions'), 500, 100],
  ['a_skill100', '전투', '손에 익은 기술', '스킬 100번 사용', ACH_STAT('skills'), 100, 15],
  ['a_skill1k', '전투', '기술의 극의', '스킬 1,000번 사용', ACH_STAT('skills'), 1000, 80],
  ['a_gold10k', '수집', '두둑한 주머니', '골드 10,000 모으기 (누적)', ACH_STAT('gold'), 10000, 30],
  ['a_gold100k', '수집', '황금의 손', '골드 100,000 모으기 (누적)', ACH_STAT('gold'), 100000, 150],
  ['a_weap30', '수집', '무기 수집가', '무기 30종 발견', ACH_LEN('discovered'), 30, 30],
  ['a_weap100', '수집', '무기고 관리인', '무기 100종 발견', ACH_LEN('discovered'), 100, 100],
  ['a_weap200', '수집', '살아 있는 도감', '무기 200종 발견', ACH_LEN('discovered'), 200, 250],
  ['a_hero5', '수집', '다재다능', '캐릭터 5명 해금', ACH_LEN('unlocked'), 5, 40],
  ['a_skin1', '수집', '새 옷', '스킨 1개 얻기', ACH_LEN('skins'), 1, 15],
  ['a_skin10', '수집', '옷장', '스킨 10개 얻기', ACH_LEN('skins'), 10, 80],
  ['a_treasure1', '수집', '보구의 주인', '보구 1개 얻기', ACH_LEN('treasures'), 1, 40],
  ['a_quest10', '길드', '믿음직한 손', '길드 퀘스트 10개 완료', ACH_STAT('quests'), 10, 30],
  ['a_quest50', '길드', '길드의 기둥', '길드 퀘스트 50개 완료', ACH_STAT('quests'), 50, 120],
  ['a_hunt10', '길드', '현상금 사냥꾼', '토벌 의뢰 10개 완료', ACH_STAT('hunts'), 10, 60],
  ['a_coop1', '길드', '함께라면', '멀티로 탐험을 한 번 마침', (s, sv) => (sv.coopStats && sv.coopStats.runs) || 0, 1, 30],
  ['a_death10', '시작', '넘어져도 다시', '10번 쓰러지기', ACH_STAT('deaths'), 10, 20, true],
  ['a_luck', '길드', '도박사의 미소', '결정석 도박에서 10번 이김', ACH_STAT('gambleWins'), 10, 30, true]
].map(([id, cat, name, desc, get, n, reward, hidden]) => ({ id, cat, name, desc, get, n, reward, hidden: !!hidden }));
const ACH_CATS = ['전체', '시작', '탐험', '심층', '전투', '수집', '길드'];

function achValue(game, A) { const sv = game.save || {}; try { return Math.min(A.n, Math.max(0, Number(A.get(sv.stats || {}, sv)) || 0)); } catch (e) { return 0; } }
function achDone(game, A) { const L = game.save && game.save.achievements; return !!(L && L.includes(A.id)); }
// 1초마다 확인: 새로 달성한 것 → 기록 · 보상 · 알림 (처음 켜서 한꺼번에 많이 달성하면 알림 1개로 묶음)
function achievementsTick(game, dt) {
  game._achT = (game._achT || 0) - dt; if (game._achT > 0) return; game._achT = 1;
  const sv = game.save; if (!sv || game.admin || game.trialW) return;
  if (!Array.isArray(sv.achievements)) sv.achievements = [];
  const got = [];
  for (const A of ACHIEVEMENTS) if (!sv.achievements.includes(A.id) && achValue(game, A) >= A.n) { sv.achievements.push(A.id); sv.bank = (sv.bank || 0) + A.reward; got.push(A); }
  if (!got.length) return;
  writeSave(sv); SFX.play('clear');
  const Q = (game.achToasts = game.achToasts || []);
  if (got.length > 3) Q.push({ name: `업적 ${got.length}개 달성!`, desc: `${CUR.name} +${got.reduce((a, A) => a + A.reward, 0)}`, t: 0 });
  else for (const A of got) Q.push({ name: A.name, desc: `${A.desc}  ·  ${CUR.name} +${A.reward}`, t: 0 });
}
// 알림: 오른쪽 위에 하나씩 3.2초 (컷신 중에는 기다림)
function drawAchievementToast(ctx, game) {
  const Q = game.achToasts; if (!Q || !Q.length || game.cutscene) return;
  const T = Q[0]; T.t += 1 / 60; const life = 3.2; if (T.t > life) { Q.shift(); return; }
  const k = Math.min(1, T.t * 5, (life - T.t) * 4), w = 176, h = 30, x = VIEW_W - w - 6 + Math.round((1 - k) * 40), y = 6;
  ctx.globalAlpha = k; ctx.fillStyle = 'rgba(20,14,34,0.94)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#ffd84a'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 6, y + 8, 12, 12); ctx.fillStyle = '#7a5a10'; ctx.fillRect(x + 9, y + 11, 6, 6); ctx.fillStyle = '#fff6c0'; ctx.fillRect(x + 7, y + 9, 3, 2); // 작은 훈장
  hudText(ctx, '업적 달성 · ' + T.name, x + 24, y + 4, '#ffd84a', 'left', 8, w - 30);
  hudText(ctx, T.desc, x + 24, y + 17, '#c8c0d8', 'left', 7, w - 30);
  ctx.globalAlpha = 1;
}
// 업적 창
const ACH_ROW_H = 25, ACH_TOP = 46, ACH_ROWS = 8;
function achTabRect(i) { const w = 52, x0 = VIEW_W / 2 - (ACH_CATS.length * (w + 2)) / 2; return { x: x0 + i * (w + 2), y: 26, w, h: 14 }; }
function achList(game, o) { const c = ACH_CATS[o.tab || 0]; return ACHIEVEMENTS.filter((A) => (c === '전체' || A.cat === c) && (!A.hidden || achDone(game, A))); }
function drawAchievementWindow(ctx, game, o) {
  const list = achList(game, o), m = game.input.mouse, doneN = ACHIEVEMENTS.filter((A) => achDone(game, A)).length;
  hudText(ctx, `업적  ${doneN} / ${ACHIEVEMENTS.length}`, VIEW_W / 2, 8, '#ffd84a', 'center', 11);
  ACH_CATS.forEach((c, i) => { const r = achTabRect(i), on = (o.tab || 0) === i; ctx.fillStyle = on ? 'rgba(255,216,74,0.25)' : 'rgba(255,255,255,0.06)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    hudText(ctx, c, r.x + r.w / 2, r.y + 3, on ? '#ffd84a' : '#aaa', 'center', 8); });
  const max = Math.max(0, list.length - ACH_ROWS); o.scroll = Math.max(0, Math.min(max, o.scroll || 0));
  list.slice(o.scroll, o.scroll + ACH_ROWS).forEach((A, i) => {
    const x = 40, y = ACH_TOP + i * ACH_ROW_H, w = VIEW_W - 80, done = achDone(game, A), v = done ? A.n : achValue(game, A), hov = m.x >= x && m.x <= x + w && m.y >= y && m.y < y + ACH_ROW_H - 3;
    ctx.fillStyle = done ? 'rgba(255,216,74,0.10)' : hov ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)'; ctx.fillRect(x, y, w, ACH_ROW_H - 3);
    ctx.fillStyle = done ? '#ffd84a' : '#4a4060'; ctx.fillRect(x, y, 2, ACH_ROW_H - 3);
    hudText(ctx, (done ? '✓ ' : '') + A.name, x + 8, y + 3, done ? '#ffd84a' : '#ffffff', 'left', 9, 150);
    hudText(ctx, A.desc, x + 8, y + 13, done ? '#b8a870' : '#a898c0', 'left', 7, 200);
    hudText(ctx, `${CUR.name} ${A.reward}`, x + w - 6, y + 3, done ? '#8a7a50' : CUR.color || '#9ad8ff', 'right', 7);
    const bw = 90, bx = x + w - bw - 6, by = y + 14; ctx.fillStyle = '#1a1428'; ctx.fillRect(bx, by, bw, 4); ctx.fillStyle = done ? '#ffd84a' : '#7ab8ff'; ctx.fillRect(bx, by, Math.round(bw * v / A.n), 4);
    hudText(ctx, `${Math.floor(v).toLocaleString()}/${A.n.toLocaleString()}`, bx - 4, y + 12, '#8878a0', 'right', 7);
  });
  const hid = ACHIEVEMENTS.filter((A) => A.hidden && !achDone(game, A) && (ACH_CATS[o.tab || 0] === '전체' || A.cat === ACH_CATS[o.tab || 0])).length;
  if (hid) hudText(ctx, `??? 숨겨진 업적 ${hid}개`, VIEW_W / 2, ACH_TOP + Math.min(list.length, ACH_ROWS) * ACH_ROW_H + 3, '#666', 'center', 8);
  if (!game.profile) hudText(ctx, '게스트는 업적이 저장되지 않아요', VIEW_W / 2, VIEW_H - 28, '#ff9a9a', 'center', 7);
  if (max) hudText(ctx, `휠 / ↑↓ 스크롤  (${o.scroll + 1}~${Math.min(list.length, o.scroll + ACH_ROWS)} / ${list.length})`, VIEW_W - 40, VIEW_H - 16, '#777', 'right', 7);
  hudText(ctx, '클릭: 분류   ·   Y / Esc: 닫기', 40, VIEW_H - 16, '#888', 'left', 7);
}
function updateAchievementWindow(game, input) {
  const o = game.overlay;
  if (input.wasPressed('Escape') || input.wasPressed('KeyY')) { game.overlay = o.back === 'pause' ? { type: 'pause' } : null; return; }
  if (input.wasPressed('Mouse0')) for (let i = 0; i < ACH_CATS.length; i++) { const r = achTabRect(i), m = input.mouse; if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) { o.tab = i; o.scroll = 0; } }
  if (input.wasPressed('ArrowRight')) { o.tab = ((o.tab || 0) + 1) % ACH_CATS.length; o.scroll = 0; }
  if (input.wasPressed('ArrowLeft')) { o.tab = ((o.tab || 0) - 1 + ACH_CATS.length) % ACH_CATS.length; o.scroll = 0; }
  if (input.wasPressed('WheelDown') || input.wasPressed('ArrowDown')) o.scroll = (o.scroll || 0) + 1;
  if (input.wasPressed('WheelUp') || input.wasPressed('ArrowUp')) o.scroll = Math.max(0, (o.scroll || 0) - 1);
}
