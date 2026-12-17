import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 5193 } })
await server.listen()
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 405 } })
  page.on('pageerror', console.error)
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.click('#play')
  await page.click('#roofExit')
  await page.evaluate(() => game.manual())
  const results = await page.evaluate(async () => {
    const { camera, forward, V } = await import('/src/math.ts')
    const { follow } = await import('/src/camera.ts')
    const { jump, look, view, p } = game
    const direction = new V()
    let maxStep = 0,
      minHeight = Infinity,
      minShoulder = Infinity,
      error = 0
    for (const pos of [
      [-14, 186, 12],
      [0, 0, 0],
    ]) {
      for (const zoom of [2.1, 4.15, 9]) {
        view.zoom = zoom
        jump(...pos, 0, 0)
        const previous = camera.position.clone()
        for (const dy of [-2, 2, -2]) {
          for (let i = 0; i < 750; i++) {
            look(0, dy)
            follow(1 / 60)
            error = Math.max(
              error,
              camera.getWorldDirection(direction).distanceTo(forward(view.yaw, view.pitch)),
            )
            maxStep = Math.max(maxStep, previous.distanceTo(camera.position))
            previous.copy(camera.position)
            minHeight = Math.min(minHeight, previous.y - p.y)
            minShoulder = Math.min(minShoulder, previous.x - p.x)
          }
        }
      }
    }
    const { Block } = await import('/src/world.ts')
    view.zoom = 4.15
    jump(0, 0, 0, 0, 0)
    const wall = new Block(0, 2, 8, 1, 6)
    const blocks = (await import('/src/player.ts')).local
    blocks.add(wall)
    follow(1 / 60)
    const stopped = camera.position.clone()
    for (let i = 0; i < 60; i++) follow(1 / 60)
    const drift = stopped.distanceTo(camera.position)
    blocks.delete(wall)
    follow(1 / 60)
    const first = camera.position.z
    for (let i = 0; i < 90; i++) follow(1 / 60)
    const recovered = camera.position.z
    jump(-4.6, 0, 9)
    game.run(2, false)
    game.press('KeyE')
    game.run(60, false)
    game.up('KeyE')
    look(0, -2000)
    follow(1 / 60, true)
    return {
      maxStep,
      minHeight,
      minShoulder,
      error,
      stopped: stopped.z,
      drift,
      first,
      recovered,
      car: game.state().car,
      carDistance: camera.position.distanceTo(p),
      carPitch: camera.rotation.x,
    }
  })
  console.log(results)
  assert.ok(results.stopped > 1 && results.stopped < 1.3 && results.drift < 1e-6)
  assert.ok(results.first > results.stopped && results.first < 2 && results.recovered > 4.14)
  assert.ok(results.car && results.carDistance > 6 && results.carPitch > 1.4)
  assert.ok(results.error < 1e-6)
  assert.ok(results.minHeight >= 0.44)
  assert.ok(results.minShoulder >= 0.79)
  assert.ok(results.maxStep < 0.3)
} finally {
  await browser.close()
  await server.close()
}
