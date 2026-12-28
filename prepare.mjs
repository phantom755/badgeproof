import { open } from './ace.mjs'
const engine = await open()
try {
  await engine.python.prepare({ onPhase: console.log })
  if (await engine.python.ready() !== true) throw Error('Incomplete skill environment')
  console.log('SparkACEHarness Python runtime is ready.')
} finally {
  await engine.close()
}
