'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { parcaCoz } = require('../sistemler/AramaCozucu.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'oynat',
    aliases: ['play', 'çal', 'cal'],
    description: 'YouTube, Spotify, doğrudan link veya canlı radyo çalar.',

    async execute(ctx, args = []) {
        const member = ctx.member;
        const voiceChannel = member.voice?.channel;

        if (!voiceChannel) {
            return ctx.reply(`${getEmoji('warning')} **Müzik dinleyebilmek için lütfen önce bir ses kanalına katılın!**`);
        }

        const sorgu = args.join(' ').trim();
        if (!sorgu) {
            return ctx.reply(`${getEmoji('info')} Lütfen çalmak istediğiniz şarkının adını veya linkini belirtin.\n> Örnek: \`.play duman haberin yok ölüyorum\` veya \`.play https://...\``);
        }

        const bildirimMesaj = await ctx.reply(`${getEmoji('search')} **Şarkı aranıyor ve ses akışı hazırlanıyor...**`);

        const sonuc = await parcaCoz(sorgu, ctx.author);
        if (!sonuc || !sonuc.parcalar || sonuc.parcalar.length === 0) {
            const err = `${getEmoji('error')} **"${sorgu}"** için oynatılabilir ses kaynağı bulunamadı!`;
            await bildirimMesaj?.edit(err).catch(() => ctx.reply(err));
            setTimeout(() => bildirimMesaj?.delete().catch(() => {}), 2000);
            return;
        }

        const kuyruk = muzikMotoru.kuyrukOlustur(ctx.guild, voiceChannel, ctx.channel);
        const guvenlikKalkani = require('../sistemler/GuvenlikKalkani.js');

        // GÜVENLİK KALKANI: Kuyruk Taşması (OOM / RAM Patlaması) Koruması
        if (!guvenlikKalkani.kuyrukGuvenliMi(kuyruk.parcalar.length, sonuc.parcalar.length)) {
            const limitErr = `${getEmoji('warning')} **Müzik kuyruğu güvenlik sınırına ulaştı!** (Maksimum ${guvenlikKalkani.MAX_KUYRUK_LIMITI} şarkı eklenebilir).`;
            await bildirimMesaj?.edit(limitErr).catch(() => ctx.reply(limitErr));
            setTimeout(() => bildirimMesaj?.delete().catch(() => {}), 2000);
            return;
        }

        // Çalma Listesi mi tekli şarkı mı?
        if (sonuc.tur === 'playlist') {
            for (const p of sonuc.parcalar) {
                kuyruk.parcalar.push(p);
            }

            const basariMetni = `${getEmoji('queue')} **Çalma Listesi Eklendi:** \`${sonuc.baslik}\` (\`${sonuc.parcaSayisi}\` şarkı kuyruğa eklendi)`;
            await bildirimMesaj?.edit(basariMetni);
            setTimeout(() => bildirimMesaj?.delete().catch(() => {}), 2000);

            if (!kuyruk.suAnCalan) {
                const ilk = kuyruk.parcalar.shift();
                await muzikMotoru.oynat(ctx.guild.id, ilk);
            }
            return;
        }

        // Tekli Şarkı
        const parca = sonuc.parcalar[0];
        if (kuyruk.suAnCalan) {
            kuyruk.parcalar.push(parca);
            const siraNo = kuyruk.parcalar.length;
            const kuyrukMetni = `${getEmoji('queue')} **Kuyruğa Eklendi (#${siraNo}):** [${parca.baslik}](${parca.url}) • \`${parca.sureFormat}\``;
            await bildirimMesaj?.edit(kuyrukMetni);
            setTimeout(() => bildirimMesaj?.delete().catch(() => {}), 2000);
            return;
        } else {
            await bildirimMesaj?.delete().catch(() => {});
            await muzikMotoru.oynat(ctx.guild.id, parca);
        }
    }
};
