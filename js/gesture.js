// MediaPipe Pose 的關節編號
const NOSE = 0, L_SH = 11, R_SH = 12, L_EL = 13, R_EL = 14, L_WR = 15, R_WR = 16;

const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const crossing = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

// 傳入以像素為單位的關節座標，回傳 'none'（看不到人）、'idle'、'o' 或 'x'
export function readGesture(p) {
  if (!p) return 'none';
  const seen = i => p[i] && (p[i].visibility == null || p[i].visibility > .45);
  if (![NOSE, L_SH, R_SH].every(seen)) return 'none';
  const sw = Math.hypot(p[L_SH].x - p[R_SH].x, p[L_SH].y - p[R_SH].y);
  if (sw < 24) return 'none';
  if (!seen(L_WR) || !seen(R_WR)) return 'idle';
  const lw = p[L_WR], rw = p[R_WR];
  const dir = Math.sign(p[L_SH].x - p[R_SH].x);
  const swapped = -dir * (lw.x - rw.x) / sw;
  const high = lw.y < p[NOSE].y - sw * .12 && rw.y < p[NOSE].y - sw * .12;
  if (swapped > (high ? .45 : .12) && crossing(p[L_EL], lw, p[R_EL], rw)) return 'x';
  if (high && Math.hypot(lw.x - rw.x, lw.y - rw.y) < sw * 1.9) return 'o';
  return 'idle';
}
