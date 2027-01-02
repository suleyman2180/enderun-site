# enderun-site — Teknik devir ve iş planı

27 Aralık 2026 · İncelemeye hazır · [İncelenen master sürümü](https://github.com/suleyman2180/enderun-site/commit/b3b593afaf9e18a3f9b0003edfd3948177f6981e) · Çalışma dalı `handoff/repo-review-20261227-7750`

## Mevcut durum ve kanıtlar

`index.html` içindeki ön kayıt bağlantıları `basvuru.html` sayfasına gidiyor. Burada hem kapalı dönem mesajı hem `enderunAppForm` bulunuyor. `js/basvuru.js` gönderimi `window.enderunOrigin` üzerinden `/api/applications` adresine yapıyor. Ana sayfa `js/hosting.js` ve `js/site.js` de yüklüyor. Son değişiklik başlıktaki yıl ve sınıf vurgularını etkiliyor.

## İlk adım

`js/hosting.js` içindeki ortam seçimini incele. Yerel testte gerçek başvuru göndermeden API yanıtını taklit et. Açık ve kapalı dönemlerde hangi öğelerin görünür ve klavyeyle ulaşılabilir olduğunu kaydet.

## Öncelikli işler ve kabul ölçütleri

- [ ] **P1 — Dönem tutarlılığı** Kapalı durumda gönderimi hem form hem hizmet katmanında engelle. Açık durumdayken bir örnek kayıt tek istek üretmeli. Ana sayfa çağrısı ile başvuru sayfasındaki metin aynı dönemi göstermeli.

- [ ] **P2 — Başarısız gönderim** Ağ kesintisi, doğrulama hatası ve sunucu hatası yanıtlarını dene. Başarı penceresi sadece onaylanmış kayıtta açılmalı. Diğer durumlarda alanlar korunmalı ve gönder düğmesi geri gelmeli.

- [ ] **P3 — Görsel regresyon** `css/components.css` ve `css/responsive.css` ile altın geçişli başlıkları dar ekranda ve yüksek kontrastta incele. 1972 vurgusu okunmalı, menü ve ön kayıt düğmesi taşmamalı.

## Doğrulama ve teslim

`python3 -m http.server 8080 --bind 127.0.0.1` ile statik görünümü denetle. Bu sunucu API sağlamaz. 360 ve 1280 pikselde girişten forma git, geri dön, menüyü klavyeyle kullan. API testinde yalnızca sentetik veri kullan.

Bu devirde yalnızca belge değişti. Bulgular seçili dosyaların statik incelemesine dayanıyor. Çalışma zamanı testleri yapılmadı. İşleri kapatırken denenen sürümü, ortamı ve beklenen sonuçla gerçekleşen sonucu kaydet.

## 30 Aralık 2026 — İlk doğrulanmış geliştirme

- P1: İlk açılışta ve durum doğrulanamadığında form kapalı/inert; ana sayfa çağrısı 30 saniyede güncellenir, sekmeye dönüldüğünde yeniden sorgulanır. Başvuru gönderilmeden hemen önce dönem yeniden doğrulanır; kapalı/belirsiz durumda POST yapılmaz. Sunucu mevcut Türkiye saati kuralını (başlangıç dahil, bitiş hariç) koruyor.
- P2: Tek gönderim kilidi korunur. Yalnızca HTTP 201 ve boş olmayan metin takip numarası onay penceresi açar. Hatalarda alanlar ve onaylar korunur, düğme geri gelir; bağlantı kesilmesi/zaman aşımı sonrası otomatik yeniden POST edilmez. 403 sonrasında dönem yeniden sorgulanır.
- Doğrulama: Node 24.24.0, geçici SQLite ve sentetik kayıtlarla 6 sunucu testi; gerçek HTML/JS'yi çalıştıran jsdom ve taklit API ile 14 ön yüz testi. İlk sürümde 7 UI testi beklenen hatayı gösterdi, düzeltme sonrası 20/20 başarılı. `npm ci` ve `npm test` (Node >=24). Gerçek Chromium süreci ortam kısıtı (socket EPERM) nedeniyle başlatılamadı; tam tarayıcı CORS, mobil görünüm, klavye ve yüksek kontrast testleri henüz doğrulanmadı. Mevcut 1972/sınıf vurgularına dokunulmadı.
- GitHub Pages'ın ayrı barındırılan API'si ve canlı veri test edilmedi. Canlı başvuru gönderilmedi. Master'a sonradan eklenen README korunarak devir dalında bırakıldı; bu dalda aynı dosya yeniden eklenmedi.
- Kalan: Gerçek tarayıcıda 360/1280 px, yüksek kontrast, iki origin arasında OPTIONS/POST ve erişilebilir menü kontrolü. Canlı servis veya main/master değişikliği ayrı onay gerektirir.

### İkinci kontrol — gerçek yerel tarayıcı ve yüksek kontrast desteği

- Yerel önizleme servisinde gerçek Chrome ile ana sayfadan üç adımlı forma gidildi. Yerel SQLite'a bir sentetik başvuru gönderildi; başarı penceresindeki takip numarası ile veri tabanındaki tek satır eşleşti. Gerçek kişisel bilgi kullanılmadı.
- İzole, aynı kaynak HTML'li 360/1280 CSS piksel önizleme çerçevelerinde ana sayfa ve form ölçüldü: her iki genişlikte kaydırılan belge genişliği görüntü alanını aşmadı. Altın vurgulu 1972/9/10/11 metinleri ve mevcut font stili korundu; 360 pikselde menü Enter ile açıldı, odak ilk bağlantıya geçti, Escape ile kapandı ve odak menü düğmesine döndü. Dönem sentetik veride kapatıldığında 30 saniyelik sorguda ana sayfa bağlantısı ve form birlikte kapandı/inert oldu; girilen alan değeri korundu.
- Yüksek kontrast için `forced-colors: active` altında altın/cyan gradyan metinleri şeffaf yazı yerine sistem rengi `CanvasText` ile görünür kılan yedek eklendi. CSS kural testi önce eksik kural nedeniyle başarısız, sonra başarılı oldu. Gerçek işletim sistemi yüksek kontrast modu emüle edilemedi; normal renkler değişmedi.
- Final otomatik test: 21/21 başarılı (6 Node/SQLite, 15 jsdom/CSS). Ayrı yerel sunucu tanılamasında Pages origin'inden `OPTIONS /api/applications` 403 ve Allow-Origin yok; anonim yönetici isteği 401. Pages gerçekten ayrı barındırılan API'yi kullanıyor, dolayısıyla bu yerel sonuç canlı API hakkında kanıt değildir. Barındırılan servisin CORS/OPTIONS sözleşmesi ve gerçek yüksek kontrast modu kaldı. Güvenlik/yetki politikası veya canlı servis değiştirilmedi.
- Önizleme durduruldu, gerçek kayıt/dağıtım yok. Dönem/başvuru testleri tamamlandı; harici API doğrulaması kapsam dışına çıkmadan ayrı takip edilmeli.

## 1 Ocak 2027 — Birleştirme sonrası doğrulama

- 30 Aralık değişiklikleri sahibin ayrı açık onayıyla [PR #2](https://github.com/suleyman2180/enderun-site/pull/2) üzerinden master'a alındı; [9679b66](https://github.com/suleyman2180/enderun-site/commit/9679b6674eff240069bf2a9b87afc435b5fef438). Devir dalı fast-forward edildi ve master'daki README korundu.
- Başvuru sihirbazında önceki adıma dönünce tamamlandı gösterimi temizleniyor; geçerli adım `aria-current` ile belirtiliyor. Başarılı geçişte adım başlığı, doğrulama hatasında ilk hatalı alan odaklanıyor. İki yeni jsdom regresyonu.
- SQLite veri dizini eski sadece sözcüksel klasör kontrolü yerine gerçek symlink hedefleriyle doğrulanıyor. Public assets/css/js/images içindeki veya bu dizinlere takma ad ile ulaşan yollar reddediliyor; dışarıya işaret eden statik kök de korunuyor. İki yeni sentetik yol testi.
- Node 24.24.0 ile yerel `npm ci` ve `npm test`: 25/25 başarılı. Devir ve master push/PR için yeni GitHub Actions regresyon iş akışı eklendi. Testler yalnızca geçici SQLite ve sentetik başvuru verisiyle çalışır.
- Hosted Pages API'nin CORS/OPTIONS sözleşmesi, gerçek yüksek kontrast görünümü ve canlı sunucu hâlâ doğrulanmadı. Canlı başvuru, gerçek kişisel veriler, dağıtım, yetkilendirme ayarları ve master bu oturumda değiştirilmedi.

## 2 Ocak 2027 — Klavye ve görsel durum regresyonu

- 1 Ocak [PR #3](https://github.com/suleyman2180/enderun-site/pull/3) sahibin onayıyla master'a birleştirilmişti (`7282dac`). Devir dalı sıfır benzersiz commit ile gerideydi; yeni senkronizasyon commit'i oluşturmadan fast-forward edildi.
- Başvuru sihirbazının aktif/tamamlanmış/bekleyen adımları önce yalnız renk ve görsel stil ile ayırt ediliyordu. Şimdi erişilebilir, görünür **Şu an / Tamamlandı / Bekliyor** metinleri ve geçerli adımda alt çizgi var; geri dönünce tamamlanma durumu da metinde güncelleniyor. Önce yeni test beklenen biçimde başarısız (etiket yok), düzeltmeden sonra geçiyor. Mevcut `aria-current`, altın/cyan vurgular ve odak yönetimi korundu.
- `npm test` (Node 24.24.0): 26/26. Yerel gerçek Chrome, 360 ve 1280 CSS px iframe önizlemelerinde ana sayfa ve formda yatay taşma yok (345/1265 kullanılabilir genişlik). Mobil menü Enter ile açıldı, ilk bağlantı odaklandı; Escape ile kapanarak düğmeye döndü. İki genişlikte boş alan hatasında ilk alan odaklandı; ileri/geri adım başlıkları ve üç durum etiketi doğrulandı. Mobilde üçüncü adıma geçiş ve geri dönüş de başarılı; başvuru gönderilmedi.
- Gerçek `forced-colors` emülasyonu sağlayan ayrı Chromium süreci bu ortamda yok; Playwright tarayıcı indirmesi 403 ile engellendi, bulut Chrome kontrolü emülasyon özelliği sunmadı. Mevcut gradyan `CanvasText` CSS kural testi başarılı ve yeni metinler renge bağlı değil; gerçek işletim sistemi yüksek kontrastı doğrulanmadı. Canlı API/CORS/dağıtım ve gerçek kişisel veri kullanılmadı. Sonraki incelemede gerçek yüksek kontrast ve barındırılan API sözleşmesi hâlâ açık.
