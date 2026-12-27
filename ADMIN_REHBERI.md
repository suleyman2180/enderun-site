# 🏛️ AHMEDİYE ENDERUN TALEBE YURDU
## 🛠️ Yönetici & Admin Kullanım Rehberi (Aylık Düzenleme Kılavuzu)

Bu rehber, **Ahmediye Enderun Talebe Yurdu** (İzmir / Bornova) web sitesini ve **TV Kiosk (Dijital Pano)** ekranını her ay kolayca güncellemeniz, yeni etkinlikler, âyetler, hadisler ve duyurular eklemeniz için adım adım hazırlanmıştır.

---

## Canlı site ve yönetici girişi

[Canlı site](https://suleyman2180.github.io/enderun-site/) GitHub Pages üzerinde `master` dalından yayımlanır. Ana sayfanın altındaki **Yönetici girişi** bağlantısı [yönetim panelini](https://ahmediye-enderun-yonetim.s-leyman-adl-6755.chatgpt.site/admin) açar. **ChatGPT ile giriş yap** düğmesinden site sahibi hesabınızla oturum açın. Başka bir hesap açıksa **Hesap değiştir** bağlantısını kullanın.

Yayımlanan içerikler, başvuru dönemi ve başvuruların kaynağı Sites üzerindeki D1 veritabanıdır. Afişler R2'de tutulur. Sunucu yönetici yetkisini Sites oturumuyla ve gizli `OWNER_EMAIL` değeriyle denetler. Ana sayfa ve pano API'den okur. Paneldeki güncellemeler için GitHub'a yeniden kod göndermeniz gerekmez.

Canlı hizmet ve yerel Node.js kurulumu ayrı veritabanları kullanır. GitHub'daki değişiklikler Sites üzerinde çalışan sunucuyu otomatik güncellemez. Canlı sürümde başvuru açmadan önce KVKK aydınlatması, veri aktarımı ve saklama düzenini kurumunuzla doğrulayın.

## Yerel Node.js yönetim paneli

**Yönetici girişi** bağlantısı ana sayfanın en altındadır. Panelin yolu `/admin`. Etkinlikleri, afişleri, kulüp açıklamalarını ve ön kayıtları bu panelden yönetin. Bu alanlarda HTML dosyalarını düzenlemek, veritabanındaki kayıtları değiştirmez.

### İlk kurulum

Node.js 24 ve kalıcı, yazılabilir bir disk kullanın. Proje dizininde Bash ile yerel olarak çalıştırmak için aşağıdaki komutları kullanabilirsiniz.

```bash
npm ci
npm test
read -rsp "Yönetici parolası (en az 16 karakter) " ADMIN_PASSWORD
export ADMIN_PASSWORD
npm start
```

Tarayıcıda [yerel paneli](http://127.0.0.1:3000/admin) açın. Tek bir yönetici parolası vardır. Güçlü, benzersiz bir parola belirleyin. Parolayı Git'e veya HTML dosyasına yazmayın. Oturum dört saat geçerlidir ve sunucu yeniden başladığında kapanır.

İlk açılışta `server/seed.json` içindeki mevcut etkinlikler ve dört kulüp SQLite'a aktarılır. **Ön kayıt kapalı** başlar. İlk yayından önce eski etkinlikleri ve içerikleri kontrol edin.

### Günlük işlemler

- **Etkinlikler** bölümünde **Yeni etkinlik** düğmesine basın. Başlık, kulüp, tür, açıklama ve yeri girin. Tek seferlik etkinliğe tarih ve saat, tekrarlanan etkinliğe “Her salı 20.00” gibi bir program yazın. Tarihli etkinlikler için ziyaretçiler takvim dosyası indirebilir.
- **Afiş yükle** ile JPG, PNG veya WebP seçin. Üst sınırlar 5 MB ve 25 megapikseldir. Sunucu dosyayı en fazla 1800 piksele küçültüp WebP olarak kaydeder. Afişi kaldırırsanız yurt logosu görünür.
- **Sitede yayımla** işaretli değilse etkinlik taslak olarak kalır. İşareti kaldırıp kaydederek yayını durdurabilirsiniz. Etkinliği silmek afişini de siler. Ana sayfada en fazla üç etkinlik, aylık panoda tüm yayımlanan etkinlikler görünür. TV ekranı her 30 saniyede bir yenilenir.
- **Kulüpler** bölümünde açıklamayı değiştirip ilgili kulübün kaydet düğmesine basın.
- **Başvuru dönemi** bölümünde dönem adı, duyuru, başlangıç ve bitişi girin. Tarihler Türkiye saatidir. Kabul kutusunu işaretleyip kaydedin. Başlangıç dahildir, bitiş anında kayıtlar kapanır. Erken kapatmak için kutunun işaretini kaldırıp kaydedin.
- **Başvurular** bölümünde öğrenci adı, dönem veya takip numarasıyla arayın. Ayrıntılar için kaydı açın. Silme işlemi kalıcıdır. Sistem e-posta ya da SMS göndermez. Daha önce yalnızca tarayıcıda üretilmiş takip numaraları için geçmiş kayıt yoktur.

### Bağımsız Node.js sunucusu ve veri güvenliği

GitHub Pages gibi statik barındırma hizmetleri paneli ve başvuru kayıtlarını çalıştırmaz. Node.js sunucusunu tek süreç olarak, alan adının kökünde HTTPS üzerinden çalıştırın. Başlatma komutu `npm start`, bağımlılık kurulumu `npm ci --omit=dev` şeklindedir. Ortam değişkenlerini barındırma hizmetinden ayarlayın.

| Değişken | Ayar |
| --- | --- |
| `ADMIN_PASSWORD` | En az 16 karakterlik gizli değer. Değiştirince süreci yeniden başlatın. |
| `NODE_ENV` | Canlı ortamda `production`. Bu ayarla oturum çerezi yalnızca HTTPS üzerinden gönderilir. |
| `DATA_DIR` | Kalıcı ve özel dizin. Örneğin `/var/lib/enderun`. Varsayılan dizin `private-data` olur. |
| `HOST`, `PORT` | Varsayılan `127.0.0.1`, `3000`. Konteynerde gerekiyorsa `HOST=0.0.0.0` kullanın. |
| `PROXY_HOPS` | Yalnızca güvenilir ters vekil arkasında, doğrudan erişim engelliyse vekil sayısını girin. Tek vekil için `1`. |

Ters vekil tüm yolları Node.js'e iletmeli, afişler için en az 7 MB istek kabul etmeli ve `/api/` yanıtlarını önbelleğe almamalıdır. Proje kökünü ayrı bir statik dosya sunucusuna açmayın. Parola denemeleri ve başvurular IP başına 15 dakikada sırasıyla 12 ve 10 istekle sınırlıdır.

Başvurular, duyurular ve afişler `DATA_DIR/enderun.sqlite` dosyasındadır. Yedek almak için uygulamayı durdurup dosyayı güvenli bir yere kopyalayın veya SQLite yedekleme aracını kullanın. Uygulama veritabanını kendisi şifrelemez. Disk ve yedekleri şifreleyin, erişimi yetkili kişilerle sınırlayın. Ön kayıt T.C. kimlik numarası istemez. Başvuruyu açmadan önce kurumun KVKK aydınlatma metnini, veri saklama süresini ve silme uygulamasını netleştirin.

---

## 📂 1. Dosya ve Klasör Haritası

| Dosya / Klasör | Ne İşe Yarar? | Ne Zaman Değiştirilir? |
| :--- | :--- | :--- |
| **`etkinlikler.html`** | Güncel ayın etkinlik panosu | İçerik için yönetim panelini kullanın |
| **`kiosk.html`** | Lobi & koridor TV dijital panosu | **Haftalık/Aylık** (Slaytlar, Âyet, Hadis, Kayan Duyurular) |
| **`galeri.html`** | Yurt içi/dışı, kulüp odaları ve geçmiş etkinlikler | Yeni fotoğraf çekildiğinde veya eski etkinlik arşivi eklendiğinde |
| **`kulupler.html`** | 4 İhtisas Kulübü tanıtımı ve atölyeleri | Kulüp atölye veya alanları güncellendiğinde |
| **`sss.html`** | Genel yurt sıkça sorulan soruları | Yurt genel kuralları veya kayıt şartları değiştikçe |
| **`basvuru.html`** | 3 Adımlı AÖL ön kayıt formu | Dönem başı kayıt şartları değiştiğinde |
| **`js/kiosk.js`** | TV saat, Parse.bot Fazilet API & Tarihte Bugün | Namaz vakitleri veya tarihçe düzenlendiğinde |
| **`assets/images/`** | Resimler, afişler ve logolar | Yeni resim/afiş eklendiğinde |

---

## 📅 2. Etkinlik Takvim Düzeni ve Kuralları

- **Öğrenci Kabul Şartı:** Yurdumuza yalnızca **9, 10 ve 11. sınıf** (AÖL 1 ila 6. Dönem) düzeyindeki erkek talebeler kabul edilmektedir. **12. sınıf / YKS adayları kabul edilmez.**
- **Aylık Dağılım:** Her kulüp ayda **1 Büyük Etkinlik**, **1 Geleneksel İkram** ve **2 ila 3 Küçük Etkinlik** düzenler.
- **Haftalık Çakışmama Kuralı:** Etkinlikler aynı haftaya denk getirilmez. Ancak ay içinde 3. bir küçük etkinlik olursa, bu 3. etkinlik büyük etkinlik veya ikram haftasıyla aynı haftada yer alabilir.
- **Küçük Etkinlik Günleri:** Pazartesi veya Salı akşamları (20:00).
- **Büyük Etkinlik & İkram Günü:** Cuma akşamları (20:00 Büyük Etkinlik, hemen ardından 21:00 Geleneksel İkram).
- **İkram İçeriği:** İkram sadece ikramdır (Geleneksel Sıcak Helva, Tatlı, Çay vb.).

---

## 📺 3. TV Kiosk (Dijital Pano) & 7 Vakit Düzeni (`kiosk.html`)

- TV ekranında namaz vakitleri **7 Vakit** olarak sıralanır:
  1. **İmsak**
  2. **Sabah**
  3. **Güneş**
  4. **Öğle**
  5. **İkindi**
  6. **Akşam**
  7. **Yatsı**
- Sıradaki namaz vaktine kalan süre saniye saniye hesaplanır ve aktif vakit kutusu parlar.
- Tam ekran yapmak için klavyeden **F** tuşuna basabilir veya sağ üstteki **⛶ Tam Ekran** butonunu kullanabilirsiniz.
- Slaytları duraklatmak için **Boşluk (Space)** tuşuna basabilirsiniz.

---

## 🔑 4. Parse.bot Fazilet API Nasıl Alınır ve Nasıl Bağlanır?

Kiosk sistemi, **Fazilet Takvimi** canlı namaz vakitlerini ve **Tarihte Bugün** kronoloji verilerini **Parse.bot** API üzerinden çeker.

### A) API Anahtarını (API Key) Alma Adımları:
1. [Parse.bot](https://parse.bot) web sitesine gidin ve ücretsiz/giriş hesabınızı oluşturun.
2. Sol menüden **Scrapers / APIs** sekmesine gelin veya yeni bir Fazilet scraper botu seçin.
3. Size özel oluşturulan **API Key (Token)** metnini kopyalayın (örnek format: `pb_live_xxxx...` veya `Bearer token`).

### B) API Anahtarını Koda Bağlama (3 Farklı Kolay Yol):

#### 1. Yöntem: `js/kiosk.js` İçinden Sabitleme (Önerilen Kalıcı Çözüm)
`js/kiosk.js` dosyasının 10. satırındaki `FAZILET_API_CONFIG` bloğuna anahtarınızı yapıştırın:
```javascript
const FAZILET_API_CONFIG = {
  endpoint: 'https://api.parse.bot/scraper/66791d4a-3a57-42ee-9a23-f5c807f44fed/get_daily_prayer_times',
  calendarEndpoint: 'https://api.parse.bot/scraper/66791d4a-3a57-42ee-9a23-f5c807f44fed/get_calendar_date_info',
  apiKey: 'BURAYA_PARSEBOT_API_KEYINIZI_YAZIN', // <-- Buraya yapıştırın
  country: 'Türkiye',
  city: 'İzmir',
  district: 'Bornova'
};
```

#### 2. Yöntem: URL Üzerinden Parametre Olarak Verme
TV tarayıcısını açarken linkin sonuna `?apiKey=ANAHTARINIZ` ekleyebilirsiniz:
`http://localhost:8000/kiosk.html?apiKey=BURAYA_ANAHTAR&city=İzmir&district=Bornova`

#### 3. Yöntem: Tarayıcı Hafızası (localStorage)
Tarayıcı geliştirici konsolundan (F12 -> Console) tek seferlik şu komutu çalıştırabilirsiniz:
```javascript
localStorage.setItem('FAZILET_API_KEY', 'BURAYA_API_ANAHTARINIZ');
```

> 🛡️ **Offline Güvencesi:** İnternet bağlantısı kesilirse veya API key girilmemişse, sistem asla hata vermez; dahili **İzmir / Bornova temkinli Fazilet veritabanı** ve **Tarihte Bugün arşivi** sıfır gecikmeyle çalışmaya devam eder.

---

## 🖼️ 5. Otomatik Galeri ve Resim Yükleme Rehberi (`galeri.html`)

Galeri fotoğrafları afişlerden ayrı tutulur. Galeri için dosya senkronizasyonunu kullanın.

### A) Resimleri Klasörlere Bırakma:
- Fotoğrafları proje içindeki `assets/images/` dizinine ekleyin.
- Klasör ayrımı yapmak isterseniz:
  - **Kulüp Odaları İçin:** `assets/images/kulupoda/`
  - **Yurt İçi / Dışı İçin:** `assets/images/yurt/`
  - **Geçmiş Etkinlikler İçin:** `assets/images/etkinlik/`
  - **Genel Resimler İçin:** Doğrudan `assets/images/` klasörüne atabilirsiniz.

### B) İsimlendirme Kuralı (Otomatik Başlık):
Resim dosyasının adını ne yaparsanız, sitede **temiz başlık** olarak o görünür:
- `izbitech-kulup-odasi.jpg` ➔ **İzbitech Kulüp Odası**
- `yurt-on-cephe-2026-ekim.png` ➔ **Yurt Ön Cephe 2026 Ekim**
- `ahsan-buyuk-etkinlik.jpg` ➔ **Ahsan Büyük Etkinlik**

### C) Canlı Otomatik Yayınlama (Arka Plan Gözlemcisi):
Değişiklikleri izlemek için `node sync-galeri.js --watch` çalıştırın. Bu işlem `npm start` komutundan bağımsızdır. Üretilen liste dosyalarını ve fotoğrafları da yayına alın.
*(İsterseniz manuel güncelleme için terminalden `node sync-galeri.js` komutunu da çalıştırabilirsiniz.)*

---

## 🎨 6. Akıllı Logo & Resim Format Desteği (PNG / SVG / JPG)

- Sitede logolar (ör. `ahsan.svg`, `logo.svg` vb.) için **Akıllı Uzantı Çözücü** devrededir.
- Örneğin `ahsan.png` veya `ahsan.jpg` yüklediğinizde, HTML/JS kodunu açıp `.svg` uzantısını değiştirmenize **gerek yoktur**.
- Sistem `.svg` bulamazsa sırasıyla `.png`, `.jpg`, `.jpeg` ve `.webp` formatlarını arka planda kendisi bulup yükler.
