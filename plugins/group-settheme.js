const themes = {
  blue: '#075EAF',
  blue2: '#34B7F1',
  emerald: '#008F68',
  emerald2: '#00A884',
  pink: '#E91E63',
  red: '#D32F2F',
  royal: '#673AB7',
  purple: '#9C27B0',
  green: '#128C7E'
}

const toArgb = hex => {
  const value = hex.replace('#', '')
  return parseInt(`FF${value}`, 16) | 0
}

let handler = async (m, { conn, args }) => {
  if (!m.isGroup) return m.reply('❈ Solo disponible en grupos.')

  const option = (args[0] || '').toLowerCase()

  if (option === 'image' || option === 'imagen') {
    if (m.quoted?.mediaType !== 'imageMessage') {
      return m.reply('❈ Responde a una imagen.')
    }

    try {
      const image = await m.quoted.download()
      if (!Buffer.isBuffer(image) || !image.length) {
        return m.reply('❈ No se pudo descargar la imagen.')
      }
      return m.reply('❈ Imagen detectada.')
    } catch {
      return m.reply('❈ Error al procesar la imagen.')
    }
  }

  if (m.quoted?.mediaType === 'imageMessage' && !option) {
    try {
      const image = await m.quoted.download()
      if (!Buffer.isBuffer(image) || !image.length) {
        return m.reply('❈ No se pudo descargar la imagen.')
      }
      return m.reply('❈ Imagen detectada.')
    } catch {
      return m.reply('❈ Error al procesar la imagen.')
    }
  }

  if (!option) {
    return m.reply(
      `❈ *TEMAS DISPONIBLES*\n\n${Object.keys(themes).map(theme => `• ${theme}`).join('\n')}\n\n• *.settheme #RRGGBB*\n• *.settheme reset*`
    )
  }

  if (option === 'reset') {
    try {
      await conn.relayMessage(m.chat, {
        protocolMessage: {
          type: 34,
          chatThemeSetting: {
            clearTheme: true
          }
        }
      }, {
        additionalAttributes: {
          type: 'media'
        }
      })

      return m.reply('❈ Tema del grupo restablecido.')
    } catch {
      return m.reply('❈ Error al actualizar el tema.')
    }
  }

  const color = themes[option] || (/^#[0-9a-f]{6}$/i.test(option) ? option : null)

  if (!color) return m.reply('❈ Tema no válido.')

  const argb = toArgb(color)

  try {
    await conn.relayMessage(m.chat, {
      protocolMessage: {
        type: 34,
        chatThemeSetting: {
          solidColor: {
            backgroundLightArgb: argb,
            backgroundDarkArgb: argb,
            isDoodleEnabled: true
          }
        }
      }
    }, {
      additionalAttributes: {
        type: 'media'
      }
    })

    return m.reply('❈ Tema del grupo actualizado.')
  } catch {
    return m.reply('❈ Error al actualizar el tema.')
  }
}

handler.help = ['settheme']
handler.tags = ['group']
handler.command = /^settheme$/i
handler.group = true

export default handler