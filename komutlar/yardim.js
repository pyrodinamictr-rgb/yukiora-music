'use strict';

const { EmbedBuilder } = require('discord.js');
const config = require('../config.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'yardim',
    aliases: ['help', 'komutlar', 'müzik', 'muzik'],
    description: 'Tüm müzik botu komutlarını ve kullanım rehberini listeler.',

    async execute(ctx) {
        const p = config.prefix;

        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setAuthor({
                name: 'Yukiora Müzik Botu • Komut Rehberi',
                iconURL: 'https://cdn.discordapp.com/emojis/995000969567948830.webp?size=128&quality=lossless'
            })
            .setTitle(`${getEmoji('music')} Kesintisiz API Destekli Müzik Sistemi`)
            .setDescription(
                `Yukiora Music Bot, YouTube, Spotify, Doğrudan Ses Linkleri ve 7/24 Canlı Radyo istasyonlarını en yüksek kalitede çalar.\n` +
                `Tüm komutlar sabit \`${p}\` prefixi ile çalışmaktadır.\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
                `${getEmoji('equalizer')} **MÜZİK VE ÇALMA KOMUTLARI:**\n` +
                `> • \`${p}play <şarkı / link>\` — YouTube, Spotify veya şarkı adı aratıp çalar.\n` +
                `> • \`${p}pause\` — Çalan parçayı geçici olarak duraklatır.\n` +
                `> • \`${p}resume\` — Duraklatılan parçayı devam ettirir.\n` +
                `> • \`${p}skip\` — Sıradaki şarkıya geçer.\n` +
                `> • \`${p}stop\` — Müziği tamamen kapatır ve ses kanalından ayrılır.\n` +
                `> • \`${p}queue [sayfa]\` — Mevcut çalma listesini gösterir.\n` +
                `> • \`${p}nowplaying\` — Çalan parçanın detaylarını ve ilerleme çubuğunu açar.\n` +
                `> • \`${p}volume <1-100>\` — Ses seviyesini dinamik ayarlar.\n` +
                `> • \`${p}loop [tek/kuyruk/kapalı]\` — Döngü modunu değiştirir.\n` +
                `> • \`${p}shuffle\` — Kuyruktaki parçaları rastgele karıştırır.\n\n` +
                `🎛️ **SES EFEKTLERİ, SÖZLER & AKILLI MODLAR:**\n` +
                `> • \`${p}filtre [isim]\` — Canlı ses filtreleri (Bassboost, Nightcore, Slowed, 8D, Karaoke vb.).\n` +
                `> • \`${p}soz [şarkı]\` — Çalan veya aranan şarkının sözlerini (Lyrics) getirir.\n` +
                `> • \`${p}otocal\` — Kuyruk bittiğinde benzer parçaları otomatik çalan Sonsuz Akış modu (Autoplay).\n\n` +
                `${getEmoji('radio')} **7/24 CANLI RADYO & SİSTEM:**\n` +
                `> • \`${p}radyo\` — Canlı radyo menüsünü açar (Kral Pop, SlowTürk, PowerTürk, Fenomen, Lo-Fi, vb.).\n` +
                `> • \`${p}247\` — Botun ses kanalında 7/24 kalmasını sağlar.\n` +
                `> • \`${p}ping\` — Botun anlık gecikme süresini (ms) ölçer (\`.ms\`).\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
                `${getEmoji('sparkles')} *İpucu: Çalan şarkı mesajındaki neon butonları kullanarak komut yazmadan tek tıkla kontrol edebilirsiniz!*`
            )
            .setFooter({ text: 'Yukiora Music' });

        return ctx.reply({ embeds: [embed] });
    }
};
