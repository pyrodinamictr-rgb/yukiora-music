'use strict';

require('dotenv').config();

module.exports = {
    // Bot Kimlik ve Prefix Ayarları
    prefix: process.env.PREFIX || '.',
    defaultVolume: Math.min(100, Math.max(1, Number(process.env.DEFAULT_VOLUME) || 75)),
    
    // 24/7 Ses Kanalında Kalma (Varsayılan kapalı, komutla veya env ile açılabilir)
    stayInVoice247: process.env.STAY_247 === 'true',
    
    // Otomatik ayrılma bekleme süresi (5 dakika boyunca müzik çalmazsa; saniye cinsinden)
    autoLeaveTimeoutSeconds: 300,

    // Tema Renkleri
    colors: {
        primary: 0x9B59B6,   // Mor (Yukiora Müzik Teması)
        success: 0x2ECC71,   // Yeşil
        warning: 0xF1C40F,   // Sarı
        error: 0xED4245,     // Kırmızı
        info: 0x3498DB       // Mavi
    },

    // UI Emojileri (Developer Portal Özel Emojileri)
    get emojis() {
        const { getEmoji } = require('./sistemler/emojiler.js');
        return {
            play: getEmoji('play'),
            pause: getEmoji('pause'),
            stop: getEmoji('stop'),
            skip: getEmoji('skip'),
            previous: getEmoji('previous'),
            loopTrack: getEmoji('loopTrack'),
            loopQueue: getEmoji('loopQueue'),
            shuffle: getEmoji('shuffle'),
            volumeHigh: getEmoji('volHigh'),
            volumeLow: getEmoji('volLow'),
            volumeMute: getEmoji('volLow'),
            queue: getEmoji('queue'),
            music: getEmoji('music'),
            disc: getEmoji('vinyl'),
            radio: getEmoji('radio'),
            sparkles: getEmoji('sparkles'),
            check: getEmoji('success'),
            cross: getEmoji('error'),
            warning: getEmoji('warning'),
            info: getEmoji('info'),
            search: getEmoji('search'),
            ping: getEmoji('ping'),
            live: getEmoji('live')
        };
    }
};
