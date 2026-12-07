const http = require("http");
const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const config = require("./config");

const PORT = process.env.PORT || 8080;
const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("SC BOT V5 is running");
});

server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.log(`⚠️ المنفذ ${PORT} مشغول بالفعل؛ سيتم متابعة تشغيل البوت.`);
    } else {
        console.log("⚠️ خطأ في خادم HTTP:", err.message);
    }
});

server.listen(PORT, "0.0.0.0", () => {
    console.log(`HTTP health server listening on port ${PORT}`);
});

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const randomDelay = (min = config.antiBan.minDelayMs, max = config.antiBan.maxDelayMs) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

function normalizePhone(raw) {
    return String(raw || "").replace(/[^0-9]/g, "");
}

function askPhoneNumber(promptText) {
    return new Promise((resolve) => {
        if (!process.stdin.isTTY && !process.stdin.readable) {
            resolve("");
            return;
        }
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        rl.question(promptText, (answer) => {
            rl.close();
            resolve(normalizePhone(answer));
        });
    });
}

const messageStore = new Map();
function cacheMessage(msg) {
    if (!msg?.key?.id || !msg?.message) return;
    messageStore.set(`${msg.key.remoteJid}:${msg.key.id}`, {
        key: msg.key,
        message: msg.message,
        pushName: msg.pushName || "مستخدم",
        timestamp: Date.now()
    });
    if (messageStore.size > 2500) {
        const oldestKey = messageStore.keys().next().value;
        messageStore.delete(oldestKey);
    }
}

function extractMessageText(messageObj) {
    if (!messageObj) return "[محتوى غير نصي أو وسائط]";
    return (
        messageObj.conversation ||
        messageObj.extendedTextMessage?.text ||
        messageObj.imageMessage?.caption ||
        messageObj.videoMessage?.caption ||
        messageObj.documentMessage?.caption ||
        (messageObj.imageMessage ? "[صورة]" : null) ||
        (messageObj.videoMessage ? "[فيديو]" : null) ||
        (messageObj.audioMessage ? "[مقطع صوتي]" : null) ||
        (messageObj.stickerMessage ? "[ملصق]" : null) ||
        (messageObj.contactMessage ? `[جهة اتصال: ${messageObj.contactMessage.displayName || ""}]` : null) ||
        "[رسالة أخرى]"
    );
}

const dbPath = path.join(__dirname, "database.json");
let cachedDB = null;
let saveTimer = null;

function createDefaultDB() {
    return {
        users: {},
        groups: {},
        bannedUsers: [],
        subBots: [],
        eliteMode: false,
        aiEnabled: true,
        aiDiscussion: false,
        aiOpenChat: false,
        aiMemory: [],
        stats: {
            totalMessages: 0,
            daily: {},
            weekly: {},
            activityHours: {}
        }
    };
}

function loadDB() {
    if (cachedDB) return cachedDB;

    let data = createDefaultDB();
    if (fs.existsSync(dbPath)) {
        try {
            const parsed = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
            data = { ...data, ...parsed };
        } catch (_) {
            data = createDefaultDB();
        }
    }

    data.users ||= {};
    data.groups ||= {};
    data.bannedUsers ||= [];
    data.subBots ||= [];
    data.aiMemory ||= [];
    data.stats ||= { totalMessages: 0, daily: {}, weekly: {}, activityHours: {} };
    if (typeof data.aiEnabled !== "boolean") data.aiEnabled = true;
    if (typeof data.aiDiscussion !== "boolean") data.aiDiscussion = false;
    if (typeof data.aiOpenChat !== "boolean") data.aiOpenChat = false;

    cachedDB = data;
    return cachedDB;
}

function saveDB(db = cachedDB) {
    if (!db) return;
    cachedDB = db;
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
        saveTimer = null;
        try {
            fs.writeFileSync(dbPath, JSON.stringify(cachedDB, null, 2));
        } catch (err) {
            console.log("⚠️ خطأ أثناء حفظ database.json:", err.message);
        }
    }, 1000);
}

let globalReplyTimestamps = [];
const lastChatReplyAt = new Map();

function canSendAntiBan(chatId) {
    const now = Date.now();
    globalReplyTimestamps = globalReplyTimestamps.filter((t) => now - t < 60000);
    if (globalReplyTimestamps.length >= config.antiBan.maxRepliesPerMinute) {
        return false;
    }
    const prevChatTime = lastChatReplyAt.get(chatId) || 0;
    if (now - prevChatTime < config.antiBan.minGapBetweenSameChatMs) {
        return false;
    }
    globalReplyTimestamps.push(now);
    lastChatReplyAt.set(chatId, now);
    return true;
}

const modules = {};
const commandsDir = path.join(__dirname, "commands");
if (fs.existsSync(commandsDir)) {
    for (const file of fs.readdirSync(commandsDir).filter((f) => f.endsWith(".js")).sort()) {
        modules[file] = require(path.join(commandsDir, file));
    }
}

const authDir = path.join(__dirname, "auth_session");
let activeSocketStarting = false;
let pairingRequestedForCurrentSocket = false;
let pairingAttempts = 0;

async function startBot() {
    if (activeSocketStarting) return;
    activeSocketStarting = true;
    pairingRequestedForCurrentSocket = false;

    let shouldRestart = false;

    try {
        loadDB();
        const { state, saveCreds } = await useMultiFileAuthState(authDir);
        const { version } = await fetchLatestBaileysVersion();

        let targetPhone = normalizePhone(process.env.PHONE || config.pairingPhone || "");
        if (!state.creds.registered && targetPhone.length < 8) {
            targetPhone = await askPhoneNumber(
                "\n📱 أدخل رقم الهاتف بصيغة دولية بدون + (مثال: 201212056766): "
            );
        }

        const sock = makeWASocket({
            version,
            logger: pino({ level: "silent" }),
            auth: state,
            printQRInTerminal: false,
            browser: ["Ubuntu", "Chrome", "22.04.4"],
            markOnlineOnConnect: false,
            syncFullHistory: false,
            connectTimeoutMs: 60000,
            defaultQueryTimeoutMs: 60000
        });

        sock.ev.on("creds.update", saveCreds);

        sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
            if (
                connection === "connecting" &&
                !sock.authState.creds.registered &&
                targetPhone.length >= 8 &&
                !pairingRequestedForCurrentSocket &&
                pairingAttempts < 3
            ) {
                pairingRequestedForCurrentSocket = true;
                pairingAttempts += 1;
                try {
                    await sleep(4000);
                    const rawCode = await sock.requestPairingCode(targetPhone);
                    const cleanCode = String(rawCode || "").trim().toUpperCase();
                    const formatted = cleanCode.match(/.{1,4}/g)?.join("-") || cleanCode;
                    console.log("\n╔══════════════════════════════════════════╗");
                    console.log(`  🔐 كود الربط للرقم (${targetPhone}):`);
                    console.log(`  👉  ${formatted}`);
                    console.log("  أدخله فوراً في واتساب خلال دقيقة واحدة");
                    console.log("╚══════════════════════════════════════════╝\n");
                } catch (err) {
                    pairingRequestedForCurrentSocket = false;
                    console.log("❌ تعذر إصدار كود الربط:", err?.message || err);
                }
            }

            if (connection === "open") {
                pairingAttempts = 0;
                console.log(`\n✅ تم تشغيل ${config.botName} بنجاح ومتصل الآن!\n`);
            } else if (connection === "close") {
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                console.log(`⚠️ تم إغلاق الاتصال (Status: ${statusCode || "غير معروف"})`);

                if (statusCode === DisconnectReason.loggedOut) {
                    console.log("❌ تم تسجيل الخروج من الجلسة. احذف مجلد auth_session وأعد التشغيل.");
                    return;
                }

                if (!sock.authState.creds.registered && pairingAttempts >= 3) {
                    console.log("⚠️ تم تنظيف جلسة الربط غير المكتملة؛ أعد التشغيل لإصدار كود جديد.");
                    fs.rmSync(authDir, { recursive: true, force: true });
                    pairingAttempts = 0;
                    return;
                }

                shouldRestart = true;
            }
        });

        sock.ev.on("messages.update", async (updates) => {
            if (!config.antiBan.forwardDeletedToOwner) return;
            for (const item of updates) {
                const isProtocolDelete =
                    item.update?.message === null ||
                    item.update?.messageStubType === 1 ||
                    item.update?.messageStubType === 7;
                if (!isProtocolDelete) continue;

                const cacheKey = `${item.key.remoteJid}:${item.key.id}`;
                const cached = messageStore.get(cacheKey);
                if (!cached) continue;

                const deletedBy = item.key.participant || item.key.remoteJid;
                const deletedNum = deletedBy.split("@")[0].split(":")[0];
                const contentText = extractMessageText(cached.message);

                const ownerAlert =
                    "╔══════════════════════════════╗\n" +
                    "   🗑️ *ر صـد ر سـالـة مـحـذوفـة* 🗑️\n" +
                    "╚══════════════════════════════╝\n\n" +
                    `👤 *المرسل:* ${cached.pushName} (@${deletedNum})\n` +
                    `📍 *المحادثة:* ${item.key.remoteJid}\n` +
                    `📝 *المحتوى:*\n${contentText}\n\n` +
                    `👑 *${config.botName}*`;

                for (const ownerNum of config.owners) {
                    const ownerJid = `${ownerNum.replace(/[^0-9]/g, "")}@s.whatsapp.net`;
                    await sleep(1500);
                    await sock.sendMessage(ownerJid, { text: ownerAlert }).catch(() => {});
                }
            }
        });

        setInterval(async () => {
            const db = loadDB();
            const prayerMsg =
                "╔══════════════════════════════════╗\n" +
                "     🕌 *تـذكـيـر الـسـاعـة الـمـبـارك* 🕌\n" +
                "╚══════════════════════════════════╝\n\n" +
                "✨ *اللهم صل وسلم وبارك على سيدنا محمد صلى الله عليه وسلم* ✨\n" +
                `👑 *${config.botName}*`;

            for (const [jid, g] of Object.entries(db.groups)) {
                if (g.prayersHourly && !g.sleeping) {
                    await sleep(randomDelay(1800, 3500));
                    await sock.sendMessage(jid, { text: prayerMsg }).catch(() => {});
                }
            }
        }, 60 * 60 * 1000);

        sock.ev.on("messages.upsert", async ({ messages, type }) => {
            if (type !== "notify") return;
            const msg = messages[0];
            if (!msg?.message || msg.key.fromMe) return;

            cacheMessage(msg);

            const db = loadDB();
            const chatId = msg.key.remoteJid;
            const isGroup = chatId.endsWith("@g.us");
            const sender = msg.key.participant || chatId;
            const senderNum = sender.split("@")[0].split(":")[0];
            const isOwner = config.owners.includes(senderNum);

            if (!isOwner && db.bannedUsers.includes(senderNum)) return;

            const nowObj = new Date();
            const todayKey = nowObj.toISOString().slice(0, 10);
            const weekStart = new Date(nowObj);
            weekStart.setDate(nowObj.getDate() - nowObj.getDay());
            const weekKey = weekStart.toISOString().slice(0, 10);

            db.stats.totalMessages += 1;
            db.stats.daily[todayKey] ||= {};
            db.stats.daily[todayKey][senderNum] = (db.stats.daily[todayKey][senderNum] || 0) + 1;

            db.stats.weekly[weekKey] ||= {};
            db.stats.weekly[weekKey][senderNum] = (db.stats.weekly[weekKey][senderNum] || 0) + 1;

            db.stats.activityHours[todayKey] ||= {};
            if (!Array.isArray(db.stats.activityHours[todayKey][senderNum])) {
                db.stats.activityHours[todayKey][senderNum] = [];
            }
            const currentHour = nowObj.getHours();
            if (!db.stats.activityHours[todayKey][senderNum].includes(currentHour)) {
                db.stats.activityHours[todayKey][senderNum].push(currentHour);
            }

            if (isGroup) {
                db.groups[chatId] ||= {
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
            saveDB(db);

            if (db.eliteMode && !isOwner) return;

            const groupCfg = isGroup ? db.groups[chatId] : null;
            const rawText = (
                msg.message.conversation ||
                msg.message.extendedTextMessage?.text ||
                msg.message.imageMessage?.caption ||
                ""
            ).trim();

            if (isGroup && groupCfg?.sleeping && !isOwner && rawText !== `${config.prefix}اصحي`) {
                return;
            }

            if (!canSendAntiBan(chatId)) return;

            await sock.sendPresenceUpdate("composing", chatId).catch(() => {});
            await sleep(randomDelay());
            await sock.sendPresenceUpdate("paused", chatId).catch(() => {});

            const ctx = {
                sock,
                msg,
                db,
                saveDB,
                chatId,
                isGroup,
                sender,
                senderNum,
                isOwner,
                body: rawText,
                config,
                messageStore,
                extractMessageText
            };

            for (const file of Object.keys(modules)) {
                const mod = modules[file];
                const handler = typeof mod?.onMessage === "function"
                    ? mod.onMessage
                    : (typeof mod === "function" ? mod : null);

                if (handler) {
                    const handled = await handler(ctx);
                    if (handled) break;
                }
            }
        });
    } finally {
        activeSocketStarting = false;
    }

    if (shouldRestart) {
        await sleep(5000);
        startBot();
    }
}

startBot();
