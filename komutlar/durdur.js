'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'durdur',
    aliases: ['stop', 'kapat', 'dc', 'ayril', 'ayrıl'],
    description: 'Müziği tamamen durdurur, kuyruğu temizler ve kanaldan ayrılır.',

    async execute(ctx) {
        const member = ctx.member;

        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        const basarili = muzikMotoru.durdur(ctx.guild.id, true);
        const yanit = basarili 
            ? `${getEmoji('stop')} **Müzik durduruldu, çalma listesi sıfırlandı ve kanaldan ayrıldım.**`
            : `${getEmoji('info')} **Şu anda bu sunucuda çalan aktif bir müzik bulunmuyor.**`;

        return ctx.reply(yanit);
    }
};
