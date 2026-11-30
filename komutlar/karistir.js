'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'karistir',
    aliases: ['shuffle', 'mix', 'karıştır'],
    description: 'Kuyruktaki şarkıları rastgele karıştırır.',

    async execute(ctx) {
        const member = ctx.member;

        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);
        if (!kuyruk || kuyruk.parcalar.length < 2) {
            return ctx.reply(`${getEmoji('info')} **Karıştırılacak yeterli sayıda şarkı kuyrukta yok (En az 2 parça gerekir).**`);
        }

        muzikMotoru.karistir(ctx.guild.id);
        return ctx.reply(`${getEmoji('shuffle')} **Kuyruktaki ${kuyruk.parcalar.length} adet şarkı rastgele karıştırıldı!**`);
    }
};
