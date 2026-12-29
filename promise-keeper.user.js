// ==UserScript==
// @name         치매 노트 for 랙시들
// @namespace    promise-keeper.crack
// @version      1.1.41
// @description  캐릭터 채팅에서 유저와 캐릭터의 약속, 미션을 찾아 투두리스트로 정리해요. 이야기 속 날짜 기준. PC·아이폰·갤럭시 지원.
// @updateURL    https://raw.githubusercontent.com/makerrrr2123/promise-keeper/main/promise-keeper.user.js
// @downloadURL  https://raw.githubusercontent.com/makerrrr2123/promise-keeper/main/promise-keeper.user.js
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmY1YzhhIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZmY4YTVjIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMjIiIGZpbGw9InVybCgjZykiLz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMiAxMikgc2NhbGUoMS42NjY3KSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjEuOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cmVjdCB4PSIzIiB5PSI1LjUiIHdpZHRoPSIxOCIgaGVpZ2h0PSIxMyIgcng9IjMiLz48cGF0aCBkPSJNMy44IDcuNGw2LjMgNC45Ii8+PHBhdGggZD0iTTIwLjIgNy40bC02LjMgNC45Ii8+PHBhdGggZD0iTTEyIDE2LjRjLS4zLS4yLTMuMS0xLjktMy4xLTMuOCAwLTEgLjgtMS43IDEuNi0xLjcuNyAwIDEuMi40IDEuNS45LjMtLjUuOC0uOSAxLjUtLjkuOSAwIDEuNi43IDEuNiAxLjcgMCAxLjktMi44IDMuNi0zLjEgMy44eiIgZmlsbD0iI2ZmZiIgc3Ryb2tlPSJub25lIi8+PC9nPjwvc3ZnPg==
// @match        https://crack.wrtn.ai/*
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @connect      raw.githubusercontent.com
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @noframes
// ==/UserScript==

(() => {
  'use strict';
  const VERSION = '1.1.41';
  const WHATS_NEW = '혼자 하는 다짐·속마음 문장은 약속에서 빼요 · 원문 위에 그 턴의 날짜가 붙어요 · 맨 위 날짜 줄이 옛 상태창에 멈추던 문제는 턴 번호로 최신 턴을 찾게 고쳤어요 · 그 줄 대신 약속 날·1시간 전·지나간 약속을 📧 버튼 옆 말풍선으로 알려줘요';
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
  const KEY_THEME = 'pk_theme_v1';
  const KEY_SEENVER = 'pk_seen_version_v1';
  const KEY_REMOTE = 'pk_remote_v1';
  const UPDATE_URL = 'https://raw.githubusercontent.com/makerrrr2123/promise-keeper/main/promise-keeper.user.js';
  const KEY_UNREAD = 'pk_unread_v1';
  const KEY_ALERT = 'pk_alerted_v1';
  const KEY_DEL = 'pk_deleted_v1';
  const KEY_TURN = 'pk_turn_v1';
  const KEY_SYSROOM = 'pk_sysroom_v1'; // 시스템 창이 캐릭터들한테 뜨는 방 (미연시 역하렘 등)
  const KEY_SENT = 'pk_sent_v1'; // 방마다 내가 보낸 최근 메시지 몇 개 (내 캐릭터 이름 찾기용, 이 기기에만 저장)
  const KEY_DRIVE = 'pk_drive_v1';
  const KEY_CHATROOMS = 'pk_chatrooms_v1'; // 채팅 입력칸을 본 적 있는 방 (이런 방은 잠깐 입력칸이 안 보여도 정리 안 함)
  // 한 곳이 지워져도(업데이트·재설치로 확장 저장소가 비거나, 사이트가 localStorage를 비워도) 남도록 IndexedDB에도 한 벌 더
  const idb = (() => {
    let p;
    const open = () => p || (p = new Promise((res, rej) => {
      try { const r = indexedDB.open('chimae-note', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); }
    }));
    const tx = (mode, fn) => Promise.race([
      open().then((db) => new Promise((res, rej) => { const t = db.transaction('kv', mode); const q = fn(t.objectStore('kv')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); })),
      new Promise((res) => setTimeout(() => res(null), 1500)), // 사파리에서 가끔 멈춰도 기다리지 않게
    ]).catch(() => null);
    return { get: (k) => tx('readonly', (st) => st.get(k)), set: (k, v) => tx('readwrite', (st) => st.put(v, k)) };
  })();
  async function sgetEvery(key) { // 저장소 세 곳에 있는 값 전부
    const out = [];
    const parse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch { return null; } };
    try {
      let v = null;
      if (typeof GM !== 'undefined' && GM.getValue) v = await GM.getValue(key, null);
      else if (typeof GM_getValue === 'function') v = GM_getValue(key, null);
      if (v != null) out.push(parse(v));
    } catch {}
    try { const v = localStorage.getItem(key); if (v) out.push(parse(v)); } catch {}
    const v = await idb.get(key); if (v) out.push(parse(v));
    return out.filter((x) => x != null);
  }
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
    idb.set(key, json);
  }

  // 드라이브 주소·비밀번호는 사이트(크랙)가 읽을 수 없는 확장 저장소에만
  async function sgetPriv(key, def) {
    try {
      let v = null;
      if (typeof GM !== 'undefined' && GM.getValue) v = await GM.getValue(key, null);
      else if (typeof GM_getValue === 'function') v = GM_getValue(key, null);
      if (v != null) return typeof v === 'string' ? JSON.parse(v) : v;
    } catch {}
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
  }
  async function ssetPriv(key, val) {
    const json = JSON.stringify(val);
    let ok = false;
    try {
      if (typeof GM !== 'undefined' && GM.setValue) { await GM.setValue(key, json); ok = true; }
      else if (typeof GM_setValue === 'function') { GM_setValue(key, json); ok = true; }
    } catch {}
    try { if (ok) localStorage.removeItem(key); else localStorage.setItem(key, json); } catch {}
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
  function fmtDateFull(s, off = 0) { // 2025.03.14.금요일
    const d = parseDate(s);
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}.${dow(d, off)}요일`;
  }
  function fmtDateYmd(s, off = 0) { // 2025.09.21(화)
    const d = parseDate(s);
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}(${dow(d, off)})`;
  }
  // 원문이 나온 턴의 이야기 날짜 (예전에 저장된 건 상태창 날짜만)
  const srcWhen = (it) => (it.src ? [fmtDateYmd(it.src.date, it.src.off) + (it.src.time ? ' ' + it.src.time : ''), it.src.loc].filter(Boolean).join(' · ')
    : it.madeOn && !it.noStory && !it.manual ? fmtDateYmd(it.madeOn, it.dowOff || 0) : '');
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

  /* ---------- 이야기 속 날짜·장소 (상태창의 │2025.03.14.금요일 08:30│기숙사 303호│) ---------- */
  const RE_STORY = /(?<!\d)(\d{3,4})\s?[.\/\-년]\s?(\d{1,2})\s?[.\/\-월]\s?(\d{1,2})\s?[.일]?\s?(?:\(?([월화수목금토일])(?:요일)?\)?)?\s*(?:(\d{1,2}):(\d{2}))?/g;
  // loose=false(기본): 상태창처럼 │ 옆에 붙은 날짜만. 메시지 시간 "2026.12.28 04:38" 같은 건 무시
  function storyIn(text, loose) {
    let last = null;
    for (const m of text.matchAll(RE_STORY)) {
      const mo = +m[2], da = +m[3];
      if (mo < 1 || mo > 12 || da < 1 || da > 31) continue;
      const rest = text.slice(m.index + m[0].length);
      if (!loose && !/[│|ㅣ｜┃]\s*$/.test(text.slice(Math.max(0, m.index - 4), m.index)) && !/^\s*[│|ㅣ｜┃]/.test(rest)) continue;
      const lm = rest.match(/^\s*[│|ㅣ｜┃]\s*([^│|ㅣ｜┃\]\n]{2,40}?)\s*(?=[│|ㅣ｜┃\]\n]|$)/);
      const date = `${m[1].padStart(4, '0')}-${pad(mo)}-${pad(da)}`;
      const off = m[4] ? (DAYS.indexOf(m[4]) - parseDate(date).getDay() + 7) % 7 : 0;
      last = { date, time: m[5] ? `${pad(+m[5])}:${m[6]}` : '', loc: lm ? lm[1].trim() : '', off };
    }
    return last;
  }
  let lastScanStory = null, lastLines = [];
  // 📜 옛 대화 안 읽기: 방에 들어와 처음 훑을 때만 보이는 대화를 다 읽고, 그 뒤엔 새 턴만.
  // 위로 스크롤해서 불러온 옛 대화의 약속은 안 넣음 (필요하면 드래그로 직접)
  let scanGuard = null; // { room, since: 처음 훑을 때 가장 늦은 상태창 시각, anchor: 지난번 마지막 줄 }
  // 대화 입력칸: 대화 글은 이 위에 있음. 그 뒤(페이지 맨 끝)에 붙는 다른 확장프로그램 창·저장해 둔 옛 상태창은 안 읽음
  function statusBlock(n) { // 그 글이 든 한 줄(블록) 전체
    let b = n.parentElement;
    while (b && b !== document.body && getComputedStyle(b).display.startsWith('inline')) b = b.parentElement;
    const t = b && b !== document.body ? b.textContent : '';
    return t.length < 400 ? t : '';
  }
  function chatBox() {
    const all = [...document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter((n) => !(typeof host !== 'undefined' && host.contains(n)) && n.getClientRects().length && !n.closest('[role="dialog"]'));
    return all.length ? all[all.length - 1] : null;
  }
  function lastBeforeChat(w) { // 입력칸 바로 앞 글부터 거꾸로 (입력칸이 없거나 앞에 글이 없으면 페이지 끝부터)
    const c = chatBox();
    if (c) { w.currentNode = c; const p = w.previousNode(); if (p) return p; w.currentNode = w.root; }
    return w.lastChild();
  }
  const afterChat = (c, n) => !!(c && (c.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) && !c.contains(n));
  // 화면에 있는 상태창들 중 "이야기 시각이 가장 늦은 것" = 지금 턴
  //  (크랙은 메시지를 페이지 안에 거꾸로 넣거나 일부만 그려둘 수 있어서, 페이지 맨 끝 = 최신이 아닐 수 있음)
  let chatReversed = false;
  // 지금 턴 고르기: 「175턴」 같은 턴 번호가 있으면 턴 번호가 큰 쪽 (날짜가 더 늦은 옛 상태창·플래시포워드에 안 끌려가게), 없으면 이야기 시각
  const storyKey = (st, text) => { const t = (text.match(/(\d{1,5})\s?턴/) || [])[1]; return `${t ? 'T' + t.padStart(5, '0') : 'D'} ${st.date} ${st.time || '00:00'}`; };
  function latestStatus() {
    if (!document.body) return null;
    const look = (w, n) => {
      let best = null, k = 0, lastKey = '', firstKey = '';
      const seen = new Set();
      while (n && k++ < 6000) {
        const v = n.nodeValue;
        if (/[│|ㅣ｜┃]|\d{3,4}\s?[.\/\-년]\s?\d{1,2}/.test(v) && !(typeof host !== 'undefined' && host.contains(n.parentElement)) && !n.parentElement?.closest('script,style,noscript,template,textarea')) {
          let text = v.length > 8 && storyIn(v) ? v : '';
          if (!text && /\d{3,4}\s?[.\/\-년]\s?\d{1,2}|[│|ㅣ｜┃]/.test(v)) { const bt = statusBlock(n); if (bt && !seen.has(bt) && storyIn(bt)) text = bt; } // 여러 조각으로 나뉜 상태창
          if (text) {
            seen.add(text);
            const st = storyIn(text), key = storyKey(st, text);
            if (!firstKey) firstKey = key; // 페이지에서 가장 뒤쪽 상태창
            lastKey = key; // 페이지에서 가장 앞쪽 상태창
            if (!best || key > best.key) best = { st, text: text.trim().slice(0, 200), key };
          }
        }
        n = w.previousNode();
      }
      if (best && firstKey && lastKey && firstKey !== lastKey) chatReversed = lastKey > firstKey; // 앞쪽이 더 최신이면 메시지가 거꾸로 들어 있는 페이지
      return best;
    };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const c = chatBox();
    let best = null;
    if (c) { w.currentNode = c; best = look(w, w.previousNode()); }
    if (!best) { w.currentNode = w.root; best = look(w, w.lastChild()); } // 입력칸 위에 없으면 페이지 전체
    return best;
  }
  function liveStory() {
    const b = latestStatus();
    return b ? b.st : lastScanStory;
  }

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
    if ((m = text.match(new RegExp(`${NUM}\\s?주\\s?(?:뒤|후|만에|안에|이내)`)))) date = addDays(today, 7 * numOf(m[1]));
    if ((m = text.match(/(?<![가-힣])(일|이|삼)주일\s?(?:뒤|후|만에|안에|이내)/))) date = addDays(today, 7 * { 일: 1, 이: 2, 삼: 3 }[m[1]]); // 일주일 안에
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

    let time = '', midnight = false;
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
      else if (/밤/.test(ap) && h === 12) { h = 0; midnight = true; } // 밤 12시 = 다음날 0시
      if (h <= 23 && min < 60) time = `${pad(h)}:${pad(min)}`;
    } else if ((m = text.match(/(\d{1,2}):(\d{2})/))) {
      time = `${pad(+m[1])}:${m[2]}`;
    } else if (/(?<![가-힣])정오/.test(text)) {
      time = '12:00';
    } else if (/(?<![가-힣])자정/.test(text)) {
      time = '00:00'; midnight = true; // 자정 = 그날 밤 12시 = 다음날 0시
    }
    let autoNext = false;
    if (!date && time) { if (base.time && time < base.time && !/오늘/.test(text)) { date = addDays(today, 1); autoNext = true; } else date = today; } // 23:40에 "0400시" → 다음날
    if (midnight && date && !autoNext) date = addDays(date, 1);
    return { date: date ? toDateStr(date) : '', time };
  }

  const PLACE_PATTERNS = [
    /에서\s?(?:다시\s|같이\s|함께\s|또\s)?(?:[가-힣]+\s)?(?:만나|보|봐|기다|봬|뵙|볼|만날|놀|먹|대기|합류|집결)/,
    /(?:으로|로)\s?(?:와|나와|올래|갈게|갈께|데리러|가자|이동|집결|침투|잠입)/,
    /에\s?(?:가자|갈래|가기로|놀러|잠입|침투|도착)/,
    /에\s?(?:꼭\s|제때\s|늦지\s?말고\s|빨리\s|일찍\s)?(?:와|와라|와요|와야|나와|오세요|오는|나오는|코빼기|얼굴|낯짝|모습)/,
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
   * 4. 분류: 💌 약속(유저↔캐릭터)  🎯 미션  🚩 목표(상태창)
   * ========================================================= */
  const CATS = {
    meet: { icon: '💌', name: '약속' },
    mission: { icon: '🎯', name: '미션' },
    event: { icon: '📌', name: '일정' },
  };
  const W = RE_WHEN_ANY.source;
  const RE_COME = /(?:(?:코빼기|얼굴|낯짝|모습|꼴)(?:을|를|은|이라도|라도|\s?좀)?\s?(?:비추(?:는\s?거|도록|기로|세요|라)|비춰(?:라|요|줘)?(?![가-힣])|보여(?:라|줘|요)?(?![가-힣])|내밀(?:어라|어|도록|기로|는\s?거))|나타나(?:라|야|줘|요|기로)|(?:에|로|으로|까지)\s?(?:꼭\s|제때\s|늦지\s?말고\s|빨리\s|일찍\s)?(?:와(?:라|요|야|\s?줘|줘)?|오세요|오도록|올\s?거지|올래|나와(?:라|요|야|\s?줘|줘)?|나오세요)(?![가-힣])|(?:오는|나오는)\s?거\s?(?:잊지|까먹지|알지|맞지)|꼭\s?(?:와|와라|와요|와야|와줘|오세요|나와|나와라)(?![가-힣]))/;
  // 그 자체로 "만나는" 약속인 표현
  const RE_MEET_DIRECT = [
    /만나(?:자|요|기로|러\s?갈|러\s?와|줄래|줄게|볼래|볼까|는\s?거[다야])/,
    /만날\s?(?:래|까|거야|거다|게)/,
    /(?:데리러|마중)\s?(?:갈게|갈께|올게|나갈게|나올래|와)/,
    /(?<!업)데이트\s?(?:하자|할래|신청|가자|약속|하기로)/,
    new RegExp(`${W}[^.!?]{0,25}?(?:보자|봐요|봐|봬요|뵐게요|봅시다)(?![가-힣])`),
    new RegExp(`${W}[^.!?]{0,25}?만나(?![가-힣?])`), // "내일 오전 10시에 강당에서 만나." (반말로 끝)
    /에서\s?기다릴(?:게|께|테니)/,
    new RegExp(`${W}[^.!?]{0,30}?${RE_COME.source}`), // "내일 운동장에 얼굴 비추는 거 잊지 마"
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
  const RE_ORDER_STRONG = /(아라|어라|해라|하라|여라|거라|십시오|하도록|할\s?것|명령|목표는|임무는)/;
  // "…였다 / …했다" 처럼 지나간 일을 서술한 문장 (마지막 '다' 앞 글자 받침이 ㅆ)
  const toldPast = (s) => {
    const t = s.replace(/[\s"'”’)\]*.!?…~]+$/u, '');
    if (t.length < 2 || !t.endsWith('다')) return false;
    const c = t.charCodeAt(t.length - 2) - 0xac00;
    return c >= 0 && c < 11172 && c % 28 === 20;
  };
  // 미션 '제목·안내'일 뿐 할 일이 없는 줄 ("미션: 현재 상황에 대한 발칙한 미션 안내문 ♡", "돌발 미션 발동!")
  const RE_HEADING = /(안내문|안내|공지|알림|소개|설명|요약|목록|발동|도착|등장|예고|생성|업데이트|창)\s*(?:입니다|이에요|예요)?[\s♡♥❤️💕💖✨!~.…)\]]*$/u;
  const isHeading = (s) => { const m = s.match(RE_MISSION_LABEL); const core = (m ? m[2] : s).replace(/[*\[\]]/g, '').trim(); return RE_HEADING.test(core) && !RE_ORDER.test(core); };
  const isMission = (s) => !isHeading(s) && (RE_MISSION_LABEL.test(s) || (RE_MISSION_WORD.test(s) && RE_ORDER.test(s)
    && !/(실패했|성공했|끝났|완료했|했었|[답랍]시고)/.test(s) && !(toldPast(s) && !RE_ORDER_STRONG.test(s))));
  // 지나간 일 서술이어도 명령형이 들어 있으면 미션 ("'…토벌할 것'이라고 적혀 있었다", "…하라는 명령이 떨어졌다")

  // 이 미션이 누구 건지: 'me' | 'other' | ''(모름 → 내 걸로 봄)
  const RE_OWNER = /([가-힣A-Za-z]{1,10})\s?(?:의|에게|한테|에게만)\s?(?:돌발\s?|긴급\s?|히든\s?|서브\s?|메인\s?)?(?:미션|퀘스트|임무|의뢰|지령|선택지|목표)/;
  const RE_CHOICE_HEAD = /^\s*\**\s*\[?\s*([가-힣A-Za-z]{1,10})\s?의\s?(?:선택지|선택)/;
  function missionOwner(text, after, me, before = [], speaker = '', charSys = false) {
    const m = text.match(RE_OWNER);
    if (m && !/^(시스템|돌발|긴급|히든|서브|메인|오늘|이번|다음|너|당신|우리|너희|모두|전원)$/.test(m[1])) return isMe(m[1], me) ? 'me' : 'other';
    if (/공략\s?대상/.test(text)) return 'other'; // 공략 대상 = 유저 → 캐릭터가 받은 미션
    // 내 캐릭터가 '대상'으로 나오면 캐릭터들한테 뜬 퀘스트: "(내 이름)을 ~로 만들어라", "(내 이름)은 사실 ~", "(내 이름)의 비밀"
    for (const m of text.matchAll(/([가-힣]{2,6}?)(을|를|은|는|의)\s?([가-힣]*)/g)) {
      if (!isMe(m[1], me)) continue;
      if (/[을를]/.test(m[2]) || (/[은는]/.test(m[2]) && /^(사실|원래|알고|진짜)/.test(m[3])) || (m[2] === '의' && /^(비밀|정체|성별|진실|약점|과거|진짜)/.test(m[3]))) return 'other';
    }
    if (before.some((l) => /공략\s?대상/.test(l))) return 'other'; // 같은 시스템 창 바로 위 줄에 "공략 대상" → 이 창은 캐릭터들 것
    // 나를 "그녀/그"라고 3인칭으로 부르는 미션 ("그녀의 기분을 풀어주세요") → 캐릭터들 것
    const you = /(?<![가-힣])(너|너희|당신|귀하|귀관|자네|플레이어|유저)(?:들|가|는|도|를|의|에게|한테)?(?![가-힣])/.test(text);
    if (!you && /(?<![가-힣])(그녀|그)(?:의|를|가|는|에게|한테|와|랑)(?![가-힣])/.test(text)) return 'other';
    // 뒤따르는 선택지가 나를 대상으로 함 ("1. (내 이름)의 손을 잡는다") → 캐릭터들이 고르는 선택지
    for (const l of after) {
      if (!/^\s*\**\s*\[?\s*\d+\s*[.)]/.test(l)) continue;
      if (me.some((n) => n && new RegExp(`${n}(?:을|를|의|에게|한테|과|와|이랑|랑)(?![가-힣])`).test(l))) return 'other';
    }
    // 캐릭터가 대사로 한 반말 명령인데 나를 부르지 않음 → 캐릭터끼리 한 말 ("정문부터 막아라")
    if (speaker && !isMe(speaker, me) && !/^\s*\**\s*\[/.test(text) && !RE_MISSION_LABEL.test(text)
      && !/(하라|십시오|할\s?것|하도록|목표는|임무는|임무다|임무야|명령|작전명|브리핑|의뢰)/.test(text)
      && !/(?<![가-힣])(너|너희|당신|귀관|자네|여러분|용사|모험가)(?:들|가|는|도|를|의|에게|한테)?(?![가-힣])/.test(text)
      && !me.some((n) => n && (text.includes(n) || (n.length >= 3 && text.includes(n.slice(-2)))))) return 'other';
    for (const l of after) { // 바로 뒤에 붙은 [OO의 선택지] 를 봄
      const c = l.match(RE_CHOICE_HEAD);
      if (c) return isMe(c[1], me) ? 'me' : 'other';
    }
    // 시스템 창이 캐릭터들한테 뜨는 방: 나를 콕 집어 준 것만 내 미션 ("너/당신"은 캐릭터를 부르는 말일 수 있어서 안 셈)
    if (charSys) {
      // 나를 대상으로 하거나(대상·그녀·내 이름을/에게) 점수·호감도 따기면 캐릭터들 것
      const aimsMe = /(?<![가-힣])(대상|그녀|그)(?:의|을|를|에게|한테|과|와)(?![가-힣])/.test(text)
        || me.some((n) => n && new RegExp(`${n}(?:을|를|의|에게|한테|과|와)(?![가-힣])`).test(text));
      const scoring = /(호감도|점수|만회|공략|어필|환심|마음을\s?얻)/.test(text);
      // 바로 위 한 줄이 내 것 ("[시스템: (내 이름)에게 퀘스트가 주어졌습니다]", "[(내 이름)의 퀘스트: …]" 다음 줄)
      const b0 = before[0] || '';
      const o0 = b0.match(RE_OWNER);
      if (o0 && isMe(o0[1], me) && !aimsMe && !scoring) return 'me';
      if (me.some((n) => n && new RegExp(`${n}(?:은|는|이|가|께서|님)(?![가-힣])`).test(text))) return 'me'; // "(내 이름)은 ~하세요"
      if (/(?<![가-힣])(유저|플레이어)(?:님)?(?:의|에게|는|가)?(?![가-힣])/.test(text)) return 'me';
      // 시스템이 나한테 "[(캐릭터)에게 ~해라!]" → 내 할 일
      const toChar = [...roomChars].some((c) => c.length >= 2 && new RegExp(`${c}(?:에게|한테|께)(?![가-힣])`).test(text));
      if (toChar && !aimsMe && !scoring) return 'me';
      return 'other';
    }
    return '';
  }
  // 이 방은 시스템 창이 캐릭터들한테 뜨는 방인지 (한 번 알아내면 방마다 기억)
  let roomChars = new Set(); // 이 방 캐릭터 이름들 (대사하는 사람 + 호감도 표 상대)
  function charSysRoom(lines, me) {
    const room = roomKey();
    const chars = new Set();
    for (const l of lines) {
      const sp = speakerOf(l); if (sp && !isMe(sp, me)) chars.add(sp);
      for (const m of l.matchAll(/(?:→|->|➔|⇒|▶)\s*([가-힣]{2,6})\s*[:：]/gu)) chars.add(m[1]);
    }
    roomChars = chars;
    if (state.sysRoom[room] === me[0]) return true;
    const isChar = (w) => !isMe(w, me) && [...chars].some((c) => c === w || c.startsWith(w) || c.endsWith(w) || w.endsWith(c));
    let sc = 0;
    for (const l0 of lines) {
      const l = l0.replace(/^[\s*]+/, '');
      if (/공략\s?대상/.test(l)) sc += 2; // 유저가 '공략 대상' = 캐릭터들이 플레이어
      const o = l.match(RE_OWNER); if (o && /^\[/.test(l) && isChar(o[1])) sc += 1; // [캐릭터의 미션: …]
      const c = l.match(RE_CHOICE_HEAD); if (c && isChar(c[1])) sc += 1; // [캐릭터의 선택지]
      if (/^\[?\s*\d+\s*[.)]/.test(l) && me.some((n) => n && new RegExp(`${n}(?:을|를|의|에게|한테)(?![가-힣])`).test(l))) sc += 2; // 선택지가 나를 대상으로
      if (sc >= 2) break;
    }
    if (sc >= 2) { state.sysRoom[room] = me[0]; sset(KEY_SYSROOM, state.sysRoom); return true; }
    return false;
  }

  // "내일 보자, OO." 같은 헤어질 때 인사: 날짜말 + 보자/봐 뿐, 시각·장소·할 일이 없음
  const RE_SEE_W = RE_MEET_DIRECT[4];
  const RE_SEE = /(?:보자|봐요|봐|봬요|뵐게요|봅시다)(?![가-힣])/g;
  const RE_CLOCK = /(\d{1,2}\s?시|\d{1,2}:\d{2}|(?:열한|열두|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s?시(?![간작계장도키켜각선절즌])|오전|오후|새벽|아침|점심|저녁|밤|정오|자정|분\s?(?:뒤|후)|시간\s?(?:뒤|후))/;
  const BYE_WORD = /^(그럼|그래|자|응|어|좋아|알았어|알겠어|이만|또|다시|잘|가|가라|푹|쉬어|들어가|조심히|안녕|에|엔|에는|도|에도|은|는|진짜|네|예|그럼요|그때|다들|모두|얘들아|애들아|여러분|너희|너희들)$/;
  function isFarewell(s, me) {
    if (!RE_SEE_W.test(s) || RE_CLOCK.test(s) || /(만나|약속|데리러|마중|기다릴|데이트|같이|함께|꼭|에서|앞)/.test(s)) return false;
    const t = s.replace(/,\s*([가-힣A-Za-z]{1,6})\s*[.!?~…”"'’]*\s*$/, (m, n) => (/(에서|앞|으로|에|[가-힣]{2,}로)$/.test(n) ? m : ' ')) // 끝의 ", OO." 부르는 말
      .replace(/^\s*[가-힣A-Za-z]{1,6}(?:아|야|씨|님)\s*,/, ' ')
      .replace(new RegExp(W, 'g'), ' ').replace(RE_SEE, ' ')
      .replace(/[^가-힣A-Za-z0-9\s]/g, ' ');
    return t.split(/\s+/).every((w) => !w || BYE_WORD.test(w) || isMe(w, me));
  }
  // "다음엔 나 혼자 찾아갈 테니까", "언젠가 같이 밥이나 먹자" 처럼 날짜·시간·장소 없이 막연한 말
  const RE_VAGUE = /(다음엔|다음에|담엔|담에|나중에|언젠가|조만간|언제\s?한\s?번|언제\s?또|기회\s?되면|시간\s?되면|또\s?언제)/;
  const isVague = (s, prev) => RE_VAGUE.test(s) && !new RegExp(W).test(s) && !RE_CLOCK.test(s) && !/(에서|앞으로|앞에서)/.test(s) && !/(약속|꼭)/.test(`${prev || ''} ${s}`);

  // "아무도 안 따라갈 거라고 약속할게", "비밀 지킬게, 약속해" 처럼 '약속'이란 말만 있고 내용은 안심·다짐인 것
  const RE_ASSURE = /(?<![가-힣])(?:안|못)(?!에|으로|쪽|녕|부|심|전|정|경|주|색)\s?(?=[가-힣])|않|절대|아무도|아무한테|아무에게|비밀|입\s?(?:다물|닫|꾹)|지퍼|모른\s?척|말\s?안|다시는|두\s?번\s?다시/;
  // 약속 낱말 말고 "만나는 약속"이라고 볼 단서: 같이·우리·너도, 만나자류, 수업, 또렷한 시각
  const RE_EXACT_TIME = /(\d{1,2}\s?시|\d{1,2}:\d{2}|(?:열한|열두|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s?시(?![간작계장도키켜각선절즌]))/;
  const meetCue = (t) => RE_JOINT.test(t) || RE_MEET_DIRECT.some((r) => r.test(t)) || RE_MEET_SOFT.slice(1).some((r) => r.test(t)) || /(수업|강의|세미나|스터디|특강|데이트|보러|구경|경기|파티|축제)/.test(t);

  function isMe(p, me) { return !!p && me.some((n) => n && (p === n || (p.length >= 2 && n.endsWith(p)) || p.endsWith(n))); }

  // 캐릭터가 다른 캐릭터 이름을 부르며 한 말 ("도윤아, 내일 7시에 보자" / "…보자, 지호.") → 캐릭터끼리 약속
  const VOC_SUF = '(?:아|야|씨|님|선배님?|형|오빠|누나|언니|쌤)';
  const RE_VOC_HEAD = new RegExp(`^["“'‘\\s]*([가-힣]{1,6}?)${VOC_SUF}?\\s?[,，.!]|^["“'‘\\s]*([가-힣]{1,6}?)(?:아|야)\\s`);
  const RE_VOC_TAIL = new RegExp(`[,，]\\s?([가-힣]{1,6}?)${VOC_SUF}?\\s?[.!?~…]*$`);
  const isRoomChar = (w, me) => !!w && !isMe(w, me) && [...roomChars].some((c) => c === w || (w.length >= 2 && (c.startsWith(w) || c.endsWith(w))));
  const charName = (w) => [...roomChars].find((c) => c === w) || [...roomChars].find((c) => c.endsWith(w) || c.startsWith(w)) || w;
  function calledChar(s, line, me) { // 부른 캐릭터 이름 (없으면 '')
    for (const t of [s, line]) { if (!t) continue; const m = t.match(RE_VOC_HEAD); if (m && isRoomChar(m[1] || m[2], me)) return charName(m[1] || m[2]); }
    const m = s.match(RE_VOC_TAIL);
    return m && isRoomChar(m[1], me) ? charName(m[1]) : '';
  }

  // 유저와 캐릭터가 만나는 약속인지 판단 → { who } 또는 null
  function meetCheck(s, speaker, me, line = '') {
    const direct = RE_MEET_DIRECT.some((r) => r.test(s));
    const soft = !direct && RE_MEET_SOFT.some((r) => r.test(s));
    if (!direct && !soft) return null;
    if (RE_NEG.test(s) || RE_REPORTED.test(s) || RE_WISH.test(s) || RE_PAST.test(s)) return null;
    const mentionsMe = me.some((n) => n && s.includes(n));
    const speakerIsMe = isMe(speaker, me);
    if (speaker && !speakerIsMe && !mentionsMe && calledChar(s, line, me)) return null; // 캐릭터가 다른 캐릭터한테 한 약속
    // "알바하기로 했어" 같은 혼자 일정은 제외 (우리/같이/너 등이 있거나 '약속'이어야 함)
    const pledge = s.match(/([가-힣]+)기로\s?(?:약속|했|한\s?거|하자|된)/);
    // "생각하지 않기로 했다" / "다시는 안 가기로 했어" / "연락하지 말기로 했다" → 안 하겠다는 결심, 만남 아님
    if (soft && /(?:않|말)기로|(?<![가-힣])안\s?[가-힣]{1,4}기로/.test(s)) return null;
    // "믿어 보기로" / "해 보기로" 의 '보다'는 만나는 게 아니라 '시도해 보다'
    const meetVerb = !!pledge && /^(?:만나|보|가|오|놀|먹)$/.test(pledge[1]) && !/[가-힣](?:어|아|여|해)\s?보기로/.test(s);
    // "정문에서 보기로 했잖아" / "영화 보러 가기로 했지?" → 나랑 정해 둔 걸 다시 꺼내는 말
    const sharedPlan = meetVerb && /(잖아|잖니|잖아요|지\s?[?？]|죠|거\s?(?:잊지|기억))/.test(s);
    if (soft && !RE_JOINT.test(s) && !mentionsMe && !/약속/.test(s) && !sharedPlan) return null;
    // "내 입에 입마개 채우기로 약속했으니" / "술 끊기로 약속했어" 처럼 혼자 뭘 하겠다는 다짐 → 약속 아님
    const togetherCue = RE_MEET_DIRECT.some((r) => r.test(s)) || /(수업|강의|세미나|스터디|특강|데이트|보러|구경|경기|파티|축제)/.test(s);
    // 지문(말하는 사람 없음)에서 내 이름이 나와도 "그는 ~하기로 했다" 는 캐릭터 속마음 → 같이 하는 단서가 있어야
    if (soft && pledge && !meetVerb && !RE_JOINT.test(s) && (!mentionsMe || !speaker) && !togetherCue) return null;
    const wordOnly = soft && !RE_MEET_SOFT.slice(1).some((r) => r.test(s)); // '약속'이란 말 하나로만 걸림
    let who = speakerIsMe ? '' : speaker;
    const pm = s.match(RE_PARTNER) || s.match(RE_PARTNER_OBJ);
    if (pm && !NOT_PERSON.test(pm[1]) && !isMe(pm[1], me)) {
      if (!(speakerIsMe || mentionsMe)) return null; // 캐릭터가 다른 사람이랑 한 약속
      who = pm[1];
    }
    if (!who && (speakerIsMe || !speaker)) who = calledChar(s, line, me); // 내가 "도윤아, 내일 보자" → 도윤
    if (!who && !speaker && mentionsMe) { // 지문 "하린과 도윤은 토요일에 만나기로 했다" → 도윤
      const others = [...roomChars].filter((c) => c.length >= 2 && !isMe(c, me) && s.includes(c));
      if (others.length === 1) who = others[0];
    }
    return { who, wordOnly };
  }

  /* ---------- 💌 데이트·예약 계획 지문 ---------- */
  const RE_PLAN_CUE = /예약|데이트|초대|식사|디너|저녁\s?(?:먹|식사)|약속\s?(?:장소|시간)|날짜(?:와|·|,)?\s?시간|일정을\s?(?:보내|잡)|전송|메신저|문자를/;
  const RE_PLAN_DAY = /[월화수목금토일]요일|내일|모레|글피|주말|\d{1,2}\s?월\s?\d{1,2}\s?일|(?<!\d)\d{1,2}[./]\d{1,2}(?!\d)/;
  const RE_PLAN_WHEN = /(?:이번\s?주|다음\s?주|담주)?\s?[월화수목금토일]요일|내일|모레|글피|주말|\d{1,2}\s?월\s?\d{1,2}\s?일|오전|오후|아침|점심|저녁|밤|새벽|낮|(?:\d{1,2}|열한|열두|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s?시(?:\s?(?:\d{1,2}\s?분|반))?|\d{1,2}:\d{2}/g;
  const RE_PREDICATE = /(?:다|요|까|자|지|네|어|아|야|래|게|죠|라|냐|니|군|걸)[.!?…~]*$/;
  function datePlan(sents, para, lines, li, me, speaker, b) {
    if (!me.length) return null;
    const toMe = me.some((n) => para.includes(n)) || (speaker && !isMe(speaker, me) && /너|우리|당신/.test(para));
    if (!toMe) return null;
    const ctx = [para, ...lines.slice(Math.max(0, li - 3), li)].join(' ');
    if (!RE_PLAN_CUE.test(ctx)) return null; // 예약·데이트·일정 보내기 같은 단서가 있어야
    for (const x of sents) {
      if (x.length > 90 || !RE_PLAN_DAY.test(x) || !RE_EXACT_TIME.test(x)) continue; // 요일·날짜 + 또렷한 시각
      if (RE_PAST.test(x) || /지난|예전|그때|었던|았던/.test(x) || RE_NEG.test(x)) continue;
      const verb = RE_PREDICATE.test(x.trim());
      if (verb && !/예약|데이트/.test(x)) continue; // 문장이면 "예약했다·데이트" 일 때만, 아니면 "날짜, 장소." 같은 메모 조각
      const when = parseWhen(x, b);
      if (!when.date || !when.time) continue;
      const others = [...roomChars].filter((c) => c.length >= 2 && !isMe(c, me) && para.includes(c));
      const who = speaker && !isMe(speaker, me) ? speaker : others[0] || '';
      if (others.some((c) => c !== who && x.includes(c))) continue; // 다른 캐릭터끼리의 일정
      let place = verb ? extractPlace(x, '') : x.replace(RE_PLAN_WHEN, ' ').replace(/^[\s,，·]+|[\s.。!?…]+$/g, '').replace(/\s{2,}/g, ' ').replace(/(?:에서|으로|로|에)$/, '').trim();
      if (place && (place.length < 2 || place.length > 40 || RE_PREDICATE.test(place))) place = '';
      const it = { cat: 'meet', ...when, place, who, text: x, madeOn: b.date, dowOff: b.off || 0 };
      const act = /데이트/.test(ctx) ? '데이트하기로 함' : /식사|다이닝|레스토랑|디너|저녁\s?먹/.test(ctx) ? '저녁 먹기로 함' : '만나기로 함';
      it.summary = [place && `${place}에서`, who && josa(who, '과', '와'), act].filter(Boolean).join(' ');
      return it;
    }
    return null;
  }

  /* ---------- 한 줄 요약 ---------- */
  const hasBatchim = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; };
  const josa = (w, a, b) => w + (/[가-힣]$/.test(w) ? (hasBatchim(w) ? a : b) : `${a}(${b})`);
  const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const DATE_WORD = /^(오늘|이따|내일|모레|글피|주말|다음|담주|이번|우리|그럼|그리고|꼭|진짜|다시|[월화수목금토일]요일.*|.*\d.*|.*(?:뒤|후)에?|.*시에?)$/;

  function meetAction(t) {
    if (/만나|만날|보자|봐요|봬요|뵐게|봅시다|(?:^|[^가-힣])봐(?![가-힣])|(?:^|[^가-힣])보기로/.test(t)) return '만나기로 함';
    if (/데리러|마중/.test(t)) return '데리러 오기로 함';
    if (/기다릴/.test(t)) return '기다리기로 함';
    if (/(?<!업)데이트/.test(t)) return '데이트하기로 함';
    const cls = t.match(/(수업|강의|세미나|스터디|특강)/);
    if (cls) return `${cls[1]} 같이 듣기로 함`;
    if (RE_COME.test(t)) return '오라고 함';
    let m = t.match(/([가-힣]+)기로\s?(?:했|한|하자|약속|된)/);
    if (m && !/^(하|만나)$/.test(m[1])) {
      const toks = t.slice(0, m.index).split(/\s+/).filter(Boolean).slice(-2).filter((w) => !DATE_WORD.test(w) && (/^(같이|함께)$/.test(w) || !/[에는은이가,.!?]$/.test(w)));
      return `${toks.length ? toks.join(' ') + ' ' : ''}${m[1]}기로 함`;
    }
    m = t.match(/(?:같이|함께)\s?(?:([가-힣]+)\s)?(?:([가-힣]+)\s)?(가자|갈래|먹자|먹을래|보자|볼래|하자|가)/);
    if (m) {
      const obj = [m[1], m[2]].filter((w) => w && !DATE_WORD.test(w)).join(' ');
      const v = { 가자: '가기로', 갈래: '가기로', 먹자: '먹기로', 먹을래: '먹기로', 보자: '보기로', 볼래: '보기로', 하자: '하기로', 가: '가기로' }[m[3]];
      const pre = t.slice(0, m.index).trim().split(/\s+/).pop() || '';
      const meal = /^(아침|점심|저녁|밥|야식|브런치|커피|술)$/.test(pre) ? `${pre} ` : ''; // "내일 점심 같이 먹자" → 점심 같이 먹기로 함
      return `${meal}같이 ${obj ? obj + ' ' : ''}${v} 함`;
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
    if (it.cat === 'event') return it.summary || it.text || '';
    const act = meetAction(it.text || '');
    if (act.startsWith('데리러')) {
      const ro = (w) => w + (hasBatchim(w) && (w.charCodeAt(w.length - 1) - 0xac00) % 28 !== 8 ? '으로' : '로');
      return [it.who && josa(it.who, '이', '가'), it.place && ro(it.place), act].filter(Boolean).join(' ');
    }
    if (act === '기다리기로 함') return [it.who && josa(it.who, '이', '가'), it.place && `${it.place}에서`, act].filter(Boolean).join(' '); // 지호가 영화관 앞에서 기다리기로 함
    if (act === '오라고 함') return [it.who && josa(it.who, '이', '가'), it.place && `${it.place}에`, act].filter(Boolean).join(' '); // 하린이 운동장에 오라고 함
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
  const splitSentences = (ko) => ko.replace(/[()]/g, ' ').split(/(?<=[.!?…~][*”"’']*)\s+/).map((s) => s.replace(/^[*“”"']+|[*“”"']+$/g, '').trim()).filter(Boolean);

  const RECENT = 60000; // 새 턴·열 때는 최근 대화 약 6만 자(20~30턴)만 읽음. 「다시 찾기」는 전체
  const recentLines = (limit) => { const out = []; for (const { text } of readBlocks(limit)) for (const l of text.split(/\n+/)) if (l.trim()) out.push(l); return out; };
  const SKIP = 'script,style,noscript,textarea,input,select,button,nav,header,footer,[contenteditable="true"],[aria-hidden="true"]';
  function readBlocks(limit) {
    const blocks = new Map(), inl = new Map();
    const inline = (b) => { let v = inl.get(b); if (v === undefined) { v = getComputedStyle(b).display.startsWith('inline'); inl.set(b, v); } return v; };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || (!n.nodeValue.trim() && !n.nodeValue.includes('\n'))) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || host.contains(p) || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    if (limit) latestStatus(); // 메시지가 거꾸로 들어 있는 페이지인지 먼저 확인
    if (limit) {
      if (chatReversed) { // 최신 메시지가 페이지 앞쪽: 앞에서부터 읽고, 입력칸에서 멈춤
        const c = chatBox(); let n, chars = 0;
        while ((n = walker.nextNode())) { if (afterChat(c, n)) break; nodes.push(n); chars += n.nodeValue.length; if (chars > limit * 1.6) break; }
      } else {
        let n = lastBeforeChat(walker), chars = 0;
        while (n) {
          nodes.push(n); chars += n.nodeValue.length;
          if (chars > limit && (chars > limit * 1.6 || storyIn(n.nodeValue))) break; // 상태창에서 끊어야 날짜가 맞음
          n = walker.previousNode();
        }
        nodes.reverse();
      }
    } else { const c = chatBox(); let n; while ((n = walker.nextNode())) { if (afterChat(c, n)) break; nodes.push(n); } }
    for (const n of nodes) {
      let b = n.parentElement;
      while (b && b !== document.body && inline(b)) b = b.parentElement;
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

  function scan(full) {
    const lines = recentLines(full ? 0 : RECENT);
    if (!state.meByRoom[roomKey()]) guessMe(lines);
    const me = meNames();
    const charSys = me.length ? charSysRoom(lines, me) : false;
    const fallback = { date: realToday(), time: '', loc: '' };
    let base = null;
    const out = [], seen = new Set();
    let curAt = '', curLi = 0; // 이 줄이 나온 턴의 상태창 시각 · 몇 번째 줄인지 (옛 대화 거르기용)
    const push = (it) => {
      if (!it) return;
      const k = keyOf(it);
      if (seen.has(k)) return;
      seen.add(k); it._at = curAt; it._li = curLi;
      if (base && !it.src) it.src = { date: base.date, time: base.time || '', off: base.off || 0, loc: base.loc || '' }; // 원문이 나온 턴의 상태창 날짜
      out.push(it);
    };
    const rejected = [], byes = [];
    // 📌 상태창 🚩 목표의 행사 이름 (예: "봄 축제 준비" → 축제). 대사에 날짜와 같이 나오면 일정으로 한 번만
    const goals = [];
    for (const l of lines) {
      const t = l.replace(/[*`]/g, '').trim();
      if (!/^🚩/u.test(t)) continue;
      for (const ph0 of t.replace(/^🚩\s*/u, '').split(/\s*[/|]\s*/)) {
        const ph = ph0.trim();
        if (!ph || RE_WHEN_ANY.test(ph)) continue; // "화요일 오전 강의" 같은 그날 일과는 안 씀
        const name = ph.replace(/\s*(?:준비|대비|연습|훈련|앞두고|임박|D-?\d+)\s*$/u, '').trim();
        const core = (name.split(/\s+/).pop() || '').replace(/[^가-힣A-Za-z0-9]/g, '');
        const eventy = name !== ph || /(?:전|대회|축제|파티|시험|경기|시합|식|회|공연|면접|발표|생일|기념일|토너먼트|선거|재판|연회|데뷔)$/.test(core);
        if (!eventy || core.length < 2 || goals.some((g) => g.core === core)) continue;
        goals.push({ name, core, near: new RegExp(`(?:${W})[^.!?]{0,10}?${core}|${core}[^.!?]{0,12}?(?:${W})`) });
      }
    }
    // 최근 부분만 읽을 땐 첫 상태창 앞 몇 줄은 날짜를 모르니 건너뜀 (전에 이미 읽었음)
    const headless = !full && lines.some((l) => storyIn(l));
    for (let li = 0; li < lines.length; li++) {
      {
        const rawLine = lines[li];
        const lineStory = storyIn(rawLine);
        if (lineStory) { base = lineStory; continue; } // 상태창 줄은 날짜·장소만 읽고 넘김
        curLi = li; curAt = base ? `${base.date} ${base.time || ''}`.trim() : '';
        if (headless && !base) continue;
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
        for (const x of sents) if (!isMission(x) && RE_MISSION_WORD.test(x) && RE_ORDER.test(x)) rejected.push(nk(x)); // 예전에 잘못 저장된 건 치우기

        // 📌 행사 일정: "금요일 축제 전에" + 🚩 봄 축제 준비 → 금요일 봄 축제
        for (const g of goals) {
          if (!ko.includes(g.core)) continue;
          for (const x of sents) {
            const nm = x.match(g.near);
            if (!nm) continue;
            const when = parseWhen(nm[0], b);
            if (!when.date) continue;
            if (!out.some((o) => o.cat === 'mission' && (o.summary || '').startsWith(`[${g.core}]`))) // 작전명 미션이 이미 있으면 안 겹치게
              push({ cat: 'event', date: when.date, time: when.time, place: '', who: '', text: x, summary: g.name, madeOn: b.date, dowOff: b.off || 0, noStory: !base });
            break;
          }
        }

        // 🎯 미션: 브리핑·명령·의뢰 문장을 한 줄에서 모아 하나로
        let mIdx = sents.map((s, i) => (isMission(s) ? i : -1)).filter((i) => i >= 0);
        if (mIdx.length && /^\**\s*\[/.test(trimmed)) mIdx = sents.map((_, i) => i); // [시스템 창] 은 상자 하나 = 미션 하나
        if (mIdx.length) {
          const after = [];
          for (let k = li + 1; k < lines.length && after.length < 6; k++) { if (storyIn(lines[k])) break; if (lines[k].trim()) after.push(lines[k]); }
          const before = []; // 같은 시스템 창의 바로 위 [ ] 줄들
          for (let k = li - 1; k >= 0 && before.length < 4; k--) { const t = lines[k].trim(); if (!t) continue; if (storyIn(lines[k]) || !/^\**\s*\[/.test(t)) break; before.push(t); }
          if (missionOwner(ko, after, me, before, speaker, charSys) !== 'other') push(missionItem(sents, mIdx, b, speaker, me)); // 캐릭터한테 뜬 미션은 뺌
          else rejected.push(nk(ko));
        }

        // 💌 유저↔캐릭터 약속
        sents.forEach((s, i) => {
          if (mIdx.includes(i) || s.length < 3 || s.length > 220) return;
          if (isFarewell(s, me) || isVague(s, sents[i - 1])) { byes.push(nk(s)); return; } // 인사·막연한 말 → 약속 아님 (예전에 잘못 저장된 건 치우기)
          const chk = meetCheck(s, speaker, me, ko);
          if (!chk) return;
          if (sents[i + 1] && RE_REFUSE.test(sents[i + 1])) return; // "내일 만나자고? 싫어."
          if (chk.wordOnly && RE_ASSURE.test(s)) { byes.push(nk(s)); return; } // 안심시키는 다짐 ("아무도 안 따라갈 거라고 약속할게")
          // "약속한거다" 처럼 내용이 없으면 같은 대사의 앞 문장(최대 2개)까지 붙여 읽기
          let ctx = s;
          for (let k = 1; k <= 2 && i - k >= 0; k++) {
            if (RE_WHEN_ANY.test(ctx) && ctx.length >= 12) break;
            const prev = sents[i - k];
            if (mIdx.includes(i - k) || RE_NEG.test(prev) || RE_REFUSE.test(prev)) break;
            ctx = `${prev} ${ctx}`;
          }
          if (!RE_WHEN_ANY.test(ctx) && meetAction(ctx) === '약속함' && sents[i + 1] && !RE_NEG.test(sents[i + 1])) ctx = `${ctx} ${sents[i + 1]}`;
          // '약속' 말만 있으면: 같이 할 일·만남·수업 단서가 있거나, 그 문장에 날짜 / 앞뒤에 또렷한 시각이 있어야 약속
          if (chk.wordOnly && !(meetCue(ctx) || RE_WHEN_ANY.test(s) || RE_EXACT_TIME.test(ctx))) { byes.push(nk(s)); return; }
          const when = parseWhen(ctx, b);
          const it = { cat: 'meet', ...when, place: extractPlace(ctx, b.loc), who: chk.who, text: ctx, madeOn: b.date, dowOff: b.off || 0, noStory: !base };
          it.summary = autoSummary(it);
          push(it);
        });

        // 💌 날짜·시각·장소만 적힌 데이트·예약 지문: "수요일 저녁 일곱 시, ○○ 레스토랑." (캐릭터가 나한테 보내는 일정)
        if (!mIdx.length) { const pl = datePlan(sents, ko, lines, li, me, speaker, b); if (pl && !out.some((o) => o.cat === 'meet' && o.date === pl.date && o.time === pl.time)) push({ ...pl, noStory: !base }); }
      }
    }
    if (base) lastScanStory = base;
    lastLines = lines;
    state.rejected = rejected; state.byes = byes;
    state.candidates = out.reverse().slice(0, 60);
    const s = liveStory() || base;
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
  // 상태창 없는 방: 날짜가 매일 바뀌니 원문으로 알아봄
  const srcKeyOf = (it) => (it.noStory && it.text ? `${it.cat}#${nk(it.text).slice(0, 120)}` : keyOf(it));

  const state = {
    items: [], storyByRoom: {}, meByRoom: {}, dismissed: {},
    open: false, cat: 'all',
    expandedId: null, editingId: null, draft: null, showDone: false,
    candidates: [], rejected: [], byes: [], theme: 'system', unread: {}, updated: '',
    view: 'list', who: '', showPast: false, turnSig: {}, alerted: {}, chatRooms: {}, remote: null, newVer: '', deleted: {}, drive: null, driveBusy: false, driveEdit: false, moreOpen: false,
  };
  async function load() {
    const old = Date.now() - 120 * 86400000; // 지운 기록은 넉 달만
    const delAll = Object.assign({}, ...(await sgetEvery(KEY_DEL)).reverse());
    state.deleted = Object.fromEntries(Object.entries(delAll).filter(([, t]) => t > old));
    // 할 일은 저장소 세 곳을 합쳐서 읽기: 한 곳이 비어 있어도 직접 쓴 할 일이 안 사라지게
    const byId = new Map(), byKey = new Map();
    const t = (i) => i.updatedAt || i.createdAt || 0;
    for (const arr of await sgetEvery(KEY_ITEMS)) {
      if (!Array.isArray(arr)) continue;
      for (const i of arr) {
        if (!i || !i.id || state.deleted[i.id]) continue;
        const k = i.room + '|' + (i.srcKey || ''), cur = byId.get(i.id) || (i.srcKey ? byKey.get(k) : null);
        if (cur && t(cur) >= t(i)) continue;
        if (cur) byId.delete(cur.id);
        byId.set(i.id, i); if (i.srcKey) byKey.set(k, i);
      }
    }
    state.items = [...byId.values()].map((i) => ({ cat: 'meet', who: '', summary: '', ...i }))
      .filter((i) => CATS[i.cat]); // 예전 버전의 수업/일정/목표 분류는 정리
    let fixed = false;
    for (const i of state.items) if (i.manual && i.autoDone && i.done) { i.done = false; delete i.autoDone; delete i.autoTurns; fixed = true; } // 직접 쓴 건 저절로 체크 안 함 → 예전에 체크된 것 되살리기
    if (fixed || state.items.length > (await sget(KEY_ITEMS, [])).length) sset(KEY_ITEMS, state.items);
    state.storyByRoom = await sget(KEY_STORY, {});
    state.meByRoom = await sget(KEY_ME, {});
    state.dismissed = await sget(KEY_DISMISS, {});
    fabPos = await sget(KEY_POS, null);
    state.theme = await sget(KEY_THEME, 'system');
    state.unread = await sget(KEY_UNREAD, {});
    state.alerted = await sget(KEY_ALERT, {});
    state.remote = await sget(KEY_REMOTE, null);
    state.turnSig = await sget(KEY_TURN, {});
    state.sentByRoom = await sget(KEY_SENT, {});
    state.sysRoom = await sget(KEY_SYSROOM, {});
    state.chatRooms = await sget(KEY_CHATROOMS, {});
    state.drive = await sgetPriv(KEY_DRIVE, null);
  }
  const persist = () => { schedulePush(); return sset(KEY_ITEMS, state.items); };
  function saveStory(s) {
    const k = roomKey(), cur = state.storyByRoom[k];
    if (cur && cur.date === s.date && cur.time === s.time) return;
    state.storyByRoom[k] = s; sset(KEY_STORY, state.storyByRoom);
    storyMoved = true; // 📖 날짜·장소가 바뀌었으니 머리줄도 다시 그리기
  }
  let storyMoved = false;
  // 내 캐릭터 이름: 직접 넣은 값, 없으면 "OO의 호감도" 같은 줄에서 추측
  // 내 캐릭터 이름 자동 추적 (방마다 대화 로그에서)
  //  1) "OO의 호감도"  2) 캐릭터가 아닌 사람의 "OO의 미션"  3) 지문에 자주 나오는데 대사는 안 하는 이름
  const SURNAME = new Set([...'김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예봉경사부']);
  const NOT_NAME = new Set('너희 우리 저희 당신 그대 자네 귀관 여러분 이들 저들 그녀 그분 이분 자기 녀석 놈들 대원들 대원 부대 소대 분대 작전 임무 의뢰 남자 여자 사람 자신 그녀 그들 소년 소녀 둘이 모두 서로 손끝 눈빛 시선 얼굴 어깨 입술 목소리 표정 마음 하늘 바람 햇살 공기 소리 순간 자리 화면 피자 노트북 벤치 캠퍼스 교수 학생 선배 후배 친구 오빠 언니 형 누나 기사 병사 부하 마법사 공주 왕자 대상 시스템 선택지 미션 퀘스트 호감도 상태 오늘 내일 지금 이번 다음 저녁 아침 점심 수업 강의 훈련 경기 체육관 기숙사 도서관 복도 교실 침대 방문 문틈 창문 타건 키보드 박스 조각 냄새 체온 반동 그림자 잔디밭 가로수길 배기음 발소리'.split(' '));
  let meCache = { room: '', name: '' };
  function guessMe(lines) {
    const room = roomKey();
    if (!lines) { if (meCache.room === room) return meCache.name; lines = recentLines(30000); }
    let name = '';
    // 0) 호감도 표 "OO → 캐릭터: 20%" (여러 줄 왼쪽에 반복되는 이름 = 나)
    const arrow = new Map(), targets = new Set(), speakers = new Set();
    for (const l of lines) {
      const sp = speakerOf(l); if (sp) speakers.add(sp);
      for (const m of l.matchAll(/([가-힣]{2,5})\s*(?:→|->|➔|⇒|▶|➡️?)\s*([가-힣]{2,6})\s*[:：]\s*[-+]?\d/gu)) {
        if (m[1] === m[2]) continue;
        targets.add(m[2]);
        (arrow.get(m[1]) || arrow.set(m[1], new Set()).get(m[1])).add(m[2]);
      }
    }
    const arrowMe = [...arrow].filter(([w, t]) => t.size >= 2 && !targets.has(w)).sort((a, b) => b[1].size - a[1].size)[0];
    let hm = null;
    // 1) "OO의 호감도" — 대사하는 캐릭터나 호감도 표의 상대 이름이면 건너뜀 ("도윤의 호감도가 올랐다")
    for (let i = lines.length - 1; i >= 0 && !hm && !arrowMe; i--) {
      for (const m of lines[i].matchAll(/([가-힣]{2,5})의\s?호감도/g)) {
        if (speakers.has(m[1]) || targets.has(m[1])) continue;
        hm = m; break;
      }
    }
    if (arrowMe) name = arrowMe[0];
    else if (hm) name = hm[1];
    else {
      const chars = new Set([...targets, ...speakers]);
      for (const l of lines) {
        const sp = speakerOf(l); if (sp) chars.add(sp);
        for (const m of l.matchAll(/\[?\s*([가-힣]{2,5})\s?의\s?선택지/g)) chars.add(m[1]);
        for (const m of l.matchAll(/([가-힣]{2,5})에\s?대한\s?호감도/g)) chars.add(m[1]);
      }
      const isChar = (w) => [...chars].some((c) => c === w || c.endsWith(w) || w.endsWith(c));
      const score = new Map(), kinds = new Map();
      // 2) 내가 보낸 메시지: 내 캐릭터를 3인칭으로 쓴 이름 ("*하린은 도윤 뒤에 숨었다*") → 한 번에 4점
      for (const t of state.sentByRoom[room] || []) {
        for (const m of t.matchAll(/(?<![가-힣])([가-힣]{2,4}?)(은|는|이가|이|가)\s/g)) {
          if (m[1].length < 2 || NOT_NAME.has(m[1]) || isChar(m[1])) continue;
          score.set(m[1], (score.get(m[1]) || 0) + 4);
          (kinds.get(m[1]) || kinds.set(m[1], new Set()).get(m[1])).add('sent');
        }
      }
      // 3) 캐릭터가 대사로 나를 부르는 이름 ("잊지 마, 하린." "하린아") → 한 번에 2점 (성 뺀 이름은 아래에서 합침)
      const voc = new Map();
      for (const l of lines) {
        const sp = speakerOf(l); if (!sp) continue;
        const say = koreanOnly(l.replace(SPEAKER_RE, ''));
        for (const m of say.matchAll(/[,，]\s*([가-힣]{2,4}?)(?:아|야|씨|님)?\s*[.!?…~"”']/g)) voc.set(m[1], (voc.get(m[1]) || 0) + 1);
        for (const m of say.matchAll(/(?<![가-힣])([가-힣]{2,3})(아|야)(?=[,!.?~\s]|$)/g)) if (hasBatchim(m[1]) === (m[2] === '아')) voc.set(m[1], (voc.get(m[1]) || 0) + 1); // 하린아 / 지호야
      }
      for (const [w, n] of voc) {
        if (NOT_NAME.has(w) || isChar(w)) continue;
        score.set(w, (score.get(w) || 0) + 2 * n);
        (kinds.get(w) || kinds.set(w, new Set()).get(w)).add('voc');
      }
      const add = (w, k, pt) => {
        if (w.length < 2 || NOT_NAME.has(w) || isChar(w)) return;
        score.set(w, (score.get(w) || 0) + pt);
        (kinds.get(w) || kinds.set(w, new Set()).get(w)).add(k);
      };
      for (const l of lines) {
        if (storyIn(l) || /^\s*[🚩🏈]/u.test(l)) continue;
        for (const m of l.matchAll(/(?<![가-힣])([가-힣]{2,5})\s?(?:의|에게|한테)\s?(?:돌발\s?|긴급\s?)?(?:미션|퀘스트|임무|선택지)/g)) add(m[1], 'm', 5);
        if (speakerOf(l)) continue; // 지문·시스템 줄만
        for (const m of l.matchAll(/(?<![가-힣])([가-힣]{2,4}?)(이|가|은|는|의|을|를|에게|한테|와|과|이랑|랑)(?![가-힣])/g)) add(m[1], m[2], 1);
      }
      // "하린"(부르는 이름) 과 "유하린"(지문) 은 같은 사람 → 긴 이름으로 합침
      for (const [w, sc] of [...score]) {
        if (w.length !== 2) continue;
        const full = [...score.keys()].find((f) => f.length === 3 && f.endsWith(w));
        if (!full) continue;
        score.set(full, score.get(full) + sc); score.delete(w);
        for (const k of kinds.get(w)) kinds.get(full).add(k);
      }
      // 점수: 나온 횟수 + 조사가 여러 가지면 +2 + "성+이름" 세 글자면 +3 → 4점 이상이고 2등보다 2점 넘게 앞설 때만
      const ranked = [...score].map(([w, sc]) => [w, sc, sc + (kinds.get(w).size >= 2 ? 2 : 0) + (w.length === 3 && SURNAME.has(w[0]) ? 3 : 0)])
        .filter(([, sc]) => sc >= 2).sort((a, b) => b[2] - a[2]);
      const [first, second] = ranked;
      name = first && first[2] >= 4 && (!second || first[2] - second[2] >= 2) ? first[0] : '';
    }
    meCache = { room, name };
    return name;
  }
  function rememberSent(t) {
    if (!t || t.length < 4 || /^\(기억:/.test(t)) return; // 「AI한테 알려주기」 글은 빼고
    const room = roomKey(), list = (state.sentByRoom[room] || []).filter((x) => x !== t);
    list.push(t.slice(0, 400));
    state.sentByRoom[room] = list.slice(-12);
    sset(KEY_SENT, state.sentByRoom);
    if (!state.meByRoom[room]) meCache.room = ''; // 다음에 이름 다시 추측
  }
  function meRaw() { return state.meByRoom[roomKey()] || guessMe(); }
  function meNames() {
    const names = meRaw().split(/[,，\s]+/).map((x) => x.trim()).filter((x) => x.length >= 2);
    for (const n of [...names]) if (n.length >= 3) names.push(n.slice(1)); // 홍길동 → 길동
    return [...new Set(names)];
  }
  const todayOf = (room) => (state.storyByRoom[room] || {}).date || realToday();

  async function addItem(v) {
    const it = { id: uid(), cat: 'meet', date: '', time: '', place: '', who: '', summary: '', text: '', memo: '', done: false,
      room: roomKey(), roomTitle: roomTitle(), createdAt: Date.now(), updatedAt: Date.now(), manual: true, ...v };
    if (!it.summary) it.summary = autoSummary(it);
    if (!it.srcKey) it.srcKey = keyOf(it);
    if (it.date && it.date === todayOf(it.room)) { state.alerted[it.id] = it.date; sset(KEY_ALERT, state.alerted); } // 오늘 거라고 방금 넣은 건 바로 알리지 않음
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
      background: linear-gradient(135deg, #ff5c8a, #ff8a5c);
      display: grid; place-items: center; box-shadow: 0 4px 14px rgba(255,92,138,.35), inset 0 1px 0 rgba(255,255,255,.35); cursor: pointer; padding: 0;
      transition: transform .12s, box-shadow .12s;
      -webkit-tap-highlight-color: transparent; touch-action: none; user-select: none; -webkit-user-select: none; }
    .fab svg { width: 22px; height: 22px; display: block; }
    @media (hover:hover) { .fab:hover { transform: translateY(-1px); box-shadow: 0 6px 18px rgba(255,92,138,.42), inset 0 1px 0 rgba(255,255,255,.35); } }
    .fab:active { transform: scale(.94); }
    .fab.drag { transform: scale(1.12); box-shadow: 0 8px 22px rgba(0,0,0,.35); cursor: grabbing; }
    .cnt { position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px;
      background: #fff; color: #d63364; font-size: 11px; line-height: 18px; font-weight: 800; box-shadow: 0 1px 4px rgba(0,0,0,.25); }
    .cnt::after { content: attr(data-n); }
    .panel { position: fixed; pointer-events: auto; width: 400px; max-height: 82vh; display: flex; flex-direction: column;
      background: #fff; color: #222; border-radius: 16px; box-shadow: 0 10px 34px rgba(0,0,0,.28); overflow: hidden; font-size: 14px; }
    .panel.sheet { left: 0 !important; right: 0 !important; top: auto !important; width: 100%; max-height: 90vh; max-height: 90dvh;
      border-radius: 18px 18px 0 0; padding-bottom: env(safe-area-inset-bottom); }
    /* 바깥을 누르거나 스크롤하면 아래로 작게 접혀요 (누르면 다시 커짐) */
    .panel.shrunk { max-height: min(24vh, 180px) !important; max-height: min(24dvh, 180px) !important; cursor: pointer;
      box-shadow: 0 -4px 18px rgba(0,0,0,.22); transition: max-height .18s ease; }
    .panel.shrunk .info, .panel.shrunk .notice, .panel.shrunk .filters, .panel.shrunk .foot, .panel.shrunk .grip,
    .panel.shrunk .head .seg, .panel.shrunk .head .gear, .panel.shrunk .head .qbtn { display: none; }
    .panel.shrunk .body { pointer-events: none; overflow: hidden; }
    .panel.shrunk .head { padding-top: 8px; }
    .panel.shrunk .title::after { content: '  · 눌러서 크게'; font-size: 11px; font-weight: 600; color: #999; }
    .grip { display: none; width: 40px; height: 4px; border-radius: 2px; background: #ddd; margin: 8px auto 0; }
    .sheet .grip { display: block; }
    .head { display: flex; align-items: center; gap: 4px; padding: 10px 6px 4px 14px; }
    .title { font-weight: 800; font-size: 15px; flex: 1; }
    .pill { border: 1px solid #e3e3e3; background: #fafafa; border-radius: 999px; padding: 5px 10px; font-size: 12px; cursor: pointer; color: #444; white-space: nowrap; }
    .pill.on { background: #222; color: #fff; border-color: #222; }
    .x { border: none; background: none; font-size: 22px; line-height: 1; cursor: pointer; color: #888; padding: 4px 8px; }
    .story { font-size: 12px; color: #888; padding: 0 14px 6px; }
    .me { border: none; background: none; padding: 0; color: #888; font-size: 12px; cursor: pointer; text-decoration: underline dotted; }
    .tabs { display: flex; border-bottom: 1px solid #eee; padding: 0 10px; }
    .tab { flex: 1; border: none; background: none; padding: 10px 0; font-size: 13px; font-weight: 700; color: #999; cursor: pointer; border-bottom: 2px solid transparent; }
    .tab.on { color: #ff5c8a; border-bottom-color: #ff5c8a; }
    .head, .story, .tabs, .cats, .grip, .panel > .bar, .info, .notice, .filters, .foot { flex: none; }
    .panel > .bar { padding: 2px 12px 0; margin: 4px 0 0; }
    .cats .pill { flex: none; }
    .cats { display: flex; gap: 5px; padding: 8px 12px 2px; overflow-x: auto; scrollbar-width: none; }
    .body { overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; padding: 0 12px 12px; flex: 1 1 auto; min-height: 0; }
    .empty { color: #999; text-align: center; padding: 26px 10px; line-height: 1.7; font-size: 13px; }
    .day { font-size: 12px; font-weight: 800; color: #888; margin: 10px 2px 2px; display: flex; gap: 6px; align-items: center; }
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
    .seg { display: inline-flex; background: #f0f0f2; border-radius: 999px; padding: 2px; margin-left: 10px; vertical-align: middle; }
    .seg button { border: none; background: none; border-radius: 999px; padding: 2px 8px; font-size: 11.5px; color: #777; cursor: pointer; }
    .seg button.on { background: #fff; color: #222; box-shadow: 0 1px 3px rgba(0,0,0,.15); font-weight: 700; }
    .fab.upd { animation: pkGlow 1.6s ease-in-out infinite; }
    @keyframes pkGlow { 0%,100% { box-shadow: 0 4px 14px rgba(255,92,138,.35); filter: brightness(1); } 50% { box-shadow: 0 0 0 6px rgba(255,92,138,.28), 0 0 22px 6px rgba(255,180,90,.75); filter: brightness(1.18); } }
    .fab.upd .noti-dot { animation: pkBlink 1.6s ease-in-out infinite; background: #ffb800; }
    @keyframes pkBlink { 50% { transform: scale(1.35); } }
    .noti-dot { position: absolute; top: -3px; left: -3px; width: 11px; height: 11px; border-radius: 50%; background: #ff3b30; box-shadow: 0 0 0 2px #fff; }
    .notice { margin: 0 12px 6px; padding: 6px 6px 6px 10px; border-radius: 10px; background: #f3edff; color: #4b2a8a; font-size: 12px; line-height: 1.5; }
    .notice .nh { display: flex; align-items: center; gap: 6px; cursor: pointer; }
    .notice .nh b { flex: 1; }
    .notice .nx { border: none; background: none; color: inherit; opacity: .6; font-size: 15px; cursor: pointer; padding: 0 4px; }
    .notice ul { margin: 4px 0 2px; padding-left: 16px; }
    .notice.up { background: #fff0f4; color: #b8264f; }
    .notice small { font-weight: 500; opacity: .75; }
    .upbtn { flex: none; border: none; border-radius: 8px; background: #ff5c8a; color: #fff; font-size: 12.5px; font-weight: 800; padding: 6px 10px; cursor: pointer; }
    .info { display: flex; align-items: center; gap: 8px; padding: 0 14px 7px; font-size: 12px; color: #888; min-width: 0; }
    .info .st { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .info .me { flex: none; max-width: 46%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-decoration: none; }
    .filters { display: flex; gap: 5px; padding: 2px 12px 8px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid #f0f0f0; }
    .filters::-webkit-scrollbar { display: none; }
    .filters.more-r { -webkit-mask-image: linear-gradient(to right, #000 86%, transparent); mask-image: linear-gradient(to right, #000 86%, transparent); }
    .filters .pill { flex: none; padding: 4px 10px; }
    .filters .sep { flex: none; width: 1px; background: #e3e3e3; margin: 4px 2px; }
    .foot { display: flex; border-top: 1px solid #eee; }
    .foot button { flex: 1; border: none; background: none; padding: 11px 4px; font-size: 12.5px; color: #555; cursor: pointer; white-space: nowrap; }
    .foot button + button { border-left: 1px solid #f0f0f0; }
    @media (hover:hover) { .foot button:hover { background: rgba(0,0,0,.04); } }
    .gear { border: none; background: none; font-size: 17px; line-height: 1; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
    .gear.on { background: rgba(0,0,0,.07); }
    .panel > .bar .ghost { font-size: 12.5px; padding: 9px 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pastbtn { color: #b07a00; }
    /* 머리줄 */
    .title { display: flex; align-items: center; gap: 6px; min-width: 0; }
    .qbtn { flex: none; width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid #cfcfd6; background: none; color: #8a8a93; font-size: 11.5px; font-weight: 800; cursor: pointer; padding: 0; display: grid; place-items: center; line-height: 1; }
    .back { border: none; background: none; color: inherit; font-size: 26px; line-height: 1; padding: 0 6px 3px 0; margin-left: -4px; cursor: pointer; }
    /* 입력 칸: 높이·모서리·글자 크기 하나로 */
    .form { background: #f6f6f8; border-radius: 16px; padding: 14px; margin: 10px 0 12px; display: grid; gap: 12px; }
    .fhead { font-size: 14px; font-weight: 800; }
    .fld { display: grid; gap: 6px; min-width: 0; }
    .fld > span { font-size: 12px; font-weight: 700; color: #8a8a93; }
    .grid2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; }
    .inp { display: block; width: 100%; min-width: 0; height: 44px; margin: 0; padding: 0 12px; border: 1px solid #e3e3e9; border-radius: 12px; background: #fff; color: #222; font-size: 16px; line-height: 42px; -webkit-appearance: none; appearance: none; }
    .inp::placeholder { color: #b4b4bc; }
    .form { gap: 9px; padding: 12px; }
    .fhead { display: flex; align-items: center; gap: 6px; }
    .qbtn.on { background: #ff5c8a; border-color: #ff5c8a; color: #fff; }
    .form .catpick { display: flex; flex-wrap: wrap; gap: 4px 14px; }
    .form .catpick button { height: auto; border: none; background: none; padding: 4px 2px; font-size: 13.5px; color: #555; display: inline-flex; align-items: center; gap: 6px; border-radius: 6px; }
    .form .catpick button.on { background: none; color: #d63364; font-weight: 800; }
    .form .catpick .dot { width: 16px; height: 16px; border-radius: 50%; border: 1.5px solid #c4c4cc; box-sizing: border-box; flex: none; display: grid; place-items: center; }
    .form .catpick button.on .dot { border-color: #ff5c8a; }
    .form .catpick button.on .dot::after { content: ''; width: 8px; height: 8px; border-radius: 50%; background: #ff5c8a; }
    .form .btns { align-items: center; gap: 6px; } .form .btns .sp { flex: 1; }
    .form .btn { flex: none; height: 34px; font-size: 13.5px; padding: 0 16px; border-radius: 10px; }
    .form .btn.del { padding: 0 6px; }
    .form .fhead { display: flex; align-items: center; gap: 6px; }
    .form .fhead .ft { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .form .fhead .btn { flex: none; height: 28px; font-size: 12.5px; padding: 0 11px; border-radius: 8px; }
    .form .fhead .btn.del { padding: 0 6px; background: none; }
    .nhelp { background: #fff; border: 1px dashed #e3c2cd; border-radius: 12px; padding: 10px 12px; display: grid; gap: 8px; font-size: 12.5px; }
    .nhelp[hidden] { display: none; }
    .nhex { white-space: pre-line; line-height: 1.6; color: #77777f; }
    .nhtip { color: #9a9aa3; font-size: 11.5px; line-height: 1.5; }
    .nhelp .btn.sm { justify-self: start; background: #fff0f4; color: #d63364; height: 28px; font-size: 12px; }
    textarea.inp.note { height: auto; min-height: 112px; padding: 10px 12px; line-height: 1.6; resize: vertical; white-space: pre-wrap; font-family: inherit; }
    textarea.inp.note::placeholder { color: #bdbdc6; }
    .nprev { display: grid; gap: 4px; background: #fff; border: 1px solid #ececf1; border-radius: 12px; padding: 10px 12px; font-size: 13px; line-height: 1.5; }
    .nrow { display: flex; gap: 10px; } .nrow b { flex: none; width: 3.2em; color: #8a8a93; font-weight: 700; } .nrow span { min-width: 0; word-break: keep-all; overflow-wrap: anywhere; }
    .nrow.warn span { color: #d63364; }
    /* 할 일 쓰는 동안: 작게(로그 보면서 쓰기) ↔ 위로 올리면 크게 */
    .panel.formmode .info, .panel.formmode .notice, .panel.formmode .filters, .panel.formmode .foot, .panel.formmode .head .seg { display: none; }
    .growbar { flex: none; display: block; width: 100%; border: none; background: none; padding: 6px 0 2px; cursor: grab; touch-action: none; color: #9a9aa3; font-size: 11.5px; }
    .growbar::before { content: ''; display: block; width: 40px; height: 4px; border-radius: 2px; background: #d6d6dc; margin: 0 auto 4px; }
    .panel.formmode .grip { display: none; }
    .panel.ftight .head { display: none; } /* 작게 쓰는 동안엔 노트 제목줄도 접어서 글 칸이 보이게 (닫기는 「취소」) */
    .panel.ftight .growbar { padding-top: 4px; }
    .panel:not(.attop) .gb-t, .panel.attop .gb-b { display: none; }
    /* 폰에서 쓰는 동안: 화면 맨 위에 붙고 손잡이는 아래에 */
    .panel.sheet.attop { top: var(--pk-top, 0px) !important; bottom: auto !important; border-radius: 0 0 18px 18px; padding-bottom: 0; box-shadow: 0 8px 26px rgba(0,0,0,.28); }
    .panel.attop .growbar { order: 99; padding: 2px 0 6px; display: flex; flex-direction: column-reverse; align-items: center; }
    .panel.attop .growbar::before { margin: 4px auto 0; }
    .panel.attop .grip { order: 99; margin: 4px auto 8px; }
    /* 태블릿·펼친 폴드: 화면 전체 폭 대신 오른쪽 위 작은 창 */
    @media (min-width: 600px) {
      .panel.sheet.attop { width: 520px; left: auto !important; right: 12px !important; top: calc(var(--pk-top, 0px) + 8px) !important; border-radius: 16px; }
    }
    .panel.attop.shrunk { box-shadow: 0 6px 18px rgba(0,0,0,.22); }
    .panel.attop.ftight textarea.inp.note { height: 84px; min-height: 0; } /* 위에 붙어 쓸 땐 글 칸을 조금 낮게 (안에서 스크롤) */
    .panel.attop.ftight .form { padding-top: 6px; padding-bottom: 6px; }
    .inp:focus { outline: none; border-color: #ff8aa8; box-shadow: 0 0 0 3px rgba(255,92,138,.14); }
    .inp::-webkit-date-and-time-value { text-align: left; margin: 0; }
    .inp::-webkit-calendar-picker-indicator { opacity: .5; }
    .catpick { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    .catpick button { height: 40px; border-radius: 12px; border: 1px solid #e3e3e9; background: #fff; color: #555; font-size: 14px; cursor: pointer; padding: 0; }
    .catpick button.on { border-color: #ff5c8a; background: #fff0f4; color: #d63364; font-weight: 800; }
    .quote { font-size: 12.5px; color: #666; background: #fff; border: 1px dashed #e3e3e9; border-radius: 12px; padding: 10px 12px; line-height: 1.55; }
    .quote span { display: block; font-size: 11px; font-weight: 800; color: #9a9aa3; margin-bottom: 2px; }
    .quote span em { font-style: normal; font-weight: 600; }
    .btns { display: flex; gap: 8px; }
    .btn { height: 44px; border: none; border-radius: 12px; font-size: 15px; font-weight: 700; cursor: pointer; padding: 0 16px; white-space: nowrap; }
    .btn.pri { flex: 1; background: #ff5c8a; color: #fff; }
    .btn.sec { flex: 1; background: #ececf0; color: #4a4a52; }
    .btn.del { flex: none; background: none; color: #e5484d; padding: 0 8px; }
    .btn.sm { flex: none; height: 32px; font-size: 13px; padding: 0 12px; border-radius: 9px; }
    .btn[disabled] { opacity: .55; cursor: default; }
    /* 설정·도움말: 회색 바탕 + 흰 카드 */
    .panel.alt .body { background: #f3f3f6; }
    .tools { padding: 0 0 6px; }
    .card { background: #fff; border-radius: 16px; padding: 14px 14px 4px; margin-top: 10px; }
    .ch { display: flex; align-items: center; gap: 8px; min-height: 24px; }
    .ch b { font-size: 15px; font-weight: 800; margin-right: auto; }
    .cdesc { margin: 4px 0 12px; font-size: 12.5px; color: #8a8a93; line-height: 1.5; }
    .cnote { margin: 0 0 10px; font-size: 12px; color: #9a9aa3; line-height: 1.5; }
    .duo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; margin-bottom: 10px; }
    .duo .btn { width: 100%; }
    .row { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 6px 0; width: 100%; border: 0; border-top: 1px solid #f0f0f3; background: none; color: inherit; font: inherit; text-align: left; }
    button.row { cursor: pointer; }
    .row .lbl { flex: 1; min-width: 0; }
    .row .lbl b { display: block; font-size: 14px; font-weight: 600; }
    .row .lbl small { display: block; font-size: 12px; color: #9a9aa3; margin-top: 2px; line-height: 1.4; }
    .row .seg { margin-left: 0; }
    .chev { color: #b8b8c0; font-size: 20px; line-height: 1; }
    .stat { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 700; color: #3a3a40; }
    .stat i { width: 8px; height: 8px; border-radius: 50%; background: #34c759; }
    .stat.off i { background: #c7c7cc; } .stat.bad i { background: #ff3b30; } .stat.busy i { background: #ffb020; }
    .tlink { border: none; background: none; color: #d63364; font-weight: 700; font-size: 12.5px; cursor: pointer; padding: 4px 2px; }
    .tlink.danger { color: #e5484d; justify-self: start; }
    .warn { font-size: 12.5px; color: #c0392b; background: #fff1f0; border-radius: 10px; padding: 8px 10px; margin: -4px 0 12px; line-height: 1.5; }
    .stack { display: grid; gap: 12px; padding: 2px 0 12px; }
    .fold { border-top: 1px solid #f0f0f3; }
    .fold summary { list-style: none; display: flex; align-items: center; min-height: 50px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .fold summary::-webkit-details-marker { display: none; }
    .fold summary::after { content: '›'; margin-left: auto; color: #b8b8c0; font-size: 20px; transition: transform .15s; }
    .fold[open] summary::after { transform: rotate(90deg); }
    .steps2 { list-style: none; counter-reset: s; margin: 0; padding: 0 0 12px; display: grid; gap: 12px; }
    .steps2 li { counter-increment: s; position: relative; padding-left: 30px; font-size: 13px; line-height: 1.65; color: #4a4a52; word-break: keep-all; }
    .steps2 li::before { content: counter(s); position: absolute; left: 0; top: 1px; width: 21px; height: 21px; border-radius: 50%; background: #fff0f4; color: #d63364; font-size: 12px; font-weight: 800; display: grid; place-items: center; }
    .ibtn { display: inline-flex; align-items: center; height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid #e3e3e9; background: #f6f6f8; color: #222; font-size: 12.5px; font-weight: 700; cursor: pointer; vertical-align: middle; }
    .lock { font-size: 12px; color: #8a8a93; line-height: 1.55; padding: 10px 12px; background: #f6f6f8; border-radius: 10px; margin-bottom: 12px; }
    .ver { text-align: center; font-size: 12px; color: #a3a3ab; padding: 16px 0 6px; }
    .duo.one { grid-template-columns: minmax(0, 1fr); }
    .cdesc, .cnote, .row .lbl small { word-break: keep-all; overflow-wrap: anywhere; }
    .cdesc.lines span { display: block; }
    .tools .duo .btn, .tools .stack .btns .btn { height: 34px; font-size: 13.5px; border-radius: 10px; padding: 0 12px; } /* 설정 버튼은 작게 */
    .trow { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 8px 14px 0; }
    .trow > b { font-size: 14px; font-weight: 700; flex: none; }
    .trow .seg { margin-left: 0; }
    .ver { display: flex; align-items: center; justify-content: center; gap: 8px; }
    .vup { border: none; background: #fff0f4; color: #d63364; font-size: 11px; font-weight: 700; height: 22px; padding: 0 8px; border-radius: 6px; cursor: pointer; }
    :host(.dark) .vup { background: #3a2430; color: #ff9dbb; }
    details.card.moreset { padding-bottom: 4px; }
    details.card.moreset > summary { list-style: none; display: flex; align-items: center; gap: 8px; height: 28px; margin-bottom: 10px; cursor: pointer; }
    details.card.moreset > summary::-webkit-details-marker { display: none; }
    details.card.moreset > summary b { font-size: 15px; font-weight: 800; flex: none; line-height: 28px; }
    details.card.moreset > summary small { flex: 1; min-width: 0; font-size: 12px; line-height: 28px; color: #9a9aa3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    details.card.moreset > summary::after { content: '›'; flex: none; width: 20px; height: 28px; display: flex; align-items: center; justify-content: center; color: #b8b8c0; font-size: 20px; line-height: 1; padding-bottom: 2px; box-sizing: border-box; transition: transform .15s; }
    details.card.moreset[open] > summary::after { transform: rotate(90deg); }
    .msec { border-top: 1px solid #f0f0f3; padding-top: 12px; }
    .msec .mh { display: block; font-size: 14px; font-weight: 700; }
    :host(.dark) .msec { border-top-color: #303036; }
    .sw { position: relative; flex: none; width: 46px; height: 28px; border-radius: 14px; border: none; background: #d9d9de; cursor: pointer; padding: 0; transition: background .15s; }
    .sw::after { content: ''; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.25); transition: transform .15s; }
    .sw.on { background: #ff5c8a; } .sw.on::after { transform: translateX(18px); }
    .hintro { margin: 0 0 4px; font-size: 13.5px; line-height: 1.7; color: #3a3a40; word-break: keep-all; }
    .hitem { display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 12px; padding: 12px 0; border-top: 1px solid #f0f0f3; }
    .hitem .ic { width: 34px; height: 34px; border-radius: 11px; background: #fff0f4; display: grid; place-items: center; font-size: 17px; }
    .hitem b { display: block; font-size: 14px; font-weight: 800; margin: 1px 0 4px; }
    .hitem p { margin: 0; font-size: 13px; color: #55555d; line-height: 1.65; word-break: keep-all; }
    .hitem p + p { margin-top: 4px; }
    .hitem em { font-style: normal; font-weight: 800; color: #d63364; margin-right: 6px; font-size: 12px; }
    .hitem .ex { display: block; margin: 6px 0 4px; font-size: 12px; background: #f6f6f8; border-radius: 8px; padding: 7px 10px; color: #444; line-height: 1.5; }
    .new { font-size: 10px; font-weight: 800; color: #fff; background: #ff5c8a; border-radius: 4px; padding: 1px 4px; margin-left: 6px; vertical-align: 1px; }
    .rowacts { flex: none; display: flex; gap: 0; margin-top: -2px; }
    .mini { border: none; background: none; cursor: pointer; font-size: 13px; padding: 3px 5px; color: #aaa; border-radius: 6px; }
    .mini:hover { background: rgba(0,0,0,.06); }
    .undo { margin-left: 12px; border: none; background: none; color: #ff8fb0; font-weight: 800; cursor: pointer; font-size: 13px; padding: 0; }
    .hint { font-size: 12px; color: #999; margin: 4px 0 4px; line-height: 1.5; }
    .sel-pop { position: fixed; pointer-events: auto; background: #222; color: #fff; border: none; border-radius: 999px;
      padding: 8px 14px; font-size: 13px; font-weight: 700; box-shadow: 0 4px 14px rgba(0,0,0,.3); cursor: pointer; white-space: nowrap; }
    .toast { position: fixed; left: 50%; bottom: 90px; transform: translateX(-50%); background: rgba(30,30,30,.92); color: #fff;
      padding: 9px 16px; border-radius: 16px; font-size: 13px; line-height: 1.45; pointer-events: none; transition: opacity .3s; width: max-content; max-width: calc(100vw - 32px); box-sizing: border-box; }
    /* 🌙 다크 테마 (설정: 시스템/라이트/다크) */
    :host(.dark) .panel { background: #1f1f23; color: #ececf1; box-shadow: 0 10px 34px rgba(0,0,0,.6), 0 0 0 1px #2e2e34; }
    :host(.dark) .story, :host(.dark) .me, :host(.dark) .sub, :host(.dark) .day, :host(.dark) .hint, :host(.dark) .empty, :host(.dark) .more { color: #a3a3ad; }
    :host(.dark) .x { color: #a3a3ad; }
    :host(.dark) .todo { border-color: #2c2c31; }
    :host(.dark) .chk { background: transparent; border-color: #5a5a62; }
    :host(.dark) .done .line, :host(.dark) .done .tm { color: #6f6f78; }
    :host(.dark) .detail { background: #2a2a2f; color: #d2d2d8; }
    :host(.dark) .detail .acts button { background: #36363c; color: #e2e2e6; }
    :host(.dark) .tabs { border-color: #333; }
    :host(.dark) .pill { background: #2b2b30; border-color: #3a3a40; color: #d0d0d6; }
    :host(.dark) .pill.on { background: #ececf1; color: #1f1f23; border-color: #ececf1; }
    :host(.dark) .ghost { border-color: #46464d; color: #c4c4cb; }
    :host(.dark) .grip { background: #48484f; }
    :host(.dark) .mini { color: #8d8d96; } :host(.dark) .mini:hover { background: rgba(255,255,255,.08); }
    :host(.dark) .day .tag { background: #4a2333; color: #ff9dbb; } :host(.dark) .day .tag.past { background: #333338; color: #9a9aa3; }
    :host(.dark) .primary[disabled] { background: #333338; color: #77777f; }
    :host(.dark) .sel-pop { background: #ececf1; color: #1f1f23; }
    :host(.dark) .seg { background: #2b2b30; } :host(.dark) .seg button { color: #a3a3ad; } :host(.dark) .seg button.on { background: #45454d; color: #fff; }
    :host(.dark) .notice { background: #2a2333; color: #e7d9ff; }
    :host(.dark) .notice.up { background: #3a2430; color: #ffb3c8; }
    :host(.dark) .info { color: #a3a3ad; }
    :host(.dark) .filters { border-bottom-color: #2f2f35; } :host(.dark) .filters .sep { background: #3a3a40; }
    :host(.dark) .foot { border-top-color: #33333a; } :host(.dark) .foot button { color: #c4c4cb; } :host(.dark) .foot button + button { border-left-color: #2f2f35; }
    :host(.dark) .gear { color: #e2e2e6; } :host(.dark) .gear.on { background: rgba(255,255,255,.1); }
    :host(.dark) .pastbtn { color: #e0b44c; }
    :host(.dark) .panel.alt .body { background: #151518; }
    :host(.dark) .card { background: #232328; }
    :host(.dark) .cdesc, :host(.dark) .cnote, :host(.dark) .row .lbl small, :host(.dark) .ver, :host(.dark) .fld > span { color: #9a9aa3; }
    :host(.dark) .row, :host(.dark) .fold, :host(.dark) .hitem { border-top-color: #303036; }
    :host(.dark) .stat { color: #d8d8de; }
    :host(.dark) .steps2 li, :host(.dark) .hitem p, :host(.dark) .hintro { color: #c9c9d0; }
    :host(.dark) .steps2 li::before, :host(.dark) .hitem .ic { background: #3a2430; color: #ff9dbb; }
    :host(.dark) .ibtn, :host(.dark) .lock, :host(.dark) .hitem .ex { background: #2e2e34; border-color: #3a3a40; color: #dcdce2; }
    :host(.dark) .form { background: #27272c; }
    :host(.dark) .inp { background: #1b1b1f; border-color: #3a3a40; color: #ececf1; color-scheme: dark; }
    :host(.dark) .inp::placeholder { color: #6f6f78; }
    :host(.dark) .nhelp { background: #1b1b1f; border-color: #4a3a40; } :host(.dark) .nhex { color: #a3a3ad; }
    :host(.dark) .form .catpick button { background: none; color: #c9c9d0; } :host(.dark) .form .catpick button.on { color: #ff9dbb; } :host(.dark) .form .catpick .dot { border-color: #5a5a62; }
    :host(.dark) .nhelp .btn.sm { background: #3a2430; color: #ff9dbb; }
    :host(.dark) .nprev { background: #1b1b1f; border-color: #3a3a40; } :host(.dark) .growbar::before { background: #45454c; }
    :host(.dark) .catpick button { background: #1b1b1f; border-color: #3a3a40; color: #c9c9d0; }
    :host(.dark) .catpick button.on { background: #3a2430; border-color: #ff5c8a; color: #ff9dbb; }
    :host(.dark) .quote { background: #1b1b1f; border-color: #3a3a40; color: #b8b8c0; }
    :host(.dark) .btn.sec { background: #34343a; color: #dcdce2; }
    :host(.dark) .warn { background: #3a1f1f; color: #ffb4ab; }
    :host(.dark) .sw { background: #48484f; } :host(.dark) .sw.on { background: #ff5c8a; }
    :host(.dark) .qbtn { border-color: #55555d; color: #a3a3ad; }
    :host(.dark) .tlink { color: #ff8fb0; } :host(.dark) .tlink.danger { color: #ff7b7b; }
  `));

  const fab = el('button', { class: 'fab', title: '치매 노트 (Alt+P)', 'aria-label': '치매 노트' });
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M3.8 7.4l6.3 4.9"/><path d="M20.2 7.4l-6.3 4.9"/><path d="M12 16.4c-.3-.2-3.1-1.9-3.1-3.8 0-1 .8-1.7 1.6-1.7.7 0 1.2.4 1.5.9.3-.5.8-.9 1.5-.9.9 0 1.6.7 1.6 1.7 0 1.9-2.8 3.6-3.1 3.8z" fill="currentColor" stroke="none"/></svg>';
  const badge = el('span', { class: 'cnt', hidden: true });
  const dot = el('span', { class: 'noti-dot', hidden: true }); // 새로 찾은 기억 / 새 버전 → 빨간 점 (조아바 독에도 빨간 점으로 뜸)
  fab.append(badge, dot);
  const panel = el('div', { class: 'panel', hidden: true });
  const selPop = el('button', { class: 'sel-pop', hidden: true }, '📧 할 일로 저장');
  const toastEl = el('div', { class: 'toast', hidden: true, role: 'status' });
  shadow.append(fab, panel, el('div', { role: 'tooltip' }, selPop), toastEl);

  let toastTimer;
  // 노트가 열려 있으면 아래 버튼줄을 가리지 않게 목록 칸 아래쪽에
  function placeToast() {
    if (toastEl.hidden) return;
    const pr = state.open && !panel.hidden ? panel.getBoundingClientRect() : null;
    const ft = pr && panel.querySelector('.foot');
    const o = toastEl.style.opacity;
    const top = pr && panel.classList.contains('attop'); // 폰: 노트가 위에 붙어 있으면 알림은 노트 바로 아래
    toastEl.style.cssText = (pr ? `left:${pr.left + pr.width / 2}px;` + (top ? `top:${Math.round(pr.bottom + 8)}px;bottom:auto;` : `bottom:${innerHeight - pr.bottom + (ft ? ft.offsetHeight : 0) + 10}px;`) + `max-width:${pr.width - 24}px;` : '') + `opacity:${o || 1};`;
  }
  function toast(msg, action, ms) {
    toastEl.replaceChildren(msg, ...(action ? [el('button', { class: 'undo', onclick: async (e) => { e.stopPropagation(); toastEl.hidden = true; await action.fn(); } }, action.label)] : []));
    toastEl.style.pointerEvents = action ? 'auto' : 'none';
    toastEl.hidden = false; toastEl.style.opacity = '1';
    placeToast();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.opacity = '0'; setTimeout(() => (toastEl.hidden = true), 300); }, ms || (action ? 4000 : 1800));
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
  let noteFocused = false;
  // 폰에서 할 일 쓰는 중이고 키보드가 올라와 있으면 위에 붙이기 (안드로이드처럼 화면이 같이 줄어드는 폰은 그대로 아래)
  const writingNow = () => !!state.editingId && state.view === 'list';
  let lastPanelCss = null;
  const setPanelCss = (css) => { if (css !== lastPanelCss) { lastPanelCss = css; panel.style.cssText = css; } }; // 같은 위치면 다시 안 그림 (0.8초마다 도는 위치 맞추기 가볍게)
  function placePanel() {
    if (panel.hidden) return;
    const sheet = isMobile();
    panel.classList.toggle('sheet', sheet);
    if (!sheet) panel.classList.remove('attop');
    if (sheet) {
      const vv = window.visualViewport;
      // 폰: 늘 보이는 화면 맨 위에 붙임 → 키보드는 아래, 로그는 가운데 (키보드 높이 짐작 안 함)
      panel.classList.add('attop');
      const h = vv ? vv.height : innerHeight;
      // 쓰는 중: 기본은 작게(글 칸까지, 로그 보면서 쓰기) · 누르면 목록 크기만큼
      const mh = writingNow() ? (state.formTall ? Math.min(h * 0.86, 390) : Math.min(h * 0.62, 236)) : Math.min(h * 0.8, 640); // 태블릿·펼친 폴드에서도 화면을 다 덮지 않게
      setPanelCss(`--pk-top:${Math.round(vv ? vv.offsetTop : 0)}px;max-height:${Math.round(mh)}px;`);
      placeToast();
      return;
    }
    if (state.mini) { // 접힌 동안엔 화면 맨 아래에 붙여서 로그가 보이게
      const fr = fab.getBoundingClientRect(), W = Math.min(400, innerWidth - 16);
      const leftSide = fr.width ? fr.left + fr.width / 2 < innerWidth / 2 : false;
      setPanelCss(`bottom:0;border-radius:14px 14px 0 0;` + (leftSide ? `left:${Math.min(Math.max(8, fr.left), innerWidth - W - 8)}px;` : `right:${Math.min(Math.max(8, innerWidth - fr.right), innerWidth - W - 8)}px;`));
      placeToast();
      return;
    }
    // 조아바 독에 들어가 있으면 조아바 손잡이 옆에 열기
    if (inJoahbar()) {
      const jh = document.getElementById('joahbar')?.shadowRoot?.querySelector('.handle')?.getBoundingClientRect();
      const W = Math.min(400, innerWidth - 16), H = Math.min(panel.offsetHeight || 520, innerHeight - 16);
      if (jh && jh.width) {
        const right = jh.left + jh.width / 2 > innerWidth / 2;
        const left = right ? Math.max(8, jh.left - W - 10) : Math.min(innerWidth - W - 8, jh.right + 10);
        const top = Math.max(8, Math.min(innerHeight - H - 8, jh.top + jh.height / 2 - H / 2));
        setPanelCss(`left:${left}px;top:${top}px;max-height:${innerHeight - top - 8}px;` + formMaxH());
        placeToast();
      } else setPanelCss(`right:16px;bottom:90px;`);
      return;
    }
    // 버튼이 화면 어디에 있든 패널이 화면 안에 들어오게
    const fr = fab.getBoundingClientRect();
    const MIN = Math.min(420, innerHeight - 16); // 패널이 최소 이만큼은 보이게
    let h;
    if (fr.top + fr.height / 2 < innerHeight / 2) {
      const t = Math.max(8, Math.min(fr.bottom + 8, innerHeight - MIN - 8));
      h = `top:${t}px;max-height:min(82vh,${innerHeight - t - 8}px);`;
    } else {
      const b = Math.max(8, Math.min(innerHeight - fr.top + 8, innerHeight - MIN - 8));
      h = `bottom:${b}px;max-height:min(82vh,${innerHeight - b - 8}px);`;
    }
    const w = fr.left + fr.width / 2 < innerWidth / 2 ? `left:${Math.max(8, fr.left)}px;` : `right:${Math.max(8, innerWidth - fr.right)}px;`;
    setPanelCss(h + w + formMaxH());
    placeToast();
  }
  // 할 일 쓰는 동안은 보이는 화면의 절반만 (키보드가 올라와도 그 위 로그가 보이게)
  function formMaxH() {
    if (!state.editingId || state.formTall || state.view !== 'list') return '';
    const vv = window.visualViewport;
    const h = vv ? vv.height : innerHeight, kbOpen = vv && innerHeight - h > 150; // 키보드가 올라오면 남은 화면이 좁으니 더 넓게
    return `max-height:${Math.round(kbOpen ? Math.max(240, h * 0.72) : Math.max(220, Math.min(420, h * 0.5)))}px;`;
  }

  /* ---------- 공통 ---------- */
  function scoped() {
    let list = state.items.filter((i) => i.room === roomKey()); // 이 방 약속만 (다른 방 건 그 방에서)
    if (state.cat !== 'all') list = list.filter((i) => i.cat === state.cat);
    if (state.who && list.some((i) => i.who === state.who)) list = list.filter((i) => i.who === state.who); // 👤 캐릭터별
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
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const dark = state.theme === 'dark' || (state.theme === 'system' && darkMQ.matches);
    host.classList.toggle('dark', dark);
  }
  darkMQ.addEventListener?.('change', applyTheme);
  // 빨간 점: 이 방에서 새로 찾은 기억이 있거나, 스크립트가 새 버전으로 바뀐 직후
  let notiN = 0;
  // 📅 할 일 알림 (할 일마다 한 번씩, 📧 점 + 알림창)
  //  · 놓친 약속: 턴이 하루 넘게 건너뛰어 '오늘'인 순간 없이 지나간 것
  //  · 오늘: 이야기 속 오늘이 그날이 됨 (그날 정한 건 방금 한 얘기라 빼고)
  //  · 곧: 그날 약속 시각 1시간 전부터 (그날 정한 것도)
  const mins = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
  async function todayAlert(room, prevDay) {
    const story = state.storyByRoom[room];
    const cur = todayOf(room), now = story && story.time ? mins(story.time) : -1;
    const mine = state.items.filter((i) => i.room === room && i.date);
    const madeOn = (i) => (i.src ? i.src.date : i.madeOn);
    const missed = prevDay && prevDay < cur ? mine.filter((i) => (!i.done || i.autoDone) && i.date > prevDay && i.date < cur && !state.alerted[i.id]).sort(byWhen) : [];
    const day = mine.filter((i) => !i.done && i.date === cur && state.alerted[i.id] !== cur && (i.manual || madeOn(i) !== cur)).sort(byWhen);
    const soon = now < 0 ? [] : mine.filter((i) => !i.done && i.date === cur && i.time && !state.alerted[i.id + '@t'] && now <= mins(i.time) && now >= mins(i.time) - 60).sort(byWhen);
    if (!missed.length && !day.length && !soon.length) return;
    for (const i of missed) state.alerted[i.id] = i.date;
    for (const i of day) state.alerted[i.id] = cur;
    for (const i of soon) state.alerted[i.id + '@t'] = cur;
    for (const i of day) if (soon.includes(i)) soon.splice(soon.indexOf(i), 1); // 오늘 알림이랑 같이 뜨면 한 번만
    const ids = new Set(state.items.map((i) => i.id));
    for (const k of Object.keys(state.alerted)) if (!ids.has(k.replace(/@t$/, ''))) delete state.alerted[k]; // 없어진 할 일 기록은 정리
    await sset(KEY_ALERT, state.alerted);
    const one = (i, withDate) => [withDate && fmtDateShort(i.date, i.dowOff || 0), i.time && fmtTime(i.time), shortTitle(i)].filter(Boolean).join(' ');
    const more = (l) => (l.length > 1 ? ` 외 ${l.length - 1}개` : '');
    const msgs = [];
    if (missed.length) msgs.push(`📅 지나간 약속 ${missed.length}개 있어요 · ${one(missed[0], true)}${more(missed)}`);
    if (day.length) {
      const cats = new Set(day.map((i) => i.cat));
      const head = cats.size > 1 ? '오늘 할 일 있어요' : cats.has('mission') ? '오늘까지 미션 있어요' : cats.has('event') ? '오늘 일정 있어요' : '오늘 약속 있어요';
      msgs.push(`📅 ${head} · ${one(day[0])}${more(day)}`);
    }
    if (soon.length) msgs.push(`⏰ 곧 약속 시간이에요 · ${one(soon[0])}${more(soon)}`);
    msgs.forEach((m, k) => setTimeout(() => toast(m, null, 6000), k * 6500)); // 여러 개면 차례로
    if (!state.open) { state.unread[room] = (state.unread[room] || 0) + missed.length + day.length + soon.length; await sset(KEY_UNREAD, state.unread); }
  }
  function updateDot() {
    const newOn = !!(state.newVer && !(state.remote && state.remote.dismissed === state.newVer));
    const on = !!(state.unread[roomKey()] || state.updated || newOn);
    if (dot.hidden === !on && fab.dataset.newOn === String(newOn)) return;
    fab.dataset.newOn = String(newOn);
    fab.classList.toggle('upd', newOn); // ✨ 새 버전 → 반짝
    dot.hidden = !on;
    if (on) fab.setAttribute('data-noti', String(++notiN)); else fab.removeAttribute('data-noti');
    fab.setAttribute('title', on ? (newOn ? `치매 노트 새 버전 ${state.newVer} 나왔어요 · 업데이트하기` : state.updated ? `치매 노트 새 버전 ${VERSION}` : '치매 노트 · 새로 찾은 기억이 있어요') : '치매 노트 (Alt+P)');
  }
  function updateBadge() {
    updateDot();
    const t = todayOf(roomKey());
    const n = state.items.filter((i) => i.room === roomKey() && !i.done && (!i.date || i.date >= t)).length;
    badge.dataset.n = n; badge.hidden = n === 0;
  }

  /* ---------- ⬆️ 깃허브에 새 버전이 있는지 (템퍼몽키는 하루에 한 번쯤만 확인해서 직접 봄) ---------- */
  const verNum = (v) => String(v || '').split('.').map((n) => parseInt(n, 10) || 0);
  const newerThan = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  function fetchHead(url) { // 파일 앞부분(머리말)만 받아옴
    const gx = (typeof GM !== 'undefined' && GM.xmlHttpRequest) || (typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest : null);
    const viaFetch = () => { // 응답이 안 오면 15초 뒤 포기
      const ac = typeof AbortController === 'function' ? new AbortController() : null;
      const t = setTimeout(() => ac && ac.abort(), 15000);
      return fetch(url, { cache: 'no-store', signal: ac ? ac.signal : undefined }).then((r) => r.text()).finally(() => clearTimeout(t));
    };
    if (!gx) return viaFetch();
    return new Promise((resolve, reject) => {
      try { gx({ method: 'GET', url, headers: { Range: 'bytes=0-2047' }, timeout: 15000, onload: (r) => resolve(r.responseText || ''), onerror: () => viaFetch().then(resolve, reject), ontimeout: () => reject(new Error('timeout')) }); }
      catch { viaFetch().then(resolve, reject); }
    });
  }
  let remoteBusy = 0;
  // 설정 맨 아래 버전 옆 「업데이트」 버튼용: 알림·반짝임과는 따로 (설정 열 때만 조용히 확인)
  let footVer = '', footAt = 0;
  async function checkFootVer() {
    if (Date.now() - footAt < 10 * 60000) return;
    footAt = Date.now();
    try {
      const m = (await fetchHead(`${UPDATE_URL}?t=${Date.now()}`)).match(/@version\s+([\d.]+)/);
      if (m && m[1] !== footVer) { footVer = m[1]; if (newerThan(footVer, VERSION)) refreshTools(); }
    } catch {}
  }
  async function checkRemote(force) {
    const r = state.remote || {};
    if (Date.now() - remoteBusy < 20000 || (!force && Date.now() - (r.at || 0) < 10 * 60000)) return applyRemote();
    remoteBusy = Date.now();
    try {
      const head = await fetchHead(`${UPDATE_URL}?t=${Date.now()}`);
      const m = head.match(/@version\s+([\d.]+)/);
      if (m) { state.remote = { ...r, ver: m[1], at: Date.now() }; await sset(KEY_REMOTE, state.remote); }
    } catch {} finally { remoteBusy = 0; }
    return applyRemote();
  }
  function applyRemote() {
    const v = state.remote && state.remote.ver;
    const was = state.newVer;
    state.newVer = v && newerThan(v, VERSION) ? v : '';
    if (was !== state.newVer) { updateDot(); render(); }
    const rr = state.remote || {};
    if (state.newVer && rr.toasted !== state.newVer && rr.dismissed !== state.newVer) { // 🔔 새 버전마다 한 번만 토스트
      state.remote = { ...rr, toasted: state.newVer }; sset(KEY_REMOTE, state.remote);
      toast(`⬆️ 치매 노트 새 버전 v${state.newVer}`, { label: '업데이트하기', fn: openUpdate }, 10000);
    }
    return state.newVer;
  }
  // 「업데이트하기」: 스크립트 주소를 열면 템퍼몽키가 업데이트 창을 띄움 (아이폰 Userscripts 는 주소창 옆 확장 버튼 → 설치)
  function openUpdate() {
    const w = window.open(UPDATE_URL, '_blank', 'noopener');
    if (!w) location.href = UPDATE_URL;
    toast('템퍼몽키 창에서 「업데이트」를 누르고, 이 페이지를 새로고침하면 끝이에요', null, 6000);
  }

  /* ---------- ☑️ 날짜 지난 할 일 저절로 체크 · 2턴 뒤 완료됨으로 ---------- */
  const AUTO_KEEP = 2; // 체크된 뒤 몇 턴 동안 그 자리에 가운뎃줄로 보여줄지
  const autoFresh = (i) => i.done && i.autoDone && (i.autoTurns || 0) < AUTO_KEEP;
  function autoCheck(room) { // 이야기 날짜(상태창, 없으면 실제 날짜)가 할 일 날짜를 넘으면 체크
    const today = todayOf(room);
    let n = 0;
    for (const i of state.items) {
      if (i.room !== room || i.done || i.autoSkip || i.manual || !i.date || i.date >= today) continue; // 직접 쓴 건 내가 체크할 때까지 그대로
      i.done = true; i.autoDone = true; i.autoTurns = 0; i.updatedAt = Date.now(); n++;
    }
    return n;
  }
  function turnPassed(room) { // 한 턴 지남 → 가운뎃줄 할 일의 남은 턴 줄이기
    let n = 0;
    for (const i of state.items) if (i.room === room && autoFresh(i)) { i.autoTurns = (i.autoTurns || 0) + 1; n++; }
    return n;
  }
  // 턴이 지났는지: 상태창 줄이 바뀌면 한 턴. 상태창 없는 방은 내가 메시지를 보내면 한 턴
  function statusSig() { const b = latestStatus(); return b ? b.text : ''; } // 지금 턴의 상태창 (가장 늦은 시각)
  async function tickTurn(bySend) {
    const room = roomKey();
    let ticked = false;
    if (bySend) ticked = !state.storyByRoom[room]; // 상태창 있는 방은 상태창으로만 셈
    else {
      const sig = statusSig();
      const old = state.turnSig[room] || '';
      const at = (x) => { const st = x && storyIn(x); return st ? st.date + ' ' + (st.time || '') : ''; };
      if (sig && sig !== old && !(old && at(sig) && at(old) && at(sig) < at(old))) { // 위로 스크롤해서 보이는 옛 상태창은 무시
        ticked = !!old && !sig.startsWith(old) && !old.startsWith(sig); // 글자가 나오는 중이던 상태창이 마저 나온 건 같은 턴
        state.turnSig[room] = sig; sset(KEY_TURN, state.turnSig);
      }
    }
    const a = ticked ? turnPassed(room) : 0;
    const b = autoCheck(room);
    if (a || b) { await persist(); if (!state.editingId) render(); updateBadge(); }
  }

  /* ---------- 🤖 AI한테 알려주기: 남은 약속·미션을 입력창에 ---------- */
  const upcomingOf = (room) => { const t = todayOf(room); return state.items.filter((i) => i.room === room && !i.done && (!i.date || i.date >= t)).sort(byWhen); };
  const reminderText = (list) => '(기억: ' + list.map((i) => `${i.date ? (i.date.slice(0, 4) !== todayOf(i.room).slice(0, 4) ? i.date.slice(0, 4) + '.' : '') + fmtDateShort(i.date, i.dowOff) + ' ' : ''}${i.time ? fmtTime(i.time) + ' ' : ''}${i.summary || autoSummary(i)}`).join(' / ') + ')';
  function insertToInput(text) {
    const f = findInput(); if (!f) return false;
    const n = f.n;
    try {
      if (n.tagName === 'TEXTAREA') {
        const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        set.call(n, (n.value.trim() ? n.value + '\n' : '') + text);
        n.dispatchEvent(new Event('input', { bubbles: true }));
        n.focus();
        return true;
      }
      n.focus();
      const r = document.createRange(); r.selectNodeContents(n); r.collapse(false);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      if (n.textContent.trim()) document.execCommand('insertText', false, ' ');
      return document.execCommand('insertText', false, text);
    } catch { return false; }
  }
  async function remind(list) {
    if (!list.length) { toast('알려줄 약속·미션이 없어요'); return; }
    const text = reminderText(list.slice(0, 8));
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    if (isMobile()) toggle(false);
    const put = insertToInput(text);
    toast(put ? '입력창에 넣었어요 · 보내기 전에 확인하세요' : copied ? '복사했어요 · 입력창에 붙여넣으세요' : '입력창을 못 찾았어요');
  }

  /* ---------- 💾 백업·옮기기 ---------- */
  const BK_START = '-----치매노트 백업 시작-----', BK_END = '-----치매노트 백업 끝-----';
  const backupJSON = () => JSON.stringify({ app: 'chimae-note', v: 1, version: VERSION, exportedAt: new Date().toISOString(),
    items: state.items, storyByRoom: state.storyByRoom, meByRoom: state.meByRoom, dismissed: state.dismissed, deleted: state.deleted });
  function readableTxt() {
    const byRoom = {};
    for (const i of state.items) (byRoom[i.room] = byRoom[i.room] || []).push(i);
    const out = [`📧 치매 노트 백업 · ${new Date().toLocaleString('ko-KR')}`, ''];
    for (const [room, list] of Object.entries(byRoom)) {
      out.push(`💬 ${list[0].roomTitle || room}`);
      for (const i of list.slice().sort(byWhen)) out.push(`${i.done ? '☑' : '☐'} ${(CATS[i.cat] || CATS.meet).icon} ${i.date ? fmtDateFull(i.date, i.dowOff) : '날짜 미정'}${i.time ? ' ' + fmtTime(i.time) : ''} · ${i.summary || autoSummary(i)}${i.memo ? ' 📝 ' + i.memo : ''}`);
      out.push('');
    }
    out.push('↓ 아래는 다시 불러올 때 쓰는 부분이에요. 지우지 마세요.', BK_START, backupJSON(), BK_END);
    return out.join('\n');
  }
  const backupName = (ext) => { const d = new Date(); return `치매노트-백업-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.${ext}`; };
  function downloadFile(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    toast(`${name} 받았어요`);
  }
  const canShareFiles = () => { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.json', { type: 'application/json' })] }); } catch { return false; } };
  async function shareFile(name, text, type) {
    try { await navigator.share({ files: [new File([text], name, { type })], title: '치매 노트 백업' }); }
    catch (e) { if (e && e.name !== 'AbortError') downloadFile(name, text, type); }
  }
  function parseBackup(text) {
    let t = String(text || '').trim();
    const a = t.indexOf(BK_START), b = t.indexOf(BK_END);
    if (a >= 0 && b > a) t = t.slice(a + BK_START.length, b).trim();
    const d = JSON.parse(t);
    if (!d || d.app !== 'chimae-note' || !Array.isArray(d.items)) throw new Error('not a backup');
    return d;
  }
  // 합치기: 지금 것은 그대로 두고, 백업에만 있는 것과 더 최근에 고친 것만 들어옴. 다른 기기에서 뺀 건 여기서도 뺌
  async function mergeBackup(d) {
    for (const [id, t] of Object.entries(d.deleted || {})) if (!(state.deleted[id] >= t)) state.deleted[id] = t;
    const byId = new Map(state.items.map((i) => [i.id, i]));
    const keyIn = (i) => i.room + '|' + (i.srcKey || keyOf(i));
    const look = (i) => JSON.stringify([i.cat, i.date, i.time, i.place, i.who, i.summary, i.memo, !!i.done]); // 내용이 같으면 안 바꿈
    const byKey = new Map(state.items.map((i) => [keyIn(i), i])); // 폰·PC가 같은 대화에서 따로 찾은 같은 약속
    let added = 0, newer = 0;
    const take = [];
    for (const it of d.items) {
      if (!it || !it.id || !CATS[it.cat] || !it.room || state.deleted[it.id]) continue;
      const cur = byId.get(it.id) || byKey.get(keyIn(it));
      if (!cur) { take.push([null, it]); added++; byKey.set(keyIn(it), it); continue; }
      if (cur === it) continue;
      if (look(it) !== look(cur) && (it.updatedAt || 0) > (cur.updatedAt || cur.createdAt || 0)) { take.push([cur.id, it]); newer++; }
      else if (cur.id !== it.id && it.id < cur.id) { byId.delete(cur.id); cur.id = it.id; byId.set(cur.id, cur); } // 같은 약속은 같은 이름표로 (기기끼리 계속 바꿔 쓰지 않게)
    }
    for (const [oldId, it] of take) {
      delete it.isNew;
      if (oldId) { byId.delete(oldId); if (oldId < it.id) it.id = oldId; }
      byId.set(it.id, it);
    }
    for (const [room, keys] of Object.entries(d.dismissed || {})) state.dismissed[room] = [...new Set([...(state.dismissed[room] || []), ...keys])];
    for (const [room, v] of Object.entries(d.meByRoom || {})) if (v && !state.meByRoom[room]) state.meByRoom[room] = v;
    for (const [room, v] of Object.entries(d.storyByRoom || {})) if (v && !state.storyByRoom[room]) state.storyByRoom[room] = v;
    const all = [...byId.values()];
    state.items = all.filter((i) => !state.deleted[i.id] && !(i.srcKey && !i.manual && !i.edited && (state.dismissed[i.room] || []).includes(i.srcKey)));
    const gone = all.length - state.items.length;
    if (added || newer || gone) await persist();
    await sset(KEY_DEL, state.deleted); await sset(KEY_DISMISS, state.dismissed); await sset(KEY_ME, state.meByRoom); await sset(KEY_STORY, state.storyByRoom);
    return { added, newer, gone };
  }
  async function importBackup(text) {
    let d;
    try { d = parseBackup(text); } catch { toast('치매 노트 백업 파일이 아니에요'); return false; }
    const r = await mergeBackup(d);
    toast(r.added || r.newer || r.gone ? `합쳤어요 · 새로 ${r.added}개${r.newer ? `, 고친 것 ${r.newer}개` : ''}` : '이미 다 들어 있어요');
    return true;
  }
  function saveFile() {
    const name = backupName('txt'), text = readableTxt();
    if (isMobile() && canShareFiles()) shareFile(name, text, 'text/plain'); else downloadFile(name, text, 'text/plain');
  }

  /* ---------- ☁️ 구글 드라이브: 내 구글 계정의 작은 스크립트를 거쳐 내 드라이브에 파일 하나로 ---------- */
  const GAS_CODE = [
    '// 📧 치매 노트 구글 드라이브 저장소 — script.google.com 에서 [새 프로젝트]를 만들고 원래 있던 글을 지운 뒤 이 글을 통째로 붙여 넣으세요.',
    '// (예전 버전을 쓰고 있었다면: 같은 프로젝트에 이 글로 바꿔 붙여 넣고 저장 → [배포] → [배포 관리] → 연필 → 버전: 새 버전 → [배포]. 주소는 그대로예요)',
    '// 1) 아래 SECRET 을 나만 아는 비밀번호로 바꾸고 저장 (Ctrl+S). 다른 줄은 그대로 두세요',
    '// 2) 오른쪽 위 [배포] → [새 배포] → 톱니바퀴에서 유형: 웹 앱 → 다음 사용자로 실행: 나 → 액세스 권한: 모든 사용자 → [배포]',
    '//    (처음엔 구글이 권한을 물어요: 계정 선택 → 고급 → 이동 → 허용. 내 드라이브에 백업 파일을 만들려는 거예요)',
    '// 3) 나온 웹 앱 URL(…/exec)과 SECRET 을 치매 노트 ⚙️ 설정 → ☁️ 구글 드라이브 칸에 넣고 [연결하기]',
    "// 내 드라이브에 '치매노트-백업.json' 파일 하나만 만들어요. 조아메모리 스크립트와는 따로예요",
    "const SECRET = '여기를-비밀번호로-바꾸세요';",
    "const FILE_NAME = '치매노트-백업.json';",
    'function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }',
    "function doGet() { return out_({ ok: true, app: 'chimae-note', v: 2 }); }",
    'function doPost(e) {',
    "  let b; try { b = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out_({ ok: false, error: 'bad-request' }); }",
    "  if (String(b.secret || '').trim() !== String(SECRET).trim()) return out_({ ok: false, error: 'wrong-secret' });",
    '  const lock = LockService.getScriptLock();',
    '  lock.waitLock(15000);',
    '  try {',
    "    const found = DriveApp.searchFiles(\"title = '\" + FILE_NAME + \"' and trashed = false\");",
    '    const file = found.hasNext() ? found.next() : null;',
    "    if (b.action === 'ping') return out_({ ok: true, app: 'chimae-note', v: 2, hasFile: !!file });",
    "    if (b.action === 'load') return out_({ ok: true, data: file ? file.getBlob().getDataAsString('UTF-8') : '' });",
    "    if (b.action === 'save') {",
    "      const text = String(b.data || '');",
    "      if (text.indexOf('\"app\":\"chimae-note\"') < 0) return out_({ ok: false, error: 'bad-data' });",
    '      if (file) file.setContent(text); else DriveApp.createFile(FILE_NAME, text, MimeType.PLAIN_TEXT);',
    '      return out_({ ok: true });',
    '    }',
    "    return out_({ ok: false, error: 'unknown-action' });",
    '  } finally { lock.releaseLock(); }',
    '}',
    '',
  ].join('\n');
  const RE_GAS = /^https:\/\/script\.google\.com\/(?:a\/[^/]+\/)?macros\/s\/[\w-]+\/exec\/?$/;
  const saveDrive = () => ssetPriv(KEY_DRIVE, state.drive);
  function gasCall(body, cfg = state.drive) {
    const payload = JSON.stringify({ ...body, secret: cfg.secret });
    const viaFetch = () => fetch(cfg.url, { method: 'POST', body: payload, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' })
      .then((r) => r.text()).then((t) => { try { return JSON.parse(t); } catch { throw new Error('bad-response'); } });
    const gx = (typeof GM !== 'undefined' && GM.xmlHttpRequest) || (typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest : null);
    if (!gx) return viaFetch().catch((e) => { throw e.message === 'bad-response' ? e : new Error('network'); });
    return new Promise((resolve, reject) => {
      try {
        gx({ method: 'POST', url: cfg.url, data: payload, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, timeout: 25000,
          onload: (r) => { try { resolve(JSON.parse(r.responseText)); } catch { reject(new Error('bad-response')); } },
          onerror: () => viaFetch().then(resolve, () => reject(new Error('network'))),
          ontimeout: () => reject(new Error('timeout')) });
      } catch { viaFetch().then(resolve, () => reject(new Error('network'))); }
    });
  }
  function driveErrMsg(e) {
    const m = String((e && e.message) || e || '');
    if (m === 'wrong-secret') return '비밀번호가 안 맞아요. 구글 스크립트 SECRET 따옴표 안 글자와 똑같이 넣어주세요. 스크립트를 고쳤다면 [배포 관리] → 연필 → 새 버전으로 다시 배포해야 바뀌어요. 조아메모리 주소를 넣은 건 아닌지도 봐주세요.';
    if (m === 'secret-not-set') return '구글 스크립트 비밀번호를 아직 안 고쳤어요. ⚙️ 설정에서 스크립트 글을 새로 복사해 붙여 넣고, SECRET 만 바꾼 뒤 새 버전으로 배포해 주세요.';
    if (m === 'bad-response') return '구글 쪽 답을 못 읽었어요. 배포할 때 누가 쓸 수 있는지를 「모든 사용자」로 골랐는지 봐주세요.';
    if (m === 'network' || m === 'timeout') return '연결이 안 돼요. 인터넷이나 웹 앱 주소를 확인해 주세요.';
    return `드라이브 연결에 문제가 있어요 (${m})`;
  }
  const sigOf = (items, del) => items.map((i) => `${i.id}:${i.updatedAt || i.createdAt || 0}${i.done ? 'd' : ''}`).sort().join(',') + '|' + Object.keys(del || {}).sort().join(',');
  let driveChain = Promise.resolve(), syncing = false, pushTimer = 0;
  // 받아서 합치고 → 내 쪽에 더 있는 게 있으면 올림
  function driveSync(manual, forcePush) {
    if (!state.drive) return Promise.resolve(null);
    const run = driveChain.then(async () => {
      if (!state.drive) return null;
      state.driveBusy = true; refreshTools();
      syncing = true;
      try {
        const res = await gasCall({ action: 'load' });
        if (!res || !res.ok) throw new Error((res && res.error) || 'fail');
        let r = { added: 0, newer: 0, gone: 0 }, remote = '';
        if (res.data) { const d = parseBackup(res.data); r = await mergeBackup(d); remote = sigOf(d.items, d.deleted); }
        let pushed = false;
        if (forcePush || sigOf(state.items, state.deleted) !== remote) {
          const w = await gasCall({ action: 'save', data: backupJSON() });
          if (!w || !w.ok) throw new Error((w && w.error) || 'fail');
          pushed = true;
        }
        state.drive.last = Date.now(); state.drive.err = ''; await saveDrive();
        if (r.added || r.newer || r.gone) render();
        if (manual) toast(r.added || r.newer || r.gone ? `☁️ 맞췄어요 · 새로 ${r.added}개${r.newer ? ` · 고친 것 ${r.newer}개` : ''}${r.gone ? ` · 뺀 것 ${r.gone}개` : ''}` : pushed ? '☁️ 드라이브에 올렸어요' : '☁️ 이미 똑같아요');
        return { ...r, pushed };
      } catch (e) {
        if (state.drive) { state.drive.err = driveErrMsg(e); await saveDrive(); }
        if (manual) toast('☁️ ' + driveErrMsg(e), null, 5000);
        return null;
      } finally { syncing = false; state.driveBusy = false; refreshTools(); }
    });
    driveChain = run.catch(() => {});
    return run;
  }
  function schedulePush() { // 바뀌고 8초 조용하면 올림
    if (syncing || !state.drive || !state.drive.auto) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { pushTimer = 0; driveSync(false); }, 8000);
  }
  function refreshTools() { if (state.open && state.view === 'tools') render(); }
  async function driveConnect(url, secret) {
    url = String(url || '').trim(); secret = String(secret || '').trim();
    if (!RE_GAS.test(url)) { toast('웹 앱 주소는 https://script.google.com/macros/s/…/exec 모양이에요', null, 4000); return false; }
    if (!secret) { toast('비밀번호를 넣어주세요'); return false; }
    if (secret === '여기를-비밀번호로-바꾸세요') { toast('구글 스크립트 SECRET 을 나만 아는 비밀번호로 바꾸고, 그 비밀번호를 넣어주세요', null, 4500); return false; }
    const cfg = { url, secret, auto: state.drive ? state.drive.auto !== false : true, last: 0, err: '' };
    try {
      const r = await gasCall({ action: 'ping' }, cfg);
      if (!r || !r.ok) throw new Error((r && r.error) || 'fail');
    } catch (e) { toast('☁️ ' + driveErrMsg(e), null, 5000); return false; }
    state.drive = cfg; state.driveEdit = false; await saveDrive();
    const res = await driveSync(false, true);
    toast(res ? `☁️ 연결됐어요${res.added ? ` · 드라이브에서 ${res.added}개 가져왔어요` : ''}` : '☁️ 연결은 됐는데 맞추다가 문제가 생겼어요', null, 3500);
    return true;
  }
  async function driveTest() {
    try { const r = await gasCall({ action: 'ping' }); if (!r || !r.ok) throw new Error((r && r.error) || 'fail'); state.drive.err = ''; await saveDrive(); toast(r.hasFile ? '☁️ 연결 잘 돼요 · 드라이브에 백업 파일이 있어요' : '☁️ 연결 잘 돼요 · 아직 백업 파일은 없어요'); }
    catch (e) { state.drive.err = driveErrMsg(e); await saveDrive(); toast('☁️ ' + state.drive.err, null, 5000); }
    render();
  }
  async function copyGas() {
    try { await navigator.clipboard.writeText(GAS_CODE); toast('스크립트 글을 복사했어요 · 2번으로 가세요', null, 3500); }
    catch { downloadFile('치매노트-구글스크립트.txt', GAS_CODE, 'text/plain'); }
  }
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; };

  const picker = el('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', hidden: true });
  picker.addEventListener('change', async () => {
    const f = picker.files && picker.files[0]; picker.value = '';
    if (!f) return;
    if (await importBackup(await f.text())) { state.view = 'list'; render(); }
  });

  /* ---------- 대화에서 찾아서 바로 할 일에 넣기 ---------- */
  let collecting = Promise.resolve();
  function collect(manual, quiet, live = true) { // 한 번에 하나씩
    const run = collecting.then(() => collectNow(manual, quiet, live));
    collecting = run.catch(() => {});
    return run;
  }
  // 채팅방인지: 채팅 입력칸이 있는 화면만 (충전·이벤트·캐릭터 소개 화면의 글은 안 읽음)
  const isChatPage = () => [...document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""]')]
    .some((n) => !host.contains(n) && n.getClientRects().length && !n.closest('[role="dialog"]'));
  async function collectNow(manual, quiet, live = true) { // live: 방금 진행된 턴에서 찾은 것 (아니면 조용히 넣기만)
    const room = roomKey();
    if (!isChatPage()) { // 채팅방이 아니면 안 찾고, 예전에 잘못 찾은 것도 정리
      if (!state.chatRooms[room] && performance.now() > 8000) {
        const n0 = state.items.length;
        state.items = state.items.filter((i) => i.room !== room || i.manual || i.edited);
        if (state.items.length !== n0) { await persist(); if (!state.editingId) render(); }
      }
      state.candidates = [];
      if (manual) toast('채팅방에서만 찾아요');
      return 0;
    }
    if (!state.chatRooms[room]) { state.chatRooms[room] = 1; sset(KEY_CHATROOMS, state.chatRooms); }
    scan(manual);
    const known = new Set([...state.items.filter((i) => i.room === room).map((i) => i.srcKey || keyOf(i)), ...(state.dismissed[room] || [])]);
    // 처음 훑기면 다 받고, 그 뒤엔 새 턴에서 나온 것만 (「다시 찾기」는 전체)
    const g = !manual && scanGuard && scanGuard.room === room ? scanGuard : null;
    const ai = g && g.anchor ? lastLines.lastIndexOf(g.anchor) : -1;
    const isFresh = (c) => {
      if (!g) return true;
      if (c._at && g.since) return c._at >= g.since; // 상태창 있는 방: 처음 본 마지막 턴보다 앞선 턴이면 옛 대화
      if (chatReversed) return live; // 상태창 없고 거꾸로 쌓이는 화면: 플레이 중일 때만
      return ai >= 0 && c._li > ai; // 상태창 없는 방: 지난번 마지막 줄 뒤에 새로 생긴 줄만
    };
    const before = state.items.length;
    const still = new Set(state.candidates.map(srcKeyOf)); // 지금 규칙으로도 찾아지는 건 그대로
    state.items = state.items.filter((i) => {
      if (i.room !== room || !i.srcKey || i.edited || i.manual) return true;
      if (i.cat === 'meet') { const t = nk(i.text); return still.has(i.srcKey) || !state.byes.some((r) => r.length >= 3 && t.endsWith(r)); }
      if (i.cat !== 'mission') return true;
      if (isHeading(i.text || '') || isHeading(i.summary || '')) return false; // 미션 제목·안내 줄이 잘못 저장된 것
      if (still.has(i.srcKey)) return true; // 지금 규칙으로도 찾아지는 건 그대로 (같은 문장이 다른 데서 걸러져도 안 지움)
      const core = nk(missionCore(i.text || i.summary || ''));
      return !(core.length >= 6 && state.rejected.some((r) => r.includes(core)));
    });
    const cleaned = before - state.items.length;
    if (cleaned) { await persist(); if (!quiet) toast(`잘못 찾은 것 ${cleaned}개를 뺐어요`); }
    let n = 0;
    for (const c of state.candidates.slice().reverse()) { // 오래된 대화부터
      const k = srcKeyOf(c);
      if (known.has(k) || known.has(keyOf(c))) continue; // 이미 있거나, 내가 뺀 것
      if (!isFresh(c)) continue; // 위로 스크롤해서 불러온 옛 대화
      known.add(k);
      const it = { id: uid(), memo: '', done: false, room, roomTitle: roomTitle(), createdAt: Date.now() + n, ...c, srcKey: k };
      delete it._at; delete it._li;
      if (live || !quiet) it.isNew = true;
      state.items.push(it);
      n++;
    }
    if (n) await persist();
    // 기준 잡기: 처음 훑을 땐 그때 가장 늦은 상태창 시각, 매번 마지막 줄 위치
    const lst = latestStatus(), lastLine = lastLines[lastLines.length - 1] || '';
    if (!scanGuard || scanGuard.room !== room) scanGuard = { room, since: lst && lst.st ? `${lst.st.date} ${lst.st.time || ''}`.trim() : '', anchor: lastLine };
    else if (!manual && (ai >= 0 || !scanGuard.anchor)) scanGuard.anchor = lastLine; // 옛 대화만 불러온 땐 기준을 안 옮김
    if (n && quiet && live && !state.open) { state.unread[room] = (state.unread[room] || 0) + n; await sset(KEY_UNREAD, state.unread); }
    if (n && !quiet) toast(`대화에서 ${n}개 찾아서 넣었어요 📧`);
    else if (manual) toast('새로 찾은 건 없어요');
    return n;
  }

  async function clearOtherRooms(others, rooms) {
    if (!confirm(`다른 ${rooms}개 방의 할 일 ${others.length}개를 지울까요?\n직접 쓴 할 일도 같이 지워지고, 되돌릴 수 없어요.\n지금 이 방 할 일은 그대로예요.`)) return;
    const ids = new Set(others.map((i) => i.id)), now = Date.now();
    state.items = state.items.filter((i) => !ids.has(i.id));
    for (const id of ids) state.deleted[id] = now; // 폰·PC 맞출 때 다른 기기에서도 빠지게
    await sset(KEY_DEL, state.deleted); await persist();
    render(); toast(`다른 방 할 일 ${others.length}개를 지웠어요`);
  }

  async function removeItem(it) {
    const room = it.room, k = it.srcKey || keyOf(it);
    state.items = state.items.filter((x) => x.id !== it.id);
    (state.dismissed[room] = state.dismissed[room] || []).push(k); // 다시 찾아도 안 들어오게
    state.deleted[it.id] = Date.now(); sset(KEY_DEL, state.deleted); // 폰·PC 맞출 때 다른 기기에서도 빠지게
    await persist(); await sset(KEY_DISMISS, state.dismissed);
    render();
    toast('뺐어요', { label: '되돌리기', fn: async () => {
      state.items.push(it);
      delete state.deleted[it.id]; sset(KEY_DEL, state.deleted);
      state.dismissed[room] = (state.dismissed[room] || []).filter((x) => x !== k);
      await persist(); await sset(KEY_DISMISS, state.dismissed);
      render();
    } });
  }

  /* ---------- 렌더 ---------- */
  // 할 일 쓰는 동안 맨 위 손잡이: 누르거나 위로 끌면 크게, 아래로 끌면 다시 작게
  let lastEditing = null;
  function growBar() {
    const b = el('button', { class: 'growbar', type: 'button', 'aria-label': state.formTall ? '작게 보기' : '크게 보기' },
      el('span', { class: 'gb-b' }, state.formTall ? '﹀ 내려서 작게 (로그 보면서 쓰기)' : '︿ 눌러서·올려서 크게'),
      el('span', { class: 'gb-t' }, state.formTall ? '︿ 올려서 작게 (로그 보면서 쓰기)' : '﹀ 눌러서·내려서 크게'));
    let y0 = null, moved = false;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); y0 = e.clientY; moved = false; try { b.setPointerCapture(e.pointerId); } catch {} }); // 눌러도 키보드가 안 내려가게
    b.addEventListener('pointermove', (e) => {
      if (y0 == null) return;
      const dy = e.clientY - y0;
      if (Math.abs(dy) > 24) { moved = true; const tall = panel.classList.contains('attop') ? dy > 0 : dy < 0; /* 위에 붙었을 땐 아래로 끌면 커짐 */ y0 = null; if (tall !== !!state.formTall) { state.formTall = tall; render(); } }
    });
    b.addEventListener('pointerup', () => { y0 = null; });
    b.addEventListener('click', (e) => { e.stopPropagation(); if (moved) return; state.formTall = !state.formTall; render(); });
    return b;
  }
  function render() {
    updateBadge();
    if (panel.hidden) return;
    if (state.view === 'tools' && shadow.activeElement && shadow.activeElement.matches('input')) return; // 주소 치는 중엔 안 다시 그림
    const keep = panel.querySelector('.body')?.scrollTop || 0, keepView = state.view;
    const fta = shadow.activeElement && shadow.activeElement.matches('textarea.note') ? [shadow.activeElement.selectionStart, shadow.activeElement.selectionEnd] : null; // 쓰는 중에 다시 그려져도 커서 그대로
    const st = state.storyByRoom[roomKey()];
    const formOn = !!state.editingId && state.view === 'list';
    if (state.editingId !== lastEditing) { state.formTall = false; lastEditing = state.editingId; }
    panel.classList.toggle('formmode', formOn);
    panel.classList.toggle('ftight', formOn && !state.formTall);
    panel.replaceChildren(...[
      el('div', { class: 'grip' }),
      formOn && growBar(),
      el('div', { class: 'head' },
        state.view === 'list'
          ? el('div', { class: 'title' }, '📧 치매 노트', el('button', { class: 'qbtn', title: '도움말', 'aria-label': '도움말', onclick: () => { state.view = 'help'; render(); } }, '?'))
          : el('div', { class: 'title' }, el('button', { class: 'back', 'aria-label': '뒤로', onclick: () => { state.view = 'list'; render(); } }, '‹'), state.view === 'tools' ? '설정' : '치매 노트 쓰는 법'),
        state.view === 'list' && el('button', { class: 'gear', title: '설정', 'aria-label': '설정', onclick: () => { state.view = 'tools'; render(); } }, '⚙️'),
        el('button', { class: 'x', 'aria-label': '닫기', onclick: (e) => { e.stopPropagation(); toggle(false); } }, '×'),
      ),
      state.view === 'list' && el('div', { class: 'info' },
        el('span', { class: 'st', title: st ? `이야기 속 오늘: ${fmtDateFull(st.date, st.off)} ${st.time || ''} ${st.loc || ''}` : '상태창 날짜가 없어서 실제 날짜 기준' },
          '📧 약속 날이 되면 창에서 알림이 켜져요'),
        el('button', { class: 'me', title: '내 캐릭터 이름 (눌러서 고치기)', onclick: async () => {
        const v = prompt('내 캐릭터 이름 (여러 개면 쉼표로)\n예) 홍길동, 길동\n비워두면 대화에서 자동으로 찾아요', meRaw());
        if (v == null) return;
        state.meByRoom[roomKey()] = v.trim(); await sset(KEY_ME, state.meByRoom);
        render();
      } }, `🙋 ${meRaw() || '내 캐릭터 이름 넣기'}${state.meByRoom[roomKey()] || !meRaw() ? '' : ' (자동)'} ✏️`)),
      state.newVer && !(state.remote && state.remote.dismissed === state.newVer) && state.view === 'list' && el('div', { class: 'notice up' },
        el('div', { class: 'nh' },
          el('b', {}, `⬆️ 새 버전 v${state.newVer} 이 나왔어요`, el('small', {}, ` (지금 v${VERSION})`)),
          el('button', { class: 'upbtn', onclick: (e) => { e.stopPropagation(); openUpdate(); } }, '업데이트하기'),
          el('button', { class: 'nx', 'aria-label': '이 버전 알림 숨기기', onclick: async (e) => { e.stopPropagation(); state.remote = { ...state.remote, dismissed: state.newVer }; await sset(KEY_REMOTE, state.remote); updateDot(); render(); } }, '×'))),
      state.updated && state.view === 'list' && el('div', { class: 'notice' },
        el('div', { class: 'nh', onclick: () => { state.noticeOpen = !state.noticeOpen; render(); } },
          el('b', {}, `🎉 v${VERSION} 업데이트 · 새 기능 ${state.noticeOpen ? '▾' : '▸'}`),
          el('button', { class: 'nx', 'aria-label': '알림 닫기', onclick: (e) => { e.stopPropagation(); state.updated = ''; sset(KEY_SEENVER, VERSION); updateDot(); render(); } }, '×')),
        state.noticeOpen && el('ul', {}, ...WHATS_NEW.split(' · ').map((t) => el('li', {}, t)))),
      state.view === 'list' && filterRow(),
      el('div', { class: 'body' }),
      state.view === 'list' && el('div', { class: 'foot' },
        el('button', { title: '대화 전체를 처음부터 다시 훑어요', onclick: async () => { await collect(true); render(); toast('대화 전체를 다시 훑었어요'); } }, '🔄 다시 찾기'),
        el('button', { onclick: () => { state.editingId = 'new'; state.draft = null; render(); } }, '＋ 직접 추가'),
        el('button', { title: '남은 약속·미션을 채팅 입력창에 넣어요', onclick: () => remind(upcomingOf(roomKey())) }, '🤖 AI한테 알려주기')),
    ].filter(Boolean));
    const body = panel.querySelector('.body');
    panel.classList.toggle('alt', state.view !== 'list');
    if (state.view === 'tools') renderTools(body); else if (state.view === 'help') renderHelp(body); else renderTodo(body);
    if (keepView === state.view && keep) body.scrollTop = keep;
    placePanel();
    if (fta) { const t = panel.querySelector('textarea.note'); if (t) { t.focus({ preventScroll: true }); try { t.setSelectionRange(...fta); } catch {} } }
    if (formOn && formJustOpened !== state.editingId) { formJustOpened = state.editingId; body.querySelector('.form')?.scrollIntoView({ block: 'start' }); const t = body.querySelector('textarea.note'); if (t && state.editingId === 'new' && !t.value) t.focus({ preventScroll: true }); } // 직접 추가: 바로 쓰기
    if (!formOn) formJustOpened = null;
  }
  let formJustOpened = null;

  // 분류 + 👤 캐릭터를 옆으로 넘기는 한 줄로
  function filterRow() {
    const who = whoPills();
    const row = el('div', { class: 'filters', onscroll: () => fade(row) });
    const fade = (r) => r.classList.toggle('more-r', r.scrollLeft + r.clientWidth < r.scrollWidth - 4); // 옆으로 더 있으면 끝을 흐리게
    requestAnimationFrame(() => fade(row));
    row.append(
      el('button', { class: 'pill' + (state.cat === 'all' ? ' on' : ''), onclick: () => { state.cat = 'all'; render(); } }, '전체'),
      ...Object.entries(CATS).map(([k, c]) => el('button', { class: 'pill' + (state.cat === k ? ' on' : ''), onclick: () => { state.cat = k; render(); } }, `${c.icon} ${c.name}`)),
      ...[who && el('span', { class: 'sep' }), ...(who || [])].filter(Boolean));
    return row;
  }
  // 👤 캐릭터별 보기: 할 일에 나오는 캐릭터가 2명 이상이면
  function whoPills() {
    let list = state.items.filter((i) => i.room === roomKey());
    if (state.cat !== 'all') list = list.filter((i) => i.cat === state.cat);
    const whos = [...new Set(list.filter((i) => !i.done && i.who).map((i) => i.who))];
    if (whos.length < 2) { state.who = ''; return null; }
    if (state.who && !whos.includes(state.who)) state.who = '';
    return [el('button', { class: 'pill' + (!state.who ? ' on' : ''), onclick: () => { state.who = ''; render(); } }, '👤 모두'),
      ...whos.map((w) => el('button', { class: 'pill' + (state.who === w ? ' on' : ''), onclick: () => { state.who = w; render(); } }, w))];
  }

  // ⚙️ 설정 화면
  function renderTools(body) {
    const dv = state.drive;
    const urlIn = el('input', { class: 'inp', type: 'url', inputmode: 'url', placeholder: 'https://script.google.com/macros/s/…/exec', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' });
    const pwIn = el('input', { class: 'inp', type: 'password', placeholder: '구글 스크립트에 적은 비밀번호', autocomplete: 'off' });
    urlIn.value = (dv && dv.url) || ''; pwIn.value = (dv && dv.secret) || '';
    const connectBtn = el('button', { class: 'btn pri', onclick: async () => { connectBtn.disabled = true; connectBtn.textContent = '확인하는 중…'; await driveConnect(urlIn.value, pwIn.value); connectBtn.disabled = false; render(); } }, dv ? '다시 연결' : '연결하기');
    const stat = !dv ? el('span', { class: 'stat off' }, el('i'), '연결 안 됨')
      : state.driveBusy ? el('span', { class: 'stat busy' }, el('i'), '맞추는 중…')
      : dv.err ? el('span', { class: 'stat bad' }, el('i'), '문제 있음')
      : el('span', { class: 'stat' }, el('i'), '연결됨');
    const card = (...kids) => el('div', { class: 'card' }, ...kids);
    const row = (title, sub, right) => el('div', { class: 'row' }, el('div', { class: 'lbl' }, el('b', {}, title), sub && el('small', {}, sub)), right);
    const lines = (...ls) => el('p', { class: 'cdesc lines' }, ...ls.filter(Boolean).map((t) => el('span', {}, t))); // 설명은 한 문장씩 한 줄로
    const more = (title, ...kids) => el('div', { class: 'msec' }, el('b', { class: 'mh' }, title), ...kids);
    const editing = state.driveEdit;
    body.append(el('div', { class: 'tools' },
      // 자주 쓰는 것: 화면 → 드라이브. 나머지(파일·업데이트·연결 정보)는 「더보기」에 접어 둠
      el('div', { class: 'trow' }, // 테마 [시스템·라이트·다크] (흰 상자 없이)
          el('b', {}, '테마'),
          el('span', { class: 'seg', role: 'radiogroup', 'aria-label': '테마' },
            ...[['system', '시스템'], ['light', '라이트'], ['dark', '다크']].map(([k, t]) => el('button', { class: state.theme === k ? 'on' : '', role: 'radio', 'aria-checked': String(state.theme === k),
              onclick: async () => { state.theme = k; await sset(KEY_THEME, k); applyTheme(); render(); } }, t)))),
      card(
        el('div', { class: 'ch' }, el('b', {}, '☁️ 폰·PC 드라이브 연동'), stat, dv && !editing && el('button', { class: 'tlink', onclick: driveTest }, '연결 확인')),
        lines('구글 드라이브로 폰과 PC의 할 일을 맞춰요.', '백업은 내 드라이브에만 저장돼요.'),
        dv && dv.err && el('div', { class: 'warn' }, dv.err),
        dv && !editing && el('div', { class: 'duo' },
          el('button', { class: 'btn pri', disabled: state.driveBusy, onclick: () => driveSync(true, true) }, '드라이브에 저장'),
          el('button', { class: 'btn sec', disabled: state.driveBusy, onclick: () => driveSync(true, false) }, '드라이브에서 받기')),
        dv && !editing && row('알아서 맞추기', dv.last ? `${ago(dv.last)} 맞춤` : '노트를 열면 받고, 바뀌면 저장해요',
          el('button', { class: 'sw' + (dv.auto !== false ? ' on' : ''), role: 'switch', 'aria-checked': String(dv.auto !== false), 'aria-label': '알아서 맞추기',
            onclick: async () => { dv.auto = dv.auto === false; await saveDrive(); render(); if (dv.auto) driveSync(false); } })),
        !dv && !editing && el('div', { class: 'duo one' }, el('button', { class: 'btn pri', onclick: () => { state.driveEdit = true; render(); } }, '연결하기')),
        editing && el('div', { class: 'stack' },
          el('label', { class: 'fld' }, el('span', {}, '웹 앱 주소'), urlIn),
          el('label', { class: 'fld' }, el('span', {}, '비밀번호'), pwIn),
          el('div', { class: 'btns' }, el('button', { class: 'btn sec', onclick: () => { state.driveEdit = false; render(); } }, '취소'), connectBtn),
          dv && el('button', { class: 'tlink danger', onclick: async () => {
            if (!confirm('구글 드라이브 연결을 끊을까요?\n드라이브에 있는 백업 파일은 그대로 남아요.')) return;
            state.drive = null; state.driveEdit = false; await ssetPriv(KEY_DRIVE, null); render(); toast('연결을 끊었어요');
          } }, '연결 끊기')),
        editing && !dv && el('details', { class: 'fold', open: true },
          el('summary', {}, '처음 연결하는 방법 (조아메모리랑 같은 방식)'),
          el('ol', { class: 'steps2' },
            el('li', {}, el('button', { class: 'ibtn', onclick: copyGas }, '구글 스크립트 복사'), ' 를 눌러요. 내 구글 드라이브에 백업을 받아 줄 작은 프로그램 글이 복사돼요(복사가 막히면 .txt 파일로 받아져요).'),
            el('li', {}, '컴퓨터나 폰 브라우저에서 ', el('b', {}, 'script.google.com'), ' 에 들어가 ', el('b', {}, '새 프로젝트'), '를 눌러요.'),
            el('li', {}, '원래 적혀 있던 글을 다 지우고, 복사한 글을 붙여 넣어요.'),
            el('li', {}, '글 안의 ', el('b', {}, "SECRET = '여기를-비밀번호로-바꾸세요'"), ' 를 나만 아는 비밀번호로 바꾸고 저장(💾)해요.'),
            el('li', {}, '오른쪽 위 ', el('b', {}, '배포 → 새 배포'), ' → 톱니바퀴에서 ', el('b', {}, '웹 앱'), ' → 실행: ', el('b', {}, '나'), ' · 액세스: ', el('b', {}, '모든 사용자 → 배포'), '. 처음엔 구글이 권한을 물어요(계정 선택 → 고급 → 이동 → 허용).'),
            el('li', {}, '나온 ', el('b', {}, '웹 앱 URL'), '(…/exec로 끝나요)과 비밀번호를 위에 넣고 ', el('b', {}, '연결하기'), '를 눌러요.')),
          el('p', { class: 'cnote' }, '📱 다른 기기는 1~5번이 필요 없어요. 처음 만든 주소와 비밀번호만 넣으면 돼요 (카톡 「나와의 채팅」으로 보내 두면 편해요).'),
          el('div', { class: 'lock' }, '🔒 할 일은 내 드라이브의 「치매노트-백업.json」 한 파일에만 들어가고, 다른 곳으로는 안 보내요. 주소와 비밀번호를 아는 사람은 내 할 일을 볼 수 있으니 남에게 보내지 마세요.'))),
      el('details', { class: 'card moreset', open: !!state.moreOpen, ontoggle: (e) => { state.moreOpen = e.currentTarget.open; } },
        el('summary', {}, el('b', {}, '더보기'), el('small', {}, '파일로 옮기기 · 다른 방 정리' + (dv ? ' · 연결 정보' : ''))),
        more('📁 파일로 옮기기',
          lines('드라이브 연동 없이 파일로 저장하고 불러와요.', '불러오면 지금 할 일과 합쳐요.'),
          el('div', { class: 'duo' },
            el('button', { class: 'btn sec', onclick: saveFile }, '파일로 저장'),
            el('button', { class: 'btn sec', onclick: () => picker.click() }, '파일 불러오기'))),
        (() => { // 🧹 다른 방 할 일 정리: 그만둔 방 약속이 쌓이지 않게
          const here = roomKey(), others = state.items.filter((i) => i.room !== here);
          const rooms = new Set(others.map((i) => i.room)).size;
          return more('🧹 다른 방 할 일 정리',
            lines('다른 채팅방의 약속·미션·일정을 전부 지워요. (되돌릴 수 없어요.)', '✨ 저장 파일과 드라이브 연동이 가벼워져요.',
              others.length ? `📋 지금 다른 방 ${rooms}개 · 할 일 ${others.length}개` : '📋 지금은 다른 방에 남은 할 일이 없어요.'),
            others.length > 0 && el('div', { class: 'duo one' }, el('button', { class: 'btn sec', onclick: () => clearOtherRooms(others, rooms) }, `다른 방 할 일 ${others.length}개 지우기`)));
        })(),
        dv && !editing && more('☁️ 드라이브 연결 정보',
          el('div', { class: 'duo one' }, el('button', { class: 'btn sec', onclick: () => { state.driveEdit = true; render(); } }, '주소·비밀번호 고치기')))),
      el('div', { class: 'ver' }, `치매 노트 v${VERSION}`,
        footVer && newerThan(footVer, VERSION) && el('button', { class: 'vup', title: `새 버전 v${footVer}`, onclick: openUpdate }, `v${footVer} 업데이트`)),
    ), picker);
    checkFootVer();
  }

  // ❓ 도움말: 뭐 하는 건지, 기능마다 왜·어떻게
  function renderHelp(body) {
    const item = (ic, title, ...ps) => el('div', { class: 'hitem' }, el('span', { class: 'ic' }, ic), el('div', {}, el('b', {}, title), ...ps));
    const p = (...kids) => el('p', {}, ...kids);
    const why = (t) => el('em', {}, t);
    body.append(el('div', { class: 'tools' }, el('div', { class: 'card' },
      el('p', { class: 'hintro' }, '크랙 롤플 중에 캐릭터와 한 ', el('b', {}, '약속'), ', 받은 ', el('b', {}, '미션'), ', 다가오는 ', el('b', {}, '행사'), '를 대화에서 찾아서 날짜별 할 일로 모아줘요. 대화가 길어져도 나도, AI도 안 까먹게요.'),
      item('🔎', '알아서 찾아줘요',
        p(why('언제'), 'AI 답이 다 나오면 최근 대화를 읽고 💌 약속 · 🎯 미션 · 📌 일정을 넣어요. 새로 찾으면 📧 버튼에 빨간 점이 떠요.'),
        p(why('다시'), '「🔄 다시 찾기」는 대화 전체를 처음부터 다시 읽어요.')),
      item('🤖', 'AI한테 알려주기',
        p(why('왜'), '대화가 길어지면 캐릭터(AI)가 예전 약속을 잊어버려요.'),
        p(why('어떻게'), '누르면 남은 약속이 한 줄로 채팅 입력창에 들어가요. 내 대사 앞이나 뒤에 붙여서 보내면 AI가 약속을 떠올려요.'),
        el('span', { class: 'ex' }, '(기억: 03.14(금) 봄 축제 / 03.15(토) 오후 2:00 도서관에서 만나기로 함)'),
        p(why('하나만'), '할 일 줄을 눌러 펼치고 「이것만 AI한테 알려주기」.')),
      item('📅', '날짜는 상태창 기준',
        p('「오늘」·「내일」은 실제 날짜가 아니라 상태창 │2025.03.14│ 기준이에요. 그날이 지나면 저절로 체크돼서 아래 「끝난 것」으로 접혀요.')),
      item('☑️', '할 일 정리',
        p('체크하면 완료, ✏️ 고치기, ✕ 빼기 (뺀 건 다시 안 들어와요 · 바로 「되돌리기」 가능). 줄을 누르면 원문이 보여요. 끝난 건 아래 「✅ 끝난 것」에 한 줄로 접혀요.')),
      item('✍️', '놓친 것 넣기',
        p('채팅 문장을 드래그 (폰은 길게 눌러 선택) → 「📧 할 일로 저장」. 또는 아래 「＋ 직접 추가」.')),
      item('🙋', '내 캐릭터 이름',
        p(why('왜'), '내 캐릭터와 한 약속만 골라내려고 써요. 캐릭터끼리 한 약속은 안 넣어요.'),
        p(why('어떻게'), '방마다 대화에서 알아서 찾아요. 틀리면 위쪽 🙋 이름을 눌러 고쳐요.')),
      item('🔍', '골라 보기',
        p('이 방 약속만 보여요. 분류 (약속·미션·일정), 캐릭터별로 걸러 볼 수 있어요.')),
      item('☁️', '폰·PC 같이 쓰기',
        p('⚙️ 설정 → 구글 드라이브를 연결하면 기기끼리 할 일이 맞춰져요.')),
    ), el('div', { class: 'ver' }, `치매 노트 v${VERSION}`)));
  }

  function renderTodo(body) {
    if (state.editingId === 'new') body.append(editForm(state.draft || { cat: state.cat === 'all' ? 'meet' : state.cat }, true));
    const list = scoped();
    const open = list.filter((i) => !i.done).sort(byWhen);
    const done = list.filter((i) => i.done).sort(byWhen).reverse(); // 끝난 건 (저절로 체크된 것도) 바로 아래 한 줄로
    if (!list.length && state.editingId !== 'new') {
      body.append(el('div', { class: 'empty' }, '아직 할 일이 없어요.', el('br'), '대화에서 약속이나 미션을 찾으면 여기에 바로 들어와요.', el('br'), '놓친 건 채팅 문장을 드래그(길게 눌러 선택)해서 넣어주세요.'));
      return;
    }
    // 🧹 날짜가 지난 할 일은 아래에 접어두기
    const past = open.filter((i) => !i.done && i.date && i.date < todayOf(i.room));
    const ahead = open.filter((i) => !past.includes(i));
    const days = (arr) => {
      let lastDay = null;
      for (const it of arr) {
        if (it.date !== lastDay) {
          lastDay = it.date;
          const tag = dayTag(it.date, it.room);
          body.append(el('div', { class: 'day' }, it.date ? fmtDateFull(it.date, it.dowOff) : '날짜 미정', tag && el('span', { class: 'tag' + (tag.past ? ' past' : '') }, tag.t)));
        }
        body.append(state.editingId === it.id ? editForm(it, false) : row(it));
      }
    };
    if (!ahead.length && state.editingId !== 'new') body.append(el('div', { class: 'empty' }, '남은 할 일이 없어요 🎉'));
    days(ahead);
    if (past.length) {
      body.append(el('button', { class: 'more pastbtn', onclick: () => { state.showPast = !state.showPast; render(); } }, `${state.showPast ? '▾' : '▸'} ⏰ 날짜 지난 할 일 ${past.length}개`));
      if (state.showPast) days(past);
    }
    if (done.length) {
      body.append(el('button', { class: 'more', onclick: () => { state.showDone = !state.showDone; render(); } }, `${state.showDone ? '▾' : '▸'} ✅ 끝난 것 ${done.length}개`));
      if (state.showDone) for (const it of done) body.append(state.editingId === it.id ? editForm(it, false) : row(it));
    }
  }

  // 목록에 보이는 짧은 제목: "도윤 / 학교 정문 앞 만남" (긴 문장·원문은 눌러서 펼치면)
  function shortTitle(it) {
    const full = it.summary || autoSummary(it);
    if (it.manual || it.edited || it.cat !== 'meet' || (!it.who && !it.place)) return full; // 직접 쓴 건 쓴 그대로
    let place = (it.place || '').trim();
    if (place) {
      place = place.split(/의\s+/).pop().trim(); // "학교 근처 공원 앞의 작은 카페" → "작은 카페"
      place = place.replace(/^(?:이|그|저|요|그곳|여기|거기)\s+/, ''); // "이 호숫가" → "호숫가"
      const w = place.split(/\s+/);
      if (place.length > 12 && w.length > 2) place = w.slice(-2).join(' ');
    }
    let act = full.includes('에서') ? full.replace(/^.*?에서\s*/, '') : full;
    if (it.who) act = act.replace(new RegExp('^' + it.who.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s?(?:와|과|을|를|이랑|랑|하고|한테|에게|이|가)?\\s*'), '');
    act = act.replace(/하기로\s?(?:함|했음)$/, '').replace(/만나기로\s?(?:함|했음)$/, '만남').replace(/기로\s?(?:함|했음)$/, '기').trim() || '약속';
    const t = [it.who, [place, act].filter(Boolean).join(' ')].filter(Boolean).join(' / ');
    return t.length < full.length ? t : full;
  }
  function row(it) {
    const c = CATS[it.cat] || CATS.meet;
    const expanded = state.expandedId === it.id;
    const subs = [it.done && it.date ? fmtDateShort(it.date, it.dowOff) : '', it.cat === 'mission' && it.who ? '👤 ' + it.who : '', it.cat === 'mission' && it.place ? '📍 ' + it.place : ''].filter(Boolean);
    return el('div', { class: 'todo' + (it.done ? ' done' : ''), title: it.autoDone ? '날짜가 지나서 저절로 체크됐어요' : null },
      el('button', { class: 'chk' + (it.done ? ' on' : ''), 'aria-label': '완료', onclick: async () => { it.done = !it.done; if (!it.done && it.autoDone) { it.autoSkip = true; delete it.autoDone; delete it.autoTurns; } it.updatedAt = Date.now(); await persist(); render(); } }, it.done ? '✓' : ''),
      el('div', { class: 'main', onclick: () => { state.expandedId = expanded ? null : it.id; render(); } },
        el('div', { class: 'line' },
          el('span', { class: 'emo' }, c.icon),
          it.time && el('span', { class: 'tm' }, fmtTime(it.time)),
          shortTitle(it),
          it.isNew && el('span', { class: 'new' }, 'NEW')),
        subs.length > 0 && el('div', { class: 'sub' }, subs.join(' · ')),
        expanded && el('div', { class: 'detail', onclick: (e) => e.stopPropagation() },
          shortTitle(it) !== (it.summary || autoSummary(it)) && el('div', {}, '📌 ' + (it.summary || autoSummary(it))),
          it.text && el('div', {}, '“' + it.text + '”'),
          it.memo && el('div', {}, '📝 ' + it.memo),
          el('div', {}, `${c.name}${it.who ? ' · 👤 ' + it.who : ''}${it.place ? ' · 📍 ' + it.place : ''}`),
          !it.done && el('div', { class: 'acts' }, el('button', { onclick: () => remind([it]) }, '🤖 이것만 AI한테 알려주기')),
        ),
      ),
      el('div', { class: 'rowacts' },
        el('button', { class: 'mini', title: '수정', 'aria-label': '수정', onclick: () => { state.editingId = it.id; state.expandedId = null; render(); } }, '✏️'),
        el('button', { class: 'mini', title: '빼기', 'aria-label': '빼기', onclick: () => removeItem(it) }, '✕'),
      ),
    );
  }

  /* ---------- 할 일을 한 칸에 통째로 적기: 「할 일: …」「날짜: …」 줄로 나눠 알아봄 ---------- */
  const NOTE_FIELDS = [['summary', '할 일'], ['date', '날짜'], ['time', '시간'], ['who', '누구'], ['place', '장소'], ['memo', '메모']];
  const NOTE_LABEL = /^\s*[-•·]?\s*(할\s?일|내용|날짜|일자|언제|시간|시각|몇\s?시|누구|누가|캐릭터|사람|장소|어디|위치|메모|분류|종류)\s*[:：]\s*(.*)$/;
  const NOTE_PH = '할 일: 도서관에서 같이 공부하기\n날짜: 2025.03.14  (내일·토요일도 돼요)\n시간: 오후 3시\n누구: 하린\n장소: 학교 정문 앞\n메모: 노트북 챙기기\n\n필요한 줄만 써도 돼요. 대화 문장을 그대로 붙여 넣어도 알아서 나눠요';
  const noteKey = (k) => (/할|내용/.test(k) ? 'summary' : /날짜|일자|언제/.test(k) ? 'date' : /시간|시각|몇/.test(k) ? 'time' : /누|캐릭|사람/.test(k) ? 'who' : /장소|어디|위치/.test(k) ? 'place' : /메모/.test(k) ? 'memo' : 'cat');
  function noteDate(v, base) {
    let m;
    if ((m = v.match(/(\d{4})\s?[.\-\/년]\s?(\d{1,2})\s?[.\-\/월]\s?(\d{1,2})/))) return +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31 ? `${m[1]}-${pad(+m[2])}-${pad(+m[3])}` : '';
    if ((m = v.match(/^\s*(\d{1,2})\s?[.\/\-]\s?(\d{1,2})(?!\d)/))) v = `${+m[1]}월 ${+m[2]}일`;
    return parseWhen(v, base).date;
  }
  function noteTime(v, base) {
    const m = v.match(/(오전|오후|아침|낮|저녁|밤|새벽)?\s*(\d{1,2}):(\d{2})/);
    if (m) { let h = +m[2]; if (/오후|저녁|밤/.test(m[1] || '') && h < 12) h += 12; if (/오전|아침|새벽/.test(m[1] || '') && h === 12) h = 0; return h <= 23 && +m[3] < 60 ? `${pad(h)}:${m[3]}` : ''; }
    return parseWhen(v, { ...base, time: '' }).time;
  }
  function parseNote(raw, base) {
    const lab = {}, free = [];
    for (const line of raw.split('\n')) {
      const m = line.match(NOTE_LABEL);
      if (m) { const v = m[2].trim(); if (v) lab[noteKey(m[1])] = v; } else if (line.trim()) free.push(line.trim());
    }
    const r = { summary: '', date: '', time: '', who: '', place: '', memo: '', cat: '', text: '', bad: [] };
    const freeText = free.join(' ');
    if (freeText) { // 이름표 없이 쓴 줄: 대화 문장처럼 읽어서 날짜·시간·장소·사람 찾기
      const a = analyzeSelection(freeText, base, '');
      Object.assign(r, { date: a.date || '', time: a.time || '', who: a.who || '', place: a.place || '', cat: a.cat === 'mission' ? 'mission' : '' });
      r.summary = freeText.length <= 80 ? freeText : a.summary || freeText.slice(0, 80);
      r.text = freeText;
    }
    if (lab.summary) r.summary = lab.summary;
    if (lab.date) { const d = noteDate(lab.date, base); if (d) r.date = d; else r.bad.push('날짜'); }
    if (lab.time) { const t = noteTime(lab.time, base); if (t) r.time = t; else r.bad.push('시간'); }
    for (const k of ['who', 'place', 'memo']) if (lab[k]) r[k] = lab[k];
    if (lab.cat) r.cat = /미션|임무|퀘스트|과제/.test(lab.cat) ? 'mission' : /일정|이벤트|행사/.test(lab.cat) ? 'event' : 'meet';
    return r;
  }
  const noteText = (it) => [
    it.summary && `할 일: ${it.summary}`,
    it.date && `날짜: ${it.date.replace(/-/g, '.')}`,
    it.time && `시간: ${fmtTime(it.time)}`,
    it.who && `누구: ${it.who}`,
    it.place && `장소: ${it.place}`,
    it.memo && `메모: ${it.memo}`,
  ].filter(Boolean).join('\n');

  let blurTimer = 0, scanAfterEdit = null;
  function editForm(it, isNew) {
    const key = isNew ? 'new' : it.id;
    const d0 = state.noteDraft && state.noteDraft.key === key ? state.noteDraft : null; // 닫았다 열어도·다시 그려져도 쓰던 글 그대로
    let cat = d0 ? d0.cat : CATS[it.cat] ? it.cat : 'meet', picked = d0 ? d0.picked : !isNew || !!it.text; // 분류를 직접 골랐으면 글로 바꾸지 않음
    const base = { ...(state.storyByRoom[it.room || roomKey()] || liveStory() || { date: realToday(), time: '' }) };
    const ta = el('textarea', { class: 'inp note', rows: '4', placeholder: '할 일: …\n날짜: …\n시간: …\n(아래 예시처럼 써요)', spellcheck: 'false', 'aria-label': '할 일 내용' });
    ta.value = d0 ? d0.text : noteText(it);
    const keepDraft = () => { state.noteDraft = { key, text: ta.value, cat, picked }; };
    const pick = el('div', { class: 'catpick', role: 'radiogroup', 'aria-label': '분류' });
    const drawPick = () => pick.replaceChildren(...Object.entries(CATS).map(([k, c]) => el('button', { type: 'button', class: k === cat ? 'on' : '', role: 'radio', 'aria-checked': String(k === cat), onpointerdown: (e) => e.preventDefault(), onclick: () => { cat = k; picked = true; keepDraft(); drawPick(); } }, el('i', { class: 'dot' }), `${c.icon} ${c.name}`)));
    drawPick();
    // 쓰는 법: ? 를 누르면 열리고, 글을 써도 안 사라짐
    const help = el('div', { class: 'nhelp' }, // 쓰는 법 예시는 늘 글 칸 아래에
      el('div', { class: 'nhex' }, NOTE_PH.split('\n\n')[0]),
      el('div', { class: 'nhtip' }, '줄마다 「이름: 내용」 · 필요한 줄만 · 대화 문장을 그대로 붙여 넣어도 돼요'),
      el('button', { type: 'button', class: 'btn sm', onclick: () => {
        const tpl = '할 일: \n날짜: \n시간: \n누구: \n장소: \n메모: ';
        if (!ta.value.trim()) ta.value = tpl; else if (!NOTE_LABEL.test(ta.value.split('\n')[0])) ta.value = tpl + '\n' + ta.value;
        ta.focus(); ta.setSelectionRange(5, 5); show();
      }, onpointerdown: (e) => e.preventDefault() }, '빈 틀 넣기'));
    const prev = el('div', { class: 'nprev', 'aria-live': 'polite' });
    let r = parseNote(ta.value, base);
    const show = () => {
      r = parseNote(ta.value, base);
      if (r.cat && !picked && r.cat !== cat) { cat = r.cat; drawPick(); }
      keepDraft();
      const val = { summary: r.summary || '', date: r.date ? fmtDateFull(r.date, base.off || 0) : '', time: r.time ? fmtTime(r.time) : '', who: r.who, place: r.place, memo: r.memo };
      const rows = NOTE_FIELDS.filter(([k]) => val[k]).map(([k, l]) => el('div', { class: 'nrow' }, el('b', {}, l), el('span', {}, val[k])));
      prev.replaceChildren(...rows, ...r.bad.map((l) => el('div', { class: 'nrow warn' }, el('b', {}, l), el('span', {}, '⚠️ 못 알아봤어요 · 예) 2025.03.14, 내일, 오후 3시'))));
      prev.hidden = !rows.length && !r.bad.length;
    };
    ta.addEventListener('input', show);
    const keepInView = () => { // 노트 안에서만 스크롤해서 글 칸이 보이게 (페이지는 안 움직임)
      const body = panel.querySelector('.body'); if (!body || !ta.isConnected) return;
      const btn = panel.querySelector('.form .btn.pri'); // 글 칸 + 「넣기」 버튼까지 보이게
      const r = ta.getBoundingClientRect(), br = body.getBoundingClientRect();
      if (btn) { const bb = btn.getBoundingClientRect(); if (bb.bottom - r.top <= br.height - 8) { r.bottom2 = bb.bottom; } }
      if (r.top < br.top) body.scrollTop -= br.top - r.top + 8; else { const bot = Math.max(r.bottom, r.bottom2 || 0); if (bot > br.bottom) body.scrollTop += Math.min(r.top - br.top - 8, bot - br.bottom + 8); }
    };
    ta.addEventListener('focus', () => { clearTimeout(blurTimer); noteFocused = true; if (state.mini) setMini(false); place(); for (const ms of [150, 400, 800]) setTimeout(() => { place(); keepInView(); }, ms); }); // 키보드가 다 올라온 뒤 다시 맞춤
    ta.addEventListener('blur', () => { clearTimeout(blurTimer); blurTimer = setTimeout(() => { noteFocused = false; place(); }, 450); }); // 「넣기」를 누르는 사이 노트가 움직이지 않게 조금 있다가
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); } }); // PC: Ctrl+Enter 로 바로 넣기
    show();
    const done = () => { state.editingId = null; state.draft = null; state.noteDraft = null; if (scanAfterEdit) setTimeout(() => scanAfterEdit?.(), 300); };
    const save = async () => {
      r = parseNote(ta.value, base);
      if (!r.summary && !r.text && !r.date && !r.time && !r.who && !r.place && !r.memo) { toast('할 일을 적어주세요'); ta.focus(); return; } // 빈 칸으로 「넣기」 → 아무것도 안 넣음
      const v = { cat, summary: r.summary, date: r.date, time: r.time, who: r.who, place: r.place, memo: r.memo, text: r.text || it.text || '' };
      if (!v.summary) v.summary = autoSummary(v);
      if (!v.summary && !v.text) { toast('할 일을 적어주세요'); ta.focus(); return; }
      if (isNew) await addItem(v); else { Object.assign(it, v, { edited: true, updatedAt: Date.now() }); delete it.isNew; await persist(); }
      done(); render();
      toast(isNew ? '할 일에 넣었어요 📧' : '고쳤어요');
    };
    return el('div', { class: 'form' },
      el('div', { class: 'fhead' }, el('span', { class: 'ft' }, isNew ? '＋ 할 일 넣기' : '✏️ 할 일 고치기'), // 취소·넣기는 제목 옆에
        !isNew && el('button', { class: 'btn del', onclick: () => { done(); removeItem(it); } }, '빼기'),
        el('button', { class: 'btn sec', onpointerdown: (e) => e.preventDefault(), onclick: () => { done(); render(); } }, '취소'),
        el('button', { class: 'btn pri', onpointerdown: (e) => e.preventDefault(), onclick: save }, isNew ? '넣기' : '저장')),
      pick,
      ta,
      prev,
      it.text && el('div', { class: 'quote' }, el('span', {}, '원문', srcWhen(it) && el('em', {}, ' · 📖 ' + srcWhen(it))), it.text),
      help,
    );
  }

  /* ---------- 열기/닫기 ---------- */
  function toggle(force) {
    state.open = force ?? !state.open;
    state.mini = false; panel.classList.remove('shrunk');
    panel.hidden = !state.open;
    if (!state.open) placeToast();
    fab.style.visibility = state.open && isMobile() ? 'hidden' : ''; // 폰: 열려 있는 동안 버튼이 목록을 가리지 않게
    if (state.open) {
      const s = liveStory(); if (s) saveStory(s);
      if (state.unread[roomKey()]) { delete state.unread[roomKey()]; sset(KEY_UNREAD, state.unread); }
      state.view = 'list'; // 열면 항상 할 일 목록부터
      if (autoCheck(roomKey())) persist();
      render();
      if (state.drive && state.drive.auto !== false && Date.now() - (state.drive.last || 0) > 60000) driveSync(false); // ☁️ 다른 기기에서 바뀐 것 받아오기
      if (!state.remote || Date.now() - (state.remote.at || 0) > 30 * 60000) checkRemote(true); // ⬆️ 열 때 30분 넘었으면 새 버전 확인
      // 열 때마다 대화를 훑어서 새 약속·미션은 바로 할 일에
      collect(false).then((n) => { if (n && !state.editingId) render(); });
    } else {
      state.editingId = null; state.expandedId = null;
      if (state.updated) { state.updated = ''; sset(KEY_SEENVER, VERSION); updateDot(); }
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
  for (const t of ['keydown', 'keyup', 'keypress']) panel.addEventListener(t, (e) => {
    if (!e.target.matches?.('input,textarea,select')) return;
    e.stopPropagation();
    if (t === 'keydown' && e.key === 'Escape') toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.altKey && (e.code === 'KeyP' || e.key === 'p' || e.key === 'P')) { e.preventDefault(); toggle(); }
    if (e.key === 'Escape' && state.open) toggle(false);
  });
  // 바깥(로그)을 누르거나 스크롤하면 닫지 않고 아래로 작게 접기 → 노트를 다시 누르면 원래 크기
  function setMini(on) {
    if (!state.open || panel.hidden || state.mini === on) return;
    if (on && (state.editingId || (shadow.activeElement && shadow.activeElement.matches('input,textarea,select')))) return; // 쓰는 중엔 안 접음
    state.mini = on; panel.classList.toggle('shrunk', on);
    if (!on) panel.querySelector('.body')?.scrollTo?.(0, 0);
    placePanel();
  }
  const outside = (e) => { const path = e.composedPath(); return !path.includes(host) && !path.includes(document.getElementById('joahbar')); };
  document.addEventListener('pointerdown', (e) => { if (state.open && outside(e)) setMini(true); }, true);
  document.addEventListener('wheel', (e) => { if (state.open && outside(e)) setMini(true); }, { capture: true, passive: true });
  let eatClick = 0;
  panel.addEventListener('pointerdown', (e) => {
    if (!state.mini) return;
    if (e.composedPath().some((n) => n.classList && n.classList.contains('x'))) return; // × 는 그대로 닫기
    setMini(false); eatClick = Date.now(); // 커지게만 하고 그 아래 버튼은 안 눌리게
  }, true);
  panel.addEventListener('click', (e) => { if (eatClick && Date.now() - eatClick < 500) { e.preventDefault(); e.stopPropagation(); } eatClick = 0; }, true);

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
    state.editingId = 'new'; state.draft = draft; state.noteDraft = null;
    toggle(true);
  });

  /* ---------- 시작 ---------- */
  async function init() {
    await load();
    applyTheme();
    // 🔔 업데이트 알림: 새 버전으로 바뀐 직후엔 「🎉 새 기능」, 깃허브에 더 새 버전이 있으면 반짝 + 토스트
    const seenVer = await sget(KEY_SEENVER, null);
    if (seenVer && seenVer !== VERSION) state.updated = seenVer; // 처음 설치는 점 안 띄움
    else if (!seenVer) sset(KEY_SEENVER, VERSION);
    document.documentElement.append(host);
    applyRemote();
    setTimeout(() => checkRemote(true), 4000); // ⬆️ 켤 때(새로고침)마다 확인, 그 뒤 10분마다, 다른 앱 갔다 오면
    setInterval(() => { if (!document.hidden) checkRemote(false); }, 5 * 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkRemote(false); });
    const s = liveStory(); if (s) saveStory(s);
    place(); render();
    let lastInLen = 0, lastInText = '', lastSendAt = 0;
    setInterval(() => {
      if (document.hidden) return;
      if (!document.documentElement.contains(host)) document.documentElement.append(host);
      place();
      const inp = findInput()?.n; // 내가 메시지를 보냈는지 (입력창이 비워짐)
      const txt = inp ? (inp.value ?? inp.textContent ?? '').trim() : '';
      const len = txt.length;
      if (lastInLen >= 2 && len === 0) { lastSendAt = Date.now(); rememberSent(lastInText); tickTurn(true); }
      lastInLen = len; if (len) lastInText = txt;
    }, isMobile() ? 1500 : 800);
    let placeQ = false;
    const placeSoon = () => { if (placeQ) return; placeQ = true; requestAnimationFrame(() => { placeQ = false; place(); }); }; // 스크롤·키보드 움직일 때 한 화면에 한 번만
    addEventListener('resize', placeSoon);
    window.visualViewport?.addEventListener('resize', placeSoon);
    window.visualViewport?.addEventListener('scroll', placeSoon);
    let lastPath = location.pathname;
    setInterval(() => {
      if (location.pathname !== lastPath) { lastPath = location.pathname; state.editingId = null; state.candidates = []; state.who = ''; render(); }
    }, 800);
    // 새 턴이 출력되면 (글자가 다 나오고 2.5초 조용해지면) 대화를 훑어서 새 기억은 할 일에 넣고 빨간 점
    let turnTimer = null, turnFirst = 0, forcedN = 0;
    let pending = false;
    // 알림은 내가 플레이할 때만: 메시지를 보낸 뒤 몇 분, 또는 새 상태창이 나왔을 때.
    // 페이지를 열거나, 다른 앱 갔다 오거나, 위로 스크롤해서 옛 대화가 불러와질 땐 조용히 넣기만 함
    let liveUntil = 0, scannedRoom = '', seenSigs = new Set(), latestAt = '';
    const sigAt = (sig) => { const st = storyIn(sig); return st ? st.date + ' ' + (st.time || '') : ''; };
    // 새 상태창인지: 처음 보는 글이고, 이야기 시각이 지금까지 본 것보다 앞서지 않음 (위로 스크롤해서 옛 상태창이 보이는 건 새 턴 아님)
    const isNewTurnSig = (sig) => {
      if (!sig || seenSigs.has(sig) || [...seenSigs].some((x) => x.startsWith(sig) || sig.startsWith(x))) return false;
      const at = sigAt(sig);
      return !at || !latestAt || at >= latestAt;
    };
    const noteSig = (sig) => { if (!sig) return; seenSigs.add(sig); if (seenSigs.size > 60) seenSigs.delete(seenSigs.values().next().value); const at = sigAt(sig); if (at > latestAt) latestAt = at; };
    const quietScan = async () => {
      if (document.hidden) { pending = true; return; } // 다른 앱·탭 보는 중이면 돌아왔을 때
      if (state.editingId) { scanAfterEdit = () => { scanAfterEdit = null; idle(quietScan); }; return; } // 쓰는 동안 나온 턴은 다 쓰고 나서 읽기
      pending = false;
      const room = roomKey();
      const sig = statusSig(), old = state.turnSig[room] || '';
      const prevDay = (state.storyByRoom[room] || {}).date || ''; // 이번에 읽기 전 이야기 날짜 (놓친 약속 찾기용)
      const first = scannedRoom !== room; // 이 방에 들어와서 처음 훑기 = 기준만 잡음
      scannedRoom = room;
      if (first) { liveUntil = 0; lastSendAt = 0; seenSigs = new Set(); latestAt = ''; noteSig(old); }
      else if (isNewTurnSig(sig)) liveUntil = Date.now() + 3 * 60000; // 새 상태창 = 새 턴
      noteSig(sig);
      const live = !first && (Date.now() < liveUntil || Date.now() - lastSendAt < 3 * 60000);
      const n = await collect(false, true, live);
      await tickTurn(false);
      await todayAlert(room, prevDay);
      if (n || storyMoved) { storyMoved = false; if (!state.editingId) render(); else updateDot(); } else updateDot(); // 턴마다 📖 날짜 갱신
    };
    const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(() => fn(), { timeout: 3000 }) : setTimeout(fn, 50));
    const inInput = (t) => !!(t.nodeType === 1 ? t : t.parentElement)?.closest?.('textarea,[contenteditable="true"]');
    const mobile = isMobile();
    new MutationObserver((list) => {
      if (inInput(list[0].target) && inInput(list[list.length - 1].target)) return; // 입력창 타이핑은 무시
      if (!turnFirst) turnFirst = Date.now();
      clearTimeout(turnTimer);
      // 글자가 다 나오고 조용해지면 한 번만 (폰은 4초). 계속 바뀌는 화면이어도 최대 대기 후엔 한 번
      const wait = mobile ? 4000 : 2500, maxWait = mobile ? 30000 : 12000;
      let delay = wait;
      if (Date.now() - turnFirst > maxWait) {
        if (forcedN < 2) { forcedN++; turnFirst = Date.now(); } // 아직 글자가 나오는 중 → 반쪽짜리 안 읽게 조금 더 기다림
        else delay = 0; // 그래도 계속 바뀌는 화면이면 읽음
      }
      turnTimer = setTimeout(() => { turnFirst = 0; forcedN = 0; idle(quietScan); }, delay);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && pending) idle(quietScan); });
    // ☁️ 시작할 때 한 번 받아오고, 다른 앱 갔다 오면 다시. 숨길 땐 남은 거 바로 올림
    if (state.drive && state.drive.auto !== false) setTimeout(() => driveSync(false), 3000);
    document.addEventListener('visibilitychange', () => {
      if (!state.drive || state.drive.auto === false) return;
      if (document.hidden) { if (pushTimer) { clearTimeout(pushTimer); pushTimer = 0; driveSync(false); } }
      else if (Date.now() - (state.drive.last || 0) > 60000) driveSync(false);
    });
    setTimeout(quietScan, 1500);
    addEventListener('storage', async (e) => { if ((e.key === KEY_ITEMS || e.key === KEY_STORY) && !state.editingId) { await load(); render(); } });
    addEventListener('focus', async () => { if (!state.editingId) { await load(); render(); } });
  }
  init();
})();
