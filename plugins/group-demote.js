import { resolveGroupUser, findParticipant, ownerJids, isSameJid } from '../lib/groupuser.js'

const handler = async (m, { conn, command, participants }) => {
  try {
    const groupMetadata = await conn.groupMetadata(m.chat)
    const groupParticipants = groupMetadata.participants || participants

    const raw = m.mentionedJid?.[0] || m.msg?.contextInfo?.mentionedJid?.[0] || m.quoted?.sender

    if (!raw) return conn.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } })

    const normalize = jid => String(jid || '').split(':')[0].toLowerCase()

    const getIds = participant => [
      participant?.id,
      participant?.jid,
      participant?.phoneNumber,
      participant?.lid
    ].filter(Boolean)

    const matches = (jid, participant) => {
      const target = normalize(jid)
      return getIds(participant).some(id => normalize(id) === target)
    }

    const botIds = [
      conn.user?.id,
      conn.user?.jid,
      conn.user?.lid,
      ...getIds(groupParticipants.find(p =>
        matches(conn.user?.id, p) || matches(conn.user?.jid, p)
      ))
    ].filter(Boolean)

    const isBot = jid => botIds.some(id => normalize(id) === normalize(jid))

    let who = resolveGroupUser(groupParticipants, raw)
    if (!who) return conn.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } })

    let participant = findParticipant(groupParticipants, who)
    if (!participant) return conn.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } })

    const isPromote = command === 'promote'

    if (isBot(who) || getIds(participant).some(isBot)) {
      return conn.reply(
        m.chat,
        `🥺 *¡Me porto bien!*\n> _No hace falta que uses comandos de moderación conmigo._`,
        m
      )
    }

    who = resolveGroupUser(groupParticipants, who)

    const protectedOwners = ownerJids()

    if (isPromote) {
      if (participant.admin) return conn.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } })

      await conn.groupParticipantsUpdate(m.chat, [who], 'promote')
      return conn.sendMessage(m.chat, { react: { text: '👍', key: m.key } })
    }

    if (
      protectedOwners.some(x => isSameJid(x, who)) ||
      isSameJid(who, groupMetadata.owner)
    ) {
      return conn.sendMessage(m.chat, { react: { text: '⛔', key: m.key } })
    }

    if (!participant.admin) return conn.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } })

    await conn.groupParticipantsUpdate(m.chat, [who], 'demote')
    return conn.sendMessage(m.chat, { react: { text: '👍', key: m.key } })

  } catch {
    conn.sendMessage(m.chat, { react: { text: '⛔', key: m.key } })
  }
}

handler.help = ['promote', 'demote']
handler.tags = ['grupo']
handler.command = ['promote', 'demote']
handler.admin = true
handler.botAdmin = true

export default handler