export async function before(m, { conn, isAdmin, isBotAdmin, isOwner, isROwner, participants }) {
    if (!m.isGroup) return
    if (isAdmin || isOwner || isROwner || m.fromMe) return

    const chat = global.db.data.chats[m.chat]
    if (!chat?.antichannel) return

    const findContext = obj => {
        let cur = obj
        for (let i = 0; i < 10 && cur && typeof cur === 'object'; i++) {
            const keys = Object.keys(cur)
            for (const k of keys) {
                if (cur[k]?.contextInfo) return cur[k].contextInfo
            }
            cur = cur.ephemeralMessage?.message ||
                cur.viewOnceMessage?.message ||
                cur.viewOnceMessageV2?.message ||
                cur.documentWithCaptionMessage?.message
        }
        return null
    }

    const contextInfo = m.msg?.contextInfo || findContext(m.message)

    const fwdNewsletter = contextInfo?.forwardedNewsletterMessageInfo
    const isChannelForward = !!(
        fwdNewsletter?.newsletterJid ||
        String(fwdNewsletter?.newsletterJid || '').endsWith('@newsletter')
    )
    const isNewsletterJid =
        String(m.sender || '').endsWith('@newsletter') ||
        String(contextInfo?.remoteJid || '').endsWith('@newsletter')

    const hasChannelLink = /whatsapp\.com\/channel\/[A-Za-z0-9]+/i.test(m.text || '')

    if (!isChannelForward && !isNewsletterJid && !hasChannelLink) return

    const user = `@${m.sender.split('@')[0]}`
    const groupAdmins = (participants || []).filter(p => p.admin)

    await conn.sendMessage(m.chat, {
        text: `*「 CANAL DETECTADO 」*\n\n《✧》${user} Está prohibido enviar mensajes de canales en este grupo, serás eliminado...`,
        mentions: [m.sender]
    }, { quoted: m })

    if (!isBotAdmin) {
        return conn.sendMessage(m.chat, {
            text: `《✧》 El antichannel está activo pero no puedo eliminarte porque no soy admin.`,
            mentions: groupAdmins.map(v => v.id)
        }, { quoted: m })
    }

    try { await conn.sendMessage(m.chat, { delete: m.key }) } catch {}
    try { await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove') } catch {}

    return true
}