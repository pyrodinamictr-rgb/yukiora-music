'use strict';

const config = require('../config.js');

module.exports = {
    name: 'messageCreate',
    async execute(message, client) {
        if (!message.guild || message.author.bot) return;

        const prefix = config.prefix;
        let kullanilanPrefix = null;

        if (message.content.startsWith(prefix)) {
            kullanilanPrefix = prefix;
        } else if (message.content.startsWith('!')) {
            kullanilanPrefix = '!';
        } else if (message.content.startsWith('.')) {
            kullanilanPrefix = '.';
        }

        if (!kullanilanPrefix) return;

        const rawContent = message.content.slice(kullanilanPrefix.length).trim();
        const args = rawContent.split(/\s+/);
        const komutAdi = args.shift()?.toLowerCase();

        if (!komutAdi) return;

        // Komutu bul (İsim veya Kısayol)
        const komut = client.commands.get(komutAdi) || client.aliases.get(komutAdi);
        if (!komut) return;

        // GÜVENLİK KALKANI: Spam, Flood ve Discord 429 Rate-Limit Koruması
        const guvenlikKalkani = require('../sistemler/GuvenlikKalkani.js');
        const { getEmoji } = require('../sistemler/emojiler.js');

        if (!guvenlikKalkani.spamKontrol(message.author.id)) {
            return message.reply(`${getEmoji('warning')} **Lütfen yavaşlayın!** Komutları çok hızlı gönderiyorsunuz, sistem kalkanı devrede.`).catch(() => {});
        }

        try {
            message.commandName = komutAdi;
            await komut.execute(message, args);
        } catch (error) {
            console.error(`[Komut Hatası: ${komutAdi}]`, error);
            message.reply(`${getEmoji('error')} **Komut çalıştırılırken bir hata meydana geldi:** \`${error.message}\``).catch(() => {});
        }
    }
};
