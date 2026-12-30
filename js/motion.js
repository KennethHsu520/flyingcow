import { ANIMALS } from './data.js';
import { QUIZ } from './extra.js';
import * as store from './store.js';
import { sfx, settings } from './sound.js';
import { readGesture } from './gesture.js';

const ROUND = 6;
const HOLD_MS = 900;
const FRAME_MS = 60;

const HATS = {
  cow: '<path d="M62 74 C34 70 26 46 34 24 C44 44 60 50 78 54 Z M138 74 C166 70 174 46 166 24 C156 44 140 50 122 54 Z" fill="#F0E6CF"/><path d="M60 82 C40 66 14 70 8 86 C22 104 46 102 62 94 Z" fill="#2B2620"/><path d="M140 82 C160 66 186 70 192 86 C178 104 154 102 138 94 Z" fill="#FBF9F4"/><path d="M154 86 C164 80 176 82 182 87 C172 94 162 94 154 86 Z" fill="#E9B7A6" stroke="none"/><path d="M66 84 C72 52 128 52 134 84 C112 76 88 76 66 84 Z" fill="#FBF9F4"/><path d="M96 60 C108 56 126 64 132 80 C116 78 104 74 96 60 Z" fill="#2B2620" stroke="none"/>',
  goat: '<path d="M78 72 C66 44 48 26 28 18 C40 40 48 60 60 82 Z M122 72 C134 44 152 26 172 18 C160 40 152 60 140 82 Z" fill="#C9B79A"/><path d="M44 34 L56 28 M52 48 L66 42 M156 34 L144 28 M148 48 L134 42" fill="none"/><path d="M60 86 C40 80 18 88 8 104 C28 112 48 106 62 98 Z M140 86 C160 80 182 88 192 104 C172 112 152 106 138 98 Z" fill="#FBF9F4"/><path d="M62 90 C70 56 88 64 92 56 C98 66 108 58 112 64 C124 60 134 70 138 90 C114 80 86 80 62 90 Z" fill="#FBF9F4"/>',
  rabbit: '<path d="M88 82 C58 56 46 14 62 2 C82 -2 98 44 100 78 Z M112 82 C142 56 154 14 138 2 C118 -2 102 44 100 78 Z" fill="#D9B48C"/><path d="M84 68 C68 46 62 20 67 13 C78 16 88 44 91 66 Z M116 68 C132 46 138 20 133 13 C122 16 112 44 109 66 Z" fill="#EDBFAE" stroke="none"/><path d="M64 90 C72 66 128 66 136 90 C114 82 86 82 64 90 Z" fill="#D9B48C"/>'
};
export const hatSVG = id => `<svg viewBox="0 0 200 110" aria-hidden="true" stroke="#2B2620" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${HATS[id]}</svg>`;

export const person = arms => `<svg viewBox="0 0 120 130" aria-hidden="true" fill="none" stroke="#2B2620" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M32 128 C30 96 34 78 60 78 C86 78 90 96 88 128" fill="#DDE4D2"/><circle cx="60" cy="54" r="17" fill="#F8D5B4"/><path d="M43 52 C42 28 78 28 77 52 C68 50 62 46 60 42 C56 48 50 50 43 52 Z" fill="#5B4030"/><path d="M53 58 V59 M67 58 V59"/><path d="M55 64 C58 67 62 67 65 64"/>${arms}</svg>`;
export const limb = d => `<path d="${d}" stroke-width="13"/><path d="${d}" stroke="#83A06D" stroke-width="8"/>`;
const POSE_O = person(limb('M38 88 C8 66 18 20 56 13') + limb('M82 88 C112 66 102 20 64 13'));
const POSE_X = person(limb('M36 90 L30 116 L78 88') + limb('M84 90 L90 116 L42 88'));

let libs = null;

export async function loadPose() {
  if (libs) return libs;
  const { PoseLandmarker } = await import('../vendor/pose/vision_bundle.js');
  const url = f => new URL('../vendor/pose/' + f, import.meta.url).href;
  const files = { wasmLoaderPath: url('vision_wasm_internal.js'), wasmBinaryPath: url('vision_wasm_internal.wasm') };
  const make = delegate => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: url('pose_landmarker_lite.task'), delegate },
    runningMode: 'VIDEO',
    numPoses: 1
  });
  try { libs = await make('GPU'); } catch { libs = await make('CPU'); }
  return libs;
}

export function createMotion({ view, setTabs, shuffle, buzz, afterRender, sayBtn, cameraSupport, errorText }) {
  let session = 0;
  let stream = null;
  let raf = 0;
  let timer = null;
  let g = null;

  function introView(msg = '') {
    stop();
    setTabs('games');
    const best = store.motionBest();
    view.innerHTML = `
    <section class="page motion-intro">
      <p class="eyebrow">體感挑戰</p>
      <h1 class="title">用動作回答</h1>
      ${msg ? `<p class="sheet-msg" role="alert">${msg}</p>` : ''}
      <p class="lead" data-read>打開前鏡頭，看到題目就用雙手比出答案，停住一秒就算回答。</p>
      <div class="poses">
        <div>${POSE_O}<p><b>比圈是「對」</b>雙手在頭上圍成圈</p></div>
        <div>${POSE_X}<p><b>比叉是「錯」</b>雙手在胸前交叉</p></div>
      </div>
      <ul class="motion-tips">
        <li>把手機立在桌上，往後退兩、三步，讓頭和雙手都在畫面裡。</li>
        <li>注意四周有沒有東西，不要撞到別人。</li>
        <li>影像只在這支手機裡辨識，不會錄影，也不會上傳。</li>
      </ul>
      <div class="actions"><button type="button" class="btn btn-primary" data-mo="start">打開鏡頭開始</button></div>
      <p class="hint">第一次要下載約 20 MB 的動作辨識檔案，建議使用 Wi-Fi。${best == null ? '' : `最佳紀錄 ${best} / ${ROUND}。`}</p>
    </section>`;
    window.scrollTo(0, 0);
    afterRender();
  }

  async function start() {
    stop();
    const my = session;
    const support = cameraSupport();
    if (support !== 'ok') return introView(errorText(support));
    view.innerHTML = `
    <section class="motion" aria-label="體感挑戰">
      <div class="mo-cam"><video playsinline muted autoplay></video></div>
      <div class="mo-over" aria-hidden="true"><i class="mo-hat"></i><i class="mo-hand"></i><i class="mo-hand"></i></div>
      <a class="mo-exit" href="#/games" aria-label="離開"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18"/></svg></a>
      <div class="mo-card" aria-live="polite"></div>
      <div class="mo-btns">
        <button type="button" data-mo="o"><span></span>${POSE_O}<b>對</b></button>
        <button type="button" data-mo="x"><span></span>${POSE_X}<b>錯</b></button>
      </div>
    </section>`;
    g = { phase: 'load', items: [], i: 0, score: 0, hold: null, since: 0, need: '', last: 0, miss: 0, ts: 0 };
    card('<p class="mo-q">正在開啟鏡頭…</p>');
    const video = view.querySelector('video');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
      if (my !== session) { s.getTracks().forEach(t => t.stop()); return; }
      stream = s;
      s.getVideoTracks()[0].addEventListener('ended', () => { if (my === session) introView('鏡頭被中斷了，請再按一次開始。'); });
      video.srcObject = s;
      await video.play();
    } catch (e) {
      if (my !== session) return;
      const n = e && e.name;
      return introView(errorText(n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'nocamera' : n === 'NotReadableError' ? 'busy' : 'failed'));
    }
    if (my !== session) return;
    card('<p class="mo-q">正在準備動作辨識…</p><p class="mo-note">第一次會比較久，請稍等。</p>');
    let pose;
    try {
      pose = await loadPose();
    } catch {
      if (my === session) introView('動作辨識沒有載入成功，請確認網路後再試一次。');
      return;
    }
    if (my !== session) return;
    g.phase = 'try-o';
    renderTry();
    const loop = now => {
      if (my !== session) return;
      raf = requestAnimationFrame(loop);
      if (now - g.last < FRAME_MS || video.readyState < 2 || !video.videoWidth) return;
      g.last = now;
      g.ts = Math.max(g.ts + 1, Math.round(now));
      let r = null;
      try { r = pose.detectForVideo(video, g.ts); } catch { return; }
      const lm = r && r.landmarks && r.landmarks[0];
      const pts = lm ? lm.map(p => ({ x: p.x * video.videoWidth, y: p.y * video.videoHeight, visibility: p.visibility })) : null;
      if (r && r.close) r.close();
      draw(pts, video);
      track(readGesture(pts), now);
    };
    raf = requestAnimationFrame(loop);
  }

  function draw(p, video) {
    const over = view.querySelector('.mo-over');
    if (!over) return;
    over.classList.toggle('on', !!p);
    if (!p) return;
    const W = over.clientWidth, H = over.clientHeight;
    const s = Math.max(W / video.videoWidth, H / video.videoHeight);
    const ox = (W - video.videoWidth * s) / 2, oy = (H - video.videoHeight * s) / 2;
    const at = q => ({ x: W - (q.x * s + ox), y: q.y * s + oy });
    const a = at(p[7]), b = at(p[8]);
    const [l, r] = a.x < b.x ? [a, b] : [b, a];
    const sw = Math.hypot(p[11].x - p[12].x, p[11].y - p[12].y) * s;
    const ear = Math.max(Math.hypot(r.x - l.x, r.y - l.y), sw * .38);
    const w = ear * 2.1;
    const ang = Math.atan2(r.y - l.y, r.x - l.x);
    const cx = (l.x + r.x) / 2 + Math.sin(ang) * ear * .62, cy = (l.y + r.y) / 2 - Math.cos(ang) * ear * .62;
    const [hat, ...hands] = over.children;
    hat.style.width = w + 'px';
    hat.style.transform = `translate(${cx - w / 2}px, ${cy - w * .46}px) rotate(${ang}rad)`;
    [15, 16].forEach((n, i) => {
      const q = at(p[n]);
      hands[i].style.opacity = p[n].visibility > .45 ? 1 : 0;
      hands[i].style.transform = `translate(${q.x}px, ${q.y}px)`;
    });
  }

  function track(ges, now) {
    const btns = view.querySelectorAll('.mo-btns button');
    if (!btns.length) return;
    g.miss = ges === 'none' ? g.miss + 1 : 0;
    view.querySelector('.motion').classList.toggle('lost', g.miss > 15);
    if (g.need && ges !== g.need) g.need = '';
    const live = !g.need && (g.phase === 'q' || g.phase === 'try-o' || g.phase === 'try-x');
    const cur = live && (ges === 'o' || ges === 'x') ? ges : null;
    // 辨識偶爾會漏一兩格，短暫中斷不歸零
    if (cur) {
      if (g.hold !== cur) { g.hold = cur; g.since = now; }
      g.seen = now;
    } else if (g.hold && (!live || now - g.seen > 260)) g.hold = null;
    const part = g.hold ? Math.min(1, (now - g.since) / HOLD_MS) : 0;
    btns.forEach(b => { b.firstElementChild.style.transform = `scaleX(${b.dataset.mo === g.hold ? part : 0})`; });
    if (part >= 1) {
      const v = g.hold;
      g.hold = null;
      g.need = v;
      give(v);
    }
  }

  function card(html) {
    const c = view.querySelector('.mo-card');
    if (c) c.innerHTML = html + '<p class="mo-lost">看不到你，請讓頭和雙手都在畫面裡。</p>';
  }

  function setHat(id) {
    const h = view.querySelector('.mo-hat');
    if (h) h.innerHTML = id ? hatSVG(id) : '';
  }

  function renderTry() {
    setHat('rabbit');
    card(g.phase === 'try-o'
      ? '<p class="mo-step">先練習</p><p class="mo-q" data-read>雙手在頭上比一個圈</p>'
      : '<p class="mo-step">很好，再一個</p><p class="mo-q" data-read>雙手在胸前比一個叉</p>');
    afterRender();
  }

  function give(v) {
    if (!g) return;
    if (g.phase === 'try-o' || g.phase === 'try-x') {
      if (v !== g.phase.slice(-1)) return;
      sfx('ok');
      if (g.phase === 'try-o') { g.phase = 'try-x'; renderTry(); } else begin();
      return;
    }
    if (g.phase !== 'q') return;
    const it = g.items[g.i];
    const ok = (v === 'o') === it.answer;
    if (ok) g.score += 1;
    buzz(ok);
    g.phase = 'a';
    card(`<p class="mo-step">第 ${g.i + 1} / ${ROUND} 題</p><p class="mo-q ${ok ? 'ok' : 'no'}" data-read>${ok ? '答對了！' : `答錯了，答案是「${it.answer ? '對' : '錯'}」`}</p><p class="mo-note" data-read>${it.note}</p>`);
    afterRender();
    timer = setTimeout(next, settings().read ? 8000 : 4200);
  }

  function begin() {
    const all = ANIMALS.flatMap(a => shuffle(QUIZ[a.id]).slice(0, ROUND / ANIMALS.length).map(q => ({ ...q, id: a.id, name: a.name })));
    g.items = shuffle(all);
    g.i = -1;
    g.score = 0;
    next();
  }

  function next() {
    if (!g) return;
    g.i += 1;
    if (g.i >= ROUND) return finish();
    g.phase = 'q';
    const it = g.items[g.i];
    setHat(it.id);
    card(`<p class="mo-step">第 ${g.i + 1} / ${ROUND} 題　答對 ${g.score} 題</p><p class="mo-q" data-read>${it.text}</p>${sayBtn()}`);
    afterRender();
  }

  function finish() {
    const score = g.score;
    stop();
    store.recordMotion(score);
    sfx('win');
    view.innerHTML = `
    <section class="page motion-end">
      <p class="eyebrow">體感挑戰</p>
      <div class="score"><span class="big">${score}</span><span> / ${ROUND}</span></div>
      <p class="lead" data-read>${score === ROUND ? '全部答對，動作也很漂亮！' : score >= 4 ? '很不錯，再動一動挑戰全對。' : '活動完身體，再來挑戰一次。'}</p>
      <div class="actions"><button type="button" class="btn btn-primary" data-mo="start">再玩一次</button><a class="btn" href="#/games">玩其他遊戲</a></div>
    </section>`;
    window.scrollTo(0, 0);
    afterRender();
  }

  function stop() {
    session += 1;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    g = null;
  }

  document.addEventListener('visibilitychange', () => {
    const v = view.querySelector('.motion video');
    if (!document.hidden && v && v.srcObject) v.play().catch(() => {});
  });

  function onClick(t) {
    const m = t.dataset.mo;
    if (!m) return false;
    if (m === 'start') start();
    else give(m);
    return true;
  }

  return { introView, onClick, stop };
}
