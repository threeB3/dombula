// Gerçek tarayıcıda uçtan uca: 1 tablet + 3 telefon. Çıktı kısa tutulur.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.BASE || 'http://127.0.0.1:8787', out = process.argv[2] || '/home/claude/test';
(async () => {
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: [...(process.env.HOSTMAP ? ['--host-resolver-rules=' + process.env.HOSTMAP, '--no-proxy-server', '--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable'] : []), '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  const mk = async (w, h, tag) => { const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: tag === 'host' ? 1 : +process.env.DSF || 1 }); if (process.env.LNG) await c.addInitScript((l) => { try { localStorage.setItem('tg.lang', l); } catch (e) {} }, process.env.LNG); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(tag + ' PE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errs.push(tag + ' CE ' + m.text().slice(0, 160)); }); await p.route('**/*', (r) => (r.request().url().startsWith(B) ? r.continue() : r.abort())); return p; };
  const host = await mk(1024, 1366, 'host');
  await host.goto(B + '/'); await host.click('#goSetup'); await host.waitForTimeout(200); await host.screenshot({ path: out + '/a1-setup.png' });
  if (process.env.POOL) { await host.click('.mode:nth-child(2)'); await host.waitForTimeout(100); await host.click('.sw:has-text("Evet"), .sw:has-text("Yes")'); await host.waitForTimeout(100); await host.fill('input.num', '50'); for (const t of process.env.LNG === 'en' ? ['Golden ball', 'Thief ball'] : ['Altın top', 'Hırsız top']) { await host.click(`.sw[aria-label="${t}"]`); await host.waitForTimeout(80); await host.click(`button[aria-label="${t} artır"], button[aria-label="More: ${t}"]`); await host.waitForTimeout(80); await host.click(`button[aria-label="${t} artır"], button[aria-label="More: ${t}"]`); await host.waitForTimeout(80); } await host.screenshot({ path: out + '/a1b-setup-pool.png', fullPage: true }); }
  await host.click('.setup .btn.primary'); await host.waitForURL(/\/kure\//); await host.waitForTimeout(500);
  const code = host.url().split('/').pop(); console.log('room', code);
  const names = ['Can', 'İldem', 'Deniz'], ph = [];
  for (let i = 0; i < 3; i++) {
    const p = await mk(390, 780, names[i]); ph.push(p);
    await p.goto(`${B}/oda/${code}`); await p.fill('#nameIn', names[i]); await p.click('#nf .btn'); await p.waitForSelector('#cards .slide'); await p.waitForTimeout(500);
    if (i === 0) await p.screenshot({ path: out + '/a2-pick.png' });
    await p.click('#pickGo'); await p.waitForSelector('#pickYes'); if (i === 0) { await p.click('#sGlyphs button:nth-child(2)'); await p.click('#sCols button:nth-child(3)'); await p.screenshot({ path: out + '/a2b-stamp.png' }); } await p.click('#pickYes'); await p.waitForSelector('#acc');
    if (i === 0) await p.screenshot({ path: out + '/a3-rules.png', fullPage: true });
    if (i === 0) { await host.waitForTimeout(300); await host.screenshot({ path: out + '/a4-lobby.png' }); }
    await p.check('#acc'); await p.click('#accGo'); await p.waitForSelector('#play .tcard');
  }
  await host.waitForTimeout(400);
  await host.click('#startBtn'); await host.click('#startBtn'); await host.waitForSelector('#bDraw'); await host.waitForTimeout(1500);
  // telefon: damga
  const cells = await ph[0].$$('#play .tcell.num'); for (const i of [0, 5, 11]) await cells[i].click();
  await ph[0].waitForTimeout(300); await ph[0].screenshot({ path: out + '/a5-card.png' });
  const st = (p) => p.evaluate(() => { const o = document.querySelector('.over .obox'); return { over: o ? o.innerText.replace(/\n+/g, ' | ').slice(0, 140) : '', btn: document.getElementById('bDraw')?.textContent, dis: document.getElementById('bDraw')?.disabled, info: document.getElementById('hInfo')?.textContent, target: document.getElementById('target')?.innerText.replace(/\n+/g, ' | ') }; });
  // 3 top çek, her birinden 5 sn sonra görüntü al (top ekranda kalmalı)
  for (let k = 0; k < 3; k++) { await host.click('#bDraw'); await host.waitForTimeout(1200); if (k === 0) await host.screenshot({ path: out + '/a6-spin.png' }); await host.waitForTimeout(5000); await host.screenshot({ path: `${out}/a7-ball${k}.png` }); console.log('draw', k, JSON.stringify(await st(host))); }
  // yanlış çinko kontrolü
  await host.click('#bCheck'); await host.waitForTimeout(200); await host.click('.over .names .btn'); await host.waitForSelector('.over .btn.primary', { timeout: 8000 });
  console.log('check', JSON.stringify(await st(host))); await host.screenshot({ path: out + '/a8-check.png' });
  await host.click('.over .btn.primary'); await host.waitForTimeout(300);
  // oyunu sonuna kadar oynat: çek, bekleyen işleri telefonlardan çöz, uygun olunca kontrol et
  const log = []; let guard = 0, shots = {};
  const snap = async (key, page, file) => { if (!shots[key]) { shots[key] = 1; await page.screenshot({ path: `${out}/${file}.png` }); } };
  while (guard++ < 500) {
    const s = await host.evaluate(() => window.__S && window.__S());
    const hs = await st(host);
    if (/PAKETLERİ AÇIN|OYUN BİTTİ|OPEN THE GIFTS|GAME OVER/.test(hs.over)) { log.push('finished: ' + hs.over); break; }
    // telefonlarda düello ya da paket seçimi var mı
    let acted = false;
    for (const p of ph) {
      const k = await p.evaluate(() => { const o = document.querySelector('.over'); if (!o) return ''; if (document.getElementById('dIn')) return 'duel'; if (o.querySelector('.gpick button')) return 'gift'; return 'other:' + o.innerText.slice(0, 30); });
      if (k === 'duel') { await snap('duel', p, 'b1-duel-phone'); await snap('duelh', host, 'b2-duel-host'); await p.fill('#dIn', String(1000 + Math.floor(Math.random() * 3000))); await p.click('.over form .btn'); acted = true; log.push('duel answer'); }
      else if (k === 'gift') { await snap('gift', p, 'b3-gift-phone'); await p.click('.over .gpick button'); acted = true; log.push('gift pick'); }
    }
    if (acted) { await host.waitForTimeout(700); continue; }
    if (/DÜELLO|SONUCU|DUEL/.test(hs.over)) { await snap('dres', host, 'b4-duelres-host'); await host.waitForTimeout(900); continue; }
    if (hs.over && /Oyuna dön|BAKALIM|YALAN|ÇİNKO|SIRA|TOMBALA|Back to game|LIAR/.test(hs.over)) { const b = await host.$('.over .btn.primary'); if (b) { await snap('ok', host, 'b5-check-ok'); await b.click(); } await host.waitForTimeout(400); continue; }
    // kontrol edilebilecek biri var mı: ekrandaki kart numaraları ve çıkan sayılardan hesapla
    const canCheck = await host.evaluate(() => !document.getElementById('bCheck').disabled);
    if (canCheck) {
      const idx = await host.evaluate(async () => {
        const { makeCard } = await import('/cards.js');
        const drawn = new Set([...document.querySelectorAll('#board span.d')].map((x) => +x.textContent));
        const tm = document.getElementById('target').innerText.match(/kartında (\d) sırayı|complete (\d) row/) || []; const need = +(tm[1] || tm[2] || 0); if (!need) return -1;
        const cards = [...document.querySelectorAll('#players .pl-sub')].map((x) => +(x.textContent.match(/#(\d+)/) || [])[1]).filter(Boolean);
        return cards.findIndex((c) => makeCard(c).rows.filter((r) => r.filter(Boolean).every((n) => drawn.has(n))).length >= need);
      });
      if (idx >= 0) {
        await host.click('#bCheck'); await host.waitForTimeout(150); const bs = await host.$$('.over .names .btn'); await bs[idx].click();
        await host.waitForSelector('.over .btn.primary', { timeout: 8000 }); const r = await st(host); log.push(`win @${hs.info.split(/Top |Ball /)[1]}: ${r.over.slice(4, 60)}`);
        await snap('ok', host, 'b5-check-ok'); await host.click('.over .btn.primary'); await host.waitForTimeout(300); continue;
      }
    }
    if (!hs.dis) { await host.click('#bDraw'); await host.waitForTimeout(3600); const banner = await host.evaluate(() => { const b = document.getElementById('banner'); return b && !b.hidden ? b.innerText.slice(0, 50) : ''; }); if (banner) { log.push('banner: ' + banner.replace(/\n/g, ' ')); if (/TAKAS|SWAP/.test(banner)) { await ph[0].waitForTimeout(1500); await snap('swap', ph[0], 'b6-swap-phone'); } if (/Özel/.test(banner)) await snap('drop', host, 'b7-dropin'); if (/ALTIN|HIRSIZ|GOLDEN|THIEF/.test(banner)) await snap('special', host, 'b8-special'); } }
    else await host.waitForTimeout(700);
  }
  console.log(log.join('\n')); console.log('final', JSON.stringify(await st(host)));
  await host.screenshot({ path: out + '/c1-final.png' }); await ph[0].screenshot({ path: out + '/c2-final-phone.png' }); for (let i = 0; i < ph.length; i++) { try { await ph[i].waitForSelector('#kShare', { timeout: 5000 }); await ph[i].waitForTimeout(1200); await ph[i].screenshot({ path: out + `/k${i}-karne-phone.png` }); const [dl] = await Promise.all([ph[i].waitForEvent('download', { timeout: 8000 }), ph[i].click('#kShare')]); await dl.saveAs(out + `/k${i}-karne.png`); log.push('karne indirildi ' + i); } catch (e) { log.push('KARNE HATA ' + i + ' ' + e.message.slice(0, 120)); } }
  if (process.env.LNG === 'en') { const miss = new Set(); for (const p of [host, ...ph]) for (const m of await p.evaluate(() => [...(window.__i18nMissed || [])])) miss.add(m); console.log('untranslated', miss.size); for (const m of miss) console.log('  · ' + m); }
  console.log('errors', JSON.stringify(errs.slice(0, 12)));
  await br.close();
})().catch((e) => { console.error('E2E FAIL', e.message.slice(0, 400)); process.exit(1); });
