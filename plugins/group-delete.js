let handler = async (m, { conn }) => {
    if (!m.quoted) {
        return conn.reply(m.chat, `《✧》 Por favor, cita el mensaje que deseas eliminar.`, m)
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

    const quotedIds = [
        m.quoted.sender,
        m.quoted.participant,
        m.quoted.key?.participant,
        m.quoted.vM?.key?.participant
    ].filter(Boolean)

    if (quotedIds.some(id =>
        botIds.some(bot => normalize(bot) === normalize(id))
    )) {
        return conn.reply(
            m.chat,
            `🥺 *¡Me porto bien!*\n> _No hace falta que uses comandos de moderación conmigo._`,
            m
        )
    }

    try {
        let delet = m.message.extendedTextMessage.contextInfo.participant
        let bang = m.message.extendedTextMessage.contextInfo.stanzaId

        return conn.sendMessage(m.chat, {
            delete: {
                remoteJid: m.chat,
                fromMe: false,
                id: bang,
                participant: delet
            }
        })
    } catch {
        return conn.sendMessage(m.chat, {
            delete: m.quoted.vM.key
        })
    }
}

handler.help = ['delete']
handler.tags = ['group']
handler.command = ['del', 'delete']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler