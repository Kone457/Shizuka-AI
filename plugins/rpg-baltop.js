import { normalizeUserJid } from '../lib/userdb.js'
let handler = async (m, { conn, args }) => {
  if (!db.data.chats[m.chat].economy && m.isGroup) {
    return m.reply(`《✦》Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con:\n» *.on economy*`)
  }

  const unique = new Map()
  for (const [jid, data] of Object.entries(global.db.data.users || {})) {
    if (!data || typeof data !== 'object') continue
    const key = normalizeUserJid(jid)
    const current = unique.get(key)
    if (!current) unique.set(key, { ...data, jid: key })
    else {
      current.coin = Math.max(Number(current.coin) || 0, Number(data.coin) || 0)
      current.bank = Math.max(Number(current.bank) || 0, Number(data.bank) || 0)
      for (const [field, value] of Object.entries(data)) if (current[field] == null) current[field] = value
    }
  }
  const users = [...unique.values()]
  const sorted = users.sort((a, b) => ((b.coin || 0) + (b.bank || 0)) - ((a.coin || 0) + (a.bank || 0)))
  const totalPages = Math.max(1, Math.ceil(sorted.length / 10))
  const page = Math.max(1, Math.min(parseInt(args[0]) || 1, totalPages))
  const startIndex = (page - 1) * 10
  const endIndex = startIndex + 10

  let text = `「✿」Los usuarios con más *Coins* son:\n\n`
  const slice = sorted.slice(startIndex, endIndex)

  for (let i = 0; i < slice.length; i++) {
    const { jid, coin, bank } = slice[i]
    const total = (coin || 0) + (bank || 0)
    let name
    try {
      name = global.db.data.users[jid]?.name?.trim() || await conn.getName(jid).catch(() => jid.split('@')[0])
    } catch {
      name = jid.split('@')[0]
    }
    text += `✰ ${startIndex + i + 1} » *${name}:*\n`
    text += `\t\t Total→ *${total.toLocaleString()} Coins*\n`
  }

  text += `\n> • Página *${page}* de *${totalPages}*`
  await conn.reply(m.chat, text.trim(), m, { mentions: conn.parseMention(text) })
}

handler.help = ['baltop']
handler.tags = ['rpg']
handler.command = ['baltop', 'eboard', 'economyboard']
handler.group = true
handler.register = true


export default handler