import { ANIMALS, SCENES, TIMES, WEATHERS, BADGES, RANCH } from './data.js';
import { animalSVG, sceneSVG, badgeSVG } from './art.js';
import { loadLiveContext, liveContext } from './context.js';
import * as store from './store.js';
import { startScan, stopScan, cameraSupport } from './scan.js';
import { PHOTOS } from './photos.js';
import { Q2, QUIZ, SORT, REACT } from './extra.js';
import { sfx, speak, stopSpeech, settings, setSetting, canSpeak } from './sound.js';
import { createMore } from './more.js';
import { createMotion } from './motion.js';
import { createBody } from './body.js';
import { NPC_NAME, TALK, npcSVG, setPose } from './npc.js';
import { REWARDS, CERTS, MEDAL_PHOTO, rewardIcon } from './rewards.js';

const view = document.getElementById('view');
const scanner = document.getElementById('scanner');
const arBox = document.getElementById('ar');
const scanStatus = document.getElementById('scan-status');
const scanSheet = document.getElementById('scan-sheet');
const scanFrame = document.getElementById('scan-frame');
const ctxLabel = document.getElementById('ctx');
const scanCtx = document.getElementById('scan-ctx');

const byId = Object.fromEntries(ANIMALS.map(a => [a.id, a]));
const timeLabel = id => TIMES.find(t => t.id === id).label;
const weatherLabel = id => WEATHERS.find(w => w.id === id).label;
const sceneKey = c => `${c.time}-${c.weather}`;

let chosen = null;
let play = null;

const more = createMore({ view, byId, photoTag, setTabs, dotsHTML, thumbHTML, buzz, shuffle, notFound, afterRender, currentCtx, photoName, canSpeak });

const motion = createMotion({ view, setTabs, shuffle, buzz, afterRender, sayBtn: more.sayBtn, cameraSupport, errorText: k => ERRORS[k] || ERRORS.failed });

const body = createBody({ view, setTabs, shuffle, notFound, afterRender, cameraSupport, errorText: k => ERRORS[k] || ERRORS.failed, byId, photoTag });

function readAloud() {
  const root = scanner.hidden ? view : scanSheet;
  speak([...root.querySelectorAll('[data-read]')].map(e => e.textContent.trim()).join('。').replace(/([。？！，])。/g, '$1'));
}

function afterRender() {
  stopSpeech();
  if (settings().read) readAloud();
}

const toast = document.getElementById('toast');
let toastTimer = null;

store.onDaily((done, all) => {
  toast.textContent = all ? '今天的任務全部完成了！' : `每日任務完成：${done.map(t => t.text).join('、')}`;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3600);
});

const soundBtn = document.getElementById('sound-btn');
const soundPanel = document.getElementById('sound-panel');

function renderSound() {
  const s = settings();
  soundBtn.classList.toggle('off', !s.sound);
  soundPanel.innerHTML = [['sound', '音效', '答題和動物叫聲'], ...(canSpeak ? [['read', '自動朗讀', '題目出現時唸出來']] : [])]
    .map(([k, n, d]) => `<button type="button" role="switch" aria-checked="${s[k]}" data-set="${k}"><span>${n}<small>${d}</small></span><i></i></button>`).join('');
}

function toggleSound(open) {
  soundPanel.hidden = !open;
  soundBtn.setAttribute('aria-expanded', String(open));
}

soundBtn.addEventListener('click', () => toggleSound(soundPanel.hidden));
soundPanel.addEventListener('click', e => {
  const b = e.target.closest('[data-set]');
  if (!b) return;
  const k = b.dataset.set;
  setSetting(k, !settings()[k]);
  renderSound();
  if (k === 'sound') sfx('ok');
  if (k === 'read') {
    if (quiz && quiz.phase === 'q') renderQuiz();
    else afterRender();
  }
});
document.addEventListener('click', e => {
  if (!soundPanel.hidden && e.target.isConnected && !e.target.closest('.top')) toggleSound(false);
});
renderSound();

function currentCtx() {
  return chosen || { time: liveContext().time, weather: liveContext().weather };
}

function photoTag(name, extra = '') {
  return `<img class="photo ${extra}" src="assets/scenes/${name}.webp" alt="" decoding="async">`;
}

function photoName(id, ctx) {
  const exact = `${id}-${sceneKey(ctx)}`;
  if (PHOTOS.has(exact)) return exact;
  const pose = SCENES[id][sceneKey(ctx)].pose;
  const keys = Object.keys(SCENES[id]).filter(k => SCENES[id][k].pose === pose && PHOTOS.has(`${id}-${k}`));
  const best = keys.find(k => k.startsWith(ctx.time + '-')) || keys.find(k => k.endsWith('-' + ctx.weather)) || keys[0];
  return best ? `${id}-${best}` : exact;
}

function thumbHTML(id, extra = '') {
  const n = photoName(id, { time: 'morning', weather: 'cool' });
  return PHOTOS.has(n) ? `<div class="thumb-photo ${extra}">${photoTag(n)}</div>` : animalFigure(id, 'active', `thumb ${extra}`);
}

function animalFigure(id, pose, extra = '') {
  return `<div class="figure figure-${id} ${pose === 'rest' ? 'is-rest' : ''} ${extra}">${animalSVG(id)}</div>`;
}

function poseFor(id, ctx) {
  return SCENES[id][sceneKey(ctx)].pose;
}

function updateHeaderCtx() {
  const c = liveContext();
  const temp = c.temp != null ? ` ${c.temp}°C` : '';
  ctxLabel.textContent = `${RANCH.place}\n${timeLabel(c.time)}・${weatherLabel(c.weather)}${temp}`;
}

function setTabs(name) {
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === name));
}

function homeView() {
  const c = liveContext();
  const ctx = { time: c.time, weather: c.weather };
  setTabs('home');
  view.innerHTML = `
  <section class="hero">
    <p class="eyebrow">飛牛牧場 × 互動遊戲</p>
    <h1>動物作息<br>大挑戰</h1>
    <p class="lead">早晨、正午、傍晚，動物們在做的事都不一樣。掃描觀察牌，看看牠們現在正在做什麼。</p>
  </section>
  ${PHOTOS.has('hero') ? `<div class="stage stage-hero has-photo">${photoTag('hero')}</div>` : `<div class="stage stage-hero">
    ${sceneSVG(ctx.time, ctx.weather)}
    ${animalFigure('cow', poseFor('cow', ctx), 'pos-cow')}
    ${animalFigure('goat', poseFor('goat', ctx), 'pos-goat')}
    ${animalFigure('rabbit', poseFor('rabbit', ctx), 'pos-rabbit')}
  </div>`}
  <section class="block">
    <p class="now">現在的牧場　${timeLabel(ctx.time)}・${weatherLabel(ctx.weather)}${c.temp != null ? `　體感 ${c.temp}°C` : ''}${c.source === 'estimate' ? '　（離線，依季節估計）' : ''}</p>
    <a class="btn btn-primary" href="#/scan">開始觀察</a>
  </section>
  <section class="block">${more.dailyHTML()}</section>
  <section class="block how">
    <h2>怎麼玩</h2>
    <ol class="steps">
      <li><span class="num">01</span><div><h3>選時間</h3><p>早晨、正午、傍晚。預設是現在的時間，也可以自己切換。</p></div></li>
      <li><span class="num">02</span><div><h3>看天氣</h3><p>炎熱或涼爽。預設抓飛牛牧場附近的即時天氣。</p></div></li>
      <li><span class="num">03</span><div><h3>掃描圖案</h3><p>用手機對準動物觀察牌，動物和飼養員小牧會出現在牌子上，點一點就能和他們互動。</p></div></li>
      <li><span class="num">04</span><div><h3>觀察與選擇</h3><p>判斷動物現在的狀態，選出最適合的做法。</p></div></li>
      <li><span class="num">05</span><div><h3>回饋與徽章</h3><p>了解背後的原因，收集動物圖鑑和徽章。</p></div></li>
    </ol>
  </section>
  <section class="block">
    <h2>更多玩法</h2>
    <a class="more-row" href="#/games"><span>快問快答</span><span class="more-sub">每種動物 6 題是非題，10 秒內作答</span></a>
    <a class="more-row" href="#/games"><span>作息排排看</span><span class="more-sub">把動物的活動放到早晨、正午、傍晚</span></a>
    <a class="more-row" href="#/motion"><span>體感挑戰</span><span class="more-sub">打開鏡頭，用動作回答</span></a>
    <a class="more-row" href="#/games"><span>體感小遊戲</span><span class="more-sub">接牧草、模仿秀、安靜觀察員</span></a>
    <a class="more-row" href="#/memory"><span>記憶翻牌</span><span class="more-sub">找出一樣的牧場照片</span></a>
    <a class="more-row" href="#/battle"><span>雙人對戰</span><span class="more-sub">兩個人用一支手機搶答</span></a>
    <a class="more-row" href="#/badges"><span>集徽章換好禮</span><span class="more-sub">集滿徽章可兌換牧場小點心與證書</span></a>
  </section>
  <section class="block print">
    <h2>手上沒有觀察牌？</h2>
    <p>下載三張觀察牌，用 A4 列印後就能試玩。</p>
    <a class="btn" href="assets/cards.pdf" download="動物觀察牌.pdf">下載觀察牌 PDF</a>
  </section>
  <footer class="foot">
    <p>第十二組　動物作息大挑戰</p>
    <p>遊戲內容僅供教學展示，實際動物照護以牧場專業人員的指引為準。</p>
  </footer>`;
}

function stageHTML(id, ctx, withBubble = true) {
  const s = SCENES[id][sceneKey(ctx)];
  const pn = photoName(id, ctx);
  if (PHOTOS.has(pn)) {
    return `<div class="stage stage-play has-photo">${photoTag(pn)}${withBubble ? `<p class="bubble">${s.state}</p>` : ''}</div>`;
  }
  return `<div class="stage stage-play">
    ${sceneSVG(ctx.time, ctx.weather)}
    ${withBubble ? `<p class="bubble">${s.state}</p>` : ''}
    ${animalFigure(id, s.pose, 'pos-solo')}
  </div>`;
}

function segHTML(name, items, current) {
  return `<div class="seg" role="radiogroup" aria-label="${name === 'time' ? '時段' : '天氣'}">
    ${items.map(i => `<button type="button" role="radio" aria-checked="${i.id === current}" data-${name}="${i.id}" class="${i.id === current ? 'on' : ''}">${i.label}</button>`).join('')}
  </div>`;
}

function playView(id, forcedKey) {
  const a = byId[id];
  if (!a) return notFound();
  setTabs('scan');
  store.markSeen(id);
  if (forcedKey && SCENES[id][forcedKey]) {
    const [time, weather] = forcedKey.split('-');
    chosen = { time, weather };
  }
  play = { id, phase: 'intro', choice: null, qi: 0 };
  renderPlay();
}

function roundQuestions(id, key) {
  const s = SCENES[id][key];
  return [{ question: s.question, options: s.options }, Q2[id][key]];
}

function buzz(ok) {
  sfx(ok ? 'ok' : 'no');
  try { navigator.vibrate && navigator.vibrate(ok ? 18 : [30, 60, 30]); } catch {}
}

function reactionFor(id) {
  const list = REACT[id];
  return list[Math.floor(Math.random() * list.length)];
}

function photoStage(id, ctx, bubble, extra = '') {
  const pn = photoName(id, ctx);
  if (PHOTOS.has(pn)) return `<div class="stage stage-play has-photo ${extra}">${photoTag(pn)}${bubble ? `<p class="bubble">${bubble}</p>` : ''}</div>`;
  return stageHTML(id, ctx);
}

function dotsHTML(qi, total) {
  return `<div class="dots" aria-label="第 ${qi + 1} 題，共 ${total} 題">${Array.from({ length: total }, (_, i) => `<i class="${i < qi ? 'done' : i === qi ? 'on' : ''}"></i>`).join('')}<span>第 ${qi + 1} / ${total} 題</span></div>`;
}

function moreGamesHTML(a) {
  const best = store.quizBest(a.id);
  return `<div class="more">
    <p class="more-title">${a.name}的其他玩法</p>
    <a class="more-row" href="#/quiz/${a.id}"><span>快問快答</span><span class="more-sub">${best == null ? '6 題是非題，限時作答' : `最佳 ${best} / 6`}</span></a>
    <a class="more-row" href="#/sort/${a.id}"><span>作息排排看</span><span class="more-sub">${store.sortDone(a.id) ? '已完成' : '把活動放到對的時段'}</span></a>
    <a class="more-row" href="#/feed/${a.id}"><span>餵食分類</span><span class="more-sub">${store.feedBest(a.id) == null ? '哪些能吃、哪些不能吃' : `最佳 ${store.feedBest(a.id)} / 6`}</span></a>
  </div>`;
}

function renderPlay() {
  const a = byId[play.id];
  const ctx = currentCtx();
  const key = sceneKey(ctx);
  const s = SCENES[a.id][key];
  const qs = roundQuestions(a.id, key);
  const head = `<p class="eyebrow">No.${a.no}　${a.name}</p>`;
  if (play.phase === 'intro') {
    view.innerHTML = `
    <section class="play">
      ${head}
      <h1 class="title-sm">${timeLabel(ctx.time)}・${weatherLabel(ctx.weather)}的${a.name}</h1>
      ${photoStage(a.id, ctx, s.state)}
      <div class="controls">
        <div class="control"><span class="control-label">時段</span>${segHTML('time', TIMES, ctx.time)}</div>
        <div class="control"><span class="control-label">天氣</span>${segHTML('weather', WEATHERS, ctx.weather)}</div>
        <p class="hint">${chosen ? '已切換成你選的情境。' : '依照現在的時間和牧場天氣選好情境，也可以自己切換。'}${store.isCorrect(a.id, key) ? '　這個情境你已經完成了。' : ''}</p>
      </div>
      <p class="situation" data-read>${s.situation}</p>
      <div class="say-row">${more.sayBtn()}</div>
      <p class="tip-line"><span>小知識</span>${s.tip}</p>
      <button type="button" class="btn btn-primary" data-act="start">開始挑戰（2 題）</button>
    </section>`;
  } else if (play.phase === 'question') {
    const q = qs[play.qi];
    view.innerHTML = `
    <section class="play">
      ${head}
      ${dotsHTML(play.qi, qs.length)}
      ${photoStage(a.id, ctx, s.state, 'stage-mini')}
      <h1 class="question" data-read>${q.question}</h1>
      <div class="say-row">${more.sayBtn()}</div>
      <div class="options">
        ${q.options.map((o, i) => `<button type="button" class="option" data-opt="${i}"><span class="letter">${'ABC'[i]}</span><span data-read>${o.text}</span></button>`).join('')}
      </div>
      <button type="button" class="link" data-act="back">回到情境</button>
    </section>`;
  } else {
    const q = qs[play.qi];
    const o = q.options[play.choice];
    const ok = !!o.correct;
    const last = play.qi === qs.length - 1;
    const badges = play.newBadges || [];
    view.innerHTML = `
    <section class="play result ${ok ? 'is-ok' : 'is-no'}">
      ${head}
      ${dotsHTML(play.qi, qs.length)}
      ${photoStage(a.id, ctx, ok ? play.reaction : s.state, ok ? 'stage-mini cheer' : 'stage-mini')}
      <p class="verdict" data-read>${ok ? (last ? '這一回合完成了' : '答對了') : '再想想看'}</p>
      <p class="result-q">${q.question}</p>
      <div class="answer">
        <p class="answer-label">你的選擇</p>
        <p class="answer-text">${o.text}</p>
        <p class="answer-note" data-read>${o.note}</p>
      </div>
      ${ok ? '' : `<p class="retry-hint">想一想${a.name}在${timeLabel(ctx.time)}、${weatherLabel(ctx.weather)}的時候需要什麼，再試一次。</p>`}
      ${badges.map(b => earnedHTML(b)).join('')}
      <div class="actions">
        ${!ok ? `<button type="button" class="btn btn-primary" data-act="retry">再試一次</button>`
          : !last ? `<button type="button" class="btn btn-primary" data-act="next-q">下一題</button>`
          : `<button type="button" class="btn btn-primary" data-act="next">換一個情境</button><a class="btn" href="#/scan">回到觀察</a>`}
      </div>
      ${ok && last ? moreGamesHTML(a) : ''}
    </section>`;
    if (badges.length) sfx('win');
    play.newBadges = [];
  }
  window.scrollTo(0, 0);
  afterRender();
}

function nextScene(id) {
  const ctx = currentCtx();
  const order = [];
  for (const t of TIMES) for (const w of WEATHERS) order.push(`${t.id}-${w.id}`);
  const start = order.indexOf(sceneKey(ctx));
  for (let i = 1; i <= order.length; i++) {
    const k = order[(start + i) % order.length];
    if (!store.isCorrect(id, k)) return k;
  }
  return order[(start + 1) % order.length];
}

view.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.say != null) {
    if (quiz && quiz.phase === 'q' && !quiz.untimed) { quiz.untimed = true; renderQuiz(); }
    readAloud();
    return;
  }
  if (more.onClick(t) || motion.onClick(t) || body.onClick(t)) return;
  if (quiz && view.querySelector('.quiz')) return onQuizClick(t);
  if (sorter && view.querySelector('.sorter')) return onSortClick(t);
  if (!play || !view.querySelector('.play')) return;
  if (t.dataset.time) { chosen = { ...currentCtx(), time: t.dataset.time }; renderPlay(); return; }
  if (t.dataset.weather) { chosen = { ...currentCtx(), weather: t.dataset.weather }; renderPlay(); return; }
  if (t.dataset.opt != null) {
    const key = sceneKey(currentCtx());
    const q = roundQuestions(play.id, key)[play.qi];
    const i = parseInt(t.dataset.opt, 10);
    if (!(i >= 0 && i < q.options.length)) return;
    const ok = !!q.options[i].correct;
    play.choice = i;
    play.reaction = reactionFor(play.id);
    play.newBadges = ok && play.qi === 1 ? store.recordCorrect(play.id, key) : [];
    buzz(ok);
    play.phase = 'result';
    renderPlay();
    return;
  }
  const act = t.dataset.act;
  if (act === 'start') { play.qi = 0; play.phase = 'question'; renderPlay(); }
  if (act === 'retry') { play.phase = 'question'; renderPlay(); }
  if (act === 'next-q') { play.qi += 1; play.phase = 'question'; renderPlay(); }
  if (act === 'back') { play.phase = 'intro'; renderPlay(); }
  if (act === 'next') {
    const [time, weather] = nextScene(play.id).split('-');
    chosen = { time, weather };
    play.qi = 0;
    play.phase = 'intro';
    renderPlay();
  }
});

let quiz = null;
let quizTimer = null;
const QUIZ_SECONDS = 10;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function stopQuizTimer() {
  if (quizTimer) { clearTimeout(quizTimer); quizTimer = null; }
}

function quizView(id) {
  const a = byId[id];
  if (!a) return notFound();
  setTabs('games');
  quiz = { id, items: shuffle(QUIZ[id]), i: 0, score: 0, streak: 0, best: 0, phase: 'q', answer: null };
  renderQuiz();
}

function renderQuiz() {
  stopQuizTimer();
  const a = byId[quiz.id];
  const n = quiz.items.length;
  if (quiz.phase === 'end') {
    const stars = quiz.score >= 6 ? 3 : quiz.score >= 4 ? 2 : quiz.score >= 2 ? 1 : 0;
    view.innerHTML = `
    <section class="quiz page">
      <p class="eyebrow">快問快答　${a.name}</p>
      <div class="score"><span class="big">${quiz.score}</span><span> / ${n}</span></div>
      <div class="stars" aria-label="${stars} 顆星">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < stars ? 'on' : ''}" aria-hidden="true"><path d="M12 3.5 L14.6 9 L20.5 9.6 L16 13.6 L17.3 19.5 L12 16.5 L6.7 19.5 L8 13.6 L3.5 9.6 L9.4 9 Z"/></svg>`).join('')}</div>
      <p class="lead">${quiz.score === n ? `全對！你是${a.name}專家。` : quiz.score >= 4 ? '很不錯，再玩一次挑戰全對。' : '多看幾次圖鑑，再來挑戰。'}最高連續答對 ${quiz.best} 題。</p>
      ${(quiz.newBadges || []).map(b => earnedHTML(b)).join('')}
      <div class="actions">
        <button type="button" class="btn btn-primary" data-q="again">再玩一次</button>
        <a class="btn" href="#/games">換一種動物</a>
      </div>
      <a class="link" href="#/book/${a.id}">看${a.name}圖鑑</a>
    </section>`;
    return;
  }
  const item = quiz.items[quiz.i];
  const answered = quiz.phase === 'a';
  const ok = answered && quiz.answer === item.answer;
  const timeout = answered && quiz.answer === null;
  const untimed = quiz.untimed || settings().read;
  view.innerHTML = `
  <section class="quiz page">
    <p class="eyebrow">快問快答　${a.name}</p>
    ${dotsHTML(quiz.i, n)}
    ${untimed ? '<p class="hint untimed">朗讀的題目不限時</p>' : `<div class="timer ${answered ? 'stopped' : ''}"><span style="animation-duration:${QUIZ_SECONDS}s"></span></div>`}
    <p class="streak">${quiz.streak >= 2 ? `連續答對 ${quiz.streak} 題` : '&nbsp;'}</p>
    <h1 class="statement"${answered ? '' : ' data-read'}>${item.text}</h1>
    ${answered ? '' : `<div class="say-row">${more.sayBtn()}</div>`}
    <div class="ox">
      <button type="button" class="ox-btn ${answered && item.answer === true ? 'is-answer' : ''} ${answered && quiz.answer === true && !ok ? 'is-wrong' : ''}" data-q="o" ${answered ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/></svg><span>對</span></button>
      <button type="button" class="ox-btn ${answered && item.answer === false ? 'is-answer' : ''} ${answered && quiz.answer === false && !ok ? 'is-wrong' : ''}" data-q="x" ${answered ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18"/></svg><span>錯</span></button>
    </div>
    ${answered ? `<div class="quiz-feedback ${ok ? 'is-ok' : 'is-no'}"><p class="verdict-sm" data-read>${ok ? '答對了' : timeout ? '時間到' : '答錯了'}</p><p data-read>${item.note}</p></div>
    <button type="button" class="btn btn-primary" data-q="next">${quiz.i === n - 1 ? '看成績' : '下一題'}</button>` : ''}
  </section>`;
  if (!answered && !untimed) {
    quizTimer = setTimeout(() => { if (quiz && quiz.phase === 'q') answerQuiz(null); }, QUIZ_SECONDS * 1000);
  }
  window.scrollTo(0, 0);
  afterRender();
}

function answerQuiz(value) {
  const item = quiz.items[quiz.i];
  const ok = value === item.answer;
  quiz.answer = value;
  quiz.phase = 'a';
  if (ok) { quiz.score += 1; quiz.streak += 1; quiz.best = Math.max(quiz.best, quiz.streak); } else { quiz.streak = 0; }
  buzz(ok);
  renderQuiz();
}

function onQuizClick(t) {
  const q = t.dataset.q;
  if (!q) return;
  if (q === 'o' && quiz.phase === 'q') answerQuiz(true);
  if (q === 'x' && quiz.phase === 'q') answerQuiz(false);
  if (q === 'next') {
    if (quiz.i === quiz.items.length - 1) {
      quiz.phase = 'end';
      quiz.newBadges = store.recordQuiz(quiz.id, quiz.score);
      sfx('win');
    } else {
      quiz.i += 1;
      quiz.phase = 'q';
      quiz.answer = null;
      quiz.untimed = false;
    }
    renderQuiz();
  }
  if (q === 'again') quizView(quiz.id);
}

let sorter = null;

function sortView(id) {
  const a = byId[id];
  if (!a) return notFound();
  setTabs('games');
  let cards = shuffle(SORT[id].map((c, i) => ({ ...c, k: i })));
  while (cards.every((c, i) => c.time === TIMES[i].id)) cards = shuffle(cards);
  sorter = { id, cards, place: { morning: null, noon: null, evening: null }, pick: null, checked: false };
  renderSort();
}

const SUN = {
  morning: '<path d="M3 17 H21"/><path d="M7 17 A5 5 0 0 1 17 17"/><path d="M12 8 V10 M5.5 11 L7 12.3 M18.5 11 L17 12.3"/>',
  noon: '<circle cx="12" cy="12" r="4"/><path d="M12 3 V5 M12 19 V21 M3 12 H5 M19 12 H21 M5.6 5.6 L7 7 M17 17 L18.4 18.4 M5.6 18.4 L7 17 M17 7 L18.4 5.6"/>',
  evening: '<path d="M3 17 H21"/><path d="M8 17 A4 4 0 0 1 16 17"/><path d="M4 20.5 H20"/>'
};

function renderSort() {
  const a = byId[sorter.id];
  const placed = new Set(Object.values(sorter.place).filter(v => v != null));
  const allPlaced = placed.size === 3;
  const allRight = sorter.checked && TIMES.every(t => sorter.place[t.id] != null && sorter.cards[sorter.place[t.id]].time === t.id);
  view.innerHTML = `
  <section class="sorter page">
    <p class="eyebrow">作息排排看　${a.name}</p>
    <h1 class="title-sm">${a.name}一天會做什麼？</h1>
    <p class="hint">先點一張卡片，再點它該放的時段。點已放好的卡片可以拿回來。</p>
    <div class="slots">
      ${TIMES.map(t => {
        const ci = sorter.place[t.id];
        const state = sorter.checked && ci != null ? (sorter.cards[ci].time === t.id ? 'right' : 'wrong') : '';
        return `<button type="button" class="slot ${ci != null ? 'filled' : ''} ${state}" data-slot="${t.id}">
          <span class="slot-head"><svg viewBox="0 0 24 24" aria-hidden="true">${SUN[t.id]}</svg>${t.label}</span>
          <span class="slot-body">${ci != null ? sorter.cards[ci].text : '放在這裡'}</span>
        </button>`;
      }).join('')}
    </div>
    <div class="cards">
      ${sorter.cards.map((c, i) => placed.has(i) ? '' : `<button type="button" class="card ${sorter.pick === i ? 'picked' : ''}" data-card="${i}">${c.text}</button>`).join('')}
    </div>
    ${allRight ? `<div class="quiz-feedback is-ok"><p class="verdict-sm">全部正確</p><p>${a.name}的作息會跟著時間和溫度改變：涼爽的時候活動，最熱的時候休息。</p></div>
      ${(sorter.newBadges || []).map(b => earnedHTML(b)).join('')}
      <div class="actions"><a class="btn btn-primary" href="#/games">玩其他動物</a><a class="btn" href="#/quiz/${a.id}">挑戰快問快答</a></div>`
      : sorter.checked ? `<div class="quiz-feedback is-no"><p class="verdict-sm">還差一點</p><p>標示錯誤的卡片再換個位置試試看。</p></div>`
      : ''}
    ${!allRight ? `<button type="button" class="btn btn-primary" data-s="check" ${allPlaced ? '' : 'disabled'}>檢查答案</button>` : ''}
  </section>`;
}

function onSortClick(t) {
  if (t.dataset.card != null) {
    const i = parseInt(t.dataset.card, 10);
    sorter.pick = sorter.pick === i ? null : i;
    renderSort();
    return;
  }
  if (t.dataset.slot) {
    const slot = t.dataset.slot;
    if (!(slot in sorter.place)) return;
    sorter.checked = false;
    if (sorter.pick != null) {
      sorter.place[slot] = sorter.pick;
      sorter.pick = null;
    } else if (sorter.place[slot] != null) {
      sorter.place[slot] = null;
    }
    renderSort();
    return;
  }
  if (t.dataset.s === 'check') {
    sorter.checked = true;
    const ok = TIMES.every(x => sorter.cards[sorter.place[x.id]].time === x.id);
    buzz(ok);
    sorter.newBadges = ok ? store.recordSort(sorter.id) : [];
    renderSort();
  }
}

function gamesView() {
  setTabs('games');
  view.innerHTML = `
  <section class="page">
    <p class="eyebrow">遊戲</p>
    <h1 class="title">更多玩法</h1>
    ${more.dailyHTML()}
    <h2 class="games-h">打開鏡頭，動一動</h2>
    <a class="more-row" href="#/motion"><span>體感挑戰</span><span class="more-sub">${store.motionBest() == null ? '打開鏡頭，用動作回答' : `最佳 ${store.motionBest()} / 6`}</span></a>
    ${body.rowsHTML()}
    <h2 class="games-h">一起玩</h2>
    <a class="more-row" href="#/battle"><span>雙人對戰</span><span class="more-sub">兩個人用一支手機搶答</span></a>
    <a class="more-row" href="#/memory"><span>記憶翻牌</span><span class="more-sub">${store.memoryBest(4) || store.memoryBest(6) ? [4, 6].filter(n => store.memoryBest(n)).map(n => `${n} 對最佳 ${store.memoryBest(n)} 次`).join('、') : '找出一樣的牧場照片'}</span></a>
    <h2 class="games-h">選一種動物</h2>
    <ul class="game-list">
      ${ANIMALS.map(a => {
        const best = store.quizBest(a.id);
        return `<li class="game-row">
          ${thumbHTML(a.id)}
          <div class="game-text">
            <p class="book-no">No.${a.no}</p>
            <p class="book-name">${a.name}</p>
            <div class="game-links">
              <a href="#/quiz/${a.id}" class="chip">快問快答<span>${best == null ? '' : `${best}/6`}</span></a>
              <a href="#/sort/${a.id}" class="chip">作息排排看<span>${store.sortDone(a.id) ? '完成' : ''}</span></a>
              <a href="#/feed/${a.id}" class="chip">餵食分類<span>${store.feedBest(a.id) == null ? '' : `${store.feedBest(a.id)}/6`}</span></a>
              <a href="#/meet/${a.id}" class="chip">和小牧聊聊<span>${store.hasTalked(a.id) ? '完成' : ''}</span></a>
              <a href="#/play/${a.id}" class="chip">情境挑戰<span>${store.correctCount(a.id)}/6</span></a>
            </div>
          </div>
        </li>`;
      }).join('')}
    </ul>
  </section>`;
}

function bookView() {
  setTabs('book');
  view.innerHTML = `
  <section class="page">
    <p class="eyebrow">圖鑑</p>
    <h1 class="title">牧場動物圖鑑</h1>
    <p class="lead">掃描觀察牌就能解鎖，完成的情境會記錄在這裡。</p>
    <ul class="book-list">
      ${ANIMALS.map(a => {
        const seen = store.isSeen(a.id);
        return `<li><a href="#/book/${a.id}" class="book-row ${seen ? '' : 'locked'}">
          ${thumbHTML(a.id)}
          <div class="book-text">
            <p class="book-no">No.${a.no}</p>
            <p class="book-name">${a.name}</p>
            <p class="book-sub">${seen ? `完成 ${store.correctCount(a.id)} / 6 個情境` : '尚未觀察'}</p>
          </div>
        </a></li>`;
      }).join('')}
    </ul>
  </section>`;
}

function bookDetail(id) {
  const a = byId[id];
  if (!a) return notFound();
  setTabs('book');
  const seen = store.isSeen(a.id);
  if (!seen) {
    view.innerHTML = `
    <section class="page">
      <a class="link back" href="#/book">← 圖鑑</a>
      <p class="eyebrow">No.${a.no}</p>
      <h1 class="title">還沒遇見${a.name}</h1>
      <div class="detail-art locked">${thumbHTML(a.id, 'wide')}</div>
      <p class="lead">掃描 No.${a.no} 觀察牌，就能解鎖${a.name}的圖鑑。</p>
      <div class="actions">
        <a class="btn btn-primary" href="#/scan">去掃描</a>
        <a class="btn" href="#/play/${a.id}">沒有觀察牌，直接開始</a>
      </div>
    </section>`;
    return;
  }
  view.innerHTML = `
  <section class="page">
    <a class="link back" href="#/book">← 圖鑑</a>
    <p class="eyebrow">No.${a.no}　<i>${a.latin}</i></p>
    <h1 class="title">${a.name}</h1>
    <div class="detail-art">${thumbHTML(a.id, 'wide')}</div>
    <p class="lead">${a.intro}</p>
    <ol class="facts">
      ${a.facts.map((f, i) => `<li><span class="num">0${i + 1}</span><div><h3>${f.title}</h3><p>${f.text}</p></div></li>`).join('')}
    </ol>
    <h2>情境紀錄</h2>
    <p class="hint">點一下格子，就能玩那個情境。</p>
    <div class="grid" role="table">
      <div class="g-head" role="row"><span></span>${WEATHERS.map(w => `<span role="columnheader">${w.label}</span>`).join('')}</div>
      ${TIMES.map(t => `<div class="g-row" role="row"><span class="g-label" role="rowheader">${t.label}</span>${WEATHERS.map(w => {
        const k = `${t.id}-${w.id}`;
        const done = store.isCorrect(a.id, k);
        return `<a role="cell" class="cell ${done ? 'done' : ''}" href="#/play/${a.id}/${k}" aria-label="${t.label}${w.label}${done ? '，已答對' : '，尚未答對'}">${done ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 L10 17 L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</a>`;
      }).join('')}</div>`).join('')}
    </div>
    <a class="btn btn-primary" href="#/play/${a.id}">開始${a.name}情境挑戰</a>
    ${moreGamesHTML(a)}
  </section>`;
}

function medalHTML(b, earned, extra = '') {
  const p = MEDAL_PHOTO[b.id];
  const inner = p && PHOTOS.has(p) ? `<img src="assets/scenes/${p}.webp" alt="" decoding="async">` : badgeSVG(b.icon, earned);
  return `<span class="medal ${earned ? 'on' : 'off'} ${extra}">${inner}${earned ? '' : '<i class="medal-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11 V8 A3 3 0 0 1 15 8 V11"/></svg></i>'}</span>`;
}

function earnedHTML(b) {
  return `<div class="earned">${medalHTML(b, true, 'medal-sm')}<div><p class="earned-label">獲得新徽章</p><p class="earned-name">${b.name}</p></div></div>`;
}

function fmtDate(t) {
  const d = new Date(t);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function rewardRowHTML(r, count) {
  const ok = count >= r.need;
  const v = store.voucher(r.id);
  let action;
  if (!ok) action = `<span class="r-state">還差 ${r.need - count} 枚</span>`;
  else if (r.type === 'cert') action = `<a class="r-btn" href="#/cert/${r.id}">領取證書</a>`;
  else if (!v) action = `<a class="r-btn on" href="#/voucher/${r.id}">領取兌換券</a>`;
  else if (v.used) action = `<a class="r-btn done" href="#/voucher/${r.id}">已兌換</a>`;
  else action = `<a class="r-btn on" href="#/voucher/${r.id}">查看兌換券</a>`;
  return `<li class="reward ${ok ? 'unlocked' : ''}">
    <span class="r-icon">${rewardIcon(r.icon)}</span>
    <div class="r-text"><p class="r-need">集滿 ${r.need} 枚</p><p class="r-name">${r.name}</p></div>
    ${action}
  </li>`;
}

function badgesView() {
  setTabs('badges');
  const earned = store.earnedBadges();
  const count = earned.size;
  const next = REWARDS.find(r => r.need > count);
  view.innerHTML = `
  <section class="page">
    <p class="eyebrow">徽章與兌換</p>
    <h1 class="title">我的徽章</h1>
    <div class="progress">
      <p><span class="big">${count}</span> / ${BADGES.length} 枚徽章</p>
      <div class="bar"><span style="width:${Math.round(count / BADGES.length * 100)}%"></span></div>
      <p class="hint">${next ? `再收集 ${next.need - count} 枚，就能兌換「${next.name}」。` : '全部集滿了，恭喜你成為飛牛小牧場主。'}</p>
    </div>
    <ul class="medals">
      ${BADGES.map(b => `<li class="${earned.has(b.id) ? 'earned-b' : ''}">${medalHTML(b, earned.has(b.id))}<p class="b-name">${b.name}</p><p class="b-rule">${earned.has(b.id) ? '已獲得' : b.rule}</p></li>`).join('')}
    </ul>
    <h2 class="rewards-title">集徽章，換牧場好禮</h2>
    <ul class="rewards">${REWARDS.map(r => rewardRowHTML(r, count)).join('')}</ul>
    <p class="note">以上兌換內容為課堂提案示意，實際獎品與兌換方式需經飛牛牧場評估。兌換紀錄只存在這支手機的瀏覽器中。</p>
    <button type="button" class="link danger" id="reset">清除我的紀錄</button>
  </section>`;
  const btn = document.getElementById('reset');
  btn.addEventListener('click', () => {
    if (btn.dataset.armed) {
      store.resetProgress();
      badgesView();
    } else {
      btn.dataset.armed = '1';
      btn.textContent = '再按一次確認清除（兌換券也會一起清除，無法復原）';
    }
  });
}

function voucherView(id) {
  const r = REWARDS.find(x => x.id === id && x.type === 'voucher');
  if (!r) return notFound();
  setTabs('badges');
  const count = store.earnedBadges().size;
  if (count < r.need) {
    view.innerHTML = `<section class="page"><a class="link back" href="#/badges">← 徽章</a><h1 class="title">還沒集滿</h1><p class="lead">集滿 ${r.need} 枚徽章才能兌換「${r.name}」，目前有 ${count} 枚。</p><a class="btn btn-primary" href="#/games">去玩遊戲</a></section>`;
    return;
  }
  const v = store.issueVoucher(id);
  const name = store.getName();
  view.innerHTML = `
  <section class="page">
    <a class="link back" href="#/badges">← 徽章</a>
    <div class="voucher ${v.used ? 'used' : ''}">
      <div class="v-top">
        <p class="v-brand">飛牛牧場　動物作息大挑戰</p>
        <p class="v-kind">兌換券</p>
      </div>
      <div class="v-body">
        <span class="v-icon">${rewardIcon(r.icon)}</span>
        <p class="v-name">${r.name}</p>
        <p class="v-desc">${r.desc}</p>
      </div>
      <div class="v-cut" aria-hidden="true"></div>
      <dl class="v-meta">
        <div><dt>兌換編號</dt><dd class="v-code">${v.code}</dd></div>
        <div><dt>領取時間</dt><dd>${fmtDate(v.issued)}</dd></div>
        ${name ? `<div><dt>持有人</dt><dd>${name}</dd></div>` : ''}
        <div><dt>狀態</dt><dd class="v-status">${v.used ? `已兌換　${fmtDate(v.used)}` : '可兌換'}</dd></div>
      </dl>
      ${v.used ? '<p class="v-stamp">已兌換</p>' : ''}
    </div>
    ${v.used ? '' : `<p class="hint v-hint">請把這個畫面出示給牧場工作人員。核銷由工作人員操作，按下後就不能再使用。</p>
    <button type="button" class="btn" id="redeem">工作人員核銷</button>`}
    <p class="note">本兌換券為課堂提案示意，實際兌換需經飛牛牧場評估。</p>
  </section>`;
  const btn = document.getElementById('redeem');
  if (btn) btn.addEventListener('click', () => {
    if (btn.dataset.armed) {
      store.redeemVoucher(id);
      buzz(true);
      voucherView(id);
    } else {
      btn.dataset.armed = '1';
      btn.textContent = '確認核銷（核銷後無法復原）';
      btn.classList.add('btn-primary');
    }
  });
}

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

async function drawCert(id, name) {
  const c = CERTS[id];
  const W = 1080, H = 1440;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  try { await document.fonts.load('600 40px "FN Serif"'); await document.fonts.load('400 20px "FN Sans"'); } catch {}
  const serif = '"FN Serif", "Noto Serif TC", serif';
  const sans = '"FN Sans", "PingFang TC", "Noto Sans TC", sans-serif';
  g.fillStyle = '#FBF9F4'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#B08A62'; g.lineWidth = 4; g.strokeRect(48, 48, W - 96, H - 96);
  g.lineWidth = 1.5; g.strokeRect(66, 66, W - 132, H - 132);
  try {
    const img = await loadImage('assets/scenes/hero.webp');
    const x = 120, y = 130, w = W - 240, h = 560;
    g.save();
    const r = 24;
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.clip();
    const s = Math.max(w / img.width, h / img.height);
    g.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
    g.restore();
  } catch {}
  g.textAlign = 'center';
  g.fillStyle = '#6B6358'; g.font = `400 30px ${sans}`;
  g.fillText('飛 牛 牧 場　動 物 作 息 大 挑 戰', W / 2, 780);
  g.fillStyle = '#2B2620'; g.font = `600 96px ${serif}`;
  g.fillText(c.title, W / 2, 900);
  g.fillStyle = '#5E7A4C'; g.font = `600 34px ${serif}`;
  g.fillText('證　書', W / 2, 960);
  g.strokeStyle = '#E2DCD1'; g.lineWidth = 2; g.beginPath(); g.moveTo(240, 1010); g.lineTo(W - 240, 1010); g.stroke();
  g.fillStyle = '#2B2620'; g.font = `600 56px ${serif}`;
  g.fillText(name || '牧場的好朋友', W / 2, 1090);
  g.fillStyle = '#6B6358'; g.font = `400 30px ${sans}`;
  const words = [...c.line];
  let line = '', y = 1170;
  for (const ch of words) {
    if (g.measureText(line + ch).width > W - 300) { g.fillText(line, W / 2, y); line = ''; y += 48; }
    line += ch;
  }
  if (line) g.fillText(line, W / 2, y);
  g.fillStyle = '#9A9184'; g.font = `400 24px ${sans}`;
  g.fillText(`${fmtDate(Date.now()).slice(0, 10)}　第十二組　課堂提案示意`, W / 2, H - 120);
  return new Promise(res => cv.toBlob(b => res(b), 'image/png'));
}

let certUrl = null;

function certView(id) {
  const r = REWARDS.find(x => x.id === id && x.type === 'cert');
  if (!r) return notFound();
  setTabs('badges');
  const count = store.earnedBadges().size;
  if (count < r.need) {
    view.innerHTML = `<section class="page"><a class="link back" href="#/badges">← 徽章</a><h1 class="title">還沒集滿</h1><p class="lead">集滿 ${r.need} 枚徽章才能領取「${r.name}」，目前有 ${count} 枚。</p><a class="btn btn-primary" href="#/games">去玩遊戲</a></section>`;
    return;
  }
  view.innerHTML = `
  <section class="page">
    <a class="link back" href="#/badges">← 徽章</a>
    <p class="eyebrow">電子證書</p>
    <h1 class="title">${CERTS[id].title}</h1>
    <label class="field">
      <span>證書上的名字（可不填，最多 12 個字）</span>
      <input id="cert-name" type="text" maxlength="12" autocomplete="off" value="${store.getName()}">
    </label>
    <p class="hint">名字只會存在這支手機，不會上傳到任何地方。</p>
    <button type="button" class="btn btn-primary" id="make-cert">產生證書</button>
    <div id="cert-out" class="cert-out"></div>
  </section>`;
  const input = document.getElementById('cert-name');
  const out = document.getElementById('cert-out');
  document.getElementById('make-cert').addEventListener('click', async () => {
    const name = store.setName(input.value);
    input.value = name;
    out.innerHTML = '<p class="hint">產生中…</p>';
    const blob = await drawCert(id, name);
    if (!blob) { out.innerHTML = '<p class="hint">證書產生失敗，請再試一次。</p>'; return; }
    if (certUrl) URL.revokeObjectURL(certUrl);
    certUrl = URL.createObjectURL(blob);
    out.innerHTML = `<img src="${certUrl}" alt="${CERTS[id].title}證書">
      <a class="btn" href="${certUrl}" download="flyingcow-certificate.png">下載證書圖片</a>
      <p class="hint">iPhone 請長按上面的證書圖片，選「加入照片」就能存到手機。</p>`;
  });
}

function notFound() {
  setTabs('');
  view.innerHTML = `<section class="page"><h1 class="title">找不到這一頁</h1><a class="btn" href="#/">回首頁</a></section>`;
}

const overlayEls = {};
let arCtx = null;
let dayTimer = null;
let arQuiz = null;

function arContext() {
  return arCtx || currentCtx();
}

const LEAF = '<svg viewBox="0 0 40 40"><path d="M6 34 C6 16 18 6 34 6 C34 24 22 34 6 34 Z" fill="#8FA56F" stroke="#2B2620" stroke-width="2"/><path d="M8 32 L28 12" stroke="#2B2620" stroke-width="1.6" fill="none"/></svg>';
const PAW = '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="26" rx="8" ry="9" fill="#B49B80"/><circle cx="10" cy="14" r="4" fill="#B49B80"/><circle cx="17" cy="9" r="4" fill="#B49B80"/><circle cx="25" cy="9" r="4" fill="#B49B80"/><circle cx="31" cy="15" r="3.6" fill="#B49B80"/></svg>';
const HEART = '<svg viewBox="0 0 40 40"><path d="M20 34 C8 25 4 18 4 13 C4 8 8 5 12.5 5 C16 5 18.5 7 20 10 C21.5 7 24 5 27.5 5 C32 5 36 8 36 13 C36 18 32 25 20 34 Z" fill="#E9B7A6" stroke="#2B2620" stroke-width="2"/></svg>';
const BLADE = i => `<svg viewBox="0 0 20 60" style="left:${100 + i * 66}px;animation-delay:${(i % 4) * -0.5}s"><path d="M10 60 C8 40 4 24 2 6 M10 60 C12 38 15 22 18 10" stroke="#6E8A52" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
const SUN_FX = '<svg viewBox="0 0 120 120"><g class="rays" stroke="#E9A25F" stroke-width="6" stroke-linecap="round">' + Array.from({ length: 12 }, (_, i) => { const t = i * Math.PI / 6; return `<line x1="${60 + Math.cos(t) * 38}" y1="${60 + Math.sin(t) * 38}" x2="${60 + Math.cos(t) * 54}" y2="${60 + Math.sin(t) * 54}"/>`; }).join('') + '</g><circle cx="60" cy="60" r="26" fill="#E9A25F" stroke="#2B2620" stroke-width="3"/></svg>';
const CLOUD = '<svg viewBox="0 0 140 90"><path d="M24 70 C10 70 6 52 20 46 C18 28 40 20 52 32 C58 14 90 14 94 36 C112 32 126 48 116 62 C114 68 108 70 102 70 Z" fill="#FBF9F4" stroke="#2B2620" stroke-width="3"/><path d="M10 84 Q30 78 50 84 T90 84" stroke="#9FB2A8" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
const FX = {
  cow: () => `<span class="puff p1">哞～</span><span class="puff p2">哞～</span><div class="grass">${Array.from({ length: 12 }, (_, i) => BLADE(i)).join('')}</div>`,
  goat: () => `${[0, 1, 2, 3, 4, 5].map(i => `<i class="leaf l${i}">${LEAF}</i>`).join('')}<span class="puff p1">咩～</span><span class="puff p2">咩～</span>`,
  rabbit: () => `<div class="paws">${[0, 1, 2, 3, 4, 5].map(i => `<i class="paw w${i}">${PAW}</i>`).join('')}</div><i class="hop h1">${HEART}</i><i class="hop h2">${HEART}</i><span class="puff p1">嚼嚼～</span>`
};

function buildOverlay(a) {
  const el = document.createElement('div');
  el.className = `ar-card ar-${a.id}`;
  el.style.visibility = 'hidden';
  el.innerHTML = `
    <div class="ar-plate"></div>
    <div class="ar-photo"></div>
    <p class="ar-bubble"></p>
    <div class="ar-weather"><span class="w-hot">${SUN_FX}</span><span class="w-cool">${CLOUD}</span></div>
    <div class="ar-fx">${FX[a.id]()}</div>
    <div class="ar-cheer">${[0, 1, 2, 3, 4].map(i => `<i class="c${i}">${HEART}</i>`).join('')}</div>
    <div class="ar-npc"><p class="ar-npc-say"></p><div class="npc" data-npc>${npcSVG()}</div></div>
    <div class="ar-base">
      <p class="ar-chip"></p>
      <p class="ar-tip"><span>小知識</span><b></b></p>
    </div>`;
  overlayEls[a.id] = el;
  return el;
}

function fillOverlay(a, el, { pop = true, bubble = null } = {}) {
  const ctx = arContext();
  const s = SCENES[a.id][sceneKey(ctx)];
  el.querySelector('.ar-bubble').textContent = bubble || s.state;
  el.querySelector('.ar-bubble').classList.toggle('cheer', !!bubble);
  el.querySelector('.ar-chip').textContent = `${timeLabel(ctx.time)}・${weatherLabel(ctx.weather)}　No.${a.no} ${a.name}`;
  el.querySelector('.ar-tip b').textContent = s.tip;
  el.classList.toggle('is-hot', ctx.weather === 'hot');
  el.classList.toggle('is-cool', ctx.weather !== 'hot');
  if (bubble) {
    el.classList.remove('cheering');
    void el.offsetWidth;
    el.classList.add('cheering');
    clearTimeout(el._cheer);
    el._cheer = setTimeout(() => el.classList.remove('cheering'), 1800);
  }
  const pn = photoName(a.id, ctx);
  const box = el.querySelector('.ar-photo');
  const html = PHOTOS.has(pn) ? photoTag(pn) : animalFigure(a.id, s.pose);
  if (box.dataset.key !== pn) {
    box.dataset.key = pn;
    box.innerHTML = html;
    box.classList.remove('fade');
    void box.offsetWidth;
    box.classList.add('fade');
  }
  if (pop) {
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }
}

let lastFound = null;
let sheetMode = 'talk';
let npcTimer = null;

function npcSay(el, text, pose) {
  const b = el.querySelector('.ar-npc-say');
  b.textContent = text;
  b.classList.remove('on');
  void b.offsetWidth;
  b.classList.add('on');
  setPose(el.querySelector('.npc'), pose);
  clearTimeout(npcTimer);
  npcTimer = setTimeout(() => { b.textContent = '點我或動物試試看'; }, 3600);
}

function showSheet(html) {
  scanSheet.innerHTML = html;
  scanSheet.hidden = false;
}

function hideSheet() {
  stopDay();
  scanSheet.hidden = true;
  scanSheet.innerHTML = '';
}

function renderScanCtx() {
  const ctx = currentCtx();
  const found = store.scannedCount();
  scanCtx.innerHTML = segHTML('time', TIMES, ctx.time) + segHTML('weather', WEATHERS, ctx.weather) +
    `<p class="scan-collect"><span class="pips">${ANIMALS.map(x => `<i class="${store.isScanned(x.id) ? 'on' : ''}"></i>`).join('')}</span>已發現 ${found} / ${ANIMALS.length} 張觀察牌</p>`;
}

function newArQuiz(id) {
  const list = QUIZ[id];
  return { id, item: list[Math.floor(Math.random() * list.length)], answer: undefined };
}

function foundSheet(a, extra = '') {
  const ctx = arContext();
  const s = SCENES[a.id][sceneKey(ctx)];
  if (!arQuiz || arQuiz.id !== a.id) arQuiz = newArQuiz(a.id);
  const q = arQuiz;
  const answered = q.answer !== undefined;
  const ok = answered && q.answer === q.item.answer;
  showSheet(`
    ${extra}
    <div class="sheet-head">
      <div>
        <p class="eyebrow">No.${a.no}　${timeLabel(ctx.time)}・${weatherLabel(ctx.weather)}</p>
        <p class="sheet-title">${a.name}</p>
      </div>
      <button type="button" class="sheet-x" data-sheet="close" aria-label="繼續掃描"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18"/></svg></button>
    </div>
    <div class="seg ar-mode"><button type="button" data-ar="talk" class="${sheetMode === 'talk' ? 'on' : ''}">和${NPC_NAME}聊聊</button><button type="button" data-ar="quiz" class="${sheetMode === 'quiz' ? 'on' : ''}">AR 小問答</button></div>
    ${sheetMode === 'talk' ? more.talkHTML(a, ctx) : `<div class="ar-q">
      <p class="ar-q-text" data-read>${q.item.text}</p>
      ${answered
        ? `<p class="ar-q-res ${ok ? 'is-ok' : 'is-no'}"><b>${ok ? '答對了' : '答錯了'}</b>${q.item.note}</p>
           <button type="button" class="link" data-ar="nextq">再一題</button>`
        : `<div class="ar-q-btns"><button type="button" data-ar="o">對</button><button type="button" data-ar="x">錯</button></div>`}
    </div>`}
    <div class="actions">
      <button type="button" class="btn" data-ar="day">${dayTimer ? '播放中…' : '看牠的一天'}</button>
      <a class="btn btn-primary" href="#/play/${a.id}">開始挑戰</a>
    </div>`);
}

function stopDay() {
  if (dayTimer) { clearInterval(dayTimer); dayTimer = null; }
  arCtx = null;
}

function playDay() {
  if (!lastFound) return;
  const a = byId[lastFound];
  const el = overlayEls[a.id];
  stopDay();
  const weather = currentCtx().weather;
  let i = 0;
  const step = () => {
    if (i >= TIMES.length) {
      stopDay();
      fillOverlay(a, el, { pop: false });
      foundSheet(a);
      return;
    }
    arCtx = { time: TIMES[i].id, weather };
    fillOverlay(a, el, { pop: false });
    npcSay(el, `${TIMES[i].label}的${a.name}`, 'point');
    foundSheet(a, `<div class="day-track">${TIMES.map((t, k) => `<span class="${k < i ? 'done' : k === i ? 'on' : ''}">${t.label}</span>`).join('<i></i>')}</div>`);
    i += 1;
  };
  step();
  dayTimer = setInterval(step, 3000);
}

function onFound(a, el) {
  const first = !store.isScanned(a.id);
  lastFound = a.id;
  if (!dayTimer) {
    fillOverlay(a, el);
    npcSay(el, `嗨，我是${NPC_NAME}！`, 'wave');
    if (first) sfx(a.id);
  }
  scanFrame.classList.add('found');
  scanStatus.textContent = '';
  const newBadges = store.markScanned(a.id);
  store.markSeen(a.id);
  renderScanCtx();
  if (!dayTimer) foundSheet(a, first ? `<p class="sheet-new">${newBadges.length ? `發現全部觀察牌！獲得新徽章「${newBadges.map(b => b.name).join('、')}」` : `發現新的觀察牌：No.${a.no} ${a.name}`}</p>` : '');
}

function onLost() {
  scanFrame.classList.remove('found');
  if (scanSheet.hidden) scanStatus.textContent = '把觀察牌放進框內';
}

function pickerHTML(msg) {
  return `
    ${msg ? `<p class="sheet-msg">${msg}</p>` : ''}
    <p class="eyebrow">直接選動物</p>
    <div class="pick">
      ${ANIMALS.map(a => `<a href="#/play/${a.id}" class="pick-item">${thumbHTML(a.id)}<span>${a.name}</span></a>`).join('')}
    </div>
    <p class="pick-talk">沒有觀察牌，也可以和${NPC_NAME}聊：${ANIMALS.map(a => `<a href="#/meet/${a.id}">${a.name}</a>`).join('')}</p>
    ${msg ? '' : '<button type="button" class="link" data-sheet="close">返回掃描</button>'}`;
}

const ERRORS = {
  insecure: '這個網址沒有使用 HTTPS，瀏覽器不允許開啟相機。請改用 https:// 開頭的網址。',
  unsupported: '這個瀏覽器不支援相機。iPhone 請用 Safari，Android 請用 Chrome。',
  denied: '相機權限被拒絕了。請到瀏覽器設定允許這個網站使用相機，再重新整理。',
  nocamera: '找不到可以使用的相機。',
  busy: '相機正被其他 App 使用，請關掉其他使用相機的 App 再試一次。',
  failed: '相機或辨識功能沒有成功啟動，請重新整理再試一次。'
};

scanner.addEventListener('click', e => {
  const c = e.target.closest('[data-time], [data-weather]');
  if (c && scanCtx.contains(c)) {
    chosen = { ...currentCtx(), ...(c.dataset.time ? { time: c.dataset.time } : { weather: c.dataset.weather }) };
    stopDay();
    renderScanCtx();
    if (lastFound && overlayEls[lastFound]) {
      fillOverlay(byId[lastFound], overlayEls[lastFound]);
      if (!scanSheet.hidden && scanSheet.querySelector('.sheet-title')) foundSheet(byId[lastFound]);
    }
    return;
  }
  if (e.target.closest('[data-say]')) { readAloud(); return; }
  const hit = e.target.closest('[data-ask], [data-npc], .ar-photo');
  if (hit && lastFound) {
    const a = byId[lastFound];
    const el = overlayEls[a.id];
    if (dayTimer) return;
    if (hit.dataset.npc != null) { npcSay(el, more.poke(a.id), 'wave'); return; }
    const what = hit.dataset.ask || 'hello';
    const k = more.ask(a.id, what);
    if (!k) return;
    if (what === 'hello') fillOverlay(a, el, { pop: false, bubble: TALK[a.id].hello });
    npcSay(el, k.short, k.pose);
    sheetMode = 'talk';
    foundSheet(a);
    afterRender();
    return;
  }
  const ar = e.target.closest('[data-ar]');
  if (ar && lastFound) {
    const a = byId[lastFound];
    const el = overlayEls[a.id];
    if (ar.dataset.ar === 'talk' || ar.dataset.ar === 'quiz') { if (dayTimer) return; sheetMode = ar.dataset.ar; foundSheet(a); afterRender(); return; }
    if (ar.dataset.ar === 'day') { if (!dayTimer) playDay(); return; }
    if ((ar.dataset.ar === 'o' || ar.dataset.ar === 'x') && arQuiz && arQuiz.answer === undefined) {
      arQuiz.answer = ar.dataset.ar === 'o';
      const ok = arQuiz.answer === arQuiz.item.answer;
      buzz(ok);
      fillOverlay(a, el, { pop: false, bubble: ok ? reactionFor(a.id) : '再想想看～' });
      npcSay(el, ok ? '答對了，好厲害！' : '沒關係，再試試', ok ? 'cheer' : 'think');
      if (!dayTimer) foundSheet(a);
      return;
    }
    if (ar.dataset.ar === 'nextq') {
      const prev = arQuiz && arQuiz.item;
      do { arQuiz = newArQuiz(a.id); } while (QUIZ[a.id].length > 1 && arQuiz.item === prev);
      fillOverlay(a, el, { pop: false });
      if (!dayTimer) foundSheet(a);
      return;
    }
  }
  const b = e.target.closest('[data-sheet]');
  if (!b) return;
  if (b.dataset.sheet === 'close') {
    hideSheet();
    scanStatus.textContent = scanFrame.classList.contains('found') ? '' : '把觀察牌放進框內';
  }
  if (b.dataset.sheet === 'pick') showSheet(pickerHTML());
});

async function openScanner() {
  setTabs('scan');
  document.body.classList.add('scanning');
  scanner.hidden = false;
  hideSheet();
  scanFrame.classList.remove('found');
  lastFound = null;
  arQuiz = null;
  stopDay();
  renderScanCtx();
  scanStatus.textContent = '正在開啟相機…';
  const r = await startScan(arBox, { buildOverlay, onFound, onLost });
  if (r === 'cancelled') return;
  if (route().name !== 'scan') { stopScan(); return; }
  if (r === 'ok') {
    scanStatus.textContent = '把觀察牌放進框內';
  } else {
    scanStatus.textContent = '';
    showSheet(pickerHTML(ERRORS[r] || ERRORS.failed));
  }
}

function closeScanner() {
  if (scanner.hidden) return;
  stopScan();
  scanner.hidden = true;
  document.body.classList.remove('scanning');
  hideSheet();
}

function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { name: parts[0] || 'home', args: parts.slice(1) };
}

function render() {
  const r = route();
  stopSpeech();
  more.leave();
  motion.stop();
  body.stop();
  if (r.name !== 'scan') closeScanner();
  if (r.name !== 'play') play = null;
  if (r.name !== 'quiz') { quiz = null; stopQuizTimer(); }
  if (r.name !== 'sort') sorter = null;
  if (r.name === 'home') homeView();
  else if (r.name === 'scan') openScanner();
  else if (r.name === 'play') playView(r.args[0], r.args[1]);
  else if (r.name === 'book' && r.args[0]) bookDetail(r.args[0]);
  else if (r.name === 'book') bookView();
  else if (r.name === 'badges') badgesView();
  else if (r.name === 'games') gamesView();
  else if (r.name === 'voucher') voucherView(r.args[0]);
  else if (r.name === 'cert') certView(r.args[0]);
  else if (r.name === 'quiz') quizView(r.args[0]);
  else if (r.name === 'sort') sortView(r.args[0]);
  else if (r.name === 'memory') more.memoryView(r.args[0]);
  else if (r.name === 'feed') more.feedView(r.args[0]);
  else if (r.name === 'motion') motion.introView();
  else if (r.name === 'body') body.introView(r.args[0]);
  else if (r.name === 'battle') more.battleView();
  else if (r.name === 'meet') more.meetView(r.args[0]);
  else notFound();
  if (r.name !== 'scan') window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
updateHeaderCtx();
render();
loadLiveContext().then(() => {
  updateHeaderCtx();
  if (route().name === 'home') homeView();
  if (route().name === 'play' && play && play.phase === 'intro' && !chosen) renderPlay();
});
