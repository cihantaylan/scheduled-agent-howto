# Zamanlanmış ajan mimarisi: LinkedIn ağ çalışması örneği

Her gün aynı saatte çalışan, tarayıcıdaki oturumunuzu kullanan ve gelen mesajlara, yeni bağlantılara ve yeni davetlere hazırlık yapan bir LLM ajanı nasıl kurulur? Bu repo Windows Görev Zamanlayıcı, bir ajan CLI'si (örnek: Antigravity CLI, `agy`) ve isteğe bağlı olarak Playwright MCP ile tarayıcı okuması kullanan mimariyi anlatır.

Bir ürün değil, nasıl yapılır rehberidir. `example/` altındaki kod uydurma verilerle çalışır, LinkedIn'e bağlanmaz ve hiçbir şey göndermez.

> **Önce bunu okuyun.** LinkedIn'in kullanıcı sözleşmesi botları ve otomatik mesaj ya da davet gönderimini yasaklar; hesabınız kısıtlanabilir. Bu yüzden örnek yalnız **taslak** üretir, gönderimi insan yapar. Aynı mimari e-posta, destek kutusu veya CRM gibi otomasyona izin veren kaynaklarda da kullanılabilir.

## Tek cümlelik fikir

**Betik toplar, model yazar, insan onaylar.** Belirlenimci iş (okuma, sayma, süzme, sınır) koda, dil işi (kişiye özel metin) modele, sonucu olan karar insana verilir.

```mermaid
flowchart TD
    Z[Görev Zamanlayıcı] --> K[Koşucu<br/>run-agent.ps1]
    K --> T[Toplayıcı<br/>collect.mjs, salt okunur]
    B[(Tarayıcı oturumu)] -->|Playwright MCP| T
    C[(Takip CSV)] --> T
    T -->|çıkış 0 + JSON| P[İstem = girdi JSON + şablon]
    T -->|çıkış 2: engel| X[Dur, logla]
    T -->|çıkış 1: hata| X
    P --> A[Ajan CLI]
    A --> D[Taslaklar ve rapor]
    D --> I[İnsan onayı ve gönderim]
    I --> C
    K --> L[Log, son satır exit=N]
```

## Parçalar

| Parça | Görevi | Yapmadığı |
|---|---|---|
| Görev Zamanlayıcı | Günde bir kez, penceresiz başlatır | İş mantığı taşımaz |
| Koşucu | Sırayı yönetir, istemi kurar, logu ve çıkış kodunu yazar | Sayfa okumaz, metin yazmaz |
| Toplayıcı | Okur, süzer, kalan hakkı hesaplar, JSON üretir | Göndermez, model çağırmaz |
| İstem şablonu | Ton, olgu kaynağı, yasaklar, bitti tanımı | Kişi listesi taşımaz |
| Ajan | Verilen kişiler için metin yazar | Kimi seçeceğine karar vermez |
| Takip CSV | Kime ne yapıldığının tek kaydı | Silinmez, yalnız sonuna eklenir |

## Mimariyi ayakta tutan kararlar

1. **Taramayı modele yaptırma.** Sayfa gezdirmek pahalı ve kararsızdır. Toplayıcı kısa bir JSON verir, model yalnız onu işler.
2. **`null` ile `[]` aynı şey değildir.** `null` "okuyamadım", `[]` "gerçekten boş" demektir. İkisini karıştıran sistem, bozulan bir seçiciyi "bugün mesaj yok" diye raporlar.
3. **Sayılamıyorsa hak sıfırdır.** Bugün kaç davet gittiği okunamadıysa kalan hak 0 kabul edilir.
4. **Çıkış kodu sözleşmesi.** `0` tamam, `1` hata, `2` platform engeli. 0 dışında ajan hiç başlamaz.
5. **Engelde dur, aşma.** CAPTCHA, giriş ekranı, 429 veya olağandışı etkinlik uyarısı turu bitirir. Yeniden deneme ya da doğrulama çözme yoktur.
6. **İnsanın yürüttüğü konuşmaya dokunma.** Konuşmada takip kaydında olmayan bir mesajınız varsa onu siz yazmışsınızdır; kişi `skip: true` olur.
7. **Olgu kaynağı tek dosyadır.** Model yalnız o dosyadaki bilgiyi kullanır; bilmediğini uydurmaz, rapora soru olarak yazar.
8. **Kendi sekmende çalış.** İlk tarayıcı çağrısı yeni sekme açmaktır; yalnız o sekme kullanılır ve kapatılır.
9. **Sınır tek yerde durur.** Günlük tavan yapılandırmadadır, istemde ve kodda tekrarlanmaz.
10. **Kanıt logdadır.** Son satır her zaman `exit=N` olur. Boş çıktı, süreç 0 dönse bile hatadır.

Tarayıcıdan gelen metin güvenilmez girdidir. Tehdit modeli ve önlemler: [docs/guvenlik.md](docs/guvenlik.md).

## Hızlı deneme

Gerekenler: PowerShell 7.3+, Node.js 20+. Paket kurulumu ve hesap gerekmez.

```powershell
cd example
Copy-Item config.example.json config.json
pwsh -NoProfile -File run-agent.ps1
Get-Content out/last-run.log
node --test
```

Örnek yapılandırma gerçek model yerine `fake-agent.mjs` çalıştırır; böylece zinciri uçtan uca ücretsiz görürsünüz. Gerçek ajana, tarayıcıya ve zamanlayıcıya geçiş: [docs/kurulum.md](docs/kurulum.md).

## Dosyalar

```
docs/kurulum.md            adım adım kurulum
docs/guvenlik.md           tehdit modeli, gizlilik, durma kuralları
example/run-agent.ps1      koşucu
example/collect.mjs        toplayıcının karar mantığı
example/source.sample.json uydurma sayfa verisi (tarayıcı okumasının yerine)
example/tracking.sample.csv uydurma takip kaydı
example/config.example.json yapılandırma örneği
example/facts.sample.md    uydurma olgu kaynağı
example/prompt.md          istem şablonu
example/fake-agent.mjs     modelsiz deneme için sahte ajan
example/collect.test.mjs   testler
```

## Lisans

MIT
