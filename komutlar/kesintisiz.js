'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'kesintisiz',
    aliases: ['247', '724', 'stay'],
    description: 'Botun müzik bitse bile ses kanalından hiç ayrılmamasını sağlar (7/24 Modu).',

    async execute(ctx) {
        const member = ctx.member;
        const voiceChannel = member.voice?.channel;

        if (!voiceChannel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        let kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);
        if (!kuyruk) {
            kuyruk = muzikMotoru.kuyrukOlustur(ctx.guild, voiceChannel, ctx.channel);
        }

        const yeniDurum = muzikMotoru.kesintisizModuDegistir(ctx.guild.id);
        const yanit = yeniDurum 
            ? `${getEmoji('radio')} **7/24 Kesintisiz Mod AÇILDI!** Bot artık müzik kuyruğu boşalsa dahi ses kanalında 7/24 kalacaktır.`
            : `${getEmoji('stop')} **7/24 Kesintisiz Mod KAPATILDI.** Müzik bittiğinde veya kanal boşaldığında bot otomatik olarak ayrılacaktır.`;

        return ctx.reply(yanit);
    }
};
