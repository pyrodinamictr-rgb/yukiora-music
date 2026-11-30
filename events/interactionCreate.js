'use strict';

const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
const muzikMotoru = require('../sistemler/MuzikMotoru.js');
const { istasyonBul } = require('../sistemler/RadyoListesi.js');
const { kuyrukEmbediUret } = require('../sistemler/ArayuzMotoru.js');
const { getEmoji } = require('../sistemler/emojiler.js');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {
        // 1. Slash (/) Komutları Devre Dışı
        if (interaction.isChatInputCommand()) {
            return interaction.reply({
                content: `${getEmoji('error')} **Eğik çizgi (/) komutları kapatılmıştır.** Lütfen komutları \`.\` prefixi ile kullanın! (Örnek: \`.play <şarkı>\`, \`.yardim\`)`,
                flags: 64
            }).catch(() => {});
        }

        // 2. Buton Tıklamaları (Çalar Kontrolleri)
        if (interaction.isButton()) {
            const guvenlikKalkani = require('../sistemler/GuvenlikKalkani.js');
            if (!guvenlikKalkani.spamKontrol(interaction.user.id)) {
                return interaction.reply({
                    content: `${getEmoji('warning')} **Lütfen yavaşlayın!** Butonlara çok hızlı tıklıyorsunuz.`,
                    flags: 64
                }).catch(() => {});
            }

            const member = interaction.member;
            const voiceChannel = member.voice?.channel;

            if (!voiceChannel) {
                return interaction.reply({
                    content: `${getEmoji('warning')} **Müzik çaları butonlardan kontrol etmek için bir ses kanalında olmalısınız!**`,
                    flags: 64
                });
            }

            const kuyruk = muzikMotoru.kuyruguGetir(interaction.guildId);
            const customId = interaction.customId;

            // Oynat / Duraklat Butonu
            if (customId === 'btn_muzik_oynat_duraklat') {
                if (!kuyruk || !kuyruk.suAnCalan) {
                    return interaction.reply({ content: `${getEmoji('info')} Çalan bir şarkı bulunmuyor.`, flags: 64 });
                }
                if (kuyruk.duraklatildi) {
                    muzikMotoru.devam(interaction.guildId);
                    return interaction.reply({ content: `${getEmoji('play')} **Müzik devam ettirildi.**`, flags: 64 });
                } else {
                    muzikMotoru.duraklat(interaction.guildId);
                    return interaction.reply({ content: `${getEmoji('pause')} **Müzik duraklatıldı.**`, flags: 64 });
                }
            }

            // Atla Butonu
            if (customId === 'btn_muzik_atla') {
                if (!kuyruk || !kuyruk.suAnCalan) {
                    return interaction.reply({ content: `${getEmoji('info')} Atlanacak bir şarkı bulunmuyor.`, flags: 64 });
                }
                const eski = kuyruk.suAnCalan.baslik;
                muzikMotoru.atla(interaction.guildId);
                return interaction.reply({ content: `${getEmoji('skip')} **[${eski}]** atlandı.`, flags: 64 });
            }

            // Durdur Butonu
            if (customId === 'btn_muzik_durdur') {
                if (!kuyruk) {
                    return interaction.reply({ content: `${getEmoji('info')} Zaten aktif bir müzik çalmıyor.`, flags: 64 });
                }
                muzikMotoru.durdur(interaction.guildId, true);
                return interaction.reply({ content: `${getEmoji('stop')} **Müzik durduruldu ve kanaldan ayrıldım.**`, flags: 64 });
            }

            // Döngü Butonu
            if (customId === 'btn_muzik_dongu') {
                if (!kuyruk || !kuyruk.suAnCalan) {
                    return interaction.reply({ content: `${getEmoji('info')} Çalan bir şarkı bulunmuyor.`, flags: 64 });
                }
                const yeniMod = muzikMotoru.donguDegistir(interaction.guildId);
                const modMetni = yeniMod === 'parca' ? `${getEmoji('loopTrack')} Tek Şarkı` : (yeniMod === 'kuyruk' ? `${getEmoji('loopQueue')} Tüm Kuyruk` : 'Kapalı');
                return interaction.reply({ content: `${getEmoji('loopQueue')} Döngü modu değiştirildi: **${modMetni}**`, flags: 64 });
            }

            // Karıştır Butonu
            if (customId === 'btn_muzik_karistir') {
                if (!kuyruk || kuyruk.parcalar.length < 2) {
                    return interaction.reply({ content: `${getEmoji('info')} Kuyrukta karıştırılacak yeterli şarkı yok.`, flags: 64 });
                }
                muzikMotoru.karistir(interaction.guildId);
                return interaction.reply({ content: `${getEmoji('shuffle')} **Kuyruktaki ${kuyruk.parcalar.length} şarkı karıştırıldı.**`, flags: 64 });
            }

            // Ses Seviyesi Tek Tuşla Sayı Girme (Modal Açma)
            if (customId === 'btn_muzik_ses_modal') {
                if (!kuyruk || !kuyruk.suAnCalan) {
                    return interaction.reply({ content: `${getEmoji('info')} Çalan bir şarkı bulunmuyor.`, flags: 64 });
                }

                const modal = new ModalBuilder()
                    .setCustomId('modal_ses_seviyesi')
                    .setTitle('Ses Seviyesini Ayarla')
                    .addComponents(
                        new ActionRowBuilder().addComponents(
                            new TextInputBuilder()
                                .setCustomId('input_ses_degeri')
                                .setLabel('Yeni Ses Seviyesi (1 - 100)')
                                .setStyle(TextInputStyle.Short)
                                .setPlaceholder('Örn: 50, 75, 100')
                                .setValue(String(kuyruk.ses || 75))
                                .setMinLength(1)
                                .setMaxLength(3)
                                .setRequired(true)
                        )
                    );

                return await interaction.showModal(modal);
            }

            // Kuyruk Görüntüle Butonu
            if (customId === 'btn_muzik_kuyruk') {
                if (!kuyruk || (!kuyruk.suAnCalan && kuyruk.parcalar.length === 0)) {
                    return interaction.reply({ content: `${getEmoji('info')} Kuyruk şu anda tamamen boş.`, flags: 64 });
                }
                const embed = kuyrukEmbediUret(kuyruk, 1);
                return interaction.reply({ embeds: [embed], flags: 64 });
            }

            // 24/7 Kesintisiz Mod Butonu
            if (customId === 'btn_muzik_247') {
                if (!kuyruk) return interaction.reply({ content: `${getEmoji('info')} Çalan bir müzik oturumu yok.`, flags: 64 });
                const aktif = muzikMotoru.kesintisizModuDegistir(interaction.guildId);
                return interaction.reply({
                    content: aktif 
                        ? `${getEmoji('radio')} **7/24 Kesintisiz Mod Açıldı!** Bot kanaldan hiç çıkmayacak.` 
                        : `${getEmoji('stop')} **7/24 Mod Kapatıldı.** Müzik bitince bot otomatik ayrılacaktır.`,
                    flags: 64
                });
            }

            // Autoplay (Otomatik Çalma) Butonu
            if (customId === 'btn_muzik_otocalar') {
                if (!kuyruk) return interaction.reply({ content: `${getEmoji('info')} Aktif bir müzik oturumu yok.`, flags: 64 });
                const aktif = muzikMotoru.otocalarDegistir(interaction.guildId);
                return interaction.reply({
                    content: aktif
                        ? `♾️ **Autoplay (Sonsuz Akış) Açıldı!** Kuyruk bittiğinde benzer şarkılar otomatik çalacak.`
                        : `⏹️ **Autoplay Kapatıldı.** Kuyruk bittiğinde müzik duracak.`,
                    flags: 64
                });
            }

            // Şarkı Sözleri (Lyrics) Butonu
            if (customId === 'btn_muzik_sozler') {
                if (!kuyruk || !kuyruk.suAnCalan) {
                    return interaction.reply({ content: `${getEmoji('info')} Şu anda çalan bir şarkı yok.`, flags: 64 });
                }

                await interaction.deferReply({ flags: 64 });
                const { sozleriGetir } = require('../sistemler/SozCozucu.js');
                const parca = kuyruk.suAnCalan;
                const sonuc = await sozleriGetir(parca.baslik, parca.kanal);

                const { EmbedBuilder } = require('discord.js');
                const embed = new EmbedBuilder()
                    .setColor(0xec4899)
                    .setTitle(`Şarkı Sözleri: ${sonuc.title}`)
                    .setAuthor({ name: sonuc.artist || 'Yukiora Music', iconURL: parca.kucukResim || undefined })
                    .setFooter({ text: sonuc.hasSynced ? 'Senkronize Sözler Mevcut' : 'Düz Metin Şarkı Sözleri' });

                if (!sonuc.found || !sonuc.plainLyrics) {
                    embed.setDescription('Bu parça için sistemde kayıtlı şarkı sözü bulunamadı.');
                } else {
                    const metin = sonuc.plainLyrics.length > 4000 ? sonuc.plainLyrics.substring(0, 3990) + '...' : sonuc.plainLyrics;
                    embed.setDescription(metin);
                }

                return interaction.editReply({ embeds: [embed] });
            }
        }

        // 3. Açılır Menü (Radyo İstasyonu Seçimi)
        if (interaction.isStringSelectMenu() && interaction.customId === 'select_radyo_istasyon') {
            const member = interaction.member;
            const voiceChannel = member.voice?.channel;

            if (!voiceChannel) {
                return interaction.reply({
                    content: `${getEmoji('warning')} **Radyo başlatabilmek için lütfen bir ses kanalına katılın!**`,
                    flags: 64
                });
            }

            const istasyonId = interaction.values[0];
            const radyo = istasyonBul(istasyonId);
            if (!radyo) {
                return interaction.reply({ content: `${getEmoji('error')} Radyo istasyonu bulunamadı.`, flags: 64 });
            }

            const kuyruk = muzikMotoru.kuyrukOlustur(interaction.guild, voiceChannel, interaction.channel);
            const parca = {
                baslik: `${radyo.icon} ${radyo.name} (${radyo.genre})`,
                url: radyo.url,
                sureSaniye: 0,
                sureFormat: '7/24 Canlı',
                kanal: 'Yukiora Canlı Radyo',
                kucukResim: 'https://cdn.discordapp.com/emojis/858682181781225482.webp?size=128&quality=lossless',
                kaynak: 'radyo',
                talepEden: {
                    id: member.id,
                    kullaniciAdi: member.displayName || member.user.username,
                    avatar: member.displayAvatarURL()
                }
            };

            await interaction.reply({ content: `${getEmoji('radio')} **${radyo.name} canlı yayını başlatılıyor...**` });
            await muzikMotoru.oynat(interaction.guildId, parca);
            return;
        }

        // 4. Modal Gönderimleri (Tek Tuşla Ses Seviyesi Ayarlama)
        if (interaction.isModalSubmit() && interaction.customId === 'modal_ses_seviyesi') {
            const rawVal = interaction.fields.getTextInputValue('input_ses_degeri');
            let miktar = parseInt(rawVal, 10);

            if (isNaN(miktar) || miktar < 1 || miktar > 100) {
                return interaction.reply({
                    content: `${getEmoji('error')} **Lütfen 1 ile 100 arasında geçerli bir sayı girin!** (Örnek: \`75\`)`,
                    flags: 64
                });
            }

            const kuyruk = muzikMotoru.kuyruguGetir(interaction.guildId);
            if (!kuyruk || !kuyruk.suAnCalan) {
                return interaction.reply({ content: `${getEmoji('info')} Çalan bir şarkı bulunmuyor.`, flags: 64 });
            }

            const yeniSes = muzikMotoru.sesAyarla(interaction.guildId, miktar);
            return interaction.reply({
                content: `${getEmoji('volHigh')} **Ses seviyesi %${yeniSes} olarak ayarlandı.**`,
                flags: 64
            });
        }
    }
};
