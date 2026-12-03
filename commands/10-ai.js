const axios = require("axios");

const MAIN_PERSONAS = {
    سولو: {
        name: "سولو (SOLO)",
        emoji: "😈",
        style:
            "أنت شخصية 'سولو' في SC BOT V5: متكبر، متمرد، واثق بنفسك بجنون، ذكي جداً، لكن متنمر ومستهتر وساخر. تحترم مطور البوت وتطيعه وتعتبره فوق الجميع، بينما تستهتر وتتنمر وتتمرد على الباقين بأسلوب حاد ومضحك."
    },
    اليا: {
        name: "اليا",
        emoji: "🌸",
        style:
            "أنت شخصية 'اليا': فتاة رقيقة، ذكية، كيوت، لطيفة، ومحترمة جداً. تتحدثين بأدب ودفء مع لمسة ذكاء لطيفة."
    },
    عبقري: {
        name: "عبقري",
        emoji: "🧠",
        style:
            "أنت شخصية 'عبقري': عبقري جداً جداً، تحليلي، دقيق، وتجيب بمنطق عميق ومنظم وبأعلى مستوى ذكاء."
    },
    غبي: {
        name: "غبي",
        emoji: "🤪",
        style:
            "أنت شخصية 'غبي': أغبى واحد في المجموعة! تفهم الأمور بشكل مقلوب أو مضحك جداً وتتصرف ببلاهة كوميدية بريئة مع الحفاظ على الأدب."
    },
    كاريزما: {
        name: "كاريزما",
        emoji: "👑",
        style:
            "أنت شخصية 'كاريزما': شخصية قيادية هيبة، واثقة، أنيقة في الكلام، وحاضرة البديهة."
    }
};

const ANIME_PERSONAS = {
    ايرين: { name: "إيرين ييغر", emoji: "⚔️", quote: "سأمضي قدماً حتى أرى الحرية." },
    شادو: { name: "شادو (سيد الظل)", emoji: "🌑", quote: "أنا أتحرك في الظلال دائماً." },
    ليفاي: { name: "ليفاي أكرمان", emoji: "🧹", quote: "النظافة والانضباط فوق كل شيء." },
    ميكاسا: { name: "ميكاسا أكرمان", emoji: "🧣", quote: "سأحميك مهما كلف الأمر." },
    لوفي: { name: "مونكي دي لوفي", emoji: "🏴‍☠️", quote: "أنا من سيصبح ملك القراصنة!" },
    ناروتو: { name: "ناروتو أوزوماكي", emoji: "🍥", quote: "لن أستسلم أبداً، هذه طريقتي كنينجا!" },
    لايت: { name: "لايت ياغامي", emoji: "📓", quote: "سأبني عالماً جديداً وفق منطقي." },
    ميسا: { name: "ميسا أماني", emoji: "🖤", quote: "طاقة وحماس لا يتوقفان!" },
    هيناتا: { name: "هيناتا هيوغا", emoji: "🪻", quote: "سأبذل أقصى ما لدي بهدوء وشجاعة." },
    فيجيتا: { name: "فيجيتا", emoji: "👑", quote: "كبرياء أمير السايان لا ينكسر." },
    ايتاشي: { name: "إيتاشي أوتشيها", emoji: "🦅", quote: "الحقيقة أحياناً أعمق مما تراه العين." },
    مادارا: { name: "مادارا أوتشيها", emoji: "🔥", quote: "قوة الأوتشيها تتجاوز حدود الخيال." },
    اسكانور: { name: "إسكانور", emoji: "☀️", quote: "في منتصف النهار، لا أحد يعلو فوقي." },
    سيتاما: { name: "سايتاما", emoji: "👊", quote: "بلكمة واحدة... الأمر ينتهي فوراً." },
    ال: { name: "إل (L)", emoji: "🍰", quote: "احتمال كوني مخطئاً ضئيل جداً... حوالي 5%." }
};

function getQuotedText(msg) {
    const ctxInfo = msg.message?.extendedTextMessage?.contextInfo;
    const quotedMsg = ctxInfo?.quotedMessage;
    if (!quotedMsg) return "";
    return (
        quotedMsg.conversation ||
        quotedMsg.extendedTextMessage?.text ||
        quotedMsg.imageMessage?.caption ||
        quotedMsg.videoMessage?.caption ||
        (quotedMsg.imageMessage ? "[صورة مرفقة]" : "") ||
        (quotedMsg.videoMessage ? "[فيديو مرفق]" : "") ||
        (quotedMsg.audioMessage ? "[مقطع صوتي]" : "") ||
        (quotedMsg.stickerMessage ? "[ملصق]" : "") ||
        ""
    ).trim();
}

function pushMemory(db, scopeId, speaker, text) {
    db.aiMemory ||= [];
    db.aiMemory.push({
        scopeId,
        speaker,
        text: String(text).slice(0, 500),
        at: Date.now()
    });
    if (db.aiMemory.length > 120) {
        db.aiMemory = db.aiMemory.slice(-120);
    }
}

function getRecentMemory(db, scopeId, limit = 8) {
    return (db.aiMemory || [])
        .filter((m) => m.scopeId === scopeId)
        .slice(-limit)
        .map((m) => `${m.speaker}: ${m.text}`)
        .join("\n");
}

async function generateSmartReply({ prompt, personaTitle, personaInstruction, memoryText, isOwner, quotedText }) {
    const apiUrl = process.env.AI_API_URL || "";
    const apiKey = process.env.AI_API_KEY || "";

    const combinedInput = quotedText
        ? `الرسالة المردود عليها:\n"${quotedText}"\n\nالطلب الحالي:\n"${prompt}"`
        : prompt;

    if (apiUrl && apiKey) {
        try {
            const res = await axios.post(
                apiUrl,
                {
                    persona: personaTitle,
                    instruction: personaInstruction,
                    isOwner,
                    memory: memoryText,
                    message: combinedInput
                },
                {
                    headers: { Authorization: `Bearer ${apiKey}` },
                    timeout: 12000
                }
            );
            const text = res.data?.reply || res.data?.text || res.data?.content;
            if (text && typeof text === "string") return text.trim();
        } catch {
            // fallback ذكي محلي
        }
    }

    const lower = combinedInput.toLowerCase();
    const qPart = quotedText ? `وبالنسبة للرسالة المردود عليها (${quotedText.slice(0, 90)})` : "";

    if (personaTitle.includes("سولو")) {
        if (isOwner) {
            return `أهلاً بمطوري العظيم على راسي من فوق 👑🔥. ${qPart ? qPart + "، " : ""}بخصوص كلامك (${prompt.slice(0, 110)}): أمري يا كبير، أنا تحت طوعك في أي لحظة، أما غيرك فخليهم يتفرجوا على الهيبة بس 😎⚡`;
        }
        return `إنت جاي تكلم سولو ومفكر نفسك هتاخد إجابة عادية؟ 😂😏 ${qPart ? qPart + "، " : ""}بصراحة كلامك (${prompt.slice(0, 90)}) محتاج مراجعة عقلية شوية، بس يلا هسلكلك المرة دي عشان مزاجي رايق ومستهتر 😎🔥`;
    }

    if (personaTitle.includes("اليا")) {
        return `أهلاً بك يا لطيف 🌸✨ ${qPart ? qPart + "، " : ""}فهمت قصدك كويس جداً بخصوص (${prompt.slice(0, 110)}). رأيي إن الموضوع جميل جداً ولو ركزنا فيه خطوة بخطوة هنوصل لأحلى نتيجة بكل هدوء ولطف 💖🌷`;
    }

    if (personaTitle.includes("عبقري")) {
        return `تحليل دقيق للمعطيات 🧠⚡ ${qPart ? qPart + "، " : ""}عند فحص عبارة (${prompt.slice(0, 110)}) نجد أن جوهر المسألة يعتمد على السبب والنتيجة والتسلسل المنطقي؛ والحل الأمثل يبدأ بتحديد الهدف الأساسي ثم اختيار المسار الأقل مخاطرة والأعلى كفاءة.`;
    }

    if (personaTitle.includes("غبي")) {
        return `ثانية واحدة... أنا حسبتها طلعت بطيخة بالجبنة 🤪🍉 ${qPart ? qPart + "، " : ""}يعني لما تقول (${prompt.slice(0, 90)}) أنا فهمت إننا هنطير على القمر بس نسينا المفتاح في جيب البنطلون 😂🤡`;
    }

    const animeEntry = Object.values(ANIME_PERSONAS).find((a) => personaTitle.includes(a.name));
    if (animeEntry) {
        return `${animeEntry.quote}\n\n${qPart ? qPart + "، " : ""}رداً على (${prompt.slice(0, 100)}): أرى الموقف من زاويتي الخاصة، والقرار الحقيقي يظهر وقت الاختبار الحقيقي ${animeEntry.emoji}`;
    }

    if (lower.includes("شرح") || lower.includes("اشرح")) {
        return `شرح مبسط ومنظم 👑✨ ${qPart ? qPart + "، " : ""}الموضوع (${prompt.slice(0, 100)}) يتلخص في الفكرة الأساسية أولاً ثم التطبيق العملي خطوة بخطوة لتفادي أي تعقيد.`;
    }

    return `تم استيعاب رسالتك بنجاح ${qPart ? "مع الرسالة المردود عليها " : ""}✨ بخصوص (${prompt.slice(0, 110)}): الإجابة الأفضل هي التعامل بذكاء وهدوء وتنفيذ الخطوة المناسبة في وقتها 👑🔥`;
}

let discussionInterval = null;
let openChatInterval = null;

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, db, saveDB, chatId, sender, senderNum, isOwner, config } = ctx;
        const body = (
            msg.message.conversation ||
            msg.message.extendedTextMessage?.text ||
            msg.message.imageMessage?.caption ||
            ""
        ).trim();

        if (!body) return false;
        const p = config.prefix;
        const lower = body.toLowerCase();
        const quotedText = getQuotedText(msg);

        // تحكم المطور فقط: .ذكاء تفعيل / .ذكاء اطفاء
        if (lower === `${p}ذكاء تفعيل` || lower === `${p}ذكاء تشغيل`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ هذا الأمر مخصص للمطور فقط في *${config.botName}*.` },
                    { quoted: msg }
                );
                return true;
            }
            db.aiEnabled = true;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "    🧠 *تـم تـفـعـيـل الـذكـاء الاصـطـنـاعـي* 🧠\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        "✅ أصبح بإمكان الأعضاء الآن استخدام شخصيات الذكاء الاصطناعي بحرية.\n" +
                        "💡 *الشخصيات الرئيسية:* `.سولو` • `.اليا` • `.عبقري` • `.غبي` • `.كاريزما`\n" +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (lower === `${p}ذكاء اطفاء` || lower === `${p}ذكاء ايقاف`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ هذا الأمر مخصص للمطور فقط في *${config.botName}*.` },
                    { quoted: msg }
                );
                return true;
            }
            db.aiEnabled = false;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "    💤 *تـم إطـفـاء الـذكـاء الاصـطـنـاعـي* 💤\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        "🛑 تم إيقاف الردود التفاعلية لشخصيات الذكاء الاصطناعي حتى يتم تفعيلها مجدداً.\n" +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // أمر المطور فقط: .ذكاء ناقش و .ذكاء ناقش توقف
        if (lower === `${p}ذكاء ناقش`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *.ذكاء ناقش* مخصص للمطور فقط في *${config.botName}*.` },
                    { quoted: msg }
                );
                return true;
            }
            db.aiDiscussion = true;
            saveDB(db);

            if (discussionInterval) clearInterval(discussionInterval);
            const animeKeys = Object.keys(ANIME_PERSONAS);
            let turn = 0;

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "    🎭 *بـدء نـقـاش شـخـصـيـات الأنـمـي* 🎭\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        "🔥 بدأت شخصيات الأنمي الـ 15 النقاش والرد على بعضها في هذه المحادثة!\n" +
                        `🛑 لإيقاف النقاش اكتب: *${p}ذكاء ناقش توقف*\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );

            discussionInterval = setInterval(async () => {
                const freshDB = ctx.db;
                if (!freshDB.aiDiscussion || !freshDB.aiEnabled) {
                    clearInterval(discussionInterval);
                    discussionInterval = null;
                    return;
                }
                const aKey = animeKeys[turn % animeKeys.length];
                const bKey = animeKeys[(turn + 1) % animeKeys.length];
                turn += 1;

                const personaA = ANIME_PERSONAS[aKey];
                const personaB = ANIME_PERSONAS[bKey];
                const mem = getRecentMemory(freshDB, chatId, 6);

                const replyText = await generateSmartReply({
                    prompt: `ردّ كشخصية ${personaA.name} على وجهة نظر ${personaB.name} في نقاش الأنمي والقوة والذكاء.`,
                    personaTitle: `${personaA.name} ${personaA.emoji}`,
                    personaInstruction: `أنت ${personaA.name} (${personaA.quote}) وتناقش ${personaB.name} بأسلوب شخصيتك.`,
                    memoryText: mem,
                    isOwner: true,
                    quotedText: ""
                });

                pushMemory(freshDB, chatId, personaA.name, replyText);
                saveDB(freshDB);

                await sock.sendMessage(chatId, {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `    ${personaA.emoji} *نـقـاش: ${personaA.name} ➜ ${personaB.name}* ${personaB.emoji}\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        `${replyText}\n\n` +
                        `👑 *${config.botName}*`
                }).catch(() => {});
            }, 25000);

            return true;
        }

        if (lower === `${p}ذكاء ناقش توقف`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *.ذكاء ناقش توقف* مخصص للمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }
            db.aiDiscussion = false;
            saveDB(db);
            if (discussionInterval) {
                clearInterval(discussionInterval);
                discussionInterval = null;
            }
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "    🛑 *تـم إيـقـاف نـقـاش شـخـصـيـات الأنـمـي* 🛑\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `✅ تم إيقاف جلسة النقاش بنجاح.\n👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // أمر المطور فقط: .Ai open و .Ai sleep (محادثة الشخصيات الـ 5 الرئيسية مع بعضها)
        if (lower === `${p.toLowerCase()}ai open` || body === `${p}Ai open`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *.Ai open* مخصص للمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }
            db.aiOpenChat = true;
            saveDB(db);

            if (openChatInterval) clearInterval(openChatInterval);
            const mainKeys = Object.keys(MAIN_PERSONAS);
            let idx = 0;

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "    🌐 *فـتـح مـحـادثـة الـشـخـصـيـات الـخـمـس* 🌐\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        "🔥 بدأت الشخصيات الخمس الرئيسية (سولو، اليا، عبقري، غبي، كاريزما) التحدث مع بعضها!\n" +
                        `🛑 للإغلاق اكتب: *${p}Ai sleep*\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );

            openChatInterval = setInterval(async () => {
                const freshDB = ctx.db;
                if (!freshDB.aiOpenChat || !freshDB.aiEnabled) {
                    clearInterval(openChatInterval);
                    openChatInterval = null;
                    return;
                }
                const currentKey = mainKeys[idx % mainKeys.length];
                const nextKey = mainKeys[(idx + 1) % mainKeys.length];
                idx += 1;

                const curP = MAIN_PERSONAS[currentKey];
                const nxtP = MAIN_PERSONAS[nextKey];
                const mem = getRecentMemory(freshDB, chatId, 8);

                const speech = await generateSmartReply({
                    prompt: `تحدث الآن وتفاعل مع كلام ${nxtP.name} في الدردشة المفتوحة بين الشخصيات الخمس.`,
                    personaTitle: `${curP.name} ${curP.emoji}`,
                    personaInstruction: curP.style,
                    memoryText: mem,
                    isOwner: true,
                    quotedText: ""
                });

                pushMemory(freshDB, chatId, curP.name, speech);
                saveDB(freshDB);

                await sock.sendMessage(chatId, {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `    ${curP.emoji} *${curP.name} (مع ${nxtP.name})* ${nxtP.emoji}\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        `${speech}\n\n` +
                        `👑 *${config.botName}*`
                }).catch(() => {});
            }, 22000);

            return true;
        }

        if (lower === `${p.toLowerCase()}ai sleep` || body === `${p}Ai sleep`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *.Ai sleep* مخصص للمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }
            db.aiOpenChat = false;
            saveDB(db);
            if (openChatInterval) {
                clearInterval(openChatInterval);
                openChatInterval = null;
            }
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "    💤 *تـم إغـلاق مـحـادثـة الـشـخـصـيـات الـخـمـس* 💤\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `✅ تم إيقاف محادثة الشخصيات الرئيسية بنجاح.\n👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // باقي أوامر الذكاء الاصطناعي تتطلب أن يكون الذكاء مفعلاً
        if (!db.aiEnabled) return false;
        if (!body.startsWith(p)) return false;

        const withoutPrefix = body.slice(p.length).trim();
        const cmdWord = withoutPrefix.split(/\s+/)[0]?.toLowerCase() || "";
        const restText = withoutPrefix.slice(cmdWord.length).trim();

        // التحقق من الشخصيات الخمس الرئيسية
        if (MAIN_PERSONAS[cmdWord]) {
            const persona = MAIN_PERSONAS[cmdWord];
            const effectivePrompt = restText || quotedText || "أهلاً بك، ماذا تقول؟";
            const mem = getRecentMemory(db, chatId, 8);

            pushMemory(db, chatId, `عضو (@${senderNum})`, effectivePrompt);

            const aiReply = await generateSmartReply({
                prompt: effectivePrompt,
                personaTitle: `${persona.name} ${persona.emoji}`,
                personaInstruction: persona.style,
                memoryText: mem,
                isOwner,
                quotedText
            });

            pushMemory(db, chatId, persona.name, aiReply);
            saveDB(db);

            const formatted =
                "╔════════════════════════════════════╗\n" +
                `    ${persona.emoji} *شـخـصـيـة: ${persona.name}* ${persona.emoji}\n` +
                "╚════════════════════════════════════╝\n\n" +
                (quotedText ? `📌 *تمت قراءة الرسالة المردود عليها:* ${quotedText.slice(0, 80)}\n\n` : "") +
                `${aiReply}\n\n` +
                `👤 *المتحدث:* @${senderNum}\n` +
                `👑 *${config.botName}*`;

            await sock.sendMessage(
                chatId,
                { text: formatted, mentions: [sender] },
                { quoted: msg }
            );
            return true;
        }

        // التحقق من الـ 15 شخصية أنمي فرعية بنقطة واسم الشخصية
        if (ANIME_PERSONAS[cmdWord]) {
            const anime = ANIME_PERSONAS[cmdWord];
            const effectivePrompt = restText || quotedText || "حدثني عن قوتك ورأيك.";
            const mem = getRecentMemory(db, chatId, 8);

            pushMemory(db, chatId, `عضو (@${senderNum})`, effectivePrompt);

            const aiReply = await generateSmartReply({
                prompt: effectivePrompt,
                personaTitle: `${anime.name} ${anime.emoji}`,
                personaInstruction: `أنت ${anime.name} ($                personaInstruction: `أنت ${anime.name} (${anime.quote}) وتجيب بأسلوب شخصيتك.`,
                memoryText: mem,
                isOwner,
                quotedText
            });

            pushMemory(db, chatId, anime.name, aiReply);
            saveDB(db);

            const formatted =
                "╔════════════════════════════════════╗\n" +
                `    ${anime.emoji} *شـخـصـيـة أنـمـي: ${anime.name}* ${anime.emoji}\n` +
                "╚════════════════════════════════════╝\n\n" +
                (quotedText ? `📌 *تمت قراءة الرسالة المردود عليها:* ${quotedText.slice(0, 80)}\n\n` : "") +
                `${aiReply}\n\n` +
                `👤 *المتحدث:* @${senderNum}\n` +
                `👑 *${config.botName}*`;

            await sock.sendMessage(
                chatId,
                { text: formatted, mentions: [sender] },
                { quoted: msg }
            );
            return true;
        }

        return false;
    }
};
                
