import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4188 } })
const b = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', args: ['--enable-gpu'] })
const page = await b.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.setDefaultTimeout(5000)
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => !!document.querySelector('canvas'))
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'artifacts/title.png' })
  await page.click('#play')
  await page.click('#roofExit')
  await page.waitForFunction(() => document.pointerLockElement !== null)
  console.log('Pointer lock acquired')
  assert.equal(await page.evaluate(() => typeof window.game), 'undefined')
  await page.keyboard.press('g')
  await page.keyboard.press('q')
  await page.waitForFunction(() => document.getElementById('alt').innerText.startsWith('179 M'))
  await page.mouse.move(110, 45)
  await page.keyboard.press('2')
  await page.mouse.click(100, 50)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.pointerLockElement && !document.getElementById('panel').hidden)
  await page.screenshot({ path: 'artifacts/paused.png' })
  await page.getByText('RESUME', { exact: true }).click()
  await page.waitForFunction(() => document.pointerLockElement !== null)
  console.log('Resumed with pointer lock')
  await page.keyboard.press('p')
  await page.keyboard.down('w')
  await page.mouse.wheel(0, -510)
  await page.keyboard.up('w')
  await page.keyboard.press('p')
  await page.waitForFunction(() => !document.getElementById('hud').hidden)
  assert.deepEqual(errors, [])
  console.log('Production smoke test passed')
} finally {
  console.log(errors)
  await b.close()
  server.httpServer.close()
}
