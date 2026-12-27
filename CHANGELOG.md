# Sürüm geçmişi

## v1.1.0 · Saray ve taktik muharebe

- **Saray** hükümdar portresiyle veya **M** ile açılır. Hazine defteri altı kaynak için şehir üretimi, asker iaşesi, dış ilişkiler ve gelecek stok tahminini gösterir.
- Şehir başına bir kalıcı bölge. Teras bahçeleri, büyük çarşı, iç kale ve kraliyet arşivi 2–4 turda tamamlanır. Yarım kalan proje iptal edilirse harcanan her kaynağın yarısı aşağı yuvarlanarak geri verilir.
- Devletlere özgü şehir siluetleri, inşaat iskeleleri, tamamlanan özel yapılar, iki döneme ait on portre ve birlik illüstrasyonları.
- Muharebe önizlemesi, karşılık ve fetih bilgisi, mevzi emri, ok yaylımları, darbe efektleri ve harita üzerinde hasar sayıları. Hareketi azaltma tercihi desteklenir. [Kuşatma örneğini açın](docs/Kusatma.json).
- Kayıt biçimi 5, önceki dört biçimi açar. Yeni seferlerde rakipler kıtlık, savunma ve gelir durumuna göre bölge kurar.
- 96 otomatik test. Çevrimdışı sürüm tüm illüstrasyonları, yazı tiplerini ve oyun kodunu tek dosyada içerir.

## v1.0.0 · Deniz Kavimleri

- Yeni Oyun ekranında iki senaryo. Klasik seferin yanında MÖ 1200’de başlayan, 18 mevsim süren Geç Tunç Çağı Çöküşü senaryosu.
- Kilikya, Levant ve Nil Deltası çıkarmaları, haritada donanmalar, üç yardım seçeneği ve ikmal kayıpları. [Nil Deltası kaydı](docs/Nil.json) son sevkiyat kararını açar.
- Devletlere özgü inşa, ticaret, askere alma ve savaş hedefleri. Diplomasi ekranında her rakibin stratejisi gösterilir.
- Kayıt biçimi 4. v0.1.1, v0.2 ve v0.3 kayıtları önceki kurallarıyla açılır.
- Yakın ve uzak görünüm için ayrı model ayrıntıları. Tek parmakla taşıma, iki parmakla yakınlaştırma, yatay telefon ve geniş ekran düzenlemeleri.
- 75 otomatik test. Chromium’da kayıt yenileme, 18 mevsimlik sefer, çevrimdışı JSON aktarımı ve iki farklı sonuç doğrulandı.

## v0.3.0 · Bilgelik Evi

- Üç dalda dokuz araştırma, otomatik önkoşul sırası, hedef değiştirirken ilerlemeyi koruma ve her devlet için ayrı araştırma öncelikleri.
- Drenaj, tunç, kuşatma ve demir geliştirmeleri doğrudan üretim ve çatışma hesaplarına yansır. Gök takviminde mevsim açılarını ve astronomiden sonra üç turluk hava tahminini inceleyebilirsiniz.
- Tahıl güvencesi, yerel mahkemeler ve pazar vergisi. Her yasanın şehir başına etkisi, ülke bütçesi ve bir sonraki değişiklik tarihi gösterilir.
- Yeni oyunlarda isteğe bağlı kültürel zafer, beş devletin sıralaması ve sefer sonu ekranı. [Babil örnek kaydı](docs/Babil.json) ile zaferi bir turda görebilirsiniz.
- Üçüncü kayıt biçimi, v0.1.1 ve v0.2 kayıtlarının yalnız fetih koşulunu korur. 55 otomatik test.

## v0.2.0 · Diplomasi ve günlük yaşam

- Dört komşunun durumunu, hazineyi ve teklif koşullarını aynı ekranda gösteren mühürlü kil tabletler.
- Savunma ittifakı, hanedan evliliği, haraç, altı turluk mütareke ve vasallık. Savunma yükümlülükleri savaş ilanından önce gösterilir.
- Yapay zekâ devletleri arasında ticarete dayalı savunma ittifakları. Evlilik ve vasallık gelirleri üst kaynak çubuğuna yansır.
- Dört resimli tarihsel olay, toplam 12 seçenek, kaynak denetimi, kalıcı hukuk steli ve yürürlükteki kararları gösteren günlük.
- İkinci kayıt biçimi, v0.1.1 kayıtlarını okuma, çelişkili diplomatik bağları reddetme ve bekleyen kararla devam etme.
- Haraç ve vasallık seçeneklerini aynı konumdan denemek için [Susa örnek kaydı](docs/Susa.json).
- 35 otomatik test. Chromium’da 13 turluk seferle dört karar, kayıt yenileme, eski JSON dosyasını yükleme, masaüstü ve telefon yerleşimleri kontrol edildi.

## v0.1.1 · Sefer yönetimi

- Açılış menüsüne Yeni Oyun, Devam Et, Kayıtlı Oyunlar, Ayarlar ve Nasıl Oynanır eklendi.
- Yeni oyunda medeniyet, sefer adı, kaynak zorluğu ve istilacı akınlarının sıklığı seçilebilir.
- Esc ile haritayı duraklatabilir, K ile adlandırılmış kayıt oluşturabilir ve Y ile kayıtları açabilirsiniz.
- Her seferin otomatik kaydı ayrıdır. Elle kaydedilen bir turu yüklemek yeni bir sefer açar. Ses düzeyi cihazda saklanır.
- Kayıtlar doğrulanan JSON dosyalarıyla taşınabilir. İçe aktarılan dosyalar yeni kimlik alır. Silme onay gerektirir.
- Tarayıcı depolamayı engellerse geçici kopyayı dosyaya indirme olanağı sunulur.

### Doğrulama

18 otomatik test geçti. Beş devlet için 48’er tur boyunca kaydedilen ve geri yüklenen durumlar karşılaştırıldı. Chromium tamamen kapatılıp aynı profille açıldığında Asur seferinin 4. turu oyun durumu ve harita görünümüyle geri geldi. Ayrı sefer, elle kayıt, JSON yedeği ve hatalı dosya denemeleri de tamamlandı.

## v0.1.0 · İlk oynanabilir sürüm

- 704 altıgen, 11 şehir ve beş oynanabilir medeniyet. Oyuncunun seçmediği dört devleti yapay zekâ yönetir.
- Arpa, kil, bakır, kalay, kereste, gümüş, nüfus ve sekiz yapı. Sulama ve toprak tuzluluğu üretimi birlikte belirler.
- Karum üzerinden kaynak takası, haritada hareketli kervanlar, karşılıklı savaş ve barış.
- Mızraklılar, okçular, savaş arabaları ve koçbaşları. Arazi maliyetli A*, garnizon, kuşatma, fetih ve istila dalgaları.
- Kültürün yayılması, sadakat, şehirlerin taraf değiştirmesi, fetih zaferi ve yenilgi.
- WebGL 2 su, atmosfer, sis ve arazi shader’ları. Prosedürel şehirler, mevsimsel tarlalar ve tekneler.
- Kameraya duyarlı, tamamen müziksiz Web Audio çevre sesleri.
- Türkçe yönetim panelleri, olay günlüğü, küçük harita ve normal, kültür, ticaret, tuzlanma katmanları.
- Statik yayın ve tek dosyalık çevrimdışı HTML üretimi.

### Doğrulama

TypeScript ve Vite derlemesi, 11 otomatik senaryo testi, her medeniyetle 48 turluk simülasyon ve Chromium’da 13. tura ulaşan oynanış testi.
