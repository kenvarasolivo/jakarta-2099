import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const server = await createServer({ server: { port: 5187, host: '127.0.0.1' } })
await server.listen()
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', args: ['--enable-gpu'] })
const page = await browser.newPage({ viewport: { width: 1000, height: 600 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
try {
  await page.goto(url + '?test')
  await page.click('#play')
  await page.keyboard.press('g')
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'artifacts/garage.jpg' })
  await page.keyboard.press('b')
  await page.click('#garageExit')
  await page.evaluate(() => game.manual())
  await page.keyboard.press('e')
  const result = await page.evaluate(async () => {
    const { nightjar, car } = await import('/src/vehicles.ts')
    game.run(2)
    if (car !== nightjar) throw Error('missing car')
    const bot = game.bots.find((b) => b.slot >= 0)
    const { area } = await import('/src/player.ts')
    const { Block } = await import('/src/world.ts')
    const wall = new Block(game.p.x, game.p.z - 10, 10, 1, 6)
    area.add(wall)
    const start = bot.hp
    bot.pos.copy(game.p)
    bot.pos.z -= 20
    bot.home.copy(bot.pos)
    bot.zone = new Block(bot.pos.x, bot.pos.z, 6, 6, 0)
    game.press('Mouse0')
    game.run(1)
    if (bot.hp !== start) throw Error('shot through cover')
    area.delete(wall)
    game.run(20)
    game.up('Mouse0')
    const hit = bot.hp < start
    game.press('KeyW')
    game.run(120)
    game.up('KeyW')
    return { hit, z: game.p.z }
  })
  console.log(result)
  assert.ok(result.hit && result.z < 5)
  await page.screenshot({ path: 'artifacts/nightjar.jpg' })
  for (const expected of [false, true]) {
    assert.equal(
      await page.evaluate(() => {
        game.press('KeyE')
        game.run(1)
        game.up('KeyE')
        return game.state().car
      }),
      expected,
    )
  }
  assert.ok(
    await page.evaluate(async () => {
      const { nightjar, car } = await import('/src/vehicles.ts')
      if (car !== nightjar) throw Error('reentered other car ' + car.pos.toArray())
      const bot = game.bots.find((b) => b.slot >= 0)
      bot.pos.copy(game.p)
      bot.pos.z -= 20
      const { Block } = await import('/src/world.ts')
      bot.home.copy(bot.pos)
      bot.zone = new Block(bot.pos.x, bot.pos.z, 6, 6, 0)
      const hp = bot.hp
      game.press('Mouse0')
      game.run(1)
      return bot.hp < hp
    }),
  )
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
  await server.close()
}
