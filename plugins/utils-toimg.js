import fs from 'fs'
import path from 'path'
import { promisify } from 'util'
import { execFile } from 'child_process'

const exec = promisify(execFile)

async function webpToFrames(input, dir) {
  const { default: sharp } = await import('sharp')
  const meta = await sharp(input, { animated: true }).metadata()
  const pages = meta.pages || 1
  const delay = Array.isArray(meta.delay) && meta.delay[0] ? meta.delay[0] : 80
  for (let i = 0; i < pages; i++) {
    await sharp(input, { page: i })
      .png()
      .toFile(path.join(dir, `frame-${String(i).padStart(3, '0')}.png`))
  }
  return Math.max(1, Math.min(30, Math.round(1000 / delay)))
}

async function toMp4(input, output, dir) {
  const vf = 'scale=trunc(iw/2)*2:trunc(ih/2)*2'
  const common = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', output]

  try {
    await exec('ffmpeg', ['-y', '-i', input, '-vf', vf, ...common])
    if (fs.existsSync(output) && fs.statSync(output).size > 1000) return
  } catch {}

  const fps = await webpToFrames(await fs.promises.readFile(input), dir)
  await exec('ffmpeg', [
    '-y',
    '-framerate', String(fps),
    '-i', path.join(dir, 'frame-%03d.png'),
    '-vf', vf,
    ...common
  ])
}

async function toPng(input, output) {
  try {
    await exec('ffmpeg', ['-y', '-i', input, '-frames:v', '1', output])
    if (fs.existsSync(output) && fs.statSync(output).size > 100) return
  } catch {}

  const { default: sharp } = await import('sharp')
  await sharp(input).png().toFile(output)
}

let handler = async (m, { conn }) => {
  let q = m.quoted ? m.quoted : m

  let isSticker = q.mtype === 'stickerMessage' || (q.mimetype || '').includes('webp')

  if (!isSticker) {
    return m.reply('✿ Responde a un sticker para convertirlo en imagen o video.')
  }

  let tempDir

  try {
    await conn.sendMessage(m.chat, { react: { text: '🖼️', key: m.key } })

    const media = await q.download()
    if (!media) throw new Error('No se pudo descargar el sticker')

    const baseDir = global.tmpDir || './tmp'
    await fs.promises.mkdir(baseDir, { recursive: true })
    tempDir = await fs.promises.mkdtemp(path.join(baseDir, 'toimg-'))

    const input = path.join(tempDir, 'sticker.webp')
    await fs.promises.writeFile(input, media)

    const isAnimated =
      q.isAnimated === true ||
      q.msg?.isAnimated === true ||
      media.subarray(0, 300).includes('ANIM')

    if (isAnimated) {
      const output = path.join(tempDir, 'sticker.mp4')
      await toMp4(input, output, tempDir)

      await conn.sendMessage(
        m.chat,
        {
          video: await fs.promises.readFile(output),
          mimetype: 'video/mp4',
          gifPlayback: true,
          caption: '✿ Sticker convertido a video'
        },
        { quoted: m }
      )
    } else {
      const output = path.join(tempDir, 'sticker.png')
      await toPng(input, output)

      await conn.sendMessage(
        m.chat,
        {
          image: await fs.promises.readFile(output),
          caption: '✿ Sticker convertido a imagen'
        },
        { quoted: m }
      )
    }

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } })

  } catch (e) {
    console.error(e)
    m.reply('✿ No pude convertir el sticker.')
  } finally {
    if (tempDir) {
      await fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {})
    }
  }
}

handler.help = ['toimg']
handler.tags = ['tools']
handler.command = ['toimg', 'stickerimg', 'simg']

export default handler