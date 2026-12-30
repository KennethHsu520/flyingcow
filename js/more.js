import { ANIMALS, SCENES } from './data.js';
import { QUIZ } from './extra.js';
import * as store from './store.js';
import { sfx } from './sound.js';
import { NPC_NAME, TALK, ASKS, POKES, npcSVG, setPose } from './npc.js';

export const FOOD_ICONS = {
  hay: '<path d="M12 56 C20 40 24 24 20 10 M24 56 C28 40 30 22 30 6 M38 56 C36 40 38 22 44 10 M50 56 C44 44 46 32 54 22"/><path d="M12 44 C26 50 40 50 52 44"/>',
  water: '<path d="M32 8 C22 22 16 30 16 39 A16 16 0 0 0 48 39 C48 30 42 22 32 8 Z"/><path d="M24 40 A8 8 0 0 0 31 47"/>',
  corn: '<path d="M32 6 C42 12 44 30 38 46 H26 C20 30 22 12 32 6 Z"/><path d="M24 22 H40 M23 32 H41 M32 8 V46"/><path d="M26 46 C16 42 12 34 12 26 C20 30 24 36 28 58 M38 46 C48 42 52 34 52 26 C44 30 40 36 36 58"/>',
  salt: '<path d="M10 24 L32 12 L54 24 L32 36 Z M10 24 V44 L32 56 V36 M54 24 V44 L32 56"/>',
  bag: '<path d="M14 24 H50 L46 56 H18 Z"/><path d="M22 24 C20 6 30 6 28 24 M36 24 C34 6 44 6 42 24"/>',
  choco: '<rect x="14" y="8" width="36" height="48" rx="4"/><path d="M32 8 V56 M14 24 H50 M14 40 H50"/>',
  leaf: '<path d="M10 54 C10 26 26 10 54 10 C54 38 38 54 10 54 Z"/><path d="M12 52 L42 22 M26 38 V26 M32 32 H42"/>',
  carrot: '<path d="M40 24 C48 34 24 52 10 56 C14 42 30 16 40 24 Z"/><path d="M40 24 C38 14 42 8 46 6 M41 24 C46 14 54 12 58 14 M42 26 C50 22 56 24 58 28 M26 34 L31 39 M20 44 L24 48"/>',
  flower: '<circle cx="32" cy="28" r="5"/><path d="M32 23 C24 12 40 12 32 23 M37 27 C48 18 52 32 37 29 M35 32 C44 42 30 46 32 33 M29 32 C22 44 12 34 28 30 M27 26 C12 26 18 12 29 24"/><path d="M32 42 V58 M32 54 C22 54 18 48 18 46 C26 46 32 50 32 54"/>',
  cookie: '<circle cx="32" cy="32" r="22"/><g fill="currentColor"><circle cx="24" cy="26" r="2.5"/><circle cx="38" cy="22" r="2.5"/><circle cx="42" cy="36" r="2.5"/><circle cx="28" cy="42" r="2.5"/></g>',
  apple: '<path d="M32 20 C22 12 10 20 12 34 C14 48 24 58 32 53 C40 58 50 48 52 34 C54 20 42 12 32 20 Z"/><path d="M32 20 C32 14 34 10 38 6"/>',
  onion: '<path d="M32 8 C32 20 12 24 12 40 C12 52 22 56 32 56 C42 56 52 52 52 40 C52 24 32 20 32 8 Z"/><path d="M32 22 C24 30 24 48 32 56 M32 22 C40 30 40 48 32 56"/>'
};

const BINS = [
  { id: 'main', label: '每天都需要' },
  { id: 'some', label: '少量就好' },
  { id: 'no', label: '不能吃' }
];

export const FEED = {
  cow: [
    { icon: 'hay', name: '牧草', bin: 'main', note: '牧草是乳牛的主食，吃下去還會反芻再嚼一次。' },
    { icon: 'water', name: '乾淨的水', bin: 'main', note: '產乳的乳牛一天可能要喝上百公升的水。' },
    { icon: 'corn', name: '青貯玉米', bin: 'main', note: '把整株玉米切碎發酵做成的飼料，是很多牧場的日常草料。' },
    { icon: 'salt', name: '礦鹽磚', bin: 'some', note: '舔一舔可以補充鹽分和礦物質，少量就夠了。' },
    { icon: 'bag', name: '塑膠袋', bin: 'no', note: '塑膠袋會卡在胃裡，非常危險。垃圾一定要帶走。' },
    { icon: 'choco', name: '巧克力', bin: 'no', note: '巧克力對動物有害，千萬不能給。' }
  ],
  goat: [
    { icon: 'leaf', name: '樹葉和嫩枝', bin: 'main', note: '山羊最喜歡抬頭啃樹葉和嫩枝。' },
    { icon: 'hay', name: '牧草', bin: 'main', note: '山羊也是反芻動物，牧草是重要的主食。' },
    { icon: 'water', name: '乾淨的水', bin: 'main', note: '每天都要有乾淨的水，熱天更重要。' },
    { icon: 'carrot', name: '紅蘿蔔', bin: 'some', note: '可以當小點心，吃太多會影響消化。' },
    { icon: 'flower', name: '杜鵑花葉', bin: 'no', note: '杜鵑花有毒，山羊吃了會生病。不要亂摘植物給動物吃。' },
    { icon: 'cookie', name: '餅乾', bin: 'no', note: '人吃的零食對山羊並不好。' }
  ],
  rabbit: [
    { icon: 'hay', name: '牧草', bin: 'main', note: '牧草是兔子的主食，還能幫牠磨牙。' },
    { icon: 'water', name: '乾淨的水', bin: 'main', note: '兔子很怕熱，隨時都要喝得到水。' },
    { icon: 'carrot', name: '紅蘿蔔', bin: 'some', note: '紅蘿蔔糖分高，只能當少量點心。' },
    { icon: 'apple', name: '去籽的蘋果', bin: 'some', note: '水果很甜，一小片就夠了，而且要先去籽。' },
    { icon: 'choco', name: '巧克力', bin: 'no', note: '巧克力對兔子有害，千萬不能給。' },
    { icon: 'onion', name: '洋蔥', bin: 'no', note: '洋蔥對兔子有毒，不能吃。' }
  ]
};

const MEMORY_SET = ['cow-morning-cool', 'goat-evening-hot', 'rabbit-morning-cool', 'cow-noon-cool', 'goat-noon-hot', 'rabbit-noon-cool'];

const SAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10 V14 H8.5 L13 18 V6 L8.5 10 Z M16 9.5 A4 4 0 0 1 16 14.5 M18.5 7 A7.5 7.5 0 0 1 18.5 17"/></svg>';

export function createMore({ view, byId, photoTag, setTabs, dotsHTML, thumbHTML, buzz, shuffle, notFound, afterRender, currentCtx, photoName, canSpeak }) {
  let mem = null;
  let memTimer = null;
  let feed = null;
  let duel = null;
  let talk = null;

  const sayBtn = () => canSpeak ? `<button type="button" class="say" data-say>${SAY_ICON}唸給我聽</button>` : '';

  /* 每日任務 */
  function dailyHTML() {
    const d = store.daily();
    const done = d.tasks.filter(t => t.done).length;
    return `<div class="daily">
      <div class="daily-head"><p class="daily-title">今天的任務</p><p class="daily-count">${done} / ${d.tasks.length}</p></div>
      <ul>${d.tasks.map(t => `<li><a href="${t.href}" class="${t.done ? 'done' : ''}"><i class="tick">${t.done ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 L10 17 L19 7"/></svg>' : ''}</i><span>${t.text}</span><span class="more-sub">${t.done ? '完成' : t.need > 1 ? `${t.got} / ${t.need}` : ''}</span></a></li>`).join('')}</ul>
      <p class="hint">${done === d.tasks.length ? '今天全部完成了，明天會有新的任務。' : '每天半夜 12 點換新任務。'}${d.streak ? `　連續完成 ${d.streak} 天` : ''}</p>
    </div>`;
  }

  /* 記憶翻牌 */
  function memoryView(arg) {
    setTabs('games');
    const pairs = arg === '6' ? 6 : 4;
    clearTimeout(memTimer);
    const deck = shuffle(MEMORY_SET.slice(0, pairs).flatMap(k => [k, k]));
    mem = { pairs, deck, open: [], matched: new Set(), moves: 0, lock: false };
    const best = store.memoryBest(pairs);
    view.innerHTML = `
    <section class="page memory">
      <p class="eyebrow">記憶翻牌</p>
      <h1 class="title-sm">找出一樣的牧場照片</h1>
      <div class="seg mem-seg"><button type="button" data-m="mem" data-v="4" class="${pairs === 4 ? 'on' : ''}">簡單 4 對</button><button type="button" data-m="mem" data-v="6" class="${pairs === 6 ? 'on' : ''}">挑戰 6 對</button></div>
      <p class="mem-info"><span>翻了 <b id="mem-moves">0</b> 次</span><span>${best ? `最佳紀錄 ${best} 次` : '還沒有紀錄'}</span></p>
      <div class="mem-grid n${pairs}">
        ${deck.map((k, i) => `<button type="button" class="mem-card" data-m="flip" data-i="${i}" aria-label="第 ${i + 1} 張，未翻開"><span class="mem-in"><span class="mem-back">${byIdPaw}</span><span class="mem-face">${photoTag(k)}</span></span></button>`).join('')}
      </div>
      <div id="mem-out" aria-live="polite"><p class="hint">點兩張牌翻開。配對成功，會告訴你一個小知識。</p></div>
    </section>`;
  }

  const byIdPaw = '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="26" rx="8" ry="9"/><circle cx="10" cy="15" r="3.6"/><circle cx="17" cy="9" r="3.6"/><circle cx="25" cy="9" r="3.6"/><circle cx="31" cy="15" r="3.6"/></svg>';

  function flip(i) {
    if (!mem || mem.lock || mem.open.includes(i) || mem.matched.has(mem.deck[i])) return;
    const cards = view.querySelectorAll('.mem-card');
    const key = mem.deck[i];
    const [id, time, weather] = key.split('-');
    cards[i].classList.add('open');
    cards[i].setAttribute('aria-label', `第 ${i + 1} 張，${SCENES[id][`${time}-${weather}`].state}`);
    mem.open.push(i);
    if (mem.open.length < 2) { sfx('flip'); return; }
    mem.moves += 1;
    document.getElementById('mem-moves').textContent = mem.moves;
    const [a, b] = mem.open;
    if (mem.deck[a] === mem.deck[b]) {
      mem.matched.add(key);
      mem.open = [];
      cards[a].classList.add('hit');
      cards[b].classList.add('hit');
      const out = document.getElementById('mem-out');
      const tip = `<p class="verdict-sm">配對成功</p><p data-read>${byId[id].name}：${SCENES[id][`${time}-${weather}`].tip}</p>`;
      if (mem.matched.size === mem.pairs) {
        const old = store.memoryBest(mem.pairs);
        store.recordMemory(mem.pairs, mem.moves);
        sfx('win');
        out.innerHTML = `<div class="quiz-feedback is-ok">${tip}</div><p class="mem-done">全部找到了，一共翻了 ${mem.moves} 次${!old || mem.moves < old ? '，是新紀錄！' : '。'}</p>
          <div class="actions"><button type="button" class="btn btn-primary" data-m="mem" data-v="${mem.pairs}">再玩一次</button><a class="btn" href="#/games">玩其他遊戲</a></div>`;
      } else {
        buzz(true);
        out.innerHTML = `<div class="quiz-feedback is-ok">${tip}</div>`;
      }
      afterRender();
    } else {
      sfx('flip');
      mem.lock = true;
      memTimer = setTimeout(() => {
        for (const n of [a, b]) {
          cards[n].classList.remove('open');
          cards[n].setAttribute('aria-label', `第 ${n + 1} 張，未翻開`);
        }
        mem.open = [];
        mem.lock = false;
      }, 950);
    }
  }

  /* 餵食分類 */
  function feedView(id) {
    if (!byId[id]) return notFound();
    setTabs('games');
    feed = { id, items: shuffle(FEED[id]), i: 0, score: 0, pick: null, end: false };
    renderFeed();
  }

  function renderFeed() {
    const a = byId[feed.id];
    const n = feed.items.length;
    if (feed.end) {
      view.innerHTML = `
      <section class="page feed">
        <p class="eyebrow">小小飼養員　${a.name}</p>
        <div class="score"><span class="big">${feed.score}</span><span> / ${n}</span></div>
        <p class="lead" data-read>${feed.score === n ? `全部分對了，${a.name}交給你很放心。` : `再玩一次，把${a.name}的菜單記起來。`}</p>
        <p class="hint">到牧場時，請不要自己帶食物餵動物，一切依牧場規範。</p>
        <div class="actions"><button type="button" class="btn btn-primary" data-m="feed-again">再玩一次</button><a class="btn" href="#/games">換一種動物</a></div>
      </section>`;
    } else {
      const it = feed.items[feed.i];
      const answered = feed.pick !== null;
      const ok = feed.pick === it.bin;
      view.innerHTML = `
      <section class="page feed ${answered ? 'answered' : ''}">
        <p class="eyebrow">小小飼養員　${a.name}</p>
        ${dotsHTML(feed.i, n)}
        <div class="food"><span class="food-icon"><svg viewBox="0 0 64 64" aria-hidden="true">${FOOD_ICONS[it.icon]}</svg></span>
          <h1 class="food-name" data-read>${it.name}</h1><p class="lead"${answered ? '' : ' data-read'}>${a.name}可以吃嗎？</p>${sayBtn()}</div>
        <div class="bins">${BINS.map(b => `<button type="button" class="bin ${answered && b.id === it.bin ? 'right' : ''} ${answered && !ok && b.id === feed.pick ? 'wrong' : ''}" data-m="bin" data-v="${b.id}" ${answered ? 'disabled' : ''}>${b.label}</button>`).join('')}</div>
        ${answered ? `<div class="quiz-feedback ${ok ? 'is-ok' : 'is-no'}"><p class="verdict-sm" data-read>${ok ? '分對了' : '分錯了'}</p><p data-read>${it.note}</p></div>
        <button type="button" class="btn btn-primary" data-m="feed-next">${feed.i === n - 1 ? '看成績' : '下一個'}</button>` : ''}
      </section>`;
    }
    window.scrollTo(0, 0);
    afterRender();
  }

  /* 雙人對戰 */
  const TEAMS = [{ name: '牛牛隊', animal: 'cow' }, { name: '兔兔隊', animal: 'rabbit' }];
  const DUEL_N = 8;

  function battleView() {
    setTabs('games');
    duel = null;
    view.innerHTML = `
    <section class="page">
      <p class="eyebrow">雙人對戰</p>
      <h1 class="title">面對面搶答</h1>
      <p class="lead" data-read>兩個人面對面，把手機平放在中間。看到題目，先按下答案的人搶答。</p>
      <div class="teams">${TEAMS.map(t => `<div>${thumbHTML(t.animal)}<p>${t.name}</p></div>`).join('<span>對</span>')}</div>
      <ol class="steps">
        <li><span class="num">01</span><div><h3>答對，自己加 1 分</h3></div></li>
        <li><span class="num">02</span><div><h3>答錯，對方加 1 分</h3></div></li>
        <li><span class="num">03</span><div><h3>一共 ${DUEL_N} 題，分數高的獲勝</h3></div></li>
      </ol>
      <div class="actions"><button type="button" class="btn btn-primary" data-m="duel-start">開始對戰</button></div>
    </section>`;
    afterRender();
  }

  function startDuel() {
    const all = ANIMALS.flatMap(a => QUIZ[a.id].map(q => ({ ...q, id: a.id })));
    duel = { items: shuffle(all).slice(0, DUEL_N), i: 0, score: [0, 0], by: null, ok: false, end: false };
    renderDuel();
  }

  function duelSide(p) {
    const it = duel.items[duel.i];
    const answered = duel.by !== null;
    const mine = duel.by === p;
    const won = answered && (mine === duel.ok);
    if (duel.end) {
      const [me, you] = p === 0 ? duel.score : [duel.score[1], duel.score[0]];
      return `<div class="duel-side s${p}"><p class="duel-team">${TEAMS[p].name}</p><p class="duel-big">${me === you ? '平手' : me > you ? '獲勝！' : '差一點'}</p><p class="duel-note">${me} 比 ${you}</p></div>`;
    }
    return `<div class="duel-side s${p} ${answered ? (won ? 'won' : 'lost') : ''}">
      <p class="duel-team">${TEAMS[p].name}　${byId[it.id].name}題</p>
      <p class="duel-q" ${p === 1 ? 'data-read' : ''}>${it.text}</p>
      ${answered
        ? `<p class="duel-res">${mine ? (duel.ok ? '你搶對了，加 1 分' : '你答錯了') : (duel.ok ? '對方搶對了' : '對方答錯，你加 1 分')}</p><p class="duel-note" ${p === 1 ? 'data-read' : ''}>答案是「${it.answer ? '對' : '錯'}」。${it.note}</p>`
        : `<div class="duel-btns"><button type="button" data-duel="${p}" data-v="o">對</button><button type="button" data-duel="${p}" data-v="x">錯</button></div>`}
    </div>`;
  }

  function renderDuel() {
    view.innerHTML = `<section class="duel" aria-label="雙人對戰">
      ${duelSide(0)}
      <div class="duel-mid">
        <a href="#/games" class="duel-exit">離開</a>
        <p class="duel-score"><b>${duel.score[1]}</b><span>${duel.end ? '結束' : `第 ${duel.i + 1} / ${DUEL_N} 題`}</span><b>${duel.score[0]}</b></p>
        ${duel.end ? '<button type="button" data-m="duel-start">再比一次</button>' : `<button type="button" data-m="duel-next" ${duel.by === null ? 'disabled' : ''}>${duel.i === DUEL_N - 1 ? '看結果' : '下一題'}</button>`}
      </div>
      ${duelSide(1)}
    </section>`;
    afterRender();
  }

  function answerDuel(p, v) {
    if (!duel || duel.end || duel.by !== null) return;
    duel.by = p;
    duel.ok = v === duel.items[duel.i].answer;
    duel.score[duel.ok ? p : 1 - p] += 1;
    buzz(duel.ok);
    renderDuel();
  }

  view.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-duel]');
    if (b) { e.preventDefault(); answerDuel(Number(b.dataset.duel), b.dataset.v === 'o'); }
  });

  /* 和小牧聊聊：掃描畫面和一般頁面共用 */
  function talkFor(id) {
    if (!talk || talk.id !== id) talk = { id, asked: new Set(), last: null, poke: 0 };
    return talk;
  }

  function talkText(a, ctx) {
    const t = talkFor(a.id);
    if (!t.last) return `嗨，我是${NPC_NAME}，負責照顧牧場的動物。想知道${a.name}的什麼事？`;
    if (t.last === 'doing') return SCENES[a.id][`${ctx.time}-${ctx.weather}`].situation;
    if (t.last === 'hello') return `${a.name}聽到你了！輕輕打招呼就好，太大聲會嚇到牠。`;
    return TALK[a.id][t.last];
  }

  function talkHTML(a, ctx) {
    const t = talkFor(a.id);
    const n = ['doing', 'eat', 'care'].filter(x => t.asked.has(x)).length;
    return `<div class="talk">
      <div class="talk-name"><div>${NPC_NAME}　<span>${n === 3 ? '三個問題都問完了' : `問了 ${n} / 3 個問題`}</span></div>${sayBtn()}</div>
      <p class="talk-text" data-read aria-live="polite">${talkText(a, ctx)}</p>
      <div class="talk-asks">${ASKS.map(k => `<button type="button" data-ask="${k.id}" class="${t.asked.has(k.id) ? 'asked' : ''}">${k.label}</button>`).join('')}</div>
    </div>`;
  }

  function ask(id, what) {
    const k = ASKS.find(x => x.id === what);
    if (!k) return null;
    const t = talkFor(id);
    t.last = what;
    t.asked.add(what);
    if (['doing', 'eat', 'care'].every(x => t.asked.has(x))) store.recordTalk(id);
    sfx(what === 'hello' ? id : 'flip');
    return k;
  }

  function poke(id) {
    const t = talkFor(id);
    sfx('flip');
    return POKES[t.poke++ % POKES.length];
  }

  let cheerTimer = null;

  function meetView(id) {
    const a = byId[id];
    if (!a) return notFound();
    setTabs('games');
    talk = null;
    const ctx = currentCtx();
    view.innerHTML = `
    <section class="page meet">
      <p class="eyebrow">和${NPC_NAME}聊聊</p>
      <h1 class="title-sm">${NPC_NAME}和${a.name}</h1>
      <div class="stage stage-play has-photo meet-stage">
        <button type="button" class="meet-animal" data-m="pet" aria-label="跟${a.name}打招呼">${photoTag(photoName(id, ctx))}</button>
        <p class="bubble">${SCENES[id][`${ctx.time}-${ctx.weather}`].state}</p>
        <button type="button" class="npc" data-m="poke" aria-label="${NPC_NAME}">${npcSVG()}</button>
      </div>
      <div id="talk-box">${talkHTML(a, ctx)}</div>
      <div class="actions"><a class="btn btn-primary" href="#/quiz/${id}">換${NPC_NAME}考考你</a><a class="btn" href="#/scan">用相機在觀察牌上看${NPC_NAME}</a></div>
    </section>`;
    setPose(view.querySelector('.npc'), 'wave');
    afterRender();
  }

  function meetSay(text, cheer) {
    const b = view.querySelector('.meet .bubble');
    if (!b) return;
    b.textContent = text;
    const st = view.querySelector('.meet-stage');
    st.classList.remove('cheer');
    void st.offsetWidth;
    st.classList.toggle('cheer', cheer);
    clearTimeout(cheerTimer);
    cheerTimer = setTimeout(() => {
      const ctx = currentCtx();
      const el = view.querySelector('.meet .bubble');
      if (el && talk) { el.textContent = SCENES[talk.id][`${ctx.time}-${ctx.weather}`].state; st.classList.remove('cheer'); }
    }, 2600);
  }

  function meetAsk(what) {
    const id = talk.id;
    const k = ask(id, what);
    if (!k) return;
    document.getElementById('talk-box').innerHTML = talkHTML(byId[id], currentCtx());
    setPose(view.querySelector('.npc'), k.pose);
    if (what === 'hello') meetSay(TALK[id].hello, true);
    afterRender();
  }

  function onClick(t) {
    if (t.dataset.duel) { answerDuel(Number(t.dataset.duel), t.dataset.v === 'o'); return true; }
    if (t.dataset.ask) { if (view.querySelector('.meet')) meetAsk(t.dataset.ask); return true; }
    const m = t.dataset.m;
    if (!m) return false;
    if (m === 'mem') memoryView(t.dataset.v);
    if (m === 'flip') flip(Number(t.dataset.i));
    if (m === 'bin' && feed && feed.pick === null) {
      feed.pick = t.dataset.v;
      const ok = feed.pick === feed.items[feed.i].bin;
      if (ok) feed.score += 1;
      buzz(ok);
      renderFeed();
    }
    if (m === 'feed-next') {
      if (feed.i === feed.items.length - 1) { feed.end = true; store.recordFeed(feed.id, feed.score); sfx('win'); } else { feed.i += 1; feed.pick = null; }
      renderFeed();
    }
    if (m === 'feed-again') feedView(feed.id);
    if (m === 'duel-start') startDuel();
    if (m === 'duel-next' && duel && duel.by !== null) {
      if (duel.i === DUEL_N - 1) { duel.end = true; store.recordBattle(); sfx('win'); } else { duel.i += 1; duel.by = null; }
      renderDuel();
    }
    if (m === 'pet') meetAsk('hello');
    if (m === 'poke') { setPose(t, 'wave'); document.querySelector('.meet .talk-text').textContent = poke(talk.id); }
    return true;
  }

  function leave() {
    clearTimeout(memTimer);
    clearTimeout(cheerTimer);
    mem = feed = duel = talk = null;
  }

  return { dailyHTML, memoryView, feedView, battleView, meetView, talkHTML, ask, poke, onClick, leave, sayBtn };
}
