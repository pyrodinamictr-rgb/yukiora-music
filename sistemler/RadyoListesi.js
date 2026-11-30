'use strict';

const { getEmoji, getButtonEmoji } = require('./emojiler.js');

/**
 * 100% Doğrulanmış, Kesintisiz 7/24 Canlı Radyo & Ambiyans İstasyonları
 * Tüm akışlar FFmpeg ve doğrudan ses soketi üzerinden test edilmiştir.
 */
const RADYO_ISTASYONLARI = [
    {
        id: 'kralpop',
        name: 'Kral Pop',
        icon: getEmoji('ym_rad_pop'),
        emojiId: getButtonEmoji('ym_rad_pop'),
        genre: 'Türkçe Pop & Top 20',
        url: 'https://dygedge.radyotvonline.net/kralpop/playlist.m3u8'
    },
    {
        id: 'powerturk',
        name: 'PowerTürk',
        icon: getEmoji('ym_rad_pop'),
        emojiId: getButtonEmoji('ym_rad_pop'),
        genre: 'En Çok Dinlenen Türkçe Pop',
        url: 'https://listen.powerapp.com.tr/powerturk/mpeg/icecast.audio'
    },
    {
        id: 'superfm',
        name: 'Süper FM',
        icon: getEmoji('ym_rad_pop'),
        emojiId: getButtonEmoji('ym_rad_pop'),
        genre: 'Karnaval Türkçe Hit',
        url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/SUPER_FM.mp3'
    },
    {
        id: 'slowturk',
        name: 'SlowTürk',
        icon: getEmoji('ym_rad_slow'),
        emojiId: getButtonEmoji('ym_rad_slow'),
        genre: 'Duygusal & Aşk Şarkıları',
        url: 'https://radyo.duhnet.tv/slowturk'
    },
    {
        id: 'joyturk',
        name: 'JoyTürk',
        icon: getEmoji('ym_rad_slow'),
        emojiId: getButtonEmoji('ym_rad_slow'),
        genre: 'Türkçe Akustik & Slow',
        url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/JOY_TURK_SC'
    },
    {
        id: 'kralfm',
        name: 'Kral FM',
        icon: getEmoji('ym_rad_slow'),
        emojiId: getButtonEmoji('ym_rad_slow'),
        genre: 'Damar, Arabesk & Nostalji',
        url: 'https://dygedge2.radyotvonline.net/kralfm/playlist.m3u8'
    },
    {
        id: 'powerfm',
        name: 'Power FM',
        icon: getEmoji('ym_rad_hit'),
        emojiId: getButtonEmoji('ym_rad_hit'),
        genre: 'En Çok Dinlenen Yabancı Hit',
        url: 'https://listen.powerapp.com.tr/powerfm/mpeg/icecast.audio'
    },
    {
        id: 'metrofm',
        name: 'Metro FM',
        icon: getEmoji('ym_rad_hit'),
        emojiId: getButtonEmoji('ym_rad_hit'),
        genre: 'Karnaval 1 Numara Yabancı Müzik',
        url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/METRO_FM.mp3'
    },
    {
        id: 'virginradio',
        name: 'Virgin Radio',
        icon: getEmoji('ym_rad_hit'),
        emojiId: getButtonEmoji('ym_rad_hit'),
        genre: 'Karnaval Hip-Hop & Rock & Pop',
        url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/VIRGIN_RADIO.mp3'
    },
    {
        id: 'joyfm',
        name: 'Joy FM',
        icon: getEmoji('ym_rad_slow'),
        emojiId: getButtonEmoji('ym_rad_slow'),
        genre: 'Yabancı Slow, Caz & Easy Listening',
        url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/JOY_FM.mp3'
    },
    {
        id: 'powerdance',
        name: 'Power Dance',
        icon: getEmoji('ym_rad_dance'),
        emojiId: getButtonEmoji('ym_rad_dance'),
        genre: 'EDM, Club & Dans Müziği',
        url: 'https://listen.powerapp.com.tr/powerdance/mpeg/icecast.audio'
    },
    {
        id: 'lofi',
        name: 'Lo-Fi Chill Beats',
        icon: getEmoji('ym_rad_chill'),
        emojiId: getButtonEmoji('ym_rad_chill'),
        genre: 'Ders Çalışma & Odaklanma Lo-Fi',
        url: 'https://play.streamafrica.net/lofiradio'
    },
    {
        id: 'nightwave',
        name: 'Nightwave Plaza',
        icon: getEmoji('ym_rad_chill'),
        emojiId: getButtonEmoji('ym_rad_chill'),
        genre: '80ler & 90lar Synthwave / Vaporwave',
        url: 'https://radio.plaza.one/mp3'
    },
    {
        id: 'yagmur',
        name: 'Huzur & Yağmur Ambiyansı',
        icon: getEmoji('ym_rad_chill'),
        emojiId: getButtonEmoji('ym_rad_chill'),
        genre: 'Rahatlatıcı Yağmur & Doğa Sesi',
        url: 'https://stream.zeno.fm/0r0xa792kwzuv'
    }
];

function istasyonBul(arama) {
    if (!arama) return null;
    const q = String(arama).toLowerCase().trim().replace(/[^a-z0-9]/g, '');
    return RADYO_ISTASYONLARI.find(r => 
        r.id.toLowerCase() === q || 
        r.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(q)
    ) || null;
}

module.exports = {
    RADYO_ISTASYONLARI,
    istasyonBul
};
