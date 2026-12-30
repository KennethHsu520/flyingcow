import { SCENES } from './data.js';
import * as store from './store.js';
import { sfx, settings } from './sound.js';
import { FEED, FOOD_ICONS } from './more.js';
import { loadPose, hatSVG, person, limb } from './motion.js';
import { bodyOf, speedOf, CHECKS } from './moves.js';

const CATCH_SECONDS = 45;
const FREEZE_SECONDS = 90;
const MIMIC_SECONDS = 12;

const MOVES = [
  { id: 'ears', hat: 'rabbit', text: '兔子豎起耳朵', how: '雙手舉高，放在頭的兩邊', note: '兔子會豎起耳朵聽聲音，大耳朵也能幫忙散熱。', art: limb('M38 88 C22 68 30 40 40 12') + limb('M82 88 C98 68 90 40 80 12') },
  { id: 'bridge', hat: 'goat', text: '山羊走天橋', how: '雙手往兩邊打開，保持平衡', note: '山羊的蹄很會抓地，走在窄窄的天橋上也很穩。', art: limb('M38 90 L6 86') + limb('M82 90 L114 86') },
  { id: 'hello', hat: 'goat', text: '小山羊打招呼', how: '舉起一隻手', note: '小山羊會用叫聲表達好奇，或是找媽媽。', art: limb('M38 90 L28 122') + limb('M82 88 C100 66 98 40 94 14') },
  { id: 'graze', hat: 'cow', text: '乳牛低頭吃草', how: '慢慢彎腰，把頭低下來', note: '涼爽的早晨和傍晚，是乳牛最常吃草的時候。', art: limb('M38 92 L34 122') + limb('M82 92 L86 122') + '<path d="M104 40 V72 M96 64 L104 72 L112 64" stroke="#9A5A48" stroke-width="4"/>' },
  { id: 'tail', hat: 'cow', text: '乳牛甩尾巴', how: '一隻手左右揮一揮', note: '乳牛甩尾巴，多半是在趕蒼蠅。', art: limb('M38 90 L30 122') + limb('M82 90 L106 72') + '<path d="M88 46 C98 40 108 44 114 54" stroke="#9A5A48" stroke-width="4"/>' },
  { id: 'still', hat: 'rabbit', text: '兔子在睡午覺', how: '雙手放下，安靜不要動', note: '中午多半是兔子的休息時間，安靜觀察是最好的照顧。', art: limb('M38 92 L32 124') + limb('M82 92 L88 124') }
];

const GAMES = {
  catch: { title: '接牧草', lead: '戴上動物的耳朵，用雙手接住牠能吃的東西，不能吃的要躲開。', rules: ['接到能吃的，加 1 分', '碰到不能吃的，扣 1 分', `一共 ${CATCH_SECONDS} 秒`] },
  mimic: { title: '動物模仿秀', lead: '看到題目，就用身體學動物的動作，做對了停住一下。', rules: ['一共 6 個動作', `每個動作有 ${MIMIC_SECONDS} 秒`, '學完會告訴你動物為什麼這樣做'] },
  freeze: { title: '安靜觀察員', lead: '山羊低頭吃草時，揮動雙手前進。牠一抬頭，就要停住不動。', rules: ['山羊低頭：動一動，慢慢靠近', '山羊抬頭：馬上停住', '嚇到山羊會退後幾步'] }
};

const icon = k => `<svg viewBox="0 0 64 64" aria-hidden="true">${FOOD_ICONS[k]}</svg>`;

export function createBody({ view, setTabs, shuffle, notFound, afterRender, cameraSupport, errorText, byId, photoTag }) {
  let session = 0;
  let stream = null;
  let raf = 0;
  let timers = [];
  let animal = 'rabbit';
  const later = (fn, ms) => { const my = session; timers.push(setTimeout(() => { if (my === session) fn(); }, ms)); };
  const $ = s => view.querySelector(s);

  function bestText(kind) {
    const b = store.bodyBest(kind);
    if (b == null) return '';
    return kind === 'catch' ? `最佳 ${b} 分` : kind === 'mimic' ? `最佳 ${b} / 6` : `最快 ${b} 秒`;
  }

  function introView(kind, msg = '') {
    const G = GAMES[kind];
    if (!G) return notFound();
    stop();
    setTabs('games');
    view.innerHTML = `
    <section class="page motion-intro">
      <p class="eyebrow">身體動一動</p>
      <h1 class="title">${G.title}</h1>
      ${msg ? `<p class="sheet-msg" role="alert">${msg}</p>` : ''}
      <p class="lead" data-read>${G.lead}</p>
      ${kind === 'catch' ? `<div class="seg body-seg" role="radiogroup" aria-label="選一種動物">${['cow', 'goat', 'rabbit'].map(id => `<button type="button" role="radio" aria-checked="${id === animal}" class="${id === animal ? 'on' : ''}" data-body-animal="${id}">${byId[id].name}</button>`).join('')}</div>` : ''}
      <ul class="body-rules">${G.rules.map(r => `<li>${r}</li>`).join('')}</ul>
      <div class="actions"><button type="button" class="btn btn-primary" data-body="${kind}">打開鏡頭開始</button></div>
      <ul class="motion-tips">
        <li>把手機立在桌上，往後退兩、三步，讓頭和雙手都在畫面裡。</li>
        <li>注意四周有沒有東西，不要撞到別人。</li>
        <li>影像只在這支手機裡辨識，不會錄影，也不會上傳。</li>
      </ul>
      <p class="hint">第一次要下載約 20 MB 的動作辨識檔案，建議使用 Wi-Fi。${bestText(kind) ? bestText(kind) + '。' : ''}</p>
    </section>`;
    window.scrollTo(0, 0);
    afterRender();
  }

  function card(html) {
    const c = $('.mo-card');
    if (c) c.innerHTML = html + '<p class="mo-lost">看不到你，請讓頭和雙手都在畫面裡。</p>';
  }

  function setHat(id) {
    $('.mo-hat').innerHTML = hatSVG(id);
  }

  function draw(p) {
    const over = $('.mo-over');
    over.classList.toggle('on', !!p);
    if (!p) return;
    const [l, r] = p[7].x < p[8].x ? [p[7], p[8]] : [p[8], p[7]];
    const sw = Math.hypot(p[11].x - p[12].x, p[11].y - p[12].y);
    const ear = Math.max(Math.hypot(r.x - l.x, r.y - l.y), sw * .38);
    const w = ear * 2.1;
    const ang = Math.atan2(r.y - l.y, r.x - l.x);
    const cx = (l.x + r.x) / 2 + Math.sin(ang) * ear * .62, cy = (l.y + r.y) / 2 - Math.cos(ang) * ear * .62;
    const [hat, ...hands] = over.children;
    hat.style.width = w + 'px';
    hat.style.transform = `translate(${cx - w / 2}px, ${cy - w * .46}px) rotate(${ang}rad)`;
    const b = bodyOf(p);
    hands.forEach((h, i) => {
      const q = b && b.hands[i];
      h.style.opacity = q ? 1 : 0;
      if (q) h.style.transform = `translate(${q.x}px, ${q.y}px)`;
    });
  }

  async function start(kind) {
    stop();
    const my = session;
    const support = cameraSupport();
    if (support !== 'ok') return introView(kind, errorText(support));
    view.innerHTML = `
    <section class="motion body-${kind}" aria-label="${GAMES[kind].title}">
      <div class="mo-cam"><video playsinline muted autoplay></video></div>
      <div class="mo-over" aria-hidden="true"><i class="mo-hat"></i><i class="mo-hand"></i><i class="mo-hand"></i></div>
      <div class="body-layer" aria-hidden="true"></div>
      <a class="mo-exit" href="#/games" aria-label="離開"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18"/></svg></a>
      <div class="mo-card" aria-live="polite"></div>
    </section>`;
    card('<p class="mo-q">正在開啟鏡頭…</p>');
    const video = $('video');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
      if (my !== session) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s;
      s.getVideoTracks()[0].addEventListener('ended', () => { if (my === session) introView(kind, '鏡頭被中斷了，請再按一次開始。'); });
      video.srcObject = s;
      await video.play();
    } catch (e) {
      if (my !== session) return;
      const n = e && e.name;
      return introView(kind, errorText(n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'nocamera' : n === 'NotReadableError' ? 'busy' : 'failed'));
    }
    if (my !== session) return;
    card('<p class="mo-q">正在準備動作辨識…</p><p class="mo-note">第一次會比較久，請稍等。</p>');
    let pose;
    try {
      pose = await loadPose();
    } catch {
      if (my === session) introView(kind, '動作辨識沒有載入成功，請確認網路後再試一次。');
      return;
    }
    if (my !== session) return;

    const S = { W: 0, H: 0, body: null, speed: 0, gap: .75, lost: 0, seen: 0, ready: false };
    const game = { catch: catchGame, mimic: mimicGame, freeze: freezeGame }[kind](S);
    card('<p class="mo-q" data-read>站到鏡頭前，準備開始</p>');
    setHat(game.hat);
    afterRender();
    let lastPose = 0, lastTick = 0, prevAt = 0;
    const loop = now => {
      if (my !== session) return;
      raf = requestAnimationFrame(loop);
      const over = $('.mo-over');
      S.W = over.clientWidth;
      S.H = over.clientHeight;
      if (now - lastPose >= 55 && video.readyState >= 2 && video.videoWidth) {
        lastPose = now;
        let r = null;
        try { r = pose.detectForVideo(video, Math.round(performance.now())); } catch {}
        const lm = r && r.landmarks && r.landmarks[0];
        const k = Math.max(S.W / video.videoWidth, S.H / video.videoHeight);
        const ox = (S.W - video.videoWidth * k) / 2, oy = (S.H - video.videoHeight * k) / 2;
        const p = lm ? lm.map(q => ({ x: S.W - (q.x * video.videoWidth * k + ox), y: q.y * video.videoHeight * k + oy, visibility: q.visibility })) : null;
        if (r && r.close) r.close();
        const b = bodyOf(p);
        draw(b ? p : null);
        if (b && S.body && prevAt) S.speed += (speedOf(S.body, b, (now - prevAt) / 1000) - S.speed) * .4;
        prevAt = b ? now : 0;
        S.body = b;
        S.lost = b ? 0 : S.lost + 1;
        $('.motion').classList.toggle('lost', S.lost > 12);
        if (!S.ready) {
          S.seen = b ? S.seen + 1 : 0;
          if (b) S.gap += (b.gap - S.gap) * .2;
          if (S.seen > 12) { S.ready = true; countdown(3, () => { S.live = true; game.begin(); }); }
        }
      }
      const dt = Math.min(.1, lastTick ? (now - lastTick) / 1000 : 0);
      lastTick = now;
      if (S.live) game.tick(dt, now);
    };
    raf = requestAnimationFrame(loop);
  }

  function countdown(n, done) {
    if (!n) return done();
    card(`<p class="mo-q count">${n}</p>`);
    sfx('flip');
    later(() => countdown(n - 1, done), 800);
  }

  function finish(kind, big, unit, text, value) {
    stop();
    store.recordBody(kind, value);
    sfx('win');
    view.innerHTML = `
    <section class="page motion-end">
      <p class="eyebrow">${GAMES[kind].title}</p>
      <div class="score"><span class="big">${big}</span><span>${unit}</span></div>
      <p class="lead" data-read>${text}</p>
      <p class="hint">${bestText(kind)}</p>
      <div class="actions"><button type="button" class="btn btn-primary" data-body="${kind}">再玩一次</button><a class="btn" href="#/games">玩其他遊戲</a></div>
    </section>`;
    window.scrollTo(0, 0);
    afterRender();
  }

  /* 接牧草 */
  function catchGame(S) {
    let left = CATCH_SECONDS, score = 0, wait = 0, items = [], bag = [], shown = '';
    const name = byId[animal].name;
    const status = () => {
      const html = `<p class="mo-step">${name}　剩下 ${Math.ceil(left)} 秒</p><p class="mo-q">${score} 分</p>`;
      if (html !== shown) { shown = html; card(html); }
    };
    const pop = (it, good) => {
      it.el.classList.add(good ? 'good' : 'bad');
      it.el.querySelector('b').textContent = good ? '+1' : '-1';
      it.gone = true;
      later(() => it.el.remove(), 450);
    };
    return {
      hat: animal,
      begin: status,
      tick(dt) {
        left -= dt;
        if (left <= 0) {
          return finish('catch', score, ' 分', score >= 15 ? `太厲害了，${name}吃得好飽！` : score >= 6 ? `接得不錯，${name}很滿意。` : `再試一次，記得哪些是${name}能吃的。`, score);
        }
        wait -= dt;
        if (wait <= 0 && S.body) {
          wait = left < 15 ? .8 : 1.1;
          if (!bag.length) bag = shuffle(FEED[animal]);
          const f = bag.pop();
          const reach = S.body.sw * 1.9;
          const x = Math.max(44, Math.min(S.W - 44, S.body.c.x + (Math.random() * 2 - 1) * reach));
          const el = document.createElement('div');
          el.className = 'drop';
          el.innerHTML = `${icon(f.icon)}<b>${f.name}</b>`;
          $('.body-layer').append(el);
          items.push({ el, x, y: -50, v: S.H / (left < 15 ? 2.6 : 3.3), bad: f.bin === 'no' });
        }
        for (const it of items) {
          it.y += it.v * dt;
          it.el.style.transform = `translate(${it.x}px, ${it.y}px)`;
          const hit = S.body && S.body.hands.some(h => h && Math.hypot(h.x - it.x, h.y - it.y) < 34 + Math.min(34, S.body.sw * .3));
          if (hit) {
            score = Math.max(0, score + (it.bad ? -1 : 1));
            sfx(it.bad ? 'no' : 'ok');
            pop(it, !it.bad);
          } else if (it.y > S.H + 60) { it.gone = true; it.el.remove(); }
        }
        items = items.filter(i => !i.gone);
        status();
      }
    };
  }

  /* 動物模仿秀 */
  function mimicGame(S) {
    const list = shuffle(MOVES);
    let i = -1, score = 0, left = 0, held = 0, phase = '';
    const next = () => {
      i += 1;
      if (i >= list.length) {
        return finish('mimic', score, ` / ${list.length}`, score === list.length ? '每個動作都學得好像！' : score >= 4 ? '學得很像，再挑戰全部過關。' : '多看看動物，再來學一次。', score);
      }
      const m = list[i];
      phase = 'do';
      left = MIMIC_SECONDS;
      held = 0;
      setHat(m.hat);
      card(`<p class="mo-step">第 ${i + 1} / ${list.length} 個</p><div class="mimic"><div><p class="mo-q" data-read>${m.text}</p><p class="mo-note" data-read>${m.how}</p></div>${person(m.art)}</div><div class="hold"><i></i></div>`);
      afterRender();
    };
    const end = ok => {
      const m = list[i];
      phase = 'rest';
      if (ok) score += 1;
      sfx(ok ? 'ok' : 'no');
      card(`<p class="mo-step">第 ${i + 1} / ${list.length} 個</p><p class="mo-q ${ok ? 'ok' : 'no'}" data-read>${ok ? '學得好像！' : '時間到，下一個再加油'}</p><p class="mo-note" data-read>${m.note}</p>`);
      afterRender();
      later(next, settings().read ? 7000 : 3600);
    };
    return {
      hat: 'rabbit',
      begin: next,
      tick(dt) {
        if (phase !== 'do') return;
        left -= dt;
        const m = list[i];
        const need = m.id === 'still' ? 2.5 : m.id === 'tail' ? 1.4 : 1;
        // 剛換題的第一秒先不算，留時間看題目
        const good = left < MIMIC_SECONDS - 1 && S.body && CHECKS[m.id](S.body, S);
        held = good ? held + dt : Math.max(0, held - dt * 1.5);
        const bar = $('.hold i');
        if (bar) bar.style.transform = `scaleX(${Math.min(1, held / need)})`;
        if (held >= need) end(true);
        else if (left <= 0) end(false);
      }
    };
  }

  /* 安靜觀察員：山羊低頭時前進，抬頭時不動 */
  function freezeGame(S) {
    let used = 0, near = 0, phase = '', until = 0, t = 0, scared = 0;
    const set = (p, sec) => {
      phase = p;
      t = 0;
      until = sec;
      const word = { eat: '低頭吃東西，慢慢靠近', warn: '好像聽到什麼了…', look: '抬頭了，不要動！', scared: '嚇到牠了，退後幾步' }[p];
      // 兩張照片一直都在，只切換顯示，抬頭時才不會閃白
      if (!$('.goat')) card(`<div class="goat"><div class="thumb-photo">${photoTag('goat-morning-hot')}${photoTag('goat-evening-hot', 'up')}</div><div><p class="mo-step">山羊</p><p class="mo-q" data-read></p></div></div><div class="hold"><i></i></div>`);
      $('.goat').className = 'goat ' + p;
      $('.goat .mo-q').textContent = word;
      if (p === 'look') sfx('goat');
      if (p === 'scared') sfx('no');
      afterRender();
      bar();
    };
    const bar = () => { const b = $('.hold i'); if (b) b.style.transform = `scaleX(${near / 100})`; };
    return {
      hat: 'goat',
      begin: () => set('eat', 3.5),
      tick(dt) {
        used += dt;
        t += dt;
        if (used >= FREEZE_SECONDS) {
          return finish('freeze', Math.round(near), ' %', '時間到了。山羊低頭時動大一點，會前進得比較快。', null);
        }
        if (phase === 'eat' || phase === 'warn') {
          if (S.speed > .8) near = Math.min(100, near + Math.min(3, S.speed) * 3.2 * dt);
          bar();
          if (near >= 100) {
            const sec = Math.round(used);
            return finish('freeze', sec, ' 秒', scared ? `成功靠近山羊了！途中嚇到牠 ${scared} 次，下次再輕一點。` : '太安靜了，山羊完全沒有被嚇到！', sec);
          }
        }
        // 抬頭後給半秒多的反應時間
        if (phase === 'look' && t > .7 && S.speed > 1) {
          scared += 1;
          near = Math.max(0, near - 18);
          return set('scared', 1.8);
        }
        if (t < until) return;
        if (phase === 'eat') set('warn', .8);
        else if (phase === 'warn') set('look', 2.2 + Math.random() * 1.2);
        else set('eat', 2.6 + Math.random() * 2.4);
      }
    };
  }

  function stop() {
    session += 1;
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    timers = [];
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
  }

  document.addEventListener('visibilitychange', () => {
    const v = $('.motion video');
    if (!document.hidden && stream && v) v.play().catch(() => {});
  });

  function onClick(t) {
    if (t.dataset.body) { start(t.dataset.body); return true; }
    if (t.dataset.bodyAnimal) { animal = t.dataset.bodyAnimal; introView('catch'); return true; }
    return false;
  }

  const rowsHTML = () => ['catch', 'mimic', 'freeze'].map(k => `<a class="more-row" href="#/body/${k}"><span>${GAMES[k].title}</span><span class="more-sub">${bestText(k) || { catch: '用雙手接住能吃的', mimic: '用身體學動物', freeze: '山羊抬頭就別動' }[k]}</span></a>`).join('');

  return { introView, onClick, stop, rowsHTML };
}
