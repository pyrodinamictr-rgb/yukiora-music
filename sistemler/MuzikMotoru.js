'use strict';

const {
    joinVoiceChannel,
    createAudioPlayer,
    createAudioResource,
    AudioPlayerStatus,
    VoiceConnectionStatus,
    entersState,
    StreamType,
    NoSubscriberBehavior
} = require('@discordjs/voice');
const { Ytdl, chooseFormat } = require('@distube/ytdl-core');
const prism = require('prism-media');
const ffmpegStatic = require('ffmpeg-static');
const config = require('../config.js');
const { calanEmbediUret, kontrolButonlariUret } = require('./ArayuzMotoru.js');
const { getEmoji } = require('./emojiler.js');
const { filtreGetir } = require('./MuzikFiltreleri.js');

// Tek Ytdl motoru örneği
const ytdl = new Ytdl();

// FFmpeg yürütülebilir dosya yolunu ortam değişkenlerine sabitle
process.env.FFMPEG_PATH = ffmpegStatic;

class MuzikMotoru {
    constructor() {
        // guildId -> SunucuKuyrugu
        this.kuyruklar = new Map();
    }

    /**
     * Sunucu için mevcut kuyruğu getirir
     */
    kuyruguGetir(guildId) {
        return this.kuyruklar.get(guildId) || null;
    }

    /**
     * Ses kanalına bağlanır ve sunucu kuyruk nesnesini hazırlar
     */
    kuyrukOlustur(guild, voiceChannel, textChannel) {
        let kuyruk = this.kuyruklar.get(guild.id);
        if (kuyruk) {
            kuyruk.metinKanali = textChannel;
            // Eğer bot farklı bir ses kanalındaysa veya bağlantı kopmuşsa kullanıcının bulunduğu kanala taşın
            const connectionKopuk = !kuyruk.connection || [VoiceConnectionStatus.Destroyed, VoiceConnectionStatus.Disconnected].includes(kuyruk.connection.state?.status);
            const kanalDegisti = voiceChannel && kuyruk.sesKanali?.id !== voiceChannel.id;

            if (kanalDegisti || connectionKopuk) {
                try {
                    const connection = joinVoiceChannel({
                        channelId: voiceChannel.id,
                        guildId: guild.id,
                        adapterCreator: guild.voiceAdapterCreator,
                        selfDeaf: true,
                        selfMute: false
                    });
                    connection.subscribe(kuyruk.player);
                    kuyruk.connection = connection;
                    kuyruk.sesKanali = voiceChannel;
                    this._baglantiOlaylariniBagla(kuyruk);
                } catch (connErr) {
                    console.warn('[MuzikMotoru] Ses kanalına bağlanma uyarısı:', connErr.message);
                }
            }
            return kuyruk;
        }

        const player = createAudioPlayer({
            behaviors: {
                noSubscriber: NoSubscriberBehavior.Play,
                maxMissedFrames: 500
            }
        });
        const connection = joinVoiceChannel({
            channelId: voiceChannel.id,
            guildId: guild.id,
            adapterCreator: guild.voiceAdapterCreator,
            selfDeaf: true,
            selfMute: false
        });

        connection.subscribe(player);

        kuyruk = {
            guild,
            sesKanali: voiceChannel,
            metinKanali: textChannel,
            connection,
            player,
            parcalar: [],
            suAnCalan: null,
            calanMesaji: null,
            duraklatildi: false,
            ses: config.defaultVolume,
            dongu: 'kapali', // 'kapali' | 'parca' | 'kuyruk'
            filtre: 'kapali', // 'kapali' | 'bassboost' | 'nightcore' | 'slowed' | '8d' | ...
            otocalar: false, // Autoplay: kuyruk bitince benzer parça çalma
            gecmis: [], // Çalınan son şarkıların hafızası
            kesintisiz247: config.stayInVoice247,
            otomatikCikisZamanlayici: null,
            ilerlemeSayaci: null,
            gecenSaniye: 0,
            mevcutResource: null,
            activeFFmpeg: null,
            activeYtdlStream: null
        };

        this.kuyruklar.set(guild.id, kuyruk);
        this._olaylariDinle(kuyruk);
        this._baglantiOlaylariniBagla(kuyruk);

        return kuyruk;
    }

    /**
     * Connection olaylarını yönetir
     */
    _baglantiOlaylariniBagla(kuyruk) {
        const { connection, guild } = kuyruk;
        if (!connection) return;

        connection.removeAllListeners?.(VoiceConnectionStatus.Disconnected);
        connection.removeAllListeners?.(VoiceConnectionStatus.Destroyed);
        connection.removeAllListeners?.('error');

        connection.on('error', (connErr) => {
            console.warn(`[MuzikMotoru Bağlantı Uyarısı (${guild.id})]:`, connErr.message);
        });

        this._baglantiKalkaniniKur(connection);

        connection.on(VoiceConnectionStatus.Disconnected, async () => {
            try {
                await Promise.race([
                    entersState(connection, VoiceConnectionStatus.Signalling, 5000),
                    entersState(connection, VoiceConnectionStatus.Connecting, 5000),
                ]);
            } catch {
                this.durdur(guild.id);
            }
        });

        connection.on(VoiceConnectionStatus.Destroyed, () => {
            this._ffmpegTemizle(kuyruk);
            this._ilerlemeDurdur(kuyruk);
            this.kuyruklar.delete(guild.id);
        });
    }

    /**
     * Discord UDP Handshake Kalkanı (Paket kaybında anında otomatik yeniden deneme)
     */
    _baglantiKalkaniniKur(connection) {
        if (!connection) return;
        const retryTimer = setInterval(() => {
            const status = connection.state?.status;
            if (status === VoiceConnectionStatus.Ready || status === VoiceConnectionStatus.Destroyed) {
                clearInterval(retryTimer);
                return;
            }
            const nw = connection.state?.networking;
            if (nw?.state?.code === 2 && nw?.state?.udp && nw?.state?.connectionData?.ssrc) {
                try {
                    const discoveryBuffer = Buffer.alloc(74);
                    discoveryBuffer.writeUInt16BE(1, 0);
                    discoveryBuffer.writeUInt16BE(70, 2);
                    discoveryBuffer.writeUInt32BE(nw.state.connectionData.ssrc, 4);
                    nw.state.udp.send(discoveryBuffer);
                } catch {}
            }
        }, 250);
    }

    /**
     * Player olaylarını yönetir
     */
    _olaylariDinle(kuyruk) {
        const { player, guild } = kuyruk;

        // 1. Şarkı bittiğinde
        player.on(AudioPlayerStatus.Idle, async () => {
            this._ffmpegTemizle(kuyruk);
            this._ilerlemeDurdur(kuyruk);

            if (kuyruk.dongu === 'parca' && kuyruk.suAnCalan) {
                // Aynı şarkıyı baştan çal
                this.oynat(guild.id, kuyruk.suAnCalan);
                return;
            }

            if (kuyruk.dongu === 'kuyruk' && kuyruk.suAnCalan) {
                // Şarkıyı kuyruğun sonuna ekle
                kuyruk.parcalar.push(kuyruk.suAnCalan);
            }

            if (kuyruk.parcalar.length > 0) {
                const siradaki = kuyruk.parcalar.shift();
                this.oynat(guild.id, siradaki);
            } else if (kuyruk.otocalar && kuyruk.dongu === 'kapali') {
                // AUTOPLAY: Kuyruk bittiğinde akıllı benzer şarkı bulup çal
                const benzerCalindi = await this._otomatikBenzerSarkiCal(kuyruk);
                if (!benzerCalindi) {
                    kuyruk.suAnCalan = null;
                    this._calanMesajiniTemizle(kuyruk);
                    if (!kuyruk.kesintisiz247) {
                        this._otomatikAyrilmaBaslat(kuyruk);
                    }
                }
            } else {
                kuyruk.suAnCalan = null;
                this._calanMesajiniTemizle(kuyruk);

                // 24/7 değilse bekleme zamanlayıcısı başlat
                if (!kuyruk.kesintisiz247) {
                    this._otomatikAyrilmaBaslat(kuyruk);
                }
            }
        });

        // 2. Oynatıcı hata verdiğinde
        player.on('error', (err) => {
            console.error(`[MuzikMotoru] Oynatıcı hatası (${guild.id}):`, err.message);
            this._ffmpegTemizle(kuyruk);
            this._ilerlemeDurdur(kuyruk);

            kuyruk.metinKanali?.send({
                content: `${getEmoji('warning')} **Şarkı oynatılırken bir hata oluştu:** \`${err.message}\`\nSıradaki şarkıya geçiliyor...`
            }).catch(() => {});

            if (kuyruk.parcalar.length > 0) {
                const siradaki = kuyruk.parcalar.shift();
                this.oynat(guild.id, siradaki);
            } else {
                kuyruk.suAnCalan = null;
                if (!kuyruk.kesintisiz247) this._otomatikAyrilmaBaslat(kuyruk);
            }
        });

        // Bağlantı olayları _baglantiOlaylariniBagla() fonksiyonunda merkezi olarak yönetilir
    }

    /**
     * Parçayı çalar
     */
    async oynat(guildId, parca, seekSaniye = 0) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk) return false;

        this._otomatikAyrilmayiIptalEt(kuyruk);
        this._ilerlemeDurdur(kuyruk);
        this._ffmpegTemizle(kuyruk); // Zombi proses ve RAM sızıntısı önleyici

        kuyruk.suAnCalan = parca;
        kuyruk.sonCalinan = parca;
        kuyruk.gecenSaniye = seekSaniye > 0 ? Math.floor(seekSaniye) : 0;
        kuyruk.duraklatildi = false;

        if (parca.baslik) {
            if (!kuyruk.gecmis) kuyruk.gecmis = [];
            kuyruk.gecmis.unshift(parca.baslik.toLowerCase());
            if (kuyruk.gecmis.length > 30) kuyruk.gecmis.pop();
        }

        try {
            // Ses bağlantısının hazır (Ready) olmasını bekle (Maksimum 3.5 saniye)
            if (kuyruk.connection && kuyruk.connection.state?.status !== VoiceConnectionStatus.Ready && kuyruk.connection.state?.status !== VoiceConnectionStatus.Destroyed) {
                try {
                    await entersState(kuyruk.connection, VoiceConnectionStatus.Ready, 3500);
                } catch (connErr) {
                    console.warn(`[MuzikMotoru] Ses bağlantısı Ready beklenirken uyarı (${guildId}):`, connErr.message);
                }
            }

            // Eğer Spotify çalma listesinden gelmiş ve URL'si henüz çözülmemişse anında YouTube'dan bul
            if (parca.kaynak === 'spotify_lazy' || !parca.url) {
                const yts = require('yt-search');
                const aramaSonucu = await yts(parca.aramaSorgusu || parca.baslik).catch(() => null);
                const video = aramaSonucu?.videos?.[0];
                if (video) {
                    parca.url = video.url;
                    parca.sureSaniye = video.seconds || parca.sureSaniye;
                    parca.sureFormat = video.timestamp || parca.sureFormat;
                    parca.kucukResim = video.thumbnail || parca.kucukResim;
                    parca.kanal = video.author?.name || parca.kanal;
                    parca.kaynak = 'spotify';
                } else {
                    throw new Error(`Spotify parçası için YouTube üzerinde ses kaynağı bulunamadı: ${parca.baslik}`);
                }
            }

            let streamUrl = parca.url;
            let audioStream = null;

            // YouTube videosu ise @distube/ytdl-core ile arabelleğe alınmış yüksek hızlı ses akışını (Readable) başlat
            if (parca.kaynak === 'youtube' || parca.kaynak === 'youtube_playlist' || parca.kaynak === 'spotify') {
                const vIdMatch = parca.url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([a-zA-Z0-9_-]{11})/i);
                const hedefUrl = vIdMatch ? `https://www.youtube.com/watch?v=${vIdMatch[1]}` : parca.url;

                const info = await ytdl.getInfo(hedefUrl);
                audioStream = ytdl.download(info, {
                    filter: { hasAudio: true, hasVideo: false },
                    quality: 'highestaudio',
                    highWaterMark: 1024 * 1024 * 16,
                    dlChunkSize: 1024 * 512
                });

                audioStream.on('error', (streamErr) => {
                    console.warn(`[Ytdl Akış Kalkanı]:`, streamErr.message);
                });
            }

            // FFmpeg ile yerel donanım libopus akışına dönüştür ve aktif DSP filtreyi uygula
            const volCarpan = Math.max(0.01, Math.min(2.0, (kuyruk.ses / 100))).toFixed(2);
            const aktifFiltre = filtreGetir(kuyruk.filtre);
            const filterStr = aktifFiltre.ffmpeg(volCarpan);

            const ffmpegArgs = [
                '-analyzeduration', '0',
                '-loglevel', '0'
            ];

            if (seekSaniye > 0) {
                ffmpegArgs.push('-ss', String(Math.floor(seekSaniye)));
            }

            if (audioStream) {
                ffmpegArgs.push('-i', 'pipe:0');
            } else {
                ffmpegArgs.unshift(
                    '-reconnect', '1',
                    '-reconnect_streamed', '1',
                    '-reconnect_at_eof', '1',
                    '-reconnect_delay_max', '5',
                    '-rw_timeout', '15000000'
                );
                ffmpegArgs.push('-i', streamUrl);
            }

            ffmpegArgs.push(
                '-filter:a', filterStr,
                '-c:a', 'libopus',
                '-b:a', '128k',
                '-ar', '48000',
                '-ac', '2',
                '-f', 'opus'
            );

            const ffmpeg = new prism.FFmpeg({ args: ffmpegArgs });

            if (audioStream) {
                audioStream.pipe(ffmpeg);
                kuyruk.activeYtdlStream = audioStream;
            }
            kuyruk.activeFFmpeg = ffmpeg;

            ffmpeg.on('error', (err) => {
                console.warn(`[FFmpeg Akış Kalkanı]:`, err.message);
            });

            const resource = createAudioResource(ffmpeg, {
                inputType: StreamType.OggOpus,
                inlineVolume: false
            });

            kuyruk.mevcutResource = resource;

            resource.playStream.on('error', (resErr) => {
                console.warn(`[MuzikMotoru Akış Hatası (${guildId})]:`, resErr.message);
            });

            kuyruk.player.play(resource);

            // Şimdi Çalıyor Kontrol Panelini Gönder
            await this._calanMesajiniGuncelle(kuyruk);
            this._ilerlemeBaslat(kuyruk);

            return true;
        } catch (err) {
            console.error(`[MuzikMotoru] Şarkı başlatılamadı (${parca.baslik}):`, err.message);
            kuyruk.metinKanali?.send({
                content: `${getEmoji('error')} **[${parca.baslik}]** başlatılamadı: \`${err.message}\``
            }).catch(() => {});

            if (kuyruk.parcalar.length > 0) {
                const siradaki = kuyruk.parcalar.shift();
                return this.oynat(guildId, siradaki);
            } else {
                kuyruk.suAnCalan = null;
                if (!kuyruk.kesintisiz247) this._otomatikAyrilmaBaslat(kuyruk);
                return false;
            }
        }
    }

    /**
     * Parçayı duraklatır (5 dk boyunca duraklatılmış kalırsa otomatik ayrılma başlar)
     */
    duraklat(guildId) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk || !kuyruk.suAnCalan) return false;
        kuyruk.duraklatildi = true;
        kuyruk.player.pause();
        this._ilerlemeDurdur(kuyruk);
        this._calanMesajiniGuncelle(kuyruk);

        if (!kuyruk.kesintisiz247) {
            this._otomatikAyrilmaBaslat(kuyruk);
        }
        return true;
    }

    /**
     * Parçayı devam ettirir (Otomatik ayrılma sayacını sıfırlar)
     */
    devam(guildId) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk || !kuyruk.suAnCalan) return false;
        kuyruk.duraklatildi = false;
        kuyruk.player.unpause();
        this._otomatikAyrilmayiIptalEt(kuyruk);
        this._ilerlemeBaslat(kuyruk);
        this._calanMesajiniGuncelle(kuyruk);
        return true;
    }

    /**
     * Sıradaki şarkıya geçer
     */
    atla(guildId) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk || !kuyruk.suAnCalan) return false;
        
        this._ffmpegTemizle(kuyruk);
        kuyruk.player.stop();
        return true;
    }

    /**
     * Çalmayı durdurur, kuyruğu temizler ve kanaldan ayrılır
     */
    durdur(guildId, zorlaAyril = true) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk) return false;

        this._ffmpegTemizle(kuyruk);
        this._ilerlemeDurdur(kuyruk);
        this._otomatikAyrilmayiIptalEt(kuyruk);
        this._calanMesajiniTemizle(kuyruk);

        kuyruk.parcalar = [];
        kuyruk.suAnCalan = null;
        kuyruk.player.stop(true);

        if (zorlaAyril || !kuyruk.kesintisiz247) {
            try {
                kuyruk.connection.destroy();
            } catch {}
            this.kuyruklar.delete(guildId);
        }

        return true;
    }

    /**
     * Ses seviyesini ayarlar (1 - 100)
     */
    sesAyarla(guildId, miktar) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk) return false;

        const yeniSes = Math.min(100, Math.max(1, Number(miktar) || 75));
        kuyruk.ses = yeniSes;

        if (kuyruk.suAnCalan && kuyruk.mevcutResource) {
            const currentSec = Math.max(0, kuyruk.gecenSaniye || 0);
            this.oynat(guildId, kuyruk.suAnCalan, currentSec);
        } else {
            this._calanMesajiniGuncelle(kuyruk);
        }

        return yeniSes;
    }

    /**
     * Döngü modunu değiştirir: 'kapali' -> 'parca' -> 'kuyruk' -> 'kapali'
     */
    donguDegistir(guildId, hedefMod = null) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk) return 'kapali';

        if (hedefMod) {
            kuyruk.dongu = hedefMod;
        } else {
            if (kuyruk.dongu === 'kapali') kuyruk.dongu = 'parca';
            else if (kuyruk.dongu === 'parca') kuyruk.dongu = 'kuyruk';
            else kuyruk.dongu = 'kapali';
        }

        this._calanMesajiniGuncelle(kuyruk);
        return kuyruk.dongu;
    }

    /**
     * Kuyruğu karıştırır
     */
    karistir(guildId) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk || kuyruk.parcalar.length < 2) return false;

        for (let i = kuyruk.parcalar.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [kuyruk.parcalar[i], kuyruk.parcalar[j]] = [kuyruk.parcalar[j], kuyruk.parcalar[i]];
        }

        return true;
    }

    /**
     * 24/7 Ses kanalında kalma modunu açar/kapatır
     */
    kesintisizModuDegistir(guildId) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk) return false;

        kuyruk.kesintisiz247 = !kuyruk.kesintisiz247;
        if (kuyruk.kesintisiz247) {
            this._otomatikAyrilmayiIptalEt(kuyruk);
        } else if (!kuyruk.suAnCalan) {
            this._otomatikAyrilmaBaslat(kuyruk);
        }

        this._calanMesajiniGuncelle(kuyruk);
        return kuyruk.kesintisiz247;
    }

    /**
     * Ses filtresini (DSP FX) değiştirir ve çalan şarkıya anında uygular
     */
    async filtreDegistir(guildId, hedefFiltre) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk) return false;

        const { filtreGetir } = require('./MuzikFiltreleri.js');
        const filtreObj = filtreGetir(hedefFiltre);
        kuyruk.filtre = filtreObj.id;

        // Eğer şarkı çalıyorsa kaldığı saniyeden filtreli olarak yeniden başlat
        if (kuyruk.suAnCalan && kuyruk.mevcutResource) {
            const currentSec = Math.max(0, kuyruk.gecenSaniye || 0);
            await this.oynat(guildId, kuyruk.suAnCalan, currentSec);
        } else {
            this._calanMesajiniGuncelle(kuyruk);
        }

        return kuyruk.filtre;
    }

    /**
     * Otomatik benzer şarkı çalma modunu (Autoplay) açar/kapatır
     */
    otocalarDegistir(guildId, hedefMod = null) {
        const kuyruk = this.kuyruklar.get(guildId);
        if (!kuyruk) return false;

        if (hedefMod !== null) {
            kuyruk.otocalar = !!hedefMod;
        } else {
            kuyruk.otocalar = !kuyruk.otocalar;
        }

        // Eğer autoplay açıldıysa ve o sırada aktif çalan şarkı veya kuyruk yoksa hemen benzer parça bulup çal
        if (kuyruk.otocalar && !kuyruk.suAnCalan && kuyruk.parcalar.length === 0) {
            this._otomatikBenzerSarkiCal(kuyruk).catch(() => {});
        }

        this._calanMesajiniGuncelle(kuyruk);
        return kuyruk.otocalar;
    }

    /**
     * Autoplay: Son şarkıya benzer bir parçayı YouTube'dan bularak kuyruğa ekler
     */
    async _otomatikBenzerSarkiCal(kuyruk) {
        try {
            const yts = require('yt-search');
            const son = kuyruk.suAnCalan || kuyruk.sonCalinan || (kuyruk.gecmis && kuyruk.gecmis[0] ? { baslik: kuyruk.gecmis[0] } : null);

            const aramaSorgusu = son
                ? `${son.kanal || ''} ${son.baslik || ''} mix`.trim()
                : 'türkçe pop mix duman';

            const res = await yts(aramaSorgusu).catch(() => null);
            const videolar = res?.videos || [];

            // Daha önce çalınmamış ve uygun süreli bir video bul
            const aday = videolar.find(v => {
                if (!v || !v.title) return false;
                const titleLower = v.title.toLowerCase();
                const sonLower = (son?.baslik || '').toLowerCase();
                if (sonLower && titleLower === sonLower) return false;
                if (kuyruk.gecmis && kuyruk.gecmis.includes(titleLower)) return false;
                // Radyo veya aşırı uzun videoları filtrele
                if (v.seconds && (v.seconds < 45 || v.seconds > 4200)) return false;
                return true;
            }) || videolar[0];

            if (!aday) return false;

            const yeniParca = {
                baslik: aday.title,
                url: aday.url,
                sureSaniye: aday.seconds,
                sureFormat: aday.timestamp,
                kanal: aday.author?.name || 'YouTube',
                kucukResim: aday.thumbnail,
                kaynak: 'youtube',
                talepEden: {
                    id: 'bot_autoplay',
                    kullaniciAdi: 'Autoplay (Sonsuz Akış)',
                    displayName: 'Autoplay'
                }
            };

            // Autoplay bildirimi 2 saniye sonra otomatik kaybolur (panel kalır)
            if (kuyruk.metinKanali) {
                kuyruk.metinKanali.send({
                    content: `${getEmoji('sparkles')} **[Autoplay / Sonsuz Akış]:** \`${yeniParca.baslik}\` sıradaki parça olarak başlatıldı!`
                }).then(msg => {
                    setTimeout(() => msg.delete().catch(() => {}), 2000);
                }).catch(() => {});
            }

            await this.oynat(kuyruk.guild.id, yeniParca);
            return true;
        } catch (err) {
            console.warn('[MuzikMotoru Autoplay]:', err.message);
            return false;
        }
    }

    // ==============================================================================
    // İÇ YARDIMCI VE ZAMANLAYICI YÖNTEMLERİ
    // ==============================================================================

    _ilerlemeBaslat(kuyruk) {
        this._ilerlemeDurdur(kuyruk);
        kuyruk.ilerlemeSayaci = setInterval(() => {
            if (!kuyruk.duraklatildi && kuyruk.suAnCalan) {
                kuyruk.gecenSaniye += 1;
            }
        }, 1000);
    }

    _ilerlemeDurdur(kuyruk) {
        if (kuyruk.ilerlemeSayaci) {
            clearInterval(kuyruk.ilerlemeSayaci);
            kuyruk.ilerlemeSayaci = null;
        }
    }

    _ffmpegTemizle(kuyruk) {
        if (kuyruk?.activeYtdlStream) {
            try {
                kuyruk.activeYtdlStream.destroy();
            } catch {}
            kuyruk.activeYtdlStream = null;
        }
        if (kuyruk?.activeFFmpeg) {
            try {
                kuyruk.activeFFmpeg.destroy();
            } catch {}
            kuyruk.activeFFmpeg = null;
        }
    }

    async _calanMesajiniGuncelle(kuyruk) {
        if (!kuyruk.suAnCalan || !kuyruk.metinKanali) return;

        const embed = calanEmbediUret(kuyruk, kuyruk.gecenSaniye);
        const butonlar = kontrolButonlariUret(kuyruk);

        try {
            if (kuyruk.calanMesaji && typeof kuyruk.calanMesaji.edit === 'function') {
                await kuyruk.calanMesaji.edit({ embeds: [embed], components: butonlar }).catch(() => null);
            } else {
                kuyruk.calanMesaji = await kuyruk.metinKanali.send({
                    embeds: [embed],
                    components: butonlar
                }).catch(() => null);
            }
        } catch {}
    }

    _calanMesajiniTemizle(kuyruk) {
        if (kuyruk.calanMesaji && typeof kuyruk.calanMesaji.delete === 'function') {
            kuyruk.calanMesaji.delete().catch(() => null);
            kuyruk.calanMesaji = null;
        }
    }

    _otomatikAyrilmaBaslat(kuyruk) {
        this._otomatikAyrilmayiIptalEt(kuyruk);
        kuyruk.otomatikCikisZamanlayici = setTimeout(() => {
            const calmiyorMu = !kuyruk.suAnCalan || kuyruk.duraklatildi;
            if (calmiyorMu && !kuyruk.kesintisiz247) {
                kuyruk.metinKanali?.send({
                    content: `${getEmoji('warning')} **5 dakika boyunca müzik çalmadığı için ses kanalından ayrıldım.** 7/24 ses kanalında kalması için \`.247\` yazabilirsiniz.`
                }).catch(() => {});
                this.durdur(kuyruk.guild.id, true);
            }
        }, config.autoLeaveTimeoutSeconds * 1000);
    }

    _otomatikAyrilmayiIptalEt(kuyruk) {
        if (kuyruk.otomatikCikisZamanlayici) {
            clearTimeout(kuyruk.otomatikCikisZamanlayici);
            kuyruk.otomatikCikisZamanlayici = null;
        }
    }
}

// Singleton Müzik Motoru İhracı
module.exports = new MuzikMotoru();
