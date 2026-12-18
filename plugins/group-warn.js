import { getMentionTarget, ownerJids, isSameJid } from '../lib/groupuser.js'

let handler = async (m, { conn, text, participants }) => {
    let user = getMentionTarget(m, participants)

    if (!user) return conn.reply(m.chat, '《✧》 Debes mencionar o responder al usuario.', m)

    const normalize = jid => String(jid || '').split(':')[0].toLowerCase()

    const groupInfo = await conn.groupMetadata(m.chat)
    const groupParticipants = groupInfo.participants || participants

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
            matches(conn.user?.id, p) ||
            matches(conn.user?.jid, p)
        ))
    ].filter(Boolean)

    if (botIds.some(id => normalize(id) === normalize(user))) {
        return conn.reply(
            m.chat,
            `🥺 *¡Me porto bien!*\n> _No hace falta que uses comandos de moderación conmigo._`,
            m
        )
    }

    const participant = groupParticipants.find(p =>
        matches(user, p)
    )

    if (participant) {
        user = participant.phoneNumber || participant.id || participant.jid || user
    }

    let users = global.db.data.users
    let chats = global.db.data.chats

    if (!users[user]) users[user] = {}
    if (!chats[m.chat]) chats[m.chat] = {}

    users[user].warn = users[user].warn || 0
    users[user].warnHistory = users[user].warnHistory || []
    chats[m.chat].maxWarns = chats[m.chat].maxWarns || 3

    const groupOwner = groupInfo.owner || m.chat.split('-')[0] + '@s.whatsapp.net'
    const protectedOwners = ownerJids()

    if (isSameJid(user, m.sender)) {
        return conn.reply(m.chat, '❏ No puedes advertirte a ti mismo.', m)
    }

    if (
        isSameJid(user, groupOwner) ||
        protectedOwners.some(x => isSameJid(x, user))
    ) {
        return conn.reply(m.chat, '❏ No puedes advertir a ese usuario.', m)
    }

    let reason = text.replace(/@\d+/g, '').trim() || 'Sin razón'

    users[user].warn++
    users[user].warnHistory.push({
        by: m.sender,
        reason,
        date: new Date().toLocaleString('es-ES')
    })

    let max = chats[m.chat].maxWarns

    if (users[user].warn >= max) {
        await conn.reply(m.chat, `⚠️ @${user.split('@')[0]} alcanzó *${max}/${max}* advertencias y será expulsado.

✦ Razón: ${reason}`, m, { mentions: [user] })

        await conn.groupParticipantsUpdate(m.chat, [user], 'remove')
        users[user].warn = 0
    } else {
        await conn.reply(m.chat, `⚠️ Advertencia para @${user.split('@')[0]}

✦ Razón: ${reason}
✦ Advertencias: *${users[user].warn}/${max}*`, m, { mentions: [user] })
    }
}

handler.help = ['warn']
handler.tags = ['grupo']
handler.command = ['warn']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler