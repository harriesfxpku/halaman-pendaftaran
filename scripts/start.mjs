import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const projectRoot = fileURLToPath(new URL('../', import.meta.url))
const servePackagePath = require.resolve('serve/package.json')
const serveCliPath = path.join(path.dirname(servePackagePath), 'build', 'main.js')
const port = process.env.PORT || '4173'

const server = spawn(
  process.execPath,
  [serveCliPath, path.join(projectRoot, 'dist'), '-l', `tcp://0.0.0.0:${port}`],
  { cwd: projectRoot, stdio: 'inherit' },
)

server.on('error', (error) => {
  console.error('Gagal menjalankan server production:', error)
  process.exitCode = 1
})

server.on('exit', (code) => {
  process.exitCode = code ?? 1
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.kill(signal))
}
