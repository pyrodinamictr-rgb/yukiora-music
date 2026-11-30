'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { kuyrukEmbediUret } = require('../sistemler/ArayuzMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'kuyruk',
    aliases: ['queue', 'q', 'liste', 'siralama'],
    description: 'Mevcut şarkı kuyruğunu ve sıradaki parçaları listeler.',

    async execute(ctx, args = []) {
        const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);

        if (!kuyruk || (!kuyruk.suAnCalan && kuyruk.parcalar.length === 0)) {
            return ctx.reply(`${getEmoji('info')} **Müzik kuyruğu şu anda tamamen boş.** \`.play <şarkı>\` yazarak müzik ekleyebilirsiniz.`);
        }

        const sayfa = parseInt(args[0], 10) || 1;
        const embed = kuyrukEmbediUret(kuyruk, sayfa);

        return ctx.reply({ embeds: [embed] });
    }
};
