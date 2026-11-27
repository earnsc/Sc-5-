const STORE_ITEMS = [
    {
        id: "shield_iron",
        name: "درع حديدي",
        aliases: ["درع", "درع حديدي", "درع الحماية"],
        category: "دروع 🛡️",
        price: 3000,
        isShield: true,
        isWeapon: false,
        desc: "يحمي من محاولات السرقة ويجعل سرقتك تفشل"
    },
    {
        id: "sword_steel",
        name: "سيف فولاذي",
        aliases: ["سلاح", "سيف", "سيف فولاذي"],
        category: "أسلحة ⚔️",
        price: 3500,
        isShield: false,
        isWeapon: true,
        desc: "سلاح ضروري لتنفيذ أوامر السرقة بنجاح"
    },
    {
        id: "diamond_ring",
        name: "خاتم الماس",
        aliases: ["خاتم", "خاتم الماس", "الماس"],
        category: "مقتنيات 💍",
        price: 4500,
        isShield: false,
        isWeapon: false,
        desc: "مقتنى فاخر يرفع قيمة حقيبتك"
    },
    {
        id: "royal_watch",
        name: "ساعة ملكية",
        aliases: ["ساعة", "ساعة ملكية"],
        category: "مقتنيات ⌚",
        price: 6000,
        isShield: false,
        isWeapon: false,
        desc: "ساعة فاخرة تعكس مكانة صاحبها"
    },
    {
        id: "dragon_armor",
        name: "درع التنين",
        aliases: ["درع التنين", "تنين"],
        category: "دروع 🛡️",
        price: 8500,
        isShield: true,
        isWeapon: false,
        desc: "درع أسطوري يصد هجمات السارقين"
    },
    {
        id: "shadow_blade",
        name: "نصل الظل",
        aliases: ["نصل", "نصل الظل", "سلاح الظل"],
        category: "أسلحة ⚔️",
        price: 10000,
        isShield: false,
        isWeapon: true,
        desc: "سلاح متطور عالي القوة لعمليات السرقة"
    },
    {
        id: "luxury_car",
        name: "سيارة فاخرة",
        aliases: ["سيارة", "سيارة فاخرة", "عربية"],
        category: "مركبات 🚗",
        price: 18000,
        isShield: false,
        isWeapon: false,
        desc: "سيارة فخمة في شنطتك وبنك البوت"
    },
    {
        id: "royal_crown",
        name: "تاج الكاريزما",
        aliases: ["تاج", "تاج الكاريزما"],
        category: "مقتنيات 👑",
        price: 25000,
        isShield: false,
        isWeapon: false,
        desc: "أغلى قطعة ملكية في المتجر"
    }
];

function ensureUserBank(db, userId) {
    db.users ||= {};
    if (!db.users[userId]) {
        db.users[userId] = {
            balance: 100,
            lastDaily: 0,
            inventory: {}
        };
    }
    db.users[userId].balance = Number(db.users[userId].balance || 0);
    db.users[userId].lastDaily = Number(db.users[userId].lastDaily || 0);
    db.users[userId].inventory ||= {};
    return db.users[userId];
}

function ensureBankVault(db) {
    db.bankVault ||= {};
    for (const item of STORE_ITEMS) {
        if (typeof db.bankVault[item.name] !== "number") {
            db.bankVault[item.name] = 25;
        }
    }
    return db.bankVault;
}

function hasWeapon(user) {
    const inv = user.inventory || {};
    return STORE_ITEMS.some((item) => item.isWeapon && (inv[item.name] || 0) > 0);
}

function hasShield(user) {
    const inv = user.inventory || {};
    return STORE_ITEMS.some((item) => item.isShield && (inv[item.name] || 0) > 0);
}

function findStoreItem(query) {
    const clean = (query || "").trim().toLowerCase();
    if (!clean) return null;
    return (
        STORE_ITEMS.find(
            (it) =>
                it.name.toLowerCase() === clean ||
                it.name.toLowerCase().includes(clean) ||
                it.aliases.some((al) => al.toLowerCase() === clean || al.toLowerCase().includes(clean))
        ) || null
    );
}

function formatBag(inv) {
    const entries = Object.entries(inv || {}).filter(([, count]) => count > 0);
    if (!entries.length) return "┃ 📭 *الحقيبة فارغة حالياً*";
    return entries.map(([itemName, count]) => `┃ • ${itemName}: *${count}*`).join("\n");
}

module.exports = {
    async onMessage(ctx) {
        const { sock, msg, db, saveDB, chatId, isGroup, sender, senderNum, config } = ctx;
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

        const senderUser = ensureUserBank(db, senderNum);
        const vault = ensureBankVault(db);
        const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const quotedSender = msg.message?.extendedTextMessage?.contextInfo?.participant;

        // 1. .بنك : يظهر رصيد البنك بكل بضاعة بعددها
        if (cmd === "بنك") {
            const vaultLines = Object.entries(vault)
                .map(([itemName, qty]) => `┃ 📦 *${itemName}:* ${qty} قطعة`)
                .join("\n");
            const totalItemsCount = Object.values(vault).reduce((a, b) => a + b, 0);

            const txt =
                "╔════════════════════════════════════╗\n" +
                `    🏦 *خـزيـنـة وبـنـك ${config.botName}* 🏦\n` +
                "╚════════════════════════════════════╝\n\n" +
                `💰 *رصيدك الحالي:* ${senderUser.balance}sc\n` +
                `📊 *إجمالي البضائع في البنك:* ${totalItemsCount} قطعة\n\n` +
                "📋 *بيان البضائع المتوفرة في البنك:*\n" +
                `${vaultLines}\n\n` +
                `👑 *${config.botName}*`;

            saveDB(db);
            await sock.sendMessage(chatId, { text: txt }, { quoted: msg });
            return true;
        }

        // 2. .مال : يظهر أغنى 10 في الجروب
        if (cmd === "مال") {
            const entries = Object.entries(db.users || {})
                .map(([num, u]) => ({ num, balance: Number(u?.balance || 0) }))
                .sort((a, b) => b.balance - a.balance)
                .slice(0, 10);

            const medals = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];
            const listText = entries.length
                ? entries
                      .map(
                          (u, idx) =>
                              `${medals[idx]} @${u.num} — *${u.balance}sc*`
                      )
                      .join("\n")
                : "لا يوجد أرصدة مسجلة بعد.";

            const mentions = entries.map((u) => `${u.num}@s.whatsapp.net`);
            const txt =
                "╔════════════════════════════════════╗\n" +
                "    💵 *أغـنـى 10 أعـضـاء فـي الـجـروب* 💵\n" +
                "╚════════════════════════════════════╝\n\n" +
                `${listText}\n\n` +
                `👑 *${config.botName}*`;

            saveDB(db);
            await sock.sendMessage(chatId, { text: txt, mentions }, { quoted: msg });
            return true;
        }

        // 3. .يومية : يعطي الواحد يومياً 10sc
        if (cmd === "يومية") {
            const now = Date.now();
            const dayMs = 24 * 60 * 60 * 1000;
            const diff = now - senderUser.lastDaily;

            if (diff < dayMs) {
                const remHours = Math.ceil((dayMs - diff) / (60 * 60 * 1000));
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "    ⏳ *لـقـد اسـتـلـمـت يـومـيـتـك مـسـبـقـاً* ⏳\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `👤 *العضو:* @${senderNum}\n` +
                            `🕒 *الوقت المتبقي:* حوالي ${remHours} ساعة\n` +
                            `👑 *${config.botName}*`,
                        mentions: [sender]
                    },
                    { quoted: msg }
                );
                return true;
            }

            senderUser.balance += 10;
            senderUser.lastDaily = now;
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "    🎁 *مـكـافـأة الـيـومـيـة الـمـبـاركـة* 🎁\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `✅ حصلت على *10sc* كجائزة يومية!\n` +
                        `💰 *رصيدك الجديد:* ${senderUser.balance}sc\n` +
                        `👤 *المستلم:* @${senderNum}\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 4. .متجر : لرؤية البضائع (أرخص حاجة 3000sc)
        if (cmd === "متجر") {
            const lines = STORE_ITEMS.map(
                (it, i) =>
                    `${i + 1}. *${it.name}* (${it.category})\n` +
                    `   💵 *السعر:* ${it.price}sc | 📦 *في البنك:* ${vault[it.name] ?? 0}\n` +
                    `   📝 *الوصف:* ${it.desc}`
            ).join("\n\n");

            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        `    🛒 *مـتـجـر ${config.botName}* 🛒\n` +
                        "╚════════════════════════════════════╝\n\n" +
                        "💡 *لشراء أي سلعة اكتب:* `.شراء اسم السلعة`\n" +
                        "⚡ *ملاحظة:* أقل سعر في المتجر يبدأ من *3000sc*.\n\n" +
                        `${lines}\n\n` +
                        `👑 *${config.botName}*`
                },
                { quoted: msg }
            );
            return true;
        }

        // 5. .شنطتي : البضاعة التي معك وفلوسك كام
        if (cmd === "شنطتي") {
            saveDB(db);
            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        💼 *حـقـيـبـتـك ورصـيـدك* 💼\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *المالك:* @${senderNum}\n` +
                        `💰 *فلوسك الحالية:* ${senderUser.balance}sc\n` +
                        `⚔️ *سلاح:* ${hasWeapon(senderUser) ? "متوفر ✅" : "غير متوفر ❌"}\n` +
                        `🛡️ *درع:* ${hasShield(senderUser) ? "متوفر ✅" : "غير متوفر ❌"}\n\n` +
                        "📦 *البضائع التي معك:*\n" +
                        `${formatBag(senderUser.inventory)}\n\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender]
                },
                { quoted: msg }
            );
            return true;
        }

        // 6. .فلوس @ : يقول للي ممنشنه معه فلوس قد إيه
        if (cmd === "فلوس") {
            const targetJid = mentioned[0] || quotedSender || sender;
            const targetNum = targetJid.split("@")[0].split(":")[0];
            const targetUser = ensureUserBank(db, targetNum);
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        💸 *كـشـف الـرصـيـد الـمـالـي* 💸\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `👤 *العضو:* @${targetNum}\n` +
                        `💰 *الرصيد المتاح:* ${targetUser.balance}sc\n` +
                        `👑 *${config.botName}*`,
                    mentions: [targetJid]
                },
                { quoted: msg }
            );
            return true;
        }

        // 7. .تحويل @ المبلغ : يحول فلوس بعد المنشن بالمبلغ
        if (cmd === "تحويل") {
            const targetJid = mentioned[0] || quotedSender;
            const amountMatch = rest.match(/\b(\d+)\b/);
            const amount = amountMatch ? parseInt(amountMatch[1], 10) : 0;

            if (!targetJid || amount <= 0) {
                await sock.sendMessage(
                    chatId,
                    {
                        text: `⚠️ الاستخدام الصحيح: *${p}تحويل @العضو المبلغ* (مثال: ${p}تحويل @فلان 250)`
                    },
                    { quoted: msg }
                );
                return true;
            }

            const targetNum = targetJid.split("@")[0].split(":")[0];
            if (targetNum === senderNum) {
                await sock.sendMessage(
                    chatId,
                    { text: "⚠️ لا يمكنك تحويل أموال لنفسك!" },
                    { quoted: msg }
                );
                return true;
            }

            if (senderUser.balance < amount) {
                await sock.sendMessage(
                    chatId,
                    {
                        text: `❌ رصيدك غير كافٍ! رصيدك الحالي *${senderUser.balance}sc* والمطلوب *${amount}sc*.`
                    },
                    { quoted: msg }
                );
                return true;
            }

            const targetUser = ensureUserBank(db, targetNum);
            senderUser.balance -= amount;
            targetUser.balance += amount;
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🔄 *تـمـت عـمـلـيـة الـتـحـويـل* 🔄\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `📤 *المرسل:* @${senderNum}\n` +
                        `📥 *المستلم:* @${targetNum}\n` +
                        `💵 *المبلغ المحوّل:* ${amount}sc\n` +
                        `💰 *رصيدك المتبقي:* ${senderUser.balance}sc\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender, targetJid]
                },
                { quoted: msg }
            );
            return true;
        }

        // 8. .سرقة @ : تتطلب سلاحاً وتفشل لو الضحية معه درع
        if (cmd === "سرقة") {
            const targetJid = mentioned[0] || quotedSender;
            if (!targetJid) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ منشن الشخص الذي تريد سرقته: *${p}سرقة @العضو*` },
                    { quoted: msg }
                );
                return true;
            }

            const targetNum = targetJid.split("@")[0].split(":")[0];
            if (targetNum === senderNum) {
                await sock.sendMessage(
                    chatId,
                    { text: "😂 عايز تسرق نفسك؟ خلّيك في حالك يا نجم!" },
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
                            "        ⚔️ *لا يـمـكـنـك الـسـرقـة بـدون سـلاح* ⚔️\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `❌ لازم يكون معاك سلاح من المتجر (*${p}متجر*) عشان تقدر تسرق!\n` +
                            `👤 *العضو:* @${senderNum}`,
                        mentions: [sender]
                    },
                    { quoted: msg }
                );
                return true;
            }

            const targetUser = ensureUserBank(db, targetNum);

            if (hasShield(targetUser)) {
                const penalty = Math.min(senderUser.balance, 150);
                senderUser.balance -= penalty;
                saveDB(db);

                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        🛡️ *فـشـلـت الـسـرقـة! الـضـحـيـة مـعـهـا درع* 🛡️\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `🚫 حاولت سرقة @${targetNum} لكن درعه تصدى للهجوم وفشلت السرقة!\n` +
                            `💸 *غرامة الفشل:* -${penalty}sc\n` +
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
                    {
                        text: `😅 @${targetNum} مطفر ومعهوش ولا مليم يتسرق!`,
                        mentions: [targetJid]
                    },
                    { quoted: msg }
                );
                return true;
            }

            const maxSteal = Math.max(10, Math.floor(targetUser.balance * 0.35));
            const stolen = Math.min(targetUser.balance, Math.floor(Math.random() * maxSteal) + 10);

            targetUser.balance -= stolen;
            senderUser.balance += stolen;
            saveDB(db);

            await sock.sendMessage(
                chatId,
                {
                    text:
                        "╔════════════════════════════════════╗\n" +
                        "        🥷 *تـمـت عـمـلـيـة الـسـرقـة بـنـجـاح* 🥷\n" +
                        "╚════════════════════════════════════╝\n\n" +
                        `🥷 *السارق:* @${senderNum}\n` +
                        `🎯 *الضحية:* @${targetNum}\n` +
                        `💰 *المبلغ المسروق:* +${stolen}sc\n` +
                        `🏦 *رصيدك الآن:* ${senderUser.balance}sc\n` +
                        `👑 *${config.botName}*`,
                    mentions: [sender, targetJid]
                },
                { quoted: msg }
            );
            return true;
        }

        // 9. .رهان المبلغ : إما تكسب أو تخسر
        if (cmd === "رهان") {
            const amount = parseInt(rest.replace(/[^0-9]/g, ""), 10) || 0;
            if (amount <= 0) {
                await sock.sendMessage(
                    chatId,
                    { text: `⚠️ اكتب مبلغ الرهان بشكل صحيح: *${p}رهان 100*` },
                    { quoted: msg }
                );
                return true;
            }

            if (senderUser.balance < amount) {
                await sock.sendMessage(
                    chatId,
                    {
                        text: `❌ رصيدك الحالي *${senderUser.balance}sc* لا يكفي لرهان بقيمة *${amount}sc*.`
                    },
                    { quoted: msg }
                );
                return true;
            }

            const won = Math.random() >= 0.5;
            if (won) {
                senderUser.balance += amount;
                saveDB(db);
                await sock.sendMessage(
                    chatId,
                    {
                        text:
                            "╔════════════════════════════════════╗\n" +
                            "        🎰 *مـبـروك! كـسـبـت الـرهـان* 🎰\n" +
                            "╚════════════════════════════════════╝\n\n" +
                            `👤 *اللاعب:* @${senderNum}\n` +
                            `🎉 *الربح:* +${amount}sc\n` +
                            `💰 *رصيدك الجديد:* ${senderUser.balance}sc\n` +
                            `👑 *${config.botName}*`,
                        mentions: [sender]
                    },
                    { quoted: msg }
                );
            } else {
                senderUser.balance -= amount;
                saveDB(db);
                await sock.sendMessage(
                    chatId,
                    {
                        text:
          
