# 🎵 Yukiora Music Bot (7/24 Kesintisiz API Destekli Müzik Botu)

Yukiora topluluğu için özel olarak geliştirilmiş, ana sistem botundan bağımsız, yüksek kaliteli ve modern Discord Müzik Botu.

---

## 🌟 Öne Çıkan Özellikler

- **Gelişmiş Ses Motoru:** `@discordjs/voice` + `prism-media` + `@distube/ytdl-core` ile kesintisiz, 0 takılmalı ses akışı.
- **Çoklu Kaynak Desteği:**
  - 🎥 **YouTube:** Şarkı adı aramaları ve direkt YouTube video/playlist linkleri.
  - 🟢 **Spotify:** Şarkı, albüm ve çalma listesi bağlantıları (Otomatik meta çözümleme).
  - 📻 **7/24 Canlı Radyo:** Kral Pop, SlowTürk, PowerTürk, Radyo Fenomen, JoyTürk, Lo-Fi Chill Beats, 80'ler & 90'lar Nostalji, Doğa Ambiyansı.
  - 🔗 **Doğrudan Akışlar:** `.mp3`, `.m3u8`, `.ogg`, `.wav` doğrudan internet ses akışları.
- **İnteraktif Çalar Kontrol Paneli:** Çalan her şarkıda butonlarla tek tıkla kontrol:
  - ⏯️ Oynat / Duraklat
  - ⏭️ Şarkıyı Geç
  - ⏹️ Durdur & Ayrıl
  - 🔁 Döngü (Tek Şarkı / Bütün Kuyruk / Kapalı)
  - 🔀 Kuyruğu Karıştır
  - 🔉 / 🔊 Ses Azalt / Arttır (-10% / +10%)
  - 📜 Kuyruk Listesi
  - 📻 7/24 Kanalda Kalma Modu
- **Çift Komut Desteği:** Hem `.` (veya `!`) prefixiyle hem de Slash (`/`) komutlarıyla çalışır.

---

## 🚀 Hızlı Başlangıç (3 Adımda Kurulum)

### 1. Yeni Botunuzu Discord Developer Portal'dan Oluşturun
1. [Discord Developer Portal](https://discord.com/developers/applications) adresine gidin.
2. Sağ üstten **New Application** butonuna tıklayın, bota bir isim verin (Örn: `Yukiora Music`).
3. Sol menüden **Bot** sekmesine gelin:
   - **Reset Token** butonuna tıklayarak botunuzun tokenini kopyalayın.
   - Aşağı kaydırın ve **Privileged Gateway Intents** bölümündeki şu 3 seçeneği açın:
     - ✅ **Presence Intent**
     - ✅ **Server Members Intent**
     - ✅ **Message Content Intent**
   - Değişiklikleri kaydedin (**Save Changes**).

### 2. Tokeni `.env` Dosyasına Yapıştırın
`C:\Users\Administrator\Desktop\yukiora-music\.env` dosyasını açın:
```env
DISCORD_TOKEN=KOPYALADIGINIZ_BOT_TOKENI
PREFIX=.
DEFAULT_VOLUME=75
STAY_247=false
```

### 3. Özel Müzik Emojilerini Developer Portal'a Yükleyin (Tek Tıkla)
Klasördeki **`emojileri_yukle.bat`** dosyasına çift tıklayın!
Bu işlem:
- 17 adet yüksek çözünürlüklü neon siber müzik emojisini (`ym_play`, `ym_pause`, `ym_skip`, `ym_vinyl`, `ym_queue`, `ym_equalizer` vb.) otomatik olarak Discord Developer Portal uygulamanıza yükler.
- Botunuzun butonları ve mesajları artık Discord'un en şık özel uygulama emojileriyle parlar!

### 4. Botu Sunucunuza Davet Edin ve Başlatın
- **Davet Linki:** Developer Portal'da **OAuth2 -> URL Generator** bölümüne gelin:
  - Scope: `bot`, `applications.commands`
  - Bot Permissions: `Connect`, `Speak`, `Send Messages`, `Embed Links`, `Attach Files`, `Read Message History`, `Use External Emojis`
  - Oluşan linki tarayıcınızda açıp sunucunuza ekleyin.
- Klasördeki **`start.bat`** dosyasına çift tıklayarak botu 7/24 çalıştırın!

---

## 📜 Komut Listesi

| Komut | Kısayollar | Açıklama |
|---|---|---|
| `!play <şarkı/link>` | `!p`, `!çal` | YouTube veya Spotify'dan müzik aratıp çalar |
| `!pause` | `!duraklat` | Çalan müziği duraklatır |
| `!resume` | `!devam` | Duraklatılan müziği devam ettirir |
| `!skip` | `!s`, `!geç` | Sıradaki şarkıya geçer |
| `!stop` | `!durdur`, `!dc` | Müziği durdurur ve kanaldan ayrılır |
| `!queue` | `!q`, `!liste` | Çalma listesini sayfalı olarak gösterir |
| `!nowplaying` | `!np`, `!çalan` | Çalan parçanın canlı ilerleme çubuğunu açar |
| `!volume <1-100>`| `!ses`, `!vol` | Ses seviyesini dinamik ayarlar |
| `!loop` | `!döngü` | Tekrar modunu değiştirir (Tek / Kuyruk / Kapalı) |
| `!shuffle` | `!karıştır` | Kuyruktaki şarkıları rastgele karıştırır |
| `!radyo` | `!radio` | 7/24 canlı radyo menüsünü açar |
| `!247` | `!724`, `!stay`| Botun ses kanalında 7/24 kalmasını sağlar |
| `!yardim` | `!help` | Tüm komutları listeler |
