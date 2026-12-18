
import { resolveGroupUser, findParticipant, ownerJids, isSameJid } from '../lib/groupuser.js'

const spamCounts = new Map()
const MAX_SPAM = 5

let handler = async (m, { conn, text, isAdmin, isOwner, command, participants }) => {
    if (!m.isGroup) return m.reply('✿ *Este comando solo se puede usar en grupos*')
    if (!isAdmin && !isOwner) return m.reply('✿ *Solo administradores pueden usar este comando*')

    const groupInfo = await conn.groupMetadata(m.chat)
    const groupParticipants = groupInfo.participants || participants

    let raw = m.mentionedJid?.[0] || m.quoted?.sender || (text ? text.replace(/[^0-9]/g, '') + '@s.whatsapp.net' : false)

    if (!raw) return m.reply('✿ *Etiqueta o responde al mensaje del usuario que deseas silenciar*')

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

    if (botIds.some(id => normalize(id) === normalize(raw))) {
        return m.reply(`🥺 *¡Me porto bien!*\n> _No hace falta que uses comandos de moderación conmigo._`)
    }

    let who = resolveGroupUser(groupParticipants, raw)
    if (!who) return m.reply('✿ *El usuario no pertenece al grupo.*')

    const participant = findParticipant(groupParticipants, who)
    if (!participant) return m.reply('✿ *El usuario no pertenece al grupo.*')

    const ownerGroup = groupInfo.owner || m.chat.split('-')[0] + '@s.whatsapp.net'
    const protectedOwners = ownerJids()

    if (isSameJid(who, ownerGroup) || protectedOwners.some(x => isSameJid(x, who))) {
        return m.reply('❏ No puedes usar este comando con mi creador.')
    }

    let chat = global.db.data.chats[m.chat]
    if (!chat.mutedUsers) chat.mutedUsers = []

    const countKey = `${m.chat}:${normalize(who)}`

    if (/^(mute|silenciar)$/i.test(command)) {
        if (chat.mutedUsers.some(x => isSameJid(x, who))) {
            return m.reply('✿ *Este usuario ya está silenciado en este grupo*')
        }

        spamCounts.delete(countKey)
        chat.mutedUsers.push(who)

        await conn.reply(m.chat, `✿ *@${who.split('@')[0]} ha sido silenciado.*
> *Todos sus mensajes serán eliminados automáticamente.*`, m, { mentions: [who] })
    } else {
        if (!chat.mutedUsers.some(x => isSameJid(x, who))) {
            return m.reply('✿ *Este usuario no está silenciado en este grupo*')
        }

        chat.mutedUsers = chat.mutedUsers.filter(u => !isSameJid(u, who))
        spamCounts.delete(countKey)

        await conn.reply(m.chat, `✿ *@${who.split('@')[0]} ha sido desilenciado.*`, m, { mentions: [who] })
    }
}

handler.before = async function (m, { conn, chat, isBotAdmin }) {
    if (!m.isGroup || m.fromMe || !isBotAdmin) return false
    if (!Array.isArray(chat.mutedUsers) || !chat.mutedUsers.length) return false

    const muted = chat.mutedUsers.find(x => isSameJid(x, m.sender))
    if (!muted) return false

    try {
        await conn.sendMessage(m.chat, { delete: m.key })
    } catch {
        return true
    }

    const key = `${m.chat}:${String(m.sender).split(':')[0].toLowerCase()}`
    const count = (spamCounts.get(key) || 0) + 1

    spamCounts.set(key, count)

    if (count >= MAX_SPAM) {
        try {
            const groupInfo = await conn.groupMetadata(m.chat)
            const normalize = jid => String(jid || '').split(':')[0].toLowerCase()

            const getIds = p => [
                p?.id,
                p?.jid,
                p?.phoneNumber,
                p?.lid
            ].filter(Boolean)

            const target = groupInfo.participants.find(p =>
                getIds(p).some(id =>
                    normalize(id) === normalize(m.sender)
                )
            )

            const bot = groupInfo.participants.find(p =>
                getIds(p).some(id =>
                    normalize(id) === normalize(conn.user?.id) ||
                    normalize(id) === normalize(conn.user?.jid)
                )
            )

            const ownerGroup = groupInfo.owner || `${m.chat.split('-')[0]}@s.whatsapp.net`
            const protectedOwners = ownerJids()

            const protectedUser =
                target && (
                    getIds(target).some(id =>
                        getIds(bot).some(botId => normalize(id) === normalize(botId))
                    ) ||
                    getIds(target).some(id => normalize(id) === normalize(ownerGroup)) ||
                    protectedOwners.some(owner =>
                        getIds(target).some(id => normalize(id) === normalize(owner))
                    )
                )

            if (!target || protectedUser) {
                spamCounts.delete(key)
                return true
            }

            await conn.reply(
                m.chat,
                `🚫 *¡ALTO, NO MÁS SPAM!*\n\n@${m.sender.split('@')[0]} has enviado demasiados mensajes estando silenciado.\n\n> Se han eliminado ${MAX_SPAM} mensajes y serás expulsado del grupo.`,
                null,
                { mentions: [m.sender] }
            )

            const jid = target.phoneNumber || target.id || target.jid || m.sender

            await conn.groupParticipantsUpdate(m.chat, [jid], 'remove')

            chat.mutedUsers = chat.mutedUsers.filter(x => !isSameJid(x, m.sender))
            spamCounts.delete(key)
        } catch {}
    }

    return true
}

handler.help = ['mute @user', 'unmute @user']
handler.tags = ['grupo']
handler.command = /^(mute|silenciar|unmute|desilenciar)$/i
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
