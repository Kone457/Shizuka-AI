export async function before(m, { groupMetadata }) {
  if (!m.text || !globalThis.prefix.test(m.text)) return

  const usedPrefix = globalThis.prefix.exec(m.text)[0]
  const command = m.text.slice(usedPrefix.length).trim().split(/\s+/)[0].toLowerCase()

  const validCommand = (command, plugins) => {
    for (const plugin of Object.values(plugins)) {
      if (!plugin?.command) continue

      const cmds = Array.isArray(plugin.command) ? plugin.command : [plugin.command]

      const found = cmds.some(c =>
        c instanceof RegExp ? c.test(command) : c === command
      )

      if (found) return true
    }
    return false
  }

  const chat = globalThis.db.data.chats[m.chat]
  const id = this.user.jid
  const settings = globalThis.db.data.settings[id]
  const owner = [...globalThis.owner.map(([number]) => number)]
    .map(v => v.replace(/[^0-9]/g, '') + '@s.whatsapp.net')
    .includes(m.sender)

  if (chat.adminonly) return
  if (settings.self) return
  if (!command) return
  if (command === 'mute') return
  if (chat.bannedGrupo && !owner) return

  if (!/^[a-z0-9áéíóúñ_-]+$/i.test(command)) return

  if (!validCommand(command, globalThis.plugins)) {
    await m.reply(`《✧》 El comando *${usedPrefix}${command}* no existe.\n Para ver los comandos disponibles.\n> ✰ Usa *${usedPrefix}menu*. `)
  }
}