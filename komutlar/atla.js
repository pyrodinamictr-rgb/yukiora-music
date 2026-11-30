'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'atla',
    aliases: ['skip', 's', 'gec', 'geç'],
    description: 'Şu an çalan parçayı atlayıp sıradakine geçer.',

    async execute(ctx) {
        const member = ctx.member;

        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);
        if (!kuyruk || !kuyruk.suAnCalan) {
            return ctx.reply(`${getEmoji('info')} **Atlanacak bir şarkı bulunmuyor.**`);
        }

        const eskiBaslik = kuyruk.suAnCalan.baslik;
        muzikMotoru.atla(ctx.guild.id);

        return ctx.reply(`${getEmoji('skip')} **[${eskiBaslik}]** atlandı.`);
    }
};
