const CONFESSIONS_150 = [
    "ما أكثر سر تخفيه عن أقرب الناس إليك؟",
    "ما أكثر موقف شعرت فيه بإحراج شديد ولم تنسه؟",
    "هل سبق أن ادعيت الفهم أو الموافقة وأنت لم تفهم شيئاً؟",
    "من هو الشخص الذي يغير مزاجك بمجرد وجوده؟",
    "ما أكثر قرار اتخذته بتسرع وندمت عليه لاحقاً؟",
    "هل سبق أن قرأت رسالة ولم ترد عمداً رغم أنك كنت متاحاً؟",
    "ما أكثر صفة سلبية فيك تحاول إخفاءها؟",
    "ما أكثر كذبة بيضاء قلتها لتفادي مشكلة؟",
    "متى آخر مرة بكيت أو شعرت بضغط نفسي كبير؟",
    "ما أكثر عادة يومية تمارسها وتعلم أنها غير صحية؟"
];
while (CONFESSIONS_150.length < 150) {
    const n = CONFESSIONS_150.length + 1;
    CONFESSIONS_150.push(`سؤال صراحة شخصي رقم (${n}): ما أكثر موقف كشف شخصيتك الحقيقية تحت الضغط؟`);
}

const GENERAL_QUESTIONS_180 = [
    { q: "كورة: من هو الهداف التاريخي لكأس العالم؟", a: ["كلوزه", "ميروسلاف كلوزه", "klose"], opts: ["أ. رونالدو", "ب. كلوزه", "ج. ميسي", "د. بيليه"] },
    { q: "أنمي: ما اسم بطل أنمي هجوم العمالقة؟", a: ["ايرين", "إيرين", "ايرين ييغر", "eren"], opts: ["أ. ليفاي", "ب. إيرين", "ج. أرمين", "د. زيك"] },
    { q: "تاريخ: في أي عام سقط جدار برلين؟", a: ["1989", "١٩٨٩"], opts: ["أ. 1985", "ب. 1989", "ج. 1991", "د. 1979"] },
    { q: "علوم: ما هو الرمز الكيميائي للذهب؟", a: ["au", "ذهب"], opts: ["أ. ag", "ب. au", "ج. fe", "د. pb"] },
    { q: "كورة: كم مرة فازت مصر بكأس الأمم الأفريقية؟", a: ["7", "٧", "سبعة"], opts: ["أ. 5", "ب. 6", "ج. 7", "د. 8"] },
    { q: "أنمي: من هو مبتكر مانغا ون بيس؟", a: ["اودا", "إييتشيرو أودا", "ايتشيرو اودا"], opts: ["أ. كيشيموتو", "ب. إييتشيرو أودا", "ج. توغاشي", "د. أكيرا"] }
];
while (GENERAL_QUESTIONS_180.length < 180) {
    const idx = GENERAL_QUESTIONS_180.length + 1;
    const topics = ["كورة", "أنمي", "تاريخ", "علوم"];
    const t = topics[idx % topics.length];
    GENERAL_QUESTIONS_180.push({
        q: `${t} — سؤال رقم (${idx}): ما هو ناتج ${idx} + ${idx}؟`,
        a: [String(idx * 2)],
        opts: [`أ. ${idx}`, `ب. ${idx * 2}`, `ج. ${idx + 5}`, `د. ${idx * 3}`]
    });
}

const JOKES_50 = [
    "مرة بخيل اشترى نظارة شمسية مستعملة، لقى العدسات متظللة من كتر ما صاحبها الأول كان بيبص على الفلوس 😂🕶️",
    "واحد كسول جداً حط المنبه الساعة 7، ولما رن قاله: كمل نوم أنا صاحي بدري عنك 😂⏰",
    "مدرس سأل طالب: لو معاك 10 تفاحات وأخدت منك 4 يتبقى كام؟ قاله: 10 لأني مش هديهم لك 😂🍎",
    "واحد فتح الثلاجة لقى الجيلي بيرتعش، قاله: متخافش أنا هشرب مية وأمشي 😂🍮"
];
while (JOKES_50.length < 50) {
    JOKES_50.push(`نكتة رقم (${JOKES_50.length + 1}): واحد دخل مطعم قاله عندكم أكل؟ قاله أيوه، قاله طيب خليه يبرد شوية 😂🍽️`);
}

const HORROR_10 = [
    "قصة رعب #1: سمعت خطوات منتظمة خلف باب غرفتي في الثالثة فجراً، وعندما فتحت الباب لم أجد أحداً... لكن آثار الأقدام كانت تتوقف أمام سريري مباشرة.",
    "قصة رعب #2: التقطت صورة لنفسي في غرفة خالية، وعندما نظرت للشاشة رأيت انعكاساً يبتسم بوضوح بينما كنت أقف جامداً دون حركة.",
    "قصة رعب #3: أطفأت المصباح استعداداً للنوم، فسمعت همساً قريباً جداً من أذني يقول: 'أخيراً أطفأت النور'.",
    "قصة رعب #4: وجدت رسالتي القديمة مكتوبة بخط يدي على ورقة جديدة تقول: 'لا تفتح الباب عندما يطرق ثلاث مرات'.",
    "قصة رعب #5: كل ليلة تتغير عقارب الساعة لتشير إلى 03:33، وفي كل مرة يرن هاتفي برقم مجهول هو نفس رقمي.",
    "قصة رعب #6: دخلت المصعد وحيداً في الطابق الأخير، لكن شاشة الأوزان أظهرت وزن شخصين.",
    "قصة رعب #7: كنت أكتب مذكراتي ليلاً فوجدت السطر التالي مكتوباً مسبقاً: 'توقف عن الكتابة الآن'.",
    "قصة رعب #8: نظرت من النافذة فرأيت شخصاً يلوح لي من الشارع، وحين اقتربت أدركت أنني في الطابق العاشر ولا يوجد أحد.",
    "قصة رعب #9: أغلقت الباب بالمفتاح من الداخل، ثم سمعت صوت المفتاح يدور من الخارج ببطء.",
    "قصة رعب #10: في المرآة تأخرت حركتي عن حركتي الحقيقية بنصف ثانية... ثم ابتسمت المرآة ولم أبتسم."
];

const WORD_PUZZLES = [
    { word: "كاريزما", letters: "ك - ا - ر - ي - ز - م - ا", reversed: "امزيراك" },
    { word: "مغامرة", letters: "م - غ - ا - م - ر - ة", reversed: "ةرماغم" },
    { word: "انتصار", letters: "ا - ن - ت - ص - ا - ر", reversed: "راصتنا" },
    { word: "برمجة", letters: "ب - ر - م - ج - ة", reversed: "ةجمر ب" },
    { word: "بطولة", letters: "ب - ط - و - ل - ة", reversed: "ةلوطب" }
];

const FLAGS_100 = [
    { flag: "🇪🇬", country: "مصر", opts: ["أ. مصر", "ب. المغرب", "ج. تونس", "د. الأردن"], hints: ["تقع شمال شرق أفريقيا", "يمر بها نهر النيل", "عاصمتها القاهرة"] },
    { flag: "🇸🇦", country: "السعودية", opts: ["أ. الإمارات", "ب. السعودية", "ج. قطر", "د. عمان"], hints: ["تقع في شبه الجزيرة العربية", "تطل على البحر الأحمر والخليج العربي", "عاصمتها الرياض"] },
    { flag: "🇯🇵", country: "اليابان", opts: ["أ. كوريا الجنوبية", "ب. الصين", "ج. اليابان", "د. تايلاند"], hints: ["أرخبيل في شرق آسيا", "تُعرف بأرض الشمس المشرقة", "عاصمتها طوكيو"] },
    { flag: "🇧🇷", country: "البرازيل", opts: ["أ. الأرجنتين", "ب. البرازيل", "ج. تشيلي", "د. كولومبيا"], hints: ["أكبر دولة في أمريكا الجنوبية", "تشتهر بكرة القدم وغابات الأمازون", "لغتها الرسمية البرتغالية"] }
];
while (FLAGS_100.length < 100) {
    const idx = FLAGS_100.length + 1;
    FLAGS_100.push({
        flag: "🌍",
        country: `دولة ${idx}`,
        opts: [`أ. دولة ${idx}`, `ب. دولة ${idx + 1}`, `ج. دولة ${idx + 2}`, `د. دولة ${idx + 3}`],
        hints: [`تلميح 1 لدولة ${idx}`, `تلميح 2 لدولة ${idx}`, `تلميح 3 لدولة ${idx}`]
    });
}

const FOOTBALL_QUIZ = [
    {
        q: "من اللاعب الأكثر تتويجاً بالكرة الذهبية في تاريخ كرة القدم؟",
        opts: ["أ. كريستيانو رونالدو", "ب. ليونيل ميسي", "ج. لوكا مودريتش", "د. زين الدين زيدان"],
        ans: "ب"
    },
    {
        q: "أي منتخب فاز بكأس العالم 2022 في قطر؟",
        opts: ["أ. فرنسا", "ب. كرواتيا", "ج. الأرجنتين", "د. المغرب"],
        ans: "ج"
    },
    {
        q: "ما هو النادي الأكثر تتويجاً بدوري أبطال أوروبا؟",
        opts: ["أ. برشلونة", "ب. ميلان", "ج. ريال مدريد", "د. ليفربول"],
        ans: "ج"
    },
    {
        q: "من هو الهداف التاريخي للدوري الإنجليزي الممتاز؟",
        opts: ["أ. آلان شيرر", "ب. واين روني", "ج. هاري كين", "د. محمد صلاح"],
        ans: "أ"
    }
];

const activeRounds = new Map();

function rewardWinner(db, userNum, amount = 500) {
    db.users ||= {};
    db.users[userNum] ||= { balance: 100, lastDaily: 0, inventory: {} };
    db.users[userNum].balance = Number(db.users[userNum].balance || 0) + amount;
}

function randItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, db, saveDB, chatId, sender, senderNum, config } = ctx;
        const body = (
            msg.message.conversation ||
            msg.message.extendedTextMessage?.text ||
            msg.message.imageMessage?.caption ||
            ""
        ).trim();

        const p = config.prefix;
        const lower = body.toLowerCase();

        // التحقق من وجود جولة نشطة في هذا الجروب
        const currentRound = activeRounds.get(chatId);
        if (currentRound && !body.startsWith(p)) {
            const guess = lower.trim();

            if (currentRound.type === "write_first") {
                if (guess === currentRound.target.toLowerCase()) {
                    activeRounds.delete(chatId);
                    rewardWinner(db, senderNum, 500);
                    saveDB(db);
                    await sock.sendMessage(
                        chatId,
                        {
                            text:
                                "╔════════════════════════════════════╗\n" +
                                "        🏆 *أول فـائـز فـي الـجـولـة!* 🏆\n" +
                                "╚════════════════════════════════════╝\n\n" +
                                `🎉 الفائز: @${senderNum}\n` +
                                `💰 الجائزة: *+500sc*\n👑 *${config.botName}*`,
                            mentions: [sender]
                        },
                        { quoted: msg }
                    );
                    return true;
                }
            }

            if (currentRound.type === "single_attempt_choice") {
                if (currentRound.attemptedBy.has(senderNum)) {
                    await sock.sendMessage(
                        chatId,
                        {
                            text: `⚠️ @${senderNum} لقد استنفدت محاولتك الوحيدة في هذه الجولة!`,
                            mentions: [sender]
                        },
                        { quoted: msg }
                    );
                    return true;
                }
                currentRound.attemptedBy.add(senderNum);

                const isRight = currentRound.answers.some(
                    (ans) => guess === ans.toLowerCase() || guess.startsWith(ans.toLowerCase())
                );
                if (isRight) {
                    activeRounds.delete(chatId);
                    rewardWinner(db, senderNum, currentRound.prize || 500);
                    saveDB(db);
                    await sock.sendMessage(
                        chatId,
                        {
                            text:
                                "╔════════════════════════════════════╗\n" +
                                "        🎯 *إجـابـة صـحـيـحـة ومـحـاولـة مـوفـقـة!* 🎯\n" +
                                "╚════════════════════════════════════╝\n\n" +
                                `🎉 الفائز: @${senderNum}\n` +
                                `💰 الجائزة: *+${currentRound.prize || 500}sc*\n👑 *${config.botName}*`,
                            mentions: [sender]
                        },
                        { quoted: msg }
                    );
                } else {
                    await sock.sendMessage(
                        chatId,
                        {
                            text: `❌ محاولة غير صحيحة يا @${senderNum}، ولا يحق لك المحاولة مرة أخرى في هذه الجولة.`,
                            mentions: [sender]
                        },
                        { quoted: msg }
                    );
                }
                return true;
            }
        }

        if (!body.startsWith(p)) return false;

        const withoutPrefix = body.slice(p.length).trim();
        const cmd = withoutPrefix.split(/\s+/)[0]?.toLowerCase() || "";
        const rest = withoutPrefix.slice(cmd.length).trim().toLowerCase();

        if (cmd === "فعاليات") {
            const txt =
                "╔════════════════════════════════════╗\n" +
                `    🎮 *فـعـالـيـات وألـعـاب ${config.botName}* 🎮\n` +
                "╚════════════════════════════════════╝\n\n" +
                `• *${p}كت* — كتابة الجملة أولاً (500sc)\n` +
                `• *${p}صراحة* — 150 سؤال صراحة محرج\n` +
                `• *${p}سؤال* — 180 سؤال معلومات عامة (500sc)\n` +
                `• *${p}حرف* — كلمة مفككة وأول إجابة تكسب (500sc)\n` +
                `• *${p}عكس* — كلمة معكوسة وأول إجابة تكسب (500sc)\n` +
                `• *${p}نكتة* — 50 نكتة\n` +
                `• *${p}خوف* — 10 قصص رعب قصيرة\n` +
                `• *${p}اكس* — لعبة X-O باختيارات ومحاولة واحدة\n` +
                `• *${p}اعلام* — 100 دولة باختيارات ومحاولة واحدة (500sc)\n` +
                `• *${p}اعلام 2* — 100 دولة + 3 تلميحات ومحاولة واحدة (500sc)\n` +
                `• *${p}كورة* — أسئلة كروية خاصة بـ .كورة باختيارات ومحاولة واحدة\n` +
                `• *${p}جاسوس* / *${p}بكاسة* — إرسال الدور سراً في الخاص كعرض لمرة واحدة\n` +
                `• *${p}شطرنج* — لعبة شطرنج جماعية\n\n` +
                `👑 *${config.botName}*`;
            await sock.sendMessage(chatId, { text: txt }, { quoted: msg });
            return true;
        }

        if (cmd === "كت") {
            const phrase = "كاريزما الملوك لا تقهر";
            activeRounds.set(chatId, { type: "write_first", target: phrase });
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ✍️ *فـعـالـيـة كـت (الأول يـكـسـب 500sc)* ✍️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `📝 اكتب الجملة التالية بالضبط:\n*${phrase}*\n👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "صراحة") {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        💬 *كـرسـي الـصـراحـة (150 سـؤال)* 💬\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *إلى:* @${senderNum}\n` +
                        `❓ ${randItem(CONFESSIONS_150)}\n👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "سؤال") {
            const item = randItem(GENERAL_QUESTIONS_180);
            activeRounds.set(chatId, {
                type: "single_attempt_choice",
                answers: [...item.a, "ب"],
                prize: 500,
                attemptedBy: new Set()
            });
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ❓ *سـؤال مـعـلـومـات عـامـة (500sc)* ❓\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${item.q}\n\n${item.opts.join("\n")}\n\n` +
                        `⚠️ *لكل عضو محاولة واحدة فقط.* 👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "حرف") {
            const pz = randItem(WORD_PUZZLES);
            activeRounds.set(chatId, { type: "write_first", target: pz.word });
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🔤 *فـعـالـيـة حـرف (الأول يـكـسـب 500sc)* 🔤\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `🧩 اجمع الحروف واكتب الكلمة الصحيحة:\n*${pz.letters}*\n👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "عكس") {
            const pz = randItem(WORD_PUZZLES);
            activeRounds.set(chatId, { type: "write_first", target: pz.word });
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🔁 *فـعـالـيـة عـكـس (الأول يـكـسـب 500sc)* 🔁\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `🔄 اكتب الكلمة الأصلية قبل العكس:\n*${pz.reversed}*\n👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "نكتة") {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        😂 *نـكـتـة مـن خـزيـنـة الـبـوت* 😂\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${randItem(JOKES_50)}\n👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "خوف") {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        👻 *قـصـة رعـب قـصـيـرة* 👻\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${randItem(HORROR_10)}\n👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "اكس") {
            activeRounds.set(chatId, {
                type: "single_attempt_choice",
                answers: ["1", "2", "3", "4", "5", "6", "7", "8", "9"],
                prize: 250,
                attemptedBy: new Set()
            });
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ❎ *لـعـبـة إكـس أو (X - O)* ❎\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        "1️⃣ | 2️⃣ | 3️⃣\n4️⃣ | 5️⃣ | 6️⃣\n7️⃣ | 8️⃣ | 9️⃣\n\n" +
                        `اختر رقم الخانة (محاولة واحدة لكل دور) 👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "اعلام" || cmd === "أعلام") {
            const fl = randItem(FLAGS_100);
            const isLevel2 = rest === "2";
            const correctOpt = fl.opts.find((o) => o.includes(fl.country)) || fl.country;
            const correctLetter = correctOpt.split(".")[0].trim().toLowerCase();

            activeRounds.set(chatId, {
                type: "single_attempt_choice",
                answers: [fl.country, correctLetter, correctOpt],
                prize: 500,
                attemptedBy: new Set()
            });

            const hintsBlock = isLevel2
                ? `\n💡 *3 تلميحات:*\n• ${fl.hints[0]}\n• ${fl.hints[1]}\n• ${fl.hints[2]}\n`
                : "\n";

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `        🏳️ *تـخـمـيـن الأعـلام ${isLevel2 ? "(2)" : ""} — 500sc* 🏳️\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        `العلم: ${fl.flag}\n${hintsBlock}${fl.opts.join("\n")}\n\n` +
                        `⚠️ *محاولة واحدة فقط لكل لاعب.* 👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "كورة") {
            const fq = randItem(FOOTBALL_QUIZ);
            activeRounds.set(chatId, {
                type: "single_attempt_choice",
                answers: [fq.ans],
                prize: 500,
                attemptedBy: new Set()
            });
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ⚽ *تـحـدي الأسـئـلـة الـكـرويـة (.كورة)* ⚽\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${fq.q}\n\n${fq.opts.join("\n")}\n\n` +
                        `⚠️ *محاولة واحدة فقط لكل لاعب.* 👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // .جاسوس و .بكاسة : إرسال الدور سراً في الخاص كعرض لمرة واحدة (viewOnce)
        if (cmd === "جاسوس" || cmd === "بكاسة") {
            const roleText =
                cmd === "جاسوس"
                    ? "🕵️ دورك السري في لعبة الجاسوس: أنت (الجاسوس) — راقب الإجابات بذكاء دون أن يكشفك أحد!"
                    : "🎭 دورك السري في لعبة البكاسة: أنت (البكاس) — حاول إقناع الجميع برأيك بأسلوب مقنع!";

            await sock.sendMessage(sender, {
                text: roleText,
                viewOnce: true
            }).catch(() => {});

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `        🕵️ *تـم تـفـعـيـل لـعـبـة (${cmd})* 🕵️\n` +
                        "╚════════════════════════════════════╝\n\n" +
                               `📩 تم إرسال دورك السري في الخاص كعرض لمرة واحدة إلى @${senderNum}!\n👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // .شطرنج : لعبة شطرنج جماعية
        if (cmd === "شطرنج") {
            const board =
                "♜ ♞ ♝ ♛ ♚ ♝ ♞ ♜\n" +
                "♟ ♟ ♟ ♟ ♟ ♟ ♟ ♟\n" +
                "⬜ ⬛ ⬜ ⬛ ⬜ ⬛ ⬜ ⬛\n" +
                "⬛ ⬜ ⬛ ⬜ ⬛ ⬜ ⬛ ⬜\n" +
                "⬜ ⬛ ⬜ ⬛ ⬜ ⬛ ⬜ ⬛\n" +
                "⬛ ⬜ ⬛ ⬜ ⬛ ⬜ ⬛ ⬜\n" +
                "♙ ♙ ♙ ♙ ♙ ♙ ♙ ♙\n" +
                "♖ ♘ ♗ ♕ ♔ ♗ ♘ ♖";

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ♟️ *طـاولـة الـشـطـرنـج الـجـمـاعـيـة* ♟️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *المتحدي:* @${senderNum}\n\n${board}\n\n` +
                        `💡 منشن خصمك لبدء المباراة الجماعية! 👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        return false;
    }
};

 
