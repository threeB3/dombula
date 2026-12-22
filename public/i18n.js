// Dil katmanı: arayüz Türkçe yazılır; İngilizce seçilince ekrandaki metinler burada çevrilir.
// Çeviri, ekrana düşen metin düğümleri üzerinde çalışır (tam eşleşme sözlüğü + kalıp kuralları).
const KEY = 'tg.lang';
let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
export const LANG = saved === 'en' || saved === 'tr' ? saved : ((navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en');
export function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); }

// ---------- tam eşleşmeler ----------
const E = {
  // genel
  'Oda kur': 'Create a room', 'Odaya katıl': 'Join a room', 'ODA KODU': 'ROOM CODE', 'Katıl': 'Join', 'Ana sayfa': 'Home', 'Vazgeç': 'Cancel', 'Geri': 'Back', 'Devam': 'Continue',
  'Evet': 'Yes', 'Hayır': 'No', 'Açık': 'On', 'Kapalı': 'Off', 'Menü': 'Menu', 'MENÜ': 'MENU', 'Kapat': 'Close', 'Gönder': 'Send', 'Bağlanıyor…': 'Connecting…',
  'Oda ile canlı bağlantı kuruluyor. Uzun sürerse sayfayı yenile ya da başka bir internet bağlantısı dene.': 'Connecting to the room. If it takes long, refresh the page or try another connection.',
  'Bağlantı koptu, yeniden deneniyor': 'Connection lost, retrying', 'Oda bulunamadı': 'Room not found', 'Oyun bitti': 'Game over',
  // ana sayfa
  'Kart yok, fiş yok. Bir ekranda küre döner, herkesin telefonu kartı olur.': 'No paper cards, no chips. One screen spins the cage, every phone is a card.',
  'Açık odana dön:': 'Back to your open room:',
  '1. Odayı kur': '1. Create the room', 'Tablette ya da televizyonda oyunu seç, kuralları belirle. Ekranda bir QR çıkar.': 'On a tablet or TV, pick the game and set the rules. A QR code appears.',
  '2. Herkes kartını seçer': '2. Everyone picks a card', "QR'ı okutan adını yazar, 100 karttan birini ve damgasını seçer. Uygulama indirmek yok.": 'Scan the QR, type your name, pick one of 100 cards and a stamp. No app to download.',
  '3. Çek, damgala, bağır': '3. Draw, stamp, shout', 'Toplar düşer, herkes kendi telefonunda damgalar. Tombalayı küre kontrol eder.': 'Balls drop, everyone stamps on their own phone. The cage checks every tombala.',
  'Sıkça Sorulan Sorular': 'Frequently Asked Questions',
  'Dombula ücretli mi? Uygulama para topluyor mu?': 'Is Dombula paid? Does the app collect money?',
  'Hayır. Dombula ücretsiz bir parti oyunudur. Uygulamada para yatırma, para toplama ya da bakiye yoktur. Masa kendi arasında bir ödül belirlediyse Dombula yalnızca kimin ne kadar kazandığını hesaplar; ödeme uygulamadan geçmez.': 'No. Dombula is a free party game. There are no deposits, no payments and no balances in the app. If the table sets a prize among themselves, Dombula only works out who won how much; no payment goes through the app.',
  'Telefonuma bir şey indirmem ya da hesap açmam gerekiyor mu?': 'Do I need to download anything or create an account?',
  'Hayır. QR kodu okutursun, adını yazarsın, kartını seçersin. Her şey tarayıcıda çalışır; üyelik ve indirme yok.': 'No. Scan the QR code, type your name, pick your card. Everything runs in the browser; no sign-up, no download.',
  'Bir oyunda aynı anda kaç kişi oynayabilir?': 'How many people can play at once?',
  '2 ile 25 kişi arasında. Bir ekran küre olur (tablet, bilgisayar ya da televizyon), herkes kendi telefonunu kart olarak kullanır.': 'Between 2 and 25. One screen is the cage (tablet, computer or TV) and everyone uses their own phone as a card.',
  'Çekilişin hilesiz olduğunu nereden bileceğiz?': 'How do we know the draw is fair?',
  'Topların sırası oyun başlarken sunucuda, kriptografik rastgele sayı üreticisiyle bir kez belirlenir ve hiçbir cihaza gönderilmez. Ev sahibi dahil kimse sıradaki topu göremez. 100 kartın hepsinde 25 sayı vardır; hangi kartı seçtiğin şansını değiştirmez.': 'The ball order is fixed once on the server when the game starts, using a cryptographic random generator, and is never sent to any device. Nobody, including the host, can see the next ball. All 100 cards have 25 numbers; which card you pick does not change your odds.',
  'Oyunda bağlantım koparsa veya sayfa yenilenirse biletim yanar mı?': 'What if I lose connection or refresh the page?',
  'Yanmaz. Kartın ve damgaların sunucuda durur. Aynı telefonda aynı tarayıcıyla sayfayı yeniden açınca kaldığın yerden devam edersin.': 'Nothing is lost. Your card and stamps are kept on the server. Reopen the page in the same browser on the same phone and you continue where you left off.',
  'Tombala nasıl ilan edilir?': 'How is a tombala called?',
  'Sırası dolan bağırır. Ev sahibi küre ekranında "Tombala kontrol"e basıp oyuncuyu seçer; küre kartı tarar ve ya "TOMBALA!" ya da "YALAN!" der. Oyun bitince herkesin telefonunda karnesi açılır.': 'Whoever completes a row shouts. The host taps "Check tombala" on the cage screen and picks the player; the cage scans the card and says either "TOMBALA!" or "LIAR!". When the game ends, everyone gets a scorecard on their phone.',
  // oda kodu
  'Küre ekranındaki 5 karakterli oda kodunu yaz.': 'Type the 5-character room code from the cage screen.', 'Oda kodu 5 karakter.': 'The room code has 5 characters.',
  // kurulum
  'Hangi oyun?': 'Which game?', 'Hediyeli parti': 'Gift party', 'Klasik tombala': 'Classic tombala',
  'Numaralı paketler, altın top, hırsız top, takas ve düello. 1, 2, 3, 4 ve 5 sırayı ilk dolduran birer paket seçer.': 'Numbered gifts, golden ball, thief ball, swap and duels. The first to complete 1, 2, 3, 4 and 5 rows each pick a gift.',
  '1., 2. ve 3. tombala. Ödülleri sen yazarsın; özel topları istersen açarsın.': '1st, 2nd and 3rd tombala. You write the prizes; turn on special balls if you like.',
  'Paket sayısı': 'Number of gifts', "Paketlerin üstüne 1'den başlayarak numara yaz.": 'Write numbers on the gifts, starting from 1.',
  'Altın top': 'Golden ball', 'Hırsız top': 'Thief ball', 'Takas topu': 'Swap ball',
  'Paket sayısından 5 tombala ödülü çıkınca kalan. Sayı kimin kartındaysa paket kazanır.': 'Gifts left after the 5 tombala prizes. Whoever has the number wins a gift.',
  "Kapalı. Açmak için paket sayısını 5'in üstüne çıkar.": 'Off. Raise the number of gifts above 5 to turn it on.',
  'Sayı kimdeyse başkasının paketini çalar. Adet, toplam çalma sayısıdır.': "Whoever has the number steals someone else's gift. The count is the total number of steals.",
  'Kartlar oyuncular arasında damgalarıyla karışır.': 'Cards are shuffled between players, stamps included.',
  'Herhangi bir para ödülü olacak mı?': 'Will there be a cash prize?', 'Para ödülü koyup tombala kartları için aranızda ücret toplayacak mısınız?': 'Will you put up a cash prize and collect a fee per card among yourselves?',
  'Kart başı ücret': 'Fee per card', 'Herkes bir kartla oynar. Havuz, ücret ile oyuncu sayısının çarpımıdır.': 'Everyone plays one card. The pool is the fee times the number of players.',
  'Para birimi': 'Currency', 'Paylar': 'Shares',
  '1. Tombala ödülü': '1st Tombala prize', '2. Tombala ödülü': '2nd Tombala prize', '3. Tombala ödülü': '3rd Tombala prize', 'Altın top ödülü': 'Golden ball prize',
  'Kartında 1 sırayı ilk dolduran. Ne yazarsan o görünür.': 'First to complete 1 row. Whatever you type is shown.', 'Kartında 3 sırayı ilk dolduran. Ne yazarsan o görünür.': 'First to complete 3 rows. Whatever you type is shown.',
  'Kartın 5 sırasını da dolduran. Ne yazarsan o görünür.': 'Whoever completes all 5 rows. Whatever you type is shown.', 'Ne yazarsan o görünür.': 'Whatever you type is shown.',
  'Örn. çikolata': 'e.g. chocolate', 'Örn. bulaşık yok': 'e.g. no dishes', 'Örn. büyük ödül': 'e.g. grand prize', 'Örn. sürpriz': 'e.g. surprise',
  'Sayı kimin kartındaysa havuzdan pay alır. Tutarı sistem hesaplar.': 'Whoever has the number takes a share of the pool. The amount is calculated automatically.',
  'Sayı kimin kartındaysa altın top ödülünü alır. Her top ayrı bir ödüldür.': 'Whoever has the number wins the golden ball prize. Each ball is a separate prize.',
  'Sayı kimdeyse başkasının kazandığı bir tombala ödülünün yarısını alır. Adet, toplam çalma sayısıdır.': "Whoever has the number takes half of a tombala prize someone else won. The count is the total number of steals.",
  'Sayı kimdeyse başkasının kazandığı ödülü alır. Adet, toplam çalma sayısıdır.': 'Whoever has the number takes a prize someone else won. The count is the total number of steals.',
  'Odayı kurunca kurallar kilitlenir. 2 ila 25 kişi oynar.': 'Rules are locked once the room is created. 2 to 25 players.', 'Odayı kur': 'Create room',
  'Oda kurulamadı.': 'Could not create the room.', 'Oda kurulamadı. İnternetini kontrol et.': 'Could not create the room. Check your connection.',
  // lobi
  'Telefonla okut, adını yaz, kartını seç': 'Scan with your phone, type your name, pick your card', 'QR çizilemedi. Oda kodunu kullanın.': 'Could not draw the QR. Use the room code.',
  'Oyunu başlat': 'Start game', 'Başlamak için en az 2 oyuncu gerekli.': 'At least 2 players are needed to start.', 'Herkes hazır olunca başlatabilirsin.': 'You can start once everyone is ready.',
  'Henüz kimse katılmadı. QR okutulunca burada görünürler.': 'Nobody has joined yet. Players appear here once they scan the QR.', 'Emin misin? Kartlar kilitlenir': 'Sure? Cards will be locked',
  'hazır': 'ready', 'kart seçiyor': 'picking a card', 'kuralları okuyor': 'reading the rules',
  // oyuncu: isim, kart, damga, kurallar
  'Adın ne?': "What's your name?", 'Adın': 'Your name', 'Bir ad yaz.': 'Type a name.',
  'Kartını seç': 'Pick your card', 'Yana kaydır ya da rastgele çek. Bütün kartların şansı aynı.': 'Swipe or pick at random. Every card has the same odds.', 'Kartlar': 'Cards',
  'Önceki kart': 'Previous card', 'Sonraki kart': 'Next card', 'Boşta': 'Free', 'Alındı': 'Taken', 'Rastgele': 'Random', 'Bu kartı seç': 'Pick this card',
  'Damganı seç': 'Pick your stamp', 'Çıkan sayılara bu damgayı basacaksın.': 'You will stamp drawn numbers with this.', 'Şekil': 'Shape', 'Renk': 'Colour', 'Oto': 'Auto',
  'Kendi damgan: harf ya da emoji': 'Your own stamp: a letter or emoji', 'Kartın ve damgan oyun boyunca değişmez.': 'Your card and stamp stay the same for the whole game.', 'Kartın kendi damga rengi': "The card's own stamp colour",
  'Oyun kuralları': 'Game rules', 'Oyun': 'The game', '1–90 arası toplar çekilir. Kartında olan sayıya dokunup damganı basarsın. Sayıları kimse sesli okumaz, küreyi izle.': 'Balls from 1 to 90 are drawn. Tap a number on your card to stamp it. Nobody reads numbers aloud, so watch the cage.',
  'Ödüller': 'Prizes', 'Paketler': 'Gifts', 'Ödül havuzu': 'Prize pool', 'Düello': 'Duel', 'Paket seçimi': 'Picking a gift', 'Bitiş': 'The end',
  'Kartlar oyuncular arasında damgalarıyla birlikte karışır. Damganın şekli sende kalır.': 'Cards are shuffled between players together with their stamps. Your stamp shape stays with you.',
  'Özel topun sayısı birden fazla kişideyse bir tahmin sorusu gelir. 30 saniyede bir sayı yazarsın, doğru cevaba en yakın olan kazanır, eşitlikte yeni soru gelir.': 'If more than one player has the special ball number, a guessing question comes up. You type a number within 30 seconds; the closest to the right answer wins, and a tie means a new question.',
  'Kazanınca paketini kendi telefonundan seçersin.': 'When you win, you pick your gift on your own phone.', '1. tombaladan sonra küreye girer. Sayı kimin kartındaysa bir paket kazanır.': 'Enters the cage after the 1st tombala. Whoever has the number wins a gift.',
  'Okudum, kabul ediyorum': 'I have read and accept', 'Kartıma geç': 'Go to my card',
  // küre ekranı
  'TOP ÇEK': 'DRAW', 'DÖNÜYOR...': 'SPINNING...', 'Tombala kontrol': 'Check tombala', 'Ses açık': 'Sound on', 'Ses kapalı': 'Sound off', 'Şu anki hedef:': 'Current target:', 'Oyuncular': 'Players', 'Çıkan sayılar': 'Drawn numbers',
  'Ödül yok': 'No prize', 'Hepsi dağıldı': 'All given out', 'KİM BAĞIRDI?': 'WHO SHOUTED?', 'Oyuna dön': 'Back to game', 'Oyunu bitir': 'End game', 'Emin misin? Bitir': 'Sure? End it', 'Yeni oyun': 'New game',
  'Sırası dolan bağırsın, Tombala kontrol ile doğrula.': 'Whoever completes it shouts; confirm with Check tombala.', 'Küre boş. Kalan ödüller için Tombala kontrol yap.': 'The cage is empty. Use Check tombala for the remaining prizes.',
  'Tombalalar verildi': 'All tombalas awarded', 'Kalan paketler altın toplarda. Çekmeye devam.': 'The remaining gifts are in the golden balls. Keep drawing.', 'Kürede altın top var. Çekmeye devam.': 'There are golden balls in the cage. Keep drawing.',
  'Özel toplar küreye düştü!': 'Special balls have entered the cage!', 'Sayı kimin kartındaysa paket kazanır.': 'Whoever has the number wins a gift.', 'Sayı kimin kartındaysa altın top ödülünü alır.': 'Whoever has the number wins the golden ball prize.',
  'Bu sayı kimsede yok. Top küreye geri saklandı.': 'Nobody has this number. The ball hid back in the cage.', 'Sayı kimdeyse başkasının paketini çalar.': "Whoever has the number steals someone else's gift.",
  'Sayı kimdeyse bir tombala ödülünün yarısını alır.': 'Whoever has the number takes half of a tombala prize.', 'Sayı kimdeyse başkasının ödülünü alır.': "Whoever has the number takes someone else's prize.",
  'Çalacak ödül bulamadı...': 'Found nothing to steal...', 'Küreye geri atladı, başka bir sayıya saklandı.': 'It jumped back into the cage and hid behind another number.', 'Saklanacak yer bulamadı, kayboldu.': 'It found nowhere to hide and vanished.',
  'Kartlar damgalarıyla birlikte el değiştirdi:': 'Cards changed hands, stamps included:', 'Kazanan kendi telefonundan seçecek.': 'The winner picks on their own phone.', 'Onun yerine aşağıdan seç.': 'Pick below instead.',
  'Soru geliyor. Telefonlara bakın.': 'Question coming. Look at your phones.', 'En yakın tahmin kazanır. Eşitlikte yeni soru gelir.': 'The closest guess wins. A tie means a new question.',
  'ALTIN TOP DÜELLOSU': 'GOLDEN BALL DUEL', 'HIRSIZ TOP DÜELLOSU': 'THIEF BALL DUEL', 'KALAN PAKET DÜELLOSU': 'LEFTOVER GIFT DUEL', 'DÜELLO SONUCU': 'DUEL RESULT', 'DÜELLO!': 'DUEL!', 'DÜELLO': 'DUEL',
  'Doğru cevap': 'Right answer', 'Cevap yok': 'No answer', 'Eşitlik. Yeni soru geliyor.': 'A tie. New question coming.', 'Şimdi telefonundan paketini seçecek.': 'Now picking a gift on their phone.',
  'YALAN!': 'LIAR!', 'PAKETLERİ AÇIN!': 'OPEN THE GIFTS!', 'OYUN BİTTİ': 'GAME OVER', 'Bütün ödüller sahibini buldu.': 'Every prize has found its owner.', 'Ödemeyi masa kendi arasında yapar.': 'The table settles payment among themselves.',
  'Kart sayfasını kapatan bu QR ile geri döner. Oda kodu:': 'Anyone who closed their card page can return with this QR. Room code:',
  'Bu oda başka bir cihazda kuruldu': 'This room was created on another device', 'Ev sahibi oturumu geçersiz': 'Host session is not valid', 'Bu tarayıcıdaki ev sahibi anahtarı bu odayla eşleşmiyor.': "The host key in this browser doesn't match this room.",
  // telefon: oyun
  'İzliyorsun': 'Watching', 'Sen izliyorsun.': 'You are watching.', 'Soru geliyor, hazır ol.': 'Question coming, get ready.', 'Tahmin': 'Guess', 'Tahminin gönderildi': 'Your guess was sent', 'Bir sayı yaz.': 'Type a number.',
  'Birazdan kartına dönülecek.': 'Back to your card in a moment.', 'Birazdan paketini seçeceksin.': 'You will pick your gift in a moment.',
  'PAKETİNİ SEÇ!': 'PICK YOUR GIFT!', 'PAKET ÇAL!': 'STEAL A GIFT!', 'ÖDÜL AL!': 'TAKE A PRIZE!', 'YARISINI AL!': 'TAKE HALF!',
  'Sahipsiz paketlerden birine dokun. İçinde ne olduğunu bilmiyorsun.': "Tap one of the unclaimed gifts. You don't know what's inside.", 'Başkasının paketlerinden birine dokun.': "Tap one of someone else's gifts.",
  'Başkasının kazandığı ödüllerden birine dokun.': 'Tap one of the prizes someone else won.', 'Bir tombala ödülüne dokun; yarısı senin olur.': 'Tap a tombala prize; half of it becomes yours.',
  // karne
  'OYUN KARNESİ': 'SCORECARD', 'Bu gecenin unvanı': "Tonight's title", 'Hikâyende paylaş': 'Share to your story', 'Kendi odanı kur': 'Create your own room', 'Bu sefer ödül çıkmadı. Bir dahaki tura.': 'No prize this time. Next round.',
  'Görsel hazırlanamadı. Ekran görüntüsü alıp paylaşabilirsin.': 'Could not prepare the image. You can take a screenshot and share it.', "Görsel indirildi. Instagram'da hikâyene galeriden ekleyebilirsin.": 'Image downloaded. Add it to your Instagram story from your gallery.',
  "Sen de odanı kur, QR'ı okut.": 'Create your own room, scan the QR.', 'ödül': 'prizes', 'tombala': 'tombalas', 'düello': 'duels',
  'Yılbaşı Şampiyonu': 'New Year Champion', 'Düello Fatihi': 'Duel Conqueror', 'Gözü Pakette': 'Eyes on the Prize', 'Yalancı Alarm': 'False Alarm', 'Son Taş Bükücü': 'Last Ball Bender', 'Hediye Avcısı': 'Gift Hunter',
  'Kıl Payı Kaçıran': 'Missed by a Hair', 'Gecenin Bahtsızı': "Tonight's Unluckiest", 'Işık Hızında Parmak': 'Lightning Finger', 'Kör Nişancı': 'Blind Shooter', 'Sessiz Fırtına': 'Silent Storm', 'Koltuk Hakemi': 'Armchair Referee', 'Taş Paratoneri': 'Ball Magnet',
  'Son tombalayı o yaptı ve salonu ayağa kaldırdı.': 'Made the last tombala and brought the room to its feet.',
  // sunucu hataları
  'Bu isim odada kullanılıyor. Başka bir isim dene.': 'That name is taken in this room. Try another.', 'Oyun başladı; odaya katılım kapalı.': 'The game has started; the room is closed.', 'Oyun başladı; kartlar kilitlendi.': 'The game has started; cards are locked.',
  'Kart numarası geçersiz.': 'Invalid card number.', 'Bu kart az önce alındı. Başka bir kart seç.': 'That card was just taken. Pick another.', 'Kartın kilitlendi.': 'Your card is locked.', 'Önce bir kart seç.': 'Pick a card first.',
  'Oyuncu bulunamadı.': 'Player not found.', 'Oyun başladıktan sonra oyuncu çıkarılamaz.': 'Players cannot be removed after the game starts.', 'Oyun zaten başladı.': 'The game has already started.', 'Herkes hazır olmadan oyun başlayamaz.': 'The game cannot start until everyone is ready.',
  'Oyun şu an aktif değil.': 'The game is not active right now.', 'Önce mevcut ödül işlemi tamamlansın.': 'Finish the current prize step first.', 'Top gelmeden kontrol yapılamaz.': 'Cannot check before the ball arrives.', 'Önce bir top çek.': 'Draw a ball first.',
  'Sıra ödüllerinin hepsi verildi.': 'All row prizes have been awarded.', 'Önce bir top daha çek.': 'Draw another ball first.', 'Oyuncu kartı bulunamadı.': "Player's card not found.", 'Kürede top kalmadı.': 'No balls left in the cage.',
  'Önceki top daha gelmedi.': "The previous ball hasn't arrived yet.", 'Düello bitmeden yeni top çekilemez.': 'Cannot draw until the duel ends.', 'Önce kazanan paketini seçsin.': 'Let the winner pick a gift first.',
  'Seçilecek bir ödül yok.': 'There is no prize to pick.', 'Bu seçim sana ait değil.': 'This choice is not yours.', 'Bu paket alınmış.': 'That gift is taken.', 'Başkasına ait bir ödül seç.': "Pick a prize that belongs to someone else.",
  'Aktif düello yok.': 'No active duel.', 'Bu düelloda cevap veremezsin.': 'You cannot answer in this duel.', 'Soru henüz başlamadı.': "The question hasn't started yet.", 'Süre doldu.': "Time's up.", 'Cevabın zaten alındı.': 'Your answer is already in.', 'Oyun zaten bitti.': 'The game is already over.',
};

// ---------- düello soruları ----------
const Q = {
  "Ay'ın Dünya'ya ortalama uzaklığı kaç km'dir?": 'What is the average distance from the Moon to the Earth, in km?', 'İlk benzinli otomobil (Benz Patent-Motorwagen) hangi yıl patent aldı?': 'In what year was the first petrol car (Benz Patent-Motorwagen) patented?',
  'Everest Dağı kaç metre yüksekliğindedir?': 'How many metres high is Mount Everest?', 'İstanbul hangi yıl fethedildi?': 'In what year was Constantinople conquered?', '365 günlük bir yılda kaç saniye vardır?': 'How many seconds are there in a 365-day year?',
  'Işık boşlukta saniyede kaç km yol alır?': 'How many km does light travel per second in a vacuum?', 'Yetişkin bir insanın vücudunda kaç kemik vardır?': 'How many bones are in an adult human body?', 'Eyfel Kulesi hangi yıl açıldı?': 'In what year did the Eiffel Tower open?',
  'Titanik hangi yıl battı?': 'In what year did the Titanic sink?', 'İlk iPhone hangi yıl satışa çıktı?': 'In what year did the first iPhone go on sale?', "İnsan Ay'a ilk kez hangi yıl ayak bastı?": 'In what year did humans first walk on the Moon?',
  'Bir maraton kaç metredir?': 'How many metres is a marathon?', "Dünya'nın ekvator çevresi kaç km'dir?": "What is the Earth's circumference at the equator, in km?", 'Bir piyanoda kaç tuş vardır?': 'How many keys does a piano have?',
  "Güneş'in yüzey sıcaklığı yaklaşık kaç °C'dir?": "About how many °C is the Sun's surface temperature?", "Dünya'nın Güneş'e ortalama uzaklığı kaç milyon km'dir?": 'What is the average distance from the Earth to the Sun, in million km?',
  "Mariana Çukuru'nun en derin noktası kaç metredir?": 'How many metres deep is the deepest point of the Mariana Trench?', 'Burj Khalifa kaç metre yüksekliğindedir?': 'How many metres tall is the Burj Khalifa?', 'Eyfel Kulesi kaç metre yüksekliğindedir?': 'How many metres tall is the Eiffel Tower?',
  'Boğaziçi Köprüsü hangi yıl açıldı?': 'In what year did the Bosphorus Bridge open?', "Kıbrıs adasının yüzölçümü kaç km²'dir?": 'What is the area of the island of Cyprus, in km²?', 'İlk modern Olimpiyat Oyunları hangi yıl yapıldı?': 'In what year were the first modern Olympic Games held?',
  'Berlin Duvarı hangi yıl yıkıldı?': 'In what year did the Berlin Wall fall?', "Kolomb Amerika'ya hangi yıl ulaştı?": 'In what year did Columbus reach the Americas?', 'Graham Bell telefonun patentini hangi yıl aldı?': 'In what year did Graham Bell patent the telephone?',
  'Wright kardeşler ilk motorlu uçuşu hangi yıl yaptı?': 'In what year did the Wright brothers make the first powered flight?', 'Fransız Devrimi hangi yıl başladı?': 'In what year did the French Revolution begin?', 'Atatürk hangi yıl doğdu?': 'In what year was Atatürk born?',
  'Periyodik tabloda kaç element vardır?': 'How many elements are in the periodic table?', 'Ses havada saniyede yaklaşık kaç metre yol alır?': 'About how many metres per second does sound travel in air?', 'Dünya yaklaşık kaç milyon yaşındadır?': 'About how many million years old is the Earth?',
  'Dinozorların nesli yaklaşık kaç milyon yıl önce tükendi?': 'About how many million years ago did the dinosaurs go extinct?', 'Bir günde kaç dakika vardır?': 'How many minutes are there in a day?', 'Bir mil kaç metredir?': 'How many metres is a mile?',
  'Basketbol potası yerden kaç cm yüksektedir?': 'How many cm above the floor is a basketball hoop?', "Bir futbol kalesinin genişliği kaç cm'dir?": 'How many cm wide is a football goal?', 'İlk FIFA Dünya Kupası hangi yıl düzenlendi?': 'In what year was the first FIFA World Cup held?',
  "Galatasaray UEFA Kupası'nı hangi yıl kazandı?": 'In what year did Galatasaray win the UEFA Cup?', 'Google hangi yıl kuruldu?': 'In what year was Google founded?', 'YouTube hangi yıl kuruldu?': 'In what year was YouTube founded?', 'Instagram hangi yıl yayına girdi?': 'In what year did Instagram launch?',
  'Kilimanjaro Dağı kaç metre yüksekliğindedir?': 'How many metres high is Mount Kilimanjaro?', 'Ağrı Dağı kaç metre yüksekliğindedir?': 'How many metres high is Mount Ararat?', "Türkiye'nin yüzölçümü kaç km²'dir?": 'What is the area of Türkiye, in km²?',
  'Çernobil nükleer kazası hangi yıl oldu?': 'In what year did the Chernobyl nuclear accident happen?', 'Sovyetler Birliği hangi yıl dağıldı?': 'In what year did the Soviet Union dissolve?', 'İlk Harry Potter kitabı hangi yıl yayımlandı?': 'In what year was the first Harry Potter book published?',
  "Dünya'nın ekvator çapı kaç km'dir?": "What is the Earth's diameter at the equator, in km?", 'Malazgirt Meydan Muharebesi hangi yıl yapıldı?': 'In what year was the Battle of Manzikert fought?', 'Osmanlı Devleti hangi yıl kuruldu?': 'In what year was the Ottoman state founded?',
};
Object.assign(E, Q);

// ---------- kalıplar: sırayla uygulanır ----------
const P = [
  [/^Oda (\w{5}) · Top (\d+) \/ 90$/, 'Room $1 · Ball $2 / 90'], [/Hedef (\d+) dolu sıra, sende (\d+)\./, 'Target: $1 full row(s), you have $2.'],
  [/^Oda (\w{5}) · (.+) · Kart #(\d+)$/i, 'Room $1 · $2 · Card #$3'], [/^Oda (\w{5}) · (.+)$/i, 'Room $1 · $2'], [/^Oda (\w{5})$/i, 'Room $1'],
  [/^Kart #(\d+) ile oyna$/, 'Play with card #$1'], [/^Kart #(\d+)$/, 'Card #$1'], [/^Kart #(\d+) · /, 'Card #$1 · '], [/^Adım (\d) \/ 2$/, 'Step $1 / 2'], [/^Damga (.+)$/, 'Stamp $1'], [/^Damga rengi (.+)$/, 'Stamp colour $1'],
  [/^(.+) artır$/, (m, a) => 'More: ' + tr(a)], [/^(.+) azalt$/, (m, a) => 'Less: ' + tr(a)], [/^(.+) oyuncusunu çıkar$/, 'Remove $1'],
  [/^(\w{5}) kodlu bir oda yok\. Kodu küre ekranından kontrol et\.$/, 'There is no room with code $1. Check the code on the cage screen.'],
  [/^(\w{5}) için ev sahibi bu tarayıcı değil\. Oyuncu olarak katılmak için oda kodunu kullan\.$/, 'This browser is not the host of $1. Use the room code to join as a player.'],
  [/^Bu oda dolu\. En fazla (\d+) kişi oynayabilir\.$/, 'This room is full. At most $1 people can play.'],
  [/^QR açılmazsa: $/, "If the QR won't open, go to "], [/^ adresine girip bu kodu yazın\.$/, ' and type this code.'],
  [/^Kurallar kilitli: /, 'Rules locked: '], [/^Havuz şu an: (\d+) oyuncu × ([\d.]+) = $/, 'Pool right now: $1 players × $2 = '], [/^Havuz: ([\d.]+) (\S+)\./, 'Pool: $1 $2.'],
  [/Sahibi çıkmayan ([\d.]+) (\S+) 3\. tombalayı yapana eklendi\./, 'The unclaimed $1 $2 went to whoever made the 3rd tombala.'], [/Dağıtılmayan: ([\d.]+) (\S+)\./, 'Not given out: $1 $2.'], [/Ödemeyi masa kendi arasında yapar\./, 'The table settles payment among themselves.'],
  [/^Oyun bitirildi\. (\d+) ödülden (\d+) tanesi dağıtıldı\.$/, 'Game ended. $2 of $1 prizes were given out.'],
  [/^(\d+)\. tombala: kartında (\d+) sırayı ilk dolduran$/, 'Tombala $1: first to complete $2 row(s)'], [/^ (\d+)\. tombalayı yaptı\.$/, ' made tombala $1.'], [/^(\d+)\. TOMBALA!$/, 'TOMBALA $1!'],
  [/^(\d+) dolu sıra$/, '$1 full row(s)'], [/(\d+)\. tombalayı yaptı\.( Şimdi telefonundan paketini seçecek\.)?/, (m, a, b) => `made tombala ${a}.${b ? ' Now picking a gift on their phone.' : ''}`],
  [/ telefonundan (çalacağı paketi|alacağı ödülü|paketini) seçiyor$/, (m, a) => ` is picking ${a === 'paketini' ? 'a gift' : a === 'çalacağı paketi' ? 'a gift to steal' : 'a prize to take'} on their phone`],
  [/^\(daha yakın\)$/, '(closer)'], [/^\(kura\)$/, '(by lot)'], [/^Kartlar damgalarıyla birlikte el değiştirdi: /, 'Cards changed hands, stamps included: '], [/^Hırsız kaçtı!$/, 'The thief got away!'],
  [/^Altın top (\d+)/, 'Golden ball $1'],
  [/^ALTIN TOP: (\d+)$/, 'GOLDEN BALL: $1'], [/^HIRSIZ TOP: (\d+)$/, 'THIEF BALL: $1'], [/^TAKAS TOPU: (\d+)$/, 'SWAP BALL: $1'], [/^Kürede: /, 'In the cage: '],
  [/^ telefonundan (çalacağı paketi|alacağı ödülü|paketini) seçiyor$/, (m, a) => ` is picking ${a === 'paketini' ? 'a gift' : a === 'çalacağı paketi' ? 'a gift to steal' : 'a prize to take'} on their phone`],
  [/^(\d+) sn içinde seçmezse sen seçebilirsin\.$/, 'If they do not pick within $1 s, you can.'], [/^ seçmedi$/, " didn't pick"], [/^(\d+) sn$/, '$1 s'],
  [/^(\d+) ödül dağıtılmadı\. Yine de bitir\?$/, '$1 prizes not given out. End anyway?'], [/^(\d+) tanesi bekliyor$/, '$1 waiting'],
  [/^Yalancı tombala! (\d+) sayın eksik\. Otur yerine\./, 'Fake tombala! You are $1 short. Sit back down.'], [/^Heyecan güzel ama (\d+) sayı daha lazım\./, 'Love the energy, but you need $1 more.'],
  [/^Küre seni duydu, güldü geçti\. Eksik: (\d+)\./, 'The cage heard you and laughed. Missing: $1.'], [/^Hakem kararı: devam\. (\d+) sayı eksik\./, 'Referee says play on. $1 missing.'], [/^Gözlük mü lazım\? (\d+) sayı daha çıkmadı\./, 'Need glasses? $1 of your numbers are not out yet.'],
  [/^(\d+) dolu sıra, sende (\d+)\.?/, 'Needs $1 full row(s), you have $2.'],
  [/^Kazanan: (.+) \(daha yakın\)$/, 'Winner: $1 (closer)'], [/^Kazanan: (.+) \(kura\)$/, 'Winner: $1 (by lot)'], [/^Kazanan: (.+)$/, 'Winner: $1'],
  [/^Takas! Yeni kartın #(\d+)$/, 'Swap! Your new card is #$1'], [/Paket (\d+)/g, 'Gift $1'], [/^Ödüllerin: /, 'Your prizes: '], [/^Kazancın: /, 'Your winnings: '],
  // kurallar ekranı (parça parça metinler)
  [/^Bu odada $/, 'This room has '], [/^(\d+) paket$/, '$1 gifts'],
  [/^ var\. 5'i tombala ödülü: kartında 1 sırayı ilk dolduran 1\. tombalayı yapar, sonra sırayla 2, 3, 4 ve 5 sıra\. Sıran dolunca bağır; ev sahibi kontrol eder\. Yanlış bağırırsan "YALAN!"\. Her topta en fazla bir tombala verilir\.$/, '. Five are tombala prizes: the first to complete 1 row makes the 1st tombala, then 2, 3, 4 and 5 rows in turn. Shout when your row is done; the host checks. Shout wrongly and it says "LIAR!". At most one tombala per ball.'],
  [/^Kartında 1 sırayı ilk dolduran 1\. tombalayı yapar ve $/, 'The first to complete 1 row makes the 1st tombala and wins '], [/^ ödülünü alır\. 3 sırayı ilk dolduran $/, '. The first to complete 3 rows wins '], [/^, 5 sırayı da dolduran $/, ', and whoever completes all 5 rows wins '],
  [/^ ödülünü alır\. Sıran dolunca bağır; ev sahibi kontrol eder\. Yanlış bağırırsan "YALAN!"\.$/, '. Shout when your row is done; the host checks. Shout wrongly and it says "LIAR!".'],
  [/^Kart başı $/, 'Fee per card: '], [/^\. Havuz, bu ücret ile oyuncu sayısının çarpımıdır\. Paylar: 1\. tombala \(1 sıra\) %([\d,]+), 2\. tombala \(3 sıra\) %([\d,]+), 3\. tombala \(5 sıra\) %([\d,]+)\. Sıran dolunca bağır; ev sahibi kontrol eder\. Yanlış bağırırsan "YALAN!"\. Dombula parayı toplamaz ve tutmaz; ödemeyi masa kendi arasında yapar\.$/, '. The pool is this fee times the number of players. Shares: 1st tombala (1 row) $1%, 2nd tombala (3 rows) $2%, 3rd tombala (5 rows) $3%. Shout when your row is done; the host checks. Shout wrongly and it says "LIAR!". Dombula does not collect or hold money; the table settles payment among themselves.'],
  [/^Altın top \((\d+) adet\)$/, 'Golden ball (×$1)'], [/^Hırsız top \((\d+) adet\)$/, 'Thief ball (×$1)'], [/^Takas topu \((\d+) adet\)$/, 'Swap ball (×$1)'],
  [/^1\. tombaladan sonra küreye girer\. Sayı kimin kartındaysa havuzdan %([\d,]+) pay alır\.$/, 'Enters the cage after the 1st tombala. Whoever has the number takes $1% of the pool.'], [/^1\. tombaladan sonra küreye girer\. Sayı kimin kartındaysa $/, 'Enters the cage after the 1st tombala. Whoever has the number wins '], [/^ kazanır\.$/, '.'],
  [/^Sayı kimin kartındaysa başka birinin (paketini çalar|kazandığı tombala ödülünün yarısını alır|kazandığı ödülü alır)\. Alacak bir şey yoksa top küreye geri döner\.$/, (m, a) => `Whoever has the number ${a === 'paketini çalar' ? "steals someone else's gift" : a.includes('yarısını') ? 'takes half of a tombala prize someone else won' : 'takes a prize someone else won'}. If there is nothing to take, the ball goes back into the cage.`],
  [/^(\d+) paketin hepsi sahibini bulunca oyun biter\.$/, 'The game ends when all $1 gifts have an owner.'],
  // kurulum: paylar kutusu
  [/^ 1\. Tombala %([\d,]+) · 2\. Tombala %([\d,]+) · 3\. Tombala %([\d,]+)( · her altın top %([\d,]+))?$/, (m, a, b, c, d, e) => ` 1st Tombala ${a}% · 2nd Tombala ${b}% · 3rd Tombala ${c}%${d ? ` · each golden ball ${e}%` : ''}`],
  [/^Örnek: 6 kişi oynarsa havuz ([\d.]+) (\S+) olur\. Tutarlar en yakın 5'e yuvarlanır\. Dombula parayı toplamaz ve tutmaz; yalnızca kimin ne kadar kazandığını hesaplar\.$/, 'Example: with 6 players the pool is $1 $2. Amounts are rounded to the nearest 5. Dombula does not collect or hold money; it only works out who won how much.'],
  // karne cümleleri
  [/^Geceyi (\d+) ödülle kapattı\. Masanın geri kalanı alkışlamakla yetindi\.$/, 'Closed the night with $1 prizes. The rest of the table could only applaud.'], [/^Girdiği (\d+) düellonun (\d+) tanesini kazandı\. Karşısına çıkana acımadı\.$/, 'Won $2 of $1 duels. No mercy for anyone.'],
  [/^(\d+) ödülü sahibinin elinden aldı\. Kimse ona bir şey emanet etmesin\.$/, "Took $1 prize(s) out of someone's hands. Don't trust them with anything."], [/^(\d+) tombala ödülünün yarısını kaptı\. Kimse ona bir şey emanet etmesin\.$/, "Grabbed half of $1 tombala prize(s). Don't trust them with anything."],
  [/^(\d+) kez boşuna "Tombala!" diye bağırdı\. Küre hâlâ gülüyor\.$/, 'Shouted "Tombala!" for nothing $1 time(s). The cage is still laughing.'], [/^Altın top (\d+) kez onun kartına düştü\.$/, 'The golden ball landed on their card $1 time(s).'],
  [/^(\d+) kez tek sayıyla kaldı, tombalayı başkası yaptı\.$/, 'One number short $1 time(s) while someone else made the tombala.'], [/^(\d+) ödülü elinden alındı\. Şansını seneye sakladı\.$/, 'Had $1 prize(s) taken away. Saving the luck for next year.'],
  [/^Ödülünün yarısı (\d+) kez elinden alındı\. Şansını seneye sakladı\.$/, 'Lost half a prize $1 time(s). Saving the luck for next year.'], [/^(\d+) top çıktı, ödül ona uğramadı\. Bütün şansını seneye sakladı\.$/, '$1 balls drawn and not one prize. Saving all the luck for next year.'],
  [/^Çıkan sayıyı ortalama ([\d,]+) saniyede damgaladı\.$/, 'Stamped drawn numbers in $1 seconds on average.'], [/^(\d+) düelloda tahmini tutmadı\. Soru gelince gözlerini kapatıyor olabilir\.$/, 'Guessed wrong in $1 duel(s). Possibly closes their eyes when the question comes.'],
  [/^Hiç boşa bağırmadı, (\d+) ödülü sessizce topladı\.$/, 'Never shouted in vain; quietly collected $1 prize(s).'], [/^(\d+) düellonun hiçbirine girmedi, hepsini koltuğundan izledi\.$/, 'Entered none of the $1 duels and watched them all from the armchair.'],
  [/^Kartındaki 25 sayının (\d+) tanesi çıktı\. Toplar onu buldu\.$/, '$1 of the 25 numbers on their card came up. The balls found them.'],
  // kural satırı ve küçük parçalar
  [/Hediyeli parti/g, 'Gift party'], [/Klasik tombala/g, 'Classic tombala'], [/(\d+) paket\b/g, '$1 gifts'], [/kart başı/g, 'per card'], [/(\d+) altın/g, '$1 golden'], [/(\d+) hırsız/g, '$1 thief'], [/(\d+) takas/g, '$1 swap'], [/ topu$/, ' balls'],
  [/^milyon km$/, 'million km'], [/^milyon yıl$/, 'million years'], [/^sn$/, 's'], [/^dk$/, 'min'], [/ oyuncu$/, ' players'],
];

// Metin düğümleri kırpılarak eşlenir: kalıpların baştaki ve sondaki boşlukları burada atılır.
const PT = P.map(([re, rep]) => {
  const lead = re.source.startsWith('^ ') && !re.source.startsWith('^ ?'), tail = re.source.endsWith(' $');
  const fix = (x) => { if (lead) x = x.replace(/^ +/, ''); if (tail) x = x.replace(/ +$/, ''); return x; };
  return [new RegExp(re.source.replace(lead ? /^\^ / : /^(?!)/, '^').replace(tail ? / \$$/ : /^(?!)/, '$'), re.flags), typeof rep === 'string' ? fix(rep) : (...a) => fix(rep(...a))];
});
const missed = new Set();
export function tr(s) {
  if (LANG !== 'en' || !s) return s;
  const k = s.trim(); if (!k) return s;
  let out = E[k];
  if (out === undefined) { out = k; for (const [re, rep] of PT) out = out.replace(re, rep); if (out === k) { if (/[çğıöşüÇĞİÖŞÜ]/.test(k) && k.includes(' ')) missed.add(k); return s; } }
  return s.replace(k, () => out);
}
if (typeof window !== 'undefined') window.__i18nMissed = missed;

function walk(n) {
  if (n.nodeType === 3) { const t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; return; }
  if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'CANVAS') return;
  for (const a of ['placeholder', 'aria-label', 'title']) if (n.hasAttribute(a)) { const v = n.getAttribute(a), t = tr(v); if (t !== v) n.setAttribute(a, t); }
  for (const c of n.childNodes) walk(c);
}
let btn = null;
export function showLang(on) { if (btn) btn.hidden = !on; }
export function initI18n() {
  document.documentElement.lang = LANG;
  btn = document.createElement('button'); btn.id = 'langBtn'; btn.className = 'langbtn'; btn.hidden = true;
  btn.textContent = LANG === 'tr' ? 'EN' : 'TR'; btn.setAttribute('aria-label', LANG === 'tr' ? 'Switch to English' : 'Türkçeye geç');
  btn.onclick = () => setLang(LANG === 'tr' ? 'en' : 'tr'); document.body.appendChild(btn);
  if (LANG !== 'en') return;
  document.title = 'Dombula: tombala on one screen, every phone is a card';
  walk(document.body);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach(walk); else walk(m.target); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
}
