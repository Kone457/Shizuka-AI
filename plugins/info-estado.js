import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import os from 'os'

const execAsync = promisify(exec)

function formatearBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const unidades = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), unidades.length - 1)
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 2)} ${unidades[i]}`
}

function formatearDuracion(segundos) {
  const s = Math.floor(segundos)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const seg = s % 60
  return [d && `${d}d`, h && `${h}h`, m && `${m}m`, `${seg}s`].filter(Boolean).join(' ')
}

async function leerArchivoSeguro(ruta) {
  try {
    return (await fs.readFile(ruta, 'utf8')).trim()
  } catch {
    return null
  }
}

async function obtenerRamContenedor() {
  const maxV2 = await leerArchivoSeguro('/sys/fs/cgroup/memory.max')
  const curV2 = await leerArchivoSeguro('/sys/fs/cgroup/memory.current')
  if (maxV2 && maxV2 !== 'max' && curV2) {
    const limite = Number(maxV2)
    const usado = Number(curV2)
    if (limite > 0 && limite < os.totalmem() * 4) {
      return { usado, limite, fuente: 'cgroup v2' }
    }
  }

  const maxV1 = await leerArchivoSeguro('/sys/fs/cgroup/memory/memory.limit_in_bytes')
  const curV1 = await leerArchivoSeguro('/sys/fs/cgroup/memory/memory.usage_in_bytes')
  if (maxV1 && curV1) {
    const limite = Number(maxV1)
    const usado = Number(curV1)
    if (limite > 0 && limite < os.totalmem() * 4) {
      return { usado, limite, fuente: 'cgroup v1' }
    }
  }

  const limite = os.totalmem()
  const usado = limite - os.freemem()
  return { usado, limite, fuente: 'host' }
}

async function obtenerDisco(ruta = process.cwd()) {
  const cuotaGb = Number(process.env.CONTAINER_DISK_GB || 5)
  const limite = cuotaGb * 1024 ** 3

  try {
    const { stdout } = await execAsync(`du -sb "${ruta}" 2>/dev/null || du -sk "${ruta}"`)
    const partes = stdout.trim().split(/\s+/)
    let usado = Number(partes[0])
    if (stdout.includes('du -sk')) usado *= 1024
    if (!Number.isFinite(usado) || usado < 0) return null
    return { usado, limite, cuota: true }
  } catch {
    return null
  }
}

function obtenerEstado(ramPct, discoPct) {
  const maxPct = Math.max(ramPct || 0, discoPct || 0)
  if (maxPct >= 90) return '🔴 Crítico'
  if (maxPct >= 75) return '🟡 Moderado'
  return '🟢 Óptimo'
}

let handler = async (m, { conn }) => {
  const [ram, disco] = await Promise.all([
    obtenerRamContenedor(),
    obtenerDisco()
  ])

  const proceso = process.memoryUsage()
  const ramPct = ram.limite ? (ram.usado / ram.limite) * 100 : 0
  const discoPct = disco?.limite ? (disco.usado / disco.limite) * 100 : null
  const estado = obtenerEstado(ramPct, discoPct)
  const loadAvg = os.loadavg().map(n => n.toFixed(2)).join(', ')

  const lineas = [
    `📊 *Estado del contenedor*`,
    `> *Estado:* ${estado}`,
    ``,
    `• *RAM (${ram.fuente}):* ${formatearBytes(ram.usado)} / ${formatearBytes(ram.limite)} (${ramPct.toFixed(1)}%)`,
    `• *Proceso Node (RSS):* ${formatearBytes(proceso.rss)}`,
    `• *CPU (cores):* ${os.cpus().length} | Load: ${loadAvg}`,
    `• *Uptime bot:* ${formatearDuracion(process.uptime())}`
  ]

  if (disco) {
    lineas.splice(
      4,
      0,
      `• *Disco (cuota):* ${formatearBytes(disco.usado)} / ${formatearBytes(disco.limite)} (${discoPct.toFixed(1)}%)`
    )
  }

  await conn.reply(m.chat, lineas.join('\n'), m)
}

handler.help = ['estado']
handler.tags = ['info']
handler.command = ['estado', 'status']

export default handler
