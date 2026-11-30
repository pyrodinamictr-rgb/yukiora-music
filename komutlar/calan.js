'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { calanEmbediUret, kontrolButonlariUret } = require('../sistemler/ArayuzMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'calan',
    aliases: ['nowplaying', 'np', 'çalan', 'sarki', 'şarkı'],
    description: 'Şu an çalan parçanın detaylarını ve ilerleme çubuğunu gösterir.',

    async execute(ctx) {
        const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);

        if (!kuyruk || !kuyruk.suAnCalan) {
            return ctx.reply(`${getEmoji('info')} **Şu anda bu sunucuda çalan aktif bir şarkı bulunmuyor.**`);
        }

        const embed = calanEmbediUret(kuyruk, kuyruk.gecenSaniye);
        const butonlar = kontrolButonlariUret(kuyruk);

        return ctx.reply({ embeds: [embed], components: butonlar });
    }
};
