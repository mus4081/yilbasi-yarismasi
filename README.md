# Yılbaşı Yarışması

10 soruluk yılbaşı testi, ortak skor ağacı ve herkesin kendi testini oluşturup linkle paylaşabildiği bir site. Sunucu kodu yoktur.

## Canlıya almadan önce

1. **Firebase:** console.firebase.google.com adresinde proje aç. Google Analytics'i kapalı bırak. Realtime Database oluştur (konum olarak Avrupa seçilebilir). Güvenlik sorusunda **Start in locked mode** seç; "test mode" veritabanını herkese okuma/yazma açık başlatır.
2. **Kurallar:** `database.rules.json` içeriğini Realtime Database > Rules sekmesine yapıştır ve Publish de. Bu adım atlanırsa veriler korunmaz ya da site yazamaz.
3. **ayarlar.js:** Veritabanı adresini, veri sorumlusu adını, iletişim e-postasını, silme tarihini ve soruları doldur.
4. **GitHub Pages:** Dosyaları deponun kök klasörüne yükle. Settings > Pages > Deploy from a branch > `main` / `(root)`.

## Yeni yıl dilekleri

Dilekleri ve 9. sorunun (yazılı cevap) cevaplarını siteden kimse okuyamaz; kurallar yalnızca yazmaya izin verir, okumaya ve değiştirmeye vermez. Firebase konsolunda Realtime Database > Data > `dilekler` altından yalnızca sen (ve projene erişimi olanlar) görürsün.

## Gizlilik

- Depo herkese açıksa `ayarlar.js` içindeki her şey (adın, e-postan, soruların, cevaplar) herkese görünür.
- Commit'lerde kişisel e-postanın görünmemesi için GitHub > Settings > Emails > "Keep my email addresses private" seçeneğini aç.
- Firebase servis hesabı anahtarı (`*.json` private key) gibi dosyaları asla depoya koyma. Bu site hiçbir gizli anahtar kullanmaz.
- Silme tarihi geldiğinde Firebase konsolundan `skorlar`, `testler`, `anahtarlar`, `dilekler` kayıtlarını elle sil. Otomatik silme yoktur.
- **KVKK:** Veriler yurt dışında saklanır. Sürekli yurt dışı aktarımında açık rıza tek başına yeterli sayılmayabilir (m.9). Siteyi arkadaş çevresinden geniş bir kitleye açacaksan bir hukukçuya danış.

## Yayınlamadan önce kontrol listesi

1. `ayarlar.js`: veritabanı adresi, ad, e-posta, silme tarihi dolu mu?
2. Firebase > Rules: `database.rules.json` yapıştırılıp Publish edildi mi? (`.indexOn` ve `dilekAnahtar` yeni kurallarla geliyor.)
3. `index.html` içindeki `og:image` adresinde `KULLANICIADI` ve `DEPOADI` yerine kendi GitHub Pages adresini yaz. WhatsApp önizleme görseli `og.png` dosyasından gelir.
4. Proje Spark (ücretsiz) planında kalsın, Blaze'e geçme. Spark'ta ödeme yöntemi yoktur; kota dolarsa ücret çıkmaz, servis durur. Bütçe uyarısı yalnızca Blaze'e geçersen gerekir. Google ve GitHub hesaplarında iki adımlı doğrulamayı aç.
5. Kendi telefonundan baştan sona oyna; Firebase'de `skorlar`, `dilekler` kayıtlarını gör; "Skorumu sil" ve "Dileğimi ve cevabımı sil" düğmelerini dene.

## Bilinen sınırlar

- Ağaç en yüksek puanlı 60 kişiyi gösterir.
- Yazma kuralları sayı sınırlayamaz. Biri sahte kayıtla veritabanını doldurabilir; Spark planında bu ücrete değil kesintiye yol açar. Kullanımı Realtime Database > Usage sekmesinden izle, gerekirse konsoldan temizle.
- Üyelik yoktur. Linke sahip biri soruların cevaplarını teknik yollarla görebilir ya da sahte skor gönderebilir.
- Herkes test oluşturabilir. Uygunsuz bir içerik görürsen Firebase konsolundan sil. Kullanım kotasını ara sıra kontrol et.
- Skor ve test silme anahtarı yalnızca oluşturulduğu tarayıcıda durur.
