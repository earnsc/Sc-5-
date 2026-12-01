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
                        text: `⚠️ اكتب اسم السلعة بعد الأمر، مثال: *${p}شراء سيارة فاخرة* أو *${p}شراء درع*`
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
