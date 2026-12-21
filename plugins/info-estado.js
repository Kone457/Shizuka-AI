import { exec } from 'child_process'
import { promisify } from 'util'
import { performance } from 'perf_hooks'
import fs from 'fs/promises'
import os from 'os'

const execAsync = promisify(exec)

function formatearBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const unidades = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), unidades.length - 1)
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${unidades[i]}`
}

function formatearDuracion(segundos) {
  const s = Math.max(0, Math.floor(segundos))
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
    if (Number.isFinite(limite) && limite > 0 && limite < os.totalmem() * 4) {
      return { usado, limite }
    }
  }

  const maxV1 = await leerArchivoSeguro('/sys/fs/cgroup/memory/memory.limit_in_bytes')
  const curV1 = await leerArchivoSeguro('/sys/fs/cgroup/memory/memory.usage_in_bytes')
  if (maxV1 && curV1) {
    const limite = Number(maxV1)
    const usado = Number(curV1)
    if (Number.isFinite(limite) && limite > 0 && limite < os.totalmem() * 4) {
      return { usado, limite }
    }
  }

  const limite = os.totalmem()
  return { usado: Math.max(0, limite - os.freemem()), limite }
}

async function obtenerLimiteCpuContenedor() {
  const cpuMax = await leerArchivoSeguro('/sys/fs/cgroup/cpu.max')
  if (cpuMax) {
    const [quota, period] = cpuMax.split(/\s+/)
    const q = Number(quota)
    const p = Number(period)
    if (quota && quota !== 'max' && Number.isFinite(q) && q > 0 && Number.isFinite(p) && p > 0) {
      return q / p
    }
  }

  const quotaV1 = await leerArchivoSeguro('/sys/fs/cgroup/cpu/cpu.cfs_quota_us')
  const periodV1 = await leerArchivoSeguro('/sys/fs/cgroup/cpu/cpu.cfs_period_us')
  const q1 = Number(quotaV1)
  const p1 = Number(periodV1)
  if (quotaV1 && periodV1 && Number.isFinite(q1) && q1 > 0 && Number.isFinite(p1) && p1 > 0) {
    return q1 / p1
  }

  return Math.max(os.cpus().length, 1)
}

async function leerCpuUsecContenedor() {
  const statV2 = await leerArchivoSeguro('/sys/fs/cgroup/cpu.stat')
  if (statV2) {
    const match = statV2.match(/^usage_usec\s+(\d+)/m)
    if (match) return Number(match[1])
  }

  const acctV1 = await leerArchivoSeguro('/sys/fs/cgroup/cpuacct/cpuacct.usage')
  if (acctV1 && Number(acctV1) > 0) return Number(acctV1) / 1000

  return null
}

function esperar(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function medirCpu(muestraMs = 500) {
  const coresLimite = await obtenerLimiteCpuContenedor()
  const cgroupStart = await leerCpuUsecContenedor()
  const procStart = process.cpuUsage()
  const tStart = performance.now()

  await esperar(muestraMs)

  const elapsedUs = Math.max(performance.now() - tStart, 1) * 1000
  const limitePct = coresLimite * 100

  if (cgroupStart !== null) {
    const cgroupEnd = await leerCpuUsecContenedor()
    if (cgroupEnd !== null) {
      const deltaUs = Math.max(cgroupEnd - cgroupStart, 0)
      return { usadoPct: (deltaUs / elapsedUs) * 100, limitePct }
    }
  }

  const procDelta = process.cpuUsage(procStart)
  const procUs = procDelta.user + procDelta.system
  return { usadoPct: (procUs / elapsedUs) * 100, limitePct }
}

async function obtenerDisco(ruta = process.cwd()) {
  const cuotaGb = Number(process.env.CONTAINER_DISK_GB || 5)
  const limite = (Number.isFinite(cuotaGb) && cuotaGb > 0 ? cuotaGb : 5) * 1024 ** 3

  try {
    const { stdout } = await execAsync(`du -sb "${ruta}" 2>/dev/null || du -sk "${ruta}"`)
    const partes = stdout.trim().split(/\s+/)
    let usado = Number(partes[0])
    if (stdout.includes('du -sk')) usado *= 1024
    if (!Number.isFinite(usado) || usado < 0) return null
    return { usado, limite }
  } catch {
    return null
  }
}

function obtenerEstado(ramPct, discoPct, cpuCuotaPct) {
  const maxPct = Math.max(ramPct || 0, discoPct || 0, cpuCuotaPct || 0)
  if (maxPct >= 85) return '🔴 Crítico'
  if (maxPct >= 65) return '🟡 Moderado'
  return '🟢 Óptimo'
}

let handler = async (m, { conn }) => {
  const [ram, disco, cpu] = await Promise.all([
    obtenerRamContenedor(),
    obtenerDisco(),
    medirCpu(500)
  ])

  const proceso = process.memoryUsage()
  const ramPct = ram.limite ? (ram.usado / ram.limite) * 100 : 0
  const discoPct = disco?.limite ? (disco.usado / disco.limite) * 100 : null
  const cpuCuotaPct = cpu.limitePct ? (cpu.usadoPct / cpu.limitePct) * 100 : 0
  const estado = obtenerEstado(ramPct, discoPct, cpuCuotaPct)

  const lineas = [
    `📊 *Estado*`,
    `> ${estado}`,
    ``,
    `Ram: ${formatearBytes(ram.usado)} / ${formatearBytes(ram.limite)}`,
    `Cpu: ${cpu.usadoPct.toFixed(0)} % / ${cpu.limitePct.toFixed(0)} %`,
    `Node: ${formatearBytes(proceso.rss)} / ${formatearBytes(ram.limite)}`,
    `Uptime: ${formatearDuracion(process.uptime())}`
  ]

  if (disco) {
    lineas.splice(4, 0, `Disco: ${formatearBytes(disco.usado)} / ${formatearBytes(disco.limite)}`)
  }

  await conn.reply(m.chat, lineas.join('\n'), m)
}

handler.help = ['estado']
handler.tags = ['info']
handler.command = ['estado', 'status']

export default handler
