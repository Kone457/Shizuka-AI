import { resolveGroupUser, normalizeNum } from '../lib/groupuser.js'

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

let handler = async (m, { conn, args }) => {
  try {
    const id = args?.[0]?.match(/\d+-\d+@g\.us/)?.[0] || m.chat
    const metadata = await conn.groupMetadata(id)
    const participants = metadata.participants || []

    if (!participants.length) {
      return m.reply('❏ No se encontraron participantes en el grupo.')
    }

    const presencia = new Map()
    const normalize = jid => String(jid || '').split(':')[0].toLowerCase()

    const getParticipant = jid => {
      const resolved = resolveGroupUser(participants, jid)
      return participants.find(p => {
        const ids = [p.id, p.jid, p.lid, p.phoneNumber].filter(Boolean)
        return ids.some(x =>
          normalize(x) === normalize(jid) ||
          normalize(x) === normalize(resolved)
        )
      })
    }

    const admins = participants
      .filter(p => p.admin === 'admin' || p.admin === 'superadmin' || p.admin === true)
      .map(p => normalizeNum(resolveGroupUser(participants, p.id || p.jid || p.lid || p.phoneNumber)))

    const listener = update => {
      if (update.id !== id) return

      for (const [jid, data] of Object.entries(update.presences || {})) {
        const state = data.lastKnownPresence
        presencia.set(normalize(jid), state)
      }
    }

    conn.ev.on('presence.update', listener)

    try {
      await conn.presenceSubscribe(id)
      await delay(5000)
    } finally {
      conn.ev.off('presence.update', listener)
    }

    const online = participants
      .map(p => {
        const jid = resolveGroupUser(
          participants,
          p.id || p.jid || p.lid || p.phoneNumber
        )

        const state = presencia.get(normalize(jid)) ||
          getParticipant(jid)?.id && presencia.get(normalize(getParticipant(jid).id))

        return {
          jid,
          state,
          admin: admins.includes(normalizeNum(jid))
        }
      })
      .filter(p => p.jid && ['available', 'composing', 'recording'].includes(p.state))

    const onlineAdmins = online.filter(p => p.admin)
    const onlineUsers = online.filter(p => !p.admin)

    const format = (list, admin = false) => list.map(p =>
      `${admin ? '✰' : '❖'} *@${p.jid.split('@')[0]}*${p.state === 'composing' ? ' _escribiendo_' : p.state === 'recording' ? ' _grabando audio_' : ''}`
    )

    const resultado = [
      `❈ *ESCANEO DE PRESENCIA*`,
      `✿ Grupo: *${metadata.subject || 'Grupo'}*`,
      `✿ Participantes: *${participants.length}*`,
      `✿ En línea detectados: *${online.length}*`,
      '',
      onlineAdmins.length
        ? `✰ *Administradores en línea (${onlineAdmins.length}):*\n${format(onlineAdmins, true).join('\n')}`
        : '✰ *No se detectaron administradores en línea.*',
      '',
      onlineUsers.length
        ? `❈ *Miembros en línea (${onlineUsers.length}):*\n${format(onlineUsers).join('\n')}`
        : '❈ *No se detectaron otros miembros en línea.*',
      '',
      `> ❈ _La presencia depende de los datos que WhatsApp permita recibir._`
    ].join('\n')

    await conn.sendMessage(m.chat, {
      text: resultado,
      contextInfo: {
        mentionedJid: online.map(p => p.jid)
      }
    }, { quoted: m })

    if (m.react) await m.react('👻')

  } catch (error) {
    await m.reply(`❏ *Error durante el escaneo.*\n\n> ${error.message}`)
  }
}

handler.help = ['listonline']
handler.tags = ['group']
handler.command = ['listonline', 'online', 'linea', 'enlinea']
handler.group = true

export default handler
