import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const dir = path.join(raiz, 'tmp_baileys')

fs.mkdirSync(dir, { recursive: true })
process.env.TMPDIR = dir
process.env.TMP = dir
process.env.TEMP = dir

function limpiar(todo = false) {
  const limite = Date.now() - 20 * 60 * 1000
  try {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f)
      try {
        if (todo || fs.statSync(p).mtimeMs < limite) fs.rmSync(p, { recursive: true, force: true })
      } catch {}
    }
  } catch {}
}

limpiar(true) 
setInterval(limpiar, 10 * 60 * 1000).unref() 