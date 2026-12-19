let handler = async (m, { conn, args }) => {
  const input = (args[0] || '').trim()
  if (!input) {
    return m.reply('❈ Uso: .follow <jid@newsletter | enlace-canal>')
  }

  let jid = input
  const inviteMatch = input.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i)

  if (inviteMatch && typeof conn.newsletterMetadata === 'function') {
    try {
      const meta = await conn.newsletterMetadata('invite', inviteMatch[1])
      jid = meta?.id || meta?.jid || jid
    } catch (e) {
      console.error('[follow metadata]', e)
      return m.reply('❈ No se pudo resolver el enlace del canal.')
    }
  }

  if (!jid.endsWith('@newsletter')) {
    return m.reply('❈ Proporciona un JID válido terminado en @newsletter.')
  }

  if (typeof conn.newsletterFollow !== 'function') {
    return m.reply('❈ Esta compilación de Baileys no expone newsletterFollow.')
  }

  try {
    await conn.newsletterFollow(jid)
    return m.reply(`❈ Canal seguido: ${jid}`)
  } catch (e) {
    console.error('[follow]', e)
    return m.reply('❈ No se pudo seguir el canal.')
  }
}

handler.help = ['follow']
handler.tags = ['tools']
handler.command = /^follow$/i

export default handler
