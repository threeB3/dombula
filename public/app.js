// Tombala: tarayıcı tarafı. Sunucu her şeyin sahibidir; bu dosya yalnızca gösterir ve istek yollar.
import { makeCard, CARD_COUNT } from '/cards.js';
import { createCage } from '/cage.js';
import { initI18n, showLang, tr, LANG } from '/i18n.js';

/* ---------- yardımcılar ---------- */
const app = document.getElementById('app');
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const pad3 = (n) => String(n).padStart(3, '0');
const fmt = (n) => Number(n).toLocaleString('tr-TR');
const fmtAns = (n) => (Math.abs(n) < 10000 ? String(n).replace('.', ',') : fmt(n));   // yıllar 2.007 diye yazılmasın
const halfOf = (held) => { const r = Math.ceil(held / 10 - 0.5) * 5; return r > 0 ? r : held % 5 === 0 ? 0 : Math.floor(held / 2); };   // sunucudaki kuralla aynı
const PCOL_FALLBACK = '#1B2350';
function btn(label, cls, fn) { const b = el('button', 'btn ' + (cls || '')); b.textContent = label; if (fn) b.onclick = fn; return b; }
// İki dokunuşla onay: ilk dokunuş soruyu gösterir, ikincisi işlemi yapar.
function arm(b, question, fn) { const base = b.textContent; let armed = false, t; b.addEventListener('click', () => { if (!armed) { armed = true; b.textContent = question; b.classList.add('armed'); t = setTimeout(() => { armed = false; b.textContent = base; b.classList.remove('armed'); }, 3500); } else { clearTimeout(t); armed = false; b.textContent = base; b.classList.remove('armed'); fn(); } }); return b; }
let toastT; function toast(msg) { let t = $('toast'); if (!t) { t = el('div', 'toast'); t.id = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); }

/* ---------- ses: yalnızca efekt, sayı okuyan ses yok ---------- */
const Snd = {
  on: store.get('tg.snd') !== '0', ctx: null,
  ensure() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); },
  tone(f, d, type = 'sine', vol = 0.15, when = 0, f2) { if (!this.on || !this.ctx) return; try { const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) {} },
  // Tahta/plastik pulların torbada çarpışması: kısa, süzülmüş gürültü tıkırtıları
  noise() { if (!this.nb) { const n = this.ctx.sampleRate * 0.25, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.nb = b; } return this.nb; },
  clack(when = 0, vol = 0.2, f = 2600, d = 0.03) { if (!this.on || !this.ctx) return; try { const t = this.ctx.currentTime + when, src = this.ctx.createBufferSource(), bp = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); src.buffer = this.noise(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 3 + Math.random() * 5; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); src.connect(bp).connect(g).connect(this.ctx.destination); src.start(t, Math.random() * 0.2, d + 0.02); } catch (e) {} },
  rattle(dur) { for (let t = 0; t < dur; t += 0.012 + Math.random() * 0.05) { const k = Math.sin(Math.PI * Math.min(1, t / dur)) * 0.75 + 0.25, low = Math.random() < 0.22; this.clack(t, (low ? 0.2 : 0.11) * k * (0.5 + Math.random() * 0.5), low ? 700 + Math.random() * 600 : 1800 + Math.random() * 3600, low ? 0.05 : 0.018 + Math.random() * 0.02); } },
  drop() { this.clack(0, 0.3, 900, 0.07); this.clack(0.09, 0.18, 1300, 0.05); this.clack(0.15, 0.1, 1700, 0.04); },
  ding() { this.tone(880, 0.5, 'sine', 0.2); this.tone(1320, 0.6, 'sine', 0.12, 0.08); },
  thud() { this.tone(140, 0.09, 'square', 0.12, 0, 60); },
  tick() { this.tone(700, 0.05, 'square', 0.06); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.18, i * 0.11)); },
  sad() { [392, 370, 349, 330].forEach((f, i) => this.tone(f, i === 3 ? 0.8 : 0.3, 'sawtooth', 0.09, i * 0.3, i === 3 ? 240 : f)); },
  special() { [392, 523, 392, 523, 784].forEach((f, i) => this.tone(f, 0.16, 'square', 0.08, i * 0.1)); },
  whoosh() { this.tone(900, 0.5, 'sawtooth', 0.07, 0, 120); },
  buzz() { this.tone(180, 0.4, 'square', 0.1); },
};
document.addEventListener('pointerdown', () => Snd.ensure(), { passive: true });
function confetti(n = 140) {
  let c = $('confetti'); if (!c) { c = el('canvas'); c.id = 'confetti'; document.body.appendChild(c); }
  const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#FF6F52', '#FFD766', '#43C98B', '#8EC5F5', '#FF9CC2', '#B9A5F2'];
  const ps = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.4, vx: (Math.random() - 0.5) * 5, vy: 2 + Math.random() * 5, s: 6 + Math.random() * 9, r: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  (function f(t) { x.clearRect(0, 0, c.width, c.height); if (t - t0 > 3200) return; ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.r += 0.15; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); x.restore(); }); requestAnimationFrame(f); })(t0);
}

/* ---------- oyun karnesi: 1080x1920 hikâye görseli ---------- */
const KARNE_MAS = { sampiyon: 'm-sari-silindir', duello: 'm-mavi-silindir', gozu: 'm-teal-parti', yalanci: 'm-sari-parti', sontas: 'm-yesil-silindir', avci: 'm-sari-bilet', kilpayi: 'm-mavi-parti', bahtsiz: 'maskot', parmak: 'm-yesil-parti', kor: 'm-teal-parti', sessiz: 'm-mavi-silindir', hakem: 'm-yesil-silindir', paratoner: 'm-sari-parti' };
const karneMas = (k) => `/img/${KARNE_MAS[k.key] || 'maskot'}.png`;
const KARNE_BG = { sampiyon: '#FFD766', duello: '#FF9CC2', gozu: '#B9A5F2', yalanci: '#FF9CC2', sontas: '#8EC5F5', avci: '#FFD766', kilpayi: '#8EC5F5', bahtsiz: '#B9A5F2', parmak: '#43C98B', kor: '#FFD766', sessiz: '#43C98B', hakem: '#8EC5F5', paratoner: '#43C98B' };
async function karneBlob(name, k) {
  k = { ...k, title: tr(k.title), line: tr(k.line), stats: k.stats.map(([v, l]) => [v, tr(l)]) };
  const W = 1080, H = 1920, INK = '#1B2350', c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  try { await Promise.all([document.fonts.load('400 100px "Lilita One"'), document.fonts.load('400 100px "Dombula Display"', 'ĞŞİ'), document.fonts.load('700 40px "DM Sans"'), document.fonts.load('400 40px "DM Sans"')]); } catch (e) {}
  const img = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = karneMas(k); });
  const D = '"Dombula Display", "Arial Black", sans-serif', L = '"Lilita One", "Arial Black", sans-serif', B = '"DM Sans", system-ui, sans-serif';
  const rr = (px, py, w, h, r) => { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
  const wrap = (text, maxW) => { const out = []; let line = ''; for (const w of String(text).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };
  const ball = (cx, cy, r, fill) => { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = fill; x.fill(); x.lineWidth = 10; x.strokeStyle = INK; x.stroke(); };
  x.fillStyle = KARNE_BG[k.key] || '#FFD766'; x.fillRect(0, 0, W, H);
  ball(W - 20, 330, 150, '#FF9CC2'); ball(10, 1540, 130, '#8EC5F5'); ball(W - 90, 1760, 90, '#FF6F52');
  x.fillStyle = INK; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = `400 84px ${L}`; x.fillText('DOMBULA', 80, 190);
  x.textAlign = 'right'; x.font = `700 34px ${B}`; x.fillText(tr('OYUN KARNESİ'), W - 80, 184);
  // kart
  const cx0 = 70, cy0 = 270, cw = W - 140, ch = 1330;
  rr(cx0, cy0 + 24, cw, ch, 64); x.fillStyle = INK; x.fill();
  rr(cx0, cy0, cw, ch, 64); x.fillStyle = '#FFFFFF'; x.fill(); x.lineWidth = 10; x.strokeStyle = INK; x.stroke();
  let y = cy0 + 50;
  if (img) { const mw = 360, mh = mw * img.height / img.width; x.imageSmoothingQuality = 'high'; x.drawImage(img, W / 2 - mw / 2, y, mw, mh); y += mh + 78; } else y += 120;
  x.textAlign = 'center'; x.fillStyle = INK; x.font = `400 80px ${D}`; x.fillText(String(name).toLocaleUpperCase(LANG), W / 2, y); y += 66;
  x.font = `700 36px ${B}`; x.fillText(tr('Bu gecenin unvanı'), W / 2, y); y += 130;
  let fs = 128; x.font = `400 ${fs}px ${D}`; let tl = wrap(k.title.toLocaleUpperCase(LANG), cw - 110);
  while ((tl.length > 2 || tl.some((t) => x.measureText(t).width > cw - 110)) && fs > 70) { fs -= 8; x.font = `400 ${fs}px ${D}`; tl = wrap(k.title.toLocaleUpperCase(LANG), cw - 110); }
  // unvan ve cümle, alttaki sayı kutularına taşmasın
  const byTop = cy0 + ch - 190 - 60, lineH = () => { x.font = `400 44px ${B}`; const n = wrap(k.line, cw - 150).length; x.font = `400 ${fs}px ${D}`; return n * 62; };
  while (y + tl.length * fs * 1.04 + 6 + lineH() - 62 + 16 > byTop - 24 && fs > 70) { fs -= 8; x.font = `400 ${fs}px ${D}`; tl = wrap(k.title.toLocaleUpperCase(LANG), cw - 110); }
  x.lineJoin = 'round';
  for (const t of tl) { x.fillStyle = INK; x.fillText(t, W / 2 + 7, y + 9); x.lineWidth = 16; x.strokeStyle = INK; x.strokeText(t, W / 2, y); x.fillStyle = '#FF6F52'; x.fillText(t, W / 2, y); y += fs * 1.04; }
  y += 6; x.fillStyle = INK; x.font = `400 44px ${B}`;
  for (const t of wrap(k.line, cw - 150)) { x.fillText(t, W / 2, y); y += 62; }
  // sayılar
  const bw = 270, bh = 190, gap = 30, bx = (W - (bw * 3 + gap * 2)) / 2, by = cy0 + ch - bh - 60;
  k.stats.forEach(([v, l], i) => { const px = bx + i * (bw + gap); rr(px, by, bw, bh, 34); x.fillStyle = '#F1F0EA'; x.fill(); x.lineWidth = 8; x.strokeStyle = INK; x.stroke(); x.fillStyle = INK; x.font = `400 86px ${D}`; x.fillText(v, px + bw / 2, by + 104); x.font = `700 34px ${B}`; x.fillText(l, px + bw / 2, by + 156); });
  // alt
  x.textAlign = 'left'; x.fillStyle = INK; x.font = `700 44px ${B}`; x.fillText(tr("Sen de odanı kur, QR'ı okut."), 80, 1760);
  x.font = `700 40px ${B}`; const host = location.host, hw = x.measureText(host).width + 70; rr(80, 1790, hw, 80, 40); x.fillStyle = INK; x.fill(); x.fillStyle = '#FFFFFF'; x.fillText(host, 115, 1844);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

/* ---------- kart ---------- */
function cardEl(id, opts = {}) {
  const card = makeCard(id), root = el('div', 'tcard c' + (id % 6));
  root.appendChild(el('div', 'tcard-head', `<span class="tcard-no">#${pad3(id)}</span><span class="tcard-brand">${esc(opts.label || 'DOMBULA')}</span>`));
  const grid = el('div', 'tgrid');
  card.rows.forEach((row, r) => row.forEach((n) => {
    const cell = el(n && opts.tap ? 'button' : 'div', 'tcell' + (n ? ' num' : '')); cell.dataset.r = r;
    if (n) { cell.dataset.n = n; cell.innerHTML = `<span>${n}</span><i class="stamp" style="--r:${(n * 37) % 50 - 25}deg"></i>`; if (opts.marks && opts.marks.has(n)) cell.classList.add('on'); }
    grid.appendChild(cell);
  }));
  root.appendChild(grid);
  if (opts.stamp) applyStamp(root, opts.stamp);
  return root;
}
function applyStamp(root, st) {
  const g = (st && st.g) || '●'; root.classList.toggle('glyph', g !== '●');
  root.style.setProperty('--glyph', '"' + g.replace(/["\\]/g, '') + '"');
  if (st && st.c) root.style.setProperty('--stamp', st.c); else root.style.removeProperty('--stamp');
}

/* ---------- ağ: odaya canlı bağlantı, kopunca yeniden bağlanır ---------- */
function connect(code, token, on) {
  let ws, closed = false, tries = 0, offset = 0, pingT, queue = [];
  let got = false, waitEl = null;
  const waitT = setTimeout(() => { if (got || closed) return; waitEl = document.createElement('div'); waitEl.className = 'center'; waitEl.style.cssText = 'position:fixed;inset:0;background:var(--paper);z-index:50'; waitEl.innerHTML = '<img class="mas" src="/img/m-sari-bilet.png" alt=""><div class="logo">DOMBULA</div><h2>Bağlanıyor…</h2><p>Oda ile canlı bağlantı kuruluyor. Uzun sürerse sayfayı yenile ya da başka bir internet bağlantısı dene.</p>'; document.body.appendChild(waitEl); }, 2500);
  const arrived = () => { got = true; clearTimeout(waitT); if (waitEl) { waitEl.remove(); waitEl = null; } };
  const open = () => {
    if (closed) return;
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/rooms/${code}/ws?t=${encodeURIComponent(token || '')}`);
    ws.onopen = () => { tries = 0; on.status && on.status(true); queue.splice(0).forEach((m) => ws.send(m)); };
    ws.onmessage = (e) => { if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.now) offset = m.now - Date.now(); if (m.t === 'state') { arrived(); on.state(m.s); } else if (m.t === 'joined') { token = m.token; on.joined && on.joined(m); } else if (m.t === 'err') on.error && on.error(m); };
    ws.onclose = () => { on.status && on.status(false); if (!closed) setTimeout(open, Math.min(4000, 300 * 2 ** tries++)); };
    ws.onerror = () => { try { ws.close(); } catch (e) {} };
  };
  open();
  pingT = setInterval(() => { if (ws && ws.readyState === 1) ws.send('ping'); }, 25000);
  const vis = () => { if (!document.hidden && ws && ws.readyState > 1) { tries = 0; open(); } };
  document.addEventListener('visibilitychange', vis);
  return {
    send(o) { const m = JSON.stringify(o); if (ws && ws.readyState === 1) ws.send(m); else if (queue.length < 20) queue.push(m); },
    now: () => Date.now() + offset,
    close() { closed = true; clearInterval(pingT); clearTimeout(waitT); if (waitEl) waitEl.remove(); document.removeEventListener('visibilitychange', vis); try { ws.close(); } catch (e) {} },
  };
}

/* ---------- yönlendirme ---------- */
let cleanup = null;
function nav(path) { history.pushState(null, '', path); route(); }
window.addEventListener('popstate', route);
function route() {
  if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
  app.innerHTML = ''; window.scrollTo(0, 0);
  const p = location.pathname.replace(/\/+$/, '') || '/'; let m;
  showLang(!/^\/kure\//.test(p));
  if (p === '/') return Landing();
  if (p === '/kur') return Setup();
  if (p === '/katil') return JoinCode();
  if ((m = /^\/kure\/([A-Za-z0-9]{5})$/.exec(p))) return Host(m[1].toUpperCase());
  if ((m = /^\/oda\/([A-Za-z0-9]{5})$/.exec(p))) return Player(m[1].toUpperCase());
  return Landing();
}
function message(title, text, back = true) {
  app.innerHTML = ''; const c = el('div', 'center');
  c.append(el('div', 'logo', 'DOMBULA'), el('h2', '', esc(title)), el('p', '', esc(text)));
  if (back) c.appendChild(btn('Ana sayfa', 'butter', () => nav('/')));
  app.appendChild(c);
}

/* =====================================================================
   AÇILIŞ ve ODA KURMA
   ===================================================================== */
function Landing() {
  const w = el('div', 'land');
  w.innerHTML = `<img class="hero-mas" src="/img/maskot.png" alt="" width="218" height="219"><div class="logo plain">DOMBULA</div>
  <p class="lead">Kart yok, fiş yok. Bir ekranda küre döner, herkesin telefonu kartı olur.</p>
  <div class="cta"><button class="btn primary big" id="goSetup">Oda kur</button></div>
  <form class="joinrow" id="joinForm"><input class="field" id="joinCode" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="ODA KODU" aria-label="Oda kodu"><button class="btn sky">Odaya katıl</button></form>
  <div id="resume"></div>
  <div class="steps" id="nasil">
    <div class="step-card" style="background:var(--sky)"><b>1. Odayı kur</b>Tablette ya da televizyonda oyunu seç, kuralları belirle. Ekranda bir QR çıkar.</div>
    <div class="step-card" style="background:var(--butter)"><b>2. Herkes kartını seçer</b>QR'ı okutan adını yazar, 100 karttan birini ve damgasını seçer. Uygulama indirmek yok.</div>
    <div class="step-card" style="background:var(--pink)"><b>3. Çek, damgala, bağır</b>Toplar düşer, herkes kendi telefonunda damgalar. Tombalayı küre kontrol eder.</div>
  </div>`;
  app.appendChild(w);
  const more = el('div', 'lmore');
  const faq = [
    ['Dombula ücretli mi? Uygulama para topluyor mu?', 'Hayır. Dombula ücretsiz bir parti oyunudur. Uygulamada para yatırma, para toplama ya da bakiye yoktur. Masa kendi arasında bir ödül belirlediyse Dombula yalnızca kimin ne kadar kazandığını hesaplar; ödeme uygulamadan geçmez.'],
    ['Telefonuma bir şey indirmem ya da hesap açmam gerekiyor mu?', 'Hayır. QR kodu okutursun, adını yazarsın, kartını seçersin. Her şey tarayıcıda çalışır; üyelik ve indirme yok.'],
    ['Bir oyunda aynı anda kaç kişi oynayabilir?', '2 ile 25 kişi arasında. Bir ekran küre olur (tablet, bilgisayar ya da televizyon), herkes kendi telefonunu kart olarak kullanır.'],
    ['Çekilişin hilesiz olduğunu nereden bileceğiz?', 'Topların sırası oyun başlarken sunucuda, kriptografik rastgele sayı üreticisiyle bir kez belirlenir ve hiçbir cihaza gönderilmez. Ev sahibi dahil kimse sıradaki topu göremez. 100 kartın hepsinde 25 sayı vardır; hangi kartı seçtiğin şansını değiştirmez.'],
    ['Oyunda bağlantım koparsa veya sayfa yenilenirse biletim yanar mı?', 'Yanmaz. Kartın ve damgaların sunucuda durur. Aynı telefonda aynı tarayıcıyla sayfayı yeniden açınca kaldığın yerden devam edersin.'],
    ['Tombala nasıl ilan edilir?', 'Sırası dolan bağırır. Ev sahibi küre ekranında "Tombala kontrol"e basıp oyuncuyu seçer; küre kartı tarar ve ya "TOMBALA!" ya da "YALAN!" der. Oyun bitince herkesin telefonunda karnesi açılır.'],
  ];
  more.innerHTML = `<section class="lsec" id="sss"><h2>Sıkça Sorulan Sorular</h2><div class="faq">${faq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`;
  app.appendChild(more);
  $('goSetup').onclick = () => nav('/kur');
  $('joinForm').onsubmit = (e) => { e.preventDefault(); const c = $('joinCode').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length === 5) nav('/oda/' + c); else toast('Oda kodu 5 karakter.'); };
  const last = store.get('tg.lasthost');
  if (last && store.get('tg.host.' + last)) fetch(`/api/rooms/${last}/info`).then((r) => (r.ok ? r.json() : null)).then((i) => { if (i && i.phase !== 'finished' && $('resume')) $('resume').appendChild(btn(`Açık odana dön: ${last}`, 'mint', () => nav('/kure/' + last))); }).catch(() => {});
}
function JoinCode() {
  const c = el('div', 'center');
  c.innerHTML = `<div class="logo">DOMBULA</div><h2>Odaya katıl</h2><p>Küre ekranındaki 5 karakterli oda kodunu yaz.</p><form id="jf" style="display:contents"><input class="field" id="jc" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="ODA KODU" aria-label="Oda kodu"><button class="btn primary">Katıl</button></form>`;
  app.appendChild(c);
  $('jf').onsubmit = (e) => { e.preventDefault(); const v = $('jc').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.length === 5) nav('/oda/' + v); else toast('Oda kodu 5 karakter.'); };
}
function Setup() {
  const R = { mode: 'parti', gifts: 8, thief: 2, swap: 1, labels: ['', '', ''], goldLabel: '', k: { golden: 0, thief: 0, swap: 0, pool: false, fee: 50, unit: 'TL' } };
  const w = el('div', 'setup'); app.appendChild(w);
  const draw = () => {
    w.innerHTML = '';
    const head = el('div', ''); head.append(el('div', 'logo', 'DOMBULA')); w.appendChild(head);
    const p = el('div', 'panel'); w.appendChild(p);
    p.appendChild(el('h2', '', 'Hangi oyun?'));
    const modes = el('div', 'modes');
    [['parti', 'Hediyeli parti', 'Numaralı paketler, altın top, hırsız top, takas ve düello. 1, 2, 3, 4 ve 5 sırayı ilk dolduran birer paket seçer.'], ['klasik', 'Klasik tombala', '1., 2. ve 3. tombala. Ödülleri sen yazarsın; özel topları istersen açarsın.']].forEach(([k, t, d]) => { const b = el('button', 'mode' + (R.mode === k ? ' sel' : ''), `<b>${t}</b><span>${d}</span>`); b.onclick = () => { R.mode = k; draw(); }; modes.appendChild(b); });
    p.appendChild(modes);
    const stepper = (title, desc, min, max, key) => { const row = el('div', 'opt', `<div><b>${title}</b><span>${desc}</span></div>`), st = el('div', 'step'), out = el('output'); out.textContent = R[key]; const mk = (t, d) => { const b = el('button'); b.textContent = t; b.setAttribute('aria-label', title + (d > 0 ? ' artır' : ' azalt')); b.onclick = () => { R[key] = Math.max(min, Math.min(max, R[key] + d)); draw(); }; return b; }; st.append(mk('−', -1), out, mk('+', 1)); row.appendChild(st); p.appendChild(row); };
    // Özel top: açık/kapalı düğmesi, açıksa adet.
    const special = (title, desc, max, key, obj, dflt) => {
      const on = obj[key] > 0, row = el('div', 'opt', `<div><b>${title}</b><span>${desc}</span></div>`), box = el('div', 'step');
      const sw = el('button', 'sw' + (on ? ' on' : '')); sw.textContent = on ? 'Açık' : 'Kapalı'; sw.setAttribute('aria-pressed', on ? 'true' : 'false'); sw.setAttribute('aria-label', title);
      sw.onclick = () => { obj[key] = on ? 0 : dflt; draw(); }; box.appendChild(sw);
      if (on) { const out = el('output'); out.textContent = obj[key]; const mk = (t, d) => { const b = el('button'); b.textContent = t; b.setAttribute('aria-label', title + (d > 0 ? ' artır' : ' azalt')); b.onclick = () => { obj[key] = Math.max(1, Math.min(max, obj[key] + d)); draw(); }; return b; }; box.append(mk('−', -1), out, mk('+', 1)); }
      row.appendChild(box); p.appendChild(row);
    };
    if (R.mode === 'parti') {
      stepper('Paket sayısı', "Paketlerin üstüne 1'den başlayarak numara yaz.", 5, 16, 'gifts');
      p.appendChild(el('div', 'opt', `<div><b>Altın top</b><span>${R.gifts > 5 ? 'Paket sayısından 5 tombala ödülü çıkınca kalan. Sayı kimin kartındaysa paket kazanır.' : 'Kapalı. Açmak için paket sayısını 5\'in üstüne çıkar.'}</span></div><div class="step"><output>${R.gifts - 5}</output></div>`));
      special('Hırsız top', 'Sayı kimdeyse başkasının paketini çalar. Adet, toplam çalma sayısıdır.', 4, 'thief', R, 2);
      special('Takas topu', 'Kartlar oyuncular arasında damgalarıyla karışır.', 3, 'swap', R, 1);
    } else {
      // Ödül sorusu: havuz kurulacaksa kart başı ücret yazılır, paylar kendiliğinden hesaplanır.
      const q = el('div', 'opt', '<div><b>Herhangi bir para ödülü olacak mı?</b><span>Para ödülü koyup tombala kartları için aranızda ücret toplayacak mısınız?</span></div>'), yn = el('div', 'step');
      [['Evet', true], ['Hayır', false]].forEach(([t, v]) => { const b = el('button', 'sw' + (R.k.pool === v ? ' on' : '')); b.textContent = t; b.setAttribute('aria-pressed', R.k.pool === v ? 'true' : 'false'); b.onclick = () => { R.k.pool = v; draw(); }; yn.appendChild(b); });
      q.appendChild(yn); p.appendChild(q);
      if (R.k.pool) {
        const row = el('div', 'opt', '<div><b>Kart başı ücret</b><span>Herkes bir kartla oynar. Havuz, ücret ile oyuncu sayısının çarpımıdır.</span></div>'), box = el('div', 'step');
        const fee = el('input', 'txt num'); fee.type = 'number'; fee.inputMode = 'numeric'; fee.min = 1; fee.max = 1000000; fee.value = R.k.fee; fee.setAttribute('aria-label', 'Kart başı ücret');
        const unit = el('input', 'txt unit'); unit.maxLength = 6; unit.value = R.k.unit; unit.setAttribute('aria-label', 'Para birimi');
        box.append(fee, unit); row.appendChild(box); p.appendChild(row);
        const W = 100 + 5 * R.k.golden, pc = (w) => String(Math.round(w * 1000 / W) / 10).replace('.', ','), info = el('div', 'poolinfo');
        const paint = () => { const f = Math.max(1, Math.floor(+fee.value || 0)), u = esc(unit.value.trim() || 'TL'); info.innerHTML = `<b>Paylar</b> 1. Tombala %${pc(20)} · 2. Tombala %${pc(30)} · 3. Tombala %${pc(50)}${R.k.golden ? ` · her altın top %${pc(5)}` : ''}<br>Örnek: 6 kişi oynarsa havuz ${fmt(f * 6)} ${u} olur. Tutarlar en yakın 5'e yuvarlanır. Dombula parayı toplamaz ve tutmaz; yalnızca kimin ne kadar kazandığını hesaplar.`; };
        fee.oninput = () => { R.k.fee = Math.max(1, Math.floor(+fee.value || 0)); paint(); }; unit.oninput = () => { R.k.unit = unit.value; paint(); };
        paint(); p.appendChild(info);
      } else ['1. Tombala ödülü', '2. Tombala ödülü', '3. Tombala ödülü'].forEach((t, i) => { const row = el('div', 'opt', `<div><b>${t}</b><span>${i === 2 ? 'Kartın 5 sırasını da dolduran.' : `Kartında ${[1, 3][i]} sırayı ilk dolduran.`} Ne yazarsan o görünür.</span></div>`); const inp = el('input', 'txt'); inp.maxLength = 28; inp.placeholder = ['Örn. çikolata', 'Örn. bulaşık yok', 'Örn. büyük ödül'][i]; inp.value = R.labels[i]; inp.setAttribute('aria-label', t); inp.oninput = () => { R.labels[i] = inp.value; }; row.appendChild(inp); p.appendChild(row); });
      special('Altın top', R.k.pool ? 'Sayı kimin kartındaysa havuzdan pay alır. Tutarı sistem hesaplar.' : 'Sayı kimin kartındaysa altın top ödülünü alır. Her top ayrı bir ödüldür.', 15, 'golden', R.k, 1);
      if (R.k.golden && !R.k.pool) { const row = el('div', 'opt', '<div><b>Altın top ödülü</b><span>Ne yazarsan o görünür.</span></div>'); const inp = el('input', 'txt'); inp.maxLength = 28; inp.placeholder = 'Örn. sürpriz'; inp.value = R.goldLabel; inp.setAttribute('aria-label', 'Altın top ödülü'); inp.oninput = () => { R.goldLabel = inp.value; }; row.appendChild(inp); p.appendChild(row); }
      special('Hırsız top', R.k.pool ? 'Sayı kimdeyse başkasının kazandığı bir tombala ödülünün yarısını alır. Adet, toplam çalma sayısıdır.' : 'Sayı kimdeyse başkasının kazandığı ödülü alır. Adet, toplam çalma sayısıdır.', 15, 'thief', R.k, 1);
      special('Takas topu', 'Kartlar oyuncular arasında damgalarıyla karışır.', 15, 'swap', R.k, 1);
    }
    p.appendChild(el('p', '', 'Odayı kurunca kurallar kilitlenir. 2 ila 25 kişi oynar.'));
    const err = el('div', 'err'); p.appendChild(err);
    const go = btn('Odayı kur', 'primary big', async () => {
      go.disabled = true; err.textContent = '';
      try { const r = await fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(R.mode === 'klasik' ? { mode: 'klasik', labels: R.labels, goldLabel: R.goldLabel, golden: R.k.golden, thief: R.k.thief, swap: R.k.swap, pool: R.k.pool, fee: R.k.fee, unit: R.k.unit } : { mode: 'parti', gifts: R.gifts, thief: R.thief, swap: R.swap }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Oda kurulamadı.'); store.set('tg.host.' + d.code, d.hostToken); store.set('tg.lasthost', d.code); nav('/kure/' + d.code); }
      catch (e) { err.textContent = e.message || 'Oda kurulamadı. İnternetini kontrol et.'; go.disabled = false; }
    });
    p.appendChild(go);
  };
  draw();
}

/* =====================================================================
   Ortak: durumları sırayla uygula. Yeni top çekildiyse açıklama zamanına kadar bekle.
   ===================================================================== */
function makePump(apply, gate) {
  let applied = null, latest = null, busy = false;
  const run = async () => { if (busy) return; busy = true; try { while (latest) { const ns = latest; latest = null; try { if (applied) await gate(applied, ns); } catch (e) {} const prev = applied; applied = ns; try { apply(ns, prev); } catch (e) { console.error(e); } } } finally { busy = false; } };
  return { push(ns) { latest = ns; run(); }, get state() { return applied; } };
}
const nameOf = (s, pid) => (s.players.find((p) => p.id === pid) || {}).name || 'Oyuncu';
const colorOf = (s, pid) => (s.players.find((p) => p.id === pid) || {}).color || PCOL_FALLBACK;
function duelResultHtml(s, r) {
  const u = r.unit ? ' ' + esc(r.unit) : '';
  return `<div class="qbox">${esc(r.q)}</div><div class="dres">${r.rows.map((x) => `<div class="${x.pid === r.winner ? 'win' : ''}"><span>${esc(x.name)}</span><span>${x.answer === null ? 'Cevap yok' : fmtAns(x.answer) + u}</span></div>`).join('')}<div class="ans"><span>Doğru cevap</span><span>${fmtAns(r.correct)}${u}</span></div></div>` +
    (r.tie ? '<p><b>Eşitlik. Yeni soru geliyor.</b></p>' : `<p><b>Kazanan: ${esc(nameOf(s, r.winner))}</b> ${r.lottery ? '(kura çekildi)' : '(daha yakın)'}</p>`);
}
const DUEL_NAME = { golden: 'ALTIN TOP DÜELLOSU', thief: 'HIRSIZ TOP DÜELLOSU', kalan: 'KALAN PAKET DÜELLOSU' };

/* =====================================================================
   TABLET: KÜRE
   ===================================================================== */
function Host(code) {
  const token = store.get('tg.host.' + code);
  if (!token) return message('Bu oda başka bir cihazda kuruldu', `Oda ${code} için ev sahibi bu tarayıcı değil. Oyuncu olarak katılmak için oda kodunu kullan.`);
  let S = null, net, cage = null, screen = '', spinning = false, banner = null, bannerT, scan = null, scanT, picker = false, menu = false, overlayKey = '', tickT, lastCheckId = null, online = true;
  const send = (o) => net.send(o);
  const pump = makePump(apply, async (prev, ns) => {
    if (ns.phase === 'game' && prev.phase === 'game' && ns.drawn.length > prev.drawn.length && cage) {
      const d = ns.lastDraw || { n: ns.drawn[ns.drawn.length - 1], special: null };
      spinning = true; renderCtl(prev); Snd.rattle(1.8);
      await cage.spin(d.n, d.special);
      spinning = false; Snd.drop(); if (d.special) Snd.special(); else Snd.ding();
    }
  });
  net = connect(code, token, { state: (s) => { if (!s.host) { net.close(); message('Ev sahibi oturumu geçersiz', 'Bu tarayıcıdaki ev sahibi anahtarı bu odayla eşleşmiyor.'); return; } pump.push(s); }, error: (m) => toast(m.m), status: (ok) => { online = ok; const o = $('offline'); if (o) o.hidden = ok; } });
  tickT = setInterval(() => { if (S) { renderOverlay(); renderTarget(); } }, 250);
  const onKey = (e) => { if (e.code === 'Space' && screen === 'game' && !document.querySelector('.over') && !/INPUT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); doDraw(); } };
  window.addEventListener('keydown', onKey);
  cleanup = () => { net.close(); clearInterval(tickT); clearInterval(scanT); clearTimeout(bannerT); window.removeEventListener('keydown', onKey); if (cage) cage.dispose(); const o = $('overlay'); if (o) o.remove(); };

  function apply(ns, prev) {
    S = ns;
    const want = ns.phase === 'lobby' ? 'lobby' : 'game';
    if (want !== screen) { screen = want; if (want === 'lobby') buildLobby(); else buildGame(); }
    if (screen === 'lobby') { renderLobby(); return; }
    // oyun
    cage && cage.setCount(90 - ns.drawn.length);
    cage && cage.setSpecials(ns.inCage);
    if (prev && prev.phase === 'game') {
      if (!prev.specialsOn && ns.specialsOn && (ns.inCage.golden + ns.inCage.thief + ns.inCage.swap) > 0) { cage && cage.dropIn(); Snd.special(); showBanner('Özel toplar küreye düştü!', `${ns.inCage.golden} altın · ${ns.inCage.thief} hırsız · ${ns.inCage.swap} takas`, 'golden'); }
      if (ns.drawn.length > prev.drawn.length && ns.lastDraw) drawEffects(ns.lastDraw);
      const won = ns.prizes.filter((g, i) => g.owner && g.owner !== prev.prizes[i].owner);
      if (won.length) { Snd.win(); confetti(110); }
      if (ns.duelResult && !prev.duelResult) Snd.buzz();
    }
    if (ns.check && ns.check.id !== lastCheckId) { lastCheckId = ns.check.id; if (prev) startScan(ns.check); }
    if (ns.phase === 'finished' && (!prev || prev.phase !== 'finished')) { confetti(260); Snd.win(); }
    renderGame(); renderOverlay();
  }
  function drawEffects(d) {
    if (d.special === 'golden') showBanner(`ALTIN TOP: ${d.n}`, d.lost ? 'Bu sayı kimsede yok. Top küreye geri saklandı.' : S.rules.pick ? 'Sayı kimin kartındaysa paket kazanır.' : 'Sayı kimin kartındaysa altın top ödülünü alır.', 'golden');
    else if (d.special === 'thief') {
      if (d.escaped) { showBanner(`HIRSIZ TOP: ${d.n}`, 'Çalacak ödül bulamadı...', 'thief'); setTimeout(async () => { Snd.whoosh(); cage && await cage.escape(); showBanner('Hırsız kaçtı!', d.hidden ? 'Küreye geri atladı, başka bir sayıya saklandı.' : 'Saklanacak yer bulamadı, kayboldu.', 'thief'); }, 1400); }
      else showBanner(`HIRSIZ TOP: ${d.n}`, S.rules.pick ? 'Sayı kimdeyse başkasının paketini çalar.' : S.pool ? 'Sayı kimdeyse bir tombala ödülünün yarısını alır.' : 'Sayı kimdeyse başkasının ödülünü alır.', 'thief');
    } else if (d.special === 'swap') { Snd.whoosh(); showBanner(`TAKAS TOPU: ${d.n}`, 'Kartlar damgalarıyla birlikte el değiştirdi: ' + (d.map || []).map((m) => `${nameOf(S, m.pid)} → #${pad3(m.card)}`).join(' · '), 'swap', 9000); }
  }
  function showBanner(title, sub, tone, ms = 5200) { banner = { title, sub, tone }; renderBanner(); clearTimeout(bannerT); bannerT = setTimeout(() => { banner = null; renderBanner(); }, ms); }
  function renderBanner() { const b = $('banner'); if (!b) return; b.hidden = !banner; if (banner) { b.className = 'banner ' + (banner.tone || ''); b.innerHTML = `${esc(banner.title)}<small>${esc(banner.sub || '')}</small>`; } }

  /* ----- lobi ----- */
  function buildLobby() {
    app.innerHTML = ''; const w = el('div', 'lobby');
    w.innerHTML = `<div class="panel" style="text-align:center"><div class="logo" style="align-self:center">DOMBULA</div><b>Telefonla okut, adını yaz, kartını seç</b><div class="qr" id="qr"></div><div class="roomcode">${esc(code)}</div><span style="font-size:.85rem">QR açılmazsa: <b>${esc(location.host)}/katil</b> adresine girip bu kodu yazın.</span></div>
    <div class="panel"><h2>Oda ${esc(code)}</h2><div class="locked" id="lkRules"></div><div id="lstart"></div><div class="err" id="lerr"></div><div class="plist" id="plist"></div></div>`;
    app.appendChild(w);
    try { new window.QRCode($('qr'), { text: `${location.origin}/oda/${code}`, width: 230, height: 230, correctLevel: window.QRCode.CorrectLevel.M }); } catch (e) { $('qr').textContent = 'QR çizilemedi. Oda kodunu kullanın.'; }
    const st = btn('Oyunu başlat', 'primary big'); st.id = 'startBtn'; arm(st, 'Emin misin? Kartlar kilitlenir', () => send({ t: 'start' })); $('lstart').appendChild(st);
  }
  const STATUS = { isim: 'kart seçiyor', kurallar: 'kuralları okuyor', 'hazır': 'hazır' };
  function rulesLine(r) { const sp = [r.golden && `${r.golden} altın`, r.thief && `${r.thief} hırsız`, r.swap && `${r.swap} takas`].filter(Boolean).join(', '); return r.mode === 'klasik' ? `Klasik tombala · ${r.pool ? `kart başı ${fmt(r.pool.fee)} ${esc(r.pool.unit)}` : r.labels.map(esc).join(' · ')}` + (sp ? ` · ${sp} topu` : '') : `Hediyeli parti · ${r.gifts} paket · ${r.golden} altın, ${r.thief} hırsız, ${r.swap} takas topu`; }
  function renderLobby() {
    $('lkRules').innerHTML = 'Kurallar kilitli: ' + rulesLine(S.rules) + (S.rules.pool ? `<br>Havuz şu an: ${S.players.length} oyuncu × ${fmt(S.rules.pool.fee)} = <b>${fmt(S.players.length * S.rules.pool.fee)} ${esc(S.rules.pool.unit)}</b>` : '');
    const l = $('plist'); l.innerHTML = '';
    if (!S.players.length) l.appendChild(el('p', '', 'Henüz kimse katılmadı. QR okutulunca burada görünürler.'));
    S.players.forEach((p) => {
      const row = el('div', 'prow', `<span class="dot" style="background:${p.color}"></span><span>${esc(p.name)}</span><span>${p.card ? '#' + pad3(p.card) : ''}</span><span class="pill ${p.status === 'hazır' ? 'ok' : ''}">${STATUS[p.status] || p.status}</span>`);
      const rm = el('button', 'btn small'); rm.textContent = '×'; rm.setAttribute('aria-label', p.name + ' oyuncusunu çıkar'); rm.onclick = () => send({ t: 'remove', pid: p.id }); row.appendChild(rm); l.appendChild(row);
    });
    const ready = S.players.length >= 2 && S.players.every((p) => p.status === 'hazır');
    $('startBtn').disabled = !ready;
    $('lerr').textContent = ready ? '' : S.players.length < 2 ? 'Başlamak için en az 2 oyuncu gerekli.' : 'Herkes hazır olunca başlatabilirsin.';
    $('lerr').style.color = 'var(--ink)';
  }

  /* ----- oyun ----- */
  function buildGame() {
    app.innerHTML = ''; const w = el('div', 'host');
    w.innerHTML = `<div class="topbar"><div class="logo">DOMBULA</div><div class="info" id="hInfo"></div><span class="pill" id="offline" hidden>Bağlantı koptu, yeniden deneniyor</span>
      <button class="btn small butter" id="bCheck">Tombala kontrol</button><button class="btn small" id="bSnd"></button><button class="btn small" id="bMenu">Menü</button></div>
    <div class="hmain"><div class="stagecol"><div class="stage" id="stage"><canvas id="gl"></canvas><div class="fallball" id="fall" hidden></div><div class="banner" id="banner" hidden></div></div>
      <div class="ctl"><div class="lb" id="lb">?</div><div class="hist" id="hist"></div><button class="btn primary" id="bDraw">TOP ÇEK</button></div></div>
    <div class="side"><div class="target" id="target"></div><div><div class="sec-h"><h3 id="pzTitle">Paketler</h3><span id="pzInfo"></span></div><div class="gifts" id="gifts"></div></div>
      <div><div class="sec-h"><h3>Oyuncular</h3></div><div class="players" id="players"></div></div>
      <div><div class="sec-h"><h3>Çıkan sayılar</h3><span id="cageInfo"></span></div><div class="board" id="board"></div></div></div>`;
    app.appendChild(w);
    cage = createCage($('stage'), $('gl')); if (!cage.ok) { $('gl').hidden = true; $('fall').hidden = false; }
    $('bDraw').onclick = doDraw;
    $('bCheck').onclick = () => { picker = true; renderOverlay(); };
    $('bMenu').onclick = () => { menu = true; renderOverlay(); };
    $('bSnd').onclick = () => { Snd.on = !Snd.on; store.set('tg.snd', Snd.on ? '1' : '0'); Snd.ensure(); renderGame(); };
    $('gifts').onclick = (e) => { const g = e.target.closest('button.gift'); if (g && !g.disabled) send({ t: 'claim', n: +g.dataset.n }); };
  }
  function doDraw() { if (!S || S.phase !== 'game' || spinning || S.pending || S.duel || S.drawn.length >= 90 || net.now() < S.revealAt) return; Snd.ensure(); spinning = true; renderCtl(S); send({ t: 'draw' }); setTimeout(() => { if (spinning && S && net.now() > S.revealAt + 4000) { spinning = false; renderCtl(S); } }, 9000); }
  function renderCtl(s) {
    const b = $('bDraw'); if (!b) return;
    const empty = s.drawn.length >= 90, blocked = !!s.pending || !!s.duel;
    b.disabled = spinning || empty || blocked || s.phase !== 'game';
    b.textContent = spinning ? 'DÖNÜYOR...' : empty ? 'KÜRE BOŞ' : 'TOP ÇEK';
    const c = $('bCheck'); if (c) c.disabled = spinning || !s.canCheck;
  }
  function giftEl(g, tag = 'div') {
    const labeled = !!g.label, t = el(tag, 'gift g' + ((g.n - 1) % 5) + (g.owner ? ' taken' : '') + (labeled ? ' label' : ''), labeled ? esc(g.label) : `<b>${g.n}</b>`);
    if (g.owner) { const o = el('span', 'own'); o.textContent = nameOf(S, g.owner); o.style.background = colorOf(S, g.owner); t.appendChild(o); }
    t.dataset.n = g.n; return t;
  }
  function renderGame() {
    const s = S, d = s.drawn, last = d[d.length - 1];
    $('hInfo').textContent = `Oda ${s.code} · Top ${d.length} / 90`;
    $('bSnd').textContent = Snd.on ? 'Ses açık' : 'Ses kapalı';
    const lb = $('lb'); lb.textContent = last || '?'; lb.className = 'lb ' + ((last && s.drawnSpecials[last]) || '');
    $('hist').innerHTML = d.slice(-6, -1).reverse().map((n) => `<span>${n}</span>`).join('');
    if (!cage.ok && last) $('fall').textContent = last;
    renderCtl(s); renderTarget();
    // paketler: süre dolduysa ev sahibi kazanan yerine seçebilir
    const gs = $('gifts'); gs.innerHTML = ''; gs.classList.toggle('labels', !s.rules.pick);
    const hostMay = s.pending && net.now() >= s.pending.deadline;
    s.prizes.forEach((g) => { const can = hostMay && s.pending.eligible.includes(g.n); const t = giftEl(g, can ? 'button' : 'div'); if (can) t.setAttribute('aria-label', 'Paket ' + g.n); gs.appendChild(t); });
    $('pzTitle').textContent = s.rules.pick ? 'Paketler' : 'Ödüller';
    const free = s.prizes.filter((g) => !g.owner).length; $('pzInfo').textContent = free ? `${free} tanesi bekliyor` : 'Hepsi dağıldı';
    const ps = $('players'); ps.innerHTML = '';
    s.players.forEach((p) => { const mine = s.prizes.filter((g) => g.owner === p.id); const c = el('div', 'pl'); c.style.borderColor = p.color; c.innerHTML = `<div class="pl-name"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}</div><div class="pl-sub">Kart #${pad3(p.card)}${s.money ? ` · <b>${fmt(s.money[p.id] || 0)} ${esc(s.pool.unit)}</b>` : ''}</div><div>${mine.map((g) => `<span class="chip">${esc(g.label || g.n)}</span>`).join('') || '<span class="pl-sub">Ödül yok</span>'}</div>`; ps.appendChild(c); });
    const bd = $('board'); bd.innerHTML = ''; const set = new Set(d);
    for (let n = 1; n <= 90; n++) { const x = el('span'); x.textContent = n; if (set.has(n)) x.className = 'd ' + (s.drawnSpecials[n] || ''); if (n === last) x.classList.add('last'); bd.appendChild(x); }
    $('cageInfo').textContent = s.specialsOn && (s.rules.golden || s.rules.thief || s.rules.swap) ? `Kürede: ${s.inCage.golden} altın, ${s.inCage.thief} hırsız, ${s.inCage.swap} takas` : '';
    renderBanner();
  }
  function renderTarget() {
    const t = $('target'); if (!t || !S) return; const s = S; let h, wait = false;
    if (s.phase === 'finished') h = 'Oyun bitti';
    else if (s.pending) { const left = Math.ceil((s.pending.deadline - net.now()) / 1000); wait = true;
      h = left > 0 ? `${esc(nameOf(s, s.pending.pid))} telefonundan ${s.pending.kind === 'steal' ? (s.rules.pick ? 'çalacağı paketi' : 'alacağı ödülü') : 'paketini'} seçiyor<small>${Math.min(left, 60)} sn içinde seçmezse sen seçebilirsin.</small>` : `${esc(nameOf(s, s.pending.pid))} seçmedi<small>Onun yerine aşağıdan seç.</small>`;
      if ((left <= 0) !== t.dataset.late) { t.dataset.late = left <= 0 ? '1' : ''; if (left <= 0 && !t.dataset.rr) { t.dataset.rr = '1'; setTimeout(() => { t.dataset.rr = ''; renderGame(); }, 0); } } }
    else if (s.need) h = `${s.stage + 1}. tombala: kartında ${s.need} sırayı ilk dolduran` + (s.drawn.length >= 90 ? '<small>Küre boş. Kalan ödüller için Tombala kontrol yap.</small>' : '<small>Sırası dolan bağırsın, Tombala kontrol ile doğrula.</small>');
    else h = s.rules.pick ? 'Tombalalar verildi<small>Kalan paketler altın toplarda. Çekmeye devam.</small>' : 'Tombalalar verildi<small>Kürede altın top var. Çekmeye devam.</small>';
    if (t.dataset.h !== h) { t.dataset.h = h; t.innerHTML = h; t.classList.toggle('wait', wait); }
  }

  /* ----- çinko kontrol: tek zamanlayıcıyla tarama, her zaman kapatılabilir ----- */
  function startScan(c) {
    clearInterval(scanT); picker = false;
    scan = { c, i: -1, done: false, nums: makeCard(c.card).nums };
    scanT = setInterval(() => {
      if (!scan) { clearInterval(scanT); return; }
      scan.i++;
      const cell = document.querySelector(`#scanCard [data-n="${scan.nums[scan.i]}"]`), drawn = new Set(S.drawn);
      document.querySelectorAll('#scanCard .scan').forEach((x) => x.classList.remove('scan'));
      if (scan.i < scan.nums.length && cell) { cell.classList.add('scan'); if (drawn.has(scan.nums[scan.i])) { cell.classList.add('on'); Snd.thud(); } else cell.classList.add('miss'); }
      if (scan.i >= scan.nums.length + 6) { clearInterval(scanT); scan.done = true; if (scan.c.ok) { Snd.win(); confetti(scan.c.title === 'TOMBALA!' ? 260 : 140); } else Snd.sad(); overlayKey = ''; renderOverlay(); }
    }, 80);
    overlayKey = ''; renderOverlay();
  }
  function closeScan() { clearInterval(scanT); scan = null; overlayKey = ''; renderOverlay(); }

  /* ----- katmanlar ----- */
  function renderOverlay() {
    const s = S; if (!s || screen !== 'game') return;
    const now = net.now();
    let key = '';
    // Son tombalanın kontrolü ve son düellonun sonucu, final ekranından önce gösterilir.
    if (scan && s.phase === 'finished') key = 'scan' + scan.c.id + (scan.done ? 'd' : '');
    else if (s.phase === 'finished' && s.duelResult && now < s.duelResult.until) key = 'dres';
    else if (s.phase === 'finished') key = 'final';
    else if (menu) key = 'menu';
    else if (scan) key = 'scan' + scan.c.id + (scan.done ? 'd' : '');
    else if (picker) key = 'picker';
    else if (s.duel) key = 'duel' + s.duel.attempt + (now >= s.duel.startsAt ? 'q' : 'w') + s.duel.answered.length;
    else if (s.duelResult && now < s.duelResult.until) key = 'dres';
    let o = $('overlay');
    if (!key) { if (o) o.remove(); overlayKey = ''; return; }
    if (key !== overlayKey) {
      overlayKey = key; if (!o) { o = el('div', 'over'); o.id = 'overlay'; document.body.appendChild(o); }
      o.innerHTML = ''; const b = el('div', 'obox wide'); o.appendChild(b);
      if (key === 'final') buildFinal(b);
      else if (key === 'menu') buildMenu(b);
      else if (key.startsWith('scan')) buildScan(b);
      else if (key === 'picker') buildPicker(b);
      else if (key.startsWith('duel')) buildDuel(b, now);
      else if (key === 'dres') { b.classList.add('mint'); b.append(el('div', 'otitle ok', 'DÜELLO SONUCU'), el('div', '', duelResultHtml(s, s.duelResult))); }
    }
    if (s.duel && $('dCount')) { const d = s.duel, left = Math.ceil(((now < d.startsAt ? d.startsAt : d.endsAt) - now) / 1000); const txt = now < d.startsAt ? `${Math.max(0, left)}` : `${Math.max(0, left)} sn`; if ($('dCount').textContent !== txt) { $('dCount').textContent = txt; if (now >= d.startsAt && left > 0 && left <= 10) Snd.tick(); } }
  }
  function buildDuel(b, now) {
    const d = S.duel; b.classList.add(d.type === 'thief' ? 'dark' : 'obox');
    b.appendChild(el('div', 'otitle ' + (d.type === 'thief' ? 'thief' : 'gold'), DUEL_NAME[d.type] || 'DÜELLO'));
    const names = el('div', 'names'); d.players.forEach((pid, i) => { if (i) names.appendChild(el('span', 'vs', 'VS')); const n = el('span', 'nm'); n.textContent = nameOf(S, pid) + (d.answered.includes(pid) ? ' ✓' : ''); n.style.borderColor = colorOf(S, pid); names.appendChild(n); }); b.appendChild(names);
    if (d.last && now < d.startsAt) b.appendChild(el('div', '', duelResultHtml(S, d.last)));
    if (now < d.startsAt) b.appendChild(el('p', '', '<b>Soru geliyor. Telefonlara bakın.</b>'));
    else b.appendChild(el('div', 'qbox', `${esc(d.q)}${d.unit ? `<small>Birim: ${esc(d.unit)}</small>` : ''}`));
    const c = el('div', 'count'); c.id = 'dCount'; b.appendChild(c);
    if (now >= d.startsAt) b.appendChild(el('p', '', 'En yakın tahmin kazanır. Eşitlikte yeni soru gelir.'));
  }
  function buildPicker(b) {
    b.append(el('div', 'otitle', 'KİM BAĞIRDI?'), el('p', '', `Şu anki hedef: <b>${S.need} dolu sıra</b>.`));
    const row = el('div', 'names'); S.players.forEach((p) => { const t = btn(`${p.name} · #${pad3(p.card)}`, '', () => { send({ t: 'check', pid: p.id }); }); t.style.borderColor = p.color; row.appendChild(t); }); b.appendChild(row);
    b.appendChild(btn('Vazgeç', 'small', () => { picker = false; renderOverlay(); }));
  }
  function buildScan(b) {
    const c = scan.c;
    const x = btn('×', 'small', closeScan); x.setAttribute('aria-label', 'Kapat'); x.style.alignSelf = 'flex-end'; b.appendChild(x);
    b.appendChild(el('div', 'otitle ' + (scan.done && c.ok ? 'ok' : ''), scan.done ? esc(c.title) : 'BAKALIM...'));
    b.appendChild(el('p', '', scan.done ? (c.ok ? `<b>${esc(c.name)}</b> ${c.stage + 1}. tombalayı yaptı.` + (S.rules.pick ? ' Şimdi telefonundan paketini seçecek.' : '') : `${esc(c.tease)} Hedef ${c.need} dolu sıra, sende ${c.have}.`) : `<b>${esc(c.name)}</b> · Kart #${pad3(c.card)} inceleniyor`));
    const holder = el('div'); holder.id = 'scanCard'; const drawn = new Set(S.drawn), ce = cardEl(c.card, { label: c.name });
    if (scan.done) ce.querySelectorAll('.tcell.num').forEach((cell) => { cell.classList.add(drawn.has(+cell.dataset.n) ? 'on' : 'miss'); });
    else scan.nums.slice(0, Math.max(0, scan.i + 1)).forEach((n) => { const cell = ce.querySelector(`[data-n="${n}"]`); if (cell) cell.classList.add(drawn.has(n) ? 'on' : 'miss'); });
    holder.appendChild(ce); b.appendChild(holder);
    if (scan.done) b.appendChild(btn('Oyuna dön', 'primary', closeScan));
  }
  function buildMenu(b) {
    b.appendChild(el('div', 'otitle', 'MENÜ'));
    const q = el('div', 'qr'); b.appendChild(el('p', '', `Kart sayfasını kapatan bu QR ile geri döner. Oda kodu: <b>${esc(code)}</b>`)); b.appendChild(q);
    try { new window.QRCode(q, { text: `${location.origin}/oda/${code}`, width: 200, height: 200 }); } catch (e) {}
    const left = S.prizes.filter((g) => !g.owner).length;
    b.appendChild(arm(btn('Oyunu bitir', ''), left ? `${left} ödül dağıtılmadı. Yine de bitir?` : 'Emin misin? Bitir', () => { menu = false; send({ t: 'end' }); }));
    b.appendChild(btn('Kapat', 'primary', () => { menu = false; renderOverlay(); }));
  }
  function buildFinal(b) {
    const s = S, left = s.prizes.filter((g) => !g.owner);
    b.classList.remove('wide'); { const im = el('img', 'mas'); im.src = '/img/m-sari-parti.png'; im.alt = ''; b.appendChild(im); } b.appendChild(el('div', 'otitle ok', s.rules.pick ? 'PAKETLERİ AÇIN!' : 'OYUN BİTTİ'));
    b.appendChild(el('p', '', left.length ? `Oyun bitirildi. ${s.prizes.length} ödülden ${s.prizes.length - left.length} tanesi dağıtıldı.` : 'Bütün ödüller sahibini buldu.'));
    const f = el('div', 'final');
    s.players.map((p) => ({ p, g: s.prizes.filter((x) => x.owner === p.id) })).sort((a, c) => (s.money ? (s.money[c.p.id] || 0) - (s.money[a.p.id] || 0) : c.g.length - a.g.length)).forEach(({ p, g }) => { f.appendChild(el('div', '', `<span><span class="dot" style="background:${p.color};vertical-align:middle"></span> ${esc(p.name)}${s.karne && s.karne[p.id] ? ` <small class="unvan">${esc(s.karne[p.id].title)}</small>` : ''}</span><span>${s.money ? `<span class="chip">${fmt(s.money[p.id] || 0)} ${esc(s.pool.unit)}</span>` : g.map((x) => `<span class="chip">${esc(x.label || x.n)}</span>`).join('') || 'Ödül yok'}</span>`)); });
    b.appendChild(f);
    if (s.pool) b.appendChild(el('p', '', `Havuz: ${fmt(s.pool.total)} ${esc(s.pool.unit)}.` + (s.pool.extra ? ` Sahibi çıkmayan ${fmt(s.pool.extra)} ${esc(s.pool.unit)} 3. tombalayı yapana eklendi.` : '') + (s.pool.undistributed ? ` Dağıtılmayan: ${fmt(s.pool.undistributed)} ${esc(s.pool.unit)}.` : '') + ' Ödemeyi masa kendi arasında yapar.'));
    b.appendChild(btn('Yeni oyun', 'teal big', () => { store.del('tg.lasthost'); nav('/kur'); }));
  }
}

/* =====================================================================
   TELEFON: KART
   ===================================================================== */
const GLYPHS = ['●', '★', '♥', '✕', '✿', '☻', '♛', '✓'], SCOLS = ['', '#E5432B', '#3B2FB8', '#0E8F6B', '#D4318C', '#1B2350', '#E08A00'];
function Player(code) {
  let S = null, net, screen = '', marks = new Set(), myCard = null, overlayKey = '', tickT, stamp = { g: '●', c: '' }, chosen = 0, accepted = false, sentAttempt = 0, swapping = false;
  const tokenKey = 'tg.p.' + code;
  const send = (o) => net.send(o);
  const pump = makePump(apply, async (prev, ns) => { if (ns.phase === 'game' && ns.drawn.length > prev.drawn.length) { const w = ns.revealAt - net.now(); if (w > 0) await sleep(Math.min(w, 6000)); } });
  const root = el('div', ''); root.style.cssText = 'flex:1;display:flex;flex-direction:column'; app.appendChild(root);
  fetch(`/api/rooms/${code}/info`).then((r) => { if (r.status === 404) { cleanup && cleanup(); cleanup = null; message('Oda bulunamadı', `${code} kodlu bir oda yok. Kodu küre ekranından kontrol et.`); } }).catch(() => {});
  net = connect(code, store.get(tokenKey) || '', {
    state: (s) => pump.push(s),
    joined: (m) => { store.set(tokenKey, m.token); },
    error: (m) => { if (m.for === 'card' && screen === 'pick') { pickStep = 1; buildPick(); } const e = $('perr'); if (e) e.textContent = m.m; else toast(m.m); },
  });
  tickT = setInterval(() => { if (S && screen === 'card') renderOverlay(); }, 250);
  const onResize = () => fitCard(); window.addEventListener('resize', onResize); window.addEventListener('orientationchange', onResize);
  cleanup = () => { net.close(); clearInterval(tickT); window.removeEventListener('resize', onResize); window.removeEventListener('orientationchange', onResize); const o = $('overlay'); if (o) o.remove(); };

  const me = () => S && S.players.find((p) => p.id === S.you);
  function apply(ns, prev) {
    S = ns; const m = me();
    const want = !m ? (ns.phase === 'lobby' ? 'join' : 'closed') : m.status === 'isim' ? 'pick' : m.status === 'kurallar' ? 'rules' : 'card';
    if (m && m.card !== myCard) {      // ilk yükleme ya da takas: damgalar sunucudan gelir
      const swapped = myCard !== null && m.card && screen === 'card';
      myCard = m.card; marks = new Set(ns.stamps || []);
      if (swapped) { swapCard(); return; }
    }
    if (want !== screen) { screen = want; showLang(want === 'join' || want === 'closed'); ({ join: buildJoin, closed: buildClosed, pick: buildPick, rules: buildRules, card: buildCard })[want](); }
    if (screen === 'pick') renderTaken();
    if (screen === 'card') renderOverlay();
  }

  function buildJoin() {
    root.innerHTML = ''; const c = el('div', 'center');
    c.innerHTML = `<img class="mas" src="/img/m-mavi-parti.png" alt=""><div class="logo">DOMBULA</div><span class="tag">Oda ${esc(code)}</span><h2>Adın ne?</h2><form id="nf" style="display:contents"><input class="field" id="nameIn" maxlength="14" autocomplete="off" placeholder="Adın" aria-label="Adın"><button class="btn primary">Devam</button></form><div class="err" id="perr"></div>`;
    root.appendChild(c);
    $('nf').onsubmit = (e) => { e.preventDefault(); const v = $('nameIn').value.trim(); if (!v) { $('perr').textContent = 'Bir ad yaz.'; return; } $('perr').textContent = ''; send({ t: 'join', name: v }); };
  }
  function buildClosed() { root.innerHTML = ''; const c = el('div', 'center'); c.innerHTML = `<div class="logo">DOMBULA</div><h2>${S.phase === 'finished' ? 'Bu oyun bitti' : 'Oyun başladı'}</h2><p>${S.phase === 'finished' ? 'Yeni bir oyun için ev sahibinden yeni QR iste.' : 'Bu odaya artık katılım kapalı. Daha önce katıldıysan aynı telefonda aynı tarayıcıyı kullan.'}</p>`; root.appendChild(c); }

  /* ----- kart ve damga seçimi ----- */
  let pickRaf;
  function pickCurrent() { const sc = $('cards'), mid = sc.scrollLeft + sc.clientWidth / 2; let best = 1, bd = 1e9; for (const s of sc.children) { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = +s.dataset.id; } } return best; }
  function pickGoto(id, smooth = true) { id = Math.max(1, Math.min(CARD_COUNT, id | 0)); const sc = $('cards'), s = sc.children[id - 1]; if (s) sc.scrollTo({ left: s.offsetLeft - (sc.clientWidth - s.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' }); }
  // İki adım: önce kart, sonra damga. Her adımda tek iş, alttaki düğme hep görünür.
  let pickStep = 1;
  const pickHead = (step, title, text) => `<div class="pick-head"><div class="pick-top"><span class="tag">Oda ${esc(code)} · ${esc(me().name)}</span><span class="pdots" aria-label="Adım ${step} / 2"><i class="${step === 1 ? 'cur' : 'done'}">1</i><i class="${step === 2 ? 'cur' : ''}">2</i></span></div><h2>${title}</h2><p>${text}</p></div>`;
  function buildPick() {
    root.innerHTML = ''; const w = el('div', 'pick'); root.appendChild(w);
    if (pickStep === 2 && chosen) return buildStamp(w);
    pickStep = 1;
    w.innerHTML = pickHead(1, 'Kartını seç', 'Yana kaydır ya da rastgele çek. Bütün kartların şansı aynı.') + `
      <div class="cards" id="cards" tabindex="0" aria-label="Kartlar"></div>
      <div class="pick-nav"><button class="navb" id="pPrev" aria-label="Önceki kart">‹</button><div class="pick-no"><b id="pNo">#001</b><span id="pState">Boşta</span></div><button class="navb" id="pNext" aria-label="Sonraki kart">›</button></div>
      <div class="pick-foot"><div class="err" id="perr"></div><div class="foot-row"><button class="btn butter" id="pRand">Rastgele</button><button class="btn primary" id="pickGo">Bu kartı seç</button></div></div>`;
    const sc = $('cards');
    for (let i = 1; i <= CARD_COUNT; i++) { const s = el('div', 'slide'); s.dataset.id = i; s.appendChild(cardEl(i)); sc.appendChild(s); }
    const label = () => { if (!$('pNo') || !$('cards')) return; const id = pickCurrent(), taken = S.taken.includes(id); $('pNo').textContent = '#' + pad3(id); $('pState').textContent = taken ? 'Alındı' : 'Boşta'; $('pState').classList.toggle('bad', taken); $('pickGo').disabled = taken; };
    sc.addEventListener('scroll', () => { cancelAnimationFrame(pickRaf); pickRaf = requestAnimationFrame(label); });
    buildPick.label = label;
    const free = () => { const f = []; for (let i = 1; i <= CARD_COUNT; i++) if (!S.taken.includes(i)) f.push(i); return f[Math.floor(Math.random() * f.length)] || 1; };
    requestAnimationFrame(() => { pickGoto(chosen || free(), false); label(); });
    $('pPrev').onclick = () => pickGoto(pickCurrent() - 1); $('pNext').onclick = () => pickGoto(pickCurrent() + 1); $('pRand').onclick = () => pickGoto(free());
    sc.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') pickGoto(pickCurrent() - 1); if (e.key === 'ArrowRight') pickGoto(pickCurrent() + 1); });
    $('pickGo').onclick = () => { chosen = pickCurrent(); pickStep = 2; buildPick(); window.scrollTo(0, 0); };
  }
  function buildStamp(w) {
    buildPick.label = null;
    w.innerHTML = pickHead(2, 'Damganı seç', 'Çıkan sayılara bu damgayı basacaksın.') + `
      <div class="stamp-prev" id="stampPrev"></div>
      <div class="stamp-panel"><div class="sp-h">Şekil</div><div class="sgrid" id="sGlyphs"></div><div class="sp-h">Renk</div><div class="scols" id="sCols"></div>
        <label class="sp-own"><span>Kendi damgan: harf ya da emoji</span><input id="stampOwn" maxlength="4" placeholder="Abc"></label></div>
      <div class="pick-foot"><div class="err" id="perr"></div><div class="foot-row"><button class="btn" id="pBack">Geri</button><button class="btn mint" id="pickYes">Kart #${pad3(chosen)} ile oyna</button></div><p class="fine">Kartın ve damgan oyun boyunca değişmez.</p></div>`;
    const prev = cardEl(chosen, { marks: new Set(makeCard(chosen).nums.filter((_, i) => i % 4 === 1)) }); $('stampPrev').appendChild(prev);
    const bar = () => {
      const g = $('sGlyphs'); g.innerHTML = ''; GLYPHS.forEach((x) => { const b = el('button', 'sg' + (stamp.g === x ? ' sel' : '')); b.textContent = x; b.setAttribute('aria-label', 'Damga ' + x); b.setAttribute('aria-pressed', stamp.g === x ? 'true' : 'false'); b.onclick = () => { $('stampOwn').value = ''; stamp.g = x; bar(); }; g.appendChild(b); });
      const c = $('sCols'); c.innerHTML = ''; SCOLS.forEach((x) => { const b = el('button', 'sc' + (stamp.c === x ? ' sel' : '')); if (x) b.style.background = x; else b.textContent = 'Oto'; b.setAttribute('aria-label', x ? 'Damga rengi ' + x : 'Kartın kendi damga rengi'); b.setAttribute('aria-pressed', stamp.c === x ? 'true' : 'false'); b.onclick = () => { stamp.c = x; bar(); }; c.appendChild(b); });
      applyStamp(prev, stamp);
    };
    bar();
    $('stampOwn').oninput = (e) => { const g = Array.from(e.target.value.trim()).slice(0, 2).join(''); if (g) { stamp.g = g; bar(); } };
    $('pBack').onclick = () => { pickStep = 1; buildPick(); };
    $('pickYes').onclick = () => { $('perr').textContent = ''; send({ t: 'card', card: chosen, stamp }); };
  }
  function renderTaken() { const sc = $('cards'); if (!sc) return; for (const s of sc.children) s.classList.toggle('taken', S.taken.includes(+s.dataset.id)); buildPick.label && buildPick.label(); }

  /* ----- kurallar ----- */
  function buildRules() {
    root.innerHTML = ''; const r = S.rules, w = el('div', 'rules'), m = me();
    const sec = (cls, t, d) => `<div class="rule ${cls}"><b>${t}</b>${d}</div>`;
    let h = `<span class="tag">Oda ${esc(code)} · ${esc(m.name)} · Kart #${pad3(m.card)}</span><h2 style="font-size:1.8rem">Oyun kuralları</h2>`;
    h += sec('', 'Oyun', '1–90 arası toplar çekilir. Kartında olan sayıya dokunup damganı basarsın. Sayıları kimse sesli okumaz, küreyi izle.');
    const W = r.pick ? 'paket' : 'ödül';
    if (r.pool) h += sec('', 'Ödül havuzu', `Kart başı <strong>${fmt(r.pool.fee)} ${esc(r.pool.unit)}</strong>. Havuz, bu ücret ile oyuncu sayısının çarpımıdır. Paylar: 1. tombala (1 sıra) %${String(r.shares.rows[0]).replace('.', ',')}, 2. tombala (3 sıra) %${String(r.shares.rows[1]).replace('.', ',')}, 3. tombala (5 sıra) %${String(r.shares.rows[2]).replace('.', ',')}. Sıran dolunca bağır; ev sahibi kontrol eder. Yanlış bağırırsan "YALAN!". Dombula parayı toplamaz ve tutmaz; ödemeyi masa kendi arasında yapar.`);
    else if (r.mode === 'klasik') h += sec('', 'Ödüller', `Kartında 1 sırayı ilk dolduran 1. tombalayı yapar ve <strong>${esc(r.labels[0])}</strong> ödülünü alır. 3 sırayı ilk dolduran <strong>${esc(r.labels[1])}</strong>, 5 sırayı da dolduran <strong>${esc(r.labels[2])}</strong> ödülünü alır. Sıran dolunca bağır; ev sahibi kontrol eder. Yanlış bağırırsan "YALAN!".`);
    else h += sec('', 'Paketler', `Bu odada <strong>${r.gifts} paket</strong> var. 5'i tombala ödülü: kartında 1 sırayı ilk dolduran 1. tombalayı yapar, sonra sırayla 2, 3, 4 ve 5 sıra. Sıran dolunca bağır; ev sahibi kontrol eder. Yanlış bağırırsan "YALAN!". Her topta en fazla bir tombala verilir.`);
    if (r.golden) h += sec('g', `Altın top (${r.golden} adet)`, r.pick ? '1. tombaladan sonra küreye girer. Sayı kimin kartındaysa bir paket kazanır.' : r.pool ? `1. tombaladan sonra küreye girer. Sayı kimin kartındaysa havuzdan %${String(r.shares.golden).replace('.', ',')} pay alır.` : `1. tombaladan sonra küreye girer. Sayı kimin kartındaysa <strong>${esc(r.goldLabel)}</strong> kazanır.`);
    if (r.thief) h += sec('t', `Hırsız top (${r.thief} adet)`, `Sayı kimin kartındaysa başka birinin ${W === 'paket' ? 'paketini çalar' : r.pool ? 'kazandığı tombala ödülünün yarısını alır' : 'kazandığı ödülü alır'}. Alacak bir şey yoksa top küreye geri döner.`);
    if (r.swap) h += sec('s', `Takas topu (${r.swap} adet)`, 'Kartlar oyuncular arasında damgalarıyla birlikte karışır. Damganın şekli sende kalır.');
    if (r.golden || r.thief) h += sec('', 'Düello', 'Özel topun sayısı birden fazla kişideyse bir tahmin sorusu gelir. 30 saniyede bir sayı yazarsın, doğru cevaba en yakın olan kazanır, eşitlikte yeni soru gelir.');
    if (r.pick) { h += sec('', 'Paket seçimi', 'Kazanınca paketini kendi telefonundan seçersin.'); h += sec('', 'Bitiş', `${r.gifts} paketin hepsi sahibini bulunca oyun biter.`); }
    h += `<label class="accept"><input type="checkbox" id="acc"> Okudum, kabul ediyorum</label><div class="err" id="perr"></div><button class="btn mint big" id="accGo" disabled>Kartıma geç</button>`;
    w.innerHTML = h; root.appendChild(w);
    $('acc').checked = accepted; $('accGo').disabled = !accepted;
    $('acc').onchange = (e) => { accepted = e.target.checked; $('accGo').disabled = !accepted; };
    $('accGo').onclick = () => send({ t: 'ready' });
  }

  /* ----- oyun: ekranda yalnızca kart ----- */
  function buildCard() {
    root.innerHTML = ''; const p = el('div', 'play'); p.id = 'play'; root.appendChild(p); mountCard();
  }
  function mountCard() {
    const p = $('play'), m = me(); if (!p || !m) return; p.innerHTML = '';
    const c = cardEl(m.card, { tap: true, marks, label: m.name, stamp: m.stamp });
    c.addEventListener('click', (e) => {
      const cell = e.target.closest('.tcell.num'); if (!cell || S.phase === 'finished') return;
      const n = +cell.dataset.n, on = !marks.has(n);
      if (on) { marks.add(n); Snd.ensure(); Snd.thud(); try { navigator.vibrate && navigator.vibrate(15); } catch (x) {} } else marks.delete(n);
      cell.classList.toggle('on', on); send({ t: 'stamp', n, on });
    });
    p.appendChild(c); fitCard();
  }
  // Kartı ekrana sığdır: ekranın uzun kenarı kartın eni olur.
  function fitCard(extra = '') {
    const pl = $('play'), c = pl && pl.querySelector('.tcard'); if (!c) return;
    const vw = pl.clientWidth, vh = pl.clientHeight; if (!vw || !vh) return;
    const rot = vh > vw, W = (rot ? vh : vw) - 10, H = (rot ? vw : vh) - 10;
    c.style.width = W + 'px'; c.style.height = H + 'px'; c.dataset.rot = rot ? '90' : '0';
    c.style.transform = `translate(-50%,-50%) rotate(${rot ? 90 : 0}deg) ${extra}`;
    const cw = (W - 40) / 9, ch = (H - 70) / 5, m = Math.min(cw, ch);
    c.style.setProperty('--fs', Math.min(ch * 0.62, cw * 0.58) + 'px'); c.style.setProperty('--gs', m * 0.95 + 'px'); c.style.setProperty('--sd', m * 0.86 + 'px');
  }
  // Takas: eski kart döne döne uçar, yenisi çarparak gelir.
  async function swapCard() {
    if (swapping) return; swapping = true; Snd.whoosh();
    const c = $('play') && $('play').querySelector('.tcard');
    if (c) { fitCard('translateY(-140%) rotate(40deg)'); c.classList.add('out'); await sleep(520); }
    mountCard(); const n = $('play').querySelector('.tcard');
    if (n) { n.style.transition = 'none'; fitCard('scale(1.6)'); n.classList.add('out'); n.getBoundingClientRect(); n.style.transition = ''; n.classList.remove('out'); fitCard(); Snd.thud(); }
    toast(`Takas! Yeni kartın #${pad3(me().card)}`);
    swapping = false; renderOverlay();
  }

  function renderOverlay() {
    const s = S, m = me(); if (!s || !m) return; const now = net.now();
    let key = '';
    if (s.phase === 'finished') key = 'fin';
    else if (s.duel) key = 'duel' + s.duel.attempt + (now >= s.duel.startsAt ? 'q' : 'w') + (s.duel.answered.includes(m.id) || sentAttempt === s.duel.attempt ? 'a' : '');
    else if (s.duelResult && now < s.duelResult.until) key = 'dres';
    else if (s.pending && s.pending.pid === m.id && now < s.pending.deadline) key = 'gift' + s.pending.eligible.join();
    let o = $('overlay');
    if (!key) { if (o) o.remove(); overlayKey = ''; return; }
    if (key !== overlayKey) {
      overlayKey = key; if (!o) { o = el('div', 'over'); o.id = 'overlay'; document.body.appendChild(o); }
      o.innerHTML = ''; const b = el('div', 'obox'); o.appendChild(b);
      if (key === 'fin') { o.style.background = 'rgba(27,35,80,.55)'; buildKarne(b, s, m); }
      else if (key.startsWith('duel')) buildDuel(b, now, m);
      else if (key === 'dres') { b.classList.add('mint'); b.append(el('div', 'otitle ok', 'DÜELLO SONUCU'), el('div', '', duelResultHtml(s, s.duelResult)), el('p', '', s.duelResult.winner === m.id ? 'Birazdan paketini seçeceksin.' : 'Birazdan kartına dönülecek.')); if (s.duelResult.winner === m.id) Snd.win(); }
      else if (key.startsWith('gift')) buildGift(b);
    }
    const cnt = $('dCount');
    if (s.duel && cnt) { const d = s.duel, left = Math.max(0, Math.ceil(((now < d.startsAt ? d.startsAt : d.endsAt) - now) / 1000)); cnt.textContent = now < d.startsAt ? `${left}` : `${left} sn`; }
    if (s.pending && $('gCount')) $('gCount').textContent = Math.max(0, Math.min(60, Math.ceil((s.pending.deadline - now) / 1000))) + ' sn';
  }
  function buildDuel(b, now, m) {
    const d = S.duel, mine = d.players.includes(m.id), sent = d.answered.includes(m.id) || sentAttempt === d.attempt;
    b.appendChild(el('span', 'tag', DUEL_NAME[d.type] || 'DÜELLO'));
    if (now < d.startsAt) { if (d.last) b.appendChild(el('div', '', duelResultHtml(S, d.last))); b.append(el('div', 'otitle', 'DÜELLO!'), el('p', '', '<b>' + d.players.map((p) => esc(nameOf(S, p))).join(' vs ') + '</b>'), el('p', '', mine ? 'Soru geliyor, hazır ol.' : 'Sen izliyorsun.')); const c = el('div', 'count'); c.id = 'dCount'; b.appendChild(c); return; }
    const c = el('div', 'count'); c.id = 'dCount'; b.appendChild(c);
    b.appendChild(el('div', 'qbox', `${esc(d.q)}${d.unit ? `<small>Birim: ${esc(d.unit)}</small>` : ''}`));
    if (!mine) b.appendChild(el('div', 'qbox', 'İzliyorsun'));
    else if (sent) b.appendChild(el('div', 'qbox', 'Tahminin gönderildi'));
    else {
      const f = el('form'); f.style.cssText = 'display:flex;flex-direction:column;gap:10px';
      f.innerHTML = `<input class="field" id="dIn" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="Tahminin" aria-label="Tahminin"><div class="err" id="perr"></div><button class="btn teal big">Gönder</button>`;
      f.onsubmit = (e) => { e.preventDefault(); const v = $('dIn').value.replace(/\D/g, ''); if (!v) { $('perr').textContent = 'Bir sayı yaz.'; return; } sentAttempt = d.attempt; send({ t: 'answer', v: +v }); renderOverlay(); };
      b.appendChild(f); setTimeout(() => { const i = $('dIn'); if (i) { i.oninput = () => { i.value = i.value.replace(/\D/g, ''); }; try { i.focus(); } catch (x) {} } }, 50);
    }
  }
  /* ----- oyun sonu: karne ----- */
  function buildKarne(b, s, m) {
    const k = s.karne && s.karne[m.id], mine = s.prizes.filter((g) => g.owner === m.id);
    const prizes = s.money ? `Kazancın: ${fmt(s.money[m.id] || 0)} ${esc(s.pool.unit)}` : mine.length ? `Ödüllerin: ${mine.map((g) => esc(g.label || 'Paket ' + g.n)).join(', ')}` : 'Bu sefer ödül çıkmadı. Bir dahaki tura.';
    if (!k) { b.append(el('div', 'otitle ok', 'OYUN BİTTİ'), el('p', '', prizes)); return; }
    b.classList.add('kbox');
    b.innerHTML = `<div class="karne" style="--kbg:${KARNE_BG[k.key] || '#FFD766'}"><div class="k-top"><span class="k-logo">DOMBULA</span><span>OYUN KARNESİ</span></div>
      <div class="k-card"><img class="k-mas" src="${karneMas(k)}" alt=""><div class="k-name">${esc(m.name)}</div><div class="k-sub">Bu gecenin unvanı</div><div class="k-title">${esc(k.title)}</div><p class="k-line">${esc(k.line)}</p>
      <div class="k-stats">${k.stats.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div></div></div>
      <p class="fine">${prizes}</p><button class="btn primary big" id="kShare">Hikâyende paylaş</button><p class="fine" id="kMsg"></p><button class="btn mint" id="kNew">Kendi odanı kur</button>`;
    // Görsel önceden hazırlanır: paylaşım penceresi dokunuşun hemen ardından açılabilsin.
    let file = null; const ready = karneBlob(m.name, k).then((blob) => { file = blob && new File([blob], 'dombula-karne.png', { type: 'image/png' }); return file; }).catch(() => null);
    $('kShare').onclick = async () => {
      const f = file || await ready, msg = $('kMsg'); if (!f) { if (msg) msg.textContent = 'Görsel hazırlanamadı. Ekran görüntüsü alıp paylaşabilirsin.'; return; }
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
      if (msg) msg.textContent = 'Görsel indirildi. Instagram\'da hikâyene galeriden ekleyebilirsin.';
    };
    $('kNew').onclick = () => { location.href = '/kur'; };
  }
  function buildGift(b) {
    const pd = S.pending, steal = pd.kind === 'steal'; if (steal) b.classList.add('dark');
    b.appendChild(el('div', 'otitle ' + (steal ? 'thief' : 'gold'), steal ? (S.rules.pick ? 'PAKET ÇAL!' : S.pool ? 'YARISINI AL!' : 'ÖDÜL AL!') : 'PAKETİNİ SEÇ!'));
    const c = el('div', 'count'); c.id = 'gCount'; b.appendChild(c);
    b.appendChild(el('p', '', steal ? (S.rules.pick ? 'Başkasının paketlerinden birine dokun.' : S.pool ? 'Bir tombala ödülüne dokun; yarısı senin olur.' : 'Başkasının kazandığı ödüllerden birine dokun.') : 'Sahipsiz paketlerden birine dokun. İçinde ne olduğunu bilmiyorsun.'));
    const g = el('div', 'gpick');
    S.prizes.filter((x) => pd.eligible.includes(x.n)).forEach((x) => { const t = el('button', 'gift g' + ((x.n - 1) % 5) + (x.label ? ' label' : ''), x.label ? (S.pool && steal ? `${esc(x.label.split(' · ')[0])}<span class="half">${fmt(halfOf(x.held))} ${esc(S.pool.unit)}</span>` : esc(x.label)) : `<b>${x.n}</b>`); t.setAttribute('aria-label', x.label || 'Paket ' + x.n); if (x.owner) { const o = el('span', 'own'); o.textContent = nameOf(S, x.owner); o.style.background = colorOf(S, x.owner); t.appendChild(o); } t.onclick = () => { send({ t: 'claim', n: x.n }); Snd.win(); }; g.appendChild(t); });
    b.appendChild(g);
  }
}

try { document.fonts.load("40px 'Lilita One'"); } catch (e) {}
initI18n();
route();
