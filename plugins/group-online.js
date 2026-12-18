import { resolveGroupUser, normalizeNum } from '../lib/groupuser.js'

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

let handler = async (m, { conn, args }) => {
  let listener

  try {
    const id = args?.[0]?.match(/\d+-\d+@g\.us/)?.[0] || m.chat
    const metadata = await conn.groupMetadata(id)
    const participants = metadata.participants || []

    if (!participants.length) {
      return m.reply('❏ No se encontraron participantes en el grupo.')
    }

    const normalize = jid => String(jid || '').split(':')[0].toLowerCase()
    const presencia = new Map()
    const aliases = new Map()

    const getIds = p => [
      p?.id,
      p?.jid,
      p?.phoneNumber,
      p?.lid
    ].filter(Boolean)

    for (const p of participants) {
      const jid = resolveGroupUser(
        participants,
        p.id || p.jid || p.lid || p.phoneNumber
      )

      if (!jid) continue

      for (const alias of [...getIds(p), jid]) {
        aliases.set(normalize(alias), jid)
      }
    }

    const registerPresence = (jid, data) => {
      const canonical = aliases.get(normalize(jid))
      if (!canonical) return

      const state = typeof data === 'string'
        ? data
        : data?.lastKnownPresence

      if (state) presencia.set(normalize(canonical), state)
    }

    listener = update => {
      if (!update) return

      const updateId = update.id

      if (updateId && update.presences) {
        registerPresence(updateId, update.presences[updateId])

        for (const [jid, data] of Object.entries(update.presences)) {
          registerPresence(jid, data)
        }
      }
    }

    conn.ev.on('presence.update', listener)

    const subscriptions = participants.map(async p => {
      const ids = getIds(p)
      const jid = ids.find(x => x.endsWith('@s.whatsapp.net')) ||
        ids.find(x => x.endsWith('@lid')) ||
        ids[0]

      if (!jid) return

      try {
        await conn.presenceSubscribe(jid)
      } catch {}
    })

    await Promise.allSettled(subscriptions)
    await delay(5000)

    const online = participants
      .map(p => {
        const jid = resolveGroupUser(
          participants,
          p.id || p.jid || p.lid || p.phoneNumber
        )

        if (!jid) return null

        const state = presencia.get(normalize(jid))

        return {
          jid,
          state,
          admin: p.admin === 'admin' ||
            p.admin === 'superadmin' ||
            p.admin === true
        }
      })
      .filter(p => p && [
        'available',
        'composing',
        'recording'
      ].includes(p.state))

    // El usuario que ejecuta el comando está activo.
    const requester = resolveGroupUser(participants, m.sender)

    if (requester && !online.some(p => normalize(p.jid) === normalize(requester))) {
      const participant = participants.find(p =>
        getIds(p).some(x => normalize(x) === normalize(m.sender)) ||
        normalize(resolveGroupUser(participants, p.id || p.jid || p.lid || p.phoneNumber)) === normalize(requester)
      )

      online.push({
        jid: requester,
        state: 'available',
        admin: !!participant?.admin
      })
    }

    const admins = online.filter(p => p.admin)
    const users = online.filter(p => !p.admin)

    const format = list => list.map(p => {
      const state = p.state === 'composing'
        ? ' _escribiendo_'
        : p.state === 'recording'
          ? ' _grabando audio_'
          : ''

      return `❖ *@${p.jid.split('@')[0]}*${state}`
    })

    const resultado = [
      '❈ *ESCANEO DE PRESENCIA*',
      `✿ Grupo: *${metadata.subject || 'Grupo'}*`,
      `✿ Participantes: *${participants.length}*`,
      `✿ En línea detectados: *${online.length}*`,
      '',
      admins.length
        ? `✰ *Administradores activos (${admins.length}):*\n${format(admins).join('\n')}`
        : '✰ *No se detectaron administradores en línea.*',
      '',
      users.length
        ? `❈ *Miembros activos (${users.length}):*\n${format(users).join('\n')}`
        : '❈ *No se detectaron otros miembros en línea.*',
      '',
      '> ❈ _La presencia depende de los datos que WhatsApp permita recibir._'
    ].join('\n')

    await conn.sendMessage(m.chat, {
      text: resultado,
      contextInfo: {
        mentionedJid: online.map(p => p.jid)
      }
    }, { quoted: m })

    if (m.react) await m.react('👻')

  } catch (error) {
    await m.reply(`❏ *Se detectó un fallo durante el escaneo.*\n\n✰ Detalles: ${error.message}`)
  } finally {
    if (listener) conn.ev.off('presence.update', listener)
  }
}

handler.help = ['listonline']
handler.tags = ['group']
handler.command = ['listonline', 'online', 'linea', 'enlinea']
handler.group = true

export default handler
