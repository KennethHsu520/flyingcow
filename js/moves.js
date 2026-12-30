// 純計算：輸入以畫面像素表示的關節（已左右鏡像），判斷動作
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function bodyOf(p) {
  if (!p) return null;
  const ok = i => p[i] && p[i].visibility > .45;
  if (!ok(0) || !ok(11) || !ok(12)) return null;
  const sw = Math.hypot(p[11].x - p[12].x, p[11].y - p[12].y);
  if (sw < 20) return null;
  const c = mid(p[11], p[12]);
  // 手掌大約在手腕再往前一點
  const hand = (el, wr) => ok(wr) ? { x: p[wr].x + (p[wr].x - p[el].x) * .3, y: p[wr].y + (p[wr].y - p[el].y) * .3 } : null;
  const left = p[11].x < p[12].x ? [11, 13, 15] : [12, 14, 16];
  const right = left[0] === 11 ? [12, 14, 16] : [11, 13, 15];
  return {
    sw, c, nose: p[0],
    shL: p[left[0]], shR: p[right[0]],
    wrL: ok(left[2]) ? p[left[2]] : null, wrR: ok(right[2]) ? p[right[2]] : null,
    hands: [hand(left[1], left[2]), hand(right[1], right[2])],
    gap: (c.y - p[0].y) / sw
  };
}

// 兩格之間的移動速度，單位是「肩寬／秒」
export function speedOf(a, b, dt) {
  if (!a || !b || dt <= 0) return 0;
  const d = [[a.nose, b.nose], [a.wrL, b.wrL], [a.wrR, b.wrR]].filter(([m, n]) => m && n).map(([m, n]) => Math.hypot(m.x - n.x, m.y - n.y));
  return d.length ? Math.max(...d) / b.sw / dt : 0;
}

export const CHECKS = {
  ears: b => !!b.wrL && !!b.wrR && b.wrL.y < b.nose.y - b.sw * .25 && b.wrR.y < b.nose.y - b.sw * .25 && b.wrR.x > b.wrL.x + b.sw * .15,
  bridge: b => !!b.wrL && !!b.wrR && b.wrL.x < b.shL.x - b.sw * .85 && b.wrR.x > b.shR.x + b.sw * .85 && Math.abs(b.wrL.y - b.shL.y) < b.sw * .65 && Math.abs(b.wrR.y - b.shR.y) < b.sw * .65,
  hello: b => { const h = [b.wrL, b.wrR].map(w => !!w && w.y < b.nose.y); return h[0] !== h[1]; },
  graze: (b, m) => b.gap < m.gap * .6,
  tail: (b, m) => m.speed > 1.6,
  still: (b, m) => m.speed < .55 && [b.wrL, b.wrR].every(w => !w || w.y > b.c.y + b.sw * .4)
};
