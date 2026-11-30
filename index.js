'use strict';

/**
 * ==============================================================================
 * YUKIORA MUSIC BOT - 7/24 KESİNTİSİZ SES VE MÜZİK MOTORU (STANDALONE V1.0)
 * ==============================================================================
 * Ayrı, bağımsız, yüksek kaliteli API destekli Discord müzik botu.
 * Desteklenen Kaynaklar: YouTube, Spotify, Doğrudan Ses URL/HLS, 7/24 Canlı Radyo.
 * ==============================================================================
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const fs = require('fs');
const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const config = require('./config.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel, Partials.Message]
});

client.commands = new Collection();
client.aliases = new Collection();

// 1. Komutları Yükle
const komutlarDizini = path.join(__dirname, 'komutlar');
if (fs.existsSync(komutlarDizini)) {
    const komutDosyalari = fs.readdirSync(komutlarDizini).filter(f => f.endsWith('.js'));
    for (const dosya of komutDosyalari) {
        try {
            const komut = require(path.join(komutlarDizini, dosya));
            if (komut.name) {
                client.commands.set(komut.name, komut);
                if (Array.isArray(komut.aliases)) {
                    for (const alias of komut.aliases) {
                        client.aliases.set(alias, komut);
                    }
                }
            }
        } catch (err) {
            console.error(`[HATA - Komut Yüklenemedi: ${dosya}]`, err.message);
        }
    }
    console.log(`🎵 [Komutlar] ${client.commands.size} adet müzik komutu başarıyla yüklendi.`);
}

// 2. Olayları (Events) Yükle
const olaylarDizini = path.join(__dirname, 'events');
if (fs.existsSync(olaylarDizini)) {
    const olayDosyalari = fs.readdirSync(olaylarDizini).filter(f => f.endsWith('.js'));
    for (const dosya of olayDosyalari) {
        try {
            const olay = require(path.join(olaylarDizini, dosya));
            if (olay.name && typeof olay.execute === 'function') {
                if (olay.once) {
                    client.once(olay.name, (...args) => olay.execute(...args, client));
                } else {
                    client.on(olay.name, (...args) => olay.execute(...args, client));
                }
            }
        } catch (err) {
            console.error(`[HATA - Olay Yüklenemedi: ${dosya}]`, err.message);
        }
    }
    console.log(`⚡ [Olaylar] ${olayDosyalari.length} adet Discord olayı bağlandı.`);
}

// Global Hata Yakalama (Botun çökmesini önler)
process.on('unhandledRejection', (reason, promise) => {
    console.error('⚠️ [Yakalanmamış Promise Reddi]:', reason);
});

process.on('uncaughtException', (err) => {
    console.error('💥 [Kritik Beklenmeyen Hata]:', err);
});

// Botu Başlat
const TOKEN = process.env.DISCORD_TOKEN;
if (!TOKEN || TOKEN === 'BOT_TOKENINIZI_BURAYA_YAPISTIRIN' || !TOKEN.includes('.')) {
    console.log('\n❌ [UYARI] Müzik botunun Discord tokeni henüz tanımlanmadı!');
    console.log('👉 Lütfen C:\\Users\\Administrator\\Desktop\\yukiora-music\\.env dosyasını açın ve DISCORD_TOKEN=... alanına yeni müzik botunuzun tokenini yapıştırın.\n');
} else {
    client.login(TOKEN).catch(err => {
        console.error('❌ [Giriş Başarısız]:', err.message);
    });
}

module.exports = { client };
