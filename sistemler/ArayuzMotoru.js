'use strict';

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config.js');
const { getEmoji, getButtonEmoji } = require('./emojiler.js');

let markaMotoru = null;
try {
    markaMotoru = require('C:/Users/Administrator/Desktop/yukioracroft/sistemler/markaMotoru.js');
} catch {}

function getGuildMarka(guildId) {
    if (!markaMotoru || !guildId) {
        return {
            footerText: 'Yukiora Music',
            footerIcon: undefined,
            color: config.colors.primary
        };
    }
    try {
        const live = markaMotoru.getMarkaSync(guildId);
        return {
            footerText: live.musicFooter || live.footerMetni || 'Yukiora Music',
            footerIcon: live.logoURL || undefined,
            color: live.anaRenk || config.colors.primary
        };
    } catch {
        return {
            footerText: 'Yukiora Music',
            footerIcon: undefined,
            color: config.colors.primary
        };
    }
}

/**
 * Dinamik İlerleme Çubuğu Üretir: [🔘▬▬▬▬▬▬▬▬▬] 01:25 / 03:40
 */
function ilerlemeCubuUret(gecenSaniye, toplamSaniye, barUzunlugu = 14) {
    if (!toplamSaniye || toplamSaniye <= 0) {
        return `\`${getEmoji('live')} [CANLI AKIŞ / RADYO]\``;
    }

    const oran = Math.min(1, Math.max(0, gecenSaniye / toplamSaniye));
    const noktaPozisyonu = Math.round(oran * (barUzunlugu - 1));

    let bar = '';
    for (let i = 0; i < barUzunlugu; i++) {
        if (i === noktaPozisyonu) {
            bar += '◈';
        } else {
            bar += '─';
        }
    }

    const formatGecen = configFormatSure(gecenSaniye);
    const formatToplam = configFormatSure(toplamSaniye);

    return `\`${formatGecen}\` ${bar} \`${formatToplam}\``;
}

function configFormatSure(saniye) {
    const m = Math.floor(saniye / 60);
    const s = Math.floor(saniye % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Şimdi Çalıyor Embed'i Üretir
 */
function calanEmbediUret(sunucuKuyrugu, gecenSaniye = 0) {
    const parca = sunucuKuyrugu.suAnCalan;
    if (!parca) return null;

    const guildId = sunucuKuyrugu.guild?.id || sunucuKuyrugu.metinKanali?.guild?.id;
    const marka = getGuildMarka(guildId);

    const donguMetni = sunucuKuyrugu.dongu === 'parca' ? `${getEmoji('loopTrack')} Tek Şarkı` : (sunucuKuyrugu.dongu === 'kuyruk' ? `${getEmoji('loopQueue')} Tüm Kuyruk` : 'Kapalı');
    const sesDurumu = sunucuKuyrugu.ses;
    const progress = ilerlemeCubuUret(gecenSaniye, parca.sureSaniye);

    const embed = new EmbedBuilder()
        .setColor(marka.color)
        .setTitle(`${getEmoji('music')} ${parca.baslik}`)
        .setURL(parca.url)
        .setDescription([
            `**Kanal:** \`${parca.kanal}\` • **İsteyen:** <@${parca.talepEden.id}>`,
            `**İlerleme:**\n${progress}\n`,
            `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
            `${getEmoji('volHigh')} **Ses:** \`%${sesDurumu}\`  •  **Filtre:** \`${sunucuKuyrugu.filtre || 'kapalı'}\`  •  **Autoplay:** \`${sunucuKuyrugu.otocalar ? 'Açık' : 'Kapalı'}\``,
            `${getEmoji('loopQueue')} **Döngü:** \`${donguMetni}\`  •  ${getEmoji('radio')} **24/7:** \`${sunucuKuyrugu.kesintisiz247 ? 'Açık' : 'Kapalı'}\`  •  ${getEmoji('queue')} **Sırada:** \`${sunucuKuyrugu.parcalar.length}\` şarkı`
        ].join('\n'))
        .setFooter({ text: marka.footerText, iconURL: marka.footerIcon });

    if (parca.kucukResim) {
        embed.setThumbnail(parca.kucukResim);
    }

    return embed;
}

/**
 * Müzik Kontrol Butonları (ActionRow 1 & ActionRow 2)
 */
function kontrolButonlariUret(sunucuKuyrugu) {
    const duraklatildi = sunucuKuyrugu.duraklatildi;
    const dongu = sunucuKuyrugu.dongu;

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_muzik_oynat_duraklat')
            .setLabel(duraklatildi ? 'Devam Et' : 'Duraklat')
            .setEmoji(duraklatildi ? getButtonEmoji('play') : getButtonEmoji('pause'))
            .setStyle(duraklatildi ? ButtonStyle.Success : ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('btn_muzik_atla')
            .setLabel('Geç')
            .setEmoji(getButtonEmoji('skip'))
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_muzik_durdur')
            .setLabel('Durdur')
            .setEmoji(getButtonEmoji('stop'))
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('btn_muzik_dongu')
            .setLabel(`Döngü: ${dongu === 'parca' ? 'Tek' : (dongu === 'kuyruk' ? 'Kuyruk' : 'Kapalı')}`)
            .setEmoji(dongu === 'parca' ? getButtonEmoji('loopTrack') : getButtonEmoji('loopQueue'))
            .setStyle(dongu !== 'kapali' ? ButtonStyle.Success : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_muzik_karistir')
            .setLabel('Karıştır')
            .setEmoji(getButtonEmoji('shuffle'))
            .setStyle(ButtonStyle.Secondary)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_muzik_ses_modal')
            .setLabel(`Ses: %${sunucuKuyrugu.ses}`)
            .setEmoji(getButtonEmoji('volHigh'))
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('btn_muzik_kuyruk')
            .setLabel('Kuyruk')
            .setEmoji(getButtonEmoji('queue'))
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_muzik_247')
            .setLabel(`24/7: ${sunucuKuyrugu.kesintisiz247 ? 'Açık' : 'Kapalı'}`)
            .setEmoji(getButtonEmoji('radio'))
            .setStyle(sunucuKuyrugu.kesintisiz247 ? ButtonStyle.Success : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_muzik_otocalar')
            .setLabel(`Autoplay: ${sunucuKuyrugu.otocalar ? 'Açık' : 'Kapalı'}`)
            .setEmoji('♾️')
            .setStyle(sunucuKuyrugu.otocalar ? ButtonStyle.Success : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('btn_muzik_sozler')
            .setLabel('Sözler')
            .setEmoji('📝')
            .setStyle(ButtonStyle.Secondary)
    );

    return [row1, row2];
}

/**
 * Kuyruk (Sıradaki Parçalar) Listesi Embedi
 */
function kuyrukEmbediUret(sunucuKuyrugu, sayfa = 1) {
    const suAn = sunucuKuyrugu.suAnCalan;
    const parcalar = sunucuKuyrugu.parcalar;
    const parcaBasiSayfa = 10;
    const toplamSayfa = Math.max(1, Math.ceil(parcalar.length / parcaBasiSayfa));
    const aktifSayfa = Math.min(toplamSayfa, Math.max(1, sayfa));

    const baslangic = (aktifSayfa - 1) * parcaBasiSayfa;
    const gosterilecek = parcalar.slice(baslangic, baslangic + parcaBasiSayfa);

    const guildId = sunucuKuyrugu.guild?.id || sunucuKuyrugu.metinKanali?.guild?.id;
    const marka = getGuildMarka(guildId);

    const embed = new EmbedBuilder()
        .setColor(marka.color)
        .setTitle(`${getEmoji('queue')} Sunucu Müzik Kuyruğu`)
        .setFooter({ text: `${marka.footerText} • Sayfa ${aktifSayfa}/${toplamSayfa}`, iconURL: marka.footerIcon });

    let desc = '';
    if (suAn) {
        desc += `**Şu Anda Çalıyor:**\n`;
        desc += `${getEmoji('music')} [**${suAn.baslik}**](${suAn.url}) | \`${suAn.sureFormat}\` • İsteyen: <@${suAn.talepEden.id}>\n\n`;
        desc += `━━━━━━━━━━━━━━━━━━━━━━━━━━\n**Sıradaki Parçalar:**\n`;
    }

    if (gosterilecek.length === 0) {
        desc += `*Kuyrukta başka şarkı bulunmuyor.* \`.play <şarkı>\` *yazarak ekleyebilirsiniz.*`;
    } else {
        gosterilecek.forEach((p, idx) => {
            const siraNo = baslangic + idx + 1;
            desc += `\`${siraNo}.\` [${p.baslik}](${p.url}) | \`${p.sureFormat}\` • <@${p.talepEden.id}>\n`;
        });
    }

    embed.setDescription(desc);
    return embed;
}

module.exports = {
    calanEmbediUret,
    kontrolButonlariUret,
    kuyrukEmbediUret,
    ilerlemeCubuUret
};
