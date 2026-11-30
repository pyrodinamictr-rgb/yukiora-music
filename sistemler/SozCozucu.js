'use strict';

/**
 * Yukiora Music Şarkı Sözleri Çözücü Motoru (Lyrics Engine)
 * LRCLIB REST API tabanlı; senkronize ve düz metin şarkı sözlerini çözer.
 */

function sarkiBasliginiTemizle(baslik) {
    if (!baslik) return { artist: '', title: '' };

    let temiz = baslik
        .replace(/\(official\s*(music\s*)?video\)/gi, '')
        .replace(/\[official\s*(music\s*)?video\]/gi, '')
        .replace(/\(official\s*audio\)/gi, '')
        .replace(/\[official\s*audio\]/gi, '')
        .replace(/\(klip\)/gi, '')
        .replace(/\[klip\]/gi, '')
        .replace(/\(video\s*klip\)/gi, '')
        .replace(/\[video\s*klip\]/gi, '')
        .replace(/\(lyrics?\)/gi, '')
        .replace(/\[lyrics?\]/gi, '')
        .replace(/\(sözleri?\)/gi, '')
        .replace(/\[sözleri?\]/gi, '')
        .replace(/\(audio\)/gi, '')
        .replace(/\[audio\]/gi, '')
        .replace(/\(4k\)/gi, '')
        .replace(/\[4k\]/gi, '')
        .replace(/\(hd\)/gi, '')
        .replace(/\[hd\]/gi, '')
        .replace(/\|\s*.*$/g, '')
        .trim();

    let artist = '';
    let title = temiz;

    if (temiz.includes(' - ')) {
        const parts = temiz.split(' - ');
        artist = parts[0].trim();
        title = parts.slice(1).join(' - ').trim();
    } else if (temiz.includes('–')) {
        const parts = temiz.split('–');
        artist = parts[0].trim();
        title = parts.slice(1).join('–').trim();
    }

    return { artist, title };
}

function senkronizeSozleriAyristir(lrcText) {
    if (!lrcText || typeof lrcText !== 'string') return [];

    const satirlar = lrcText.split('\n');
    const sonuc = [];
    const zamanRegex = /\[(\d{2}):(\d{2}(?:\.\d{1,3})?)\]/g;

    for (const satir of satirlar) {
        const matches = [...satir.matchAll(zamanRegex)];
        if (matches.length === 0) continue;

        const metin = satir.replace(zamanRegex, '').trim();
        if (!metin) continue;

        for (const match of matches) {
            const dk = parseInt(match[1], 10);
            const sn = parseFloat(match[2]);
            const toplamSaniye = (dk * 60) + sn;
            sonuc.push({
                saniye: Math.round(toplamSaniye * 10) / 10,
                zaman: `${String(dk).padStart(2, '0')}:${String(Math.floor(sn)).padStart(2, '0')}`,
                metin
            });
        }
    }

    sonuc.sort((a, b) => a.saniye - b.saniye);
    return sonuc;
}

async function sozleriGetir(sarkiAdi, sanatciAdi = '') {
    if (!sarkiAdi) return null;

    const { artist: parArtist, title: parTitle } = sarkiBasliginiTemizle(sarkiAdi);
    const sonArtist = sanatciAdi || parArtist;
    const sonTitle = parTitle || sarkiAdi;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        // 1. Doğrudan GET sorgusu dene
        if (sonArtist && sonTitle) {
            const url = `https://lrclib.net/api/get?track_name=${encodeURIComponent(sonTitle)}&artist_name=${encodeURIComponent(sonArtist)}`;
            try {
                const res = await fetch(url, {
                    headers: { 'User-Agent': 'YukioraMusic/2.0 (Discord Bot)' },
                    signal: controller.signal
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && (data.plainLyrics || data.syncedLyrics)) {
                        clearTimeout(timeoutId);
                        return {
                            found: true,
                            id: data.id,
                            title: data.trackName || sonTitle,
                            artist: data.artistName || sonArtist,
                            album: data.albumName || '',
                            duration: data.duration || 0,
                            plainLyrics: data.plainLyrics || '',
                            syncedLyrics: senkronizeSozleriAyristir(data.syncedLyrics),
                            hasSynced: !!data.syncedLyrics
                        };
                    }
                }
            } catch {}
        }

        // 2. Arama sorgusu ile ilk eşleşmeyi dene
        const aramaKelimesi = `${sonArtist} ${sonTitle}`.trim();
        const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(aramaKelimesi)}`;
        const sRes = await fetch(searchUrl, {
            headers: { 'User-Agent': 'YukioraMusic/2.0 (Discord Bot)' },
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (sRes.ok) {
            const list = await sRes.json();
            if (Array.isArray(list) && list.length > 0) {
                // Şarkı sözü olan ilk sonucu seç
                const item = list.find(x => x.plainLyrics || x.syncedLyrics) || list[0];
                return {
                    found: true,
                    id: item.id,
                    title: item.trackName || sonTitle,
                    artist: item.artistName || sonArtist,
                    album: item.albumName || '',
                    duration: item.duration || 0,
                    plainLyrics: item.plainLyrics || '',
                    syncedLyrics: senkronizeSozleriAyristir(item.syncedLyrics),
                    hasSynced: !!item.syncedLyrics
                };
            }
        }
    } catch (err) {
        console.warn('[SozCozucu] Şarkı sözü alınırken hata:', err.message);
    }

    return {
        found: false,
        title: sonTitle,
        artist: sonArtist,
        plainLyrics: 'Bu şarkı için henüz şarkı sözü bulunamadı.',
        syncedLyrics: [],
        hasSynced: false
    };
}

module.exports = {
    sarkiBasliginiTemizle,
    senkronizeSozleriAyristir,
    sozleriGetir
};
