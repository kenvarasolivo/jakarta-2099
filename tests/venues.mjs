import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts', { recursive: true })
const server = await createServer({ server: { hmr: false, port: 5193, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } })
  page.on('pageerror', console.error)
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.waitForFunction(() => window.game)
  await page.click('#play')
  await page.click('#roofExit')
  await page.evaluate(() => game.manual())
  for (const [name, ...args] of [
    ['gbk', -150, 72, -111, 0, -1.05],
    ['mall', 250, 0, 72, 0, 0.03],
    ['bay', 125, 40, -694, 0, -0.22],
    ['ancol', 150, 15, -606, 0, 0.28],
    ['pasar', 550, 0, -324, 0, 0],
  ]) {
    await page.evaluate((args) => {
      game.jump(...args)
      game.run(2)
    }, args)
    await page.screenshot({ path: 'artifacts/' + name + '.png' })
  }
  for (const [name, x, z, ticks, test] of [
    ['south gate', -150, -109, 390, ([, y, b]) => y === 0 && b < -128],
    ['mall entrance', 250, 92, 400, ([, y, b]) => y === 0 && b < 73],
    ['mall gallery', 239, 48, 485, ([, y]) => y === 9],
    ['market aisle', 550, -310, 520, ([, y, b]) => y === 0 && b < -335],
    ['pier', 125, -715, 560, ([, y]) => y === 0.32],
    ['bay', 115, -715, 480, ([, y]) => y < -1],
  ]) {
    const pos = await page.evaluate(
      ([x, z, n]) => {
        game.jump(x, 0, z)
        game.press('KeyW')
        game.run(n, false)
        game.up('KeyW')
        return game.p.toArray()
      },
      [x, z, ticks],
    )
    console.log(name, pos)
    assert(test(pos), name)
  }
} finally {
  await browser.close()
  await server.close()
}
