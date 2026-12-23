# Kurulum

Önce [README](../README.md) içindeki hızlı denemeyi çalıştırın. Zincir uydurma veriyle yeşilse parçaları tek tek gerçeğiyle değiştirin.

## 1. Ajanı bağlayın

`config.json` içindeki `agent` alanı hangi komutun çalışacağını söyler. `{PROMPT}` yerine kurulan istem gelir. Antigravity CLI için örnek:

```json
"agent": {
  "command": "C:/path/to/agy.exe",
  "args": ["-p", "{PROMPT}", "--model", "MODEL_ADI", "--print-timeout", "1800s"]
}
```

- Bayraklar sürüme göre değişir; `agy --help` ile doğrulayın.
- Windows'ta `.cmd` sarmalayıcısını değil doğrudan `.exe` dosyasını çağırın. `cmd` kabuğu `%`, `^` ve `&` karakterlerini bozar.
- PowerShell 7 kullanın. Windows PowerShell 5.1 gömülü çift tırnakları böler ve bayraklar isteme karışır.
- Windows komut satırı yaklaşık 32 bin karakterle sınırlıdır. Girdi JSON'unu kısa tutmak bu yüzden de önemlidir.
- İzin sorularını tümden kapatan bayrakları, ajanın elindeki araçları daraltmadan kullanmayın. Taslak üretmek için tarayıcıya veya kabuğa ihtiyacı yoktur.

## 2. Gerçek veriyi okuyun

`collect.mjs` girdisini `sourceFile` ile verilen JSON'dan alır. Kendi kaynağınız için aynı biçimi üreten bir okuyucu yazın:

```json
{
  "blocked": null,
  "conversations": [{ "name": "", "profileUrl": "", "date": "YYYY-MM-DD", "messages": [{ "from": "me", "text": "" }] }],
  "connections": [{ "name": "", "title": "", "profileUrl": "", "date": "YYYY-MM-DD" }],
  "sentToday": 0
}
```

Okunamayan alanı `null` bırakın, boş dizi yazmayın. Platform engel gösterdiyse `blocked` alanına nedenini yazın.

Kaynak tercihi sırası: resmî API, platformun veri dışa aktarımı, en son tarayıcı. Tarayıcı okuması gerekiyorsa ve platform izin veriyorsa `@playwright/mcp --extension`, açık Chrome oturumuna uzantı üzerinden bağlanır:

1. Playwright uzantısını Chrome'a kurun, `@playwright/mcp` sürümünü sabitleyin.
2. Uzantının bağlantı anahtarını `PLAYWRIGHT_MCP_EXTENSION_TOKEN` ortam değişkeninde tutun. Dosyaya ve loga yazmayın.
3. İlk çağrı `browser_tabs` ile yeni sekme açmak olsun. Uzantı kipinde bütün sekmeler görünür; başka bir çağrıyla başlarsanız kullanıcının sekmesine dokunabilirsiniz.
4. Seçicileri tek bir nesnede toplayın ve mümkünse rol veya `aria` tabanlı seçin. Sayfa değişince tek yer güncellenir.
5. Liste bulunamazsa bir kez yeniden yükleyin; yine yoksa `null` dönün.

## 3. Olguları ve istemi yazın

`facts.sample.md` yerine kendi olgu dosyanızı koyun: rol, tarih, doğrulanabilir iş. `prompt.md` içindeki yasakları kendi üslubunuza göre düzenleyin. İyi çalışan kurallar:

- İlk cümle kişiye özel ve doğrulanabilir bir gözlem olsun.
- Mesaj başına tek somut olgu.
- Aynı turda iki mesaj aynı kalıbı paylaşmasın.
- Karakter sınırı verin.
- Saat, maaş veya söz verme gibi kararları modele bırakmayın; rapora yazdırın.

## 4. Zamanlayın

```powershell
$run = 'C:\path\to\example\run-agent.ps1'
$action = New-ScheduledTaskAction -Execute 'C:\Windows\System32\conhost.exe' `
  -Argument "--headless `"C:\Program Files\PowerShell\7\pwsh.exe`" -NoProfile -File `"$run`""
$trigger = New-ScheduledTaskTrigger -Daily -At 10:00
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 1)
Register-ScheduledTask -TaskPath '\my-agents\' -TaskName 'Daily network drafts' `
  -Action $action -Trigger $trigger -Settings $settings
```

- `conhost --headless` ekranda pencere açılmasını önler. Bedeli: alt sürecin çıkış kodunu aktarmaz, Görev Zamanlayıcı başarısız turu da 0 gösterebilir. Gerçek sonuç logdaki `exit=N` satırıdır.
- Tarayıcı oturumu kullanan görev, kullanıcı oturumu açıkken çalışmalıdır.
- Aynı tarayıcıyı kullanan görevleri farklı saatlere koyun.

## 5. İzleyin

Her gün logun son satırına bakan küçük bir kontrol yeterlidir:

```powershell
if ((Get-Content example/out/last-run.log -Tail 1) -ne 'exit=0') { Write-Warning 'Ajan turu başarısız' }
```

Tamamladığınız gönderimleri takip CSV'sinin sonuna ekleyin ve gönderdiğiniz metni `text` alanına aynen yazın. Tekrar yazmama ve elle yürütülen konuşma tespiti bu kayda dayanır.
