/* Yalnızca bu dosyayı düzenlemen yeterli. Bu dosya GitHub'da herkese açık olur. */

// Firebase Realtime Database adresi. Boş kalırsa site deneme modunda çalışır.
const VERITABANI_ADRESI = "https://yilbasi-yarismasi-default-rtdb.europe-west1.firebasedatabase.app";

// Gizlilik metninde görünür. Canlıya almadan önce doldur.
const VERI_SORUMLUSU = "Büşra Akdeniz";
const ILETISIM = "busrakdeniz06@gmail.com";
const SILME_TARIHI = "31 Ocak 2027";

// Ana yarışmanın soruları. "dogru": 0 = ilk şık ... 3 = dördüncü şık, "yazi" = şıksız, yazılan her cevap doğru
const SORULAR = [
  {soru:"En sevdiğim şarkıcı kimdir?", siklar:["Taylor Swift","Gökhan Türkmen","Olivia Rodrigo","Yalın"], dogru:0},
  {soru:"En çok gitmek istediğim şehir hangisi?", siklar:["Madrid, İspanya","Roma, İtalya","Bakü, Azerbaycan","Tivat, Karadağ"], dogru:1},
  {soru:"En sevdiğim yemek hangisi?", siklar:["Mantı","Adana kebap","İmambayıldı","Yaprak sarma"], dogru:3},
  {soru:"Hangi tür film ve dizi izlerim?", siklar:["Komedi","Romantik","Polisiye","Bilim kurgu"], dogru:2},
  {soru:"En sevdiğim film hangisi?", siklar:["Titanic","The Notebook","La La Land","Aşk ve Gurur"], dogru:1},
  {soru:"En sevdiğim kitap hangisi?", siklar:["Kürk Mantolu Madonna","Sinekli Bakkal","Çalıkuşu","Aşk-ı Memnu"], dogru:2},
  {soru:"En sevdiğim tatlı hangisi?", siklar:["Baklava","Sütlaç","Tiramisu","Künefe"], dogru:2},
  {soru:"Hangi içeceği daha çok içerim?", siklar:["Çay","Kahve","Ayran","Meyve suyu"], dogru:1},
  {soru:"En belirgin huyum nedir?", siklar:[], dogru:"yazi"},
  {soru:"Gece 3'te beni ayakta bulursan ne yapıyorumdur?", siklar:["Dizi izliyorum","Telefonda geziyorum","Düşüncelere dalmışım","Atıştırıyorum"], dogru:0}
];

