'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'ses',
    aliases: ['volume', 'vol'],
    description: 'Müziğin ses seviyesini ayarlar (1 - 100 arası).',

    async execute(ctx, args = []) {
        const member = ctx.member;

        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);
        if (!kuyruk || !kuyruk.suAnCalan) {
            return ctx.reply(`${getEmoji('info')} **Şu anda ses seviyesi ayarlanacak aktif bir müzik çalmıyor.**`);
        }

        const miktar = parseInt(args[0], 10);
        if (!miktar || isNaN(miktar) || miktar < 1 || miktar > 100) {
            return ctx.reply(`${getEmoji('volHigh')} **Mevcut ses seviyesi:** \`%${kuyruk.ses}\`\n> Değiştirmek için: \`.ses 1-100\``);
        }

        const yeniSes = muzikMotoru.sesAyarla(ctx.guild.id, miktar);
        return ctx.reply(`${getEmoji('volHigh')} **Ses seviyesi %${yeniSes} olarak ayarlandı.**`);
    }
};
