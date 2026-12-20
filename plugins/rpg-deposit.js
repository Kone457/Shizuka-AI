import { getUser } from '../lib/userdb.js'
import { getBotConfig } from '../lib/botconfig.js'
let handler = async (m, { conn, args, usedPrefix, command }) => {
const currency = getBotConfig(conn, 'currency')
if (!db.data.chats[m.chat].economy && m.isGroup) return m.reply(`《✦》Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}on economy*`)
const user = getUser(global.db.data.users, m.sender)
if (!user) return m.reply('✿ No estás registrado en la base de datos.')
if (!args[0]) return m.reply(`✿ Ingresa la cantidad de *${currency}* que deseas Depositar.`)
const count = /^all$/i.test(args[0]) ? Math.floor(Number(user.coin) || 0) : Number(args[0])
if (!Number.isFinite(count) || !Number.isInteger(count) || count <= 0) return m.reply(`✿ Debes depositar una cantidad válida.\n> Ejemplo 1 » *${usedPrefix + command} 25000*\n> Ejemplo 2 » *${usedPrefix + command} all*`)
user.coin = Math.max(0, Number(user.coin) || 0)
user.bank = Math.max(0, Number(user.bank) || 0)
if (user.coin < count) return m.reply(`✧ Solo tienes *${user.coin.toLocaleString()} ${currency}* en la Cartera.`)
user.coin -= count
user.bank += count
await m.reply(`✿ Depositaste *${count.toLocaleString()} ${currency}* en el banco, ya no podran robartelo.`)
}
handler.help = ['depositar']
handler.tags = ['rpg']
handler.command = ['deposit', 'depositar', 'd', 'dep']
handler.group = true
export default handler