import * as T from 'three'
import { V, scene, turn, clamp, damp, forward, clock, heading } from './math'
import { patrols, arena, cast, Block } from './world'
import { p, v, hero, view, eye, area, cooldowns, landedStrike } from './player'
import { Actor, mesh, plate, part, oval } from './actor'
import { car, nightjar } from './vehicles'
import { muzzle } from './interceptor'
import { tap, down } from './input'
import { impact, tone } from './audio'
import { burst, pulse, lightning, clash } from './fx'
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
function sentry() {
  const root = part(scene, 0, 0, 0)
  plate(root, 0x292039, 0, 0.35, 0, 1.5, 0.7, 1.2)
  oval(root, 0x674885, 0, 1, 0, 0.77, 0.64, 0.66)
  plate(root, -0xe449ff, 0, 1, -0.63, 0.7, 0.16, 0.12)
  for (const side of [-1, 1]) {
    const pod = part(root, side * 0.75, 1.2, 0)
    pod.rotation.x = 0.65
    plate(pod, 0x372849, 0, 0, 0, 0.46, 1.42, 0.57)
    plate(pod, -0xe449ff, 0, 0.68, 0, 0.36, 0.14, 0.47)
  }
  return root
}

const patterns = [
  { name: 'SLASH', range: 7, wind: 0.53, recovery: 0.95, color: 0xff3048 },
  { name: 'SLAM', range: 4.8, wind: 0.84, recovery: 1.35, color: 0xff871a },
  { name: 'VOLLEY', range: 22, wind: 0.57, recovery: 1.48, color: 0xff4626 },
  { name: 'STRIKE', range: 28, wind: 1, recovery: 1.65, color: 0xe449ff },
]
const slashWidth = 2.6,
  strikeRadius = 3.8
const lane = new T.PlaneGeometry(1, 1)
const disc = new T.CircleGeometry(1, 64)
const rim = new T.RingGeometry(0.96, 1, 64)

function warning(type: number, color: number) {
  const root = part(scene, 0, 0, 0)
  const material = new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false })
  const fill = new T.Mesh(type === 1 ? lane : disc, material)
  fill.rotation.x = -Math.PI / 2
  root.add(fill)
  if (type === 1) {
    for (const x of [-0.49, 0.49]) plate(root, -color, x, 0, 0, 0.02, 0.01, 1)
  } else {
    mesh(root, rim, -color, 0, 0, 0).rotation.x = -Math.PI / 2
  }
  return { root, material }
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
  aim = new V()
  pattern: (typeof patterns)[number]
  warning?: ReturnType<typeof warning>
  constructor(public type: number) {
    this.pattern = patterns[type - 1]
    if (type === 3) this.root = drone()
    else if (type === 4) this.root = sentry()
    else {
      this.model = new Actor(type)
      this.root = this.model.root
    }
    if (type !== 3) this.warning = warning(type, this.pattern.color)
    this.hide()
  }
  cancel() {
    this.wind = 0
    if (this.warning) this.warning.root.visible = false
  }
  hide() {
    this.cancel()
    this.root.visible = false
    if (this.model) this.model.shadow.visible = false
    this.slot = -1
  }
  spawn(b: Block, slot: number) {
    this.zone = b
    this.slot = slot
    this.max = this.hp = [0, 68, 104, 48, 64][this.type]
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
const shots = Array.from({ length: 45 }, () => {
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
  gunDelay = 0
  for (const beam of tracers) beam.visible = false
  radarPatrols.length = 0
  for (const b of bots) b.hide()
  for (const s of shots) s.root.visible = false
  scan = stop = queued = comboWindow = 0
  impactPending = false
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
      const idx = b === arena ? j + 1 : 1 + (slot % 4)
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
const tracers = [-1, 1].map(() => {
  const beam = plate(scene, -0xffaa32, 0, 0, 0, 0.042, 0.042, 1)
  beam.visible = false
  return beam
})
let gunDelay = 0
function cannons(dt: number) {
  gunDelay -= dt
  if (gunDelay < 0.075 || car !== nightjar) for (const beam of tracers) beam.visible = false
  if (car !== nightjar || gunDelay > 0 || !(tap('Mouse0') || down('Mouse0'))) return
  gunDelay = 0.15
  const dir = forward(car.yaw)
  const origin = p.clone().add(new V(0, muzzle.y, 0))
  let enemy: Bot | undefined
  let range = 100
  for (const b of bots) {
    if (b.slot < 0) continue
    const delta = torso(b).sub(origin)
    const distance = delta.length()
    if (distance < range && delta.dot(dir) > Math.max(3, distance * 0.94) && clear(origin, torso(b))) {
      enemy = b
      range = distance
    }
  }
  const aim = enemy ? torso(enemy) : origin.clone().addScaledVector(dir, range)
  let hits = 0
  for (const [i, beam] of tracers.entries()) {
    const from = origin
      .clone()
      .addScaledVector(dir, -muzzle.z)
      .addScaledVector(forward(car.yaw + Math.PI / 2), i ? muzzle.x : -muzzle.x)
    const ray = aim.clone().sub(from)
    const hit = cast(from, ray.clone().normalize(), ray.length(), area)
    beam.visible = true
    beam.position.lerpVectors(from, hit.point, 0.5)
    beam.scale.z = hit.length
    beam.lookAt(hit.point)
    burst(from, 0xffad38, 6, 2)
    if (hit.target) burst(hit.point, 0xff8333, 9)
    else if (enemy) hits++
  }
  if (enemy && hits) hurt(enemy, 16 * hits, 2)
  view.kick = 0.042
  tone(155, 39, 0.12, 0.28)
  tone(800, 80, 0.075, 0.15, 0, true)
}
function hurt(b: Bot, amount: number, force: number) {
  b.hp -= amount
  b.alert = true
  b.stun = 0.38
  b.cancel()
  b.wait = 0.45
  b.push.copy(b.pos).sub(p)
  b.push.y = 0
  b.push.normalize().multiplyScalar(b.type === 4 ? 0 : force)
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
        const big = radial || heavy || hero.combo === 2
        stop = big ? 0.075 : 0.043
        view.kick = Math.max(view.kick, big ? 0.21 : 0.105)
        if (!radial) {
          const color = heavy ? 0xff3976 : hero.combo === 2 ? 0xb683ff : 0x54faff
          clash(q, hero.face, color, big)
          tone(big ? 92 : 165, 34, big ? 0.4 : 0.18, big ? 0.55 : 0.27)
          tone(3200, 910, 0.12, 0.45, 0, true)
        }
      }
    }
}
function shock() {
  let origin = eye()
  const struck = new Set<Bot>()
  while (struck.size < 4) {
    let next: Bot | undefined
    let range = struck.size ? 14 : 32
    for (const b of bots) {
      if (b.slot < 0 || struck.has(b)) continue
      const end = torso(b)
      const distance = end.distanceTo(origin)
      if (distance < range && clear(origin, end)) {
        next = b
        range = distance
      }
    }
    if (!next) break
    const end = torso(next)
    lightning(origin, end)
    struck.add(next)
    hurt(next, 52 - struck.size * 6, 6)
    next.stun = 1.15
    origin = end
  }
  if (!struck.size) {
    const dir = forward(view.yaw, view.pitch)
    lightning(origin, cast(origin, dir, 32, area).point)
  }
  burst(eye(), 0xb891ff, 34, 8)
  tone(1850, 90, 0.31, 0.48, 0, true)
  tone(420, 50, 0.38, 0.27)
  view.kick = 0.09
}
function attacks(dt: number) {
  const h = hero
  if (tap('Mouse1')) locked = locked ? undefined : closest(38)
  if (locked && (locked.slot < 0 || locked.pos.distanceTo(p) > 42 || !clear(eye(), torso(locked))))
    locked = undefined
  if (h.glide) locked = undefined
  h.lock = !!locked
  if (locked) {
    const d = torso(locked).sub(eye())
    view.yaw = turn(view.yaw, heading(d), 13, dt)
    view.pitch = damp(view.pitch, Math.atan2(d.y, Math.hypot(d.x, d.z) + view.zoom) - 0.07, 8, dt)
    h.face = heading(d)
  }
  if (tap('KeyX') && h.cool[4] <= 0) {
    shock()
    h.cool[4] = cooldowns[4]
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
    h.glide = false
    h.combo = heavy ? 3 : comboWindow > 0 && h.combo < 3 ? (h.combo + 1) % 3 : 0
    comboWindow = 0.79
    h.duration = h.attack = heavy ? 0.51 : 0.286
    impactPending = true
    const b = locked || closest(7)
    h.face = b ? heading(b.pos.clone().sub(p)) : view.yaw
    if (b && b.pos.distanceTo(p) > 2.1) v.addScaledVector(forward(h.face), 12)
    tone(heavy ? 110 : 380, heavy ? 320 : 680, h.duration * 0.45, 0.14)
  }
  if (h.attack > 0) {
    const release = h.duration * 0.76
    if (h.attack >= release && h.attack - dt < release)
      tone(heavy ? 1500 : 3200, 260, heavy ? 0.35 : 0.21, 0.58, h.combo === 1 ? -0.22 : 0.22, true)
    h.attack -= dt
    if (impactPending && h.attack < h.duration * 0.57) {
      impactPending = false
      hit(heavy ? 4.9 : 4.15, heavy ? 69 : h.combo === 2 ? 54 : h.ground ? 28 : 43)
    }
  }
}
function prepare(b: Bot) {
  const { wind, range } = b.pattern
  b.wind = wind
  b.aim.copy(b.type === 3 ? eye() : p)
  b.face = heading(b.aim.clone().sub(b.pos))
  tone(120, 520, wind, 0.12)
  if (!b.warning) return
  const { root, material } = b.warning
  root.visible = true
  material.opacity = 0.14
  root.position.copy(b.pos)
  if (b.type === 1) {
    root.rotation.y = -b.face
    root.position.addScaledVector(forward(b.face), range / 2)
    root.scale.set(slashWidth, 1, range)
  } else {
    const radius = b.type === 2 ? range : strikeRadius
    if (b.type === 4) root.position.copy(b.aim)
    root.scale.set(radius, 1, radius)
  }
  root.position.y += 0.09
}

function release(b: Bot) {
  const { recovery, range, color } = b.pattern
  b.wait = recovery
  b.cancel()
  if (b.type === 3) {
    for (const angle of [-0.32, -0.16, 0, 0.16, 0.32]) {
      const shot = shots.find((s) => !s.root.visible)
      if (!shot) break
      shot.root.visible = true
      shot.root.position.copy(b.pos)
      shot.vel
        .copy(b.aim)
        .sub(b.pos)
        .normalize()
        .applyAxisAngle(T.Object3D.DEFAULT_UP, angle)
        .multiplyScalar(23)
      shot.life = 1.55
    }
    tone(831, 239, 0.23, 0.14)
    return
  }
  const delta = p.clone().sub(b.pos)
  if (b.type === 1) {
    const axis = forward(b.face)
    const along = delta.dot(axis)
    const across = delta.x * axis.z - delta.z * axis.x
    const start = torso(b)
    const end = cast(start, axis, range, area).point
    for (let t = 0; t <= 1; t += 0.2) burst(start.clone().lerp(end, t), color, 8, 4)
    if (
      along >= 0 &&
      along <= range &&
      Math.abs(across) <= slashWidth / 2 &&
      Math.abs(delta.y) < 1.7 &&
      clear(start, eye())
    )
      damage(19, b)
    return
  }
  const artillery = b.type === 4
  const center = artillery ? b.aim : b.pos
  const radius = artillery ? strikeRadius : range
  if (artillery) {
    if (!clear(torso(b), center.clone().add(new V(0, 1, 0)))) return
    lightning(torso(b), center)
  }
  pulse(center, radius, color)
  burst(center, color, 42, 10)
  impact(0.8)
  delta.copy(p).sub(center)
  if (
    Math.hypot(delta.x, delta.z) <= radius &&
    Math.abs(delta.y) < 1.5 &&
    clear(center.clone().add(new V(0, 1, 0)), eye())
  )
    damage(artillery ? 25 : 31, artillery ? undefined : b)
}

function moveBot(b: Bot, dt: number) {
  const a = b.zone,
    fly = b.type === 3,
    heavy = b.type === 2,
    turret = b.type === 4,
    d = eye().sub(torso(b)),
    dist = d.length()
  const see =
    dist < (fly || turret ? 30 : 21) && !car && Math.abs(d.y) < (fly ? 13 : 3.6) && clear(torso(b), eye())
  if (see && !b.alert) {
    b.wait = 0.46 + (b.slot % 3) * 0.16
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
    if (b.wind > 0) {
      b.wind -= dt
      if (b.warning) b.warning.material.opacity = 0.14 + 0.45 * (1 - b.wind / b.pattern.wind) ** 2
      if (b.wind <= 0) release(b)
    } else {
      if (dir.length() > 0.3) b.face = turn(b.face, heading(dir), 9, dt)
      const distance = fly ? dist : dir.length()
      if (see && distance <= b.pattern.range && b.wait <= 0 && (!turret || hero.ground)) {
        prepare(b)
      } else if (!turret && dir.length() > (see ? (fly ? 14 : 1.85) : 1.05)) {
        speed = see ? (heavy ? 4.4 : fly ? 5 : 7.5) : 1.23
      }
    }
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
  cannons(dt)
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
