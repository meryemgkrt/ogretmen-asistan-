# Öğretmen Asistanı: Kurulum ve kullanım

Bu dosya, Öğretmen Asistanı uygulamasının (eski adı "Meryem AI") kurulum adımlarını anlatır.
Bilgisayarında kurduğun **Vite + React** projesine kopyalanmaya hazırdır.

## Vite nedir?
Vite, React kodunu yazarken bilgisayarında çalıştıran ve en sonda yayına hazır hale getiren bir araçtır.
`npm run dev` dediğinde kodu tarayıcıda açar. Bir dosyayı kaydettiğin anda ekran kendiliğinden yenilenir.

## Adım adım

1. **Projeni VS Code'da aç.** İçinde `package.json` dosyası olan klasörü açmalısın.
2. **Eski şablon dosyalarını sil.** Projendeki `src` klasöründe şu dört dosyayı sil:
   - `src/App.jsx`
   - `src/App.css` (bana gönderdiğin dosya bu; artık gerek yok)
   - `src/main.jsx`
   - `src/index.css`

   `src/assets` klasörü kalabilir, zararı yok.
3. **Yeni dosyaları kopyala.** Bu paketteki `src` klasörünün **içindekileri** kendi `src` klasörüne kopyala.
4. **`index.html`'i değiştir.** Paketteki `index.html` dosyasını projenin ana klasörüne kopyala ve eskisinin üzerine yaz. Bu dosya dili Türkçe yapar, başlığı "Öğretmen Asistanı" yapar ve Nunito yazı tipini ekler.
5. **Terminali aç.** VS Code menüsünden: Terminal > New Terminal. Sonra şunları yaz:
   ```
   npm install
   npm run dev
   ```
6. Terminalde görünen adresi tarayıcıda aç. Adres genelde `http://localhost:5173` olur.

Kapatmak için terminalde `Ctrl + C` tuşlarına bas.

## Klasör yapısı (sonuç böyle görünmeli)

```
ogretmen-asistani/
├─ index.html          ← sayfanın iskeleti
├─ package.json        ← projenin kimlik kartı ve kullandığı paketler
├─ vite.config.js      ← /api/ai adresini sunucuya bağlar (bilgisayarında)
├─ vercel.json         ← Vercel ayarları (internette)
├─ .env.local          ← (sen oluşturursun) API anahtarı, GitHub'a gitmez
├─ api/
│  └─ ai.js            ← Vercel'deki /api/ai adresi; server/ai.js'i şifre zorunlu çalıştırır
├─ server/
│  └─ ai.js            ← yapay zekâ sunucusu: anahtar sadece burada kullanılır
└─ src/
   ├─ main.jsx         ← başlangıç noktası
   ├─ App.jsx          ← ana bileşen: sayfa, tema, profil, kayıtlar
   ├─ index.css        ← bütün renkler ve tasarım
   ├─ data.js          ← menü, özellik kartları, yol haritası, EKYS bilgisi
   ├─ notes.js         ← kayıt ekleme, düzenleme, silme, arama ve KVKK kontrolü
   ├─ storage.js       ← tarayıcı hafızasına güvenli yazma ve okuma
   ├─ templates.js     ← şablonlu formlar (ders planı, soru, sınav, rubrik…)
   ├─ ai.js            ← tarayıcı tarafı: isteği kendi sunucumuza gönderir
   ├─ ekys.js          ← EKYS: soru bankası, test/deneme seçimi, puanlama, çalışma planı
   ├─ components/      ← tekrar kullanılan parçalar (menü, kart, simge, test)
   │  └─ ekys/         ← EKYS sayfaları: soru bankası, test/deneme ekranı, konu takibi
   └─ pages/           ← sayfalar (ana sayfa, sohbet, profil, kayıtlar…)
```

## Yapay zekâyı bağlama (Aşama 4)

Sohbet, "Taslak iste" ve "Seviyeye uygun materyal" bölümleri Anthropic'in **Claude** modeliyle (`claude-opus-5-5`) çalışır.
Bunun için bir **Claude Console** hesabı gerekir. Bu hesap claude.ai aboneliğinden ayrıdır ve kullandıkça ücretlendirilir.

Bilgisayarına bir kez tanıtman yeterli. İki yolu var; birini seç:

**1. Tarayıcıdan giriş (önerilen).** Anthropic'in `ant` komut satırı aracını kurduysan terminalde şunu yaz:
```
ant auth login
```
Açılan tarayıcıda Console hesabınla giriş yap. Anahtar kopyalamana gerek kalmaz.

**2. API anahtarı.** [console.anthropic.com](https://console.anthropic.com) adresinde **API Keys** bölümünden bir anahtar oluştur.
Proje klasöründe (`package.json`'un yanında) `.env.local` adında bir dosya aç ve içine tek satır yaz:
```
ANTHROPIC_API_KEY=buraya-anahtarın
```

Sonra terminalde `Ctrl + C` ile sunucuyu durdur ve `npm run dev` ile yeniden başlat. Sohbet sayfasının başında **Bağlı** yazısını görmelisin.

Bilmen gerekenler:
- **Anahtar bir şifredir.** Kimseyle paylaşma, ekran görüntüsünde gösterme. `.env.local` dosyası `.gitignore` içinde olduğu için GitHub'a yüklenmez.
- **Anahtar tarayıcıya gitmez.** Uygulama Claude'a doğrudan bağlanmaz. İstek önce bilgisayarındaki küçük sunucuya (`server/ai.js`) gider; anahtarı sadece o kullanır.
- **KVKK.** Yazdığın metin cevap üretilmesi için yurt dışındaki Claude servisine gönderilir. Uygulama T.C. kimlik no, telefon, e-posta ve öğrenci numarası gibi kalıpları görürse metni göndermez; ama öğrenci adlarını tanıyamaz, onları sen yazmamalısın.
- **Taslaklar doğrulanmamıştır.** Yapay zekâya kazanım, yönetmelik maddesi ve tarih uydurmaması, emin olmadığı yerleri `[KONTROL ET: …]` diye işaretlemesi söylendi. Yine de her şeyi resmî kaynaktan kontrol et.
- **Claude Code kullanıyorsan:** Claude Code kendi girişinin (`/login`) süresinin dolduğunu söylerse devam etmeden önce `/login` yap. Yoksa Claude Code sormadan bu Console girişine geçip konuşmayı o hesaba faturalandırabilir.

## İnternette yayınlama (Aşama 7)

Uygulama **GitHub**'a (kodun saklandığı yer) yüklenir, **Vercel** de oradan alıp bir internet adresinde yayınlar.
Kodunu her güncellediğinde Vercel siteyi kendiliğinden yeniler.

### Neden şifre var?
İnternetteki site herkese açıktır. Şifre olmasa adresi bulan herkes senin anahtarınla yapay zekâyı kullanıp sana fatura çıkarabilirdi.
Bu yüzden Vercel'de yapay zekâ **sadece şifreyi bilenler için** çalışır. `APP_PASSWORD` tanımlanmazsa yapay zekâ hiç çalışmaz.
Şifre yapay zekâ dışındaki bölümleri kilitlemez; şablonlar, kayıtlar ve EKYS herkese açık sayfada çalışır (ama kayıtlar herkesin kendi tarayıcısında kalır).

### Adımlar
1. **GitHub'da özel (Private) depo aç.** Depo mutlaka **Private** olmalı: `src/data.js` dosyasındaki örnek profilde adın ve okul bilgilerin var.
2. **Kodu GitHub'a gönder.** Bilgisayardaki proje zaten Git deposu olarak hazır. `git remote add origin <depo-adresi>` ve `git push -u origin main` komutları ile gönderilir.
   `.env.local`, `node_modules`, `dist` ve `_yedek_sablon` gönderilmez (`.gitignore`).
3. **Vercel'de projeyi içe aktar.** [vercel.com](https://vercel.com) > **Add New… > Project** > GitHub deposunu seç. Ayarlar `vercel.json`'dan otomatik gelir (Framework: Vite).
4. **Ortam değişkenlerini gir** (Environment Variables), **Deploy**'a basmadan önce:
   | Ad | Değer |
   | --- | --- |
   | `ANTHROPIC_API_KEY` | Console'dan aldığın anahtar (`ant auth login` Vercel'de çalışmaz, anahtar gerekir) |
   | `APP_PASSWORD` | En az 12 karakterlik, başka yerde kullanmadığın bir şifre |

   Bu değerleri sadece Vercel'in kendi ekranına yaz; sohbete, koda ya da GitHub'a yazma.
5. **Deploy.** Birkaç dakika sonra `https://<proje-adı>.vercel.app` gibi bir adres verilir.
6. **Şifreyi gir.** Sitede **Profilim > Yapay zekâ erişimi** bölümüne `APP_PASSWORD`'ü yaz ve "Kaydet ve dene"ye bas. Şifre sadece o tarayıcıda saklanır.
7. **Kayıtlarını taşı.** Bilgisayarındaki uygulamada (localhost) **Profilim > Yedekleme > Yedeği indir**. İnternetteki sitede **Yedekten geri yükle** ile o dosyayı seç.

Değişkenleri sonradan değiştirirsen Vercel'de **Deployments > ... > Redeploy** yapman gerekir.

### Bilgisayarında şifre
`npm run dev` ile çalışırken şifre istenmez. Denemek istersen `.env.local` dosyasına `APP_PASSWORD=...` satırını ekle ve sunucuyu yeniden başlat.

## Bilmen gerekenler
- **Yedek al.** Kayıtlar sadece tarayıcıda durur; tarayıcı verisini silersen kaybolur. Ara sıra **Profilim > Yedekleme > Yedeği indir** yap. Yedek dosyası kayıtlarını içerir (şifreyi içermez); onu da özenle sakla.
- **Kayıtlar ayrı tutulur.** Claude'daki önizlemede kaydettiğin içerikler bilgisayarındaki projede görünmez. Her adresin kendi tarayıcı hafızası vardır.
- **Bir şey bozulursa** terminaldeki ya da tarayıcıdaki kırmızı hata mesajının fotoğrafını bana gönder. Birlikte çözeriz.
- **Kodu değiştirmek istersen** küçük bir yerle başla. Örneğin `data.js` dosyasındaki bir kart açıklamasını değiştir ve kaydet. Ekranın kendiliğinden güncellendiğini göreceksin.
