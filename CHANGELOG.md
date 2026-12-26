# Sürüm geçmişi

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

