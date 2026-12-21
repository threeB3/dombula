# Dombula

Bir ekranda küre, herkesin telefonu kartı. Cloudflare Workers + Durable Objects üzerinde çalışır; her oda bir Durable Object'tir ve telefonlar odaya WebSocket ile bağlanır.

## Klasörler

- `src/game.js` — oyun motoru (saf mantık: kurallar, çekiliş, düello, takas, bitiş)
- `src/worker.js` — Worker ve `Room` Durable Object'i (bağlantılar, kalıcı durum, zamanlayıcı)
- `public/` — tarayıcı tarafı: `app.js` (ekranlar), `cage.js` (3D küre), `cards.js` (kart üretimi, sunucuyla ortak), `style.css`
- `test/sim.mjs` — yüzlerce rastgele tam oyunla motor testi
- `test/e2e.cjs` — gerçek tarayıcıda 1 tablet + 3 telefonla tam oyun

## Komutlar

```bash
npm install
npm test          # motor simülasyonu
npm run dev       # http://localhost:8787
npm run deploy    # Cloudflare'e yayınla (önce: npx wrangler login)
```

## Oyun modları

- **Hediyeli parti:** 5 sıra ödülü (1, 2, 3, 4, 5 sıra) + altın toplar. Numaralı paketleri kazanan kendi telefonundan seçer. Hırsız top, takas topu ve tahmin düellosu vardır.
- **Klasik tombala:** 1., 2. ve 3. tombala; özel toplar açılıp kapatılabilir. Ödül metinlerini ev sahibi yazar.

## Yayınlama (Cloudflare)

1. Cloudflare hesabında Workers & Pages > Create > Import a repository ile bu depoyu bağla.
2. Build command boş, deploy command `npx wrangler deploy`.
3. Alan adını Workers > Settings > Domains & Routes altından ekle.

Uygulama parayı tutmaz, toplamaz, dağıtmaz; yalnızca ev sahibinin yazdığı ödül metnini gösterir.
