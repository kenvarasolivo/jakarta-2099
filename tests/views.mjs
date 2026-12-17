import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts', { recursive: true })
const server = await createServer({ server: { port: 5187, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', args: ['--enable-gpu'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.on('pageerror', console.error)
async function shot(name, action) {
  if (action) await page.evaluate(action)
  await page.screenshot({ path: 'artifacts/' + name + '.png' })
  console.log('Captured', name)
}
try {
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.waitForFunction(() => window.game)
  await page.evaluate(() => document.fonts.ready)
  await shot('menu')
  await page.click('#play')
  await page.click('#roofExit')
  await page.evaluate(() => game.manual())
  await shot('spawn', () => game.run(4))
  await page.keyboard.press('g')
  await shot('pull', () => {
    game.press('KeyQ')
    game.run(31)
  })
  await shot('land', () => game.run(100))
  await shot('street', () => {
    game.jump(-4.6, 0, 9, 0.03, -0.08)
    game.run(10)
  })
  await shot('drive', () => {
    game.press('KeyE')
    game.press('KeyW')
    game.run(145)
    for (let i = 0; i < 34; i++) game.draw()
  })
  await shot('high', () => {
    let b = game.landmark
    game.jump(b.x + 7, b.h, b.min.z + 1, 0.31, -0.48)
    game.run(3)
  })
  await shot('down', () => {
    game.jump(-10.72, 186, 10.06, 0.79, -1.47)
    game.run(3)
  })
  await shot('combat', () => {
    game.jump(-25, 179, -21, 0, -0.21)
    game.run(56)
    game.press('Mouse0')
    game.run(9)
    game.run(7)
    game.run(8)
  })
  await shot('neon', () => {
    game.jump(500, 0, 34, 0.5, 0.015)
    game.run(5)
  })
  await shot('swing', () => {
    game.jump(-4, 132, 8, 0, -0.16)
    game.run(3)
    game.press('Mouse2')
    game.run(74)
  })
} finally {
  await browser.close()
  await server.close()
}
