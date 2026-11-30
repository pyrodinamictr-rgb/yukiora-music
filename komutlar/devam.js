'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'devam',
    aliases: ['resume', 'devamet'],
    description: 'Duraklatılmış müziği kaldığı yerden devam ettirir.',

    async execute(ctx) {
        const member = ctx.member;

        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        const basarili = muzikMotoru.devam(ctx.guild.id);
        const yanit = basarili 
            ? `${getEmoji('play')} **Müzik kaldığı yerden devam ediyor.**`
            : `${getEmoji('info')} **Müzik zaten çalıyor veya duraklatılmış bir parça yok.**`;

        return ctx.reply(yanit);
    }
};
