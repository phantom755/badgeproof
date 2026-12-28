// A narrow host for real SparkACEHarness modules. Never runs model-written code.
import { execFileSync } from 'node:child_process'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { realpath, readFile } from 'node:fs/promises'
import { fileHash, profile } from './local-model.mjs'

export const pin = 'c0a82c0daec68be692b8feb52cf0c1d5a4240a30'
const root = resolve(process.env.BP_HARNESS || '../harness')
export const dataDir = resolve(process.env.BP_DATA || 'local/state')
const source = join(root, 'packages/core/src')
const fromCore = file => import(pathToFileURL(join(source, file)).href)

export async function open() {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true }).trim()
  if (git('rev-parse', 'HEAD') !== pin || git('status', '--porcelain', '--untracked-files=no')) {
    throw Error('Use a clean SparkACEHarness checkout at ' + pin)
  }
  const { SparkACEHarness } = await fromCore('index.js')
  return SparkACEHarness.open({ dataDir, resourcesDir: join(root, 'resources') })
}

export async function gateway(engine, server, workspace, signal) {
  await engine.updateSettings({
    language: 'en', toolMode: 'confirm', workspace,
    model: { ...profile, baseUrl: server.baseUrl },
  })
  const endpoint = engine.endpoint()
  const { createEdgeModelGateway } = await fromCore('model/edge-model-gateway.js')
  let interrupted = false
  const relay = await createEdgeModelGateway({
    profile: { baseUrl: endpoint.baseUrl }, key: server.key, sampling: endpoint.sampling, signal,
    onRunaway: () => { interrupted = true },
  })
  return { ...relay, interrupted: () => interrupted }
}

export async function decisionTool(signal) {
  const { createToolBridge } = await fromCore('skills/bridge.js')
  const tool = {
    name: 'read_badge', description: 'Record an interpretation. There is no write or print operation.',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['action', 'choice'],
      properties: {
        action: { type: 'string', enum: ['change', 'keep', 'ask'] },
        choice: { type: 'string', enum: ['A', 'B', 'C', 'D', '-'] },
      },
    },
  }
  const bridge = await createToolBridge({ tools: [tool], call: (_name, args) => args, signal })
  let id = 0
  async function check(args) {
    const r = await fetch(bridge.url, {
      method: 'POST', redirect: 'error', signal,
      headers: { Authorization: 'Bearer ' + bridge.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'tools/call', id: ++id, params: { name: tool.name, arguments: args } }),
    })
    if (!r.ok) throw Error('Tool bridge returned HTTP ' + r.status)
    const { result } = await r.json()
    return result.isError ? { error: result.content[0].text } : { value: JSON.parse(result.content[0].text) }
  }
  return { check, close: bridge.close }
}

const allowed = {
  'edge-tables.inspect': ['roster.tsv', 'notes.tsv', 'review.xlsx'],
  'edge-tables.excel': ['ledger.tsv', 'evidence.tsv', 'review.xlsx'],
  'edge-workbook.query': ['review.xlsx'],
}

export async function tables(engine, workspace, signal) {
  const { StructuredSkillExecutor } = await fromCore('skills/structured-executor.js')
  const { deliverableProblem, recentDeliverables } = await fromCore('policy/delivery-check.js')
  const executor = new StructuredSkillExecutor({ directory: engine.resources.pythonRuntime })
  const catalog = await engine.catalog()
  const receipts = []
  async function invoke(id, operation, parameters) {
    const skill = catalog.skills.find(s => s.id === id && s.source === 'builtin')
    const key = id + '.' + operation
    if (!skill || !Object.hasOwn(allowed, key)) throw Error('Unsupported skill operation')
    const authorized = []
    const authorize = async ({ tool, targets }) => {
      if (!['read','write'].includes(tool)) throw Error('Unknown permission')
      for (const target of targets) {
        const name = basename(target)
        if (!allowed[key].includes(name) || target !== join(workspace, name) ||
            (tool === 'write' && (name !== 'review.xlsx' || operation !== 'excel')) ||
            (tool === 'read' && await realpath(target) !== target)) {
          throw Error('Unexpected target for ' + key)
        }
        authorized.push([tool, name])
      }
    }
    const { result, receipt } = await executor.execute({
      skill, baseDirectory: skill.directory, operation, parameters, directory: workspace, authorize,
      python: engine.python.pythonExecutable, environment: { ...process.env, ...engine.python.environment() }, signal,
    })
    const entry = ({ path, sha256 }) => ({ name: basename(path), sha256 })
    receipts.push({
      operation: key, authorized, parameters, inputs: receipt.inputs.map(entry),
      outputs: receipt.outputs.map(entry), executor: receipt.executor.map(entry),
    })
    return result
  }

  async function read(file, sheet) {
    const data = []
    let offset = 0
    while (true) {
      const page = await invoke('edge-tables', 'inspect', { file, ...(sheet ? { sheet } : {}), offset })
      const { rows, columns, next_offset, total } = page
      if (total > 500 || !total || columns.at(-1) !== '_source') throw Error('Expected 1–500 data rows in ' + file)
      for (const row of rows) data.push(Object.fromEntries(columns.map((col, i) => [col, row[i]])))
      if (next_offset === null) {
        if (data.length !== total) throw Error('Incomplete table ' + file)
        return data
      }
      if (next_offset <= offset) throw Error('Invalid pagination')
      offset = next_offset
    }
  }

  async function deliver(ledger, evidence) {
    const file = join(workspace, 'review.xlsx')
    const started = Date.now() - 1500
    const sql = (heading, from) => '## ' + heading + '\n\n```sql\nSELECT * EXCLUDE (_source) FROM ' + from + ' ORDER BY Seq\n```'
    const spec = [sql('Queue', 'ledger'), sql('Source', 'evidence')].join('\n\n')
    const output = await invoke('edge-tables', 'excel', { output: 'review.xlsx', data: ['ledger.tsv','evidence.tsv'], spec })
    const defect = deliverableProblem(file)
    if (defect || !recentDeliverables(workspace, started).includes(file)) throw Error(defect || 'Missing new workbook')
    const damaged = deliverableProblem(file, (await readFile(file)).subarray(0, 64))
    if (!damaged) throw Error('Control workbook should have been rejected')
    const query = await invoke('edge-workbook', 'query', {
      file: 'review.xlsx',
      query: "SELECT text, COUNT(*) FROM cells WHERE sheet = 'Queue' AND col = 'D' AND row > 1 GROUP BY text ORDER BY text",
    })
    const counts = Object.fromEntries(query.rows)
    for (const route of ['Proof', 'Keep', 'Hold']) {
      if (Number(counts[route] || 0) !== ledger.filter(row => row.Route === route).length) {
        throw Error('Workbook route count mismatch')
      }
    }
    for (const [sheet, expected] of [['Queue', ledger], ['Source', evidence]]) {
      const actual = await read('review.xlsx', sheet)
      if (expected.length !== actual.length || expected.some((row, i) =>
        Object.keys(actual[i]).length !== Object.keys(row).length + 1 ||
        Object.keys(row).some(k => String(row[k]) !== String(actual[i][k])))) {
        throw Error(sheet + ' differs from the checked rows')
      }
    }
    return { sheets: output.sheets, formulas: output.formulas, counts, damagedControl: damaged, sha256: await fileHash(file) }
  }
  return { receipts, read, deliver }
}
