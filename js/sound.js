const KEY = 'fnr-settings-v1';

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    return { sound: s.sound !== false, read: s.read === true };
  } catch {
    return { sound: true, read: false };
  }
}

const state = load();

export const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const settings = () => ({ sound: state.sound, read: state.read && canSpeak });

export function setSetting(k, v) {
  if (k !== 'sound' && k !== 'read') return;
  state[k] = !!v;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  if (k === 'read' && !v) stopSpeech();
}

let ac = null;

function audio() {
  if (!state.sound) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = ac || new AC();
    if (ac.state !== 'running') ac.resume();
    return ac;
  } catch {
    return null;
  }
}

window.addEventListener('pointerdown', audio);

function tone(c, { f, to = f, at = 0, len = .15, type = 'sine', vol = .16, cut = 0, trem = 0 }) {
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.04, len / 3));
  g.gain.exponentialRampToValueAtTime(.0001, t + len);
  let last = g;
  if (cut) {
    const b = c.createBiquadFilter();
    b.type = 'lowpass';
    b.frequency.value = cut;
    g.connect(b);
    last = b;
  }
  if (trem) {
    const m = c.createGain();
    const l = c.createOscillator();
    const d = c.createGain();
    m.gain.value = .6;
    d.gain.value = .4;
    l.frequency.value = trem;
    l.connect(d).connect(m.gain);
    l.start(t);
    l.stop(t + len);
    last.connect(m);
    last = m;
  }
  o.connect(g);
  last.connect(c.destination);
  o.start(t);
  o.stop(t + len + .02);
}

const SOUNDS = {
  ok: [{ f: 660, len: .14 }, { f: 880, at: .11, len: .24 }],
  no: [{ f: 260, to: 190, len: .28, type: 'triangle' }],
  flip: [{ f: 520, to: 700, len: .07, vol: .07, type: 'triangle' }],
  win: [523, 659, 784, 1047].map((f, i) => ({ f, at: i * .12, len: i === 3 ? .45 : .18 })),
  cow: [{ f: 125, to: 165, len: .4, type: 'sawtooth', cut: 520, vol: .3 }, { f: 165, to: 105, at: .34, len: .9, type: 'sawtooth', cut: 460, vol: .3 }],
  goat: [{ f: 430, to: 370, len: .8, type: 'sawtooth', cut: 1500, vol: .14, trem: 11 }],
  rabbit: [{ f: 130, to: 55, len: .13, vol: .4 }, { f: 130, to: 55, at: .24, len: .13, vol: .4 }]
};

export function sfx(name) {
  const c = audio();
  if (!c || !SOUNDS[name]) return;
  try { SOUNDS[name].forEach(n => tone(c, n)); } catch {}
}

export function stopSpeech() {
  if (canSpeak) speechSynthesis.cancel();
}

export function speak(text) {
  if (!canSpeak || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-TW';
  u.rate = .92;
  const vs = speechSynthesis.getVoices();
  const v = vs.find(x => /zh[-_]TW/i.test(x.lang)) || vs.find(x => /^zh/i.test(x.lang));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
