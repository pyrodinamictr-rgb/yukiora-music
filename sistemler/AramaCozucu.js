'use strict';

const yts = require('yt-search');
const { fetch } = require('undici');
const { Ytdl } = require('@distube/ytdl-core');
const { istasyonBul } = require('./RadyoListesi.js');

const ytdl = new Ytdl();

/**
 * Süreyi biçimlendirir (saniye -> "mm:ss" veya "hh:mm:ss")
 */
function formatSure(saniye) {
    if (!saniye || isNaN(saniye) || saniye <= 0) return 'Canlı Yayın';
    const h = Math.floor(saniye / 3600);
    const m = Math.floor((saniye % 3600) / 60);
    const s = Math.floor(saniye % 60);
    if (h > 0) {
        return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Spotify Embed API üzerinden parça, çalma listesi veya albüm meta verilerini çözer
 */
async function spotifyEmbedCoz(url) {
    try {
        let hedefUrl = url;

        // spotify.link kısaltılmış link yönlendirmesini çöz
        if (hedefUrl.includes('spotify.link')) {
            const redirectRes = await fetch(hedefUrl, { method: 'HEAD', redirect: 'follow' });
            hedefUrl = redirectRes.url || hedefUrl;
        }

        const match = hedefUrl.match(/https?:\/\/(?:open\.)?spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist)\/([a-zA-Z0-9]+)/i);
        if (!match) return null;

        const [, type, id] = match;
        const embedUrl = `https://open.spotify.com/embed/${type}/${id}`;
        const res = await fetch(embedUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });
        if (!res.ok) return null;

        const html = await res.text();
        const scriptMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
        if (!scriptMatch) return null;

        const data = JSON.parse(scriptMatch[1]);
        const entity = data.props?.pageProps?.state?.data?.entity;
        if (!entity) return null;

        const title = entity.name || entity.title || 'Spotify';
        const image = entity.coverArt?.sources?.[0]?.url || entity.visualIdentity?.image?.[0]?.url || null;

        if (type === 'track') {
            const artists = entity.artists?.map(a => a.name).join(', ') || entity.subtitle || '';
            const trackTitle = entity.name || entity.title;
            return {
                type: 'track',
                title: trackTitle,
                artist: artists,
                query: `${trackTitle} ${artists}`.trim(),
                durationSeconds: Math.round((entity.duration || 0) / 1000),
                thumbnail: image
            };
        } else {
            // playlist veya album
            const rawList = entity.trackList || [];
            const tracks = rawList.map(t => {
                const trackName = t.title || t.name;
                const artistName = t.subtitle || t.artists?.map(a => a.name).join(', ') || '';
                return {
                    title: `${trackName} - ${artistName}`,
                    query: `${trackName} ${artistName}`.trim(),
                    durationSeconds: Math.round((t.duration || 0) / 1000)
                };
            }).filter(t => t.query.length > 0);

            return {
                type: type, // 'playlist' veya 'album'
                title: title,
                thumbnail: image,
                tracks
            };
        }
    } catch (e) {
        console.warn('[AramaCozucu] Spotify embed çözümleme uyarısı:', e.message);
        return null;
    }
}

/**
 * Kullanıcı girdisini analiz eder ve çalınabilir parça nesnesi/nesneleri döndürür
 */
async function parcaCoz(girdi, talepEden) {
    const sorgu = String(girdi || '').trim();
    if (!sorgu) return null;

    const talepEdenBilgisi = {
        id: talepEden.id,
        kullaniciAdi: talepEden.displayName || talepEden.username,
        avatar: talepEden.displayAvatarURL?.() || null
    };

    // 1. Canlı Radyo Kontrolü
    const radyo = istasyonBul(sorgu);
    if (radyo) {
        return {
            tur: 'tekli',
            parcalar: [{
                baslik: `${radyo.icon} ${radyo.name} (${radyo.genre})`,
                url: radyo.url,
                sureSaniye: 0,
                sureFormat: '7/24 Canlı',
                kanal: 'Yukiora Canlı Radyo',
                kucukResim: 'https://cdn.discordapp.com/emojis/858682181781225482.webp?size=128&quality=lossless',
                kaynak: 'radyo',
                talepEden: talepEdenBilgisi
            }]
        };
    }

    // 2. Doğrudan Ses Dosyası / Akış Linki (.mp3, .m3u8, .ogg, .wav, vb.)
    if (/^https?:\/\/.*\.(mp3|m3u8|ogg|wav|flac|aac)(\?.*)?$/i.test(sorgu)) {
        const parcaAdi = sorgu.split('/').pop().split('?')[0] || 'Canlı Ses Akışı';
        return {
            tur: 'tekli',
            parcalar: [{
                baslik: decodeURIComponent(parcaAdi),
                url: sorgu,
                sureSaniye: 0,
                sureFormat: 'Doğrudan Akış',
                kanal: 'Doğrudan URL',
                kucukResim: null,
                kaynak: 'url',
                talepEden: talepEdenBilgisi
            }]
        };
    }

    // 3. Spotify Linki Çözümleme (Track, Playlist veya Album)
    if (/https?:\/\/(?:open\.)?spotify\.com|spotify\.link/i.test(sorgu)) {
        const spResult = await spotifyEmbedCoz(sorgu);
        if (spResult) {
            if (spResult.type === 'track') {
                // Tekli parça: YouTube'dan ses akışını bul
                const aramaSonucu = await yts(spResult.query).catch(() => null);
                const video = aramaSonucu?.videos?.[0];
                if (video) {
                    return {
                        tur: 'tekli',
                        parcalar: [{
                            baslik: `${spResult.title} - ${spResult.artist}`,
                            url: video.url,
                            sureSaniye: video.seconds || spResult.durationSeconds,
                            sureFormat: video.timestamp || formatSure(spResult.durationSeconds),
                            kanal: video.author?.name || 'Spotify',
                            kucukResim: spResult.thumbnail || video.thumbnail,
                            kaynak: 'spotify',
                            talepEden: talepEdenBilgisi
                        }]
                    };
                }
            } else if (spResult.tracks && spResult.tracks.length > 0) {
                // Çalma Listesi veya Albüm: İlk parçayı hemen çöz, geri kalanları hızlı kuyruk için hazırla
                const ilkSarki = spResult.tracks[0];
                const ilkVideoSonuc = await yts(ilkSarki.query).catch(() => null);
                const ilkVideo = ilkVideoSonuc?.videos?.[0];

                const parcalar = [];
                // İlk parçayı ekle
                parcalar.push({
                    baslik: ilkSarki.title,
                    url: ilkVideo?.url || null,
                    aramaSorgusu: ilkSarki.query,
                    sureSaniye: ilkVideo?.seconds || ilkSarki.durationSeconds || 0,
                    sureFormat: ilkVideo?.timestamp || formatSure(ilkSarki.durationSeconds),
                    kanal: ilkVideo?.author?.name || 'Spotify',
                    kucukResim: spResult.thumbnail || ilkVideo?.thumbnail || null,
                    kaynak: ilkVideo?.url ? 'spotify' : 'spotify_lazy',
                    talepEden: talepEdenBilgisi
                });

                // Kalan tüm parçaları gecikmesiz olarak lazy kuyruğa ekle
                for (let i = 1; i < spResult.tracks.length; i++) {
                    const t = spResult.tracks[i];
                    parcalar.push({
                        baslik: t.title,
                        url: null,
                        aramaSorgusu: t.query,
                        sureSaniye: t.durationSeconds || 0,
                        sureFormat: formatSure(t.durationSeconds),
                        kanal: 'Spotify',
                        kucukResim: spResult.thumbnail,
                        kaynak: 'spotify_lazy',
                        talepEden: talepEdenBilgisi
                    });
                }

                return {
                    tur: 'playlist',
                    baslik: `${spResult.title} (${spResult.type === 'album' ? 'Spotify Albümü' : 'Spotify Çalma Listesi'})`,
                    parcaSayisi: parcalar.length,
                    parcalar
                };
            }
        }
    }

    // 4. YouTube Çalma Listesi Çözümleme (list=PL..., list=OL..., list=...)
    if (sorgu.includes('list=')) {
        const playlistIdMatch = sorgu.match(/[?&]list=([a-zA-Z0-9_-]+)/i);
        const playlistId = playlistIdMatch ? playlistIdMatch[1] : null;

        // RD (Radio/Mix), UL, TL dinamik YouTube miksleridir; gerçek çalma listesi API'sinde bulunmaz
        const isDynamicMix = playlistId && (playlistId.startsWith('RD') || playlistId.startsWith('UL') || playlistId.startsWith('TL'));

        if (playlistId && !isDynamicMix) {
            try {
                const pl = await ytdl.getPlaylist(sorgu);
                if (pl && pl.videos && pl.videos.length > 0) {
                    const parcalar = pl.videos.map(v => ({
                        baslik: v.title,
                        url: v.url || `https://www.youtube.com/watch?v=${v.id}`,
                        sureSaniye: v.lengthSeconds ? parseInt(v.lengthSeconds, 10) : 0,
                        sureFormat: formatSure(v.lengthSeconds ? parseInt(v.lengthSeconds, 10) : 0),
                        kanal: v.author?.name || pl.author?.name || 'YouTube',
                        kucukResim: v.thumbnails?.[0]?.url || null,
                        kaynak: 'youtube_playlist',
                        talepEden: talepEdenBilgisi
                    }));

                    return {
                        tur: 'playlist',
                        baslik: pl.title || 'YouTube Çalma Listesi',
                        parcaSayisi: parcalar.length,
                        parcalar
                    };
                }
            } catch (plErr) {
                console.warn('[AramaCozucu] YouTube playlist getPlaylist uyarısı:', plErr.message);
            }
        }
    }

    // 5. Doğrudan YouTube Video ID / Link Çözümleme
    const videoIdMatch = sorgu.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([a-zA-Z0-9_-]{11})/i);
    const videoId = videoIdMatch ? videoIdMatch[1] : null;

    if (videoId) {
        try {
            const video = await yts({ videoId });
            if (video) {
                return {
                    tur: 'tekli',
                    parcalar: [{
                        baslik: video.title,
                        url: `https://www.youtube.com/watch?v=${video.videoId || videoId}`,
                        sureSaniye: video.seconds || video.duration?.seconds || 0,
                        sureFormat: video.timestamp || video.duration?.timestamp || formatSure(video.seconds),
                        kanal: video.author?.name || 'YouTube',
                        kucukResim: video.thumbnail || video.image,
                        kaynak: 'youtube',
                        talepEden: talepEdenBilgisi
                    }]
                };
            }
        } catch (vidErr) {
            console.warn('[AramaCozucu] VideoId arama uyarısı:', vidErr.message);
        }
    }

    // 6. YouTube Genel Metin Arama (Hızlı ve Güvenilir)
    try {
        const sonuc = await yts(sorgu);
        const video = sonuc?.videos?.[0];
        if (!video) return null;

        return {
            tur: 'tekli',
            parcalar: [{
                baslik: video.title,
                url: video.url,
                sureSaniye: video.seconds,
                sureFormat: video.timestamp || formatSure(video.seconds),
                kanal: video.author?.name || 'YouTube',
                kucukResim: video.thumbnail,
                kaynak: 'youtube',
                talepEden: talepEdenBilgisi
            }]
        };
    } catch (err) {
        console.error('[AramaCozucu] Arama hatası:', err.message);
        return null;
    }
}

module.exports = {
    parcaCoz,
    formatSure
};
