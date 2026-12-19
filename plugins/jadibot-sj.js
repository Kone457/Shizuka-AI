import ws from 'ws'

let handler = async (m, { conn, args }) => {
  if (!args[0]) return m.reply('✿ Ingresa el enlace del grupo.\nEjemplo: *.sjoin https://chat.whatsapp.com/XXXXXXX*')

  const groupRegex = /chat\.whatsapp\.com\/([0-9A-Za-z]+)/i
  const channelRegex = /whatsapp\.com\/channel\/([0-9A-Za-z_-]+)/i

  const groupMatch = args[0].match(groupRegex)
  const channelMatch = args[0].match(channelRegex)

  if (!groupMatch && !channelMatch) return m.reply('✿ Enlace inválido.')

  let joined = []
  let failed = []

  if (channelMatch) {
    const inviteCode = channelMatch[1]
    let channelJid

    try {
      const meta = await conn.newsletterMetadata('invite', inviteCode)
      channelJid = meta?.id || meta?.jid
      if (!channelJid) throw new Error('No JID')
      await conn.newsletterFollow(channelJid)
      joined.push(conn.user?.id || 'Bot')
    } catch (e) {
      failed.push(conn.user?.id || 'Bot')
    }

    if (global.conns && Array.isArray(global.conns)) {
      for (const sub of global.conns) {
        if (!sub?.ws?.socket || sub.ws.socket.readyState === ws.CLOSED) continue
        try {
          let targetJid = channelJid
          if (!targetJid) {
            const meta = await sub.newsletterMetadata('invite', inviteCode)
            targetJid = meta?.id || meta?.jid
          }
          if (!targetJid) throw new Error('No JID')
          await sub.newsletterFollow(targetJid)
          joined.push(sub.user?.id)
        } catch (e) {
          failed.push(sub.user?.id)
        }
      }
    }
  } else {
    const inviteCode = groupMatch[1]

    try {
      await conn.groupAcceptInvite(inviteCode)
      joined.push(conn.user?.id || 'Bot')
    } catch (e) {
      failed.push(conn.user?.id || 'Bot')
    }

    if (global.conns && Array.isArray(global.conns)) {
      for (const sub of global.conns) {
        if (!sub?.ws?.socket || sub.ws.socket.readyState === ws.CLOSED) continue
        try {
          await sub.groupAcceptInvite(inviteCode)
          joined.push(sub.user?.id)
        } catch (e) {
          failed.push(sub.user?.id)
        }
      }
    }
  }

  let txt = `╭─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╮
🌐 RESULTADO 🌐
Unidos correctamente: *${joined.length}*
Fallidos: *${failed.length}*
╰─ׅ─ׅ┈ ─๋︩︪─❖─๋︩︪─┈─ׅ─ׅ╯`

  if (joined.length) txt += `\n✅ ${joined.join('\n✅ ')}`
  if (failed.length) txt += `\n❌ ${failed.join('\n❌ ')}`

  await conn.sendMessage(m.chat, { text: txt }, { quoted: m })
}

handler.tags = ['serbot']
handler.command = ['sjoin']
handler.owner = true

export default handler
