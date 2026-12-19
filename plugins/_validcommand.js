export async function before(m, { isOwner }) {
  try {
    if (!m.text) return

    const prefixes = [].concat(globalThis.prefix || '.')
    let usedPrefix = ''

    for (const p of prefixes) {
      if (p instanceof RegExp) {
        p.lastIndex = 0
        const r = p.exec(m.text)
        p.lastIndex = 0
        if (r && r.index === 0 && r[0]) {
          usedPrefix = r[0]
          break
        }
      } else if (typeof p === 'string' && p && m.text.startsWith(p)) {
        usedPrefix = p
        break
      }
    }

    if (!usedPrefix) return

    const command = m.text.slice(usedPrefix.length).trim().split(/\s+/)[0].toLowerCase()
    if (!command) return
    if (!/^[a-z0-9áéíóúñ_-]+$/i.test(command)) return

    const chat = globalThis.db.data.chats[m.chat]
    const settings = globalThis.db.data.settings[this.user.jid]

    if (chat?.adminonly && !isOwner) return
    if (settings?.self && !isOwner) return
    if (chat?.bannedGrupo && !isOwner) return
    if (command === 'mute') return

    const test = (c, cmd) => {
      if (c instanceof RegExp) {
        c.lastIndex = 0
        const ok = c.test(cmd)
        c.lastIndex = 0
        return ok
      }
      return c === cmd
    }

    const exists = Object.values(globalThis.plugins || {}).some(plugin => {
      if (!plugin || plugin.disabled || !plugin.command) return false
      const cmds = [].concat(plugin.command)
      return cmds.some(c => test(c, command))
    })

    if (!exists) {
      await m.reply(`《✧》 El comando *${usedPrefix}${command}* no existe.\n Para ver los comandos disponibles.\n> ✰ Usa *${usedPrefix}menu*. `)
    }
  } catch {}
}