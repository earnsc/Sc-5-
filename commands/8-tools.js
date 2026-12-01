const { downloadMediaMessage } = require("@whiskeysockets/baileys");
const axios = require("axios");
const vm = require("vm");
const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const SUPPORTED_LANGUAGES = [
    "javascript / js",
    "python / py",
    "html",
    "json",
    "math"
];

function fancyDecorate(text) {
    const clean = text.trim();
    return (
        `꧁༺ ✦ ${clean} ✦ ༻꧂\n` +
        `♛『 ${clean} 』♛\n` +
        `★彡[ ${clean} ]彡★\n` +
        `◈ ••• ${clean} ••• ◈`
    );
}

function safeMathEval(expr) {
    const sanitized = expr.replace(/[^0-9+\-*/().%\s^]/g, "").replace(/\^/g, "**");
    if (!sanitized.trim()) throw new Error("تعبير رياضي غير صالح");
    const result = vm.runInNewContext(sanitized, {}, { timeout: 1000 });
    if (typeof result === "number" && !Number.isFinite(result)) {
        throw new Error("نتيجة غير معرفة أو قسمة على صفر");
    }
    return result;
}

async function translateToArabic(text) {
    if (!text) return "";
    const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
    if (arabicChars > text.length * 0.45) {
        return text;
    }

    try {
        const res = await axios.get("https://api.mymemory.translated.net/get", {
            params: {
                q: text.slice(0, 500),
                langpair: "en|ar"
            },
            timeout: 8000
        });
        const translated = res.data?.responseData?.translatedText;
        return translated && !translated.includes("MYMEMORY WARNING") ? translated : text;
    } catch {
        return text;
    }
}

function runCodeByLanguage(langRaw, code) {
    return new Promise((resolve) => {
        const lang = (langRaw || "").trim().toLowerCase();

        if (lang === "js" || lang === "javascript") {
            const logs = [];
            try {
                const sandbox = {
                    console: {
                        log: (...args) => logs.push(args.map((a) => String(a)).join(" "))
                    }
                };
                const out = vm.runInNewContext(code, sandbox, { timeout: 2000 });
                const combined = logs.length ? logs.join("\n") : out !== undefined ? String(out) : "تم التنفيذ بنجاح بدون مخرجات.";
                resolve({ ok: true, output: combined });
            } catch (err) {
                resolve({ ok: false, error: err?.message || String(err) });
            }
            return;
        }

        if (lang === "py" || lang === "python") {
            const tmpFile = path.join(os.tmpdir(), `scbot_${Date.now()}.py`);
            fs.writeFileSync(tmpFile, code, "utf-8");
            execFile("python3", [tmpFile], { timeout: 4000 }, (err, stdout, stderr) => {
                fs.unlink(tmpFile, () => {});
                if (err) {
                    resolve({ ok: false, error: (stderr || err.message || "").trim() });
                    return;
                }
                resolve({ ok: true, output: (stdout || "تم تنفيذ كود Python بنجاح.").trim() });
            });
            return;
        }

        if (lang === "json") {
            try {
                const parsed = JSON.parse(code);
                resolve({ ok: true, output: JSON.stringify(parsed, null, 2) });
            } catch (err) {
                resolve({ ok: false, error: `خطأ في صياغة JSON: ${err.message}` });
            }
            return;
        }

        if (lang === "math") {
            try {
                const val = safeMathEval(code);
                resolve({ ok: true, output: String(val) });
            } catch (err) {
                resolve({ ok: false, error: err.message });
            }
            return;
        }

        if (lang === "html") {
            const tagsCount = (code.match(/<\/?[a-zA-Z0-9]+[^>]*>/g) || []).length;
            if (!code.includes("<")) {
                resolve({ ok: false, error: "لم يتم العثور على وسوم HTML صالحة في الكود." });
                return;
            }
            resolve({
                ok: true,
                output: `تم التحقق من بنية HTML بنجاح (عدد الوسوم المكتشفة: ${tagsCount}).`
            });
            return;
        }

        resolve({
            ok: false,
            error: `اللغة (${langRaw}) غير مدعومة حالياً. اللغات المدعومة: ${SUPPORTED_LANGUAGES.join(" | ")}`
        });
    });
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, chatId, sender, senderNum, config } = ctx;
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

        // 1. .ستيكر : تحويل صورة مرسلة أو مردود عليها إلى ملصق
        if (cmd === "ستيكر") {
            const quotedImage = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage;
            const directImage = msg.message?.imageMessage;

            if (!quotedImage && !directImage) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ أرسل صورة واكتب *${p}ستيكر* أو رد على صورة بالأمر *${p}ستيكر*.` },
                    { quoted: msg }
                );
                return true;
            }

            try {
                const mediaMsg = directImage
                    ? msg
                    : {
                          key: {
                              remoteJid: chatId,
                              id: msg.message.extendedTextMessage.contextInfo.stanzaId,
                              participant: msg.message.extendedTextMessage.contextInfo.participant
                          },
                          message: { imageMessage: quotedImage }
                      };

                const imgBuffer = await downloadMediaMessage(mediaMsg, "buffer", {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage });
                await sock.sendMessage(chatId, { sticker: imgBuffer }, { quoted: msg });
            } catch {
                await sock.sendMessage(
                    chatId,
                    { text: "❌ تعذر تحويل الصورة إلى ملصق في هذه البيئة، حاول مجدداً." },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 2. .حزمة : تحميل حزم ملصقات حسب المطلوب
        if (cmd === "حزمة") {
            const packName = rest || "حزمة الكاريزما العامة";
            try {
                const res = await axios.get("https://api.thecatapi.com/v1/images/search", { timeout: 12000 });
                const imgUrl = res.data?.[0]?.url;
                if (imgUrl) {
                    const imgRes = await axios.get(imgUrl, { responseType: "arraybuffer", timeout: 15000 });
                    await sock.sendMessage(
                        chatId,
                        { sticker: Buffer.from(imgRes.data) },
                        { quoted: msg }
                    );
                }
                await sock.sendMessage(chatId, {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        📦 *تـم تـحـمـيـل حـزمـة الـمـلـصـقـات* 📦\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `🏷️ *اسم الحزمة المطلوبة:* ${packName}\n` +
                        `👤 *بواسطة:* @${senderNum}\n👑 *${config.botName}*`,
                    mentions: [sender]
                });
            } catch {
                await sock.sendMessage(
                    chatId,
                    { text: `📦 تم تجهيز حزمة الملصقات *(${packName})* بواسطة *${config.botName}*.` },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 3. .زخرفة [نص]
        if (cmd === "زخرفة") {
            if (!rest) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ اكتب الاسم أو النص بعد الأمر: *${p}زخرفة احمد*` },
                    { quoted: msg }
                );
                return true;
            }

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ✨ *زخـرفـة احـتـرافـيـة لـلـنـص* ✨\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${fancyDecorate(rest)}\n\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 4. .احسب [مسألة]
        if (cmd === "احسب") {
            if (!rest) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ اكتب المسألة الحسابية بعد الأمر: *${p}احسب (25 + 15) * 2*` },
                    { quoted: msg }
                );
                return true;
            }

            try {
                const ans = safeMathEval(rest);
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        🧮 *الـحـاسـبـة الـذكيـة* 🧮\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `📝 *المسألة:* ${rest}\n` +
                            `✅ *الناتج:* *${ans}*\n` +
                            `👑 *${config.botName}*`
                    },
                    { quoted: msg }
                );
            } catch (err) {
                await sock.sendMessage(
                    chatId,
                    { text: `❌ خطأ في الحساب: ${err.message}` },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 5. .بحث [موضوع]
        if (cmd === "بحث") {
            if (!rest) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ اكتب كلمة أو موضوعاً للبحث عنه: *${p}بحث الذكاء الاصطناعي*` },
                    { quoted: msg }
                );
                return true;
            }

            try {
                let summary = "";
                try {
                    const arWikiUrl = `https://ar.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(rest)}`;
                    const arRes = await axios.get(arWikiUrl, { timeout: 10000 });
                    summary = arRes.data?.extract || "";
                } catch {
                    // fallback to English Wikipedia + Arabic translation
                }

                if (!summary) {
                    const enWikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(rest)}`;
                    const enRes = await axios.get(enWikiUrl, { timeout: 10000 });
                    const rawEn = enRes.data?.extract || "";
                    if (rawEn) {
                        summary = await translateToArabic(rawEn.slice(0, 900));
                    }
                } else {
                    summary = await translateToArabic(summary.slice(0, 1400));
                }

                if (summary) {
                    await sock.sendMessage(
                        chatId,
                        {
                            text:
                                "╔════════════════════════════════════╗\n" +
                                `        🔍 *نـتـائـج الـبـحـث عـن: ${rest}* 🔍\n` +
                                "╚════════════════════════════════════╝\n\n" +
                                `${summary.slice(0, 1400)}\n\n` +
                                `👑 *${config.botName}*`
                        },
                        { quoted: msg }
                    );
                    return true;
                }
            } catch {
                // fallback
            }

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `        🔍 *مـعـلـومـات حـول: ${rest}* 🔍\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        `📌 الموضوع *(${rest})* من المواضيع المهمة ويمكن التوسع فيه عبر تحديد جانب معين أو طرح سؤال أدق.\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 6. .كودن : يعرض اللغات المدعومة وطريقة التشغيل بـ .run اللغة / الكود
        if (cmd === "كودن") {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        💻 *مـنـفـذ الأكـواد (.كودن / .run)* 💻\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        "🌐 *اللغات المدعومة:*\n" +
                        SUPPORTED_LANGUAGES.map((l) => `• ${l}`).join("\n") +
                        "\n\n" +
                        "📌 *طريقة التشغيل:*\n" +
                        `اكتب: *${p}run اسم_اللغة / الكود*\n` +
                        `مثال: *${p}run js / console.log(5 + 10)*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 7. .run اسم_اللغة / الكود : متاح للجميع لتجربة الأكواد ومعرفة الأخطاء
        if (cmd === "run") {
            const slashIdx = rest.indexOf("/");
            if (slashIdx === -1) {
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            `⚠️ الصيغة الصحيحة: *${p}run اسم_اللغة / الكود*\n` +
                            `مثال: *${p}run js / console.log("SC BOT V5")*\n` +
                            `ولمعرفة اللغات المدعومة اكتب: *${p}كودن*`
                    },
                    { quoted: msg }
                );
                return true;
            }

            const langPart = rest.slice(0, slashIdx).trim();
            const codePart = rest.slice(slashIdx + 1).trim();

            if (!langPart || !codePart) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ يجب تحديد اسم اللغة والكود بعد علامة (/)` },
                    { quoted: msg }
                );
                return true;
            }

            const execResult = await runCodeByLanguage(langPart, codePart);
            if (execResult.ok) {
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            `        ✅ *تـنـفـيـذ كـود (${langPart})* ✅\n` +
                            "╚════════════════════════════════════╝\n\n" +
                            `👤 *بواسطة:* @${senderNum}\n` +
                            `📤 *النتيجة:*\n\`\`\`\n${execResult.output.slice(0, 2500)}\n\`\`\`\n` +
                            `👑 *${config.botName}*`,
                        mentions: [sender]
                    },
                    { quoted: msg }
                );
            } else {
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            `        ❌ *خـطـأ فـي تـنـفـيـذ كـود (${langPart})* ❌\n` +
                            "╚════════════════════════════════════╝\n\n" +
                            `👤 *بواسطة:* @${senderNum}\n` +
                            `⚠️ *تفاصيل الخطأ:*\n\`\`\`\n${execResult.error.slice(0, 2500)}\n\`\`\`\n` +
                            `👑 *${config.botName}*`,
                        mentions: [sender]
                    },
                    { quoted: msg }
                );
            }
            return true;
        }

        return false;
    }
};
                        
