async function isAdmin(sock, chatId, jid) {
    if (!chatId.endsWith("@g.us")) return false;
    try {
        const meta = await sock.groupMetadata(chatId);
        const clean = jid.split("@")[0].split(":")[0];
        const member = (meta.participants || []).find(
            (p) => p.id.split("@")[0].split(":")[0] === clean
        );
        return Boolean(member?.admin === "admin" || member?.admin === "superadmin");
    } catch {
        return false;
    }
}

function getTargetJid(msg, fallbackSender) {
    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.participant;
    return mentioned[0] || quoted || fallbackSender;
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, db, saveDB, chatId, isGroup, sender, senderNum, isOwner, config } = ctx;
        const body = (
            msg.message.conversation ||
            msg.message.extendedTextMessage?.text ||
            msg.message.imageMessage?.caption ||
            ""
        ).trim();

        const p = config.prefix;
        const lower = body.toLowerCase();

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

        // أمر .تواصل : متاح للكل ويعيد توجيه لجهة اتصال المطور (201212056766)
        if (lower === `${p}تواصل`) {
            const devNum = config.owners[0] || "201212056766";
            const devJid = `${devNum}@s.whatsapp.net`;
            const vcard =
                "BEGIN:VCARD\n" +
                "VERSION:3.0\n" +
                `FN:مطور ${config.botName}\n` +
                `ORG:${config.teamName};\n` +
                `TEL;type=CELL;type=VOICE;waid=${devNum}:+${devNum}\n` +
                "END:VCARD";

            await sock.sendMessage(
                chatId,
                {
                    contacts: {
                        displayName: `مطور ${config.botName}`,
                        contacts: [{ vcard }]
                    }
                },
                { quoted: msg }
            );
            await sock.sendMessage(chatId, {
                text:
                    "╔════════════════════════════════════╗\n" +
                    "        📞 *تـواصـل مـع مـطـور الـبـوت* 📞\n" +
                    "╚════════════════════════════════════╝\n\n" +
                    `👑 *المطور:* @${devNum}\n` +
                    `📱 *الرقم:* +${devNum}\n` +
                    `✨ *${config.botName}*`,
                mentions: [devJid]
            });
            return true;
        }

        // أمر .رابط : رابط قناة البوت
        if (lower === `${p}رابط`) {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `        🔗 *قـنـاة ${config.botName} الـرسـمـيـة* 🔗\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        `📢 *الرابط:* ${config.channelLink}\n` +
                        `👑 *${config.teamName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // فحص رسائل الأعضاء المكتومين أو المخفيين (غير المشرفين) لحذف رسائلهم فوراً
        if (isGroup && g) {
            const now = Date.now();
            const muteUntil = g.muted?.[senderNum] || 0;
            if (muteUntil > 0 && now >= muteUntil) {
                delete g.muted[senderNum];
                saveDB(db);
            }

            const isCurrentlyMuted = Boolean(g.muted?.[senderNum] && now < g.muted[senderNum]);
            const isGhostMuted = Boolean(g.ghostMuted?.[senderNum]);

            if ((isCurrentlyMuted || isGhostMuted) && !isOwner) {
                const senderAdmin = await isAdmin(sock, chatId, sender);
                if (!senderAdmin) {
                    await sock.sendMessage(chatId, { delete: msg.key }).catch(() => {});
                    return true;
                }
            }
        }

        if (!body.startsWith(p)) return false;

        const withoutPrefix = body.slice(p.length).trim();
        const cmd = withoutPrefix.split(/\s+/)[0]?.toLowerCase() || "";
        const rest = withoutPrefix.slice(cmd.length).trim();

        const adminCommands = [
            "طرد",
            "رفع",
            "نزع",
            "قفل",
            "فتح",
            "منشن",
            "مخفي",
            "كتم",
            "فك",
            "عفو",
            "مسح",
            "انذار",
            "إنذار"
        ];

        if (!adminCommands.includes(cmd)) return false;

        if (!isGroup) {
            await sock.sendMessage(
                chatId,
                { text: `⚠️ أوامر المشرفين تعمل داخل الجروبات فقط.` },
                { quoted: msg }
            );
            return true;
        }

        const callerIsAdmin = await isAdmin(sock, chatId, sender);
        if (!isOwner && !callerIsAdmin) {
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ⛔ *هـذا الأمـر لـلـمـشـرفـيـن فـقـط* ⛔\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `عذراً @${senderNum}، لا تملك صلاحية الإشراف في هذا الجروب.\n👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const quotedParticipant = msg.message?.extendedTextMessage?.contextInfo?.participant;

        // 1. .طرد @
        if (cmd === "طرد") {
            const target = mentioned[0] || quotedParticipant;
            if (!target) {
                await sock.sendMessage(chatId, { text: `⚠️ منشن العضو المراد طرده: *${p}طرد @*` }, { quoted: msg });
                return true;
            }
            const tNum = target.split("@")[0].split(":")[0];
            await sock.groupParticipantsUpdate(chatId, [target], "remove").catch(() => {});
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🦶 *تـم طـرد الـعـضـو مـن الـجـروب* 🦶\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *المطرود:* @${tNum}\n` +
                        `👮 *بواسطة:* @${senderNum}\n👑 *${config.botName}*`,
                    mentions: [target, sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 2. .رفع @
        if (cmd === "رفع") {
            const target = mentioned[0] || quotedParticipant;
            if (!target) {
                await sock.sendMessage(chatId, { text: `⚠️ منشن العضو لرفعه مشرفاً: *${p}رفع @*` }, { quoted: msg });
                return true;
            }
            const tNum = target.split("@")[0].split(":")[0];
            await sock.groupParticipantsUpdate(chatId, [target], "promote").catch(() => {});
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ⬆️ *تـمـت تـرقـيـة الـعـضـو إلـى إشـراف* ⬆️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👑 *المشرف الجديد:* @${tNum}\n` +
                        `👮 *بواسطة:* @${senderNum}\n👑 *${config.botName}*`,
                    mentions: [target, sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 3. .نزع @
        if (cmd === "نزع") {
            const target = mentioned[0] || quotedParticipant;
            if (!target) {
                await sock.sendMessage(chatId, { text: `⚠️ منشن المشرف لنزع الإشراف: *${p}نزع @*` }, { quoted: msg });
                return true;
            }
            const tNum = target.split("@")[0].split(":")[0];
            await sock.groupParticipantsUpdate(chatId, [target], "demote").catch(() => {});
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ⬇️ *تـم نـزع الإشـراف عـن الـعـضـو* ⬇️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *العضو:* @${tNum}\n` +
                        `👮 *بواسطة:* @${senderNum}\n👑 *${config.botName}*`,
                    mentions: [target, sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 4. .قفل
        if (cmd === "قفل") {
            await sock.groupSettingUpdate(chatId, "announcement").catch(() => {});
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🔒 *تـم قـفـل الـدردشـة (لـلـمـشـرفـيـن فـقـط)* 🔒\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👮 *بواسطة:* @${senderNum}\n👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 5. .فتح
        if (cmd === "فتح") {
            await sock.groupSettingUpdate(chatId, "not_announcement").catch(() => {});
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🔓 *تـم فـتـح الـدردشـة لـلـجـمـيـع* 🔓\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👮 *بواسطة:* @${senderNum}\n👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 6. .منشن : منشن أعضاء الجروب عضواً عضواً حتى نهاية الأعضاء
        if (cmd === "منشن") {
            const meta = await sock.groupMetadata(chatId);
            const participants = meta.participants || [];
            const lines = participants.map((pt, i) => {
                const num = pt.id.split("@")[0].split(":")[0];
                return `${i + 1} • @${num}`;
            });
            const mentions = participants.map((pt) => pt.id);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        📢 *نـداء أعـضـاء الـجـروب* 📢\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${lines.join("\n")}\n\n` +
                        `👑 *${config.botName}*`,
                    mentions
                },
                { quoted: msg }
            );
            return true;
        }

        // 7. .مخفي @ : منشن مخفي، ولو العضو غير مشرف يتم مسح رسائله حتى يتم عمل .عفو
        if (cmd === "مخفي") {
            const meta = await sock.groupMetadata(chatId);
            const allJids = (meta.participants || []).map((pt) => pt.id);
            const target = mentioned[0] || quotedParticipant;

            if (target) {
                const tNum = target.split("@")[0].split(":")[0];
                const targetAdmin = await isAdmin(sock, chatId, target);
                if (!targetAdmin) {
                    g.ghostMuted[tNum] = true;
                    saveDB(db);
                }
            }

            const noteText = rest.replace(/@\S+/g, "").trim() || "📢 إشعار مخفي للأعضاء";
            await sock.sendMessage(chatId, {
                text: noteText,
                mentions: allJids
            });
            return true;
        }

        // 8. .كتم @ [دقائق] : يكتم العضو ويحذف رسائله (ولو بعده رقم يكتمه لعدد الدقائق دي)
        if (cmd === "كتم") {
            const target = mentioned[0] || quotedParticipant;
            if (!target) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ الاستخدام: *${p}كتم @العضو [عدد الدقائق اختياري]*` },
                    { quoted: msg }
                );
                return true;
            }

            const tNum = target.split("@")[0].split(":")[0];
            const minsMatch = rest.match(/\b(\d+)\b/);
            const minutes = minsMatch ? Math.max(1, parseInt(minsMatch[1], 10)) : 0;

            g.muted[tNum] = minutes > 0 ? Date.now() + minutes * 60 * 1000 : Number.MAX_SAFE_INTEGER;
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🤐 *تـم كـتـم الـعـضـو وحـذف رسـائـلـه* 🤐\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *المكتوم:* @${tNum}\n` +
                        `⏳ *المدة:* ${minutes > 0 ? `${minutes} دقيقة` : "مستمر حتى يتم فكه"}\n` +
                        `👮 *بواسطة:* @${senderNum}\n👑 *${config.botName}*`,
                    mentions: [target, sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 9. .فك @ و .عفو @ : يلغي الكتم والمخفي ويمسح كل إنذاراته
        if (cmd === "فك" || cmd === "عفو") {
            const target = getTargetJid(msg, sender);
            const tNum = target.split("@")[0].split(":")[0];

            delete g.muted[tNum];
            delete g.ghostMuted[tNum];
            delete g.warnings[tNum];
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🕊️ *تـم الـعـفـو وفـك الـقـيـود والإنـذارات* 🕊️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *العضو:* @${tNum}\n` +
                        `✅ تم إلغاء الكتم، إلغاء المخفي، ومسح جميع الإنذارات.\n` +
                        `👑 *${config.botName}*`,
                    mentions: [target]
                },
                { quoted: msg }
            );
            return true;
        }

        // 10. .مسح : يمسح الرسالة المردود عليها
        if (cmd === "مسح") {
            const ctxInfo = msg.message?.extendedTextMessage?.contextInfo;
            if (!ctxInfo?.stanzaId) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ قم بالرد على الرسالة المراد حذفها ثم اكتب *${p}مسح*.` },
                    { quoted: msg }
                );
                return true;
            }

            const deleteKey = {
                remoteJid: chatId,
                fromMe: ctxInfo.participant === sock.user?.id,
                id: ctxInfo.stanzaId,
                participant: ctxInfo.participant
            };

            await sock.sendMessage(chatId, { delete: deleteKey }).catch(() => {});
            await sock.sendMessage(chatId, { delete: msg.key }).catch(() => {});
            return true;
        }

        // 11. .انذار @ : 5 إنذارات = طرد تلقائي
        if (cmd === "انذار" || cmd === "إنذار") {
            const target = mentioned[0] || quotedParticipant;
            if (!target) {
                await sock.sendMessage(chatId, { text: `⚠️ منشن العضو لإعطائه إنذاراً: *${p}انذار @*` }, { quoted: msg });
                return true;
            }

            const tNum = target.split("@")[0].split(":")[0];
            g.warnings[tNum] = (g.warnings[tNum] || 0) + 1;
            const count = g.warnings[tNum];

            if (count >= 5) {
                delete g.warnings[tNum];
                saveDB(db);
                await sock.groupParticipantsUpdate(chatId, [target], "remove").catch(() => {});
                await sock.sendMessage(chatId, {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🚨 *بـلـغ الـعـضـو 5 إنـذارات وتـم طـرده* 🚨\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *المطرود:* @${tNum}\n👑 *${config.botName}*`,
                    mentions: [target]
                });
                return true;
            }

            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        ⚠️ *تـم تـوجـيـه إنـذار لـلـعـضـو* ⚠️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *العضو:* @${tNum}\n` +
                        `📊 *عدد الإنذارات:* ${count}/5\n` +
                        `👑 *${config.botName}*`,
                    mentions: [target]
                },
                { quoted: msg }
            );
            return true;
        }

        return false;
    }
};
                                       
