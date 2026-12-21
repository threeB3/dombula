// Rastgele tam oyunlar: motor hiçbir durumda kilitlenmemeli ve tüm ödüller dağılmalı.
import * as G from '../src/game.js';
const titles = {}; let now = 1e12; const stats = { games: 0, draws: 0, duels: 0, swaps: 0, steals: 0, escapes: 0, leftovers: 0, lottery: 0 };
function play(rules, nPlayers, style) {
  const s = G.newRoom('TEST1', 'h', rules, now);
  const ps = []; for (let i = 0; i < nPlayers; i++) ps.push(G.join(s, 'P' + i));
  const cards = G.shuffled(Array.from({ length: 100 }, (_, i) => i + 1));
  ps.forEach((p, i) => { G.chooseCard(s, p.id, cards[i], { g: '★', c: '#112233' }); G.ready(s, p.id); });
  G.start(s);
  const resolve = () => {
    for (let guard = 0; guard < 400 && s.phase === 'game' && (s.pending || s.duel); guard++) {
      if (s.duel) {
        stats.duels++;
        now = Math.max(now, s.duel.startsAt) + 100;
        if (style.silent) { now = s.duel.endsAt + 1; G.tick(s, now); }
        else for (const pid of [...s.duel.players]) { if (!s.duel) break; try { G.answer(s, pid, style.tie ? 5 : Math.floor(Math.random() * 3000), now); } catch (e) { if (!(e instanceof G.GameError)) throw e; } }
        if (s.duelResult?.lottery) stats.lottery++;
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
}
// kart doğrulaması
const sig = new Set();
for (let i = 1; i <= 100; i++) { const c = G.makeCard(i); if (c.nums.length !== 25 || new Set(c.nums).size !== 25 || c.rows.some((r) => r.filter(Boolean).length !== 5)) throw new Error('bad card ' + i); sig.add(c.nums.join()); }
if (sig.size !== 100) throw new Error('duplicate cards');
const styles = [{}, { lazy: true }, { tie: true }, { silent: true }, { hostPicks: true }, { lazy: true, silent: true }];
for (let i = 0; i < 600; i++) {
  const n = 2 + (i % 24), st = styles[i % styles.length];
  play({ mode: 'parti', gifts: 5 + (i % 12), thief: i % 5, swap: i % 4 }, n, st);
  if (i % 2 === 0) play({ mode: 'klasik', labels: ['50 TL', '', 'Bulaşık yok'], golden: i % 6, thief: i % 5, swap: i % 4 }, n, st);
  play({ mode: 'klasik', pool: true, fee: 1 + (i * 7) % 250, unit: 'TL', golden: i % 16, thief: (i * 3) % 16, swap: i % 9 }, n, st);
}
console.log('OK', JSON.stringify(stats));
console.log('unvanlar', JSON.stringify(titles));
