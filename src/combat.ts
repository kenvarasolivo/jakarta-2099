import * as T from 'three'
import { V, scene, turn, clamp, damp, forward, clock, heading } from './math'
import { patrols, arena, cast, Block } from './world'
import { p, v, hero, view, eye, area, cooldowns, landedStrike } from './player'
import { Actor, mesh, plate, part, oval } from './actor'
import { car } from './vehicles'
import { tap } from './input'
import { impact, tone } from './audio'
import { burst, pulse } from './fx'
const projectile = new T.IcosahedronGeometry(0.15)
function drone() {
  const root = part(scene, 0, 0, 0)
  oval(root, 0x263552, 0, 0, 0, 0.62, 0.34, 0.41)
  oval(root, -0xff3120, 0, 0, -0.335, 0.25, 0.113, 0.11)
  for (let s of [-1, 1]) {
    plate(root, 0x643341, s * 0.66, 0.08, 0, 0.53, 0.2, 0.77, s * 0.18)
    plate(root, -0xff6a16, s * 0.68, -0.076, 0, 0.33, 0.06, 0.42)
  }
  return root
}
class Bot {
  model?: Actor
  root: T.Group
  pos = new V()
  home = new V()
  hp = 0
  max = 0
  alert = false
  wait = 0
  stun = 0
  wind = 0
  push = new V()
  zone!: Block
  slot = -1
  face = 0
  constructor(public type: number) {
    if (type === 3) this.root = drone()
    else {
      this.model = new Actor(type)
      this.root = this.model.root
    }
    this.hide()
  }
  hide() {
    this.root.visible = false
    if (this.model) this.model.shadow.visible = false
    this.slot = -1
  }
  spawn(b: Block, slot: number) {
    this.zone = b
    this.slot = slot
    this.max = this.hp = [0, 68, 132, 48][this.type]
    const j = slot % 3
    this.home.set(
      b.x + (b === arena ? [11, -4, 4][j] : Math.min(3, b.w * 0.25) * (j - 1)),
      b.h + (this.type === 3 ? 2.36 : 0),
      b.z + (b === arena ? [10, 1, 6][j] : b.h === 0 ? (j - 0.5) * 12 : 0),
    )
    this.pos.copy(this.home)
    this.root.visible = true
    this.alert = false
    this.stun = this.wind = 0
    this.wait = 0.4
    this.push.setScalar(0)
  }
}
export const bots: Bot[] = []
export const radarPatrols: Block[] = []
const dead = new Map<number, number>()
const shots = Array.from({ length: 18 }, () => {
  const root = mesh(scene, projectile, -0xff4626, 0, 0, 0)
  root.visible = false
  return { root, vel: new V(), life: 0 }
})
export let locked: Bot | undefined,
  stop = 0
let scan = 0,
  comboWindow = 0,
  queued = 0,
  heavyQueued = false,
  heavy = false,
  impactPending = false
export function resetCombat() {
  radarPatrols.length = 0
  for (const b of bots) b.hide()
  for (const s of shots) s.root.visible = false
  scan = stop = queued = 0
  locked = undefined
}
function populate() {
  const nearby: { zone: Block; first: number; count: number; distance: number }[] = []
  patrols.forEach((zone, i) => {
    const distance = Math.hypot(p.x - zone.x, p.z - zone.z)
    if (distance > 250) return
    const first = i * 3,
      count = zone === arena ? 3 : 2
    for (let j = 0; j < count; j++) {
      if ((dead.get(first + j) ?? 0) > clock.value) continue
      nearby.push({ zone, first, count, distance })
      break
    }
  })
  const range = (a: (typeof nearby)[number]) => Math.hypot(a.distance, p.y - a.zone.h)
  nearby.sort((a, b) => range(a) - range(b))
  const places = nearby.filter((a) => a.distance < 110 && Math.abs(p.y - a.zone.h) < 65).slice(0, 3)
  radarPatrols.length = 0
  for (const a of nearby) {
    if (!places.includes(a)) radarPatrols.push(a.zone)
    if (radarPatrols.length + places.length >= 6) break
  }
  for (const b of bots) if (b.slot >= 0 && !places.some((a) => a.zone === b.zone)) b.hide()
  for (const { zone: b, first, count } of places)
    for (let j = 0; j < count; j++) {
      const slot = first + j
      if ((dead.get(slot) ?? 0) > clock.value || bots.some((a) => a.slot === slot)) continue
      const type = b === arena ? j + 1 : 1 + ((slot + Math.floor(b.x)) % 3)
      const idx = type < 1 ? type + 3 : type
      let a = bots.find((a) => a.type === idx && a.slot < 0)
      if (!a) {
        a = new Bot(idx)
        bots.push(a)
      }
      a.spawn(b, slot)
    }
}
function clear(a: V, b: V) {
  const d = b.clone().sub(a)
  return !cast(a, d.clone().normalize(), d.length() - 0.05, area).target
}
const torso = (b: Bot) => b.pos.clone().add(new V(0, b.type === 3 ? 0 : 1, 0))
function closest(range: number) {
  let cost = Infinity,
    target: Bot | undefined
  for (const b of bots)
    if (b.slot >= 0) {
      const d = torso(b).sub(eye()),
        l = d.length(),
        score = l - 2.2 * d.normalize().dot(forward(view.yaw))
      if (l < range && score < cost && clear(eye(), torso(b))) {
        cost = score
        target = b
      }
    }
  return target
}
function hurt(b: Bot, amount: number, force: number) {
  b.hp -= amount
  b.alert = true
  b.stun = 0.38
  b.wind = 0
  b.wait = 0.45
  b.push.copy(b.pos).sub(p)
  b.push.y = 0
  b.push.normalize().multiplyScalar(force)
  burst(torso(b), 0xffac4d, 22, 6)
  impact(0.73)
  if (b.hp <= 0) {
    burst(torso(b), 0xff4620, 42, 9)
    pulse(b.pos, 3, 0xff6532)
    dead.set(b.slot, clock.value + 54)
    b.hide()
  }
}
export function damage(amount: number, source?: Bot) {
  if (hero.inv > 0 || car) return
  if (hero.guard > 0) {
    if (source) {
      hurt(source, 29, 13)
      source.stun = 1.6
    }
    pulse(p, 3)
    tone(1200, 330, 0.3)
    return
  }
  hero.hp = Math.max(0, hero.hp - amount)
  hero.hurt = 1
  hero.inv = 0.51
  hero.quiet = 0
  view.kick = 0.15
  impact(0.8)
  burst(eye(), 0xff3259)
}
function hit(reach: number, amount: number, radial = false) {
  for (const b of bots)
    if (b.slot >= 0) {
      const q = torso(b),
        d = q.clone().sub(eye())
      if (
        d.length() < reach &&
        (radial || d.normalize().dot(forward(hero.face)) > -0.09) &&
        clear(eye(), q)
      ) {
        hurt(b, amount, radial ? 24 : heavy ? 15 : 6)
        stop = 0.043
      }
    }
}
function attacks(dt: number) {
  const h = hero
  if (tap('Mouse1')) locked = locked ? undefined : closest(38)
  if (locked && (locked.slot < 0 || locked.pos.distanceTo(p) > 42 || !clear(eye(), torso(locked))))
    locked = undefined
  h.lock = !!locked
  if (locked) {
    const d = torso(locked).sub(eye())
    view.yaw = turn(view.yaw, heading(d), 13, dt)
    view.pitch = damp(view.pitch, Math.atan2(d.y, Math.hypot(d.x, d.z) + view.zoom) - 0.07, 8, dt)
    h.face = heading(d)
  }
  if (tap('Digit2') && h.cool[1] <= 0) {
    pulse(p, 22)
    burst(eye(), 0x75eeff, 55, 14)
    tone(860, 41, 0.79, 0.51)
    h.cool[1] = cooldowns[1]
    for (const b of bots)
      if (b.slot >= 0 && b.pos.distanceTo(p) < 22 && clear(eye(), torso(b))) {
        hurt(b, 12, 2)
        b.stun = 3.3
      }
  }
  if (tap('Digit3') && h.cool[2] <= 0) {
    h.cool[2] = cooldowns[2]
    h.slow = 4
    tone(295, 39, 1.3, 0.33)
    pulse(p, 7, 0xab6eff)
  }
  if (landedStrike) {
    hit(14, 124, true)
    pulse(p, 11, 0xf480ff)
    impact(1.7)
  }
  if (tap('KeyF') && h.guard < -0.27) {
    h.guard = 0.35
    tone(630, 210, 0.17, 0.1)
  }
  comboWindow -= dt
  queued -= dt
  if (tap('Mouse0')) {
    queued = 0.3
    heavyQueued = false
  }
  if (tap('KeyR')) {
    queued = 0.46
    heavyQueued = true
  }
  if (h.attack <= 0 && queued > 0 && h.dash <= 0) {
    heavy = heavyQueued
    queued = 0
    h.combo = comboWindow > 0 && !heavy ? (h.combo + 1) % 3 : 0
    comboWindow = 0.79
    h.duration = h.attack = heavy ? 0.51 : 0.286
    impactPending = true
    const b = locked || closest(7)
    h.face = b ? heading(b.pos.clone().sub(p)) : view.yaw
    if (b && b.pos.distanceTo(p) > 2.1) v.addScaledVector(forward(h.face), 12)
    tone(heavy ? 190 : 470, 65, 0.4, 0.4)
    tone(2600, 530, 0.27, 0.54, 0, true)
  }
  if (h.attack > 0) {
    h.attack -= dt
    if (impactPending && h.attack < h.duration * 0.57) {
      impactPending = false
      hit(heavy ? 4.9 : 4.15, heavy ? 69 : h.combo === 2 ? 54 : h.ground ? 28 : 43)
      pulse(
        p.clone().addScaledVector(forward(h.face), 1),
        heavy ? 2.86 : 1.9,
        heavy ? 0xff609a : 0x59fcff,
        h.combo % 2 ? -0.37 : 0.38,
      )
    }
  }
}
function moveBot(b: Bot, dt: number) {
  const a = b.zone,
    fly = b.type === 3,
    heavy = b.type === 2,
    d = eye().sub(torso(b)),
    dist = d.length()
  const see = dist < (fly ? 30 : 21) && !car && Math.abs(d.y) < (fly ? 13 : 3.6) && clear(torso(b), eye())
  if (see && !b.alert) {
    b.wait = 0.56
    tone(323, 562, 0.23, 0.09, Math.sign(d.x) * -0.6)
  }
  b.alert = see
  const goal = see
    ? p
    : b.home
        .clone()
        .add(new V(Math.sin(clock.value * 0.69 + b.slot) * 2.3, 0, Math.sin(clock.value * 0.37) * 2))
  const dir = goal.clone().sub(b.pos)
  dir.y = 0
  let speed = 0
  b.wait -= dt
  b.stun -= dt
  if (b.stun <= 0) {
    if (dir.length() > 0.3) b.face = turn(b.face, heading(dir), 9, dt)
    const range = fly ? 17 : heavy ? 2.92 : 2.28
    if (b.wind > 0) {
      b.wind -= dt
      if (b.wind <= 0) {
        b.wait = fly ? 1.86 : heavy ? 1.49 : 1.05
        if (see && fly) {
          const s = shots.find((a) => !a.root.visible)
          if (s) {
            s.root.visible = true
            s.root.position.copy(b.pos)
            s.vel.copy(d).normalize().multiplyScalar(15)
            s.life = 2.3
            tone(831, 239, 0.23, 0.14)
          }
        } else if (see && dist < range + 0.53) damage(heavy ? 29 : 15, b)
      }
    } else if (see && dist < range && b.wait <= 0) {
      b.wind = fly ? 0.68 : heavy ? 0.81 : 0.47
      tone(120, 387, b.wind, 0.12)
    } else if (dir.length() > (see ? range * 0.84 : 1.05)) speed = see ? (heavy ? 3.3 : fly ? 5 : 6.25) : 1.23
  }
  const q = b.pos
    .clone()
    .addScaledVector(dir.normalize(), speed * dt)
    .addScaledVector(b.push, dt)
  b.push.multiplyScalar(Math.exp(-dt * 5.4))
  q.x = clamp(q.x, a.min.x + 0.74, a.max.x - 0.74)
  q.z = clamp(q.z, a.min.z + 0.74, a.max.z - 0.74)
  q.y = b.home.y + (fly ? Math.sin(clock.value * 3 + b.slot) * 0.35 : 0)
  let blocked = false
  for (const o of area)
    if (o.h > q.y + 0.1 && o.base < q.y + 1.6 && o.inside(q.x, q.z, 0.49)) {
      blocked = true
      break
    }
  if (!blocked) b.pos.copy(q)
  b.root.position.copy(b.pos)
  b.root.rotation.y = -b.face
  if (b.model) {
    b.model.pose(
      dt,
      clock.value,
      speed,
      0,
      b.wind > 0 ? 'wind' : '',
      b.wait > 0.87 && b.wind <= 0 ? 0.58 : 0,
      b.stun > 0 ? 0.52 : 0,
      b.stun > 0 ? 1 : 0,
    )
    const s = b.model.shadow
    s.visible = true
    s.scale.set(1.96, 1.61, 1)
    s.position.copy(b.pos)
    s.position.y += 0.045
  }
}
export function combat(dt: number, worldDt: number) {
  const h = hero
  h.inv -= dt
  h.guard -= dt
  h.slow = Math.max(0, h.slow - dt)
  h.hurt = Math.max(0, h.hurt - dt * 3)
  h.quiet += dt
  if (h.quiet > 6) h.hp = Math.min(100, h.hp + dt * 7)
  h.cool = h.cool.map((x) => Math.max(0, x - dt))
  if ((scan -= dt) < 0) {
    populate()
    scan = 0.27
  }
  if (!car) attacks(dt)
  else locked = undefined
  for (const b of bots) if (b.slot >= 0) moveBot(b, worldDt)
  for (const s of shots)
    if (s.root.visible) {
      const o = s.root.position
      if (
        cast(o, s.vel.clone().normalize(), s.vel.length() * worldDt, area).target ||
        (s.life -= worldDt) < 0
      ) {
        s.root.visible = false
        continue
      }
      o.addScaledVector(s.vel, worldDt)
      if (o.distanceTo(eye()) < 0.78) {
        damage(12)
        s.root.visible = false
      }
    }
}
export function stopped(dt: number) {
  if (stop > 0) {
    stop -= dt
    return true
  }
  return false
}
