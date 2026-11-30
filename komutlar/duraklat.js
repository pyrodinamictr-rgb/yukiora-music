'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'duraklat',
    aliases: ['pause'],
    description: 'Çalan müziği geçici olarak duraklatır.',

    async execute(ctx) {
        const member = ctx.member;

        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        const basarili = muzikMotoru.duraklat(ctx.guild.id);
        const yanit = basarili 
            ? `${getEmoji('pause')} **Müzik duraklatıldı.** Devam ettirmek için \`.devam\` yazabilir veya butonuna tıklayabilirsiniz.`
            : `${getEmoji('info')} **Şu anda duraklatılacak aktif bir müzik çalmıyor.**`;

        return ctx.reply(yanit);
    }
};
