'use strict';

const http = require('http');
const muzikMotoru = require('./MuzikMotoru.js');
const { parcaCoz } = require('./AramaCozucu.js');
const { RADYO_ISTASYONLARI } = require('./RadyoListesi.js');

const API_PORT = process.env.MUSIC_API_PORT || 4050;
let server = null;

function baslat(client) {
    if (server) return;

    server = http.createServer(async (req, res) => {
        // CORS başlıkları
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

        if (req.method === 'OPTIONS') {
            res.writeHead(204);
            return res.end();
        }

        const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
        const pathname = url.pathname;

        const jsonYanit = (veri, kod = 200) => {
            res.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(veri));
        };

        const hataYaniti = (mesaj, kod = 400) => {
            jsonYanit({ success: false, error: mesaj }, kod);
        };

        // 1. Bot Genel Sağlık & Durum
        if (pathname === '/api/status') {
            return jsonYanit({
                success: true,
                online: client?.isReady?.() || false,
                bot: client.user ? {
                    id: client.user.id,
                    username: client.user.username,
                    tag: client.user.tag,
                    avatar: client.user.displayAvatarURL()
                } : null,
                ping: client.ws?.ping || 0,
                uptime: process.uptime(),
                guildsCount: client.guilds?.cache?.size || 0,
                activeQueuesCount: muzikMotoru.kuyruklar.size,
                radiosCount: RADYO_ISTASYONLARI.length
            });
        }

        // 2. Canlı Radyo İstasyonları Listesi
        if (pathname === '/api/radios') {
            return jsonYanit({
                success: true,
                radios: RADYO_ISTASYONLARI.map(r => ({
                    id: r.id,
                    name: r.name,
                    genre: r.genre,
                    icon: r.icon
                }))
            });
        }

        // 2.0.1 DSP Ses Filtreleri Listesi
        if (pathname === '/api/filters') {
            const { tumFiltreler } = require('./MuzikFiltreleri.js');
            return jsonYanit({
                success: true,
                filters: tumFiltreler().map(f => ({
                    id: f.id,
                    name: f.ad,
                    description: f.aciklama,
                    icon: f.icon,
                    emoji: f.emoji
                }))
            });
        }

        // 2.0.2 Çalan Şarkının Canlı Sözleri (Lyrics)
        if (pathname.startsWith('/api/lyrics/')) {
            const guildId = pathname.split('/')[3];
            const kuyruk = muzikMotoru.kuyruguGetir(guildId);
            if (!kuyruk || !kuyruk.suAnCalan) {
                return jsonYanit({ success: false, message: 'Şu anda çalan bir şarkı yok.' }, 404);
            }

            const { sozleriGetir } = require('./SozCozucu.js');
            const sozSonuc = await sozleriGetir(kuyruk.suAnCalan.baslik, kuyruk.suAnCalan.kanal);

            return jsonYanit({
                success: true,
                track: {
                    baslik: kuyruk.suAnCalan.baslik,
                    kanal: kuyruk.suAnCalan.kanal,
                    kucukResim: kuyruk.suAnCalan.kucukResim,
                    gecenSaniye: kuyruk.gecenSaniye || 0,
                    sureSaniye: kuyruk.suAnCalan.sureSaniye || 0
                },
                lyrics: sozSonuc
            });
        }

        // 2.1 Müzik Botunun Bulunduğu Sunucular Listesi
        if (pathname === '/api/guilds') {
            const guilds = client.guilds.cache.map(g => ({
                id: g.id,
                name: g.name,
                icon: g.iconURL({ dynamic: true }) || null,
                memberCount: g.memberCount || 0,
                voiceChannelsCount: g.channels.cache.filter(c => c.isVoiceBased()).size
            }));
            return jsonYanit({ success: true, guilds });
        }

        // 3. Sunucudaki Tüm Kanallar (Ses, Sahne ve Metin)
        if (pathname.startsWith('/api/channels/') || pathname.startsWith('/api/voice-channels/')) {
            const guildId = pathname.split('/')[3];
            const guild = client.guilds.cache.get(guildId);
            if (!guild) return hataYaniti('Sunucu bulunamadı', 404);

            const voiceChannels = guild.channels.cache
                .filter(c => c.isVoiceBased())
                .sort((a, b) => (a.rawPosition || 0) - (b.rawPosition || 0))
                .map(c => ({
                    id: c.id,
                    name: c.name,
                    type: c.type, // 2: GuildVoice, 13: GuildStageVoice
                    category: c.parent ? c.parent.name : 'Genel Kanallar',
                    membersCount: c.members?.size || 0,
                    userLimit: c.userLimit || 0
                }));

            const textChannels = guild.channels.cache
                .filter(c => c.isTextBased() && !c.isVoiceBased())
                .sort((a, b) => (a.rawPosition || 0) - (b.rawPosition || 0))
                .map(c => ({
                    id: c.id,
                    name: c.name,
                    category: c.parent ? c.parent.name : 'Genel Kanallar'
                }));

            return jsonYanit({
                success: true,
                guild: { id: guild.id, name: guild.name, icon: guild.iconURL({ dynamic: true }) || null },
                channels: voiceChannels,
                voiceChannels,
                textChannels
            });
        }

        // 4. Sunucu Canlı Müzik Kuyruğu & Durumu
        if (pathname.startsWith('/api/queue/')) {
            const guildId = pathname.split('/')[3];
            const kuyruk = muzikMotoru.kuyruguGetir(guildId);

            if (!kuyruk) {
                return jsonYanit({
                    success: true,
                    aktif: false,
                    caliyor: false,
                    suAnCalan: null,
                    gecenSaniye: 0,
                    ses: 75,
                    dongu: 'kapali',
                    filtre: 'kapali',
                    otocalar: false,
                    kesintisiz247: false,
                    parcalar: []
                });
            }

            return jsonYanit({
                success: true,
                aktif: true,
                caliyor: !!kuyruk.suAnCalan && !kuyruk.duraklatildi,
                duraklatildi: kuyruk.duraklatildi,
                suAnCalan: kuyruk.suAnCalan ? {
                    baslik: kuyruk.suAnCalan.baslik,
                    url: kuyruk.suAnCalan.url,
                    sureSaniye: kuyruk.suAnCalan.sureSaniye,
                    sureFormat: kuyruk.suAnCalan.sureFormat,
                    kanal: kuyruk.suAnCalan.kanal,
                    kucukResim: kuyruk.suAnCalan.kucukResim,
                    kaynak: kuyruk.suAnCalan.kaynak,
                    talepEden: kuyruk.suAnCalan.talepEden
                } : null,
                gecenSaniye: kuyruk.gecenSaniye || 0,
                ses: kuyruk.ses,
                dongu: kuyruk.dongu,
                filtre: kuyruk.filtre || 'kapali',
                otocalar: !!kuyruk.otocalar,
                kesintisiz247: kuyruk.kesintisiz247,
                sesKanali: kuyruk.sesKanali ? { id: kuyruk.sesKanali.id, name: kuyruk.sesKanali.name } : null,
                metinKanali: kuyruk.metinKanali ? { id: kuyruk.metinKanali.id, name: kuyruk.metinKanali.name } : null,
                parcaSayisi: kuyruk.parcalar.length,
                parcalar: kuyruk.parcalar.slice(0, 50).map((p, idx) => ({
                    sira: idx + 1,
                    baslik: p.baslik,
                    url: p.url,
                    sureFormat: p.sureFormat,
                    kanal: p.kanal,
                    kucukResim: p.kucukResim,
                    talepEden: p.talepEden?.kullaniciAdi || 'Dashboard'
                }))
            });
        }

        // POST istekleri için JSON gövde okuyucu
        if (req.method === 'POST') {
            let bodyStr = '';
            req.on('data', chunk => {
                bodyStr += chunk;
                if (bodyStr.length > 1e6) req.destroy();
            });

            req.on('end', async () => {
                let data = {};
                try {
                    data = JSON.parse(bodyStr || '{}');
                } catch {
                    return hataYaniti('Geçersiz JSON verisi');
                }

                // 5. Müzik Kontrol Emri (Pause, Resume, Skip, Stop, Volume, Loop, Shuffle, 24/7)
                if (pathname === '/api/control') {
                    const { guildId, action, value } = data;
                    if (!guildId) return hataYaniti('guildId parametresi zorunludur.');

                    const kuyruk = muzikMotoru.kuyruguGetir(guildId);
                    if (!kuyruk && action !== 'play') {
                        return hataYaniti('Bu sunucuda aktif bir müzik oturumu bulunmuyor.');
                    }

                    switch (action) {
                        case 'pause':
                            muzikMotoru.duraklat(guildId);
                            return jsonYanit({ success: true, action: 'pause', message: 'Müzik duraklatıldı.' });
                        case 'resume':
                            muzikMotoru.devam(guildId);
                            return jsonYanit({ success: true, action: 'resume', message: 'Müzik devam ettirildi.' });
                        case 'skip':
                            muzikMotoru.atla(guildId);
                            return jsonYanit({ success: true, action: 'skip', message: 'Şarkı atlandı.' });
                        case 'stop':
                            muzikMotoru.durdur(guildId, true);
                            return jsonYanit({ success: true, action: 'stop', message: 'Müzik durduruldu ve kanaldan ayrılındı.' });
                        case 'volume':
                            const yeniSes = muzikMotoru.sesAyarla(guildId, value);
                            return jsonYanit({ success: true, action: 'volume', volume: yeniSes });
                        case 'loop':
                            const yeniDongu = muzikMotoru.donguDegistir(guildId, value);
                            return jsonYanit({ success: true, action: 'loop', loop: yeniDongu });
                        case 'shuffle':
                            muzikMotoru.karistir(guildId);
                            return jsonYanit({ success: true, action: 'shuffle', message: 'Kuyruk karıştırıldı.' });
                        case 'toggle247':
                            const aktif247 = muzikMotoru.kesintisizModuDegistir(guildId);
                            return jsonYanit({ success: true, action: 'toggle247', stayInVoice247: aktif247 });
                        case 'clear':
                            if (kuyruk) kuyruk.parcalar = [];
                            return jsonYanit({ success: true, action: 'clear', message: 'Kuyruk başarıyla temizlendi.' });
                        case 'remove':
                            const silinecekIdx = parseInt(value, 10);
                            if (kuyruk && !isNaN(silinecekIdx) && silinecekIdx >= 0 && silinecekIdx < kuyruk.parcalar.length) {
                                const silinen = kuyruk.parcalar.splice(silinecekIdx, 1)[0];
                                return jsonYanit({ success: true, action: 'remove', message: `"${silinen.baslik}" kuyruktan kaldırıldı.` });
                            }
                            return hataYaniti('Geçersiz şarkı sırası.');
                        case 'replay':
                            if (kuyruk && kuyruk.suAnCalan) {
                                muzikMotoru.oynat(guildId, kuyruk.suAnCalan);
                                return jsonYanit({ success: true, action: 'replay', message: 'Şarkı başa alındı.' });
                            }
                            return hataYaniti('Şu anda çalan şarkı yok.');
                        case 'filter':
                            const yeniFiltre = await muzikMotoru.filtreDegistir(guildId, value);
                            return jsonYanit({ success: true, action: 'filter', filter: yeniFiltre });
                        case 'toggleAutoplay':
                        case 'autoplay':
                            const yeniAutoplay = muzikMotoru.otocalarDegistir(guildId, value);
                            return jsonYanit({ success: true, action: 'autoplay', autoplay: yeniAutoplay });
                        default:
                            return hataYaniti(`Bilinmeyen kontrol aksiyonu: ${action}`);
                    }
                }

                // 6. Web Üzerinden Şarkı veya Canlı Radyo Başlatma
                if (pathname === '/api/play') {
                    const { guildId, query, voiceChannelId, textChannelId } = data;
                    if (!guildId || !query) {
                        return hataYaniti('guildId ve query alanları zorunludur.');
                    }

                    const guild = client.guilds.cache.get(guildId);
                    if (!guild) return hataYaniti('Sunucu bulunamadı.');

                    let vChannel = voiceChannelId ? guild.channels.cache.get(voiceChannelId) : null;
                    if (!vChannel) {
                        // Eğer belirtilmemişse aktif kuyruğun ses kanalını veya ilk uygun ses kanalını kullan
                        const mevcutKuyruk = muzikMotoru.kuyruguGetir(guildId);
                        vChannel = mevcutKuyruk?.sesKanali || guild.channels.cache.find(c => c.isVoiceBased() && c.members?.size > 0) || guild.channels.cache.find(c => c.isVoiceBased());
                    }

                    if (!vChannel) {
                        return hataYaniti('Botun katılabileceği bir ses kanalı bulunamadı. Lütfen ses kanalını seçin.');
                    }

                    const tChannel = textChannelId ? guild.channels.cache.get(textChannelId) : (guild.systemChannel || guild.channels.cache.find(c => c.isTextBased()));

                    const cozulen = await parcaCoz(query, {
                        id: 'dashboard',
                        displayName: 'Web Dashboard (yukiora.xyz)',
                        username: 'yukiora.xyz',
                        displayAvatarURL: () => 'https://cdn.discordapp.com/embed/avatars/0.png'
                    });

                    if (!cozulen || !cozulen.parcalar || cozulen.parcalar.length === 0) {
                        return hataYaniti(`"${query}" için çalınabilir ses kaynağı bulunamadı.`);
                    }

                    const kuyruk = muzikMotoru.kuyrukOlustur(guild, vChannel, tChannel);

                    if (cozulen.tur === 'playlist') {
                        for (const p of cozulen.parcalar) kuyruk.parcalar.push(p);
                        if (!kuyruk.suAnCalan) {
                            const ilk = kuyruk.parcalar.shift();
                            await muzikMotoru.oynat(guild.id, ilk);
                        }
                        return jsonYanit({
                            success: true,
                            type: 'playlist',
                            title: cozulen.baslik,
                            count: cozulen.parcaSayisi
                        });
                    } else {
                        const parca = cozulen.parcalar[0];
                        if (kuyruk.suAnCalan) {
                            kuyruk.parcalar.push(parca);
                            return jsonYanit({
                                success: true,
                                type: 'queued',
                                position: kuyruk.parcalar.length,
                                track: parca.baslik
                            });
                        } else {
                            await muzikMotoru.oynat(guild.id, parca);
                            return jsonYanit({
                                success: true,
                                type: 'playing',
                                track: parca.baslik
                            });
                        }
                    }
                }

                return hataYaniti('Endpoint bulunamadı', 404);
            });
            return;
        }

        return hataYaniti('Endpoint bulunamadı', 404);
    });

    server.listen(API_PORT, '127.0.0.1', () => {
        console.log(`📡 [Müzik API Köprüsü] Web Dashboard köprü servisi http://127.0.0.1:${API_PORT} üzerinde aktif!`);
    });

    server.on('error', (err) => {
        console.error('[Müzik API Hatası]:', err.message);
    });
}

module.exports = { baslat };
