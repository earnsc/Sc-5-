module.exports = {
    botName: "SC BOT V5 ♛ CHARISMA",
    teamName: "SC TEAM",
    prefix: ".",
    // ضع رقم المطور هنا (مثال: 201212056766)
    owners: ["201212056766"],
    // رقم الربط بالكود تلقائياً إذا أردت، أو اتركه فارغاً ليطلبه منك في الكونسول
    pairingPhone: "",
    channelLink: "https://whatsapp.com/channel/0029VbE5iXp6rsQsGkUuyf0H",

    // أقصى إجراءات لحماية الحساب من الحظر (Anti-Ban)
    antiBan: {
        minDelayMs: 2200,
        maxDelayMs: 5200,
        maxRepliesPerMinute: 18,
        minGapBetweenSameChatMs: 1800,
        forwardDeletedToOwner: true
    }
};
