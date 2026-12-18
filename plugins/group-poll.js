var handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return conn.reply(m.chat, `《✧》 Escribe el título y las opciones separadas por |.`, m)

  let [title, ...options] = text.split('|').map(v => v.trim()).filter(Boolean)

  if (!title || options.length < 2) {
    return conn.reply(m.chat, `《✧》 Debes escribir un título y al menos 2 opciones.`, m)
  }

  if (options.length > 12) {
    return conn.reply(m.chat, `《✧》 Máximo 12 opciones.`, m)
  }

  await conn.sendMessage(m.chat, {
    poll: {
      name: title,
      values: options,
      selectableCount: 1
    }
  }, { quoted: m })
}

handler.help = ['poll']
handler.tags = ['grupo']
handler.command = ['poll']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler