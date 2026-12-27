# v1.1.0 · Ekonomi, Karum ve kültür

Rakamlar oyun dengesi içindir. Nüfus birimi bir hane topluluğunu temsil eder. Hükümdarlar, kentlerin denetimi ve dönemler aynı senaryoda birleştirildiği için tarihsel bir nüfus sayımı veya eşzamanlı siyasi harita olarak değerlendirilmemelidir.

## Bir turdaki gelir

Normal zorlukta her ülke 120 arpa, 90 kil, 36 bakır, 18 kalay, 60 kereste ve 80 gümüş ile başlar. Kolayda oyuncunun başlangıç stokları 1,5 ile, zorda 0,75 ile çarpılıp en yakın tam sayıya yuvarlanır. Başkentlerin nüfusu 8, diğer şehirlerin nüfusu 4'tür. Her dört turun sonunda, ambarında en az 20 arpa bulunan ülkelerin şehirlerinde nüfus 1 artar. Sınır 12, tahıl ambarı varsa 16'dır. Ulusal arpa bilançosu stokla da karşılanamıyorsa her şehir en az 1 nüfus kalana dek tur başına 1 nüfus kaybeder. Açlık ayrıca sadakati 8 puan düşürür.

| Kaynak | Şehir başına temel üretim | Ek üretim |
|---|---|---|
| Arpa | 10 | Ova veya nehir +3, sulama +9, yağmur +2, kum fırtınası −3 |
| Kil | 3 | Her 4 nüfusa +1 |
| Bakır | 1 | Dökümhane +2 |
| Kalay | Başkentte 1 | Dökümhane +1, tunç metalürjisiyle +2 |
| Kereste | 2 | Ülke ve arazi bonusları |
| Gümüş | 1 | Her 3 nüfusa +1, pazar +3 |

Şehir ve altı komşu hücresindeki her kaynak düğümü aynı kaynaktan 1 birim verir. Arpa ve kil düğümleri 2 birim verir. Ülke ayrıcalıkları ve anlık inşaat maliyetleri için tek kaynak `src/engine/index.ts` içindeki `profiles` ve `buildings` tablolarıdır. Üretimden şehir başına nüfus kadar arpa ve birlik başına 2 arpa düşülür. Şehir paneli yerel tüketimi, ülke çubuğu ordu ve kervanlar dahil net miktarı gösterir.

## Özel bölgeler

**M → Şehirler** ile seçtiğiniz projeye ait tüm maliyetler inşaat başında ödenir. Her şehir bir bölge alır. İnşaat tamamlanıncaya kadar iptal edilebilir. Her kaynağın yarısı aşağı yuvarlanarak iade edilir. Örneğin çarşı için harcanan 25 arpanın 12’si geri gelir. Fetih veya kültürel geçişte yeni yönetim bölgeyi ve devam eden projeyi devralır.

| Bölge | Maliyet | Tur | Tamamlandıktan sonraki etkisi |
|---|---|---:|---|
| Teras bahçeleri | 24 kil, 18 kereste, 12 gümüş | 2 | Tur başına +7 arpa ve tuz değişimine −3 puan |
| Büyük çarşı | 28 kil, 16 kereste, 25 arpa | 3 | Tur başına +5 gümüş ve −2 arpa |
| İç kale | 35 kil, 10 bakır, 12 kereste | 2 | Şehir saldırısı başına −6 hasar ve tur başına −1 gümüş |
| Kraliyet arşivi | 30 kil, 24 kereste, 22 gümüş | 4 | Tur başına +4 bilgi, +2 itibar ve −2 gümüş |

İnşaat süresi o turun gelirleri ve tuz değişimi hesaplandıktan sonra bir azalır. İlk turda başlatılan teraslar 3. turda tamamlanmış görünür ve 3. turun üretimini artırır. Bilgi ve itibar şehir sahipliği kesinleştikten sonra hesaplandığı için kraliyet arşivi tamamlandığı geçişte puan kazandırır. Kültürel zafer için yine iki ayrı şehirde kil tablet arşivi gerekir.

**M → Hazine** ekranında altı kaynak için net değişim ve mevcut koşullara göre beklenen stok yer alır. Tahmini stok sıfırın altına düşmez. Dış ilişkiler satırına Karum, hanedan ve vasallık ödemeleri girer. Rakiplerin tercihleri sonraki turlarda bu hesabı değiştirebilir.

## Kanal ve tuzlanma

Sulama açıkken tur sonu tuz oranı 6 puan, gelişmiş drenajla 2 puan artar. Kapalıyken 8 puan düşer. Yağmur ilave 4 puan yıkar, kum fırtınası 2 puan ekler. Tuz oranı yüzde 0 ile 100 arasındadır. Her yüzde 10 tuz, tarla verimini yüzde 8 düşürür. Tahıl ambarının sağladığı ek 4 arpa bu kayıptan etkilenmez. Verim çarpanı o turun başındaki tuz düzeyine göre hesaplanır.

## Karum

Barıştaki iki ülke farklı birer kaynak seçer. Başkentler veya elde kalan ilk şehirler arasında tek bir çift yönlü yol açılır. Kervan her tur iki taraftan üçer birim taşır. İki ülke de 2 gümüş kazanır. Yola ev sahipliği yapan şehirde pazar varsa o ülke 2 gümüş daha kazanır. Stoklar yetmezse sevkiyat ve ödül birlikte bekler. Yol sırası antlaşma sırasıdır. Bir sonraki turda stok kontrolü tekrarlanır.

## Sadakat

Bir şehir 3 temel puana ek olarak her iki nüfus için bir puan üretir. Ziggurat 9, kil tablet arşivi 7, tapınak 5 puan katar. Destan geleneği tamamlanınca tapınak 8 puan katar. Babil her şehirde 2 ek kültür puanı alır. Her adımda 2 puan azalan etki 8 hücreye kadar taşınır. Aynı ülkenin şehirlerinden gelen etkiler toplanır.

Yerel güç en yüksekse sadakat 3 artar. Baskın yabancı ülkenin farkı artı 3, turdaki kaybı verir. Kayıp en çok 15 puandır. Şehir hücresindeki dost garnizon kaybı yarıya indirir ve son sadakat puanını korur. Sadakat sıfıra düşerse şehir baskın ülkeye 65 sadakat ile katılır. Etkiler önce tüm şehirlerde hesaplanır, sonra devirler birlikte yapılır.


## Antlaşmalar, dilekçeler ve hukuk

Karum sevkiyatları hesaplandıktan sonra evlilik bağı olan iki hanedanın her birine 2 gümüş eklenir. Ardından vasallar eldeki gümüş ve net gelirlerinin toplamından en çok 4 gümüş öder. Yalnız ödenen miktar hamiye aktarılır. Borç birikmez.

Taşkın nehir yakınındaki bir şehirde, kuraklık tuzlanmanın en yüksek olduğu şehirde, lonca talebi bir kervan yolu veya pazarı bulunan şehirde öncelik kazanır. Hukuk steli için başkent tercih edilir. Seçilen şehir tur boyunca sabittir. Her tercih, uygulanmadan önce güncel stoklara ve şehir değerlerine göre yeniden hesaplanır. Yetersiz kaynakla bile en az bir tercih mümkündür.

32 gümüş karşılığında hukuk steli ilan edilirse oyuncunun her şehrinde kültürel sadakat hesabına o turdan başlayarak 2 puan eklenir. Bu etki baskı altındaki şehrin kaybını azaltabilir. Sadakat üst sınırı 100 olarak kalır.

## Bilgi ve itibar

Şehri olan her devletin bilgi üretimi tur başına 2 ile başlar. Her şehir 1, her kil tablet arşivi 2 bilgi katar. Yazıcı okulları arşiv başına katkıyı 4’e çıkarır. Altmışlık astronomi devlete 2 ek bilgi verir. Bir konu tamamlanırsa kalan bilgi aynı hedefin sıradaki önkoşuluna veya doğrudan hedefe aktarılır. Yeni bilgi bonusları sonraki turda işler.

Her turda her şehir 1, her ziggurat ve tapınak 2, her arşiv 3 itibar kazandırır. Destan geleneği ülke genelinde 4 itibar daha sağlar. İtibar birikir. Şehir kaybettiğinizde o şehrin bundan sonraki katkısı ve varsa arşivi yeni sahibine geçer. Nüfuz ise komşu şehirlerin sadakatini etkileyen ayrı bir değerdir.

Hasat takvimi kum fırtınasının 3 arpalık verim kaybını önler ve tuz hesabından sonra her şehre 3 arpa ekler. Fırtınada tarlalarda yine 2 puan tuz birikir.

## Yazılı hukuk

Her devlet aynı anda bir yasa uygulayabilir. Bir yasa değişikliğinin ardından dört tur geçmelidir. Yürürlükten kaldırmak da bu süreyi başlatır.

| Yasa | Şehir başına tur etkisi |
|---|---|
| Tahıl güvencesi | +4 arpa, −1 gümüş |
| Yerel mahkemeler | +3 sadakat, −1 gümüş |
| Pazar vergisi | +2 gümüş, −2 sadakat |

Sadakat etkileri hukuk stelinin katkısına eklenir. Yasa yürürlükte kaldığı sürece sonradan alınan şehirler de kapsama girer.

## Deniz Kavimleri

Çöküş seferinde tunç metalürjisi ve yazıcı okulları beş devletin hepsinde hazırdır. Sevkiyat maliyeti karar anında düşer. Her çıkarma, stoklarını koruyan oyuncu hariç tüm ülkelerin 30 arpa, 5 kalay ve 10 gümüşüne mal olur. Stoklar sıfırın altına inmez. Yardım yalnız o dönemin kaybını önler. Tarihler ve maliyetler için [kıyı tablosuna](../README.md#deniz-kavimleri) bakın.
