# Mesopotamia · Cradle of Empires

**v1.1.0 · Türkçe, tek oyunculu, sıra tabanlı 3B strateji**

**İmparatorluklar** ile MÖ 1792’de bir hanedanın başına geçin. İki nehir arasındaki tarlaları sulayın, komşularınızla kalay ticareti yapın ve sınır şehirlerinde nüfuzunuzu artırın. On bir şehri yönetiminiz altında birleştirerek veya yazıcılarınızın destanlarını bütün ülkelere yayarak kazanabilirsiniz. Son şehrinizin düşmesi oyunu bitirir.

**Deniz Kavimleri** ile MÖ 1200’de kıyı savunmasını örgütleyin. Kilikya’dan Nil Deltası’na kadar uzanan ikmal hattını ve en az bir şehrinizi koruyarak Geç Tunç Çağı Çöküşü’nü atlatın.

İki senaryo da tarihsel kurgudur. Coğrafya ve mesafeler 32 × 22 hücreye uyarlanmıştır. Hükümdarlar, yapılar, siyasal sınırlar ve akınlar farklı dönemlerden seçilmiştir. Hükümdarların görev süreleri, yerleşimlerin önemi ve çıkarma tarihleri oyun için uyarlanmıştır.

![Babil Sarayı’nda bölge seçimi](docs/palace.webp)

[Sürüm geçmişi](CHANGELOG.md) · [Teknik envanter](docs/ARCHITECTURE_AND_ASSETS.md) · [Lisans](LICENSE)

## Başlangıç

**Hazır HTML** · `npm run offline` ile üretilen `Mesopotamia-v1.1.0.html` dosyasını cihazınıza indirip güncel bir WebGL 2 tarayıcısında açın. Kod, görseller, yazı tipleri ve lisanslar içine gömülüdür. Yerel HTML dosyalarını kısıtlayan kurumsal tarayıcılarda HTTP üzerinden sunulan sürümü kullanın.

**Statik paket** · `npm run build` ile üretilen `dist/` dizinindeki `index.html`, `assets/`, `licenses/` ile tüm görsel dosyalarını aynı dizin yapısıyla barındırma alanına kopyalayın. Dosyalar bir alan adının kökünde veya alt dizininde çalışır. HTTP(S) üzerinden `index.html` adresini açın. Sunucunun JS modülleri için doğru MIME türünü verdiğinden emin olun. Bir uygulama sunucusu, veritabanı, CDN veya API anahtarı gerekmez.

**Kaynak kod** · Node.js 22.12+ önerilir. Proje kökünde çalıştırın.

```sh
npm install
npm run dev
```

Terminaldeki yerel Vite adresini açın. Sürümü doğrulamak ve yayınlamak için şu komutlar kullanılabilir.

| Komut | Sonuç |
|---|---|
| `npm test` | Harita, ekonomi, savaş, diplomasi, kararlar, teknoloji, yasalar, zafer, yapay zekâ, kayıtlar, dokunmatik giriş ve ayrıntı düzeyleri için 96 otomatik test |
| `npm run build` | TypeScript denetimi ve `dist/` statik çıktısı |
| `npm run preview` | Mevcut `dist/` dizinini yerel HTTP ile sunar |
| `npm run offline` | Tüm çalışma zamanı bağımlılıkları gömülü `Mesopotamia-v1.1.0.html` üretir |
| `npm run format` | Prettier ile kaynak dosyaları biçimlendirir |

Tekrarlanabilir kurulum için kilit dosyasıyla `npm ci` da kullanılabilir. Geliştirme Node.js 24 ve npm 11 üzerinde yapıldı.

## Şehirlerinize yön verin

Sol üstteki hükümdar portresine basın veya **M** tuşunu kullanın. **Saray → Şehirler** ekranında bir şehir seçin. **Haritada göster** seçili şehri kameranın merkezine getirir. Şehir kartındaki **Bölge kur** düğmesi de doğrudan inşaat seçeneklerini açar.

Her şehirde bir kalıcı özel bölge kurabilirsiniz. Normal binalar için ayrıca **İnşa Et** seçeneği vardır. Örneğin Babil’de sulama kanalının tuz etkisini azaltmak için teras bahçeleri kurun. Uruk’ta arpa fazlasını çarşıyla gümüşe dönüştürün. Kuşatma beklediğiniz şehirde iç kaleyi, araştırmayı hızlandırmak istediğinizde kraliyet arşivini seçin. [Maliyetler ve süreler](docs/ECONOMY.md#özel-bölgeler) iki senaryoda da aynıdır.

**Saray → Hazine** her şehrin net üretimini, ordu giderlerini, dış ilişkileri ve tahmini stokları gösterir. Bir şehir adına basarak o şehrin yönetimine dönebilirsiniz. Şehir el değiştirirse inşaat ve yerel mimari korunur.

## Susa kuşatmasını oynayın

![Son hücumun kayıpları ve fetih koşulları](docs/battle.webp)

1. [Susa · Son hücum](docs/Kusatma.json) dosyasını indirin. **Kayıtlı Oyunlar → JSON içe aktar → Yükle** yolunu izleyin.
2. Babil’in mızraklı piyadesi seçili gelir. **Susa** adına basın. Saldırıyı onaylamadan önce her iki tarafın kaybını ve fetih sonucunu görebilirsiniz.
3. **Vazgeç** seçerseniz birlik yerinde kalır ve hareket hakkı korunur. **Şehri fethet** ile son 9 savunmayı da indirin. Şehir 50 savunma ve 65 sadakatle Babil’e katılır.
4. Başka bir taktik denemek için kaydı tekrar yükleyin. Tam hareket hakkına sahip birliği **Mevzilen** emriyle savunmaya geçirin. O tur 8 ek savunma kazanır. Hayatta kalırsa tur sonunda en fazla 8 can yeniler.

## Deniz Kavimleri

![Nil Deltası’na yaklaşan gemiler ve Memfis](docs/delta.webp)

**Yeni Oyun → Deniz Kavimleri** yolunu izleyin. Beş devlet de tunç metalürjisi ve yazıcı okullarıyla başlar. Bir tur bir mevsimdir. Klasik seferin fetih ve itibar hedefleri yerine, 18 mevsimin sonunda hâlâ en az bir şehriniz olması ve en az iki zamanında sevkiyat yapmanız gerekir. Sonuç 19. turun başında gösterilir. İki kıyı yardımsız kaldığında veya son şehir düştüğünde daha erken kaybedersiniz.

| Kıyı | Sevkiyat yapılabilen turlar | Çıkarma | Yardım yoksa birlik sayısı |
|---|---|---|---|
| Kilikya | 1–4 | 5. tur | 3 |
| Levant | 5–9 | 10. tur | 4 |
| Nil Deltası | 10–14 | 15. tur | 5 |

**V** tuşu veya sağ üstteki gemi simgesi kıyıların durumunu gösterir. Kıyı adına basarak haritada konuma gidebilirsiniz. Her dönemde bir sevkiyat yapılabilir. Ödeme hemen alınır. Yardım düşman sayısını bir azaltır, stok kaybını önler ve seçtiğiniz desteği uygular. Şehir ve birlik değerleri 100’ü aşmaz.

| Yardım | Maliyet | Hemen uygulanan etki |
|---|---|---|
| Tahıl kervanı | 55 arpa, 10 kereste | Her şehre +10 sadakat |
| Tunç silahlar | 18 bakır, 6 kalay | Her şehre +25 dayanıklılık |
| Paralı muhafızlar | 35 gümüş | Her birliğe +30 can |

Yardım ulaşmayan çıkarmalarda en fazla 30 arpa, 5 kalay ve 10 gümüş kaybedersiniz. İç bölgelerdeki devletler de ticaretin kesilmesinden etkilenir. Donanma, yaklaşan akının görsel işaretidir. Çatışmalar kıyıya çıkan kara birlikleriyle yapılır.

**Son sevkiyatı deneyin.** [Nil Deltası örnek kaydını](docs/Nil.json) indirin. **Kayıtlı Oyunlar → JSON içe aktar → Yükle** ile Mısır’ın 14. turunu açın. Kilikya’ya yardım ulaştı, Levant’a ulaşmadı. 15. turdan önce Nil Deltası’na yardım gönderin. Alternatif sonucu görmek için dosyayı tekrar yükleyip doğrudan turu bitirin.

![Nil Deltası için son sevkiyat seçimi](docs/collapse.webp)

## İlk klasik sefer

**Yeni Oyun → İmparatorluklar** ile Babil, Asur, Hitit, Mısır veya Elam’ı seçin. Her devletin hükümdarını, başkentini, başlangıçtaki şehir sayısını ve üretim avantajını karşılaştırabilirsiniz. Diğer devletleri yapay zekâ yönetir.

| Seçim | Oyuna etkisi |
|---|---|
| Sefer adı | Kayıtları ayırt etmek için kullanılır. Boş bırakılırsa medeniyetin adından üretilir. |
| Kolay / Normal / Zor | Yalnız sizin başlangıç stoklarınızı etkiler. Kolayda %50 fazla, zorda %25 az kaynakla başlarsınız. Varsayılan ayar Normal’dir. |
| İstilacı akınları | Kapalı, 4 turda bir veya 6 turda bir. Varsayılan aralık 6 turdur. Diğer devletler her ayarda savaş açabilir. |
| Kültürel zafer | Yeni oyunlarda açıktır. Yalnız fetihle kazanmak istiyorsanız kapatın. Araştırma, yasalar ve nüfuz iki seçenekte de çalışır. |

1. **Oyunu Başlat** ile başkentinizin çevresine bakın. Bu örnekte Babil’i yönetiyorsunuz. Sol üstteki **Araştırma seç** düğmesinden bir hedef belirleyin.
2. **İnşa Et → Sulama Kanalı** ile tarlaların üretimini artırın. Arpa verimi tuz arttıkça düşer. Şehir kartından sulamayı geçici olarak kapatın. Şehir kartı yerel üretimi, üst çubuk ordunun ve Karum’un da dahil olduğu ulusal bilançoyu gösterir.
3. **Diplomasi ve Ticaret → Asur → Karum ticareti → Karum kur** ile her tur üç kil karşılığı üç kalay alın. Gümüş kazancı ve rotayı izleyin. Stoklar tükenirse kervan bekler. Ticaret ortağınızın stokunu da kontrol edin.
4. **Birlik Eğit** ile savaş arabası, piyade, okçu veya koçbaşı çıkarın. Birliği seçin ve ilerlemek istediğiniz hücreye veya düşman sancağına basın. Menzil dışındaysa birlik o turda gidebildiği kadar yaklaşır. Bir devlete saldırmak için önce savaş ilan edin. Bir şehri almak için bitişiğinden son darbeyi indirin. Birliklerinizi desteksiz bırakmayın.
5. **Katmanlar** menüsünden kültür, ticaret ve tuzlanmayı izleyin. Kültürde renk baskın ülkeyi, şehir etiketindeki yüzde sadakati gösterir. Tapınak, ziggurat ve kil tablet arşivi komşuları etkiler. Sadakati biten garnizonsuz bir şehir en güçlü kültüre katılır.
6. **Turu Bitir** üretimi işler ve rakipleri harekete geçirir. Bir tur bir mevsimdir. Varsayılan ayarlarda Amurrular 6. turda, Gutiler 12. turda gelir. Sonraki akınlarda da sıra değişmez. Olayları günlükten takip edin.

![Babil, Uruk ve Susa arasında birinci tur](docs/preview.webp)

## Bilgelik Evi

![Bilgelik Evi ve Destan geleneğine giden araştırma yolu](docs/academy.webp)

**Kültürel zaferi bir turda deneyin.** [Babil · Destanın son tableti](docs/Babil.json) kaydını indirin. **Kayıtlı Oyunlar → JSON içe aktar → Yükle** ile açın. 22. turda 342 itibarınız var. **R → Kültürel zafer** ile diğer devletlerin durumuna bakın. Haritaya dönüp **Turu Bitir** düğmesine basın. İki arşivi koruduğunuz için itibarınız 360’a ulaşınca kazanırsınız.

**R** ile Bilgelik Evi’ni açın. İleri bir hedef seçerseniz önkoşullar kendiliğinden sıraya girer. Hedef değiştirince yarım kalan konuların puanları saklanır. Son konu bitince yeni bir hedef seçin. Araştırma yokken bilgi birikmez.

| Araştırma sırası | Stratejik etkisi |
|---|---|
| Tunç metalürjisi → Kuşatma mühendisliği → Demir Çağı | Dökümhaneler daha fazla kalay üretir. Birlikleriniz ve şehir saldırıları güçlenir. |
| Gelişmiş drenaj → Altmışlık astronomi → Hasat takvimi | Kanallar daha az tuz bırakır. **F** veya haritadaki tarihle açılan takvim üç mevsim sonrasına kadar havayı gösterir. Hasat takvimi fırtınanın arpa kaybını önler. |
| Yazıcı okulları → Yazılı hukuk → Destan geleneği | Arşivlerin bilgi üretimi iki katına çıkar. Bir yasa ilan edebilirsiniz. Tapınakların nüfuzu artar ve devlet her tur 4 ek itibar kazanır. |

**Yasalar** sekmesinde tahıl güvencesi, yerel mahkemeler veya pazar vergisinden birini seçin. Etkisi tüm şehirlerinize uygulanır. Bir yasayı ilan ettikten, değiştirdikten veya kaldırdıktan sonra yeni bir karar için dört tur bekleyin. Hukuk steli ayrı bir karardır.

**Kültürel zafer** için aynı tur sonunda en az 360 itibar, iki farklı şehirde kil tablet arşivi ve tamamlanmış Destan geleneği gerekir. Rakipler de bu yolla kazanabilir. Birden çok devlet koşulları sağlarsa itibarı daha yüksek olan kazanır. Eşitlikte sıra Babil, Asur, Hitit, Mısır ve Elam’dır. Aynı turdaki fetih veya son şehir kaybı önce sonuçlanır.

![Babil seferinde son turdan önce beş devletin itibarı](docs/ranking.webp)

## Diplomasi ve günlük yaşam

Diplomasi ekranında bir rakibi seçtiğinizde hükümdarın önceliklerini görebilirsiniz. Bu eğilimler yeni seferlerde geçerlidir. Açlık, düşman yakınlığı ve şehir sadakati planları değiştirebilir.

| Devlet | Başlıca tercihleri |
|---|---|
| Babil | Arşiv, tapınak ve okçularla şehir savunması |
| Asur | Dökümhane, koçbaşı ve zayıf sınırlara sefer |
| Hitit | Sur, savaş arabası ve düşman okçularını hedefleme |
| Mısır | Sulama, tahıl ve kıyıya yaklaşan düşmana karşı savunma |
| Elam | Pazar, bakır ticareti ve hanedan evliliği |

![Babil ve Asur arasında savunma ittifakı görüşmesi](docs/diplomacy.webp)

**Hızlı deneme** · [Susa önlerinde](docs/Susa.json) kaydını indirin. **Kayıtlı Oyunlar → JSON içe aktar → Yükle** ile açın. Babil ordusu Elam’ın başkentini kuşatmış durumda. **T → Elam → Haraç** veya **Vasallık** seçeneklerinden birini mühürleyin. Diğer sonucu denemek için aynı elle kaydı yeniden açabilirsiniz.

**T** ile bir devlet ve görüşme konusu seçin. Sağdaki kil tablette koşulları okuyun. **Tableti mühürle** ile antlaşmayı yürürlüğe koyun. Geçerli antlaşmaları ve kalan mütareke süresini **G** ile görebilirsiniz. Bir devlete karşı aynı anda bir siyasi antlaşma ve bir Karum yürürlükte olabilir.

| Seçim | Koşulu ve sonucu |
|---|---|
| Savunma ittifakı | 12 gümüş ödeyin. Saldırıya uğradığınızda müttefikiniz yardıma gelir. Saldırganla imzalanmış siyasi antlaşma veya mütareke bu yükümlülüğü sınırlar. |
| Hanedan evliliği | Karum ortağınıza 20 gümüşlük düğünle bağlanın. İki taraf her tur 2 ek gümüş alır. Her hanedan yalnız bir evlilik yapabilir. |
| Haraç | Savaşan rakibinizin hazinesinden 20 gümüş alıp altı tur mütareke sağlayın. |
| Vasallık | Savaşı bitirin ve karşılıklı koruma karşılığında her tur vasalın ödeyebildiği kadar, en çok 4 gümüş alın. |

Haraç ve vasallık için ordunuzun toplam canı rakibinkinden yüksek olmalı ve rakibin en az bir şehrinin dayanıklılığı 100’ün altında olmalıdır. Siyasi antlaşma yürürlükteyken taraflar birbirine savaş açamaz. Mütareke erken bitirilemez. Vasal kendi şehirlerini yönetmeye devam eder.

![Uruk halkı taşkına karşı yardım istiyor](docs/flood.webp)

3. turda **taşkın**, 6. turda **kuraklık**, 9. turda **tüccar loncası**, 12. turda **hukuk steli** hakkında karar verirsiniz. Her olayın üç seçeneği vardır. Bedel ve beklenen etkiler seçimin altında görünür. Haritayı incelemek için pencereyi kapatabilir, **Karar Ver** ile görüşmeye geri dönebilirsiniz. Bir kararı uyguladıktan sonra sıradaki tura geçin.

Bu döngü 12 turda bir tekrar eder. 32 gümüş ödeyip hukuk stelini ilan ettiğinizde şehirleriniz her tur 2 ek sadakat kazanır ve bu konu yeniden gündeme gelmez.

## Kaydetme ve devam etme

Kayıt biçimi 5, önceki dört biçimi açar. Özel bölgeler, kalan inşaat süreleri ve mevzi emirleri kaydedilir. 1–4 biçimlerinden yüklenen seferlerde oyuncu bölge kurabilir. Rakipler bu seferlerde yeni bölgelere yatırım yapmaz. v0.1.1 ve v0.2 seferlerinde yalnız fetihle kazanma kuralı korunur. Araştırmaya kaldığınız turda başlarsınız. v0.3 seferlerinde kültürel zafer ayarı, araştırmalar, itibar ve yasalar korunur. Eski kayıtlar önceki rakip davranışlarıyla devam eder. Yeni kayıtlar senaryoyu ve sevkiyatları da saklar. Eski sürüme geri dönecekseniz önce eski sürümden JSON yedeği alın.

- **Devam Et** öncelikle en son oynadığınız, henüz sonuçlanmamış seferi açar. Oyun turu, birliklerin kalan hareket hakları, kaynaklar, şehirler, diplomasi, olay günlüğü, kamera, katman ve seçiminiz korunur.
- **Otomatik kayıt** yeni sefer için ayrı bir yer açar. Başarılı emirler ve tur sonu hemen kaydedilir. Yeni bir oyun açtığınızda eski sefere **Kayıtlı Oyunlar** üzerinden dönebilirsiniz.
- **Esc → Oyunu Kaydet** ile örneğin bir kuşatmadan önce adlandırılmış bir kayıt oluşturun. Bu kaydı yüklediğinizde yeni bir otomatik kayıt açılır. İlk kopya korunur.
- **Kayıtlı Oyunlar** ekranında indirme simgesiyle JSON yedeği alın. Başka bir cihazda **JSON içe aktar → Yükle** ile devam edin. En fazla 512 KiB büyüklüğünde ve bu haritayla uyumlu kayıtlar kabul edilir. Silme işlemi için onay istenir.

Kayıtlar aynı cihaz, tarayıcı profili ve site adresiyle erişilebilen yerel depoda tutulur. Site verilerini temizlemeden, farklı bir adrese geçmeden veya özel pencereyi kapatmadan önce JSON yedeği alın. Yerel dosyalarda depolama desteği tarayıcıya bağlıdır. Depolama engellenirse veya kota dolarsa oyun uyarı verir ve oturum boyunca bellekten yedek indirmenize izin verir.

### Kontroller

| Eylem | Kontrol |
|---|---|
| Kamerayı taşı | Tek parmakla veya fareyle sürükle, WASD veya küçük harita |
| Yakınlaş ve uzaklaş | İki parmak, tekerlek veya + / − |
| Kamera eğimi | Q / E, sağ düğmeyle sürükle veya Ayarlar |
| Başkent ve seçim | Home veya küçük haritadaki pusula, hedef simgesi |
| Deniz Kavimleri ve sevkiyatlar | Gemi simgesi veya V |
| Saray, şehir yönetimi ve hazine | Hükümdar portresi veya M |
| Bilgelik Evi, gök takvimi | R, F |
| Diplomasi, şehirler, birlikler | T, C, B |
| Günlük, katmanlar, yardım | G, L, H |
| Oyun menüsünü aç veya bir önceki ekrana dön | Esc |
| Oyunu kaydet / kayıtlı oyunları aç | K / Y |
| Tur sonu veya bekleyen kararı aç | Enter, Turu Bitir veya Karar Ver |

Web Audio ilk tıklama veya tuşla başlar. Hoparlör menüsü ses düzeyini ve sessize almayı kontrol eder. Rüzgâr, nehir, sazlık, kuşlar, böcekler, ateş, çekiç, yağmur, gök gürültüsü ve fırtına filtrelenmiş gürültüyle üretilir. Hareket ve çarpışma efektleri olaylara bağlıdır. Ses şiddeti ve stereo konum kamera ile değişir. Müzik, melodi, ses kaydı veya harici ses isteği yoktur.

## Çizim ve kaynaklar

Three.js r180 ve WebGL 2 üzerinde ACES Filmic kullanılır. Aşağıdaki MIT lisanslı çalışmalar uyarlandı. GLSL dosyalarının başında kaynak bağlantısı ve yazar bilgisi, `src/shaders/references/` ile yayınlanan `licenses/` dizinlerinde lisans metinleri bulunur.

| Dosya | Kaynak ve yazar | Uyarlama |
|---|---|---|
| `water.glsl` | [Three.js Water.js](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/objects/Water.js) · Three.js yazarları, Slayvin, Lee Stemkoski, Jonas Wagner | Akış doğrultusunda UV, deniz dalgası, Fresnel, gölge, derinliğe göre renk, kıyı köpüğü |
| `terrain.glsl` | [Ashima Arts webgl-noise](https://github.com/ashima/webgl-noise/blob/master/src/noise2D.glsl) · Ian McEwan ve Ashima Arts | Simplex tabanlı kum sırtları, nem, eğim ve yükseklikle yüzey geçişleri |
| `atmosphere_sky.glsl` | [Three.js Sky.js](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/objects/Sky.js) · Three.js yazarları, Simon Wallner, [Preetham modeli](http://simonwallner.at/project/atmospheric-scattering/) | Rayleigh ve Mie saçılımı, güneş açısı ve ufuk rengi |
| `fog_haze.glsl` | [Godot 4.4 ileri çizim shader’ı](https://github.com/godotengine/godot/blob/4.4/servers/rendering/renderer_rd/shaders/forward_clustered/scene_forward_clustered.glsl) · Godot Engine katkıcıları, Juan Linietsky, Ariel Manzur | Yükseklik düşümü, nehir sisi, mesafe ve sıcak hava pusu |

Arazi yükseklikleri, bitkiler, şehirler, kervanlar, tekneler, askerler ve küçük harita oyun içinde üretilir. Şehir yönetimindeki Mezopotamya, Anadolu ve Nil manzaraları bu proje için oluşturulmuş durağan illüstrasyonlardır. İki dönemin on hükümdar portresi ile dört birlik ve dört bölge illüstrasyonu bu oyun için üretildi. Portreler sanatçı yorumudur. Kaynak ve devlet simgeleri özel SVG’lerdir. Diğer simgeler Lucide, yerel yazı tipleri Cinzel, Alegreya ve Source Sans 3’tür. Antlaşmalardaki çivi yazısı işaretleri Noto Sans Cuneiform ile çizilir. Tablet başlığı konuya göre değişen simgesel bir düzenlemedir. Antlaşma metinleri Türkçedir. Bunların lisansları `public/licenses/` altındadır.

## Teknik notlar

- [Mimari ve varlık envanteri](docs/ARCHITECTURE_AND_ASSETS.md) ile [TypeScript sözleşmeleri](src/types/index.ts)
- [Ekonomi, Karum ve kültür](docs/ECONOMY.md)
- [Savaş kuralları ve tur sırası](docs/COMBAT.md)
- [Antlaşma testleri](tests/treaties.test.ts) ve [karar testleri](tests/decisions.test.ts)
- [Araştırma ve zafer testleri](tests/knowledge.test.ts) ile [üretim ve savaş etkileri](tests/impacts.test.ts)
- [Çöküş senaryosu](tests/collapse.test.ts), [rakipler](tests/strategy.test.ts), [dokunmatik giriş](tests/inputs.test.ts) ve [ayrıntı düzeyi](tests/detail.test.ts) testleri
- [Bölgeler ve bütçe](tests/districts.test.ts), [taktik emirler](tests/tactics.test.ts), [mimari](tests/architecture.test.ts) ve [muharebe efektleri](tests/effects.test.ts) testleri
- [Senaryo testleri](tests/campaign.test.ts) ve [kayıt testleri](tests/session.test.ts)

En iyi sonuç için donanım hızlandırmalı masaüstü tarayıcı kullanın. Yazılımsal WebGL’de sabit arazi önbelleğe alınır. Özellikle yaklaşırken, haritayı taşırken ve tur değişiminde kare hızı düşebilir. Dar ekranlarda küçük harita gizlenir.

## Sürüm yol haritası

- **v0.1 · Oynanabilir demo** — Beş devlet, on bir şehir, altıgen dünya, dört birlik türü, sekiz yapı, iki istila dalgası, kaynaklar, ticaret, kültür, doğal sesler, fetih ve yenilgi.
- **v0.1.1 · Sefer yönetimi** — Açılış menüsü, başlangıç ayarları, oyun menüsü, otomatik ve elle kayıt, JSON yedekleri ve kaldığınız yerden devam etme.
- **v0.2.0 · Diplomasi ve günlük yaşam** — Çivi yazılı antlaşmalar, ittifaklar, haraç, vasallık ve hanedan evlilikleri. Taşkın, kuraklık, tüccar loncası ve hukuk steli kararları.
- **v0.3.0 · Teknoloji, hukuk ve kültür** — Tunç metalürjisi, drenaj, 60 tabanlı takvim ve astronomi, kuşatma mühendisliği, demir çağına geçiş ve kültürel zafer.
- **v1.0.0 · Tam sürüm ve senaryo paketi** — Deniz Kavimleri ve Geç Tunç Çağı Çöküşü senaryosu, farklı stratejik yapay zekâ kişilikleri, ayrıntı düzeyleri, örnekli çizim optimizasyonları, kapsamlı dokunmatik ve geniş ekran desteği.
- **v1.1.0 · Saray ve taktik muharebe** — Şehir uzmanlıkları ve çok turlu inşaat, hazine defteri, iki dönem için hükümdar portreleri, yerel mimari, saldırı önizlemesi, savaş efektleri ve mevzilenme.
