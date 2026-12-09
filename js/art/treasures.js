'use strict';
// ════════════════════════════════════════════
// 보구 아이콘 (16×16, 도형으로 그린 뒤 자동 외곽선) — 선택 카드·보관대·HUD에 사용
// ════════════════════════════════════════════
const TREASURE_ICONS = {
  // 우루크의 금쇄: 일렁이는 금빛 문과 그 안에서 뻗어 나오는 사슬
  gate: { pal: { y: '#ffd84a', o: '#c8a050', w: '#fff4c0', m: '#8a6a20' }, proc: (P) => {
    P.ell(7, 6, 6, 5, 'o'); P.ell(7, 6, 4.6, 3.8, 'y'); P.ell(7, 6, 3, 2.4, 'w'); P.ell(7, 6, 1.5, 1.1, 'y');
    for (let i = 0; i < 6; i++) { const x = 9 + i, y = 9 + i; if (i % 2) P.rect(x, y, 2, 1, 'm'); else P.rect(x, y - 1, 1, 2, 'y'); }
    P.px(3, 3, 'w'); P.px(12, 2, 'w');
  } },
  // 신을 묶는 사슬: 하늘빛으로 빛나는 굵은 사슬이 원을 그리며 감기고, 끝에 쐐기 모양 추
  heavenchain: { pal: { t: '#9ae8d8', w: '#e8fff8', m: '#4a8a80', y: '#ffd84a' }, proc: (P) => {
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.round(7.5 + Math.cos(a) * 5.5), y = Math.round(7 + Math.sin(a) * 5); if (i % 2) P.rect(x, y, 2, 1, 'm'); else P.rect(x, y, 1, 2, 't'); }
    P.px(7, 1, 'w'); P.px(2, 6, 'w'); P.px(12, 9, 'w');
    P.line(11, 11, 14, 14, 't'); P.tri(12, 15, 15, 12, 15, 15, 'y'); P.ell(7.5, 7, 1.5, 1.5, 'w');
  } },
  // 하늘의 황소의 뿔: 붉은 띠를 감은 금빛 뿔 한 쌍
  bullhorn: { pal: { y: '#ffd84a', o: '#c8901a', w: '#fff4c0', r: '#d0302e', R: '#7a1622' }, proc: (P) => {
    for (const s of [-1, 1]) { const cx = 8 + s * 2; P.line(cx, 13, cx + s * 3, 8, 'o'); P.line(cx + s * 3, 8, cx + s * 5, 3, 'y'); P.line(cx + s * 5, 3, cx + s * 4, 1, 'w'); P.line(cx + s * 1, 13, cx + s * 4, 8, 'y'); }
    P.rect(5, 12, 7, 3, 'r'); P.rect(5, 14, 7, 1, 'R'); P.px(8, 13, 'y');
  } },
  // 엑스칼리버 (작은 칸용 16×16)
  excalibur: { pal: { w: '#ffffff', s: '#d8dce8', d: '#9aa4bc', y: '#ffd84a', o: '#b08a30', b: '#26357a', c: '#4a64b8', L: '#fff4c0', a: '#f4f2ec', A: '#c8c4bc', h: '#e8c0a0', H: '#b08468', B: '#1e4a78', W: '#3a7ab8', l: '#a8d8f0' }, proc: (P) => { // [사용자 결정] 호수의 손이 들어 올린 엑스칼리버 (흰 비단 소매)
    P.ell(8, 14, 7.5, 2, 'B'); P.ell(8, 13.6, 6, 1.3, 'W'); P.px(2, 14, 'l'); P.px(13, 14, 'l'); P.px(4, 15, 'l');        // 호수 물결
    P.rect(7, 10, 3, 4, 'a'); P.px(9, 11, 'A'); P.px(9, 12, 'A'); P.px(6, 13, 'a'); P.px(10, 13, 'A');                  // 물 위로 솟은 흰 비단 소매
    P.rect(7, 8, 3, 2, 'h'); P.px(9, 9, 'H'); P.px(6, 9, 'h');                                                           // 칼자루를 쥔 손
    P.rect(5, 7, 7, 1, 'y'); P.px(4, 6, 'y'); P.px(12, 6, 'y'); P.px(8, 7, 'c');                                         // 날밑·푸른 보석
    for (let y = 1; y <= 6; y++) { P.px(7, y, 'w'); P.px(8, y, 's'); P.px(9, y, 'd'); } P.px(8, 0, 'w');                  // 하늘을 향한 날
    P.px(3, 1, 'L'); P.px(13, 1, 'L'); P.px(2, 4, 'L'); P.px(14, 4, 'L');
  },
    big: { size: 32, proc: (P) => {
      for (const [x, y] of [[5, 3], [26, 2], [3, 9], [28, 8], [8, 0], [23, 0]]) P.px(x, y, 'L');                           // 검에서 퍼지는 빛
      P.ell(16, 28.5, 15.5, 3.5, 'B'); P.ell(16, 27.8, 13, 2.4, 'W'); for (const [x, y] of [[4, 29], [27, 28], [9, 30], [22, 30], [2, 28]]) P.px(x, y, 'l'); // 호수
      P.ell(16, 27.5, 6, 1, 'l');                                                                                          // 소매 둘레 잔물결
      for (let y = 19; y <= 27; y++) { const w = y >= 25 ? 4 : 3; for (let x = 16 - w; x <= 16 + w; x++) P.px(x, y, x >= 16 + w - 1 ? 'A' : 'a'); } // 흰 비단 소매 (아래로 늘어짐)
      P.px(14, 21, 'A'); P.px(15, 23, 'A'); P.px(14, 25, 'A');                                                             // 소매 주름
      P.rect(13, 15, 7, 4, 'h'); for (const x of [14, 16, 18]) P.px(x, 15, 'H'); P.rect(19, 15, 1, 4, 'H'); P.px(12, 16, 'h'); P.px(12, 17, 'H'); // 칼자루를 감싼 손가락
      P.rect(15, 13, 3, 2, 'b'); P.px(16, 13, 'c');                                                                        // 손 위로 보이는 푸른 손잡이
      for (let x = 9; x <= 23; x++) { P.px(x, 11, 'y'); P.px(x, 12, 'o'); } P.px(8, 10, 'y'); P.px(24, 10, 'y'); P.px(7, 9, 'y'); P.px(25, 9, 'y'); // 휘어 오른 금빛 날밑
      P.px(15, 11, 'c'); P.px(16, 11, 'c'); P.px(17, 11, 'c'); P.px(16, 12, 'b');                                         // 가운데 푸른 보석
      for (let y = 2; y <= 10; y++) { P.px(15, y, 'w'); P.px(16, y, y % 3 === 1 ? 'c' : 's'); P.px(17, y, 'd'); } P.px(16, 1, 'w'); P.px(16, 0, 'L'); // 하늘을 향한 은빛 날 + 새김
    } } },
  // 가든 오브 아발론: 꽃밭 위의 하얀 탑, 보랏빛 지붕과 꼭대기의 빛
  avalon: { pal: { w: '#ecebf6', s: '#c8c4d8', p: '#8a6ab0', f: '#ffb0d8', y: '#ffe9a0', g: '#5a9a4a' }, proc: (P) => {
    P.rect(1, 13, 14, 3, 'g'); for (const [x, c] of [[2, 'f'], [5, 'y'], [11, 'f'], [13, 'w'], [4, 'w']]) P.px(x, 13, c);   // 꽃밭
    P.rect(6, 5, 4, 9, 'w'); P.rect(8, 5, 2, 9, 's'); P.px(7, 8, 'f');                                                      // 탑·창
    P.tri(5, 5, 11, 5, 8, 1, 'p'); P.px(8, 0, 'y');                                                                          // 지붕·빛
  } },
  // 롱고미니아드: 하얀 빛을 두른 긴 창 (대각선), 금빛 날밑과 푸른 손잡이
  rhongo: { pal: { w: '#ffffff', s: '#cfe8ff', b: '#7ac8ff', d: '#3a5aa0', y: '#ffd84a' }, proc: (P) => {
    for (let i = 0; i < 11; i++) { const x = 2 + i, y = 13 - i; P.px(x, y, i < 6 ? 'd' : 's'); if (i >= 6) P.px(x, y - 1, 'b'); } // 자루·창대
    P.px(13, 2, 's'); P.px(14, 1, 'w'); P.px(13, 1, 'w'); P.px(14, 2, 'b'); P.px(12, 1, 'b'); P.px(14, 3, 'b'); P.px(15, 0, 'w'); // 창날
    P.px(7, 7, 'y'); P.px(9, 9, 'y'); P.px(8, 8, 'y'); P.px(6, 8, 'y'); P.px(8, 6, 'y');                                        // 날밑
    P.px(1, 14, 'y'); P.px(11, 0, 'w'); P.px(15, 4, 'w');
  } },
  // 하데스의 투구: 어두운 청동 투구와 깃 장식, 눈 틈의 희미한 빛
  helm: { pal: { b: '#5a5a6a', s: '#8a8a9c', d: '#2a2a36', w: '#c8d0e8', r: '#7a2a3a', R: '#b03a4a', o: '#a07a40', O: '#d8b060', m: '#3e3e4c', e: '#b8d0ff', g: '#4a4a5a' }, proc: (P) => {
    P.ell(8, 9, 5.5, 5.5, 'b'); P.ell(7, 8, 3, 3, 's'); P.rect(3, 9, 11, 5, 'b');                                   // 투구 몸
    P.rect(5, 9, 7, 2, 'd'); P.px(6, 9, 'w'); P.px(10, 9, 'w'); P.rect(7, 11, 3, 4, 'd');                           // 눈 틈·코 가리개
    for (let i = 0; i < 6; i++) P.px(4 + i * 1.5, 3 - Math.sin(i / 5 * Math.PI) * 2, 'r'); P.rect(5, 3, 7, 1, 'r'); // 깃 장식
  },
    // 큰 화면용 32×32 ([사용자 요청] 더 정성스럽게)
    big: { size: 32, proc: (P) => {
      for (let i = 0; i <= 22; i++) { const x = 5 + i, top = Math.round(9 - Math.sin(i / 22 * Math.PI) * 7); for (let y = top; y < top + 4; y++) P.px(x, y, y === top ? 'R' : (i % 3 ? 'r' : 'R')); } // 붉은 깃 장식 (활 모양)
      for (let i = 2; i <= 20; i += 3) { const x = 5 + i, top = Math.round(9 - Math.sin(i / 22 * Math.PI) * 7); P.px(x, top - 1, 'R'); }
      P.ell(16, 17, 10, 9, 'b'); P.ell(13, 13, 4.5, 3, 's'); P.px(11, 12, 'w'); P.px(12, 11, 'w');                   // 투구 몸·광택
      P.rect(7, 18, 3, 9, 'b'); P.rect(22, 18, 3, 9, 'b'); P.rect(7, 18, 1, 9, 'm'); P.rect(24, 18, 1, 9, 'm');       // 볼 가리개
      P.rect(9, 17, 14, 3, 'd'); P.rect(14, 20, 4, 7, 'd'); P.px(11, 18, 'e'); P.px(12, 18, 'e'); P.px(19, 18, 'e'); P.px(20, 18, 'e'); // 눈 틈·코 가리개·푸른 눈빛
      for (let x = 7; x <= 25; x++) P.px(x, 27, x % 2 ? 'o' : 'O'); P.px(16, 9, 'O'); P.px(16, 10, 'o');                // 청동 테두리·이마 장식
      for (const [x, y] of [[3, 26], [4, 28], [2, 29], [28, 26], [29, 28], [27, 30], [6, 30], [25, 30]]) P.px(x, y, 'g'); // 피어오르는 그림자 연기
    } } },
  // 게이볼그: 붉은 창대와 거꾸로 난 가시
  gaebolg: { pal: { r: '#ff4a5a', d: '#8a1a2a', w: '#ffb0b8', y: '#c8a050' }, proc: (P) => {
    for (let i = 0; i < 12; i++) P.px(2 + i, 13 - i, i < 9 ? 'd' : 'r');                                           // 창대
    P.px(13, 1, 'r'); P.px(14, 1, 'w'); P.px(14, 0, 'r'); P.px(13, 2, 'r'); P.px(12, 1, 'r');                      // 창날
    for (const i of [4, 6, 8]) { P.px(2 + i - 1, 13 - i - 1, 'w'); P.px(2 + i + 1, 13 - i + 1, 'w'); }            // 가시
    P.px(1, 14, 'y'); P.px(2, 13, 'y');
  } },
  // 오리온의 활: 밤하늘빛 활대와 시위, 걸린 별빛 화살, 끝의 별 셋(삼태성)
  orion: { pal: { b: '#3a5aa0', s: '#7ab0e8', d: '#1e2e60', w: '#ffffff', c: '#cfeaff', y: '#ffd84a', o: '#c8901a' }, proc: (P) => {
    for (let i = 0; i <= 12; i++) { const y = 2 + i, x = Math.round(4 + Math.sin(i / 12 * Math.PI) * 5); P.px(x, y, i % 4 === 0 ? 's' : 'b'); } // 활대
    for (let y = 2; y <= 14; y++) P.px(4, y, 'c');                                                                 // 시위
    for (let x = 4; x <= 13; x++) P.px(x, 8, x < 12 ? 'c' : 'w'); P.px(12, 7, 'w'); P.px(12, 9, 'w');            // 화살
    P.px(13, 3, 'y'); P.px(14, 2, 'w'); P.px(15, 1, 'y');                                                          // 삼태성
  },
    // 큰 화면용 32×32: 금빛 끝장식의 밤하늘빛 활, 금실 감은 손잡이, 당겨진 시위에 걸린 별빛 화살, 오리온자리 별들
    big: { size: 32, proc: (P) => {
      for (let i = 0; i <= 54; i++) { const t = i / 54, y = 2 + t * 27, x = 9 + Math.sin(t * Math.PI) * 9; P.px(x, y, 'b'); P.px(x + 1, y, t > 0.15 && t < 0.85 ? 's' : 'b'); P.px(x - 1, y, 'd'); } // 활대 (3겹)
      P.rect(16, 13, 3, 6, 'y'); P.px(17, 14, 'w'); P.px(17, 16, 'o'); P.px(16, 18, 'o');                          // 금실 손잡이
      for (const [x, y] of [[9, 2], [8, 1], [7, 1], [9, 29], [8, 30], [7, 30]]) P.px(x, y, 'y'); P.px(6, 1, 'w'); P.px(6, 30, 'w'); // 금빛 끝장식
      P.line(9, 3, 4, 15, 'c'); P.line(4, 16, 9, 28, 'c');                                                            // 당겨진 시위
      for (let x = 4; x <= 27; x++) { P.px(x, 15, x > 18 ? 'w' : 'c'); } for (let x = 5; x <= 26; x++) P.px(x, 16, x % 3 ? 'c' : 'w'); // 화살대 (빛나는)
      P.tri(26, 12, 31, 15.5, 26, 19, 'w'); P.px(27, 15, 'c'); P.px(27, 16, 'c');                                   // 화살촉
      for (const [x, y] of [[3, 13], [2, 12], [3, 18], [2, 19], [4, 14], [4, 17]]) P.px(x, y, 's'); P.px(1, 11, 'c'); P.px(1, 20, 'c'); // 깃
      const star = (x, y, ch, big) => { P.px(x, y, 'w'); P.px(x - 1, y, ch); P.px(x + 1, y, ch); P.px(x, y - 1, ch); P.px(x, y + 1, ch); if (big) { P.px(x - 2, y, ch); P.px(x + 2, y, ch); P.px(x, y - 2, ch); P.px(x, y + 2, ch); } };
      star(22, 4, 'y'); star(25, 6, 'y'); star(28, 8, 'y');                                                       // 삼태성
      star(21, 25, 'c', true); star(28, 22, 'c'); P.px(25, 28, 'w'); P.px(30, 27, 'c'); P.px(20, 9, 'c'); P.px(30, 3, 'w'); // 베텔게우스·리겔·잔별
    } } },
  // 메두사의 머리: 뱀 머리카락이 꿈틀대는 창백한 얼굴, 빛나는 초록 눈
  medusa: { pal: { g: '#5aa04a', G: '#9ae87a', d: '#2a5a2a', f: '#c8d0b0', F: '#e0e8c8', s: '#8a9a80', e: '#e8ff7a', r: '#8a2a3a', o: '#a07a40', O: '#d8b060', c: '#6a5a30' }, proc: (P) => {
    P.ell(8, 9, 4, 4.5, 'f'); P.ell(8, 11, 3, 2.5, 's'); P.px(6, 8, 'e'); P.px(10, 8, 'e'); P.rect(7, 12, 3, 1, 'r');          // 얼굴·눈·입
    for (const [x0, y0, dx] of [[3, 7, -1], [4, 4, -1], [7, 3, 0], [10, 3, 1], [12, 5, 1], [13, 8, 1], [2, 10, -1]]) { P.px(x0, y0, 'g'); P.px(x0 + dx, y0 - 1, 'G'); P.px(x0 + dx * 2, y0 - 1, 'd'); P.px(x0 + dx * 2, y0 - 2, 'G'); } // 뱀 머리카락
    P.px(7, 2, 'G'); P.px(9, 2, 'd'); P.px(1, 9, 'G'); P.px(14, 9, 'G');
  },
    // 큰 화면용 32×32 ([사용자 요청] 더 정성스럽게)
    big: { size: 32, proc: (P) => {
      P.ell(16, 16, 15, 15, 'c'); P.ell(16, 16, 14, 14, 'o'); P.ell(16, 16, 12.5, 12.5, 'O'); P.ell(16, 16, 11.5, 11.5, 'o'); // 청동 원반 (고르고네이온)
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P.px(16 + Math.cos(a) * 13.3, 16 + Math.sin(a) * 13.3, 'c'); }
      for (let i = 0; i < 11; i++) { const base = -Math.PI * 1.08 + i / 10 * Math.PI * 1.16; let x = 16 + Math.cos(base) * 6.5, y = 16 + Math.sin(base) * 7; // 사방으로 꿈틀대는 굵은 뱀 머리카락
        for (let j = 0; j < 6; j++) { const q = base + Math.sin(j * 1.2 + i * 1.7) * 0.6; x += Math.cos(q) * 1.15; y += Math.sin(q) * 1.15; P.px(x, y, j % 2 ? 'g' : 'd'); P.px(x + 1, y, j % 2 ? 'd' : 'g'); }
        P.px(x, y, 'G'); P.px(x + 1, y, 'G'); P.px(x + Math.cos(base) * 1.4, y + Math.sin(base) * 1.4, 'r'); P.px(x, y - 1, 'G'); }
      P.ell(16, 17.5, 6.5, 7.5, 's'); P.ell(15.5, 16.5, 5.5, 6.5, 'f'); P.ell(14, 14, 2, 2, 'F');                         // 창백한 얼굴
      P.rect(12, 15, 3, 1, 'd'); P.rect(18, 15, 3, 1, 'd'); P.px(13, 16, 'e'); P.px(19, 16, 'e'); P.px(12, 16, 'e'); P.px(20, 16, 'e'); P.px(13, 17, 'G'); P.px(19, 17, 'G'); // 눈썹·빛나는 눈
      P.rect(16, 18, 1, 3, 's'); P.rect(14, 22, 5, 1, 'r'); P.px(15, 23, 'r'); P.px(17, 23, 'r');                       // 코·입
    } } },
  // 아리아드네의 실: 붉은 실타래와 풀려 나가는 실
  thread: { pal: { r: '#ff6a7a', R: '#c03a4a', D: '#7a1a2a', w: '#ffd0d8', y: '#ffd84a', Y: '#a08030', s: '#c8c8c8' }, proc: (P) => {
    P.ell(6, 9, 4.5, 4.5, 'R'); P.ell(6, 9, 3.5, 3.5, 'r'); for (let i = 0; i < 4; i++) P.line(3 + i, 6 + i * 2 - 1, 9 - i, 6 + i, 'R'); P.px(5, 7, 'w'); P.px(4, 8, 'w'); // 실타래
    P.line(10, 10, 12, 8, 'r'); P.line(12, 8, 13, 11, 'r'); P.line(13, 11, 15, 5, 'r'); P.px(15, 4, 'y');                            // 풀린 실
  },
    // 큰 화면용 32×32 ([사용자 요청] 더 정성스럽게)
    big: { size: 32, proc: (P) => {
      for (const [r, g0, g1] of [[4, 0.4, 5.6], [7, 2.2, 7.9], [10, 4.1, 9.9]]) for (let a = g0; a < g1; a += 0.12) P.px(21 + Math.cos(a) * r, 11 + Math.sin(a) * r * 0.9, r === 10 ? 'Y' : 'y'); // 금빛 미궁 (엇갈린 틈)
      P.px(21, 11, 'w'); P.px(21, 10, 'y');
      P.ell(10, 22, 7.5, 7.5, 'D'); P.ell(10, 21.5, 7, 7, 'R'); for (let i = -6; i <= 6; i += 2) P.line(10 + i - 3, 21 - 5 + Math.abs(i) * 0.3, 10 + i + 3, 21 + 5 - Math.abs(i) * 0.3, 'r'); // 실타래와 감긴 실
      for (let i = -5; i <= 5; i += 3) P.line(4, 21 + i, 16, 21 + i - 2, 'D'); P.ell(7, 18, 2, 1.5, 'w'); P.px(6, 17, 'w');
      P.line(15, 18, 18, 15, 'r'); P.line(18, 15, 17, 12, 'r'); P.line(17, 12, 20, 9, 'r'); P.line(20, 9, 23, 11, 'r'); P.px(21, 11, 'r');      // 미궁 한가운데로 이어지는 실
    } } },
  // 뒤랑달: 곧고 넓은 은빛 날, 금빛 십자 날밑, 손잡이 끝의 붉은 보석(성유물)
  durandal: { pal: { w: '#ffffff', s: '#c8d0e0', d: '#7a8498', y: '#ffd84a', o: '#c8901a', r: '#e03040', R: '#8a1a2a', b: '#5a3a20', L: '#fff4c0' }, proc: (P) => { // [사용자 요청] 검 보구마다 다른 모양: 후광을 두른 반대로 기운 성검 뒤랑달
    for (let i = 0; i < 9; i++) { P.px(12 - i, 12 - i, 's'); P.px(11 - i, 12 - i, 'w'); P.px(12 - i, 11 - i, 'd'); } P.px(2, 2, 'w'); P.px(1, 1, 'w'); // 반대로 기운 넓은 날
    P.line(9, 15, 15, 9, 'y'); P.px(10, 14, 'o'); P.px(14, 10, 'o');                                                    // 넓은 십자 날밑
    P.line(13, 13, 14, 14, 'b'); P.px(15, 15, 'r'); P.px(14, 15, 'y'); P.px(15, 14, 'y');                                // 손잡이·붉은 성유물
    P.px(3, 6, 'L'); P.px(6, 3, 'L'); P.px(1, 5, 'L'); P.px(5, 1, 'L');
  },
    big: { size: 32, proc: (P) => {
      for (let a = 0; a < Math.PI * 2; a += 0.22) P.px(10 + Math.cos(a) * 7, 10 + Math.sin(a) * 7, 'L');                       // 날 끝 뒤의 금빛 후광
      for (let i = 0; i <= 18; i++) { const x = 23 - i, y = 23 - i; P.px(x, y, 's'); P.px(x - 1, y, 'w'); P.px(x, y - 1, 'w'); P.px(x + 1, y, 'd'); P.px(x, y + 1, 'd'); if (i > 2 && i < 15 && i % 4 === 0) P.px(x, y, 'y'); } // 곧고 넓은 날 + 금빛 새김
      P.px(4, 4, 'w'); P.px(3, 3, 'w'); P.px(4, 3, 's');
      for (let k = -6; k <= 6; k++) { P.px(24 + k, 24 - k, 'y'); P.px(25 + k, 24 - k, Math.abs(k) > 4 ? 'y' : 'o'); } P.px(17, 30, 'y'); P.px(31, 17, 'y'); // 넓은 십자 날밑
      P.line(26, 26, 28, 28, 'b'); P.px(27, 26, 'b'); P.px(26, 27, 'b');                                                   // 손잡이
      P.px(29, 29, 'r'); P.px(30, 29, 'r'); P.px(29, 30, 'r'); P.px(30, 30, 'R'); P.px(28, 29, 'y'); P.px(29, 28, 'y'); P.px(31, 30, 'y'); P.px(30, 31, 'y'); P.px(29, 29, 'w'); // 성유물을 품은 붉은 끝장식
    } } },
  // 발뭉: 넓고 묵직한 날에 황혼빛이 서린 용살해의 검, 푸른 보석
  balmung: { pal: { w: '#fff4d0', s: '#e8c070', o: '#c87a30', r: '#a03020', R: '#d03a2a', d: '#4a3028', b: '#3a7ad0', y: '#ffd84a', L: '#ffb070' }, proc: (P) => { // [사용자 요청] 검 보구마다 다른 모양: 황혼빛 거대한 대검 발뭉
    for (let i = 0; i < 10; i++) { P.px(4 + i, 11 - i, i < 3 ? 'r' : 'o'); P.px(5 + i, 11 - i, 's'); P.px(5 + i, 10 - i, 'w'); P.px(6 + i, 11 - i, i < 3 ? 'r' : 'o'); P.px(6 + i, 12 - i, 'o'); } P.px(15, 1, 'w'); P.px(14, 0, 'w'); // 넓고 묵직한 황혼빛 날
    P.line(1, 9, 6, 14, 'y'); P.px(0, 8, 'y'); P.px(7, 15, 'y'); P.px(3, 11, 'b');                                      // 날개 모양 날밑·푸른 보석
    P.line(2, 13, 0, 15, 'd'); P.px(8, 13, 'R'); P.px(9, 15, 'R');                                                      // 손잡이·용의 피
  },
    big: { size: 32, proc: (P) => {
      P.tri(6, 21, 10, 25, 30, 1, 'o'); P.tri(6, 21, 28, -1, 30, 1, 'o');                                                // 폭 넓은 거대한 날 (빈틈 없이 채움)
      P.line(7, 21, 28, 0, 'w'); P.line(8, 22, 29, 1, 'w'); P.line(9, 23, 30, 2, 's'); P.line(10, 23, 30, 3, 's'); P.line(10, 24, 30, 4, 'o'); // 밝은 날 끝 → 가운데 → 어두운 쪽
      P.tri(6, 21, 10, 25, 13, 18, 'r'); P.line(7, 22, 12, 17, 'R'); // 뿌리는 용의 피로 붉음
      P.px(28, 3, 'w'); P.px(29, 2, 'w'); P.px(29, 3, 's'); P.px(30, 1, 'w'); for (let i = 6; i < 18; i += 3) P.px(8 + i - 2, 23 - i - 2, 'L');   // 끝 · 날 위 황혼빛
      for (let k = -7; k <= 7; k++) P.px(8 + k, 24 + k, 'y'); for (let k = -6; k <= 6; k++) P.px(9 + k, 24 + k, 'o'); P.px(0, 15, 'y'); P.px(1, 14, 'y'); P.px(16, 31, 'y'); P.px(15, 31, 'y'); // 날개처럼 뻗은 날밑
      P.px(8, 24, 'b'); P.px(9, 24, 'b'); P.px(8, 23, 'w');                                                               // 푸른 보석
      P.line(6, 26, 3, 29, 'd'); P.line(7, 26, 4, 29, 'd'); P.px(2, 30, 'y'); P.px(3, 30, 'y'); P.px(2, 31, 'b');          // 손잡이·끝장식
      for (const [x, y] of [[12, 26], [13, 28], [12, 30], [15, 27]]) P.px(x, y, 'R');                                        // 뚝뚝 떨어지는 용의 피
    } } },
  // 청룡언월도: 긴 자루 끝의 초승달 날, 날에 서린 청룡 문양
  guandao: { pal: { w: '#e8fff0', s: '#a8d8c0', g: '#2a9a60', G: '#5ae8a0', b: '#6a3a20', r: '#d03030', y: '#ffd84a' }, proc: (P) => {
    P.line(1, 15, 10, 6, 'b'); P.px(9, 6, 'y'); P.px(10, 7, 'r');                                                                     // 자루·장식
    P.ell(12.5, 3.5, 3, 3.5, 's'); P.ell(11.5, 4.5, 2, 2.5, '.'); P.px(14, 2, 'w'); P.px(15, 4, 'w'); P.px(13, 1, 'w');               // 초승달 날
    P.px(12, 4, 'G'); P.px(13, 5, 'g'); P.px(14, 4, 'G'); P.px(11, 7, 'G');                                                           // 청룡 문양
  } },
  // 쌍룡검: 엇갈린 두 자루의 검, 푸른 칼집 끈과 용 머리 장식
  twindragon: { pal: { w: '#ffffff', s: '#c8d8e8', d: '#6a7a90', b: '#3a6ab0', B: '#7ac8ff', y: '#ffd84a', r: '#c03030', R: '#ff5a5a' }, proc: (P) => { // [사용자 요청] 검 보구마다 다른 모양: 물결 새김의 엇갈린 쌍검과 붉은 술
    for (let i = 0; i < 11; i++) { P.px(3 + i, 13 - i, i < 9 ? 's' : 'w'); P.px(12 - i, 13 - i, i < 9 ? 's' : 'w'); if (i % 3 === 1) { P.px(3 + i, 13 - i, 'B'); P.px(12 - i, 13 - i, 'B'); } } P.px(14, 2, 'w'); P.px(1, 2, 'w'); // 엇갈린 두 날 (물결 새김)
    P.line(1, 12, 4, 15, 'y'); P.line(11, 15, 14, 12, 'y');                                                             // 날밑
    P.px(1, 15, 'r'); P.px(0, 14, 'r'); P.px(0, 15, 'R'); P.px(14, 15, 'r'); P.px(15, 14, 'r'); P.px(15, 15, 'R');      // 붉은 술
    P.px(7, 9, 'B'); P.px(8, 9, 'B'); P.px(7, 8, 'w'); P.px(8, 8, 'w');
  },
    big: { size: 32, proc: (P) => {
      for (const sd of [1, -1]) { const X = (x) => sd > 0 ? x : 31 - x; // 왼쪽 아래→오른쪽 위 / 오른쪽 아래→왼쪽 위 두 자루
        for (let i = 0; i <= 19; i++) { const x = X(6 + i), y = 25 - i; P.px(x, y, 's'); P.px(x + (sd > 0 ? -1 : 1), y, 'w'); P.px(x, y + 1, 'd'); if (i % 4 === 2) P.px(x, y, 'B'); else if (i % 4 === 3) P.px(x, y, 'b'); } // 곧은 날 + 푸른 물결 새김
        P.px(X(26), 5, 'w'); P.px(X(27), 4, 'w');
        for (let k = -4; k <= 4; k++) P.px(X(6 + k), 25 + k, 'y'); P.px(X(5), 26, 'r');                                       // 날밑 (가운데 붉은 매듭)
        P.px(X(4), 27, 'd'); P.px(X(3), 28, 'd'); P.px(X(2), 29, 'y');                                                      // 손잡이·끝장식
        for (let j = 0; j < 5; j++) { P.px(X(2 + (j % 2)), 30 - (j > 2 ? 0 : 0) + (j > 3 ? 1 : 0), j % 2 ? 'R' : 'r'); P.px(X(1), 29 + (j % 3), 'r'); } } // 길게 늘어진 붉은 술
      P.px(15, 15, 'w'); P.px(16, 15, 'w'); P.px(15, 16, 'B'); P.px(16, 16, 'B'); P.px(16, 14, 'B'); P.px(15, 17, 'b');             // 엇갈린 자리의 푸른 빛
    } } },
  // 잔 다르크의 깃발: 금빛 깃대 끝에 펄럭이는 흰 깃발과 금빛 문양
  banner: { pal: { w: '#f4f0e0', W: '#ffffff', y: '#ffd84a', o: '#c8901a', b: '#8a6a3a', B: '#b08850', u: '#4a6ac8', U: '#2a4a9a', g: '#c8c4b0' }, proc: (P) => {
    P.rect(2, 3, 2, 13, 'b'); P.rect(2, 3, 1, 13, 'B'); P.rect(1, 9, 4, 1, 'y'); P.rect(1, 13, 4, 1, 'o');                         // [사용자 요청] 굵은 깃대 + 금빛 고리
    P.rect(2, 0, 2, 3, 'y'); P.px(1, 1, 'y'); P.px(4, 1, 'y'); P.px(2, 0, 'W');                                                    // 금빛 백합 창끝
    P.tri(4, 3, 15, 5, 4, 11, 'w'); P.tri(4, 3, 14, 6, 11, 8, 'W'); P.px(14, 7, 'w'); P.px(13, 9, 'w'); P.px(15, 5, 'y'); P.px(12, 10, 'y'); // 흰 깃발·금빛 술
    P.rect(7, 5, 1, 4, 'y'); P.rect(6, 6, 3, 1, 'y'); P.px(6, 8, 'o'); P.px(8, 8, 'o'); P.px(10, 6, 'u');                          // 금빛 백합 문양
  },
    // 큰 화면용 32×32 ([사용자 요청] 더 정성스럽게)
    big: { size: 32, proc: (P) => {
      P.rect(4, 6, 3, 25, 'b'); P.rect(4, 6, 1, 25, 'B'); P.rect(3, 15, 5, 2, 'y'); P.rect(3, 24, 5, 2, 'o'); P.rect(3, 5, 5, 1, 'o'); P.rect(5, 0, 1, 5, 'y'); P.rect(4, 1, 3, 4, 'y'); P.rect(2, 2, 1, 3, 'y'); P.rect(8, 2, 1, 3, 'y'); P.px(5, 0, 'W'); P.px(4, 2, 'W'); // [사용자 요청] 굵은 깃대·금빛 고리·백합 창끝
      for (let x = 7; x <= 30; x++) { const u = (x - 7) / 23, wv = Math.round(Math.sin(u * Math.PI * 1.8) * 1.6 * u), h = Math.round(15 - u * 9), top = 6 + wv + Math.round((15 - h) * 0.35), bot = top + h, mid = (top + bot) >> 1, n = x > 23 ? Math.round((x - 23) * 0.5) : 0; // [사용자 요청] 군기처럼 길게 가늘어지는 제비꼬리 깃발
        for (let y = top; y <= bot; y++) { if (n && Math.abs(y - mid) < n) continue; P.px(x, y, y === top || y === bot ? 'y' : (x % 6 === 2 ? 'g' : (y < top + 3 ? 'W' : 'w'))); } }
      const fx = 12, fy = 12; P.rect(fx, fy - 3, 1, 8, 'y'); P.px(fx - 1, fy - 2, 'y'); P.px(fx + 1, fy - 2, 'y'); P.rect(fx - 3, fy + 1, 7, 1, 'o'); // 금빛 백합 문장
      P.px(fx - 2, fy - 1, 'y'); P.px(fx - 3, fy, 'y'); P.px(fx - 3, fy - 1, 'y'); P.px(fx + 2, fy - 1, 'y'); P.px(fx + 3, fy, 'y'); P.px(fx + 3, fy - 1, 'y'); P.px(fx - 1, fy + 3, 'y'); P.px(fx + 1, fy + 3, 'y');
      P.px(fx, fy - 4, 'W'); P.rect(18, 11, 1, 3, 'y'); P.rect(17, 12, 3, 1, 'y'); P.rect(23, 10, 1, 3, 'y'); P.rect(22, 11, 3, 1, 'y');
    } } },
  // 아론다이트: 호수빛이 서린 푸른 은검, 은빛 날밑과 물방울 장식
  arondight: { pal: { w: '#ffffff', c: '#bfe8ff', b: '#6ac8ff', d: '#3a6aa0', s: '#c8d0e0', n: '#2a3a6a', u: '#3a7ac8', U: '#1e4a8a' }, proc: (P) => { // [사용자 요청] 검 보구마다 다른 모양: 호수에서 솟아오른 아론다이트
    P.ell(8, 14, 7, 1.5, 'U'); P.ell(8, 13.5, 5, 1, 'u'); P.px(2, 13, 'c'); P.px(13, 14, 'c');                           // 호수 물결
    for (let y = 2; y <= 12; y++) { P.px(7, y, 'c'); P.px(8, y, 'b'); P.px(9, y, 'd'); } P.px(8, 1, 'w'); P.px(8, 0, 'c'); // 물에서 솟은 푸른 날 (끝이 위)
    P.px(5, 9, 'c'); P.px(11, 6, 'c'); P.px(4, 12, 'b'); P.px(12, 11, 'b');
  },
    big: { size: 32, proc: (P) => {
      P.ell(16, 28, 15, 3.5, 'U'); P.ell(16, 27.5, 12, 2.5, 'u'); P.ell(16, 27, 6, 1.2, 'c'); for (const x of [3, 8, 24, 29]) P.px(x, 28, 'c'); // 호수와 퍼지는 물결
      for (let y = 4; y <= 26; y++) { P.px(15, y, 'c'); P.px(16, y, y % 5 === 2 ? 'w' : 'b'); P.px(17, y, 'd'); } P.px(16, 3, 'c'); P.px(16, 2, 'w'); P.px(15, 4, 'w'); // 물에서 솟아오른 호수빛 날 (끝이 위)
      for (const [x, y] of [[11, 10], [21, 8], [9, 18], [23, 16], [12, 23], [20, 22], [13, 4], [19, 2]]) P.px(x, y, (x + y) % 2 ? 'c' : 'b');      // 날에서 흩어지는 물방울
      P.px(14, 26, 'c'); P.px(18, 26, 'c'); P.px(13, 25, 'w'); P.px(19, 25, 'w');                                                // 솟는 자리의 물보라
    } } },
  // 브라흐마스트라: 불길처럼 타오르는 금빛 궁극의 화살
  brahmastra: { pal: { w: '#ffffff', y: '#ffd84a', o: '#ff8a3a', r: '#d03a1a', b: '#8a5a20' }, proc: (P) => {
    for (let i = 0; i < 11; i++) P.px(2 + i, 13 - i, i < 8 ? 'b' : 'y');                                                             // 화살대
    P.tri(11, 1, 15, 0, 14, 4, 'w'); P.px(13, 2, 'y'); P.px(12, 3, 'y');                                                              // 화살촉
    P.px(1, 13, 'o'); P.px(2, 14, 'o'); P.px(0, 12, 'r'); P.px(3, 15, 'r'); P.px(1, 15, 'o');                                        // 깃
    [[9, 7], [7, 6], [11, 8], [6, 9], [10, 4], [13, 6], [15, 2]].forEach(([x, y], i) => P.px(x, y, i % 2 ? 'o' : 'y'));  // 타오르는 불꽃
  } },
  // 롱기누스의 창: 금빛 자루의 성창, 빛나는 창날과 천 장식
  longinus: { pal: { w: '#ffffff', c: '#fff4c0', y: '#ffd84a', o: '#c8a050', r: '#c03030', b: '#7a5a30' }, proc: (P) => {
    for (let i = 0; i < 12; i++) P.px(1 + i, 14 - i, i < 9 ? 'b' : 'o');                                                            // 자루
    P.tri(11, 3, 15, 0, 13, 5, 'w'); P.px(13, 2, 'c'); P.px(12, 3, 'c');                                                             // 창날
    P.px(10, 4, 'y'); P.px(11, 5, 'y'); P.px(9, 6, 'r'); P.px(9, 7, 'r'); P.px(8, 7, 'r'); P.px(8, 8, 'r');                         // 금 장식·붉은 천
    P.px(15, 3, 'c'); P.px(12, 0, 'c');
  } },
  // 무라마사: 붉은 기운이 서린 검은 날의 요도, 붉은 손잡이
  muramasa: { pal: { d: '#2a1a24', s: '#5a4a5a', r: '#ff3a4a', R: '#8a1a2a', y: '#c8a050' }, proc: (P) => {
    for (let i = 0; i < 11; i++) { P.px(4 + i, 11 - i, 'd'); P.px(4 + i, 10 - i, i % 3 ? 's' : 'r'); } P.px(15, 0, 'r');            // 휘어진 검은 날 + 붉은 날빛
    P.rect(3, 11, 2, 1, 'y'); P.px(3, 12, 'y');                                                                                      // 코등이
    for (let i = 0; i < 3; i++) { P.px(2 - i, 13 + i, 'R'); P.px(3 - i, 13 + i, i % 2 ? 'r' : 'R'); }                                // 붉은 손잡이
    P.px(8, 4, 'r'); P.px(11, 2, 'r'); P.px(13, 4, 'r');
  } },
  // 병마용: 상투 튼 흙빛 병사의 얼굴과 비늘 갑옷
  terracotta: { pal: { a: '#b08860', A: '#c8a078', H: '#d8b890', d: '#8a6440', D: '#5a4028', e: '#3a2a18', r: '#a0402a' }, proc: (P) => {
    P.ell(8, 6, 3.5, 4, 'a'); P.px(7, 6, 'e'); P.px(10, 6, 'e'); P.rect(7, 8, 3, 1, 'd'); P.rect(9, 1, 3, 2, 'd'); P.px(7, 4, 'A');   // 얼굴·상투
    P.rect(3, 10, 11, 6, 'd'); for (let y = 11; y < 16; y += 2) for (let x = 3 + (y % 4 ? 1 : 0); x < 14; x += 2) P.px(x, y, 'D');   // 비늘 갑옷
    P.rect(4, 10, 9, 1, 'A');
  },
    // 큰 화면용 32×32 ([사용자 요청] 더 정성스럽게)
    big: { size: 32, proc: (P) => {
      P.ell(16, 3.5, 3, 2.5, 'd'); P.px(15, 2, 'A'); P.rect(11, 6, 10, 2, 'D'); P.rect(11, 6, 10, 1, 'd');             // 상투·머리띠
      P.ell(16, 11, 5.5, 6, 'a'); P.ell(14.5, 9.5, 2.5, 2.5, 'A'); P.px(13, 8, 'H');                                     // 얼굴
      P.rect(12, 10, 3, 1, 'D'); P.rect(18, 10, 3, 1, 'D'); P.px(13, 11, 'e'); P.px(19, 11, 'e'); P.rect(16, 11, 1, 3, 'd'); // 굳은 눈매·코
      P.rect(13, 15, 7, 1, 'D'); P.px(13, 14, 'D'); P.px(19, 14, 'D'); P.rect(15, 16, 3, 1, 'e');                       // 콧수염·입
      P.rect(14, 17, 5, 2, 'd');                                                                                       // 목
      P.rect(5, 19, 23, 12, 'd'); P.ell(7, 20, 4, 3, 'a'); P.ell(25, 20, 4, 3, 'a');                                     // 몸통·어깨 보호대
      for (let y = 20; y < 31; y += 2) for (let x = 7 + (y % 4 ? 0 : 1); x < 26; x += 2) { P.px(x, y, 'a'); P.px(x, y + 1, 'D'); } // 비늘 갑옷 (판과 리벳)
      P.rect(15, 19, 3, 12, 'D'); P.rect(16, 19, 1, 12, 'r'); P.px(16, 24, 'H');                                         // 가운데 매듭끈
    } } },
  // 모세의 지팡이: 끝이 휘어진 나무 지팡이, 양옆으로 갈라지는 물결
  moses: { pal: { b: '#8a5a30', B: '#5a3a1a', L: '#b07a48', w: '#ffffff', c: '#bfe8ff', u: '#3a7ac8', U: '#5a9ae0', D: '#1e4a8a', n: '#d8c090', N: '#b8a070', y: '#ffd84a' }, proc: (P) => {
    P.line(8, 15, 8, 3, 'b'); P.px(7, 3, 'b'); P.px(6, 2, 'b'); P.px(6, 1, 'B'); P.px(7, 0, 'B'); P.px(9, 1, 'b'); P.px(9, 8, 'B');  // 지팡이
    for (let y = 6; y < 16; y++) { P.px(3 - (y % 2), y, 'u'); P.px(13 + (y % 2), y, 'u'); } P.px(2, 5, 'c'); P.px(14, 5, 'c'); P.px(4, 9, 'c'); P.px(12, 11, 'c'); // 갈라진 물결
    P.px(8, 0, 'y'); P.px(10, 2, 'w');
  },
    // 큰 화면용 32×32 ([사용자 요청] 더 정성스럽게)
    big: { size: 32, proc: (P) => {
      for (let y = 6; y < 32; y++) { const wv = Math.round(Math.sin(y * 0.6) * 0.8); for (let x = 0; x <= 9 + wv; x++) P.px(x, y, y > 24 ? 'D' : y > 14 ? 'u' : 'U'); for (let x = 22 - wv; x < 32; x++) P.px(x, y, y > 24 ? 'D' : y > 14 ? 'u' : 'U'); } // 갈라진 두 물벽
      for (let x = 0; x < 32; x++) { if (x > 10 && x < 21) continue; const top = 6 + Math.round(Math.sin(x * 0.9) * 1); P.px(x, top, 'w'); P.px(x, top - 1, x % 3 ? 'c' : 'w'); } // 물마루 거품
      for (let y = 10; y < 30; y += 4) { P.px(4, y, 'c'); P.px(27, y + 2, 'c'); P.px(9, y + 1, 'c'); P.px(23, y - 1, 'c'); }   // 물벽 속 빛
      for (let y = 6; y < 32; y++) { const hw = Math.round(1 + (y - 7) * 0.22); for (let x = 9; x <= 22; x++) { const wv = Math.round(Math.sin(y * 0.6) * 0.8); if (x <= 9 + wv || x >= 22 - wv) continue; P.px(x, y, Math.abs(x - 16) <= hw ? ((x + y) % 5 ? 'n' : 'N') : 'N'); } } // 드러난 바닥 + 멀리까지 이어지는 바닷속 길
      P.line(16, 30, 16, 7, 'b'); P.line(17, 30, 17, 8, 'B'); P.px(16, 6, 'b'); P.px(15, 5, 'b'); P.px(14, 4, 'L'); P.px(13, 5, 'b'); P.px(13, 6, 'B'); P.px(16, 18, 'L'); P.px(16, 12, 'L'); // 끝이 휜 지팡이
      P.px(15, 3, 'y'); P.px(14, 2, 'w'); P.px(18, 4, 'y'); P.px(12, 3, 'y'); P.px(16, 2, 'y');                                                       // 지팡이 끝의 빛
    } } },
  // 아킬레우스의 방패: 청동 테를 겹겹이 두른 둥근 금빛 방패와 가운데 돌기
  achilles: { pal: { o: '#8a5a20', b: '#c88a30', y: '#ffc850', w: '#fff4d0', d: '#5a3a14' }, proc: (P) => {
    P.ell(8, 8, 7, 7, 'o'); P.ell(8, 8, 6, 6, 'y'); P.ell(8, 8, 4.6, 4.6, 'b'); P.ell(8, 8, 3.4, 3.4, 'y'); P.ell(8, 8, 1.8, 1.8, 'd'); P.px(8, 8, 'w');
    for (const [x, y] of [[8, 2], [14, 8], [8, 14], [2, 8], [4, 4], [12, 4], [4, 12], [12, 12]]) P.px(x, y, 'w'); P.px(6, 6, 'w');
  } },
  // 황금 양털: 몽글몽글한 금빛 양털 뭉치와 반짝임
  fleece: { pal: { y: '#ffd870', o: '#c89a40', w: '#fff4c0', d: '#8a6a20' }, proc: (P) => {
    for (const [x, y, r] of [[5, 7, 3.2], [9, 6, 3.4], [12, 8, 2.8], [4, 10, 2.8], [8, 10, 3.4], [12, 11, 2.6]]) P.ell(x, y, r, r, 'o');
    for (const [x, y, r] of [[5, 7, 2.2], [9, 6, 2.4], [12, 8, 1.8], [4, 10, 1.8], [8, 10, 2.4], [12, 11, 1.6]]) P.ell(x, y, r, r, 'y');
    for (const [x, y] of [[8, 5], [4, 6], [7, 9], [11, 7], [10, 11]]) P.px(x, y, 'w'); P.rect(6, 13, 4, 1, 'd'); P.px(14, 3, 'w'); P.px(2, 3, 'w');
  } },
  // 성검의 칼집: 금테와 푸른 바탕, 금빛 문양이 새겨진 칼집 (대각선)
  scabbard: { pal: { b: '#2a4a9a', c: '#4a6ac8', y: '#f0c040', o: '#b08020', w: '#fff4c0' }, proc: (P) => {
    for (let i = 0; i < 11; i++) { const x = 3 + i, y = 13 - i; P.px(x, y, 'b'); P.px(x + 1, y, 'c'); P.px(x, y - 1, 'c'); }   // 칼집 몸
    for (const i of [2, 5, 8]) { P.px(3 + i, 13 - i, 'y'); P.px(4 + i, 12 - i, 'y'); }                                      // 금빛 문양
    P.px(14, 2, 'y'); P.px(14, 1, 'y'); P.px(13, 1, 'y'); P.px(15, 2, 'o');                                                    // 입구 금테
    P.px(2, 14, 'y'); P.px(1, 14, 'o'); P.px(2, 13, 'y'); P.px(9, 7, 'w'); P.px(6, 10, 'w');                                   // 끝장식·빛
  } },
  // 솔로몬의 7번째 반지: [사용자 결정] 보석 없는 굵은 금반지 — 띠에 새긴 일곱 개의 문양과 위쪽의 작은 인장(육각별), 보랏빛 광채
  ring: { pal: { y: '#ffd84a', o: '#c8a050', m: '#8a6a20', p: '#a070e0', q: '#d8b8ff', w: '#ffffff' }, proc: (P) => {
    P.ell(8, 8.5, 6.5, 5.5, 'y'); P.ell(8, 9, 6, 4.8, 'o'); P.ell(8, 8.5, 4, 3.3, '.');                                    // 굵은 반지 (가운데 비움)
    P.ell(8, 3.5, 2.5, 1.5, 'y'); P.px(8, 3, 'm'); P.px(7, 4, 'm'); P.px(9, 4, 'm'); P.px(7, 3, 'q'); P.px(9, 3, 'q');      // 위쪽 인장 (보석 대신 새김)
    for (const [x, y] of [[3, 7], [2, 9], [3, 11], [6, 13], [10, 13], [13, 11], [14, 9]]) P.px(x, y, 'm');                  // 띠의 일곱 문양
    P.px(4, 5, 'w'); P.px(12, 6, 'p'); P.px(1, 4, 'q');
  } }
};
function treasureIcon(T, big, themeKey) {
  const DT = themeKey && typeof uniqueEquip === 'function' && uniqueEquip() ? uniqueEquip().resolveTreasure(T.icon, themeKey) : null; // 고유 스킨 테마 보구 외형
  const D = DT || TREASURE_ICONS[T.icon], useBig = big && D && D.big, key = 'trs|' + T.id + (useBig ? '|big' : '') + (DT ? '|' + themeKey : ''); let s = spriteCache.get(key);
  if (s === undefined) {
    const pal = D ? Object.assign({ k: OUTLINE }, D.pal) : null;
    s = !D ? null : useBig ? bakeProc(D.big.size, D.big.size, D.big.proc, pal) : bakeProc(16, 16, D.proc, pal);
    spriteCache.set(key, s);
  }
  return s;
}
// scale: 16px 기준 배율. 2배 이상이면 고해상도 그림(big)이 있으면 그것을 씀
function drawTreasureIcon(ctx, T, cx, cy, scale = 1, themeKey) {
  const s = treasureIcon(T, scale >= 2, themeKey); if (!s) return;
  const px = 16 * scale, k = px / s.w;
  if (scale >= 1.2) { // [사용자 요청] 있어 보이게: 보구 색 후광 + 반짝이는 별빛 (카드·알림·보관대 — HUD 작은 칸은 그대로)
    const t = performance.now() / 1000, c = T.color || '#ffd84a', R = px * 0.78, a0 = ctx.globalAlpha;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a0 * (0.28 + 0.08 * Math.sin(t * 2.4)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a0 * 0.35; ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R * 0.86, t * 0.8, t * 0.8 + 1.4); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, R * 0.86, t * 0.8 + Math.PI, t * 0.8 + Math.PI + 1.4); ctx.stroke();
    ctx.restore(); ctx.globalAlpha = a0;
  }
  ctx.drawImage(s.n, Math.round(cx - s.w * k / 2), Math.round(cy - s.h * k / 2), s.w * k, s.h * k);
  if (scale >= 1.2) { // 반짝임: 아이콘 위를 도는 네 갈래 별빛 두 개
    const t = performance.now() / 1000, a0 = ctx.globalAlpha; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 2; i++) { const ph = (t * 0.7 + i * 0.5) % 1, tw = Math.max(0, Math.sin(ph * Math.PI)); if (tw < 0.05) continue;
      const a = i * 2.4 + Math.floor(t * 0.7 + i * 0.5) * 1.7, x = Math.round(cx + Math.cos(a) * px * 0.38), y = Math.round(cy + Math.sin(a) * px * 0.38), L = Math.max(1, Math.round(px * 0.09 * tw));
      ctx.globalAlpha = a0 * tw; ctx.fillRect(x - L, y, L * 2 + 1, 1); ctx.fillRect(x, y - L, 1, L * 2 + 1); }
    ctx.restore(); ctx.globalAlpha = a0;
  }
}
