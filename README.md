# CVS Ekran · Çengel TV

Çengel TV, birden fazla televizyonun yayınını tek panelden yönetir. Yönetici görsel, video, duyuru ve sayaçları çalma listelerine ekler. Her cihaz kendi ekran kimliğiyle açılır ve kendisine atanmış yayınları gösterir.

Bu depo 16 Aralık 2026 tarihli yayın paketinin kaynaklarını içerir. Yönetim paneli, oynatıcı, ÇengelAI, Pages Functions, veritabanı şeması ve logo aynı projededir. Canlı D1 kayıtları, R2 dosyaları, parolalar ve ayrı çalışan alan adı yönlendirme Worker'ı bu paketin dışındadır.

## İlk çalıştırma

Node.js 24 ve npm ile proje kökünde çalıştırın.

```sh
npm ci
npm run typecheck
npm run build
```

Next.js 15, React 19 ve TypeScript kullanılır. [next.config.mjs](next.config.mjs) statik çıktıyı etkinleştirir. Derleme [app](app) altındaki sayfalardan `out/` üretir. `npm run dev` arayüzü 3000 portunda açar. Oturum, veritabanı ve medya işlemleri için Pages Functions da çalışmalıdır.

Yerel deneme için [.dev.vars.example](.dev.vars.example) dosyasını `.dev.vars` adıyla kopyalayın. Örnek değerleri değiştirin. [wrangler.toml](wrangler.toml) içindeki D1 kimliği için kendi deneme veritabanınızın kimliğini kullanın.

```sh
npx wrangler d1 migrations apply cengeltv-db --local
npx wrangler pages dev ./out
```

Wrangler'ın gösterdiği adreste `/giris/` yolunu açın. İlk veri okumasında boş veritabanı [örnek kayıtlarla](lib/defaults.ts) başlar. Panelden bir ekran seçin, çalma listesine içerik ekleyin, ekranı atayın ve listeyi yayına alın. Ardından `/yayin/` sayfasından ekranı açın. Giriş TV için örnek yol `/yayin/?id=scr_lobi`.

## Yayın nasıl çalışır?

1. [Ekran seçimi](app/yayin/page.tsx) ve [Player](components/Player.tsx) ekran kimliğini kullanır. Oynatıcı verileri 30 saniyede bir yeniler.
2. [Yayın API'si](functions/api/yayin/%5Bid%5D.ts) ekranı bulur ve son görülme zamanını işler. [bundleFor](lib/bundle.ts) ekrana atanmış yayındaki listeleri ve bu listelerin üç alanda kullandığı içerikleri seçer. Program, vazifeler, sözler ve ayarlar da yanıtta taşınır.
3. [schedule.ts](lib/schedule.ts) gün ve saat koşullarını değerlendirir. Etkin listeyi, devam eden programı ve sıradaki etkinliği belirler. [useNow](components/useNow.ts) saat değişimlerini arayüze yansıtır.
4. [Stage](components/Stage.tsx) 1920 × 1080 tasarımı ekranın boyutuna göre ölçekler. [Board](components/Board.tsx) normal yayın ile namaz ekranı arasında geçiş yapar. [board.css](app/board.css) yayın tipografisini, yerleşimi ve animasyonları tanımlar.

| Alan | İlgili kod | Davranış |
| --- | --- | --- |
| Üst şerit | TopBar, [Weather](components/Weather.tsx), [amblem](public/valide-sultan-amblem.svg) | Saat, tarih, sonraki vakit ve konuma göre Open-Meteo verisi |
| Büyük alan | Slide, SlideContent, [AutoFitImage](components/AutoFitImage.tsx) | Ana listedeki içerikleri sürelerine göre oynatır ve fotoğrafı alana uyarlar |
| Sağ üst | BoxSequence, SideCard, sidePages | Yan listeyi, etkin vazife kartlarını ve hatırlatmayı düzen ayarlarına göre gösterir |
| Alt program | CountdownBar, ProgramHeading | Mevcut etkinliği, kalan süreyi ve sıradaki programı gösterir. Taşan başlıklar kayar |
| Sağ alt | GorevCard, CompactCountdown, FlipNumber | Alt listeyi, görevleri ve çevrilen rakamlarla geri sayımı gösterir |
| Namaz ekranı | NamazBoard, [prayer.ts](lib/prayer.ts) | Vakte kalan süreyi ve güne ait imam ile müezzini gösterir |

Namaz saatlerinde önce `programPrayerTimes` kullanılır. Bu alan yoksa seçili şehrin ilgili gün için manuel saatleri, ardından takvim verisi değerlendirilir. Geçerli kayıt bulunmazsa adhan paketi koordinatlardan hesaplar. Vakitten 15 dakika önce açılıp tam vaktinde kapanması için ön süreyi 15, son süreyi 0 yapın. Saatler ve program kayıtları D1'de saklanır.

## Panel ve ÇengelAI

| Kaynak | Sorumluluk |
| --- | --- |
| [app/panel](app/panel), [globals.css](app/globals.css) | Panel düzeni, ana sayfa, ekranlar, içerikler, program, görevler, vazifeler, namaz ve ayarlar |
| [playlistler](app/panel/playlistler), [playlist bileşenleri](components/panel/playlist) | Liste oluşturma, düzenleme, yayın hedefleri ve kutu yerleşimi |
| [DbContext](components/panel/DbContext.tsx), [LivePreview](components/panel/LivePreview.tsx) | Panelin ortak veri durumu ve yayın önizlemesi |
| [components/panel](components/panel) | Ortak form bileşenleri, ikonlar, küçük içerik önizlemesi ve yükleme yardımcıları |
| [types](lib/types.ts), [id](lib/id.ts), [cities](lib/cities.ts) | Veri tipleri, kayıt kimlikleri ve şehir bilgileri |
| [CengelAI](components/panel/CengelAI.tsx) | Sohbet, görsel ekleme ve önerilen değişikliklerin kullanıcıyla değerlendirilmesi |
| [screen-skills](lib/screen-skills.ts), [ai-actions](lib/ai-actions.ts) | Ekran adını ve kutuları yorumlama, izin verilen işlemleri uygulama |
| [AI servisi](functions/api/admin/ai.ts) | Workers AI modelini çağırma ve günlük istek sayısını izleme |

ÇengelAI, ekranla ilgili soruları kayıtlı yayın verileri üzerinden yanıtlar. Örneğin “Giriş TV ekranında neler var?” sorusu, ekrana atanan listeleri sorgular. Model yolunda günlük 40 istek sınırı uygulama tarafından konur. Bu sayaç Cloudflare'ın Neuron kotasından bağımsızdır. Model çağrısından önce arttığı için başarısız istekler de sayılabilir.

## Sunucu ve depolama

[functions/_lib.ts](functions/_lib.ts) oturum denetimi, JSON yanıtları ve D1 işlemlerini paylaşır. [Panel ara katmanı](functions/panel/_middleware.ts) yönetim sayfalarını korur. Her API dosyası [functions/api](functions/api) içindeki konumuna karşılık gelir.

| İstek | İşlev |
| --- | --- |
| POST /api/giris ve /api/cikis | Yönetici oturumunu açar veya kapatır |
| GET ve PUT /api/admin/data | Uygulama durumunu okur veya kaydeder |
| POST /api/admin/upload ve /api/admin/media-delete | R2 nesnesi yükler veya siler |
| GET /api/media/{name} | Medya dosyasını sunar |
| GET /api/yayin ve /api/yayin/{id} | Ekranları listeler veya tek ekranın verisini getirir |
| GET /api/admin/namaz-vakitleri | Fazilet Takvimi üzerinden vakitleri getirir |
| POST /api/admin/ai | Yönetici sohbet isteğini işler |

[İlk SQL geçişi](migrations/0001_cengeltv.sql) iki tablo oluşturur. `app_state` uygulama verisini tek JSON kaydı olarak saklar. İki yönetici aynı anda kaydederse son kayıt önceki değişiklikleri ezebilir. `screen_seen` cihazların son bağlantısını tutar. AI servisi ihtiyaç duyduğunda `ai_daily_usage` tablosunu oluşturur.

## Cloudflare kurulumu ve yedekleme

1. Yeni bir ortam için Pages projesi, D1 veritabanı ve R2 bucket oluşturun. [wrangler.toml](wrangler.toml) içindeki proje adını, veritabanı kimliğini ve bucket adını hedef ortamla eşleştirin. Bağlantı adları `DB` ve `MEDIA` olarak kalmalıdır.
2. Pages üzerinde `ADMIN_PASSWORD` ve uzun rastgele bir `AUTH_SECRET` tanımlayın. ÇengelAI için Workers AI bağlantısını `AI` adıyla ayrıca ekleyin. Bu bağlantı olmadan model isteği 503 döner.
3. Yeni veritabanında şemayı uygulayın. Aşağıdaki son komut hedef Pages projesine yayın yapar. Örnek adları kendi ortamınıza göre değiştirin.

```sh
npx wrangler d1 migrations apply cengeltv-db --remote
npm run build
npx wrangler pages deploy ./out --project-name cvs-ekran
```

Komutları proje kökünden çalıştırın. Yalnızca statik dosyaları yüklemek API'leri kurmaz. Yayın sonrasında oturum açmayı, deneme görselini ve doğrudan ekran bağlantısını kontrol edin.

Tam yedek için kaynak sürümüyle birlikte D1 dışa aktarımını ve R2 nesnelerini ayrıca saklayın. Panelin JSON yedeği medya dosyalarının içeriğini taşımaz. Geri yüklemede medya anahtarlarını koruyun ve önce ayrı bir ortamda ekranların doğru içerikleri açtığını doğrulayın.
