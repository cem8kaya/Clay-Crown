# Mesopotamia · Cradle of Empires

**v0.1.0 · Türkçe, tek oyunculu, sıra tabanlı 3B strateji**

MÖ 1792’de bir hanedanın başına geçin. İki nehir arasındaki tarlaları sulayın, komşularınızla kalay ticareti yapın ve sınır şehirlerinde nüfuzunuzu artırın. On bir şehri yönetiminiz altında birleştirdiğinizde kazanırsınız. Son şehrinizin düşmesi oyunu bitirir.

Bu bir tarihsel kurgu senaryosudur. Coğrafya ve mesafeler 32 × 22 hücreye uyarlanmıştır. Hükümdarlar, yapılar, siyasal sınırlar ve akınlar farklı dönemlerden seçilmiştir. Özellikle MÖ 1792’deki siyasi durumu tam olarak yansıtmaz.

![Babil, Uruk ve Susa arasında birinci tur](docs/preview.webp)

[Sürüm geçmişi](CHANGELOG.md) · [Teknik envanter](docs/ARCHITECTURE_AND_ASSETS.md) · [Lisans](LICENSE)

## Başlangıç

**Hazır HTML** · `npm run offline` ile üretilen `Mesopotamia-v0.1.html` dosyasını cihazınıza indirip güncel bir WebGL 2 tarayıcısında açın. Kod, görseller, yazı tipleri ve lisanslar içine gömülüdür. Yerel HTML dosyalarını kısıtlayan kurumsal tarayıcılarda HTTP üzerinden sunulan sürümü kullanın.

**Statik paket** · `npm run build` ile üretilen `dist/` dizinindeki `index.html`, `assets/`, `licenses/` ile tüm görsel dosyalarını aynı dizin yapısıyla barındırma alanına kopyalayın. Dosyalar bir alan adının kökünde veya alt dizininde çalışır. HTTP(S) üzerinden `index.html` adresini açın. Sunucunun JS modülleri için doğru MIME türünü verdiğinden emin olun. Bir uygulama sunucusu, veritabanı, CDN veya API anahtarı gerekmez.

**Kaynak kod** · Node.js 22.12+ önerilir. Proje kökünde çalıştırın.

```sh
npm install
npm run dev
```

Terminaldeki yerel Vite adresini açın. Sürümü doğrulamak ve yayınlamak için şu komutlar kullanılabilir.

| Komut | Sonuç |
|---|---|
| `npm test` | 11 otomatik harita, ekonomi, savaş, kültür, ticaret ve yapay zekâ testi |
| `npm run build` | TypeScript denetimi ve `dist/` statik çıktısı |
| `npm run preview` | Mevcut `dist/` dizinini yerel HTTP ile sunar |
| `npm run offline` | Tüm çalışma zamanı bağımlılıkları gömülü `Mesopotamia-v0.1.html` üretir |
| `npm run format` | Prettier ile kaynak dosyaları biçimlendirir |

Tekrarlanabilir kurulum için kilit dosyasıyla `npm ci` da kullanılabilir. Geliştirme Node.js 24 ve npm 11 üzerinde yapıldı.

## İlk sefer

1. Açılışta Babil seçilidir. Sol üstteki sancaktan Asur, Hitit, Mısır veya Elam’ı da seçebilirsiniz. Diğer devletleri yapay zekâ yönetir.
2. **İnşa Et → Sulama Kanalı** ile tarlaların üretimini artırın. Arpa verimi tuz arttıkça düşer. Şehir kartından sulamayı geçici olarak kapatın. Şehir kartı yerel üretimi, üst çubuk ordunun ve Karum’un da dahil olduğu ulusal bilançoyu gösterir.
3. **Diplomasi ve Ticaret → Asur → Karum kur** ile her tur üç kil karşılığı üç kalay alın. Gümüş kazancı ve rotayı izleyin. Stoklar tükenirse kervan bekler. Ticaret ortağınızın stokunu da kontrol edin.
4. **Birlik Eğit** ile savaş arabası, piyade, okçu veya koçbaşı çıkarın. Birliği seçin ve ilerlemek istediğiniz hücreye veya düşman sancağına basın. Menzil dışındaysa birlik o turda gidebildiği kadar yaklaşır. Bir devlete saldırmak için önce savaş ilan edin. Bir şehri almak için bitişiğinden son darbeyi indirin. Birliklerinizi desteksiz bırakmayın.
5. **Katmanlar** menüsünden kültür, ticaret ve tuzlanmayı izleyin. Kültürde renk baskın ülkeyi, şehir etiketindeki yüzde sadakati gösterir. Tapınak, ziggurat ve kil tablet arşivi komşuları etkiler. Sadakati biten garnizonsuz bir şehir en güçlü kültüre katılır.
6. **Turu Bitir** üretimi işler ve rakipleri harekete geçirir. Bir tur bir mevsimdir. Amurrular 6. turda, Gutiler 12. turda gelir. Her altı turda bir akın tekrarlanır. Olayları günlükten takip edin.

### Kontroller

| Eylem | Fare veya klavye |
|---|---|
| Kamerayı taşı | Sürükle, WASD veya küçük harita |
| Yakınlaş ve uzaklaş | Tekerlek veya + / − |
| Kamera eğimi | Q / E, sağ düğmeyle sürükle veya Ayarlar |
| Başkent ve seçim | Home veya küçük haritadaki pusula, hedef simgesi |
| Diplomasi, şehirler, birlikler | T, C, B |
| Günlük, katmanlar, yardım | G, L, H |
| Menüyü kapat veya seçimi kaldır | Esc |
| Tur sonu | Enter veya Turu Bitir |

Web Audio ilk tıklama veya tuşla başlar. Hoparlör menüsü ses düzeyini ve sessize almayı kontrol eder. Rüzgâr, nehir, sazlık, kuşlar, böcekler, ateş, çekiç, yağmur, gök gürültüsü ve fırtına filtrelenmiş gürültüyle üretilir. Hareket ve çarpışma efektleri olaylara bağlıdır. Ses şiddeti ve stereo konum kamera ile değişir. Müzik, melodi, ses kaydı veya harici ses isteği yoktur.

## Çizim ve kaynaklar

Three.js r180 ve WebGL 2 üzerinde ACES Filmic kullanılır. Aşağıdaki MIT lisanslı çalışmalar uyarlandı. GLSL dosyalarının başında kaynak bağlantısı ve yazar bilgisi, `src/shaders/references/` ile yayınlanan `licenses/` dizinlerinde lisans metinleri bulunur.

| Dosya | Kaynak ve yazar | Uyarlama |
|---|---|---|
| `water.glsl` | [Three.js Water.js](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/objects/Water.js) · Three.js yazarları, Slayvin, Lee Stemkoski, Jonas Wagner | Akış doğrultusunda UV, deniz dalgası, Fresnel, gölge, derinliğe göre renk, kıyı köpüğü |
| `terrain.glsl` | [Ashima Arts webgl-noise](https://github.com/ashima/webgl-noise/blob/master/src/noise2D.glsl) · Ian McEwan ve Ashima Arts | Simplex tabanlı kum sırtları, nem, eğim ve yükseklikle yüzey geçişleri |
| `atmosphere_sky.glsl` | [Three.js Sky.js](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/objects/Sky.js) · Three.js yazarları, Simon Wallner, [Preetham modeli](http://simonwallner.at/project/atmospheric-scattering/) | Rayleigh ve Mie saçılımı, güneş açısı ve ufuk rengi |
| `fog_haze.glsl` | [Godot 4.4 ileri çizim shader’ı](https://github.com/godotengine/godot/blob/4.4/servers/rendering/renderer_rd/shaders/forward_clustered/scene_forward_clustered.glsl) · Godot Engine katkıcıları, Juan Linietsky, Ariel Manzur | Yükseklik düşümü, nehir sisi, mesafe ve sıcak hava pusu |

Arazi yükseklikleri, bitkiler, şehirler, kervanlar, tekneler, askerler ve küçük harita oyun içinde üretilir. Şehir yönetimindeki Mezopotamya, Anadolu ve Nil manzaraları bu proje için oluşturulmuş durağan illüstrasyonlardır. Kaynak ve devlet simgeleri özel SVG’lerdir. Diğer simgeler Lucide, yerel yazı tipleri Cinzel, Alegreya ve Source Sans 3’tür. Bunların lisansları `public/licenses/` altındadır.

## Teknik notlar

- [Mimari ve varlık envanteri](docs/ARCHITECTURE_AND_ASSETS.md) ile [TypeScript sözleşmeleri](src/types/index.ts)
- [Ekonomi, Karum ve kültür](docs/ECONOMY.md)
- [Savaş kuralları ve tur sırası](docs/COMBAT.md)
- [Tekrarlanabilir senaryo testleri](tests/campaign.test.ts)

En iyi sonuç için donanım hızlandırmalı masaüstü tarayıcı kullanın. Yazılımsal WebGL’de sabit arazi önbelleğe alınır. Özellikle yaklaşırken, haritayı taşırken ve tur değişiminde kare hızı düşebilir. Dar ekranlarda küçük harita gizlenir. İlerleme bellekte tutulur. **Yenileme veya yeni oyun mevcut ilerlemeyi siler.**

## Sürüm yol haritası

- **v0.1 · Oynanabilir demo** — Beş devlet, on bir şehir, altıgen dünya, dört birlik türü, sekiz yapı, iki istila dalgası, kaynaklar, ticaret, kültür, doğal sesler, fetih ve yenilgi.
- **v0.2 · Diplomasi ve günlük yaşam** — Çivi yazılı antlaşmalar, ittifaklar, haraç, vasallık ve hanedan evlilikleri. Taşkın, kuraklık, tüccar loncası ve hukuk steli kararları.
- **v0.3 · Teknoloji, hukuk ve kültür** — Tunç metalürjisi, drenaj, 60 tabanlı takvim ve astronomi, kuşatma mühendisliği, demir çağına geçiş ve kültürel zafer.
- **v1.0 · Tam sürüm** — Deniz Kavimleri ve Geç Tunç Çağı Çöküşü senaryosu, farklı stratejik yapay zekâ kişilikleri, LocalStorage ve JSON aktarımı, ayrıntı düzeyleri, örnekli çizim optimizasyonları, kapsamlı dokunmatik ve geniş ekran desteği.

