// Kart üretimi: sunucu ve tarayıcı aynı dosyayı kullanır, böylece kartlar her yerde aynıdır.
export const ROWS = 5;
export const CARD_COUNT = 100;
// ---------- kartlar: 100 sabit kart, her cihazda aynı ----------
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cardCache = {};
// Her kart 5 sıra x 9 sütun, her sırada 5 sayı (toplam 25). Sütun c kendi onluğundan sayı taşır.
export function makeCard(id) {
  if (cardCache[id]) return cardCache[id];
  const rnd = mulberry32(id * 7919 + 20261219);
  const ri = (n) => Math.floor(rnd() * n);
  let rows;
  for (;;) {
    const counts = Array(9).fill(2);
    for (let k = 0; k < 7;) { const c = ri(9); if (counts[c] < 4) { counts[c]++; k++; } }
    const need = Array(ROWS).fill(5), cols = []; let ok = true;
    for (let c = 0; c < 9 && ok; c++) {
      const pick = [];
      for (let k = 0; k < counts[c]; k++) {
        let best = -1, ties = [];
        for (let r = 0; r < ROWS; r++) { if (pick.includes(r)) continue; if (need[r] > best) { best = need[r]; ties = [r]; } else if (need[r] === best) ties.push(r); }
        if (best <= 0) { ok = false; break; }
        const r = ties[ri(ties.length)]; pick.push(r); need[r]--;
      }
      cols.push(pick.sort((a, b) => a - b));
    }
    if (!ok || need.some((x) => x)) continue;
    rows = Array.from({ length: ROWS }, () => Array(9).fill(0));
    for (let c = 0; c < 9; c++) {
      const lo = c === 0 ? 1 : c * 10, hi = c === 8 ? 90 : c * 10 + 9, set = new Set();
      while (set.size < cols[c].length) set.add(lo + ri(hi - lo + 1));
      const nums = [...set].sort((a, b) => a - b);
      cols[c].forEach((r, i) => { rows[r][c] = nums[i]; });
    }
    break;
  }
  return (cardCache[id] = { id, rows, nums: rows.flat().filter(Boolean) });
}
