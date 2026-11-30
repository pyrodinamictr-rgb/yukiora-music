'use strict';

const { EmbedBuilder } = require('discord.js');
const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { sozleriGetir } = require('../sistemler/SozCozucu.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'sozler',
    aliases: ['soz', 'söz', 'sözler', 'lyrics', 'lyric'],
    description: 'Çalan veya aranan parçanın şarkı sözlerini (Lyrics) gösterir.',

    async execute(ctx, args = []) {
        let aramaSorgusu = args.join(' ').trim();
        let sanatci = '';
        let kapak = null;

        if (!aramaSorgusu) {
            const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);
            if (!kuyruk || !kuyruk.suAnCalan) {
                return ctx.reply(`${getEmoji('info')} **Şu anda çalan bir şarkı yok.** Bir şarkı aramak için: \`.soz <şarkı adı>\``);
            }
            aramaSorgusu = kuyruk.suAnCalan.baslik;
            sanatci = kuyruk.suAnCalan.kanal;
            kapak = kuyruk.suAnCalan.kucukResim;
        }

        const waitMsg = await ctx.reply(`${getEmoji('search')} **[${aramaSorgusu}]** için şarkı sözleri aranıyor...`);

        const sonuc = await sozleriGetir(aramaSorgusu, sanatci);

        if (!sonuc || !sonuc.found || !sonuc.plainLyrics) {
            return waitMsg.edit({
                content: `${getEmoji('error')} **[${aramaSorgusu}]** için şarkı sözü bulunamadı.`
            }).catch(() => {});
        }

        const embed = new EmbedBuilder()
            .setColor(0xec4899)
            .setTitle(sonuc.title)
            .setAuthor({ name: sonuc.artist || 'Yukiora Lyrics', iconURL: kapak || undefined })
            .setFooter({ text: sonuc.hasSynced ? 'Canlı Senkronize Sözler (Dashboard\'ta aktif)' : 'Yukiora Music • Düz Metin Sözler' });

        if (kapak) embed.setThumbnail(kapak);

        // Discord embed açıklama sınırı 4096 karakterdir
        const metin = sonuc.plainLyrics.length > 4000
            ? sonuc.plainLyrics.substring(0, 3990) + '\n\n*(Sözlerin devamı için web paneline göz atın)*'
            : sonuc.plainLyrics;

        embed.setDescription(metin);

        return waitMsg.edit({ content: null, embeds: [embed] }).catch(() => {});
    }
};
