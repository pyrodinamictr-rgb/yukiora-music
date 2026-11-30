'use strict';

const fs = require('fs');
const path = require('path');

// Yüklenmiş Developer Portal uygulama emojileri haritası
let yuklenmisEmojiler = {};
const jsonPath = path.join(__dirname, 'emojiler.json');

function emojileriYukle() {
    try {
        if (fs.existsSync(jsonPath)) {
            const raw = fs.readFileSync(jsonPath, 'utf8');
            yuklenmisEmojiler = JSON.parse(raw);
        }
    } catch {}
}

emojileriYukle();

// Varsayılan Unicode fallback eşleştirmeleri (Uygulama emojisi yoksa devreye girer)
const VARSAYILAN_FALLBACKLER = {
    play: '▶️',
    pause: '⏸️',
    stop: '⏹️',
    skip: '⏭️',
    previous: '⏮️',
    loopTrack: '🔂',
    loopQueue: '🔁',
    shuffle: '🔀',
    volHigh: '🔊',
    volLow: '🔉',
    queue: '📜',
    vinyl: '💿',
    radio: '📻',
    music: '🎵',
    equalizer: '📊',
    sparkles: '✨',
    live: '🔴',
    success: '✅',
    check: '✅',
    error: '❌',
    cross: '❌',
    warning: '⚠️',
    info: 'ℹ️',
    search: '🔍',
    ping: '⚡'
};

const KOD_ESLESTIRMESI = {
    play: 'ym_play',
    pause: 'ym_pause',
    stop: 'ym_stop',
    skip: 'ym_skip',
    previous: 'ym_previous',
    loopTrack: 'ym_loop_track',
    loopQueue: 'ym_loop_queue',
    shuffle: 'ym_shuffle',
    volHigh: 'ym_vol_high',
    volLow: 'ym_vol_low',
    queue: 'ym_queue',
    vinyl: 'ym_vinyl',
    radio: 'ym_radio',
    music: 'ym_music',
    equalizer: 'ym_equalizer',
    sparkles: 'ym_sparkles',
    live: 'ym_live',
    success: 'ym_success',
    check: 'ym_success',
    error: 'ym_error',
    cross: 'ym_error',
    warning: 'ym_warning',
    info: 'ym_info',
    search: 'ym_search',
    ping: 'ym_ping'
};

/**
 * Metin ve embed içinde kullanılacak emoji etiketini döner (<:ym_play:123...> veya ▶️)
 */
function getEmoji(anahtar) {
    const appKey = KOD_ESLESTIRMESI[anahtar] || anahtar;
    if (yuklenmisEmojiler[appKey]?.tag) {
        return yuklenmisEmojiler[appKey].tag;
    }
    return VARSAYILAN_FALLBACKLER[anahtar] || '';
}

/**
 * Discord ButtonBuilder.setEmoji için uygun format döner ({ id: '...' } veya '▶️')
 */
function getButtonEmoji(anahtar) {
    const appKey = KOD_ESLESTIRMESI[anahtar] || anahtar;
    if (yuklenmisEmojiler[appKey]?.id) {
        return yuklenmisEmojiler[appKey].id;
    }
    return VARSAYILAN_FALLBACKLER[anahtar] || undefined;
}

/**
 * Bot başladığında Discord API'sinden en güncel emojileri çekip belleği günceller
 */
async function canliEmojileriSenkronizeEt(client) {
    try {
        if (!client.application) return;
        const appEmojis = await client.application.emojis.fetch();
        for (const [id, e] of appEmojis) {
            yuklenmisEmojiler[e.name] = {
                id: e.id,
                name: e.name,
                tag: `<:${e.name}:${e.id}>`
            };
        }
        console.log(`✨ [Uygulama Emojileri] ${appEmojis.size} adet Discord Developer Portal emojisi senkronize edildi.`);
    } catch (err) {
        console.warn('[Uygulama Emojileri Uyarısı]', err.message);
    }
}

const EMOJILER = new Proxy({}, {
    get(target, prop) {
        if (typeof prop !== 'string') return '';
        return getEmoji(prop);
    }
});

module.exports = {
    getEmoji,
    getButtonEmoji,
    canliEmojileriSenkronizeEt,
    emojileriYukle,
    EMOJILER
};
