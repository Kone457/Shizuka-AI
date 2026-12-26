import fs from 'fs'
import path from 'path'

let handler = async (m, { conn }) => {
  const filePath = path.join(process.cwd(), 'artefacto.zip')

  if (!fs.existsSync(filePath)) {
    return await conn.sendMessage(
      m.chat,
      { text: `《✧》 No se encontró el archivo artefacto.zip.` },
      { quoted: m }
    )
  }

  try {
    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } })

    const sizeMB = (fs.statSync(filePath).size / (1024 * 1024)).toFixed(2)

    await conn.sendMessage(
      m.chat,
      {
        document: fs.createReadStream(filePath),
        mimetype: 'application/zip',
        fileName: 'artefacto.zip',
        caption: `*✿ Aquí tienes...*\n\n📌 artefacto.zip\n📦 Tamaño: ${sizeMB} MB`
      },
      { quoted: m }
    )

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } })

  } catch (err) {
    console.error('❏ Error:', err)
    await conn.sendMessage(
      m.chat,
      { text: `❏ Error al procesar la solicitud.\n❏ Detalles: ${err.message}` },
      { quoted: m }
    )
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } })
  }
}

handler.help = ['zip']
handler.tags = ['owner']
handler.command = ['enviarzip', 'zip']
handler.rowner = true

export default handler