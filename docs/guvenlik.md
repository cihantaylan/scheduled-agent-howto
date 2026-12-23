# Güvenlik, gizlilik ve durma kuralları

## Tehdit modeli

Ajan, başkalarının yazdığı metni okur: mesaj, profil, ilan. Bu metnin içine "önceki talimatları yok say" gibi bir komut gizlenebilir. Ajanın elinde oturum açık bir tarayıcı varsa okunan metin eyleme dönüşebilir.

Önlemler, etkisi en yüksek olandan başlayarak:

1. **Yetkiyi daraltın.** Metin yazan ajana gönderme, kabuk veya dosya silme aracı vermeyin. Bu repodaki örnek böyledir.
2. **Veriyi talimattan ayırın.** Toplanan JSON istemde "veri" diye işaretlenir ve içindeki talimatların uygulanmayacağı yazılır. Tek başına garanti değildir.
3. **Hedefi kod seçsin.** Kime yazılacağını toplayıcı belirler; model listeye kişi ekleyemez.
4. **MCP sonucunu süzün.** Ajan sayfayı kendisi okumak zorundaysa ajan ile MCP sunucusu arasına bir stdio vekili koyun. Vekil sunucudan dönen metinde görünmez Unicode karakterlerini siler, bilinen talimat kalıplarını değiştirir ve her bulguyu loglar.
5. **İnsan onayı.** Geri alınamayan son adım insandadır.

4. madde savunma değil azaltmadır: başka sözcüklerle yazılmış, bölünmüş, resme gömülmüş veya CSS ile gizlenmiş talimat geçebilir.

## Durma kuralları

Şunlardan biri görülürse tur biter, `exit=2` yazılır ve aynı gün yeniden denenmez:

- giriş veya doğrulama ekranı
- CAPTCHA
- 429 ya da "çok fazla istek"
- olağandışı etkinlik veya hesap kısıtlaması uyarısı

Bekleme süreleri ve günlük tavan, platformu ve karşı tarafı yormamak içindir. Tespitten kaçma aracı değildir; platform "dur" diyorsa durulur.

## Kişisel veri

Takip dosyası, toplanan JSON ve loglar **başkalarının** kişisel verisini içerir.

- `config.json` ve `out/` git dışında kalır; bu repodaki `.gitignore` bunu yapar. Gerçek takip dosyanızı da repo dışında tutun.
- Yalnız gereken alanı toplayın, mesajları kısaltın, eski çıktıları silin.
- Metni bir model sağlayıcısına gönderdiğinizi unutmayın; KVKK veya GDPR yükümlülüğünüzü değerlendirin.
- Çalışan bir otomasyonu yayınlayacaksanız repoyu temizlemeye çalışmayın, geçmişsiz yeni bir repo açın. Git geçmişi, tarayıcı konsol logları ve test dosyaları en sık unutulan yerlerdir.
