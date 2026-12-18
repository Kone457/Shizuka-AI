var handler = async (m, { conn }) => {
  let texto = Array.isArray(m.mentionedJid) ? m.mentionedJid : []
  let user = texto.length > 0 ? texto[0] : (m.quoted ? m.quoted.sender : false)

  if (!user) {
    return conn.reply(m.chat, `《✧》 *Debes mencionar al usuario que quieras expulsar.*`, m)
  }

  const normalize = jid => String(jid || '').split(':')[0].toLowerCase()

  const groupInfo = await conn.groupMetadata(m.chat)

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
    ...getIds(groupInfo.participants.find(p =>
      matches(conn.user?.id, p) ||
      matches(conn.user?.jid, p)
    ))
  ].filter(Boolean)

  if (botIds.some(id => normalize(id) === normalize(user))) {
    return conn.reply(m.chat, `🥺 *¡Me porto bien!*\n> _No hace falta que uses comandos de moderación conmigo._`, m)
  }

  let participant = groupInfo.participants.find(p => matches(user, p))

  if (participant) {
    const phone = participant.phoneNumber || participant.id || participant.jid
    if (phone) user = phone
  }

  const ownerGroup = groupInfo.owner || `${m.chat.split('-')[0]}@s.whatsapp.net`
  const protectedOwners = globalThis.owner.map(o => `${o[0]}@s.whatsapp.net`)

  if (matches(m.sender, { id: user })) {
    return conn.reply(m.chat, `❏ *No puedes expulsarte a ti mismo.*\n> Menciona a otro usuario.`, m)
  }

  if (matches(ownerGroup, { id: user })) {
    return conn.reply(m.chat, `❏ *No puedo expulsar al propietario del grupo.*`, m)
  }

  if (protectedOwners.some(owner => normalize(owner) === normalize(user))) {
    return conn.reply(m.chat, `❏ *No puedo expulsar a un creador del bot.*`, m)
  }

  if (!participant) {
    const dbUser = globalThis.db?.data?.users?.[user] || globalThis.db?.data?.users?.[`${normalize(user)}@s.whatsapp.net`]
    return conn.reply(m.chat, `✿ *El usuario* ${dbUser?.name || `@${normalize(user).split('@')[0]}`} *ya no está en el grupo.*`, m)
  }

  await conn.groupParticipantsUpdate(m.chat, [user], 'remove')

  const dbUser = globalThis.db?.data?.users?.[user] || globalThis.db?.data?.users?.[`${normalize(user)}@s.whatsapp.net`]

  await conn.reply(m.chat, `✿ *El usuario* ${dbUser?.name || `@${normalize(user).split('@')[0]}`} *ha sido expulsado del grupo correctamente.*\n> La puerta se cerró tras su salida.`, m)
}

handler.help = ['kick']
handler.tags = ['grupo']
handler.command = ['kick']
handler.admin = true
handler.botAdmin = true

export default handler