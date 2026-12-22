// Tombala oyun motoru. Saf mantık: ağ, saat ve depolama bilmez; `now` dışarıdan verilir.
// Hem Cloudflare Durable Object içinde hem Node testlerinde aynı dosya çalışır.

import { makeCard, ROWS, CARD_COUNT } from '../public/cards.js';
export { makeCard, ROWS, CARD_COUNT };
export const PLAYER_COLORS = ['#FF6F52', '#2E8C8A', '#7C6BE0', '#E0A100', '#E0559A', '#3B8FE0', '#4FA83D', '#8A5A3C'];
const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export class GameError extends Error {}
const fail = (m) => { throw new GameError(m); };

// ---------- rastgelelik (kriptografik) ----------
export function randInt(n) {
  const lim = Math.floor(4294967296 / n) * n, b = new Uint32Array(1);
  do { crypto.getRandomValues(b); } while (b[0] >= lim);
  return b[0] % n;
}
export function shuffled(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = randInt(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
export function newCode(n = 5) { let s = ''; for (let i = 0; i < n; i++) s += ROOM_ALPHABET[randInt(ROOM_ALPHABET.length)]; return s; }
export function newToken() { const b = new Uint8Array(24); crypto.getRandomValues(b); return [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); }

export function completeRows(cardId, drawnSet) {
  return makeCard(cardId).rows.filter((row) => row.filter(Boolean).every((n) => drawnSet.has(n))).length;
}

// ---------- düello soruları ----------
export const QUESTIONS = [
  ["Ay'ın Dünya'ya ortalama uzaklığı kaç km'dir?", 384400, 'km'], ['İlk benzinli otomobil (Benz Patent-Motorwagen) hangi yıl patent aldı?', 1886, ''],
  ['Everest Dağı kaç metre yüksekliğindedir?', 8849, 'm'], ['İstanbul hangi yıl fethedildi?', 1453, ''],
  ['365 günlük bir yılda kaç saniye vardır?', 31536000, 'sn'], ['Işık boşlukta saniyede kaç km yol alır?', 299792, 'km'],
  ['Yetişkin bir insanın vücudunda kaç kemik vardır?', 206, ''], ['Eyfel Kulesi hangi yıl açıldı?', 1889, ''],
  ['Titanik hangi yıl battı?', 1912, ''], ['İlk iPhone hangi yıl satışa çıktı?', 2007, ''],
  ["İnsan Ay'a ilk kez hangi yıl ayak bastı?", 1969, ''], ['Bir maraton kaç metredir?', 42195, 'm'],
  ["Dünya'nın ekvator çevresi kaç km'dir?", 40075, 'km'], ['Bir piyanoda kaç tuş vardır?', 88, ''],
  ["Güneş'in yüzey sıcaklığı yaklaşık kaç °C'dir?", 5500, '°C'], ["Dünya'nın Güneş'e ortalama uzaklığı kaç milyon km'dir?", 150, 'milyon km'],
  ["Mariana Çukuru'nun en derin noktası kaç metredir?", 10935, 'm'], ['Burj Khalifa kaç metre yüksekliğindedir?', 828, 'm'],
  ['Eyfel Kulesi kaç metre yüksekliğindedir?', 330, 'm'], ['Boğaziçi Köprüsü hangi yıl açıldı?', 1973, ''],
  ["Kıbrıs adasının yüzölçümü kaç km²'dir?", 9251, 'km²'], ['İlk modern Olimpiyat Oyunları hangi yıl yapıldı?', 1896, ''],
  ['Berlin Duvarı hangi yıl yıkıldı?', 1989, ''], ["Kolomb Amerika'ya hangi yıl ulaştı?", 1492, ''],
  ['Graham Bell telefonun patentini hangi yıl aldı?', 1876, ''], ['Wright kardeşler ilk motorlu uçuşu hangi yıl yaptı?', 1903, ''],
  ['Fransız Devrimi hangi yıl başladı?', 1789, ''], ['Atatürk hangi yıl doğdu?', 1881, ''],
  ['Periyodik tabloda kaç element vardır?', 118, ''], ['Ses havada saniyede yaklaşık kaç metre yol alır?', 343, 'm'],
  ['Dünya yaklaşık kaç milyon yaşındadır?', 4540, 'milyon yıl'], ['Dinozorların nesli yaklaşık kaç milyon yıl önce tükendi?', 66, 'milyon yıl'],
  ['Bir günde kaç dakika vardır?', 1440, 'dk'], ['Bir mil kaç metredir?', 1609, 'm'],
  ['Basketbol potası yerden kaç cm yüksektedir?', 305, 'cm'], ["Bir futbol kalesinin genişliği kaç cm'dir?", 732, 'cm'],
  ['İlk FIFA Dünya Kupası hangi yıl düzenlendi?', 1930, ''], ["Galatasaray UEFA Kupası'nı hangi yıl kazandı?", 2000, ''],
  ['Google hangi yıl kuruldu?', 1998, ''], ['YouTube hangi yıl kuruldu?', 2005, ''],
  ['Instagram hangi yıl yayına girdi?', 2010, ''], ['Kilimanjaro Dağı kaç metre yüksekliğindedir?', 5895, 'm'],
  ['Ağrı Dağı kaç metre yüksekliğindedir?', 5137, 'm'], ["Türkiye'nin yüzölçümü kaç km²'dir?", 783562, 'km²'],
  ['Çernobil nükleer kazası hangi yıl oldu?', 1986, ''], ['Sovyetler Birliği hangi yıl dağıldı?', 1991, ''],
  ['İlk Harry Potter kitabı hangi yıl yayımlandı?', 1997, ''], ["Dünya'nın ekvator çapı kaç km'dir?", 12756, 'km'],
  ['Malazgirt Meydan Muharebesi hangi yıl yapıldı?', 1071, ''], ['Osmanlı Devleti hangi yıl kuruldu?', 1299, ''],
];

// ---------- süreler (ms) ----------
export const T = { reveal: 3200, revealSpecial: 4200, duelLead: 1800, duel: 30000, duelGap: 3500, duelResult: 6000, pick: 60000 };

// ---------- oda ----------
const clampInt = (v, lo, hi, d) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const cleanText = (t, max) => String(t ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);

// mode 'parti': 5 basamak + altın toplar; numaralı paketleri kazanan seçer.
// mode 'klasik': 1., 2. ve 3. tombala; ödül basamağa bağlıdır.
// Özel toplar (altın, hırsız, takas) iki modda da açılıp kapatılabilir; 0 kapalı demektir.
export const MAX_PLAYERS = 25;
// Havuz ağırlıkları: 1., 2., 3. tombala ve her altın top.
const POOL_W = [20, 30, 50], POOL_GOLD = 5;
export function normalizeRules(input = {}) {
  const thief = (d) => clampInt(input.thief, 0, 4, d), swap = (d) => clampInt(input.swap, 0, 3, d);
  if (input.mode === 'klasik') {
    const d = ['1. Tombala', '2. Tombala', '3. Tombala'];
    const golden = clampInt(input.golden, 0, 15, 0);
    // Ödül havuzu: kart başı katkı x oyuncu sayısı. Uygulama parayı tutmaz, yalnızca payları hesaplar.
    const fee = input.pool ? clampInt(input.fee, 1, 1000000, 0) : 0;
    const pool = fee ? { fee, unit: cleanText(input.unit, 6) || 'TL' } : null;
    const labels = d.map((x, i) => (pool ? x : cleanText(input.labels?.[i], 28) || x));
    const W = POOL_W.reduce((a, b) => a + b, 0) + POOL_GOLD * golden, pct = (w) => Math.round(w * 1000 / W) / 10;
    return { mode: 'klasik', stages: [1, 3, 5], pick: false, gifts: 3 + golden, golden, thief: clampInt(input.thief, 0, 15, 0), swap: clampInt(input.swap, 0, 15, 0), labels,
      goldLabel: pool ? 'Altın top' : cleanText(input.goldLabel, 28) || 'Altın top ödülü', pool, shares: pool ? { rows: POOL_W.map(pct), golden: pct(POOL_GOLD) } : null };
  }
  const gifts = clampInt(input.gifts, 5, 16, 8);
  return { mode: 'parti', stages: [1, 2, 3, 4, 5], pick: true, gifts, golden: gifts - 5, thief: thief(2), swap: swap(1), labels: [] };
}
export function newRoom(code, hostToken, rulesInput, now) {
  const rules = normalizeRules(rulesInput);
  return {
    v: 1, code, hostToken, rules, phase: 'lobby', created: now, touched: now,
    players: [],
    prizes: Array.from({ length: rules.gifts }, (_, i) => (rules.pick ? { n: i + 1, label: '', owner: null }
      : { n: i + 1, label: i < 3 ? rules.labels[i] : rules.goldLabel + (rules.golden > 1 ? ' ' + (i - 2) : ''), kind: i < 3 ? 'row' : 'golden', owner: null })),
    rowPrizes: 0, lastPrizeDraw: -1,
    order: [], drawn: [], specials: {}, drawnSpecials: {}, specialsOn: false, thiefLeft: rules.thief, goldenLost: 0,
    revealAt: 0, pending: null, duel: null, duelResult: null, usedQ: [], check: null, checkSeq: 0, ev: null, evSeq: 0,
  };
}
const emit = (s, ev) => { s.ev = { ...ev, id: ++s.evSeq }; };
// Karne için oyuncu başına sayaçlar.
const ST = (s, pid) => { s.stats = s.stats || {}; return (s.stats[pid] = s.stats[pid] || { fc: 0, dw: 0, dp: 0, steals: 0, robbed: 0, gold: 0, rows: 0, near: 0, last: 0, lat: 0, latN: 0 }); };
const P = (s, pid) => s.players.find((p) => p.id === pid);
const drawnSet = (s) => new Set(s.drawn);
const prizeCount = (s, pid) => s.prizes.filter((g) => g.owner === pid).length;
const award = (s, g, pid) => { g.owner = pid; if (s.pool) { g.held = g.amt; s.money[pid] = (s.money[pid] || 0) + g.amt; } };
// Hırsızın alabileceği ödüller. Havuzlu oyunda yalnızca tombala ödüllerinin yarısı alınır.
// Hırsızın alacağı yarı da 5'e yuvarlanır; tam ortadaysa küçük taraf alınır (45 -> 20). 5'in katı olmayan tutarda düz yarı.
export const halfOf = (held) => { const r = Math.ceil(held / 10 - 0.5) * 5; return r > 0 ? r : held % 5 === 0 ? 0 : Math.floor(held / 2); };
const stealable = (s, pid) => s.prizes.filter((g) => g.owner && g.owner !== pid && (!s.pool || (g.kind === 'row' && halfOf(g.held) > 0)));
const holders = (s, n) => s.players.filter((p) => p.card && makeCard(p.card).nums.includes(n));
const heldNumbers = (s) => new Set(s.players.flatMap((p) => (p.card ? makeCard(p.card).nums : [])));
const undrawn = (s) => s.order.slice(s.drawn.length);
const cageEmpty = (s) => s.drawn.length >= 90;

// ---------- lobi ----------
export function join(s, name) {
  if (s.phase !== 'lobby') fail('Oyun başladı; odaya katılım kapalı.');
  if (s.players.length >= MAX_PLAYERS) fail(`Bu oda dolu. En fazla ${MAX_PLAYERS} kişi oynayabilir.`);
  name = cleanText(name, 14); if (!name) fail('Bir ad yaz.');
  if (s.players.some((p) => p.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) fail('Bu isim odada kullanılıyor. Başka bir isim dene.');
  const used = new Set(s.players.map((p) => p.color));
  const p = { id: newToken().slice(0, 10), token: newToken(), name, card: null, status: 'isim', stamp: { g: '●', c: '' }, stamps: [], color: PLAYER_COLORS.find((c) => !used.has(c)) || PLAYER_COLORS[s.players.length % PLAYER_COLORS.length] };
  s.players.push(p); emit(s, { type: 'join', pid: p.id });
  return p;
}
function cleanStamp(st) {
  const g = [...cleanText(st?.g, 8)].slice(0, 2).join('') || '●';
  const c = /^#[0-9a-fA-F]{6}$/.test(st?.c || '') ? st.c : '';
  return { g, c };
}
export function chooseCard(s, pid, card, stamp) {
  if (s.phase !== 'lobby') fail('Oyun başladı; kartlar kilitlendi.');
  const p = P(s, pid) || fail('Oyuncu bulunamadı.');
  if (p.status === 'hazır' || p.status === 'kurallar') fail('Kartın kilitlendi.');
  card = Math.floor(Number(card)); if (!(card >= 1 && card <= CARD_COUNT)) fail('Kart numarası geçersiz.');
  if (s.players.some((o) => o.id !== pid && o.card === card)) fail('Bu kart az önce alındı. Başka bir kart seç.');
  p.card = card; p.stamp = cleanStamp(stamp); p.status = 'kurallar'; p.stamps = [];
}
export function ready(s, pid) {
  if (s.phase !== 'lobby') fail('Oyun zaten başladı.');
  const p = P(s, pid) || fail('Oyuncu bulunamadı.');
  if (!p.card) fail('Önce bir kart seç.');
  p.status = 'hazır';
}
export function removePlayer(s, pid) {
  if (s.phase !== 'lobby') fail('Oyun başladıktan sonra oyuncu çıkarılamaz.');
  const i = s.players.findIndex((p) => p.id === pid); if (i < 0) fail('Oyuncu bulunamadı.');
  s.players.splice(i, 1);
}
export function setStamp(s, pid, n, on, now = 0) {
  const p = P(s, pid); if (!p || !p.card || s.phase === 'finished') return false;
  n = Math.floor(Number(n)); if (!makeCard(p.card).nums.includes(n)) return false;
  const has = p.stamps.includes(n);
  if (on && !has && now && s.phase === 'game' && n === s.drawn[s.drawn.length - 1]) { const x = ST(s, pid); x.lat += Math.min(30000, Math.max(0, now - s.revealAt)); x.latN++; }
  if (on && !has) p.stamps.push(n); else if (!on && has) p.stamps = p.stamps.filter((x) => x !== n); else return false;
  return true;
}
export function start(s) {
  if (s.phase !== 'lobby') fail('Oyun zaten başladı.');
  if (s.players.length < 2) fail('Başlamak için en az 2 oyuncu gerekli.');
  if (s.players.some((p) => p.status !== 'hazır')) fail('Herkes hazır olmadan oyun başlayamaz.');
  s.phase = 'game'; s.order = shuffled(Array.from({ length: 90 }, (_, i) => i + 1)); s.drawn = [];
  if (s.rules.pool) {     // havuz oyuncu sayısı belli olunca hesaplanır; küsurat 3. tombalaya eklenir
    const { fee, unit } = s.rules.pool, total = fee * s.players.length, w = s.prizes.map((g) => (g.kind === 'row' ? POOL_W[g.n - 1] : POOL_GOLD)), W = w.reduce((a, b) => a + b, 0);
    // Paylar en yakın 5'e yuvarlanır (41 -> 40, 43 -> 45); artan ya da eksilen 3. tombalaya yansır.
    const exact = w.map((x) => total * x / W), r5 = exact.map((v) => Math.round(v / 5) * 5);
    const rest = total - r5.reduce((a, v, i) => (i === 2 ? a : a + v), 0);
    const ok = rest >= r5[1] && rest > 0;      // küçük havuzda yuvarlama büyük ödülü eritirse yuvarlamadan böl
    s.prizes.forEach((g, i) => { g.amt = ok ? (i === 2 ? rest : r5[i]) : Math.floor(exact[i]); g.held = 0; });
    if (!ok) s.prizes[2].amt += total - s.prizes.reduce((a, g) => a + g.amt, 0);
    s.prizes.forEach((g) => { g.label = `${g.label} · ${g.amt} ${unit}`; });
    s.pool = { total, unit, fee, extra: 0, undistributed: 0 }; s.money = {}; s.players.forEach((p) => { s.money[p.id] = 0; });
  }
  emit(s, { type: 'start' });
}

// ---------- özel toplar ----------
const crowd = (s, n) => (holders(s, n).length <= 4 ? 0 : 1);
function activateSpecials(s) {
  if (s.specialsOn) return; s.specialsOn = true;
  const { golden, swap } = s.rules; if (!golden && !s.thiefLeft && !swap) return;
  const held = heldNumbers(s), rest = undrawn(s);
  // Kalabalık odada düello çok kişiye yayılmasın: önce en fazla 4 kartta bulunan sayılar seçilir.
  const heldRest = shuffled(rest.filter((n) => held.has(n))).sort((a, b) => crowd(s, a) - crowd(s, b));
  let lost = 0;
  for (let i = 0; i < golden; i++) { const n = heldRest.shift(); if (n === undefined) lost++; else s.specials[n] = 'golden'; }
  for (let i = 0; i < s.thiefLeft; i++) { const n = heldRest.shift(); if (n !== undefined) s.specials[n] = 'thief'; }
  const free = shuffled(rest.filter((n) => !s.specials[n]));
  for (let i = 0; i < swap; i++) { const n = free.shift(); if (n !== undefined) s.specials[n] = 'swap'; }
  s.goldenLost += lost;
  emit(s, { type: 'specials_in' });
}
// Sahibi çıkmayan top küreye döner: çekilmemiş ve bir kartta bulunan başka bir sayıya saklanır.
function rehide(s, type) {
  const held = heldNumbers(s);
  const c = shuffled(undrawn(s).filter((n) => held.has(n) && !s.specials[n])).sort((a, b) => crowd(s, a) - crowd(s, b));
  if (!c.length) return false;
  s.specials[c[0]] = type; return true;
}

// Paket seçimi olmayan modda altın top ödülü doğrudan verilir.
function giveGolden(s, pid) {
  const g = s.prizes.find((x) => x.kind === 'golden' && !x.owner); if (!g) return;
  award(s, g, pid); ST(s, pid).gold++; emit(s, { type: 'award', pid, n: g.n, source: 'golden' });
}

// ---------- düello ----------
function pickQuestion(s) {
  let free = QUESTIONS.map((_, i) => i).filter((i) => !s.usedQ.includes(i));
  if (!free.length) { s.usedQ = []; free = QUESTIONS.map((_, i) => i); }
  const qi = free[randInt(free.length)]; s.usedQ.push(qi); return qi;
}
function startDuel(s, type, pids, startsAt) {
  s.pending = null;
  s.duel = { type, players: [...pids], qi: pickQuestion(s), answers: {}, startsAt, endsAt: startsAt + T.duel, attempt: 1, blanks: 0, last: null };
  emit(s, { type: 'duel', duelType: type });
}
function duelRows(s) {
  const d = s.duel, ans = QUESTIONS[d.qi][1];
  return d.players.map((pid) => { const v = d.answers[pid]; const has = Number.isFinite(v); return { pid, name: P(s, pid)?.name || 'Oyuncu', answer: has ? v : null, diff: has ? Math.abs(v - ans) : null }; });
}
function resolveDuel(s, now) {
  const d = s.duel; if (!d) return;
  const rows = duelRows(s), q = QUESTIONS[d.qi];
  const answered = rows.filter((r) => r.diff !== null);
  const best = answered.length ? Math.min(...answered.map((r) => r.diff)) : null;
  const closest = answered.filter((r) => r.diff === best);
  const base = { type: d.type, q: q[0], unit: q[2], correct: q[1], rows };
  let winner = closest.length === 1 ? closest[0].pid : null, lottery = false;
  if (!winner) {
    d.blanks = answered.length ? 0 : d.blanks + 1;
    // İki tur kimse cevap vermezse ya da beş tur eşitlik bozulmazsa kura çekilir: oyun kilitlenmez.
    if (d.blanks >= 2 || d.attempt >= 5) { const pool = closest.length ? closest.map((r) => r.pid) : d.players; winner = pool[randInt(pool.length)]; lottery = true; }
  }
  if (!winner) {
    d.last = { ...base, tie: true }; d.answers = {}; d.attempt++; d.qi = pickQuestion(s);
    d.startsAt = now + T.duelGap; d.endsAt = d.startsAt + T.duel;
    emit(s, { type: 'duel_again' }); return;
  }
  s.duelResult = { ...base, tie: false, winner, lottery, until: now + T.duelResult };
  const kind = d.type === 'thief' ? 'steal' : 'gift';
  s.duel = null; s.duelCount = (s.duelCount || 0) + 1;
  d.players.forEach((pid) => { ST(s, pid).dp++; }); ST(s, winner).dw++;
  emit(s, { type: 'duel_done', winner });
  if (d.type === 'golden' && !s.rules.pick) giveGolden(s, winner);
  else s.pending = { pid: winner, kind, source: d.type, deadline: now + T.duelResult + T.pick };
}
export function answer(s, pid, value, now) {
  const d = s.duel; if (!d) fail('Aktif düello yok.');
  if (!d.players.includes(pid)) fail('Bu düelloda cevap veremezsin.');
  if (now < d.startsAt) fail('Soru henüz başlamadı.');
  if (now >= d.endsAt) fail('Süre doldu.');
  if (pid in d.answers) fail('Cevabın zaten alındı.');
  value = Number(String(value).replace(/[^\d-]/g, '')); if (!Number.isFinite(value)) fail('Bir sayı yaz.');
  d.answers[pid] = value;
  if (Object.keys(d.answers).length === d.players.length) resolveDuel(s, now);
}

// ---------- çekiliş ----------
export function draw(s, now) {
  if (s.phase !== 'game') fail('Oyun şu an aktif değil.');
  if (s.pending) fail('Önce kazanan paketini seçsin.');
  if (s.duel) fail('Düello bitmeden yeni top çekilemez.');
  if (now < s.revealAt) fail('Önceki top daha gelmedi.');
  if (cageEmpty(s)) fail('Kürede top kalmadı.');
  const n = s.order[s.drawn.length], special = s.specials[n] || null;
  delete s.specials[n];
  s.drawn.push(n); if (special) s.drawnSpecials[n] = special;
  s.check = null; s.duelResult = null;
  s.revealAt = now + (special ? T.revealSpecial : T.reveal);
  const ev = { type: 'draw', n, special };
  if (special === 'golden') {
    const hs = holders(s, n);
    if (hs.length === 1) { if (s.rules.pick) s.pending = { pid: hs[0].id, kind: 'gift', source: 'golden', deadline: s.revealAt + T.pick }; else giveGolden(s, hs[0].id); }
    else if (hs.length > 1) startDuel(s, 'golden', hs.map((p) => p.id), s.revealAt + T.duelLead);
    else { ev.lost = true; if (!rehide(s, 'golden')) s.goldenLost++; }
  } else if (special === 'thief') {
    const el = holders(s, n).filter((p) => stealable(s, p.id).length);
    if (el.length === 1) s.pending = { pid: el[0].id, kind: 'steal', source: 'thief', deadline: s.revealAt + T.pick };
    else if (el.length > 1) startDuel(s, 'thief', el.map((p) => p.id), s.revealAt + T.duelLead);
    else { ev.escaped = true; ev.hidden = rehide(s, 'thief'); }
  } else if (special === 'swap') {
    const cur = s.players.map((p) => ({ card: p.card, stamps: p.stamps }));
    let next = cur;
    for (let i = 0; i < 50; i++) { next = shuffled(cur); if (next.every((c, k) => c !== cur[k])) break; next = [...cur.slice(1), cur[0]]; }
    s.players.forEach((p, i) => { p.card = next[i].card; p.stamps = next[i].stamps; });
    ev.map = s.players.map((p) => ({ pid: p.id, card: p.card }));
  }
  s.lastDraw = { ...ev, seq: s.drawn.length };   // tabletin animasyonu ve bildirimler için
  emit(s, ev);
  settle(s, now);
  return { n, special };
}

// ---------- tombala kontrol ----------
const TEASE = [
  (k) => `Yalancı tombala! ${k} sayın eksik. Otur yerine.`, (k) => `Heyecan güzel ama ${k} sayı daha lazım.`,
  (k) => `Küre seni duydu, güldü geçti. Eksik: ${k}.`, (k) => `Hakem kararı: devam. ${k} sayı eksik.`, (k) => `Gözlük mü lazım? ${k} sayı daha çıkmadı.`,
];
export function check(s, pid, now) {
  if (s.phase !== 'game') fail('Oyun şu an aktif değil.');
  if (s.pending || s.duel) fail('Önce mevcut ödül işlemi tamamlansın.');
  if (now < s.revealAt) fail('Top gelmeden kontrol yapılamaz.');
  const stages = s.rules.stages;
  if (s.rowPrizes >= stages.length) fail('Sıra ödüllerinin hepsi verildi.');
  if (!s.drawn.length) fail('Önce bir top çek.');
  if (s.lastPrizeDraw === s.drawn.length && !cageEmpty(s)) fail('Önce bir top daha çek.');
  const p = P(s, pid); if (!p || !p.card) fail('Oyuncu kartı bulunamadı.');
  const need = stages[s.rowPrizes], dset = drawnSet(s), have = completeRows(p.card, dset);
  const base = { id: ++s.checkSeq, pid, name: p.name, card: p.card, need, have, stage: s.rowPrizes };
  if (have < need) {
    const missing = makeCard(p.card).rows.map((r) => r.filter((n) => n && !dset.has(n)).length).sort((a, b) => a - b).slice(0, need).reduce((a, b) => a + b, 0);
    ST(s, pid).fc++;
    s.check = { ...base, ok: false, missing, title: 'YALAN!', tease: TEASE[randInt(TEASE.length)](missing) };
    return s.check;
  }
  const idx = s.rowPrizes;
  s.check = { ...base, ok: true, missing: 0, title: `${idx + 1}. TOMBALA!` };
  { const x = ST(s, pid); x.rows++; if (idx === stages.length - 1) x.last = 1; }
  // Bu tombalayı tek sayıyla kaçıranlar
  s.players.forEach((o) => { if (o.id === pid || !o.card) return; const miss = makeCard(o.card).rows.map((r) => r.filter((n) => n && !dset.has(n)).length).sort((a, b) => a - b).slice(0, need).reduce((a, b) => a + b, 0); if (miss === 1) ST(s, o.id).near++; });
  s.rowPrizes++; s.lastPrizeDraw = s.drawn.length;
  if (s.rules.pick) s.pending = { pid, kind: 'gift', source: 'row', deadline: now + 6000 + T.pick };
  else { award(s, s.prizes[idx], pid); emit(s, { type: 'award', pid, n: s.prizes[idx].n, source: 'row' }); }
  if (idx === 0) activateSpecials(s);
  settle(s, now);
  return s.check;
}

// ---------- ödül seçimi ----------
export function eligiblePrizes(s) {
  const pd = s.pending; if (!pd) return [];
  return (pd.kind === 'steal' ? stealable(s, pd.pid) : s.prizes.filter((g) => !g.owner)).map((g) => g.n);
}
// actor: oyuncu kimliği ya da 'host'. Ev sahibi yalnızca süre dolunca seçebilir.
export function claim(s, actor, n, now) {
  if (s.phase !== 'game') fail('Oyun şu an aktif değil.');
  const pd = s.pending; if (!pd) fail('Seçilecek bir ödül yok.');
  if (actor === 'host') { if (now < pd.deadline) fail('Kazanan kendi telefonundan seçecek.'); }
  else if (actor !== pd.pid) fail('Bu seçim sana ait değil.');
  n = Math.floor(Number(n));
  if (!eligiblePrizes(s).includes(n)) fail(pd.kind === 'steal' ? 'Başkasına ait bir ödül seç.' : 'Bu paket alınmış.');
  const g = s.prizes.find((x) => x.n === n), from = g.owner;
  let cut = 0;
  if (s.pool && pd.kind === 'steal') { cut = halfOf(g.held); g.held -= cut; s.money[from] -= cut; s.money[pd.pid] = (s.money[pd.pid] || 0) + cut; g.cuts = [...(g.cuts || []), { pid: pd.pid, amt: cut }]; }
  else g.owner = pd.pid;
  s.pending = null; s.check = null;
  if (pd.source === 'thief') { s.thiefLeft = Math.max(0, s.thiefLeft - 1); ST(s, pd.pid).steals++; if (from) ST(s, from).robbed++; }
  if (pd.source === 'golden') ST(s, pd.pid).gold++;
  emit(s, { type: 'award', pid: pd.pid, n, from, source: pd.source, cut });
  settle(s, now);
}

// ---------- oyunun ilerlemesi ve bitişi ----------
// Küre boşalıp sıra ödülleri bittiyse açıkta kalan paketler en az paketi olanlara dağıtılır; hepsi dağılınca oyun biter.
export function settle(s, now) {
  if (s.phase !== 'game') return;
  if (s.prizes.every((g) => g.owner)) { finish(s, 'all'); return; }
  if (s.pending || s.duel) return;
  const rowsDone = s.rowPrizes >= s.rules.stages.length;
  // Paketsiz modda basamaklar bitince, kürede altın top da kalmadıysa oyun biter.
  if (!s.rules.pick) { if (rowsDone && (cageEmpty(s) || !Object.values(s.specials).includes('golden'))) finish(s, 'cage'); return; }
  if (!cageEmpty(s) || !rowsDone) return;
  const min = Math.min(...s.players.map((p) => prizeCount(s, p.id)));
  const c = s.players.filter((p) => prizeCount(s, p.id) === min);
  const at = Math.max(now, s.revealAt, s.duelResult?.until || 0) + 1500;
  if (c.length === 1) s.pending = { pid: c[0].id, kind: 'gift', source: 'kalan', deadline: at + T.pick };
  else startDuel(s, 'kalan', shuffled(c).slice(0, 4).map((p) => p.id), at + T.duelLead);   // kalabalık odada en fazla 4 kişi, kurayla
}
function finish(s, why) {
  if (s.pool && s.phase === 'game') {   // sahibi çıkmayan paylar 3. tombalayı yapana eklenir; o da yoksa dağıtılmadı diye gösterilir
    const rest = s.prizes.filter((g) => !g.owner).reduce((a, g) => a + g.amt, 0), big = s.prizes[2];
    if (rest && big.owner) { s.money[big.owner] += rest; s.pool.extra = rest; } else s.pool.undistributed = rest;
  }
  s.phase = 'finished'; s.pending = null; s.duel = null; s.karne = makeKarne(s); emit(s, { type: 'finish', why }); }

// ---------- oyun karnesi ----------
// Her unvan gerçek sayaçlardan çıkar; metindeki rakamlar oyunda olanlardır.
const KARNE = [
  ['sampiyon', 'Yılbaşı Şampiyonu', (x) => x.prizes, (x) => x.prizes >= 1, (x) => `Geceyi ${x.prizes} ödülle kapattı. Masanın geri kalanı alkışlamakla yetindi.`],
  ['duello', 'Düello Fatihi', (x) => x.dw * 10 - x.dp, (x) => x.dw >= 1, (x) => `Girdiği ${x.dp} düellonun ${x.dw} tanesini kazandı. Karşısına çıkana acımadı.`],
  ['gozu', 'Gözü Pakette', (x) => x.steals, (x) => x.steals >= 1, (x) => (x.pool ? `${x.steals} tombala ödülünün yarısını kaptı. Kimse ona bir şey emanet etmesin.` : `${x.steals} ödülü sahibinin elinden aldı. Kimse ona bir şey emanet etmesin.`)],
  ['yalanci', 'Yalancı Alarm', (x) => x.fc, (x) => x.fc >= 1, (x) => `${x.fc} kez boşuna "Tombala!" diye bağırdı. Küre hâlâ gülüyor.`],
  ['sontas', 'Son Taş Bükücü', (x) => x.last, (x) => x.last === 1, () => 'Son tombalayı o yaptı ve salonu ayağa kaldırdı.'],
  ['avci', 'Hediye Avcısı', (x) => x.gold, (x) => x.gold >= 1, (x) => `Altın top ${x.gold} kez onun kartına düştü.`],
  ['kilpayi', 'Kıl Payı Kaçıran', (x) => x.near, (x) => x.near >= 1, (x) => `${x.near} kez tek sayıyla kaldı, tombalayı başkası yaptı.`],
  ['bahtsiz', 'Gecenin Bahtsızı', (x) => x.robbed * 100 + (x.prizes === 0 ? 30 - x.hits : 0), (x) => x.robbed >= 1 || x.prizes === 0, (x) => (x.robbed ? (x.pool ? `Ödülünün yarısı ${x.robbed} kez elinden alındı. Şansını seneye sakladı.` : `${x.robbed} ödülü elinden alındı. Şansını seneye sakladı.`) : `${x.drawn} top çıktı, ödül ona uğramadı. Bütün şansını seneye sakladı.`)],
  ['parmak', 'Işık Hızında Parmak', (x) => (x.latN >= 5 ? -x.lat / x.latN : -1e9), (x) => x.latN >= 5, (x) => `Çıkan sayıyı ortalama ${(x.lat / x.latN / 1000).toFixed(1).replace('.', ',')} saniyede damgaladı.`],
  ['kor', 'Kör Nişancı', (x) => x.dp - x.dw, (x) => x.dp - x.dw >= 1, (x) => `${x.dp - x.dw} düelloda tahmini tutmadı. Soru gelince gözlerini kapatıyor olabilir.`],
  ['sessiz', 'Sessiz Fırtına', (x) => x.prizes, (x) => x.prizes >= 1 && x.fc === 0, (x) => `Hiç boşa bağırmadı, ${x.prizes} ödülü sessizce topladı.`],
  ['hakem', 'Koltuk Hakemi', (x) => x.duels, (x) => x.duels >= 1 && x.dp === 0, (x) => `${x.duels} düellonun hiçbirine girmedi, hepsini koltuğundan izledi.`],
  ['paratoner', 'Taş Paratoneri', (x) => x.hits, () => true, (x) => `Kartındaki 25 sayının ${x.hits} tanesi çıktı. Toplar onu buldu.`],
];
export function makeKarne(s) {
  const dset = drawnSet(s);
  const xs = s.players.filter((p) => p.card).map((p) => ({ ...ST(s, p.id), pid: p.id, prizes: prizeCount(s, p.id), hits: makeCard(p.card).nums.filter((n) => dset.has(n)).length, drawn: s.drawn.length, duels: s.duelCount || 0, pool: !!s.pool }));
  const out = {}, left = new Set(xs.map((x) => x.pid));
  const give = (x, k) => { out[x.pid] = { key: k[0], title: k[1], line: k[4](x), stats: [[String(x.prizes), 'ödül'], [String(x.rows), 'tombala'], [`${x.dw}/${x.dp}`, 'düello']] }; left.delete(x.pid); };
  // 1. tur: her unvan, onu en çok hak eden ve henüz unvanı olmayan oyuncuya
  for (const k of KARNE) { const c = shuffled(xs.filter((x) => left.has(x.pid) && k[3](x))).sort((a, b) => k[2](b) - k[2](a)); if (c.length) give(c[0], k); }
  // 2. tur: kalanlar kendilerine en çok uyan unvanı alır
  const fb = ['kilpayi', 'yalanci', 'kor', 'sessiz', 'bahtsiz', 'hakem', 'paratoner'].map((key) => KARNE.find((k) => k[0] === key));
  xs.filter((x) => left.has(x.pid)).forEach((x) => give(x, fb.find((k) => k[3](x))));
  return out;
}
export function end(s) { if (s.phase === 'finished') fail('Oyun zaten bitti.'); finish(s, 'host'); }

// Zamana bağlı işler: süresi dolan düelloyu sonuçlandır. Bir sonraki uyanma zamanını döndürür (yoksa 0).
export function tick(s, now) {
  let changed = false;
  if (s.duel && now >= s.duel.endsAt) { resolveDuel(s, now); settle(s, now); changed = true; }
  return { changed, next: s.duel ? s.duel.endsAt : 0 };
}

// ---------- her alıcıya gösterilecek görünüm (gizli bilgiler çıkarılır) ----------
export function view(s, who) {
  const d = s.duel, q = d && QUESTIONS[d.qi];
  const inCage = { golden: 0, thief: 0, swap: 0 }; Object.values(s.specials).forEach((t) => { inCage[t]++; });
  const me = who.role === 'player' ? P(s, who.pid) : null;
  return {
    code: s.code, phase: s.phase, rules: s.rules, host: who.role === 'host', you: me?.id || null,
    players: s.players.map((p) => ({ id: p.id, name: p.name, card: p.card, status: p.status, stamp: p.stamp, color: p.color })),
    prizes: s.prizes, taken: s.players.map((p) => p.card).filter(Boolean),
    stage: s.rowPrizes, need: s.rules.stages[s.rowPrizes] || 0,
    drawn: s.drawn, drawnSpecials: s.drawnSpecials, specialsOn: s.specialsOn, inCage, revealAt: s.revealAt,
    canCheck: s.phase === 'game' && !s.pending && !s.duel && s.rowPrizes < s.rules.stages.length && s.drawn.length > 0 && (s.lastPrizeDraw !== s.drawn.length || cageEmpty(s)),
    pending: s.pending && { ...s.pending, eligible: eligiblePrizes(s) },
    duel: d && { type: d.type, players: d.players, q: q[0], unit: q[2], startsAt: d.startsAt, endsAt: d.endsAt, attempt: d.attempt, answered: Object.keys(d.answers), last: d.last },
    duelResult: s.duelResult, check: s.check, ev: s.ev, lastDraw: s.lastDraw || null, karne: s.karne || null, pool: s.pool || null, money: s.money || null,
    stamps: me ? me.stamps : undefined,
  };
}
