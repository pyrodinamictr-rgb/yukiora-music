'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'otocal',
    aliases: ['autoplay', 'auto', 'otomatik', 'sonsuz'],
    description: 'Kuyruk bittiğinde otomatik benzer şarkı çalma modunu (Autoplay) açar/kapatır.',

    async execute(ctx, args = []) {
        const member = ctx.member;
        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);
        if (!kuyruk) {
            return ctx.reply(`${getEmoji('info')} **Aktif bir müzik oturumu bulunmuyor.** Önce bir şarkı başlatın.`);
        }

        let hedef = null;
        if (args[0]) {
            const arg = args[0].toLowerCase();
            if (['ac', 'aç', 'on', '1', 'true'].includes(arg)) hedef = true;
            if (['kapat', 'off', '0', 'false'].includes(arg)) hedef = false;
        }

        const yeniDurum = muzikMotoru.otocalarDegistir(ctx.guild.id, hedef);

        const { getEmoji } = require('../sistemler/emojiler.js');
        let yanit;
        if (yeniDurum) {
            yanit = await ctx.reply(`${getEmoji('sparkles')} **Autoplay (Sonsuz Akış) Açıldı!** Kuyruk bittiğinde benzer şarkılar otomatik çalacak.`);
        } else {
            yanit = await ctx.reply(`${getEmoji('stop')} **Autoplay Kapatıldı.** Kuyruk bittiğinde bot şarkı çalmayı durduracaktır.`);
        }

        if (yanit && typeof yanit.delete === 'function') {
            setTimeout(() => yanit.delete().catch(() => {}), 2000);
        }
        return yanit;
    }
};
