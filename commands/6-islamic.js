const axios = require("axios");

const ADHKAR_BANK = [
    "سبحان الله وبحمده، سبحان الله العظيم 🌿✨",
    "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير 🕌🤍",
    "أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه 🤲📿",
    "اللهم صل وسلم وبارك على سيدنا محمد وعلى آله وصحبه أجمعين 🌸✨",
    "لا حول ولا قوة إلا بالله العلي العظيم 💫🌿",
    "حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم 🕊️✨",
    "سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر 📿🌙",
    "رضيت بالله رباً، وبالإسلام ديناً، وبمحمد صلى الله عليه وسلم نبياً ورسولاً 💚✨"
];

const DUAA_BANK = [
    "اللهم إنا نسألك العفو والعافية في الدنيا والآخرة 🤲✨",
    "ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار 🕌🤍",
    "اللهم اشرح صدورنا ويسّر أمورنا واكتب لنا الخير حيث كان 🌿💫",
    "اللهم اغفر لنا ولوالدينا وللمؤمنين والمؤمنات الأحياء منهم والأموات 🤲🌸",
    "اللهم ارزقنا علماً نافعاً ورزقاً طيباً وعملاً متقبلاً 📖✨",
    "يا حي يا قيوم برحمتك نستغيث أصلح لنا شأننا كله 🕊️🤍"
];

const SURAHS_MAP = {
    الفاتحة: 1,
    البقرة: 2,
    "آل عمران": 3,
    النساء: 4,
    المائدة: 5,
    الأنعام: 6,
    الأعراف: 7,
    الأنفال: 8,
    التوبة: 9,
    يونس: 10,
    هود: 11,
    يوسف: 12,
    الرعد: 13,
    إبراهيم: 14,
    الحجر: 15,
    النحل: 16,
    الإسراء: 17,
    الكهف: 18,
    مريم: 19,
    طه: 20,
    الأنبياء: 21,
    الحج: 22,
    المؤمنون: 23,
    النور: 24,
    الفرقان: 25,
    الشعراء: 26,
    النمل: 27,
    القصص: 28,
    العنكبوت: 29,
    الروم: 30,
    لقمان: 31,
    السجدة: 32,
    الأحزاب: 33,
    سبأ: 34,
    فاطر: 35,
    يس: 36,
    الصافات: 37,
    ص: 38,
    الزمر: 39,
    غافر: 40,
    فصلت: 41,
    الشورى: 42,
    الزخرف: 43,
    الدخان: 44,
    الجاثية: 45,
    الأحقاف: 46,
    محمد: 47,
    الفتح: 48,
    الحجرات: 49,
    ق: 50,
    الذاريات: 51,
    الطور: 52,
    النجم: 53,
    القمر: 54,
    الرحمن: 55,
    الواقعة: 56,
    الحديد: 57,
    المجادلة: 58,
    الحشر: 59,
    الممتحنة: 60,
    الصف: 61,
    الجمعة: 62,
    المنافقون: 63,
    التغابن: 64,
    الطلاق: 65,
    التحريم: 66,
    الملك: 67,
    القلم: 68,
    الحاقة: 69,
    المعارج: 70,
    نوح: 71,
    الجن: 72,
    المزمل: 73,
    المدثر: 74,
    القيامة: 75,
    الإنسان: 76,
    المرسلات: 77,
    النبأ: 78,
    النازعات: 79,
    عبس: 80,
    التكوير: 81,
    الانفطار: 82,
    المطففين: 83,
    الانشقاق: 84,
    البروج: 85,
    الطارق: 86,
    الأعلى: 87,
    الغاشية: 88,
    الفجر: 89,
    البلد: 90,
    الشمس: 91,
    الليل: 92,
    الضحى: 93,
    الشرح: 94,
    التين: 95,
    العلق: 96,
    القدر: 97,
    البينة: 98,
    الزلزلة: 99,
    العاديات: 100,
    القارعة: 101,
    التكاثر: 102,
    العصر: 103,
    الهمزة: 104,
    الفيل: 105,
    قريش: 106,
    الماعون: 107,
    الكوثر: 108,
    الكافرون: 109,
    النصر: 110,
    المسد: 111,
    الإخلاص: 112,
    الفلق: 113,
    الناس: 114
};

function randItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, db, saveDB, chatId, isGroup, config } = ctx;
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

        // 1. .ايه : جلب آية عشوائية من API القرآن الكريم
        if (cmd === "ايه" || cmd === "آية") {
            const randomAyahNum = Math.floor(Math.random() * 6236) + 1;
            try {
                const res = await axios.get(`https://api.alquran.cloud/v1/ayah/${randomAyahNum}/ar.asad`, {
                    timeout: 10000
                });
                const ayahData = res.data?.data;
                const text = ayahData?.text || "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ";
                const surahName = ayahData?.surah?.name || "القرآن الكريم";
                const numInSurah = ayahData?.numberInSurah || "";

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        📖 *آيـة قـرآنـيـة مـبـاركـة* 📖\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `﴿ ${text} ﴾\n\n` +
                            `📘 *السورة:* ${surahName} (${numInSurah})\n` +
                            `👑 *${config.botName}*`
                    },
                    { quoted: msg }
                );
            } catch {
                await sock.sendMessage(
                    chatId,
                    { text: "⚠️ تعذر الاتصال بمصدر الآيات حالياً، حاول مرة أخرى بعد لحظات." },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 2. .حديث : جلب حديث عشوائي من مصدر مفتوح
        if (cmd === "حديث") {
            try {
                const randomId = Math.floor(Math.random() * 120) + 1;
                const res = await axios.get(
                    `https://hadithapi.com/public/api/hadiths?apiKey=$2y$10$demo&paginate=1&page=${randomId}`,
                    { timeout: 8000 }
                );
                const hadithObj = res.data?.hadiths?.data?.[0];
                const hadithText =
                    hadithObj?.hadithArabic ||
                    "عن أبي هريرة رضي الله عنه قال: قال رسول الله ﷺ: «الكلمة الطيبة صدقة» (متفق عليه).";

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        📜 *حـديـث نـبـوي شـريـف* 📜\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `${hadithText}\n\n` +
                            `👑 *${config.botName}*`
                    },
                    { quoted: msg }
                );
            } catch {
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        📜 *حـديـث نـبـوي شـريـف* 📜\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            "قال رسول الله ﷺ: «تبسمك في وجه أخيك لك صدقة».\n\n" +
                            `👑 *${config.botName}*`
                    },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 3. .اذكار
        if (cmd === "اذكار" || cmd === "أذكار") {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        📿 *أذكـار الـمـسـلـم الـيـومـيـة* 📿\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${randItem(ADHKAR_BANK)}\n\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 4. .صلوات : تفعيل إرسال الصلاة على النبي كل ساعة على الجروب المفعّل عليه
        if (cmd === "صلوات") {
            if (!isGroup) {
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "✨ *اللهم صل وسلم وبارك على سيدنا محمد صلى الله عليه وسلم* ✨\n" +
                            `(يعمل التذكير التلقائي كل ساعة داخل الجروبات عند كتابة ${p}صلوات)`
                    },
                    { quoted: msg }
                );
                return true;
            }

            db.groups[chatId] ||= {};
            const turnOff = rest === "ايقاف" || rest === "إيقاف";
            db.groups[chatId].prayersHourly = !turnOff;
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `        🕌 *${turnOff ? "تـم إيـقـاف تـذكـيـر الـصـلـوات" : "تـم تـفـعـيـل صـلـوات كـل سـاعـة"}* 🕌\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        "✨ *اللهم صل وسلم وبارك على سيدنا محمد صلى الله عليه وسلم* ✨\n\n" +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 5. .قران : يوجه لكتابة .سورة واسم السورة
        if (cmd === "قران" || cmd === "قرآن") {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🕋 *الـقـرآن الـكـريـم* 🕋\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `📖 لعرض أي سورة كاملة اكتب:\n*${p}سورة اسم السورة*\n` +
                        `مثال: *${p}سورة الكهف* أو *${p}سورة البقرة*\n\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 6. .سورة [اسم السورة] : جلب السورة كاملة من API القرآن الكريم
        if (cmd === "سورة") {
            const cleanSurah = rest.replace(/^سورة\s+/i, "").trim();
            const surahNum = SURAHS_MAP[cleanSurah] || parseInt(cleanSurah, 10);

            if (!surahNum || surahNum < 1 || surahNum > 114) {
                await sock.sendMessage(
                    chatId,
                    {
                        text: `⚠️ اكتب اسم السورة بشكل صحيح، مثال: *${p}سورة الفاتحة* أو *${p}سورة البقرة*`
                    },
                    { quoted: msg }
                );
                return true;
            }

            try {
                const res = await axios.get(`https://api.alquran.cloud/v1/surah/${surahNum}/quran-simple`, {
                    timeout: 15000
                });
                const surahData = res.data?.data;
                const ayahsText = (surahData?.ayahs || [])
                    .map((a) => `${a.text} ﴿${a.numberInSurah}﴾`)
                    .join(" ");

                const header =
                    "╔════════════════════════════════════╗\n" +
                    `        📘 *${surahData?.name || cleanSurah}* 📘\n` +
                    "╚════════════════════════════════════╝\n\n";

                const chunkSize = 3600;
                for (let i = 0; i < ayahsText.length; i += chunkSize) {
                    const part = ayahsText.slice(i, i + chunkSize);
                    await sock.sendMessage(
                        chatId,
                        { text: (i === 0 ? header : "") + part },
                        { quoted: i === 0 ? msg : undefined }
                    );
                }
            } catch {
                await sock.sendMessage(
                    chatId,
                    { text: "⚠️ تعذر تحميل السورة حالياً، تأكد من الاتصال بالإنترنت وحاول مجدداً." },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 7. .اذان
        if (cmd === "اذان" || cmd === "أذان") {
            const adhanText =
                "الله أكبر الله أكبر\n" +
                "الله أكبر الله أكبر\n" +
                "أشهد أن لا إله إلا الله\n" +
                "أشهد أن لا إله إلا الله\n" +
                "أشهد أن محمداً رسول الله\n" +
                "أشهد أن محمداً رسول الله\n" +
                "حي على الصلاة.. حي على الصلاة\n" +
                "حي على الفلاح.. حي على الفلاح\n" +
                "الله أكبر الله أكبر\n" +
                "لا إله إلا الله";

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🌙 *نـداء الأذان الـمـبـارك* 🌙\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${adhanText}\n\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 8. .دعاء
        if (cmd === "دعاء") {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🤲 *دعـاء مـسـتـجـاب بـإذن الله* 🤲\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${randItem(DUAA_BANK)}\n\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        return false;
    }
};
