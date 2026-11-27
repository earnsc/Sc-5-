const fs = require("fs");
const path = require("path");

function getProjectFiles() {
    const rootDir = process.cwd();
    const list = [];

    for (const f of ["index.js", "config.js", "package.json"]) {
        const full = path.join(rootDir, f);
        if (fs.existsSync(full)) {
            list.push({ label: f, fullPath: full });
        }
    }

    const cmdDir = path.join(rootDir, "commands");
    if (fs.existsSync(cmdDir)) {
        const subFiles = fs.readdirSync(cmdDir).filter((f) => f.endsWith(".js")).sort();
        for (const sf of subFiles) {
            list.push({ label: `commands/${sf}`, fullPath: path.join(cmdDir, sf) });
        }
    }
    return list;
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, db, saveDB, chatId, sender, senderNum, isOwner, config } = ctx;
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

        const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const quotedSender = msg.message?.extendedTextMessage?.contextInfo?.participant;

        // 1. .حظر [@ أو رقم] : للمطور فقط
        if (cmd === "حظر") {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *${p}حظر* مخصص للمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }

            const targetJid = mentioned[0] || quotedSender;
            const rawNum = targetJid
                ? targetJid.split("@")[0].split(":")[0]
                : rest.replace(/[^0-9]/g, "");

            if (!rawNum || rawNum.length < 7) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ منشن العضو أو اكتب الرقم بعد الأمر: *${p}حظر @العضو* أو *${p}حظر 2010...*` },
                    { quoted: msg }
                );
                return true;
            }

            if (config.owners.includes(rawNum)) {
                await sock.sendMessage(chatId, { text: "⚠️ لا يمكن حظر مطور البوت!" }, { quoted: msg });
                return true;
            }

            if (!db.bannedUsers.includes(rawNum)) {
                db.bannedUsers.push(rawNum);
                saveDB(db);
            }

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🚫 *تـم حـظـر الـرقـم مـن الـبـوت* 🚫\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `📵 *الرقم المحظور:* +${rawNum}\n` +
                        "🔒 لن يُسمح له باستخدام البوت أو التنصيب عليه نهائياً.\n" +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 2. .تنصيب [رقم] : للمطور فقط
        if (cmd === "تنصيب") {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *${p}تنصيب* مخصص للمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }

            const targetJid = mentioned[0] || quotedSender;
            const phone = targetJid
                ? targetJid.split("@")[0].split(":")[0]
                : rest.replace(/[^0-9]/g, "");

            if (!phone || phone.length < 8) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ اكتب الرقم بعد الأمر، مثال: *${p}تنصيب 201212056766*` },
                    { quoted: msg }
                );
                return true;
            }

            if (db.bannedUsers.includes(phone)) {
                await sock.sendMessage(
                    chatId,
                    { text: `🚫 هذا الرقم (+${phone}) محظور من استخدام البوت أو التنصيب عليه!` },
                    { quoted: msg }
                );
                return true;
            }

            db.subBots ||= [];
            if (!db.subBots.some((b) => b.phone === phone)) {
                db.subBots.push({
                    phone,
                    addedBy: senderNum,
                    createdAt: new Date().toISOString()
                });
                saveDB(db);
            }

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        📦 *تـم تـسـجـيـل تـنـصـيـب بـوت فـرعـي* 📦\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `📱 *الرقم المنصّب:* +${phone}\n` +
                        `🔐 *طريقة الربط:* كود الربط بالهاتف (Pairing Code)\n` +
                        `👑 *بواسطة المطور:* @${senderNum}\n` +
                        `✨ *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 3. .ريستارت : للمطور فقط
        if (cmd === "ريستارت") {
            if (!isOwner) {
                await sock.sendMessage(
                    chatId,
                    { text: `⛔ أمر *${p}ريستارت* مخصص للمطور فقط.` },
                    { quoted: msg }
                );
                return true;
            }

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🔄 *جـاري إعـادة تـشـغـيـل الـبـوت* 🔄\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `⏳ سيعود *${config.botName}* للعمل خلال ثوانٍ قليلة...`
                },
                { quoted: msg }
            );
            setTimeout(() => process.exit(0), 1500);
            return true;
        }

        // 4. .ملفات : متاح للعرض فقط (قراءة دون تعديل)
        if (cmd === "ملفات") {
            const files = getProjectFiles();
            const numArg = parseInt(rest.replace(/[^0-9]/g, ""), 10);

            if (!numArg) {
                const lines = files.map((f, idx) => `┃ ${idx + 1}. \`${f.label}\``).join("\n");
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            `        📂 *مـلـفـات ${config.botName} (لـلـعـرض فـقـط)* 📂\n` +
                            "╚════════════════════════════════════╝\n\n" +
                            `${lines}\n\n` +
                            `💡 لعرض محتوى أي ملف اكتب: *${p}ملفات [رقم الملف]* (القراءة متاحة فقط، والتعديل مقفول تماماً).`
                    },
                    { quoted: msg }
                );
                return true;
            }

            const chosen = files[numArg - 1];
            if (!chosen) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ رقم الملف غير صحيح. اختر رقماً من 1 إلى ${files.length}.` },
                    { quoted: msg }
                );
                return true;
            }

            const rawContent = fs.readFileSync(chosen.fullPath, "utf-8");
            const preview =
                rawContent.length > 3500
                    ? rawContent.slice(0, 3500) + "\n\n... [تم اختصار الباقي للعرض فقط]"
                    : rawContent;

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `        📄 *عـرض الـمـلـف: ${chosen.label}* 📄\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        "🔒 *الوضع:* قراءة فقط (ممنوع التعديل)\n\n" +
                        "```javascript\n" +
                        preview +
                        "\n```"
                },
                { quoted: msg }
            );
            return true;
        }

        // 5. أوامر الإحصائيات والتفاعل: .حسبة / .يوم / .اسبوع / .توب / .نشاط @
        const todayKey = new Date().toISOString().slice(0, 10);
        const nowObj = new Date();
        const weekStart = new Date(nowObj);
        weekStart.setDate(nowObj.getDate() - nowObj.getDay());
        const weekKey = weekStart.toISOString().slice(0, 10);

        if (cmd === "حسبة") {
            const target = mentioned[0] || quotedSender;
            const dailyAll = db.stats?.daily?.[todayKey] || {};
            const grandTotal = Object.values(dailyAll).reduce((a, b) => a + b, 0) || 1;

            if (target) {
                const tNum = target.split("@")[0].split(":")[0];
                const userCount = dailyAll[tNum] || 0;
                const pct = ((userCount / grandTotal) * 100).toFixed(1);

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        📊 *حـسـبـة تـفـاعـل الـعـضـو* 📊\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `👤 *العضو:* @${tNum}\n` +
                            `📩 *عدد رسائله:* ${userCount} رسالة\n` +
                            `📈 *نسبته من رسائل الجروب:* ${pct}%\n` +
                            `👑 *${config.botName}*`,
                        mentions: [target]
                    },
                    { quoted: msg }
                );
                return true;
            }

            const sorted = Object.entries(dailyAll).sort((a, b) => b[1] - a[1]);
            const lines = sorted.length
                ? sorted.map(([num, c], i) => `${i + 1}. @${num} — *${c}* رسالة`).join("\n")
                : "لا توجد رسائل مسجلة بعد.";
            const mentions = sorted.map(([num]) => `${num}@s.whatsapp.net`);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        📊 *حـسـبـة تـفـاعـل أعـضـاء الـجـروب* 📊\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${lines}\n\n` +
                        `👑 *${config.botName}*`,
                    mentions
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "يوم" || cmd === "توب") {
            const dailyAll = db.stats?.daily?.[todayKey] || {};
            const sorted = Object.entries(dailyAll)
                .sort((a, b) => b[1] - a[1])
                .slice(0, cmd === "توب" ? 10 : 25);

            const lines = sorted.length
                ? sorted.map(([num, c], i) => `${i + 1}. @${num} — *${c}* رسالة`).join("\n")
                : "لا يوجد تفاعل مسجل لليوم بعد.";
            const mentions = sorted.map(([num]) => `${num}@s.whatsapp.net`);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `        ${cmd === "توب" ? "🏆 *تـوب أعـلـى 10 فـي الـرسـائـل الـيـوم* 🏆" : "📅 *تـفـاعـل الـيـوم الـحـالـي* 📅"}\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        `${lines}\n\n` +
                        `👑 *${config.botName}*`,
                    mentions
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "اسبوع") {
            const weeklyAll = db.stats?.weekly?.[weekKey] || {};
            const sorted = Object.entries(weeklyAll)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 25);

            const lines = sorted.length
                ? sorted.map(([num, c], i) => `${i + 1}. @${num} — *${c}* رسالة`).join("\n")
                : "لا يوجد تفاعل مسجل لهذا الأسبوع بعد.";
            const mentions = sorted.map(([num]) => `${num}@s.whatsapp.net`);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        📆 *تـفـاعـل الأسـبـوع كـامـلاً* 📆\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${lines}\n\n` +
                        `👑 *${config.botName}*`,
                    mentions
                },
                { quoted: msg }
            );
            return true;
        }

        if (cmd === "نشاط") {
            const target = mentioned[0] || quotedSender || sender;
            const tNum = target.split("@")[0].split(":")[0];
            const hoursArr = db.stats?.activityHours?.[todayKey]?.[tNum] || [];
            const activeHours = hoursArr.length;

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        📈 *مـعـدل نـشـاط الـعـضـو الـيـوم* 📈\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *العضو:* @${tNum}\n` +
                        `⏱️ *ساعات التواجد والنشاط اليوم:* ${activeHours} ساعة من أصل 24 ساعة\n` +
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
