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
