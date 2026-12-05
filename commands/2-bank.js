const STORE_ITEMS = [
    { name: "درع فولاذي", price: 3000, category: "حماية", emoji: "🛡️", desc: "يحمي من السرقة عند امتلاكه" },
    { name: "سلاح ناري", price: 3500, category: "هجوم", emoji: "🔫", desc: "مطلوب لتنفيذ عملية السرقة" },
    { name: "سيف الظلام", price: 4200, category: "هجوم", emoji: "⚔️", desc: "سلاح مميز للعمليات القوية" },
    { name: "درع الطاقة", price: 4800, category: "حماية", emoji: "💠", desc: "درع دفاعي متطور ضد السرقة" },
    { name: "ساعة ذهبية", price: 5500, category: "مقتنيات", emoji: "⌚", desc: "قطعة فاخرة تعكس الثراء" },
    { name: "هاتف ملكي", price: 6500, category: "مقتنيات", emoji: "📱", desc: "إصدار خاص لعلية القوم" },
    { name: "يخت خاص", price: 9000, category: "مركبات", emoji: "🛥️", desc: "يخت فاخر للرحلات البحرية" },
    { name: "سيارة فاخرة", price: 12000, category: "مركبات", emoji: "🏎️", desc: "سيارة رياضية فائقة السرعة" },
    { name: "قصر ملكي", price: 18000, category: "عقارات", emoji: "🏰", desc: "قصر ضخم بإطلالة أسطورية" },
    { name: "جزيرة خاصة", price: 30000, category: "عقارات", emoji: "🏝️", desc: "قمة الفخامة والسيطرة" }
];

function getUserEconomy(db, userId) {
    db.users ||= {};
    if (!db.users[userId]) {
        db.users[userId] = {
            balance: 100,
            inventory: {},
            lastDaily: 0,
            messagesToday: 0,
            messagesWeek: 0,
            messagesTotal: 0,
            warnings: 0,
            mutedUntil: 0,
            mutedPermanent: false,
            hiddenMute: false,
            banned: false
        };
    }
    const u = db.users[userId];
    u.balance = Number.isFinite(u.balance) ? u.balance : 100;
    u.inventory = typeof u.inventory === "object" && u.inventory !== null ? u.inventory : {};
    u.lastDaily = Number.isFinite(u.lastDaily) ? u.lastDaily : 0;
    return u;
}

function getBankVault(db) {
    db.bankVault ||= {};
    for (const item of STORE_ITEMS) {
        if (!Number.isFinite(db.bankVault[item.name])) {
            db.bankVault[item.name] = 15;
        }
    }
    if (!Number.isFinite(db.bankVault.cash)) {
        db.bankVault.cash = 100000;
    }
    return db.bankVault;
}

function extractMentionedJid(msg) {
    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
    if (mentioned.length > 0) return mentioned[0];
    const quotedParticipant = msg.message?.extendedTextMessage?.contextInfo?.participant;
    return quotedParticipant || null;
}

function cleanNum(jid) {
    return String(jid || "").split("@")[0].split(":")[0];
}

function findStoreItem(queryText) {
    const q = String(queryText || "").trim().toLowerCase();
    if (!q) return null;
    return (
        STORE_ITEMS.find((i) => i.name.toLowerCase() === q) ||
        STORE_ITEMS.find((i) => i.name.toLowerCase().includes(q)) ||
        null
    );
}

function hasShield(user) {
    const inv = user.inventory || {};
    return Object.entries(inv).some(
        ([k, count]) => count > 0 && (k.includes("درع") || k.includes("حماية"))
    );
}

function hasWeapon(user) {
    const inv = user.inventory || {};
    return Object.entries(inv).some(
        ([k, count]) => count > 0 && (k.includes("سلاح") || k.includes("سيف") || k.includes("هجوم"))
    );
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, db, saveDB, chatId, sender, senderNum, config } = ctx;
        const body = (
            msg.message?.conversation ||
            msg.message?.extendedTextMessage?.text ||
            msg.message?.imageMessage?.caption ||
            ""
        ).trim();

        if (!body) return false;
        const p = config.prefix;
        if (!body.startsWith(p)) return false;

        const rawCmdPart = body.slice(p.length).trim();
        if (!rawCmdPart) return false;

        const parts = rawCmdPart.split(/\s+/);
        const cmd = (parts[0] || "").toLowerCase();
        const rest = rawCmdPart.slice(parts[0].length).trim();

        const senderUser = getUserEconomy(db, sender);
        const vault = getBankVault(db);

        // 1. .بنك : رصيد البنك بكل بضاعة وعددها
        if (cmd === "بنك") {
            const stockLines = STORE_ITEMS.map(
                (item) => `• ${item.emoji} *${item.name}:* ${vault[item.name] ?? 0} (${item.price}sc)`
            ).join("\n");

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🏦 *خـزنـة بـنـك SC الـمـركـزي* 🏦\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `💵 *سيولة البنك:* ${vault.cash}sc\n` +
                        `💰 *رصيدك الشخصي:* ${senderUser.balance}sc\n\n` +
                        `📦 *مخزون البضائع في البنك:*\n${stockLines}\n\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 2. .مال : أغنى 10 أعضاء في الجروب / النظام
        if (cmd === "مال") {
            const allUsers = Object.entries(db.users || {})
                .map(([jid, u]) => ({
                    jid,
                    num: cleanNum(jid),
                    balance: Number.isFinite(u.balance) ? u.balance : 0
                }))
                .sort((a, b) => b.balance - a.balance)
                .slice(0, 10);

            const medals = ["🥇", "🥈", "🥉"];
            const listText =
                allUsers.length > 0
                    ? allUsers
                          .map((u, i) => {
                              const badge = medals[i] || `🔹 *${i + 1}.*`;
                              return `${badge} @${u.num} ➔ *${u.balance}sc*`;
                          })
                          .join("\n")
                    : "لا يوجد أعضاء مسجلون بعد.";

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        💎 *أغـنـى 10 أعـضـاء فـي الـنـظـام* 💎\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${listText}\n\n` +
                        `👑 *${config.botName}*`,
                    mentions: allUsers.map((u) => u.jid)
                },
                { quoted: msg }
            );
            return true;
        }

        // 3. .يومية : 10 sc يومياً
        if (cmd === "يومية") {
            const cooldownMs = 24 * 60 * 60 * 1000;
            const now = Date.now();
            const diff = now - senderUser.lastDaily;

            if (diff < cooldownMs) {
                const remainingMs = cooldownMs - diff;
                const hours = Math.floor(remainingMs / (60 * 60 * 1000));
                const minutes = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        ⏳ *تـم اسـتـلام يـومـيـتـك بـالـفـعـل* ⏳\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `👤 *العضو:* @${senderNum}\n` +
                            `⏰ *الوقت المتبقي:* ${hours} ساعة و ${minutes} دقيقة\n` +
                            `👑 *${config.botName}*`,
                        mentions: [sender]
                    },
                    { quoted: msg }
                );
                return true;
            }

            const reward = 10;
            senderUser.balance += reward;
            senderUser.lastDaily = now;
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🎁 *تـم صـرف الـمـكـافـأة الـيـومـيـة* 🎁\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *العضو:* @${senderNum}\n` +
                        `➕ *المكافأة:* +${reward}sc\n` +
                        `💰 *رصيدك الحالي:* ${senderUser.balance}sc\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 4. .متجر : عرض البضائع وأسعارها
        if (cmd === "متجر") {
            const itemsText = STORE_ITEMS.map((item, idx) => {
                const count = vault[item.name] ?? 0;
                return (
                    `*${idx + 1}.* ${item.emoji} *${item.name}* — *${item.price}sc*\n` +
                    `   ├ القسم: ${item.category} | المتوفر: ${count}\n` +
                    `   └ الوصف: ${item.desc}`
                );
            }).join("\n\n");

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🛒 *مـتـجـر SC الـمـلـكـي* 🛒\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `${itemsText}\n\n` +
                        `💡 *للشراء اكتب:* *${p}شراء [اسم السلعة]*\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 5. .شنطتي : البضائع التي معك وفلوسك
        if (cmd === "شنطتي") {
            const invEntries = Object.entries(senderUser.inventory || {}).filter(([, qty]) => qty > 0);
            const bagText =
                invEntries.length > 0
                    ? invEntries.map(([name, qty]) => `• *${name}:* ${qty}`).join("\n")
                    : "👜 حقيبتك فارغة حالياً.";

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🎒 *حـقـيـبـتـك الـشـخـصـيـة* 🎒\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *المالك:* @${senderNum}\n` +
                        `💰 *رصيدك:* ${senderUser.balance}sc\n` +
                        `🛡️ *حالة الدرع:* ${hasShield(senderUser) ? "مفعل ✅" : "غير متوفر ❌"}\n` +
                        `🔫 *حالة السلاح:* ${hasWeapon(senderUser) ? "متوفر ✅" : "غير متوفر ❌"}\n\n` +
                        `📦 *المقتنيات:*\n${bagText}\n\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 6. .فلوس [@] : رصيد الشخص الممنشن أو رصيدك
        if (cmd === "فلوس") {
            const targetJid = extractMentionedJid(msg) || sender;
            const targetUser = getUserEconomy(db, targetJid);
            const targetNum = cleanNum(targetJid);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        💳 *كـشـف الـرصـيـد الـبـنـكـي* 💳\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *الحساب:* @${targetNum}\n` +
                        `💰 *الرصيد الحالي:* ${targetUser.balance}sc\n` +
                        `👑 *${config.botName}*`,
                    mentions: [targetJid]
                },
                { quoted: msg }
            );
            return true;
        }

        // 7. .تحويل [@] [مبلغ] : تحويل أموال
        if (cmd === "تحويل") {
            const targetJid = extractMentionedJid(msg);
            const amountMatch = rest.match(/\b(\d+)\b/);
            const amount = amountMatch ? parseInt(amountMatch[1], 10) : NaN;

            if (!targetJid || !Number.isFinite(amount) || amount <= 0) {
                await sock.sendMessage(
                    chatId,
                    {
                        text: `⚠️ الاستخدام الصحيح: *${p}تحويل [@شخص] [مبلغ]*\nمثال: *${p}تحويل @فلان 50*`
                    },
                    { quoted: msg }
                );
                return true;
            }

            if (targetJid === sender) {
                await sock.sendMessage(
                    chatId,
                    { text: "❌ لا يمكنك تحويل أموال لنفسك!" },
                    { quoted: msg }
                );
                return true;
            }

            if (senderUser.balance < amount) {
                await sock.sendMessage(
                    chatId,
                    {
                        text: `❌ رصيدك غير كافٍ! رصيدك الحالي: *${senderUser.balance}sc*.`
                    },
                    { quoted: msg }
                );
                return true;
            }

            const targetUser = getUserEconomy(db, targetJid);
            senderUser.balance -= amount;
            targetUser.balance += amount;
            saveDB(db);

            const targetNum = cleanNum(targetJid);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        💸 *تـمـت عـمـلـيـة الـتـحـويـل* 💸\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `📤 *المرسل:* @${senderNum}\n` +
                        `📥 *المستلم:* @${targetNum}\n` +
                        `💵 *المبلغ المحول:* ${amount}sc\n` +
                        `💰 *رصيدك المتبقي:* ${senderUser.balance}sc\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender, targetJid]
                },
                { quoted: msg }
            );
            return true;
        }

        // 8. .سرقة [@] : تتطلب سلاحاً، وتفشل إذا كان الضحية يملك درعاً
        if (cmd === "سرقة") {
            const targetJid = extractMentionedJid(msg);
            if (!targetJid || targetJid === sender) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ منشن الشخص المراد سرقته: *${p}سرقة [@شخص]*` },
                    { quoted: msg }
                );
                return true;
            }

            if (!hasWeapon(senderUser)) {
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        🔫 *تـنـقـصـك وسـيـلـة الـسـرقـة* 🔫\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            "❌ تحتاج إلى امتلاك **سلاح** لتنفيذ عملية السرقة!\n" +
                            `🛒 اكتب *${p}متجر* ثم *${p}شراء سلاح ناري* أو *${p}شراء سيف الظلام*.\n` +
                            `👑 *${config.botName}*`
                    },
                    { quoted: msg }
                );
                return true;
            }

            const targetUser = getUserEconomy(db, targetJid);
            const targetNum = cleanNum(targetJid);

            if (hasShield(targetUser)) {
                const penalty = Math.min(senderUser.balance, 50);
                senderUser.balance -= penalty;
                targetUser.balance += penalty;
                saveDB(db);

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        🛡️ *فـشـلـت الـسـرقـة! الـدرع صـد الـهـجـوم* 🛡️\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `👤 *المهاجم:* @${senderNum}\n` +
                            `🛡️ *الضحية المحمي:* @${targetNum}\n` +
                            `💸 *غرامة الفشل:* -${penalty}sc لصالح الضحية\n` +
                            `💰 *رصيدك الحالي:* ${senderUser.balance}sc\n` +
                            `👑 *${config.botName}*`,
                        mentions: [sender, targetJid]
                    },
                    { quoted: msg }
                );
                return true;
            }

            if (targetUser.balance <= 0) {
                await sock.sendMessage(
                    chatId,
                    { text: `🪙 الضحية @${targetNum} مفلس ولا يملك أي رصيد لسرقته!`, mentions: [targetJid] },
                    { quoted: msg }
                );
                return true;
            }

            const maxSteal = Math.max(1, Math.min(targetUser.balance, Math.floor(targetUser.balance * 0.35)));
            const stolenAmount = Math.max(1, Math.floor(Math.random() * maxSteal) + 1);

            targetUser.balance -= stolenAmount;
            senderUser.balance += stolenAmount;
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🥷 *تـمـت عـمـلـيـة الـسـرقـة بـنـجـاح* 🥷\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `🏴‍☠️ *السارق:* @${senderNum}\n` +
                        `🎯 *الضحية:* @${targetNum}\n` +
                        `💰 *المبلغ المسروق:* +${stolenAmount}sc\n` +
                        `💼 *رصيدك الآن:* ${senderUser.balance}sc\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender, targetJid]
                },
                { quoted: msg }
            );
            return true;
        }

        // 9. .رهان [مبلغ] : مكسب أو خسارة
        if (cmd === "رهان") {
            const amount = parseInt(rest.trim(), 10);
            if (!Number.isFinite(amount) || amount <= 0) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ اكتب مبلغاً صحيحاً للرهان، مثال: *${p}رهان 100*` },
                    { quoted: msg }
                );
                return true;
            }

            if (senderUser.balance < amount) {
                await sock.sendMessage(
                    chatId,
                    { text: `❌ رصيدك لا يكفي لهذا الرهان! رصيدك الحالي: *${senderUser.balance}sc*.` },
                    { quoted: msg }
                );
                return true;
            }

            const won = Math.random() >= 0.5;
            if (won) {
                senderUser.balance += amount;
                vault.cash = Math.max(0, vault.cash - amount);
                saveDB(db);

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        🎉 *مـبـروك! كـسـبـت الـرهـان* 🎉\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `👤 *اللاعب:* @${senderNum}\n` +
                            `📈 *الربح:* +${amount}sc\n` +
                            `💰 *رصيدك الحالي:* ${senderUser.balance}sc\n` +
                            `👑 *${config.botName}*`,
                        mentions: [sender]
                    },
                    { quoted: msg }
                );
            } else {
                senderUser.balance -= amount;
                vault.cash += amount;
                saveDB(db);

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        💸 *حـظ أوفـر! خـسـرت الـرهـان* 💸\n" +
                            "╚════════════════════════════════════╝\n\n" +
                                                        `👤 *اللاعب:* @${senderNum}\n` +
                            `📉 *الخسارة:* -${amount}sc\n` +
                            `💰 *رصيدك المتبقي:* ${senderUser.balance}sc\n` +
                            `👑 *${config.botName}*`,
                        mentions: [sender]
                    },
                    { quoted: msg }
                );
            }
            return true;
        }

        // 10. .شراء [اسم السلعة] : شراء سلعة من المتجر
        if (cmd === "شراء") {
            if (!rest) {
                await sock.sendMessage(
                    chatId,
                    {
                        text: `⚠️ اكتب اسم السلعة بعد الأمر، مثال: *${p}شراء سيارة فاخرة* أو *${p}شراء درع فولاذي*`
                    },
                    { quoted: msg }
                );
                return true;
            }

            const item = findStoreItem(rest);
            if (!item) {
                await sock.sendMessage(
                    chatId,
                    {
                        text: `❌ لم يتم العثور على سلعة باسم *(${rest})*. اكتب *${p}متجر* لعرض السلع المتاحة.`
                    },
                    { quoted: msg }
                );
                return true;
            }

            if ((vault[item.name] ?? 0) <= 0) {
                await sock.sendMessage(
                    chatId,
                    { text: `📭 نفدت كمية *${item.name}* من البنك حالياً!` },
                    { quoted: msg }
                );
                return true;
            }

            if (senderUser.balance < item.price) {
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            `❌ رصيدك لا يكفي لشراء *${item.name}*!\n` +
                            `💵 *السعر:* ${item.price}sc\n` +
                            `💰 *رصيدك الحالي:* ${senderUser.balance}sc`
                    },
                    { quoted: msg }
                );
                return true;
            }

            senderUser.balance -= item.price;
            senderUser.inventory[item.name] = (senderUser.inventory[item.name] || 0) + 1;
            vault[item.name] -= 1;
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🛍️ *تـمـت عـمـلـيـة الـشـراء بـنـجـاح* 🛍️\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *المشتري:* @${senderNum}\n` +
                        `📦 *السلعة:* ${item.name} (${item.category})\n` +
                        `💵 *المدفوع:* ${item.price}sc\n` +
                        `💼 *عددها في حقيبتك الآن:* ${senderUser.inventory[item.name]}\n` +
                        `💰 *رصيدك المتبقي:* ${senderUser.balance}sc\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        return false;
    }
};
