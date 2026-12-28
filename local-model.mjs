// One verified model file, one loopback server for the lifetime of a run.
import { createHash, randomBytes } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { writeFile, unlink } from 'node:fs/promises'
import { createServer } from 'node:net'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

export const model = Object.freeze({
  repository: 'XHToken/Spark-X2.6-1.7B-GGUF',
  revision: '547ea7e236a6021ff027eab8e393f1bc38b6de81',
  file: 'Spark-X2.6-1.7B-Q4_K_M.gguf',
  sha256: '7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7',
})
export const profile = {
  source: 'custom', modelId: 'badgeproof-spark', contextWindow: 4096,
  outputTokenLimit: 96, sampling: { temperature: 0, topK: 1, topP: 1, presencePenalty: 0 },
}

export async function fileHash(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}

async function choosePort() {
  const probe = createServer()
  await new Promise((ok, fail) => probe.once('error', fail).listen(0, '127.0.0.1', ok))
  const { port } = probe.address()
  await new Promise(ok => probe.close(ok))
  return port
}

export async function startModel(dataDir) {
  const gguf = resolve(process.env.BP_GGUF || join('..', model.file))
  if (await fileHash(gguf) !== model.sha256) throw Error('Wrong model or incomplete download')
  const windows = process.platform === 'win32'
  const binary = resolve(process.env.BP_LLAMA || join('..', 'llama', windows ? 'llama-server.exe' : 'llama-server'))
  const device = process.env.BP_DEVICE || 'none'
  if (!/^(?:none|[A-Za-z]+\d+)$/.test(device)) throw Error('Use one device from llama-server --list-devices, or none')
  const env = {}
  for (const k of ['SYSTEMROOT','SystemRoot','WINDIR','TEMP','TMP','PATH','Path','HOME','USERPROFILE','LOCALAPPDATA','APPDATA','LANG','LD_LIBRARY_PATH']) {
    if (process.env[k]) env[k] = process.env[k]
  }
  const options = { windowsHide: true, env, cwd: dataDir }
  const info = flag => {
    const r = spawnSync(binary, [flag], { ...options, encoding: 'utf8', timeout: 20000 })
    if (r.status !== 0) throw Error('llama-server failed ' + flag)
    return [r.stdout, r.stderr].join('\n').trim().split(/\r?\n/)
  }
  const version = info('--version').find(s => s.includes('version:'))?.trim() || 'unknown'
  const hardware = device === 'none' ? 'CPU' :
    info('--list-devices').find(line => line.trim().startsWith(device + ':'))?.trim().replace(/, \d+ MiB free/, '')
  if (!hardware) throw Error('Device not found: ' + device)
  const port = await choosePort()
  const key = randomBytes(32).toString('hex')
  const keyFile = join(dataDir, 'local-' + randomBytes(8).toString('hex') + '.key')
  const flags = ['--ctx-size', String(profile.contextWindow), '--threads', '4', '--parallel', '1',
    '--verbosity', '4', '--log-jsonl', '--offline', '--no-webui', '--no-slots', '--jinja', '--reasoning', 'off', '--cache-ram', '0',
    '--device', device, '--split-mode', 'none', '--n-gpu-layers', device === 'none' ? '0' : '99']
  await writeFile(keyFile, key, { mode: 0o600, flag: 'wx' })
  const child = spawn(binary, ['--model', gguf, '--host', '127.0.0.1', '--port', String(port),
    '--alias', profile.modelId, '--api-key-file', keyFile, ...flags], { ...options, stdio: ['ignore','pipe','pipe'] })
  let stopped = false, startupError = '', tail = ''
  const done = new Promise(ok => {
    child.once('error', e => { startupError = e.message })
    child.once('close', () => { stopped = true; ok() })
  })
  const remember = chunk => { tail = (tail + chunk.toString()).slice(-128000) }
  child.stdout.on('data', remember)
  child.stderr.on('data', remember)
  const kill = () => { if (!stopped) child.kill() }
  process.once('exit', kill)
  const close = async () => {
    kill()
    await done
    process.off('exit', kill)
  }
  const baseUrl = 'http://127.0.0.1:' + port + '/v1'
  try {
    for (let i = 0; i < 240 && !stopped; i++) {
      const response = await fetch(baseUrl + '/models', {
        headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(1500), redirect: 'error',
      }).catch(() => null)
      if (response?.ok && (await response.json()).data?.some(m => m.id === profile.modelId)) {
        const health = await fetch(baseUrl.replace('/v1', '/health'), {
          headers: { Authorization: 'Bearer ' + key }, redirect: 'error', signal: AbortSignal.timeout(3000),
        })
        if (!health.ok) { await delay(250); continue }
        // Keep the engine's device counters. Raw server logs and keys stay private.
        const load = []
        for (const line of tail.split(/\r?\n/)) {
          if (!line.includes('fit_memory_breakdown')) continue
          try {
            const { type, data } = JSON.parse(line)
            if (type !== 'fit_memory_breakdown') continue
            for (const row of data.rows) {
              if (row.kind !== 'device' || row.name !== device) continue
              load.push({ device: row.name, unit: data.unit, model: row.model, context: row.context, compute: row.compute })
            }
          } catch { /* partial log line */ }
        }
        const runtime = { version, hardware, binarySha256: await fileHash(binary), flags, load }
        return { baseUrl, key, runtime, close }
      }
      await delay(250)
    }
    throw Error('Local model failed to start. ' + (startupError || tail.slice(-1100)))
  } catch (e) {
    await close()
    throw e
  } finally {
    await unlink(keyFile).catch(() => {})
  }
}
