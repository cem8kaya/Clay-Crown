# v1.1.0 · Savaş ve diplomasi

## Emirler

Her devlet bir mızraklı piyade ile başlar. Şehirde eğitilen birlik, çevresindeki boş bir kara hücresinde tam hareket hakkıyla doğar. Birlikler aynı hücreyi paylaşamaz. Kendi şehrinize birlik yerleştirmek o şehirde garnizon oluşturur.

Birliği ve ardından hedef hücreyi seçin. A* en düşük toplam maliyetli kara yolunu arar. Ovalar, çöl ve stepte adım 1, sulak bataklıkta veya su yatağından geçerken 2 puandır. Dağlarda savaş arabası 3, diğer birlikler 2 puan harcar. Denize, başka birliğin bulunduğu hücreye veya yabancı şehre girilmez. Uzak hedefe doğru mevcut hareket puanının yettiği kadar ilerlersiniz. Yeni turda yeniden emir verin.

Hedefe bu tur saldırabilecek durumdaysanız emirden önce iki tarafın başlangıç canını, hasarı, karşılığı ve sonucu inceleyin. Önizleme, gerçekleşecek saldırı için rota ve hasar hesabını geçici bir birlik üzerinde yürütür. **Vazgeç** derseniz yürüyüş de iptal olur. Hedefe bu tur saldıracak kadar yaklaşamıyorsanız birlik hareket hakkı kadar ilerler.

**Mevzilen** yalnız tam hareket hakkı olan kendi birliğinize verilebilir. Birlik tüm hareket hakkını kullanır ve rakipler hamle yaparken 8 ek savunma kazanır. Sağ kalırsa sonraki tura geçerken 8 can yeniler. Bu iyileşme dost şehir yakınındaki hareketsizlik bonusuyla birleşmez.

Barıştaki komşuya saldırmak için önce savaş ilan edin. Savaş ilanı iki devlet arasındaki Karum ticaretini keser. İstilacılara karşı savaş ilanı gerekmez. Saldırı için menzile girdikten sonra en az 1 puan kalmalıdır. Saldırı kalan hareket hakkını tüketir.

| Birlik | Saldırı | Savunma | Menzil | Hareket | Üstün olduğu hedef |
|---|---:|---:|---:|---:|---|
| Mızraklı Piyade | 36 | 16 | 1 | 3 | Savaş arabası |
| Tunç Savaş Arabası | 46 | 14 | 1 | 5 | Okçu |
| Okçu | 31 | 8 | 2 | 3 | Mızraklı |
| Koçbaşı | 21 | 9 | 1 | 2 | Şehir ve sur |

Üstün eşleşme saldırıya 18 puan ekler. Yaralı birlik daha az hasar verir. Savunmacı dağda 9, bataklıkta 4, garnizonda ek 7 hasar engeller. Yakın dövüşte hayatta kalan savunmacı, normal hasarının %45'iyle karşılık verir. İki hücreden saldıran okçular karşılık almaz.

Tunç metalürjisi bütün birliklere +4 saldırı verir. Demir Çağı buna +6 saldırı ve +4 savunma ekler. İstilacılar araştırma yapmaz.

## Kuşatma ve sonuç

Önce garnizonu yenin. Şehirler 100 dayanıklılıkla başlar. Koçbaşı 66, okçu 19, piyade 28, araba 36 kuşatma hasarı verir. Kuşatma mühendisliği sur hesabından önce bu değerlere 12 ekler. Kerpiç sur koçbaşı hasarını %18, diğer hasarı %43 azaltır. İç kale, surların etkisinden sonra hasardan 6 daha düşürür. Bu indirim saldırı gücünü 1’in altına düşürmez. Şehir dayanıklılığı uzaktan en az 1 kalır. Son vuruş için bitişik hücreye yaklaşmak gerekir. Fetihte galip birlik şehre girer. Şehir 50 dayanıklılık ve 65 sadakatle yeni devlete geçer. İstilacılar fetih yerine 15 gümüş, 20 arpa ve 1 nüfus götürüp çekilir.

Son şehrini kaybeden devlet dağılır. Kalan birlikleri sahadan çekilir, ticaret ve diplomatik bağları silinir. Oyuncu bütün şehirleri yönetirse kazanır, şehirsiz kalırsa kaybeder.

## Diplomatik yükümlülükler

Oyuncu 12 gümüşle bir savunma ittifakı kurabilir. Bir devletin doğrudan müttefikleri ve vasallık bağıyla bağlı devletler savunmaya katılır. Saldırganla siyasi antlaşması veya mütarekesi olan devletler çağrı dışında kalır. Yardıma gelen devletler kendi müttefiklerini zincirleme savaşa sokmaz. Savaşa katılanların saldırganla Karum yolları kapanır. Evlilik saldırmazlık sağlar. İttifak ve vasallıktan farklı olarak askerî yardım zorunluluğu getirmez.

Haraç ve vasallık için toplam birlik canında üstünlük ve 100 dayanıklılığın altına düşmüş en az bir düşman şehri gerekir. Haraç, rakipte en az 20 gümüş varsa bu tutarı bir kez aktarır. Mütareke altıncı turun başında biter. Örneğin 1. turda imzalanan mütareke 7. turda sona erer. Vasallık devletin bağımsız ordu ve şehir yönetimini korur. Bir vasal başka bir devleti kendine bağlayamaz veya ikinci bir hami edinemez.

## Tur sırası

1. Oyuncunun emirlerinden sonra o turun ekonomik hesabı, kervanlar, nüfus ve kültür uygulanır. İnşaatlar bir tur ilerler. Tamamlanan iç kale aynı turun düşman saldırılarına karşı etkilidir.
2. Her sekiz turun sonunda yapay zekâ, savaşa girmemiş ve siyasi bağı olmayan iki Karum ortağını savunma ittifakında birleştirebilir. Oyuncu adına imza atmaz. Yapay zekâ, ticaret ortaklarını ve savaşa girebileceği sınır komşularını değerlendirir. 12 turun sonunda ve sonraki her 12 turda ticaret bağı olmayan yakın bir devlet savaşa girebilir.
3. Devletler açlığa, sadakate ve savaş durumuna göre bina ve birlik seçer. Gerektiğinde sulamayı durdururlar. Ordular ve istilacılar aynı arazi ve saldırı kurallarını izler.
4. İki hücre yakınında düşman bulunmayan şehirler 6 dayanıklılık kazanır. Dost şehre iki hücre mesafedeki mevzilenmemiş hareketsiz birlikler 12 can kazanır. Mevzideki birlikler konumdan bağımsız 8 can kazanır ve mevzi emri sona erer. Hareket hakları yenilenir.
5. Tur artar. Yeni şehir sahipliğine göre itibar ve bilgi hesaplanır. Araştırmalar tamamlanır. Fetih veya son şehir kaybı oyunu bitirmediyse kültürel zafer denetlenir. Mütarekelerin süresi güncellenir.
6. Varsayılan düzende 6. turda güneybatıdan Amurrular, 12. turda doğudan Gutiler gelir. Akınlar seçilen aralıkla sırayla tekrarlanır. Yeni oyunda aralık 4 tura indirilebilir veya akınlar kapatılabilir. İlk akınlarda bir mızraklı ve bir okçu bulunur. 24. turdan itibaren bir savaş arabası katılır. Her 7. turda yağmur, her 9. turda kum fırtınası oluşur. Çakışma durumunda fırtına önceliklidir.
7. Sefer sürüyorsa yeni tura ait dilekçe denetlenir. Oyuncu dilekçeyi kapatıp haritada emir verebilir. Turun bitmesi için dilekçeye yanıt gerekir.

## Kıyı çıkarmaları ve rakipler

Deniz Kavimleri senaryosunda 6. adımdaki Amurru ve Guti akınlarının yerini Kilikya, Levant ve Nil Deltası çıkarmaları alır. Gemiler çıkarma öncesinde görünür. Yeni birlikler hedefe yakın boş deniz kıyısı hücrelerine yerleştirilir ve sonraki turda harekete geçer. Aynı hücreye iki birlik konulmaz. Uygun sahil kalmadığında çıkarma daha az birlikle sınırlanır.

Yeni rakiplerin planları `src/simulation/strategy.ts` içindedir. Bir devletin savaş kararı sınırlar arasındaki mesafeye, askerlerin toplam canına, savunma ortaklarına ve eldeki arpaya bağlıdır. Yakınında istilacı bulunan veya 20 arpadan az stoğu kalan devlet yeni cephe açmaz. Çöküş senaryosunda devletler kıyı tehditlerine daha uzaktan tepki verir. Oyuncunun adına antlaşma imzalanmaz.
