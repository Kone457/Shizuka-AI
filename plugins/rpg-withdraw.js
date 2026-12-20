import { getUser } from '../lib/userdb.js'
import { getBotConfig } from '../lib/botconfig.js'
let handler = async (m, { conn, args, usedPrefix, command }) => {
const currency = getBotConfig(conn, 'currency')
if (!db.data.chats[m.chat].economy && m.isGroup) return m.reply(`《✦》Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con el comando:\n» *${usedPrefix}on economy*`)
const user = getUser(global.db.data.users, m.sender)
if (!user) return m.reply('✿ No estás registrado en la base de datos.')
if (!args[0]) return m.reply(`✿ Ingresa la cantidad de *${currency}* que deseas retirar.`)
const count = /^all$/i.test(args[0]) ? Math.floor(Number(user.bank) || 0) : Number(args[0])
if (!Number.isSafeInteger(count) || count <= 0) return m.reply(`✿ Debes retirar una cantidad válida.\n> Ejemplo 1 » *${usedPrefix + command} 25000*\n> Ejemplo 2 » *${usedPrefix + command} all*`)
user.coin = Math.max(0, Number(user.coin) || 0)
user.bank = Math.max(0, Number(user.bank) || 0)
if (user.bank < count) return m.reply(`✿ Solo tienes *${user.bank.toLocaleString()} ${currency}* en el Banco.`)
user.bank -= count
user.coin += count
await m.reply(`✿ Retiraste *${count.toLocaleString()} ${currency}* del banco, ahora podras usarlo pero tambien podran robartelo.`)
}
handler.help = ['retirar']
handler.tags = ['rpg']
handler.command = ['withdraw', 'retirar', 'with']
handler.group = true
export default handler
