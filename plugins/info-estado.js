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

async function obtenerLimiteCpuContenedor() {
  const cpuMax = await leerArchivoSeguro('/sys/fs/cgroup/cpu.max')
  if (cpuMax) {
    const [quota, period] = cpuMax.split(/\s+/)
    if (quota && quota !== 'max' && Number(quota) > 0 && Number(period) > 0) {
      return { cores: Number(quota) / Number(period), fuente: 'cgroup v2' }
    }
  }

  const quotaV1 = await leerArchivoSeguro('/sys/fs/cgroup/cpu/cpu.cfs_quota_us')
  const periodV1 = await leerArchivoSeguro('/sys/fs/cgroup/cpu/cpu.cfs_period_us')
  if (quotaV1 && periodV1 && Number(quotaV1) > 0 && Number(periodV1) > 0) {
    return { cores: Number(quotaV1) / Number(periodV1), fuente: 'cgroup v1' }
  }

  return { cores: os.cpus().length, fuente: 'host' }
}

async function leerCpuUsecContenedor() {
  const statV2 = await leerArchivoSeguro('/sys/fs/cgroup/cpu.stat')
  if (statV2) {
    const match = statV2.match(/^usage_usec\s+(\d+)/m)
    if (match) return { usec: Number(match[1]), fuente: 'cgroup v2' }
  }

  const acctV1 = await leerArchivoSeguro('/sys/fs/cgroup/cpuacct/cpuacct.usage')
  if (acctV1 && Number(acctV1) > 0) {
    return { usec: Number(acctV1) / 1000, fuente: 'cgroup v1' }
  }

  return null
}

function esperar(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function medirCpuPorcentaje(muestraMs = 300) {
  const limite = await obtenerLimiteCpuContenedor()
  const cgroupStart = await leerCpuUsecContenedor()
  const procStart = process.cpuUsage()
  const tStart = performance.now()

  await esperar(muestraMs)

  const elapsedMs = Math.max(performance.now() - tStart, 1)
  const elapsedUs = elapsedMs * 1000
  const procDelta = process.cpuUsage(procStart)
  const procTotalUs = procDelta.user + procDelta.system

  const procPctHost = (procTotalUs / (elapsedUs * Math.max(os.cpus().length, 1))) * 100
  const procPctCuota = (procTotalUs / (elapsedUs * Math.max(limite.cores, 0.1))) * 100

  let cgroupPctCuota = null
  if (cgroupStart) {
    const cgroupEnd = await leerCpuUsecContenedor()
    if (cgroupEnd) {
      const deltaUs = Math.max(cgroupEnd.usec - cgroupStart.usec, 0)
      cgroupPctCuota = (deltaUs / (elapsedUs * Math.max(limite.cores, 0.1))) * 100
    }
  }

  return {
    limite,
    procPctHost,
    procPctCuota,
    cgroupPctCuota
  }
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
    return { usado, limite }
  } catch {
    return null
  }
}

function obtenerEstado(ramPct, discoPct, cpuPct) {
  const maxPct = Math.max(ramPct || 0, discoPct || 0, cpuPct || 0)
  if (maxPct >= 90) return '🔴 Crítico'
  if (maxPct >= 70) return '🟡 Moderado'
  return '🟢 Óptimo'
}

let handler = async (m, { conn }) => {
  const [ram, disco, cpu] = await Promise.all([
    obtenerRamContenedor(),
    obtenerDisco(),
    medirCpuPorcentaje(300)
  ])

  const proceso = process.memoryUsage()
  const ramPct = ram.limite ? (ram.usado / ram.limite) * 100 : 0
  const heapPct = proceso.heapTotal ? (proceso.heapUsed / proceso.heapTotal) * 100 : 0
  const discoPct = disco?.limite ? (disco.usado / disco.limite) * 100 : null
  const cpuEfectiva = cpu.cgroupPctCuota ?? cpu.procPctCuota
  const estado = obtenerEstado(ramPct, discoPct, cpuEfectiva)
  const loadAvg = os.loadavg().map(n => n.toFixed(2)).join(', ')

  const lineas = [
    `📊 *Estado del contenedor*`,
    `> *Estado:* ${estado}`,
    ``,
    `• *RAM (${ram.fuente}):* ${formatearBytes(ram.usado)} / ${formatearBytes(ram.limite)} (${ramPct.toFixed(1)}%)`,
    `• *Node RSS / Heap:* ${formatearBytes(proceso.rss)} / ${formatearBytes(proceso.heapUsed)} (${heapPct.toFixed(1)}%)`,
    `• *CPU (${cpu.cgroupPctCuota !== null ? 'cgroup' : 'proc'} / ${cpu.limite.cores.toFixed(1)} vCPU):* ${cpuEfectiva.toFixed(1)}% (host proc: ${cpu.procPctHost.toFixed(1)}%)`,
    `• *Host Load (${os.cpus().length} cores):* ${loadAvg}`,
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
