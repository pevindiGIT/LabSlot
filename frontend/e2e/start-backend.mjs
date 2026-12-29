// Recreates the test database, then runs the backend against it. Playwright starts and stops this.
import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const user = process.env.DB_USERNAME ?? 'labslot'
const database = 'labslot_e2e'
const postgres = (...args) => execFileSync('docker', ['compose', 'exec', '-T', 'postgres', ...args], { cwd: root, stdio: 'inherit' })

postgres('dropdb', '-U', user, '--if-exists', '--force', database)
postgres('createdb', '-U', user, database)

const windows = process.platform === 'win32'
const backend = spawn(windows ? '.\\mvnw.cmd' : './mvnw', ['-q', '-B', 'spring-boot:run'], {
  cwd: fileURLToPath(new URL('../../backend/', import.meta.url)),
  stdio: 'inherit',
  shell: windows,
  env: { ...process.env, DB_NAME: database, SERVER_PORT: '8081', JWT_SECRET: randomBytes(48).toString('base64') },
})
backend.on('exit', (code) => process.exit(code ?? 1))
