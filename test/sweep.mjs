// Rastgele tam oyunlar: motor hiçbir durumda kilitlenmemeli ve tüm ödüller dağılmalı.
import * as G from '../src/game.js';
const titles = {}; let now = 1e12; const stats = { games: 0, draws: 0, duels: 0, swaps: 0, steals: 0, escapes: 0, leftovers: 0, lottery: 0 };
const M = { maxDuel: 0 };
function play(rules, nPlayers, style) {
  M.maxDuel = 0; M.duels = 0; M.lottery = 0; M.firstPrize = 0;
  const s = G.newRoom('TEST1', 'h', rules, now);
  const ps = []; for (let i = 0; i < nPlayers; i++) ps.push(G.join(s, 'P' + i));
  const cards = G.shuffled(Array.from({ length: 100 }, (_, i) => i + 1));
  ps.forEach((p, i) => { G.chooseCard(s, p.id, cards[i], { g: '★', c: '#112233' }); G.ready(s, p.id); });
  G.start(s);
  const resolve = () => {
    for (let guard = 0; guard < 400 && s.phase === 'game' && (s.pending || s.duel); guard++) {
      if (s.duel) {
        stats.duels++; M.duels++; M.maxDuel = Math.max(M.maxDuel, s.duel.players.length);
        now = Math.max(now, s.duel.startsAt) + 100;
        if (style.silent) { now = s.duel.endsAt + 1; G.tick(s, now); }
        else for (const pid of [...s.duel.players]) { if (!s.duel) break; try { G.answer(s, pid, style.tie ? 5 : Math.floor(Math.random() * 3000), now); } catch (e) { if (!(e instanceof G.GameError)) throw e; } }
        if (s.duelResult?.lottery) { stats.lottery++; M.lottery++; }
      } else if (s.pending) {
        const el = G.eligiblePrizes(s); if (!el.length) throw new Error('pending with no eligible prize ' + JSON.stringify(s.pending));
        if (s.pending.source === 'thief') stats.steals++; if (s.pending.source === 'kalan') stats.leftovers++;
        if (style.hostPicks) { now = s.pending.deadline + 1; G.claim(s, 'host', el[0], now); } else G.claim(s, s.pending.pid, el[Math.floor(Math.random() * el.length)], now);
      }
    }
    if (s.phase === 'game' && (s.pending || s.duel)) throw new Error('stuck in pending/duel');
  };
  for (let guard = 0; guard < 2000 && s.phase === 'game'; guard++) {
    now = Math.max(now, s.revealAt) + 50;
    if (s.drawn.length < 90) { const r = G.draw(s, now); stats.draws++; if (r.special === 'swap') stats.swaps++; if (s.ev.escaped) stats.escapes++; now = s.revealAt + 10; }
    resolve();
    if (s.phase !== 'game') break;
    // kontrol: 'lazy' oyuncular kontrolü 90. topa bırakır
    const mayCheck = !style.lazy || s.drawn.length >= 90;
    if (mayCheck && s.rowPrizes < s.rules.stages.length) {
      const ds = new Set(s.drawn), need = s.rules.stages[s.rowPrizes];
      for (const p of s.players) {
        if (G.completeRows(p.card, ds) >= need) { try { const c = G.check(s, p.id, now); if (!c.ok) throw new Error('check should pass'); resolve(); } catch (e) { if (!(e instanceof G.GameError)) throw e; } if (s.phase !== 'game') break; }
        else if (Math.random() < 0.02) { try { const c = G.check(s, p.id, now); if (c.ok) throw new Error('check should fail'); } catch (e) { if (!(e instanceof G.GameError)) throw e; } }
        if (s.drawn.length < 90) break; // topta en fazla bir ödül
      }
    }
    if (s.drawn.length >= 90 && s.phase === 'game' && !s.pending && !s.duel && s.rowPrizes >= s.rules.stages.length) { G.settle(s, now); resolve(); }
  }
  if (s.phase !== 'finished') throw new Error(`game did not finish: drawn ${s.drawn.length} rows ${s.rowPrizes} prizes ${s.prizes.filter(g => g.owner).length}/${s.prizes.length}`);
  if (!s.prizes.filter((g) => s.rules.pick || g.kind === 'row').every((g) => g.owner)) throw new Error('unowned prizes at finish');
  // görünümde gizli bilgi sızmamalı
  const v = JSON.stringify(G.view(s, { role: 'player', pid: ps[0].id }));
  if (v.includes('"order"') || v.includes('hostToken') || v.includes(ps[1].token)) throw new Error('view leaks secrets');
  if (s.pool) { const sum = Object.values(s.money).reduce((a, b) => a + b, 0); if (sum + s.pool.undistributed !== s.pool.total || Object.values(s.money).some((v) => v < 0 || !Number.isInteger(v))) throw new Error('havuz tutmuyor ' + JSON.stringify([s.money, s.pool])); if (s.prizes.every((g) => g.amt % 5 === 0) && Object.values(s.money).some((v) => v % 5)) throw new Error('küsurat kaldı ' + JSON.stringify([s.money, s.pool, s.prizes.map((g) => g.amt)])); stats.pools = (stats.pools || 0) + 1; }
  if (!s.karne || s.players.some((p) => !s.karne[p.id] || !s.karne[p.id].title || /undefined|NaN/.test(s.karne[p.id].line))) throw new Error('karne eksik: ' + JSON.stringify(s.karne));
  for (const k of Object.values(s.karne)) titles[k.title] = (titles[k.title] || 0) + 1;
  stats.games++;
  return s;
}

// ---------- geniş tarama: her ayar için birçok oyun, olağandışı durumları say ----------
const rows = [], odd = {};
const note = (k, cfg) => { (odd[k] = odd[k] || { n: 0, ex: [] }).n++; if (odd[k].ex.length < 3) odd[k].ex.push(cfg); };
function run(label, rules, n, reps) {
  const a = { draws: 0, min: 99, max: 0, duels: 0, maxDuel: 0, lottery: 0, goldLost: 0, thiefUnused: 0, zero: 0, unowned: 0 };
  for (let r = 0; r < reps; r++) {
    const style = styles[r % styles.length]; const s = play(rules, n, style); const d = s.drawn.length;
    a.draws += d; a.min = Math.min(a.min, d); a.max = Math.max(a.max, d); a.duels += M.duels; a.maxDuel = Math.max(a.maxDuel, M.maxDuel); a.lottery += M.lottery;
    if (!style.lazy) a.goldLost += s.goldenLost || 0; /* 'lazy' tarzda kimse bağırmadığı için özel toplar küreye hiç girmez */ a.thiefUnused += s.thiefLeft || 0; a.unowned += s.prizes.filter((g) => !g.owner).length; a.zero += s.pool ? s.prizes.filter((g) => g.amt === 0).length : 0;
  }
  const cfg = `${label} n=${n}`;
  if (a.goldLost) note('altın top sahipsiz kaldı (sayı kimsede yok)', cfg);
  if (a.thiefUnused / reps > 0.5) note('hırsız toplarının yarıdan fazlası kullanılmadı', cfg);
  if (a.zero) note('havuzda 0 değerinde ödül', cfg);
  if (a.maxDuel >= 8) note('8 ve üstü kişilik düello', cfg);
  if (a.lottery / Math.max(1, a.duels) > 0.5) note('düelloların yarıdan fazlası kurayla bitti', cfg);
  rows.push([label, n, (a.draws / reps).toFixed(0), a.min, a.max, (a.duels / reps).toFixed(1), a.maxDuel, a.goldLost, (a.thiefUnused / reps).toFixed(1), a.unowned, a.zero]);
}
const styles = [{}, {}, { lazy: true }, { hostPicks: true }, {}, { silent: true }];
const NS = [2, 3, 4, 6, 8, 12, 16, 20, 25];
let games = 0;
for (const n of NS) {
  for (const gifts of [5, 8, 12, 16]) for (const thief of [0, 2, 4]) for (const swap of [0, 3]) { run(`parti p${gifts} h${thief} t${swap}`, { mode: 'parti', gifts, thief, swap }, n, 8); games += 8; }
  for (const golden of [0, 3, 15]) for (const thief of [0, 5, 15]) for (const swap of [0, 15]) for (const pool of [0, 50, 7]) { run(`klasik a${golden} h${thief} t${swap} ${pool ? 'havuz' + pool : 'ödül'}`, { mode: 'klasik', golden, thief, swap, pool: !!pool, fee: pool }, n, 6); games += 6; }
}
console.log('OYUN', games, 'hepsi bitti, kilitlenme yok');
const by = (f) => { const m = {}; for (const r of rows) { const k = f(r); (m[k] = m[k] || []).push(r); } return m; };
console.log('\nORTALAMA TOP SAYISI (oyun bitene kadar), oyuncu sayısına göre');
for (const mode of ['parti', 'klasik']) { const g = by((r) => r[1]); console.log(mode, NS.map((n) => { const rs = g[n].filter((r) => r[0].startsWith(mode)); return `${n}k:${(rs.reduce((a, r) => a + +r[2], 0) / rs.length).toFixed(0)}`; }).join('  ')); }
console.log('\nEN KALABALIK DÜELLO, oyuncu sayısına göre'); { const g = by((r) => r[1]); console.log(NS.map((n) => `${n}k:${Math.max(...g[n].map((r) => r[6]))}`).join('  ')); }
console.log('\nOLAĞANDIŞI DURUMLAR'); for (const [k, v] of Object.entries(odd)) console.log(`- ${k}: ${v.n} ayar. Örnek: ${v.ex.join(' | ')}`);
