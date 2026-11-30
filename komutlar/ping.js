'use strict';

const { EmbedBuilder } = require('discord.js');
const config = require('../config.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'ping',
    aliases: ['ms', 'gecikme', 'latency'],
    description: 'Botun anlık Discord Gateway ve mesaj gecikme süresini (ms) ölçer.',

    async execute(ctx) {
        const baslangic = Date.now();
        const pingMesaji = await ctx.reply(`${getEmoji('ping')} **Gecikme ölçülüyor...**`);

        const mesajGecikmesi = Date.now() - baslangic;
        const websocketPing = Math.round(ctx.client.ws.ping);

        let durumEmoji = getEmoji('success');
        let durumMetni = 'Mükemmel (Ultra-Düşük Gecikme)';
        if (websocketPing > 150 || mesajGecikmesi > 250) {
            durumEmoji = getEmoji('warning');
            durumMetni = 'Normal';
        }
        if (websocketPing > 300 || mesajGecikmesi > 500) {
            durumEmoji = getEmoji('error');
            durumMetni = 'Yüksek Gecikme';
        }

        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(`${getEmoji('ping')} Yukiora Music • Gecikme & Performans`)
            .setDescription(`Botun Discord sunucuları ve ses motoru arasındaki anlık yanıt süresi:`)
            .addFields(
                { name: `${getEmoji('radio')} Gateway Ping (WebSocket)`, value: `\`${websocketPing} ms\``, inline: true },
                { name: `${getEmoji('music')} Mesaj Döngüsü (Roundtrip)`, value: `\`${mesajGecikmesi} ms\``, inline: true },
                { name: `${getEmoji('equalizer')} Bağlantı Kalitesi`, value: `${durumEmoji} **${durumMetni}**`, inline: true }
            )
            .setFooter({ text: 'Yukiora Music' });

        await pingMesaji.edit({ content: null, embeds: [embed] });
    }
};
