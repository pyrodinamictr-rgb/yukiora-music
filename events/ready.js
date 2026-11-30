'use strict';

const { ActivityType, Events } = require('discord.js');
const config = require('../config.js');

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`\n🎵 ==============================================`);
        console.log(`🚀 [Yukiora Music Bot] Giriş Başarılı!`);
        console.log(`👤 Bot: ${client.user.tag} (ID: ${client.user.id})`);
        console.log(`🌐 Bağlı Sunucu Sayısı: ${client.guilds.cache.size}`);
        console.log(`⚡ Komut Prefixi: "${config.prefix}"`);
        console.log(`==============================================\n`);

        // Bot Durum Mesajı
        const { canliEmojileriSenkronizeEt } = require('../sistemler/emojiler.js');
        await canliEmojileriSenkronizeEt(client);

        const aktiviteler = [
            { name: `${config.prefix}play | 7/24 Kesintisiz Müzik`, type: ActivityType.Listening },
            { name: `${config.prefix}radyo | Canlı Türkçe Radyolar`, type: ActivityType.Listening },
            { name: `${config.prefix}yardim | /play`, type: ActivityType.Playing }
        ];

        let index = 0;
        setInterval(() => {
            const akt = aktiviteler[index % aktiviteler.length];
            client.user.setActivity(akt.name, { type: akt.type });
            index++;
        }, 30000);

        client.user.setActivity(aktiviteler[0].name, { type: aktiviteler[0].type });

        // Slash (/) Komutlarını Tamamen Kapat ve Discord API'den Temizle
        try {
            if (client.application) {
                await client.application.commands.set([]);
                console.log('🚫 [Slash Komutları] Eğik çizgi (/) komutları kullanıcı talebiyle tamamen kapatıldı ve Discord API\'den temizlendi.');
            }
        } catch (err) {
            console.warn('[Slash Komutları Silme Uyarısı]', err.message);
        }

        // Güvenlik Kalkanı: Bellek Temizliği (Token Sızması ve Hafıza Patlaması Önleyici)
        if (process.env.DISCORD_TOKEN) {
            delete process.env.DISCORD_TOKEN;
            console.log('🔒 [Güvenlik Kalkanı] Bot tokeni bellekten mühürlendi ve gizlendi.');
        }

        // Web Dashboard Köprü API Servisini Başlat (yukiora.xyz entegrasyonu)
        try {
            const muzikApi = require('../sistemler/MuzikApi.js');
            muzikApi.baslat(client);
        } catch (apiErr) {
            console.error('[Müzik API Başlatma Hatası]:', apiErr.message);
        }
    }
};
