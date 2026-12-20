import { getUser, getUserKey } from '../lib/userdb.js'
import { getBotConfig } from '../lib/botconfig.js'
async function handler(m, { conn, args, usedPrefix, command }) {
const currency = getBotConfig(conn, 'currency')
if (!db.data.chats[m.chat].economy && m.isGroup) return m.reply(`《✦》Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}on economy*`)
const mentioned = Array.isArray(m.mentionedJid) ? m.mentionedJid : []
const who = m.quoted?.sender || mentioned[0] || (args[1] ? `${args[1].replace(/[@ .+-]/g, '')}@s.whatsapp.net` : '')
if (!args[0]) return m.reply(`✿ Debes indicar la cantidad de *${currency}* que deseas transferir.\n> Ejemplo » *${usedPrefix + command} 25000 @mencion*`)
if (!who) return m.reply(`✿ Debes mencionar a alguien para transferir *${currency}*.`)
const count = Number(args[0])
if (!Number.isSafeInteger(count) || count < 10) return m.reply(`✿ Ingresa una cantidad válida (mínimo 10).`)
const users = global.db.data.users
const user = getUser(users, m.sender)
const recipient = getUser(users, who)
if (!user) return m.reply('✿ No estás en la base de datos.')
if (!recipient) return m.reply(`✿ El usuario no está en la base de datos.`)
if (getUserKey(users, m.sender) === getUserKey(users, who)) return m.reply('✿ No puedes transferirte Coins a ti mismo.')
user.bank = Math.max(0, Number(user.bank) || 0)
recipient.bank = Math.max(0, Number(recipient.bank) || 0)
if (user.bank < count) return m.reply(`✿ No tienes suficientes *${currency}* en el banco para transferir.`)
user.bank -= count
recipient.bank += count
let name = typeof recipient.name === 'string' && recipient.name.trim() && recipient.name.trim() !== '[object Promise]' ? recipient.name.trim() : ''
if (!name) { try { const n = await conn.getName(who); name = typeof n === 'string' && n.trim() ? n.trim() : who.split('@')[0] } catch { name = who.split('@')[0] } }
await m.reply(`✿ Transferiste *${count.toLocaleString()} ${currency}* a *${name}*\n> Ahora tienes *${user.bank.toLocaleString()} ${currency}* en total en el banco.`, null, { mentions: [who] })
}
handler.help = ['pay']
handler.tags = ['rpg']
handler.command = ['pay', 'coinsgive', 'givecoins']
handler.group = true
export default handler
