import { getUser } from '../lib/userdb.js'
let handler = async (m, { conn, usedPrefix, command, args }) => {
  if (!db.data.chats[m.chat].economy && m.isGroup) {
    return m.reply(`《✦》Los comandos de *Economía* están desactivados en este grupo.\n\nUn *administrador* puede activarlos con:\n» *${usedPrefix}on economy*`)
  }
  if (!m.quoted) return m.reply("✿ Debes responder al mensaje del usuario al que quieres donar.")
  let target = m.quoted.sender
  if (!target) return m.reply("✿ No se pudo identificar al usuario al que respondiste.")
  if (!args[0]) return m.reply(`✿ Uso correcto:\n» *${usedPrefix + command} cantidad* respondiendo al usuario`)
  let cantidad = parseInt(args[0])
  if (isNaN(cantidad) || cantidad <= 0) return m.reply("✿ Ingresa una cantidad válida.")
  let user = getUser(global.db.data.users, m.sender)
  let receptor = getUser(global.db.data.users, target)
  if (!receptor) return m.reply("✿ El usuario no está registrado en la base de datos.")
  if (user === receptor) return m.reply("✿ No puedes donarte Coins a ti mismo.")
  user.coin = Math.max(0, Number(user.coin) || 0)
  receptor.coin = Math.max(0, Number(receptor.coin) || 0)
  if (user.coin < cantidad) return m.reply("✿ No tienes suficientes Coins para donar esa cantidad.")
  user.coin -= cantidad
  receptor.coin += cantidad
  await conn.reply(m.chat, `✿ Has donado *${cantidad.toLocaleString()} Coins* a @${target.split("@")[0]}`, m, { mentions: [target] })
}

handler.help = ['donar']
handler.tags = ['rpg']
handler.command = ['donar']
handler.group = true

export default handler