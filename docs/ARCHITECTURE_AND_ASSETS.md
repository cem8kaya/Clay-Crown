# Mesopotamia · Cradle of Empires

## v0.1 üretim planı ve envanter

Arayüz sözleşmeleri `src/types/index.ts` dosyasında yer alır. Ana uygulama, altı modülden gelen durum değişikliklerini tek noktada birleştirir. Oyun tüm varlıkları ile statik olarak sunulur. Durum bellekte tutulur ve sunucuya gönderilmez.

1. **Shader ve ışık** · `src/shaders/`. water.glsl deniz ve kıvrımlı nehirler için akış yönü, derinlik, Fresnel, parlama ve kıyı köpüğü kullanır. terrain.glsl kumul sırtları, alüvyon nemi, eğim ve yüksekliğe göre kaya, çimen ve toprak geçişi içerir. Altıgen çizgileri ayrı açılıp kapanır. atmosphere_sky.glsl Rayleigh ve Mie saçılımı ile sabah, öğle ve akşam güneşini işler. fog_haze.glsl vadi sisi ve sıcak mesafe pusunu ACES ile birleştirir. Uygulanan açık kaynakların yazarı ve bağlantısı her dosyanın başında tutulur.
2. **Dünya** · `src/world/`. Sivri uçlu satır kaydırmalı altıgenler, tek satırlar sağa yarım kayar. Birim yarıçaplı altıgenlerin x ekseni doğu, z ekseni güney, y ekseni yüksekliktir. 32 × 22 oyun alanı coğrafi bir yorumdur. Anadolu, Levant, Nil deltası, iki kıvrımlı nehir (Dicle ve Fırat), Zagros ve Basra Körfezi, Akdeniz ve Nil kolu bulunur. Deniz, bataklık, alüvyon, çöl, step, dağ, dağ etekleri ve kıyılar deterministik oluşturulur. Nehir yatağı karadaki hücreleri keser. Başlangıç başkentleri Babil (19,13), Asur (19,7), Hattuşa (10,4), Memfis (4,17), Susa (24,14). Atanmış ikincil kentler Uruk (20,16), Mari (14,10), Ninova (21,5), Karkamış (13,6), Teb (5,20), Anşan (27,16). Düğümler arpa, kil, bakır, kalay, kereste ve gümüştür. Kerpiç evler, üç kademeli ziggurat, sur, hurmalık, tarla, kanal, maden, taş ocağı, dört ordu tipi, kervan ve kamış tekne geometrileri prosedüreldir. InstancedMesh, mevsim renkleri, hareketli ticaret ve tekne, WASD, fare, eğim ve yumuşak kamera. Dünya ve katmanlar tek veri kümesinden çizilir.
3. **Ekonomi ve kültür** · `src/engine/`. Beş ülkenin ad, hükümdar, renk ve avantaj profilleri, şehir üretimi, stok ve tüketim, nüfus, kıtlık, sulama, tuzlanma ve ıslah. Ziggurat, tapınak, arşiv, kanal, tahıl ambarı, dökümhane, kerpiç sur ve Karum pazarı maliyet ve etkileri. Karum rotası, tur başına takas, kültür baskısı ve sadakatle el değiştirme.
4. **Askerî simülasyon** · `src/simulation/`. Mızraklı, tunç savaş arabası, okçu, koçbaşı tablosu. Eğitim ve arazi maliyetli A*, menzil, karşı birlik ve savunma bonusları, kuşatma ve fetih, barış, Karum, savaş ve devlet yapay zekâsı. Harita kenarından Amurru ve Guti dalgaları. Yenilgi ve fetih denetimi.
5. **Doğal ortam** · `src/audio/`. Web Audio ile rüzgâr, nehir, sazlık, doğal kuş ve böcek, yağmur, gök gürültüsü, kum fırtınası, şehir uğultusu, çekiç ve ateş, toprak adımları, teker, su, kalkan ve ok. Kamera uzaklığı, biyom ve pan, hava, kullanıcı etkileşimi ve ses düzeyi. Müzik yok.
6. **HUD** · `src/ui/`. Kaynaklar ve gelir, devlet ve şehir seçimi, üretim, bina ve birlik listeleri, komuta ve ticaret pencereleri, harita filtreleri, olaylar, tarih ve tur, yardım ve ses. Antik harita ve kil tonları, bronz kenarlar, lapis sancaklar. Yerel yazı tipleri, özgün simgeler, kent illüstrasyonu ve dinamik küçük harita.

## Veri akışı

`src/main.ts` haritayı bir kez üretir ve oyunu kurar. Durum küçük ve seri hale getirilebilir. Kullanıcı emirleri doğrulandıktan sonra durum yerinde güncellenir. Seçim, katman, önizleme, kamera ve ses kullanıcıya özeldir. Kimlikler tekildir. Şehir ve birlikler birer hücre kimliği taşır. Ekonomi ve yapay zekâ hamlelerinden sonra hareket puanları tazelenir ve tur artırılır. Yeni turun başlangıcında istila ve hava koşulları hesaplanır. Ticaret ve savaş durumları simetriktir. Kaynak adları ve profiller tektir. Oyun kuralları çizim veya sesten bağımsız çalışır.

## Modüller arası sözleşmeler

Tek bir hücre `tiles[id]` ile bulunur. `tileId(q, r) = r × 32 + q`. Nehir noktaları dünya birimlerinde x ve z değerleridir. Şehir dayanıklılığı, birlik sağlığı, sadakat ve tuzlanma 0–100 arasındadır. Stoklar negatif olamaz. İlk tur MÖ 1792 ilkbaharıdır.

| Dizin | Başlıca işlevler | Veri akışı |
|---|---|---|
| `types` | `coords`, `tileId`, `distance`, `relation`, `log` | `hex.ts` koordinat, mesafe, devlet çifti ve olay kaydı yardımcılarını sağlar. |
| `shaders` | `createMaterials` | Araziye doğrusal RGB ve `moisture` özniteliği verilir. Nehir UV eksenleri yatak genişliği ve akış boyunca mesafedir. `riverAlpha` haliçte suyu denize karıştırır. |
| `world` | `makeMap`, `createWorld`, `World.sync` | Kamera, katman, erişim alanı ve rota geometrisini yeniler. `project` ve `projectPoint` HTML etiketleri için piksel konumunu sağlar. |
| `engine` | `newGame`, `income`, `production`, `influence`, `build`, `toggleCanal`, `trade`, `cancelTrade`, `economy` | Ekonomi ve nüfuz hesaplanır. `economy` sayacı değiştirmeden tur hesabını uygular. |
| `simulation` | `deploy`, `recruit`, `pathfind`, `reachable`, `command`, `diplomacy`, `endTurn` | Emirler `Result` ile sonuçlanır. `endTurn` tüm simülasyon turunun tek girişidir. |
| `audio` | `createSound`, `start`, `volume`, `play`, `update` | Kullanıcı etkileşiminden sonra ses bağlamı açılır. Düzey 0–1 aralığındadır. |
| `ui` | `draw`, `selection`, `showPanel`, `labels`, `atlas` | Emirler `UIActions` üzerinden ana uygulamaya iletilir. Katmanlar ve seçim oyun durumundan ayrı yönetilir. |

## Varlıkların paketlenmesi

`public/city.webp`, `public/hatti.webp` ve `public/egypt.webp` şehir kartlarının manzaralarıdır. `public/paper.png` tekrarlanabilen bir doku, `public/sun.svg` uygulama simgesidir. Coğrafya ve tüm 3B modeller çalışma anında üretilir. `public/licenses/` lisans metinlerini barındırır. `scripts/offline.mjs` bu varlıkları, lisansları ve paketlenmiş kodu tek HTML içine alır.

## v0.1.1 · Oyun oturumu

Ana menüde özgün Babil manzarası (`public/empire.webp`), kanatlı güneş, Cinzel başlıklar ve devlet mühürleri kullanılır. Yeni oyun ekranı medeniyeti, başlangıç kaynaklarını etkileyen zorluğu ve akın sıklığını seçtirir. Oturum açılana kadar 3B dünya başlatılmaz. Menü açıldığında harita girdileri ve çizim durur.

`src/session/` sürüm numaralı kayıt biçimini, doğrulamayı ve tarayıcı deposunu yönetir. Kayıtlar harita kimliği, değişebilen tüm oyun durumu, kamera, seçim ve görünüm seçeneklerinden oluşur. Sabit coğrafya açılışta yeniden kurulur. Her seferin kendi otomatik kaydı vardır. Elle kaydedilen bir turu yüklemek ayrı bir sefer başlatır. JSON dosyaları tarayıcı dışında saklanabilir. Ses düzeyi oyuncunun cihazında ayrı tutulur.

## v0.2 · Antlaşmalar ve halkın dilekçeleri

- Diplomasi, ticaretten bağımsız olarak imzalanan antlaşmaları `State.treaties` içinde tutar. `src/simulation/treaties.ts` koşulları, imzayı ve feshi yönetir. `src/simulation/index.ts` savaş, savunma çağrısı ve ortadan kalkan devletlerin antlaşmalarından sorumludur.
- `src/engine/index.ts` bütçeye vasal ödemelerini ve evlilik gelirini yansıtır. `src/engine/decisions.ts` olay takvimini, tercihleri ve karar sonuçlarını yönetir. `State.pending` açık dilekçeyi ve şehrini, `State.stele` ilan edilmiş yasayı saklar.
- `src/ui/embassy.ts` devlet mühürleri ve çivi yazılı kil tabletlerle antlaşma sunumunu, `src/ui/council.ts` tarihsel olayları ve kararların bedellerini gösterir. Dört özgün sahne tek bir yerel görselde (`public/council.webp`) paketlenir. Tablet başlığının DUB ve LUGAL işaretleri ortadaki konu işaretini çevreler. Noto Sans Cuneiform, SIL OFL 1.1 lisansıyla yerel olarak paketlenir. Harita, malzemeler ve müziksiz çevre sesleri aynı kalır.
- `src/session/archive.ts` yeni alanları doğrular ve ilk biçimdeki kayıtları açarken eksik diplomasi ve karar alanlarını başlangıç değerleriyle tamamlar.

## v0.3 · Bilgelik, hukuk ve kültürel zafer

1. Ortak şema `src/types/index.ts` ve `src/types/knowledge.ts` içinde tanımlıdır. Beş devletin ayrı araştırma hedefi, birikmiş emeği, tamamlanmış konuları, yürürlükteki kanunu ve kültür birikimi vardır.
2. `src/engine/knowledge.ts` araştırma sırasını, kültürel zafer yarışını ve yapay zekânın seçimlerini yönetir. `src/engine/index.ts` ile `src/simulation/index.ts` tamamlanmış araştırmaları ve yasaları tur hesaplarına uygular.
3. `src/ui/academy.ts` araştırma ağacını ve sıralamayı sunar. `src/ui/schoolFrame.ts` tüm sekmelerde aynı başlığı ve özgün gözlemevi görselini (`public/academy.webp`) kullanır. `src/ui/laws.ts` yasaları, gök takvimini ve sefer sonucunu gösterir. Takvim ve tur hesabı aynı `weatherAt` işlevini kullanır.
4. `src/session/archive.ts` kayıt biçiminin 3. sürümünü yönetir. Eski seferlerde yeni bilgi alanları boş olarak başlar ve yalnız fetih kuralı korunur. Dünya, ses, dokular ve shader paketleri korunur.

## v1.0 · Deniz Kavimleri

1. İki oyun kuralı aynı haritayı kullanır. Klasik sefer MÖ 1792’de başlar. MÖ 1200’deki çöküş senaryosu üç ayrı kıyı çıkarması, erzak ve savunma yardımları, tedarik krizi ve 18 mevsimlik bir hayatta kalma hedefi ekler. Her iki seferde de beş ülke oynanabilir. Yeni resim, kıyıya yaklaşan gemileri gösterir. Mevcut mühürler, shader’lar ve müziksiz çevre sesleri kullanılır.
2. Ortak tipler `src/types/index.ts` içindedir. `State.scenario` iki seferi ayırır. `State.aid` üç yardım penceresini kaydeder. `State.strategy` eski kayıtların karar düzenini korur. Kayıt biçimi 4, önceki üç sürümü de okur.
3. `src/simulation/index.ts` devletlerin diplomasi, yatırım, ordu ve hedef kararlarını yönetir. Her tur ilerlediğinde `src/engine/collapse.ts` içindeki `crisisTurn(s, spawn)` çağrılır. Senaryonun sonunu `crisisOutcome(s)` belirler. Kıyı çıkarma birlikleri mevcut savaş ve hareket kurallarını kullanır.
4. `src/world/` içinde uzaklıkla değişen ayrıntı ve örnekli geometriler aynı kamera ve seçim koordinatlarını korur. `src/world/input.ts` dokunma, sürükleme, iki parmakla yakınlaştırma ve fare olaylarını ayırır. Arayüz ve oyun döngüsü tek bir kamera durumunu okur.
5. `src/ui/` altında senaryo seçimi, takvim, çıkarmalar, yardım kararları ve sonuç kartı bulunur. Geniş ve dar ekranlar aynı HUD eylemlerini paylaşır.

### Görsel kaynaklar ve ölçüm

- `public/sea.webp` bu oyun için üretilen Doğu Akdeniz illüstrasyonudur. Yeni oyun, sevkiyat ve sonuç ekranlarında kullanılır. Çevrimdışı sürümde HTML içine gömülür. `src/world/fleet.ts` kıyıdaki gemileri geometriyle çizer. Döneme uygun hükümdar adları ve takvim `src/engine/collapse.ts` içindedir.
- `src/world/models.ts` ve `src/world/life.ts` yakın ve uzak görünümlerde aynı dönüşümü paylaşan iki geometri grubu kullanır. Görünüm yüksekliği 21 dünya birimine çıktığında uzaktaki ağaçlar, şehirler ve birlikler sadeleşir. 19 birimin altına inince ayrıntılar geri gelir. Ayrı eşikler geçişte titreşimi engeller.
- `tests/detail.test.ts` başlangıç haritasındaki bitki, şehir ve ordu gruplarının görünür InstancedMesh nesnelerini karşılaştırır. Yakında v1.1.0 ile 128 grup ve 236.740 üçgen, uzakta 15 grup ve 74.772 üçgen ölçülmüştür. Rakamlar yalnız bu nesneleri kapsar. Gerçek kare hızı ekran çözünürlüğüne, kamera açısına ve GPU’ya bağlıdır.
- Chromium ile masaüstü, 390 × 844, 844 × 390 ve 2048 × 860 boyutlarında deneme yapıldı. Dokunmatik giriş tarayıcıda iki temas noktasıyla sınandı. Gerçek cihaz performansı ölçülmedi.

## v1.1 · Saray, şehir bölgeleri ve muharebe

1. Veri sözleşmeleri `src/types/index.ts` içindedir. Şehre kalıcı bir özel bölge veya inşa projesi, birliğe mevzi emri eklenir. Bunlar 5. kayıt biçiminde saklanır. Önceki biçimlerde eksik alanlar boş kabul edilir.
2. `src/engine/districts.ts` dört çok turlu proje ve maliyetlerini, `src/ui/palace.ts` şehirleri ve bütçeyi tek ekrandan yönetmeyi sağlar. İki dönemin hükümdarları `public/rulers.webp` dosyasında 5 × 2, dört bölge ve dört birlik `public/scenes.webp` dosyasında 4 × 2 düzeninde yer alır. Bunlar bu proje için üretilen özgün illüstrasyonlardır. Portre ve sahne kesitleri `src/ui/art.ts` üzerinden kullanılır.
3. `src/simulation/index.ts` gerçek saldırı ile aynı hesapları kullanan önizleme ve mevzi emirlerini yönetir. `BattleEvent` geçicidir. Şehir ve birliğin can değişimleri, konumlar ve saldırı biçimi `World.battle` ile animasyona aktarılır. Kalıcı dünyaya bu efektler kaydedilmez.
4. `src/world/architecture.ts` ve `src/world/settlement.ts` ülke mimarisini ve özel bölgeleri, `src/world/effects.ts` saldırı türüne göre mermi, darbe, toz ve hasar geri bildirimini çizer. Mevcut ayrıntı düzeyleri ve ses sözleşmesi korunur. Açılış, seçim ve oyun içi arayüz aynı çizim ve yazı ailesini paylaşır.
