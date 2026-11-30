'use strict';

/**
 * Yukiora Music Canlı Ses Filtreleri (FFmpeg DSP)
 */
const FILTRELER = {
    kapali: {
        id: 'kapali',
        ad: 'Filtresiz (Normal)',
        aciklama: 'Orijinal stüdyo kaydı, ek filtre uygulanmaz.',
        icon: 'fa-ban',
        emoji: '⚡',
        ffmpeg: (vol) => `volume=${vol}`
    },
    bassboost: {
        id: 'bassboost',
        ad: 'Bassboost (Dengeli)',
        aciklama: 'Düşük bas frekanslarını +8dB güçlendirir.',
        icon: 'fa-volume-high',
        emoji: '🔊',
        ffmpeg: (vol) => `volume=${vol},bass=g=8:f=110:w=0.6`
    },
    bassboost_hard: {
        id: 'bassboost_hard',
        ad: 'Bassboost (Yüksek / Hard)',
        aciklama: 'Bas frekanslarını +14dB patlatır.',
        icon: 'fa-drum',
        emoji: '💥',
        ffmpeg: (vol) => `volume=${vol},bass=g=14:f=110:w=0.6`
    },
    nightcore: {
        id: 'nightcore',
        ad: 'Nightcore (Hızlı & Tiz)',
        aciklama: 'Hızı %25 artırır, ses perdesini yükseltir.',
        icon: 'fa-bolt',
        emoji: '🐱',
        ffmpeg: (vol) => `volume=${vol},asetrate=48000*1.25,aresample=48000,atempo=1.0`
    },
    slowed: {
        id: 'slowed',
        ad: 'Slowed + Reverb (Lo-Fi)',
        aciklama: 'Şarkıyı %15 yavaşlatır ve derin gece yankısı ekler.',
        icon: 'fa-moon',
        emoji: '🌙',
        ffmpeg: (vol) => `volume=${vol},asetrate=48000*0.85,aresample=48000,atempo=1.0,aecho=0.8:0.9:1000:0.3`
    },
    '8d': {
        id: '8d',
        ad: '8D Audio (Uzamsal Ses)',
        aciklama: 'Kulaklıklar için sesi 360° döndüren uzamsal efekt.',
        icon: 'fa-headphones',
        emoji: '🎧',
        ffmpeg: (vol) => `volume=${vol},apulsator=hz=0.125`
    },
    vaporwave: {
        id: 'vaporwave',
        ad: 'Vaporwave (Retro Chill)',
        aciklama: 'Nostaljik 80\'ler yavaşlatılmış kaset tonu.',
        icon: 'fa-water',
        emoji: '🌊',
        ffmpeg: (vol) => `volume=${vol},asetrate=48000*0.8,aresample=48000,atempo=1.0`
    },
    karaoke: {
        id: 'karaoke',
        ad: 'Karaoke (Vokal Azaltıcı)',
        aciklama: 'Orta frekans insan sesini kısarak enstrümanı öne çıkarır.',
        icon: 'fa-microphone',
        emoji: '🎤',
        ffmpeg: (vol) => `volume=${vol},stereotools=mlev=0.01`
    },
    treble: {
        id: 'treble',
        ad: 'Treble Boost (Tiz & Netlik)',
        aciklama: 'Yüksek tiz frekanslarını parlatır, vokalleri netleştirir.',
        icon: 'fa-sliders',
        emoji: '✨',
        ffmpeg: (vol) => `volume=${vol},treble=g=8`
    }
};

function filtreGetir(filtreAdi) {
    if (!filtreAdi) return FILTRELER.kapali;
    const key = String(filtreAdi).toLowerCase().trim();
    return FILTRELER[key] || FILTRELER.kapali;
}

function tumFiltreler() {
    return Object.values(FILTRELER);
}

module.exports = {
    FILTRELER,
    filtreGetir,
    tumFiltreler
};
