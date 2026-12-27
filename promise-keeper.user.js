// ==UserScript==
// @name         약속 노트 for 크랙
// @namespace    promise-keeper.crack
// @version      0.7.3
// @description  캐릭터 채팅에서 유저와 캐릭터의 약속, 미션을 찾아 투두리스트로 정리해요. 이야기 속 날짜 기준. PC·아이폰·갤럭시 지원.
// @updateURL    https://raw.githubusercontent.com/makerrrr2123/promise-keeper/main/promise-keeper.user.js
// @downloadURL  https://raw.githubusercontent.com/makerrrr2123/promise-keeper/main/promise-keeper.user.js
// @match        https://crack.wrtn.ai/*
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM.getValue
// @grant        GM.setValue
// @noframes
// ==/UserScript==

(() => {
  'use strict';
  const VERSION = '0.7.3';
  if (window.__promiseKeeperLoaded) return;
  window.__promiseKeeperLoaded = true;

  /* =========================================================
   * 1. 저장소 (Tampermonkey / iOS Userscripts / 일반 브라우저)
   * ========================================================= */
  const KEY_ITEMS = 'pk_items_v1';
  const KEY_STORY = 'pk_story_v1';
  const KEY_ME = 'pk_me_v1';
  const KEY_DISMISS = 'pk_dismissed_v1';
  const KEY_POS = 'pk_fab_pos_v1';
  async function sget(key, def) {
    try {
      let v = null;
      if (typeof GM !== 'undefined' && GM.getValue) v = await GM.getValue(key, null);
      else if (typeof GM_getValue === 'function') v = GM_getValue(key, null);
      if (v != null) return typeof v === 'string' ? JSON.parse(v) : v;
    } catch {}
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
  }
  async function sset(key, val) {
    const json = JSON.stringify(val);
    try { localStorage.setItem(key, json); } catch {}
    try {
      if (typeof GM !== 'undefined' && GM.setValue) await GM.setValue(key, json);
      else if (typeof GM_setValue === 'function') GM_setValue(key, json);
    } catch {}
  }

  /* =========================================================
   * 2. 날짜 유틸
   * ========================================================= */
  const DAYS = '일월화수목금토';
  const pad = (n) => String(n).padStart(2, '0');
  const toDateStr = (d) => `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDate = (s) => new Date(`${s}T00:00`);
  const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
  const monIdx = (day) => (day + 6) % 7;
  const realToday = () => toDateStr(new Date());

  // off: 판타지 연호처럼 실제 달력과 요일이 다를 때 상태창 요일에 맞추는 값
  const dow = (d, off = 0) => DAYS[(d.getDay() + off) % 7];
  function fmtDateFull(s, off = 0) { // 2027.09.21.화요일
    const d = parseDate(s);
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}.${dow(d, off)}요일`;
  }
  function fmtDateShort(s, off = 0) { // 09.21(화)
    const d = parseDate(s);
    return `${pad(d.getMonth() + 1)}.${pad(d.getDate())}(${dow(d, off)})`;
  }
  function fmtTime(t) {
    const [h, m] = t.split(':').map(Number);
    return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${pad(m)}`;
  }

  /* ---------- 한국어 숫자 ---------- */
  const NATIVE = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 열한: 11, 열두: 12, 스무: 20 };
  function sino(s) {
    const d = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9 };
    let n = 0, cur = 0;
    for (const ch of s) {
      if (ch === '십') { n += (cur || 1) * 10; cur = 0; } else if (d[ch]) cur = d[ch]; else return NaN;
    }
    return n + cur;
  }
  const numOf = (s) => (/^\d+$/.test(s) ? +s : s in NATIVE ? NATIVE[s] : sino(s));
  const NUM = '(\\d{1,3}|열한|열두|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|[일이삼사오육칠팔구십]{1,3})';

  /* ---------- 이야기 속 날짜·장소 (상태창의 │2027.09.21.화요일 08:30│힐 하우스 303호│) ---------- */
  const RE_STORY = /(?<!\d)(\d{3,4})\s?[.\/\-년]\s?(\d{1,2})\s?[.\/\-월]\s?(\d{1,2})\s?[.일]?\s?(?:\(?([월화수목금토일])(?:요일)?\)?)?\s*(?:(\d{1,2}):(\d{2}))?/g;
  // loose=false(기본): 상태창처럼 │ 옆에 붙은 날짜만. 메시지 시간 "2026.12.28 04:38" 같은 건 무시
  function storyIn(text, loose) {
    let last = null;
    for (const m of text.matchAll(RE_STORY)) {
      const mo = +m[2], da = +m[3];
      if (mo < 1 || mo > 12 || da < 1 || da > 31) continue;
      const rest = text.slice(m.index + m[0].length);
      if (!loose && !/[│|ㅣ]\s*$/.test(text.slice(Math.max(0, m.index - 4), m.index)) && !/^\s*[│|ㅣ]/.test(rest)) continue;
      const lm = rest.match(/^\s*[│|ㅣ]\s*([^│|ㅣ\]\n]{2,40}?)\s*(?=[│|ㅣ\]\n]|$)/);
      const date = `${m[1].padStart(4, '0')}-${pad(mo)}-${pad(da)}`;
      const off = m[4] ? (DAYS.indexOf(m[4]) - parseDate(date).getDay() + 7) % 7 : 0;
      last = { date, time: m[5] ? `${pad(+m[5])}:${m[6]}` : '', loc: lm ? lm[1].trim() : '', off };
    }
    return last;
  }
  let lastScanStory = null;
  const liveStory = () => storyIn(document.body ? document.body.innerText : '') || lastScanStory;

  /* =========================================================
   * 3. 날짜·시간·장소 읽기 (기준 = 그 장면의 이야기 속 날짜)
   * ========================================================= */
  const HOUR_RE = new RegExp(`(오전|오후|아침|점심|낮|저녁|밤|새벽)?\\s?(열한|열두|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|\\d{1,2})\\s?시(?![간작계장도키켜각선절즌])\\s?(?:(\\d{1,2}|[일이삼사오육칠팔구십]{1,3})\\s?분|(반))?`);
  const REL_RE = new RegExp(`${NUM}\\s?(분|시간)\\s?(?:뒤|후|있다가|이따가)`);
  const NATIVE_DAYS = { 하루: 1, 이틀: 2, 사흘: 3, 나흘: 4, 닷새: 5, 엿새: 6, 이레: 7, 열흘: 10, 보름: 15 };
  const RE_WHEN_ANY = new RegExp(`(오늘|이따|내일|모레|글피|주말|다음\\s?(?:주|달)|담주|이번\\s?주|내년|[월화수목금토일]요일|\\d{1,2}\\s?월\\s?\\d{1,2}\\s?일|${NUM}\\s?(?:일|주|달|개월|년|해)\\s?(?:뒤|후|만에|안에)|이틀|사흘|나흘|닷새|엿새|이레|열흘|보름|\\d{1,2}\\s?시|(?:열한|열두|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\\s?시(?![간작계장도키켜각선절즌])|\\d{1,2}:\\d{2}|${NUM}\\s?(?:분|시간)\\s?(?:뒤|후)|새벽|저녁에|점심에|아침에|밤에)`);

  function parseWhen(text, base) {
    const today = parseDate(base.date);
    let date = null, m;
    if (/오늘|이따/.test(text)) date = today;
    if (/내일/.test(text)) date = addDays(today, 1);
    if (/모레/.test(text)) date = addDays(today, 2);
    if (/글피/.test(text)) date = addDays(today, 3);
    if ((m = text.match(new RegExp(`${NUM}\\s?일\\s?(?:뒤|후|만에|안에)`)))) date = addDays(today, numOf(m[1]));
    if ((m = text.match(new RegExp(`${NUM}\\s?주\\s?(?:뒤|후|만에)`)))) date = addDays(today, 7 * numOf(m[1]));
    if ((m = text.match(/(하루|이틀|사흘|나흘|닷새|엿새|이레|열흘|보름)\s?(?:뒤|후|안에|이내|만에|있다가)/))) date = addDays(today, NATIVE_DAYS[m[1]]);
    if ((m = text.match(new RegExp(`${NUM}\\s?(?:달|개월)\\s?(?:뒤|후|만에)`)))) { const d = new Date(today); d.setMonth(d.getMonth() + numOf(m[1])); date = d; }
    if ((m = text.match(new RegExp(`${NUM}\\s?(?:년|해)\\s?(?:뒤|후|만에)`)))) { const d = new Date(today); d.setFullYear(d.getFullYear() + numOf(m[1])); date = d; }
    if ((m = text.match(new RegExp(`(?:제한\\s?시간|기한|마감)\\s?[:：]?\\s?${NUM}\\s?(일|주)`)))) date = addDays(today, numOf(m[1]) * (m[2] === '주' ? 7 : 1));
    if (/다음\s?달/.test(text) && !date) { const d = new Date(today); d.setMonth(d.getMonth() + 1); date = d; }
    if (/내년/.test(text) && !date) { const d = new Date(today); d.setFullYear(d.getFullYear() + 1); date = d; }
    if (/주말/.test(text) && !date) date = addDays(today, (6 - (today.getDay() + (base.off || 0)) % 7 + 7) % 7);
    if ((m = text.match(/(다음\s?주|담주|이번\s?주)?\s?([월화수목금토일])요일/))) {
      const t = DAYS.indexOf(m[2]), c = (today.getDay() + (base.off || 0)) % 7;
      const diff = m[1] && /다음|담/.test(m[1]) ? monIdx(t) - monIdx(c) + 7
        : m[1] ? monIdx(t) - monIdx(c) : (t - c + 7) % 7;
      date = addDays(today, diff);
    } else if (/다음\s?주|담주/.test(text) && !date) date = addDays(today, 7);
    if ((m = text.match(/(\d{1,2})\s?월\s?(\d{1,2})\s?일/))) {
      const d = new Date(today.getFullYear(), +m[1] - 1, +m[2]);
      if (d < today) d.setFullYear(d.getFullYear() + 1);
      date = d;
    }

    let time = '';
    if ((m = text.match(REL_RE)) && base.time) {
      // "삼십 분 뒤에" → 이야기 속 지금 시각 + 30분
      const n = numOf(m[1]);
      const dt = new Date(`${base.date}T${base.time}`);
      dt.setMinutes(dt.getMinutes() + (m[2] === '시간' ? n * 60 : n));
      date = new Date(dt); date.setHours(0, 0, 0, 0);
      time = `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    } else if ((m = text.match(/(?<!\d)([01]\d|2[0-3])([0-5]\d)\s?시/))) {
      time = `${m[1]}:${m[2]}`; // 군대식 0400시
    } else if ((m = text.match(HOUR_RE))) {
      let h = NATIVE[m[2]] ?? +m[2];
      const min = m[3] ? numOf(m[3]) : m[4] ? 30 : 0;
      const ap = m[1] || '';
      if (/오후|저녁|밤/.test(ap) && h < 12) h += 12;
      else if (/점심|낮/.test(ap) && h < 6) h += 12;
      else if (!ap && h >= 1 && h <= 6) h += 12;
      if (/오전|아침|새벽/.test(ap) && h === 12) h = 0;
      if (h <= 23 && min < 60) time = `${pad(h)}:${pad(min)}`;
    } else if ((m = text.match(/(\d{1,2}):(\d{2})/))) {
      time = `${pad(+m[1])}:${m[2]}`;
    }
    if (!date && time) date = base.time && time < base.time && !/오늘/.test(text) ? addDays(today, 1) : today; // 23:40에 "0400시" → 다음날
    return { date: date ? toDateStr(date) : '', time };
  }

  const PLACE_PATTERNS = [
    /에서\s?(?:다시\s|같이\s|함께\s|또\s)?(?:[가-힣]+\s)?(?:만나|보|봐|기다|봬|뵙|볼|만날|놀|먹|대기|합류|집결)/,
    /(?:으로|로)\s?(?:와|나와|올래|갈게|갈께|데리러|가자|이동|집결|침투|잠입)/,
    /에\s?(?:가자|갈래|가기로|놀러|잠입|침투|도착)/,
  ];
  const HERE = /^(이\s?장소|이곳|이\s?곳|여기|이\s?자리|요기)$/;
  const NOT_PLACE = /^(오늘|이따|내일|모레|글피|주말|저녁|점심|아침|밤|새벽|낮|오전|오후|다음|담주|이번|주|그럼|그리고|그래서|우리|같이|함께|꼭|진짜|그냥|내가|너|나|다시|또|결국|[월화수목금토일]요일|\d.*|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두|시|반|분|뒤|후)$/;
  function extractPlace(text, loc) {
    if (/(여기서|이곳에서|여기에서)\s?(?:다시\s|또\s)?(?:만나|보|기다)/.test(text)) return loc || '여기';
    for (const re of PLACE_PATTERNS) {
      const m = text.match(re);
      if (!m) continue;
      const before = text.slice(0, m.index).split(/\s+/).filter(Boolean);
      let start = 0;
      before.forEach((t, i) => { if (t.length > 1 && /[에엔는은이가을를도,.…!?~*"”』」)\]]$/.test(t) && i < before.length - 1) start = i + 1; });
      const toks = before.slice(start).slice(-3);
      while (toks.length > 1 && NOT_PLACE.test(toks[0])) toks.shift();
      const p = toks.join(' ').replace(/[*"“”'‘’\[\]]/g, '').trim();
      if (HERE.test(p)) return loc || p;
      if (p && !NOT_PLACE.test(p) && p.length <= 25) return p;
    }
    return '';
  }

  /* =========================================================
   * 4. 분류: 🤝 약속(유저↔캐릭터)  🎯 미션  🚩 목표(상태창)
   * ========================================================= */
  const CATS = {
    meet: { icon: '🤝', name: '약속' },
    mission: { icon: '🎯', name: '미션' },
  };
  const W = RE_WHEN_ANY.source;
  // 그 자체로 "만나는" 약속인 표현
  const RE_MEET_DIRECT = [
    /만나(?:자|요|기로|러\s?갈|러\s?와|줄래|줄게|볼래|볼까|는\s?거[다야])/,
    /만날\s?(?:래|까|거야|거다|게)/,
    /(?:데리러|마중)\s?(?:갈게|갈께|올게|나갈게|나올래|와)/,
    /(?<!업)데이트\s?(?:하자|할래|신청|가자|약속|하기로)/,
    new RegExp(`${W}[^.!?]{0,25}?(?:보자|봐요|봐|봬요|뵐게요|봅시다)(?![가-힣])`),
    /에서\s?기다릴(?:게|께|테니)/,
  ];
  // 약속이긴 한데 "누구와"인지 확인이 필요한 표현
  const RE_MEET_SOFT = [
    /약속(?:했|할게|할께|이다|이야|한\s?거|하자|지켜|해\s?줘|해줘|하는\s?거다|이지|해[.!?~]|해$)/,
    /[가-힣]+기로\s?(?:했|한\s?거|하자|약속|된)/,
    /(?:같이|함께)\s?(?:[가-힣]+\s){0,2}(?:가자|갈래|먹자|먹을래|보자|볼래|하자|듣자|들을래|보러\s?가)/,
    new RegExp(`${W}[^.!?]{0,25}?(?:가자|놀자|먹자|갈래|놀래|먹을래)`),
  ];
  const RE_NEG = /(취소|깨자|깼|깨버|못\s?지키|못\s?가|못\s?만나|안\s?만나|없던\s?걸로|파토|미루|만나지\s?마|말자)/;
  const RE_REPORTED = /(?:자고|기로|라고|다고)\s?(?:했대|했다던|했다더|하더라|하던데|그랬대|그러던데|했다고|했다며)/;
  const RE_WISH = /(고\s?싶|으면\s?좋겠|면\s?좋겠|했으면)/;
  const RE_PAST = /(했었|했던|만났었|만났던|기로\s?한\s?적|그때\s?만나)/;
  const RE_REFUSE = /^(싫어|싫거든|안\s?돼|됐거든|됐어|꺼져|거절|안\s?만나|미안한데\s?못)/;
  const RE_JOINT = /(우리|같이|함께|너랑|너하고|나랑|나하고|둘이|두\s?사람|너도|나도|너를|널|너한테|당신|둘은|둘의|너희)/;
  const RE_PARTNER = /(?<![가-힣])([가-힣]{2,6}?)(?:이랑|랑|하고|이와|와|과)\s?[^.!?]{0,20}?(?:만나|같이|함께|약속|데이트|놀기로|가기로|보기로)/;
  const RE_PARTNER_OBJ = /(?<![가-힣])([가-힣]{2,6}?)(?:을|를)\s?[^.!?]{0,20}?(?:만나|데리러|마중)/;
  const NOT_PERSON = /^(너|나|저|우리|둘|그녀|그|당신|자기|너희|저희|공부|일|얘기|이야기|운동|준비|정리|생각|숙제|수업|청소|산책|쇼핑|밥|술|영화|커피|사람|이곳|여기|장소|시간)$/;

  const RE_MISSION_LABEL = /(미션|퀘스트|임무|의뢰|지령|작전|목표)[^:：\]\n]{0,10}[:：]\s?(.+)/;
  const RE_MISSION_WORD = /(임무|작전|미션|퀘스트|의뢰|토벌|정찰|잠입|침투|구출|호위|섬멸|탈환|봉인|격파|처치|확보|저지|브리핑|지령|암살|탈출|수색|회수|파괴|사수|퇴치|봉쇄|교란|격퇴|제압)/;
  const RE_ORDER = /(아라|어라|해라|하라|여라|거라|십시오|하도록|할\s?것|하는\s?것이다|하는\s?것|완수|목표는|목표다|목표야|명령이다|명령한다|임무다|임무야|임무는|수행)/;
  const RE_POINTER = /^(?:이것이|이게|그게|그것이|이상이|이상)\s?(?:바로\s)?(?:너희|너|당신|우리|자네|귀관)?(?:들)?의?\s?(?:임무|목표|미션|작전)/;
  const RE_CHOICE = /^\s*\[?\s*(\d+\.|.{0,12}선택지)/;
  const isMission = (s) => RE_MISSION_LABEL.test(s) || (RE_MISSION_WORD.test(s) && RE_ORDER.test(s) && !/(실패했|성공했|끝났|완료했|했었)/.test(s));

  // 이 미션이 누구 건지: 'me' | 'other' | ''(모름 → 내 걸로 봄)
  const RE_OWNER = /([가-힣A-Za-z]{1,10})\s?(?:의|에게|한테|에게만)\s?(?:돌발\s?|긴급\s?|히든\s?|서브\s?|메인\s?)?(?:미션|퀘스트|임무|의뢰|지령|선택지|목표)/;
  const RE_CHOICE_HEAD = /^\s*\**\s*\[?\s*([가-힣A-Za-z]{1,10})\s?의\s?(?:선택지|선택)/;
  function missionOwner(text, after, me) {
    const m = text.match(RE_OWNER);
    if (m && !/^(시스템|돌발|긴급|히든|서브|메인|오늘|이번|다음|너|당신|우리|너희|모두|전원)$/.test(m[1])) return isMe(m[1], me) ? 'me' : 'other';
    if (/공략\s?대상/.test(text)) return 'other'; // 미연시: 공략 대상 = 유저 → 캐릭터가 받은 미션
    for (const l of after) { // 바로 뒤에 붙은 [OO의 선택지] 를 봄
      const c = l.match(RE_CHOICE_HEAD);
      if (c) return isMe(c[1], me) ? 'me' : 'other';
    }
    return '';
  }

  function isMe(p, me) { return !!p && me.some((n) => n && (p === n || (p.length >= 2 && n.endsWith(p)) || p.endsWith(n))); }

  // 유저와 캐릭터가 만나는 약속인지 판단 → { who } 또는 null
  function meetCheck(s, speaker, me) {
    const direct = RE_MEET_DIRECT.some((r) => r.test(s));
    const soft = !direct && RE_MEET_SOFT.some((r) => r.test(s));
    if (!direct && !soft) return null;
    if (RE_NEG.test(s) || RE_REPORTED.test(s) || RE_WISH.test(s) || RE_PAST.test(s)) return null;
    const mentionsMe = me.some((n) => n && s.includes(n));
    const speakerIsMe = isMe(speaker, me);
    // "알바하기로 했어" 같은 혼자 일정은 제외 (우리/같이/너 등이 있거나 '약속'이어야 함)
    if (soft && !RE_JOINT.test(s) && !mentionsMe && !/약속/.test(s)) return null;
    let who = speakerIsMe ? '' : speaker;
    const pm = s.match(RE_PARTNER) || s.match(RE_PARTNER_OBJ);
    if (pm && !NOT_PERSON.test(pm[1]) && !isMe(pm[1], me)) {
      if (!(speakerIsMe || mentionsMe)) return null; // 캐릭터가 다른 사람이랑 한 약속
      who = pm[1];
    }
    return { who };
  }

  /* ---------- 한 줄 요약 ---------- */
  const hasBatchim = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; };
  const josa = (w, a, b) => w + (/[가-힣]$/.test(w) ? (hasBatchim(w) ? a : b) : `${a}(${b})`);
  const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const DATE_WORD = /^(오늘|이따|내일|모레|글피|주말|다음|담주|이번|우리|그럼|그리고|꼭|진짜|다시|[월화수목금토일]요일.*|.*\d.*|.*(?:뒤|후)에?|.*시에?)$/;

  function meetAction(t) {
    if (/만나|만날|보자|봐요|봬요|뵐게|봅시다|(?:^|[^가-힣])봐(?![가-힣])/.test(t)) return '만나기로 함';
    if (/데리러|마중/.test(t)) return '데리러 오기로 함';
    if (/기다릴/.test(t)) return '기다리기로 함';
    if (/(?<!업)데이트/.test(t)) return '데이트하기로 함';
    const cls = t.match(/(수업|강의|세미나|스터디|특강)/);
    if (cls) return `${cls[1]} 같이 듣기로 함`;
    let m = t.match(/([가-힣]+)기로\s?(?:했|한|하자|약속|된)/);
    if (m && !/^(하|만나)$/.test(m[1])) {
      const toks = t.slice(0, m.index).split(/\s+/).filter(Boolean).slice(-2).filter((w) => !DATE_WORD.test(w) && (/^(같이|함께)$/.test(w) || !/[에는은이가,.!?]$/.test(w)));
      return `${toks.length ? toks.join(' ') + ' ' : ''}${m[1]}기로 함`;
    }
    m = t.match(/(?:같이|함께)\s?(?:([가-힣]+)\s)?(?:([가-힣]+)\s)?(가자|갈래|먹자|먹을래|보자|볼래|하자|가)/);
    if (m) {
      const obj = [m[1], m[2]].filter((w) => w && !DATE_WORD.test(w)).join(' ');
      const v = { 가자: '가기로', 갈래: '가기로', 먹자: '먹기로', 먹을래: '먹기로', 보자: '보기로', 볼래: '보기로', 하자: '하기로', 가: '가기로' }[m[3]];
      return `같이 ${obj ? obj + ' ' : ''}${v} 함`;
    }
    const ev = t.match(/(파티|축제|공연|콘서트|영화|여행|불꽃놀이|경기|무도회|바다)/);
    if (ev) return `${ev[1]} 같이 가기로 함`;
    return '약속함';
  }
  function missionCore(s) {
    let m = s.match(RE_MISSION_LABEL); if (m) s = m[2];
    m = s.match(/['‘"“]([^'’"”]{4,})['’"”]/); if (m && RE_MISSION_WORD.test(m[1])) s = m[1];
    m = s.match(/목표는\s?(.+?)(?:이다|다|야|입니다)?[.!]?$/); if (m) s = m[1];
    s = s.replace(/^(잘\s?들어(?:라|요)?|좋아|자|명심해(?:라)?|알겠나|이번\s?(?:임무|작전)은)[,.!]?\s*/, '');
    s = s.replace(/\s*[가-힣A-Za-z]{1,10}의\s?선택지.*$/, '');
    return clip(s.replace(/[\[\]*'"‘’“”]/g, '').replace(/[.。]+$/, '').trim(), 80);
  }
  function autoSummary(it) {
    if (it.cat === 'mission') return missionCore(it.text || '');
    const act = meetAction(it.text || '');
    if (act.startsWith('데리러')) {
      const ro = (w) => w + (hasBatchim(w) && (w.charCodeAt(w.length - 1) - 0xac00) % 28 !== 8 ? '으로' : '로');
      return [it.who && josa(it.who, '이', '가'), it.place && ro(it.place), act].filter(Boolean).join(' ');
    }
    const parts = [];
    if (it.place) parts.push(`${it.place}에서`);
    if (it.who) parts.push(act.startsWith('만나') ? josa(it.who, '을', '를') : josa(it.who, '과', '와'));
    parts.push(act);
    return parts.join(' ');
  }

  /* =========================================================
   * 5. 대화 읽기
   * ========================================================= */
  // 영어 대사 “...” 는 한국어 번역이 함께 있으면 빼고 읽는다
  function koreanOnly(s) {
    const out = s.replace(/[“"][^”"]*[”"]/g, (q) => (/[가-힣]/.test(q) ? q : ' '));
    return out.replace(/\s+/g, ' ').trim();
  }
  const SPEAKER_RE = /^\s*\**\s*([가-힣A-Za-z][가-힣A-Za-z0-9 ]{0,11}?)\s*\**\s*[ㅣ|│]\s*/;
  function speakerOf(text) { const m = text.match(SPEAKER_RE); return m ? m[1].trim() : ''; }
  const splitSentences = (ko) => ko.replace(/[()]/g, ' ').split(/(?<=[.!?…~])\s+/).map((s) => s.replace(/^[*“”"']+|[*“”"']+$/g, '').trim()).filter(Boolean);

  const SKIP = 'script,style,noscript,textarea,input,select,button,nav,header,footer,[contenteditable="true"],[aria-hidden="true"]';
  function readBlocks() {
    const blocks = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || (!n.nodeValue.trim() && !n.nodeValue.includes('\n'))) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || host.contains(p) || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = walker.nextNode())) {
      let b = n.parentElement;
      while (b && b !== document.body && getComputedStyle(b).display.startsWith('inline')) b = b.parentElement;
      // <br> 줄바꿈 살리기
      let sep = '', x = n;
      while (x && x !== b) { if (x.previousSibling) { if (x.previousSibling.nodeName === 'BR') sep = '\n'; break; } x = x.parentNode; }
      if (!n.nodeValue.trim()) { if (blocks.has(b)) blocks.set(b, blocks.get(b) + '\n'); continue; }
      blocks.set(b, (blocks.get(b) || '') + sep + n.nodeValue);
    }
    return [...blocks.entries()].map(([el, text]) => ({ el, text }));
  }

  function missionItem(sents, idxs, base, speaker, me) {
    const use = new Set();
    for (const i of idxs) use.add(RE_POINTER.test(sents[i]) && i > 0 ? i - 1 : i); // "이것이 너희의 임무다" → 앞 문장이 내용
    const parts = [...use].sort((a, b) => a - b).map((i) => sents[i]);
    const text = parts.join(' ');
    const when = parseWhen(text, base);
    const opm = sents.join(' ').match(/작전명\s?[:：]?\s?([^\s.,!?]+)/);
    const op = opm ? opm[1] : '';
    return {
      cat: 'mission', date: when.date || base.date, time: when.time, place: extractPlace(text, base.loc),
      who: speaker && !isMe(speaker, me) ? speaker : '', text, madeOn: base.date,
      summary: (op ? `[${op}] ` : '') + [...new Set(parts.filter((x) => !/^작전명/.test(x)).map(missionCore))].join(' / '),
      dowOff: base.off || 0,
    };
  }

  function scan() {
    const me = meNames();
    const fallback = { date: realToday(), time: '', loc: '' };
    let base = null;
    const out = [], seen = new Set();
    const push = (it) => {
      if (!it) return;
      const k = keyOf(it);
      if (seen.has(k)) return;
      seen.add(k); out.push(it);
    };
    const lines = [], rejected = [];
    for (const { text: raw } of readBlocks()) for (const l of raw.split(/\n+/)) if (l.trim()) lines.push(l);
    for (let li = 0; li < lines.length; li++) {
      {
        const rawLine = lines[li];
        const lineStory = storyIn(rawLine);
        if (lineStory) { base = lineStory; continue; } // 상태창 줄은 날짜·장소만 읽고 넘김
        const b = base || fallback;
        const trimmed = rawLine.trim();
        if (!trimmed) continue;
        if (/^🚩/u.test(trimmed)) continue; // 상태창 목표 줄은 안 씀
        if (/^[🏈💬\-–•]/u.test(trimmed) && !RE_MISSION_LABEL.test(trimmed)) continue;
        if (RE_CHOICE.test(trimmed.replace(/^\*+/, ''))) continue; // [선택지], [1. ...] 줄은 건너뜀
        const speaker = speakerOf(trimmed);
        const ko = koreanOnly(trimmed.replace(SPEAKER_RE, ''));
        if (ko.length < 4) continue;
        const sents = splitSentences(ko);

        // 🎯 미션: 브리핑·명령·의뢰 문장을 한 줄에서 모아 하나로
        let mIdx = sents.map((s, i) => (isMission(s) ? i : -1)).filter((i) => i >= 0);
        if (mIdx.length && /^\**\s*\[/.test(trimmed)) mIdx = sents.map((_, i) => i); // [시스템 창] 은 상자 하나 = 미션 하나
        if (mIdx.length) {
          const after = [];
          for (let k = li + 1; k < lines.length && after.length < 4; k++) { if (storyIn(lines[k])) break; if (lines[k].trim()) after.push(lines[k]); }
          if (missionOwner(ko, after, me) !== 'other') push(missionItem(sents, mIdx, b, speaker, me)); // 캐릭터한테 뜬 미션은 뺌
          else rejected.push(nk(ko));
        }

        // 🤝 유저↔캐릭터 약속
        sents.forEach((s, i) => {
          if (mIdx.includes(i) || s.length < 3 || s.length > 220) return;
          const chk = meetCheck(s, speaker, me);
          if (!chk) return;
          if (sents[i + 1] && RE_REFUSE.test(sents[i + 1])) return; // "내일 만나자고? 싫어."
          // "약속한거다" 처럼 내용이 없으면 같은 대사의 앞 문장(최대 2개)까지 붙여 읽기
          let ctx = s;
          for (let k = 1; k <= 2 && i - k >= 0; k++) {
            if (RE_WHEN_ANY.test(ctx) && ctx.length >= 12) break;
            const prev = sents[i - k];
            if (mIdx.includes(i - k) || RE_NEG.test(prev) || RE_REFUSE.test(prev)) break;
            ctx = `${prev} ${ctx}`;
          }
          if (!RE_WHEN_ANY.test(ctx) && meetAction(ctx) === '약속함' && sents[i + 1] && !RE_NEG.test(sents[i + 1])) ctx = `${ctx} ${sents[i + 1]}`;
          const when = parseWhen(ctx, b);
          const it = { cat: 'meet', ...when, place: extractPlace(ctx, b.loc), who: chk.who, text: ctx, madeOn: b.date, dowOff: b.off || 0 };
          it.summary = autoSummary(it);
          push(it);
        });
      }
    }
    if (base) lastScanStory = base;
    state.rejected = rejected;
    state.candidates = out.reverse().slice(0, 60);
    const s = liveStory();
    if (s) saveStory(s);
  }

  // 드래그로 고른 문장 분석
  function analyzeSelection(text, base, speaker) {
    const me = meNames();
    const sents = splitSentences(text);
    const mIdx = sents.map((s, i) => (isMission(s) ? i : -1)).filter((i) => i >= 0);
    if (mIdx.length) return missionItem(sents, mIdx, base, speaker, me);
    const when = parseWhen(text, base);
    const it = { cat: 'meet', ...when, place: extractPlace(text, base.loc), who: speaker && !isMe(speaker, me) ? speaker : '', text, madeOn: base.date, dowOff: base.off || 0 };
    it.summary = autoSummary(it);
    return it;
  }

  // 선택한 문장의 기준 날짜: 그 문장보다 위에 있는 마지막 상태창 날짜
  function storyBefore(node) {
    let found = null;
    for (const { el, text } of readBlocks()) {
      if (el === node || el.contains(node) || (el.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING)) {
        if (el.contains(node) || el === node) { const s = storyIn(text); if (s) found = s; }
        break;
      }
      const s = storyIn(text);
      if (s) found = s;
    }
    return found || liveStory() || { date: realToday(), time: '' };
  }

  /* =========================================================
   * 6. 상태
   * ========================================================= */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const roomKey = () => location.pathname.replace(/\/+$/, '') || '/';
  const roomTitle = () => (document.title || '').replace(/\s*[|\-–]\s*크랙.*$/i, '').trim() || roomKey();
  const isMobile = () => matchMedia('(max-width: 640px), (pointer: coarse)').matches;
  const norm = (x) => (x || '').replace(/\s+/g, '');
  const nk = (x) => (x || '').replace(/[\s\[\]*'"‘’“”.!?。~…,]/g, '');
  const keyOf = (it) => (it.cat === 'meet' ? `meet|${it.date}|${norm(it.summary)}` : `${it.cat}|${norm(it.summary)}`);

  const state = {
    items: [], storyByRoom: {}, meByRoom: {}, dismissed: {},
    open: false, scope: 'room', cat: 'all',
    expandedId: null, editingId: null, draft: null, showDone: false,
    candidates: [], rejected: [],
  };
  async function load() {
    state.items = (await sget(KEY_ITEMS, [])).map((i) => ({ cat: 'meet', who: '', summary: '', ...i }))
      .filter((i) => CATS[i.cat]); // 예전 버전의 수업/일정/목표 분류는 정리
    state.storyByRoom = await sget(KEY_STORY, {});
    state.meByRoom = await sget(KEY_ME, {});
    state.dismissed = await sget(KEY_DISMISS, {});
    fabPos = await sget(KEY_POS, null);
  }
  const persist = () => sset(KEY_ITEMS, state.items);
  function saveStory(s) {
    const k = roomKey(), cur = state.storyByRoom[k];
    if (cur && cur.date === s.date && cur.time === s.time) return;
    state.storyByRoom[k] = s; sset(KEY_STORY, state.storyByRoom);
  }
  // 내 캐릭터 이름: 직접 넣은 값, 없으면 "진냥철의 호감도" 같은 줄에서 추측
  function guessMe() {
    const m = (document.body ? document.body.innerText : '').match(/([가-힣]{2,5})의\s?호감도/);
    return m ? m[1] : '';
  }
  function meRaw() { return state.meByRoom[roomKey()] || guessMe(); }
  function meNames() {
    const names = meRaw().split(/[,，\s]+/).map((x) => x.trim()).filter((x) => x.length >= 2);
    for (const n of [...names]) if (n.length >= 3) names.push(n.slice(1)); // 진냥철 → 냥철
    return [...new Set(names)];
  }
  const todayOf = (room) => (state.storyByRoom[room] || {}).date || realToday();

  async function addItem(v) {
    const it = { id: uid(), cat: 'meet', date: '', time: '', place: '', who: '', summary: '', text: '', memo: '', done: false,
      room: roomKey(), roomTitle: roomTitle(), createdAt: Date.now(), ...v };
    if (!it.summary) it.summary = autoSummary(it);
    if (!it.srcKey) it.srcKey = keyOf(it);
    state.items.push(it);
    await persist();
    return it;
  }

  /* =========================================================
   * 7. UI
   * ========================================================= */
  function el(tag, attrs = {}, ...children) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k in n && typeof v !== 'string') n[k] = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c != null && c !== false && c !== '') n.append(c.nodeType ? c : String(c));
    return n;
  }

  const host = el('div', { id: 'promise-keeper-root' });
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646;';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.append(el('style', {}, `
    [hidden] { display: none !important; }
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif; }
    button { font: inherit; }
    .fab { position: fixed; pointer-events: auto; width: 40px; height: 40px; border-radius: 14px; border: none; color: #fff;
      background: linear-gradient(145deg, #ff8aa8 0%, #ff5c8a 45%, #b45cf0 100%);
      display: grid; place-items: center; box-shadow: 0 4px 14px rgba(214,51,100,.35), inset 0 1px 0 rgba(255,255,255,.35); cursor: pointer; padding: 0;
      transition: transform .12s, box-shadow .12s;
      -webkit-tap-highlight-color: transparent; touch-action: none; user-select: none; -webkit-user-select: none; }
    .fab svg { width: 22px; height: 22px; display: block; }
    @media (hover:hover) { .fab:hover { transform: translateY(-1px); box-shadow: 0 6px 18px rgba(214,51,100,.42), inset 0 1px 0 rgba(255,255,255,.35); } }
    .fab:active { transform: scale(.94); }
    .fab.drag { transform: scale(1.12); box-shadow: 0 8px 22px rgba(0,0,0,.35); cursor: grabbing; }
    .cnt { position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px;
      background: #fff; color: #d63364; font-size: 11px; line-height: 18px; font-weight: 800; box-shadow: 0 1px 4px rgba(0,0,0,.25); }
    .cnt::after { content: attr(data-n); }
    .panel { position: fixed; pointer-events: auto; width: 380px; max-height: 66vh; display: flex; flex-direction: column;
      background: #fff; color: #222; border-radius: 16px; box-shadow: 0 10px 34px rgba(0,0,0,.28); overflow: hidden; font-size: 14px; }
    .panel.sheet { left: 0 !important; right: 0 !important; top: auto !important; width: 100%; max-height: 78vh;
      border-radius: 18px 18px 0 0; padding-bottom: env(safe-area-inset-bottom); }
    .grip { display: none; width: 40px; height: 4px; border-radius: 2px; background: #ddd; margin: 8px auto 0; }
    .sheet .grip { display: block; }
    .head { display: flex; align-items: center; gap: 6px; padding: 12px 12px 6px 14px; }
    .title { font-weight: 800; font-size: 15px; flex: 1; }
    .pill { border: 1px solid #e3e3e3; background: #fafafa; border-radius: 999px; padding: 5px 10px; font-size: 12px; cursor: pointer; color: #444; white-space: nowrap; }
    .pill.on { background: #222; color: #fff; border-color: #222; }
    .x { border: none; background: none; font-size: 22px; line-height: 1; cursor: pointer; color: #888; padding: 4px 8px; }
    .story { font-size: 12px; color: #888; padding: 0 14px 6px; }
    .me { border: none; background: none; padding: 0; color: #888; font-size: 12px; cursor: pointer; text-decoration: underline dotted; }
    .tabs { display: flex; border-bottom: 1px solid #eee; padding: 0 10px; }
    .tab { flex: 1; border: none; background: none; padding: 10px 0; font-size: 13px; font-weight: 700; color: #999; cursor: pointer; border-bottom: 2px solid transparent; }
    .tab.on { color: #ff5c8a; border-bottom-color: #ff5c8a; }
    .head, .story, .tabs, .cats, .grip, .panel > .bar { flex: none; }
    .panel > .bar { padding: 2px 12px 0; margin: 4px 0 0; }
    .cats .pill { flex: none; }
    .cats { display: flex; gap: 5px; padding: 8px 12px 2px; overflow-x: auto; scrollbar-width: none; }
    .body { overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 6px 12px 14px; flex: 1; }
    .empty { color: #999; text-align: center; padding: 26px 10px; line-height: 1.7; font-size: 13px; }
    .day { font-size: 12px; font-weight: 800; color: #888; margin: 12px 2px 4px; display: flex; gap: 6px; align-items: center; }
    .day .tag { font-size: 11px; padding: 1px 6px; border-radius: 5px; background: #ffe3ec; color: #d63364; }
    .day .tag.past { background: #eee; color: #888; }
    .todo { display: flex; align-items: flex-start; gap: 9px; padding: 9px 4px; border-bottom: 1px solid #f2f2f2; }
    .chk { flex: none; width: 20px; height: 20px; margin-top: 1px; border-radius: 6px; border: 2px solid #ccc; background: #fff; cursor: pointer; padding: 0;
      display: flex; align-items: center; justify-content: center; color: #fff; font-size: 13px; line-height: 1; }
    .chk.on { background: #ff5c8a; border-color: #ff5c8a; }
    .main { flex: 1; min-width: 0; cursor: pointer; }
    .line { font-size: 14px; line-height: 1.45; word-break: keep-all; overflow-wrap: anywhere; }
    .tm { font-weight: 700; color: #ff5c8a; margin-right: 4px; font-size: 13px; }
    .done .line { text-decoration: line-through; color: #aaa; } .done .tm { color: #aaa; }
    .sub { font-size: 12px; color: #888; margin-top: 2px; }
    .detail { margin-top: 6px; font-size: 12px; color: #555; background: #f7f7f8; border-radius: 8px; padding: 8px 10px; line-height: 1.55; }
    .detail .acts { display: flex; gap: 6px; margin-top: 8px; }
    .detail .acts button { flex: 1; border: none; border-radius: 7px; padding: 7px; font-size: 12px; cursor: pointer; background: #eaeaee; color: #444; }
    .more { width: 100%; border: none; background: none; color: #999; font-size: 12px; padding: 10px; cursor: pointer; }
    .ghost { width: 100%; border: 1px dashed #ccc; background: transparent; color: #666; border-radius: 10px; padding: 9px; font-size: 13px; cursor: pointer; margin: 6px 0; }
    .bar { display: flex; gap: 6px; margin: 6px 0; }
    .bar button { flex: 1; }
    .primary { border: none; background: #ff5c8a; color: #fff; font-weight: 700; border-radius: 10px; padding: 10px; font-size: 13px; cursor: pointer; }
    .primary[disabled] { background: #ddd; color: #999; }
    .emo { margin-right: 5px; }
    .new { font-size: 10px; font-weight: 800; color: #fff; background: #ff5c8a; border-radius: 4px; padding: 1px 4px; margin-left: 6px; vertical-align: 1px; }
    .rowacts { flex: none; display: flex; gap: 0; margin-top: -2px; }
    .mini { border: none; background: none; cursor: pointer; font-size: 13px; padding: 3px 5px; color: #aaa; border-radius: 6px; }
    .mini:hover { background: rgba(0,0,0,.06); }
    .undo { margin-left: 12px; border: none; background: none; color: #ff8fb0; font-weight: 800; cursor: pointer; font-size: 13px; padding: 0; }
    .form label { display: block; font-size: 12px; color: #777; margin: 8px 0 3px; }
    .form input, .form textarea, .form select { width: 100%; border: 1px solid #ddd; border-radius: 8px; padding: 8px 10px; font-size: 16px; color: #222; background: #fff; }
    .form textarea { min-height: 54px; resize: vertical; }
    .form { border: 1px solid #eee; border-radius: 12px; padding: 4px 12px 12px; margin: 6px 0 10px; }
    .two { display: flex; gap: 6px; } .two > div { flex: 1; min-width: 0; }
    .btns { display: flex; gap: 6px; margin-top: 10px; }
    .btns button { flex: 1; padding: 9px; border-radius: 8px; border: none; font-weight: 700; cursor: pointer; font-size: 14px; }
    .ok { background: #ff5c8a; color: #fff; } .cancel { background: #eee; color: #555; }
    .hint { font-size: 12px; color: #999; margin: 4px 0 4px; line-height: 1.5; }
    .sel-pop { position: fixed; pointer-events: auto; background: #222; color: #fff; border: none; border-radius: 999px;
      padding: 8px 14px; font-size: 13px; font-weight: 700; box-shadow: 0 4px 14px rgba(0,0,0,.3); cursor: pointer; white-space: nowrap; }
    .toast { position: fixed; left: 50%; bottom: 90px; transform: translateX(-50%); background: rgba(30,30,30,.92); color: #fff;
      padding: 9px 16px; border-radius: 999px; font-size: 13px; pointer-events: none; transition: opacity .3s; }
    @media (prefers-color-scheme: dark) {
      .panel { background: #1f1f23; color: #eee; } .todo { border-color: #2c2c31; } .chk { background: transparent; border-color: #555; }
      .detail { background: #2a2a2f; color: #ccc; } .detail .acts button { background: #36363c; color: #ddd; }
      .tabs { border-color: #333; } .pill { background: #2b2b30; border-color: #3a3a40; color: #ccc; } .pill.on { background: #eee; color: #222; }
      .ghost { border-color: #444; color: #aaa; } .form { border-color: #333; }
      .form input, .form textarea, .form select { background: #2b2b30; border-color: #3a3a40; color: #eee; }
      .cancel { background: #333; color: #ccc; } .grip { background: #444; }
    }
  `));

  const fab = el('button', { class: 'fab', title: '약속 노트 (Alt+P)', 'aria-label': '약속 노트' });
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M3.8 7.4l6.3 4.9"/><path d="M20.2 7.4l-6.3 4.9"/><path d="M12 16.4c-.3-.2-3.1-1.9-3.1-3.8 0-1 .8-1.7 1.6-1.7.7 0 1.2.4 1.5.9.3-.5.8-.9 1.5-.9.9 0 1.6.7 1.6 1.7 0 1.9-2.8 3.6-3.1 3.8z" fill="currentColor" stroke="none"/></svg>';
  const badge = el('span', { class: 'cnt', hidden: true });
  fab.append(badge);
  const panel = el('div', { class: 'panel', hidden: true });
  const selPop = el('button', { class: 'sel-pop', hidden: true }, '📧 할 일로 저장');
  const toastEl = el('div', { class: 'toast', hidden: true, role: 'status' });
  shadow.append(fab, panel, el('div', { role: 'tooltip' }, selPop), toastEl);

  let toastTimer;
  function toast(msg, action) {
    toastEl.replaceChildren(msg, ...(action ? [el('button', { class: 'undo', onclick: async (e) => { e.stopPropagation(); toastEl.hidden = true; await action.fn(); } }, action.label)] : []));
    toastEl.style.pointerEvents = action ? 'auto' : 'none';
    toastEl.hidden = false; toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.opacity = '0'; setTimeout(() => (toastEl.hidden = true), 300); }, action ? 4000 : 1800);
  }

  /* ---------- 위치 ---------- */
  function findInput() {
    const c = [...document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter((n) => !host.contains(n))
      .map((n) => ({ n, r: n.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 120 && r.height > 16 && r.bottom > 0 && r.top < innerHeight);
    c.sort((a, b) => b.r.bottom - a.r.bottom);
    return c[0] || null;
  }
  let fabPos = null; // 사용자가 옮긴 위치 { x, y } (화면 비율)
  const clampFab = (x, y) => [Math.min(innerWidth - 46, Math.max(6, x)), Math.min(innerHeight - 46, Math.max(6, y))];
  function place() {
    const vv = window.visualViewport;
    const vh = vv ? vv.height + vv.offsetTop : innerHeight;
    if (dragging) return;
    if (fabPos) {
      const [x, y] = clampFab(fabPos.x * innerWidth, fabPos.y * innerHeight);
      fab.style.left = x + 'px'; fab.style.top = y + 'px';
      placePanel();
      return;
    }
    const f = findInput();
    if (f) {
      fab.style.left = Math.min(innerWidth - 46, f.r.right - 44) + 'px';
      fab.style.top = Math.max(8, f.r.top - 46) + 'px';
    } else {
      fab.style.left = innerWidth - 58 + 'px';
      fab.style.top = vh - 70 + 'px';
    }
    placePanel();
  }
  const inJoahbar = () => fab.hasAttribute('data-joahbar-in');
  function placePanel() {
    if (panel.hidden) return;
    const sheet = isMobile();
    panel.classList.toggle('sheet', sheet);
    if (sheet) {
      const vv = window.visualViewport;
      const kb = vv ? Math.max(0, innerHeight - (vv.height + vv.offsetTop)) : 0;
      panel.style.cssText = `bottom:${kb}px;`;
      return;
    }
    // 조아바 독에 들어가 있으면 조아바 손잡이 옆에 열기
    if (inJoahbar()) {
      const jh = document.getElementById('joahbar')?.shadowRoot?.querySelector('.handle')?.getBoundingClientRect();
      const W = Math.min(380, innerWidth - 16), H = Math.min(panel.offsetHeight || 480, innerHeight - 16);
      if (jh && jh.width) {
        const right = jh.left + jh.width / 2 > innerWidth / 2;
        const left = right ? Math.max(8, jh.left - W - 10) : Math.min(innerWidth - W - 8, jh.right + 10);
        const top = Math.max(8, Math.min(innerHeight - H - 8, jh.top + jh.height / 2 - H / 2));
        panel.style.cssText = `left:${left}px;top:${top}px;`;
      } else panel.style.cssText = `right:16px;bottom:90px;`;
      return;
    }
    // 버튼이 화면 어디에 있든 패널이 화면 안에 들어오게
    const fr = fab.getBoundingClientRect();
    const h = fr.top + fr.height / 2 < innerHeight / 2 ? `top:${fr.bottom + 8}px;` : `bottom:${Math.max(8, innerHeight - fr.top + 8)}px;`;
    const w = fr.left + fr.width / 2 < innerWidth / 2 ? `left:${Math.max(8, fr.left)}px;` : `right:${Math.max(8, innerWidth - fr.right)}px;`;
    panel.style.cssText = h + w;
  }

  /* ---------- 공통 ---------- */
  function scoped() {
    let list = state.scope === 'room' ? state.items.filter((i) => i.room === roomKey()) : state.items.slice();
    if (state.cat !== 'all') list = list.filter((i) => i.cat === state.cat);
    return list;
  }
  const byWhen = (a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '99').localeCompare(b.time || '99') || a.createdAt - b.createdAt;

  function dayTag(date, room) {
    if (!date) return null;
    const diff = Math.round((parseDate(date) - parseDate(todayOf(room))) / 86400000);
    if (diff === 0) return { t: '오늘' };
    if (diff === 1) return { t: '내일' };
    if (diff < 0) return { t: '지남', past: true };
    return { t: `D-${diff}` };
  }
  function updateBadge() {
    const t = todayOf(roomKey());
    const n = state.items.filter((i) => i.room === roomKey() && !i.done && (!i.date || i.date >= t)).length;
    badge.dataset.n = n; badge.hidden = n === 0;
  }

  /* ---------- 대화에서 찾아서 바로 할 일에 넣기 ---------- */
  async function collect(manual) {
    scan();
    const room = roomKey();
    const known = new Set([...state.items.filter((i) => i.room === room).map((i) => i.srcKey || keyOf(i)), ...(state.dismissed[room] || [])]);
    const before = state.items.length;
    state.items = state.items.filter((i) => {
      if (i.room !== room || i.cat !== 'mission' || !i.srcKey || i.edited) return true;
      const core = nk(missionCore(i.text || i.summary || ''));
      return !(core.length >= 6 && state.rejected.some((r) => r.includes(core)));
    });
    const cleaned = before - state.items.length;
    if (cleaned) { await persist(); toast(`캐릭터한테 뜬 미션 ${cleaned}개를 뺐어요`); }
    let n = 0;
    for (const c of state.candidates.slice().reverse()) { // 오래된 대화부터
      const k = keyOf(c);
      if (known.has(k)) continue; // 이미 있거나, 내가 뺀 것
      known.add(k);
      state.items.push({ id: uid(), memo: '', done: false, room, roomTitle: roomTitle(), createdAt: Date.now() + n, ...c, srcKey: k, isNew: true });
      n++;
    }
    if (n) await persist();
    if (n) toast(`대화에서 ${n}개 찾아서 넣었어요 📧`);
    else if (manual) toast('새로 찾은 건 없어요');
    return n;
  }

  async function removeItem(it) {
    const room = it.room, k = it.srcKey || keyOf(it);
    state.items = state.items.filter((x) => x.id !== it.id);
    (state.dismissed[room] = state.dismissed[room] || []).push(k); // 다시 찾아도 안 들어오게
    await persist(); await sset(KEY_DISMISS, state.dismissed);
    render();
    toast('뺐어요', { label: '되돌리기', fn: async () => {
      state.items.push(it);
      state.dismissed[room] = (state.dismissed[room] || []).filter((x) => x !== k);
      await persist(); await sset(KEY_DISMISS, state.dismissed);
      render();
    } });
  }

  /* ---------- 렌더 ---------- */
  function render() {
    updateBadge();
    if (panel.hidden) return;
    const st = state.storyByRoom[roomKey()];
    panel.replaceChildren(
      el('div', { class: 'grip' }),
      el('div', { class: 'head' },
        el('div', { class: 'title' }, '📧 약속 노트'),
        el('button', { class: 'pill' + (state.scope === 'room' ? ' on' : ''), onclick: () => { state.scope = 'room'; render(); } }, '이 대화'),
        el('button', { class: 'pill' + (state.scope === 'all' ? ' on' : ''), onclick: () => { state.scope = 'all'; render(); } }, '전체'),
        el('button', { class: 'x', 'aria-label': '닫기', onclick: (e) => { e.stopPropagation(); toggle(false); } }, '×'),
      ),
      el('div', { class: 'story' }, st ? `📖 이야기 속 오늘: ${fmtDateFull(st.date, st.off)}${st.time ? ' ' + st.time : ''}${st.loc ? ' · ' + st.loc : ''}` : '📖 이야기 날짜를 못 찾아서 실제 날짜 기준이에요', el('span', { style: 'float:right;opacity:.6' }, 'v' + VERSION)),
      el('div', { class: 'story' }, el('button', { class: 'me', onclick: async () => {
        const v = prompt('내 캐릭터 이름 (여러 개면 쉼표로)\n예) 진냥철, 냥철', meRaw());
        if (v == null) return;
        state.meByRoom[roomKey()] = v.trim(); await sset(KEY_ME, state.meByRoom);
        render();
      } }, `🙋 내 캐릭터: ${meRaw() || '(설정 안 됨)'}${state.meByRoom[roomKey()] ? '' : meRaw() ? ' (자동)' : ''} ✏️`),
        fabPos && el('button', { class: 'me', style: 'margin-left:10px', onclick: async () => { fabPos = null; await sset(KEY_POS, null); place(); render(); } }, '📧 버튼 원래 자리로')),
      el('div', { class: 'cats' },
        el('button', { class: 'pill' + (state.cat === 'all' ? ' on' : ''), onclick: () => { state.cat = 'all'; render(); } }, '전체'),
        ...Object.entries(CATS).map(([k, c]) => el('button', { class: 'pill' + (state.cat === k ? ' on' : ''), onclick: () => { state.cat = k; render(); } }, `${c.icon} ${c.name}`)),
      ),
      el('div', { class: 'bar' },
        el('button', { class: 'ghost', onclick: async () => { await collect(true); render(); } }, '🔄 대화에서 찾기'),
        el('button', { class: 'ghost', onclick: () => { state.editingId = 'new'; state.draft = null; render(); } }, '＋ 직접 추가'),
      ),
    );
    const body = el('div', { class: 'body' });
    panel.append(body);
    renderTodo(body);
    placePanel();
  }

  function renderTodo(body) {
    if (state.editingId === 'new') body.append(editForm(state.draft || { cat: state.cat === 'all' ? 'meet' : state.cat }, true));
    const list = scoped();
    const open = list.filter((i) => !i.done).sort(byWhen);
    const done = list.filter((i) => i.done).sort(byWhen).reverse();
    if (!list.length && state.editingId !== 'new') {
      body.append(el('div', { class: 'empty' }, '아직 할 일이 없어요.', el('br'), '대화에서 약속이나 미션을 찾으면 여기에 바로 들어와요.', el('br'), '놓친 건 채팅 문장을 드래그(길게 눌러 선택)해서 넣어주세요.'));
      return;
    }
    let lastDay = null;
    for (const it of open) {
      if (it.date !== lastDay) {
        lastDay = it.date;
        const tag = dayTag(it.date, it.room);
        body.append(el('div', { class: 'day' }, it.date ? fmtDateFull(it.date, it.dowOff) : '날짜 미정', tag && el('span', { class: 'tag' + (tag.past ? ' past' : '') }, tag.t)));
      }
      body.append(state.editingId === it.id ? editForm(it, false) : row(it));
    }
    if (done.length) {
      body.append(el('button', { class: 'more', onclick: () => { state.showDone = !state.showDone; render(); } }, `${state.showDone ? '▾' : '▸'} 완료됨 ${done.length}개`));
      if (state.showDone) for (const it of done) body.append(state.editingId === it.id ? editForm(it, false) : row(it));
    }
  }

  function row(it) {
    const c = CATS[it.cat] || CATS.meet;
    const expanded = state.expandedId === it.id;
    const subs = [it.done && it.date ? fmtDateShort(it.date, it.dowOff) : '', it.cat === 'mission' && it.who ? '👤 ' + it.who : '', it.cat === 'mission' && it.place ? '📍 ' + it.place : '', state.scope === 'all' ? '💬 ' + (it.roomTitle || it.room) : ''].filter(Boolean);
    return el('div', { class: 'todo' + (it.done ? ' done' : '') },
      el('button', { class: 'chk' + (it.done ? ' on' : ''), 'aria-label': '완료', onclick: async () => { it.done = !it.done; await persist(); render(); } }, it.done ? '✓' : ''),
      el('div', { class: 'main', onclick: () => { state.expandedId = expanded ? null : it.id; render(); } },
        el('div', { class: 'line' },
          el('span', { class: 'emo' }, c.icon),
          it.time && el('span', { class: 'tm' }, fmtTime(it.time)),
          it.summary || autoSummary(it),
          it.isNew && el('span', { class: 'new' }, 'NEW')),
        subs.length > 0 && el('div', { class: 'sub' }, subs.join(' · ')),
        expanded && el('div', { class: 'detail', onclick: (e) => e.stopPropagation() },
          it.text && el('div', {}, '“' + it.text + '”'),
          it.memo && el('div', {}, '📝 ' + it.memo),
          el('div', {}, `${c.name}${it.who ? ' · 👤 ' + it.who : ''}${it.place ? ' · 📍 ' + it.place : ''}`),
        ),
      ),
      el('div', { class: 'rowacts' },
        el('button', { class: 'mini', title: '수정', 'aria-label': '수정', onclick: () => { state.editingId = it.id; state.expandedId = null; render(); } }, '✏️'),
        el('button', { class: 'mini', title: '빼기', 'aria-label': '빼기', onclick: () => removeItem(it) }, '✕'),
      ),
    );
  }

  function editForm(it, isNew) {
    const f = {
      cat: el('select', {}, ...Object.entries(CATS).map(([k, c]) => el('option', { value: k }, `${c.icon} ${c.name}`))),
      summary: el('input', { type: 'text', placeholder: '비우면 자동으로 정리돼요' }),
      date: el('input', { type: 'date' }), time: el('input', { type: 'time' }),
      place: el('input', { type: 'text', placeholder: '예) 학교 정문 앞' }), who: el('input', { type: 'text', placeholder: '예) 네이선' }),
      text: el('textarea', { placeholder: '원문 (선택)' }), memo: el('input', { type: 'text', placeholder: '메모 (선택)' }),
    };
    for (const k of Object.keys(f)) f[k].value = it[k] || '';
    if (!CATS[it.cat]) f.cat.value = 'meet';
    const auto0 = it.summary && it.summary === autoSummary(it);
    const save = async () => {
      const v = Object.fromEntries(Object.entries(f).map(([k, n]) => [k, n.value.trim()]));
      // 자동 요약을 손대지 않았으면 바뀐 장소/사람으로 다시 만들기
      if (!v.summary || (auto0 && v.summary === it.summary)) v.summary = autoSummary(v);
      if (!v.summary && !v.text) { toast('내용을 입력해 주세요'); return; }
      if (isNew) await addItem(v); else { Object.assign(it, v, { edited: true }); delete it.isNew; await persist(); }
      state.editingId = null; state.draft = null; render();
      toast(isNew ? '할 일에 넣었어요 📧' : '수정했어요');
    };
    return el('div', { class: 'form' },
      el('div', { class: 'two' }, el('div', {}, el('label', {}, '분류'), f.cat), el('div', {}, el('label', {}, '누구'), f.who)),
      el('label', {}, '할 일 (한 줄 정리)'), f.summary,
      el('div', { class: 'two' }, el('div', {}, el('label', {}, '날짜'), f.date), el('div', {}, el('label', {}, '시간'), f.time)),
      el('label', {}, '장소'), f.place,
      el('label', {}, '원문'), f.text,
      el('label', {}, '메모'), f.memo,
      el('div', { class: 'btns' },
        !isNew && el('button', { class: 'cancel', onclick: () => { state.editingId = null; removeItem(it); } }, '빼기'),
        el('button', { class: 'cancel', onclick: () => { state.editingId = null; state.draft = null; render(); } }, '취소'),
        el('button', { class: 'ok', onclick: save }, isNew ? '넣기' : '수정 완료')),
    );
  }

  /* ---------- 열기/닫기 ---------- */
  function toggle(force) {
    state.open = force ?? !state.open;
    panel.hidden = !state.open;
    if (state.open) {
      const s = liveStory(); if (s) saveStory(s);
      render();
      // 열 때마다 대화를 훑어서 새 약속·미션은 바로 할 일에
      collect(false).then((n) => { if (n && !state.editingId) render(); });
    } else {
      state.editingId = null; state.expandedId = null;
      if (state.items.some((i) => i.isNew)) { state.items.forEach((i) => delete i.isNew); persist(); }
    }
  }
  /* ---------- 📧 버튼 드래그로 옮기기 (마우스·터치) ---------- */
  let dragging = false, dragStart = null, justDragged = false;
  fab.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    const r = fab.getBoundingClientRect();
    dragStart = { px: e.clientX, py: e.clientY, x: r.left, y: r.top, id: e.pointerId };
  });
  addEventListener('pointermove', (e) => {
    if (!dragStart || e.pointerId !== dragStart.id) return;
    const dx = e.clientX - dragStart.px, dy = e.clientY - dragStart.py;
    if (!dragging && Math.hypot(dx, dy) < 6) return; // 살짝 떨린 건 클릭으로
    if (!dragging) { dragging = true; fab.classList.add('drag'); try { fab.setPointerCapture(e.pointerId); } catch {} }
    e.preventDefault();
    const [x, y] = clampFab(dragStart.x + dx, dragStart.y + dy);
    fab.style.left = x + 'px'; fab.style.top = y + 'px';
    placePanel();
  }, { passive: false });
  const endDrag = async () => {
    if (!dragStart) return;
    dragStart = null;
    if (!dragging) return;
    dragging = false; fab.classList.remove('drag'); justDragged = true;
    setTimeout(() => (justDragged = false), 50);
    const r = fab.getBoundingClientRect();
    fabPos = { x: r.left / innerWidth, y: r.top / innerHeight };
    await sset(KEY_POS, fabPos);
    render();
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);
  fab.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (justDragged) return; toggle(); });
  document.addEventListener('keydown', (e) => {
    if (e.altKey && (e.code === 'KeyP' || e.key === 'p' || e.key === 'P')) { e.preventDefault(); toggle(); }
    if (e.key === 'Escape' && state.open) toggle(false);
  });
  document.addEventListener('pointerdown', (e) => {
    const path = e.composedPath(); if (state.open && isMobile() && !path.includes(host) && !path.includes(document.getElementById('joahbar'))) toggle(false);
  }, true);

  /* ---------- 드래그/길게 눌러 선택 → 저장 ---------- */
  let selText = '', selNode = null, selTimer;
  document.addEventListener('selectionchange', () => {
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      const sel = document.getSelection();
      const t = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';
      if (!t || t.length < 2 || t.length > 600 || !sel.rangeCount) { selPop.hidden = true; return; }
      const node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
      if (!node || node.closest('textarea,input,[contenteditable="true"]')) { selPop.hidden = true; return; }
      selText = t; selNode = node;
      const r = sel.getRangeAt(0).getBoundingClientRect();
      selPop.hidden = false;
      const w = selPop.offsetWidth || 130;
      selPop.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + 'px';
      selPop.style.top = (isMobile() ? Math.min(innerHeight - 60, r.bottom + 14) : Math.max(8, r.top - 44)) + 'px';
    }, isMobile() ? 350 : 120);
  });
  selPop.addEventListener('pointerdown', (e) => e.preventDefault());
  selPop.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!selText) return;
    const base = storyBefore(selNode);
    const blockText = selNode.closest('p,div,li')?.textContent || '';
    const speaker = speakerOf(selText) || speakerOf(blockText);
    const ko = koreanOnly(selText.replace(SPEAKER_RE, '')) || selText;
    const draft = analyzeSelection(ko, base, speaker);
    selPop.hidden = true;
    document.getSelection()?.removeAllRanges();
    state.editingId = 'new'; state.draft = draft;
    toggle(true);
  });

  /* ---------- 시작 ---------- */
  async function init() {
    await load();
    document.documentElement.append(host);
    const s = liveStory(); if (s) saveStory(s);
    place(); render();
    setInterval(() => { if (!document.documentElement.contains(host)) document.documentElement.append(host); place(); }, 600);
    addEventListener('resize', place);
    window.visualViewport?.addEventListener('resize', place);
    window.visualViewport?.addEventListener('scroll', place);
    let lastPath = location.pathname;
    setInterval(() => {
      if (location.pathname !== lastPath) { lastPath = location.pathname; state.editingId = null; state.candidates = []; render(); }
    }, 800);
    addEventListener('storage', async (e) => { if ((e.key === KEY_ITEMS || e.key === KEY_STORY) && !state.editingId) { await load(); render(); } });
    addEventListener('focus', async () => { if (!state.editingId) { await load(); render(); } });
  }
  init();
})();
