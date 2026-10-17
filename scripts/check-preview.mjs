import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 5174, strictPort: true } })
try {
  await server.listen()
  const response = await fetch('http://127.0.0.1:5174/')
  assert.equal(response.status, 200)
  assert.ok((await response.text()).includes('宿舍区晚归监测智能系统'))
  console.log('PASS: local preview HTTP 200 and application HTML.')
} finally {
  await server.close()
}
