function getMessageText(msg) {
    return (
        msg.message?.conversation ||
        msg.message?.extendedTextMessage?.text ||
        msg.message?.imageMessage?.caption ||
        msg.message?.videoMessage?.caption ||
        ""
    ).trim();
}

function containsLink(text) {
    return /(https?:\/\/|www\.|chat\.whatsapp\.com\/|whatsapp\.com\/channel\/|t\.me\/|discord\.gg\/)/i.test(
        text || ""
    );
}

function isStatusMessage(msg) {
    return Boolean(
        msg.key?.remoteJid === "status@broadcast" ||
        msg.message?.protocolMessage?.type === 0 ||
        msg.message?.ephemeralMessage?.message?.protocolMessage
    );
}

function isContactShare(msg) {
    return Boolean(msg.message?.contactMessage || msg.message?.contactsArrayMessage);
}

async function isGroupAdmin(sock, chatId, jid) {
    if (!chatId.endsWith("@g.us")) return false;
    try {
        const meta = await sock.groupMetadata(chatId);
        const cleanNum = jid.split("@")[0].split(":")[0];
        const found = (meta.participants || []).find(
            (p) => p.id.split("@")[0].split(":")[0] === cleanNum
        );
        return Boolean(found?.admin === "admin" || found?.admin === "superadmin");
    } catch {
        return false;
    }
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, db, saveDB, chatId, isGroup, sender, senderNum, isOwner, config } = ctx;
        const body = getMessageText(msg);
        const p = config.prefix;
        const lower = body.toLowerCase();

        // هل المرسل هو نفس الرقم المنصّب عليه البوت؟
        const botSelfNum = (sock.user?.id || "").split("@")[0].split(":")[0];
        const isInstalledBotNumber = isOwner || (botSelfNum && senderNum === botSelfNum);

        if (isGroup) {
            db.groups[chatId] ||= {
                protectionEnabled: false,
                welcomeEnabled: false,
                goodbyeEnabled: false,
                prayersHourly: false,
                sleeping: false,
                staffOnly: false,
                warnings: {},
                muted: {},
                ghostMuted: {}
            };
        }
        const g = isGroup ? db.groups[chatId] : null;

        // 1. أمر .حماية : خاص بالرقم المنصّب عليه البوت فقط
        if (lower === `${p}حماية` || lower.startsWith(`${p}حماية `)) {
            if (!isInstalledBotNumber) {
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        ⛔ *أمـر الـحـمـايـة مـقـيـد* ⛔\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `⚠️ أمر *${p}حماية* خاص بالرقم المنصّب عليه البوت فقط.\n` +
                            `👑 *${config.botName}*`
                    },
                    { quoted: msg }
                );
                return true;
            }

            if (!isGroup) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ أمر *${p}حماية* يعمل داخل الجروبات فقط.` },
                    { quoted: msg }
                );
                return true;
            }

            const subArg = body.slice(`${p}حماية`.length).trim().toLowerCase();
            if (subArg === "ايقاف" || subArg === "إيقاف" || subArg === "off") {
                g.protectionEnabled = false;
                saveDB(db);
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        🔓 *تـم إيـقـاف وضـع الـحـمـايـة* 🔓\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `تم إيقاف الحماية التلقائية في هذا الجروب.\n👑 *${config.botName}*`
                    },
                    { quoted: msg }
                );
                return true;
            }

            g.protectionEnabled = true;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🛡️ *تـم تـفـعـيـل الـحـمـايـة الـقـصـوى* 🛡️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        "✅ الحماية الآن نشطة وتراقب:\n" +
                        "• 🔗 الروابط\n" +
                        "• 📇 مشاركة جهات الاتصال\n" +
                        "• 📲 الحالات\n" +
                        "• 🤖 البوتات غير المشرفة (طرد تلقائي)\n" +
                        "• ⚠️ عند المخالفة: حذف + إنذار + إغلاق الدردشة (أما المشرف فيُسمح له)\n" +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 2. .تحيا تفعيل / ايقاف
        if (lower === `${p}تحيا تفعيل` || lower === `${p}تحيا تشغيل`) {
            if (!isGroup) return true;
            g.welcomeEnabled = true;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        👋 *تـم تـفـعـيـل أمـر تـحـيـا* 👋\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `سيقوم *${config.botName}* بالترحيب بالأعضاء الجدد تلقائياً.`
                },
                { quoted: msg }
            );
            return true;
        }

        if (lower === `${p}تحيا ايقاف` || lower === `${p}تحيا إيقاف`) {
            if (!isGroup) return true;
            g.welcomeEnabled = false;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                { text: `🛑 تم إيقاف أمر *تحيا* في هذا الجروب.\n👑 *${config.botName}*` },
                { quoted: msg }
            );
            return true;
        }

        // 3. .توديع تفعيل / ايقاف
        if (lower === `${p}توديع تفعيل` || lower === `${p}توديع تشغيل`) {
            if (!isGroup) return true;
            g.goodbyeEnabled = true;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        😢 *تـم تـفـعـيـل أمـر تـوديـع* 😢\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `سيقوم *${config.botName}* بتوديع الأعضاء المغادرين تلقائياً.`
                },
                { quoted: msg }
            );
            return true;
        }

        if (lower === `${p}توديع ايقاف` || lower === `${p}توديع إيقاف`) {
            if (!isGroup) return true;
            g.goodbyeEnabled = false;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                { text: `🛑 تم إيقاف أمر *توديع* في هذا الجروب.\n👑 *${config.botName}*` },
                { quoted: msg }
            );
            return true;
        }

        // 4. .نخبة تفعيل / ايقاف : يخلي صاحب البوت بس اللي يستخدم البوت لو فعلته
        if (lower === `${p}نخبة تفعيل` || lower === `${p}نخبة تشغيل`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *${p}نخبة* خاص بالمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }
            db.eliteMode = true;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        👑 *تـم تـفـعـيـل وضـع الـنـخـبـة* 👑\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `🔒 لن يستخدم *${config.botName}* أي شخص سوى المطور حتى يتم إيقاف النخبة.`
                },
                { quoted: msg }
            );
            return true;
        }

        if (lower === `${p}نخبة ايقاف` || lower === `${p}نخبة إيقاف` || lower === `${p}نخبة اغلق`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *${p}نخبة* خاص بالمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }
            db.eliteMode = false;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🌐 *تـم إيـقـاف وضـع الـنـخـبـة* 🌐\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `✅ عاد *${config.botName}* لاستقبال أوامر الأعضاء وفق الصلاحيات.`
                },
                { quoted: msg }
            );
            return true;
        }

        // 5. .نام و .اصحي : للمطور، البوت لا يشتغل في الجروب بعد .نام حتى يتم .اصحي
        if (lower === `${p}نام`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *${p}نام* خاص بالمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }
            if (!isGroup) return true;
            g.sleeping = true;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        😴 *دخـل الـبـوت فـي وضـع الـنـوم* 😴\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `💤 لن يعمل *${config.botName}* في هذا الجروب حتى يكتب المطور: *${p}اصحي*`
                },
                { quoted: msg }
            );
            return true;
        }

        if (lower === `${p}اصحي`) {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *${p}اصحي* خاص بالمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }
            if (!isGroup) return true;
            g.sleeping = false;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ☀️ *اسـتـيـقـظ الـبـوت وعـاد لـلـعـمـل* ☀️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `⚡ عاد *${config.botName}* للعمل بكامل طاقته في هذا الجروب!`
                },
                { quoted: msg }
            );
            return true;
        }

        // 6. .خاص : يجعل البوت للمشرفين فقط
        if (lower === `${p}خاص` || lower.startsWith(`${p}خاص `)) {
            const adminSender = await isGroupAdmin(sock, chatId, sender);
            if (!isOwner && !adminSender) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *${p}خاص* متاح للمشرفين والمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }
            if (!isGroup) return true;
            const opt = body.slice(`${p}خاص`.length).trim().toLowerCase();
            g.staffOnly = opt === "ايقاف" || opt === "إيقاف" || opt === "off" ? false : true;
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `        🔐 *${g.staffOnly ? "تـم جـعـل الـبـوت لـلـمـشـرفـيـن فـقـط" : "تـم إلـغـاء وضـع الـخـاص"}* 🔐\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // تطبيق وضع .خاص (للمشرفين فقط) على باقي الأوامر
        if (isGroup && g.staffOnly && body.startsWith(p)) {
            const adminSender = await isGroupAdmin(sock, chatId, sender);
            if (!isOwner && !adminSender) {
                return true;
            }
        }

        // تنفيذ مراقبة الحماية عند تفعيلها في الجروب
        if (isGroup && g.protectionEnabled) {
            const senderIsAdmin = await isGroupAdmin(sock, chatId, sender);
            const isBotParticipant = Boolean(msg.key?.fromMe);
            const hasViolation = containsLink(body) || isContactShare(msg) || isStatusMessage(msg);

            // لو بوت غير مشرف دخل أو أرسل في الجروب يتم طرده
            if (!isOwner && !senderIsAdmin && isBotParticipant) {
                await sock.groupParticipantsUpdate(chatId, [sender], "remove").catch(() => {});
                return true;
            }

            if (!isOwner && !senderIsAdmin && hasViolation) {
                await sock.sendMessage(chatId, { delete: msg.key }).catch(() => {});
                g.warnings[senderNum] = (g.warnings[senderNum] || 0) + 1;
                saveDB(db);

                // إغلاق الدردشة مؤقتاً للمخالف
                await sock.groupSettingUpdate(chatId, "announcement").catch(() => {});

                await sock.sendMessage(chatId, {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🛡️ *تـنـبـيـه حـمـايـة الـجـروب* 🛡️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `🚫 تم حذف مخالفة (رابط / جهة اتصال / حالة) من @${senderNum}\n` +
                        `⚠️ *عدد الإنذارات:* ${g.warnings[senderNum]}/5\n` +
                        `🔒 تم إغلاق الدردشة مؤقتاً لحين ضبط الوضع.\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender]
                }).catch(() => {});

                return true;
            }
        }

        return false;
    }
};
            
