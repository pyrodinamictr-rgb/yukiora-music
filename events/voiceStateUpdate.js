'use strict';

const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const config = require('../config.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'voiceStateUpdate',
    async execute(oldState, newState, client) {
        const guild = oldState.guild;
        const botUyesi = guild.members.me || guild.members.cache.get(client.user.id);
        if (!botUyesi || !botUyesi.voice?.channelId) return;

        const botKanalId = botUyesi.voice.channelId;
        const botKanali = guild.channels.cache.get(botKanalId);
        if (!botKanali) return;

        // Botun bulunduğu kanaldaki gerçek insan sayısı
        const insanSayisi = botKanali.members.filter(m => !m.user.bot).size;
        const kuyruk = muzikMotoru.kuyruguGetir(guild.id);

        if (!kuyruk) return;

        // 1. Kanalda hiç insan kalmadıysa ve 24/7 modu kapalıysa
        if (insanSayisi === 0 && !kuyruk.kesintisiz247) {
            if (!kuyruk._kanalBosZamanlayici) {
                kuyruk._kanalBosZamanlayici = setTimeout(() => {
                    const guncelInsan = botKanali.members.filter(m => !m.user.bot).size;
                    if (guncelInsan === 0 && !kuyruk.kesintisiz247) {
                        kuyruk.metinKanali?.send({
                            content: `${getEmoji('warning')} **Ses kanalında kimse kalmadığı için kanaldan ayrıldım.** 7/24 kalması için \`.247\` yazabilirsiniz.`
                        }).catch(() => {});
                        muzikMotoru.durdur(guild.id, true);
                    }
                    kuyruk._kanalBosZamanlayici = null;
                }, config.autoLeaveTimeoutSeconds * 1000);
            }
        } else if (insanSayisi > 0 && kuyruk._kanalBosZamanlayici) {
            // Kanala biri geri geldiyse ayrılma zamanlayıcısını iptal et
            clearTimeout(kuyruk._kanalBosZamanlayici);
            kuyruk._kanalBosZamanlayici = null;
        }
    }
};
