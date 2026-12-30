import { ANIMALS, BADGES, SCENES, TIMES } from './data.js';
import { REWARDS } from './rewards.js';

const VALID_REWARDS = new Set(REWARDS.map(r => r.id));
const CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;

const KEY = 'fnr-progress-v1';
const VALID_ANIMALS = new Set(ANIMALS.map(a => a.id));
const VALID_SCENES = new Set(Object.keys(SCENES.cow));

const BODY_GAMES = ['catch', 'mimic', 'freeze'];

const TASKS = [
  [
    { id: 'scene2', ev: 'scene', need: 2, text: '完成 2 個情境挑戰', href: '#/scan' },
    ...ANIMALS.map(a => ({ id: 'scene-' + a.id, ev: 'scene', animal: a.id, need: 1, text: `完成 1 個${a.name}情境`, href: '#/play/' + a.id }))
  ],
  [
    { id: 'quiz4', ev: 'quiz', min: 4, need: 1, text: '快問快答答對 4 題以上', href: '#/games' },
    { id: 'feed5', ev: 'feed', min: 5, need: 1, text: '餵食分類分對 5 個以上', href: '#/games' },
    { id: 'quiz2', ev: 'quiz', min: 0, need: 2, text: '玩 2 回快問快答', href: '#/games' }
  ],
  [
    { id: 'memory', ev: 'memory', need: 1, text: '完成一次記憶翻牌', href: '#/memory' },
    { id: 'talk', ev: 'talk', need: 1, text: '問小牧 3 個問題', href: '#/games' },
    { id: 'battle', ev: 'battle', need: 1, text: '找一個人來場雙人對戰', href: '#/battle' },
    { id: 'sort', ev: 'sort', need: 1, text: '完成一次作息排排看', href: '#/games' },
    { id: 'motion', ev: 'motion', need: 1, text: '完成一個體感遊戲', href: '#/games' }
  ]
];
const ALL_TASKS = TASKS.flat();

function empty() {
  return { seen: {}, correct: {}, quiz: {}, sort: {}, vouchers: {}, name: '', scanned: {}, feed: {}, memory: {}, motion: null, body: {}, talk: {}, daily: { day: 0, got: {}, streak: 0, last: 0 } };
}

function sanitize(raw) {
  const out = empty();
  if (!raw || typeof raw !== 'object') return out;
  if (raw.seen && typeof raw.seen === 'object') {
    for (const k of Object.keys(raw.seen)) if (VALID_ANIMALS.has(k) && raw.seen[k] === true) out.seen[k] = true;
  }
  if (raw.correct && typeof raw.correct === 'object') {
    for (const k of Object.keys(raw.correct)) {
      const [a, s] = k.split(':');
      if (VALID_ANIMALS.has(a) && VALID_SCENES.has(s) && raw.correct[k] === true) out.correct[k] = true;
    }
  }
  if (raw.quiz && typeof raw.quiz === 'object') {
    for (const k of Object.keys(raw.quiz)) {
      const v = raw.quiz[k];
      if (VALID_ANIMALS.has(k) && Number.isInteger(v) && v >= 0 && v <= 6) out.quiz[k] = v;
    }
  }
  if (raw.sort && typeof raw.sort === 'object') {
    for (const k of Object.keys(raw.sort)) if (VALID_ANIMALS.has(k) && raw.sort[k] === true) out.sort[k] = true;
  }
  if (raw.vouchers && typeof raw.vouchers === 'object') {
    for (const k of Object.keys(raw.vouchers)) {
      const v = raw.vouchers[k];
      if (!VALID_REWARDS.has(k) || !v || typeof v !== 'object') continue;
      if (typeof v.code !== 'string' || !CODE_RE.test(v.code)) continue;
      if (typeof v.issued !== 'number' || !Number.isFinite(v.issued)) continue;
      out.vouchers[k] = { code: v.code, issued: v.issued, used: typeof v.used === 'number' && Number.isFinite(v.used) ? v.used : null };
    }
  }
  if (typeof raw.name === 'string') out.name = cleanName(raw.name);
  if (raw.scanned && typeof raw.scanned === 'object') {
    for (const k of Object.keys(raw.scanned)) if (VALID_ANIMALS.has(k) && raw.scanned[k] === true) out.scanned[k] = true;
  }
  if (raw.feed && typeof raw.feed === 'object') {
    for (const k of Object.keys(raw.feed)) {
      const v = raw.feed[k];
      if (VALID_ANIMALS.has(k) && Number.isInteger(v) && v >= 0 && v <= 6) out.feed[k] = v;
    }
  }
  if (raw.memory && typeof raw.memory === 'object') {
    for (const k of ['4', '6']) {
      const v = raw.memory[k];
      if (Number.isInteger(v) && v >= Number(k) && v < 10000) out.memory[k] = v;
    }
  }
  if (Number.isInteger(raw.motion) && raw.motion >= 0 && raw.motion <= 6) out.motion = raw.motion;
  if (raw.body && typeof raw.body === 'object') {
    for (const k of BODY_GAMES) if (Number.isInteger(raw.body[k]) && raw.body[k] >= 0 && raw.body[k] < 1000) out.body[k] = raw.body[k];
  }
  if (raw.talk && typeof raw.talk === 'object') {
    for (const k of Object.keys(raw.talk)) if (VALID_ANIMALS.has(k) && raw.talk[k] === true) out.talk[k] = true;
  }
  if (raw.daily && typeof raw.daily === 'object') {
    const n = v => (Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0);
    out.daily.day = n(raw.daily.day);
    out.daily.streak = n(raw.daily.streak);
    out.daily.last = n(raw.daily.last);
    if (raw.daily.got && typeof raw.daily.got === 'object') {
      for (const t of ALL_TASKS) out.daily.got[t.id] = Math.min(t.need, n(raw.daily.got[t.id]));
    }
  }
  return out;
}

let state = load();

function load() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return empty();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}

export function cleanName(v) {
  return String(v || '').replace(/[<>&"'`\\/]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
}

export function getName() {
  return state.name;
}

export function setName(v) {
  state.name = cleanName(v);
  save();
  return state.name;
}

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint32Array(8);
  crypto.getRandomValues(buf);
  const c = [...buf].map(n => chars[n % chars.length]).join('');
  return c.slice(0, 4) + '-' + c.slice(4);
}

export function voucher(id) {
  return state.vouchers[id] || null;
}

export function issueVoucher(id) {
  const r = REWARDS.find(x => x.id === id);
  if (!r || earnedBadges().size < r.need) return null;
  if (!state.vouchers[id]) {
    state.vouchers[id] = { code: makeCode(), issued: Date.now(), used: null };
    save();
  }
  return state.vouchers[id];
}

export function redeemVoucher(id) {
  const v = state.vouchers[id];
  if (!v || v.used) return v;
  v.used = Date.now();
  save();
  return v;
}

export function markSeen(animalId) {
  if (!VALID_ANIMALS.has(animalId) || state.seen[animalId]) return;
  state.seen[animalId] = true;
  save();
}

export function isSeen(animalId) {
  return !!state.seen[animalId];
}

export function isCorrect(animalId, sceneKey) {
  return !!state.correct[`${animalId}:${sceneKey}`];
}

export function correctCount(animalId) {
  return Object.keys(state.correct).filter(k => !animalId || k.startsWith(animalId + ':')).length;
}

export function earnedBadges() {
  const keys = Object.keys(state.correct);
  const earned = new Set();
  for (const a of ANIMALS) if (keys.filter(k => k.startsWith(a.id + ':')).length >= 3) earned.add(a.id);
  if (TIMES.every(t => keys.some(k => k.split(':')[1].startsWith(t.id + '-')))) earned.add('allday');
  if (keys.length >= ANIMALS.length * VALID_SCENES.size) earned.add('master');
  if (Object.values(state.quiz).some(v => v >= 6)) earned.add('quiz');
  if (ANIMALS.every(a => state.sort[a.id])) earned.add('sort');
  if (ANIMALS.every(a => state.scanned[a.id])) earned.add('cards');
  return earned;
}

function diff(before) {
  const after = earnedBadges();
  return BADGES.filter(b => after.has(b.id) && !before.has(b.id));
}

export function isScanned(animalId) {
  return !!state.scanned[animalId];
}

export function scannedCount() {
  return ANIMALS.filter(a => state.scanned[a.id]).length;
}

export function markScanned(animalId) {
  if (!VALID_ANIMALS.has(animalId) || state.scanned[animalId]) return [];
  const before = earnedBadges();
  state.scanned[animalId] = true;
  save();
  return diff(before);
}

export function quizBest(animalId) {
  return state.quiz[animalId] ?? null;
}

export function recordQuiz(animalId, score) {
  if (!VALID_ANIMALS.has(animalId) || !Number.isInteger(score) || score < 0 || score > 6) return [];
  const before = earnedBadges();
  if (state.quiz[animalId] == null || score > state.quiz[animalId]) {
    state.quiz[animalId] = score;
    save();
  }
  bump('quiz', animalId, score);
  return diff(before);
}

export function sortDone(animalId) {
  return !!state.sort[animalId];
}

export function recordSort(animalId) {
  if (!VALID_ANIMALS.has(animalId)) return [];
  const before = earnedBadges();
  state.sort[animalId] = true;
  save();
  bump('sort', animalId);
  return diff(before);
}

export function recordCorrect(animalId, sceneKey) {
  const before = earnedBadges();
  const k = `${animalId}:${sceneKey}`;
  if (!VALID_ANIMALS.has(animalId) || !VALID_SCENES.has(sceneKey)) return [];
  state.correct[k] = true;
  save();
  bump('scene', animalId);
  const after = earnedBadges();
  return BADGES.filter(b => after.has(b.id) && !before.has(b.id));
}

function today() {
  return Math.floor((Date.now() + 8 * 3600 * 1000) / 86400000);
}

function todayTasks(n) {
  return [TASKS[0][n % 4], TASKS[1][n % 3], TASKS[2][(n + Math.floor(n / 4)) % 5]];
}

export function daily() {
  const n = today();
  const d = state.daily;
  const fresh = d.day === n;
  const tasks = todayTasks(n).map(t => {
    const got = fresh ? d.got[t.id] || 0 : 0;
    return { ...t, got, done: got >= t.need };
  });
  return { tasks, streak: d.last >= n - 1 ? d.streak : 0 };
}

let dailyListener = null;

export function onDaily(fn) {
  dailyListener = fn;
}

function bump(ev, animal, value = 0) {
  const n = today();
  const d = state.daily;
  if (d.day !== n) { d.day = n; d.got = {}; }
  const before = daily().tasks;
  for (const t of before) {
    if (t.done || t.ev !== ev || (t.animal && t.animal !== animal) || value < (t.min || 0)) continue;
    d.got[t.id] = t.got + 1;
  }
  const after = daily().tasks;
  const all = after.every(t => t.done);
  if (all && d.last !== n) {
    d.streak = d.last === n - 1 ? d.streak + 1 : 1;
    d.last = n;
  }
  save();
  const done = after.filter((t, i) => t.done && !before[i].done);
  if (done.length && dailyListener) dailyListener(done, all);
}

export function feedBest(animalId) {
  return state.feed[animalId] ?? null;
}

export function recordFeed(animalId, score) {
  if (!VALID_ANIMALS.has(animalId) || !Number.isInteger(score) || score < 0 || score > 6) return;
  state.feed[animalId] = Math.max(state.feed[animalId] || 0, score);
  bump('feed', animalId, score);
}

export function memoryBest(pairs) {
  return state.memory[pairs] || null;
}

export function recordMemory(pairs, moves) {
  if (pairs !== 4 && pairs !== 6) return;
  state.memory[pairs] = Math.min(state.memory[pairs] || Infinity, moves);
  bump('memory');
}

export function motionBest() {
  return state.motion;
}

export function recordMotion(score) {
  if (!Number.isInteger(score) || score < 0 || score > 6) return;
  state.motion = Math.max(state.motion || 0, score);
  bump('motion', null, score);
}

export function bodyBest(kind) {
  return state.body[kind] ?? null;
}

// freeze 記的是秒數，越少越好；沒有過關時傳 null
export function recordBody(kind, value) {
  if (!BODY_GAMES.includes(kind)) return;
  if (Number.isInteger(value)) {
    const old = state.body[kind];
    state.body[kind] = old == null ? value : kind === 'freeze' ? Math.min(old, value) : Math.max(old, value);
  }
  bump('motion');
}

export function recordBattle() {
  bump('battle');
}

export function hasTalked(animalId) {
  return !!state.talk[animalId];
}

export function recordTalk(animalId) {
  if (!VALID_ANIMALS.has(animalId)) return;
  state.talk[animalId] = true;
  bump('talk', animalId);
}

export function resetProgress() {
  state = empty();
  save();
}

export const TOTAL_SCENES = ANIMALS.length * VALID_SCENES.size;
