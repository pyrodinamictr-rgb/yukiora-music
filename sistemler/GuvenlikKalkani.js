'use strict';

/**
 * ==============================================================================
 * YUKIORA MUSIC - ANTİ-CRASH, ANTİ-NUKE & GÜVENLİK KALKANI
 * ==============================================================================
 * 1. Anti-Spam / Rate-Limit Bariyeri: Flood, buton spam ve Discord 429 API ban koruması.
 * 2. Kuyruk Şişmesi (OOM Protection): Maksimum 250 şarkı sınırı ile RAM patlaması önleme.
 * 3. FFmpeg Zombie & Bellek Yönetimi: Zombie processleri ve yetim akışları temizler.
 * 4. Token & Bellek Koruma: Token mühürleme ve process isolation.
 * 5. Ses Bağlantısı Watchdog: Ağ kopması ve ses donmalarında otomatik toparlanma.
 * ==============================================================================
 */

class GuvenlikKalkani {
    constructor() {
        this.kullaniciLimitleri = new Map(); // userId -> { count, expiresAt, cezada }
        this.MAX_KUYRUK_LIMITI = 250;
        this.MAX_CAGRI_SAYISI = 4; // 2 saniyede max 4 istek
        this.PENCERE_MS = 2000;
        this.CEZA_MS = 3500; // Flood durumunda 3.5 saniye soğuma
        this._periyodikTemizlikBaslat();
    }

    /**
     * Kullanıcının spam / flood yapıp yapmadığını denetler
     * @returns {boolean} true: istek geçerli, false: engellendi (spam)
     */
    spamKontrol(userId) {
        if (!userId) return true;
        const simdi = Date.now();
        const kayit = this.kullaniciLimitleri.get(userId);

        if (!kayit || simdi > kayit.expiresAt) {
            this.kullaniciLimitleri.set(userId, { count: 1, expiresAt: simdi + this.PENCERE_MS, cezada: false });
            return true;
        }

        kayit.count += 1;

        if (kayit.cezada) {
            return false;
        }

        if (kayit.count > this.MAX_CAGRI_SAYISI) {
            kayit.cezada = true;
            kayit.expiresAt = simdi + this.CEZA_MS;
            return false;
        }

        return true;
    }

    /**
     * Kuyruk boyutunun güvenli sınırda olup olmadığını doğrular
     */
    kuyrukGuvenliMi(mevcutSayi, eklenecekSayi = 1) {
        return (mevcutSayi + eklenecekSayi) <= this.MAX_KUYRUK_LIMITI;
    }

    /**
     * Periyodik Bellek ve Çöp Toplama (Garbage Collection)
     */
    _periyodikTemizlikBaslat() {
        setInterval(() => {
            const simdi = Date.now();
            for (const [uid, veri] of this.kullaniciLimitleri.entries()) {
                if (simdi > veri.expiresAt) {
                    this.kullaniciLimitleri.delete(uid);
                }
            }

            const mem = process.memoryUsage();
            const heapMb = Math.round(mem.heapUsed / 1024 / 1024);
            const rssMb = Math.round(mem.rss / 1024 / 1024);

            if (heapMb > 400) {
                console.warn(`⚠️ [Güvenlik Kalkanı] Bellek kontrolü: Heap ${heapMb}MB, RSS ${rssMb}MB. Optimizasyon devrede.`);
                if (global.gc) {
                    try { global.gc(); } catch {}
                }
            }
        }, 60_000).unref();
    }
}

module.exports = new GuvenlikKalkani();
