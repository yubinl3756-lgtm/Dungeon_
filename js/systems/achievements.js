'use strict';
// ════════════════════════════════════════════
// 업적: 평생 기록(save.stats · 최고 기록 · 모은 것)으로 자동 달성 → 결정석 보상 + 알림
//  · 이름·설명은 Claude가 지은 것 — [사용자 결정] 확정 (임시 아님) · 목표치와 보상은 [제안]
//  · 보상 기준 [제안]: 보통 플레이로 닿기까지 걸리는 탐험 수 T(추정) → 그 무렵 한 판 수입 p(T) × 0.065 × T^0.45 (오래 걸릴수록 크게, 체감)
//    죽음·운·쌓아 두기 업적은 부추기지 않게 작게 고정 — 전체 합계는 500판 평생 수입의 약 5.6%, 처음 20판 수입의 약 21%
//  · 저장: save.achievements = [달성한 id] · save.achUnclaimed = [달성했지만 보상을 아직 안 받은 id] (게스트는 저장되지 않음)
//  · [사용자 결정] 보상은 업적 창에서 직접 받음 (예전에 자동으로 받은 업적은 이미 받은 것으로 침)
//  · 창: Esc 메뉴 → 업적 (Y)
// ════════════════════════════════════════════
const ACH_STAT = (k) => (s, sv) => (s[k] || 0) + ((sv.coopStats && sv.coopStats[k]) || 0); // 혼자 + 멀티에서 한 것 모두 (멀티 기록은 save.coopStats에 따로 쌓임)
const ACH_SAVE = (k) => (s, sv) => sv[k] || 0;
const ACH_BESTKILLS = (s, sv) => Math.max(sv.bestKills || 0, ...Object.values(sv.coopRecords || {}).map((R) => (R && R.bestKills) || 0)); // 한 판 최다 처치 (멀티 파티 기록 포함)
const ACH_CLEARS = (s, sv) => Math.max(sv.clears || 0, (s.sanctums || 0) + ((sv.coopStats && sv.coopStats.sanctums) || 0), sv.sanctumReached ? 1 : 0); // [사용자 결정] 10-4 클리어 횟수 (예전 저장: 귀환 승리 수·성역 도달로 보충)
const ACH_VEIN = (s, sv) => (sv.vein && sv.vein.clears) || 0; // 결정석 광산에서 거신을 쓰러뜨린 날 수
const ACH_FORGE = (s, sv) => Object.values(sv.forge || {}).reduce((a, v) => a + (Number(v) || 0), 0); // 대장간 연구 단계 합
const ACH_FORGE_MAX = typeof BALANCE !== 'undefined' ? Object.values(BALANCE.forge).reduce((a, F) => a + F.max, 0) : 16;
const ACH_HEROES_N = typeof DATA_HEROES !== 'undefined' ? DATA_HEROES.length : 8;
const ACH_HEROCLEARS = (s, sv) => (typeof DATA_HEROES !== 'undefined' ? DATA_HEROES : []).filter((h) => (s['sanctum_' + h.id] || 0) + ((sv.coopStats && sv.coopStats['sanctum_' + h.id]) || 0) > 0).length; // 10-4를 깬 캐릭터 수
const ACH_FAST = (min) => (s, sv) => (sv.bestClearSec && sv.bestClearSec <= min * 60 ? 1 : 0); // 처음부터 한 번에 10-4까지 걸린 시간
const ACH_STORY = (s, sv) => { if (typeof STORY_ARCHIVE === 'undefined') return 0; let n = 0; for (const E of STORY_ARCHIVE) { try { if (E.unlocked(sv)) n++; } catch (e) { /* 없음 */ } } return n; }; // 이야기 보관함에서 열린 기록 수
const ACH_IDS = { skins: () => (typeof SKINS !== 'undefined' ? SKINS : null), discovered: () => (typeof DATA_WEAPONS !== 'undefined' ? DATA_WEAPONS : null), unlocked: () => (typeof DATA_HEROES !== 'undefined' ? DATA_HEROES : null) };
const ACH_LEN = (k) => (s, sv) => { if (!Array.isArray(sv[k])) return 0; const L = ACH_IDS[k] && ACH_IDS[k](); if (!L || !L.length) return sv[k].length; const ok = new Set(L.map((d) => d.id)); return new Set(sv[k].filter((id) => ok.has(id))).size; }; // 지금 게임에 있는 것만, 중복 없이 셈 (없어진 무기·스킨 id는 빼고)
// [id, 분류, 이름, 설명, 값 구하기, 목표, 보상(결정석), 히든?]
const ACHIEVEMENTS = [
  ['a_tutorial', '시작', '기초 훈련', '기본 조작 안내(이동·공격·대시·스킬)를 모두 익힘', () => (typeof Tutorial !== 'undefined' && Tutorial.isDone() ? 1 : 0), 1, 10],
  ['a_run1', '시작', '첫 발걸음', '탐험을 한 번 마침', ACH_STAT('runs'), 1, 10],
  ['a_run10', '탐험', '단골 탐험가', '탐험 10번', ACH_STAT('runs'), 10, 50],
  ['a_run50', '탐험', '던전이 집', '탐험 50번', ACH_STAT('runs'), 50, 220],
  ['a_run200', '탐험', '돌아오지 않는 발길', '탐험 200번', ACH_STAT('runs'), 200, 600],
  ['a_stage4', '탐험', '첫 관문', '1-4 도달', ACH_SAVE('bestStage'), 4, 15],
  ['a_stage12', '탐험', '깊어지는 길', '3-4 도달', ACH_SAVE('bestStage'), 12, 50],
  ['a_stage24', '탐험', '절반의 너머', '6-4 도달', ACH_SAVE('bestStage'), 24, 180],
  ['a_stage40', '탐험', '끝에 선 자', '10-4 도달', ACH_SAVE('bestStage'), 40, 390],
  ['a_clear1', '탐험', '귀환자', '10-4를 깸 (문지기 처치)', ACH_CLEARS, 1, 420],
  ['a_clear10', '탐험', '정복자', '10-4를 10번 깸', ACH_CLEARS, 10, 600],
  ['a_deep1', '심층', '심층의 문턱', '심층 1층 도달', ACH_SAVE('bestDeep'), 1, 430],
  ['a_deep5', '심층', '빛이 닿지 않는 곳', '심층 5층 도달', ACH_SAVE('bestDeep'), 5, 500],
  ['a_deep10', '심층', '심연의 순례자', '심층 10층 도달', ACH_SAVE('bestDeep'), 10, 550],
  ['a_deep20', '심층', '바닥을 본 자', '심층 20층 도달', ACH_SAVE('bestDeep'), 20, 700],
  ['a_kill100', '전투', '사냥 시작', '몬스터 100마리 처치', ACH_STAT('kills'), 100, 10],
  ['a_kill1k', '전투', '천의 칼날', '몬스터 1,000마리 처치', ACH_STAT('kills'), 1000, 20],
  ['a_kill10k', '전투', '만인적', '몬스터 10,000마리 처치', ACH_STAT('kills'), 10000, 110],
  ['a_kill50k', '전투', '전설의 학살자', '몬스터 50,000마리 처치', ACH_STAT('kills'), 50000, 420],
  ['a_runkill300', '전투', '쉬지 않는 손', '한 번의 탐험에서 300마리 처치', ACH_BESTKILLS, 300, 40],
  ['a_runkill1k', '전투', '피의 행진', '한 번의 탐험에서 1,000마리 처치', ACH_BESTKILLS, 1000, 260],
  ['a_boss1', '전투', '거인 쓰러뜨리기', '보스 처치', ACH_STAT('bosses'), 1, 10],
  ['a_boss10', '전투', '보스 전문가', '보스 10마리 처치', ACH_STAT('bosses'), 10, 25],
  ['a_boss50', '전투', '왕들의 무덤', '보스 50마리 처치', ACH_STAT('bosses'), 50, 70],
  ['a_elite50', '전투', '정예 사냥', '정예 몬스터 50마리 처치', ACH_STAT('elites'), 50, 20],
  ['a_elite300', '전투', '정예의 천적', '정예 몬스터 300마리 처치', ACH_STAT('elites'), 300, 55],
  ['a_react50', '전투', '원소 실험', '원소 반응 50번', ACH_STAT('reactions'), 50, 20],
  ['a_react500', '전투', '반응로', '원소 반응 500번', ACH_STAT('reactions'), 500, 110],
  ['a_skill100', '전투', '손에 익은 기술', '스킬 100번 사용', ACH_STAT('skills'), 100, 15],
  ['a_skill1k', '전투', '기술의 극의', '스킬 1,000번 사용', ACH_STAT('skills'), 1000, 50],
  ['a_gold10k', '수집', '두둑한 주머니', '골드 10,000 모으기 (누적)', ACH_STAT('gold'), 10000, 25],
  ['a_gold100k', '수집', '황금의 손', '골드 100,000 모으기 (누적)', ACH_STAT('gold'), 100000, 150],
  ['a_weap30', '수집', '무기 수집가', '무기 30종 발견', ACH_LEN('discovered'), 30, 30],
  ['a_weap100', '수집', '무기고 관리인', '무기 100종 발견', ACH_LEN('discovered'), 100, 130],
  ['a_weap200', '수집', '살아 있는 도감', '무기 200종 발견', ACH_LEN('discovered'), 200, 500],
  ['a_hero5', '수집', '다재다능', '캐릭터 5명 해금', ACH_LEN('unlocked'), 5, 40],
  ['a_skin1', '수집', '새 옷', '스킨 1개 얻기', ACH_LEN('skins'), 1, 30],
  ['a_skin10', '수집', '옷장', '스킨 10개 얻기', ACH_LEN('skins'), 10, 260],
  ['a_treasure1', '수집', '보구의 주인', '보구 1개 얻기', ACH_LEN('treasures'), 1, 260],
  ['a_quest10', '길드', '믿음직한 손', '길드 퀘스트 10개 완료', ACH_STAT('quests'), 10, 40],
  ['a_quest50', '길드', '길드의 기둥', '길드 퀘스트 50개 완료', ACH_STAT('quests'), 50, 180],
  ['a_hunt10', '길드', '현상금 사냥꾼', '토벌 의뢰 10개 완료', ACH_STAT('hunts'), 10, 70],
  ['a_coop1', '길드', '함께라면', '멀티로 탐험을 한 번 마침', (s, sv) => (sv.coopStats && sv.coopStats.runs) || 0, 1, 30],
  ['a_run500', '탐험', '던전의 주민', '탐험 500번', ACH_STAT('runs'), 500, 950],
  ['a_clear25', '탐험', '개선 행진', '10-4를 25번 깸', ACH_CLEARS, 25, 750],
  ['a_clear50', '탐험', '살아 있는 전설', '10-4를 50번 깸', ACH_CLEARS, 50, 900],
  ['a_stage8', '탐험', '두 번째 숲 너머', '2-4 도달', ACH_SAVE('bestStage'), 8, 25],
  ['a_stage32', '탐험', '거의 다 왔다', '8-4 도달', ACH_SAVE('bestStage'), 32, 290],
  ['a_babylon', '탐험', '바빌로니아의 첫 발', '바빌로니아에 발을 들임', (s, sv) => (sv.babylon && sv.babylon.visited ? 1 : 0), 1, 600, true],
  ['a_deep30', '심층', '심연의 밑바닥 아래', '심층 30층 도달', ACH_SAVE('bestDeep'), 30, 800],
  ['a_deep40', '심층', '둥지에 닿은 자', '심층 40층 도달', ACH_SAVE('bestDeep'), 40, 900, true],
  ['a_kill100k', '전투', '끝없는 전장', '몬스터 100,000마리 처치', ACH_STAT('kills'), 100000, 600],
  ['a_runkill2k', '전투', '홀로 군대', '한 번의 탐험에서 2,000마리 처치', ACH_BESTKILLS, 2000, 500],
  ['a_boss100', '전투', '군주 사냥꾼', '보스 100마리 처치', ACH_STAT('bosses'), 100, 130],
  ['a_boss300', '전투', '왕좌를 비우는 자', '보스 300마리 처치', ACH_STAT('bosses'), 300, 340],
  ['a_elite1k', '전투', '정예 학살', '정예 몬스터 1,000마리 처치', ACH_STAT('elites'), 1000, 150],
  ['a_react2k', '전투', '원소의 지휘자', '원소 반응 2,000번', ACH_STAT('reactions'), 2000, 360],
  ['a_skill5k', '전투', '기술의 화신', '스킬 5,000번 사용', ACH_STAT('skills'), 5000, 200],
  ['a_origin500', '전투', '기본기', '캐릭터의 기본 시작 무기로 500마리 처치', ACH_STAT('startKills'), 500, 30],
  ['a_chest10', '수집', '상자 따는 손', '상자 10개 열기', ACH_STAT('chests'), 10, 15],
  ['a_chest100', '수집', '보물 사냥꾼', '상자 100개 열기', ACH_STAT('chests'), 100, 80],
  ['a_chest500', '수집', '빈 상자는 없다', '상자 500개 열기', ACH_STAT('chests'), 500, 340],
  ['a_pick50', '수집', '손이 가는 대로', '던전에서 무기 50번 줍기', ACH_STAT('weaponPicks'), 50, 55],
  ['a_pick300', '수집', '무기 바꿔 들기 장인', '던전에서 무기 300번 줍기', ACH_STAT('weaponPicks'), 300, 310],
  ['a_buy20', '수집', '상점 단골', '던전 상점에서 20번 구매', ACH_STAT('buys'), 20, 35],
  ['a_buy100', '수집', 'VIP 손님', '던전 상점에서 100번 구매', ACH_STAT('buys'), 100, 150],
  ['a_gold1m', '수집', '황금 산맥', '골드 1,000,000 모으기 (누적)', ACH_STAT('gold'), 1000000, 700],
  ['a_weapall', '수집', '모든 무기를 아는 자', '무기 전부 발견', ACH_LEN('discovered'), (typeof DATA_WEAPONS !== 'undefined' ? DATA_WEAPONS.length : 250), 850],
  ['a_heroall', '수집', '모두의 동료', '캐릭터 전부 해금', ACH_LEN('unlocked'), (typeof DATA_HEROES !== 'undefined' ? DATA_HEROES.length : 10), 110],
  ['a_skin25', '수집', '패션 리더', '스킨 25개 얻기', ACH_LEN('skins'), 25, 600],
  ['a_skinleg', '수집', '전설을 입다', '전설 스킨 얻기', (s, sv) => (typeof SKINS !== 'undefined' ? (sv.skins || []).filter((id) => { const K = SKINS.find((k) => k.id === id); return K && K.rarity === 'legendary'; }).length : 0), 1, 450],
  ['a_treasure3', '수집', '보구 수집가', '보구 3개 얻기', ACH_LEN('treasures'), 3, 500],
  ['a_joblv', '수집', '한 우물', '한 캐릭터의 직업 레벨 5 달성', (s, sv) => Math.max(0, ...Object.values(sv.jobLv || {}).map((v) => Number(v) || 0)), 5, 70],
  ['a_joblv10', '수집', '정점', '한 캐릭터의 직업 레벨 최대(10) 달성', (s, sv) => Math.max(0, ...Object.values(sv.jobLv || {}).map((v) => Number(v) || 0)), 10, 260],
  ['a_rich', '수집', '금고지기', `결정석 3,000개를 한꺼번에 보유`, ACH_SAVE('bank'), 3000, 50],
  ['a_quest100', '길드', '길드의 전설', '길드 퀘스트 100개 완료', ACH_STAT('quests'), 100, 330],
  ['a_hunt30', '길드', '이름난 토벌대', '토벌 의뢰 30개 완료', ACH_STAT('hunts'), 30, 200],
  ['a_trade30', '길드', '거래상의 친구', '거래상에게 보급품 30번 구매', ACH_STAT('trades'), 30, 200],
  ['a_coop10', '길드', '든든한 파티', '멀티로 탐험 10번', (s, sv) => (sv.coopStats && sv.coopStats.runs) || 0, 10, 130],
  ['a_coop50', '길드', '전우', '멀티로 탐험 50번', (s, sv) => (sv.coopStats && sv.coopStats.runs) || 0, 50, 500],
  ['a_revive', '시작', '두 번째 기회', '쓰러진 뒤 부활하기', ACH_STAT('revives'), 1, 20, true],
  ['a_death100', '시작', '불굴', '100번 쓰러지기', ACH_STAT('deaths'), 100, 50, true],
  ['a_roundtable', '탐험', '원탁의 자리', '아서 왕에게 인정받음', (s, sv) => (sv.merlin && sv.merlin.quest >= 22 ? 1 : 0), 1, 750, true],
  ['a_death10', '시작', '넘어져도 다시', '10번 쓰러지기', ACH_STAT('deaths'), 10, 20, true],
  ['a_luck', '길드', '도박사의 미소', '결정석 도박에서 10번 이김', ACH_STAT('gambleWins'), 10, 30, true],
  ['a_upg1', '강화', '첫 담금질', '던전 강화대에서 강화 성공', ACH_STAT('upgrades'), 1, 15],
  ['a_upg50', '강화', '대장장이의 손', '강화 성공 50번', ACH_STAT('upgrades'), 50, 90],
  ['a_upg300', '강화', '그치지 않는 망치 소리', '강화 성공 300번', ACH_STAT('upgrades'), 300, 390],
  ['a_upgp5', '강화', '날 선 칼', '무기를 +5까지 강화', ACH_SAVE('bestUpg'), 5, 40],
  ['a_upgp10', '강화', '각성의 불꽃', '무기를 +10까지 강화', ACH_SAVE('bestUpg'), 10, 180],
  ['a_upgp15', '강화', '한계 너머', '무기를 +15까지 강화', ACH_SAVE('bestUpg'), 15, 500],
  ['a_forge5', '강화', '대장간 단골', '대장간 연구를 합쳐서 5단계', ACH_FORGE, 5, 110],
  ['a_keep3', '강화', '대물림', '강화 계승 연구 3단계 (100%)', (s, sv) => (sv.forge && sv.forge.keep) || 0, 3, 450],
  ['a_forgeall', '강화', '대장간의 주인', '대장간 연구를 모두 최고 단계로', ACH_FORGE, ACH_FORGE_MAX, 2500],
  ['a_vein1', '탐험', '첫 곡괭이질', '결정석 광산에서 광맥의 거신 쓰러뜨리기', ACH_VEIN, 1, 100], // [임시] 이름 · 보상 [제안]
  ['a_vein30', '탐험', '광맥의 단골', '결정석 광산을 30일 돌파', ACH_VEIN, 30, 1000],
  ['a_vein_nohit', '탐험', '흠집 하나 없이', '결정석 광산에서 한 대도 맞지 않고 광맥의 거신 쓰러뜨리기', (s, sv) => (sv.vein && sv.vein.nohit) || 0, 1, 500], // [임시] 이름 · 보상 [제안]
  ['a_vein_dodge', '탐험', '기둥 뒤의 생존자', '광맥의 거신의 자폭을 결정 기둥 뒤에서 버티기', (s, sv) => (sv.vein && sv.vein.dodged) || 0, 1, 200],
  ['a_buff50', '전투', '축복받은 자', '축복 50개 고르기', ACH_STAT('buffs'), 50, 55],
  ['a_buff300', '전투', '신들의 총애', '축복 300개 고르기', ACH_STAT('buffs'), 300, 310],
  ['a_tuse50', '전투', '보구 해방', '보구 50번 사용', ACH_STAT('treasureUses'), 50, 330],
  ['a_tuse300', '전투', '전설의 재현', '보구 300번 사용', ACH_STAT('treasureUses'), 300, 600],
  ['a_flaw1', '전투', '흠집 하나 없이', '보스방에서 한 번도 맞지 않고 보스 처치', ACH_STAT('flawless'), 1, 70],
  ['a_flaw10', '전투', '완벽주의자', '보스를 피해 없이 10번 처치', ACH_STAT('flawless'), 10, 330],
  ['a_clutch', '전투', '아슬아슬', '체력 10% 이하로 버티며 보스 처치', ACH_STAT('clutch'), 1, 50, true],
  ['a_hero3c', '탐험', '세 갈래 길', '캐릭터 3명으로 각각 10-4를 깸', ACH_HEROCLEARS, 3, 600],
  ['a_heroallc', '탐험', '모두의 귀환', '모든 캐릭터로 10-4를 깸', ACH_HEROCLEARS, ACH_HEROES_N, 850],
  ['a_speed45', '탐험', '질풍', '처음부터 한 번에(이어하기 없이) 10-4를 45분 안에 깸', ACH_FAST(45), 1, 500],
  ['a_speed30', '탐험', '번개', '처음부터 한 번에 10-4를 30분 안에 깸', ACH_FAST(30), 1, 750],
  ['a_job3', '수집', '다방면의 숙련', '직업 레벨 5 이상인 계열 3개', (s, sv) => Object.values(sv.jobLv || {}).filter((v) => (Number(v) || 0) >= 5).length, 3, 260],
  ['a_pull10', '수집', '뽑기 입문', '스킨 뽑기 10번', ACH_STAT('pulls'), 10, 110],
  ['a_pull100', '수집', '뽑기의 늪', '스킨 뽑기 100번', ACH_STAT('pulls'), 100, 600],
  ['a_title5', '길드', '칭호 수집가', '길드 칭호 5개 얻기', (s, sv) => (typeof GUILD_TITLES !== 'undefined' ? GUILD_TITLES.filter((T) => { try { return T.test(sv.stats || {}, sv); } catch (e) { return false; } }).length : 0), 5, 180],
  ['a_coopclear', '길드', '함께 넘은 문', '멀티로 10-4를 깸', (s, sv) => (sv.coopStats && sv.coopStats.sanctums) || 0, 1, 200],
  ['a_coopboss', '길드', '협공', '멀티로 보스 50마리 처치', (s, sv) => (sv.coopStats && sv.coopStats.bosses) || 0, 50, 260],
  // ── 이야기: 이야기 보관함·숨겨진 인물·비밀 (저장에 남은 진행으로 판정 → 예전 저장도 바로 인정)
  ['a_story5', '이야기', '이야기의 조각', '이야기 보관함 기록 5개 열기', ACH_STORY, 5, 120],
  ['a_story15', '이야기', '이야기꾼', '이야기 보관함 기록 15개 열기', ACH_STORY, 15, 450],
  ['a_story40', '이야기', '이야기의 증인', '이야기 보관함 기록 40개 열기', ACH_STORY, 40, 900],
  ['a_wayland', '이야기', '전설의 대장장이', '대장장이 웨일랜드와 만남', (s, sv) => (sv.wayland && sv.wayland.met ? 1 : 0), 1, 80, true],
  ['a_merlin', '이야기', '후드 속 얼굴', '후드를 쓴 마법사의 정체를 알아냄', (s, sv) => (sv.merlin && sv.merlin.revealed ? 1 : 0), 1, 250, true],
  ['a_camelot', '이야기', '카멜롯으로', '카멜롯으로 가는 길이 열림', (s, sv) => (sv.merlin && sv.merlin.quest >= 5 ? 1 : 0), 1, 450, true],
  ['a_lahire', '이야기', '깃발 아래', '라 이르의 시험을 끝까지 마침', (s, sv) => (sv.lahire && sv.lahire.done ? 1 : 0), 1, 500, true],
  ['a_urec', '이야기', '끊긴 기록', '고유 기록 세 권을 모두 읽음', (s, sv) => (sv.uniqueQuest ? 1 : 0), 1, 650, true],
  ['a_glitch20', '이야기', '오염 조사관', '글리치 20개 조사', (s, sv) => sv.glitches || 0, 20, 500, true],
  ['a_chain', '이야기', '하늘의 사슬', '금빛 사슬 조각을 모두 모아 보구 완성', (s, sv) => (typeof CHAIN_SHARD !== 'undefined' && (sv.treasures || []).includes(CHAIN_SHARD.treasure) ? 1 : 0), 1, 600, true],
  ['a_explorer', '이야기', '최초의 탐험가', '개척자의 마을에서 최초의 탐험가를 만남', (s, sv) => (sv.explorer && sv.explorer.met ? 1 : 0), 1, 700, true],
  ['a_unrec', '이야기', '기록되지 않은 자', '미기록자와 마주함', (s, sv) => (sv.unrecordedMet ? 1 : 0), 1, 800, true],
  ['a_primordial', '이야기', '모든 용의 시작', '태고룡을 쓰러뜨림', (s, sv) => ((sv.scenesSeen || []).includes('primordial_fall') ? 1 : 0), 1, 1000, true],
  ['a_primal', '이야기', '모든 생명은', '심층 70 시원체를 쓰러뜨림', (s, sv) => ((sv.scenesSeen || []).includes('primal_fall') ? 1 : 0), 1, 1500, true], // [임시] 이름 · 보상 [제안]
  ['a_stage100', '탐험', '한 걸음씩', '스테이지 100개 돌파 (누적)', ACH_STAT('stages'), 100, 40],
  ['a_stage1k', '탐험', '천 개의 문', '스테이지 1,000개 돌파 (누적)', ACH_STAT('stages'), 1000, 280],
  ['a_stage5k', '탐험', '끝없는 계단', '스테이지 5,000개 돌파 (누적)', ACH_STAT('stages'), 5000, 750],
  // ── 추가 (2026-12-10 세 번째)
  ['a_dash1k', '전투', '구르기 입문', '대시 1,000번', ACH_STAT('dashes'), 1000, 40],
  ['a_dash10k', '전투', '바람처럼', '대시 10,000번', ACH_STAT('dashes'), 10000, 300],
  ['a_react5k', '전투', '원소의 대가', '원소 반응 5,000번', ACH_STAT('reactions'), 5000, 650],
  ['a_flaw50', '전투', '무결', '보스를 피해 없이 50번 처치', ACH_STAT('flawless'), 50, 700],
  ['a_deep50', '심층', '개척자의 마을', '심층 50층 도달', ACH_SAVE('bestDeep'), 50, 950, true],
  ['a_deep60', '심층', '오염 너머', '심층 60층 도달', ACH_SAVE('bestDeep'), 60, 1100, true],
  ['a_job6', '수집', '만능 숙련가', '직업 레벨 5 이상인 계열 6개', (s, sv) => Object.values(sv.jobLv || {}).filter((v) => (Number(v) || 0) >= 5).length, 6, 500],
  ['a_job10x3', '수집', '세 개의 정점', '직업 레벨 최대(10)인 계열 3개', (s, sv) => Object.values(sv.jobLv || {}).filter((v) => (Number(v) || 0) >= 10).length, 3, 800],
  ['a_skin50', '수집', '움직이는 옷장', '스킨 50개 얻기', ACH_LEN('skins'), 50, 900],
  ['a_bank10k', '수집', '결정석 산', '결정석 10,000개를 한꺼번에 보유', ACH_SAVE('bank'), 10000, 100, true],
  ['a_quest200', '길드', '길드의 심장', '길드 퀘스트 200개 완료', ACH_STAT('quests'), 200, 600],
  ['a_hunt100', '길드', '전설의 토벌대', '토벌 의뢰 100개 완료', ACH_STAT('hunts'), 100, 550],
  ['a_trade100', '길드', '거래상의 단골', '거래상에게 보급품 100번 구매', ACH_STAT('trades'), 100, 450],
  ['a_titleall', '길드', '모든 칭호의 주인', '길드 칭호 전부 얻기', (s, sv) => (typeof GUILD_TITLES !== 'undefined' ? GUILD_TITLES.filter((T) => { try { return T.test(sv.stats || {}, sv); } catch (e) { return false; } }).length : 0), (typeof GUILD_TITLES !== 'undefined' ? GUILD_TITLES.length : 12), 800],
  ['a_coop100', '길드', '불멸의 파티', '멀티로 탐험 100번', (s, sv) => (sv.coopStats && sv.coopStats.runs) || 0, 100, 800],
  ['a_gamble50', '길드', '타짜', '결정석 도박에서 50번 이김', ACH_STAT('gambleWins'), 50, 80, true],
].map(([id, cat, name, desc, get, n, reward, hidden]) => ({ id, cat, name, desc, get, n, reward, hidden: !!hidden }));
const ACH_CATS = ['전체', '시작', '탐험', '심층', '전투', '강화', '수집', '길드', '이야기'];

function achValue(game, A) { const sv = game.save || {}; try { return Math.min(A.n, Math.max(0, Number(A.get(sv.stats || {}, sv)) || 0)); } catch (e) { return 0; } }
function achDone(game, A) { const L = game.save && game.save.achievements; return !!(L && L.includes(A.id)); }
// 기존 저장 소급 (한 번만): 업적보다 늦게 세기 시작한 기록을, 저장에 남은 흔적으로 '최소한 이만큼은 했다'만큼 채움
//  · 강화: 이어하기·심층 세이브·멀티 이어하기에 남은 무기 강화 단계 · 캐릭터별 10-4: 10-4를 깨야 생기는 심층 입장 기록(캐릭터|계열)
//  · 축복·상자: 보스를 잡을 때마다 축복 선택과 무기 상자가 나옴 → 보스 처치 수 · 스킨 뽑기: 뽑기로만 얻는 스킨·조각 수
//  · 쓰러짐: 끝낸 탐험 - 승리 · 무기 줍기: 발견한 무기 - 시작 무기 · 멀티 10-4: 파티 기록 최고 도달 40 이상
//  · 흔적이 없는 것(무피해 보스·아슬아슬·빠른 클리어·보구 사용·상점 구매)은 소급하지 않음
const ACH_BACKFILL_V = 1;
function achBackfill(sv) {
  if ((sv.achBackfill || 0) >= ACH_BACKFILL_V) return false; sv.achBackfill = ACH_BACKFILL_V;
  const S = (sv.stats = sv.stats && typeof sv.stats === 'object' ? sv.stats : {}), C = (sv.coopStats = sv.coopStats && typeof sv.coopStats === 'object' ? sv.coopStats : {});
  const up = (o, k, v) => { v = Math.floor(Number(v) || 0); if (v > (Number(o[k]) || 0)) o[k] = v; };
  const num = (v) => Number(v) || 0, snaps = [];
  const addSnap = (x) => { if (x && typeof x === 'object') { const p = x.p && typeof x.p === 'object' ? x.p : x; if (Array.isArray(p.weaponLv) || Array.isArray(p.buffs)) snaps.push(p); } };
  addSnap(sv.run); for (const box of [sv.deepCheckpoints, sv.deepCheckpointArchive, sv.coopRuns]) if (box && typeof box === 'object') Object.values(box).forEach(addSnap);
  let best = 0, buffMax = 0; for (const p of snaps) { for (const lv of p.weaponLv || []) best = Math.max(best, num(lv)); buffMax = Math.max(buffMax, (p.buffs || []).length); }
  const preForge = num(sv.forge && sv.forge.start); // 대장간 사전 강화로 받은 단계는 강화 성공에서 뺌
  up(sv, 'bestUpg', best); up(S, 'upgrades', best - preForge);
  const heroes = new Set(); for (const box of [sv.deepCheckpoints, sv.deepCheckpointArchive]) if (box && typeof box === 'object') for (const [k, v] of Object.entries(box)) { const h = String(k).split('|')[0]; if (v && typeof v === 'object' && (typeof DATA_HEROES === 'undefined' || DATA_HEROES.some((d) => d.id === h))) heroes.add(h); } // 깨진 칸·없는 캐릭터는 무시
  for (const h of heroes) if (h) up(S, 'sanctum_' + h, 1);
  up(S, 'sanctums', Math.max(heroes.size, num(sv.clears)));
  up(S, 'buffs', Math.max(buffMax, num(S.bosses))); up(S, 'chests', num(S.bosses));
  if (typeof SKINS !== 'undefined') { const own = new Set(sv.skins || []), fromPull = SKINS.filter((k) => own.has(k.id) && (k.source === 'gacha' || k.source === 'common')).length; up(S, 'pulls', fromPull + Object.values(sv.shards || {}).reduce((a, v) => a + num(v), 0)); }
  up(S, 'deaths', num(S.runs) - num(sv.clears)); up(S, 'weaponPicks', (sv.discovered || []).length - (typeof DATA_HEROES !== 'undefined' ? DATA_HEROES.length * 2 : 16));
  if (sv.runReviveUsed) up(S, 'revives', 1);
  const coopTop = Object.values(sv.coopRecords || {}).filter((R) => R && num(R.bestStage) >= 40).length; if (coopTop) up(C, 'sanctums', coopTop);
  return true;
}
// 1초마다 확인: 새로 달성한 것 → 기록 · 받을 보상 목록 · 알림 (처음 켜서 한꺼번에 많이 달성하면 알림 1개로 묶음)
function achievementsTick(game, dt) {
  game._achT = (game._achT || 0) - dt; if (game._achT > 0) return; game._achT = 1;
  const sv = game.save; if (!sv || game.admin || game.trialW) return;
  if (!Array.isArray(sv.achievements)) sv.achievements = [];
  if (!Array.isArray(sv.achUnclaimed)) sv.achUnclaimed = [];
  if (achBackfill(sv)) writeSave(sv); // 기존 저장: 늦게 세기 시작한 기록을 흔적으로 소급 (한 번만)
  const got = [];
  for (const A of ACHIEVEMENTS) if (!sv.achievements.includes(A.id) && achValue(game, A) >= A.n) { sv.achievements.push(A.id); if (!sv.achUnclaimed.includes(A.id)) sv.achUnclaimed.push(A.id); got.push(A); }
  if (!got.length) return;
  writeSave(sv); SFX.play('clear');
  const Q = (game.achToasts = game.achToasts || []);
  if (got.length > 3) Q.push({ name: `업적 ${got.length}개 달성!`, desc: `보상 ${CUR.name} ${got.reduce((a, A) => a + A.reward, 0)} · 업적 창(Y)에서 받기`, t: 0 });
  else for (const A of got) Q.push({ name: A.name, desc: `보상 ${CUR.name} ${A.reward} · 업적 창(Y)에서 받기`, t: 0 });
}
// 받을 보상
function achUnclaimed(game) { const L = game.save && game.save.achUnclaimed; return Array.isArray(L) ? L.filter((id) => ACHIEVEMENTS.some((A) => A.id === id)) : []; }
function achIsUnclaimed(game, A) { const L = game.save && game.save.achUnclaimed; return !!(L && L.includes(A.id)); }
function achClaim(game, ids) { // 보상 받기 → 결정석 지급 · 저장
  const sv = game.save; if (!sv || !Array.isArray(sv.achUnclaimed)) return 0; let sum = 0, n = 0;
  for (const id of ids) { const i = sv.achUnclaimed.indexOf(id), A = ACHIEVEMENTS.find((x) => x.id === id); if (i < 0) continue; sv.achUnclaimed.splice(i, 1); if (!A) continue; sum += A.reward; n++; }
  if (!n) return 0; sv.bank = (sv.bank || 0) + sum; writeSave(sv); SFX.play('pickup');
  if (game.overlay && game.overlay.type === 'achievements') game.overlay.flash = { text: `${CUR.name} +${sum}` + (n > 1 ? `  (업적 ${n}개)` : ''), t0: performance.now() };
  return sum;
}
// 알림: 오른쪽 위에 하나씩 3.2초 (컷신 중에는 기다림)
function drawAchievementToast(ctx, game) {
  const Q = game.achToasts; if (!Q || !Q.length || game.cutscene) return;
  if (game.overlay && game.overlay.type === 'achievements') { Q.length = 0; return; }
  if (game.overlay && (game.overlay.type === 'deep_name' || game.overlay.type === 'deep_chars')) { Q[0].t0 = null; return; } // 심층 캐릭터 창: 끝나고 보여 줌 // 업적 창을 열면 알림은 치움 (창에서 바로 보임 · 분류 탭을 가리지 않게)
  const T = Q[0], now = performance.now(); if (T.t0 == null) T.t0 = now; T.t = (now - T.t0) / 1000; const life = 3.2; if (T.t > life) { Q.shift(); return; } // 실제 시간 기준 (화면 주사율과 상관없이 3.2초)
  const k = Math.min(1, T.t * 5, (life - T.t) * 4), w = 176, h = 30, x = VIEW_W - w - 6 + Math.round((1 - k) * 40), y = 6;
  ctx.globalAlpha = k; ctx.fillStyle = 'rgba(20,14,34,0.94)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#ffd84a'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 6, y + 8, 12, 12); ctx.fillStyle = '#7a5a10'; ctx.fillRect(x + 9, y + 11, 6, 6); ctx.fillStyle = '#fff6c0'; ctx.fillRect(x + 7, y + 9, 3, 2); // 작은 훈장
  hudText(ctx, '업적 달성 · ' + T.name, x + 24, y + 4, '#ffd84a', 'left', 8, w - 30);
  hudText(ctx, T.desc, x + 24, y + 17, '#c8c0d8', 'left', 7, w - 30);
  ctx.globalAlpha = 1;
}
// 업적 창: 왼쪽 = 전체 진행·분류(아이콘·분류별 진행) · 오른쪽 = 업적 목록(훈장·보상·진행 막대) · 받을 보상은 맨 위
const ACH_ROW_H = 29, ACH_TOP = 28, ACH_ROWS = 8, ACH_LX = 128, ACH_LW = 362, ACH_CAT_Y = 62, ACH_CAT_H = 21;
const ACH_CAT_COLOR = { 전체: '#ffffff', 시작: '#8fe08a', 탐험: '#7ab8ff', 심층: '#b48aff', 전투: '#ff7a6a', 강화: '#ffb05a', 수집: '#ffd84a', 길드: '#6ae0d0', 이야기: '#f0a0ff' };
const ACH_GLYPH = { // 9×9 도트 아이콘
  전체: ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.##...##.', '#.......#'],
  시작: ['#........', '#####....', '#######..', '#########', '#######..', '#####....', '#........', '#........', '##.......'],
  탐험: ['..#####..', '.#.....#.', '#...#...#', '#..###..#', '#.#####.#', '#..###..#', '#...#...#', '.#.....#.', '..#####..'],
  심층: ['...###...', '...###...', '...###...', '#########', '.#######.', '..#####..', '...###...', '....#....', '#########'],
  전투: ['.......##', '......###', '.....###.', '....###..', '#..###...', '.####....', '..##.....', '.#.##....', '#...#....'],
  강화: ['.#####...', '#######..', '#######..', '.#####...', '...##....', '....##...', '.....##..', '......##.', '.......##'],
  수집: ['.#######.', '#.......#', '#########', '#...#...#', '#..###..#', '#...#...#', '#.......#', '#########'],
  길드: ['#########', '#.......#', '#..###..#', '#..###..#', '#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....'],
  이야기: ['.###.###.', '#...#...#', '#.#.#.#.#', '#...#...#', '#.#.#.#.#', '#...#...#', '#.#.#.#.#', '#########'],
  잠금: ['..###..', '.#...#.', '.#...#.', '#######', '###.###', '###.###', '#######'],
  결정: ['..#..', '.###.', '#####', '.###.', '..#..'],
  체크: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....']
};
function achGlyph(ctx, k, x, y, color) { const G = ACH_GLYPH[k]; if (!G) return; ctx.fillStyle = color; G.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(x + i, y + j, 1, 1); }); }
function achGem(ctx, x, y) { achGlyph(ctx, '결정', x, y, CUR.color || '#9ad8ff'); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2, y + 1, 1, 1); } // 작은 결정석
function achBox(ctx, x, y, w, h, fill, line) { ctx.fillStyle = fill; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2); if (line) { ctx.fillStyle = line; ctx.fillRect(x + 1, y, w - 2, 1); ctx.fillRect(x + 1, y + h - 1, w - 2, 1); ctx.fillRect(x, y + 1, 1, h - 2); ctx.fillRect(x + w - 1, y + 1, 1, h - 2); } } // 모서리 깎은 상자
function achCatRect(i) { return { x: 8, y: ACH_CAT_Y + i * ACH_CAT_H, w: 112, h: ACH_CAT_H - 2 }; }
const achTabRect = achCatRect;
function achList(game, o) { const c = ACH_CATS[o.tab || 0]; const L = ACHIEVEMENTS.filter((A) => (c === '전체' || A.cat === c) && (!A.hidden || achDone(game, A))); const un = L.filter((A) => achIsUnclaimed(game, A)), rest = L.filter((A) => !achIsUnclaimed(game, A)); return un.concat(rest.filter((A) => !achDone(game, A)), rest.filter((A) => achDone(game, A))); } // 받을 보상 → 진행 중 → 받은 것
function achRows(game, o) { const L = achList(game, o), c = ACH_CATS[o.tab || 0], hid = ACHIEVEMENTS.filter((A) => A.hidden && !achDone(game, A) && (c === '전체' || A.cat === c)).length; return hid ? L.concat([{ stub: true, n: hid }]) : L; } // 끝에 '숨겨진 업적' 한 줄
function achClaimRect(i) { return { x: ACH_LX + ACH_LW - 50, y: ACH_TOP + i * ACH_ROW_H + 7, w: 44, h: 13 }; } // 줄마다 '받기' 버튼
function achClaimAllRect() { return { x: 10, y: 252, w: 108, h: 16 }; }
function achBarRect() { return { x: ACH_LX + ACH_LW + 5, y: ACH_TOP, w: 9, h: ACH_ROWS * ACH_ROW_H - 2 }; } // 스크롤 막대 (눌러서 한 쪽씩 · 모바일용)
const achIn = (m, r) => m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
function achCatStat(game, c) { const L = ACHIEVEMENTS.filter((A) => c === '전체' || A.cat === c); return { done: L.filter((A) => achDone(game, A)).length, n: L.length, unc: L.filter((A) => achIsUnclaimed(game, A)).length }; }
function drawAchievementWindow(ctx, game, o) {
  const m = game.input.mouse, unc = achUnclaimed(game), now = performance.now(), cat = ACH_CATS[o.tab || 0], col = ACH_CAT_COLOR[cat] || '#fff';
  const all = achCatStat(game, '전체'), earned = ACHIEVEMENTS.filter((A) => achDone(game, A) && !achIsUnclaimed(game, A)).reduce((a, A) => a + A.reward, 0), total = ACHIEVEMENTS.reduce((a, A) => a + A.reward, 0);
  // ── 왼쪽: 전체 진행
  achBox(ctx, 4, 4, 120, VIEW_H - 8, 'rgba(255,255,255,0.035)', '#2c2546');
  hudText(ctx, '업적', 12, 10, '#ffd84a', 'left', 13);
  hudText(ctx, `${Math.floor(all.done / all.n * 100)}%`, 116, 13, '#fff1b0', 'right', 9);
  ctx.fillStyle = '#16111f'; ctx.fillRect(12, 30, 104, 5); ctx.fillStyle = '#ffd84a'; ctx.fillRect(12, 30, Math.round(104 * all.done / all.n), 5); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(12, 30, Math.round(104 * all.done / all.n), 1);
  hudText(ctx, `달성 ${all.done} / ${all.n}`, 12, 39, '#c8bfdc', 'left', 7);
  achGem(ctx, 12, 50); hudText(ctx, `${earned.toLocaleString()} / ${total.toLocaleString()}`, 20, 49, '#a8c8e8', 'left', 7, 96);
  // 분류
  ACH_CATS.forEach((c, i) => {
    const r = achCatRect(i), on = (o.tab || 0) === i, hv = achIn(m, r), S = achCatStat(game, c), cc = ACH_CAT_COLOR[c] || '#fff';
    if (on || hv) achBox(ctx, r.x, r.y, r.w, r.h, on ? 'rgba(255,216,74,0.16)' : 'rgba(255,255,255,0.06)', on ? 'rgba(255,216,74,0.55)' : null);
    if (on) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(r.x, r.y + 3, 2, r.h - 6); }
    achGlyph(ctx, c, r.x + 6, r.y + 5, S.done === S.n ? '#ffd84a' : cc);
    hudText(ctx, c, r.x + 20, r.y + 3, on ? '#ffffff' : '#c8c0d8', 'left', 8);
    hudText(ctx, `${S.done}/${S.n}`, r.x + r.w - 5, r.y + 4, S.done === S.n ? '#ffd84a' : '#8a80a0', 'right', 7);
    ctx.fillStyle = '#1a1426'; ctx.fillRect(r.x + 20, r.y + 14, r.w - 26, 2); ctx.fillStyle = S.done === S.n ? '#ffd84a' : cc; ctx.fillRect(r.x + 20, r.y + 14, Math.round((r.w - 26) * S.done / S.n), 2);
    if (S.unc) { const bx = r.x + 12, by = r.y + 1; ctx.fillStyle = '#ff4a5a'; ctx.fillRect(bx, by, 6, 6); ctx.fillStyle = '#fff'; ctx.fillRect(bx + 2, by + 2, 2, 2); } // 받을 보상 있음
  });
  if (unc.length) { const r = achClaimAllRect(), bh = achIn(m, r), sum = unc.reduce((a, id) => a + ACHIEVEMENTS.find((x) => x.id === id).reward, 0), gl = 0.5 + 0.5 * Math.sin(now / 200);
    achBox(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, `rgba(255,216,74,${(0.25 + 0.3 * gl).toFixed(2)})`); achBox(ctx, r.x, r.y, r.w, r.h, bh ? '#ffe98a' : '#ffd84a', '#fff4c0');
    hudText(ctx, `모두 받기 ${unc.length}개`, r.x + 6, r.y + 4, '#3a2a00', 'left', 8); hudText(ctx, `${sum}`, r.x + r.w - 5, r.y + 4, '#3a2a00', 'right', 8); }
  else hudText(ctx, '받을 보상 없음', 64, 256, '#5a5270', 'center', 7);
  // ── 오른쪽: 목록
  achGlyph(ctx, cat, ACH_LX + 2, 9, col); hudText(ctx, cat === '전체' ? '모든 업적' : cat, ACH_LX + 16, 8, '#ffffff', 'left', 11);
  const CS = achCatStat(game, cat); hudText(ctx, `${CS.done} / ${CS.n} 달성` + (CS.unc ? `  ·  받을 보상 ${CS.unc}` : ''), ACH_LX + ACH_LW, 11, CS.unc ? '#ffd84a' : '#8a80a0', 'right', 7);
  const rows = achRows(game, o), max = Math.max(0, rows.length - ACH_ROWS); o.scroll = Math.max(0, Math.min(max, o.scroll || 0));
  rows.slice(o.scroll, o.scroll + ACH_ROWS).forEach((A, i) => {
    const x = ACH_LX, y = ACH_TOP + i * ACH_ROW_H, w = ACH_LW, h = ACH_ROW_H - 3;
    if (A.stub) { achBox(ctx, x, y, w, h, 'rgba(255,255,255,0.025)', '#221d33'); achBox(ctx, x + 3, y + 2, 22, 22, '#15111e', '#2a2438'); achGlyph(ctx, '잠금', x + 10, y + 9, '#4a4260');
      hudText(ctx, `숨겨진 업적 ${A.n}개`, x + 32, y + 4, '#6a6084', 'left', 9); hudText(ctx, '조건은 달성하는 순간 공개돼요', x + 32, y + 15, '#4e4664', 'left', 7); return; }
    const done = achDone(game, A), claim = done && achIsUnclaimed(game, A), v = done ? A.n : achValue(game, A), hov = achIn(m, { x, y, w, h }), cc = ACH_CAT_COLOR[A.cat] || '#fff';
    // 바탕
    if (claim) { const gl = 0.5 + 0.5 * Math.sin(now / 200 + i); achBox(ctx, x, y, w, h, `rgba(255,216,74,${(0.12 + 0.08 * gl).toFixed(3)})`, `rgba(255,216,74,${(0.5 + 0.4 * gl).toFixed(2)})`); }
    else achBox(ctx, x, y, w, h, done ? 'rgba(255,216,74,0.06)' : hov ? 'rgba(255,255,255,0.075)' : 'rgba(255,255,255,0.04)', done ? '#4a3f22' : '#2a2440');
    // 훈장
    achBox(ctx, x + 3, y + 2, 22, 22, done ? '#3a2c0c' : '#1c1728', done ? '#ffd84a' : '#3a3352');
    if (done) { ctx.fillStyle = 'rgba(255,216,74,0.18)'; ctx.fillRect(x + 5, y + 4, 18, 8); }
    achGlyph(ctx, A.cat, x + 9, y + 8, done ? '#ffd84a' : cc + '88');
    if (done && !claim) { achBox(ctx, x + 17, y + 16, 10, 9, '#2a6a3a', '#8fe08a'); achGlyph(ctx, '체크', x + 19, y + 18, '#ffffff'); }
    // 이름·설명
    hudText(ctx, A.name, x + 32, y + 3, claim ? '#fff4c0' : done ? '#ffd84a' : '#ffffff', 'left', 9, 170);
    hudText(ctx, A.desc, x + 32, y + 15, done ? '#a89a70' : '#9a90b4', 'left', 7, 196);
    // 오른쪽: 보상·진행
    const rx = x + w - 6;
    if (claim) { const r = achClaimRect(i), bh = achIn(m, r); achBox(ctx, r.x, r.y, r.w, r.h, bh ? '#ffe98a' : '#ffd84a', '#fff4c0'); hudText(ctx, '받기', r.x + r.w / 2, r.y + 3, '#3a2a00', 'center', 8);
      achGem(ctx, r.x - 11, y + 11); hudText(ctx, `${A.reward}`, r.x - 14, y + 10, CUR.color || '#9ad8ff', 'right', 8); return; }
    achGem(ctx, rx - 5, y + 4); hudText(ctx, `${A.reward}`, rx - 8, y + 3, done ? '#7a7058' : CUR.color || '#9ad8ff', 'right', 8);
    if (done) { hudText(ctx, '받음', rx - 40, y + 3, '#6a6048', 'right', 7); hudText(ctx, '완료', rx, y + 15, '#8fe08a', 'right', 7); return; }
    const bw = 84, bx = rx - bw, by = y + 17, f = Math.max(0, Math.min(1, v / A.n));
    ctx.fillStyle = '#120e1a'; ctx.fillRect(bx, by, bw, 4); ctx.fillStyle = cc; ctx.fillRect(bx, by, Math.round(bw * f), 4); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(bx, by, Math.round(bw * f), 1);
    hudText(ctx, `${Math.floor(v).toLocaleString()} / ${A.n.toLocaleString()}`, bx - 4, y + 15, '#8a80a4', 'right', 7);
  });
  // 스크롤 막대
  if (max) { const r = achBarRect(), th = Math.max(14, Math.round(r.h * ACH_ROWS / rows.length)), ty = r.y + Math.round((r.h - th) * o.scroll / max);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(r.x + 3, r.y, 3, r.h); ctx.fillStyle = achIn(m, r) ? '#c8b8ff' : '#6a5e8a'; ctx.fillRect(r.x + 2, ty, 5, th); }
  // 받은 결정석
  const F = o.flash; if (F) { const t = (now - F.t0) / 1000; if (t > 1.6) o.flash = null; else { ctx.globalAlpha = Math.min(1, (1.6 - t) * 3); achGem(ctx, VIEW_W / 2 + 40, 6 - Math.round(t * 3)); hudText(ctx, F.text, VIEW_W / 2 + 48, 4 - Math.round(t * 3), CUR.color || '#9ad8ff', 'left', 9); ctx.globalAlpha = 1; } }
  // 아래 안내
  hudText(ctx, unc.length ? '클릭 받기 · Enter 모두 받기 · ←→ 분류 · ↑↓ 휠 스크롤 · Y/Esc 닫기' : '←→ 분류 · ↑↓ 휠 스크롤 · Y/Esc 닫기', ACH_LX, VIEW_H - 16, '#6e6688', 'left', 7, 250);
  if (!game.profile) hudText(ctx, '게스트는 업적이 저장되지 않아요', ACH_LX + ACH_LW, VIEW_H - 16, '#ff9a9a', 'right', 7);
}
function updateAchievementWindow(game, input) {
  const o = game.overlay, m = input.mouse;
  if (input.wasPressed('Escape') || input.wasPressed('KeyY')) { game.overlay = o.back === 'pause' ? { type: 'pause' } : null; return; }
  const setTab = (t) => { if (t !== (o.tab || 0)) { o.tab = t; o.scroll = 0; SFX.play('ui'); } };
  if (input.wasPressed('Mouse0')) {
    const rows = achRows(game, o).slice(o.scroll || 0, (o.scroll || 0) + ACH_ROWS);
    rows.forEach((A, i) => { if (!A.stub && achIsUnclaimed(game, A) && achIn(m, achClaimRect(i))) achClaim(game, [A.id]); });
    if (achIn(m, achClaimAllRect())) achClaim(game, achUnclaimed(game));
    for (let i = 0; i < ACH_CATS.length; i++) if (achIn(m, achCatRect(i))) setTab(i);
    const B = achBarRect(); if (achIn(m, B)) { const n = achRows(game, o).length, max = Math.max(0, n - ACH_ROWS); o.scroll = Math.round(max * Math.max(0, Math.min(1, (m.y - B.y) / B.h))); } // 막대를 눌러 그 위치로
  }
  if (input.wasPressed('Enter')) achClaim(game, achUnclaimed(game));
  if (input.wasPressed('ArrowRight') || input.wasPressed('Tab')) setTab(((o.tab || 0) + 1) % ACH_CATS.length);
  if (input.wasPressed('ArrowLeft')) setTab(((o.tab || 0) - 1 + ACH_CATS.length) % ACH_CATS.length);
  if (input.wasPressed('WheelDown') || input.wasPressed('ArrowDown')) o.scroll = (o.scroll || 0) + 1;
  if (input.wasPressed('WheelUp') || input.wasPressed('ArrowUp')) o.scroll = Math.max(0, (o.scroll || 0) - 1);
  if (input.wasPressed('PageDown')) o.scroll = (o.scroll || 0) + ACH_ROWS;
  if (input.wasPressed('PageUp')) o.scroll = Math.max(0, (o.scroll || 0) - ACH_ROWS);
}
