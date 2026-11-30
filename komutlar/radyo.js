'use strict';

const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { RADYO_ISTASYONLARI, istasyonBul } = require('../sistemler/RadyoListesi.js');
const config = require('../config.js');
const { getEmoji, getButtonEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'radyo',
    aliases: ['radio'],
    description: '7/24 kesintisiz canlı Türkçe ve yabancı radyo istasyonlarını çalar.',

    async execute(ctx, args = []) {
        const member = ctx.member;
        const voiceChannel = member.voice?.channel;

        if (!voiceChannel) {
            return ctx.reply(`${getEmoji('warning')} **Radyo dinlemek için lütfen önce bir ses kanalına katılın!**`);
        }

        const secilen = args[0]?.toLowerCase();

        // İstasyon belirtilmişse hemen çal
        if (secilen) {
            const radyo = istasyonBul(secilen);
            if (!radyo) {
                return ctx.reply(`${getEmoji('error')} Belirtilen radyo istasyonu bulunamadı! Mevcut istasyonları görmek için \`.radyo\` yazabilirsiniz.`);
            }

            const kuyruk = muzikMotoru.kuyrukOlustur(ctx.guild, voiceChannel, ctx.channel);
            const parca = {
                baslik: `${radyo.icon} ${radyo.name} (${radyo.genre})`,
                url: radyo.url,
                sureSaniye: 0,
                sureFormat: '7/24 Canlı',
                kanal: 'Yukiora Canlı Radyo',
                kucukResim: 'https://cdn.discordapp.com/emojis/858682181781225482.webp?size=128&quality=lossless',
                kaynak: 'radyo',
                talepEden: {
                    id: member.id,
                    kullaniciAdi: member.displayName || member.user.username,
                    avatar: member.displayAvatarURL()
                }
            };

            await ctx.reply(`${getEmoji('radio')} **Canlı radyo başlatılıyor:** ${radyo.icon} **${radyo.name}**`);
            await muzikMotoru.oynat(ctx.guild.id, parca);
            return;
        }

        // İstasyon belirtilmemişse açılır menü ve liste embedi gönder
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(`${getEmoji('radio')} 7/24 Canlı Radyo İstasyonları`)
            .setDescription(
                'Aşağıdaki menüden dilediğiniz canlı radyo istasyonunu seçerek anında dinlemeye başlayabilirsiniz:\n\n' +
                RADYO_ISTASYONLARI.map(r => `• ${r.icon} **${r.name}** — \`${r.genre}\``).join('\n')
            )
            .setFooter({ text: 'Yukiora Music' });

        const menu = new StringSelectMenuBuilder()
            .setCustomId('select_radyo_istasyon')
            .setPlaceholder('Çalmak istediğiniz canlı radyoyu seçin...')
            .addOptions(
                RADYO_ISTASYONLARI.map(r => ({
                    label: r.name,
                    description: r.genre,
                    value: r.id,
                    emoji: r.emojiId || getButtonEmoji('radio')
                }))
            );

        const row = new ActionRowBuilder().addComponents(menu);
        return ctx.reply({ embeds: [embed], components: [row] });
    }
};
