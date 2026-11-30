'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'dongu',
    aliases: ['loop', 'repeat', 'döngü'],
    description: 'Döngü modunu değiştirir (Kapalı / Tek Şarkı / Bütün Kuyruk).',

    async execute(ctx, args = []) {
        const member = ctx.member;

        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanmak için ses kanalında olmalısınız!**`);
        }

        const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);
        if (!kuyruk || !kuyruk.suAnCalan) {
            return ctx.reply(`${getEmoji('info')} **Şu anda döngüye alınacak aktif bir şarkı çalmıyor.**`);
        }

        const secilenMod = args[0]?.toLowerCase();
        let hedefMod = null;
        if (secilenMod === 'parca' || secilenMod === 'track' || secilenMod === 'tek') hedefMod = 'parca';
        else if (secilenMod === 'kuyruk' || secilenMod === 'queue' || secilenMod === 'hepsi') hedefMod = 'kuyruk';
        else if (secilenMod === 'kapali' || secilenMod === 'off' || secilenMod === 'kapat') hedefMod = 'kapali';

        const yeniMod = muzikMotoru.donguDegistir(ctx.guild.id, hedefMod);
        const modIsimleri = {
            'parca': `${getEmoji('loopTrack')} **Tek Şarkı Tekrarı**`,
            'kuyruk': `${getEmoji('loopQueue')} **Tüm Kuyruk Tekrarı**`,
            'kapali': `${getEmoji('stop')} **Döngü Kapalı**`
        };

        return ctx.reply(`${getEmoji('sparkles')} **Döngü modu güncellendi:** ${modIsimleri[yeniMod]}`);
    }
};
