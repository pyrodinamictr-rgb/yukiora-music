'use strict';

const { EmbedBuilder } = require('discord.js');
const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { FILTRELER, filtreGetir, tumFiltreler } = require('../sistemler/MuzikFiltreleri.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'filtre',
    aliases: ['fx', 'filter', 'bassboost', 'nightcore', '8d', 'slowed', 'karaoke', 'treble', 'vaporwave'],
    description: 'Şarkıya canlı FFmpeg DSP ses efekti uygular (Bassboost, Nightcore, 8D, Slowed vb.).',

    async execute(ctx, args = []) {
        const member = ctx.member;
        if (!member.voice?.channel) {
            return ctx.reply(`${getEmoji('warning')} **Bu komutu kullanabilmek için bir ses kanalında olmalısınız!**`);
        }

        const kuyruk = muzikMotoru.kuyruguGetir(ctx.guild.id);
        if (!kuyruk || !kuyruk.suAnCalan) {
            return ctx.reply(`${getEmoji('info')} **Şu anda filtre uygulanabilecek aktif bir şarkı çalmıyor.**`);
        }

        // Eğer komut doğrudan takma adla çağrıldıysa (örn: .bassboost veya .nightcore)
        let hedefFiltre = args[0]?.toLowerCase()?.trim();
        const invokedAlias = ctx.commandName || '';
        if (['bassboost', 'nightcore', '8d', 'slowed', 'karaoke', 'treble', 'vaporwave'].includes(invokedAlias)) {
            hedefFiltre = invokedAlias;
        }

        // Parametre verilmemişse mevcut listeyi göster
        if (!hedefFiltre) {
            const mevcutFiltre = kuyruk.filtre || 'kapali';
            const filtreListesi = tumFiltreler().map(f => {
                const isCurrent = f.id === mevcutFiltre;
                return `${f.emoji} \`.filtre ${f.id}\` — **${f.ad}** ${isCurrent ? '**(AKTİF)**' : ''}\n└ *${f.aciklama}*`;
            }).join('\n\n');

            const embed = new EmbedBuilder()
                .setColor(0xec4899)
                .setTitle(`🎛️ Canlı Ses Filtreleri & FX`)
                .setDescription([
                    `Şarkıyı kesmeden gerçek zamanlı filtre uygulayın:`,
                    `Kullanım: \`.filtre <isim>\` (Örn: \`.filtre bassboost\` veya \`.nightcore\`)\n`,
                    `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
                    filtreListesi
                ].join('\n'))
                .setFooter({ text: 'Yukiora Music • FFmpeg DSP Engine' });

            return ctx.reply({ embeds: [embed] });
        }

        if (hedefFiltre === 'kapat' || hedefFiltre === 'sifirla' || hedefFiltre === 'reset' || hedefFiltre === 'normal') {
            hedefFiltre = 'kapali';
        }

        const filtreObj = filtreGetir(hedefFiltre);
        if (!FILTRELER[hedefFiltre] && hedefFiltre !== 'kapali') {
            return ctx.reply(`${getEmoji('error')} **Geçersiz filtre adı!** Mevcut filtreleri görmek için \`.filtre\` yazabilirsiniz.`);
        }

        const waitMsg = await ctx.reply(`⏳ **${filtreObj.emoji} ${filtreObj.ad}** filtresi uygulanıyor, lütfen bekleyin...`);

        await muzikMotoru.filtreDegistir(ctx.guild.id, filtreObj.id);

        const embed = new EmbedBuilder()
            .setColor(filtreObj.id === 'kapali' ? 0x64748b : 0xec4899)
            .setTitle(`${filtreObj.emoji} Ses Filtresi Uygulandı: ${filtreObj.ad}`)
            .setDescription([
                `• **Açıklama:** ${filtreObj.aciklama}`,
                `• **Şarkı:** [${kuyruk.suAnCalan.baslik}](${kuyruk.suAnCalan.url})`,
                `• **Durum:** Kaldığı saniyeden filtreli olarak devam ediyor.`
            ].join('\n'))
            .setFooter({ text: 'Yukiora Music • Stüdyo Kalitesi' });

        return waitMsg.edit({ content: null, embeds: [embed] }).catch(() => {});
    }
};
