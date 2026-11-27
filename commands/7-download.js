const axios = require("axios");

async function fetchBufferFromUrl(url, responseType = "arraybuffer", timeout = 20000) {
    const res = await axios.get(url, { responseType, timeout });
    return Buffer.from(res.data);
}

async function searchFreeAudio(query) {
    const encoded = encodeURIComponent(query);
    const res = await axios.get(
        `https://itunes.apple.com/search?term=${encoded}&media=music&entity=song&limit=1`,
        { timeout: 12000 }
    );
    const track = res.data?.results?.[0];
    if (!track?.previewUrl) return null;
    const buffer = await fetchBufferFromUrl(track.previewUrl, "arraybuffer", 20000);
    return {
        buffer,
        title: track.trackName || query,
        artist: track.artistName || "غير معروف"
    };
}

async function fetchFreeCatImageBuffer() {
    const res = await axios.get("https://api.thecatapi.com/v1/images/search", { timeout: 12000 });
    const imgUrl = res.data?.[0]?.url;
    if (!imgUrl) return null;
    return await fetchBufferFromUrl(imgUrl, "arraybuffer", 20000);
}

async function fetchFreeStockVideoBuffer() {
    const sampleVideos = [
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
    ];
    const chosen = sampleVideos[Math.floor(Math.random() * sampleVideos.length)];
    return await fetchBufferFromUrl(chosen, "arraybuffer", 25000);
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, chatId, config } = ctx;
        const body = (
            msg.message.conversation ||
            msg.message.extendedTextMessage?.text ||
            msg.message.imageMessage?.caption ||
            ""
        ).trim();

        const p = config.prefix;
        if (!body.startsWith(p)) return false;

        const withoutPrefix = body.slice(p.length).trim();
        const cmd = withoutPrefix.split(/\s+/)[0]?.toLowerCase() || "";
        const rest = withoutPrefix.slice(cmd.length).trim();

        const dlCommands = ["تحميل", "شغل", "طرب", "صورة", "صور", "فيديو", "فيديوهات"];
        if (!dlCommands.includes(cmd)) return false;

        // 1. .تحميل [رابط] : يحمّل الملف ويرسله مباشرة (وليس رابطاً)
        if (cmd === "تحميل") {
            const urlMatch = rest.match(/https?:\/\/[^\s]+/i);
            const targetUrl = urlMatch ? urlMatch[0] : "";
            if (!targetUrl) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ أرفق رابطاً مباشراً بعد الأمر: *${p}تحميل https://...*` },
                    { quoted: msg }
                );
                return true;
            }

            try {
                const res = await axios.get(targetUrl, {
                    responseType: "arraybuffer",
                    timeout: 25000,
                    maxContentLength: 20 * 1024 * 1024
                });
                const buffer = Buffer.from(res.data);
                const contentType = String(res.headers["content-type"] || "").toLowerCase();

                if (contentType.includes("image")) {
                    await sock.sendMessage(
                        chatId,
                        {
                            image: buffer,
                            caption: `📥 تم تحميل الصورة وإرسالها مباشرة بواسطة *${config.botName}*`
                        },
                        { quoted: msg }
                    );
                } else if (contentType.includes("video")) {
                    await sock.sendMessage(
                        chatId,
                        {
                            video: buffer,
                            caption: `🎬 تم تحميل الفيديو وإرساله مباشرة بواسطة *${config.botName}*`
                        },
                        { quoted: msg }
                    );
                } else if (contentType.includes("audio")) {
                    await sock.sendMessage(
                        chatId,
                        {
                            audio: buffer,
                            mimetype: "audio/mpeg",
                            ptt: false
                        },
                        { quoted: msg }
                    );
                } else {
                    await sock.sendMessage(
                        chatId,
                        {
                            document: buffer,
                            fileName: "downloaded_file.bin",
                            mimetype: contentType || "application/octet-stream",
                            caption: `📥 تم التحميل بواسطة *${config.botName}*`
                        },
                        { quoted: msg }
                    );
                }
            } catch {
                await sock.sendMessage(
                    chatId,
                    { text: "❌ تعذر تحميل الملف من هذا الرابط، تأكد من أن الرابط عام ومباشر." },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 2. .شغل [اسم الأغنية] : يرسل المقطع الصوتي نفسه وليس رابطاً
        if (cmd === "شغل") {
            if (!rest) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ اكتب اسم الأغنية أو المقطع بعد الأمر: *${p}شغل اسم الأغنية*` },
                    { quoted: msg }
                );
                return true;
            }

            try {
                const track = await searchFreeAudio(rest);
                if (!track) {
                    await sock.sendMessage(
                        chatId,
                        { text: `❌ لم يتم العثور على مقطع صوتي لـ *(${rest})* حالياً.` },
                        { quoted: msg }
                    );
                    return true;
                }

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        🎵 *جـاري إرسـال الـمـقـطـع الـصـوتـي* 🎵\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `🎶 *العنوان:* ${track.title}\n` +
                            `🎤 *الفنان:* ${track.artist}\n` +
                            `👑 *${config.botName}*`
                    },
                    { quoted: msg }
                );

                await sock.sendMessage(
                    chatId,
                    {
                        audio: track.buffer,
                        mimetype: "audio/mpeg",
                        ptt: false
                    },
                    { quoted: msg }
                );
            } catch {
                await sock.sendMessage(
                    chatId,
                    { text: "❌ حدث خطأ أثناء جلب الملف الصوتي، حاول مجدداً." },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 3. .طرب : يجلب موسيقى ويرسلها مباشرة
        if (cmd === "طرب") {
            try {
                const track = await searchFreeAudio("relaxing piano instrumental");
                if (!track) {
                    await sock.sendMessage(chatId, { text: "⚠️ تعذر جلب مقطوعة طرب الآن." }, { quoted: msg });
                    return true;
                }
                await sock.sendMessage(
                    chatId,
                    {
                        audio: track.buffer,
                        mimetype: "audio/mpeg",
                        ptt: false
                    },
                    { quoted: msg }
                );
            } catch {
                await sock.sendMessage(chatId, { text: "❌ تعذر إرسال المقطوعة الموسيقية حالياً." }, { quoted: msg });
            }
            return true;
        }

        // 4. .صورة : يرسل صورة مباشرة
        if (cmd === "صورة") {
            try {
                const buf = await fetchFreeCatImageBuffer();
                if (!buf) {
                    await sock.sendMessage(chatId, { text: "⚠️ تعذر جلب الصورة الآن." }, { quoted: msg });
                    return true;
                }
                await sock.sendMessage(
                    chatId,
                    {
                        image: buf,
                        caption: `🖼️ *صورة مباشرة من ${config.botName}*`
                    },
                    { quoted: msg }
                );
            } catch {
                await sock.sendMessage(chatId, { text: "❌ حدث خطأ أثناء تحميل الصورة." }, { quoted: msg });
            }
            return true;
        }

        // 5. .صور : يرسل مجموعة صور مباشرة
        if (cmd === "صور") {
            try {
                let sentCount = 0;
                for (let i = 0; i < 3; i++) {
                    const buf = await fetchFreeCatImageBuffer();
                    if (buf) {
                        sentCount += 1;
                        await sock.sendMessage(
                            chatId,
                            {
                                image: buf,
                                caption: `📸 *صورة (${sentCount}/3) — ${config.botName}*`
                            },
                            { quoted: i === 0 ? msg : undefined }
                        );
                    }
                }
                if (!sentCount) {
                    await sock.sendMessage(chatId, { text: "⚠️ تعذر تحميل الصور حالياً." }, { quoted: msg });
                }
            } catch {
                await sock.sendMessage(chatId, { text: "❌ حدث خطأ أثناء إرسال مجموعة الصور." }, { quoted: msg });
            }
            return true;
        }

        // 6. .فيديو : يرسل فيديو مباشرة
        if (cmd === "فيديو") {
            try {
                const vidBuf = await fetchFreeStockVideoBuffer();
                await sock.sendMessage(
                    chatId,
                    {
                        video: vidBuf,
                        caption: `🎬 *فيديو مباشر من ${config.botName}*`
                    },
                    { quoted: msg }
                );
            } catch {
                await sock.sendMessage(chatId, { text: "❌ تعذر إرسال الفيديو حالياً." }, { quoted: msg });
            }
            return true;
        }

        // 7. .فيديوهات : يرسل مجموعة فيديوهات مباشرة
        if (cmd === "فيديوهات") {
            try {
                for (let i = 0; i < 2; i++) {
                    const vidBuf = await fetchFreeStockVideoBuffer();
                    await sock.sendMessage(
                        chatId,
                        {
                            video: vidBuf,
                            caption: `🎥 *فيديو (${i + 1}/2) — ${config.botName}*`
                        },
                        { quoted: i === 0 ? msg : undefined }
                    );
                }
            } catch {
                await sock.sendMessage(chatId, { text: "❌ تعذر إرسال مجموعة الفيديوهات حالياً." }, { quoted: msg });
            }
            return true;
        }

        return false;
    }
};
                      
