import { performance } from 'perf_hooks'
import { exec } from 'child_process'

let handler = async (m, { conn, usedPrefix }) => {
  const timestamp = performance.now()

  const usuario = await conn.getName(m.sender)
  const aleatorio = Math.random() < 0.3

  if (aleatorio) {
    return conn.reply(
      m.chat,
      `😾 ¡Mejor veamos tu ping!\n> ${usedPrefix}ping @${m.sender.split('@')[0]}`,
      m,
      { mentions: [m.sender] }
    )
  }

  exec('neofetch --stdout', (error, stdout, stderr) => {
    const latensi = performance.now() - timestamp

    conn.reply(
      m.chat,
      `🥍 ¡Pong!\n> Tiempo ⴵ ${Math.floor(latensi)} ms`,
      m
    )
  })
}

handler.help = ['ping']
handler.tags = ['info']
handler.command = ['ping', 'p']

export default handler