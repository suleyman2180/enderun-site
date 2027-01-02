<!-- SerUP brand -->
<p align="center">
  <a href="https://serup.com.tr/">
    <img src="assets/brand/serup-badge.png" width="72" height="72" alt="SerUP amblemi">
  </a>
  <br>
  <strong><a href="https://serup.com.tr/">SerUP</a></strong>
</p>
<!-- /SerUP brand -->

# Ahmediye Enderun Talebe Yurdu

Yurdun tanıtım sitesi, etkinlik ve kulüp sayfaları, ön kayıt formu ve TV kiosk ekranını içeren Türkçe web projesi.

## Proje yapısı

- [Ana sayfa](index.html), [ön kayıt](basvuru.html), [etkinlikler](etkinlikler.html), [kulüpler](kulupler.html), [galeri](galeri.html) ve [dijital pano](kiosk.html)
- `css/` ve `js/`: ortak tasarım ve tarayıcı kodu
- `server.js` ve `server/`: yerel Express API ve SQLite veri katmanı
- `test/`: Node.js testleri

## Yerelde çalıştırma

Node.js 24 veya üzeri ve npm gerekir. Depoyu klonladıktan sonra proje kökünde:

```bash
npm ci
npm test
read -rsp "Yönetici parolası (en az 16 karakter): " ADMIN_PASSWORD
echo
export ADMIN_PASSWORD
npm start
```

Tarayıcıda http://127.0.0.1:3000/ adresini açın. Yönetim ve veri güvenliği ayrıntıları için [yönetici rehberine](ADMIN_REHBERI.md) bakın.

## Yayın ve veri

[GitHub Pages](https://suleyman2180.github.io/enderun-site/) statik arayüzü sunar; canlı yönetim/API hizmeti ayrı çalışır. Yerel SQLite verileri canlı başvurularla aynı değildir. Yerel parolaları, öğrenci ve başvuru kayıtlarını veya veri tabanı yedeklerini depoya eklemeyin. Canlı sistem üzerinde test için gerçek başvuru göndermeyin.

Bu belge mevcut kaynak ve yönetici rehberinden hazırlanmıştır; canlı dağıtım doğrulaması değildir.

## Geliştirme doğrulaması

`npm ci` ve `npm test` (Node.js 24+) ile geçici SQLite veritabanı ve sentetik DOM/başvurular üzerinden regresyon testleri çalışır. `DATA_DIR` halka açık statik dizinlerden ayrı olmalı; uygulama mevcut sembolik bağlantıların gerçek hedeflerini de kontrol eder. Gerçek başvuru bilgilerini test verisi olarak kullanmayın. Güncel çalışmalar ve kalan canlı ortam kontrolleri [handoff.md](handoff.md) içinde.

