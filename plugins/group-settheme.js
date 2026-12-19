import { unlink } from 'node:fs/promises'
import { encryptedStream } from '@whiskeysockets/baileys'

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

let handler = async (m, { conn, args, isBotAdmin }) => {
  if (!m.isGroup) return m.reply('❈ Solo disponible en grupos.')
  if (isBotAdmin === false) return m.reply('❈ El bot necesita ser administrador.')

  const option = (args[0] || '').toLowerCase()
  const isImageReply = m.quoted?.mediaType === 'imageMessage'

  if (option === 'image' || option === 'imagen' || (isImageReply && !option)) {
    if (!isImageReply) return m.reply('❈ Responde a una imagen.')

    let encFilePath
    try {
      const image = await m.quoted.download()
      if (!Buffer.isBuffer(image) || !image.length) {
        return m.reply('❈ No se pudo descargar la imagen.')
      }

      const stream = await encryptedStream(image, 'chat-wallpaper-image', {
        logger: conn.logger
      })
      encFilePath = stream.encFilePath

      const uploaded = await conn.waUploadToServer(encFilePath, {
        mediaType: 'chat-wallpaper-image',
        fileEncSha256B64: stream.fileEncSha256.toString('base64')
      })

      if (!uploaded?.directPath) {
        return m.reply('❈ No se pudo obtener directPath al subir la imagen.')
      }

      await conn.relayMessage(m.chat, {
        protocolMessage: {
          type: 34,
          chatThemeSetting: {
            settingTimestampMs: Date.now(),
            customImage: {
              directPath: uploaded.directPath,
              mediaKey: stream.mediaKey,
              fileEncSha256: stream.fileEncSha256,
              fileSha256: stream.fileSha256,
              dimLevel: 0
            }
          }
        }
      }, {})

      return m.reply('❈ Tema del grupo actualizado con la imagen.')
    } catch (e) {
      console.error('[settheme image]', e)
      return m.reply('❈ Error al aplicar la imagen como tema.')
    } finally {
      if (encFilePath) await unlink(encFilePath).catch(() => {})
    }
  }

  if (!option) {
    return m.reply(
      `❈ *TEMAS DISPONIBLES*\n\n${Object.keys(themes).map(theme => `• ${theme}`).join('\n')}\n\n• *.settheme #RRGGBB*\n• *.settheme image* (respondiendo a una imagen)\n• *.settheme reset*`
    )
  }

  if (option === 'reset') {
    try {
      await conn.relayMessage(m.chat, {
        protocolMessage: {
          type: 34,
          chatThemeSetting: {
            settingTimestampMs: Date.now(),
            clearTheme: true
          }
        }
      }, {})

      return m.reply('❈ Tema del grupo restablecido.')
    } catch (e) {
      console.error('[settheme reset]', e)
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
          settingTimestampMs: Date.now(),
          solidColor: {
            backgroundLightArgb: argb,
            backgroundDarkArgb: argb,
            isDoodleEnabled: true
          }
        }
      }
    }, {})

    return m.reply('❈ Tema del grupo actualizado.')
  } catch (e) {
    console.error('[settheme]', e)
    return m.reply('❈ Error al actualizar el tema.')
  }
}

handler.help = ['settheme']
handler.tags = ['group']
handler.command = /^settheme$/i
handler.group = true

export default handler
