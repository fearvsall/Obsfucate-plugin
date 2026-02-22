const { AttachmentBuilder } = require('discord.js');

function randomName(length = 10) {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let result = "";
    for (let i = 0; i < length; i++) {
        result += chars[Math.floor(Math.random() * chars.length)];
    }
    return result;
}

function encodeStrings(code) {
    return code.replace(/"(.*?)"/g, (match, str) => {
        const encoded = str
            .split("")
            .map(c => "\" + c.charCodeAt(0))
            .join("");
        return `"${encoded}"`;
    });
}

function obfuscateLua(code) {
    code = code.replace(/--\[\[.*?\]\]/gs, "");
    code = code.replace(/--.*$/gm, "");
    code = encodeStrings(code);

    const varMap = {};
    code = code.replace(/\blocal\s+([a-zA-Z_][a-zA-Z0-9_]*)/g, (match, name) => {
        if (!varMap[name]) {
            varMap[name] = randomName();
        }
        return "local " + varMap[name];
    });

    for (const original in varMap) {
        const regex = new RegExp("\\b" + original + "\\b", "g");
        code = code.replace(regex, varMap[original]);
    }

    code = code.replace(/\s+/g, " ");

    let junk = "";
    for (let i = 0; i < 5; i++) {
        junk += `local ${randomName()}=${Math.floor(Math.random()*9999)} `;
    }

    return junk + code.trim();
}

module.exports = {
    name: "obfuscate",
    description: "Obfuscates Lua code.",
    async execute(message, args) {
        if (!message.content.startsWith(".obfuscate")) return;

        let luaCode = args.join(" ");

        if (!luaCode && message.attachments.size > 0) {
            const attachment = message.attachments.first();
            const res = await fetch(attachment.url);
            luaCode = await res.text();
        }

        if (!luaCode) {
            return message.reply("Provide Lua code or attach a .lua file.");
        }

        const output = obfuscateLua(luaCode);

        if (output.length > 1900) {
            const file = new AttachmentBuilder(
                Buffer.from(output),
                { name: "protected.lua" }
            );
            return message.reply({ files: [file] });
        }

        return message.reply(`\`\`\`lua\n${output}\n\`\`\``);
    }
};
