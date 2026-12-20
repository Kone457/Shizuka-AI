
let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) {
        return conn.reply(m.chat, `╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼☁️ 𝐑𝐄𝐏𝐎𝐑𝐓𝐄 𝐃𝐄 𝐄𝐑𝐑𝐎𝐑 ☁️╮
┃֪࣪
├ׁ̟̇❍✎ ✖️ USO DEL COMANDO
├ׁ̟̇❍✎ ${usedPrefix + command} <mensaje>
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯`, m)
    }

    if (text.length < 10) return conn.reply(m.chat, "⚠️ El reporte debe tener mínimo 10 caracteres.", m)
    if (text.length > 1000) return conn.reply(m.chat, "⚠️ El reporte no puede superar los 1000 caracteres.", m)

    const owners = [...new Set((global.owner || []).map(([number]) => String(number).replace(/\D/g, '')).filter(Boolean))]

    const reporte = `╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼☁️ 𝐑𝐄𝐏𝐎𝐑𝐓𝐄 𝐃𝐄 𝐄𝐑𝐑𝐎𝐑 ☁️╮
┃֪࣪
├ׁ̟̇❍✎ 👤 Usuario: ${m.pushName || 'Anónimo'}
├ׁ̟̇❍✎ 📱 Número: wa.me/${m.sender.split('@')[0].split(':')[0]}
┃֪࣪
├ׁ̟̇❍✎ 📝 REPORTE:
${text}
${m.quoted?.text ? `┃֪࣪\n├ׁ̟̇❍✎ 💬 Mensaje citado:\n${m.quoted.text}` : ''}
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯`

    try {
        if (!owners.length) throw new Error('No hay owners configurados')

        for (const number of owners) {
            await conn.sendMessage(`${number}@s.whatsapp.net`, { text: reporte })
        }

        m.reply(`╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
╭╼☁️ 𝐑𝐄𝐏𝐎𝐑𝐓𝐄 𝐄𝐍𝐕𝐈𝐀𝐃𝐎 ☁️╮
┃֪࣪
├ׁ̟̇❍✎ 📨 Tu mensaje fue enviado
├ׁ̟̇❍✎ a los propietarios del bot
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯`)
    } catch (e) {
        m.reply("❌ Error enviando el reporte a los propietarios.")
    }
}

handler.help = ['reportar']
handler.tags = ['info']
handler.command = ['reporte', 'report', 'reportar']

export default handler
